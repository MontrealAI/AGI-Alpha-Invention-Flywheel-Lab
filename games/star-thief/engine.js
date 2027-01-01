// STAR THIEF • deterministic 60 Hz simulation. All coordinates and policy inputs are public.
function Heist(){
 'use strict';
 const {min,max,abs,round,floor,sin,cos,sqrt,PI}=Math,T=PI*2;
 const list=(n,f)=>Array.from({length:n},(_,i)=>f(i)),clamp=(x,a,b)=>max(a,min(b,x)),Q=x=>round(1024*x)/1024;
 const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2,len=(x,y)=>sqrt(x*x+y*y),dist=(a,b)=>sqrt(d2(a,b));
 const loc=(x,y)=>({x:Q(clamp(x,41,679)),y:Q(clamp(y,185,1029))}),sun={x:360,y:607};
 const add=(a,x,y)=>loc(a.x+x,a.y+y);
 function toward(a,b,d){
  const h=dist(a,b)||1;
  return add(a,(b.x-a.x)*d/h,(b.y-a.y)*d/h)
 }
 const N=15,WIN=8,BEAT=6,DELAY=24,HALO=68;
 // Each forecaster blends the pilot's inertia, home vector, nearby free stars
 // and interception. Signed coefficients allow braking, feints and flanking.
 const seeds=[[24,0,0,0],[0,24,0,0],[0,0,24,0],[0,0,0,24],[12,12,0,0],[12,0,12,0],[12,0,0,12],[0,0,0,0]];
 function genes(){return seeds.map(g=>[...g,7])}
 function spawn(who,x,y){
  const o={who,x,y,vx:0,vy:0,tail:[],bank:[],guard:0,goal:null,history:[],miles:0,combo:0};
  for(let j=0;j<=56;j++)o.history.push({...loc(x+(who?1:-1)*j*5,y+(who?-1:1)*j*4),d:-j*6.4});
  return o
 }
 function garden(seed,mode=1,initial=genes(),control='evolve'){
  const r=rng(seed),stars=[];
  // Clear first moves on both sides. Other pairs rotate together.
  for(let i=0;i<5;i++){
   let a;
   for(let n=0;n<150;n++){
    const angle=T*r(),h=150+155*r();
    a=i?loc(sun.x+h*cos(angle),sun.y+1.23*h*sin(angle)):loc(210+70*r(),745+45*r());
    if(dist(a,sun)>159&&[...stars,{x:236,y:881},{x:484,y:333}].every(z=>dist(z,a)>104))break
   }
   for(let k=0;k<2;k++)stars.push({...loc(k?720-a.x:a.x,k?1214-a.y:a.y),id:stars.length})
  }
  // Contested middle prize.
  let side=r()>.5?-1:1;
  let middle=[1,-1].flatMap(dx=>[0,62,-62].map(dy=>({x:360+side*dx*126,y:607+dy})));
  middle.sort((a,b)=>dist(b,nearest(b,stars))-dist(a,nearest(a,stars)));
  stars.push({...middle[0],id:10});
  const bots=[spawn(0,236,881),spawn(1,484,333)];
  for(const a of bots)a.tail=[11+2*a.who,12+2*a.who];
  return {seed:seed>>>0,mode,initial,control,bots,stars,comets:[],tick:0,events:[],done:false,
   ai:{pool:initial,buffer:[],queue:[],generation:0,log:[],pilot:0,guess:null,promoted:0,tests:0,loss:0,cases:0}};
 }
 function event(s,kind,p,z,count=1,ids=[]){
  s.events.push({t:s.tick,kind,p,x:Q(z.x),y:Q(z.y),count,ids:ids.slice()})
 }
 function behind(a,d){
  const h=a.history;
  for(let i=1;i<h.length;i++){
   const p=h[i-1],q=h[i];
   if(q.d<=a.miles-d){
    const u=clamp((p.d-a.miles+d)/(p.d-q.d||1),0,1);
    return {x:Q(p.x+(q.x-p.x)*u),y:Q(p.y+(q.y-p.y)*u)}
   }
  }
  const p=h.at(-1);return {x:p.x,y:p.y}
 }
 const chain=a=>a.tail.map((id,i)=>({...behind(a,77+i*46),id}));
 function nearest(a,arr){
  let best=Infinity,p=null;
  for(const z of arr){const d=d2(a,z);if(d<best){p=z;best=d}}
  return p
 }
 function basis(s,h,r){
  const reach=85,free=nearest(h,s.stars),tail=nearest(h,chain(r));
  const lead=add(h,h.vx*22,h.vy*22);
  return [lead,...[sun,free||sun,tail||r].map(z=>toward(h,z,min(reach,dist(h,z))))]
    .map(z=>[round(z.x-h.x),round(z.y-h.y)])
 }
 function project(origin,b,g){
  let x=0,y=0;
  for(let j=0;j<4;j++){x+=g[j]*b[j][0];y+=g[j]*b[j][1]}
  const scale=max(24,len(x,y)/92);
  return add(origin,x/scale,y/scale)
 }
 function train(ai,idx,seed,kind){
  const R=rng((seed^0x82cd27a3)+idx*63439),rows=ai.buffer,old=ai.pool;
  const empty=genes(),base=kind==='reset'?empty:old;
  let trials=[],rank=0;
  // 8 lineages, 12 candidates each. All use the same recent observed positions.
  for(let family=0;family<8;family++){
   const par=base[family],size=kind==='fixed'?7:par[4];
   let group=[];
   for(let j=0;j<12;j++){
    const other=floor(R()*8),g=par.slice(),mate=base[other];
    for(let k=0;k<4;k++){
     const cross=R(),delta=R()+R()-1;
     if(j===0)continue;
     if(j===1)g[k]=seeds[family][k];
     else if(kind==='random')g[k]=round(32*delta)||0;
     else g[k]=clamp(round((j>=8&&cross<.5&&kind!=='solo'?mate[k]:par[k])+delta*size*(j===11?3:1)),-32,32)||0
    }
    let err=0;
    // A moving pilot usually continues. Charge uncertain forecasts for departing
    // from inertia on a very short observation window.
    for(const r of rows){
     const v=project(r.p,r.b,g);
     err+=round(8*dist(v,r.truth)+4*dist(v,r.glide))
    }
    group.push({id:family*12+j,family,mate:j>=8&&kind!=='solo'?other:-1,g,err});
   }
   const champion=group.reduce((a,b)=>b.err<a.err?b:a);
   const gain=group[0].err-champion.err;
   champion.g[4]=kind==='fixed'?7:clamp(size+(gain>0?1:-1),3,15);
   champion.gain=gain;trials.push(champion);
   if(champion.err<trials[rank].err)rank=family
  }
  const win=trials[rank],before=min(...trials.map(z=>z.err+z.gain));
  ai.pilot=rank;ai.pool=trials.map(z=>z.g);ai.generation++;
  ai.tests+=96;
  const gain=before-win.err;
  if(gain>0)ai.promoted++;
  ai.log.push({at:idx,id:win.id+1,family:rank,mate:win.mate,g:win.g.slice(),before,after:win.err,n:rows.length,improved:gain>0})
 }
 function forecast(s){
  const a=s.ai,[h,r]=s.bots,kind=s.control;
  if(a.queue.length>=DELAY/BEAT){
   const z=a.queue.shift(),truth={x:h.x,y:h.y};
   a.loss+=d2(z.guess,truth);a.cases++;
   a.buffer.push({...z,truth,glide:project(z.p,z.b,seeds[0])});if(a.buffer.length>18)a.buffer.shift()
  }
  if(a.buffer.length>=3&&s.tick%30===0)train(a,s.tick,s.seed,kind);
  const p={x:h.x,y:h.y},b=basis(s,h,r);
  let guess=project(p,b,a.pool[a.pilot]);
  if(kind==='frozen')guess=project(p,b,s.initial[0]);
  if(kind==='inertia')guess=project(p,b,seeds[0]);
  if(kind==='mirror')guess=a.buffer.at(-1)?.truth||p;
  a.queue.push({p,b,guess});a.guess=guess;return guess
 }
 function decide(s,who=1,style='rival',pred=null){
  const a=s.bots[who],o=s.bots[1-who],enemy=chain(o),home=dist(a,sun),other=dist(o,sun);
  const near=nearest(a,s.stars),cut=nearest(a,enemy);
  const cargo=a.tail.length,wealth=a.bank.length;
  const risk=dist(o,nearest(o,chain(a))||a);
  const ahead=pred||add(o,18*o.vx,18*o.vy);
  const danger=cargo&&risk<143&&a.guard<13;
  let best=-Infinity,order={...sun,task:'bank'};
  function bid(z,v,task){if(v>best){best=v;order={...z,task}}}
  for(const z of s.stars){
   const d=dist(a,z),cluster=s.stars.filter(w=>w!==z&&dist(w,z)<148).length;
   bid(z,330-d*.87+cluster*15+clamp(dist(ahead,z)-d,-72,54)*.36,'gather')
  }
  if(style!=='gather'&&style!=='dash'){
   for(let i=0;i<enemy.length;i++){
    const z=enemy[i],dt=dist(a,z);
    const p=toward(z,ahead,min(dist(z,ahead),dt*.48));
    const prize=enemy.length-i;
    const bonus=style==='pirate'?260:0;
    if(o.guard<17&&other>75)bid(p,334+43*prize-dt*.77+bonus,'cut')
   }
   for(const z of s.comets)if(z.p!==who&&dist(z,sun)>108)bid(toward(z,sun,42),550-dist(a,z),'catch')
  }
  if(cargo){
   let goal=style==='patient'?5:style==='dash'?1:3;
   let v=245+37*cargo-home*.46+(danger?126:0);
   if(cargo>=goal||wealth+cargo>=WIN||!s.stars.length)v+=430;
   if(style==='pirate'&&cargo<4&&wealth+cargo<WIN&&s.stars.length)v-=65;
   bid(sun,v,'bank')
  }
  if(best===-Infinity)order={...toward(o,sun,84),task:'cut'};
  if(style==='camp')order={...sun,task:'wait'};
  if(style==='fixed')order={x:215,y:400,task:'wait'};
  return order
 }
 function move(a,p,auto){
  const dx=p.x-a.x,dy=p.y-a.y,n=len(dx,dy)||1;
  const speed=(3.07+min(.54,abs(a.vx*dy-a.vy*dx)/n*.13))*(auto?1.24:1);
  const f=min(speed/n,.265);
  a.vx=Q(a.vx*.71+dx*f*.29);a.vy=Q(a.vy*.71+dy*f*.29);
  const z=add(a,a.vx,a.vy);
  if(z.x===41||z.x===679)a.vx*=.3;
  if(z.y===185||z.y===1029)a.vy*=.3;
  const d=dist(a,z);
  a.x=z.x;a.y=z.y;a.miles=Q(a.miles+d);
  const h=a.history;
  if(a.miles-h[0].d>=3){h.unshift({x:a.x,y:a.y,d:a.miles});if(h.length>260)h.pop()}
  if(a.guard)a.guard--
 }
 function radius(s){return HALO+min(3,...s.bots.map(a=>a.bank.length))*9}
 function bank(s,a,ids){
  if(!ids.length)return;
  const old=radius(s);a.bank.push(...ids);event(s,'bank',a.who,sun,ids.length,ids);if(radius(s)>old)event(s,'relay',a.who,sun,radius(s)-old)
 }
 function shoot(s,a){
  const z=chain(a);if(!z.length)return;
  for(const p of z)s.comets.push({...p,p:a.who});
  event(s,'launch',a.who,a,z.length,a.tail);a.tail=[]
 }
 function tick(s,aim,rival=null){
  if(s.done)return;
  const [h,r]=s.bots;
  if(s.tick%BEAT===0){
   const P=forecast(s);
   if(s.tick%24===0||!r.goal||r.goal.task==='bank'&&!r.tail.length)r.goal=rival||decide(s,1,'rival',P)
  }
  s.tick++;
  for(const a of s.bots){
   const g=a.who===0?aim:rival||a.goal;
   const home=!g||g.task==='bank';
   if(home&&s.mode===2&&a.tail.length)shoot(s,a);
   const p=home?s.mode===1||g?sun:a:g;
   move(a,p,home&&s.mode===1)
  }
  for(let i=s.stars.length-1;i>=0;i--){
   const z=s.stars[i],u=d2(h,z),v=d2(r,z);
   if(min(u,v)>46**2)continue;
   const a=u===v?s.bots[(z.id+s.seed)%2]:u<v?h:r;
   a.tail.push(z.id);s.stars.splice(i,1);event(s,'take',a.who,z,1,[z.id])
  }
  // Resolve from one snapshot. Neither newly acquired tail can be stolen in this tick.
  const gate=radius(s);
  const cuts=s.bots.map((a,p)=>{
   const b=s.bots[1-p];
   if(b.guard||!b.tail.length||dist(b,sun)<gate||dist(a,sun)<gate)return null;
   const tail=chain(b),k=tail.findIndex(z=>dist(z,sun)>gate+8&&d2(a,z)<43**2);
   return k<0?null:{k,z:tail[k],a,b}
  });
  for(const q of cuts)if(q)q.ids=q.b.tail.splice(q.k);
  for(const q of cuts)if(q){
   q.a.tail.push(...q.ids);q.a.guard=33;event(s,'steal',q.a.who,q.z,q.ids.length,q.ids)
  }
  for(const a of s.bots)if(a.tail.length&&dist(a,sun)<gate){bank(s,a,a.tail);a.tail=[]}
  for(let i=s.comets.length-1;i>=0;i--){
   let z=s.comets[i],a=s.bots[z.p],b=s.bots[1-z.p];
   Object.assign(z,toward(z,sun,7.2));
   if(dist(z,sun)<HALO)bank(s,a,[z.id]);
   else if(dist(z,sun)>104&&dist(b,z)<38){b.tail.push(z.id);event(s,'steal',b.who,z,1,[z.id])}
   else continue;
   s.comets.splice(i,1)
  }
  if(h.bank.length>=WIN||r.bank.length>=WIN){
   s.done=true;s.win=h.bank.length>=WIN;event(s,'end',s.win?0:1,sun)
  }
 }
 return {N,WIN,sun,radius,HALO,Q,rng,clamp,loc,dist,chain,behind,genes,garden,decide,tick,project,train}
}
if(typeof module!=='undefined')module.exports=Heist;
