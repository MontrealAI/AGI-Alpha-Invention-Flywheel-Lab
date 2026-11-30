/* SPDX-License-Identifier: Apache-2.0 */
import {mountReleasePassport} from './economic-return-core.mjs';
import {buildMorningBrief, buildOpportunityWire, exportMorningBrief} from './frontier-morning-core.mjs';
import {economyEdition} from './frontier-economy-editorial.mjs';
import {captureEconomy, recordRevisitSignals} from './frontier-economy-core.mjs';
import {captureOpportunity, localized, safeSourceURL, safeInstrumentURL} from './frontier-terminal-core.mjs';
import {linkedAssets,buildDiscoveryPrompt} from './opportunity-portfolio-core.mjs';
import {buildSourceDiscoveryContext, MAX_DISCOVERY_SOURCES} from './frontier-source-discovery.mjs';

/** The member's morning opening. All durable private state belongs to Portfolio Ω. */
export function setupFrontierMorning({member,host,portfolio,economy,terminalEdition,getSnapshot,onMode,onOpenSignal}) {
  const doc=member.ownerDocument,fr=doc.documentElement.lang==='fr',lang=fr?'fr':'en',t=(en,f)=>fr?f:en;
  const local=value=>typeof value==='string'?value:localized(value,lang);
  const active=()=>!member.hidden;
  let brief=null,shown=false,focusDraft=null,selectionSnapshot=null,selectionNote='';
  const discoverySources=new Set();
  const selectedObservations=new Map();
  const n=(tag,text,cls)=>{const el=doc.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el;};
  const by=id=>{const el=doc.getElementById(id);return el&&host.contains(el)?el:null;};
  function tell(text){const el=by('morning-status');if(el)el.textContent=text;}
  function button(label,id,fn,cls='ft-button'){const el=n('button',label,cls);el.type='button';el.id=id;el.addEventListener('click',()=>{if(!active())return;try{fn();}catch{tell(t('This action could not be prepared. Your existing work is preserved.','Cette action n’a pas pu être préparée. Votre travail est conservé.'));}});return el;}
  function link(label,url,cls=''){const el=n('a',label,cls);el.href=url;if(url.startsWith('https:')){el.target='_blank';el.rel='noopener noreferrer';}return el;}
  function date(value,id,precision='instant'){const el=n('time');if(id)el.id=id;if(!value){el.textContent=t('Date unavailable','Date indisponible');return el;}el.dateTime=value;const d=new Date(value);el.textContent=Number.isFinite(+d)?new Intl.DateTimeFormat(fr?'fr-CA':'en-CA',{month:'short',day:'numeric',...(precision==='day'?{year:'numeric',timeZone:'UTC'}:{hour:'2-digit',minute:'2-digit',timeZoneName:'short'})}).format(d):t('Date unavailable','Date indisponible');return el;}
  function block(title,copy,cls=''){const el=n('section',undefined,'fm-fact '+cls);el.append(n('h4',title),n('p',local(copy)||t('Define this in the next comparison.','À définir dans la prochaine comparaison.')));return el;}
  function moveFocus(el){if(!el)return;el.focus({preventScroll:true});const header=member.querySelector('.mf-bar')?.getBoundingClientRect().height||0;const box=el.closest('label')||el;window.scrollTo({top:Math.max(0,box.getBoundingClientRect().top+window.scrollY-header-14),behavior:'instant'});}
  function download(){if(!brief)return;const text=exportMorningBrief(brief,lang);const url=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}));const a=link('',url);const day=new Date(brief.window.to);const dayLabel=[day.getFullYear(),String(day.getMonth()+1).padStart(2,'0'),String(day.getDate()).padStart(2,'0')].join('-');a.download='FRONTIER-OMEGA-morning-'+dayLabel+'.md';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);tell(t('Brief downloaded. It includes your selected focus and linked portfolio records.','Brief téléchargé. Il inclut votre priorité et les éléments liés du portefeuille.'));}
  function sourceLink(parent,source){const url=typeof source==='string'?source:source?.url;if(safeSourceURL(url))parent.append(link((typeof source==='string'?source:source.title||source.publisher||url)+' ↗',url));}
  function catalogRow(opening){return opening?.constructionId?economyEdition.constructions.find(r=>r.id===opening.constructionId):terminalEdition.signals.find(r=>r.id===opening?.signalId);}
  function capture(row){return portfolio.capture(row.kind==='future-economy'||row.ingredients?captureEconomy(row,lang):captureOpportunity(row,lang));}
  function openRow(row){if(row.ingredients)economy.open(row.id);else onOpenSignal(row.id);}
  function openConstructor(){onMode('economies');economy.construct();}
  function prepare(opportunity,row,state){const id=opportunity?.id||capture(row);const existing=[...(state.experiments||[])].reverse().find(e=>e.opportunityId===id&&e.opportunityRevision===state.opportunities.find(o=>o.id===id)?.revision&&!e.results.length);if(existing)portfolio.openExperiment(existing.id);else portfolio.experiment(id);}
  function feedState(){const snapshot=getSnapshot();if(!snapshot.feed)return snapshot.feedError?'unavailable':'loading';if(brief.coverage.stale)return 'stale';if(snapshot.feed.status==='empty')return 'empty';if(snapshot.feedError||snapshot.feed.status==='partial'||brief.coverage.historyAheadOfFeed||brief.coverage.dateIssues?.length)return 'partial';if(snapshot.feed.status!=='complete')return 'unavailable';return 'current';}
  function historyState(){if(!brief.coverage.baselineAt)return 'unavailable';return brief.coverage.historyCount?'retained':'baseline';}
  function paintDiscoverySelection(){
    const count=discoverySources.size,summary=by('morning-source-selection'),action=by('morning-discover-sources');
    if(summary)summary.textContent=count+' '+t('source change(s) selected. Only your chosen daily focus accompanies this research.','changement(s) source(s) sélectionné(s). Seule votre priorité du jour accompagne cette recherche.');
    if(action)action.disabled=!count;
    const clear=by('morning-clear-sources');if(clear)clear.hidden=!count;
    const note=by('morning-source-selection-note');if(note)note.textContent=selectionNote;
  }
  function discoverFromSources(ids=discoverySources){
    if(!brief)return;
    try{
      const snapshot=getSnapshot(),state=portfolio.read();
      const context=buildSourceDiscoveryContext({snapshot:snapshot.discoverySnapshot,updates:brief.updates.filter(update=>ids.has(update.id)),coverage:brief.coverage,window:brief.window,refreshFailed:!!snapshot.feedError});
      portfolio.discover({scope:'focus',...(state?.focusOpportunityId?{opportunityId:state.focusOpportunityId}:{}),...context});
    }catch(error){
      tell(/TOO_LARGE|LIMIT/.test(error.message)
        ?t('The complete selected evidence does not fit in one research brief. Choose fewer sources; no selected details were dropped.','Les preuves complètes sélectionnées ne tiennent pas dans une consigne. Choisissez moins de sources; aucun détail sélectionné n’a été supprimé.')
        :t('The selected source context could not be prepared. Review the current changes and select them again.','Le contexte des sources sélectionnées n’a pas pu être préparé. Examinez les changements actuels et sélectionnez-les de nouveau.'));
      moveFocus(by('morning-updates-title'));
    }
  }

  function discoverLocally(){
    if(!brief||!active())return;
    // The member explicitly selects this operation. Carry only the selected
    // public source changes and the chosen portfolio focus, never all private
    // work or an invented fresh capability observation.
    const snapshot=getSnapshot(),state=portfolio.read();
    const selected=brief.updates.filter(update=>discoverySources.has(update.id));
    const context=selected.length
      ? buildSourceDiscoveryContext({snapshot:snapshot.discoverySnapshot,updates:selected,coverage:brief.coverage,window:brief.window,refreshFailed:!!snapshot.feedError})
      : {};
    const prompt=buildDiscoveryPrompt(state,{lang,scope:'focus',...context});
    const detail={prompt};
    const started=window.dispatchEvent(new CustomEvent('frontier:run-local-discovery',{cancelable:true,detail}));
    if(!started)tell(detail.reason==='SOURCE_SELECTION_TOO_LARGE'
      ? t('The complete source selection exceeds the local mission limit. Choose fewer sources; none were silently dropped.','La sélection complète des sources dépasse la limite locale. Choisissez moins de sources; aucune n’a été omise silencieusement.')
      : detail.reason==='SOURCE_FILES'
        ? t('Remove unrelated mission attachments first. No files were shared.','Retirez d’abord les pièces jointes non liées. Aucun fichier n’a été partagé.')
        : t('Complete your current operation or setup before starting another discovery. Your selected evidence remains here.','Terminez le travail ou sa configuration en cours avant une autre découverte. Vos preuves sélectionnées sont conservées.'));
  }

  function renderLead(parent,state,focus,row) {
    const card=n('article',undefined,'fm-lead');card.id='morning-lead';
    const id=focus?focus.id:row?.opportunityId||row?.id||'';card.dataset.opportunityId=id;if(!focus&&row?.ingredients)card.dataset.constructionId=row.id;
    card.append(n('p',focus?t('YOUR CHOSEN AMBITION','VOTRE AMBITION CHOISIE'):t('A CONNECTION WORTH BUILDING','UNE CONNEXION À CONSTRUIRE'),'ft-kicker'));
    const heading=n('h3',focus?focus.title:local(row?.title||row?.headline));heading.id='morning-lead-title';card.append(heading);
    const existing=focus?[...(state.experiments||[])].reverse().find(e=>e.opportunityId===focus.id&&e.opportunityRevision===focus.revision&&!e.results.length):null;
    const primary=button(existing?t('Continue my experiment →','Poursuivre mon expérience →'):t('Prepare today’s move →','Préparer l’action du jour →'),'morning-primary-action',()=>prepare(focus,row,state),'ft-button ft-primary');primary.dataset.opportunityId=id;if(existing)primary.dataset.experimentId=existing.id;
    card.append(primary,n('p',focus?focus.outcome:local(row?.outcome||row?.possibility),'fm-outcome'));
    const facts=n('div',undefined,'fm-lead-facts');
    facts.append(block(focus?t('What could reopen this ambition','Ce qui pourrait rouvrir cette ambition'):t('Why this could open now','Pourquoi cela pourrait s’ouvrir'),focus?focus.frontierDependency:row?.reported),block(t('What could be invented','Ce qui pourrait être inventé'),focus?focus.productiveMeans:row?.missingMeans||row?.possibility),block(t('The next useful artifact','Le prochain résultat utile'),existing?existing.protocol:focus?focus.decisiveExperiment:row?.decisiveExperiment||row?.nextAction,'fm-next-artifact'));card.append(facts);
    const evidence=n('details',undefined,'fm-evidence');evidence.id='morning-lead-evidence';evidence.append(n('summary',t('Evidence, strongest alternative & capture route','Preuves, meilleure alternative et voie de création')));
    evidence.append(block(t('Evidence boundary','Portée des preuves'),focus?focus.evidenceNote:row?.limits),block(t('The obstruction to remove','L’obstacle à lever'),focus?focus.constraint:row?.obstruction),block(t('The strongest complete alternative','La meilleure alternative complète'),focus?focus.strongestAlternative:row?.strongestAlternative),block(t('How value could be captured','Comment créer et capter la valeur'),focus?focus.capturePath:row?.capturePath||row?.captureRoute));
    const sources=n('div',undefined,'fm-source-links');for(const s of focus?focus.sources:row?.sources||[row?.source,...(row?.additionalSources||[])])sourceLink(sources,s);evidence.append(sources);card.append(evidence);
    const actions=n('div',undefined,'fm-inline-actions');
    if(!focus)actions.append(button(t('Make this my focus','En faire ma priorité'),'morning-adopt-focus',()=>{const id=capture(row);portfolio.focus(id);focusDraft=null;refresh();moveFocus(by('morning-primary-action'));tell(t('Focus selected in your open portfolio. Save or export it to keep it for your next visit.','Priorité choisie dans le portefeuille ouvert. Enregistrez-le ou exportez-le pour la prochaine visite.'));},'ft-text-button'));
    actions.append(button(t('Discover with my local AI →','Découvrir avec mon IA locale →'),'morning-discover-local',discoverLocally,'ft-text-button'));
    actions.append(button(focus?t('Open the complete opportunity','Ouvrir la possibilité complète'):t('Inspect the complete construction','Examiner la construction complète'),'morning-open-lead',()=>focus?portfolio.open(focus.id):openRow(row),'ft-text-button'));card.append(actions);
    parent.append(card);
  }

  function renderUpdates(parent) {
    const rail=n('aside',undefined,'fm-updates');rail.id='morning-updates';rail.setAttribute('aria-labelledby','morning-updates-title');
    const head=n('div',undefined,'fm-section-head');head.append(n('span','01','fm-index'));const h=n('h3',t('What changed','Ce qui a changé'));h.id='morning-updates-title';h.tabIndex=-1;head.append(h);rail.append(head);
    const range=n('p',undefined,'fm-window');range.append(n('span',t('Past 24 hours · ','Dernières 24 heures · ')),date(brief.window.from,'morning-window-start'),n('span',' → '),date(brief.window.to,'morning-window-end'));rail.append(range);
    const health=n('div',undefined,'fm-coverage');health.id='morning-coverage';
    const state=host.dataset.feedState;
    const states={loading:t('Reading the published watch.','Lecture de la veille publiée.'),unavailable:t('Source coverage is unavailable. The reviewed constructions remain usable.','La couverture des sources est indisponible. Les constructions analysées restent utilisables.'),stale:t('The latest source check is overdue. This is a partial view of what changed.','La dernière vérification est ancienne. Cette vue des changements est partielle.'),partial:t('Coverage is partial. Known dated evidence is retained below.','La couverture est partielle. Les preuves datées connues restent ci-dessous.'),empty:t('The current snapshot has no selected sources.','L’instantané actuel ne contient aucune source sélectionnée.'),current:t('Published watch checked. Source additions and research dates are separate.','Veille publiée vérifiée. Ajouts à la veille et dates des recherches sont distincts.')};
    health.append(n('p',states[state]));if(brief.coverage.checkedAt){const p=n('p');p.append(n('span',t('Checked · ','Vérifié · ')),date(brief.coverage.checkedAt,'morning-checked-at'));health.append(p);}
    if(brief.coverage.historyAheadOfFeed)health.append(n('p',t('Retained browser observations are newer than this published snapshot. Their original observation dates remain separate.','Les observations conservées sont plus récentes que cet instantané publié. Leurs dates d’observation restent distinctes.')));
    if(brief.coverage.dateIssues?.length)health.append(n('p',t('Some source dates could not be placed reliably in this window and were excluded.','Certaines dates sources ne peuvent être situées de façon fiable dans cette période et ont été exclues.')));rail.append(health);
    const labels={'watch-intake':t('ADDED TO WATCH','AJOUT À LA VEILLE'),'source-added':t('FIRST OBSERVED HERE','OBSERVÉ ICI POUR LA PREMIÈRE FOIS'),'version-added':t('VERSION OBSERVED','VERSION OBSERVÉE'),'metadata-revised':t('METADATA REVISED','MÉTADONNÉES RÉVISÉES'),'source-unavailable':t('SOURCE UNAVAILABLE','SOURCE INDISPONIBLE'),'source-recovered':t('SOURCE AVAILABLE AGAIN','SOURCE DE NOUVEAU DISPONIBLE'),'source-publication':t('SOURCE PUBLICATION','PUBLICATION SOURCE')};
    const entries=n('div',undefined,'fm-update-list');
    for(const [index,event]of brief.updates.entries()){
      const card=n('article',undefined,'fm-update');card.dataset.eventKind=event.kind;card.dataset.sourceId=event.sourceIdentity||event.sourceId||'';card.dataset.sourceVersion=event.sourceVersion||'';
      card.append(n('p',labels[event.kind]||t('SOURCE UPDATE','MISE À JOUR SOURCE'),'ft-kicker'),n('h4',event.title));
      const choose=n('label',undefined,'fm-discovery-choice'),checkbox=n('input');checkbox.type='checkbox';checkbox.id='morning-source-'+index;checkbox.dataset.discoverySource=event.id;checkbox.checked=discoverySources.has(event.id);
      choose.append(checkbox,n('span',t('Use in my discovery','Utiliser pour ma découverte')));
      checkbox.addEventListener('change',()=>{if(!active())return;if(checkbox.checked){if(discoverySources.size>=MAX_DISCOVERY_SOURCES){checkbox.checked=false;selectionNote=t('Choose fewer source changes for a complete research brief.','Choisissez moins de changements pour une consigne de recherche complète.');}else{discoverySources.add(event.id);selectedObservations.set(event.id,JSON.stringify(event));selectionNote='';}}else{discoverySources.delete(event.id);selectedObservations.delete(event.id);selectionNote='';}paintDiscoverySelection();});card.append(choose);
      const when=n('p',undefined,'fm-update-time');when.append(date(event.at,'morning-update-time-'+index,event.precision));card.append(when);
      if(event.sourceVersion)card.append(n('p',t('Version · ','Version · ')+event.sourceVersion,'fm-update-time'));
      const published=event.sourcePublishedAt||event.publishedAt||event.sourceDate;if(published){const p=n('p',undefined,'fm-update-time');p.append(n('span',t('Published · ','Publié · ')),date(published,'morning-publication-'+index,published.length===10?'day':'instant'));card.append(p);}
      if(event.kind==='watch-intake')card.append(n('p',t('New to this watch; the underlying research may be older.','Nouveau dans cette veille; les travaux peuvent être antérieurs.'),'fm-update-note'));
      if(event.availabilityOnly)card.append(n('p',t('Access changed. This does not establish a capability gain.','L’accès a changé. Cela ne prouve pas un gain de capacité.'),'fm-update-note'));
      if(event.publicationInWindow==='day-overlap')card.append(n('p',t('Publication day is known; its hour is not recorded.','Le jour de publication est connu; son heure n’est pas consignée.'),'fm-update-note'));
      sourceLink(card,{url:event.sourceUrl,title:t('Inspect the exact source','Examiner la source précise')});entries.append(card);
    }
    if(!brief.updates.length){const empty=n('div',undefined,'fm-update-empty');empty.append(n('h4',t('No dated update in this window.','Aucun changement daté dans cette période.')),n('p',t('The selected watch does not establish that nothing changed elsewhere. Your next useful experiment is still available.','La veille sélectionnée ne prouve pas que rien n’a changé ailleurs. Votre prochaine expérience utile reste accessible.')));entries.append(empty);}
    rail.append(entries);
    const research=n('div',undefined,'fm-source-discovery');research.append(n('h4',t('What could these changes make possible?','Que pourraient permettre ces changements ?')),n('p',t('Choose the evidence worth connecting. Prepare distinct possibilities, their strongest alternatives and the means to invent.','Choisissez les preuves à relier. Préparez des pistes distinctes, leurs meilleures alternatives et les moyens à inventer.')));
    const selection=n('p',undefined,'fm-update-note');selection.id='morning-source-selection';selection.setAttribute('role','status');research.append(selection,button(t('Discover from selected changes →','Découvrir à partir des changements choisis →'),'morning-discover-sources',discoverFromSources,'ft-button ft-primary'),button(t('Clear selection','Effacer la sélection'),'morning-clear-sources',()=>{discoverySources.clear();selectedObservations.clear();selectionNote='';for(const box of host.querySelectorAll('[data-discovery-source]'))box.checked=false;paintDiscoverySelection();},'ft-text-button'));
    const selectionStatus=n('p','','fm-update-note');selectionStatus.id='morning-source-selection-note';selectionStatus.setAttribute('role','status');research.append(selectionStatus);rail.append(research);
    if(host.dataset.historyState==='baseline')rail.append(n('p',t('Browser baseline established. Later observations can show version and access changes.','Référence du navigateur établie. Les observations suivantes pourront montrer les changements de version et d’accès.'),'ft-local-note'));
    if(brief.coverage.baselineAt&&!brief.coverage.baselineCoversWindow)rail.append(n('p',t('Browser history begins inside this window; earlier local changes are unknown. Publication and public-watch intake retain their own dates.','L’historique du navigateur commence dans cette période; les changements locaux antérieurs sont inconnus. Publications et ajouts à la veille gardent leurs propres dates.'),'ft-local-note'));
    if(brief.coverage.discardedChanges)rail.append(n('p',t('Older change receipts outside retained history: ','Anciens changements hors de l’historique conservé : ')+brief.coverage.discardedChanges,'ft-local-note'));
    rail.append(button(t('Open the full source watch →','Ouvrir la veille complète →'),'morning-open-watch',()=>onMode('frontier'),'ft-text-button'));parent.append(rail);
  }

  function renderOpenings(parent) {
    const wire=buildOpportunityWire(brief),section=n('section',undefined,'fm-section fm-wire');section.id='morning-openings';
    const head=n('div',undefined,'fm-section-head');head.append(n('span','02','fm-index'),n('h3',t('Economic opportunity wire Ω','Fil des possibilités économiques Ω')));section.append(head,n('p',t('From dated frontier evidence to an invention, a proposed way to create value, and a decisive next action. Reviewed opportunities are hypotheses unless their specific results have been demonstrated.','Des preuves datées aux inventions, aux voies de création de valeur proposées et à une action décisive. Les possibilités examinées restent des hypothèses sauf pour les résultats effectivement démontrés.'),'fm-section-intro'));
    const stats=n('div',undefined,'fm-wire-counts');
    for(const [count,label] of [[wire.linked.length,t('reviewed directions with dated links','directions examinées liées à des événements datés')],[wire.unreviewed.length,t('source leads to investigate','sources à explorer')],[wire.ongoing.length,t('ongoing directions','directions en cours')]]){
      const metric=n('div');metric.append(n('strong',String(count)),n('span',label));stats.append(metric);
    }
    section.append(stats);
    const eventLabels={'watch-intake':t('Added to watch','Ajout à la veille'),'source-added':t('First observed here','Première observation ici'),'version-added':t('Version observed','Version observée'),'metadata-revised':t('Metadata revised','Métadonnées révisées'),'source-publication':t('Source publication','Publication source')};
    function eventLine(parent,update){
      const item=n('div',undefined,'fm-wire-event'),p=n('p',undefined,'fm-opening-basis');
      const events=update.events.filter(event=>Object.hasOwn(eventLabels,event.kind));
      for(const [i,event] of events.entries()){if(i)p.append(n('span',' · '));p.append(n('span',eventLabels[event.kind]+' · '),date(event.at,null,event.precision));}
      item.append(p);
      if(update.sourceVersion)item.append(n('p',t('Version · ','Version · ')+update.sourceVersion,'fm-opening-basis'));
      if(update.sourceStatus==='unavailable')item.append(n('p',t('Source access is unavailable; retained evidence only.','Source indisponible; preuves conservées seulement.'),'fm-update-note'));
      sourceLink(item,{url:update.sourceUrl,title:update.title||t('Inspect source','Examiner la source')});
      parent.append(item);
    }
    function card(item){
      const {opening,matches}=item,row=catalogRow(opening);if(!row)return null;
      const el=n('article',undefined,'fm-opening fm-wire-card');el.dataset.openingId=opening.id;if(opening.constructionId)el.dataset.constructionId=opening.constructionId;else el.dataset.signalId=opening.signalId;
      el.append(n('p',matches.length?t('DATED SOURCE LINK · REASSESS','LIEN SOURCE DATÉ · RÉEXAMINER'):t('ONGOING RESEARCH · NOT NEW TODAY','RECHERCHE EN COURS · PAS DE NOUVEAUTÉ AUJOURD’HUI'),'ft-kicker'),n('h4',local(opening.title)),n('p',local(opening.possibility),'fm-wire-outcome'));
      el.append(block(t('Who could benefit','Qui pourrait en bénéficier'),opening.beneficiary),block(t('What to invent','Quoi inventer'),opening.missingMeans),block(t('How value could be captured','Comment créer et capter la valeur'),opening.capturePath),block(t('The next decisive action','La prochaine action décisive'),opening.nextAction,'fm-next-artifact'));
      const evidence=n('details',undefined,'fm-evidence fm-wire-evidence');evidence.id='morning-wire-evidence-'+opening.id;
      evidence.append(n('summary',t('Why now, evidence & strongest alternative','Pourquoi maintenant, preuves et meilleure alternative')),block(t('Timing and relevance','Date et pertinence'),opening.whyNow),block(t('Reported result','Résultat rapporté'),opening.reported),block(t('Best complete alternative','Meilleure alternative complète'),opening.strongestAlternative),block(t('Reusable means to retain','Moyens réutilisables à conserver'),opening.retainedAsset),block(t('Evidence limits','Limites des preuves'),opening.limits));
      if(opening.successor)evidence.append(block(t('What this could enable next','Ce que cela pourrait permettre ensuite'),opening.successor));
      if(matches.length){const links=n('div',undefined,'fm-source-links');for(const update of matches)eventLine(links,update);evidence.append(links);}
      const sources=n('div',undefined,'fm-source-links');for(const source of opening.sourceDates)sourceLink(sources,{url:source.sourceUrl,title:source.title||source.sourceUrl});evidence.append(sources);
      el.append(evidence);
      const actions=n('div',undefined,'fm-wire-actions');
      actions.append(button(t('Prepare experiment →','Préparer l’expérience →'),'morning-capture-'+opening.id,()=>{const current=portfolio.read();if(current)prepare(null,row,current);},'ft-button ft-primary'),button(t('Inspect full opportunity →','Examiner la possibilité complète →'),'morning-opening-'+opening.id,()=>openRow(row),'ft-text-button'));
      el.append(actions);return el;
    }
    function grid(items){const el=n('div',undefined,'fm-wire-grid');for(const item of items){const c=card(item);if(c)el.append(c);}return el;}
    const recent=n('div',undefined,'fm-wire-group');recent.append(n('h4',t('What deserves a fresh look','Ce qui mérite un nouvel examen')));
    if(wire.linked.length)recent.append(grid(wire.linked));else recent.append(n('p',t('No reviewed direction has a qualifying dated link in this window. The research catalogue remains available below.','Aucune direction examinée ne possède de lien daté admissible dans cette période. Le catalogue de recherche reste disponible ci-dessous.'),'fm-update-note'));
    section.append(recent);
    if(wire.unreviewed.length){
      const research=n('div',undefined,'fm-wire-group');research.append(n('h4',t('Unreviewed frontier leads','Pistes de pointe non examinées')),n('p',t('No economic opportunity has been established from these source events. Open the exact evidence and discover a possible productive arrangement with the existing research workflow.','Aucune possibilité économique n’a été établie à partir de ces événements. Ouvrez les preuves précises et explorez une organisation productive avec le parcours de recherche existant.'),'fm-section-intro'));
      const list=n('div',undefined,'fm-wire-grid');
      for(const [index,update] of wire.unreviewed.entries()){
        const el=n('article',undefined,'fm-opening fm-wire-card fm-wire-lead');el.append(n('p',t('SOURCE LEAD · NOT AN OPPORTUNITY YET','PISTE SOURCE · PAS ENCORE UNE POSSIBILITÉ'),'ft-kicker'),n('h4',update.title||t('Source update','Mise à jour source')));eventLine(el,update);
        el.append(button(t('Discover from this evidence →','Découvrir à partir de ces preuves →'),'morning-wire-discover-'+index,()=>discoverFromSources(new Set([update.id])),'ft-button ft-primary'));list.append(el);
      }
      research.append(list);section.append(research);
    }
    const ongoing=n('details',undefined,'fm-wire-group fm-wire-ongoing');ongoing.id='morning-wire-ongoing';ongoing.open=!wire.linked.length&&!wire.unreviewed.length;
    ongoing.append(n('summary',t('All ongoing reviewed directions · ','Toutes les directions examinées en cours · ')+wire.ongoing.length),grid(wire.ongoing));section.append(ongoing);
    if(wire.excludedCount)section.append(n('p',wire.excludedCount+' '+t('availability-only or invalid source observation(s) remain in the source watch, not the economic wire.','observation(s) d’accès seulement ou invalides restent dans la veille des sources, pas dans le fil économique.'),'ft-local-note'));
    section.append(n('p',t('No automated claim of novelty, customer demand, exclusive rights, realized return or autonomous improvement. Review the source, compare alternatives and record the outcome before advancing.','Aucune affirmation automatique de nouveauté, de demande, de droits exclusifs, de rendement réalisé ou d’amélioration autonome. Examinez la source, comparez les alternatives et consignez le résultat avant d’avancer.'),'ft-local-note'));parent.append(section);
  }

  function renderFocus(parent,state,focus) {
    const section=n('section',undefined,'fm-section fm-personal');section.id='morning-personal';const heading=n('div',undefined,'fm-section-head');heading.append(n('span','03','fm-index'),n('h3',t('Make the frontier personal','Votre frontière personnelle')));section.append(heading);
    section.append(n('p',focus?t('Your chosen focus connects the next source change to an ambition you are actively considering.','Votre priorité choisie relie le prochain changement à une ambition que vous explorez.'):t('Choose the outcome you care about. The examples in the portfolio are starting points; none is selected for you.','Choisissez le résultat qui vous tient à cœur. Les exemples du portefeuille sont des points de départ; aucun n’est choisi pour vous.'),'fm-section-intro'));
    const form=n('div',undefined,'fm-focus-form');const label=n('label',t('My current focus','Ma priorité actuelle'));label.htmlFor='morning-focus';const select=n('select');select.id='morning-focus';const placeholder=n('option',t('Choose an opportunity…','Choisir une possibilité…'));placeholder.value='';select.append(placeholder);for(const row of state.opportunities){const option=n('option',row.title);option.value=row.id;select.append(option);}select.value=focusDraft!==null&&(focusDraft===''||state.opportunities.some(o=>o.id===focusDraft))?focusDraft:state.focusOpportunityId||'';select.addEventListener('change',()=>{focusDraft=select.value;});label.append(select);form.append(label,button(t('Set my focus','Choisir ma priorité'),'morning-set-focus',()=>{if(!select.value){tell(t('Choose a possibility or construct your own.','Choisissez une possibilité ou construisez la vôtre.'));moveFocus(select);return;}const id=select.value;focusDraft=null;portfolio.focus(id);moveFocus(by('morning-primary-action'));tell(t('Focus selected. Use Portfolio’s Save or Export to retain it for your next visit.','Priorité choisie. Utilisez Enregistrer ou Exporter dans le portefeuille pour la conserver.'));},'ft-button ft-primary'));section.append(form);
    const controls=n('div',undefined,'fm-inline-actions');controls.append(button(t('Define my own ambition +','Définir ma propre ambition +'),'morning-new-ambition',openConstructor,'ft-text-button'));if(focus)controls.append(button(t('Clear my focus','Effacer ma priorité'),'morning-clear-focus',()=>{focusDraft=null;portfolio.focus(null);moveFocus(by('morning-focus'));},'ft-text-button'));controls.append(button(t('Save or restore my portfolio','Enregistrer ou restaurer mon portefeuille'),'morning-open-portfolio',()=>portfolio.open(focus?.id||state.opportunities[0]?.id),'ft-text-button'));section.append(controls);
    const matches=brief.revisit||[];const queue=n('div',undefined,'fm-reopen');queue.id='morning-reopen';queue.append(n('h4',t('Which ambition deserves another look?','Quelle ambition mérite un nouvel examen?')));
    const personal=focus?matches.filter(m=>m.opportunityId===focus.id):[];
    if(personal.length){queue.append(n('p',t('A source linked to your focus changed. Check the original obstruction against the new evidence; attainability has not been established automatically.','Une source liée à votre priorité a changé. Comparez l’obstacle initial aux nouvelles preuves; la faisabilité n’est pas établie automatiquement.')));for(const [index,match]of personal.entries()){const item=n('div',undefined,'fm-reopen-item');item.dataset.opportunityId=focus.id;item.append(n('strong',focus.title));for(const condition of match.conditions||[])item.append(n('p',local(condition)));sourceLink(item,{url:match.sourceUrl,title:t('Review linked evidence','Examiner les preuves liées')});queue.append(item);}queue.append(button(t('Reassess the original opportunity →','Réexaminer la possibilité initiale →'),'morning-reassess',()=>{portfolio.apply(input=>recordRevisitSignals(input,personal,lang));portfolio.open(focus.id,'frontier');},'ft-text-button'));}
    else queue.append(n('p',focus?t('No unreviewed source change is matched to this focus in retained history. Keep its source links and reopening condition precise.','Aucun changement source non examiné ne correspond à cette priorité dans l’historique conservé. Précisez ses sources et sa condition de réexamen.'):t('Select an ambition with explicit source links. Relevant version or availability changes can then bring it back into view.','Choisissez une ambition avec des liens sources précis. Les changements pertinents de version ou d’accès pourront la remettre en vue.')));
    section.append(queue,n('p',t('Private focus and work stay in the open portfolio. Save or export explicitly; browser storage is local to this device.','La priorité et le travail privés restent dans le portefeuille ouvert. Enregistrez ou exportez explicitement; le stockage du navigateur reste local à cet appareil.'),'ft-local-note'));parent.append(section);
  }

  function renderMeans(parent,state,focus,row) {
    const section=n('section',undefined,'fm-section fm-compound');section.id='morning-means';const head=n('div',undefined,'fm-section-head');head.append(n('span','04','fm-index'),n('h3',t('Let useful work carry forward','Faire fructifier le travail utile')));section.append(head);
    const chain=n('div',undefined,'fm-compound-grid');chain.append(block(t('Learn from the next comparison','Apprendre de la prochaine comparaison'),focus?focus.decisiveExperiment:row?.decisiveExperiment||row?.nextAction),block(t('Keep the productive means','Conserver les moyens productifs'),focus?focus.productiveMeans:row?.retainedAsset),block(t('Open a different successor','Ouvrir une suite différente'),focus?focus.nextPossibility:row?.successor||row?.possibility));section.append(chain);
    const assets=focus?linkedAssets(state,focus.id):[];
    const grid=n('div',undefined,'fm-means-grid');
    const maturity={proposed:t('Proposed','Proposé'),available:t('Available','Disponible'),tested:t('Tested in recorded scope','Testé dans la portée consignée')};
    const access={'public-reusable':t('Publicly reusable','Réutilisable publiquement'),built:t('Recorded as built','Consigné comme construit'),licensed:t('Recorded as licensed','Consigné comme sous licence'),proposed:t('Access proposed','Accès proposé'),'permission-needed':t('Permission needed','Autorisation à obtenir'),unavailable:t('Access unavailable','Accès indisponible')};
    for(const asset of assets){const card=n('article',undefined,'fm-means-card');card.dataset.assetId=asset.id;card.append(n('p',t('LINKED PORTFOLIO RECORD','ÉLÉMENT LIÉ DU PORTEFEUILLE'),'ft-kicker'),n('h4',asset.title),n('p',(maturity[asset.maturity]||asset.maturity)+' · '+(access[asset.access]||asset.access),'fm-asset-state'),n('p',asset.description),block(t('Reuse boundary','Limites de réemploi'),asset.reuseLimits),button(t('Open this recorded means →','Ouvrir ce moyen consigné →'),'morning-asset-'+asset.id,()=>portfolio.openAsset(asset.id),'ft-text-button'));grid.append(card);}
    if(!focus){for(const signal of terminalEdition.signals.filter(s=>s.toolHref).slice(0,2)){const url=safeInstrumentURL(local(signal.toolHref));if(!url)continue;const card=n('article',undefined,'fm-means-card');card.dataset.toolId=signal.id;card.append(n('p',t('PUBLIC WORKING INSTRUMENT','INSTRUMENT PUBLIC UTILISABLE'),'ft-kicker'),n('h4',local(signal.headline)),n('p',local(signal.retainedAsset)),n('p',local(signal.limits),'fm-reuse-limit'),link(t('Open the instrument →','Ouvrir l’instrument →'),url,'ft-button'));grid.append(card);}}
    else if(!assets.length){const empty=n('div',undefined,'fm-means-card');empty.id='morning-no-linked-means';empty.append(n('h4',t('No productive means linked yet.','Aucun moyen productif lié pour l’instant.')),n('p',t('Record a method, dataset, instrument or permitted access that could help this specific ambition, with its evidence and reuse limits.','Consignez une méthode, des données, un instrument ou un accès autorisé utile à cette ambition précise, avec ses preuves et ses limites de réemploi.')),button(t('Record means in my portfolio →','Consigner des moyens dans mon portefeuille →'),'morning-link-means',()=>portfolio.open(focus.id,'means'),'ft-text-button'));grid.append(empty);}
    const next=n('div',undefined,'fm-inline-actions');next.append(button(t('Discover what comes next →','Découvrir la suite →'),'morning-next-discovery',discoverFromSources,'ft-button ft-primary'));section.append(next);
    section.append(grid,n('p',t('A recorded method, file or right is a candidate for reuse. A fresh comparison must establish whether it improves the next attainable outcome.','Une méthode, un fichier ou un droit consigné peut être réutilisé. Une nouvelle comparaison doit établir s’il améliore le prochain résultat accessible.'),'ft-local-note'));
    const experiments=focus?state.experiments.filter(e=>e.opportunityId===focus.id):[];if(experiments.length){const results=experiments.flatMap(e=>e.results);section.append(n('p',experiments.length+' '+t('frozen comparison(s) · ','comparaison(s) figée(s) · ')+results.length+' '+t('recorded observation(s) for your focus.','observation(s) consignée(s) pour votre priorité.'),'fm-work-receipts'));}
    parent.append(section);
  }

  function refresh() {
    if(!active()||!shown)return;
    const focused=host.contains(doc.activeElement)?doc.activeElement?.id:null;
    const disclosures=[...host.querySelectorAll('details[open]')].map(d=>d.id);
    const state=portfolio.read();if(!state)return;
    const snapshot=getSnapshot();brief=buildMorningBrief({now:Date.now(),feed:snapshot.feed,feedError:!!snapshot.feedError,memory:economy.readMemory(),terminalEdition,economyEdition,portfolio:state});
    const currentSnapshot=snapshot.discoverySnapshot?.feedSha256||null;
    if(discoverySources.size&&selectionSnapshot!==currentSnapshot){discoverySources.clear();selectedObservations.clear();selectionNote=t('The published source snapshot changed. Choose the current evidence before preparing your research.','L’instantané publié a changé. Choisissez les preuves actuelles avant de préparer la recherche.');}
    selectionSnapshot=currentSnapshot;
    const currentUpdates=new Map(brief.updates.map(update=>[update.id,update]));
    for(const id of discoverySources){
      const current=currentUpdates.get(id);
      if(!current){discoverySources.delete(id);selectedObservations.delete(id);selectionNote=t('A previously selected event is outside the current window. Review the remaining selection.','Un événement sélectionné est hors de la période actuelle. Examinez la sélection restante.');}
      else if(selectedObservations.get(id)!==JSON.stringify(current)){
        discoverySources.delete(id);selectedObservations.delete(id);
        selectionNote=t('A selected source observation changed as the history was updated. Review it and select it again; the other selections remain.','Une observation source sélectionnée a changé avec la mise à jour de l’historique. Examinez-la et sélectionnez-la de nouveau; les autres choix restent conservés.');
      }
    }
    host.dataset.feedState=feedState();host.dataset.historyState=historyState();host.dataset.state=host.dataset.feedState;
    const focus=state.opportunities.find(o=>o.id===state.focusOpportunityId)||null;
    const opening=brief.openings.find(o=>o.constructionId)||brief.openings[0];const row=catalogRow(opening)||economyEdition.constructions[0];
    host.replaceChildren();const header=n('header',undefined,'fm-header');const copy=n('div');copy.append(n('p',t('THE MORNING BRIEF','LE BRIEF DU JOUR'),'ft-kicker'),n('h3',t('Your frontier, today.','Votre frontière, aujourd’hui.')));
    copy.append(button(brief.updates.length+' '+t('dated source entries · See changes','éléments sources datés · Voir les changements'),'morning-see-changes',()=>moveFocus(by('morning-updates-title')),'ft-text-button fm-pulse'));
    const tools=n('div',undefined,'fm-header-tools');tools.append(button(t('Choose my focus','Choisir ma priorité'),'morning-personalize',()=>moveFocus(by('morning-focus')),'ft-text-button'),button(t('Download brief ↓','Télécharger le brief ↓'),'morning-export',download,'ft-text-button'));header.append(copy,tools);host.append(header);
    const top=n('div',undefined,'fm-top-grid');renderLead(top,state,focus,row);renderUpdates(top);host.append(top);
    const passport=n('div');passport.id='morning-release-passport';mountReleasePassport(passport,lang);host.append(passport);
    renderOpenings(host);renderFocus(host,state,focus);renderMeans(host,state,focus,row);
    const message=n('p',undefined,'fm-status');message.id='morning-status';message.setAttribute('role','status');host.append(message);
    paintDiscoverySelection();
    for(const id of disclosures){const el=by(id);if(el)el.open=true;}if(focused)by(focused)?.focus({preventScroll:true});
  }
  window.addEventListener('frontier:portfolio-change',()=>refresh());
  window.addEventListener('frontier:member-lock',()=>{brief=null;focusDraft=null;selectionSnapshot=null;selectionNote='';discoverySources.clear();selectedObservations.clear();host.replaceChildren();host.hidden=true;});
  host.classList.add('fm-host');host.hidden=true;
  return {refresh,show(value){shown=value;host.hidden=!value;if(value)refresh();}};
}
