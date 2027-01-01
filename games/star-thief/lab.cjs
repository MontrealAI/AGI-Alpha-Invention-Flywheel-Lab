const G=require('./engine')(),fs=require('fs');
const policies=['dash','patient','gather','pirate','rival','camp','fixed','thumb'];
function run(seed,style,mode){
 const s=G.garden(seed,mode),r=G.rng(seed+9900);
 let aim=null;
 for(let i=0;i<2700&&!s.done;i++){
  if(i%(style==='thumb'?23:13)===0){
   const p=G.decide(s,0,style==='thumb'?'rival':style);
   const e=style==='thumb'?70:0;
   aim=p.task==='bank'?mode===0?G.sun:null:G.loc(p.x+e*(r()-.5),p.y+e*(r()-.5))
  }
  G.tick(s,aim)
 }
 return {win:s.win,done:s.done,t:s.tick/60,b:s.bots.map(a=>a.bank.length),thefts:s.events.filter(e=>e.kind==='steal').length,swings:s.events.filter(e=>e.kind==='steal'&&e.count>=2).length}
}
let data=[];
for(let m=0;m<3;m++)for(let k of policies){
 let a=Array.from({length:+process.argv[2]||12},(_,i)=>run(3517+i*1937,k,m));
 let mean=f=>+(a.reduce((t,r)=>t+Number(f(r)),0)/a.length).toFixed(2)
 data.push({m,k,win:mean(r=>!!r.win),done:mean(r=>r.done),sec:mean(r=>r.t),you:mean(r=>r.b[0]),nyx:mean(r=>r.b[1]),cuts:mean(r=>r.thefts),big:mean(r=>r.swings)})
}
fs.writeFileSync('lab.json',JSON.stringify(data,null,1)+'\n');console.log(data.map(z=>Object.values(z).join(' ')).join('\n'))
