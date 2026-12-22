"""Offline payment-v1 handoff. No signatures, automatic verdicts, submission or funding."""
import argparse
import json
import os
from pathlib import Path
import re
import secrets
from tempfile import TemporaryDirectory

from field import ASSET, TEMPLATE, TERMS, load, sha

ROOT = Path(__file__).resolve().parent
WALLET = 'bd2aca211345ff5635063ac547120c0decdfe4787fcae64f64d9a879450cdff2'
NODE = '37a1f0906ebb7f3d6d3ef4568109ed6a277ee771beea40028bb82b4eb2cab172'
# Old demonstrations can exercise the tooling, never the blind trial.
PUBLIC_CHAINS = {
    'b91319e3d006a58e292d85ab273feb7a3bf8871c4b27cfb7d949471340194613cf035a70d57dd74d38cf363f9667c447:4a9f91aed799348493f739de9f0410edcce2ffe2eba01b5fe20df11b8008ea37faf59c52d8aef15fd24bd8b4fa331026',
    '333c41974aee20c97399c6c67df535fc3c8d526ea51393dc75ab89779d7c20fa9834214a62154d873bd430a31964c7ef:5e4d45553a01188da02ce352a7d9fad0c851acdb929adc28427badf69699ca6a9624dbde6985eec4dba5ef5702f2de6b',
    'd6c9657fe41fbe555a034aba6fbff75441ab91443e4d3f9b92fe84e405079e075fe88ae93e135e4eb2611749d8ec4d09:ab7ca2e95417fb7f439b1cbf91dea1cae8ad2558e02547635edcaf33de23e73ddc501f565b99782e32b00ff3e8368e1a',
}
FILES = ('trust.json','earlier.jsonl','later.jsonl')
ARMS = ('ordinary','retained')
LABOUR = ('setup','verification','review','retry','support','recovery','maintenance','construction')
RESOURCE = ('cpu_ms','transfer_bytes','storage_bytes','elapsed_ms','retries')
PINS = ('beneficiary','worker','ordinary_operator','reviewer','preparer','sponsor','arbiter',
        'compute_scope','rights','resources','ordinary_choice','reference_custody')
PIN = re.compile('[0-9a-f]{64}')


def require(ok,reason):
    if not ok:
        raise ValueError(reason)


def unique(pairs):
    d=dict(pairs)
    require(len(d)==len(pairs),'duplicate field')
    return d


def parse(raw):
    return json.loads(raw,object_pairs_hook=unique)


def write(path,data):
    with path.open('x',encoding='utf8') as f:
        json.dump(data,f,indent=2,sort_keys=True,allow_nan=False)
        f.write('\n')


def pin(value):
    return type(value) is str and bool(PIN.fullmatch(value)) and value!='0'*64


def init(out):
    out.mkdir(mode=0o700)
    write(out/'registration.json',dict.fromkeys(PINS))
    cost=dict.fromkeys([k+'_s' for k in LABOUR]+list(RESOURCE)+[
        'construction_payer','support_source','displaced_work','maintainer','log_pin'])
    write(out/'costs.json',{arm:cost for arm in ARMS})
    facts=dict.fromkeys(('chain','tx','amount','fee','parties','included','earlier','through','changes','receipt'))
    write(out/'report.json',dict(seal=None,cases=dict.fromkeys('1234'),facts=facts,saved_sha256=None))


def freeze(registration):
    require(sha(load(ROOT/'TERMS.md',65536))==TERMS,'terms changed')
    require(sha(load(ROOT/'verify.html',200000))==ASSET,'asset changed')
    require(sha(load(ROOT/'template.html',200000))==TEMPLATE,'ordinary template changed')
    require(set(registration)==set(PINS) and all(map(pin,registration.values())),'missing private commitments')
    # Opaque commitments cannot establish custody. Verify distinct people off line.
    for group in [('worker','ordinary_operator','reviewer','preparer'),('sponsor','worker','reviewer','arbiter')]:
        require(len({registration[k] for k in group})==4,'reused role commitment')
    return dict(schema='blind-payment-v1',terms=TERMS,asset=ASSET,ordinary=TEMPLATE,
                wallet=WALLET,node=NODE,registration=registration,reward=15,expiry_delta=250,
                procedure={k:sha(load(ROOT/k,200000)) for k in
                           ('blind.py','field.py','HANDOFF.md','OPERATOR.md','native_readback.py')})


def reference(path):
    s=load(path,512).decode('ascii').strip()
    require(re.fullmatch(r'TEST1 [0-9a-f]{64} [0-9a-f]{96}:[0-9a-f]{96} [0-9a-f]{64} [1-9][0-9]{0,4}',s),
            'invalid separate reference')
    require(int(s.split()[4])<=16384,'height')
    return s


