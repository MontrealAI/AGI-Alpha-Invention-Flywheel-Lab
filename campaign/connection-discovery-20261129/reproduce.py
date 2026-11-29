"""Operator generation and full-information controls for the public split replay."""
from __future__ import annotations
import argparse
import copy
import hashlib
import json
import math
from pathlib import Path
import time
import numpy as np
from scipy.optimize import linprog
from scipy.spatial import ConvexHull
from constructor import load_offer, construct, membership

ROOT = Path(__file__).resolve().parent
SOURCE_SHA = 'd39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410'
MODES = [('original', '82', []), ('switch-63', '82', [63]), ('relocate-20', '20', [])]


class Operator:
    """Explicit branch-flow LP; never supplied to the applicant constructor."""
    def __init__(self, data, target, removed):
        self.d = copy.deepcopy(data)
        for branch in self.d['branch'].values():
            if branch['index'] in removed:
                branch['br_status'] = 0
        self.bus_ids = sorted(self.d['bus'], key=int)
        self.buses = [self.d['bus'][k] for k in self.bus_ids]
        self.branches = [v for k,v in sorted(self.d['branch'].items(),key=lambda kv:int(kv[0])) if v['br_status']]
        self.gens = [v for k,v in sorted(self.d['gen'].items(),key=lambda kv:int(kv[0])) if v['gen_status']]
        self.ix = {int(k): i for i,k in enumerate(self.bus_ids)}
        self.nb = len(self.buses); self.ne = len(self.branches); self.ng = len(self.gens)
        self.base = data['baseMVA']; self.target = str(target); self.helper = '80'
        assert not self.d['dcline']
        assert all(v.get('gs', 0) == 0 for v in self.d['shunt'].values())
        n = self.ne + self.nb + self.ng + 2
        self.q = self.ne + self.nb + self.ng
        E = np.zeros((self.ne + self.nb, n)); rhs = np.zeros(self.ne + self.nb)
        U = np.zeros((self.ne * 2, n)); lim = np.zeros(self.ne * 2)
        bounds = []
        for e,b in enumerate(self.branches):
            f,t = self.ix[b['f_bus']], self.ix[b['t_bus']]
            susceptance = 1 / (b['br_x'] * b.get('tap', 1))
            E[e,e] = 1; E[e,self.ne+f] = -susceptance; E[e,self.ne+t] = susceptance
            rhs[e] = -susceptance*b.get('shift',0)
            E[self.ne+f,e] = 1; E[self.ne+t,e] = -1
            U[2*e,self.ne+f] = 1; U[2*e,self.ne+t] = -1
            U[2*e+1,self.ne+f] = -1; U[2*e+1,self.ne+t] = 1
            lim[2*e] = b['angmax']; lim[2*e+1] = -b['angmin']
            bounds.append((-b['rate_a'],b['rate_a']))
        bounds += [(0,0) if b['bus_type'] == 3 else (None,None) for b in self.buses]
        for i,g in enumerate(self.gens):
            E[self.ne+self.ix[g['gen_bus']],self.ne+self.nb+i] = -1
            bounds.append((g['pmin'],g['pmax']))
        for demand in self.d['load'].values():
            if demand.get('status',1):
                rhs[self.ne+self.ix[demand['load_bus']]] -= demand['pd']
        E[self.ne+self.ix[int(target)],self.q] = 1
        E[self.ne+self.ix[80],self.q+1] = 1
        bounds += [(0,None), (0,None)]
        self.E,self.rhs,self.U,self.lim,self.bounds = E,rhs,U,lim,bounds
        self.calls = 0

    def solve(self, direction=None, exact=None, minimize_helper=False):
        objective = np.zeros(len(self.bounds))
        if direction is not None:
            objective[-2:] = -np.asarray(direction)
        if minimize_helper:
            objective[-1] = 1
        bounds = list(self.bounds)
        if exact is not None:
            for j,x in enumerate(exact):
                if x is not None:
                    bounds[self.q+j] = (x/self.base, x/self.base)
        result = linprog(objective, A_eq=self.E,b_eq=self.rhs,A_ub=self.U,b_ub=self.lim,
                         bounds=bounds,method='highs')
        self.calls += 1
        return result

    def witness(self, solution):
        return {'branch_mw': {str(b['index']): float(solution[e]*self.base) for e,b in enumerate(self.branches)},
                'angles_rad': {str(b['index']): float(solution[self.ne+i]) for i,b in enumerate(self.buses)},
                'generation_mw': {str(g['index']): float(solution[self.ne+self.nb+i]*self.base) for i,g in enumerate(self.gens)},
                'demand_mw': [float(solution[-2]*self.base),float(solution[-1]*self.base)]}


