'use strict';
// From game/ run CHROMIUM=/path/to/chromium node tests/focused-cards.cjs index.html
// Each context starts empty and offline. All game input is real keyboard input.
// Reload a paid receipt before each choice. If a number is ignored, test the
// remaining numbers on the same pending receipt and report a nonzero exit.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const {chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const report={passed:false,scope:'Offline Chromium, real clock, keyboard only. No save injection. Each requested number differs from the focused card.',profiles:[]};
const picks='#fork:not([hidden]) button[data-pick]';
async function test(browser,file,seed,lang){
  const query='?sprint='+seed+'&lang='+lang,key='infinite-evolution-stellar-sprint-'+seed;
  const row={query,passed:false,selections:[],errors:[],external:[]};report.profiles.push(row);
  const c=await browser.newContext({locale:lang+'-CA',offline:true,serviceWorkers:'block',
    viewport:{width:1120,height:700},reducedMotion:'reduce'});
  try{
    const p=await c.newPage();p.setDefaultTimeout(7000);
    p.on('pageerror',e=>row.errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))row.external.push(r.url())});
    const press=k=>p.keyboard.press(k);
    const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const focus=()=>p.evaluate(()=>document.activeElement.dataset.pick||document.activeElement.id||document.activeElement.tagName);
    const tabs=async(target)=>{
      for(let i=0;i<=24;i++){
        if(await focus()===target)return i;
        await press('Tab')
      }
      throw Error('Tab could not reach '+target+' from '+await focus())
    };
    const cards=()=>p.locator(picks).evaluateAll(bs=>bs.map(b=>b.dataset.pick));
    const panel=async()=>{
      await p.locator(picks).nth(2).waitFor();
      const a=await cards();assert.equal(a.length,3);assert.equal(new Set(a).size,3);return a
    };
    await p.goto(pathToFileURL(file).href+query);
    await p.locator('#flight[data-renderer]').waitFor();
    assert.equal(await p.locator('html').getAttribute('lang'),lang==='fr'?'fr-CA':'en');
    const initial=await read();assert.equal(initial.e.seed,seed);assert.equal(initial.e.log.length,0);
    for(let number=1;number<=3;number++){
      const entry={number,passed:false,guideInputs:0};row.selections.push(entry);
      const start=Date.now();
      if(!(await read()).e.pending){
        await tabs('flight');
        for(;;){
          const ready=await p.evaluate(()=>!!document.querySelector('#fork:not([hidden]) [data-pick]'));
          if(ready)break;
          assert(Date.now()-start<32000,'Stalled before receipt '+number);
          await press('Enter');entry.guideInputs++;await p.waitForTimeout(150)
        }
      }
      const choices=await panel(),paid=await read();
      assert(paid.e.pending&&paid.f.phase===5);assert.equal(paid.e.log.at(-1)[2],null);
      assert.equal(paid.e.last.id,seed+'-'+paid.e.log.length);
      assert.equal(BigInt(paid.e.last.net),BigInt(paid.e.last.revenue)-BigInt(paid.e.last.cost));
      Object.assign(entry,{generation:paid.e.log.length,receipt:paid.e.last.id,net:paid.e.last.net,
        score:paid.e.score,options:choices,requested:choices[number-1]});
      await p.reload();assert.deepEqual(await panel(),choices);
      assert.deepEqual((await read()).e,paid.e);entry.reloadExact=true;
      await tabs('flight');
      if(number!==2){
        await press('Enter');
        entry.extraEnterFocus=await focus();
        assert(choices.includes(entry.extraEnterFocus),'First Enter should focus a real card without buying')
      }
      const expectedFocus=choices[number%3];
      entry.tabs=await tabs(expectedFocus);entry.focused=await focus();
      assert.notEqual(entry.focused,entry.requested);assert.deepEqual((await read()).e,paid.e);
      entry.hint=await p.locator('#fork .tapnow').innerText();
      await press(String(number));
      await p.waitForTimeout(80);
      const after=await read(),e=after.e;
      Object.assign(entry,{pending:e.pending,selected:e.log.at(-1)[2],panelVisible:await p.locator('#fork').isVisible(),
        focusAfter:await focus(),elapsedMs:Date.now()-start});
      if(e.pending){
        entry.failure='Number '+number+' left '+entry.receipt+' pending while '+entry.focused+' had focus';
        assert.deepEqual(e,paid.e);continue
      }
      assert.equal(entry.selected,entry.requested,'Number bought the wrong upgrade');
      assert.equal(entry.panelVisible,false);assert.equal(e.score,paid.e.score);assert.equal(e.log.length,paid.e.log.length);
      assert.equal(after.f.id,seed+'-'+(e.log.length+1));
      for(const k of Object.keys(e.levels))assert.equal(e.levels[k],paid.e.levels[k]+Number(k===entry.requested));
      const cost=BigInt(e.capital)-BigInt(paid.e.capital);
      assert(cost>0n&&cost===BigInt(paid.e.cash)-BigInt(e.cash));
      assert.equal(BigInt(e.score),BigInt(e.capital)+BigInt(e.cash));
      entry.spent=String(cost);entry.passed=true
    }
    assert.deepEqual(row.external,[]);assert.deepEqual(row.errors,[]);
    row.passed=row.selections.every((o,i)=>o.passed&&o.generation===i+1)
  }catch(e){row.failure=String(e.stack)}finally{await c.close()}
}
(async()=>{
  const file=path.resolve(process.argv[2]||'index.html');
  report.sha256=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,
    args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--num-raster-threads=1']});
  try{
    report.browser=browser.version();
    await test(browser,file,51237,'en');await test(browser,file,51238,'fr');
    report.passed=report.profiles.every(p=>p.passed)
  }finally{await browser.close()}
})().catch(e=>{report.failure=String(e.stack)}).finally(()=>{
  if(!report.passed)process.exitCode=1;
  console.log(JSON.stringify(report,null,2))
});
