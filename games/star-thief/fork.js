// A fork is always an exact prefix. No granted stars, score editing or new seed.
function Fork(G,F){
 function seek(match,q,n=7){
  const first=F.turning(match);
  const starts=[...new Set([first,Math.max(1,q.steps.length-103),Math.max(1,Math.floor(q.steps.length*.34))])];
  const copy=s=>JSON.parse(JSON.stringify(s));
  let last=null;
  for(const fork of starts){
   const base=F.replay(q,fork*3);
   if(base.done)continue;
   if(!last)last={fork,solution:null};
   if(match.win)return last;
   for(let j=0;j<n;j++){
    const w=copy(base),a=q.steps.slice(0,fork);
    for(let i=0;i<250&&!w.done;i++){
     const step=i%(4+(j%4));
     if(!step){
      const aim=G.decide(w,0,['rival','pirate','patient','gather','dash','pirate','rival','patient'][j%8]);
      w.target=aim.task==='bank'?0:F.encode(aim.x,aim.y)
     }
     a.push(w.target);
     for(let h=0;h<3;h++)G.tick(w,F.aim(w.target))
    }
    if(w.win&&a.length<=2400){
     const solution={seed:q.seed,brain:q.brain,steps:a};
     const check=F.replay(solution);
     if(check.win)return {fork,solution}
    }
   }
  }
  return last||{fork:1,solution:null}
 }
 function route(q,start){
  const path=[];
  F.replay(q,q.steps.length*3,s=>{
   if(s.tick>=start&&s.tick%5===0)path.push({t:s.tick,x:s.bots[0].x,y:s.bots[0].y})
  });
  return path
 }
 return {seek,route}
}
if(typeof module!=='undefined')module.exports=Fork;
