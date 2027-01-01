'use strict';
// node tests/ascension.cjs NOVA.html Living.html > ascension.json
// Supply the actual published NOVA bytes and the candidate. One loopback URL, no
// fixture saves, simulated clock or game-state writes. Only the controller is mocked.
const assert=require('node:assert/strict');
const fs=require('node:fs'), http=require('node:http'), crypto=require('node:crypto');
const {chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const original=process.env.STELLAR?'infinite-evolution-stellar':'infinite-evolution-v1',campaign='infinite-evolution-living';
const seed='.target[data-active="true"][data-id^="idea"]',cards='#fork:not([hidden]) button[data-pick]';
const report={passed:false,flights:[],pageErrors:[],external:[]};
async function run(){
  assert.equal(process.argv.length,4,'Expected NOVA.html and Stellar.html');
  const [nova,stellar]=process.argv.slice(2).map(f=>fs.readFileSync(f));
  report.originalSlot=original;report.sha256={original:sha(nova),candidate:sha(stellar)};
  assert.notEqual(report.sha256.original,report.sha256.candidate);
  let current=nova,browser;
  const route='/infinite-evolution/';
  const server=http.createServer((req,res)=>{
    if(req.url.split('?')[0]!==route)return res.writeHead(204).end();
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(current);
  });
  await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
  const origin='http://127.0.0.1:'+server.address().port,url=origin+route;
  try{
    browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,
      args:['--disable-gpu','--disable-webgl','--disable-background-networking']});
    report.browser='Chromium '+browser.version();
    async function open(phone){
      const c=await browser.newContext({serviceWorkers:'block',hasTouch:phone,isMobile:phone,
        viewport:phone?{width:390,height:844}:{width:960,height:620},locale:phone?'fr-CA':'en-CA',
        reducedMotion:'reduce',deviceScaleFactor:1});
      await c.route(/^https?:/i,r=>{
        const addr=new URL(r.request().url());
        if(addr.origin===origin)return r.continue();
        report.external.push(addr.origin);return r.abort();
      });
      const p=await c.newPage();
      p.on('pageerror',err=>report.pageErrors.push(err.message));
      p.setDefaultTimeout(8000);
      return p;
    }
    const p=await open(true),L=q=>p.locator(q);
    const ready=async (page,key)=>{
      await page.bringToFront();
      await page.waitForFunction(k=>!!localStorage.getItem(k)&&
        !!document.querySelector('html.arcade #flight[data-renderer]')&&document.querySelector('#goal')?.textContent.length>0,key);
    };
    const raw=key=>p.evaluate(k=>localStorage.getItem(k),key);
    const read=async(key=campaign)=>JSON.parse(await raw(key));
    const action=id=>L('#sheet[open] [data-act="'+id+'"]').first().tap();
    const pad=async (button=-1,axis=0)=>p.evaluate(async ([b,x])=>{
      const pad=window.mockStandardPad;
      pad.axes[0]=x;pad.buttons.forEach((key,i)=>key.pressed=i===b);
      // pollPad also calls getGamepads while unfocused, but discards that input.
      // Wait for two focused reads, including each neutral release between taps.
      const start=pad.focusedReads,deadline=performance.now()+3000;
      while(pad.focusedReads-start<2){
        if(performance.now()>deadline)throw Error('No focused controller polling. Reads '+pad.reads);
        await new Promise(resolve=>setTimeout(resolve,12));
      }
    },[button,axis]);
    const pulse=async b=>{await pad(b);await pad()};
    async function fly(k,wave,input){
      const before=(await read(k)).e;
      assert.equal(before.log.length,wave-1);assert.equal(before.pending,false);
      await L('#flight').focus();
      const start=Date.now(),goals=[];
      for(;;){
        const {goal,pending,count}=await p.evaluate(key=>{
          const {e}=JSON.parse(localStorage.getItem(key));
          return {goal:document.getElementById('goal').innerText,pending:e.pending,count:e.log.length};
        },k);
        if(goals.at(-1)!==goal)goals.push(goal);
        if(pending)break;
        assert.equal(count,wave-1,'Auto-purchase');
        assert(Date.now()-start<32000,'Flight stalled '+JSON.stringify(goals));
        await p.keyboard.press('Enter');
        await p.waitForTimeout(170);
      }
      await L(cards).nth(2).waitFor();
      const {e:paid,f}=await read(k);
      assert.equal(f.phase,5);assert.equal(f.done.length,3);
      assert.equal(paid.log.length,wave);
      assert.equal(BigInt(paid.score)-BigInt(before.score),BigInt(paid.last.net));
      assert(BigInt(paid.last.net)>0n);
      let choice;
      if(input==='tap'){
        choice=await L(cards).nth(1).getAttribute('data-pick');
        await L(cards).nth(1).tap();
      }else if(input==='key 1'){
        choice=await L(cards).first().getAttribute('data-pick');
        await L('#flight').focus();await p.keyboard.press('1');
      }else{
        const chosen=L('#fork [data-pick].chosen');
        const prev=await chosen.getAttribute('data-pick');
        await pulse(15);
        choice=await chosen.getAttribute('data-pick');assert.notEqual(choice,prev);
        await pulse(0);
      }
      await L('#fork').waitFor({state:'hidden'});await L(seed).first().waitFor();
      const {e:after}=await read(k);
      assert.equal(after.pending,false);assert.equal(after.score,paid.score);
      assert.equal(after.log.at(-1)[2],choice);
      const spend=BigInt(after.capital)-BigInt(paid.capital);
      assert(spend>0n&&spend===BigInt(paid.cash)-BigInt(after.cash));
      assert.equal(BigInt(after.score),BigInt(after.cash)+BigInt(after.capital));
      report.flights.push({version:k===original?'NOVA':'Stellar',wave,goals,input,choice,
        receipt:paid.last.id,net:paid.last.net,capital:after.capital,score:after.score});
    }
    async function inspectBook(language){
      await L('#book').tap();
      assert.equal(await L('#heading').innerText(),language==='fr'?'Carnet de vol':'Flight log');
      await L('#receipts summary').tap();
      const earlier=L('#sheet summary').filter({hasText:/Earlier receipts|Reçus précédents/});
      await earlier.tap();
      // Select nested entries explicitly. A collapsed entry can have matching
      // text in the DOM, and a substring can also match the wrong receipt.
      const nested=earlier.locator('xpath=../details/summary');
      assert.equal(await nested.count(),report.flights.length-1);
      for(const entry of await nested.all())await entry.tap();
      const label=language==='fr'?'Reçu':'Receipt';
      const shown=await L('#sheet .read .row:visible').filter({
        has:p.locator('span').filter({hasText:new RegExp('^'+label+'$')})
      }).locator('strong').allInnerTexts();
      assert.deepEqual(shown,report.flights.map(row=>String(row.receipt)).reverse());
      await action('atlas');
      assert.equal(await L('#heading').innerText(),language==='fr'?'Atlas de l’évolution':'Evolution atlas');
      assert.equal(await L('#sheet .era').count(),6);
      assert.equal(await L('#sheet .era.here').count(),1);
      assert.equal(await L('#sheet .bars i').count(),report.flights.length);
      assert(await L('#sheet .era div').count()>0);
      await action('close');
    }
    let response=await p.goto(url);
    assert.equal(sha(await response.body()),report.sha256.original);
    await ready(p,original);
    assert.equal(await L('html').getAttribute('lang'),'fr-CA');
    await L(seed).first().tap();
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).f.done.length>0,original);
    await fly(original,1,'tap');await fly(original,2,'key 1');
    await L('#pause').tap();
    const legacyBytes=await raw(original),legacy=JSON.parse(legacyBytes);
    assert.equal(await raw(campaign),null);
    current=stellar;
    response=await p.reload();
    assert.equal(sha(await response.body()),report.sha256.candidate);
    await ready(p,campaign);
    assert.equal(p.url(),url);
    const migrated=await read();
    assert.deepEqual(migrated.e,process.env.STELLAR?legacy.e:{...legacy.e,ascend:3});
    assert.equal(migrated.best,legacy.best);assert.equal(await raw(original),legacyBytes);
    assert.match(await L('#gen').innerText(),/03/);
    report.migration={sameRoute:true,generation:3,seed:migrated.e.seed,portfolioExact:true,
      legacySha256:sha(legacyBytes),cash:migrated.e.cash,capital:migrated.e.capital,score:migrated.e.score};
    await inspectBook('fr');
    await L('#lang').tap();
    assert.equal(await L('html').getAttribute('lang'),'en');
    await inspectBook('en');
    report.history={receiptsChecked:2,eras:6,chartSamples:2,languages:['fr-CA','en']};
    await L('#split').tap();
    assert.equal(await L('#split').getAttribute('aria-pressed'),'true');
    await L(seed).first().tap();
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).f.garden.spent===1,campaign);
    report.split='Touch dispatched one field in generation 03';
    await L('#flight').focus();
    await p.evaluate(()=>{
      const pad=window.mockStandardPad={connected:true,mapping:'standard',reads:0,focusedReads:0,axes:[0,0,0,0],
        buttons:Array.from({length:17},()=>({pressed:false}))};
      Object.defineProperty(navigator,'getGamepads',{value:()=>{
        pad.reads++;if(document.hasFocus())pad.focusedReads++;return [pad]
      }});
    });
    await pad();
    const x=await p.evaluate(()=>px);
    await pad(-1,x>195?-.8:.8);
    await p.waitForFunction(start=>Math.abs(px-start)>6,x);
    await pad();
    await pulse(9);await L('#sheet.pause[open]').waitFor();
    await pulse(9);await L('#sheet[open]').waitFor({state:'hidden'});
    await pulse(1);await p.waitForFunction(()=>cool>0);
    await fly(campaign,3,'synthetic d-pad + A');
    report.controller='Synthetic standard Gamepad API only · stick movement, Start pause/resume, B dash, D-pad selection, A purchase';
    await L('#pause').tap();
    const beforeDay=await read();
    await Promise.all([p.waitForURL(u=>u.searchParams.has('sky')),action('day')]);
    const day=new URL(p.url()).searchParams.get('sky'),key=campaign+'-'+day;
    assert.match(day,/^20\d\d-\d\d-\d\d$/);
    await ready(p,key);
    const fresh=await read(key);
    assert.equal(fresh.e.score,'0');assert.equal(fresh.e.log.length,0);
    assert.equal(fresh.e.seed,Math.imul(Number(day.replaceAll('-','')),0x9e3779b1)>>>0);
    assert.deepEqual((await read()).e,beforeDay.e);
    await L(seed).first().tap();
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).f.done.length>0,key);
    await p.reload();await ready(p,key);
    assert((await read(key)).f.done.length>0,'Lost daily progress');
    await L('#pause').tap();await action('restart');await action('same');
    const replay=await read(key);
    assert.deepEqual(replay.e,fresh.e);assert.deepEqual(replay.f.garden,fresh.f.garden);
    assert.equal(replay.f.id,fresh.f.id);assert.equal(replay.f.done.length,0);
    const sameDay=p.url();
    await L('#pause').tap();
    await Promise.all([p.waitForURL(u=>!u.searchParams.has('sky')),action('day')]);
    await ready(p,campaign);
    assert.deepEqual((await read()).e,beforeDay.e);assert.match(await L('#gen').innerText(),/04/);
    assert.equal(await raw(original),legacyBytes);report.migration.legacyUnchanged=true;
    await p.context().close();
    const desktop=await open(false);
    await desktop.goto(sameDay);await ready(desktop,key);
    const other=await desktop.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert.deepEqual(other.e,fresh.e);assert.deepEqual(other.f.garden,fresh.f.garden);
    assert.equal(other.f.id,fresh.f.id);
    await desktop.locator('#flight').focus();
    const startX=await desktop.evaluate(()=>px);
    await desktop.keyboard.down(startX>480?'ArrowLeft':'ArrowRight');
    await desktop.waitForFunction(x=>Math.abs(px-x)>5,startX);
    await desktop.keyboard.up(startX>480?'ArrowLeft':'ArrowRight');
    report.daily={date:day,seed:fresh.e.seed,reload:true,replay:true,campaignReturnGeneration:4,
      independentProfiles:'390×844 touch emulation and 960×620 desktop keyboard · same economy, garden and order'};
    assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.external,[]);
    report.passed=true;
  }finally{
    await browser?.close();server.closeAllConnections();server.close();
  }
}
run().catch(error=>{report.error=String(error.stack);process.exitCode=1})
  .finally(()=>process.stdout.write(JSON.stringify(report,null,2)+'\n'));
