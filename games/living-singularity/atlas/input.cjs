// Offline test of inline browser logic with a native canvas and a minimal input shim.
// This does not measure real browser speed, sentiment or voluntary rematches.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('node:fs'),assert=require('node:assert/strict');
const {G,A:F}=require('./common.cjs'),film=require('../film.json');
const html=fs.readFileSync(process.env.ATLAS_FILE||'../../../docs/research/infinite-evolution/living-singularity/atlas.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
const fixture=Function('document','window','location','navigator','localStorage','requestAnimationFrame','devicePixelRatio','URL','setTimeout',code);
function run(lang,hash='',storage='ok',size=390,initial=null,query=''){
 let nodes={},frame,events={},saved=storage==='bad'?'unparsed':initial,stamp=100,writes=0,link,exported;
 function add(k,f){events[k]=f}
 function el(k){
  const props={classList:{add(){},remove(){}},tagName:k.toUpperCase(),attrs:{},addEventListener:add,setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this[k]},focus(){},select(){},click(){this.onclick({target:this,detail:1})},showModal(){this.open=true},close(){this.open=false},pause(){},play(){return Promise.reject(Error())}};
  if(k==='a')return {...props,click(){assert.equal(this.download,'OMEGA-X.json')},remove(){}};
  if(k==='canvas')return Object.assign(createCanvas(720,1220),{...props,setPointerCapture(){},getBoundingClientRect(){return {width:size,height:size*1220/720,top:0,left:0}}});return props
 }
 const $=id=>nodes[id]||=el(id==='sky'?'canvas':'button'),doc={body:{appendChild(){}},documentElement:{style:{setProperty(){}}},getElementById:$,createElement:el,addEventListener:add};
 const win={addEventListener:add,matchMedia:()=>({matches:lang==='fr'})};
 const ls={getItem(k){assert.equal(k,'game.omega.x.atlas.v1');if(storage==='blocked')throw Error('blocked');return saved},setItem(k,v){assert.notEqual(storage,'bad');if(storage==='full')throw Error('quota');saved=v;writes++}};
 const loc={search:'?lang='+lang+query,protocol:'file:',hash};
 fixture(doc,win,loc,{clipboard:{writeText:s=>{link=s}}},ls,f=>frame=f,1,{createObjectURL(blob){exported=blob;return 'blob:local'}},()=>{});
 function tick(n,dt=100){for(let i=0;i<n;i++){stamp+=dt;frame(stamp);if(i%12===0){const b=$('sky');b.data();b.width=b.width;global.gc?.()}}}
 function send(k,x,y){events['pointer'+k]({button:0,pointerId:1,clientX:x*size/720,clientY:y*size/720,pointerType:lang==='fr'?'touch':'mouse',preventDefault(){}})}
 function key(k,key){events['key'+k]({key,target:$('sky'),preventDefault(){}})}
 const click=k=>$(k).click();
 const hashchange=hash=>{loc.hash=hash;events.hashchange()};
 tick(1);
 return {$,key,send,tick,click,exportData:async()=>{click('export');return JSON.parse(await exported.text())},hashchange,save:()=>saved,link:()=>link,events,writes:()=>writes}
}

const part=process.env.ATLAS_CASE;
if(!part){
 for(const id of ['en','fr','blocked','full','bad','keys','film','long'])require('node:child_process').execFileSync(process.execPath,['--expose-gc',__filename],{stdio:'inherit',env:{...process.env,ATLAS_CASE:id}});
 console.log('Atlas · passed native canvas and input shim.');process.exit(0)
}
const fr=part==='fr';
const r=run(fr?'fr':'en','',part,fr?343:390,null,part==='keys'?'&map=8&level=expert':part==='film'?'&film=1':'');
const {$,tick,click,send,key}=r;
function check(id,pattern){assert.match($(id).innerHTML,pattern,id+' '+$(id).innerHTML.slice(0,130))}
function result(){assert($('panel').open);check('info',/id="other"/);check('info',/id="retry"/);check('info',/id="choose"/)}
if(part==='keys'){
 check('map',/08 Eclipse/);check('difficulty',/Expert/);
 key('down','ArrowRight');tick(17);key('up','ArrowRight');key('down','m');
 click('pm4');click('pl0');assert($('panel').open);click('close');tick(4);check('map',/08 Eclipse/);
 click('pause');tick(1);const snap=r.save();
 const t=run('fr','','ok',390,snap);t.click('help');assert(t.$('info').innerHTML.includes('Reprendre le vol enregistré'));
 t.click('recover');t.tick(134);assert(t.$('panel').open);t.click('other');assert(t.$('map').innerHTML.includes('Aube'))
}else if(part==='film'){
 assert(!$('watch').hidden);click('watch');tick(145);result();assert.equal(r.writes(),0);
 click('retry');send('down',245,811);tick(12,42);send('move',110,773);tick(10,42);send('up',110,773);tick(150);result();
 const x=F.parse(JSON.parse(r.save()).last);assert.deepEqual(x,F.parse(film.reel));
 assert.equal(JSON.parse(r.save()).bests['0-1'].win,film.result.steps);
 click('other');check('map',/Crown/);click('guide');tick(19);
 let a=F.parse(JSON.parse(r.save()).open);assert.deepEqual(a.m,F.archive(F.run(x)))
}else if(part==='long'){
 click('sl0');click('sm6');check('map',/Hourglass/);
 send('down',360,939);tick(222);send('move',360,872);tick(26);send('up',360,872);tick(76);result();
 const x=F.parse(JSON.parse(r.save()).last);assert(x.rows.at(-1)[0]>504);click('share');assert(r.link().endsWith(F.pack(x)));
 r.hashchange(F.pack(x));click('watch');tick(319);result()
}else{
 check('map',fr?/Aube/:/Dawn/);
 for(let i=1;i<=8;i++){click('skip');check('map',new RegExp(F.maps[i%8].name[+fr]))}
 click('difficulty');check('info',/id="pm7"/);check('info',/id="pl2"/);click('pm1');click('pl2');click('launch');check('map',fr?/Couronne/:/Crown/);check('difficulty',/12 s/);
 click('guide');tick(150);result();click('choose');click('close');result();click('other');check('map',/Cascade/);click('map');click('pl0');click('pm7');click('launch');check('difficulty',/30 s/);
 if(part==='bad'||part==='blocked'||part==='full'){assert.equal(r.writes(),0);if(part==='bad')assert.equal(r.save(),'unparsed')}
 else {
   const v=JSON.parse(r.save());assert.equal(v.map,7);assert.equal(v.level,0);assert(v.bests['1-2']);assert.equal(v.bests['1-0'],undefined);
   const t=run('en','','ok',430,r.save());assert(t.$('map').innerHTML.includes('Eclipse'));assert(t.$('difficulty').innerHTML.includes('Easy'));
   click('language');check('map',fr?/Eclipse/:/Éclipse/);
   click('sm0');click('sl1');click('help');check('info',/21 s/);click('back');key('down','m');click('pm4');click('launch');check('map',fr?/Orchard/:/Verger/)
 }
}
console.log('UI',part,'OK')
