// All coordinates, targets and velocities are fractions of the arena. Distances
// and speeds use its shorter side. Only the returned objects hold mutable state.
const Foes=(()=>{
  const {sin,cos,hypot,min,max,PI}=Math,turn=2*PI;
  const limit=(x,a=.045,b=.955)=>max(a,min(b,x));
  const difficulty=(r,s)=>limit((r-1)*.036+s*.086,0,1);
  // The two patrols trace perpendicular figure eights at near-constant speed.
  function point(f){
    const a=f.phase,p=sin(2*a),q=cos(a);
    f.x=.5+f.ax*(f.cross?q:p);f.y=.5+f.ay*(f.cross?p:q);
  }
  function wave(seed,round,stage){
    let z=(seed^Math.imul(0x9e3779b9,round)^Math.imul(stage+1,0x85ebca6b))>>>0;
    const draw=()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296};
    const count=round===1?2:min(6,3+Math.floor(round/4));
    const pads=[[.82,.30],[.5,.84],[.65,.51],[.295,.84],[.86,.68],[.39,.38]];
    return Array.from({length:count},(_,i)=>{
      const boss=round%4===0&&i===count-1;
      const kind=boss?'titan':['chaser','slicer','mimic'][i%3];
      const [x,y]=round===1&&i===0?[.86,.68]:pads[i];
      const f={i,kind,x:x+.056*(draw()-.5),y:y+.056*(draw()-.5),vx:0,vy:0,
        warning:0,charging:false,tx:0,ty:0,phase:turn*draw(),side:draw()<.5?-1:1,
        wait:(round===1?2.05:boss?.52:.88+.35*i)+.32*draw(),rest:0};
      if(boss)f.mask=(round/4-1)%3;
      if(kind==='slicer'){
        f.cross=i===4;f.ax=.33+.044*draw();f.ay=.31+.052*draw();
        f.phase=(f.cross?.25:0)+.13*(draw()-.5);
        if(round===1)f.side=1;
        point(f);
      }
      if(kind==='mimic'){f.trail=[];f.sample=0}
      f.tx=f.x;f.ty=f.y;return f;
    });
  }
  function patrol(f,dt,W,H,speed){
    const a=f.phase,p=2*cos(2*a),q=-sin(a);
    const tangent=hypot(W*f.ax*(f.cross?q:p),H*f.ay*(f.cross?p:q));
    f.phase=(a+f.side*speed*dt/tangent)%turn;
    point(f);
  }
  // Mark the endpoint once, allowing a dodge after the telegraph appears.
  function lock(f,p,W,H,d,first,heat){
    const boss=f.kind==='titan',copy=f.kind==='mimic';
    const lead=first?0:boss?.30+.12*d:copy?.24:.09+.16*d;
    let dx=(p.x-f.x)*W,dy=(p.y-f.y)*H;
    if(copy&&f.trail.length>1){
      // Cut across the player's recent route. Reversing direction fools it.
      dx+=limit((p.x-f.trail[0][0])*W*.53,-.24,.24);
      dy+=limit((p.y-f.trail[0][1])*H*.53,-.24,.24);
    }else{
      dx+=limit((p.vx||0)*W*lead,-.27,.27);
      dy+=limit((p.vy||0)*H*lead,-.27,.27);
    }
    // Choose a nearby crossing from prior *visible* flights. Never inspect
    // future movement, the queued pointer path, keys or the player's aim.
    f.cut=false;f.bow=null;
    if((copy||f.mask===2)&&heat?.length===15){
      let target=null,best=0;
      for(let j=0;j<15;j++){
        const x=(j%5+.5)/5,y=(Math.floor(j/5)+.5)/3;
        const r=hypot((x-p.x)*W,(y-p.y)*H);
        if(r>(boss?.58:.42)||!heat[j])continue;
        const merit=heat[j]/(1+6*r);
        if(merit>best){best=merit;target={x,y}}
      }
      if(target){
        const k=boss?.8:.52;
        dx+=limit(((target.x-f.x)*W-dx)*k,-.30,.30);
        dy+=limit(((target.y-f.y)*H-dy)*k,-.30,.30);
        f.cut=true
      }
    }
    const length=hypot(dx,dy)||1,range=first?.36:boss?.98+.21*d:copy?.53+.17*d:.61+.18*d;
    const k=min(range,length+.115)/length;
    f.tx=limit(f.x+k*dx/W);f.ty=limit(f.y+k*dy/H);
    f.wind=first?.94:boss?.91-.13*d:copy?.76-.14*d:.72-.16*d;
    f.strike=first?.96:boss?1.72+.39*d:1.38+.41*d;
    if(f.mask===1){
      // Halo follows a finite quadratic arc whose complete path is shown
      // before motion. March by sampled arc length to cap physical speed.
      const cx=limit((f.x+f.tx)*.5-limit(dy*k*.73,-.39,.39)*f.side/W);
      const cy=limit((f.y+f.ty)*.5+limit(dx*k*.73,-.39,.39)*f.side/H);
      f.bow=Array.from({length:12},(_,i)=>{
        const a=(i+1)/12,b=1-a;
        return {x:f.x*b*b+2*cx*b*a+f.tx*a*a,y:f.y*b*b+2*cy*b*a+f.ty*a*a}
      });
      f.wind+=.12
    }
    f.warning=.001;
  }
  function hunt(f,list,dt,time,p,W,H,d,first){
    const boss=f.kind==='titan',copy=f.kind==='mimic';
    let x=p.x,y=p.y;
    if(copy&&f.trail.length){
      [x,y]=f.trail[0];
    }
    let dx=(x-f.x)*W,dy=(y-f.y)*H;
    const l=hypot(dx,dy)||1;
    // Break off after a rush and circle before tracking again.
    const approach=f.rest>0?-.66:1;
    const bank=f.side*(f.rest>0?.82:boss?.49:.18*sin(time*3+f.phase));
    let sx=(dx*approach-dy*bank)/l,sy=(dy*approach+dx*bank)/l;
    for(const other of list){
      if(other===f)continue;
      const x=(f.x-other.x)*W,y=(f.y-other.y)*H,r=hypot(x,y);
      if(r>0&&r<.21){const push=(.21-r)*8/r;sx+=x*push;sy+=y*push}
    }
    const speed=first?.21:boss?.29+.12*d:copy?.41+.19*d:.37+.22*d;
    const k=speed/max(.4,hypot(sx,sy)),blend=1-Math.exp(-dt*(boss?4:7));
    f.vx+=(k*sx/W-f.vx)*blend;f.vy+=(k*sy/H-f.vy)*blend;
    const move=dt*min(1,speed/max(.001,hypot(f.vx*W,f.vy*H)));
    f.x=limit(f.x+f.vx*move);f.y=limit(f.y+f.vy*move);
  }
  function advance(list,dt,clock,player,aspect,round,stage,heat,ban={},crown=1){
    if(!(dt>0)||!list.length)return list;
    const W=max(1,aspect),H=max(1,1/aspect),d=difficulty(round,stage),first=round===1;
    // A single warning lane avoids stacked surprise attacks. The oldest ready
    // foe goes first. Patrols stay in motion throughout the duel.
    let ready=null,busy=false;
    const hidden=f=>(ban[f.i]||0)>clock||(f.kind==='titan'&&!crown);
    for(const f of list){
      if(f.kind==='slicer')continue;
      if(hidden(f)){
        // Cancel a parried attack. Coming out of stun always requires a
        // fresh visible windup before the rival can launch again.
        f.warning=0;f.charging=false;f.bow=null;f.rest=0;
        f.wait=max(f.wait,.41);f.vx=f.vy=0;
        continue
      }
      if(f.kind==='mimic'){
        f.sample-=dt;
        if(f.sample<=0){
          f.trail.push([player.x,player.y]);if(f.trail.length>7)f.trail.shift();
          f.sample+=.091;
        }
      }
      if(f.warning>0||f.charging||f.rest>.42)busy=true;
      f.rest=max(0,f.rest-dt);
      if(!f.warning&&!f.charging){
        f.wait-=dt;
        if(f.wait<=0&&(!ready||f.wait<ready.wait))ready=f;
      }
    }
    if(!busy&&ready)lock(ready,player,W,H,d,first,heat);
    for(const f of list){
      if(hidden(f))continue;
      const x=f.x,y=f.y;
      if(f.kind==='slicer'){
        patrol(f,dt,W,H,first?.205:.31+.19*d);
      }else if(f.warning){
        f.warning+=dt/f.wind;
        if(f.warning>=1){f.warning=0;f.charging=true}
      }else if(f.charging){
        let budget=dt*f.strike;
        while(budget>0){
          const a=f.bow?.[0],tx=a?a.x:f.tx,ty=a?a.y:f.ty;
          const dx=tx-f.x,dy=ty-f.y,r=hypot(dx*W,dy*H);
          if(r>budget){f.x+=dx*budget/r;f.y+=dy*budget/r;break}
          f.x=tx;f.y=ty;budget-=r;
          if(a){f.bow.shift();if(f.bow.length)continue}
          f.charging=false;f.rest=.62;
          f.wait=(f.kind==='titan'?1.39:2.04)-.44*d+.19*sin(f.phase+clock);
          break
        }
      }else hunt(f,list,dt,clock,player,W,H,d,first);
      f.vx=(f.x-x)/dt;f.vy=(f.y-y)/dt;
    }
    return list;
  }
  return {wave,advance};
})();
