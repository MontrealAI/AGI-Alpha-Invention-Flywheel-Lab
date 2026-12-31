function sprite(id,x,y,r,z,dir=1){
  const index=id==='luma'?(z%4>3.88?3:[0,1,2,1][Math.floor(z*7)%4]):Math.floor(z*7)%4;
  const img=pixelSprite(id,index);
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(dir,1);
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(img,-Math.round(r),-Math.round(r),2*Math.round(r),2*Math.round(r));ctx.restore()
}
function trailLight(from,to,col,z){
  const dx=to.x-from.x,dy=to.y-from.y,d=hypot(dx,dy);
  if(d<49*u)return;
  const n=Math.floor(d/(16*u)),s=max(2,Math.round(4*u));
  for(let i=0;i<n;i++){
    const p=(i+(z*2.8%1))/n;
    if(p*d<42*u||(1-p)*d<26*u)continue;
    const x=Math.round(from.x+dx*p),y=Math.round(from.y+dy*p);
    ctx.fillStyle=i%3===0?'#fffad3':col;
    ctx.fillRect(x,y,s,s);
    if(i%4===0){ctx.fillRect(x-s,y,3*s,s);ctx.fillRect(x,y-s,s,3*s)}
  }
}
function pixelWorld(z){
  const next=closest(goals());
  if(next&&phase<5){
    trailLight({x:px,y:py},next,next.col,z);
    if(phase===0&&model.round===1){
      const a=goals();
      if(a[0]===next)for(let i=1;i<a.length;i++)trailLight(a[i-1],a[i],next.col,z)
    }
  }
  for(const [i,a] of towers.entries()){
    if(phase===4&&i===1&&hypot(a.x-archive.x,a.y-archive.y)<u*40)continue;
    const lit=relevant(a),complete=phase>i+1, x=a.x,y=a.y+Math.round(sin(z*2+i)*3*u);
    const r=(narrow?56:62)*u*(lit?1.15:1)*(complete?.75:1);
    orb(x,y,r*1.55,a.col,lit?.64:.19);
    if(lit)for(let j=0;j<8;j++){
      const a1=z*1.45+j*PI/4;
      twinkle(x+cos(a1)*r*1.08,y+sin(a1)*r*1.08,6*u,a.col)
    }
    ctx.save();ctx.globalAlpha=complete?.58:1;sprite(a.id,x,y,r,z);ctx.restore();
    tag(x,y+r+max(9,13*u),(complete?'✓ ':'')+(i===1&&blocked?t('Witness','Témoin'):a.label),a.col,lit,17)
  }
  for(const [i,a] of leaves.entries()){
    if(!relevant(a))continue;
    const x=a.x,y=a.y+Math.round(sin(z*2.5+i)*5*u),r=(narrow?36:32)*u;
    orb(x,y,r*1.8,'#ff9816',.42);
    sprite('leaf',x,y,r,z+i*.3);
    const angle=1.6*z+i;
    twinkle(x+cos(angle)*r,y+sin(angle)*r,7*u,'#fff5a3');
    twinkle(x-cos(angle)*r,y-sin(angle)*r,3.5*u,'#fffde9')
  }
}
