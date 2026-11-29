"""Independent AC reconstruction from raw source and witness states, no producer imports."""
import argparse, hashlib, json, math
from pathlib import Path
import numpy as np
EXPECTED={'d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410','378bb05267d9b8e9bdd5bda4e8f4e96c5ae8ce60033b83fc4e2e0d6c26b6d7ed'}

def audit(source,witness):
    raw=source.read_bytes();source_hash=hashlib.sha256(raw).hexdigest();assert source_hash in EXPECTED
    d=json.loads(raw);a=json.loads(witness.read_bytes());s=a['solution'];removed=a.get('removed_branches',[])
    assert removed in ([],[63]);assert str(a['target'])=='82';assert a['helper'] in (None,80,'80')
    ids=sorted(d['bus'],key=int);ix={int(k):i for i,k in enumerate(ids)};n=len(ids)
    assert set(s['bus'])==set(ids)
    assert set(s['gen'])=={k for k,g in d['gen'].items()if g['gen_status']}
    for b in s['bus'].values():
        assert all(type(b[k])in(int,float)and math.isfinite(b[k])for k in ['vm','va'])
    for g in s['gen'].values():
        assert all(type(g[k])in(int,float)and math.isfinite(g[k])for k in ['pg','qg'])
    assert type(a['power_factor'])in(int,float)and math.isfinite(a['power_factor'])and 0<a['power_factor']<=1
    Y=np.zeros((n,n),complex);branch_terms=[]
    for k,b in d['branch'].items():
        if not b['br_status'] or b['index']in removed:continue
        f,t=ix[b['f_bus']],ix[b['t_bus']]
        y=1/complex(b['br_r'],b['br_x']);tap=b['tap']*np.exp(1j*b['shift'])
        coeff=((y+complex(b['g_fr'],b['b_fr']))/(tap*np.conj(tap)),-y/np.conj(tap),-y/tap,y+complex(b['g_to'],b['b_to']))
        ff,ft,tf,tt=coeff
        Y[f,f]+=ff;Y[f,t]+=ft;Y[t,f]+=tf;Y[t,t]+=tt
        branch_terms.append((k,b,f,t,coeff))
    for sh in d['shunt'].values():
        if sh['status']:Y[ix[sh['shunt_bus']],ix[sh['shunt_bus']]]+=complex(sh['gs'],sh['bs'])
    demand=np.zeros(n,complex)
    for l in d['load'].values():
        if l['status']:demand[ix[l['load_bus']]]+=complex(l['pd'],l['qd'])
    expected_extra_keys={'82'}|({'80'}if a['helper']is not None else set())
    assert set(a['extras'])==expected_extra_keys
    for bus,x in a['extras'].items():
        assert all(type(x[k])in(int,float)and math.isfinite(x[k])for k in ['p_mw','q_mvar'])
        assert x['p_mw']>=0 and abs(x['q_mvar']-x['p_mw']*math.tan(math.acos(a['power_factor'])))<1e-6
        demand[ix[int(bus)]]+=complex(x['p_mw'],x['q_mvar'])/d['baseMVA']
    v=np.array([s['bus'][k]['vm']*np.exp(1j*s['bus'][k]['va'])for k in ids]);gen=np.zeros(n,complex);errors={}
    gb=[];vb=[];ab=[];tb=[];loss=[]
    for k,g in d['gen'].items():
        if not g['gen_status']:continue
        p,q=s['gen'][k]['pg'],s['gen'][k]['qg'];gen[ix[g['gen_bus']]]+=complex(p,q)
        gb.extend([g['pmin']-p,p-g['pmax'],g['qmin']-q,q-g['qmax']])
    for k in ids:vb.extend([d['bus'][k]['vmin']-s['bus'][k]['vm'],s['bus'][k]['vm']-d['bus'][k]['vmax']])
    for k,b,f,t,(ff,ft,tf,tt) in branch_terms:
        sf=v[f]*np.conj(ff*v[f]+ft*v[t]);st=v[t]*np.conj(tf*v[f]+tt*v[t]);loss.append((sf+st).real)
        tb.extend([abs(sf)-b['rate_a'],abs(st)-b['rate_a']]);angle=s['bus'][ids[f]]['va']-s['bus'][ids[t]]['va'];ab.extend([b['angmin']-angle,angle-b['angmax']])
    errors={'nodal_balance_pu':float(np.max(np.abs(gen-demand-v*np.conj(Y@v)))),'voltage_pu':max(0,max(vb)),
            'generator_pu':max(0,max(gb)),'thermal_pu':max(0,max(tb)),'angle_rad':max(0,max(ab)),
            'negative_active_loss_pu':max(0,-min(loss))}
    assert all(math.isfinite(float(x))and x<1e-6 for x in errors.values()),errors
    return {'file':witness.name,'witness_sha256':hashlib.sha256(witness.read_bytes()).hexdigest(),'source_sha256':source_hash,
            'removed_branches':removed,'power_factor':a['power_factor'],'target_mw':a['extras']['82']['p_mw'],
            'helper_mw':a['extras'].get('80',{}).get('p_mw',0),'checks':errors,'active_losses_mw':float(sum(loss)*d['baseMVA']),
            'baseline_loads_preserved':True,'native_generator_voltage_thermal_angle_shunt_constraints':True,
            'verdict':'AC_FEASIBLE_NUMERICAL_WITNESS','global_optimum':False,'physical_qualification':False}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('files',nargs='+',type=Path);a=p.parse_args()
    out={'schema':'frontier/independent-ac-topology-review/v1','tolerance_pu':1e-6,'checks':[audit(a.source,f)for f in a.files]}
    a.out.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
