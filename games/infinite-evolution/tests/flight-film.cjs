'use strict';
// Chronological gameplay with cuts. Drive the real standalone via pointer and
// keyboard at 25 frames/s on the Playwright clock. The clock runs faster during
// omitted flights. Capture the mixer events at their actual simulation times.
const {chromium}=require('playwright'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {execFileSync}=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
// Node with Playwright installed, Chromium and ffmpeg (libx264 + AAC).
// node game/tests/flight-film.cjs path/to/index.html films en
// node game/tests/flight-film.cjs path/to/index.html films fr
// Optional CHROMIUM=/path/to/chromium. Run serially. No live site or network.
// Re-run unchanged to resume from the last encoded, reinvested flight.
// Use an empty directory for a new run or a different build. Allow 150 MB free.
// Each flight has an actual receipt, post-purchase save and input ledger.
// The reel is edited, offline, and clock-driven. It is not an FPS benchmark.
const file=path.resolve(process.argv[2]),base=path.resolve(process.argv[3]||'.');
const lang=process.argv[4]||'en',sky='2026-12-31',out=path.join(base,lang);
assert(['en','fr'].includes(lang),'Specify en or fr');
const url=pathToFileURL(file);url.searchParams.set('lang',lang);url.searchParams.set('sky',sky);
assert(fs.statSync(file).isFile()&&/\.html$/i.test(file),'Expected local standalone HTML');
const sha256=require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex');
fs.mkdirSync(out,{recursive:true});
const tmp=path.join(out,'flight-cut.mp4'),sfx=path.join(out,'mix.f32');
const movie=path.join(base,'Stellar-Ascension-'+lang.toUpperCase()+'.mp4');
const raw=path.join(out,'frames.mjpg'),manifest=path.join(out,'flight-film.json');
const fileFor=(r,ext)=>path.join(out,'flight-'+String(r).padStart(2,'0')+'.'+ext);
const hash=value=>require('node:crypto').createHash('sha256').update(value).digest('hex');
const atomic=(name,value)=>{
  fs.writeFileSync(name+'.tmp',JSON.stringify(value,null,2));fs.renameSync(name+'.tmp',name)
};
const ff=(...args)=>execFileSync('ffmpeg',['-nostdin','-loglevel','error','-threads','1','-y',...args],{stdio:'inherit'});
const viewport={width:1280,height:720};
async function retry(id,job){
  for(let n=1;;n++){
    try{return await job()}
    catch(err){
      const error={id,n,sha256,lang,message:String(err.stack||err)};
      fs.appendFileSync(path.join(out,'failures.ndjson'),JSON.stringify(error)+'\n');
      console.error('Capture failed',id,n,err.message);
      if(n>=3||err.code==='ERR_ASSERTION')throw err;
      await new Promise(resolve=>setTimeout(resolve,n*1500))
    }
  }
}
// Never run Chromium and ffmpeg at once. Reload the game's own saved record
// at each purchase boundary. Restoration goes through its normal validation.
async function visit(previous,operation){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:[
   '--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--disable-accelerated-2d-canvas',
   '--disable-extensions','--renderer-process-limit=1','--num-raster-threads=1',
   '--js-flags=--max-old-space-size=156 --max-semi-space-size=4']});
 try{
  const context=await browser.newContext({viewport,locale:lang+'-CA',offline:true});
  const p=await context.newPage();p.setDefaultTimeout(20000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  if(previous)await p.addInitScript(({key,record})=>{
    if(location.protocol==='file:')localStorage.setItem(key,record)
  },previous);
  const clock=p.clock,epoch=Date.UTC(2026,11,31,17);
  await clock.install({time:epoch});await clock.pauseAt(epoch+5000);
  await p.goto(url.href);
  // Sample at 25 fps. Omitted sequences advance at 80 ms/display callback,
  // below frame()'s 90 ms clamp. Game physics still substep at <= 1/90 s.
  await p.evaluate(()=>{
    window.capturePeriod=40;
    window.requestAnimationFrame=callback=>setTimeout(()=>callback(performance.now()),window.capturePeriod);
    window.cancelAnimationFrame=id=>clearTimeout(id)
  });
  await clock.runFor(260);await p.evaluate(()=>document.fonts.ready);await clock.runFor(180);
  assert.equal(await p.evaluate(()=>fr),lang==='fr');
  if(previous){
    assert(await p.evaluate(()=>recovered),'Game refused its save');
    assert.deepEqual(await p.evaluate(()=>JSON.parse(JSON.stringify(e))),JSON.parse(previous.record).e,'Ledger changed on reopening')
  }
  const result=await operation(p,clock,browser.version());
  assert.deepEqual(errors,[],'Unexpected page errors');
  return result
 }finally{await browser.close().catch(()=>{})}
}
async function capture(r,prior,offset){
  const previous=prior.at(-1)?.restore;
  const start=offset;
  // A complete lossless event record and JPEG stream survive an encoder
  // failure too. If a browser dies early, replay only that unfinished flight.
  const ready=fileFor(r,'ready.json');
  if(fs.existsSync(ready)){
    const result=JSON.parse(fs.readFileSync(ready,'utf8'));
    assert(result.sha256===sha256&&result.lang===lang&&result.sky===sky&&
      result.previous===(previous?hash(previous.record):null)&&result.offset===offset,'Mismatched pending capture');
    return encode(r,result,ready)
  }
  fs.writeFileSync(raw,'');
  const result=await visit(previous,async(p,clock,browser)=>{
    let i=offset,events=[],segments=[],total=0;
    const L=s=>p.locator(s);
    const visited=new Set(prior.map(x=>x.row.stage));
    await p.evaluate(()=>{
     const voice=ping;window.clips=[];
     ping=(...args)=>{window.clips.push([performance.now(),model.stage,streak,...args]);return voice(...args)}
    });
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(storeKey)));
    const pick='#fork:not([hidden]) [data-pick]';
    const cash=async()=>!!await L(pick).count();
    const press=async k=>p.keyboard.press(k);
    const snap=async label=>p.screenshot({path:path.join(out,label+'.png')});
    let chapter=null;
    const cut=async()=>{
     if(!chapter)return;
     const list=await p.evaluate(()=>window.clips.splice(0));
     const {frame,ms}=chapter;
     for(const [at,...rest] of list)if(at>=ms&&at<=ms+40*(i-frame))events.push([(frame*40+at-ms)/1000,...rest]);
     segments.push({...chapter,frames:i-frame});chapter=null
    };
    const begin=async label=>{
      await cut();
      const ms=await p.evaluate(()=>{window.capturePeriod=40;window.clips.length=0;return performance.now()});
      chapter={ms,frame:i,label}
    };
    const frames=async n=>{
      for(let j=0;j<n;j++){
        await clock.runFor(40);
        const jpg=await p.screenshot({type:'jpeg',quality:93,timeout:20000});
        fs.appendFileSync(raw,jpg);
        i++;if(i%50===0)console.log('frame',i,await L('#goal').textContent())
      }
    };
    let fast=false;
    const jump=async n=>{
      await cut();
      if(!fast){await p.evaluate(()=>{window.capturePeriod=80});fast=true}
      await clock.runFor(n*40)
    };
    const click=async sel=>{const r=await L(sel).first().boundingBox();assert(r,sel);await p.mouse.click(r.x+r.width/2,r.y+r.height/2)};
    const focus=()=>L('#flight').focus();
    const ring=async(cx,cy,rx,ry)=>{
      await p.mouse.move(cx-rx,cy);await p.mouse.down();
      for(let a=0;a<=31;a++){
        const t=Math.PI+a/14*Math.PI;await p.mouse.move(cx+rx*Math.cos(t),cy+ry*Math.sin(t));
        await frames(1)
      }
      await p.mouse.up();await frames(15)
    };
    if(r===1){
      await begin('teach');await frames(32);await snap('start');await ring(354,345,143,99);
      if(!(await read())?.f.weave.memory?.pending)await ring(390,342,143,110);
      await snap('closing')
    }
    const before=await read(),world=await L('#gen').textContent();
    assert.equal(before.e.log.length,r-1);
    const stage=await p.evaluate(()=>model.stage);
    const opening=stage>=3&&!visited.has(stage);visited.add(stage);
    const cameo=(r===8||r===12||opening)&&r>4;
    if(r===1)assert(before.f.weave.loops>0&&before.f.weave.memory.pending,'First lesson did not close');
    if(r===2){
      await begin('adapt');
      await frames(8);await focus();await press('e');await frames(9);
      assert((await read()).f.weave.memory.spent,'E did not launch a learned loop');
      await snap('echo');await press('Enter');await frames(22)
    }
    if(r===3){
      await begin('parallel');
      await click('#split');await frames(4);await click('.target[data-id=idea4]');await frames(6);
      await focus();await press('Enter');await frames(18)
    }
    if(r===4){await begin('titan');await frames(10);await snap('titan')}
    if(cameo){await begin('flight-'+r);await frames(7)}
    // Match the seed in the visible collector request before using guidance.
    if(before.e.orbit?.sectors>=8){
      const need=before.e.orbit.need==='power'?(lang==='fr'?'Énergie':'Power'):(lang==='fr'?'Réseau':'Links');
      const sel='.target[data-id^=idea][aria-label*="'+need+'"]';
      if(await L(sel).count()){await click(sel);await (chapter?frames:jump)(15)}
    }
    await focus();
    for(let t=0;t<120&&!await cash();t++){
      await press('Enter');
      const keep=r===1||r===4&&t<29||r===2&&t<4||cameo&&t<6;
      if(keep)await frames(6);else await jump(6);
      if(t===4)await p.screenshot({path:fileFor(r,'flight.jpg'),type:'jpeg',quality:89})
    }
    assert(await cash(),'Missing delivery '+r);
    const sale=await read();
    assert.equal(sale.e.log.length,r);assert.equal(sale.f.weave.crown,0);
    const row={r,world,stage,stars:sale.f.weave.power,loops:sale.f.weave.loops,score:sale.e.score,
      echo:sale.f.weave.ghostDone,sent:sale.f.weave.memory.sent};
    const pupil=sale.f.weave.rsi;
    if(pupil)row.pupil={depth:pupil.depth,stars:pupil.last,full:pupil.full,accepted:pupil.history.filter(q=>q.accepted).map(q=>q.round)};
    const choice=await L(pick).evaluateAll(list=>list.map((b,i)=>({i,star:b.classList.contains('chosen'),n:Number(b.innerText.match(/(\d+)\/12/)?.[1]||0)})));
    choice.sort((a,b)=>b.n-a.n||Number(b.star)-Number(a.star));
    if(r===1||r===4||choice[0].n===12){
      if(!chapter)await begin('delivery-'+r);
      await frames(r===1?47:30);await snap('delivery-'+r)
    }else await cut();
    await p.screenshot({path:fileFor(r,'jpg'),type:'jpeg',quality:89});
    const el=L(pick).nth(choice[0].i),b=await el.boundingBox();assert(b);
    row.buy=await el.getAttribute('data-pick');
    await p.mouse.click(b.x+b.width/2,b.y+b.height/2);await p.mouse.move(1276,380);
    assert(!await cash(),'Purchase missed');
    const restore=await p.evaluate(()=>({key:storeKey,record:localStorage.getItem(storeKey)}));
    const after=JSON.parse(restore.record);row.sectors=after.e.orbit?.sectors||0;
    assert.equal(after.e.log.length,r);assert.equal(after.e.score,sale.e.score);
    if(after.e.orbit?.active){
      if(!chapter)await begin('stellar');
      await frames(24);await snap('stellar');await focus();await press('Enter');await frames(22);
      await press('Space');await frames(25);total=r
    }else if(chapter)await frames(12);
    await cut();row.cutFrames=i-start;
    assert.equal(after.e.pending,false);
    row.checkpoint=hash(restore.record);
    return {sha256,lang,sky,previous:previous?hash(previous.record):null,restore,browser,row,
      offset:start,events,segments,receipt:sale.e.last,total}
  });
  atomic(ready,result);
  return encode(r,result,ready)
}
function encode(r,result,ready){
  if(result.row.cutFrames){
    ff('-f','mjpeg','-framerate','25','-i',raw,'-an','-c:v','libx264','-preset','veryfast',
       '-threads','1','-tune','zerolatency','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',fileFor(r,'mp4'));
    const count=execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
      'stream=nb_frames','-of','json',fileFor(r,'mp4')],{encoding:'utf8'});
    assert.equal(Number(JSON.parse(count).streams[0].nb_frames),result.row.cutFrames,'Lost video frames')
  }
  atomic(fileFor(r,'json'),result);
  fs.rmSync(ready,{force:true});
  fs.rmSync(raw,{force:true});
  return result
}
// Re-render the original mixer on a fresh browser. Wall-clock audio would
// drift from the virtual gameplay clock. Transfer only short PCM blocks.
async function mix(i,events){
  return visit(null,async p=>{
   await p.locator('#flight').focus();await p.keyboard.press('ArrowRight');
   const bankInfo=await p.evaluate(()=>({samples:bank?.length,hz:bank?.sampleRate,cuts}));
   assert(bankInfo.samples>=209005&&bankInfo.cuts.length>=13,'Missing chirp bank');
   await p.evaluate(async ({i,events})=>{
    window.mixSource=ping.toString();
    const ctx2=new OfflineAudioContext(2,Math.round(44100*i/25),44100);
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
   },{i,events});
   fs.writeFileSync(sfx,'');
   for(let frame=0;frame<i;frame+=25){
     const data=await p.evaluate(frame=>{
       const offset=frame*1764,buf=window.reelAudio,len=Math.min(44100,buf.length-offset);
       const mix=new Float32Array(len*2),l=buf.getChannelData(0),r=buf.getChannelData(1);
       for(let j=0;j<len;j++){mix[2*j]=l[offset+j];mix[2*j+1]=r[offset+j]}
       const a=new Uint8Array(mix.buffer),str=[];
       for(let j=0;j<a.length;j+=16384)str.push(String.fromCharCode(...a.subarray(j,j+16384)));
       return btoa(str.join(''))
     },frame);
     fs.appendFileSync(sfx,Buffer.from(data,'base64'))
   }
   assert.equal(fs.statSync(sfx).size,i*1764*8);
   return bankInfo
  })
}
(async()=>{
  const parts=[];let i=0,total=0;
  for(let r=1;r<=48;r++){
    const checkpoint=fileFor(r,'json');
    let part;
    if(fs.existsSync(checkpoint)){
      part=JSON.parse(fs.readFileSync(checkpoint,'utf8'));
      assert(part.sha256===sha256&&part.lang===lang&&part.sky===sky,'Different build or language. Choose a new directory.');
      assert.equal(part.row.r,r);assert.equal(part.offset,i);
      assert.equal(part.previous,parts.at(-1)?.row.checkpoint||null,'Broken checkpoint chain');
      assert.equal(part.row.checkpoint,hash(part.restore.record),'Changed save');
      if(part.row.cutFrames)assert(fs.statSync(fileFor(r,'mp4')).size>0);
      console.log('Resume',r)
    }else part=await retry(r,()=>capture(r,parts,i));
    parts.push(part);i+=part.row.cutFrames;
    console.log(JSON.stringify(part.row));
    if(part.total){total=part.total;break}
  }
  assert(total>0,'No stellar milestone');
  const events=parts.flatMap(x=>x.events),log=parts.map(x=>x.row),segments=parts.flatMap(x=>x.segments);
  for(const key of ['loop','send','gate'])assert(events.some(a=>a[3]===key),'Missing sound '+key);
  const playlist=path.join(out,'cut.txt');
  fs.writeFileSync(playlist,parts.filter(x=>x.row.cutFrames).map(x=>'file '+path.basename(fileFor(x.row.r,'mp4'))+'\n').join(''));
  ff('-f','concat','-safe','1','-i',playlist,'-c:v','copy','-movflags','+faststart',tmp);
  const bankInfo=await retry('mix',()=>mix(i,events));
  ff('-i',tmp,'-f','f32le','-ar','44100','-ac','2','-i',sfx,
    '-af','volume=1.45,alimiter=limit=0.91:level=0:latency=1,afade=t=out:st='+(i/25-.4)+':d=0.4',
    '-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart',movie);
  const metadata={sha256,lang,sky,fps:25,viewport,browser:parts[0].browser,segments,bankInfo,
    recording:'Edited game capture. Real local saves reloaded after each flight. Virtual display intervals 40 ms recorded and 80 ms omitted.',
    eventFields:['seconds','stage','streak','type','count?','x?'],events,log,frames:i,total,errors:[],
    ledger:JSON.parse(parts.at(-1).restore.record).e.log,videoSha256:hash(fs.readFileSync(movie))};
  atomic(manifest,metadata);
  console.log('Capture complete',total,i,events.length)
})().catch(err=>{console.error(err);process.exitCode=1});
