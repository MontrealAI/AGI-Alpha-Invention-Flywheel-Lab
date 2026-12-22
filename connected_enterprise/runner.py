"""Freeze, operate, resume, independently audit and package one enterprise path."""
from __future__ import annotations
import argparse
import copy
import gzip
import hashlib
import json
import multiprocessing
import os
from pathlib import Path
import resource
import shutil
import subprocess
import sys
import time
import zipfile
from concurrent.futures import ProcessPoolExecutor
from adaptive_enterprise.runner import source_paths as inherited_paths
from commercial.ledger import canonical, digest, strict_json
from commercial.persistence import atomic_bytes
from enterprise.runner import RunLock
from .engine import default_config

ROOT=Path(__file__).resolve().parents[1]

# Additive release closure. Historical checkouts without V4 remain unchanged.
OMEGA_V4_RELEASE_PATHS = (
    'mechanism_harness/cart_campaign.py', 'mechanism_harness/cart_decision.py',
    'mechanism_harness/cart_native.py', 'mechanism_harness/cart_program.py',
    'mechanism_harness/cart_synthesis.py', 'mechanism_harness/cooperative_construction.py',
    'mechanism_harness/inventor.py', 'mechanism_harness/market_cases.py',
    'mechanism_harness/market_program.py', 'mechanism_harness/mechanism_synthesis.py',
    'campaign/omega-inventor/PROTOCOL_V4.md',
    'campaign/omega-economy-v4/PROTOCOL.md',
    'campaign/omega-economy-v4/COOPERATIVE_PROTOCOL.md',
    'campaign/omega-economy-v4/REPAIR_PROTOCOL.md',
    'campaign/omega-economy-v4/SUCCESSOR_PROTOCOL.md',
    'campaign/omega-economy-v4/README.md',
    'requirements-omega-mechanisms-v3.txt', 'requirements-commercial010.txt',
    'scripts/qualify_omega_release.py', 'tests/test_connected_omega_release.py',
    'tests/test_omega_carts.py', 'tests/test_omega_cart_review.py',
    'tests/test_omega_cart_campaign.py', 'tests/test_omega_cart_decision.py',
    'tests/test_omega_cart_native.py', 'tests/test_omega_cart_crash.py',
    'tests/test_omega_cooperative.py', '.github/workflows/omega-economy-v4.yml',
)

REACH_NATIVE_PATHS = (
    'mechanism_harness/reach_native.py', 'mechanism_harness/reach_policy.py',
    'mechanism_harness/reach_verify.py', 'campaign/omega-paid-reach-20261104/PROTOCOL.md',
    'connected_enterprise/channels.py', 'tests/test_omega_reach_native.py',
    'tests/test_omega_reach_policy.py', 'tests/test_omega_reach_verify.py',
)
REACH_RELEASE_PATHS = (*REACH_NATIVE_PATHS, 'tests/test_connected_reach_release.py',
                       'scripts/summarize_omega_reach.py', 'campaign/omega-paid-reach-20261104/README.md')
REACH_MARKERS = set(REACH_RELEASE_PATHS) - {'connected_enterprise/channels.py'}

# These files are additional to the V4 release closure. Together they ship the
# three original entrypoints, their authority regression, and the fixtures used
# by their original test suites. None appeared in the previous V4 archive.
LEGACY_RESUME_TEST = 'tests/test_omega_legacy_live_resume.py'
LEGACY_RELEASE_PATHS = (
    'mechanism_harness/inventor_native.py', 'mechanism_harness/inventor_cost_audit.py',
    'mechanism_harness/economical_learning.py', 'mechanism_harness/economical_native.py',
    'mechanism_harness/mechanism_campaign.py', 'mechanism_harness/mechanism_native.py',
    'campaign/omega-inventor/PROTOCOL.md', 'campaign/omega-inventor/PROTOCOL_V2.md',
    'campaign/omega-inventor/PROTOCOL_V3.md', 'tests/test_omega_inventor.py',
    'tests/test_omega_economical.py', 'tests/test_omega_mechanisms_v3.py', LEGACY_RESUME_TEST,
    'mechanism_harness/game_maker.py', 'mechanism_harness/_game_maker_v1.py',
    'mechanism_harness/game_input.py', 'mechanism_harness/game_maker_fixture.json',
    'mechanism_harness/test_game_maker.py',
)

# The old canonical archive contained the optional shim and workflow without
# their package. Preserve those historical copies, but never publish a partial
# GENESIS package once its implementation or protocol is present.
GENESIS_RELEASE_PATHS = (
    'connected_enterprise/genesis.py',
    'genesis_enterprise/__init__.py', 'genesis_enterprise/__main__.py',
    'genesis_enterprise/policy.py', 'genesis_enterprise/native.py',
    'genesis_enterprise/frontier.py', 'genesis_enterprise/codex.py',
    'genesis_enterprise/report.py',
    'campaign/genesis-enterprise-002/PROTOCOL.json',
    'campaign/genesis-enterprise-002/README.md',
    'campaign/genesis-enterprise-002/FUNDING_REPAIR.md',
    'tests/test_genesis_enterprise_policy.py',
    'tests/test_genesis_enterprise_native.py',
    'tests/test_genesis_enterprise_frontier.py',
    'tests/test_connected_genesis_release.py',
    'tests/test_genesis_release_qualification.py',
    'scripts/qualify_genesis_release.py',
    '.github/workflows/genesis-enterprise-002.yml',
)
GENESIS_RELEASE_MARKERS = {
    name for name in GENESIS_RELEASE_PATHS
    if name.startswith(('genesis_enterprise/', 'campaign/genesis-enterprise-002/'))
}


def genesis_release_paths(root):
    root = Path(root)
    if not any((root/name).exists() for name in GENESIS_RELEASE_MARKERS):
        return set()
    required = set(GENESIS_RELEASE_PATHS)
    if any(not (root/name).is_file() or (root/name).is_symlink() for name in required):
        raise ValueError('GENESIS_COMPLETE_RELEASE_SOURCE_REQUIRED')
    from genesis_enterprise.native import source_files as native_sources
    required.update(native_sources(root))
    if any(not (root/name).is_file() or (root/name).is_symlink() for name in required):
        raise ValueError('GENESIS_NATIVE_RELEASE_DEPENDENCY_MISSING')
    return required


