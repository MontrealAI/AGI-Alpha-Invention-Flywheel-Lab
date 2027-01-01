'use strict';
// node tests/weave.cjs > evidence/weave.json
// Inputs are direction, assisted flight and dispatch. No scene, collision,
// harvest, payment or recovery is injected. The display and storage are stubs.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const harness=fs.readFileSync(__dirname+'/routes.cjs','utf8');
const end=harness.indexOf('const B=BigInt,rounds=');
assert(end>0);
const read=`
const Takeoff={first:()=>false,orbit:()=>false,reset(){},hit:()=>false,guide:()=>false,launching:()=>false,touch:()=>false,input(){},step(){},hud(){},pick:()=>""};
let observed=[];
const originalIgnite=ignite;
ignite=(path,echo=false)=>{
  const pending=sparks.filter(a=>a.alive),ledger=JSON.stringify(e),oldPower=run.power;
  const seeds=leaves.filter(a=>relevant(a)),radius=fieldReach();
  const crown=run.crown;
  originalIgnite(path,echo);
  observed.push({path,echo,ledgerUntouched:ledger===JSON.stringify(e),pending,seeds,
    radius,x:px,y:py,oldPower,power:run.power,alive:sparks.map(a=>a.alive),
    harvested:done.slice(),beforeCrown:crown,crown:run.crown});
};
`;
const shim=harness.slice(0,end)
  .replace("'flight','field','guide'","'flight','field','encounters','memory','weave','guide'")
  .replace("search:'?mode=garden'","search:''")
  .replace('querySelector(){return el()}',`querySelector(){return el()},querySelectorAll(selector){
    if(selector!=='[data-pick]')return [];
    return [...String(this.innerHTML).matchAll(/data-pick="([^"]+)"/g)].map(m=>({...el(),dataset:{pick:m[1]}}))
  }`)
  .replace('launch();',read+'launch();')
  .replace('state:()=>({e,garden,','state:()=>({arcade,run,sparks,unit,arcBounds,leaves,parries,e,garden,')
  .replace('directed,dispatchField,goals,step,',
    `events:()=>observed.splice(0),directed,dispatchField,goals,step,
     pick:key=>document.listeners.keydown({key,preventDefault(){},target:canvas}),
     fork:()=>$('fork'),`);
const {create,storage,src}=new Function('require','__dirname',shim+'\nreturn {create,storage,src}')(require,__dirname);
const B=BigInt,dt=1/90,copy=x=>JSON.parse(JSON.stringify(x));
const num=x=>Number(x.toFixed(3)),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const stats={deliveries:0,reloads:0,archives:0,unpaidTicks:0,closures:0,echoes:0,echoesInherited:0,
  boundaryStars:0,areaStars:0,areaSeeds:0,openingLoopsReplayed:0,echoStars:0,echoSeeds:0,crowns:0,titans:0,reboots:0,reproofs:0};
const report={sourceSha256:hash(src),scope:'Default arcade. Actual motion, foes, loop closure, growth, proof, purchase and payment functions. Keyboard selections on a stub DOM with in-memory storage. No rendering, browser or network.',
  protocol:'90 simulation ticks per second. Enter assists navigation. Every policy requests the signaled crystal after harvest and invests in the forecast upgrade. Parallel sends extra fields to distant gardens when available. Loop first flies a ten-sided circuit around the first garden position. Time excludes menus. Separate recovery and endurance exercises do not enter the matched averages.',
  stats,matched:[],summary:{},endurance:[]};
