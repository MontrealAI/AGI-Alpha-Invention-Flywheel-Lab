// Exercise the exact inline app with an event shim and native canvas, without a network.
const {createCanvas,Image}=require('@napi-rs/canvas'),fs=require('node:fs'),assert=require('node:assert/strict');
const G=require('./engine')(),F=require('./tape')(G),film=require('./film.json');
const html=fs.readFileSync('../../docs/research/infinite-evolution/star-thief/index.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
const fixture=Function('document','window','Image','location','navigator','localStorage','performance','requestAnimationFrame','setTimeout','clearTimeout','Audio',code);
async function run(lang,hash='',storage='blocked',size=390,art=true){
 let downloaded=false,nodes={},frame,events={},saved=null,stamp=0;
 function add(k,f){events[k]=f}
 function el(k){
  const props={tagName:k.toUpperCase(),kids:[],attrs:{},addEventListener:add,setAttribute(k,v){this.attrs[k]=v},focus(){},select(){},click(){if(k==='a'){assert(this.href.startsWith('data:image/png'));downloaded=true;return}this.onclick({target:this})},append(k){this.kids.push(k)},replaceChildren(){this.kids=[]},showModal(){this.open=true},close(){this.open=false}};
  if(k==='canvas')return Object.assign(createCanvas(720,1216),{...props,setPointerCapture(){},getBoundingClientRect(){return {width:size,height:size*1216/720,top:0,left:0}}});
  return props
 }
 const $=id=>nodes[id]||=el(id==='field'?'canvas':'button'),doc={documentElement:{},getElementById:$,createElement:el,addEventListener:add};
 const win={addEventListener:add,matchMedia:()=>({matches:lang==='fr'})};
 const ls={getItem(k){assert.equal(k,'omega.star-thief.8.1');if(storage==='blocked')throw Error('blocked');return storage==='bad'?'bad':saved},setItem(k,v){assert.notEqual(storage,'bad');if(storage==='full')throw Error('quota');saved=v}};
 const loc={search:'?lang='+lang+'&sky='+film.sky,protocol:'file:',hash};
 const sound=class {pause(){} play(){return Promise.reject(Error())}};
 fixture(doc,win,art?Image:class{set src(_) {this.onerror()}},loc,{language:lang,deviceMemory:2},ls,{now:()=>stamp},f=>frame=f,()=>0,()=>{},sound);
 for(let i=0;!frame&&i<60;i++)await new Promise(r=>setTimeout(r,10));
 assert(frame);
 function tick(n,dt=91){for(let j=0;j<n;j++){stamp+=dt;frame(stamp)}}
 function send(k,x,y){events['pointer'+k]({button:0,pointerId:1,clientX:x*size/720,clientY:y*size/720,pointerType:lang==='fr'?'touch':'mouse',preventDefault(){}})}
 function key(k,key){events['key'+k]({key,target:$('field'),preventDefault(){}})}
 function tap(x,y){send('down',x,y);send('up',x,y);tick(28)}
 const all=z=>[z,...z.kids.flatMap(all)];
 const items=()=>all($('sheet'));
 function action(re){let list=items(),z=list.find(z=>z.tagName==='BUTTON'&&re.test(z.textContent));assert(z,JSON.stringify(list.map(z=>z.textContent)));z.click()}
 const hashchange=hash=>{loc.hash=hash;events.hashchange()};
 tick(1);
 return {$,key,send,tap,tick,items,action,hashchange,save:()=>saved,downloaded:()=>downloaded}
}
(async()=>{
 const a=await run('en','','ok',812);
 a.$('help').click();assert(a.$('panel').open);a.action(/^Continue/);
 a.send('down',217,667);a.send('cancel',214,633);
 a.$('sound').click();a.$('language').click();a.$('language').click();
 a.key('down','ArrowUp');a.tick(3);a.key('up','ArrowUp');a.tick(21);
 a.send('down',115,336);a.send('move',105,186);a.tick(17);a.send('up',105,186);a.tick(26);
 for(let i=0;i<10&&!a.$('panel').open;i++)a.tap(628-i*33,250+i*62);
 assert(a.$('panel').open);const q=F.unpack(a.save());assert(q&&F.replay(q).done);
 a.action(/Send this/);a.action(/Save scorecard/);assert(a.downloaded());
 const u=a.items().find(z=>z.tagName==='INPUT').value;let parsed=F.unpack(new URL(u).hash);assert(parsed.fork);assert.deepEqual(q.steps,parsed.steps);
 a.action(/^Back/);a.action(/Rewind/);a.tick(10);
 assert(!a.$('branchBar').hidden);a.$('watch').click();a.tick(250);assert(a.$('panel').open);
 a.action(/Play from/);a.hashchange(film.lost);a.$('watch').click();a.tick(50);assert(a.items().some(z=>z.textContent?.includes('5 – 9')));
 a.hashchange(film.won);a.$('watch').click();a.tick(76);assert(a.items().some(z=>z.textContent?.includes('8 – 7')));
 assert.equal(a.save(),F.pack(q));console.log('Mouse, keyboard, cancel, local save, share, fork, same-tab replay, two film scores OK');
 for(let mode of ['blocked','bad','full']){
  const b=await run('fr',new URL(u).hash,mode,360,mode!=='blocked');
  b.$('origin').click();b.send('down',610,360);b.tick(310);assert(b.$('panel').open);
  b.action(/Reculer/);b.tick(2);assert(!b.$('branchBar').hidden);b.send('down',480,205);b.tick(310);
  b.action(/Revanche/);b.tap(230,775);assert.equal(b.save(),null);
  b.$('movie').click();b.action(/Rejouer le moment/);b.$('watch').click();b.tick(58);assert(b.items().some(z=>z.textContent?.includes('5 – 9')));
  console.log('FR touch, inherited rematch, storage '+mode+', background '+(mode!=='blocked')+' OK')
 }
})().catch(e=>{console.error(e);process.exitCode=1});
