// GAME Ω VII. The same physics, contests and proposals drive play and measurement.
function Singularity(D){
 'use strict';
 const {clamp,finger,ray,rng,list,Y,N}=D,{min,max,abs,floor,round,hypot}=Math;
 const FLEET=224,TURNS=7,COST=48,ARC=280,NEAR=36;
 const int=(r,n)=>floor(r()*n),choose=(r,a)=>a[int(r,a.length)];
 const yard=(x,y)=>finger(x,y);
 function sky(seed,index=0){
  // Related skies retain landmarks, never the exact coordinates. Each pair changes orientation.
  const a=rng(seed+floor(index/2)*7919),r=rng((seed^0xab578d)+index*19507),flip=(index%2)===1;
  const mirror=x=>flip?720-x:x,core={x:mirror(276+168*a()),y:482+90*a()};
  const stars=list(16,id=>{
   let x=98+(id%2)*292+a()*220,y=842-81*floor(id/2)+a()*20;
   if(flip){x+=r()*44-22;y+=r()*18-9}
   if(hypot(x-(flip?720-core.x:core.x),y-core.y)<93)x=(flip?720-core.x:core.x)+(id%2?1:-1)*96;
   return {id,x:round(mirror(x)),y:round(y),value:2}
  });
  const pair=[4+2*int(a,2),11+int(a,2)*2];if(a()<.5){pair[0]++;pair[1]--}
  for(const id of pair)stars[id].twin=true;
  const crown=choose(a,[8,9,14,15]);stars[crown].value=6;
  const gravity=.45+1.52*a();
  return {stars,core,gravity,crown,pair,flip,seed,index}
 }
 function fly(v,aim,battery=1040){
  const s=ray(v,aim,3),times=new Float64Array(16).fill(Infinity);let mask=0,raw=0,bank=0,end=N;
  for(let i=1;i<=N;i++){
   const p=s.path[i];if(p.d>battery){end=i-1;break}
   if(p.hit)bank++
  }
  // Shortest arrival on the live polyline. Contacts past the fuel limit cannot score.
  for(const z of v.stars){
   const h=round((Y-z.y)/10);
   for(let i=max(1,h-4);i<=min(end,h+4);i++){
    const p=s.path[i-1],q=s.path[i],dx=q.x-p.x,dy=-10;
    const t=clamp(((z.x-p.x)*dx+(z.y-p.y)*dy)/(dx*dx+100),0,1);
    if((p.x+t*dx-z.x)**2+(p.y+t*dy-z.y)**2<=NEAR*NEAR){
     times[z.id]=round(p.d+t*(q.d-p.d));raw+=z.value;mask|=1<<z.id;break
    }
   }
  }
  const gates=+isFinite(times[v.pair[0]])+2*+isFinite(times[v.pair[1]]);
  const family=bank?(bank>1?2:1):gates?3:0;
  return {...s,end,bank,raw,times,mask,gates,family,bin:family*2+(aim.x>=360?1:0)}
 }
 // Gold points, violet points and constructions are separate ledgers.
 // Earn a physical exchange of trajectories by arriving first at a clear crossing.
 function bridge(a,b){
  let gap=0;
  for(let i=1;i<=min(a.end,b.end);i++){
   const x=a.path[i].x-b.path[i].x,l=a.path[i-1].x-b.path[i-1].x;
   gap=max(gap,abs(l));
   if(x*l>0||gap<52||abs(x-l)<2.5||i<12)continue;
   const t=clamp(l/(l-x),0,1);
   const A=a.path[i-1],B=b.path[i-1],at=A.d+t*(a.path[i].d-A.d),bt=B.d+t*(b.path[i].d-B.d);
   if(bt-at>=8&&bt-at<=145&&i<63)return {x:A.x+t*(a.path[i].x-A.x),y:A.y-10*t,i,at,bt}
   gap=0
  }
  return null
 }
 function meet(v,a,b,detail=true,switchOn=true){
  const cut=switchOn?bridge(a,b):null;
  let you=0,them=0,count=0,split=0,marks=0,events=detail?[]:null;
  for(const z of v.stars){
   let t=a.times[z.id],u=b.times[z.id];
   // Custody of the two beams changes at the knot. Fuel and timing travel with each beam.
   if(cut){
    const f=t<=cut.at?t:Infinity,g=u<=cut.bt?u:Infinity;
    const h=t>cut.at?t:Infinity,j=u>cut.bt?u:Infinity;
    t=min(f,j);u=min(g,h)
   }
   if(!isFinite(min(t,u)))continue;
   const side=abs(t-u)<=6?0:t<u?1:-1;
   const mine=side===0?z.value/2:side>0?z.value:0;
   you+=mine;them+=z.value-mine;count++;
   if(z.twin){split+=side;marks+=abs(side)}
   if(events)events.push({id:z.id,side,t:min(t,u),mine,other:z.value-mine})
  }
  const link=marks===2&&split===0;
  if(events)events.sort((x,y)=>x.t-y.t||x.id-y.id);
  return {you,them,count,link,events,cut}
 }
 const copy=g=>[...g];
 // A policy addresses a landmark, with lateral and vertical offsets in the field's frame.
 function target(v,g){
  const z=v.stars[g[0]];
  return yard(z.x+(v.flip?-1:1)*g[1],z.y+g[2])
 }
 function imprint(v,p){
  let best=1e7,which;
  for(const z of v.stars){const d=(p.x-z.x)**2+(p.y-z.y)**2;if(d<best){which=z;best=d}}
  return [which.id,(v.flip?-1:1)*(p.x-which.x),p.y-which.y]
 }
 const ops=['scatter','anchor','slide','tune','splice','mirror','tutor','leap','sunshot','thread'];
 const fresh=()=>({pool:[],rates:[9,12,12,14,9,8,9,10,10,10],tutor:null,gen:0});
 const simple=g=>g?g.join(','):'';
 function variation(op,a,b,teacher,r,v){
  const n=(s)=>round((r()+r()-1)*s);
  switch(op){
   case 0:return imprint(v,yard(48+624*r(),240+635*r()));
   case 1:return [int(r,16),0,0];
   case 2:return [a[0],a[1]+n(90),a[2]+n(46)];
   case 3:return [a[0],a[1]+n(21),a[2]+n(17)];
   case 4:return [a[0],b[1],r()<.5?b[2]:a[2]];
   case 5:return [a[0]^1,-a[1],a[2]];
   case 6:{const t=teacher||b;return [t[0],t[1]+n(42),t[2]+n(24)]}
   case 8:return [v.crown,n(62),n(46)];
   case 9:{
    // Put the hand on a line through a lower star and the prize.
    const h=v.stars[int(r,v.crown)],c=v.stars[v.crown];
    const f=clamp((c.y-h.y)/(c.y-Y),0,1);
    return imprint(v,yard(.52*h.x+.48*(f*360+(1-f)*c.x)+n(29),h.y+n(24)))
   }
   default:return [(a[0]+choose(r,[2,4,12,14]))%16,a[1]+n(50),a[2]]
  }
 }
 function lottery(r,w){let a=r()*w.reduce((x,y)=>x+y,0);for(let i=0;i<w.length;i++)if((a-=w[i])<0)return i;return 0}
 const serialize=g=>[g[0],clamp(g[1],-670,670),clamp(g[2],-670,670)];
 function learn(v,brain,battery=1040,kind='learn',budget=FLEET,keys={}){
  const r=rng((v.seed^0x2beb43a1)+v.index*31571+(keys.salt||0));
  const pool=brain.pool,prior=brain.tutor,init=fresh().rates;
  // Same operators and number of scored paths for adapted and reset.
  const weights=kind==='reset'?init:brain.rates;
  const cells=new Array(8),agents=[],used=ops.map(()=>0),gain=ops.map(()=>0);
  let champ=null,old=null;
  const predict=prior?fly(v,target(v,prior),battery):null;
  function evaluate(g,op,p1,p2,exact){
   const aim=exact||target(v,g),flyer=fly(v,aim,battery),forecast=predict?meet(v,predict,flyer,false):null;
   const val=flyer.raw*100+(forecast?(forecast.them-forecast.you)*14+(forecast.link?96:0):0)
    +(flyer.gates?22:0)-floor(flyer.d/120);
   const agent={id:agents.length,g:serialize(imprint(v,aim)),op,p1:p1?.id??-1,p2:p2?.id??-1,flyer,val};
   const bin=flyer.bin;
   if(!cells[bin]||cells[bin].val<val)cells[bin]=agent;
   if(!champ||val>champ.val)champ=agent;
   if(op===-1&&(!old||val>old.val))old=agent;
   agents.push(agent);
   if(op>=0){used[op]++;gain[op]+=val}
   return agent
  }
  const put=(g,op,p1,p2)=>evaluate(g,op,p1,p2);
  let elite=[];
  const seen=new Set();
  function commit(g,op,one,two){
   const z=target(v,g),key=z.x*1000+z.y;
   if(seen.has(key)){
    // Spend a duplicate query on a diverse offset from a landmark, never on extra flights.
    const h=[int(r,16),round(90*(r()-.5)),round(84*(r()-.5))];
    const w=target(v,h);seen.add(w.x*1000+w.y);return put(h,1);
   }
   seen.add(key);return put(g,op,one,two)
  }
  for(let i=0;i<budget;i++){
   if(kind==='replay'){const f=keys.replay?.[i%keys.replay.length]||yard(360,500);evaluate(null,0,null,null,f);continue}
   if(kind==='frozen'){put(keys.slate[i%keys.slate.length],-1);continue}
   if(kind==='static'){put([i%16,(floor(i/16)%5-2)*22,(floor(i/80)-1)*24],1);continue}
   if(kind==='random'){put(variation(0,null,null,null,r,v),0);continue}
   if(kind==='grid'){const w=Math.ceil(Math.sqrt(budget));evaluate(null,0,null,null,yard(48+(i%w+.5)*624/w,235+(floor(i/w)+.5)*670/w));continue}
   if(kind==='direct'){
    if(i<min(16,budget/3))put([i%16,0,0],1);
    else if(i<budget*.5)put(variation(0,null,null,null,r,v),0);
    else{
     if(!elite.length||i%8===0)elite=agents.slice().sort((a,b)=>b.val-a.val).slice(0,6);
     const a=choose(r,elite),op=i%3?3:2;put(variation(op,a.g,a.g,null,r,v),op,a)
    }
    continue
   }
   if(i<pool.length){put(pool[i],-1);continue}
   if(i===pool.length&&prior){put(prior,-2);continue}
   if(i<pool.length+5){put([int(r,16),0,0],1);continue}
   const live=cells.filter(Boolean);
   const a=r()<.56?champ:choose(r,live),b=choose(r,live);
   let op=lottery(r,weights);
   if(kind==='noCross'&&op===4)op=2;
   const child=variation(op,a.g,b.g,prior,r,v);
   commit(child,op,op<=1||op>=8||op===6&&prior?null:a,op===4||op===6&&!prior?b:null)
  }
  const cutoff=agents.map(a=>a.val).sort((a,b)=>b-a)[floor(budget*.20)];
  const mean=agents.reduce((sum,x)=>sum+x.val,0)/budget;
  // A child search learns the distribution of proposals that opened
  // new cells or produced distinct competitive contact patterns.
  const credit=ops.map(()=>0),bins=new Map();
  for(const a of [...agents].sort((a,b)=>b.val-a.val)){
   if(a.op<0)continue;
   const key=a.flyer.mask;
   if(bins.has(key))continue;
   bins.set(key,true);
   if(a.val>=cutoff)credit[a.op]+=1+3*(a.val>=champ.val-225);
  }
  const nextRates=weights.map((w,i)=>{
   const merit=(credit[i]+1)/(used[i]+6);
   return clamp(round(.55*w+.45*(2+51*merit)),3,42)
  });
  // Elites have all been re-evaluated. Never replace an incumbent with a worse result in its cell.
  const survivors=cells.filter(Boolean).sort((a,b)=>b.val-a.val);
  const next={pool:survivors.map(a=>copy(a.g)),rates:kind==='reset'?init:nextRates,tutor:prior,gen:brain.gen+1};
  return {agents,champ,old,forecast:predict,next,survivors,used,gain,weights,mean}
 }
 function teach(v,team,aim){
  return {...team.next,tutor:imprint(v,aim)}
 }
 function suggest(s,w){
  if(!s.rounds.length){
   const candidates=w.v.stars.map(z=>resolve(s,w,finger(z.x,z.y)));
   const score=m=>m.score.you*2-m.score.them+(m.score.link?3:0)-(m.score.cut?3:0);
   return candidates.sort((a,b)=>score(b)-score(a))[0]
  }
  return s.rounds.at(-1).better?resolve(s,w,w.hint):null
 }
 function saga(seed,initial=fresh()){
  return {seed:seed>>>0,initial,brain:initial,rounds:[],you:0,them:0,power:0,links:0,battery:1040}
 }
 const capacity=s=>min(48,s.power,s.links?48:44);
 function start(s){
  const v=sky(s.seed,s.rounds.length);
  const team=learn(v,s.brain,s.battery),enemy=team.champ.flyer;
  // Held-over routes are playable demonstrations on the next changed field.
  const previous=s.rounds.at(-1);
  const hint=previous?target(v,previous.g):null;
  return {v,team,enemy,hint}
 }
 function predict(s,w,aim){
  const shot=fly(w.v,aim,s.battery),score=meet(w.v,shot,w.enemy);
  return {shot,score}
 }
 function resolve(s,w,aim){
  const {shot,score}=predict(s,w,aim),{v,team,enemy}=w,c=team.champ,old=team.old;
  const parent=max(0,...team.agents.filter(a=>a.op===-1).map(a=>a.flyer.raw));
  const better=!!old&&c.op>=0&&enemy.raw>max(parent,shot.raw)&&!s.rounds.some(a=>simple(c.g)===simple(imprint(sky(s.seed,a.stage),a.aim)))&&simple(c.g)!==simple(s.brain.tutor);
  const taught=!!s.brain.tutor&&simple(c.g)===simple(s.brain.tutor);
  return {g:c.g,aim,shot,enemy,score,better,taught,leader:c.id,previous:parent,op:c.op,stage:v.index,source:c.p1,source2:c.p2,weights:team.weights,offspring:team.next.rates}
 }
 function settle(s,w,f){
  if(s.rounds.length!==f.stage||s.seed!==w.v.seed||s.rounds.length>=TURNS)throw Error('out of order');
  s.rounds.push(f);s.you+=f.score.you;s.them+=f.score.them;s.links+=+f.score.link;
  s.power+=f.score.count;s.battery=min(1560,1040+floor(capacity(s)/12)*55+s.links*145);
  s.brain=teach(w.v,w.team,f.aim);return s
 }
 function mix(a,b){
  let pool=[];for(let k=0;k<4;k++)for(const side of [a,b])if(side.pool[k])pool.push(copy(side.pool[k]));
  return {pool,rates:a.rates.map((z,i)=>round((z+b.rates[i])/2)),tutor:b.tutor||a.tutor,gen:0}
 }
 // A challenge contains a starting policy, seed and seven inputs. Outcomes are re-simulated.
 function pack(s){
  const b=s.initial;
  return [s.seed,b.pool,b.rates,b.tutor,s.rounds.map(z=>[z.aim.x,z.aim.y])]
 }
 const num=(x,l,h)=>Number.isInteger(x)&&x>=l&&x<=h,arr=(x,n)=>Array.isArray(x)&&x.length===n;
 function unpack(q){
  if(!arr(q,5))return null;
  const [seed,pool,rates,tutor,moves]=q;
  const valid=g=>arr(g,3)&&num(g[0],0,15)&&num(g[1],-670,670)&&num(g[2],-670,670);
  if(!num(seed,0,4294967295)||!Array.isArray(pool)||pool.length>8||!pool.every(valid)||
   !arr(rates,ops.length)||!rates.every(x=>num(x,3,48))||!(tutor===null||valid(tutor))||!arr(moves,TURNS)||
   !moves.every(m=>arr(m,2)&&num(m[0],48,672)&&num(m[1],235,905)))return null;
  return {seed,initial:{pool,rates,tutor,gen:0},moves:moves.map(m=>finger(...m))}
 }
 function replay(c){
  const s=saga(c.seed,c.initial);
  for(const aim of c.moves){const w=start(s);settle(s,w,resolve(s,w,aim))}
  return s
 }
 return {suggest,sky,fly,target,imprint,meet,learn,teach,fresh,saga,start,resolve,settle,predict,pack,unpack,replay,mix,capacity,ops,TURNS,FLEET}
}
if(typeof module!=='undefined')module.exports=Singularity;
