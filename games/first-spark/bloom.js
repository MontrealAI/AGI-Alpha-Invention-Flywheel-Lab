// The First Spark. Vector sprites and a faceted, state-driven stellar garden.
function Bloom(ctx,G,make,L){
 let b=ctx,{PI,sin,cos,sqrt,hypot,min,max,abs,floor,ceil,round}=Math,T=2*PI,{clamp,rnd:rng}=G,list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
 const gold='#ffcc42',hot='#ff4b9e',cyan='#66fff1',milk='#fff9e9',ink='#100824',lilac='#c692ff',orange='#ff882f';
 const at=(p,a,r)=>({x:p.x+cos(a)*r,y:p.y+sin(a)*r});
 function tr(x,y,ang,sc,draw){b.save();b.translate(x,y);b.rotate(ang);b.scale(sc,sc);draw();b.restore()}
 function paint(col,edge,w=1){
  if(col){b.fillStyle=col;b.fill()}
  if(edge){b.strokeStyle=edge;b.lineWidth=w;b.stroke()}
 }
 function oval(x,y,w,h,col,edge,z){b.beginPath();b.ellipse(x,y,w,h,0,0,T);paint(col,edge,z)}
 function rect(x,y,w,h,r,c,e,z=1){b.beginPath();b.roundRect(x,y,w,h,r);paint(c,e,z)}
 function gradient(x,y,a,t,...cs){
  const g=b.createLinearGradient(x,y,a,t);cs.forEach((c,i)=>g.addColorStop(i/(cs.length-1),c));return g
 }
 function line(points,col,w=2,close=false){
  if(points.length<2)return;
  b.beginPath();b.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++)b.lineTo(points[i].x,points[i].y);
  if(close)b.closePath();paint(null,col,w)
 }
 function poly(c,...a){b.beginPath();b.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)b.lineTo(a[i],a[i+1]);b.closePath();paint(c)}
 function arc(x,y,r,a,c,col,w){b.beginPath();b.arc(x,y,r,a,c);paint(null,col,w)}
 function text(s,x,y,n,c=milk,w=674,thick=850,outline=0,slant=false){
  b.save();b.translate(x,y);if(slant)b.transform(1,0,-.12,1,0,0);
  b.font=min(900,round(thick/100)*100)+' '+n+'px DejaVu Sans, Arial, sans-serif';b.textAlign='center';b.textBaseline='middle';
  if(outline){b.lineWidth=outline;b.strokeStyle=ink;b.strokeText(s,0,0,w)}
  b.fillStyle=c;b.fillText(s,0,0,w);b.restore()
 }
 const spots=new Map();
 function glow(x,y,r,c,alpha=1){
  if(!spots.has(c)){
   const m=make(160,160),q=m.getContext('2d'),g=q.createRadialGradient(80,80,0,80,80,80);
   for(const [i,a] of [[0,'e6'],[.17,'93'],[.42,'47'],[1,'00']])g.addColorStop(i,c+a);
   q.fillStyle=g;q.fillRect(0,0,160,160);spots.set(c,m)
  }
  const old=b.globalAlpha;b.globalAlpha=old*alpha;b.drawImage(spots.get(c),x-r,y-r,2*r,2*r);b.globalAlpha=old
 }
 function flare(x,y,r,c,a=0){
  tr(x,y,a,r,()=>{b.beginPath();b.moveTo(0,-1);for(let j=0;j<4;j++){b.quadraticCurveTo(.09,-.09,.74,0);b.rotate(PI/2)}b.closePath();paint(c)})
 }
 function leaf(x,y,s,a,c=gold){
  tr(x,y,a,s,()=>{
   b.beginPath();b.moveTo(0,2);b.quadraticCurveTo(-6,-13,-31,-19);b.bezierCurveTo(-33,-34,-13,-48,-3,-42);b.lineTo(0,-29);b.lineTo(3,-42);b.bezierCurveTo(16,-48,32,-31,31,-20);b.quadraticCurveTo(10,-13,0,2);paint(gradient(0,0,0,-43,'#ff720d',c,'#fff386'),'#fff199',1.5);
   for(const k of [-1,1])for(let i=1;i<=4;i++){
    b.beginPath();b.moveTo(0,0);b.quadraticCurveTo(k*i*2,-21,k*i*6.6,-42+i*i*.92);paint(null,'#fff69a9c',1.05)
   }
  })
 }
 const {C,T:tau,origin:O}=G,fr=L==='fr',word=(a,c)=>fr?c:a;
 const shells=['#ffb812','#86f2ff','#fa9ee9','#c59cff','#9dffce','#ffb480'];
 function layer(w,h,draw){
  const prev=b,m=make(w,h);b=m.getContext('2d');b.lineCap=b.lineJoin='round';draw();b=prev;return m
 }
 function gem(x,y,r,color,lit=false){
  tr(x,y,0,r/29,()=>{
   const top=lit?'#fffdcc':'#e6faff',deep=lit?'#ff7817':'#894cff';
   const points=list(8,i=>at({x:0,y:0},i*PI/4-PI/2,i%2?15:29));
   line(points,ink,7,true);paint(gradient(-19,-25,11,22,top,color,deep),lit?milk:'#b8efff',2.2);
   for(let i=0;i<8;i++){
    const p=points[i],q=points[(i+1)%8];poly([top,color,deep,color,deep,'#ffffff77',color,top][i],0,0,p.x,p.y,q.x,q.y)
   }
   flare(0,0,17,'#fffde2')
  })
 }
 function bot(x,y,r,t,k=0,emotion=0,lean=0){
  const c=shells[k%shells.length];
  tr(x,y,lean,r/60,()=>{
   const shell=gradient(-32,-50,23,63,'#fffde0',k?'#fbfbff':'#fff28f',c,k?'#9885c0':'#f57a13','#cd893f');
   const rim=gradient(-12,-52,36,56,milk,gold,'#bf5223',milk,gold);
   const white=gradient(-10,-7,8,17,milk,'#ffefd9','#bf9ecc');
   const face=gradient(0,-48,0,42,'#392966','#080e1f','#090921','#321537');
   for(const i of [-1,1]){
    tr(39*i,8,(-.09+.12*sin(t*11))*i,1,()=>{
     b.beginPath();b.moveTo(0,14);b.bezierCurveTo(i*14,-50,i*41,-50,i*68,-65);b.quadraticCurveTo(i*69,-9,i*9,17);
     paint(gradient(0,0,i*65,-62,'#5a47c2','#bc95ff','#52efee','#fffac9'),rim,3);
     for(let j=0;j<4;j++){b.beginPath();b.moveTo(10*i,11);b.quadraticCurveTo((18+j*12)*i,-12,i*64,-59);paint(null,'#fff2bbbe',1.5)}
     b.beginPath();b.moveTo(3,8);b.bezierCurveTo(i*67,-9,i*59,22,i*64,28);b.quadraticCurveTo(i*22,39,i*3,8);paint(gradient(3,7,i*67,14,'#7130cb','#73f5ef'),rim,3)
    });
    tr(i*19,52+sin(t*7)*3,-i*.18,1,()=>{
     glow(0,21,31,gold,.57);flare(0,20,18+3*sin(18*t),milk);rect(-11,-4,22,24,9,shell,ink,2);rect(-10,9,20,5,2,rim)
    })
   }
   oval(0,36,32,25,shell,ink,3);oval(0,48,13,6,'#fff675','#e57500',2);
   if(!k){line([{x:2,y:-45},{x:4,y:-61}],gold,4);leaf(4,-57,.84,.19*sin(t*4)+lean*.21)}
   else gem(0,-54,13,c);
   oval(0,-1,60,52,shell,ink,5);oval(-1,-2,58,51,null,'#fffac3',2.3);
   for(const i of [-1,1]){
    oval(54*i,-1,13,23,rim,ink,2);oval(57*i,-2,8,17,c,milk,2);
    tr(i*51,36+4*sin(t*7+i*2),i*.37,1,()=>{oval(0,0,16,17,rim,ink,2.6);oval(i*2,-3,14,15,white);oval(-3,-9,4,3,milk)})
   }
   oval(0,0,50,43,rim);oval(0,1,47,40,face,'#552240',1.4);
   b.beginPath();b.moveTo(-42,-13);b.bezierCurveTo(-20,-45,21,-39,36,-21);b.quadraticCurveTo(-16,-31,-42,-13);paint('#f9e9ff54');
   for(const i of [-1,1]){
    const z=i*18+lean*14;
    glow(z,0,24,cyan,.38);
    if(sin(t*2.13+k)>.995)rect(z-8,0,17,4,2,cyan);
    else if(emotion>0){
     b.beginPath();b.moveTo(z-10,4);b.quadraticCurveTo(z,-18,z+10,4);paint(null,cyan,6)
    }else if(emotion<0)oval(z,0,9,11,milk,cyan,3);
    else{rect(z-6,-12,13,25,6.5,cyan);oval(z-1,-7,2.5,4,milk)}
    for(let j=0;j<3;j++)tr(i*(28+j*4),13-j*.6,-.4,1,()=>rect(0,-3,2.6,7,1.3,'#ff898c'))
   }
   if(emotion>=0){arc(0,11,5,.23,2.91,'#93fff9',2.6)}else oval(0,17,3,4,cyan)
  })
 }
 const rnd=rng(94150),dust=list(425,()=>[rnd()*720,rnd()*1220,rnd()*1.42,rnd()*T]);
 const sky=layer(720,1220,()=>{
  b.fillStyle=gradient(0,0,229,1220,'#080419','#1f0a45','#100930','#1d0b45','#090720');b.fillRect(0,0,720,1220);
  for(const p of [[32,319,335,'#5b1eac'],[628,756,475,'#5720b0'],[0,928,284,'#3b51aa']])glow(...p,.63);
  for(const [x,y,r] of dust)oval(x,y,r,r,'#fff6ed85');
  tr(360,564,0,1,()=>{
   oval(0,0,328,328,'#100933ed','#907da6',1.4);
   for(let j=0;j<5;j++)arc(0,0,331+j*3,0,T,['#bb90ff4a','#ffc287bb','#a492d330','#ffca7850','#b598df28'][j],1.1);
   for(let j=0;j<144;j++){
    const x=j*T/144;
    line([at({x:0,y:0},x,332),at({x:0,y:0},x,j%6?336:345)],j%6?'#e0ceff61':'#ffe985bb',j%6?1:2)
   }
   for(let i=0;i<3;i++)oval(0,0,90+i*85,90+i*85,null,'#917ac02a',1.4)
  });
  for(const i of [-1,1])for(let j=0;j<3;j++){
   const p={x:i<0?0:720,y:978};
   b.beginPath();b.moveTo(p.x,874+j*16);b.quadraticCurveTo(p.x-i*66,972+j*17,360,998+j*12);paint(null,'#facf6d52',1.5)
  }
 });
 // A petal's silhouette and its cut facets use the actual position of its heart.
 function petal(z,lit,sc=1){
  const d=G.dist(C,z),f=z.id,color=shells[1+f%5];
  tr(C.x,C.y,z.a,sc,()=>{
   const lo=lit?'#241373':'#201548',hi=lit?color:'#6645ab',edge=lit?'#fcdb83':'#7965b6';
   const pts=[[13,0],[83,-62],[151,-77],[d-36,-56],[d+34,0],[d-36,56],[151,77],[83,62]];
   const v=pts.map(([x,y])=>({x,y}));
   line(v,edge,lit?3:1.6,true);
   const colors=lit?['#3d1299',color,'#163594',color,'#4ce6ff','#6434be',color,'#352588']:['#332062','#2a1e58','#422867','#342155','#3d2675','#211849','#2a2459','#31185e'];
   v.forEach((p,i)=>{
    const q=v[(i+1)%8];
    poly(gradient(104,0,d+34,9,lo,colors[i],hi),p.x,p.y,q.x,q.y,144,0);
    line([p,{x:144,y:0}],lit?'#fff5dc75':'#dec7ff32',1.2)
   });
   line([{x:23,y:0},{x:d+30,y:0}],lit?milk:'#9083c366',1.9);
   for(const k of [-1,1]){
    line([{x:83,y:62*k},{x:189,y:32*k},{x:d+34,y:0}],lit?'#fff0aab7':'#a47eec55',1.3);
    poly(lit?'#fffbe444':'#b486fa11',88,k*60,190,k*31,144,0)
   }
  })
 }
 let staticField=null,seed=null;
 const pearls=[false,true].map(lit=>layer(96,96,()=>{
  if(lit)glow(48,48,48,gold,.9);
  oval(48,48,21,21,lit?'#f98b27':'#170c35',lit?milk:'#ab90e7',2.6);
  oval(48,48,14.8,14.8,gradient(41,31,58,60,milk,lit?'#ffe26b':'#e8deff',lit?'#fff49a':'#8474ca'));
  oval(44,42,4,4,milk)
 }));
 function city(s,events,t,still){
  for(const e of events){
   const z=s.cells[e.id],parent=s.flights[e.who],a=Math.atan2(z.y-C.y,z.x-C.x),r=rng(s.seed+z.id*1977),d=clamp((t-e.at)/18,0,1);
   tr(C.x,C.y,a+PI/2,1,()=>{
    const seg=20+14*r();
    if(e.birth){
     for(let j=-3;j<=3;j++){
      const h=5+(j%2?14:4)+r()*20,x=j*9;
      poly('#71419d',x-4,-340,x-4,-343-h,x,-358-h,x+4,-343-h,x+4,-340)
     }
    }
    rect(-seg,-345,seg*2,8,3,'#8d4cab',gold,1.5);
    for(let j=-2;j<=2;j++){
     const h=(6+r()*20+(2-abs(j))*(e.birth?10:4))*(still?1:d),x=10*j;
     rect(x-4,-345-h,8,h+1,1.5,j%2?'#4f3b89':'#7752a8','#ffdd64',1.65);
     if(h>12){
      poly('#fff6a0',x-4,-345-h,x,-352-h,x+4,-345-h);
      for(let z=4;z<h;z+=6)rect(x-2,-345-h+z,2,2,0,'#ffefac')
     }
     if(h>9)rect(x+2,-345-h+3,1,h-6,1,shells[1+parent.gen%5]);
     if(!j){line([{x:0,y:-345-h},{x:0,y:-351-h}],gold,1.7);oval(0,-351-h,2.7,2.7,milk)}
    }
   })
  }
 }
 function trail(f,age,active){
  let d=clamp(age/(f.stop-f.start),0,1)*f.length,points=[f.path[0]],end=f.path[0];
  for(let i=1;i<f.path.length;i++){
   const p=f.path[i-1],q=f.path[i],h=G.dist(p,q)||.01;
   if(h>=d){end={x:p.x+(q.x-p.x)*d/h,y:p.y+(q.y-p.y)*d/h};points.push(end);break}
   end=q;points.push(q);d-=h
  }
  const tint=f.gen?shells[(f.gen-1)%5+1]:gold;
  line(points,tint+(active?'7e':'47'),active?8:3);
  if(active){
   const bit=points.slice(-5);line(bit,tint+'64',18);line(points,milk,2.5);glow(end.x,end.y,54,tint,.9)
  }
  return end
 }
 // Fifty individual windows in each outpost. One earned light powers one outpost.
 const windows=list(6,i=>layer(112,112,()=>{
  const r=rng(135+17*i);
  for(let k=0;k<50;k++){
   const a=k*2.4,d=18+33*r(),x=56+cos(a)*d,y=56+sin(a)*d;
   oval(x,y,.55+r()*.75,.55+r()*.75,k%3?shells[i]+'97':'#fff3b4ac')
  }
 }));
 const hearts=[false,true].map(lit=>layer(160,160,()=>{
  glow(80,80,78,lit?gold:'#56deff',.72);
  oval(80,80,38,38,'#151139',lit?gold:'#72eaff',2);
  gem(80,80,31,lit?gold:'#60deff',lit)
 }));
 function scene(s,t,opts={}){
  const dt=opts.still?0:opts.now??t/60,aim=opts.aim,events=opts.events||s.events.filter(e=>e.at<=t),open=events.filter(e=>e.id<6),lit=new Map(events.map(e=>[e.id,e]));
  const seen=s.flights.filter(f=>f.start<=t),gen=seen.at(-1)?.gen??0;
  if(seed!==s.seed||!staticField){
   seed=s.seed;staticField=layer(720,1220,()=>{b.drawImage(sky,0,0);for(let z of s.cells.slice(0,6))petal(z,false)})
  }
  b.save();b.lineJoin=b.lineCap='round';b.drawImage(staticField,0,0);
  for(let j=0;j<30;j++){const [x,y,r,a]=dust[j];flare(x,y,r*(4+sin(a+dt*2)*2),'#fff1d6ac',a)}
  for(let e of open){
   const z=s.cells[e.id],f=clamp((t-e.at)/22,0,1);
   b.save();b.globalAlpha=opts.still?.88:.3+.64*f;petal(z,true,opts.still?1:1+.045*sin(f*PI));b.restore()
  }
  for(const e of events){
   const p=s.cells[e.id];
   b.drawImage(windows[(s.flights[e.who].gen)%6],p.x-48,p.y-48,96,96)
  }
  city(s,events,t,opts.still);
  const power=open.length,full=power===6;
  if(full){
   glow(C.x,C.y,345,gold,.32);
   for(let i=0;i<6;i++){
    const a=s.cells[i].a;
    for(let j=0;j<2;j++){
     const p=at(C,a+.33+j*.34,195-22*j);
     flare(p.x,p.y,10+6*sin(i*2+dt*3),milk,dt*.24)
    }
   }
  }
  glow(C.x,C.y,92+power*13,power?orange:'#865eda',.9);
  const size=full?48:23+power*2.3;
  oval(C.x,C.y,size,size,gradient(C.x-18,C.y-19,C.x+21,C.y+23,milk,power?'#ffe88c':'#8a61dd',power?orange:'#472582'),power?gold:'#e7ceff',2);
  if(!power){
   for(let i of [-1,1])arc(C.x+i*9,C.y,5,0,PI,ink,2.5)
  }else flare(C.x,C.y,size*1.21,milk,.1);
  for(const f of seen)if(t>f.stop)trail(f,t-f.start,false);
  const waking=[];
  for(const z of s.cells){
   const e=lit.get(z.id),age=e?t-e.at:0;
   if(z.id<6){
    const r=e?33:31,sz=r*(1+.054*sin(dt*2.8+z.id));
    b.drawImage(hearts[+!!e],z.x-sz*1.76,z.y-sz*1.76,sz*3.52,sz*3.52);
    if(e)flare(z.x+14,z.y-14,12,milk,dt)
   }else if(!e)b.drawImage(pearls[0],z.x-26,z.y-26,52,52);
   else{
    if(e.birth)waking.push(z);
    else b.drawImage(pearls[1],z.x-20,z.y-20,40,40)
   }
   if(e&&age<29&&!opts.still){
    const a=age/29,glowColor=e.birth?cyan:gold; b.save();b.globalAlpha=1-a;
    oval(z.x,z.y,18+a*45,18+a*45,null,glowColor,3);
    for(let j=0;j<(e.birth?9:5);j++){const p=at(z,j*2.4+z.id,21+sqrt(a)*(31+j*3));flare(p.x,p.y,(e.birth?14:9)*(1-a),j%2?glowColor:milk,j*.56)}
    b.restore()
   }
  }
  for(const z of waking){
   const e=lit.get(z.id),age=t-e.at,k=1+s.flights[e.who].gen%5;
   if(age<32)bot(z.x,z.y,19,dt,k,1,.09);
   else{oval(z.x,z.y,10,10,'#17204e',shells[k],2);for(let i of [-1,1])oval(z.x+i*3,z.y,1.5,3,cyan)}
  }
  if(aim){
   if(aim.focus)oval(aim.focus.x,aim.focus.y,79,79,'#92fff327',cyan,3);
   else{
    line(aim.path,'#ffd25438',11);
    b.setLineDash([9,9]);line(aim.path,opts.ghost?'#c1a8f7':milk,3);b.setLineDash([])
   }
   aim.hits.forEach((h,i)=>{
    const z=s.cells[h.id],r=z.id<6?37:19;
    oval(z.x,z.y,r,r,'#ffc13e24',i%2?cyan:gold,i%2?4.2:2.8);
    if(i%2)flare(z.x+r*.77,z.y-r*.77,13,cyan)
   })
  }
  for(const f of seen)if(t<=f.stop){
   if(f.focus){const r=90*(t-f.start)/(f.stop-f.start);oval(f.focus.x,f.focus.y,r,r,null,gold,5);continue}
   const p=trail(f,t-f.start,true),z=f.path[0];
   bot(p.x,p.y,f.gen?23:29,dt,f.gen?1+((f.gen-1)%5):0,1,clamp((p.x-z.x)/270,-.4,.4))
  }
  if(opts.guide&&aim&&aim.hits.length){
   const u=opts.still?.72:((dt*.55)%1),p=aim.path[floor(u*(aim.path.length-1))];
   oval(p.x,p.y,15,15,'#ffffff77',milk,3)
  }
  if(full){
   const u=opts.still?1:clamp((t-open.at(-1).at)/36,0,1);
   glow(C.x,C.y,218,gold,.54);flare(C.x,C.y,130+85*sin(PI*u),milk+'d9',.2+u*PI/2);
   bot(C.x,C.y,54*u,dt,0,1,.08*sin(dt*2))
  }
  if(opts.pointer){
   const {x,y}=opts.pointer;
   oval(x,y,37,37,'#fffce41c',milk,3);oval(x,y,16,16,'#ffffffbe',gold,2)
  }
  const remaining=opts.remaining??(2-s.moves.length);
  const bar=word('HEARTS','CŒURS');
  text(bar,113,56,21,'#c3b1ec',145);text(power+' / 6',113,101,41,milk,154);
  for(let i=0;i<6;i++)gem(240+i*48,83,18,i<power?gold:'#9272de',i<power);
  text(word('SHOTS','TIRS'),607,56,21,'#c3b1ec',140);
  for(let i=0;i<2;i++){
   const x=582+i*50;
   oval(x,100,15,15,i<remaining?gold:'#2f1e4d',i<remaining?'#fff6c0':'#9074b4',2);
   if(i<remaining)flare(x,100,11,milk)
  }
  if(opts.idle)bot((opts.source||O).x,(opts.source||O).y+sin(dt*3)*3,opts.source?28:44,dt,opts.source?1:0,aim?1:0,aim?clamp((aim.v-1080)*.0011,-.32,.32):0);
  else if(!opts.clean){
   const n=events.filter(e=>e.birth).length;
   text(n+'  '+word(n===1?'PILOT BORN':'PILOTS BORN',n===1?'PILOTE NÉ':'PILOTES NÉS'),360,956,25,cyan,540,850,5);
   text(word('Generation ','Génération ')+gen,360,992,24,milk,550,800,4)
  }
  if(opts.label){
   text(opts.label,360,1076,34,gold,650,900,4);
   if(opts.sub)text(opts.sub,360,1126,26,milk,645,650,3)
  }
  b.restore()
 }
 return {scene,bot,gem,glow,text,rect,leaf,flare,gradient,line,oval,sky}
}
if(typeof module!=='undefined')module.exports=Bloom;
