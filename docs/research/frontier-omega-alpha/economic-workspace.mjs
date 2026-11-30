/* SPDX-License-Identifier: Apache-2.0 */
import {review, analyze, mountCapacity} from './economic-return-core.mjs';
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
  const issues=[];
  let obj=parsed.value;
  if(obj){body=limited(obj.work,32768)||limited(obj.summary,32768)||raw;
    if(!Array.isArray(obj.opportunities)&&body!==raw){const nested=returnedObject(body);if(nested.value?.opportunities||nested.ambiguous){parsed=nested;obj=nested.value;}}
  }
  if(parsed.ambiguous){structured=true;issues.push({index:null,reason:'AMBIGUOUS_STRUCTURED_RETURNS'});}
  if(obj&&Object.hasOwn(obj,'opportunities')){
    structured=true;
    if(!Array.isArray(obj.opportunities))issues.push({index:null,reason:'OPPORTUNITIES_MUST_BE_ARRAY'});
    else{
      if(obj.opportunities.length>16)issues.push({index:16,reason:'CANDIDATE_LIMIT'});
      for(const [index,value] of obj.opportunities.slice(0,16).entries()){
        try{explicit.push(reviewedProposal(value));candidateIndices.push(index);}catch(error){issues.push({index,reason:error.message.split(':')[0]});}
      }
    }
  }
  const result=review(body);
  if(structured){result.opportunities=explicit;result.candidateIndices=candidateIndices;if(explicit.length)result.title=explicit[0].title;}
  if(obj){const next=limited(obj.nextAction||obj.next,1800);if(next)result.next=next;}
  if(issues.length)result.issues=issues;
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
export function renderReturn(target,raw,{fr=false,onContinue,originContext={},originReport}={}){
  if(!target)return;
  const context={...originContext},report=originReport===undefined?undefined:structuredClone(originReport);
  const contextKey=canonical({context,...(report===undefined?{}:{report})}),previous=rendered.get(target);
  if(previous?.raw===raw&&previous.fr===fr&&previous.contextKey===contextKey)return;
  target.replaceChildren();target.hidden=true;delete target.dataset.actionable;rendered.delete(target);
  const result=inspectReturn(raw);if(!result)return;
  const token={raw,fr,contextKey};rendered.set(target,token);target.hidden=false;
  const doc=target.ownerDocument,t=(en,f)=>fr?f:en,n=(tag,text,cls)=>node(doc,tag,text,cls);
  target.dataset.actionable=String(Boolean(result.opportunities.length||result.capacity||result.next));
  target.append(n('p',t('RETURNED DISCOVERY · LOCAL REVIEW','DÉCOUVERTE RETOURNÉE · EXAMEN LOCAL'),'packet-meta'),n('h4',result.title||t('Your returned research','Votre recherche retournée')),n('p',result.lead,'economic-copy'));
  const cards=n('div',undefined,'economic-cards');
  for(const [index,o] of result.opportunities.entries()){
    const card=n('article',undefined,'economic-card');card.append(n('h5',o.title),n('p',o.hypothesis,'economic-copy'));
    if(o.productiveAsset)card.append(n('p',t('Productive asset · ','Actif productif · ')+o.productiveAsset));
    const keep=n('button',t('Keep in my portfolio','Conserver dans mon portefeuille'),'quiet'),status=n('p','','packet-meta');
    keep.type='button';keep.dataset.portfolioRetain='';status.setAttribute('role','status');
    keep.addEventListener('click',async()=>{
      if(doc.getElementById('member')?.hidden||keep.disabled)return;
      keep.disabled=true;status.textContent='';
      try{
        const prepared=await prepareReturnedProposal(raw,o,{originContext:context,originReport:report,candidateIndex:result.candidateIndices?.[index]??index});
        if(doc.getElementById('member')?.hidden||rendered.get(target)!==token||!target.isConnected)return;
        window.dispatchEvent(new CustomEvent('frontier:portfolio-retain',{detail:{...o,...prepared}}));
      }catch{
        if(rendered.get(target)===token&&!doc.getElementById('member')?.hidden)status.textContent=t('This proposal could not be prepared. Keep the original response and check its fields.','Impossible de préparer cette piste. Conservez la réponse originale et vérifiez ses champs.');
      }finally{if(rendered.get(target)===token)keep.disabled=false;}
    });
    card.append(keep,status);cards.append(card);
  }
  if(result.opportunities.length)target.append(cards);
  else target.append(n('p',t('No explicit opportunity cards detected. The original is retained; continue your research or supply a structured response.','Aucune fiche de piste explicite détectée. L’original est conservé; poursuivez votre recherche ou fournissez une réponse structurée.'),'packet-meta'));
  if(result.issues?.length)target.append(n('p',t('Some structured proposals need correction before retention. Their complete text remains in the original response.','Certaines pistes structurées doivent être corrigées avant leur conservation. Leur texte complet reste dans la réponse originale.'),'packet-meta'));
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
  const clear=()=>{input.value='';renderReturn(out,'');status.textContent='';};
  id('economic-analyze').addEventListener('click',()=>{if(member.hidden)return;if(!inspectReturn(input.value)){status.textContent=t('Paste a nonempty report of at most 32 KiB.','Collez un rapport non vide de 32 Kio au maximum.');return;}renderReturn(out,input.value,{fr});status.textContent=t('Reviewed locally. Nothing uploaded.','Examen local. Aucun téléversement.');out.focus({preventScroll:true});out.scrollIntoView({block:'start'});});
  id('economic-clear').addEventListener('click',()=>{if(!member.hidden)clear();});
  window.addEventListener('frontier:member-view',e=>{if(!member.hidden&&e.detail==='economic-workspace'&&!model.childElementCount)mountCapacity(model,sample,fr?'fr':'en',{example:true});});
  window.addEventListener('frontier:member-lock',()=>{clear();model.replaceChildren();});
  return portfolio;
}
