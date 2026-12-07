# SPDX-License-Identifier: Apache-2.0
"""Run the five application components on a new, locally certified SOVEREIGN TEST history."""

import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
from shutil import copytree
from subprocess import run
import sys
from tempfile import TemporaryDirectory


RC12_SOURCE = "86b5dbd2a4f0d455a1c33411423fd4a91e31b2aa"
RC13_SOURCE = "8aa36391db8cadd0fc80e74527261f6de66e31f9"
RC13_WHEEL_SHA256 = "546d503338fc85fbc708fac860fb5c3200ec84e320d9cd40a20f8e56439eb5de"


def parse_args():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("alpha", "jobs", "fleet", "manager"):
        parser.add_argument("--" + name, required=True, type=Path)
    parser.add_argument("--foundation-release", choices=("rc12", "rc13"), default="rc12",
                        help="historical RC.12 or source-qualified RC.13")
    parser.add_argument("--trusted-source", help="independently selected foundation Git revision, required for RC.13")
    parser.add_argument("--output", type=Path, help="new directory for signed TEST history and the replay report")
    return parser.parse_args()


if __name__ == "__main__":
    arguments = parse_args()
    if arguments.foundation_release == "rc13":
        if arguments.trusted_source != RC13_SOURCE:
            raise SystemExit("RC.13 requires its independently selected trusted source")
        sys.pycache_prefix = os.devnull
        sys.dont_write_bytecode = True
        sys.path.insert(0, str(arguments.manager.resolve(strict=True) / "scripts/integrations"))
        try:
            from sovereign_foundation_release import prepare_wallet_imports
        except ImportError as error:
            raise SystemExit("RC.13 requires AGIJobManager with foundation profile verification") from error
        # Authenticate the installed wallet bytes before their first import.
        prepare_wallet_imports()


from cryptogenesis import sdk, wallet
from qualification import institution_fixture
from qualification.checkpoint_sync import state_head
from qualification.frontier_capture_campaign import Trial, campaign_history, commit
from qualification.unified_rules import StandardNativeLedger
from qualification.wallet_journey import SealingFixture
from sovereign_compute import frontier_capture as capture
from sovereign_compute import job_workspace, native_jobs, native_sdk, omega_assets, omega_campaign, omega_capital, omega_commerce

PRODUCT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(PRODUCT), str(PRODUCT / "tests")]
from bridge import frontier_capture, frontier_capture_native, workshop
from bridge.server import LOADED_SOURCE_SHA256
from bridge.workflows import WorkflowService
from test_workshop import AuthoredTransport, candidate


OWNER, BUYERS, WORKER, REVIEWER, ARBITER = "worker-0", ("sponsor-2", "sponsor-3"), "worker-1", "reviewer-2", "arbiter"
ASSET, PRICE, ESCROW = 1, 12_000, 3_200
CREATE_HANDOFF = """
import { readFileSync } from 'node:fs';
import { createJoinMission, runJoinExperiment } from './examples/successor-alpha/engine.mjs';
import { appendCycle, createProject } from './examples/successor-alpha/project.mjs';
import { createNativeHandoff } from './examples/successor-alpha/continuity.mjs';
import { computeInstalledSourceHash } from './examples/successor-alpha/native-cli.mjs';

const { leftCsv, rightCsv, foundationLabel } = JSON.parse(readFileSync(0, 'utf8'));
const sourceHash = await computeInstalledSourceHash();
const mission = createJoinMission({ leftCsv, rightCsv, leftKey: 'sku', rightKey: 'key' });
const project = appendCycle(createProject({ name: 'Reconcile a fresh licensed catalog' }),
    { mission, result: await runJoinExperiment(mission), sourceHash });
process.stdout.write(await createNativeHandoff(project, {
    route: 'AGIALPHA', sourceHash, owner: 'disposable-test-owner', reviewMinutes: 10,
    rights: { dataClass: 'synthetic', source: `Licensed HARNESS instrument on ${foundationLabel} TEST`, license: 'Apache-2.0' },
}));
"""


