import hashlib
import json
from pathlib import Path
import argparse
from independent import review_dc as independent

HERE=Path(__file__).resolve().parent
if hashlib.sha256((HERE/'DATASET-LICENSE.txt').read_bytes()).hexdigest()!='13b0fc4e2bf771907f8d65a841e13963799e09a2656945ba7cdb92ce8bef55d7':
    raise ValueError('Pinned dataset license hash mismatch.')
parser=argparse.ArgumentParser(description='Generate the browser data from pinned source and retained witnesses.')
parser.add_argument('--output',type=Path,default=HERE/'.cache'/'capacity-genesis-data.js')
args=parser.parse_args()
DEST=args.output.resolve()
DEST.parent.mkdir(parents=True,exist_ok=True)
d=independent.d
r=json.loads((HERE/'independent'/'INDEPENDENT-DC-REVIEW.json').read_text())
if r['source_sha256']!=independent.SOURCE_SHA256:
    raise ValueError('Independent DC report belongs to another source.')
search=json.loads((HERE/'search-summary.json').read_text())
best_bus=search['relocation_bus']
relocation=independent.run(target=best_bus)
assert abs(relocation['target_mw']-1319.1083196)<1e-6

def cert(v):
    return {
      'target_bus':v['target_bus'],'helper_bus':v['helper_bus'],
      'target_mw':v['target_mw'],'helper_mw':v['helper_mw'],
      'x':([v['branch_mw'][k]/d['baseMVA']for k in independent.branch_ids]
           +[v['angles_rad'][k]for k in independent.bus_ids]
           +[v['generation_mw'][k]/d['baseMVA']for k in independent.gen_ids]
           +[v['target_mw']/d['baseMVA']]
           +([v['helper_mw']/d['baseMVA']]if v['helper_bus']else [])),
      'dual':v['numerical_dual'],
    }

cases=search['cases']
data={
  'schema':'frontier/capacity-genesis/v1',
  'source':{'dataset':'microsoft/GridSFM_US_power_grid','revision':'2d770f48cb79cd8e5eae662a780edcb3ecec6c14',
    'path':'16h/maryland_model.json','sha256':hashlib.sha256(independent.SOURCE.read_bytes()).hexdigest(),
    'model_datetime':d['target_datetime'],'license':'MIT',
    'license_text':(HERE/'DATASET-LICENSE.txt').read_text(),
    'url':'https://huggingface.co/datasets/microsoft/GridSFM_US_power_grid/blob/2d770f48cb79cd8e5eae662a780edcb3ecec6c14/16h/maryland_model.json',
    'scope':'Open-data-derived, approximate research network; estimated electrical parameters and proxy-allocated demand. Not the operational Maryland grid.'},
  'base_mva':d['baseMVA'],'target_bus':'82','helper_bus':'80',
  'model':{
    'buses':[{'id':k,'name':b.get('name',k),'latitude':b['lat'],'longitude':b['lon'],'reference':b['bus_type']==3,'base_kv':b['base_kv'],'vmin':b['vmin'],'vmax':b['vmax']}for k,b in zip(independent.bus_ids,independent.buses)],
    'generators':[{'id':k,'bus':str(g['gen_bus']),'pmin':g['pmin'],'pmax':g['pmax'],'qmin':g['qmin'],'qmax':g['qmax'],'name':g.get('name','Unnamed source generator'),'eia_injected':bool(g.get('eia_injected',False))}for k,g in zip(independent.gen_ids,independent.gens)],
    'branches':[{'id':k,'from':str(b['f_bus']),'to':str(b['t_bus']),'reactance':b['br_x'],'resistance':b['br_r'],'g_fr':b['g_fr'],'g_to':b['g_to'],'b_fr':b['b_fr'],'b_to':b['b_to'],'tap':b['tap'],'shift':b['shift'],'rate':b['rate_a'],'angle_min':b['angmin'],'angle_max':b['angmax']}for k,b in zip(independent.branch_ids,independent.branches)],
    'load_pu':independent.loads.tolist(),
    'shunts':[{'id':k,'bus':str(s['shunt_bus']),'conductance':s['gs'],'susceptance':s['bs']}for k,s in sorted(d['shunt'].items(),key=lambda kv:int(kv[0]))if s['status']],
  },
  'certificates':{'single':cert(r['single']),'pair':cert(r['pair']),'relocation':cert(relocation)},
  'search':{'cases':cases,'selection':'Largest absolute target-capacity gain selected after the Maryland scan. Exploratory search, not a withheld confirmation.',
    'screen':'An existing single-node LP dual excludes a new nonnegative helper-load variable when its equality multiplier is nonpositive. Positive multipliers are candidates, not automatic successes.',
    'independent_screen_replays':len(r['screen_control'])},
  'scope':{'model':'Steady-state, lossless linear DC power flow. Both alternatives may redispatch the same existing generators. Existing demands are fixed. No added lines or generators.',
    'location':'The gain applies to keeping the target at bus82. Relocation is a stronger alternative when target location is unconstrained. No physical parcel or siting requirement is assumed.',
    'proof':'Finite-precision numerical primal/dual checking. Source attribution is recorded; this checker does not authenticate upstream bytes or establish physical accuracy.',
    'capture':'Original search/checker software and reusable computed witnesses can be retained. They do not confer exclusive rights to public grid data or rights to physical capacity.'}
}
qload=[0.0]*len(independent.bus_ids)
for l in d['load'].values():
    if l['status']:qload[independent.ix[l['load_bus']]]+=l['qd']
