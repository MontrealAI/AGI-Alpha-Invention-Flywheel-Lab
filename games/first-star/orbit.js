// Pure geometry. Coordinates always live on the same 800-unit sky, even across orientation changes.
const Orbit=(()=>{
'use strict';
const {hypot,abs,PI,sin,cos,atan2,round,max,min}=Math,T=2*PI;
const G=typeof module==='object'?require('../infinite-evolution/src/genome.js'):Genome;
const clip=(x,l,h)=>min(h,max(l,x)), list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const pt=(c,a,r)=>({x:c.x+cos(a)*r,y:c.y+sin(a)*r}), d=(p,q)=>hypot(p.x-q.x,p.y-q.y);
const angle=(c,p)=>atan2(p.y-c.y,p.x-c.x), diff=a=>atan2(sin(a),cos(a));
const rng=n=>()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
function inside(p,c){
 let z=false,b=p.at(-1);
 for(const a of p){
  if((a.y>c.y)!==(b.y>c.y)&&c.x<(b.x-a.x)*(c.y-a.y)/(b.y-a.y)+a.x)z=!z;
  b=a
 }return z
}
function length(p){let l=0;for(let i=1;i<p.length;i++)l+=d(p[i-1],p[i]);return l}
function sense(p,c,mode='relay'){
 if(p.length<4)return {error:'short'};
 let turn=0,wobble=0,rad=0,mind=Infinity,peak=0;
 for(let i=0;i<p.length;i++){
  const r=d(c,p[i]);rad+=r;mind=min(r,mind);peak=max(peak,r);
  if(i){const t=diff(angle(c,p[i])-angle(c,p[i-1]));turn+=t;wobble+=abs(t)}
 }
 const a=abs(turn),gap=d(p[0],p.at(-1)),r=rad/p.length;
 if(mind<c.r*.22||r<c.r*.38||peak>c.r*1.96||a>T*1.24||wobble-a>2.6)return {error:'wide'};
 const full=a>4.69&&gap<c.r*(mode==='strict'?.26:.80)&&inside(p,c);
 if(!full&&(mode!=='relay'||a<1.65||a>5.8))return {error:'short'};
 return {turn,full,r,gap}
}
function imprint(p,c,time=1){
 const path=p.slice(0,512).map(q=>({x:(q.x-c.x)/c.r*.15,y:(q.y-c.y)/c.r*.15}));
 const g=G.seed({path,purpose:'grow',stars:1,seeds:1,blocks:0,duration:time});
 if(!g)return null;
 const ring=g.path.map(q=>round(hypot(q.x,q.y)*1000)/150);
 return {ring,tempo:g.duration,hand:sense(p,c).turn<0?-1:1}
}
function sweep(c,start,turn,r=c.r,n=48){return list(n+1,i=>pt(c,start+turn*i/n,r))}
return {T,clip,pt,d,angle,diff,list,rng,inside,length,sense,imprint,sweep}
})();
if(typeof module==='object')module.exports=Orbit;
