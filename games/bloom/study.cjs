// Matched actions on fresh, ambiguous gardens. Carry the procedure, never the score.
const fs=require('node:fs'),A=require('node:assert/strict');
const G=require('./engine')(),prior=require('./prior.json'),M=require('./minds')(G,prior),T=require('./tape')(G,M);
const {samples}=require('./learn.cjs');
const modes=['long','frozen','random','direct','portfolio','reset','fixed','clone','learn'];
function pairs(start=300000,n=4096){
 const data=samples(start,n);
 const stats=Object.fromEntries(modes.map(m=>[m,{budget:M.policies({},m).length,awake:0,safe:0,spill:0,better:0,worse:0,lateBetter:0,lateWorse:0}]));
 let memory={},witness=null,gains=0,changed=0;
 const order=modes;
 data.forEach(({s,p},k)=>{
  if(k%16===0)memory={};
  const plays={};
  for(const m of order){
   const play=M.plan({...s,mind:memory[m]},p,m);
   const v=stats[m];v.awake+=play.count;v.safe+=Number(play.danger===0);v.spill+=play.danger;plays[m]=play
  }
  const a=plays.learn;
  for(const m of modes){
   const v=stats[m],q=plays[m];
   v.better+=+(q.quality>a.quality);v.worse+=+(q.quality<a.quality);
   if(k%16>=8){v.lateBetter+=+(q.quality>a.quality);v.lateWorse+=+(q.quality<a.quality)}
  }
  changed+=+a.gain;
  if(memory.learn&&memory.learn.generation>0&&a.w===memory.learn.w&&a.quality>plays.reset.quality){
   gains++;
   if(!witness&&a.count>plays.reset.count&&a.danger===0)witness={id:s.seed,k,p,inherited:a.w,reset:plays.reset.count,transfer:a.count}
  }
  for(const m of modes)memory[m]=plays[m].next
 });
 return {start,n,ambiguous:data.length,stats,changed,gains,witness}
}
function garden(seed,l,steer){
 let s=G.fresh(seed,l),r=G.random(G.word(seed+9928));
 let changes=0,swings=0;
 while(!s.over&&s.t<100){
  const actions=G.pairs(s.b);let p=actions[Math.floor(r()*actions.length)];
  if(steer==='longest')p=actions.reduce((a,b)=>G.line(s.b,...a).length>=G.line(s.b,...b).length?a:b);
  if(steer==='harvest')p=actions.map(p=>({p,v:M.plan(s,p).count})).reduce((a,b)=>a.v>=b.v?a:b).p;
  if(steer==='tide')p=T.advise(s).p;
  const next=M.step(s,p);s=next.state;changes+=+next.play.gain;
  swings+=+(next.play.danger===0&&next.play.first.danger>0)
 }
 return [s.t,s.total,+(s.total>=100),+!s.over,changes,swings]
}
function games(n=48){
 const rooms={};
 for(const [l,name] of G.modes.entries()){
  const all=rooms[name]={};
  for(const steer of ['random','longest','harvest','tide']){
   const runs=Array.from({length:n},(_,i)=>garden(400000+i,l,steer)),sum=k=>runs.reduce((z,row)=>z+row[k],0);
   all[steer]={rounds:n,turns:sum(0),awake:sum(1),stars:sum(2),reachedCap:sum(3),changes:sum(4),rescues:sum(5)}
  }
 }
 return rooms
}
if(require.main===module){
 const research=pairs(630000,8192);console.table(research.stats);console.log(research.witness);
 const evidence={prior,research,rooms:games()};
 const output=JSON.stringify(evidence,null,2)+'\n';
 if(process.argv.includes('--check'))A.equal(output,fs.readFileSync('evidence.json','utf8'));
 else fs.writeFileSync('evidence.json',output)
}
module.exports={pairs,games};
