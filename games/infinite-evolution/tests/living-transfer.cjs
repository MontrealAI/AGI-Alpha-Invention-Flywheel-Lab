'use strict';
// node tests/living-transfer.cjs Infinite-Evolution-Arcade.html > evidence/living-transfer.json
// Optional CHROMIUM=/path/to/chromium and SHOTS=directory.
// Two isolated profiles, no fixtures or game state writes. Only localStorage
// denial in the receiving browser is simulated. Altered JSON is selected
// through the file chooser and must be refused before confirmation.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const {chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const hash=b=>createHash('sha256').update(b).digest('hex'),digest=x=>hash(JSON.stringify(x));
const key='infinite-evolution-living',cards='#fork:not([hidden]) button[data-pick]';
const report={passed:false,scope:'Offline Chromium. Real English desktop campaign and JSON download, fresh French touch emulation with localStorage denied, native file chooser, living tree, edited records, pupil disabled and enabled. No network, clock override or gameplay injection. Consistency checks do not authenticate local scores.',
  deliveries:[],profiles:[],refused:[],screens:[],errors:[],external:[]};
function reconcile(e){
  assert.equal(BigInt(e.score),BigInt(e.cash)+BigInt(e.capital));
  assert.equal(BigInt(e.score),BigInt(e.revenue)-BigInt(e.cost))
}
async function profile(browser,url,fr){
  const lang=fr?'fr-CA':'en',viewport=fr?{width:390,height:844}:{width:960,height:620};
  const c=await browser.newContext({offline:true,serviceWorkers:'block',acceptDownloads:true,
    locale:fr?'fr-CA':'en-CA',viewport,deviceScaleFactor:1,hasTouch:fr,isMobile:fr,reducedMotion:'reduce'});
  const meta={lang,viewport,downloads:0,choosers:0};report.profiles.push(meta);
  const p=await c.newPage(),at=s=>p.locator(s).first();
  p.on('pageerror',e=>report.errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.external.push(r.url())});
  p.setDefaultTimeout(10000);
  if(fr)await p.addInitScript(()=>{
    window.localStorageDenials=0;
    Object.defineProperty(window,'localStorage',{get(){
      window.localStorageDenials++;throw new DOMException('Storage unavailable','SecurityError')
    }})
  });
  await p.goto(url+'?lang='+(fr?'fr':'en'));
  await at('#flight[data-renderer]').waitFor();await p.evaluate(()=>document.fonts.ready);
  assert.equal(await at('html').getAttribute('lang'),lang);
  assert.deepEqual(await p.evaluate(()=>({k:storeKey,n:e.log.length,score:e.score})),{k:key,n:0,score:'0'});
  if(fr){meta.denied=await p.evaluate(()=>window.localStorageDenials);assert(meta.denied>0)}
  const click=s=>fr?at(s).tap():at(s).click();
  const pause=async()=>{await click('#pause');await at('#sheet.pause[open] #exportSave').waitFor()};
  const resume=async()=>{await click('#sheet [data-act=resume]');await at('#sheet').waitFor({state:'hidden'})};
  const shot=async suffix=>{
    if(!process.env.SHOTS)return;
    fs.mkdirSync(process.env.SHOTS,{recursive:true});
    const name='living-'+lang+'-'+suffix+'.png';
    const bytes=await p.screenshot({path:path.join(process.env.SHOTS,name)});
    report.screens.push({name,sha256:hash(bytes)})
  };
  const download=async()=>{
    const [d]=await Promise.all([p.waitForEvent('download'),click('#exportSave')]);
    const name=d.suggestedFilename();assert.match(name,/\.json$/i);
    const buffer=fs.readFileSync(await d.path()),value=JSON.parse(buffer.toString('utf8'));
    meta.downloads++;assert.equal(value.format,'Infinite Evolution Arcade / 1');
    assert.equal(value.mode,'arcade');assert.equal(value.sky,'');reconcile(value.e);
    return {input:{name,mimeType:'application/json',buffer},value}
  };
  const choose=async input=>{
    const [picker]=await Promise.all([p.waitForEvent('filechooser'),click('#importSave')]);
    await picker.setFiles(input);meta.choosers++
  };
  const restore=async checkpoint=>{
    await choose(checkpoint.input);await at('#cancelSave').waitFor();
    const preview=await at('#saveFeedback').innerText();
    assert.match(preview,/Remplacer cette partie/);
    const score=new Intl.NumberFormat('fr-CA').format(BigInt(checkpoint.value.e.score));
    assert(preview.replace(/\s/g,'').includes(score.replace(/\s/g,'')));
    meta.preview=preview;
    await click('#restoreSave');await at('#sheet').waitFor({state:'hidden'});
    assert.equal(await at('html').getAttribute('lang'),lang);
    await pause()
  };
  return {c,p,at,click,pause,resume,shot,download,choose,restore}
}
// Compare gameplay records, not viewport-relative player coordinates.
function same(actual,expected){
  assert.deepEqual(actual.e,expected.e);
  for(const k of ['id','phase','done','hits','parries','flightTime','clock'])
    assert.deepEqual(actual.f[k],expected.f[k],k);
  for(const k of ['life','memory','power','gone','loops'])
    assert.deepEqual(actual.f.weave[k],expected.f.weave[k],k);
  reconcile(actual.e)
}
async function launch(ui){
  const {p,at}=ui;
  await ui.resume();
  await at('#flight').focus();await p.keyboard.press('Enter');
  await p.waitForFunction(()=>flightTime>=2.8,null,{timeout:20000});
  await ui.pause();
  return ui.download()
}
function harvest(file){
  const {life,power,gone}=file.value.f.weave;
  assert.equal(power,gone.length);
  assert.equal(life.starts,1);
  assert.equal(life.wings.length,1);
  const wing=life.wings[0],pilot=life.nodes.find(n=>n.id===wing.id);
  assert.equal(wing.id,life.lead);assert(wing.closed&&wing.h&&pilot);
  assert.equal(wing.path.length,16);
  assert(wing.h.stars+wing.h.blocks+wing.h.seeds>0,'No live harvest');
  assert(pilot.runs>0);
  return {id:wing.id,depth:pilot.p.depth,outcome:wing.h,power,lifeSha256:digest(life)}
}
async function earn(ui){
  const {p,at}=ui,read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  report.seed=(await read()).e.seed;
  const start=Date.now();
  await at('#flight').focus();
  for(let i=0;;i++){
    const s=await p.evaluate(()=>({phase,aim:!!aim,goal:document.getElementById('goal').innerText}));
    if(s.phase===5)break;
    assert(Date.now()-start<45000,'Stalled '+JSON.stringify(s));
    if(!s.aim||i%10===9)await p.keyboard.press('Enter');
    await p.waitForTimeout(175)
  }
  await p.locator(cards).nth(2).waitFor();
  const {e:paid,f}=await read();
  assert(paid.pending&&paid.log.length===1&&f.weave.life.newborn);
  assert.equal(f.done.length,3);reconcile(paid);
  const chosen=await at(cards).getAttribute('data-pick');
  await at(cards).click();await at('#fork').waitFor({state:'hidden'});
  await ui.pause();
  const idle=await ui.download(),v=idle.value;
  assert.equal(v.e.log[0][2],chosen);
  assert.equal(v.e.score,paid.score);assert(!v.e.pending);
  assert.equal(v.f.weave.life.lead,f.weave.life.newborn);
  assert.equal(v.f.weave.life.starts,0);assert.equal(v.f.flightTime,0);
  report.deliveries.push({id:paid.last.id,net:paid.last.net,chosen,lead:v.f.weave.life.lead});
  const live=await launch(ui);
  assert.deepEqual(live.value.e,v.e);
  report.source=harvest(live);
  same(await read(),live.value);
  await p.reload();await at('#flight[data-renderer]').waitFor();
  await ui.pause();
  same((await ui.download()).value,live.value);
  report.reload={exactLedger:true,exactLife:true,exactHarvest:true};
  return {idle,live}
}
async function receive(ui,{idle,live}){
  const {p,at}=ui,value=live.value,r=value.f.weave.life;
  await ui.pause();await ui.restore(live);
  const fresh=async()=>same((await ui.download()).value,value);
  await fresh();
  report.transfer={bytes:live.input.buffer.length,sha256:hash(live.input.buffer),
    ledgerSha256:digest(value.e),lifeSha256:digest(r),exactLedger:true,exactLife:true,exactHarvest:true};
  // Each invalid file is derived from a real harvested flight. The unchanged
  // re-export also clears the previous error before the next import attempt.
  for(const [label,edit] of [
    ['collapsed program edge',s=>s.nodes[0].p.path[1]=s.nodes[0].p.path[0]],
    ['operator weight',s=>s.nodes[0].p.policy[0]=33],
    ['self-parent',s=>s.nodes[0].parent=s.nodes[0].id],
    ['duplicate identity',s=>s.nodes.push(structuredClone(s.nodes[0]))],
    ['missing leader',s=>s.lead=s.last+1],
    ['unknown wing',s=>s.wings[0].id=s.last+1],
    ['truncated wing',s=>s.wings[0].path.pop()],
    ['impossible harvest',s=>s.wings[0].h.stars=111]
  ]){
    const changed=structuredClone(value);edit(changed.f.weave.life);
    assert.deepEqual(changed.e,value.e);
    await ui.choose({...live.input,buffer:Buffer.from(JSON.stringify(changed))});
    await p.locator('#saveFeedback').filter({hasText:/Fichier invalide/}).waitFor();
    assert(!await at('#saveChoices').isVisible());
    await fresh();report.refused.push({edit:label,unchanged:true})
  }
  await ui.click('#sheet [data-act=tree]');
  const nodes=p.locator('#lineage button[data-node]');
  await nodes.first().waitFor();assert.equal(await nodes.count(),r.nodes.length);
  await ui.click('#lineage button[data-node="'+r.lead+'"]');
  assert((await at('#lineage .linText').innerText()).includes('#'+r.lead));
  await ui.shot('tree');await ui.click('#sheet .close');await ui.pause();
  // Replaying from the same pre-flight record avoids carrying a closed wing
  // into either control. The narrower viewport can change the actual catch.
  await ui.restore(idle);same((await ui.download()).value,idle.value);
  await ui.click('#sheet [data-act=atlas]');
  const off='#sheet [data-tune=off]';
  await ui.click(off);assert.equal(await at(off).getAttribute('aria-pressed'),'true');
  const disabled=await launch(ui),w=disabled.value.f.weave;
  assert.deepEqual(disabled.value.e,value.e);
  assert.equal(w.memory.mode,'off');assert.equal(w.life.starts,0);
  assert.deepEqual(w.life.wings,[]);
  assert.deepEqual(w.life.nodes,idle.value.f.weave.life.nodes);
  report.optOut={mode:w.memory.mode,starts:w.life.starts,flightTime:disabled.value.f.flightTime};
  await ui.restore(idle);same((await ui.download()).value,idle.value);
  const enabled=await launch(ui);
  assert.deepEqual(enabled.value.e,value.e);
  assert.notEqual(enabled.value.f.weave.memory.mode,'off');
  report.control=harvest(enabled)
}
async function main(){
  const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
  assert(/\.html$/i.test(file));const bytes=fs.readFileSync(file),url=pathToFileURL(file).href;
  Object.assign(report,{artifact:path.basename(file),sha256:hash(bytes),bytes:bytes.length});
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,
    args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--num-raster-threads=1']});
  report.browser='Chromium '+b.version();
  try{
    const en=await profile(b,url,false),checkpoint=await earn(en);await en.c.close();
    const fr=await profile(b,url,true);await receive(fr,checkpoint);await fr.c.close();
    assert.equal(hash(fs.readFileSync(file)),report.sha256);
    assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);report.passed=true
  }finally{await b.close()}
}
main().catch(err=>{report.failure=String(err.stack).slice(0,1800)}).finally(()=>{
  process.stdout.write(JSON.stringify(report,null,2)+'\n');if(!report.passed)process.exitCode=1
});
