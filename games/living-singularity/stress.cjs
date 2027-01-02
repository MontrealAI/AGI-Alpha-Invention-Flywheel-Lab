const G=require('./sky')(),F=require('./tape')(G),{race}=require('./lab.cjs'),fs=require('fs'),assert=require('node:assert/strict');
function check(s){
 const z=s.events.filter(e=>e.kind==='birth'),lit=s.events.filter(e=>e.kind==='sun'),hits=s.events.filter(e=>e.kind==='food');
 assert.equal(new Set(z.map(y=>y.token)).size,z.length);
 assert.equal(new Set(hits.map(y=>y.key)).size,hits.length);
 assert.equal(s.food.length,s.stars.filter(a=>a.lit).length*4+s.food.filter(q=>q.source===-1).length);
 assert.equal(z.length,s.pilots.length-1);assert.equal(s.spent,z.length);
 assert.equal(s.wake,new Set(lit.map(q=>q.star)).size);
 const live=s.pilots.flatMap(b=>b.body);
 assert.deepEqual(live.concat(z.map(q=>q.token)).sort((a,b)=>a-b),hits.map(q=>q.key).sort((a,b)=>a-b));
 assert.equal(s.boost,new Set(z.map(y=>y.boost).filter(y=>y>=0)).size);
 for(const b of s.pilots){
  assert(b.fuel>=0&&Number.isFinite(b.fuel)&&G.valid(b.mem));
  if(b.id){assert.equal(b.gen,s.pilots[b.from].gen+1);assert(b.from<b.id)}
 }
 for(const a of s.stars)if(a.sponsor!=null){assert(a.lit&&s.pilots[a.sponsor].home===a.id)}
}
const n=96,stats={},totals={trials:0,links:0,births:0,gifts:0,spentStars:0,claims:0,cross:0,exact:0,encodedMax:0},records=[];
for(let k of ['dawn','one','tiny','random','spam','fling','lazy','solo','split','patient','relay','hybrid','thumb']){
 const z=stats[k]={wins:0,suns:0,first3s:0,independent:0,duets:0,steps:0,depth:0};
 const data=[];
 for(let i=0;i<n;i++){
  const seed=85221977+i*1699,{s,rows}=race(seed,k);
  check(s);const x=F.fresh(seed);for(const [t,...a] of rows)F.record(x,t,a);
  const code=F.pack(x);const y=F.parse(code);assert(y);
  assert.equal(F.digest(F.run(y)),F.digest(s));totals.exact++;
  totals.trials++;totals.encodedMax=Math.max(totals.encodedMax,code.length);totals.links+=s.food.length;
  totals.gifts+=s.events.filter(e=>e.kind==='gift').length;totals.claims+=s.food.filter(f=>f.owner>=0).length;totals.births+=s.spent;totals.spentStars+=s.boost;totals.cross+=s.pilots.filter(b=>b.cross!=null).length;
  const r=G.outcome(s);z.wins+=r.won;z.suns+=r.suns;z.duets+=r.duets;z.independent+=r.solo;z.steps+=r.steps;z.depth=Math.max(z.depth,r.depth);
  z.first3s+=s.events.some(e=>e.kind==='sun'&&e.t<=72);data.push([r.suns,r.solo,r.duets,r.depth,r.steps]);
 }
 for(const a of ['suns','duets','independent','steps'])z[a]=+(z[a]/n).toFixed(2);
 records.push({k,data});
}
for(let h of ['#lx.','','#lx.'+'_'.repeat(102),'#lx.'+'A'.repeat(8000),F.pack(F.fresh(11))+'!'])assert(!F.parse(h));
console.table(stats);console.log(totals);fs.writeFileSync('evidence/stress.json',JSON.stringify({n,stats,totals,columns:['suns','independent','duets','depth','steps'],records})+'\n')
