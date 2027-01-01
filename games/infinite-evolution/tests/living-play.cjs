// node tests/living-play.cjs <html> [duet|solo|fixed] [en|fr] [rounds] [out]
// Tests act via controls only. The two alternative builds differ by one string.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const src=fs.readFileSync(process.argv[2],'utf8'),arm=process.argv[3]||'duet',lang=process.argv[4]||'en',rounds=+(process.argv[5]||4),out=process.argv[6];
assert(['fixed','solo','duet'].includes(arm));
const challenge=rounds<=4,phone=lang==='fr',seed=Number(process.env.SKY||51237);
const root=fs.mkdtempSync(path.join(os.tmpdir(),'variants-')),file=path.join(root,'index.html');
const sample=src.replace("const edition='duet';","const edition='"+arm+"';");fs.writeFileSync(file,sample);
if(out)fs.mkdirSync(out,{recursive:true});
const report={arm,lang,seed:challenge?seed:null,sha256:sha(sample),fileSHA:sha(src),pass:false,flights:[],errors:[],requests:[]};
async function play(){
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--disable-webgl','--disable-gpu','--num-raster-threads=1']});
try{
 report.engine=browser.version();
 const ctx=await browser.newContext({offline:true,viewport:phone?{width:390,height:844}:{width:1140,height:710},isMobile:phone,hasTouch:phone,reducedMotion:phone?'reduce':'no-preference',locale:phone?'fr-CA':'en-CA'});
 const p=await ctx.newPage(),L=s=>p.locator(s);
 p.on('pageerror',err=>report.errors.push(err.message));p.on('request',req=>{if(/^https?:/.test(req.url()))report.requests.push(req.url())});
 p.setDefaultTimeout(6000);
 const snap=async name=>{if(out)await p.screenshot({path:path.join(out,name+'.png')})};
 const tap=async selector=>phone?L(selector).first().tap():L(selector).first().click();
 const load=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(storeKey)));
 await p.goto(pathToFileURL(file).href+'?lang='+lang+(challenge?'&sprint='+seed:''));
 await L('html.arcade #flight[data-renderer]').waitFor();
 report.renderer=await L('#flight').getAttribute('data-renderer');
 await snap('open');
 const paid='#fork:not([hidden]) [data-pick]',cards='#fork:not([hidden])';
 for(let n=1;n<=rounds;n++){
   await L('#flight').focus();const start=Date.now(),initial=await load();
   assert.equal(initial.e.log.length,n-1);
   if(n===1){report.seed=initial.e.seed;assert.equal(initial.e.score,'0')}
   const row={round:n,order:initial.f.id,actions:0,seen:[]};report.flights.push(row);
   if(n>1){
     if(phone)await tap('#sites .target[data-id^=idea]');else await p.keyboard.press('Enter');
     await p.waitForTimeout(600);
     if(n===3&&process.env.ROTATE==='1'){
       const prior=await p.evaluate(()=>run.life.nodes.map(a=>a.id));
       for(const [width,height] of [[844,390],[390,844],[920,520],phone?[390,844]:[1140,710]]){
         await p.setViewportSize({width,height});await p.waitForTimeout(135)
       }
       await tap('#lang');await tap('#lang');
       const saved=await load(),life=saved.f.weave.life;
       assert(prior.length&&prior.every(id=>life.nodes.some(a=>a.id===id)));
       assert.equal(new Set([...life.stolen,...saved.f.weave.gone]).size,life.stolen.length+saved.f.weave.gone.length);
       await p.reload();await L('#flight[data-renderer]').waitFor();
       const reloaded=await load();
       assert.deepEqual(reloaded.e,saved.e);
       const ids=reloaded.f.weave.life.nodes.map(a=>a.id);
       assert(prior.every(id=>ids.includes(id)));
       report.rotation={viewportChanges:4,toggles:2,prior,ids,savedScore:saved.e.score};
       await L('#flight').focus()
     }
     if(n===2||n===3)await snap('pupil'+n);
     if(n===2||n===4){
       if(phone)await tap('#makeLoop');else{await p.keyboard.down('q');await p.waitForTimeout(320);await p.keyboard.up('q')}
       await p.waitForTimeout(1550)
     }
   }
   for(;;){
     const meta=await p.evaluate(()=>({goal:document.getElementById('goal').textContent,
       q:phase,n:e.log.length,score:e.score,loops:run.loops,aim:!!aim,ok:Living.valid(run.life),tree:run.life.last,clock}));
     assert(meta.ok,'invalid life in flight '+JSON.stringify(meta));
     if(row.seen.at(-1)!==meta.goal&&meta.goal)row.seen.push(meta.goal);
     if(meta.q===5)break;
     if(meta.q<4){assert.equal(meta.score,initial.e.score);assert.equal(meta.n,n-1)}
     assert(Date.now()-start<44000,'flight stalled '+JSON.stringify(meta));
     if(n===1&&meta.loops&&!report.hatch){report.hatch=Math.round(1000*meta.clock);await snap('birth')}
     if(!meta.aim||row.actions%10===9){
       if(phone&&n===1)await tap('#flyNow');
       else if(phone&&meta.q===1&&await p.evaluate(()=>Living.needs()))await tap('#makeLoop');
       else if(phone&&await L('#sites .target').count()&&meta.q!==1){
         const btn=L('#sites .target:not([data-id=security]):not([data-id=research]):not([data-id=coop])').first();
         if(await btn.count()){const b=await btn.boundingBox();if(b)await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)}
       }else{await L('#flight').focus();await p.keyboard.press('Enter')}
     }
     row.actions++;await p.waitForTimeout(175)
   }
   await L(cards).waitFor();
   const saved=await load(),s=saved.f.weave.life,w=saved.f.weave;
   assert.equal(saved.e.log.length,n);assert(saved.e.pending);assert.equal(saved.f.done.length,3);
   assert.equal(BigInt(saved.e.score),BigInt(saved.e.capital)+BigInt(saved.e.cash));
   assert.equal(BigInt(saved.e.score),BigInt(saved.e.revenue)-BigInt(saved.e.cost));
   assert.equal(w.power,w.gone.length);
   assert.equal(new Set(w.gone.concat(s.stolen)).size,w.gone.length+s.stolen.length);
   assert.equal(await p.evaluate(()=>Econ.valid(e)&&Living.valid(run.life)),true);
   const wing=a=>{const m=s.nodes.find(b=>b.id===a.id);return {id:a.id,depth:m.p.depth,parent:m.parent,change:m.method,exam:[m.before,m.after],caught:a.h,paired:a.met,shape:sha(JSON.stringify(m.p.path)).slice(0,12)}};
   Object.assign(row,{score:saved.e.score,net:saved.e.last.net,activeMs:Math.round(saved.f.clock*1000),
      loops:w.loops,newborn:s.newborn,stolen:s.stolen.length,duets:s.duets,grand:s.grand,branches:s.nodes.length,rejects:s.rejects,wings:s.wings.map(wing)});
   if(n===1){assert(s.newborn);await snap('paid')}
   if(n===2){
     const before=JSON.stringify(saved);
     await p.reload();await L(paid).first().waitFor();
     const after=await load();assert.deepEqual(after.e,saved.e);assert.deepEqual(after.f.weave.life,s);
     report.restored={score:after.e.score,life:sha(JSON.stringify(after.f.weave.life)),receiptUnchanged:true};
     await tap('#lineageMap');await L('#lineage').waitFor();
     await tap('#lineage button[data-node]');assert.equal(await L('#lineage').count(),1);
     if(await L('[data-tree=play]').count())await tap('[data-tree=play]');
     await snap('tree');const dl=p.waitForEvent('download');
     await tap('[data-tree=save]');const card=await dl;const bytes=fs.readFileSync(await card.path());
     assert.equal(bytes.toString('ascii',1,4),'PNG');report.card={bytes:bytes.length,sha256:sha(bytes)};
     if(out)fs.writeFileSync(path.join(out,'card.png'),bytes);
     await tap('#sheet .close')
   }
   if(challenge&&n===4){await snap('finish');break}
   if(phone)await tap(paid);else await p.keyboard.press('1');
   await L('#fork').waitFor({state:'hidden'});const next=await load();
   assert(!next.e.pending);assert.equal(next.e.score,saved.e.score);assert.equal(next.e.log.length,n);
   assert(next.f.weave.life.lead);row.investment=next.e.log.at(-1)[2];
   if(n===1)await snap('evolved')
 }
 assert(report.flights[1].wings.some(a=>a.caught?.stars>0),'pupil failed to work independently');
 assert.deepEqual(report.errors,[]);assert.deepEqual(report.requests,[]);report.pass=true
}finally{await browser.close()}
}
play().catch(e=>{report.error=e.stack;process.exitCode=1}).finally(()=>{fs.rmSync(root,{recursive:true,force:true});console.log(JSON.stringify(report,null,2))});
