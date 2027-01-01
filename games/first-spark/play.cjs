// Exercise the exact inline app with an event shim and native canvas, without a network.
const {createCanvas,Image}=require('@napi-rs/canvas'),fs=require('node:fs'),assert=require('node:assert/strict');
const G=require('./spark')(),F=require('./tape')(G),film=require('./film.json');
const html=fs.readFileSync('../../docs/research/infinite-evolution/first-spark/index.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
const fixture=Function('document','window','Image','location','navigator','localStorage','performance','requestAnimationFrame','setTimeout','clearTimeout','Audio',code);
async function run(lang,hash='',storage='blocked',size=390,art=true){
 let downloaded=false,nodes={},frame,events={},saved=null,stamp=0;
 function add(k,f){events[k]=f}
 function el(k){
  const props={tagName:k.toUpperCase(),kids:[],attrs:{},addEventListener:add,setAttribute(k,v){this.attrs[k]=v},focus(){},select(){},click(){if(k==='a'){assert(this.href.startsWith('data:application/json'));downloaded=true;return}this.onclick({target:this})},append(k){this.kids.push(k)},replaceChildren(){this.kids=[]},showModal(){this.open=true},close(){this.open=false}};
  if(k==='canvas')return Object.assign(createCanvas(720,1220),{...props,setPointerCapture(){},getBoundingClientRect(){return {width:size,height:size*1220/720,top:0,left:0}}});
  Object.defineProperty(props,'children',{get:()=>props.kids});return props
 }
 const $=id=>nodes[id]||=el(id==='field'?'canvas':'button'),doc={documentElement:{},getElementById:$,createElement:el,addEventListener:add};
 const win={addEventListener:add,matchMedia:()=>({matches:lang==='fr'})};
 const ls={getItem(k){assert.equal(k,'game.omega.ix.spark.1');if(storage==='blocked')throw Error('blocked');return storage==='bad'?'bad':saved},setItem(k,v){assert.notEqual(storage,'bad');if(storage==='full')throw Error('quota');saved=v}};
 const loc={search:'?lang='+lang+'&film=1',protocol:'file:',hash};
 const sound=class {pause(){} play(){return Promise.reject(Error())}};
 fixture(doc,win,art?Image:class{set src(_) {this.onerror()}},loc,{language:lang,deviceMemory:2},ls,{now:()=>stamp},f=>frame=f,()=>0,()=>{},sound);
 for(let i=0;!frame&&i<60;i++)await new Promise(r=>setTimeout(r,10));
 assert(frame);
 function tick(n,dt=91){for(let j=0;j<n;j++){stamp+=dt;frame(stamp);if(j%15===0)$('field').getContext('2d').getImageData(0,0,1,1)}}
 function send(k,x,y){events['pointer'+k]({button:0,pointerId:1,clientX:x*size/720,clientY:y*size/720,pointerType:lang==='fr'?'touch':'mouse',preventDefault(){}})}
 function key(k,key){events['key'+k]({key,target:$('field'),preventDefault(){}})}
 function tap(x,y){send('down',x,y);send('up',x,y);tick(28)}
 const all=z=>[z,...z.kids.flatMap(all)];
 const items=()=>all($('panel').open?$('page'):$('actions'));
 function action(re){let list=items(),z=list.find(z=>z.tagName==='BUTTON'&&z.textContent&&re.test(z.textContent));assert(z,JSON.stringify(list.map(z=>z.textContent)));z.click()}
 const hashchange=hash=>{loc.hash=hash;events.hashchange()};
 tick(1);
 return {$,key,send,tap,tick,items,action,hashchange,save:()=>saved,downloaded:()=>downloaded}
}
 const locators=process.argv.includes('--samples');
 // Isolate native graphics resources of each simulated device.
 const part=process.env.SPARK_CASE;
 if(!part){
  for(const id of ['a','b','bad','full','d'])require('node:child_process').execFileSync(process.execPath,[__filename,...process.argv.slice(2)],{stdio:'inherit',env:{...process.env,SPARK_CASE:id}});
  console.log('Offline inline IX, native Canvas + event shim · EN / FR, touch / mouse / keyboard, pause, pilot 5, match, retry, export, link, quota, corruption, rescue and transfer OK');
  process.exit(0)
 }
 function still(r,tag){if(locators)fs.writeFileSync(tag+'.jpg',r.$('field').toBuffer('image/jpeg',90))}
 (async()=>{
 if(part==='a'){
 const a=await run('en','','available',420);still(a,'start');
 a.send('down',582,450);a.send('cancel',582,450);a.tick(2);assert(!a.save());
 a.send('down',580,441);a.send('move',582,450);a.tick(1);still(a,'aim');a.send('up',582,450);
 assert.equal(a.save(),film.code);a.tick(33);still(a,'live');
 a.key('down','p');a.tick(90);assert.equal(a.$('panel').open,true);a.action(/^Continue/);a.tick(87);
 assert.equal(a.$('status').textContent,'Hearts 6 / 6');still(a,'end');
 a.action(/Fly as #5/);a.tick(24);assert.match(a.$('status').textContent,/Reproduce/);still(a,'practice');
 a.action(/^Parent$/);a.tick(50);assert.equal(a.$('status').textContent,'Try another curve');a.action(/Try again/);
 a.tap(198.4,388.9);a.tick(50);assert.equal(a.$('status').textContent,'Matched');
 a.action(/^Done/);a.$('notes').click();assert.match(a.items().map(x=>x.textContent).join(' '),/Pilot 5 caught 2/);a.action(/^Back/);
 a.action(/^Share/);
 const url=new URL(a.items().find(x=>x.tagName==='INPUT').value);assert.equal(url.hash,film.code);
 a.action(/^Back/);a.action(/^Retry/);a.key('down','ArrowUp');a.key('down','ArrowLeft');a.key('down',' ');a.tick(135);
 assert.notEqual(a.save(),film.code);a.hashchange(url.hash);
 a.action(/Watch/);a.tick(126);assert.equal(a.$('status').textContent,'Hearts 6 / 6');a.action(/Back to play/);
 a.$('help').click();a.action(/^Playtest/);a.action(/Save notes/);assert(a.downloaded());
 a.action(/Back/);a.action(/Continue/);a.hashchange('#ix.error');a.tick(2);
 assert.match(a.$('notice').textContent,/Invalid/);
 }
 if(part==='b'){
 const b=await run('fr','','blocked',330);b.action(/Regarder/);b.tick(110);
 assert.equal(b.$('status').textContent,'Cœurs 6 / 6');b.action(/Retour/);
 b.$('sound').click();b.tap(582,450);b.tick(88);assert.equal(b.$('status').textContent,'Cœurs 6 / 6');
 b.action(/Partager/);assert.match(b.items().find(x=>x.tagName==='INPUT').value,/lang=fr/);
 b.action(/^Retour/);b.$('lang').click();assert.match(b.$('mini').textContent,/First Spark/);
 }
 for(const storage of ['bad','full'])if(part===storage){
  const c=await run('en','',storage,320);c.tap(582,450);c.tick(92);assert(!c.save());
  assert.equal(c.$('status').textContent,'Hearts 6 / 6');c.$('help').click();assert.match(c.items().map(x=>x.textContent).join(' '),/Storage unavailable/)
 }
 if(part==='d'){
 const d=await run('en','','available',370);
 d.tap(254,842);d.tick(100);assert.equal(d.$('status').textContent,'Hearts 5 / 6');
 d.action(/Change shot/);d.action(/Find a win/);d.tap(360,964);d.tick(100);assert.equal(d.save(),film.code);
 assert.equal(d.$('status').textContent,'Hearts 6 / 6');d.action(/New star/);
 d.tap(327,388);assert.deepEqual(F.unpack(d.save()).initial,F.unpack(film.code).brain);
 }
 console.log(part,'ok')
})().catch(e=>{console.error(String(e).slice(0,300),e.stack?.slice(-460));process.exitCode=1})
