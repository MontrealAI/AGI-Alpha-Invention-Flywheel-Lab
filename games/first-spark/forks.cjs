const G=require('./spark')(),F=require('./tape')(G),{race}=require('./lab.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const log={trials:256,offered:0,exact:0,better:0,same:0,worse:0,firstHeart:0,parentWins:0,childWins:0,nearAim:0,nearMatch:0};
const rows=[];
for(let i=0;i<log.trials;i++){
 const s=race(39447877+i*4441,2,'thumb'),l=F.lesson(s);
 if(!l)continue;
 log.offered++;const {f,base}=l;
 const copy=F.branch(s,f,f.v),parent=F.branch(s,f,base.v);
 assert.equal(F.digest(copy),F.digest(s));log.exact++;
 assert.deepEqual(parent.flights.slice(0,f.id),s.flights.slice(0,f.id));
 assert.equal(parent.flights[f.id].n,base.n);
 log[s.hearts>parent.hearts?'better':s.hearts===parent.hearts?'same':'worse']++;
 log.parentWins+=parent.hearts===6;log.childWins+=s.hearts===6;
 log.firstHeart+=s.hearts===6&&parent.hearts!==6;
 for(const d of [-8,8]){
  const n=F.branch(s,f,(f.v+d+G.S)%G.S).flights[f.id];
  log.nearAim++;log.nearMatch+=f.hits.every((z,j)=>n.hits[j]?.id===z.id)
 }
 rows.push({seed:s.seed,id:f.id,angle:f.v,parent:base.v,childHearts:s.hearts,parentHearts:parent.hearts})
}
console.log(log);fs.writeFileSync('evidence/forks.json',JSON.stringify({log,rows})+'\n')
