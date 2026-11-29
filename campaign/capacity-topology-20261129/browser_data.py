"""Build a source-derived, separately identified branch63-open browser model.

The existing CapacityGenesis checker can verify this object's single/single_pf095
witnesses without any change to its equations or tolerances. Original-topology
witnesses must never be evaluated against this model or vice versa.
"""
import argparse
import hashlib
import json
from pathlib import Path
import numpy as np
from scipy.optimize import linprog
from grid import Grid, HERE, GENESIS, INPUTS, REVISION


def build():
    g = Grid('16h', (63,))
    original = Grid('16h')
    d = g.d
    ids, bids, gids = g.ids, [str(b['index']) for b in g.br], g.gids
    nb, ne, ng = g.n, len(g.br), g.m
    # Explicit flow formulation, ordered for the unchanged browser verifier.
    z = ne + nb + ng
    E, U = np.zeros((ne+nb,z+1)), np.zeros((2*ne,z+1))
    rhs, lim = np.r_[np.zeros(ne), -g.P], np.zeros(2*ne)
    bounds = []
    for i,b in enumerate(g.br):
        f,t = g.ix[b['f_bus']],g.ix[b['t_bus']]
        beta = 1 / (b['br_x'] * b['tap'])
        E[i,i] = 1; E[i,ne+f] = -beta; E[i,ne+t] = beta
        rhs[i] = -beta*b['shift']
        E[ne+f,i] = 1; E[ne+t,i] = -1
        U[2*i,ne+f] = 1; U[2*i,ne+t] = -1; lim[2*i] = b['angmax']
        U[2*i+1,ne+f] = -1; U[2*i+1,ne+t] = 1; lim[2*i+1] = -b['angmin']
        bounds.append((-b['rate_a'],b['rate_a']))
    bounds += [(0,0) if b['bus_type']==3 else (None,None) for b in g.buses]
    for i,v in enumerate(g.gens):
        E[ne+g.ix[v['gen_bus']],ne+nb+i] = -1
        bounds.append((v['pmin'],v['pmax']))
    E[ne+g.ix[82],z] = 1; bounds.append((0,None))
    objective = np.zeros(z+1); objective[z] = -1
    r = linprog(objective,A_eq=E,b_eq=rhs,A_ub=U,b_ub=lim,bounds=bounds,method='highs')
    if not r.success: raise RuntimeError(r.message)
    cert = {'target_bus':'82','helper_bus':None,'target_mw':float(r.x[z]*g.base),'helper_mw':0,
            'x':r.x.tolist(),'dual':{'equality':r.eqlin.marginals.tolist(),'inequality':r.ineqlin.marginals.tolist(),
                                   'lower':r.lower.marginals.tolist(),'upper':r.upper.marginals.tolist()}}
    model = {
        'buses':[{'id':k,'name':b.get('name',k),'latitude':b['lat'],'longitude':b['lon'],'reference':b['bus_type']==3,
                  'base_kv':b['base_kv'],'vmin':b['vmin'],'vmax':b['vmax']} for k,b in zip(ids,g.buses)],
        'generators':[{'id':k,'bus':str(v['gen_bus']),'pmin':v['pmin'],'pmax':v['pmax'],'qmin':v['qmin'],'qmax':v['qmax'],
                       'name':v.get('name','Unnamed source generator'),'eia_injected':bool(v.get('eia_injected',False))}for k,v in zip(gids,g.gens)],
        'branches':[{'id':k,'from':str(v['f_bus']),'to':str(v['t_bus']),'reactance':v['br_x'],'resistance':v['br_r'],
                     'g_fr':v['g_fr'],'g_to':v['g_to'],'b_fr':v['b_fr'],'b_to':v['b_to'],'tap':v['tap'],'shift':v['shift'],
                     'rate':v['rate_a'],'angle_min':v['angmin'],'angle_max':v['angmax']}for k,v in zip(bids,g.br)],
        'load_pu':g.P.tolist(),'load_q_pu':g.Q.tolist(),
        'shunts':[{'id':k,'bus':str(v['shunt_bus']),'conductance':v['gs'],'susceptance':v['bs']}for k,v in sorted(d['shunt'].items(),key=lambda kv:int(kv[0]))if v['status']],
    }
    manifest = json.loads((HERE/'witnesses/manifest.json').read_text())
    ac_cases = {}
    for key,name in [('single','switch63-unity.json'),('single_pf095','switch63-pf095.json')]:
        raw = (HERE/'witnesses'/name).read_bytes()
        if hashlib.sha256(raw).hexdigest()!=manifest[name]['sha256']:raise ValueError('Witness identity mismatch')
        a = json.loads(raw);s=a['solution']
        if not a['success'] or a['removed_branches'] != [63] or a['helper'] is not None:raise ValueError('Wrong witness scope')
        ac_cases[key] = {'source_file':name,'source_sha256':hashlib.sha256(raw).hexdigest(),'power_factor':a['power_factor'],
                         'target_bus':'82','helper_bus':None,'target_mw':a['extras']['82']['p_mw'],'helper_mw':0,
                         'vm':[s['bus'][k]['vm']for k in ids],'va':[s['bus'][k]['va']for k in ids],
                         'pg':[s['gen'][k]['pg']for k in gids],'qg':[s['gen'][k]['qg']for k in gids],
                         'extras':[{'bus':k,**v}for k,v in a['extras'].items()],'initialization':a['initial']}
    branch = original.d['branch']['63']
    data = {'schema':'frontier/capacity-genesis/v1','source':{
        'dataset':'microsoft/GridSFM_US_power_grid','revision':REVISION,'path':'16h/maryland_model.json',
        'sha256':INPUTS['16h/maryland_model.json'],'model_datetime':d['target_datetime'],'license':'MIT',
        'license_text':(GENESIS/'DATASET-LICENSE.txt').read_text(),
        'url':f'https://huggingface.co/datasets/microsoft/GridSFM_US_power_grid/blob/{REVISION}/16h/maryland_model.json',
        'scope':'Approximate research network with inferred topology/parameters. Model below disables only branch63; no real switching authority or connection capacity.'},
        'base_mva':g.base,'target_bus':'82','helper_bus':'80','model':model,'certificates':{'single':cert},
        'intervention':{'kind':'modeled-branch-disconnection','removed_branch_ids':['63'],'from_bus':'80','to_bus':'82',
                        'original_circuit_key':branch['circuit_key'],'length_km':branch['length_km'],'base_kv':original.d['bus']['80']['base_kv'],
                        'all_other_source_fields_unchanged':True,'switchability_confirmed':False},
        'ac':{'cases':ac_cases,'tolerance_pu':1e-6,'scope':'FullAC feasible witnesses. No global optimum, switching safety or real grid qualification.'},
        'scope':{'model':'Same existing demand and generators; surviving original limits. Source branch63 alone is disabled.',
                 'capture':'Reusable topology opportunity constructor and numerical witnesses. No physical capacity rights.',
                 'proof':'DC primal/dual certificate and separately checked AC operating points; finite precision.'}}
    data['model_sha256']=hashlib.sha256(json.dumps(model,sort_keys=True,separators=(',',':')).encode()).hexdigest()
    return data


