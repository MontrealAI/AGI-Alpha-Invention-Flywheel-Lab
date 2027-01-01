const Duel=require('./duel'),Swarm=require('./swarm'),Premier=require('./premiere');
function campaign(D,seed,mode,other=null){
 const {at,TAU,hatch,list}=D,first=list(32,i=>at(hatch,TAU*i/32,132));
 const g=D.imprint(first,D.intro(),1,false),s=D.arena(seed,g,other);
 let next=.9,cursor=0;
 for(let k=0;k<=24*30+1&&!s.over;k++){
  D.tick(s,1/30);
  if(s.t<next||s.over||mode==='idle')continue;
  let a=s.ai;
  if(mode==='cut'&&(!a||a.end-s.t>.49))continue;
  let n=mode==='cut'?a.c:mode==='attack'&&a?a.c:s.nodes[(cursor%9+9)%9];
  cursor+=mode==='camp'?0:2;
  const r=mode==='big'?310:mode==='cut'?128:mode==='fast'?91:97;
  const p=list(28,i=>at(n,TAU*i/28,r));
  D.stroke(s,p,.86);
  next=s.t+({slow:2.8,mid:1.86,cut:1,big:.96,attack:1.9,camp:1.2,fast:1.26})[mode]
 }
 return s
}
function transfer(D,S){
const zero={inherit:0,direct:0,reset:0,noShape:0,noBias:0},arms={...zero},levels=[],pairs=[];
const seeds=D.list(36,i=>809231+2459*i);
for(const seed of seeds){
 const s=campaign(D,seed,'mid');let u=S.begin(s,1+seed%4);const row={...zero};let errors=0,selected=0;
 for(let i=0;i<120&&!u.done;i++){
  const q=S.sky(u),n=q.jewels[(i*5+seed)%12],p=D.list(29,i=>D.at(S.C,n.a-.08+i/28*1.49,214));
  const m=S.sample(p,q);if(m.error){S.tick(u,.52);errors++;continue}
  if(u.lab>1){
   const a=S.search(u,p,q,m),b=S.search(u,p,q,m,'direct'),c=S.search(u,p,q,m,'reset'),
    d=S.search({...u,genome:{...u.genome,r:Array(12).fill(16)}},p,q,m),
    e=S.search({...u,bias:0,spread:44,joint:21},p,q,m);
   const magnitude=x=>x?1+x.extras.length:0;
   const x=[a,b,c,d,e].map(magnitude);
   const idx=Math.min(3,Math.floor(u.gen/5));
   levels[idx]??={trials:0,...zero};
   for(const [i,key] of ['inherit','direct','reset','noShape','noBias'].entries()){row[key]+=x[i];arms[key]+=x[i];levels[idx][key]+=x[i]}
   selected++;levels[idx].trials++
  }
  if(S.submit(u,p))S.tick(u,1.5);else{S.tick(u,.52);errors++}
 }
 pairs.push({seed,row,won:u.done,errors,selected,gen:u.gen})
}
return {arms,levels,pairs}
}
const D=Duel(),S=Swarm(D);
const film=Premier(D,S);
const a=require('node:assert/strict');
a.equal(film.summary.built,4096);
a.ok(film.summary.relay&&film.summary.steals);
a.equal(film.summary.code,'e1.ocb.gggggggggggg0ola3ta');
for(let k=0;k<=36*30;k++){
 const v=film.scene(k/30);
 a.ok(v&&v.chapter>=0&&v.chapter<=8)
}
console.log(JSON.stringify(transfer(D,S),null,2));
