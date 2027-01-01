// Run with Node. No DOM, network, cached scores or external randomness.
const fs=require('node:fs'),assert=require('node:assert/strict'),{Worker,isMainThread,workerData,parentPort}=require('node:worker_threads');
const D=require('./physics.js')(),G=require('./engine.js')(D);
const kinds=['learn','reset','noCross','noPool','noTutor','static','frozen','replay','random','grid','direct'];
const pack=(x,n)=>Math.round(x*1e4/n)/1e4;
function trial(j,B) {
 const seed=163481+1667*j, held=94211389+1951*j, salt=281*j+500;
 const opener=G.learn(G.sky(89141+j,0),G.fresh(),1040,'learn',B,{salt});
 const frozen=opener.agents.map(x=>x.g),replay=opener.agents.map(x=>x.flyer.aim);
 const arms=kinds.map(()=>G.fresh()),rows=[],checks=[],demos=[];
 for(let round=0;round<12;round++){
  const v=G.sky(round<8?seed:held,round),p=v.stars[(round*3+7+j)%16];
  let line={};
  for(let i=0;i<kinds.length;i++){
   const label=kinds[i],kind=['noPool','noTutor'].includes(label)?'learn':label;
   const keys={salt,slate:frozen,replay};
   let b=arms[i];if(label==='noPool')b={...b,pool:[]};
   if(label==='noTutor')b={...b,tutor:null};
   const u=G.learn(v,b,1040,kind,B,keys),c=u.champ;
   assert.equal(u.agents.length,B);
   if(u.old)assert(c.val>=u.old.val);
   if(kind==='learn'&&label==='learn'){
    // Causal fork on the EXACT SAME archive. Only reset the proposal weights.
    const f=G.learn(v,b,1040,'reset',B,keys);
    checks.push([c.flyer.raw-f.champ.flyer.raw,c.val-f.champ.val]);
    const base=Math.max(0,...u.agents.filter(a=>a.op===-1).map(a=>a.flyer.raw));
    if(round>=8&&u.old&&c.op>=0&&c.flyer.raw>base&&c.flyer.raw>f.champ.flyer.raw)
     demos.push({j,B,round,seed:v.seed,parent:base,reset:f.champ.flyer.raw,child:c.flyer.raw,focus:c.flyer.aim,policy:c.g,rates:b.rates})
   }
   arms[i]=G.teach(v,u,p);
   line[label]=[c.flyer.raw,c.val,u.survivors.length,G.meet(v,G.fly(v,p),c.flyer).them];
  }
  rows.push(line)
 }
 return {j,rows,checks,demos}
}
function summarize(results){
 const n=results.length;
 const stats={};
 function delta(vals){
  const mean=vals.reduce((a,b)=>a+b)/n,sd=Math.sqrt(vals.reduce((a,x)=>a+(x-mean)**2,0)/Math.max(n-1,1));
  return {difference:pack(mean,1),se:pack(sd,Math.sqrt(n)),wins:vals.filter(x=>x>0).length,losses:vals.filter(x=>x<0).length}
 }
 for(let name of kinds){
  const series=results.map(x=>x.rows.slice(8).map(z=>z[name]));
  const avg=i=>pack(series.flat().reduce((s,r)=>s+r[i],0),n*4);
  stats[name]={raw:avg(0),objective:avg(1),occupied:avg(2),race:avg(3),byGeneration:D.list(12,i=>pack(results.reduce((s,x)=>s+x.rows[i][name][0],0),n)),
   learnedMinusThis:delta(results.map(x=>x.rows.slice(8).reduce((s,r)=>s+r.learn[0]-r[name][0],0)/4))}
 }
 return {seeds:n,stats,weightsOnly:delta(results.map(x=>x.checks.slice(8).reduce((s,r)=>s+r[0],0)/4)),examples:results.flatMap(x=>x.demos).slice(0,4)}
}
if(!isMainThread){
 const {ids,B}=workerData;parentPort.postMessage(ids.map(j=>trial(j,B)))
}else (async()=>{
 const offset=Number(process.argv[4]||0),N=Number(process.argv[2]||48),B=Number(process.argv[3]||224),workers=Math.min(N,5);
 const data=await Promise.all(D.list(workers,k=>new Promise((ok,no)=>new Worker(__filename,{workerData:{B,ids:D.list(N,j=>j).filter(i=>i%workers===k).map(i=>i+offset)}}).once('message',ok).once('error',no))));
 const rows=data.flat().sort((a,b)=>a.j-b.j),s=summarize(rows);
 fs.writeFileSync('study-'+B+'.json',JSON.stringify({B,...s,paired:rows.map(x=>({j:x.j,raw:x.rows.slice(8).map(z=>kinds.map(k=>z[k][0])),fork:x.checks.slice(8).map(y=>y[0])}))})+'\n');
 console.log(B,N,Object.entries(s.stats).map(([k,a])=>[k,a.raw,a.learnedMinusThis.difference,a.learnedMinusThis.se]),s.weightsOnly,s.examples[0])
})()
