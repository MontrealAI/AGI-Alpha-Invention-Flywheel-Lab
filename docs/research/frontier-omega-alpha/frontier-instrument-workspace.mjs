/* SPDX-License-Identifier: Apache-2.0 */
// A portable instrument becomes useful again only after a new, explicit comparison.
// All durable records belong to Portfolio Ω; this module owns transient UI only.
import {verifyRetainedInstrument, runRetainedInstrument} from './frontier-retained-instruments.mjs';
import {upsertAsset, upsertOpportunity, createExperiment, recordExperimentResult} from './opportunity-portfolio-core.mjs';

export function setupInstrumentWorkspace({member,read,write,epoch,reveal,discover,tell}) {
  const doc=member.ownerDocument,fr=doc.documentElement.lang==='fr',t=(en,frText)=>fr?frText:en;
  const n=(tag,text,cls)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
  const host=n('section',undefined,'fi-workspace');host.id='portfolio-instrument-workspace';host.hidden=true;
  let generation=0,lastEpoch=epoch(),sourceId=null,sourceSha=null,pending=null,eligible=null,internal=false,discoveryId=null,completed=false;
  const active=()=>!member.hidden;
  const by=id=>host.querySelector('#'+id);
  const current=(token,version,sha=sourceSha)=>active()&&token===generation&&version===epoch()&&(!sourceId||read().assets.some(a=>a.id===sourceId&&a.instrument?.sha256===sha));
  const notice=message=>{const el=by('instrument-status');if(el)el.textContent=message;};
  const actions=(...items)=>{const el=n('div',undefined,'mv-actions');el.append(...items);return el;};
  function button(title,id,fn,primary=false){const el=n('button',title,primary?'entry-button':'quiet');el.type='button';el.id=id;el.addEventListener('click',()=>{if(active())fn();});return el;}
  function field(parent,id,label,{value='',max=640,area=false,required=true}={}){
    const box=n('label',undefined,'portfolio-field');box.htmlFor=id;box.append(n('span',label));
    const input=n(area?'textarea':'input');input.id=id;input.name=id;input.value=value;input.maxLength=max;input.required=required;input.autocomplete='off';if(area)input.rows=3;
    box.append(input);parent.append(box);return input;
  }
  function select(parent,id,label,options,value=''){
    const box=n('label',undefined,'portfolio-field');box.htmlFor=id;box.append(n('span',label));const input=n('select');input.id=id;input.name=id;input.required=true;
    for(const [key,title]of options){const option=n('option',title);option.value=key;input.append(option);}input.value=value;box.append(input);parent.append(box);return input;
  }
  function watchDraft(form,onChange){
    const signature=()=>JSON.stringify([...form.querySelectorAll('input,textarea,select')].map(el=>[el.id,el.value]));
    let last=signature();const observe=()=>{const next=signature();if(next===last)return;last=next;onChange();};
    form.addEventListener('input',observe);form.addEventListener('change',observe);
    return ()=>{last=signature();};
  }
  function status(){const el=n('p',undefined,'fi-status');el.id='instrument-status';el.setAttribute('role','status');el.setAttribute('aria-live','polite');return el;}
  function save(value,name){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const link=n('a');link.href=url;link.download=name;doc.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function commit(state,message){internal=true;try{write(state,message);}finally{internal=false;lastEpoch=epoch();}}
  function invalidate(message=''){
    generation++;eligible=null;const keep=by('instrument-retain-successor');if(keep)keep.disabled=true;
    const run=by('instrument-run');if(run)run.disabled=completed;
    const result=by('instrument-result');if(result&&!result.hidden){result.dataset.current='false';const previous=by('instrument-result-current');if(previous)previous.textContent=t('Previous comparison — rerun after editing the draft.','Comparaison précédente — relancez après modification du brouillon.');}
    if(message)notice(message);
  }
  function reset(){completed=false;invalidate();pending=null;sourceId=sourceSha=discoveryId=null;host.replaceChildren();host.hidden=true;lastEpoch=epoch();}
  function mount(parent){
    parent.append(host);
    if(!active()){reset();return;}
    if(!internal&&lastEpoch!==epoch()){
      invalidate(t('The portfolio changed. Review this draft and run its comparison again.','Le portefeuille a changé. Examinez ce brouillon et relancez sa comparaison.'));
      // A replacement must never leave a draft bound only to an old asset ID.
      if(sourceId&&!read().assets.some(a=>a.id===sourceId&&a.instrument?.sha256===sourceSha))reset();
      if(pending){pending=null;host.replaceChildren();host.hidden=true;}
    }
    lastEpoch=epoch();
  }
  async function stage(envelope){
    reset();const token=++generation,version=epoch();
    try{
      const verified=await verifyRetainedInstrument(envelope);
      if(!current(token,version))return;
      pending=verified.envelope;host.hidden=false;host.replaceChildren();
      const task=pending.qualification.asset.mission,comparison=pending.qualification.asset.comparison;
      host.append(n('p',t('FROM EXECUTED WORK TO PRODUCTIVE MEANS','DU TRAVAIL EXÉCUTÉ AUX MOYENS PRODUCTIFS'),'packet-meta'),n('h4',t('Keep this working instrument.','Conservez cet instrument fonctionnel.')),n('p',task.objective),
        n('p',t('Actual file bytes checked; original reference cases rerun. Choose the opportunity this instrument will serve.','Octets des fichiers vérifiés; cas de référence d’origine réexécutés. Choisissez la piste que cet instrument servira.')));
      const form=n('form');
      field(form,'instrument-retain-title',t('Instrument name','Nom de l’instrument'),{value:pending.qualification.asset.candidate.name,max:160});
      select(form,'instrument-retain-opportunity',t('Keep it with this opportunity','Conserver avec cette piste'),[['',t('Choose an opportunity','Choisissez une piste')],...read().opportunities.map(o=>[o.id,o.title])]);
      field(form,'instrument-retain-limits',t('Where can it be reused?','Dans quelles limites le réutiliser?'),{area:true,max:2400,value:t('Matches the supplied reference cases for this contract. Recheck any new use. Wider validity, access rights and economic advantage remain to be established.','Correspond aux cas de référence fournis pour ce contrat. Vérifiez chaque nouvel usage. Validité élargie, droits d’accès et avantage économique restent à établir.')});
      const confirm=button(t('Retain in Portfolio Ω','Conserver dans Portfolio Ω'),'instrument-retain-confirm',()=>{},true);confirm.type='submit';form.append(actions(confirm,button(t('Cancel','Annuler'),'instrument-retain-cancel',reset)));host.append(form,status());
      const syncDraft=watchDraft(form,()=>{generation++;confirm.disabled=false;notice(t('Review your changes before retaining.','Examinez vos modifications avant de conserver.'));});
      form.addEventListener('submit',async event=>{
        event.preventDefault();if(!active()||!pending||!form.reportValidity())return;syncDraft();
        const candidate=pending,runToken=++generation,start=epoch(),opportunityId=by('instrument-retain-opportunity').value,title=by('instrument-retain-title').value,limits=by('instrument-retain-limits').value;
        confirm.disabled=true;notice(t('Rechecking the instrument before retention…','Vérification de l’instrument avant conservation…'));
        try{
          const actual=await verifyRetainedInstrument(candidate);if(!current(runToken,start)||pending?.sha256!==candidate.sha256)return;
          const state=read(),prior=state.assets.find(a=>a.instrument?.sha256===actual.envelope.sha256);
          const next=upsertAsset(state,{...(prior||{}),title,kind:'software',description:task.objective,reuseLimits:limits,maturity:'tested',access:prior?.access||'proposed',
            evidenceNote:t('Replayed the supplied artifact and original acceptance cases. ','Artefact fourni et cas d’acceptation d’origine réexécutés. ')+comparison.matched+'/'+comparison.total+' · '+actual.envelope.sha256,
            opportunityIds:[...new Set([...(prior?.opportunityIds||[]),opportunityId])],instrument:actual.envelope});
          const kept=next.assets.find(a=>a.instrument?.sha256===actual.envelope.sha256);pending=null;commit(next,t('Instrument retained with its actual files and reference cases. Save or export to keep it for another visit.','Instrument conservé avec ses fichiers et cas de référence réels. Enregistrez ou exportez pour une prochaine visite.'));open(kept.id);
        }catch(error){if(current(runToken,start)){confirm.disabled=false;notice(t('Nothing was retained. ','Aucun élément conservé. ')+error.message);}}
      });
      reveal('instrument-retain-title');
    }catch(error){if(current(token,version))tell(t('The working instrument could not be verified: ','L’instrument fonctionnel n’a pas pu être vérifié : ')+error.message);}
  }
  function typed(parent,id,name,spec){
    const human=name.replaceAll('_',' '),range=typeof spec==='object'?` (${spec.min}…${spec.max})`:'';
    if(spec==='boolean')return select(parent,id,human,[['',t('Choose…','Choisir…')],['true',t('True','Vrai')],['false',t('False','Faux')]]);
    const input=field(parent,id,human+range,{max:spec==='text'?240:20});
    if(spec!=='text'){input.inputMode='numeric';input.pattern='-?[0-9]+';}
    return input;
  }
  function typedValue(input,spec){
    if(spec==='boolean'){if(!['true','false'].includes(input.value))throw Error(t('Choose a boolean value.','Choisissez une valeur booléenne.'));return input.value==='true';}
    if(spec==='text'){if(!input.value.trim())throw Error(t('Complete the text value.','Complétez la valeur texte.'));return input.value;}
    if(!/^-?\d+$/u.test(input.value))throw Error(t('Use exact whole numbers.','Utilisez des nombres entiers exacts.'));
    const value=Number(input.value);if(!Number.isSafeInteger(value)||(typeof spec==='object'&&(value<spec.min||value>spec.max)))throw Error(t('A number is outside the declared input range.','Un nombre dépasse la plage déclarée.'));return value;
  }
  function open(id){
    reset();const asset=read().assets.find(a=>a.id===id&&a.instrument);if(!asset)return;
    sourceId=id;sourceSha=asset.instrument.sha256;host.hidden=false;
    const envelope=asset.instrument,original=envelope.qualification.asset,task=original.mission;
    host.append(n('p',t('USE WHAT YOU HAVE BUILT','RÉUTILISEZ CE QUE VOUS AVEZ CONSTRUIT'),'packet-meta'),n('h4',asset.title),
      n('p',t('Define another use. Supply reference cases before running. Keep the outcome, then decide what deserves a successor.','Définissez un autre usage. Fournissez les cas de référence avant d’exécuter. Conservez le résultat, puis décidez de la suite.')));
    const provenance=n('details',undefined,'fi-provenance');provenance.append(n('summary',t('Inspect the retained contract and files','Examiner le contrat et les fichiers conservés')));
    provenance.append(n('p',task.objective),n('p',task.rule),n('p',task.acceptance));
    for(const file of envelope.files)provenance.append(n('p',`${file.name} · ${file.bytes} B · ${file.sha256}`,'fi-digest'));host.append(provenance);
    const form=n('form');form.id='instrument-reuse-form';
    const linked=read().opportunities.filter(o=>o.assetIds.includes(id)||asset.opportunityIds.includes(o.id));
    const setup=n('div',undefined,'portfolio-form-grid');
    select(setup,'instrument-opportunity',t('Investigate for this opportunity','Approfondir pour cette piste'),[['',t('Choose an opportunity','Choisissez une piste')],...read().opportunities.map(o=>[o.id,o.title])],linked.length===1?linked[0].id:'');
    field(setup,'instrument-title',t('Name the possible successor','Nommez la suite possible'),{value:t('New use of ','Nouvel usage de ')+original.candidate.name,max:160});
    field(setup,'instrument-objective',t('What should become possible?','Que voulez-vous rendre possible?'),{value:task.objective,max:360,area:true});
    field(setup,'instrument-rule',t('The rule this use must satisfy','La règle à respecter pour cet usage'),{value:task.rule,max:2400,area:true});
    field(setup,'instrument-acceptance',t('Acceptance for this use','Acceptation pour cet usage'),{value:task.acceptance,max:640,area:true});
    field(setup,'instrument-alternative',t('Strongest complete alternative','Meilleure solution complète'),{value:task.alternative,max:640,area:true});form.append(setup);
    const inputSection=n('fieldset',undefined,'fi-cases');inputSection.append(n('legend',t('1 · Inputs for this use','1 · Entrées de cet usage')));const inputs=n('div',undefined,'portfolio-form-grid');
    for(const [key,spec]of Object.entries(task.inputs))typed(inputs,'instrument-input-'+key,key,spec);inputSection.append(inputs);form.append(inputSection);
    const casesSection=n('fieldset',undefined,'fi-cases');casesSection.append(n('legend',t('2 · Independent reference cases','2 · Cas de référence indépendants')),n('p',t('Enter expected answers from your reference or independent calculation. A supplied expectation is a test, not a certified oracle. Original acceptance cases will also run again.','Saisissez les réponses attendues d’après votre référence ou calcul indépendant. Une attente fournie constitue un essai, pas un oracle certifié. Les cas d’origine seront également réexécutés.')));
    field(casesSection,'instrument-reference',t('Reference or independent calculation used','Référence ou calcul indépendant utilisé'),{max:640});
    const caseList=n('div');casesSection.append(caseList);const caseRows=[];let caseCount=0;
    function addCase(){
      const index=caseCount++,suffix=index?'-'+(index+1):'',row=n('section',undefined,'fi-case');row.append(n('h5',t('Reference case ','Cas de référence ')+(index+1)));
      const inputGroup=n('div',undefined,'portfolio-form-grid'),expectedGroup=n('div',undefined,'portfolio-form-grid'),controls={input:{},expected:{}};
      row.append(n('h6',t('Given inputs','Entrées données')));for(const [key,spec]of Object.entries(task.inputs))controls.input[key]=typed(inputGroup,'instrument-case-input-'+key+suffix,key,spec);row.append(inputGroup,n('h6',t('Expected outputs','Sorties attendues')));
      for(const [key,spec]of Object.entries(task.outputs))controls.expected[key]=typed(expectedGroup,'instrument-case-expected-'+key+suffix,key,spec);row.append(expectedGroup);
      const entry={row,controls};caseRows.push(entry);caseList.append(row);if(index)row.append(button(t('Remove this case','Retirer ce cas'),'instrument-remove-case-'+index,()=>{caseRows.splice(caseRows.indexOf(entry),1);row.remove();invalidate(t('Reference cases changed. Rerun before retaining.','Cas de référence modifiés. Réexécutez avant de conserver.'));}));invalidate();
    }
    addCase();casesSection.append(button(t('Add a reference case +','Ajouter un cas de référence +'),'instrument-add-case',()=>{if(caseRows.length>=64){notice(t('This instrument format accepts up to 64 supplied reference cases.','Ce format accepte jusqu’à 64 cas de référence fournis.'));return;}addCase();}));form.append(casesSection);
    const notes=n('details',undefined,'fi-provenance');notes.append(n('summary',t('Costs and limits for the retained record','Coûts et limites du dossier conservé')));
    field(notes,'instrument-cost-note',t('Known costs and unknowns','Coûts connus et inconnus'),{area:true,max:2400,value:t('Runs locally in this browser. Member time, energy, opportunity cost and performance of the complete alternative are not measured here.','Exécution locale dans ce navigateur. Temps du membre, énergie, coût d’opportunité et performance de la solution complète ne sont pas mesurés ici.')});
    field(notes,'instrument-reuse-limits',t('Boundary of this result','Limites de ce résultat'),{area:true,max:2400,value:asset.reuseLimits});form.append(notes);
    const run=button(t('Run & record comparison','Exécuter et consigner la comparaison'),'instrument-run',()=>{},true);run.type='submit';form.append(actions(run,button(t('Close instrument','Fermer l’instrument'),'instrument-close',reset)));
    host.append(form,status());const result=n('section',undefined,'fi-result');result.id='instrument-result';result.hidden=true;result.setAttribute('aria-live','polite');host.append(result);
    const syncDraft=watchDraft(form,()=>invalidate(t('Draft changed. Run the new comparison before retaining a successor.','Brouillon modifié. Exécutez la nouvelle comparaison avant de conserver une suite.')));
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(!active()||!form.reportValidity())return;syncDraft();
      const token=++generation,version=epoch(),sha=sourceSha;let completedCheck=null,completedPlan=null,parentId=null;eligible=null;by('instrument-retain-successor')?.setAttribute('disabled','');run.disabled=true;
      notice(t('Replaying the retained files, then comparing this new use…','Réexécution des fichiers conservés, puis comparaison de ce nouvel usage…'));
      try{
        const snapshot=read(),parent=snapshot.opportunities.find(o=>o.id===by('instrument-opportunity').value);parentId=parent?.id;if(!parent)throw Error(t('Choose a current opportunity.','Choisissez une piste actuelle.'));
        const freshTask={...task,language:fr?'fr':'en',objective:by('instrument-objective').value,rule:by('instrument-rule').value,acceptance:by('instrument-acceptance').value,alternative:by('instrument-alternative').value};
        const actualInputs=Object.fromEntries(Object.entries(task.inputs).map(([key,spec])=>[key,typedValue(by('instrument-input-'+key),spec)]));
        const cases=caseRows.map(({controls})=>({input:Object.fromEntries(Object.entries(task.inputs).map(([key,spec])=>[key,typedValue(controls.input[key],spec)])),expected:Object.fromEntries(Object.entries(task.outputs).map(([key,spec])=>[key,typedValue(controls.expected[key],spec)]))}));
        const title=by('instrument-title').value,reference=by('instrument-reference').value,costNote=by('instrument-cost-note').value,limits=by('instrument-reuse-limits').value;
        const {freeze,kinds}=await import('./foundry-core.mjs');if(!current(token,version,sha))return;
        const frozen=await freeze(freshTask,original.candidate);if(!current(token,version,sha))return;
        const confirmation={schema:kinds.confirmation,mission_sha256:frozen.mission_sha256,reference,cases};
        // Freeze exact authored values before evaluation, including every expectation.
        const planned=createExperiment(snapshot,parent.id,{question:t('Does the retained instrument match the supplied reference cases for: ','L’instrument conservé correspond-il aux cas de référence fournis pour : ')+freshTask.objective,
          protocol:JSON.stringify({schema:'frontier/instrument-comparison-plan-v1',assetId:id,instrumentSha256:sha,mission:freshTask,confirmation,inputs:actualInputs}),
          acceptance:t('Reverify original files and cases, then match every supplied fresh case exactly. This tests the bounded contract; wider utility requires a separate comparison. ','Revérifier les fichiers et cas d’origine, puis correspondre exactement à tous les nouveaux cas fournis. Cet essai porte sur le contrat borné; l’utilité élargie exige une comparaison distincte. ')+freshTask.acceptance,
          strongestAlternative:freshTask.alternative,costScope:costNote,createdAt:new Date().toISOString()});
        const experiment=planned.experiments.at(-1),started=performance.now();completedPlan=experiment;
        const checked=await runRetainedInstrument(envelope,{mission:freshTask,confirmation,inputs:actualInputs});if(!current(token,version,sha))return;completedCheck=checked;
        const elapsed=Math.max(0,performance.now()-started),matched=!!checked.descendant,withheld=checked.receipt.execution.status==='withheld';
        const observation=JSON.stringify({scope:t('Actual bounded execution and supplied-case comparison; no economic or scientific acceptance inferred.','Exécution bornée réelle et comparaison aux cas fournis; aucune acceptation économique ou scientifique déduite.'),receipt:checked.receipt});
        const next=recordExperimentResult(planned,experiment.id,{outcome:matched?'supported':withheld&&checked.receipt.comparison.verdict==='MATCHED'?'inconclusive':'challenged',observation,costNote:costNote+'\n'+t('Local replay duration (ms): ','Durée locale de réexécution (ms) : ')+elapsed.toFixed(1),reuseLimits:limits,recordedAt:new Date().toISOString()});
        commit(next,t('Comparison recorded, including its original expectations and actual result.','Comparaison consignée avec ses attentes d’origine et son résultat réel.'));
        if(!active()||sourceId!==id||sourceSha!==sha)return;
        discoveryId=parent.id;eligible=matched?{...checked,parentId:parent.id,experimentId:experiment.id,title,task:freshTask,limits,sourceId:id,sourceSha:sha,epoch:epoch(),token:generation}:null;
        renderResult(checked,experiment.id);notice(withheld?t('The separate input could not execute within the declared contract. Its receipt is retained; no successor is qualified.','L’entrée distincte n’a pas pu être exécutée dans le contrat déclaré. Son reçu est conservé; aucune suite n’est qualifiée.'):matched?t('Supplied cases matched. Review the result before retaining its successor.','Cas fournis concordants. Examinez le résultat avant de conserver sa suite.'):t('A supplied case failed. Its result is retained; this use cannot become a qualified successor.','Un cas fourni a échoué. Son résultat est conservé; cet usage ne peut devenir une suite qualifiée.'));run.disabled=false;
      }catch(error){if(current(token,version,sha)){run.disabled=false;if(completedCheck){discoveryId=parentId;eligible=null;renderResult(completedCheck,null,{recorded:false,plan:completedPlan});notice(t('Execution completed, but the complete result did not fit this portfolio record. Download the full plan and receipt below; nothing was saved or qualified for retention. ','Exécution terminée, mais le résultat complet ne tient pas dans ce dossier du portefeuille. Téléchargez le plan et le reçu complets ci-dessous; aucun élément n’a été enregistré ni qualifié pour conservation. ')+error.message);}else notice(t('Comparison could not be recorded. ','La comparaison n’a pas pu être consignée. ')+error.message);}}
    });
    reveal('instrument-objective');
  }
  function renderResult(checked,experimentId,{recorded=true,plan=null}={}){
    const result=by('instrument-result');result.hidden=false;result.replaceChildren();result.dataset.accepted=String(!!checked.descendant);result.dataset.current='true';result.dataset.recorded=String(recorded);
    const currentLabel=n('p',t('Current comparison','Comparaison actuelle'),'packet-meta');currentLabel.id='instrument-result-current';result.append(currentLabel);
    const withheld=checked.receipt.execution.status==='withheld';
    result.append(n('p',recorded?t('RECORDED COMPARISON','COMPARAISON CONSIGNÉE'):t('EXECUTED · NOT SAVED','EXÉCUTÉ · NON ENREGISTRÉ'),'packet-meta'),n('h5',withheld?t('The separate input could not execute.','L’entrée distincte n’a pas pu être exécutée.'):checked.descendant?t('This use matches your supplied cases.','Cet usage correspond à vos cas fournis.'):t('This use did not pass your supplied cases.','Cet usage n’a pas satisfait vos cas fournis.')),
      n('p',t('Original files and original cases were replayed separately. The fresh comparison is scoped to your supplied reference.','Fichiers et cas d’origine ont été réexécutés séparément. La nouvelle comparaison est limitée à votre référence fournie.')));
    const outputs=n('dl',undefined,'fi-outputs');for(const [key,value]of Object.entries(checked.receipt.output||{})){const row=n('div');row.append(n('dt',key.replaceAll('_',' ')),n('dd',String(value)));outputs.append(row);}result.append(outputs,n('p',checked.receipt.comparison.matched+'/'+checked.receipt.comparison.total+' '+t('supplied fresh cases matched.','nouveaux cas fournis concordants.')));
    const receipt=n('details');receipt.append(n('summary',t('Inspect actual output and comparison receipt','Examiner la sortie réelle et le reçu de comparaison')));const pre=n('pre',JSON.stringify(checked.receipt,null,2));receipt.append(pre);result.append(receipt);
    result.append(actions(button(recorded?t('Download this receipt','Télécharger ce reçu'):t('Download complete plan & receipt','Télécharger le plan et le reçu complets'),'instrument-download-receipt',()=>save(recorded?checked.receipt:{plan,receipt:checked.receipt},'FRONTIER-OMEGA-instrument-comparison.json')),
      button(t('Retain this successor','Conserver cette suite'),'instrument-retain-successor',retainSuccessor,true),button(t('Discover what comes next →','Découvrir la suite →'),'instrument-next-discovery',()=>discover({opportunityId:discoveryId}))));
    by('instrument-retain-successor').disabled=!eligible;
    if(recorded)result.append(n('p',t('Experiment · ','Expérience · ')+experimentId,'packet-meta'));else{by('instrument-next-discovery').disabled=true;result.append(n('p',t('This execution is available for download only. It has not entered the portfolio’s discovery context.','Cette exécution est disponible uniquement au téléchargement. Elle n’a pas rejoint le contexte de découverte du portefeuille.')));}
  }
  async function retainSuccessor(){
    if(!eligible||!active())return;const item=eligible,token=++generation,version=epoch();by('instrument-retain-successor').disabled=true;
    if(item.epoch!==version||item.sourceId!==sourceId||item.sourceSha!==sourceSha){invalidate();return;}
    notice(t('Verifying the successor’s portable files…','Vérification des fichiers portables de la suite…'));
    try{
      const actual=await verifyRetainedInstrument(item.descendant);if(!current(token,version,item.sourceSha)||eligible!==item)return;
      let state=read();const parent=state.opportunities.find(o=>o.id===item.parentId);if(!parent||!state.experiments.some(e=>e.id===item.experimentId))throw Error('Original comparison unavailable');
      state=upsertOpportunity(state,{title:item.title,outcome:item.task.objective,constraint:t('Establish utility beyond the supplied cases.','Établir l’utilité au-delà des cas fournis.'),productiveMeans:actual.envelope.qualification.asset.candidate.name,strongestAlternative:item.task.alternative,
        decisiveExperiment:t('Compare this working instrument with the strongest complete alternative on representative work, including failures and full costs.','Comparer cet instrument fonctionnel à la meilleure solution complète sur un travail représentatif, avec les échecs et les coûts complets.'),
        parentIds:[parent.id],evidenceKind:'hypothesis',evidenceNote:t('Successor proposed after a local instrument comparison. ','Suite proposée après une comparaison locale d’instrument. ')+item.experimentId+'. '+t('The bounded cases matched; broader usefulness and value are unestablished.','Les cas bornés concordent; utilité et valeur plus larges restent à établir.')});
      const successor=state.opportunities.at(-1);
      state=upsertAsset(state,{title:actual.envelope.qualification.asset.candidate.name,kind:'software',description:item.task.objective,maturity:'tested',access:'proposed',reuseLimits:item.limits,
        opportunityIds:[successor.id,parent.id],instrument:actual.envelope,evidenceNote:t('Requalified against the authored new contract and supplied cases. ','Requalifié selon le nouveau contrat rédigé et les cas fournis. ')+item.experimentId+' · '+actual.envelope.sha256});
      const asset=state.assets.at(-1);eligible=null;commit(state,t('Successor and reusable instrument retained. Save or export the portfolio to keep the full cycle.','Suite et instrument réutilisable conservés. Enregistrez ou exportez le portefeuille pour conserver le cycle complet.'));
      discoveryId=successor.id;completed=true;
      notice(t('Successor retained as a hypothesis, with its checked instrument and parent comparison. Discover the next possibility when ready.','Suite conservée comme hypothèse, avec son instrument vérifié et sa comparaison parente. Découvrez la prochaine possibilité quand vous le souhaitez.'));
      // Keep the completed receipt visible. A new use opens from the new asset card.
      by('instrument-run').disabled=true;for(const input of by('instrument-reuse-form').querySelectorAll('input,textarea,select,button'))if(input.id!=='instrument-close')input.disabled=true;
      by('instrument-retain-successor').disabled=true;
    }catch(error){if(current(token,version,item.sourceSha)){notice(t('Successor was not retained. ','Suite non conservée. ')+error.message);by('instrument-retain-successor').disabled=false;}}
  }
  return {mount,stage,open,reset,invalidate};
}
