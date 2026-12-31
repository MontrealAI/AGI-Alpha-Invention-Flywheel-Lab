'use strict';
// Optional, local-only acceptance tests for controls, lost storage and game durability.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const file=path.resolve(process.argv[2]||'index.html');
const url=require('node:url').pathToFileURL(file);
url.searchParams.set('mode','garden');
const result={htmlSha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),tested:[],errors:[],requests:[]};
const key='infinite-evolution-stellar-garden';
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--disable-accelerated-2d-canvas','--disable-gpu-compositing','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 result.version=browser.version();
 try{
  for(const flavor of ['blocked','normal']){
   const context=await browser.newContext({offline:true,viewport:{width:1100,height:720},serviceWorkers:'block',reducedMotion:'reduce',locale:'en-CA'});
   if(flavor==='blocked')await context.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('blocked by profile','SecurityError')}}));
   const p=await context.newPage();
   p.on('pageerror',e=>result.errors.push(e.message));p.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()))result.requests.push(r.url())});
   const L=x=>p.locator(x), saved=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
   const ready=async()=>{await L('#flight[data-renderer]').waitFor();await L('.target').first().waitFor()};
   await p.goto(url.href);await ready();
   const control=async a=>L('#sheet[open] [data-act='+a+']').click();
   if(flavor==='blocked'){
     await L('#pause').click();assert((await L('#sheet').innerText()).includes('session only'));await control('resume');
     result.tested.push('storage denied on launch, temporary game indicated');
   }else{
     const engine=await L('#flight').getAttribute('data-renderer');assert.equal(engine,'p5+three');
     assert(await p.evaluate(()=>{let e=document.querySelector('#gl canvas').getContext('webgl2').getExtension('WEBGL_lose_context');if(!e)return false;window.fixture=e;e.loseContext();return true}));
     await L('#flight[data-renderer="p5"]').waitFor();result.tested.push('lost WebGL context during play, p5 continued');
     await p.evaluate(()=>new Promise((resolve,reject)=>{
       const timer=setTimeout(()=>reject(Error('No WebGL restoration')),3500);
       document.querySelector('#gl canvas').addEventListener('webglcontextrestored',()=>{clearTimeout(timer);resolve()},{once:true});
       window.fixture.restoreContext()
     }));
     assert.equal(await L('#flight').getAttribute('data-renderer'),'p5');
     result.tested.push('browser restored WebGL, gameplay retained the software path');
   }
   await L('#flight').focus();
   for(let i=0;i<6;i++){
    const before=await L('#goal').innerText();await p.keyboard.press('Enter');
    await p.waitForFunction(v=>document.querySelector('#goal').innerText!==v,before);
    if(!i&&flavor==='normal'){
      assert((await saved()).f.done.length===1);
      await p.reload();await ready();assert((await saved()).f.done.length===1);
      await L('#flight').focus();result.tested.push('restored active flight with just one leaf');
    }
   }
   await L('[data-buy]').first().waitFor();assert.notEqual(await L('#score').innerText(),'$0');
   await p.evaluate(()=>document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true,repeat:true}))).then(cancelled=>assert(!cancelled));
   assert(await L('[data-buy]').count()===3);result.tested.push(flavor+' repeated Enter could not buy');
   await control('share');const text=await L('#sheet textarea').inputValue();
   assert(text.includes('simulated net value')&&text.includes('1 verified delivery')&&text.includes('lang=en'));
   await p.keyboard.press('Escape');await L('[data-buy]').first().click();await ready();
   assert((await L('#gen').innerText()).includes('02'));result.tested.push(flavor+' share summary and reinvestment');
   if(flavor==='normal'){
     const before=await saved();
     const tab=await context.newPage();await tab.goto(url.href);await tab.locator('.target').first().waitFor();await tab.locator('#sound').click();
     assert.notEqual((await saved()).quiet,before.quiet);
     await L('#art').click();const after=await saved();
     assert(after.retro===before.retro);assert.deepEqual(after.e,before.e);
     result.tested.push('stale tab refused to overwrite a newer save');
     await tab.close();
   }
   await context.close()
  }
  assert.deepEqual(result.errors,[]);assert.deepEqual(result.requests,[]);result.pass=true
 }finally{console.log(JSON.stringify(result,null,2));await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
