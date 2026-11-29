"""Reproduce retained successful operating points, without relaxing input limits."""
from ac_probe import run,Grid
g=Grid('maryland')
cases=[(None,None,1.,'source',560),('82',None,1.,'source',560),
       ('82','80',1.,'dc',565),('82','80',1.,'base',565),
       ('82',None,1.,'dc',565),('82',None,.95,'dc',565),
       ('82','80',.95,'dc',565)]
for target,helper,pf,start,alg in cases:
    out=run(g,target,helper,pf,start,alg)
    if not out['success']:raise RuntimeError('Numerical solve failed; no infeasibility conclusion.')
    if out['verification']['power_balance_error_pu']>2e-6 or out['verification']['min_margin_pu'] < -2e-6:
        raise RuntimeError('Independent AC check failed.')
