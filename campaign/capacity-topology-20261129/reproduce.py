"""Replay registered searches or AC attempts; output only to ignored .cache."""
import argparse
import json
from pathlib import Path
import time
import numpy as np
from scipy.optimize import linprog
from grid import Grid, HERE


def dc_replay():
    begin=time.perf_counter();g=Grid();single=[g.dc(i) for i in range(g.n)]
    ranked=sorted([(i,j,v) for i,r in enumerate(single) if r['success'] for j,v in enumerate(r['bus_duals']) if i!=j and v>1e-6],key=lambda z:-z[2])
    small=[]
    for i,j,value in ranked[:20]:
        for cap in (1,5,10,25,50):
            A,e,U,u,b=g._dc_problem(2); A[i,-2]=1; A[j,-1]=1; b[-1]=(0,cap/g.base)
            obj=np.zeros(A.shape[1]);obj[-2]=-1
            r=linprog(obj,A_eq=A,b_eq=e,A_ub=U,b_ub=u,bounds=b,method='highs')
            small.append({'target_bus':g.ids[i],'helper_bus':g.ids[j],'cap_mw':cap,'success':bool(r.success),
                          'target_mw':float(r.x[-2]*g.base)if r.success else None,
                          'helper_mw':float(r.x[-1]*g.base)if r.success else None,
                          'gain_mw':float(r.x[-2]*g.base-single[i]['target_mw'])if r.success else None})
    switches=[]
    for branch in g.br:
        case=Grid(removed=(branch['index'],));r=case.dc(case.ix[82])
        switches.append({'removed_branch':branch['index'],'transformer':bool(branch.get('transformer')),
                         'success':r['success'],'target_mw':r.get('target_mw')})
    outages=[]
    for fixed in ((),(63,)):
        rows=[]
        for branch in g.br:
            if branch['index']in fixed:continue
            case=Grid(removed=fixed+(branch['index'],));r=case.dc(case.ix[82])
            rows.append({'outage':branch['index'],'success':r['success'],'target_mw':r.get('target_mw')})
        outages.append({'fixed_removed':list(fixed),'rows':rows})
    transfer=[]
    for removed,helper in [((),None),((),80),((63,),None)]:
        case=Grid('04h',removed);r=case.dc(case.ix[82],case.ix[helper]if helper else None)
        transfer.append({'removed':list(removed),'helper':helper,'success':r['success'],'target_mw':r.get('target_mw'),'helper_mw':r.get('helper_mw')})
    result={'schema':'frontier/capacity-topology-replay/v1','single_solves':len(single),'positive_dual_pairs':len(ranked),
            'small_companions':small,'all_single_removals':switches,'outages':outages,'04h_frozen_transfer':transfer,
            'elapsed_seconds':time.perf_counter()-begin}
    path=HERE/'.cache/DC-REPLAY.json';path.write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({'output':str(path),'elapsed_seconds':result['elapsed_seconds'],'switches':len(switches),'capped_solves':len(small)}))


def ac_replay():
    import ac_probe
    ac_probe.ROOT=HERE/'.cache'
    cases=[('16h',(63,),pf,initial,algorithm) for pf in (1.,.95) for initial,algorithm in (('dc',565),('source',565),('source',560))]
    rows=[]
    for hour,removed,pf,initial,algorithm in cases:
        g=Grid(hour,removed);r=ac_probe.run(g,'82',None,pf,initial,algorithm);r['removed_branches']=list(removed)
        # Distinct names preserve failed starts and prevent same-start overwrites.
        name=f'{hour}-switch63-pf{pf}-{initial}-{algorithm}.json'
        (HERE/'.cache'/name).write_text(json.dumps(r,indent=2)+'\n')
        rows.append({k:v for k,v in r.items() if k not in ('solution','verification')})
    for removed in ((),(63,)):
        for pf in (1.,.95):
            for initial in ('dc','source'):
                g=Grid('04h',removed);r=ac_probe.run(g,'82',None,pf,initial,565);r['removed_branches']=list(removed)
                name=f'04h-{"switch63"if removed else "baseline"}-pf{pf}-{initial}-565.json'
                (HERE/'.cache'/name).write_text(json.dumps(r,indent=2)+'\n')
                rows.append({k:v for k,v in r.items() if k not in ('solution','verification')})
                if r['success']:break
    (HERE/'.cache/AC-ATTEMPTS.json').write_text(json.dumps(rows,indent=2)+'\n')


if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--ac',action='store_true',help='Replay finite AC attempts instead of DC search');a=p.parse_args()
    (HERE/'.cache').mkdir(exist_ok=True)
    ac_replay()if a.ac else dc_replay()
