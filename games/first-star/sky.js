const Sky=(()=>{
'use strict';
const O=typeof module==='object'?require('./orbit'):Orbit,S=typeof module==='object'?require('./school'):School;
const {T,angle,list,pt,d,rng,clip}=O,{sin,cos,min,max,round,abs}=Math;
function start(seed=51237){return {version:1,seed,world:1,age:0,used:[],family:[],log:[],bank:120,cash:0,spent:0,history:[],research:0,shield:0}}
function map(s,t=0){
 const a=s.age,z=s.world,roll=rng((s.seed+421*z+3127*a)>>>0);
 const pred=s.history.slice(-3),prev=pred.at(-1),repeat=pred.length>=2&&abs(O.diff(prev-pred.at(-2)))<.65;
 const rot=z===1?0:roll()*T;
 let nodes=[];
 function node(i,x,y,r,type,duo=false,auto=false){
  const theta=roll()*T,phase=roll()*T,shift=rot?rot*.64:0;
  let c={x,y,r,i,type,id:z+'.'+a+'.'+i,duo,auto,final:a===5,fruit:[],red:[],need:0};
  if(a===3||z>1&&a===4){c.x+=24*sin(t*.88+phase);c.y+=19*cos(t*1.1+phase)}
  // Once a partner has supplied a city route the rival can pre-empt the same spin.
  if((a===4||z>1&&a===3)&&s.used.length)c.spin=-s.family.at(-1).hand;
  if(a>=1){
   const side=a>=3&&repeat?prev:theta;
   if(a>=3||z>1&&!auto)c.red.push(pt(c,side,r*(repeat?.84:1.19)));
   const direct=a===1?theta:side+Math.PI;
   c.fruit.push(pt(c,direct,r*(auto?1.19:.66)));
   if(a>=3||auto)c.fruit.push(pt(c,direct+1.35,r*(auto?.63:a===5?.68:.77)));
   if(a>=4)c.fruit.push(pt(c,direct-1.45,r*(type==='guard'?.92:.71)));
   if(a>=3&&type==='grow')c.fruit.push(pt(c,direct+.52,r*1.16));
   // A telescope reveals a physical, optional contract. It pays only if captured.
   if(a>=3&&s.research>=2&&i!==(z+1)%3){
    c.prism=pt(c,direct-1.06,r*(i===1?1.14:.91));
    c.fruit.push(c.prism)
   }
   c.need=auto?2:a<3?0:a===3?1:2;
   c.predicted=repeat&&a>=3;c.safe=direct;
  }
  if(!s.used.includes(c.id))nodes.push(c)
 }
 if(a===0)node(0,400,386,174,'seed');
 if(a===1){node(0,240,262,100,'scout',false,true);node(1,515,477,143,'weave',true)}
 if(a===2)node(0,410,376,166,'weave',true);
 if(a===3||a===4){
  for(let i=0;i<3;i++){
   const q=pt({x:400,y:392},-Math.PI/2+i*T/3+rot,205);
   node(i,q.x,q.y,102,['scout','grow','guard'][i],i===1||a===4&&i===2)
  }
  if(s.used.length===1&&!s.log.at(-1).joint)nodes=nodes.map(c=>({...c,duo:true}));
 }
 if(a===5)node(0,400,383,193,'sun',true);
 return nodes
}
function result(s,c,p,tempo=1,choice='auto'){
 const auto=c.auto,seed=s.seed+7919*s.log.length+331*c.i+s.world;
 const touch=auto?{}:O.sense(p,c,s.family.length?'relay':'magnet');
 if(touch.error)return touch;
 const joint=!auto&&!touch.full;
 if(c.spin&&Math.sign(touch.turn)!==c.spin)return {error:'spin'};
 if(touch.full&&c.duo)return {error:'half'};
 if((auto||joint)&&!s.family.length)return {error:'short'};
 const latest=s.family.at(-1)||S.base(),first=s.family[0]||latest;
 const specialist=s.family.slice().reverse().find(n=>n.role===c.type);
 const parent=c.final?latest:((specialist&&specialist.generation>=latest.generation-1)?specialist:latest);
 const mate=c.final?first:s.family.slice().reverse().find(n=>n.role!==parent.role)||parent;
 const budget=5+min(8,s.research);
 const test=joint||auto?S.plan(c,p,parent,mate,seed,budget):{...S.check(c,p),path:p,route:[]};
 if(test.error==='red'&&s.shield>0){
  const alt=S.check({...c,red:[]},test.path);
  if(!alt.error)Object.assign(test,alt,{saved:true})
 }
 if(test.error)return test;
 const child=S.teach(c,test.path,test,parent,mate,s.family.length+1,tempo,c.type);
 if(child&&!auto)child.hand=Math.sign(touch.turn);
 if(!child)return {error:'short'};
 // Each order has one buyer. Money moves between three accounts, never between editions.
 const prism=!!c.prism&&O.inside(test.path,c.prism);
 const clean=test.cost<7.2?1:0,price=min(s.bank,4+test.hit+4*prism+3*!!test.saved+clean+Number(joint)+Number(!joint&&!auto&&c.i===0));
 const policy=choice==='auto'?(test.saved||s.shield<1&&s.age>=2?'guard':joint||auto?'learn':'keep'):choice;
 const spend=min(s.cash+price,policy==='guard'&&s.shield<2?3:policy==='learn'&&s.research<8?2:0);
 return {...test,child,joint,auto,c,prism,price,spend,policy,course:auto?null:angle(c,p[Math.floor(p.length/2)]),clean,
  root:c.final?first.id:0}
}
function commit(s,h){
 if(!h.child||!h.c||!Number.isSafeInteger(h.price)||h.price<0||h.price>s.bank||!Number.isSafeInteger(h.spend)||h.spend<0||h.spend>s.cash+h.price||h.error||s.used.includes(h.c.id)||h.child.id!==s.family.length+1||!map(s).some(c=>c.id===h.c.id))return false;
 const {child,joint,auto,c,prism,price,spend,policy,course,clean,root}=h;
 s.bank-=price;s.cash+=price-spend;s.spent+=spend;
 if(h.saved)s.shield--;
 if(spend&&policy==='guard')s.shield++;
 if(spend&&policy==='learn')s.research++;
 if(course!=null){s.history.push(course);s.history=s.history.slice(-3)}
 s.family.push(child);s.used.push(c.id);
 s.log.push({id:c.id,child:child.id,joint,auto,prism,price,spend,policy,clean,root,saved:!!h.saved,course});
 if(s.age===1){
  if(s.used.length===2){s.age=3;s.used=[]}
  else if(auto){s.age=2;s.used=[]}
 }else if(s.age<3||s.age===5||s.used.length===2){s.used=[];s.age++}
 return true
}
function next(s){
 if(s.age!==6)return false;
 s.world++;s.bank+=120;s.age=1;s.history=[];s.shield=0;s.research=0;return true
}
function valid(s){
 try{
 if(!s||s.version!==1||!Number.isInteger(s.seed)||s.seed!==s.seed>>>0||!Array.isArray(s.log)||!Array.isArray(s.family)||s.log.length!==s.family.length)return false;
 const v=start(s.seed);
 for(let i=0;i<s.log.length;i++){
  const l=s.log[i],n=s.family[i];
  if(v.age===6)next(v);
  const c=map(v).find(j=>j.id===l.id);
  const ok=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
  if(!c||l.child!==i+1||n.id!==i+1||n.source!==l.id||n.role!==c.type||!ok(n.parent,i?1:0,i)||!ok(n.mate,0,i)||
    n.generation!==1+max(v.family[n.parent-1]?.generation||0,v.family[n.mate-1]?.generation||0)||
    n.ring.length!==16||!n.ring.every(x=>Number.isFinite(x)&&x>=.31&&x<=1.41)||!Number.isFinite(n.margin)||n.margin<.004||n.margin>.33||n.weights.length!==6||!n.weights.every(x=>ok(x,1,28))||
    ![n.value,n.initial,n.tempo].every(Number.isFinite)||c.spin&&n.hand!==c.spin||![1,-1].includes(n.hand)||!ok(n.method,-1,5)||!ok(n.hit,c.need,c.fruit.length)||
    !ok(n.failed,0,n.probes)||n.probes!==(l.joint||l.auto?5+v.research:0)||!ok(l.clean,0,1)||typeof l.joint!=='boolean'||l.auto!==c.auto||c.duo&&!l.joint||
    (l.auto?l.course!==null||l.joint:!Number.isFinite(l.course)||abs(l.course)>Math.PI)||l.root!==(c.final?1:0)||l.saved&&!v.shield||
    !['guard','keep','learn'].includes(l.policy)||typeof l.prism!=='boolean'||l.prism&&(!c.prism||n.hit<1)||l.price!==min(v.bank,4+n.hit+4*l.prism+3*l.saved+l.clean+Number(l.joint)+Number(!l.joint&&!l.auto&&c.i===0))||
    l.spend!==min(v.cash+l.price,l.policy==='guard'&&v.shield<2?3:l.policy==='learn'&&v.research<8?2:0))return false;
  if(!commit(v,{...l,c,child:n}))return false
 }
 if(v.age===6&&s.world>v.world)next(v);
 return JSON.stringify(v)===JSON.stringify(s)
 }catch{return false}
}
return {start,map,result,commit,next,valid}
})();
if(typeof module==='object')module.exports=Sky;
