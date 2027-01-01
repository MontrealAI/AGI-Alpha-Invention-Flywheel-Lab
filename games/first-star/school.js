// All pilots use the same evaluator as a hand-drawn loop. No access to the ledger.
const School=(()=>{
'use strict';
const O=typeof module==='object'?require('./orbit'):Orbit;
const {list,clip,pt,d,angle,diff,inside,T,rng}=O;
const {abs,max,min,cos,sin,round,exp}=Math;
const base=()=>({ring:Array(16).fill(1),hand:1,tempo:1,margin:.115,weights:[3,3,3,3,3,3],id:0});
function ray(p,a){
 let k=(a/T*16+160)%16,i=Math.floor(k);
 return p.ring[i]*(1+i-k)+p.ring[(i+1)%16]*(k-i)
}
function check(c,path){
 const hit=c.fruit.filter(a=>inside(path,a)).length,red=c.red.some(a=>inside(path,a));
 const cost=O.length(path)/c.r,center=inside(path,c);
 const error=!center?'short':red?'red':hit<c.need?'fruit':cost>10.9?'wide':'';
 const value=round((100*(+!error)+hit*16-70*red-40*!center-cost*2)*100)/100;
 return {error,hit,value,cost}
}
// The circuit can start at an arbitrary endpoint. The last part returns to the player's own first sample.
function trace(c,front,g,mate,op,params){
 const a=front.length?angle(c,front.at(-1)):params.start, turn=front.length?O.sense(front,c).turn:0;
 const arc=turn?Math.sign(turn)*T-turn:T*g.hand,n=Math.ceil(abs(arc)*9);
 const route=list(n+1,i=>{
  const t=i/n,b=a+t*arc,local=b+params.spin;
  let y=ray(g,local),other=ray(mate,local);
  if(op===1)y=y*params.gain;
  if(op===2)y=y*.7+other*.3+params.tilt*cos(b-params.start);
  if(op===3)y=(y+other)/2;
  if(op===4)y=.86+.14*y;
  if(op===5){
   // Fit the shortest radial envelope with enough clearance between angular samples.
   const step=T/56;
   y=.39+.12*y;
   for(const q of c.fruit){
    const delta=abs(diff(b-angle(c,q)));
    y=max(y,(d(c,q)/c.r+params.margin)*exp(-((max(0,delta-step*.51)/.71)**2)))
   }
   for(const q of c.red)if(abs(diff(b-angle(c,q)))<step)y=min(y,d(c,q)/c.r-.075);
  }
  if(op===3||op===4){
   const w=op===4?.52:.36;
   for(const q of c.fruit)y+=max(0,d(c,q)/c.r+.12-y)*exp(-((diff(b-angle(c,q))/w)**2));
   for(const q of c.red)y-=max(0,y-d(c,q)/c.r+.19)*exp(-((diff(b-angle(c,q))/w)**2))
  }
  // In the last relay the founding outline steers the home stretch, with local obstacle avoidance.
  if(c.final&&t>.58){
   y=.23*y+.77*ray(mate,b);
   for(const q of c.red)if(abs(diff(b-angle(c,q)))<.38)y=min(y,d(c,q)/c.r-.13);
  }
  if(front.length){const k=min(1,min(t,1-t)*9);y=y*k+(1-k)*d(c,t<.5?front.at(-1):front[0])/c.r}
  return pt(c,b,c.r*clip(y,.34,1.56))
 });
 if(front.length){route[0]=front.at(-1);route[n]=front[0]}
 return route
}
function plan(c,front,g,mate,seed,probes=8,mode='family'){
 const rand=rng(seed),single=mode==='direct'||mode==='reset'||mode==='blank',plain=base();
 if(single)g=plain;
 if(single||mode==='alone'||mode==='noSplice')mate=g;
 let best,initial;
 const tries=[];
 for(let i=0;i<probes;i++){
  const weights=mode==='uniform'||mode==='reset'?plain.weights:g.weights;
  let pick=rand()*weights.reduce((a,b)=>a+b,0),op=weights.findIndex(x=>(pick-=x)<=0);
  const params={start:rand()*T,gain:.73+.6*rand(),spin:(rand()-.5)*T,tilt:rand()*.6-.3};
  if(!i||mode==='replay'){op=0;params.spin=0;params.start=0}
  if(i&&mode==='direct'){op=4;params.start=0}
  if(i&&mode==='pair')op=i%2?3:4;
  if(i&&mode==='family'&&i===probes-1)op=4;
  if(i&&['uniform','noSplice','blank'].includes(mode)&&i===probes-1)op=4;
  if(mode==='noSplice'&&op===3)op=4;
  if(mode==='replay'){params.start=0;params.spin=0}
  // Direct search starts from a sensor-aware solution and tunes local radius coefficients.
  // Operator 5 is available from the same second probe to all search policies.
  // A child restarts the clearance sweep from the best measured margin.
  const origin=g.margin??.115;
  params.margin=clip(origin*(i===1?1:i%2===0?.52:1.67),.004,.33);
  if(i===1&&mode!=='replay'||i>=2&&mode!=='replay'&&(op===5||mode==='direct'&&i===2))op=5;
  let route=trace(c,front,g,mate,op,params);
  if(mode==='direct'&&i>2){
   const j=rand()*T,scale=.21*(rand()*2-1);
   route=best.route.map((v,k)=>front.length&&(!k||k===best.route.length-1)?v:pt(c,angle(c,v),clip(d(c,v)/c.r+scale*exp(-((diff(angle(c,v)-j)/.64)**2)),.34,1.56)*c.r))
  }
  const path=front.concat(route),v=check(c,path),trial={...v,path,route,op,margin:op===5?params.margin:origin};
  if(!i)initial=v.value;
  if(!best||trial.value>best.value)best=trial;
  tries.push([op,v.value])
 }
 return {...best,initial,tries}
}
function teach(c,p,result,parent,mate,id,tempo,role){
 const shape=O.imprint(p,c,tempo);if(!shape)return null;
 const w=[...parent.weights];
 for(const [k,value] of result.tries||[])w[k]=clip(w[k]+(value>result.initial?2:value<result.initial?-1:0),1,28);
 return {...shape,id,margin:result.margin??parent.margin??.115,weights:w,parent:parent.id,mate:mate.id===parent.id?0:mate.id,role,
  generation:1+max(parent.generation||0,mate.generation||0),method:result.op??-1,
  initial:result.initial??result.value,value:result.value,hit:result.hit,probes:result.tries?.length||0,
  source:c.id,failed:(result.tries||[]).filter(x=>x[1]<result.initial).length}
}
return {plan,teach,base,check,ray}
})();
if(typeof module==='object')module.exports=School;
