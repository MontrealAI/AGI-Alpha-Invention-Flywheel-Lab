'use strict';
// node tests/spatial.cjs > spatial.json
// Reuse the route harness's DOM and storage stubs. The added getters only observe
// position and progress. The original movement, crop, storm and ledger code runs.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const file=fs.readFileSync(__dirname+'/routes.cjs','utf8'),end=file.indexOf('const B=BigInt,rounds=');
assert(end>0,'Missing route harness');
const stub=file.slice(0,end).replace('directed,dispatchField,goals,step,',
  'progress:()=>phase*32+done.length*4+Number(blocked)*2+Number(!!bonus),shelter:()=>inside,areaSites:()=>fieldSites(),directed,dispatchField,goals,step,');
const {create,storage,src}=new Function('require','__dirname',stub+'\nreturn {create,storage,src}')(require,__dirname);
const seeds=12,rounds=8,dt=1/90,layouts=[[1366,768],[390,844]],policies=['nearest','starred','wide','parallel'];
const report={sourceSha256:crypto.createHash('sha256').update(src).digest('hex'),
  scope:'Flight controller and field simulation with stub DOM and storage. No rendering, human participants or network.',
  protocol:'Seeds 1–12 at each layout. All routes request the signaled crystal after harvest and buy the forecast upgrade. No dash or helper. Time covers flight, including archive recovery, and excludes menus. Hits are recorded storm impacts. Sanctuary time is actual simulated time inside the completed triangle.',
  policies:{nearest:'Enter chooses the nearest unfinished seed.',starred:'Visit the nearest signaled seed first, then the nearest remaining seed.',
    wide:'Choose the widest attainable triangle, then its nearest unfinished vertex. Recompute after incidental blooms.',
    parallel:'Dispatch a field to the farthest available seed while flying to the nearest unassigned seed.'},
  seeds,rounds,ticksPerSecond:90,layouts,summary:{},matched:[]};
