const G=require('./spark')(),F=require('./tape')(G),{mean,round,race,action}=require('./lab.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const agents=['evolve','solo','base','frozen','reset','direct','random','cold','fixed','replay','coordinates','full'];
const summary=w=>({v:w.value,hearts:w.hearts,pairs:Math.floor(w.n/2)});
function audit(s){
 assert.equal(new Set(s.events.map(z=>z.id)).size,s.events.length);
 assert(s.events.every(z=>z.id<G.N&&z.id>=0&&s.taken[z.id]===z.who+1));
 assert.equal(s.spent,s.events.filter(z=>z.birth).length*2);
 assert(s.spent<=s.events.length);assert.equal(s.events.filter(e=>e.id<6).length,s.hearts);
 for(const f of s.flights){
  if(f.gen){assert.equal(f.gen,s.flights[f.from].gen+1);
   assert(s.events.some(z=>z.birth&&z.who===f.from&&z.id===f.path[0].id));
   assert.equal(f.reach,163+11*s.events.filter(z=>z.at<=f.start&&z.id<6).length)
  }
  assert.equal(f.hits.length,s.events.filter(e=>e.who===f.id).length)
 }
 assert.deepEqual(F.unpack(F.pack(s)),s);
}
function paired(n){
 const rows=[],economy=[],different=[],controls={},proof={matches:0,roundTrips:0,earned:0,spent:0,branches:0,recoveries:0,misses:0,lessons:0,scenes:0,interior:0},policies=['thumb','reader','random','expert','repeat','heart','impatient','cascade'];
 for(let i=0;i<n;i++){
  const seed=8601409+i*5449;
  const train=race(16300141+i*15737,2,'thumb');
  const test=G.garden(seed,2,train.brain),r=G.rnd(seed+899),raw=action(test,i%2?'thumb':'reader',r),cases=[];
  for(let k=0;k<2&&test.hearts<6;k++){
   G.shoot(test,k?action(test,'reader',r):raw,(s,o,h,b,parent,pick)=>{
    if(new Set(pick.menuV).size<6)return;
    const scores={};
    for(const a of agents){
     const d=a==='cold'?{...s,brain:G.book()}:s;
     if(a==='coordinates'){
      const t=train.flights[s.flights.length%train.flights.length],p=t.path.at(-1);
      const v=G.dir(o,p);scores[a]=summary(G.trace(s,o,v,b));continue
     }
     const q=G.proposals(d,o,h,b,parent,6,a==='cold'?'evolve':a);
     if(!['fixed','replay','full'].includes(a))assert.equal(q.results.length,6);
     if(a==='evolve')assert.deepEqual(q.top,pick.top);
     scores[a]=summary(q.top)
    }
    for(const a of agents)if(!['coordinates','replay'].includes(a))assert(scores[a].v<=scores.full.v);
    cases.push(scores);proof.scenes++;
   })
  }
  if(cases.length){
   const row={seed,train:train.seed,n:cases.length};
   for(const a of agents)row[a]=mean(cases.map(c=>c[a].v));rows.push(row)
  }
  const w=F.lesson(test);
  if(w){proof.lessons++;
   if(w.f.gen>=2&&w.base.n<w.f.n&&different.length<12)different.push({seed,code:F.pack(test),flight:w.f.id,from:w.p.id,
   oldGene:w.h.parent,newGene:w.f.g,parentHits:w.base.n,hits:w.f.n,rule:w.f.source,oldBearing:w.base.v,newBearing:w.f.v})
  }
  audit(test);
  const paths=[raw,937+(seed%289)];
  const variants={};
  for(const name of ['grow','save','flat']){
   const world=G.garden(seed,2,train.brain);
   for(const v of paths)G.shoot(world,v,null,null,name);
   assert.equal(new Set(world.events.map(z=>z.id)).size,world.events.length);
   assert(world.spent<=world.events.length);
   variants[name]=G.result(world)
  }
  economy.push({seed,paths,variants});
  for(let name of policies){
   const s=race(seed,2,name);audit(s);
   const z=controls[name]??={wins:0,firstPair:0,one:0,five:0,seconds:0};
   z.wins+=+(s.hearts===6);z.firstPair+=+(s.flights[0].n>=2);z.one+=+(s.moves.length===1);z.five+=+(s.hearts===5);z.seconds+=s.time;
   proof.matches++;proof.roundTrips++;proof.earned+=s.events.length;proof.spent+=s.spent;
   if(['random','thumb'].includes(name)&&s.hearts===5){
    proof.misses++;
    const a=F.recover(s);
    if(a){
     assert.equal(a.hearts,6);assert.equal(a.moves[0],s.moves[0]);audit(a);
     assert.deepEqual(F.replay(a,1),F.replay(s,1));proof.recoveries++
    }
   }
   if(name==='reader'){
    for(let v of [-5,5]){
     const x=G.garden(seed);G.shoot(x,G.clamp(s.moves[0]+v,858,1302));
     if(x.hearts!==F.replay(s,1).hearts)proof.interior++;proof.branches++
    }
   }
  }
 }
 const values={};
 for(const a of agents){
  const d=rows.map(z=>z[a]-z.evolve),m=mean(d);
  values[a]={utility:round(mean(rows.map(z=>z[a]))),minusEvolved:round(m),pairedSE:round(Math.sqrt(mean(d.map(v=>(v-m)**2))/(d.length-1)))}
 }
 for(const a of policies)controls[a].seconds=round(controls[a].seconds/n/60);
 const economySummary=Object.fromEntries(['grow','save','flat'].map(k=>[k,{
  hearts:round(mean(economy.map(row=>row.variants[k].hearts))),wins:economy.filter(row=>row.variants[k].won).length
 }]));
 console.log(economySummary);
 const tape=F.pack(race(9999,2,'expert'));
 for(const z of [tape+'?',tape.slice(0,60),tape+'A'.repeat(110),'','#ix.'+'_'.repeat(102)])assert(!F.unpack(z));
 const file={n,proof,controls,values,economySummary,economy,different,rows};
 fs.writeFileSync('evidence/held.json',JSON.stringify(file)+'\n');console.log(proof,controls,values)
}
if(require.main===module)paired(+process.argv[2]||128)
module.exports={audit,paired}
