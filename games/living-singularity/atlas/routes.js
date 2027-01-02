// X · Star Atlas. Six suns per sky. The centre at (360,532) must remain clear.
// Each destination is [x,y,radius,bearing]. Bearings are degrees from east.
// Links point from the sun that was played to the sun receiving a single contact.
function Atlas(G,F){
 'use strict';
 const {cos,sin,round,min,max,PI}=Math;
 const maps=[
  {name:['Dawn','Aube'],color:'#ffcf66',tint:'#6944c4',edges:[[0,1,2,3,4,5,0]],
   hint:['Take the gold trail to the left. Cross both lights, then lift.','Suivez la piste dorée à gauche. Reliez les deux phares, puis relâchez.']},
  {name:['Crown','Couronne'],color:'#7effdf',tint:'#008b86',links:[1,2,3,4,5,0],edges:[[0,1,2,3,4,5,0]],
   hint:['Follow the pulse around the crown. It holds one light for you.','Suivez l’impulsion autour de la couronne. Elle retient un phare pour vous.'],
   points:[[360,735,70,90],[125,664,70,-12],[125,399,70,43],[360,245,78,165],[596,399,72,82],[596,664,72,33]]},
  {name:['Cascade','Cascade'],color:'#74ceff',tint:'#1471c5',motion:'wave',edges:[[0,1,2,3,4,5]],
   hint:['The rings glide across the stream. Aim ahead of the moving light.','Les anneaux glissent en travers du courant. Visez un peu en avant du phare.'],
   points:[[547,857,68,162],[194,774,76,33],[565,596,68,74],[149,451,74,-40],[497,318,82,4],[185,221,66,104]]},
  {name:['Mirrors','Miroirs'],color:'#ff9fb9',tint:'#ae2758',links:[3,4,5,0,1,2],edges:[[0,1,2,0],[3,4,5,3]],
   hint:['A twin holds one light across the sky. Send a pilot to the other.','Le soleil jumeau retient un phare de l’autre côté. Envoyez un pilote à l’autre phare.'],
   points:[[358,727,65,90],[116,858,68,23],[604,858,68,157],[362,337,65,90],[604,211,68,-23],[116,211,68,23]]},
  {name:['Orchard','Verger'],color:'#c2f979',tint:'#387d49',motion:'sway',edges:[[0,1,2],[0,1,3,5],[1,4,5]],
   hint:['Climb the fork. Keep a long chain for the wide rings or split at the branch.','À la bifurcation, gardez une longue chaîne pour les grands anneaux ou divisez-la.'],
   points:[[222,837,77,-22],[410,702,63,126],[150,536,86,44],[586,502,83,-39],[213,307,91,7],[467,219,66,58]]},
  {name:['Equinox','Équinoxe'],color:'#ff9a68',tint:'#bc472e',links:[1,2,-1,4,5,-1],edges:[[0,1,2,3,4,5]],
   hint:['Two relays run in opposite directions. Send a pilot to the other row.','Deux relais vont en sens inverse. Confiez une rangée à un pilote.'],
   points:[[582,825,79,154],[360,732,78,85],[139,825,79,-28],[132,240,81,54],[360,327,78,112],[588,240,81,-11]]},
  {name:['Hourglass','Sablier'],color:'#dcb1ff',tint:'#9b42d2',motion:'hour',links:[4,5,-1,-1,0,1],edges:[[0,1,2,3,4,5,2],[3,0]],
   hint:['Cross the narrow waist while the middle rings draw close. Watch for diagonal pulses.','Traversez le centre quand les anneaux se rapprochent. Suivez les impulsions en diagonale.'],
   points:[[178,835,94,-28],[540,835,94,42],[500,535,57,126],[220,535,57,54],[535,233,90,128],[185,233,90,33]]},
  {name:['Eclipse','Éclipse'],color:'#ffdb83',tint:'#99244f',motion:'orbit',edges:[[0,1,2,3,4,5,0]],
   hint:['The entire sky turns. Meet a ring where it will be. Resting pilots can still help.','Tout le ciel tourne. Interceptez un anneau sur sa trajectoire. Les pilotes au repos peuvent encore aider.'],
   points:[[0,0,72,45],[0,0,70,21],[0,0,75,117],[0,0,72,32],[0,0,70,61],[0,0,75,-18]]}
 ];
 const levels=[
  {name:['Easy','Facile'],sec:30,spin:.52,grip:4.2,about:['Slower lights, longer hold','Phares lents, contact prolongé']},
  {name:['Arcade','Arcade'],sec:21,spin:1,grip:2.7,about:['Original timing','Rythme d’origine']},
  {name:['Expert','Expert'],sec:12,spin:1.7,grip:1.65,about:['Faster lights. Pilots must light 2 on their own.','Phares rapides. Vos pilotes doivent en éveiller 2 sans vous.']}
 ];
 const good=(n,limit)=>Number.isInteger(n)&&n>=0&&n<limit;
 const shape=(map,level)=>good(map,maps.length)&&good(level,levels.length);
 const code=x=>x.map+'-'+x.level;
 function fresh(map=0,level=1,seed=5385468,climate=5385468,m=G.memory()){
  if(!shape(map,level)||!G.valid(m))throw Error('Unknown sky');
  return {...F.fresh(seed,climate,m),map,level}
 }
 function position(id,i,t){
  const a=maps[id],[x,y]=a.points[i];
  if(a.motion==='orbit'){
   const u=PI*.75+i*G.T/6+t*.011;
   return G.pt(360+245*cos(u),532+310*sin(u))
  }
  if(a.motion==='wave')return G.pt(x+42*sin(t*.046+i*1.57),y+14*cos(t*.046+i*1.57));
  if(a.motion==='sway')return G.pt(x+23*sin(t*.033+i),y);
  if(a.motion==='hour')return G.pt(x+(i===2?1:i===3?-1:0)*(29-29*cos(t*.044)),y);
  return G.pt(x,y)
 }
 function make(x){
  const {map,level}=x,p=maps[map],z=levels[level];
  const s=G.world(x.seed,x.climate,x.m,0,'learn',z.sec*24);
  Object.assign(s,{map,level,grip:z.grip,pulses:[]});
  const r=G.rng(x.seed^Math.imul(map,0x341273));
  for(const a of s.stars){
   if(map){
    const entry=p.points[a.id];
    Object.assign(a,position(map,a.id,0),{r:entry[2],angle:entry[3]*PI/180});
    if(a.id===0&&G.d(G.start,G.port(a,1,0))<G.d(G.start,G.port(a,0,0)))a.angle+=PI;
    if(a.id!==0)a.angle+=(r()-.5)*.8;
   }
   if(level!==1)a.spin=(a.k?-1:1)*min(48,max(1,round(Math.abs(a.spin)*1000*z.spin)))/1000;
   a.ports=[G.port(a,0,0),G.port(a,1,0)]
  }
  if(!map)return s;
  s.food=[];
  const add=p=>s.food.push({...G.copy(p),owner:-1,source:-1,id:s.food.length});
  // The first invitation always connects the ship to a real contact.
  const dest=s.stars[0].ports[0],n=Math.max(4,round(G.d(G.start,dest)/44));
  for(let i=1;i<=n;i++)add(G.mix(G.start,dest,i/n));
  const possible=v=>v.x>=46&&v.x<=674&&v.y>=155&&v.y<=921&&G.d(v,G.start)>42&&G.d(v,G.core)>84&&s.stars.every(a=>G.d(v,a)>58)&&s.food.every(f=>G.d(f,v)>46);
  for(const lane of p.edges)for(let j=1;j<lane.length;j++){
   const u=s.stars[lane[j-1]],v=s.stars[lane[j]],steps=round(G.d(u,v)/78);
   for(let k=1;k<steps;k++){
    const dot=G.mix(u,v,k/steps);if(possible(dot)&&s.food.length<16)add(dot)
   }
  }
  for(let j=0;j<480&&s.food.length<(level===0?28:level===1?23:19);j++){
   const v=G.pt(46+628*r(),155+759*r());if(possible(v))add(v)
  }
  return s
 }
 function move(s){
  if(!maps[s.map].motion)return;
  for(const a of s.stars)Object.assign(a,position(s.map,a.id,(s.tick+1)*levels[s.level].spin))
 }
 function tick(s,input){
  if(s.done)return;
  move(s);
  const first=s.events.length;
  G.tick(s,input);
  const links=maps[s.map].links;
  if(!links)return;
  for(const e of s.events.slice(first))if(e.kind==='sun'&&links[e.star]>=0){
   const a=s.stars[e.star],b=s.stars[links[e.star]];
   if(b.lit||(!e.who[0]&&G.pilotsOnly(s)))continue;
   const near=G.d(a,b.ports[0])<=G.d(a,b.ports[1])?0:1;
   const arrive=s.tick+round(G.d(a,b)/19);
   const pulse={from:a.id,to:b.id,owner:e.who[0],j:near,at:s.tick,arrive,until:arrive+round(52/levels[s.level].spin)};
   s.pulses.push(pulse);
   s.events.push({kind:'pulse',t:s.tick,...pulse})
  }
 }
 function pack(x){
  // Preserve X's proven codec, splitting long Easy rounds at tick 504.
  const a=F.fresh(x.seed,x.climate,x.m);a.rows=x.rows.filter(r=>r[0]<G.END);
  const rest=x.rows.slice(a.rows.length);
  let ext='';
  if(rest.length){
   const u=[];for(const [t,k,x,y] of rest){
    const v=(t-G.END)*1048576+(k===2?0:x*1024+y+1);
    u.push(v>>>24,(v>>>16)&255,(v>>>8)&255,v&255)
   }
   ext='.'+btoa(String.fromCharCode(...u)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  }
  return '#ax1.'+x.map+x.level+'.'+F.pack(a).slice(4)+ext
 }
 function parse(h){
  if(typeof h!=='string'||h.length>3900)return null;
  if(h.startsWith('#lx.')){const x=F.parse(h);return x?{...x,map:0,level:1}:null}
  const m=/^#ax1\.([0-7])([0-2])\.([A-Za-z0-9_-]+)(?:\.([A-Za-z0-9_-]+))?$/.exec(h);
  if(!m)return null;
  const x=F.parse('#lx.'+m[3]);if(!x)return null;
  x.map=Number(m[1]);x.level=Number(m[2]);
  const end=levels[x.level].sec*G.HZ;
  if(x.rows.at(-1)?.[0]>=end)return null;
  try{
   if(m[4]){
    if(!x.rows.length||x.level!==0)return null;
    const u=atob(m[4].replaceAll('_','/').replaceAll('-','+'));
    if(u.length%4||u.length>864)return null;
    for(let i=0;i<u.length;i+=4){
     const v=(u.charCodeAt(i)*256**3+u.charCodeAt(i+1)*65536+u.charCodeAt(i+2)*256+u.charCodeAt(i+3));
     const t=G.END+Math.floor(v/1048576),p=v%1048576;
     if(t>=end||t<=x.rows.at(-1)[0]||!p&&x.rows.at(-1)[1]===2)return null;
     if(!p)x.rows.push([t,2]);
     else{
      const a=Math.floor((p-1)/1024),b=(p-1)%1024;if(a>720)return null;
      x.rows.push([t,1,a,b])
     }
    }
   }
   return pack(x)===h?x:null
  }catch{return null}
 }
 function run(x,until=Infinity){
  const s=make(x);let j=0;
  while(!s.done&&s.tick<until)tick(s,x.rows[j]?.[0]===s.tick?x.rows[j++].slice(1):null);
  return s
 }
 function shift(x){
  const i=x.rows.map(r=>r[1]).lastIndexOf(2);if(i<1)return null;
  for(const dt of [-3,3]){
   const t=x.rows[i][0]+dt;if(t<=x.rows[i-1][0]||t>=(x.rows[i+1]?.[0]??levels[x.level].sec*G.HZ))continue;
   const alt=parse(pack(x));if(!alt)return null;alt.rows[i][0]=t;
   const s=run(alt);if(s.tick>t)return {alt,dt,n:G.outcome(s)}
  }
  return null
 }
 const route=F.route.replace('index.html','atlas.html');
 return {maps,levels,code,shape,fresh,position,make,tick,run,pack,parse,shift,record:F.record,archive:F.archive,guide:F.guide,route,link:(x,l)=>route+'?lang='+l+pack(x)}
}
if(typeof module!=='undefined')module.exports=Atlas;
