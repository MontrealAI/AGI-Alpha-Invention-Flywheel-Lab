'use strict';
// CHROMIUM=/path/to/chromium node tests/continuation.cjs [path/to/game.html] > continuation.json
// Use a shell-quoted HTML file argument. Never splice paths into JavaScript.
// A malformed script or missing startup state is a failed test, not a recovery.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
assert(fs.statSync(file).isFile() && /\.html?$/i.test(file),'Expected a local HTML game file');
const url=pathToFileURL(file), key='infinite-evolution-stellar';
const report={artifact:path.basename(file),sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  test:'Cancel every subsequent page animation callback at payment and throw on modal open. Use real inputs. Restore by ordinary reload.',
  profiles:[]};

// No application data, timers or DOM changes. Inspect the end of the actual
// callback which saved the receipt, including callbacks prequeued by frame().
function interruptAtPayment(key){
  const request=window.requestAnimationFrame.bind(window);
  const cancel=window.cancelAnimationFrame.bind(window);
  const open=HTMLDialogElement.prototype.showModal;
  const queued=new Set();
  const trace=window.continuationProbe={atPayment:null,cancelled:0,modalAttempts:0};
  const paid=()=>{
    const save=JSON.parse(localStorage.getItem(key));
    return save?.e?.pending && save.f?.phase===5;
  };
  function interrupt(){
    if(trace.atPayment)return true;
    if(!paid())return false;
    for(const id of queued){cancel(id);trace.cancelled++}
    queued.clear();
    const buttons=[...document.querySelectorAll('#fork:not([hidden]) button[data-pick]')];
    trace.atPayment={
      goal:document.querySelector('#goal')?.textContent,modal:!!document.querySelector('dialog[open]'),
      buttons:buttons.map(b=>{
        const r=b.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);
        const hit=b.contains(document.elementFromPoint(x,y));
        return {key:b.dataset.pick,x,y,usable:hit&&!b.disabled&&r.width>0&&r.height>0&&getComputedStyle(b).opacity!=='0'};
      })
    };
    return true;
  }
  window.requestAnimationFrame=fn=>{
    if(trace.atPayment){trace.cancelled++;return 0}
    const id=request(t=>{
      queued.delete(id);
      if(interrupt())return;
      try{fn.call(window,t)}finally{interrupt()}
    });
    queued.add(id);
    return id;
  };
  window.cancelAnimationFrame=id=>{queued.delete(id);cancel(id)};
  HTMLDialogElement.prototype.showModal=function(...args){
    if(trace.atPayment||paid()){
      trace.modalAttempts++;
      throw new Error('Injected test failure: no modal after payment');
    }
    return open.apply(this,args);
  };
}

