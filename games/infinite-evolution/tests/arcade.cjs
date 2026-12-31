'use strict';
// Node + Playwright. Run node tests/arcade.cjs [path/to/index.html] > arcade-results.json
// Optional CHROMIUM=/path, SHOTS=/dir, PROFILES=desktop,phone, WEBGL=1, ROUNDS=5.
// Only user input drives the game. Read the visible UI and the persisted ledger for assertions.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = (()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const file = path.resolve(process.argv[2] || path.join(__dirname,'..','index.html'));
const url = pathToFileURL(file);
const env = process.env;
const executablePath = env.CHROMIUM || (fs.existsSync('/usr/lib/chromium/chromium')?'/usr/bin/chromium':undefined);
const profiles = {
  desktop:{width:1366,height:768,lang:'en',touch:false,reduce:false,rounds:4},
  phone:{width:390,height:844,lang:'fr-CA',touch:true,reduce:true,rounds:2}
};
if(env.ENGINE==='firefox'||env.ENGINE==='webkit')Object.assign(profiles.desktop,{width:1024,height:720});
const selected = env.PROFILES?.split(',') || Object.keys(profiles);
assert(selected.every(k=>Object.hasOwn(profiles,k)), 'Unknown profile');
if(env.ROUNDS)assert(Number.isSafeInteger(+env.ROUNDS) && +env.ROUNDS>0);
if(env.SHOTS)fs.mkdirSync(env.SHOTS,{recursive:true});
const report = {
  artifact:path.basename(file),
  sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
  profiles:{}
};
const args = env.BRAVE ? [] : env.WEBGL==='1' ?
  ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',
   '--disable-gpu-compositing','--disable-accelerated-2d-canvas'] :
  ['--disable-webgl','--disable-gpu'];
