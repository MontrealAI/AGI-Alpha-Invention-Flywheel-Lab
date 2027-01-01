// Interface exercise with a mock canvas, no image or browser assertions.
const fs=require('node:fs'),path=require('node:path');
function smoke(html,lang='en'){
 const registry={},handlers={},no=()=>{},gradient={addColorStop:no};let raf;
 const brush=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,drawImage:no},{get(x,k){return x[k]??no}});
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.complete=true;this.naturalWidth=400;this.events={}}
  set id(k){registry[k]=this} getContext(){return brush} append(a){this.children.push(a)}
  addEventListener(k,f){this.events[k]=f}
  getBoundingClientRect(){return {width:720,height:1120,left:0,top:0}}
  setAttribute(k,v){this[k]=v} focus(){} setPointerCapture(){} close(){this.open=false} showModal(){this.open=true}
  pause(){} play(){return Promise.resolve()} replaceChildren(){this.children=[]}
 }
 const document={getElementById:k=>registry[k]??(registry[k]=new Element(k)),createElement:k=>new Element(k),documentElement:{},addEventListener:(k,f)=>{handlers[k]=f}};
 const window={addEventListener:(k,f)=>handlers[k]=f},location={hash:'',search:'?lang='+lang};
 const testenv={Math:Object.assign(Object.create(Math),{random:()=>.371}),document,window,location,Image:class extends Element{constructor(){super('img')}},navigator:{},matchMedia:()=>({matches:false}),requestAnimationFrame:f=>{raf=f},URLSearchParams:class{get(k){return k==='trial'?'echo':lang}}};
 let js=html.split('<script>')[1].split('</script>')[0].replace('buttons();paint();requestAnimationFrame(anim)','buttons();paint();requestAnimationFrame(anim);return {getS:()=>s,getU:()=>u,getMenu:()=>menu,back,panel,S,D,join,snapshot,shareURL,finish}').replace('(()=>{\n const D=Duel()', 'return (()=>{\n const D=Duel()');
 const app=Function(...Object.keys(testenv),js)(...Object.values(testenv)),p=registry.stage.events;
 const ok=(x,msg)=>{if(!x)throw Error(msg)};let ms=0;
 const pump=n=>{for(let i=0;i<n;i++){ms+=1000/30;raf(ms)}};
 const drag=points=>points.forEach((v,i)=>p[i===0?'pointerdown':i===points.length-1?'pointerup':'pointermove']({pointerId:1,clientX:v.x,clientY:v.y+154,preventDefault:no}));
 const D=app.D,S=app.S;
 pump(3);drag([{x:220,y:40},{x:235,y:34}]);ok(!app.getS(),'false hatch');
 drag(D.list(36,i=>D.at(D.hatch,i*D.TAU/36,128)));
 const s=app.getS();ok(s&&s.ai,'no hatch');pump(15);drag(D.list(35,i=>D.at(s.nodes[4],i*D.TAU/35,95)));ok(s.me>0,'no score');
 handlers.blur();const t=s.t;pump(16);ok(t===s.t&&app.getMenu()==='pause','pause');app.back();
 handlers.keydown({key:'ArrowLeft',preventDefault:no});pump(31);handlers.keydown({key:' ',preventDefault:no});pump(733);
 ok(app.getMenu()==='result','result');
 const findButton=(text,n=registry.content)=>{if(n.textContent===text)return n;for(const c of n.children){const a=findButton(text,c);if(a)return a}};
 const tap=text=>{const button=findButton(text);if(!button?.onclick)throw Error('missing '+text);button.onclick()};
 const L=(en,fr)=>lang==='fr'?fr:en;
 // Reuse the real result sheet. Presenting it again cannot start a new trial.
 const saved={flips:s.flips,extra:s.extra,peak:s.peak,early:s.early};
 const card=()=>registry.content.children[0].children.map(c=>c.textContent).join('|');
 for(const [flips,en,fr] of [[0,'No steals','Aucun vol'],[1,'1 steal','1 vol'],[3,'3 steals','3 vols']]){
  Object.assign(s,{flips,extra:0,peak:1,early:0});app.panel('result');
  ok(card().includes('·   '+L(en,fr)+'   ·'),'steal count '+flips);
  if(flips)ok(card().includes(L('1 catch.','1 prise.')),'single catch')
 }
 s.extra=1;app.panel('result');ok(card().includes(L('1 extra star.','1 étoile de plus.')),'one extra star');
 Object.assign(s,saved);app.panel('result');
 const firstId=s.seed;
 const rematch=L('Rematch','Revanche'),stop=L('Done','Terminer');
 tap(rematch);
 const second=app.getS();ok(second!==s&&second.t===0&&second.seed===firstId&&second.ai.borrowed,'rematch');
 pump(15);drag(D.list(28,i=>D.at(second.nodes[0],i*D.TAU/28,93)));pump(48);
 drag(D.list(28,i=>D.at(second.nodes[6],i*D.TAU/28,93)));pump(688);
 ok(app.getMenu()==='result','second result');
 tap(stop);tap(L('I chose for myself','Mon propre choix'));
 ok(JSON.stringify(registry.content.children).includes('"unprompted":true')||registry.content.children[0].children.some(e=>String(e.textContent).includes('"unprompted":true')),'voluntary classification');
 tap(L('Back to score','Retour au score'));
 tap(L('New sky','Autre ciel'));
 ok(app.getS().seed!==firstId&&app.getS().t===0&&!app.getS().encore,'new sky');
 // A fixed keyboard sweep should teach a real counter. Its points must be earned.
 const sweep=app.getS();pump(12);
 for(let i=0;i<48;i++){
  handlers.keydown({key:String(1+i%9),preventDefault:no});handlers.keydown({key:' ',preventDefault:no});pump(14)
 }
 pump(65);ok(sweep.me>2*sweep.them&&sweep.moves>=9,'learn route');
 tap(rematch);const echo=app.getS();
 ok(echo.encore.shadow.length>0&&echo.best.score===sweep.me&&echo.me===0&&echo.them===0,'reference only');
 const lap=(backwards)=>{
  pump(12);
  for(let i=0;i<48;i++){
   handlers.keydown({key:String(backwards?9-i%9:1+i%9),preventDefault:no});
   handlers.keydown({key:' ',preventDefault:no});pump(14)
  }
  pump(65)
 };
 lap(true);
 ok(echo.cursor>0&&echo.traceScore>0&&!echo.mirror&&echo.me>echo.them&&echo.them>=echo.traceScore,'change of course');
 tap(rematch);
 const third=app.getS();ok(third.encore.book.length===2,'two learned openings');
 lap(false);
 ok(third.reply&&third.readAt>=2.75&&!third.mirror&&app.getMenu()==='result','familiar opening');
 ok(third.best.score===Math.max(sweep.me,echo.me),'best pace retained');
 tap(L('New sky','Autre ciel'));
 ok(!app.getS().best&&!app.getS().encore,'clear shadow');pump(742);
 app.panel('share');ok(registry.outlink.value===app.shareURL(),'share');
 app.join();pump(4);const u=app.getU();
 for(let n=0;n<150&&!u.done;n++){
  const jewel=S.sky(u).jewels[(n*5)%12];
  drag(D.list(27,i=>D.at(S.C,jewel.a-.1+1.6*i/26,214)));pump(u.flight?46:14)
 }
 pump(120);ok(app.getMenu()==='star','star');app.panel('lineage');ok(app.getMenu()==='lineage','history');
 return [lang,s.me,s.them,u.gen,u.built,registry.outlink.value]
}
const game=fs.readFileSync(path.join(__dirname,'../../docs/research/infinite-evolution/index.html'),'utf8');
for(const language of ['en','fr']) console.log(smoke(game,language));
