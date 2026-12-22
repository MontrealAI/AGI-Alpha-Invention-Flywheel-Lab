"""Unsigned test of the installed CRYPTOGENESIS escrow reducer. No live transactions."""
from copy import deepcopy
from pathlib import Path
from hashlib import sha256
import json
import sys

from cryptogenesis.codec import digest
from cryptogenesis.ledger import LedgerError
from sovereign_compute import native_jobs
from qualification.unified_network import StandardCrypto
from qualification.unified_rules import StandardNativeLedger

ROOT=Path(__file__).resolve().parent


def check(ok,reason):
    if not ok:
        raise ValueError(reason)


def exercise(reader,fixtures):
    sha=lambda path:sha256(path.read_bytes()).hexdigest()
    check(sha(reader)=='4b93df1e85c43c026a086b71dc4419db33c37c5fca2bcd9a8664de3889a82bf2','different reader')
    check(sha(ROOT/'TERMS.md')=='916f3ab4e6e056fec1c0e4bc4b526e6a123cb83498d0002753ad9ebc76ed2be6','changed terms')
    asset=dict(format='payment-v1',code=sha(reader),terms=sha(ROOT/'TERMS.md'),
               obligations='preserve notices and independently authenticate every new reference',
               sources={p:sha(ROOT/p) for p in ('build.py','reader.html','examples.py','test_reader.py','compare.py')},
               measurement=sha(ROOT/'observations.json'))
    state=dict(accounts={k:{'balance':60} for k in ('sponsor','reader-a','reader-b','review','judge')},
               compute={'jobs':{}})
    def credit(actor,value):
        state['accounts'][actor]['balance']+=value
    def step(actor,action,data,height,refuse=False):
        before=deepcopy(state)
        try:
            native_jobs.apply(state,actor,'job_'+action,data,height,credit)
        except LedgerError:
            check(refuse and state==before,'unexpected refusal or mutation')
        else:
            check(not refuse,'unexpected success')
        check(sum(v['balance'] for v in state['accounts'].values())+
              sum(j['escrow'] for j in state['compute']['jobs'].values())==300,'value drift')
    rows=[]
    for index,mission in enumerate(('A','B')):
        folder=fixtures/mission
        trust=json.loads((folder/'trust.json').read_bytes())
        genesis=trust['profile']['genesis']
        native=StandardNativeLedger(genesis,StandardCrypto())
        check(native.chain_id==trust['profile']['chain_id'] and native.compute_config() is None,'archive scope')
        check(sha(folder/'trust.json')==['cdaad12744b85c95fcfa61eaec9d74948c0e98a4e2a1fa817cad1f60f5b0950b',
                                          '55ed522d41ec9bb93ae38013449d4791aa49b311489197c78fda3f1190828655'][index],
              'wrong history')
        tx=['6dd96d1f244dafa5007ea3d72b0b8a20cb33d1a1611e3d930e4c12a221dc42ca',
            '36ec84b894ba5f84638f0418810af6714eeb0b25b8c108c6a87bf670aeabfdad'][index]
        h=1+index*6
        worker=['reader-a','reader-b'][index]
        job='receipt-'+mission.lower()
        spec=digest('test-receipt-terms-v1',dict(terms_sha256=asset['terms'],mission=mission,expected=tx,anchor=sha(folder/'trust.json')))
        terms_job=dict(job=job,spec=spec,worker=worker,reviewer='review',arbiter='judge',amount=15,expires=h+250)
        step('sponsor','commission',terms_job,h)
        step('sponsor','commission',terms_job,h,True)
        check(state['compute']['jobs'][job]['escrow']==15,'escrow')
        proof=folder/'payment-h7.jsonl'
        check(json.loads(proof.read_bytes().splitlines()[0])['id']==tx,'wrong evidence')
        evidence=digest('test-receipt-asset-v1',dict(spec=spec,asset=asset,proof=sha(proof)))
        submission=dict(job=job,spec=spec,evidence=evidence)
        step(worker,'submit',dict(submission,spec=evidence),h+1,True)
        step(worker,'submit',submission,h+1)
        vote=dict(submission,verdict=digest('fixture-decision-v1',submission))
        step(worker,'review',dict(vote,approve=True),h+2,True)
        step('review','review',dict(vote,approve=True),h+2)
        step(worker,'settle',dict(job=job),h+3,True)
        step('sponsor','accept',dict(vote,evidence=spec),h+3,True)
        step('sponsor','accept',vote,h+3)
        step(worker,'settle',dict(job=job),h+4)
        step('sponsor','settle',dict(job=job),h+5,True)
        check(state['accounts'][worker]['balance']==75,'wrong payout')
        rows.append(deepcopy(state['compute']['jobs'][job]))
    # A separate negative control. No simulated change to either payment archive.
    step('sponsor','commission',dict(terms_job,job='timeout',expires=263),13)
    step('sponsor','refund',dict(job='timeout'),263,True)
    step('sponsor','refund',dict(job='timeout'),264)
    step('sponsor','refund',dict(job='timeout'),265,True)
    check(state['accounts']['sponsor']['balance']==30 and
          all(j['escrow']==0 for j in state['compute']['jobs'].values()),'refund')
    return dict(mode='unsigned in-memory reducer only',asset=asset,simulated=rows,expiry_refund=15,
                live_job_receipt=None,independent_review=None,fees_measured=None,chain_authority=False)


if __name__=='__main__':
    print(json.dumps(exercise(Path(sys.argv[1]),Path(sys.argv[2])),sort_keys=True,indent=2))
