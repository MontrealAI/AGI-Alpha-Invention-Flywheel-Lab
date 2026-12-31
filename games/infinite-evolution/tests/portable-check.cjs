'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict'), path=require('node:path');
// node portable-check.cjs path/to/NOVA/game path/to/Stellar/game [path/to/portable.js]
// Both directories need tests/weave.cjs and tests/routes.cjs. NOVA is #664.
// Exercise the JSON parser with the real flight variables, no storage and a stub DOM.
const [old,newer,portable]=process.argv.slice(2);
const lib=fs.readFileSync(portable||path.join(newer,'src','portable.js'),'utf8');
const report=[];
let imported='';
for(const directory of [path.resolve(old,'tests'),path.resolve(newer,'tests')]){
const test=fs.readFileSync(directory+'/weave.cjs','utf8');
const code=test.slice(0,test.indexOf('const {create,storage,src}'))+
"return shim;";
const shim=new Function('require','__dirname',code)(require,directory)
 .replace("launch();",lib.replaceAll(String.fromCharCode(92),String.fromCharCode(92,92))+"\nlaunch();")
 .replace("state:()=>", "flightData,readCheckpoint,state:()=>");
const {create,storage}=new Function('require','__dirname',shim+'\nreturn {create,storage}')(require,directory);
const ui=create(390,844,{getItem(){throw Error()},setItem(){throw Error()}},156);
const runs=[0,0,0,0,0,0];let denied=0;
if(imported)assert(ui.readCheckpoint(imported));
for(let n=1;n<=32;n++){
 for(let k=0;k<3000;k++){
  const p=ui.state().phase;
  if(k%47===0||p>=4){
   const data=JSON.stringify(ui.flightData());
   try{assert.deepEqual(ui.readCheckpoint(data),JSON.parse(data))}catch(error){console.error(JSON.stringify(JSON.parse(data).f).slice(0,1600));throw error}
   runs[p]++;
   if(p===5){imported=data;for(const mutate of [r=>r.e.score='-77',r=>r.f.weave.armor=700,r=>r.f.done=['<img>'],r=>r.f.garden.beds[0].life='infinite',r=>r.f.weave.pack[0].kind='<html>']){
     const q=JSON.parse(data);mutate(q);assert.throws(()=>ui.readCheckpoint(JSON.stringify(q)));denied++;
    }
    ui.buy(ui.options()[0].key);break
   }
  }
  if(k%20===0)ui.enter();
  ui.step(1/90);
 }
 assert.equal(ui.state().e.log.length,n);
}
report.push({edition:report.length?'Stellar':'NOVA',phases:runs,invalidRejected:denied,flights:32})
}
console.log(JSON.stringify({seed:156,layout:[390,844],scope:'Motion, payment and checkpoint serialization with unavailable storage and stub DOM. No native file dialogs.',novaPendingImported:true,report},null,2));
