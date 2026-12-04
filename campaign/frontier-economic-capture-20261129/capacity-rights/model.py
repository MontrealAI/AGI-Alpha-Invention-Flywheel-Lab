"""Source-anchored capacity-rights economic scenario. No GPU execution or realized savings.
PARK (Nov 25 2026), Tables 4 and 5 and section 6.2; GPU tariffs as cited in README.
"""
from fractions import Fraction as F
import math, json
from pathlib import Path
DATA={
 'SWE': {'base':(5296,7169), 'park16':(6575,9050), 'park128':(50789,64730), 'baseline':'SGLang routing (port)'},
 'TB': {'base':(6135,1569), 'park16':(8590,2204), 'park128':(67363,15750), 'baseline':'Shortest queue'},
}
# Second coordinate is completed turns/minute x 10, exact to reported precision.
def ceil_fraction(x): return -(-x.numerator//x.denominator)
def blocks(demand,capacity): return max(ceil_fraction(d/c) for d,c in zip(demand,capacity))
def compare(regime,n,load=F(1),gain_adoption=F(0)):
    if regime not in DATA or not isinstance(n,int) or n<0 or not 0<=load<=1 or gain_adoption<0: raise ValueError('bad inputs')
    x=DATA[regime]; demand=tuple(F(n)*load*k for k in x['base'])
    alt=tuple(F(k)*(1+gain_adoption) for k in x['base'])
    candidate=tuple(map(F,x['park16']))
    base=blocks(demand,alt); park=blocks(demand,candidate)
    best=min(base,park)
    isolated_baseline=n*blocks(tuple(load*k for k in x['base']),alt)
    return {'baseline_pooled_blocks':base,'park_pooled_blocks':park,'selected_blocks':best,'incremental_blocks_released':base-best,'isolated_baseline_blocks':isolated_baseline,'ordinary_pooling_blocks_released':isolated_baseline-base,'hypothetical_gpu_release':16*(base-best)}
def measured_equivalent(regime):
    x=DATA[regime]
    ratios=[F(a,b) for a,b in zip(x['park128'],x['base'])]
    return {'tokens_ratio':float(ratios[0]),'turns_ratio':float(ratios[1]),'baseline_groups_equivalent_floor':math.floor(min(ratios)), 'baseline_groups_for_same_hardware':8}
def money(gpus,rate,hours=8760,realization=F(1),share=F(1,5)):
    if gpus<0 or rate<0 or hours<0 or not 0<=realization<=1 or not 0<=share<=1: raise ValueError('bad economic inputs')
    gross=gpus*F(rate)*hours*realization
    return {'gross_scenario':float(gross),'illustrative_operator_share':float(gross*share),'beneficiary_share_before_other_costs':float(gross*(1-share))}
def run():
    first={k:next(n for n in range(1,100) if compare(k,n)['incremental_blocks_released']>0) for k in DATA}
    cohort={k:compare(k,8) for k in DATA}
    measured={k:measured_equivalent(k) for k in DATA}
    total=sum(x['hypothetical_gpu_release'] for x in cohort.values())
    tests=0
    for k in DATA:
        for n in range(1,101):
            for load in (F(1,4),F(1,2),F(3,4),F(1)):
                for gain in (F(0),F(1,10),F(1,4),F(2,5),F(1,2)):
                    r=compare(k,n,load,gain); x=DATA[k]; demand=[n*load*b for b in x['base']]
                    for count,cap in ((r['baseline_pooled_blocks'],[F(b)*(1+gain) for b in x['base']]),(r['park_pooled_blocks'],x['park16'])):
                        assert all(count*c>=d for c,d in zip(cap,demand))
                        assert count==0 or any((count-1)*c<d for c,d in zip(cap,demand))
                        tests+=1
                    assert r['incremental_blocks_released']>=0
                    assert r['selected_blocks']<=r['baseline_pooled_blocks']
    assert first=={'SWE':6,'TB':4}; assert total==48
    assert measured['SWE']['baseline_groups_equivalent_floor']==9 and measured['TB']['baseline_groups_equivalent_floor']==10
    assert all(compare(k,1)['incremental_blocks_released']==0 for k in DATA)
    assert all(compare(k,8,gain_adoption=F(1,2))['incremental_blocks_released']==0 for k in DATA)
    result={'schema':'frontier/capacity-rights-research-v1','date':'2026-11-29','data':DATA,'first_full_16_gpu_block_threshold':first,'eight_group_scenarios':cohort,'measured_128_gpu_throughput_comparison':measured,'combined_scenario_gpu_release':total,'published_rate_scenarios_usd':{'digitalocean_on_demand':money(total,F('4.47')),'digitalocean_reserved':money(total,F('3.40')),'nebius_on_demand':money(total,F('5.40'))},'minimal_integer_cover_checks':tests,'scope':'Source-reported throughput, derived arithmetic and conditional pooled capacity scenarios. No workload pooling or smaller deployment was actually tested. No profit, rights, benchmark reproduction, or actual decommissioning.'}
    return result
if __name__=='__main__':
    print(json.dumps(run(),indent=2))
