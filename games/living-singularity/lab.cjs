const G=require('./sky')(),{rng,range,d}=G,fs=require('fs');
function pilot(s,type,r){
 const t=s.tick,b=s.pilots[0],p=s.stars.filter(z=>!z.lit).sort((a,c)=>d(b,a)-d(b,c))[0];
 const point=p=>[1,Math.round(p.x),Math.round(p.y)];
 if(t<12&&!['random','spam','idle','fling','tiny'].includes(type))return [1,245,811];
 if(type==='idle')return null;
 if(type==='tiny')return !t?[1,285,870]:t===3?[2]:null;
 if(type==='dawn'&&s.wake)return s.held?[2]:null;
 if(type==='one')return t===12?[2]:null;
 if(type==='random'||type==='spam'){
  const gap=type==='spam'?4:11;
  return t%gap===0?[1,34+Math.floor(r()*650),130+Math.floor(r()*827)]:t%gap===gap-1?[2]:null
 }
 if(type==='fling')return t%12===0?[1,360,150]:t%12===10?[2]:null;
 if(type==='lazy')return t%23===12?[2]:t%23===13?point(p):null;
 const n=b.body.length;
 if((type==='split'&&n>=2)||(type==='patient'&&n>=8)||(type==='hybrid'&&n>=5)||(type==='thumb'&&n>=4)||(type==='relay'&&n>=3&&p.cover?.some(x=>x?.id===0)))return [2];
 let to=p;
 let q=p.cover?.findIndex(x=>x!=null);
 if(q>=0)to=p.ports[1-q];
 else if(n<3&&s.food.some(z=>z.owner<0))to=s.food.filter(z=>z.owner<0).sort((a,c)=>d(b,a)-d(b,c))[0];
 else to=p.ports[d(b,p.ports[0])<d(b,p.ports[1])?0:1];
 if(type==='thumb'){
  if(t%5!==0)return null;
  return point({x:to.x+60*r()-30,y:to.y+60*r()-30})
 }
 return point(to)
}
function race(seed,type,params={}){
 let s=G.world(seed,params.climate??seed,params.memory,0,params.policy,params.end),r=rng(seed^818),rows=[];
 while(!s.done){const a=pilot(s,type,r);if(a)rows.push([s.tick,...a]);G.tick(s,a)}
 return {s,rows}
}
function series(n=48,start=60401){
 const stats={};for(const k of ['dawn','one','tiny','random','spam','fling','lazy','solo','split','patient','relay','hybrid','thumb']){
  let rows=range(n,i=>G.outcome(race(start+i*1699,k).s));
  const score=f=>+(rows.reduce((a,x)=>a+f(x),0)/n).toFixed(2);
  stats[k]={wins:rows.filter(r=>r.won).length,stars:score(r=>r.suns),solo:score(r=>r.solo),duets:score(r=>r.duets),sec:score(r=>r.steps/24),depth:score(r=>r.depth)}
 }
 console.table(stats);
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({n,start,stats})+'\n')
}
if(require.main===module)series(+process.argv[2]||48,+process.argv[4]||60401);
module.exports={race,pilot,series};
