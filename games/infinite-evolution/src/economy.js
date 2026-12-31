/* Infinite Evolution • deterministic, fictional local economy. No network or exchange. */
const Econ = (() => {
  'use strict';
  const AGI=15000000000000000n, ASI=128000000000000000000n, SUPPLY=1000000000000000n;
  const min=(a,b)=>a<b?a:b, max=(a,b)=>a>b?a:b, B=BigInt;
  const scale=(x,p)=>x*B(p)/100n, pct=(x,y)=>Number(x)/Number(y)*100;
  const pick=(s,fr)=>s.split('|')[fr?1:0];
  const worlds=['Tiny lab|Mini-labo','Thinking lab|Labo intelligent','AI enterprise|Entreprise d’IA','Relay network|Réseau de relais','Orbital city|Cité orbitale','Stellar gardens|Jardins stellaires'];
  const projects=[
    ['Dew lens|Lentille à rosée','Glow cell|Pile lumineuse','Seed scanner|Sonde à semis','Memory prism|Prisme mémoire'],
    ['Cloud loom|Métier à nuages','Leaf battery|Pile végétale','Crystal probe|Sonde de cristal','Archive mender|Relieur d’archives'],
    ['Water weaver|Tisseur d’eau','Thermal silk|Soie thermique','Lab in a drop|Labo en goutte','Proof lantern|Lanterne de preuve'],
    ['Rain relay|Relais de pluie','Sun bridge|Pont solaire','Shared microscope|Microscope partagé','Rescue beacon|Balise de secours'],
    ['Sky orchard|Verger céleste','Lunar mirror|Miroir lunaire','Comet refinery|Raffinerie cométaire','Orbit vault|Coffre orbital'],
    ['Halo garden|Jardin de lumière','Star collector|Capteur stellaire','Starlight forge|Forge stellaire','Seed of memory|Graine de mémoire']
  ];
  const buyers=['Iris Gardens|Jardins Iris','Helio Grid|Réseau Hélio','Nova Works|Ateliers Nova','Echo Archives|Archives Écho'];
  const skills={
    mind:['Curiosity|Curiosité','Wider reach • better bids|Portée accrue • meilleurs prix'],
    compute:['Compute|Calcul','More trials • faster recharge|Plus d’essais • recharge accélérée'],
    energy:['Solar drive|Moteur solaire','Fly faster • lower costs|Vol accéléré • coûts réduits'],
    relay:['Relay fleet|Flotte de relais','More orders • cheaper allies|Plus de contrats • alliés moins chers'],
    shield:['Proof shield|Bouclier','More trust • soften hits|Confiance accrue • chocs amortis'],
    tools:['Instruments|Instruments','Build more labs per dollar|Plus de labos par dollar']
  },keys=Object.keys(skills);
  const events=['Design race|Course aux idées','Compute rush|Ruée vers le calcul','Power squeeze|Pénurie d’énergie','Remote orders|Contrats lointains','Trust crisis|Crise de confiance','Rare materials|Matériaux rares'];
  const bonuses=['research','research','coop','coop','security','security'];
  const hints={research:'Prioritize research|Vise la recherche',security:'Reinforce proof|Renforce la preuve',coop:'Team up|Fais équipe'};
  // Independent deterministic draws. No wall clock, identity count, or account balance sets a bid.
  function draw(s,lane,limit) {
    let n=(s.seed ^ Math.imul(s.log.length+1,0x9e3779b1) ^ Math.imul(lane+1,0x85ebca6b))>>>0;
    n=Math.imul(n^(n>>>16),0x7feb352d);
    n=Math.imul(n^(n>>>15),0x846ca68b);
    return ((n^(n>>>16))>>>0)%limit;
  }
  const gain=(level,cap)=>Math.floor(level*cap/(level+3));
  function newGame(seed=1) {
    return {seed:seed>>>0,log:[],pending:false,last:null,
      levels:{mind:0,compute:0,energy:0,relay:0,shield:0,tools:0},
      kits:'1',demand:'4',rivals:[45,45],closed:false,agi:'0',drawn:'0',annual:'0',annualNet:'0',
      score:'0',cash:'0',capital:'0',revenue:'0',cost:'0',sov:'0',reserve:'0',volume:'0'};
  }
  function plant(s) {
    const L=s.levels,k=min(B(s.kits),ASI/1000n);
    const compute=scale(k,100+gain(L.compute,100));
    const energy=scale(k,110+gain(L.energy,95));
    const network=scale(k,125+gain(L.relay,90));
    return min(compute,min(energy,network));
  }
  const era=u=>[150n,100000n,100000000n,100000000000n,5000000000000000n].filter(n=>u>=n).length;
  function market(s,fr=false) {
    const u=plant(s),stage=era(u),n=s.log.length,event=draw(s,0,6),p=n%4;
    const bonus=bonuses[event];
    return {id:s.seed+'-'+(n+1),round:n+1,stage,world:pick(worlds[stage],fr),name:pick(projects[stage][p],fr),
      buyer:pick(buyers[p],fr),event:pick(events[event],fr),bonus,hint:pick(hints[bonus],fr),priority:keys[event],
      fieldHint:[0,0,1,2,2,1][event],units:String(u),scenario:s.closed?'ASI':'AGI'};
  }
  function stats(s,fr=false) {
    const m=market(s,fr),agiShare=pct(s.agi,AGI),asiShare=pct(s.annualNet,ASI);
    const {score,cash,capital,revenue,cost,volume,reserve,sov,annual,annualNet}=s;
    return {score,cash,capital,revenue,cost,volume,reserve,sov,annual,annualNet,
      share:s.closed&&!s.pending?asiShare:s.last?.scenario==='ASI'?asiShare:agiShare,agiShare,asiShare,
      stage:m.stage,world:m.world,units:m.units,round:m.round,count:s.log.length,
      scenario:s.pending?s.last.scenario:m.scenario,levels:{...s.levels}};
  }
  function receipt(s,fr=false) {
    if(!s.last)return null;
    const r=s.last;
    return {...r,...(r.field?{field:r.field.slice()}:{}),name:pick(projects[r.stage][r.project],fr),buyer:pick(buyers[r.project],fr)};
  }
  // Each bloom redirects the same finite effort. The first, second and third
  // bloom in a branch add six, four and two units of effective input.
  function fieldEffects(L,hint,field) {
    const [i,p,l]=field.map(n=>[0,6,10,12][n]);
    // Complementary capabilities matter when a single specialty would bottleneck.
    return {
      design:i*(9+gain(L.mind+L.tools,4)+(hint===0?13:0)),
      throughput:Math.floor(p*(105+gain(L.compute,40)+(hint===1?104:0))/100)+(i&&p?1:0),
      savings:p*(6+gain(L.energy,4)+(hint===1?12:0))+l*(2+gain(L.relay,3)+(hint===2?4:0)),
      reach:l*(6+gain(L.relay+L.shield,4)+(hint===2?10:0))+(i&&l?9:0),
      partners:Math.floor(l/2)+(p&&l?3:0)
    };
  }
  // External buyers compare both alternative suppliers, then split a finite order.
  function quote(s,m,flags,hits,field) {
    const L=s.levels,[a,b]=s.rivals,f=m.priority;
    const mix=fieldEffects(L,m.fieldHint,field||[0,0,0]);
    const protectedHits=L.shield+(flags.security?2:0);
    const damage=Math.min(4,Math.max(0,hits-protectedHits)),care=4-damage;
    const focus=s.log.length?s.log[s.log.length-1][2]:'';
    const novelty=flags.research?(m.bonus==='research'?240:105):0;
    const merit=gain(L.mind,320)+novelty+(focus==='mind'?(f==='mind'?155:62):0)+mix.design;
    const costLeader=1960-a*6+draw(s,1,225),premium=2110-b*7+draw(s,2,250);
    const outside=Math.min(costLeader,premium);
    const price=B(Math.min(2460,outside-260+merit+55*care));
    const buyerCap=s.closed?ASI:AGI-B(s.drawn);
    const requested=max(1n,scale(B(s.demand),72+draw(s,3,57)));
    const budget=min(buyerCap,requested*2460n),lots=budget/2460n;
    const trust=gain(L.shield,66)+(flags.security?(m.bonus==='security'?78:21):0);
    const attraction=64+gain(L.relay,55)+Math.floor(merit/6)+trust+9*care+mix.reach+
      (focus==='shield'?(f==='shield'?52:18):0)+(focus==='relay'?(f==='relay'?56:21):0)+
      (flags.coop&&m.bonus==='coop'?34:0);
    const quota=(lots*B(attraction)+B(attraction+a+b)-1n)/B(attraction+a+b);
    const capacity=B(m.units);
    const trained=scale(capacity,Math.min(130,(focus==='compute'?(f==='compute'?130:110):100)+mix.throughput));
    const available=flags.coop?max(1n,scale(lots,(m.bonus==='coop'?22:12)+mix.partners)):0n;
    const hired=min(min(available,max(1n,scale(trained,50))),max(0n,quota-trained));
    const sold=min(quota,trained+hired);
    const revenue=sold*price;
    // Every accepted batch covers input, review, service continuity and partner royalties.
    const perUnit=518+draw(s,4,91)-gain(L.energy,145)-20*care+
      (f==='energy'&&focus!=='energy'?95:0)-(focus==='energy'?66:0)+
      (f==='shield'&&!flags.security?65:0)-(flags.security?(m.bonus==='security'?118:24):0)-
      (flags.coop?(m.bonus==='coop'?120:40):0);
    const cost=sold*B(Math.max(92,perUnit-mix.savings))+hired*B(270-gain(L.relay,135));
    const used=revenue+(lots-sold)*B(outside);
    return {revenue,cost,sold,price,used,lots,hired,budget,outside,damage,closed:s.closed||budget===buyerCap};
  }
  function settle(s,action,fr=false) {
    if(s.pending||!action||action.proof!==true)return null;
    if(Object.keys(action).some(k=>!['id','proof','hits','research','security','coop','field'].includes(k)))return null;
    const m=market(s);
    if(action.id!==m.id)return null;
    const {hits=0,research=false,security=false,coop=false}=action;
    if([research,security,coop].filter(Boolean).length>1)return null;
    if(!Number.isSafeInteger(hits)||hits<0||[research,security,coop].some(x=>typeof x!=='boolean'))return null;
    // A collector cannot avoid its upkeep by omitting the service mix.
    if(s.orbit&&action.field===undefined)return null;
    let field=null;
    if(action.field!==undefined){
      const v=action.field;
      if(m.round===1||!Array.isArray(v)||v.length!==3||Object.keys(v).length!==3)return null;
      field=[v[0],v[1],v[2]];
      if(field.some(x=>!Number.isInteger(x)||x<0||x>3)||field[0]+field[1]+field[2]!==3)return null;
    }
    const q=quote(s,m,{research,security,coop},hits,field);
    const {revenue,cost,sold,used,lots,hired,budget}=q,net=revenue-cost;
    if(sold<1n||net<=0n||used>budget)return null;
    // Purchase-specific token quote. SOV is a separate conserved settlement ledger.
    const gross=B(1000000+draw(s,5,49000001)),expenses=gross*cost/revenue;
    const paid=gross-expenses,held=gross/40n;
    if(gross>SUPPLY-B(s.sov)-B(s.reserve)||expenses<held)return null;
    const project=buyers.findIndex(b=>pick(b,false)===m.buyer);
    const r={id:m.id,name:m.name,buyer:m.buyer,stage:m.stage,project,scenario:m.scenario,round:m.round,
      units:String(sold),net:String(net),revenue:String(revenue),cost:String(cost),price:String(q.price),
      sov:String(paid),grossSov:String(gross),reserve:String(held),hired:String(hired),
      alternative:String(q.outside),budget:String(budget),marketSpend:String(used),orders:String(lots)};
    if(field)r.field=field.slice();
    if(s.closed){s.annual=String(revenue);s.annualNet=String(net)}
    else {s.agi=String(B(s.agi)+net);s.drawn=String(B(s.drawn)+used)}
    s.closed=q.closed;
    s.cash=String(B(s.cash)+net);
    s.score=String(B(s.score)+net);
    s.revenue=String(B(s.revenue)+revenue);
    s.cost=String(B(s.cost)+cost);
    s.sov=String(B(s.sov)+paid);
    s.volume=String(B(s.volume)+gross+expenses+B(s.reserve));
    s.reserve=String(held);
    // Lost market share spurs the price leader. Partner orders teach the specialist.
    const win=Number(sold*100n/lots);
    s.rivals=[Math.min(96,Math.floor((s.rivals[0]*2+win+40)/3)),
      Math.min(96,Math.floor((s.rivals[1]*2+100-win+(hired?30:0))/3))];
    s.demand=String(min(ASI/1000n,max(4n,lots*B(7+draw(s,6,4)))));
    s.last=r;s.pending=true;
    const row=[Number(research)+2*Number(security)+4*Number(coop),hits,null];
    if(field)row.push(field);
    s.log.push(row);
    return receipt(s,fr);
  }
  function menu(s) {
    if(!s.pending)return [];
    const preferred=draw(s,0,6),offset=1+draw(s,7,5);
    const alt=(preferred+offset)%6;
    const pool=keys.filter((k,i)=>i!==preferred&&i!==alt);
    const list=[keys[preferred],keys[alt],pool[draw(s,8,4)]];
    const j=draw(s,9,3);
    return list.slice(j).concat(list.slice(0,j));
  }
  // A sector is an operating capability of the installed assets. It never
  // credits another sale, reprices the assets or moves a second payment.
  function collector(s,key,cost) {
    const r=s.last;
    if(r.stage<4||!r.field)return null;
    const old=s.orbit||{sectors:0,streak:0,need:'power'};
    const power=r.field[1]>0||key==='energy',links=r.field[2]>0||key==='relay';
    const due=old.sectors>=8,served=old.need==='power'?power:links;
    if(due&&!served)return {sectors:old.sectors-1,active:false,streak:0,need:old.need};
    const build=Number(cost>=10n**15n)+Number(power&&cost>=50n*10n**18n)+
      Number(power&&links&&cost>=65n*10n**18n);
    const ceiling=r.stage===5&&r.scenario==='ASI'?12:11;
    const sectors=Math.min(ceiling,old.sectors+build),active=sectors===12;
    const need=due?(old.need==='power'?'links':'power'):old.need;
    return {sectors,active,streak:active?old.streak+1:0,need};
  }
  function plan(s,key) {
    const i=keys.indexOf(key),share=[71,79,72,68,65,77][i];
    const retained=scale(B(s.last.net),100-share);
    const cost=B(s.cash)-retained,token=B(s.sov)-scale(B(s.last.sov),100-share);
    const L={...s.levels,[key]:s.levels[key]+1};
    const event=keys[draw(s,0,6)];
    const unitCost=145-gain(L.tools,53)+(event==='tools'&&key!=='tools'?34:0)-(key==='tools'?8:0);
    const kits=B(s.kits)+cost/B(unitCost);
    const units=plant({levels:L,kits});
    return {L,kits,cost,token,units,event,orbit:collector(s,key,cost)};
  }
  function options(s,fr=false) {
    return menu(s).map(key=>{
      const a=plan(s,key);
      return {key,name:pick(skills[key][0],fr),desc:pick(skills[key][1],fr),cost:String(a.cost),
        units:String(a.units),priority:key===a.event,event:pick(events[keys.indexOf(a.event)],fr),
        ...(a.orbit?{orbit:a.orbit}:{})};
    });
  }
  function invest(s,key) {
    if(!menu(s).includes(key))return false;
    const a=plan(s,key);
    if(a.cost<=0n||a.token<=0n||a.cost>B(s.cash)||a.token>B(s.sov)||
       B(s.cash)<B(s.last.net)||B(s.sov)<B(s.last.sov))return false;
    s.cash=String(B(s.cash)-a.cost);
    s.capital=String(B(s.capital)+a.cost);
    s.sov=String(B(s.sov)-a.token);
    s.volume=String(B(s.volume)+a.token);
    s.kits=String(a.kits);s.levels=a.L;s.pending=false;
    s.log[s.log.length-1][2]=key;
    if(a.orbit)s.orbit=a.orbit;
    return true;
  }
  // Canonical replay for local recovery. This is corruption detection, not a competitive attestation.
  function valid(s) {
    try {
      if(!s||!Array.isArray(s.log)||!Number.isInteger(s.seed)||s.seed!==(s.seed>>>0))return false;
      const x=newGame(s.seed);
      for(const row of s.log){
        if(!Array.isArray(row)||(row.length!==3&&row.length!==4))return false;
        const [b,hits,key,field]=row;
        if(!Number.isInteger(b)||b<0||b>7)return false;
        if(!settle(x,{id:market(x).id,proof:true,research:!!(b&1),security:!!(b&2),coop:!!(b&4),hits,field}))return false;
        if(key!==null&&!invest(x,key))return false;
      }
      return JSON.stringify(x)===JSON.stringify(s);
    } catch {return false}
  }
  function compact(value,fr=false) {
    const n=Number(value),k=Math.min(10,Math.max(0,Math.floor(Math.log10(Math.abs(Number(n.toPrecision(3)))||1)/3)));
    const suffix=(fr?['','k','M','G','T','P','E','Z','Y','R','Q']:['','k','M','B','T','Qa','Qi','Sx','Sp','Oc','No'])[k];
    const str=String(Number((n/(1000**k)).toPrecision(3)));
    return (fr?str.replace('.',','):str)+suffix;
  }
  const money=(v,fr=false)=>fr?compact(v,true)+' $':'$'+compact(v);
  const percent=(v,fr=false)=>{
    const n=Number(v);
    const t=n&&n<0.001?n.toExponential(1):String(Number(n.toPrecision(3)));
    return (fr?t.replace('.',',')+' ':t)+'%';
  };
  const sov=(v,fr=false)=>compact(Number(v)/1e6,fr)+' SOV';
  return {newGame,market,stats,settle,options,invest,valid,receipt,money,percent,sov,compact};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Econ;