QUOTE_RELEASE_PATHS = (
    'research/commitment_quote_policy.py',
    'scripts/qualify_commitment_quote.py',
    'tests/test_commitment_quote_policy.py',
    'tests/test_connected_quote_release.py',
    '.github/workflows/commitment-public-quote.yml',
) + tuple('campaign/commitment-quote-20261106/' + name for name in (
    'PROTOCOL.md', 'F01.json', 'F02.json', 'F02_ADDENDUM.md', 'F03.json',
    'F04.json', 'FUNDING_RESERVE_ADDENDUM.md', 'F05.json', 'F06.json',
    'SOURCE.json', 'QUALIFICATION.json', 'PACKAGING.json', 'RESULTS.md',
    'evidence/RESULT.json', 'evidence/AUDIT.json', 'evidence/FINAL_AUDIT.json',
    'evidence/fixed/PUBLIC.json.gz', 'evidence/ordinary/PUBLIC.json.gz',
    'evidence/constructor/PUBLIC.json.gz',
))


def quote_release_paths(root):
    root = Path(root)
    if not any((root/name).exists() or (root/name).is_symlink()
               for name in QUOTE_RELEASE_PATHS):
        return set()
    if any(not (root/name).is_file() or (root/name).is_symlink()
           for name in QUOTE_RELEASE_PATHS):
        raise ValueError('PUBLIC_QUOTE_COMPLETE_RELEASE_SOURCE_REQUIRED')
    return set(QUOTE_RELEASE_PATHS)


