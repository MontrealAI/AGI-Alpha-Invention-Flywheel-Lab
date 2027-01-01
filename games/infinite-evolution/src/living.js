// Living Loop Ω. The only instructions are bounded geometric programs. Field
// actions and the dry runs share Genome.plan; probes never touch the economy.
const Living=(()=>{
  const edition='duet'; // substituted in isolated comparisons, never from a URL
  const amber='#ffdf6d', mint='#66fff2', rose='#ffa4fc', scarlet='#ff6c82';
  const integer=n=>Number.isSafeInteger(n)&&n>=0&&n<1e8;
  const point=p=>p&&[p.x,p.y].every(v=>Number.isFinite(v)&&abs(v)<64);
  const series=p=>Array.isArray(p)&&p.length===16&&p.every(point)&&abs(p.reduce((v,b,i)=>v+b.x*p[(i+1)%16].y-b.y*p[(i+1)%16].x,0))>1e-8;
  const result=n=>n&&[n.stars,n.blocks,n.seeds].every(integer)&&n.stars<=110&&n.blocks<=128&&n.seeds<=5&&typeof n.paired==='boolean'&&(n.sun===undefined||typeof n.sun==='boolean');
  const quality=h=>h.stars+4*h.blocks+6*h.seeds+(h.sun===true?1:0);
  const tags=['root','shape','aim','lead','tempo','duet','role','splice'];
  let flashes=[],harp=null,lastHud='',firstTurn=0,pressed=null;
  const state=()=>run.life;
  const get=id=>state().nodes.find(n=>n.id===id);
  const enabled=()=>run.memory?.mode!=='off';
  const dawn=()=>arcade&&model.round===1&&!run.loops&&!phase&&!done.length;
  const center=()=>foePixel({x:.5,y:.5});
  function valid(s){
    if(!s||(s.seal!=null&&!['stroke','thief','link','rival','heart'].includes(s.seal))||!Array.isArray(s.nodes)||s.nodes.length>24||![s.last,s.blooms,s.duets,s.grand,s.winner,s.lead,s.pair,s.newborn,s.rejects,s.starts].every(integer))return false;
    const ids=new Set();
    for(const n of s.nodes){
      if(!n||!Genome.valid(n.p)||!result(n)||(n.duel&&(![n.duel.value,n.duel.reference,n.duel.round].every(integer)||n.duel.value<=n.duel.reference))||![n.id,n.round,n.mate,n.parent,n.rejected,n.runs].every(integer)||
        !n.id||ids.has(n.id)||n.id>s.last||n.parent>=n.id||n.mate>=n.id||!tags.includes(n.method)||![n.before,n.after].every(Number.isFinite))return false;
      const parent=s.nodes.find(a=>a?.id===n.parent);
      if(n.parent===0){
        if(n.p.depth!==0||n.method!=='root'||n.mate||n.before||n.after)return false
      }else if(n.method==='root'||n.p.depth<1||n.after<=n.before||
        parent&&(parent.p?.depth+1!==n.p.depth||parent.round>=n.round))return false;
      if(n.duel&&(n.p.depth<2||n.duel.round<n.round))return false;
      ids.add(n.id)
    }
    if(![s.lead,s.pair,s.winner,s.grand,s.newborn,s.chosen||0].every(k=>!k||ids.has(k)))return false;
    if(s.grand&&!s.nodes.some(n=>n.id===s.grand&&n.duel))return false;
    const timed=n=>Number.isFinite(n)&&n>=-50&&n<=1e9;
    return [s.opener,s.charge,s.birth,s.beat,s.lost,s.next].every(timed)&&point(s.rival)&&
      Array.isArray(s.stolen)&&s.stolen.length<=28&&s.stolen.every(i=>integer(i)&&i<110)&&new Set(s.stolen).size===s.stolen.length&&
      Array.isArray(s.trials)&&s.trials.length<=24&&s.trials.every(q=>q&&integer(q.id)&&integer(q.round)&&tags.includes(q.method)&&[q.a,q.b].every(Number.isFinite))&&
      Array.isArray(s.wings)&&s.wings.length<=2&&s.wings.every(a=>a&&ids.has(a.id)&&timed(a.start)&&timed(a.end)&&a.end>a.start&&a.end-a.start<=2&&series(a.path)&&(!a.other||series(a.other))&&
        typeof a.met==='boolean'&&typeof a.closed==='boolean'&&a.closed===!!a.h&&(!a.h||result(a.h)))
  }
  function trim(){
    const s=state();
    while(s.nodes.length>24){
      const fixed=new Set([s.lead,s.pair,s.grand,s.winner,s.newborn,s.chosen,...s.wings.map(a=>a.id)]);
      for(const id of [...fixed])fixed.add(get(id)?.parent);
      const i=s.nodes.findIndex(n=>!fixed.has(n.id)&&n.id!==1);
      s.nodes.splice(i<0?0:i,1)
    }
  }
  function add(p,parent,mate,method,before=0,after=0){
    const s=state(),n={id:++s.last,round:model.round,p,parent,mate,method,before,after,stars:0,seeds:0,blocks:0,paired:false,runs:0,rejected:0};
    s.nodes.push(n);return n
  }
  function init(old,q){
    firstTurn=0;pressed=null;harp=null;flashes=[];lastHud='';
    if(run===q&&valid(q.life)&&!q.life.stolen.some(i=>q.gone.includes(i)))return;
    const prev=valid(old?.life)?old.life:null;
    const s=run.life={seal:null,nodes:prev?.nodes||[],last:prev?.last||0,duets:prev?.duets||0,blooms:prev?.blooms||0,
      grand:prev?.grand||0,winner:prev?.winner||0,rejects:prev?.rejects||0,trials:prev?.trials||[],
      lead:prev?.lead||0,pair:prev?.pair||0,wings:[],stolen:[],starts:0,newborn:0,
      charge:0,opener:0,beat:-5,birth:-5,lost:-5,next:.34,rival:{x:.94,y:.15}};
    if(!prev)return;
    // Deploy a learned shape only after its order is delivered and financed.
    if(prev.newborn){
      if(!s.lead)s.lead=prev.newborn;
      else s.pair=prev.newborn
    }
    if(prev.chosen&&get(prev.chosen)){
      const leader=s.lead;s.lead=prev.chosen;
      if(s.lead===s.pair)s.pair=leader===s.lead?0:leader
    }
    if(enabled()&&s.lead)run.ghostDone=true;
    if(!enabled()||edition==='fixed')return;
    const budget=min(16,7+e.levels.mind+e.levels.compute+e.levels.tools);
    for(const slot of ['lead','pair']){
      const root=get(s[slot]),a=prev.wings.find(w=>w.id===root?.id&&w.closed&&w.h);
      if(!root||!a||!quality(a.h)||root.id===prev.chosen)continue;
      const mate=get(s[slot==='lead'?'pair':'lead']);
      const card=mate?{...mate,path:mate.p.path,purpose:mate.p.purpose,duration:mate.p.duration}:null;
      const test=Genome.evolve(root.p,a.h,card,budget,(e.seed^Math.imul(root.id,10607)^Math.imul(model.round,25703))>>>0);
      if(test.accepted){
        const n=add(test.program,root.id,test.method==='splice'?mate?.id||0:0,test.method,test.before,test.after);
        s[slot]=n.id;
        // A parent can still forage alongside an unproven child.
        if(!s.pair&&slot==='lead'&&model.round>=3)s.pair=root.id
      }else{
        root.rejected++;s.rejects++;s.trials.push({round:model.round,id:root.id,method:test.method,a:test.before,b:test.after});
        if(s.trials.length>24)s.trials.shift()
      }
      if(!prev.pair&&slot==='lead')break
    }
    trim()
  }
  const event=(p,level,color)=>{flashes.push({...fromField(p),t:clock,level,color});if(flashes.length>6)flashes.shift()};
  function learn(card,path,h){
    if(!card)return;
    const s0=state(),was=s0.seal;
    // Only the player's own stroke may open a bud. A pupil can set up
    // the crossing, but cannot make a new invention or finish an order alone.
    const wild=model.round>=2&&phase<=1&&withinLoop(heart(),path);
    const prey=model.round>=3&&withinLoop(foePixel(s0.rival),path)&&clock>=s0.beat;
    if(model.round>=2&&phase<=1&&!was){
      s0.seal=wild?'heart':prey?'thief':h.blocks?'rival':model.round===2&&quality(h)?'stroke':null;
      if(wild){const q=heart();event(q,2,amber);burst(q.x,q.y,amber,23);ping('bud');h.sun=true}
      if(s0.seal){s0.opener=clock+2;smile=.8;sync()}
    }
    if(model.round>=3&&withinLoop(foePixel(state().rival),path)&&clock>=state().beat){catchRival();h.blocks++}
    if(!quality(h)){witness(path,true);return}
    const s=state(),purpose=h.blocks||h.sun?'guard':h.seeds?'grow':'gather';
    const time=path[0].at??firstTurn;
    const p=Genome.seed({...h,purpose,path:card.path,duration:min(1.6,max(.56,clock-time))});
    if(!p)return;
    const first=!s.blooms;
    const n=add(p,0,0,'root');
    Object.assign(n,h);n.runs=1;
    if(!s.newborn||quality(h)>quality(get(s.newborn)))s.newborn=n.id;
    s.blooms++;s.birth=clock;s.opener=clock+2.15;s.charge=clock+1.35;
    const c=path.reduce((p,a)=>({x:p.x+a.x/path.length,y:p.y+a.y/path.length}),{x:0,y:0});
    event(c,1,amber);ping('bud',0,c.x/w);smile=.92;
    if(first)pop(t('✦ Your first pupil!','✦ Ton premier élève !'),2.3);

    witness(path,true);trim()
  }
  // Segment contact, including strokes at different sampling rates.
  function cross(a,b,c,d){
    const u=b.x-a.x,v=b.y-a.y,r=d.x-c.x,k=d.y-c.y,m=u*k-v*r;
    if(abs(m)<1e-8)return null;
    const j=((c.x-a.x)*k-(c.y-a.y)*r)/m,h=((c.x-a.x)*v-(c.y-a.y)*u)/m;
    return j>=0&&j<=1&&h>=0&&h<=1?{x:a.x+u*j,y:a.y+v*j}:null
  }
  function meet(one,two){
    for(let i=0;i<one.length;i++)for(let j=0;j<two.length;j++){
      const p=cross(one[i],one[(i+1)%one.length],two[j],two[(j+1)%two.length]);if(p)return p
    }
  }
  
  const liveFoes=()=>run.pack.filter(a=>!(a.kind==='titan'&&!run.crown)&&(run.ban[a.i]||0)<=clock);
  function launch(){
    const s=state(),wings=s.wings;
    const list=[s.lead];
    if(edition==='duet'&&s.pair&&s.lead!==s.pair&&model.round>=3)list.push(s.pair);
    // One field budget. A second pilot splits available area with its partner.
    // Extra capacity comes from funded instruments, never from a new identity.
    const strength=e.levels.tools+e.levels.compute;
    const scale=unit*(.82+.18*strength/(strength+4))/Math.sqrt(list.length);
    const translate=p=>({x:p.x/scale,y:p.y/scale});
    let partner=null;
    for(const id of list){
      const n=get(id);if(!n)continue;
      const frozen=edition==='fixed';
      const scene={width:w/scale,height:h/scale,me:translate(lumaPt()),partner,
        stars:sparks.filter(a=>a.alive).map(translate),seeds:leaves.filter(relevant).map(translate),
        foes:liveFoes().map(a=>({...translate(foePixel(a)),vx:a.vx*arcBounds.w/scale,vy:a.vy*arcBounds.h/scale}))};
      const projection=program=>{
        const plan=Genome.plan(program,scene);if(!plan)return null;
        if(frozen)Object.assign(plan,translate(center()));
        const convert=(x,y)=>plan.path.map(p=>fromField({x:(p.x+x)*scale,y:(p.y+y)*scale}));
        let points=convert(plan.x,plan.y);
        if(partner){
          // Compare a separate foraging pass to twelve possible links. The
          // second pupil gets no credit for work inside its partner's loop.
          const ally=wings[0].path.map(foePixel),space=scene.stars.concat(scene.seeds);
          const incoming=space.map(a=>({x:a.x*scale,y:a.y*scale})).map((p,i)=>({p,weight:i<scene.stars.length?1:6})).filter(z=>!withinLoop(z.p,ally));
          const urgency=run.crown?13:bridges().some(a=>!a.gap)?3:0;
          const worth=path=>{
            const poly=path.map(foePixel);
            if(poly.some(p=>p.x<8||p.x>w-8||p.y<42||p.y>h-48))return -1;
            const use=incoming.reduce((v,a)=>v+(withinLoop(a.p,poly)?a.weight:0),0);
            if(!use)return 0;
            return use+(meet(poly,ally)?urgency+program.duet*1.55:0)
          };
          let high=worth(points);
          const span=a=>a.reduce((sum,p)=>sum+hypot(p.x,p.y),0)/a.length;
          const spacing=(span(plan.path)+span(get(wings[0].id).p.path))*.8;
          for(let k=0;k<12;k++){
            const v=TAU*k/12,x=partner.x+spacing*cos(v),y=partner.y+spacing*sin(v);
            const q=convert(x,y),yieldNow=worth(q);
            if(yieldNow>high){high=yieldNow;points=q;plan.x=x;plan.y=y}
          }
        }
        return {...plan,points}
      };
      const plan=projection(n.p);if(!plan)continue;
      const parent=get(n.parent);
      const start=clock+plan.delay+(partner?.14:0);
      wings.push({id:n.id,start,end:start+plan.duration,path:plan.points,
        other:parent?projection(parent.p)?.points||null:null,closed:false,met:false});
      partner={x:plan.x,y:plan.y}
    }
    s.starts++;s.next=1e8;save()
  }
  function witness(path,player=false,own=null){
    if(edition!=='duet')return;
    const s=state();
    for(const b of s.wings){
      if(b===own||b.met||!b.h||!quality(b.h)||clock>b.end+1.25||!b.closed||clock<b.end)continue;
      const pos=meet(path,b.path.map(foePixel));
      if(!pos)continue;
      b.met=true;if(own)own.met=true;
      if(player&&!s.seal&&phase<=1){s.seal='link';sync()}
      if(b.h)b.h.paired=true;
      get(b.id).paired=true;
      s.duets++;s.opener=clock+4;s.charge=clock+2.6;run.comet=max(run.comet,clock+2.2);cool=0;
      event(pos,2,rose);ping('lace',0,pos.x/w);burst(pos.x,pos.y,rose,30);
      const boss=run.pack.find(a=>a.kind==='titan');
      if(boss&&run.crown)shiftImpact(boss,foePixel(boss));
      float(pos,player?t('Duet!','Duo !'):t('Star bridge!','Pont stellaire !'));return
    }
  }
  const targets=path=>({
    stars:sparks.filter(p=>p.alive&&withinLoop(p,path)),
    seeds:leaves.filter(p=>relevant(p)&&withinLoop(p,path)),
    blocks:liveFoes().filter(a=>a.kind!=='titan'&&withinLoop(foePixel(a),path))
  });
  function close(a){
    const s=state(),n=get(a.id),path=a.path.map(foePixel);
    const objects=targets(path),limit=max(0,harvest-done.length);
    // A frozen opportunity set at closure, changing only the parent's route.
    const count=o=>o.stars.length+4*o.blocks.length+6*min(limit,o.seeds.length);
    const reference=a.other?count(targets(a.other.map(foePixel))):null;
    // A seed pickup can checkpoint synchronously. Never persist a closed
    // wing with an absent harvest during that callback.
    a.h={stars:0,seeds:0,blocks:0,paired:false};
    a.closed=true;if(count(objects))witness(path,false,a);
    const before=done.length;
    for(const x of objects.stars)hitStar(x,true);
    for(const f of objects.blocks)shiftImpact(f,foePixel(f));
    for(const b of objects.seeds)if(!phase&&relevant(b))collect(b,true);
    a.h={stars:objects.stars.length,seeds:done.length-before,blocks:objects.blocks.length,paired:a.met};
    n.runs++;if(quality(a.h)>=quality(n)||n.runs===1)Object.assign(n,a.h);
    const pos=path[0],c=a===s.wings[0]?mint:rose;
    const value=quality(a.h);
    if(value&&(!s.winner||value>quality(get(s.winner))||n.p.depth>get(s.winner).p.depth&&value>=quality(get(s.winner))*.8))s.winner=a.id;
    const reveal=!s.grand&&n.p.depth>=2&&reference!=null&&value>reference;
    if(reveal){
      s.grand=a.id;n.duel={value,reference,round:model.round};smile=1.6;ping('kin');event(pos,3,amber);
      pop(t('Your pupil’s pupil won!','L’élève de ton élève a gagné !')+'  '+value+' > '+reference,3.3);
      for(let i=0;i<6;i++)burst(pos.x+cos(i*1.047)*unit*.09,pos.y+sin(i*1.047)*unit*.09,i%2?mint:rose,9)
    }else if(value){ping('echo',0,pos.x/w);event(pos,1,c)}
    zaps.push({path:path.concat(path[0]),t:clock,echo:true});
    float(pos,'✦ '+a.id+'   +'+a.h.stars+' ★'+(a.h.seeds?'  +'+a.h.seeds+' ✿':''));
    if(model.round>=3&&withinLoop(foePixel(s.rival),path))catchRival();
    save()
  }
  // The ruby harvester has a visible destination. It competes for loose
  // stars only, and carries a finite cargo the pilot can recover.
  function catchRival(){
    const s=state();if(clock<s.beat||model.round<3)return;
    const pos=foePixel(s.rival),k=s.stolen.length;
    s.beat=clock+3;harp=null;
    for(const i of s.stolen)if(!run.gone.includes(i))sparks[i].alive=true;
    s.stolen=[];burst(pos.x,pos.y,amber,16);ping('parry');
    if(k)float(pos,'↺ '+k+' ★')
  }
  function hunter(dt){
    if(model.round<3||phase>1)return;
    const s=state(),r=foePixel(s.rival);
    if(clock<s.beat||s.stolen.length>=28)return;
    // Rotation and language changes replace the mote objects. Resolve by
    // stable ID on the current board before checking ownership or moving.
    if(harp)harp=sparks[harp.idx];
    if(!harp?.alive){
      harp=null;
      let best=-Infinity;
      for(const a of sparks)if(a.alive){
        const d=hypot(r.x-a.x,r.y-a.y)/unit;
        const predicted=run.memory?.heat||[],b=fromField(a);
        const visits=predicted[Math.floor(b.x*5)+5*Math.floor(b.y*3)]||0;
        const v=(a.special?1.6:1)+min(.62,.075*visits)-d*4;
        if(v>best){harp=a;best=v}
      }
    }
    if(harp){
      const x=harp.x-r.x,y=harp.y-r.y,d=hypot(x,y);
      const speed=unit*dt*(.162+min(.125,model.stage*.026));
      if(dist(r)<.056*unit&&(rush>0||run.comet>clock))return catchRival();
      if(d<=speed+.009*unit){
        s.stolen.push(harp.idx);harp.alive=false;harp=null;s.beat=clock+.26
      }else s.rival=fromField({x:r.x+x*speed/d,y:r.y+y*speed/d})
    }
  }
  function bridges(){
    const r=model.round;if(r<3)return [];
    const v=(e.seed+r)%2,drift=.076*sin(clock*.94+r);
    return Array.from({length:min(4,2+Math.floor(model.stage/2))},(_,i)=>{
      const x=i%2?.69:.31,y=(i+v)%2===0?.655:.35;
      const line=t=>foePixel({x:x+(i<2?.062*t:drift),y:y+(i<2?.125*t+drift:-.046*t)});
      const gap=state().opener>clock||cos(clock*1.33+PI*(i%2))>.27;
      return {a:line(-1),b:line(1),gap}
    })
  }
  function tick(dt){
    if(phase>=4)return;
    const s=state();
    if(!s)return;
    if(!s.starts&&s.lead&&clock>=s.next&&enabled()){
      if(!s.pair&&model.round>=3&&edition==='duet'){
        const dad=get(get(s.lead).parent);if(dad)s.pair=dad.id
      }
      launch()
    }
    if(enabled())for(const a of s.wings)if(!a.closed&&clock>=a.end)close(a);
    if(s.pair&&s.lead&&s.wings.length===2&&s.wings.every(a=>a.closed&&a.h)&&s.wings[1].id===s.pair){
      // Better realized work wins the lead for the next paid flight.
      if(quality(s.wings[1].h)>quality(s.wings[0].h)+1&&s.wings[0].id===s.lead)
        [s.lead,s.pair]=[s.pair,s.lead]
    }
    hunter(dt);
    if(model.round>=3&&phase<=1&&clock-s.lost>1.5)for(const {a,b,gap} of bridges()){
      if(gap)continue;
      const x=b.x-a.x,y=b.y-a.y,k=clamp(0,((px-a.x)*x+(py-a.y)*y)/max(1,x*x+y*y),1);
      if(hypot(px-a.x-k*x,py-a.y-k*y)>max(6,unit*.014))continue;
      s.lost=clock;
      if(rush>0||run.comet>clock){s.opener=clock+1.8;ping('lace');burst(px,py,mint,9)}
      else{
        const i=run.gone.pop();if(i!==undefined){sparks[i].alive=true;run.power--}
        run.streak=0;cool=0;float(lumaPt(),t('Dash through thorns!','Fonce à travers les épines !'));ping('warn')
      }break
    }
    if(!historyPath.length)firstTurn=clock;
    if(s.wings.length){
      const h=s.wings.map(a=>a.closed?1:0).join();
      if(lastHud!==h){lastHud=h;hud()}
    }
  }
  // This small sun follows the inherited outline. Its future position depends
  // only on world time, the visible program, and the seed. Capture works even
  // before the lab asks for it. A narrow interception can skip a detour.
  function heart(at=clock){
    const s=state(),p=get(s.lead)?.p;
    const n=model.round,period=10.4-min(3.4,n*.15),q=(at/period+(e.seed%13)/13+n*.14)%1*16;
    const k=Math.floor(q),f=q-k,rad=TAU*q/16;
    const v=p?p.path[k]:{x:cos(rad)*.16,y:sin(rad)*.16},z=p?p.path[(k+1)%16]:v;
    const dx=v.x*(1-f)+z.x*f,dy=v.y*(1-f)+z.y*f;
    const a=foePixel({x:.5+clamp(-.325,dx*.71*unit/arcBounds.w,.325),
      y:.5+clamp(-.267,dy*.82*unit/arcBounds.h,.267)});
    return {...a,id:'heart',kind:'heart',col:amber}
  }
  const needs=()=>!!(arcade&&phase===1&&model.round>=2&&run.life&&!state().seal);
  function sketch(size=1){
    if(page||phase>3||!arcade||model.round<2||casting)return;
    const radius=min(.132*unit*size,.266*arcBounds.w,.343*arcBounds.h);
    const possible=[...leaves.filter(relevant),...liveFoes().map(foePixel),...sparks.filter(a=>a.alive)];
    const nearest=possible.find(a=>dist(a)<radius*1.87)||closest(possible);
    const A=nearest?Math.atan2(nearest.y-py,nearest.x-px):Math.atan2(h/2-py,w/2-px);
    const c={x:clamp(radius+16,px+cos(A)*radius,w-radius-16),
      y:clamp(radius+(narrow?106:short?38:66),py+sin(A)*radius,h-radius-(narrow?81:short?39:70))};
    if(needs()||(!phase&&!state().seal&&dist(heart())<radius*1.45)){
      const duration=1.10+size*.18;
      const a=heart(clock+duration);
      c.x=clamp(radius+12,a.x,w-radius-12);
      c.y=clamp(radius+(narrow?105:short?37:64),a.y,h-radius-(narrow?80:short?38:70));
    }
    const B=Math.atan2(py-c.y,px-c.x);
    const q=Array.from({length:37},(_,i)=>({x:c.x+radius*cos(B+i*TAU/36),y:c.y+radius*sin(B+i*TAU/36)}));
    return q
  }
  function size(){
    if(pressed==null)return 1;
    const held=max(0,now-pressed-.16);
    return held<=0?1:clamp(.65,.65+held*.96,1.55)
  }
  function orbit(){
    if(needs()&&pen.length){pressed=null;return}
    const q=sketch(size());pressed=null;
    if(!q)return;
    canvas.focus({preventScroll:true});run.route=[];historyPath=[];go(q[0]);pen.push(...q.slice(1))
  }
  function choose(id){
    if(!get(id)||!enabled())return false;
    state().chosen=id;save();return true
  }
  function story(){
    const s=state();
    return {chosen:s.chosen||0,leader:s.lead,partner:s.pair,trials:s.trials,enabled:enabled(),nodes:s.nodes.map(n=>({...n,path:n.p.path,purpose:n.p.purpose,depth:n.p.depth,duration:n.p.duration})),
      bestId:s.grand||s.winner||s.lead||s.newborn,duets:s.duets,blooms:s.blooms,grand:s.grand,
      route:HOME+'?sprint='+(e.seed||51237)+'&lang='+(fr?'fr':'en'),name:model.world}
  }
  function caption(){
    const s=state();if(!s?.last)return '';
    if(s.grand&&get(s.grand)?.round===model.round)return t('Grandchild beat its parent','La troisième génération a gagné');
    if(s.newborn)return t('Your loop flies next!','Ta boucle prendra son envol !');
    if(s.wings.some(a=>a.met))return t('Star bridge!','Pont stellaire !');
    const n=s.wings.reduce((k,a)=>k+(a.h?.stars||0),0);
    return n?t('Pupils caught ','Tes élèves ont capté ')+n+' ★':''
  }
  function hud(){
    if(!arcade||!run.life)return;
    const s=state(),root=document.documentElement;
    root.classList.toggle('dawn',dawn());
    const b=$('makeLoop');b.hidden=phase>=4||model.round===1||casting;
    msg('makeLoop','↻ '+t('Loop','Boucle')+(Takeoff.touch()?'':'  Q'));
    b.classList.toggle('seal',needs());
    if(needs()){
      msg('goal',t('Loop the little sun!','Encercle le petit soleil !'));
      msg('clue',t('Close your gold trail around it.','Referme ta trace dorée autour de lui.'));
      msg('controls',Takeoff.touch()?t('Draw a circle or tap ↻ Loop','Trace un cercle ou touche ↻ Boucle'):t('Draw a circle or press Q','Trace un cercle ou appuie sur Q'));
      return
    }
    if(phase>0||casting||model.round===1||!s.lead||!enabled())return;
    if(model.round===2){
      msg('goal',t('Fly with your pupil!','Vole avec ton élève !'));
      msg('controls',Takeoff.touch()?t('Hold Loop to aim · Echo flies for you','Maintiens Boucle pour viser · Écho vole pour toi'):t('Hold Q to aim a loop · E for Echo','Maintiens Q pour viser · E pour Écho'))
    }
    if(!s.starts)msg('clue',model.round===2?t('Fly to a seed. Watch the mint trail.','Vise une graine. Suis la trace turquoise.'):
      model.round===3?t('Cross a mint loop to link your fields.','Traverse une boucle turquoise avec la tienne.'):
      t('Loop the ruby thief to free stolen stars.','Encercle le voleur rouge pour libérer les étoiles.'));
    if(s.wings.some(a=>a.closed)&&phase===0){
      if(model.round===2)msg('goal',t('Bloom three seeds','Fais éclore 3 graines')+'  '+done.length+'/3');
      const n=s.wings.reduce((k,a)=>k+(a.h?.stars||0),0);
      if(n)msg('clue',t('Your team caught ','Ton équipe a capté ')+n+t(' stars. Grow three seeds.',' étoiles. Fais éclore 3 graines.'))
    }
  }
  function draw(z){
    if(!run.life||phase>=4)return;
    const s=state(),c=center(),R=min(.11*unit,.21*arcBounds.w),seen=s.blooms>0;
    ctx.save();
    if(dawn()){
      // A distant double helix lights one thread at a time. No extra pickups.
      const a=leaves[0],X=c.x+w*.085,Y=c.y-h*.015;
      ctx.save();ctx.globalAlpha=.68;
      for(let j=0;j<2;j++){
        const hue=j?rose:mint;
        for(let i=0;i<160;i++){
          const v=i/160,angle=TAU*v;
          
          const dx=cos(angle)*(narrow?w*.34:w*.282),dy=sin(2*angle)*h*(narrow?.145:.145);
          const x=Math.round(X+dx),y=Math.round(Y+dy+cos(angle*2)*h*.021*(j?1:-1));
          const phase=(v+10-(low?.52:z*.078)%1)%1;
          ctx.globalAlpha=phase<.06?.17+.54*phase/.06:.12+.09*sin(i);
          if(hypot(x-a.x,y-a.y)<R)continue;
          const side=max(1,Math.round(u*(i%6===0?4:2)));
          ctx.fillStyle=hue;ctx.fillRect(x,y,side,side);
          if(i%40===4||phase>.052&&phase<.059)twinkle(x,y,6*u,hue)
        }
      }ctx.restore();
      LivingArt.nursery(ctx,a.x,a.y,R*1.04,0,z,0)
    }else{
      if(!seen&&Takeoff.orbit()||seen){
        const dt=clock-s.birth;
        ctx.globalAlpha=seen&&dt>1.8?.64:1;
        LivingArt.nursery(ctx,c.x,c.y,R*(seen?1:.62),seen?(s.blooms===1?min(1,.12+dt*1.7):1):0,z,min(5,model.stage));
        ctx.globalAlpha=1;
        if(s.newborn){
          const x=c.x+cos(z*2)*R*.97,y=c.y+sin(z*2)*R*.58;
          LivingArt.pilot(ctx,x,y,max(10,u*17),amber,z*2+1, z,1)
        }
      }
    }
    if(model.round>=2&&!s.seal&&phase<=1){
      const a=heart(),r=max(11,20*u);
      if(needs()){
        const q=sketch();
        if(q){
          ctx.setLineDash([4,9]);ctx.strokeStyle='#fbd382b9';ctx.lineWidth=max(2,u*3);
          ctx.beginPath();for(const p of q)ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash([]);
          const b=q[low?9:Math.floor(z*19)%36];
          twinkle(b.x,b.y,9*u,amber)
        }
      }
      orb(a.x,a.y,r*2.35,'#ffb531',.8);
      for(let i=0;i<8;i++){
        const v=i*PI/4+(low?0:z*.72),x=cos(v),y=sin(v);
        line(a.x+x*r*.76,a.y+y*r*.76,a.x+x*r*1.02,a.y+y*r*1.02,amber,max(2,u*3))
      }
      circle(a.x,a.y,r*.56,'#ffe070',max(3,5*u));twinkle(a.x,a.y,r*.6,'#fffde7')
    }
    if(model.round>=3&&phase<=1){
      const p=foePixel(s.rival);
      for(const g of bridges())LivingArt.gate(ctx,g.a,g.b,g.gap?mint:scarlet,z,g.gap?1:0);
      if(harp?.alive)line(p.x,p.y,harp.x,harp.y,'#ff8c9788',max(1.5,2*u));
      if(clock>=s.beat-.3){
        const dr=max(12,20*u);ctx.drawImage(rivalSprite('battery',Math.floor(z*6)%4),p.x-dr,p.y-dr,2*dr,2*dr);
        circle(p.x,p.y,max(12,21*u),scarlet,max(2,u*3));
        if(s.stolen.length)tag(p.x,p.y+max(23,34*u),'−'+s.stolen.length+' ★',scarlet,false,13)
      }
    }
    if(enabled())for(const [j,a] of s.wings.entries()){
      const d=clock-a.end;
      if(d>1.25)continue;
      const path=a.path.map(foePixel);path.push(path[0]);
      const f=clamp(.001,(clock-a.start)/(a.end-a.start),.9999),k=Math.floor(16*f),t=16*f-k;
      const r=path[k],x=path[k+1].x-r.x,y=path[k+1].y-r.y,p={x:r.x+x*t,y:r.y+y*t};
      const color=j?rose:mint;
      ctx.globalAlpha=clamp(0,1-d/1.25,1);
      ctx.setLineDash([3,7]);ctx.beginPath();for(const b of path)ctx.lineTo(b.x,b.y);ctx.strokeStyle=color+'99';ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);
      LivingArt.wire(ctx,path.slice(0,k+1).concat(p),color,z,f);
      LivingArt.pilot(ctx,p.x,p.y,max(12,23*u),color,Math.atan2(y,x),z,min(3,get(a.id).p.depth+1))
    }
    ctx.globalAlpha=1;
    if(pressed!=null){
      const q=sketch(size());if(q){
        ctx.setLineDash([4,6]);ctx.lineWidth=2;ctx.strokeStyle=amber;
        ctx.beginPath();for(const a of q)ctx.lineTo(a.x,a.y);ctx.stroke();ctx.setLineDash([]);
        for(const a of sparks)if(a.alive&&withinLoop(a,q))circle(a.x,a.y,max(6,10*u),amber,1.5)
      }
    }
    if(historyPath.length>2)LivingArt.wire(ctx,historyPath,amber,z,.8);
    flashes=flashes.filter(f=>clock-f.t<1.5);
    for(const f of flashes){const p=foePixel(f);LivingArt.fanfare(ctx,p.x,p.y,R,f.color,clock-f.t,f.level)}
    ctx.restore()
  }
  function prime(){
    if(pressed!=null||page||!arcade||model.round<2||phase>=4||casting)return;
    unlock();pressed=now
  }
  const bind=$('makeLoop');
  bind.addEventListener('pointerdown',ev=>{if(ev.isPrimary){prime();try{bind.setPointerCapture(ev.pointerId)}catch{}}});
  bind.addEventListener('pointerup',()=>{if(pressed!=null)orbit()});
  bind.addEventListener('pointercancel',()=>{pressed=null});
  bind.onclick=ev=>{if(!ev.detail)orbit()};
  window.addEventListener('keyup',ev=>{if(ev.key.toLowerCase()==='q'&&pressed!=null)orbit()});
  const cancel=()=>{pressed=null};
  return {heart,needs,choose,init,tick,draw,learn,valid,story,hud,caption,cross,dawn,orbit,prime,cancel,bridges}
})();
