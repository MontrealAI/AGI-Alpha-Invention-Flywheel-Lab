function play(model){
 'use strict';model??=2;
 const G=Bloom(),M=Minds(G,prior,scouts),T=Tape(G,M);
 const $=k=>document.getElementById(k),field=$('field'),c=field.getContext('2d',{alpha:false}),panel=$('panel'),song=$('song');
 const maker=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),V=Studio(c,G,maker);
 const q=new URLSearchParams(location.search);
 const key='game.omega.xi.bloom.1'+(model===2?'':'.lab'+model);
 let fr=q.get('lang')==='fr',quiet=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches||false;
 let path,state,last,challenge,pass=null,frame=null,view='',held=null,selected=-1,target=-1,point=null,hover=-1,cursor=-1,hint=null;
 let preview=null,attempt=null,entry="start",personal=true;
 let safe=true,raw=null,stash={best:[0,0,0],v:1},resume=null;
 let invalid=false,stamp=0,changed=true,flash=0,active=false,bright=false,ac=null;
 const L=(a,b)=>fr?b:a,lang=()=>fr?'fr':'en',title=()=>L('BLOOM','ÉCLOSION');
 const mode=l=>[L('Calm','Calme'),'Arcade','Expert'][l];
 const txt=(i,v)=>{$(i).textContent=v},bind=(i,f)=>{if($(i))$(i).onclick=f};
 function read(){
  try{
   raw=localStorage.getItem(key);
   if(raw===null)return;
   const d=JSON.parse(raw);
   if(d?.v!==1||!Array.isArray(d.best)||d.best.length!==3||!d.best.every(v=>Number.isSafeInteger(v)&&v>=0)||
     d.open!=null&&!(resume=T.read(d.open,model)))throw Error();
   if(resume&&T.run(resume,model).state.over){resume=null;throw Error()}
   stash=d
  }catch{safe=false}
 }
 function save(credit=false){
  if(pass||model!==2||!personal)return;
  const v={...stash,best:stash.best.slice()};
  if(credit&&personal)v.best[path.l]=Math.max(v.best[path.l],state.total);
  if(state.over||!path.moves.length){delete v.open;resume=null}
  else if(T.pack(path).length<=8000){v.open=T.pack(path);resume=null}
  else{safe=false;delete v.open;resume=null}
  stash=v;
  if(safe)try{
   if(localStorage.getItem(key)!==raw)throw Error();
   const out=JSON.stringify(v);localStorage.setItem(key,out);raw=out
  }catch{safe=false}
 }
 function audio(){
  song.volume=.32;
  if(!bright||document.hidden||panel.open){song.pause();return}
  try{if(!ac&&window.AudioContext)ac=new AudioContext();ac?.resume().catch(()=>{});song.play().catch(()=>{})}catch{}
 }
 function note(n,duration=.16){
  if(!bright||!ac||panel.open||document.hidden)return;
  const at=ac.currentTime,v=ac.createOscillator(),g=ac.createGain(),f=[392,494,587,740,880,988,1175,1480][n%8];
  v.type='sine';v.frequency.setValueAtTime(f*.95,at);v.frequency.exponentialRampToValueAtTime(f,at+.024);
  g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.074,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  v.connect(g);g.connect(ac.destination);v.start(at);v.stop(at+duration+.01)
 }
 function labels(){
  document.documentElement.lang=lang();document.title='GAME Ω XI · '+title();
  txt('word',title());txt('mark',title());txt('lang',fr?'EN':'FR');
  txt('intro',L('Join two matching robots in a straight line. Each robot in between can grow a line of its own.','Reliez deux robots identiques en ligne droite. Chaque robot entre les deux peut tracer sa propre ligne.'));
  txt('left',L('Awake','Éveillés'));txt('center',L('By robots','Par les robots'));txt('right',L('Best','Record'));
  txt('invite',L('Share a garden','Partager'));txt('open',L('Difficulty & gardens','Niveaux et jardins'));
  txt('keys',L('Arrows move. Space or Enter selects both ends in turn. Escape cancels. H shows a line. U undoes. P pauses.','Flèches pour bouger. Espace ou Entrée pour choisir chaque extrémité. Échap pour annuler. H pour un indice, U pour annuler un coup, P pour une pause.'));
  for(const [id,v] of [['sound',L('Sound','Son')],['lang',fr?'English':'Français'],['help',L('How to play','Comment jouer')],['pause',L('Pause and options','Pause et options')],['close',L('Close','Fermer')],['field',title()+' · '+$('intro').textContent]]){
   $(id).setAttribute('aria-label',v);$(id).title=v
  }
  $('sound').setAttribute('aria-pressed',String(bright));
  $('hub').href='../arcade/'+(fr?'fr':'index')+'.html';$('hub').hidden=location.protocol==='file:';
  status()
 }
 function message(v,tone=''){txt('msg',v);$('msg').dataset.tone=tone}
 function threatened(){
  const next=G.tide(state);
  return G.heights(state.b).map((v,i)=>v+next[i].length-G.H)
 }
 const freshCue=()=>state.t===0&&path.seed===8633&&path.l===1;
 function status(){
  changed=true;
  txt('mode',mode(path.l)+' ▾');
  $('brand').setAttribute('aria-label',L('Difficulty and gardens · ','Niveaux et jardins · ')+mode(path.l));
  txt('right',personal?L('Best','Record'):L('Practice','Essai'));txt('best',personal?stash.best[path.l]:'–');txt('count',state.total);txt('kids',state.echo);
  txt('back',pass?L('Stop','Arrêter'):L('↶ Undo','↶ Annuler'));$('back').disabled=!pass&&!state.t&&!frame;
  txt('hint',L('Hint','Indice'));$('hint').disabled=!!pass||!!frame;
  const watch=challenge?.moves.length&&!state.t;
  txt('inspect',pass?L('Take over','À vous'):watch?L('▶ Watch','▶ Voir'):last?L('See why','Détails'):L('New garden','Autre jardin'));
  $('inspect').classList.toggle('notice',!!watch||!!last&&last.play.count>last.play.first.count);
  $('inspect').disabled=!!frame&&!pass;
  if(frame)return;
  if(invalid)return message(L('Link unreadable. Try a new line.','Lien illisible. Essayez une autre ligne.'),'bad');
  if(pass)return message(L('Replay','Reprise')+' · '+state.t+' / '+pass.moves.length);
  if(selected>=0){
   if(preview&&target>=0){
    const v=preview.count-preview.lines[0].cells.length;
    if(preview.danger)return message(L('Overflow! Slide back to change your move.','Débordement ! Faites glisser le doigt pour changer de coup.'),'bad');
    return message(L('Release · You +','Relâchez · Vous +')+preview.lines[0].cells.length+L('  ·  Robots +','  ·  Robots +')+v,'good')
   }
   return message(L('Find its twin in the same row or column.','Trouvez son jumeau sur la même ligne ou colonne.'))
  }
  if(state.over)return message(L('This garden is full.','Le jardin est plein.'));
  if(watch)return message(L('Play this garden or watch the original.','Jouez ou regardez la partie d’origine.'));
  if(freshCue()&&hint?.[0]===6&&hint[1]===11)return message(L('Slide from one glowing gold robot to the other.','Glissez d’un robot doré à l’autre sur la ligne.'));
  if(threatened().some(n=>n>0))return message(L('Clear the red columns before they rise!','Dégagez les colonnes rouges avant la montée !'),'bad');
  if(hint)return message(L('Join the two glowing robots.','Reliez les deux robots qui brillent.'));
  if(last){
   const r=last.play,d=r.count-r.first.count;
   if(state.total>=100&&last.before.total<100)return message(L('A star is born! Keep growing.','Une étoile est née ! Continuez.'),'good');
   if(d>0)return message(L('A new route woke '+d+' more. Tap See why.','Un autre trajet en a éveillé '+d+' de plus. Touchez Détails.'),'good');
   if(!r.depth)return message(L('Cross more robots to start a chain.','Traversez plus de robots pour lancer une chaîne.'));
   return message(L('You +','Vous +')+r.lines[0].cells.length+L('  ·  Robots +','  ·  Robots +')+(r.count-r.lines[0].cells.length)+'  ·  '+L('Wave ','Vague ')+(state.t+1),'good')
  }
  message($('intro').textContent.split('.')[0]+'.')
 }
 function clean(){preview=null;selected=target=hover=-1;held=point=null;hint=null;invalid=false;changed=true}
 function set(x){
  const result=T.run(x,model);if(!result)return false;
  clean();cursor=-1;pass=frame=null;path=x;state=result.state;
  last=result.play?{before:result.before,play:result.play}:null;
  if(freshCue()&&!challenge?.moves.length)hint=[6,11];
  status();return true
 }
 function launch(x,recording=null,reason='start'){
  if(reason==='watch'&&personal&&path?.moves.length&&!state.over)resume=path;
  attempt=null;entry=reason;personal=reason!=='takeover'&&reason!=='watch';
  challenge=recording;set(x);close();
  if(state.over)menu('end')
 }
 function next(l=path.l){launch(T.fresh(G.word(path.seed+317),l),null,'new')}
 function startWatch(x){
  launch(T.fresh(x.seed,x.l),x,"watch");pass=x;hint=null;status();move(x.moves[0])
 }
 function tap(i){
  if(i<0||!state.b[i]){clean();status();return}
  if(selected>=0&&G.line(state.b,selected,i)){move([selected,i]);return}
  clean();
  if(G.pairs(state.b).some(p=>p.includes(i))){selected=i;note(0,.1);status()}
  else{status();message(L('No twin in this row or column.','Aucun jumeau sur cette ligne ou colonne.'))}
 }
 function record(){
  if(!attempt){
   attempt={seed:path.seed,level:path.l,entry,from:state.t,moves:0,undos:0,hints:0,ends:0};
   if(log.length>=100)log.shift();
   log.push(attempt)
  }
  return attempt
 }
 function move(p){
  const result=M.step(state,p,'learn',model);if(!result)return;
  clean();cursor=-1;
  frame={pair:p,play:result.play,after:result.state,start:performance.now(),beat:-1,delay:quiet?85:192};
  status();message(L('You +','Vous +')+frame.play.lines[0].cells.length);changed=true
 }
 function complete(){
  const {pair,play,after}=frame;
  last={before:state,play};state=after;path={...path,moves:path.moves.concat([pair])};frame=null;
  if(!pass){
   const run=record();run.moves++;if(run.moves===1)run.from=state.t-1;
   run.awake=state.total;run.ends+=+state.over
  }
  save(true);status();
  if(state.over||pass&&state.t>=pass.moves.length){menu('end');return}
  if(pass)move(pass.moves[state.t])
 }
 function undo(){
  if(pass){launch(T.fresh(pass.seed,pass.l),pass);return}
  if(frame){frame=null;clean();status();return}
  if(!path.moves.length)return;
  record().undos++;
  set({...path,moves:path.moves.slice(0,-1)});save();close()
 }
 function take(){
  personal=false;attempt=null;entry='takeover';frame=pass=null;clean();close();status();
  if(state.over)undo()
 }
 function animate(now){
  if(!active&&!document.hidden&&!panel.open){
   if(frame){
    const o=frame,r=o.play,age=now-o.start,span=(r.depth+1)*o.delay;
    o.step=age/o.delay;
    const beat=Math.max(0,Math.min(r.depth,Math.floor(o.step)));
    if(beat!==o.beat){
     note(beat,.27);o.beat=beat;
     const count=r.lines.filter(l=>l.depth<=beat).reduce((n,l)=>n+l.cells.length-1,1);
     txt('count',state.total+count);txt('kids',state.echo+count-r.lines[0].cells.length);
     if(beat)message(L('Generation ','Génération ')+beat+'   ✦   +'+count,'good')
    }
    const cap=v=>Math.max(0,Math.min(1,v));
    const out=span+(quiet?65:205);
    o.exit=cap((age-out)/(quiet?1:136));o.fall=cap((age-out-(quiet?1:136))/(quiet?1:190));o.fall=1-(1-o.fall)**3;
    if(o.fall>=1)complete()
   }
   if(frame||changed||(!quiet&&now-stamp>44)){
    V.render(state,now,{quiet,selected,target,point,hover,hint,cursor,anim:frame,preview,fr});stamp=now;changed=false
   }
  }
  requestAnimationFrame(animate)
 }
 function fit(){
  const w=Math.max(600,Math.min(1200,Math.ceil(field.getBoundingClientRect().width*(window.devicePixelRatio||1))));
  field.width=w;field.height=Math.round(w*926/600);c.setTransform(w/600,0,0,w/600,0,0);changed=true
 }
 function pos(e){
  const b=field.getBoundingClientRect(),u=(e.clientX-b.left)*600/b.width,v=(e.clientY-b.top)*926/b.height;
  const a=Math.floor(u/100),k=Math.floor((826-v)/100);
  return [u,v,u>=0&&u<600&&k>=0&&k<8?G.idx(a,k):-1]
 }
 function aim(u,v){
  if(selected<0)return;
  const previous=target;point=[u,v];target=-1;let dist=79;
  for(let j=0;j<G.N;j++)if(G.line(state.b,selected,j)){
   const d=Math.hypot(u-V.X(j),v-V.Y(j));if(d<dist){target=j;dist=d}
  }
  if(previous!==target)preview=target>=0?M.plan(state,[selected,target],'learn',model):null;
  changed=true
 }
 const busy=()=>frame||panel.open||pass||state.over;
 field.addEventListener('pointerdown',e=>{
  if(e.button!==0||held||busy())return;
  e.preventDefault();field.focus({preventScroll:true});cursor=-1;
  const [u,v,i]=pos(e);if(i<0){clean();status();return}
  if(selected>=0&&G.line(state.b,selected,i)){move([selected,i]);return}
  const prev=selected;tap(i);if(selected<0)return;
  field.setPointerCapture(e.pointerId);held={u,v,i,prev,id:e.pointerId,drag:false}
 });
 field.addEventListener('pointermove',e=>{
  if(busy())return;
  const [u,v,i]=pos(e);if(!held){if(e.pointerType==='mouse'){hover=i;changed=true}return}
  if(held.id!==e.pointerId)return;
  if(Math.hypot(u-held.u,v-held.v)>22)held.drag=true;
  if(held.drag){const was=target;aim(u,v);if(target!==was){if(target>=0)note(1,.12);status()}}
 });
 field.addEventListener('pointerup',e=>{
  if(held?.id!==e.pointerId)return;
  const [u,v]=pos(e),{i,prev,drag}=held,heldOrigin=[held.u,held.v];held=null;
  if(drag||Math.hypot(u-heldOrigin[0],v-heldOrigin[1])>44){
   aim(u,v);if(target>=0)move([i,target]);else{clean();status();message(L('Match two in a straight, unbroken line.','Reliez deux jumeaux sans traverser de case vide.'))}
  }else if(prev===i){clean();status()}
 });
 for(const evt of ['pointercancel','lostpointercapture'])field.addEventListener(evt,e=>{if(held?.id===e.pointerId){clean();status()}});
 field.addEventListener('pointerleave',()=>{hover=-1;changed=true});
 field.addEventListener('contextmenu',e=>e.preventDefault());
 function clue(){
  if(busy())return;
  record().hints++;clean();hint=T.advise(state,model)?.p;status();
  if(hint)txt('live',hint.map(spot).join(' → '))
 }
 function spot(i){
  const bot=[L('empty','vide'),L('gold fan','éventail doré'),L('blue ears','oreilles bleues'),L('red antenna','antenne rouge'),L('green leaves','feuilles vertes'),L('purple crown','couronne violette')][state.b[i]];
  return String.fromCharCode(65+G.x(i))+(8-G.y(i))+' '+bot
 }
 window.addEventListener('keydown',e=>{
  if(panel.open||e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.key.toLowerCase();
  if(k==='escape'&&selected>=0){clean();status();return}
  if(k==='p'||k==='escape'){e.preventDefault();menu('pause');return}
  if(k==='u'&&!e.repeat){undo();return}
  if(k==='h'){clue();return}
  if(busy())return;
  const d={arrowleft:-1,arrowright:1,arrowdown:-6,arrowup:6}[k];
  if(d||((k===' '||k==='enter')&&e.target.tagName!=='BUTTON'&&e.target.tagName!=='A')){
   e.preventDefault();field.focus({preventScroll:true});
   if(cursor<0)cursor=hint?.[0]??state.b.findIndex(Boolean);
   else if(d&&cursor+d>=0&&cursor+d<G.N&&(Math.abs(d)>1||G.y(cursor)===G.y(cursor+d)))cursor+=d;
   if(!d&&!e.repeat)tap(cursor);
   else{
    txt('live',spot(cursor)+(selected>=0&&G.line(state.b,selected,cursor)?L(' · match',' · paire'):''));
    changed=true
   }
  }
 });
 const button=(id,title,gold=false)=>'<button id="'+id+'"'+(gold?' class="hero"':'')+'>'+title+'</button>';
 const row=(...s)=>'<div class="row">'+s.join('')+'</div>';
 const para=v=>'<p>'+v+'</p>';
 function close(){
  if(panel.open){
   if(frame)frame.start+=performance.now()-flash;
   panel.close();view='';field.focus({preventScroll:true});audio()
  }
  changed=true
 }
 function home(){
  if(state.over||pass&&state.t===pass.moves.length)menu('end');else close()
 }
 // Recompute only on demand. The comparison never edits the garden.
 function comparison(){
  const {play:a,before:s}=last;
  if(s.mind?.generation&&a.w===s.mind.w){
   const reset=M.plan(s,path.moves.at(-1),'reset',model);
   if(a.count>reset.count&&a.danger<=reset.danger)return {b:reset,inherited:true}
  }
  return {b:a.first,inherited:false}
 }
 function diagram(id,run,other){
  const cv=$(id),ctx=cv.getContext('2d');ctx.setTransform(.5,0,0,.5,0,0);
  const a=last.play;
  const mark=a.lines.find(u=>other.lines.some(v=>v.from===u.from&&u.to!==v.to))?.from;
  const v=Studio(ctx,G,maker);v.render(last.before,0,{quiet:true,mark,anim:{play:run,step:run.depth+1,exit:0,fall:0}})
 }
 function details(){
  const a=last.play,{b,inherited}=comparison();
  let gain=a.count-b.count;
  const swap=a.lines.find(u=>b.lines.some(v=>v.from===u.from&&u.to!==v.to));
  const coord=i=>String.fromCharCode(65+G.x(i))+(8-G.y(i));
  const pivot=swap?coord(swap.from)+' → '+coord(swap.to):'';
  const old=last.before.mind||M.mind(),recipe=w=>w.join(' ');
  const winner=a.attempts.findIndex(trial=>trial[2]===a.quality);
  const label=[L('Longest','Longueur'),L('Trained','Entraînement'),L('Scout A','Éclaireur A'),L('Scout B','Éclaireur B'),
    a.w===old.w?L('Inherited','Héritage'):L('Variation','Variation'),L('Hybrid trial','Essai hybride')][winner];
  const cell=(id,title,n)=>'<div><canvas width="300" height="463" aria-hidden="true" id="'+id+'"></canvas>'+title+'<b>'+n+'</b></div>';
  return '<div class="duo">'+cell('naive',inherited?L('Memory reset','Sans mémoire'):L('Longest first','La plus longue'),b.count)+cell('chosen',inherited?L('Inherited','Avec mémoire'):L('Your garden','Votre jardin'),a.count)+'</div>'+
   (pivot?'<strong>'+L('Different turn at ','Autre trajet en ')+pivot+'</strong>':'')+
   para(inherited?L('The robots used a plan from an earlier swipe. With the same six tries and a fresh start, they would wake '+gain+' fewer.','Les robots ont repris une stratégie découverte plus tôt. Avec les mêmes six essais, repartir de zéro en aurait éveillé '+gain+' de moins.'):
    gain>0?L('Same swipe. The robots found '+gain+' more by changing a turn.','Même geste. Un changement de direction a permis d’en éveiller '+gain+' de plus.'):
    a.danger<b.danger?L('They sacrificed reach to keep more robots below the rim.','Ils ont raccourci le trajet pour éviter un débordement.'):
    L('Both routes woke the same number. Try a different pair.','Les deux trajets ont éveillé autant de robots. Essayez une autre paire.'))+
   '<details><summary>'+L('How they chose','Comment ils ont choisi')+'</summary>'+
   para(L('Each robot crossed can branch once to its twin. A branch stops at a gap or another branch. The garden tests six ways to choose turns. It avoids overflow first, then favours more awakenings and a level skyline.','Chaque robot traversé peut rejoindre son jumeau une fois. Une case vide ou une autre branche lui bloque le chemin. Le jardin teste six stratégies. Il privilégie les trajets qui évitent le débordement, puis ceux qui éveillent le plus de robots et équilibrent les colonnes.'))+
   '<p class="small">'+L('Awake per trial','Robots éveillés par essai')+' · '+a.attempts.map(t=>t[0]).join(' / ')+'<br>'+L('Deepest branch','Profondeur')+' · '+a.depth+'<br>'+L('Policy changes this round','Changements de stratégie')+' · '+state.mind.generation+'<br>'+
   L('Best plan','Meilleur plan')+' · '+label+'<br>'+
   L('Inherited weights','Poids hérités')+' · '+recipe(old.w)+'<br>'+
   L('Passed on','Poids transmis')+' · '+recipe(a.next.w)+'</p></details>'
 }
 function menu(section){
  if(!panel.open){flash=performance.now();held=point=preview=null;selected=target=-1;status()}
  view=section;
  const end=section==='end',help=section==='help',why=section==='why',share=section==='share',garden=section==='garden';
  const replay=!!pass,ended=state.over||replay&&state.t===pass.moves.length;
  const again=button('again',L('Same garden','Même jardin')),other=button('other',L('New garden','Autre jardin')),exit=button('exit',L('Continue','Continuer'),true);
  let body='',heading='';
  txt('tag','GAME Ω XI · '+mode(path.l)+'  /  '+path.seed.toString(36).toUpperCase());
  $('close').hidden=end;
  if(why&&last){
   heading=L('One line, two plans','Une ligne, deux plans');
   body=details()+exit+row(button('redo',L('Watch the last move','Revoir le coup')),button('share',L('Share','Partager')))
  }else if(share){
   heading=L('Pass it on','À vous de jouer');
   body=para(L('This link carries the starting garden and every finished move. Your friend can watch, take over or try another opening.','Le lien contient le jardin initial et tous les coups terminés. On peut suivre la partie, prendre la relève ou essayer une autre ouverture.'))+
   '<textarea readonly rows="3" id="address" aria-label="'+L('Challenge link','Lien du défi')+'"></textarea><p id="copy" role="status"></p>'+
   button('copyBtn',L('Copy challenge','Copier le défi'),true)+row(button('return',L('Back','Retour')),button('only',L('Just the starting board','Jardin initial seulement')))
  }else if(end){
   heading=replay?L('Your turn.','À vous de jouer.'):state.total>=100?L('A star is born.','Une étoile est née.'):L('The garden filled up.','Le jardin a débordé.');
   body='<div class="stats">'+[[state.total,L('Awake','Éveillés')],[state.echo,L('By robots','Par les robots')],[state.big,L('Best swipe','Meilleur coup')]].map(([n,t])=>'<div><b>'+n+'</b>'+t+'</div>').join('')+'</div>';
   let retry=personal?L('What if you started elsewhere?','Et si vous partiez d’ailleurs ?'):L('Replay and takeover runs leave your best and save untouched.','Une reprise ou un relais ne modifie ni votre record ni votre sauvegarde.');
   if(state.over&&last&&personal){
    const rescue=T.advise(last.before,model);
    retry=rescue&&rescue.play.danger===0?L('Another swipe could have saved this garden.','Un autre geste aurait pu sauver ce jardin.'):L('The last rise was unavoidable. Undo a move and look for an earlier turn.','La dernière montée était inévitable. Revenez en arrière et changez un coup précédent.')
   }
   if(last&&comparison().inherited){
    const {b}=comparison();
    retry=L('Last swipe with memory · ','Dernier coup avec mémoire · ')+last.play.count+L(' awake. Without it · ',' éveillés. Sans mémoire · ')+b.count+'.';
    body+=button('inherit',L('See the two routes','Comparer les deux trajets'))
   }
   body+=para(retry)+button('restart',replay?L('Play this garden','Jouer dans ce jardin'):L('Try that seed again','Rejouer ce jardin'),true)+
    row(button('undoEnd',replay&&!state.over?L('Take over','Prendre la relève'):L('Rewind','Revenir en arrière')),other,button('garden',L('Difficulty','Difficulté')))+
    row(button('watchGame',L('▶ Replay','▶ Revoir')),button('share',L('Share','Partager')),last?button('look',L('See why','Détails')):'')+notes()
  }else if(garden){
   heading=L('Choose your garden','Choisissez votre jardin');
   body=para(L('All three are open. More shapes and faster growth leave less room for error.','Les trois niveaux sont accessibles. Avec plus de formes et une croissance plus rapide, chaque geste compte.'))+
    row(...G.modes.map((m,i)=>button('mode'+i,mode(i)+' · '+(i+3)+' '+L('shapes','formes'))))+
    para(L('Pick a difficulty to start this seed again, or open a different seed.','Choisissez un niveau pour rejouer ce jardin ou passez à une autre graine.'))+
    row(again,other)+exit
  }else{
   heading=help?L('Find a pair.','Trouvez une paire.'):L('Take a breath.','Petite pause.');
   const rules=para($('intro').textContent)+para(L('Hold a swipe to preview it. Swipe across other robots. They turn at right angles to reach their own twins. Lines stop at gaps. You can also tap the two ends.','Gardez le doigt sur l’écran pour voir le trajet. Passez sur d’autres robots. Ils tournent à angle droit pour rejoindre leurs jumeaux. Une case vide bloque le passage. Vous pouvez aussi toucher les deux extrémités.'))+
    para(L('After each move the seeds below rise. Clear the red columns before they overflow. Wake 100 for your first star. Then see how far you can go.','Après chaque coup, les graines du bas montent. Dégagez les colonnes rouges avant qu’elles débordent. Éveillez 100 robots pour faire naître votre première étoile, puis continuez.'));
   body=(help?rules:'')+(help&&model===2?button('example',L('▶ Watch a robot remember · 5 moves','▶ La mémoire d’un robot en 5 coups')):'')+(ended?button('exit',L('Back','Retour'),true):exit)+
    (resume?button('resume',L('Continue saved game','Reprendre la partie enregistrée')):'')+
    row(button('garden',L('Difficulty','Difficulté')),other,button('share',L('Share','Partager')))+
    row(button('slow',quiet?L('Reduced motion ✓','Effets réduits ✓'):L('Reduce motion','Réduire les effets')),button('locale',fr?'English':'Français'))+
    (state.t&&!frame?row(button('watchGame',L('▶ Replay','▶ Revoir')),again):'')+
    (help?'':'<details><summary>'+L('How to play','Comment jouer')+'</summary>'+rules+'</details>')+
    '<p class="small">'+$('keys').textContent+'</p>'+notes()+
    ($('hub').hidden?'':row('<a href="'+$('hub').getAttribute('href')+'">Arcade ↗</a>','<a download="Bloom-XI.html" href="'+location.pathname.replace(/[^A-Za-z0-9./_~%:-]/g,'')+'">'+L('Offline game','Jeu hors ligne')+'</a>'))
  }
  if(!safe)body+='<p class="small">'+L('Session only. Existing saves were left intact.','Session seulement. Les sauvegardes existantes sont intactes.')+'</p>';
  txt('heading',heading);$('body').innerHTML=body;
  if(why&&last){const {b}=comparison();diagram('naive',b,b);diagram('chosen',last.play,b)}
  if(share){
   const addr=$('address');
   addr.value=T.link(path,fr);if(T.pack(path).length>8000){addr.value=T.link(T.fresh(path.seed,path.l),fr);txt('copy',L('Long run. This link shares the starting garden only.','Longue partie. Seul le jardin de départ sera partagé.'))}
   bind('only',()=>{addr.value=T.link(T.fresh(path.seed,path.l),fr);addr.select();txt('copy','')});
   bind('copyBtn',async()=>{try{await navigator.clipboard.writeText(addr.value);if(view==='share')txt('copy',L('Copied','Lien copié'))}catch{addr.select();txt('copy',L('Select and copy the link.','Sélectionnez et copiez le lien.'))}})
  }
  for(let i=0;i<3;i++)if($('mode'+i)){
   $('mode'+i).setAttribute('aria-pressed',String(path.l===i));bind('mode'+i,()=>launch(T.fresh(path.seed,i),null,'difficulty'))
  }
  const retry=()=>launch(T.fresh(path.seed,path.l),challenge,end&&!pass?'rematch':'restart');
  bind('exit',home);bind('return',home);bind('restart',retry);bind('again',retry);bind('other',()=>next());
  bind('garden',()=>menu('garden'));bind('undoEnd',()=>{if(pass)take();else undo()});
  bind('inherit',()=>menu('why'));bind('look',()=>menu('why'));bind('watchGame',()=>startWatch(path));bind('share',()=>menu('share'));
  bind('redo',()=>{const x=path;launch({...x,moves:x.moves.slice(0,-1)},x,'watch');pass=x;move(x.moves.at(-1))});
  bind('slow',()=>{quiet=!quiet;menu(view)});bind('locale',()=>{fr=!fr;labels();menu(view)});
  bind('resume',()=>{const x=resume;resume=null;launch(x,null,'resume')});
  bind('export',downloadNotes);
  bind('example',()=>startWatch(T.read('#b1.13d3.1.osgm675bhF')));
  if(!panel.open)panel.showModal();audio();panel.scrollTop=0;
  if(end)$('restart').focus({preventScroll:true})
 }
 const log=[];
 function notes(){
  return '<details><summary>'+L('Optional playtest','Essai facultatif')+'</summary><p class="small">'+L('Did you want another round? Which move surprised you? Export your note and local attempts. Nothing is sent.','Envie de rejouer ? Quel coup vous a surpris ? Exportez votre avis et vos essais. Rien n’est envoyé.')+'</p><textarea rows="2" id="note" aria-label="'+L('Feedback','Votre avis')+'"></textarea>'+button('export',L('Save notes','Enregistrer'))+'</details>'
 }
 function downloadNotes(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({lang:lang(),attempts:log,current:T.pack(path),note:$('note').value})],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='bloom.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),2500)
 }
 function load(){
  const hash=location.hash,x=T.read(hash,model);
  const l=G.modes.indexOf(q.get('mode'));
  launch(x?T.fresh(x.seed,x.l):T.fresh(8633,l>=0?l:1),x);
  if(hash&&!x){invalid=true;hint=null;status()}
 }
 bind('back',undo);bind('hint',clue);bind('inspect',()=>{
  if(pass){take();return}
  if(!state.t&&challenge?.moves.length){startWatch(challenge);return}
  if(last)menu('why');else next()
 });
 bind('brand',()=>menu('garden'));bind('pause',()=>menu('pause'));bind('help',()=>menu('help'));bind('close',home);bind('open',()=>menu('garden'));bind('invite',()=>menu('share'));
 bind('lang',()=>{fr=!fr;labels()});bind('sound',()=>{bright=!bright;audio();labels();note(1)});
 panel.addEventListener('cancel',e=>{e.preventDefault();home()});
 document.addEventListener('visibilitychange',()=>{active=document.hidden;if(active&&frame&&!panel.open)menu('pause');audio()});
 window.addEventListener('hashchange',load);window.addEventListener('resize',fit);
 $('keyart').src='data:image/webp;base64,__ART__';
 song.src='data:audio/mpeg;base64,__SONG__';
 read();load();labels();fit();requestAnimationFrame(animate)
}
play();
