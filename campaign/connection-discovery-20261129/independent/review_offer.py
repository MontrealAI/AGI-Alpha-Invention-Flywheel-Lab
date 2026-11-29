"""Independent raw-source audit of a finite linear-DC capacity offer.

No producer optimization or physics imports. Applicant/acceptance functions are
loaded only as subjects under test. Raw model => separate sparse angle/flow LP.
Feasible vertices plus outward facet support bounds check the entire projected
polytope, to numerical tolerance, rather than only sampled membership probes.
"""
import argparse, copy, hashlib, importlib.util, json, math, sys
from pathlib import Path
import numpy as np
from scipy.optimize import linprog
from scipy.sparse import lil_matrix
from scipy.spatial import ConvexHull
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'capacity-topology-20261129' / 'independent'))
from review_switch import Audit, EXPECTED, components

MODES={'original':(82,80,()),'switch-63':(82,80,(63,)),'relocate-20':(20,80,())}

class Projection(Audit):
    def __init__(self, source, mode):
        super().__init__(source)
        self.target,self.helper,removed=MODES[mode]
        self.line_ids=[x for x in self.br_ids if int(x)not in removed]
        br=[self.d['branch'][x]for x in self.line_ids]
        n=len(self.ids);m=len(br);g=len(self.gen);self.s=n+m+g;N=self.s+2
        self.n,self.m=n,m
        E=lil_matrix((n+m,N));rhs=np.r_[-self.dem,np.zeros(m)]
        U=lil_matrix((2*m,N));lim=np.zeros(2*m)
        cc=components(self.ids,br);assert len(cc)==1
        self.ref=str(cc[0][0]);bounds=[(0,0)if x==self.ref else(None,None)for x in self.ids]
        for j,b in enumerate(br):
            f,t=self.ix[b['f_bus']],self.ix[b['t_bus']];z=b['br_x']*b.get('tap',1)
            E[f,n+j]=1;E[t,n+j]=-1
            E[n+j,n+j]=1;E[n+j,f]=-1/z;E[n+j,t]=1/z
            rhs[n+j]=-b.get('shift',0)/z
            U[2*j,f]=1;U[2*j,t]=-1;lim[2*j]=b['angmax']
            U[2*j+1,f]=-1;U[2*j+1,t]=1;lim[2*j+1]=-b['angmin']
            bounds.append((-b['rate_a'],b['rate_a']))
        for j,v in enumerate(self.gen):
            E[self.ix[v['gen_bus']],n+m+j]=-1;bounds.append((v['pmin'],v['pmax']))
        E[self.ix[self.target],self.s]=1;E[self.ix[self.helper],self.s+1]=1
        bounds += [(0,None),(0,None)]
        self.E,self.rhs,self.U,self.lim,self.bounds=E.tocsr(),rhs,U.tocsr(),lim,bounds
    def residuals(self,x,bounds=None):
        bounds=self.bounds if bounds is None else bounds
        assert np.isfinite(x).all()
        return {'equalities_mw':float(np.max(abs(self.E@x-self.rhs))*self.base),
                'inequalities_rad':float(max(0,np.max(self.U@x-self.lim))),
                'bounds_pu':float(max([0]+[a-v for v,(a,b)in zip(x,bounds)if a is not None]+[v-b for v,(a,b)in zip(x,bounds)if b is not None]))}
    def solve(self,direction=(0,0),exact=None):
        obj=np.zeros(len(self.bounds));obj[-2:]=-np.asarray(direction)
        bounds=list(self.bounds)
        if exact is not None:
            for j,value in enumerate(exact):
                if value is not None:bounds[self.s+j]=(value/self.base,value/self.base)
        r=linprog(obj,A_eq=self.E,b_eq=self.rhs,A_ub=self.U,b_ub=self.lim,bounds=bounds,method='highs-ds')
        out={'status':int(r.status),'feasible':bool(r.success)}
        if not r.success:
            assert r.status==2,r.message
            return out
        lo=np.array([a or 0 for a,b in bounds]);hi=np.array([b or 0 for a,b in bounds])
        dual=float(r.eqlin.marginals@self.rhs+r.ineqlin.marginals@self.lim+r.lower.marginals@lo+r.upper.marginals@hi)
        stat=obj-self.E.T@r.eqlin.marginals-self.U.T@r.ineqlin.marginals-r.lower.marginals-r.upper.marginals
        errors=self.residuals(r.x,bounds)
        errors.update(stationarity=float(max(abs(stat))),dual_sign=float(max(0,np.max(r.ineqlin.marginals),np.max(r.upper.marginals),np.max(-r.lower.marginals))),duality_gap_mw=float(abs(r.fun-dual)*self.base))
        assert max(errors.values())<1e-6,errors
        out.update(demand_mw=list(map(float,r.x[-2:]*self.base)),objective_upper_bound_mw=-dual*self.base,checks=errors)
        return out
    def check_witness(self,w,point):
        assert set(w)=={'branch_mw','angles_rad','generation_mw','demand_mw'}
        assert set(w['branch_mw'])==set(self.line_ids)
        assert set(w['angles_rad'])==set(self.ids)
        assert set(w['generation_mw'])==set(self.gen_ids)
        offset=w['angles_rad'][self.ref]
        x=np.array([w['angles_rad'][i]-offset for i in self.ids]+[w['branch_mw'][i]/self.base for i in self.line_ids]+[w['generation_mw'][i]/self.base for i in self.gen_ids]+[v/self.base for v in w['demand_mw']])
        assert np.isfinite(x).all()
        assert np.max(abs(np.asarray(w['demand_mw'])-point))<1e-7
        errors=self.residuals(x);assert max(errors.values())<1e-6,errors
        return errors

