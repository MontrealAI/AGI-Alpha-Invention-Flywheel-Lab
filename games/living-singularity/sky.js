// Living Singularity · fixed 24 Hz simulation. Coordinates are logical, never device pixels.
function Sky(){
 'use strict';
 const {sin,cos,atan2,abs,hypot,min,max,floor,ceil,round,PI}=Math,T=2*PI,HZ=24,STEP=36,END=504;
 const clamp=(x,l,h)=>min(h,max(l,x)),rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const Q=x=>round(x*1024)/1024,pt=(x,y)=>({x:Q(x),y:Q(y)}),copy=p=>pt(p.x,p.y),at=(o,a,r)=>pt(o.x+r*cos(a),o.y+r*sin(a));
 const d=(a,b)=>hypot(a.x-b.x,a.y-b.y),mix=(a,b,f)=>pt(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);
 const start=pt(360,942),core=pt(360,532),range=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const dir=(o,p)=>atan2(p.y-o.y,p.x-o.x),wrap=x=>atan2(sin(x),cos(x));
 // Angular rules 0…48 in units of 0.001 radians/tick. Each of two orbit colours has its own climate.
 const memory=()=>[24,24,0,0],bank=m=>m.slice(),valid=m=>Array.isArray(m)&&m.length===4&&m.every(n=>Number.isInteger(n)&&n>=0&&n<=48);
 function rates(family){
  const r=rng(Math.imul(family,3671713)^0x4f3324ba);
  return [4+floor(39*r()),4+floor(39*r())]
 }
 function bot(id,p,from,gen,mem){
  return {id,x:p.x,y:p.y,from,gen,mem:bank(mem),self:memory(),body:[],trail:[copy(p)],plan:null,lock:null,earned:0,wins:0,
   births:0,clock:0,last:-1,role:id%2,threshold:4,ink:[],fast:0,fuel:0,maxFuel:0,locked:null,wait:0}
 }
 const port=(a,j,t)=>at(a,a.angle+j*PI+a.spin*t,a.r);
 function add(s,p,source){
  const k=s.food.length;
  s.food.push({...p,id:k,owner:-1,source})
 }
 function world(seed=341,climate=seed,prior=memory(),rule=0,policy='learn',duration=END){
  if(!valid(prior))throw Error('Bad memory');
  seed=seed>>>0;climate=climate>>>0;
  const r=rng(seed),stars=[],wind=rates(climate),pilots=[bot(0,start,-1,0,prior)];
  for(const [x,y] of [[181,811],[532,811],[554,533],[514,256],[200,256],[162,535]]){
   const id=stars.length,k=id%2;
   const u=id?x+(r()-.5)*39:x,v=id?y+(r()-.5)*42:y;
   const rate=clamp(wind[k]+floor(r()*7)-3,1,47);
   stars.push({...pt(u,v),id,k,r:id?72+floor(33*r()):72,angle:id?r()*PI:0,spin:(k?-1:1)*rate/1000,
    lit:0,who:[],type:'',ports:[]})
  }
  const s={seed,climate,prior:bank(prior),rule,policy,stars,pilots,food:[],tick:0,end:duration,wake:0,events:[],lab:[],probes:0,
   hands:0,lastInput:0,spent:0,freed:0,intent:null,held:false,done:false,dusk:0,boost:0,drift:0};
  for(const a of stars)a.ports=[port(a,0,0),port(a,1,0)];
  for(const [x,y] of [[331,906],[302,871],[272,838],[245,811],[392,912],[426,873],[464,840]])add(s,pt(x,y),-1);
  for(const a of stars)for(let i=0;i<(a.id<2?2:4);i++){
   let p;
   for(let k=0;k<60;k++){
    p=at(a,r()*T,71+r()*91);
    if(p.x>58&&p.x<662&&p.y>159&&p.y<920&&s.food.every(z=>d(p,z)>56)&&stars.every(z=>d(p,z)>59)&&d(p,core)>96)break;
    p=null
   }
   if(p)add(s,p,-1)
  }
  return s
 }
 function emit(s,e){s.events.push({t:s.tick,...e})}
 function chain(b){
  const out=[];let prev=b,want=STEP;
  for(let i=1;i<b.trail.length&&out.length<b.body.length;i++){
   let p=b.trail[i],len=d(prev,p);
   if(len<.01)continue;
   while(len>=want&&out.length<b.body.length){
    prev=mix(prev,p,want/len);out.push(prev);len=d(prev,p);want=STEP
   }
   want-=len;prev=p
  }
  while(out.length<b.body.length)out.push(copy(prev));
  return out
 }
 function move(b,p){
  const old=copy(b);b.x=p.x;b.y=p.y;
  if(d(old,b)<.02)return;
  b.facing=dir(old,b);b.trail.unshift(copy(b));b.ink.unshift(copy(b));
  if(b.ink.length>13)b.ink.length=13;
  let len=0;for(let i=1;i<b.trail.length;i++){
   len+=d(b.trail[i],b.trail[i-1]);if(len>max(320,(b.body.length+2)*STEP)){b.trail.length=i+1;break}
  }
 }
 function pieces(b){return [b,...chain(b)]}
 function covered(s){
  const list=s.pilots.map(pieces);
  for(const a of s.stars)if(!a.lit){
   a.cover=a.ports.map(p=>{
    let result=null;
    for(let i=0;i<list.length;i++){
     const parts=list[i];for(let j=0;j<parts.length;j++){
      if(abs(p.x-parts[j].x)>36||abs(p.y-parts[j].y)>36)continue;
      const gap=d(p,parts[j]);
      if(gap< (j?30:35)&&(!result||gap<result.gap))result={id:i,link:j,gap}
     }
    }
    return result
   })
  }
 }
 function release(s,b,auto=false){
  const n=b.body.length;
  if(!n)return null;
  const keep=floor(n/2),train=chain(b).slice(keep).reverse(),cargo=b.body.splice(keep).reverse(),p=train[0];
  const token=cargo.shift(),c=bot(s.pilots.length,p,b.id,b.gen+1,b.mem);
  c.body=cargo;c.trail=train;c.facing=dir(b,p);c.role=1-b.role;
  c.threshold=b.id?clamp(b.threshold+((s.seed+c.id)%3)-1,2,6):clamp(n,2,6);
  const star=s.stars.find(a=>a.lit&&n>=3&&a.who.includes(b.id)&&a.sponsor==null&&d(b,a)<=a.r+35);
  if(star){star.sponsor=c.id;s.boost++;c.home=star.id}
  c.fuel=c.maxFuel=20+96*train.length+(star?196:0)+10*s.wake;
  b.births++;b.clock=s.tick;b.earned=0;
  // A mating partner contributes its more experienced colour. No remote policy replacement.
  if(b.partner!=null&&b.partner!==b.id){
   const other=s.pilots[b.partner];
   for(let j=0;j<2;j++)if(other.mem[j+2]>c.mem[j+2]){c.mem[j]=other.mem[j];c.mem[j+2]=other.mem[j+2];c.cross=b.partner}
  }
  s.pilots.push(c);s.spent++;s.freed+=+!auto;
  emit(s,{kind:'birth',id:c.id,from:b.id,token,x:p.x,y:p.y,gen:c.gen,boost:star?.id??-1,links:c.body.length,learn:c.mem.slice(),threshold:c.threshold,other:c.cross??-1});
  return c
 }
 function collect(s){
  const root=s.pilots[0];
  for(const b of s.pilots)if(b.id&&b.fuel<=0&&b.body.length&&d(b,root)<39){
   const keys=b.body.splice(0);
   root.body.push(...keys);emit(s,{kind:'gift',from:b.id,id:0,x:b.x,y:b.y,keys})
  }
  for(const z of s.food)if(z.owner<0){
   let winner=null,best=32;
   for(const b of s.pilots){
    const dd=d(b,z);if(dd<best&&(!b.id||b.fuel>0)){best=dd;winner=b}
   }
   if(!winner)continue;
   const b=winner;z.owner=b.id;b.earned++;b.body.push(z.id);if(b.id)b.fuel=min(b.maxFuel+120,b.fuel+43);
   emit(s,{kind:'food',id:b.id,key:z.id,x:z.x,y:z.y,n:b.body.length});
  }
 }
 const speed=(b,s)=>b.id?10+min(3,s.wake)*.8+(b.fast>0?1.6:0):max(10.5,17-.45*b.body.length);
 // Predict one fixed-bearing run, adjusting predicted time of flight consistently.
 function forecast(o,a,j,t,v,g){
  let dt=0,p=port(a,j,t),lead=(a.k?-1:1)*g/1000;
  for(let i=0;i<4;i++){dt=max(1,ceil(d(o,p)/v));p=at(a,a.angle+j*PI+a.spin*t+lead*dt,a.r)}
  return {p,dt:max(1,ceil(d(o,p)/v))}
 }
 function probe(o,a,j,t,v,g){
  const z=forecast(o,a,j,t,v,g),q=port(a,j,t+z.dt),miss=d(q,z.p);
  return {...z,g,miss:Q(miss),hit:miss<35,error:Q(wrap(dir(a,q)-dir(a,z.p))*(a.k?-1:1))}
 }
 function seek(o,a,j,t,v,m,kind='learn',roll=0,all=false){
  const seen=[],rand=rng(roll),prior=m[a.k],radius=m[a.k+2]?4:13;
  function test(g){
   g=clamp(round(g),0,48);
   if(seen.some(x=>x.g===g)){
    let h=1;while(seen.some(x=>x.g===g+h)&&seen.some(x=>x.g===g-h))h++;
    g=range(49,i=>i).filter(k=>!seen.some(x=>x.g===k)).sort((x,y)=>abs(x-g)-abs(y-g))[0]
   }
   seen.push(probe(o,a,j,t,v,g))
  }
  const rank=(x,y)=>x.miss-y.miss||x.dt-y.dt;
  if(kind==='oracle'){for(let i=0;i<49;i++)test(i)}
  else if(kind==='single'||kind==='fixed')test(kind==='single'?prior:24);
  else if(kind==='random'){for(let i=0;i<3;i++)test(rand()*48)}
  else if(kind==='grid'){test(8);test(24);test(40)}
  else if(['learn','slope','self','frozen'].includes(kind)){
   // One scan is included. Additional prediction probes cost real range.
   // Reuse an inherited rate only for a matching class of star.
   test(kind==='slope'?24:prior);
   for(let i=1;i<3;i++){
    const z=seen.slice().sort(rank)[0];
    if(!all&&z.miss<=9)break;
    test(z.g+1000*z.error/z.dt)
   }
  }else{
   const start=kind==='reset'||kind==='direct'?24:prior;
   test(start);
   if(kind==='direct'){
    test(seen[0].error<0?11:37);const z=seen.slice().sort(rank)[0];
    test(z.g+Math.sign(z.error)*6)
   }else{
    const r=kind==='reset'||kind==='wide'?13:radius;
    test(start+Math.sign(seen[0].error||1)*r);
    const z=seen.slice().sort(rank)[0];test(z.g+Math.sign(z.error||1)*max(1,round(r*.44)))
   }
  }
  const best=seen.slice().sort(rank)[0];return {...best,tried:seen.map(x=>[x.g,x.miss])}
 }
 function remember(b,plan,t){
  if(!plan.learn||t<=plan.start)return;
  const a=plan.a,j=a.k,dt=t-plan.start;
  const rate=abs(wrap(dir(a,a.ports[plan.j])-plan.before)/dt*1000);
  for(const u of [b.mem,b.self]){
   const weight=min(3,u[2+j]);u[j]=clamp(round((u[j]*weight+rate)/(weight+1)),0,48);
   u[2+j]=min(48,u[2+j]+1)
  }
 }
 function docks(b,a){
  const j=d(b,a.ports[0])<d(b,a.ports[1])?0:1;return [j,d(b,a.ports[j])]
 }
 function decide(s,b){
  const unset=s.stars.filter(a=>!a.lit);
  if(!unset.length)return null;
  const todo=[];
  for(const a of unset){
   const [j,gap]=docks(b,a),near=a.cover||[null,null];
   const need=ceil((2*a.r-50)/STEP);
   let idx=j,cost=gap,task='span';
   const on=near.findIndex(v=>v&&v.id===b.id),them=near.findIndex(v=>v&&v.id!==b.id);
   const claims=s.pilots.filter(q=>q.id!==b.id&&q.plan?.a===a);
   if(them!==-1){
    idx=1-them;cost=d(b,a.ports[idx])-220;task='help'
   }else if(on>=0&&b.body.length>=need){
    idx=1-on;cost=-390;task='cross'
   }else if(claims.length){
    idx=1-claims[0].plan.j;cost=d(b,a.ports[idx])-104;task='relay'
   }else if(b.body.length<need)continue;
   if(claims.some(c=>c.plan.j===idx))cost+=440;
   todo.push({a,j:idx,cost,task})
  }
  for(const food of s.food)if(food.owner<0){
   let cost=d(b,food)+(b.body.length>=b.threshold?176:0)+(b.role?0:35);
   if(s.pilots.some(q=>q.id!==b.id&&q.plan?.food===food))cost+=212;
   todo.push({food,cost,task:'grow'})
  }
  if(!todo.length){
   for(const a of unset){let [j,cost]=docks(b,a);todo.push({a,j,cost,task:'hold'})}
  }
  todo.sort((a,b)=>a.cost-b.cost);
  const choice=todo[0];if(!choice)return null;
  if(choice.food)return {...choice,p:copy(choice.food)};
  const prior=s.policy==='self'?b.self:s.policy==='frozen'?s.prior:b.mem;
  const {a,j}=choice,spd=speed(b,s),trial=seek(b,a,j,s.tick-1,spd,prior,s.policy,s.seed^s.tick*163+b.id);
  const log={id:b.id,gen:b.gen,t:s.tick-1,star:a.id,j,o:copy(b),v:spd,task:choice.task,prior:prior.slice(),own:b.self.slice(),g:trial.g,tries:trial.tried,eta:trial.dt};
  s.lab.push(log);s.probes+=trial.tried.length;
  const price=Math.min(b.fuel,(trial.tried.length-1)*9);
  b.fuel=Q(b.fuel-price);log.price=price;
  return {...choice,p:trial.p,spd,start:s.tick-1,before:dir(a,port(a,j,s.tick-1)),learn:true,log}
 }
 function autoStep(s,b){
  if(b.fuel<=0)return;
  if(b.wait&&s.tick<b.wait)return;
  if(b.plan&&(b.plan.a?.lit||b.plan.food?.owner>=0))b.plan=null;
  if(!b.plan)b.plan=decide(s,b);
  const p=b.plan;if(!p)return;
  const v=min(b.fuel,p.spd||speed(b,s)),len=d(b,p.p);
  move(b,len<=v?p.p:mix(b,p.p,v/len));
  b.fuel=Q(max(0,b.fuel-min(v,len)));
  if(b.fuel===0){emit(s,{kind:'dock',id:b.id,x:b.x,y:b.y});b.plan=null;if(len>v+.01)return}
  if(len<=v+.01){
   if(p.a){
    remember(b,p,s.tick);
    Object.assign(p.log,{miss:Q(d(b,p.a.ports[p.j])),after:b.mem.slice()});
    if(p.task==='hold'||p.task==='relay'&&b.body.length<3)b.wait=s.tick+10
   }
   b.plan=null
  }
 }
 function light(s,a,who,type){
  if(a.lit)return;
  a.lit=s.tick;a.type=type;a.who=[...new Set(who)];s.wake++;
  for(const id of a.who){
   const b=s.pilots[id];b.wins++;b.fast=64;if(id)b.fuel+=97;
   if(a.who.length>1)b.partner=a.who.find(k=>k!==id)
  }
  emit(s,{kind:'sun',star:a.id,x:a.x,y:a.y,who:a.who,type});
  for(let i=0;i<4;i++)add(s,at(a,a.angle+T/4*i+.6,a.r*.87),a.id);
  for(const id of a.who){
   const b=s.pilots[id];
   if(b.id&&b.body.length>=max(2,b.threshold-1)&&b.earned>=1)release(s,b,true)
  }
 }
 function apply(s,input){
  const b=s.pilots[0];
  if(input){
   if(input[0]===1){
    const p=pt(clamp(input[1],26,694),clamp(input[2],132,963));
    if(!s.held){s.hands++;b.observation=s.stars.map(a=>dir(a,a.ports[0]));b.since=s.tick}
    s.held=true;s.lastInput=s.tick;
    s.intent=p
   }else if(input[0]===2&&s.held){
    s.held=false;s.lastInput=s.tick;
    if(s.tick-b.since>=4){
     for(const a of s.stars)if(!a.lit&&d(b,a)<a.r+54)remember(b,{learn:true,a,j:0,start:b.since,before:b.observation[a.id]},s.tick)
    }
    release(s,b);s.intent=null
   }
  }
  const p=s.intent;
  if(p){const gap=d(b,p),v=speed(b,s);move(b,gap<=v?p:mix(b,p,v/gap))}
 }
 function tick(s,input){
  if(s.done)return;
  s.tick++;
  for(const a of s.stars)if(!a.lit)a.ports=[port(a,0,s.tick),port(a,1,s.tick)];
  for(const b of s.pilots)if(b.fast)b.fast--;
  apply(s,input);if(s.pilots.length>1)covered(s);
  const count=s.pilots.length;
  for(let i=1;i<count;i++)autoStep(s,s.pilots[i]);
  collect(s);covered(s);
  for(const a of s.stars)if(!a.lit){
   for(const b of s.pilots){
    const h=b.locked;
    if(h&&h.star===a.id&&h.until>=s.tick&&!a.cover[h.j]&&b.body.length>=2)a.cover[h.j]={id:b.id,link:-1,gap:0}
   }
   for(let j=0;j<2;j++){
    const u=a.cover[j];
    if(u&&u.link===0){
     const b=s.pilots[u.id];
     if(b.body.length>=2)b.locked={star:a.id,j,until:s.tick+Math.min(22,Math.floor(b.body.length*2.7))}
    }
   }
   if(!a.cover.every(Boolean))continue;
   const ids=a.cover.map(v=>v.id);if(s.rule===1&&ids.every(id=>id===0))continue;light(s,a,ids,ids[0]===ids[1]?'bridge':'duet')
  }
  if(s.wake===6||s.tick>=s.end){s.done=true;s.dusk=s.tick;emit(s,{kind:s.wake===6?'win':'rest',x:360,y:532})}
 }
 function outcome(s){
  const lit=s.stars.filter(a=>a.lit);
  return {suns:s.wake,duets:lit.filter(a=>a.who.length>1).length,solo:lit.filter(a=>!a.who.includes(0)).length,
   heads:s.pilots.length,depth:max(...s.pilots.map(b=>b.gen)),born:s.spent,cells:s.food.filter(z=>z.owner>=0).length,steps:s.tick,won:s.wake===6}
 }
 return {T,HZ,STEP,END,start,core,clamp,pt,Q,d,dir,at,copy,mix,range,wrap,rng,memory,valid,world,tick,port,pieces,chain,probe,seek,forecast,rates,remember,speed,outcome,move,light,collect,release,covered,apply}
}
if(typeof module!=='undefined')module.exports=Sky;
