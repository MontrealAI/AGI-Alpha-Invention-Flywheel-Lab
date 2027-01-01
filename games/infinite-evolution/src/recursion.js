// A small, deterministic evolutionary search over the player's own loop.
// Units are relative to the shorter board dimension. Training and test stars
// are hypothetical. Only hit() records a pickup on the live board.
const Recursion=(()=>{
  const N=16,TRAIN=8,TEST=12,SIZE=32,KEEP=8,MAX=10000000;
  const {min,max,hypot,round:nearest}=Math;
  const bounded=(v,l,h)=>max(l,min(v,h));
  const int=(v,l,h)=>Number.isSafeInteger(v)&&v>=l&&v<=h;
  const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  function all(a,n,fn){
    if(!Array.isArray(a)||a.length!==n)return false;
    for(let i=0;i<n;i++)if(!fn(a[i],i))return false;
    return true
  }
  const ops=['fan','wings','curl','splice'];
  const rays=list(N,i=>[nearest(1e6*Math.cos(i*Math.PI/8))||0,nearest(1e6*Math.sin(i*Math.PI/8))||0]);
  const point=(r,i)=>({x:nearest(r*rays[i][0]/1000)/1e6,y:nearest(r*rays[i][1]/1000)/1e6});
  const polygon=r=>r.map(point);
  const length=path=>path.reduce((sum,p,i)=>{
    const q=path[(i+1)%N];return sum+hypot(p.x-q.x,p.y-q.y)
  },0);
  // Same pickup rule as an in-flight loop. No credit for its bounding box.
  function contains(path,p){
    let yes=false,a=path.at(-1);
    for(const b of path){
      if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes;
      a=b
    }
    return yes
  }
  // Flight School centers a card on an interior point. Preserve the first
  // intersection of its actual edges on each spoke. Positive radial samples
  // in angular order make a simple polygon with a strict interior anchor.
  function seed(card){
    const p=card?.path;
    if(!Array.isArray(p)||!int(p.length,3,64)||!all(p,p.length,a=>a&&
      Number.isFinite(a.x)&&Number.isFinite(a.y)&&Math.abs(a.x)<4&&Math.abs(a.y)<4)||
      !contains(p,{x:0,y:0}))return null;
    const radii=[];
    for(const [u,v] of rays){
      let a=p.at(-1),best=Infinity;
      for(const b of p){
        const s=u*a.y-v*a.x,t=u*b.y-v*b.x;
        if((s>0)!==(t>0)){
          const f=s/(s-t);
          const d=((a.x+(b.x-a.x)*f)*u+(a.y+(b.y-a.y)*f)*v)/1e6;
          if(d>0)best=min(best,d)
        }
        a=b
      }
      if(!Number.isFinite(best))return null;
      radii.push(best)
    }
    // Fit the new helper's initial reach uniformly. A small original loop
    // keeps its proportions as it expands into the playable range.
    const size=1000*bounded(max(...radii),.135,.164)/max(...radii);
    return radii.map(v=>bounded(nearest(v*size),102,164))
  }
  // Each course has 32 stars along two curved rails. Balanced orientations,
  // fresh offsets, curvature and spacing. Disjoint streams for fit and exam.
  function courses(generation,test){
    let state=(generation*2+Number(test))>>>0;
    function draw(){
      state=(Math.imul(1664525,state)+1013904223)>>>0;
      return state/4294967296
    }
    for(let j=0;j<8;j++)draw();
    return list(test?TEST:TRAIN,i=>{
      const angle=((i%4)+draw()*.6)*Math.PI/4,U=Math.cos(angle),V=Math.sin(angle);
      const phase=draw()*6.28,offset=(draw()-.5)*.17,bend=.025+.055*draw();
      return list(SIZE,j=>{
        const x=(j%16-7.5+draw()*.85-.425)*.031;
        const y=offset+Math.sin(15*x+phase)*bend+(j<16?.035:-.035);
        return {x:x*U-y*V,y:x*V+y*U}
      })
    })
  }
  function score(path,boards){
    return boards.map(board=>board.reduce((n,p)=>n+Number(contains(path,p)),0))
  }
  const sum=a=>a.reduce((s,v)=>s+v,0);
  const zeros=n=>list(n,()=>0);
  function pressure(path,training){
    const count=zeros(N);
    for(const board of training)for(const p of board){
      if(hypot(p.x,p.y)>.24||contains(path,p))continue;
      const i=(N+nearest(Math.atan2(p.y,p.x)*8/Math.PI))%N;
      count[i]+=2;count[(i+1)%N]++;count[(i+N-1)%N]++
    }
    return count
  }
  // Bounded travel time. If a mutation spends too much perimeter, shrink it
  // about the minimum safe reach. A bigger circle cannot win indefinitely.
  function fit(r){
    let trial=r.map(x=>bounded(nearest(x),102,239));
    for(let i=0;i<4;i++){
      const d=length(polygon(trial));
      if(d<=1.30)return trial;
      trial=trial.map(x=>Math.floor(102+(x-102)*.99*1.30/d))
    }
    return length(polygon(trial))<=1.30?trial:null
  }
  function propose(parent,example,need,op,axis,step){
    const high=max(1,...need);
    return fit(parent.map((r,i)=>{
      const k=(i-axis+N)%N,d=min(k,N-k),demand=need[i]/high;
      if(op===0)return r+step*(.62+.38*demand);
      if(op===1)return r+step*(.28+.98*Math.abs(d-4)/4);
      if(op===2)return r+step*(d<=2?1.32:.88*demand-.13);
      const stencil=example||parent;
      const contrast=stencil[i]-(stencil[(i+15)%16]+stencil[(i+1)%16])/2;
      return r+step*(.44+.65*demand)+contrast*.38
    }))
  }
  function train(parent,example,generation,level){
    const {policy,radial,path,last}=parent;
    const training=courses(generation,false),needs=pressure(path,training);
    const original=score(path,training),baseline=sum(original),budget=6+min(level,10);
    const tries=zeros(4),gains=zeros(4);
    // Live yield controls exploration. Low catches favor a different sector.
    // The winner inherits what to try next, not just its parent’s geometry.
    const stride=bounded(policy.step+(last>=6?4:last<=2?-3:1),16,36);
    let best=null;
    for(let j=0;j<budget;j++){
      // Allocate a finite number of probes in proportion to learned utility.
      let op=0;
      for(let k=1;k<4;k++)if(policy.weights[k]*(tries[op]+1)>policy.weights[op]*(tries[k]+1))op=k;
      const turn=tries[op]++,start=(policy.axis+turn*5+(last<=2?4:0))%N;
      let axis=start;
      for(let k=1;k<5;k++)if(needs[(start+k)%N]>needs[axis])axis=(start+k)%N;
      const step=bounded(stride+(turn%3===1?5:turn%3===2?-5:0),14,40);
      const genes=propose(radial,example,needs,op,axis,step);
      if(!genes)continue;
      const candidate=polygon(genes),fitCounts=score(candidate,training),fitScore=sum(fitCounts),distance=length(candidate);
      gains[op]=max(gains[op],fitScore-baseline);
      if(!best||fitScore>best.fitScore||fitScore===best.fitScore&&distance<best.distance)
        best={fitCounts,fitScore,distance,genes,candidate,op,axis,step}
    }
    if(!best)return null;
    const weights=policy.weights.map((x,j)=>bounded(nearest((2*x+6+gains[j])/3),4,48));
    const student={radial:best.genes,path:best.candidate,policy:{weights,axis:best.axis,step:best.step}};
    // Freeze the student before generating the separate examination. No
    // runner-up is tried on these boards, even if the selected student fails.
    const exam=courses(generation,true),a=score(path,exam),b=score(best.candidate,exam);
    const row={round:generation,live:last,probes:budget,method:ops[best.op],
      trainBefore:baseline,trainAfter:best.fitScore,before:sum(a),after:sum(b),
      wins:b.filter((v,i)=>v>a[i]).length,losses:b.filter((v,i)=>v<a[i]).length,
      boards:[original,best.fitCounts,a,b]};
    row.accepted=passes(row);
    return {student,row}
  }
  // Demand a distributed improvement. A lone lucky catch cannot promote.
  const passes=r=>r.trainAfter>r.trainBefore&&r.after-r.before>=4&&r.wins>=4&&r.wins>r.losses;
  function consistent(r){
    if(!all(r.boards,4,(a,i)=>all(a,i<2?TRAIN:TEST,v=>int(v,0,SIZE))))return false;
    const [p,q,a,b]=r.boards;
    return r.trainBefore===sum(p)&&r.trainAfter===sum(q)&&r.before===sum(a)&&r.after===sum(b)&&
      r.wins===b.filter((v,i)=>v>a[i]).length&&r.losses===b.filter((v,i)=>v<a[i]).length
  }
  function valid(s){
    if(!s||s.v!==1||!int(s.round,1,MAX)||!int(s.depth,0,s.round-1)||
      !int(s.hits,0,110*s.round)||!(s.last===null||int(s.last,0,110))||typeof s.full!=='boolean')return false;
    if(!all(s.radial,N,v=>int(v,102,239))||
      !all(s.path,N,(p,i)=>p&&p.x===point(s.radial[i],i).x&&p.y===point(s.radial[i],i).y)||
      length(s.path)>1.30||!contains(s.path,{x:0,y:0}))return false;
    const policy=s.policy;
    if(!policy||!all(policy.weights,4,x=>int(x,4,48))||!int(policy.step,14,40)||!int(policy.axis,0,15))return false;
    if(!Array.isArray(s.history)||s.history.length>KEEP||!int(s.oldDepth,0,s.depth)||
      !int(s.oldHits,s.oldDepth,s.hits)||(s.history.length<KEEP&&(s.oldHits||s.oldDepth)))return false;
    let count=s.oldHits,depth=s.oldDepth,round=1,full=depth>=3;
    for(const h of s.history){
      if(!h||!int(h.round,round+1,s.round)||!int(h.live,1,110)||!int(h.probes,6,16)||!ops.includes(h.method)||
         !int(h.trainBefore,0,TRAIN*SIZE)||!int(h.trainAfter,0,TRAIN*SIZE)||
         !int(h.before,0,TEST*SIZE)||!int(h.after,0,TEST*SIZE)||!int(h.wins,0,TEST)||
         !consistent(h)||h.accepted!==passes(h))return false;
      if(round===1&&(s.oldDepth>h.round-2||s.oldHits>110*(h.round-2)))return false;
      full=full||depth>=2;
      count+=h.live;depth+=Number(h.accepted);round=h.round
    }
    return s.hits===count+(s.last||0)&&s.depth===depth&&s.full===(full||depth>=2&&s.last>0)
  }
  function next(prior,card,round,level=0){
    if(!int(round,1,MAX)||!int(level,0,Number.MAX_SAFE_INTEGER))return null;
    const example=seed(card);
    if(prior==null){
      if(!example)return null;
      const path=polygon(example);
      if(length(path)>1.30)return null;
      return {v:1,round,path,radial:example,depth:0,full:false,hits:0,last:null,history:[],
        oldHits:0,oldDepth:0,policy:{weights:[12,12,12,12],step:24,axis:example.indexOf(max(...example))}}
    }
    if(!valid(prior)||round!==prior.round+1)return null;
    const s=JSON.parse(JSON.stringify(prior));
    s.round=round;s.last=null;
    if(!prior.last)return s;
    const trial=train(prior,example,round,level);
    if(!trial)return s;
    if(trial.row.accepted){Object.assign(s,trial.student);s.depth++}
    s.history.push(trial.row);
    if(s.history.length>KEEP){
      const first=s.history.shift();s.oldDepth+=Number(first.accepted);s.oldHits+=first.live
    }
    return s
  }
  function hit(s,n){
    if(!valid(s)||s.last!==null||!int(n,0,110))return false;
    s.last=n;s.hits+=n;
    if(n>0&&s.depth>=2)s.full=true;
    return true
  }
  return {next,hit,valid}
})();