def load_module(name,path):
    spec=importlib.util.spec_from_file_location(name,path);m=importlib.util.module_from_spec(spec);sys.modules[name]=m;spec.loader.exec_module(m);return m

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--source',required=True,type=Path);parser.add_argument('--subject',required=True,type=Path);parser.add_argument('--out',required=True,type=Path);args=parser.parse_args()
    opath=args.subject/'offer.json';raw=opath.read_bytes();digest=hashlib.sha256(raw).hexdigest();offer=json.loads(raw)
    assert offer['source_sha256']==EXPECTED and offer['physics']=='linear-dc-fixed-snapshot'
    saved=json.loads((args.subject/'operator-witnesses.json').read_text());data=json.loads(args.source.read_text())
    applicant=load_module('constructor',args.subject/'constructor.py');subject=load_module('offer_subject',args.subject/'reproduce.py')
    issued=applicant.load_offer(opath,digest);models={};checks=[]
    for mode in offer['modes']:
        mid=mode['id'];target,helper,removed=MODES[mid]
        assert mode['target_bus']==str(target)and mode['helper_bus']==str(helper)and mode['removed_branches']==list(removed)
        p=Projection(args.source,mid);models[mid]=p
        points=np.array([v['demand_mw']for v in mode['vertices']]);hull=ConvexHull(points)
        assert len(hull.vertices)==len(points)
        order=list(map(int,hull.vertices)); start=order[0]
        assert order==[(start+i)%len(points)for i in range(len(points))] # declared CCW order, arbitrary start
        vertex_checks=[]
        for v in mode['vertices']:
            w=saved[mid][v['id']]
            assert hashlib.sha256(json.dumps(w,sort_keys=True,separators=(',',':')).encode()).hexdigest()==v['witness_sha256']
            vertex_checks.append({'id':v['id'],'checks':p.check_witness(w,v['demand_mw'])})
        facets=[]
        for nx,ny,offset in hull.equations:
            support=p.solve(direction=(nx,ny));assert support['feasible']
            gap=support['objective_upper_bound_mw']+offset
            assert abs(gap)<1e-6,(mid,gap)
            facets.append({'normal':[float(nx),float(ny)],'offset':float(offset),'support_gap_mw':float(gap),'certificate':support})
        checks.append({'mode':mid,'vertex_checks':vertex_checks,'facet_checks':facets,'complete_projection_to_numerical_tolerance':True})
    requests=[]
    targets=[0,1,500,774.0367061123345,800,900,1000,1034,1062,1100,1150,1178,1200,1250,1319,1320]
    for target in targets:
        for modes in [['original'],['original','switch-63'],['original','switch-63','relocate-20']]:
            decision=applicant.construct(issued,target,modes)
            full=[{'mode':mid,**models[mid].solve(direction=(0,-1),exact=(target,None))}for mid in modes]
            feasible=[x for x in full if x['feasible']]
            if not feasible:assert decision['status']=='no-offered-construction'
            else:
                assert decision['status']=='constructed-dc-research'
                best=min(feasible,key=lambda x:(round(x['demand_mw'][1],7),list(MODES).index(x['mode'])))
                assert decision['mode']==best['mode']
                assert abs(decision['helper_mw']-best['demand_mw'][1])<1e-6
                weights=decision['weights'];mid=decision['mode'];p=models[mid]
                replay={k:{i:sum(w['weight']*saved[mid][w['vertex']][k][i]for w in weights)for i in saved[mid][weights[0]['vertex']][k]}for k in ['branch_mw','angles_rad','generation_mw']}
                replay['demand_mw']=[sum(w['weight']*saved[mid][w['vertex']]['demand_mw'][j]for w in weights)for j in range(2)]
                replay_check=p.check_witness(replay,[target,decision['helper_mw']])
                acceptance=subject.accept_construction(data,issued,decision,saved,target,modes)
                assert max(acceptance.values())<1e-5
            requests.append({'target_mw':target,'allowed_modes':modes,'choice':decision,'full_information':full})
    rejected=[];allowed=['original','switch-63'];legitimate=applicant.construct(issued,1000.,allowed)
    def reject(label,fn):
        try:fn()
        except (ValueError,TypeError,KeyError,OverflowError,IndexError):rejected.append(label)
        else:raise AssertionError('Malformed request accepted: '+label)
    for field in ['branch_mw','angles_rad','generation_mw']:
        for badname,bad in [('nan',float('nan')),('inf',float('inf')),('bool',True),('str','0')]:
            witness=copy.deepcopy(saved['switch-63']['switch-63:0']);witness[field][list(witness[field])[3]]=bad
            reject(badname+'-'+field,lambda w=witness:subject.direct_check(data,offer['modes'][1],w))
    for label,change in [
        ('zero-demand-substitution',lambda c:c.update(weights=[{'vertex':'switch-63:0','weight':1.}])),
        ('wrong-target',lambda c:c.update(target_mw=999.)),
        ('wrong-helper',lambda c:c.update(helper_mw=1.)),
        ('wrong-mode',lambda c:c.update(mode='original')),
        ('wrong-bus',lambda c:c.update(target_bus='20')),
        ('wrong-helper-bus',lambda c:c.update(helper_bus='79')),
        ('nan-weight',lambda c:c['weights'][0].update(weight=float('nan'))),
        ('infinite-weight',lambda c:c['weights'][0].update(weight=float('inf'))),
        ('negative-weight',lambda c:c['weights'][0].update(weight=-.1)),
        ('wrong-mass',lambda c:c['weights'][0].update(weight=1.)),
        ('duplicate-vertex',lambda c:c.update(weights=[{'vertex':'switch-63:0','weight':.5},{'vertex':'switch-63:0','weight':.5}])),
        ('mixed-topology',lambda c:c['weights'][0].update(vertex='original:0')),
        ('empty-weights',lambda c:c.update(weights=[]))]:
        mutated=copy.deepcopy(legitimate);change(mutated)
        reject(label,lambda c=mutated:subject.accept_construction(data,issued,c,saved,1000.,allowed))
    modified=copy.deepcopy(saved);vid=legitimate['weights'][0]['vertex'];gid=next(iter(modified['switch-63'][vid]['generation_mw']));modified['switch-63'][vid]['generation_mw'][gid]+=.001
    reject('changed-witness-digest',lambda:subject.accept_construction(data,issued,legitimate,modified,1000.,allowed))
    mutated_offer=copy.deepcopy(issued);mutated_offer['modes'][0]['vertices'][0]['demand_mw'][0]+=1
    reject('mutated-verified-offer',lambda:applicant.construct(mutated_offer,1000.,allowed))
    result={'schema':'frontier/independent-offer-review/v1','source_sha256':EXPECTED,'offer_sha256':digest,
            'reviewed_files_sha256':{f:hashlib.sha256((args.subject/f).read_bytes()).hexdigest()for f in ['constructor.py','reproduce.py','operator-witnesses.json']},
            'vertex_count':sum(len(m['vertices'])for m in offer['modes']),'facet_count':sum(len(c['facet_checks'])for c in checks),'projection_checks':checks,
            'request_count':len(requests),'request_checks':requests,'adversarial_rejections':rejected,
            'verdict':'PASS source-bound linear-DC numerical projection, minimum-helper selection and request-bound retained-dispatch replay for this pinned input.',
            'scope':'Known convex projection and optimal-transmission-switching methods. No novel algorithm, AC convexity, information-theoretic privacy, operator authorization, security-constrained dispatch, market value or physical qualification established.'}
    args.out.write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps({k:v for k,v in result.items()if k not in ['projection_checks','request_checks']},indent=2))
if __name__=='__main__':main()
