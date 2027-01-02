// Print layers, bodies and celestial mechanics. All coordinates are in the simulation's space.
function Studio(ctx,G,make){
 let c=ctx;const {PI,sin,cos,min,max,sqrt,abs}=Math,{T,rng,at,dir,d,mix,core,clamp}=G;
 const gold='#ffce58',mint='#63ffe4',blue='#65dfff',iris='#d3a2ff',milk='#fff5df',ink='#0b0c22';
 const colors=[gold,mint,'#ff9677','#a99dff',blue],tone=i=>i?colors[1+(i-1)%4]:gold;
 function layer(w,h,k,draw){
  const b=make(w*k,h*k),prev=c;c=b.getContext('2d');c.scale(k,k);c.lineCap=c.lineJoin='round';draw();c=prev;return b
 }
 function path(x,y){c.beginPath();c.moveTo(x,y)}
 function fill(f){c.fillStyle=f;c.fill()}
 function line(f,w=1){c.lineWidth=w;c.strokeStyle=f;c.stroke()}
 function xy(x,y,x1,y1,f,w){path(x,y);c.lineTo(x1,y1);line(f,w)}
 function arc(x,y,r,a,b,f,w){c.beginPath();c.arc(x,y,r,a,b);line(f,w)}
 function ring(x,y,r,f,w){arc(x,y,r,0,T,f,w)}
 function oval(x,y,r,h,f){c.beginPath();c.ellipse(x,y,r,h,0,0,T);fill(f)}
 function dot(x,y,r,f){oval(x,y,r,r,f)}
 function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function ramp(g,colors){colors.forEach((z,i)=>g.addColorStop(i/(colors.length-1),z));return g}
 function metal(x,y,z,h,...colors){return ramp(c.createLinearGradient(x,y,z,h),colors)}
 function halo(x,y,r,col,a=1){
  c.save();c.globalAlpha*=a;let g=ramp(c.createRadialGradient(x,y,0,x,y,r),[col,col+'70',col+'22',col+'0d',col+'00']);rect(x-r,y-r,2*r,2*r,g);c.restore()
 }
 function star(x,y,r,f){
  path(x,y-r);c.quadraticCurveTo(x+1,y-1,x+r*.82,y);c.quadraticCurveTo(x+1,y+1,x,y+r);c.quadraticCurveTo(x-1,y+1,x-r*.82,y);c.quadraticCurveTo(x-1,y-1,x,y-r);fill(f)
 }
 function fan(x,y,r,f,u=0){
  c.save();c.translate(x,y);c.rotate(u);c.scale(r,r);path(0,0);
  c.bezierCurveTo(-.22,-.6,-1,-.53,-.82,-.95);c.bezierCurveTo(-.6,-1.28,-.15,-1.41,-.11,-1.28);
  c.lineTo(0,-.82);c.lineTo(.11,-1.28);
  c.bezierCurveTo(.15,-1.41,.6,-1.28,.82,-.95);c.bezierCurveTo(1,-.53,.22,-.6,0,0);fill(f);
  for(let j=-3;j<4;j++)if(j){path(0,0);c.quadraticCurveTo(j*.058,-.6,j*.227,-1.29+.085*abs(j));line('#82412288',.036)}
  c.restore()
 }
 const paper=layer(720,1220,1,()=>{
  let R=rng(89001);
  rect(0,0,720,1220,metal(0,15,0,1210,'#070a1a','#101336','#1c1643','#141434','#07091c'));
  halo(366,523,576,'#3c277c',.68);halo(44,767,390,'#4a267f',.35);halo(705,301,370,'#183e80',.54);
  for(let k=0;k<2;k++){
   c.save();c.translate(k?720:0,k?1080:0);if(k)c.rotate(PI);
   for(let i=0;i<48;i++){
    path(-7,13+5*i);c.bezierCurveTo(190,5*i,382,93-i*3,742,344-i*5);
    line(i%11?'#9484e00c':'#f5b98720',i%11?.9:1.6)
   }c.restore()
  }
  for(let i=0;i<1790;i++){
   let x=R()*720,y=R()*1090,r=R()**5*1.35+.22;
   if(i%87===0)star(x,y,4+R()*3,'#ffe2ac92');else dot(x,y,r,['#bcb2fe63','#aadcf652','#ffd1ad68'][i%3])
  }
  for(let i=0;i<32;i++){
   let r=220+i*7;
   arc(360,532,r,PI*1.22,PI*1.77,i%9?'#b6d5ff09':'#d8ceff18',.92);
   arc(360,532,r,.22*PI,.78*PI,i%9?'#b6d5ff09':'#d8ceff18',.92)
  }
  rect(0,0,720,130,metal(0,0,0,130,'#080a1d','#080a1dce','#080a1d00'));
  rect(0,965,720,255,metal(0,976,0,1110,'#080b2000','#080b20ed','#080b20'))
 });
 const jewel=layer(72,72,2,()=>{
  halo(36,36,36,'#ff8b24',.73);dot(36,36,9,'#a95123');star(36,36,17,gold);star(36,36,11,'#ffffc6');dot(36,36,3,'#ffffff')
 });
 const pellets=[blue,iris,gold,mint].map(col=>layer(88,88,2,()=>{
  c.translate(44,44);halo(0,0,43,col,.55);dot(0,0,21,'#0a1325');ring(0,0,19,col,3.2);dot(0,0,12,col);dot(-2,-2,6,'#f6ffff');
  for(let i=0;i<4;i++){c.rotate(PI/2);xy(0,-21,0,-25,col,2.2)}
 }));
 const robots=colors.map((col,i)=>layer(104,104,2,()=>{
  c.translate(52,56);
  const frame=metal(-27,-25,18,26,'#fffdbe',col,'#9d5327','#ffe7ac');
  for(let j of [-1,1]){
   oval(j*28,1,7,12,frame);oval(j*27,0,4.5,7,col);oval(j*22,20,6.5,8.5,'#e3c6a9');oval(j*22,18,6.2,6,milk)
  }
  xy(0,-24,0,-33,col,2.9);fan(0,-29,14,i?col:gold,-.27);fan(2,-26,9,i?col:gold,.82);
  dot(0,0,29.8,'#110e23');dot(0,0,28,frame);
  dot(0,-.9,26.4,metal(-5,-26,5,29,'#ffffff','#fffbea','#dabfae','#917182'));
  oval(0,1.8,24.8,20.8,frame);oval(0,1.5,23.1,19,metal(0,-17,0,21,'#353041','#100e24','#0a0a19','#343046'));
  arc(0,4,21,3.96,4.57,'#fffce88f',1.4);
  for(let j of [-1,1])oval(j*16,9,3.5,1.6,'#ffa381');
  path(-3.4,9);c.quadraticCurveTo(0,13,3.4,9);line('#ffffe8',1.55)
 }));
 function robot(x,y,r,i,time,angle,sleep,glad,mini=false){
  const n=i?1+(i-1)%4:0,col=i?tone(i):mint;
  c.save();c.translate(x,y);c.scale(r/29,r/29);c.rotate(.15*cos(angle));
  if(!mini)halo(0,0,52,tone(i),sleep?.1:.64);
  c.drawImage(robots[n],-52,-56,104,104);
  for(let j of [-1,1]){
   let px=j*9+2*cos(angle),py=2*sin(angle);
   if(sleep||((time+83*i)%119)>115)xy(px-3,1,px+3,1,col,2.6);
   else if(glad)arc(px,3,4,PI+.17,T-.17,col,3);
   else{oval(px,py,3.65,6.25,col);oval(px-.5,py-2,1.95,2.45,milk)}
  }c.restore()
 }
 function towers(r,span,n,seed,h=1){
  let R=rng(seed);c.save();c.rotate(-span/2);
  for(let i=0;i<n;i++){
   c.rotate(span/n);let z=(3+R()**2*20)*h,w=1.5+R()*4;
   rect(-w/2,-r-z,w,z+3,metal(-w/2,0,w/2,0,'#e89643','#fff09d','#904024'));
   if(z>12){xy(0,-r-z-9,0,-r-z,'#ffd475',1);dot(0,-r-z-8,1,'#fffcd4')}
   for(let k=4;k<z;k+=4)rect(-w*.2,-r-k,1.3,1.8,'#602f31')
  }c.restore()
 }
 const corona=layer(256,256,2,()=>{
  c.translate(128,128);halo(0,0,126,'#ff7e36',.8);
  towers(47,T,81,157);ring(0,0,47,gold,3);ring(0,0,43,'#fc8434',3);
  dot(0,0,38,metal(-8,-38,8,39,'#fff9ab','#ffbf52','#ff7c28'));halo(-6,-3,52,'#ffffab',.84);star(0,0,23,'#fffedb');
  c.rotate(-.36);c.scale(1,.32);arc(0,0,87,0,PI,'#ffe6a7',5);arc(0,0,88,PI,T,'#ffc45d78',2)
 });
 const hub=Array.from({length:7},(_,w)=>layer(260,260,2,()=>{
  c.translate(130,130);halo(0,0,129,w>4?'#ffb644':'#bf6cff',w>4?.81:.48);
  for(let i=0;i<w;i++){
   c.save();c.rotate(T*i/6);towers(60,T/6,19,6+i*867,1.5);c.restore()
  }
  dot(0,0,62,'#211138');ring(0,0,62,w?gold:'#ad8fd2',1.6);ring(0,0,55,'#ffddb64d',1.2);
  dot(0,0,49,'#07081c');let rim=metal(-41,-41,30,47,'#59457c','#ffd491','#fff4c7','#b58bd9','#584199');ring(0,0,49,rim,3.5);
  if(w===6){halo(0,0,83,'#ffbc3d');dot(0,0,45,'#ffca55');halo(-3,-6,57,'#ffffc6')}
  fan(0,18,27,w===6?'#a35228':rim);xy(0,15,0,26,w===6?'#a35228':gold,1.5);
  for(let i=0;i<6;i++){c.rotate(T/6);dot(0,-61,5,'#281737');dot(0,-61,3.5,w>i?gold:'#8879af')}
 }));
 function sleep(a,t,quiet){
  const {x,y,r,k}=a,C=k?iris:blue;
  const held=a.cover?.findIndex(Boolean)??-1;
  c.save();c.translate(x,y);c.rotate(a.angle+a.spin*t);
  dot(0,0,r,'#080f2470');ring(0,0,r,C+'76',1.8);
  for(let i=0;i<2;i++){
   c.rotate(PI);
   const f=k?-1:1;arc(0,0,r,k?T-.85:.32,k?T-.32:.85,C,3);
   const p=at({x:0,y:0},.84*f,r);xy(p.x,p.y,p.x+sin(.84)*9,p.y-cos(.84)*f*14,C,3)
  }
  xy(-r,0,r,0,held<0?C+'7a':gold,held<0?1.6:3.8);
  if(held>=0&&!quiet)star(((t%14)/7-1)*r*(held?-1:1),0,9,milk);
  c.restore();dot(x,y,31,'#161631');ring(x,y,30,C+'92',1.7);
  dot(x,y,23,metal(x,y-24,x,y+24,held<0?'#47446b':'#af7d53','#191731','#0d0d26'));
  for(let j of [-1,1]){
   if(held<0)arc(x+9*j,y-2,5,.35,PI-.35,C,2.5);else oval(x+9*j,y,3.5,6,gold)
  }
  for(let j=0;j<2;j++){
   const p=a.ports[j],hold=a.cover?.[j],sz=hold?79:held>=0?100:80;
   c.drawImage(pellets[hold?2:k],p.x-sz/2,p.y-sz/2,sz,sz);
   if(held>=0&&!hold)ring(p.x,p.y,31+2*sin(.25*t),gold,2.8)
  }
 }
 function print(txt,x,y,size,f=milk,weight=700,width=680,align='center'){
  c.font=weight+' '+size+'px Arial, Inter, sans-serif';c.fillStyle=f;c.textAlign=align;c.textBaseline='middle';c.fillText(txt,x,y,width)
 }
 function hud(s,fr,time,film){
  let n=G.outcome(s),t=s.tick,b=s.pilots[0],tr=(x,y)=>fr?y:x;
  const seconds=(s.end-t)/24;
  const cap=(x,h,l,f)=>{print(h,x,38,35,f,800);print(l,x,78,19,'#dad6f7',600,206)};
  cap(108,s.wake+' / 6',tr('SUNS','SOLEILS'),gold);
  cap(360,String(Math.ceil(seconds))+' s',tr('TIME','TEMPS'),milk);
  cap(605,n.solo,tr('WITHOUT YOU','SANS VOUS'),mint);
  xy(38,108,682,108,'#a18ce73f',5);xy(38,108,38+644*seconds/21,108,gold,4);
  if(film)return;
  const a=s.stars.find(z=>!z.lit&&z.cover?.some(v=>v?.id===0));
  let big=tr('Drag through gold','Glissez sur les étincelles'),small=tr('Join the two lights of a sleeping sun','Reliez les deux phares d’un soleil');
  let last=s.events.filter(e=>e.kind==='birth'||e.kind==='sun').at(-1);
  if(t){
   if(a){big=tr('Reach its other light!','Visez l’autre phare !');small=tr('A longer chain holds on longer','Une longue chaîne tient plus longtemps')}
   else if(s.wake&&!n.born&&b.body.length>0){big=tr('Lift to set a pilot free','Relâchez pour libérer un pilote');small=tr('Split near your sun for a longer flight','Près de votre soleil, le vol dure plus longtemps')}
   else if(n.born&&last&&s.tick-last.t<36){
    big=last.kind==='birth'?tr('A pilot takes flight','Un pilote prend son envol'):last.type==='duet'?tr('Two pilots. One sun.','Deux pilotes. Un soleil.'):tr('A sun awakens','Un soleil s’éveille');
    small=last.kind==='birth'?tr('Generation ','Génération ')+last.gen+(last.boost>=0?tr('  ·  solar charge','  ·  charge solaire'):''):tr('Try the next pair','Reliez la prochaine paire')
   }else if(b.body.length>=2){big=tr('Cross both lights','Reliez les deux phares');small=tr('Hold to grow  ·  Lift to divide','Gardez le contact pour grandir, levez le doigt pour diviser')}
   else{big=tr('Catch gold to grow','Captez l’or pour grandir');small=tr('Meet another pilot at a pair of lights','Rejoignez un autre pilote à une paire de phares')}
  }
  print(big,360,1042,34,milk,700,658);print(small,360,1087,24,'#d1c6f1',500,680)
 }
 function draw(s,time=0,opts={}){
  let {fr=false,quiet=false,film=false,post=0,aim=null}=opts;
  let t=s.tick,now=quiet?0:time,clock=t+post;
  c.save();c.lineJoin=c.lineCap='round';c.drawImage(paper,0,0,720,1220);
  for(let a of s.stars)if(a.lit){
   const f=clamp((clock-a.lit)/13,0,1),p=mix(a,core,quiet?1:f);
   for(let j=-1;j<=1;j++){
    let k=dir(a,p)+PI/2,y=at(mix(a,p,.5),k,18*j);
    path(a.x,a.y);c.quadraticCurveTo(y.x,y.y,p.x,p.y);line(j?'#ffc24e59':'#ffce5e92',j?1.3:3.6)
   }
   const q=mix(a,p,quiet?.5:(time*.019+a.id*.54)%1);star(q.x,q.y,8,milk);
  }
  c.drawImage(hub[s.wake],230,402,260,260);
  for(const a of s.stars){
   if(!a.lit){sleep(a,t,quiet);continue}
   const f=quiet?1:Math.min(1,(clock-a.lit)/11);
   const r=(a.r+12)*(.68+.32*f+.012*sin(now*.13+a.id));
   c.save();c.globalAlpha*=.86;c.drawImage(corona,a.x-r,a.y-r,2*r,2*r);c.restore();
   if(a.sponsor==null)fan(a.x,a.y+6,10,'#a53e20')
  }
  for(const z of s.food)if(z.owner<0){
   let r=(s.tick?30:33)+(quiet?0:3*sin(now*.15+z.id));
   if(s.stars.some(a=>!a.lit&&a.ports.some(p=>d(z,p)<22)))r*=.73;
   c.drawImage(jewel,z.x-r,z.y-r,2*r,2*r)
  }
  if(!t&&s.rule!==2){
   const p=G.start,q=s.stars[0].ports;
   path(p.x,p.y);c.lineTo(q[0].x,q[0].y);c.lineTo(q[1].x,q[1].y);c.setLineDash([4,12]);line('#fff9bbbc',3);c.setLineDash([]);
   const f=quiet?.65:(now%61)/51,h=f<.5?mix(p,q[0],2*f):mix(q[0],q[1],min(1,2*f-1));
   if(f<1){ring(h.x,h.y,20,milk,3);dot(h.x,h.y,12,'#ffffff68')}
   path(q[1].x+34,q[1].y-9);c.lineTo(q[1].x+24,q[1].y);c.lineTo(q[1].x+34,q[1].y+9);line(milk,3)
  }
  const root=s.pilots[0];
  if(s.pull&&s.pin)xy(s.pin.x,s.pin.y,s.pull.x,s.pull.y,gold,6);
  if(aim&&d(root,aim)>24){
   c.setLineDash([4,12]);xy(root.x,root.y,aim.x,aim.y,'#ffedabcc',3);c.setLineDash([]);
   ring(aim.x,aim.y,19,milk,2.4);dot(aim.x,aim.y,6,'#ffffff77')
  }
  for(let i=s.pilots.length-1;i>=0;i--){
   let b=s.pilots[i],col=tone(i),resting=i>0&&b.fuel<=0,parts=G.pieces(b);
   c.save();if(resting)c.globalAlpha=.47;
   if(!quiet&&!resting)for(let j=b.ink.length-1;j>0;j--){
    const u=b.ink[j],v=b.ink[j-1];xy(u.x,u.y,v.x,v.y,col+'75',(13-j)*.82)
   }
   for(let j=parts.length-1;j>0;j--){
    const p=parts[j],q=parts[j-1];xy(p.x,p.y,q.x,q.y,col+'5e',12);xy(p.x,p.y,q.x,q.y,col,5);
    robot(p.x,p.y,i?11.6:14.1,i,now+j*5,dir(p,q),0,false,true)
   }
   const r=i?(resting?14.5:21):31;
   if(!i){
    arc(b.x,b.y,39,-.46,PI+.46,gold,3.8);
    star(b.x,b.y+39,7,milk)
   }else if(!resting)arc(b.x,b.y,r+6,-.3,-.3+min(1,b.fuel/b.maxFuel)*(PI+.6),col,3);
   robot(b.x,b.y,r,i,now,b.facing??-2.11,resting,b.fast>49||s.wake===6);c.restore()
  }
  if(!quiet)for(let i=s.events.length-1;i>=0;i--){
   let e=s.events[i],age=clock-e.t;if(age>42)break;
   if(!['win','sun','birth','gift','food'].includes(e.kind))continue;
   let birth=e.kind==='birth',sun=e.kind==='sun',food=e.kind==='food',win=e.kind==='win',f=age/(win?42:sun?23:food?8:17);if(f>=1)continue;
   let col=birth?tone(e.id):gold,r=(win?336:sun?145:food?36:80)*sqrt(f)+4;
   c.save();c.globalAlpha=(1-f)**1.45;
   ring(e.x,e.y,r,col,food?2:4);
   if(sun||birth||win){
    let n=win?54:sun?18:9;
    for(let k=0;k<n;k++){
     let p=at(e,(k+.11*age)*T/n,r*(.7+.45*sin(k*72)));
     if(k%3)star(p.x,p.y,9,col);else fan(p.x,p.y,10,col,k+f*4)
    }
   }
   c.restore()
  }
  if(!film)hud(s,fr,time,film);c.restore()
 }
 return {draw,print,robot,fan}
}
if(typeof module!=='undefined')module.exports=Studio;
