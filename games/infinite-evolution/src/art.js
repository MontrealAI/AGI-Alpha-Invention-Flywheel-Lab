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
// Print the little nebula once per era. A second, thinner layer of stars
// moves opposite Luma’s flight. All celestial motion is purely visual.
const eraTones=['#8456ff','#43dcff','#277dfa','#d552f4','#49c7ff','#f28a5d'];
let paintedEra=-1,skyX=0,skyY=0;
function lithograph(R){
  const sky=$('scenery');
  const sheet=document.createElement('canvas'),W=640,H=360;
  sheet.width=W;sheet.height=H;
  sheet.style.cssText='width:100%;height:100%;image-rendering:pixelated;position:absolute;inset:0';
  sheet.setAttribute('aria-hidden','true');
  const g=sheet.getContext('2d');
  let seed=12941+538*R;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const colours=['#493bda',eraTones[R],'#cd79ff','#ffbcf3','#cff6ff'];
  const scatter=()=>rand()+rand()+rand()-1.5;
  const curve=x=>98+(R%2?-1:1)*(.26*(W*.5-x)+10*sin(x*.024+R)+6*sin(x*.06));
  // Deep, glassy light below the stars. The inner route stays dark.
  for(const [x,y,r,c] of [[133,177,109,'#511da4'],[475,175,101,eraTones[R]],[347,269,142,'#612078']]){
    const wash=g.createRadialGradient(x,y,1,x,y,r);
    wash.addColorStop(0,c+'80');wash.addColorStop(.54,c+'4a');wash.addColorStop(1,c+'00');
    g.fillStyle=wash;g.fillRect(x-r,y-r,r*2,r*2)
  }
  for(let j=0;j<5;j++){
    g.fillStyle=colours[j];g.globalAlpha=[.075,.117,.13,.23,.65][j];
    for(let i=0;i<[4200,2400,1800,1150,270][j];i++){
      const x=rand()*W,y=curve(x)+scatter()*(85-15*j)*(1+.35*sin(.058*x)+.29*sin(.018*x+R));
      const m=Math.ceil(rand()*(6-j*1.3)),n=Math.ceil(m*.45);
      g.fillRect(x|0,y|0,m,n)
    }
  }
  for(let i=0;i<340;i++){
    const x=rand()*W|0,y=rand()*H*.83|0;
    g.globalAlpha=.38*rand();
    g.fillStyle=i%2?'#eccbff':'#84f9ff';g.fillRect(x,y,1,1)
  }
  sky.replaceChildren(sheet)
}
function skyChange(){
  const sky=$('scenery'),R=model.stage;
  document.documentElement.classList.toggle('retro',retro);
  sky.dataset.world=Math.floor(R/2);sky.dataset.era=R;
  sky.style.filter=retro&&getComputedStyle(sky).getPropertyValue('--stellar-sky').trim()==='1'?'none':
    ['none','hue-rotate(-21deg) saturate(1.16)','hue-rotate(18deg) brightness(1.13)','hue-rotate(-42deg) saturate(1.25)','hue-rotate(-9deg) brightness(.74)','saturate(1.13)'][R];
  if(R!==paintedEra){try{lithograph(R)}catch{sky.replaceChildren()}paintedEra=R}
}
// Distinct orbital inhabitants. A floating gondola, research glider and
// courier relay train become a moving constellation over the distant city.
function gondola(k){
  const cache=gondola.atlas||(gondola.atlas=[]);if(cache[k])return cache[k];
  const C=document.createElement('canvas');C.width=40;C.height=24;
  const g=C.getContext('2d'),color={G:'#ffa739',Y:'#ffea7a',W:'#fffbef',P:'#f38cff',L:'#b371ff',V:'#6246c3',H:'#311d63',B:'#3daaff',C:'#8df5ff',D:'#261347',R:'#e86e7b'};
  const stamp=(x,y,a,pair=false)=>a.split('/').forEach((r,j)=>{for(let i=0;i<r.length;i++){
    if(!color[r[i]])continue;g.fillStyle=color[r[i]];g.fillRect(x+i,y+j,1,1);
    if(pair)g.fillRect(39-x-i,y+j,1,1)
  }});
  if(k===0){
    stamp(9,1,'..........Y/.........WG/........YYG/......YYGYG/....WGPPLGY/...WGPWLPGL/..YGPWPLLGL/.YGPWPPLVGL/.YGLPPLVVGV/GYGVPLVVVGV/YYGGGGGGGGG/.GYGYWYWYWY/..G.YGPGGGL/...G.GGGLVL/....G..GGGG/.....G..G../......G.G../......WWYYG/......YPGPG/......GGGGG/.......HGGG/.........RY',true);
  }else if(k===1){
    stamp(1,4,'L................................./.PV.............GYGY............../.GPPV.........GYWLGLG............./..GPLLV.....GYWWPLGLLG............/...GLLLLV..GWWPPLLGLLLG........../...VYYYYYYYYYYYYYYYYYYYYYYYYG...../..GYYGCYCCCCYCCGCYCCGCCGCYCCYYG.../GYYGGLPLPGGLPLPGLPLPGLPLPLGGYYYY../GGGYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYG/.GVVVLLLLLLPPPYWYWWWWWYYGGGGGGGG../..VHHVVGGGGGGYYYGGGGGGGHHHH......./...V....YY.....YY.....YY..........');
  }else{
    stamp(4,3,'G.............../YY............../.YGY...........Y/..YPGY........YG/..GLPPYY.....YGW/...GLPLPGY..YGWC/....GLLLPGYYGWCB/.....GVLPPGYGGGG/......GVLVPRRYYG/.......GLLGYGGWY/........GYGYWYGG/......YYGGGGYCCW/....YYGG...YGCBB/...YG......GGYYG/..G.........GYYG/.............YYG/..............YY',true)
  }
  cache[k]=C;return C
}
function drift(z,R){
  if(low){
    if(drift.last){drift.last='';skyX=skyY=0;$('scenery').style.transform='none'}
    return
  }
  const x=(.5-px/w)*w*.019,y=(.5-py/h)*h*.016;
  skyX+=(x-skyX)*.074;skyY+=(y-skyY)*.074;
  const style='translate3d('+Math.round(skyX)+'px,'+Math.round(skyY)+'px,0) scale(1.022)';
  if(drift.last!==style){$('scenery').style.transform=style;drift.last=style}
  ctx.save();ctx.imageSmoothingEnabled=false;
  const ships=R<2?1:R<4?2:3;
  for(let i=0;i<ships;i++){
    const k=Math.floor(R/2),D=1.15+.41*(i%2);
    const x=(((z*.024+.31+i*.053)%1)*1.18-.09)*w+skyX*1.6;
    const y=h*(.851-.031*cos(x/w*TAU*.9)-.018*sin(z*.6+i*.2))+skyY*1.3;
    const scale=u*D;
    ctx.globalAlpha=.72;
    if(k===2){
      line(x-40*scale,y+scale,x,y+scale,'#91d9ff97',2*scale);
      line(x-30*scale,y-2*scale,x,y-2*scale,'#ffc9ff87',scale)
    }
    ctx.drawImage(gondola(k),Math.round(x-20*scale),Math.round(y-12*scale),Math.round(40*scale),Math.round(24*scale));
    twinkle(x+scale*(k===1?14:0),y-2*scale,scale*(2+sin(z*2+i)),'#fff3ba')
  }
  ctx.restore()
}
const bloomGlows=new Map();
function orb(x,y,r,c,a=.56){
  if(!(r>0))return;
  // Reuse a radial sprite for the common unlit/charged/burst colours.
  let C=bloomGlows.get(c);
  if(!C){
    C=document.createElement('canvas');C.width=C.height=96;
    const g=C.getContext('2d'),p=g.createRadialGradient(48,48,0,48,48,48);
    p.addColorStop(0,c);p.addColorStop(1,c+'00');
    g.fillStyle=p;g.fillRect(0,0,96,96);
    if(bloomGlows.size>56)bloomGlows.clear();
    bloomGlows.set(c,C)
  }
  const alpha=ctx.globalAlpha;ctx.globalAlpha*=a;
  ctx.drawImage(C,x-r,y-r,2*r,2*r);ctx.globalAlpha=alpha
}
const ball=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()};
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
  const limit=narrow||short?115:204;
  if(particles.length+n>limit)particles.splice(0,particles.length+n-limit);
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
// A 72-pixel observatory atlas. Bands of continents, cloud belts and flares
// use different speeds, with one sphere per era in the cache.
function astrum(R){
  const cache=astrum.atlas||(astrum.atlas=[]);if(cache[R])return cache[R];
  const C=document.createElement('canvas');C.width=C.height=72;
  const g=C.getContext('2d');
  const ice=['#211056','#5638ad','#8154db','#cf8ff9','#fdd0ff','#ffefee'];
  const spring=['#19154c','#243977','#2876ae','#589ae0','#73dbf3','#ede3ff'];
  const summer=['#271049','#5c166c','#c24e8c','#fe8863','#ffc779','#fff4e4'];
  const sun=['#a31c50','#dd3e30','#f87923','#ffab35','#ffdf6c','#fff6c2'];
  const tones=[ice,ice,ice,spring,summer,sun][R];
  for(let j=0;j<72;j++)for(let i=0;i<72;i++){
    const a=(i-35.5)/36,b=(j-35.5)/36,r=a*a+b*b;if(r>1)continue;
    const k=Math.sqrt(1-r),q=a+.12*b;
    const gas=sin((b-q*.21)*23+sin(q*11)*.55+cos(q*4))+sin(b*14-q*5-k*3)+.58*sin(q*24+b*64);
    const cloud=sin(13*q+2*sin(10*b))+cos(b*9+sin(q*8))+sin(q*4+7*b+sin(q*22)*1.4);
    const grain=(i+j)%2?.19:-.19;
    let v=1.95+k+.59*gas-1.37*q-b+grain;
    if(R===3&&cloud>.82)v+=1.65;
    if(R===5)v=1.5+2.51*k+.41*cloud+.26*gas+grain;
    const rim=r>.954?5:r>.886?Math.max(3,v):v;
    g.fillStyle=tones[clamp(0,Math.floor(rim),5)];g.fillRect(i,j,1,1)
  }
  cache[R]=C;return C
}
function firmament(z,R){
  drift(z,R);
  if(R<2)return;
  const x=.5*w+.63*skyX,y=h*(narrow?.432:.37)+.68*skyY;
  const r=min(w*.127,h*.199)*[0,0,.42,.68,.86,1.04][R];
  ctx.save();ctx.imageSmoothingEnabled=false;
  const glow=R===5?'#ff7331':eraTones[R];
  orb(x,y,r*1.69,glow,.32);
  const size=r*(R===5?1.11:1.29);
  if(R===5){
    ctx.globalAlpha=.43;
    for(let i=0;i<36;i++){
      const a=i*TAU/36+z*.013;
      const x1=cos(a),y1=sin(a),d=size*(.55+.07*sin(a*12+z*1.1)+.045*sin(a*7+z*.28));
      line(x+size*.48*x1,y+size*.48*y1,x+d*x1,y+d*y1,'#ff8c2c',max(1,3*u));
    }
  }
  ctx.globalAlpha=R===5?.93:.67;
  ctx.drawImage(astrum(R),Math.round(x-size/2),Math.round(y-size/2),Math.round(size),Math.round(size));
  if(R>=4){
    if(R===5){
      orb(x-.08*r,y-.04*r,r*.48,'#fff6a0',.61);
      orb(x-.12*r,y-r*.07,r*.25,'#fffed1',.79);
      twinkle(x-r*.12,y-r*.08,r*.13,'#fffceb')
    }
    collectorRing(x,y,r,z)
  }
  else{
    ctx.translate(x,y);ctx.rotate(-.39);
    ctx.strokeStyle='#ffdb97';ctx.lineWidth=max(1,u*1.35);
    ctx.beginPath();ctx.ellipse(0,0,r*1.18,r*.38,0,-.88,PI+.88);ctx.stroke();
    for(let i=0;i<3+R;i++){
      const a=i*TAU/(3+R)+z*.35;
      if(sin(a)<0&&abs(cos(a))<.62)continue;
      const xx=r*1.18*cos(a),yy=r*.38*sin(a);
      ball(xx,yy,max(2.4,r*.067),'#ffd990');ball(xx-u,yy-u,max(1.4,r*.039),'#fff2cf')
    }
  }
  ctx.restore()
}
function aurora(z){
  firmament(z,model.stage);
  if(low)return;
  for(const s of sources){
    const p=(s.t+z*s.v)%1;
    const x=((s.x+.054*sin(z*s.v*7+s.a)+1)%1)*w+skyX*2.3,y=p*h+skyY*2.1;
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
    const clear=dist(a)<50*u&&py>y&&py<y+65*u;
    tag(x,y+(clear?-1:1)*(r+10*u),(b&&!short&&!narrow?'✦ ':'')+a.label,a.col,b,13)
  }
  if(phase===4){
    const a=archive;orb(a.x,a.y,90*u,a.col);drawGem(a.x,a.y,50*u,4);
    tag(a.x,a.y+52*u,a.label,a.col,true)
  }
}
// Articulated ginkgo pinions open as Luma reinvests. Folds rotate around
// a shared shoulder joint. Width and position never affect collision checks.
function pinion(index){
  const frames=pinion.items||(pinion.items=[]);
  if(frames[index])return frames[index];
  const C=document.createElement('canvas');C.width=23;C.height=14;
  const g=C.getContext('2d'),ink=['#b479ff','#47f6ec','#ff76b9','#bdcbff','#ffc445'][index];
  const shades={a:'#44214f',b:'#85517d',g:'#d6842b',y:'#ffd444',p:ink,w:'#fff6cc',i:'#fff'};
  const rows=[
    '....................ywg',
    '.................yywwyg',
    '...............ywiwypga',
    '............gywiwppypga',
    '..........gyiwwpppiyga.',
    '.........ywwppppwpyga..',
    '.......ywippppwwpyga...',
    '......yippppwwppygb....',
    '....gwwpppywpppyga.....',
    '...gwpppwypppyga.......',
    '..yippwyppyygb.........',
    '.gwpwyppygba...........',
    'ywwyyggba..............',
    'ggbaa..................'
  ];
  rows.forEach((row,y)=>{for(let x=0;x<row.length;x++){
    const c=shades[row[x]];if(!c)continue;g.fillStyle=c;g.fillRect(x,y,1,1)
  }});
  frames[index]=C;return C
}
function wings(radius,bob,z){
  const count=model.stage;
  if(!count)return;
  const moving=clamp(-1,vx/unit,1),flying=rush>0||arcade&&run.comet>clock;
  ctx.save();ctx.translate(Math.round(px),Math.round(py+bob+radius*.22));
  ctx.imageSmoothingEnabled=false;
  for(const dir of [-1,1]){
    ctx.save();ctx.scale(dir,1);ctx.translate(radius*.31,0);
    for(let j=count-1;j>=0;j--){
      const a=sin(z*(flying?7:4.7)+j*.42);
      const length=radius*(1.06+.08*a-.098*j-.14*dir*moving);
      ctx.save();ctx.rotate(-.43+.352*j+.18*a);
      ctx.drawImage(pinion(j),0,-.56*length,length,.608*length);
      if(j===0&&a>.3)twinkle(length,-.5*length,4.1*u,'#fff2ba');
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.restore()
}
// A closed loop can harvest stars many pixels away. Keep that event visible
// by pulling a few sparks back to their pilot. No gameplay depends on it.
let starReturns=[],lastSky=null,harvested=0;
function attractStars(z){
  if(!arcade)return;
  if(low||phase>=4||lastSky!==sparks){
    starReturns=[];lastSky=sparks;harvested=run.gone.length;return
  }
  for(let i=max(harvested,run.gone.length-12);i<run.gone.length;i++){
    const a=sparks[run.gone[i]];
    if(!a||dist(a)<fieldReach()*.62)continue;
    starReturns.push({x:a.x,y:a.y,t:z,side:i%2?1:-1})
  }
  harvested=run.gone.length;
  if(!starReturns.length)return;
  starReturns=starReturns.filter(p=>z-p.t<.38).slice(-16);
  ctx.save();
  for(const p of starReturns){
    const k=(z-p.t)/.38,q=k*k,bend=sin(k*PI)*.18*p.side;
    const x=p.x+(px-p.x)*q+(py-p.y)*bend,y=p.y+(py-p.y)*q-(px-p.x)*bend;
    const s=(8-3*k)*u;
    ctx.globalAlpha=1-k*.35;twinkle(x,y,s,p.side<0?'#9effff':'#fff6a7');
    ctx.fillStyle='#fcfdff';ctx.fillRect(Math.round(x-u),Math.round(y-u),2*u,2*u)
  }
  ctx.restore()
}
function pilot(z,dt){
  attractStars(z);
  if(low&&tail.length)tail=[];
  const entry=!active&&!phase&&!done.length&&!flightTime;
  const r=(arcade?(narrow?51:55):(narrow?67:71))*u*
    (entry&&model.round===1?1.25:active?.83:.94)*(1+smile*.2);
  const bob=low?0:sin(z*2.85)*4*u;
  const fire=rush>0||arcade&&run.comet>clock;
  if(!low&&abs(vx)+abs(vy)>20){
    tail.push({x:px,y:py,t:fire?.25:.18,f:fire,flip});
    if(tail.length>36)tail.shift()
  }
  tail=tail.filter(a=>(a.t-=dt)>0);
  for(let j=0;j<tail.length;j++){
    const a=tail[j],q=a.t/.25;
    if(a.f&&retro&&j%3===0){
      ctx.globalAlpha=.32*q;
      sprite('comet',a.x,a.y,r*(.5+.33*q),z,a.flip);ctx.globalAlpha=1
    }else if(j%2===0){
      const d=(fire?6:4)*u*q;
      twinkle(a.x,a.y+sin(j+z*12)*7*u,d,j%4===0?'#fff1b5':'#ff8ef0')
    }
  }
  if(helper&&retro)sprite('echo',helper.x,helper.y,28*u,z);
  else if(helper&&hero.naturalWidth)ctx.drawImage(hero,helper.x-24*u,helper.y-24*u,48*u,48*u);
  if((immune>0||inside)&&active){circle(px,py,52*u,'#adfbffb0',1.6*u);orb(px,py,68*u,'#65eeff',.28)}
  orb(px,py,1.48*r,'#ffc578',.36);
  hero.style.width=2*r+'px';hero.style.transform='translate3d('+(px-r)+'px,'+(py-r+bob)+'px,0) rotate('+(low?0:clamp(-.26,vx/unit*.24,.26)+sin(z*2.5)*.045+hurt*.75)+'rad) scaleX('+flip+')';
  if(retro){
    const wave=entry&&!low?z%4.7:0;
    const pose=hurt>0?'ouch':rush>0?'comet':smile>0?'happy':fire?'comet':
      wave>2.58&&wave<3.44?'guide':wave>1.48&&wave<1.88?'wink':'luma';
    wings(r,bob,z);
    // The pose follows the direction of flight, with a slight lean under thrust.
    const lean=low?0:clamp(-.22,vx/unit*.17,.22)+hurt*.63;
    ctx.save();ctx.translate(Math.round(px),Math.round(py+bob));ctx.rotate(lean);
    sprite(pose,0,0,r*.94,z,flip);ctx.restore();
  }
  if(model.round===1&&entry)tag(px,py+r*1.29,t('You · Luma','Toi · Luma'),'#ffe5a2',true,14);
  for(let j=0;j<done.length&&phase<2;j++){
    const a=j*TAU/done.length+z*2.7;
    if(retro)sprite('leaf',px+r*cos(a),py+sin(a)*r*.86,14*u,z);else ginkgo(px+r*cos(a),py+sin(a)*r*.86,u*.38,a)
  }
  if(phase===2||phase===3||phase===4)drawGem(px+r*.83,py-r*.59,26*u,phase===3?1:0)
}
function paint(dt){
  const z=low?0:now;
  ctx.clearRect(0,0,w,h);
  if(!retro&&((hero.complete&&!hero.naturalWidth)||(islands.complete&&!islands.naturalWidth)||!islands.src)){
    retro=true;document.documentElement.classList.add('retro');
    control('art','HD',t('Painted world','Monde illustré'))
  }
  if(three&&(glStamp<0||phase>=3||model.round>1&&!bonus||!retro))try{three.render(z)}catch{three=null;rendererName()}
  celebrate=max(0,celebrate-dt);aurora(z);if(arcade)drawTracks(z);if(sprint)Sprint.draw(z);gardenBack(z);props(z);
  if(arcade){paintRivals(z);Living.draw(z);Takeoff.paint(z)}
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
  if(celebrate>0&&!low)nova(z);
  pilot(z,dt);
  for(const p of particles){
    p.t-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=dt*110;
    ctx.globalAlpha=clamp(0,p.t*2,1);twinkle(p.x,p.y,p.r,p.c);ctx.globalAlpha=1
  }
  particles=particles.filter(a=>a.t>0);
  for(const a of texts){a.t-=dt;a.y-=low?0:dt*43*u;ctx.globalAlpha=clamp(0,a.t*3,1);// Leave a clear view of the pilot when a loop triggers several catches.
    const clear=max(32,67*u),close=abs(a.x-px)<max(97,120*u)&&abs(a.y-py)<clear;
    const yy=close?(py>clear+(narrow?161:97)?py-clear:py+clear):a.y;
    tag(a.x,max(arcade&&abs(a.x-w/2)<min(w/2,280*u)?(short?95:narrow?177:min(194,115*u+55)):22,yy),a.str,a.c,true,17);ctx.globalAlpha=1}
  texts=texts.filter(a=>a.t>0);
  if(flash>0&&!low)circle(px,py,(.7-flash)*unit*1.1,'#ffdb8c7d',flash*7);
  $('dash').style.setProperty('--charge',clamp(0,1-cool/cooldown(),1))
}
let previous=0;
function frame(ms){
  nextFrame();
  if(document.hidden){previous=0;return}
  try{pollPad()}catch{padX=padY=0}
  if(page){previous=0;return}
  if(previous&&ms-previous>1200){stop();save();previous=0}
  const interval=low?(active&&phase<5?32:80):0;
  if(previous&&ms-previous<interval)return;
  const dt=clamp(0,(ms-(previous||ms))/1000,.09);previous=ms;
  if(!page){
    for(let d=dt;d>0;d-=1/90)step(min(d,1/90));
    drawSafely(dt)
  }
}
