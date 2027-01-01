function sprite(id,x,y,r,z,dir=1){
  const index=(id==='luma'||id==='echo'||id==='ally')?(z%4>3.88?3:[0,1,2,1][Math.floor(z*7)%4]):Math.floor(z*7)%4;
  const img=pixelSprite(id,index);
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(dir,1);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(img,-Math.round(r),-Math.round(r),2*Math.round(r),2*Math.round(r));ctx.restore()
}
function trailLight(from,to,col,z){
  const dx=to.x-from.x,dy=to.y-from.y,d=hypot(dx,dy);
  if(d<49*u)return;
  const n=Math.floor(d/(16*u)),s=max(2,Math.round(4*u));
  const player=from.x===px&&from.y===py;
  // Moving arrowheads lead away from the player. The dashed trail remains
  // legible when the reduced motion option freezes the beacons.
  if(player&&d>89*u){
    ctx.save();ctx.translate(from.x,from.y);ctx.rotate(Math.atan2(dy,dx));
    const n=max(1,Math.round((d-68*u)/(123*u)));
    line(47*u,0,d-27*u,0,'#0d0f426e',7*u);line(47*u,0,d-27*u,0,col+'61',2*u);
    for(let i=0;i<n;i++){
      const a=(i+((z*.91+.44)%1))/n;
      const x=(d-100*u)*a+59*u;
      ctx.globalAlpha=.55+.45*sin(PI*a);
      for(const t of [1,-1]){
        line(x-7*u,-8*u*t,x,0,'#381a45',6*u);
        line(x-7*u,-8*u*t,x,0,col,4.1*u);
        line(x-7*u,-8*u*t,x,0,'#ffffdd',1.7*u)
      }
    }
    ctx.restore()
  }
  for(let i=0;i<n;i++){
    const p=(i+(z*2.8%1))/n;
    if(p*d<(player?52:42)*u||(1-p)*d<32*u)continue;
    const x=Math.round(from.x+dx*p),y=Math.round(from.y+dy*p);
    ctx.fillStyle=i%3===0?'#fffad3':col;
    ctx.fillRect(x,y,s,s);
    if(!player&&i%4===0){ctx.fillRect(x-s,y,3*s,s);ctx.fillRect(x,y-s,s,3*s)}
  }
}
function pixelWorld(z){
  const next=nextTarget();
  if(next&&phase<5&&!Takeoff.orbit()){
    trailLight({x:px,y:py},next,next.col,z);
    if(!arcade&&phase===0&&model.round===1){
      const a=goals();
      if(a[0]===next)for(let i=1;i<a.length;i++)trailLight(a[i-1],a[i],next.col,z)
    }
  }
  if(arcade&&(Living.dawn()||Takeoff.orbit()))return;
  for(const [i,a] of towers.entries()){
    if(phase===4&&i===1&&hypot(a.x-archive.x,a.y-archive.y)<u*40)continue;
    const lit=relevant(a),complete=phase>i+1, x=a.x,y=a.y+Math.round(sin(z*2+i)*3*u);
    const r=(arcade?(narrow?42:49):(narrow?56:62))*u*(lit?1.11:arcade?.89:1)*(complete?.75:1);
    orb(x,y,r*1.55,a.col,lit?.64:.19);
    if(lit){
      const amp=1+sin(z*4)*.05;
      ctx.save();ctx.translate(x,y);
      ctx.rotate(z*.63);
      const rr=r*1.03*amp;
      // Inlaid brass iris. The gaps mark the active station.
      ctx.lineWidth=max(1.5,u*2.2);
      for(let j=0;j<8;j++){
        const a=j*TAU/8;
        for(const d of [1,-1]){
          const theta=a+d*.29;
          line(cos(a)*rr*1.08,sin(a)*rr*1.08,cos(theta)*rr*.91,sin(theta)*rr*.91,'#ffe592ca',2*u)
        }
      }
      ctx.restore();
    }
    if(lit)for(let j=0;j<8;j++){
      const a1=z*1.45+j*PI/4;
      twinkle(x+cos(a1)*r*1.08,y+sin(a1)*r*1.08,6*u,a.col)
    }
    ctx.save();ctx.globalAlpha=complete?.45:lit?1:.71;
    sprite(a.id,x,y,r,lit||complete?z:0);ctx.restore();
    if(lit){
      const q=garden.gear[i];
      if(q>.04)charge(x,y+r*.86,r,q,a.col);
      if(i===0)drawGem(x,y-13*u,r*.39,1);
      if(ink&&!low)ctx.drawImage(ink.ring,x-r*1.5,y-r*1.5,3*r,3*r)
    }
    const label=(complete?'✓ ':'')+(i===1&&blocked?t('Witness','Témoin'):a.label);
    const yTag=y+r+max(8,9*u);
    const floor=arcade&&!(narrow||short)?h-max(149,h*.10+65):h-68;
    if(phase<4&&(!Takeoff.first()||lit||complete))tag(x,min(yTag,floor),label,a.col,lit,lit?17:15)
  }
  plotArt(z)
}
