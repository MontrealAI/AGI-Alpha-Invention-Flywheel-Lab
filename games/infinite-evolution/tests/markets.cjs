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

// Additional matched study runs only the actual ledger, with the options and
// recipes offered by the game. No substitution of its price or cost formulas.
function responseStudy(){
  const policies=['ideas','power','links','service','learned','greedy','twoSales'];
  const train=24,test=32,trainingBase=0xa4f70000,testBase=0x5c990000;
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
  const impacts=(seed,n)=>(n+seed)%7===0?3:(n+seed)%3===0?1:0;
  const copyPending=s=>{
    const x=fork(s);
    x.log[x.log.length-1]=x.log.at(-1).slice();
    return x
  };
  function quotes(s){
    const m=E.market(s),a={id:m.id,proof:true,hits:impacts(s.seed,m.round)};
    const cmds=m.round===1?[a]:sets(m,s).flatMap(field=>['research','security','coop','none']
      .map(k=>({...a,field,...(k==='none'?{}:{[k]:true})})));
    return cmds.map(cmd=>{
      const next=fork(s),r=E.settle(next,cmd);
      assert(r&&B(r.marketSpend)<=B(r.budget));
      return {cmd,next,net:B(r.net),flag:['research','security','coop'].find(k=>cmd[k])||'none'}
    })
  }
  function nextBest(pending){
    return maxBy(E.options(pending).map(o=>{
      const state=copyPending(pending);
      assert(E.invest(state,o.key));
      return {key:o.key,net:maxBy(quotes(state),q=>q.net).net}
    }),v=>v.net)
  }
  const due=s=>s.orbit?.sectors>=8?s.orbit.need==='power'?1:2:-1;
  const same=(a,b)=>String(a)===String(b);
  const specialist=['ideas','power','links'];
  const boosts=['research','coop','security'];
  const ranks=[['mind','tools','compute','energy','relay','shield'],
    ['compute','energy','tools','relay','mind','shield'],['relay','shield','energy','compute','mind','tools']];
  // Train an empirical response table on separate seeds, using only visible
  // market terms as its lookup key. Fall back to less detailed contexts.
  const learned=new Map();
  function keys(s,m,q){
    const f=q.cmd.field.join(''),match=Number(same(q.cmd.field,m.copied));
    const root=[q.flag,f].join('/');
    const event=root+'/'+m.priority+'/'+match;
    return [root,event,event+'/'+Number(s.closed),event+'/'+Number(s.closed)+'/'+E.affinity(s)]
  }
  function infer(s,m,q){
    let prediction=.8;
    for(const k of keys(s,m,q)){
      const a=learned.get(k);
      if(a)prediction=(a[0]+prediction*3)/(a[1]+3)
    }
    return prediction-.15*Number(due(s)>=0&&!q.cmd.field[due(s)])
  }
  function publicChoice(s,m,options,name){
    if(m.round===1)return options[0];
    const k=specialist.indexOf(name);
    if(k>=0)return maxBy(options,q=>20*Number(q.flag===boosts[k])+4*q.cmd.field[k]+q.cmd.field[[1,2,1][k]]);
    if(name==='learned')return maxBy(options,q=>infer(s,m,q));
    return maxBy(options,q=>{
      const f=q.cmd.field;
      return 100*Number(q.flag===m.bonus)-40*Number(due(s)>=0&&!f[due(s)])-
        14*Number(same(f,m.copied))+4*Number(f[m.fieldHint]>0)+3*f.filter(Boolean).length+2*f[0]+f[2]
    })
  }
  function publicUpgrade(s,name){
    const k=specialist.indexOf(name);
    return maxBy(E.options(s),o=>k>=0?-ranks[k].indexOf(o.key):
      -s.levels[o.key]+2*Number(o.priority)+5*Number(!!o.orbit?.active)+
      4*Number(o.orbit?.sectors>(s.orbit?.sectors||0))).key
  }
  const fresh=seed=>{const s=E.newGame(seed);E.ascend(s);return s};
  for(let i=0;i<train;i++){
    let s=fresh(trainingBase+65537*i);
    const name=policies[i%4];
    for(let n=1;n<=M;n++){
      const m=E.market(s),choices=quotes(s);
      if(n>1){
        const high=maxBy(choices,q=>q.net).net;
        for(const q of choices)for(const k of keys(s,m,q)){
          const a=learned.get(k)||[0,0];
          a[0]+=Number(q.net)/Number(high);a[1]++;
          learned.set(k,a)
        }
      }
      s=publicChoice(s,m,choices,name).next;
      assert(E.invest(s,publicUpgrade(s,name)))
    }
    assert(E.valid(s))
  }
  const responses={};
  const histories=Object.fromEntries(policies.map(name=>[name,[]]));
  for(let i=0;i<test;i++){
    const seed=testBase+65537*i,conditions=[];
    for(const name of policies){
      let s=fresh(seed),active=0,copied=0,regret=0,exact=0,annual=0,early=0;
      for(let n=1;n<=M;n++){
        const m=E.market(s),choices=quotes(s),best=maxBy(choices,q=>q.net);
        const signature=[m.priority,choices[0].cmd.hits,choices.map(q=>q.cmd.field),E.options(best.next).map(o=>o.key)];
        if(name===policies[0])conditions.push(signature);
        else assert.deepEqual(signature,conditions[n-1]);
        const long=name==='twoSales'&&n<M;
        let pick,key;
        if(long){
          // Exhaustive maximum over current quote × upgrade × next quote.
          // Commit one sale and its investment, then replan at the next state.
          const plan=maxBy(choices.map(q=>{
            const other=nextBest(q.next);
            return {q,key:other.key,total:q.net+other.net}
          }),v=>v.total);
          pick=plan.q;key=plan.key
        }else if(name==='greedy'||name==='twoSales'){
          pick=best;
          key=n<M?nextBest(pick.next).key:publicUpgrade(pick.next,'service')
        }else{
          pick=publicChoice(s,m,choices,name);
          key=publicUpgrade(pick.next,name)
        }
        if(n>1){
          regret+=100*Number(best.net-pick.net)/Number(best.net);
          exact+=Number(best.net===pick.net);
          if(name==='service'){
            const event=responses[m.priority]??={states:0,flags:{},fields:{},copyFeasible:0,copyOptimal:0};
            event.states++;
            if(m.copied){
              event.copyFeasible++;
              event.copyOptimal+=Number(choices.some(q=>q.net===best.net&&same(q.cmd.field,m.copied)))
            }
            const ties=choices.filter(q=>q.net===best.net);
            for(const q of ties)for(const [bucket,label] of [[event.flags,q.flag],[event.fields,q.cmd.field.join('')]])
              bucket[label]=(bucket[label]||0)+1/ties.length
          }
        }
        // Replay the chosen transition on the pristine ledger, not its fork.
        const sale=E.settle(s,pick.cmd);
        assert.equal(B(sale.net),pick.net);
        assert(E.invest(s,key));
        copied+=Number(!!sale.undercut);active+=Number(!!s.orbit?.active);
        if(n===8)early=Number(s.score)/1e9;
        if(n>M-8){assert.equal(sale.scenario,'ASI');annual+=E.stats(s).asiShare/8}
      }
      assert(E.valid(s));
      assert.equal(B(s.capital)+B(s.cash),B(s.score));
      histories[name].push({earlyB:early,agi:E.stats(s).agiShare,annual,active,copied,
        localRegretPct:regret/(M-1),exactBestPct:100*exact/(M-1)})
    }
  }
  for(const e of Object.values(responses))for(const row of [e.flags,e.fields])
    for(const k of Object.keys(row))row[k]=round(row[k]);
  const summary={};
  for(const [name,rows] of Object.entries(histories)){
    const out=summary[name]={};
    for(const k of Object.keys(rows[0]))out[k]=round(mean(rows.map(r=>r[k])));
    const differences=rows.map((r,i)=>r.annual-histories.learned[i].annual);
    out.minusLearned=round(mean(differences));
    out.pairedSE=round(Math.sqrt(mean(differences.map(d=>(d-mean(differences))**2))/(test-1)));
    out.beatsLearned=differences.filter(v=>v>0).length;
    out.tiesLearned=differences.filter(v=>v===0).length;
    out.annualGapToBestTested=round(mean(rows.map((r,i)=>Math.max(...policies.map(k=>histories[k][i].annual))-r.annual)))
  }
  return {trainingBase,train,testBase,test,rounds:M,seedStride:65537,summary,responses,
    design:'Exact shipped ledger, matched seed, event, damage, offered keys and garden choices. Fixed specialists prefer one input, boost and upgrade family. Service uses public terms. Learned uses normalized quote results on separate training seeds and the Service investment rule. Greedy and twoSales have privileged exact prices and future damage. Greedy takes the best current quote and picks an upgrade for next net. twoSales maximizes two-sale total and replans. Unequal computation. No piloting, no universal optimum.',
    units:'earlyB = game billions at sale 8. AGI cumulative %, annual = mean ASI % at sales 25–32. active and copied in flights. localRegretPct = mean % of current best feasible net forgone at the same state, sales 2–32. exactBestPct includes ties. Paired comparisons and gap to best tested on each seed use annual percentage points.',
    responseKey:'On Service states only, best current quote counts by public event. Ties split. Fields are counts of Ideas, Power, Links. copyOptimal counts states with any tied best repeat. Rival behavior is endogenous. No strategic equilibrium claim.'}
}
if(!quick)study.responses=responseStudy();
console.log(JSON.stringify(study,null,2));
