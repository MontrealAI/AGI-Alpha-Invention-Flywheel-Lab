"""Replay compact witnesses independently from hash-verified native source facts."""
import hashlib
import importlib.util
import json
from pathlib import Path
from grid import HERE, INPUTS

spec=importlib.util.spec_from_file_location('independent_topology_ac',HERE/'independent/review_ac_switch.py')
review=importlib.util.module_from_spec(spec);spec.loader.exec_module(review)
manifest=json.loads((HERE/'witnesses/manifest.json').read_text())
checks=[]
for name,entry in manifest.items():
    path=HERE/'witnesses'/name;raw=path.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=entry['sha256']:
        raise ValueError('Retained witness bytes changed: '+name)
    witness=json.loads(raw)
    if witness['removed_branches']!=entry['removed_branches']:
        raise ValueError('Witness topology differs from manifest')
    hour='04h'if name.startswith('04h-')else'16h'
    source=HERE/'.cache'/f'{hour}-maryland_model.json'
    if hashlib.sha256(source.read_bytes()).hexdigest()!=INPUTS[f'{hour}/maryland_model.json']:
        raise ValueError('Native source hash mismatch')
    checks.append(review.audit(source,path))
result={'schema':'frontier/independent-ac-topology-review/v1','tolerance_pu':1e-6,'checks':checks,
        'scope':'Independent native-source full-admittance replay. Numerical AC feasible points; no global optimum, security or physical approval.'}
output=HERE/'.cache/AC-REPLAY.json';output.write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({'output':str(output),'checked_witnesses':len(checks),'max_nodal_balance_pu':max(r['checks']['nodal_balance_pu']for r in checks),'all_passed':True}))