def source_paths(root):
    names=set(inherited_paths(root))
    names.update(genesis_release_paths(root))
    names.update(quote_release_paths(root))
    # Opt-in commitment campaign ships as a complete source-bound unit. This
    # inventory changes no historical account or original source identity.
    commitment = Path(root) / 'campaign/genesis_commitment001'
    if commitment.exists():
        from campaign.genesis_commitment001.service import source_paths as commitment_sources
        required = set(commitment_sources(root)) | {
            'campaign/genesis_commitment001/PROTOCOL.md',
            'campaign/genesis_commitment001/README.md',
            'campaign/genesis_commitment001/OPPORTUNITIES.md',
            'campaign/genesis_commitment001/RESULTS.md',
            'campaign/genesis_commitment001/test_delivery.py',
            'campaign/genesis_commitment001/test_native.py',
            'tests/test_connected_commitment_release.py',
            'tests/test_connected_commitment_independent.py',
            'tests/test_connected_commitment_public_receipts.py',
            'tests/test_connected_commitment_startup.py',
            'tests/test_connected_commitment_registration.py',
            'tests/fixtures/genesis_commitment001_failures/F01_native.py.original',
            'tests/fixtures/genesis_commitment001_failures/F02_runner.py.original',
            'tests/fixtures/genesis_commitment001_failures/README.md',
            'tests/fixtures/genesis_commitment001_failures/reproduce.py',
            'tests/fixtures/genesis_commitment001_failures/RESULT.json',
            'tests/fixtures/genesis_commitment001_failures/challenge_public_receipts.py',
            'tests/fixtures/genesis_commitment001_failures/F03_FRESH_RESULT.json',
            '.github/workflows/genesis-commitment001.yml',
        }
        if any(not (Path(root)/name).is_file() or (Path(root)/name).is_symlink() for name in required):
            raise ValueError('COMMITMENT001_COMPLETE_RELEASE_SOURCE_REQUIRED')
        names.update(required)
    # Optional offline governance086 research must ship as one complete unit.
    # Never publish its tests without their implementation and review contract.
    # This changes only prospective source inventory; historical signed accounts
    # and their original source manifests are not migrated or re-signed here.
    governance086 = {
        'campaign/governance_change086.py',
        'campaign/governance_change086/REVIEW_INTEGRITY_ADDENDUM.md',
        'tests/test_connected_governance_change086.py',
        'tests/test_connected_governance_review_integrity086.py',
        'tests/test_connected_governance_archive086.py',
        '.github/workflows/governance-change086.yml',
    }
    if any((root/name).exists() for name in governance086):
        if any(not (root/name).is_file() or (root/name).is_symlink() for name in governance086):
            raise ValueError('GOVERNANCE086_COMPLETE_RELEASE_SOURCE_REQUIRED')
        names.update(governance086)
    for folder,pattern in [('connected_enterprise','*.py'),('tests','test_connected*.py'),('campaign/connected-014','*'),('campaign/completion-015','*'),('campaign/connected-registrations','*.json')]:
        names.update(p.relative_to(root).as_posix() for p in (root/folder).glob(pattern) if p.is_file())
    names.update(p for p in ['run_connected014.py','scripts/qualify_connected014.py','scripts/render_connected014_report.py','scripts/release_connected014.py','scripts/stage_cycle007_sources.py','verification/scan_adaptive_cancellation_history.py','evidence/cancellation-retirement/HISTORICAL_SCAN.json','evidence/cancellation-retirement/COUNTEREXAMPLE.before.json','docs/connected014/OPERATOR.md','AGENTS.md','.github/workflows/connected014.yml','.github/workflows/connected014-release.yml'] if (root/p).is_file())
    names.update(p for p in ['campaign/overnight-022/OPERATOR_INPUT.json','scripts/measure_overnight022.py'] if (root/p).is_file())
    if (root/'connected_enterprise/funded_csv_adapter028.py').is_file():
        required={'mechanism_harness/'+name for name in ('__init__.py','__main__.py','core.py','evidence.py','experiment.py','operating027.py','study027.py')}
        required.update({'campaign/mechanism-harness-027/EXISTING_OPERATIONS.json','campaign/mechanism-harness-027/PLAN.json'})
        if any(not (root/name).is_file() for name in required):
            raise ValueError('FUNDED_CSV_ADAPTER_SOURCE_DEPENDENCY_MISSING')
        names.update(required)
    if (root/'connected_enterprise/funded_discovery031.py').is_file():
        from connected_enterprise.funded_discovery031 import DEPENDENCIES
        if any(not (root/name).is_file() for name in DEPENDENCIES):
            raise ValueError('FUNDED_DISCOVERY_SOURCE_DEPENDENCY_MISSING')
        names.update(DEPENDENCIES)
    if (root/'flywheel_wheel').exists():
        # Optional read-only wheel utilities ship through this canonical inventory.
        required={
            '.github/workflows/flywheel-wheel030.yml',
            'docs/flywheel-wheel/ARCHITECTURE.md',
            'docs/flywheel-wheel/ECONOMIC-ATLAS.md',
            'docs/flywheel-wheel/HARNESS-032.md',
            'docs/flywheel-wheel/LEAN-LEARNING-034.md',
            'docs/flywheel-wheel/OPERATING.md',
            'docs/flywheel-wheel/REVOLUTION-033.md',
            'docs/flywheel-wheel/architecture.svg',
            'flywheel_wheel/__init__.py',
            'flywheel_wheel/__main__.py',
            'flywheel_wheel/atlas.py',
            'flywheel_wheel/coupling.py',
            'flywheel_wheel/lessons.py',
            'flywheel_wheel/precision.py',
            'flywheel_wheel/preflight.py',
            'flywheel_wheel/readout.py',
            'flywheel_wheel/render.py',
            'flywheel_wheel/revolution.py',
            'scripts/qualify_economic_wheel031.py',
            'scripts/qualify_released_wheel035.py',
        }
        if any(not (root/name).is_file() for name in required):
            raise ValueError('FLYWHEEL_WHEEL_SOURCE_DEPENDENCY_MISSING')
        names.update(required)
    names.update(name for name in ('scripts/run_selective_recourse048.py','campaign/selective-recourse-048/PREREGISTRATION.json','docs/harness/SELECTIVE_RECOURSE048.md','tests/test_refusal_recourse.py') if (root/name).is_file())
    if (root/'connected_enterprise/startup_acquisition048.py').is_file():
        required={
            'experiments/evidence_revalidation048.py',
            'experiments/startup_acquisition048.py',
            'scripts/run_commoncost026.py',
            'scripts/qualify_market_index049.py',
            '.github/workflows/market-index049.yml',
            'tests/test_evidence_revalidation048.py',
            'docs/harness/DEVELOPER_GUIDE.md',
            'docs/harness/RESOURCE_POLICY.md',
            'docs/harness/CATEGORY_BUDGETS050.md',
            'docs/harness/CHUNKED_ADMISSION048.md',
            'docs/harness/COMPOSED_WINDOW049.md',
            'docs/harness/EVIDENCE_REVALIDATION048.md',
            'docs/harness/EXACT_SELECTION048.md',
            'docs/harness/MARKET_INDEX049.md',
            'docs/harness/STARTUP_ACQUISITION048.md',
        }
        required.update('campaign/'+folder+'/'+name for folder,files in {
            'account-year-048':('INPUT.json','PROTOCOL.md','REPORT.md','RESULTS.json'),
            'composed-window-049':('PROTOCOL.json','REPORT.md','RESULTS.json'),
            'evidence-revalidation-048':('PREREGISTRATION.json','RECEIPT.json','RESULT.json'),
            'startup-acquisition-048':('PRE_GUARD_DEVELOPMENT.json','GUARDED_DEVELOPMENT.json','LOCAL_FOCUSED_CHECKS.json'),
            'selective-recourse-048':('RESULTS.json',),
        }.items() for name in files)
        if any(not (root/name).is_file() for name in required):
            raise ValueError('OVERNIGHT048_SOURCE_DEPENDENCY_MISSING')
        names.update(required)
    if (root/'experiments/comparator050.py').is_file():
        required={'experiments/comparator050.py','campaign/comparator-050/PROTOCOL.json','docs/harness/COMPARATOR050_OPERATING.md','docs/harness/COMPARATOR050_BENCHMARKS.md'}
        if any(not (root/name).is_file() for name in required):
            raise ValueError('COMPARATOR050_SOURCE_DEPENDENCY_MISSING')
        names.update(required)
    if (root/'production060/service.py').is_file():
        from production060.service import source_paths as production_paths
        names.update(production_paths(root))
        names.update(p.relative_to(root).as_posix() for p in (root/'production060/data').rglob('*.json') if p.is_file())
        names.update(p.relative_to(root).as_posix() for p in (root/'tests').glob('test_production060*.py') if p.is_file())
        names.update(name for name in ('production060/README.md', 'production060/data/README.md',
                     'production060/PUBLIC_PROVENANCE.json', 'production060/evidence/ordinary/summary.json',
                     'production060/evidence/HISTORICAL_SUMMARY.json', 'requirements-engineering061.txt')
                     if (root/name).is_file())
    if (root/'inventory061/service.py').is_file():
        from inventory061.service import SOURCES as inventory_sources
        # Legacy-only source copies may intentionally omit optional client data.
        # Export this opt-in service wholly or not at all; explicit activation
        # still requires every byte through its manifest and finance closure.
        if all((root/name).is_file() for name in inventory_sources):
            names.update(inventory_sources)
            names.update(p.relative_to(root).as_posix() for p in (root/'tests').glob('test_inventory061*.py') if p.is_file())
            names.update(p.relative_to(root).as_posix() for p in (root/'inventory061').glob('*.md') if p.is_file())
            names.update(name for name in ('inventory061/deliveries/reference/solution.json',)
                         if (root/name).is_file())
    if (root/'flexibility063/service.py').is_file():
        from flexibility063.service import source_paths as flexibility_sources
        names.update(flexibility_sources(root))
        names.update(p.relative_to(root).as_posix() for p in (root/'tests').glob('test_flexibility063*.py') if p.is_file())
        names.update(p.relative_to(root).as_posix() for p in (root/'campaign/transformational-063').rglob('*') if p.is_file() and '__pycache__' not in p.parts)
        names.update(p.relative_to(root).as_posix() for p in (root/'docs/transformational063').glob('*')
                     if p.is_file() and p.suffix in {'.tex', '.bib', '.pdf', '.md', '.py', '.json', '.svg', '.png'})
        names.update(name for name in ('.github/workflows/transformational063.yml',) if (root/name).is_file())
    if (root/'research/blue_sky064/probe.py').is_file():
        for folder in ('research/blue_sky064', 'campaign/blue-sky-064'):
            names.update(p.relative_to(root).as_posix() for p in (root/folder).rglob('*')
                         if p.is_file() and '__pycache__' not in p.parts
                         and p.suffix in {'.py', '.json', '.md', '.csv', '.txt'})
        names.update(p.relative_to(root).as_posix() for p in (root/'.github/workflows').glob('*.yml') if p.is_file())
        required={'tests/test_strategic024.py', 'tests/test_compact_failure_export031.py',
                  'tests/test_blue_sky064.py', 'tests/test_historical_publication063.py',
                  'docs/harness/OUT_PAPERS.md'}
        if any(not (root/name).is_file() for name in required):
            raise ValueError('BLUE_SKY064_SOURCE_DEPENDENCY_MISSING')
        names.update(required)
    if (root/'experiments/public_portfolio_20261102/service.py').is_file():
        from experiments.public_portfolio_20261102.service import source_paths as portfolio_paths
        names.update(portfolio_paths(root))
        names.update(p.relative_to(root).as_posix()
                     for p in (root/'experiments/public_portfolio_20261102').rglob('*.md') if p.is_file())
        names.update(name for name in ('experiments/public_portfolio_20261102/products.py',
                     'tests/test_public_portfolio_20261102.py', 'requirements-cycle004.txt',
                     '.github/workflows/public-portfolio-20261102.yml') if (root/name).is_file())
        extra_manifest='experiments/public_portfolio_20261102/RELEASE_EXTRAS.json'
        if (root/extra_manifest).is_file():
            extra=strict_json((root/extra_manifest).read_bytes())
            if (not isinstance(extra,dict) or set(extra)!={'schema','files'}
                    or extra['schema']!='public-portfolio/release-extras/v1'
                    or not isinstance(extra['files'],list)
                    or any(not isinstance(name,str) for name in extra['files'])
                    or len(set(extra['files']))!=len(extra['files'])):
                raise ValueError('PORTFOLIO_EXACT_RELEASE_EXTRAS_REQUIRED')
            for name in extra['files']:
                path=Path(name)
                if (not name.startswith('experiments/public_portfolio_20261102/')
                        or path.is_absolute() or '..' in path.parts or path.as_posix()!=name
                        or path.suffix not in {'.py','.json','.md','.svg','.txt'}
                        or not (root/path).is_file()):
                    raise ValueError('PORTFOLIO_PUBLIC_RELEASE_EXTRA_REQUIRED')
            names.update([extra_manifest,*extra['files']])
    # Include the independently frozen paired-acquisition study as one complete
    # public source/evidence unit. Missing members must not silently disappear.
    paired = 'experiments/paired_acquisition_20261102'
    if (root/paired).exists():
        required = {f'{paired}/{name}' for name in (
            '__init__.py',
            'instrument.py',
            'verifier.py',
            'economic_frontier.py',
            'run.py',
            'test_economic_frontier.py',
            'test_runner_guards.py',
            'requirements.txt',
            'PERMISSIONS.json',
            'REGISTRY.json',
            'PREREGISTRATION.md',
            'VERIFIER_CONTRACT.md',
            'ECONOMIC_CONTRACT.md',
            'ECONOMIC_PLAN.json',
            'OPPORTUNITIES.md',
            'SOURCES.md',
            'SOURCE_MANIFEST.json',
            'README.md',
            'FIVE_ROUTE_STATUS.md',
            'INDEPENDENT_REVIEW.md',
            'ECONOMIC_REVIEW.md',
            'evidence/SCIENCE.json',
            'evidence/ECONOMICS.json',
            'evidence/ECONOMIC_INPUTS.json',
            'evidence/RETAINED_INTERFACE.json',
            'evidence/SUMMARY.json',
            'evidence/EXECUTION.json',
            'evidence/LOCAL_TESTS.json',
        )}
        required.add('.github/workflows/paired-acquisition-20261102.yml')
        if any(not (root/name).is_file() for name in required):
            raise ValueError('PAIRED_ACQUISITION_SOURCE_DEPENDENCY_MISSING')
        names.update(required)
    if any((root/name).exists() for name in (
            'mechanism_harness/cart_native.py', 'mechanism_harness/cart_program.py',
            'campaign/omega-economy-v4')):
        if any(not (root/name).is_file() for name in OMEGA_V4_RELEASE_PATHS):
            raise ValueError('OMEGA_V4_SOURCE_DEPENDENCY_MISSING')
        names.update(OMEGA_V4_RELEASE_PATHS)
    has_reach = any((root/name).exists() for name in REACH_MARKERS)
    if has_reach:
        if any(not (root/name).is_file() for name in (*OMEGA_V4_RELEASE_PATHS, *REACH_RELEASE_PATHS)):
            raise ValueError('PAID_REACH_SOURCE_DEPENDENCY_MISSING')
        names.update(REACH_RELEASE_PATHS)
    if has_reach or (root/LEGACY_RESUME_TEST).exists():
        if any(not (root/name).is_file() for name in (*OMEGA_V4_RELEASE_PATHS, *LEGACY_RELEASE_PATHS)):
            raise ValueError('LEGACY_RESUME_RELEASE_DEPENDENCY_MISSING')
        names.update(LEGACY_RELEASE_PATHS)
    return sorted(name for name in names if (root/name).is_file())

