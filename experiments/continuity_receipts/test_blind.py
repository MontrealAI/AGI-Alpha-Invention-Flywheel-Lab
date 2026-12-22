"""Only public A/B/C regression material. No independent verdict, deployment, or signing."""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

from blind import (ARMS, FILES, ROOT, PINS, init, compare, freeze, ordinary, read_case, require,
                   score, seal, sha, parse, write)


def refuses(fn,why):
    try:
        fn()
    except ValueError as e:
        require(why in str(e),str(e))
        print('REFUSED',why,flush=True)
    else:
        raise AssertionError(why)


def attempt(browser,folder,reference,retained,app):
    ctx=browser.new_context(offline=True,locale='fr-CA' if retained else 'en-CA')
    page=ctx.new_page()
    page.goto(app.resolve().as_uri())
    if retained:
        page.fill('#ref',reference)
    for field,name in zip(('anchor','old' if retained else 'original','proof'),FILES):
        page.set_input_files('#'+field,folder/name)
    page.click('#run' if retained else '#verify')
    state='#status' if retained else '#state'
    page.wait_for_selector(state+':is([data-state=pass],[data-state=verified],[data-state=failed],[data-state=error])',
                           timeout=120000)
    ok=page.get_attribute(state,'data-state') in ('pass','verified')
    if ok:
        text=page.inner_text('#out' if retained else '#receipt')
        ok=('TX '+reference.split()[3]) in text.splitlines() and ' → 7' in page.inner_text(state)
    ctx.close()
    return ok


def exercise(root,public,refs,chromium):
    records=dict(line.split(' ',1) for line in refs.read_text().splitlines())
    source=root/'data'
    separate=root/'refs'
    separate.mkdir()
    for k,m in [('target','B'),('other','C'),('foreign','A')]:
        folder=source/k
        folder.mkdir(parents=True)
        (separate/(k+'.txt')).write_text(records[m])
        for f,p in zip(FILES,['trust.json','payment-h6.jsonl' if m=='B' else 'payment-h4.jsonl','payment-h7.jsonl']):
            (folder/f).write_bytes((public/m/p).read_bytes())
    forms=root/'forms'
    init(forms)
    refuses(lambda:freeze(parse((forms/'registration.json').read_bytes())),'missing private commitments')
    record=freeze({k:sha(k.encode()) for k in PINS})
    write(root/'freeze.json',record)
    frozen=root/'freeze.json'
    refuses(lambda:seal(source,separate,root/'live',chromium,frozen,'0'*64),'wrong frozen terms')
    refuses(lambda:seal(source,separate,root/'live',chromium,frozen,sha(frozen.read_bytes())),
            'known rehearsal history')
    held=root/'held'
    seal_pin=seal(source,separate,held,chromium,None,practice=True)
    key=parse((held/'private.json').read_bytes())
    packet=held/'PRACTICE'
    require(len(list(packet.rglob('*.*')))==12,'answer leakage')
    bound=root/'bound.html'
    bound.write_bytes(ordinary(records['B']))
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=str(chromium))
        for arm in ARMS:
            retained=arm=='retained'
            for label,case in key['answers'].items():
                ok=attempt(browser,packet/label,records['B'],retained,ROOT/'verify.html' if retained else bound)
                require(ok==(case['kind']=='target'),arm+' '+case['kind'])
                print(arm,case['kind'],'match' if ok else 'refused',flush=True)
        browser.close()
    # Mechanical comparison only. Identical public practice bytes cannot count as human review.
    for name in (*ARMS,'reviewer'):
        report=dict(seal=seal_pin,cases={k:'verify' if v['kind']=='target' else 'refuse'
                     for k,v in key['answers'].items()},facts=key['target'])
        data=(source/'target/later.jsonl').read_bytes()
        (forms/(name+'.jsonl')).write_bytes(data)
        write(forms/(name+'.json'),dict(report,saved_sha256=sha(data)))
    def run(ref='target'):
        return score(held,seal_pin,forms,separate/(ref+'.txt'))
    result=run()
    require(all(result['matching_reports'].values()) and result['practice'] and
            result['resource_comparison']['status']=='incomplete' and not result['settlement_authority'] and
            result['independent_delivery'] is None,'practice promoted')
    refuses(lambda:run('other'),'wrong independent reference')
    (forms/'reviewer.jsonl').write_bytes(b'changed')
    require(not run()['matching_reports']['reviewer'],'changed file')
    (packet/'1/later.jsonl').write_bytes(b'changed')
    refuses(run,'case changed')
    costs=parse((forms/'costs.json').read_bytes())
    for arm,row in costs.items():
        for k in row:
            row[k]=sha(k.encode()) if k in ('construction_payer','displaced_work','maintainer','log_pin') else 1
        row.update(support_s=0,support_source='none')
    require(compare(costs)['status']=='tie','tie')
    costs['ordinary']['cpu_ms']=2
    require(compare(costs)['status']=='retained lower','lower')
    costs['retained']['cpu_ms']=3
    require(compare(costs)['status']=='ordinary lower','loss')
    costs['ordinary']['review_s']=2
    require(compare(costs)['status']=='tradeoff','tradeoff')
    costs['retained']['construction_s']=None
    require(compare(costs)['status']=='incomplete','unknown')
    print('PASS public controls only. All three real verdicts open.')


if __name__=='__main__':
    with TemporaryDirectory() as tmp:
        exercise(Path(tmp),*map(Path,sys.argv[1:]))
