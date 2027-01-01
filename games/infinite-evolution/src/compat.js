// The renderers never write to the ledger. The field, hit testing and the
// receipt UI share one coordinate system and work without reading pixels.
let timerFlight=false, flatLayer=null, lastFlat=-1, frameToken=0, pulseAt=0;
function rendererName(){canvas.dataset.renderer=flatLayer?'svg':three?'p5+three':ink?'p5':'canvas'}
function fallbackLayer(){
  if(flatLayer)return;
  three=ink=null;
  flatLayer=document.createElementNS('http://www.w3.org/2000/svg','svg');
  flatLayer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  flatLayer.setAttribute('aria-hidden','true');
  canvas.after(flatLayer);canvas.style.opacity='0';hero.style.visibility='hidden';rendererName()
}
function drawFlat(){
  if(now-lastFlat<.029&&now!==0&&phase<5)return;
  lastFlat=now;
  const f=Math.round,s=Math.max(12,f(19*u)),path=(list,col,wide=3)=>'<polyline fill="none" stroke="'+col+'" stroke-width="'+wide+'" points="'+list.map(a=>f(a.x)+','+f(a.y)).join(' ')+'"/>';
  const mark=(x,y,r,col)=>'<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(r)+'" fill="'+col+'" stroke="#fff4be" stroke-width="2"/>';
  const word=(x,y,str,col='#fff')=>'<text x="'+f(x)+'" y="'+f(y)+'" text-anchor="middle" font-size="'+s+'" font-family="Pixel,system-ui" font-weight="bold" fill="'+col+'" stroke="#120837" stroke-width="4" paint-order="stroke">'+str+'</text>';
  let html='';
  if(arcade&&phase<4&&!Living.dawn()){
    for(const a of rails)html+=path(a,'#8065c9',5);
    for(const a of sparks)if(a.alive){
      const r=a.special?10:max(3,5*u);
      html+='<path fill="'+(a.special?'#69ffff':'#ffda65')+'" d="M'+f(a.x)+' '+f(a.y-r)+'l'+r+' '+r+' '+(-r)+' '+r+' '+(-r)+' '+(-r)+'Z"/>'
    }
    if(!run.ghostDone)html+=path(ghostPath.slice(0,f(run.ghost*ghostPath.length)),'#71ffff');
    for(const v of run.memory?.volley||[])html+=path(v.path.map(foePixel),'#ff9ee8');
    html+=path(historyPath,'#ffdd68',4);
    for(const a of run.life.wings)if(clock<a.end+1&&run.memory?.mode!=='off'){
      const k=Math.ceil(clamp(0,(clock-a.start)/(a.end-a.start),1)*16),points=a.path.slice(0,k).map(foePixel);
      if(points.length){const p=points.at(-1);html+=path(points,'#75fff2',4)+mark(p.x,p.y,9,'#75fff2')}
    }
    if(Living.needs()){const a=Living.heart();html+=mark(a.x,a.y,14,'#ffd35d')+word(a.x,a.y+5,'✦','#451852')}
    if(phase<2&&model.round>=3)for(const b of Living.bridges())if(!b.gap)html+=path([b.a,b.b],'#ff7286',6)
  }
  const next=nextTarget();
  if(next)html+=path([{x:px,y:py},next],'#ffefb0',1);
  if(done.length===3)html+=path([...fieldSites(),fieldSites()[0]],'#76ebbc');
  for(const a of sites.filter(relevant)){
    const r=(a.kind==='bonus'?16:26)*u;
    html+=mark(a.x,a.y,r,a.col)+word(a.x,a.y+s*.36,a.kind==='idea'?'✦':a.kind==='gate'?'Ω':'◆','#fff');
    html+=word(a.x,a.y+r+s,a.kind==='idea'?fieldName(garden.beds[plotIndex(a)].kind):a.label,a.col)
  }
  for(const a of arcade?run.pack:storms){
    if(phase>=4||arcade&&((run.ban[a.i]||0)>clock||a.kind==='titan'&&!run.crown))continue;
    const p=arcade?foePixel(a):a;
    if(a.warning)html+=path([p,foePixel({x:a.tx,y:a.ty})],'#ff7087',4);
    html+=mark(p.x,p.y,(a.kind==='titan'?42:22)*u,'#b11955')+word(p.x,p.y+s*.35,a.kind==='titan'?'♛':'!')
  }
  const r=max(16,30*u);
  html+='<g transform="translate('+f(px)+' '+f(py)+') scale('+(r/30)+')"><circle r="52" stroke="#8affff" fill="#683ddd44" stroke-width="2"/><path d="M-10 -22L-22 -40M10 -22L22 -40" stroke="#ffd944" stroke-width="4"/><path d="M-23 -36l-10 -8 15 -5z M23 -36l10 -8 -15 -5z" fill="#ffe973"/><rect x="-30" y="-23" width="60" height="48" rx="19" fill="ivory" stroke="#ffbd46" stroke-width="3"/><rect x="-25" y="-15" width="50" height="33" rx="14" fill="#150c47"/><path d="M-12 -5v8M12 -5v8" stroke="#e099ff" stroke-width="7" stroke-linecap="round"/><path d="M-4 6Q0 11 4 6" fill="none" stroke="pink" stroke-width="2"/></g>';
  flatLayer.innerHTML=html+Takeoff.svg();
  texts.length=particles.length=0;
  $('dash').style.setProperty('--charge',clamp(0,1-cool/cooldown(),1))
}
function drawSafely(dt){
  if(!flatLayer)try{paint(dt);return}catch{
    // Retry once with software gems, generated sprites and a clean transform.
    ink=three=null;retro=true;document.documentElement.classList.add('retro');rendererName();
    try{canvas.width=canvas.width;ctx.setTransform(ratio,0,0,ratio,0,0);paint(0);return}catch{fallbackLayer()}
  }
  drawFlat()
}
function enhance(){
  if(!model||flatLayer||param.get('fx')==='canvas')return;
  try{studio()}catch{ink=null}
  try{three=workshop()}catch{three=null}
  rendererName()
}
function nextFrame(){
  const id=++frameToken;
  pulseAt=performance.now();
  const tick=time=>{if(id===frameToken)frame(time)};
  if(timerFlight){
    setTimeout(()=>tick(performance.now()),document.hidden?600:active&&!page?33:100);return
  }
  try{requestAnimationFrame(tick)}catch{setTimeout(()=>tick(performance.now()),33)}
}
function runDisplay(){
  nextFrame();drawSafely(0);
  setTimeout(warmSound,100);
  // A browser may drop an outstanding animation frame on sleep. Invalidate
  // it before rescheduling. No time or physics accrue in a hidden tab.
  setInterval(()=>{
    if(!document.hidden&&!page&&!timerFlight&&performance.now()-pulseAt>450){
      timerFlight=true;frame(performance.now());
      // A transient late frame at load, resize or wake should never lock the
      // pilot into timer mode. Only one probe is outstanding during a stall.
      try{requestAnimationFrame(()=>{timerFlight=false;previous=0;nextFrame()})}catch{}
    }
  },400);
  canvas.addEventListener('contextlost',fallbackLayer);
  window.addEventListener('pageshow',ev=>{if(ev.persisted){timerFlight=false;previous=0;nextFrame()}});
}
