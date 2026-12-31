// The p5 studio builds a translucent flow field and a sunburst texture once.
// The Three.js atelier renders spinning jewels into a small shared texture atlas.
let islands={naturalWidth:0};
try{
  hero.src='data:image/webp;base64,@FILE:luma.webp@';
  islands=new Image();islands.src='data:image/webp;base64,@FILE:isles.webp@'
}catch{}
const glyphs=['#ffe597','#b78eff','#ff8e91',...colors];
function studio(){
  if(!window.p5)return;
  window.p5.disableFriendlyErrors=true;
  new window.p5(p=>{
    p.setup=()=>{
      p.noCanvas();p.noLoop();p.noiseSeed(417);
      const g=p.createGraphics(240,240);g.pixelDensity(1);g.clear();g.translate(120,120);g.noFill();
      for(let i=0;i<144;i++){
        g.rotate(TAU/144);g.stroke(255,224,142,30+80*p.noise(i*.22));g.strokeWeight(i%12===0?1.4:.6);
        const l=i%12===0?109:72+p.noise(i)*25;
        g.line(43,0,l,0)
      }
      ink={ring:g.canvas,p};
    }
  })
}
function workshop(){
  if(!window.THREE||!window.p5)return;
  const C=document.createElement('canvas'),context=C.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
  if(!context)return;
  const T=window.THREE,r=new T.WebGLRenderer({canvas:C,context,alpha:true,antialias:true,preserveDrawingBuffer:true});
  r.setSize(576,96);r.setClearColor(0,0);$('gl').append(C);C.style.visibility='hidden';
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,1,-1,.1,60);cam.position.z=12;
  const lights=[new T.DirectionalLight(0xfff9df,3.2),new T.DirectionalLight(0xb297ff,2.2),new T.AmbientLight(0xfff5ff,.7)];
  lights[0].position.set(3,6,5);lights[1].position.set(-5,-2,1);scene.add(...lights);
  const stones=glyphs.map((c,i)=>{
    const group=new T.Group(),shape=i===2?new T.IcosahedronGeometry(.55):new T.OctahedronGeometry(.68);
    const gem=new T.Mesh(shape,new T.MeshPhongMaterial({color:c,flatShading:true,emissive:c,emissiveIntensity:.2,shininess:16,specular:0xfffaff}));
    const wire=new T.LineSegments(new T.EdgesGeometry(shape),new T.LineBasicMaterial({color:0xfff4db,transparent:true,opacity:.77}));
    gem.add(wire);gem.scale.y=i===2?1:1.32;group.add(gem);
    const torus=new T.Mesh(new T.TorusGeometry(.84,.029,6,40),new T.MeshPhongMaterial({color:i===2?0xff3950:0xffbf5a,emissive:0x9f4b08,shininess:8}));
    group.add(torus);group.position.x=2*i-5;scene.add(group);return {gem,torus}
  });
  C.addEventListener('webglcontextlost',()=>{three=null;rendererName()});
  return {C,resize(){glStamp=-1},render(time){
    if(glStamp>=0&&(low||time-glStamp<1/24))return;
    glStamp=time;stones.forEach(({gem,torus},i)=>{
      gem.rotation.set(.22*sin(time*.85+i),time*1.38+i,.095*cos(time+i));
      torus.rotation.set(1.24+.15*sin(time*2+i),time*.8+i,.42)
    });r.render(scene,cam)
  }}
}
function skyChange(){
  const sky=$('scenery');
  sky.dataset.world=Math.floor(model.stage/2);
  sky.style.filter=['none','hue-rotate(-21deg) saturate(1.16)','hue-rotate(18deg) brightness(1.13)','hue-rotate(-42deg) saturate(1.25)','hue-rotate(-9deg) brightness(.74)','saturate(1.22)'][model.stage];
}
const ball=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()};
function orb(x,y,r,c,a=.56){
  const g=ctx.createRadialGradient(x,y,.1,x,y,r);g.addColorStop(0,c);g.addColorStop(1,c+'00');
  ctx.save();ctx.globalAlpha*=a;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore()
}
function line(x,y,a,b,col,thick=1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=col;ctx.lineWidth=thick;ctx.stroke()
}
function twinkle(x,y,r,c){
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x-r,y);
  ctx.quadraticCurveTo(x,y,x,y-1.45*r);ctx.quadraticCurveTo(x,y,x+r,y);
  ctx.quadraticCurveTo(x,y,x,y+1.45*r);ctx.quadraticCurveTo(x,y,x-r,y);ctx.fill()
}
function circle(x,y,r,c,l=1,from=0,to=TAU){
  ctx.beginPath();ctx.arc(x,y,r,from,to);ctx.lineWidth=l;ctx.strokeStyle=c;ctx.stroke()
}
function burst(x,y,c,n){
  if(low)return;
  for(let i=0;i<n;i++){const a=Math.random()*TAU,v=(40+Math.random()*220)*u;particles.push({x,y,c,dx:cos(a)*v,dy:sin(a)*v,t:.4+.55*Math.random(),r:(1+Math.random()*4)*u})}
}
// Trails and moving opponents carry coordinates, not a site palette.
// Keep simultaneous cues legible when a sweep harvests a whole group.
function float(a,str){
  const x=clamp(82,a.x,w-82),gap=max(24,35*u),start=a.y-51*u;
  const room=y=>y>max(52,short?52:100*u)&&y<h-79&&texts.every(b=>b.t<.21||abs(b.x-x)>135*u+34||abs(b.y-y)>=gap-.1);
  const y=[start,start-gap,start+gap*3,start-gap*2,start+gap*4].find(room)??start;
  const c=a.col||(/^(Echo|Écho)/.test(str)?'#8ffbff':/^(Hit|Choc|Reboot|Redémarrage)/.test(str)?'#ffb4c8':'#fff39b');
  texts.push({x,y,c,str,t:1.05})
}
function tag(x,y,label,c,active,sz=15){
  c=c||'#ffefad';
  const size=max(short?10:11,min(21,sz*u))+(retro?1:0);
  ctx.save();ctx.font='800 '+size+(retro?'px Pixel,Round':'px Round, sans-serif');
  const len=ctx.measureText(label).width+size*1.55;
  x=clamp(len/2+4,x,w-len/2-4);
  ctx.beginPath();(ctx.roundRect||ctx.rect).call(ctx,x-len/2,y-size*.86,len,size*1.72,retro?3:15);
  ctx.fillStyle=active?'#27183df7':'#170f2cde';ctx.fill();
  ctx.strokeStyle=active?c:'#f8d5a873';ctx.lineWidth=active?1.4:1;ctx.stroke();
  ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=active?c:'#fff5dc';ctx.fillText(label,x,y+.7);ctx.restore()
}
function drawGem(x,y,r,i){
  if(three)ctx.drawImage(three.C,96*i,0,96,96,x-r,y-r,r*2,r*2);
  else{
    ctx.save();ctx.translate(x,y);ctx.rotate(PI/4);const g=ctx.createLinearGradient(-r,0,r,r);
    g.addColorStop(0,'#fff');g.addColorStop(.48,glyphs[i]);g.addColorStop(1,'#352061');ctx.fillStyle=g;
    ctx.fillRect(-r*.53,-r*.53,r*1.06,r*1.06);ctx.strokeStyle='#fff8db';ctx.strokeRect(-r*.53,-r*.53,r*1.06,r*1.06);ctx.restore()
  }
}
function ginkgo(x,y,z,angle=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(z,z);ctx.lineCap='round';
  ctx.strokeStyle='#ffdf77';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(-7,18);ctx.quadraticCurveTo(1,16,0,7);ctx.stroke();
  for(const sign of [-1,1]){
    ctx.save();ctx.scale(sign,1);
    const gr=ctx.createLinearGradient(0,-18,7,12);gr.addColorStop(0,'#ffffec');gr.addColorStop(.35,'#ffe378');gr.addColorStop(.72,'#ffa019');gr.addColorStop(1,'#e16700');
    ctx.beginPath();ctx.moveTo(0,10);ctx.bezierCurveTo(-1,-4,-3,-13,4,-15);ctx.bezierCurveTo(10,-18,10,-11,15,-12);
    ctx.bezierCurveTo(23,-9,22,-3,23,-1);ctx.bezierCurveTo(24,4,22,5,19,5);
    ctx.bezierCurveTo(10,4,5,4,0,10);ctx.fillStyle=gr;ctx.fill();ctx.strokeStyle='#fffaac';ctx.lineWidth=1.2;ctx.stroke();
    for(let k=0;k<7;k++){
      ctx.beginPath();ctx.moveTo(0,9);ctx.quadraticCurveTo(3,-3+k*.6,3+sin(k*.236)*18,-14+k*k*.45);ctx.strokeStyle='#fffaacb9';ctx.lineWidth=.75;ctx.stroke()
    }ctx.restore()
  }
  ctx.restore()
}
function aurora(z){
  const R=model.stage;
  if(R>=2){
    const x=w*.5,y=h*(narrow?.35:.345),radius=min(w*.16,h*.244)*(R-1)*.24;
    const col=R===5?'#ff993e':'#a8cfff';
    orb(x,y,radius*1.75,col,.4);
    const sun=ctx.createRadialGradient(x,y,0,x,y,radius*.51);
    sun.addColorStop(0,R===5?'#fffaad':'#e7e2ff');sun.addColorStop(.88,R===5?'#fb8721':'#9583ee');sun.addColorStop(1,'#ffdfc7');
    ball(x,y,radius*.5,sun);
    if(R>=4)collectorRing(x,y,radius,z);
    for(let k=0;k<(R>=4?1:R-1);k++){
      ctx.save();ctx.translate(x,y);ctx.rotate(-.36+k*.35);
      ctx.strokeStyle='#fff0a5af';ctx.beginPath();ctx.ellipse(0,0,radius*(1.12+k*.2),radius*.44,0,0,TAU);ctx.stroke();
      for(let i=0;i<8;i++){
        const a=z*(.24+k*.07)+i*TAU/8;
        ctx.save();ctx.translate(radius*(1.12+k*.2)*cos(a),radius*.44*sin(a));ctx.rotate(a);ctx.fillStyle='#ffdb8b';ctx.fillRect(-4*u,-2*u,8*u,4*u);ctx.restore()
      }ctx.restore()
    }
  }
  if(low)return;
  for(const s of sources){
    const p=(s.t+z*s.v)%1;
    const x=((s.x+.054*sin(z*s.v*7+s.a)+1)%1)*w,y=p*h;
    if(s.petal){
      ctx.save();ctx.globalAlpha=.25+.43*abs(sin(z+s.a));ctx.translate(x,y);ctx.rotate(s.a+1.4*z);ctx.fillStyle=s.a>4?'#ffd886':'#f6b9ff';
      ctx.beginPath();ctx.ellipse(0,0,s.r*u*2,.7+s.r*u*abs(cos(z*2)),0,0,TAU);ctx.fill();ctx.restore()
    }else twinkle(x,y,s.r*(.9+.7*sin(z*1.6+s.a))*u,'#fff8d7cc')
  }
}
function ribbon(from,to,col,z){
  const x=to.x-from.x,y=to.y-from.y,d=hypot(x,y);if(d<50*u)return;
  const bow=min(49*u,d*.14),cx=(from.x+to.x)/2+bow*y/d,cy=(from.y+to.y)/2-bow*x/d;
  ctx.save();ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.quadraticCurveTo(cx,cy,to.x,to.y);
  ctx.strokeStyle='#250e4580';ctx.lineWidth=5*u;ctx.stroke();ctx.strokeStyle=col+'99';ctx.lineWidth=1.6*u;ctx.stroke();
  const count=max(3,Math.floor(d/(19*u)));
  for(let i=0;i<count;i++){
    const q=(i+(z*2.55%1))/count,p=1-q;
    const X=p*p*from.x+2*p*q*cx+q*q*to.x,Y=p*p*from.y+2*p*q*cy+q*q*to.y;
    ball(X,Y,u*(i%3?2.4:3.1),'#fff3b5');
    if(i%3===0)twinkle(X,Y,5.5*u,'#fffde8')
  }ctx.restore()
}
function props(z){
  if(retro)pixelWorld(z);else{
  const next=nextTarget();
  if(next&&phase<5){
    ribbon({x:px,y:py},next,next.col,z);
    if(!arcade&&!phase&&model.round===1) {
      const a=goals().slice().sort((b,c)=>b.x-c.x);
      if(next===a[0])for(let j=1;j<a.length;j++)ribbon(a[j-1],a[j],next.col,z)
    }
  }
  for(const [i,a] of towers.entries()){
    if(phase===4&&i===1&&hypot(a.x-archive.x,a.y-archive.y)<u*40)continue;
    const lit=relevant(a),complete=phase>i+1, x=a.x,y=a.y+sin(z*1.65+i*3)*4*u;
    const r=(narrow?67:77)*u*(lit?1.18:1)*(complete?.74:1);
    if(lit){orb(x,y,r*1.52,a.col);circle(x,y,r*1.03,a.col+'ac',1.25)}
    // A faint reflection is anchored under every workshop.
    if(islands.naturalWidth){
      const sw=islands.width/3;
      ctx.save();ctx.translate(x,y);ctx.globalAlpha=.16;ctx.scale(1,-.38);
      ctx.drawImage(islands,i*sw,0,sw,islands.height,-r,-r*4.46,2*r,2*r);ctx.restore();
      ctx.save();ctx.globalAlpha=complete?.62:1;
      ctx.drawImage(islands,i*sw,0,sw,islands.height,x-r,y-r,2*r,2*r);ctx.restore()
    }
    if(lit){twinkle(x,y-r*.17,(11+5*sin(z*4))*u,'white');if(i===1)drawGem(x,y-r*.16,r*.34,1)}
    tag(x,y+r*.87,(complete?'✓ ':'')+(i===1&&blocked?t('Witness','Témoin'):a.label),a.col,lit,16)
  }
  plotArt(z)
  }
  for(const [i,a] of boosts.entries()){
    if(!relevant(a))continue;
    const b=model.bonus===a.id,x=a.x,y=a.y,r=(b?28:23)*u;
    orb(x,y,r*1.6,a.col);ball(x,y,r,'#1b113ace');drawGem(x,y,r,3+i);
    circle(x,y,r,a.col,b?2:1);
    tag(x,y+r+10*u,(b&&!short&&!narrow?'✦ ':'')+a.label,a.col,b,13)
  }
  if(phase===4){
    const a=archive;orb(a.x,a.y,90*u,a.col);drawGem(a.x,a.y,50*u,4);
    tag(a.x,a.y+52*u,a.label,a.col,true)
  }
}
function paint(dt){
  const z=low?0:now;
  ctx.clearRect(0,0,w,h);
  if(!retro&&((hero.complete&&!hero.naturalWidth)||(islands.complete&&!islands.naturalWidth)||!islands.src)){
    retro=true;document.documentElement.classList.add('retro');
    control('art','HD',t('Painted world','Monde illustré'))
  }
  if(three&&(glStamp<0||phase>=3||model.round>1&&!bonus||!retro))try{three.render(z)}catch{three=null;rendererName()}
  celebrate=max(0,celebrate-dt);aurora(z);if(arcade)drawTracks(z);gardenBack(z);props(z);
  if(arcade)paintRivals(z);
  for(const a of storms){
    if(retro){orb(a.x,a.y,a.r*2,'#ff0638');sprite('storm',a.x,a.y,a.r*1.48,z);continue}
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(z*2.3+a.i);
    orb(0,0,a.r*2.3,'#ff0638',.64);
    for(let j=0;j<8;j++){
      ctx.rotate(PI/4);ctx.fillStyle='#ff4570';ctx.beginPath();ctx.moveTo(a.r*.55,a.r*.32);ctx.lineTo(a.r*1.33,0);ctx.lineTo(a.r*.5,-a.r*.29);ctx.fill()
    }
    ball(0,0,a.r*.88,'#610c39');circle(0,0,a.r*.86,'#ff96a9',2*u);ctx.restore();
    drawGem(a.x,a.y,a.r*.96,2);line(a.x-6*u,a.y+5*u,a.x+6*u,a.y-5*u,'white',2*u)
  }
  if(!low&&(abs(vx)+abs(vy)>20))tail.push({x:px,y:py,t:.45});
  tail=tail.filter(a=>(a.t-=dt)>0);
  for(const a of tail)ball(a.x,a.y,a.t*22*u,rush?'#95fffbc4':'#ffdd8359');
  if(helper&&retro)sprite('luma',helper.x,helper.y,29*u,z);else if(helper&&hero.naturalWidth)ctx.drawImage(hero,helper.x-24*u,helper.y-24*u,48*u,48*u);
  if((immune>0||inside)&&active){circle(px,py,52*u,'#adfbffb0',1.6*u);orb(px,py,68*u,'#65eeff',.28)}
  const r=(arcade?(narrow?51:55):(narrow?67:71))*u*(active?.78:model.round>1?.9:1.07)*(1+smile*.24);
  const bob=low?0:sin(z*2.85)*5*u;
  orb(px,py,1.4*r,'#ffc578',.32);
  hero.style.width=2*r+'px';hero.style.transform='translate3d('+(px-r)+'px,'+(py-r+bob)+'px,0) rotate('+(low?0:clamp(-.26,vx/unit*.24,.26)+sin(z*2.5)*.045+hurt*.75)+'rad) scaleX('+flip+')';
  if(model.stage&&retro){
    for(const dir of [-1,1])for(let j=0;j<model.stage;j++){
      const a=1.22+j*.39;
      const x=px+dir*r*(.82+.22*sin(a)),y=py+bob+r*(.55-.82*cos(a)-.68+.08*sin(z*5));
      ctx.fillStyle=['#ffe667','#94fff9','#ffa6ff','#eae7ff','#ffad49'][j];
      const q=Math.max(2,Math.round(r*.068));
      ctx.fillRect(Math.round(x)-q,Math.round(y)-q,2*q,2*q);ctx.fillRect(Math.round(x)+dir*q*2-q,Math.round(y)-q*2,2*q,2*q);
    }
  }
  if(retro)sprite(hurt>0?'ouch':smile>0?'happy':'luma',px,py+bob,r*.89,z,flip);
  if(model.round===1&&!active&&phase===0&&!done.length)tag(px,py+r*1.18,t('You · Luma','Toi · Luma'),'#ffe5a2',true,14);
  for(let j=0;j<done.length&&phase<2;j++) {
    const a=j*TAU/done.length+z*2.7;
    if(retro)sprite('leaf',px+r*cos(a),py+sin(a)*r*.86,14*u,z);else ginkgo(px+r*cos(a),py+sin(a)*r*.86,u*.38,a)
  }
  if(phase===2||phase===3||phase===4)drawGem(px+r*.73,py-r*.5,26*u,phase===3?1:0);
  for(const p of particles){
    p.t-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=dt*110;
    ctx.globalAlpha=clamp(0,p.t*2,1);twinkle(p.x,p.y,p.r,p.c);ctx.globalAlpha=1
  }
  particles=particles.filter(a=>a.t>0);
  for(const a of texts){a.t-=dt;a.y-=low?0:dt*43*u;ctx.globalAlpha=clamp(0,a.t*3,1);tag(a.x,max(22,a.y),a.str,a.c,true,17);ctx.globalAlpha=1}
  texts=texts.filter(a=>a.t>0);
  if(celebrate>0&&!low)nova(z);
  if(flash>0&&!low)circle(px,py,(.7-flash)*unit*1.1,'#ffdb8c7d',flash*7);
  $('dash').style.setProperty('--charge',clamp(0,1-cool/cooldown(),1))
}
let previous=0;
function frame(ms){
  nextFrame();
  const dt=clamp(0,(ms-(previous||ms))/1000,.09);previous=ms;
  if(!page){
    for(let d=dt;d>0;d-=1/90)step(min(d,1/90));
    drawSafely(dt)
  }
}
