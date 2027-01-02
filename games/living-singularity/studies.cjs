// Exercise the three playable study controls using the unmodified lab HTML script.
const fs=require('node:fs'),cv=require('@napi-rs/canvas'),G=require('./sky')(),assert=require('node:assert/strict');
const code=fs.readFileSync('lab.html','utf8').split('<script>')[1].split('</script>')[0];
const run=Function('Sky','Studies','Studio','document','setInterval',code+';return ()=>s;');
const note={},buttons=Array.from({length:3},()=>({setAttribute(){}}));
let timer;const el=Object.assign(cv.createCanvas(720,1220),{setPointerCapture(){},getBoundingClientRect(){return {x:0,y:0,width:720,height:1220}}});
const read=run(require('./sky'),require('./experiments'),require('./paint'),{querySelector:a=>a==='canvas'?el:note,querySelectorAll:()=>buttons,createElement:()=>cv.createCanvas(1,1)},f=>timer=f);
const event=(n,x,y)=>el['onpointer'+n]({pointerId:1,clientX:x,clientY:y});
const pass=n=>{while(n--){timer();if(n%10===0){el.data();el.width=720}}};
const stats=[];
for(let i=0;i<3;i++){
 buttons[i].onclick();assert.equal(read().rule,i);
 if(!i){event('down',245,811);pass(11);event('move',110,773);pass(10);event('up');pass(18)}
 if(i===1){
  event('down',225,811);pass(14);
  for(let a=0;a<7;a+=.32){let p=G.at(read().stars[0],a,39);event('move',p.x,p.y);pass(1)}
  event('up');pass(8)
 }
 if(i===2){event('down',360,532);pass(2);event('move',484,664);pass(1);event('up');pass(25)}
 const s=read();assert(s.tick>0&&s.hands===1&&s.food.some(z=>z.owner>=0));
 if(i<2)assert(s.stars[0].lit>0);
 stats.push({name:note.textContent,...G.outcome(s),method:s.stars[0].type});
}
console.table(stats)
