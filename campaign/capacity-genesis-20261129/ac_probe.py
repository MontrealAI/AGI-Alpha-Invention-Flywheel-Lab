import sys, json, math, pathlib, importlib
import numpy as np
from pypower.api import runopf, ppoption
from probe import Grid, ROOT
from ac_check import check

_ps=importlib.import_module('pypower.pipsopf_solver')
_pips=_ps.pips
def _warm_pips(f,default_x0,*args,**kwargs):
    # PYPOWER otherwise discards the case's supplied initial operating point.
    # Use the ordinary OPF model's initial variable vector without changing
    # equations, bounds, objective, or tolerances.
    om=next(c.cell_contents for c in f.__closure__ if hasattr(c.cell_contents,'getv'))
    x0=om.getv()[0]
    return _pips(f,x0,*args,**kwargs)

def ppc(g, target=None, helper=None, power_factor=1., initial='source'):
    assert not g.dclines
    bus=np.zeros((g.n,13));gen=np.zeros((g.m+(target is not None)+(helper is not None),21));branch=np.zeros((len(g.br),13));cost=np.zeros((len(gen),7));cost[:,0]=2;cost[:,3]=3
    for i,b in enumerate(g.buses):
        orig=g.ac['solution']['bus'][g.ids[i]]
        bus[i]=[int(g.ids[i]),b['bus_type'],g.P[i]*g.base,g.Q[i]*g.base,0,0,b['area'],orig['vm'],orig['va']*180/np.pi,b['base_kv'],b['zone'],b['vmax'],b['vmin']]
    for sh in g.d['shunt'].values():
        if sh.get('status',1):
            i=g.ix[sh['shunt_bus']];bus[i,4]+=sh['gs']*g.base;bus[i,5]+=sh['bs']*g.base
    for i,(k,d) in enumerate(zip(g.gids,g.gens)):
        orig=g.ac['solution']['gen'][k]
        gen[i,:10]=[d['gen_bus'],orig['pg']*g.base,orig['qg']*g.base,d['qmax']*g.base,d['qmin']*g.base,d['vg'],d['mbase'],1,d['pmax']*g.base,d['pmin']*g.base]
        if target is None:
            c=([0,0,0]+d['cost'])[-3:];cost[i,4:]=[c[0]/g.base**2,c[1]/g.base,c[2]]
    for i,d in enumerate(g.br):
        assert d['b_fr']==d['b_to'] and not d.get('g_fr',0) and not d.get('g_to',0)
        branch[i]=[d['f_bus'],d['t_bus'],d['br_r'],d['br_x'],d['b_fr']+d['b_to'],d['rate_a']*g.base,d['rate_b']*g.base,d['rate_c']*g.base,d.get('tap',1),d.get('shift',0)*180/np.pi,1,d['angmin']*180/np.pi,d['angmax']*180/np.pi]
    maxload=sum(d['pmax'] for d in g.gens)*g.base
    for i,b in enumerate([x for x in [target,helper] if x is not None]):
        # Constant-power-factor dispatchable load is an ordinary negative generator.
        gen[g.m+i,:10]=[int(b),-1.,-math.tan(math.acos(power_factor)),0,-maxload*math.tan(math.acos(power_factor)),1,g.base,1,0,-maxload]
        cost[g.m+i,5]=1 if i==0 else 0
    if initial=='flat':bus[:,7]=1;bus[:,8]=0
    if initial in ['single','base']:
        prior=json.loads((ROOT/('maryland-ac-82-none-pf1.0-source.json' if initial=='single' else 'maryland-ac-base-none-pf1.0-source.json')).read_text())
        for i,k in enumerate(g.ids):bus[i,7]=prior['solution']['bus'][k]['vm'];bus[i,8]=prior['solution']['bus'][k]['va']*180/np.pi
        for i,k in enumerate(g.gids):gen[i,1]=prior['solution']['gen'][k]['pg']*g.base;gen[i,2]=prior['solution']['gen'][k]['qg']*g.base
        if initial=='single' and target:
            gen[g.m,1]=-prior['extras']['82']['p_mw'];gen[g.m,2]=gen[g.m,1]*math.tan(math.acos(power_factor))
    if initial=='dc' and target:
        dr=g.dc(g.ix[int(target)],g.ix[int(helper)] if helper else None)
        bus[:,8]=np.array(dr['x'][:g.n])*180/np.pi
        gen[:g.m,1]=np.array(dr['x'][g.n:g.n+g.m])*g.base
        gen[g.m,1]=-dr['target_mw'];gen[g.m,2]=gen[g.m,1]*math.tan(math.acos(power_factor))
        if helper:gen[g.m+1,1]=-dr['helper_mw'];gen[g.m+1,2]=gen[g.m+1,1]*math.tan(math.acos(power_factor))
    return {'version':'2','baseMVA':g.base,'bus':bus,'gen':gen,'branch':branch,'gencost':cost}

def run(g,target=None,helper=None,pf=1.,initial='source',alg=560):
    data=ppc(g,target,helper,pf,initial)
    options=ppoption(VERBOSE=0,OUT_ALL=0,OPF_ALG=alg,PDIPM_MAX_IT=300,PDIPM_FEASTOL=1e-9,PDIPM_GRADTOL=1e-8,PDIPM_COMPTOL=1e-8,PDIPM_COSTTOL=1e-9)
    _ps.pips=_pips if initial=='flat' else _warm_pips
    r=runopf(data,options)
    s={'bus':{},'gen':{},'branch':{}}
    for b in r['bus']:s['bus'][str(int(b[0]))]={'vm':float(b[7]),'va':float(b[8]*np.pi/180)}
    for i,k in enumerate(g.gids):s['gen'][k]={'pg':float(r['gen'][i,1]/g.base),'qg':float(r['gen'][i,2]/g.base)}
    for i,d in enumerate(g.br):s['branch'][str(d['index'])]={'pf':float(r['branch'][i,13]/g.base),'qf':float(r['branch'][i,14]/g.base),'pt':float(r['branch'][i,15]/g.base),'qt':float(r['branch'][i,16]/g.base)}
    extras={str(b):complex(-r['gen'][g.m+i,1],-r['gen'][g.m+i,2]) for i,b in enumerate([x for x in [target,helper] if x is not None])}
    ver=check(g,s,extras)
    o={'case':g.state,'target':target,'helper':helper,'power_factor':pf,'initial':initial,'success':bool(r['success']),'objective':float(r['f']),'elapsed_seconds':float(r['et']),'solver':f'PYPOWER5.1.19-PIPS{alg}','iterations':int(r['raw']['output'].get('iterations',-1)),'extras':{k:{'p_mw':float(v.real),'q_mvar':float(v.imag)} for k,v in extras.items()},'verification':ver,'solution':s}
    name=f'{g.state}-ac-{target or "base"}-{helper or "none"}-pf{pf}-{initial}.json';(ROOT/name).write_text(json.dumps(o,indent=2))
    print(name,json.dumps({k:v for k,v in o.items() if k not in ['solution','verification']},indent=2),{k:v for k,v in ver.items() if k!='flows'},flush=True)
    return o

if __name__=='__main__':
    g=Grid('maryland')
    run(g)
    run(g,'82')
    run(g,'82','80')
    run(g,'82',pf=.95)
    run(g,'82','80',pf=.95)
