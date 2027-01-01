'use strict';
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const fs=require('fs'),assert=require('node:assert/strict');
const text=name=>fs.readFileSync(__dirname+'/../'+name,'utf8');
global.document={createElement:()=>createCanvas(160,160)};
const D=require('../duel')(),S=require('../swarm')(D);
const replay=require('../premiere')(D,S);
assert.deepEqual(replay.summary,{seed:31547,score:784,echo:225,steals:9,built:4096,gen:14,relay:10,feature:3,code:'e1.ocb.gggggggggggg0ola3ta'});
// Cache each simulation step for frame-accurate match cuts. No change to play or reward rules.
const sceneSource=text('premiere.js').split('if(typeof module')[0]
 .replace('if(i%2===0)','if(true)').replace('return {scene,duration','return {frames,orbits,solar,scene,duration');
const reel=Function(sceneSource+'\nreturn Premier')()(D,S);
assert.deepEqual(reel.summary,replay.summary);
// Keep live actors, HUD, trajectories and payouts. The trailer supplies its own footer.
const painting=text('paint.js').replace(/  text\(notice,360,978.*$/m,'')
 .replace(/  text\(cue,360,979.*$/m,'').replace(/  text\(L\('Forge ',.*$/m,'')
 .replace(/for\(let k=0;k<4;k\+\+\)\{b\.quadraticCurveTo.*?b\.rotate\(PI\/2\)\}/,
 'b.quadraticCurveTo(.11,-.12,1,0);b.quadraticCurveTo(.11,.12,0,1.28);b.quadraticCurveTo(-.11,.12,-1,0);b.quadraticCurveTo(-.11,-.12,0,-1.28);')
 .replace("'SNATCH '","'STEAL '").replaceAll('1000 ', 'bold ').replaceAll('system-ui, sans-serif','"DejaVu Sans", sans-serif');
const {Illustrator,Atelier}=Function('Swarm',painting+'\nreturn {Illustrator,Atelier}')(require('../swarm'));
const api={T:D.TAU,pt:D.at,list:D.list,rng:D.random};
async function setup(){
 const folder='../../../docs/research/infinite-evolution/';
 const [poster,city,sky]=await Promise.all([folder+'echo.png',folder+'city.png','../../first-star/assets/sky.webp'].map(n=>loadImage(n)));
 for(const a of [poster,city,sky]){assert(a.width>700);if(!a.naturalWidth)Object.defineProperty(a,'naturalWidth',{value:a.width});if(!a.complete)Object.defineProperty(a,'complete',{value:true})}
 return {poster,city,sky}
}
function sendJPEG(c,key){
 const data=c.toBuffer('image/jpeg',86).toString('base64');
 console.log('PREVIEW '+key+' '+data.length);
 for(let i=0;i<data.length;i+=3600)console.log('JPEG '+key+' '+data.slice(i,i+3600))
}
module.exports={createCanvas,GlobalFonts,D,S,reel,Illustrator,Atelier,api,setup,sendJPEG};
if(require.main===module)setup().then(({poster,city,sky})=>{
 const c=createCanvas(720,1120),b=c.getContext('2d'),pic=Illustrator(b,D,poster,sky,(x,y)=>x);
 const samples=createCanvas(960,496),ctx=samples.getContext('2d');
 [0.34,4.6,5.73,10.76,17.6,21.13,21.35,22.73,24,32].forEach((v,i)=>{
 const frame=i===0?replay.scene(v):i<8?reel.frames[Math.round(v*30)]:replay.scene(v);
 pic.paint(frame);ctx.drawImage(c,(i%5)*192,Math.floor(i/5)*248,192,298);
 });sendJPEG(samples,'proof');
}).catch(e=>{console.error(e);process.exitCode=1});
