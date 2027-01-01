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
  if(!simple&&!low){
    // Small counter-rotating arcs of brass and pale fire.
    for(let j=0;j<4;j++){
      const a=-z*.49+j*PI*.5;
      const width=max(1.15,u*1.79);
      const speed=j%2===0?'#ffe66ee0':'#a2fbffef';
      circle(x,y,r+u*4,speed,width,a-.13,a+.29);
      twinkle(x+cos(a-.13)*(r+u*4),y+sin(a-.13)*(r+u*4),u*4.2,speed)
    }
  }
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
    if(!low){
      const n=inside?8:5;
      ctx.save();ctx.globalAlpha=inside?.39:.18;
      for(let i=0;i<3;i++){
        const p=points[i],q=points[(i+1)%3],r=points[(i+2)%3];
        for(let j=1;j<n;j++){
          const k=j/n;
          line(p.x+(q.x-p.x)*k,p.y+(q.y-p.y)*k,r.x+(q.x-r.x)*k,r.y+(q.y-r.y)*k,'#6de6fb',.65*u)
        }
      }
      ctx.restore()
    }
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
  if(arcade&&Living.dawn())return;
  const first=model.round===1;
  for(const [i,a] of leaves.entries()){
    if(arcade&&Takeoff.orbit()&&!done.includes(a.id))continue;
    const b=garden.beds[i],allowed=relevant(a),lit=b.picked;
    if(phase===4&&hypot(a.x-archive.x,a.y-archive.y)<48*u)continue;
    if(phase===2&&hypot(a.x-towers[1].x,a.y-towers[1].y)<48*u)continue;
    const rank=lit?min(5,2+Math.floor(b.life/2)):b.life?min(5,1+Math.floor(b.life/2)):b.juice<.21?0:1;
    const col=fieldColors[b.kind],x=Math.round(a.x),y=Math.round(a.y+sin(z*2+i)*u*2);
    const r=(lit?43+rank*2:allowed?45:31)*u*(arcade?.82:1);
    const d=dist(a),hot=d<fieldReach()&&allowed;
    ctx.save();ctx.globalAlpha=allowed&&Takeoff.first()&&(Takeoff.orbit()||nextTarget()!==a)?.38:allowed||lit?1:.42;
    if(!allowed&&!lit&&phase>=4){ctx.restore();continue}
    orb(x,y,1.66*r,lit?col:first?'#ffb129':col,hot?.83:.49);
    ctx.imageSmoothingEnabled=false;
    const size=Math.round(2*r);
    ctx.drawImage(bloomSprite(b.kind,rank,Math.floor(z*5+i)%4),x-Math.round(r),y-Math.round(r)+(allowed?Math.round(10*u):0),size,size);
    if(retro)aqueduct(x,y,r,b,i,z);
    if(allowed){
      const k=first?27:19;
      const Y=y-(first?18:rank>1?33:23)*u+sin(z*3+i)*3*u;
      if(first||retro){
        sprite('leaf',x,Y,k*u,z+i*.2);
        if(first&&done.length===0&&i===0){
          const shine=low?1:.5+.5*sin(z*3);
          orb(x,Y,k*u*1.4,'#ffe758',.12+.22*shine);
          twinkle(x-k*u*.48,Y-k*u*.4,4*u*(1+shine),'#fffde9')
        }
      }
      else ginkgo(x,Y,k*u/24);
      twinkle(x+(k+5)*u*cos(z*2+i),Y+sin(z*2+i)*k*u,(first?6:4)*u,'#fff6b4');
      if(!first){
        const important=b.kind===model.fieldHint;
        tag(x,y+r*1.18,(arcade&&Econ.affinity(e)===b.kind&&!recipe()[b.kind]?'↑ ':'')+(important?'★ ':'')+fieldName(b.kind),col,important||hot||casting,13)
      }
      if(!first||b.juice>.12)charge(x,y+r*.8,r,b.juice,first?'#ffda70':col)
    }
    ctx.restore()
  }
}
// As each new garden is powered, a hanging aqueduct and its
// attendant appear in the foreground. A relay carries a longer water column.
function aqueduct(x,y,r,b,i,z){
  const stage=model.stage;
  if(!b.picked||!stage)return;
  const side=i%2?-1:1;
  const turn=z*1.6+i,scale=r/36;
  const origin=y+.55*r;
  if(stage>1){
    ctx.save();
    for(const dir of [-1,1]){
      const x0=x+dir*r*.49;
      const count=3+Number(b.kind===2),len=6+stage*2+(b.kind===2?7:0);
      for(let col=0;col<count;col++){
        const k=Math.round(x0+(col-1)*2*scale),l=len*(.73+.19*sin(col+turn));
        ctx.fillStyle=['#48a1f973','#77f6ffad','#80a2ff91','#866ff579'][col];
        ctx.fillRect(k,Math.round(origin),Math.ceil(2*scale),Math.ceil(1.6*l*scale));
        ctx.fillStyle='#e4fffaac';
        const a=low?.41:((z*1.32+.33*col+i)%1);
        ctx.fillRect(k,Math.round(origin+a*l*1.6*scale),Math.ceil(2*scale),Math.ceil(3*scale))
      }
    }
    ctx.restore()
  }
  const radius=max(8,11*u);
  const xx=x+side*r*(.90+.11*cos(turn)),yy=y-.06*r+.24*r*sin(turn*1.31);
  sprite(b.kind===0?'ally':b.kind===1?'happy':'echo',xx,yy,radius,z,-side)
}
function collectorRing(x,y,r,z){
  const sectors=e.orbit?.sectors||0;
  ctx.save();ctx.translate(x,y);ctx.rotate(-.38);
  const X=r*1.48,Y=r*.69;
  const s=max(.74,r/64);
  // Twelve two-sided heliostats. Empty sockets stay in place during repairs.
  for(const k of [-1,1]){
    ctx.beginPath();ctx.ellipse(0,0,X+k*1.6*s,Y+k*1.6*s,0,0,TAU);
    ctx.lineWidth=max(1,s*.57);ctx.strokeStyle=sectors===12?'#ffd763':'#ffe4beac';ctx.stroke()
  }
  for(let i=0;i<12;i++){
    const angle=z*.12+TAU*i/12;
    ctx.save();ctx.translate(X*cos(angle),Y*sin(angle));ctx.rotate(Math.atan2(Y*sin(angle),X*cos(angle)));
    const on=i<sectors,live=sectors===12;
    const v=on?live?'#fff098':'#ffc75d':'#aa90c3';
    if(on)orb(0,0,12*s,'#ffb74d',.74);
    ctx.scale(s,s);
    ctx.fillStyle='#321e57';ctx.fillRect(-5,-5,10,10);
    for(const j of [-1,1]){
      ctx.save();ctx.scale(1,j);
      ctx.fillStyle=v;ctx.fillRect(-4,0,8,7);
      ctx.fillStyle=on?live?'#ff9d1e':'#6543bf':'#422062';
      ctx.fillRect(-3,1,6,5);
      ctx.fillStyle=v;ctx.fillRect(-.4,1,.8,5);ctx.fillRect(-3,3,6,.64);
      ctx.fillStyle=on?'#fff4c2':'#cbc1dd';ctx.fillRect(-3,6,6,.62);
      ctx.restore()
    }
    ctx.fillStyle=on?'#fffdda':'#291c59';ctx.fillRect(-6,-1,12,2);
    if(live)twinkle(0,0,3+2*sin(z*3+i),'#fffdff');
    ctx.restore()
  }
  ctx.restore()
}
function nova(z){
  const D=e.orbit?.active?2.6:1.7,p=1-celebrate/D;
  if(p<0)return;
  const fade=clamp(0,sin(p*PI)*1.3,1),travel=1-(1-p)**3;
  ctx.save();ctx.globalAlpha=fade;
  const rx=w*(.045+.398*travel),ry=min(h*.34,unit*.40)*travel;
  // Two bands of sparks draw opposing infinity signs. The arcs pass
  // behind the pilot so the whole arena remains playable during ascent.
  for(const dir of [-1,1]){
    for(let i=0;i<37;i++){
      const f=(i/37),a=PI*(p*1.64-f*.84);
      if(a<0||a>PI*1.25)continue;
      const X=w/2+dir*sin(a)*rx,Y=h*.47+dir*ry*sin(a*2);
      const accent=dir>0?'#f9f8ab':'#91fff7';
      ctx.globalAlpha=fade*(1-f);
      if(i===0){
        orb(X,Y,45*u,accent,.9);twinkle(X,Y,17*u,'#fffefc')
      }else if(i%9===0)sprite('leaf',X,Y,15*u,z+i);
      else twinkle(X,Y,(4+i%4)*u,accent)
    }
  }
  for(let i=0;i<18;i++){
    const a=i*TAU/18+z*.13,dist=unit*(.13+.84*p)*(1-.09*(i%3));
    const X=w/2+cos(a)*dist,Y=h*.45+sin(a)*dist*.69;
    ctx.globalAlpha=fade*.68;
    twinkle(X,Y,(3+i%5)*u,i%2?'#ffed7a':'#b6fcff')
  }
  ctx.restore()
}
