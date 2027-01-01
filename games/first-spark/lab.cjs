const G=require('./spark')(),fs=require('fs'),{range,preview,result,rnd,shoot,clamp}=G;
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,round=x=>Math.round(x*1000)/1000;
const pick=(ls,rate)=>ls.map(p=>[p,rate(p)]).reduce((a,b)=>a[1]>=b[1]?a:b)[0];
function action(s,profile,r){
 const variants=range(141,i=>920+i*2.28|0),target=s.cells.filter(z=>z.id<6&&!s.taken[z.id]);
 if(profile==='repeat')return 1080;
 if(profile==='random')return variants[Math.floor(r()*variants.length)];
 if(profile==='heart')return G.steer(s,target[0]);
 if(profile==='cascade')return pick(variants,v=>preview(s,v).n);
 if(profile==='expert')return pick(variants,v=>preview(s,v).value);
 if(profile==='thumb')return clamp(pick(range(17,i=>Math.round(930+i*18.75)),v=>preview(s,v).value)+Math.round((r()-.5)*14),858,1302);
 if(profile==='impatient')return G.steer(s,s.cells[Math.floor(r()*G.N)]);
 if(profile==='reader')return pick(target.map(a=>G.steer(s,a)),v=>preview(s,v).value);
 throw Error(profile)
}
function race(seed,mode,k,brain=G.book(),agent='evolve'){
 const s=G.garden(seed,mode,brain,agent),r=rnd(seed+899);
 for(let j=0;j<2&&s.hearts<6;j++)shoot(s,action(s,k,r));
 return s
}
function lab(n){
 let data=[];
 for(let m=0;m<3;m++)for(let k of ['repeat','random','impatient','heart','thumb','reader','expert','cascade']){
  const z=range(n,i=>race(317*i+6041,m,k));
  const avg=f=>round(mean(z.map(f)));
  const row={m,k,win:avg(s=>Number(s.hearts===6)),hearts:avg(s=>s.hearts),first:avg(s=>Number(s.flights[0].n>1)),births:avg(s=>s.spent/2),depth:avg(s=>result(s).depth),sec:avg(s=>s.time/60),one:avg(s=>Number(s.moves.length===1))};
  console.log(...Object.values(row));data.push(row)
 }
 fs.writeFileSync('lab.json',JSON.stringify({n,data},null,1)+'\n')
}
module.exports={mean,round,pick,action,race,lab};
if(require.main===module)lab(+process.argv[2]||48)
