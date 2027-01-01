// A recorded input sequence in simulation time. No edits to scores, paths or completion flags.
function Premier(D,S,seed=31547){
 const {list,at,TAU,hatch}=D;
 const loop=(c,r,n=36)=>list(n,i=>at(c,i*TAU/n,r));
 const p=loop(hatch,126),demo=D.inspect(p,D.intro(),[]);
 const g=D.imprint(p,demo.hit,1.34,false);
 const s=D.arena(seed,g);s.first=g;D.tick(s,0);
 const frames=[],orbits=[];let target=null,action=null;
 for(let i=0;i<=720;i++){
  let drag=null;
  if(s.ai&&s.ai!==target){
   const a=s.ai;target=a;
   const n=loop(a.c,113);
   action={path:n,release:a.end-.26,from:a.end-1.12};
  }
  if(action&&s.t>=action.from&&!s.over){
   const pct=D.bound((s.t-action.from)/.86,0,1);
   drag=action.path.slice(0,1+Math.floor(pct*(action.path.length-1)));
   if(s.t>=action.release){D.stroke(s,action.path,.86);action=null;drag=null}
  }
  if(i%2===0){
   const z={...s,visible:D.active(s).map(x=>({...x})),traps:D.thorns(s),events:s.events.slice()};
   frames.push({s:z,t:s.t,drag,pick:-1,low:false})
  }
  D.tick(s,1/30)
 }
 const u=S.begin(s);
 for(let j=0;j<120&&!u.done;j++){
  const q=S.sky(u);let stroke=null;
  for(let i=0;i<12&&!stroke;i++){
   const start=q.jewels[(i+u.gen*5)%12];
   const arc=list(32,k=>at(S.C,start.a-.11+k*1.77/31,215+12*Math.sin(k/6)));
   const test=S.sample(arc,q);
   if(!test.error&&S.search(u,arc,q,test))stroke=arc
  }
  if(!stroke){S.tick(u,.6);continue}
  const before={...u};
  if(!S.submit(u,stroke))throw Error('Unsafe flight');
  const active={...u};S.tick(u,1.51);
  orbits.push({before,active,stroke,after:{...u},relay:!!active.flight.plan.joint})
 }
 const feature=Math.max(1,orbits.findIndex(o=>o.relay));
 function solar(i,r,t){
  const o=orbits[i],draw=r<.34;
  const u=draw?{...o.before,guide:false}:r<.88?{...o.active,t:o.active.t+1.44*(r-.34)/.54}:{...o.after,t:o.after.t+(r-.88)*2.2};
  return {u,t,pick:-1,low:false,drag:draw?o.stroke.slice(0,1+Math.floor(r/.34*31)):null}
 }
 function scene(t){
  if(t<2.85)return {t,drag:t<.8?null:p.slice(0,1+Math.floor((t-.8)*35/2.05)),pick:-1,low:false,chapter:0};
  if(t<12.9){
   const x=t<7.7?t-2.85:t<10.15?t-7.7+10.47:t-10.15+21.23;
   return {...frames[Math.min(360,Math.round(x*15))],chapter:t<7.7?1:t<10.15?2:3}
  }
  if(t<16.5)return {...solar(0,(t-12.9)/3.6,t),chapter:4};
  if(t<20.1)return {...solar(feature,(t-16.5)/3.6,t),chapter:5};
  if(t<28.5){
   const x=(t-20.1)/8.4*(orbits.length-feature-1);
   return {...solar(Math.min(orbits.length-1,feature+1+Math.floor(x)),x%1,t),chapter:6}
  }
  return {u:{...u,t:u.t+t-28.5},t,pick:-1,low:false,chapter:t<32.1?7:8}
 }
 return {scene,duration:36,summary:{seed,score:s.me,echo:s.them,steals:s.flips,built:u.built,gen:u.gen,relay:orbits.filter(x=>x.relay).length,feature,code:D.code(seed,s.genes)}}
}
if(typeof module!=='undefined'&&module.exports)module.exports=Premier;

