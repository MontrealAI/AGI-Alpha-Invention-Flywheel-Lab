'use strict';
// node game/tests/recursion.cjs
// Real Flight School resampling and real board geometry, driven here by
// generated gestures and controlled hits. This is a model test, not a playtest.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=name=>fs.readFileSync(path.join(__dirname,'..','src',name+'.js'),'utf8');
const R=Function('"use strict";'+source('recursion')+';return Recursion')();
const clone=x=>JSON.parse(JSON.stringify(x));
const sample=Function('path',`
  "use strict";
  const {min,max,hypot,abs}=Math,unit=1,run={memory:{}},model={round:1};
  ${source('memory')}
  FlightSchool.sample(path,0);
  return run.memory.pending
`);
const course=Function('round','w','h',`
  "use strict";
  const {PI,hypot,max,min,sin,cos}=Math,TAU=2*PI,short=false,narrow=w<h;
  const model={round,stage:0},unit=min(narrow?w*1.32:w*.72,h),e={seed:117};
  const leaves=[{},{},{},{},{}],boosts=[{},{},{}],towers=[{},{},{}];let archive={};
  ${source('weave')}
  run={gone:[],echo:[],route:[]};layTracks(false);
  return {sparks,withinLoop,unit}
`);
const loop=(radius,ratio=1,tilt=0,bend=0)=>sample(Array.from({length:49},(_,i)=>{
  const a=i*Math.PI/24,r=radius*(1+bend*Math.cos(3*a)),x=r*Math.cos(a),y=ratio*r*Math.sin(a);
  return {x:x*Math.cos(tilt)-y*Math.sin(tilt),y:y*Math.cos(tilt)+x*Math.sin(tilt)}
}));
const results={generated:0,twoPromotions:0,accepted:0,rejected:0,reloads:0,boards:[],
  policyChangedSearch:false,liveFeedbackMatters:false,trace:[]};
