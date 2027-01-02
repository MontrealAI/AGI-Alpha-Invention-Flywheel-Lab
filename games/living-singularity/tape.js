function Reels(G){
 const route='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/index.html';
 function fresh(seed,climate=seed,m=G.memory()){
  return {seed:seed>>>0,climate:climate>>>0,m:m.slice(),rows:[]}
 }
 function pack(x){
  const u=[1];const write=n=>u.push(n>>>24,(n>>>16)&255,(n>>>8)&255,n&255);
  write(x.seed);write(x.climate);u.push(...x.m);
  for(const [t,k,a,b] of x.rows)write((t<<21)|((k-1)<<20)|(k===1?(a<<10)|b:0));
  return '#lx.'+btoa(String.fromCharCode(...u)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 }
 function parse(h){
  if(!/^#lx\.[A-Za-z0-9_-]{18,2708}$/.test(h))return null;
  try{
   const u=Array.from(atob(h.slice(4).replaceAll('_','/').replaceAll('-','+')),c=>c.charCodeAt(0));
   if(u[0]!==1||(u.length-13)%4!==0)return null;
   const read=i=>((u[i]<<24)|(u[i+1]<<16)|(u[i+2]<<8)|u[i+3])>>>0;
   const x=fresh(read(1),read(5),u.slice(9,13));if(!G.valid(x.m))return null;
   let last=-1,held=false;
   for(let i=13;i<u.length;i+=4){
    const w=read(i),t=w>>>21,a=(w>>>10)&1023,b=w&1023,end=w&1048576;
    if(t<=last||t>=G.END||end&&(!held||a||b)||!end&&(a>720||b>1220)||last<0&&t!==0)return null;
    last=t;held=!end;x.rows.push(end?[t,2]:[t,1,a,b])
   }
   return pack(x)===h?x:null
  }catch{return null}
 }
 function make(x){return G.world(x.seed,x.climate,x.m)}
 function run(x,until=G.END,agent='learn'){
  const s=make(x);s.policy=agent;let j=0;
  while(!s.done&&s.tick<until){
   const a=x.rows[j];G.tick(s,a?.[0]===s.tick?x.rows[j++].slice(1):null)
  }
  return s
 }
 function record(x,t,input){
  if(!input)return null;
  const a=input[0]===2?[2]:[1,G.clamp(Math.round(input[1]),0,720),G.clamp(Math.round(input[2]),0,1023)];
  const prev=x.rows.at(-1);
  if(prev&&prev[1]===a[0]&&prev[2]===a[1]&&prev[3]===a[2])return null;
  x.rows.push([t,...a]);return a
 }
 // Change just the final lift. No intervening movement may be removed or reordered.
 function shift(x){
  const i=x.rows.findLastIndex?x.rows.findLastIndex(r=>r[1]===2):x.rows.map(r=>r[1]).lastIndexOf(2);
  if(i<1)return null;
  for(const dt of [-3,3]){
   const t=x.rows[i][0]+dt;
   if(t<=x.rows[i-1][0]||t>=(x.rows[i+1]?.[0]??G.END))continue;
   const alt=parse(pack(x));if(!alt)continue;alt.rows[i][0]=t;
   const changed=run(alt);if(changed.tick<=t)continue;
   return {dt,alt,n:G.outcome(changed)}
  }
  return null
 }
 function digest(s){return JSON.stringify([G.outcome(s),s.events,s.pilots.map(p=>[p.x,p.y,p.body,p.fuel,p.mem,p.from]),s.lab])}
 function archive(s){
  const m=s.prior.slice();
  for(let k=0;k<2;k++){
   const pilots=s.pilots.filter(b=>b.self[k+2]>0);
   if(!pilots.length)continue;
   const n=pilots.reduce((a,z)=>a+z.self[k+2],0),old=Math.min(4,m[k+2]);
   m[k]=Math.round((old*m[k]+pilots.reduce((a,z)=>a+z.self[k]*z.self[k+2],0))/(n+old));
   m[k+2]=Math.min(48,n+old)
  }
  return m
 }
 function guide(s){
  const b=s.pilots[0],order=p=>G.d(b,p),near=xs=>xs.slice().sort((a,c)=>order(a)-order(c))[0];
  const a=near(s.stars.filter(z=>!z.lit));if(!a)return null;
  const cover=a.cover??[null,null],i=cover.findIndex(Boolean);
  const food=near(s.food.filter(z=>z.owner<0));
  if(b.body.length<3&&food&&i<0)return food;
  return i>=0?a.ports[1-i]:near(a.ports)
 }
 return {shift,fresh,pack,parse,run,make,guide,archive,record,digest,route,link:(x,l)=>route+'?lang='+l+pack(x)}
}
if(typeof module!=='undefined')module.exports=Reels;
