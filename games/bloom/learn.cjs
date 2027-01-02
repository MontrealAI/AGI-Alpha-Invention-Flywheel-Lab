const G=require('./engine')(),M=require('./minds')(G,[10,0,0,0,0,0]);
const {random,word,W,H,idx,heights,pairs}=G;
function samples(start,n){
 const out=[];
 for(let id=start;id<start+n;id++){
  const r=random(word(id)),s=G.fresh(id,id%3);s.t=Math.floor(r()*24);
  const h=Array.from({length:W},()=>Math.floor(3+6*r()));
  for(let i=0;i<W;i++)for(let j=0;j<H;j++)s.b[idx(i,j)]=j<h[i]?1+Math.floor(r()*(3+s.l)):0;
  const f=M.facts(s);
  const list=pairs(s.b).map(p=>({p,t:M.evaluate(s,p,M.greedy,f)})).filter(a=>a.t.choices>0);
  if(!list.length)continue;
  const {p}=list[Math.floor(r()*list.length)];
  out.push({s,p,f})
 }
 return out
}
function benchmark(pop,data){
 return pop.map(w=>{
  let energy=0,alive=0,tally=0;
  for(const {s,p,f} of data){
   const q=M.evaluate(s,p,w,f);
   tally+=q.count;alive+=+(q.danger===0);energy+=q.count-8*q.danger+(q.danger===0?8:0)
  }
  return {w,energy,alive,tally}
 }).sort((a,b)=>b.energy-a.energy)
}
function train(){
 const r=random(1498),data=samples(0,640);
 let pop=[M.greedy,M.direct];
 for(let k=0;k<13;k++){
  const at=()=>pop[Math.floor(r()*pop.length)];
  const kids=Array.from({length:18},()=>M.vary(at(),at(),r,1+Math.floor(r()*(12-k*.7))));
  const scores=benchmark([...pop,...kids],data);pop=scores.filter((v,i)=>!i||v.energy!==scores[i-1].energy).slice(0,6).map(v=>v.w);
  console.log(k,scores[0])
 }
 return pop[0]
}
if(require.main===module){
 const prior=train();require('node:fs').writeFileSync('prior.json',JSON.stringify(prior)+'\n')
}
module.exports={samples,benchmark,train}
