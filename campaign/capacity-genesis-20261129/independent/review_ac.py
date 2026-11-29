"""Independent full-Ybus check; imports no discovery or solver modules."""
import json, hashlib
from pathlib import Path
import numpy as np

HERE=Path(__file__).resolve().parent
SOURCES=HERE.parent/'witnesses'
MODEL=HERE.parent/'.cache'/'16h-maryland_model.json'
if hashlib.sha256(MODEL.read_bytes()).hexdigest()!='d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410':
    raise ValueError('Pinned Maryland source hash mismatch; run fetch_sources.py.')
d=json.loads(MODEL.read_text())
assert not d['dcline']
ids=sorted(d['bus'],key=int);ix={int(v):i for i,v in enumerate(ids)};n=len(ids)
Y=np.zeros((n,n),complex);branches=[]
for key,b in sorted(d['branch'].items(),key=lambda kv:int(kv[0])):
    if not b['br_status']:continue
    f,t=ix[b['f_bus']],ix[b['t_bus']]
    y=1/complex(b['br_r'],b['br_x']);tap=b['tap']*np.exp(1j*b['shift'])
    ff=(y+complex(b['g_fr'],b['b_fr']))/abs(tap)**2
    ft=-y/np.conj(tap);tf=-y/tap;tt=y+complex(b['g_to'],b['b_to'])
    Y[f,f]+=ff;Y[f,t]+=ft;Y[t,f]+=tf;Y[t,t]+=tt
    branches.append((key,b,f,t,ff,ft,tf,tt))
for sh in d['shunt'].values():
    if sh['status']:Y[ix[sh['shunt_bus']],ix[sh['shunt_bus']]]+=complex(sh['gs'],sh['bs'])
load=np.zeros(n,complex)
for l in d['load'].values():
    if l['status']:load[ix[l['load_bus']]]+=complex(l['pd'],l['qd'])

def review(file):
    raw=(SOURCES/file).read_bytes();a=json.loads(raw);s=a['solution']
    v=np.array([s['bus'][k]['vm']*np.exp(1j*s['bus'][k]['va'])for k in ids])
    generated=np.zeros(n,complex);gx=[]
    for key,g in d['gen'].items():
        if not g['gen_status']:continue
        q=s['gen'][key];pwr=complex(q['pg'],q['qg']);generated[ix[g['gen_bus']]]+=pwr
        gx.extend([g['pmin']-q['pg'],q['pg']-g['pmax'],g['qmin']-q['qg'],q['qg']-g['qmax']])
    extra=np.zeros(n,complex)
    for key,x in a['extras'].items():extra[ix[int(key)]]+=complex(x['p_mw'],x['q_mvar'])/d['baseMVA']
    residual=generated-load-extra-v*np.conj(Y@v)
    thermal=[];flowerror=[];angles=[];loss=[]
    for key,b,f,t,ff,ft,tf,tt in branches:
        sf=v[f]*np.conj(ff*v[f]+ft*v[t]);st=v[t]*np.conj(tf*v[f]+tt*v[t])
        thermal.extend([abs(sf)-b['rate_a'],abs(st)-b['rate_a']])
        loss.append(sf.real+st.real)
        phase=s['bus'][str(b['f_bus'])]['va']-s['bus'][str(b['t_bus'])]['va']
        angles.extend([b['angmin']-phase,phase-b['angmax']])
        old=s['branch'][key]
        flowerror.extend([abs(sf-complex(old['pf'],old['qf'])),abs(st-complex(old['pt'],old['qt']))])
    voltage=[]
    for k,voltage_complex in zip(ids,v):
        b=d['bus'][k];voltage.extend([b['vmin']-abs(voltage_complex),abs(voltage_complex)-b['vmax']])
    report={'file':file,'sha256':hashlib.sha256(raw).hexdigest(),'power_balance_error_pu':float(abs(residual).max()),
      'thermal_excess_pu':float(max([0]+thermal)),'angle_excess_rad':float(max([0]+angles)),
      'voltage_excess_pu':float(max([0]+voltage)),'generation_excess_pu':float(max([0]+gx)),
      'flow_reconstruction_error_pu':float(max(flowerror)),
      'negative_branch_loss_pu':float(max(0,-min(loss))),'total_active_losses_mw':float(sum(loss)*d['baseMVA']),
      'target_mw':a['extras']['82']['p_mw'],'helper_mw':a['extras'].get('80',{}).get('p_mw',0)}
    assert max(report[k]for k in ['power_balance_error_pu','thermal_excess_pu','angle_excess_rad','voltage_excess_pu','generation_excess_pu','negative_branch_loss_pu'])<1e-6,report
    return report

files=['maryland-ac-82-none-pf1.0-dc.json','maryland-ac-82-80-pf1.0-dc.json','maryland-ac-82-none-pf0.95-dc.json','maryland-ac-82-80-pf0.95-dc.json']
if __name__=='__main__':
    out={'schema':'frontier/independent-ac-review/v1','source_sha256':hashlib.sha256(MODEL.read_bytes()).hexdigest(),'checks':[review(f)for f in files],
      'tolerance_pu':1e-6,'scope':'Independently reconstructed full admittance-matrix nodal balances and native bounds. Feasible numerical witnesses, not globally optimal AC solutions or operational grid approval.'}
    (HERE/'INDEPENDENT-AC-REVIEW.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
