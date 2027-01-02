const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../docs/research/infinite-evolution');
const G=require('./engine')(),M=require('./minds')(G,require('./prior.json')),T=require('./tape')(G,M);
const key='game.omega.xi.bloom.1';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--disable-gpu']});
try{
 const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'reduce'});const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6500);
 for(let lang of ['en','fr']){
  for(const [width,height] of [[320,568],[390,844],[620,840],[650,850],[768,1024],[1280,820]]){
   await p.setViewportSize({width,height});await p.goto('file://'+root+'/arcade/'+(lang==='en'?'index':'fr')+'.html');
   await p.locator('section.hero img').evaluate(i=>i.decode());assert.equal(await p.locator('.grid article').count(),11);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);assert(await p.evaluate(()=>[...document.querySelectorAll('.play a')].every(a=>a.getBoundingClientRect().right<=a.closest('article').getBoundingClientRect().right+1)));
   await p.locator('section.hero a.primary').click();await p.waitForURL('**/bloom/index.html?lang='+lang);
   assert.equal(await p.locator('#word').textContent(),lang==='en'?'BLOOM':'ÉCLOSION')
  }
 }
 console.log('Bilingual gallery widths and play links OK');
 await p.setViewportSize({width:390,height:844});await p.goto('file://'+root+'/bloom/index.html?lang=en');
 const click=async id=>p.locator('#'+id).click();
 const pt=async i=>{const b=await p.locator('#field').boundingBox();return [b.x+(50+100*G.x(i))*b.width/600,b.y+(776-100*G.y(i))*b.height/926]};
 const done=async n=>p.waitForFunction(n=>!document.querySelector('#hint').disabled&&document.querySelector('#count').textContent===String(n),n);
 const finger=async(i,dx=0,dy=0)=>{const [x,y]=await pt(i);await p.touchscreen.tap(x+dx,y+dy)};
 const r=G.random(888);
 let s=G.fresh(8633),t=T.fresh(),moves=0;
 // Repeatable noisy touches on the actual interface, using the best one-ply adviser.
 for(let i=0;i<28&&!s.over;i++){
  const a=T.advise(s);const [u,v]=a.p;if(a.play.danger)break;
  await finger(u,(r()-.5)*36,(r()-.5)*36);await finger(v,(r()-.5)*36,(r()-.5)*36);
  s=M.step(s,a.p).state;t.moves.push(a.p);moves++;
  await done(s.total);

  assert.equal(Number(await p.locator('#kids').textContent()),s.echo);
  if(i===9){
   await click('pause');await click('share');let url=await p.locator('#address').inputValue();
   assert.equal(url,T.link(t,false));await click('close')
  }
 }
 assert.equal(moves,28);assert.equal(s.total,285);assert.equal(s.echo,153);console.log('Noisy finger run',moves,s.total,s.echo,T.pack(t));
 await click('pause');await p.getByText('Optional playtest').click();await p.locator('#note').fill('synthetic test');
 const promise=p.waitForEvent('download');await click('export');const d=await promise,notes=JSON.parse(fs.readFileSync(await d.path(),'utf8'));
 assert.equal(notes.note,'synthetic test');assert.equal(notes.attempts.length,1);assert.equal(notes.attempts[0].moves,moves);
 await p.reload();await click('pause');await click('resume');await done(s.total);
 const other=JSON.stringify({v:1,best:[55,10,0]});
 await p.evaluate(([key,other])=>localStorage.setItem(key,other),[key,other]);
 await click('back');assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),other);
 await p.addInitScript(()=>{Storage.prototype.setItem=()=>{throw Error('simulated quota')}});await p.reload();
 await finger(6);await finger(11);await done(18);assert.equal(await p.evaluate(key=>localStorage.getItem(key),key),other);
 await click('pause');assert.match(await p.locator('#body').textContent(),/Session only/);
 console.log('Opt-in ledger + interrupted/simultaneous storage PASS');assert.deepEqual(errors,[])
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
