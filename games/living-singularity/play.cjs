// Offline test of inline browser logic with a native canvas and a minimal input shim.
// This does not measure real browser speed, sentiment or voluntary rematches.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('node:fs'),assert=require('node:assert/strict');
const G=require('./sky')(),F=require('./tape')(G),film=require('./film.json');
const html=fs.readFileSync('../../docs/research/infinite-evolution/living-singularity/index.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
const fixture=Function('document','window','location','navigator','localStorage','requestAnimationFrame','devicePixelRatio','URL','setTimeout',code);
function run(lang,hash='',storage='ok',size=390,initial=null){
 let nodes={},frame,events={},saved=storage==='bad'?'unparsed':initial,stamp=100,writes=0,link,exported;
 function add(k,f){events[k]=f}
 function el(k){
  const props={tagName:k.toUpperCase(),attrs:{},addEventListener:add,setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this[k]},focus(){},select(){},click(){this.onclick({target:this,detail:1})},showModal(){this.open=true},close(){this.open=false},pause(){},play(){return Promise.reject(Error())}};
  if(k==='a')return {...props,click(){assert.equal(this.download,'OMEGA-X.json')},remove(){}};
  if(k==='canvas')return Object.assign(createCanvas(720,1220),{...props,setPointerCapture(){},getBoundingClientRect(){return {width:size,height:size*1220/720,top:0,left:0}}});return props
 }
 const $=id=>nodes[id]||=el(id==='sky'?'canvas':'button'),doc={body:{appendChild(){}},documentElement:{},getElementById:$,createElement:el,addEventListener:add};
 const win={addEventListener:add,matchMedia:()=>({matches:lang==='fr'})};
 const ls={getItem(k){assert.equal(k,'game.omega.x.flight1');if(storage==='blocked')throw Error('blocked');return saved},setItem(k,v){assert.notEqual(storage,'bad');if(storage==='full')throw Error('quota');saved=v;writes++}};
 const loc={search:'?lang='+lang+'&film=1',protocol:'file:',hash};
 fixture(doc,win,loc,{clipboard:{writeText:s=>{link=s}}},ls,f=>frame=f,1,{createObjectURL(blob){exported=blob;return 'blob:local'}},()=>{});
 function tick(n,dt=100){for(let i=0;i<n;i++){stamp+=dt;frame(stamp);if(i%12===0){const b=$('sky');b.data();b.width=b.width;global.gc?.()}}}
 function send(k,x,y){events['pointer'+k]({button:0,pointerId:1,clientX:x*size/720,clientY:y*size/720,pointerType:lang==='fr'?'touch':'mouse',preventDefault(){}})}
 function key(k,key){events['key'+k]({key,target:$('sky'),preventDefault(){}})}
 const click=k=>$(k).click();
 const hashchange=hash=>{loc.hash=hash;events.hashchange()};
 tick(1);
 return {$,key,send,tick,click,exportData:async()=>{click('export');return JSON.parse(await exported.text())},hashchange,save:()=>saved,link:()=>link,events,writes:()=>writes}
}
const part=process.env.X_CASE;
if(!part){
 for(const id of ['en','fr','bad','full','blocked','cold','cancel','notes','counts'])require('node:child_process').execFileSync(process.execPath,['--expose-gc',__filename],{stdio:'inherit',env:{...process.env,X_CASE:id}});
 console.log('Offline X · native canvas shim passed. Both languages, keyboard, pointer, reel, retry, split fork, recovery and damaged storage.');
 process.exit(0)
}
let r=run(part==='fr'?'fr':'en','',part,part==='fr'?344:470);
function stroke(){
 r.send('down',245,811);r.tick(12,42);r.send('move',110,773);r.tick(10,42);r.send('up',110,773)
}
if(['en','fr'].includes(part)){
 stroke();r.tick(145);
 assert(r.$('panel').open);assert.equal(JSON.parse(r.save()).last,film.reel);
 assert(r.$('info').innerHTML.includes(part==='fr'?'sans vous':'without you'));
 r.click('share');assert(r.link().endsWith(film.reel));
 r.click('rewatch');r.tick(150);assert(r.$('panel').open);assert.equal(r.writes(),9);
 r.click('fork');r.click('split');r.tick(150);assert.equal(JSON.parse(r.save()).last,film.reel);
 r.click('retry');r.key('down','ArrowUp');r.tick(5);r.key('up','ArrowUp');r.click('pause');let snap=r.save();r.tick(10);assert.equal(snap,r.save());
 r.click('back');r.click('guide');r.tick(40);r.click('split');r.tick(20);r.events.blur();assert(r.$('panel').open);
 r.hashchange(film.reel);assert(!r.$('panel').open&&!r.$('watch').hidden);
 r.click('watch');r.tick(150);assert(r.$('panel').open);r.click('other');r.click('guide');r.tick(22);
 assert.equal(F.parse(JSON.parse(r.save()).open).seed,5385468+1699)
}else if(part==='counts'){
 const test=run('fr',film.reel,'ok',390,JSON.stringify({v:1,fast:262,free:5}));
 test.click('pause');assert(test.$('info').innerHTML.includes('0 soleil sur 6. 0 sans vous. 1 pilote.'));
 test.click('locale');assert(test.$('info').innerHTML.includes('0 of 6 suns. 0 without you. 1 pilot.'));
 test.click('locale');test.click('back');
 const before=F.shift(F.parse(film.reel)).alt;
 test.hashchange(F.pack(before));test.click('watch');test.tick(229);
 assert.equal(test.$('heading').textContent,'1 soleil sur 6');
 const summary=test.$('info').innerHTML;
 assert(summary.includes('1 soleil sur 6. 0 sans vous. 2 pilotes.'));
 assert(summary.includes('21,00 s · 1 duo<'));assert(summary.includes('10,92 s'));
 assert(!summary.includes(' duos')&&!summary.includes('10.92'));
 // A sign reversal in the advice is especially misleading when changing a losing release to a win.
 const x=F.parse('#lx.AQBSLPwAUiz8GBgAAAAFS5UAJReFAEUPgQBk23IAhKdkAKRrUwDEO0QA5Bs7AQPvLgEjqycBQ2shAWMbHQGC1xwBopsaAcJnGAHiMxQCAf8PAiHTCwKwAAA');
 const shifted=F.shift(x);assert.equal(shifted.n.suns,4);
 assert.equal(F.shift(shifted.alt).n.suns,6);assert.equal(F.shift(shifted.alt).dt,3);
 test.hashchange(F.pack(shifted.alt));test.click('watch');test.tick(229);
 assert(test.$('info').innerHTML.includes('plus longtemps.'));
 assert(test.$('info').innerHTML.includes('1 duo<'));
}else if(part==='notes'){
 (async()=>{
  stroke();r.tick(7);r.click('pause');r.$('notes').value='Test 1';
  const a=await r.exportData(),first=a.session[0];
  assert.equal(first.trace,film.reel);assert.equal(first.leftAt,undefined);
  assert.equal(first.at,JSON.parse(r.save()).at);assert.equal(a.note,'Test 1');
  r.click('back');r.send('down',500,260);r.tick(8);r.click('pause');const lost=JSON.parse(r.save());
  r.click('other');r.click('guide');r.tick(7);r.click('pause');
  const b=await r.exportData(),[abandoned,present]=b.session;
  assert.equal(b.session.length,2);assert.equal(abandoned.leftAt,lost.at);
  assert.equal(abandoned.trace,lost.open);assert.notEqual(abandoned.trace,first.trace);
  assert.equal(F.parse(present.trace).seed,5385468+1699);
  assert.equal(present.trace,JSON.parse(r.save()).open);assert.equal(present.leftAt,undefined);
  r.click('demo');r.tick(4);r.click('pause');const c=await r.exportData();
  assert.equal(c.session.length,2);assert.equal(c.session[1].trace,present.trace);
  assert.equal(c.session[1].leftAt,present.at)
 })().catch(e=>{console.error(e);process.exitCode=1})
}else if(part==='cold'){
 stroke();r.tick(37);r.events.pagehide();let z=JSON.parse(r.save()),before=F.run(F.parse(z.open),z.at);assert(before.tick>65);
 r=run('fr','','ok',320,r.save());r.click('help');assert(r.$('info').innerHTML.includes('Reprendre le vol'));r.click('recover');r.click('guide');r.tick(21);assert(JSON.parse(r.save()).at>z.at)
}else if(part==='cancel'){
 r.send('down',299,832);r.send('cancel',299,832);r.tick(4);assert(!r.save());r.click('back');r.tick(20);
 r.click('guide');r.tick(24);assert(F.parse(JSON.parse(r.save()).open));r.click('language');assert(r.$('title').textContent.includes('vivante'))
}else{
 stroke();r.tick(155);assert(r.$('panel').open);assert.equal(r.writes(),0);if(part==='bad')assert.equal(r.save(),'unparsed')
}
