// All actors, leaves, architectures and effects below are drawn procedurally.
function Studio(ctx){
 const b=ctx,{sin,cos,PI,abs,min,max}=Math,{T,pt,list,rng}=Orbit;
 const gold='#ffcf59',cream='#fff5b8',mint='#66ffea',rose='#ff6194',violet='#c898ff';
 const obj=(x,y,s,rot,fn)=>{b.save();b.translate(x,y);b.rotate(rot);b.scale(s,s);fn();b.restore()};
 function line(path,color,w=2,closed=false){
  if(!path.length)return;b.beginPath();b.moveTo(path[0].x,path[0].y);
  for(let i=1;i<path.length;i++)b.lineTo(path[i].x,path[i].y);
  if(closed)b.closePath();b.strokeStyle=color;b.lineWidth=w;b.stroke()
 }
 function shape(c,...v){b.beginPath();b.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)b.lineTo(v[i],v[i+1]);b.closePath();b.fillStyle=c;b.fill()}
 function oval(x,y,rx,ry,c,edge,w=1){b.beginPath();b.ellipse(x,y,rx,ry,0,0,T);if(c){b.fillStyle=c;b.fill()}if(edge){b.lineWidth=w;b.strokeStyle=edge;b.stroke()}}
 function blend(x,y,X,Y,...colors){const g=b.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
 const halos=new Map();
 function glow(x,y,r,c){
  if(!halos.has(c)){const a=document.createElement('canvas');a.width=a.height=160;const g=a.getContext('2d'),f=g.createRadialGradient(80,80,0,80,80,80);f.addColorStop(0,c+'bf');f.addColorStop(.26,c+'56');f.addColorStop(1,c+'00');g.fillStyle=f;g.fillRect(0,0,160,160);halos.set(c,a)}
  b.drawImage(halos.get(c),x-r,y-r,r*2,r*2)
 }
 function star(x,y,r,c,a=0){obj(x,y,r,a,()=>{b.fillStyle=c;b.beginPath();b.moveTo(0,-1.28);for(let k=0;k<4;k++){b.quadraticCurveTo(.10,-.12,1,0);b.rotate(PI/2)}b.fill()})}
 function fan(x,y,s,a,c=gold){
  obj(x,y,s,a,()=>{
   b.beginPath();b.moveTo(0,0);b.quadraticCurveTo(0,-9,-11,-14);b.bezierCurveTo(-18,-18,-12,-24,-9,-22);b.quadraticCurveTo(-6,-28,-2,-24);b.lineTo(0,-19);b.bezierCurveTo(1,-28,8,-27,9,-23);b.bezierCurveTo(17,-24,17,-16,12,-14);b.quadraticCurveTo(2,-9,0,0);
   b.fillStyle=blend(0,-26,0,0,cream,c,c===gold?'#bc5724':'#315b93');b.fill();b.strokeStyle=cream;b.lineWidth=.65;b.stroke();
   for(let j=-2;j<=2;j++){b.beginPath();b.moveTo(0,-4);b.quadraticCurveTo(j,-13,j*5,j===0?-17:-21+abs(j));b.strokeStyle='#fffbd789';b.lineWidth=.56;b.stroke()}
  })
 }
 function robot(p,r,t,child=0,mood=0,tilt=0,look=0){
  const c=child?child===2?violet:mint:gold;
  glow(p.x,p.y,r*2.35,child?'#3bb3cf':'#bf6b36');
  obj(p.x,p.y,r/40,tilt,()=>{
   const porcelain=blend(-20,-29,16,37,'#fffdf1','#fff6ee','#c1bde9','#7362a6','#ffe2af');
   const edge=blend(0,-28,0,31,'#fff9da',gold,'#8a391d','#ffeebe');
   const happy=mood>0,blink=mood<0||t%4.5>4.36;
   oval(0,32,16,8,edge);oval(0,33,11,5,mint);
   for(let k of [-1,1]){oval(37*k,0,9,14,edge);oval(39*k,0,5,9,c)}
   oval(0,0,40,36,porcelain,'#fff4d4',1.5);
   oval(0,-34,8,3,edge);
   if(!child)fan(0,-34,1.02,-.74+.08*sin(t*4),c);
   fan(0,-34,child?1.36:1.02,(child?.25:.76)+.11*sin(t*3),c);
   oval(look*3,-2,32,24,edge);
   oval(look*3,-2,29,21,blend(0,-23,0,19,'#604468','#120f2b','#100b25','#392241'));
   oval(look*3-10,-16,10,2.2,'#ffffff45');
   for(let k of [-1,1]){
    const u=11*k+look*6;
    oval(19*k+look*4,7,4.1,2.6,'#ff8262');
    glow(u,-3,10,'#2ca9bf');
    if(blink||happy){
     b.beginPath();b.moveTo(u-4,-1);b.quadraticCurveTo(u,happy?-11:2,u+4,-1);b.lineWidth=3.7;b.strokeStyle=mint;b.stroke()
    }else{oval(u,-3,3.65,8,mint);oval(u-1,-7,1.6,2,'white')}
    const y=(happy?-13:16)+3*sin(4*t+k);
    obj(36*k,y,.98,k*.42,()=>{oval(0,0,9,12,porcelain,cream,1.25);oval(-4*k,-3,4,5,'#fff6e5')})
   }
   if(happy){b.beginPath();b.arc(look*5,4,4,0,PI);b.fillStyle='#ffac9a';b.fill()}
  })
 }
 function trail(path,c,thin=false){
  if(path.length<2)return;
  if(!thin){line(path,c+'18',28);line(path,c+'42',14)}
  line(path,c+'bd',thin?3:7);line(path,'#fffce5',thin?1.25:2.8);
  if(!thin)for(let i=0;i<path.length;i+=4){const p=path[i];oval(p.x+cos(i)*5,p.y+sin(i)*6,1.8,1.8,c)}
 }
 function pearl(q,r,c,red=false){
  const {x,y}=q;glow(x,y,r*3.2,c);
  if(red){shape(rose,x-r,y,x-r*.73,y-.76*r,x,y-r,x+r*.73,y-.76*r,x+r,y,x+r*.73,y+.76*r,x,y+r,x-r*.73,y+.76*r);
   oval(x,y,r*.64,r*.64,'#471636');line([{x:x-r*.32,y:y-r*.32},{x:x+r*.32,y:y+r*.32}],cream,2.6);line([{x:x+r*.32,y:y-r*.32},{x:x-r*.32,y:y+r*.32}],cream,2.6)
  }else{shape(c,x,y-r*1.25,x+r*.85,y,x,y+r*1.25,x-r*.85,y);shape('#fffee4',x,y-r,x+r*.42,y,x,y+r*.4,x-r*.52,y)}
 }
 function jewel(c,t,active,focus){
  const {x,y,r}=c,seed=c.type==='seed',sun=c.final,ink=c.auto?mint:c.duo?'#dfadff':gold;
  const pulse=sin(2.7*t+c.i),z=(seed?1.35:sun?1.6:.84)+.035*pulse;
  const spin=c.spin||1,start=c.safe!=null&&c.red.length?c.safe-spin*PI/2:PI*.83;
  if(!active){
   let count=seed?40:32;
   for(let j=0;j<count;j++){
    const q=pt(c,start+spin*j*T/count,r),color=c.duo&&j>count/2?mint:gold;
    const h=j%(count/4)===0;
    if(h)star(q.x,q.y,6,color);else oval(q.x,q.y,2,2,color+'aa')
   }
   if(c.spin){
    for(let i=0;i<3;i++){const a=start+spin*(.32+i*.25),q=pt(c,a,r);obj(q.x,q.y,1,a+spin*PI/2,()=>shape(cream,9,0,-5,-6,-2,0,-5,6))}
   }
   if(focus||seed||c.duo){
    const k=seed?(t*.37)%1:((t*.54)%1)*.5;
    const end=start+spin*k*T;
    for(let j=0;j<16;j++){
     const a=end-spin*j*.049,q=pt(c,a,r);
     b.globalAlpha*=.97;
     if(j===0){glow(q.x,q.y,29,gold);star(q.x,q.y,10,cream,a)}
     else{oval(q.x,q.y,4-j*.2,4-j*.2,gold)}
    }b.globalAlpha=1;
    const q=pt(c,end,r);obj(q.x,q.y,1,end+spin*PI/2,()=>{shape(cream,15,0,0,-6,3,0,0,6)})
   }
  }
  glow(x,y,r*1.03,seed?'#a34991':sun?'#fa7041':'#8040b4');glow(x,y,57*z,ink);
  obj(x,y,z,0,()=>{
   if(seed||c.type==='grow'){
    for(let k=-1;k<=1;k++){fan(k*2,17,.99,k*1.02+sin(t*3+k)*.08,gold)}
    oval(0,22,22,5,'#4b1c50',gold,1.8);oval(0,21,15,3,cream);
    shape('#ffad45',-12,26,12,26,0,39);
    glow(0,-6,30,gold);star(0,-8,12,'#fffadb')
   }else if(sun){solar(0,0,27,t)}
   else{
    for(let j=0;j<3;j++)obj(0,0,1,t*.4+j*PI/3,()=>oval(0,0,36,14,null,ink+'bf',1.7));
    oval(0,0,17,17,blend(0,-16,0,16,cream,ink,'#623798'),cream,1.7);star(0,0,12,'#fffbe7');
    if(c.type==='guard')for(let i=0;i<3;i++){const q=pt({x:0,y:0},t+T*i/3,36);oval(q.x,q.y,5,5,cream)}
   }
  });
  for(const q of c.fruit){
   pearl(q,q===c.prism?13:10,q===c.prism?gold:mint);
   if(q===c.prism)oval(q.x,q.y,18,18,null,gold,1.5)
  }
  for(const q of c.red){const v=1+.1*sin(4*t);pearl(q,14*v,rose,true);if(c.predicted)oval(q.x,q.y,22,22,null,rose,1.6)}
 }
 function solar(x,y,r,t){
  glow(x,y,r*3.5,'#ed732d');glow(x,y,r*1.8,gold);
  for(let i=0;i<36;i++)obj(x,y,r,t*.12+i*T/36,()=>{shape('#ffd85c66',-.04,-.94,0,-1.24-.2*sin(i*9+t*2),.04,-.94)});
  const g=b.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#fffef3');g.addColorStop(.46,cream);g.addColorStop(.87,'#ffac24');g.addColorStop(1,'#fffac1');oval(x,y,r,r,g);star(x,y,r*.87,'#ffffff',.12*sin(t))
 }
 function island(x,y,s,age,t,key){
  obj(x,y,s,0,()=>{
   const rand=rng(key+35);
   glow(0,-35,114,'#763caa');
   shape(blend(0,-3,0,68,'#ffd283','#7565aa','#201550'),-84,0,85,0,65,22,38,28,25,52,13,42,-6,76,-36,35,-56,33);
   for(let i=0;i<15;i++){
    const u=i*10-70,h=(18+rand()*55)*(1-abs(u)/110);
    shape(i%2?'#564484':'#8d72b6',u-6,0,u+7,0,u,h);
    if(i%4===1)shape('#71eaff91',u-3,5,u+3,5,u-1,95+19*sin(i+t))
   }
   oval(0,0,84,13,'#7761ab',gold,3);oval(0,-3,80,10,'#ffe7a3');
   if(age>=3){
    for(let i=0;i<(age>3?12:4);i++){
     const u=rand()*125-62,h=(i===0?106:18+rand()*75)*(1-.5*abs(u)/60),w=6+10*rand();
     b.fillStyle=blend(u-w,-3,u+w,0,'#936eba','#ffede1','#fffbd8','#9783c8');b.fillRect(u-w*.5,-h,w,h);
     shape(gold,u-w*.7,-h,u,-h-24,u+w*.7,-h);
     for(let j=9;j<h-3;j+=10)oval(u,-j,1.7,3,'#814c78');
     star(u,-h-23,3,cream)
    }
   }
   for(let i=0;i<3;i++)obj((i-1)*45,-2,age>=4?.55:i===1?1:.7,.13*sin(i+t),()=>{
    shape('#9a4628',-6,0,0,-52,5,0);
    for(let j=0;j<13;j++){
     const a=j*2.4,r=rand()*24,v=r*cos(a),w=-42+r*.7*sin(a);
     fan(v,w,.75+rand()*.57,a*.42-2.3,i===2?violet:gold)
    }
   });
   for(let i=0;i<24;i++){const x=i*6-71;oval(x,3+rand()*10,6,rand()*12+3,i%3===0?'#ffd281':i%3===1?'#b776e6':'#925aca')}
  })
 }
 const rand=rng(2017),dust=list(270,()=>[rand(),rand(),rand(),rand()]);
 function sky(s,t,w,h,low){
  const mid={x:400,y:400};
  for(const [x,y,r,k] of dust.slice(0,low?95:270)){
   let px=400+(x-.5)*w,py=400+(y-.5)*h;
   b.globalAlpha=.25+.54*(.5+.5*sin(t*k*3+r*7));
   if(r>.88)star(px,py,r*4,k>.5?'#fff7e2':'#cab4ff');else oval(px,py,r*1.55,r*1.55,'#c6b7ff')
  }b.globalAlpha=1;
  for(let i=0;i<(low?4:14);i++){
   const x=400+(dust[i][0]-.5)*w+24*sin(i+t),y=400-h*.5+((dust[i][1]*h+t*(8+i))%h);
   if(abs(x-400)>316||abs(y-400)>310){b.globalAlpha=.68;fan(x,y,.26+.39*dust[i][2],i+t*.62);b.globalAlpha=1}
  }
  const n=s.family.length;
  if(n){
   const count=min(7,n),bottom=400+h*.5+(s.age===6?59:0);
   for(let i=0;i<count;i++){
    const a=i===0?0:(i%2===0?1:-1)*Math.ceil(i/2),x=400+a*min(w/7,187),y=bottom-min(142,h*.14)+sin(i+t*.5)*5+abs(a)*14;
    if(i!==0){b.beginPath();b.moveTo(400,y);b.quadraticCurveTo((400+x)/2,y+55,x,y);b.strokeStyle='#efc17199';b.lineWidth=3;b.stroke()}
    island(x,y,(s.age===6?1.04:.73)*(1-abs(a)*.1),s.age,t,i)
   }
  }
 }
 return {obj,line,oval,glow,star,fan,robot,trail,jewel,solar,island,sky,gold,cream,mint,rose,violet}
}
