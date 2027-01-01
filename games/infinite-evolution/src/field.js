// Intelligence Field Ω. Local evolution runs only in simulated flight time.
// Resources, history and directed work are data. Rendering cannot settle or invest.
const fieldColors=['#d5a3ff','#ffd76c','#68f7f6'];
const fieldName=k=>[t('Ideas','Idées'),t('Power','Énergie'),t('Links','Réseau')][k];
const harvest=3;
let garden=null,casting=false,inside=false,waves=[],safeFlare=0,celebrate=0;
const fieldSlots=()=>model.round<3?0:model.round>=11||(model.round>=7&&e.levels.compute>=2)?2:1;
const fieldReach=()=>max(arcade?34:43,min(1.3*unit*.20,u*((arcade?87:108)+34*e.levels.mind/(e.levels.mind+2)+min(12,model.round*.85))));
const progressKey=i=>'idea'+i;
const plotIndex=a=>Number(a.id.slice(4));
function newGarden(previous){
  const n=model.round-1;
  // A plot keeps its own civilization. Seasonal pollination changes its speciality.
  const season=Math.floor(n/3);
  const offset=(e.seed%3+season)%3, rare=(e.seed+season*37)%5;
  const type=[0,1,2,0,1];
  const beds=Array.from({length:5},(_,i)=>{
    const old=previous?.beds[i],life=old?.life||0;
    return {kind:(type[(i+rare)%5]+offset)%3,life,
      juice:old?.picked?0:Math.min(.56,old?.juice||0),picked:false,
      rate:.021+((e.seed%23+17*i+11*n)%19)*.0023}
  });
  return {beds,gear:[0,0,0],echoes:[],spent:0,helper:null,age:0};
}
function validGarden(g,ids){
  const pct=v=>Number.isFinite(v)&&v>=0&&v<=1;
  return g&&Number.isFinite(g.age)&&g.age>=0&&Array.isArray(g.beds)&&g.beds.length===5&&
    g.beds.every((b,i)=>b&&Number.isInteger(b.kind)&&b.kind>=0&&b.kind<=2&&
     Number.isSafeInteger(b.life)&&b.life>=0&&pct(b.juice)&&pct(b.rate)&&b.picked===ids.includes(progressKey(i)))&&
    Array.isArray(g.gear)&&g.gear.length===3&&g.gear.every(pct)&&
    Number.isInteger(g.spent)&&g.spent>=0&&g.spent<=fieldSlots()&&Array.isArray(g.echoes)&&
    g.echoes.length<=g.spent&&g.echoes.every(i=>Number.isInteger(i)&&i>=0&&i<5)&&
    (!g.helper||pct(g.helper.x)&&pct(g.helper.y)&&Number.isInteger(g.helper.i)&&g.helper.i>=0&&g.helper.i<5)
}
function recipe(){
  const a=[0,0,0];for(const id of done)a[garden.beds[Number(id.slice(4))].kind]++;
  return a
}
function fieldSites(){return done.map(id=>leaves[Number(id.slice(4))]).filter(Boolean)}
function sheltered(x,y){
  if(done.length!==3||phase===0)return false;
  const [a,b,c]=fieldSites();
  if(!c)return false;
  const side=(p,q)=>(x-p.x)*(q.y-p.y)-(y-p.y)*(q.x-p.x);
  const A=side(a,b),B=side(b,c),C=side(c,a);
  if(abs(A+B+C)<1)return false;
  return min(A,B,C)>=0||max(A,B,C)<=0
}
function switchCast(){
  if(page||phase!==0||garden.spent>=fieldSlots())return;
  casting=!casting;unlock();hud();
  if(casting)pop(t('Choose a seed for your field','Choisis une graine pour ton champ'),1)
}
function dispatchField(a){
  if(!a||!relevant(a)||a.kind!=='idea'||phase||garden.spent>=fieldSlots())return false;
  const i=plotIndex(a);if(garden.echoes.includes(i))return false;
  casting=false;active=true;garden.spent++;garden.echoes.push(i);ping('spark');
  waves.push({from:-1,to:i,t:0,span:.32});burst(a.x,a.y,a.col,16);hud();save();return true
}
function directed(a){
  if(arcade&&a?.kind==='heart'){Living.orbit();return}
  if(casting&&!phase){
    if(a.kind==='idea'&&dispatchField(a))return;
    casting=false;hud()
  }
  go(a)
}
function seedBloom(a){
  const i=plotIndex(a),b=garden.beds[i];b.picked=true;b.life++;b.juice=1;
  garden.echoes=garden.echoes.filter(j=>j!==i);
  if(garden.helper?.i===i)garden.helper.finished=true;
  if(done.length===3){
    garden.echoes=[];casting=false;safeFlare=.85;
    for(const id of done)waves.push({from:Number(id.slice(4)),to:-2,t:0,span:.60});
    garden.gear[0]=max(garden.gear[0],.38);
    burst(a.x,a.y,'#a4fff5',32);
    return
  }
  const free=leaves.filter(x=>relevant(x)&&x!==a)
    .sort((x,y)=>hypot(x.x-a.x,x.y-a.y)-hypot(y.x-a.x,y.y-a.y));
  for(const target of free.slice(0,1+Number(e.levels.relay>0))){
    const j=plotIndex(target),q=garden.beds[j];
    const v=.125+.095*min(1,(b.life-1)/3)+.18*e.levels.relay/(e.levels.relay+2);
    q.juice=max(q.juice,min(.94,q.juice+v));
    waves.push({from:i,to:j,t:0,span:.36})
  }
}
function helperStep(dt){
  if(!delegate||model.round<6||phase){helper=null;return}
  if(!garden.helper){
    const free=leaves.filter(a=>relevant(a)&&!garden.echoes.includes(plotIndex(a)));
    const chosen=free.find(a=>garden.beds[plotIndex(a)].kind===model.fieldHint)||free.at(-1);
    if(!chosen)return;
    garden.helper={x:px/w,y:py/h,i:plotIndex(chosen),finished:false}
  }
  const s=garden.helper,b=leaves[s.i];
  if(s.finished||!b||!relevant(b)){helper=null;return}
  const x=b.x-s.x*w,y=b.y-s.y*h,D=hypot(x,y);
  const L=e.levels,v=unit*dt*(.33+.33*L.relay/(2+L.relay));
  if(D>0){s.x+=x/D*min(D,v)/w;s.y+=y/D*min(D,v)/h}
  helper={x:s.x*w,y:s.y*h,target:b}
}
function fieldStep(dt){
  garden.age+=dt;safeFlare=max(0,safeFlare-dt);
  inside=sheltered(px,py);
  for(const fx of waves)fx.t+=dt;
  waves=waves.filter(f=>f.t<f.span);
  helperStep(dt);
  const radius=fieldReach(), L=e.levels;
  const science=.65*L.tools/(L.tools+2)+.32*L.mind/(L.mind+2);
  // All unpicked plots continue to grow, including plots outside the active route.
  // Natural charge never awards a discovery. Completing it needs directed work.
  const covered=phase?[]:leaves.filter(a=>relevant(a)&&dist(a)<radius);
  const strength=(2.95+science+.44*L.compute/(L.compute+2))/
    Math.sqrt(max(1,covered.length))*(rush>0?2.45:1);
  for(const [i,a] of leaves.entries()){
    const b=garden.beds[i];if(b.picked)continue;
    if(b.juice<.59)b.juice=Math.min(.59,b.juice+dt*b.rate*(1+min(.7,b.life*.09)));
    if(phase)continue;
    const d=dist(a);
    const primary=d<radius?strength*(1.36-.68*d/radius):0;
    const twin=garden.echoes.includes(i)?.84+.68*L.compute/(L.compute+3):0;
    const small=helper?.target===a&&hypot(helper.x-a.x,helper.y-a.y)<radius*.57?1.86:0;
    const feed=(primary+twin+small)*(1+min(.30,b.life*.045));
    if(feed>0){
      b.juice=min(1,b.juice+feed*dt);
      if(b.juice>=1)collect(a,small>0&&!primary)
    }
  }
  for(const [i,a] of towers.entries()){
    const d=dist(a),direct=relevant(a);
    let q=garden.gear[i];
    if(q<.45)q=min(.45,q+dt*.039*(1+i*.36));
    if(d<radius){
      const v=(rush>0?15:arcade?7.6:4.4)+science+L.compute/(L.compute+2);
      q=max(q,min(direct?1:.76,q+dt*v*(1.25-.45*d/radius)))
    }
    garden.gear[i]=q;
    if(direct&&q===1&&d<radius*.82){
      collect(a);
      if(i===1&&phase===2)garden.gear[i]=0
    }
  }
  if(phase===4&&relevant(archive)&&dist(archive)<max(23,52*u))collect(archive)
}
