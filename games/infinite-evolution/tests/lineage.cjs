'use strict';
// node tests/lineage.cjs Infinite-Evolution-Arcade.html > evidence/lineage.json
// GAME_LANG=fr for Québec French. CHROMIUM may point to a local executable.
// Read-only observations, real keyboard input and reload. No injected state,
// synthetic clock, request interception, saved fixture or network dependency.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const {chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const hash=b=>createHash('sha256').update(b).digest('hex'),B=BigInt;
const camp='infinite-evolution-living',cards='#fork:not([hidden]) button[data-pick]';
const lang=process.env.GAME_LANG||'en';
const report={passed:false,lang,flights:[],interruptions:[],pageErrors:[],external:[],
  scope:'Offline desktop Chromium. Fresh campaign. Keyboard guidance with Enter, reinvestment with key 1. One naturally seeded run, six to ten paid flights. Times are active flight and elapsed wall milliseconds including recovery. Simulated balances only.'};
const fields=['score','revenue','cost','cash','capital','sov','reserve','volume'];
const ledger=Object.fromEntries(fields.map(k=>[k,0n]));
const supply=1000000000000000n;
let counterparties=supply;
function audit(e){
  for(const k of fields){assert(ledger[k]>=0n,k);assert.equal(e[k],String(ledger[k]),k)}
  assert.equal(ledger.cash+ledger.capital,ledger.score);
  assert.equal(ledger.revenue-ledger.cost,ledger.score);
  assert.equal(counterparties+ledger.sov+ledger.reserve,supply);
  assert(counterparties>=0n)
}
function credit(e){
  const r=e.last,rev=B(r.units)*B(r.price),cost=B(r.cost),net=rev-cost;
  assert(net>0n);assert.equal(B(r.revenue),rev);assert.equal(B(r.net),net);
  const spent=rev+(B(r.orders)-B(r.units))*B(r.alternative);
  assert.equal(B(r.marketSpend),spent);assert(spent<=B(r.budget));
  const gross=B(r.grossSov),fee=gross*cost/rev,reserve=gross/40n;
  assert(gross<=counterparties&&fee>=reserve);
  assert.equal(B(r.sov),gross-fee);assert.equal(B(r.reserve),reserve);
  ledger.revenue+=rev;ledger.cost+=cost;ledger.score+=net;ledger.cash+=net;
  counterparties+=ledger.reserve+fee-reserve-gross;
  ledger.volume+=gross+fee+ledger.reserve;ledger.sov+=gross-fee;ledger.reserve=reserve;
  audit(e)
}
function reinvest(e,k){
  const share={mind:71,compute:79,energy:72,relay:68,shield:65,tools:77}[k];
  const keep=B(100-share);
  const usd=ledger.cash-B(e.last.net)*keep/100n,sov=ledger.sov-B(e.last.sov)*keep/100n;
  assert(usd>0n&&sov>0n);
  ledger.cash-=usd;ledger.capital+=usd;ledger.sov-=sov;ledger.volume+=sov;
  counterparties+=sov;audit(e);return {key:k,usd:String(usd),microSov:String(sov)}
}
function lineage(saved){
  const r=saved.f.weave.life;
  assert(r&&r.nodes.length<=24);
  for(const n of r.nodes){
    assert(Number.isSafeInteger(n.p.depth)&&n.p.depth>=0);
    assert(n.p.path.length===16&&n.p.path.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
    if(n.parent)assert(n.after>n.before&&n.parent<n.id);
  }
  return r
}
async function main(){
  assert(['en','fr'].includes(lang));
  const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
  assert(/\.html$/i.test(file));
  const bytes=fs.readFileSync(file),viewport={width:960,height:620};
  Object.assign(report,{artifact:path.basename(file),bytes:bytes.length,sha256:hash(bytes),viewport});
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,
    args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--num-raster-threads=1']});
  report.browser='Chromium '+browser.version();
  try{
    const c=await browser.newContext({offline:true,serviceWorkers:'block',locale:lang+'-CA',
      viewport,deviceScaleFactor:1,reducedMotion:'reduce'});
    const p=await c.newPage(),L=q=>p.locator(q),focus=()=>L('#flight').focus();
    p.setDefaultTimeout(10000);
    p.on('pageerror',err=>report.pageErrors.push(err.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))report.external.push(r.url())});
    const ready=async()=>{
      await L('#flight[data-renderer]').waitFor();await p.evaluate(()=>document.fonts.ready);
      assert.equal(await L('html').getAttribute('lang'),lang==='fr'?'fr-CA':'en');
      await p.waitForFunction(key=>Boolean(localStorage.getItem(key)),camp);
      assert.equal(await p.evaluate(()=>storeKey),camp)
    };
    const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),camp);
    const pulse=()=>p.evaluate(()=>({phase,round:model.round,orders:e.log.length,
      score:e.score,goal:document.getElementById('goal').innerText}));
    const check=async(label,n)=>{
      const before=await read();await p.reload();await ready();
      const after=await read();
      assert.deepEqual(after.e,before.e,label+' ledger');
      for(const k of ['id','phase','done','flightTime'])assert.deepEqual(after.f[k],before.f[k],label+' '+k);
      assert.deepEqual(lineage(after),lineage(before),label+' lineage');
      report.interruptions.push({label,round:n,phase:after.f.phase,orders:after.e.log.length,
        score:after.e.score,rsiSha256:hash(JSON.stringify(lineage(after))),exact:true});
      await focus();
    };
    await p.goto(pathToFileURL(file).href+'?lang='+lang);await ready();
    const opening=await read();report.seed=opening.e.seed;
    assert.equal(opening.e.log.length,0);assert(!opening.e.pending);audit(opening.e);
    const receipts=new Set(),promotions=new Set();
    let activeRound=null;
    for(let n=1;n<=10;n++){
      const start=Date.now(),before=await read(),parent=lineage(before);
      assert(!before.e.pending);assert.equal(before.e.log.length,n-1);audit(before.e);
      const row={round:n,keys:0,goals:[],startDepth:Math.max(0,...parent.nodes.map(q=>q.p.depth))};
      report.flights.push(row);await focus();
      let archive=null;
      for(;;){
        const state=await pulse();
        assert.equal(state.round,n);
        if(row.goals.at(-1)!==state.goal)row.goals.push(state.goal);
        if(state.phase===5)break;
        if(state.phase===4){
          assert.equal(n%5,0);assert.equal(state.orders,n);
          if(!archive){
            archive=(await read()).e;
            assert(archive.pending);assert.equal(archive.last.round,n);
            if(n===5){
              // A paid pilot can still fly towards the archive. Pause before
              // comparing flight clocks so pagehide cannot advance that leg.
              await p.keyboard.press('p');await L('#sheet.pause[open]').waitFor();
              await check('Paid before archive recovery',n)
            }
          }
        }else{
          assert.equal(state.orders,n-1);assert.equal(state.score,before.e.score,'Credit before delivery')
        }
        assert(Date.now()-start<45000,'Stalled '+JSON.stringify(state));
        await p.keyboard.press('Enter');row.keys++;await p.waitForTimeout(145)
      }
      await L(cards).nth(2).waitFor();
      const paid=await read(),r=paid.e.last,live=lineage(paid);
      assert(paid.e.pending);assert.equal(paid.e.log.length,n);assert.equal(r.round,n);
      assert.equal(r.id,report.seed+'-'+n);assert(!receipts.has(r.id));receipts.add(r.id);
      assert.equal(paid.f.done.length,3);assert.equal(paid.f.weave.crown,0);
      credit(paid.e);
      if(n%5===0){assert(archive);assert.deepEqual(paid.e,archive);row.archivePaidOnce=true}
      Object.assign(row,{id:r.id,profit:r.net,score:paid.e.score,activeMs:Math.round(1000*paid.f.flightTime),
        observedMs:Date.now()-start,hits:paid.f.hits,stars:paid.f.weave.power,loops:paid.f.weave.loops,
        actors:live.wings.map(a=>({id:a.id,h:a.h})),rejectedExams:live.rejects,linked:live.duets});
      if(live.grand&&!activeRound){
        const champion=live.nodes.find(q=>q.id===live.grand);
        const turn=live.wings.find(a=>a.id===live.grand);
        assert(champion&&champion.p.depth>=2&&turn&&turn.closed);
        assert(champion.duel.value>champion.duel.reference);
        assert.equal(champion.duel.value,turn.h.stars+turn.h.blocks*4+turn.h.seeds*6);
        row.liveWin=champion.duel;activeRound=n;
        if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'rsi-'+lang+'.png')})
      }
      if(n===3){await check('Paid before reinvestment',n);await L(cards).nth(2).waitFor()}
      const k=await L(cards).first().getAttribute('data-pick');
      await focus();await p.keyboard.press('1');await L('#fork').waitFor({state:'hidden'});
      const next=await read(),child=lineage(next);
      assert.equal(next.e.log.length,n);assert(!next.e.pending);assert.equal(next.e.log.at(-1)[2],k);
      assert.equal(next.f.phase,0);assert.equal(next.e.score,paid.e.score);
      row.investment=reinvest(next.e,k);row.rsiAfterPurchase=hash(JSON.stringify(child));
      assert(await p.evaluate(()=>Econ.valid(JSON.parse(localStorage.getItem(storeKey)).e)));
      if(child){
        for(const h of child.nodes)if(h.parent&&h.after>h.before)promotions.add(h.round)
      }
      if(n>=6&&activeRound&&promotions.size>=2)break
    }
    const n=report.flights.length;
    await check('Next generation after investment',n+1);const end=await read();audit(end.e);
    report.result={orders:receipts.size,promotions:[...promotions],activatedAt:activeRound,
      ...Object.fromEntries(fields.map(k=>[k,end.e[k]])),counterpartyMicroSov:String(counterparties)};
    assert.equal(receipts.size,n);assert(n>=6);
    assert(promotions.size>=2,'Fewer than two accepted lineage improvements');
    assert(activeRound,'No independent live win by a twice-improved path');
    assert.deepEqual(report.pageErrors,[]);assert.deepEqual(report.external,[]);
    assert.equal(hash(fs.readFileSync(file)),report.sha256,'Candidate changed during test');
    report.passed=true
  }finally{await browser.close()}
}
main().catch(err=>{report.failure=String(err.stack).slice(0,1800)}).finally(()=>{
  process.stdout.write(JSON.stringify(report,null,2)+'\n');if(!report.passed)process.exitCode=1
});
