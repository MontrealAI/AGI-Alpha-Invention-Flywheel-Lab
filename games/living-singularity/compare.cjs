const G=require('./sky')(),S=require('./experiments')(G),{pilot}=require('./lab.cjs'),fs=require('node:fs');
const n=42,tests=[];
for(const [rule,label] of ['ribbon','lasso','slingshot'].entries()){
 for(const k of ['practised','random','impatient']){
 const bits=[];for(let i=0;i<n;i++){
  const w=G.world(703819+i*311,187219+i*151,G.memory(),rule),r=G.rng(i*601+892);
  let destination=null,h;
  while(!w.done){
   const b=w.pilots[0],nearest=w.stars.filter(a=>!a.lit).sort((a,c)=>G.d(b,a)-G.d(b,c))[0];
   let input=null,t=w.tick;
   if(!rule)input=pilot(w,k==='practised'?'hybrid':k==='random'?'random':'tiny',r);
   if(rule===1){
    if(k!=='practised')input=pilot(w,k==='random'?'random':'tiny',r);
    else{
     const p=G.at(nearest,t*.32,39);
     input=t%29===28?[2]:[1,Math.round(p.x),Math.round(p.y)]
    }
   }
   if(rule===2){
    let step=t%24;
    if(k!=='impatient'||t<24){
     if(step===0){
      const p=nearest.ports[0],a=k==='random'?r()*G.T:G.dir(b,p);
      destination=G.at(G.core,a,-Math.min(177,G.d(b,p)*.35+25));
      input=[1,G.core.x,G.core.y]
     }
     if(step===2)input=[1,destination.x,destination.y];
     if(step===3)input=[2]
    }
   }
   S.step(w,input)
  }
  bits.push({...G.outcome(w),first:w.events.find(z=>z.kind==='sun')?.t??null})
 }
 const mean=f=>+(bits.reduce((a,z)=>a+f(z),0)/n).toFixed(2);
 tests.push({label,k,n,wins:bits.filter(a=>a.won).length,barren:bits.filter(a=>!a.suns).length,first5:bits.filter(a=>a.first&&a.first<=120).length,suns:mean(a=>a.suns),offspring:mean(a=>a.born),seconds:mean(a=>a.steps/24)})
 }
}
console.table(tests);fs.writeFileSync('evidence/experiments.json',JSON.stringify(tests)+'\n')
