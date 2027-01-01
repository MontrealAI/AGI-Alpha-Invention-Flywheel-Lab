'use strict';
// node tests/pupil-transfer.cjs Infinite-Evolution-Arcade.html > evidence/pupil-transfer.json
// Optional CHROMIUM=/path/to/chromium and SHOTS=directory.
// Two isolated profiles, no fixtures or game state writes. Only localStorage
// denial in the receiving browser is simulated. Altered JSON is selected
// through the file chooser and must be refused before confirmation.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const {chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const hash=b=>createHash('sha256').update(b).digest('hex'),digest=x=>hash(JSON.stringify(x));
const key='infinite-evolution-stellar',cards='#fork:not([hidden]) button[data-pick]';
const report={passed:false,scope:'Offline Chromium. Real English desktop campaign and JSON download, fresh French touch emulation with localStorage denied, native file chooser, atlas, edited records, pupil disabled and enabled. No network, clock override or gameplay injection. Consistency checks do not authenticate local scores.',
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
    const name='pupil-'+lang+'-'+suffix+'.png';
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
  const atlas=async r=>{
    await click('#sheet [data-act=atlas]');
    const school=p.locator('#sheet.atlas[open] .school');
    const heading=school.locator('h3').filter({hasText:fr?/Lignée des élèves/:/Pupil lineage/});
    await heading.waitFor();await heading.scrollIntoViewIfNeeded();
    const title=await heading.innerText();
    assert(title.includes(String(r.depth+1)));assert(await heading.isVisible());
    const detail=await school.innerText();
    assert.match(detail,fr?/Autoamélioration complète/:/Full RSI/);
    assert.match(detail,fr?/12 parcours inédits/:/12 unseen boards/);
    assert(detail.includes('★ '+r.hits));
    const trials=school.locator('.graph>div');
    assert.equal(await trials.count(),r.history.length);
    for(const [i,h] of r.history.slice().reverse().entries()){
      const text=await trials.nth(i).innerText();
      assert(text.includes(h.before+' → '+h.after+' / 384'),text);
      if(h.accepted)assert.match(text,fr?/Adoptée/:/Adopted/)
    }
    const note=school.locator('p').filter({hasText:fr?/Autoamélioration complète/:/Full RSI/});
    await note.evaluate(el=>el.scrollIntoView({block:'center'}));
    await p.waitForTimeout(150);
    const visible=await note.evaluate(el=>{
      const b=el.getBoundingClientRect(),at=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
      return el.contains(at)
    });
    assert(visible,'Lineage note is obscured');
    meta.atlas={title,summary:await note.innerText(),rows:await trials.allInnerTexts()};
    await shot('atlas')
  };
  return {c,p,at,click,pause,resume,shot,download,choose,restore,atlas}
}
async function earn(ui){
  const {p,at}=ui,read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const seed=(await read()).e.seed;report.seed=seed;
  let total=0n;
  for(let n=1;n<=10;n++){
    const start=Date.now();
    await at('#flight').focus();
    for(;;){
      const s=await p.evaluate(()=>({phase,count:e.log.length,goal:document.getElementById('goal').innerText}));
      if(s.phase===5)break;
      assert.equal(s.count,n-1+Number(s.phase===4));
      assert(Date.now()-start<45000,'Stalled '+JSON.stringify(s));
      await p.keyboard.press('Enter');await p.waitForTimeout(145)
    }
    await p.locator(cards).nth(2).waitFor();
    const {e:paid,f}=await read(),r=paid.last;
    assert(paid.pending&&paid.log.length===n&&r.id===seed+'-'+n);
    assert.equal(f.done.length,3);assert.equal(f.weave.crown,0);reconcile(paid);
    assert(BigInt(r.net)>0n);total+=BigInt(r.net);assert.equal(BigInt(paid.score),total);
    const chosen=await at(cards).getAttribute('data-pick');
    const live=f.weave.rsi;
    if(live?.full&&live.last>0){
      assert.match(await at('#fork .lineage').innerText(),/Full RSI/);
      await ui.shot('receipt')
    }
    await at('#flight').focus();await p.keyboard.press('1');
    await at('#fork').waitFor({state:'hidden'});
    const after=await read(),student=after.f.weave.rsi;
    assert.equal(after.e.log.at(-1)[2],chosen);assert.equal(after.e.score,paid.score);
    assert(!after.e.pending&&BigInt(after.e.capital)>BigInt(paid.capital));reconcile(after.e);
    report.deliveries.push({id:r.id,score:paid.score,net:r.net,chosen,
      flightMs:Math.round(f.flightTime*1000),depth:live?.depth??null,
      pupilStars:live?.last??null,full:live?.full??false,nextDepth:student?.depth??null});
    if(n>=4&&live?.full&&live.depth>=2&&live.last>0&&student?.full){
      assert(student.history.filter(h=>h.accepted).length>=2);
      assert.equal(student.last,null);assert.equal(student.round,n+1);
      await ui.pause();const file=await ui.download();
      assert.deepEqual(file.value.e,after.e);assert.deepEqual(file.value.f.weave.rsi,student);
      await ui.atlas(student);
      return file
    }
  }
  assert.fail('No twice-promoted pupil with a live harvest in ten deliveries')
}
async function receive(ui,file){
  const {p,at}=ui,value=file.value,r=value.f.weave.rsi;
  const fresh=async()=>{
    const q=(await ui.download()).value;
    assert.deepEqual(q.e,value.e);assert.deepEqual(q.f.weave.rsi,r);
    assert.deepEqual(q.f.weave.memory,value.f.weave.memory);assert.equal(q.f.id,value.f.id);
    return q
  };
  await ui.pause();await ui.restore(file);const restored=await fresh();
  report.transfer={bytes:file.input.buffer.length,sha256:hash(file.input.buffer),
    ledgerSha256:digest(restored.e),pupilSha256:digest(restored.f.weave.rsi),
    exactLedger:true,exactPupil:true,score:restored.e.score,round:r.round,depth:r.depth,
    hits:r.hits,policy:r.policy,accepted:r.history.filter(h=>h.accepted).length};
  // Every damaged file retains the exact original economy. A fresh successful
  // export between attempts also clears the previous feedback message.
  for(const [label,mutate] of [
    ['held-out count',s=>{const a=s.history[0].boards[3];a[0]=a[0]===32?31:a[0]+1}],
    ['trial verdict',s=>{s.history[0].accepted=!s.history[0].accepted}],
    ['reported trial total',s=>{s.history[0].after++}],
    ['policy limit',s=>{s.policy.weights[0]=49}]
  ]){
    const changed=structuredClone(value);mutate(changed.f.weave.rsi);
    assert.deepEqual(changed.e,value.e);
    await ui.choose({...file.input,buffer:Buffer.from(JSON.stringify(changed))});
    await p.locator('#saveFeedback').filter({hasText:/Fichier invalide/}).waitFor();
    assert(!await at('#saveChoices').isVisible());
    await fresh();report.refused.push({edit:label,ledgerAndPupilUnchanged:true})
  }
  await ui.atlas(r);
  const off='#sheet [data-tune=off]';
  await ui.click(off);assert.equal(await at(off).getAttribute('aria-pressed'),'true');
  await ui.resume();
  const fly=async()=>{
    await at('#flight').focus();await p.keyboard.press('Enter');
    await p.waitForFunction(()=>flightTime>=2.65,null,{timeout:15000});
    await ui.pause();const checkpoint=(await ui.download()).value;
    assert.deepEqual(checkpoint.e,value.e);
    const v=checkpoint.f.weave;
    assert.deepEqual(v.rsi.policy,r.policy);assert.equal(v.rsi.depth,r.depth);
    return {mode:v.memory.mode,flightMs:Math.round(checkpoint.f.flightTime*1000),
      last:v.rsi.last,hits:v.rsi.hits,stars:v.power,score:checkpoint.e.score}
  };
  const disabled=report.optOut=await fly();
  assert.equal(disabled.mode,'off');assert.equal(disabled.last,null);assert.equal(disabled.hits,r.hits);
  // Replay the same legitimate checkpoint with its original enabled setting.
  // Both runs start from zero flight time and use one Enter press.
  await ui.restore(file);await fresh();await ui.resume();
  const enabled=report.control=await fly();
  assert.equal(enabled.mode,value.f.weave.memory.mode);assert.notEqual(enabled.mode,'off');
  assert(enabled.last>0&&enabled.hits===r.hits+enabled.last);
  assert.equal(disabled.score,enabled.score)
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