def identity(root):
    root=Path(root).resolve();files={}
    for name in source_paths(root):
        p=root/name
        if p.is_symlink() or any(q.is_symlink() for q in p.parents):raise ValueError('SOURCE_SYMLINK_REFUSED')
        files[name]=hashlib.sha256(p.read_bytes()).hexdigest()
    return {'files':files,'sha256':digest(files)}

def source002_protocol(smoke=False):
    return {'schema':'agi-alpha/connected014-protocol/v1','edition':'development-smoke' if smoke else 'connected014-confirmation-002','scope':'CONDITIONAL_SIMULATION',
        'central_seeds':[14001] if smoke else [2610301601,2610301602,2610301603,2610301604],
        'adverse_seeds':[] if smoke else [2610301701,2610301702],'channel_control_seeds':[],
        'development_excluded':[14001,14002,14003,14004,14005,14006,2610301401,2610301402,2610301403,2610301404,2610301501,2610301502],'cases':['central'] if smoke else ['central','weak_channel','price_pressure','delayed_and_expensive'],
        'arms':['baseline','growth'] if smoke else ['growth','competitive_growth'],'candidate_arm':'growth' if smoke else 'competitive_growth','control_arm':'baseline' if smoke else 'growth','pricing_extension_setup_microUSD':5000000,'pricing_extension_per_quote_microUSD':50000,'case_design':'Central4pairedseeds; three separatelydeclared adversecases2pairedseeds. Retainedgrowthcontrol andcostedpublicpricingoption haveequalcapital/actionsasidefromthepriceextension. Common exogenous customer/day/service payment and need identities; endogenous activity and artifact assignment may differ.',
        'risk':{'central_minimum_commercial_fraction':.75,'central_minimum_cash_survival_fraction':1.,'growth_minimum_positive_paired_fraction':.75,'central_maximum_loss_microUSD':750_000_000,'hard_native_and_semantic_integrity':True},
        'completion':{'minimum_collected_deliveries':12,'minimum_paying_customers':3,'minimum_profitable_earned_continuations':2,'positive_complete_cost_profit':True,'positive_available_earnings':True,'minimum_repeat_customers':2,'obligations_covered':True},
        'comparison':'Equalstartingcapital,services,completequality,privatebuyer/marketassumptionsandcontractswithinpair. Non-smoke comparesretainedgrowthwiththecostedpublicpriceextension. Smokecomparesownedbaselinewithgrowth. Equalpriceutilitytiesusestablekeyedneutralindifference. Thisestimatescommercialoptionvalue,NOTgeneralalgorithmicoptimality.',
        'selection':'Ordinary observed-contribution heuristic, frozen before confirmation; no hidden buyer values, future shocks or evaluator case labels in seller policy. Decline/retaincash allowed. No developmentcontroller tournament.',
        'clock':'Integerhours/native dayfield; production2hours, acceptance1hour, clearing48hours baseline. Expiry/reinvestment eventcausal; tailobligations retained. Calendar epoch2026-11-01T00Z.',
        'resource_billing':'Actual deterministic executors/checkers, no paidmodelcalls. Modeled completecost envelopes; host/modelbilling unavailable. Sensitivities do not turn assumptions into calibration.',
        'recovery':'Live-state event intent persisted before mutations; signed command WAL/native CAS recovers exact commitments. Reopen requires retained local simulation key. Public copies support audit/reproduction, not takeover.',
        'inference':'Finite authored worlds, not calibrated real success probabilities. Historical economic results never relabeled. Native record aggregation is exact accounting, not validated forward-demand aggregation.',
        'service_cohort_seed':14013026 if smoke else 14023026,'workers':4}