class TestHistory(Trial):
    def __init__(self, directory):
        crypto, validators, keys, genesis = institution_fixture.material()
        omega_campaign.policies(genesis)["native_compute"].update({
            "omega_commerce": omega_commerce.PROFILE, native_jobs.BOUND_FIELD: native_jobs.BOUND_PROFILE,
        })
        genesis[omega_capital.FIELD] = omega_capital.PROFILE
        self.committee = SealingFixture(StandardNativeLedger(genesis, crypto), validators, keys)
        self.directory, self.keys = directory, keys
        self.supply = sdk.native_supply(self.chain)["total"]
        self.initial_collector = self.chain.state["accounts"]["collector"]["balance"]
        self.fees = 0
        self.last_packet = None
        directory.mkdir(mode=0o700)
        wallet.write_json(directory / "genesis.json", genesis)

    def envelope(self, proposal):
        self.last_packet = super().envelope(proposal)
        return self.last_packet


def require(condition, message):
    if not condition:
        raise ValueError(message)


def refuse(operation, message):
    try:
        operation()
    except ValueError as error:
        if message in str(error):
            return
        raise
    raise ValueError("An invalid operation unexpectedly prepared a proposal: " + message)


def node(args, *, cwd, data=None):
    result = run(["node", *map(str, args)], cwd=cwd, input=data, capture_output=True)
    if result.returncode:
        raise RuntimeError(result.stderr.decode("utf-8", errors="replace").strip())
    return result.stdout


def save(path, data):
    with path.open("xb") as stream:
        stream.write(data)
    return path


def construction(trial, service, trusted_source):
    named_right = omega_assets.asset_id(trial.chain.chain_id, ASSET)
    rights = {"schema": capture.RIGHTS, "mode": "controlled", "asset": named_right,
              **{key: commit(key, "Fixture owner retains the instrument and licenses local operation")
                 for key in ("attribution", "licence", "operations", "ownership", "revenue")}}
    policy = {"schema": capture.POLICY, "classes": ["A", "B"],
              "criterion": commit("criteria", "Normalize the fixture catalog's half-unit keys"),
              **{key: commit(key, "Check exact normalized keys; keep the direct expression as a control")
                 for key in ("baseline", "method", "trust", "disputes")},
              "limits": {"evidence_bytes": 262_144, "verification_cpu_ms": 60_000}}
    opportunity = capture.opportunity_id("catalog", "half-unit-conversion", commit("fixture", "synthetic catalogs"))
    agreement = {
        "schema": capture.AGREEMENT, "route": capture.BOUND_ROUTE, "chain_id": trial.chain.chain_id, "source": trusted_source,
        "opportunity": opportunity, "revision": capture.revision_id(opportunity, None, commit("policy", policy)),
        "reward_class": "FC-I", "milestone": "fixture-normalizer", "sponsor": "sponsor-0", "worker": OWNER,
        "reviewer": "reviewer-0", "arbiter": ARBITER, "amount": 11, "expires": 50, "policy": capture.policy_id(policy),
        "rights": capture.rights_id(rights), "dependencies": [],
    }
    references = {"commission": trial.certify(capture.prepare(trial.chain, agreement, "commission"))}
    current = workshop.register(service, {
        "request_id": "1" * 32, "provider": "fixture", "model": "author", "consent": "local", "family": "custom",
        "objective": "Normalize legacy catalog keys stored in half units",
        "context": "Input x is a local half-unit key. Output result is twice x.",
        "cases": [{"input": {"x": x}, "expected": {"result": x * 2}} for x in (1, 3, 90317)],
    })
    service.step(current["id"])
    local = frontier_capture.inspect(service, {"run_id": current["id"]})
    packet = frontier_capture.prepare(service, {
        "run_id": current["id"], "revision": local["revision"], "artifact": "instrument.json",
        "agreement_json": json.dumps(agreement), "references": {},
    })
    require(packet["native_job_id"] == capture.job_id(agreement), "HARNESS and the native wallet derived different Jobs")
    refuse(lambda: frontier_capture_native.prepare_handoff(trial.chain, {
        **packet, "native_job_id": packet["entitlement_id"][:64],
    }), "does not name the agreement's sponsor-bound native Job")
    refuse(lambda: frontier_capture_native.prepare_handoff(trial.chain, {
        **packet, "evidence_commitment": agreement["rights"],
    }), "handoff commitments disagree")
    handoff = service.root / "handoff.json"
    checkpoint = service.root / "commission-checkpoint.json"
    wallet.write_json(handoff, packet)
    wallet.write_json(checkpoint, state_head(trial.chain))
    if trusted_source == RC13_SOURCE:
        command = [sys.executable, "-I", "-B", "-X", f"pycache_prefix={os.devnull}"]
        if sys.flags.no_site:
            command.append("-S")
        command.append(str(PRODUCT / "bridge/frontier_capture_native.py"))
    else:
        command = [sys.executable, "-B", "-m", "bridge.frontier_capture_native"]
    prepared = run([*command, str(trial.directory), str(handoff), "--head", str(checkpoint)],
                   cwd=PRODUCT, capture_output=True, check=True)
    references["submit"] = trial.certify(json.loads(prepared.stdout))
    disclosure = {key: packet[key] for key in ("evidence", "salt")}
    decision = {"schema": capture.VERDICT, "agreement": packet["agreement_id"],
                "evidence": packet["evidence_commitment"], "policy": agreement["policy"],
                "review": commit("review", local["acceptance"]), "reviewer": agreement["reviewer"], "approve": True}
    for phase in ("review", "accept"):
        references[phase] = trial.certify(capture.prepare(trial.chain, agreement, phase, **disclosure, verdict=decision))
    references["settle"] = trial.certify(capture.prepare(trial.chain, agreement, "settle"))
    instrument = service.root / packet["flywheel"]["record"]["instrument"]["path"]
    require(sha256(instrument.read_bytes()).hexdigest() == packet["local"]["portable_commitments_sha256"]["artifact"],
            "Source instrument differs from the actual workshop artifact")
    document = {"schema": omega_assets.SCHEMA, "type": "catalog-normalizer", "version": "v1",
                "implementation": omega_assets.artifact_commitment(instrument), "rights": agreement["rights"],
                "capabilities": ["legacy-catalog-keys"],
                "qualification": {"job": packet["native_job_id"], "spec": packet["agreement_id"],
                                  "evidence": packet["evidence_commitment"]}}
    trial.certify(asset_action(trial, OWNER, "register", {"description": document}))
    return current["id"], document, instrument, (agreement, disclosure, decision, references)


