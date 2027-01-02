"""Executable offline contract, using synthetic browser contexts and already public TEST receipts."""
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from time import perf_counter_ns
import argparse
import json


def sha(b):
    return sha256(b).hexdigest()


def check(ok, label):
    if not ok:
        raise ValueError(label)


def exercise(reader, folder, references, chromium):
    from playwright.sync_api import sync_playwright
    refs=dict(x.split(' ',1) for x in references.read_text().splitlines())
    results=[]
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        root=Path(tmp)
        app=root/'verify.html'
        app.write_bytes(reader.read_bytes())
        browser=pw.chromium.launch(executable_path=str(chromium))
        for name,locale,width,h,amount in [('A','en-CA',1280,4,7),('B','fr-CA',360,6,3),('C','en-CA',360,4,7)]:
            ctx=browser.new_context(offline=True,locale=locale,viewport={'width':width,'height':826})
            p=ctx.new_page()
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(app.as_uri())
            check(p.evaluate("document.documentElement.scrollWidth<=innerWidth"),'overflow')
            d=folder/name
            late=d/'payment-h7.jsonl'
            early=d/f'payment-h{h}.jsonl'
            def trial(label,good=False,ref=refs[name],trust=d/'trust.json',new=late,old=early):
                start=perf_counter_ns()
                p.fill('#ref',ref)
                for field,path in [('anchor',trust),('proof',new),('old',old)]:
                    p.set_input_files('#'+field,path if path else [])
                check(not p.is_visible('#save') and not p.inner_text('#out'),'stale receipt')
                p.focus('#run')
                p.keyboard.press('Enter')
                p.wait_for_selector('#status:is([data-state=pass],[data-state=error])',timeout=125000)
                ok=p.get_attribute('#status','data-state')=='pass'
                check(ok==good and ok==p.is_visible('#save'),label+' '+p.inner_text('#status'))
                if ok:
                    text=p.inner_text('#out')
                    check(all(v in text for v in (refs[name].split()[3],str(amount)+' TEST','9 TEST','seat-d → seat-e',
                                                   f'block {h} ' if p.locator('html').get_attribute('lang')=='en' else f'bloc {h} ')),'receipt facts')
                    check(f'{h} → 7' in p.inner_text('#status'),'comparison')
                    with p.expect_download() as download:
                        p.click('#save')
                    check(download.value.path().read_bytes()==new.read_bytes(),'save')
                    check(p.evaluate("document.documentElement.scrollWidth<=innerWidth"),'result overflow')
                results.append([name,locale,label,ok,(perf_counter_ns()-start)//1000000])
                print(results[-1],flush=True)
            trial('correct',True)
            if name=='A':
                trial('no anchor pin',ref='')
                trial('wrong anchor pin',ref=refs['A'].replace(refs['A'].split()[1],'0'*64))
                trial('other chain',trust=folder/'B/trust.json')
                trial('earlier terminal',ref=refs[name][:-1]+'8')
                trial('backwards',new=early,old=late)
                trial('wrong profile',ref=refs['A'].replace(refs['A'].split()[2],refs['B'].split()[2]))
                for index in (1,3):
                    # Change real signed bytes, then repair the public transport checksum.
                    parts=late.read_bytes().splitlines()
                    obj=json.loads(parts[index])
                    sigs=obj['certificate']
                    seat=next(iter(sigs))
                    family=next(iter(sigs[seat]))
                    sig=sigs[seat][family]
                    sigs[seat][family]=('B' if sig[0]=='A' else 'A')+sig[1:]
                    dump=lambda v:json.dumps(v,sort_keys=True,separators=(',',':')).encode()
                    parts[index]=dump(obj)
                    meta=json.loads(parts[0])
                    if index==1:
                        meta['receipt']=sha(parts[1])
                    body=b'\n'.join(parts[1:])+b'\n'
                    meta['sha256']=sha(body)
                    bad=root/'changed.jsonl'
                    bad.write_bytes(dump(meta)+b'\n'+body)
                    trial('altered receipt' if index==1 else 'altered certificate',new=bad,old=None)
                p.click('#lang')
                trial('recover in French',True)
            if name=='B':
                trial('valid other transfer',new=folder/'C/payment-h7.jsonl',old=None)
                trial('mismatched original',old=folder/'C/payment-h4.jsonl')
                trial('recover',True)
            check(not errors,str(errors))
            ctx.close()
        print(browser.version,sha(reader.read_bytes()),flush=True)
        browser.close()
    return results


if __name__=='__main__':
    p=argparse.ArgumentParser()
    for key in ('reader','cases','references','chromium'):
        p.add_argument(key,type=Path)
    a=p.parse_args()
    exercise(a.reader,a.cases,a.references,a.chromium)
