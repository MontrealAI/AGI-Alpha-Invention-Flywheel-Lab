/* SPDX-License-Identifier: Apache-2.0 */
import {review, analyze, mountCapacity, mountReleasePassport} from './economic-return-core.mjs';
import {setupOpportunityPortfolio} from './opportunity-portfolio.mjs';
import {createDiscoveryOrigin, normalizeDiscoveryProposal, normalizeDiscoveryOrigin} from './opportunity-portfolio-core.mjs';
import {canonical, fingerprint} from './outcome-receipt.mjs';
export const sample = Object.freeze({normal:100,low:70,protected:40,job:4,immediate:1,delay:2,lowCount:3,period:12});
const limited=(v,max=1600)=>typeof v==='string'?v.trim().slice(0,max):'';
function returnedObject(raw){
  const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);
  try{const value=JSON.parse(raw);if(plain(value))return {value};}catch{/* A fenced response or ordinary prose can still be useful. */}
  const candidates=[];
  for(const match of raw.matchAll(/(?:^|\n)[ \t]*```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```/gi)){
    try{const value=JSON.parse(match[1]);if(plain(value))candidates.push(value);}catch{/* Invalid code fences stay in the original response. */}
  }
  // Ordinary assistant replies sometimes append one unfenced JSON object after
  // prose. Only accept a complete top-level object with explicit opportunities;
  // never guess from nested fragments or choose between multiple envelopes.
  if(!candidates.length){
    for(const match of raw.matchAll(/(?:^|\n)[ \t]*(\{)/gu)){
      const start=match.index+match[0].lastIndexOf('{');let depth=0,quoted=false,escaped=false,end=-1;
      for(let pos=start;pos<raw.length;pos++){
        const ch=raw[pos];
        if(quoted){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch==='"')quoted=false;continue;}
        if(ch==='"'){quoted=true;continue;}
        if(ch==='{')depth++;
        if(ch==='}'&&--depth===0){end=pos+1;break;}
      }
      if(end<0)continue;
      try{const value=JSON.parse(raw.slice(start,end));if(plain(value)&&Array.isArray(value.opportunities))candidates.push(value);}catch{/* Incomplete objects stay as original text. */}
    }
  }
  const proposals=candidates.filter(value=>Array.isArray(value.opportunities));
  if(proposals.length>1)return {ambiguous:true};
  return {value:proposals[0]||(candidates.length===1?candidates[0]:null)};
}
function reviewedProposal(value){
  const draft=normalizeDiscoveryProposal(value);
  const legacy=!draft.discovery&&!draft.sources.length&&!draft.capabilities.length&&
    !['constraint','capturePath','frontierDependency','strongestAlternative','decisiveExperiment','nextPossibility','evidenceNote'].some(key=>draft[key]);
  // Preserve the small legacy prose-card shape while retaining every supported
  // arrangement field for structured returns. Neither form grants ownership.
  return legacy?{title:draft.title,hypothesis:draft.outcome,productiveAsset:draft.productiveMeans}
    :{...draft,hypothesis:draft.outcome,productiveAsset:draft.productiveMeans};
}
export function inspectReturn(raw){
  if(typeof raw!=='string'||!raw.trim()||new TextEncoder().encode(raw).length>32768)return null;
  let body=raw,parsed=returnedObject(raw),explicit=[],structured=false;
  const candidateIndices=[];
  const issues=[],unretained=[];
  let obj=parsed.value;
  if(obj){
    // A structured response is data, not presentation text. Never surface its
    // serialized JSON as a member-facing overview, even without a summary.
    const prose=limited(obj.work,32768)||limited(obj.summary,32768);
    body=Object.hasOwn(obj,'opportunities') ? (limited(obj.summary,32768)||'') : (prose||raw);
    if(!Array.isArray(obj.opportunities)&&body!==raw){
      const nested=returnedObject(prose);
      if(nested.value?.opportunities||nested.ambiguous){
        parsed=nested;obj=nested.value;
        body=limited(obj?.summary,32768)||'';
      }
    }
  }
  if(parsed.ambiguous){structured=true;issues.push({index:null,reason:'AMBIGUOUS_STRUCTURED_RETURNS'});}
  if(obj&&Object.hasOwn(obj,'opportunities')){
    structured=true;
    if(!Array.isArray(obj.opportunities))issues.push({index:null,reason:'OPPORTUNITIES_MUST_BE_ARRAY'});
    else{
      if(obj.opportunities.length>16)issues.push({index:16,reason:'CANDIDATE_LIMIT'});
      for(const [index,value] of obj.opportunities.slice(0,16).entries()){
        try{explicit.push(reviewedProposal(value));candidateIndices.push(index);}catch(error){const [reason,...fieldParts]=String(error.message).split(':');const field=fieldParts.join(':').trim();issues.push({index,reason,...(field?{field}:{})});if(value&&typeof value==='object'&&!Array.isArray(value))unretained.push({index,title:limited(value.title,160),outcome:limited(value.outcome||value.hypothesis||value.possibility,1600),reason,field});}
      }
    }
  }
  const result=review(body);
  if(structured){result.opportunities=explicit;result.candidateIndices=candidateIndices;if(explicit.length)result.title=explicit[0].title;}
  if(obj){const next=limited(obj.nextAction||obj.next,1800);if(next)result.next=next;}
  if(issues.length)result.issues=issues;
  if(unretained.length)result.unretained=unretained;
  return result;
}
/** Bind an explicitly selected proposal to the actual returned text and optional supplying report. */
export async function prepareReturnedProposal(raw,candidate,{originContext={},originReport,candidateIndex=0}={}){
  const proposal=normalizeDiscoveryProposal(candidate),context={...originContext,candidateIndex};
  const inspected=inspectReturn(raw),selected=inspected?.opportunities.find((item,index)=>(inspected.candidateIndices?.[index]??index)===candidateIndex);
  if(!selected||canonical(normalizeDiscoveryProposal(selected))!==canonical(proposal))throw Error('RETURN_PROPOSAL_BINDING');
  const report=originReport===undefined?null:structuredClone(originReport);
  if(report!==null){
    if(!report||typeof report!=='object'||Array.isArray(report)||new TextEncoder().encode(canonical(report)).length>2*1024*1024)throw Error('RETURN_REPORT_FORMAT');
    if(report.runId!==context.runId||report.revision!==context.missionRevision||(report.requestId??null)!==(context.requestId??null))throw Error('RETURN_REPORT_BINDING');
    const original=(report.artifacts||[]).some(file=>['assisted-original','assisted-text','browser-text'].includes(file?.kind)&&file.content===raw);
    if(report.work!==raw&&!original)throw Error('RETURN_REPORT_TEXT');
    // A supplied report hash is only a claim. Hash the actual snapshot instead.
    delete context.reportSha256;
  }
  const [base,reportSha256]=await Promise.all([createDiscoveryOrigin(raw,context),report===null?null:fingerprint(report)]);
  const origin=report===null?base:normalizeDiscoveryOrigin({...base,reportSha256});
  return normalizeDiscoveryProposal(proposal,{origin});
}
function node(doc,tag,text,cls){const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function save(doc,data){const href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=node(doc,'a');a.href=href;a.download='frontier-research-capsule.json';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);}
const rendered=new WeakMap();
const workedCases=Object.freeze({
  en:Object.freeze({url:'research-cases/flexible-compute-discovery.en.json',sha256:'fef2ab23213d59ef79220c779423747ada07e82bd357669dd5c6eb9bc5a63e68'}),
  fr:Object.freeze({url:'research-cases/flexible-compute-discovery.fr.json',sha256:'b65e5565134b030db40b7f8a03856799b86da94ea3d480be01ed4ec40c54d54c'}),
});
async function readWorkedCase(language,signal){
  const source=workedCases[language],response=await fetch(source.url,{cache:'no-store',credentials:'omit',redirect:'error',signal});
  if(!response.ok)throw Error('RESEARCH_CASE_UNAVAILABLE');
  const chunks=[];let size=0;const reader=response.body?.getReader();
  if(reader){try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>32768)throw Error('RESEARCH_CASE_SIZE');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});}}
  else{const value=new Uint8Array(await response.arrayBuffer());size=value.length;if(size>32768)throw Error('RESEARCH_CASE_SIZE');chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),byte=>byte.toString(16).padStart(2,'0')).join('');
  if(digest!==source.sha256)throw Error('RESEARCH_CASE_CHANGED');
  const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes),result=inspectReturn(raw);
  if(!result||result.issues?.length||!result.opportunities.length)throw Error('RESEARCH_CASE_FORMAT');
  return raw;
}
const workspaceEpochs=new WeakMap();
function workspaceEpoch(doc){
  let state=workspaceEpochs.get(doc);
  if(!state){state={value:0};workspaceEpochs.set(doc,state);for(const event of ['frontier:portfolio-change','frontier:member-lock'])doc.defaultView?.addEventListener(event,()=>{state.value++;});}
  return state;
}
export function renderReturn(target,raw,{fr=false,onContinue,originContext={},originReport,example=false}={}){
  if(!target)return;
  const context={...originContext},report=originReport===undefined?undefined:structuredClone(originReport);
  const contextKey=canonical({context,example,...(report===undefined?{}:{report})}),previous=rendered.get(target);
  if(previous?.raw===raw&&previous.fr===fr&&previous.contextKey===contextKey)return;
  target.replaceChildren();target.hidden=true;delete target.dataset.actionable;delete target.dataset.researchExample;rendered.delete(target);
  const result=inspectReturn(raw);if(!result)return;
  const token={raw,fr,contextKey};rendered.set(target,token);target.hidden=false;
  const doc=target.ownerDocument,t=(en,f)=>fr?f:en,n=(tag,text,cls)=>node(doc,tag,text,cls),workspace=workspaceEpoch(doc);
  target.dataset.actionable=String(Boolean(result.opportunities.length||result.capacity||result.next));
  if(example)target.dataset.researchExample='true';
  target.append(n('p',example?t('WORKED RESEARCH CASE · LOCAL REVIEW','CAS DE RECHERCHE · EXAMEN LOCAL'):t('RETURNED DISCOVERY · LOCAL REVIEW','DÉCOUVERTE RETOURNÉE · EXAMEN LOCAL'),'packet-meta'),n('h4',result.title||t('Your returned research','Votre recherche retournée')),n('p',result.lead||t('Review the proposed opportunities and compare their evidence before retaining them.','Examinez les possibilités proposées et comparez leurs preuves avant de les conserver.'),'economic-copy'));
  const cards=n('div',undefined,'economic-cards');
  for(const [index,o] of result.opportunities.entries()){
    const card=n('article',undefined,'economic-card economic-discovery-card');card.dataset.discoveryCandidate=String(result.candidateIndices?.[index]??index);
    card.append(n('p',t('PROPOSED POSSIBILITY','POSSIBILITÉ PROPOSÉE'),'packet-meta'),n('h5',o.title),n('p',o.hypothesis,'economic-copy'));
    const details=o.discovery||{};
    const fact=(parent,title,copy,cls='')=>{if(!copy)return;const item=n('div',undefined,'economic-discovery-fact '+cls);item.append(n('h6',title),n('p',copy));parent.append(item);};
    fact(card,t('Who benefits','Pour qui'),details.beneficiary);
    fact(card,t('Why it deserves attention','Pourquoi s’y intéresser'),details.exceptionalBecause,'economic-discovery-interest');
    fact(card,t('The means to invent','Les moyens à inventer'),details.missingMeans||o.productiveMeans||o.productiveAsset);
    const comparison=n('details',undefined,'economic-discovery-comparison');comparison.dataset.discoveryComparison='';
    comparison.append(n('summary',t('Compare the route, test and evidence','Comparer la voie, l’essai et les preuves')));
    fact(comparison,t('Why now','Pourquoi maintenant'),o.frontierDependency);
    fact(comparison,t('The productive arrangement','L’organisation productive'),details.arrangement);
    fact(comparison,t('The obstruction','L’obstacle'),o.constraint);
    fact(comparison,t('Strongest complete alternative','Meilleure alternative complète'),o.strongestAlternative);
    fact(comparison,t('The decisive experiment','L’expérience décisive'),o.decisiveExperiment);
    fact(comparison,t('Acceptance and falsification','Acceptation et réfutation'),details.acceptance);
    fact(comparison,t('How value could be captured','Comment créer et capter la valeur'),o.capturePath);
    fact(comparison,t('What remains useful','Ce qui reste utile'),o.productiveMeans||o.productiveAsset);
    fact(comparison,t('What it could open next','Ce que cela pourrait ouvrir ensuite'),o.nextPossibility);
    if(details.assumptions?.length){const list=n('ul');for(const assumption of details.assumptions)list.append(n('li',assumption));comparison.append(n('h6',t('Assumptions to challenge','Hypothèses à éprouver')),list);}
    if(details.participants?.length){const participants=n('div',undefined,'economic-discovery-participants');participants.append(n('h6',t('Participants and outside options','Participants et solutions de rechange')));for(const participant of details.participants){const item=n('div');item.append(n('strong',participant.role));fact(item,t('Contribution','Contribution'),participant.contribution);fact(item,t('Outside option','Solution de rechange'),participant.outsideOption);fact(item,t('Reason to participate','Raison de participer'),participant.reasonToJoin);participants.append(item);}comparison.append(participants);}
    fact(comparison,t('Limits and unresolved evidence','Limites et preuves à établir'),details.limits||o.evidenceNote);
    const references=details.sourceReferences||[];
    if(references.length){const sources=n('div',undefined,'economic-discovery-sources');sources.append(n('h6',t('Supplied source references','Références sources fournies')));for(const reference of references){const item=n('div'),a=n('a',reference.title||reference.url);a.href=reference.url;a.target='_blank';a.rel='noopener noreferrer';item.append(a);if(reference.version)item.append(n('span',t('Version · ','Version · ')+reference.version));if(reference.publishedAt)item.append(n('span',t('Published · ','Publié · ')+reference.publishedAt));if(reference.sha256)item.append(n('code',reference.sha256));sources.append(item);}sources.append(n('p',t('These references came with the response; they have not been independently retrieved or verified here.','Ces références accompagnent la réponse; elles n’ont pas été récupérées ou vérifiées indépendamment ici.'),'packet-meta'));comparison.append(sources);}
    if(comparison.childElementCount>1)card.append(comparison);
    const keep=n('button',t('Keep in my portfolio','Conserver dans mon portefeuille'),'quiet'),status=n('p','','packet-meta');
    keep.type='button';keep.dataset.portfolioRetain='';status.setAttribute('role','status');
    const prepare=n('button',t('Keep & prepare experiment','Conserver et préparer l’expérience'),'entry-button');prepare.type='button';prepare.dataset.portfolioExperiment='';
    const retain=async action=>{
      if(doc.getElementById('member')?.hidden||keep.disabled||prepare.disabled)return;
      const epoch=workspace.value;keep.disabled=prepare.disabled=true;status.textContent='';
      try{
        const prepared=await prepareReturnedProposal(raw,o,{originContext:context,originReport:report,candidateIndex:result.candidateIndices?.[index]??index});
        if(doc.getElementById('member')?.hidden||rendered.get(target)!==token||!target.isConnected)return;
        if(workspace.value!==epoch){status.textContent=t('Your portfolio changed while this proposal was being prepared. Review the current workspace, then choose the action again.','Votre portefeuille a changé pendant la préparation. Examinez l’espace actuel, puis choisissez de nouveau l’action.');return;}
        window.dispatchEvent(new CustomEvent(action==='experiment'?'frontier:proposal-experiment':'frontier:portfolio-retain',{detail:{...o,...prepared}}));
      }catch{
        if(rendered.get(target)===token&&!doc.getElementById('member')?.hidden)status.textContent=t('This proposal could not be prepared. Keep the original response and check its fields.','Impossible de préparer cette piste. Conservez la réponse originale et vérifiez ses champs.');
      }finally{if(rendered.get(target)===token)keep.disabled=prepare.disabled=false;}
    };
    keep.addEventListener('click',()=>retain('review'));prepare.addEventListener('click',()=>retain('experiment'));
    const controls=n('div',undefined,'mv-actions economic-discovery-actions');controls.append(prepare,keep);
    card.append(controls,n('p',t('Keeps this hypothesis in your open portfolio and prepares an editable test. You review and freeze the plan before execution.','Conserve cette hypothèse dans le portefeuille ouvert et prépare un essai modifiable. Vous examinez et fixez le plan avant l’exécution.'),'economic-discovery-action-note'),status);cards.append(card);
  }
  if(result.opportunities.length)target.append(cards);
  else if(!result.unretained?.length)target.append(n('p',t('No explicit opportunity cards detected. The original is retained.','Aucune fiche de piste explicite détectée. L’original est conservé.'),'packet-meta'));
  if(result.unretained?.length){
    const previews=n('section',undefined,'economic-cards');previews.append(n('h5',t('Recovered candidate previews · not retained','Aperçus des pistes récupérées · non conservées')));
    for(const candidate of result.unretained){
      const card=n('article',undefined,'economic-card');card.append(n('h5',candidate.title||t('Candidate ','Piste ')+(candidate.index+1)),n('p',candidate.outcome||t('Open the original for the complete proposal.','Ouvrez l’original pour la proposition complète.')),n('p',candidate.reason+(candidate.field?' · '+candidate.field:''),'packet-meta'));previews.append(card);
    }
    target.append(previews);
  }
  if(result.issues?.length){
    const repair=n('div',undefined,'economic-card');repair.append(n('h5',t('Repair the response without losing the research','Corriger la réponse sans perdre la recherche')),n('p',t('The original is preserved. Invalid proposals cannot be retained as if they passed the import contract. The fields below are the exact validation findings.','L’original est conservé. Les pistes invalides ne peuvent être conservées comme si elles avaient satisfait au contrat d’importation. Voici les constats de validation.')));
    const list=n('ul');for(const issue of result.issues)list.append(n('li',(issue.index===null?'':(issue.index+1)+'. ')+issue.reason+(issue.field?' · '+issue.field:'')));repair.append(list);
    const instruction=t('Reformat the original discovery response as one valid JSON object with summary, opportunities and nextAction. Preserve all substantive findings and adverse evidence. Correct these import findings: ','Reformater la réponse originale en un seul objet JSON valide contenant summary, opportunities et nextAction. Préserver les constats et preuves défavorables. Corriger ces erreurs : ')+result.issues.map(i=>(i.index===null?'':(i.index+1)+': ')+i.reason+(i.field?' '+i.field:'')).join('; ')+'. '+t('Use only capabilities inference, reasoning, agents, engineering, science, verification, coordination. Unknown source metadata must be omitted or empty strings; omit unknown URLs. Do not invent or upgrade evidence.','Utiliser uniquement les capacités inference, reasoning, agents, engineering, science, verification, coordination. Omettre les métadonnées sources inconnues ou utiliser des chaînes vides; omettre les URL inconnues. Ne rien inventer ni renforcer les preuves.');
    const copy=n('button',t('Copy repair brief with original','Copier la consigne de correction et l’original'),'entry-button');copy.type='button';
    const feedback=n('p','','packet-meta');feedback.setAttribute('role','status');
    const fallback=n('textarea');fallback.readOnly=true;fallback.hidden=true;fallback.rows=5;fallback.setAttribute('aria-label',t('Repair brief for manual copying','Consigne de correction à copier'));
    copy.addEventListener('click',async()=>{if(doc.getElementById('member')?.hidden)return;const value=instruction+'\n\n'+raw;try{await navigator.clipboard.writeText(value);feedback.textContent=t('Copied. Review before sharing with your chosen intelligence.','Copié. Relisez avant de transmettre à votre intelligence.');}catch{fallback.value=value;fallback.hidden=false;fallback.focus();fallback.select();feedback.textContent=t('Use your browser’s Copy command.','Utilisez la commande Copier du navigateur.');}});
    repair.append(copy,feedback,fallback);target.append(repair);
  }
  if(/(?:RELEASE PASSPORT Ω|\bAnyS1\b)/iu.test(raw)){const passport=n('div');target.append(passport);mountReleasePassport(passport,fr?'fr':'en');}
  if(result.capacity){const model=n('div',undefined,'economic-model');target.append(model);mountCapacity(model,result.capacity,fr?'fr':'en');}
  if(result.next)target.append(n('h5',t('Next concrete investigation','Prochaine investigation concrète')),n('p',result.next,'economic-copy'));
  const actions=n('div',undefined,'mv-actions'),download=n('button',t('Download research capsule','Télécharger la capsule'),'quiet');
  download.type='button';download.addEventListener('click',()=>save(doc,{schema:'frontier/research-capsule-v1',original:raw,opportunities:result.opportunities,next:result.next,scenario:result.capacity,initialCalculation:result.capacity?analyze(result.capacity):null,scope:'Returned research, unverified. Included calculation is synthetic.'}));actions.append(download);
  if(onContinue){const next=n('button',t('Prepare next operation','Préparer la prochaine opération'),'entry-button');next.type='button';next.addEventListener('click',()=>onContinue(result.next));actions.append(next);}
  target.append(actions,n('p',t('Opportunity judgments are not independent verification. Only the built-in model executes locally; pasted code is never run.','Les pistes ne sont pas une validation indépendante. Seul le modèle intégré s’exécute localement; aucun code collé n’est exécuté.'),'packet-meta'));
  const details=n('details');details.append(n('summary',t('Original response','Réponse originale')),n('pre',raw,'economic-original'));target.append(details);
}
export function setupEconomicWorkspace(member){
  const doc=member.ownerDocument,fr=doc.documentElement.lang==='fr',id=k=>doc.getElementById(k),t=(en,f)=>fr?f:en;
  if(!id('economic-workspace'))return;
  const portfolio=setupOpportunityPortfolio(member);
  const input=id('economic-research-input'),out=id('economic-review'),model=id('economic-example-model'),status=id('economic-status');
  const example=node(doc,'section',undefined,'goal-result economic-studio economic-worked-case'),openExample=node(doc,'button',t('Explore a worked discovery','Explorer un cas de découverte'),'entry-button');
  example.setAttribute('aria-labelledby','economic-worked-title');const exampleTitle=node(doc,'h3',t('From flexible power to dependable computation','De l’électricité flexible à un calcul fiable'));exampleTitle.id='economic-worked-title';
  openExample.type='button';openExample.id='economic-worked-case';
  example.append(node(doc,'p',t('RESEARCH EXAMPLE','EXEMPLE DE RECHERCHE'),'packet-meta'),exampleTitle,node(doc,'p',t('Compare three researched possibilities, inspect an executed grid example, and prepare the next experiment.','Comparez trois possibilités étudiées, examinez un exemple de réseau exécuté et préparez la prochaine expérience.')),openExample);
  input.closest('section').before(example);
  let caseRequest=null,reviewEpoch=0;
  const cancelExample=()=>{reviewEpoch++;caseRequest?.abort();caseRequest=null;openExample.disabled=false;};
  const focusReview=()=>{out.focus({preventScroll:true});const offset=member.querySelector('.mf-bar')?.getBoundingClientRect().height||0;window.scrollTo({top:Math.max(0,out.getBoundingClientRect().top+window.scrollY-offset-14),behavior:'instant'});};
  const clear=()=>{cancelExample();input.value='';renderReturn(out,'');status.textContent='';};
  openExample.addEventListener('click',async()=>{
    if(member.hidden||caseRequest)return;
    const epoch=++reviewEpoch,controller=new AbortController();caseRequest=controller;openExample.disabled=true;
    status.textContent=t('Opening the researched example…','Ouverture de l’exemple de recherche…');const timeout=setTimeout(()=>controller.abort(),20000);
    try{const raw=await readWorkedCase(fr?'fr':'en',controller.signal);if(member.hidden||epoch!==reviewEpoch)return;renderReturn(out,raw,{fr,example:true});status.textContent=t('Research example opened. Your text is preserved. Choose a proposal to prepare its next experiment.','Exemple de recherche ouvert. Votre texte est conservé. Choisissez une piste pour préparer sa prochaine expérience.');focusReview();}
    catch{if(!member.hidden&&epoch===reviewEpoch)status.textContent=t('The research example could not be loaded. Your text and portfolio are preserved. You can still review your own research response.','Impossible de charger l’exemple de recherche. Votre texte et votre portefeuille sont conservés. Vous pouvez toujours examiner votre propre réponse de recherche.');}
    finally{clearTimeout(timeout);if(epoch===reviewEpoch){caseRequest=null;openExample.disabled=false;}}
  });
  input.addEventListener('input',()=>{if(caseRequest){cancelExample();status.textContent='';}});
  id('economic-analyze').addEventListener('click',()=>{if(member.hidden)return;cancelExample();if(!inspectReturn(input.value)){status.textContent=t('Paste a nonempty report of at most 32 KiB.','Collez un rapport non vide de 32 Kio au maximum.');return;}renderReturn(out,input.value,{fr});status.textContent=t('Reviewed locally. Nothing uploaded.','Examen local. Aucun téléversement.');focusReview();});
  id('economic-clear').addEventListener('click',()=>{if(!member.hidden)clear();});
  window.addEventListener('frontier:member-view',e=>{if(!member.hidden&&e.detail==='economic-workspace'&&!model.childElementCount)mountCapacity(model,sample,fr?'fr':'en',{example:true});});
  window.addEventListener('frontier:member-lock',()=>{clear();model.replaceChildren();});
  return portfolio;
}
