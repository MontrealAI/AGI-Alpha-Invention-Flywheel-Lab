/* SPDX-License-Identifier: Apache-2.0 */
import {
  CAPABILITIES, DECISIONS, EVIDENCE_KINDS, ASSET_KINDS, ACCESS_KINDS, SIGNAL_EFFECTS, MAX_BYTES,
  createPortfolio, parsePortfolio, exportPortfolio, upsertOpportunity, upsertAsset, addSignal, setPortfolioFocus,
  recordJudgment, recordChallenge, reopenQueue, portfolioSummary, buildInvestigationPrompt, buildChallengePrompt,
  createExperiment, recordExperimentResult, experimentCharterDigest, normalizeExperimentMissionReceipt, verifyExperimentReceiptBindings,
  normalizeDiscoveryProposal, upsertDiscoveryProposal, buildDiscoveryPrompt, draftExperimentAcceptance,
} from './opportunity-portfolio-core.mjs';
import {seedPortfolio} from './opportunity-portfolio-seed.mjs';
import {setupInstrumentWorkspace} from './frontier-instrument-workspace.mjs';

const STORAGE = 'frontier.opportunity-portfolio.v1';
const labels = {
  inference:['Inference','Inférence'],reasoning:['Reasoning','Raisonnement'],agents:['Agents','Agents'],
  engineering:['Engineering','Ingénierie'],science:['Science','Science'],verification:['Verification','Vérification'],coordination:['Coordination','Coordination'],
  explore:['Explore','Explorer'],investigate:['Investigate','Approfondir'],retain:['Retain','Conserver'],park:['Park for later','Mettre en réserve'],
  hypothesis:['Hypothesis','Hypothèse'],'source-reported':['Source-reported','Rapporté par une source'],'local-experiment':['Local experiment record','Essai local consigné'],'independent-review':['Independent review record','Examen indépendant consigné'],
  method:['Method','Méthode'],software:['Software','Logiciel'],data:['Data','Données'],relationship:['Relationship','Relation'],rights:['Rights / access','Droits / accès'],process:['Process','Procédé'],
  proposed:['Proposed','Proposé'],built:['Built','Construit'],'public-reusable':['Public reusable work','Travail public réutilisable'],'permission-needed':['Permission needed','Autorisation à obtenir'],licensed:['Licensed / agreed, as recorded','Licence / accord consigné'],
  available:['Available','Disponible'],tested:['Tested, within recorded scope','Testé, dans le périmètre consigné'],
  enables:['May enable','Peut rendre possible'],challenges:['Challenges the advantage','Conteste l’avantage'],invalidates:['Contradicts a premise','Contredit une prémisse'],uncertain:['Impact uncertain','Effet incertain'],
  incumbent:['Current candidate stronger','Candidat actuel supérieur'],challenger:['Challenger stronger','Concurrent supérieur'],tie:['No demonstrated difference','Aucune différence démontrée'],unresolved:['Unresolved','Non résolu'],
};

