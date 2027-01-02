// Star charts are sampled from playable coordinates, including each orbit's bearing.
function Charts(G,A,maker){
 const {PI,cos,sin,round}=Math,{T}=G;
 let art=null,stamp=-1;
 function icon(index){
  const s=A.make(A.fresh(index)),p=A.maps[index];
  const loc=a=>[(a.x-360)*.105+50,(a.y-530)*.091+42].map(x=>x.toFixed(2));
  const lines=p.edges.map(road=>'<polyline fill="none" stroke="currentColor" stroke-opacity=".72" stroke-width="1.7" points="'+road.map(i=>loc(s.stars[i]).join(',')).join(' ')+'"/>').join('');
  return '<svg viewBox="0 0 100 84" aria-hidden="true" focusable="false">'+lines+s.stars.map(a=>{
   let [x,y]=loc(a),r=(a.r*.066).toFixed(2);
   return '<g transform="translate('+x+' '+y+')"><circle r="'+r+'" fill="#0b0e24" stroke="currentColor" stroke-width="1.5"/><circle r="2.5" fill="currentColor"/></g>'
  }).join('')+'<path fill="#fff4c3" d="M50 35 52 40 56 42 52 44 50 49 48 44 44 42 48 40Z"/></svg>'
 }
 function sheet(id){
  const b=maker(720,1220),c=b.getContext('2d'),p=A.maps[id],ink=p.color,r=G.rng(id*91213+86);
  function wash(x,y,w,f){
   const a=c.createRadialGradient(x,y,0,x,y,w);
   a.addColorStop(0,p.tint+f);a.addColorStop(1,p.tint+'00');
   c.fillStyle=a;c.fillRect(x-w,y-w,2*w,2*w)
  }
  function pen(f,w=1){c.strokeStyle=f;c.lineWidth=w;c.stroke()}
  function oval(x,y,u,v,t,shade,w=1){c.beginPath();c.ellipse(x,y,u,v,t,0,T);pen(ink+shade,w)}
  c.fillStyle='#04081588';c.fillRect(0,0,720,1220);
  wash(360,548,574,'70');wash(id%2?595:90,350,418,'44');wash(id%2?80:560,773,410,'48');
  c.save();c.beginPath();c.rect(0,115,720,878);c.clip();
  for(let i=0;i<15;i++){
   const a=i%5===0?'34':'12',u=(i-7)*6;
   if(id===0){oval(360,531,290+u,420+u,.38,a);oval(360,531,290+u,420+u,-.38,a)}
   if(id===1){
    oval(360,493,275+u,260+u,0,a);
    c.beginPath();c.moveTo(0,790+u);c.lineTo(205,971+u);c.lineTo(360,840+u);c.lineTo(515,971+u);c.lineTo(720,790+u);pen(ink+a)
   }
   if(id===2){
    c.beginPath();c.moveTo(95+u,108);c.bezierCurveTo(79+u,299,676-u,245,588-u,422);
    c.bezierCurveTo(515-u,583,-u,439,96+u,678);c.bezierCurveTo(161+u,829,600-u,750,572-u,1007);pen(ink+a)
   }
   if(id===3)for(const y of [161,903])oval(360,y,358+u,193+u,0,a);
   if(id===4)for(let j=0;j<5;j++){
    let t=j*T/5-.4;oval(360+192*cos(t),532+192*sin(t),210+u*.6,83+u*.4,t,a)
   }
   if(id===5)for(const y of [-188,1252])oval(360,y,631+u,520+u,0,a);
   if(id===6)for(let k of [-1,1]){
    c.beginPath();c.moveTo(360+k*(275+u),93);c.bezierCurveTo(360+k*(310+u),483,360-k*(310+u),569,360-k*(275+u),1009);pen(ink+a)
   }
   if(id===7)oval(360,532,245+u,310+u,0,a)
  }
  if(id===1||id===7)for(let j=0;j<186;j++){
   const t=T*j/186,d=135+r()**3*254;
   c.beginPath();c.moveTo(360+cos(t)*95,532+sin(t)*102);c.lineTo(360+cos(t)*d,532+sin(t)*d);pen(ink+'12',1.2)
  }
  for(let j=0;j<710;j++){
   c.fillStyle=ink+(r()>.9?'9c':'55');let w=.45+1.5*r()**4;
   c.fillRect(r()*719,r()*880+110,w,w)
  }
  c.restore();return b
 }
 function draw(c,s,quiet){
  if(stamp!==s.map){stamp=s.map;art=sheet(stamp)}
  c.save();c.drawImage(art,0,0);
  const p=A.maps[s.map],ink=p.color;
  c.strokeStyle=ink+'55';c.lineWidth=1.7;
  if(p.motion==='orbit'){
   c.beginPath();c.ellipse(360,532,245,310,0,0,T);c.stroke()
  }else for(let road of p.edges){
   c.beginPath();
   for(let k=0;k<road.length;k++){
    let u=s.stars[road[k]];
    if(!k)c.moveTo(u.x,u.y);else c.lineTo(u.x,u.y)
   }
   c.stroke()
  }
  for(const pulse of s.pulses){
   const t=s.tick,b=s.stars[pulse.to];if(t>pulse.until||b.lit||(!pulse.owner&&G.pilotsOnly(s)))continue;
   const a=s.stars[pulse.from],v=b.ports[pulse.j];
   const z=Math.min(1,(t-pulse.at)/(pulse.arrive-pulse.at)),h=G.mix(a,v,z);
   c.beginPath();c.moveTo(a.x,a.y);c.lineTo(h.x,h.y);c.lineWidth=4;c.strokeStyle=ink+'bb';c.stroke();
   if(t<pulse.arrive){
    c.fillStyle='#fff6c6';c.beginPath();c.arc(h.x,h.y,10,0,T);c.fill();
    c.lineWidth=3;c.strokeStyle=ink;c.beginPath();c.arc(h.x,h.y,15,0,T);c.stroke()
   }else{
    c.lineWidth=6;c.strokeStyle=ink;c.beginPath();c.arc(v.x,v.y,29,-PI/2,T*(pulse.until-t)/(pulse.until-pulse.arrive)-PI/2);c.stroke()
   }
  }
  c.restore()
 }
 return {draw,icon}
}
if(typeof module!=='undefined')module.exports=Charts;
