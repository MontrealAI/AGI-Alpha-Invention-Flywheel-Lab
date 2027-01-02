// Optional local real-browser exercise. The production app itself has no dependencies.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const path=require('node:path'),{pathToFileURL}=require('node:url'),os=require('node:os');
const build=require('./build.cjs'),G=require('./engine')(),M=require('./minds')(G,require('./prior.json')),T=require('./tape')(G,M);
const key='game.omega.xi.bloom.1',tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bloom-'));
const game=pathToFileURL(path.resolve('../../docs/research/infinite-evolution/bloom/index.html')).href;
function ending(){
 const x=T.fresh(8633,1);let s=G.fresh(x.seed,x.l);
 while(!s.over){const p=G.pairs(s.b)[0];x.moves.push(p);s=M.step(s,p).state}
 return {x,s}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--disable-gpu']});
 try{
  console.log('Chromium',browser.version());
  const errors=[],traffic=[];
  function monitor(p){
   p.setDefaultTimeout(5500);p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))traffic.push(r.url())})
  }
  let page=await browser.newPage({viewport:{width:1250,height:820}});monitor(page);
  const click=id=>page.locator('#'+id).click(),text=id=>page.locator('#'+id).textContent();
  const screenshot=async name=>{if(process.env.SHOTS)await page.screenshot({path:path.resolve(process.env.SHOTS,name+'.jpg'),quality:90})};
  async function point(i){
   const b=await page.locator('#field').boundingBox();
   return [b.x+(50+100*G.x(i))*b.width/600,b.y+(776-100*G.y(i))*b.height/926]
  }
  async function drag(a,z,dx=0,dy=0,hold=false){
   const [x,y]=await point(z);await page.mouse.move(...await point(a));await page.mouse.down();
   await page.mouse.move(x+dx,y+dy,{steps:6});if(!hold)await page.mouse.up()
  }
  async function settled(n){
   await page.waitForFunction(n=>document.querySelector('#count').textContent===String(n)&&!document.querySelector('#hint').disabled,n);
  }
  async function fit(){
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1));
  }
  for(let i=0;i<3;i++){
   const name=path.join(tmp,i+'.html');
   fs.writeFileSync(name,build(i));await page.goto(pathToFileURL(name).href);
   await drag(6,11,0,0,true);await screenshot('prototype'+i);await page.mouse.up();await settled([6,17,18][i]);
   console.log('prototype',i,await text('count'))
  }
  await page.goto(game+'?lang=en');await fit();await screenshot('desktop');
  await click('sound');await page.waitForFunction(()=>document.querySelector('#song').currentTime>0);
  await drag(6,11,9,-12,true);assert((await text('msg')).includes('+12'));await page.mouse.up();await click('pause');
  assert(await page.locator('#panel').isVisible());await click('exit');await settled(18);
  assert.equal(await text('kids'),'12');await click('inspect');await screenshot('pivot');
  assert((await text('body')).includes('11'));assert((await text('body')).includes('C7'));
  await click('share');const link=await page.locator('#address').inputValue();assert.equal(link,T.link({...T.fresh(),moves:[[6,11]]},false));
  await page.reload();await click('pause');await click('resume');await settled(18);await click('back');await settled(0);
  await drag(6,14);assert.equal(await text('count'),'0');await click('lang');assert.equal(await text('word'),'ÉCLOSION');
  await click('brand');await click('mode2');assert.match(await text('mode'),/Expert/);
  await click('inspect');await click('pause');assert(!(await text('tag')).includes('6NT'));await click('garden');await click('mode0');assert.match(await text('mode'),/Calme/);
  await page.goto(game+'?lang=en');await page.locator('#field').focus();
  for(const k of ['Space',...Array(5).fill('ArrowRight'),'Enter'])await page.keyboard.press(k);
  await settled(18);await page.keyboard.press('u');await settled(0);await page.keyboard.press('h');await page.locator('#field').focus();
  const hint=T.advise(G.fresh(8633)).p;
  await page.keyboard.press('Space');
  for(let i=hint[0];i<hint[1];i+=G.x(hint[0])===G.x(hint[1])?6:1)await page.keyboard.press(G.x(hint[0])===G.x(hint[1])?'ArrowUp':'ArrowRight');
  await page.keyboard.press('Enter');await settled(20);
  await page.evaluate(k=>localStorage.setItem(k,'{"v":1,"best":[1,2,3],"open":"torn"}'),key);
  await page.reload();await drag(6,11);await settled(18);await click('pause');assert.match(await text('body'),/Session only/);
  assert.match(await page.evaluate(k=>localStorage.getItem(k),key),/torn/);
  await page.goto(game+'?lang=en#b1.13d3.1.osgm675bhF');
  await click('inspect');await page.locator('#inherit').waitFor({timeout:16000});
  assert.equal(await text('count'),'51');await click('inherit');assert.match(await text('body'),/Memory reset23Inherited28/);
  await screenshot('memory');await page.close();
  page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:1,reducedMotion:'reduce'});monitor(page);
  await page.goto(game+'?lang=fr'+new URL(link).hash);
  await fit();await click('inspect');await page.locator('#restart').waitFor();assert.equal(await text('count'),'18');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
  await click('restart');await page.touchscreen.tap(...await point(11));await page.touchscreen.tap(...await point(6));await settled(18);await screenshot('touch');
  await click('inspect');await click('redo');await page.locator('#restart').waitFor();await click('undoEnd');await settled(18);assert.equal(await text('right'),'Essai');
  const {x,s}=ending();await page.goto(game+'?lang=fr'+T.pack(x));await click('inspect');
  await page.locator('#restart').waitFor();assert.equal(await text('count'),String(s.total));
  await click('restart');
  for(const [a,b] of x.moves){
   await page.touchscreen.tap(...await point(a));await page.touchscreen.tap(...await point(b));
   await page.waitForFunction(()=>!document.querySelector('#hint').disabled)
  }
  await page.locator('#undoEnd').waitFor();await screenshot('end');await click('undoEnd');await page.locator('#panel').waitFor({state:'hidden'});
  await page.goto(game+'?lang=fr#b1.bad.2.00');await page.waitForFunction(()=>document.getElementById('msg').textContent.includes('illisible'));
  for(const [width,height] of [[320,568],[820,390],[768,1024],[390,844]]){
   await page.setViewportSize({width,height});await page.goto(game+'?lang=fr');await fit();await screenshot('layout'+width)
  }
  await click('help');await click('example');await page.locator('#inherit').waitFor({timeout:16000});
  await click('inherit');assert.match(await text('body'),/Sans mémoire23Avec mémoire28/);await screenshot('heritage');
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}}));
  await page.reload();await page.touchscreen.tap(...await point(6));await page.touchscreen.tap(...await point(11));await settled(18);
  await click('pause');assert.match(await text('body'),/Session seulement/);
  assert.deepEqual(traffic,[]);assert.deepEqual(errors,[]);
  console.log('Offline EN/FR, sound, drag, keyboard, emulated taps, undo, replay, menus, layout and recovery OK')
 }finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