const saveKey=env.NOVA?'infinite-evolution-v1':'infinite-evolution-stellar';
const picks='#fork:not([hidden]) button[data-pick]';
const seeds='.target[data-active="true"][data-id^="idea"]';
const money = s => {
  assert.equal(BigInt(s.score),BigInt(s.cash)+BigInt(s.capital),'Net wealth differs from cash plus capital');
  assert.equal(BigInt(s.score),BigInt(s.revenue)-BigInt(s.cost),'Net wealth differs from delivered profit');
};
async function run(name,out){
  const {width,height,lang,touch,reduce}=out;
  const engine=env.ENGINE||'chromium';
  assert(['chromium','firefox','webkit'].includes(engine));
  const type=engine==='chromium'?chromium:require('playwright')[engine];
  const browser=await type.launch(engine==='chromium'?{headless:true,executablePath,args}:
    {executablePath:type.executablePath(),headless:true,...(engine==='firefox'?{firefoxUserPrefs:{'dom.ipc.processCount':1,'dom.ipc.processPrelaunch.enabled':false}}:{})});
  report[engine]=browser.version();
  if(env.BRAVE)report.product=require('node:child_process').execFileSync(executablePath,['--version'],{encoding:'utf8'}).trim();
  try {
    const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch&&engine!=='firefox',
      deviceScaleFactor:engine==='chromium'&&touch?2:1,offline:engine!=='webkit',serviceWorkers:'block',locale:touch?'fr-CA':'en-CA',
      reducedMotion:reduce?'reduce':'no-preference'});
    await context.route(/^https?:/i,r=>r.abort());
    const p=await context.newPage();
    p.setDefaultTimeout(16000);
    p.on('pageerror',e=>out.errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error')out.errors.push(m.text().slice(0,300))});
    p.on('request',r=>{
      const u=new URL(r.url());
      if(!['blob:','data:','about:'].includes(u.protocol) &&
         !(u.protocol==='file:' && r.isNavigationRequest() && u.pathname===url.pathname))
        out.requests.push(u.protocol+u.pathname.slice(-80));
    });
    const L=q=>p.locator(q), press=async target=>touch?target.tap():target.click();
    const shot=async label=>{
      if(!env.SHOTS)return;
      const image='arcade-'+name+'-'+label+'.png';
      await p.screenshot({path:path.join(env.SHOTS,image)});
      out.images.push(image);
    };
    const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
    const ready=async()=>{
      await L('html.arcade #flight[data-renderer]').waitFor();
      await p.waitForFunction(()=>document.getElementById('goal').textContent.trim().length);
      await p.evaluate(()=>document.fonts.ready.then(()=>null));
      assert.equal(await L('html').getAttribute('lang'),lang);
      assert.equal((await read()).low,reduce);
      out.renderer=await L('#flight').getAttribute('data-renderer');
      if(env.WEBGL==='1')assert.equal(out.renderer,'p5+three');
    };
    // A hidden dialog or an offscreen / covered choice must not count as a recovery.
    const status=()=>p.evaluate(({key,picks})=>{
      const {e,f}=JSON.parse(localStorage.getItem(key));
      const buttons=[...document.querySelectorAll(picks)];
      const reachable=buttons.filter(b=>{
        const r=b.getBoundingClientRect();
        const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
        return !b.disabled && b.contains(top) && getComputedStyle(b).opacity!=='0' &&
          r.left>=-1 && r.top>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1;
      });
      return {phase:f.phase,pending:e.pending,orders:e.log.length,stars:f.weave?.power,crown:f.weave?.crown,
        goal:document.getElementById('goal').textContent.trim(),
        modal:!!document.querySelector('dialog[open]'),buttons:buttons.length,reachable:reachable.length,
        focus:document.activeElement.id};
    },{key:saveKey,picks});
    async function fly(row,restored=false){
      const start=Date.now();
      let pendingAt=restored?start:0, nextPulse=start;
      if(!restored)await L('#flight').focus();
      for(;;){
        const s=await status(), now=Date.now();
        if(row.goals.at(-1)!==s.goal)row.goals.push(s.goal);
        const detail=JSON.stringify(s);
        assert(!s.modal,'Unexpected modal during flight '+detail);
        if(s.pending && s.phase===5){
          pendingAt ||=now;
          assert(now-pendingAt<5000,'Delivered without accessible upgrades for 5 seconds '+detail);
          if(s.buttons===3 && s.reachable===3){
            // Observed wait since the first poll seeing a pending sale. A zero
            // means that sale and controls were already present in the same poll.
            row[restored?'restoredWaitMs':'pendingWaitMs']=now-pendingAt;
            if(!restored)row.flightMs=now-start;
            return;
          }
          // Never send another action while waiting for the receipt UI.
          await p.waitForTimeout(40);
          continue;
        }
        assert(!pendingAt,'Pending receipt vanished without a pick '+detail);
        assert(now-start<40000,'Flight did not finish within 40 seconds '+detail);
        assert(s.orders<row.wave || (s.pending && s.phase===4),'Unexpected automatic investment '+detail);
        if(now>=nextPulse){
          if(s.focus!=='flight')await L('#flight').focus();
          await p.keyboard.press('Enter');
          nextPulse=now+200;
          row.pulses++;
        }
        await p.waitForTimeout(45);
      }
    }
    try {
      await p.goto(url.href);
      if(env.BRAVE)out.brave=await p.evaluate(async()=>({identified:!!(await navigator.brave?.isBrave?.()),ua:navigator.userAgent}));
      await ready();
      assert((await L('#fiction').innerText()).match(/cash value|monétaire/i));
      await press(L('#pause'));await press(L('#sheet [data-act=notice]'));
      assert.match(await L('#sheet').innerText(),/no offer|aucune offre|ne constitue ni/i);
      await press(L('#sheet button.close'));out.controls.push('game notice');
      const initial=await read();
      assert.equal(initial.e.log.length,0);
      assert.equal(initial.e.score,'0');
      out.seed=initial.e.seed;
      await press(L('#lang'));
      assert.equal(await L('html').getAttribute('lang'),touch?'en':'fr-CA');
      await press(L('#lang'));
      assert.equal(await L('html').getAttribute('lang'),lang);
      await press(L('#pause'));
      await press(L('#sheet[open] [data-act=resume]'));
      await L('#sheet[open]').waitFor({state:'hidden'});
      out.controls.push('language','pause/resume');
      const ids=new Set();
      for(let wave=1;wave<=out.rounds;wave++){
        await L(seeds).first().waitFor();
        const gen=await L('#gen').textContent(), {e:before,f:flight}=await read();
        const row={wave,gen,pulses:0,goals:[]};
        out.flights.push(row);
        assert.equal(before.pending,false);
        assert.equal(before.log.length,wave-1);
        assert.equal(flight.weave.power,0);
        if(wave%4===0){
          assert(flight.weave.crown>0 && flight.weave.pack.some(f=>f.kind==='titan'));
          row.crownStart=flight.weave.crown;
          await shot('boss-'+wave);
        }
        if(wave===1){
          await L('#flight').focus();
          const x=await L('#hero').evaluate(el=>{const r=el.getBoundingClientRect();return r.x+r.width/2});
          const key=x>width/2?'ArrowLeft':'ArrowRight';
          await p.keyboard.down(key);
          try{
            await p.waitForFunction(x=>{
              const r=document.getElementById('hero').getBoundingClientRect();
              return Math.abs(r.x+r.width/2-x)>4;
            },x);
          }finally{await p.keyboard.up(key)}
          await press(L(seeds).first());
          await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).f.done.length>0,saveKey);
          out.controls.push(key,touch?'tap seed':'click seed');
          await shot('live');
        }
        if(wave===3){
          await press(L('#split'));
          assert.equal(await L('#split').getAttribute('aria-pressed'),'true');
          await L('#flight').focus();
          await p.keyboard.press('Enter');
          await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).f.garden.spent===1,saveKey);
          out.controls.push('split + Enter');
        }
        await fly(row);
        const {e:paid,f:delivery}=await read();
        const {power,crown,loops}=delivery.weave;
        assert(power>0 && crown===0,'Delivery bypassed star or boss objectives');
        assert.equal(delivery.done.length,3);
        Object.assign(row,{power,crown,loops,hits:delivery.hits,parries:delivery.parries});
        const r=paid.last;
        assert.equal(paid.log.length,wave);
        assert.equal(r.round,wave);
        assert(!ids.has(r.id),'Repeated receipt ID');
        ids.add(r.id);
        assert(BigInt(r.net)>0n && BigInt(r.units)>0n,'No productive delivery');
        assert(BigInt(r.marketSpend)<=BigInt(r.budget),'Buyer overspent');
        assert.equal(BigInt(r.net),BigInt(r.revenue)-BigInt(r.cost));
        assert.equal(BigInt(paid.score)-BigInt(before.score),BigInt(r.net));
        assert.equal(BigInt(paid.cash)-BigInt(before.cash),BigInt(r.net));
        assert.equal(paid.capital,before.capital);
        money(paid);
        const options=()=>L(picks).evaluateAll(els=>els.map(b=>b.dataset.pick));
        const menu=await options();
        assert.equal(new Set(menu).size,3);
        Object.assign(row,{receipt:r.id,units:r.units,revenue:r.revenue,cost:r.cost,net:r.net,score:paid.score,
          displayed:await L('#score').textContent(),menu});
        assert.match(await L('#fork').innerText(),/cash value|monétaire/i);
        if(wave<6||wave%8===0)await shot('fork-'+wave);
        if(wave===1){
          await p.reload();
          await ready();
          await fly(row,true);
          assert.deepEqual((await read()).e,paid,'Reload changed settled economics');
          assert.deepEqual(await options(),menu,'Reload changed choices');
          await shot('restored');
        }
        const index=wave===1?1:(wave-2)%3;
        if(wave===1){
          await press(L(picks).nth(index));
          row.input=touch?'tap':'click';
        }else{
          await L('#flight').focus();
          row.input=String(index+1);
          await p.keyboard.press(row.input);
        }
        await L('#fork').waitFor({state:'hidden'});
        await L(seeds).first().waitFor();
        const {e:next,f}=await read();
        assert.equal(next.pending,false);
        assert.equal(f.phase,0);
        assert.notEqual(await L('#gen').textContent(),gen);
        assert.equal(next.log.length,wave);
        assert.deepEqual(next.last,r);
        assert.equal(next.score,paid.score);
        const picked=next.log.at(-1)[2];
        if(!/^\d+$/.test(menu[index]))assert.equal(picked,menu[index]);
        assert.equal(next.levels[picked],paid.levels[picked]+1);
        const invested=BigInt(next.capital)-BigInt(paid.capital);
        assert(invested>0n && invested===BigInt(paid.cash)-BigInt(next.cash),'Capital not funded by cash');
        money(next);
        Object.assign(row,{picked,invested:String(invested),capital:next.capital,cash:next.cash});
      }
      await shot('next');
      assert.deepEqual(out.requests,[]);
      assert.deepEqual(out.errors,[]);
      out.pass=true;
    }catch(err){
      out.last=await status().catch(()=>null);
      await shot('failure').catch(()=>{});
      throw err;
    }
  }finally{await browser.close()}
}
(async()=>{
  for(const name of selected){
    const out=report.profiles[name]={...profiles[name],rounds:Number(env.ROUNDS||profiles[name].rounds),
      pass:false,errors:[],requests:[],controls:[],flights:[],images:[]};
    try{await run(name,out)}
    catch(e){out.failure=e.stack;process.exitCode=1}
  }
  console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});