def direct_check(data, mode, witness):
    """Independent explicit physical sums; does not reuse the producer LP matrices."""
    removed = set(mode['removed_branches'])
    if not isinstance(witness,dict) or set(witness) != {'branch_mw','angles_rad','generation_mw','demand_mw'}:
        raise ValueError('Unexpected witness shape.')
    expected = {
        'branch_mw': {str(b['index'])for b in data['branch'].values()if b['br_status'] and b['index']not in removed},
        'angles_rad': {str(b['index'])for b in data['bus'].values()},
        'generation_mw': {str(g['index'])for g in data['gen'].values()if g['gen_status']},
    }
    for name,keys in expected.items():
        if not isinstance(witness[name],dict) or set(witness[name]) != keys:
            raise ValueError('Unexpected witness identifiers: '+name)
        if any(type(x)not in(float,int)or not math.isfinite(x)for x in witness[name].values()):
            raise ValueError('Nonfinite or nonnumeric witness: '+name)
    if not isinstance(witness['demand_mw'],list)or len(witness['demand_mw'])!=2 or any(
        type(x)not in(float,int)or not math.isfinite(x)or x<0 for x in witness['demand_mw']
    ):
        raise ValueError('Invalid witness demand.')
    balance = {str(k): 0. for k in data['bus']}
    for demand in data['load'].values():
        if demand.get('status', 1):
            balance[str(demand['load_bus'])] -= demand['pd']*data['baseMVA']
    balance[mode['target_bus']] -= witness['demand_mw'][0]
    balance[mode['helper_bus']] -= witness['demand_mw'][1]
    violations = []; ohm = []
    for k,g in data['gen'].items():
        if not g['gen_status']:
            continue
        value = witness['generation_mw'][str(g['index'])]
        balance[str(g['gen_bus'])] += value
        violations += [g['pmin']*data['baseMVA']-value,value-g['pmax']*data['baseMVA']]
    for k,b in data['branch'].items():
        if not b['br_status'] or b['index'] in removed:
            continue
        value = witness['branch_mw'][str(b['index'])]
        f,t = str(b['f_bus']),str(b['t_bus'])
        difference = witness['angles_rad'][f] - witness['angles_rad'][t]
        predicted = (difference-b.get('shift',0))/(b['br_x']*b.get('tap',1))*data['baseMVA']
        ohm.append(abs(predicted-value))
        balance[f] -= value; balance[t] += value
        violations += [abs(value)-b['rate_a']*data['baseMVA'], difference-b['angmax'], b['angmin']-difference]
    for k,b in data['bus'].items():
        if b['bus_type'] == 3:
            violations.append(abs(witness['angles_rad'][str(b['index'])]))
    return {'max_balance_mw': max(map(abs,balance.values())),
            'max_ohm_mw': max(ohm), 'max_bound_violation': max([0.]+violations)}


def hull(operator):
    solutions = []
    def add(direction):
        result = operator.solve(direction)
        assert result.success, result.message
        point = result.x[-2:]*operator.base
        if not any(np.max(abs(point-q[-2:]*operator.base)) < 1e-7 for q in solutions):
            solutions.append(result.x)
        return point
    for direction in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1)]:
        add(direction)
    max_gap = None
    while operator.calls < 256:
        points = np.array([q[-2:]*operator.base for q in solutions])
        geometry = ConvexHull(points)
        before = len(solutions); max_gap = 0.
        for normal_x,normal_y,offset in geometry.equations:
            point = add((normal_x,normal_y))
            gap = float(normal_x*point[0]+normal_y*point[1]+offset)
            max_gap = max(max_gap,gap)
        if len(solutions) == before:
            assert max_gap < 1e-7, max_gap
            indices = ConvexHull(np.array([q[-2:]*operator.base for q in solutions])).vertices
            return [solutions[i] for i in indices],max_gap
    raise RuntimeError('Support budget exhausted; no complete projection qualification.')


