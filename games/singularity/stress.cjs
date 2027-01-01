const fs=require('node:fs'),assert=require('node:assert/strict');
const D=require('./physics')(),G=require('./engine')(D);
const summary={version:1,completed:0,swapped:0,captures:0,split:0,relays:0,zero:0,score:0,peakURL:0,fullArchive:0,distinct:new Set(),frames:0};
const N=Number(process.argv[2]||96),r=D.rng(117938),film=require('./evidence/feature.json'),rand=()=>Math.floor(r()*4294967296);
const ref=G.replay(G.unpack(film.pack));let parent=ref.brain;
for(let j=0;j<N;j++){
 const s=G.saga(rand(),j%3===0?G.mix(ref.brain,parent):j%3===1?{...parent,gen:0}:G.fresh());
 const corners=[[48,235],[672,235],[48,905],[672,905],[360,905],[360,235],[360,562]];
 for(let t=0;t<7;t++){
  const w=G.start(s),pre=JSON.stringify(w.team.champ.g);
  const best=w.team.survivors;
  assert.equal(best.length,new Set(best.map(a=>a.flyer.bin)).size);
  if(best.length===8)summary.fullArchive++;
  for(const z of w.team.agents){
   const a=z.flyer,q=G.target(w.v,z.g);
   assert.equal(a.aim.x,q.x);assert.equal(a.aim.y,q.y);
   assert(a.path[a.end].d<=s.battery);
   assert(z.p1<z.id&&z.p2<z.id);
   assert(best.some(k=>k.flyer.bin===a.bin&&k.val>=z.val));
   assert(a.path.every(u=>u.x>=48&&u.x<=672&&Number.isFinite(u.d)))
  }
  const moves=[...corners.map(v=>D.finger(...v)),...D.list(16,()=>D.finger(720*r(),1216*r()))].map(p=>G.resolve(s,w,p));
  for(const m of moves){
   const k=m.score,ss=new Set();
   let last=0;
   assert(k.you+k.them<=36);
   for(const e of k.events){
    const z=w.v.stars[e.id];
    assert(!ss.has(e.id));assert.equal(e.other+e.mine,z.value);
    assert.equal(e.t,Math.min(m.shot.times[z.id],m.enemy.times[z.id]));
    assert(e.t>=last&&e.t<=s.battery);ss.add(e.id);last=e.t;
    summary.captures++;summary.split+=+(e.side===0);summary.score+=z.value
   }
   assert.equal(k.count,ss.size);
   if(k.cut){assert(k.cut.bt-k.cut.at>=8&&k.cut.bt-k.cut.at<=145);summary.swapped++}
   const twins=k.events.filter(e=>w.v.stars[e.id].twin);
   assert.equal(k.link,twins.length===2&&twins[0].side*twins[1].side===-1);
   summary.relays+=+k.link;summary.zero+=+(k.you===0);summary.frames++
  }
  assert.equal(JSON.stringify(w.team.champ.g),pre);
  const pick=j%2===0?moves[t]:moves[(rand()%16)+7];
  G.settle(s,w,pick);assert.throws(()=>G.settle(s,w,pick));
  assert(s.battery<=1560&&s.power<=112);
  if(G.capacity(s)===48)assert(s.links>0);
  summary.distinct.add(pick.shot.mask)
 }
 const payload=JSON.stringify(G.pack(s)),encoded=Buffer.from(payload).toString('base64url');
 const check=G.unpack(JSON.parse(Buffer.from(encoded,'base64url').toString()));
 const restored=G.replay(check);
 assert.deepEqual(s,restored);
 const bad=JSON.parse(payload);bad[2][0]=0;assert(!G.unpack(bad));
 summary.peakURL=Math.max(summary.peakURL,encoded.length+4);
 summary.completed++;parent=restored.brain
}
summary.distinct=summary.distinct.size;
console.log(summary);fs.writeFileSync('evidence/stress.json',JSON.stringify(summary,null,2)+'\n');
