// All actors, leaves, architectures and effects below are drawn procedurally.
function Atelier(ctx,Orbit){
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

 function bot(x,y,size,t,enemy=false,happy=false,lean=0){
  const shell=enemy?'#562268':'#fff6de',lit=enemy?'#ff429c':'#53fff3',trim=enemy?'#d4468f':'#ffc051';
  glow(x,y,size*1.9,enemy?'#ac1a8a':'#ff9840');
  obj(x,y,size/46,lean,()=>{
   oval(0,27,25,11,'#180c36','#201038',3);
   oval(0,30,17,6,lit);
   for(const k of [-1,1]){
    oval(k*39,0,10,16,trim,'#210c2c',3);oval(k*41,1,5,9,'#501339',cream,1.4)
   }
   oval(0,0,43,36,blend(0,-37,5,34,...(enemy?['#fa7de1','#5a216f','#331346','#140d27','#ab225a']:['#ffffff','#fff9dc','#ffdfad','#b39bd7','#fbaf48'])),'#1c0a34',3);
   oval(0,-1,41,34,null,enemy?'#fb76e9':'#fffbcc',1.5);
   oval(0,-34,11,5,trim,'#320b37',2);
   const spread=.56+sin(t*5)*.07;
   if(enemy){
    for(const sign of [-1,1])obj(0,-36,1,sign*spread,()=>{
     b.beginPath();b.moveTo(0,0);b.quadraticCurveTo(19,-24,0,-36);b.quadraticCurveTo(-15,-21,0,0);
     b.fillStyle=blend(0,-4,0,-34,'#22c19e','#cdff72');b.fill();b.strokeStyle='#cbffdd';b.lineWidth=1.3;b.stroke()
    });
   }else for(const k of [-1,1])fan(0,-35,1.3,k*spread,trim);
   oval(0,0,36,25,trim,'#2b1137',2);
   oval(0,0,33.5,22.5,blend(-3,-21,4,22,'#6a2264','#140d31','#0a061e','#38204c'));
   oval(-12,-14,10,2.2,'#ffffff40');
   for(const k of [-1,1]){
    obj(k*13,-2,1,enemy?-k*.38:0,()=>{
     if(!happy&&t%4.9<4.74){
      oval(0,0,5.4,10,lit);oval(-1.6,-4,1.4,2.7,'white');
     }else{b.beginPath();b.moveTo(-5,2);b.quadraticCurveTo(0,happy?-9:4,5,2);b.strokeStyle=lit;b.lineWidth=4;b.stroke()}
    });
    if(!enemy)oval(k*22,8,4.1,2.1,'#ff7978');
    const h=happy?-9:15+sin(4*t+k)*3;
    oval(39*k,h,10.7,11.8,shell,'#271032',2.4);
    oval(39*k+2,h-4,5,3.2,enemy?'#f59cee':'white')
   }
   b.beginPath();b.moveTo(-4,8);b.quadraticCurveTo(0,happy?17:12,5,enemy?5:8);b.lineWidth=1.8;b.strokeStyle=happy?'#ff93ad':lit;b.stroke()
  })
 }
 return {obj,line,shape,oval,blend,glow,star,fan,bot,gold,cream,mint,rose,violet}
}

