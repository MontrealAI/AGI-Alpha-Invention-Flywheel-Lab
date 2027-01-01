const pw=require('playwright-core'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const dir=process.env.SHOTS||'/tmp/star-shots',file=path.resolve(process.argv[2]||'../../docs/research/infinite-evolution/index.html'),engine=process.env.ENGINE||'chromium';
const report={engine,hash:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),runs:[]};
const touch=process.env.TOUCH==='yes',manual=process.env.PEN==='yes',go=async(lang,b)=>{
const width=touch?390:1152,height=touch?844:720,context=await b.newContext({viewport:{width,height},hasTouch:touch,locale:lang==='fr'?'fr-CA':'en-CA',reducedMotion:touch?'reduce':'no-preference',offline:engine!=='webkit'});
const rec={lang,touch,manual,width,height,errors:[],external:[],actions:[]};report.runs.push(rec);
const p=await context.newPage();
p.on('pageerror',e=>{console.error(e.message);rec.errors.push(e.message)});p.on('request',r=>{if(r.url().startsWith('http'))rec.external.push(r.url().slice(0,100))});
await p.route(/^https?:/,r=>r.abort());
const url=require('url').pathToFileURL(file).href+'?lang='+lang;
await p.goto(url);await p.waitForTimeout(350);
const save=()=>p.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('first-star-omega-v1')||'{}').body||'null'));
const snap=async(tag)=>{if(dir){fs.mkdirSync(dir,{recursive:true});await p.screenshot({path:dir+'/'+lang+'-'+tag+'.jpg',quality:91,timeout:9000})}};
await snap('start');assert(!rec.errors.length);assert.equal(await p.locator('html').getAttribute('lang'),lang==='fr'?'fr-CA':'en');
const mouse=async(cx,cy,r,f=1,a=Math.PI*.83)=>{
 const unit=Math.min(width/800,height/830),points=Array.from({length:33},(_,i)=>({x:width/2+unit*(cx-400+r*Math.cos(a+f*Math.PI*2*i/32)),y:height/2+unit*(cy-400+r*Math.sin(a+f*Math.PI*2*i/32))}));
 if(touch){
 const client=await context.newCDPSession(p);for(let i=0;i<points.length;i++)await client.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[points[i]]});await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await client.detach()
 }else{for(let i=0;i<points.length;i++){await p.mouse.move(points[i].x,points[i].y);if(!i)await p.mouse.down()}await p.mouse.up()}
};
const wait=async(n)=>p.waitForFunction(n=>JSON.parse(JSON.parse(localStorage.getItem('first-star-omega-v1')||'{}').body||'{}')?.log?.length>=n,n,{timeout:22500});
const begin=Date.now();
if(manual){
 await mouse(400,386,174,.14);assert.equal(await save(),null);await snap('retry');
 await mouse(400,386,174)
}else await p.keyboard.press('Enter');
await wait(1);rec.first=Date.now()-begin;await snap('birth');
await p.waitForTimeout(1740);await snap('scout');
await wait(2);rec.discovery=Date.now()-begin;await p.waitForTimeout(800);await snap('duet');
if(manual)await mouse(410,376,166,.5);else await p.keyboard.press('Enter');
await wait(3);rec.duet=Date.now()-begin;await p.waitForTimeout(1300);await snap('lab');
const prev=await save();await p.reload();assert.deepEqual(await save(),prev);rec.restored=true;
for(let n=4;n<=8;n++){
 if(n===7){
   await p.keyboard.press('Enter');await p.waitForFunction(()=>/rival/i.test(document.getElementById('notice').textContent),null,{timeout:15000});
   assert.equal((await save()).log.length,6);rec.countered=true;
   await p.keyboard.press('ArrowUp')
  }
  await p.keyboard.press('Enter');await wait(n);
 const q=await save();rec.actions.push(q.log.at(-1));if(n===5||n===7||n===8){await p.waitForTimeout(1200);await snap('step'+n)}
}
const done=await save();assert.equal(done.age,6);assert.equal(done.cash+done.spent+done.bank,120);
rec.firstStar=Date.now()-begin;rec.lineage=done.family;rec.wallet=[done.cash,done.spent,done.bank];
await p.locator('#tree').click();assert.equal(await p.locator('.ancestor').count(),8);await snap('lineage');await p.locator('#resume').click();
await p.locator('#beyond').click();await wait(9);assert.equal((await save()).world,2);
assert.deepEqual(rec.errors,[]);assert.deepEqual(rec.external,[]);rec.passed=true;await context.close()
};
(async()=>{
const b=await pw[engine].launch({executablePath:process.env[engine.toUpperCase()],headless:true,...(engine==='chromium'?{args:['--disable-gpu','--disable-dev-shm-usage']}:engine==='firefox'?{firefoxUserPrefs:{'dom.ipc.processCount':1,'dom.ipc.processPrelaunch.enabled':false}}:{})});
report.version=b.version();try{for(const lang of (process.env.LANGS||'en,fr').split(','))await go(lang,b)}finally{await b.close()}
})().catch(e=>{console.error(e);report.error=e.message;process.exitCode=1}).finally(()=>console.log(JSON.stringify(report,null,2)))
