'use strict';
// Stellar service is downstream of useful production. Check every forecast and
// reconcile choices against the same order with no existing collector.
const assert=require('node:assert/strict'), E=require('../src/economy.js');
const B=BigInt,clone=x=>JSON.parse(JSON.stringify(x));
const seeds=128,policies=['balanced','dispatch','specialize'];
const result={},counts={investments:0,options:0,omissions:0,restores:0,losses:0,repairs:0,
  upgradesCoveringService:0,capChecks:0,altered:0,builds:[0,0,0,0]};
function persisted(s){
  const t=clone(s);assert(E.valid(t));assert.deepEqual(t,s);counts.restores++;return t
}
function noOrbit(s){const t=clone(s);delete t.orbit;return t}
function physical(r,old,key,cost){
  if(!r.field||r.stage<4)return;
  let {sectors=0,streak=0,need='power'}=old||{};
  const power=r.field[1]||key==='energy',links=r.field[2]||key==='relay';
  const upkeep=sectors>=8;
  if(upkeep&&!(need==='power'?power:links))return {sectors:sectors-1,active:false,streak:0,need};
  if(upkeep)need=need==='power'?'links':'power';
  const n=cost<1000000000000000n?0:!power||cost<50000000000000000000n?1:
    !links||cost<65000000000000000000n?2:3;
  sectors=Math.min(sectors+n,r.stage===5&&r.scenario==='ASI'?12:11);
  return {sectors,active:sectors===12,streak:sectors===12?streak+1:0,need}
}
// A seed rotates the single scarce resource. Never demand a triple on a
// two-two-one board. Drop a specified resource only when two others can fill it.
function omit(s,m,k){
  const rare=(2+s.seed+Math.floor((m.round-1)/3))%3;
  const f=[1,1,1];f[k]=0;f[[0,1,2].find(i=>i!==rare&&i!==k)]++;return f
}
function run(seed,policy){
  let s=E.newGame(seed),first=0,touched=false;
  for(let n=1;n<=38;n++){
    const m=E.market(s),old=s.orbit,stage=first?n-first:0;
    let field=n===1?undefined:[1,1,1];
    const missing=old?.need==='links'?2:1;
    if(first&&[2,4].includes(stage))field=omit(s,m,missing);
    else if(!first&&n>1&&policy==='specialize')field=omit(s,m,0);
    else if(!first&&n>1&&policy==='dispatch')field=omit(s,m,old?.need==='links'?1:2);
    const a={id:m.id,proof:true,hits:policy==='dispatch'?3:0,field};
    if(n>1&&policy!=='dispatch')a[m.bonus]=true;
    if(old){assert.equal(E.settle(s,{...a,field:undefined}),null);counts.omissions++}
    const plain=noOrbit(s),r=E.settle(s,a);
    assert(r);assert.deepEqual(E.settle(plain,a),r);assert.equal(s.orbit,old);
    const before=JSON.stringify(s),opts=E.options(s);
    assert.equal(JSON.stringify(s),before);
    for(const o of opts){
      assert.deepEqual(o.orbit,physical(r,old,o.key,B(o.cost)));counts.options++;
      if(old?.active&&[2,4].includes(stage)&&o.key===(missing===1?'energy':'relay')){
        assert(o.orbit.active);counts.upgradesCoveringService++;
      }
    }
    let pick=policy==='dispatch'?opts.find(o=>o.priority):policy==='specialize'?
      opts.reduce((a,b)=>B(a.units)>B(b.units)?a:b):opts[n%3];
    if(first&&[2,4].includes(stage))pick=opts.find(o=>o.key!==(missing===1?'energy':'relay'));
    if(first&&stage===3){
      assert.equal(old.sectors,11);
      for(const [where,era] of [[4,'ASI'],[5,'AGI']]){
        const trial=clone(s);trial.last.stage=where;trial.last.scenario=era;
        assert(E.invest(trial,pick.key));assert.equal(trial.orbit.sectors,11);assert(!trial.orbit.active);
        counts.capChecks++;
      }
    }
    if(r.stage>=4&&!touched){s=persisted(s);touched=true}
    const net=s.score;
    assert(E.invest(s,pick.key));assert(E.invest(plain,pick.key));counts.investments++;
    assert(!E.invest(s,pick.key));assert.equal(s.score,net);
    assert.deepEqual(noOrbit(s),noOrbit(plain));assert.deepEqual(s.orbit,pick.orbit);
    const o=s.orbit;
    if(!o)continue;
    assert(r.stage>=4&&r.field);assert.equal(o.active,o.sectors===12);
    assert(o.sectors>=0&&o.sectors<=12&&o.streak>=0);
    const delta=o.sectors-(old?.sectors||0);
    assert(delta>=-1&&delta<=3);
    if(delta>=0)counts.builds[delta]++;
    if(o.active){
      assert(r.stage===5&&r.scenario==='ASI');
      if(!first)first=n;
    }
    if(first&&[2,4].includes(stage)){
      assert.equal(o.sectors,11);assert(!o.active);assert.equal(o.streak,0);assert.equal(o.need,old.need);
      s=persisted(s);counts.losses++;
    }
    if(first&&[3,5].includes(stage)){
      assert(o.active);assert.equal(o.streak,1);s=persisted(s);counts.repairs++;
    }
    if(first&&stage===6){
      assert.equal(o.streak,2);
      for(const bad of [{sectors:11},{active:false},{need:o.need==='power'?'links':'power'},{streak:7}]){
        const t=clone(s);Object.assign(t.orbit,bad);assert(!E.valid(t));counts.altered++;
      }
      assert(!E.valid(noOrbit(s)));counts.altered++;
      return first;
    }
  }
  assert.fail('No completed maintenance cycle for '+seed+' '+policy);
}
for(const policy of policies){
  const arrivals=Array.from({length:seeds},(_,i)=>run(i+1,policy));
  result[policy]={earliest:Math.min(...arrivals),latest:Math.max(...arrivals),
    mean:Number((arrivals.reduce((x,y)=>x+y)/seeds).toFixed(3))};
}
assert(counts.builds.every(x=>x>0));assert(counts.upgradesCoveringService>0);
assert.equal(counts.losses,counts.repairs);assert.equal(counts.repairs,policies.length*seeds*2);
const legacy=E.newGame(1);
for(let n=0;n<40;n++){
  assert(E.settle(legacy,{id:E.market(legacy).id,proof:true}));
  assert(E.invest(legacy,E.options(legacy)[0].key));
}
assert(!Object.hasOwn(legacy,'orbit'));persisted(legacy);
console.log(JSON.stringify({seeds,result,counts},null,2));
