// Compare the shipped ledger with only the indicated economics knobs changed.
// Successive policies get the same buyer, events, weather and upgrades on
// each seed. Later capacity and rival strength are endogenous to earlier sales.
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), E=require('../src/economy.js');
const code=fs.readFileSync(__dirname+'/../src/economy.js','utf8'),B=BigInt;
const pilots=['steady','cash','industry','defence','research','signal','cycle','service','adapt','foresight'];
const variants={
  noCopy:[['flags.research?18:64','flags.research?0:0'],['flags.research?3:12','flags.research?0:0']],
  firm:[['flags.research?18:64','flags.research?50:180'],['flags.research?3:12','flags.research?9:36']],
  severe:[['flags.research?18:64','flags.research?100:320'],['flags.research?3:12','flags.research?18:72']],
  lowDemand:[['7+draw(s,6,4)','5+draw(s,6,4)']],
  highDemand:[['7+draw(s,6,4)','9+draw(s,6,4)']],
  highCost:[['518+draw(s,4,91)','638+draw(s,4,91)']],
  aggressive:[['1960-a*6','1860-a*6'],['2110-b*7','2010-b*7']]
};
function variant(name){
  if(name==='shipped')return E;
  let src=code;
  for(const [a,b] of variants[name]){
    assert.equal(src.split(a).length,2);src=src.replace(a,b)
  }
  const module={exports:{}};new Function('module',src)(module);return module.exports
}
const M=32;
const garden=new Function('model','e',fs.readFileSync(__dirname+'/../src/field.js','utf8')+
  '\nreturn newGarden(null).beds.map(v=>v.kind)');
