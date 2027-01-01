const $=id=>document.getElementById(id),canvas=$('stage'),b=canvas.getContext('2d'),A=Studio(b);
const {pt,d,angle,T,sweep,clip,rng}=Orbit,{PI,sin,cos,min,max,abs,round}=Math;
const query=new URLSearchParams(location.search),vault=Vault.open(),music=$('score');
let s=vault.state||Sky.start(),fr=(query.get('lang')||navigator.language).startsWith('fr');
let low=matchMedia('(prefers-reduced-motion: reduce)').matches,quiet=false,policy='auto',ac;
const L=(a,b)=>fr?b:a,home='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/';
const titles=()=>L(['First seed','Scout','The garden','Laboratory','Sky city','Stellar gate','First star'],['La graine','Exploration','Le jardin','Laboratoire','Cité du ciel','Porte stellaire','Première étoile']);
const name=k=>L({seed:'First orbit',scout:'Scout',weave:'Weaver',grow:'Gardener',guard:'Guardian',sun:'Star maker'},{seed:'Première boucle',scout:'Éclaireur',weave:'Tisserand',grow:'Jardinier',guard:'Gardien',sun:'Allumeur d’étoile'})[k];
let t=0,phase=0,w,h,unit,ratio,drag=null,flight=null,focus=0,msg='',until=0,ghost=null,happy=0,miss=0,bloom=null,particles=[],sparks=[],lastStep=0,keyboard=null,sign=1,failures=0;
let hero=pt({x:400,y:386},PI*.83,174),pupil={x:400,y:370},last=0;
function resize(){
 let W=innerWidth,H=innerHeight;ratio=min(devicePixelRatio||1,low?1:1.8,Math.sqrt(3100000/W/H));canvas.width=round(W*ratio);canvas.height=round(H*ratio);
 unit=min(W/800,H/830);w=W/unit;h=H/unit;b.setTransform(unit*ratio,0,0,unit*ratio,(w/2-400)*ratio*unit,(h/2-400)*ratio*unit);
 b.lineCap='round';b.lineJoin='round'
}
function unlock(){
 if(quiet)return;
 try{
  if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)()}
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  if(!music.src)music.src='data:audio/mpeg;base64,@leaf.mp3@';
  if(music.paused&&!document.hidden&&!$('sheet').open){music.volume=.28;music.play().catch(()=>{})}
 }catch{}
}
function sound(k){
 if(!ac||quiet)return;
 const voices={take:[370,640,.105],ready:[630,920,.14],lift:[535,1360,.32],birth:[430,1780,.54],fail:[318,155,.26],sun:[220,1760,1.7]};
 const [a,z,len]=voices[k];
 try{const o=ac.createOscillator(),g=ac.createGain(),now=ac.currentTime;
 o.type=k==='fail'?'triangle':'sine';o.frequency.setValueAtTime(a,now);o.frequency.exponentialRampToValueAtTime(z,now+len);
 g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(.07,now+.012);g.gain.exponentialRampToValueAtTime(.0001,now+len);
 o.connect(g).connect(ac.destination);o.start();o.stop(now+len+.01)}catch{}
}
const icon=(paths)=>'<svg viewBox="0 0 24 24"><path d="'+paths+'"/></svg>';
function label(id,v){$(id).ariaLabel=v;$(id).title=v}
function help(c){
 if(!s.age)return L('Draw a circle around the golden seed.','Trace un cercle autour de la graine dorée.');
 if(s.age===1)return L('Look where your pupil is flying.','Regarde où vole ton élève.');
 if(s.age===2)return L('Draw half. Lift.','Trace un demi-cercle. Lève le doigt.');
 if(s.age===6)return L('Your star is awake.','Ton étoile brille.');
 if(c.spin)return L((c.spin>0?'Clockwise ↻':'Counterclockwise ↺')+' · '+(c.spin===sign?'Follow the arrows':'↑ to reverse'),(c.spin>0?'Sens horaire ↻':'Sens antihoraire ↺')+' · '+(c.spin===sign?'Suis les flèches':'↑ pour inverser'));
 return L('Catch '+c.need+' ◆ · Leave × outside'+(c.duo?' · Half an orbit':''),'Attrape '+c.need+' ◆ · Évite le ×'+(c.duo?' · Demi-cercle':''))
}
function current(){const nodes=Sky.map(s,t);return nodes[focus%nodes.length]}
function chrome(){
 document.documentElement.lang=fr?'fr-CA':'en';document.title=L('The First Star Ω','La première étoile Ω');
 $('lang').textContent=fr?'EN':'FR';$('lang').ariaLabel=fr?'English':'Français';
 $('age').innerHTML=s.age&&s.age<6?'<b>'+titles()[s.age]+'</b><small>'+('✦'.repeat(s.age)+'·'.repeat(6-s.age))+'</small>':'';
 $('sound').innerHTML=icon('M3 9H7L12 5V19L7 15H3Z '+(quiet?'M16 9L22 15M22 9L16 15':'M16 8Q20 12 16 16M19 5Q26 12 19 19'));
 label('sound',quiet?L('Sound on','Activer le son'):L('Mute','Couper le son'));label('pause',L('Pause','Pause'));label('help',L('How to fly','Comment voler'));label('lens',L('Lineage and strategy','Lignée et stratégie'));label('stage',document.title);
 $('goal').textContent=help(current())+L(' Hold space to fly. Release to pass. Arrows select a light.',' Maintiens la barre d’espace pour voler. Relâche-la pour passer le relais. Choisis une lumière avec les flèches.');
 $('status').textContent=vault.ok?'':vault.reason==='conflict'?L('Other tab · export','Autre onglet · exporte'):L('Session only · export','Mode temporaire · exporte');
 $('end').hidden=s.age!==6;
 $('end').querySelector('h1').textContent=s.world===1?L('The first star','La première étoile'):L('Star ','Étoile ')+s.world;
 $('end').querySelector('p').textContent=L('One gesture. '+s.family.length+' minds.','Un geste. '+s.family.length+' intelligences.');
 $('tree').textContent=L('See my lineage','Voir ma lignée');$('beyond').textContent=L('Fly beyond','Aller plus loin');
 $('resume').textContent=L('Resume','Reprendre')
}
function hint(text,seconds=2){msg=text;until=t+seconds}
function burst(p,c,n=42){
 const R=rng(s.log.length*1301+round(t*100));for(let i=0;i<(low?5:n);i++){
  const a=R()*T,v=70+R()*260;
  particles.push({x:p.x,y:p.y,vx:v*cos(a),vy:v*sin(a),age:0,life:.64+R()*.76,c:i%2?c:A.cream,r:2+R()*8,k:i%5})
 }
}
function begin(q,c,id){
 if(!c||drag||flight||s.age===6||$('sheet').open)return;
 if(s.age===1){launchScout();return}
 if(d(c,q)<.27*c.r){hint(help(c));return}
 unlock();sound('take');msg='';ghost=null;drag={p:[q],c,at:t,id,ready:false};hero=q
}
function add(q){
 if(!drag||d(q,drag.p.at(-1))<2.3)return;
 const {p,c}=drag;
 if(p.length>=242)drag.p=p.filter((v,i)=>i%2===0);
 drag.p.push(q);hero=q;
 let g=Orbit.sense(drag.p,c,s.age?'relay':'magnet');
 const ready=!g.error&&(g.full?!c.duo:true);
 if(ready&&!drag.ready){sound('ready');burst(drag.p[0],A.gold,7)}
 drag.ready=ready
}
function reject(reason,c,p){
 sound('fail');miss=t+.68;failures++;ghost={p,at:t};
 hint(({spin:L('The rival knows that turn. Reverse it! ↑','Ton rival connaît ce virage. Inverse-le! ↑'),half:L('Pass it on. Lift halfway.','Passe le relais à mi-chemin.'),short:help(c),wide:L('Stay near the dotted ring.','Suis les pointillés.'),fruit:L('Enclose the turquoise diamonds.','Entoure les losanges turquoise.'),red:L('Leave × outside. Try the other side.','Laisse le × dehors. Essaie l’autre côté.')})[reason]||help(c),3)
}
function end(){
 if(!drag)return;
 const {c,p,at}=drag;drag=null;keyboard=null;
 const h=Sky.result(s,c,p,t-at,policy);
 if(h.error){reject(h.error,c,h.path||p);return}
 if(h.joint)launch(h,p);else settle(h)
}
function launch(h,p){
 sound('lift');const seg=h.route,who=s.family[h.child.parent-1];
 flight={h,p,at:t,from:pupil,duration:low?.59:(h.auto?1.75:clip(.62+who.tempo*.28,.85,1.16)),seg};
 hint(h.auto?L('A new orbit','Une nouvelle boucle'):'',1.5)
}
function launchScout(){
 const c=Sky.map(s,t)[0],h=Sky.result(s,c,[],1,policy);
 if(h.error){reject(h.error,c,h.path||[]);return}
 launch(h,[])
}
function settle(hh){
 if(!Sky.commit(s,hh))return;
 const c=hh.c;vault.write(s);happy=t+1.22;phase=t;failures=0;focus=0;ghost=null;flight=null;
 sound(s.age===6?'sun':'birth');burst(c,A.gold,s.age===6?140:52);burst(c,A.violet);
 bloom={path:hh.path,c,at:t};pupil={x:c.x,y:c.y};
 chrome();
 if(s.age===1)hint('',1);
 else if(s.age===2)hint(help(current()),5);
 else if(s.age===6)hint('');
 else hint((hh.saved?L('Shield  ·  ','Bouclier  ·  '):'')+(hh.joint?L('Together','Ensemble'):name(c.type))+'   +'+hh.price+' $',1.5)
}
function point(e){return {x:(e.clientX-innerWidth/2)/unit+400,y:(e.clientY-innerHeight/2)/unit+400}}
function choose(q){
 const nodes=Sky.map(s,t);return nodes.sort((a,b)=>abs(d(a,q)-a.r)-abs(d(b,q)-b.r))[0]
}
canvas.onpointerdown=e=>{
 if(e.button||!e.isPrimary||drag||flight)return;
 const q=point(e);canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);unlock();begin(q,choose(q),e.pointerId)
};
canvas.onpointermove=e=>{if(drag&&e.pointerId===drag.id){for(const x of e.getCoalescedEvents?.()||[])add(point(x));add(point(e))}};
canvas.onpointerup=e=>{if(drag&&e.pointerId===drag.id){add(point(e));end()}};
function cancel(){if(drag){drag=null;keyboard=null;hint(help(current()))}}
canvas.onpointercancel=cancel;canvas.onlostpointercapture=cancel;
function direction(c){return c.red.length?c.safe-PI/2*sign:PI*.83}
function keydown(e){
 if($('sheet').open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'||e.key.toLowerCase()==='p'){show('pause');return}
 if(e.key==='?'){show('guide');return}
 if(e.key.toLowerCase()==='o'){show('lineage');return}
 if(document.activeElement?.tagName==='BUTTON'&&[' ','Enter'].includes(e.key))return;
 if(!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp',' ','Enter'].includes(e.key))return;
 e.preventDefault();if(e.repeat||s.age===6||flight||drag)return;
 canvas.focus();unlock();
 const nodes=Sky.map(s,t);
 if(e.key.startsWith('Arrow')){
  if(e.key==='ArrowUp'||e.key==='ArrowDown')sign=-sign;else focus=(focus+(e.key==='ArrowRight'?1:-1)+nodes.length)%nodes.length;
  const c=current();hero=pt(c,direction(c),c.r);hint(help(c));$('goal').textContent=name(c.type)+' · '+help(c);return
 }
 const c=current(),a=direction(c);
 begin(pt(c,a,c.r),c,'key');
 if(drag)keyboard={a,start:t,lim:e.key==='Enter'&&s.age?.5:1}
}
function keyup(e){if(e.code==='Space'&&keyboard&&drag){if(t-keyboard.start<.16){keyboard.lim=s.age?.5:1;return}end()}}
addEventListener('keydown',keydown);addEventListener('keyup',keyup);
function tick(dt){
 if($('sheet').open||document.hidden)return;
 t+=dt;
 if(keyboard&&drag){
  const k=keyboard,c=drag.c,f=min(k.lim,(t-k.start)/2.25);
  add(pt(c,k.a+sign*T*f,c.r));if(f>=k.lim)end()
 }
 if(!flight&&s.age===1&&t-phase>1.55)launchScout();
 if(flight){
  const f=flight,z=(t-f.at)/f.duration;
  if(z>=1)settle(f.h);
  else{
   const a=f.seg[0],k=clip(z*4,0,1),i=max(0,Math.floor((z-.25)/.75*(f.seg.length-1)));
   pupil=k<1?{x:f.from.x*(1-k)+a.x*k,y:f.from.y*(1-k)+a.y*k-44*sin(k*PI)}:f.seg[i];f.step=i;
  }
 }else if(s.family.length){
  const c=drag?.c||current(),a=c?direction(c):0;
  let q=s.age===6?pt({x:400,y:288},-t*.51,187):drag?.ready?drag.p.at(-1):
   s.age===1?{x:hero.x*.42+400*.58,y:hero.y*.42+350*.58}:pt(c,c.duo?a+PI:a+2,c.r);
  if(s.age===1&&t-phase<.55)q={x:400,y:362};
  const v=1-Math.exp(-dt*(drag?10:4.4));pupil={x:pupil.x+(q.x-pupil.x)*v,y:pupil.y+(q.y-pupil.y)*v}
 }
 if(!drag&&s.age!==1){
  const c=current(),q=s.age===6?pt({x:400,y:288},-t*.51+PI,187):pt(c,c.spin&&c.spin!==sign?c.safe-PI/2*c.spin:direction(c),c.r);
  const v=1-Math.exp(-dt*5);hero={x:hero.x+(q.x-hero.x)*v,y:hero.y+(q.y-hero.y)*v}
 }
 for(const p of particles){p.age+=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;p.vx*=Math.exp(-dt*2);p.vy=p.vy*Math.exp(-dt*2)+dt*71}
 particles=particles.filter(p=>p.age<p.life);
 if(!low&&(flight||drag))sparks.push({p:flight?pupil:hero,at:t,c:flight?A.mint:A.gold});
 sparks=sparks.filter(p=>t-p.at<.39);
 let note=t<until?msg:'';
 if(!note&&!drag&&!flight&&s.age!==6&&t-phase>(s.age===0?4:1.8))note=help(current());
 if(drag?.ready)note=drag.c.duo||s.age&&!Orbit.sense(drag.p,drag.c).full?L('Lift to pass','Lève le doigt'):L('Release','Relâche');
 if($('notice').textContent!==note)$('notice').textContent=note
}
// A free-flying descendant tests a possible loop over the other islands.
let probe;
function prospect(nodes,m){
 if(s.age<3||s.age>4||drag||flight||low||nodes.length<2)return;
 const index=(focus+1+Math.floor((t-phase)/4))%nodes.length,c=nodes[index];
 const g=s.family.at(-1),mate=s.family[0],key=c.id+':'+g.id;
 if(!probe||probe.key!==key){
  const alt=School.plan(c,[],g,mate,s.seed+g.id+c.i,5+s.research);
  probe={key,c,alt}
 }
 const path=probe.alt.route.map(q=>({x:q.x+c.x-probe.c.x,y:q.y+c.y-probe.c.y}));
 const step=Math.floor((t-phase)%4/4*(path.length-1));
 b.globalAlpha=.65;
 A.line(path.slice(max(0,step-14),step+1),probe.alt.error?A.rose:A.mint,3);
 A.robot(path[step],16,m,2,probe.alt.error?-1:0,0,-1);
 b.globalAlpha=1
}
function render(){
 b.clearRect(400-w/2-2,400-h/2-2,w+4,h+4);
 const m=low?0:t;b.globalAlpha=1;A.sky(s,m,w,h,low);
 if(s.age===6){
  const center={x:400,y:288},radius=clip((t-phase)*118,8,104);
  A.solar(400,288,radius,m);
  const count=min(s.family.length,26);
  const links=s.family.slice(0,count).map((n,i)=>pt(center,i*T/count+m*.14,232));
  for(const n of s.family.slice(0,count)){
   if(n.parent)A.line([links[n.parent-1],links[n.id-1]],'#ffefae75',1.6);
   if(n.mate)A.line([links[n.mate-1],links[n.id-1]],'#74fff42e',1.2)
  }
  for(let i=0;i<count;i++){
   const a=i*T/count+m*.14,q=pt(center,a,232);
   const n=s.family[i];A.line(n.ring.map((r,j)=>pt(q,T*j/16,r*19)),i?A.mint:A.gold,2,true);
   A.star(q.x,q.y,6,A.cream);
  }
  if(!low&&t-phase<2)A.glow(400,288,530,A.gold)
 }else{
  const nodes=Sky.map(s,t);
  prospect(nodes,m);
  for(const n of nodes){
   if(n.duo&&s.age===1)continue;
   const hot=drag?.c.id===n.id||flight?.h.c.id===n.id,c=hot?drag?.c||flight.h.c:n;
   A.jewel(c,m,hot,n.id===nodes[focus%nodes.length].id)
  }
 }
 if(ghost&&t-ghost.at<1.1){b.globalAlpha=.7*(1-(t-ghost.at)/1.1);A.line(ghost.p,A.rose,6);b.globalAlpha=1}
 if(bloom&&t-bloom.at<1){
  const v=t-bloom.at,c=bloom.c;b.globalAlpha=(1-v)*.84;
  A.obj(c.x,c.y,1+(low?0:v*.45),0,()=>{A.trail(bloom.path.map(p=>({x:p.x-c.x,y:p.y-c.y})),A.gold,low)});
  b.globalAlpha=1;A.glow(c.x,c.y,190*(1-v),A.violet)
 }
 if(drag){
  A.trail(drag.p,A.gold,low);
  const a=drag.p[0];A.glow(a.x,a.y,28,A.gold);A.oval(a.x,a.y,11,11,null,A.cream,3)
 }
 if(flight){
  const f=flight;
  if(f.p.length)A.trail(f.p,A.gold,low);
  if(f.h.auto){const c=f.h.c,n=s.family[f.h.child.parent-1];b.setLineDash([4,6]);A.line(n.ring.map((r,i)=>pt(c,T*i/16,r*c.r)),A.gold+'b3',2,true);b.setLineDash([])}
  const piece=f.seg.slice(0,(f.step||0)+1);
  if(f.h.c.final){const cut=Math.floor(.58*f.seg.length);A.trail(piece.slice(0,cut+1),A.violet,low);A.trail(piece.slice(cut),A.mint,low);if(piece.length>cut)A.robot(piece[cut],22,m,2,1)}
  else A.trail(piece,A.mint,low)
 }
 for(const x of sparks){b.globalAlpha=1-(t-x.at)/.39;A.star(x.p.x+sin(x.at*37)*10,x.p.y+cos(x.at*23)*10,4,x.c)}
 for(const p of particles){b.globalAlpha=1-p.age/p.life;if(p.k)A.star(p.x,p.y,p.r,p.c,p.age*2);else A.fan(p.x,p.y,p.r*.085,p.age*3,p.c)}
 b.globalAlpha=1;
 const fly=!!drag,face=hero.x<400?1:-1,y=sin(3*m)*4;
 const head={x:hero.x,y:hero.y+(fly?0:y)};
 A.robot(head,fly?25:s.age===0?49:s.age===6?40:34,m,0,t<.48||miss>t?-1:happy>t?1:0,face*.13,face);
 if(s.family.length){
  const born=s.age===1?clip((t-phase)*2.8,.1,1):1;
  A.robot({x:pupil.x,y:pupil.y+(flight?0:-y)},born*(s.age===1?28:23),m+.57,1,happy>t?1:0,-.13,hero.x<pupil.x?-1:1)
 }
}
function frame(now){
 const dt=last?min(.08,(now-last)/1000):.016;
 if(!last||!low||dt>=.032){last=now;if(!$('sheet').open&&!document.hidden){tick(dt);render()}}
 requestAnimationFrame(frame)
}
function download(name,content,type){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000)
}
function show(page){
 cancel();music.pause();const box=$('sheet'),pane=$('pane');
 if(!box.open)box.showModal();
 const btn=(id,text)=>'<button id="'+id+'">'+text+'</button>';
 const header=x=>'<h2>'+x+'</h2>',row=(...a)=>'<div class="row">'+a.join('')+'</div>',para=x=>'<p>'+x+'</p>';
 const guide=btn('guide',L('How to fly','Comment voler')),tree=btn('lineage',L('My lineage','Ma lignée')),options=btn('options',L('Options & saves','Options et parties'));
 const disclaimer='<small>'+L('All $ points and SOV are fictional, nonredeemable and confer no rights.','Les points $ et les SOV sont fictifs, non échangeables et sans aucun droit financier.')+'</small>';
 let html='';
 if(page==='guide'){
  html=header(L('Fly with Luma','Vole avec Luma'))+
  '<svg viewBox="0 0 380 120" width="100%"><g stroke="#ffd56a" stroke-width="5" fill="none" stroke-linecap="round"><circle cx="62" cy="60" r="39"/><path d="M151 60a39 39 0 0 1 78 0M277 60a39 39 0 0 1 78 0"/><path stroke="#65ffea" d="M355 60a39 39 0 0 1-78 0"/></g><g fill="#ffe088" font-size="32" text-anchor="middle"><text x="62" y="71">✦</text><text x="190" y="71">✦</text><text x="316" y="71">✦</text></g></svg>'+
  para(L('1. Drag around the gold seed. Come back to your starting point and lift. Your first pupil hatches.','1. Fais le tour de la graine dorée. Reviens au départ et lève le doigt. Ton premier élève prend vie.'))+
  para(L('2. Watch the pupil stretch your loop to catch a distant diamond. On a two-colour ring, draw the gold half and let go. Your pupil finds the way back.','2. Ton élève étire la boucle pour attraper un losange éloigné. Sur un cercle bicolore, trace la moitié dorée et relâche. Ton élève trouve le chemin du retour.'))+
  para(L('3. Enclose turquoise diamonds. Keep the pink × outside. It learns your last two routes. Change sides or pinch your arc inward. Two islands power each crossing. At least one needs a duet.','3. Entoure les losanges turquoise. Évite le × rose. Il apprend tes deux derniers trajets. Change de côté ou resserre ta courbe. Deux îles ouvrent le passage, dont au moins une en duo.'))+
  para(L('Keyboard · ← → select a ring. ↑ ↓ reverse. Hold Space to fly and release to pass. Tap Enter for a guided orbit. P pauses. O opens the family.','Clavier · ← → pour choisir et ↑ ↓ pour inverser. Maintiens la barre d’espace pour voler et relâche-la pour passer le relais. Entrée pour le vol guidé. P pour la pause. O pour la lignée.'))+row(tree,options)
 }else if(page==='lineage'){
  html=header(L('Your orbit lives on','Ta boucle prend vie'))+para(L('World ','Monde ')+s.world+' · '+s.cash+' $ '+L('held','en réserve')+' · '+s.spent+' $ '+L('invested','investis'))+
  para(L('Search','Recherche')+' × '+(5+s.research)+' · '+L('Shields','Boucliers')+' × '+s.shield+' · '+L('Buyer pool','Fonds des acheteurs')+' '+s.bank+' $')+
  '<label>'+L('After the next discovery','Après la prochaine découverte')+' <select id="policy">'+['auto','learn','guard','keep'].map((v,i)=>'<option value="'+v+'" '+(policy===v?'selected':'')+'>'+L(['Balance','Search · $2','Shield · $3','Save it all'],['Équilibre','Recherche · 2 $','Bouclier · 3 $','Tout garder'])[i]+'</option>').join('')+'</select></label>'+
  para(L('Search buys an extra route per flight. Two upgrades reveal gold diamonds worth an extra $4. A shield absorbs one red trap and salvages $3. New skies reset tools. Savings stay with you.','La recherche ajoute un essai par vol. Deux améliorations révèlent des losanges dorés qui rapportent 4 $ de plus. Un bouclier absorbe un piège rouge et récupère 3 $. Les outils changent à chaque ciel. Tu gardes tes économies.'))+disclaimer+
  '<h3>'+L('From the first orbit','Depuis la première boucle')+'</h3>';
  if(!s.log.length)html+=para(help(current()));
  s.family.forEach((n,i)=>{
   const l=s.log[i],how=L(['Rotate','Stretch','Tilt','Cross two outlines','Bend toward light','Trim the arc'],['Rotation','Étirement','Inclinaison','Croisement','Virage vers la lumière','Arc resserré']);
   const paths=g=>g.ring.map((r,i)=>{const q=pt({x:45,y:45},T*i/16,r*28);return q.x.toFixed(1)+','+q.y.toFixed(1)}).join(' ');
   html+='<div class="ancestor"><svg viewBox="0 0 90 90" fill="none" stroke-width="3">'+(n.parent?'<polygon points="'+paths(s.family[n.parent-1])+'" stroke="#e7a959" stroke-dasharray="4 4"/>':'')+'<polygon points="'+paths(n)+'" stroke="#89ffeb"/></svg><div><strong>№ '+n.id+' · '+name(n.role)+'</strong> · +'+l.price+' $<br>'+
   (n.parent?'№ '+n.parent+(n.mate?' + № '+n.mate:'')+' → ':'')+(n.method===-1?L('Your hand','Ton geste'):how[n.method])+
   (n.probes?'<br><small>'+L('First try → chosen route','Premier essai → trajet retenu')+'<br>'+n.initial+' → '+n.value+' · '+n.probes+' '+L('tries','essais')+' · '+n.failed+' '+L('worse','moins bons')+'</small>':'')+'</div></div>'
  });
  html+=para(L('Scores compare routes for one circuit. Gold shows the parent. Mint shows the inherited outline.','Les scores comparent les trajets pour un même circuit. Le parent est en or et la boucle héritée en turquoise.'))+row(guide,options)
 }else if(page==='options'){
  html=header(L('Your sky','Ton ciel'))+row(btn('motion',low?L('Full motion','Animation complète'):L('Reduce motion','Réduire les animations')),btn('export',L('Save a copy','Garder une copie')))+
  row(btn('import',L('Load a copy','Charger une copie')),btn('offline',L('Offline HTML','HTML hors ligne')))+'<input id="file" type="file" accept="application/json" hidden><p id="feedback" role="status"></p>'+
  para(L('Your last completed loop saves automatically when storage is available. Export before closing a temporary session.','La dernière boucle réussie est enregistrée si le stockage est disponible. Exporte ta partie avant de fermer une session temporaire.'))+
  '<h3>'+L('Earlier skies','Anciens ciels')+'</h3>'+
  (vault.live!==null?para((vault.ledger?L('Living balance · ','Solde du Jeu vivant · ')+vault.ledger.score+' $':L('Living game found. Unverified balance.','Jeu vivant détecté. Solde non vérifié.'))+' '+L('Separate ledger. Original data retained.','Compte distinct. Données originales conservées.'))+btn('recover',L('Export original bytes','Exporter l’original')):'')+
  row(btn('living',L('The Living Game','Le jeu vivant')),btn('stellar','Stellar Ascension'),btn('nova','NOVA'))+disclaimer+row(guide,tree)
 }else if(page==='feedbackPage'){
  html=header(L('One tiny playtest','Un essai tout simple'))+para(L('What did you expect when you lifted your finger? What actually happened?','À quoi t’attendais-tu en levant le doigt? Que s’est-il passé?'))+
  '<textarea id="note" rows="4"></textarea>'+row(btn('report',L('Save a note','Garder ma note')))+para(L('A local text file only. Share it yourself if you wish. Nothing is sent.','Un fichier texte local seulement. Partage-le si tu le souhaites. Rien n’est transmis.'))
 }else{
  html=header(document.title)+para(help(current()))+row(guide,tree)+row(options,btn('feedbackPage',L('Playtest note','Mon avis')))+
  '<hr><small><a target="_blank" rel="noopener" href="https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/tree/main/games/first-star">'+L('Source & studies','Code et études')+'</a> · <a target="_blank" rel="noopener" href="https://github.com/MontrealAI/CRYPTOGENESIS">SOVEREIGN Ω</a></small>'
 }
 pane.innerHTML=html;box.scrollTop=0;
 const hook=(id,fn)=>{const el=$(id);if(el)el.onclick=fn};
 for(const id of ['guide','lineage','options','feedbackPage'])hook(id,()=>show(id));
 if($('policy'))$('policy').onchange=e=>{policy=e.target.value};
 hook('report',()=>download('Luma.txt',document.title+' · '+s.log.length+' · '+titles()[s.age]+'\n'+$('note').value,'text/plain'));
 hook('motion',()=>{low=!low;resize();render();show('options')});
 hook('export',()=>download('First-Star.json',Vault.pack(s),'application/json'));
 hook('recover',()=>download('Living-original.json',vault.live,'application/json'));
 hook('import',()=>$('file').click());
 if($('file'))$('file').onchange=async()=>{
  try{const q=Vault.unpack(await $('file').files[0].text());if(!q)throw Error();
   if(!confirm(L('Load this sky? Your current game will download first.','Charger ce ciel? Ta partie sera téléchargée d’abord.')))return;
   download('Before-import.json',Vault.pack(s),'application/json');s=q;phase=t;flight=ghost=bloom=null;focus=0;particles=[];vault.write(s);chrome();box.close()
  }catch{$('feedback').textContent=L('Invalid file. Your sky is unchanged.','Fichier invalide. Ton ciel est intact.')}
 };
 hook('offline',()=>download('First-Star.html',original,'text/html'));
 for(const id of ['living','stellar','nova'])hook(id,()=>{
  if(id==='living'&&!vault.preserve()){$('feedback').textContent=L('Storage full. Export the original before visiting.','Stockage plein. Exporte l’original avant de continuer.');return}
  location.href=home+id+'/?lang='+(fr?'fr':'en')
 })
}
// Capture the parsed, unmodified document, without injecting progress or private data.
const original='<!doctype html>\n'+document.documentElement.outerHTML.replace(/<\/script>\s*$/i,'</scr'+'ipt>')+'\n';
$('pause').onclick=()=>show('pause');$('help').onclick=()=>show('guide');$('lens').onclick=$('tree').onclick=()=>show('lineage');
$('resume').onclick=()=>$('sheet').close();
$('sheet').onclose=()=>{canvas.focus();last=0;unlock()};
$('sound').onclick=()=>{quiet=!quiet;if(quiet)music.pause();else unlock();chrome();canvas.focus()};
$('lang').onclick=()=>{fr=!fr;msg='';chrome();canvas.focus()};
$('beyond').onclick=()=>{if(Sky.next(s)){phase=t;focus=0;vault.write(s);chrome();canvas.focus()}};
addEventListener('resize',()=>{resize();render()});
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){cancel();music.pause()}else if(ac)unlock()});
resize();chrome();render();requestAnimationFrame(frame);
