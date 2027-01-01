// Crown Sprint is isolated from every campaign. Race time is flight physics time,
// including a running pilot's hesitation. Reading a receipt, pause, tab sleep and
// time before the first input never buy speed or generate revenue.
const Sprint=(()=>{
  let ms=0,bestRun=null,finished=false,faster=false,eligible=true,shown='',lastClock=-1;
  const elapsed=()=>Math.round(ms);
  const sane=n=>Number.isSafeInteger(n)&&n>=0&&n<=86400000;
  const goal=Number(param.get('time'));
  const target=sane(goal)&&goal>=1000?goal:0;
  const time=n=>(n/1000).toFixed(2).replace('.',fr?',':'.')+' s';
  const name=()=>t('Crown Sprint','Sprint royal');
  const won=()=>sprint&&e.pending&&e.log.length===4;
  const hasGhost=()=>!!bestRun?.track;
  function state(){
    return {v:1,seed:sprintSeed,ms:elapsed(),track:Pace.profile(),bestRun,eligible,finished,faster}
  }
  function restore(s){
    if(!sprint)return;
    Pace.reset();shown='';lastClock=-1;
    const good=s&&s.v===1&&s.seed===sprintSeed&&sane(s.ms);
    ms=good?s.ms:0;finished=!!(good&&s.finished===true&&won());faster=!!(finished&&s.faster===true);
    eligible=good?s.eligible===true:!e.log.length;
    if(good&&Pace.valid(s.track))Pace.restore(s.track);
    const b=good?s.bestRun:null;
    if(b&&sane(b.ms)&&b.ms>0&&Pace.valid(b.track)&&b.track.tracks.length===4&&(!bestRun||b.ms<bestRun.ms)){
      bestRun={ms:b.ms,track:b.track}
    }
  }
  function title(){
    if(!sprint||!model)return;
    const title='♛ '+name()+' · '+min(4,model.round)+'/4';
    if($('gen').textContent!==title)msg('gen',title);
    const timer=$('raceClock'),k=Math.floor(ms/100);
    if(lastClock!==k||timer.lang!==(fr?'fr':'en')){
      lastClock=k;timer.lang=fr?'fr':'en';
      timer.textContent='◷ '+time(k*100)+(target?'  ⚑ '+time(target):bestRun?'  ✦ '+time(bestRun.ms):'');
    }
    timer.hidden=won()
  }
  function tick(dt){
    if(!sprint||phase>=4||finished)return;
    ms+=dt*1000;
    if(ms>86400000)eligible=false;
    Pace.tick();title()
  }
  function finish(){
    if(!won()||finished)return;
    finished=true;
    faster=eligible&&elapsed()>0&&(!bestRun||elapsed()<bestRun.ms);
    if(faster)bestRun={ms:elapsed(),track:JSON.parse(JSON.stringify(Pace.profile()))}
  }
  function draw(z){
    if(hasGhost()&&phase<4)Pace.draw(bestRun.track,z)
  }
  function restart(){
    if(!sprint)return;
    if(sheet.open)sheet.close();page='';hideFork();stop();
    ms=0;faster=finished=false;eligible=true;shown='';lastClock=-1;Pace.reset();
    run=null;e=Econ.newGame(sprintSeed);eight='0';delegate=false;chain=0;previous=0;
    newFlight();canvas.focus({preventScroll:true});unlock();ping('awake');
    pop(hasGhost()?t('Race your cyan ghost!','Bats ton double turquoise !'):t('Four deliveries · One crown','Quatre livraisons · Une couronne'))
  }
  function share(){
    const n=won()&&eligible?elapsed():bestRun?.ms||target;
    const invite=fr?'Quatre livraisons. Une couronne. '+(n?'Temps à battre · '+time(n)+'. ':'')+'À toi de jouer !':'Four deliveries. One crown. '+(n?'Beat '+time(n)+'. ':'')+'Your turn!';
    return '♛ '+name()+' · Infinite Evolution Arcade\n'+invite+'\n'+HOME+'?sprint='+sprintSeed+'&lang='+(fr?'fr':'en')+(n?'&time='+n:'')+'\n'+t('Game only · No cash value','Jeu seulement · Aucune valeur monétaire')
  }
  function result(){
    if(!won())return false;
    if(!finished){finish();save()}
    const panel=$('fork'),key=e.last.id+(fr?'fr':'en');
    const goal=t('Crown captured!','Couronne conquise !'),proof=run?.life?.grand?t('A pupil taught a pupil!','Un élève a formé son élève !'):t('Four verified deliveries','Quatre livraisons vérifiées');
    if($('goal').textContent!==goal)msg('goal',goal);
    if($('clue').textContent!==proof)msg('clue',proof);
    if($('controls').textContent)msg('controls','');
    if(shown===key&&!panel.hidden&&$('sprintResult'))return true;
    shown=key;title();
    $('call').classList.remove('show');toast=0;
    const earned=eligible?time(elapsed()):'—';
    const targetLine=target&&eligible?'<p>'+t('Challenge','Défi')+' · '+time(target)+' · '+(elapsed()<target?t('Beaten!','Réussi !'):time(elapsed()-target)+t(' behind',' de retard'))+'</p>':'';
    panel.innerHTML='<div id="sprintResult"><svg class="raceMedal" viewBox="0 0 48 31" shape-rendering="crispEdges" aria-hidden="true"><path fill="#df7934" d="M2 5h5v4h5v4h4v-3h3V6h3V2h5v4h3v4h3v3h4V9h5V5h5v8h-3v7h-3v10H8V20H5v-7H2z"/><path fill="#ffdf63" d="M2 3h5v4h5v4h5v-3h3V4h2V0h5v4h2v4h3v3h5V7h5V3h5v6h-4v8h-3v5H9v-5H6V9H2zm7 21h31v4H9z"/><path fill="#fffcc0" d="M9 24h24v2H9zM2 3h5v4H2zm20-3h5v4h-5zm20 3h5v4h-5z"/><path fill="#832292" d="M22 8h5v4h3v4h-3v4h-5v-4h-3v-4h3z"/><path fill="#ffd6fc" d="M22 10h3v4h-3z"/></svg>'+
      '<h2>'+(faster?t('New personal best!','Nouveau record !'):name())+'</h2><strong>'+earned+'</strong>'+
      (run?.rsi?.full?'<div class="lineage">'+Pupil.caption()+'<br><small>'+Pupil.lesson()+'</small></div>':'')+
      '<div>'+t('Best flight time','Meilleur temps de vol')+' · '+(bestRun?time(bestRun.ms):'—')+'</div>'+targetLine+
      '<p>'+t('Last delivery','Dernière livraison')+' +'+money(e.last.net)+'  ·  '+t('Net','Net')+' '+money(e.score)+'</p>'+
      '<button id="againSprint" class="primary">'+(hasGhost()?t('Race my ghost','Défier mon double'):t('Race again','Rejouer'))+'  ↻</button> <button id="shareSprint">'+t('Challenge a friend','Lancer un défi')+'</button>'+
      '<button id="leaveSprint">'+t('My campaign','Ma partie')+'</button>'+
      '<div class="footnote">'+t('Fictional US$ and SOV · No cash value','Dollars US et SOV fictifs · Aucune valeur monétaire')+'</div></div>';
    $('againSprint').onclick=restart;$('shareSprint').onclick=()=>openPage('share');$('leaveSprint').onclick=()=>switchFlight('campaign');
    panel.hidden=false;panel.scrollTop=0;document.documentElement.classList.add('choosing');
    canvas.focus({preventScroll:true});return true
  }
  function key(ev,k){
    if(!won())return false;
    if(k==='r'&&!ev.repeat){ev.preventDefault();restart();return true}
    return !['tab','p','escape'].includes(k)
  }
  if(sprint)restore(recovered?saved.race:null);
  return {share,restore,draw,title,result,restart,finish,elapsed,tick,state,won,key,hasGhost}
})();