def asset_action(trial, actor, action, fields):
    return omega_assets.prepare(trial.chain, actor, action, ASSET, fields)["proposal"]


def sale(trial, document, buyer):
    trial.certify(asset_action(trial, OWNER, "quote-licence", {
        "recipient": buyer, "rights": ["operate"], "until": 90, "exclusive": False, "revocable": False,
        "price": PRICE, "deadline": 55,
    }))
    quote = omega_assets.inspect(trial.chain, ASSET, document, account=buyer)["principal"]["paid_quote"]
    purchase = trial.certify(asset_action(trial, buyer, "buy-licence", {"quote": quote}))
    packet = trial.last_packet
    trial.certify(asset_action(trial, buyer, "operate", {"capability": 1}))
    paid = omega_commerce.purchase_receipt(trial.chain, packet)["settlement"]
    require(paid["paid_test_units"] == PRICE and paid["buyer"] == buyer, "The accepted purchase differs from the sale")
    return purchase, packet


def fresh_catalog(service, capability, values):
    keys = []
    for value in values:
        execution = service.reuse(capability, {"x": value})
        keys.append(execution["outputs"]["instrument.json"]["output"]["result"])
    control = [2 * value for value in values]
    require(keys == control, "Licensed instrument and direct normalization disagree")
    return {"leftCsv": "sku,name\n" + "".join(f"{key},item-{i}\n" for i, key in enumerate(keys)),
            "rightCsv": "key,name\n" + "".join(f"{key},item-{i}\n" for i, key in enumerate(reversed(control)))}


