(()=>{
 const $=id=>document.getElementById(id),C=$('sky'),ctx=C.getContext('2d'),panel=$('panel'),qs=new URLSearchParams(location.search);
 const fr=(qs.get('lang')||navigator.language||'en').toLowerCase().startsWith('fr'),lang=fr?'fr':'en',L=(a,b)=>fr?b:a;
 document.documentElement.lang=lang;
 document.title='GAME Ω VII · '+L('The Singularity','La Singularité');
 const root='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/';
 const to=(lng=lang)=>root+'singularity/index.html?lang='+lng;
 const D=Orbits(),G=Singularity(D),make=(x,y)=>Object.assign(document.createElement('canvas'),{width:x,height:y});
 const night=new Image();night.src='data:image/webp;base64,__NIGHT__';
 const lens=Aperture(D,G);let exact=false;
 const P=Light(ctx,D,G,night,make,L);
 if(document.body)document.body.style.setProperty('--cosmos','url('+night.src+')');
 const now=()=>performance.now(),secret='omega.singularity.v1.completed',rand=()=>Math.floor(Math.random()*4294967296);
 const trial=qs.get('trial')==='1'?{version:1,choices:[],rounds:[],input:[],start:now()}:null;
 let low=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||qs.get('lite')==='1';
 let seed=qs.has('sky')&&/^\d{1,10}$/.test(qs.get('sky'))?Number(qs.get('sky'))>>>0:rand();
 let s,w,guide,aim,flight,pointer=null,replay=null,done=false,friend=null,last=null,damaged=false,saved=null,original=null;
 let t=0,frameTime=0,paintTime=-100,opened=now(),ended=0,hits=0,motionSlow=false;
 const note=msg=>{$('live').textContent=msg};
 let toastID;
 function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastID);toastID=setTimeout(()=>$('toast').hidden=true,2000)}
 function read(x){try{return typeof x==='string'&&x.length<2000?G.unpack(JSON.parse(x)):null}catch{return null}}
 try{
  const h=location.hash;
  if(h){
   if(!/^#s1\.[a-zA-Z0-9_-]{28,1400}$/.test(h))throw Error();
   original=read(atob(h.slice(4).replace(/-/g,'+').replace(/_/g,'/')));
   if(!original)throw Error();
   friend=G.replay(original);
  }
 }catch{toast(L('Invalid challenge. Fresh sky.','Défi invalide. Nouveau ciel.'))}
 try{saved=localStorage.getItem(secret);const c=read(saved);damaged=saved!==null&&!c;if(c)last=G.replay(c)}catch{damaged=true}
 function remember(){
  last=s;
  if(damaged)return;
  try{
   const next=JSON.stringify(G.pack(s));
   if(localStorage.getItem(secret)===saved&&read(next)){localStorage.setItem(secret,next);saved=next}
  }catch{damaged=true}
 }
 function challenge(q){return to()+'#s1.'+btoa(JSON.stringify(G.pack(q))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'')}
 function download(url,name){
  const link=document.createElement('a');link.href=url;link.download=name;link.click()
 }
 function json(data,name){
  const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));
  download(u,name);setTimeout(()=>URL.revokeObjectURL(u),2000)
 }
 function history(q){
  const x=G.saga(q.seed,q.initial),waves=[];
  for(const m of q.rounds){
   const field=G.start(x),a=field.team,z=G.resolve(x,field,m.aim);
   waves.push({aim:z.aim,winner:z.leader,parentsBest:z.previous,discovery:z.better,route:z.g,transfer:field.hint,
    next:a.survivors.map(b=>b.id),weights:a.weights,offspring:z.offspring,score:z.score,
    pilots:a.agents.map((b,i)=>[i,b.op,b.p1,b.p2,...b.g,b.flyer.raw,b.val,b.flyer.bin])});
   G.settle(x,field,z)
  }
  return {schema:'s1',challenge:challenge(q),pack:G.pack(q),legend:['id','operator (-1 archive in slot order, -2 previous human)','first local parent','second local parent','star','dx','dy','solo','fitness','cell'],operators:G.ops,waves}
 }
 let music=null,audio=null,on=false;
 function speaker(){
  $('sound').setAttribute('aria-label',L('Sound','Son'));$('sound').setAttribute('aria-pressed',String(on));
  $('sound').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9Z"/><path d="'+(on?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6M22 9l-6 6')+'"/></svg>'
 }
 function blip(f,d,a=.07,to=f*1.4,shape='sine',lag=0){
  if(!on||!audio||audio.state!=='running')return;
  try{
   const start=audio.currentTime+lag,o=audio.createOscillator(),g=audio.createGain();
   o.type=shape;o.frequency.setValueAtTime(f,start);o.frequency.exponentialRampToValueAtTime(to,start+d);
   g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(a,start+.009);g.gain.exponentialRampToValueAtTime(.0001,start+d);
   o.connect(g);g.connect(audio.destination);o.start(start);o.stop(start+d+.012)
  }catch{}
 }
 $('sound').onclick=()=>{
  try{
   if(!music){music=new Audio('data:audio/mpeg;base64,__PULSE__');music.loop=true;music.volume=.38}
   if(!audio&&(window.AudioContext||window.webkitAudioContext))audio=new (window.AudioContext||window.webkitAudioContext)();
   on=!on;
   if(on){audio?.resume()?.catch(()=>{});music.play()?.catch(()=>{});blip(322,.23)}
   else music.pause()
  }catch{on=false;toast(L('Audio unavailable','Son indisponible'))}
  speaker()
 };
 speaker();
 function track(evt,data={}){
  if(!trial||replay||trial.input.length>=600)return;
  trial.input.push({evt,ms:Math.round(now()-trial.start),turn:s.rounds.length+1,...data})
 }
 function explain(){
  const e=aim||guide;
  let h=L('Flight ','Vol ')+(1+s.rounds.length)+'/7. '+s.you+' – '+s.them+'. ';
  if(e)h+=L('Aim ','Cible ')+e.aim.x+', '+e.aim.y+'. '+L('You ','Toi ')+e.score.you+' Nyx '+e.score.them+(e.score.link?L(' Link',' Lien'):'')+(e.score.cut?L(' Swap',' Échange'):'');
  note(h)
 }
 function next(){
  w=G.start(s);guide=G.suggest(s,w);aim=null;flight=null;pointer=null;hits=0;
  if(replay){const q=replay.moves[s.rounds.length];fire(q)}
  else explain()
 }
 function begin(x,b,record=null){
  if(panel.open)panel.close();
  done=false;replay=record;s=G.saga(x,b);opened=now();$('finish').hidden=true;
  if(!record)track('start',{seed:s.seed});
  next();paintTime=-Infinity
 }
 function fire(p){
  if(done||flight)return;
  const move=G.resolve(s,w,p);
  track('launch',{x:p.x,y:p.y,msFromStart:Math.round(now()-opened),copied:!!guide&&!!s.rounds.length&&Math.hypot(guide.aim.x-p.x,guide.aim.y-p.y)<18});
  flight={move,age:0,cut:false,link:false,discovery:false};
  aim=null;pointer=null;blip(180,.37,.15,870,'triangle');blip(97,.3,.12,40);
 }
 function tick(dt){
  const f=flight;f.age+=dt;
  const m=f.move,k=m.score,dist=(f.age-.06)*925;
  while(hits<k.events.length&&dist>=k.events[hits].t){
   const e=k.events[hits++];blip(e.mine?480+hits*48:240,.18,e.mine?.078:.038,e.mine?880+hits*57:160,'triangle')
  }
  if(!f.cut&&k.cut&&dist>=k.cut.at){f.cut=true;blip(1200,.21,.1,190);blip(246,.25,.09,1750,'sine',.07)}
  if(!f.link&&k.link&&dist>940){f.link=true;[420,630,840].forEach((n,i)=>blip(n,.4,.07,n*1.018,'sine',i*.067))}
  if(!f.discovery&&m.better&&dist>930){f.discovery=true;blip(170,.35,.068,512,'triangle');blip(1024,.4,.05,488,'sine',.11)}
  if(dist>=Math.max(m.enemy.path[m.enemy.end].d,m.shot.path[m.shot.end].d,m.better||k.link?1100:0)+335){
   G.settle(s,w,m);
   if(s.rounds.length===7)finish();
   else next()
  }
 }
 function finish(){
  flight=null;done=true;ended=now();
  if(!replay){
   remember();
   if(trial)trial.rounds.push({pack:G.pack(s),you:s.you,nyx:s.them,links:s.links,ms:Math.round(ended-opened)})
  }
  $('finish').hidden=false;$('again').textContent=replay?L('Play this sky','Jouer ce ciel'):L('Rematch the evolved swarm','Rejouer contre l’essaim évolué');
  note(L('Final score ','Résultat ')+s.you+' – '+s.them);
  if(s.you>=s.them||G.capacity(s)===48)[250,500,750,1000].forEach((x,i)=>blip(x,.55,.08,x*1.01,'triangle',i*.08));
  else blip(510,.35,.075,206);
 }
 function render(){
  if(done)P.finale(s,t,low,friend);
  else P.paint({s,w,guide,flight,aim,t,low,friend,replay,energy:true})
 }
 function update(ms){
  const dt=Math.min(.12,Math.max(0,(ms-frameTime)/1000));frameTime=ms;
  if(!document.hidden&&!panel.open){
   t+=dt;if(flight)tick(dt);
   if(ms-paintTime>=(flight||aim?(motionSlow?30:12):low?135:29)){
    paintTime=ms;let pre=now();render();motionSlow=now()-pre>27
   }
  }
  requestAnimationFrame(update)
 }
 function preview(p,free=true){
  let m=lens(s,w,p,free||exact,guide);
  if(aim&&aim.score.you!==m.score.you)blip(290+28*m.score.you,.054,.015);
  aim=m;paintTime=-Infinity
 }
 function pos(e){
  const r=C.getBoundingClientRect();return D.finger((e.clientX-r.left)*720/r.width,(e.clientY-r.top)*1216/r.height)
 }
 function cancel(){pointer=null;aim=null}
 C.onpointerdown=e=>{
  if(done||replay||flight||e.button!==0||pointer!==null||panel.open)return;
  e.preventDefault();pointer=e.pointerId;try{C.setPointerCapture(pointer)}catch{}
  const p=pos(e);track('press',{x:p.x,y:p.y,device:e.pointerType});preview(p,e.shiftKey===true);blip(245,.11,.07,405)
 };
 C.onpointermove=e=>{if(pointer===e.pointerId)preview(pos(e),e.shiftKey===true)};
 C.onpointerup=e=>{if(pointer===e.pointerId)fire(aim?.aim||pos(e))};
 C.onlostpointercapture=C.onpointercancel=e=>{if(pointer===e.pointerId)cancel()};
 C.oncontextmenu=e=>e.preventDefault();
 window.addEventListener('blur',cancel);
 document.addEventListener('visibilitychange',()=>{
  frameTime=now();cancel();
  if(document.hidden)music?.pause();else if(on)music?.play()?.catch(()=>{})
 });
 let which=-1;
 document.addEventListener('keydown',e=>{
  if(panel.open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'){cancel();return}
  if(['h','p','?'].includes(e.key.toLowerCase())){if(!e.repeat)help();return}
  if(done||flight||replay||pointer!==null||e.target.tagName==='BUTTON'&&['Enter',' '].includes(e.key))return;
  const a=aim?.aim||guide?.aim||D.finger(360,490),u=e.shiftKey?3:20;
  const dirs={ArrowLeft:[-u,0],ArrowRight:[u,0],ArrowUp:[0,-u],ArrowDown:[0,u]};
  if(!Object.hasOwn(dirs,e.key)&&![' ','Enter','z','Z','x','X'].includes(e.key))return;
  e.preventDefault();C.focus({preventScroll:true});
  if(dirs[e.key]){const [x,y]=dirs[e.key];preview(D.finger(a.x+x,a.y+y))}
  else if(e.key.toLowerCase()==='z'){which=(which+1)%16;let z=w.v.stars[which];preview(D.finger(z.x,z.y))}
  else if(e.key.toLowerCase()==='x'&&w.hint)preview(w.hint);
  else if((e.key==='Enter'||e.key===' ')&&!e.repeat)fire(a);
  if(!flight)explain()
 });
 function modal(title,content,buttons){
  cancel();panel.innerHTML='<h1 id="cap">'+title+'</h1>'+content;
  panel.setAttribute('aria-labelledby','cap');
  for(const [label,fn,g] of buttons.filter(Boolean)){
   const btn=document.createElement('button');btn.textContent=label;btn.className=g?'gold':'';
   btn.style.cssText='display:block;width:100%;margin:8px 0';btn.onclick=fn;panel.appendChild(btn)
  }
  const close=document.createElement('button');close.className='subtle';close.textContent=done?L('Back','Retour'):L('Resume','Reprendre');
  close.onclick=()=>panel.close();panel.appendChild(close);
  if(!panel.open)panel.showModal();panel.scrollTop=0;close.focus({preventScroll:true})
 }
 const keys=L('Arrows aim. Shift for precision. Z cycles stars. X tries Nyx’s previous move. Space launches. H pauses. Esc cancels.',
 'Flèches pour viser. Maj pour affiner. Z parcourt les étoiles. X essaie le dernier coup de Nyx. Espace lance le vol. H fait une pause. Échap annule.');
 $('keys').textContent=keys;
 C.setAttribute('aria-label',L('Seven flights. Drag to aim, lift to fly. Highest score wins.','Sept vols. Glisse pour viser, relâche pour voler. Le meilleur score gagne.'));
 function help(){
  track('help');
  const html=L(
   '<p><b>Beat Nyx in seven flights.</b> Touch a star to pull your gold trail through it. Slide until the stars you want have white rings. The ring snaps to a nearby line. Lift to fly the preview. First there takes 2, the orange star pays 6. Close ties split the points.</p><p><i>Steal the pink line.</i> Split wide, then cross just ahead of Nyx in the middle. Look for ⇄. From there you trade paths, including their remaining fuel.</p><p><i>Or work together.</i> Take one ◆ each for extra range. Catch 48 stars together with at least one relay to power the sun. You can light it even if you lose.</p><p>Nyx picks a path before you touch the sky. Your move teaches the next 224 pilots. A gold ring after a discovery shows their move on the new sky.</p>',
   '<p><b>Bats Nyx en sept vols.</b> Touche une étoile pour y attirer ta trajectoire dorée. Glisse pour encercler les étoiles en blanc. Le cercle se fixe sur un tracé proche. Relâche pour le suivre. La première prise vaut 2 points, l’étoile orange en vaut 6. En cas de quasi-égalité, les points sont partagés.</p><p><i>Vole le tracé rose.</i> Écarte-toi, puis croise Nyx avec une petite avance au milieu du ciel. Dès que ⇄ apparaît, vous échangez vos trajectoires et le carburant restant.</p><p><i>Ou faites équipe.</i> Un ◆ chacun prolonge vos vols. Ensemble, captez 48 étoiles avec au moins un relais pour allumer le soleil. Même si tu perds, tu peux l’allumer.</p><p>Nyx choisit sa route avant ton geste. Ton coup inspire les 224 pilotes suivants. Après une découverte, le cercle doré transpose leur coup dans le nouveau ciel.</p>')+
   '<small>'+keys+'</small><p><small>'+L('Fictional points. The last complete race stays on this device if available.','Points fictifs. La dernière course reste sur cet appareil si possible.')+'</small></p>';
  modal(document.title,html,[
   [exact?L('Enable aim assist','Activer l’aide à la visée'):L('Use exact aim','Visée précise'),()=>{exact=!exact;panel.close()}],
   [low?L('Full motion','Animations complètes'):L('Reduce motion','Réduire les animations'),()=>{low=!low;panel.close()}],
   [fr?'English':'Français',()=>{const url=new URL(location.href);url.searchParams.set('lang',fr?'en':'fr');url.searchParams.set('sky',s.seed);if(!s.rounds.length&&!flight||window.confirm(L('Restart this sky in French?','Rejouer ce ciel en anglais ?')))location.href=url.href}],
   (friend||last||replay)&&[L('Challenges & replays','Défis et reprises'),challenges],
   trial&&[L('Save local test data','Exporter les données du test'),exportTrial],
   [L('Arcade','Arcade'),leave]
  ])
 }
 function choose(label,fn){
  if(trial&&!replay&&done)trial.choices.push({choice:label,ms:Math.round(now()-ended),after:trial.rounds.length});
  fn()
 }
 function watch(q){const c=G.unpack(G.pack(q));begin(c.seed,c.initial,c)}
 function leave(){choose('leave',()=>location.href=root+'arcade/'+(fr?'fr':'index')+'.html')}
 function challenges(){
  modal(L('Flight deck','Hangar'),'<p>'+L('Watch the exact inputs, race the same starting swarm or inherit both finalists. A new flight replaces this one.','Revois les gestes exacts, affronte le même essaim ou combine les deux finalistes. Un nouveau vol remplace celui-ci.')+'</p>',[
   friend&&[L('Race the original challenge','Défi original'),()=>begin(friend.seed,friend.initial),true],
   friend&&[L('Watch friend','Revoir la course de ton ami'),()=>watch(friend)],
   friend&&[L('Face their graduates','Défier leurs descendants'),()=>begin(friend.seed,{...friend.brain,gen:0})],
   friend&&last&&[L('Merge our swarms','Fusionner nos essaims'),()=>begin(friend.seed,G.mix(last.brain,friend.brain))],
   last&&[L('My last race','Ma dernière course'),()=>watch(last)],
   replay&&[L('Take the controls','Prendre les commandes'),()=>begin(s.seed,s.initial)]
  ])
 }
 function exportTrial(){json({...trial,elapsed:Math.round(now()-trial.start)},'Omega-VII-'+lang+'-trial.json')}
 function card(){
  const c=make(900,1520),b=c.getContext('2d'),z=Light(b,D,G,night,make,L);b.scale(1.25,1.25);
  const best=s.rounds.slice().sort((a,b)=>((b.score.cut?20:0)+b.score.you)-((a.score.cut?20:0)+a.score.you))[0];
  const x=G.saga(s.seed,s.initial);
  for(let i=0;i<best.stage;i++){const v=G.start(x);G.settle(x,v,s.rounds[i])}
  const u=G.start(x);z.paint({s:x,w:u,flight:{move:best,age:best.score.cut?best.score.cut.at/925+.21:.57},t:1.18});
  z.rect(0,0,720,168,0,'#100621');z.rect(0,991,720,240,0,'#100621');
  z.text('GAME Ω   /   VII',360,43,29,'#ffe686');
  z.text(L('THE SINGULARITY','LA SINGULARITÉ'),360,108,59);
  z.text(L('ME  ','MOI  ')+s.you+'     –     '+s.them+'  NYX',360,1054,58,'#fff9de');
  z.text(L('FLIGHT ','VOL ')+(best.stage+1)+'/7     ·     '+L('SKY ','CIEL ')+s.seed,360,1129,28,'#8cffee');
  z.text('α × Ω = ∞',360,1180,25,'#ffd957');
  try{download(c.toDataURL('image/png'),'GAME-Omega-VII-'+s.seed+'.png')}catch{toast(L('Image unavailable','Image indisponible'))}
 }
 function share(){
  const url=challenge(s);
  modal(L('Race my swarm','Défie mon essaim'),'<p>'+L('Same seed, starting pilots and seven original gestures. Play your own way or watch the race from the help menu. The link includes moves and learned policies.','Même ciel, mêmes pilotes et sept gestes d’origine. Joue à ta façon ou revois la course depuis l’aide. Le lien inclut les gestes et les stratégies apprises.')+'</p><input aria-label="URL" id="url" readonly>',[
   [L('Copy challenge link','Copier le lien du défi'),async e=>{try{await navigator.clipboard.writeText(url);e.target.textContent=L('Copied!','Copié !')}catch{$('url').focus();$('url').select()}},true],
   navigator.share&&[L('Share…','Partager…'),async()=>{try{await navigator.share({title:document.title,url})}catch{}}],
   [L('Save flight card','Carte du vol en PNG'),card]
  ]);$('url').value=url
 }
 function detail(){
  let i=0;
  const rows=s.rounds.map(m=>{
   const icon=(m.score.cut?' ⇄':'')+(m.score.link?' ◆':'')+(m.better?' ✦':'');
   return '<tr><td>'+(++i)+icon+'</td><td>#'+(m.leader+1)+'</td><td>'+m.score.you+' – '+m.score.them+'</td><td>'+(i===1&&!s.initial.pool.length?'—':m.previous)+' → '+m.enemy.raw+'</td></tr>'
  }).join('');
  const tc=friend?'<p>'+L('Friend’s race','Course de ton ami')+'   '+friend.you+' – '+friend.them+'</p>':'';
  modal(L('Seven generations','Sept générations'),'<p>'+L('✦ A new line beat your solo route and every inherited line on that sky. ⇄ Switch. ◆ Relay.','✦ Un tracé inédit a battu ton trajet en solo et toutes les routes héritées dans ce ciel. ⇄ Échange. ◆ Relais.')+'</p><table style="width:100%;text-align:left"><tr><th>№</th><th>Nyx</th><th>'+L('Race','Duel')+'</th><th>'+L('Solo¹','Solo¹')+'</th></tr>'+rows+'</table><p><small>'+L('¹ Best inherited yield → chosen yield before contested stars. 224 trials per sky.','¹ Meilleur total hérité → total choisi avant les prises disputées. 224 essais par ciel.')+'</small></p>'+tc,[
   [L('Save all 1,568 pilots','Exporter les 1 568 pilotes'),()=>json(history(s),'Omega-VII-'+s.seed+'.json')],
   [L('Challenges & replays','Défis et reprises'),challenges],
   trial&&[L('Save local test data','Exporter le test local'),exportTrial]
  ])
 }
 const label=(id,v,fn)=>{$(id).textContent=v;$(id).onclick=fn};
 $('help').setAttribute('aria-label',L('Help and pause','Aide et pause'));$('help').onclick=help;
 $('again').onclick=()=>choose('rematch',()=>begin(s.seed,replay?s.initial:{...s.brain,gen:0}));
 label('another',L('New sky','Autre ciel'),()=>choose('new',()=>{friend=null;begin(rand())}));
 label('watch',L('Watch race','Revoir le duel'),()=>watch(s));
 label('share',L('Challenge','Défier'),share);
 label('insight',L('Ω  Lineage','Ω  Lignée'),detail);
 label('leave',L('Arcade','Arcade'),leave);label('more',L('Options','Options'),help);
 begin(friend?.seed??seed,friend?.initial);
 if(trial)toast(L('Local playtest · no uploads','Test local · aucun envoi'));
 render();requestAnimationFrame(update)
})();
