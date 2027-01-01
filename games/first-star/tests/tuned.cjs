// A direct optimizer with a preset selected without seeing the evaluation skies.
// Run the identical production search with a different *default* and no carry-over.
const fs=require('node:fs'),vm=require('node:vm'),O=require('../orbit'),S=require('../school'),{T,rng,pt,list}=O;
function field(seed,g){
 const rand=rng(seed*997+g*11021),c={x:0,y:0,r:100,need:2,fruit:[],red:[],id:seed+'.'+g};
 const axis=(seed%13)*T/13+(rand()-.5)*1.2,base=.82+rand()*.37;
 for(let k=-1;k<=1;k++)c.fruit.push(pt(c,axis+k*.84,100*(base+rand()*.19-.09)));
 c.red.push(pt(c,axis+2.1+rand()*.5,70+rand()*32));
 if(g>=100&&g%2===0)c.red.push(pt(c,axis-1.67,75+rand()*35));
 return c
}
const factory=m=>vm.runInNewContext(fs.readFileSync(__dirname+'/../school.js','utf8').replace('margin:.115','margin:'+m)+';School',{Orbit:O,Math});
const grid=[.004,.008,.016,.032,.06,.115].map(x=>[x,factory(x)]);
const mean=a=>a.reduce((a,b)=>a+b,0)/a.length;
const stats={};
for(const budget of [5,10]){
 const dev=grid.map(([x,m])=>[x,mean(list(64,j=>m.plan(field(j+16,100),[],m.base(),m.base(),j+116,budget,'direct').value))]);
 const best=dev.reduce((a,b)=>b[1]>a[1]?b:a)[0],M=grid.find(a=>a[0]===best)[1];
 const pairs=[];
 for(let seed=7001;seed<7097;seed++){
  const first=field(seed,0),p=O.sweep(first,0,T).map(q=>pt(first,O.angle(first,q),100+23*Math.cos(O.angle(first,q)*2+seed)));
  const root={...S.base(),...O.imprint(p,first),id:1};
  let a=root,b={...S.base(),ring:root.ring.slice(4).concat(root.ring.slice(0,4))};
  for(let g=1;g<=8;g++){
   const c=field(seed,g),trial=S.plan(c,[],a,b,seed+g,budget);
   // Charge both methods the same warmup and test probe counts.
   M.plan(c,[],a,b,seed+g,budget,'direct');
   const child=S.teach(c,trial.path,trial,a,b,g+1,1,'scout');
   if(!trial.error&&child){b=a;a=child}
  }
  const score=(m,mode)=>mean(list(4,j=>m.plan(field(seed,100+j),[],a,b,seed+100+j,budget,mode).value));
  pairs.push([seed,score(S,'family'),score(M,'direct')])
 }
 const dv=pairs.map(x=>x[1]-x[2]);
 const ran=rng(481);
 const sample=list(2000,()=>mean(list(96,()=>dv[Math.floor(ran()*96)]))).sort((a,b)=>a-b);
 stats[budget]={dev,best,family:mean(pairs.map(x=>x[1])),direct:mean(pairs.map(x=>x[2])),difference:mean(dv),interval:[sample[50],sample[1949]],wins:dv.filter(x=>x>0).length,pairs}
}
console.log(JSON.stringify(stats))
