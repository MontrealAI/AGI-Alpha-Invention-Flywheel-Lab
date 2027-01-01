// World units. Each pulse rises through 64 layers of the arena.
function Orbits(){
 const {abs,sin,cos,round,min,max,hypot,sqrt,floor,PI}=Math, TAU=2*PI;
 const clamp=(a,l,h)=>max(l,min(a,h)),lerp=(a,b,t)=>a+(b-a)*t;
 const rng=seed=>{let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}};
 const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const X=360,Y=935,H=720,L=48,R=672,N=72;
 const point=(x,y)=>({x,y}),finger=(x,y)=>point(round(clamp(x,L,R)),round(clamp(y,235,905)));
 // Gravity well on advancing light. Side rails are elastic.
 function ray(v,aim,mode=1){
  let x=X,dx=0,bank=0,d=0,path=[{x,y:Y,d:0}],k=0;
  const u=Y-aim.y, a=aim.x-X;
  if(mode===0)dx=clamp(a/max(u,58)*10,-28,28);
  if(mode===3)dx=clamp(5*a/max(u,70),-12,12);
  if(mode===2)dx=sin(a/130)*11;
  for(let i=1;i<=N;i++){
   const y=Y-i*10;
   const h=x-v.core.x,w=y-v.core.y;
   if(mode===1){
    const s=clamp(u*.32,60,155),z=(y-aim.y)/s;
    dx+=(aim.x-x)*.011/(1+z*z*z*z)-dx*.032;
   }else if(mode===2){
    const ex=aim.x-x,ey=aim.y-y;
    dx+=120*ex/(ex*ex+ey*ey+600);
   }
   dx-=v.gravity*125*h/(h*h+w*w+2500);
   if(mode===3){
    const left=(Y-(i-1)*10-aim.y)/10;
    if(left>=1)dx+=min(1,2.2/left)*((aim.x-x)/left-dx);
   }
   dx=clamp(dx,-28,28);x+=dx;
   let hit=false;
   if(x<L||x>R){x=x<L?2*L-x:2*R-x;dx*=-.94;hit=true;bank++}
   d+=hypot(dx,10);path.push({x,y,d,hit,bank})
  }
  return {path,bank,d,aim}
 }
 function field(seed){
  const r=rng(seed),core=point(260+200*r(),470+120*r()),stars=[];
  for(let i=0;i<8;i++)for(let j=0;j<2;j++){
   const x=round(98+j*295+r()*229),y=round(848-81*i+r()*26);
   if(hypot(x-core.x,y-core.y)<90)continue;
   stars.push({x,y,id:stars.length})
  }
  return {stars,core,gravity:r()*1.2+.55}
 }
 function test(v,a,mode){
  const s=ray(v,a,mode);s.gems=[];
  for(const z of v.stars){
   const c=round((Y-z.y)/10);
   for(let i=max(0,c-4);i<=min(N,c+4);i++){
    let p=s.path[i];if((p.x-z.x)**2+(p.y-z.y)**2<36**2){s.gems.push({id:z.id,d:p.d,i});break}
   }
  }
  return s
 }
 return {ray,field,test,finger,point,rng,list,clamp,lerp,L,R,X,Y,H,N,TAU}
}
if(typeof module!=='undefined')module.exports=Orbits;
