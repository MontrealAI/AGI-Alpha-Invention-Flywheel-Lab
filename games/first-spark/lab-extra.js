// A fourth, area-based control. Tap to place an expanding wave instead of firing a projectile.
function Ripple(G){
 function pulse(s,p){
  const path=G.range(41,i=>G.polar(p,i*G.T/40,79)),hits=[];
  for(const z of s.cells)if(!s.taken[z.id]&&G.dist(z,p)<=79+G.rad(z)){
   hits.push({id:z.id,d:G.Q(G.dist(z,p)*5)})
  }
  hits.sort((a,b)=>a.d-b.d||a.id-b.id);
  const n=hits.length,hearts=hits.filter(z=>z.id<6).length;
  return {path,hits,v:G.aim(p),length:562,near:-1,gap:999,n,hearts,value:hearts*9+2*n+7*Math.floor(n/2),focus:p}
 }
 function cast(s,p){G.shoot(s,G.aim(p),null,pulse(s,p))}
 return {cast,pulse}
}
if(typeof module!=='undefined')module.exports=Ripple;
