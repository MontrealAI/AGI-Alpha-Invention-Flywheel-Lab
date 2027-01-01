// Isolated event and rendering test of the shipped HTML. This is not a browser.
const {createCanvas,Image}=require('@napi-rs/canvas'),fs=require('node:fs'),assert=require('node:assert/strict');
fs.mkdirSync('../../work',{recursive:true});
const html=fs.readFileSync('../../docs/research/infinite-evolution/singularity/index.html','utf8');
let code=html.split('<script>')[1].split('</script>')[0];
const fixture=Function('document','window','Image','location','navigator','localStorage','performance','requestAnimationFrame','setTimeout','clearTimeout','Audio',code);
let stamp=0;
function run(lang,hash='',storage='blocked',size=390){
 let nodes={},win={},frame,links=[],events={},saved=null;
 function el(k){
  let box={tagName:k.toUpperCase(),kids:[],attrs:{},style:{},setAttribute(k,v){this.attrs[k]=v},focus(){},select(){},click(){if(k==='a')links.push(this);else this.onclick({target:this})},appendChild(k){this.kids.push(k)},showModal(){this.open=true},close(){this.open=false},set innerHTML(v){this.kids=[];this.html=v}};
  if(k==='canvas')box=Object.assign(createCanvas(720,1216),{focus(){},setAttribute(){},setPointerCapture(){},getBoundingClientRect(){return {width:size,height:size*1216/720,top:0,left:0}}});
  return box
 }
 const $=id=>nodes[id]||=el(id==='sky'?'canvas':'button'),doc={documentElement:{},getElementById:$,createElement:el,addEventListener:(k,v)=>events[k]=v};
 win={addEventListener:(k,v)=>events[k]=v,matchMedia:()=>({matches:lang==='fr'})};
 const ls={getItem(k){assert.equal(k,'omega.singularity.v1.completed');if(storage==='blocked')throw Error('blocked');return storage==='bad'?'bad':saved},setItem(k,v){assert.notEqual(storage,'bad');if(storage==='full')throw Error('quota');saved=v}};
 fixture(doc,win,Image,{search:'?lang='+lang+'&sky=4191',hash},{language:lang},ls,{now:()=>stamp},f=>frame=f,()=>0,()=>{},()=>{throw Error('no audio')});
 function tick(n,dt=119){for(let j=0;j<n;j++){stamp+=dt;frame(stamp)}}
 function e(x,y){return {button:0,pointerId:1,clientX:x*size/720,clientY:y*size/720,pointerType:lang==='fr'?'touch':'mouse',preventDefault(){}}}
 function key(key){events.keydown({key,target:$('sky'),preventDefault(){}})}
 function gesture(x,y){
  const cv=$('sky');
  cv.onpointerdown(e(x+25,y-22));cv.onpointermove(e(x,y));tick(1);
  cv.onpointerup(e(x,y));tick(20)
 }
 function snap(tag){fs.writeFileSync('../../work/'+tag+'.jpg',$('sky').toBuffer('image/jpeg',92))}
 function play(){
  for(const [x,y] of [[174,453],[450,660],[203,666],[209,553],[616,733],[280,493]])gesture(x,y);
  key('z');key('ArrowLeft');key(' ');tick(20);assert(!$('finish').hidden);
  return $('live').textContent
 }
 return {$,tick,key,e,gesture,play,snap,links,events,save:()=>saved}
}
(async()=>{
 const a=run('en','','ok',812);
 await new Promise(r=>setTimeout(r,50));a.tick(3);a.snap('begin');
 a.$('sky').onpointerdown(a.e(233,500));a.$('sky').onpointercancel(a.e(233,500));
 a.$('sound').click();a.key('h');assert(a.$('panel').open);a.tick(8);a.$('panel').close();
 let start=performance.now(),end=a.play();a.snap('end');
 const data=a.save();assert(data);
 console.log(end,Math.round(performance.now()-start)+' ms in native canvas');
 a.$('share').click();const link=a.$('url').value;assert(link.includes('#s1.'));console.log('URL',link);
 a.$('panel').kids[1].click();assert(a.links[0].href.startsWith('data:image/png'));
 fs.writeFileSync('../../work/card.png',Buffer.from(a.links[0].href.split(',')[1],'base64'));a.$('panel').close();
 a.$('watch').click();a.tick(131);assert.equal(a.$('live').textContent,end);
 a.$('again').click();assert(a.$('finish').hidden);
 const b=run('fr',new URL(link).hash,'blocked',375);
 await new Promise(r=>setTimeout(r,30));b.tick(1);b.snap('friend');
 const res=b.play();assert.equal(res.split(' ').slice(-3).join(' '),end.split(' ').slice(-3).join(' '));console.log(res);
 b.$('insight').click();b.$('panel').kids[1].click();b.$('panel').kids[3].click();
 assert(b.$('finish').hidden);assert.equal(b.$('panel').open,false);
 console.log('mixed',b.play());b.$('again').click();assert(b.$('finish').hidden);b.tick(2);
 for(const kind of ['bad','full']){
  const d=run('fr','#s1.NOT_A_MATCH',kind);assert(!d.$('toast').hidden);
  assert.equal(res,d.play());assert.equal(d.save(),null)
 }
 console.log('PASS')
})().catch(err=>{console.error(err);process.exitCode=1})
