// The portable state consists of the sky, the prior learner and at most two bearings.
function Tape(G){
 function pack(s){
  const a=[s.seed>>>24,s.seed>>>16&255,s.seed>>>8&255,s.seed&255,...s.initial.map(v=>v+63)];
  for(const v of s.moves)a.push(v>>8,v&255);
  return '#ix.'+btoa(String.fromCharCode(...a)).replaceAll('/','_').replaceAll('+','-').replace(/=/g,'')
 }
 function unpack(h){
  if(!/^#ix\.[A-Za-z0-9_-]{102,107}$/.test(h))return null;
  try{
   const a=Array.from(atob(h.slice(4).replaceAll('_','/').replaceAll('-','+')),c=>c.charCodeAt(0));
   if(![76,78,80].includes(a.length))return null;
   const seed=((a[0]<<24)+(a[1]<<16)+(a[2]<<8)+a[3])>>>0,initial=a.slice(4,76).map(x=>x-63);
   if(initial.some(x=>x< -63||x>63))return null;
   const s=G.garden(seed,2,initial);
   for(let i=76;i<a.length;i+=2)G.shoot(s,256*a[i]+a[i+1]);
   return pack(s)===h?s:null
  }catch{return null}
 }
 function replay(s,n=s.moves.length){
  const w=G.garden(s.seed,s.mode,s.initial);
  for(const v of s.moves.slice(0,n))G.shoot(w,v);
  return w
 }
 // Demonstrate a pair, without optimizing the score or solving the last shot.
 function guide(s){
  if(s.moves.length)return s.moves[0]>=1080?1028:1132;
  return [1040,1111,1192,956,1006,1164,976,1240,1080].find(v=>G.preview(s,v).n>=2)??1080
 }
 function suggest(s){
  const idle=!s.moves.length,unlit=s.cells.slice(0,6).filter(z=>!s.taken[z.id]);
  const vs=idle?[1040,1111,1192,956,1006,1164,976,1240,1080]:unlit.map(z=>G.steer(s,z));
  const best=vs.map(v=>G.preview(s,v)).sort((a,b)=>b.value-a.value)[0];
  return best?.v??1080
 }
 function lesson(s){
  // Restore the exact ordered reservations visible at one pilot's choice.
  let best=null;
  for(const h of s.history){
   const f=s.flights[h.flight],p=s.flights[h.from],o=f.path[0];
   if(f.n<2||s.flights.some(x=>x.id<f.id&&x.v===f.v))continue;
   const taken=[];for(const z of s.flights.slice(0,f.id))for(const y of z.hits)taken[y.id]=z.id+1;
   const world={...s,taken};
   const base=G.trace(world,o,h.parent<0?p.v:h.menu[h.parent],f.reach);
   const lift=f.value-base.value;
   if(lift<=0)continue;
   const score=lift+5*f.hearts+f.gen;
   if(!best||score>best.score)best={score,f,p,base,world,h}
  }
  return best
 }
 function branch(s,f,v){
  if(!Number.isInteger(v)||v<0||v>=G.S)throw Error('Invalid practice bearing');
  const w=G.garden(s.seed,s.mode,s.initial);
  let replaced=false;
  for(const angle of s.moves)G.shoot(w,angle,(q,o,h,reach,parent,pick)=>{
   if(q.flights.length===f.id&&o.id===f.path[0].id&&q.moves.length===f.batch){
    pick.intervention=v;replaced=true
   }
  });
  if(!replaced)throw Error('Missing pilot');
  return w
 }
 function digest(s){
  return JSON.stringify([s.seed,s.hearts,s.spent,s.time,s.moves,s.brain,s.events,s.flights.map(f=>[f.v,f.from,f.reach,f.stop,f.hits])])
 }
 function recover(s){
  if(s.moves.length!==2||s.hearts===6)return null;
  const base=replay(s,1),old=s.moves[1];
  const vs=[...new Set([suggest(base),...G.range(45,i=>old+(i%2?-1:1)*Math.ceil(i/2)*2),...G.range(30,i=>870+14*i)])];
  for(let v of vs){
   if(v===old||v<858||v>1302)continue;
   const z=replay(base);G.shoot(z,v);
   if(z.hearts===6&&unpack(pack(z))?.hearts===6)return z
  }
  return null
 }
 return {pack,unpack,replay,suggest,guide,lesson,branch,recover,digest}
}
if(typeof module!=='undefined')module.exports=Tape;
