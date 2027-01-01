'use strict';
// CHROMIUM=/path/to/chromium node tests/pacing.cjs [path/to/index.html]
// Optional WEBGL=1 for software WebGL. Run serially without video capture.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const {chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const url=pathToFileURL(file);
url.searchParams.set('sky','2026-12-31');
const webgl=process.env.WEBGL==='1';
const report={
  artifact:path.basename(file),bytes:fs.statSync(file).size,
  sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  scope:'Headless Chromium, offline local file, fresh contexts, same dated sky. CSS viewport and emulated touch. All timing in real elapsed milliseconds.',
  method:'Observe elapsed time between actual paint starts. Retain gaps between the latest frame timestamps too, including repeats when multiple paints share a frame (e.g. a delayed frame and a timer). Ignore the first 300 ms after fonts and first 300 ms of flight for steady pacing. Input latency covers the first trusted event to completion of the first game draw with at least 1 CSS pixel of displacement. No simulated clock or injected gameplay.',
  limits:'Short first-flight samples. Frame submission does not measure physical display latency. JS heap omits GPU and other native RAM. Fewer game paints and smaller canvases indicate reduced work, not measured battery consumption.',
  platform:process.platform+' '+process.arch,webgl,profiles:[],pass:false
};
const round=x=>Math.round(x*100)/100;
const percentile=(a,q)=>a.length?round(a.slice().sort((a,b)=>a-b)[Math.ceil(q*a.length)-1]):null;
function summarize(list){
  assert(list.length>=3,'Too few real frames');
  const raf=list.slice(1).map((p,i)=>p.frameMs-list[i].frameMs);
  const gaps=list.slice(1).map((p,i)=>p.start-list[i].start);
  const duration=list.at(-1).start-list[0].start;
  assert(gaps.every(ms=>ms>0));
  return {samples:list.length,spanMs:round(duration),fps:round(1000*gaps.length/duration),
    medianMs:percentile(gaps,.5),p95Ms:percentile(gaps,.95),maxMs:round(Math.max(...gaps)),
    over50Ms:gaps.filter(ms=>ms>50.1).length,paintP95Ms:percentile(list.map(p=>p.paintMs),.95),
    displacementPx:round(list.slice(1).reduce((s,p,i)=>s+Math.hypot(p.x-list[i].x,p.y-list[i].y),0)),
    gapsMs:gaps.map(round),rafGapsMs:raf.map(round),repeatedFrameStamps:raf.filter(t=>t===0).length};
}
// This observer never replaces requestAnimationFrame, performance.now or input.
// The only wrapper calls the original drawing function with its original args.
function observe(){
  const samples=window.pacingSample={draws:[],memory:[],input:null,frame:null};
  function tick(t){samples.frame=t;requestAnimationFrame(tick)}
  requestAnimationFrame(tick);
  const memory=()=>samples.memory.push(performance.memory?.usedJSHeapSize??null);
  samples.memoryNow=memory;
  addEventListener('DOMContentLoaded',()=>{
    const draw=window.paint;
    if(typeof draw!=='function')throw Error('Expected game paint function');
    window.paint=function(...args){
      const start=performance.now();
      const result=draw.apply(this,args);
      const end=performance.now();
      if(samples.firstDraw===undefined){samples.firstDraw=end;memory()}
      const movement=samples.input;
      if(movement&&!movement.movedAt&&Math.hypot(px-movement.x,py-movement.y)>=1)
        movement.movedAt=end;
      if(samples.frame!==null)
        samples.draws.push({frameMs:samples.frame,paintMs:end-start,start,x:px,y:py});
      return result;
    };
    function start(ev){
      if(samples.input||!ev.isTrusted)return;
      samples.input={kind:ev.pointerType||ev.key,eventMs:ev.timeStamp,receivedMs:performance.now(),x:px,y:py};
    }
    addEventListener('keydown',start,true);
    addEventListener('pointerdown',start,true);
  },{once:true});
}
const waitFrames=(p,span)=>p.evaluate(span=>new Promise(resolve=>{
  const start=performance.now();
  function next(t){if(t-start>=span)resolve();else requestAnimationFrame(next)}
  requestAnimationFrame(next);
}),span);
async function profile(browser,touch,low){
  const viewport=touch?{width:390,height:844}:{width:1152,height:648};
  const locale=touch?'fr-CA':'en-CA',deviceScaleFactor=touch?2:1;
  const out={viewport,deviceScaleFactor,locale,touch,low,errors:[],requests:[],pass:false};
  report.profiles.push(out);
  const c=await browser.newContext({offline:true,serviceWorkers:'block',locale,viewport,hasTouch:touch,
    isMobile:touch,deviceScaleFactor,reducedMotion:low?'reduce':'no-preference'});
  try{
    await c.route(/^https?:/i,r=>r.abort());
    const p=await c.newPage();
    p.setDefaultTimeout(6500);
    p.on('pageerror',e=>out.errors.push(e.message));
    p.on('request',r=>{if(/^https?:/i.test(r.url()))out.requests.push(new URL(r.url()).origin)});
    await p.addInitScript(observe);
    await p.goto(url.href);
    await p.locator('#flight[data-renderer]').waitFor();
    await p.locator('#flight').focus();
    const start=await p.evaluate(async()=>{
      await document.fonts.ready;
      const nav=performance.getEntriesByType('navigation')[0];
      const board=document.getElementById('flight');
      return {loadEndMs:nav.loadEventEnd,firstGameDrawMs:window.pacingSample.firstDraw,
        readyMs:performance.now(),renderer:board.dataset.renderer,canvas:[board.width,board.height],
        seed:e.seed,low,lang:document.documentElement.lang};
    });
    assert.equal(start.low,low);assert.equal(start.lang,touch?'fr-CA':'en');
    assert(start.firstGameDrawMs>0&&start.loadEndMs>0);
    if(webgl)assert.equal(start.renderer,'p5+three');
    Object.assign(out,{renderer:start.renderer,canvas:start.canvas,seed:start.seed,
      loadEndMs:round(start.loadEndMs),firstGameDrawMs:round(start.firstGameDrawMs)});
    await waitFrames(p,1030);
    await p.evaluate(()=>window.pacingSample.memoryNow());
    // Six consecutive steering legs. Input enters through trusted browser events.
    if(touch){
      for(const [x,y] of [[308,390],[304,578],[70,575],[70,285],[292,282],[290,508]]){
        await p.touchscreen.tap(x,y);await waitFrames(p,270);
      }
    }else{
      for(const key of ['ArrowRight','ArrowUp','ArrowRight','ArrowDown','ArrowLeft','ArrowUp']){
        await p.keyboard.down(key);await waitFrames(p,270);await p.keyboard.up(key);
      }
    }
    const result=await p.evaluate(()=>{
      const o=window.pacingSample;o.memoryNow();
      return {draws:o.draws,input:o.input,memory:o.memory,power:run.power,phase,
        fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null};
    });
    const {input,draws,memory}=result;
    assert.equal(input?.kind,touch?'touch':'ArrowRight');
    assert(input.movedAt>=input.receivedMs,'No movement after first event');
    out.firstContentfulPaintMs=result.fcp===null?null:round(result.fcp);
    out.firstInput=input.kind;
    out.eventToMotionMs=round(input.movedAt-input.eventMs);
    out.handlerToMotionMs=round(input.movedAt-input.receivedMs);
    out.idle=summarize(draws.filter(d=>d.start>=start.readyMs+300&&d.start<input.receivedMs));
    out.flying=summarize(draws.filter(d=>d.start>=input.receivedMs+300));
    out.jsHeapBytes={firstDraw:memory[0],idle:memory[1],flying:memory[2]};
    out.stars=result.power;out.phase=result.phase;
    assert.equal(out.idle.displacementPx,0);
    assert(out.flying.displacementPx>60,'Expected sustained gameplay movement');
    assert.equal(out.errors.length,0);assert.equal(out.requests.length,0);
    out.pass=true;
  }finally{await c.close()}
}
(async()=>{
  const executablePath=process.env.CHROMIUM||(fs.existsSync('/usr/lib/chromium/chromium')?'/usr/bin/chromium':undefined);
  const args=webgl?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist','--disable-gpu-compositing','--disable-accelerated-2d-canvas']:['--disable-webgl','--disable-gpu'];
  args.push('--enable-precise-memory-info');
  const browser=await chromium.launch({headless:true,executablePath,args});
  try{
    report.chromium=browser.version();
    for(const touch of [false,true])for(const low of [false,true])await profile(browser,touch,low);
    assert.equal(new Set(report.profiles.map(p=>p.seed)).size,1);
    report.comparison=['desktop','touch'].map((profile,i)=>{
      const [a,b]=report.profiles.slice(i*2,i*2+2);
      const pixels=p=>p.canvas[0]*p.canvas[1];
      return {profile,idlePaintReductionPct:round(100*(1-b.idle.fps/a.idle.fps)),
        flightPaintReductionPct:round(100*(1-b.flying.fps/a.flying.fps)),
        canvasPixelReductionPct:round(100*(1-pixels(b)/pixels(a)))};
    });
    report.pass=true;
  }finally{await browser.close();console.log(JSON.stringify(report,null,2))}
})().catch(e=>{console.error(e);process.exitCode=1});
