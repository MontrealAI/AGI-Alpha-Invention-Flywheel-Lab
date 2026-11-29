// SPDX-License-Identifier: Apache-2.0
(function () {
  'use strict';
  const fr=document.documentElement.lang==='fr', $=id=>document.getElementById(id);
  const core=globalThis.FrontierConnectionDiscovery, data=globalThis.CONNECTION_DISCOVERY_DATA;
  const grid=globalThis.CAPACITY_GENESIS_DATA, physics=globalThis.CapacityGenesis, patch=globalThis.CAPACITY_TOPOLOGY_PATCH;
  const words=fr?{
    original:'Réseau initial', 'switch-63':'Ouvrir le lien 63', 'relocate-20':'Déplacer au raccordement 20',
    target:'Charge cible (MW)',helper:'Charge complémentaire (MW)',ready:'Offre vérifiée. Formulez une demande pour construire un arrangement.',
    changed:'La demande a changé. Recalculez pour obtenir une nouvelle construction.',invalid:'Indiquez une charge finie et positive ou nulle.',
    constructed:'Une construction répond à votre demande dans l’enveloppe DC publiée.',noConstruction:'Aucune construction proposée ne répond à cette demande avec les choix permis. Examinez un autre arrangement ou une demande différente.',
    needsVerify:'Construction calculée. Vérifiez maintenant sa répartition complète dans le réseau.',verifying:'Vérification des identités et des contraintes du réseau…',
    verified:'Vérification réussie : la répartition reconstruite fournit la demande exacte et respecte les contraintes DC du modèle.',
    failed:'Vérification interrompue : ',notOffered:'Non réalisable dans cette enveloppe',minimum:'MW de complément',
    originalExplain:'Le site conserve son raccordement. Le complément indiqué doit fonctionner simultanément; sa perte nécessite un nouvel examen.',
    switchExplain:'La cible conserve le raccordement 82 et le lien modélisé 63 est ouvert. Aucun complément n’est nécessaire à cette demande; le modèle ne confère aucun droit de manœuvre.',
    relocateExplain:'Le résultat utilise le raccordement 20. Le lieu change; cette voie ne satisfait pas une obligation de rester au site 82.',
    saved:'Construction, demande, preuves et jugement téléchargés.',topologyChecked:'Vérifiés : 4 certificats DC et 6 témoins AC de 16 h, dont les deux cas de la topologie modifiée. Aucun résultat d’optimalité globale AC n’est inféré.',
    briefSaved:'Le prochain mandat de découverte a été téléchargé.',detailsTitle:'Construction de recherche DC',
    noRequests:'Aucune demande n’est transmise. Aucune action sur un réseau réel.'
  }:{
    original:'Original network','switch-63':'Open link 63','relocate-20':'Relocate to connection 20',
    target:'Target load (MW)',helper:'Companion load (MW)',ready:'Offer verified. Make a request to construct an arrangement.',
    changed:'The request changed. Recalculate to obtain a new construction.',invalid:'Enter a finite, nonnegative load.',
    constructed:'A construction meets your request inside the released DC envelope.',noConstruction:'No offered construction meets this request with the permitted choices. Consider another arrangement or a different request.',
    needsVerify:'Construction calculated. Now verify its complete network dispatch.',verifying:'Checking source identities and full network constraints…',
    verified:'Verification passed: the reconstructed dispatch delivers the exact request and meets the modeled DC constraints.',
    failed:'Verification stopped: ',notOffered:'Not feasible in this envelope',minimum:'MW companion',
    originalExplain:'The target stays at its original connection. The indicated companion must operate simultaneously; losing it requires a new assessment.',
    switchExplain:'The target stays at connection 82 and modeled link 63 is open. No companion is needed for this request; the model grants no switching rights.',
    relocateExplain:'The result uses connection 20. The location changes; this route does not meet an obligation to remain at site 82.',
    saved:'Construction, request, evidence and judgment downloaded.',topologyChecked:'Verified: 4 DC certificates and 6 AC witnesses from 16:00, including both switched-topology cases. No global AC optimum is inferred.',
    briefSaved:'The next discovery brief has been downloaded.',detailsTitle:'DC research construction',
    noRequests:'Nothing is submitted. No action is taken on a real grid.'
  };
  const number=v=>new Intl.NumberFormat(fr?'fr-CA':'en-CA',{minimumFractionDigits:2,maximumFractionDigits:2}).format(v);
  let offer=null, choice=null, request=null, receipt=null, version=0, topologyReceipt=null;
  function status(id,text,state=''){$(id).textContent=text;$(id).dataset.state=state;}
  function inputRequest(){
    if(!$('target-request').value.trim())throw Error(words.invalid);
    const target=Number($('target-request').value);
    if(!Number.isFinite(target)||target<0||Object.is(target,-0))throw Error(words.invalid);
    return {target_mw:target,allowed_modes:['original',...($('allow-switch').checked?['switch-63']:[]),...($('allow-relocate').checked?['relocate-20']:[])]};
  }
  function clearResult(){
    version++;choice=null;request=null;receipt=null;$('construction').hidden=true;
    $('download-construction').disabled=true;$('verify-construction').disabled=false;
    $('construction-details').textContent='';status('construction-verification','');
    status('constructor-status',words.changed);if(offer)drawRegion();
  }
  const svgTag='http://www.w3.org/2000/svg';
  function svgNode(tag,attrs,text){const n=document.createElementNS(svgTag,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));if(text!==undefined)n.textContent=text;return n;}
  function drawRegion(){
    if(!offer)return;
    const svg=$('capacity-region');svg.querySelectorAll('[data-plot]').forEach(n=>n.remove());
    const mode=offer.modes.find(m=>m.id===$('region-mode').value);if(!mode)return;
    const xmax=Math.ceil(Math.max(...offer.modes.flatMap(m=>m.vertices.map(v=>v.demand_mw[0])))/250)*250;
    const ymax=Math.ceil(Math.max(...offer.modes.flatMap(m=>m.vertices.map(v=>v.demand_mw[1])))/250)*250;
    const x=v=>72+v/xmax*520,y=v=>350-v/ymax*310;
    const group=svgNode('g',{'data-plot':''});svg.append(group);
    for(let i=0;i<=5;i++){
      const xv=xmax*i/5,yv=ymax*i/5;
      group.append(svgNode('line',{x1:x(xv),x2:x(xv),y1:40,y2:350,class:'plot-grid'}));
      group.append(svgNode('line',{x1:72,x2:592,y1:y(yv),y2:y(yv),class:'plot-grid'}));
      group.append(svgNode('text',{x:x(xv),y:376,'text-anchor':'middle',class:'plot-label'},String(Math.round(xv))));
      group.append(svgNode('text',{x:61,y:y(yv)+5,'text-anchor':'end',class:'plot-label'},String(Math.round(yv))));
    }
    group.append(svgNode('line',{x1:72,x2:592,y1:350,y2:350,class:'plot-axis'}));
    group.append(svgNode('line',{x1:72,x2:72,y1:40,y2:350,class:'plot-axis'}));
    group.append(svgNode('text',{x:332,y:404,'text-anchor':'middle',class:'plot-axis-label'},words.target));
    group.append(svgNode('text',{x:72,y:20,class:'plot-axis-label'},words.helper));
    group.append(svgNode('polygon',{points:mode.vertices.map(v=>`${x(v.demand_mw[0])},${y(v.demand_mw[1])}`).join(' '),class:'plot-polygon'}));
    mode.vertices.forEach(v=>{const c=svgNode('circle',{cx:x(v.demand_mw[0]),cy:y(v.demand_mw[1]),r:3.5,class:'plot-vertex'});c.append(svgNode('title',{},`${number(v.demand_mw[0])} MW / ${number(v.demand_mw[1])} MW`));group.append(c);});
    const shown=choice?.status==='constructed-dc-research'?choice.alternatives.find(c=>c.mode===mode.id):null;
    if(shown){
      group.append(svgNode('line',{x1:x(shown.target_mw),x2:x(shown.target_mw),y1:y(shown.helper_mw),y2:350,class:'plot-guide'}));
      const point=svgNode('circle',{cx:x(shown.target_mw),cy:y(shown.helper_mw),r:7,class:'plot-request'});
      point.append(svgNode('title',{},`${number(shown.target_mw)} MW / ${number(shown.helper_mw)} MW`));group.append(point);
    }
    $('region-title').textContent=`${words[mode.id]} · ${words.target} / ${words.helper}`;
  }
  function alternatives(){
    const parent=$('alternatives');parent.replaceChildren();
    request.allowed_modes.forEach(id=>{
      const alt=choice.alternatives.find(x=>x.mode===id),card=document.createElement('div');card.className='alternative';
      const title=document.createElement('strong');title.textContent=words[id];
      const detail=document.createElement('span');detail.textContent=alt?`${number(alt.helper_mw)} ${words.minimum}`:words.notOffered;
      card.append(title,detail);parent.append(card);
    });
  }
  $('request-form').addEventListener('submit',event=>{
    event.preventDefault();clearResult();if(!offer)return;
    try{
      request=inputRequest();choice=core.construct(offer,request);
      if(choice.status!=='constructed-dc-research'){status('constructor-status',words.noConstruction,'error');$('construction-details').textContent=JSON.stringify(choice,null,2);drawRegion();return;}
      $('construction').hidden=false;$('result-target').textContent=number(choice.target_mw);$('result-helper').textContent=number(choice.helper_mw);$('result-route').textContent=words[choice.mode];
      $('result-explanation').textContent=words[choice.mode==='original'?'originalExplain':choice.mode==='switch-63'?'switchExplain':'relocateExplain'];
      $('region-mode').value=choice.mode;alternatives();drawRegion();
      status('constructor-status',words.constructed,'success');status('construction-verification',words.needsVerify);
      $('construction-details').textContent=JSON.stringify({request,construction:choice,physics:offer.physics},null,2);
    }catch(error){choice=null;request=null;status('constructor-status',words.invalid,'error');$('construction-details').textContent=error.message;}
  });
  ['target-request','allow-switch','allow-relocate'].forEach(id=>$(id).addEventListener('input',clearResult));
  document.querySelectorAll('[data-request]').forEach(button=>button.addEventListener('click',()=>{$('target-request').value=button.dataset.request;clearResult();$('target-request').focus();}));
  $('region-mode').addEventListener('change',drawRegion);
  $('verify-construction').addEventListener('click',async()=>{
    if(!choice||choice.status!=='constructed-dc-research')return;
    const run=version,capturedChoice=structuredClone(choice),capturedRequest=structuredClone(request);
    receipt=null;$('download-construction').disabled=true;$('verify-construction').disabled=true;status('construction-verification',words.verifying);
    try{
      const checked=await core.verifyConstruction(offer,capturedChoice,data.witness_text,grid,capturedRequest);
      if(run!==version)return;
      receipt=checked;$('download-construction').disabled=false;status('construction-verification',words.verified,'success');
      $('construction-details').textContent=JSON.stringify({request:capturedRequest,construction:capturedChoice,verification:checked},null,2);
    }catch(error){if(run===version)status('construction-verification',words.failed+error.message,'error');}
    finally{if(run===version)$('verify-construction').disabled=false;}
  });
  function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
  function judgment(){return {decision:document.querySelector('input[name="judgment"]:checked').value,reason:$('judgment-reason').value};}
  $('download-construction').addEventListener('click',()=>{
    if(!receipt||!choice||!request)return;
    const record={schema:'frontier/connection-construction/v1',language:fr?'fr':'en',name:'CONNECTION DISCOVERY Ω',request,construction:choice,verification:receipt,judgment:judgment(),
      evidence:{offer:JSON.parse(data.offer_text),offer_sha256:core.offerSha256,witness_sha256:core.witnessSha256,source_sha256:core.sourceSha256},
      retained_instrument:'CONNECTION-DISCOVERY.zip',scope:receipt.scope};
    download('CONNECTION-DISCOVERY-construction.json',JSON.stringify(record,null,2)+'\n','application/json');status('construction-verification',words.saved,'success');
  });
  function topologyData(){
    if(!patch||patch.parent_schema!==grid.schema||patch.parent_source_sha256!==grid.source.sha256||patch.parent_model_sha256!==grid.model_sha256)throw Error('Topology evidence parent mismatch.');
    const removed=grid.model.branches.filter(b=>b.id==='63');
    const canonical=v=>v&&typeof v==='object'?(Array.isArray(v)?v.map(canonical):Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]))):v;
    if(removed.length!==1||JSON.stringify(canonical(removed[0]))!==JSON.stringify(canonical(patch.removed_branch)))throw Error('Removed branch differs from the source.');
    return {...grid,model:{...grid.model,branches:grid.model.branches.filter(b=>b.id!=='63')},certificates:patch.certificates,ac:patch.ac,model_sha256:patch.model_sha256};
  }
  $('verify-topology').addEventListener('click',async()=>{
    $('verify-topology').disabled=true;status('topology-status',words.verifying);
    try{
      if(!offer)throw Error('Released offer is unavailable.');
      // The offer checker independently binds the full original model bytes.
      const zero={target_mw:0,allowed_modes:['original']};
      await core.verifyConstruction(offer,core.construct(offer,zero),data.witness_text,grid,zero);
      const changed=topologyData();
      const baselineDC=Object.fromEntries(['single','pair','relocation'].map(mode=>[mode,physics.verify(grid,mode)]));
      const baselineAC=Object.fromEntries(['single','pair','single_pf095','pair_pf095'].map(mode=>[mode,physics.verifyAC(grid,mode)]));
      const switchedDC=physics.verify(changed,'single'),switchedAC=Object.fromEntries(['single','single_pf095'].map(mode=>[mode,physics.verifyAC(changed,mode)]));
      topologyReceipt={source_sha256:grid.source.sha256,intervention:patch.intervention,dc:{original:baselineDC,switched:switchedDC},ac:{original:baselineAC,switched:switchedAC},scope:patch.scope};
      $('topology-details').textContent=JSON.stringify({source_sha256:grid.source.sha256,intervention:patch.intervention,
        dc:Object.fromEntries([...Object.entries(baselineDC).map(([k,v])=>[k,{targetMW:v.targetMW,helperMW:v.helperMW,checks:v.checks}]),['switched',{targetMW:switchedDC.targetMW,helperMW:switchedDC.helperMW,checks:switchedDC.checks}]]),
        ac:{original:Object.fromEntries(Object.entries(baselineAC).map(([k,v])=>[k,{targetMW:v.targetMW,helperMW:v.helperMW,checks:v.checks}])),switched:Object.fromEntries(Object.entries(switchedAC).map(([k,v])=>[k,{targetMW:v.targetMW,helperMW:v.helperMW,checks:v.checks}]))},scope:patch.scope},null,2);
      status('topology-status',words.topologyChecked,'success');
    }catch(error){topologyReceipt=null;status('topology-status',words.failed+error.message,'error');}
    finally{$('verify-topology').disabled=false;}
  });
  $('download-next-brief').addEventListener('click',()=>{
    const lead=fr?`# FRONTIER Ω — Prochaine découverte\n\nObjectif : trouver une possibilité économique exceptionnelle et conserver les moyens de découvrir la suivante.\n\nPoint de départ vérifié : dans le modèle public Maryland de 16 h, l’ouverture du lien 63 porte la charge cible AC de 782,37 à 1 151,02 MW sans complément. Le même lien améliore aussi le cas de 4 h. Ce résultat remplace la nécessité supposée d’un complément lorsque la topologie peut changer. Le déplacement libre reste une alternative DC supérieure.\n\nInstrument conservé : offre compacte de 22 sommets et constructeur de demandes à charge complémentaire minimale, avec répartition complète vérifiable. Les enveloppes sont strictement DC; aucune interpolation AC n’est autorisée.\n\nExpérience décisive suivante : utiliser un modèle d’exploitant autorisé, un besoin réel au site fixe, la manœuvrabilité confirmée et des études AC, temporelles et de fiabilité. Examiner les erreurs de paramètres, les obligations des participants et les alternatives complètes. Les 30 pannes non prises en charge et les sensibilités défavorables restent dans le dossier.\n\nChoisir selon la conséquence et le caractère prometteur, sans exiger un paiement pour reconnaître une possibilité. Ne pas confondre cette reconnaissance avec une capacité physique, un contrat, une rentabilité ou une meilleure intelligence autonome démontrés.\n`:
      `# FRONTIER Ω — Next discovery\n\nObjective: find an exceptional economic opportunity and retain the means to discover the next one.\n\nVerified starting point: in the public Maryland 16:00 research model, opening link 63 raises fixed-target AC load from 782.37 to 1,151.02 MW without a companion. The same frozen link also improves the 04:00 case. This replaces the presumed need for a companion where changing topology is permitted. Free relocation remains a stronger DC alternative.\n\nRetained instrument: a compact 22-vertex offer and minimum-companion request constructor, with complete dispatch replay. Envelopes are strictly DC; no AC interpolation is authorized.\n\nNext decisive experiment: use an authorized operator model, a real fixed-site need, confirmed switchability, and AC, temporal and reliability studies. Challenge inferred parameters, participant obligations and strong complete alternatives. Preserve the 30 unsupported outages and unfavorable sensitivity cases.\n\nChoose by consequence and promise without requiring a payment to recognize a possibility. Keep that recognition distinct from established physical capacity, contracts, profit or improved autonomous discovery.\n`;
    const details=`\nSource SHA-256: ${core.sourceSha256}\nOffer SHA-256: ${core.offerSha256}\n\n${JSON.stringify({judgment:judgment(),request,construction:choice,verification:receipt,physics_replayed:Boolean(topologyReceipt)},null,2)}\n`;
    download(fr?'CONNECTION-DISCOVERY-prochain-mandat.txt':'CONNECTION-DISCOVERY-next-discovery.txt',lead+details,'text/plain;charset=utf-8');status('retention-status',words.briefSaved,'success');
  });
  if(location.protocol==='file:'){
    $('download-instrument').hidden=true;
    document.querySelector('.retain-section>.caption').textContent=fr?'Vous utilisez l’instrument conservé. Gardez le dossier complet; téléchargez votre construction vérifiée et le prochain mandat pour conserver votre travail.':'You are using the retained instrument. Keep the complete folder; download your checked construction and next discovery brief to save your work.';
  }
  (async()=>{
    try{offer=await core.openOffer(data.offer_text);$('construct-button').disabled=false;status('constructor-status',words.ready);drawRegion();}
    catch(error){status('constructor-status',words.failed+error.message,'error');$('construct-button').disabled=true;$('verify-topology').disabled=true;}
  })();
})();
