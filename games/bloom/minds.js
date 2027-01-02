// Six integers are enough to rank a whole family of perpendicular searches.
// Each proposal runs the same rule and sees only the current garden and visible tide.
function Minds(G,prior,scouts){
 scouts??=require('./scouts.json');
 const {x,y,W,H,N,word,random,heights,branches,trace,tide}=G;
 const greedy=[10,0,0,0,0,0],direct=[6,5,2,1,3,0],limit=n=>Math.max(-24,Math.min(24,n));
 function facts(s){
  const h=heights(s.b),r=tide(s);
  return {h,r,d:h.map((v,i)=>v+r[i].length)}
 }
 function features(b,o,u,f){
  const p=o.cells,n=p.length-1;
  let risk=0,load=0;
  for(let k=1;k<=n;k++){
   const t=f.d[x(p[k])];risk+=Math.max(0,t-H);load+=t-6
  }
  const children=branches(b,p,0,u);
  let reach=0,long=0;
  for(const c of children){reach+=c.cells.length-1;long=Math.max(long,c.cells.length-1)}
  return [n,reach,long,children.length,risk,load]
 }
 function evaluate(s,p,w,f,model=2){
  const rank=(b,o,u)=>{
   if(w===greedy)return o.cells.length;
   const featuresOf=features(b,o,u,f);
   let a=0;for(let j=0;j<w.length;j++)a+=featuresOf[j]*w[j];return a
  };
  const run=trace(s.b,...p,model,rank);
  if(!run)return null;
  const h=f.d.slice();for(let j=0;j<N;j++)if(run.used[j])h[x(j)]--;
  let danger=0,rough=0;
  for(const v of h){danger+=Math.max(0,v-H);rough+=v*v}
  // Survival dominates harvest, then prefer the flatter skyline.
  const quality=run.count*512-danger*32768-rough;
  return {...run,w,quality,danger}
 }
 function vary(a,b,r,step){
  const k=Math.floor(r()*a.length);
  return a.map((n,i)=>limit((r()<.3?b[i]:n)+(i===k||r()<.33?(r()<.5?-step:step):0)))
 }
 function mind(){return {w:prior,radius:7,generation:0}}
 function policies(s,mode){
  const a=s.mind||mind(),r=random(word(s.seed+Math.imul(s.t+7,293883)));
  const fresh=()=>greedy.map(()=>Math.floor(35*r())-17);
  if(mode==='random')return Array.from({length:6},fresh);
  if(mode==='direct')return [greedy,direct,[1,0,5,1,8,2],[5,2,0,-4,7,1],[-1,8,5,-6,20,2],[7,-5,-4,1,-4,0]];
  const base=[greedy,prior,...scouts];
  if(mode==='reset')return [...base,vary(prior,direct,r,7),vary(prior,greedy,r,7)];
  if(mode==='portfolio')return [...base,direct,[1,0,5,1,8,2]];
  if(mode==='long')return [greedy];
  if(mode==='frozen')return [prior];
  const w=a.w,step=mode==='fixed'?7:a.radius;
  const child=vary(w,mode==='clone'?w:direct,r,step);
  return [...base,base.includes(w)?vary(w,greedy,r,step):w,child]
 }
 function plan(s,p,mode='learn',model=2){
  if(s.over||!G.line(s.b,...p))return null;
  const f=facts(s),old=s.mind||mind();
  const pool=policies(s,mode);
  const tries=pool.map(w=>evaluate(s,p,w,f,model));
  const best=tries.reduce((a,b)=>b.quality>a.quality?b:a),parent=tries[pool.indexOf(old.w)]||tries[0];
  const gain=best.quality>parent.quality&&best.w!==greedy;
  const radius=gain?Math.min(14,old.radius+2):Math.max(2,old.radius-1);
  const next={w:gain?best.w:old.w,radius,generation:old.generation+Number(gain)};
  return {...best,next,first:tries[0],attempts:tries.map(v=>[v.count,v.danger,v.quality]),gain}
 }
 function step(s,p,mode='learn',model=2){
  const t=plan(s,p,mode,model);if(!t)return null;
  const state=G.settle(s,t);state.mind=t.next;return {state,play:t}
 }
 return {greedy,direct,facts,evaluate,features,vary,mind,plan,step,policies}
}
if(typeof module!=='undefined')module.exports=Minds;
