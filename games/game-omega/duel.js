// Beat My Echo Ω · deterministic, renderer-free duel rules
function Duel(){
 'use strict';
 const {sin,cos,atan2,hypot,abs,round,min,max,floor,PI}=Math,TAU=2*PI;
 const bound=(v,a,b)=>max(a,min(b,v)),dist=(p,q)=>hypot(p.x-q.x,p.y-q.y);
 const at=(c,a,r)=>({x:c.x+cos(a)*r,y:c.y+sin(a)*r});
 const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 function random(seed){let z=seed>>>0;return ()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296)}
 function has(p,v){
  let odd=false,b=p.at(-1);
  for(const a of p){
   if((b.y>v.y)!==(a.y>v.y)&&v.x<(a.x-b.x)*(v.y-b.y)/(a.y-b.y)+b.x)odd=!odd;
   b=a
  }
  return odd
 }
 function length(p){return p.reduce((n,v,i)=>n+dist(v,p[(i+1)%p.length]),0)}
 function winding(p){
  const a=p.reduce((n,v,i)=>{let w=p[(i+1)%p.length];return n+v.x*w.y-v.y*w.x},0);return a<0?-1:1
 }
 const chars='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
 function code(seed,g){
  const values=[...g.r,g.hand<0?1:0,g.reach,g.speed,g.side,g.crown,g.cut,g.n];
  return 'e1.'+(seed>>>0).toString(36)+'.'+values.map(v=>chars[v]).join('')
 }
 function parse(str){
  if(typeof str!=='string'||!/^e1\.[0-9a-z]{1,7}\.[0-9a-zA-Z_-]{19}$/.test(str))return null;
  let [,id,p]=str.split('.'),seed=parseInt(id,36),v=Array.from(p,x=>chars.indexOf(x)),r=v.slice(0,12);
  if(seed>4294967295||r.some(q=>q<6||q>30)||v[12]>1||v[13]<6||v[13]>30||v.slice(14,18).some(q=>q>30)||!v[18])return null;
  const g={r,hand:v[12]?-1:1,reach:v[13],speed:v[14],side:v[15],crown:v[16],cut:v[17],n:v[18]};
  return code(seed,g)===str?{seed,g}:null
 }
 function imprint(p,hit,secs,steal){
  const center={x:0,y:0};let sum=0;
  for(let i=0;i<p.length;i++){
   const v=p[i],w=p[(i+1)%p.length],d=dist(v,w);sum+=d;
   center.x+=(v.x+w.x)*d/2;center.y+=(v.y+w.y)*d/2
  }
  center.x/=sum;center.y/=sum;
  // The support function samples the silhouette independently of input frequency.
  const raw=list(12,i=>max(...p.map(v=>(v.x-center.x)*cos(i*TAU/12)+(v.y-center.y)*sin(i*TAU/12))));
  const size=max(1,raw.reduce((a,b)=>a+b,0)/12);
  return {r:raw.map(q=>bound(round(16*q/size),6,30)),hand:winding(p),
   reach:bound(round(size/5),6,30),speed:bound(round(34-secs*14),0,30),
   side:bound(round(center.x/24),0,30),crown:hit.some(v=>v.crown)?30:0,cut:steal?30:0,n:1}
 }
 function teach(g,a){
  if(!g)return a;
  const blend=(x,y)=>round(.60*x+.40*y);
  return {r:g.r.map((v,i)=>blend(v,a.r[i])),hand:a.hand,reach:blend(g.reach,a.reach),
   speed:blend(g.speed,a.speed),side:blend(g.side,a.side),crown:blend(g.crown,a.crown),cut:blend(g.cut,a.cut),n:min(63,g.n+1)}
 }
 const hatch={x:360,y:486};
 function intro(){
  return list(3,i=>({...at(hatch,-PI/2+TAU*i/3,65),id:i,crown:false}))
 }
 const limit=1060,seconds=24;
 function inspect(path,stars,mines){
  const len=length(path);
  if(path.length<3||len<74)return {error:'short',len,hit:[]};
  const hit=stars.filter(v=>has(path,v));
  const mine=mines.find(m=>has(path,m));
  return {len,hit,mine,error:len>limit?'long':mine?'trap':!hit.length?'empty':''}
 }
 function arena(seed,g,incoming=null){
  const rand=random(seed),nodes=list(9,i=>({x:145+(i%3)*215+rand()*18-9,y:148+floor(i/3)*249+rand()*24-12,i,phase:rand()*TAU}));
  const stars=nodes.flatMap((n,i)=>list(2+(i%2===0?1:0),k=>({id:i*3+k,i,theta:n.phase+TAU*k/(i%2===0?3:2),radius:32+rand()*21,wait:0,crown:false})));
  const mines=list(4,i=>({x:251+(i%2)*218+rand()*34-17,y:270+floor(i/2)*255+rand()*38-19,phase:TAU*rand()}));
  return {seed,stars,nodes,mines,genes:g,visitor:incoming,learner:incoming||g,t:0,seconds,turn:0,ai:null,last:0,
  me:0,them:0,flips:0,streak:0,peak:0,claimed:0,miss:0,moves:0,freeze:0,ready:0,events:[],lessons:[],nextCrown:0,crown:-1,over:false}
 }
 const active=s=>s.stars.filter(v=>v.wait<=s.t);
 function updateSky(s){
  for(const v of s.stars){
   const n=s.nodes[v.i],w=s.t*.68+n.phase;
   const a=v.theta+(v.i%2?-1:1)*s.t*.34;
   v.x=n.x+cos(a)*v.radius+sin(w)*14;
   v.y=n.y+sin(a)*v.radius+cos(w*1.24)*21;
   v.crown=v.id===s.crown;
  }
  for(const m of s.mines){m.px=m.x+sin(m.phase+s.t*.72)*22;m.py=m.y+cos(s.t*.83+m.phase)*30}
  if(s.t>=s.nextCrown){
   const eligible=active(s);
   if(eligible.length){const i=floor(random(s.seed+2789*floor(s.t*5)+7853)()*eligible.length);
    s.crown=eligible[i].id;s.nextCrown=s.t+4;for(const v of s.stars)v.crown=v.id===s.crown}
  }
 }
 const thorns=s=>s.mines.map(m=>({x:m.px,y:m.py}));
 function outline(g,c,r,rot=0){
  return list(36,i=>{const a=i*g.hand*TAU/36+rot;
   const j=(i*g.hand+36)%36,q=floor(j/3),u=j%3/3;
   return at(c,a,r*(.32+.68*((1-u)*g.r[q]+u*g.r[(q+1)%12])/16))
  })
 }
 function plan(s,wing=false){
  const other=wing?s.ai:s.wing, g=wing?(s.mirror||s.learner):s.learner,visible=active(s).filter(v=>!other?.ids.includes(v.id)),spots=thorns(s),rnd=random(s.seed+991*s.turn);
  const target=65+g.reach*2.25;
  let best=null,trialCount=0;
  const candidates=s.nodes.slice();
  for(let j=0;j<6;j++){
   const ix=floor(rnd()*6),i=ix+floor(ix/2),a=s.nodes[i],b=s.nodes[i+1];
   candidates.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2+42*rnd()-21,i:9+j})
  }
  for(const c of candidates){
   for(const r of [71,target,136]){
    const p=outline(g,c,r,c.i>8?(rnd()-.5)*1.4:0);
    const test=inspect(p,visible,spots);trialCount++;
    if(test.error)continue;
    const ids=test.hit.map(v=>v.id);
    const royal=ids.includes(s.crown);
    const score=ids.length*11+royal*(11+g.crown*.92)-abs(c.x/24-g.side)*.42-abs(r-target)*.13
     +rnd()*5+(s.previous&&dist(c,s.previous)<168?g.cut*.4:0);
    if(!best||score>best.score)best={p,ids,score,c:{x:c.x,y:c.y}}
   }
  }
  if(!best&&visible.length){
   const v=visible[0],p=outline(g,v,29);if(!inspect(p,visible,spots).error)best={p,ids:[v.id],score:0,c:{x:v.x,y:v.y}}
  }
  if(!best)return null;
  const duration=bound(3.28-.041*s.t-.022*g.speed-.007*g.cut+(wing?.3:0),1.65,3.25);
  return {...best,start:s.t,end:s.t+duration,trialCount}
 }
 function post(s,k,p,points=0,path=null){s.events.push({k,x:p.x,y:p.y,points,path,t:s.t});if(s.events.length>18)s.events.shift()}
 function take(s,hit){
  for(const v of hit){
   v.wait=s.t+3.15+((v.id*11)%5)*.19;
   if(v.crown){s.nextCrown=s.t+.55;s.crown=-1}
  }
  return hit.reduce((n,v)=>n+(v.crown?30:10),0)+max(0,hit.length-2)*5
 }
 function stroke(s,p,time){
  if(s.over||s.t<s.ready)return {error:'rest'};
  const z=inspect(p,active(s),thorns(s));
  if(z.error){
   s.miss++;s.streak=0;s.ready=s.t+(z.mine?.48:.13);
   post(s,z.error,z.mine||p.at(-1)||hatch,0,p);return z
  }
  const center={x:z.hit.reduce((a,b)=>a+b.x,0)/z.hit.length,y:z.hit.reduce((a,b)=>a+b.y,0)/z.hit.length};
  const target=[s.ai,s.wing].find(a=>a&&a.end-s.t<=.6&&z.hit.some(v=>a.ids.includes(v.id)));
  const steal=!!target;
  s.streak=(s.t-s.last<2.7?s.streak:0)+1;s.peak=max(s.peak,s.streak);s.last=s.t;
  s.genes=teach(s.genes,imprint(p,z.hit,time,steal));
  // A visitor faces the transmitted pupil. New learning still trains the next challenger.
  if(!s.visitor)s.learner=s.genes;
  const points=(take(s,z.hit)+min(s.streak-1,4)*3+(steal?20:0))*(s.t>=18?2:1);
  s.moves++;s.claimed+=z.hit.length;s.me+=points;s.previous=center;s.ready=s.t+.21;
  if(steal){s.flips++;if(target===s.ai){s.ai=null;s.freeze=s.t+.25}else{s.wing=null;s.waitWing=s.t+.25}}
  s.lessons.push({t:round(s.t*100),code:code(s.seed,s.genes),points,steal});
  post(s,steal?'steal':z.hit.some(v=>v.crown)?'crown':'score',center,points,p);
  return {...z,points,steal}
 }
 function tick(s,dt){
  if(s.over)return;
  s.t=min(seconds,s.t+dt);updateSky(s);
  if(s.t>=11&&!s.mirror){
   const g=s.learner;
   s.mirror={...g,side:30-g.side,r:g.r.slice(3).concat(g.r.slice(0,3)),hand:-g.hand};
   s.waitWing=s.t+.24;post(s,'twin',{x:360,y:405})
  }
  for(const key of ['ai','wing']){
  const a=s[key];
  if(a&&a.end<=s.t){
   // Telegraph locks the target ids. Stars that leave the outline escape.
   const hit=active(s).filter(v=>a.ids.includes(v.id)&&has(a.p,v));
   const caught=thorns(s).some(v=>has(a.p,v));
   const points=caught||!hit.length?0:take(s,hit)*(s.t>=18?2:1);
   s.them+=points;post(s,points?'echo':'evade',a.c,points,a.p);s[key]=null;if(key==='ai')s.freeze=s.t+.18;else s.waitWing=s.t+.18;
  }
  }
  if(s.t>=seconds){s.over=true;return}
  if(!s.ai&&s.t>=s.freeze){s.turn++;s.ai=plan(s);if(!s.ai)s.freeze=s.t+.24}
  if(s.mirror&&!s.wing&&s.t>=s.waitWing){s.turn++;s.wing=plan(s,true);if(!s.wing)s.waitWing=s.t+.24}
 }
 function tier(g){return g.cut>=9?3:g.crown>=10?2:g.reach>=20?1:0}
 return {TAU,at,dist,list,bound,random,has,winding,inspect,outline,imprint,teach,active,thorns,code,parse,arena,tick,stroke,plan,limit,seconds,intro,hatch,tier}
}
if(typeof module!=='undefined'&&module.exports)module.exports=Duel;
