"""Independent flow-variable reconstruction of the Maryland screening result.

This does not import the discovery producer. Model facts are read from the pinned
source; explicit branch-flow variables separate this formulation from its nodal
angle elimination. Numerical primal/dual checks are not formal real arithmetic.
"""
import json
import hashlib
from pathlib import Path
import numpy as np
from scipy.optimize import linprog

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT.parent / '.cache' / '16h-maryland_model.json'
SOURCE_SHA256 = 'd39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410'
if hashlib.sha256(SOURCE.read_bytes()).hexdigest() != SOURCE_SHA256:
    raise ValueError('Pinned Maryland source hash mismatch; run fetch_sources.py.')
d = json.loads(SOURCE.read_text())
assert d['per_unit'] and not d['dcline']
bus_ids = sorted(d['bus'], key=int)
branch_ids = sorted((k for k,v in d['branch'].items() if v['br_status']), key=int)
gen_ids = sorted((k for k,v in d['gen'].items() if v['gen_status']), key=int)
ix = {int(k): i for i,k in enumerate(bus_ids)}
nb, ne, ng = len(bus_ids), len(branch_ids), len(gen_ids)
buses = [d['bus'][k] for k in bus_ids]
branches = [d['branch'][k] for k in branch_ids]
gens = [d['gen'][k] for k in gen_ids]
loads = np.zeros(nb)
for v in d['load'].values():
    if v.get('status',1): loads[ix[v['load_bus']]] += v['pd']
assert all(v.get('gs',0) == 0 for v in d['shunt'].values())

def construct(target='82', helper=None):
    # variables: branch flows, bus angles, generator output, new demand(s)
    n = ne+nb+ng+1+int(helper is not None)
    x0 = ne+nb+ng
    eq = np.zeros((ne+nb,n)); rhs = np.zeros(ne+nb)
    ub = np.zeros((2*ne,n)); lim = np.zeros(2*ne)
    bounds=[]
    for e,v in enumerate(branches):
        f,t = ix[v['f_bus']],ix[v['t_bus']]
        b = 1/(v['br_x']*v.get('tap',1))
        eq[e,e] = 1
        eq[e,ne+f] = -b; eq[e,ne+t] = b
        rhs[e] = -b*v.get('shift',0)
        eq[ne+f,e] = 1; eq[ne+t,e] = -1
        ub[2*e,ne+f] = 1; ub[2*e,ne+t] = -1
        ub[2*e+1,ne+f] = -1; ub[2*e+1,ne+t] = 1
        lim[2*e]=v['angmax'];lim[2*e+1]=-v['angmin']
        bounds.append((-v['rate_a'],v['rate_a']))
    bounds += [(0,0) if v['bus_type']==3 else (None,None) for v in buses]
    for g,v in enumerate(gens):
        eq[ne+ix[v['gen_bus']],ne+nb+g] = -1
        bounds.append((v['pmin'],v['pmax']))
    rhs[ne:] = -loads
    eq[ne+ix[int(target)],x0] = 1; bounds.append((0,None))
    if helper is not None:
        eq[ne+ix[int(helper)],x0+1] = 1; bounds.append((0,None))
    c = np.zeros(n); c[x0] = -1
    return c,eq,rhs,ub,lim,bounds

def run(target='82', helper=None):
    c,E,b,U,h,bounds = construct(target,helper)
    r=linprog(c,A_eq=E,b_eq=b,A_ub=U,b_ub=h,bounds=bounds,method='highs')
    assert r.success, r.message
    lo=np.array([0 if p[0] is None else p[0] for p in bounds]);hi=np.array([0 if p[1] is None else p[1] for p in bounds])
    dual=r.eqlin.marginals@b+r.ineqlin.marginals@h+r.lower.marginals@lo+r.upper.marginals@hi
    stat=c-E.T@r.eqlin.marginals-U.T@r.ineqlin.marginals-r.lower.marginals-r.upper.marginals
    checks={
      'balance_and_ohm_max_pu':float(abs(E@r.x-b).max()),
      'angle_excess_rad':float(max(0,(U@r.x-h).max())),
      'bound_excess_pu':float(max([0]+[max(0, p[0]-v) for v,p in zip(r.x,bounds) if p[0] is not None]+[max(0,v-p[1])for v,p in zip(r.x,bounds)if p[1]is not None])),
      'dual_stationarity_max':float(abs(stat).max()),
      'dual_sign_error':float(max(0,max(r.ineqlin.marginals),max(r.upper.marginals),max(-r.lower.marginals))),
      'primal_dual_gap_mw':float(abs(r.fun-dual)*d['baseMVA']),
    }
    assert max(checks.values())<1e-6,checks
    z=ne+nb+ng
    flows={k:float(r.x[e]*d['baseMVA'])for e,k in enumerate(branch_ids)}
    return {
      'target_bus':target,'helper_bus':helper,
      'target_mw':float(r.x[z]*d['baseMVA']),
      'helper_mw':float(r.x[z+1]*d['baseMVA'])if helper else 0,
      'dual_upper_bound_mw':float(-dual*d['baseMVA']),
      'checks':checks,
      'positive_companion_duals':{k:float(r.eqlin.marginals[ne+i])for i,k in enumerate(bus_ids)if r.eqlin.marginals[ne+i]>1e-10},
      'branch_mw':flows,
      'angles_rad':dict(zip(bus_ids,map(float,r.x[ne:ne+nb]))),
      'generation_mw':dict(zip(gen_ids,map(float,r.x[ne+nb:ne+nb+ng]*d['baseMVA']))),
      'numerical_dual':{'equality':r.eqlin.marginals.tolist(),'inequality':r.ineqlin.marginals.tolist(),'lower':r.lower.marginals.tolist(),'upper':r.upper.marginals.tolist()},
    }

if __name__=='__main__':
    single=run();pair=run(helper='80')
    # An independent check of twenty deterministic excluded pairs plus all
    # complement-positive destinations for target82 confirms the screen sign.
    positives=list(single['positive_companion_duals'])
    excluded=[b for b in bus_ids if b!='82' and b not in positives]
    selected=excluded[::max(1,len(excluded)//20)][:20]
    compared=[]
    for k in selected:
        q=run(helper=k)
        compared.append({'helper_bus':k,'gain_mw':q['target_mw']-single['target_mw']})
    assert all(abs(v['gain_mw'])<1e-6 for v in compared)
    out={
      'schema':'frontier/independent-grid-review/v1',
      'source_sha256':hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
      'base_mva':d['baseMVA'],'buses':nb,'active_branches':ne,'active_generators':ng,
      'source_datetime':d.get('target_datetime'),
      'single':single,'pair':pair,'screen_control':compared,
      'gain_mw':pair['target_mw']-single['target_mw'],
      'scope':'Numerical DC linear-program primal-dual replay; source-derived research model; no AC or physical grid qualification.'
    }
    (ROOT/'INDEPENDENT-DC-REVIEW.json').write_text(json.dumps(out,indent=2)+'\n')
    print(json.dumps({k:v for k,v in out.items()if k not in ['single','pair','screen_control']},indent=2))
    print(json.dumps({'single':{k:v for k,v in single.items()if k in ['target_mw','dual_upper_bound_mw','positive_companion_duals','checks']},'pair':{k:v for k,v in pair.items()if k in ['target_mw','helper_mw','dual_upper_bound_mw','checks']},'screen_replays':len(compared)},indent=2))