def blend(weights, mode_witnesses):
    if not isinstance(weights,list)or not weights or any(not isinstance(x,dict)or set(x)!= {'vertex','weight'}for x in weights):
        raise ValueError('Invalid convex weights.')
    if any(type(x['weight']) not in (float,int) or not math.isfinite(x['weight']) or x['weight'] < 0 for x in weights):
        raise ValueError('Invalid convex weight.')
    if abs(sum(x['weight'] for x in weights)-1)>1e-9:
        raise ValueError('Invalid convex mass.')
    if len({x['vertex']for x in weights})!=len(weights):
        raise ValueError('Duplicate weighted vertex.')
    if any(x['vertex'] not in mode_witnesses for x in weights):
        raise ValueError('Vertex does not belong to this operating mode.')
    example = next(iter(mode_witnesses.values()))
    result = {k:{identifier:0. for identifier in v} for k,v in example.items() if isinstance(v,dict)}
    result['demand_mw'] = [0.,0.]
    for weight in weights:
        witness = mode_witnesses[weight['vertex']]
        for field, values in result.items():
            if isinstance(values,dict):
                for key in values:
                    values[key] += weight['weight']*witness[field][key]
            else:
                for j in range(2): values[j] += weight['weight']*witness[field][j]
    return result


def accept_construction(data, offer, choice, witnesses, expected_target, allowed_modes):
    """Bind a submitted witness to the actual request, mode and issued vertices."""
    offer.check()
    expected = construct(offer, expected_target, allowed_modes)
    if expected['status'] != 'constructed-dc-research' or choice.get('status') != expected['status']:
        raise ValueError('No issued construction for this request.')
    if choice.get('mode') != expected['mode'] or choice.get('target_bus') != expected['target_bus'] or choice.get('helper_bus') != expected['helper_bus']:
        raise ValueError('Construction differs from the selected permitted alternative.')
    for name in ['target_mw','helper_mw']:
        value=choice.get(name)
        if type(value)not in(float,int)or not math.isfinite(value)or value<0 or abs(value-expected[name])>1e-7:
            raise ValueError('Construction demand differs from the request/issued minimum.')
    mode=next(m for m in offer['modes']if m['id']==choice['mode'])
    vertex_index={v['id']:v for v in mode['vertices']}
    scoped=witnesses[mode['id']]
    for weight in choice['weights']:
        if weight.get('vertex') not in vertex_index or weight['vertex'] not in scoped:
            raise ValueError('Unissued or cross-mode witness vertex.')
        witness=scoped[weight['vertex']]
        digest=hashlib.sha256(json.dumps(witness,sort_keys=True,separators=(',',':')).encode()).hexdigest()
        if digest!=vertex_index[weight['vertex']]['witness_sha256']:
            raise ValueError('Witness digest does not match the issued vertex.')
        direct_check(data,mode,witness)
    replay=blend(choice['weights'],scoped)
    if abs(replay['demand_mw'][0]-expected_target)>1e-7 or abs(replay['demand_mw'][1]-choice['helper_mw'])>1e-7:
        raise ValueError('Reconstructed dispatch does not deliver the requested demand.')
    checks=direct_check(data,mode,replay)
    if max(checks.values())>1e-5:
        raise ValueError('Physical dispatch check failed.')
    return checks


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source',type=Path,required=True)
    args = parser.parse_args()
    raw = args.source.read_bytes(); assert hashlib.sha256(raw).hexdigest() == SOURCE_SHA
    data = json.loads(raw); started = time.perf_counter(); cpu_started=time.process_time()
    offer = {'schema':'frontier/capacity-offer/v1','physics':'linear-dc-fixed-snapshot',
             'source_sha256':SOURCE_SHA,'source_revision':'2d770f48cb79cd8e5eae662a780edcb3ecec6c14',
             'source_datetime':data['target_datetime'],
             'scope':'Research snapshot only; unchanged source, loads, generation and branch limits; no AC, N-1, physical operating, secrecy or rights guarantee.',
             'modes':[]}
    witnesses = {}; operators = {}; support_receipts = []
    worst = {'max_balance_mw':0.,'max_ohm_mw':0.,'max_bound_violation':0.}
    for mode_id,target,removed in MODES:
        operator = Operator(data,target,removed); operators[mode_id] = operator
        solutions,gap = hull(operator)
        mode = {'id':mode_id,'target_bus':target,'helper_bus':'80','removed_branches':removed,'vertices':[]}
        witnesses[mode_id]={}
        for j,solution in enumerate(solutions):
            vertex_id = mode_id+':'+str(j)
            witness = operator.witness(solution)
            witness_hash = hashlib.sha256(json.dumps(witness,sort_keys=True,separators=(',',':')).encode()).hexdigest()
            mode['vertices'].append({'id':vertex_id,'demand_mw':witness['demand_mw'],'witness_sha256':witness_hash})
            witnesses[mode_id][vertex_id] = witness
            checks=direct_check(data,mode,witness)
            assert max(checks.values())<1e-5,checks
            worst={k:max(worst[k],checks[k]) for k in worst}
        offer['modes'].append(mode)
        support_receipts.append({'mode':mode_id,'vertices':len(solutions),'support_solves':operator.calls,
                                 'maximum_facet_support_gap_mw':gap})
    offer_path = ROOT/'offer.json'
    offer_path.write_text(json.dumps(offer,indent=2)+'\n')
    digest = hashlib.sha256(offer_path.read_bytes()).hexdigest()
    applicant = load_offer(offer_path,digest)
    use_cases=[]
    arms=[['original'],['original','switch-63'],['original','switch-63','relocate-20']]
    for target in [1000.,1150.,1250.]:
        for allowed in arms:
            choice=construct(applicant,target,allowed)
            baselines=[]
            for mid in allowed:
                baseline=operators[mid].solve(exact=[target,None],minimize_helper=True)
                baselines.append({'mode':mid,'feasible':bool(baseline.success),
                                  'minimum_helper_mw':float(baseline.x[-1]*data['baseMVA']) if baseline.success else None})
            if choice['status']=='constructed-dc-research':
                minimum=min(x['minimum_helper_mw']for x in baselines if x['feasible'])
                assert abs(choice['helper_mw']-minimum)<1e-6
                mode=next(m for m in applicant['modes']if m['id']==choice['mode'])
                checks=accept_construction(data,applicant,choice,witnesses,target,allowed)
                assert max(checks.values())<1e-5
                worst={k:max(worst[k],checks[k])for k in worst}
                choice['independent_dispatch_check']=checks
                choice['full_information_gap_mw']=abs(choice['helper_mw']-minimum)
            else:
                assert not any(x['feasible']for x in baselines)
            use_cases.append({'allowed_modes':allowed,'choice':choice,'full_information':baselines})
    rng=np.random.default_rng(20261129)
    challenges=[]
    for mode in applicant['modes']:
        mode_id=mode['id'];operator=operators[mode_id]
        points=np.array([v['demand_mw']for v in mode['vertices']])
        probes=list(points)
        for i,p in enumerate(points):
            q=points[(i+1)%len(points)]; midpoint=(p+q)/2
            normal=np.array([q[1]-p[1],p[0]-q[0]])/np.linalg.norm(q-p)
            probes += [midpoint,midpoint+normal*1e-3,midpoint-normal*1e-3]
        maxima=points.max(axis=0)
        probes.extend(rng.uniform([0,0],maxima*1.1,size=(200,2)))
        mismatch=[];feasible_count=0
        for p in probes:
            if min(p)<0: predicted=False;truth=False
            else:
                predicted=membership(applicant,mode_id,*map(float,p))
                truth=bool(operator.solve(exact=p).success)
            feasible_count+=int(truth)
            if predicted!=truth: mismatch.append({'demand_mw':list(p),'envelope':predicted,'full_model':truth})
        assert not mismatch,mismatch
        challenges.append({'mode':mode_id,'requests':len(probes),'feasible':feasible_count,'mismatches':mismatch})
    rejected=[]
    for label,call in [
        ('stale-digest',lambda:load_offer(offer_path,'0'*64)),
        ('unknown-mode',lambda:construct(applicant,1000,['unknown'])),
        ('nan',lambda:construct(applicant,float('nan'),['original'])),
        ('infinity',lambda:construct(applicant,float('inf'),['original'])),
        ('boolean-money-style-number',lambda:construct(applicant,True,['original'])),
        ('negative-demand',lambda:construct(applicant,-1,['original'])),
        ('negative-zero-demand',lambda:construct(applicant,-0.,['original'])),
        ('string-demand',lambda:construct(applicant,'1000',['original'])),
        ('string-modes',lambda:construct(applicant,1000,'original')),
        ('mixed-topology-witness',lambda:blend([{'vertex':applicant['modes'][1]['vertices'][0]['id'],'weight':1.}],witnesses['original'])),
        ('negative-convex-weight',lambda:blend([{'vertex':applicant['modes'][0]['vertices'][0]['id'],'weight':-1.}],witnesses['original']))]:
        try: call()
        except ValueError:rejected.append(label)
        else:raise AssertionError('Accepted '+label)
    extrapolation=construct(applicant,2000.,list(operators))
    assert extrapolation['status']=='no-offered-construction'
    tamper_path=ROOT/'altered-offer.tmp.json';changed=copy.deepcopy(applicant)
    changed['modes'][0]['vertices'][0]['demand_mw'][0]+=1000
    tamper_path.write_text(json.dumps(changed))
    try:load_offer(tamper_path,digest)
    except ValueError:rejected.append('tampered-vertex')
    else:raise AssertionError('Tampering accepted')
    tamper_path.unlink()
    legitimate=construct(applicant,1000.,['original','switch-63'])
    zero_substitution=copy.deepcopy(legitimate)
    zero_substitution['weights']=[{'vertex':'switch-63:0','weight':1.}]
    try:accept_construction(data,applicant,zero_substitution,witnesses,1000.,['original','switch-63'])
    except ValueError:rejected.append('zero-demand-witness-substitution')
    else:raise AssertionError('Request/output binding bypassed.')
    for field in ['generation_mw','angles_rad','branch_mw']:
        example=copy.deepcopy(next(iter(witnesses['original'].values())))
        example[field][list(example[field])[3]]=float('nan')
        try:direct_check(data,applicant['modes'][0],example)
        except ValueError:rejected.append('nonfinite-'+field)
        else:raise AssertionError('Nonfinite physical value accepted.')
    receipt={'schema':'frontier/capacity-offer-replay/v1','source_sha256':SOURCE_SHA,
             'offer_sha256':digest,'offer_bytes':offer_path.stat().st_size,
             'full_model_source_bytes':len(raw),'source_buses':len(data['bus']),
             'source_active_branches':sum(b['br_status']for b in data['branch'].values()),
             'support':support_receipts,'use_cases':use_cases,'challenge_set':challenges,
             'malformed_rejections':rejected,'extrapolation':extrapolation,
             'independent_vertex_and_constructed_dispatch_worst':worst,
             'elapsed_seconds':time.perf_counter()-started,'cpu_seconds':time.process_time()-cpu_started,
             'verdict':'PASS for this source-bound linear DC envelope; no physical, AC interpolation, formal confidentiality, autonomous discovery or commercial qualification.'}
    (ROOT/'operator-witnesses.json').write_text(json.dumps(witnesses,separators=(',',':'))+'\n')
    (ROOT/'RESULT.json').write_text(json.dumps(receipt,indent=2)+'\n')
    print(json.dumps({k:v for k,v in receipt.items()if k not in ['use_cases']},indent=2))
    for example in use_cases: print(json.dumps(example['choice']))


if __name__=='__main__':main()