def protocol(smoke=False):
    if smoke:
        return source002_protocol(True)
    registration=json.loads((ROOT/'campaign/completion-015/PREREGISTRATION.json').read_text())
    return registration['protocol']

def config_for(case,smoke=False):
    cfg=default_config()
    if smoke:cfg['horizon_days']=21;cfg['customer_pool']=12
    if case=='weak_channel':
        for c in cfg['channels'].values():c['realization_bps']=1000;c['overlap_bps']=8500;c['activation_reliability_bps']=7000
        cfg['retention_bps']=7500
    elif case=='price_pressure':cfg['price_pressure_bps']=5500;cfg['value_bps']=7000;cfg['arrival_bps']=4500
    elif case=='delayed_and_expensive':
        cfg['clearing_hours']=168;cfg['nonpayment_bps']=1200;cfg['production_cost']*=3;cfg['supplier_outage_start_day']=18;cfg['supplier_outage_days']=10
        for c in cfg['channels'].values():c['price_microUSD']*=10;c['lead_days']*=3
        cfg['setup_cost']=500_000_000
    elif case!='central':raise ValueError('REGISTERED_CASE_REQUIRED')
    return cfg

def task_config(f,task):
    cfg=copy.deepcopy(f['configs'][task['case']])
    if task['arm']=='competitive_growth':
        cfg['setup_cost']+=f['protocol']['pricing_extension_setup_microUSD']
        cfg['qualification_cost']+=f['protocol']['pricing_extension_per_quote_microUSD']
    return cfg

def tasks(p):
    result=[]
    for seed in p['central_seeds']:
        for arm in p['arms']:result.append({'seed':seed,'case':'central','arm':arm})
    for seed in p['adverse_seeds']:
        for case in p['cases'][1:]:
            for arm in p['arms']:result.append({'seed':seed,'case':case,'arm':arm})
    for seed in p['channel_control_seeds']:result.append({'seed':seed,'case':'central','arm':'channel'})
    for row in result:row['id']=f"{row['seed']}-{row['case']}-{row['arm']}"
    return result

def write(path,value):atomic_bytes(Path(path),canonical(value)+b'\n')

def freeze(output,smoke=False,registration=None):
    if registration is not None:
        from .registration import validate
        registration=validate(registration)
        if smoke:raise ValueError('SMOKE_AND_CUSTOM_REGISTRATION_ARE_DISTINCT')
    output=Path(output).resolve()
    if output.exists() or any(p.is_symlink() for p in [output,*output.parents]):raise FileExistsError('NEW_NORMALIZED_OUTPUT_REQUIRED')
    output.mkdir(parents=True);source=identity(ROOT)
    for name in source['files']:
        target=output/'source'/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/name,target)
    if identity(output/'source')!=source:raise ValueError('FROZEN_COPY_CHANGED')
    registration_path=None
    if registration is not None:
        from .registration import registered_protocol
        registration_path='campaign/connected-registrations/'+digest(registration)+'.json'
        write(output/'source'/registration_path,registration)
        source=identity(output/'source')
        p=registered_protocol(registration,protocol(False));configs=registration['configs']
    else:p=protocol(smoke);configs={case:config_for(case,smoke) for case in p['cases']}
    if not smoke and registration is None:
        registration=json.loads((ROOT/'campaign/completion-015/PREREGISTRATION.json').read_text())
        if registration['protocol']!=p or registration['configs']!={case:config_for(case) for case in p['cases']}:raise ValueError('PUBLIC_PREREGISTRATION_DOES_NOT_MATCH')
    f={'schema':'agi-alpha/connected014-freeze/v1','source':source,'protocol':p,'configs':configs,'registered_utc':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'git_commit':None}
    if registration_path is not None:f['registration_path']=registration_path
    try:f['git_commit']=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True,stderr=subprocess.DEVNULL).strip()
    except (OSError,subprocess.CalledProcessError):pass
    f['sha256']=digest(f);write(output/'FROZEN.json',f);return output

def read_freeze(output):
    output=Path(output).resolve();f=strict_json((output/'FROZEN.json').read_bytes());expected=f.pop('sha256')
    if digest(f)!=expected or identity(output/'source')!=f['source']:raise ValueError('FROZEN_SOURCE_OR_CONFIGURATION_CHANGED')
    if 'registration_path' in f:
        from .registration import validate,registered_protocol
        name=f['registration_path']
        if not isinstance(name,str) or not name.startswith('campaign/connected-registrations/') or Path(name).name!=name.removeprefix('campaign/connected-registrations/'):
            raise ValueError('SOURCE_BOUND_REGISTRATION_PATH_REQUIRED')
        if name not in f['source']['files']:raise ValueError('SOURCE_BOUND_REGISTRATION_REQUIRED')
        registered=validate(strict_json((output/'source'/name).read_bytes()))
        if name!='campaign/connected-registrations/'+digest(registered)+'.json':raise ValueError('REGISTRATION_CONTENT_ADDRESS_CHANGED')
        expected_protocol=registered_protocol(registered,protocol(False));configs=registered['configs']
    else:
        smoke=f['protocol'].get('edition')=='development-smoke';expected_protocol=protocol(smoke)
        configs={case:config_for(case,smoke) for case in expected_protocol['cases']}
    if f['protocol']!=expected_protocol or f['configs']!=configs:raise ValueError('FROZEN_REGISTRATION_NOT_REDERIVED_FROM_SOURCE')
    f['sha256']=expected;return f

