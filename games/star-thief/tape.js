// A two-byte command every 1/20 second. No wall time, external state or scores in the recording.
function Film(G){
 const last=2400,stride=3;
 const encode=(x,y)=>(G.clamp(Math.round(x/3),14,226)<<8)|G.clamp(Math.round((y-170)/4),4,215);
 function aim(c){return c?G.loc((c>>8)*3,(c&255)*4+170):null}
 const valid=c=>c===0||encode(aim(c).x,aim(c).y)===c;
 function run(s,data,end=data.length*stride,callback){
  if(end>data.length*stride||end<0)throw Error('Invalid time');
  while(s.tick<end&&!s.done){
   const c=data[Math.floor(s.tick/stride)];
   G.tick(s,aim(c));if(callback)callback(s,c)
  }
  return s
 }
 function fresh(seed,brain=G.genes()){return {seed:seed>>>0,brain,steps:[]}}
 function replay(q,end=q.steps.length*stride,call){return run(G.garden(q.seed,1,q.brain),q.steps,end,call)}
 const view=(s,steps)=>({seed:s.seed,brain:s.initial,steps:steps.slice()});
 function binary(u){return Array.from(u,x=>String.fromCharCode(x)).join('')}
 // Bounded run-length encoding, with a compact match-only invitation for exceptionally long races.
 function pack(q,branch=0){
  let data=[q.seed>>>24,q.seed>>>16&255,q.seed>>>8&255,q.seed&255,...q.brain.flat().map(v=>v+32),branch>>8,branch&255];
  let a=q.steps;
  for(let i=0;i<a.length;){
   const c=a[i];let k=1;while(i+k<a.length&&c===a[i+k]&&k<255)k++;
   data.push(k,c>>8,c&255);i+=k
  }
  if(a.length>last||data.length>1580){data=data.slice(0,46);data[44]=data[45]=0}
  return '#t8.'+btoa(binary(data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 }
 function unpack(fragment){
  try{
   if(!/^#t8\.[\w-]{62,2110}$/.test(fragment))return null;
   const raw=atob(fragment.slice(4).replaceAll('-','+').replaceAll('_','/')),u=Array.from(raw,x=>x.charCodeAt(0));
   if(u.length<46||(u.length-46)%3)return null;
   let seed=((u[0]<<24)+(u[1]<<16)+(u[2]<<8)+u[3])>>>0;
   const brain=Array.from({length:8},(_,j)=>u.slice(4+5*j,9+5*j).map(x=>x-32));
   if(brain.some(g=>g.some((v,k)=>k===4?v<3||v>15:v< -32||v>32)))return null;
   let steps=[],fork=(u[44]<<8)+u[45];
   for(let k=46;k<u.length;k+=3){
    const n=u[k],c=u[k+1]*256+u[k+2];if(!valid(c)||!n||steps.length+n>last)return null;
    for(let j=0;j<n;j++)steps.push(c)
   }
   if(fork&&fork>=steps.length)return null;
   const q={seed,brain,steps,fork};
   return pack(q,fork)===fragment?q:null
  }catch{return null}
 }
 function turning(s){
  // Choose the largest late reversal, then leave time to intervene.
  const incidents=s.events.filter(e=>e.kind==='steal'&&e.p===Number(!s.win)&&e.t>s.tick*.22);
  const z=incidents.sort((a,b)=>b.count-a.count||b.t-a.t)[0];
  const at=z?z.t-100:s.tick-205;
  return Math.max(1,Math.floor(Math.max(at,s.tick-330)/stride))
 }
 function mix(a,b){return a.map((x,i)=>i%2?b[i].slice():x.slice())}
 return {encode,aim,view,pack,unpack,replay,run,fresh,turning,mix,stride}
}
if(typeof module!=='undefined')module.exports=Film;
