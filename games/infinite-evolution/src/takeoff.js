// First Flight. Guidance produces ordinary waypoints only. Flight physics, field
// work, loop closure, proof, settlement and memory are shared with open play.
const Takeoff=(()=>{
  const button=$('flyNow'),root=document.documentElement;
  let bend=null,method=media('(pointer: coarse)')?'touch':'both',journey=null,half=false,flying=false,
      perch=null,oldKey='';
  const first=()=>arcade&&model?.round===1;
  const orbit=()=>first()&&!phase&&done.length>0&&!run.loops;
  const touch=()=>method==='touch',pad=()=>method==='pad',keys=()=>method==='keys';
  function reset(){bend=null;journey=null;flying=half=false;perch=null;oldKey=''}
  function input(kind){
    if(method===kind)return;
    method=kind;
    if(phase===5){const tip=$('fork').querySelector('.tapnow');if(tip)tip.textContent=pick()}
    if(model&&run)hud()
  }
  document.addEventListener('pointerdown',ev=>input(ev.pointerType==='touch'?'touch':'mouse'),true);
  document.addEventListener('keydown',ev=>{
    if(!ev.altKey&&!ev.ctrlKey&&!ev.metaKey)input('keys')
  },true);
  // Keep the circle on the crossing of the two rails, where a sweep can take
  // multiple real stars. Approach direction determines the start of the turn.
  const designRadius=()=>min(.152*unit,.278*arcBounds.w,.32*arcBounds.h);
  function design(){
    const c=foePixel({x:.5,y:.5}),R=designRadius();
    const start=Math.atan2(py-c.y,px-c.x);
    const dir=(py<c.y?1:-1)*(px<c.x?1:-1);
    return Array.from({length:49},(_,j)=>{
      const a=start+dir*j*TAU/48;
      return {x:c.x+R*cos(a),y:c.y+R*sin(a)}
    })
  }
  function trail(){return journey||(journey=design())}
  function lit(a,target){
    if(orbit()){
      const c=foePixel({x:.5,y:.5});
      return hypot(a.x-c.x,a.y-c.y)<.17*unit
    }
    return !!target&&dist(a)+hypot(a.x-target.x,a.y-target.y)<dist(target)+unit*.052
  }
  function guide(){
    if(!first()||phase>=4||page)return false;
    canvas.focus({preventScroll:true});unlock();
    if(flying&&aim)return true;
    if(orbit()){
      if(half&&!perch)reset();
      const q=trail(),leg=half?q.slice(25):q.slice(0,25);
      go(leg[0]);pen.push(...leg.slice(1));
      perch=leg.at(-1);flying=true;hud();return true
    }
    const a=nextTarget();if(a)directed(a);
    return !!a
  }
  button.addEventListener('click',()=>{if(!page)guide()});
  // Pull the gold launch key sideways before release. This bends only the
  // unflown half. Pointer, stick and freehand routes share the crossing test.
  function sculpt(value){
    if(!orbit()||flying)return;
    const pts=trail(),at=half?24:0,c=foePixel({x:.5,y:.5});
    const ref=designRadius();
    for(let i=1;i<24;i++){
      const q=pts[at+i],dx=q.x-c.x,dy=q.y-c.y;
      const f=ref*(1+clamp(-.50,value,.51)*sin(PI*i/24))/max(1,hypot(dx,dy));
      q.x=c.x+dx*f;q.y=c.y+dy*f
    }
  }
  button.addEventListener('pointerdown',ev=>{
    if(!orbit()||flying)return;
    bend={x:ev.clientX,id:ev.pointerId};try{button.setPointerCapture(ev.pointerId)}catch{}
  });
  button.addEventListener('pointermove',ev=>{
    if(bend&&ev.pointerId===bend.id&&ev.buttons)sculpt((ev.clientX-bend.x)/max(68,unit*.22))
  });
  for(const k of ['pointercancel','pointerup','lostpointercapture'])button.addEventListener(k,()=>bend=null);
  document.addEventListener('keydown',ev=>{
    if(!page&&!ev.metaKey&&!ev.altKey&&!ev.ctrlKey&&orbit()&&['[',']'].includes(ev.key)){
      ev.preventDefault();sculpt(ev.key==='['?-.4:.43)
    }
  });
  function hit(p){
    if(!orbit())return false;
    const q=trail()[half?0:24];
    if(hypot(q.x-p.x,q.y-p.y)<max(23,32*u))return guide();
    // Free strokes override assisted steering, even halfway through a loop.
    if(flying||half)reset();
    return false
  }
  // A free half-turn counts too. Match actual flight points, including arcs
  // drawn away from the guide. The closing leg lands on the real entry.
  function traced(){
    if(!journey||historyPath.length<5||flying||half)return;
    const c=foePixel({x:.5,y:.5}),r=designRadius();
    if(hypot(px-c.x,py-c.y)<r*.56||hypot(px-c.x,py-c.y)>r*1.63)return;
    let a=Math.atan2(py-c.y,px-c.x),sweep=0;
    for(let j=historyPath.length-1;j>=0;j--){
      const p=historyPath[j],x=p.x-c.x,y=p.y-c.y,d=hypot(x,y);
      if(d<r*.38||d>r*1.58)break;
      const b=Math.atan2(y,x),turn=Math.atan2(sin(a-b),cos(a-b));
      sweep+=turn;a=b;
      if(abs(sweep)<2.68)continue;
      const from=Math.atan2(py-c.y,px-c.x),remaining=Math.sign(sweep)*TAU-sweep;
      for(let i=0;i<=24;i++){
        const f=i/24,k=from+remaining*f,z=r+(d-r)*f;
        journey[24+i]={x:c.x+z*cos(k),y:c.y+z*sin(k)}
      }
      journey[0]={x:p.x,y:p.y};perch={x:px,y:py};half=true;
      smile=.5;ping('awake');burst(px,py,'#ff98e5',10);return
    }
  }
  function step(){
    if(!first()||phase>=4)return;
    if(orbit()){
      traced();
      if(flying&&!aim){
        if(!half&&perch&&dist(perch)<unit*.035){
          half=true;flying=false;smile=.4;ping('awake');burst(px,py,'#ff98e5',10)
        }else reset()
      }else if(half&&!flying&&perch&&dist(perch)>.075*unit&&dist(trail()[0])>designRadius()*1.85)reset()
    }else if(journey)reset();
    const key=phase+'/'+done.length+'/'+run.loops+'/'+run.armor+'/'+(hurt>0)+'/'+half+'/'+flying+'/'+charged();
    if(key!==oldKey){oldKey=key;hud()}
  }
  function hud(){
    const intro=first()&&phase<4,second=arcade&&model.round===2&&phase===0&&run?.memory&&!casting;
    root.classList.toggle('takeoff',intro);
    root.classList.toggle('lessonEcho',!!(second&&FlightSchool.ready()));
    button.hidden=!intro;
    if(second){
      if(FlightSchool.ready()){
        msg('goal',t('Try your loop again!','Relance ta boucle !'));
        const aim=nextTarget();
        const name=aim?.kind==='idea'?fieldName(garden.beds[plotIndex(aim)].kind):t('garden','jardin');
        msg('clue',t('Luma learned it! Target · ','Luma l’a apprise ! Cible · ')+name);
        msg('controls',pad()?t('Y · Send an echo','Y · Envoie un écho'):touch()?t('Tap Echo to grow a seed from afar','Touche Écho pour faire éclore une graine à distance'):t('Press E or click Echo to send your loop','Appuie sur E ou clique sur Écho pour lancer ta boucle'))
      }else if(run.memory.spent)msg('controls',t('Your echo flew! Pick three gardens in all.','Ton écho a volé ! Fais fleurir trois jardins en tout.'))
    }
    if(!intro){
      if(model.round>1&&!casting&&!phase&&!page&&(!second||!FlightSchool.ready())){
        const k=Econ.affinity(e);
        if(k!=null&&recipe()[k]===0&&fieldSlots()===garden.spent)
          msg('controls',t('↑ Power your upgrade · ','↑ Active ton amélioration · ')+fieldName(k)+t('    ★ Buyer demand','    ★ Demande'))
      }
      return
    }
    const use=pad()?'A':t('Enter','Entrée'),select=keys()||pad();
    const goTo=(en,qc)=>select?use+' · '+t(en,qc):t(en,qc);
    const firstLeg=!done.length;
    let goal,clue,label;
    if(orbit()){
      goal=half?t('Close the loop!','Ferme la boucle !'):t('Circle the stars','Encercle les étoiles');
            clue=half?t('Cross your trail to catch them all.','Recoupe ta traînée pour tout attraper.'):
        select?t('Follow the pink arc.','Suis l’arc rose.'):t('Trace the pink ring or use the button.','Trace le cercle rose ou utilise le bouton.');
      if(half&&!flying&&!select)clue=t('Follow the pink arc back or tap Close my loop.','Reviens par l’arc rose ou touche Fermer ma boucle.');
      label=goTo(half?'Close my loop':'Fly a half circle',half?'Fermer ma boucle':'Tracer un demi-cercle');
      if(flying){label=t('Watch my trail…','Suis ma traînée…');clue=t('Every star inside will power the lab.','Chaque étoile à l’intérieur alimente le labo.')}
    }else if(!phase){
      goal=firstLeg?t('Catch the star!','Attrape l’étoile !'):run.loops&&done.length===1?t('Loop caught!','Boucle réussie !'):t('One more seed!','Encore une graine !');
      clue=firstLeg?touch()?t('Tap the glowing star to fly.','Touche l’étoile qui brille pour voler.'):
        keys()?t('Steer with arrows or press Enter.','Utilise les flèches ou appuie sur Entrée.'):
        pad()?t('Left stick to fly · A to follow','Manche gauche pour voler · A pour suivre'):
        t('Click the glowing star or use the arrows.','Clique sur l’étoile qui brille ou utilise les flèches.'):
        (run.loops&&done.length===1?t('Fly to two more seeds to wake the lab.','Fais éclore deux autres graines pour réveiller le labo.'):t('Three blooms wake the lab.','Trois fleurs réveillent le labo.'));
      label=firstLeg?goTo('Fly with Luma','Voler avec Luma'):goTo('Catch seed '+(done.length+1)+'/3','Cueillir la graine '+(done.length+1)+'/3')
    }else if(phase===1&&!charged()){
      goal=t('Power the lab','Alimente le labo');
      clue=run.power+' / '+starGoal()+t(' stars · Fly along the light',' étoiles · Suis la lumière');
      label=goTo('Catch a star','Attraper une étoile')
    }else if(phase===1){
      goal=t('Wake the lab','Réveille le labo');clue=t('Fly to the blue lab to invent.','Vole vers le labo bleu pour inventer.');label=goTo('Invent','Inventer')
    }else if(phase===2){
      goal=t('Prove it works','Fais tes preuves');clue=model.name+t(' · Fly to the violet crystal',' · Vise le cristal violet');label=goTo('Verify','Vérifier')
    }else{
      goal=t('Deliver at Ω','Livre au portail Ω');clue=t('It works! Your buyer is waiting.','Ça marche ! Ton client t’attend.');label=goTo('Deliver & earn','Livrer et encaisser')
    }
    if(run.armor<3&&phase<2&&!orbit()&&hurt>0)clue=pad()?t('B to dash through red rivals','B pour foncer sur les rivaux rouges'):touch()?t('Tap Dash to clear a rival','Touche Élan pour chasser un rival'):t('Space to dash through red rivals','Espace pour foncer sur les rivaux rouges');
    const set=(k,v)=>{if($(k).textContent!==v)msg(k,v)};
    set('goal',goal);set('clue',clue);set('controls',clue);
    set('flyNow',label+(!select&&!touch()&&!flying?'   ↵':''));
    button.classList.toggle('rose',orbit());button.classList.toggle('moving',flying);
    if(!practice&&!daily)set('gen',t('✦   First flight   ✦','✦   Premier vol   ✦'))
  }
  // A pair of pixel comets traces the infinity sign when a loop ignites.
  // It is a consequence of the sweep, never a source of stars or value.
  function flourish(z){
    const l=zaps.at(-1);if(!l||low||!l.path.length)return;
    const progress=clamp(0,(clock-l.t)/.76,1);
    if(progress>=1)return;
    const x=l.path.reduce((n,v)=>n+v.x,0)/l.path.length,y=l.path.reduce((n,v)=>n+v.y,0)/l.path.length;
    const rr=unit*(.069+.154*Math.sqrt(progress));
    ctx.save();
    for(const sign of [-1,1]){
      const c=sign>0?'#ffdf63':'#72fff9';
      for(let j=0;j<27;j++){
        const p=progress*1.14-j*.015;if(p<0)continue;
        const X=x+rr*sin(p*TAU)*sign,Y=y-rr*.41*sin(2*p*TAU);
        ctx.globalAlpha=(1-j/27)*min(1,(1-progress)*4);
        if(j===0){orb(X,Y,26*u,c,.85);twinkle(X,Y,max(6,11*u),'#ffffec')}
        const size=max(2,(8-j*.24)*u);
        ctx.fillStyle=j<3?'#fffae3':c;ctx.fillRect(Math.round(X-size*.5),Math.round(Y-size*.5),size,size)
      }
    }
    ctx.restore()
  }
  function paint(z){
    flourish(z);
    if(model.round===2&&!phase&&!casting&&FlightSchool.ready()){
      const a=nextTarget();
      if(a){
        const y=a.y-max(36,63*u),Y=y<(narrow?162:short?78:128)?a.y+max(54,77*u):y;
        tag(a.x,Y,t('Echo','Écho')+(y===Y?' ↓':' ↑'),'#ffbdf4',true,16)
      }
    }
    if(!first()||phase>=4)return;
    const ring=orbit(),a=ring?null:nextTarget();if(!ring&&!a)return;
    const q=ring?trail():null,target=ring?q[half?0:24]:a;
    const gold=ring?'#ff8bde':a.col||'#ffda5f';
    ctx.save();ctx.lineCap='round';
    if(ring){
      // A miniature pilot travels the next arc. In low motion the arrows remain.
      const start=half?24:0;
      for(let j=0;j<48;j++){
        const p=q[j],b=q[j+1];
        const future=half?j>=24:j<24;
        line(p.x,p.y,b.x,b.y,'#240c4eac',6*u);
        if(future||j%2===0)line(p.x,p.y,b.x,b.y,future?'#ff95e3':'#c481ff99',future?3.6*u:2*u);
        if(future&&j%4===1)twinkle(p.x,p.y,5*u,'#fff2c9')
      }
      if(!flying){
        const pos=q[start+(low?12:Math.floor(z*15)%24)];
        ctx.save();ctx.globalAlpha=.86;orb(pos.x,pos.y,31*u,'#ff78d9',.86);
        sprite('echo',pos.x,pos.y,22*u,z,1);ctx.restore()
      }
    }
    // Dark halo, moving gold chevrons and a faceted destination beacon.
    const r=ring?max(17,u*21):max(26,(a.kind==='mote'?24:a.kind==='idea'?48:58)*u);
    const x=target.x,y=target.y;
    if(ring){
      orb(x,y,r*2,gold,.79);circle(x,y,r,'#fff7c9',3*u);
      ctx.fillStyle='#391641';ctx.beginPath();ctx.arc(x,y,r-2,0,TAU);ctx.fill();
      twinkle(x,y,r*.71,'#fff3ae')
    }
    for(let j=0;j<4;j++){
      if(!ring&&j===1)continue; // Leave the station caption clear.
      const k=j*PI/2+(ring?PI/4:0);
      ctx.save();ctx.translate(x,y);ctx.rotate(k);
      const rr=r+8*u+(low?0:3*u*sin(z*5));
      for(const [width,c] of [[9,'#25103e'],[5,gold],[2,'#ffffec']]){
        for(const dir of [-1,1])line(rr+u*7,dir*u*8,rr,0,c,max(1,width*u))
      }
      ctx.restore()
    }
    if(!ring&&!done.length&&target.kind==='idea'){
      tag(x,y+r+max(17,26*u),pad()?'A':keys()?t('Enter','Entrée'):touch()?t('Tap me!','Touche-moi !'):t('Click me!','Clique ici !'),'#ffed91',true,16)
    }
    if(!ring&&dist(target)>r+55*u){
      const f=low?.52:.24+.46*(z*1.23%1);
      const X=px+(x-px)*f,Y=py+(y-py)*f;
      orb(X,Y,18*u,gold,.57);twinkle(X,Y,10*u,'#fffecc')
    }
    ctx.restore()
  }
  function svg(){
    if(!orbit())return '';
    const q=trail(),a=q[half?0:24];
    return '<polyline points="'+q.map(b=>b.x+','+b.y).join(' ')+'" fill="none" stroke="#ff99ec" stroke-width="4" stroke-dasharray="7 4"/><circle cx="'+a.x+'" cy="'+a.y+'" r="14" stroke="white" stroke-width="3" fill="#cb388c"/>'
  }
  function pick(){
    return pad()?t('Choose with ← → · A to fly','Choisis avec ← → · A pour voler'):
      touch()?t('Tap one card to fly again','Touche une carte pour repartir'):
      keys()?t('Press 1, 2 or 3 to fly again','Appuie sur 1, 2 ou 3 pour repartir'):
      t('Click one card or press 1, 2 or 3','Clique sur une carte ou appuie sur 1, 2 ou 3')
  }
  const launching=()=>first()&&flying&&!half&&pen.length>=24;
  return {first,pick,touch,orbit,launching,lit,reset,guide,hit,step,input,hud,paint,svg}
})();
