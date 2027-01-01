// Run from the extracted archive root: node tests/paired.cjs from games/infinite-evolution
// This experiment pairs layouts, competition, funding and geometry between
// policies. It calls the game selector and real pickup tests. It does not
// simulate the other mechanics, the economy, or real player behaviour.
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const root=require('node:path').join(__dirname,'..');
const read=n=>fs.readFileSync(root+'/src/'+n+'.js','utf8');
const {R,land}=Function(`"use strict";
const {min,max,hypot,abs,PI,cos,sin}=Math,TAU=2*PI,short=false;
let clock,smile,cool,phase=1,unit,narrow,w,h,archive={},model={},e={},px,py;
const leaves=[{},{},{},{},{}],boosts=[{},{},{}],towers=[{},{},{}];
const burst=()=>{},t=x=>x,save=burst,pop=burst,float=burst,ping=burst,sync=burst,dist=a=>hypot(px-a.x,py-a.y);
${read('weave')}
${read('recursion')}
${read('pupil')}
function land(rsi,q){
 const {width,height,round,seed,removed,taken,x,y}=q;
 w=width;h=height;narrow=w<h;unit=min(narrow?w*1.32:w*.72,h);
 model={round,stage:0};e={seed};px=w*x;py=h*y;
 run={gone:removed.slice(),echo:[],route:[],rsi,power:0,last:-8,streak:0,record:0};layTracks(false);
 clock=1.33;Pupil.tick();
 for(const i of taken)sparks[i].alive=false;
 clock=2.11;Pupil.tick();
 if(run.power!==rsi.last)throw Error('count');return run.power
}
return {R:Recursion,land}`)();
let seed=23831;
function u(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function card(){
 const ratio=.57+.6*u(),axis=6.28*u(),d=.09+u()*.13,bend=u()*.24;
 return {path:Array.from({length:48},(_,i)=>{
  const a=i*Math.PI/24,r=d*(1+bend*Math.cos(3*a)),x=r*Math.cos(a),y=ratio*r*Math.sin(a);
  return {x:x*Math.cos(axis)-y*Math.sin(axis),y:y*Math.cos(axis)+x*Math.sin(axis)}
 })}
}
const all=[],N=128,D=8;
for(const [width,height] of [[1280,720],[390,844]]){
 const stat={width,height,courses:N,frozen:Array(D).fill(0),reset:Array(D).fill(0),inherited:Array(D).fill(0),pairedAgainstReset:[0,0,0],pairedAgainstFrozen:[0,0,0],fullByFourth:0};
 for(let i=0;i<N;i++){
  const start=card(),q=Array.from({length:D},(_,j)=>{
   const ids=Array.from({length:110},(_,n)=>n);
   for(let t=109;t>0;t--){const z=Math.floor(u()*(t+1));[ids[z],ids[t]]=[ids[t],ids[z]]}
   const n=(i%4)*20+Math.floor(11*u());
   return {width,height,x:.2+.6*u(),y:.2+.6*u(),seed:Math.floor(1e5*u()),round:j+2,
     removed:ids.slice(0,n),taken:ids.slice(n,n+Math.floor(u()*17)),level:Math.min(i%6,j+1),update:card()}
  });
  const total={};
  for(const mode of ['frozen','reset','inherited']){
   const original=R.next(undefined,start,2,0);assert(R.valid(original));
   let s=structuredClone(original);total[mode]=0;
   for(const [j,b] of q.entries()){
    if(mode==='frozen')s=structuredClone(original);
    const score=land(s,b);assert(R.valid(s));stat[mode][j]+=score;total[mode]+=score;
    if(j===2&&mode==='inherited'&&s.full)stat.fullByFourth++;
    if(mode!=='frozen'&&j+1<D){
      if(mode==='reset')s.policy=structuredClone(original.policy);
      s=R.next(s,b.update,b.round+1,b.level);assert(R.valid(s))
    }
   }
  }
  stat.pairedAgainstReset[1-Math.sign(total.inherited-total.reset)]++;
  stat.pairedAgainstFrozen[1-Math.sign(total.inherited-total.frozen)]++;
 }
 assert(stat.inherited[0]===stat.reset[0]&&stat.frozen[0]===stat.reset[0]&&stat.inherited[1]===stat.reset[1]);
 all.push(stat)
}
console.log(JSON.stringify({seed:23831,meaning:'Stars swept by flight, summed over separate trials. Synthetic gestures, randomized prior harvest and competition between targeting and arrival. Paired triples are inherited wins, ties, losses on 8-flight sums. Frozen uses the very first shape. Reset keeps geometry and forgets the learned search policy before each training step. No financial score.',all},null,2))
