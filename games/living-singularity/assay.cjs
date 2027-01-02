const G=require('./sky')(),F=require('./tape')(G),{race}=require('./lab.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length,pretty=x=>Math.round(x*10000)/10000;
const avg=x=>pretty(mean(x)),se=x=>{const m=mean(x);return pretty(Math.sqrt(mean(x.map(z=>(z-m)**2))/(x.length-1)))};
function test(){
 const matches=[],results=[],actual=[],histogram={},totals={trainingProbes:0,trainingSteps:0,tests:0,descendants:0,personalWins:0,inheritedWins:0,draw:0};
 const arms=['learn','self','slope','frozen','single','fixed','grid','direct','random','reset','wide'];
 const graph=[],examples=[];
 for(let i=0;i<192;i++){
  const climate=1838033+577*i,seed=2511137+7027*i;
  let m=G.memory(),prev,history=[m],pool=[[],[]];
  for(let j=0;j<3;j++){
   const s=race(1433411+5689*i+17*j,'dawn',{climate,memory:m}).s;
   for(let k=0;k<2;k++)for(const b of s.pilots)if(b.self[k+2])pool[k].push(b.self[k]);
   prev=s;m=F.archive(s);history.push(m);totals.trainingProbes+=s.probes;totals.trainingSteps+=s.tick
  }
  const independent=pool.map(z=>z.length?Math.round(mean(z)):24).concat([1,1]);
  const world=G.world(seed,climate,m),raw={};
  function log(key,gap,cost){
   const a=raw[key]??={centres:0,gates:0,gap:0,probes:0};
   a.centres+=gap<=9;a.gates+=gap<35;a.gap+=gap;a.probes+=cost
  }
  for(const a of world.stars){
   const j=a.id%2,o=G.core,v=10,t=65+a.id*37;
   const one=(name,prior)=>log(name,G.probe(o,a,j,t,v,prior[a.k]).miss,1);
   for(const [k,h] of history.entries())one('prior'+k,h);
   one('pool',independent);
   const old=prev.stars[a.id],p=G.forecast(o,old,j,t,v,m[a.k]).p;
   log('coordinates',G.d(G.port(a,j,t+Math.ceil(G.d(o,p)/v)),p),1);
   one('perfectWind',G.rates(climate).map((_x,k)=>k===a.k?Math.round(Math.abs(a.spin)*1000):24));
   for(const k of ['learn','slope','grid','direct','random','reset','wide','pool3']){
    const q=G.seek(o,a,j,t,v,k==='pool3'?independent:m,k==='pool3'?'learn':k,i*718+a.id,true);
    assert.equal(new Set(q.tried.map(z=>z[0])).size,3);
    log(k,q.miss,3)
   }
   totals.tests++
  }
  matches.push({climate,seed,history,raw});
  const {rows}=race(seed,'dawn',{climate,memory:m});
  const x=F.fresh(seed,climate,m);for(const row of rows)F.record(x,row[0],row.slice(1));
  const plays={};
  for(const kind of arms){
   const w=F.run(x,G.END,kind),z=G.outcome(w);
   const finals=w.lab.filter(q=>q.miss!=null);
   plays[kind]=[z.suns,z.solo,z.won?1:0,w.probes,z.depth,finals.length,finals.filter(b=>b.miss<=9).length];
   if(kind==='learn'){
    assert.equal(F.digest(F.run(F.parse(F.pack(x)))),F.digest(w));
    for(const q of w.lab)if(q.gen>=2){
     const a=w.stars[q.star],probe=m=>G.probe(q.o,a,q.j,q.t,q.v,m[a.k]).miss;
     const old=probe(q.own),now=probe(q.prior);
     totals.descendants++;
     if(now<old)totals.inheritedWins++;else if(now>old)totals.personalWins++;else totals.draw++;
     if(old>=35&&now<=9&&examples.length<10)examples.push({code:F.pack(x),pilot:q.id,gen:q.gen,t:q.t,star:q.star,old,now,own:q.own,prior:q.prior});
     const f=histogram[q.gen]??={n:0,before:0,after:0};f.n++;f.before+=old<=9;f.after+=now<=9
    }
   }
  }
  results.push({seed,plays})
 }
 const hit={};for(const k of Object.keys(matches[0].raw)){
  const row=matches.map(z=>z.raw[k]),delta=matches.map(z=>(z.raw[k].centres-z.raw.prior0.centres)/6);
  hit[k]={centres:row.reduce((a,z)=>a+z.centres,0),touches:row.reduce((a,z)=>a+z.gates,0),gap:avg(row.map(z=>z.gap/6)),budget:row[0].probes/6,delta:avg(delta),se:se(delta)}
 }
 const outcomes={};
 for(const k of arms){
  const data=results.map(z=>z.plays[k]),gain=results.map(z=>z.plays[k][0]-z.plays.learn[0]);
  outcomes[k]={wins:data.reduce((a,z)=>a+z[2],0),suns:avg(data.map(z=>z[0])),free:avg(data.map(z=>z[1])),checks:avg(data.map(z=>z[3])),delta:avg(gain),se:se(gain)}
 }
 console.log(totals);console.table(hit);console.table(outcomes);console.log('examples',examples.length);
 fs.writeFileSync('evidence/assay.json',JSON.stringify({totals,histogram,hit,outcomes,examples,matches,columns:['suns','descendantOnly','win','probes','depth','arrivals','centres'],results})+'\n')
}
test()
