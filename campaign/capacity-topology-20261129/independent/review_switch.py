"""Independent explicit-flow DC reconstruction; no producer imports.

Reads hash-pinned GridSFM Maryland 16:00 input. Solves fixed82 base, helper,
switch and switch+helper with identical active generation/demand/limits.
Enumerates all one-branch removals, including transformers; records connectedness.
No N-1/AC/physical/commercial qualification is inferred.
"""
import argparse, hashlib, json, time
from pathlib import Path
import numpy as np
from scipy.optimize import linprog
from scipy.sparse import lil_matrix, csr_matrix

EXPECTED='d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410'

def components(ids, branches):
    adjacency={int(x):set() for x in ids}
    for b in branches:
        adjacency[b['f_bus']].add(b['t_bus']);adjacency[b['t_bus']].add(b['f_bus'])
    unseen=set(adjacency);out=[]
    while unseen:
        seed=min(unseen); q=[seed]; unseen.remove(seed); c=[]
        while q:
            u=q.pop();c.append(u)
            for v in adjacency[u]&unseen:unseen.remove(v);q.append(v)
        out.append(sorted(c))
    return out

class Audit:
    def __init__(self,path,expected_sha=EXPECTED):
        raw=path.read_bytes();assert hashlib.sha256(raw).hexdigest()==expected_sha
        self.d=d=json.loads(raw);assert d['per_unit'] and not d['dcline']
        assert all(s.get('gs',0)==0 for s in d['shunt'].values())
        self.ids=sorted(d['bus'],key=int);self.ix={int(x):i for i,x in enumerate(self.ids)}
        self.gen_ids=sorted((k for k,g in d['gen'].items() if g['gen_status']),key=int)
        self.gen=[d['gen'][x] for x in self.gen_ids]
        self.br_ids=sorted((k for k,b in d['branch'].items() if b['br_status']),key=int)
        self.dem=np.zeros(len(self.ids))
        for v in d['load'].values():
            if v.get('status',1):self.dem[self.ix[v['load_bus']]]+=v['pd']
        self.base=d['baseMVA']
    def solve(self, removed=(),target=82,helper=None,zero=False,witness=False):
        ids=[x for x in self.br_ids if int(x) not in removed];br=[self.d['branch'][x] for x in ids]
        n=len(self.ids);m=len(br);g=len(self.gen);s=n+m+g;N=s+1+(helper is not None)
        # Angles, explicit flows, physical generators, target additional load, optional companion.
        E=lil_matrix((n+m,N)); rhs=np.r_[-self.dem,np.zeros(m)]
        U=lil_matrix((m*2,N)); ulim=np.zeros(m*2)
        islands=components(self.ids,br)
        refs={c[0] for c in islands} # one angle reference per component, no energy source.
        bounds=[(0,0) if int(x) in refs else (None,None) for x in self.ids]
        for j,b in enumerate(br):
            f,t=self.ix[b['f_bus']],self.ix[b['t_bus']];coef=1/(b['br_x']*b.get('tap',1))
            E[f,n+j]=1;E[t,n+j]=-1
            E[n+j,n+j]=1;E[n+j,f]=-coef;E[n+j,t]=coef
            rhs[n+j]=-coef*b.get('shift',0)
            U[2*j,f]=1;U[2*j,t]=-1;ulim[2*j]=b['angmax']
            U[2*j+1,f]=-1;U[2*j+1,t]=1;ulim[2*j+1]=-b['angmin']
            bounds.append((-b['rate_a'],b['rate_a']))
        for j,v in enumerate(self.gen):
            E[self.ix[v['gen_bus']],n+m+j]=-1;bounds.append((v['pmin'],v['pmax']))
        E[self.ix[target],s]=1;bounds.append((0,0) if zero else (0,None))
        if helper is not None:E[self.ix[helper],s+1]=1;bounds.append((0,None))
        obj=np.zeros(N);obj[s]=-1
        E=E.tocsr();U=U.tocsr()
        r=linprog(obj,A_eq=E,b_eq=rhs,A_ub=U,b_ub=ulim,bounds=bounds,method='highs-ds')
        out={'removed':list(removed),'target_bus':target,'helper_bus':helper,'status':int(r.status),'components':len(islands),'component_sizes':list(map(len,islands))}
        if not r.success:return out
        lo=np.array([a or 0 for a,b in bounds]);hi=np.array([b or 0 for a,b in bounds])
        dual=float(r.eqlin.marginals@rhs+r.ineqlin.marginals@ulim+r.lower.marginals@lo+r.upper.marginals@hi)
        station=obj-E.T@r.eqlin.marginals-U.T@r.ineqlin.marginals-r.lower.marginals-r.upper.marginals
        errors={'equalities':float(np.max(np.abs(E@r.x-rhs))),
                'inequalities':float(max(0,np.max(U@r.x-ulim))),
                'bounds':float(max([0]+[a-v for v,(a,b) in zip(r.x,bounds)if a is not None]+[v-b for v,(a,b)in zip(r.x,bounds)if b is not None])),
                'stationarity':float(np.max(np.abs(station))),
                'dual_sign':float(max(0,np.max(r.ineqlin.marginals),np.max(r.upper.marginals),np.max(-r.lower.marginals))),
                'dual_gap_mw':float(abs(r.fun-dual)*self.base)}
        assert max(errors.values())<1e-6,errors
        flow=r.x[n:n+m]*self.base
        out.update(target_mw=float(r.x[s]*self.base),helper_mw=float(r.x[s+1]*self.base)if helper is not None else 0,
                   dual_upper_bound_mw=-dual*self.base,checks=errors,
                   binding_branches=[ids[j]for j,b in enumerate(br)if abs(abs(flow[j])-b['rate_a']*self.base)<1e-5])
        if witness:out.update(angles_rad=dict(zip(self.ids,map(float,r.x[:n]))),branch_flow_mw=dict(zip(ids,map(float,flow))),generation_mw=dict(zip(self.gen_ids,map(float,r.x[n+m:s]*self.base))))
        return out

