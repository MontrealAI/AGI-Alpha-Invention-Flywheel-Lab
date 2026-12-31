'use strict';
// CHROMIUM=/path/to/chromium node tests/audio.cjs [path/to/index.html] > sound.json
// Test the actual Web Audio signal before the browser's output device. This is
// neither a loudspeaker test nor a subjective assessment of the sound design.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const url=pathToFileURL(file),key='infinite-evolution-stellar';
const report={
  artifact:path.basename(file),sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  measurement:'Peak absolute amplitude and largest window RMS at Web Audio destination, before device volume.',
  pass:false,errors:[],requests:[],toggles:[],windows:{}
};

// The analyser passes PCM through unchanged. Insert exactly one per output
// destination, preserving connect's return value and targeted disconnects.
// Do not start an AudioContext, supply test sounds or change game state.
function instrument(key){
  const outputs=new Map(),samples=[],events=[];
  const {connect,disconnect}=AudioNode.prototype;
  AudioNode.prototype.connect=function(dest,...args){
    if(dest!==this.context.destination)return connect.call(this,dest,...args);
    if(!outputs.has(dest)){
      const analyser=this.context.createAnalyser();
      analyser.fftSize=2048;
      connect.call(analyser,dest);
      outputs.set(dest,{analyser,pcm:new Float32Array(analyser.fftSize)});
    }
    connect.call(this,outputs.get(dest).analyser,...args);
    return dest;
  };
  AudioNode.prototype.disconnect=function(...args){
    if(outputs.has(args[0]))args[0]=outputs.get(args[0]).analyser;
    return disconnect.apply(this,args);
  };
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
    const result=start.apply(this,args);
    const rate=this.buffer?.sampleRate||0,offset=args[1]||0;
    const length=args[2]??Math.max(0,(this.buffer?.duration||0)-offset);
    const event={ms:performance.now(),offsetFrames:Math.round(offset*rate),frames:Math.round(length*rate),
      durationMs:Math.round(1000*length/this.playbackRate.value)};
    events.push(event);
    // Settlement and its cue occur in the same action. Inspect the receipt at
    // the microtask boundary so a previous discovery cannot stand in for it.
    queueMicrotask(()=>{
      const save=JSON.parse(localStorage.getItem(key));
      if(save?.e.pending && save.f.phase===5)event.receipt=save.e.last.id;
    });
    return result;
  };
  setInterval(()=>{
    let peak=0,rms=0;
    for(const {analyser,pcm} of outputs.values()){
      if(analyser.context.state!=='running')continue;
      analyser.getFloatTimeDomainData(pcm);
      let power=0;
      for(const v of pcm){peak=Math.max(peak,Math.abs(v));power+=v*v}
      rms=Math.max(rms,Math.sqrt(power/pcm.length));
    }
    samples.push({ms:performance.now(),peak,rms});
  },16);
  window.audioCheck={
    receipt:id=>events.filter(e=>e.receipt===id).sort((a,b)=>b.durationMs-a.durationMs)[0],
    summary(from=0,skipMs=0){
      const window=samples.filter(s=>s.ms>=from+skipMs),sources=events.filter(e=>e.ms>=from);
      return {measurements:window.length,peak:Math.max(0,...window.map(x=>x.peak)),
        rms:Math.max(0,...window.map(x=>x.rms)),bufferStarts:sources.length,
        longestBufferMs:Math.max(0,...sources.map(e=>e.durationMs)),
        outputs:Array.from(outputs.keys(),d=>({sampleRate:d.context.sampleRate,state:d.context.state}))};
    }
  };
}

