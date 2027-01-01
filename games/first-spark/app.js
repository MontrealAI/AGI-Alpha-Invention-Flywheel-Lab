(()=>{
 'use strict';
 const G=Spark(),F=Tape(G),film=__FILM__,demo=F.unpack(film.code),$=id=>document.getElementById(id);
 const base='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/',route=base+'first-spark/index.html',query=new URLSearchParams(location.search);
 const art={en:'__EN__',fr:'__FR__'},cv=$('field'),ctx=cv.getContext('2d',{alpha:false}),panel=$('panel'),page=$('page'),bar=$('actions');
 let lang=query.get('lang')==='fr'||!query.get('lang')&&/^fr/i.test(navigator.language)?'fr':'en';
 const T=(a,b)=>lang==='fr'?b:a,name=()=>T('The First Spark','La première étincelle');
 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 let soft=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,slow=(navigator.deviceMemory||8)<4||(navigator.hardwareConcurrency||8)<4;
 let paint,s,tick=0,mode='idle',invite=null,practice=null,holding=null,plan=null,fast=false,lastTouch=null,lesson=null,watched=null,feature=false,past=null,tip=null;
 let sound=false,audio=null,music=null,carry=null,canStore=true,previous=null;
 const key='game.omega.ix.spark.1';
 const historyLog={attempts:0,complete:0,rematchStarts:0,newStarStarts:0,undoStarts:0,dropped:0,lessons:0,matches:0,firstHatch:0,why:''};
 let intent='',begun=false;
 try{
  const data=localStorage.getItem(key);
  if(data!==null){previous=F.unpack(data);if(!previous)canStore=false}
 }catch{canStore=false}
 function remember(){
  if(!canStore)return;
  try{
   const h=F.pack(s);if(!F.unpack(h))return;
   const old=localStorage.getItem(key);
   if(old!==null&&(!previous||F.pack(previous)!==old)){canStore=false;return}
   localStorage.setItem(key,h);previous=F.unpack(h)
  }catch{canStore=false}
 }
 function sync(){
  $('sound').textContent=sound?'♫ '+T('On','Oui'):'♫ '+T('Off','Non');$('sound').setAttribute('aria-pressed',String(sound));
  $('sound').setAttribute('aria-label',T('Sound','Son'));
  if(!sound||document.hidden||panel.open){music?.pause();return}
  try{
   if(!music){music=new Audio('data:audio/mpeg;base64,__MUSIC__');music.loop=true;music.volume=.44}
   music.play()?.catch(()=>{});
   if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
   audio.resume()?.catch(()=>{})
  }catch{}
 }
 function cue(e){
  if(!audio||!sound||panel.open)return;
  try{
   const a=audio.currentTime,n=audio.createOscillator(),g=audio.createGain();
   const [from,to,time,level]=e==='fire'?[130,984,.32,.075]:e==='win'?[350,1400,.73,.10]:e.id<6?[205,830,.37,.098]:e.birth?[436,1360,.22,.078]:[955,701,.11,.042];
   n.type=e?.id<6?'triangle':'sine';n.frequency.setValueAtTime(from,a);n.frequency.exponentialRampToValueAtTime(to,a+time);
   g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(level,a+.008);g.gain.exponentialRampToValueAtTime(.0001,a+time);
   n.connect(g);g.connect(audio.destination);n.start(a);n.stop(a+time+.03)
  }catch{}
 }
 function speak(v){$('status').textContent=v}
 function message(txt){
  const z=$('notice');z.textContent=txt;z.hidden=false;clearTimeout(tip);tip=setTimeout(()=>{z.hidden=true},1600)
 }
 const aimMode=()=>mode==='idle'||mode==='lesson',onAir=()=>['live','watch','test','teach'].includes(mode);
 function score(){return T('Hearts ','Cœurs ')+s.hearts+' / 6'}
 function localize(){
  document.documentElement.lang=lang;document.title=name()+' · GAME Ω IX';$('mini').textContent=name();$('logo').alt=name();$('logo').src='data:image/webp;base64,'+art[lang];
  $('rule').innerHTML=T('Link two lights. <b>Hatch a pilot.</b><span>Wake all six hearts in two shots.</span>','Relie deux lumières. <b>Un pilote naît.</b><span>Réveille les six cœurs en deux tirs.</span>');
  $('rules').textContent=T('Tap a blue diamond to launch. Hold and drag to aim. Up and down select diamonds. Left and right steer. Shift for precision. Enter or space fires. P pauses.','Touche un losange bleu pour tirer. Maintiens et glisse pour viser. Haut et bas pour choisir un losange. Gauche et droite pour viser. Maj pour affiner. Entrée ou espace pour tirer. P pour la pause.');
  $('lang').textContent=T('FR','EN');$('help').textContent=T('Ⅱ Help','Ⅱ Aide');$('help').setAttribute('aria-label',T('Pause and help','Pause et aide'));
  $('notes').textContent=T('Ω Lineage','Ω Lignée');$('challenge').textContent=T('▶ Last shot','▶ Dernier tir');
  $('arcade').href=(location.protocol==='file:'?base:'../')+'arcade/'+T('index','fr')+'.html';
  paint=Bloom(ctx,G,make,lang);cv.setAttribute('aria-label',name());sync();buttons()
 }
 function node(k,text,cls='',box=page){const z=document.createElement(k);z.textContent=text;z.className=cls;box.append(z);return z}
 function button(label,fn,cls='',box=page){const z=node('button',label,cls,box);z.onclick=fn;return z}
 function resetPointer(){holding=null;fast=false;lastTouch=null}
 function popup(title,kicker=name()){
  resetPointer();page.replaceChildren();node('div',kicker,'kicker');node('h2',title).id='heading';
  if(!panel.open)panel.showModal();panel.scrollTop=0;sync()
 }
 function close(){if(panel.open)panel.close();sync();cv.focus({preventScroll:true})}
 function clearDialog(){if(panel.open)close();$('notice').hidden=true}
 function newSeed(){return Math.floor(Math.random()*4294967296)>>>0}
 function rememberExit(){if((begun&&['idle','live'].includes(mode))||(carry?.begun&&carry.mode==='idle'))historyLog.dropped++}
 function reset(world,who='',friend=null){
  rememberExit();clearDialog();resetPointer();invite=friend;s=world;mode=s.hearts===6||s.moves.length===2?'end':'idle';tick=s.time+(mode==='end'?46:0);
  carry=null;practice=null;lesson=null;watched=null;intent=who;begun=false;
  plan=null;past=null;feature=friend?.seed===film.seed&&world.moves.length===1;
  if(mode==='idle')plan=G.preview(s,F.guide(s));buttons();speak(score())
 }
 function filmStart(){reset(F.replay(demo,1),'film',demo)}
 function readLink(){
  const h=location.hash,external=F.unpack(h);
  if(external)reset(F.replay(external,0),'invite',external);
  else if(!h&&query.get('film')==='1')filmStart();
  else{
   const x=query.get('sky');
   reset(G.garden(/^\d{1,10}$/.test(x)?Number(x):newSeed()));
   if(h)message(T('Invalid link · New star','Lien invalide · Nouvelle étoile'))
  }
 }
 function another(){reset(G.garden(newSeed(),2,s.brain),'newStarStarts')}
 function retry(){reset(F.replay(s,0),'rematchStarts',invite)}
 function undo(){
  const z=s;
  reset(F.replay(z,Math.max(0,z.moves.length-1)),'undoStarts',invite);past=z;
  if(z.moves.length)plan=G.preview(s,z.moves.at(-1));buttons()
 }
 function begin(){
  if(!begun){
   if(['rematchStarts','newStarStarts','undoStarts'].includes(intent))historyLog[intent]++;
   historyLog.attempts++;begun=true
  }
 }
 function fire(){
  if(!aimMode()||!plan)return;
  resetPointer();
  if(mode==='lesson'){tryPilot(plan);return}
  begin();const v=plan.v,old=s.time;G.shoot(s,v);tick=old;mode='live';plan=null;past=null;feature=false;
  if(s.moves.length===1&&s.flights[0].n>=2)historyLog.firstHatch++;
  cue('fire');remember();buttons()
 }
 function stash(){return {s,tick,mode,plan,invite,intent,begun,past,feature}}
 function restore(){
  const z=carry;clearDialog();resetPointer();
  ({s,tick,mode,plan,invite,intent,begun,past,feature}=z);carry=null;practice=null;lesson=null;watched=null;buttons();speak(score())
 }
 function watch(data,from=0){
  if(!data?.moves.length)return;
  if(!carry)carry=stash();clearDialog();resetPointer();
  s=data;watched=data;mode='watch';plan=null;tick=from;buttons()
 }
 function teach(){
  const best=F.lesson(s);if(!best)return;
  carry=stash();lesson=best;clearDialog();showPilot()
 }
 function showPilot(){
  resetPointer();s=carry.s;tick=lesson.f.start;mode='teach';plan=null;buttons()
 }
 function practiceState(){
  const f=lesson.f;
  const prev=carry.s.events.filter(e=>e.who<f.id);
  return {...lesson.world,events:prev,hearts:prev.filter(e=>e.id<6).length,flights:carry.s.flights.slice(0,f.id),time:f.start}
 }
 function takePilot(){
  resetPointer();practice=practiceState();s=practice;mode='lesson';tick=s.time;plan=lesson.base;buttons();
  speak(T('Reproduce the pilot’s route.','Reproduis le trajet du pilote.'))
 }
 function tryPilot(p){
  const f=lesson.f;
  s=F.branch(carry.s,f,p.v);
  plan=null;mode='test';tick=f.start;cue('fire');buttons()
 }
 function matched(){
  const ids=lesson.f.hits.map(h=>h.id),hits=s.flights[lesson.f.id].hits;
  return ids.every((x,j)=>hits[j]?.id===x)
 }
 function arrived(){
  fast=false;
  if(mode==='teach'){takePilot();return}
  if(mode==='test'){mode='lessonResult';historyLog.lessons++;if(matched())historyLog.matches++}
  else if(mode==='watch')mode='seen';
  else if(s.hearts===6||s.moves.length>=2){
   mode='end';historyLog.complete++;begun=false;
   if(s.hearts===6)cue('win')
  }else{
   mode='idle';plan=G.preview(s,F.guide(s))
  }
  buttons();speak(mode==='lessonResult'?(matched()?T('Matched','Réussi'):T('Try another curve','Essaie une autre courbe')):score())
 }
 function buttons(){
  if(!s)return;
  bar.className='';bar.replaceChildren();
  const act=(z,f,c='')=>button(z,f,c,bar);
  if(mode==='end'){
   bar.className='duo';
   const win=s.hearts===6;
   act(win?T('New star →','Autre étoile →'):T('↶ Change shot','↶ Refaire le tir'),win?another:undo,'primary');
   act(T('Retry star','Recommencer'),retry);
   const l=F.lesson(s);
   if(l)act(T('Fly as #','Pilote le nº ')+l.f.id,teach,'ice');
   else act(T('▶ Replay','▶ Revoir'),()=>watch(s));
   act(T('Share','Partager'),share);
   return
  }
  if(mode==='watch'||mode==='seen'){
   act(T('Back to play','Retour au jeu'),restore,'primary');
   if(mode==='seen')act(T('▶ Again','▶ Revoir'),()=>watch(watched));return
  }
  if(mode==='lesson'||mode==='lessonResult'||mode==='teach'||mode==='test'){
   if(mode==='lessonResult')act(T('Try again','Réessayer'),takePilot,'primary');
   if(mode==='lesson')act(T('Parent','Parent'),()=>tryPilot(lesson.base),'ice');
   if(mode==='lesson')act(T('▶ Pilot','▶ Pilote'),showPilot,'ice');
   act(T('Done','Terminer'),restore);return
  }
  if(mode==='live')return;
  if(invite?.moves.length&&!past)act(T('▶ Watch','▶ Regarder'),()=>watch(invite,feature?film.start:0),'ice');
  if(s.moves.length)act(T('↶ Start over','↶ Du début'),retry);
  else if(previous&&previous.moves.length&&!invite&&!begun)act(T('Resume last star','Dernière partie'),()=>reset(previous));
  if(past&&s.moves.length===1&&past.hearts===5)act(T('Find a win','Trouver une victoire'),()=>{
   const win=F.recover(past);
   if(win){plan=G.preview(s,win.moves.at(-1));message(T('Tap the pilot to try','Touche le pilote pour essayer'))}
   else message(T('Try another opening','Change le premier tir'))
  })
 }
 function share(){
  const url=route+'?lang='+lang+'&sky='+s.seed+F.pack(s);
  popup(T('Can a friend do better?','Qui fera mieux ?'),score()+'   ·   '+s.seed);
  node('p',T('This link carries the exact starting pilots, the star and your two-shot challenge. Your friend can fly first or watch.','Ce lien transporte l’étoile, la mémoire des pilotes et ton défi en deux tirs. On peut jouer ou regarder.'));
  const a=node('input','');a.value=url;a.readOnly=true;a.setAttribute('aria-label',T('Challenge link','Lien du défi'));a.onclick=()=>a.select();
  const copy=button(T('Copy challenge','Copier le défi'),async()=>{
   try{await navigator.clipboard.writeText(url);copy.textContent=T('Copied ✓','Copié ✓')}catch{a.focus();a.select();copy.textContent=T('Select and copy above','Copie le lien ci-dessus')}
  },'primary');
  if(navigator.share)button(T('Share…','Partager…'),()=>navigator.share({title:name(),url}).catch(()=>{}));
  button(T('▶ Watch my cascade','▶ Revoir ma cascade'),()=>watch(s));
  button(T('Back','Retour'),close)
 }
 function describe(g){
  if(g<0)return T('launch','lancement');
  const a=T(['heart','cluster','long reach','nearest','straight ahead','outer edge'],['cœur','groupe','portée','proximité','cap','bordure']);
  return a[Math.floor(g%36/6)]+(g%6>=3?' Ⅱ':' Ⅰ')+['',' −',' +'][g%3]+(g>=36?T(' · counterturn',' · contre-virage'):'')
 }
 function lineage(){
  popup(T('Flight family','Lignée de vol'),T('Star ','Étoile ')+s.seed);
  const h=s.history.filter(z=>s.flights[z.flight]?.stop<=tick),born=s.events.filter(e=>e.birth&&e.at<=tick).length;
  node('p',T('Pairs invested in new pilots','Paires investies dans les pilotes')+'  '+born+'   ·   '+T('Reach','Portée')+'  '+(163+11*s.events.filter(e=>e.id<6&&e.at<=tick).length));
  node('small',T('The pilots test up to six paths. Gold hearts add range. A plus or minus means aiming to one side. The pilot can also steer against gravity.','Les pilotes testent jusqu’à six courbes. Chaque cœur doré augmente la portée. Les signes + et − indiquent le côté visé. Un pilote peut aussi contrer la gravité.'));
  button(T('Back','Retour'),close,'primary');
  const best=mode==='end'&&F.lesson(s);
  if(best){
   node('p',T('Pilot ','Pilote ')+best.f.id+T(' caught ',' a capté ')+best.f.n+T(' lights. The inherited route would have caught ',' lumières. Le trajet hérité en aurait capté ')+best.base.n+'.');
   button(T('Take the controls','Prendre les commandes'),teach,'ice')
  }
  for(const z of h){
   const f=s.flights[z.flight];
   if(f.source==='practice'){node('small',T('Your flight','Ton vol')+'   ·   '+f.v/4+'°');continue}
   const d=node('details','');
   node('summary','#'+f.from+' → #'+f.id+'   ·   '+describe(f.g)+'   ·   '+f.n+' ✦   ·   '+T('gen. ','gén. ')+f.gen,'',d);
   node('small',T('Parent rule','Règle du parent')+'  '+describe(z.parent)+'   →   '+describe(f.g)+'  ·  '+T('Memory','Mémoire')+'  '+z.before[f.g]+' → '+z.after[f.g],'',d);
   node('small',T('Tested headings and utility','Caps essayés et utilité')+'  '+z.tries.map(a=>(a[1]===f.v?'★ ':'')+(a[1]/4)+'° → '+a[2]).join('   ·   '),'',d)
  }
 }
 function study(){
  popup(T('Playtest notes','Notes de jeu'));
  node('small',T('Local to this tab. Starts require a real launch. Watching a replay never counts. A count does not tell us why you returned.','Dans cet onglet seulement. Un vrai tir lance une partie. Regarder une reprise ne compte jamais. Un total ne révèle pas ta motivation.'));
  const labels=T(['Starts','Finished','Same star again','New star','Changed shot','Left early','Pilot trials','Matched paths','First-shot hatches'],['Départs','Parties terminées','Même étoile','Autre étoile','Tir repris','Abandons','Essais de pilotage','Trajets reproduits','Naissances au premier tir']);
  node('p',labels.map((v,i)=>v+' '+Object.values(historyLog)[i]).join('  ·  '));
  const field=node('textarea','');field.placeholder=T('Optional. What did you want to try next?','Facultatif. Que voulais-tu tenter ensuite ?');field.value=historyLog.why;
  field.setAttribute('aria-label',field.placeholder);field.oninput=()=>{historyLog.why=field.value.slice(0,600)};
  button(T('Save notes locally','Enregistrer mes notes'),()=>{
   const a=document.createElement('a');a.download='Spark-'+s.seed+'.json';a.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({star:s.seed,lang,historyLog}));a.click()
  });button(T('Back','Retour'),help,'primary')
 }
 function help(){
  popup(name(),'GAME Ω  IX   /   '+s.seed);
  node('p',$('rules').textContent);
  node('small',T('Each pair in a single flight hatches a new pilot. Every blue diamond you light makes the next generation fly farther. Turn six gold in two shots. Hold during flight to speed up.','Chaque paire captée en un vol fait naître un pilote. Chaque losange allumé permet à la génération suivante de voler plus loin. Dore les six en deux tirs. Maintiens le doigt pendant le vol pour accélérer.'));
  button(T('Continue','Continuer'),close,'primary');
  let row=node('div','','line');button(T('Ω Lineage','Ω Lignée'),lineage,'',row);
  button(soft?T('More motion','Plus de mouvement'):T('Reduce motion','Réduire le mouvement'),()=>{soft=!soft;close()},'',row);
  if(!onAir()&&!carry){
   row=node('div','','line');button(T('New star','Autre étoile'),another,'',row);button(T('Trailer challenge','Défi du film'),filmStart,'ice',row);
   if(s.moves.length)button(T('▶ Watch this star','▶ Revoir cette étoile'),()=>watch(s));
  }
  row=node('div','','line');const a=node('a','Arcade ↗','',row);a.href=$('arcade').href;
  const tr=node('a',T('Trailer · MP4','Film · MP4'),'',row);tr.href=(location.protocol==='file:'?base+'first-spark/':'')+lang.toUpperCase()+'.mp4';tr.download='First-Spark-'+lang.toUpperCase()+'.mp4';
  if(location.protocol!=='file:'){const z=node('a',T('Save offline game · HTML','Jeu hors ligne · HTML'));z.href='index.html';z.download='First-Spark.html'}
  button(T('Playtest notes','Notes de jeu'),study);
  if(!canStore)node('small',T('Storage unavailable. Your previous save remains untouched.','Stockage indisponible. Ta sauvegarde reste intacte.'))
 }
 function coord(e){const r=cv.getBoundingClientRect();return {x:720*(e.clientX-r.left)/r.width,y:1220*(e.clientY-r.top)/r.height}}
 function aim(v){
  if(mode==='lesson')plan=G.trace(s,lesson.f.path[0],(v+G.S)%G.S,lesson.f.reach);
  else plan=G.preview(s,G.clamp(v,858,1302));
  speak(T('Lights ','Lumières ')+plan.n+T('. Hearts ','. Cœurs ')+plan.hearts)
 }
 function point(e){
  const p=coord(e);lastTouch=p;
  if(mode==='lesson'){if(G.dist(p,lesson.f.path[0])>18)aim(G.dir(lesson.f.path[0],p))}
  else if(p.y<922)aim(G.steer(s,p))
 }
 cv.addEventListener('pointerdown',e=>{
  if(e.button>0||holding!==null||panel.open)return;
  if(!onAir()&&!aimMode())return;
  e.preventDefault();cv.focus({preventScroll:true});cv.setPointerCapture?.(e.pointerId);
  holding=e.pointerId;if(onAir()){fast=true;return}point(e)
 });
 cv.addEventListener('pointermove',e=>{if(e.pointerId===holding&&aimMode()&&!fast)point(e)});
 cv.addEventListener('pointerup',e=>{
  if(holding!==e.pointerId)return;
  if(aimMode()&&!fast&&lastTouch){point(e);resetPointer();fire()}else resetPointer()
 });
 cv.addEventListener('pointercancel',e=>{if(holding===e.pointerId)resetPointer()});
 window.addEventListener('blur',resetPointer);
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(panel.open){if(e.key.toLowerCase()==='p')close();return}
  if(['p','P','Escape','?'].includes(e.key)){e.preventDefault();if(holding!==null){resetPointer();return}help();return}
  if(!aimMode()||['BUTTON','A','TEXTAREA','INPUT'].includes(e.target?.tagName))return;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' ','Enter'].includes(e.key)){
   e.preventDefault();cv.focus({preventScroll:true});
   if(e.key===' '||e.key==='Enter'){if(!e.repeat)fire();return}
   const dir=e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1;
   if(mode==='idle'&&(e.key==='ArrowUp'||e.key==='ArrowDown')){
    const headings=s.cells.slice(0,6).filter(z=>!s.taken[z.id]).map(z=>G.steer(s,z)).sort((a,b)=>dir*(a-b));
    aim(headings.find(a=>dir*(a-plan.v)>0)??headings[0]);return
   }
   aim(plan.v+dir*(e.shiftKey?1:mode==='lesson'?10:4))
  }
 });
 window.addEventListener('hashchange',readLink);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){resetPointer();if(onAir()&&!panel.open)help()}sync()});
 $('sound').onclick=()=>{sound=!sound;sync();cue('fire')};
 $('help').onclick=help;$('notes').onclick=lineage;$('challenge').onclick=filmStart;
 $('lang').onclick=()=>{lang=T('fr','en');localize();try{const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u)}catch{}};
 panel.addEventListener('cancel',e=>{e.preventDefault();close()});
 function caption(){
  if(mode==='teach')return [T('Watch pilot ','Observe le pilote ')+lesson.f.id+'   ·   '+lesson.base.n+' → '+lesson.f.n+' ✦',''];
  if(mode==='lessonResult')return [(matched()?T('Same lights!','Mêmes lumières !'):T('Try a new bend','Change la courbe'))+'   ·   '+s.hearts+' / 6',''];
  if(mode==='test')return [T('Your future','Ton avenir')+'   ·   '+T('Pilot ','Pilote ')+lesson.f.id,''];
  if(mode==='lesson')return [lastTouch?T('Release to fly','Relâche pour tirer'):T('Link the blue rings.','Relie les anneaux bleus.'),''];
  if(mode==='end'||mode==='seen')return ['',''];
  if(mode==='watch')return [T('Replay','Reprise'),''];
  if(mode==='live')return [T('Every pair hatches a pilot.','Chaque paire crée un pilote.'),T('Hold to speed up','Maintiens pour accélérer')];
  if(lastTouch){
   const n=plan.n,count=Math.floor(n/2);
   return [n+(n===1?T(' light',' lumière'):T(' lights',' lumières'))+'   ·   '+count+(count===1?T(' pilot',' pilote'):T(' pilots',' pilotes')),bar.children.length?'':T('Release to fly','Relâche pour tirer')]
  }
  if(feature)return [T('Tap a diamond. One shot.','Touche un losange. Un tir.'),''];
  if(s.moves.length)return [past?T('Bend the last shot.','Modifie le dernier tir.'):s.hearts===5?T('One heart left.','Il reste un cœur.'):T('One shot left.','Un dernier tir.'),''];
  return [T('Tap a blue diamond.','Touche un losange bleu.'),bar.children.length?'':T('Link two lights to hatch a pilot.','Relie deux lumières pour créer un pilote.')]
 }
 let last=0,drawn=-200,drops=0;
 function frame(ms){
  requestAnimationFrame(frame);
  const dt=Math.min(.083,Math.max(0,(ms-last)/1000));last=ms;
  if(document.hidden||panel.open)return;
  if(onAir()){
   const start=tick,stop=mode==='teach'?lesson.f.stop+7:s.time+(s.hearts===6?47:0);
   tick=Math.min(stop,tick+dt*60*(fast?2.45:mode==='teach'?.34:mode==='test'?(tick<lesson.f.stop?.68:1.95):1));
   for(const e of s.events)if(e.at>start&&e.at<=tick)cue(e);
   if(tick>=stop)arrived()
  }
  const playing=onAir()||holding!==null;
  if(ms-drawn<(playing?(slow?30:12):soft?100:36))return;
  drawn=ms;const at=performance.now(),[label,sub]=caption();
  const view=mode==='teach'?{...s,flights:s.flights.slice(0,lesson.f.id+1),events:s.events.filter(e=>e.who<=lesson.f.id)}:s;
  const remaining=2-(view.flights.filter(z=>!z.gen&&z.start<=tick).length);
  paint.scene(view,tick,{now:ms/1000,aim:aimMode()?plan:null,guide:mode==='idle'&&!s.moves.length&&!lastTouch&&!invite,idle:aimMode(),source:mode==='lesson'?lesson.f.path[0]:null,
    label,sub,pointer:lastTouch,remaining,still:soft,ghost:!!past,clean:mode==='end'||mode==='lessonResult'});
  if(mode==='lesson'){
   for(const hit of lesson.f.hits){
    const z=s.cells[hit.id],r=G.rad(z)+12+(soft?0:3*Math.sin(ms*.006));
    paint.oval(z.x,z.y,r,r,null,'#70fcff',4)
   }
  }
  if(mode==='lessonResult'){
   const old=carry.s.hearts;
   paint.text(T('Original ','Départ ')+old+' / 6  →  '+T('Your flight ','Ton vol ')+s.hearts+' / 6',360,971,27,'#8bfff3',640)
  }
  if(mode==='end'){
   paint.rect(77,911,566,79,30,'#100826f0',s.hearts===6?'#ffda62':'#bb8bec',2);
   paint.text(s.hearts===6?T('STAR AWAKE','ÉTOILE ÉVEILLÉE'):(s.hearts===5?T('One left! ','Il en manque un ! '):T('Hearts ','Cœurs '))+s.hearts+' / 6',360,935,31,'#ffde79',495);
   const born=s.spent/2,depth=G.result(s).depth;
   paint.text(born+(born===1?T(' pilot born',' pilote né'):T(' pilots born',' pilotes nés'))+'   ·   '+depth+(depth===1?T(' generation',' génération'):T(' generations',' générations')),360,969,24,'#f9eeff',500)
  }
  if(performance.now()-at>19&&++drops>12)slow=true
 }
 readLink();localize();requestAnimationFrame(frame)
})();
