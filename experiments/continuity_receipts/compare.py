"""Single-host comparison on public fixture B. Hold out the hybrid return payment for routing."""
import json
import resource
from time import perf_counter_ns
from tempfile import TemporaryDirectory
from pathlib import Path
from argparse import ArgumentParser
from playwright.sync_api import sync_playwright
from examples import sha,prepare,A
from build import build,TEMPLATE
from test_reader import check


def costs():
    uses = [resource.getrusage(w) for w in (resource.RUSAGE_SELF,resource.RUSAGE_CHILDREN)]
    return (perf_counter_ns(),sum(x.ru_utime+x.ru_stime for x in uses),uses[1].ru_maxrss)


def run(arm,folder,ref,template,reader,ordinary,chromium):
    _,trusted,profile,expected,through=ref.split()
    with TemporaryDirectory() as tmp:
        before=costs()
        path=Path(tmp)/'verify.html'
        generic=arm in ('recompose','retained')
        if arm=='recompose':
            html=build(template)
        elif arm=='retained':
            html=reader.read_bytes()
        elif arm=='prebound':
            html=ordinary.read_bytes()
        else:
            raw=template.read_bytes()
            check(sha(raw)==TEMPLATE,'template')
            html=raw.replace(b'@@TRUST@@',trusted.encode()).replace(b'@@PROFILE@@',profile.encode())
        check(sha(html)==(sha(reader.read_bytes()) if generic else sha(ordinary.read_bytes())),'reader pin')
        path.write_bytes(html)
        prepared=costs()
        with sync_playwright() as pw:
            br=pw.chromium.launch(executable_path=str(chromium))
            ctx=br.new_context(offline=True,locale='en-CA')
            p=ctx.new_page()
            p.goto(path.as_uri())
            if generic:
                p.fill('#ref',ref)
            for field,f in [('anchor','trust.json'),('proof','payment-h7.jsonl'),('old' if generic else 'original','payment-h6.jsonl')]:
                p.set_input_files('#'+field,folder/f)
            p.click('#run' if generic else '#verify')
            p.wait_for_selector('#status[data-state=pass]' if generic else '#state[data-state=verified]',timeout=125000)
            text=p.inner_text('#out' if generic else '#receipt')
            # The retained and legacy arms have identical external controls for this comparison.
            check(through=='7' and all(x in text for x in [expected,'3 TEST','9 TEST','seat-d → seat-e']),
                  'comparison differs')
            check('6 → 7' in p.inner_text('#status' if generic else '#state'),'continuity')
            br.close()
        end=costs()
        return dict(route=arm,elapsed_ms=(end[0]-before[0])//1000000,prepare_us=(prepared[0]-before[0])//1000,
                    cpu_ms=round((end[1]-before[1])*1000),child_peak_kib_cumulative=end[2],bytes=len(html))


def choose(ref, path, early):
    # Negative filter only. A header match can never grant acceptance.
    if early:
        with path.open('rb') as f:
            raw=f.readline(2049)
        if len(raw)>2048 or not raw.endswith(b'\n'):
            return 'hold'
        try:
            header=json.loads(raw)
            if (not isinstance(header,dict) or header.get('id')!=ref.split()[3] or
                    header.get('verifier')!='payment-v1'):
                return 'hold'
        except (ValueError,UnicodeError,RecursionError):
            return 'hold'
    return 'verify'


def select_test(tmp,args):
    # D is a fresh combination. It was excluded from design of the browser reader.
    d=tmp/'D'
    ref=prepare(args.hybrid,d,A,'after')
    good=d/'payment-h7.jsonl'
    wrong=args.cases/'A/payment-h7.jsonl'
    check(choose(ref,good,True)=='verify' and choose(ref,wrong,True)=='hold','negative filter')
    rows=[]
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path=str(args.chromium))
        for early in (False,True):
            ctx=br.new_context(offline=True,locale='en-CA')
            p=ctx.new_page()
            p.goto(args.reader.resolve().as_uri())
            for kind,f in [('different payment',wrong),('matched',good)]:
                start=perf_counter_ns()
                route=choose(ref,f,early)
                result=False
                if route=='verify':
                    p.fill('#ref',ref)
                    p.set_input_files('#anchor',d/'trust.json')
                    p.set_input_files('#proof',f)
                    p.click('#run')
                    p.wait_for_selector('#status:is([data-state=pass],[data-state=error])',timeout=125000)
                    result=p.get_attribute('#status','data-state')=='pass'
                check(result==(kind=='matched'),'selection error')
                rows.append(dict(filter=early,input=kind,route=route,verified=result,
                                 elapsed_us=(perf_counter_ns()-start)//1000))
            ctx.close()
        br.close()
    return rows


if __name__=='__main__':
    p=ArgumentParser()
    for key in ('reader','cases','refs','template','ordinary','chromium','hybrid'):
        p.add_argument(key,type=Path)
    a=p.parse_args()
    ref=dict(x.split(' ',1) for x in a.refs.read_text().splitlines())['B']
    # Independent public file hashes, never derived from the receipt.
    check(sha(a.ordinary.read_bytes())=='a7841b660c49ba9e499d4be70685974c234245e6e4ab1336795c3b49d5b62d1c','bound checker')
    check(sha(a.reader.read_bytes())==sha(build(a.template)),'reproduction')
    arms=['prebound','recompose','retained','bind']
    rows=[run(x,a.cases/'B',ref,a.template,a.reader,a.ordinary,a.chromium) for x in arms+arms[::-1]]
    with TemporaryDirectory() as tmp:
        policy=select_test(Path(tmp),a)
    print(json.dumps(dict(observations=rows,routing=policy,human_review=None,maintenance=None,independent=False,
                          upstream_recompile=None,complete_cost_winner=None),indent=2))
