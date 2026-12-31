'use strict';
// Node only. Boot the same flight controls as routes and weave, with a stub for
// the DOM. Real step(), collision, crossing, growth and buyer functions run.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const pre=fs.readFileSync(__dirname+'/weave.cjs','utf8').split('const {create,storage,src}=new Function')[0];
assert(pre.includes('const shim='));
const {create,storage,src}=new Function('require','__dirname',pre+
  "\nreturn new Function('require','__dirname',shim.replace('events:()=>observed.splice(0),','sendEcho,tuneEcho,memoryBook,validMemory:()=>FlightSchool.valid(run.memory),events:()=>observed.splice(0),')+'\\nreturn {create,storage,src}')(require,__dirname)")(require,__dirname);
const foes=new Function(fs.readFileSync(__dirname+'/../src/encounters.js','utf8')+'\nreturn Foes')();
const hash=s=>crypto.createHash('sha256').update(s).digest('hex'),clone=v=>JSON.parse(JSON.stringify(v));
const report={sourceSha256:hash(src),scope:'Node flight logic with a stubbed display and storage. No browser timings or human enjoyment ratings.',
  protocol:'Steer two polygonal circuits per campaign. Compare casts and non-casts on identical saved states without steering for 0.96 simulated seconds. Complete 12 deliveries per campaign with assisted steering. Forget the per-angle history on a third branch. Compare tracked attacks with and without previously visited tiles.',
  runs:[],counterfactuals:0,changed:0,historyChangedPlan:0,historyChangedOutcome:0,sameHistoryOutcome:0,reloads:0,teams:0,orders:0,attacks:0,cancelled:0,diverted:0};
