function Fly(){
 'use strict';
 const G=Sky(),F=Reels(G),get=id=>document.getElementById(id),cv=get('sky'),ctx=cv.getContext('2d',{alpha:false}),panel=get('panel'),info=get('info'),song=get('soundtrack');
 get('art').src='data:image/webp;base64,__ART__';
 song.src='data:audio/mpeg;base64,__MUSIC__';
 const q=new URLSearchParams(location.search),movie=F.parse(film.reel),key='game.omega.x.flight1';
 let fr=q.get('lang')==='fr',quiet=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false,slow=false,music=false,ac,active=false;
 let running=false,replaying=false,source,route,s,finish=-1,pointer=null,keys=new Set(),queue=[],view='',armed=false,origin='',resume=null,liveRecord=null,session=[];
 let stamp=0,bank=0,now=0,raw=null,safe=false,stored={v:1,fast:0,free:0},challenge;
 const lang=()=>fr?'fr':'en',L=(a,b)=>fr?b:a;
 const action=(id,text,cl='')=>'<button id="'+id+'" class="'+cl+'">'+text+'</button>';
 const bind=(id,fn)=>{get(id).onclick=fn},announce=m=>{get('live').textContent=m};
 const title=()=>L('The Living Singularity','La singularité vivante');
 const poster=()=>'<img class="art" alt="" src="'+get('art').src+'">';
 const short=()=>L('Drag through gold. Connect both lights on a circle. Lift to let half your chain fly.','Glissez sur l’or. Reliez les deux phares d’un cercle. Levez le doigt pour libérer la moitié de la chaîne.');
 const instructions=()=>L('Tap a light to fly there, or steer with the arrows. Press H or Guide to fly to one suggested target. Press again to choose another. Space splits the chain. P pauses.','Touchez un phare pour le rejoindre ou pilotez avec les flèches. Appuyez sur H ou sur Guide pour rejoindre une cible suggérée. Appuyez de nouveau pour en choisir une autre. La barre d’espace divise la chaîne. P met le jeu en pause.');
 const maker=(w,h)=>{let z=document.createElement('canvas');z.width=w;z.height=h;return z};
 const painter=Studio(ctx,G,maker);
 function fit(){
  const w=Math.min(1440,Math.max(720,Math.round(cv.getBoundingClientRect().width*Math.min(3,devicePixelRatio||1))));
  cv.width=w;cv.height=Math.round(w*1220/720);ctx.setTransform(w/720,0,0,w/720,0,0);
  if(s)draw()
 }
 function read(){
  try{
   raw=localStorage.getItem(key);
   if(raw!==null){
    const v=JSON.parse(raw);
    if(v?.v!==1||!Number.isInteger(v.fast)||v.fast<0||v.fast>G.END||!Number.isInteger(v.free)||v.free<0||v.free>6)return;
    for(let k of ['last','open'])if(v[k]!=null&&!F.parse(v[k])?.rows.length)return;
    if(v.open){
     const x=F.parse(v.open);if(!Number.isInteger(v.at)||v.at<=x.rows.at(-1)[0]||v.at>=G.END||F.run(x,v.at).done)return;
     resume={x,t:v.at}
    }
    stored=v
   }
   safe=true
  }catch{safe=false}
 }
 function save(end=false){
  if(!safe||replaying||!route.rows.length)return;
  const next={...stored};
  if(end){delete next.open;delete next.at;next.last=F.pack(route);if(s.wake===6){next.fast=Math.min(next.fast||G.END,s.tick);next.free=Math.max(next.free,G.outcome(s).solo)}}
  else{next.open=F.pack(route);next.at=s.tick}
  try{
   if(localStorage.getItem(key)!==raw){safe=false;return}
   let wrote=JSON.stringify(next);localStorage.setItem(key,wrote);stored=next;raw=wrote
  }catch{safe=false}
 }
 const decimal=(v,places=2)=>v.toFixed(places).replace('.',fr?',':'.');
 const counted=(v,en,french)=>v+' '+L(en,french)+((fr?v<2:v===1)?'':'s');
 const sunCount=n=>fr?counted(n,'sun','soleil')+' sur 6':n+' of 6 suns';
 function score(){
  let n=G.outcome(s);
  return sunCount(n.suns)+'. '+n.solo+L(' without you. ',' sans vous. ')+counted(n.heads,'pilot','pilote')+'.'
 }
 function labels(){
  document.documentElement.lang=lang();document.title='GAME Ω X · '+title();get('title').textContent=title();
  get('language').textContent=fr?'EN':'FR';
  get('tag').textContent=L('You can carry a chain across the sky. Or you can let it go and see who learns to fly.','Vous pouvez guider toute la chaîne. Ou lâcher prise et voir qui apprendra à voler.');
  get('guide').textContent=L('Guide ›','Guide ›');
  get('split').textContent=L('Split','Diviser')+(s?.pilots[0].body.length?' · '+Math.ceil(s.pilots[0].body.length/2):'');
  get('describe').textContent=short()+' '+instructions();cv.setAttribute('aria-label',title());
  get('watch').textContent=L('▶ Watch','▶ Voir');get('watch').hidden=running||!challenge?.rows.length;
  get('guide').hidden=replaying;get('split').hidden=replaying;
  get('trailer').textContent=L('▶  One gesture','▶  Un seul geste');get('lesson').textContent=L('Flight guide','Guide de vol');
  get('gallery').href='../arcade/'+(fr?'fr':'index')+'.html';get('gallery').hidden=location.protocol==='file:';
  for(let [id,l] of [['help',L('How to play','Comment jouer')],['language',fr?'English':'Français'],['close',L('Close','Fermer')],['music',L('Sound','Son')],['pause',L('Pause and options','Pause et options')]]){
   get(id).setAttribute('aria-label',l);get(id).title=l
  }
  get('music').setAttribute('aria-pressed',String(music));
 }
 function audio(){
  if(!music||panel.open||document.hidden){song.pause();return}
  song.volume=.39;try{song.play().catch(()=>{})}catch{}
 }
 function wake(){if(!music)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}audio()}
 function cue(e){
  if(!ac||!music)return;
  const sets={food:[550+(e.n%4)*110],birth:[587,880,1175],sun:[330,495,659,988],win:[330,494,660,824,988,1320],gift:[392,587],rest:[440,330]};
  (sets[e.kind]||[]).forEach((hz,i)=>{
   const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.069,h=e.kind==='food'?.12:.5;
   o.type=i%2?'triangle':'sine';o.frequency.setValueAtTime(hz*.89,t);o.frequency.exponentialRampToValueAtTime(hz,t+.028);
   g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.052,t+.012);g.gain.exponentialRampToValueAtTime(.0002,t+h);
   o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+h+.01)
  })
 }
 function flush(){pointer=null;keys.clear();queue=[]}
 // Only inputs already consumed by the simulator belong to a trace.
 function snapshotAttempt(leaving=false){
  if(!liveRecord||liveRecord.completed)return;
  liveRecord.trace=F.pack(route);
  liveRecord.at=s.tick;
  if(leaving)liveRecord.leftAt=s.tick
 }
 function prepare(x,how='sky',watch=false,at=0){
  snapshotAttempt(true);
  flush();running=watch;replaying=watch;source=x;route=F.fresh(x.seed,x.climate,x.m);
  if(at){route.rows=x.rows.filter(r=>r[0]<at);s=F.run(route,at)}else s=F.make(x);
  if(!watch)challenge=x.rows.length?x:null;
  origin=how;liveRecord=null;armed=false;finish=-1;bank=0;stamp=0;now=0;
  labels();draw();announce(watch?L('Watching a replay','Reprise en cours'):short())
 }
 function draw(){
  painter.draw(s,now,{fr,quiet,post:finish>=0?Math.max(0,now-finish):0,aim:s.intent});
 }
 function dismiss(){
  if(panel.open)panel.close();view='';stamp=bank=0;cv.focus({preventScroll:true});audio()
 }
 function start(x,how='sky',watch=false,at=0){prepare(x,how,watch,at);dismiss();wake()}
 function begin(k){
  if(panel.open||replaying||s.done)return false;
  if(!running){
   running=true;stamp=bank=0;labels();wake();
   liveRecord={sky:s.seed,how:origin,from:s.tick,input:k,slow,guide:false,firstSun:null,firstSplit:null};
   session.push(liveRecord)
  }
  return true
 }
 function put(p){
  if(queue.at(-1)?.[0]===1)queue.pop();queue.push([1,p.x,p.y])
 }
 function lift(){
  if(!running&&origin==='fork')begin('split');
  if(!running||replaying||panel.open||s.done)return;
  if(!s.held&&!queue.length&&!s.pilots[0].body.length)return;
  if(queue.at(-1)?.[0]===2)return;
  if(!s.held&&!queue.length)put(s.pilots[0]);queue.push([2])
 }
 function stride(){
  if(replaying)return source.rows.find(r=>r[0]===s.tick)?.slice(1)??null;
  let a=queue.shift();
  
  if(!a&&keys.size){
   let b=s.pilots[0],x=keys.has('ArrowRight')-keys.has('ArrowLeft'),y=keys.has('ArrowDown')-keys.has('ArrowUp');
   a=[1,b.x+18*x,b.y+18*y];armed=true
  }else if(!a&&armed){let b=s.pilots[0];a=[1,b.x,b.y];armed=false}
  return F.record(route,s.tick,a)
 }
 function advance(){
  const before=s.events.length,last=s.pilots[0].body.length;
  G.tick(s,stride());
  for(let e of s.events.slice(before)){
   cue(e);
   if(e.kind==='sun'||e.kind==='birth'||e.kind==='gift')announce(score());
   if(liveRecord){
    if(e.kind==='sun')liveRecord.firstSun??=s.tick;
    if(e.kind==='birth')liveRecord.firstSplit??=s.tick
   }
  }
  if(last!==s.pilots[0].body.length)labels();
  if(s.done){
   finish=now;flush();
   if(liveRecord){snapshotAttempt();liveRecord.completed=G.outcome(s)}
   save(true)
  }else if(!(s.tick%36))save()
 }
 function frame(ms){
  let elapsed=stamp?Math.min(.1,(ms-stamp)/1000):0;stamp=ms;
  if(!panel.open&&!document.hidden){
   now+=elapsed*24;
   if(running&&!s.done){
    bank+=elapsed*24*(slow?.55:1);
    while(bank>=1&&!s.done){bank--;advance()}
   }
   if(running||!quiet)draw();
   if(finish>=0&&now-finish>=27)menu('end')
  }
  requestAnimationFrame(frame)
 }
 const status=()=>safe?'':'<p class="fine">'+L('Session only. Existing saves are untouched.','Session seulement. Les sauvegardes existantes restent intactes.')+'</p>';
 function hierarchy(){
  const birth=s.events.filter(e=>e.kind==='birth');
  const rows=s.pilots.map(b=>{
   const j=birth.find(e=>e.id===b.id),flight=s.lab.filter(z=>z.id===b.id),pair=j?.learn??s.prior;
   const first=flight.find(z=>z.after);
   const from=j?' ← '+(j.from?'#'+j.from:'Luma')+(j.other>=0?' + #'+j.other:''):'';
   return '<p><b>'+(j?'#'+b.id:'Luma')+from+' · G'+b.gen+'</b> · ☀ '+b.wins+'<br>'+L('Orbit estimates','Vitesses estimées')+' '+pair.slice(0,2).join(' / ')+' → '+b.mem.slice(0,2).join(' / ')+(first?'<br>'+L('First arrival','Première arrivée')+' · '+first.tries.map(z=>z[0]).join(' → ')+' · '+L('miss','écart')+' '+decimal(first.miss,1):'')+'</p>'
  }).join('');
  return '<details><summary>'+L('View the family tree','Voir la lignée')+'</summary><div id="history"><p>'+L('Blue / violet speed in thousandths of a radian per tick. The first arrival shows the rates tested and distance to the centre. A smaller gap is better.','Vitesses bleue et violette en millièmes de radian par pas. La première arrivée indique les vitesses testées et la distance au centre. Un petit écart est préférable.')+'</p>'+rows+'</div></details>'
 }
 function offer(){
  return '<details><summary>'+L('Optional playtest notes','Notes d’essai facultatives')+'</summary><p class="fine">'+L('What made you stop or try again? Did you copy a pilot? Kept here until you leave. Export includes your inputs and restarts. Nothing is sent.','Pourquoi arrêter ou rejouer ? Avez-vous imité un pilote ? Les notes et les gestes de cette session restent ici jusqu’à votre départ. Aucun envoi.')+'</p><textarea id="notes" rows="2" aria-label="'+L('Feedback','Commentaires')+'"></textarea><button id="export">'+L('Save locally','Enregistrer ici')+'</button></details>'
 }
 function download(name,url){
  const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()
 }
 function menu(mode){
  if(!s.tick&&running&&!replaying){snapshotAttempt(true);liveRecord=null;running=false;labels()}
  if(s.done)mode='end';
  flush();view=mode;if(!s.done)save();
  const end=mode==='end',help=mode==='help',n=G.outcome(s),win=n.won,x=replaying?source:route;
  let fork=x.rows.filter(r=>r[1]===2).at(-1);
  let variant=end&&fork?F.shift(x):null;
  const shifted=variant?(variant.dt<0?L('⅛ s earlier','⅛ s plus tôt'):L('⅛ s later','⅛ s plus tard')):'';
  const experiment=variant?'<div class="row"><button id="alt">▶ '+shifted+'</button><span>'+variant.n.suns+' / 6 ☀ · '+variant.n.solo+L(' without you',' sans vous')+'</span></div>':'';
  get('heading').textContent=end?(win?(n.solo===5?L('They lit five.','Cinq sans vous.'):L('A star is born.','Une étoile est née.')):sunCount(n.suns)):help?L('Teach them to fly','Apprenez-leur à voler'):L('Flight paused','Vol en pause');
  get('mode').textContent=replaying?L('Replay','Reprise'):'GAME Ω X';
  let change=action('retry',L('Same sky','Même ciel'))+action('other',L('New sky','Nouveau ciel'));
  let opts='<div class="actions">'+action('tempo',slow?L('Slow · On','Ralenti actif'):L('Slow motion','Ralenti'))+action('motion',quiet?L('Motion reduced','Effets réduits'):L('Reduce motion','Réduire les effets'))+action('locale',fr?'EN':'FR')+'</div>';
  if(end){
   const advice=variant&&variant.n.suns>s.wake?
    (variant.dt<0?L('Try lifting just a little earlier.','Essayez de lever le doigt un peu plus tôt.'):L('Try holding on a little longer.','Essayez de garder le doigt posé un peu plus longtemps.')):
    !s.wake?L('Follow the gold trail left, then cross the circle. Keep touching until the sun opens.','Suivez l’or vers la gauche, puis traversez le cercle. Attendez que le soleil s’ouvre avant de relâcher.'):!n.solo?L('Lift near a sun you lit. Three links will give your pilot extra range.','Levez le doigt près d’un soleil éveillé. Avec trois maillons, votre pilote ira plus loin.'):L('How much can one lift change?','Que peut changer un seul geste ?');
   info.innerHTML=(win?poster():'')+'<p id="report">'+score()+'</p><p>'+L('Generation ','Génération ')+n.depth+' · '+decimal(s.tick/24)+' s · '+counted(n.duets,'duet','duo')+'</p><p>'+advice+'</p>'+action('retry',replaying?L('Your turn','À vous'):L('One more round','Encore une partie'),'gold main')+'<div class="actions">'+action('other',L('New sky','Nouveau ciel'))+(fork?action('fork',L('Change my split','Changer la division')):'')+action('rewatch',L('▶ Replay','▶ Revoir'))+action('share',L('Copy challenge','Copier le défi'))+'</div><div id="copy" role="status"></div>'+experiment+(stored.fast?'<p class="fine">'+L('Best wins','Records de victoire')+' · '+decimal(stored.fast/24)+' s · '+stored.free+L(' without you',' sans vous')+'</p>':'')+hierarchy()+offer()+status()
  }else{
   let text='<p>'+short()+'</p><p>'+L('Wake six suns in 21 seconds. The green number counts the ones lit entirely by your pilots.','Éveillez six soleils en 21 secondes. Le nombre en vert indique combien vos pilotes en ont éveillés sans vous.')+'</p>';
   info.innerHTML=(help?text:'<p id="report">'+score()+'</p>')+action('back',running?L('Resume','Reprendre'):L('Fly','Décoller'),'main gold')+
    '<div class="actions">'+(resume?action('recover',L('Continue saved flight','Reprendre le vol enregistré')):'')+(running?change:'')+action('demo',L('▶ One gesture','▶ Un seul geste'))+(stored.last?action('past',L('Last replay','Dernière reprise')):'')+'</div>'+opts+(help?'':text)+
    '<details '+(help?'open':'')+'><summary>'+L('Controls and flight','Pilotage et commandes')+'</summary><p>'+instructions()+'</p><p>'+L('Gold adds a link. Long chains fly more slowly but hold a light longer. Lift near a sun you helped ignite with three or more links to give its charge to the new pilot. Each sun can do this once.','Chaque éclat ajoute un maillon. Une longue chaîne ralentit, mais retient un phare plus longtemps. Avec au moins trois maillons, relâchez près d’un soleil que vous avez aidé à éveiller. Il donne sa charge au nouveau pilote une seule fois.')+'</p><p>'+L('A pilot can join your light from the other side. The arc below it shows remaining range. Meet a resting pilot to recover spare links. New skies carry forward observed orbit speeds. Same sky restores the original start.','Un pilote peut rejoindre le phare opposé. L’arc sous lui indique son autonomie. Rejoignez un pilote au repos pour reprendre ses maillons. Un nouveau ciel conserve les vitesses apprises. Le même ciel rétablit la situation initiale.')+'</p></details>'+hierarchy()+status()+offer()+
    '<div class="actions">'+(location.protocol!=='file:'?'<a href="'+get('gallery').getAttribute('href')+'">Arcade ↗</a>'+action('offline',L('Save game offline','Jeu hors ligne')):'')+'</div><p class="fine">'+L('All resources are fictional and have no monetary value.','Les ressources sont fictives et sans valeur monétaire.')+'</p>'
  }
  get('close').hidden=end;
  const on=(id,f)=>{if(get(id))bind(id,f)};
  on('back',dismiss);on('retry',()=>start(x,end?'again':'restart'));on('other',()=>start(F.fresh((s.seed+1699)>>>0,s.climate,F.archive(s)),'transfer'));
  on('recover',()=>{start(resume.x,'saved',false,resume.t);begin('resume');resume=null});
  on('alt',()=>start(variant.alt,'time',true));
  on('tempo',()=>{slow=!slow;if(liveRecord)liveRecord.slow=slow;menu(mode)});
  on('motion',()=>{quiet=!quiet;menu(mode)});on('locale',()=>{fr=!fr;labels();draw();menu(mode)});
  on('demo',()=>start(movie,'demo',true));on('past',()=>start(F.parse(stored.last),'last',true));
  on('fork',()=>start(x,'fork',false,fork[0]));on('rewatch',()=>start(x,'watch',true));
  on('offline',()=>download('Living-Singularity.html',location.pathname));
  on('share',async()=>{
   const url=F.link(x,lang()),node=get('copy');
   try{await navigator.clipboard.writeText(url);node.textContent=L('Challenge copied','Défi copié')}
   catch{node.innerHTML='<textarea readonly rows="2"></textarea>';node.firstChild.value=url;node.firstChild.select()}
  });
  on('export',()=>{
   snapshotAttempt();
   const url=URL.createObjectURL(new Blob([JSON.stringify({lang:lang(),session,note:get('notes').value})],{type:'application/json'}));
   download('OMEGA-X.json',url);setTimeout(()=>URL.revokeObjectURL(url),3000)
  });
  if(!panel.open)panel.showModal();audio();panel.scrollTop=0;
  (get(end?'retry':'back')).focus({preventScroll:true})
 }
 function onMap(e){
  let p=cv.getBoundingClientRect();return G.pt((e.clientX-p.left)*720/p.width,(e.clientY-p.top)*1220/p.height)
 }
 cv.addEventListener('pointerdown',e=>{
  if(e.button!==0||pointer||!begin(e.pointerType))return;
  e.preventDefault();cv.focus({preventScroll:true});cv.setPointerCapture(e.pointerId);
  const p=onMap(e);pointer={id:e.pointerId,p,t:s.tick,drag:false};put(p)
 });
 cv.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer?.id)return;
  const p=onMap(e);if(G.d(p,pointer.p)>12)pointer.drag=true;put(p)
 });
 cv.addEventListener('pointerup',e=>{
  if(e.pointerId!==pointer?.id)return;
  if(pointer.drag||s.tick-pointer.t>=5)lift();
  pointer=null
 });
 cv.addEventListener('pointercancel',()=>{if(pointer)menu('pause')});
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 bind('split',lift);bind('pause',()=>menu('pause'));bind('help',()=>menu('help'));bind('lesson',()=>menu('help'));
 bind('watch',()=>start(challenge,'watch',true));bind('trailer',()=>start(movie,'demo',true));bind('close',dismiss);
 bind('language',()=>{fr=!fr;labels();draw();announce(short())});bind('music',()=>{music=!music;labels();if(music)wake();else audio()});
 function suggest(){
  if(begin('guide')){put(F.guide(s));liveRecord.guide=true}
 }
 bind('guide',suggest);
 panel.addEventListener('cancel',e=>{e.preventDefault();if(!s.done)dismiss()});
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||panel.open)return;
  if(['p','P','Escape'].includes(e.key)){e.preventDefault();if(!e.repeat)menu('pause');return}
  if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)lift()}
  if((e.key.startsWith('Arrow')||e.key.toLowerCase()==='h')&&begin('keys')){
   e.preventDefault();cv.focus({preventScroll:true});
   if(e.key.startsWith('Arrow'))keys.add(e.key);else if(!e.repeat)suggest()
  }
 });
 window.addEventListener('keyup',e=>{
  if(keys.has(e.key)&&!armed)put(G.at(s.pilots[0],['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].indexOf(e.key)*Math.PI/2,18));
  keys.delete(e.key)
 });
 const hide=()=>{if(!panel.open&&running)menu(s.done?'end':'pause');song.pause()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();else audio()});
 window.addEventListener('blur',hide);window.addEventListener('pagehide',hide);window.addEventListener('resize',fit);
 function load(){
  let x=F.parse(location.hash)||(q.get('film')==='1'?movie:null);
  prepare(x||F.fresh(movie.seed),x?'challenge':'first');if(panel.open)dismiss()
 }
 window.addEventListener('hashchange',load);
 read();fit();load();requestAnimationFrame(frame)
}
Fly();
