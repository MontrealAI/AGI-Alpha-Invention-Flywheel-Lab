"""Prepare public test inputs from two pinned archives. No signing or executable loading."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile
from io import BytesIO
import argparse
import json

A = '6804d3297c89f08c44a08022cff8c596c7d418ce41997a7207e052701e73414b'
B = 'c22b74438da2b0cbf9db2906fd13ed321835f124ae06248c9dbd4a802e3366db'
def sha(raw):
    return sha256(raw).hexdigest()


def wire(item):
    return json.dumps(item,sort_keys=True,separators=(',',':')).encode()


def prepare(src,target,digest,label):
    raw = src.read_bytes()
    if sha(raw) != digest:
        raise ValueError('wrong public fixture')
    target.mkdir()
    with ZipFile(BytesIO(raw)) as z:
        def read(k):
            return json.loads(z.read(k+'.json'))
        pins = read('pins')
        trust = wire(dict(profile=read('profile'),first=read('1')))
        (target/'trust.json').write_bytes(trust)
        history = z.read('history.jsonl').splitlines()
        height = 4 if label == 'before' else 6
        receipt = wire(read(label))
        for h in (height,7):
            body = b'\n'.join([receipt,wire(read(str(h))),*history[1:h+1]])+b'\n'
            header = dict(anchor=pins['first'],chain=pins['chain'],format='sovereign.test.payment.v1',
                          verifier='payment-v1',height=height,id=pins[label],receipt=sha(receipt),
                          sha256=sha(body),through=h)
            proof = wire(header)+b'\n'+body
            if height == 4 and z.read(f'payment-h{h}.jsonl') != proof:
                raise ValueError('not original wallet download')
            (target/f'payment-h{h}.jsonl').write_bytes(proof)
        # Fixture operators publish references separately. A verifier never imports this file.
        return ' '.join(['TEST1',sha(trust),pins['profile'],pins[label],'7'])


if __name__=='__main__':
    p = argparse.ArgumentParser(description=__doc__)
    for name in ('hybrid','second','out'):
        p.add_argument(name,type=Path)
    args=p.parse_args()
    args.out.mkdir()
    for name,src,digest,label in [('A',args.hybrid,A,'before'),('B',args.second,B,'after'),('C',args.second,B,'before')]:
        print(name,prepare(src,args.out/name,digest,label))
