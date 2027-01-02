// BLOOM · deterministic garden. Row zero touches the soil.
function Bloom(){
 'use strict';
 const W=6,H=8,N=W*H,idx=(x,y)=>x+y*W,x=i=>i%W,y=i=>Math.floor(i/W);
 const modes=['drift','bloom','flare'],versions=['cut','thread','tree'];
 function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
 function word(a){a=Math.imul(a^a>>>16,0x7feb352d);a=Math.imul(a^a>>>15,0x846ca68b);return (a^a>>>16)>>>0}
 const heights=b=>Array.from({length:W},(_,i)=>{let h=0;while(h<H&&b[i+h*W])h++;return h});
 function pairs(b){
  const out=[];
  for(let i=0;i<N;i++)if(b[i]){
   for(let j=i+1;j<Math.min(N,i+W-x(i))&&b[j];j++)if(b[i]===b[j])out.push([i,j]);
   for(let j=i+W;j<N&&b[j];j+=W)if(b[i]===b[j])out.push([i,j]);
  }
  return out
 }
 function line(b,a,z){
  if(!Number.isInteger(a)||!Number.isInteger(z)||a===z||a<0||a>=N||z<0||z>=N||!b[a]||b[a]!==b[z])return null;
  const step=Math.sign(z-a)*(x(a)===x(z)?W:y(a)===y(z)?1:0);if(!step)return null;
  const cells=[];for(let j=a;j!==z;j+=step){if(!b[j])return null;cells.push(j)}
  cells.push(z);return cells
 }
 function branches(b,cells,depth,used){
  const d=Math.abs(cells[1]-cells[0])===1?W:1,out=[];
  for(const a of cells.slice(1,-1)){
   for(const step of [d,-d]){
    const next=[a];
    for(let j=a+step;j>=0&&j<N&&b[j]&&!used[j]&&(d===W||y(j)===y(a));j+=step){
     next.push(j);
     if(b[j]===b[a])out.push({cells:next.slice(),depth,from:a,to:j})
    }
   }
  }
  return out
 }
 const size=a=>a.cells.length;
 const high=(b,a)=>size(a);
 function trace(b,a,z,model=2,rank=high){
  // A swipe has the same branches from either end, including exact ties.
  if(z<a)[a,z]=[z,a];
  const row=line(b,a,z);if(!row)return null;
  const used=new Uint8Array(N),lines=[{cells:row,depth:0,from:a,to:z}];
  let frontier=lines.slice(),count=row.length,choices=0;
  for(const i of row)used[i]=1;
  while(model&&frontier.length){
   let options=[];
   for(const p of frontier)options.push(...branches(b,p.cells,p.depth+1,used));
   frontier=[];
   for(const o of options)o.value=rank(b,o,used);
   options.sort((a,b)=>b.value-a.value);
   const flown=new Set();
   for(const o of options){
    if(flown.has(o.from)||o.cells.some((j,k)=>k&&used[j]))continue;
    flown.add(o.from);frontier.push(o);lines.push(o);count+=size(o)-1;
    for(const j of o.cells)used[j]=1;
    if(model===1)break
   }
   choices+=options.length-frontier.length
  }
  return {lines,used,count,choices,depth:lines.at(-1).depth}
 }
 function supply(seed,t,l){
  const r=random(word(seed+Math.imul(t+5,992357)));
  return Array.from({length:W},()=>1+Math.floor(r()*(l===0?3:l===1?4:5)))
 }
 function fresh(seed=1,l=1){
  const b=Array(N).fill(0);
  for(let k=0;k<5;k++)b.splice(k*W,W,...supply(seed,k-5,l));
  return {seed,l,b,t:0,total:0,echo:0,big:0,depth:0,over:false}
 }
 function tide(s){
  const {seed,t,l}=s,base=supply(seed,t,l).map(i=>[i]);
  const r=random(word(17+seed+Math.imul(772759,t)));
  const order=[0,1,2,3,4,5];
  let extra=Math.min(6,Math.floor(t/4)+l);
  for(let i=0;i<extra;i++)base[order.splice(Math.floor(r()*order.length),1)[0]].push(1+Math.floor(r()*(3+l)));
  return base
 }
 function settle(s,play){
  const b=Array(N).fill(0),drops=[],next=tide(s);let over=false;
  for(let i=0;i<W;i++){
   let h=next[i].length;
   for(let j=i;j<N&&s.b[j];j+=W)if(!play.used[j]){
    if(h>=H)over=true;
    else b[idx(i,h)]=s.b[j];
    drops.push([j,idx(i,h++)])
   }
   next[i].forEach((v,k)=>b[idx(i,k)]=v)
  }
  return {...s,b,t:s.t+1,drops,total:s.total+play.count,echo:s.echo+play.count-play.lines[0].cells.length,
   big:Math.max(s.big,play.count),depth:Math.max(s.depth,play.depth),over:over||!pairs(b).length}
 }
 return {W,H,N,idx,x,y,modes,versions,random,word,heights,pairs,line,branches,trace,tide,supply,fresh,settle}
}
if(typeof module!=='undefined')module.exports=Bloom;
