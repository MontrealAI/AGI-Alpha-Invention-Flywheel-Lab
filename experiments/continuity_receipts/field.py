"""Offline, read-only comparison on new payment-v1 work. No wallet or settlement authority."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import resource
from tempfile import TemporaryDirectory
import time

ASSET='4b93df1e85c43c026a086b71dc4419db33c37c5fca2bcd9a8664de3889a82bf2'
TERMS='916f3ab4e6e056fec1c0e4bc4b526e6a123cb83498d0002753ad9ebc76ed2be6'
TEMPLATE='909fc9ef4379b9a80e1f394ee94fc768448ef9cdcfe0f6026ce887352ffd1797'


def sha(raw):
    return sha256(raw).hexdigest()


def require(ok):
    if not ok:
        raise ValueError('input or result mismatch')


def load(path,limit):
    with path.open('rb') as f:
        data=f.read(limit+1)
    require(0<len(data)<=limit)
    return data


def measure():
    uses=[resource.getrusage(w) for w in (resource.RUSAGE_SELF,resource.RUSAGE_CHILDREN)]
    return time.monotonic_ns(),sum(x.ru_utime+x.ru_stime for x in uses)


def compare(args):
    from playwright.sync_api import sync_playwright
    require(sha(load(Path(__file__).with_name('TERMS.md'),65536))==TERMS)
    reference=load(args.reference,512).decode('ascii').strip()
    require(re.fullmatch(r'TEST1 [0-9a-f]{64} [0-9a-f]{96}:[0-9a-f]{96} [0-9a-f]{64} [1-9][0-9]{0,4}',reference))
    _,trust,profile,tx,through=reference.split()
    require(int(through)<=16384)
    files={k:load(getattr(args,k),(2 if k=='anchor' else 16)*2**20) for k in ('anchor','original','latest')}
    require(sha(files['anchor'])==trust)
    # Take a single bounded copy. Every route must see identical bytes.
    template=load(args.template,200000)
    require(sha(template)==TEMPLATE)
    def bind():
        return template.replace(b'@@TRUST@@',trust.encode()).replace(b'@@PROFILE@@',profile.encode())
    if args.prebound:
        require(load(args.prebound,200000)==bind())
    rows=[]
    order=['prebound' if args.prebound else 'bind','retained']
    if args.reverse:
        order.reverse()
    for route in order:
        start=measure()
        stage='prepare'
        result=None
        size=None
        try:
            with TemporaryDirectory() as tmp:
                directory=Path(tmp)
                asset=route=='retained'
                if asset:
                    raw=load(args.reader,200000)
                    require(sha(raw)==ASSET)
                elif route=='bind':
                    raw=bind()
                else:
                    raw=load(args.prebound,200000)
                    require(raw==bind())
                size=len(raw)
                app=directory/'verify.html'
                app.write_bytes(raw)
                stage='launch'
                with sync_playwright() as pw:
                    br=pw.chromium.launch(executable_path=str(args.chromium))
                    context=br.new_context(offline=True,locale='en-CA')
                    page=context.new_page()
                    page.goto(app.as_uri())
                    stage='verify'
                    if asset:
                        page.fill('#ref',reference)
                    for k,field in [('anchor','anchor'),('original','old' if asset else 'original'),('latest','proof')]:
                        page.set_input_files('#'+field,dict(name=k+('.json' if k=='anchor' else '.jsonl'),
                            mimeType='application/octet-stream',buffer=files[k]))
                    page.click('#run' if asset else '#verify')
                    state='#status' if asset else '#state'
                    success='pass' if asset else 'verified'
                    page.wait_for_selector(state+':is([data-state='+success+'],[data-state=failed],[data-state=error])',
                                           timeout=120000)
                    require(page.get_attribute(state,'data-state')==success)
                    stage='compare'
                    text=page.inner_text('#out' if asset else '#receipt')
                    match=re.search(r'([0-9]+) → ([0-9]+)$',page.inner_text(state))
                    require(match and int(match[1])<int(match[2]) and int(match[2])>=int(through))
                    require(('TX '+tx) in text.splitlines())
                    # Both reviewed displays expose these same verified facts in English.
                    amount,fee=re.fullmatch(r'(\d+) TEST · Fee (\d+) TEST',text.splitlines()[0]).groups()
                    included=re.search(r'Included at (?:block )?(\d+) ·',text)[1]
                    receipt=re.search(r'SHA-256 (?:· )?([a-f0-9]{64})',text)[1]
                    changes=[line for line in text.splitlines() if line.startswith('#')]
                    require(fee=='9' and int(included)<=int(match[1]))
                    facts=[tx,amount,fee,included,match[1],match[2],receipt,changes]
                    br.close()
            result=sha(json.dumps(facts,separators=(',',':')).encode())
            stage='complete'
        except Exception:
            # Retain failed attempts without recording paths, addresses or browser transcripts.
            pass
        end=measure()
        rows.append(dict(route=route,stage=stage,facts_sha256=result,elapsed_ms=(end[0]-start[0])//1000000,
                         cpu_ms=round((end[1]-start[1])*1000),reader_bytes=size))
    matched=bool(rows[0]['facts_sha256'] and rows[0]['facts_sha256']==rows[1]['facts_sha256'])
    return dict(schema='omega-offline-comparison-v1',terms=TERMS,asset=ASSET,reference=sha(reference.encode()),
                inputs={k:sha(v) for k,v in files.items()},attempts=rows,matched=matched,
                independent_verdict=None,complete_cost_winner=None,settlement=None,
                unmeasured=['operator setup','review','support','maintenance','failure recovery','opportunity cost'])


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for name in ('reader','template','reference','anchor','original','latest','chromium'):
        p.add_argument(name,type=Path)
    p.add_argument('--prebound',type=Path)
    p.add_argument('--reverse',action='store_true')
    try:
        report=compare(p.parse_args())
    except (OSError,ValueError,ImportError):
        raise SystemExit('HOLD · check independent reference, source, dependencies and input limits')
    print(json.dumps(report,indent=2))
    raise SystemExit(0 if report['matched'] else 1)
