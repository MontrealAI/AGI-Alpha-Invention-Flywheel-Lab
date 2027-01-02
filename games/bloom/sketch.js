// Hand-drawn sprites on a 24-unit grid. No bitmaps or external fonts on the playfield.
function Studio(c,G,maker){
 const {W,H,N,x,y,idx}=G,T=2*Math.PI;
 const gold='#ffd16e',white='#fff5d9',mint='#73ffe2',hot='#ff7282',ink='#100c25';
 const palettes=[null,['#ff9a17','#ffda55','#fff6ae','#c45318'],['#3ebcfc','#6de7ff','#ddfcff','#2655c6'],
  ['#ff526e','#ff8990','#ffded3','#a32664'],['#25d4a3','#7affbc','#d8ffe7','#137987'],['#9b6bef','#dd9bff','#fff0ff','#7038ac']];
 const tone=n=>palettes[n][1],X=i=>50+x(i)*100,Y=i=>776-y(i)*100;
 const limit=u=>Math.min(1,Math.max(0,u));
 function box(a,b,w,h,r,f,edge,sw=1){
  c.beginPath();
  if(c.roundRect)c.roundRect(a,b,w,h,r);else c.rect(a,b,w,h);
  if(f){c.fillStyle=f;c.fill()}if(edge){c.strokeStyle=edge;c.lineWidth=sw;c.stroke()}
 }
 function dot(a,b,r,f){c.fillStyle=f;c.beginPath();c.arc(a,b,r,0,T);c.fill()}
 function ring(a,b,r,f,w){c.strokeStyle=f;c.lineWidth=w;c.beginPath();c.arc(a,b,r,0,T);c.stroke()}
 function wire(a,b,d,e,col,w=2){
  c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function gleam(a,b,r,col){
  c.fillStyle=col;c.beginPath();c.moveTo(a,b-r);c.lineTo(a+r*.25,b-r*.23);c.lineTo(a+r*.78,b);
  c.lineTo(a+r*.23,b+r*.23);c.lineTo(a,b+r);c.lineTo(a-r*.23,b+r*.23);c.lineTo(a-r*.78,b);c.lineTo(a-r*.25,b-r*.23);c.fill()
 }
 function glow(a,b,r,f){
  const g=c.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,f+'a0');g.addColorStop(.45,f+'44');g.addColorStop(1,f+'00');dot(a,b,r,g)
 }
 function say(str,a,b,px,col,max=580){
  c.font='bold '+px+'px ui-monospace,monospace';c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(str,a,b,max)
 }
 function pen(p,col,d=1){
  c.beginPath();p.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.strokeStyle=col;c.lineWidth=d;c.stroke()
 }
 function robot(n,a,b,r,look=0,face=0){
  const [f,m,w,d]=palettes[n];
  c.save();c.translate(a,b);c.scale(r/12,r/12);
  function rect(x,y,s,t,col){c.fillStyle=col;c.fillRect(x,y,s,t)}
  function slab(x,y,s,t,col,cut=2){
   rect(x+cut,y,s-2*cut,t,col);rect(x,y+cut,s,t-2*cut,col);
   if(cut>=2)rect(x+1,y+1,s-2,t-2,col)
  }
  slab(-11,-4,22,15,'#080719',4);
  slab(-10,-5,20,15,d,3);slab(-10,-6,20,14,f,3);slab(-9,-6,18,12,m,3);
  if(n===1){ // golden ginkgo
   slab(-12,-1,3,6,d,1);slab(9,-1,3,6,d,1);rect(-12,0,2,3,w);rect(10,0,2,3,w);
   rect(-1,-9,2,4,f);rect(-3,-10,6,2,m);rect(-5,-12,4,3,m);rect(1,-12,4,3,m);rect(-4,-13,3,1,w);rect(1,-13,3,1,w);
  }else if(n===2){
   for(const sign of [-1,1]){c.save();c.scale(sign,1);rect(6,-9,3,5,f);rect(8,-11,2,6,w);rect(4,-8,4,3,m);rect(10,0,2,5,f);rect(6,8,3,2,w);c.restore()}
   rect(-2,-8,4,2,f)
  }else if(n===3){
   rect(-1,-9,2,4,f);slab(-3,-12,6,5,m,1);rect(-2,-11,2,2,w);
   slab(-12,-4,4,9,f,1);slab(8,-4,4,9,f,1);rect(-12,-2,2,3,w);rect(10,-2,2,3,w)
  }else if(n===4){
   rect(-1,-9,2,4,d);slab(-7,-11,6,3,m,1);slab(1,-12,6,4,w,1);
   rect(-4,-9,8,2,f);rect(-11,2,2,4,f);rect(9,2,2,4,f);
   rect(-6,8,12,2,f);rect(-3,9,6,2,m)
  }else{
   rect(-7,-9,2,4,w);rect(5,-9,2,4,w);rect(-2,-10,4,5,w);rect(-7,-8,14,3,m);rect(-1,-12,2,3,m);
   rect(-12,-1,3,3,m);rect(9,-1,3,3,m)
  }
  rect(-6,-6,12,1,w);rect(-7,-5,3,1,w);
  slab(-8,-3,16,10,f,2);slab(-8,-3,16,9,'#1b1733',2);slab(-7,-2,14,7,'#0d0d22',1);
  rect(-7,3,2,1,n===3?'#ffe7b0':'#ff6f69');rect(5,3,2,1,n===3?'#ffe7b0':'#ff6f69');
  for(let e of [-4,2]){
   let a=e+look;
   if(face===1){rect(a,-1,2,1,w);rect(a-1,0,1,2,w);rect(a+2,0,1,2,w)}
   else if(face===2)rect(a,1,2,1,w);
   else if(face===3){rect(a,1,2,3,'#ffdddd');rect(a+(a<0?-1:1),0,2,1,w)}
   else rect(a,-1,2,4,w)
  }
  rect(-3,7,6,1,w);c.restore()
 }
 function base(){
  const z=maker(600,926),prev=c;c=z.getContext('2d');
  const g=c.createLinearGradient(0,0,0,926);
  ['#130d30','#23134c','#161034','#0e1028','#080c21'].forEach((v,i)=>g.addColorStop(i/4,v));
  c.fillStyle=g;c.fillRect(0,0,600,926);
  glow(300,165,275,'#732875');
  const r=G.random(3856);
  for(let i=0;i<214;i++){
   const a=r()*600,b=r()*820;
   if(i%18===0)gleam(a,b,3+r()*4,'#ffeeaca6');else dot(a,b,r()*1.7,'#f0d9ff77')
  }
  for(let i=0;i<N;i++){
   box(X(i)-46,Y(i)-46,92,92,19,'#160e3140','#ecd9ff12',1.5)
  }
  for(let i=0;i<=W;i++)for(let j=0;j<=H;j++)dot(i*100,26+j*100,2.25,'#efcaff50');
  box(0,828,600,98,0,'#080a1d');wire(0,828,600,828,'#7264ac',2);
  c=prev;return z
 }
 const backdrop=base();
 function dawn(s,ts){
  const h=G.heights(s.b),gap=(H-Math.max(...h))*100;
  if(gap<90)return;
  const scale=Math.min(1,gap/255);
  c.save();c.translate(300,31+gap*.53);c.scale(scale,scale);
  const sub=Math.min(100,s.total)/100;
  glow(0,0,132,gold);ring(0,0,80,'#ffe49b5c',2);
  ring(0,0,96,'#ffd49b3a',1.4);
  for(let j=0;j<16;j++){
   c.rotate(T/16);wire(0,-87,0,-(j%2?94:105),'#ffdb9377',2)
  }
  for(let i=0;i<Math.min(32,Math.ceil(sub*32));i++){
   c.save();c.rotate((i%2?-1:1)*(.23+Math.floor(i/2)*.089));
   const r=75+(i*71%44);wire(0,-27,0,-r,'#ffc765',2.2);gleam(0,-r,5,white);
   c.restore()
  }
  if(sub===1)glow(0,0,97,'#ffad10');
  robot(1,0,Math.sin(ts/430)*5,50,0,ts%4200>4060?2:1);
  if(scale>.8){
   for(let j=0;j<2;j++){let a=j?184:-184;wire(a,0,0,0,'#ffd27675',2);gleam(a,0,10,'#fff39e')}
   robot(1,0,Math.sin(ts/430)*5,50,0,ts%4200>4060?2:1)
  }
  c.restore()
 }
 function pathFX(a,z,n,t=1,bright=false){
  const ax=X(a),ay=Y(a),bx=ax+(X(z)-ax)*t,by=ay+(Y(z)-ay)*t,f=tone(n);
  wire(ax,ay,bx,by,f+'36',32);wire(ax,ay,bx,by,f,bright?14:9);wire(ax,ay,bx,by,white,bright?6:3);
  dot(bx,by,bright?11:7,white)
 }
 function render(s,time,opt={}){
  let {quiet,selected=-1,target=-1,hint=null,hover=-1,point=null,cursor=-1,anim,preview,fr}=opt;
  const clock=quiet?0:time;
  c.lineCap='round';c.lineJoin='round';c.drawImage(backdrop,0,0);
  const h=G.heights(s.b),q=G.tide(s);
  const threat=h.map((a,i)=>a+q[i].length>H);
  const show=anim?.play,fall=anim?.fall||0;
  if(!fall)dawn(s,clock);
  const through=selected>=0?G.line(s.b,selected,target):null;
  const palette=selected>=0?s.b[selected]:0;
  const possible=selected>=0?G.pairs(s.b).filter(p=>p.includes(selected)).flat():[];
  for(let j=0;j<W;j++)if(threat[j]&&!fall){
   box(j*100+2,22,96,h[j]*100+6,10,'#ff285823');
   wire(j*100+5,21,j*100+95,21,hot,6);say('!',j*100+50,11,21,hot)
  }
  const row=anim?.step??-1;
  const age=show?new Map():null;
  if(show)for(const a of show.lines)for(const j of a.cells)if(!age.has(j))age.set(j,a.depth);
  for(let i=0;i<N;i++){
   const n=s.b[i];if(!n)continue;
   let a=X(i),b=Y(i),scale=1;
   if(fall&&show.used[i])continue;
   if(fall){
    const j=anim.after.drops.find(([k])=>k===i)[1];b+=(Y(j)-b)*fall
   }
   const selectedHere=i===selected,inLine=through?.includes(i),ok=possible.includes(i),focus=hint?.includes(i)&&!show;
   const life=age?.get(i),on=life!==undefined&&life<=row;
   const hotCell=threat[x(i)]&&y(i)===h[x(i)]-1;
   if(!quiet)b+=Math.sin(i*2.31+time/450)*2.35;
   let face=hotCell?3:clock&&(clock+137*i)%3650<112?2:0;
   c.save();
   if(selected>=0&&!ok&&!inLine)c.globalAlpha=.52;
   if(on){
    face=1;scale=1.04;glow(a,b,75,tone(n));
    if(anim.exit>0)scale=1-anim.exit;
   }else if(ok||focus){
    glow(a,b,65,tone(n));ring(a,b,43+2*Math.sin(clock/150),selectedHere?white:tone(n),3.3);scale=1.05;face=1
   }else if(inLine)face=1;
   if(hover===i&&!on)scale*=1.06;
   if(scale>.01)robot(n,a,b,37*scale,selected>=0?Math.sign(X(selected)-a):0,face);
   if(cursor===i)box(a-46,b-46,92,92,13,null,white,4);
   c.restore()
  }
  if(hint&&!show&&selected<0){
   const [a,z]=hint,p=quiet?.77:(clock%1900)/1900;
   c.setLineDash([3,15]);wire(X(a),Y(a),X(z),Y(z),'#fffce3df',5);c.setLineDash([]);
   const t=limit((p-.1)/.69),u=X(a)*(1-t)+X(z)*t,v=Y(a)*(1-t)+Y(z)*t;
   ring(u,v,17,white,4);dot(u,v,10,'#ffffeca6');gleam(u,v,11,white)
  }
  if(through){
   if(preview){
    c.save();c.globalAlpha=.85;c.setLineDash([6,10]);
    for(const branch of preview.lines.slice(1)){
     const {from,to}=branch;
     wire(X(from),Y(from),X(to),Y(to),tone(s.b[from]),6)
    }
    c.restore()
   }
   pathFX(selected,target,palette);
   const occupied=new Uint8Array(N);for(const i of through)occupied[i]=1;
   const launch=new Set(G.branches(s.b,through,1,occupied).map(z=>z.from));
   for(const j of launch){
    const v=x(selected)===x(target);
    for(let d of [-1,1])gleam(X(j)+(v?40*d:0),Y(j)+(v?0:40*d),12,white)
   }
  }else if(point&&selected>=0){
   wire(X(selected),Y(selected),point[0],point[1],tone(palette),5);dot(...point,8,white)
  }
  if(show&&!fall){
   c.save();c.globalAlpha=1-anim.exit;
   for(const a of show.lines){
    let t=limit(row-a.depth);if(!t)continue;
    pathFX(a.from,a.to,s.b[a.from],t,true);
    gleam(X(a.from),Y(a.from),17,white);
    if(t===1)gleam(X(a.to),Y(a.to),15,white)
   }
   c.restore();
   if(opt.mark!==undefined){
    const a=X(opt.mark),b=Y(opt.mark);
    ring(a,b,46,ink,13);ring(a,b,46,white,7);
    box(a-30,b-75,60,28,6,white);
    say(String.fromCharCode(65+x(opt.mark))+(8-y(opt.mark)),a,b-60,24,ink)
   }
   if(!quiet)for(const [i,depth] of age){
    let t=limit((row-depth)*.52);if(!t||t===1)continue;
    for(let j=0;j<4;j++){
     let k=i*113+j*1.57;gleam(X(i)+Math.cos(k)*67*t,Y(i)+Math.sin(k)*63*t,11*(1-t),tone(s.b[i]))
    }
   }
  }
  for(let i=0;i<W;i++){
   const col=q[i],a=X(i);
   if(!fall){
    if(threat[i])box(i*100+3,833,94,88,16,'#fe415830',hot,2);
    pen([[a-8,850],[a,842],[a+8,850]],threat[i]?hot:'#998fc1',3);
    col.forEach((v,k)=>robot(v,a+(col.length===1?0:k?20:-20),888,col.length===1?24:18))
   }else col.forEach((v,k)=>robot(v,a+(1-fall)*(col.length===1?0:k?20:-20),888+(Y(idx(i,k))-888)*fall,18+19*fall))
  }
 }
 return {render,robot,gleam,say,glow,tone,X,Y}
}
if(typeof module!=='undefined')module.exports=Studio;
