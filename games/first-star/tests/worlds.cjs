'use strict';
const O=require('../orbit'),Sky=require('../sky'),S=require('../school'),assert=require('node:assert/strict');
const {T,pt,rng}=O;
const R={runs:[],failure:[],accepted:0,rejected:0,duplicates:0,controls:0,invalid:0,valid:0};
function play(seed,pol,order,worlds=3){
 const s=Sky.start(seed),r=rng(seed+11);let misses=0,solos=0,protectedCount=0;
 for(let z=0;z<worlds;z++){
  if(z)assert(Sky.next(s));
  while(s.age!==6){
   let nodes=Sky.map(s,5*r()),c=nodes[order%nodes.length];
   if(s.age===1)c=nodes[0];
   let success=false;
   const dir=c.spin||1;
   for(let i=0;i<5;i++){
    const a=!s.age?Math.PI*.83:c.safe-Math.PI*.5*dir;
    const full=!s.age||(!c.duo&&order!==0&&!i);
    const path=c.auto?[]:O.sweep(c,a,(full?T:Math.PI)*dir,c.r*[1,1,.88,.8,.94][i]);
    const before=JSON.stringify(s);
    const h=Sky.result(s,c,path,1,pol);
    if(h.error){misses++;R.rejected++;assert.equal(JSON.stringify(s),before);continue}
    if(s.age===0){
     assert(Sky.result(s,c,O.sweep(c,0,.36)).error);
     assert(Sky.result(s,c,O.sweep(c,0,2*T)).error);R.controls+=2
    }
    if(c.spin){
     assert.equal(Sky.result(s,c,O.sweep(c,a,-dir*Math.PI)).error,'spin');R.controls++
    }
    if(h.saved)protectedCount++;
    if(!h.joint&&!h.auto)solos++;
    assert(Sky.commit(s,h));R.accepted++;
    assert.equal(Sky.commit(s,h),false);R.duplicates++;
    assert.equal(s.cash+s.spent+s.bank,s.world*120);assert(s.bank>=0&&s.cash>=0&&s.spent>=0);
    assert.equal(s.log.length,new Set(s.log.map(v=>v.id)).size);
    if(!Sky.valid(s)){R.invalid++;throw Error('invalid save '+JSON.stringify(s.log.at(-1)))}
    R.valid++;success=true;break
   }
   if(!success){R.failure.push([seed,z,c.id,order,pol]);return null}
  }
 }
 return [s.cash,s.spent,misses,solos,protectedCount,JSON.stringify(s)]
}
for(const pol of ['auto','keep','learn','guard'])for(let order=0;order<3;order++){
 let wins=0,totals=[0,0,0,0,0];
 for(let i=0;i<24;i++){
  const result=play(i+303,pol,order);
  if(result){wins++;totals=totals.map((v,j)=>v+result[j]);
   if(i<2)assert.deepEqual(play(i+303,pol,order),result)}
 }
 R.runs.push({pol,order,wins,totals})
}
console.log(JSON.stringify(R,null,2))
