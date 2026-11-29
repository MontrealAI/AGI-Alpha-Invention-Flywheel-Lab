/* SPDX-License-Identifier: Apache-2.0
 * Copyright 2026 Vincent Boucher / MONTREAL.AI / QUEBEC.AI
 * Local working opportunity demonstration. No network requests or hidden model calls.
 */
(function () {
  'use strict';
  const F = window.FrontierAssetFactory, E = window.HarnessEngine;
  const $ = id => document.getElementById(id);
  if (!F || !E) { document.body.append('The local product files could not be loaded. Open the complete package.'); return; }
  const original = {};
  document.querySelectorAll('[data-t]').forEach(el => { original[el.dataset.t] = el.textContent; });
  document.querySelectorAll('[data-t-html]').forEach(el => { original[el.dataset.tHtml] = el.innerHTML; });
  const fr = {
    skip:'Accéder aux logiciels fonctionnels',brandSub:'LA FABRIQUE D’ACTIFS',local:'Fonctionne sur votre appareil',
    eyebrow:'MONTREAL.AI × QUÉBEC.AI · MVP D’OPPORTUNITÉ',
    headline:'Construire l’actif.<br><em>Puis construire ce qu’il rend possible.</em>',
    intro:'L’intelligence de pointe crée un logiciel utile. Les connaissances conservées deviennent le fondement d’un second produit. Utilisez les deux, modifiez les données et emportez les logiciels.',
    try:'Utiliser le premier produit ↘',savePortfolio:'Conserver le portefeuille de capacités',
    executionNote:'Construit avec une assistance de programmation IA de pointe. Ces logiciels calculent réellement sur votre appareil. Aucun compte, modèle ou API n’est nécessaire pour les essayer.',
    firstProduct:'Concevoir et chiffrer',firstShort:'Un outil qui génère un produit',secondProduct:'Planifier et s’engager',secondShort:'Une nouvelle capacité opérationnelle',retainedLabel:'CONNAISSANCES CONSERVÉES',
    stripCreate:'Créer un logiciel utile.',stripCreateCopy:'Un outil spécialisé devient un produit réutilisable.',
    stripOwn:'Conserver les moyens productifs.',stripOwnCopy:'Code, recettes et capacité de les exploiter.',
    stripCompound:'Atteindre une autre possibilité.',stripCompoundCopy:'Réutiliser l’acquis; construire la prochaine capacité.',
    productOne:'PRODUIT 01 · STUDIO DE COFFRETS',createTitle:'Un besoin devient un produit réutilisable.',
    createCopy:'Configurez un coffret à panneaux plats. La géométrie, les pièces, l’estimation et la recette de fabrication évoluent ensemble.',
    exportDesignApp:'Télécharger ce logiciel ↗',requirements:'Vos paramètres',width:'Largeur',height:'Hauteur',depth:'Profondeur',thickness:'Épaisseur',quantity:'Quantité',
    scenarioSettings:'Hypothèses de coût et de fabrication',scenarioScope:'Hypothèses illustratives modifiables. L’estimation n’est ni une offre ni un coût de production observé.',
    materialPrice:'Matériau · CAD / m²',cutSpeed:'Vitesse de coupe · mm / min',assemblyTime:'Assemblage · min / unité',setupTime:'Préparation · min / lot',
    waste:'Marge de matériau · %',cuttingRate:'Coupe · CAD / heure',assemblyRate:'Assemblage · CAD / heure',markup:'Majoration du coût modélisé · %',
    liveGeometry:'GÉOMÉTRIE PARAMÉTRIQUE ACTIVE',exploded:'Vue éclatée',panelKit:'Six panneaux plats · joints bout à bout',
    geometryExport:'Géométrie 3D · OBJ',drawingExport:'Dessin des panneaux · SVG',cutlistExport:'Liste de coupe · CSV',
    generatedOutput:'Résultat généré',scenarioQuote:'CAD · estimation illustrative du lot',parts:'Panneaux du lot',material:'Matériau prévu',cutting:'Coupe et préparation',assembly:'Assemblage',
    quoteNote:'L’estimation utilise les hypothèses affichées de matériau, de traitement et de majoration. Les obligations non modélisées sont exclues.',
    retain:'Transférer cette recette au produit 02 →',recipeExport:'Télécharger la recette portable',
    scopeTag:'PORTÉE DU MODÈLE',physicalScope:'Prototype de conception à panneaux plats et de planification. Fixations, résistance, comportement thermique, tolérances et approbation de fabrication demandent une ingénierie propre au projet.',
    inheritEyebrow:'L’ACTIF QUI DEMEURE',inheritTitle:'Le savoir devient un intrant productif.',designRules:'Règles paramétriques',manufacturingRecipe:'Recette de fabrication',newPlanner:'Nouveau planificateur',
    inheritCopy:'Le second produit lit la recette exacte produite par le premier. Quantités, matériau et durées sont conservés et vérifiés à l’importation.',
    inheritedRecipe:'Recette héritée active',productTwo:'PRODUIT 02 · STUDIO DES COMMANDES ET CAPACITÉS',
    compoundTitle:'Décider de ce que l’atelier peut livrer.',
    compoundCopy:'Un autre besoin d’entreprise : transformer plusieurs recettes en calendrier à capacité finie. Modifiez les capacités et observez quels engagements deviennent réalisables.',
    exportPlannerApp:'Télécharger ce logiciel ↗',exampleOrders:'Carnet de commandes illustratif',importRecipe:'Importer une recette ↗',
    order:'Commande / recette',due:'Échéance · jour',delivery:'Fin prévue',commitment:'Statut',
    orderNote:'Les journées illustratives commencent au jour 1. La coupe doit finir avant l’assemblage du même lot. La politique produit un calendrier réalisable, sans prétendre à l’optimalité.',
    scheduleTitle:'Calendrier de production calculé',scheduleExport:'Exporter le calendrier · CSV',cuttingLegend:'Coupe et préparation',assemblyLegend:'Assemblage',
    capacity:'Capacité disponible',cuttingDaily:'Coupe · min / jour',assemblyDaily:'Assemblage · min / jour',materialStock:'Matériau disponible · m²',
    onTime:'commandes à temps',finishDay:'dernier jour de réalisation',bottleneck:'CONTRAINTE ACTUELLE',expand:'Explorer plus de capacité d’assemblage',reset:'Réinitialiser le scénario',
    thesisEyebrow:'L’OPPORTUNITÉ QUE NOUS POURSUIVRIONS',thesisTitle:'Posséder une fabrique de logiciels spécialisés.',
    thesisCopy:'À mesure que les modèles progressent, une petite organisation peut créer et étendre davantage de logiciels adaptés aux entreprises. Chaque produit utile laisse du code fonctionnel, des règles métier et des interfaces pour le suivant.',
    beneficiaryTitle:'Qui en bénéficie',beneficiaryCopy:'Les fabricants aux produits et processus distinctifs : un outil adapté à leurs décisions réelles de conception, d’estimation et de production.',
    controlTitle:'Ce que MONTREAL.AI conserve',controlCopy:'Le code des applications, les générateurs, les contrats de recettes et la capacité de les exploiter et de les étendre. Le code public est sous licence ouverte; aucune exclusivité n’est présumée.',
    captureTitle:'Comment capter la valeur',captureCopy:'Produits verticaux maintenus, déploiements adaptés et intégrations sous licence. Les nouvelles capacités étendent le portefeuille et conservent le travail antérieur.',
    tasteEyebrow:'JUGEMENT ÉCLAIRÉ · INSPIRÉ D’OMNI',tasteTitle:'Choisir la prochaine capacité qui mérite d’exister.',
    tasteCopy:'Un coffret plus grand est une variante. Savoir planifier la production est une autre capacité. Cette différence qualitative a guidé le choix du successeur.',
    pursue:'À poursuivre',refine:'Avantage à renforcer',basisTitle:'Ce qui est démontré et les fondements de l’opportunité',
    observedTitle:'Ce qui fonctionne réellement',observedCopy:'Génération paramétrique des panneaux, exportations géométriques et documentaires, transfert des recettes, ordonnancement à capacité finie et deux logiciels téléchargeables séparément. La construction a été assistée par IA; le navigateur n’appelle pas secrètement un modèle et n’invente pas de nouvelles catégories d’applications.',
    judgmentTitle:'Le jugement économique',judgmentCopy:'L’opportunité consiste à créer et à conserver des logiciels adaptés alors que la capacité de production progresse. Revenus, différenciation durable et invention autonome ouverte restent des questions ultérieures. Aucune vente n’est nécessaire pour examiner cette opportunité.',
    alternativesTitle:'Des solutions existantes solides',alternativesCopy:'DriveWorks et Threekit automatisent déjà la configuration et les documents de fabrication; MRPeasy et Odoo planifient déjà la production. Cette démonstration ne prétend ni inventer la CAO ou la GPAO, ni dépasser ces produits complets.',
    footer:'Anticiper. Capter. Faire fructifier. ♾️',footerScope:'Démonstration d’opportunité · données de scénario · aucune transaction externe',
    carried:'Recette transférée et vérifiée. Le premier ordre utilise maintenant vos paramètres.',pending:'Une nouvelle configuration est prête à être transférée.',verified:'Import vérifié',
    day:'Jour',on_time:'À temps',late:'En retard',material_shortage:'Matériau insuffisant',capacity_shortage:'Capacité insuffisante',horizon_exceeded:'Horizon dépassé',pendingStatus:'En attente',
    bottleneck_assembly:'Assemblage',bottleneck_cutting:'Coupe',bottleneck_material:'Matériau',bottleneck_balanced:'Capacités équilibrées',bottleneck_none:'Aucune charge',
    loadNote:'Charge calculée :',cutMinutes:'min de coupe',assemblyMinutes:'min d’assemblage',shortNote:'Déficit de matériau :',
    saved:'Fichier préparé.',judgmentSaved:'Votre jugement est conservé dans le portefeuille exportable.',noPlan:'Aucun travail planifiable avec ces ressources.',
    capacityChange:'Après modification',ordersLabel:'commandes à temps',finishLabel:'dernier jour',imported:'Recette importée et ajoutée comme ordre de travail.',importFailed:'Importation impossible : ',
    errorPrefix:'Vérifiez les paramètres : ',newOrder:'Commande importée',description:'Coffret calculé en trois dimensions',min:'min',
    noCompletion:'Non achevé',confirmedRecipe:'recette exacte conservée',cutShort:'Coupe',assemblyShort:'Assembl.'
  };
  const extra = {
    carried:'Recipe transferred and checked. The first order now uses your configuration.',pending:'A new configuration is ready to carry forward.',verified:'Import checked',
    day:'Day',on_time:'On time',late:'Late',material_shortage:'Material shortage',capacity_shortage:'Capacity shortage',horizon_exceeded:'Beyond horizon',pendingStatus:'Pending',
    bottleneck_assembly:'Assembly',bottleneck_cutting:'Cutting',bottleneck_material:'Material',bottleneck_balanced:'Balanced capacity',bottleneck_none:'No workload',
    loadNote:'Calculated load:',cutMinutes:'cutting min',assemblyMinutes:'assembly min',shortNote:'Material deficit:',
    saved:'File prepared.',judgmentSaved:'Your judgment is retained in the exportable portfolio.',noPlan:'No work can be scheduled with these resources.',
    capacityChange:'After the change',ordersLabel:'orders on time',finishLabel:'last completion day',imported:'Recipe imported and added as a work order.',importFailed:'Could not import: ',
    errorPrefix:'Check the inputs: ',newOrder:'Imported order',description:'Computed three-dimensional enclosure',min:'min',
    noCompletion:'Not complete',confirmedRecipe:'exact recipe retained',cutShort:'Cut',assemblyShort:'Assemble'
  };
  let language = document.documentElement.lang === 'fr' || new URLSearchParams(location.search).get('lang') === 'fr' ? 'fr' : 'en';
  let current = null, plan = null, recipes = [], orders = [], activeRecipe = null, judgment = null, toastTimer = null, importCount = 0;
  const inputs = Object.keys(F.DEFAULT_INPUT);
  const T = key => language === 'fr' ? (fr[key] || extra[key] || original[key] || key) : (extra[key] || original[key] || key);
  const num = (value, decimals=1) => Number(value).toLocaleString(language === 'fr' ? 'fr-CA' : 'en-CA', {maximumFractionDigits:decimals});
  const money = value => Number(value).toLocaleString(language === 'fr' ? 'fr-CA' : 'en-CA', {minimumFractionDigits:2,maximumFractionDigits:2});
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const numericInput = id => $(id).value.trim() === '' ? NaN : Number($(id).value);
  const readInput = () => Object.fromEntries(inputs.map(k => [k, numericInput(k)]));
  const readCapacity = () => ({...F.DEFAULT_CAPACITIES,cuttingMinutesPerDay:numericInput('cut-capacity'),assemblyMinutesPerDay:numericInput('assembly-capacity'),materialAvailableM2:numericInput('material-stock')});
  function toast(message) { $('toast').textContent=message;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3500); }
  function download(name, content, type) {
    const url=URL.createObjectURL(new Blob([content],{type:type||'application/json;charset=utf-8'})),a=document.createElement('a');
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);toast(T('saved'));
  }
  function csv(rows) { return rows.map(row=>row.map(v=>'"'+String(v===null?'':v).replace(/"/g,'""')+'"').join(',')).join('\r\n')+'\r\n'; }
  function withCurrent(action) { try { renderDesign(); if(current)action(); } catch(e) { toast(T('errorPrefix')+e.message); } }
  function reset() {
    for(const [key,value] of Object.entries(F.DEFAULT_INPUT))$(key).value=value;
    $('cut-capacity').value=F.DEFAULT_CAPACITIES.cuttingMinutesPerDay;$('assembly-capacity').value=F.DEFAULT_CAPACITIES.assemblyMinutesPerDay;$('material-stock').value=F.DEFAULT_CAPACITIES.materialAvailableM2;
    const specs=[F.DEFAULT_INPUT,{...F.DEFAULT_INPUT,width:450,height:600,depth:300},{...F.DEFAULT_INPUT,width:800,height:1000,depth:500}];
    recipes=specs.map(s=>F.importRecipe(JSON.stringify(F.generateEnclosure(s).recipe)));
    orders=recipes.map((r,i)=>({id:'ORDER-'+String(i+1).padStart(2,'0'),recipeId:r.id,quantity:[4,6,8][i],dueDay:i+1}));
    activeRecipe=recipes[0];importCount=0;$('scenario-change').textContent='';renderDesign();renderPlan();
  }
  function renderGeometry(recipe) {
    const colors=[['#b8b2c3','#8f879f','#ddd7e2'],['#a4a0ae','#787180','#c8c2ce'],['#bdafce','#9582ab','#ddd0ea'],['#d8bc87','#b59159','#f0d9aa'],['#aaa6b5','#81798f','#cec7dc'],['#bdb6c8','#93899f','#e1d9e9']];
    const W=recipe.spec.width,D=recipe.spec.depth,H=recipe.spec.height,gap=$('explode').checked?Math.min(W,D,H)*.16:0;
    const faces=[],points=[];
    for(let n=0;n<recipe.panels.length;n++) {
      const p=recipe.panels[n],o=p.originMm.slice(),s=p.sizeMm;
      if(gap) {
        if(s[0]===recipe.spec.thickness)o[0]+=o[0]<W/2?-gap:gap;
        else if(s[1]===recipe.spec.thickness)o[1]+=o[1]<D/2?-gap:gap;
        else o[2]+=o[2]<H/2?-gap:gap;
      }
      const v=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]].map(a=>a.map((t,i)=>o[i]+t*s[i]));
      [[1,2,6,5],[2,3,7,6],[4,5,6,7]].forEach((indices,i)=>{
        const world=indices.map(j=>v[j]),projected=world.map(a=>[(a[0]-a[1])*.866,(a[0]+a[1])*.36-a[2]*.78]);
        projected.forEach(a=>points.push(a));faces.push({projected,depth:world.reduce((t,a)=>t+a[0]+a[1]+a[2],0)/4,color:colors[n%colors.length][i],name:p.name});
      });
    }
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys),scale=Math.min(470/(maxX-minX),305/(maxY-minY));
    const px=x=>300+(x-(minX+maxX)/2)*scale,py=y=>202+(y-(minY+maxY)/2)*scale;
    faces.sort((a,b)=>a.depth-b.depth);
    let svg='<svg viewBox="0 0 600 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(T('description'))+'"><ellipse cx="304" cy="365" rx="175" ry="22" fill="#494054" opacity=".045"/>';
    for(const f of faces)svg+='<polygon points="'+f.projected.map(p=>numRaw(px(p[0]))+','+numRaw(py(p[1]))).join(' ')+'" fill="'+f.color+'" stroke="#57505f" stroke-opacity=".6" stroke-width=".8" stroke-linejoin="round"><title>'+esc(f.name)+'</title></polygon>';
    svg+='<text x="27" y="394" fill="#706777" font-family="monospace" font-size="10">X '+W+'  ·  Y '+D+'  ·  Z '+H+' mm</text><text x="570" y="394" fill="#706777" font-family="Georgia,serif" font-size="20" text-anchor="end">Ω</text></svg>';
    $('geometry').innerHTML=svg;$('geometry').setAttribute('aria-label',T('description'));
  }
  function numRaw(x) { return Math.round(x*100)/100; }
  function renderDesign() {
    for(const k of ['width','height','depth'])$(k+'-value').textContent=num($(k).value,0);
    try {
      current=F.generateEnclosure(readInput());$('design-error').hidden=true;
      $('quote-total').textContent=money(current.totals.quoteTotal);$('panel-count').textContent=num(current.totals.panelCount,0);
      $('material-area').textContent=num(current.totals.plannedMaterialM2,2)+' m²';$('cutting-time').textContent=num(current.totals.cuttingMinutes)+' '+T('min');
      $('assembly-time').textContent=num(current.totals.assemblyMinutes)+' '+T('min');$('dimensions-caption').textContent=[current.recipe.spec.width,current.recipe.spec.height,current.recipe.spec.depth].join(' × ')+' mm';
      $('retained-notice').textContent=activeRecipe&&activeRecipe.id!==current.recipe.id?T('pending'):'';
      renderGeometry(current.recipe);
      for(const id of ['retain-recipe','download-recipe','download-obj','download-svg','download-cutlist','export-design-app'])$(id).disabled=false;
    } catch(e) {
      current=null;$('design-error').textContent=T('errorPrefix')+e.message;$('design-error').hidden=false;
      for(const id of ['retain-recipe','download-recipe','download-obj','download-svg','download-cutlist','export-design-app'])$(id).disabled=true;
      for(const id of ['quote-total','panel-count','material-area','cutting-time','assembly-time'])$(id).textContent='—';
      $('geometry').replaceChildren();$('dimensions-caption').textContent='—';
    }
  }
  function renderOrders() {
    const body=$('order-rows');body.replaceChildren();
    for(const order of orders) {
      const row=document.createElement('tr'),recipe=recipes.find(r=>r.id===order.recipeId),result=plan.orders.find(o=>o.id===order.id);
      const name=document.createElement('td'),label=document.createElement('div'),small=document.createElement('small');label.className='order-name';label.textContent=order.id;
      small.textContent=recipe?[recipe.spec.width,recipe.spec.height,recipe.spec.depth].join(' × ')+' mm · '+recipe.sha256.slice(0,8):order.recipeId;label.append(small);name.append(label);row.append(name);
      for(const key of ['quantity','dueDay']) {
        const td=document.createElement('td'),input=document.createElement('input');input.type='number';input.min='1';input.max=key==='quantity'?'1000':'365';input.step='1';input.value=order[key];
        input.setAttribute('aria-label',order.id+' '+(key==='quantity'?T('quantity'):T('due')));
        input.addEventListener('change',()=>{order[key]=Number(input.value);renderPlan();});td.append(input);row.append(td);
      }
      const finish=document.createElement('td');finish.textContent=result&&result.completionDay!==null?T('day')+' '+result.completionDay:'—';row.append(finish);
      const state=document.createElement('td'),badge=document.createElement('span'),status=result?result.status:'pending';badge.className='status '+(status==='on_time'?'good':status==='late'?'late':'blocked');
      const statusKey=extra[status]||fr[status]?status:status.includes('material')?'material_shortage':status.includes('capacity')?'capacity_shortage':status.includes('horizon')?'horizon_exceeded':'pendingStatus';
      badge.textContent=T(statusKey);state.append(badge);row.append(state);body.append(row);
    }
  }
  function renderSchedule() {
    const segments=plan.segments,days=Math.max(3,Math.min(F.DEFAULT_CAPACITIES.horizonDays,segments.length?Math.max(...segments.map(s=>s.day)):3)),left=88,plotWidth=650,rowHeight=25,top=32,height=top+orders.length*2*rowHeight+19,dayWidth=plotWidth/days;
    let svg='<svg viewBox="0 0 760 '+height+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(T('scheduleTitle'))+'">';
    for(let day=0;day<=days;day++) {
      const x=left+day*dayWidth;svg+='<line x1="'+x+'" y1="26" x2="'+x+'" y2="'+(height-8)+'" stroke="#504359" stroke-opacity=".6"/>';
      if(day<days)svg+='<text x="'+(x+dayWidth/2)+'" y="13" text-anchor="middle" fill="#b7adbd" font-family="system-ui,sans-serif" font-size="10">'+esc(T('day'))+' '+(day+1)+'</text>';
    }
    orders.forEach((o,i)=>{
      for(let r=0;r<2;r++) {
        const y=top+(i*2+r)*rowHeight;
        svg+='<rect x="'+left+'" y="'+y+'" width="'+plotWidth+'" height="17" rx="3" fill="'+(i%2?'#201b2e':'#241d30')+'"/><text x="0" y="'+(y+12)+'" fill="'+(r?'#ba9be5':'#e6be74')+'" font-family="system-ui,sans-serif" font-size="9">'+esc(o.id.slice(0,12))+' · '+esc(r?T('assemblyShort'):T('cutShort'))+'</text>';
      }
    });
    for(const s of segments) {
      const i=orders.findIndex(o=>o.id===s.orderId);if(i<0)continue;const x=left+(s.day-1+s.startMinute/F.DEFAULT_CAPACITIES.workdayMinutes)*dayWidth,y=top+(i*2+(s.resource==='assembly'?1:0))*rowHeight;
      svg+='<rect x="'+numRaw(x)+'" y="'+y+'" width="'+Math.max(1,numRaw(s.minutes/F.DEFAULT_CAPACITIES.workdayMinutes*dayWidth))+'" height="17" rx="2" fill="'+(s.resource==='assembly'?'#ba9be5':'#e6be74')+'"><title>'+esc(s.orderId+' · '+s.stage+' · '+num(s.minutes)+' min · '+T('day')+' '+s.day)+'</title></rect>';
    }
    if(!segments.length)svg+='<text x="'+(left+plotWidth/2)+'" y="'+(height/2)+'" text-anchor="middle" fill="#b7adbd" font-family="system-ui,sans-serif" font-size="11">'+esc(T('noPlan'))+'</text>';
    $('schedule-chart').innerHTML=svg+'</svg>';
  }
  function renderPlan() {
    $('cut-capacity-value').textContent=num($('cut-capacity').value,0);$('assembly-capacity-value').textContent=num($('assembly-capacity').value,0);
    try {
      plan=F.scheduleOrders(recipes,orders,readCapacity());$('planner-error').hidden=true;
      $('on-time').textContent=plan.summary.onTimeOrders+' / '+plan.summary.ordersTotal;
      $('finish-day').textContent=plan.summary.blockedOrders?'—':plan.summary.makespanDays===null?'—':num(plan.summary.makespanDays,0);
      $('bottleneck-label').textContent=T('bottleneck_'+plan.summary.bottleneck);
      $('capacity-note').textContent=plan.summary.materialShortageM2>0?T('shortNote')+' '+num(plan.summary.materialShortageM2,2)+' m².':T('loadNote')+' '+num(plan.summary.totalCuttingMinutes)+' '+T('cutMinutes')+' · '+num(plan.summary.totalAssemblyMinutes)+' '+T('assemblyMinutes')+'.';
      $('recipe-identity').textContent=activeRecipe?'SHA-256 '+activeRecipe.sha256.slice(0,16)+'…':'—';$('recipe-check').textContent=activeRecipe?'✓ '+T('verified'):'';
      renderOrders();renderSchedule();$('download-schedule').disabled=false;$('export-planner-app').disabled=false;
    } catch(e) {
      plan=null;$('planner-error').textContent=T('errorPrefix')+e.message;$('planner-error').hidden=false;
      $('on-time').textContent='—';$('finish-day').textContent='—';$('download-schedule').disabled=true;$('export-planner-app').disabled=true;
      $('schedule-chart').replaceChildren();$('bottleneck-label').textContent='—';$('capacity-note').textContent='';
      for(const row of $('order-rows').rows) {
        row.cells[3].textContent='—';
        const badge=row.cells[4].querySelector('.status');
        if(badge){badge.className='status blocked';badge.textContent=T('pendingStatus');}
      }
    }
  }
  function changeLanguage() {
    document.documentElement.lang=language;document.title=language==='fr'?'FRONTIER Ω · La fabrique d’actifs':'FRONTIER Ω · The Asset Factory';
    $('language').textContent=language==='fr'?'EN':'FR';$('language').setAttribute('aria-label',language==='fr'?'Switch to English':'Passer en français');
    document.querySelectorAll('[data-t]').forEach(el=>el.textContent=T(el.dataset.t));
    document.querySelectorAll('[data-t-html]').forEach(el=>el.innerHTML=T(el.dataset.tHtml));
    renderDesign();renderPlan();if(judgment)$('judgment-status').textContent=T('judgmentSaved');
  }
  function retain() {
    withCurrent(()=>{
      const serialized=JSON.stringify(current.recipe),inherited=F.importRecipe(serialized);
      if(!recipes.some(r=>r.id===inherited.id))recipes.push(inherited);
      activeRecipe=inherited;orders[0]={...orders[0],recipeId:inherited.id,quantity:current.quantity};renderPlan();
      $('retained-notice').textContent=T('carried');$('scenario-change').textContent=T('carried');
      $('compound').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
    });
  }
  function portfolio() {
    if(!current||!plan)throw new Error(T('errorPrefix'));
    const p=E.createProject({title:'FRONTIER Ω — The Asset Factory',objective:'Create owner-controlled vertical software, retain productive knowledge and construct a distinct successor.',language});
    p.sources=[
      {id:'omni',title:'OMNI: Open-endedness via Models of human Notions of Interestingness',url:'https://arxiv.org/html/2306.01711v3'},
      {id:'engineering-agents',title:'Google Research — Advancing science & engineering with Antigravity’s /teamwork',url:'https://research.google/blog/advancing-science-engineering-with-antigravitys-teamwork-feature/'}
    ];
    p.opportunities=[{id:'vertical-software-factory',title:'Owner-controlled specialized business software',hypothesis:'Improving frontier models make it increasingly practical to construct and maintain tailored operational products while retaining the means of further construction.',verdict:'OPPORTUNITY_DEMONSTRATION',evidenceIds:['productive-run'],alternatives:['DriveWorks','Threekit','MRPeasy','Odoo','Conventional software developers','Direct coding agents'],assumptions:['Opportunity judgment, not measured commercial superiority.','Scenario quantities, rates, time and capacities are illustrative.'],interestingness:{selection:'A production planner is a different productive capability from another enclosure variant.',inspiration:'OMNI selection principle, not a reproduction of its RL algorithm.',userJudgment:judgment}}];
    const a=F.exportProductHtml('enclosure',{input:readInput(),language}),b=F.exportProductHtml('planner',{recipes,orders,capacities:readCapacity(),language});
    p.runs=[{id:'productive-run',kind:'asset-factory/local-execution-v1',execution:'Actual deterministic computation in this browser; application construction was frontier-assisted.',kernelVersion:F.VERSION,kernelSha256:F.sha256(F.coreSource()),assets:[{id:'enclosure-studio',sha256:F.sha256(a),dependsOn:['shared-productive-kernel']},{id:'shop-capacity-planner',sha256:F.sha256(b),dependsOn:['shared-productive-kernel',...recipes.map(r=>r.id)]}],designInput:readInput(),generated:current,retainedRecipes:recipes,activeRecipeId:activeRecipe.id,orders,capacities:readCapacity(),schedule:plan,commercialCycle:'NOT_EXECUTED',capabilityCompounding:'The scheduler reads the generator’s exact imported manufacturing recipes.'}];
    p.assumptions=['Physical fabrication and joint details are outside this prototype.','The installed template exporter does not autonomously invent arbitrary new application categories.','Shared source and recipe transfer are productive reuse, not demonstrated recursive model improvement.'];
    return E.exportProject(p);
  }
  $('language').addEventListener('click',()=>{language=language==='en'?'fr':'en';changeLanguage();});
  $('design-form').addEventListener('submit',event=>event.preventDefault());
  inputs.forEach(k=>$(k).addEventListener('input',renderDesign));$('explode').addEventListener('change',()=>{if(current)renderGeometry(current.recipe);});
  $('retain-recipe').addEventListener('click',retain);
  $('download-recipe').addEventListener('click',()=>withCurrent(()=>download(current.recipe.id+'.json',JSON.stringify(current.recipe,null,2))));
  $('download-obj').addEventListener('click',()=>withCurrent(()=>download('FRONTIER-enclosure.obj',F.enclosureObj(current.recipe),'text/plain;charset=utf-8')));
  $('download-svg').addEventListener('click',()=>withCurrent(()=>download('FRONTIER-panel-drawings.svg',F.enclosureSvg(current.recipe),'image/svg+xml')));
  $('download-cutlist').addEventListener('click',()=>withCurrent(()=>download('FRONTIER-cut-list.csv',csv([['panel','width_mm','height_mm','thickness_mm','quantity','unit_area_m2'],...current.recipe.panels.map(p=>[p.name,p.widthMm,p.heightMm,p.thicknessMm,current.quantity,p.areaM2])]),'text/csv;charset=utf-8')));
  $('export-design-app').addEventListener('click',()=>withCurrent(()=>download('FRONTIER-Enclosure-Studio.html',F.exportProductHtml('enclosure',{input:readInput(),language}),'text/html;charset=utf-8')));
  $('export-planner-app').addEventListener('click',()=>{try{if(plan)download('FRONTIER-Shop-Capacity-Planner.html',F.exportProductHtml('planner',{recipes,orders,capacities:readCapacity(),language}),'text/html;charset=utf-8');}catch(e){toast(e.message);}});
  for(const id of ['cut-capacity','assembly-capacity','material-stock'])$(id).addEventListener('input',()=>{renderPlan();$('scenario-change').textContent='';});
  $('expand-capacity').addEventListener('click',()=>{
    if(!plan)return;const before=plan.summary,capacity=Number($('assembly-capacity').value);
    $('assembly-capacity').value=Math.min(480,Math.max(120,capacity*2));renderPlan();
    if(plan)$('scenario-change').textContent=T('capacityChange')+': '+before.onTimeOrders+' → '+plan.summary.onTimeOrders+' '+T('ordersLabel')+'; '+T('finishLabel')+' '+(before.makespanDays===null?'—':before.makespanDays)+' → '+(plan.summary.makespanDays===null?'—':plan.summary.makespanDays)+'.';
  });
  $('reset-scenario').addEventListener('click',reset);
  $('download-schedule').addEventListener('click',()=>{
    if(plan)download('FRONTIER-production-schedule.csv',csv([['order','recipe','resource','stage','day','start_minute','end_minute','duration_minute'],...plan.segments.map(s=>[s.orderId,s.recipeId,s.resource,s.stage,s.day,s.startMinute,s.endMinute,s.minutes])]),'text/csv;charset=utf-8');
  });
  $('import-recipe').addEventListener('change',async event=>{
    try {
      const file=event.target.files[0];if(!file)return;if(file.size>1024*1024)throw new Error('Recipe file exceeds 1 MiB.');
      const recipe=F.importRecipe(await file.text());if(!recipes.some(r=>r.id===recipe.id))recipes.push(recipe);activeRecipe=recipe;importCount++;
      orders.push({id:'IMPORT-'+importCount,recipeId:recipe.id,quantity:1,dueDay:5});renderPlan();$('scenario-change').textContent=T('imported');event.target.value='';
    } catch(e) { $('planner-error').textContent=T('importFailed')+e.message;$('planner-error').hidden=false; }
  });
  document.querySelectorAll('[data-judgment]').forEach(button=>button.addEventListener('click',()=>{
    judgment={decision:button.dataset.judgment,recordedAt:new Date().toISOString(),source:'viewer judgment, not a commercial measurement'};
    document.querySelectorAll('[data-judgment]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));$('judgment-status').textContent=T('judgmentSaved');
  }));
  $('export-showcase').addEventListener('click',()=>{try{download('FRONTIER-Asset-Factory-Portfolio.json',portfolio());}catch(e){toast(e.message);}});
  reset();changeLanguage();
})();