const distance=(s,a)=>Math.hypot(a.x-s.px,a.y-s.py);
// Count crossings above the point independently of the engine's horizontal ray.
function interior(p,path){
  let n=0,a=path.at(-1);
  for(const b of path){
    const dx=b.x-a.x,dy=b.y-a.y,r=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
    if(Math.hypot(a.x+dx*r-p.x,a.y+dy*r-p.y)<1e-7)return null;
    if((a.x>p.x)!==(b.x>p.x)&&a.y+(p.x-a.x)*(b.y-a.y)/(b.x-a.x)<p.y)n++;
    a=b;
  }
  return n%2===1;
}
function session(w,h,seed){
  const mem=storage();let ui=create(w,h,mem,seed);
  ui.editSetting('sound');assert(ui.state().arcade);
  let score=0n,ticks=0,opening=null;
  const state=()=>ui.state();
  function reload(){
    ui.save();const a=copy(state());ui=create(w,h,mem,seed);const b=state();
    for(const k of ['e','run','phase','done','garden','hits','bonus','chain','blocked','parries'])
      assert.deepEqual(b[k],a[k],'Restore '+k);
    assert(ui.valid());stats.reloads++;
  }
  function tick(){
    const a=state(),oldPower=a.run.power,armor=a.run.armor,crown=a.run.crown;
    const count=a.e.log.length,oldScore=a.e.score,volume=a.e.volume;
    ui.step(dt);ticks++;const b=state();
    if(b.e.log.length===count){
      assert.equal(b.e.score,oldScore);assert.equal(b.e.volume,volume);
      if(!b.e.pending)stats.unpaidTicks++;
    }else{
      assert.equal(a.phase,3);assert.equal(b.done.length,3);assert.equal(b.e.log.length,count+1);
      assert(b.e.pending);const r=b.e.last;
      assert.equal(B(r.revenue),B(r.units)*B(r.price));assert(B(r.marketSpend)<=B(r.budget));
      assert.equal(B(r.net),B(r.revenue)-B(r.cost));score+=B(r.net);
      assert.equal(B(b.e.score),score);assert.equal(B(b.e.cash)+B(b.e.capital),score);
      assert.equal(B(r.sov),B(r.grossSov)-B(r.grossSov)*B(r.cost)/B(r.revenue));
      stats.deliveries++;
    }
    if(crown>b.run.crown){stats.crowns+=crown-b.run.crown;if(!b.run.crown)stats.titans++}
    if(armor===1&&b.run.armor===3){
      stats.reboots++;
      assert.equal(b.hits,a.hits+1);
      if(a.phase<=1)assert.equal(b.run.power,Math.max(0,oldPower-8));
    }
    assert.equal(b.run.power,b.run.gone.length);
    if(ticks%45===0){
      assert.equal(new Set(b.run.gone).size,b.run.power);
      const taken=b.run.gone.concat(b.run.life.stolen);
      assert.equal(new Set(taken).size,taken.length);
      assert.equal(b.sparks.filter(a=>!a.alive).length,taken.length);
      assert(taken.every(id=>!b.sparks[id].alive))
      assert(b.run.pack.filter(f=>f.charging||f.warning).length<=1);
    }
    for(const ev of ui.events()){
      assert(ev.ledgerUntouched);assert(ev.path.length>=3);
      const taken=ev.pending.filter(p=>{
        const test=interior(p,ev.path);
        if(test===null)stats.boundaryStars++;
        else assert.equal(!ev.alive[p.idx],test);
        return !ev.alive[p.idx];
      });
      assert.equal(ev.power-ev.oldPower,taken.length);
      for(const p of taken)assert.equal(ev.alive[p.idx],false);
      const seeds=ev.seeds.filter(p=>ev.harvested.includes(p.id));
      for(const p of seeds)assert.notEqual(interior(p,ev.path),false);
      if(ev.echo){
        stats.echoes++;stats.echoStars+=taken.length;stats.echoSeeds+=seeds.length;assert.equal(ev.crown,ev.beforeCrown);
        const R=b.arcBounds;
        assert.deepEqual(ev.path,b.run.echo.map(p=>({x:R.l+p.x*R.w,y:R.t+p.y*R.h})));
        if(b.model.round===2&&opening&&JSON.stringify(b.run.echo)===JSON.stringify(opening))stats.openingLoopsReplayed++;
      }
      else{
        const area2=ev.path.reduce((s,p,i,a)=>s+p.x*a[(i+1)%a.length].y-p.y*a[(i+1)%a.length].x,0);
        const exact=ev.path[0].x===ev.path.at(-1).x&&ev.path[0].y===ev.path.at(-1).y;
        assert(Math.abs(area2)>(exact?.0056:.009)*b.unit*b.unit);
        stats.closures++;
        stats.areaStars+=taken.filter(p=>interior(p,ev.path)&&Math.hypot(p.x-ev.x,p.y-ev.y)>ev.radius*1.08).length;
        stats.areaSeeds+=seeds.filter(p=>Math.hypot(p.x-ev.x,p.y-ev.y)>ev.radius).length;
      }
    }
  }
  function circle(){
    const s=state(),before=s.run.loops;
    const center=s.leaves[0];
    const middle=h>=w?[.62,.453]:[.362,.49],R=s.arcBounds;
    const x=R.l+middle[0]*R.w,y=R.t+middle[1]*R.h;
    const start=Math.atan2(s.py-y,s.px-x),r=.176*s.unit;
    for(let i=0;i<=10&&state().run.loops===before;i++){
      const a=start+Math.PI*i/5,p={x:x+r*Math.cos(a),y:y+r*Math.sin(a)};
      ui.directed(p);let k=0;
      while(distance(state(),p)>2&&state().run.loops===before&&k++<200)tick();
      assert(k<200,'Failed to steer to vertex');
    }
    const b=state();
    assert(b.run.loops>before,'Loop not recognized');
    assert(b.run.capture.length>=6);assert.equal(b.e.score,String(score));
    if(b.model.round===1){assert(b.done.includes(center.id));assert(b.run.power>0);opening=copy(b.run.capture)}
  }
  function patrol(until,side){
    // A stopped first-flight pilot has reading time. Fly across a live
    // patrol to exercise contact and re-proof instead of waiting for damage.
    const R=state().arcBounds;
    for(let i=0;i<90*60&&until();i++){
      if(i%14===0)ui.directed({x:R.l+side*R.w,y:R.t+(.62+.3*Math.sin(i/40))*R.h});
      tick();
    }
  }
  function absorb(){
    const a=state();const spark=a.sparks.slice().sort((p,q)=>distance(a,p)-distance(a,q))[0];
    ui.directed(spark);let i=0;
    while(!state().run.power&&i++<260)tick();
    assert(state().run.power>0);
    const R=state().arcBounds;
    ui.directed({x:R.l+.08*R.w,y:R.t+.54*R.h});
    const before=stats.reboots;
    for(let k=0;k<90;k++)tick();
    const resting=state().hits;
    for(let k=0;k<90*5;k++)tick();
    assert.equal(state().hits,resting,'Stationary pilot hit during reading time');
    // Complete the safe opening, then fly into the live patrol.
    ui.directed(state().leaves[0]);
    for(let n=0;n<220&&!state().done.length;n++)tick();
    patrol(()=>stats.reboots===before,.12);
    assert(stats.reboots>before,'No reboot from live hits');assert.equal(state().e.score,'0');
    const result={hits:state().hits,time:num(state().clock),armor:state().run.armor};
    reload();return result;
  }
  function flight(policy,restore=false,loseProof=false){
    const s=state(),n=s.model.round;
    assert.equal(s.phase,0);assert.equal(s.e.log.length,n-1);assert.equal(B(s.e.score),score);
    const inherited=copy(s.run.echo),initial=s.run.crown;
    assert.equal(initial,n%4===0?1+Number(n>=12):0);
    if(policy==='loop')circle();
    if(policy==='parallel'){
      for(const p of ui.goals().slice().sort((p,q)=>distance(s,q)-distance(s,p)))
        if(!ui.dispatchField(p))break;
    }
    if(restore)reload();
    let tried=false,next=0,archive=null,checkpoint=false;
    for(let i=0;i<90*45&&state().phase<5;i++){
      const a=state(),priorLength=a.done.length;
      if(a.phase===3&&loseProof){
        // Drift out of shelter with an accepted proof but no settlement.
        const before=JSON.stringify(a.e),R=a.arcBounds;
        ui.directed({x:R.l+.91*R.w,y:R.t+.87*R.h});
        patrol(()=>state().phase===3,.88);
        assert.equal(state().phase,2);assert.equal(state().run.armor,3);
        assert.equal(JSON.stringify(state().e),before);
        reload();stats.reproofs++;loseProof=false;next=0;continue;
      }
      if(restore&&!checkpoint&&a.run.pack.some(f=>f.warning>0)){
        reload();checkpoint=true;next=0;
      }
      if(a.phase===4&&!archive){archive=JSON.stringify(a.e);if(restore)reload();next=0}
      if(!next){
        if(a.phase===1&&n>1&&!tried&&!a.bonus){ui.crystal();tried=true;next=115}
        else{assert(ui.next(),'No target '+[seed,n,a.phase]);ui.enter();next=11}
      }
      tick();next--;
      if(a.phase!==state().phase||priorLength!==state().done.length||state().bonus!==a.bonus)next=0;
    }
    const b=state();
    assert.equal(b.phase,5,'Flight stalled '+[w,h,seed,policy,n,b.phase,b.run.power,b.run.crown,b.hits,ui.next()]);
    assert.equal(b.e.log.length,n);assert(b.e.pending&&ui.valid());assert.equal(b.run.crown,0);
    if(archive){assert.equal(JSON.stringify(b.e),archive);stats.archives++}
    assert.equal(!!archive,n%5===0);
    if(inherited.length&&b.run.life.lead){
      const casts=b.run.life.wings;
      assert(casts.some(a=>a.closed&&a.h));
      stats.echoes++;stats.echoStars+=casts.reduce((v,c)=>v+(c.h?.stars||0),0);
      if(n===2&&opening&&JSON.stringify(inherited)===JSON.stringify(opening))stats.openingLoopsReplayed++
    }
    if(inherited.length){assert(b.run.ghostDone);assert.deepEqual(inherited,b.run.echo);stats.echoesInherited++}
    if(restore)reload();
    const route=copy(b.run.capture.length?b.run.capture:b.run.echo),options=ui.options(),opt=options.find(o=>o.priority);
    assert.equal(ui.fork().hidden,false);
    assert.deepEqual(ui.fork().querySelectorAll('[data-pick]').map(b=>b.dataset.pick),options.map(o=>o.key));
    if(n%2){ui.pick('Enter');assert.equal(state().e.pending,true,'guidance must not invest')}
    ui.pick(n%2?'Enter':String(options.indexOf(opt)+1));const end=state();
    assert.equal(ui.fork().hidden,true);assert.equal(end.e.log.at(-1)[2],opt.key);
    assert(!end.e.pending);assert.equal(end.stats.units,opt.units);assert.equal(B(end.e.score),score);
    assert.deepEqual(end.run.echo,route);assert.equal(end.run.ghostDone,!!end.run.life.lead);
    return {seconds:b.flightTime,score:String(score),hits:b.hits,power:b.run.power,loops:b.run.loops,
      dispatches:b.garden.spent,stage:b.model.stage,echo:b.run.ghostDone};
  }
  return {flight,absorb,state};
}
const sizes=[[1366,768],[390,844]],policies=['direct','parallel','loop'],runs=6,rounds=8;
const sums={};
for(const k of policies)sums[k]={net:0n,seconds:0,hits:0,stars:0,loops:0,echoes:0,dispatches:0};
for(const [w,h] of sizes)for(let seed=1;seed<=runs;seed++){
  const matches={};
  for(const k of policies){
    const player=session(w,h,seed),s=sums[k];let x;
    for(let i=1;i<=rounds;i++){
      x=player.flight(k);
      s.seconds+=x.seconds;s.stars+=x.power;s.loops+=x.loops;s.hits+=x.hits;s.echoes+=Number(x.echo);
      s.dispatches+=x.dispatches;
    }
    matches[k]=x.score;s.net+=B(x.score);
  }
  report.matched.push({w,h,seed,netUSD:matches});
}
for(const [k,v] of Object.entries(sums)){
  const size=sizes.length*runs;
  report.summary[k]={...v,net:String(v.net),meanNetUSD:num(Number(v.net)/size),seconds:num(v.seconds),meanSeconds:num(v.seconds/size)};
}
assert(sums.parallel.dispatches>0);assert(sums.loop.echoes>0);assert(stats.areaStars&&stats.areaSeeds&&stats.echoStars);
assert(stats.openingLoopsReplayed>0);
for(const [w,h] of sizes){
  const player=session(w,h,47),recovery=player.absorb(),stages=new Set();let x;
  for(let n=1;n<=28;n++){
    x=player.flight(n===1?'direct':n%3===0?'parallel':'loop',n<4||n%4===0||n%5===0,n===1);
    stages.add(x.stage);
  }
  assert.equal(stages.size,6);
  report.endurance.push({w,h,recovery,flights:28,netUSD:x.score,stages:[...stages]});
}
assert.equal(stats.deliveries,344);assert.equal(stats.archives,46);assert.equal(stats.titans,86);
assert.equal(stats.echoes,stats.echoesInherited);assert.equal(stats.reproofs,2);
console.log(JSON.stringify(report,null,2));
