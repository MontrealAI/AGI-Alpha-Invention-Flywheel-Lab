// A read-only snapshot. The atlas never advances the simulation or rewrites its records.
const Tree=(()=>{
  let story,root,selected;
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
  const purpose=n=>n.purpose==='guard'?t('Guard','Protéger'):n.purpose==='gather'?t('Gather','Récolter'):t('Grow','Cultiver');
  const method=n=>{
    switch(n.method){
      case 'root':return t('First stroke','Tracé initial');
      case 'shape':return t('Shape','Forme');
      case 'aim':return t('Aim','Visée');
      case 'lead':return t('Anticipation','Anticipation');
      case 'tempo':return t('Tempo','Rythme');
      case 'duet':return t('Duet','Duo');
      case 'role':return t('New role','Nouveau rôle');
      case 'splice':return t('Hybrid','Hybride');
      default:return t('Stroke','Tracé')
    }
  };
  const tone=n=>n.purpose==='guard'?'#94faff':n.purpose==='gather'?'#ffa9ed':'#ffdc7d';
  const fiction=()=>t('Game only · Fictional US$ and SOV · No cash value','Jeu · $ US et SOV fictifs · Aucune valeur monétaire');
  function view(){
    stop();
    const s=typeof Living!=='undefined'&&Living.story?.()||{};
    const nodes=(Array.isArray(s.nodes)?s.nodes:[]).filter(n=>count(n?.id));
    story={...s,nodes};
    selected=nodes.find(n=>n.id===s.bestId)||nodes.at(-1);
    return '<section id="lineage"><div class="linName"></div>'+
      (selected?'<div class="linSummary">'+t('Duets','Duos')+' × '+count(s.duets)+'　'+t('Blooms','Éclosions')+' × '+count(s.blooms)+
        (count(s.grand)?'　'+t('First winning grandchild','Premier descendant gagnant de 2ᵉ génération')+' #'+count(s.grand):'')+
        '</div><div class="linHint">'+t('Choose a stroke','Choisis un tracé')+(nodes.some(n=>n.mate)?t(' · Dotted line = second parent',' · Pointillés = deuxième parent'):'')+'</div><div class="linMap" role="group" aria-label="'+t('Choose a program','Choisis un programme')+'"><div class="linPlot"></div></div>'+
        '<div class="linDetail"><div class="linStroke"></div><div class="linText" aria-live="polite"></div></div>':
        '<p>'+t('Loop around the gold garden star, deliver, then choose an upgrade to see your first stroke here.',
          'Encercle l’étoile dorée du jardin, fais ta livraison et choisis une amélioration pour voir ton premier tracé ici.')+'</p>')+
      '<div class="linTools"><button data-tree="save">'+t('Save card · PNG','Carte PNG')+'</button>'+
      (s.route?'<button data-tree="copy">'+t('Copy sky link','Copier le lien du ciel')+'</button>':'')+'</div>'+
      '<div role="status"></div><textarea hidden readonly rows="3" aria-label="'+t('Challenge link','Lien du défi')+'"></textarea>'+
      '<div class="small">'+fiction()+'</div></section>'
  }
  // Uniform scale and original point order. Never add an artificial closing segment.
  function trace(n){
    if(!Array.isArray(n?.path)||n.path.length<2||!n.path.every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&Math.abs(p.x)<100&&Math.abs(p.y)<100))return [];
    const extent=Math.max(.00001,...n.path.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))));
    return n.path.map(p=>[Math.round(50+39*p.x/extent),Math.round(50+39*p.y/extent)])
  }
  function motif(n,large=false){
    const p=trace(n);
    if(!p.length)return '';
    const d='M'+p.join('L');
    return '<svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="'+tone(n)+'" stroke-width="'+(large?3:7)+'" stroke-linejoin="round" stroke-linecap="round">'+
      (large?'<circle cx="50" cy="50" r="46" stroke="#e2e1ff40" stroke-width="1" stroke-dasharray="2 5"/><path d="'+d+'" opacity=".2"/>':'')+
      '<path class="linInk" pathLength="1" d="'+d+'"/><circle cx="'+p[0][0]+'" cy="'+p[0][1]+'" r="4" fill="#fff"/></svg>'
  }
  // Lay out each retained family in leaf order. Dotted links are the other parent.
  function plot(){
    const {nodes}=story, byId=new Map(nodes.map(n=>[n.id,{n,children:[]}]));
    const roots=[],placed=[];
    for(const p of byId.values()){
      const parent=byId.get(p.n.parent);
      if(parent)parent.children.push(p);else roots.push(p)
    }
    let leaves=0,height=0;
    function place(p,row){
      if(p.y)return;
      p.y=row*78+36;height=Math.max(height,p.y+36);
      placed.push(p);
      for(const child of p.children)place(child,row+1);
      p.x=p.children.length?(p.children[0].x+p.children.at(-1).x)/2:36+leaves++*72
    }
    for(const p of roots)place(p,0);
    for(const p of byId.values())if(!p.y){p.children=[];place(p,0)}
    const box=root.querySelector('.linPlot');
    box.style.width=leaves*72+'px';box.style.height=height+'px';
    let links='',buttons='';
    for(const {n,x,y} of placed){
      for(const id of [n.parent,n.mate]){
        const a=byId.get(id);if(!a)continue;
        const mid=(y+a.y)/2;
        links+='<path d="M'+a.x+' '+(a.y+21)+' C'+a.x+' '+mid+' '+x+' '+mid+' '+x+' '+(y-21)+'" '+
          (id===n.mate?'stroke="#ffb3ef" stroke-dasharray="3 3"':'stroke="#b8a1eb"')+'/>'
      }
      buttons+='<button data-node="'+n.id+'" style="left:'+(x-28)+'px;top:'+(y-27)+'px;color:'+tone(n)+'" aria-label="#'+n.id+' · '+method(n)+' · '+purpose(n)+'">'+
        motif(n)+(story.bestId===n.id?'★ ':'')+'#'+n.id+'</button>'
    }
    box.innerHTML='<svg aria-hidden="true" width="100%" height="100%" fill="none" stroke-width="2">'+links+'</svg>'+buttons
  }
  function select(n){
    selected=n;
    const map=root.querySelector('.linMap');
    for(const b of map.querySelectorAll('button')){
      const active=Number(b.dataset.node)===n.id;
      b.setAttribute('aria-pressed',String(active));
      if(active){
        map.scrollTop=b.offsetTop+27-map.clientHeight/2;
        map.scrollLeft=b.offsetLeft+28-map.clientWidth/2
      }
    }
    const parents=[n.parent,n.mate].filter(count).map(id=>'#'+id);
    const time=Number.isFinite(n.duration)?n.duration.toLocaleString(fr?'fr-CA':'en-US',{maximumFractionDigits:2})+' s':'';
    const witness=(story.trials||[]).filter(v=>v.id===n.id).at(-1);
    const replay=!low&&!media('(prefers-reduced-motion: reduce)')&&trace(n).length;
    root.querySelector('.linStroke').innerHTML=motif(n,true)+(replay?'<button data-tree="play">↻ '+t('Replay','Revoir')+'</button>':'');
    root.querySelector('.linText').innerHTML='<strong>#'+n.id+' · '+method(n)+' · '+purpose(n)+'</strong>'+
      '<div>'+t('Flight ','Vol ')+count(n.round)+' · '+t('Depth ','Profondeur ')+count(n.depth)+(time?' · '+time:'')+'</div>'+
      (parents.length?'<div>'+t('From ','Origine ')+parents.join(' + ')+'</div>':'')+
      (n.parent?'<div>'+t('Trial points','Points d’essai')+' '+count(n.before)+' → '+count(n.after)+' · '+t('Rejected','Rejets')+' '+count(n.rejected)+'</div>':'')+
      '<div class="linStats">★ '+count(n.stars)+' · '+t('Blocks ','Blocages ')+count(n.blocks)+' · '+t('Seeds ','Graines ')+count(n.seeds)+(n.sun?' · ☀':'')+'</div>'+
      (n.duel?'<div class="linHint">'+t('Live win over parent','Victoire en vol sur le parent')+' · '+n.duel.value+' > '+n.duel.reference+'</div>':'')+
      (witness?'<div class="linHint">'+t('Kept the parent','Parent conservé')+' · '+count(witness.a)+' → '+count(witness.b)+'</div>':'')+
      (story.enabled?'<button class="kinLead" data-tree="lead">'+(story.chosen===n.id?t('✓ Leads next flight','✓ En tête au prochain vol'):t('Lead next flight','Mener le prochain vol'))+'</button>':'')
  }
  function mount(){
    root=document.getElementById('lineage');if(!root||!story)return;
    root.querySelector('.linName').textContent=story.name||t('My civilization','Ma civilisation');
    root.addEventListener('click',click);
    if(selected){plot();select(selected)}
  }
  function stop(){
    root?.removeEventListener('click',click);
    root?.querySelector('.linInk.playing')?.classList.remove('playing');
    root=story=selected=null
  }
  async function click(ev){
    const b=ev.target.closest('button');if(!b)return;
    ev.stopPropagation();
    if(b.dataset.node)return select(story.nodes.find(n=>n.id===Number(b.dataset.node)));
    if(b.dataset.tree==='lead'){
      if(selected&&Living.choose(selected.id)){story.chosen=selected.id;select(selected)}
      return
    }
    if(b.dataset.tree==='play'){
      const ink=root.querySelector('.linStroke .linInk');
      ink.classList.remove('playing');ink.getBoundingClientRect();ink.classList.add('playing');return
    }
    const status=root.querySelector('[role=status]'),field=root.querySelector('textarea');
    field.hidden=true;
    if(b.dataset.tree==='copy'){
      field.value=story.route;
      try{
        await navigator.clipboard.writeText(field.value);
        status.textContent=t('Sky link copied.','Lien du ciel copié.')
      }catch{
        field.hidden=false;field.focus();field.select();
        status.textContent=t('Copy the selected link.','Copie le lien sélectionné.')
      }
    }else if(b.dataset.tree==='save'){
      try{
        const a=document.createElement('a');
        a.download='Luma-'+count(e.seed)+(selected?'-'+selected.id:'')+'.png';
        a.href=card().toDataURL('image/png');a.click();
        status.textContent=t('Check your downloads.','Vérifie tes téléchargements.')
      }catch{status.textContent=t('Couldn’t create the card.','Impossible de créer la carte.')}
    }
  }
  // Render only on demand, from local pixels and the selected record.
  function card(){
    const c=document.createElement('canvas');c.width=c.height=1080;
    const g=c.getContext('2d'),gold='#ffde87',pearl='#fff8e7',ice='#91fff3';
    g.imageSmoothingEnabled=false;
    const night=g.createRadialGradient(540,365,68,540,365,690);
    night.addColorStop(0,'#6940a7');night.addColorStop(.52,'#271d56');night.addColorStop(1,'#0d0925');
    g.fillStyle=night;g.fillRect(0,0,1080,1080);
    function spark(x,y,r,color){
      g.fillStyle=color;g.fillRect(x-r*2,y-r/2,r*4,r);g.fillRect(x-r/2,y-r*2,r,4*r);
      g.fillStyle=pearl;g.fillRect(x-r/2,y-r/2,r,r)
    }
    let state=count(e.seed);
    const roll=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<300;i++){
      const x=50+Math.floor(roll()*980),y=42+Math.floor(roll()*990);
      g.globalAlpha=y>210&&y<552 ? .78 : .25;
      if(i%12===0)spark(x,y,4,i%24?gold:ice);
      else {g.fillStyle=i%3?'#c7acff':pearl;g.fillRect(x,y,3,3)}
    }
    g.globalAlpha=1;
    g.strokeStyle='#dca663';g.lineWidth=3;g.strokeRect(26,26,1028,1028);
    g.strokeStyle='#dca66366';g.lineWidth=2;g.strokeRect(38,38,1004,1004);
    for(const x of [32,1048])for(const y of [32,1048])spark(x,y,10,gold);
    function line(value,y,size,color=pearl,maxWidth=919,font='Round'){
      g.font='800 '+size+'px '+font+',sans-serif';g.textAlign='center';
      g.fillStyle=color;g.fillText(value,540,y,maxWidth)
    }
    line(t('INFINITE EVOLUTION ARCADE','ÉVOLUTION INFINIE ARCADE'),99,30,gold);
    line(story.name||t('My civilization','Ma civilisation'),184,76,pearl,920,'Pixel,Round');
    for(const tilt of [-.17,.17]){
      g.beginPath();g.ellipse(540,383,399,92,tilt,0,Math.PI*2);
      g.strokeStyle='#ffd99273';g.lineWidth=3;g.stroke()
    }
    const p=trace(selected);
    if(p.length){
      g.save();g.translate(743,379);g.scale(2.9,2.9);g.translate(-50,-50);
      g.lineWidth=3;g.lineJoin=g.lineCap='round';g.strokeStyle=tone(selected);
      g.shadowBlur=17;g.shadowColor=g.strokeStyle;g.beginPath();
      for(const [x,y] of p)g.lineTo(x,y);
      g.stroke();spark(...p[0],3,pearl);g.restore()
    }
    g.drawImage(pixelSprite('happy',2),p.length?208:360,193,360,360);
    g.drawImage(pixelSprite('leaf',1),98,257,100,100);
    g.drawImage(pixelSprite('leaf',2),865,415,100,100);
    for(const [x,y] of [[164,472],[589,284],[908,234],[263,243]])spark(x,y,10,gold);
    line((selected?'#'+selected.id+'  ·  '+method(selected)+'  ·  '+purpose(selected)+'  /  ':'')+
      t('Duets ','Duos ')+count(story.duets)+'  ·  '+t('Blooms ','Éclosions ')+count(story.blooms),595,33,ice);
    line(money(e.score),692,84,gold);
    line(t('Personal best  ','Record personnel  ')+money(best),748,36);
    line(t('Era ','Ère ')+(count(model.stage)+1)+'  ·  '+model.world+'  /  '+t('Sky ','Ciel ')+count(e.seed),810,34,ice);
    g.fillStyle='#dca66388';g.fillRect(135,843,810,2);spark(540,844,9,gold);
    if(story.route){
      const url=String(story.route),cut=url.indexOf('?');
      if(cut>0&&url.length>65){line(url.slice(0,cut),905,24);line(url.slice(cut),944,24)}
      else line(url,923,26)
    }
    line(fiction(),1003,26,'#e7d6ff');
    return c
  }
  return {view,mount,stop}
})();