function inspect(s){
  assert(R.valid(s));assert.deepEqual(clone(s),s);assert(R.valid(clone(s)));results.reloads++;
  let d=0;
  for(let i=0;i<s.path.length;i++){
    const p=s.path[i],q=s.path[(i+1)%s.path.length],radius=Math.hypot(p.x,p.y);
    assert(radius>=.10&&radius<=.24);
    // Every oriented edge places the origin strictly on its left.
    assert(p.x*q.y-p.y*q.x>0);
    d+=Math.hypot(p.x-q.x,p.y-q.y)
  }
  assert(d<=1.30);assert(s.history.length<=8)
}
function tally(s,parent){
  inspect(s);const h=s.history.at(-1);
  assert.equal(h.live,parent.last);assert.equal(s.hits,parent.hits);
  assert.equal(s.round,parent.round+1);assert.equal(s.last,null);
  assert.equal(h.probes>=6&&h.probes<=16,true);
  const [fit,student,before,after]=h.boards;
  const total=a=>a.reduce((sum,n)=>sum+n,0);
  assert.equal(fit.length,8);assert.equal(student.length,8);
  assert.equal(before.length,12);assert.equal(after.length,12);
  assert.equal(total(before),h.before);assert.equal(total(after),h.after);
  const wins=after.filter((v,i)=>v>before[i]).length,losses=after.filter((v,i)=>v<before[i]).length;
  assert.equal(h.accepted,total(student)>total(fit)&&total(after)>=total(before)+4&&wins>=4&&wins>losses);
  if(h.accepted){
    assert.equal(s.depth,parent.depth+1);assert.notDeepEqual(s.path,parent.path);
    results.accepted++
  }else{
    assert.deepEqual(s.path,parent.path);assert.equal(s.depth,parent.depth);
    assert.deepEqual(s.policy,parent.policy);results.rejected++
  }
}
const example=loop(.152);
assert.equal(R.next(undefined,null,2,0),null);
assert.equal(R.next(undefined,{path:[{x:1,y:1},{x:2,y:1},{x:2,y:2}]},2,0),null);
const root=R.next(undefined,example,2,0);
inspect(root);assert.equal(root.depth,0);assert.equal(root.full,false);assert.equal(root.hits,0);
assert.notDeepEqual(root.path,R.next(undefined,loop(.152,.6),2).path);
for(const n of [null,undefined,-1,.1,111,Number.MAX_SAFE_INTEGER,Infinity,NaN,'3']){
  const s=clone(root);assert.equal(R.hit(s,n),false);assert.deepEqual(s,root)
}
for(const n of [null,0]){
  const a=clone(root);if(n===0)assert(R.hit(a,0));
  const b=R.next(a,loop(.2),3,100);
  inspect(b);assert.equal(b.depth,0);assert.equal(b.history.length,0);
  assert.deepEqual(b.path,a.path);assert.deepEqual(b.policy,a.policy)
}
assert.equal(R.next(root,null,2,0),null);
assert.equal(R.next(root,null,4,0),null);
const live=(prior,n)=>{
  const x=clone(prior);assert(R.hit(x,n));assert.equal(R.hit(x,n),false);
  assert.equal(x.hits,prior.hits+n);return x
};
const strong=R.next(live(root,9),null,3,0),weak=R.next(live(root,1),null,3,0);
assert.notDeepEqual(strong.policy,weak.policy);assert.notDeepEqual(strong.path,weak.path);
results.liveFeedbackMatters=true;
const larger=R.next(live(root,9),null,3,1000);
assert.equal(larger.history[0].probes,16);assert.equal(strong.history[0].probes,6);
assert.deepEqual(strong.history[0].boards[2],larger.history[0].boards[2]);
// Hold the geometry and live yield constant. Swapping the search policy alone
// must affect the next generation's search, not just the UI or a level.
const controlled=live(strong,4),reset=clone(controlled);
reset.policy=clone(root.policy);
const educated=R.next(controlled,null,4,0),fixed=R.next(reset,null,4,0);
assert.notDeepEqual(educated.path,fixed.path);
results.policyChangedSearch=true;
for(let k=0;k<64;k++){
  const card=loop(.085+(k%9)*.016,.53+(k%7)*.11,k*.6,.09*(k%4));
  let s=R.next(undefined,card,2,k%7);inspect(s);
  results.generated++;
  for(let n=3;n<=4;n++){
    const parent=live(s,1+(k*n)%12),snapshot=clone(parent);
    s=R.next(parent,k%2?null:card,n,k%9);
    assert.deepEqual(parent,snapshot);
    assert.deepEqual(s,R.next(clone(parent),k%2?null:clone(card),n,k%9));
    tally(s,parent)
  }
  assert.equal(s.full,false);
  if(s.depth===2){
    results.twoPromotions++;
    assert.equal(live(s,0).full,false);assert.equal(live(s,1).full,true)
  }
}
assert(results.twoPromotions>=60);
// Compare geometry on unseen game rails at identical landing spots. The
// exam and search code have no access to these boards or board measurements.
for(const [w,h] of [[1280,720],[390,844]]){
  const totals=[0,0,0];
  for(let n=1;n<=4;n++){
    const {sparks,withinLoop,unit}=course(n,w,h);
    assert.equal(sparks.length,110);
    for(let j=0;j<sparks.length;j+=5){
      for(const [i,student] of [root,strong,educated].entries()){
        const target=sparks[j],path=student.path.map(a=>({x:target.x+unit*a.x,y:target.y+unit*a.y}));
        assert(withinLoop(target,path));
        totals[i]+=sparks.filter(s=>withinLoop(s,path)).length
      }
    }
  }
  assert(totals[1]>totals[0]&&totals[2]>totals[1]);
  results.boards.push({w,h,matchedLandings:88,starIntersections:totals})
}
let long=root;
for(let n=3;n<=100;n++){
  const p=live(long,n%8+1);
  long=R.next(p,null,n,n%6);tally(long,p);
  if(n<10){
    const {before,after,wins,losses,accepted,method}=long.history.at(-1);
    results.trace.push({round:n,before,after,wins,losses,method,accepted,depth:long.depth})
  }
}
assert(results.rejected>0);assert(long.full);assert.equal(long.history.length,8);
for(const mutate of [s=>s.depth++,s=>s.round=-1,s=>s.hits++,s=>s.full=!s.full,s=>s.last=111,
  s=>s.path[0].x+=.15,s=>s.radial[0]=0,s=>s.policy.step=0,s=>s.policy.weights=[1],
  s=>s.history[0].before++,s=>s.history[0].accepted=!s.history[0].accepted,
  s=>s.history[1].round=s.history[0].round,s=>s.history[0].boards[3][0]=33]){
  const copy=clone(long);mutate(copy);assert(!R.valid(copy));
  assert.equal(R.hit(copy,1),false)
}
assert.equal(R.valid(null),false);
results.bytesAt100=JSON.stringify(long).length;
results.pass=true;
console.log(JSON.stringify(results,null,2));
