// Cross-sky transfer, separate from the design seeds. The trained champion is
// first in the starting population so "frozen" uses its actual weights.
const {race,paired}=require('./qualify.cjs'),fs=require('node:fs');
const rows=[],N=64,fmt=n=>+n.toFixed(4),avg=a=>a.reduce((s,n)=>s+n,0)/a.length;
for(let i=0;i<N;i++){
 const k=['hunter','thumb','patient','expert'][i%4],p=race(1500+i,k).s.ai;
 const init=p.pool.map(g=>g.slice());
 [init[0],init[p.pilot]]=[init[p.pilot],init[0]];
 const match=race(4100+i,k,'evolve',init),r=paired(match.q);
 rows.push({i,k,train:1500+i,sky:match.q.seed,winner:p.pilot,...r})
}
const result={};
for(let k of Object.keys(rows[0]).slice(5)){
 const d=rows.map(z=>z[k]-z.evolve),m=avg(d);
 result[k]={distance:fmt(avg(rows.map(r=>r[k]))),minusEvolved:fmt(m),se:fmt(Math.sqrt(avg(d.map(v=>(v-m)**2))/(N-1)))}
}
console.log(result);
fs.writeFileSync('evidence/transfer.json',JSON.stringify({result,rows})+'\n');
