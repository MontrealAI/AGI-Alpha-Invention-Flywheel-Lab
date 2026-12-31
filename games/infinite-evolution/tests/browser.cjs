'use strict';
// Run with Node, Playwright (or playwright-core) and Chromium.
// node tests/browser.cjs [path/to/index.html] > browser-results.json
// Optional ROUNDS=22, PROFILES=desktop,phone,webglOff,bare, SHOTS=/path, CHROMIUM=/path.
// File-only, isolated contexts. No remote URL and no application automation hooks.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = (()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const E = require('../src/economy.js');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const executablePath = process.env.CHROMIUM || (fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
const rounds = Number(process.env.ROUNDS || 3);
const profiles = {
  desktop: {width:1366,height:768,lang:'en',render:'p5+three',rounds},
  phone:   {width:360,height:780,lang:'fr',render:'p5+three',touch:true,reduce:true,rounds:3},
  journey: {width:1180,height:720,lang:'en',render:'p5',rounds},
  webglOff:{width:1024,height:700,lang:'fr',render:'p5',rounds:1},
  bare:    {width:320,height:568,lang:'en',render:'canvas',touch:true,rounds:1}
};
const choices = process.env.PROFILES?.split(',') || Object.keys(profiles);
assert(Number.isSafeInteger(rounds) && rounds>0);
assert(choices.every(k=>Object.hasOwn(profiles,k)), 'Unknown profile');
assert(fs.statSync(file).isFile());
const all = {artifact:path.basename(file),sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),profiles:{}};
if(process.env.SHOTS) fs.mkdirSync(process.env.SHOTS,{recursive:true});
const norm = s=>s.replace(/\s+/g,' ').trim();
async function run(name,opts,out){
  const {width,height,lang,touch=false,reduce=false,render} = opts;
  const args = render==='p5+three' ?
    ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-gpu-compositing','--disable-accelerated-2d-canvas'] :
    ['--disable-webgl','--disable-gpu'];
  const browser = await chromium.launch({executablePath,headless:true,args});
  all.chromium = browser.version();
  const context = await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,
    locale:lang==='fr'?'fr-CA':'en-CA',reducedMotion:reduce?'reduce':'no-preference',
    serviceWorkers:'block',offline:true,deviceScaleFactor:touch?2:1});
  const p=await context.newPage();
  p.setDefaultTimeout(22000);
  const L=s=>p.locator(s), read=async s=>norm(await L(s).innerText());
  const open='#sheet[open]', buy=open+' [data-buy]', active='.target[data-active="true"]';
  const shot=async tag=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'-'+tag+'.png')})};
  Object.assign(out,{width,height,touch,reduce,lang,requests:[],errors:[],steps:[],receipts:[],renderer:null});
  p.on('pageerror',e=>out.errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')out.errors.push(m.text().slice(0,300))});
  p.on('request',r=>{
    const url=new URL(r.url());
    if(!['blob:','data:','about:'].includes(url.protocol) &&
       !(url.protocol==='file:' && r.isNavigationRequest() && url.pathname===pathToFileURL(file).pathname))
      out.requests.push(url.protocol+url.pathname.slice(-80));
  });
  if(render==='canvas'){
    // Simulate the optional p5 UMD export being unavailable. WebGL is disabled at launch.
    await p.addInitScript(()=>Object.defineProperty(window,'p5',{configurable:true,get:()=>undefined,set:()=>{}}));
  }
  const press=async x=>{
    const l=typeof x==='string'?L(x):x;
    await l.waitFor({state:'visible'});
    if(touch)await l.tap(); else await l.click();
  };
  const ready=async ()=>{
    await L('#flight[data-renderer]').waitFor({state:'visible'});
    await p.waitForFunction(()=>document.querySelector('#goal')?.textContent.trim().length);
    await p.evaluate(()=>document.fonts.ready.then(()=>null));
  };
  const closed=()=>L(open).waitFor({state:'hidden'});
  const resume=async()=>{
    if(await L(open+' [data-act=resume]').isVisible())await press(open+' [data-act=resume]');
    else await p.keyboard.press('Escape');
    await closed();
  };
  const code=lang==='fr'?'fr-CA':'en';
  const langIs=async code=>p.waitForFunction(k=>document.documentElement.lang===k,code);
  async function graphics(){
    out.graphics=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
      const plane=document.querySelector('#flight');
      const stage=document.querySelector('#gl canvas');
      const gl=stage?.getContext('webgl2')||stage?.getContext('webgl');
      const ctx=plane.getContext('2d');
      let ink=0;
      if(ctx){
        const data=ctx.getImageData(0,0,plane.width,plane.height).data;
        for(let i=3;i<data.length;i+=4*13)if(data[i])ink++;
      }
      const rgba=new Uint8Array(4);if(gl)gl.readPixels(48,48,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
      resolve({atlasAlpha:rgba[3],p5:window.p5?.VERSION||null,three:window.THREE?.REVISION||null,
        webgl:gl&&!gl.isContextLost()?gl.getParameter(gl.VERSION):null,
        flight:[plane.width,plane.height],nontransparentSamples:ink,
        hero:document.querySelector('#hero').naturalWidth});
    })));
    assert(out.graphics.hero>0,'Hero artwork did not decode');
    assert(out.graphics.nontransparentSamples>0,'Empty foreground canvas');
    if(render==='p5+three'){
      assert(out.graphics.webgl,'3D layer has no active WebGL context');
      assert.equal(out.graphics.three,'159');assert(out.graphics.atlasAlpha>0,'No rendered 3D crystal');
    }
    if(render!=='canvas')assert.equal(out.graphics.p5,'1.11.3');
  }
  async function layout(label) {
    const problem=await p.evaluate(()=>{
      const bad=[];
      const root=document.documentElement;
      if(root.scrollWidth>innerWidth+2)bad.push(['page width',root.scrollWidth,innerWidth]);
      const dialog=document.querySelector('#sheet[open]');
      const nodes=dialog ? [dialog] :
        [...document.querySelectorAll('#flight,#goal,#lang,#pause,#guide,#sound,#book,#dash,#score,#gen,.target[data-active=true]')];
      for(const el of nodes){
        const r=el.getBoundingClientRect();
        if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')continue;
        const key=el.id||el.dataset.id;
        if(r.left < -2||r.top < -2||r.right>innerWidth+2||r.bottom>innerHeight+2)
          bad.push(['bounds',key, ...[r.x,r.y,r.width,r.height].map(Math.round)]);
        if((el===dialog || ['goal','gen','score'].includes(key)) && el.scrollWidth>el.clientWidth+2 && el.clientWidth)
          bad.push(['text width',key,el.scrollWidth,el.clientWidth]);
        if(el.matches('button')&&!(el.getAttribute('aria-label')||el.innerText.trim()||el.title||el.getAttribute('aria-labelledby')))
          bad.push(['no accessible name',key]);
      }
      return bad;
    });
    assert.deepEqual(problem,[],label+' '+JSON.stringify(problem));
    out.steps.push('layout '+label);
  }
  async function save() {
    // Read the player's persistent record, never live simulation variables.
    const found=await p.evaluate(()=>{
      function find(o){
        if(o&&typeof o==='object'){
          if(Array.isArray(o.log)&&o.levels&&'sov' in o&&'score' in o)return o;
          if(!Array.isArray(o))for(const v of Object.values(o)){const r=find(v);if(r)return r}
        }
      }
      for(const k of Object.keys(localStorage)){
        try{const state=find(JSON.parse(localStorage.getItem(k)));if(state)return {key:k,state}}catch{}
      }
    });
    assert(found,'No saved ledger');
    assert(E.valid(found.state),'Persisted ledger fails independent deterministic replay');
    return found;
  }
  async function moveKey(key,axis,sign){
    const start=await L('#hero').boundingBox();assert(start);
    await p.keyboard.down(key);
    try{
      await p.waitForFunction(({key,start,sign})=>
        (document.querySelector('#hero').getBoundingClientRect()[key]-start)*sign>4,
        {key:axis,start:start[axis],sign},{timeout:4000});
    }finally{await p.keyboard.up(key)}
    out.steps.push(key);
  }
  async function swipe(){
    const start=await L('#hero').boundingBox();assert(start);
    const pts=await p.evaluate(()=>{
      const hero=document.querySelector('#hero').getBoundingClientRect();
      const goal=document.querySelector('.target[data-id=idea0]').getBoundingClientRect();
      const x=hero.x+hero.width/2,y=hero.y+hero.height/2;
      if(document.elementFromPoint(x,y)?.closest('button,dialog,a'))return;
      return {x,y,dx:goal.x+goal.width/2-x,dy:goal.y+goal.height/2-y};
    });
    assert(pts,'No free swipe point');
    const session=await context.newCDPSession(p);
    const dispatch=(type,k)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:
      type==='touchEnd'?[]:[{x:pts.x+pts.dx*k,y:pts.y+pts.dy*k,id:12}]});
    await dispatch('touchStart',0);
    try{
      for(let k=1;k<=4;k++)await dispatch('touchMove',k/4);
    }finally{await dispatch('touchEnd',1);await session.detach()}
    await p.waitForFunction(y=>Math.abs(document.querySelector('#hero').getBoundingClientRect().y-y)>12,start.y,{timeout:4000});
    await L(active+'[data-id=idea0]').waitFor({state:'detached'});
    out.steps.push('touch swipe');
  }
  async function cycle(i){
    const steps=[];
    let lost;
    if(i===3||i===12){
      const before=await save();
      if(i===3&&!touch){await L('#flight').focus();await p.keyboard.press('f')}else await press('#split');
      await L('#split[aria-pressed=true]').waitFor();await press(active+'[data-id=idea4]');
      await L(active+'[data-id=idea4]').waitFor({state:'detached'});
      assert.deepEqual((await save()).state,before.state,'Split paid before a sale');
      out.steps.push('split an autonomous field '+i);
    }
    for(let n=0;n<32;n++){
      if(await L(buy).count())break;
      await p.waitForFunction(({active,buy})=>document.querySelector(active)||document.querySelector(buy),{active,buy});
      if(await L(buy).count())break;
      // A bloom may finish between reading a label and looking up its position.
      // Take a single snapshot, then send real input to that screen coordinate.
      const points=await L(active).evaluateAll(els=>els.map(e=>{
        const r=e.getBoundingClientRect();
        return {id:e.dataset.id,x:r.x+r.width/2,y:r.y+r.height/2}
      }));
      const ids=points.map(x=>x.id);
      if(!ids.length)continue;
      const crystal=['research','security','coop'][(i-2)%3];
      const id=(i>1&&ids.includes(crystal)?crystal:null) || ids.find(x=>x.startsWith('idea')) ||
        ['lab','proof','archive','gate'].find(x=>ids.includes(x));
      assert(id,'Unknown objective '+ids.join(','));
      if(id==='archive')lost=(await save()).state;
      steps.push(id);
      const {x,y}=points.find(p=>p.id===id);
      if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
      try{
        await p.waitForFunction(({active,id,buy,x,y})=>{
          const el=Array.from(document.querySelectorAll(active)).find(e=>e.dataset.id===id);
          if(!el||document.querySelector(buy))return true;
          // In a relay outage the next witness has the same label but a different location.
          const r=el.getBoundingClientRect();
          return id==='proof'&&Math.hypot(r.x+r.width/2-x,r.y+r.height/2-y)>8;
        },{active,id,buy,x,y},{timeout:5200});
      }catch(e){
        // A moving hazard can interrupt a trip. Re-aim once at its current position.
        if(steps.at(-2)===id)throw e;
        out.steps.push('re-aim '+id);
      }
    }
    await L(buy).first().waitFor();
    assert.equal(await L(buy).count(),3);
    const {state:s}=await save();
    assert(s.pending);assert.equal(s.log.length,i);
    out.seed??=s.seed;assert.equal(s.seed,out.seed);
    if(lost){
      assert.deepEqual(s,lost,'Recovering an existing receipt changed the ledger');
      out.steps.push('single settlement after archive '+i);
    }
    const r=s.last;
    if(i===8){
      const text=(await read('#eight')).replace(/[^0-9]/g,'');
      assert(text.includes(s.score),'Eight-flight mark does not match the ledger');
      out.eight=s.score;
      await shot('eight');
    }
    if(i>1){assert.equal(r.field.reduce((v,b)=>v+b,0),3);assert.deepEqual(r.field,s.log.at(-1)[3])}
    assert.equal(BigInt(r.revenue)-BigInt(r.cost),BigInt(r.net));
    assert.equal(BigInt(s.capital)+BigInt(s.cash),BigInt(s.score));
    assert(BigInt(r.net)>0n);
    const score=await read('#score');
    assert(score.includes(norm(E.money(s.score,lang==='fr'))),'Displayed score '+score+' differs from saved net '+s.score);
    out.receipts.push({i,steps,score,stage:r.stage,scenario:r.scenario,bonus:s.log.at(-1)[0],hits:s.log.at(-1)[1],net:r.net,field:r.field});
    if(i===1){
      await layout('pending');
      await shot('pending');
      await p.reload();
      await L(buy).first().waitFor();
      assert.deepEqual((await save()).state,s,'Uninvested payment changed on reload');
      out.steps.push('restored pending payment');
    }
    if(i===5){
      const before=JSON.stringify(s);
      await press(open+' [data-act=delegate]');
      assert.equal(JSON.stringify((await save()).state),before);
      out.steps.push('delegate a leaf without changing money');
    }
    const option=L(buy).nth((i-1)%3);
    const selected=await option.getAttribute('data-buy');
    await press(option);
    await closed();
    await L(active).first().waitFor();
    const after=(await save()).state;
    out.receipts.at(-1).upgrade=after.log.at(-1)[2];
    out.receipts.at(-1).orbit=after.orbit;
    assert(!after.pending);assert.equal(after.log.length,i);
    assert(BigInt(after.capital)>BigInt(s.capital));
    assert.equal(after.score,s.score);
    assert(BigInt(E.market(after).units)>=BigInt(E.market(s).units));
    assert.equal(after.levels[selected],s.levels[selected]+1);
    if(E.options(s).some(o=>o.key===selected))assert.equal(after.log.at(-1)[2],selected);
    if(i===1){
      await p.reload();await ready();
      if(await L(open).isVisible())await resume();
      await L(active).first().waitFor();
      assert.deepEqual((await save()).state,after,'Purchased upgrade changed on reload');
      out.steps.push('restored investment');
    }
    await layout('round '+i);if(process.env.PROGRESS)console.error(name,i,after.orbit?.sectors||0);
    if([1,7,13,19,opts.rounds].includes(i))await shot('round-'+i);
  }
  try{
    const url=pathToFileURL(file);
    url.searchParams.set('lang',lang);url.searchParams.set('mode','garden');
    await p.goto(url.href);
    await ready();await langIs(code);
    out.renderer=await L('#flight').getAttribute('data-renderer');
    assert.equal(out.renderer,render);
    assert.equal(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),reduce);
    out.loadMs=await p.evaluate(()=>Math.round(performance.now()));
    const initial=await read('#score'),gen=await read('#gen'),goal=await read('#goal');
    await p.waitForFunction(()=>document.querySelector('#hero')?.naturalWidth>0);
    await graphics();
    await layout('start');
    await shot('start');
    const pixels=()=>p.evaluate(()=>document.documentElement.classList.contains('retro'));
    assert(await pixels());await press('#art');assert(!(await pixels()));
    await shot('painted');await layout('painted');await press('#art');assert(await pixels());
    out.steps.push('pixel and painted toggle');
    assert.equal(await L(active+'[data-id^=idea]').count(),3);
    await press('#lang');await langIs(code==='en'?'fr-CA':'en');
    assert.notEqual(await read('#goal'),goal);
    await layout('language');
    await press('#lang');await langIs(code);
    out.steps.push('language round trip');
    await press('#pause');await L(open).waitFor();
    const motion=L(open+' [data-act=motion]');
    await press(motion);await press(motion);
    await resume();
    out.steps.push('pause, motion toggle twice, resume');
    await press('#sound');await press('#sound');
    out.steps.push('audio control twice');
    await press('#guide');await L(open).waitFor();await layout('guide');await resume();
    const sampling=p.evaluate(()=>new Promise(resolve=>{
      const frames=[];
      const tick=t=>{
        frames.push(t);
        if(frames.length<90 && t-frames[0]<1400)return requestAnimationFrame(tick);
        const ms=frames.slice(1).map((x,i)=>x-frames[i]).sort((a,b)=>a-b);
        resolve({intervals:ms.length,medianMs:+ms[Math.floor(ms.length*.5)].toFixed(2),
          p95Ms:+ms[Math.floor(ms.length*.95)].toFixed(2),meanHz:+(1000*ms.length/(t-frames[0])).toFixed(1)});
      };requestAnimationFrame(tick);
    }));
    if(touch)await swipe();
    else{
      for(const [key,axis,sign] of [['ArrowRight','x',1],['a','x',-1],['ArrowDown','y',1],['w','y',-1],
        ['d','x',1],['ArrowLeft','x',-1],['s','y',1],['ArrowUp','y',-1]])await moveKey(key,axis,sign);
    }
    out.animationFrame=await sampling;
    await press('#dash');out.steps.push('dash control');
    if(!touch){
      await L('#flight').focus();
      await p.keyboard.press('Space');
      const before=await L(active).evaluateAll(nodes=>nodes.map(n=>n.dataset.id).sort().join(','));
      await p.keyboard.press('Enter');
      await p.waitForFunction(({before,active})=>Array.from(document.querySelectorAll(active),n=>n.dataset.id)
        .sort().join(',')!==before,{before,active});
      out.steps.push('Space and Enter to objective');
    }
    for(let i=1;i<=opts.rounds;i++)await cycle(i);
    assert.notEqual(await read('#gen'),gen);
    assert.notEqual(await read('#score'),initial);
    await press('#book');await L(open).waitFor();await layout('book');
    const last=(await save()).state.last;
    const record=L(open+' details').filter({hasText:last.id}).first();
    await press(record.locator('summary').first());
    assert((await record.innerText()).includes(last.id),'Last receipt inaccessible');
    await layout('expanded receipt');
    if(last.round>12){
      await press(open+' [data-act=older]');assert(!await record.count());
      await press(open+' [data-act=newer]');assert(await record.count());
      out.steps.push('older and newer receipts');
    }
    await shot('book');await resume();
    if(touch){
      await p.setViewportSize({width:height,height:width});
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
      await shot('landscape');await layout('landscape');
      await p.setViewportSize({width,height});
    }
    if(name==='desktop'){
      const {key,state}=await save();
      // Corrupt a persisted amount after the old page saves on pagehide, before the new one reads it.
      let changed=false;
      p.on('console',m=>{if(m.text()==='corrupt-save-injected')changed=true});
      await p.addInitScript(({key,score})=>{
        const old=localStorage.getItem(key);
        const needle='"score":"'+score+'"';
        if(!old?.includes(needle))return;
        localStorage.setItem(key,old.replace(needle,'"score":"9999999999999999999999999999"'));
        console.info('corrupt-save-injected');
      },{key,score:state.score});
      await p.reload();await ready();
      assert(changed,'Corrupt save was never injected');
      if(await L(open).isVisible())await resume();
      const shown=await read('#score');
      assert.equal(shown,initial,'Invalid save must return to zero earnings');
      assert.equal((await save()).state.log.length,0);
      out.steps.push('corrupt save rejected');
    }
    if(out.eight){
      const {key,state}=await save();
      await press('#pause');await press(open+' [data-act=restart]');await press(open+' [data-act=same]');
      await closed();await p.reload();await ready();
      const rec=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
      assert.deepEqual(rec.e,E.newGame(state.seed));
      assert.equal(rec.skyBest,out.eight);assert.equal(rec.eightBest,out.eight);assert.equal(rec.eight,'0');
      await press('#pause');assert((await read('#eight')).replace(/[^0-9]/g,'').includes(out.eight));await resume();
      out.steps.push('same sky · seed retained, zero capital, eight-flight record retained');
    }
    await press('#pause');await press(open+' [data-act=restart]');await press(open+' [data-act=confirm]');
    await closed();
    assert.equal(await read('#score'),initial);
    assert.equal(await read('#gen'),gen);
    await p.reload();await ready();
    assert.equal(await read('#score'),initial);
    assert.equal(await read('#gen'),gen);
    out.steps.push('restart and reload');
    if(out.eight){
      const {key}=await save();
      const rec=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
      assert.equal(rec.skyBest,'0');assert.equal(rec.eightBest,out.eight);
      out.steps.push('new sky · overall record retained, local target cleared');
    }
    assert.deepEqual(out.requests,[],'Unexpected subresource request');
    assert.deepEqual(out.errors,[],'Page or console error');
    out.pass=true;
  }catch(e){
    out.pass=false;out.failure=e.stack?.slice(0,900);
    out.context=await p.evaluate(()=>({
      goal:document.querySelector('#goal')?.textContent,
      sheet:document.querySelector('#sheet[open]')?.innerText.slice(0,400),
      targets:Array.from(document.querySelectorAll('.target[data-active=true]'),x=>x.dataset.id)
    })).catch(()=>null);
    await shot('failure').catch(()=>{});
    process.exitCode=1;
  }finally{await browser.close()}
}
(async()=>{
  for(const k of choices){
    const out=all.profiles[k]={};
    try{await run(k,profiles[k],out)}catch(e){out.pass=false;out.failure=e.stack?.slice(0,900);process.exitCode=1}
    console.error(k,out.pass?'PASS':out.failure);
  }
  console.log(JSON.stringify(all,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
