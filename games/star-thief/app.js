(()=>{
 'use strict';
 const G=Heist(),F=Film(G),K=Fork(G,F),featured=__FEATURE__,by=id=>document.getElementById(id);
 const root='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/',pub=root+'star-thief/';
 const params=new URLSearchParams(location.search);
 let lang=params.get('lang')==='fr'||!params.get('lang')&&/^fr/i.test(navigator.language)?'fr':'en';
 const T=(en,fr)=>lang==='fr'?fr:en,cv=by('field'),b=cv.getContext('2d',{alpha:false}),panel=by('panel'),sheet=by('sheet');
 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 let soft=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 let tiny=(navigator.deviceMemory||8)<4||(navigator.hardwareConcurrency||8)<4;
 const music=typeof Audio==="function"?new Audio():{play(){},pause(){}};music.loop=true;music.volume=.42;
 let audio=null,loud=false;
 function syncSound(){
  by('sound').textContent='♫ '+(loud?T('On','Oui'):T('Off','Non'));by('sound').setAttribute('aria-pressed',String(loud));
  by('sound').setAttribute('aria-label',T('Sound','Son'));
  if(!loud||panel.open||document.hidden){music.pause();return}
  try{
   if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();
   audio.resume().catch(()=>{})
  }catch{}
  if(!music.src)music.src='data:audio/mpeg;base64,__PULSE__';
  music.play()?.catch(()=>{})
 }
 function ping(kind,p=0,n=1){
  if(!audio||!loud||panel.open)return;
  const shape={take:[802,1460,.16],steal:p?[969,120,.34]:[228,1300,.3],bank:[220,634,.38],end:p?[575,185,.65]:[362,1340,.76],start:[174,620,.09]}[kind];if(!shape)return;
  try{
   const o=audio.createOscillator(),v=audio.createGain(),now=audio.currentTime;
   o.frequency.setValueAtTime(shape[0]+n*15,now);o.frequency.exponentialRampToValueAtTime(shape[1],now+shape[2]);
   v.gain.setValueAtTime(.001,now);v.gain.exponentialRampToValueAtTime(p?.045:.1,now+.009);
   v.gain.exponentialRampToValueAtTime(.001,now+shape[2]);o.connect(v);v.connect(audio.destination);
   o.type=kind==='steal'?'triangle':'sine';o.start(now);o.stop(now+shape[2]+.03)
  }catch{}
 }
 let ctx,sky=null,loaded=false;
 const image=new Image();
 const makePaint=()=>{ctx=Shine(b,G,sky,make,lang)};
 const random=()=>Math.floor(Math.random()*4294967296)>>>0;
 const vault='omega.star-thief.8.1';
 let best=null,storeOK=true;
 try{
  const z=localStorage.getItem(vault);
  if(z!==null){best=F.unpack(z);if(!best||!F.replay(best).done){storeOK=false;best=null}}
 }catch{storeOK=false}
 let s,q,active=false,press=null,point=null,tap=null,downAt,downSpot,command=0,mode='play',anchor=null,ghost=null,branch=null,watching=null,finish=0,displayed=false,style='fresh',started=false,hold=0,lens=false,reverse=null,keys=new Set();
 const stats={finished:0,rewinds:0,rematches:0,newSkies:0},counts={rewind:'rewinds',rematch:'rematches',newSky:'newSkies'};
 const names=()=>T('Star Thief','Voleur d’étoiles');
 function localise(){
  document.documentElement.lang=lang;document.title=names()+' · GAME Ω VIII';
  by('title').innerHTML=T('Star<br>Thief','Voleur<br>d’étoiles');by('compact').textContent=names().toUpperCase();
  by('tag').innerHTML=T('Steal the <strong class="pink">pink stars.</strong> Lift to race home. First to <b>eight</b> wins.','Vole les <strong class="pink">étoiles roses.</strong> Relâche pour rentrer. Il en faut <b>huit</b> pour gagner.');
  by('rules').textContent=T('Drag or use the arrow keys. Collect stars and fly through the pink trail. Release to return to the sun. Space returns home. H opens help.','Glisse ou utilise les flèches. Attrape les étoiles et traverse la piste rose. Relâche pour revenir au soleil. Espace pour rentrer. H pour l’aide.');
  by('language').textContent=T('FR','EN');by('help').textContent=T('How to play','Aide');
  by('movie').textContent=T('↶ Play the trailer match','↶ Rejouer la bande-annonce');
  by('watch').textContent=T('▶ Watch route','▶ Voir le trajet');by('origin').textContent=T('From start','Du début');
  by('arcade').href=(location.protocol==='file:'?root:'../')+'arcade/'+T('index','fr')+'.html';
  cv.setAttribute('aria-label',names());syncSound();makePaint()
 }
 function announce(x){by('status').textContent=x}
 let expire;
 function toast(x){
  announce(x);by('msg').textContent=x;by('msg').hidden=false;
  clearTimeout(expire);expire=setTimeout(()=>{by('msg').hidden=true},1450)
 }
 function clear(){press=null;point=null;tap=null;keys.clear()}
 function close(){panel.close();syncSound();cv.focus({preventScroll:true})}
 function start(data,at=0,how='fresh'){
  clear();started=false;style=how;mode='play';active=false;watching=null;finish=0;displayed=false;hold=0;branch=null;reverse=null;
  anchor=data.steps.length?data:null;
  const from=at*3;
  s=F.replay(data,from);
  if(s.done){start(F.fresh(data.seed,data.brain));return}
  ghost=at?K.route(data,from):null;q=F.view(s,data.steps.slice(0,at));
  by('branchBar').hidden=!anchor;by('msg').hidden=true;command=0;
  if(panel.open)close();announce(score())
 }
 function receive(){
  const invite=F.unpack(location.hash)||(!location.hash&&params.get('film')==='1'?F.unpack(featured.lost):null);
  if(invite)start(invite,invite.fork,'invite');
  else{
   const val=params.get('sky');start(F.fresh(/^\d{1,10}$/.test(val)?Number(val):random()));
   if(location.hash)toast(T('Invalid replay · New race','Reprise invalide · Nouvelle course'))
  }
 }
 function score(){return s.bots.map(a=>a.bank.length).join(' – ')}
 function show(kicker,heading){
  clear();sheet.replaceChildren();
  el('div',kicker,'kicker');el('h2',heading).id='heading';
  if(!panel.open)panel.showModal();panel.scrollTop=0;syncSound()
 }
 function el(name,txt,cls='',where=sheet){
  const z=document.createElement(name);z.textContent=txt;z.className=cls;where.append(z);return z
 }
 const action=(label,fn,cls='',where=sheet)=>{const z=el('button',label,cls,where);z.onclick=fn;return z};
 function record(){
  stats.finished++;
  const code=F.pack(q);
  if(storeOK&&F.unpack(code)?.steps.length){
   try{localStorage.setItem(vault,code);best=F.unpack(code)}catch{storeOK=false}
  }
 }
 function url(data,at){
  const fragment=F.pack(data,at);
  return {link:pub+'index.html?lang='+lang+'&sky='+data.seed+fragment,full:!!F.unpack(fragment)?.steps.length}
 }
 function postcard(data,at){
  const w=F.replay(data),m=make(1200,675),c=m.getContext('2d'),v=Shine(c,G,sky,make,lang);
  c.fillStyle='#120828';c.fillRect(0,0,1200,675);
  if(sky)c.drawImage(sky,0,240,sky.width,sky.height-240,0,0,1200,675);
  c.lineJoin=c.lineCap='round';
  v.glow(850,282,461,'#733bff',.58);
  v.text('GAME Ω    /    VIII',312,90,27,'#fbe29d',524,800);
  v.text(names().toUpperCase(),312,170,68,'#ffdc56',540,900,6,true);
  v.text(w.bots.map(a=>a.bank.length).join(' – '),312,309,147,'#fff7dc',521,900,9,true);
  v.text(w.win?T('I beat Nyx.','J’ai battu Nyx.'):T('Can you beat Nyx?','Peux-tu battre Nyx ?'),312,432,37,'#fff9ee',508);
  v.text(T('Sky ','Ciel ')+w.seed+'    /    '+(at/20).toFixed(2).replace('.',T('.',','))+' s',312,531,27,'#f1d9ff',508);
  const routes=[[],[]];
  F.replay(data,w.tick,t=>{if(t.tick%3===0)t.bots.forEach((a,i)=>routes[i].push([621+a.x*.706,312+(a.y-607)*.526]))});
  routes.forEach((pts,i)=>{
   c.beginPath();for(const pt of pts)c.lineTo(...pt);
   const col=i?'#ff62ab':'#ffde43';c.strokeStyle=col+'44';c.lineWidth=17;c.stroke();c.strokeStyle=col;c.lineWidth=4;c.stroke();
   for(let j=0;j<pts.length;j+=21)v.token(...pts[j],12,i)
  });
  v.bot(715,440,72,1,false,w.win?1:-1,.6,-.21);
  v.bot(1022,193,65,1,true,w.win?-1:1,-.5,.27);
  v.text(T('THE ACTUAL FLIGHT PATHS','LES TRAJETS DE LA PARTIE'),880,601,20,'#ffe3f2',473,800);
  const a=document.createElement('a');a.download='Star-Thief-'+data.seed+'.png';a.href=m.toDataURL('image/png');a.click()
 }
 function share(data,at,back){
  const z=url(data,at);
  show(names(),z.full?T('Your turn.','À ton tour.'):T('Challenge a friend','Défie un ami'));
  el('p',z.full?T('This link puts a friend in your shoes. They can watch your route or choose their own.','Ce lien place un ami aux commandes. Il peut voir ton trajet ou en inventer un.'):T('This long run shares the sky and starting pilots only.','Cette longue partie partage le ciel et les pilotes de départ seulement.'));
  const u=el('input','');u.value=z.link;u.readOnly=true;u.setAttribute('aria-label',T('Challenge link','Lien du défi'));u.onclick=()=>u.select();
  const copy=action(T('Copy link','Copier le lien'),async()=>{
   try{await navigator.clipboard.writeText(z.link);copy.textContent=T('Copied ✓','Copié ✓')}catch{u.focus();u.select();copy.textContent=T('Select and copy the link above','Sélectionne et copie le lien')}
  },'cta');
  action(T('Save scorecard · PNG','Enregistrer la carte · PNG'),()=>postcard(data,at));
  if(navigator.share)action(T('Share…','Partager…'),()=>navigator.share({title:names(),url:z.link}).catch(()=>{}));
  action(T('Back','Retour'),back)
 }
 function rewind(data,at){
  const full=F.view(s,data.steps);full.fork=at;
  if(soft||q.steps.length-at>1000){start(full,at,'rewind');return}
  const history=[];
  F.replay(full,s.tick,w=>{if(w.tick>=at*3&&(w.tick-at*3)%9===0)history.push({bots:JSON.parse(JSON.stringify(w.bots)),stars:w.stars.slice(),tick:w.tick,ai:{log:w.ai.log.slice(-1)},events:[]})});
  reverse={frames:history,full,at,duration:0};mode='rewind';clear();close()
 }
 function end(){
  displayed=true;
  if(mode==='watch'){
   const data=watching.data;
   show(T('Replay','Reprise')+'  ·  '+score(),s.win?T('Gold wins','L’or gagne'):T('Nyx wins','Nyx gagne'));
   action(T('Play from this fork','Rejouer ce moment'),()=>start(data,watching.at,'invite'),'cta');
   action(T('Watch again','Revoir'),()=>watch(data,watching.at));
   if(watching.back)action(T('Back to my match','Ma partie'),watching.back);
   action(T('New sky','Nouveau ciel'),()=>start(F.fresh(random())));return
  }
  if(!branch)branch=K.seek(s,q);
  const cuts=s.events.filter(e=>e.kind==='steal'&&!e.p).reduce((a,e)=>a+e.count,0);
  const u=branch;
  show(names()+'    /    '+s.seed,s.win?T('You beat Nyx.','Tu as battu Nyx.'):T('Nyx wins.','Nyx gagne.'));
  const row=el('div','','score');el('b',s.bots[0].bank.length,'',row);el('span','–','',row);el('b',s.bots[1].bank.length,'pink',row);
  el('small',T('Stars stolen by you','Tes étoiles volées')+'  '+cuts+'   ·   '+T('Generations','Générations')+'  '+s.ai.generation,'center');
  const rerun=()=>start(F.fresh(s.seed,s.ai.pool),0,'rematch');
  const another=()=>start(F.fresh(random(),s.ai.pool),0,'newSky');
  const re=()=>rewind(q,u.fork);
  const label=T('↶ Rewind ','↶ Reculer de ')+((s.tick-u.fork*3)/60).toFixed(1).replace('.',T('.',','))+' s';
  const next=T('New sky  →','Nouveau ciel  →');
  if(u.solution)el('p',T('There’s a way to win from here.','Tu peux encore gagner à partir de ce moment.'),'center');
  action(s.win?next:label,s.win?another:re,'cta');
  const pair=el('div','','row');
  action(T('Rematch','Revanche'),rerun,'',pair);action(s.win?label:next,s.win?re:another,'',pair);
  if(u.solution)action(T('▶ See a winning route','▶ Voir un trajet gagnant'),()=>watch(u.solution,u.fork,true),'alt');
  const line=el('div','','row');
  action(T('Send this moment','Partager ce moment'),()=>share(q,u.fork,end),'',line);
  action(T('Flight log','Journal de vol'),()=>log(end),'',line);
  el('small',T('Rematch keeps this sky and Nyx’s new pilots.','La revanche conserve ce ciel et les nouveaux pilotes de Nyx.'));
 }
 function watch(data,at,back=false){
  const old={s,q,branch,style,anchor,ghost};
  const restore=back?()=>{({s,q,branch,style,anchor,ghost}=old);mode='play';watching=null;end()}:null;
  start(data,at);mode='watch';watching={data,at,back:restore};by('branchBar').hidden=true;active=true;hold=0;
 }
 function log(back){
  const v=s.ai,w=v.log.at(-1);
  show('Ω  /  '+s.seed,T('Flight log','Journal de vol'));
  el('p',T('Nyx predicts where you’ll be in 0.4 seconds. Eight families test twelve guesses each. The bright dot marks the best fit to recent turns.','Nyx prévoit ta position dans 0,4 seconde. Huit familles testent douze hypothèses chacune. Le point lumineux indique la plus précise sur tes derniers virages.'));
  if(w){
   el('p',T('Pilot ','Pilote ')+w.id+'  ·  '+T('Generation ','Génération ')+v.generation+'  ·  '+v.tests+T(' trials',' essais'));
   el('small',T('Weights for motion, home, free stars and interception','Poids du mouvement, du retour, des étoiles et de l’interception')+' — '+w.g.slice(0,4).join(' / ')+T('. Search step ','. Pas de recherche ')+w.g[4]+'.');
   el('small',T('Recent fit improved in ','Meilleur ajustement dans ')+v.promoted+' / '+v.generation+T(' generations. Forecasts can still miss.',' générations. Les prévisions restent imparfaites.'))
  }
  if(!storeOK)el('small',T('Local save unavailable. Play and sharing still work.','Sauvegarde locale indisponible. Le jeu et le partage restent accessibles.'));
  el('small',T('This tab only · Completed, rewind starts, rematches, new skies','Dans cet onglet · Parties terminées, retours, revanches, nouveaux ciels')+' — '+Object.values(stats).join(' / '));
  action(lens?T('Hide prediction','Masquer la prévision'):T('Show prediction in cyan','Prévision en cyan'),()=>{lens=!lens;back()});
  if(s.done&&mode==='play')action(T('Watch my race','Revoir ma course'),()=>watch(q,0,true));
  action(T('Back','Retour'),back,'cta')
 }
 function movie(){
  show('GAME Ω VIII',T('Change the ending.','Change la fin.'));
  el('p',T('A 5–9 loss. From the same position, a different route won 8–7. Take over 2.4 seconds before the loss.','Défaite de 5 à 9. Même position, autre trajectoire, victoire de 8 à 7. Prends les commandes 2,4 secondes avant la défaite.'));
  const film=F.unpack(featured.lost),win=F.unpack(featured.won);
  action(T('Play the turning point','Rejouer le moment décisif'),()=>start(film,film.fork,'invite'),'cta');
  action(T('Watch the comeback','Voir la remontée'),()=>watch(win,win.fork));
  const a=el('a',T('Download trailer · MP4','Télécharger la bande-annonce · MP4'));
  a.href=(location.protocol==='file:'?pub:'')+lang.toUpperCase()+'.mp4';a.download='Star-Thief-'+lang.toUpperCase()+'.mp4';
  action(T('Back','Retour'),resume)
 }
 function resume(){if(displayed&&s.done)end();else close()}
 function guide(){
  if(!s||mode==='rewind')return;
  show('GAME Ω VIII',names());
  el('p',by('rules').textContent);
  el('p',T('Steal the pink stars before Nyx reaches the sun. A cut takes that star and all those behind it. A blue shield blocks a return steal for half a second.','Attrape les étoiles roses avant que Nyx atteigne le soleil. Tu voles celle que tu touches et toutes celles qui suivent. Un bouclier bleu protège le butin une demi-seconde.'));
  el('small',T('Tap a star for a round trip. Both pilots grow the sun. First to bank eight wins. The dotted white line shows the old route after a rewind.','Touche une étoile pour un aller-retour. Les deux pilotes agrandissent le soleil. Dépose huit étoiles pour gagner. Après un retour, le pointillé blanc trace l’ancien trajet.'));
  action(T('Continue','Continuer'),resume,'cta');
  const r=el('div','','row');
  action(T('Flight log','Journal de vol'),()=>log(guide),'',r);
  action(T('Trailer','Bande-annonce'),movie,'',r);
  const line=el('div','','row');
  action(T('New sky','Nouveau ciel'),()=>start(F.fresh(random())),'',line);
  const a=el('a','Arcade ↗','',line);a.href=by('arcade').href;
  if(location.protocol!=='file:'){
   const link=el('a',T('Save offline game · HTML','Jeu hors ligne · HTML'));
   link.href='index.html';link.download='Star-Thief-'+lang.toUpperCase()+'.html'
  }
  if(best&&mode!=='watch')action(T('Watch last race','Revoir la dernière course'),()=>watch(best,0));
  if(anchor&&best&&mode!=='watch')action(T('Mix our pilots','Combiner nos pilotes'),()=>start(F.fresh(anchor.seed,F.mix(F.replay(anchor).ai.pool,F.replay(best).ai.pool))));
  action(soft?T('More motion','Plus de mouvement'):T('Reduce motion','Réduire le mouvement'),()=>{soft=!soft;resume()})
 }
 panel.addEventListener('cancel',e=>{e.preventDefault();resume()});
 by('help').onclick=guide;by('movie').onclick=movie;by('watch').onclick=()=>watch(anchor,anchor.fork||0);
 by('origin').onclick=()=>start(F.fresh(q.seed,q.brain));
 by('sound').onclick=()=>{loud=!loud;syncSound();ping('take')};
 by('language').onclick=()=>{
  lang=T('fr','en');localise();
  try{const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u)}catch{}
 };
 window.addEventListener('hashchange',()=>{if(loaded)receive()});
 function begin(){
  if(!started){started=true;if(counts[style])stats[counts[style]]++;by('branchBar').hidden=true;ping('start')}
  active=true;hold=0
 }
 function coord(e){const z=cv.getBoundingClientRect();return G.loc((e.clientX-z.left)*720/z.width,(e.clientY-z.top)*1216/z.height)}
 const possible=()=>loaded&&!s.done&&!panel.open&&mode==='play';
 cv.addEventListener('pointerdown',e=>{
  if(!possible()||press!==null||e.button>0)return;
  e.preventDefault();cv.focus({preventScroll:true});cv.setPointerCapture?.(e.pointerId);
  press=e.pointerId;tap=null;point=coord(e);downSpot=point;downAt=performance.now();begin()
 });
 cv.addEventListener('pointermove',e=>{if(press===e.pointerId)point=coord(e)});
 cv.addEventListener('pointerup',e=>{
  if(press!==e.pointerId)return;
  const p=coord(e);
  if(performance.now()-downAt<220&&G.dist(downSpot,p)<27&&G.dist(s.bots[0],p)>30)tap=p;
  press=null;point=null
 });
 cv.addEventListener('pointercancel',e=>{if(press===e.pointerId){clear();active=false}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clear();if(active&&!panel.open&&!s.done&&mode!=='rewind')guide()}syncSound()});
 window.addEventListener('blur',()=>{if(press!==null||keys.size){clear();active=false}});
 window.addEventListener('keydown',e=>{
  if(!loaded||panel.open||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='h'||e.key==='H'||e.key==='Escape'){e.preventDefault();guide();return}
  if(!possible()||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))return;
  if(e.key===' '&&e.target?.tagName==='BUTTON')return;
  e.preventDefault();cv.focus({preventScroll:true});tap=null;
  if(e.key===' ')clear();else keys.add(e.key);
  begin()
 });
 window.addEventListener('keyup',e=>keys.delete(e.key));
 function target(){
  const a=s.bots[0],k=x=>Number(keys.has('Arrow'+x));
  if(keys.size)return G.loc(a.x+112*(k('Right')-k('Left')),a.y+112*(k('Down')-k('Up')));
  if(tap&&G.dist(a,tap)<27)tap=null;
  return point||tap
 }
 function advance(){
  if(!active||s.done)return;
  const index=Math.floor(s.tick/3);
  if(s.tick%3===0){
   if(mode==='watch'){
    if(index>=watching.data.steps.length){start(watching.data,watching.at);return}
    command=watching.data.steps[index]
   }else{
    const a=target();
    command=a?F.encode(a.x,a.y):0;
    if(!command&&!s.bots[0].tail.length&&G.dist(s.bots[0],G.sun)<G.radius(s)){active=false;hold=0;return}
   }
   q.steps.push(command)
  }
  const n=s.events.length;
  G.tick(s,F.aim(command));
  for(let j=n;j<s.events.length;j++){
   const e=s.events[j];ping(e.kind,e.p,e.count);
   if(e.kind==='bank')announce(score())
  }
  if(s.done){
   clear();active=false;finish=.001;
   if(mode==='play')record();
   announce(s.win?T('You win','Tu gagnes'):T('Nyx wins','Nyx gagne'))
  }
 }
 function caption(){
  if(mode==='watch')return T('▶ Replay','▶ Reprise');
  if(s.done)return s.win?T('You win!','Victoire !'):T('Nyx wins','Nyx gagne');
  if(!started&&anchor)return '';
  if(!s.tick)return T('Drag to fly. Lift to race home.','Glisse pour voler. Relâche pour rentrer.');
  if(!active)return T('Tap a star or chase Nyx.','Vise une étoile ou poursuis Nyx.');
  if(s.bots.every(a=>a.bank.length===7))return T('Last star!','Dernière étoile !');
  if(point||keys.size)return s.bots[0].tail.length?T('Lift to save your stars.','Relâche pour sauver tes étoiles.'):T('Cut through a pink star.','Traverse une étoile rose.');
  return T('First to 8 wins.','Il faut 8 étoiles pour gagner.')
 }
 let prev=0,lastDraw=-100,acc=0,slow=0;
 function frame(ms){
  requestAnimationFrame(frame);
  const dt=Math.min(.095,(ms-prev)/1000);prev=ms;
  if(document.hidden||panel.open)return;
  if(mode==='rewind'){
   reverse.duration+=dt;
   const f=reverse.duration/.47;
   if(f>=1||!reverse.frames.length){start(reverse.full,reverse.at,'rewind');return}
   ctx.draw(reverse.frames[Math.floor((reverse.frames.length-1)*(1-f))],{caption:T('↶ Choose another route','↶ Change de trajet')});return
  }
  acc+=dt*60;while(acc>=1){advance();acc--}
  if(finish){
   finish+=dt;
   if(finish>.46&&!displayed){end();return}
  }
  if(!active&&!s.done)hold+=dt;
  if(ms-lastDraw<(active||s.done?(tiny?30:12):soft?120:32))return;
  lastDraw=ms;
  const ts=performance.now();
  ctx.draw(s,{forkLabel:!started&&anchor&&mode==='play',time:ms/1000,aim:active?F.aim(command):null,still:soft,extra:(finish||hold)*60,ghost,caption:caption(),lens,intro:!anchor&&!s.tick});
  if(performance.now()-ts>18&&++slow>18)tiny=true
 }
 function ready(){
  if(loaded)return;loaded=true;localise();receive();requestAnimationFrame(frame)
 }
 image.onload=()=>{sky=image;ready()};image.onerror=ready;image.src='data:image/webp;base64,__NIGHT__';
})();
