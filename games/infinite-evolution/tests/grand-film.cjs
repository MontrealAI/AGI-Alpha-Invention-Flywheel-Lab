'use strict';
// node tests/grand-film.cjs ./index.html ./films en    (or fr)
// Requires Playwright, Chromium (optional CHROMIUM path), ffmpeg and ffprobe.
// Fast-forward the opening film through actual inputs, then record the first live
// win over the parent by a depth-2+ pilot. Only the seed, decorative
// randomness and browser clock are controlled. No changes to saves or game state.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{execFileSync}=require('node:child_process');
const assert=require('node:assert/strict'),hash=data=>require('node:crypto').createHash('sha256').update(data).digest('hex');
const file=path.resolve(process.argv[2]),base=path.resolve(process.argv[3]||'.'),lang=process.argv[4]||'en';
assert(['en','fr'].includes(lang));assert(fs.statSync(file).isFile());
const url=pathToFileURL(file);url.searchParams.set('lang',lang);
const seed=Number(process.env.SKY||51237),fps=20,ms=1000/fps,viewport={width:1120,height:690};
const stem=path.join(base,'Living-Game-Grand-'+lang.toUpperCase()),manifest=stem+'.json',movie=stem+'.mp4';
fs.mkdirSync(base,{recursive:true});
const out=fs.mkdtempSync(stem+'-temp-'),raw=path.join(out,'frames.mjpg'),sfx=path.join(out,'mix.f32');
const sha256=hash(fs.readFileSync(file));
async function visit(operation){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:[
   '--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--disable-accelerated-2d-canvas',
   '--disable-extensions','--renderer-process-limit=1','--num-raster-threads=1']});
 try{
  const context=await browser.newContext({viewport,locale:lang+'-CA',offline:true});
  const p=await context.newPage();p.setDefaultTimeout(20000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.addInitScript(seed=>{
    let n=seed;
    Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
    const random=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=a=>{
      if(a instanceof Uint32Array&&a.length===1){a[0]=seed;return a}
      return random(a)
    }
  },seed);
  const clock=p.clock,epoch=Date.UTC(2026,11,31,17);
  await clock.install({time:epoch});await clock.pauseAt(epoch+5000);
  await p.goto(url.href);
  await p.evaluate(ms=>{
    window.requestAnimationFrame=callback=>setTimeout(()=>callback(performance.now()),ms);
    window.cancelAnimationFrame=id=>clearTimeout(id)
  },ms);
  await clock.runFor(260);await p.evaluate(()=>document.fonts.ready);await clock.runFor(190);
  assert.deepEqual(await p.evaluate(()=>[fr,storeKey,e.seed,e.log.length,model.round]),
    [lang==='fr','infinite-evolution-living',seed,0,1]);
  const result=await operation(p,clock,browser.version());
  assert.deepEqual(errors,[],'Unexpected page errors');return result
 }finally{await browser.close().catch(()=>{})}
}
async function capture(p,clock,browser){
  const inputs=[],moments=[],flights=[];
  let filming=false,first=-1,stop=-1;
  const start=await p.evaluate(()=>{
    const voice=ping;window.clips=[];
    ping=(...args)=>{window.clips.push([performance.now(),model.stage,streak,...args]);return voice(...args)};
    return performance.now()
  });
  const state=()=>p.evaluate(()=>({
    round:model.round,phase,clock,stars:run.power,seeds:done.length,loops:run.loops,
    blooms:run.life.blooms,duets:run.life.duets,launch:run.life.starts,
    grand:run.life.grand,closed:!!run.life.wings[0]?.closed,
    settled:run.life.wings.length>0&&run.life.wings.every(a=>a.closed),
    candidate:run.life.nodes.some(n=>n.p.depth>=2&&(n.id===run.life.lead||n.id===run.life.pair)),
    goal:document.getElementById('goal').textContent
  }));
  let i=0,s=await state();
  const mark=label=>{moments.push({label,frame:i,...s});console.log(lang,i,label,s.goal)};
  const frames=async n=>{
    for(let j=0;j<n;j++){
      assert(i<fps*240,'Unexpectedly long search');
      await clock.runFor(ms);
      if(filming)fs.appendFileSync(raw,await p.screenshot({type:'jpeg',quality:94,timeout:20000}));
      i++;
      const prev=s;s=await state();
      if(s.round!==prev.round)mark('upgrade');
      if(s.round===1&&!prev.seeds&&s.seeds)mark('first seed');
      if(!prev.blooms&&s.blooms)mark('hatch');
      if(s.phase===5&&prev.phase!==5)mark('delivery');
      if(!prev.launch&&s.launch)mark('pilot launch');
      if(!prev.closed&&s.closed)mark('pilot closure');
      if(!prev.duets&&s.duets)mark('duet');
      if(!prev.grand&&s.grand)mark('live win');
      if(filming&&!s.grand&&s.settled){filming=false;fs.truncateSync(raw,0)}
      if(filming&&s.grand&&i-first>=fps*8&&s.phase!==5){stop=i;filming=false}
    }
  };
  const key=async k=>{inputs.push([i,'key',k]);await p.keyboard.press(k)};
  const guide=async limit=>{
    while(i<limit&&s.phase!==5){
      await key('Enter');await frames(4);
      if(s.blooms&&s.round===1&&!moments.some(a=>a.label==='first pupil')){
        mark('first pupil');await frames(22)
      }
    }
  };
  mark('start');await frames(26);await p.locator('#flight').focus();
  await guide(300);
  assert(s.blooms>0&&s.phase===5,'First guided flight did not hatch and deliver');
  const sale=await p.evaluate(()=>JSON.parse(localStorage.getItem(storeKey)).e);
  assert.equal(sale.log.length,1);assert(sale.pending);
  await frames(42);
  const buy=await p.evaluate(()=>({key:document.querySelector('#fork [data-pick].chosen').dataset.pick,index:forkIndex}));
  await key(String(buy.index+1));await frames(11);
  assert.equal(s.round,2);
  await p.locator('#flight').focus();
  // Give the autonomous pilot a head start, then steer towards the near
  // edge of its visible stroke. A second loop crosses the first at two points.
  await key('ArrowRight');await frames(9);
  const plan=await p.evaluate(()=>{
    const a=run.life.wings[0],path=a.path.map(foePixel),r=unit*.107;
    const choices=path.map(b=>{
      const x=clamp(r+40,b.x,w-r-40),y=clamp(r+104,b.y,h-r-100);
      return {x,y,d:hypot(x-px,y-py),bias:hypot(x-b.x,y-b.y)}
    });
    const c=choices.sort((a,b)=>(a.d+3*a.bias)-(b.d+3*b.bias))[0];
    const angle=Math.atan2(py-c.y,px-c.x);
    const points=Array.from({length:34},(_,j)=>{
      const t=angle+2*PI*j/32;
      return [Math.round(c.x+r*cos(t)),Math.round(c.y+r*sin(t))]
    });
    return {points,end:a.end,wait:a.end-clock-.51-abs(c.d-r)/(.96*unit)}
  });
  await frames(Math.max(0,Math.round(plan.wait*fps)));
  const [origin,...rest]=plan.points;
  inputs.push([i,'pointerdown',...origin]);await p.mouse.move(...origin);await p.mouse.down();
  for(const [j,point] of rest.entries()){
    inputs.push([i,'move',...point]);await p.mouse.move(...point);
    if(j%3===2)await frames(1)
  }
  inputs.push([i,'pointerup']);await p.mouse.up();await frames(43);
  assert(s.closed,'Autonomous pupil did not close its loop');
  const pilot=await p.evaluate(()=>run.life.wings[0]);
  if(i<350){await key('e');await frames(17)}
  await guide(404);
  await frames(Math.max(0,420-i));mark('opening film ends');
  async function receipt(){
    const summary=await p.evaluate(()=>{
      const saved=JSON.parse(localStorage.getItem(storeKey));
      const life=saved.f.weave.life;
      return {round:model.round,receipt:saved.e.last,score:saved.e.score,duets:life.duets,
        wings:life.wings.map(a=>{
          const n=life.nodes.find(n=>n.id===a.id);
          return {id:a.id,parent:n.parent,depth:n.p.depth,method:n.method,duel:n.duel,catch:a.h}
        }),grand:life.grand,valid:Living.valid(life)&&Econ.valid(saved.e)&&saved.e.pending&&saved.e.log.length===model.round}
    });
    assert(summary.valid,'Invalid payout or lineage');
    flights.push(summary);console.log('Flight',summary.round,summary.wings.map(a=>a.depth),summary.grand)
  }
  await guide(i+500);assert.equal(s.phase,5);await receipt();
  const maxRound=Number(process.env.MAX_ROUND||10);
  while(!s.grand&&s.round<maxRound){
    const was=s.round;
    await key('1');await frames(1);
    assert.equal(s.round,was+1);await p.locator('#flight').focus();
    if(s.candidate){
      first=i;stop=-1;filming=true;fs.writeFileSync(raw,'');mark('candidate');
      await frames(10)
    }
    await guide(i+480);
    assert.equal(s.phase,5,'Delivery stalled on flight '+s.round);
    await receipt()
  }
  if(!s.grand)return {found:false,sha256,lang,seed,flights,browser,moments,inputs};
  const winner=flights.at(-1).wings.find(a=>a.id===s.grand);
  assert(first>=0&&winner?.depth>=2&&winner.parent>0&&winner.duel?.value>winner.duel?.reference);
  assert.equal(winner.duel.round,s.round);
  assert.equal(winner.duel.value,winner.catch.stars+4*winner.catch.blocks+6*winner.catch.seeds);
  const resume=i;
  if(stop<0)stop=resume;
  filming=true;
  // Show the payout and inspect the selected winning node in the game's own tree.
  // The cut (if required) removes only travel after the full 3.3 s win notice.
  const extra=Math.max(0,12*fps-(stop-first)-88);
  async function click(selector){
    const el=p.locator(selector).first();
    await el.evaluate(b=>b.scrollIntoView({block:'nearest',behavior:'instant'}));
    const b=await el.boundingBox();assert(b,selector);
    inputs.push([i,'click',selector]);
    await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await p.mouse.move(1105,370)
  }
  await frames(20+Math.min(extra,12));await click('#lineageMap');await frames(6);
  assert.equal(await p.locator('#lineage [aria-pressed=true]').getAttribute('data-node'),String(s.grand));
  const label=await p.locator('.linText').innerText();
  assert(label.includes(winner.duel.value+' > '+winner.duel.reference),'Missing head-to-head result in tree');
  await p.locator('.linDetail').evaluate(el=>el.scrollIntoView({block:'nearest',behavior:'instant'}));
  mark('ancestry');
  if(await p.locator('#lineage [data-tree=play]').count())await click('#lineage [data-tree=play]');
  await frames(62+Math.max(0,extra-12));
  const clips=await p.evaluate(start=>window.clips.map(([at,...rest])=>[(at-start)/1000,...rest]),start);
  const events=clips.filter(([t])=>t>=first/fps&&(t<=stop/fps||t>resume/fps))
    .map(([t,...rest])=>[t-first/fps-(t>resume/fps?(resume-stop)/fps:0),...rest]);
  assert(events.some(a=>a[3]==='kin'),'Win announcement missed');
  const framesOut=stop-first+i-resume;
  return {found:true,sha256,lang,seed,fps,viewport,browser,frames:framesOut,seconds:framesOut/fps,
    sourceRanges:[[first,stop],[resume,i]],moments,firstPurchase:buy.key,pilot,flights,winner,label,inputs,events,
    eventFields:['seconds','stage','streak','type','count?','x?'],
    recording:'Live gameplay and original sound cues. Virtual 50 ms intervals. Source ranges are half-open frame offsets in the full input log. Travel after the win can be omitted to show the ancestry panel.'}
}
// Re-render the original mixer on a fresh browser. Wall-clock audio would
// drift from the virtual gameplay clock. Transfer only short PCM blocks.
async function mix(i,events){
  return visit(async p=>{
   await p.locator('#flight').focus();await p.keyboard.press('ArrowRight');
   const bankInfo=await p.evaluate(()=>({samples:bank?.length,hz:bank?.sampleRate,cuts}));
   assert(bankInfo.samples>=209005&&bankInfo.cuts.length>=13,'Missing chirp bank');
   await p.evaluate(async ({i,events,fps})=>{
    window.mixSource=ping.toString();
    const ctx2=new OfflineAudioContext(2,Math.round(44100*i/fps),44100);
    const timing={now:0};
    const audio=new Proxy(ctx2,{get(o,k){if(k==='currentTime')return timing.now;const f=o[k];return typeof f==='function'?f.bind(o):f}});
    const draw=new Function('audioCtx','master','bank','streak','model','quiet','voiceClock','busyVoices','cuts','clamp','min','max','return ('+window.mixSource+')');
    const gain=ctx2.createGain();gain.gain.value=.82;gain.connect(ctx2.destination);
    // OfflineAudioContext defers onended until startRendering. Track expiry on
    // the same virtual timeline to honour the in-game simultaneous voice cap.
    const memo={},expiry=[];
    const playing={
      get size(){return expiry.filter(end=>end>timing.now).length},
      add(node){
        if(node.buffer){
          const start=node.start.bind(node);
          node.start=(at,offset,duration)=>{expiry.push(at+duration/node.playbackRate.value);start(at,offset,duration)}
        }else{
          const stop=node.stop.bind(node);
          node.stop=at=>{expiry.push(at);stop(at)}
        }
      },delete(){}
    };
    for(const [time,stage,st,...args] of events){
      timing.now=time;
      draw(audio,gain,bank,st,{stage},false,memo,playing,cuts,clamp,min,max)(...args)
    }
    if(!expiry.length)throw Error('No audio voices scheduled');
    window.reelAudio=await ctx2.startRendering()
   },{i,events,fps});
   fs.writeFileSync(sfx,'');
   for(let frame=0;frame<i;frame+=fps){
     const data=await p.evaluate(frame=>{
       const offset=frame*2205,buf=window.reelAudio,len=Math.min(44100,buf.length-offset);
       const mix=new Float32Array(len*2),l=buf.getChannelData(0),r=buf.getChannelData(1);
       for(let j=0;j<len;j++){mix[2*j]=l[offset+j];mix[2*j+1]=r[offset+j]}
       const a=new Uint8Array(mix.buffer),str=[];
       for(let j=0;j<a.length;j+=16384)str.push(String.fromCharCode(...a.subarray(j,j+16384)));
       return btoa(str.join(''))
     },frame);
     fs.appendFileSync(sfx,Buffer.from(data,'base64'))
   }
   assert.equal(fs.statSync(sfx).size,i*2205*8);
   return bankInfo
  })
}
(async()=>{
  const report=await visit(capture);
  if(!report.found){
    fs.writeFileSync(stem+'-search.json',JSON.stringify(report,null,2));
    fs.rmSync(out,{recursive:true,force:true});
    console.warn('No verified win in this search. No film exported.');return
  }
  fs.writeFileSync(path.join(out,'take.json'),JSON.stringify(report));
  report.bank=await mix(report.frames,report.events);
  const pcm=fs.readFileSync(sfx);
  let peak=0,sum=0;
  for(let j=0;j<pcm.length;j+=4){
    const v=pcm.readFloatLE(j);peak=Math.max(peak,Math.abs(v));sum+=v*v
  }
  report.audio={peak,rms:Math.sqrt(4*sum/pcm.length)};
  assert(report.audio.rms>.0001,'Silent audio track');
  const tmp=path.join(out,'take.mp4');
  execFileSync('ffmpeg',['-nostdin','-loglevel','error','-y','-filter_threads','1',
    '-threads','1','-f','mjpeg','-framerate',String(fps),'-i',raw,
    '-threads','1','-f','f32le','-ar','44100','-ac','2','-i',sfx,
    '-af','volume=1.45,alimiter=limit=0.91:level=0:latency=1,afade=t=out:st='+(report.seconds-.4)+':d=0.4',
    '-c:v','libx264','-preset','fast','-threads:v','1','-pix_fmt','yuv420p',
    '-b:v','1200k','-maxrate','1500k','-bufsize','2400k','-g','40',
    '-c:a','aac','-threads:a','1','-b:a','112k','-movflags','+faststart',tmp],{stdio:'inherit'});
  const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
    'stream=codec_name,width,height,nb_frames,duration,sample_rate,channels','-of','json',tmp],{encoding:'utf8'}));
  assert(streams.some(s=>s.codec_name==='h264'&&Number(s.nb_frames)===report.frames));
  assert(streams.some(s=>s.codec_name==='aac'&&s.channels===2&&Math.abs(s.duration-report.seconds)<.1));
  Object.assign(report,{streams,bytes:fs.statSync(tmp).size,videoSha256:hash(fs.readFileSync(tmp))});
  fs.renameSync(tmp,movie);fs.writeFileSync(manifest,JSON.stringify(report,null,2)+'\n');
  fs.rmSync(out,{recursive:true,force:true});
  console.log(movie,report.frames,'frames',report.bytes,'bytes',report.events.length,'cues, win:',report.winner.duel)
})().catch(err=>{console.error('Capture diagnostics:',out,err);process.exitCode=1});
