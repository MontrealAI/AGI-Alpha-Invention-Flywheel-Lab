function stellarGuide(){
  return '<h3>'+t('Make a living loop','Crée une boucle vivante')+'</h3><p>'+t(
    'Cross your own trail around stars, a seed or a rival. After you deliver and reinvest, a tiny pupil flies your shape. Hold Loop or Q to size a new loop. Release to fly it. You can steer away at any time.',
    'Recoupe ta trace autour des étoiles, d’une graine ou d’un rival. Après la livraison et le réinvestissement, un élève reprend ton tracé. Maintiens Boucle ou Q pour ajuster la taille. Relâche pour partir. Tu peux toujours changer de cap.')+'</p><p>'+t(
    'Catch the little sun in your loop. Or encircle a rival or cross a glowing pupil loop with yours before it fades. A bridge clears thorns and can crack a crown. Dash through a red vine or lose one star. Loop the red collector to free its cargo.',
    'Encercle le petit soleil, capture un rival ou croise la boucle de ton élève avec la tienne avant qu’elle s’efface. Votre pont écarte les épines et peut fendre une couronne. Traverse les ronces rouges avec Élan pour éviter de perdre une étoile. Encercle le voleur rouge pour libérer sa cargaison.')+'</p>'+
    act('tree',t('✦ Choose who flies next','✦ Choisis qui prendra la tête'))+
    '<h3>'+t('One sky, eight flights','Un ciel, huit vols')+'</h3><p>'+t(
    'In Pause, choose Daily sky. Everyone starts from the same UTC date, gardens and offers. Your eighth delivery locks your result. Keep exploring or replay the sky. Return to your campaign at any time. Each sky has its own local save.',
    'Dans Pause, choisis Ciel du jour. La date UTC détermine les mêmes jardins et les mêmes offres pour tout le monde. Ton résultat est fixé à la huitième livraison. Poursuis le voyage ou rejoue ce ciel. Ta partie principale et chaque défi ont leur propre sauvegarde locale.')+'</p><p>'+
    t('After investing, harvest the seed shown on your card to power its extra ability for one flight. If rivals copy your last recipe, change one seed type or visit Research.',
      'Après un achat, cueille la graine indiquée sur la carte pour activer le bonus du vol. Si la concurrence imite ta dernière recette, remplace une graine par un autre type ou passe par Recherche.')+'</p><p>'+
    t('Standard gamepad where supported · steer with the left stick or directional pad. A guides you, B dashes, X splits, Y sends an echo. Start pauses. Choose upgrades with left or right, then A. Use a tap or key to enable audio if your browser requires it.',
      'Manette standard compatible · pilote avec le manche gauche ou la croix directionnelle. A te guide, B donne un élan, X divise le champ et Y lance un écho. Appuie sur Start pour faire une pause. Choisis une amélioration avec gauche ou droite, puis A. Si le son reste coupé, touche l’écran ou appuie sur une touche.')+'</p>'
}
// Rebuild the collection from settled receipts only. Percent traces have
// independent denominators. A bar represents a single point in a single era.
function stellarAtlas(){
  const led=Econ.newGame(e.seed,e.ascend),names=new Map(),eras=Array.from({length:6},()=>new Map()),agi=[],asi=[];
  let clean=0,assists=0,service=0;
  for(const [flags,dents,key,field] of e.log){
    const m=Econ.market(led,fr),r=Econ.settle(led,{id:m.id,proof:true,hits:dents,research:!!(flags&1),security:!!(flags&2),coop:!!(flags&4),...(field?{field}:{})},fr);
    if(!r)break;
    const s=Econ.stats(led,fr);
    (r.scenario==='AGI'?agi:asi).push(r.scenario==='AGI'?s.agiShare:s.asiShare);
    const library=eras[r.stage];
    library.set(r.name,(library.get(r.name)||0)+1);
    if(!dents)clean++;if(BigInt(r.hired)>0n)assists++;
    if(key&&!Econ.invest(led,key))break;
    service=max(service,led.orbit?.streak||0)
  }
  const stages=fr?['Mini-labo','Labo intelligent','Entreprise d’IA','Réseau de relais','Cité orbitale','Jardins stellaires']:['Tiny lab','Thinking lab','AI enterprise','Relay network','Orbital city','Stellar gardens'];
  const limits=['1','150','100000','100000000','100000000000','5000000000000000'];
  const chart=(list,title,kind)=>{
    if(!list.length)return '';
    const samples=list.slice(-24),high=samples.reduce((a,b)=>max(a,b),1e-30);
    return '<div class="graph"><strong>'+title+'</strong> · '+Econ.exactShare(e,fr,kind)+'<div class="bars" aria-hidden="true">'+
      samples.map(x=>'<i style="height:'+max(3,x/high*100)+'%"></i>').join('')+'</div><small>'+
      t('Last ','Dernières observations · ')+samples.length+t(' · peak ',' · sommet ')+Econ.percent(high,fr)+'</small></div>'
  };
  const badge=(x,name)=>'<div class="medal '+(x?'won':'')+'">'+(x?'✦ ':'◇ ')+name+' · '+x+'</div>';
  return '<div class="atlasHead">'+t('Inventions this run','Inventions de cette partie')+' '+eras.reduce((total,x)=>total+x.size,0)+' · ☀ '+(e.orbit?.sectors||0)+'/12</div>'+
    '<div class="eras">'+eras.map((m,i)=>'<div class="era '+(stats.stage===i?'here':stats.stage<i?'later':'')+'"><b>'+String(i+1).padStart(2,'0')+' '+stages[i]+'</b><small>'+num(limits[i])+(i?t(' lots of capacity',' lots de capacité'):t(' lot of capacity',' lot de capacité'))+'</small>'+
    [...m.entries()].map(([name,n])=>'<div>✦ '+name+(n>1?' ×'+n:'')+'</div>').join('')+
    (m.size===4?'': '<span>'+'◇ '.repeat(max(0,4-m.size))+'</span>')+'</div>').join('')+'</div>'+
    '<div class="medals">'+badge(clean,t('Clean flights','Vols parfaits'))+badge(assists,t('Joint orders','Contrats en équipe'))+badge(service,t('Type II streak','Série de type II'))+'</div>'+
    '<section class="school">'+memoryBook()+(arcade&&run?.life?.last?act('tree',t('My living tree','Ma lignée')):arcade&&run?.rsi?Pupil.book():'')+'</section>'+
    (e.log.length?'<h3>'+t('Frontier captured','Part de la frontière')+'</h3>'+chart(agi,t('AGI · cumulative','IAG · cumul'),'AGI')+chart(asi,t('ASI · annual','SIA · année'),'ASI')+
     '<p class="small">'+t('Fictional profit share by delivery. Each scale peaks at its own highest visible share.','Part des bénéfices fictifs à chaque livraison. Chaque échelle va jusqu’à son propre sommet visible.')+'</p>':'')+
    '<p class="small">'+t('Fictional dollars and SOV · No cash value','Dollars et SOV fictifs · Aucune valeur monétaire')+'</p>'
}
let padLast=[],padDir=0,padSeen=false;
function pollPad(){
  if(!arcade)return;
  let pad;
  try{pad=Array.from(navigator.getGamepads()).find(g=>g?.connected&&g.mapping==='standard')}catch{pad=null}
  if(!pad||!document.hasFocus()){
    if(padSeen){padX=padY=0;padSeen=false;padLast=[];padDir=0}
    return
  }
  const buttons=pad.buttons.map(b=>b.pressed),fire=i=>buttons[i]&&!prev[i],prev=padLast;
  padLast=buttons;
  const axis=i=>Math.abs(pad.axes[i])>.24?pad.axes[i]:0;
  const x=Number(!!buttons[15])-Number(!!buttons[14])||axis(0),y=Number(!!buttons[13])-Number(!!buttons[12])||axis(1);
  const dir=Math.sign(abs(x)>abs(y)?x:y),turn=dir&&dir!==padDir;padDir=dir;
  if(!padSeen){padSeen=true;return}
  if(fire(9)){page?closePage():openPage('pause');return}
  if(page){
    if(fire(1))return closePage();
    const all=[...sheet.querySelectorAll('button,summary,a')].filter(b=>!b.disabled&&b.getClientRects().length);
    if(turn&&all.length)all[(max(0,all.indexOf(document.activeElement))+dir+all.length)%all.length].focus();
    if(fire(0)&&all.includes(document.activeElement))document.activeElement.click();
    return
  }
  if(phase===5){
    if(sprint&&Sprint.won()){
      if(fire(2))Sprint.restart();
      if(fire(3))openPage('share');
      return
    }
    if(turn){forkIndex=(forkIndex+dir+3)%3;highlightFork()}
    if(fire(0))$('fork').querySelectorAll('[data-pick]')[forkIndex]?.click();
    return
  }
  if(dir||fire(0)||fire(1))Takeoff.input("pad");
  padX=x;padY=y;
  if(x||y){active=true;autoBoss=false;pen.length=0;aim=null;unlock()}
  if(fire(0)&&!Takeoff.guide()){const a=nextTarget();if(a)directed(a)}
  if(fire(1)){unlock();dash()}
  if(fire(4))Living.orbit();
  if(fire(2))switchCast();
  if(fire(3))sendEcho()
}
