// First Spark. Geometry is in 720 logical units and flight time in 60 Hz ticks.
// The artwork, sound and wall clock never feed decisions back into this module.
function Spark(){
 'use strict';
 const {cos,sin,atan2,sqrt,abs,min,max,floor,round,PI}=Math,T=2*PI;
 const range=(n,f)=>Array.from({length:n},(_,j)=>f(j)),clamp=(x,a,b)=>min(b,max(a,x)),Q=x=>round(x*1024)/1024;
 const rnd=s=>()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
 const C={x:360,y:564},R=326,S=1440,front=6,N=44,origin={x:360,y:962};
 const d2=(p,q)=>(p.x-q.x)**2+(p.y-q.y)**2,dist=(p,q)=>sqrt(d2(p,q));
 const polar=(p,a,d)=>({x:Q(p.x+cos(a)*d),y:Q(p.y+sin(a)*d)});
 const dir=(p,q)=>(round(atan2(q.y-p.y,q.x-p.x)*S/T)+S)%S;
 const turn=(v,w)=>((v-w+S*1.5)%S)-S/2;
 const book=()=>Array(72).fill(0);
 const heart=z=>z.id<6,rad=z=>heart(z)?31:18;
 function garden(seed,mode=2,initial=book(),agent='evolve'){
  const rng=rnd(seed),cells=[],phase=rng()*T/6;
  for(let i=0;i<6;i++){
   let a=phase+T*i/6+rng()*.15;
   cells.push({...polar(C,a,248+rng()*35),id:i,a})
  }
  for(let i=6;i<N;i++){
   let p,best=-1;
   for(let k=0;k<72;k++){
    let z=polar(C,T*rng(),sqrt(.049+.909*rng())*297);
    const gap=min(...cells.map(v=>dist(v,z)-(heart(v)?20:0)));
    if(gap>best){best=gap;p=z}if(gap>54)break
   }
   cells.push({...p,id:i})
  }
  return {seed:seed>>>0,cells,mode,initial:initial.slice(),brain:initial.slice(),agent,
    moves:[],taken:[],flights:[],events:[],history:[],hearts:0,time:0,spent:0,checks:0,tests:0}
 }
 // Each move is an absolute heading, quantized to a quarter degree.
 function aim(p){return clamp(dir(origin,p),S*3/4-222,S*3/4+222)}
 function segment(o,v,length){
  const a=v*T/S,x=cos(a),y=sin(a),k=(o.x-C.x)*x+(o.y-C.y)*y;
  const d=-k+sqrt(max(0,k*k+R*R-d2(o,C)));
  return polar(o,a,min(length,max(0,d)))
 }
 function road(o,v,reach,mode){
  const p=segment(o,v,reach);
  if(!mode)return [o,p];
  if(mode===1){
   const rem=reach-dist(o,p);
   if(rem<2)return [o,p];
   const a=(2*dir(C,p)+S/2-v+S)%S;
   return [o,p,segment(p,a,rem)]
  }
  const list=[o];let z=o,h=v;
  for(let d=0;d<reach;d+=27){
   const bend=clamp(turn(dir(z,C),h),-100,100);
   h=(h+round(bend*min(.22,27/max(95,dist(z,C))))+S)%S;
   const m=segment(z,h,min(reach-d,27));list.push(m);
   if(dist(z,m)<26.5)break;z=m
  }
  return list
 }
 function trace(s,o,v,reach,mode=s.mode){
  const path=road(o,v,reach,mode),hits=[],seen=new Set();let length=0,gap=999,near=-1;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],h=dist(a,b)||.01,dx=(b.x-a.x)/h,dy=(b.y-a.y)/h;
   for(const z of s.cells){
    if(s.taken[z.id]||seen.has(z.id))continue;
    const x=z.x-a.x,y=z.y-a.y,k=clamp(dx*x+dy*y,0,h),e=sqrt((x-dx*k)**2+(y-dy*k)**2)-rad(z);
    if(e<=0){hits.push({id:z.id,d:Q(length+k)});seen.add(z.id)}
    else if(e<gap&&heart(z)){gap=e;near=z.id}
   }
   length+=h
  }
  hits.sort((x,y)=>x.d-y.d||x.id-y.id);
  const hearts=hits.filter(h=>h.id<6).length,n=hits.length;
  return {path,hits,hearts,n,v,length:Q(length),near,gap:Q(gap),value:hearts*9+n*2+floor(n/2)*7}
 }
 // Build the same move library for every search. A gene is an anchor rule,
 // a rank (first or second) and a signed rim offset, relative to local geometry.
 function menu(s,o,heading,reach){
  const z=s.cells.filter(a=>!s.taken[a.id]&&d2(a,o)<=(reach+rad(a))**2).map(a=>({
   id:a.id,d:dist(o,a),v:dir(o,a),home:dist(C,a),heart:heart(a),r:rad(a)
  }));
  if(!z.length)return [];
  for(let a of z){
   a.links=0;
   for(let b of z)if(a!==b&&abs(turn(a.v,b.v))<=S/T*(a.r/max(a.d,22)+b.r/max(b.d,22)))a.links+=b.heart?2:1
  }
  const rules=[a=>(a.heart?800:0)-a.d,a=>a.links*80-a.d*.1,a=>a.d,a=>-a.d,
   a=>-abs(turn(a.v,heading)),a=>a.home+(a.heart?45:0)];
  return [0,1].flatMap(bend=>rules.flatMap(f=>{
   const sorted=z.slice().sort((a,b)=>f(b)-f(a)||a.id-b.id);
   return range(6,j=>{
    const a=sorted[floor(j/3)%z.length],sign=[0,-1,1][j%3];
    // Compensate for angular acceleration with a local, partial counter-turn.
    const pull=clamp(turn(dir(o,C),a.v),-100,100)*min(.22,27/max(95,dist(o,C)));
    return (a.v+S+round(sign*S/T*.76*a.r/max(a.d,30))-bend*round(pull*a.d/62))%S
   })
  }))
 }
 function proposals(s,o,heading,reach,parent,budget=6,agent=s.agent){
  const menuV=menu(s,o,heading,reach);
  if(!menuV.length)return null;
  const r=rnd(s.seed^Math.imul(o.id+311,316937)^Math.imul(s.flights.length+13,15803));
  const kind=agent,genes=kind==='reset'?book():kind==='frozen'?s.initial:s.brain;
  const bias=kind==='base'?0:genes.slice(36).reduce((a,n,i)=>a+n-genes[i],0);
  const tilt=bias>0?36:0;
  const winner=genes.indexOf(max(...genes));
  const results=[],used=new Set();
  const noise=range(72,()=>r());
  const sorted=range(72,i=>i).sort((i,j)=>genes[j]-genes[i]||i-j);
  function test(g,source){
   const v=menuV[g];if(used.has(v))return;
   used.add(v);const p=trace(s,o,v,reach);
   results.push({...p,g,source})
  }
  if(kind==='fixed'||kind==='replay'){
   const g=0,v=kind==='replay'?heading:menuV[g];
   results.push({...trace(s,o,v,reach),g,source:kind})
  }else if(kind==='direct'){
   // Deterministic broad anchors then refine near the best result.
   for(const g of [36,42,0,6,39,45,12,18,24,30])if(results.length<min(4,budget))test(g,'anchor');
   for(const {g} of results.slice().sort((a,b)=>b.value-a.value)){
    for(const d of [1,2])if(results.length<budget)test(g+d,'refine')
   }
  }else if(kind==='full'){
   for(let i=0;i<72;i++)test(i,'full')
  }else if(kind!=='random'){
   // Population-level preference chooses the first lens to try. Keep a
   // broad explorer and a heart seeker. Other slots are inherited or novel.
   for(const g of [tilt,tilt+6,36-tilt,42-tilt])if(results.length<4)test(g,g%36?'cluster':'beacon');
   const lead=results.reduce((a,b)=>b.value>a.value?b:a);
   const recruit=parent>=0&&!['reset','frozen'].includes(kind);
   if(recruit&&genes[parent]>0&&results.length<budget)test(parent,'parent');
   if(recruit&&kind!=='solo'&&results.length<budget){
    const g=tilt+parent%36-parent%3+winner%3;
    if(genes[g]>=0)test(g,'cross')
   }
   if(genes[winner]>0&&results.length<budget)test(winner,'archive');
   // Refine the leading anchor. When it has no pair, reserve a probe
   // for the wider library rather than checking both sides of an empty ray.
   const a=lead.g+1,b=lead.g+2;
   for(const g of genes[a]>=genes[b]?[a,b]:[b,a])if(results.length<budget-(lead.n<2?1:0))test(g,'refine');
   for(const g of sorted)if(results.length<budget-1)test(g,'rank')
  }
  if(!['fixed','replay'].includes(kind)){
   for(const g of range(72,i=>i).sort((a,b)=>noise[b]-noise[a]))if(results.length<budget)test(g,'explore')
  }
  const top=results.reduce((a,b)=>b.value>a.value?b:a);
  return {top,results,menuV}
 }
 function learn(s,a){
  const base=a.results.reduce((sum,r)=>sum+r.value,0)/a.results.length;
  const before=s.brain.slice();
  for(let g=0;g<72;g++){
   const z=a.results.find(r=>r.v===a.menuV[g]);
   if(z)s.brain[g]=clamp(round(s.brain[g]*.84+(z.value-base)*1.45),-63,63)||0
  }
  return before
 }
 function preview(s,v){return trace(s,origin,v,775)}
 // Match the touched jewel to a nearby reversible bearing. Its position is public.
 function steer(s,p){
  const base=aim(p);
  if(!s.mode||p.y>890)return base;
  let target,nearest=1;
  for(const z of s.cells)if(!s.taken[z.id]){
   const n=d2(z,p)/(rad(z)+8)**2;
   if(n<nearest){target=z;nearest=n}
  }
  if(!target)return base;
  let best=base,value=Infinity;
  for(let v=862;v<=1298;v+=2){
   const route=road(origin,v,775,s.mode);
   for(let j=1;j<route.length;j++){
    const a=route[j-1],b=route[j],d=d2(a,b)||1;
    const k=clamp(((b.x-a.x)*(target.x-a.x)+(b.y-a.y)*(target.y-a.y))/d,0,1);
    const miss=d2({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k},target);
    const rate=miss+.013*(base-v)**2;
    if(rate<value){value=rate;best=v}
   }
  }
  return best
 }
 function shoot(s,v,observe,experiment,policy='grow'){
  if(!Number.isInteger(v)||v<858||v>1302)throw Error('Invalid launch');
  if(s.moves.length>=2||s.hearts===6)return;
  s.moves.push(v);
  const batch=s.moves.length,root=experiment||preview(s,v);
  let wave=[{origin,heading:v,from:-1,plan:root,parent:-1}],gen=0;
  while(wave.length){
   let next=[],end=s.time;
   const reach=gen?163+(policy==='flat'?0:11*s.hearts):775;
   for(const a of wave){
    const o=a.origin;
    const id=s.flights.length;
    const pick=gen?proposals(s,o,a.heading,reach,a.parent):null;
    let p=gen?pick?.top:root;
    if(gen&&pick){
     if(observe)observe(s,o,a.heading,reach,a.parent,pick);
     // Practice can replace just the chosen heading. Hold the six observations fixed.
     if(pick.intervention!==undefined){
      const v=pick.intervention;
      p={...trace(s,o,v,reach),g:v===pick.top.v?pick.top.g:pick.menuV[a.parent]===v?a.parent:pick.menuV.indexOf(v),source:'practice'}
     }
     s.tests+=pick.results.length
    }
    if(!p||!p.n&&gen&&p.source!=='practice')continue;
    if(gen){
     const before=learn(s,pick);
     s.checks+=pick.results.length;
     s.history.push({flight:id,g:p.g,from:a.from,source:p.source,parent:a.parent,menu:pick.menuV,
      before,after:s.brain.slice(),tries:pick.results.map(z=>[z.g,z.v,z.value])})
    }
    const start=s.time,speed=gen?7:11,stop=start+ceilTime(p.length/speed);
    end=max(end,stop);
    const flight={id,from:a.from,gen,batch,start,stop,reach,g:p.g??-1,source:p.source||'player',...p};
    s.flights.push(flight);
    for(let i=0;i<p.n;i++){
     const z=p.hits[i],at=start+ceilTime(z.d/speed),cell=s.cells[z.id],birth=i%2===1&&policy!=='save';
     s.taken[z.id]=id+1;if(heart(cell))s.hearts++;
     s.events.push({at,id:z.id,who:id,batch,birth});
     if(birth){
      s.spent+=2;
      next.push({origin:cell,heading:p.v,from:id,parent:flight.g})
     }
    }
   }
   s.time=end+(next.length?6:0);wave=next;gen++
  }
  s.events.sort((a,b)=>a.at-b.at||a.who-b.who);
  s.time+=16
 }
 function ceilTime(x){return max(1,Math.ceil(x))}
 const result=s=>({hearts:s.hearts,cells:s.events.length,children:s.spent/2,time:s.time,depth:max(0,...s.flights.map(f=>f.gen)),won:s.hearts===6});
 return {garden,shoot,preview,trace,steer,menu,proposals,learn,result,aim,book,range,Q,dir,rnd,dist,C,T,R,S,N,front,origin,heart,rad,polar,clamp,turn}
}
if(typeof module!=='undefined')module.exports=Spark;