async function profile(browser,touch,out){
  const viewport=touch?{width:390,height:844}:{width:1934,height:1170};
  const locale=touch?'fr-CA':'en-CA';
  Object.assign(out,{viewport,locale,touch,errors:[],requests:[],flights:[],pass:false});
  const c=await browser.newContext({viewport,locale,hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1,
    offline:true,serviceWorkers:'block',reducedMotion:touch?'reduce':'no-preference'});
  try{
    const p=await c.newPage();
    p.setDefaultTimeout(7500);
    p.on('pageerror',e=>out.errors.push(e.name+' '+e.message));
    p.on('request',r=>{if(!['blob:','data:','about:'].includes(new URL(r.url()).protocol)&&r.url()!==url.href)out.requests.push(r.url().slice(0,120))});
    await p.addInitScript(interruptAtPayment,key);
    const state=()=>p.evaluate(k=>{
      const {e,f}=JSON.parse(localStorage.getItem(k));
      return {e,phase:f.phase,gen:document.querySelector('#gen').textContent,
        trace:window.continuationProbe,hidden:document.querySelector('#fork')?.hidden,
        active:document.querySelectorAll('.target[data-active="true"]').length};
    },key);
    const ready=async()=>{
      await p.locator('html.arcade #flight[data-renderer]').waitFor();
      await p.locator('.target[data-active="true"]').first().waitFor();
      await p.locator('#flight').focus();
      assert.deepEqual(out.errors,[],'Page script failed to initialize');
      assert.equal(await p.locator('html').getAttribute('lang'),touch?'fr-CA':'en');
    };
    await p.goto(url.href);
    await ready();
    out.renderer=await p.locator('#flight').getAttribute('data-renderer');
    let prior=await state();
    assert.equal(prior.e.log.length,0);
    assert.equal(prior.e.score,'0');
    for(let round=1;round<=2;round++){
      const row={round,gen:prior.gen,pulses:0};
      out.flights.push(row);
      const start=Date.now();
      let nextPulse=0,paid;
      for(;;){
        const s=await state();
        if(s.e.pending && s.phase===5){paid=s;break}
        assert.equal(s.e.log.length,round-1,'An order changed before a manual choice');
        assert(Date.now()-start<40000,'No first payment within 40 seconds');
        assert.deepEqual(out.errors,[]);
        if(Date.now()>=nextPulse){
          await p.keyboard.press('Enter');
          nextPulse=Date.now()+(s.phase===3?1800:200);
          row.pulses++;
        }
        await p.waitForTimeout(40);
      }
      const receipt=paid.e.last, first=paid.trace.atPayment;
      Object.assign(row,{receipt:receipt.id,net:receipt.net,score:paid.e.score,trace:paid.trace});
      assert(first,'No callback observed a pending receipt');
      assert(!first.modal && !paid.hidden,'Upgrade controls hidden or behind a modal');
      assert.equal(first.buttons.length,3,'Three buttons required by the end of the payment callback');
      assert(first.buttons.every(b=>b.usable),'Upgrade control cannot receive input at payment');
      assert(paid.trace.cancelled>0,'No queued animation callback was interrupted');
      assert.equal(paid.trace.modalAttempts,0);
      assert.equal(paid.e.log.length,round);
      assert.equal(receipt.round,round);
      assert.notEqual(receipt.id,prior.e.last?.id);
      assert.equal(BigInt(receipt.net),BigInt(receipt.revenue)-BigInt(receipt.cost));
      assert(BigInt(receipt.net)>0n);
      assert.equal(BigInt(paid.e.score),BigInt(prior.e.score)+BigInt(receipt.net));
      // A locator click waits for stability frames. Real coordinate input and
      // number keys must work with every subsequent page frame suppressed.
      const choice=first.buttons[round-1];
      if(round===2){row.input='key 2';await p.keyboard.press('2')}
      else if(touch){row.input='tap';await p.touchscreen.tap(choice.x,choice.y)}
      else {row.input='mouse';await p.mouse.click(choice.x,choice.y)}
      const next=await state();
      assert.equal(next.e.pending,false);
      assert.equal(next.phase,0);
      assert(next.hidden && next.active>0);
      assert.notEqual(next.gen,prior.gen);
      assert.equal(next.e.log.length,round);
      assert.deepEqual(next.e.last,receipt);
      assert.equal(next.e.score,paid.e.score);
      assert.equal(next.e.log.at(-1)[2],choice.key);
      assert.equal(next.e.levels[choice.key],paid.e.levels[choice.key]+1);
      const spent=BigInt(next.e.capital)-BigInt(paid.e.capital);
      assert(spent>0n && spent===BigInt(paid.e.cash)-BigInt(next.e.cash));
      assert.equal(BigInt(next.e.score),BigInt(next.e.cash)+BigInt(next.e.capital));
      assert.equal(next.trace.modalAttempts,0);
      Object.assign(row,{picked:choice.key,spent:String(spent),cash:next.e.cash,capital:next.e.capital});
      // Restore normal frame service in a new document and inspect the exact
      // post-choice receipt before flying again. The fault rearms on each load.
      await p.reload();
      await ready();
      prior=await state();
      assert.deepEqual(prior.e,next.e,'Reload changed the settled or invested balance');
      assert.equal(prior.gen,next.gen);
      assert.equal(prior.phase,0);
      row.reloaded=prior.gen;
    }
    assert.deepEqual(out.requests,[]);
    assert.deepEqual(out.errors,[]);
    out.pass=true;
  }finally{await c.close()}
}
(async()=>{
  const executablePath=process.env.CHROMIUM||(fs.existsSync('/usr/lib/chromium/chromium')?'/usr/bin/chromium':undefined);
  const browser=await chromium.launch({headless:true,executablePath,args:['--disable-webgl','--disable-gpu']});
  report.chromium=browser.version();
  try{
    for(const touch of [false,true]){
      const out={};
      report.profiles.push(out);
      try{await profile(browser,touch,out)}
      catch(e){out.failure=e.stack;process.exitCode=1}
    }
  }finally{await browser.close()}
})().catch(e=>{report.failure=e.stack;process.exitCode=1}).finally(()=>console.log(JSON.stringify(report,null,2)));
