'use strict';
// node tests/sprint.cjs Stellar-Ascension.html > evidence/sprint.json
// Optional CHROMIUM=/path/to/chromium. Each language starts in a clean profile.
// Only ordinary Playwright keyboard, mouse and touch events affect game state.
// No game setters, synthetic time, saved fixtures, clipboard writes or network.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const {chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const sha=b=>createHash('sha256').update(b).digest('hex');
const campaign='infinite-evolution-stellar',date='2026-12-31',dated=campaign+'-'+date;
const cards='#fork:not([hidden]) button[data-pick]';
const report={passed:false,profiles:[],scope:'Offline Chromium. Seed 123. English desktop and French phone emulation. Enter to steer, 1 to invest, mouse or touch to preview sharing and rematch. Timings are active flight milliseconds and observed wall milliseconds including the first pause/reload. No external posting, gameplay injection or time manipulation.'};
function reconcile(e){
  assert.equal(BigInt(e.cash)+BigInt(e.capital),BigInt(e.score));
  assert.equal(BigInt(e.revenue)-BigInt(e.cost),BigInt(e.score));
  for(const k of ['score','cash','capital','sov','reserve'])assert(BigInt(e[k])>=0n,k)
}
async function play(browser,file,lang){
  const fr=lang==='fr',viewport=fr?{width:390,height:844}:{width:1152,height:720};
  const row={lang,viewport,orders:[],pageErrors:[],external:[],passed:false};
  report.profiles.push(row);
  const c=await browser.newContext({offline:true,serviceWorkers:'block',locale:lang+'-CA',viewport,
    deviceScaleFactor:1,hasTouch:fr,isMobile:fr,reducedMotion:'reduce'});
  try{
    const p=await c.newPage(),L=q=>p.locator(q);
    p.setDefaultTimeout(10000);
    p.on('pageerror',err=>row.pageErrors.push(err.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))row.external.push(r.url())});
    const click=s=>fr?L(s).first().tap():L(s).first().click();
    const focus=()=>L('#flight').focus();
    const press=k=>p.keyboard.press(k);
    const ready=async(query)=>{
      if(query===undefined)await p.reload();
      else await p.goto(pathToFileURL(file).href+'?lang='+lang+query);
      await L('#flight[data-renderer]').waitFor();await p.evaluate(()=>document.fonts.ready);
      assert.equal(await L('html').getAttribute('lang'),fr?'fr-CA':'en');
      await p.waitForFunction(()=>!!localStorage.getItem(storeKey));
      return p.evaluate(()=>storeKey);
    };
    const raw=k=>p.evaluate(key=>localStorage.getItem(key),k);
    const record=async()=>JSON.parse(await raw(row.slot));
    const snap=()=>p.evaluate(()=>({
      phase,round:model.round,done:done.slice(),ms:Math.round(1000*flightTime),
      raceMs:Sprint.elapsed(),crown:run.crown,goal:document.getElementById('goal').innerText,
      orders:e.log.length,pending:e.pending,net:e.score,active
    }));
    const bloom=async()=>{
      await focus();await press('Enter');
      await p.waitForFunction(()=>done.length>0);
      await press('p');await L('#sheet.pause[open]').waitFor();
    };
    // Build genuine, nonempty neighbouring slots through play. Record their
    // bytes after pagehide, which can legitimately save one final checkpoint.
    assert.equal(await ready(''),campaign);await bloom();
    assert.equal(await ready('&sky='+date),dated);await bloom();
    row.slot=await ready('&sprint=123');
    assert(![campaign,dated].includes(row.slot));
    const mode=await p.evaluate(()=>({sprint:Boolean(sprint),seed:Number(sprintSeed),ghost:Boolean(Sprint.hasGhost())}));
    assert.deepEqual(mode,{sprint:true,seed:123,ghost:false});
    const baseline={};
    for(const k of [campaign,dated]){
      const v=await raw(k);assert(JSON.parse(v).f.done.length>0);baseline[k]=sha(v)
    }
    assert.match(await L('#gen').innerText(),fr?/Sprint royal/i:/Crown Sprint/i);
    const fresh=await record();reconcile(fresh.e);assert.equal(fresh.race.ms,0);
    assert.equal(fresh.e.seed,123);assert.equal(fresh.e.log.length,0);assert.equal(fresh.e.score,'0');
    assert(!fresh.e.pending);assert.equal(fresh.f.phase,0);
    row.opening={seed:fresh.e.seed,order:fresh.f.id,goal:(await snap()).goal,ghost:mode.ghost};
    const ids=new Set();let total=0n;
    for(let n=1;n<=4;n++){
      const start=Date.now(),before=await record(),current=await snap();
      assert.equal(current.round,n);assert.equal(before.e.log.length,n-1);assert(!before.e.pending);
      assert.equal(current.crown,n===4?1:0);
      const order={round:n,goals:[],crownBefore:current.crown,inputs:0};
      row.orders.push(order);
      if(n===1){
        await bloom();order.inputs++;
        const paused=await snap(),saved=await record();
        await p.waitForTimeout(220);assert.deepEqual(await snap(),paused);
        assert.equal(await ready(),row.slot);
        const reopened=await record();
        assert.deepEqual(reopened.e,saved.e);assert.deepEqual(reopened.f.done,saved.f.done);
        assert.deepEqual(reopened.f.flightTime,saved.f.flightTime);assert(reopened.f.flightTime>0);
        assert.deepEqual(reopened.race,saved.race);assert.equal(saved.race.ms,paused.raceMs);
        row.pauseReload={preserved:true,blooms:saved.f.done.length,activeMs:paused.ms}
      }
      await focus();
      let state;
      for(;;){
        state=await snap();
        if(order.goals.at(-1)!==state.goal)order.goals.push(state.goal);
        if(state.orders===n)break;
        assert.equal(state.orders,n-1);assert(!state.pending);
        assert(Date.now()-start<45000,'Stalled on order '+n+' '+JSON.stringify(state));
        await press('Enter');order.inputs++;await p.waitForTimeout(145)
      }
      if(n<4)await L(cards).nth(2).waitFor();
      else await L('#sprintResult').waitFor();
      const {e:paid,f,race}=await record();
      const receipt=paid.last;
      assert.equal(paid.log.length,n);assert.equal(receipt.round,n);
      assert.equal(receipt.id,'123-'+n);assert(!ids.has(receipt.id));ids.add(receipt.id);
      assert.equal(f.done.length,3);assert.equal(f.weave.crown,0);assert.equal(f.phase,5);
      assert.equal(BigInt(receipt.revenue)-BigInt(receipt.cost),BigInt(receipt.net));
      assert(BigInt(receipt.net)>0n);total+=BigInt(receipt.net);
      assert.equal(BigInt(paid.score),total);reconcile(paid);
      assert(await p.evaluate(()=>Econ.valid(JSON.parse(localStorage.getItem(storeKey)).e)));
      Object.assign(order,{receipt:receipt.id,net:receipt.net,score:paid.score,
        activeMs:Math.round(f.flightTime*1000),raceMs:race.ms,observedMs:Date.now()-start,
        crownAfter:f.weave.crown,hits:f.hits,loops:f.weave.loops,stars:f.weave.power});
      assert(order.activeMs>0);
      assert(Math.abs(order.raceMs-before.race.ms-order.activeMs)<=1,'Sprint timer drift');
      if(n===4)break;
      assert(paid.pending);assert.equal(await L(cards).count(),3);
      order.purchase=await L(cards).first().getAttribute('data-pick');
      await focus();await press('1');await L('#fork').waitFor({state:'hidden'});
      const {e:next}=await record();reconcile(next);
      assert.equal(next.log.at(-1)[2],order.purchase);assert(!next.pending);
      assert.equal(next.score,paid.score);assert.equal(next.log.length,n);
      const spend=BigInt(next.capital)-BigInt(paid.capital);
      assert(spend>0n&&spend===BigInt(paid.cash)-BigInt(next.cash))
    }
    assert.equal(ids.size,4);
    const final=await record();row.result=await L('#sprintResult').innerText();
    assert.match(row.result,fr?/record|meilleur/i:/best|record/i);
    assert(final.e.pending&&final.race.finished&&final.race.eligible);
    const best=final.race.bestRun;assert.equal(best.ms,final.race.ms);
    assert.deepEqual(best.track.tracks.map(leg=>leg[0]),[1,2,3,4]);
    row.best={ms:best.ms,samples:best.track.tracks.map(leg=>(leg.length-2)/2),sha256:sha(JSON.stringify(best))};
    assert(row.best.samples.every(n=>n>1));
    const time=(best.ms/1000).toFixed(2).replace('.',fr?',':'.')+' s';
    assert(row.result.includes(time));
    assert.equal(await L(cards).count(),0);
    await press('1');assert.deepEqual((await record()).e,final.e);
    assert.equal(await ready(),row.slot);await L('#sprintResult').waitFor();
    assert.deepEqual((await record()).e,final.e);assert.deepEqual((await record()).race.bestRun,best);
    row.finishedReload=true;
    await L('#againSprint').waitFor();await L('#shareSprint').waitFor();
    await click('#shareSprint');
    const textarea=L('textarea:visible').first();await textarea.waitFor();
    row.share=await textarea.inputValue();
    const link=new URL(row.share.match(/https?:\/\/[^\s]+/)?.[0]);
    assert.equal(link.searchParams.get('sprint'),'123');
    assert.equal(link.searchParams.get('lang'),lang);
    assert.equal(link.searchParams.get('time'),String(best.ms));
    assert.deepEqual([...link.searchParams.keys()].sort(),['lang','sprint','time']);
    assert(row.share.includes(time));
    assert.match(row.share,fr?/fictif|monétaire/i:/fictional|cash value/i);
    assert.deepEqual((await record()).e,final.e);
    if(await L('#sheet[open]').count())await click('#sheet[open] button.close');
    await L('#againSprint').waitFor();await click('#againSprint');
    await L('#sprintResult').waitFor({state:'hidden'});
    await p.waitForFunction(()=>e.log.length===0&&e.score==='0'&&phase===0);
    const verifyRestart=async()=>{
      const replay=await record();assert.deepEqual(replay.e,fresh.e);assert.equal(replay.f.id,fresh.f.id);
      assert.deepEqual(replay.f.garden,fresh.f.garden);assert.equal(replay.f.done.length,0);
      assert.equal(replay.race.ms,0);assert.deepEqual(replay.race.bestRun,best);
      assert(await p.evaluate(()=>Boolean(Sprint.hasGhost())),'No best path available');
    };
    await verifyRestart();assert.equal(await ready(),row.slot);await verifyRestart();
    row.rematch={sameSeed:true,freshPortfolio:true,ghostAfterReload:true};
    await focus();await press('Enter');await p.waitForFunction(()=>done.length>0);
    assert.equal((await snap()).net,'0');
    for(const k of [campaign,dated])assert.equal(sha(await raw(k)),baseline[k],k+' changed');
    row.untouchedSlots=baseline;
    assert.deepEqual(row.pageErrors,[]);assert.deepEqual(row.external,[]);
    row.passed=true
  }catch(error){row.failure=String(error.stack).slice(0,1600)}
  finally{await c.close()}
}
async function main(){
  const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
  assert(/\.html$/i.test(file));const bytes=fs.readFileSync(file);
  Object.assign(report,{artifact:path.basename(file),bytes:bytes.length,sha256:sha(bytes)});
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,
    args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--num-raster-threads=1']});
  report.browser='Chromium '+b.version();
  try{for(const lang of ['en','fr'])await play(b,file,lang)}
  finally{await b.close()}
  assert.equal(sha(fs.readFileSync(file)),report.sha256,'HTML changed during run');
  report.passed=report.profiles.length===2&&report.profiles.every(r=>r.passed);
}
main().catch(e=>{report.failure=String(e.stack)}).finally(()=>{
  process.stdout.write(JSON.stringify(report,null,2)+'\n');
  if(!report.passed)process.exitCode=1
});
