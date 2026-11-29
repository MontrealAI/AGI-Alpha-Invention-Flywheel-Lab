import json, pathlib, sys
import numpy as np
from scipy.optimize import linprog, minimize, Bounds

ROOT = pathlib.Path(__file__).resolve().parent / '.cache'
ROOT.mkdir(exist_ok=True)

class Grid:
    def __init__(self, state='rhode_island'):
        self.state=state
        self.d=json.loads((ROOT/f'16h-{state}_model.json').read_text())
        self.ac=json.loads((ROOT/f'16h-{state}_ac_results.json').read_text())
        self.ids=sorted(self.d['bus'],key=int);self.ix={int(b):i for i,b in enumerate(self.ids)}
        self.buses=[self.d['bus'][b] for b in self.ids]
        self.gids=sorted((k for k,v in self.d['gen'].items() if v['gen_status']),key=int)
        self.gens=[self.d['gen'][k] for k in self.gids]
        self.br=[v for k,v in sorted(self.d['branch'].items(),key=lambda kv:int(kv[0])) if v['br_status']]
        self.n=len(self.ids);self.m=len(self.gens);self.base=self.d['baseMVA']
        self.P=np.zeros(self.n);self.Q=np.zeros(self.n)
        for l in self.d['load'].values():
            if l.get('status',1):self.P[self.ix[l['load_bus']]]+=l['pd'];self.Q[self.ix[l['load_bus']]]+=l['qd']
        self.G=np.zeros((self.n,self.m))
        for i,g in enumerate(self.gens):self.G[self.ix[g['gen_bus']],i]=1
        self.inc=np.zeros((len(self.br),self.n))
        for i,b in enumerate(self.br):self.inc[i,self.ix[b['f_bus']]]=1;self.inc[i,self.ix[b['t_bus']]]=-1
        self.b=np.array([1/b['br_x']/b.get('tap',1) for b in self.br])
        self.phase=np.array([b.get('shift',0) for b in self.br])
        self.rate=np.array([b['rate_a'] for b in self.br])
        self.refs=[i for i,b in enumerate(self.buses) if b['bus_type']==3] or [0]
        self.genbounds=[(g['pmin'],g['pmax']) for g in self.gens]
        self.dcids=sorted((k for k,v in self.d['dcline'].items() if v['br_status']),key=int)
        self.dclines=[self.d['dcline'][k] for k in self.dcids]
        self.cache={}

    def dc(self, target, helper=None):
        ns=1 if helper is None else 2;ndc=len(self.dclines);end=self.n+self.m+2*ndc;N=end+ns
        if ns in self.cache:
            A,eq,U,u,bounds=self.cache[ns];A=A.copy()
        else:
            A,eq,U,u,bounds=self._dc_problem(ns)
            self.cache[ns]=(A.copy(),eq,U,u,bounds)
        A[target,end]=1
        if helper is not None:A[helper,-1]=1
        c=np.zeros(N);c[end]=-1
        r=linprog(c,A_ub=U,b_ub=u,A_eq=A,b_eq=eq,bounds=bounds,method='highs')
        if not r.success:return {'success':False,'status':r.message}
        return {'success':True,'target':target,'helper':helper,'target_mw':r.x[end]*self.base,'helper_mw':0 if helper is None else r.x[-1]*self.base,'x':r.x.tolist(),'eq_error':float(abs(A@r.x-eq).max()),'constraint_error':float(max(0,(U@r.x-u).max())),'bus_duals':r.eqlin.marginals[:self.n].tolist(),'dual':{'equality':r.eqlin.marginals.tolist(),'inequality':r.ineqlin.marginals.tolist(),'lower':r.lower.marginals.tolist(),'upper':r.upper.marginals.tolist()}}

    def _dc_problem(self,ns):
        ndc=len(self.dclines);end=self.n+self.m+2*ndc;N=end+ns
        A=np.zeros((self.n+ndc,N)); A[:self.n,:self.n]=self.inc.T@(self.b[:,None]*self.inc);A[:self.n,self.n:self.n+self.m]=-self.G
        eq=np.r_[-self.P+self.inc.T@(self.b*self.phase),np.zeros(ndc)]
        db=[]
        for k,d in enumerate(self.dclines):
            f=self.n+self.m+2*k;t=f+1
            A[self.ix[d['f_bus']],f]=1;A[self.ix[d['t_bus']],t]=1
            A[self.n+k,f]=1-d['loss1'];A[self.n+k,t]=1;eq[self.n+k]=d['loss0']
            db.extend([(d['pminf'],d['pmaxf']),(d['pmint'],d['pmaxt'])])
        F=np.zeros((len(self.br),N));F[:,:self.n]=self.b[:,None]*self.inc
        Ang=np.zeros((len(self.br),N));Ang[:,:self.n]=self.inc
        U=np.vstack([F,-F,Ang,-Ang]);u=np.r_[self.rate+self.b*self.phase,self.rate-self.b*self.phase,[b['angmax'] for b in self.br],[-b['angmin'] for b in self.br]]
        bounds=[(None,None)]*self.n+self.genbounds+db+[(0,None)]*ns
        for ref in self.refs:bounds[ref]=(0,0)
        return A,eq,U,u,bounds

def main():
    g=Grid(sys.argv[1] if len(sys.argv)>1 else 'rhode_island')
    single=[g.dc(i) for i in range(g.n)]
    print('single completed',g.n,flush=True)
    screened=0;pairs=[]
    for i in range(g.n):
        for j in range(g.n):
            if i==j:continue
            if len(sys.argv)>2 and sys.argv[2]=='dual' and single[i]['success'] and single[i]['bus_duals'][j]<=0:
                screened+=1;continue
            pairs.append(g.dc(i,j))
        if i%25==0:print('pair rows',i,'solved',len(pairs),'dual excluded',screened,flush=True)
    for p in pairs:
        if p['success']:p['gain_mw']=p['target_mw']-single[p['target']]['target_mw']
    ranked=sorted([p for p in pairs if p['success']],key=lambda p:p['gain_mw'],reverse=True)
    out={'case':g.state,'base_mva':g.base,'bus_ids':g.ids,'original_demand_mw':float(g.P.sum()*g.base),'generator_capacity_mw':sum(x['pmax'] for x in g.gens)*g.base,'dual_excluded_pairs':screened,'single':single,'pairs':ranked}
    (ROOT/f'{g.state}-dc-results.json').write_text(json.dumps(out,indent=2))
    print(json.dumps({k:v for k,v in out.items() if k not in ['single','pairs']},indent=2));print('single',[(g.ids[i],round(s.get('target_mw',-1),6)) for i,s in enumerate(single)])
    for r in ranked[:5]:print({k:v for k,v in r.items() if k not in ['x','bus_duals']})
if __name__=='__main__':main()