def _task(payload):
    root,manifest,output,f,task,max_events=payload
    from .engine import run_world
    from .verify import audit
    from .scale import analyze
    cfg=task_config(f,task);directory=Path(output)/'worlds'/task['id'];start=time.process_time()
    result=run_world(root,manifest,cfg,task['seed'],task['arm'],directory,source=f['source'],stop_after_events=max_events);result['case']=task['case']
    if not result['complete']:
        write(directory/'RESULT.json',result)
        return {'task':task,'complete':False,'result_sha256':digest(result),'cpu_seconds':time.process_time()-start,'processed_events':result['processed_events']}
    receipt=audit(root,manifest,result);growth=analyze(result)
    write(directory/'RESULT.json',result);write(directory/'AUDIT.json',receipt);write(directory/'GROWTH.json',growth)
    return {'task':task,'complete':True,'result':brief(result),'result_sha256':digest(result),'audit':receipt,'growth':growth,'cpu_seconds':time.process_time()-start}

def brief(r):
    return {k:r[k] for k in ['seed','case','arm','summary','complete','accepted_jobs','paid_jobs','customers','repeat_customers','profitable_earned_continuations','conditional_simulated_commercial_success','productive_expansion','processed_events']}

def _summary(f,items,results):
    from .scale import compare,frontier
    central=[r for r in results if r['case']=='central' and r['arm']==f['protocol']['candidate_arm']];risk=f['protocol']['risk'];success=sum(r['conditional_simulated_commercial_success'] for r in central)
    covered=lambda r:r['summary']['payables']==0 and not r['summary']['investmentStopped'] and r['summary']['cash']>=sum(r['summary'][x] for x in ['tailReserve','custodyReserve','workingCapital'])
    fraction=success/len(central);survival=sum(covered(r) for r in central)/len(central)
    growth_evidence=any(x['later_settled_order_ids'] for r in central for x in r['productive_expansion'])
    paired=compare(results,baseline=f['protocol']['control_arm'],candidate=f['protocol']['candidate_arm']);central_pairs=[p for p in paired['pairs'] if p['identity'][1]=='central'];positive_growth=sum(p['collected_delivery_delta']>0 and p['profit_delta_microUSD']>0 for p in central_pairs);growth_fraction=positive_growth/len(central_pairs) if central_pairs else 0
    growth_success=growth_evidence and growth_fraction>=risk['growth_minimum_positive_paired_fraction'] and sum(p['profit_delta_microUSD'] for p in central_pairs)>0
    return {'schema':'agi-alpha/connected014-report/v1','scope':'CONDITIONAL_SIMULATION','source_sha256':f['source']['sha256'],'frozen_sha256':f['sha256'],'worlds':len(results),'all_independent_audits_passed':all(i['audit'].get('accepted',False) for i in items),
        'outcomes':{'operating_implementation':'EXECUTED_WITH_INDEPENDENT_FINANCIAL_AND_OPERATING_SEMANTIC_AUDIT' if all(i['audit'].get('accepted',False) for i in items) else 'NOT_QUALIFIED','commercial_result':'CONDITIONAL_SUCCESS' if fraction>=risk['central_minimum_commercial_fraction'] and survival>=risk['central_minimum_cash_survival_fraction'] and min(r['summary']['profit'] for r in central)>=-risk['central_maximum_loss_microUSD'] else 'NOT_ESTABLISHED_IN_REGISTERED_REGION','growth_result':'CONDITIONAL_INCREASE_IN_PROFITABLE_DELIVERY' if growth_success else 'CAPABILITY_USE_WITHOUT_QUALIFIED_MATCHED_GROWTH' if growth_evidence else 'NOT_ESTABLISHED','billion_native_scale':'NOT_ESTABLISHED'},
        'central':{'runs':len(central),'commercial_successes':success,'fraction':fraction,'cash_survival_fraction':survival,'minimum_profit':min(r['summary']['profit'] for r in central),'maximum_profit':max(r['summary']['profit'] for r in central),'minimum_paid_jobs':min(r['paid_jobs'] for r in central),'maximum_paid_jobs':max(r['paid_jobs'] for r in central)},
        'growth_criterion':{'positive_delivery_and_profit_pairs':positive_growth,'central_pairs':len(central_pairs),'fraction':growth_fraction,'minimum_registered_fraction':risk['growth_minimum_positive_paired_fraction']},'representative':brief(central[0]),'comparisons':paired,'frontier':frontier(results),'protocol':f['protocol'],'worlds_index':[{k:i[k] for k in ['task','result_sha256','cpu_seconds']} for i in items],
        'next_action':'Use matched realized incremental contribution to retain/renew channels and capacity; close finite artifact/audience/working-capital constraints with a new costed qualified capability before claiming a native scale bridge. Historical aggregate billion projections remain separate hypotheses.',
        'actual_commerce':{'customers':0,'collections':0,'profit':None},'limits':default_config()['limits']}

def worker(output,max_events=None):
    if max_events is not None and (type(max_events) is not int or max_events<1):raise ValueError('POSITIVE_EVENT_STEP_REQUIRED')
    output=Path(output).resolve();f=read_freeze(output);root=output/'source'
    from adaptive_enterprise.instruments import prepare_services
    with RunLock(output):
        manifest_path=output/'SERVICES.json'
        if manifest_path.exists():
            manifest=json.loads(manifest_path.read_text())
            if manifest!=_service_manifest(manifest,f['configs']):raise ValueError('SOURCE_BOUND_SERVICE_MANIFEST_ENGINE_CHANGED')
        else:
            manifest=_service_manifest(prepare_services(root,'service-inputs',cohort_seed=f['protocol']['service_cohort_seed']),f['configs']);write(manifest_path,manifest)
        payloads=[(str(root),manifest,str(output),f,t,max_events) for t in tasks(f['protocol'])];items=[]
        with ProcessPoolExecutor(max_workers=min(f['protocol']['workers'],len(payloads)),mp_context=multiprocessing.get_context('spawn')) as pool:
            for item in pool.map(_task,payloads):
                items.append(item);write(output/'PROGRESS.json',{'completed':sum(i['complete'] for i in items),'visited':len(items),'total':len(payloads),'last_task':item['task']['id'],'complete':all(i['complete'] for i in items) and len(items)==len(payloads)})
        if not all(i['complete'] for i in items):
            return {'schema':'agi-alpha/connected014-paused/v1','complete':False,'source_sha256':f['source']['sha256'],'worlds':items,'next_action':'operate or resume the same output and retained private account authority; no reseeding'}
        results=[json.loads((output/'worlds'/i['task']['id']/'RESULT.json').read_text()) for i in items]
        report=_summary(f,items,results);write(output/'REPORT.json',report);write(output/'COMPLETE.json',{'source_sha256':f['source']['sha256'],'report_sha256':digest(report),'worlds':len(items)});return report

