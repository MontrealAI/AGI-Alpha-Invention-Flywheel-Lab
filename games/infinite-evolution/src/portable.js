// Portable flight checkpoints. Read and write this game's memory directly.
// No network, account, storage permission, import on launch or balance merging.
function portablePanel(){
  return '<section id="checkpoints" aria-label="'+t('Portable save','Sauvegarde portable')+'">'+
    '<div class="prefs"><button type="button" id="exportSave">'+t('Export save','Exporter la partie')+'</button>'+
    '<button type="button" id="importSave">'+t('Import save','Importer une partie')+'</button></div>'+
    '<input id="saveFile" type="file" accept=".json,application/json" hidden aria-label="'+t('Choose save file','Choisir une sauvegarde')+'">'+
    '<p class="small" id="saveFeedback" role="status" aria-live="polite">'+
    t('Save your progress as a JSON file. Keep a copy before leaving if browser storage is unavailable.',
      'Garde ta progression dans un fichier JSON. Si le stockage est inaccessible, exporte ta partie avant de quitter.')+'</p>'+
    '<div id="saveChoices" hidden><div class="prefs"><button type="button" id="restoreSave" class="primary">'+
    t('Replace this run','Remplacer cette partie')+'</button><button type="button" id="cancelSave">'+
    t('Cancel','Annuler')+'</button></div></div></section>';
}
// Match the mode and its course before restoring any progress.
const portableSprint=()=>typeof sprint!=='undefined'&&sprint;
const portableSky=()=>portableSprint()?'sprint-'+sprintSeed:
  typeof practice!=='undefined'&&practice?'practice':typeof daily==='string'?daily:'';
