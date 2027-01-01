// Local pace recording. A ghost is a drawing on the active course. No replay
// point is passed to steering, collision, field work, rivals or settlement.
const Pace=(()=>{
  // A track is [round, decimation, elapsedMs, position, elapsedMs, position, …].
  // Two 12-bit coordinates cover the board plus one board-width of overscan
  // at either edge. A negative code denotes the portrait course, whose actual
  // bays differ from landscape. Never interpolate across a layout change.
  const cap=400, interval=60, radix=4096, range=radix*radix, scale=(radix-1)/3;
  const integer=Number.isSafeInteger;
  let tracks=[],source=null,replay=null;
  function reset(){
    tracks=[];source=replay=null
  }
  function valid(record){
    if(!record||record.v!==1||!integer(record.seed)||record.seed<0||record.seed>4294967295||
      record.seed!==sprintSeed||!Array.isArray(record.tracks)||record.tracks.length>4)return false;
    let round=0,last=-1;
    for(const a of record.tracks){
      if(!Array.isArray(a)||a.length<4||a.length>2+2*cap||a.length%2||
        !integer(a[0])||a[0]<=round||a[0]>4||!integer(a[1])||a[1]<0||a[1]>40)return false;
      round=a[0];
      for(let j=2;j<a.length;j+=2){
        const t=a[j],v=a[j+1];
        if(!integer(t)||t<0||t<last||(j>2&&t===last)||!integer(v)||v< -range||v>=range)return false;
        last=t
      }
    }
    return true
  }
  function restore(record){
    reset();
    if(!valid(record))return false;
    tracks=record.tracks.map(a=>a.slice());return true
  }
  function profile(){return {v:1,seed:sprintSeed,tracks:tracks.map(a=>a.slice())}}
  const quant=x=>Math.max(0,Math.min(radix-1,Math.round((1+x)*scale)));
  function tick(){
    if(!sprint||phase>=4||!arcBounds||!model)return;
    const n=model.round,t=Math.round(Sprint.elapsed()),b=arcBounds;
    if(!integer(n)||n<1||n>4||!integer(t)||t<0||!(b.w>0&&b.h>0))return;
    const packed=quant((px-b.l)/b.w)+radix*quant((py-b.t)/b.h);
    if(!integer(packed))return;
    const code=narrow?-packed-1:packed;
    const a=tracks.at(-1);
    if(a&&(t<a.at(-2)||n<a[0]))return;
    if(!a||a[0]!==n){tracks.push([n,0,t,code]);return}
    // Update a provisional endpoint in place. A checkpoint therefore retains
    // the last position even when made between two regular sample times.
    const size=a.length;
    if(t===a[size-2]||size>=6&&a[size-2]-a[size-4]<interval*2**a[1]){
      a[size-2]=t;a[size-1]=code;return
    }
    a.push(t,code);
    if(a.length>2+2*cap){
      // 401 samples → 201, keeping the original start and the current end.
      for(let j=1;j<=cap/2;j++){
        a[2+2*j]=a[2+4*j];a[3+2*j]=a[3+4*j]
      }
      a.length=4+cap;a[1]++
    }
  }
  function at(a,t){
    if(t<a[2]||t>a.at(-2))return null;
    let lo=1,hi=a.length/2-1;
    while(lo<hi){
      const mid=Math.ceil((lo+hi)/2);
      if(a[mid*2]<=t)lo=mid;else hi=mid-1
    }
    const i=lo*2,j=i+2<a.length?i+2:i;
    if((a[i+1]<0)!==narrow||(a[j+1]<0)!==narrow)return null;
    const left=narrow?-1-a[i+1]:a[i+1],right=narrow?-1-a[j+1]:a[j+1];
    const q=i===j?0:(t-a[i])/(a[j]-a[i]);
    const x=left%radix,dx=right%radix-x,y=Math.floor(left/radix);
    const dy=Math.floor(right/radix)-y,b=arcBounds;
    return {x:b.l+b.w*((x+dx*q)/scale-1),y:b.t+b.h*((y+dy*q)/scale-1),flip:dx<0?-1:1}
  }
  function draw(record,z){
    if(!record||!sprint||!ctx||!model||phase>=4||!arcBounds)return;
    if(source!==record){
      // Cache an isolated copy of the best, separate from the recording.
      source=record;replay=valid(record)?record.tracks.map(a=>a.slice()):null
    }
    const a=replay?.find(leg=>leg[0]===model.round);
    if(!a)return;
    const t=Sprint.elapsed();
    if(!Number.isFinite(t))return;
    const p=at(a,t);if(!p)return;
    const r=Math.max(14,25*u);
    // Fade out where the pilots overlap. Only the live Luma casts a field.
    const opacity=Math.min(.69,(Math.hypot(px-p.x,py-p.y)-r*1.55)/(r*2.2));
    if(!(opacity>0))return;
    ctx.save();
    try{
      ctx.globalAlpha=opacity;
      if(!low){
        let prev=p;
        const dot=Math.max(2,Math.round(3*u));
        for(let k=1;k<=6;k++){
          const q=at(a,t-37*k);if(!q||Math.hypot(q.x-p.x,q.y-p.y)>r*5)break;
          if(Math.hypot(q.x-prev.x,q.y-prev.y)<dot*1.4)continue;
          ctx.globalAlpha=opacity*(7-k)/6;
          ctx.fillStyle=k%2?'#7ffff6':'#d3ffff';
          ctx.fillRect(Math.round(q.x)-dot,Math.round(q.y)-dot,2*dot,2*dot);
          if(k===3)twinkle(q.x,q.y,dot*1.9,'#e7ffff');
          prev=q
        }
        ctx.globalAlpha=opacity;orb(p.x,p.y,1.5*r,'#47fff2',.44)
      }
      sprite('echo',p.x,p.y,r,low?0:z,p.flip);
      // A tiny checkered pennant distinguishes this runner from a helper.
      const d=Math.max(2,Math.round(3*u)),x=Math.round(p.x)-2*d,y=Math.round(p.y-r)-3*d;
      for(let j=0;j<2;j++)for(let i=0;i<4;i++){
        ctx.fillStyle=(i+j)%2?'#4de4ef':'#f6ffff';
        ctx.fillRect(x+i*d,y+j*d,d,d)
      }
    }finally{ctx.restore()}
  }
  return {reset,tick,profile,valid,restore,draw}
})();
