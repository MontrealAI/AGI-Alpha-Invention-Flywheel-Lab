'use strict';
// node transfer.cjs Nova-Compatibility.html [Stellar-Ascension.html]
// Every save comparison is against bytes downloaded through the pause menu.
// Only the storage denial fixture changes the browser environment.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const sha=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
const report={scope:'Local files, offline Chromium. Real elapsed time. Desktop mouse + Enter to mobile emulation with touch to fresh desktop. Native download and file chooser events. Denied localStorage on both ends, then persistent reload. No saved contents injected into game state.',runs:[]};
async function test(browser,file){
  const item={file:path.basename(file),pass:false,errors:[],requests:[],profiles:[]};report.runs.push(item);
  let c;
  try{
    assert(/\.html$/i.test(file)&&fs.statSync(file).isFile());
    item.sha256=sha(fs.readFileSync(file));
    const url=pathToFileURL(path.resolve(file)).href;
    const start=async(fr,blocked)=>{
      if(c)await c.close();
      const meta={lang:fr?'fr-CA':'en',denied:blocked,downloads:0,choosers:0};item.profiles.push(meta);
      c=await browser.newContext({offline:true,acceptDownloads:true,viewport:fr?{width:390,height:844}:{width:1152,height:780},hasTouch:fr,isMobile:fr,locale:fr?'fr-CA':'en-CA',reducedMotion:'reduce'});
      const p=await c.newPage();
      p.setDefaultTimeout(7000);
      p.on('pageerror',e=>item.errors.push(e.message.slice(0,200)));
      p.on('request',r=>{if(/^https?:/.test(r.url()))item.requests.push(new URL(r.url()).origin)});
      if(blocked)await p.addInitScript(()=>{
        window.storageDenials=0;
        Object.defineProperty(window,'localStorage',{get(){window.storageDenials++;throw new DOMException('Storage unavailable','SecurityError')}})
      });
      await p.goto(url+'?lang='+(fr?'fr':'en'));await p.evaluate(()=>document.fonts.ready);
      assert.equal(await p.locator('html').getAttribute('lang'),meta.lang);
      if(blocked){meta.attempts=await p.evaluate(()=>window.storageDenials);assert(meta.attempts>0)}
      const at=s=>p.locator(s).first();
      const press=s=>fr?at(s).tap():at(s).click();
      const pause=async()=>{await press('#pause');await at('#exportSave').waitFor()};
      const read=async()=>{
        const [d]=await Promise.all([p.waitForEvent('download'),press('#exportSave')]);
        const name=d.suggestedFilename();assert.match(name,/\.json$/i);
        const buffer=fs.readFileSync(await d.path());meta.downloads++;
        const value=JSON.parse(buffer.toString('utf8'));
        assert.equal(value.format,'Infinite Evolution Arcade / 1');assert.equal(value.mode,'arcade');
        const {e}=value;assert.equal(BigInt(e.cash)+BigInt(e.capital),BigInt(e.score));
        assert.equal(BigInt(e.revenue)-BigInt(e.cost),BigInt(e.score));
        return {file:{name,mimeType:'application/json',buffer},value,e};
      };
      const choose=async(data,valid=true)=>{
        const [picker]=await Promise.all([p.waitForEvent('filechooser'),press('#importSave')]);
        await picker.setFiles(data);meta.choosers++;
        const status=p.locator('#saveFeedback');
        if(!valid){
          await status.filter({hasText:/Invalid file|Fichier invalide/}).waitFor();
          assert(!await at('#saveChoices').isVisible());return
        }
        await at('#cancelSave').waitFor();
        const text=await status.innerText(),{e}=JSON.parse(data.buffer.toString());
        const amount=new Intl.NumberFormat(fr?'fr-CA':'en-US').format(BigInt(e.score));
        assert(text.replace(/\s/g,'').includes(amount.replace(/\s/g,'')),text);
        if(e.pending)assert.match(text,fr?/amélioration est en attente/:/upgrade is waiting/);
        if(!meta.preview)meta.preview=text;
      };
      const choices=async()=>{
        const sel='#fork:not([hidden]) [data-pick]';
        await at(sel).waitFor();
        const keys=await p.locator(sel).evaluateAll(nodes=>nodes.map(n=>n.dataset.pick));
        assert.equal(new Set(keys).size,3);return keys;
      };
      const restore=async(data)=>{
        await choose(data.file);await press('#restoreSave');
        await at('#sheet').waitFor({state:'hidden'});
        if(data.e.pending)assert.deepEqual(await choices(),item.choices);
        await pause();const restored=await read();
        assert.deepEqual(restored.e,data.e);
        for(const key of ['id','phase','done','hits'])assert.deepEqual(restored.value.f[key],data.value.f[key]);
        meta.exactLedger=true;
      };
      return {p,press,at,pause,read,choose,restore,choices}
    };
    const one=await start(false,true);
    await one.press('.target[data-id="idea0"]');await one.p.waitForTimeout(900);
    const waiting=()=>one.at('#fork:not([hidden]) [data-pick]').isVisible();
    for(let i=0;i<85&&!await waiting();i++){
      await one.at('#flight').focus();
      if(await waiting())break;
      await one.p.keyboard.press('Enter');await one.p.waitForTimeout(300)
    }
    item.choices=await one.choices();
    await one.pause();const paid=await one.read();
    assert(paid.e.pending&&paid.e.log.length===1&&paid.value.f.phase===5&&BigInt(paid.e.score)>0n);
    assert.equal(paid.e.score,paid.e.last.net);
    item.pending={net:paid.e.score,cash:paid.e.cash,capital:paid.e.capital,sha256:sha(paid.file.buffer)};
    const two=await start(true,true);
    await two.pause();const initial=await two.read();assert.equal(initial.e.score,'0');
    await two.choose(paid.file);await two.press('#cancelSave');
    assert(!await two.at('#saveChoices').isVisible());
    assert.deepEqual((await two.read()).e,initial.e);item.cancelUnchanged=true;
    const tampered=JSON.parse(paid.file.buffer.toString());
    tampered.e.score=String(BigInt(tampered.e.score)+1n);
    await two.choose({...paid.file,buffer:Buffer.from(JSON.stringify(tampered))},false);
    assert.deepEqual((await two.read()).e,initial.e);item.invalidLedgerRejected=true;
    const broken=JSON.parse(paid.file.buffer.toString());
    broken.f.weave.armor=10000;
    await two.choose({...paid.file,buffer:Buffer.from(JSON.stringify(broken))},false);
    assert.deepEqual((await two.read()).e,initial.e);item.invalidFlightRejected=true;
    await two.restore(paid);
    await two.press('#sheet [data-act=resume]');await two.press('#fork [data-pick]');
    await two.at('#fork').waitFor({state:'hidden'});
    await two.pause();const bought=await two.read();
    assert(!bought.e.pending&&bought.e.log.length===1&&bought.value.f.phase===0);
    assert.equal(bought.e.log[0][2],item.choices[0]);assert.equal(bought.e.score,paid.e.score);
    assert(BigInt(bought.e.capital)>0n&&BigInt(bought.e.cash)<BigInt(paid.e.cash));
    item.upgrade={key:item.choices[0],net:bought.e.score,cash:bought.e.cash,capital:bought.e.capital,sha256:sha(bought.file.buffer)};
    await two.p.reload();await two.pause();assert.equal((await two.read()).e.score,'0');item.blockedReloadFresh=true;
    await two.restore(bought);item.blockedReloadRestored=true;
    const three=await start(false,false);await three.pause();await three.restore(paid);
    await three.p.reload();assert.deepEqual(await three.choices(),item.choices);
    await three.pause();assert.deepEqual((await three.read()).e,paid.e);item.pendingPersisted=true;
    await three.press('#sheet [data-act=resume]');await three.press('#fork [data-pick]');
    await three.at('#fork').waitFor({state:'hidden'});await three.p.reload();await three.pause();
    assert.deepEqual((await three.read()).e,bought.e);item.purchasePersisted=true;
    assert.deepEqual(item.errors,[]);assert.deepEqual(item.requests,[]);item.pass=true
  }catch(error){item.failure=String(error.stack).slice(0,1000)}
  finally{if(c)await c.close()}
}
(async()=>{
  const files=process.argv.slice(2);assert(files.length,'Specify local game HTML file(s)');
  const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-dev-shm-usage','--disable-gpu','--disable-webgl','--js-flags=--max-old-space-size=128']});
  report.version=b.version();
  try{for(const f of files)await test(b,f)}
  finally{await b.close()}
  report.pass=report.runs.every(x=>x.pass)
})().catch(e=>{report.error=e.message}).finally(()=>{console.log(JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1});