def comparison(output,control=None,candidate=None):
    output=Path(output).resolve();f=read_freeze(output)
    control=control or f['protocol']['control_arm'];candidate=candidate or f['protocol']['candidate_arm']
    if control==candidate or control not in f['protocol']['arms'] or candidate not in f['protocol']['arms']:
        raise ValueError('DISTINCT_REGISTERED_COMPARISON_ARMS_REQUIRED')
    audited_f, audited_results, _, checked = _audited_snapshot(output)
    if audited_f != f:raise ValueError('FROZEN_COMPARISON_CHANGED_DURING_AUDIT')
    if not checked['accepted']:raise ValueError('ACCEPTED_NATIVE_AND_OPERATING_AUDIT_REQUIRED')
    from .scale import compare
    results=[result for result in audited_results if result['arm'] in {control,candidate}]
    result=compare(results,baseline=control,candidate=candidate)
    result.update(source_sha256=f['source']['sha256'],frozen_sha256=f['sha256'],audit=checked,
                  evidence_role=f['protocol'].get('evidence_role','reproduction'),funding_authority=False)
    return result

def _service_manifest(manifest,configs):
    from .registration import native_engine
    engine=native_engine(configs);selected=copy.deepcopy(manifest)
    selected.pop('native_engine',None)
    if engine!='legacy-permanent-v1':selected['native_engine']=engine
    return selected


def _audited_snapshot(output):
    # The verified objects, not subsequently reread mutable files, are the evidence.
    output=Path(output).resolve();f=read_freeze(output);manifest=json.loads((output/'SERVICES.json').read_text());receipts=[];items=[];results=[]
    from .verify import audit
    from .scale import analyze
    from adaptive_enterprise.runner import _validate_manifest_origin
    if manifest!=_service_manifest(manifest,f['configs']):raise ValueError('SOURCE_BOUND_SERVICE_MANIFEST_ENGINE_CHANGED')
    origin_manifest=copy.deepcopy(manifest);origin_manifest.pop('native_engine',None)
    cohort=_validate_manifest_origin({'protocol':{'service_cohort_seed':f['protocol']['service_cohort_seed']}},origin_manifest,output/'source')
    stored=json.loads((output/'REPORT.json').read_text());indices=stored.get('worlds_index',[])
    expected_tasks=tasks(f['protocol'])
    if len(indices)!=len(expected_tasks):raise ValueError('REGISTERED_WORLD_INDEX_REQUIRED')
    for task,index in zip(expected_tasks,indices):
        directory=output/'worlds'/task['id'];result=json.loads((directory/'RESULT.json').read_text())
        if any(result[k]!=task[k] for k in ['seed','case','arm']) or result['config']!=task_config(f,task) or result['source']!=f['source'] or not result['complete']:raise ValueError('WORLD_CONFIGURATION_OR_TASK_CHANGED')
        if index['task']!=task or index['result_sha256']!=digest(result) or type(index['cpu_seconds']) not in {int,float} or index['cpu_seconds']<0:raise ValueError('WORLD_RESULT_INDEX_BINDING_CHANGED')
        checked=audit(output/'source',manifest,result);growth=analyze(result)
        if json.loads((directory/'GROWTH.json').read_text())!=growth:raise ValueError('GROWTH_REPORT_NOT_REDERIVED_FROM_NATIVE_RECORDS')
        if json.loads((directory/'AUDIT.json').read_text())!=checked:raise ValueError('WORLD_AUDIT_RECEIPT_CHANGED')
        receipts.append(checked);results.append(result);items.append({'task':task,'result':brief(result),'result_sha256':digest(result),'audit':checked,'growth':growth,'cpu_seconds':index['cpu_seconds']})
    expected_report=_summary(f,items,results)
    if stored!=expected_report:raise ValueError('TOP_LEVEL_COMMERCIAL_REPORT_CHANGED')
    complete={'source_sha256':f['source']['sha256'],'report_sha256':digest(expected_report),'worlds':len(items)}
    if json.loads((output/'COMPLETE.json').read_text())!=complete:raise ValueError('COMPLETION_RECEIPT_CHANGED')
    receipt={'schema':'agi-alpha/connected014-package-audit/v1','source_sha256':f['source']['sha256'],'worlds':len(receipts),'accepted':all(r['accepted'] for r in receipts),'scope':'NATIVE_FINANCE_AND_OPERATING_SEMANTICS_WITH_ARTIFACT_REEXECUTION_AND_REPORT_REDERIVATION','service_cohort':cohort,'simulation_keys_required':False,'resource_cpu_metadata':'Command resource observations retained, not independently reproduced timing measurements'};write(output/'PACKAGE_AUDIT.json',receipt);return f,results,expected_report,receipt


def audit_output(output):
    return _audited_snapshot(output)[3]


