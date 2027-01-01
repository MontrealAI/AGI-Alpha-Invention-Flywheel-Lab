// The other half of the orbit. All motion is expressed in the same 720-wide world as the duel.
function Swarm(D){
 const {sin,cos,atan2,min,max,abs,round,floor,ceil,hypot,PI}=Math;
 const {list,at,dist,bound,TAU:T,random}=D,C={x:360,y:405},capacity=4096;
 const angle=p=>atan2(p.y-C.y,p.x-C.x),turn=a=>atan2(sin(a),cos(a));
 function begin(s,world=1,inherit=null){
  const g=inherit||s.learner;
  return {seed:s.seed,t:0,world,phase:random(s.seed+world)()*T,gen:0,built:0,capacity,
   origin:g,genome:g,second:s.genes,works:1,lab:1,earned:0,spent:0,stock:0,
   boot:3+min(8,floor((s.me+s.them)/125)),rounds:[],flight:null,last:null,
   done:false,guide:true,fail:'',until:0,first:s.first||s.genes,joint:21,bias:0,spread:44,record:0}
 }
 function sky(u){
  const phase=u.phase+sin(u.t*.57)*.18;
  const n=12,step=T/n;
  const jewels=list(n,i=>{
    const a=i*step+phase;
    const r=214+sin(i*3.2+u.seed+u.gen*1.4+u.t*.7)*(u.gen===0?9:33);
    return {...at(C,a,r),r,a,i,blue:i%3===0}
  });
  const hazards=list(min(5,max(0,u.gen+u.world-2)),i=>{
   const a=phase+step*(i*5.31+2.4)+.8*sin(u.t*.9+i);
   return {...at(C,a,206+49*cos(u.t*.68+i*3)),a}
  });
  return {jewels,hazards}
 }
 function near(path,p){
  let d=Infinity;
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],x=b.x-a.x,y=b.y-a.y,l=x*x+y*y;
   const f=l?bound(((p.x-a.x)*x+(p.y-a.y)*y)/l,0,1):0;
   d=min(d,hypot(p.x-a.x-f*x,p.y-a.y-f*y))
  }
  return d
 }
 function sample(p,q){
  let delta=0;
  for(let i=1;i<p.length;i++)delta+=turn(angle(p[i])-angle(p[i-1]));
  const hits=q.jewels.filter(v=>near(p,v)<=40),burn=q.hazards.some(v=>near(p,v)<27);
  const error=p.length<3||abs(delta)<.52?'arc':near(p,C)<111?'hot':abs(delta)>4.73?'leave':burn?'burn':!hits.length?'aim':'';
  return {delta,hits,burn,error}
 }
 function search(u,p,q,m,method="inherit"){
  const first=p[0],end=p.at(-1),a=angle(end),g=u.genome,arc=Math.sign(m.delta)*T-m.delta,
   total=3+u.lab*3,rand=random(u.seed+u.world*53+u.gen*197),claimed=new Set(m.hits.map(v=>v.i));
  let best=null,solo=0,relay=false;
  const pool=[];
  // Each plan has the player's measured radial signature, a learned offset, and exploration.
  for(let i=0;i<total;i++){
   const shift=i===0?u.bias:i===1?-77:i===2?77:u.bias+(rand()-.5)*2*u.spread;
   const bend=i<3?0:sin(i+u.gen)*(30+rand()*51),rot=i<3?0:floor(rand()*12);
   let path=list(42,j=>{
    const f=j/41,theta=a+arc*f,w=min(1,f*6,(1-f)*6);
    const idx=((round(theta*12/T)+rot)%12+12)%12;
    const r=214+shift+(g.r[idx]-16)*2.8+bend*sin(T*f);
    return at(C,theta,bound(r,123,308)*w+(1-w)*(j<20?dist(end,C):dist(first,C)))
   });
   path[0]=end;path[41]=first;
   // A lab unlocks relay. Two rejected paths may each have a useful half.
   const link=method!=='direct'&&i>=6&&i%3!==1;
   let joint=0,parents=null;
   if(link){
    const middle=method==='reset'?21:u.joint;
    joint=bound(round(middle+(i===6?0:rand()*26-13)),6,35);
    const cost=(item,from,to)=>{
     if(!item.cache){
      item.cache=q.hazards.concat(q.jewels.filter(v=>!claimed.has(v.i))).map((v,k)=>{
       const indices=item.path.map((z,i)=>dist(z,v)<(k<q.hazards.length?30:42)?i:-1).filter(i=>i>=0);
       return {start:indices[0],end:indices.at(-1),w:k<q.hazards.length?60:-1}
      })
     }
     return item.cache.reduce((n,x)=>n+(x.start<to&&x.end>=from?x.w:0),0)
    };
    const choose=(a,b,skip)=>pool.filter(h=>h!==skip).reduce((v,h)=>!v||cost(h,a,b)<cost(v,a,b)?h:v,null);
    const l=choose(0,joint+1),r=choose(joint,42,l);
    parents=[l.index,r.index];
    path=path.map((v,k)=>{
     const a=l.path[k],b=r.path[k],f=bound((k-joint+2)/4,0,1);
     return {x:a.x*(1-f)+b.x*f,y:a.y*(1-f)+b.y*f}
    });
   }else pool.push({path,index:i+1});
   if(q.hazards.some(v=>near(path,v)<27)||near(path,C)<111)continue;
   const extras=q.jewels.filter(v=>!claimed.has(v.i)&&near(path,v)<=40);
   const merit=extras.length+.16*extras.filter(v=>v.blue).length+.08*(g.cut/30)*abs(bend)/80;
   if(!link)solo=max(solo,extras.length);
   if(!best||merit>best.merit)best={path,extras,shift,bend,merit,trial:i+1,total,joint,parents}
   if(link)relay=true
  }
  if(best){best.solo=solo;best.relay=relay}
  return best
 }
 function submit(u,p){
  if(u.done||u.flight)return false;
  const q=sky(u),m=sample(p,q),plan=!m.error&&search(u,p,q,m);
  if(!plan){u.fail=m.error||'route';u.until=u.t+1.8;return false}
  u.fail='';u.guide=false;
  u.flight={p,q,m,plan,start:u.t,end:u.t+1.45};
  return true
 }
 function land(u){
  const {p,m,plan}=u.flight;
  const all=m.hits.concat(plan.extras),blue=all.filter(v=>v.blue).length;
  // The user's own stroke allocates new capacity. Whole circuits earn a bounded harvest.
  const research=m.hits.slice().sort((a,b)=>dist(a,p[0])-dist(b,p[0]))[0].blue;
  const income=u.boot+floor(u.built*.68);
  const delivered=max(1,floor(income*(.18+.82*all.length/12)));
  const cash=u.stock+delivered,price=max(1,floor(cash*.16));
  const cost=min(cash>price?cash-price:cash,capacity-u.built,ceil((u.boot+u.built*.21)*(1+.42*u.works)));
  const built=max(0,cost),upgrade=cash>=price+1&&(research?u.lab<9:u.works<9);
  const paid=built+(upgrade?price:0);
  u.spent+=paid;u.earned+=delivered;u.stock=cash-paid;
  u.built+=built;
  if(upgrade){if(research)u.lab++;else u.works++}
  const paternal=D.code(u.seed,u.genome),maternal=D.code(u.seed,u.second);
  const closed=p.concat(plan.path.slice(1)),novel=D.imprint(closed,all.map(v=>({crown:v.blue})),1.6,abs(plan.bend)>25);
  const child=D.teach(D.teach(u.genome,u.second),novel);
  u.second=u.genome;u.genome=child;
  if(plan.joint)u.joint=round(.51*u.joint+.49*plan.joint);
  u.bias=.7*u.bias+.3*plan.shift;
  u.spread=bound(u.spread*(plan.extras.length>u.record?.9:1.13),28,116);
  u.record=max(u.record,plan.extras.length);
  u.gen++;u.done=u.built===capacity;
  u.rounds.push({id:u.gen,paternal,maternal,child:D.code(u.seed,child),own:m.hits.length,other:plan.extras.length,blue,
    delivered,built,paid,stock:u.stock,trial:plan.trial,total:plan.total,parents:plan.parents,solo:plan.solo,joint:plan.joint,research,upgrade,works:u.works,lab:u.lab,bias:u.bias,spread:u.spread});
  u.phase+=Math.PI*(.31+u.world*.09);u.last={...u.flight,t:u.t,built,research,upgrade};u.flight=null
 }
 function tick(u,dt){
  u.t+=dt;
  if(u.flight&&u.t>=u.flight.end)land(u)
 }
 return {begin,sky,near,sample,submit,tick,C,capacity,search}
}
if(typeof module!=='undefined'&&module.exports)module.exports=Swarm;
