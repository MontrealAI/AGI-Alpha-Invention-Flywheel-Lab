// Infinite Evolution Arcade. Normalized tracks, foes and loop memory are saved with
// this flight. Only the delivery function may submit a verified order to Econ.
let run=null, sparks=[],rails=[],tracks=null,zaps=[],arcBounds,historyPath=[],ghostPath=[],lastMeter='',autoBoss=false;
const foePixel=(a)=>({x:arcBounds.l+a.x*arcBounds.w,y:arcBounds.t+a.y*arcBounds.h});
const fromField=(a)=>({x:(a.x-arcBounds.l)/arcBounds.w,y:(a.y-arcBounds.t)/arcBounds.h});
const lumaPt=()=>({x:px,y:py});
const starGoal=()=>min(33,12+2*(model.round-1)+model.stage);
const chargeOK=()=>run.power>=starGoal();
const charged=()=>chargeOK()&&run.crown<=0&&!Living.needs();
function prepareRun(f){
  const old=run?.id===e.seed+'-'+(model.round-1)?run:null;
  const prev=old?.capture?.length?old.capture:old?.echo||[];
  const pack=Foes.wave(e.seed,model.round,model.stage);
  const legacy=f&&!f.weave&&f.phase>1;
  run={id:model.id,pack,gone:[],power:legacy?starGoal():0,streak:0,record:0,last:-5,armor:3,comet:0,
    loops:0,crown:!legacy&&model.round%4===0?1+Number(model.round>=12):0,ban:{},justClosed:-1,
    route:[],capture:[],echo:model.round>1?prev:[],ghost:0,ghostDone:false,bestArea:0};
  const q=f?.weave,curve=a=>Array.isArray(a)&&a.length<440&&a.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&abs(p.x)<4&&abs(p.y)<4);
  const fighter=(a,i)=>a?.kind===pack[i].kind&&a.i===i&&a.x>=0&&a.x<=1&&a.y>=0&&a.y<=1&&
    [a.x,a.y,a.vx,a.vy,a.warning,a.tx,a.ty,a.phase,a.wait,a.rest].every(Number.isFinite)&&
    (a.kind!=='mimic'||(Array.isArray(a.trail)&&a.trail.length<=7&&a.trail.every(b=>Array.isArray(b)&&b.length===2&&b.every(Number.isFinite))))&&
    (!a.bow||curve(a.bow)&&a.bow.length<=12);
  if(q&&q.id===model.id&&Array.isArray(q.pack)&&q.pack.length===pack.length&&q.pack.every(fighter)&&
    Array.isArray(q.gone)&&q.gone.length<=110&&q.gone.every(i=>Number.isInteger(i)&&i>=0&&i<110)&&
    new Set(q.gone).size===q.gone.length&&q.ban&&typeof q.ban==='object'&&Object.values(q.ban).every(Number.isFinite)&&
    curve(q.route)&&curve(q.capture)&&curve(q.echo)&&q.armor>0&&q.armor<=3&&q.crown<=2&&
    [q.power,q.loops,q.crown,q.armor,q.streak,q.record].every(n=>Number.isSafeInteger(n)&&n>=0)){
      run=q;
      // Older saves predate the three distinct crown patterns.
      for(const a of run.pack)if(a.kind==='titan')a.mask=pack[a.i].mask
    }
  if(typeof FlightSchool!=='undefined')FlightSchool.init(old,q);
  Living.init(old,q);
  if(typeof Pupil!=='undefined'&&(!run.life.lead||run===q))Pupil.restore(old,q);
  zaps=[];lastMeter='';autoBoss=false;historyPath=[];ghostPath=[];
}
function layTracks(first){
  const r=model.round, o=model.stage, S=short;
  // Five garden positions, three devices and a freely flyable knot of light.
  const l=narrow?.087*w:w*.079, top=narrow?max(134,.203*h):S?max(69,.20*h):max(126,h*.19);
  const bottom=narrow?h-max(125,h*.197):S?h-max(56,h*.184):h-max(139,h*.196);
  arcBounds={l,t:top,w:w-l*2,h:max(126,bottom-top)};
  const pt=(x,y)=>foePixel({x,y});
  const shape=narrow?
   [[.50,.42],[.12,.245],[.48,.064],[.88,.255],[.84,.526],[.51,.88],[.118,.68],[.48,.64]]:
   [[.222,.48],[.325,.113],[.665,.113],[.765,.485],[.927,.49],[.676,.871],[.312,.871],[.085,.852]];
  const order=[0,1,2,3,7],rot=r===1?0:(Math.floor((r-1)/2)+o*2+e.seed%5)%5;
  const assign=(a,idx)=>Object.assign(a,pt(...shape[idx]));
  leaves.forEach((a,i)=>assign(a,order[(i+rot)%5]));
  if(r===1)Object.assign(leaves[0],narrow?pt(.62,.453):pt(.362,.49));
  towers.forEach((a,i)=>assign(a,4+(i+(r===1?0:(e.seed+r)%3))%3));
  if(r>1)boosts.forEach((a,i)=>Object.assign(a,pt(...(narrow?[[.884,.79],[.115,.45],[.50,.27]]:[[.451,.51],[.55,.766],[.096,.17]])[(r+i)%3])));
  if(first){const p=r===1?(narrow?pt(.21,.48):pt(.157,.51)):narrow?pt(.17,.47):pt(.067,.50);px=p.x;py=p.y;flip=1}
  archive.x=leaves[1].x;archive.y=leaves[1].y;
  if(hypot(archive.x-towers[2].x,archive.y-towers[2].y)<.25*unit)Object.assign(archive,pt(.49,.46));
  tracks=null;rails=[];sparks=[];
  const theme=(r-1)%4;
  // Star IDs stay the same on rotation. Curve samples also drive the light rails.
  const point=(a,k)=>{
    const radius=k?.89:1;
    let x=.5+radius*.472*cos(a),y=.5+radius*.415*sin(2*a);
    if(theme===1){y=.5+radius*(.386*sin(3*a)+.059*cos(a));}
    if(theme===2){x=.5+radius*.47*sin(a*2);y=.5+radius*.42*cos(a)}
    if(theme===3){x=.5+.46*cos(a)*(.84+.16*cos(4*a));y=.5+.425*sin(a)*(.84+.16*cos(4*a))}
    if(k){x=.5+.35*cos(a+.46);y=.5+.39*sin(a+.46);if(theme===3)y=.5+.30*sin(3*a+.46)}
    return narrow?pt(y,x):pt(x,y)
  };
  for(let k=0;k<2;k++){
    const path=Array.from({length:241},(_,i)=>point(TAU*i/240,k));rails.push(path);
    const n=k?38:72;
    for(let j=0;j<n;j++){
      const q=point(TAU*(j+.23)/n,k);
      const idx=sparks.length;
      sparks.push({...q,idx,kind:'mote',id:'mote'+idx,col:'#ffdc50',
        special:!k&&(j===8||j===44),alive:!run.gone.includes(idx)&&!run.life.stolen.includes(idx)})
    }
  }
  ghostPath=run.echo.map(foePixel);historyPath=run.route.map(foePixel);
  if(run.memory?.mode==='off')run.ghostDone=true;
  autoBoss=false;
}
function nextCharge(){
  if(Living.needs())return Living.heart();
  if(!chargeOK())return closest(sparks.filter(a=>a.alive));
  const b=run.pack.find(a=>a.kind==='titan');
  if(b)return {...foePixel(b),id:'crown',col:'#ff7871',kind:'boss',boss:true};
  return towers[0]
}
function hitStar(a,link=false){
  if(!a.alive)return;
  a.alive=false;run.gone.push(a.idx);run.power++;
  run.streak=clock-run.last<.32?run.streak+1:1;run.last=clock;
  run.record=max(run.record,run.streak);
  if(a.special||run.streak%18===0){
    run.comet=clock+1.54;cool=0;ping('blaze',0,a.x/w);
    float(a,t('Blaze!','Flamme !'));burst(a.x,a.y,'#59fcff',12)
  }
  if(!link){burst(a.x,a.y,a.special?'#7cffff':'#ffe55e',5);ping('spark',run.streak,a.x/w)}
  if(run.power===starGoal()){
    smile=.4;burst(a.x,a.y,'#ffd953',20);ping('lab');
    if(phase===1)sync()
  }
}
function shiftImpact(a,p){
  if((run.ban[a.i]||0)>clock)return;
  if(a.kind==='titan'){
    if(!run.crown)return;
    run.crown--;run.ban[a.i]=clock+.7;immune=max(immune,1);autoBoss=false;
    float(p,run.crown?t('Strike again!','Encore !'):t('Crown broken!','Couronne brisée !'));
    if(!run.crown){burst(p.x,p.y,'#ffcd44',50);flash=.38;sync()}
  }else run.ban[a.i]=clock+2.25;
  parries++;cool=0;burst(p.x,p.y,'#bbfbf7',19);ping(a.kind==='titan'&&!run.crown?'crown':'parry',0,p.x/w)
}
function withinLoop(p,points){
  let yes=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i],b=points[j];
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes
  }
  return yes
}
function ignite(path,echo=false){
  const inside=a=>withinLoop(a,path);
  const n=run.power,g=done.length,blocks=parries;
  for(const a of sparks)if(a.alive&&inside(a))hitStar(a,true);
  for(const a of run.pack){
    const p=foePixel(a);
    if(inside(p)&&(!echo||a.kind!=='titan'))shiftImpact(a,p)
  }
  for(const a of leaves)if(!phase&&relevant(a)&&inside(a))collect(a,echo);
  zaps.push({path,t:clock,echo});if(!echo)immune=max(immune,.32);cool=0;
  if(!echo){
    run.loops++;run.justClosed=clock+.35;run.comet=max(run.comet,clock+.52);
    run.capture=path.map(fromField);
    if(run.memory){
      const card=FlightSchool.sample(path,run.power-n+6*(done.length-g)+4*(parries-blocks));
      Living.learn(card,path,{stars:run.power-n,seeds:done.length-g,blocks:parries-blocks,paired:false})
    }
    if(phase===1&&charged()&&inside(towers[0]))collect(towers[0])
  }
  ping(echo?'echo':'loop',0,path[0].x/w);float(path[0],(echo?t('Echo','Écho'):t('Loop','Boucle'))+(run.power===n?' ✦':'  +'+(run.power-n)+' ★'));
  burst(path[0].x,path[0].y,'#92fcff',17);save()
}
function weaveTrail(){
  // A guided lesson starts at the ring. The flight to its entry may cut across
  // the demonstration circle. Freehand routes always keep their own history.
  if(typeof Takeoff!=='undefined'&&Takeoff.launching()){historyPath=[];run.route=[];return}
  const end={...lumaPt(),at:clock},last=historyPath.at(-1),spacing=max(4,unit*.012);
  if(last&&dist(last)<spacing)return;
  const trim=2.05+.50*e.levels.mind/(e.levels.mind+2);
  let len=0,area=0;
  for(let j=historyPath.length-1;j>=0;j--){
    const a=historyPath[j],b=historyPath[j+1]||end;
    len+=hypot(a.x-b.x,a.y-b.y);
    area+=(a.x-px)*(b.y-py)-(b.x-px)*(a.y-py);
    if(len>trim*unit){historyPath.splice(0,j+1);run.route.splice(0,j+1);break}
    if(len>.21*unit&&abs(area)>.0056*unit*unit&&j<historyPath.length-3){
      const k=Living.cross(a,b,last,end);
      if(k&&abs(area-((a.x-px)*(k.y-py)-(k.x-px)*(a.y-py)))>.0056*unit*unit){const loop=[{...k,at:a.at},...historyPath.slice(j+1),k];historyPath=[];run.route=[];ignite(loop);break}
    }
    if(len>unit*.285&&abs(area)>.009*unit*unit&&dist(a)<max(13,unit*.046)){
      const loop=historyPath.slice(j).concat(end);historyPath=[];run.route=[];ignite(loop);break
    }
  }
  historyPath.push(end);run.route.push(fromField(end))
}
function weaveStep(dt){
  if(phase>=4)return;
  const p=fromField(lumaPt()),R=arcBounds;
  if(run.memory)FlightSchool.observe(p);
  Foes.advance(run.pack,dt,clock,{...p,vx:vx/R.w,vy:vy/R.h},R.w/R.h,model.round,model.stage,run.memory?.heat,run.ban,run.crown);
  zaps=zaps.filter(a=>clock-a.t<.76);
  if(ghostPath.length&&!run.ghostDone){
    run.ghost+=dt*(.82+.25*e.levels.compute/(1+e.levels.compute));
    if(run.ghost>=1){run.ghostDone=true;ignite(ghostPath,true)}
  }
  if(run.memory?.volley.length)FlightSchool.tick(dt);
  if(run.rsi&&!run.life.lead)Pupil.tick();
  Living.tick(dt);weaveTrail();
  const sweep=fieldReach()*(rush>0?1.08:.61);
  for(const a of sparks)if(a.alive&&dist(a)<sweep)hitStar(a);
  for(const a of run.pack){
    const boss=a.kind==='titan',p=foePixel(a);
    if(boss&&!run.crown||(run.ban[a.i]||0)>clock)continue;
    if(Living.dawn()||Takeoff.orbit())continue;
    if(a.warning&&a.warning<=.001+dt/a.wind+1e-8)ping(boss?'boss':'warn',0,p.x/w);
    const d=dist(p);
    if(boss&&autoBoss&&phase===1&&chargeOK()){
      aim={...p};if(d<unit*.205&&cool<=0)dash()
    }
    if(d>(boss?54:38)*u)continue;
    // In the teaching sky, give a stopped pilot time to read the next cue.
    if(model.round===1&&!aim&&hypot(vx,vy)<.04*unit)continue;
    if(rush>0||run.comet>clock||(!boss&&e.orbit?.active)){shiftImpact(a,p);continue}
    if((run.ban[a.i]||-1)+.34>clock||immune>0||sheltered(px,py)||e.orbit?.active&&!boss)continue;
    hits++;hurt=.32;immune=1.55;streak=0;run.streak=0;run.ban[a.i]=clock+1.7;
    const shielded=hits<=e.levels.shield+(bonus==='security'?2:0);
    if(!shielded&&--run.armor===0){
      run.armor=3;immune=2.4;cool=0;
      // Recovery costs time and intact-delivery bonuses. Never erase a paid order.
      if(phase===0||phase===1){
        const remove=min(8,run.power);
        for(let j=0;j<remove;j++){const b=sparks[run.gone.pop()];if(b)b.alive=true}
        run.power-=remove;sync()
      }else if(phase===3){phase=2;blocked=false;garden.gear[1]=0;sync()}
      float(p,t('Reboot!','Redémarrage !'))
    }else float(p,shielded?t('Shielded','Bouclier'):t('Hit!','Choc !'));
    burst(px,py,'#ff6680',23);ping('hit');save();break
  }
  const key=[run.power,run.armor,run.crown,run.life.seal,phase,run.comet>clock,!!run.loops,run.streak>3&&clock-run.last<.32].join();
  if(lastMeter!==key){lastMeter=key;arcadeHud()}
}
function drawTracks(z){
  if(Living.dawn())return;
  if(!tracks){
    const layer=document.createElement('canvas');layer.width=canvas.width;layer.height=canvas.height;
    const c=layer.getContext('2d');c.scale(ratio,ratio);c.lineCap='round';c.lineJoin='round';
    for(const [j,path] of rails.entries()){
      c.beginPath();for(const p of path)c.lineTo(p.x,p.y);c.closePath();
      for(const [d,col] of [[32,'#0b06385c'],[25,'#6948df68'],[22,j?'#5bb6f3ab':'#cc9fffbc'],[18,'#180956'],[12,'#442287'],[8,'#251759'],[2,j?'#79eaff86':'#a274ff8d']]){
        c.lineWidth=max(1,d*u);c.strokeStyle=col;c.stroke()
      }
    }
    tracks=layer
  }
  const learning=typeof Takeoff!=="undefined"&&Takeoff.first()&&!phase;
  ctx.save();ctx.globalAlpha=phase>=4?.16:phase>0?.59:learning?.38:.81;
  ctx.drawImage(tracks,0,0,w,h);ctx.restore();
  if(phase>=4)return;
  for(const path of rails){
    for(let i=0;i<12;i++){
      const k=Math.floor((i*20+z*35)%240),a=path[k],b=path[(k+1)%240];
      line(a.x,a.y,b.x,b.y,'#c795ffab',max(1,2.5*u))
    }
  }
  ctx.save();ctx.imageSmoothingEnabled=false;
  const target=learning&&nextTarget();
  for(const a of sparks)if(a.alive){
    if(learning)ctx.globalAlpha=Takeoff.lit(a,target)?1:.37;
    const pulse=(a.idx+Math.floor(z*10))%13===0;
    const rad=Math.round(max(a.special?10:4,u*(a.special?19:pulse?11:8)));
    if(a.special)orb(a.x,a.y,rad*2,'#69eaff',.93);
    ctx.drawImage(rivalSprite(a.special?'battery':'spark',Math.floor(z*6+a.idx)%4),Math.round(a.x-rad),Math.round(a.y-rad),2*rad,2*rad)
  }
  ctx.restore();
  const trace=(path,c,width)=>{
    if(path.length<2)return;
    ctx.lineWidth=width;ctx.strokeStyle=c;ctx.beginPath();for(const p of path)ctx.lineTo(p.x,p.y);ctx.stroke()
  };
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  if(pen.length&&aim){
    ctx.setLineDash([5*u,7*u]);trace([lumaPt(),aim,...pen],'#fff6c2',max(2,3*u));ctx.setLineDash([]);
    const p=pen.at(-1);circle(p.x,p.y,11*u,'#ffe672',2*u)
  }
  if(run.memory)FlightSchool.paint(z,trace);
  if(run.rsi&&!run.life.lead)Pupil.paint(z,trace);
  if(ghostPath.length&&!run.ghostDone){
    const n=Math.min(ghostPath.length-1,Math.floor(run.ghost*ghostPath.length));
    trace(ghostPath.slice(0,n+1),'#58fff5',max(2,u*4));
    const p=ghostPath[n];if(p){ctx.globalAlpha=.85;sprite('echo',p.x,p.y,29*u,z);ctx.globalAlpha=1}
  }
  const fire=run.comet>clock,top=fire?'#ffff89':'#dbfffe';
  if(historyPath.length){
    trace(historyPath,fire?'#f65b165a':'#b333fd78',max(7,16*u));
    trace(historyPath,fire?'#ffaf39':'#7860ff',max(4,7*u));
    trace(historyPath,top,max(1.7,3*u));
    const a=historyPath[0];twinkle(a.x,a.y,9*u,top);
    if(historyPath.length>24)circle(a.x,a.y,16*u,'#fff4ac',2*u);
    for(let i=0;i<historyPath.length;i+=7){const p=historyPath[i];ctx.fillStyle='#fff';ctx.fillRect(p.x-u*2,p.y-u*2,4*u,4*u)}
  }
  for(const a of zaps){
    const b=max(0,1-(clock-a.t)/.76);
    ctx.globalAlpha=b;trace(a.path,a.echo?'#75faff':'#fff199',max(2,b*10*u));
    ctx.globalAlpha=b*.36;ctx.fillStyle=a.echo?'#47fcff':'#ffe76f';ctx.fill()
  }
  ctx.restore();
}
function bossName(){
  return [t('Flare','Flamme'),'Halo',t('Prism','Prisme')][(model.round/4-1)%3]||t('Crown','Couronne')
}
function paintRivals(z){
  if(Living.dawn()||Takeoff.orbit())return;
  if(phase>=4)return;
  for(const a of run.pack){
    const titan=a.kind==='titan';
    if((titan&&!run.crown)||(run.ban[a.i]||0)>clock)continue;
    const p=foePixel(a),q=foePixel({x:a.tx,y:a.ty}),r=max(titan?21:13,(titan?55:32)*u);
    if(a.warning>0){
      ctx.save();ctx.setLineDash([8*u,5*u]);ctx.lineWidth=2*u;
      const danger=a.cut?'#ff86e4':a.mask===1?'#ffbe6d':'#ff8184';
      ctx.beginPath();ctx.moveTo(p.x,p.y);
      for(const k of a.bow||[]){const b=foePixel(k);ctx.lineTo(b.x,b.y)}
      ctx.lineTo(q.x,q.y);ctx.lineWidth=max(2,3*u);ctx.strokeStyle=danger;ctx.stroke();ctx.restore();
      circle(q.x,q.y,16*u,danger,max(1,2*u));line(q.x-9*u,q.y,q.x+9*u,q.y,danger,2*u);
      circle(p.x,p.y,r+3*u,danger,max(2,4*u),-PI/2,-PI/2+TAU*a.warning);
      if(a.cut&&!narrow)tag(q.x,q.y-21*u,t('Ambush','Embuscade'),danger,true,13)
    }
    if(a.charging)line(p.x,p.y,p.x-a.vx*arcBounds.w*.07,p.y-a.vy*arcBounds.h*.07,'#ff5333a8',16*u);
    orb(p.x,p.y,r*1.8,a.warning?'#ff2b16':'#d50658',.72);
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.drawImage(rivalSprite(a.kind,Math.floor(z*8)%4),Math.round(p.x-r),Math.round(p.y-r),Math.round(r*2),Math.round(r*2));ctx.restore();
    if((run.ban[a.i]||-1)+.34>clock)circle(p.x,p.y,r,'#aeffef',max(2,3*u));
    if(titan)tag(p.x,p.y+r,bossName()+' × '+run.crown,'#ffe762',true,15)
  }
  if(run.comet>clock){
    const r=max(24,54*u);
    circle(px,py,r,'#ffde55',max(2,5*u),-PI/2,-PI/2+TAU*min(1,(run.comet-clock)/1.54));
    for(let j=0;j<4;j++)twinkle(px+r*cos(z*5+j*PI/2),py+r*sin(z*5+j*PI/2),8*u,'#fff49c')
  }
}
function noticeText(){
  return '<p>'+t('Infinite Evolution Arcade is a fictional game for entertainment. All dollars, SOV, markets, contracts, inventions, balances, yields and receipts exist only in this simulation.',
   'Évolution infinie Arcade est un jeu de fiction conçu pour le divertissement. Les dollars, les SOV, les marchés, les contrats, les inventions, les soldes, les rendements et les reçus existent uniquement dans cette simulation.')+'</p><p>'+
   t('Nothing in the game is real cash, a token, a security, an ownership right or a claim. Game units cannot be bought, sold, transferred to another person, redeemed or converted. There are no prizes, cash-outs, wallets, investments, deposits or blockchain transactions.',
   'Le jeu ne donne ni argent réel, ni jetons réels, ni titres, ni droits de propriété, ni créances. Les unités du jeu ne peuvent être achetées, vendues, cédées à autrui, échangées ou converties. Il n’y a ni prix à gagner, ni retraits, ni portefeuille, ni placement, ni dépôt, ni transaction sur une chaîne de blocs.')+'</p><p>'+
   t('This game makes no offer, financial recommendation, forecast or promise of returns. It grants no rights to future tokens, airdrops or services. Progress stays in your browser. Clearing local data can erase it.',
   'Le jeu ne constitue ni une offre, ni un conseil financier, ni une prévision, ni une promesse de rendement. Il ne donne droit à aucun jeton, à aucune distribution future ni à aucun service. Ta progression demeure dans ton navigateur. Effacer les données locales peut l’effacer.')+'</p>'
}
function weaveGuide(){
  return '<h3>'+t('Draw a loop','Trace une boucle')+'</h3><p>'+
   t('Steer through the stars. Cross your own bright trail to sweep up everything inside. Enclose a garden to bloom it. A little copy of Luma retraces your last loop on the next flight.',
     'Vole parmi les étoiles. Recoupe ta traînée lumineuse pour attraper tout ce que tu entoures. Encercle un jardin pour le faire fleurir. Au prochain vol, un double de Luma retracera ta dernière boucle.')+'</p><p>'+
   t('Collect enough stars to power the lab. Eighteen in a quick chain or a cyan bolt ignites a blaze that clears rivals. Every fourth flight, dash through the crowned machine or draw a loop around it. Watch the dashed line before it lunges. Three unshielded hits cost up to eight stars during charging or a second proof on the delivery leg.',
   'Amasse assez d’étoiles pour alimenter le labo. Enchaîne 18 étoiles ou attrape un éclair turquoise pour repousser les adversaires. Tous les quatre vols, fonce sur la machine couronnée ou encercle-la. La ligne pointillée annonce sa charge. Trois chocs sans bouclier te coûtent jusqu’à huit étoiles pendant la recharge ou une nouvelle vérification avant la livraison.')+'</p><p>'+
   t('Echo (E) adapts a loop to the pink target. After harvest, save it to catch a rival winding up a charge. The school records one loop per completed flight. Turn off echoes or change tactics in the atlas.',
     'Écho (E) adapte une boucle à la cible rose. Après la récolte, tu peux t’en servir pour intercepter un rival qui se prépare à charger. L’école retient une boucle par vol terminé. Dans l’atlas, désactive les échos ou change de tactique.')+'</p><p>'+
   t('Mimics and Prism learn your favourite crossings from past flights. Sidestep the marked path once it lights up. Flare lunges straight. Halo bends around you.',
     'Les imitateurs et Prisme apprennent tes passages préférés au fil des vols. Dès que le trajet s’illumine, écarte-toi. Flamme fonce tout droit. Halo attaque en courbe.')+'</p><p>'+
   t('Spend each delivery with a tap or keys 1, 2 and 3. The next flight starts immediately. Full payment details stay in the book. Turn on your helper in Pause after flight five.',
   'Réinvestis après chaque livraison en touchant une option ou avec les touches 1, 2 et 3. Le vol suivant commence aussitôt. Les détails restent dans ton carnet. Active ton assistant dans Pause après cinq vols.')+'</p>'
}
function arcadeHud(){
  try{updateArcadeHud()}finally{if(typeof Takeoff!=="undefined")Takeoff.hud();Living.hud();if(sprint)Sprint.title()}
}
function updateArcadeHud(){
  if(!run)return;
  const need=starGoal(),boss=run.crown>0;
  if(run.memory)FlightSchool.hud();
  const seeds=done.length===harvest?'✓':done.length+'/'+harvest;
  const blooms=model.round<4?'<span class="seedCount">'+t('Seeds ','Graines ')+seeds+'</span>':'';
  const charge=run.power>=need?'✓ '+run.power:run.power+'/'+need;
  $('meter').innerHTML=phase>=4?'':blooms+'<span>★ '+charge+'</span> <span class="life">'+('♥'.repeat(run.armor))+'<i>'+('♡'.repeat(3-run.armor))+'</i></span>'+
    (clock-run.last<.32&&run.streak>3?' <b>×'+run.streak+'</b>':'');
  if(phase===5){showFork();return}
  if(phase===4)return;
  if(!phase&&!casting){
    $('goal').innerHTML=t('Bloom three seeds','Fais éclore 3 graines')+' <em>'+done.length+'/3</em>';
    if(model.round===1)msg('clue',!done.length?t('Fly to a seed or draw a loop around it','Vole vers une graine ou fais le tour'):t('Cross your trail to sweep up stars','Recoupe ta traînée pour cueillir les étoiles'));
  }else if(phase===1&&!charged()){
    msg('goal',chargeOK()?t('Dash through the crown','Fonce sur la couronne'):t('Gather stars','Attrape les étoiles')+' '+run.power+'/'+need);
    const crownTip=typeof Takeoff!=='undefined'&&Takeoff.touch()?
      t('Aim at the crown and tap Dash','Vise la couronne et touche Élan'):
      t('Space or Dash · A loop works too','Espace ou Élan · Tu peux aussi tracer une boucle');
    msg('clue',chargeOK()?crownTip:t('Light the lab with a loop','Alimente le labo avec une boucle'))
  }
  if(casting)return;
  const touch=media('(pointer: coarse)')||narrow;
  if(!phase){
    const tip=touch?t('Tap a seed or draw a loop','Touche une graine ou trace une boucle'):
      t('Click a seed · Drag a loop · Arrows to fly · Space to dash','Clique sur une graine · Trace une boucle · Flèches pour voler · Espace pour foncer');
    msg('controls',model.round===1?tip:
      (e.orbit?.sectors>=8?t('Keep the star lit · ','Entretiens l’étoile · ')+fieldName(e.orbit.need==='power'?1:2):
      run.memory&&FlightSchool.ready()&&model.round===2?t('Echo · Send your loop to the pink target','Écho · Envoie ta boucle sur la cible rose'):
      model.round===3?t('Split · Send one field ahead while you fly','Diviser · Envoie un champ devant toi'):
      model.round>=6&&run.memory?.cards.length>1&&FlightSchool.ready()?t('Echo duo · One press sends both loops','Écho duo · Un appui lance deux boucles'):
      run.echo.length&&!run.ghostDone?t('Your last loop flies with you','Ta dernière boucle vole avec toi'):
      boss?bossName()+t(' · Dash through or loop it',' · Fonce ou encercle la couronne'):
      model.round%2?t('Catch a blue bolt to blaze through rivals','Attrape un éclair bleu pour foncer sur tes rivaux'):
       t('Choose three · ★ marks buyer demand','Choisis trois graines · ★ indique la demande')))
  }else if(phase===1&&!charged())msg('controls',chargeOK()?t('Aim at the crown · Dash','Vise la couronne · Élan'):t('Close a loop to sweep up stars','Trace une boucle pour ramasser les étoiles'));
  if(run.comet>clock&&phase<4)msg('controls',t('Blaze! Fly through your rivals','Flamme ! Fonce sur tes rivaux'))
}
let forkIndex=0,forkArmed=false;
function showFork(){
  const panel=$('fork');if(!e.pending||phase!==5)return;
  if(sprint&&Sprint.result())return;
  const key=e.last.id+(fr?'fr':'en');
  $('call').classList.remove('show');toast=0;
  msg('goal',t('Choose your upgrade','Choisis ton amélioration'));
  msg('clue',Living.caption()||!run.life.lead&&run.rsi&&Pupil.caption()||'+'+money(e.last.net)+' · '+Econ.receipt(e,fr).name);
  msg('controls',t('Tap an upgrade or press 1, 2 or 3 to fly on','Touche une option ou appuie sur 1, 2 ou 3 pour continuer'));
  $('meter').textContent='';
  if(!panel.hidden&&panel.dataset.for===key&&panel.querySelectorAll('[data-pick]').length===3)return;
  const options=Econ.options(e,fr);forkArmed=false;forkIndex=max(0,options.findIndex(o=>o.priority));
  const r=Econ.receipt(e,fr),lesson=Living.caption()||!run.life.lead&&run.rsi&&Pupil.caption();
  panel.dataset.for=key;
  panel.innerHTML='<div class="income">'+(r.round%5===0?t('Original receipt restored','Reçu d’origine retrouvé'):t('Verified delivery','Livraison vérifiée'))+' · '+r.buyer+'</div>'+
    '<strong>+'+money(r.net)+'</strong><div class="payout">'+r.name+' · '+Econ.sov(r.sov,fr)+' · '+(lesson?'<b class="lineage">'+lesson+'</b>':(run.loops?t('Loops ','Boucles ')+run.loops:t('Stars ','Étoiles ')+run.power))+'</div>'+
    '<h2>'+t('Reinvest & fly','Réinvestis et vole')+'  →</h2>'+
    '<div class="tapnow">'+(typeof Takeoff==='undefined'?t('Choose one','Choisis une carte'):Takeoff.pick())+'</div>'+
    (lesson&&run.rsi?.full&&run.rsi.depth===2?'<div class="fuelTip">'+Pupil.lesson()+'</div>':
      options[0].effect?'<div class="fuelTip">'+t('Next flight · Match the seed to activate the bonus','Prochain vol · La graine indiquée active le bonus')+'</div>':'')+
    '<div class="launches">'+options.map((o,i)=>'<button data-pick="'+o.key+'" title="'+(o.risk||o.desc)+'"><span class="slot">'+(i+1)+'</span>'+icon(o.key)+'<b>'+o.name+(o.priority?' ✦':'')+'</b><span>'+o.desc+'</span>'+(o.effect?'<span class="bonusLine" style="color:'+fieldColors[o.fuel]+'">'+o.effect+' · '+o.capacity+'</span>':'')+'<em>'+money(o.cost)+(o.orbit?' · ☀ '+o.orbit.sectors+'/12':'')+'</em></button>').join('')+'</div>'+
    (model.round===8?challenge():'')+
    (run.life?.last?'<button id="lineageMap">'+t('✦ My living tree','✦ Ma lignée')+'</button>':'')+'<div class="footnote">'+t('Game only · Fictional dollars and SOV · No cash value','Jeu · Dollars et SOV fictifs · Aucune valeur monétaire')+'</div>';
  for(const [i,b] of panel.querySelectorAll('[data-pick]').entries()){
    b.setAttribute('aria-keyshortcuts',String(i+1));
    b.onfocus=()=>{forkIndex=i;highlightFork()};
    b.onclick=()=>{if(!page)buy(b.dataset.pick)}
  }
  if($('lineageMap'))$('lineageMap').onclick=()=>openPage('tree');
  panel.hidden=false;panel.scrollTop=0;document.documentElement.classList.add('choosing');
  canvas.focus({preventScroll:true});highlightFork();
}
function highlightFork(){
  for(const [i,b] of Array.from($('fork').querySelectorAll('[data-pick]')).entries())b.classList.toggle('chosen',i===forkIndex)
}
function hideFork(){
  $('fork').hidden=true;$('fork').textContent='';document.documentElement.classList.remove('choosing');
}
function forkKey(ev,k){
  if(sprint&&Sprint.won())return Sprint.key(ev,k);
  if(ev.repeat){ev.preventDefault();return true}
  if(['p','escape','tab'].includes(k))return false;
  if(['arrowleft','a','arrowup','w','arrowright','d','arrowdown','s'].includes(k)){
    ev.preventDefault();forkArmed=true;forkIndex=(forkIndex+(['arrowleft','a','arrowup','w'].includes(k)?2:1))%3;highlightFork();return true
  }
  if(!['1','2','3','enter',' '].includes(k))return false;
  ev.preventDefault();const el=$('fork').querySelectorAll('[data-pick]')[Number(k)?Number(k)-1:forkIndex];
  // A final guidance pulse or dash must never spend a newly arrived receipt.
  if(!Number(k)&&!forkArmed){forkArmed=true;el?.focus({preventScroll:true});return true}
  if(el)buy(el.dataset.pick);return true
}
function steerFork(){if(sprint&&Sprint.result())return;if($('fork').hidden||$('fork').querySelectorAll('[data-pick]').length!==3){$('fork').hidden=true;showFork()}}
