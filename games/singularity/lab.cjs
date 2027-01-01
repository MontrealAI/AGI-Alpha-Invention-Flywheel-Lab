const D=require('./physics')(),fs=require('fs'),{createCanvas}=require('@napi-rs/canvas');
fs.mkdirSync('../../work',{recursive:true});
const cv=createCanvas(720,1000),btn=[{},{},{},{}],output={};
const dom={querySelector:k=>k==='canvas'?cv:output,querySelectorAll:()=>btn};
cv.getBoundingClientRect=()=>({width:720,height:1000,x:0,y:0});
cv.setPointerCapture=()=>{};
let frame,now=1;
Function("document","Orbits","requestAnimationFrame","performance",fs.readFileSync(__dirname+'/lab.html','utf8').split('<script>')[1].split('</script>')[0])(dom,()=>D,f=>frame=f,{now:()=>now});
for(let m=0;m<4;m++){
 const p=new Set();let top=0,target=0,bank=0,wiggle=0,click=0,count=0,caught=0,n=0;
 for(let k=0;k<25;k++){const v=D.field(801+k);let best=null;
 for(let y=246;y<908;y+=40)for(let x=53;x<=670;x+=35){
 let a=D.finger(x,y),s=D.test(v,a,m);p.add(s.gems.map(g=>g.id).join('/'));
 if(!best||s.gems.length>best.gems.length)best=s;
 wiggle+=Math.abs(s.path[72].x-D.test(v,D.finger(x+8,y+5),m).path[72].x);n++
 }
 top+=best.gems.length;
 for(const z of v.stars){let s=D.test(v,z,m);target+=s.gems.some(g=>z.id===g.id);bank+=+(s.bank>0);click+=s.gems.length;count++}
 }
 btn[m].onclick();frame(++now);
 for(let j=0;j<3;j++){
  const z=D.field(801+j).stars[3+j],e={pointerId:1,clientX:z.x+29,clientY:z.y-19};
  cv.onpointerdown(e);for(let i=0;i<8;i++){e.clientX-=29/8;e.clientY+=19/8;cv.onpointermove(e);frame(now+=16)}
  if(j===1)fs.writeFileSync('../../work/lab-'+m+'.png',cv.toBuffer('image/png'));
  cv.onpointerup(e);for(let t=0;t<46;t++)frame(now+=16)
 }
 console.log({m,top:top/25,aim:target/count,bank:bank/count,points:click/count,drift:wiggle/n,sets:p.size,run:output.textContent})
}