const dt=1/90;
function go(width,height,seed){
  const state=storage();
  const boot=s=>create(width,height,s,seed);
  let ui=boot(state);
  const read=()=>ui.state();
  ui.editSetting('sound');
  if(height>width)ui.editSetting('lang');
  const info={width,height,seed,extraSeeds:0,extraStars:0,extraParries:0,rotated:0,learned:[],review:[]};
  const restore=()=>{
    ui.save();const a=clone(read());ui=boot(state);
    const b=read();assert.deepEqual(a.e,b.e);assert.deepEqual(a.run,b.run);assert(ui.validMemory());report.reloads++
  };
  function teach(r){
    const s=read(),B=s.arcBounds,n=s.run.loops;
    const x=B.l+(height>width?.50:.222)*B.w,y=B.t+(height>width?.42:.48)*B.h;
    const start=Math.atan2(s.py-y,s.px-x);
    for(let i=0;i<=15&&read().run.loops===n;i++){
      const a=start+i*Math.PI*2/14,p={x:x+r*s.unit*Math.cos(a),y:y+r*s.unit*Math.sin(a)};
      ui.directed(p);
      for(let j=0;j<250&&Math.hypot(read().px-p.x,read().py-p.y)>2&&read().run.loops===n;j++)ui.step(dt)
    }
    assert(read().run.loops>n);assert(read().run.memory.pending);
    assert.equal(read().e.score,s.e.score);
    if(!n&&s.model.round===1)assert.equal(read().run.memory.cards.length,0);
    info.learned.push(+read().run.memory.pending.area.toFixed(4));
  }
  for(let r=1;r<=12;r++){
    const s=read();assert.equal(s.model.round,r);
    if(r===1){assert.equal(ui.sendEcho(),false);teach(.174)}
    else if(r===2){assert.equal(s.run.memory.cards.length,1);teach(.101)}
    else{
      const m=s.run.memory;assert(m.cards.length>=2&&m.cards.length<=4);
      assert(s.run.echo.length>0&&m.heat.some(n=>n>0));
      const mode=['auto','wide','quick'][r%3];ui.tuneEcho(mode);
      const baseline=clone(s.e);restore();
      const fork=()=>{const copy=storage();copy.record=state.record;return boot(copy)};
      // Paired counterfactual at the identical starting pose with the same
      // automatic replay. Only the optional new E command differs.
      const a=fork(),b=fork();
      assert(a.sendEcho());assert(!a.sendEcho());b.directed({x:s.px,y:s.py});
      const v=a.state().run.memory.volley;
      assert.equal(v.length,r<6?1:2);
      assert.equal(new Set(v.map(k=>k.slot)).size,v.length);
      if(mode==='wide')assert.equal(m.cards[v[0].slot].area,Math.max(...m.cards.map(c=>c.area)));
      if(mode==='quick')assert.equal(m.cards[v[0].slot].length,Math.min(...m.cards.map(c=>c.length)));
      if(r>=6)report.teams++;
      // Replay the same cast with only orientation-specific attempts and
      // success counts forgotten. Keep every learned polygon and rival.
      const copy=storage(),raw=JSON.parse(state.record);
      for(const shape of raw.f.weave.memory.cards){shape.tries.fill(0);shape.hits.fill(0)}
      copy.record=JSON.stringify(raw);
      const fresh=boot(copy);assert(fresh.sendEcho());
      const changed=JSON.stringify(v)!==JSON.stringify(fresh.state().run.memory.volley);
      if(changed)report.historyChangedPlan++;
      for(let i=0;i<86;i++){a.step(dt);b.step(dt);fresh.step(dt)}
      const old=fresh.state();
      assert.deepEqual(old.e,baseline);
      const different=old.run.power!==a.state().run.power||old.parries!==a.state().parries||
        JSON.stringify(old.done)!==JSON.stringify(a.state().done);
      if(different){assert(changed);report.historyChangedOutcome++}
      else report.sameHistoryOutcome++;
      const at=a.state(),bt=b.state();
      assert.deepEqual(at.e,baseline);assert.deepEqual(bt.e,baseline);
      assert.deepEqual([at.px,at.py],[bt.px,bt.py]);
      report.counterfactuals++;
      if(at.run.power!==bt.run.power||at.done.length!==bt.done.length||at.parries!==bt.parries)report.changed++;
      info.extraSeeds+=at.done.length-bt.done.length;info.extraStars+=at.run.power-bt.run.power;
      info.extraParries+=at.parries-bt.parries;
      // Continue the main branch through the *middle* of an actual cast.
      assert(ui.sendEcho());for(let j=0;j<13;j++)ui.step(dt);
      assert(read().run.memory.volley.length>0);
      if(read().run.memory.volley[0].rotation)info.rotated++;
      restore();assert(!ui.sendEcho());assert.deepEqual(read().e,baseline);
      if(r===3){
        const paused=fork();paused.tuneEcho('off');
        assert(!paused.sendEcho());assert(!paused.state().run.memory.volley.length);assert(paused.state().run.ghostDone);
        assert(!/NaN|undefined/.test(paused.memoryBook()));
        // Simulate an older save (no school) and a broken optional school
        // record. The independent ledger survives in either case.
        for(const damage of [null,{cards:[null],mode:'auto'}]){
          const copy=storage(),record=JSON.parse(state.record);record.f.weave.memory=damage;
          copy.record=JSON.stringify(record);
          const migrated=boot(copy);assert(migrated.validMemory());assert.deepEqual(migrated.state().e,baseline)
        }
      }
    }
    const before=BigInt(read().e.score);
    for(let i=0;i<4500&&read().phase!==5;i++){
      if(i%10===0)ui.enter();ui.step(dt)
    }
    assert.equal(read().phase,5);assert(!ui.sendEcho());
    const b=read();assert(b.e.pending);assert.equal(b.e.log.length,r);
    assert.equal(BigInt(b.e.score)-before,BigInt(b.e.last.net));assert.equal(b.run.crown,0);
    assert.equal(b.run.power,b.run.gone.length);assert.equal(new Set(b.run.gone).size,b.run.power);
    const picked=ui.options().findIndex(x=>x.priority);
    ui.pick(String(picked+1));assert.equal(read().model.round,r+1);report.orders++;
    assert.equal(BigInt(read().e.score),BigInt(read().e.capital)+BigInt(read().e.cash));
    if(r<=2)assert.equal(read().run.memory.cards.length,r)
  }
  const m=read().run.memory;
  info.review=m.cards.map(c=>({generation:c.round,tries:c.tries,hits:c.hits}));
  assert(m.cards.some(c=>c.tries.some(x=>x>0)));
  report.runs.push(info)
}
for(const seed of [17,277,1741])for(const [w,h] of [[1366,768],[390,844]])go(w,h,seed);
assert(report.changed>report.counterfactuals*.75);
assert(report.historyChangedPlan>0);
assert(report.runs.some(v=>v.rotated>0));
assert(report.runs.some(v=>v.extraSeeds>0));
for(const r of [4,8,12,16,20,24]){
  for(const aspect of [.52,1,1.98]){
    const list=foes.wave(775,r,4),heat=Array(15).fill(0);heat[7]=12;
    const titan=list.find(k=>k.kind==='titan'),ban={};assert.equal(titan.mask,r/4%3===0?2:r/4%3-1);
    const a=clone(list),b=clone(list);
    let locked=false,fired=false;
    const pose={x:.42,y:.39,vx:.05,vy:-.01};
    for(let j=0;j<800;j++){
      const p=locked?{x:.9,y:.8,vx:.3,vy:.3}:pose;
      const from=clone(titan);foes.advance(list,dt,j*dt,p,aspect,r,4,heat);
      if(!locked){
        foes.advance(a,dt,j*dt,p,aspect,r,4,heat);
        foes.advance(b,dt,j*dt,p,aspect,r,4,Array(15).fill(0));
        if(titan.warning){
          locked=true;
          if(titan.mask===2){assert(titan.cut);assert.notEqual(titan.tx,b.at(-1).tx);report.diverted++}
          if(titan.mask===1)assert.equal(titan.bow.length,12);
          assert(titan.wind>=.7);report.attacks++;
          ban[titan.i]=j*dt+.8;
          foes.advance(a,dt,j*dt,p,aspect,r,4,heat,ban);
          assert(!a.at(-1).warning&&!a.at(-1).charging);report.cancelled++
        }
      }else{
        assert.deepEqual([titan.tx,titan.ty],[from.tx,from.ty]);
        if(from.charging){
          fired=true;
          const distance=Math.hypot((titan.x-from.x)*Math.max(1,aspect),(titan.y-from.y)*Math.max(1,1/aspect));
          assert(distance<=from.strike*dt+1e-8);
          if(!titan.charging){assert.deepEqual([titan.x,titan.y],[titan.tx,titan.ty]);break}
        }
      }
      assert(list.filter(x=>x.warning||x.charging).length<=1)
    }
    assert(locked&&fired)
  }
}
report.pass=true;
console.log(JSON.stringify(report,null,2));
