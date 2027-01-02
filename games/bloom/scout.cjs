// Fit two complementary branch policies against the pair of incumbent policies.
// Value actual changes of reach and overload when deployed together.
const G=require('./engine')(),prior=require('./prior.json'),M=require('./minds')(G,prior),{samples}=require('./learn.cjs');
const fs=require('node:fs');
function find(){
 const data=samples(0,1536),rnd=G.random(1629);
 const score=w=>data.map(({s,p,f})=>{
  const trial=M.evaluate(s,p,w,f);
  return trial.count-22*trial.danger-trial.danger*.1-(trial.danger>0?13:0)
 });
 const best=(a,b)=>a.map((v,i)=>Math.max(v,b[i]));
 let base=best(score(M.greedy),score(prior));
 let scouts=[];
 for(let n=0;n<2;n++){
  let pop=[M.direct,[-5,-3,8,-10,22,3],[12,-15,21,-3,9,-5],[12,-3,5,1,22,8]];
  const at=()=>pop[Math.floor(rnd()*pop.length)];
  for(let t=0;t<15;t++){
   const pool=[...pop,...Array.from({length:20},(_,i)=>i<5?prior.map(()=>Math.floor(rnd()*49)-24):M.vary(at(),at(),rnd,1+Math.floor((17-t)*rnd())))];
   const results=pool.map(w=>{
    const vals=score(w);
    return {w,v:vals.reduce((a,v,i)=>a+Math.max(0,v-base[i]),0)}
   }).sort((a,b)=>b.v-a.v);
   pop=results.filter((v,i)=>!i||v.v!==results[i-1].v).slice(0,6).map(x=>x.w);
  }
  scouts.push(pop[0]);base=best(base,score(pop[0]))
 }
 return scouts
}
if(require.main===module){const result=find();console.log(result);fs.writeFileSync('scouts.json',JSON.stringify(result)+'\n')}