def successor(trial, service, capability, paths, folder, buyer, values, purchase, purchase_packet, asset,
              foundation_release, trusted_source):
    alpha, jobs, fleet, manager = paths
    cli = alpha / "examples/successor-alpha/native-cli.mjs"
    inputs = fresh_catalog(service, capability, values)
    inputs["foundationLabel"] = "RC.13" if foundation_release == "rc13" else "RC.12"
    handoff = save(folder / "handoff.json", node(["--input-type=module", "-e", CREATE_HANDOFF], cwd=alpha,
                                               data=json.dumps(inputs).encode("ascii")))
    orders = node([cli, "sovereign-order", handoff], cwd=folder)
    evidence_job = next(row["jobId"] for row in json.loads(orders)["jobs"] if row["family"] == "evidence")
    export = save(folder / "orders.json", orders)
    order = node([jobs / "integrations/alpha-agent/sovereign-work-order.mjs", export, evidence_job], cwd=folder)
    order_file = save(folder / "order.json", order)
    policy = {"schema": capture.POLICY, "classes": ["A", "B"], "limits": {"evidence_bytes": 262_144,
              "verification_cpu_ms": 60_000}, **{label: commit(label, "Exact catalog reconciliation and Fleet replay")
                                              for label in ("criterion", "baseline", "method", "trust", "disputes")}}
    rights = {"schema": capture.RIGHTS, "mode": "controlled", "asset": omega_assets.asset_id(trial.chain.chain_id, ASSET),
              **{label: commit(label, [asset["implementation"], purchase["transaction"], buyer])
                 for label in ("attribution", "licence", "operations", "ownership", "revenue")}}
    # Keep the original three-argument Manager API usable by historical RC.12 installations.
    selection = {"foundation_release": foundation_release, "trusted_source": trusted_source} if foundation_release == "rc13" else {}
    agreement = manager.create_job(trial.chain, order, {
        "chainId": trial.chain.chain_id, "workOrderSha256": sha256(order).hexdigest(), "sponsor": OWNER,
        "worker": WORKER, "reviewer": REVIEWER, "arbiter": ARBITER, "amount": str(ESCROW), "expires": "60",
        "policy": policy, "rights": rights,
    }, **selection)["agreement"]
    require(agreement["source"] == trusted_source, "Manager agreement differs from the selected foundation source")
    identity = omega_capital.job_id(purchase["transaction"])
    terms = {**{key: agreement[key] for key in omega_capital.TERMS - {"spec"}},
             "spec": capture.agreement_id(agreement)}

    def prepare_funding():
        return omega_capital.prepare(trial.chain, OWNER, purchase_packet, terms)

    refuse(lambda: omega_capital.prepare(trial.chain, OWNER, purchase_packet, {
        **terms, "reviewer": "reviewer-1",
    }), "requires distinct successor roles and excludes enrolled affiliates")
    funded = trial.certify(prepare_funding())
    reserve = omega_capital.inspect(trial.chain, purchase["transaction"])
    require(reserve["status"] == "open" and int(reserve["escrow_units"]) == ESCROW,
            "The certified purchase failed to fund the complete successor obligation")
    refuse(prepare_funding, "already allocated")

    returned = folder / "return.json"
    node([cli, handoff, returned], cwd=folder)
    manifest = node([cli, "sovereign-evidence", handoff, returned], cwd=folder)
    manifest_file = save(folder / "manifest.json", manifest)
    review = node([fleet / "engineering/sovereign/review.mjs", cli, order_file, handoff, returned, manifest_file], cwd=folder)
    evidence = manager.delivery_evidence(agreement, order, manager.order_details(order), manifest)
    opening = capture.evidence_id(agreement, evidence, capture.new_salt())

    def action(account, phase, data):
        proposal = job_workspace.prepare(trial.chain, account, identity, phase, trial.chain.state_commitment(), data)
        return trial.certify(proposal["proposal"])

    submitted = action(WORKER, "submit", {"evidence": opening})
    reviewed = action(REVIEWER, "review", {"verdict": commit("fleet-review", sha256(review).hexdigest()), "approve": True})
    accepted = action(OWNER, "accept", {})
    settled = action(WORKER, "settle", {})
    return {**({"agreement": agreement} if foundation_release == "rc13" else {}),
            "buyer": buyer, "purchase": purchase, "job": identity, "funded": funded, "submitted": submitted,
            "reviewed": reviewed, "accepted": accepted, "settled": settled, "spec": terms["spec"], "opening": opening,
            "order_sha256": sha256(order).hexdigest(), "fleet_review_sha256": sha256(review).hexdigest(),
            "fresh_inputs": len(values), "same_inputs_as_direct_control": True}