function Illustrator(b,D,hero,sky,L){
 const S=Swarm(D);
 const {sin,cos,PI,max,min,ceil,floor,round}=Math;
 const {TAU:T,dist,at,list,random,bound}=D,{obj,line,shape,oval,blend,glow,star,fan,bot,gold,cream,mint,rose,violet}=Atelier(b,{T,pt:at,list,rng:random});
 const night='#140929',hot='#ff418d',light='#fffdf2',cyan='#5afff4',mag='#dd47ff';
 const rng=random(8051),dust=list(74,()=>({x:rng()*720,y:rng()*1120,s:rng()*2.2+.9,t:rng()*7})); 
 function text(s,x,y,size=25,c=cream,w=600,angle=0,stroke=0){
  b.save();b.translate(x,y);b.rotate(angle);
  b.textAlign='center';b.textBaseline='middle';b.font='1000 '+size+'px system-ui, sans-serif';
  if(stroke){b.lineWidth=stroke;b.strokeStyle=night;b.strokeText(s,0,0,w)}
  b.fillStyle=c;b.fillText(s,0,0,w);b.restore()
 }
 function ovalLabel(s,x,y,c,w=238,h=46){
  b.beginPath();b.roundRect(x-w/2,y-h/2,w,h,22);b.fillStyle=c;b.fill();text(s,x,y,22,night,w-23)
 }
 function streak(p,c,w,low=false){
  if(p.length<2)return;
  if(!low){line(p,c+'25',w*3.6);line(p,c+'45',w*2)}
  line(p,c,w);line(p,light,w*.35)
 }
 function dash(p,c,w=2,on=5,off=8,closed=false){
  b.save();b.setLineDash([on,off]);line(p,c,w,closed);b.restore()
 }
 function gem(v,t,sel=false,aim=false){
  const crown=v.crown,r=crown?30:21,f=(v.id||0)*.8,scale=r*(1+.051*sin(t*3.8+f));
  const c=crown?cyan:gold;
  glow(v.x,v.y,r*(sel?3.4:2.18),sel?'#ffe74a':crown?'#07ffe5':'#fa8215');
  obj(v.x,v.y,scale/20,sin(t*1.8+f)*.15,()=>{
   if(sel||aim)oval(0,0,26,26,null,sel?light:'#ff90c4',2);
   const points=[];
   for(let i=0;i<10;i++){const a=-PI/2+i*T/10,r=i%2?11:21;points.push(cos(a)*r,sin(a)*r)}
   b.save();b.translate(0,3);shape(crown?'#094f99':'#ba370d',...points);b.restore();
   shape(crown?'#52ffdd':'#ffbf24',...points);b.strokeStyle=crown?'#dafffc':'#ffe887';b.lineWidth=2;b.stroke();
   shape(crown?'#eeffff':'#fffba9',-19,-6,-6,-7,0,-20,4,-7,17,-6,0,1);
   if(crown){star(0,0,8,light,t*.25);star(15,-16,4,light)}
   else{oval(-4,2,1.4,3,'#94420e');oval(4,2,1.4,3,'#94420e')}
  })
 }
 function thorn(v,t){
  glow(v.x,v.y,50,'#f42776');
  obj(v.x,v.y,1,t*.4,()=>{
   const pts=[];for(let i=0;i<16;i++){const a=i*T/16,r=i%2?16:27;pts.push(cos(a)*r,sin(a)*r)}
   shape('#d31862',...pts);b.strokeStyle='#ff7797';b.lineWidth=2.5;b.stroke()
  });
  oval(v.x,v.y,15,15,'#360825');
  for(const j of [-1,1])line([{x:v.x-5,y:v.y-5*j},{x:v.x+5,y:v.y+5*j}],'#ffe4e9',3.4)
 }
 function back(t,phase,reduced){
  b.fillStyle='#150b30';b.fillRect(0,0,720,1120);
  if(sky.complete&&sky.naturalWidth)b.drawImage(sky,0,0,720,1120);
  b.fillStyle=blend(0,0,0,1120,'#090425e3','#24104755',phase?'#6d07316b':'#3c19513a','#140a35dc');b.fillRect(0,0,720,1120);
  if(phase)glow(360,522,555,'#751678');
  for(const v of dust){
   const y=(v.y+1120-t*4*v.s%1120)%1120;
   if(v.s>2.4)star(v.x,y,2.6+sin(t+v.t)*.7,'#ffdfba99');
   else oval(v.x,y,v.s*.67,v.s*.67,'#e5d4ff88')
  }
  if(!reduced)for(let i=0;i<9;i++){
   const x=i%2?687:36,y=(i*293+t*52)%1250-45;
   fan(x+sin(t+i)*23,y,.4+.19*sin(t+i),t+i,'#fcaa41')
  }
 }
 function title(s,x,y,size,w,c){
  for(const [offset,col] of [[10,'#481351'],[5,'#c52a62'],[0,c]])text(s,x,y+offset,size,col,w,-.047,offset===10?16:0)
 }
 function intro(v){
  const {t,low,drag,friend}=v,m=low?0:t;
  back(m,false,low);
  if(hero.complete&&hero.naturalWidth){
   b.save();b.beginPath();b.rect(0,0,720,427);b.clip();
   const z=1+sin(m*.78)*.018;
   b.drawImage(hero,360-375*z,202-211*z,750*z,422*z);
   b.fillStyle=blend(0,197,0,425,'#13073200','#1506290f','#180734ca','#10082e');b.fillRect(0,196,720,235);b.restore()
  }
  title(L('BEAT MY ECHO','DÉFIE MON ÉCHO'),360,342,81,653,cream);
  ovalLabel(friend?L('A FRIEND SENT A RIVAL','UN RIVAL POUR TOI'):L('24 SECOND DUEL','DUEL DE 24 SECONDES'),360,419,mint,332,43);
  const h={x:360,y:640};
  glow(h.x,h.y,231,'#6d2ede');
  const path=list(73,i=>at(h,i*T/72,137));
  dash(path,'#ffdc8099',4,3,13);
  for(let i=0;i<4;i++){const p=path[i*18];star(p.x,p.y,7,gold,PI/4)}
  const p=v.drag,z=p&&D.inspect(p,D.intro(),[]);
  for(const a of D.intro())gem({...a,y:a.y+154},m,z?.hit.includes(a)||z?.hit.some(n=>a.id===n.id));
  if(!p){
   const k=low?.51:(t*.35+.07)%1,trail=list(26,i=>at(h,PI*.86+(k-.31+i*.31/25)*T,137));
   streak(trail,gold,9,low);
   const q=trail.at(-1);bot(q.x,q.y,56,m,false,false,.17*sin(t*3));
   if(friend)bot(538,522,33,m,true,false,.28)
  }else{b.save();b.translate(0,154);drawPath(p,z,m,low);b.restore()}
  text(L('Circle the stars','Entoure les étoiles'),360,872,47,light,640,0,8);
  text(friend?L('Can you beat the Echo you received?','Peux-tu battre l’Écho reçu?'):L('Outscore the rival you create.','Bats le rival que tu crées.'),360,928,25,'#efdcff',638);
  text(v.tip||L('Draw anywhere around them. Lift to close.','Trace une boucle. Lève le doigt pour la fermer.'),360,982,23,v.tip?rose:gold,646,0,4);
 }
 function drawPath(p,z,t,low){
  if(p.length>1){
   const col=z?.mine||z?.len>D.limit?hot:gold;
   b.beginPath();b.moveTo(p[0].x,p[0].y);for(let i=1;i<p.length;i++)b.lineTo(p[i].x,p[i].y);
   b.closePath();b.fillStyle=col+(z?.hit.length?'2b':'0f');b.fill('evenodd');
   dash([p.at(-1),p[0]],col,3,7,9);
   streak(p,col,11,low);
   oval(p[0].x,p[0].y,8,8,night,light,3)
  }
  const q=p.at(-1);bot(q.x,q.y,32,t,false,!z?.error,.19);
  if(z&&z.len>D.limit*.70){
   b.beginPath();b.arc(q.x,q.y,41,-PI/2,-PI/2+T*min(1,z.len/D.limit));
   b.strokeStyle=z.len>D.limit?hot:gold;b.lineWidth=5;b.stroke()
  }
 }
 function header(s,t){
  const alive=max(0,D.seconds-s.t),late=alive<=6;
  b.fillStyle=blend(0,0,0,162,'#130b2eff','#130934ad','#110b3100');b.fillRect(0,0,720,162);
  bot(71,85,47,t,false,s.me>s.them,.13);bot(649,85,47,t,true,s.them>s.me,-.13);
  text(L('YOU','TOI'),189,42,23,gold,128);
  text(L('ECHO','ÉCHO'),532,42,23,rose,123);
  text(''+s.me,189,93,66,light,153);text(''+s.them,531,93,66,light,153);
  glow(360,84,88,late?'#e31e69':'#9343db');
  oval(360,84,53,53,night,'#6e4581',5);
  b.beginPath();b.arc(360,84,53,-PI/2,-PI/2+T*alive/D.seconds);b.strokeStyle=late?hot:mint;b.lineWidth=6;b.stroke();
  text(''+ceil(alive),360,84,50,late?rose:light,91);
  if(late)ovalLabel('×2',360,149,gold,80,33);
  else if(s.streak>=2&&s.t-s.last<2.7)text(L('CHAIN ','SÉRIE ')+s.streak,176,143,20,gold,175)
 }
 function match(v){
  const {s,t,low}=v,m=low?0:t,late=s.t>=18;
  back(m,late,low);header(s,m);
  b.save();b.translate(0,154);
  const p=v.drag,check=p&&D.inspect(p,s.visible,s.traps),cues=[];
  // The flat end of each violet crescent closes on a real, contested catch.
  const shadow=s.reply||s.encore?.shadow;
  if(shadow){
   const index=s.cursor||0;
   for(let i=index+3;i>=index;i--){
    const cue=shadow[i];if(!cue)continue;
    const dt=cue.time-s.t;
    if(dt>1.25||dt<0)continue;
    const f=bound(1-dt/1.25,0,1),front=i===index;
    b.save();b.globalAlpha=front?1:.25+f*.33;
    if(front){
     dash(cue.p,'#f1baff',4,4,10,true);
     const piece=cue.p.slice(0,1+floor(f*(cue.p.length-1)));
     streak(piece,'#bb83ff',6,low)
    }
    const c=cue.c;
    b.beginPath();b.arc(c.x,c.y,45,-PI/2,-PI/2+T*f);
    b.strokeStyle='#edb3ff';b.lineWidth=6;b.stroke();
    text('»',c.x,c.y-1,38,'#f1c6ff',52,0,5);b.restore()
   }
  }
  for(const a of [s.ai,s.wing]){
   if(!a)continue;
   const f=bound((s.t-a.start)/(a.end-a.start),0,1),k=f*(a.p.length-1),soon=a.end-s.t<=.6,c=soon?cyan:a.borrowed?gold:hot;
   const pts=a.p.slice(0,floor(k)+1);
   const u=pts.at(-1),w=a.p[(floor(k)+1)%a.p.length],tip={x:u.x+(w.x-u.x)*(k%1),y:u.y+(w.y-u.y)*(k%1)};
   pts.push(tip);
   b.beginPath();b.moveTo(a.p[0].x,a.p[0].y);for(const q of a.p)b.lineTo(q.x,q.y);
   b.closePath();b.fillStyle=soon?'#32ecec31':a.borrowed?'#ffcc3823':'#f5269625';b.fill();
   dash(a.p,c,3,7,9,true);streak(pts,c,7,low);
   if(a.borrowed){
    const cx=bound(a.c.x,126,594),y=a.c.y<140?a.c.y+105:a.c.y-100;
    const contested=s.traps.some(q=>D.has(a.p,q));
    ovalLabel(soon?(contested?L('STEAL!','VOLE!'):L('TAKE ALL!','PRENDS TOUT!')):L('YOUR LOOP','TA BOUCLE'),cx,bound(y,38,760),soon?mint:gold,197,38)
   }else if(soon)ovalLabel(L('STEAL!','VOLE!'),a.c.x,max(32,a.c.y-108),mint,104,34);
   cues.push({tip,c})
  }
  for(const q of s.visible)gem(q,m,check?.hit.includes(q),[s.ai,s.wing].some(a=>a?.ids.includes(q.id)));
  for(const q of s.traps)thorn(q,m);
  for(const q of cues)bot(q.tip.x,q.tip.y,32,m,true,false,-.25);
  if(v.pick>=0&&!p){
   const n=s.nodes[v.pick];
   dash(list(36,i=>at(n,T*i/36,101)),light,4,9,8,true);
   text(''+(v.pick+1),n.x,n.y,24,light,66,0,4)
  }
  for(const e of s.events){
   let f=(s.t-e.t)/.82;if(f<0||f>1)continue;
   const bad=!e.points,enemy=e.k==='echo',flash=e.k==='steal',color=e.k==='shade'?violet:e.k==='turn'?cyan:enemy?rose:bad?hot:flash?cyan:gold;
   b.save();b.globalAlpha=bound(1.47-f*1.53,0,1);
   if(e.path&&f<.40){b.globalAlpha=1-f*2.5;streak(e.path.concat(e.path[0]),color,7,low);b.globalAlpha=1}
   if(e.points&&!low&&e.k!=='shade'){
    for(let i=0;i<16;i++){
     const a=i*2.4,r=(i%5*21+42)*Math.sqrt(f),q=at(e,a,r);star(q.x,q.y+f*f*26,(1-f)*9,i%2?cream:color,t+i)
    }
   }
   const x=bound(e.x,94,626),y=bound(e.y-26-(low?0:f*81),39,760);
   if(e.k==='redirect')text(L('REROUTE','DÉTOUR'),x,y+40,21,rose,132,0,5);
   else if(e.points)text((flash?L('SNATCH ','VOL '):'')+'+'+e.points,x,y,flash?41:39,color,flash?226:147,-.09,9);
   else if(e.k!=='twin'&&e.k!=='evade'&&e.k!=='turn')text(failure(e.k),x,y,29,light,212,0,6);
   b.restore();
  }
  if(p)drawPath(p,check,m,low);
  else if(v.focus&&s.t-v.focus.at<.9){const q=v.focus;bot(q.x,q.y,34,m,false,q.ok,.17)}
  b.restore();
  if((!s.returning&&s.t<1.15)||!shadow&&s.t>=11&&s.t<12||s.t>=18&&s.t<18.88){
   const msg=s.t<1.15?L('IT’S ALIVE!','IL EST VIVANT!'):s.t<12?L('IT SPLIT!','DEUX ÉCHOS!'):L('DOUBLE!','LE DOUBLE!');
   title(msg,360,559,56,445,s.t>=18?gold:mint)
  }
  const borrow=s.ai?.borrowed;
  const recall=s.readAt&&s.t<s.readAt+1.5;
  if(recall)ovalLabel(L('I KNOW THIS MOVE','JE CONNAIS CE COUP'),360,159,violet,282,36);
  const notice=recall?L('Change direction to fool your shadow.','Change de sens pour tromper ton ombre.'):v.tip||(shadow&&s.t<2.2?L('Beat the violet trail to the stars.','Devance le tracé violet.'): borrow?L('Catch one on mint to turn your loop.','Au vert, récupère ta boucle en un coup.'):shadow&&!late?L('Beat the violet trail to the stars.','Prends les étoiles avant le tracé violet.'):late?L('Last light   ×2','Dernière lueur   ×2'):s.t<5?L('Loop more stars than Echo. Avoid ×.','Prends plus d’étoiles qu’Écho. Évite les ×.'):L('Steal when the pink ring turns mint.','Quand le rose vire au vert, vole les étoiles.'));
  text(notice,360,978,25,v.tip?rose:late?gold:light,656,0,5);
  if(s.best&&!p){
   let split=0;
   for(const a of s.best.splits){if(a.t>round(s.t*100))break;split=a.sum}
   const lead=s.me-split;
   const lbl=L('Best  ','Record  ')+s.best.score+L('    ·    Pace gap  ','    ·    Écart à cet instant  ')+(lead>0?'+':'')+lead;
   text(lbl,360,1019,21,lead>0?mint:cream,572)
  }
  if(p){let q=bound(check.len/D.limit,0,1);line([{x:149,y:1010},{x:571,y:1010}],'#221233',9);line([{x:149,y:1010},{x:149+q*422,y:1010}],q>=1?hot:gold,7)}
 }
 function failure(k){return ({short:L('Keep going','Continue'),empty:L('Miss','Raté'),long:L('Too wide','Trop large'),trap:L('Ouch!','Aïe!')})[k]||''}
 function stamp(v){
  const g=v.s.genes,win=v.s.me>v.s.them;
  back(0,false,true);
  if(hero.complete&&hero.naturalWidth)b.drawImage(hero,0,0,720,405);
  title(L('BEAT MY ECHO','DÉFIE MON ÉCHO'),360,406,79,662,cream);
  text(L('YOU','TOI'),180,532,34,gold);text(L('ECHO','ÉCHO'),540,532,34,rose);
  text(String(v.s.me),180,626,113,gold,297,-.06,8);text(String(v.s.them),540,626,113,rose,297,.06,8);text('VS',360,620,42,light);
  const q={x:360,y:801};glow(q.x,q.y,154,mag);line(D.outline(g,q,99),mint,4,true);bot(q.x,q.y,65,1.3,true,!win,-.14);
  text(v.name,360,954,42,light,619);text(L('Can you beat the rival I trained?','Peux-tu battre mon rival?'),360,1017,32,mint,630);
  text('montrealai.github.io  /  Infinite Evolution Arcade',360,1080,21,cream,660)
 }
 function garden(v){
  const {u,low,drag:p}=v,{C}=S,t=low?0:u.t,share=u.built/u.capacity,
   f=u.flight,q=f?f.q:S.sky(u),m=p?S.sample(p,q):f?.m,
   age=u.done?5:share>=.32?4:share>=.046?3:u.lab+u.works>=5||u.gen>=5?2:u.gen?1:0;
  const ages=L(['FIRST LIGHT','GARDEN','LABORATORY','CITY','DYSON SWARM','TYPE II'],['LUEUR','JARDIN','LABORATOIRE','CITÉ','ESSAIM DE DYSON','TYPE II']);
  back(t,false,low);
  b.fillStyle=blend(0,0,0,181,'#100420','#16082796','#23063300');b.fillRect(0,0,720,181);
  const pct=share===1?'100':(share*100).toFixed(share<.1?2:1).replace('.',L('.',','));
  text(ages[age],360,56,38,gold,423,0,6);
  text(pct+' % '+L('of starlight','de la lumière'),360,107,26,cream,446);
  bot(76,95,47,t,false,true,-.15);bot(644,95,47,t,true,true,.15);
  line([{x:124,y:143},{x:596,y:143}],'#4b3468',8);
  line([{x:124,y:143},{x:124+472*share,y:143}],gold,9);
  b.save();b.translate(0,154);
  const x=C.x,y=C.y,r=77+share*15;
  if(!low)for(let i=0;i<42;i++){
   const a=i*T/42+.008*t,p1=at(C,a,r*.85),p2=at(C,a+.07,153+46*cos(t*.89+i*13));
   line([p1,p2],i%2?'#ffd45026':'#fc56aa3c',7+i%11)
  }
  glow(x,y,290+share*96,'#ff821d');glow(x,y,170+share*60,'#ffe22f');
  oval(x,y,r+7,r+7,'#ff7126','#ffbf39',6);
  const sun=b.createRadialGradient(x-21,y-25,0,x,y,r+4);
  ['#fffde2','#fff194','#ffb52c','#ff7024'].forEach((c,i)=>sun.addColorStop(i/3,c));
  oval(x,y,r,r,sun,'#fff3a0',4);
  for(let i=0;i<42;i++){
   const a=t*.18+i*2.4,z=at(C,a,r*.89*Math.sqrt((i+1)/43));
   oval(z.x,z.y,3+i%7,2+i%3,'#fff8d459')
  }
  // Oblique orbital strings expand with real collector deployment.
  for(let i=0;i<min(9,ceil(share*8)+1);i++){
   obj(x,y,1,i*2.399+.25,()=>{
    const a=115+6*i;
    oval(0,0,a,a*.43,null,'#fff7c17a',1.7);
    const count=min(32,ceil(u.built/16/(i+1)));
    for(let j=0;j<count;j++){
     const w=j*T/max(1,count)+t*(.44+.17*(i%3))*(i%2?-1:1);
     const sx=cos(w)*a,sy=sin(w)*a*.43;
     if(sin(w)<0&&Math.hypot(sx,sy)<r-5)continue;
     obj(sx,sy,1,w+.3,()=>{b.fillStyle=i%2?'#76fffb':'#ffdf70';b.fillRect(-5,-3,10,6);b.fillStyle='#341765';b.fillRect(-3,-2,6,4)})
    }
   })
  }
  if(!u.done){
   dash(list(85,i=>at(C,i*T/85,214)),'#ffde936c',2,4,11,true);
   if(!p&&!f&&u.guide){
    const a=q.jewels[6].a;
    const k=low?1:(t*.57)%1;
    const guide=list(37,i=>at(C,a+2.45*i/36,214));
    dash(guide,gold,6,3,14);
    streak(guide.slice(0,1+floor(36*k)),gold,7,low);
    const h=guide[floor(36*k)];bot(h.x,h.y,31,t,false,true,.2)
   }
   for(const a of q.jewels)gem({...a,crown:a.blue,id:a.i},t,m?.hits.some(z=>a.i===z.i));
   for(const a of q.hazards)thorn(a,t);
   if(p){
    const col=m.error==='hot'||m.error==='burn'||m.error==='leave'?rose:gold;
    streak(p,col,9,low);const h=p.at(-1);bot(h.x,h.y,27,t,false,!m.error,-.12)
   }
   if(f){
    const frac=bound((u.t-f.start)/(f.end-f.start),0,1),part=f.plan.path.slice(0,1+floor(frac*41));
    streak(f.p,gold,9,low);dash(f.plan.path,mint,3);streak(part,mint,9,low);
    const h=part.at(-1),j=f.plan.joint;bot(h.x,h.y,32,t,!j||part.length<=j,true,.2);if(j){const w=f.plan.path[j];star(w.x,w.y,20,mint,t);bot(w.x,w.y,23,t,part.length>j,true,-.27)}
    const z=f.p[0];bot(z.x,z.y,26,t,false,true,-.2)
   }
   if(v.pick>=0&&!p&&!f){
    const h=q.jewels[v.pick];oval(h.x,h.y,43,43,null,light,3)
   }
  }else{
   for(let i=0;i<14;i++){const a=i*2.4+.21*t,z=at(C,a,212+50*sin(i*12.1+t*.2));bot(z.x,z.y,i?16:41,t,!(i%3),true,.19*cos(a))}
  }
  if(u.last&&u.t-u.last.t<1.23&&!p&&!f){
   const a=(u.t-u.last.t)/1.23;
   b.save();b.globalAlpha=1-a*a;
   const circuit=u.last.p.concat(u.last.plan.path);
   streak(circuit,mint,(1-a)*10,low);
   if(!low)for(let j=0;j<32;j++){
    const point=at(C,j*2.4,120+217*a*(.56+.44*cos(j)*cos(j)));star(point.x,point.y,7*(1-a),j%2?mint:gold,j)
   }
   text('+'+u.last.built,x,y-32*a,51,cream,300,-.05,9);b.restore()
  }
  // A skyline grows out of the player's first ginkgo garden.
  for(let i=0;i<min(36,4+ceil(Math.sqrt(u.built)*1.8));i++){
   const px=360+(i%2?-1:1)*floor((i+1)/2)*19,py=788-24*cos(px*.009),h=(9+(i*19)%36)*(1+min(1,share*4));
   if(i<5||age<2)fan(px,py,h/21,.18*sin(t+i));
   else{b.fillStyle=blend(px,py-h,px+11,py,'#fff7c8','#c796fe','#5b3081');b.fillRect(px-6,py-h,13,h);
    oval(px+.5,py-h,6.6,6.6,'#ffe7ba');b.fillStyle='#6a3197';
    for(let j=6;j<h-3;j+=10)b.fillRect(px-3,py-h+j,7,5);
    if(i%4===1)star(px,py-h-9,5,mint,t)
   }
  }
  b.restore();
  const msg={arc:L('Sweep through two stars','Relie deux étoiles'),hot:L('Stay outside the sun','Contourne le soleil'),leave:L('Leave half for Echo','Laisse la moitié à Écho'),burn:L('Fly around the red ×','Contourne les × rouges'),aim:L('Touch the stars this time','Touche les étoiles'),route:L('No way back! Try another arc','Retour bloqué! Change de côté')};
  let cue=u.done?L('A star for your civilization','Une étoile pour ta civilisation'):u.until>u.t&&u.fail?msg[u.fail]:f?f.plan.joint?L('They invented a relay!','Un relais vient de naître!'):L('Echo is closing your orbit','Écho termine ton orbite'):!u.gen?L('Draw half. Echo flies the rest.','Trace un arc. Écho le ferme.'):u.last&&u.t-u.last.t<1.6&&u.last.upgrade?u.last.research?L('More paths to search!','Plus de routes à explorer!'):L('Faster construction!','Construction accélérée!'):L('Start on gold to build. Mint to learn.','Départ or pour bâtir, vert pour apprendre.');
  text(cue,360,979,27,u.until>u.t&&u.fail?rose:light,649,0,6);
  text(L('Forge ','Forge ')+u.works+'    ·    '+L('Search ','Recherche ')+(3+u.lab*3)+'    ·    '+L('Gen ','Gén ')+u.gen,360,1018,21,mint,640);
 }
 function paint(v){b.save();b.lineCap='round';b.lineJoin='round';if(v.card)stamp(v);else if(v.u)garden(v);else if(v.s)match(v);else intro(v);b.restore()}
 return {paint}
}