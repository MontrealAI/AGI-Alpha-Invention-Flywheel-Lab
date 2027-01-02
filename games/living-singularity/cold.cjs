// First visits, no archive. Also include an easy and a shifted climate transfer.
// Fixed flight/time budgets. Distinguish a signed-error solver from equally informed memory.
const G=require('./sky')(),F=require('./tape')(G),{race}=require('./lab.cjs'),fs=require('fs'),assert=require('node:assert/strict');
const arms=['learn','slope','self','frozen','single','fixed','direct','random'],n=160;
const pattern=F.parse(require('./film.json').reel),data=[],summary={};
const mean=v=>v.reduce((a,b)=>a+b,0)/v.length,round=n=>+n.toFixed(4);
for(let i=0;i<n;i++){
 const seed=47001163+i*7867,climate=38127671+i*1307;
 const before=race(55001321+i*7993,'dawn',{climate}).s;
 const x=F.fresh(seed,climate);x.rows=pattern.rows;
 for(const mode of ['cold','related','changed']){
  x.m=mode==='cold'?G.memory():F.archive(before);x.climate=mode==='changed'?climate+9541782:climate;
  const row={mode,seed,code:F.pack(x),arms:{}};
  for(const a of arms){
   let s=F.run(x,G.END,a),z=G.outcome(s);
   row.arms[a]=[z.suns,z.solo,+z.won,s.probes,s.lab.reduce((t,p)=>t+p.price,0)]
  }
  data.push(row)
 }
}
for(const mode of ['cold','related','changed']){
 const result=summary[mode]={},q=data.filter(x=>x.mode===mode);
 for(const a of arms){
  const m=j=>round(mean(q.map(x=>x.arms[a][j])));
  const dv=q.map(x=>x.arms[a][0]-x.arms.slope[0]),avg=mean(dv);
  result[a]={suns:m(0),autonomous:m(1),wins:q.filter(x=>x.arms[a][2]).length,probes:m(3),cost:m(4),vsSlope:round(avg),pairedSE:round(Math.sqrt(mean(dv.map(v=>(v-avg)**2))/(n-1)))}
 }
 assert.deepEqual(result.frozen,mode==='cold'?result.slope:result.frozen);
 console.log(mode);console.table(result)
}
fs.writeFileSync('evidence/cold.json',JSON.stringify({summary,arms,fields:['suns','autonomous','win','probes','cost'],data})+'\n')