def qualify(directory, paths, *, foundation_release="rc12", trusted_source=None):
    foundation = None
    if foundation_release == "rc13":
        require(trusted_source == RC13_SOURCE, "RC.13 requires its independently selected trusted source")
        verifier = getattr(paths[3], "verify_foundation_release", None)
        require(callable(verifier), "RC.13 requires AGIJobManager with foundation profile verification")
        foundation = verifier(foundation_release, trusted_source)
        require(foundation["release"] == "rc13" and foundation["source"] == trusted_source
                and foundation["wheelSha256"] == RC13_WHEEL_SHA256 and foundation["installedWalletMembers"] == 810,
                "Installed Manager foundation identity differs from the selected RC.13 release")
    else:
        require(foundation_release == "rc12" and trusted_source in (None, RC12_SOURCE),
                "RC.12 requires its historical trusted source")
        trusted_source = RC12_SOURCE
    trial = TestHistory(directory / "history")
    service = WorkflowService(AuthoredTransport(candidate("2 * x")), directory / "work",
                              server_source_sha256=LOADED_SOURCE_SHA256)
    try:
        capability, document, instrument, origin = construction(trial, service, trusted_source)
        successors = []
        for index, buyer in enumerate(BUYERS):
            output = directory / buyer
            output.mkdir()
            purchase, packet = sale(trial, document, buyer)
            values = range(100 + index * 20, 104 + index * 20)
            successors.append(successor(trial, service, capability, paths, output, buyer, values,
                                        purchase, packet, document, foundation_release, trusted_source))
        raw_instrument = sha256(instrument.read_bytes()).hexdigest()
    finally:
        service.close()

    head = state_head(trial.chain)
    history = campaign_history(trial.directory, head)
    try:
        agreement, disclosure, decision, references = origin
        certificate = capture.certificate(history, agreement, **disclosure, verdict=decision, transactions=references)
        parent = capture.verify(history, head, trusted_source, certificate)
        chain = history.ledger
        asset_proof = omega_assets.prove(chain, ASSET, document)
        pins = {"chain_id": head["chain_id"], "height": head["height"], "tip": head["block_id"], "root": head["state_root"]}
        owner = chain.state["accounts"][OWNER]["compute_id"]
        for follow in successors:
            principal = chain.state["accounts"][follow["buyer"]]["compute_id"]
            view = omega_assets.verify(asset_proof, genesis=chain.genesis, pins=pins, principal=principal)
            require(view["owner_id"] == owner and view["qualification"] == "exact-settled-job"
                    and view["principal"]["operation_sequence"] == 1 and view["principal"]["can_operate"],
                    "The qualified ownership and operating right must survive replay")
            allocation = omega_capital.inspect(chain, follow["purchase"]["transaction"])
            job_proof = native_sdk.record_proof(chain, "jobs", follow["job"])
            job = native_sdk.verify_record_proof(job_proof, head["state_root"], "jobs", follow["job"])
            require(job["status"] == "settled" and job["escrow"] == 0 and native_jobs.payable(job) == ESCROW
                    and job["spec"] == follow["spec"] and job["evidence"] == follow["opening"]
                    and int(allocation["gross_units"]) == PRICE and allocation["escrow_units"] == "0",
                    "Keyless replay disagrees with the successor terms or sale proceeds")
            follow.update({"paid_test_units": ESCROW, "sale_test_units": PRICE, "escrow_test_units": 0})
        supply = sdk.native_supply(chain)
        require(supply["total"] == trial.supply and supply["job_escrow"] == "0", "Unexpected terminal native custody")
        if foundation_release == "rc13":
            certificate_path = directory / "harness-certificate.json"
            wallet.write_json(certificate_path, certificate)
            profile = {"scope": "authored fixture, one administrator, RC.13 valueless TEST", "foundation": foundation,
                       "harness_certificate_sha256": sha256(certificate_path.read_bytes()).hexdigest()}
        else:
            profile = {"scope": "authored fixture, one administrator, RC.12 valueless TEST", "rc12_source": RC12_SOURCE}
        return {**profile,
                "head": head, "harness_job": parent["job"], "harness_paid_test_units": parent["accounting"]["paid"],
                "instrument_sha256": raw_instrument, "successors": successors, "native_supply": supply,
                "compounding": "No advantage over the direct normalization control was demonstrated."}
    finally:
        history.close()


def main(args):
    sys.path.insert(0, str(args.manager.resolve(strict=True) / "scripts/integrations"))
    import sovereign_work

    paths = (args.alpha.resolve(strict=True), args.jobs.resolve(strict=True), args.fleet.resolve(strict=True), sovereign_work)
    old_mask = os.umask(0o077)
    try:
        with TemporaryDirectory(prefix="sovereign-ecosystem-test-") as folder:
            directory = Path(folder)
            receipt = qualify(directory, paths, foundation_release=args.foundation_release, trusted_source=args.trusted_source)
            if args.output:
                args.output.mkdir(mode=0o700, exist_ok=False)
                copytree(directory / "history", args.output / "history")
                if args.foundation_release == "rc13":
                    save(args.output / "harness-certificate.json", (directory / "harness-certificate.json").read_bytes())
                wallet.write_json(args.output / "replay-report.json", receipt)
            print(json.dumps(receipt, indent=2, sort_keys=True))
    finally:
        os.umask(old_mask)


if __name__ == "__main__":
    main(arguments)
