// A fingertip covers a small aperture. Only the visible, selected ray is flown.
// This is a player input affordance, never part of Nyx's benchmark or replay.
function Aperture(D,G){
 const offsets=[[0,0],[-22,0],[22,0],[0,-22],[0,22],[-16,16],[-16,-16],[16,16],[16,-16]];
 return (s,w,p,exact=false,guide=null)=>{
  if(exact)return G.resolve(s,w,p);
  if(guide&&Math.hypot(guide.aim.x-p.x,guide.aim.y-p.y)<12)return guide;
  let current=null,best=-Infinity;
  for(const [x,y] of offsets){
   const r=G.predict(s,w,D.finger(p.x+x,p.y+y)),k=r.score;
   const score=k.you-k.them+2*k.link;
   if(score>best){best=score;current=r.shot.aim}
  }
  return G.resolve(s,w,current)
 }
}
if(typeof module!=='undefined')module.exports=Aperture;