const index=p=>Number(p.id.slice(4));
const area=([a,b,c])=>Math.abs((b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y))/2;
function widest(fixed,pool){
  let high=-1,targets=[];
  function visit(start,arr){
    if(arr.length+fixed.length===3){
      const v=area([...fixed,...arr]);if(v>high){high=v;targets=arr}return;
    }
    for(let i=start;i<pool.length;i++)visit(i+1,arr.concat(pool[i]));
  }
  visit(0,[]);return targets;
}
function target(ui,mode){
  const a=ui.state(),g=ui.goals();
  if(a.phase||mode==='nearest'||a.model.round===1)return ui.enter();
  const dist=p=>Math.hypot(a.px-p.x,a.py-p.y),near=(p,q)=>dist(p)-dist(q);
  let pool=g.slice();
  if(mode==='starred'){
    const marked=pool.filter(p=>a.garden.beds[index(p)].kind===a.model.fieldHint);
    if(marked.length)pool=marked;
  }else if(mode==='wide')pool=widest(ui.areaSites(),pool);
  else if(mode==='parallel'){
    const working=i=>a.garden.echoes.includes(index(i));
    for(const p of pool.filter(p=>!working(p)).sort(near).reverse()){
      if(!ui.dispatchField(p))break;
    }
    const free=pool.filter(p=>!working(p));if(free.length)pool=free;
  }
  assert(pool.length);ui.directed(pool.sort(near)[0]);
}
function fly(w,h,seed,mode){
  const ui=create(w,h,storage(),seed);ui.editSetting('sound');
  let net=0n,hits=0,time=0,shelter=0,ratio=0,dispatches=0,matches=0,archives=0,cues=0,first=null;
  const mixes=[];
  for(let n=1;n<=rounds;n++){
    const start=ui.state();assert.equal(start.model.round,n);assert.equal(start.phase,0);
    let crystalTried=false;
    for(let hop=0;hop<20&&ui.state().phase<5;hop++){
      const a=ui.state(),before=ui.progress(),score=a.e.score;
      if(a.phase===1&&!a.bonus&&!crystalTried&&n>1){ui.crystal();crystalTried=true}
      else target(ui,mode);
      let tick=0;
      for(;tick<7/dt;tick++){
        ui.step(dt);if(ui.shelter())shelter+=dt;
        if(before!==ui.progress())break;
      }
      assert(tick<7/dt,'Route stalled '+[w,h,seed,n,mode,a.phase]);
      if(a.phase===4){archives++;assert.equal(ui.state().e.score,score)}
    }
    const a=ui.state();assert.equal(a.phase,5);assert.equal(a.e.log.length,n);
    assert.equal(a.done.length,3);assert.equal(new Set(a.done).size,3);
    const r=a.e.last;net+=BigInt(r.revenue)-BigInt(r.cost);
    assert.equal(net,BigInt(a.e.score));assert.equal(net,BigInt(a.e.cash)+BigInt(a.e.capital));
    if(n===1)first=[a.flightTime,r.net,a.hits];
    else {
      const v=[0,0,0];for(const id of a.done)v[a.garden.beds[Number(id.slice(4))].kind]++;
      assert.deepEqual(v,r.field);mixes.push(v.join(''));matches+=v[a.model.fieldHint];cues+=Number(a.bonus===a.model.bonus);
    }
    hits+=a.hits;time+=a.flightTime;dispatches+=a.garden.spent;ratio+=area(ui.areaSites())/(w*h);
    for(let k=0;k<100&&!ui.state().page;k++)ui.step(dt);
    assert.equal(ui.state().page,'buy');ui.buy(ui.options().find(o=>o.priority).key);
    assert.equal(BigInt(ui.state().e.score),net);
  }
  assert.equal(archives,1);assert(ui.valid());
  return {first,time,shelter,hits,net:String(net),dispatches,matches,cues,ratio:ratio/rounds,mixes:mixes.join(' ')};
}
const totals={},round=x=>Number(x.toFixed(3));
for(const mode of policies)totals[mode]={net:0n,time:0,shelter:0,hits:0,ratio:0,matches:0,dispatches:0,cues:0,fastest:0,richest:0};
for(const [w,h] of layouts)for(let seed=1;seed<=seeds;seed++){
  const data={};
  for(const mode of policies){
    const x=fly(w,h,seed,mode),s=totals[mode];
    if(mode!=='nearest')assert.deepEqual(x.first,data.nearest.first);
    for(const k of ['time','shelter','hits','ratio','matches','dispatches','cues'])s[k]+=x[k];
    s.net+=BigInt(x.net);data[mode]=x;
  }
  for(const mode of policies){
    const x=data[mode],s=totals[mode];
    s.fastest+=Number(policies.every(k=>k===mode||data[k].time>x.time));
    s.richest+=Number(policies.every(k=>k===mode||BigInt(data[k].net)<BigInt(x.net)));
  }
  for(const x of Object.values(data)){delete x.first;x.time=round(x.time);x.shelter=round(x.shelter);x.ratio=round(x.ratio)}
  report.matched.push({w,h,seed,data});
}
const size=seeds*layouts.length;
for(const [k,v] of Object.entries(totals)){
  report.summary[k]={deliveries:size*rounds,meanRunSeconds:round(v.time/size),meanNetUSD:round(Number(v.net)/size),
    exactNetSum:String(v.net),totalHits:v.hits,meanShelteredSeconds:round(v.shelter/size),
    meanTriangleAreaPercent:round(100*v.ratio/size),signaledBlooms:v.matches,signaledCrystals:v.cues,
    dispatches:v.dispatches,strictFastest:v.fastest,strictRichest:v.richest};
}
for(const k of ['hits','time','net'])assert(new Set(policies.map(p=>totals[p][k])).size>1);
assert(totals.parallel.dispatches>0);assert(totals.wide.ratio>totals.nearest.ratio);
assert(totals.starred.matches>totals.nearest.matches);
console.log(JSON.stringify(report,null,2));
