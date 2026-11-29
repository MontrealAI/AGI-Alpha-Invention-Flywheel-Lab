"""Additional finite, declared independent diagnostics, separate from original claim."""
import argparse,json,copy,time
from pathlib import Path
from review_switch import Audit
base=Path(__file__).resolve().parent
p=argparse.ArgumentParser()
p.add_argument('--source',type=Path,required=True)
p.add_argument('--base-review',type=Path,required=True)
p.add_argument('--out',type=Path,required=True)
args=p.parse_args()
source=args.source
a=Audit(source);old=json.loads(args.base_review.read_text());start=time.perf_counter()
# Independent fixed-switch post-event screen; each event gets unconstrained redispatch.
rows=[a.solve(removed=(63,int(k))) for k in a.br_ids if int(k)!=63]
baseline={r['removed'][0]:r for r in old['all_single_removals']}
common=[{'outage':r['removed'][1],'baseline_mw':baseline[r['removed'][1]]['target_mw'],'switch_mw':r['target_mw'],'gain_mw':r['target_mw']-baseline[r['removed'][1]]['target_mw']} for r in rows if r['status']==0 and baseline[r['removed'][1]]['status']==0]
infeasible=[r['removed'][1] for r in rows if r['status']==2]
bad_baseline=[r['removed'][0] for r in old['all_single_removals'] if r['status']==2]
# Perturb branch63 reactance/rating and all baseline demands. No input bytes overwritten.
sensitivity=[]
for key,levels in [('branch63_reactance_multiplier',[.5,1,2,10]),('branch63_rating_multiplier',[.5,.75,1,1.5,2,4]),('baseline_demand_multiplier',[.8,1,1.2])]:
 for value in levels:
  b=Audit(source)
  if key=='branch63_reactance_multiplier':b.d['branch']['63']['br_x']*=value
  elif key=='branch63_rating_multiplier':b.d['branch']['63']['rate_a']*=value
  else:b.dem*=value
  x=b.solve();y=b.solve(removed=(63,))
  sensitivity.append({'parameter':key,'multiplier':value,'baseline_status':x['status'],'switch_status':y['status'],'baseline_mw':x.get('target_mw'),'switch_mw':y.get('target_mw'),'gain_mw':None if x['status'] or y['status'] else y['target_mw']-x['target_mw']})
out={'schema':'frontier/independent-switch-diagnostics/v1','source_sha256':old['source_sha256'],'scope':'Post-event DC relaxations, not N-1 security; synthetic parameter sensitivity, not source-calibrated uncertainty. No source files changed.',
'contingencies':rows,'comparison':{'baseline_infeasible':bad_baseline,'switched_infeasible':infeasible,'common_feasible':len(common),'strictly_improved':sum(r['gain_mw']>1e-6 for r in common),'min_gain_mw':min(r['gain_mw']for r in common),'baseline_min_feasible_mw':min(r['baseline_mw']for r in common),'switch_min_feasible_mw':min(r['switch_mw']for r in common)},'sensitivity':sensitivity,'elapsed_seconds':time.perf_counter()-start}
args.out.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({k:out[k]for k in ('scope','comparison','sensitivity','elapsed_seconds')},indent=2))
