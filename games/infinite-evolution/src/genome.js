// Every instruction is a bounded data field. The interpreter has no reference
// to the flight, input devices, persistence layer, wallet or wall clock.
const Genome=(()=>{
  'use strict';
  const {min,max,round,abs,cos,sin}=Math;
  const clip=(x,a,b)=>max(a,min(x,b));
  const num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
  const int=(x,a,b)=>Number.isInteger(x)&&num(x,a,b);
  const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const ops=['shape','aim','lead','tempo','duet','role','splice'];
  const jobs=['gather','guard','grow'];
  const rays=list(16,i=>[round(1e6*cos(i*Math.PI/8)),round(1e6*sin(i*Math.PI/8))]);
  const project=(r,i)=>({x:round(r*rays[i][0]/1000)/1e6||0,y:round(r*rays[i][1]/1000)/1e6||0});
  const radius=p=>round(Math.hypot(p.x,p.y)*1000);
  const point=p=>!!p&&num(p.x,-32,32)&&num(p.y,-32,32);
  function array(a,lo,hi,ok){
    if(!Array.isArray(a)||!int(a.length,lo,hi))return false;
    for(let i=0;i<a.length;i++)if(!ok(a[i],i))return false;
    return true
  }
  function exact(p,keys){
    if(!p||typeof p!=='object'||Array.isArray(p))return false;
    for(const key in p)if(!keys.includes(key))return false;
    return keys.every(k=>Object.prototype.hasOwnProperty.call(p,k))
  }
  const harvest=h=>!!h&&int(h.stars,0,512)&&int(h.blocks,0,128)&&int(h.seeds,0,128);
  const memory=(h)=>({stars:h.stars,blocks:h.blocks,seeds:h.seeds,paired:h.paired===true});
  function valid(p){
    return exact(p,['path','purpose','duration','delay','depth','aim','lead','duet','focus','policy','outcome'])&&
      jobs.includes(p.purpose)&&int(p.depth,0,1e7)&&num(p.duration,.56,1.6)&&num(p.delay,0,.55)&&
      p.duration+p.delay<=2&&int(p.aim,0,3)&&int(p.lead,0,6)&&int(p.duet,0,4)&&int(p.focus,0,6)&&
      exact(p.outcome,['stars','blocks','seeds','paired'])&&harvest(p.outcome)&&typeof p.outcome.paired==='boolean'&&
      array(p.policy,7,7,n=>int(n,1,32))&&array(p.path,16,16,(a,i)=>{
        if(!exact(a,['x','y'])||!point(a))return false;
        const r=radius(a),q=project(r,i);
        return int(r,48,240)&&q.x===a.x&&q.y===a.y
      })
  }
  function inside(path,x,y){
    let yes=false,a=path[path.length-1];
    for(let i=0;i<path.length;i++){
      const b=path[i];
      if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)yes=!yes;
      a=b
    }
    return yes
  }
  // Reconstruct a star-shaped outline using the first exit on each ray.
  function seed(card){
    if(!harvest(card)||!jobs.includes(card.purpose)||!num(card.duration,0,1e4)||
      !array(card.path,3,512,point)||!inside(card.path,0,0))return null;
    const rs=[];
    for(const [u,v] of rays){
      let a=card.path.at(-1),d=Infinity;
      for(const b of card.path){
        const l=u*a.y-v*a.x,h=u*b.y-v*b.x;
        if((l>0)!==(h>0)){
          const f=l/(l-h),t=((a.x+f*(b.x-a.x))*u+(a.y+f*(b.y-a.y))*v)/1000;
          if(t>0)d=min(d,t)
        }
        a=b
      }
      if(!Number.isFinite(d)||d<.001)return null;
      rs.push(d)
    }
    const scale=clip(max(...rs),110,210)/max(...rs);
    return {path:rs.map((d,i)=>project(clip(round(d*scale),48,210),i)),purpose:card.purpose,
      duration:clip(round(card.duration*100)/100,.56,1.6),delay:0,depth:0,aim:0,lead:1,duet:1,
      focus:3,policy:[7,5,5,4,4,4,3],outcome:memory(card)}
  }

  const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
  const predict=(a,t)=>({x:a.x+t*a.vx,y:a.y+t*a.vy});
  function plan(p,s){
    if(!valid(p)||!s||!num(s.width,.5,32)||!num(s.height,.5,32)||!point(s.me)||
       !(s.partner==null||point(s.partner))||!array(s.stars,0,512,point)||!array(s.seeds,0,128,point)||
       !array(s.foes,0,128,a=>point(a)&&num(a.vx,-32,32)&&num(a.vy,-32,32)))return null;
    return fly(p,s)
  }
  function fly(p,s){
    const {duration,delay,path,purpose}=p;
    const t=(duration+delay)*p.lead/4;
    const targets=s.foes.map(a=>predict(a,t)).concat(s.seeds,s.stars);
    if(!targets.length)return null;
    const m=s.foes.length,n=m+s.seeds.length;
    const weights=[purpose==='guard'?5+p.focus:4,purpose==='grow'?5+p.focus:4,purpose==='gather'?2+p.focus*.5:1];
    const partner=s.partner;
    let left=0,right=0,top=0,bottom=0,best=-Infinity,x,y,core=1;
    for(const a of path){
      core=min(core,.95*(a.x*a.x+a.y*a.y));
      left=max(left,-a.x);right=max(right,a.x);top=max(top,-a.y);bottom=max(bottom,a.y)
    }
    function consider(u,v){
      u=clip(u,left,s.width-right);v=clip(v,top,s.height-bottom);
      let quality=min(.45,Math.hypot(u-s.me.x,v-s.me.y));
      if(partner){
        const d=Math.hypot(u-partner.x,v-partner.y);
        quality+=d<.18?-16-p.duet*6:d<=.32?2*p.duet:0
      }
      for(let j=0;j<targets.length;j++){
        const a=targets[j],dx=a.x-u,dy=a.y-v;
        if(dx < -left||dx>right||dy < -top||dy>bottom||(dx*dx+dy*dy>=core&&!inside(path,dx,dy)))continue;
        const shared=partner&&d2(a,partner)<.018;
        quality+=weights[j<m?0:j<n?1:2]*(shared?.08:1)
      }
      if(quality>best){best=quality;x=u;y=v}
    }
    // Anchor, local centroid, or midpoint with the farthest reachable neighbor.
    // Keep the scan bounded even on crowded skies.
    const stride=max(1,Math.ceil(targets.length/64));
    for(let i=0;i<targets.length;i+=stride){
      const a=targets[i];consider(a.x,a.y);
      if(!p.aim)continue;
      let u=a.x,v=a.y,total=1,far=0,b=a;
      for(const q of targets){
        const d=d2(q,a);
        if(d>0&&d<.1156){
          u+=q.x;v+=q.y;total++;
          if(d>far){far=d;b=q}
        }
      }
      if(total>1){
        if(p.aim&1)consider(u/total,v/total);
        if(p.aim&2)consider((a.x+b.x)/2,(a.y+b.y)/2)
      }
    }
    return {x,y,duration,delay,path:path.map(a=>({x:a.x,y:a.y}))}
  }

  // Private, reproducible streams. Course randomness never depends on the
  // number of proposals or on their performance.
  function random(state){
    return ()=>{
      state=(state+0x6d2b79f5)>>>0;
      let z=Math.imul(state^(state>>>15),state|1);
      z^=z+Math.imul(z^(z>>>7),z|61);
      return ((z^(z>>>14))>>>0)/4294967296
    }
  }
  function courses(key,exam){
    const draw=random(key^(exam?0x37ca9271:0xab03c119));
    return list(exam?10:6,i=>{
      const group=()=>({x:.26+.88*draw(),y:.25+.50*draw()});
      const centers=[group(),group(),group()];
      const near=j=>{
        const a=centers[j%3],u=6.283185*draw(),r=.04+.21*draw();
        return {x:a.x+cos(u)*r,y:a.y+sin(u)*r}
      };
      const foes=list(4,j=>({...near(j),vx:.44*draw()-.22,vy:.44*draw()-.22}));
      const scene={me:group(),width:1.4,height:1,stars:list(14,near),seeds:list(3,near),
        partner:i%2?centers[0]:null,foes};
      return {scene,turn:foes.map(()=>.65+.55*draw())}
    })
  }
  function score(p,boards){
    let total=0;
    for(const {scene:s,turn} of boards){
      const a=fly(p,s),t=p.duration+p.delay;
      const caught=b=>(!s.partner||d2(s.partner,b)>=.018)&&inside(a.path,b.x-a.x,b.y-a.y);
      for(const b of s.stars)if(caught(b))total+=p.purpose==='gather'?3:1;
      for(const b of s.seeds)if(caught(b))total+=p.purpose==='grow'?9:3;
      for(let j=0;j<s.foes.length;j++)if(caught(predict(s.foes[j],turn[j]*t)))total+=p.purpose==='guard'?9:3;
      if(s.partner&&num(d2(a,s.partner),.18**2,.32**2))total+=3
    }
    return total
  }
  // Credit and operator allocation travel with a promoted program. Real prior
  // outcomes shift the next proposal distribution before training begins.
  function priorities(p,h,teacher){
    const w=p.policy.slice();
    if(!h.stars)w[0]+=4;
    if(!h.blocks){w[2]+=p.purpose==='guard'?8:2;w[3]+=2}
    if(!h.seeds&&p.purpose==='grow')w[1]+=5;
    if(h.paired)w[4]+=5;
    const key={guard:'blocks',grow:'seeds',gather:'stars'}[p.purpose];
    if(h[key]<p.outcome[key])w[5]+=6;
    // Saturated radii cannot grow. Credit for earlier gains must not
    // concentrate later experiments on an operation that now does nothing.
    if(p.path.every(a=>radius(a)===240))w[0]=0;
    if(!teacher)w[6]=0;
    return w
  }
  function pick(w,draw){
    let x=draw()*w.reduce((a,b)=>a+b,0);
    for(let i=0;i<w.length;i++)if((x-=w[i])<0)return i;
    return 0
  }
  function edit(child,k,teacher,draw){
    const delta=n=>1+Math.floor(draw()*n);
    switch(ops[k]){
      case 'shape':{
        const axis=delta(8),gain=12+delta(34),bend=delta(21);
        child.path=child.path.map((a,i)=>project(clip(radius(a)+gain+round(bend*cos((i-axis)*Math.PI/4)),48,240),i));
        break
      }
      case 'aim': child.aim=(child.aim+delta(3))%4;break;
      case 'lead': child.lead=child.lead===4?(draw()<.5?3:5):4;break;
      case 'tempo':
        child.duration=clip(child.duration+(.01*delta(46)-.32),.56,1.6);
        child.duration=round(child.duration*100)/100;
        child.delay=draw()<.5?0:delta(40)/100;break;
      case 'duet': child.duet=(child.duet+delta(4))%5;break;
      case 'role': child.focus=(child.focus+delta(6))%7;break;
      case 'splice':{
        const start=delta(16),span=delta(8)+3;
        child.path=child.path.map((a,i)=>(16+i-start)%16<span?teacher.path[i]:a);
        child.duration=teacher.duration;
        break
      }
    }
  }
  function evolve(p,h,example,budget,key){
    if(!valid(p)||!harvest(h)||typeof h.paired!=='boolean'||!int(budget,6,16)||!int(key,0,0xffffffff)||p.depth>=1e7)
      return {program:valid(p)?p:null,accepted:false,before:0,after:0,method:'none',probes:0};
    const teacher=example?seed(example):null;
    const draw=random(key^0xf451cca3),w=priorities(p,h,teacher);
    const training=courses(key,false),trainBefore=score(p,training);
    let best=null,trainAfter=-1,winner=0;
    const counts=ops.map(()=>0),credit=ops.map(()=>0);
    for(let i=0;i<budget;i++){
      const child={...p,depth:p.depth+1,outcome:memory(h)};
      // One fixed challenger per batch. Close two thirds of the remaining
      // reach gap while keeping the parent's outline and closure time.
      const k=i===0&&w[0]?0:pick(w,draw);
      if(i===0&&w[0]){
        child.path=p.path.map((a,j)=>project(round((480+radius(a))/3),j));
        child.lead=4;child.aim=3
      }else{
        edit(child,k,teacher,draw);
        if(draw()<.63)edit(child,pick(w,draw),teacher,draw)
      }
      const fit=score(child,training);
      counts[k]++;
      credit[k]+=Math.sign(fit-trainBefore);
      if(fit>trainAfter){best=child;trainAfter=fit;winner=k}
    }
    // Only the training winner sees the exam. No runner-up gets a retry.
    best.policy=p.policy.map((v,i)=>clip(round(.8*v)+1+credit[i]+(winner===i?5:0),1,32));
    const exam=courses(key,true),before=score(p,exam),after=score(best,exam);
    const accepted=trainAfter>trainBefore&&after>before;
    return {program:accepted?best:p,accepted,before,after,method:ops[winner],trainBefore,trainAfter,
      probes:budget,counts}
  }
  // Node-only controls for the matched offline tournament.
  if(typeof module!=='undefined'&&module.exports)module.exports={seed,valid,plan,evolve,courses,score};
  return Object.freeze({seed,valid,plan,evolve})
})();
