// One opportunity per playtest page. No persistence, fingerprinting, uploads or identity.
function ReplayTrial(arm){
 const enabled=['plain','echo'].includes(arm);
 const r={arm:enabled?arm:null,eligible:false,firstOutcome:null,choice:null,latencyMs:null,secondActive:false,secondComplete:false,reason:null,interrupted:false};
 let phase=0,shown=0,firstValid=null;
 function present(s,ms){
  if(!enabled)return;
  if(!phase&&s.over){
   phase=1;shown=ms;
   r.eligible=s.moves>0;r.firstOutcome=!s.moves?'no catch':s.me>s.them?'win':s.me===s.them?'tie':'loss'
  }else if(phase===2&&s.over){r.secondComplete=true;phase=3}
 }
 function choose(action,ms){
  if(!enabled||phase!==1)return;
  r.choice=action;r.latencyMs=r.interrupted?null:Math.max(0,Math.round(ms-shown));
  phase=['repeat','fresh'].includes(action)?2:3
 }
 function catchAt(time){
  if(phase!==2)return;
  if(firstValid===null)firstValid=time;
  if(time-firstValid>=1)r.secondActive=true
 }
 function interrupt(){if(phase===1)r.interrupted=true}
 function answer(reason){if(r.choice&&r.reason===null&&['own','asked','unsure'].includes(reason))r.reason=reason}
 function summary(){return {...r,unprompted:r.eligible&&r.secondActive&&r.reason==='own',
  immediate:r.eligible&&r.secondActive&&r.reason==='own'&&r.latencyMs!==null&&r.latencyMs<=5000}}
 return {enabled,present,choose,catchAt,interrupt,answer,summary}
}