def build_patch(data):
    """Compact delta for the already shipped, trusted source-derived model."""
    g = Grid('16h')
    v = g.d['branch']['63']
    removed = {'id':'63','from':str(v['f_bus']),'to':str(v['t_bus']),'reactance':v['br_x'],'resistance':v['br_r'],
               'g_fr':v['g_fr'],'g_to':v['g_to'],'b_fr':v['b_fr'],'b_to':v['b_to'],'tap':v['tap'],'shift':v['shift'],
               'rate':v['rate_a'],'angle_min':v['angmin'],'angle_max':v['angmax']}
    parent = {**data['model'], 'branches':sorted(data['model']['branches']+[removed],key=lambda b:int(b['id']))}
    parent_sha = hashlib.sha256(json.dumps(parent,sort_keys=True,separators=(',',':')).encode()).hexdigest()
    if parent_sha != '605d6b40e04f32264327c81b3b10390457e55bbea028707893303f0519475330':
        raise ValueError('Original source-derived browser model changed; requalify the adapter')
    return {'schema':'frontier/capacity-topology-patch/v1','parent_schema':data['schema'],
            'parent_source_sha256':data['source']['sha256'],'parent_model_sha256':parent_sha,
            'model_sha256':data['model_sha256'],'intervention':data['intervention'],'removed_branch':removed,
            'certificates':data['certificates'],'ac':data['ac'],'scope':data['scope']}


if __name__ == '__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,default=HERE/'.cache/capacity-topology-data.js')
    p.add_argument('--patch',action='store_true',help='Emit the compact, exact-parent-bound model patch')
    args=p.parse_args()
    data=build()
    if args.patch:data=build_patch(data)
    text=json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False)
    name='CAPACITY_TOPOLOGY_PATCH' if args.patch else 'CAPACITY_TOPOLOGY_DATA'
    script='// SPDX-License-Identifier: MIT\n// Derived source facts: Microsoft GridSFM. Disclosed modeled intervention: branch63 disabled.\n(function(root){\n\"use strict\";\nconst data='+text+';\nfunction freeze(v){if(v&&typeof v===\"object\"&&!Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}\nfreeze(data);\nif(typeof module===\"object\"&&module.exports)module.exports=data;else root.'+name+'=data;\n})(globalThis);\n'
    args.output.parent.mkdir(parents=True,exist_ok=True);args.output.write_text(script)
    if args.output.stat().st_size>=500000:raise ValueError('Unexpectedly large browser evidence')
    print(json.dumps({'output':str(args.output),'bytes':args.output.stat().st_size,'model_sha256':data['model_sha256'],'target_mw':data['certificates']['single']['target_mw']}))