data['model']['load_q_pu']=qload
ac_cases={}
for name,file in [
  ('single','maryland-ac-82-none-pf1.0-dc.json'),
  ('pair','maryland-ac-82-80-pf1.0-dc.json'),
  ('single_pf095','maryland-ac-82-none-pf0.95-dc.json'),
  ('pair_pf095','maryland-ac-82-80-pf0.95-dc.json')]:
    raw=(HERE/'witnesses'/file).read_bytes()
    manifest=json.loads((HERE/'witnesses'/'manifest.json').read_text())
    if hashlib.sha256(raw).hexdigest()!=manifest[file]['sha256']:
        raise ValueError('Retained AC witness hash mismatch: '+file)
    ac=json.loads(raw);s=ac['solution']
    assert ac['success']
    ac_cases[name]={
      'source_file':file,'source_sha256':hashlib.sha256(raw).hexdigest(),
      'power_factor':ac['power_factor'],'target_bus':'82','helper_bus':ac['helper'],
      'target_mw':ac['extras']['82']['p_mw'],'helper_mw':ac['extras'].get('80',{}).get('p_mw',0),
      'vm':[s['bus'][k]['vm']for k in independent.bus_ids],
      'va':[s['bus'][k]['va']for k in independent.bus_ids],
      'pg':[s['gen'][k]['pg']for k in independent.gen_ids],
      'qg':[s['gen'][k]['qg']for k in independent.gen_ids],
      'extras':[{'bus':k,**x}for k,x in sorted(ac['extras'].items(),key=lambda kv:int(kv[0]))],
      'initialization':ac['initial'],
    }
data['ac']={'cases':ac_cases,'scope':'Independent full AC power-flow witness checking, including original voltage, active/reactive generation, angle, shunt and both-end apparent-power limits. Numerical feasible points; no global AC optimality certificate.',
            'tolerance_pu':1e-6,'assumptions':'Single operating snapshot; added loads at stated constant power factor. No contingency, annual dispatch, ramp or dynamic stability qualification.'}
data['model_sha256']=hashlib.sha256(json.dumps(data['model'],sort_keys=True,separators=(',',':')).encode()).hexdigest()
body=json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False)
script='// SPDX-License-Identifier: MIT\n// Derived numeric facts: Microsoft GridSFM dataset; source identity is included below.\n(function(root){\n\"use strict\";\nconst data='+body+';\nfunction freeze(v){if(v && typeof v===\"object\" && !Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}\nfreeze(data);\nif(typeof module===\"object\" && module.exports)module.exports=data;else root.CAPACITY_GENESIS_DATA=data;\n})(globalThis);\n'
DEST.write_text(script)
assert DEST.stat().st_size<500000
(HERE/'.cache'/'browser-data.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
print(json.dumps({'bytes':DEST.stat().st_size,'relocation_bus':best_bus,'relocation_mw':relocation['target_mw'],'source_sha256':data['source']['sha256'],'model_sha256':data['model_sha256'],'cases':cases},indent=2))
