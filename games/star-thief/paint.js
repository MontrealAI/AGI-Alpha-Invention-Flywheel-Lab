// Pearl, gold and obsidian. All flight, fleet, expression and settlement layers are live.
function Shine(ctx,G,night,make,L){
 let b=ctx,{PI,sin,cos,sqrt,hypot,min,max,abs,floor,ceil,round}=Math,T=2*PI,{clamp,rng}=G,list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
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
 function bot(x,y,size,t,plum=false,mood=0,turn=0,tilt=0){
  tr(x,y,tilt,size/60,()=>{
   const white=gradient(-20,-44,12,53,'#ffffff','#fff8ef','#ccaaca','#9077ba'),rim=gradient(-20,-50,36,38,'#fff487','#eb802e','#ffc331','#fff4a5','#ff7e15');
   const shell=plum?gradient(-30,-47,25,40,'#fbb6ff','#9653ed','#542691','#30124d'):white;
   const trim=plum?gradient(-21,-25,10,37,'#ffd0ff','#bb63ff','#7634fb'):rim;
   const visor=gradient(0,-40,0,36,'#361055','#150930','#06091b','#182049');
   const ec=plum?'#ff70de':cyan;
   if(plum){
    for(let k of [-1,1]){poly(trim,k*8,-27,k*50,-59,k*46,-8);poly('#fa7af0',k*19,-26,k*45,-51,k*37,-24)}
   }else leaf(0,-39,.95,.12*sin(t*4)+turn*.14);
   const bounce=sin(t*5)*3;
   for(let k of [-1,1]){
    tr(20*k,41+k*bounce,k*.4,1,()=>{oval(0,0,13,17,shell,ink,3);oval(0,5,10,11,trim)});
    tr(60*k,17+k*bounce,k*.44,1,()=>{
     oval(0,0,15,21,trim,ink,4);oval(2*k,-5,13,17,shell);oval(-3,-12,4,3,'#ffffffab')
    })
   }
   oval(0,2,62,48,shell,ink,4);
   oval(-1,-2,59,45,null,plum?'#ffc3ff':'#fff2b3',2);
   for(let k of [-1,1]){
    oval(55*k,1,12,25,trim,'#401438',2.6);oval(58*k,1,7,20,plum?'#510e78':'#ce6413',milk,1.6);
    oval(60*k,1,4,14,trim)
   }
   tr(turn*6,2,0,1,()=>{
    oval(0,0,50,37,trim);oval(0,-1,47.8,34.2,visor,'#342240',2);
    b.beginPath();b.moveTo(-39,-14);b.bezierCurveTo(-20,-42,23,-34,31,-21);b.quadraticCurveTo(-9,-31,-39,-14);paint('#e4e2ff52');
    const blink=sin(t*2.67+(plum?1:0))>.991;
    for(let k of [-1,1]){
     tr(19*k+turn*5,-1,plum?-k*.25:turn*.03,1,()=>{
      glow(0,0,23,ec,.47);
      if(blink)rect(-8,-1,16,4,2,ec);
      else if(mood===1){b.beginPath();b.moveTo(-9,6);b.quadraticCurveTo(0,-17,9,6);paint(null,ec,6)}
      else if(mood===-1)oval(0,0,9,10,milk,ec,3);
      else if(plum){poly(ec,-10,-11,10,-8,6,7,0,11,-7,7)}
      else {rect(-7.2,-14,14.4,27,7,ec);oval(-2,-9,2.8,4,milk)}
     });
     if(!plum)oval(33*k,12,5.5,2.9,'#ff82baaa')
    }
    if(!plum&&mood!==-1){b.beginPath();b.moveTo(-4.8,10);b.quadraticCurveTo(0,16,4.8,10);paint(null,'#87ffff',2.7)}
   })
  })
 }
 const fr=L==='fr',words=(a,c)=>fr?c:a,colors=[gold,hot],pale=['#fffcc9','#ffe5f7'];
 const rand=rng(4982),specks=list(142,()=>[16+rand()*688,116+rand()*956,.4+rand()*1.2,rand()*T]);
 function cache(w,h,fn){
  const m=make(w,h),prev=b;b=m.getContext('2d');b.lineJoin=b.lineCap='round';fn();b=prev;return m
 }
 function jewel(x,y,r,p,angle=0){
  const pal=p?['#fff1ff','#ff86ca','#fc247d','#ac0960']:['#ffffdd','#ffe765','#ffad07','#dc5100'];
  tr(x,y,angle,r/24,()=>{
   const pts=list(10,j=>at({x:0,y:0},j*PI/5-PI/2,j%2?12.9:25));
   line(pts,ink,6,true);line(pts,pale[p],3.8,true);b.closePath();paint(pal[1]);
   pts.forEach((v,i)=>{const u=pts[(i+1)%10];poly(pal[[1,0,1,2,3,2,3,1,2,0][i]],0,-3,v.x,v.y,u.x,u.y)});
   flare(-7,-8,6,milk)
  })
 }
 const tokens=colors.map((col,p)=>cache(192,192,()=>{glow(96,96,96,col,.77);tr(96,96,0,2,()=>jewel(0,0,23,p))}));
 const token=(x,y,r,p,a=0)=>tr(x,y,a,r/23,()=>b.drawImage(tokens[p],-48,-48,96,96));
 const sky=cache(720,1216,()=>{
  b.fillStyle=ink;b.fillRect(0,0,720,1216);if(night)b.drawImage(night,0,0,720,1216);
  glow(360,630,550,'#6e27e7',.27);
  specks.forEach(([x,y,r])=>oval(x,y,r,r,'#fff6ff80'));
  for(const p of [0,1]){
   let x=p?530:190;
   rect(x-126,34,252,92,30,'#140930ec',colors[p]+'88',2);
   text(p?'NYX':words('YOU','TOI'),x-60,63,24,colors[p],87);
   for(let i=0;i<8;i++)oval(x-96+i*27.4,100,8,8,'#462e61','#816293',1)
  }
  rect(320,38,80,85,24,'#140930fa','#89618d',1.5);
  text(words('GOAL','BUT'),360,60,17,milk,64);text(8,360,93,39,gold);
  arc(360,608,460,0,T,'#b19aff0b',2)
 });
 const core=cache(320,320,()=>{
  tr(160,160,0,1.5,()=>{
   glow(0,0,102,orange,.78);oval(0,0,60,60,'#fc982f54','#ffd27e',3);
   const g=b.createRadialGradient(-13,-16,2,0,0,57);
   ['#fffffc','#fffacf','#ffe257','#ff9324','#fe512e'].forEach((v,i)=>g.addColorStop(i/4,v));
   oval(0,0,54,54,g,'#fffca7',2);
   for(let k=0;k<32;k++){
    tr(0,0,k*T/32,1,()=>{poly('#ffcf67c4',-1.5,-62,0,k%4?-65:-74,1.5,-62)})}
   flare(0,0,44,'#fffdf4',.16)
  })
 });
 function city(s,t){
  const R=G.radius(s),n=s.bots.reduce((z,a)=>z+a.bank.length,0);
  tr(360,607,0,1,()=>{
   glow(0,0,190+4*n,orange,.27);
   oval(0,0,R,R,'#ffc44919','#ffe492ca',2.4);
   b.drawImage(core,-105,-105,210,210);
   for(let i=0;i<2;i++)arc(0,0,R-6,i*PI+t*.7,i*PI+t*.7+1.25,milk,2.5);
   for(const a of s.bots)for(const id of a.bank){
    tr(0,0,id*T/15+t*.16,1,()=>{
     const y=-R+14;
     poly('#52236e',-11,y+4,-8,y-5,6,y-6,11,y+4);
     rect(-8,y-11,6,14,1,milk);rect(0,y-18,5,21,1,colors[a.who]);
     line([{x:2,y:y-16},{x:2,y:y-24}],milk,1.6);
     oval(2,y-24,3.4,3.4,colors[a.who]);rect(-9,y,18,4,2,colors[a.who])
    })
   }
  })
 }
 function hud(s,t){
  for(const a of s.bots){
   const p=a.who,x=p?530:190;
   text(a.bank.length,x+60,62,38,milk,94);
   for(let i=0;i<min(a.bank.length,8);i++)token(x-96+i*27.4,100,11,p);
  }
  const w=s.ai.log.at(-1);
  for(let i=0;i<96;i++){
   const side=i<48?0:1,k=i%48,y=186+k*17.8,x=side?707:13;
   const won=w?.id===i+1;
   if(won){glow(x,y,26,hot);flare(x,y,11,milk)}
   else oval(x,y,2,2,w?.family===floor(i/12)?'#ff81bcbd':'#e0afff54')
  }
 }
 function tail(a,s,t){
  const p=a.who,col=colors[p],z=G.chain(a);
  const points=[a,...a.history.slice(0,ceil(20+z.length*14))];
  for(let i=0;i<3;i++)line(points,col+['22','42','a2'][i],[21,11,3][i]);
  line(points.slice(0,19),pale[p],3.2);
  for(let i=z.length-1;i>=0;i--){
   const v=z[i];token(v.x,v.y,i?18:22,p,.08*sin(4*t+i));
   if(!i&&p&&!a.guard&&G.dist(v,G.sun)>G.radius(s)+8){
    for(let k=0;k<4;k++)arc(v.x,v.y,30,k*PI/2+t,k*PI/2+t+.69,'#ffc6eb',2.4)
   }
  }
  if(a.guard)oval(a.x,a.y,52,52,'#92fcff15',cyan,3)
 }
 function body(a,s,t){
  const p=a.who,x=a.x,y=a.y+sin(t*4+p)*2,turn=clamp(a.vx*.31,-1,1);
  const e=s.events.findLast(z=>s.tick-z.t<32&&['steal','bank'].includes(z.kind));
  const mood=e&&e.p===p?1:e?.kind==='steal'?-1:0;
  glow(x,y,77,colors[p],.52);
  bot(x,y,39,t,!!p,mood,turn,turn*.19);
  if(a.tail.length){
   const px=clamp(x+35,32,689);
   oval(px,y+29,16,16,ink,colors[p],2.5);text(a.tail.length,px,y+29,19,pale[p],26)
  }
 }
 function burst(s,t,fx){
  let msg=null;
  for(const e of s.events.slice(-14)){
   const j=s.tick-e.t+fx;
   if(j<0||j>49||e.kind==='end')continue;
   const big=e.kind==='steal'||e.kind==='bank',u=j/49,col=colors[e.p],x=e.x,y=e.y,scale=big?1:.48;
   b.save();b.globalAlpha=1-u;
   oval(x,y,(22+u*152)*scale,(22+u*152)*scale,null,col,5*(1-u));
   for(let k=0;k<(big?18:7);k++){
    const a=k*2.4+e.t*.2,r=(24+(k%5*22+52)*sqrt(u))*scale,X=x+cos(a)*r,Y=y+sin(a)*r;
    if(e.kind==='bank'&&k%4===0)leaf(X,Y,.32*(1-u),a+u*3);
    else flare(X,Y,(k%3+1)*6*(1-u),k%2?milk:col,a+u)
   }
   b.restore();if(big&&(e.kind==='steal'||!msg||msg.kind==='bank'))msg=e
  }
  if(msg){
   const j=s.tick-msg.t+fx,k=msg.kind==='steal',p=msg.p;
   const tag=k?(p?words('NYX STOLE','NYX VOLE'):words('STOLEN','BUTIN')):(p?'NYX':words('SAFE','À L’ABRI'));
   const v=tag+'  '+(p&&k?'−':'+')+msg.count;
   const y=clamp(msg.y-89-j*.57,176,930),x=clamp(msg.x,137,583);
   b.save();b.globalAlpha=min(1,(49-j)/12);
   tr(x,y,0,1+.14*sin(min(1,j/14)*PI),()=>{
    rect(-117,-25,234,50,19,ink,colors[p],2.6);text(v,0,0,28,colors[p],214,900,0,true)
   });b.restore()
  }
 }
 function draw(s,o={}){
  const t=o.time??s.tick/60,aim=o.aim,motion=o.still?0:t,[a,r]=s.bots;
  b.save();b.lineJoin=b.lineCap='round';b.drawImage(sky,0,0);
  for(let j=0;j<24;j++){const [x,y,sz,d]=specks[j];flare(x,y,sz*(3+sin(motion*2+d)*2),'#f6e2ff99',d)}
  city(s,motion);hud(s,motion);
  if(o.ghost){
   const prev=o.ghost.filter(v=>v.t>=s.tick&&v.t<s.tick+165);
   b.setLineDash([4,12]);line([a,...prev],'#dce5ffa1',3.8);b.setLineDash([])
  }
  if(r.goal&&!s.done){
   const p=r.goal,g=G.dist(p,r)>103;
   if(g){b.setLineDash([3,13]);line([r,p],'#ff98cf8b',3);b.setLineDash([]);oval(p.x,p.y,31,31,null,'#fb4fa092',2)}
  }
  if(o.lens&&s.ai.guess){const u=s.ai.guess;oval(u.x,u.y,25,25,null,cyan,2.5);flare(u.x,u.y,14,cyan)}
  for(const z of s.stars){
   const wave=sin(motion*3+z.id*4);
   token(z.x,z.y,25+wave*1.2,0,wave*.12);
   if(wave>.28)flare(z.x+14,z.y-15,14*(wave-.28),milk)
  }
  if(aim){
   b.setLineDash([4,12]);line([a,aim],'#fff3a2d9',3);b.setLineDash([]);
   oval(aim.x,aim.y,34,34,'#fff6b51c',milk,2.6);oval(aim.x,aim.y,9,9,gold)
  }
  for(const p of [r,a])tail(p,s,motion);
  for(const p of [r,a])body(p,s,motion);
  if(!o.still)burst(s,motion,o.extra||0);
  if(o.forkLabel){
   const x=clamp(a.x,79,641),y=a.y>816?a.y-85:a.y+84;
   rect(x-63,y-23,126,46,20,ink,gold,2);
   text(words('YOU','TOI'),x,y,25,gold,99);
   oval(a.x,a.y,55+sin(motion*5)*4,55+sin(motion*5)*4,null,'#ffe789bb',2.4)
  }
  if(o.intro){
   const z=s.stars[0],f=(motion*.65)%1;
   const v=G.dist(a,z),angle=Math.atan2(z.y-a.y,z.x-a.x);
   const hint=at(a,angle,57+(v-57)*f);
   oval(hint.x,hint.y,15,15,'#fffef979',milk,3);
   oval(z.x,z.y,36+6*sin(motion*5),36+6*sin(motion*5),null,gold,2);
   text(words('YOU','TOI'),a.x,a.y+78,23,gold,115,900,6);
   text('NYX',r.x,r.y-63,22,hot,95,900,6)
  }
  if(o.caption){
   rect(88,1068,544,72,30,'#120729ed','#eac47499',2);
   text(o.caption,360,1104,27,milk,500)
  }
  b.restore()
 }
 return {draw,bot,text,flare,glow,rect,leaf,token,gradient}
}
if(typeof module!=='undefined')module.exports=Shine;
