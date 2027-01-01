const assert=require('node:assert/strict'),fs=require('node:fs'),G=require('./engine')(),F=require('./tape')(G),Fork=require('./fork')(G,F);
const profiles={thumb:[24,48,'rival'],expert:[15,16,'rival'],hunter:[15,18,'pirate'],bank:[18,0,'dash'],newcomer:[36,36,'gather'],patient:[24,8,'patient'],camp:[15,0,'camp'],corner:[18,0,'fixed']};
const average=a=>a.reduce((x,y)=>x+y,0)/a.length,fmt=x=>Math.round(x*1000)/1000;
function check(s){
 const ids=s.bots.flatMap(a=>[...a.bank,...a.tail]).concat(s.stars.map(z=>z.id),s.comets.map(z=>z.id));
 assert.equal(ids.length,15);assert.equal(new Set(ids).size,15);assert(ids.every(x=>x>=0&&x<15));
 assert(s.bots.every(p=>p.x>=41&&p.x<=679&&p.y>=185&&p.y<=1029));
}
function race(i,mode,controller='evolve',brain=G.genes()){
 const seed=(3412871+i*7919)>>>0,r=G.rng(seed^0xd445),[stride,jitter,plan]=profiles[mode];
 const q=F.fresh(seed,brain),s=G.garden(seed,1,brain,controller);
 let cmd=0;
 for(let t=0;t<1800&&!s.done;t++){
  if(t%stride===0||t%3===0&&cmd===0&&G.dist(s.bots[0],G.sun)<G.radius(s)&&!s.bots[0].tail.length){
   let a=G.decide(s,0,plan);cmd=a.task==='bank'?0:F.encode(a.x+jitter*(r()-.5),a.y+jitter*(r()-.5))
  }
  if(t%3===0)q.steps.push(cmd);
  G.tick(s,F.aim(cmd));check(s)
 }
 return {s,q}
}
// Hold trajectories constant. All searches see identical past physical states.
// Train only after the predicted position is actually known. No future inputs.
function paired(q){
 const labels=['evolve','fixed','reset','solo','random','inertia','frozen','mirror'];
 const S=labels.map(k=>G.garden(q.seed,1,q.brain,k)),tests=labels.map(()=>[]),s=S[0];
 const w=G.garden(q.seed,1,q.brain);
 let goal;
 for(let t=0;t<q.steps.length*3&&!w.done;t++){
  const a=F.aim(q.steps[Math.floor(t/3)]);
  G.tick(w,a);goal=w.bots[1].goal;
  for(let j=0;j<S.length;j++){
   const z=S[j],old=z.ai.loss;
   G.tick(z,a,goal);
   if(t>=120&&t%6===0)tests[j].push(Math.sqrt(z.ai.loss-old));
   assert.equal(z.bots[1].x,w.bots[1].x)
  }
 }
 assert(S.every(z=>z.ai.tests===s.ai.tests));
 return Object.fromEntries(labels.map((k,i)=>[k,average(tests[i])]))
}
function scenario(N){
 const runs={},pairs=[],feature=[],proof={seeds:N,replays:0,links:0,branches:0,lossesTested:0,states:0,sweeps:0},witness=[];
 for(const k of Object.keys(profiles)){
  let data=[];
  for(let i=0;i<N;i++){
   const {s,q}=race(i,k),[h,r]=s.bots,link=F.pack(q),parse=F.unpack(link);
   proof.states+=s.tick;proof.sweeps+=s.ai.generation;
   assert(parse);proof.links++;
   const replay=F.replay(parse);assert.deepEqual(replay,s);proof.replays++;
   const cuts=s.events.filter(e=>e.kind==='steal'),take=s.events.filter(e=>e.kind==='take'&&!e.p);
   data.push([s.win?1:0,s.done?1:0,s.tick/60,h.bank.length,r.bank.length,cuts.length,+!!take.length,s.ai.promoted]);
   if(['thumb','expert'].includes(k))pairs.push({i,k,...paired(q)});
   if(k==='thumb'||k==='newcomer'){
    if(s.done&&!s.win){
     const f=Fork.seek(s,q,4);proof.lossesTested++;
     if(f.solution){
      const alt=F.replay(f.solution);
      assert(alt.win);
      assert.deepEqual(q.steps.slice(0,f.fork),f.solution.steps.slice(0,f.fork));
      assert.equal(F.replay(q,f.fork*3).done,false);
      proof.branches++;
      const gain=alt.events.filter(e=>e.kind==='steal'&&e.t>=f.fork*3&&!e.p).reduce((m,e)=>Math.max(m,e.count),0);
      if(gain>=2&&s.tick-f.fork*3>=100&&s.tick>405&&alt.tick>f.fork*3+84){
       feature.push({i,k,seed:s.seed,loss:[h.bank.length,r.bank.length],fork:f.fork,win:alt.bots.map(a=>a.bank.length),gain,t:s.tick,end:alt.tick})
      }
     }
    }
   }
   if(i<5&&k==='thumb'){
    const mixed=F.mix(s.ai.pool,G.genes()),m=race(i+127,'expert','evolve',mixed);
    assert.deepEqual(F.replay(F.unpack(F.pack(m.q))),m.s)
   }
  }
  runs[k]=data[0].map((_,j)=>fmt(average(data.map(row=>row[j]))));
 }
 const results={};
 for(const k of Object.keys(pairs[0]).slice(2)){
  const bySeed=Array.from({length:N},(_,i)=>average(pairs.filter(p=>p.i===i).map(p=>p[k]-p.evolve)));
  const delta=average(bySeed),se=Math.sqrt(average(bySeed.map(x=>(x-delta)**2))/(N-1));
  results[k]={distance:fmt(average(pairs.map(r=>r[k]))),minusEvolved:fmt(delta),pairedSE:fmt(se)}
 }
 for(let n=0;n<100;n++)assert.equal(F.unpack('#t8.'+'z'.repeat(n)),null);
 assert.equal(F.unpack('#t8.'+'x'.repeat(2400)),null);
 const file={proof,runs,results,feature,pairs:pairs.map(p=>Object.fromEntries(Object.entries(p).map(([k,v])=>[k,typeof v==='number'?fmt(v):v])))};
 fs.writeFileSync('evidence/study.json',JSON.stringify(file)+'\n');console.log({proof,runs,results,features:feature.length});console.log(feature.slice(0,6))
}
module.exports={race,paired};
if(require.main===module)scenario(+process.argv[2]||64)
