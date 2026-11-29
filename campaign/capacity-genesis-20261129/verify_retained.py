"""Source-binding replay for the compact browser evidence.

Reads the pinned raw model and reconstructs both independent formulations.
This catches a converter that silently changes source capabilities or limits,
even when the converted model and its own witnesses agree with each other.
"""
import hashlib
import json
from pathlib import Path
import numpy as np
from independent import review_dc, review_ac

HERE=Path(__file__).resolve().parent
data=json.loads((HERE/'.cache'/'browser-data.json').read_text())
source=review_dc.d
assert data['source']['sha256']==review_dc.SOURCE_SHA256
assert data['base_mva']==source['baseMVA']
assert data['source']['license_text']==(HERE/'DATASET-LICENSE.txt').read_text()
assert hashlib.sha256(data['source']['license_text'].encode()).hexdigest()=='13b0fc4e2bf771907f8d65a841e13963799e09a2656945ba7cdb92ce8bef55d7'

for native,out in zip(review_dc.buses,data['model']['buses'],strict=True):
    assert str(native['index'])==out['id']
    assert native['vmin']==out['vmin'] and native['vmax']==out['vmax']
    assert (native['bus_type']==3)==out['reference']
for native,out in zip(review_dc.gens,data['model']['generators'],strict=True):
    assert str(native['index'])==out['id'] and str(native['gen_bus'])==out['bus']
    for key in ['pmin','pmax','qmin','qmax']:assert native[key]==out[key],(out['id'],key)
keys={'br_r':'resistance','br_x':'reactance','g_fr':'g_fr','g_to':'g_to','b_fr':'b_fr','b_to':'b_to','tap':'tap','shift':'shift','rate_a':'rate','angmin':'angle_min','angmax':'angle_max'}
for native,out in zip(review_dc.branches,data['model']['branches'],strict=True):
    assert str(native['index'])==out['id'] and str(native['f_bus'])==out['from'] and str(native['t_bus'])==out['to']
    for left,right in keys.items():assert native[left]==out[right],(out['id'],left)
np.testing.assert_array_equal(data['model']['load_pu'],review_dc.loads)
reactive=np.zeros(review_dc.nb)
for native in source['load'].values():
    if native['status']:reactive[review_dc.ix[native['load_bus']]]+=native['qd']
np.testing.assert_array_equal(data['model']['load_q_pu'],reactive)
native_shunts=[(k,v)for k,v in sorted(source['shunt'].items(),key=lambda kv:int(kv[0]))if v['status']]
for (key,native),out in zip(native_shunts,data['model']['shunts'],strict=True):
    assert key==out['id'] and str(native['shunt_bus'])==out['bus']
    assert native['gs']==out['conductance'] and native['bs']==out['susceptance']

checks=[]
for name,cert in data['certificates'].items():
    c,E,b,U,h,bounds=review_dc.construct(cert['target_bus'],cert['helper_bus'])
    x=np.array(cert['x']);dual=cert['dual'];eq=np.array(dual['equality']);ineq=np.array(dual['inequality']);lo=np.array(dual['lower']);hi=np.array(dual['upper'])
    assert np.max(abs(E@x-b))<1e-7
    assert np.max(U@x-h)<1e-7
    for v,(lower,upper) in zip(x,bounds,strict=True):
        if lower is not None:assert v>=lower-1e-7
        if upper is not None:assert v<=upper+1e-7
    assert np.max(abs(c-E.T@eq-U.T@ineq-lo-hi))<1e-7
    assert max(ineq.max(),hi.max(),-lo.min())<1e-7
    for (lower,upper),low,high in zip(bounds,lo,hi,strict=True):
        if lower is None:assert abs(low)<1e-7
        if upper is None:assert abs(high)<1e-7
    value=eq@b+ineq@h+sum(low*(lower or 0)+high*(upper or 0)for (lower,upper),low,high in zip(bounds,lo,hi,strict=True))
    assert abs(c@x-value)*data['base_mva']<1e-5
    fresh=review_dc.run(cert['target_bus'],cert['helper_bus'])
    assert abs(fresh['target_mw']-cert['target_mw'])<1e-6
    checks.append({'certificate':name,'target_mw':cert['target_mw'],'helper_mw':cert['helper_mw'],'source_primal_dual_gap_mw':float(abs(c@x-value)*data['base_mva'])})

ac=[]
manifest=json.loads((HERE/'witnesses'/'manifest.json').read_text())
for name,witness in data['ac']['cases'].items():
    file=witness['source_file'];raw=(HERE/'witnesses'/file).read_bytes()
    assert hashlib.sha256(raw).hexdigest()==witness['source_sha256']==manifest[file]['sha256']
    stored=json.loads(raw);sol=stored['solution']
    assert witness['vm']==[sol['bus'][k]['vm']for k in review_dc.bus_ids]
    assert witness['va']==[sol['bus'][k]['va']for k in review_dc.bus_ids]
    assert witness['pg']==[sol['gen'][k]['pg']for k in review_dc.gen_ids]
    assert witness['qg']==[sol['gen'][k]['qg']for k in review_dc.gen_ids]
    for extra in witness['extras']:
        native=stored['extras'][extra['bus']]
        assert extra['p_mw']==native['p_mw'] and extra['q_mvar']==native['q_mvar']
    ac.append(review_ac.review(file))

result={'schema':'frontier/source-bound-replay/v1','source_sha256':review_dc.SOURCE_SHA256,'native_source_binding':'PASS','license_binding':'PASS','dc':checks,'ac':ac,'browser_model_sha256':data['model_sha256'],'scope':'Source-matched independent DC reconstruction and AC witness verification; no commercial or physical qualification.'}
(HERE/'SOURCE-BOUND-REPLAY.json').write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'source_binding':'PASS','license_binding':'PASS','dc_certificates':len(checks),'ac_witnesses':len(ac),'max_ac_balance_error_pu':max(x['power_balance_error_pu']for x in ac)},indent=2))