(()=>{
 const D=Duel(),S=Swarm(D),$=id=>document.getElementById(id),stage=$('stage'),sheet=$('sheet'),song=$('song'),wall=$('wall'),sky=new Image();
 const home='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/';
 const args=new URLSearchParams(location.search),visit=D.parse(location.hash.slice(1));
 const low=matchMedia('(prefers-reduced-motion: reduce)').matches||(navigator.hardwareConcurrency||8)<4;
 let fr=(args.get('lang')||navigator.language||'en').startsWith('fr'),on=false,ctx=null;
 const L=(a,b)=>fr?b:a,title=()=>L('Beat My Echo','Défie mon Écho');
 const pic=Illustrator(stage.getContext('2d'),D,wall,sky,L);
 wall.src='@@hero@@';sky.src='@@sky@@';song.src='@@music@@';song.volume=.32;
 let seed=visit?.seed??(Math.random()*4294967296>>>0),rival=visit?.g||null,s=null,u=null,drag=null,when=0,hand=null,pick=-1,focus=null,tip='',until=0,frame=0,stamp=0,bank=0,now=0,menu='',tape=[],capturing=0,endAt=0,url=null;
 const label=(el,t)=>{el.title=t;el.setAttribute('aria-label',t)};
 function names(g){return L(['Quickdraw','Widewing','Crown Chaser','Star Thief'],['Éclair','Grande aile','Chasse-couronne','Voleur d’étoiles'])[D.tier(g)]}
 function say(txt){$('live').textContent=txt}
 function hint(txt,sec=1.55){tip=txt;until=now+sec;say(txt)}
 function buttons(){
  document.documentElement.lang=fr?'fr':'en';document.title=title()+' · GAME Ω v8.8.8 ∞';
  $('lang').textContent=L('FR','EN');label($('lang'),L('Français','English'));
  label($('help'),L('How to play','Comment jouer'));label($('sound'),on?L('Mute','Couper le son'):L('Sound on','Activer le son'));
  $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3z"/><path d="'+(on?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6l-6 6')+'"/></svg>';
  $('pause').innerHTML=u?'Ω':'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>';
  label($('pause'),u?L('Civilization and lineage','Civilisation et lignée'):L('Pause','Pause'));
  label(stage,u?L('Draw an arc through stars around the sun','Trace un arc autour du soleil'):s?L('Loop stars and avoid crosses','Entoure les étoiles et évite les croix'):L('Draw around the stars or press Space','Entoure les étoiles ou appuie sur Espace'));
  $('status').textContent=u?L('Your civilization','Ta civilisation'):s?L('Outscore Echo','Bats Écho'):rival?names(rival):'GAME Ω v8.8.8 ∞'
 }
 function music(){
  if(on&&!menu&&!document.hidden){try{song.play().catch(()=>{})}catch{}}else song.pause()
 }
 function ping(f,top,n=.19){
  if(!on||!ctx)return;
  try{
   const z=ctx.currentTime,o=ctx.createOscillator(),a=ctx.createGain();
   o.type='sine';o.frequency.setValueAtTime(f,z);o.frequency.exponentialRampToValueAtTime(top,z+n);
   a.gain.setValueAtTime(.001,z);a.gain.exponentialRampToValueAtTime(.13,z+.013);a.gain.exponentialRampToValueAtTime(.001,z+n);
   o.connect(a).connect(ctx.destination);o.start(z);o.stop(z+n)
  }catch{}
 }
 $('sound').onclick=()=>{on=!on;if(on)try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume()}catch{}music();buttons();ping(350,930)};
 $('lang').onclick=()=>{fr=!fr;tip='';buttons()};
 if(args.get('film')==='1'){
  Showcase({D,S,stage,wall,sky,L,pic,song,buttons,language:()=>{fr=!fr},sound:()=>on,low});return
 }
 const cancel=()=>{drag=null;hand=null};
 function dispose(){capturing++;if(url){URL.revokeObjectURL(url);url=null}}
 function back(){dispose();menu='';if(sheet.open)sheet.close();stamp=0;bank=0;stage.focus({preventScroll:true});music();buttons()}
 const clock=()=>typeof performance==='undefined'?Date.now():performance.now();
 const trial=ReplayTrial(args.get('trial')),echoMode=args.get('trial')!=='plain';
 function againNow(fresh){
  if(!s?.over||menu!=='result')return;
  trial.choose(fresh?'fresh':'repeat',clock());
  const before=s;
  if(fresh){seed=(Math.imul(seed,1664525)+1013904223)>>>0;rival=null;
   try{history.replaceState(null,'',location.pathname+'?lang='+L('en','fr')+(trial.enabled?'&trial='+trial.summary().arm:''))}catch{}}
  const g=before.first;
  s=D.arena(seed,g,rival);s.first=g;
  if(!fresh){s.best=D.pace(before);if(echoMode)s.encore=D.memories(before)}
  s.returning=true;D.tick(s,0);
  cancel();focus=null;pick=-1;tip='';endAt=0;tape=[];u=null;back();
  say(s.encore?.shadow?L('Your shadow knows the route. Beat it to the stars.','Ton ombre connaît la route. Devance-la.'):s.ai?.borrowed?L('Your loop is back. Steal on mint.','Ta boucle revient. Vole au vert.'):L('New duel. Circle stars.','Nouveau duel. Entoure les étoiles.'));
  ping(340,1170,.22);paint()
 }
 function restart(fresh=false){
  if(fresh){seed=Math.random()*4294967296>>>0;rival=null;try{history.replaceState(null,'',location.pathname+'?lang='+L('en','fr'))}catch{}}
  say('');cancel();s=null;u=null;focus=null;pick=-1;tip='';endAt=0;tape=[];back()
 }
 function join(world=1){
  const parent=u?.genome;
  const past=u?[...(u.past||[]),{world:u.world,origin:u.origin,rounds:u.rounds,earned:u.earned,spent:u.spent}]:[];
  u=S.begin(s,world,parent);u.past=past;say('0 / 4096');cancel();focus=null;pick=-1;tip='';endAt=0;back();ping(274,878,.47)
 }
 function finish(p,seconds){
  if(!p.length||menu)return;
  if(u){if(S.submit(u,p)){ping(429,840,.31);say(L('Echo takes over','Écho prend le relais'))}
   else if(!u.flight)ping(211,80);return}
  if(!s){
   const z=D.inspect(p,D.intro(),[]);
   if(z.error){
    hint(z.error==='long'?L('A smaller loop will fit.','Essaie une boucle plus petite.'):L('Sweep around a star, then lift.','Contourne une étoile et relâche.'));
    ping(226,114);return
   }
   const g=D.imprint(p,z.hit,seconds,false);
   s=D.arena(seed,g,rival);s.first=g;D.tick(s,0);bank=0;stamp=0;tip='';ping(340,1250,.42);buttons();say(L('Your Echo is alive!','Ton Écho prend vie!'));return
  }
  if(s.over)return;
  const result=D.stroke(s,p,seconds);
  focus={...p.at(-1),at:s.t,ok:!result.error};
  if(result.error){if(result.error!=='rest'){ping(242,87);hint(({empty:L('Get a star inside','Entoure une étoile'),trap:L('Leave the red × outside','Évite les × rouges'),long:L('Try a tighter loop','Essaie une petite boucle'),short:L('Circle a star','Entoure une étoile')})[result.error],.88)}}
  else{trial.catchAt(s.t);tip='';if(result.flip){hint(L('You turned your loop!','Boucle récupérée!'),.86);ping(457,1500,.39)}ping(result.steal?620:350,result.steal?1710:720+40*s.streak,result.steal?.29:.15);say((result.steal?L('Steal! ','Vol! '):'')+s.me+' / '+s.them)}
 }
 function pos(e){
  const r=stage.getBoundingClientRect();
  return {x:D.bound((e.clientX-r.left)*720/r.width,-15,735),y:D.bound((e.clientY-r.top)*1120/r.height-154,-154,966)}
 }
 function move(e){
  if(!drag||e.pointerId!==hand)return;
  const p=pos(e);if(D.dist(p,drag.at(-1))<2.6)return;
  if(drag.length>=360)drag=drag.filter((_,i)=>!(i%2));
  drag.push(p)
 }
 stage.addEventListener('pointerdown',e=>{
  if(drag||menu||e.button>0||u?.flight||u?.done||!u&&s?.over)return;
  e.preventDefault();stage.focus({preventScroll:true});
  try{stage.setPointerCapture(e.pointerId)}catch{}
  pick=-1;hand=e.pointerId;when=now;drag=[pos(e)];
  if(on){ctx?.resume();music()}
 });
 stage.addEventListener('pointermove',move);
 stage.addEventListener('pointerup',e=>{
  if(!drag||hand!==e.pointerId)return;
  move(e);const p=drag;cancel();finish(p,Math.max(.17,now-when))
 });
 for(const k of ['pointercancel','lostpointercapture'])stage.addEventListener(k,e=>{if(e.pointerId===hand)cancel()});
 document.addEventListener('keydown',e=>{
  if(menu||e.ctrlKey||e.altKey||e.metaKey||e.target?.tagName==='INPUT')return;
  if(e.key==='Escape'||e.key==='p'||e.key==='P'){panel('pause');return}
  if(e.target?.tagName==='BUTTON'&&[' ','Enter'].includes(e.key))return;
  const shift=({ArrowLeft:-1,ArrowUp:u?-1:-3,ArrowRight:1,ArrowDown:u?1:3})[e.key]||0,number=/^[1-9]$/.test(e.key);
  if(!shift&&!number&&![' ','Enter'].includes(e.key))return;
  e.preventDefault();if(e.repeat||drag)return;
  stage.focus({preventScroll:true});
  if(pick<0)pick=u?6:4;
  if(shift||number){const n=u?12:9;pick=number?Number(e.key)-1:(pick+shift+n)%n;return}
  if(u){const v=S.sky(u).jewels[pick];finish(D.list(29,i=>D.at(S.C,v.a-.09+i*.058,212)),1);return}
  const c=s?s.nodes[pick]:D.hatch;
  finish(D.list(34,i=>D.at(c,D.TAU*i/34,s?97:132)),1)
 });
 function snapshot(){
  const a={...s,visible:D.active(s).map(v=>({...v})),traps:D.thorns(s),events:s.events.filter(e=>s.t-e.t<.84)};
  return {s:a,t:now,drag:drag?.slice(),pick,focus,tip,low}
 }
 function step(){
  if(u){
   const gen=u.gen;S.tick(u,1/30);
   if(gen!==u.gen){
    ping(280,u.done?1610:930,u.done?.8:.3);
    say(u.built+' / '+u.capacity);if(u.done){endAt=now+(low?1:3.3)}
   }
  }else if(s&&!s.over){
   const n=s.them,read=s.readAt;D.tick(s,1/30);
   if(!read&&s.readAt){ping(1220,530,.19);say(L('Your shadow knows this opening. Change course.','Ton ombre reconnaît ce début. Change de cap.'))}
   if(s.them>n)ping(395,192,.18);
   if(s.ai?.borrowed&&s.ai.end-s.t<=.6&&s.signal!==s.ai.start){s.signal=s.ai.start;ping(730,1050,.12)}
   if(Math.floor(s.t*15)>tape.length&&tape.length<360)tape.push(snapshot());
   if(s.over){say(L('Final score ','Score final ')+s.me+' / '+s.them);cancel();endAt=now+.28;ping(400,s.me>s.them?1300:172,.4)}
  }
 }
 function paint(){
  if(s&&!u){s.visible=D.active(s);s.traps=D.thorns(s)}
  pic.paint({s,u,t:now,low,drag,pick,tip,focus,friend:!!rival});
 }
 function anim(ts){
  if(!menu){
   const dt=stamp?Math.min(.35,(ts-stamp)/1000):0;stamp=ts;now+=dt;bank+=dt;
   if(now>until)tip='';
   while(bank>=1/30){step();bank-=1/30}
   if(!low||ts-frame>=32||drag){paint();frame=ts}
   if(endAt&&now>=endAt){endAt=0;panel(u?'star':'result')}
  }
  requestAnimationFrame(anim)
 }

 const write=(tag,css,txt,parent)=>{
  const node=document.createElement(tag);if(css)node.className=css;if(txt!==null)node.textContent=txt;parent.append(node);return node
 };
 function shareURL(){return home+'?lang='+L('en','fr')+'#'+D.code(seed,s.genes)}
 function saveBlob(blob,file){
  if(!blob)return;
  if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);
  const a=$('download');a.href=url;a.download=file;a.hidden=false;a.textContent=L('Save ','Enregistrer ')+file
 }
 function clip(card=false){
  const canvas=$('clip'),renderer=Illustrator(canvas.getContext('2d'),D,wall,sky,L),id=++capturing;
  const note=t=>{if(id===capturing)$('notice').textContent=t};
  const poster=()=>{
   if(u?.done)renderer.paint({s,u,t:now,pick:-1,low:true});
   else renderer.paint({s,card:true,name:names(s.genes)});
  };
  const png=()=>{
   poster();note(L('Send the image with your link.','Envoie l’image avec ton lien.'));
   canvas.toBlob(b=>{if(id===capturing)saveBlob(b,'Game-Omega.png')},'image/png')
  };
  if(card||!canvas.captureStream||!window.MediaRecorder||!tape.length){png();return}
  let stream,rec,parts=[];
  const stop=()=>{if(stream)stream.getTracks().forEach(t=>t.stop())};
  try{
   stream=canvas.captureStream(24);
   const type=['video/mp4;codecs=avc1.42E01F','video/webm;codecs=vp9','video/webm','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
   if(!type)throw Error();
   rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:3200000});
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
   rec.onerror=()=>{stop();if(id===capturing)png()};
   rec.onstop=()=>{
    stop();if(id!==capturing)return;
    if(!parts.length){png();return}
    saveBlob(new Blob(parts,{type:rec.mimeType}),'Echo.'+(type.includes('mp4')?'mp4':'webm'));
    note(L('Your highlight is ready.','Ton extrait est prêt.'))
   };
   const best=s.lessons.reduce((best,x)=>!best||x.points+40*x.steal>best.points+40*best.steal?x:best,null);
   const start=D.bound(Math.floor((best?.t||2100)*.15)-56,0,Math.max(0,tape.length-90));
   note(L('Rendering six seconds of your duel…','Création de ton extrait de six secondes…'));
   renderer.paint(tape[start]);rec.start();let zero;
   function render(ts){
    if(rec.state!=='recording')return;
    if(id!==capturing){rec.stop();return}
    zero??=ts;let n=Math.floor((ts-zero)*.015);
    if(n>=115){rec.stop();return}
    if(n<90)renderer.paint(tape[Math.min(start+n,tape.length-1)]);else poster();
    requestAnimationFrame(render)
   }
   requestAnimationFrame(render)
  }catch{stop();png()}
 }
 function closePanel(){
  if(menu==='help'&&u?.done||menu==='lineage'&&u?.done){panel('star');return}
  if(menu==='share'||menu==='media'||menu==='image'){panel(u?.done?'star':'result');return}
  if(menu==='done'){panel('result');return}
  if(menu==='result'){trial.choose('stop',clock());panel('done');return}
  if(menu==='star'){back();return}
  back()
 }
 function panel(page){
  dispose();cancel();menu=page;music();
  const root=$('content');root.replaceChildren();
  if(['star','share'].includes(page)){
   const img=write('img','',null,root);img.alt='';img.id='cover';img.src=wall.src;
   if(page==='star'&&location.protocol==='https:'){img.style.objectPosition='50% 78%';img.src='city.png'}
  }
  const body=write('div','',null,root);body.id='inside';
  const el=(tag,txt,c='',parent=body)=>write(tag,c,txt,parent);
  const head=(a,b)=>{el('div',a,'ribbon');el('h1',b).id='heading'};
  const btn=(txt,fn,c='',parent=body)=>{const k=el('button',txt,c,parent);k.onclick=fn;return k};
  const row=()=>el('div',null,'row');
  const link=(par,name,href)=>{const a=el('a',name,'',par);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a};
  const again=L('Rematch','Revanche'),share=L('Challenge a friend','Défier un ami');
  const backLabel=L('Back','Retour');
  if(page==='result'){
   const moves=D.memories(s),shadow=echoMode&&moves.shadow;
   const win=s.me>s.them,draw=s.me===s.them,best=moves[0],n=Math.abs(s.me-s.them);
   const atRisk=best&&echoMode,delta=s.best?s.me-s.best.score:null;
   const verdict=draw?L('A tie!','Égalité!'):win?L('You win by ','Tu gagnes de ')+n:L('Echo wins by ','Écho gagne de ')+n;
   head(names(s.learner)+'   ·   24 s',verdict);
   const steals=s.flips===0?L('No steals','Aucun vol'):
    s.flips===1?L('1 steal','1 vol'):s.flips+L(' steals',' vols');
   const score=el('div',s.me+'   /   ','score');el('b',s.them,'',score);
   el('small',L('You  /  Echo','Toi  /  Écho')+'   ·   '+steals+'   ·   '+(delta===null?s.peak+L(' in a row',' de suite'):delta>0?L('New best +','Nouveau record +')+delta:delta===0?L('Best tied','Record égalé'):delta+L(' vs best',' du record')));
   if(best){
    const strip=el('canvas',null,'strokeCard');strip.width=660;strip.height=142;
    const z=strip.getContext('2d'),a=Atelier(z,{T:D.TAU,pt:D.at,list:D.list,rng:D.random});
    const R=Math.max(24,...best.p.map(v=>D.dist(v,best.c)));
    const path=best.p.map(v=>({x:90+57*(v.x-best.c.x)/R,y:72+57*(v.y-best.c.y)/R}));
    a.glow(90,71,94,'#823cdf');a.line(path,'#ffc64577',12,true);a.line(path,'#ffdc6b',5,true);
    a.bot(90,78,24,1.1,false,true,.17);
    a.bot(575,82,45,.4,true,false,-.12);
    z.textAlign='center';z.textBaseline='middle';z.font='850 24px system-ui';
    z.fillStyle='#ffdf78';z.fillText(L('BEST LOOP','MEILLEURE BOUCLE'),326,37,286);
    z.font='950 53px system-ui';z.fillStyle='#fff9df';z.fillText('+'+best.points,328,91);
    label(strip,L('Best loop, ','Meilleure boucle, ')+best.points+L(' points',' points'));
   }
   const insight=!s.moves?L('Circle one gold star. Lift to score.','Entoure une étoile dorée. Relâche pour marquer.'):
    s.early>0&&s.early<.33?L('One catch was ','Une prise était ')+(s.early.toFixed(2).replace('.',L('.',',')))+L(' s early. Lift on mint to steal.',' s trop tôt. Relâche au vert pour voler.'):
    !s.flips?L('Lift as pink turns mint for a 20-point steal.','Relâche quand le rose vire au vert pour voler 20 points.'):
    s.extra?L('Your old loop caught ','Ton ancienne boucle a capté ')+s.extra+(s.extra===1?L(' extra star.',' étoile de plus.'):L(' extra stars.',' étoiles de plus.')):
    L('Your longest chain was ','Ta meilleure série compte ')+s.peak+(s.peak===1?L(' catch.',' prise.'):L(' catches.',' prises.'));
   const pathHint=L('Echo will fly your best loop. Catch one star on mint to take the rest.','Écho reprend ta meilleure boucle. Au vert, vole une étoile pour toutes les prendre.');
   const rivalHint=s.readAt?L('Your shadow spotted that opening. Try a feint, then switch direction.','Ton ombre a reconnu ton départ. Fais une feinte, puis change de cap.'):
    s.encore?.book?.length>1?L('Your shadow knows more than one route. Can you fool it?','Ton ombre connaît plusieurs trajets. Sauras-tu la déjouer?'):
    s.encore?.shadow&&!win?
    L('Your shadow knows the route. Try flying it backwards.','Ton ombre connaît le trajet. Essaie le sens inverse.'):
    L('Your shadow learned your route. Beat the violet trail to the stars.','Ton ombre a appris ton trajet. Prends les étoiles avant le tracé violet.');
   el('p',shadow?rivalHint:atRisk?pathHint:insight,'cue');
   const choices=row();
   btn(L('Rematch','Revanche'),()=>againNow(false),'alt',choices);
   btn(L('New sky','Autre ciel'),()=>againNow(true),'',choices);
   btn(L('Done','Terminer'),()=>{trial.choose('stop',clock());panel('done')},'',choices);
   btn(L('Power a city together','Alimenter une cité à deux'),()=>{trial.choose('sun',clock());join()},'solar',row());
   const opt=row();btn(share,()=>{trial.choose('share',clock());panel('share')},'',opt);btn(L('Best moment','Moment fort'),()=>{trial.choose('clip',clock());panel('media')},'',opt);
   if(s.encore?.shadow)el('small',L('Your shadow scored ','Ton ombre a marqué ')+(s.traceScore||0)+L(' of Echo’s ',' des ')+s.them+L(' points.',' points d’Écho.'),'under');
   else if(atRisk)el('small',insight,'under');
   trial.present(s,clock());
  }else if(page==='done'){
   head('GAME Ω v8.8.8 ∞',L('Round complete','Partie terminée'));
   el('p',L('Your sky is at rest. You can close this tab.','Ton ciel se repose. Tu peux fermer cet onglet.'));
   if(trial.enabled){
    const show=()=>{
     const data=trial.summary();
     const box=el('p',JSON.stringify(data),'receipt');box.tabIndex=0;
     el('small',L('Test notes stay in this tab. Nothing is sent.','Ces notes restent dans cet onglet. Aucun envoi.'));
    };
    if(!trial.summary().reason){
     el('p',L('Optional · What led to your first choice after the duel?','Facultatif · Pourquoi ton premier choix après le duel?'));
     for(const [key,en,f] of [['own','I chose for myself','Mon propre choix'],['asked','Someone asked me','On me l’a demandé'],['unsure','Other / skip','Autre / passer']]){
      btn(L(en,f),()=>{trial.answer(key);panel('done')},'',row())
     }
    }else show()
   }
   btn(L('Back to score','Retour au score'),()=>panel('result'),'',row())
  }else if(page==='star'){
   head('GAME Ω v8.8.8 ∞   ·   TYPE II',L('From one little loop.','Tout a commencé par une boucle.'));
   const skyart=el('canvas',null);skyart.id='clip';skyart.width=720;skyart.height=1120;skyart.style.maxHeight='26vh';
   Illustrator(skyart.getContext('2d'),D,wall,sky,L).paint({s,u,t:now,low:true,pick:-1});
   el('p',L('Your first Echo and its descendants built 4,096 collectors in ','Ton premier Écho et sa descendance ont construit 4 096 collecteurs en ')+u.gen+L(' circuits. Their city now runs on the full output of a star.',' circuits. Leur cité dispose de toute la puissance d’une étoile.'));
   btn(L('Carry the lesson to a new sun','Vers un nouveau soleil'),()=>join(u.world+1),'primary');
   const r=row();btn(L('See the lineage','Voir la lignée'),()=>panel('lineage'),'',r);btn(share,()=>panel('share'),'alt',r);
   const a=row();btn(L('Watch the star','Admirer l’étoile'),back,'',a);btn(again,()=>restart(),'',a)
  }else if(page==='share'){
   head('GAME Ω v8.8.8 ∞',names(s.genes));
   el('p',L('One link sends the rival you trained and the same sky. Your friend can train one to send back.','Ton lien transmet le rival que tu as formé et le même ciel. Ton ami peut entraîner son propre rival et te le renvoyer.'));
   const box=el('input',null);box.id='outlink';box.readOnly=true;box.value=shareURL();box.onclick=()=>box.select();label(box,L('Challenge link','Lien du défi'));
   const note=el('small','','');note.id='notice';note.setAttribute('role','status');
   const copy=async()=>{try{await navigator.clipboard.writeText(box.value);note.textContent=L('Copied. No message sent.','Lien copié. Aucun envoi.')}catch{box.focus();box.select();note.textContent=L('Select and copy the link above.','Sélectionne et copie le lien.')}};
   btn(L('Copy challenge link','Copier le lien du défi'),copy,'primary');
   if(navigator.share)btn(L('Share…','Partager…'),async()=>{try{await navigator.share({title:title(),text:L('I trained this rival with my finger. Can you beat it in 24 seconds?','J’ai entraîné ce rival du bout du doigt. Peux-tu le battre en 24 secondes?'),url:box.value})}catch(e){if(e.name!=='AbortError')await copy()}},'alt',row());
   const a=row();btn(L('Image','Image'),()=>panel('image'),'',a);btn(L('Clip','Extrait'),()=>panel('media'),'',a);
   btn(backLabel,closePanel,'',row())
  }else if(page==='media'||page==='image'){
   head(title(),page==='image'?L('Your card','Ta carte'):L('Your highlight','Ton moment fort'));
   const c=el('canvas',null);c.id='clip';c.width=720;c.height=1120;
   el('small','').id='notice';const dl=el('a','');dl.id='download';dl.hidden=true;
   const a=row();btn(backLabel,closePanel,'',a);btn(L('Link','Lien'),()=>panel('share'),'alt',a);
   clip(page==='image')
  }else if(page==='lineage'){
   head('Ω   ·   '+u.gen+L(' circuits',' circuits'),L('From the first orbit','Depuis la première orbite'));
   el('small',L('Sun ','Soleil ')+u.world+'   ·   '+u.built+' / '+u.capacity+L(' collectors',' collecteurs'));
   el('p',L('Earned ','Gains ')+u.earned+L('  ·  Invested ','  ·  Investis ')+u.spent+L('  ·  Reserve ','  ·  Réserve ')+u.stock);
   el('small',L('Fictional units. No monetary value. Each orbit harvests a fraction of the power already available. The forge limits what you can install. Research tests more ways home.','Unités fictives, sans valeur monétaire. Chaque orbite récolte une part de la puissance disponible. La forge limite le déploiement. La recherche explore plus de chemins de retour.'));
   const strip=el('canvas',null);strip.width=640;strip.height=150;strip.style.width='100%';
   const b=strip.getContext('2d'),g=[s.first,s.genes,u.origin,u.genome];
   g.forEach((z,i)=>{b.beginPath();D.outline(z,{x:80+160*i,y:75},50).forEach((v,k)=>k?b.lineTo(v.x,v.y):b.moveTo(v.x,v.y));b.closePath();b.strokeStyle=['#ffbf48','#ed5cad','#ffdf8b','#88ffed'][i];b.lineWidth=5;b.stroke()});
   el('small',L('First loop  →  duel  →  founder  →  latest child','Boucle  →  duel  →  origine  →  dernier né'));
   btn(L('Return to the sun','Retour au soleil'),closePanel,'primary');
   btn(L('Save full lineage · JSON','Exporter la lignée · JSON'),()=>{
    const data={edition:'GAME Ω v8.8.8',seed,earlierWorlds:u.past,challenge:rival,first:s.first,lessons:s.lessons,world:u.world,origin:u.origin,generations:u.rounds};
    saveBlob(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),'Lineage-Omega.json')
   },'',row());const dl=el('a',null);dl.id='download';dl.hidden=true;
   for(const z of u.rounds.slice().reverse()){
    el('h2','#'+z.id+'   ·   +'+z.built+L(' collectors',' collecteurs'));
    el('small',L('You ','Toi ')+z.own+'   ·   '+L('Echo ','Écho ')+z.other+'   ·   '+L('Route ','Route ')+z.trial+'/'+z.total+(z.parents?L('   ·   Relay ','   ·   Relais ')+z.parents.join(' + '):'')+'   ·   '+(z.research?L('Lab','Labo'):L('Forge','Forge')))
   }
  }else{
   head('GAME Ω v8.8.8 ∞',page==='pause'?L('Paused','Pause'):u?L('Two halves. One orbit.','Deux arcs. Une orbite.'):title());
   if(page==='help'){
    const grid=el('div',null,'legend');
    const rule=(symbol,en,fr)=>{el('b',symbol,'',grid);el('div',L(en,fr),'',grid)};
    if(u){
     rule('◜','Sweep through stars, then lift. Leave room for Echo to finish.','Relie les étoiles et relâche. Laisse Écho terminer.');
     rule('★','Start at a gold star to grow the forge. Start at a mint star to test more routes.','Pars d’une étoile dorée pour agrandir la forge ou verte pour tester plus de routes.');
     rule('×','Avoid red and the sun. When blocked, move the start of your arc.','Évite les croix et le soleil. Si le retour est bloqué, déplace le début de ton arc.');
     rule('Ω','Activate every collector. The power model is fictional.','Active tous les collecteurs. Le modèle énergétique est fictif.')
    }else{
     rule('⟲','Draw around stars and lift. Your loop shapes the rival.','Entoure les étoiles et relâche. Ta boucle façonne ton rival.');
     rule('★','Gold earns 10. Mint earns 30. Chain loops. Keep red crosses out.','Or, 10 points. Vert, 30. Enchaîne les boucles. Évite les croix rouges.');
     if(s?.best)rule('±','The gap compares your score with your best run at the same instant.','L’écart compare ta marque à celle de ta meilleure partie au même instant.');
     rule('◎','When pink turns mint, capture one of its targets to steal 20 extra points. The last six seconds count double.','Quand le rose vire au vert, vole une cible pour 20 points de plus. Les six dernières secondes comptent double.');
     if(echoMode)rule('↺','On a rematch, Echo flies your best loops. When a gold outline turns mint, catch one target to take the other stars still inside. A red cross blocks the bonus.','Lors d’une revanche, Écho reprend tes meilleures boucles. Quand le tracé doré vire au vert, attrape une cible pour prendre les autres encore dedans. Une croix bloque ce bonus.');
     if(echoMode)rule('»','Score more than twice Echo’s total with at least nine catches to face your violet shadow. It plays your next move early, resting every third beat. It can recognize a familiar start. Change course when it does. New sky clears the routes.','Marque plus du double des points d’Écho en au moins neuf prises pour défier ton ombre violette. Elle anticipe ton prochain coup et saute un temps sur trois. Si elle reconnaît ton départ, change de cap. Autre ciel efface les trajets.');
     rule('☀','After the duel, build a civilization with the rival you trained.','Après le duel, bâtis une civilisation avec le rival que tu as formé.')
    }
    el('small',L('Keyboard · Arrows select. Space draws. P pauses.','Clavier · Flèches pour choisir. Espace pour tracer. P pour la pause.'))
   }
   btn(u?.done?L('Star complete','Étoile achevée'):L('Play','Jouer'),()=>{if(u?.done)panel('star');else if(!u&&s?.over)panel('result');else back()},'primary');
   if(u)btn(L('Ω  Lineage & economy','Ω  Lignée et économie'),()=>panel('lineage'),'alt',row());
   if((s&&!s.over)||u)btn(L('Duel again','Rejouer le duel'),()=>restart(),'',row());
   if(page==='help'){
    link(row(),L('Original duel · 8.8.8','Duel original · 8.8.8'),home+'echo-888/?lang='+L('en','fr'));
    const filmLink=location.href.split('#')[0].split('?')[0]+'?film=1&lang='+L('en','fr');
    link(row(),L('Watch 36 seconds of play','Regarder 36 secondes de jeu'),filmLink);
    el('h2',L('Earlier editions','Éditions précédentes'));
    for(const pair of [[['first-star','First Star Ω'],['living','Living Game']],[['stellar','Stellar Ascension'],['nova','NOVA']]]){
     const a=row();for(const [key,name] of pair)link(a,name,home+key+'/?lang='+L('en','fr'))
    }
    const a=row();link(a,L('Source','Code'),'https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/tree/main/games/game-omega');link(a,'SOVEREIGN Ω','https://github.com/MontrealAI/CRYPTOGENESIS')
   }
  }
  if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
  if(page==='result'||page==='done'){$('heading').tabIndex=-1;$('heading').focus({preventScroll:true})}
 }
 $('pause').onclick=()=>panel(u?'lineage':s?.over?'result':'pause');
 $('help').onclick=()=>panel('help');
 sheet.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
 function suspend(){trial.interrupt();cancel();if(!menu&&s&&(u?!u.done:!s.over))panel('pause');else if(document.hidden)song.pause()}
 window.addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else music()});
 buttons();paint();requestAnimationFrame(anim)
})();
