"""Offline only. Use the authenticated r9 NODE installation. No private keys or submissions."""
import argparse
from contextlib import closing
from pathlib import Path
import json
from tempfile import TemporaryDirectory
import engine
from cryptogenesis import codec, sdk, submission, wallet_network
from qualification.unified_rules import StandardNativeLedger
from blind import ASSET, TERMS, freeze, load, parse, pin, require, sha


def specification(frozen,seal):
    require(frozen==freeze(frozen['registration']) and pin(seal),'invalid registration')
    return codec.digest('blind-payment-v1-terms',dict(record=frozen,seal=seal))


def evidence(spec,report,saved):
    return codec.digest('blind-payment-v1-evidence',dict(spec=spec,report=sha(report),
                        saved=sha(saved),reader=ASSET,rights=TERMS))


def verify_copy(path,node,identity,height,blocks):
    raw=load(path,16*2**20)
    header,body=raw.split(b'\n',1)
    receipt=node.receipt(identity)
    check=dict(format='sovereign.test.job.v1',verifier='job-v1',chain=node.chain.chain_id,
        anchor=node.identity['first'],id=identity,height=height,through=len(blocks),
        receipt=sha(receipt),sha256=sha(body))
    require(header==codec.canonical(check),'wrong Wallet receipt')
    require(body==receipt+b'\n'+codec.canonical(node.head)+b'\n'+
            b''.join(codec.canonical(block)+b'\n' for block in blocks),'different Wallet history')


def reconcile(feed,external,expected,receipt):
    """Compare at the exact independently pinned export height. No live finality assertion."""
    engine.keyless()
    engine.StandardCrypto.generate=engine.readonly
    profile=engine.read(feed/'profile.json')
    first=engine.read(feed/'1.json')
    head=engine.read(feed/'head.json')
    require(engine.digest(dict(profile=profile,first=first,head=head))==external,'wrong history')
    g=profile['genesis']
    require(g.get('native_compute',{}).get('profile')=='sovereign-native-compute-valueless-v1',
            'unsupported Compute history')
    identity=dict(profile=profile,pin=wallet_network.profile_pin(profile),archive=True,
                  first=engine.digest(first),origin=engine.digest(head))
    with TemporaryDirectory() as tmp:
        dbfile=Path(tmp)/'verified.sqlite'
        with closing(engine.connect(dbfile,create=True)) as db:
            engine.Node(db,identity).sync(feed)
        with closing(engine.connect(dbfile)) as db:
            node=engine.Node.load(db)
            chain=node.chain
            name=expected['job']
            job=chain.state['compute']['jobs'][name]
            require(set(expected)=={'job','worker','sponsor','reviewer','arbiter','spec','evidence','verdict'} and
                    all(job[k]==v for k,v in expected.items() if k!='job'),'different terms or evidence')
            require(job['amount']==15 and job['status']=='settled' and job['escrow']==0 and
                    job['reason']=='accepted','not paid once under original terms')
            replay=StandardNativeLedger(g,engine.StandardCrypto())
            blocks=[]
            actions=[]
            changes=[]
            fees=0
            for h,raw in db.execute('SELECT height,seal FROM blocks ORDER BY height'):
                block=codec.loads(raw)['native_block']
                before=replay.state['compute']['jobs'].get(name)
                replay.commit(block)
                sdk.native_supply(replay)
                after=replay.state['compute']['jobs'].get(name)
                blocks.append(block)
                for item in block['body']['transactions']:
                    tx=item['body']
                    payload=tx['payload']
                    if tx['kind']=='replace_validator' and before and before['escrow']:
                        require(before==after and after['escrow']==15,'obligation changed')
                        changes.append(h)
                    if tx['kind']!='compute' or payload['input'].get('job')!=name:
                        continue
                    action=payload['action']
                    actions.append(action)
                    fees+=payload['fee']
                    if action=='job_commission':
                        require(job['expires']==h+250,'different deadline')
                    if action=='job_settle':
                        paid_h=h
                        paid_id=submission.transaction_id(item)
            require(actions==['job_commission','job_submit','job_review','job_accept','job_settle'],
                    'unexpected Job path, preserve disputes and refunds for separate review')
            require(changes and replay.state==chain.state and replay.tip==chain.tip,'missing continuity')
            verify_copy(receipt,node,paid_id,paid_h,blocks)
            return dict(settlement=paid_id,height=paid_h,through=chain.height,change=changes,
                        job_fees=fees,amount=15,receipt=sha(node.receipt(paid_id)),
                        supply=sdk.native_supply(replay),independent_acceptance=None,signing=False)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('frozen',type=Path)
    p.add_argument('seal')
    p.add_argument('--delivery',type=Path,help='directory with retained.json and retained.jsonl')
    p.add_argument('--replay',nargs=4,metavar=('FEED','HISTORY_PIN','AUTHENTICATED_EXPECTATIONS','WALLET_COPY'))
    a=p.parse_args()
    spec=specification(parse(load(a.frozen,65536)),a.seal)
    print('spec',spec)
    if a.delivery:
        report=load(a.delivery/'retained.json',65536)
        saved=load(a.delivery/'retained.jsonl',16*2**20)
        require(parse(report)['seal']==a.seal and parse(report)['saved_sha256']==sha(saved),'delivery mismatch')
        proof=evidence(spec,report,saved)
        print('evidence',proof)
    if a.replay:
        require(a.delivery is not None,'supply delivery')
        feed,external,decision,copy=a.replay
        expected=parse(load(Path(decision),65536))
        require(expected['spec']==spec and expected['evidence']==proof,'unrelated decision')
        print(json.dumps(reconcile(Path(feed),external,expected,Path(copy)),indent=2))


if __name__=='__main__':
    main()
