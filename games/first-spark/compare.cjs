const fs=require('fs'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
const html=fs.readFileSync('lab.html','utf8').split('<script>')[1].split('</script>')[0];
const buttons=Array.from({length:6},(_,i)=>({textContent:['Ray','Bank','Gravity','Ripple','Restart','Next'][i],setAttribute(){}}));
const cv=Object.assign(createCanvas(720,1220),{getBoundingClientRect(){return {left:0,top:0,width:720,height:1220}},setPointerCapture(){}});
let frame;
const state=Function('Spark','Ripple','Bloom','document','requestAnimationFrame',html+';return ()=>s')(
 require('./spark'),require('./lab-extra'),require('./bloom'),{createElement:()=>createCanvas(1,1),querySelector:()=>cv,querySelectorAll:()=>buttons},f=>frame=f);
const scores=[];let clock=0;
for(let i=0;i<4;i++){
 buttons[i].onclick();frame(clock+=100);assert.equal(state().seed,426452);
 for(const j of [5,2]){
  if(state().hearts===6)break;
  const z=state().cells[j],e={clientX:z.x,clientY:z.y,pointerId:1};
  cv.onpointerdown(e);cv.onpointermove(e);cv.onpointerup(e);
  assert(state().time>0);const batch=state().moves.length;
  frame(clock+=100);
  if(batch===1&&state().hearts<6) {
   // Seek to the end of the round's first segment in the test harness.
   for(let k=0;k<state().time;k+=5)frame(clock+=100)
  }
 }
 const w=state();assert(w.moves.length===2||w.hearts===6);
 scores.push([buttons[i].textContent,w.moves,w.hearts,w.spent/2])
}
buttons[5].onclick();assert.equal(state().seed,426769);console.log(scores)
