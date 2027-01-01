// Luma's flight. Logical coordinates survive changes in orientation and display density.
const $=id=>document.getElementById(id), canvas=$('flight'), hero=$('hero'), sheet=$('sheet');
const TAU=Math.PI*2, {sin,cos,hypot,min,max,abs,PI}=Math, clamp=(a,x,b)=>max(a,min(x,b));
function media(query){try{return !!matchMedia(query).matches}catch{return false}}
function skySeed(){try{return crypto.getRandomValues(new Uint32Array(1))[0]}catch{return Math.floor(Math.random()*4294967296)}}
const MANUAL='https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/tree/main/games/infinite-evolution';
const HOME='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/';
const param=new URLSearchParams(location.search),lang=param.get('lang');
const names=['research','security','coop'],colors=['#ff98d7','#82cdff','#72ffe0'];
const arcade=param.get('mode')!=='garden';
// A dated flight never overwrites the campaign. NOVA remains playable in its own slot.
const today=()=>new Date().toISOString().slice(0,10);
const practice=arcade&&param.get('practice')==='1';
const sprintSeed=Number(param.get('sprint'));
const sprint=arcade&&!practice&&Number.isSafeInteger(sprintSeed)&&sprintSeed>0&&sprintSeed<=4294967295;
const dateKey=practice||sprint?'':param.get('sky')||'';
const daily=arcade&&/^20\d\d-[01]\d-[0-3]\d$/.test(dateKey)&&Number.isFinite(Date.parse(dateKey))&&new Date(dateKey).toISOString().slice(0,10)===dateKey?dateKey:'';
const storeKey='infinite-evolution-living'+(sprint?'-sprint-'+sprintSeed:practice?'-practice':daily?'-'+daily:!arcade?'-garden':'');
const dailySeed=()=>Math.imul(Number(daily.replaceAll('-','')),0x9e3779b1)>>>0;
let saved=null,storageOK=true,version=null,conflict=false;
try{
  version=localStorage.getItem(storeKey);
  const legacy=version===null&&!sprint&&!practice&&!daily&&arcade?localStorage.getItem('infinite-evolution-stellar')??localStorage.getItem('infinite-evolution-v1'):null;
  saved=JSON.parse(version??legacy)
}catch{storageOK=false}
const recovered=Econ.valid(saved?.e)&&(!sprint||(saved.e.seed===sprintSeed&&(saved.e.log.length<4||saved.e.log.length===4&&saved.e.pending)))&&(!practice||saved.e.seed===51237)&&(!daily||saved.e.seed===dailySeed()),seed=()=>sprint?sprintSeed:practice?51237:daily?dailySeed():skySeed();
const unreadable=version!=null&&!recovered;
let preserveUnreadable=unreadable;
let e=recovered?saved.e:Econ.newGame(seed());
// Local records are for comparison only. They never become starting capital.
const mark=v=>recovered&&typeof v==='string'&&/^\d{1,30}$/.test(v)?v:'0';
let skyBest=mark(saved?.skyBest),eightBest=mark(saved?.eightBest),eight=mark(saved?.eight);
function finishEight(){
  if(e.log.length!==8||!e.pending)return;
  eight=e.score;
  if(BigInt(eight)>BigInt(skyBest))skyBest=eight;
  if(BigInt(eight)>BigInt(eightBest))eightBest=eight
}
let fr=lang?lang==='fr':(saved?.fr??(navigator.language||'en').startsWith('fr')),quiet=saved?.quiet??false;
let low=saved?.low??media('(prefers-reduced-motion: reduce)'), delegate=!!saved?.delegate;
let best=recovered&&/^\d+$/.test(saved.best)?saved.best:'0', chain=0;
let w=0,h=0,u=1,unit=1,narrow=false,short=false,ratio=1,now=0,clock=0,active=false,phase=0,done=[],hits=0,bonus='',model,stats,sites=[],leaves=[],towers=[],boosts=[],archive,storms=[],sources=[],particles=[],tail=[],texts=[];
let px=0,py=0,vx=0,vy=0,flip=1,aim=null,swipe=null,immune=0,rush=0,cool=0,flightTime=0,win=0,smile=0,hurt=0,flash=0,streak=0,lastLeaf=-100,helper=null,blocked=false;
let cleared={},parries=0;
const cooldown=()=>1.48-.68*e.levels.compute/(e.levels.compute+2);
let page='',back='',ctx,ink,three,glStamp=-1,scales=1,audioCtx,toast=0;
const pen=[];
const held=new Set(), t=(en,qc)=>fr?qc:en, money=v=>Econ.money(v,fr),num=v=>Econ.compact(v,fr);
const bonusName=k=>({research:t('Research','Recherche'),security:t('Security','Sécurité'),coop:t('Team up','Alliance')})[k];
const dist=o=>hypot(o.x-px,o.y-py),closest=a=>a.reduce((best,x)=>!best||dist(x)<dist(best)?x:best,null);
const paramPoint=(x,y)=>({x:x*w,y:y*h});
function save(){
  try{
    if(BigInt(e.score)>BigInt(best))best=e.score;
    const f={...(arcade?{weave:run}:{}),id:model.id,done,phase,hits,bonus,chain,flightTime,x:px/w,y:py/h,clock,cool,blocked,streak,lastLeaf,immune,parries,cleared,garden,rush,flip,casting};
    if(version!==localStorage.getItem(storeKey)){
      if(!conflict)pop(t('Another tab saved. Reload to use it.','Sauvegarde dans un autre onglet. Recharge la page.'),4);
      conflict=true;storageOK=false;return
    }
    const record=JSON.stringify({...(sprint?{race:Sprint.state()}:{}),fr,quiet,low,retro,delegate,best,skyBest,eightBest,eight,e,f});
    // Never discard the sole copy of an unreadable save on startup.
    // If there is no room for a backup, continue as a session-only game.
    if(preserveUnreadable){
      const key=storeKey+'-unreadable',prior=localStorage.getItem(key);
      if(prior===null)localStorage.setItem(key,version);
      if(localStorage.getItem(key)!==version||localStorage.getItem(storeKey)!==version){storageOK=false;return}
      preserveUnreadable=false
    }
    localStorage.setItem(storeKey,record);version=record;
    storageOK=true;
  }catch{storageOK=false}
}
function pop(s,seconds=1.35){
  $('call').textContent=s;$('call').classList.add('show');toast=seconds;
}
// Thirteen original sound effects. PCM16 frame ranges in the embedded mono WAV.
// All output passes through a single mute control. Nothing starts on page load.
const cuts=[[0,2470],[2470,16713],[19183,21389],[40572,19228],[59800,9702],[69502,12790],[82292,8776],[91068,31818],[122886,23981],[146867,15618],[162485,16594],[179079,18487],[197566,11439]];
let master=null,bank=null,voiceClock={},busyVoices=new Set();
let pcm=null;
function warmSound(){
  // Prepare PCM once without opening an audio device or starting playback.
  if(pcm||master||quiet)return;
  try{
    const raw=atob('@FILE:pulse.wav@')+atob('@FILE:chirp.wav@').slice(44);
    const out=new Float32Array((raw.length-44)/2);
    for(let j=44,i=0;j<raw.length;j+=2,i++){
      const n=raw.charCodeAt(j)+256*raw.charCodeAt(j+1);
      out[i]=(n>32767?n-65536:n)/32768
    }
    pcm=out
  }catch{}
}
function unlock(){
  if(quiet)return;
  try{
    const a=audioCtx??=new (window.AudioContext||window.webkitAudioContext)();
    if(a.state!=='running')Promise.resolve(a.resume()).catch(()=>{});
    if(master)return;
    warmSound();
    master=a.createGain();master.gain.value=.82;master.connect(a.destination);
    if(pcm){
      const b=a.createBuffer(1,pcm.length,22050);b.getChannelData(0).set(pcm);
      bank=b;pcm=null
    }
  }catch{}
}
function hush(){
  if(!master)return;
  try{master.gain.setTargetAtTime(0,audioCtx.currentTime,.003)}catch{}
  for(const n of busyVoices){try{n.stop()}catch{}}
  busyVoices.clear();voiceClock={}
}
function ping(type,count=0,x=.5){
  const a=audioCtx;if(!a||!master||quiet)return;
  try{
    const now=a.currentTime;
    if(now-(voiceClock[type]??-10)<(type==='spark'?.045:type==='warn'?.45:.079))return;
    voiceClock[type]=now;
    const play=(src,vol,t,life)=>{
      if(busyVoices.size>=19)return;
      const g=a.createGain();src.connect(g);
      if(a.createStereoPanner&&x!==.5){
        const p=a.createStereoPanner();p.pan.value=clamp(-.55,1.06*(x-.5),.55);g.connect(p);p.connect(master)
      }else g.connect(master);
      g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.003);
      g.gain.setValueAtTime(vol,t+life*.7);g.gain.exponentialRampToValueAtTime(.0001,t+life);
      busyVoices.add(src);src.onended=()=>busyVoices.delete(src);
      return true
    };
    const fx=(id,pitch,vol,delay=0)=>{
      if(!bank)return;
      const [start,n]=cuts[id],t=now+delay,life=n/(22050*pitch);
      const src=a.createBufferSource();src.buffer=bank;src.playbackRate.value=pitch;
      if(play(src,vol,t,life))src.start(t,start/22050,n/22050)
    };
    // Oscillators give immediate feedback for charge, danger and recovery.
    const bend=(f,end,life,vol,delay=0,shape='triangle')=>{
      const t=now+delay,v=a.createOscillator();v.type=shape;
      v.frequency.setValueAtTime(f,t);v.frequency.exponentialRampToValueAtTime(end,t+.84*life);
      if(play(v,vol,t,life)){v.start(t);v.stop(t+life+.01)}
    };
    switch(type){
      // Broken pentatonic scale, one step per actual contact. Reset at a lost chain.
      case 'spark':{
        const degree=max(0,min(count-1,17)),rise=[0,2,4,7,9,12,14,16,19][degree%9]+(degree>=9?5:0);
        fx(0,.55*2**(rise/12),.111);break
      }
      case 'bud':bend(446,1034,.13,.1);bend(842,1590,.148,.076,.085);fx(8,1.6,.071,.15);break;
      case 'lace':bend(813,360,.18,.065);bend(355,1590,.215,.08,.105);fx(9,1.68,.11);break;
      case 'kin':fx(8,1.2,.12);bend(271,941,.32,.095);bend(717,1493,.42,.078,.145);bend(1691,1312,.49,.061,.32);break;
      case 'awake':fx(8,1.43,.128);break;
      case 'send':fx(9,1.34,.23);break;
      case 'leaf':fx(0,.76+streak*.14,.165);bend(320+72*streak,990,.125,.081,.022);break;
      case 'blaze':fx(3,1.26,.185);bend(148,91,.215,.098);break;
      case 'loop':fx(9,1.05+.05*model.stage,.174);fx(1,1.38,.149);bend(175,77,.128,.142);break;
      case 'echo':fx(8,1.74,.114);fx(2,1.45,.101);break;
      case 'warn':bend(315,198,.102,.028,0,'square');bend(252,143,.113,.034,.127,'square');break;
      case 'boss':fx(10,1.3,.095);bend(145,64,.242,.047,0,'sawtooth');bend(165,81,.15,.053,.271,'square');break;
      case 'crown':fx(11,.88,.223);fx(5,.86,.21);fx(3,.85,.232,.115);bend(144,38,.37,.18);break;
      case 'hit':fx(5,1.7,.241);bend(152,49,.22,.114);break;
      case 'dash':fx(4,1.99,.228);bend(116,280,.117,.065);break;
      case 'parry':fx(6,1.53,.209);break;
      case 'lab':fx(6,.97,.171);bend(122,366,.201,.086);break;
      case 'proof':fx(0,.91,.176);fx(0,1.33,.158,.098);break;
      case 'gate':fx(7,1.14,.33);if(model.stage>=1)fx(12,.86+.06*model.stage,.151,.34);bend(169,58,.156,.171);break;
      case 'level':fx(1,.86,.208);fx(6,1.19,.153,.06);break;
      case 'nova':fx(12,.78,.24);fx(7,.85,.25,.14);fx(1,1.38,.192,.37);break;
    }
  }catch{} // Audio unavailability never interrupts a receipt.
}
function layout(first=false){
  const W=w,H=h;w=canvas.clientWidth;h=canvas.clientHeight;
  if(!w||!h)return;
  ratio=min(devicePixelRatio||1,low?1:1.75,Math.sqrt((low?1150000:2600000)/w/h));canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  try{ctx=canvas.getContext('2d',{willReadFrequently:true})}catch{ctx=null}
  if(!ctx)try{ctx=canvas.getContext('2d')}catch{}
  if(ctx)ctx.setTransform(ratio,0,0,ratio,0,0);else fallbackLayer();
  narrow=w<=h;short=h<581&&!narrow;
  u=clamp(.48,min(w/1140,h/735),1.68);if(narrow)u=clamp(.48,min(w/660,h/1110),1.28);
  unit=min(narrow?w*1.32:w*.72,h);
  if(W&&!first){pen.length=0;px*=w/W;py*=h/H;tail=[];aim=null;helper=null}
  if(typeof Takeoff!=="undefined")Takeoff.reset();
  if(three)three.resize();
  if(model)place(first||(!active&&!phase&&!done.length&&flightTime===0))
}
function campaign(){
  if(arcade)Econ.ascend(e);
  stats=Econ.stats(e,fr);
  model=e.pending?{...Econ.receipt(e,fr),world:stats.world}:Econ.market(e,fr);
}
function place(first){
  const m=model.round,R=model.stage;
  const y0=(narrow?max(h*.26,min(189,h*.255)):short?h*.255:max(125,h*.255))/h;
  const y1=narrow?(h<700?.712:.739):short?.688:min(.692,1-(147+55*u)/h);
  // A ring of possible islands, with the open middle reserved for riskier shortcuts.
  // Twelve sites. The five garden identities persist through seasons.
  const coords=narrow?
    [[.16,.57],[.165,.27],[.338,.035],[.69,.035],[.825,.30],[.823,.656],[.61,.954],[.185,.93],[.50,.315],[.487,.60],[.14,.021],[.34,.745]]:
    [[.15,.5],[.309,.481],[.398,.074],[.598,.072],[.788,.203],[.819,.864],[.6,.948],[.37,.948],[.485,.51],[.177,.053],[.661,.53],[.16,.963]];
  let refs=[0,1,2,3,4,6,7,5,8,9,10,11];
  if(m>1){
    const n=((e.seed%3)+m)%3;
    for(let i=0;i<3;i++)refs[4+i]=[4,6,7][(n+i)%3];
    // Move to a new constellation when the production stage changes.
    const f=[1,2,3,5,11],g=[1,2,3,7,11];
    for(let i=0;i<5;i++)refs[g[i]]=f[(i+R*3)%5];
    if((e.seed+m)%2)[refs[0],refs[9]]=[refs[9],refs[0]];
  }
  const point=i=>{const [x,y]=coords[refs[i]];return paramPoint(x,y0+(y1-y0)*y)};
  if(first){const s=point(0);px=s.x;py=s.y;flip=px>w*.5?-1:1}
  const count=m===1?3:5;
  const obj=(slot,id,kind,label,col)=>({...point(slot),id,kind,label,col});
  leaves=[1,2,3,7,11].slice(0,count).map((k,i)=>obj(k,'idea'+i,'idea',t('Seed ','Graine ')+(i+1)+(m===1?'':' · '+fieldName(garden.beds[i].kind)),m===1?'#ffce57':fieldColors[garden.beds[i].kind]));
  towers=['lab','proof','gate'].map((id,i)=>obj(i+4,id,id,[t('Invent','Inventer'),t('Verify','Vérifier'),t('Earn','Encaisser')][i],['#71fff4','#e3acff','#ffcf6b'][i]));
  boosts=m===1?[]:names.map((id,i)=>obj(8+(i+m)%3,id,'bonus',bonusName(id),colors[i]));
  archive=obj(2,'archive','archive',t('Archive','Archives'),'#7bfaff');
  if(hypot(archive.x-towers[2].x,archive.y-towers[2].y)<unit*.32)archive={...archive,...point(0)};
  if(arcade)layTracks(first);
  helper=null;sites=[...leaves,...towers,...boosts,archive];sync();
}
function relevant(a){
  if(phase===4)return a===archive;
  if(phase>4)return false;
  if(a.kind==='bonus')return phase>0&&!bonus;
  if(arcade&&phase===1&&!charged())return false;
  if(arcade&&Living.dawn())return a===leaves[0];
  if(!phase)return a.kind==='idea'&&!done.includes(a.id);
  return towers[phase-1]===a;
}
function goals(){return sites.filter(a=>relevant(a)&&a.kind!=='bonus')}
function nextTarget(){
  if(arcade&&phase===1&&!charged())return nextCharge();
  const all=goals();
  if(phase)return closest(all);
  const free=all.filter(a=>!garden.echoes.includes(plotIndex(a)));
  const unassigned=free.filter(a=>garden.helper?.i!==plotIndex(a)||!delegate);
  return closest(unassigned)||closest(free)||(!casting&&closest(all))
}
function sync(){
  if(phase===2&&!blocked&&model.round%4===0&&!e.levels.shield&&bonus!=='security'){
    towers[1].x=archive.x;towers[1].y=archive.y
  }
  const focussed=document.activeElement?.classList.contains('target');
  const nodes=$('sites');nodes.replaceChildren();
  for(const a of sites.filter(relevant)){
    const b=document.createElement('button');b.className='target';b.dataset.id=a.id;b.dataset.active='true';
    b.ariaLabel=a.kind==='proof'&&blocked?t('Witness','Témoin'):a.label;
    const d=max(42,(a.kind==='idea'?86:a.kind==='bonus'?49:114)*u);
    b.style.cssText='left:'+a.x+'px;top:'+a.y+'px;width:'+d+'px;height:'+d+'px';
    b.onclick=ev=>{if(!ev.detail)directed(a)};nodes.append(b)
  }
  if(focussed)(nodes.firstElementChild||canvas).focus({preventScroll:true});
  hud()
}
function newFlight(f){
  pen.length=0;
  campaign();
  garden=newGarden(model.round===1?null:garden);casting=false;inside=false;waves=[];safeFlare=0;
  cleared={};parries=0;phase=e.pending?(model.round%5===0?4:5):0;done=[];bonus='';hits=0;flightTime=clock=0;vx=vy=0;active=false;aim=swipe=helper=null;blocked=false;
  rush=cool=win=smile=hurt=streak=0;lastLeaf=-100;immune=arcade&&model.round>1?.45:1;held.clear();particles=[];tail=[];texts=[];storms=[];
  if(typeof Takeoff!=="undefined")Takeoff.reset();
  if(arcade)prepareRun(f);
  place(true);
  if(f&&f.id===model.id&&(f.phase!==4||model.round%5===0)&&(!f.bonus||model.round>1)&&Array.isArray(f.done)&&f.done.every(id=>leaves.some(a=>a.id===id))&&new Set(f.done).size===f.done.length&&
    Number.isInteger(f.phase)&&f.phase>=0&&f.phase<=5&&e.pending===(f.phase>=4)&&
    f.done.length<=harvest&&(e.pending||(f.phase>0)===(f.done.length===harvest))&&
    (!f.bonus||names.includes(f.bonus))&&Number.isSafeInteger(f.hits)&&f.hits>=0&&
    [f.x,f.y,f.clock,f.flightTime,f.cool].every(k=>Number.isFinite(k)&&k>=0)&&f.x<=1&&f.y<=1){
    phase=f.phase;done=f.done;bonus=f.bonus||'';hits=f.hits;flightTime=f.flightTime;clock=f.clock;cool=f.cool;
    chain=Number.isSafeInteger(f.chain)?f.chain:0;
    parries=Number.isSafeInteger(f.parries)?f.parries:0;
    if(Number.isFinite(f.immune))immune=clamp(0,f.immune,1.4);
    if(Number.isInteger(f.streak)&&Number.isFinite(f.lastLeaf)){streak=f.streak;lastLeaf=f.lastLeaf}
    for(let i=0;i<5;i++)if(Number.isFinite(f.cleared?.[i]))cleared[i]=min(clock+3,f.cleared[i]);
    px=f.x*w;py=f.y*h;blocked=!!f.blocked&&phase===2;
    if(validGarden(f.garden,done)&&f.garden.beds.every((b,i)=>b.kind===garden.beds[i].kind&&b.rate===garden.beds[i].rate)){
      garden=f.garden;casting=!!f.casting&&!phase&&garden.spent<fieldSlots()
    }else{
      for(const a of done){const b=garden.beds[Number(a.slice(4))];b.picked=true;b.juice=1}
    }
    if(Number.isFinite(f.rush))rush=clamp(0,f.rush,.255);if(f.flip===1||f.flip===-1)flip=f.flip;
    inside=sheltered(px,py)

  }
  skyChange();sync();save();if(phase===5&&!arcade)openPage('buy')
}
function go(p){if(page||phase===5)return;pen.length=0;if(arcade)autoBoss=!!p.boss;unlock();active=true;aim={x:p.x,y:p.y}}
function dash(){
  if(page||cool>0||phase===5)return;
  if(!aim&&!held.size&&!padX&&!padY){const a=nextTarget();if(a)go(a)}
  active=true;rush=.255;cool=cooldown();immune=max(immune,.4);ping('dash');burst(px,py,'#8bfaff',12)
}
function collect(a,assist=false){
  if(!relevant(a))return;
  burst(a.x,a.y,a.col,a.kind==='idea'?24:44);smile=.52;
  if(a.kind==='idea'){
    const fuel=arcade&&Econ.affinity(e);
    const primed=arcade&&fuel===garden.beds[plotIndex(a)].kind&&!recipe()[fuel];
    done.push(a.id);seedBloom(a);
    if(primed){pop(t('Upgrade powered · ','Amélioration activée · ')+fieldName(fuel),1.32);ping('awake')}
    streak=clock-lastLeaf<(arcade?.72:1.38)?streak+1:1;lastLeaf=clock;
    if(streak>=3){cool=0;immune=max(immune,arcade?.58:1.25);float(a,t('Shield!','Bouclier !'))}
    else float(a,assist?t('Helper +1','Relais +1'):'✦ '+done.length+'/'+harvest);
    ping('leaf');if(arcade&&model.round===1&&done.length===1)ping('awake');if(done.length===harvest){phase=1;flash=.25;helper=null}
  }else if(a.kind==='bonus'){
    bonus=a.id;if(bonus==='security'&&blocked)blocked=false;ping('spark');float(a,t('Boost · ','Atout · ')+a.label)
  }else if(a.kind==='lab'){
    phase=2;ping('lab');float(a,model.name);
    blocked=model.round%4===0&&!e.levels.shield&&bonus!=='security';
    if(blocked)pop(t('Relay out · find a witness','Relais en panne · trouve un témoin'))
  }else if(a.kind==='proof'){
    if(blocked){garden.gear[1]=0;blocked=false;ping('spark');float(a,t('Witness online','Témoin en ligne'));return moveProof()}
    phase=3;ping('proof');float(a,t('Proof accepted','Preuve acceptée'));flash=.4;
  }else if(a.kind==='gate'){
    const payment=Econ.settle(e,{id:model.id,proof:phase===3&&done.length===harvest,hits,...(model.round===1?{}:{field:recipe()}),...(bonus?{[bonus]:true}:{})},fr);
    if(!payment){pop(t('Payment held','Règlement suspendu'));return}
    finishEight();
    chain=hits===0?chain+1:0;stats=Econ.stats(e,fr);ping('gate');flash=.48;
    aim=null;pen.length=0;held.clear();vx=vy=0;
    if(model.round%5===0){phase=4;pop(t('Lost receipt! Check the archive','Reçu égaré ! Consulte les archives'),1.8)}
    else reward(payment);
  }else if(a.kind==='archive'&&phase===4&&e.pending&&model.id===e.last.id){
    ping('proof');reward(Econ.receipt(e,fr))
  }
  sync();save()
}
function moveProof(){sync();save()}
function reward(r){
  phase=5;if(sprint)Sprint.finish();win=0;aim=null;swipe=null;held.clear();
  save();
  if(arcade)showFork();else openPage('buy');
  burst(px,py,'#fff097',72)
}
function hazards(){
  if(model.round===1||phase>=4)return [];
  const p=(.78+min(6,model.stage)*.11)*clock,level=model.stage;
  const list=[];for(let i=0;i<min(5,1+Math.floor((model.round+1)/4));i++){
    const a=p*(.87+i*.08)+i*1.56+model.round, b=a+PI/2;
    let x=.5+.34*cos(a),y=.49+.19*sin(2*a);
    if(i%3===1){x=.5+.30*sin(b*2);y=.5+.205*cos(b)}
    if(i%3===2){x=.47+.29*cos(a);y=.51+.19*sin(a)}
    if(i===3){x=.5+.35*sin(a*.82);y=.52+.19*cos(3*a)}
    if(i===4){x=.5+.215*cos(1.3*a);y=.51+.20*sin(1.3*a)}
    if((cleared[i]||0)>clock)continue;
    list.push({...paramPoint(x,y),i,r:(18+level)*u,angle:a})
  }
  return list
}
let padX=0,padY=0;
function step(dt){
  if(page)return;
  now+=dt;if(toast>0&&(toast-=dt)<=0)$('call').classList.remove('show');
  flash=max(0,flash-dt);smile=max(0,smile-dt);hurt=max(0,hurt-dt);
  if(phase===5){if(arcade)steerFork(dt);return}
  if(!arcade)storms=hazards();if(!active)return;
  clock+=dt;flightTime+=dt;
  cool=max(0,cool-dt);rush=max(0,rush-dt);immune=max(0,immune-dt);
  const has=(a,b)=>Number(held.has(a)||held.has(b));
  let dx=has('arrowright','d')-has('arrowleft','a'),dy=has('arrowdown','s')-has('arrowup','w');
  if(!dx&&!dy&&!aim){dx=padX;dy=padY}
  if(aim){dx=aim.x-px;dy=aim.y-py}
  const d=hypot(dx,dy),L=e.levels;
  const speed=(pen.length?1.29:1)*unit*((arcade?.79:.67)+.27*L.energy/(L.energy+3))*(rush>0?2.28:1);
  const k=1-Math.exp(-dt*(pen.length?74:aim?44:36));
  vx+=((d?dx/d*speed:0)-vx)*k;vy+=((d?dy/d*speed:0)-vy)*k;
  if(aim&&d<=max(2,hypot(vx,vy)*dt+1)){
    px=aim.x;py=aim.y;aim=pen.shift()||null;if(!aim)vx=vy=0;
  }else{
    px=clamp(27*u,px+vx*dt,w-27*u);py=clamp(42*u,py+vy*dt,h-46*u)
  }
  if(arcade){
    if(narrow){px=clamp(14*u,px,w-14*u);py=clamp(104,py,h-79)}
    else py=clamp(short?34:62,py,h-(short?36:67));
    if(sprint)Sprint.tick(dt);
    weaveStep(dt)
  }
  if(abs(vx)>12)flip=vx>0?1:-1;
  for(const a of boosts)if(relevant(a)&&dist(a)<max(14,24*u))collect(a);
  fieldStep(dt);
  if(arcade){if(typeof Takeoff!=="undefined")Takeoff.step();return}
  for(const a of storms){
    if(phase>=4||dist(a)>=a.r+u*16)continue;
    if(e.orbit?.active&&rush<=0){cleared[a.i]=clock+2.6;burst(a.x,a.y,'#ffe978',28);ping('spark');continue}
    if(rush>0){
      cleared[a.i]=clock+2.6;parries++;cool=0;burst(a.x,a.y,'#87fff3',24);ping('spark');
      float({x:a.x,y:a.y,col:'#87fff3'},t('Dash ready!','Élan prêt !'));save();continue
    }
    if(immune<=0&&!inside&&!e.orbit?.active){
      hits++;hurt=.35;immune=1.4;streak=0;ping('hit');burst(px,py,'#ff6183',16);
      float({x:px,y:py,col:'#ffacc3'},hits<=L.shield+(bonus==='security'?2:0)?t('Shielded','Choc amorti'):t('Storm hit!','Collision !'));
      save();break
    }
  }
}
function stop(){Living.cancel();if(typeof Takeoff!=="undefined")Takeoff.reset();padX=padY=0;pen.length=0;held.clear();aim=swipe=null;active=false;vx=vy=0}
function pointer(ev){
  if(page||phase===5||!ev.isPrimary||ev.button!==0)return;
  ev.preventDefault();canvas.focus({preventScroll:true});try{canvas.setPointerCapture(ev.pointerId)}catch{}
  const a=sites.find(x=>x.id===ev.target.dataset.id);
  swipe={x:ev.clientX,y:ev.clientY,travel:0,lastX:ev.clientX,lastY:ev.clientY,start:performance.now(),hero:hypot(px-ev.clientX,py-ev.clientY)<80*u};
  if(arcade&&Living.needs()&&hypot(swipe.x-Living.heart().x,swipe.y-Living.heart().y)<max(30,34*u)){Living.orbit();swipe=null;return}
  if(typeof Takeoff!=="undefined"&&Takeoff.hit(swipe)){swipe=null;return}
  if(casting&&a?.kind==='idea'){directed(a);swipe=null;return}
  directed(a||swipe)
}
for(const el of [canvas,$('sites')])el.addEventListener('pointerdown',pointer);
function inkPoint(ev){
  if(!swipe||!ev.isPrimary||phase===5)return;
  const point={x:ev.clientX,y:ev.clientY};
  if(!arcade){go(point);return}
  const d=hypot(point.x-swipe.lastX,point.y-swipe.lastY);
  if(d<max(5,unit*.022))return;
  swipe.lastX=point.x;swipe.lastY=point.y;swipe.travel+=d;
  if(!aim){go(point);return}
  // Preserve a quick circle even if the pointer outruns the inventor.
  if(pen.length>104)pen.splice(0,2);
  pen.push(point)
}
canvas.onpointermove=ev=>{if(ev.buttons)inkPoint(ev)};
$('sites').addEventListener('pointermove',ev=>{if(ev.buttons)inkPoint(ev)});
$('sites').addEventListener('pointerup',ev=>canvas.onpointerup(ev));
canvas.onpointerup=ev=>{
  if(swipe&&ev.isPrimary){
    if(arcade&&swipe.travel>0)inkPoint(ev);
    const dx=ev.clientX-swipe.x,dy=ev.clientY-swipe.y;
    if(swipe.hero&&!(arcade&&(run.justClosed>clock||swipe.travel>hypot(dx,dy)*1.15))&&performance.now()-swipe.start<280&&hypot(dx,dy)>32){
      const nearest=sites.filter(relevant).map(a=>({a,err:abs((a.x-px)*dy-(a.y-py)*dx)/hypot(dx,dy),dot:(a.x-px)*dx+(a.y-py)*dy}))
      .filter(o=>o.dot>0&&o.err<64*u).sort((a,b)=>a.dot-b.dot)[0];
      if(nearest)go(nearest.a)
    }
    swipe=null
  }
};
canvas.onpointercancel=()=>{pen.length=0;swipe=aim=null};
$('sites').addEventListener('pointercancel',canvas.onpointercancel);
document.addEventListener('keydown',ev=>{
  const k=ev.key.toLowerCase();
  if(ev.altKey||ev.ctrlKey||ev.metaKey||page)return;
  if(arcade&&phase===5){
    // A guidance pulse can arm a card. Keep number shortcuts and navigation
    // available there. Tab, links and unrelated controls retain native behavior.
    const card=ev.target.closest('#fork [data-pick]');
    if(card){
      if(ev.repeat&&['enter',' '].includes(k)){ev.preventDefault();return}
      if(/^[123]$/.test(k)&&forkKey(ev,k))return;
      if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k)){
        forkKey(ev,k);
        $('fork').querySelectorAll('[data-pick]')[forkIndex]?.focus({preventScroll:true});
        return
      }
    }else if(!ev.target.closest('button,a')&&forkKey(ev,k))return
  }
  if(arcade&&k==='e'&&!ev.repeat&&phase<4){ev.preventDefault();unlock();sendEcho();return}
  if(k==='q'&&arcade&&!ev.repeat){ev.preventDefault();Living.prime();return}
  if(k==='f'&&!ev.repeat){ev.preventDefault();switchCast();return}
  if(k==='p'||k==='escape'){ev.preventDefault();if(!ev.repeat)openPage('pause');return}
  if((k===' '||k==='enter')&&ev.target.closest('button,a'))return;
  if(k===' '||k==='enter'){
    ev.preventDefault();unlock();if(ev.repeat)return;
    if(k===' ')dash();else if(typeof Takeoff==='undefined'||!Takeoff.guide()){const a=nextTarget();if(a){directed(a);if(arcade&&a.boss&&dist(a)<unit*.205)dash()}}
  }
  if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k)){
    ev.preventDefault();unlock();aim=null;pen.length=0;if(arcade)autoBoss=false;active=true;held.add(k);canvas.focus({preventScroll:true})
  }
});
document.addEventListener('keyup',ev=>held.delete(ev.key.toLowerCase()));
addEventListener('pagehide',save);addEventListener('blur',()=>{stop();save()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();save()}});
addEventListener('resize',()=>layout());
