'use strict';
// Compare exactly the same market, technology, hits, pickup and buyer budget for
// each recipe. A cloned counterfactual never feeds the live branch twice.
const assert=require('node:assert/strict'),E=require('../src/economy.js');
const {readFileSync}=require('node:fs');
const garden=new Function('model','e',readFileSync(__dirname+'/../src/field.js','utf8')+
  '\ngarden=newGarden(null);let done;return {beds:garden.beds,read:ids=>{done=ids.map(progressKey);return recipe()}}');
const A=15000000000000000n,Y=128000000000000000000n,S=1000000000000000n,B=BigInt;
const seeds=128,rounds=24,all=[],counts={markets:0,routes:0,distinct:0,quotes:0,refusals:0,corrupt:0,
  saves:0,strictDiminishing:0,priceDilutions:0,skillComparisons:0};
for(let i=0;i<=3;i++)for(let p=0;p<=3-i;p++)all.push([i,p,3-i-p]);
const fork=s=>JSON.parse(JSON.stringify(s));
function refuse(s,a){
  const before=JSON.stringify(s);assert.equal(E.settle(s,a),null);
  assert.equal(JSON.stringify(s),before);counts.refusals++;
}
function hydrate(s){
  const x=fork(s);assert(E.valid(x));assert.deepEqual(x,s);counts.saves++;
  return x;
}
function guard(){
  const s=E.newGame(9),field=[1,1,1],first={id:E.market(s).id,proof:true};
  refuse(s,{...first,field});assert(E.settle(s,first));
  assert(E.invest(s,E.options(s)[0].key));assert.equal(s.log[0].length,3);
  const a={id:E.market(s).id,proof:true};
  for(const x of [null,[],{},'111',true,[1,1],[1,1,1,0],[0,0,0],[1,1,2],
    [-1,2,2],[4,0,-1],[1,,2],['1',1,1],[true,1,1],[1,1,NaN],
    [1,1,Infinity],[.5,1,1.5],[3n,0,0],new Uint8Array([1,1,1])])refuse(s,{...a,field:x});
  for(const patch of [{proof:false},{id:first.id},{buyer:'self'},{net:1},{coop:true,security:true}])
    refuse(s,{...a,field,...patch});
  const r=E.settle(s,{...a,field});
  field[0]=0;r.field[1]=0;E.receipt(s,true).field[2]=0;
  assert.deepEqual(s.last.field,[1,1,1]);assert.deepEqual(s.log[1][3],[1,1,1]);
  hydrate(s);refuse(s,{...a,field:[2,0,1]});
  for(const f of [q=>q.log[1].pop(),q=>q.log[1][3][0]++,q=>q.last.field[2]++,
    q=>q.log[0].push([1,1,1]),q=>q.log[1].push(1),q=>q.log[1][3]=null,
    q=>q.log[1][3]=[2,0,1],q=>q.log.push(q.log.at(-1))]){
    const x=fork(s);f(x);assert(!E.valid(x));counts.corrupt++;
  }
  assert(E.invest(s,E.options(s)[2].key));hydrate(s);refuse(s,{...a,field:[1,1,1]});
}
function feasible(s,m){
  const g=garden(m,s),set=new Set(),types=g.beds.map(b=>b.kind);
  const season=Math.floor((m.round-1)/3);
  const shift=(s.seed+37*season)%5;
  assert.deepEqual(types,Array.from({length:5},(_,k)=>([0,1,2,0,1][(k+shift)%5]+s.seed+season)%3));
  for(let i=0;i<3;i++)for(let j=i+1;j<4;j++)for(let k=j+1;k<5;k++){
    const v=[0,0,0];for(const p of [i,j,k])v[types[p]]++;
    assert.deepEqual(g.read([i,j,k]),v);assert.deepEqual(g.read([k,i,j]),v);
    set.add(v.join(''));counts.routes++;
  }
  assert.equal(set.size,5);assert(set.has('111'));counts.distinct+=set.size;return set;
}
function check(s,x,r,cmd){
  const n=B(r.units),lots=B(r.orders),rev=B(r.revenue),cost=B(r.cost),net=B(r.net);
  const partner=B(r.hired),capacity=B(E.market(s).units);
  assert(n>0n&&n<=lots&&partner<=n&&n-partner<=capacity*130n/100n);
  assert(cmd.coop||partner===0n);
  assert(B(r.price)<=2460n&&rev===n*B(r.price)&&net===rev-cost&&cost>=92n*n&&net>0n);
  assert.equal(B(r.marketSpend),rev+(lots-n)*B(r.alternative));
  assert(B(r.marketSpend)<=B(r.budget)&&B(r.budget)<=(s.closed?Y:A-B(s.drawn)));
  assert.equal(B(x.score),B(s.score)+net);assert.equal(B(x.score),B(x.cash)+B(x.capital));
  assert.equal(B(x.cash),B(s.cash)+net);assert.equal(x.capital,s.capital);
  const g=B(r.grossSov),exp=g*cost/rev,h=g/40n,pool=S-B(s.sov)-B(s.reserve);
  assert(exp>=h&&pool>=g);assert.equal(B(x.reserve),h);
  assert.equal(B(x.sov),B(s.sov)+g-exp);
  assert.equal(pool-g+exp-h+B(s.reserve)+B(x.sov)+B(x.reserve),S);
  assert.equal(B(x.volume),B(s.volume)+g+exp+B(s.reserve));
  assert.deepEqual(r.field,cmd.field);assert.deepEqual(x.log.at(-1)[3],cmd.field);
  assert.equal(x.log.length,s.log.length+1);counts.quotes++;
}
guard();
const result={},hints=[0,0,0],topBySignal=[{}, {}, {}];
const best=items=>items.reduce((a,b)=>B(a.net)>=B(b.net)?a:b);
for(let seed=1;seed<=seeds;seed++){
  let s=E.newGame(seed);
  for(let n=1;n<=rounds;n++){
    const m=E.market(s),a={id:m.id,proof:true,hits:(seed+n)%5===0?2:0};
    if(n===1){E.settle(s,a);E.invest(s,E.options(s)[seed%3].key);continue}
    if(seed%4!==3)a[m.bonus]=true;
    const legal=feasible(s,m),before=JSON.stringify(s),quotes={};counts.markets++;
    assert.equal(m.fieldHint,({mind:0,compute:0,energy:1,tools:1,relay:2,shield:2})[m.priority]);
    assert.equal(m.fieldHint,E.market(s,true).fieldHint);
    for(const v of all){
      const x=JSON.parse(before),cmd={...a,field:v},r=E.settle(x,cmd);
      assert(r);check(s,x,r,cmd);quotes[v.join('')]=r;
      assert.equal(r.budget,quotes['003'].budget);assert.equal(r.grossSov,quotes['003'].grossSov);
    }
    // Replace one power plot at a time with an idea, holding market and skills fixed.
    const p=['030','120','210','300'].map(k=>B(quotes[k].price));
    const d=p.slice(1).map((v,i)=>v-p[i]);
    assert(d[0]>=d[1]&&d[1]>=d[2]&&d[2]>=0n);
    if(d[0]>d[1]&&d[1]>d[2])counts.strictDiminishing++;
    if(p[3]>p[0]&&B(quotes['030'].net)>B(quotes['300'].net))counts.priceDilutions++;
    // A trained inventor can obtain a larger idea premium than one with no
    // mind or instrument levels. Compare marginal differences to remove base merit.
    if(s.levels.mind+s.levels.tools>=2&&p[3]<2460n){
      const x=JSON.parse(before);x.levels.mind=x.levels.tools=0;
      const premium=v=>B(E.settle(fork(x),{...a,field:v}).price);
      assert(p[3]-p[0]>premium([3,0,0])-premium([0,3,0]));counts.skillComparisons++;
    }
    assert.equal(JSON.stringify(s),before);
    const menu=[...legal].map(k=>quotes[k]),leader=best(menu);
    const winners=menu.filter(r=>r.net===leader.net);
    hints[m.fieldHint]++;
    for(const r of menu){
      const name=r.field.join(''),cell=result[name]??={available:0,strictWins:0,relative:0};
      cell.available++;cell.relative+=Number(r.net)/Number(leader.net);
      if(winners.length===1&&r.net===leader.net){
        cell.strictWins++;const h=topBySignal[m.fieldHint];h[name]=(h[name]||0)+1;
      }
    }
    // Use the same balanced trajectory to create each subsequent matched market.
    const live=E.settle(s,{...a,field:[1,1,1]});assert.deepEqual(live,quotes['111']);
    refuse(s,{...a,field:leader.field});if(n===2||n===rounds)s=hydrate(s);
    const o=E.options(s)[n%3],start=B(s.score);assert(E.invest(s,o.key));assert.equal(B(s.score),start);
    assert.equal(start,B(s.cash)+B(s.capital));if(n===rounds)s=hydrate(s);
  }
}
for(const cell of Object.values(result))cell.relative=Number((100*cell.relative/cell.available).toFixed(3));
assert.equal(Object.keys(result).length,7);assert(result['111'].strictWins>0);
assert(Object.values(result).every(c=>c.strictWins>0));
assert(Object.values(result).every(c=>c.relative<100));
assert(counts.strictDiminishing&&counts.priceDilutions&&counts.skillComparisons);
console.log(JSON.stringify({seeds,rounds,counts,hints,result,topBySignal},null,2));
