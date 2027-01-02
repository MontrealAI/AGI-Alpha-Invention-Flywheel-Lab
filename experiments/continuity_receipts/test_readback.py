"""Optional regression on the existing 12-block local proof, never independent evidence."""
from pathlib import Path
import sys
from blind import require, load, parse
from native_readback import reconcile

HISTORY='faf0bb48f0c9f5f135f7b2fc3b021e0373c6dcf97db9706036831d33897f40fa'
PLAN='1bdc1bd51edb2acabd437835350355715dafe87559273fd3e92a30de437e866b'


def exercise(kit):
    from blind import sha
    raw=load(kit/'asset/reducer.json',65536)
    require(sha(raw)==PLAN,'wrong original plan')
    row=parse(raw)['simulated'][0]
    expected={k:row[k] for k in ('worker','sponsor','reviewer','arbiter','spec','evidence','verdict')}
    expected['job']='receipt-a'
    first=kit/'06-settlement-A.jsonl'
    got=reconcile(kit/'history',HISTORY,expected,first)
    require(got['height']==6 and got['through']==12 and got['job_fees']==15 and got['change']==[2]
            and got['receipt']=='9669624b273519267e729281b77ff0c6be6593fadeb9ef2ca74394df2e4a41d1','wrong receipt')
    print('MATCH existing fixture A. No independent decision.',flush=True)
    for pin,decision,copy,reason in [('0'*64,expected,first,'wrong history'),
           (HISTORY,dict(expected,evidence=expected['spec']),first,'different terms or evidence'),
           (HISTORY,expected,kit/'11-settlement-B.jsonl','wrong Wallet receipt')]:
        try:
            reconcile(kit/'history',pin,decision,copy)
        except ValueError as error:
            require(str(error)==reason,'unexpected failure')
            print('REFUSED',reason,flush=True)
        else:
            raise AssertionError(reason)


if __name__=='__main__':
    exercise(Path(sys.argv[1]))
