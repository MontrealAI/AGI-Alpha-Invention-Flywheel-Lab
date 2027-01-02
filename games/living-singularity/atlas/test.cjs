// Run from here with Node >=18. No packages, clock, network or storage needed.
const assert=require('node:assert/strict'),{G,A,X,read,paint}=require('./common.cjs');
const {flight}=require('./trial.cjs');
const classic=require('../tape')(require('../sky')()),film=require('../film.json');
assert.deepEqual(G.outcome(A.run(A.parse(film.reel))),film.result);
assert.equal(X.digest(A.run(A.parse(film.reel))),classic.digest(classic.run(classic.parse(film.reel))));
assert.equal(A.maps.length,8);
assert.deepEqual(A.levels.map(z=>z.sec),[30,21,12]);
const seen=new Set(),wins=[],distinct=new Set();
let pulses=0,contacts=0,finished=0;
for(const [m,p] of A.maps.entries()){
 const original=A.make(A.fresh(m));
 distinct.add(original.stars.map(a=>a.x+'/'+a.y).join());
 for(let l=0;l<3;l++){
  const x=A.fresh(m,l),s=A.make(x);
  assert.equal(s.end,24*A.levels[l].sec);
  // Exhaust the full clock without input, checking every contact, not a sample.
  while(!s.done){
   A.tick(s,null);
   for(const a of s.stars)for(const v of a.ports){
    assert(v.x>=26&&v.x<=694&&v.y>=132&&v.y<=963,p.name[0]+' outside arena')
   }
  }
  assert.equal(s.tick,s.end);assert.equal(G.outcome(s).won,false);
  assert.equal(A.parse(A.link(x,'fr').split('fr')[1]).map,m);
  assert.equal(A.parse(A.pack(x)).level,l);
  const alt=A.make(A.fresh(m,(l+1)%3));
  assert.notEqual(s.grip,alt.grip);
  assert.notDeepEqual(s.stars.map(a=>a.spin),alt.stars.map(a=>a.spin));
  const y=A.fresh(m,l);
  for(let t=0;t<s.end;t++)A.record(y,t,(t%13===4)?[2]:[1,t%721,(t*925)%1024]);
  const packed=A.pack(y);assert(packed.length<=3900);assert.deepEqual(A.parse(packed),y);
  assert.equal(A.parse(packed+'!'),null);
  if(l===0)assert.equal(A.parse(packed.replace(/^#ax1\.(.)0/,'#ax1.$11')),null);
  let victory=false;
  for(let f=0;f<4;f++){
   const attempt=A.fresh(m,l),{s}=flight(attempt,f);
   let before=X.digest(s),tape=A.pack(attempt),next=A.parse(tape);
   assert.deepEqual(next,attempt);
   assert.equal(X.digest(A.run(next)),before);
   assert(G.valid(A.archive(s)));
   const n=G.outcome(s);
   if(n.won){
    if(!victory)wins.push([p.name[0],l,f,n.steps,n.solo]);victory=true;
    assert.equal(n.suns,6);if(l===2)assert(n.solo>=2)
   }
   assert.equal(n.won,s.events.at(-1).kind==='win');
   assert.equal(s.stars.filter(a=>a.lit).length,n.suns);
   if(m===0&&l===1)assert.equal(before,classic.digest(classic.run(attempt)));
   const ps=s.events.filter(e=>e.kind==='pulse');pulses+=ps.length;
   if(ps.length){
    assert(p.links);seen.add(m);
    for(const e of ps){
     assert.equal(p.links[e.from],e.to);
     const b=A.run(next,e.arrive);
     if(b.stars[e.to].cover?.[e.j]?.link===-2)contacts++
    }
   }
   finished++
  }
  assert(victory,p.name[0]+' level '+l+' has no winning witness')
 }
}
assert.equal(distinct.size,8);assert.equal(wins.length,24);assert.equal(seen.size,4);assert(contacts>0);
// A pulse is temporary. It cannot create an award without the opposite contact.
const u=A.make(A.fresh(1));u.pulses.push({owner:0,to:1,j:0,arrive:2,until:3});
for(let i=1;i<5;i++){A.tick(u,null);assert.equal(!!u.stars[1].cover[0],i===2||i===3);assert.equal(u.wake,0)}
for(const h of ['','#ax1.99.abc','#ax1.01.'+'A'.repeat(5000),'#lx.?',null])assert.equal(A.parse(h),null);
Function(paint);Function(read('ui.js'));
console.log({layouts:distinct.size,winningStarts:wins.length,verifiedReplays:finished,pulses,contacts});
if(process.argv.includes('--witnesses'))console.table(wins);
