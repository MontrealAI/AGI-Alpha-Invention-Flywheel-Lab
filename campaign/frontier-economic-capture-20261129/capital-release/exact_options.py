# SPDX-License-Identifier: Apache-2.0
"""Reproduce the fixed-window conventional MILP and exclusion options from pinned source inputs."""
import re, sys, json
import numpy as np
from scipy.optimize import milp, LinearConstraint, Bounds
from scipy.sparse import coo_matrix

def run(instance, schedule):
    lines=open(instance).read().strip().splitlines()
    J,M=map(int,lines[0].split()[:2])
    jobs=[]
    for line in lines[1:]:
        v=iter(map(int,line.split()));n=next(v);job=[]
        for _ in range(n):
            k=next(v);job.append([(next(v)-1,next(v)) for _ in range(k)])
        if next(v,None) is not None:raise ValueError("trailing data")
        jobs.append(job)
    rows=[list(map(int,l.split())) for l in open(schedule) if re.match(r"^\s*\d+\s",l)]
    original={(j,o):(m,s,e) for j,o,m,s,e in rows}
    if len(jobs)!=J or len(original)!=len(rows) or len(rows)!=sum(map(len,jobs)):raise ValueError("shape")
    ops=[];options=[];byop=[];occupancy={}
    for j,job in enumerate(jobs):
        previous=0
        for o,choices in enumerate(job):
            m,s,e=original[j,o]
            if (m,e-s) not in choices or s<previous:raise ValueError("invalid original")
            previous=e; i=len(ops);ops.append((j,o,m,s,e));g=[]
            for m,d in choices:
                if not 0<=m<M or d<=0:raise ValueError("invalid option")
                if d>e-s:continue
                k=len(options);options.append((i,m,d));g.append(k)
                for t in range(s,s+d):occupancy.setdefault((m,t),[]).append(k)
            byop.append(g)
    N=len(options);R=[];C=[];V=[];L=[];U=[]
    def add(ids,vals,lo,hi):
        k=len(L);R.extend([k]*len(ids));C.extend(ids);V.extend(vals);L.append(lo);U.append(hi)
    for g in byop:add(g,[1]*len(g),1,1)
    for (m,t),g in occupancy.items():add(g+[N+m],[1]*len(g)+[-1],-np.inf,0)
    constraint=LinearConstraint(coo_matrix((V,(R,C)),shape=(len(L),N+M)).tocsc(),L,U)
    objective=np.r_[np.zeros(N),np.ones(M)];out=[]
    for absent in [None,*range(M)]:
        upper=np.ones(N+M)
        if absent is not None:upper[N+absent]=0
        r=milp(objective,integrality=np.ones(N+M),bounds=Bounds(0,upper),constraints=constraint,options={'time_limit':5,'mip_rel_gap':0.0})
        row={'absent':absent,'status':int(r.status),'minimum':None,'lower_bound':None,'rows':None}
        if r.x is not None:
            w=[(i,m,d) for k,(i,m,d) in enumerate(options) if r.x[k]>.5]
            if len(w)!=len(ops) or len({q[0] for q in w})!=len(ops) or absent in {m for _,m,_ in w}:raise ValueError("bad witness")
            if len({(m,t) for i,m,d in w for t in range(ops[i][3],ops[i][3]+d)})!=sum(d for _,_,d in w):raise ValueError("overlap")
            row.update(minimum=len({m for _,m,_ in w}),lower_bound=float(r.mip_dual_bound),rows=[[ops[i][0],ops[i][1],m,ops[i][3],ops[i][3]+d] for i,m,d in sorted(w)])
        out.append(row)
    return out
if __name__=='__main__':print(json.dumps(run(*sys.argv[1:3]),indent=2))
