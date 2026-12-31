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
function hud(){
  document.documentElement.lang=fr?'fr-CA':'en';
  document.documentElement.classList.toggle('retro',retro);document.documentElement.classList.toggle('low',low);
  const title=t('Infinite Evolution Arcade','Évolution infinie Arcade');
  document.documentElement.classList.toggle('arcade',arcade);
  msg('fiction',t('GAME ONLY · Fictional US$ and SOV · No cash value','JEU · $ US et SOV fictifs · Aucune valeur monétaire'));
  document.title=title+' · α × Ω = ∞';document.querySelector('h1').textContent=title;
  msg('skip',t('Play','Jouer'));canvas.ariaLabel=t('Fly Luma','Pilote Luma');
  msg('edition',t('INTELLIGENCE FIELD Ω','CHAMP D’INTELLIGENCE Ω'));
  control('sound',icon(quiet?'mute':'sound'),quiet?t('Enable sounds','Activer les sons'):t('Mute','Couper le son'));
  control('lang',t('FR','EN'),t('Français','English'));control('guide',icon('guide'),t('How to play','Comment jouer'));
  control('pause',icon('pause'),t('Pause and settings','Pause et réglages'));
  control('art',retro?t('HD','HD'):'8BIT',retro?t('Painted world','Monde illustré'):t('Pixel world','Monde en pixels'));
  control('dash',icon('dash')+t('Dash','Élan'),t('Dash through storms · Space','Traverse les tempêtes · Espace'));
  const left=fieldSlots()-garden.spent;
  $('split').hidden=phase!==0||left<=0;
  control('split',casting?t('Cancel','Annuler'):t('Split ','Diviser ')+left,t('Split field · F, then choose a seed','Diviser le champ · F, puis choisir une graine'));
  $('split').setAttribute('aria-pressed',String(casting));
  msg('points',t('Net · game US$','Net · $ fictifs'));msg('score',money(e.score));msg('wallet',t('Cash','Liquidités'));
  msg('cash',money(e.cash));msg('equip',t('Capital','Capital'));msg('capital',money(e.capital));
  msg('market',t('Frontier','Frontière')+' · '+(fr?(stats.scenario==='AGI'?'IAG':'SIA'):stats.scenario));
  msg('share',Econ.percent(stats.share,fr));$('book').title=t('Open your flight log','Ouvrir le carnet de vol');$('openbook').innerHTML=icon('book');
  msg('gen',t('Gen ','Gén. ')+String(model.round).padStart(2,'0')+'   ✦   '+(e.orbit?.active?t('Type II · Star keeper','Type II · Gardien des étoiles'):model.world)+(e.orbit?' · ☀ '+e.orbit.sectors+'/12':''));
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
  if(hint)$('clue').innerHTML=model.event+' · <span style="color:'+fieldColors[model.fieldHint]+'">★ '+fieldName(model.fieldHint)+'</span>'+(bonus?' · '+bonusName(bonus)+' ✓':'');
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
  const exact=n=>new Intl.NumberFormat(fr?'fr-CA':'en-US',{style:'currency',currency:'USD',currencyDisplay:'narrowSymbol',maximumFractionDigits:0}).format(BigInt(n));
  const finish=eight!=='0',record=finish&&eight===skyBest;
  if(!finish&&e.log.length>=8)return '';
  return '<div class="small" id="eight">'+label(t('Eight flights','Huit vols')+' · '+(finish?exact(eight):e.log.length+'/8'))+
    (record?t('★ Best for this sky','★ Record pour ce ciel'):skyBest!=='0'?t('Beat ','À battre · ')+exact(skyBest):
      t('How much net value can you earn in eight deliveries?','Quel bénéfice peux-tu réaliser en huit livraisons ?'))+
    (eightBest!=='0'?' · '+t('All skies ','Tous les ciels · ')+exact(eightBest):'')+
    (finish?'<br>'+t('Try a new route via Pause → Start over → Replay this sky.','Essaie un autre trajet dans Pause → Recommencer → Rejouer ce ciel.'):'')+'</div>'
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
function openPage(id){
  if(!page){stop();save()}
  if(id==='buy'&&!e.pending)return;
  if(id!=='book'||page!=='book')receiptOffset=0;
  page=id;
  const heading={guide:t('How to fly','Comment voler'),book:t('Flight log','Carnet de vol'),pause:t('Paused','Pause'),
    notice:t('Game notice','Avis sur le jeu'),restart:t('New flight?','Recommencer ?'),licenses:t('Credits & licences','Crédits et licences'),share:t('Share your flight','Partage ton vol')};
  let html=id==='buy'?purchases():closeBtn()+label('α × Ω = ∞')+'<h2 id="heading">'+heading[id]+'</h2>';
  if(id==='pause'){
    html+='<p>'+model.world+' · '+money(e.score)+'<br>'+t('Personal best','Record personnel')+' · '+money(best)+'</p>'+
     act('resume',phase===5?t('Choose an upgrade','Choisir une amélioration'):t('Resume','Reprendre'),'primary')+challenge()+
     '<div class="prefs">'+act('book',t('Flight log','Carnet de vol'))+act('guide',t('How to play','Comment jouer'))+
     act('art',retro?t('Painted mode','Mode illustré'):t('Pixel mode','Mode pixel'))+act('motion',low?t('Full motion','Animations complètes'):t('Reduce motion','Réduire les animations'))+
     act('lang',t('Français','English'))+act('share',t('Share score','Partager le pointage'))+
     act('sound',quiet?t('Enable sounds','Activer les sons'):t('Mute','Couper le son'))+act('restart',t('Start over','Recommencer'))+'</div>'+
     (model.round>=6?act('delegate',delegate?t('Recall helper','Rappeler l’assistant'):t('Delegate one leaf','Confier une feuille'),'linkBtn'):'')+
     '<p class="small">'+(storageOK?t('Saved in this browser','Sauvegardé dans ce navigateur'):t('Storage unavailable · session only','Stockage inaccessible · partie temporaire'))+'</p>'+
     '<p class="small">'+t('Game only. Fictional US dollars and SOV have no cash value.','Jeu seulement. Les dollars et les SOV fictifs sont sans valeur monétaire.')+'</p>'+
     '<div class="inline">'+act('notice',t('Game notice','Avis sur le jeu'))+act('download',t('Offline copy','Copie hors ligne'),'linkBtn')+act('licenses',t('Credits','Crédits'),'linkBtn')+'</div>'+(typeof portablePanel==='function'?portablePanel():'');
  }else if(id==='restart'){
    html+='<p>'+t('Start from the first leaf. Your current flight and receipts will be cleared. Your personal best stays.',
      'Repars de la première feuille. Tu effaceras ce vol et ses reçus, mais tu garderas ton record.')+'</p>'+
      '<div class="prefs">'+act('same',t('Replay this sky','Rejouer ce ciel'))+act('confirm',t('New sky','Nouveau ciel'))+'</div>'+
      '<p class="small">'+t('Replay the same starting conditions to beat your eight-flight score. A new sky keeps your overall records.','Repars dans les mêmes conditions pour battre ton record en huit vols. Un nouveau ciel conserve tes records toutes parties confondues.')+'</p>'+
      act('resume',t('Keep playing','Poursuivre'),'linkBtn')
  }else if(id==='guide'||id==='book'){
    html+='<div class="read">'+(id==='book'?'<p>'+money(e.score)+' · '+t('Personal best ','Record ')+money(best)+'</p>':'')+guideHTML(id)+'</div>'+
      '<div class="inline">'+act('resume',t('Back','Retour'),'primary')+act(id==='book'?'share':'book',id==='book'?t('Share','Partager'):t('My flight','Mon vol'))+'</div>';
  }else if(id==='notice'){
    html+='<div class="read">'+noticeText()+'</div>'+act('close',t('Back to play','Retour au jeu'),'primary')
  }else if(id==='licenses'){
    html+='<p>ALPHA GENESIS FLYWHEEL Ω × SOVEREIGN Ω</p><p>'+t('An original game for MONTREAL.AI and QUÉBEC.AI. Art created with OpenAI image generation.','Un jeu original pour MONTREAL.AI et QUÉBEC.AI. Illustrations créées avec le générateur d’images d’OpenAI.')+'</p><a href="'+MANUAL+'" target="_blank" rel="noopener">'+t('Source, research and licences','Code, recherche et licences')+'</a><pre></pre>'
  }else if(id==='share'){
    html+='<textarea readonly rows="6" aria-label="'+t('My score','Mon pointage')+'"></textarea>'+act('copy',t('Copy','Copier'),'primary')+'<div id="copied" role="status"></div>';
  }
  sheet.className=id;sheet.innerHTML=html;
  if(id==='licenses')sheet.querySelector('pre').textContent=$('notices').content.textContent;
  if(id==='share')sheet.querySelector('textarea').value=t('Infinite Evolution Arcade · Fictional $ and SOV, no cash value.','Évolution infinie Arcade · $ et SOV fictifs, sans valeur monétaire.')+' ✦ '+stats.count+(stats.count===1?t(' verified delivery · ',' livraison vérifiée · '):t(' verified deliveries · ',' livraisons vérifiées · '))+money(e.score)+t(' simulated net value.',' de bénéfice fictif.')+' '+stats.world+(e.orbit?.active?' · Type II ☀':'')+(eight!=='0'?t(' · First eight flights ',' · Huit premiers vols ')+money(eight):'')+' · α × Ω = ∞\n'+HOME+(fr?'?lang=fr':'?lang=en');
  if(id==='pause'&&typeof bindPortable==='function')bindPortable();
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;sheet.querySelector('button')?.focus({preventScroll:true})
}
function closePage(){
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
  if(id==='motion'){low=!low;glStamp=-1}
  if(id==='art'){retro=!retro;skyChange();tail=[]}
  if(id==='sound'){quiet=!quiet;if(quiet)hush();else{unlock();if(master)master.gain.setTargetAtTime(.82,audioCtx.currentTime,.003);ping('proof')}}
  if(id==='delegate'){delegate=!delegate;helper=null}
  hud();save();if(page)openPage(page)
}
function buy(key){
  const old=stats.stage,oldScenario=stats.scenario,slots=fieldSlots(),built=e.orbit?.sectors||0;
  if(phase!==5||!Econ.invest(e,key))return;
  if(arcade)hideFork();
  page='';if(sheet.open)sheet.close();newFlight();previous=0;canvas.focus({preventScroll:true});unlock();
  const full=e.orbit?.active&&built<12;
  const evolved=old!==stats.stage||full;
  ping(evolved?'nova':'level');
  const text=full?t('Type II · A star for everyone','Type II · Une étoile pour tous'):fieldSlots()>slots?t('Parallel field unlocked!','Champ parallèle débloqué !'):oldScenario!==stats.scenario?t('ASI · Each flight is one year','SIA · Un an par vol'):
    evolved?('✦ '+stats.world+' ✦'):t('Capacity · ','Capacité · ')+num(stats.units)+' lots';
  flash=.65;pop(text,evolved||fieldSlots()>slots?1.5:.82);burst(px,py,'#fff69b',54);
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
  const id=btn.dataset.act;unlock();
  if(btn.dataset.buy)return buy(btn.dataset.buy);
  if(id==="resume"||id==="close")return closePage();
  if(id==='confirm'||id==='same'){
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
$('split').onclick=()=>{switchCast();canvas.focus({preventScroll:true})};
$('dash').onclick=()=>{unlock();dash();canvas.focus({preventScroll:true})};
function launch(){
  layout(true);

  for(let i=0;i<110;i++){
    const v=Math.random();
    sources.push({x:Math.random(),t:Math.random(),a:v*TAU,r:.65+v*2.35,v:.006+v*.04,petal:i%5===1})
  }
  if(typeof rendererName==='function')rendererName();
  newFlight(recovered?saved.f:null);
  if(unreadable)pop(t('Save unreadable · new flight','Sauvegarde illisible · nouveau vol'),3);
  if(!storageOK)pop(t('Session only · saving unavailable','Sauvegarde inaccessible'),3);
  if(typeof runDisplay==='function')runDisplay();else {paint(0);requestAnimationFrame(frame)}
}
// DOM ready is sufficient. Optional images and GPU effects may arrive later.
document.addEventListener('DOMContentLoaded',launch,{once:true});
window.addEventListener('load',()=>enhance(),{once:true});
