const G=require('./engine')();
function go(seed,l,model,who,limit=100){
 let s=G.fresh(seed,l),r=G.random(G.word(seed+883)),sum=0,diff=0,turns=0,branches=0,amb=0;
 while(!s.over&&s.t<limit){
  const actions=G.pairs(s.b);
  if(!actions.length)break;
  let best=-Infinity,move;
  const h=G.heights(s.b);
  for(const p of actions){
   const t=G.trace(s.b,...p,model),a=t.lines[0].cells;
   let score=who===0?r():who===1?a.length:who===2?t.count:t.count+h.reduce((v,z,i)=>{
    let n=z;for(let j=i;j<G.N;j+=G.W)n-=t.used[j];
    return v-(n>=G.H?500:0)-.032*n**3
   },0);
   if(score>best){best=score;move=t}
  }
  sum+=move.count;diff+=+(move.depth>0);branches+=+(move.lines.length>move.depth+1);amb+=+(move.choices>0);turns++;
  s=G.settle(s,move)
 }
 return [s.t,sum,diff,branches,amb,+!s.over]
}
if(require.main===module){
 for(let m=0;m<3;m++)for(let l=0;l<3;l++){
  const list=[];
  for(let who=0;who<4;who++){
   const n=Number(process.argv[2]||50);
   const all=Array.from({length:n},(_,k)=>go(1000+k,l,m,who)),sum=i=>all.reduce((z,v)=>z+v[i],0);
   list.push([sum(0)/n,sum(1)/sum(0),sum(2)/sum(0),sum(3)/sum(0),sum(4)/sum(0),sum(5)].map(v=>v.toFixed(1)).join(' '))
  }
  console.log(G.versions[m],l,list.join(' | '))
 }
}
module.exports=go;