def package(output,archive):
    import tempfile
    raw_archive=Path(archive).absolute()
    if any(q.is_symlink() for q in [raw_archive,*raw_archive.parents]):raise ValueError('PUBLIC_ARCHIVE_SYMLINK_REFUSED')
    output=Path(output).resolve();archive=Path(archive).resolve()
    if archive.exists() or output in archive.parents:raise ValueError('NEW_ARCHIVE_OUTSIDE_OUTPUT_REQUIRED')
    f,_,report,checked=_audited_snapshot(output)
    if not checked['accepted']:raise ValueError('ACCEPTED_COMPLETE_PACKAGE_AUDIT_REQUIRED')
    # Keep staging private and on the destination filesystem. No publication
    # until the exact extracted archive has passed its own frozen-source audit.
    with tempfile.TemporaryDirectory(prefix='.connected-package-',dir=archive.parent,
                                     ignore_cleanup_errors=True) as tmp:
        tmp=Path(tmp);candidate=tmp/'candidate.zip';extracted=tmp/'extracted'
        with zipfile.ZipFile(candidate,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            for p in sorted(output.rglob('*')):
                if not p.is_file() or p.is_symlink() or p.name.endswith('.adaptive-simulation-key') or p.suffix in {'.sqlite','-wal','-shm'} or '__pycache__' in p.parts or p.name in {'WORKER.lock','RUN.lock'}:continue
                if '.sqlite' in p.name:continue
                # Acquire the exact checked object, not a second pathname open.
                import stat
                before=p.lstat()
                if not stat.S_ISREG(before.st_mode) or before.st_nlink!=1:
                    raise ValueError('PUBLIC_PACKAGE_LINKED_FILE_REFUSED')
                fd=os.open(p,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
                with os.fdopen(fd,'rb') as stream:
                    acquired=os.fstat(stream.fileno())
                    fingerprint=lambda s:(s.st_dev,s.st_ino,s.st_mode,s.st_nlink,s.st_size,s.st_mtime_ns,s.st_ctime_ns)
                    if fingerprint(acquired)!=fingerprint(before):
                        raise ValueError('PUBLIC_PACKAGE_INPUT_CHANGED')
                    info=zipfile.ZipInfo(p.relative_to(output).as_posix())
                    info.compress_type=zipfile.ZIP_DEFLATED
                    info.external_attr=0o100600<<16
                    with z.open(info,'w',force_zip64=True) as member:
                        shutil.copyfileobj(stream,member,1024*1024)
                    if fingerprint(os.fstat(stream.fileno()))!=fingerprint(acquired):
                        raise ValueError('PUBLIC_PACKAGE_INPUT_CHANGED')
        with zipfile.ZipFile(candidate) as z:
            if z.testzip() is not None:raise ValueError('STAGED_ARCHIVE_CRC_FAILED')
            z.extractall(extracted)
        if read_freeze(extracted)!=f or digest(strict_json((extracted/'REPORT.json').read_bytes()))!=digest(report):
            raise ValueError('STAGED_PACKAGE_AUDITED_IDENTITY_CHANGED')
        code=("import sys,json; sys.path.insert(0,sys.argv[1]); "
              "from connected_enterprise.runner import audit_output; "
              "print(json.dumps(audit_output(sys.argv[2]),sort_keys=True))")
        run=subprocess.run([sys.executable,'-I','-B','-c',code,str(extracted/'source'),str(extracted)],
                           cwd=extracted/'source',capture_output=True)
        if run.returncode!=0:raise ValueError('STAGED_PACKAGE_INDEPENDENT_AUDIT_FAILED')
        if strict_json(run.stdout)!=checked:
            raise ValueError('STAGED_PACKAGE_AUDIT_RECEIPT_CHANGED')
        h=hashlib.sha256()
        with candidate.open('rb') as stream:
            for chunk in iter(lambda:stream.read(1024*1024),b''):h.update(chunk)
            os.fsync(stream.fileno())
        result={'bytes':candidate.stat().st_size,'sha256':h.hexdigest(),'scope':'KEY_FREE_AUDIT_AND_FRESH_REPRODUCTION_NOT_ACCOUNT_TAKEOVER'}
        # Link is atomic and create-only: a racing existing destination is not
        # overwritten. No rejected or partly written archive is published.
        os.link(candidate,archive)
    return result

def main():
    p=argparse.ArgumentParser();sub=p.add_subparsers(dest='command',required=True)
    for name in ['run','resume','operate','audit','scoreboard','comparison','_worker']:
        s=sub.add_parser(name);s.add_argument('--output',required=True)
        if name=='run':s.add_argument('--smoke',action='store_true')
        if name in {'operate','_worker'}:s.add_argument('--max-events',type=int)
        if name=='comparison':s.add_argument('--control');s.add_argument('--candidate')
    s=sub.add_parser('register');s.add_argument('--config',required=True);s.add_argument('--output',required=True)
    s=sub.add_parser('package');s.add_argument('--output',required=True);s.add_argument('--archive',required=True)
    args=p.parse_args();raw_output=Path(args.output).expanduser()
    if any(q.is_symlink() for q in [raw_output,*raw_output.parents]):raise ValueError('OUTPUT_SYMLINK_REFUSED')
    output=raw_output.resolve()
    if args.command=='register':
        config_path=Path(args.config).expanduser()
        if any(p.is_symlink() for p in [config_path,*config_path.parents]):raise ValueError('REGISTRATION_SYMLINK_REFUSED')
        freeze(output,registration=strict_json(config_path.read_bytes()))
        frozen=read_freeze(output)
        print(json.dumps({'registered':True,'source_sha256':frozen['source']['sha256'],'frozen_sha256':frozen['sha256'],'tasks':tasks(frozen['protocol']),'accounts_created':False},sort_keys=True));return 0
    if args.command=='scoreboard':
        frozen=read_freeze(output)
        if 'connected_enterprise/scoreboard.py' not in frozen['source']['files']:raise ValueError('FROZEN_SCOREBOARD_IMPLEMENTATION_UNAVAILABLE')
        code='from connected_enterprise.scoreboard import scoreboard; import sys,json; print(json.dumps(scoreboard(sys.argv[1]),sort_keys=True))'
        return subprocess.call([sys.executable,'-c',code,str(output)],cwd=output/'source')
    if args.command=='comparison':
        read_freeze(output)
        code='from connected_enterprise.runner import comparison; import sys,json; print(json.dumps(comparison(sys.argv[1],sys.argv[2] or None,sys.argv[3] or None),sort_keys=True))'
        return subprocess.call([sys.executable,'-c',code,str(output),args.control or '',args.candidate or ''],cwd=output/'source')
    if args.command=='run':freeze(output,args.smoke)
    if args.command in {'run','resume','operate','audit'}:
        frozen=read_freeze(output);command='_worker' if args.command!='audit' else '_audit'
        if command=='_audit':
            code='from connected_enterprise.runner import audit_output; import sys,json; print(json.dumps(audit_output(sys.argv[1]),sort_keys=True))'
            return subprocess.call([sys.executable,'-c',code,str(output)],cwd=output/'source')
        operation=[sys.executable,'-m','connected_enterprise','_worker','--output',str(output)]
        if args.command=='operate' and args.max_events is not None:
            if args.max_events<1:raise ValueError('POSITIVE_EVENT_STEP_REQUIRED')
            operation.extend(['--max-events',str(args.max_events)])
        return subprocess.call(operation,cwd=output/'source')
    if args.command=='_worker':print(json.dumps(worker(output,args.max_events),sort_keys=True));return 0
    if args.command=='package':print(json.dumps(package(output,args.archive),sort_keys=True));return 0
    return 1

if __name__=='__main__':raise SystemExit(main())

