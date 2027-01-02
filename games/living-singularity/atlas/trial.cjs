const {G,A}=require('./common.cjs');
function flight(x,who=0){
 const r=G.rng(x.seed^281374223),s=A.make(x);let target=0;
 const {d}=G,point=p=>[1,Math.round(p.x),Math.round(p.y)];
 let issued=0;
 while(!s.done){
  const t=s.tick,b=s.pilots[0],n=b.body.length;
  let a=null;
  const rate=[3,7,12,11][who];
  if(who===3){
   if(t%rate===0)a=[1,26+r()*668,132+r()*831];
   if(t%rate===rate-1)a=[2]
  }else if(t%rate===0){
   let p=s.stars[target];
   if(p.lit){
    if(n>=(who?4:3)&&s.held)a=[2];
    const distance=a=>d(b,a)+(who===0&&s.pilots.slice(1).some(q=>q.fuel>0&&d(q,a)<210)?330:0);
    p=s.stars.filter(z=>!z.lit).sort((a,c)=>distance(a)-distance(c))[0];target=p.id
   }
   if(!a){
    let j=p.cover?.findIndex(Boolean)??-1;
    let to=j>=0?p.ports[1-j]:p.ports[d(b,p.ports[0])<d(b,p.ports[1])?0:1];
    if(!n&&s.wake===0&&t===0)to=p.ports[0];
    if(n<3&&s.wake>0&&j<0&&s.food.some(z=>z.owner<0))to=s.food.filter(z=>z.owner<0).sort((a,c)=>d(b,a)-d(b,c))[0];
    const noise=[0,28,63][who];
    a=point({x:to.x+noise*(r()*2-1),y:to.y+noise*(r()*2-1)})
   }
  }
  const cmd=A.record(x,t,a);if(cmd)issued++;
  A.tick(s,cmd)
 }
 return {s,issued}
}
module.exports={flight};
if(require.main===module){
 for(let [m,v] of A.maps.entries()){
  let result=[];
  for(let l=0;l<3;l++){
   let n=[0,0,0,0],per=+process.argv[2]||5;
   for(let i=0;i<per;i++)for(let f=0;f<4;f++){
    let x=A.fresh(m,l,5385468+i*1699);n[f]+=+G.outcome(flight(x,f).s).won
   }
   result.push(n.join('/'))
  }
  console.log(v.name[0],result.join('   '))
 }
}