async function run(){
  const executablePath=process.env.CHROMIUM||(fs.existsSync('/usr/lib/chromium/chromium')?'/usr/bin/chromium':undefined);
  const browser=await chromium.launch({executablePath,headless:true,args:['--disable-webgl','--disable-gpu']});
  report.chromium=browser.version();
  try{
    const context=await browser.newContext({viewport:{width:1120,height:700},locale:'en-CA',
      offline:true,serviceWorkers:'block'});
    await context.route(/^https?:/i,r=>r.abort());
    const p=await context.newPage();
    p.setDefaultTimeout(9000);
    p.on('pageerror',e=>report.errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,300))});
    p.on('request',r=>{
      const u=new URL(r.url());
      if(!['blob:','data:','about:'].includes(u.protocol)&&!(r.isNavigationRequest()&&u.href===url.href))
        report.requests.push(u.protocol+u.pathname.slice(-80));
    });
    await p.addInitScript(instrument,key);
    const state=()=>p.evaluate(k=>{
      const {quiet,e,f}=JSON.parse(localStorage.getItem(k));
      return {quiet,phase:f.phase,seeds:f.done.length,pending:e.pending,receipt:e.last?.id,
        net:e.last?.net,orders:e.log.length,label:document.getElementById('sound').getAttribute('aria-label')};
    },key);
    const stamp=()=>p.evaluate(()=>performance.now());
    const ready=async()=>{
      await p.locator('html.arcade #flight[data-renderer]').waitFor();
      await p.locator('#sound').waitFor();
      await p.waitForFunction(()=>!!window.audioCheck);
    };
    const measure=async(name,from,audible,skipMs=0)=>{
      if(audible){
        await p.waitForFunction(({from,skipMs})=>{
          const s=window.audioCheck.summary(from,skipMs);
          return s.peak>1e-4 && s.rms>1e-5;
        },{from,skipMs},{polling:25,timeout:3500}).catch(()=>{});
      }else await p.waitForTimeout(350);
      const s=report.windows[name]=await p.evaluate(({from,skipMs})=>window.audioCheck.summary(from,skipMs),{from,skipMs});
      assert(s.measurements>0,name+' had no meter readings');
      if(audible)assert(s.peak>1e-4 && s.rms>1e-5,name+' produced no rendered output');
      else assert(s.peak<1e-6,name+' was not silent');
      return s;
    };
    const toggle=async quiet=>{
      const old=await state(),at=await stamp();
      await p.locator('#sound').click();
      const current=await state();
      assert.equal(current.quiet,quiet,'Toggle did not persist');
      assert.notEqual(current.label,old.label,'Accessible sound control label did not change');
      report.toggles.push({quiet,label:current.label});
      return at;
    };
    await p.goto(url.href);
    await ready();
    report.initial=await state();
    assert.equal(report.initial.orders,0);
    await measure('beforeInput',0,false);
    // Some builds begin enabled but silent until a gesture. Establish muted
    // state before the explicit enable / mute pair in either configuration.
    if(!report.initial.quiet)await toggle(true);
    await measure('enabled',await toggle(false),true);
    await toggle(true);
    await p.waitForTimeout(300); // let fades and the analyser's last PCM window clear
    const mutedAt=await stamp();
    await p.locator('#flight').focus();
    await p.keyboard.press('Enter');
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).f.done.length>0,key);
    await measure('mutedSeed',mutedAt,false);
    const muted=await state();
    await p.reload();
    await ready();
    report.restored=await state();
    assert.equal(report.restored.quiet,true);
    assert.equal(report.restored.label,muted.label);
    assert.equal(report.restored.seeds,muted.seeds);
    await measure('mutedReload',0,false);
    await measure('reEnabled',await toggle(false),true);
    await p.waitForTimeout(350);
    const before=(await state()).seeds;
    const playAt=await stamp();
    await p.locator('.target[data-active="true"][data-id^="idea"]').first().click();
    await p.waitForFunction(({key,before})=>JSON.parse(localStorage.getItem(key)).f.done.length>before,{key,before});
    const play=await measure('seedFlight',playAt,true);
    assert(play.bufferStarts>0,'No sampled sound from seed flight');
    await p.locator('#flight').focus();
    const start=Date.now();
    let next=0;
    for(;;){
      const s=await state();
      if(s.pending && s.phase===5){report.delivery=s;break}
      assert.equal(s.orders,0,'Unexpected settlement');
      assert(Date.now()-start<40000,'No delivery within 40 seconds');
      if(Date.now()>=next){
        await p.keyboard.press('Enter');
        next=Date.now()+(s.phase===3?1800:200);
      }
      await p.waitForTimeout(40);
    }
    assert.equal(report.delivery.orders,1);
    assert(BigInt(report.delivery.net)>0n);
    await p.locator('#fork:not([hidden]) [data-pick]').first().waitFor();
    await p.waitForFunction(id=>!!window.audioCheck.receipt(id),report.delivery.receipt,{polling:25,timeout:3000});
    const cue=report.delivery.cue=await p.evaluate(id=>window.audioCheck.receipt(id),report.delivery.receipt);
    assert(cue.durationMs>400 && cue.frames>0,'Missing long delivery effect');
    // Start after an entire analyser window to exclude pre-sale waveform history.
    await p.waitForTimeout(450);
    const delivery=await measure('delivered',cue.ms,true,65);
    assert(delivery.bufferStarts>0 && delivery.longestBufferMs>0);
    assert.deepEqual(report.errors,[]);
    assert.deepEqual(report.requests,[]);
    report.pass=true;
  }finally{await browser.close()}
}
run().catch(e=>{report.failure=e.stack;process.exitCode=1}).finally(()=>console.log(JSON.stringify(report,null,2)));