// Bilingual deterministic gameplay cut. The preview and the game use the same renderer.
function Showcase({D,S,stage,wall,sky,L,pic,song,buttons,language,sound,low}){
 const $=id=>document.getElementById(id),film=Premier(D,S),b=stage.getContext('2d'),art=new Image();
 let end=film.duration,elapsed=0,active=!low,prev=null;
 const ready=()=>art.complete&&art.naturalWidth;
 if(location.protocol==='https:')art.src='city.png';
 const label=(t,x,y,size,c,width=654)=>{
  b.font='950 '+size+'px system-ui,sans-serif';b.textAlign='center';b.textBaseline='middle';
  b.strokeStyle='#110622';b.lineWidth=8;b.strokeText(t,x,y,width);b.fillStyle=c;b.fillText(t,x,y,width)
 };
 function draw(t){
  const v=film.scene(t),k=v.chapter;
  const chapters=L(['One little loop.','It learned your move.','Then it split.','Steal it back!','You start. Echo finishes.','Two routes become a relay.','A city grows into orbit.','All the light of a star.','Can you beat my Echo?'],
    ['Une petite boucle.','Il a appris ton geste.','Puis il s’est dédoublé.','Vole son étoile!','Tu commences. Écho termine.','Deux routes, un relais.','La cité gagne l’orbite.','Toute la lumière d’une étoile.','Peux-tu battre mon Écho?']);
  if(k===8&&ready()){
   b.fillStyle='#0e0624';b.fillRect(0,0,720,1120);
   b.drawImage(art,0,0,720,900)
  }else pic.paint(v);
  const y=k===0?815:933;
  const g=b.createLinearGradient(0,y,0,y+105);g.addColorStop(0,'#0b041e00');g.addColorStop(.31,'#110624f9');g.addColorStop(1,'#100623');
  b.fillStyle=g;b.fillRect(0,y,720,1120-y);
  label(chapters[k],360,k===0?892:987,43,'#fff3b2');
  const credit=k===6?L('TIME LAPSE','ACCÉLÉRÉ'):k===8?L('TAP TO PLAY','TOUCHE POUR JOUER'):L('GAMEPLAY  •  DEMO','EN JEU  •  DÉMO');
  label(credit,360,k===0?949:1044,21,'#75fff1');
  b.fillStyle='#ffca55';b.fillRect(0,1112,720*t/end,8)
 }
 function launch(){
  const target=new URL(location.href);target.searchParams.delete('film');target.searchParams.set('lang',L('en','fr'));target.hash=film.summary.code;location.href=target.href
 }
 function refresh(){
  buttons();
  $('pause').textContent=active?'Ⅱ':'▶';
  $('pause').setAttribute('aria-label',active?L('Pause','Pause'):L('Watch','Regarder'));
  $('help').textContent='↗';$('help').setAttribute('aria-label',L('Play this Echo','Jouer contre cet Écho'));
  $('status').textContent=L('Tap to play','Touche pour jouer');
  stage.setAttribute('aria-label',L('Watch the duel. Press Enter to play.','Regarde le duel. Entrée pour jouer.'));
  draw(elapsed)
 }
 const toggle=$('sound').onclick;
 $('sound').onclick=()=>{toggle();if(!active)song.pause();refresh()};
 $('lang').onclick=()=>{language();refresh()};
 $('pause').onclick=()=>{if(elapsed>=end){elapsed=0;song.currentTime=0}active=!active;prev=null;if(!active)song.pause();else if(sound())song.play().catch(()=>{});refresh()};
 $('help').onclick=launch;stage.onclick=launch;
 document.addEventListener('keydown',e=>{if(e.target?.tagName==='BUTTON')return;if(e.key==='Enter')launch();else if(e.key===' '){e.preventDefault();$('pause').click()}});
 document.addEventListener('visibilitychange',()=>{prev=null;if(document.hidden)song.pause();else if(active&&sound())song.play().catch(()=>{})});
 function loop(ts){
  if(active&&!document.hidden&&wall.complete&&sky.complete){
   if(prev!==null)elapsed=Math.min(end,elapsed+(ts-prev)/1000);
   prev=ts;draw(elapsed);
   if(elapsed>=end){active=false;song.pause();refresh()}
  }
  requestAnimationFrame(loop)
 }
 wall.addEventListener('load',()=>draw(elapsed));sky.onload=()=>draw(elapsed);art.onload=()=>draw(elapsed);
 refresh();requestAnimationFrame(loop)
}
