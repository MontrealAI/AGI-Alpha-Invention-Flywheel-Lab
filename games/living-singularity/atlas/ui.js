function Fly(){
 'use strict';
 const G=Sky(),F=Atlas(G,Reels(G)),get=id=>document.getElementById(id),cv=get('sky'),ctx=cv.getContext('2d',{alpha:false}),panel=get('panel'),info=get('info'),song=get('soundtrack');
 get('art').src='data:image/webp;base64,__ART__';
 song.src='data:audio/mpeg;base64,__MUSIC__';
 const q=new URLSearchParams(location.search),movie=F.parse(film.reel),key='game.omega.x.atlas.v1';
 let fr=q.get('lang')==='fr',quiet=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false,slow=false,music=false,ac,active=false;
 let running=false,replaying=false,source,route,s,finish=-1,pointer=null,keys=new Set(),queue=[],view='',armed=false,origin='',resume=null,liveRecord=null,session=[];
 let stamp=0,bank=0,now=0,raw=null,safe=false,stored={v:1,map:0,level:1,bests:{}},challenge;
 const lang=()=>fr?'fr':'en',L=(a,b)=>fr?b:a;
 const action=(id,text,cl='')=>'<button id="'+id+'" class="'+cl+'">'+text+'</button>';
 const bind=(id,fn)=>{get(id).onclick=fn},announce=m=>{get('live').textContent=m};
 const title=()=>L('Star Atlas','Atlas stellaire');
 const short=()=>L('Drag through gold. Connect both lights on a circle. Lift to let half your chain fly.','Glissez sur l’or. Reliez les deux phares d’un cercle. Levez le doigt pour libérer la moitié de la chaîne.');
 const instructions=()=>L('Tap a light to fly there, or steer with the arrows. Press H or Guide to fly to one suggested target. Press again to choose another. Space splits the chain. P pauses. M opens all 8 maps.','Touchez un phare pour le rejoindre ou pilotez avec les flèches. Appuyez sur H ou sur Guide pour rejoindre une cible suggérée. Appuyez de nouveau pour en choisir une autre. La barre d’espace divise la chaîne. La touche P met le jeu en pause. M affiche les 8 cartes.');
 const maker=(w,h)=>{let z=document.createElement('canvas');z.width=w;z.height=h;return z};
 const chart=Charts(G,F,maker),painter=Studio(ctx,G,maker,chart);
 function fit(){
  const w=Math.min(1440,Math.max(720,Math.round(cv.getBoundingClientRect().width*Math.min(3,devicePixelRatio||1))));
  cv.width=w;cv.height=Math.round(w*1220/720);ctx.setTransform(w/720,0,0,w/720,0,0);
  if(s)draw()
 }
 const local=names=>names[fr?1:0], num=i=>String(i+1).padStart(2,'0');
 const mapName=i=>local(F.maps[i].name),difficulty=i=>local(F.levels[i].name);
 const name=x=>num(x.map)+' · '+mapName(x.map)+'  /  '+difficulty(x.level);
 const mapsLabel=()=>L('Maps','Cartes'),levelLabel=()=>L('Difficulty','Difficulté');
 const unlocked=()=>L('All 8 maps and 3 difficulties are open. Start anywhere.','Les 8 cartes et les 3 niveaux de difficulté sont accessibles dès le départ.');
 const goal=l=>L('Wake 6 suns in ','Éveillez 6 soleils en ')+F.levels[l].sec+' s. '+local(F.levels[l].about);
 const best=(m,l)=>stored.bests[F.code({map:m,level:l})];
 const count=l=>F.maps.filter((p,m)=>best(m,l)?.win).length+' / 8 '+L('cleared','réussies');
 const icons=F.maps.map((p,i)=>chart.icon(i));
 function deck(prefix,m,l){
  return F.maps.map((p,i)=>{
   const b=best(i,l);
   const mark=b?.win?'<span class="mark" aria-hidden="true">✓</span>':'';
   const record=b?.win?decimal(b.win/24,2)+' s':b?b.suns+' / 6 ☀':L('Play','Jouer');
   const label=b?.win?L('Cleared in ','Réussie en ')+record:b?L('Best ','Record ')+sunCount(b.suns):'';
   return '<button class="tile" style="--wash:'+p.tint+'88;--jewel:'+p.color+'" id="'+prefix+'m'+i+'" aria-label="'+num(i)+' '+mapName(i)+' '+label+'" aria-pressed="'+(m===i)+'"><span class="tag">'+num(i)+'</span>'+mark+icons[i]+'<strong>'+mapName(i)+'</strong><small>'+record+'</small></button>'
  }).join('')
 }
 const levels=(prefix,l)=>F.levels.map((p,i)=>'<button id="'+prefix+'l'+i+'" aria-pressed="'+(l===i)+'">'+difficulty(i)+'<small>'+p.sec+' s</small></button>').join('');
 function wire(prefix,m,l,fn){
  F.maps.forEach((p,i)=>bind(prefix+'m'+i,()=>fn(i,l,'m'+i)));
  F.levels.forEach((p,i)=>bind(prefix+'l'+i,()=>fn(m,i,'l'+i)))
 }
 let lastLabel='';
 function navigation(){
  const {map:m,level:l}=route,prop=F.maps[m],id=[m,l,fr,JSON.stringify(stored.bests)].join('/');
  if(lastLabel===id)return;
  lastLabel=id;
  const style=document.documentElement.style;
  style.setProperty('--accent',prop.color);style.setProperty('--tint',prop.tint);
  get('tag').textContent=unlocked();
  get('mLabel').textContent=mapsLabel();
  get('stamp').textContent=count(l);
  get('deck').innerHTML=deck('s',m,l);
  get('lLabel').textContent=levelLabel();
  get('levels').innerHTML=levels('s',l);
  get('tip').textContent=mapName(m)+' · '+local(prop.hint);
  get('rules').textContent=goal(l);
  get('map').innerHTML='<small>'+L('8 maps open','8 cartes au choix')+'</small><b>'+num(m)+' '+mapName(m)+'</b>';
  get('difficulty').innerHTML='<small>'+levelLabel()+' · '+F.levels[l].sec+' s</small><b>'+difficulty(l)+'</b>';
  const next=L('Next map','Carte suivante')+' · '+mapName((m+1)%8);
  get('skip').setAttribute('aria-label',next);get('skip').title=next;
  wire('s',m,l,swap)
 }
 function playMap(m,l,carry=false){
  let x=F.fresh(m,l);
  if(carry){x.m=F.archive(s);x.climate=s.climate}
  start(x,carry?'voyage':'map')
 }
 function swap(m,l){
  if(running&&!s.done){choose(m,l);return}
  playMap(m,l)
 }
 function nextMap(){
  const i=(route.map+1)%8;
  if(running&&!s.done)choose(i,route.level);
  else playMap(i,route.level,s.done&&!replaying)
 }
 function closePanel(){
  if(view==='maps'&&s.done){menu('end');return}
  dismiss()
 }
 function choose(m=route.map,l=route.level,focus='m'+m){
  if(view!=='maps'){
   if(!s.tick&&running&&!replaying){snapshotAttempt(true);liveRecord=null;running=false;labels()}
   flush();if(!s.done)save();view='maps';panel.classList.add('maps');
   get('close').hidden=false;get('mode').textContent='GAME Ω X';
   get('heading').textContent=L('Choose any map','Choisissez une carte')
  }
  const flight=running&&!s.done;
  info.innerHTML='<p class="tight">'+unlocked()+'</p><div class="deck" role="group" aria-label="'+mapsLabel()+'">'+deck('p',m,l)+'</div>'+
   '<div class="routeRow"><b>'+levelLabel()+'</b><span></span><b id="summary">'+count(l)+'</b></div>'+
   '<div class="levels" role="group" aria-label="'+levelLabel()+'">'+levels('p',l)+'</div>'+
   '<p class="hint" aria-live="polite">'+goal(l)+'</p><p id="preview"><b>'+mapName(m)+'</b> · '+local(F.maps[m].hint)+'</p>'+
   action('launch',L('Play ','Jouer sur ')+mapName(m)+' · '+difficulty(l),'main gold')+
   (flight?'<p class="fine">'+L('This starts a new round. Close to resume this flight.','Vous lancerez une nouvelle partie. Fermez pour reprendre ce vol.')+'</p>':'');
  wire('p',m,l,choose);
  bind('launch',()=>playMap(m,l));
  if(!panel.open){panel.showModal();audio()}
  get('p'+focus).focus({preventScroll:true});panel.scrollTop=0
 }
 bind('map',()=>choose());bind('difficulty',()=>choose(route.map,route.level,'l'+route.level));bind('skip',nextMap);
 function read(){
  try{
   raw=localStorage.getItem(key);
   if(raw!==null){
    const v=JSON.parse(raw);
    if(v?.v!==1||!F.shape(v.map,v.level)||!v.bests||typeof v.bests!=='object'||Array.isArray(v.bests))return;
    for(const [k,b] of Object.entries(v.bests)){
     if(!/^[0-7]-[0-2]$/.test(k)||!Number.isInteger(b?.suns)||b.suns<0||b.suns>6||!Number.isInteger(b.win)||b.win<0||b.win>F.levels[+k[2]].sec*24||b.win&&b.suns!==6)return
    }
    for(let k of ['last','open'])if(v[k]!=null&&!F.parse(v[k])?.rows.length)return;
    if(v.open){
     const x=F.parse(v.open);
     if(!Number.isInteger(v.at)||v.at<=x.rows.at(-1)[0]||v.at>=F.levels[x.level].sec*24||F.run(x,v.at).done)return;
     resume={x,t:v.at}
    }
    stored=v
   }
   safe=true
  }catch{safe=false}
 }
 function write(next){
  stored=next;
  if(!safe)return;
  try{
   if(localStorage.getItem(key)!==raw){safe=false;return}
   let wrote=JSON.stringify(next);localStorage.setItem(key,wrote);raw=wrote
  }catch{safe=false}
 }
 function save(end=false){
  if(replaying||!route.rows.length)return;
  const next={...stored,map:route.map,level:route.level};
  if(end){
   delete next.open;delete next.at;next.last=F.pack(route);
   const b=best(route.map,route.level),won=G.outcome(s).won;
   next.bests={...stored.bests,[F.code(route)]:{suns:Math.max(b?.suns||0,s.wake),win:won?Math.min(b?.win||s.end,s.tick):b?.win||0}};
   resume=null
  }else{next.open=F.pack(route);next.at=s.tick}
  write(next)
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
  navigation();
  get('guide').textContent=L('Guide ›','Guide ›');
  get('split').textContent=L('Split','Diviser')+(s?.pilots[0].body.length?' · '+Math.ceil(s.pilots[0].body.length/2):'');
  get('describe').textContent=name(route)+' '+goal(route.level)+' '+short()+' '+instructions();cv.setAttribute('aria-label',title()+' · '+name(route));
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
  const sets={pulse:[988,1320],food:[550+(e.n%4)*110],birth:[587,880,1175],sun:[330,495,659,988],win:[330,494,660,824,988,1320],gift:[392,587],rest:[440,330]};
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
  flush();running=watch;replaying=watch;source=x;route={...x,m:x.m.slice(),rows:[]};
  if(at){route.rows=x.rows.filter(r=>r[0]<at);s=F.run(route,at)}else s=F.make(x);
  if(!watch)challenge=x.rows.length?x:null;
  origin=how;liveRecord=null;armed=false;finish=-1;bank=0;stamp=0;now=0;
  if(!watch&&how!=='challenge'&&(stored.map!==x.map||stored.level!==x.level))write({...stored,map:x.map,level:x.level});
  labels();draw();announce(name(x)+' · '+(watch?L('Watching a replay','Reprise en cours'):goal(x.level)+' '+short()))
 }
 function draw(){
  painter.draw(s,now,{fr,quiet,post:finish>=0?Math.max(0,now-finish):0,aim:s.intent});
 }
 function dismiss(){
  panel.classList.remove('maps');if(panel.open)panel.close();view='';stamp=bank=0;cv.focus({preventScroll:true});audio()
 }
 function start(x,how='sky',watch=false,at=0){prepare(x,how,watch,at);dismiss();wake()}
 function begin(k){
  if(panel.open||replaying||s.done)return false;
  if(!running){
   running=true;stamp=bank=0;labels();wake();
   liveRecord={map:route.map,level:route.level,sky:s.seed,how:origin,from:s.tick,input:k,slow,guide:false,firstSun:null,firstSplit:null};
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
  const handoff=G.pilotsOnly(s),before=s.events.length,last=s.pilots[0].body.length;
  F.tick(s,stride());
  for(let e of s.events.slice(before)){
   cue(e);
   if(e.kind==='sun'||e.kind==='birth'||e.kind==='gift')announce(score());
   if(liveRecord){
    if(e.kind==='sun')liveRecord.firstSun??=s.tick;
    if(e.kind==='birth')liveRecord.firstSplit??=s.tick
   }
  }
  if(!handoff&&G.pilotsOnly(s)&&!s.done)announce(L('Pilots only. Gather gold and lift near a ring.','Aux pilotes de jouer. Captez l’or et relâchez près d’un anneau.'));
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
  panel.classList.remove('maps');
  if(!s.tick&&running&&!replaying){snapshotAttempt(true);liveRecord=null;running=false;labels()}
  if(s.done)mode='end';
  flush();view=mode;if(!s.done)save();
  const end=mode==='end',help=mode==='help',n=G.outcome(s),win=n.won,x=replaying?source:route;
  let fork=x.rows.filter(r=>r[1]===2).at(-1);
  let variant=end&&fork?F.shift(x):null;
  const shifted=variant?(variant.dt<0?L('⅛ s earlier','⅛ s plus tôt'):L('⅛ s later','⅛ s plus tard')):'';
  const experiment=variant?'<div class="row"><button id="alt">▶ '+shifted+'</button><span>'+variant.n.suns+' / 6 ☀ · '+variant.n.solo+L(' without you',' sans vous')+'</span></div>':'';
  get('heading').textContent=end?(win?(n.solo===5?L('They lit five.','Cinq sans vous.'):L('A star is born.','Une étoile est née.')):sunCount(n.suns)):help?L('Teach them to fly','Apprenez-leur à voler'):L('Flight paused','Vol en pause');
  get('mode').textContent=(replaying?L('Replay','Reprise')+' · ':'')+name(x);
  const onward=(x.map+1)%8;
  const choice=action('choose',L('8 maps · Change difficulty','8 cartes · Changer la difficulté'),'main');
  let change=action('retry',L('Restart','Recommencer'))+action('other',L('Next map','Carte suivante'));
  let opts='<div class="actions">'+action('tempo',slow?L('Slow · On','Ralenti actif'):L('Slow motion','Ralenti'))+action('motion',quiet?L('Motion reduced','Effets réduits'):L('Reduce motion','Réduire les effets'))+action('locale',fr?'EN':'FR')+'</div>';
  if(end){
   const advice=x.level===2&&n.solo<2&&n.suns>=2?
    L('Your pilots need 2 suns without you. Lift near your first sun, then leave a pair to them.','Vos pilotes doivent éveiller 2 soleils sans vous. Relâchez près du premier soleil et laissez-leur une paire de phares.'):
    variant&&variant.n.suns>s.wake?
    (variant.dt<0?L('Try lifting a little earlier.','Essayez de relâcher un peu plus tôt.'):L('Try holding a little longer.','Gardez le doigt posé un peu plus longtemps.')):
    !s.wake?L('Follow the gold and connect both lights before you lift.','Suivez l’or et reliez les deux phares avant de relâcher.'):local(F.maps[x.map].hint);

   if(win)get('heading').textContent=L(mapName(x.map)+' cleared!','Carte réussie !');
   const b=best(x.map,x.level),record=b?.win?L('Best time','Meilleur temps')+' · '+decimal(b.win/24)+' s':'';
   const retry=action('retry',(replaying?L('Your turn','À vous'):L('Retry','Rejouer'))+'<span>'+mapName(x.map)+'</span>',win&&!replaying?'':'gold');
   const next=action('other',L('Next map →','Carte suivante →')+'<span>'+num(onward)+' · '+mapName(onward)+'</span>',win&&!replaying?'gold':'');
   info.innerHTML='<p id="report">'+score()+'</p><p class="tight">'+decimal(s.tick/24)+' s · '+count(x.level)+'</p>'+
    '<p class="hint">'+(win?mapName(onward)+' · '+local(F.maps[onward].hint):advice)+'</p>'+
    '<div class="pairCtas">'+retry+next+'</div>'+choice+
    '<div class="actions">'+action('rewatch',L('▶ Replay','▶ Revoir'))+action('share',L('Copy challenge','Copier le défi'))+
    (fork?action('fork',L('Change my split','Changer la division')):'')+action('remix',L('Remix this map','Variante de la carte'))+'</div><div id="copy" role="status"></div>'+experiment+
    '<p class="fine">'+record+'</p>'+hierarchy()+offer()+status()
  }else{
   let text='<p>'+short()+'</p><p class="hint">'+goal(x.level)+(x.level===2?L(' After you help with four, only your pilots can finish the rest.',' Après quatre soleils avec votre aide, seuls vos pilotes peuvent éveiller les autres.'):'')+'</p><p>'+mapName(x.map)+' · '+local(F.maps[x.map].hint)+'</p>';
   info.innerHTML=(help?text:'<p id="report">'+score()+'</p>')+action('back',running?L('Resume','Reprendre'):L('Fly','Décoller'),'main gold')+choice+
    '<div class="actions">'+(resume?action('recover',L('Continue saved flight','Reprendre le vol enregistré')):'')+(running?change:'')+action('demo',L('▶ One gesture','▶ Un seul geste'))+(stored.last?action('past',L('Last replay','Dernière reprise')):'')+'</div>'+opts+(help?'':text)+
    '<details '+(help?'open':'')+'><summary>'+L('Controls and flight','Pilotage et commandes')+'</summary><p>'+instructions()+'</p><p>'+L('Gold adds a link. Long chains fly more slowly but hold a light longer. Lift near a sun you helped ignite with three or more links to give its charge to the new pilot. Each sun can do this once.','Chaque éclat ajoute un maillon. Une longue chaîne ralentit, mais retient un phare plus longtemps. Avec au moins trois maillons, relâchez près d’un soleil que vous avez aidé à éveiller. Il donne sa charge au nouveau pilote une seule fois.')+'</p><p>'+L('A pilot can join your light from the other side. The arc below it shows remaining range. Meet a resting pilot to recover spare links. Finish a flight and choose Next map to carry learned speeds forward. Retry restores the same start. You can choose any map at any time.','Un pilote peut rejoindre le phare opposé. L’arc sous lui indique son autonomie. Rejoignez un pilote au repos pour reprendre ses maillons. Après un vol, Carte suivante conserve les vitesses apprises. Rejouer rétablit le départ initial. Toutes les cartes sont accessibles en tout temps.')+'</p></details>'+hierarchy()+status()+offer()+
    '<div class="actions">'+(location.protocol!=='file:'?'<a href="'+get('gallery').getAttribute('href')+'">Arcade ↗</a>'+action('offline',L('Save game offline','Jeu hors ligne')):'')+'</div><p class="fine">'+L('All resources are fictional and have no monetary value.','Les ressources sont fictives et sans valeur monétaire.')+'</p>'
  }
  get('close').hidden=end;
  const on=(id,f)=>{if(get(id))bind(id,f)};
  on('back',dismiss);on('retry',()=>start(x,end?'again':'restart'));on('other',nextMap);
  on('choose',()=>choose());on('remix',()=>start(F.fresh(x.map,x.level,(s.seed+1699)>>>0,s.climate,F.archive(s)),'transfer'));
  on('recover',()=>{start(resume.x,'saved',false,resume.t);begin('resume');resume=null});
  on('alt',()=>start(variant.alt,'time',true));
  on('tempo',()=>{slow=!slow;if(liveRecord)liveRecord.slow=slow;menu(mode)});
  on('motion',()=>{quiet=!quiet;menu(mode)});on('locale',()=>{fr=!fr;labels();draw();menu(mode)});
  on('demo',()=>start(movie,'demo',true));on('past',()=>start(F.parse(stored.last),'last',true));
  on('fork',()=>start(x,'fork',false,fork[0]));on('rewatch',()=>start(x,'watch',true));
  on('offline',()=>download('Star-Atlas.html',location.pathname));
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
  (get(end?(win&&!replaying?'other':'retry'):'back')).focus({preventScroll:true})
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
 bind('watch',()=>start(challenge,'watch',true));bind('trailer',()=>start(movie,'demo',true));bind('close',closePanel);
 bind('language',()=>{fr=!fr;labels();draw();announce(short())});bind('music',()=>{music=!music;labels();if(music)wake();else audio()});
 function suggest(){
  if(begin('guide')){put((G.pilotsOnly(s)?s.food.filter(f=>f.owner<0).sort((a,b)=>G.d(s.pilots[0],a)-G.d(s.pilots[0],b))[0]:null)??F.guide(s));liveRecord.guide=true}
 }
 bind('guide',suggest);
 panel.addEventListener('cancel',e=>{e.preventDefault();if(!s.done||view==='maps')closePanel()});
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||panel.open)return;
  if(e.key.toLowerCase()==='m'){e.preventDefault();if(!e.repeat)choose();return}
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
  const a=q.get('map'),b=['easy','arcade','expert'].indexOf(q.get('level'));
  const explicit=/^[1-8]$/.test(a)||b>=0;
  const m=/^[1-8]$/.test(a)?Number(a)-1:explicit?0:stored.map,l=b>=0?b:explicit?1:stored.level;
  prepare(x||F.fresh(m,l),x?'challenge':'first');if(panel.open)dismiss()
 }
 window.addEventListener('hashchange',load);
 read();fit();load();requestAnimationFrame(frame)
}
Fly();
