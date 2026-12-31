// Draw the field on a radial lattice. The rings mark the actual working radii.
const coronaCache=new Map();
function corona(radius,color){
  const q=Math.max(2,Math.round(radius/34));
  const R=Math.round(radius/q),key=color+'-'+R;
  if(coronaCache.has(key))return coronaCache.get(key);
  const plane=document.createElement('canvas'),N=R+6;
  plane.width=plane.height=N*2+1;
  const g=plane.getContext('2d');
  for(let y=-N;y<=N;y++)for(let x=-N;x<=N;x++){
    const D=hypot(x,y),d=D/R,s=abs(D-R);
    if(s>5&&d>1)continue;
    const a=Math.atan2(y,x),p=cos(a*8);
    g.fillStyle=color;
    g.globalAlpha=min(.93,(d<1?.07+.15*d*d:0)+.43*Math.exp(-s*.66));
    if(s<.56)g.globalAlpha=.94;
    if(abs(D-(R-3+p))<.50&&p>-.7)g.globalAlpha=.53;
    if(d<.92&&((x+2*y)%6===0&&(y-x)%4===0))g.globalAlpha=.32;
    if(s<.56&&p>.25)g.fillStyle='#fffbff';
    g.fillRect(N+x,N+y,1,1)
  }
  coronaCache.set(key,plane);return plane
}
function halo(x,y,r,col,z,simple=false){
  const tile=corona(r,col),side=tile.width,extent=r*side/(side-13);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(tile,Math.round(x-extent),Math.round(y-extent),Math.round(2*extent),Math.round(2*extent));
  const n=simple?4:8;
  for(let j=0;j<n;j++){
    const a=z*.44+j*TAU/n+PI/8;
    const X=Math.round(x+cos(a)*r),Y=Math.round(y+sin(a)*r);
    const d=Math.max(1,Math.round(r/40));
    ctx.fillStyle=col;ctx.fillRect(X-d*3,Y-d,d*6,d*2);ctx.fillRect(X-d,Y-d*3,d*2,d*6);
    ctx.fillStyle='#fffbe9';ctx.fillRect(X-d,Y-d,d*2,d*2);
    if(!simple){
      const l=(j*.618+z*.32)%1;
      ctx.globalAlpha=.9*sin(l*PI);
      ctx.fillRect(Math.round(x+cos(a+.3)*r*(.6+.51*l)),Math.round(y+sin(a+.3)*r*(.6+.51*l)),d*2,d*2);ctx.globalAlpha=1
    }
  }
  ctx.restore()
}
function gardenBack(z){
  const points=fieldSites();
  if(points.length===3&&phase<5){
    const [a,b,c]=points;
    ctx.save();ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();
    const fill=ctx.createLinearGradient(a.x,a.y,c.x,c.y);
    fill.addColorStop(0,'#b35bff');fill.addColorStop(.55,'#4fd9fa');fill.addColorStop(1,'#62ffb1');
    ctx.fillStyle=fill;ctx.globalAlpha=.115+(inside?.09:0)+(low?0:safeFlare*.32);ctx.fill();
    ctx.globalAlpha=.68;ctx.strokeStyle='#85fff2';ctx.setLineDash([7*u,4*u]);ctx.lineDashOffset=-z*18;ctx.lineWidth=2*u;ctx.stroke();
    ctx.restore();
    for(let i=0;i<3;i++){
      const p=points[i],q=points[(i+1)%3],d=(z*.53+i*.29)%1;
      twinkle(p.x+(q.x-p.x)*d,p.y+(q.y-p.y)*d,5*u,'#bcfff7')
    }
  }
  if(phase<5)halo(px,py,fieldReach(),e.orbit?.active?'#ffda69':rush?'#fff488':inside?'#58ffe5':casting?'#ffdd76':'#b486ff',z);
  if(helper)halo(helper.x,helper.y,fieldReach()*.57,'#61f5ff',z,true);
  if(phase===0){
    for(const i of garden.echoes){
      const a=leaves[i];if(!a||!relevant(a))continue;
      halo(a.x,a.y,fieldReach()*.69,'#7cfff7',-z,true);
      trailLight({x:px,y:py},a,'#8bfaff',z*.65)
    }
    for(const a of goals())if(dist(a)<fieldReach()&&dist(a)>24*u){
      line(px,py,a.x,a.y,'#ffffff90',max(1,u*2));
      const q=(z*3)%1;twinkle(px+(a.x-px)*q,py+(a.y-py)*q,8*u,'#fff8a9')
    }
  }
  if(!low)for(const wave of waves){
    const a=wave.from<0?{x:px,y:py}:leaves[wave.from],b=wave.to<0?towers[0]:leaves[wave.to];
    const v=wave.t/wave.span;
    for(let j=0;j<12;j++){
      const p=v-.014*j;if(p<0)break;
      const x=a.x+(b.x-a.x)*p,y=a.y+(b.y-a.y)*p-min(h*.15,unit*.1)*sin(p*PI);
      const s=Math.ceil((8-j*.55)*u);ctx.fillStyle=j<3?'#ffffed':j<8?'#fed462':'#c07fff';
      ctx.fillRect(Math.round(x-s/2),Math.round(y-s/2),s,s)
    }
  }
}
function charge(x,y,r,q,col){
  const L=Math.round(r*1.25),X=Math.round(x-L/2),Y=Math.round(y),d=max(2,Math.round(3*u));
  ctx.fillStyle='#171035';ctx.fillRect(X-2,Y-2,L+4,d+4);
  ctx.fillStyle='#54446e';ctx.fillRect(X,Y,L,d);
  ctx.fillStyle=col;ctx.fillRect(X,Y,Math.round(q*L),d);
  if(q>.18){ctx.fillStyle='#fff9cc';ctx.fillRect(X+Math.round(q*L)-2,Y,2,d)}
}
function plotArt(z){
  const first=model.round===1;
  for(const [i,a] of leaves.entries()){
    const b=garden.beds[i],allowed=relevant(a),lit=b.picked;
    if(phase===4&&hypot(a.x-archive.x,a.y-archive.y)<48*u)continue;
    if(phase===2&&hypot(a.x-towers[1].x,a.y-towers[1].y)<48*u)continue;
    const rank=lit?min(5,2+Math.floor(b.life/2)):b.life?min(5,1+Math.floor(b.life/2)):b.juice<.21?0:1;
    const col=fieldColors[b.kind],x=Math.round(a.x),y=Math.round(a.y+sin(z*2+i)*u*2);
    const r=(lit?43+rank*2:allowed?45:31)*u*(arcade?.82:1);
    const d=dist(a),hot=d<fieldReach()&&allowed;
    ctx.save();ctx.globalAlpha=allowed||lit?1:.42;
    if(!allowed&&!lit&&phase>=4){ctx.restore();continue}
    orb(x,y,1.66*r,lit?col:first?'#ffb129':col,hot?.83:.49);
    ctx.imageSmoothingEnabled=false;
    const size=Math.round(2*r);
    ctx.drawImage(bloomSprite(b.kind,rank,Math.floor(z*5+i)%4),x-Math.round(r),y-Math.round(r)+(allowed?Math.round(10*u):0),size,size);
    if(allowed){
      const k=first?27:19;
      const Y=y-(first?18:rank>1?33:23)*u+sin(z*3+i)*3*u;
      if(first||retro)sprite('leaf',x,Y,k*u,z+i*.2);
      else ginkgo(x,Y,k*u/24);
      twinkle(x+(k+5)*u*cos(z*2+i),Y+sin(z*2+i)*k*u,(first?6:4)*u,'#fff6b4');
      if(!first){
        const important=b.kind===model.fieldHint;
        tag(x,y+r*1.18,(important?'★ ':'')+fieldName(b.kind),col,important||hot||casting,13)
      }
      if(!first||b.juice>.12)charge(x,y+r*.8,r,b.juice,first?'#ffda70':col)
    }
    ctx.restore()
  }
}
function collectorRing(x,y,r,z){
  const sectors=e.orbit?.sectors||0;
  ctx.save();ctx.translate(x,y);ctx.rotate(-.43);
  const X=r*1.56,Y=r*.79;
  ctx.beginPath();ctx.ellipse(0,0,X,Y,0,0,TAU);
  ctx.lineWidth=max(1,r*.026);ctx.strokeStyle=sectors===12?'#ffd763':'#ffe4be80';ctx.stroke();
  for(let i=0;i<12;i++){
    const angle=z*.12+TAU*i/12;
    ctx.save();ctx.translate(X*cos(angle),Y*sin(angle));ctx.rotate(angle);
    const d=max(1,Math.round(r/40));
    const on=i<sectors;
    if(on)orb(0,0,9*d,'#ffdc67',.7);
    ctx.fillStyle=on?'#ffcb50':'#53457b';ctx.fillRect(-3*d,-5*d,6*d,10*d);
    ctx.fillStyle=on?'#fff5b5':'#aa90c3';ctx.fillRect(-2*d,-4*d,4*d,3*d);ctx.fillRect(-2*d,d,4*d,3*d);
    ctx.fillStyle=on?'#ffffff':'#251a4c';ctx.fillRect(-5*d,-d,10*d,2*d);ctx.restore()
  }
  ctx.restore()
}
function nova(z){
  const D=e.orbit?.active?2.6:1.7,p=1-celebrate/D;
  if(p<0)return;
  ctx.save();ctx.globalAlpha=clamp(0,sin(p*PI)*1.15,1);
  const radius=unit*(.03+.83*p);
  for(let i=0;i<64;i++){
    const a=i*TAU/64+z*.2,dist=radius*(1-.15*(i%3));
    const X=w/2+cos(a)*dist,Y=h*.45+sin(a)*dist*.69;
    if(i%8===0)sprite('leaf',X,Y,u*19,z+i);
    else twinkle(X,Y,(3+i%5)*u,i%2?'#ffed7a':'#b6fcff')
  }
  ctx.restore()
}
