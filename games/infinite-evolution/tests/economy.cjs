'use strict';
// Reconstruct both ledgers from receipts. Never read a hidden model parameter for scoring.
const assert=require('node:assert/strict'),E=require('../src/economy.js');
const A=15000000000000000n,Y=128000000000000000000n,S=1000000000000000n;
const B=BigInt,same=assert.strictEqual,clone=structuredClone;
const seeds=128,years=32,strategies=['event','capacity','liquid','balanced','foresight','noPickup','storm'];
const result={},wins={},caps={mind:71,compute:79,energy:72,relay:68,shield:65,tools:77};
const best=(array,score)=>array.reduce((a,b)=>score(a)>=score(b)?a:b);
const pct=(x,y)=>Number(x)/Number(y)*100;
const counters={orders:0,upgrades:0,refusals:0,faults:0,rehydrations:0};
function reject(s,f){
  const old=JSON.stringify(s);assert(!f());same(JSON.stringify(s),old);counters.refusals++;
}
function tamper(s,f){
  const changed=clone(s);f(changed);same(E.valid(changed),false);counters.faults++;
}
function checkInput(){
  const s=E.newGame(7),a={id:E.market(s).id,proof:true};
  for(const bad of [null,{}, {proof:1},{proof:false},{proof:'yes'},{id:'other'},
    {hits:1.1},{hits:-1},{hits:NaN},{hits:Number.MAX_SAFE_INTEGER+1},
    {research:1},{research:true,coop:true},{security:true,coop:true},{security:'yes'},
    {buyer:'self'},{price:'9999999'},{identity:'second'},{bonus:'research'}]){
    const cmd=bad===null?bad:bad.proof===undefined&&Object.keys(bad).length===0?bad:{...a,...bad};
    reject(s,()=>E.settle(s,cmd));
  }
  reject(s,()=>E.invest(s,'tools'));
  const empty={...s,sov:String(S)};
  reject(empty,()=>E.settle(empty,a));
  assert(E.settle(s,a));
  assert(E.valid(JSON.parse(JSON.stringify(s))));
  reject(s,()=>E.settle(s,{id:E.market(s).id,proof:true}));
  const broke={...s,sov:'0',cash:'0'};
  reject(broke,()=>E.invest(broke,E.options(broke)[0].key));
  // Only canonical replay may restore the save.
  for(const f of [q=>q.last.net='0',q=>q.score='1',q=>q.reserve='1',q=>q.pending=false,
    q=>q.rivals[0]+=1,q=>q.log.push(q.log[0]),q=>q.log[0][0]=3,q=>q.log[0][0]=1,
    q=>q.log[0][1]=-1,q=>q.log[0][2]='tools',q=>q.levels.energy=500,q=>q.seed=-1])tamper(s,f);
  const k=E.options(s)[0].key;
  assert(E.invest(s,k));
  tamper(s,q=>q.log[0][2]='none');
  tamper(s,q=>q.log=[]);
  same(E.money(15000000000000000n),'$15Qa');same(E.money(Y,true),'128E $');
  same(E.percent(7.89,true),'7,89 %');same(E.sov('1250000',true),'1,25 SOV');
  assert(E.market(s,true).name!==E.market(s).name);
  same(E.receipt(s,true).name,'Lentille à rosée');
}
// Original engine fixture, seed 20261231. Keep old three-item rows and the exact
// serialized state both before and after choosing upgrade 24.
function legacy(){
  const s=E.newGame(20261231);
  const snapshot=()=>require('node:crypto').createHash('sha256').update(JSON.stringify(s)).digest('hex');
  for(let n=1;n<=24;n++){
    const m=E.market(s);
    assert(E.settle(s,{id:m.id,proof:true,[m.bonus]:true,hits:n%3}));
    same(s.log.at(-1).length,3);
    if(n===24){
      same(snapshot(),'ef5139cc6161bd999f71802c61989ca8250cf914b6c8ce898fa07cf1be6b6b9f');
      assert(E.valid(JSON.parse(JSON.stringify(s))));
    }
    assert(E.invest(s,E.options(s)[n%3].key));
  }
  same(snapshot(),'b73f48a4b50a60cb15d4c0a85af205f691fabe621d33cd2c8d7940568282b35b');
  assert(E.valid(JSON.parse(JSON.stringify(s))));
}
function command(s,style){
  const m=E.market(s);
  const cmd={id:m.id,proof:true,hits:style==='storm'?12:Number((m.round+s.seed)%5===0)};
  if(!['storm','noPickup'].includes(style))cmd[m.bonus]=true;
  return cmd;
}
function choose(s,opts,style){
  if(style==='event')return opts.find(o=>o.priority);
  if(style==='capacity')return best(opts,o=>B(o.units));
  if(style==='liquid')return best(opts,o=>-B(o.cost));
  // Perfect next-round information is deliberately more than a first-time player has.
  if(style==='foresight')return best(opts,o=>{
    const next=clone(s);assert(E.invest(next,o.key));return B(E.settle(next,command(next,style)).net);
  });
  return best(opts,o=>-s.levels[o.key]); // Also used for the two control groups.
}
function run(seed,style,rounds=years){
  let s=E.newGame(seed);
  let cash=0n,capital=0n,rev=0n,cost=0n,owner=0n,other=S,reserve=0n,volume=0n;
  let drawn=0n,agi=0n,annual=0n,annualNet=0n,stellar=0,frontier=0;
  const ids=new Set(),visited=new Set();
  function reconcile(){
    const t=E.stats(s);
    same(B(t.score),rev-cost);same(B(t.score),cash+capital);
    same(B(t.cash),cash);same(B(t.capital),capital);same(B(t.revenue),rev);same(B(t.cost),cost);
    same(B(t.sov),owner);same(B(t.reserve),reserve);same(B(t.volume),volume);
    same(B(t.annual),annual);same(B(t.annualNet),annualNet);same(B(s.drawn),drawn);
    same(t.agiShare,pct(agi,A));same(t.asiShare,pct(annualNet,Y));
    same(t.share,t.scenario==='AGI'?t.agiShare:t.asiShare);
    same(owner+reserve+other,S);
    assert([cash,capital,owner,other,reserve].every(n=>n>=0n));
    assert(drawn<=A&&agi<=drawn&&annual<=Y&&t.share>=0&&t.share<=100);
  }
  for(let round=1;round<=rounds;round++){
    const m=E.market(s),cmd=command(s,style);
    same(m.round,round);same(E.options(s).length,0);visited.add(m.stage);
    if(!stellar&&m.stage===5)stellar=round;
    const r=E.settle(s,cmd);assert(r);counters.orders++;
    same(r.id,m.id);same(r.name,m.name);same(r.scenario,m.scenario);
    assert(!ids.has(r.id));ids.add(r.id);
    const sold=B(r.units),lots=B(r.orders),partner=B(r.hired);
    const paid=sold*B(r.price),spent=paid+(lots-sold)*B(r.alternative);
    same(B(r.revenue),paid);same(B(r.marketSpend),spent);
    assert(spent<=B(r.budget)&&sold>0n&&sold<=lots&&paid>B(r.cost)&&B(r.cost)>0n);
    assert(sold-partner<=B(m.units)*130n/100n&&(!partner||cmd.coop));
    const net=paid-B(r.cost);same(B(r.net),net);
    if(r.scenario==='AGI'){assert(!annual);agi+=net;drawn+=spent}
    else {annual=paid;annualNet=net;assert(spent<=Y)}
    rev+=paid;cost+=B(r.cost);cash+=net;
    const gross=B(r.grossSov),expenses=gross*B(r.cost)/paid,held=gross/40n;
    same(gross-expenses,B(r.sov));assert(held>0n&&held<=expenses&&other>=gross);
    other+=reserve+expenses-held-gross;owner+=gross-expenses;
    volume+=gross+expenses+reserve;reserve=held;
    reconcile();
    reject(s,()=>E.settle(s,cmd));
    const opts=E.options(s);
    same(new Set(opts.map(o=>o.key)).size,3);same(opts.filter(o=>o.priority).length,1);
    reject(s,()=>E.invest(s,'unknown'));
    const opt=choose(s,opts,style),retained=BigInt(100-caps[opt.key]);
    const invested=cash-net*retained/100n,tokens=owner-(gross-expenses)*retained/100n;
    same(B(opt.cost),invested);assert(invested<=cash&&tokens<=owner);
    assert(E.invest(s,opt.key));counters.upgrades++;
    same(E.market(s).units,opt.units);
    same(E.market(s).priority===opt.key,opt.priority);
    cash-=invested;capital+=invested;
    owner-=tokens;other+=tokens;volume+=tokens;
    reconcile();
    reject(s,()=>E.settle(s,cmd));reject(s,()=>E.invest(s,opt.key));
    if(round>rounds-8)frontier+=pct(annualNet,Y)/8;
    if([1,13,rounds].includes(round)){
      s=JSON.parse(JSON.stringify(s));assert(E.valid(s));counters.rehydrations++;
    }
  }
  same(visited.size,6);assert(stellar&&annual>0n);
  return {agi:pct(agi,A),frontier,stellar};
}
legacy();
checkInput();
for(const style of strategies){
  result[style]={agi:0,frontier:0,first:Infinity,last:0};wins[style]={agi:0,frontier:0};
}
for(let seed=1;seed<=seeds;seed++){
  const sample={};
  for(const style of strategies){
    const x=sample[style]=run(seed,style),r=result[style];
    r.agi+=x.agi/seeds;r.frontier+=x.frontier/seeds;
    r.first=Math.min(r.first,x.stellar);r.last=Math.max(r.last,x.stellar);
  }
  for(const field of ['agi','frontier']){
    const max=Math.max(...strategies.map(style=>sample[style][field]));
    for(const style of strategies)if(sample[style][field]===max)wins[style][field]++;
  }
}
// Long continuity check far beyond Number.MAX_SAFE_INTEGER in both annual and lifetime amounts.
run(0xffffffff,'balanced',512);
for(const style of strategies)for(const f of ['agi','frontier'])result[style][f]=Number(result[style][f].toFixed(3));
console.log(JSON.stringify({seeds,years,counters,result,wins},null,2));
