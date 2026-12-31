// An apprentice owns one pass through loose stars per flight. It cannot
// complete an order, collect a seed, hit a boss, earn or invest money.
const Pupil=(()=>{
  const launch=1.32,land=2.10;
  const awake=()=>run?.rsi&&run.memory?.mode!=='off';
  function restore(old,q){
    if(run===q){
      if(!Recursion.valid(run.rsi)||run.rsi.round!==model.round)delete run.rsi;
      if(!Number.isInteger(run.anchor)||run.anchor<0||run.anchor>=110)delete run.anchor;
      return
    }
    if(!old||!run.memory?.cards.length||e.log.at(-1)?.[2]==null)return;
    const L=e.levels,enabled=run.memory.mode!=='off';
    const prior=old.rsi;
    // An opted-out pupil keeps its lineage but does not conduct experiments.
    if(!enabled){
      if(prior&&Recursion.valid(prior))run.rsi={...prior,round:model.round};
      return
    }
    const state=Recursion.next(prior,run.memory.cards[0],model.round,L.compute+L.mind+L.tools);
    if(state&&Recursion.valid(state))run.rsi=state
  }
  const projected=a=>run.rsi.path.map(p=>({x:a.x+p.x*unit,y:a.y+p.y*unit}));
  function choose(){
    // Target a visible cluster in a different part of the sky. Lock the
    // destination while flying. A fast player can sweep it up first.
    const left=sparks.filter(a=>a.alive);
    let top=-Infinity;
    for(const a of left){
      const reach=dist(a)/unit;
      if(reach<.25&&left.length>24)continue;
      const path=projected(a);
      const value=left.reduce((v,p)=>v+(withinLoop(p,path)?(p.special?1.6:1):0),0)+min(.55,reach);
      if(value>top){top=value;run.anchor=a.idx}
    }
    if(run.anchor===undefined&&left.length)run.anchor=left[0].idx
  }
  function tick(){
    if(!awake()||run.rsi.last!==null||clock<launch)return;
    if(run.anchor===undefined)choose();
    if(clock<land)return;
    const a=sparks[run.anchor],path=a?projected(a):[];
    const swept=sparks.filter(p=>p.alive&&withinLoop(p,path));
    const s=run.rsi,milestone=!s.full;
    if(!Recursion.hit(s,swept.length))return;
    for(const p of swept)hitStar(p,true);
    if(a){
      zaps.push({path:path.concat(path[0]),t:clock,echo:true});
      float({...a,col:'#a8ffdf'},t('Pupil','Élève')+' '+(s.depth+1)+' · +'+s.last+' ★');
      burst(a.x,a.y,'#a3ffde',21);
      if(s.last)ping('echo',s.depth,a.x/w)
    }
    if(milestone&&s.full){
      ping('nova');smile=1.25;
      for(let i=0;i<9;i++){
        const j=TAU*i/9;
        burst(px+cos(j)*unit*.146,py+sin(2*j)*unit*.088,i%2?'#88ffef':'#ffe258',10)
      }
      pop(t('∞ Full RSI · A pupil taught a pupil!','∞ Ton élève a formé son élève !'),2)
    }
    save()
  }
  function paint(z,trace){
    if(!awake()||run.rsi.last!==null||clock<launch||clock>=land)return;
    const a=sparks[run.anchor];if(!a)return;
    const pts=projected(a);pts.push(pts[0]);
    const k=(clock-launch)/(land-launch)*16,i=clamp(0,Math.floor(k),15),f=k-i;
    const x=pts[i].x*(1-f)+pts[i+1].x*f,y=pts[i].y*(1-f)+pts[i+1].y*f;
    ctx.save();ctx.setLineDash([4,6]);trace(pts,'#9affda',1.5);ctx.setLineDash([]);
    const arc=pts.slice(0,i+1).concat({x,y});
    trace(arc,'#1cff9d77',max(4,u*10));trace(arc,'#d6fff7',max(2,u*3));
    orb(x,y,28*u,'#84ffcd',.62);sprite('ally',x,y,33*u,z);twinkle(x,y-u*23,7*u,'#ffe780');
    ctx.restore()
  }
  function caption(){
    if(!awake())return '';
    const s=run.rsi;
    const role=s.full?t('∞ Full RSI','∞ Autoamélioration complète'):s.depth?t('New pupil','Nouvel élève'):t('First pupil','Premier élève');
    return role+' · '+(s.last===null?t('In training','En formation'):'+'+s.last+' ★')
  }
  const lesson=()=>t('Your pupil taught a better pilot.','Ton élève a formé un meilleur pilote.');
  function book(){
    if(!run?.rsi)return '';
    const s=run.rsi;
    const ops={fan:t('Fan','Éventail'),wings:t('Wings','Ailes'),curl:t('Curl','Spirale'),splice:t('Splice','Greffe')};
    const xy=p=>[Math.round(45+p.x*158),Math.round(45+p.y*158)].join(',');
    const outline='<svg width="78" height="78" viewBox="0 0 90 90" style="float:right" aria-hidden="true"><polygon points="'+s.path.map(xy).join(' ')+'" fill="#60ffc029" stroke="#7bffcc" stroke-width="2"/>'+s.path.map(p=>'<circle cx="'+xy(p).split(',')[0]+'" cy="'+xy(p).split(',')[1]+'" r="2" fill="#fff699"/>').join('')+'</svg>';
    return '<h3>'+t('Pupil lineage','Lignée des élèves')+' · '+(s.depth+1)+'</h3>'+outline+
      '<p><b style="color:#8affdb">'+(s.full?t('∞ Full RSI · A pupil taught a pupil','∞ Autoamélioration complète · Ton élève a formé son élève'):t('Pass the lesson on','Transmets ton savoir'))+'</b><br>'+
      t('Upgrades accepted','Améliorations retenues')+' · '+s.depth+' &nbsp; ★ '+s.hits+' '+t('gathered in flight','en vol')+'</p><p>'+
      t('Your loop trains a pupil. The green trail sweeps up stars. A catch and a funded upgrade let the pupil try new shapes. It also learns which changes to try first. Two better pupils in succession and a catch by the second unlock full recursive self-improvement in this game.',
      'Ta boucle forme un élève. Sa traînée verte ramasse des étoiles. Après une prise et un réinvestissement, il essaie de nouvelles formes et apprend quels changements privilégier. Quand deux élèves ont surpassé leur maître et que le deuxième réussit une prise, la boucle d’autoamélioration est complète dans le jeu.')+'</p>'+
      (s.history.length?'<div class="graph">'+t('Trials · stars on 12 unseen boards','Essais · étoiles sur 12 parcours inédits')+'<br>'+
       s.history.slice().reverse().map(r=>'<div style="padding-top:5px;color:'+(r.accepted?'#97ffe4':'#ffc095')+'">'+t('Gen ','Gén. ')+r.round+' · '+ops[r.method]+' · '+r.before+' → '+r.after+' / 384 · '+(r.accepted?t('Adopted','Adoptée'):t('Parent kept','Parent conservé'))+'</div>').join('')+'</div>':'')+
      '<p class="small">'+t('Each new shape has to outperform its parent in training and on unseen trials. Compute, instruments and research fund more tries. Trials pay nothing. Turn off echoes above to pause the school.',
      'Il faut battre le parent à l’entraînement et sur des parcours inédits pour le remplacer. Le calcul, les instruments et la recherche permettent plus d’essais. Les essais ne rapportent rien. Désactive les échos ci-dessus pour suspendre les leçons.')+'</p>'
  }
  return {restore,tick,paint,caption,lesson,book}
})();
