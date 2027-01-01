'use strict';
// node challenge.cjs path/to/game > challenge.json
// Drives the same eight-flight sequence through the game and the modal's click
// handler. Only the display, storage and seed source are replaced. No browser.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=[process.argv[2],path.resolve(__dirname,'..'),process.cwd(),path.resolve(process.cwd(),'game')].find(p=>p&&fs.existsSync(path.join(p,'tests/routes.cjs')));
assert(root,'Pass the source directory containing tests/routes.cjs');
const dir=path.resolve(root,'tests'),text=fs.readFileSync(path.join(dir,'routes.cjs'),'utf8');
const end=text.indexOf('const B=BigInt,rounds=');
assert(end>0);
const prefix=text.slice(0,end)
  .replace('getRandomValues:()=>[seedValue]','getRandomValues:()=>[seedValue()]')
  .replace('addEventListener(){},append()','listeners:{},addEventListener(k,fn){this.listeners[k]=fn},append()')
  .replace('directed,dispatchField,goals,step,',
    'click:id=>sheet.listeners.click({target:{closest:()=>({dataset:{act:id}})}}),progress:()=>phase*32+done.length*4+Number(blocked)*2+Number(!!bonus),directed,dispatchField,goals,step,');
const {create,storage,src}=new Function('require','__dirname',prefix+'\nreturn {create,storage,src}')(require,dir);
const hash=x=>crypto.createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const B=BigInt,higher=(a,b)=>B(a)>B(b)?a:b;
const stats={deliveries:0,recoveries:0,challengeFinishes:0,continuations:0,reloads:0,sameSkyResets:0,newSkyResets:0,
  deterministicReplays:0,alternativeChanged:0,alternativeHigher:0,alternativeLower:0,forecastHigher:0,newSkyHigher:0,recordNeutralChecks:0};
const summary={sourceSha256:hash(src),scope:'Original source and UI handlers with in-memory display, local storage and deterministic seeds. No real browser, network, external payments or anti-cheat assurance.',
  protocol:'Seeds 1–12 per layout. Fly by Enter and request the signaled crystal. Compare the forecast upgrade with the highest-capacity non-forecast upgrade. The forecast goes first on odd seeds. Replay the starting policy in the other language, then switch policy on the same sky. Finally reset to seed +1000 and use the forecast. Flight nine checks that lifetime earnings can grow while the eight-flight result stays fixed.',
  stats,examples:[]};