function flightData(){
  return {format:'Infinite Evolution Arcade / 1',sky:portableSky(),mode:arcade?'arcade':'garden',
    e,best,skyBest,eightBest,eight,
    ...(portableSprint()&&typeof Sprint!=='undefined'?{race:Sprint.state()}:{}),
    f:{...(arcade?{weave:run}:{}),id:model.id,done,phase,hits,bonus,chain,flightTime,x:px/w,y:py/h,
      clock,cool,blocked,streak,lastLeaf,immune,parries,cleared,garden,rush,flip,casting}};
}
function readCheckpoint(data){
  const check=ok=>{if(!ok)throw Error('checkpoint')};
  // Never interpret user-provided names, URLs, markup or instructions.
  const record=JSON.parse(data,(k,v)=>{
    check(!['__proto__','prototype','constructor','toString','valueOf'].includes(k));
    if(typeof v==='number')check(Number.isFinite(v));
    return v
  });
  check(record?.format==='Infinite Evolution Arcade / 1');
  check(record.mode===(arcade?'arcade':'garden')&&record.sky===portableSky());
  const {e:s,f}=record,scalar=x=>Number.isFinite(x)&&Math.abs(x)<1e10;
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  const rate=n=>scalar(n)&&n>=0&&n<=1;
  check(Array.isArray(s?.log)&&s.log.length<=50000&&Econ.valid(s));
  if(portableSky())check(s.seed===seed());
  if(portableSprint())check(s.log.length<4||(s.log.length===4&&s.pending));
  for(const key of ['best','skyBest','eightBest','eight'])check(typeof record[key]==='string'&&/^\d{1,32}$/.test(record[key]));
  const m=s.pending?Econ.receipt(s):Econ.market(s);
  check(f&&f.id===m.id&&nat(f.phase)&&f.phase<=5&&s.pending===(f.phase>=4));
  check(f.phase!==4||m.round%5===0);
  check(Array.isArray(f.done)&&f.done.length<=3&&new Set(f.done).size===f.done.length&&
    f.done.every(id=>typeof id==='string'&&/^idea[0-4]$/.test(id)&&(m.round!==1||+id[4]<3)));
  check(s.pending||(f.phase>0)===(f.done.length===3));
  check(f.bonus===''||(m.round>1&&names.includes(f.bonus)));
  check([f.chain,f.parries,f.hits,f.streak].every(nat)&&rate(f.x)&&rate(f.y));
  check([f.flip,f.lastLeaf,f.cool,f.rush,f.immune,f.clock,f.flightTime].every(scalar));
  check(f.clock>=0&&f.flightTime>=0&&f.cool>=0&&f.cool<=3);
  check([f.casting,f.blocked].every(v=>typeof v==='boolean')&&[1,-1].includes(f.flip));
  check(f.cleared&&typeof f.cleared==='object'&&Object.values(f.cleared).every(scalar));
  const g=f.garden;
  check(Array.isArray(g?.beds)&&g.beds.length===5&&g.beds.every((b,i)=>b&&nat(b.life)&&
    nat(b.kind)&&b.kind<3&&rate(b.juice)&&rate(b.rate)&&b.picked===f.done.includes('idea'+i)));
  check(Array.isArray(g.gear)&&g.gear.length===3&&g.gear.every(rate)&&scalar(g.age)&&g.age>=0);
  check(nat(g.spent)&&g.spent<=2&&Array.isArray(g.echoes)&&g.echoes.length<=g.spent&&
    g.echoes.every(i=>nat(i)&&i<5));
  check(!g.helper||(nat(g.helper.i)&&g.helper.i<5&&rate(g.helper.x)&&rate(g.helper.y)));
  if(arcade){
    const q=f.weave,curve=v=>Array.isArray(v)&&v.length<440&&v.every(p=>scalar(p?.x)&&scalar(p.y)&&Math.abs(p.x)<4&&Math.abs(p.y)<4);
    const initial=Foes.wave(s.seed,m.round,m.stage);
    check(q?.id===m.id&&Array.isArray(q.pack)&&q.pack.length===initial.length);
    check([q.route,q.capture,q.echo].every(curve));
    check([q.power,q.armor,q.crown,q.streak,q.record,q.loops].every(nat)&&q.armor>0&&q.armor<=3);
    check(q.crown<=(m.round%4===0?1+Number(m.round>=12):0)&&[q.comet,q.last,q.justClosed,q.ghost].every(scalar));
    check(Array.isArray(q.gone)&&q.gone.length===q.power&&q.gone.length<=110&&new Set(q.gone).size===q.gone.length&&q.gone.every(i=>nat(i)&&i<110));
    check(q.ban&&typeof q.ban==='object'&&Object.values(q.ban).every(scalar));
    for(const [i,a] of q.pack.entries()){
      const z=initial[i];
      check(a?.i===i&&a.kind===z.kind&&[a.x,a.y,a.tx,a.ty].every(rate)&&[a.phase,a.vx,a.vy,a.wait,a.rest,a.warning].every(scalar));
      check(typeof a.charging==='boolean'&&a.side===z.side);
      if(a.charging||a.warning)check(scalar(a.wind)&&a.wind>0&&scalar(a.strike)&&a.strike>0&&a.strike<5);
      if(z.kind==='slicer')check(a.ax===z.ax&&a.ay===z.ay&&a.cross===z.cross);
      if(z.kind==='mimic')check(scalar(a.sample)&&Array.isArray(a.trail)&&a.trail.length<=7&&a.trail.every(pair=>Array.isArray(pair)&&pair.length===2&&pair.every(scalar)));
      check(!a.bow||curve(a.bow)&&a.bow.length<=12);
      if(z.kind==='titan'&&z.mask!==undefined)a.mask=z.mask;
    }
    if(q.life!==undefined)check(Living.valid(q.life)&&!q.life.stolen.some(i=>q.gone.includes(i)));
    if(q.rsi!==undefined)check(typeof Recursion!=='undefined'&&Recursion.valid(q.rsi)&&q.rsi.round===m.round&&q.memory);
    if(q.anchor!==undefined)check(nat(q.anchor)&&q.anchor<110);
    if(q.memory!==undefined)check(typeof FlightSchool!=='undefined'&&FlightSchool.valid(q.memory));
  }
  return record;
}
function bindPortable(){
  const area=$('checkpoints');
  if(!area||area.dataset.bound)return;
  area.dataset.bound='true';
  area.addEventListener('click',ev=>ev.stopPropagation());
  const choose=$('saveFile'),apply=$('restoreSave'),box=$('saveChoices');
  const note=x=>{$('saveFeedback').textContent=x};
  let incoming=null,ticket=0;
  function clear(){incoming=null;box.hidden=true;choose.value='';ticket++}
  $('exportSave').onclick=()=>{
    clear();
    try{
      const payload=JSON.stringify(flightData());
      const blob=new Blob([payload],{type:'application/json'});
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);
      a.download='Luma-'+(portableSky()||'flight')+'-'+e.log.length+'.json';
      area.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      note(t('Download requested. Check your downloads before leaving.','Téléchargement demandé. Vérifie tes téléchargements avant de quitter.'))
      // Only a successful export request from this open panel enables departure
      // during temporary play. The player confirms that the file actually arrived.
      area.dataset.exported='1';
      const next=$('confirmDeparture');
      if(next?.dataset.route){next.hidden=false;next.focus()}
    }catch{
      note(t('Could not export. Keep this tab open.','Exportation impossible. Garde cet onglet ouvert.'))
    }
  };
  $('importSave').onclick=()=>{clear();choose.click()};
  choose.onchange=async()=>{
    const file=choose.files?.[0],current=++ticket;if(!file)return;
    try{
      if(file.size>8*1024*1024)throw Error('size');
      const payload=await file.text();
      if(!area.isConnected||current!==ticket||page!=='pause')return;
      incoming=readCheckpoint(payload);
      const amount=v=>new Intl.NumberFormat(fr?'fr-CA':'en-US').format(BigInt(v));
      const s=incoming.e;
      note(t('Replace this run? Export first to keep it. File contains ','Remplacer cette partie ? Exporte-la d’abord pour la garder. Le fichier contient ')+
        s.log.length+t(' deliveries · ',' livraisons · ')+amount(s.score)+t(' fictional US$.',' $ US fictifs.')+
        (s.pending?t(' An upgrade is waiting.',' Une amélioration est en attente.'):''));
      box.hidden=false;$('cancelSave').focus()
    }catch{
      if(area.isConnected&&current===ticket){
        clear();note(t('Invalid file or different edition, sky or mode. Your run is unchanged.',
                        'Fichier invalide ou édition, ciel ou mode incompatible. Ta partie est intacte.'))
      }
    }
  };
  $('cancelSave').onclick=()=>{
    clear();note(t('Nothing changed.','Ta partie est intacte.'));$('importSave').focus()
  };
  apply.onclick=()=>{
    if(!incoming||page!=='pause'||!area.isConnected)return;
    const data=incoming;clear();
    const larger=(a,b)=>BigInt(a)>BigInt(b)?a:b;
    const same=data.e.seed===e.seed;
    stop();if(arcade){hideFork();run=null}
    best=larger(best,data.best);eightBest=larger(eightBest,data.eightBest);
    skyBest=same?larger(skyBest,data.skyBest):data.skyBest;eight=data.eight;
    e=data.e;garden=null;delegate=false;chain=0;sheet.close();page='';previous=0;
    if(portableSprint()&&typeof Sprint!=='undefined')Sprint.restore(data.race??null);
    newFlight(data.f);
    if(!page)canvas.focus({preventScroll:true});
    if(!page&&phase!==5)pop(t('Flight restored','Partie restaurée'),1.4)
  }
}
