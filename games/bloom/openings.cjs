// Curate real, reversible openings using measured counterfactuals. No bonus branches.
const G=require('./engine')(),M=require('./minds')(G,require('./prior.json'));
const picks=[];
for(let seed=1;seed<30000;seed++){
 const s=G.fresh(seed,1);
 for(const y of [1,2,3]){
  const p=[6*y,6*y+5];if(s.b[p[0]]!==1||s.b[p[1]]!==1||s.b.slice(p[0]+1,p[1]).includes(1))continue;
  const a=M.plan(s,p),b=M.plan(s,p.slice().reverse());
  if(a.count>=17&&a.depth>=3&&a.first.count+4<=a.count&&b.count===a.count){
   picks.push({seed,p,len:a.count,base:a.first.count,depth:a.depth,branches:a.lines.length,gen:a.gain,colors:s.b.slice(...[p[0]+1,p[1]]).join('')})
  }
 }
}
console.log(picks.length);console.table(picks.sort((a,b)=>b.gen-a.gen||b.len-a.len).slice(0,15))
