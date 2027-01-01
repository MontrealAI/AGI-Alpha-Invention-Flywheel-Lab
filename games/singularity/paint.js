// Pearl, gold and obsidian. All flight, fleet, expression and settlement layers are live.
function Light(ctx,D,G,night,make,L){
 const b=ctx,{PI,sin,cos,sqrt,hypot,min,max,abs,floor,ceil,round}=Math,{TAU:T,list,clamp,lerp,rng}=D;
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
 // Every mote is indexed to one of the current candidate policies. Winners carry its color.
 const sprite=new Map();
 function mote(x,y,r,k,bright){
  const key=k*2+Number(bright);
  if(!sprite.has(key)){
   const canvas=make(56,64),q=canvas.getContext('2d'),c=[gold,lilac,hot,cyan,'#a690ff','#ff9b61'][k];
   q.translate(28,32);
   q.fillStyle=c;q.beginPath();q.moveTo(0,-12);q.lineTo(-10,-27);q.lineTo(0,-23);q.lineTo(11,-27);q.closePath();q.fill();
   q.fillStyle=bright?milk:c;q.beginPath();q.ellipse(0,0,26,19,0,0,T);q.fill();q.fillStyle='#180d36';q.beginPath();q.ellipse(0,0,20,14,0,0,T);q.fill();q.fillStyle=bright?cyan:milk;
   for(let j of [-1,1]){q.fillRect(j*8-2,-5,5,10);q.fillRect(j*11-4,17,8,6)}sprite.set(key,canvas)
  }
  b.drawImage(sprite.get(key),x-r,y-r*1.12,2*r,r*2.24)
 }
 const r=rng(1711),dust=list(145,i=>[r()*720,r()*1216,r()*4+1,r()*T]);
 function back(t,low){
  b.fillStyle='#110b29';b.fillRect(0,0,720,1216);
  if(night?.width&&night?.height){b.drawImage(night,0,0,720,1216)}
  else {glow(110,650,420,'#4936aa',.55);glow(660,290,445,'#561353',.5)}
  for(const [x,y,s,p] of dust){b.globalAlpha=.33+.23*sin(p+t);if(s>=4&&!low)flare(x,y,s,'#ffeedf');else b.fillStyle='#dacafd',b.fillRect(x,y,1.8,1.8)}
  b.globalAlpha=1;
 }
 function swarm(w,t,f,low){
  const agents=w.team.agents,leader=w.team.champ.id;
  const heirs=new Map(w.team.survivors.map(a=>[a.flyer.bin,a]));
  const peak=f?min(1,f.age/1.65):0,bank=w.team.champ.flyer.family;
  for(let i=0;i<agents.length;i++){
   const a=agents[i],c=a.flyer,k=c.family,sign=i%2?1:-1;
   const u=((i%112)/112+i*.00079+t*(.027+.009*k)+.05*k)%1;
   const edge=i%3,ang=T*u;
   let x=360+sign*(309+32*sin(ang*3+k*3.1+edge)+8*sin(i)),
       y=540+376*cos(ang+edge*.04);
   if(i%4===0){x=360+323*sin(ang);y=180+29*cos(ang*2+1.2*edge)+sin(i)*8}
   if(i%5===0){x=360+318*sin(ang);y=983+sin(ang*2+edge)*19}
   const pulse=peak&&heirs.has(c.bin)?max(0,1-abs((i-leader+224)%224/224-peak)*9):0;
   const fine=i%17===1;
   b.globalAlpha=clamp(.43+sin(i*257)*.16+(fine?.25:0)+pulse*.64,.17,1);
   if(f&&k===bank&&peak>0&&peak<1&&i%3===0){
    const p=w.enemy.path[min(w.enemy.end,round(peak*w.enemy.end))];
    const lift=sin(peak*PI)*.93;
    x=lerp(x,p.x+sin(i*30)*56,lift);y=lerp(y,p.y+cos(i*27)*60,lift)
   }
   const elected=heirs.get(c.bin)?.id===i;
   if(elected){b.globalAlpha=.95;glow(x,y,25,i===leader?hot:cyan,.67)}
   mote(x,y,4.3+(i%5)*1.05+(elected?10:fine?7:0)+pulse*4,k,elected||pulse>.6)
  }
  b.globalAlpha=1
 }
 function star(z,t,lit,opp,held,low){
  const hi=z.value===6,k=z.twin?cyan:hi?'#ff935a':gold;
  tr(z.x,z.y,.08*sin(t*1.9+z.id),1+.036*cos(t*3+z.id),()=>{
   const s=hi?28:z.twin?23:20;
   if(held!==undefined){
    oval(0,0,6,6,held===0?cyan:held>0?gold:hot);return
   }
   glow(0,0,s*2.25,k,.5);
   if(opp)arc(0,0,s+8,-.28,PI*1.32,hot,3.5);
   if(lit)oval(0,0,s+12,s+12,null,milk,3);
   if(z.twin){
    tr(0,0,PI/4,1,()=>{rect(-16,-16,32,32,7,'#047698',cyan,4);rect(-8,-8,16,16,3,cyan,milk,2)})
   }else{
    b.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,q=i%2?s*.57:s;b[i===0?'moveTo':'lineTo'](q*cos(a),q*sin(a))}
    b.closePath();paint(gradient(0,-s*.85,0,s,hi?'#fffcc7':'#ffffdf',hi?'#ff812f':'#ffdb3c','#ff7126'),'#fff1a1',2);
    if(hi)text('6',0,1,29,'#571435',40,1000);
    else flare(-4,-4,8,milk);
   }
  })
 }
 function sun(v,t,power,low){
  const {x,y}=v.core,frac=power/48;
  glow(x,y,146,'#fe5835',.36+frac*.48);glow(x,y,88,'#ffbd3a',.46+frac*.35);
  tr(x,y,-.32,1,()=>{
   oval(0,0,81,24,null,'#fbb85166',2);
   for(let i=0;i<48;i++){
    const a=i*T/48+t*.26;
    if(i<power){
     const X=78*cos(a),y=24*sin(a);
     const l=8+(i*15%19)*frac;
     rect(X-2.8,y-l,5.6,l,1,milk);
     if(i%3===0){poly(gold,X-4,y-l+1,X,y-l-9,X+4,y-l+1);oval(X,y-l-8,2,2,cyan)}
    }
   }
  });
  for(let k=0;k<12;k++){
   let a=k*PI/6+t*.11;const l=43+6*sin(t*2+k);
   poly('#ffb633',x+35*cos(a-.16),y+35*sin(a-.16),x+l*cos(a),y+l*sin(a),x+35*cos(a+.16),y+35*sin(a+.16))
  }
  const size=33+frac*7;
  const g=b.createRadialGradient(x-8,y-7,3,x,y,size);
  g.addColorStop(0,'#fffdce');g.addColorStop(.64,'#ffc833');g.addColorStop(1,'#ff7831');
  oval(x,y,size,size,g,'#fff2a6',3);
  tr(x,y,-.32,1,()=>{b.save();b.scale(1,.32);arc(0,0,81,.06,PI-.04,'#ffdf89',6);arc(0,0,82,.29,PI-.6,milk,2.8);b.restore()});
  arc(x,y,55,-PI/2,-PI/2+frac*T,cyan,4);
  if(power===48)for(let k=0;k<3;k++)tr(x,y,k*PI/3+t*.08,1,()=>oval(0,0,68,30,null,'#fffcd6b2',2.4))
 }
 function head(state,w,t,points,power){
  const n=w.v.index;
  const you=points[0],them=points[1];
  b.fillStyle=gradient(0,0,0,179,'#090623d0','#160b32d6','#19093400');b.fillRect(0,0,720,179);
  bot(76,94+3*cos(t*3),48,t,false,you>them?1:0,1,.12);
  bot(642,94+3*sin(t*3),49,t,true,them>you?1:0,-1,-.13);
  text(L('YOU','TOI'),189,54,21,gold,144,900);
  text('NYX',532,54,21,hot,144,900);
  text(you,189,103,66,milk,140,1000,6,true);text(them,532,103,66,milk,140,1000,6,true);
  oval(360,91,60,60,'#150a33df','#ae77ee55',2);
  for(let i=0;i<7;i++)arc(360,91,57,-PI/2+i*T/7+.06,-PI/2+(i+1)*T/7-.06,i<n?gold:i===n?milk:'#574081',7);
  text((n+1)+' / 7',360,93,27,milk,84,900)
 }
 function dotline(f,c,a,width){
  b.save();b.globalAlpha=a;b.setLineDash([3,13]);line(f.path.slice(0,f.end+1),c,width);b.restore()
 }
 function ribbon(f,d,c,low,cut){
  const a=f.path,trail=[];
  let start=max(0,d-350),q=a[0];
  for(let i=1;i<=f.end;i++){
   const p=a[i],z=(d-q.d)/(p.d-q.d);
   if(p.d>=start)trail.push(q);
   if(z<1){q={x:lerp(q.x,p.x,z),y:lerp(q.y,p.y,z),d};break}
   q=p
  }
  if(d>q.d+80)return null;
  trail.push(q);
  if(!low){line(trail,c+'23',39);line(trail,c+'50',22)}
  line(trail,c,12);line(trail,milk,4);
  if(!low)for(let i=0;i<trail.length;i+=3){const p=trail[i];flare(p.x+14*cos(i*5+d*.02),p.y,5,c)}
  return q
 }
 function burst(p,f,c,low){
  if(f<0||f>1)return;
  b.save();b.globalAlpha=(1-f)**1.45;
  if(!low)glow(p.x,p.y,100+f*46,c,.8);
  oval(p.x,p.y,32+f*56,32+f*56,null,c,6*(1-f));
  for(let i=0;i<(low?4:12);i++){const a=i*2.4,r=(58+(i%3)*23)*sqrt(f),q=at(p,a,r);
   if(i%5===0)leaf(q.x,q.y+f*f*42,.33,i*6+f*2);
   else flare(q.x,q.y+f*f*37,6+7*(1-f),i%2?c:milk,a)
  }b.restore()
 }
 function paintBoard(z){
  const {s,w,flight:f,aim,t,low}=z,tt=low?0:t;
  const v=w.v,m=f?.move||aim,k=m?.score,cut=k?.cut;
  const d=f?max(0,(f.age-.06)*925):0;
  let A=s.you,B=s.them,count=0,fall=new Map(),last=null;
  if(f)for(const e of k.events)if(d>=e.t){
   A+=e.mine;B+=e.other;count++;fall.set(e.id,e.side);last=e
  }
  const power=min(48,s.power+count,(s.links||f&&k.link&&count===k.count)?48:44);
  b.save();b.lineCap='round';b.lineJoin='round';
  back(tt,low);
  swarm(w,tt,f,low);
  head(s,w,tt,[A,B],power);
  for(const x of [39,681]){
   const grad=gradient(0,203,0,905,'#936bff00','#a974fb66','#c694ff66','#aa6bff00');
   rect(x-3,199,6,713,3,grad)
  }
  sun(v,tt,power,low);
  const twin=v.pair.map(i=>v.stars[i]);
  b.save();b.setLineDash([2,12]);line(twin,'#7affeb66',2.8);b.restore();
  const ghost=!m&&z.guide,aa=ghost||m;
  const bb=w.enemy;
  function showPaths(){
   if(aa&&aa.score.cut){
    const i=aa.score.cut.i;
    for(const [a,c,other] of [[bb,hot,gold],[aa.shot,gold,hot]]){
     b.save();b.setLineDash([3,13]);
     line(a.path.slice(0,i+1),c,5);
     line(a.path.slice(i,a.end+1),other,5);b.restore()
    }
   }else{
    dotline(bb,hot,.88,4.5);
    if(aa)dotline(aa.shot,gold,1,5)
   }
   if(aa&&!f){
    const p=aa.shot,flash=tt*1.03%1;
    const seg=p.path.slice(0,p.end+1);
    line(seg,gold+'26',12);
    if(!low){
     const pt=seg[floor(flash*(seg.length-1))];
     glow(pt.x,pt.y,31,gold);flare(pt.x,pt.y,12,milk)
    }
   }
  }
  b.save();b.globalAlpha=f?.48:1;showPaths();b.restore();
  for(const z of v.stars){
   const i=z.id,prev=aa?.score.events.find(e=>e.id===i);
   star(z,tt,!!prev&&prev.mine>0,!!(prev?prev.other>0:isFinite(bb.times[i])),fall.get(i),low)
  }
  // The knot is the point at which custody of the beams changes.
  const joint=aa?.score.cut;
  if(joint&&(!f||d<joint.bt+90)){
   const q=joint;
   glow(q.x,q.y,51,cyan,.75);
   oval(q.x,q.y,20,20,ink,cyan,3);
   text('⇄',q.x,q.y+1,28,cyan,34,900)
  }
  if(!f){
   const p=aa?.shot.aim;
   if(p){
    const a=tt*2,r=38+3*sin(tt*4);
    for(let k=0;k<4;k++)arc(p.x,p.y,r,a+k*PI/2,a+k*PI/2+PI*.33,gold,5);
    if(!aim)oval(p.x,p.y,46+7*sin(tt*4),46+7*sin(tt*4),null,'#fff9ce9f',2);
    if(!aim&&s.rounds.length&&s.rounds.at(-1).better){
     const z=s.rounds.at(-1),n=clamp(p.x,91,629),y=p.y<334?p.y+74:p.y-72;
     rect(n-73,y-20,146,40,20,ink,hot,2.4);
     text('#'+(z.leader+1)+'  '+z.previous+'→'+z.enemy.raw,n,y,21,milk,129);
     mote(p.x+38*cos(a),p.y+38*sin(a),17,z.enemy.family,true)
    }
    if(aim){
     const label=aa.score.link?L('LINK','LIEN'):joint?L('SWAP','ÉCHANGE'):'+'+aa.score.you;
     const y=p.y<300?p.y+73:p.y-75;
     const x=clamp(p.x,84,636);
     rect(x-67,y-22,134,44,22,ink,aa.score.link||joint?cyan:gold,2.4);
     text(label,x,y,24,aa.score.link||joint?cyan:gold,116)
    }
   }
   const botAngle=aa?clamp((aa.shot.aim.x-360)/335,-1,1):sin(tt*1.7)*.34;
   glow(360,933,128,'#f99732',.5);
   bot(360+botAngle*13,932+cos(tt*4)*4,62,tt,false,aim&&k.you>k.them?1:0,botAngle,.19*botAngle);
  }else{
   for(const [shot,c,opp] of [[bb,hot,true],[m.shot,gold,false]]){
    let swapped=cut&&d>=(opp?cut.bt:cut.at);
    const color=swapped?(opp?gold:hot):c;
    const p=ribbon(shot,d,color,low);
    if(p){
     const i=min(shot.end,max(1,round((935-p.y)/10)));
     const tilt=clamp((shot.path[i].x-shot.path[i-1].x)/17,-1,1);
     glow(p.x,p.y,60,color);bot(p.x,p.y,36,tt,swapped?!opp:opp,swapped?1:0,tilt,.33*tilt)
    }
    if(!low)for(let j=0;j<10;j++){
     const v=shot.path.find(p=>p.d>=d-56-j*22);
     if(v&&d>80+j*22&&v.d<shot.path[shot.end].d)mote(v.x+21*sin(j*2.7+d/40),v.y,10-j*.4,color===gold?0:2,true)
    }
   }
   for(const e of k.events){
    const age=(d-e.t)/500;
    if(age<0||age>1)continue;
    const z=v.stars[e.id],c=e.side===0?cyan:e.side>0?gold:hot;
    burst(z,age,c,low);
    b.save();b.globalAlpha=clamp(1.55-age*1.6,0,1);
    text(e.side===0?'+'+e.mine+' / +'+e.other:'+'+max(e.mine,e.other),z.x,z.y-24-46*age,40,c,128,1000,7,true);b.restore()
   }
   if(cut&&d>cut.at&&d<cut.at+440){
    const p=(d-cut.at)/440;
    burst(cut,p,cyan,low);
    text(L('SWAP!','ÉCHANGE !'),clamp(cut.x,160,560),cut.y-20-36*p,43,cyan,298,950,9,true)
   }
   if(k.link&&d>960){burst(v.core,(d-960)/780,cyan,low)}
  }
  const center=1036;
  const mv=f||aim;
  const prior=s.rounds.at(-1);
  let caption,sub;
  if(f){
   const learned=prior?.better&&m.aim.x===w.hint?.x&&m.aim.y===w.hint?.y;
   caption=learned&&d<935?L('You flew Nyx’s line','Tu suis le tracé de Nyx'):k.link&&d>1020?L('SOLAR LINK','LIEN SOLAIRE'):m.better&&d>935?L('NYX FOUND A NEW LINE','NYX A TROUVÉ UNE VOIE'):cut&&d>cut.at?L('SWAPPED TRAILS','TRACÉS ÉCHANGÉS'):L('STAR RUSH','ENVOL');
   sub='+'+(A-s.you)+'    /    +'+(B-s.them)
  }else if(aim){
   caption=k.cut?L('Release to swap paths','Relâche pour échanger'):k.link?L('Release to link','Relâche pour créer un lien'):L('Lift to launch','Relâche pour décoller');
   sub=L('You  +','Toi  +')+k.you+'     /     Nyx  +'+k.them
  }else if(z.replay){
   caption=L('Flight replay','Reprise du vol');sub=L('Recorded moves','Coups enregistrés')
  }else if(!s.rounds.length){
   caption=z.friend?L('Race their swarm','Défie leur essaim'):L('Touch a star','Touche une étoile');
   sub=L('Drag to bend light. Lift to fly.','Glisse pour courber la lumière. Relâche.')
  }else{
   const relay=prior?.score.link;
   caption=prior?.better?L('Steal Nyx’s move','Vole le coup de Nyx'):relay?L('Twin link! Longer range','Duo ! Portée accrue'):prior?.taught?L('Nyx copied you!','Nyx t’imite !'):L('Steal the pink trail','Vole le tracé rose');
   sub=prior?.better?L('Same move, new sky. Aim at the ring.','Même coup, autre ciel. Vise le cercle.'):(!relay&&!prior?.taught||prior?.score.cut)?L('Cross just ahead of Nyx. Look for ⇄.','Croise juste avant Nyx. Cherche ⇄.'):!s.links?L('Take one ◆ each to build a relay.','Visez chacun un ◆ pour créer un relais.'):L('The sun grows with every catch.','Chaque prise alimente le soleil.')
  }
  b.fillStyle=gradient(0,986,0,1216,'#0d052100','#0e0622df','#120722cc');b.fillRect(0,982,720,234);
  text(caption,360,center,39,mv&&k.link?cyan:milk,654,950,7,true);
  text(sub,360,center+45,24,mv?gold:'#e5d5ff',654,750,4);
  if(z.energy){
   const done=clamp(power/48,0,1);
   rect(141,1121,438,8,4,'#8c69b758');if(done>0)rect(141,1121,438*done,8,4,cyan);
   text(L('STAR','SOLEIL')+'   '+power+' / 48',360,1158,17,cyan,244)
  }
  b.restore()
 }

 function finale(s,t,low,friend){
  const p=G.capacity(s),win=s.you>s.them,eq=s.you===s.them;
  if(low)t=0;
  b.save();b.lineCap='round';b.lineJoin='round';back(t,low);
  const center={x:360,y:315};
  glow(360,311,335,p===48?orange:'#6c35f7',.77);
  text(L('THE SINGULARITY','LA SINGULARITÉ')+'    /    VII',360,63,22,gold,580,850);
  const r=160;
  for(let k=0;k<224;k++){
   const a=T*k/224+t*.125,q=at(center,a,r+17*sin(k*3));
   mote(q.x,q.y,4+(k%5),s.rounds[k%7].enemy.family,k%11===0)
  }
  tr(360,315,0,1.93,()=>sun({core:{x:0,y:0}},t,p,low));
  for(let i=0;i<7;i++){
   const m=s.rounds[i],a=i/7*T-PI/2,pt=at(center,a,201);
   glow(pt.x,pt.y,31,m.score.you>m.score.them?gold:hot,.6);
   if(m.score.link)flare(pt.x,pt.y,23,cyan);
   else oval(pt.x,pt.y,10,10,m.score.you===m.score.them?milk:m.score.you>m.score.them?gold:hot)
  }
  bot(137,337+sin(t*3)*5,77,t,false,win?1:0,.55,.22);
  bot(590,328+cos(t*3)*5,76,t,true,win?0:1,-.6,-.27);
  b.fillStyle=gradient(0,410,0,760,'#12092500','#100729f7','#100729fa');b.fillRect(0,410,720,820);
  text(s.you+'    –    '+s.them,360,522,79,milk,556,900,9,true);
  text(win?L('You outran Nyx','Tu as devancé Nyx'):eq?L('Perfect tie','Égalité parfaite'):L('Nyx wins','Nyx gagne'),360,593,44,win?gold:milk,660,900,6,true);
  
  const next=friend?L('Friend’s score','Score de ton ami')+'   '+friend.you+' – '+friend.them:
   p===48?L('Star online  ·  Twin relays  ','Étoile active  ·  Relais doubles  ')+s.links:
   !s.links?L('Next time, claim one ◆ each.','Prochain défi, un ◆ chacun.'):
   L('Catches to light the star  ','Prises pour allumer l’étoile  ')+(48-p);
  text(next,360,646,26,cyan,655,800);
  b.restore()
 }
 return {finale,paint:paintBoard,bot,leaf,glow,text,rect,oval,flare,line,back,sun,burst,head,swarm}
}
if(typeof module!=='undefined')module.exports=Light;
