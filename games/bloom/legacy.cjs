// Find a strict transfer in real play. Keep every qualifying swipe in a replay.
const G=require('./engine')(),M=require('./minds')(G,require('./prior.json')),T=require('./tape')(G,M);
let tested=0,retained=0,salvage=0,best=0;
function go(s,x,depth){
 if(s.over)return;
 let children=[];
 for(const p of G.pairs(s.b)){
  if(!G.trace(s.b,...p).choices)continue;
  const a=M.plan(s,p);if(a.danger)continue;
  if(s.mind?.generation){
   tested++;
   if(a.w!==s.mind.w)continue;
   retained++;
   const b=M.plan(s,p,'reset'),c=M.plan(s,p,'portfolio');
   if(a.quality<=b.quality||a.quality<=c.quality)continue;
   const d=a.count-Math.max(b.count,c.count,a.first.count);
   if(d>best||!salvage&&b.danger>0){
    best=Math.max(best,d);salvage+=+(b.danger>0);
    console.log(T.pack({...x,moves:[...x.moves,p]}),{d,reset:b.count,spill:b.danger,portfolio:c.count,carry:a.count,w:a.w});
    if(d>=4)process.exit()
   }
  }else if(a.gain&&a.attempts.slice(0,4).every(v=>v[2]<a.quality)){
   children.push(p)
  }
 }
 if(depth===0)return;
 // After a novel policy, explore alternative ways of allowing the garden to fill.
 if(s.mind?.generation){
  const h=G.heights(s.b),q=G.tide(s);
  const danger=h.map((v,i)=>v+q[i].length>8);
  children=G.pairs(s.b).filter(p=>{const cells=G.line(s.b,...p);return cells.length<=3&&danger.every((z,i)=>!z||cells.some(c=>G.x(c)===i))}).slice(0,10)
 }
 for(const p of children){
  const t=M.step(s,p).state;
  if(!s.mind?.generation||t.mind.w===s.mind.w)go(t,{...x,moves:x.moves.concat([p])},depth-1)
 }
}
for(let k=0;k<25000;k++){
 const seed=k?51000+k:8633,l=k?k%2:1;
 go(G.fresh(seed,l),T.fresh(seed,l),4);
 if(k%250===0)console.log({k,tested,retained,best})
}
