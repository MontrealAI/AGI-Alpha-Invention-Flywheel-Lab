'use strict';
// npm install --no-save playwright@1.62.1 && npx playwright install firefox webkit
// node tests/engines.cjs [standalone.html] > engines.json
// Optional ENGINES=firefox or webkit, LANGS=en or fr. No game internals are changed.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const pw=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const file=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,'..','index.html')));
const report={file:path.basename(file.pathname),sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex'),cases:[]};
const engines=(process.env.ENGINES||'firefox,webkit').split(','),langs=(process.env.LANGS||'en,fr').split(',');
assert(engines.every(v=>['firefox','webkit'].includes(v))&&langs.every(v=>['en','fr'].includes(v)));
const target='.target[data-active=true]',sheet='#sheet[open]',buy=sheet+' [data-buy]';
async function check(engine,lang){
  const fr=lang==='fr', touch=fr;
  const viewport=touch?{width:390,height:844}:{width:1024,height:720};
  const info={engine,lang,viewport,touch,externalRequests:[],pageErrors:[],checks:[],flights:[]};
  report.cases.push(info);
  let browser,p;
  try {
    const type=pw[engine];
    browser=await type.launch({executablePath:type.executablePath(),headless:true,
      ...(engine==='firefox'?{firefoxUserPrefs:{'dom.ipc.processCount':1,'dom.ipc.processPrelaunch.enabled':false}}:{})});
    info.version=browser.version();
    // Headless WebKit's offline switch rejects even file: navigation. Abort network
    // requests explicitly there and fail on any attempt in either engine.
    info.isolation=engine==='webkit'?'local file, intercepted HTTP(S)':'local file, offline and intercepted HTTP(S)';
    const context=await browser.newContext({offline:engine!=='webkit',hasTouch:touch,viewport,locale:fr?'fr-CA':'en-CA',
      isMobile:engine==='webkit'&&touch,reducedMotion:fr?'reduce':'no-preference',serviceWorkers:'block'});
    await context.route(/^https?:/i,r=>r.abort());
    context.on('weberror',e=>info.pageErrors.push(e.error().message.slice(0,230)));
    context.on('request',r=>{if(!/^(data:|blob:|about:)/.test(r.url())&&
      !(r.isNavigationRequest()&&new URL(r.url()).pathname===file.pathname))info.externalRequests.push(r.url().slice(0,120))});
    const sel=q=>p.locator(q),click=q=>touch?sel(q).tap():sel(q).click(),read=q=>sel(q).innerText();
    const ids=()=>sel(target).evaluateAll(els=>els.map(e=>e.dataset.id));
    const log=step=>info.checks.push(step);
    const center=async q=>{
      const r=await sel(q).boundingBox();assert(r,'Missing bounds for '+q);
      return {x:r.x+r.width/2,y:r.y+r.height/2};
    };
    const save=async()=>p.evaluate(()=>{
      const data=JSON.parse(localStorage.getItem('infinite-evolution-stellar-garden'));
      return data?.e;
    });
    const start=async()=>{
      await sel('#flight[data-renderer]').waitFor();
      await p.waitForFunction(()=>document.getElementById('goal').textContent.trim());
      await p.evaluate(async()=>{await document.fonts.ready});
      assert.equal(await sel('html').getAttribute('lang'),fr?'fr-CA':'en');
    };
    const url=new URL(file);url.searchParams.set('lang',lang);url.searchParams.set('mode','garden');
    async function open(){
      await p?.close();
      p=await context.newPage();p.setDefaultTimeout(18000);
      await p.goto(url.href);
    }
    await open();await start();
    info.renderer=await sel('#flight').getAttribute('data-renderer');
    info.opening=await read('#goal');
    info.seedCount=(await ids()).filter(id=>/^idea/.test(id)).length;
    assert(info.seedCount>=3);
    const zero=await read('#score');
    await click('#sound');log('muted');
    await click('#lang');assert.notEqual(await read('#goal'),info.opening);
    await click('#lang');assert.equal(await read('#goal'),info.opening);log('language toggle');
    await click('#pause');await sel(sheet).waitFor();
    await click(sheet+' .primary[data-act=resume]');await sel(sheet).waitFor({state:'hidden'});log('pause and resume');
    await click('#art');const mode=await read('#art');await click('#art');assert.notEqual(await read('#art'),mode);log('both art modes');
    const hero=await center('#hero');
    await p.keyboard.down('ArrowRight');
    try{await p.waitForFunction(x=>{const r=document.querySelector('#hero').getBoundingClientRect();return r.left+r.width/2>x+5},hero.x)}
    finally{await p.keyboard.up('ArrowRight')}
    log('direction key');
    async function drag(b){
      const a=await center('#hero');
      await p.mouse.move(a.x,a.y);await p.mouse.down();
      try {
        if(!touch)await p.mouse.move(b.x,b.y,{steps:8});
        else {
          // Playwright exposes trusted taps but no touch-drag API on these engines.
          // Start a real pointer capture, then exercise the touch pointer-move path synthetically.
          for(let i=1;i<=6;i++)await sel('#flight').dispatchEvent('pointermove',{
            pointerType:'touch',isPrimary:true,buttons:1,clientX:a.x+(b.x-a.x)*i/6,clientY:a.y+(b.y-a.y)*i/6
          });
        }
      }finally{await p.mouse.up()}
    }
    let earnings=0n;
    for(let n=1;n<=2;n++){
      const receipt={round:n,attempts:[]};info.flights.push(receipt);
      for(let attempt=0;attempt<20;attempt++){
        await p.waitForFunction(({target,buy})=>document.querySelector(target)||document.querySelector(buy),{target,buy});
        if(await sel(buy).count())break;
        // Take labels and positions together. Passing through a different seed
        // during a trip can immediately replace the entire set of buttons.
        const points=await sel(target).evaluateAll(nodes=>nodes.map(el=>{
          const r=el.getBoundingClientRect();
          return {id:el.dataset.id,x:r.x+r.width/2,y:r.y+r.height/2};
        }));
        const before=points.map(b=>b.id);
        const id=before.find(x=>/^idea\d+$/.test(x))||['lab','proof','gate','archive'].find(x=>before.includes(x));
        if(!id)continue;
        const action=n===1&&!attempt?'drag':n===2&&!attempt?'enter':touch?'tap':'click';
        const b=points.find(pt=>pt.id===id);
        receipt.attempts.push(action+' '+id);
        if(action==='drag')await drag(b);
        else if(action==='enter'){await sel('#flight').focus();await p.keyboard.press('Enter')}
        else{
          if(touch)await p.touchscreen.tap(b.x,b.y);else await p.mouse.click(b.x,b.y);
        }
        await p.waitForFunction(({target,before,buy})=>{
          const ids=Array.from(document.querySelectorAll(target),e=>e.dataset.id);
          return !!document.querySelector(buy)||before.some(id=>!ids.includes(id));
        },{target,before:before.filter(k=>/^(idea\d+|lab|proof|gate|archive)$/.test(k)),buy});
        if(action==='drag')log(touch?'synthetic touch moves during pointer capture':'mouse drag');
        if(action==='enter')log('nearest target by Enter');
      }
      await sel(buy).first().waitFor();assert.equal(await sel(buy).count(),3);
      const s=await save();assert(s?.pending,'Missing saved payment');assert.equal(s.log.length,n);
      const r=s.last;assert.equal(r.round,n);
      earnings+=BigInt(r.revenue)-BigInt(r.cost);assert.equal(BigInt(s.score),earnings);
      assert(BigInt(r.net)>0n);assert.notEqual(await read('#score'),zero);
      receipt.net=r.net;receipt.id=r.id;receipt.score=s.score;
      if(n===1){
        await open();await sel(buy).first().waitFor();
        assert.deepEqual(await save(),s,'Pending payment changed after reopening');
        log('pending receipt restored '+n);
      }
      const choice=sel(buy).nth(n-1);
      receipt.upgrade=await choice.getAttribute('data-buy');
      if(touch)await choice.tap();else await choice.click();
      await sel(sheet).waitFor({state:'hidden'});await sel(target).first().waitFor();
      const after=await save();assert(!after.pending);assert.equal(after.score,s.score);
      assert.equal(after.log.length,n);assert(BigInt(after.capital)>BigInt(s.capital));
      assert.equal(BigInt(after.cash)+BigInt(after.capital),earnings);
      if(n===1){
        await open();await start();await sel(target).first().waitFor();
        assert.deepEqual(await save(),after,'Purchased upgrade changed after reopening');
        log('upgrade restored '+n);
      }
    }
    await click('#book');await sel(sheet).waitFor();
    assert((await sel(sheet).textContent()).includes(info.flights.at(-1).id));
    log('receipt found in log');
    assert.deepEqual(info.externalRequests,[]);assert.deepEqual(info.pageErrors,[]);
    info.pass=true;
  }catch(err){
    info.pass=false;process.exitCode=1;
    info.error=String(err.stack).split('\n').slice(0,6).join('\n').replaceAll(__dirname,'tests');
    if(p&&!p.isClosed())info.last=await p.evaluate(()=>({
      goal:document.getElementById('goal')?.innerText,
      open:document.querySelector('dialog[open]')?.className,
      targets:[...document.querySelectorAll('.target')].map(a=>a.dataset.id)
    })).catch(()=>null);
  }finally{
    await browser?.close();
    console.error(engine,lang,info.pass?'PASS':info.error,info.pass?'':JSON.stringify(info.last));
  }
}
(async()=>{for(const engine of engines)for(const lang of langs)await check(engine,lang);
  console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
