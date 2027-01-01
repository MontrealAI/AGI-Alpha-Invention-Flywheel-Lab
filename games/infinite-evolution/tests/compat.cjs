'use strict';
// Node + Playwright. Only accepts the local test HTML. The game script is unmodified.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const file=path.resolve(process.argv[2]),output=process.argv[3],u=pathToFileURL(file);
assert(fs.statSync(file).isFile()&&/\.html$/i.test(file));
const report={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
 scope:'Offline Chromium. Fixed one-word game seed. Real input with Playwright clock. Unmodified animation cadence for default. Other cases request a frame every 64 virtual ms, throttle at 224 ms. Quota and denial permit session play only, then explicitly check clean restart on reload. Image test intercepts HTML Image.src, not CSS.',
 runs:[]};
const cases=(process.env.CASES||'render,capture,default,nullGL,throwGL,noP5,deny,quota,noAudio,images,reduce,throttle,no2d').split(',');
function install(fault){
  const trace=window.faults={hits:0,frames:0,seed:0};
  const real=crypto.getRandomValues.bind(crypto);
  crypto.getRandomValues=a=>{if(a instanceof Uint32Array&&a.length===1){a[0]=51237;trace.seed++;return a}return real(a)};
  if(fault!=='default'){
    window.requestAnimationFrame=cb=>setTimeout(()=>{trace.frames++;if(fault==='throttle')trace.hits++;cb(performance.now())},fault==='throttle'?224:64);
    window.cancelAnimationFrame=id=>clearTimeout(id)
  }
  if(fault==='noOptional'){
    // The game never has to request a readable bitmap.
    const denied=()=>{throw new DOMException('Pixel access denied','SecurityError')};
    CanvasRenderingContext2D.prototype.getImageData=denied;
    HTMLCanvasElement.prototype.toDataURL=denied;
    HTMLCanvasElement.prototype.toBlob=denied;
    window.matchMedia=()=>{trace.hits++;throw Error('media blocked')};
    window.AudioContext=window.webkitAudioContext=()=>{throw Error('audio blocked')};
    Object.defineProperty(window,'localStorage',{get(){trace.hits++;throw Error('storage denied')}});
    Element.prototype.setPointerCapture=()=>{trace.hits++;throw Error('no capture')};
    const orig=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(k,...args){
      if(k.includes('webgl')){trace.hits++;return null}
      return orig.call(this,k,...args)
    };
    window.addEventListener('load',()=>{window.p5=window.THREE=undefined;trace.hits++})
  }
  if(fault==='delayed'){
    const desc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
    Object.defineProperty(HTMLImageElement.prototype,'src',{...desc,set(src){trace.hits++;setTimeout(()=>desc.set.call(this,src),4000)}});
  }
  if(fault==='lostFrame'){
    const raf=window.requestAnimationFrame;let drop=true;
    window.requestAnimationFrame=cb=>{if(drop){drop=false;trace.hits++;return 77}return raf(cb)}
  }
  if(fault==='no2d')HTMLCanvasElement.prototype.getContext=function(){trace.hits++;return null};
  if(fault==='capture')Element.prototype.setPointerCapture=()=>{trace.hits++;throw new DOMException('Injected capture loss','NotFoundError')};
  if(['nullGL','throwGL'].includes(fault)){
    const old=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...a){
      if(/webgl/.test(kind)){trace.hits++;if(fault==='throwGL')throw new Error('Injected WebGL denial');return null}
      return old.call(this,kind,...a)
    }
  }
  if(fault==='deny')Object.defineProperty(window,'localStorage',{get(){trace.hits++;throw new DOMException('Injected denied storage','SecurityError')}});
  if(fault==='quota')Storage.prototype.setItem=function(){trace.hits++;throw new DOMException('Injected full storage','QuotaExceededError')};
  if(fault==='noAudio')window.AudioContext=window.webkitAudioContext=function(){trace.hits++;throw new DOMException('Injected audio refusal','NotAllowedError')};
  if(fault==='images'){
    const desc=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');
    Object.defineProperty(HTMLImageElement.prototype,'src',{...desc,set(src){trace.hits++;desc.set.call(this,'data:image/webp;base64,AA==')}})
  }
  window.addEventListener('load',()=>{
    if(fault==='noP5'){window.p5=undefined;trace.hits++}
    if(fault==='render'){
      const T=window.THREE;
      window.THREE={...T,WebGLRenderer:class extends T.WebGLRenderer{
        constructor(...a){super(...a);const fn=this.render;this.render=(...args)=>{
          if(!trace.hits){trace.hits++;throw new Error('Injected first renderer.render failure')}
          return fn.apply(this,args)
        }}
      }}
    }
  },{once:true});
}
async function scenario(browser,fault,lang){
  const fr=lang==='fr',row={fault,lang,pass:false,errors:[],paid:[],requests:[]};report.runs.push(row);
  const c=await browser.newContext({offline:true,viewport:fr?{width:390,height:844}:{width:1024,height:700},hasTouch:fr,isMobile:fr,locale:fr?'fr-CA':'en-CA',reducedMotion:fault==='reduce'?'reduce':'no-preference'});
  try{
    const p=await c.newPage(),clock=p.clock,epoch=Date.UTC(2026,11,31,10);
    p.on('pageerror',e=>{if(row.errors.length<4)row.errors.push(e.message.slice(0,150))});
    p.on('request',r=>{if(/^https?:/.test(r.url()))row.requests.push(new URL(r.url()).origin)});
    p.setDefaultTimeout(5000);
    await clock.install({time:epoch});await clock.pauseAt(epoch+5000);await p.addInitScript(install,fault);
    const state=()=>p.evaluate(()=>{
      const get=id=>document.getElementById(id),bs=[...document.querySelectorAll('#fork:not([hidden]) [data-pick]')];
      return {lang:document.documentElement.lang,trace:{...window.faults},renderer:get('flight').dataset.renderer,warning:get('call').innerText,low,
        goal:get('goal').innerText,gen:model.round,orders:e.log.length,net:e.score,cash:e.cash,capital:e.capital,pending:e.pending,phase,done:done.length,
        t:clock,storageOK,choices:bs.filter(b=>{const a=b.getBoundingClientRect();return !b.disabled&&b.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))}).length}
    });
    const tap=async sel=>{
      await p.locator(sel).first().evaluate(el=>el.scrollIntoView({block:'nearest',behavior:'instant'}));
      const b=await p.locator(sel).first().boundingBox();assert(b,sel);
      const x=b.x+b.width/2,y=b.y+b.height/2;
      if(fr)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)
    };
    const advance=async ms=>{await clock.runFor(ms);return state()};
    const unavailable=['deny','quota','noOptional'].includes(fault);
    await p.goto(u.href+'?lang='+lang);await p.evaluate(()=>document.fonts.ready);
    const s=row.start=await advance(256);
    assert.equal(s.lang,fr?'fr-CA':'en');assert.equal(s.orders,0);
    assert.match(await p.locator('#fiction').innerText(),/cash value|monétaire/i);
    await tap('#pause');await tap('#sheet [data-act=notice]');
    assert.match(await p.locator('#sheet').innerText(),/no offer|aucune offre|ne constitue ni/i);row.notice=true;
    await tap('#sheet button.close');
    await tap('.target[data-id="idea0"]');
    let v=row.firstInput=await advance(['throttle','lostFrame'].includes(fault)?3000:1152);
    assert(v.t>0&&v.done>0,'pointer did not fly and bloom');
    if(fault==='reduce')assert(s.low);
    if(!['reduce','default'].includes(fault))assert(v.trace.hits>0,'fault not exercised');
    for(let n=1;n<=2;n++){
      for(let k=0;k<65&&!v.pending;k++){
        await p.locator('#flight').focus();await p.keyboard.press('Enter');v=await advance(fault==='throttle'?896:320)
      }
      row.paid.push(v);
      assert.equal(v.phase,5);assert.equal(v.orders,n);assert.equal(v.choices,3);
      assert(BigInt(v.net)>0n&&BigInt(v.cash)+BigInt(v.capital)===BigInt(v.net));
      if(!unavailable&&n===1){
        await p.reload();row.reload=await advance(256);
        for(const key of ['choices','phase','orders','cash','capital','net'])assert.equal(row.reload[key],v[key],key)
      }
      if(n===1)await tap('#fork [data-pick]');else await p.keyboard.press('2');
      const next=await advance(192);
      assert.equal(next.net,v.net);assert(!next.pending);assert.equal(next.gen,n+1);assert(BigInt(next.capital)>BigInt(v.capital));
      v=next
    }
    row.final=v;await p.reload();row.reopen=await advance(256);
    if(unavailable){assert(!s.storageOK);assert(s.warning);assert.equal(row.reopen.orders,0);assert(!row.reopen.storageOK)}
    else for(const key of ['gen','orders','cash','capital','net'])assert.equal(row.reopen[key],v[key],key);
    assert(!row.errors.length&&!row.requests.length,'Unexpected error or request');row.pass=true
  }catch(err){row.failure=err.message.slice(0,260)}finally{await c.close()}
  console.error(fault,lang,row.pass,row.failure||'',row.errors.join(' '));
}
(async()=>{
 const launch=()=>chromium.launch({executablePath:process.env.CHROMIUM,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-compositing','--disable-accelerated-2d-canvas','--disable-dev-shm-usage']});
 let b;
 const write=()=>{report.passed=report.runs.filter(r=>r.pass).length;report.pass=report.passed===report.runs.length&&report.runs.length===cases.length*2;
 if(output)fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n')};
 try{for(const k of cases){
   b=await launch();report.version=b.version();
   for(const lang of ['en','fr']){await scenario(b,k,lang);write()}
   await b.close();b=null
 }}
 finally{if(b)await b.close();write();if(!output)console.log(JSON.stringify(report,null,2))}
 if(!report.pass)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1});