const modes=[[1366,768],[390,844]],ticks=90;
async function check(w,h,seed){
  const mem=storage(),queue=[seed,seed+1000],next=()=>{assert(queue.length);return queue.shift()};
  let ui=create(w,h,mem,next);
  ui.editSetting('sound');
  const initial=structuredClone(ui.state());
  const record=()=>{const {eight,skyBest,eightBest,best}=JSON.parse(mem.record);return {eight,skyBest,eightBest,best}};
  const expect={eight:'0',skyBest:'0',eightBest:'0',best:'0'};
  function verifyMarks(){assert.deepEqual(record(),expect)}
  function reload(){
    ui.save();const before=JSON.stringify(ui.state().e);
    ui=create(w,h,mem,next);assert.equal(JSON.stringify(ui.state().e),before);
    assert(ui.valid());verifyMarks();stats.reloads++;
  }
  async function reset(same){
    ui.openPage('pause');await ui.click('restart');assert.equal(ui.state().page,'restart');
    const id=same?'same':'confirm';assert(ui.html().includes('data-act="'+id+'"'));
    await ui.click(id);
    expect.eight='0';
    if(same)stats.sameSkyResets++;else{expect.skyBest='0';stats.newSkyResets++}
    verifyMarks();reload();
    const a=ui.state();
    assert.equal(a.e.seed,same?seed:seed+1000);
    assert.equal(a.phase,0);assert.equal(a.model.round,1);assert(!a.page);
    assert.deepEqual(a.e.log,[]);assert(!a.e.pending&&!a.e.last&&!a.e.orbit);
    for(const k of ['score','sov','volume','reserve','cash','capital','cost','revenue'])assert.equal(a.e[k],'0');
    assert(Object.values(a.e.levels).every(x=>x===0));assert.equal(a.e.kits,'1');
    assert(!a.delegate&&a.chain===0&&a.hits===0&&!a.bonus);
    if(same){
      assert.deepEqual(a.e,initial.e);assert.deepEqual(a.garden,initial.garden);
      assert.equal(a.px,initial.px);assert.equal(a.py,initial.py);
    }
  }
  function run(policy,count){
    const signals=[],ledger=[],times=[],choices=[];let earned=0n;
    for(let n=1;n<=count;n++){
      const a=ui.state(),m=a.model;
      assert.equal(m.round,n);assert.equal(B(a.e.score),earned);
      signals.push([m.id,m.fieldHint,m.bonus,m.priority,a.garden.beds.map(b=>[b.kind,b.rate])]);
      let tried=false;
      for(let k=0;k<24&&ui.state().phase<5;k++){
        const s=ui.state(),progress=ui.progress(),old=JSON.stringify(s.e);
        if(n>1&&s.phase===1&&!s.bonus&&!tried){ui.crystal();tried=true}
        else ui.enter();
        let j=0;while(j++<ticks*8&&progress===ui.progress())ui.step(1/ticks);
        assert.notEqual(ui.progress(),progress,'Stalled on '+[policy,seed,n,s.phase]);
        if(s.phase===4){assert.equal(JSON.stringify(ui.state().e),old);stats.recoveries++}
      }
      for(let q=0;q<ticks&&!ui.state().page;q++)ui.step(1/ticks);
      const x=ui.state(),r=x.e.last;
      assert.equal(x.page,'buy');assert(x.e.pending&&ui.valid());assert.equal(x.e.log.length,n);
      assert.equal(r.round,n);assert.equal(B(r.net),B(r.revenue)-B(r.cost));
      earned+=B(r.net);
      assert.equal(B(x.e.score),earned);assert.equal(B(x.e.capital)+B(x.e.cash),earned);
      ledger.push(hash(x.e));times.push(x.flightTime);stats.deliveries++;
      expect.best=higher(expect.best,String(earned));
      if(n===8){
        expect.eight=String(earned);expect.eightBest=higher(expect.eightBest,expect.eight);
        expect.skyBest=higher(expect.skyBest,expect.eight);stats.challengeFinishes++;
        assert(ui.html().includes('id="eight"'));assert(ui.html().includes(x.fr?'Huit vols':'Eight flights'));
        reload();assert(ui.html().includes('id="eight"'));
        assert.equal(hash(ui.state().e),ledger.at(-1));stats.recordNeutralChecks++;
      }else{
        assert(!ui.html().includes('id="eight"'));
        if(n>8){assert(B(expect.eight)<earned);stats.continuations++;reload()}
      }
      verifyMarks();
      if(n<count){
        const opts=ui.options(),o=policy==='alternate'?
          opts.filter(o=>!o.priority).reduce((a,b)=>B(a.units)>=B(b.units)?a:b):opts.find(o=>o.priority);
        choices.push(o.key);ui.buy(o.key);assert.equal(B(ui.state().e.score),earned);verifyMarks();
      }
    }
    return {signals,ledger,times,choices,eight:expect.eight};
  }
  const firstPolicy=seed%2?'forecast':'alternate',otherPolicy=seed%2?'alternate':'forecast';
  const base=run(firstPolicy,9);
  await reset(true);ui.editSetting('lang');
  const same=run(firstPolicy,8);
  for(const k of ['signals','ledger','times'])assert.deepEqual(same[k],base[k].slice(0,8));
  assert.equal(same.eight,base.eight);stats.deterministicReplays++;
  await reset(true);const alt=run(otherPolicy,8);
  assert.deepEqual(alt.signals,same.signals);assert.equal(alt.ledger[0],same.ledger[0]);
  assert(alt.choices.every((v,i)=>v!==same.choices[i]));
  if(alt.eight!==same.eight){stats.alternativeChanged++;stats[B(alt.eight)>B(same.eight)?'alternativeHigher':'alternativeLower']++}
  const forecast=firstPolicy==='forecast'?base.eight:alt.eight;
  const nonForecast=firstPolicy==='forecast'?alt.eight:base.eight;
  if(B(forecast)>B(nonForecast))stats.forecastHigher++;
  const prior=expect.eightBest;assert.equal(prior,higher(forecast,nonForecast));
  await reset(false);const different=run('forecast',8);assert.notDeepEqual(different.signals,same.signals);
  if(B(different.eight)>B(prior))stats.newSkyHigher++;
  assert.equal(record().skyBest,different.eight);assert.equal(record().eightBest,higher(prior,different.eight));
  assert.equal(queue.length,0);
  summary.examples.push({w,h,seed,firstPolicy,first:base.eight,replay:same.eight,alternative:alt.eight,forecast,nonForecast,newSky:different.eight,overallEight:expect.eightBest,lifetimeRecord:expect.best});
}
(async()=>{
  for(const [w,h] of modes)for(let seed=1;seed<=12;seed++)await check(w,h,seed);
  assert.equal(stats.deterministicReplays,24);assert(stats.alternativeHigher>0&&stats.alternativeLower>0);assert.equal(stats.alternativeChanged,stats.alternativeHigher+stats.alternativeLower);
  assert.equal(stats.deliveries,792);assert.equal(stats.recoveries,96);assert.equal(stats.challengeFinishes,96);
  console.log(JSON.stringify(summary,null,2));
})().catch(err=>{console.error(err);process.exitCode=1});