def read_case(path):
    return {f:load(path/f,(2 if f=='trust.json' else 16)*2**20) for f in FILES}


def hashes(files):
    return {k:sha(v) for k,v in files.items()}


def ordinary(ref):
    _,trust,profile,_,_=ref.split()
    template=load(ROOT/'template.html',200000)
    require(sha(template)==TEMPLATE,'ordinary template changed')
    return template.replace(b'@@TRUST@@',trust.encode()).replace(b'@@PROFILE@@',profile.encode())


def validate(browser,ref,files):
    """Validate even the decoys under THEIR OWN independent references."""
    _,trust,profile,tx,floor=ref.split()
    require(sha(files['trust.json'])==trust,'wrong source anchor')
    with TemporaryDirectory() as t:
        app=Path(t)/'verify.html'
        app.write_bytes(ordinary(ref))
        context=browser.new_context(offline=True,locale='en-CA')
        try:
            page=context.new_page()
            page.goto(app.as_uri())
            for element,f in zip(('anchor','original','proof'),FILES):
                page.set_input_files('#'+element,dict(name=f,mimeType='application/octet-stream',buffer=files[f]))
            page.click('#verify')
            page.wait_for_selector('#state[data-state=verified],#state[data-state=failed]',timeout=120000)
            require(page.is_visible('#receipt'),'invalid source pair')
            lines=page.inner_text('#receipt').splitlines()
            pair=re.search(r'(\d+) → (\d+)$',page.inner_text('#state'))
            require(pair and int(pair[1])<int(pair[2]) and int(pair[2])>=int(floor),'chronology')
            require('TX '+tx in lines,'valid but wrong payment')
            amount=re.fullmatch(r'(\d+) TEST · Fee 9 TEST',lines[0])
            height=re.fullmatch(r'Included at (\d+) · checked through (\d+)',lines[3])
            require(amount and height and height[2]==pair[2] and int(height[1])<=int(pair[1]),'receipt facts')
            chain=re.fullmatch(r'TEST (?:· )?([a-f0-9]{96}:[a-f0-9]{96})',lines[-1])
            require(chain and lines[-2].startswith('SHA-256 · '),'receipt identity')
            return dict(chain=chain[1],tx=tx,amount=int(amount[1]),fee=9,parties=lines[1],
                        included=int(height[1]),earlier=int(pair[1]),through=int(pair[2]),
                        changes=lines[4:-2],receipt=lines[-2].split()[-1])
        finally:
            context.close()


def seal(source,refs,out,chromium,registration,pinned=None,*,practice=False):
    from playwright.sync_api import sync_playwright
    require(not out.exists(),'new output directory required')
    if practice:
        record=freeze({k:sha(('practice-'+k).encode()) for k in PINS})
    else:
        raw=load(registration,65536)
        require(pin(pinned) and sha(raw)==pinned,'wrong frozen terms')
        record=parse(raw)
        require(record==freeze(record['registration']),'changed registration or package')
    names=['target','other','foreign']
    cases=[read_case(source/k) for k in names]
    references=[reference(refs/(k+'.txt')) for k in names]

    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=str(chromium))
        facts=[validate(browser,r,c) for r,c in zip(references,cases)]
        browser.close()
    target,other,foreign=facts
    require(target['chain']==other['chain']!=foreign['chain'] and target['tx']!=other['tx'] and
            references[0].split()[1:3]==references[1].split()[1:3] and
            other['through']>=int(references[0].split()[4]),'invalid controls')
    require(practice or target['chain'] not in PUBLIC_CHAINS,'known rehearsal history')
    # A cut-off copy is the incomplete-evidence control. Never damage originals.
    cases.append(dict(cases[0],**{'later.jsonl':cases[0]['later.jsonl'][:-1]}))
    names.append('incomplete')
    order=list(range(len(names)))
    secrets.SystemRandom().shuffle(order)
    out.mkdir(mode=0o700)
    packet=out/('PRACTICE' if practice else 'packet')
    packet.mkdir()
    answers={}
    for number,i in enumerate(order,1):
        key=str(number)
        folder=packet/key
        folder.mkdir()
        for f,raw in cases[i].items():
            (folder/f).write_bytes(raw)
        answers[key]=dict(kind=names[i],inputs=hashes(cases[i]))
    write(out/'private.json',dict(practice=practice,registration=record,answers=answers,
          target=target,source_refs=[sha(r.encode()) for r in references],salt=secrets.token_hex(32)))
    return sha((out/'private.json').read_bytes())


