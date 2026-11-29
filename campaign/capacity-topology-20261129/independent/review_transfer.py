"""Independent DC replay of the frozen branch63 choice in the separate04h input."""
import argparse,json
from pathlib import Path
from review_switch import Audit

EXPECTED='378bb05267d9b8e9bdd5bda4e8f4e96c5ae8ce60033b83fc4e2e0d6c26b6d7ed'
p=argparse.ArgumentParser();p.add_argument('--input',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
g=Audit(a.input,expected_sha=EXPECTED)
b=g.d['branch']['63']
assert (b['f_bus'],b['t_bus'],b['circuit_key'])==(80,82,'94723_53055356_115.0_0')
comparisons={name:g.solve(**kw,witness=False)for name,kw in {
 'baseline':{},'helper':{'helper':80},'switch':{'removed':(63,)},
 'baseline_zero_extra':{'zero':True},'switch_zero_extra':{'removed':(63,),'zero':True}}.items()}
out={'schema':'frontier/independent-frozen-topology-transfer/v1','source_sha256':EXPECTED,'source_datetime':g.d['target_datetime'],
     'frozen_target_bus':82,'frozen_removed_branches':[63],'comparisons':comparisons,
     'scope':'Same preselected intervention, separate modeled hour. Not a new geography, annual study or physical validation.'}
a.out.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
