'use strict';
// Fresh local HTTP origins to exercise the actual in-game download control,
// keyboard targeting, and accessibility prompts on a byte-verified Pages copy.
const {chromium}=require('playwright'),fs=require('node:fs'),http=require('node:http');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const bytes=fs.readFileSync(process.argv[2]);
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const report={sha256:digest(bytes),scope:'Local HTTP mirror of input file. No live session. Fresh Chromium contexts.',cases:[]};
const server=http.createServer((req,res)=>{
 if(/^\/infinite-evolution\/(index.html)?(\?.*)?$/.test(req.url)){
   res.setHeader('Content-Type','text/html; charset=utf-8');res.end(bytes)
 }else{res.writeHead(404);res.end()}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const root='http://127.0.0.1:'+server.address().port+'/infinite-evolution/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-gpu','--disable-webgl']});
 report.version=browser.version();
 try{
  for(const fr of [false,true]){
   const lang=fr?'fr':'en',c={lang,shots:[],errors:[],external:[]};report.cases.push(c);
   const context=await browser.newContext({acceptDownloads:true,locale:fr?'en-CA':'fr-CA',
     reducedMotion:'reduce',viewport:fr?{width:390,height:844}:{width:1280,height:720},hasTouch:fr,isMobile:fr});
   const p=await context.newPage(),L=x=>p.locator(x);
   p.setDefaultTimeout(10000);
   p.on('pageerror',e=>c.errors.push(e.message));
   await context.route('**/*',async route=>{
    if(route.request().url().startsWith(root)||/^(blob:|data:)/.test(route.request().url()))await route.continue();
    else{c.external.push(route.request().url());await route.abort()}
   });
   await p.goto(root+'?lang='+lang);await L('.target').first().waitFor();
   assert.equal(await L('html').getAttribute('lang'),fr?'fr-CA':'en');
   const press=async s=>fr?L(s).first().tap():L(s).first().click();
   await press('#pause');const got=p.waitForEvent('download');await press('[data-act=download]');
   const file=await got;c.file=file.suggestedFilename();
   const body=fs.readFileSync(await file.path());c.download=digest(body);assert(bytes.equals(body));
   await p.keyboard.press('Escape');
   const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('infinite-evolution-stellar')));
   const key=k=>p.keyboard.press(k);
   const picks='#fork:not([hidden]) [data-pick]';
   const sx=fr?390:1280;
   const t0=await p.evaluate(()=>performance.now());
   // Genuine pointer input. Close a circle over the initial seed, then let
   // the earned second pilot redraw it on the next flight.
   const q=await L('.target[data-id="idea0"]').boundingBox();
   const x=q.x+q.width/2,y=q.y+q.height/2,rx=fr?86:140,ry=fr?84:97;
   const events=fr?await context.newCDPSession(p):null;
   const move=async (a,b,z)=>{
     const xx=x+rx*Math.cos(a), yy=y+ry*Math.sin(a);
     if(fr){await events.send('Input.dispatchTouchEvent',{type:b,touchPoints:b==='touchEnd'?[]:[{x:xx,y:yy,id:7}]});return}
     if(b==='touchEnd')await p.mouse.up();else{
       await p.mouse.move(xx,yy);if(b==='touchStart')await p.mouse.down()
     }
   };
   await move(Math.PI,'touchStart');
   for(let j=1;j<=29;j++){await move(Math.PI+Math.PI*j/13,'touchMove');await p.waitForTimeout(18)}
   await move(0,'touchEnd');if(fr)await events.detach();
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('infinite-evolution-stellar')).f.weave.loops>0);
   const ring=await read();
   assert(ring.f.weave.capture.length>2 && ring.e.score==='0');
   c.pointer={input:fr?'touch':'mouse',points:ring.f.weave.capture.length,stars:ring.f.weave.power,seeds:ring.f.done.length,net:ring.e.score};
   const shot=async name=>{if(process.env.SHOTS){fs.mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/'+lang+'-'+name+'.png'})}};
   await shot('loop');
   const render=await p.evaluate(async()=>{
     const samples=[];let prev;
     while(samples.length<80){
       const now=await new Promise(requestAnimationFrame);
       if(prev)samples.push(now-prev);prev=now
     }
     const sorted=samples.sort((x,y)=>x-y),ms=sorted.reduce((x,y)=>x+y,0);
     return {renderer:document.querySelector('#flight').dataset.renderer,count:sorted.length,fps:Math.round(800000/ms)/10,medianMs:Math.round(sorted[40]*10)/10,p95Ms:Math.round(sorted[75]*10)/10}
   });c.render=render;
   for(let i=1;i<=2;i++){
    await L('#flight').focus();
    for(let j=0;j<150&&!await L(picks).count();j++){
      await key('Enter');await p.waitForTimeout(200)
    }
    assert.equal(await L(picks).count(),3);const info=await read();
    assert.equal(info.e.log.length,i);
    if(i===1){
      await shot('settled');
      assert.match(await L('#fork').innerText(),fr?/monétaire/:/cash value/);
      await press('#pause');await press('[data-act="share"]');
      const text=await L('#sheet textarea').inputValue();
      assert.match(text,fr?/sans valeur monétaire/:/no cash value/);
      assert(text.includes('lang='+lang));c.sharedText=text;
      await key('Escape');await L(picks).first().waitFor();
    }
    c.shots.push({i,loops:info.f.weave.loops,echo:info.f.weave.ghostDone,net:info.e.score});
    if(i===2)assert(info.f.weave.ghostDone);
    await press(picks);
    const next=await read();assert(!next.e.pending);
    if(i===1)assert.deepEqual(next.f.weave.echo,info.f.weave.capture);
    assert.equal(next.e.score,info.e.score);
   }
   c.totalMs=Math.round(await p.evaluate(()=>performance.now())-t0);
   const before=await read();
   await press('#pause');await press('[data-act="restart"]');await press('[data-act="same"]');
   const reset=await read();assert.equal(reset.e.seed,before.e.seed);assert.equal(reset.e.score,'0');
   assert.equal(reset.best,before.best);assert.equal(reset.e.log.length,0);
   c.sameSky=true;
   await p.addInitScript(()=>localStorage.setItem('infinite-evolution-stellar','{broken'));
   await p.reload();await L('.target').first().waitFor();
   assert.match(await L('#call').innerText(),fr?/Sauvegarde illisible/:/Save unreadable/);c.damagedSaveWarning=true;
   assert.deepEqual(c.errors,[]);assert.deepEqual(c.external,[]);c.pass=true;
   await context.close();
  }
 }finally{console.log(JSON.stringify(report,null,2));await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
