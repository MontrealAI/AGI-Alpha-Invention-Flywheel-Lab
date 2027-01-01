// Fresh stars, independent training histories. The pilots get exactly six probes at test time.
// Cross-star training is an additional cost, stated separately. Direct search gets no prior training.
const G=require('./spark')(),{action,mean,race,round}=require('./lab.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const stages=[0,1,4,12],rows=[];
let trainTests=0,probes=0,snapshots=0;
for(let i=0;i<128;i++){
 const seed=78203124+i*2521,stars=[G.book()];
 let current=stars[0];
 for(let j=1;j<=12;j++){
  const z=race(92931477+3511*i+j*179,2,'thumb',current);
  current=z.brain;trainTests+=z.tests;
  if(stages.includes(j))stars.push(current)
 }
 const w=G.garden(seed),r=G.rnd(seed+511),p=[];
 function see(s,o,h,b,parent,pick){
  if(new Set(pick.menuV).size<6)return;
  const a={};
  for(const key of [...stages,'direct','random']){
   const prior=typeof key==='number'?stars[stages.indexOf(key)]:stars[0];
   const z=G.proposals({...s,brain:prior,initial:prior},o,h,b,-1,6,typeof key==='number'?'frozen':key);
   assert.equal(z.results.length,6);probes+=6;a[key]=z.top.value
  }
  snapshots++;p.push(a)
 }
 for(let j=0;j<2&&w.hearts<6;j++)G.shoot(w,action(w,j?'reader':'thumb',r),see);
 if(!p.length)continue;
 const means={};for(const k of Object.keys(p[0]))means[k]=mean(p.map(a=>a[k]));
 rows.push({seed,count:p.length,means})
}
const report={};
for(const k of Object.keys(rows[0].means)){
 const a=rows.map(x=>x.means[k]),d=rows.map(x=>x.means[k]-x.means[0]),m=mean(d);
 report[k]={average:round(mean(a)),gain:round(m),pairedSE:round(Math.sqrt(mean(d.map(x=>(x-m)**2))/(rows.length-1))),better:d.filter(x=>x>0).length,worse:d.filter(x=>x<0).length}
}
console.log(rows.length,snapshots,probes,trainTests,report);
fs.writeFileSync('evidence/transfer.json',JSON.stringify({stages,report,trainTests,probes,snapshots,rows})+'\n')
