const G=require('./spark')(),R=require('./lab-extra')(G),{pick,round,mean}=require('./lab.cjs'),fs=require('fs');
const n=80,data=[];
for(const k of ['repeat','random','impatient','heart','thumb','reader','expert','cascade']){
 const z=G.range(n,i=>{
  const seed=6041+317*i,s=G.garden(seed),r=G.rnd(seed+899);
  for(let j=0;j<2&&s.hearts<6;j++){
   const left=s.cells.filter(z=>!s.taken[z.id]),hearts=left.filter(G.heart);
   let p=k==='repeat'?G.C:k==='random'?G.polar(G.C,G.T*r(),305*Math.sqrt(r())):k==='impatient'?s.cells[Math.floor(r()*G.N)]:k==='heart'?hearts[0]:
    pick(k==='reader'?hearts:k==='thumb'?left.slice(0,17):left,z=>R.pulse(s,z)[k==='cascade'?'n':'value']);
   if(k==='thumb')p=G.polar(p,r()*G.T,13);
   R.cast(s,p)
  }
  return s
 });
 const avg=f=>round(mean(z.map(f)));
 data.push({k,win:avg(s=>+(s.hearts===6)),first:avg(s=>+(s.flights[0].n>=2)),hearts:avg(s=>s.hearts),sec:avg(s=>s.time/60)})
}
console.table(data);fs.writeFileSync('evidence/ripple.json',JSON.stringify({n,data})+'\n')