def compare(costs):
    """Only describe measured tradeoffs. Never value unknown labour at zero."""
    vectors={}
    for arm in ARMS:
        row=costs[arm]
        for k in ('construction_payer','displaced_work','maintainer','log_pin'):
            if not pin(row.get(k)):
                return {'status':'incomplete'}
        nums=[row.get(k+'_s') for k in LABOUR]+[row.get(k) for k in RESOURCE]
        if not all(type(x) is int and x>=0 for x in nums):
            return {'status':'incomplete'}
        require(row['support_source'] in ('none','builder','other') and
                (row['support_source']=='none')==(row['support_s']==0),'support mismatch')
        require(row['cpu_ms'] and row['transfer_bytes'] and row['storage_bytes'] and
                row['elapsed_ms'] and row['review_s'] and row['verification_s'],'missing measurements')
        labour=sum(row[k+'_s'] for k in LABOUR)
        vectors[arm]=[labour]+[row[k] for k in RESOURCE[:-1]]
    delta=[a-b for a,b in zip(vectors['retained'],vectors['ordinary'])]
    status=('tie' if not any(delta) else 'retained lower' if max(delta)<=0 else
            'ordinary lower' if min(delta)>=0 else 'tradeoff')
    return dict(status=status,retained_minus_ordinary=dict(zip(('human_s',*RESOURCE[:-1]),delta)))


def score(folder,expected,reports,ref):
    raw=load(folder/'private.json',65536)
    require(pin(expected) and sha(raw)==expected,'case seal changed')
    key=parse(raw)
    require(sha(reference(ref).encode())==key['source_refs'][0],'wrong independent reference')
    registration=key['registration']
    require(registration==freeze(registration['registration']),'changed procedure')
    packet=folder/('PRACTICE' if key['practice'] else 'packet')
    require(set(key['answers'])=={p.name for p in packet.iterdir()},'packet changed')
    answer={}
    delivery=None
    for label,case in key['answers'].items():
        require(hashes(read_case(packet/label))==case['inputs'],'case changed')
        if case['kind']=='target':
            answer[label]='verify'
            delivery=case['inputs']['later.jsonl']
        else:
            answer[label]='refuse'
    require(delivery and list(answer.values()).count('verify')==1,'wrong challenge')
    results={}
    documents={}
    for role in (*ARMS,'reviewer'):
        form=load(reports/(role+'.json'),65536)
        documents[role]=sha(form)
        report=parse(form)
        require(report['seal']==expected and set(report['cases'])==set(answer),'wrong trial')
        require(all(x in ('verify','refuse','unable') for x in report['cases'].values()),'verdict')
        saved=reports/(role+'.jsonl')
        results[role]=(report['cases']==answer and
                       json.dumps(report.get('facts'),sort_keys=True)==json.dumps(key['target'],sort_keys=True)
                       and report.get('saved_sha256')==delivery and saved.is_file()
                       and sha(load(saved,16*2**20))==delivery)
    raw_costs=load(reports/'costs.json',65536)
    costs=parse(raw_costs)
    measurement=compare(costs)
    if not all(results.values()):
        measurement={'status':'unequal assurance or outcome'}
    if any(costs[k].get('support_source')=='builder' for k in ARMS):
        measurement={'status':'builder assistance'}
    if measurement['status'] not in ('incomplete','unequal assurance or outcome','builder assistance') and any(costs[k]['review_s']>900 or
           sum(costs[k].get(f+'_s') or 0 for f in LABOUR if f not in ('construction','review'))>1800 for k in ARMS):
        measurement={'status':'outside time budget'}
    return dict(practice=key['practice'],seal=expected,matching_reports=results,deliverable=delivery,
                cost_record=sha(raw_costs),report_pins=documents,resource_comparison=measurement,
                independent_delivery=None,complete_cost_advantage=None,construction_method_gain=None,
                settlement_authority=False)


def main():
    os.umask(0o077)
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest='action',required=True)
    sub.add_parser('init').add_argument('directory',type=Path)
    command=sub.add_parser('freeze')
    command.add_argument('registration',type=Path)
    command.add_argument('output',type=Path)
    command=sub.add_parser('seal')
    for k in ('source','references','output','chromium','frozen'):
        command.add_argument(k,type=Path)
    command.add_argument('frozen_pin')
    command=sub.add_parser('score')
    command.add_argument('private',type=Path)
    command.add_argument('pin')
    command.add_argument('reports',type=Path)
    command.add_argument('reference',type=Path)
    args=parser.parse_args()
    if args.action=='init':
        init(args.directory)
    elif args.action=='freeze':
        write(args.output,freeze(parse(load(args.registration,65536))))
        print(sha(args.output.read_bytes()))
    elif args.action=='seal':
        print(seal(args.source,args.references,args.output,args.chromium,args.frozen,args.frozen_pin))
    else:
        print(json.dumps(score(args.private,args.pin,args.reports,args.reference),sort_keys=True,indent=2))


if __name__=='__main__':
    main()