export function setupOpportunityPortfolio(member) {
  const doc = member.ownerDocument, root = doc.getElementById('opportunity-portfolio');
  if (!root) return;
  const fr = doc.documentElement.lang === 'fr', lang = fr ? 'fr' : 'en';
  const t = (en,f) => fr ? f : en, label = value => labels[value]?.[fr ? 1 : 0] || value;
  const n = (tag, text, cls) => { const el = doc.createElement(tag); if (text !== undefined) el.textContent = text; if (cls) el.className = cls; return el; };
  const by = id => {const node=doc.getElementById(id);return node&&root.contains(node)?node:null;};
  let state = seedPortfolio(lang), selected = state.opportunities[0]?.id, tab = 'opportunities';
  let editing, editingAsset, pendingImport, epoch = 0, importSerial = 0, initialized = false, brief = '';
  const missionReturns=new Map();
  const experimentDrafts=new Map(), outcomeDrafts=new Map();
  let portfolioFocus;
  let assetIndexState,assetIndex=new Map();
  const charterKey=experiment=>JSON.stringify(Object.fromEntries(Object.entries(experiment).filter(([key])=>key!=='results')));
  const active = () => !member.hidden;
  const tell = message => { if (by('portfolio-status')) by('portfolio-status').textContent = message; };
  const instruments=setupInstrumentWorkspace({member,read:()=>parsePortfolio(exportPortfolio(state)),write:change,epoch:()=>epoch,reveal:id=>{showTab('means');revealPortfolio(id);},discover:options=>discover(options),tell});
  const wrap = action => event => { if (!active()) return; try { action(event); } catch (error) { tell(t('Check the record and its links. ','Vérifiez la fiche et ses liens. ')+error.message); } };
  function button(text,id,action,cls='quiet') {
    const el = n('button',text,cls); el.type='button'; if(id)el.id=id; if(action)el.addEventListener('click',wrap(action)); return el;
  }
  function link(text,url) { const el=n('a',text);el.href=url;el.target='_blank';el.rel='noopener noreferrer';return el; }
  function field(form,id,title,{value='',area=false,required=false,max=2400,type='text'}={}) {
    const box=n('label',undefined,'portfolio-field');box.htmlFor=id;box.append(n('span',title));
    const input=n(area?'textarea':'input');input.id=id;input.name=id;input.value=value;input.required=required;input.maxLength=max;
    if(area)input.rows=3;else input.type=type;
    input.autocomplete='off';box.append(input);form.append(box);return input;
  }
  function select(form,id,title,values,value) {
    const box=n('label',undefined,'portfolio-field');box.htmlFor=id;box.append(n('span',title));
    const input=n('select');input.id=id;for(const item of values){const option=n('option',Array.isArray(item)?item[1]:label(item));option.value=Array.isArray(item)?item[0]:item;input.append(option);}
    if(value!==undefined)input.value=value;box.append(input);form.append(box);return input;
  }
  function checks(form,id,title,values,chosen=[]) {
    const box=n('fieldset',undefined,'portfolio-checks');box.id=id;box.append(n('legend',title));
    for(const value of values){const key=Array.isArray(value)?value[0]:value,text=Array.isArray(value)?value[1]:label(value);const row=n('label');const input=n('input');input.type='checkbox';input.value=key;input.checked=chosen.includes(key);row.append(input,n('span',text));box.append(row);}
    form.append(box);return box;
  }
  const checked = id => [...by(id).querySelectorAll('input:checked')].map(el=>el.value);
  function actions(...items) {const el=n('div',undefined,'mv-actions');el.append(...items);return el;}
  function submit(form,text,id,action) {
    const b=button(text,id,null,'entry-button');b.type='submit';form.append(actions(b));
    // Editors rebuild their fields in the same form. Replace the handler too,
    // so an earlier draft cannot overwrite a successor or duplicate an asset.
    form.onsubmit=event=>{event.preventDefault();wrap(action)(event);};
  }
  function saveText(text,name,type='application/json') {
    const href=URL.createObjectURL(new Blob([text],{type})),a=n('a');a.href=href;a.download=name;doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),1000);
  }
  function clearDrafts(){instruments.reset();experimentDrafts.clear();outcomeDrafts.clear();portfolioFocus=undefined;assetIndexState=undefined;assetIndex.clear();}
  function assetsFor(opportunityId){
    if(assetIndexState!==state){
      // State has already passed the canonical boundary. Index both link directions
      // once, rather than revalidating the entire portfolio for every rendered card.
      const targets=new Map(state.assets.map(asset=>[asset.id,new Set(asset.opportunityIds)]));
      for(const opportunity of state.opportunities)for(const id of opportunity.assetIds)targets.get(id).add(opportunity.id);
      assetIndex=new Map(state.opportunities.map(opportunity=>[opportunity.id,[]]));
      for(const asset of state.assets)for(const id of targets.get(asset.id))assetIndex.get(id).push(asset);
      assetIndexState=state;
    }
    return assetIndex.get(opportunityId)||[];
  }
  function retainDraft(form,disclosure,store,key,binding,fields){
    const token=epoch;
    const remember=()=>{
      if(!active()||token!==epoch||!form.isConnected)return;
      store.set(key,{binding,open:disclosure.open,values:Object.fromEntries(fields.map(id=>[id,form.elements.namedItem(id).value]))});
    };
    form.addEventListener('input',remember);form.addEventListener('change',remember);disclosure.addEventListener('toggle',remember);
  }
  function focusPortfolio(request){
    if(request!==portfolioFocus||!active()||request.epoch!==epoch)return;
    const target=by(request.id),view=target?.closest('[data-member-view]');
    if(!target||view?.hidden)return;
    if(!target.hasAttribute('tabindex')&&!target.matches('input,textarea,select,button,a'))target.tabIndex=-1;
    target.focus({preventScroll:true});
    const offset=member.querySelector('.mf-bar')?.getBoundingClientRect().height||0;
    const anchor=target.closest('label')||target;
    window.scrollTo({top:Math.max(0,anchor.getBoundingClientRect().top+window.scrollY-offset-14),behavior:'instant'});
  }
  function revealPortfolio(id){
    const request=portfolioFocus={id,epoch};
    if(location.hash!=='#economic-workspace')location.hash='economic-workspace';
    else queueMicrotask(()=>focusPortfolio(request));
  }
  window.addEventListener('frontier:member-view',event=>{
    if(event.detail!=='economic-workspace'){portfolioFocus=undefined;return;}
    const request=portfolioFocus;if(request)queueMicrotask(()=>focusPortfolio(request));
  });
  function change(next,message) {state=next;epoch++;importSerial++;brief='';if(by('portfolio-brief'))by('portfolio-brief').value='';render();if(message)tell(message);window.dispatchEvent(new CustomEvent('frontier:portfolio-change'));}
  function changeFocus(id){
    change(setPortfolioFocus(state,id),id===null
      ? t('Daily focus cleared. Save or export the portfolio to keep this change.','Priorité du jour retirée. Enregistrez ou exportez le portefeuille pour conserver ce changement.')
      : t('Daily focus selected. Save or export the portfolio to keep it.','Priorité du jour choisie. Enregistrez ou exportez le portefeuille pour la conserver.'));
    return state.focusOpportunityId;
  }
  function showTab(value,focus=false) {
    tab=value;
    for(const panel of root.querySelectorAll('[data-portfolio-panel]'))panel.hidden=panel.dataset.portfolioPanel!==value;
    for(const b of root.querySelectorAll('[data-portfolio-tab]')){const on=b.dataset.portfolioTab===value;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;if(on&&focus)b.focus();}
  }
  function choose(id){instruments.invalidate();selected=id;brief='';by('portfolio-brief').value='';render();showTab('opportunities');by('portfolio-detail').focus({preventScroll:true});}
  function buildShell(){
    root.replaceChildren();initialized=true;
    const head=n('div',undefined,'portfolio-heading');head.append(n('p',t('THE PRODUCTIVE PORTFOLIO','LE PORTEFEUILLE PRODUCTIF'),'packet-meta'),n('h3',t('Own the means to capture what comes next.','Détenez les moyens de saisir ce qui vient.')),
      n('p',t('Build a portfolio whose attainable value can expand as intelligence advances. Connect promising outcomes to the means you can retain, operate and use again.','Construisez un portefeuille dont la valeur accessible peut croître avec l’intelligence. Reliez les résultats prometteurs aux moyens que vous pouvez conserver, exploiter et réutiliser.'),'portfolio-lead'));
    const stats=n('div',undefined,'portfolio-stats');stats.id='portfolio-stats';head.append(stats);root.append(head,n('p',t('The initial portfolio contains editable research examples. Develop, challenge or replace them with your own discoveries.','Le portefeuille initial contient des exemples de recherche modifiables. Développez-les, contestez-les ou remplacez-les par vos découvertes.'),'packet-meta'));
    const status=n('p',undefined,'portfolio-status');status.id='portfolio-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const tools=actions(button(t('Discover from my portfolio','Découvrir à partir de mon portefeuille'),'portfolio-discover',()=>discover({scope:'portfolio'}),'entry-button'),button(t('New opportunity','Nouvelle piste'),'portfolio-new',()=>openEditor()),button(t('Export portfolio','Exporter le portefeuille'),'portfolio-export',()=>saveText(exportPortfolio(state),'FRONTIER-OMEGA-portfolio.json')),
      button(t('Import','Importer'),'portfolio-import',()=>by('portfolio-file').click()),button(t('Save on this device','Enregistrer sur cet appareil'),'portfolio-save-device',()=>{try{localStorage.setItem(STORAGE,exportPortfolio(state));tell(t('Saved on this browser. Restore explicitly next time; later edits are not saved automatically.','Enregistré dans ce navigateur. Restaurez-le explicitement la prochaine fois; les changements suivants ne sont pas enregistrés automatiquement.'));}catch{tell(t('This browser could not save it. Export your portfolio instead.','Ce navigateur n’a pas pu enregistrer le portefeuille. Exportez-le.'));}}),
      button(t('Restore saved copy','Restaurer la copie enregistrée'),'portfolio-restore',async()=>{const token=epoch,attempt=++importSerial;try{const raw=localStorage.getItem(STORAGE);if(!raw){tell(t('No copy saved on this browser.','Aucune copie enregistrée dans ce navigateur.'));return;}const restored=await verifyExperimentReceiptBindings(parsePortfolio(raw));if(active()&&token===epoch&&attempt===importSerial)stageImport(restored);}catch{if(active()&&token===epoch&&attempt===importSerial)tell(t('The saved portfolio or its experiment bindings could not be verified. The current workspace is unchanged.','Le portefeuille ou ses liens d’expérience n’ont pas pu être vérifiés. L’espace actuel est conservé.'));}}),
      button(t('Clear workspace','Vider l’espace'),'portfolio-clear',()=>{by('portfolio-clear-review').hidden=false;}));
    const file=n('input');file.type='file';file.accept='.json,application/json';file.id='portfolio-file';file.hidden=true;
    file.addEventListener('change',async()=>{if(!active())return;const chosen=file.files[0],token=epoch,attempt=++importSerial;file.value='';if(!chosen)return;try{if(chosen.size>MAX_BYTES)throw Error('size');const parsed=await verifyExperimentReceiptBindings(parsePortfolio(await chosen.text()));if(!active()||token!==epoch||attempt!==importSerial)return;stageImport(parsed);}catch{if(active()&&token===epoch&&attempt===importSerial)tell(t('Use a complete FRONTIER Ω portfolio JSON file of at most 1 MiB with consistent experiment bindings. Your current portfolio is unchanged.','Utilisez un portefeuille FRONTIER Ω JSON complet d’au plus 1 Mio avec des liens d’expérience cohérents. Votre portefeuille actuel est inchangé.'));}});
    const privacy=n('details',undefined,'portfolio-storage');privacy.append(n('summary',t('Your portfolio stays with you','Votre portefeuille reste avec vous')),
      n('p',t('Work stays in this tab until you export or explicitly save it. A saved device copy is unencrypted and accessible to users of this browser. Locking clears the open workspace, not an explicitly saved copy. Restore requires your action. Only a brief you choose to share enters your existing assistant workflow.','Le travail reste dans cet onglet jusqu’à l’exportation ou l’enregistrement explicite. La copie sur l’appareil n’est pas chiffrée et reste accessible aux utilisateurs du navigateur. Le verrouillage efface l’espace ouvert, pas une copie enregistrée. La restauration exige votre action. Seule une consigne que vous choisissez de partager rejoint votre parcours d’assistant.')),
      button(t('Forget saved device copy','Effacer la copie sur l’appareil'),'portfolio-forget',()=>{localStorage.removeItem(STORAGE);tell(t('Saved device copy removed. The open portfolio is still here.','Copie enregistrée effacée. Le portefeuille ouvert est conservé.'));}));
    root.append(tools,file,status,privacy);
    const importReview=n('section',undefined,'portfolio-notice');importReview.id='portfolio-import-review';importReview.hidden=true;root.append(importReview);
    const clearReview=n('section',undefined,'portfolio-notice');clearReview.id='portfolio-clear-review';clearReview.hidden=true;
    clearReview.append(n('p',t('Clear the open portfolio? Export it first if you want to keep this work. Your saved device copy will remain.','Vider le portefeuille ouvert? Exportez-le d’abord pour conserver ce travail. Votre copie enregistrée sur l’appareil restera disponible.')),
      actions(button(t('Clear open portfolio','Vider le portefeuille ouvert'),'portfolio-clear-confirm',()=>{editing=editingAsset=pendingImport=undefined;missionReturns.clear();clearDrafts();selected=undefined;brief='';by('portfolio-import-review').hidden=true;by('portfolio-import-review').replaceChildren();change(createPortfolio(),t('Empty portfolio ready.','Portefeuille vide prêt.'));clearReview.hidden=true;}),button(t('Keep working','Continuer'),'portfolio-clear-cancel',()=>{clearReview.hidden=true;})));root.append(clearReview);
    const tabs=n('div',undefined,'portfolio-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',t('Portfolio views','Vues du portefeuille'));
    for(const [id,en,frText] of [['opportunities','Opportunities','Pistes'],['experiments','Experiments','Expériences'],['means','Productive means','Moyens productifs'],['frontier','Frontier changes','Avancées'],['compete','Compete to surpass','Chercher mieux']]){
      const b=button(t(en,frText),'portfolio-tab-'+id,()=>showTab(id));b.dataset.portfolioTab=id;b.setAttribute('role','tab');b.setAttribute('aria-controls','portfolio-panel-'+id);
      b.addEventListener('keydown',event=>{const buttons=[...tabs.children],index=buttons.indexOf(b);let next;if(event.key==='ArrowRight')next=(index+1)%buttons.length;if(event.key==='ArrowLeft')next=(index+buttons.length-1)%buttons.length;if(event.key==='Home')next=0;if(event.key==='End')next=buttons.length-1;if(next!==undefined){event.preventDefault();showTab(buttons[next].dataset.portfolioTab,true);}});tabs.append(b);
      const panel=n('section');panel.id='portfolio-panel-'+id;panel.dataset.portfolioPanel=id;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',b.id);root.append(panel);
    }
    root.insertBefore(tabs,by('portfolio-panel-opportunities'));
    const briefPanel=n('section',undefined,'portfolio-notice');briefPanel.id='portfolio-brief-panel';briefPanel.hidden=true;
    briefPanel.append(n('h4',t('Your next investigation','Votre prochaine investigation')),n('p',t('Review this brief, then choose your intelligence in My Frontier. It includes the selected opportunity, retained means and earlier judgments.','Relisez cette consigne, puis choisissez votre intelligence dans My Frontier. Elle comprend la piste choisie, les moyens conservés et les jugements précédents.')));
    const sourceSummary=n('section',undefined,'portfolio-discovery-sources');sourceSummary.id='portfolio-discovery-sources';sourceSummary.hidden=true;briefPanel.append(sourceSummary);
    const briefInput=field(briefPanel,'portfolio-brief',t('Investigation brief','Consigne d’investigation'),{area:true,max:24576});briefInput.readOnly=true;briefInput.rows=12;
    const runDiscovery=button(t('Run discovery locally','Lancer la découverte locale'),'portfolio-run-local-discovery',()=>{
      if(!active()||!brief)return;
      const detail={prompt:brief};
      const accepted=window.dispatchEvent(new CustomEvent('frontier:run-local-discovery',{cancelable:true,detail}));
      if(!accepted){
        const over=detail.reason==='SOURCE_SELECTION_TOO_LARGE',attachments=detail.reason==='SOURCE_FILES';
        tell(over
          ? t('This complete discovery brief exceeds the local mission limit. Select fewer sources; none were silently omitted. Your original brief remains available.','Cette consigne complète dépasse la limite de la mission locale. Choisissez moins de sources; aucune n’a été omise silencieusement. La consigne originale reste disponible.')
          : attachments
            ? t('Remove unrelated mission attachments before starting local discovery. No files were shared.','Retirez les pièces jointes non liées avant cette découverte locale. Aucun fichier n’a été partagé.')
            : t('Finish or pause current work before starting another discovery. Your brief is preserved.','Terminez ou mettez en pause le travail en cours avant une nouvelle découverte. Votre consigne est conservée.'));
      }
    },'entry-button');
    runDiscovery.hidden=true;
    briefPanel.append(runDiscovery);
    briefPanel.append(actions(button(t('Use My Frontier','Utiliser My Frontier'),'portfolio-use-frontier',()=>{window.dispatchEvent(new CustomEvent('frontier:portfolio-investigate',{detail:{prompt:brief}}));},'entry-button'),
      button(t('Copy brief','Copier la consigne'),'portfolio-copy-brief',async()=>{const token=epoch;try{await navigator.clipboard.writeText(brief);if(active()&&token===epoch)tell(t('Investigation brief copied.','Consigne copiée.'));}catch{if(active()&&token===epoch){briefInput.focus();briefInput.select();tell(t('Brief selected. Use your browser’s Copy command.','Consigne sélectionnée. Utilisez la commande Copier du navigateur.'));}}}),
      button(t('Download brief','Télécharger la consigne'),'portfolio-download-brief',()=>saveText(brief,'FRONTIER-OMEGA-investigation.txt','text/plain'))));root.append(briefPanel);
    const note=n('p',undefined,'portfolio-footnote');note.append(doc.createTextNode(t('Judgment guides exploration. It is not an automatic verdict about novelty, ownership or returns. Inspired by ','Le jugement guide l’exploration. Il ne certifie automatiquement ni nouveauté, ni propriété, ni rendement. Inspiré par ')),link('OMNI','https://arxiv.org/abs/2306.01711'),doc.createTextNode(t('; this workspace does not reproduce OMNI training.','; cet espace ne reproduit pas l’entraînement d’OMNI.')));root.append(note);
  }
  function stageImport(parsed){
    importSerial++;pendingImport=parsed;const el=by('portfolio-import-review');el.replaceChildren();el.hidden=false;
    const sum=portfolioSummary(parsed);el.append(n('h4',t('Review portfolio import','Examiner le portefeuille à importer')),n('p',`${sum.opportunities} ${t('opportunities','pistes')} · ${sum.assets} ${t('productive means','moyens productifs')} · ${sum.judgments} ${t('judgments','jugements')}`),
      n('p',t('Import replaces the open portfolio. Labels and judgments remain the author’s records; importing does not verify them.','L’importation remplace le portefeuille ouvert. Étiquettes et jugements restent les déclarations de leur auteur; l’importation ne les vérifie pas.')),
      actions(button(t('Use this portfolio','Utiliser ce portefeuille'),'portfolio-import-confirm',()=>{if(!pendingImport)return;const next=pendingImport;pendingImport=undefined;missionReturns.clear();clearDrafts();editing=editingAsset=undefined;selected=next.opportunities[0]?.id;brief='';change(next,t('Portfolio restored for your review.','Portefeuille restauré pour examen.'));el.hidden=true;}),button(t('Cancel','Annuler'),'portfolio-import-cancel',()=>{importSerial++;pendingImport=undefined;el.hidden=true;})));el.scrollIntoView({block:'nearest'});
  }
  function showBrief(text){brief=text;by('portfolio-run-local-discovery').hidden=true;const el=by('portfolio-brief-panel');by('portfolio-brief').value=text;const sources=by('portfolio-discovery-sources');sources.replaceChildren();sources.hidden=true;el.hidden=false;el.scrollIntoView({block:'start'});by('portfolio-brief').focus({preventScroll:true});}
  function investigate(id){showBrief(buildInvestigationPrompt(state,id,{lang}));}
  function discover({opportunityId,scope='focus',sourceContext=[],sourceCoverage}={}){
    if(!active())return;
    const context=opportunityId?setPortfolioFocus(state,opportunityId):state;
    showBrief(buildDiscoveryPrompt(context,{lang,scope,sourceContext,...(sourceCoverage===undefined?{}:{sourceCoverage})}));
    by('portfolio-run-local-discovery').hidden=false;
    const sources=by('portfolio-discovery-sources');
    if(sourceContext.length||sourceCoverage){sources.hidden=false;sources.append(n('h5',sourceContext.length?t('The evidence you selected','Les preuves que vous avez choisies'):t('Discover from your current context','Découvrir à partir du contexte actuel')));
      sources.append(n('p',scope==='portfolio'?t('Your open portfolio is included because you chose it explicitly.','Votre portefeuille ouvert est inclus à votre demande explicite.'):context.focusOpportunityId?t('Includes your chosen focus and its linked experience. Other private opportunities are omitted.','Inclut votre priorité choisie et son expérience liée. Les autres pistes privées sont omises.'):t('No daily focus selected. No private portfolio records are included.','Aucune priorité du jour sélectionnée. Aucun élément privé du portefeuille n’est inclus.')));
      for(const source of sourceContext){const row=n('div',undefined,'portfolio-discovery-reference');row.append(link(source.title||source.url,source.url));if(source.version)row.append(n('span',t('Version · ','Version · ')+source.version));if(source.provenance?.record?.source_status==='unavailable')row.append(n('span',t('Latest source check unavailable · prior metadata retained','Dernière vérification indisponible · métadonnées antérieures conservées')));sources.append(row);}
      sources.append(n('p',sourceContext.length?t('The full brief preserves selected versions, dates and source-status boundaries. Your chosen intelligence must inspect the primary evidence before claiming what became possible.','La consigne complète conserve les versions, dates et limites de statut sélectionnées. Votre intelligence doit examiner les preuves primaires avant d’affirmer ce qui devient possible.'):t('No source changes were selected. This brief does not claim a fresh frontier event.','Aucun changement source n’a été sélectionné. Cette consigne ne présume aucune nouvelle avancée.')));
    }
    revealPortfolio('portfolio-brief');
  }
  function datum(title,value){const div=n('div');div.append(n('dt',title),n('dd',value||t('To investigate','À approfondir')));return div;}

  function renderOpportunities(){
    const panel=by('portfolio-panel-opportunities');panel.replaceChildren();
    const grid=n('div',undefined,'portfolio-layout'),list=n('div',undefined,'portfolio-list');list.id='portfolio-opportunities';
    for(const o of state.opportunities){const card=button('','',()=>choose(o.id),'portfolio-opportunity');card.dataset.opportunityId=o.id;card.setAttribute('aria-pressed',String(o.id===selected));
      card.append(n('span',label(o.status),'portfolio-badge'),n('strong',o.title),n('span',o.outcome),n('small',`${label(o.evidenceKind)} · ${assetsFor(o.id).length} ${t('linked means','moyens liés')}`));if(state.focusOpportunityId===o.id)card.append(n('span',t('Daily focus','Priorité du jour'),'portfolio-badge'));list.append(card);}
    if(!state.opportunities.length)list.append(n('p',t('Start with an important outcome that could become attainable.','Partez d’un résultat important qui pourrait devenir accessible.')));
    const detail=n('article',undefined,'portfolio-detail');detail.id='portfolio-detail';detail.tabIndex=-1;const o=state.opportunities.find(item=>item.id===selected);
    if(o){
      detail.append(n('p',t('RECOGNIZE → INVESTIGATE → SURPASS','RECONNAÎTRE → APPROFONDIR → DÉPASSER'),'packet-meta'),n('h4',o.title),n('p',o.outcome,'portfolio-outcome'));
      const focused=state.focusOpportunityId===o.id;
      detail.append(actions(button(focused?t('Clear daily focus','Retirer la priorité du jour'):t('Make my daily focus','En faire ma priorité du jour'),focused?'portfolio-clear-focus':'portfolio-set-focus',()=>{
        changeFocus(focused?null:o.id);by(focused?'portfolio-set-focus':'portfolio-clear-focus')?.focus({preventScroll:true});
      })));
      detail.append(actions(button(t('Investigate with My Frontier','Approfondir avec My Frontier'),'portfolio-investigate',()=>investigate(o.id),'entry-button'),button(t('Edit opportunity','Modifier la piste'),'portfolio-edit',()=>openEditor(o)),
        button(t('Construct a successor','Construire une suite'),'portfolio-successor',()=>openEditor({title:t('Successor: ','Suite : ')+o.title,outcome:o.nextPossibility,productiveMeans:o.productiveMeans,assetIds:assetsFor(o.id).map(a=>a.id),parentIds:[o.id],capabilities:o.capabilities})),
        button(t('Challenge this candidate','Contester ce candidat'),'portfolio-challenge-selected',()=>{showTab('compete');if(by('portfolio-incumbent')){by('portfolio-incumbent').value=o.id;renderComparison();}})));
      const dl=n('dl',undefined,'portfolio-facts');for(const [title,key] of [[t('What blocks the valuable outcome?','Qu’est-ce qui bloque le résultat utile?'),'constraint'],[t('What do we retain?','Que conservons-nous?'),'productiveMeans'],[t('How could we capture value?','Comment pourrions-nous capter la valeur?'),'capturePath'],[t('What changes with intelligence?','Qu’est-ce qui change avec l’intelligence?'),'frontierDependency'],[t('Strongest complete alternative','Meilleure solution complète'),'strongestAlternative'],[t('Next decisive experiment','Prochain essai décisif'),'decisiveExperiment'],[t('What could this enable next?','Que pourrait rendre possible cette étape?'),'nextPossibility']])dl.append(datum(title,o[key]));detail.append(dl);
      if(o.discovery){const discovery=n('details',undefined,'portfolio-evidence');discovery.append(n('summary',t('Why this possibility deserves attention','Pourquoi cette possibilité mérite l’attention')));const detailFields=[['beneficiary',t('Who benefits','Qui en bénéficie')],['arrangement',t('What comes together','Ce qui se combine')],['missingMeans',t('What must be invented','Ce qu’il faut inventer')],['acceptance',t('Acceptance before results','Acceptation avant les résultats')],['exceptionalBecause',t('What could make it exceptional','Ce qui pourrait la rendre exceptionnelle')],['limits',t('Limits and unknowns','Limites et inconnues')]];for(const [key,title]of detailFields)if(o.discovery[key]){discovery.append(n('strong',title),n('p',o.discovery[key]));}for(const assumption of o.discovery.assumptions||[])discovery.append(n('p',t('Assumption · ','Hypothèse · ')+assumption));for(const participant of o.discovery.participants||[])discovery.append(n('p',[participant.role,participant.contribution,participant.outsideOption,participant.reasonToJoin].filter(Boolean).join(' · ')));for(const source of o.discovery.sourceReferences||[]){const row=n('p');row.append(link(source.title||source.url,source.url));if(source.version||source.publishedAt)row.append(doc.createTextNode(' · '+[source.version,source.publishedAt].filter(Boolean).join(' · ')));discovery.append(row);}detail.append(discovery);}
      if(o.origin){
        const origin=n('details',undefined,'portfolio-evidence');
        origin.append(n('summary',t('Returned research identity','Identité de la recherche retournée')),
          n('p',t('Exact returned text fingerprint · ','Empreinte du texte retourné exact · ')+o.origin.returnSha256,'fi-digest'));
        if(o.origin.nativeRunId)origin.append(n('p',t('Companion run · ','Exécution du compagnon · ')+o.origin.nativeRunId,'fi-digest'));
        if(o.origin.reportSha256)origin.append(n('p',t('Original report fingerprint · ','Empreinte du rapport d’origine · ')+o.origin.reportSha256,'fi-digest'));
        origin.append(n('p',t('Source identity preserves continuity. The proposal remains open to evaluation.','L’identité source préserve la continuité. La proposition reste à évaluer.')));
        detail.append(origin);
      }
      if(o.parentIds.length){const lineage=n('p',t('Inherits from: ','Hérite de : '));for(const id of o.parentIds)lineage.append(button(state.opportunities.find(x=>x.id===id).title,'',()=>choose(id)));detail.append(lineage);}
      const assets=assetsFor(o.id);if(assets.length){const links=n('div',undefined,'portfolio-linked');links.append(n('h5',t('Reusable means','Moyens réutilisables')));for(const a of assets)links.append(button(a.title+' · '+label(a.maturity),'',()=>{showTab('means');openAssetEditor(a);}));detail.append(links);}
      const evidence=n('details',undefined,'portfolio-evidence');evidence.append(n('summary',t('Evidence and sources · ','Preuves et sources · ')+label(o.evidenceKind)),n('p',o.evidenceNote||t('No evidence note yet.','Aucune note de preuve.')));for(const [i,url] of o.sources.entries())evidence.append(link(`${t('Source','Source')} ${i+1} ↗`,url));detail.append(evidence);
      const judge=n('details',undefined,'portfolio-judgment');judge.id='portfolio-judgment';judge.append(n('summary',t('Record your judgment','Consigner votre jugement')));
      const form=n('form');select(form,'portfolio-decision',t('What deserves the next step?','Qu’est-ce qui mérite la prochaine étape?'),DECISIONS,o.status);
      field(form,'portfolio-reason',t('Why? What makes this consequential or ordinary?','Pourquoi? Qu’est-ce qui rend cette piste importante ou ordinaire?'),{area:true,required:true,max:4000});
      field(form,'portfolio-exceptional',t('What would make it exceptional?','Qu’est-ce qui la rendrait exceptionnelle?'),{area:true});
      field(form,'portfolio-weakness',t('What could defeat our judgment?','Qu’est-ce qui pourrait invalider notre jugement?'),{area:true});
      const queue=reopenQueue(state).find(row=>row.opportunityId===o.id);if(queue)checks(form,'portfolio-reviewed-signals',t('Signals considered in this judgment','Signaux pris en compte dans ce jugement'),queue.signals.map(s=>[s.id,s.title+' · '+label(s.effect)]));
      submit(form,t('Keep judgment','Conserver le jugement'),'portfolio-judge',()=>change(recordJudgment(state,{opportunityId:o.id,decision:by('portfolio-decision').value,reason:by('portfolio-reason').value,exceptionalBecause:by('portfolio-exceptional').value,weakness:by('portfolio-weakness').value,signalIds:by('portfolio-reviewed-signals')?checked('portfolio-reviewed-signals'):[]}),t('Judgment retained for future investigations.','Jugement conservé pour les prochaines investigations.')));judge.append(form);detail.append(judge);
      const history=state.judgments.filter(j=>j.opportunityId===o.id);if(history.length){const log=n('details');log.append(n('summary',t('Earlier judgments','Jugements précédents')+` · ${history.length}`));for(const j of [...history].reverse()){const row=n('article',undefined,'portfolio-history');row.append(n('strong',label(j.decision)),n('p',j.reason));if(j.exceptionalBecause)row.append(n('p',j.exceptionalBecause));if(j.weakness)row.append(n('p',j.weakness));log.append(row);}detail.append(log);}
    }else detail.append(n('h4',t('The next opportunity is open.','La prochaine piste est ouverte.')),n('p',t('Retain the means that could make a valuable class of outcomes possible.','Conservez les moyens susceptibles de rendre possible une famille de résultats utiles.')));
    grid.append(list,detail);panel.append(grid);
    const editor=n('details',undefined,'portfolio-editor');editor.id='portfolio-editor';editor.append(n('summary',t('Opportunity editor','Éditeur de piste')));const form=n('form');form.id='portfolio-opportunity-form';editor.append(form);panel.append(editor);renderEditor();
  }
  function openEditor(o={}) {editing={...o};showTab('opportunities');renderEditor();by('portfolio-editor').open=true;by('portfolio-editor').scrollIntoView({block:'start'});by('portfolio-title').focus({preventScroll:true});}
  function renderEditor(){
    const form=by('portfolio-opportunity-form');if(!form)return;form.replaceChildren();const o=editing||{};
    field(form,'portfolio-title',t('Opportunity name','Nom de la piste'),{value:o.title,max:160,required:true});
    const specs=[['outcome',t('Important outcome','Résultat important')],['constraint',t('Binding constraint','Contrainte déterminante')],['productiveMeans',t('Productive means to retain','Moyens productifs à conserver')],['capturePath',t('Plausible path to capturing value','Voie plausible pour capter la valeur')],['frontierDependency',t('Which advances enable or threaten it?','Quelles avancées l’aident ou la menacent?')],['strongestAlternative',t('Strongest complete alternative','Meilleure solution complète')],['decisiveExperiment',t('Next decisive experiment','Prochain essai décisif')],['nextPossibility',t('Successor possibility','Possibilité suivante')]];
    const fields=n('div',undefined,'portfolio-form-grid');for(const [key,title]of specs)field(fields,'portfolio-'+key,title,{value:o[key],area:true,required:key==='outcome'});form.append(fields);
    checks(form,'portfolio-capabilities',t('Relevant frontier capabilities','Capacités de pointe pertinentes'),CAPABILITIES,o.capabilities);
    checks(form,'portfolio-asset-links',t('Retained means this opportunity can use','Moyens conservés utilisables pour cette piste'),state.assets.map(a=>[a.id,a.title]),o.assetIds);
    select(form,'portfolio-evidence-kind',t('Evidence label, as recorded','Étiquette de preuve consignée'),EVIDENCE_KINDS,o.evidenceKind||'hypothesis');
    field(form,'portfolio-evidence-note',t('Evidence, assumptions and limits','Preuves, hypothèses et limites'),{value:o.evidenceNote,area:true,max:4000});
    field(form,'portfolio-sources',t('Source URLs, one per line','URL des sources, une par ligne'),{value:(o.sources||[]).join('\n'),area:true,max:16000});
    submit(form,t('Keep opportunity','Conserver la piste'),'portfolio-opportunity-save',()=>{
      const record={...(o.discovery?{discovery:o.discovery}:{}),...(o.origin?{origin:o.origin}:{}),id:o.id,title:by('portfolio-title').value,capabilities:checked('portfolio-capabilities'),assetIds:checked('portfolio-asset-links'),parentIds:o.parentIds||[],evidenceKind:by('portfolio-evidence-kind').value,evidenceNote:by('portfolio-evidence-note').value,sources:by('portfolio-sources').value.split('\n').map(s=>s.trim()).filter(Boolean)};
      for(const [key]of specs)record[key]=by('portfolio-'+key).value;
      const next=upsertOpportunity(state,record);selected=o.id||next.opportunities.at(-1).id;editing=undefined;change(next,t('Opportunity retained. Build an investigation or challenge it.','Piste conservée. Préparez une investigation ou mettez-la à l’épreuve.'));
    });
  }
  function renderMeans(){
    const panel=by('portfolio-panel-means');panel.replaceChildren();panel.append(n('h4',t('Keep what the next invention can use.','Conservez ce que la prochaine invention pourra utiliser.')),
      n('p',t('Methods, software, knowledge, processes and legitimate access can survive one product generation. Their usefulness and rights still depend on the recorded conditions.','Méthodes, logiciels, connaissances, procédés et accès légitimes peuvent survivre à une génération de produits. Leur utilité et leurs droits dépendent des conditions consignées.')),
      actions(button(t('Retain productive means','Conserver un moyen productif'),'portfolio-new-asset',()=>openAssetEditor())));
    const cards=n('div',undefined,'portfolio-asset-grid');cards.id='portfolio-assets';for(const a of state.assets){const card=n('article',undefined,'portfolio-asset');card.dataset.assetId=a.id;
      const heading=n('h5',a.title);heading.id='portfolio-asset-heading-'+a.id;heading.tabIndex=-1;
      card.append(n('p',label(a.kind)+' · '+label(a.maturity),'packet-meta'),heading,n('p',a.description),n('p',t('Recorded access · ','Accès consigné · ')+label(a.access),'portfolio-badge'),n('p',t('Reuse limits · ','Limites de réutilisation · ')+a.reuseLimits));
      const uses=state.opportunities.filter(o=>o.assetIds.includes(a.id)||a.opportunityIds.includes(o.id));for(const o of uses)card.append(button('↗ '+o.title,'',()=>choose(o.id)));
      if(a.instrument)card.append(actions(button(t('Use this instrument →','Utiliser cet instrument →'),'portfolio-instrument-open-'+a.id,()=>instruments.open(a.id),'entry-button')));
      card.append(actions(button(t('Edit means','Modifier ce moyen'),'',()=>openAssetEditor(a))));if(a.sourceUrl)card.append(link(t('Source / artifact ↗','Source / artefact ↗'),a.sourceUrl));cards.append(card);}panel.append(cards);
    const editor=n('details',undefined,'portfolio-editor');editor.id='portfolio-asset-editor';editor.append(n('summary',t('Productive means editor','Éditeur de moyen productif')));const form=n('form');form.id='portfolio-asset-form';editor.append(form);panel.append(editor);renderAssetEditor();instruments.mount(panel);
  }
  function openAssetEditor(a={}){editingAsset={...a};showTab('means');renderAssetEditor();by('portfolio-asset-editor').open=true;by('portfolio-asset-editor').scrollIntoView({block:'start'});by('portfolio-asset-title').focus({preventScroll:true});}
  function renderAssetEditor(){
    const form=by('portfolio-asset-form');if(!form)return;form.replaceChildren();const a=editingAsset||{};
    field(form,'portfolio-asset-title',t('Name','Nom'),{value:a.title,max:160,required:true});select(form,'portfolio-asset-kind',t('Kind','Type'),ASSET_KINDS,a.kind||'method');
    field(form,'portfolio-asset-description',t('What does it enable?','Que rend-il possible?'),{value:a.description,area:true,required:true});
    field(form,'portfolio-asset-limits',t('Where can it be reused, and where does it fail?','Où peut-il être réutilisé, et où échoue-t-il?'),{value:a.reuseLimits,area:true,required:true});
    select(form,'portfolio-asset-maturity',t('Maturity, as recorded','Maturité consignée'),['proposed','available','tested'],a.maturity||'proposed');select(form,'portfolio-asset-access',t('Access, as recorded','Accès consigné'),ACCESS_KINDS,a.access||'proposed');
    field(form,'portfolio-asset-evidence',t('Evidence for the recorded status and access','Preuves du statut et de l’accès consignés'),{value:a.evidenceNote,area:true,max:4000});
    field(form,'portfolio-asset-source',t('Artifact or source URL','URL de l’artefact ou de la source'),{value:a.sourceUrl,max:2048,type:'url'});
    checks(form,'portfolio-asset-opportunities',t('Opportunities this can serve','Pistes que ce moyen peut servir'),state.opportunities.map(o=>[o.id,o.title]),a.opportunityIds||[]);
    submit(form,t('Retain means','Conserver ce moyen'),'portfolio-asset-save',()=>{const next=upsertAsset(state,{id:a.id,title:by('portfolio-asset-title').value,kind:by('portfolio-asset-kind').value,description:by('portfolio-asset-description').value,reuseLimits:by('portfolio-asset-limits').value,maturity:by('portfolio-asset-maturity').value,access:by('portfolio-asset-access').value,evidenceNote:by('portfolio-asset-evidence').value,sourceUrl:by('portfolio-asset-source').value,opportunityIds:checked('portfolio-asset-opportunities')});editingAsset=undefined;change(next,t('Productive means retained with reuse limits.','Moyen productif conservé avec ses limites de réutilisation.'));});
  }
  function atlasSources(){return [...doc.querySelectorAll('#possibility-shifts [data-atlas-record]')].map(card=>({id:card.id,title:card.querySelector('h3')?.textContent||card.id,summary:card.querySelector('.atlas-evidence')?.textContent||card.querySelector('p')?.textContent||'',sourceUrl:card.querySelector('.atlas-links a[href^="https:"]')?.href||'',observedAt:card.querySelector('time')?.dateTime?.slice(0,10)||''}));}
  function renderFrontier(){
    const panel=by('portfolio-panel-frontier');panel.replaceChildren();panel.append(n('h4',t('When the frontier moves, reopen the portfolio.','Quand la frontière avance, réexaminez le portefeuille.')),
      n('p',t('Bring a source from the published Atlas or add one you have reviewed. Selected capability links suggest which opportunities to revisit; they do not verify transfer or value.','Choisissez une source de l’Atlas publié ou ajoutez-en une que vous avez examinée. Les capacités choisies suggèrent les pistes à réexaminer; elles ne prouvent ni transfert ni valeur.')));
    const queue=n('div',undefined,'portfolio-queue');queue.id='portfolio-reopen-queue';const rows=reopenQueue(state);
    if(!rows.length)queue.append(n('p',t('No unreviewed linked signals. Add a frontier change to see what it could reopen.','Aucun signal lié non examiné. Ajoutez une avancée pour voir ce qu’elle pourrait rouvrir.')));
    for(const row of rows){const o=state.opportunities.find(x=>x.id===row.opportunityId);const card=n('article',undefined,'portfolio-queue-item');card.dataset.reopenId=o.id;card.append(n('h5',o.title));for(const s of row.signals)card.append(n('p',label(s.effect)+' · '+s.title));card.append(button(t('Reassess this opportunity','Réexaminer cette piste'),'',()=>{choose(o.id);by('portfolio-judgment').open=true;by('portfolio-judgment').scrollIntoView({block:'nearest'});}));queue.append(card);}panel.append(queue);
    const form=n('form',undefined,'portfolio-editor');form.id='portfolio-signal-form';form.append(n('h5',t('Record a frontier change','Consigner une avancée')));
    const sources=atlasSources();const source=select(form,'portfolio-atlas-source',t('Start from a published Atlas reference','Partir d’une référence publiée dans l’Atlas'),[['',t('Choose a source, or enter your own','Choisissez une source, ou saisissez la vôtre')],...sources.map(s=>[s.id,s.title])]);
    field(form,'portfolio-signal-title',t('What changed?','Qu’est-ce qui a changé?'),{required:true,max:200});field(form,'portfolio-signal-summary',t('What does the source actually support?','Qu’établit réellement la source?'),{area:true,required:true,max:4000});
    field(form,'portfolio-signal-source',t('Source URL','URL de la source'),{type:'url',max:2048});field(form,'portfolio-signal-date',t('Date you observed it','Date de votre observation'),{type:'date',value:new Date().toLocaleDateString('en-CA'),required:true,max:10});
    select(form,'portfolio-signal-effect',t('Possible effect on the portfolio','Effet possible sur le portefeuille'),SIGNAL_EFFECTS,'uncertain');checks(form,'portfolio-signal-capabilities',t('Capabilities affected (choose at least one)','Capacités concernées (au moins une)'),CAPABILITIES);
    field(form,'portfolio-signal-relevance',t('Why might it matter? What could it undermine?','Pourquoi serait-ce important? Que pourrait-il remettre en cause?'),{area:true});
    source.addEventListener('change',()=>{if(!active())return;const s=sources.find(x=>x.id===source.value);if(!s)return;by('portfolio-signal-title').value=s.title.slice(0,200);by('portfolio-signal-summary').value=s.summary;by('portfolio-signal-source').value=s.sourceUrl;});
    submit(form,t('Add change & reopen linked opportunities','Ajouter le changement et rouvrir les pistes liées'),'portfolio-signal-save',()=>change(addSignal(state,{title:by('portfolio-signal-title').value,summary:by('portfolio-signal-summary').value,sourceUrl:by('portfolio-signal-source').value,observedAt:by('portfolio-signal-date').value,capabilities:checked('portfolio-signal-capabilities'),effect:by('portfolio-signal-effect').value,relevanceNote:by('portfolio-signal-relevance').value,provenance:by('portfolio-signal-source').value?'source-reported':'member-recorded'}),t('Change recorded. Review the matched opportunities; their judgments have not changed automatically.','Changement consigné. Examinez les pistes correspondantes; leurs jugements n’ont pas changé automatiquement.')));panel.append(form);
    if(state.signals.length){const history=n('details');history.append(n('summary',t('Retained frontier references','Références de la frontière conservées')+` · ${state.signals.length}`));for(const s of [...state.signals].reverse()){const item=n('article',undefined,'portfolio-history');item.append(n('strong',s.title),n('p',s.observedAt+' · '+label(s.effect)),n('p',s.summary));if(s.sourceUrl)item.append(link(t('Read source ↗','Lire la source ↗'),s.sourceUrl));history.append(item);}panel.append(history);}
  }
  function renderComparison(){const box=by('portfolio-comparison');box.replaceChildren();for(const id of ['portfolio-incumbent','portfolio-challenger']){const o=state.opportunities.find(x=>x.id===by(id).value);if(!o)continue;const card=n('article',undefined,'portfolio-asset');card.append(n('h5',o.title),n('p',o.outcome),n('strong',t('Strongest alternative','Meilleure solution de rechange')),n('p',o.strongestAlternative||t('Still to establish','À établir')),n('strong',t('What remains useful','Ce qui reste utile')),n('p',o.productiveMeans));box.append(card);}}
  function renderCompete(){
    const panel=by('portfolio-panel-compete');panel.replaceChildren();panel.append(n('h4',t('Make the leading candidate earn its place.','Que le candidat principal mérite sa place.')),n('p',t('Compare consequences, complete alternatives and reusable means. A rival can win; a useful result can still be ordinary. Record a reasoned judgment, then seek a better construction.','Comparez les conséquences, les solutions complètes et les moyens réutilisables. Un rival peut gagner; un résultat utile peut rester ordinaire. Consignez un jugement motivé, puis cherchez une meilleure construction.')));
    if(state.opportunities.length<2){panel.append(n('p',t('Keep at least two distinct opportunities to compare them.','Conservez au moins deux pistes distinctes pour les comparer.')));return;}
    const form=n('form');const options=state.opportunities.map(o=>[o.id,o.title]);const grid=n('div',undefined,'portfolio-form-grid');select(grid,'portfolio-incumbent',t('Current candidate','Candidat actuel'),options,selected);select(grid,'portfolio-challenger',t('Challenger','Concurrent'),options,state.opportunities.find(x=>x.id!==selected)?.id);form.append(grid);
    const comparison=n('div',undefined,'portfolio-asset-grid');comparison.id='portfolio-comparison';form.append(comparison);panel.append(form);renderComparison();
    by('portfolio-incumbent').addEventListener('change',renderComparison);by('portfolio-challenger').addEventListener('change',renderComparison);
    form.append(actions(button(t('Prepare a challenge investigation','Préparer une investigation comparative'),'portfolio-challenge-brief',()=>{
      const a=by('portfolio-incumbent').value,b=by('portfolio-challenger').value;if(a===b){tell(t('Choose two different candidates.','Choisissez deux candidats différents.'));return;}
      showBrief(buildChallengePrompt(state,a,b,{lang}));})));
    field(form,'portfolio-challenge-comparison',t('Comparison: important outcomes, strongest complete routes, relevant evidence','Comparaison : résultats importants, meilleures voies complètes, preuves pertinentes'),{area:true,required:true,max:4000});select(form,'portfolio-challenge-verdict',t('Your current judgment','Votre jugement actuel'),['unresolved','incumbent','challenger','tie'],'unresolved');field(form,'portfolio-challenge-reason',t('Why? What should the next investigation settle?','Pourquoi? Que doit trancher la prochaine investigation?'),{area:true,required:true,max:4000});
    submit(form,t('Retain comparison','Conserver la comparaison'),'portfolio-challenge-save',()=>change(recordChallenge(state,{incumbentId:by('portfolio-incumbent').value,challengerId:by('portfolio-challenger').value,verdict:by('portfolio-challenge-verdict').value,reason:by('portfolio-challenge-reason').value,comparison:by('portfolio-challenge-comparison').value}),t('Comparison retained with both candidate versions.','Comparaison conservée avec les deux versions des candidats.')));
    const log=n('div');log.id='portfolio-challenge-history';for(const c of [...state.challenges].reverse()){const row=n('article',undefined,'portfolio-history');row.append(n('strong',`${c.incumbentSnapshot.title} ↔ ${c.challengerSnapshot.title}`),n('p',label(c.verdict)),n('p',c.comparison),n('p',c.reason));log.append(row);}panel.append(log);
  }
  function observationView(value){
    let recorded;try{recorded=JSON.parse(value);}catch{return n('p',value);}
    if(recorded?.receipt?.schema!=='frontier/retained-instrument-receipt-v1')return n('p',value);
    const receipt=recorded.receipt,box=n('div',undefined,'fi-observation');
    box.append(n('p',t('Recorded instrument comparison · ','Comparaison d’instrument consignée · ')+(receipt.comparison?.matched??'?')+'/'+(receipt.comparison?.total??'?')));
    if(receipt.output&&typeof receipt.output==='object')box.append(n('p',Object.entries(receipt.output).map(([key,value])=>key+' = '+JSON.stringify(value)).join(' · ')));
    if(receipt.execution?.status==='withheld')box.append(n('p',t('The separate input could not execute within the contract.','L’entrée distincte n’a pas pu être exécutée dans le contrat.')));
    if(recorded.scope)box.append(n('p',recorded.scope));
    const full=n('details');full.append(n('summary',t('Inspect the exact recorded receipt','Examiner le reçu exact consigné')),n('pre',value,'economic-original'));box.append(full);return box;
  }
  function renderExperiments(){
    const panel=by('portfolio-panel-experiments');panel.replaceChildren();
    const o=state.opportunities.find(item=>item.id===selected);
    const heading=n('div',undefined,'fe-section-heading');heading.append(n('p',t('TURN A POSSIBILITY INTO EVIDENCE','TRANSFORMER UNE POSSIBILITÉ EN PREUVES'),'packet-meta'),n('h4',t('Freeze the question. Keep what you learn.','Fixez la question. Conservez l’apprentissage.')),n('p',t('A test plan keeps its original opportunity, sources, comparison and acceptance criteria. Outcomes are observations you record; they do not automatically qualify an asset or a market.','Un plan conserve la piste, les sources, la comparaison et les critères d’acceptation d’origine. Les résultats sont vos observations consignées; ils ne qualifient automatiquement ni actif ni marché.')));panel.append(heading);
    if(!o){panel.append(n('p',t('Create an opportunity to prepare its first decisive test.','Créez une piste pour préparer son premier essai décisif.')));return;}
    const chooser=n('form');const chooseInput=select(chooser,'portfolio-experiment-opportunity',t('Opportunity','Piste'),state.opportunities.map(item=>[item.id,item.title]),o.id);chooseInput.addEventListener('change',wrap(()=>{selected=chooseInput.value;renderExperiments();}));panel.append(chooser);
    const history=n('div',undefined,'fe-experiment-history');history.id='portfolio-experiments';
    for(const exp of (state.experiments||[]).filter(item=>item.opportunityId===o.id)){
      const card=n('article',undefined,'fe-experiment');card.dataset.experimentId=exp.id;
      const title=n('h5',exp.opportunitySnapshot.title);title.id='portfolio-experiment-heading-'+exp.id;title.tabIndex=-1;
      card.append(n('span',t('FROZEN PLAN','PLAN FIXÉ')+' · '+exp.id+' · v'+exp.opportunityRevision,'portfolio-badge'),title);
      const charter=n('details');charter.append(n('summary',t('Inspect the original test plan','Examiner le plan d’origine')));
      for(const [title,key]of [[t('Question','Question'),'question'],[t('Protocol','Protocole'),'protocol'],[t('Acceptance','Acceptation'),'acceptance'],[t('Strongest complete alternative','Meilleure solution complète'),'strongestAlternative'],[t('Complete cost scope','Périmètre des coûts complets'),'costScope']]){const item=n('div',undefined,'fe-charter-field');item.append(n('strong',title),n('p',exp[key]));charter.append(item);}
      for(const source of exp.sourceSnapshot||[]){const reference=n('div',undefined,'fe-source-reference');reference.append(link(source.title||source.url,source.url));if(source.version)reference.append(n('span',t('Version · ','Version · ')+source.version));if(source.publishedAt)reference.append(n('span',t('Published · ','Publié · ')+source.publishedAt));if(source.sha256)reference.append(n('code',source.sha256));charter.append(reference);}card.append(charter);
      const runBrief=[t('Execute this frozen FRONTIER Ω experiment within the permissions of my existing mission.','Exécutez cette expérience FRONTIER Ω figée dans les permissions de ma mission existante.'),t('Keep the acceptance criteria and strongest complete alternative unchanged. Report failures and unknown costs. Do not infer verification or a commercial result from a source report. Return the observation, evidence/artifact locations, complete costs, reuse limits and next discriminating move.','Conservez les critères d’acceptation et la meilleure solution complète. Consignez les échecs et coûts inconnus. Ne déduisez pas une vérification ou un résultat commercial d’une source. Retournez les observations, preuves et artefacts, coûts complets, limites de réutilisation et prochaine action discriminante.'),JSON.stringify({experimentId:exp.id,opportunity:exp.opportunitySnapshot.title,question:exp.question,protocol:exp.protocol,acceptance:exp.acceptance,strongestAlternative:exp.strongestAlternative,costScope:exp.costScope,sources:exp.sourceSnapshot},null,2)].join('\n\n');
      const downloadPlan=()=>saveText(JSON.stringify(exp,null,2),'FRONTIER-OMEGA-'+exp.id+'.json');
      if(new TextEncoder().encode(runBrief).length>24576){card.append(n('p',t('This complete plan exceeds My Frontier’s 24 KiB brief limit. Download it and provide the complete file to your chosen assistant. Keep the original acceptance criteria unchanged, then record the actual outcome here.','Ce plan complet dépasse la limite de 24 Kio de la consigne My Frontier. Téléchargez-le et fournissez le fichier complet à l’assistant de votre choix. Conservez les critères d’acceptation d’origine, puis consignez le résultat réel ici.'),'fe-plan-transfer'),actions(button(t('Download complete plan to run →','Télécharger le plan complet à exécuter →'),'',downloadPlan,'entry-button')));}
      else card.append(actions(button(t('Use my intelligence →','Utiliser mon intelligence →'),'',()=>window.dispatchEvent(new CustomEvent('frontier:portfolio-investigate',{detail:{prompt:runBrief,experiment:Object.fromEntries(Object.entries(exp).filter(([key])=>key!=='results'))}})),'entry-button'),button(t('Download test plan','Télécharger le plan'),'',downloadPlan)));
      const resultLabels={supported:t('Supports the tested claim','Appuie l’affirmation testée'),challenged:t('Challenges the tested claim','Conteste l’affirmation testée'),inconclusive:t('Inconclusive','Non concluant')};
      for(const result of exp.results){const row=n('div',undefined,'fe-result');row.append(n('strong',resultLabels[result.outcome]),observationView(result.observation),n('p',t('Costs · ','Coûts · ')+result.costNote));for(const url of result.evidenceUrls)row.append(link(t('Evidence ↗','Preuve ↗'),url));if(result.retainedAssetSnapshot)row.append(n('p',t('Retained means · ','Moyen conservé · ')+result.retainedAssetSnapshot.title));if(result.reuseLimits)row.append(n('p',t('Reuse limits · ','Limites de réutilisation · ')+result.reuseLimits));if(result.missionReceipt){const receipt=n('details',undefined,'fe-return-receipt');receipt.append(n('summary',t('Original report and files','Rapport et fichiers d’origine')),n('p',result.missionReceipt.provider+' · '+result.missionReceipt.model),n('code',result.missionReceipt.reportSha256));for(const file of result.missionReceipt.retainedFiles)receipt.append(n('p',file.name+' · '+file.bytes+' bytes'),n('code',file.sha256));receipt.append(n('p',t('These identities link back to the mission. Keep its full export for the report and actual file contents.','Ces identités renvoient à la mission. Conservez son exportation complète pour le rapport et le contenu réel des fichiers.')));row.append(receipt);}card.append(row);}
      const retainedReturn=missionReturns.get(exp.id),returned=retainedReturn?.charterKey===charterKey(exp)?retainedReturn:null;
      const resultBinding=charterKey(exp)+'\n'+(returned?.missionReceipt.reportSha256||'');
      const savedDraft=outcomeDrafts.get(exp.id),draft=savedDraft?.binding===resultBinding?savedDraft:null;
      const resultDetails=n('details',undefined,'fe-result-form');resultDetails.id='portfolio-result-form-'+exp.id;resultDetails.append(n('summary',t('Record an outcome','Consigner un résultat')));const resultForm=n('form');const prefix='portfolio-result-'+exp.id;
      resultDetails.open=draft?.open||false;
      const value=(key,fallback='')=>draft?.values[prefix+'-'+key]??fallback;
      if(returned){const receipt=n('div',undefined,'fe-return-receipt');receipt.append(n('strong',t('Returned to this exact frozen plan','Retour lié à ce plan d’origine')),n('p',t('The report identity and retained file hashes stay with this observation. Review the result and select its meaning before saving.','L’identité du rapport et les empreintes des fichiers conservés restent liées à cette observation. Examinez le résultat et choisissez sa signification avant de conserver.')),n('code',returned.missionReceipt.reportSha256));resultForm.append(receipt);}
      select(resultForm,prefix+'-outcome',t('What did the test establish?','Qu’a établi l’essai?'),Object.entries(resultLabels),value('outcome','inconclusive'));
      field(resultForm,prefix+'-observation',t('Observation and comparison','Observation et comparaison'),{value:value('observation',returned?.observation||''),area:true,required:true,max:4000});
      field(resultForm,prefix+'-evidence',t('Evidence / artifact URLs, one per line','URL des preuves / artefacts, une par ligne'),{value:value('evidence',returned?.evidenceUrls?.join('\n')||''),area:true,max:12000});
      field(resultForm,prefix+'-cost',t('Complete costs, effort and unknowns','Coûts complets, effort et inconnues'),{value:value('cost'),area:true,required:true,max:2400});
      select(resultForm,prefix+'-asset',t('Link retained means, if available','Relier un moyen conservé, si disponible'),[['',t('No asset linked','Aucun actif lié')],...assetsFor(o.id).map(a=>[a.id,a.title])],value('asset'));
      field(resultForm,prefix+'-reuse',t('Where the result can be reused; what invalidates it','Où réutiliser le résultat; ce qui l’invalide'),{value:value('reuse'),area:true,max:2400});
      retainDraft(resultForm,resultDetails,outcomeDrafts,exp.id,resultBinding,['outcome','observation','evidence','cost','asset','reuse'].map(key=>prefix+'-'+key));
      submit(resultForm,t('Keep this observation','Conserver cette observation'),prefix+'-save',()=>{const next=recordExperimentResult(state,exp.id,{outcome:by(prefix+'-outcome').value,observation:by(prefix+'-observation').value,evidenceUrls:by(prefix+'-evidence').value.split('\n').map(v=>v.trim()).filter(Boolean),costNote:by(prefix+'-cost').value,retainedAssetId:by(prefix+'-asset').value||undefined,reuseLimits:by(prefix+'-reuse').value,recordedAt:new Date().toISOString(),...(returned?{missionReceipt:returned.missionReceipt}:{})});missionReturns.delete(exp.id);outcomeDrafts.delete(exp.id);change(next,t('Observation appended. The original test plan and earlier outcomes are preserved. Save or export the portfolio to keep this record.','Observation ajoutée. Le plan d’origine et les résultats antérieurs sont conservés. Enregistrez ou exportez le portefeuille pour garder cette fiche.'));});
      resultDetails.append(resultForm);card.append(resultDetails);history.append(card);
    }
    panel.append(history);
    const draft=experimentDrafts.get(o.id),value=(key,fallback='')=>draft?.values['portfolio-experiment-'+key]??fallback;
    const create=n('details',undefined,'portfolio-editor');create.id='portfolio-experiment-editor';create.open=draft?.open??!history.childElementCount;create.append(n('summary',t('Prepare a decisive experiment','Préparer une expérience décisive')));const form=n('form');
    field(form,'portfolio-experiment-question',t('The question this test must resolve','La question que l’essai doit trancher'),{value:value('question',o.outcome),area:true,required:true,max:2400});
    field(form,'portfolio-experiment-protocol',t('Inputs, procedure and observations','Entrées, procédure et observations'),{value:value('protocol',o.decisiveExperiment),area:true,required:true,max:12000});
    field(form,'portfolio-experiment-acceptance',t('Acceptance and falsification criteria','Critères d’acceptation et de réfutation'),{value:value('acceptance',draftExperimentAcceptance(o,lang)),area:true,required:true,max:6000});
    field(form,'portfolio-experiment-alternative',t('Strongest complete alternative under the same permissions','Meilleure solution complète avec les mêmes permissions'),{value:value('alternative',o.strongestAlternative),area:true,required:true,max:4000});
    field(form,'portfolio-experiment-costs',t('Costs and effort the comparison must include','Coûts et effort à inclure dans la comparaison'),{value:value('costs',t('Construction, failed attempts, data and rights, execution, checking, human intervention, adaptation and maintenance. Record unknown costs explicitly.','Construction, essais échoués, données et droits, exécution, vérification, intervention humaine, adaptation et entretien. Consigner explicitement les coûts inconnus.')),area:true,required:true,max:2400});
    retainDraft(form,create,experimentDrafts,o.id,o.id,['question','protocol','acceptance','alternative','costs'].map(key=>'portfolio-experiment-'+key));
    form.append(n('p',t('Review the proposed acceptance before freezing. The opportunity’s current sources, supplied versions and hashes are retained with its revision; these references are not independent source verification. Freezing does not start execution.','Relisez l’acceptation proposée avant de fixer le plan. Les sources actuelles, versions et empreintes fournies sont conservées avec la révision; ces références ne sont pas une vérification indépendante des sources. Fixer le plan ne lance pas l’exécution.'),'packet-meta'));
    submit(form,t('Freeze test plan','Fixer le plan d’essai'),'portfolio-experiment-create',()=>{const next=createExperiment(state,o.id,{question:by('portfolio-experiment-question').value,protocol:by('portfolio-experiment-protocol').value,acceptance:by('portfolio-experiment-acceptance').value,strongestAlternative:by('portfolio-experiment-alternative').value,costScope:by('portfolio-experiment-costs').value,createdAt:new Date().toISOString()});experimentDrafts.delete(o.id);change(next,t('Test plan frozen. Use your intelligence to execute it, then retain the actual result.','Plan d’essai fixé. Utilisez votre intelligence pour l’exécuter, puis conservez le résultat réel.'));showTab('experiments');});create.append(form);panel.append(create);
  }
  function render(){
    if(!initialized)buildShell();if(!state.opportunities.some(o=>o.id===selected))selected=state.opportunities[0]?.id;
    const sum=portfolioSummary(state),stats=by('portfolio-stats');stats.replaceChildren();for(const [value,en,f] of [[sum.opportunities,'opportunities','pistes'],[sum.availableAssets,'available means','moyens disponibles'],[sum.reopen,'opportunities to revisit','pistes à réexaminer']]){const row=n('div');row.append(n('strong',String(value)),n('span',t(en,f)));stats.append(row);}
    renderOpportunities();renderExperiments();renderMeans();renderFrontier();renderCompete();showTab(tab);
    if(!brief)by('portfolio-brief-panel').hidden=true;
  }
  window.addEventListener('frontier:terminal-capture',event=>{
    if(!active())return;
    try {
      const incoming=createPortfolio({opportunities:[event.detail?.opportunity]}).opportunities[0];
      const prior=state.opportunities.find(o=>o.id===incoming.id);
      if(!prior)change(upsertOpportunity(state,incoming));
      selected=incoming.id;editing=undefined;showTab('opportunities');render();
      tell(prior
        ? t('Opened your existing opportunity. Its evidence, version and judgments are preserved.','Piste existante ouverte. Ses preuves, sa version et vos jugements sont conservés.')
        : t('Opportunity kept in this session with its sources and proposed capture route. Save or export the portfolio to retain it.','Piste conservée dans cette session avec ses sources et sa voie de création de valeur proposée. Enregistrez ou exportez le portefeuille pour la conserver.'));
    } catch { tell(t('The opportunity could not be retained. Review its source record.','La piste n’a pas pu être conservée. Examinez sa fiche source.')); }
  });
  window.addEventListener('frontier:portfolio-retain',event=>{
    if(!active())return;
    try{
      const detail=event.detail,proposal=detail?.proposal||detail;
      const draft=normalizeDiscoveryProposal(proposal,{origin:detail?.origin});
      const prior=draft.id&&state.opportunities.find(o=>o.id===draft.id);
      if(prior){selected=prior.id;render();showTab('opportunities');revealPortfolio('portfolio-detail');tell(t('Opened your retained proposal; its edits and observations are preserved.','Proposition conservée ouverte; ses modifications et observations sont préservées.'));return;}
      openEditor({...draft,evidenceNote:draft.evidenceNote||t('Returned assistant hypothesis. Review the linked sources, assumptions and alternative.','Hypothèse retournée par un assistant. Examinez les sources liées, les hypothèses et la solution de rechange.')});
      revealPortfolio('portfolio-title');tell(t('Complete proposal staged with its sources and test. Review it, then retain it when ready.','Proposition complète préparée avec ses sources et son essai. Examinez-la puis conservez-la.'));
    }catch(error){tell(t('The returned proposal could not be retained: ','La proposition retournée n’a pas pu être conservée : ')+error.message);}
  });
  window.addEventListener('frontier:proposal-experiment',event=>{
    if(!active())return;
    try{
      const proposal=event.detail,origin=proposal?.origin;
      const draft=normalizeDiscoveryProposal(proposal,{origin});
      const previous=draft.id&&state.opportunities.find(item=>item.id===draft.id);
      const next=upsertDiscoveryProposal(state,proposal,{origin});
      selected=previous?.id||draft.id||next.opportunities.at(-1)?.id;editing=undefined;
      change(next);showTab('experiments');
      const editor=by('portfolio-experiment-editor');if(editor)editor.open=true;
      revealPortfolio('portfolio-experiment-question');
      tell(previous
        ? t('Opened the test for your retained proposal. Your edits, draft and earlier evidence are preserved. Review before freezing.','Essai de votre proposition conservée ouvert. Vos modifications, brouillon et preuves précédentes sont préservés. Examinez-le avant de le fixer.')
        : t('Hypothesis kept in this session. Review its proposed test and acceptance, then freeze the plan when ready. No execution has started.','Hypothèse conservée dans cette session. Examinez l’essai et l’acceptation proposés, puis fixez le plan lorsque vous êtes prêt. Aucune exécution n’a commencé.'));
    }catch(error){tell(t('The experiment could not be prepared: ','Impossible de préparer l’expérience : ')+error.message);}
  });
  window.addEventListener('frontier:instrument-retain',event=>{if(active())void instruments.stage(event.detail?.envelope);});
  window.addEventListener('frontier:experiment-outcome',async event=>{
    if(!active())return;const token=epoch;
    try{
      const input=structuredClone(event.detail),origin=input?.experiment,exp=state.experiments.find(item=>item.id===origin?.id);
      if(!exp||exp.opportunityId!==origin.opportunityId||exp.opportunityRevision!==origin.opportunityRevision)throw Error(t('The original experiment is not in this portfolio. Restore its saved portfolio first.','L’expérience d’origine n’est pas dans ce portefeuille. Restaurez d’abord le portefeuille correspondant.'));
      const digest=await experimentCharterDigest(exp);if(!active()||token!==epoch)return;
      if(digest!==origin.charterSha256)throw Error(t('The experiment identity matches, but its original plan differs. The result was not attached.','L’identifiant correspond, mais le plan d’origine diffère. Le résultat n’a pas été associé.'));
      const receipt=normalizeExperimentMissionReceipt(input.missionReceipt);
      if(receipt.experiment.charterSha256!==digest||receipt.experiment.id!==exp.id||receipt.experiment.opportunityId!==exp.opportunityId||receipt.experiment.opportunityRevision!==exp.opportunityRevision)throw Error('Experiment receipt mismatch');
      if(typeof input.observation!=='string'||input.observation.length>4000||!Array.isArray(input.evidenceUrls)||input.evidenceUrls.length>30||input.evidenceUrls.some(value=>{if(typeof value!=='string'||value.length>2048)return true;try{const url=new URL(value);return !['http:','https:'].includes(url.protocol)||!!url.username||!!url.password;}catch{return true;}}))throw Error('Invalid returned observation');
      missionReturns.set(exp.id,{charterKey:charterKey(exp),observation:input.observation,evidenceUrls:input.evidenceUrls,missionReceipt:receipt});selected=exp.opportunityId;render();showTab('experiments');by('portfolio-result-form-'+exp.id).open=true;revealPortfolio('portfolio-result-'+exp.id+'-observation');
      tell(t('Returned report matched the frozen plan. Review the observation, record costs and choose the outcome before keeping it.','Le rapport correspond au plan d’origine. Examinez l’observation, consignez les coûts et choisissez le résultat avant de conserver.'));
    }catch(error){if(active()&&token===epoch){location.hash='economic-workspace';tell(error.message);}}
  });
  window.addEventListener('frontier:member-lock',()=>{epoch++;importSerial++;missionReturns.clear();clearDrafts();state=createPortfolio();selected=editing=editingAsset=pendingImport=undefined;brief='';root.replaceChildren();initialized=false;});
  window.addEventListener('frontier:member-enter',()=>{if(!initialized){state=seedPortfolio(lang);selected=state.opportunities[0]?.id;tab='opportunities';render();}});
  render();
  // A single guarded controller keeps the terminal and portfolio on the same
  // records. Every read is a copy; private state is unavailable after lock.
  return {
    read(){return active()?parsePortfolio(exportPortfolio(state)):null;},
    focus(id){if(!active())throw Error('Member workspace is locked');return changeFocus(id);},
    apply(fn){if(!active())throw Error('Member workspace is locked');change(fn(parsePortfolio(exportPortfolio(state))));return parsePortfolio(exportPortfolio(state));},
    capture(record){if(!active())throw Error('Member workspace is locked');const prior=state.opportunities.find(o=>o.id===record.id);if(!prior)change(upsertOpportunity(state,record));return (prior||state.opportunities.find(o=>o.id===record.id)||state.opportunities.at(-1)).id;},
    open(id,view='opportunities'){if(!active())return;if(id)selected=id;render();showTab(view);revealPortfolio(view==='opportunities'?'portfolio-detail':'portfolio-panel-'+view);},
    openAsset(id){if(!active())return;if(!state.assets.some(asset=>asset.id===id))throw Error('Retained means not found');showTab('means');revealPortfolio('portfolio-asset-heading-'+id);},
    openExperiment(id){if(!active())return;const experiment=state.experiments.find(item=>item.id===id);if(!experiment)throw Error('Frozen experiment not found');selected=experiment.opportunityId;render();showTab('experiments');revealPortfolio('portfolio-experiment-heading-'+id);},
    discover(options){if(!active())return;discover(options);},
    investigate(id){if(!active())return;selected=id;render();investigate(id);revealPortfolio('portfolio-brief');},
    experiment(id){if(!active())return;selected=id;render();showTab('experiments');const editor=by('portfolio-experiment-editor');if(editor)editor.open=true;revealPortfolio('portfolio-experiment-question');},
  };
}