def main():
    a=argparse.ArgumentParser();a.add_argument('--input',type=Path,required=True);a.add_argument('--out',type=Path,required=True);args=a.parse_args()
    start=time.perf_counter();g=Audit(args.input)
    out={'schema':'frontier/independent-transmission-switch-review/v1','source_sha256':EXPECTED,'source_datetime':g.d.get('target_datetime'),
         'scope':'Numerical DC research model with identical active generation bounds, all baseline demands and surviving line limits. No physical, switchability, dynamic, security or commercial qualification.',
         'source_counts':{'buses':len(g.ids),'branches':len(g.br_ids),'generators':len(g.gen_ids)},
         'baseline_demand_mw':float(sum(g.dem)*g.base),'target_baseline_demand_mw':float(g.dem[g.ix[82]]*g.base),
         'comparisons':{}}
    for name,kw in {'baseline':{},'helper':{'helper':80},'switch':{'removed':(63,)},'switch_helper':{'removed':(63,),'helper':80},'baseline_zero_extra':{'zero':True},'switch_zero_extra':{'removed':(63,),'zero':True}}.items():
        out['comparisons'][name]=g.solve(**kw,witness=True)
    rows=[]
    for branch in g.br_ids:
        r=g.solve(removed=(int(branch),));r['transformer']=bool(g.d['branch'][branch].get('transformer'));rows.append(r)
    out['all_single_removals']=rows
    relocation=[g.solve(target=int(x)) for x in g.ids]
    out['all_relocations']=relocation
    out['elapsed_seconds']=time.perf_counter()-start
    args.out.write_text(json.dumps(out,indent=2)+'\n')
    print(json.dumps({'comparisons':{k:{x:v[x]for x in ('status','target_mw','helper_mw','components')if x in v}for k,v in out['comparisons'].items()},'single_removal_count':len(rows),'single_removal_top':sorted([r for r in rows if r['status']==0],key=lambda v:-v['target_mw'])[:4],'relocation_best':max((r for r in relocation if r['status']==0),key=lambda v:v['target_mw']),'seconds':out['elapsed_seconds']},indent=2))
if __name__=='__main__':main()
