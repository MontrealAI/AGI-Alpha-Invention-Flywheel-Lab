let retro=param.has('art')?param.get('art')!=='hd':saved?.retro??true;
const icon=(id)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+({
sound:'M11 4 6 9H3v6h3l5 5z M15 9q3 3 0 6 M18 5q7 7 0 14',mute:'M11 4 6 9H3v6h3l5 5z M16 9l6 6m0-6-6 6',
guide:'M9 8a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17h.01 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
pause:'M6 5h3v14H6zM15 5h3v14h-3z',dash:'M14 2 4 14h7l-1 8 10-12h-7z',
book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1V20',
close:'M5 5l14 14M19 5 5 19',art:'M3 5h18v14H3z M7 15l4-5 4 5 2-3 4 5M7 9h.01',
mind:'M7 13a7 7 0 1 1 10 0l-2 4H9z M9 21h6M12 16v-6m-3 0 3 2 3-2',
energy:'M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2m0-16-2 2M6 18l-2 2',
compute:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
tools:'M8 3h8m-6 0v7L4 20h16l-6-10V3M8 14h8',
relay:'M12 7l8 10H4zM12 2a2 2 0 1 1 0 4 2 2 0 1 1 0-4 M4 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M20 16a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
shield:'M12 2 3 6q1 12 9 16 8-4 9-16zM8 12l3 3 5-6'
})[id]+'"/></svg>';
function control(id,html,label){
  const b=$(id);b.innerHTML=html;b.title=label;b.setAttribute('aria-label',label)
}
const msg=(id,s)=>$(id).textContent=s;
const training=typeof practice!=='undefined'&&practice;
const trainingName=()=>t('Practice','Entraînement');
const sprintMenu=typeof sprint!=='undefined'&&sprint;
const menuCourse=51237;
const raceTitle=()=>t('Crown Sprint','Sprint royal');
const raceComplete=()=>sprintMenu&&e.log.length===4;
function hud(){
  document.documentElement.lang=fr?'fr-CA':'en';
  document.documentElement.classList.toggle('retro',retro);document.documentElement.classList.toggle('low',low);
  const title=t('Infinite Evolution Arcade','Évolution infinie Arcade');
  document.documentElement.classList.toggle('arcade',arcade);
  msg('fiction',t('GAME ONLY · Fictional US$ and SOV · No cash value','JEU · $ US et SOV fictifs · Aucune valeur monétaire'));
  document.title=title+(sprintMenu?' · '+raceTitle():training?' · '+trainingName():t(' · The Living Game',' · Le jeu vivant'));document.querySelector('h1').textContent=title;
  msg('skip',t('Play','Jouer'));canvas.ariaLabel=t('Fly Luma','Pilote Luma');
  msg('edition',sprintMenu?'♛ '+raceTitle():training?'✦ '+trainingName():daily?'★ '+daily:arcade?t('THE LIVING GAME','LE JEU VIVANT'):t('INTELLIGENCE FIELD Ω','CHAMP D’INTELLIGENCE Ω'));
  msg('daymark',daily?'★ '+daily:'');
  control('sound',icon(quiet?'mute':'sound'),quiet?t('Enable sounds','Activer les sons'):t('Mute','Couper le son'));
  control('lang',t('FR','EN'),t('Français','English'));control('guide',icon('guide'),t('How to play','Comment jouer'));
  control('pause',icon('pause'),training?t('Pause · Return to campaign','Pause · Retour à la partie'):t('Pause and settings','Pause et réglages'));
  control('art',retro?t('HD','HD'):'8BIT',retro?t('Painted world','Monde illustré'):t('Pixel world','Monde en pixels'));
  control('dash',icon('dash')+t('Dash','Élan'),t('Dash through storms · Space','Traverse les tempêtes · Espace'));
  const left=fieldSlots()-garden.spent;
  $('split').hidden=phase!==0||left<=0;
  control('split',casting?t('Cancel','Annuler'):t('Split ','Diviser ')+left,t('Split field · F, then choose a seed','Diviser le champ · F, puis choisir une graine'));
  $('split').setAttribute('aria-pressed',String(casting));
  msg('points',training?trainingName():t('Net · game US$','Net · $ fictifs'));msg('score',money(e.score));msg('wallet',t('Cash','Liquidités'));
  msg('cash',money(e.cash));msg('equip',t('Capital','Capital'));msg('capital',money(e.capital));
  msg('market',t('Frontier','Frontière')+' · '+(fr?(stats.scenario==='AGI'?'IAG':'SIA'):stats.scenario));
  msg('share',stats.share>0&&stats.share<.001?(fr?'< 0,001 %':'< 0.001%'):Econ.percent(stats.share,fr));$('book').title=t('Open your flight log','Ouvrir le carnet de vol');$('openbook').innerHTML=icon('book');
  msg('gen',t('Gen ','Gén. ')+String(model.round).padStart(2,'0')+'   ✦   '+(training?trainingName():e.orbit?.active?t('Type II · Star keeper','Type II · Gardien des étoiles'):model.world)+(e.orbit?' · ☀ '+e.orbit.sectors+'/12':''));
  $('goal').innerHTML=[
    (casting?t('Choose a seed','Choisis une graine'):model.round===1?t('Light up the seeds','Illumine les graines'):t('Choose three gardens','Choisis trois jardins'))+' <em>'+done.length+'/'+harvest+'</em>',
    t('Wake the lab','Réveille le labo'),
    blocked?t('Find a witness','Trouve un témoin'):t('Verify at the crystal','Fais vérifier ton invention'),
    t('Deliver at the Ω gate','Livre au portail Ω'),
    t('Recover the receipt','Retrouve le reçu'),t('Delivered!','Livraison réussie !')
  ][phase];
  const hint=phase===0&&model.round>1;
  msg('clue',phase===4?t('Already paid · recover only','Paiement confirmé · consulte les archives'):
    phase===5?model.name:hint?model.event+' · '+(bonus?bonusName(bonus)+' ✓':model.hint):model.name+'  ·  '+model.buyer);
  if(hint)$('clue').innerHTML=(model.signal||model.event)+' · <span style="color:'+fieldColors[model.fieldHint]+'">★ '+fieldName(model.fieldHint)+'</span>'+(bonus?' · '+bonusName(bonus)+' ✓':'');
  const touch=media('(pointer: coarse)')||narrow;
  $('controls').innerHTML=casting?t('Tap a seed to grow it remotely · Enter for nearest','Touche une graine · Entrée pour la plus proche'):
    phase===4?t('Follow the path to the archive','Suis le chemin vers les archives'):
    model.round===1&&phase===0?(touch?t('Tap a seed or drag Luma','Touche une graine ou fais glisser Luma'):
    t('Click a seed or fly with <kbd>← ↑ ↓ →</kbd> · <kbd>WASD</kbd> · <kbd>Enter</kbd>','Clique sur une graine ou utilise <kbd>← ↑ ↓ →</kbd> · <kbd>WASD</kbd> · <kbd>Entrée</kbd>')):
    phase===1&&model.round>1&&!bonus?t('Safe inside your triangle · ','Dans le triangle, tu es à l’abri · ')+model.hint:
    phase===1?t('Fly into the lab’s light','Vole vers la lumière du labo'):
    phase!==0?t('Follow the light · Dash through storms','Suis la lumière · Élan pour dissiper les tempêtes'):
    e.orbit?.sectors>=8?t('Keep the collectors running · ','Entretien des capteurs · ')+fieldName(e.orbit.need==='power'?1:2):
    model.round>1&&model.round<=3?t('Match ★ for an edge · Dash clears red storms','Vise les ★ · Élan dissipe les tempêtes rouges'):
    fieldSlots()>garden.spent?t('Split to grow two gardens at once','Divise ton champ pour cultiver deux jardins à la fois'):
    t('Three quick blooms give a shield','Trois éclosions rapides donnent un bouclier');
  if(arcade)arcadeHud()
}
const act=(id,label,cl='')=>'<button data-act="'+id+'" class="'+cl+'">'+label+'</button>';
const closeBtn=()=>'<button class="close" data-act="close" aria-label="'+t('Close','Fermer')+'">'+icon('close')+'</button>';
const recipeLine=mix=>mix.map((v,k)=>'<span style="color:'+fieldColors[k]+'">'+fieldName(k)+' × '+v+'</span>').join('   ');
const label=(s)=>'<div class="eyebrow">'+s+'</div>';
function challenge(){
  if(sprintMenu)return '';
  const exact=n=>new Intl.NumberFormat(fr?'fr-CA':'en-US',{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).format(BigInt(n));
  const finish=eight!=='0',record=finish&&eight===skyBest;
  if(!finish&&e.log.length>=8)return '';
  return '<div class="small" id="eight">'+label(t('Eight flights','Huit vols')+' · '+(finish?exact(eight):e.log.length+'/8'))+
    (record?t('★ Best for this sky','★ Record pour ce ciel'):skyBest!=='0'?t('Beat ','À battre · ')+exact(skyBest):
      t('How much net value can you earn in eight deliveries?','Quel bénéfice peux-tu réaliser en huit livraisons ?'))+
    (!daily&&!training&&eightBest!=='0'?' · '+t('Campaign best ','Record de la partie · ')+exact(eightBest):'')+
    (finish?'<br>'+(training?t('Pause → Replay first flight','Pause → Rejouer le premier vol'):t('Try a new route via Pause → Start over → Replay this sky.','Essaie un autre trajet dans Pause → Recommencer → Rejouer ce ciel.')):'')+'</div>'
}
function purchases(){
  const r=Econ.receipt(e,fr),options=Econ.options(e,fr);
  const payout=n=>BigInt(n)<1000000n?new Intl.NumberFormat(fr?'fr-CA':'en-US',{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).format(BigInt(n)):'≈ '+money(n);
  const head=(r.round%5===0?t('Original receipt restored','Reçu d’origine retrouvé'):t('Verified delivery','Livraison vérifiée'))+' · '+r.buyer;
  const left=t('capacity','capacité');
  return label(head)+'<h2 id="heading">+'+payout(r.net)+'</h2><div class="prize">'+r.name+' &nbsp;·&nbsp; '+Econ.sov(r.sov,fr)+'</div>'+
   '<p class="small">'+t('Sales ','Ventes ')+payout(r.revenue)+' − '+t('costs ','coûts ')+payout(r.cost)+'  ·  '+(hits?t('Storm hits ','Chocs ')+hits:t('Clean flights × ','Vols parfaits × ')+chain)+(parries?' · '+t('Storms cleared ','Tempêtes dissipées ')+parries:'')+'</p>'+
   (r.field?'<div class="mix">'+recipeLine(r.field)+'</div>':'')+
   (r.round===8?challenge():'')+
   '<h3>'+t('Reinvest to evolve','Réinvestis pour évoluer')+'</h3>'+label(t('Next up · ','À venir · ')+options[0].event)+
   '<div class="options">'+options.map((o,i)=>'<button data-buy="'+o.key+'"><span class="sigil">'+icon(o.key)+'</span><span class="optmain"><b>'+o.name+(o.priority?' ✦':'')+'</b><span>'+o.desc+(o.orbit?' · ☀ '+o.orbit.sectors+'/12':'')+'</span></span><span class="cost">'+money(o.cost)+'<small>'+num(o.units)+' '+t('lots','lots')+'</small></span></button>').join('')+'</div>'+
   '<div class="small">'+t('Game only · Fictional $ and SOV · No cash value','Jeu · $ et SOV fictifs · Aucune valeur monétaire')+'</div>'+
   (r.round>=5?act('delegate',delegate?t('Helper on · one leaf','Assistant actif · une feuille'):t('Delegate one leaf','Confier une feuille'),'linkBtn'):'')+
   '<div class="inline">'+act('book',t('Receipt','Reçu'),'linkBtn')+act('share',t('Share','Partager'),'linkBtn')+act('pause',t('Settings','Réglages'),'linkBtn')+'</div>'
}
const practiceSlot='infinite-evolution-living-practice';
function orbitBadge(){
  const stars=[[5,23],[16,6],[35,7],[44,26],[26,41]];
  return '<svg class="orbitBadge" aria-hidden="true" viewBox="0 0 50 48" shape-rendering="crispEdges">'+
    '<path d="M5 23L16 6L35 7L44 26L26 41Z" stroke="#d797ff" stroke-dasharray="2 3" stroke-width="1.5"/>'+
    stars.map(([x,y],i)=>'<path transform="translate('+x+' '+y+')" fill="'+(i?'#ffaddf':'#ffffff')+'" d="M-1-5H1V-2H2V-1H5V1H2V2H1V5H-1V2H-2V1H-5V-1H-2V-2H-1Z"/>').join('')+
    '<path d="M14 23V19H17V17H23V20H25V16H31V18H34V23H30V25H27V27H24V33H20V31H22V27H20V25H17V23Z" fill="#ffb32e"/>'+
    '<path d="M14 20V18H17V16H23V19H18V22H16V20ZM25 15H31V17H34V20H32V18H27V21H25Z" fill="#fff4ad"/></svg>'
}
function practiceCard(help){
  if(!arcade||sprintMenu)return '';
  let previousTry=false;
  if(!training)try{
    const prior=JSON.parse(localStorage.getItem(practiceSlot));
    previousTry=!!(prior?.e?.log?.length||prior?.f?.flightTime)
  }catch{}
  const title=training?t('Replay first flight','Rejouer le premier vol'):t('First flight · Practice','Premier vol · Entraînement');
  const detail=training||previousTry?
    t('Start over in practice only. Your campaign is separate.','Seul l’entraînement repart à zéro. Ta partie reste intacte.'):
    t('Try a loop. Your practice score stays here.','Essaie une boucle. Le pointage reste en mode entraînement.');
  const tip=t('Fly to the gold seed. Follow the two arcs or drag a circle around the stars. Cross your trail to close the loop.',
    'Vole vers la graine dorée. Suis les deux arcs ou trace un cercle autour des étoiles. Recoupe ta traînée pour fermer la boucle.');
  return '<div class="practiceBox">'+
    (help?'<p class="orbitTip">'+tip+'</p>':'')+
    act(training?'replay':'practice',orbitBadge()+'<span><b>'+title+'</b><span>'+detail+'</span></span><i aria-hidden="true">→</i>','practiceBtn')+
    (previousTry?act('continuePractice',t('Resume my practice','Reprendre mon entraînement'),'continuePractice'):'')+
    (training?act('campaign',t('Back to campaign','Retour à la partie'),'campaignBtn'):'')+'</div>'
}
function crownBadge(){
  return '<svg aria-hidden="true" class="crownBadge" viewBox="0 0 42 38" shape-rendering="crispEdges">'+
    '<path fill="#e27b32" d="M4 12H9V16H13V19H16V13H19V8H23V13H26V19H29V16H33V12H38V22H35V32H7V22H4Z"/>'+
    '<path fill="#ffda50" d="M5 12H9V16H13V19H16V13H19V8H23V13H26V19H29V16H33V12H37V18H34V24H8V18H5ZM8 27H34V30H8Z"/>'+
    '<path fill="#fff7be" d="M2 7H4V5H6V7H8V10H2ZM19 4H20V2H22V4H23V7H19ZM34 7H36V5H38V7H40V10H34ZM9 27H17V29H9ZM10 20H13V22H10Z"/>'+
    '<path fill="#9c35b2" d="M18 19H20V17H22V19H24V22H22V24H20V22H18Z"/><path fill="#f8c4ff" d="M20 18H22V21H20Z"/></svg>'
}
function sprintEntry(){
  if(!arcade||daily||training||sprintMenu)return '';
  let status=t('Four deliveries. One crown. Race the clock.','Quatre livraisons. Une couronne. Bats le chrono.');
  try{
    const stored=JSON.parse(localStorage.getItem('infinite-evolution-living-sprint-'+menuCourse));
    const n=stored?.e?.log?.length;
    if(stored?.e?.seed===menuCourse&&(n||stored.f?.flightTime)){
      status=n===4?t('See your result or race again.','Vois ton résultat ou rejoue le sprint.'):
        t('Resume your sprint · ','Reprends ton sprint · ')+n+'/4'
    }
  }catch{}
  return act('sprint',crownBadge()+'<span><b>'+raceTitle()+'</b><span>'+status+'</span></span><i aria-hidden="true">→</i>','sprintEntry')
}
function racePanel(){
  const n=e.log.length;
  return '<div class="racePanel">'+crownBadge()+
    '<div><b>'+n+t('/4 deliveries','/4 livraisons')+'</b><span>'+t('Course','Parcours')+' '+sprintSeed+'</span></div>'+
    '<div class="raceSteps" aria-hidden="true">'+[1,2,3,4].map(i=>'<i class="'+(n>=i?'lit':'')+'"></i>').join('')+'</div></div>'+
    '<div class="prefs raceActions">'+act('share',t('Share sprint','Partager le sprint'),'raceShare')+
    act('campaign',t('Back to campaign','Retour à la partie'),'raceReturn')+'</div>'
}
function raceHelp(){
  return '<div class="raceHelp">'+crownBadge()+'<b>'+raceTitle()+'</b><p>'+
    t('Make four deliveries. Fly close to three seeds, loop the stars, then follow the light to the lab, the crystal and the Ω gate.',
      'Fais quatre livraisons. Approche-toi de trois graines, encercle les étoiles, puis suis la lumière vers le labo, le cristal et le portail Ω.')+'</p><p>'+
    t('After each of the first three deliveries, pick an upgrade. On the fourth flight, dash through the crown or catch it in a loop.',
      'Après chacune des trois premières livraisons, choisis une amélioration. Au quatrième vol, traverse la couronne avec un élan ou encercle-la.')+'</p><p>'+
    t('Only flight time counts. On a rematch, race the cyan ghost of your fastest run.',
      'Seul le temps de vol compte. Au prochain sprint, essaie de devancer ton double turquoise. Il refait ton parcours le plus rapide.')+'</p><p>'+
    t('Share the course with a friend. Your sprint has its own save. Return to your campaign from Pause.',
      'Invite quelqu’un à essayer le même parcours. Le sprint a sa propre sauvegarde. Retrouve ta partie dans le menu Pause.')+'</p></div>'
}
// The replay request is consumed once. A link, Back, or a normal reload of
// ?practice=1 can resume a flight, but cannot clear an existing practice save.
function arrival(){
  const flags=param.get('pilot'),ticket=param.get('first');
  if(!flags&&!ticket)return false;
  if(/^[01]{3}$/.test(flags)){quiet=flags[0]==='1';low=flags[1]==='1';retro=flags[2]==='1'}
  const clean=new URL(location.href);
  clean.searchParams.delete('pilot');clean.searchParams.delete('first');
  try{history.replaceState(null,'',clean.href)}catch{}
  if(training&&ticket)try{
    const key=practiceSlot+'-intent';
    if(sessionStorage.getItem(key)===ticket){
      sessionStorage.removeItem(key);
      return true
    }
  }catch{}
  return false
}
function switchFlight(id,confirmed=false){
  save();
  if(!storageOK&&(e.log.length||flightTime||done.length)&&!confirmed){
    if(page!=='pause')openPage('pause');
    const area=$('checkpoints'),next=$('confirmDeparture');
    if(!area||!next)return;
    next.dataset.route=id;next.hidden=area.dataset.exported!=='1';
    $('saveFeedback').textContent=t('This flight is only in memory. Export your save and check your downloads before leaving.',
      'Ce vol est en mémoire seulement. Exporte ta partie et vérifie tes téléchargements avant de quitter.');
    (next.hidden?$('exportSave'):next).focus();return
  }
  const nav=new URL(location.href),p=nav.searchParams;
  p.delete('sky');p.delete('practice');p.delete('sprint');p.delete('time');p.delete('first');p.delete('pilot');
  if(id==='sprint')p.set('sprint',String(menuCourse));
  if(id==='day'&&!daily)p.set('sky',today());
  if(id==='practice'||id==='continuePractice'){
    p.set('practice','1');
    if(id==='practice')try{
      const ticket=Date.now()+'-'+skySeed();
      sessionStorage.setItem(practiceSlot+'-intent',ticket);p.set('first',ticket)
    }catch{} // Without a one-use ticket, resume. Replay is available in Pause.
  }
  if(training||p.has('practice')||sprintMenu||id==='sprint'){
    p.delete('art');p.set('pilot',[quiet,low,retro].map(Number).join(''))
  }
  p.set('lang',fr?'fr':'en');nav.hash='';location.assign(nav.href)
}
function openPage(id){
  Tree.stop();
  if(sprintMenu&&(id==='restart'||id==='buy'))id='pause';
  if(!page){stop();save()}
  if(id==='buy'&&!e.pending)return;
  if(id!=='book'||page!=='book')receiptOffset=0;
  page=id;
  const heading={tree:t('My living tree','Ma lignée'),atlas:t('Evolution atlas','Atlas de l’évolution'),guide:t('How to fly','Comment voler'),book:t('Flight log','Carnet de vol'),pause:t('Paused','Pause'),
    notice:t('Game notice','Avis sur le jeu'),restart:t('New flight?','Recommencer ?'),licenses:t('Credits & licences','Crédits et licences'),share:t('Share your flight','Partage ton vol')};
  if(sprintMenu){
    heading.pause=raceTitle();
    heading.share=t('Share this sprint','Partage ce sprint');
    heading.retrySprint=t('Restart this sprint?','Recommencer ce sprint ?')
  }
  let html=id==='buy'?purchases():closeBtn()+label('α × Ω = ∞')+'<h2 id="heading">'+heading[id]+'</h2>';
  if(id==='tree')html+=Tree.view();
  else if(id==='pause'){
    const resume=raceComplete()?t('View result','Voir le résultat'):
      phase===5?t('Choose an upgrade','Choisir une amélioration'):t('Resume','Reprendre');
    html+='<div class="runStats"><span>'+(training?trainingName():daily?'★ '+daily:model.world)+' <b>'+money(e.score)+'</b></span><span>'+(sprintMenu?t('Best net earnings','Meilleur bénéfice net'):t('Personal best','Record personnel'))+' <b>'+money(best)+'</b></span></div>'+
     act('resume',resume,'primary')+(arcade?act('tree',t('✦ My living tree','✦ Ma lignée'),'openTree'):'')+(sprintMenu?racePanel():practiceCard(false)+sprintEntry())+
     (arcade?'<div class="prefs modeRow">'+act('atlas',t('Evolution atlas','Atlas de l’évolution'),'atlasBtn')+
       (sprintMenu?act(raceComplete()?'rematch':'retrySprint',raceComplete()?t('Rematch','Rejouer le sprint'):t('Restart sprint','Recommencer le sprint'),'retryBtn'):
         act('day',daily?t('Back to campaign','Retour à la partie'):t('Daily sky','Ciel du jour'),'dayBtn'))+'</div>':'')+challenge()+
     '<div class="prefs">'+act('book',t('Flight log','Carnet de vol'))+act('guide',t('How to play','Comment jouer'))+
     act('art',retro?t('Painted mode','Mode illustré'):t('Pixel mode','Mode pixel'))+act('motion',low?t('Full motion','Animations complètes'):t('Low power · less motion','Mode éco · moins d’animations'))+
     act('lang',t('Français','English'))+(sprintMenu?act('notice',t('Game notice','Avis sur le jeu')):act('share',t('Share score','Partager le pointage')))+
     act('sound',quiet?t('Enable sounds','Activer les sons'):t('Mute','Couper le son'))+(sprintMenu?act('download',t('Offline copy','Copie hors ligne')):training?act('notice',t('Game notice','Avis sur le jeu')):act('restart',t('Start over','Recommencer')))+'</div>'+
     (model.round>=6?act('delegate',delegate?t('Recall helper','Rappeler l’assistant'):t('Delegate one leaf','Confier une feuille'),'linkBtn'):'')+
     '<p class="small">'+(storageOK?t('Saved in this browser','Sauvegardé dans ce navigateur'):t('Storage unavailable · session only','Stockage inaccessible · partie temporaire'))+'</p>'+
     '<p class="small">'+t('Game only. Fictional US dollars and SOV have no cash value.','Jeu seulement. Les dollars et les SOV fictifs sont sans valeur monétaire.')+'</p>'+
     '<div class="inline">'+(training||sprintMenu?'':act('notice',t('Game notice','Avis sur le jeu')))+(sprintMenu?'':act('download',t('Offline copy','Copie hors ligne'),'linkBtn'))+act('licenses',t('Credits','Crédits'),'linkBtn')+'</div>'+(typeof portablePanel==='function'?portablePanel():'')+
     '<button hidden id="confirmDeparture" data-act="departure" class="primary">'+t('I saved a copy · Continue','J’ai gardé une copie · Continuer')+'</button>';
  }else if(id==='retrySprint'&&sprintMenu){
    html+='<p>'+t('Your current sprint will be cleared. The course stays the same. Your campaign keeps its progress.',
      'Tu effaceras ce sprint pour refaire le même parcours. Ta partie principale reste intacte.')+'</p>'+
      act('resume',t('Keep flying','Continuer le vol'),'primary')+
      act('rematch',t('Restart sprint','Recommencer le sprint'),'linkBtn')
  }else if(id==='restart'){
    html+='<p>'+t('Start from the first leaf. Your current flight and receipts will be cleared. Your personal best stays.',
      'Repars de la première feuille. Tu effaceras ce vol et ses reçus, mais tu garderas ton record.')+'</p>'+
      '<div class="prefs">'+act('same',t('Replay this sky','Rejouer ce ciel'))+(daily?'':act('confirm',t('New sky','Nouveau ciel')))+'</div>'+
      '<p class="small">'+t('Replay the same starting conditions to beat your eight-flight score. A new sky keeps your overall records.','Repars dans les mêmes conditions pour battre ton record en huit vols. Un nouveau ciel conserve tes records toutes parties confondues.')+'</p>'+
      act('resume',t('Keep playing','Poursuivre'),'linkBtn')
  }else if(id==='atlas'&&arcade){
    html+=stellarAtlas()+act('resume',t('Return to flight','Retour au vol'),'primary')
  }else if(id==='guide'||id==='book'){
    const intro=id==='guide'&&sprintMenu;
    html+=(id==='guide'?practiceCard(true):'')+'<div class="read">'+(id==='book'?'<p>'+money(e.score)+' · '+t('Personal best ','Record ')+money(best)+'</p>':'')+
      (intro?raceHelp()+'<details><summary>'+t('Full campaign guide','Guide de la partie principale')+'</summary>':'')+
      guideHTML(id)+(intro?'</details>':'')+'</div>'+
      '<div class="inline">'+act('resume',t('Back','Retour'),'primary')+act(id==='book'?'share':'book',id==='book'?t('Share','Partager'):t('My flight','Mon vol'))+'</div>';
  }else if(id==='notice'){
    html+='<div class="read">'+noticeText()+'</div>'+act('close',t('Back to play','Retour au jeu'),'primary')
  }else if(id==='licenses'){
    html+='<p>ALPHA GENESIS FLYWHEEL Ω × SOVEREIGN Ω</p><p>'+t('An original game for MONTREAL.AI and QUÉBEC.AI. Art created with OpenAI image generation.','Un jeu original pour MONTREAL.AI et QUÉBEC.AI. Illustrations créées avec le générateur d’images d’OpenAI.')+'</p><a href="'+MANUAL+'" target="_blank" rel="noopener">'+t('Source, research and licences','Code, recherche et licences')+'</a><pre></pre>'
  }else if(id==='share'){
    html+=(sprintMenu?'<div class="shareCourse">'+crownBadge()+'<span>'+t('Same course','Même parcours')+' · '+sprintSeed+'</span></div>':'')+
      '<textarea readonly rows="'+(sprintMenu?8:6)+'" aria-label="'+t('My score','Mon pointage')+'"></textarea>'+act('copy',sprintMenu?t('Copy challenge','Copier le défi'):t('Copy','Copier'),'primary')+'<div id="copied" role="status"></div>'+
      (sprintMenu?act('resume',raceComplete()?t('Back to result','Retour au résultat'):t('Resume','Reprendre'),'linkBtn'):'');
  }
  sheet.className=id;sheet.innerHTML=html;
  if(id==='licenses')sheet.querySelector('pre').textContent=$('notices').content.textContent;
  if(id==='share')sheet.querySelector('textarea').value=sprintMenu&&typeof Sprint!=='undefined'?Sprint.share():t('Infinite Evolution Arcade · Fictional $ and SOV, no cash value.','Évolution infinie Arcade · $ et SOV fictifs, sans valeur monétaire.')+' ✦ '+stats.count+(stats.count===1?t(' verified delivery · ',' livraison vérifiée · '):t(' verified deliveries · ',' livraisons vérifiées · '))+money(e.score)+t(' simulated net value.',' de bénéfice fictif.')+' '+stats.world+(e.orbit?.active?' · Type II ☀':'')+(eight!=='0'?t(' · First eight flights ',' · Huit premiers vols ')+money(eight):'')+(arcade&&run.memory?.learned?' · '+run.memory.learned+(run.memory.learned===1?t(' loop taught',' boucle enseignée'):t(' loops taught',' boucles enseignées')):'')+(arcade&&run?.life?.grand?t(' · My pupil taught a pupil!',' · Mon élève a formé un élève !'):'')+(training?' · '+trainingName():daily?' · ★ '+daily:'')+' · α × Ω = ∞\n'+HOME+(fr?'?lang=fr':'?lang=en')+(training?'&practice=1':daily?'&sky='+daily:'');
  if(id==='pause'&&typeof bindPortable==='function')bindPortable();
  if(!sheet.open)sheet.showModal();if(id==='tree')Tree.mount();
  sheet.scrollTop=0;sheet.querySelector('button')?.focus({preventScroll:true})
}
function closePage(){
  Tree.stop();
  if(phase===5&&e.pending&&!arcade){openPage('buy');return}
  sheet.close();page='';previous=0;canvas.focus({preventScroll:true})
}
function language(){
  fr=!fr;const url=new URL(location.href);url.searchParams.set('lang',t('en','fr'));
  try{history.replaceState(null,'',url.href)}catch{}
  campaign();place(false);save();
}
function editSetting(id){
  if(id==='lang')language();
  if(id==='motion'){low=!low;glStamp=-1;layout()}
  if(id==='art'){retro=!retro;skyChange();tail=[]}
  if(id==='sound'){quiet=!quiet;if(quiet)hush();else{unlock();if(master)try{master.gain.setTargetAtTime(.82,audioCtx.currentTime,.003)}catch{}ping('proof')}}
  if(id==='delegate'){delegate=!delegate;helper=null}
  hud();save();if(page)openPage(page)
}
function buy(key){
  if(raceComplete())return;
  const gained=arcade&&run.memory?.pending;
  const old=stats.stage,oldScenario=stats.scenario,slots=fieldSlots(),built=e.orbit?.sectors||0;
  if(phase!==5||!Econ.invest(e,key))return;
  if(arcade)hideFork();
  page='';if(sheet.open)sheet.close();newFlight();previous=0;canvas.focus({preventScroll:true});unlock();
  const full=e.orbit?.active&&built<12;
  const evolved=old!==stats.stage||full;
  ping(evolved?'nova':'level');
  const text=full?t('Type II · A star for everyone','Type II · Une étoile pour tous'):fieldSlots()>slots?t('Parallel field unlocked!','Champ parallèle débloqué !'):oldScenario!==stats.scenario?t('ASI · Each flight is one year','SIA · Un an par vol'):
    evolved?('✦ '+stats.world+' ✦'):t('Capacity · ','Capacité · ')+num(stats.units)+' lots';
  const trial=arcade&&run.rsi?.history.at(-1);
  const learned=!run?.life?.lead&&trial&&trial.round===model.round&&trial.accepted&&run.memory.mode!=='off';
  flash=.65;pop(learned&&!evolved?t('Pupil trials','Essais de l’élève')+' '+trial.before+' → '+trial.after+' ★':gained&&!evolved?(FlightSchool.ready()?t('Loop learned · Echo ready','Boucle apprise · Écho prêt'):t('Loop learned','Boucle apprise')):text,evolved||fieldSlots()>slots||gained||learned?1.65:1.16);burst(px,py,'#fff69b',54);
  if(evolved){celebrate=full?2.6:1.7;for(let i=1;i<=6;i++)burst(w*i/7,h*(.35+.28*(i%2)),i%2?'#ffcb61':'#fdb5ff',40)}
}
function download(){
  if(location.protocol==='file:'){msg('call',t('This file works offline','Ce fichier fonctionne hors ligne'));closePage();pop($('call').textContent);return}
  const a=document.createElement('a');a.href=new URL('index.html',location.href).href;a.download='Infinite-Evolution-Arcade.html';a.click()
}
sheet.addEventListener('keydown',ev=>{if(ev.repeat&&['Enter',' '].includes(ev.key))ev.preventDefault()});
sheet.addEventListener('cancel',ev=>{ev.preventDefault();closePage()});
sheet.addEventListener('click',async ev=>{
  const btn=ev.target.closest('button');if(!btn)return;
  if(btn.hasAttribute('data-tree')||btn.hasAttribute('data-node'))return;
  const id=btn.dataset.act;unlock();
  if(btn.dataset.buy)return buy(btn.dataset.buy);
  if(btn.dataset.tune){
    tuneEcho(btn.dataset.tune);openPage('atlas');sheet.querySelector('[data-tune="'+btn.dataset.tune+'"]')?.focus();return
  }
  if(id==='departure'&&!btn.hidden&&btn.dataset.route&&$('checkpoints')?.dataset.exported==='1')
    return switchFlight(btn.dataset.route,true);
  if(id==='rematch'&&sprintMenu&&typeof Sprint!=='undefined')return Sprint.restart();
  if(sprintMenu&&['day','practice','continuePractice','sprint','restart','same','confirm','replay'].includes(id))return;
  if(['day','practice','continuePractice','campaign','sprint'].includes(id))return switchFlight(id);
  if(id==="resume"||id==="close")return closePage();
  if(id==='confirm'||id==='same'||(training&&id==='replay')){
    if(arcade){hideFork();run=null}
    stop();e=Econ.newGame(id==='same'?e.seed:seed());
    eight='0';if(id==='confirm')skyBest='0';
    chain=0;delegate=false;sheet.close();page='';newFlight();canvas.focus();return
  }
  if(['motion','sound','lang','art','delegate'].includes(id))return editSetting(id);
  if(id==='older'||id==='newer'){
    receiptOffset=clamp(0,receiptOffset+(id==='older'?12:-12),e.log.length-1);
    openPage('book');sheet.querySelector('#receipts').scrollIntoView({block:'start'});return
  }
  if(id==='download')return download();
  if(id==='copy'){
    const ta=sheet.querySelector('textarea');ta.select();
    try{await navigator.clipboard.writeText(ta.value);msg('copied',t('Copied!','Copié !'))}
    catch{if($('copied'))msg('copied',t('Copy the selected text','Copie le texte sélectionné'))}return
  }
  openPage(id)
});
for(const id of ['pause','guide','book'])$(id).onclick=()=>openPage(id);
for(const id of ['lang','sound','art'])$(id).onclick=()=>{editSetting(id);canvas.focus({preventScroll:true})};
$('echo').onclick=()=>{unlock();if(arcade)sendEcho();canvas.focus({preventScroll:true})};
$('split').onclick=()=>{switchCast();canvas.focus({preventScroll:true})};
$('dash').onclick=()=>{unlock();dash();canvas.focus({preventScroll:true})};
function launch(){
  const firstVisit=arrival();
  if(firstVisit){e=Econ.newGame(seed());eight='0';delegate=false}
  layout(true);

  for(let i=0;i<110;i++){
    const v=Math.random();
    sources.push({x:Math.random(),t:Math.random(),a:v*TAU,r:.65+v*2.35,v:.006+v*.04,petal:i%5===1})
  }
  if(typeof rendererName==='function')rendererName();
  newFlight(!firstVisit&&recovered?saved.f:null);
  if(unreadable)pop(t('Save unreadable · new flight','Sauvegarde illisible · nouveau vol'),3);
  if(!storageOK)pop(t('Session only · saving unavailable','Sauvegarde inaccessible'),3);
  if(typeof runDisplay==='function')runDisplay();else {paint(0);requestAnimationFrame(frame)}
}
// DOM ready is sufficient. Optional images and GPU effects may arrive later.
document.addEventListener('DOMContentLoaded',launch,{once:true});
window.addEventListener('load',()=>enhance(),{once:true});
