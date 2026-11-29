import json
import numpy as np
from probe import Grid, ROOT

def check(g, solution, extras=None, include_shunts=True):
    # Direct complex arithmetic, independent of DC screening equations.
    v=np.array([solution['bus'][b]['vm']*np.exp(1j*solution['bus'][b]['va']) for b in g.ids])
    out=np.zeros(g.n,dtype=complex); margins=[];flow_errors=[];flows={}
    for b in g.br:
        f=g.ix[b['f_bus']];t=g.ix[b['t_bus']]
        y=1/complex(b['br_r'],b['br_x']); tap=b.get('tap',1)*np.exp(1j*b.get('shift',0))
        yf=complex(b.get('g_fr',0),b.get('b_fr',0));yt=complex(b.get('g_to',0),b.get('b_to',0))
        sf=v[f]*np.conj((y+yf)/abs(tap)**2*v[f]-y/np.conj(tap)*v[t])
        st=v[t]*np.conj((y+yt)*v[t]-y/tap*v[f])
        out[f]+=sf;out[t]+=st
        margins.extend([b['rate_a']-abs(sf),b['rate_a']-abs(st)])
        angle=solution['bus'][str(b['f_bus'])]['va']-solution['bus'][str(b['t_bus'])]['va']
        margins.extend([b['angmax']-angle,angle-b['angmin']])
        old=solution.get('branch',{}).get(str(b['index']))
        if old:flow_errors.extend([abs(sf-complex(old['pf'],old['qf'])),abs(st-complex(old['pt'],old['qt']))])
        flows[str(b['index'])]={'pf':sf.real,'qf':sf.imag,'pt':st.real,'qt':st.imag,'loading':max(abs(sf),abs(st))/b['rate_a']}
    for i,b in enumerate(g.buses):margins.extend([abs(v[i])-b['vmin'],b['vmax']-abs(v[i])])
    if include_shunts:
        for sh in g.d['shunt'].values():
            if sh.get('status',1):out[g.ix[sh['shunt_bus']]]+=complex(sh['gs'],-sh['bs'])*abs(v[g.ix[sh['shunt_bus']]])**2
    for key,d in zip(g.dcids,g.dclines):
        x=solution['dcline'][key];out[g.ix[d['f_bus']]]+=complex(x['pf'],x['qf']);out[g.ix[d['t_bus']]]+=complex(x['pt'],x['qt'])
        for k in ['f','t']:
            for z in ['p','q']:margins.extend([x[z+k]-d[z+'min'+k],d[z+'max'+k]-x[z+k]])
        margins.append(-abs(x['pt']+(1-d['loss1'])*x['pf']-d['loss0']))
    generated=np.zeros(g.n,dtype=complex)
    for key,d in zip(g.gids,g.gens):
        x=solution['gen'][key];generated[g.ix[d['gen_bus']]]+=complex(x['pg'],x['qg'])
        for z in ['p','q']:margins.extend([x[z+'g']-d[z+'min'],d[z+'max']-x[z+'g']])
    load=g.P+1j*g.Q
    if extras:
        for k,kw in extras.items():load[g.ix[int(k)]]+=kw/g.base
    residual=generated-load-out
    return {'power_balance_error_pu':float(abs(residual).max()),'min_margin_pu':float(min(margins)), 'source_flow_reconstruction_error_pu':float(max(flow_errors,default=0)), 'flows':flows}

if __name__=='__main__':
    for case in ['rhode_island','delaware','maryland']:
        if not (ROOT/f'16h-{case}_model.json').exists():continue
        g=Grid(case);r=check(g,g.ac['solution']);print(case,{k:v for k,v in r.items() if k!='flows'});r['without_shunts_diagnostic']={k:v for k,v in check(g,g.ac['solution'],include_shunts=False).items() if k!='flows'}
        (ROOT/f'{case}-original-ac-verification.json').write_text(json.dumps(r,indent=2))