function sets(m,s){
  const kinds=garden(m,s),ways=new Map();
  for(let a=0;a<3;a++)for(let b=a+1;b<4;b++)for(let c=b+1;c<5;c++){
    const f=[0,0,0];for(const i of [a,b,c])f[kinds[i]]++;
    ways.set(String(f),f)
  }
  assert.equal(ways.size,5);
  return Array.from(ways.values());
}
const maxBy=(list,fn)=>{
  let best=null,win;
  for(const value of list){const x=fn(value);if(best===null||x>best){best=x;win=value}}
  return win
};
const fork=s=>({...s,log:s.log.slice()});
const round=x=>Number(x.toFixed(3));
function run(T,seed,policy) {
  let s=T.newGame(seed);T.ascend(s);
  const key={mind:0,compute:1,energy:1,relay:2,shield:2,tools:0};
  let turns=0,first=0,annual=0,copies=0,trial=0,net8=0n;
  const impacts=n=>(n+seed)%7===0?3:(n+seed)%3===0?1:0;
  function play(state,greedy=false) {
    const m=T.market(state),a={id:m.id,proof:true,hits:impacts(m.round)};
    if(m.round===1)return a;
    const available=sets(m,state);
    if(greedy) {
      // Privileged access to every feasible quote. No rejected quotes are used.
      const picks=available.flatMap(field=>['research','coop','security',null].map(id=>(
        {...a,field,...(id?{[id]:true}:{})})));
      return maxBy(picks,cmd=>B(T.settle(fork(state),cmd).net));
    }
    const fav=key[state.log.at(-1)[2]];
    const due=state.orbit?.sectors>=8?state.orbit.need==='power'?1:2:-1;
    const route={
      steady:f=>Number(f.every(x=>x===1)),
      cash:f=>Number(f.every(x=>x===1)),
      industry:f=>f[1]*3+f[2],
      defence:f=>f[2]*3+f[1],
      research:f=>f[0]*3+f[1],
      signal:f=>f[m.fieldHint]*5+Number(f.every(x=>x===1)),
      cycle:f=>m.round%2?5*f[0]+f[2]:Number(f.every(x=>x===1)),
      service:f=>(!f[due]&&due>=0?-40:0)+(String(f)===String(m.copied)?-14:0)+
        4*Number(f[m.fieldHint]>0)+3*f.filter(Boolean).length+2*f[0]+f[2],
      adapt:f=>(!f[due]&&due>=0?-30:0)+(String(f)===String(m.copied)?-18:0)+
        5*f[m.fieldHint]+(f[fav]?6:0)+2*f.filter(Boolean).length
    };
    const bonus={industry:'coop',defence:'security',research:'research'}[policy]||m.bonus;
    return {...a,[bonus]:true,field:maxBy(available,route[policy])};
  }
  for(let n=1;n<=M;n++){
    const cmd=play(s,policy==='foresight'),r=T.settle(s,cmd);
    assert(r);assert(B(r.marketSpend)<=B(r.budget));
    if(n===8)net8=B(s.score);
    if(r.trial)trial++;
    if(r.undercut)copies++;
    if(n>M-8){assert(r.scenario==='ASI');annual+=T.stats(s).asiShare/8}
    const opts=T.options(s);
    const choose={
      steady:o=>-s.levels[o.key],cash:o=>-B(o.cost),industry:o=>B(o.units),
      defence:o=>({shield:6,relay:5,energy:4,mind:3,tools:2,compute:1})[o.key],
      research:o=>({mind:6,tools:5,compute:4,energy:3,relay:2,shield:1})[o.key],
      signal:o=>Number(o.priority),cycle:o=>Number(o.priority),
      service:o=>-s.levels[o.key]+Number(o.priority)*2+
        5*Number(o.orbit?.active||false)+4*Number(o.orbit?.sectors>(s.orbit?.sectors||0)),adapt:o=>Number(o.priority)*4-Math.min(4,s.levels[o.key])+
        6*Number(o.orbit?.active||false)+3*Number(o.orbit?.sectors>(s.orbit?.sectors||0)),
      foresight:o=>{
        // Look ahead by exactly one sale, including market press, pickup and damage.
        const x=fork(s);x.log[x.log.length-1]=x.log.at(-1).slice();assert(T.invest(x,o.key));
        return B(T.settle(x,play(x,true)).net)
      }
    };
    const picked=maxBy(opts,choose[policy]);assert(T.invest(s,picked.key));
    assert.equal(T.stats(s).units,picked.units);
    if(s.orbit?.active){turns++;if(!first)first=n}
  }
  assert(T.valid(JSON.parse(JSON.stringify(s))));
  assert.equal(B(s.revenue)-B(s.cost),B(s.score));assert.equal(B(s.capital)+B(s.cash),B(s.score));
  return {net8B:Number(net8)/1e9,agi:T.stats(s).agiShare,annual,active:turns,first:first||null,trial,copies}
}
function table(name,base,count) {
  const T=variant(name),policies={},wins={},results=[];
  for(let i=0;i<count;i++){
    const seed=(base+65537*i)>>>0;
    const batch=pilots.map(p=>run(T,seed,p));
    results.push(batch);
    for(const metric of ['net8B','agi','annual','active']){
      const high=Math.max(...batch.slice(0,-1).map(v=>v[metric]));
      const tied=batch.slice(0,-1).filter(v=>v[metric]===high).length;
      batch.slice(0,-1).forEach((v,j)=>{
        const row=(wins[pilots[j]]??={});
        row[metric]=(row[metric]||0)+(v[metric]===high?1/tied:0);
      });
    }
  }
  for(const [i,p] of pilots.entries()){
    const xs=results.map(a=>a[i]),sum={};
    for(const k of ['net8B','agi','annual','active','trial','copies'])sum[k]=round(xs.reduce((a,b)=>a+b[k],0)/count);
    const first=xs.filter(v=>v.first).map(v=>v.first);
    policies[p]={...sum,reached:first.length,earliest:first.length?Math.min(...first):null,latest:first.length?Math.max(...first):null};
    if(wins[p])for(const metric of Object.keys(wins[p]))wins[p][metric]=round(wins[p][metric]);
  }
  return {base,count,policies,wins}
}
const study={flights:M,seedStride:65537,measures:'Mean game net after eight sales ($B), AGI share (%), mean ASI year share over last eight sales (%), active collector flights, activated trials, undercut orders. Win counts exclude the privileged foresight policy and divide ties evenly.'};
study.calibration={};
const quick=process.argv.includes('--calibrate');
for(const k of ['noCopy','shipped','firm','severe'])study.calibration[k]=table(k,0x1af50000,16);
if(!quick){
  study.holdout=table('shipped',0xe1ca0000,64);
  study.stress={};
  for(const k of ['lowDemand','highDemand','highCost','aggressive'])study.stress[k]=table(k,0xe1ca0000,16);
  study.reference=table('shipped',0xe1ca0000,16);
  const wins=study.holdout.wins;
  for(const k of ['net8B','agi','annual']){
    assert(Object.values(wins).filter(s=>s[k]>0).length>=2,'a single policy swept '+k)
  }
}
console.log(JSON.stringify(study,null,2));
