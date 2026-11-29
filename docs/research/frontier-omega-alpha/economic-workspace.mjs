/* SPDX-License-Identifier: Apache-2.0 */
import {review, analyze, mountCapacity} from './economic-return-core.mjs';
import {setupOpportunityPortfolio} from './opportunity-portfolio.mjs';
export const sample = Object.freeze({normal:100,low:70,protected:40,job:4,immediate:1,delay:2,lowCount:3,period:12});
const limited=(v,max=1600)=>typeof v==='string'?v.trim().slice(0,max):'';
export function inspectReturn(raw){
  if(typeof raw!=='string'||!raw.trim()||new TextEncoder().encode(raw).length>32768)return null;
  let body=raw,explicit=[];
  try{
    const obj=JSON.parse(raw);
    if(obj&&typeof obj==='object'&&!Array.isArray(obj)){
      body=limited(obj.work,32768)||limited(obj.summary,32768)||raw;
      if(Array.isArray(obj.opportunities))explicit=obj.opportunities.slice(0,16).filter(o=>o&&typeof o==='object'&&!Array.isArray(o)).map(o=>({title:limited(o.title,100),hypothesis:limited(o.hypothesis||o.description),productiveAsset:limited(o.productiveAsset,800)})).filter(o=>o.title&&o.hypothesis);
    }
  }catch{/* Ordinary research prose remains valid. */}
  const result=review(body);
  if(explicit.length){result.opportunities=explicit;result.title=explicit[0].title;}
  return result;
}
function node(doc,tag,text,cls){const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
function save(doc,data){const href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=node(doc,'a');a.href=href;a.download='frontier-research-capsule.json';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);}
const rendered=new WeakMap();
export function renderReturn(target,raw,{fr=false,onContinue}={}){
  if(!target)return;
  const previous=rendered.get(target);
  if(previous?.raw===raw&&previous.fr===fr)return;
  target.replaceChildren();target.hidden=true;delete target.dataset.actionable;rendered.delete(target);
  const result=inspectReturn(raw);if(!result)return;
  rendered.set(target,{raw,fr});target.hidden=false;
  const doc=target.ownerDocument,t=(en,f)=>fr?f:en,n=(tag,text,cls)=>node(doc,tag,text,cls);
  target.dataset.actionable=String(Boolean(result.opportunities.length||result.capacity||result.next));
  target.append(n('p',t('RETURNED DISCOVERY · LOCAL REVIEW','DÉCOUVERTE RETOURNÉE · EXAMEN LOCAL'),'packet-meta'),n('h4',result.title||t('Your returned research','Votre recherche retournée')),n('p',result.lead,'economic-copy'));
  const cards=n('div',undefined,'economic-cards');
  for(const o of result.opportunities){const card=n('article',undefined,'economic-card');card.append(n('h5',o.title),n('p',o.hypothesis,'economic-copy'));if(o.productiveAsset)card.append(n('p',t('Productive asset · ','Actif productif · ')+o.productiveAsset));const keep=n('button',t('Keep in my portfolio','Conserver dans mon portefeuille'),'quiet');keep.type='button';keep.dataset.portfolioRetain='';keep.addEventListener('click',()=>{if(doc.getElementById('member')?.hidden)return;window.dispatchEvent(new CustomEvent('frontier:portfolio-retain',{detail:o}));});card.append(keep);cards.append(card);}
  if(result.opportunities.length)target.append(cards);
  else target.append(n('p',t('No explicit opportunity cards detected. The original is retained; continue your research or supply a structured response.','Aucune fiche de piste explicite détectée. L’original est conservé; poursuivez votre recherche ou fournissez une réponse structurée.'),'packet-meta'));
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
