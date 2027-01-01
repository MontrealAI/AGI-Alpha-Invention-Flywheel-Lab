// Run with Node 20 or newer. No package installation or network access.
const fs=require('node:fs'),path=require('node:path');
const abs=p=>path.resolve(__dirname,p);
const read=p=>fs.readFileSync(abs(p),'utf8');
const pub='../../docs/research/infinite-evolution/';
const asset=(p,mime)=>'data:'+mime+';base64,'+fs.readFileSync(abs(p)).toString('base64');
const html=read('frame.html')
 .replace('/*RULES*/',()=>read('duel.js')+'\n'+read('swarm.js'))
 .replace('/*PAINT*/',()=>read('paint.js'))
 .replace('/*PLAY*/',()=>read('premiere.js')+'\n'+read('play.js'))
 .replace('@@hero@@',()=>asset(pub+'echo.png','image/png'))
 .replace('@@music@@',()=>asset('../first-star/assets/leaf.mp3','audio/mpeg'))
 .replace('@@sky@@',()=>asset('../first-star/assets/sky.webp','image/webp'));
if(process.argv.includes('--check')){
 require('node:assert/strict').equal(html,read(pub+'index.html'),'The playable file must match its sources');
 console.log('Verified the standalone HTML')
}else fs.writeFileSync(abs(pub+'index.html'),html);
