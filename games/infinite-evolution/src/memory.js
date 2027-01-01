// A tiny on-device case library. Only a completed order and reinvestment
// promote a player's new loop. No raw inputs are stored, just flown geometry.
const FlightSchool=(()=>{
  const modes=['auto','wide','quick','off'],tiles=15,maxNodes=64;
  const int=x=>Number.isSafeInteger(x)&&x>=0;
  const pts=a=>Array.isArray(a)&&a.length>=3&&a.length<=maxNodes&&a.every(p=>p&&
    Number.isFinite(p.x)&&Number.isFinite(p.y)&&abs(p.x)<4&&abs(p.y)<4);
  const counts=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(int);
  const shape=c=>c&&pts(c.path)&&int(c.round)&&Number.isFinite(c.length)&&c.length>0&&c.length<=6&&
    Number.isFinite(c.area)&&c.area>0&&c.area<4&&counts(c.tries,8)&&counts(c.hits,8)&&int(c.gain);
  const order=a=>a&&pts(a.path)&&Number.isFinite(a.span)&&a.span>=.1&&a.span<2&&
    Number.isFinite(a.t)&&a.t>=0&&a.t<=a.span&&int(a.slot)&&int(a.rotation)&&a.rotation<8;
  const valid=m=>m&&modes.includes(m.mode)&&Array.isArray(m.cards)&&m.cards.length<=4&&m.cards.every(shape)&&
    (!m.pending||shape(m.pending))&&Array.isArray(m.volley)&&m.volley.length<=2&&m.volley.every(order)&&
    counts(m.heat,tiles)&&counts(m.seen,tiles)&&int(m.learned)&&int(m.sent)&&int(m.stars)&&int(m.cleared)&&
    int(m.seeds)&&typeof m.spent==='boolean';
  const zeros=n=>Array(n).fill(0);
  function init(old,q){
    if(run===q&&valid(q.memory))return; // Includes in-flight casts on a reload.
    const prior=old?.id===e.seed+'-'+(model.round-1)&&valid(old.memory)?old.memory:null;
    const m=run.memory={cards:prior?.cards.slice()||[],mode:prior?.mode||'auto',spent:false,volley:[],
      pending:null,heat:zeros(tiles),seen:zeros(tiles),last:-1,learned:prior?.learned||0,
      sent:prior?.sent||0,stars:prior?.stars||0,seeds:prior?.seeds||0,cleared:prior?.cleared||0};
    if(prior){
      // The next wave can anticipate places we actually visited. Influence
      // decays by half per generation and never observes the controls.
      m.heat=prior.seen.map((n,i)=>min(12,n+Math.floor(prior.heat[i]/2)));
      if(prior.pending){
        m.cards.unshift(prior.pending);m.learned++;
        if(m.cards.length>4){
          // Keep the newest example. Retire the least productive older shape.
          let j=1;for(let i=2;i<m.cards.length;i++)if(merit(m.cards[i])<=merit(m.cards[j]))j=i;
          m.cards.splice(j,1);
        }
      }
    }
  }
  function merit(c){return (c.gain+3*c.hits.reduce((s,v)=>s+v,0))/(1+c.tries.reduce((s,v)=>s+v,0))}
  function observe(p){
    const m=run.memory,k=clamp(0,Math.floor(p.x*5),4)+5*clamp(0,Math.floor(p.y*3),2);
    if(k!==m.last){m.seen[k]=min(9,m.seen[k]+1);m.last=k}
  }
  // A polygon's arithmetic mean need not lie inside it. Find an interior
  // anchor using the widest horizontal span on seven evenly spaced slices.
  function sample(path,gain){
    const n=min(path.length,maxNodes);
    if(n<3)return;
    const pts=Array.from({length:n},(_,i)=>path[Math.floor(i*path.length/n)]);
    const top=min(...pts.map(p=>p.y)),bottom=max(...pts.map(p=>p.y));
    let best=0,pivot,area=0,len=0;
    for(let k=1;k<=7;k++){
      const y=top+(bottom-top)*k/8,xs=[];
      let a=pts.at(-1);
      for(const b of pts){
        if((a.y>y)!==(b.y>y))xs.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));
        if(k===1){area+=a.x*b.y-b.x*a.y;len+=hypot(b.x-a.x,b.y-a.y)}
        a=b
      }
      xs.sort((a,b)=>a-b);
      for(let j=1;j<xs.length;j+=2){
        const span=xs[j]-xs[j-1];
        if(span>best){best=span;pivot={x:xs[j]-span*.5,y}}
      }
    }
    if(!pivot)return;
    const card={path:pts.map(p=>({x:(p.x-pivot.x)/unit,y:(p.y-pivot.y)/unit})),area:abs(area)/(2*unit*unit),
      length:len/unit,round:model.round,tries:zeros(8),hits:zeros(8),gain};
    if(shape(card)&&(!run.memory.pending||run.memory.pending.gain<=gain))run.memory.pending=card;
    return card
  }
  function ready(){
    const m=run?.memory;
    return arcade&&m&&phase<4&&m.mode!=='off'&&!m.spent&&m.cards.length>0
  }
  function aimAt(guard=false,skip=null){
    if(!guard&&!phase){
      const a=nextTarget();if(a?.kind==='idea')return a
    }
    const foes=run.pack.filter(a=>a!==skip&&a.kind!=='titan'&&(run.ban[a.i]||0)<=clock);
    const f=foes.find(a=>a.warning>0)||foes.sort((a,b)=>dist(foePixel(a))-dist(foePixel(b)))[0];
    if(f)return {...foePixel(f),foe:f};
    const left=sparks.filter(a=>a.alive&&a.idx!==skip);
    return closest(left)
  }
  function plan(target,skip,partner){
    const m=run.memory,L=e.levels;
    let list=m.cards.map((c,i)=>i).filter(i=>i!==skip);
    if(m.mode==='wide')list=[list.sort((i,j)=>m.cards[j].area-m.cards[i].area)[0]];
    if(m.mode==='quick')list=[list.sort((i,j)=>m.cards[i].length-m.cards[j].length)[0]];
    let best=-Infinity,choice;
    const turns=L.mind>1||model.stage>=3?8:L.mind||model.stage>=1?4:2;
    for(const slot of list){
      const c=m.cards[slot],f=target.foe;
      const span=(.29+min(.65,.31*c.length))*(1-.32*L.compute/(L.compute+2))+(partner?.12:0);
      const lead=f&&!f.warning?min(.38,span):0;
      const x=clamp(.04*w,target.x+(f?.vx||0)*arcBounds.w*lead,.96*w);
      const y=clamp(arcBounds.t,target.y+(f?.vy||0)*arcBounds.h*lead,arcBounds.t+arcBounds.h);
      const scale=unit*min(1+.26*L.tools/(L.tools+2),.31/Math.sqrt(c.area));
      for(let rot=0;rot<8;rot+=8/turns){
        const X=cos(rot*PI/4)*scale,Y=sin(rot*PI/4)*scale;
        const path=c.path.map(p=>({x:x+p.x*X-p.y*Y,y:y+p.x*Y+p.y*X}));
        // Test only visible, currently available objects. Past results teach
        // the planner how reliably each orientation catches moving targets.
        let value=2*(c.hits[rot]+1)/(c.tries[rot]+2)-span*(f?5:1);
        for(const a of sparks)if(a.alive&&withinLoop(a,path))value+=a.special?3:.32;
        for(const a of run.pack)if(a.kind!=='titan'&&(run.ban[a.i]||0)<=clock&&withinLoop(foePixel(a),path))value+=2;
        if(!phase)for(const a of leaves)if(relevant(a)&&withinLoop(a,path))value+=garden.beds[plotIndex(a)].kind===model.fieldHint?6:3;
        if(value>best){
          best=value;choice={slot,rotation:rot,path:path.map(fromField),span,t:0,partner}
        }
      }
    }
    return order(choice)?choice:null
  }
  function cast(){
    if(!ready()||page)return false;
    const m=run.memory,a=aimAt();if(!a)return false;
    const first=plan(a,-1,false);if(!first)return false;
    m.volley.push(first);
    if(model.round>=6&&m.cards.length>1){
      const b=aimAt(true,a.foe??a.idx),second=b&&plan(b,first.slot,true);
      if(second)m.volley.push(second)
    }
    m.spent=true;m.sent+=m.volley.length;
    active=true;unlock();ping('send',0,a.x/w);arcadeHud();save();
    return true
  }
  function tick(dt){
    const m=run.memory;
    for(let j=m.volley.length-1;j>=0;j--){
      const a=m.volley[j];a.t+=dt;if(a.t<a.span)continue;
      m.volley.splice(j,1);
      const c=m.cards[a.slot],n=run.power,b=done.length,f=parries;
      if(!c)continue;
      ignite(a.path.map(foePixel),true);
      c.tries[a.rotation]++;
      if(run.power>n||parries>f||done.length>b)c.hits[a.rotation]++;
      m.stars+=run.power-n;m.seeds+=done.length-b;m.cleared+=parries-f;save()
    }
  }
  function paint(z,trace){
    const m=run.memory;
    if(ready()&&!phase&&!casting){
      const a=aimAt();
      if(a){
        const d=max(18,u*42),s=max(3,u*6),b=low?0:sin(z*5)*u*2;
        for(const k of [-1,1])for(const j of [-1,1]){
          const x=a.x+(d+b)*k,y=a.y+(d+b)*j;
          line(x,y,x-s*k,y,'#ffb6ff',2);line(x,y,x,y-s*j,'#ffb6ff',2);
        }
      }
    }
    for(const a of m.volley){
      const pts=a.path.map(foePixel),i=min(pts.length-1,Math.floor(a.t/a.span*pts.length));
      const col=a.partner?'#8cffff':'#ffabf9';
      ctx.save();ctx.setLineDash([4,5]);trace(pts,col,1.5);ctx.setLineDash([]);
      trace(pts.slice(0,i+1),col,max(2,5*u));
      const p=pts[i];orb(p.x,p.y,39*u,col,.6);sprite(a.partner?'echo':'ally',p.x,p.y,32*u,z);
      ctx.restore()
    }
  }
  function hud(){
    const b=$('echo');if(!b)return;
    const visible=ready(),team=model.round>=6&&run.memory.cards.length>1;
    const id=[!!visible,fr,team,phase].join();
    if(b.dataset.school===id)return;
    b.dataset.school=id;
    b.hidden=!visible;
    if(visible)control('echo',t('Echo','Écho')+(team?' duo':''),
      !phase?t('Echo · E · Loop the marked seed','Écho · E · Encercle la graine ciblée'):t('Echo · E · Intercept a rival','Écho · E · Intercepte un rival'))
  }
  function tune(k){
    if(!arcade||!run?.memory||!modes.includes(k))return;
    run.memory.mode=k;
    if(k==='off'){
      run.ghostDone=true;run.memory.volley=[];
    }
    arcadeHud();save()
  }
  function book(){
    if(!arcade||!run?.memory)return '';
    const m=run.memory,buttons=[t('Adapt','Adapter'),t('Widest','Plus vaste'),t('Fastest','Plus rapide'),t('Off','Désactiver')];
    function glyph(c){
      const size=max(.01,...c.path.map(p=>max(abs(p.x),abs(p.y))));
      const d=c.path.map(p=>Math.round(p.x*37/size+50)+','+Math.round(p.y*37/size+50)).join(' ');
      return '<svg style="width:60px;height:60px;vertical-align:middle" viewBox="0 0 100 100" aria-hidden="true"><polygon points="'+d+'" fill="#d8a6ff38" stroke="#97ffff" stroke-width="3"/><circle cx="50" cy="50" r="4" fill="#ffda77"/></svg>'
    }
    return '<h3>'+t('Loop school','École de boucles')+'</h3><p>'+
      t('Cross your trail, deliver and reinvest. Your last loop flies again. Echo (E) sends one learned loop to the marked seed or, after harvest, toward a rival. A moving rival can escape. At flight six, two stored loops can work together.',
      'Recoupe ta traînée, livre et réinvestis. Ton double refait ta dernière boucle. Écho (E) lance une boucle apprise sur la graine ciblée ou, après la récolte, vers un rival. Un rival peut s’échapper. Dès le sixième vol, deux boucles apprises peuvent agir ensemble.')+'</p>'+
      '<div class="inline">'+modes.map((k,i)=>'<button data-tune="'+k+'" aria-pressed="'+(m.mode===k)+'">'+(m.mode===k?'✓ ':'')+buttons[i]+'</button>').join('')+'</div>'+
      '<p>'+t('Learned ','Boucles apprises ')+m.learned+' · '+t('Sent ','Envois ')+m.sent+' · ★ '+m.stars+' · '+t('Seeds ','Graines ')+m.seeds+' · '+t('Parries ','Parades ')+m.cleared+'</p>'+
      m.cards.map(c=>'<div>'+glyph(c)+t('Gen ','Gén. ')+c.round+' · '+t('Hits ','Réussites ')+c.hits.reduce((a,b)=>a+b,0)+'/'+c.tries.reduce((a,b)=>a+b,0)+'</div>').join('')+
      (m.pending?'<p>'+t('Next lesson','Prochaine leçon')+glyph(m.pending)+'</p>':'');
  }
  return {init,observe,sample,cast,tick,paint,hud,tune,book,ready,valid};
})();
function sendEcho(){return FlightSchool.cast()}
function tuneEcho(k){FlightSchool.tune(k)}
function memoryBook(){return FlightSchool.book()}
