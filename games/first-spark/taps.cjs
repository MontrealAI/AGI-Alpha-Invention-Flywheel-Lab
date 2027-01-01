const G=require('./spark')(),F=require('./tape')(G),assert=require('node:assert/strict');
const n=160,stats={};
for(let key of ['auto','pilot','screen','sky','left','right','closest','link','oldRepeat']){
 let wins=0,first=0,hearts=0,lessons=0,matched=0,early=0;
 for(let i=0;i<n;i++){
  const seed=8601409+i*5449,r=G.rnd(seed+323);
  const w=G.garden(seed);
  for(let k=0;k<2&&w.hearts<6;k++){
   const p=key==='left'?{x:144,y:448}:key==='right'?{x:576,y:448}:key==='closest'?{x:360,y:814}:key==='sky'?G.polar(G.C,r()*G.T,Math.sqrt(r())*301):{x:r()*720,y:r()*1220};
   let v=key==='pilot'||key==='link'||key==='oldRepeat'?F.guide(w):p.y<922?G.steer(w,p):F.guide(w);
   if(key==='auto')v=F.suggest(w);
   if(key==='oldRepeat'&&k)v=w.moves[0];
   if(key==='link'&&k)v=G.steer(w,w.cells.find(c=>!w.taken[c.id]&&c.id<6));
   G.shoot(w,v)
  }
  const l=F.lesson(w);
  first+=w.flights[0].n>=2;wins+=w.hearts===6;hearts+=w.hearts;early+=w.moves.length===1;
  if(l){
   lessons++;
   const p=G.polar(l.f.path[0],l.f.v*G.T/G.S,111),v=G.dir(l.f.path[0],p);
   assert.equal(v,l.f.v);
   const t=G.trace(l.world,l.f.path[0],v,l.f.reach);
   if(l.f.hits.every((x,j)=>t.hits[j]?.id===x.id))matched++
  }
 }
 stats[key]={wins,first,hearts,lessons,matched,early}
}
console.log(JSON.stringify({n,stats},null,1))
