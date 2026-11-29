/* SPDX-License-Identifier: Apache-2.0 */
(function () {
  'use strict';
  const data = globalThis.CAPACITY_GENESIS_DATA, core = globalThis.CapacityGenesis;
  const fr = document.documentElement.lang === 'fr', $ = id => document.getElementById(id);
  const number = v => new Intl.NumberFormat(fr ? 'fr-CA' : 'en-CA', {minimumFractionDigits: 2, maximumFractionDigits: 2}).format(v);
  const words = fr ? {
    single: 'La limite numérique DC à ce raccordement est de 774,04 MW supplémentaires. Le certificat dual couvre toute répartition autorisée de la production dans ce modèle.',
    pair: '206,56 MW de consommation utile au raccordement 80 permettent 1 062,83 MW à la cible : 288,80 MW de plus que la limite DC du raccordement seul. Les deux charges doivent fonctionner ensemble.',
    relocation: 'Si l’emplacement est libre, le raccordement 20 atteint 1 319,11 MW, soit toute la marge de génération DC. Cette alternative est supérieure au total de la paire. Aucun besoin de rester au raccordement 82 n’est supposé établi.',
    target: 'Charge cible supplémentaire', moved: 'Charge à l’emplacement alternatif', caption: 'MODÈLE DC · NŒUD ',
    verified: 'Vérification réussie : les trois témoins DC respectent les contraintes, les conditions duales et les écarts numériques déclarés.',
    ac: 'Vérification réussie : les quatre témoins AC respectent les bilans, les limites de tension, de génération et de flux. Leur optimalité globale reste non démontrée.',
    error: 'Vérification refusée : ',
    dependency: 'Sans la charge complémentaire, la cible demandée dépasse de 288,80 MW la borne supérieure DC du raccordement 82 seul. Une autre répartition de la génération ne peut combler cet écart dans ce modèle. Une perte du complément exige un autre arrangement ou une réduction de charge.',
    ready: 'Les vérifications DC et AC ont réussi. Votre export contiendra le modèle, les témoins, les résultats et votre jugement.',
    saved: 'Possibilité et preuves exportées. Aucun fichier n’a été téléversé.',
    brief: 'Mandat de la prochaine découverte exporté.',
    recordScope: 'Possibilité issue d’un modèle de recherche; aucune capacité de raccordement, propriété foncière ou rentabilité réalisée n’est établie.'
  } : {
    single: 'The numerical DC limit at this connection is 774.04 MW of additional load. The dual certificate covers every permitted generator dispatch in the stated model.',
    pair: '206.56 MW of useful consumption at connection 80 enables 1,062.83 MW at the target: 288.80 MW above its single-connection DC limit. Both loads must operate together.',
    relocation: 'With location freedom, connection 20 reaches 1,319.11 MW, the entire DC generation headroom. This alternative exceeds the pair’s total. A requirement to stay at connection 82 has not been established.',
    target: 'Additional target load', moved: 'Load at the alternative location', caption: 'DC MODEL · BUS ',
    verified: 'Verification passed: all three DC witnesses satisfy the constraints, dual conditions and declared numerical gaps.',
    ac: 'Verification passed: all four AC witnesses satisfy power balance, voltage, generation and branch-flow limits. Global optimality remains unproved.',
    error: 'Verification refused: ',
    dependency: 'Without the companion, the requested target exceeds the single-site DC upper bound by 288.80 MW. Redispatch cannot close that gap in this model. Losing the companion requires another arrangement or target curtailment.',
    ready: 'DC and AC checks passed. Your export will contain the model, witnesses, computed checks and your judgment.',
    saved: 'Opportunity and evidence exported. No files were uploaded.',
    brief: 'Next discovery brief exported.',
    recordScope: 'Opportunity in a research model; no interconnection capacity, land ownership or realized financial return is established.'
  };
  let mode = 'single', dcChecks = null, acChecks = null, current = null;
  function status(id, message, failed = false) { $(id).textContent = message; $(id).classList.toggle('failed', failed); }
  function eligible() { $('save-opportunity').disabled = !(dcChecks && acChecks); if (dcChecks && acChecks) status('retention-status', words.ready); }
  function graphic(result) {
    const svg = $('network'); for (const child of [...svg.children]) if (!['title', 'desc'].includes(child.tagName.toLowerCase())) child.remove();
    const buses = data.model.buses, lon = buses.map(b => b.longitude), lat = buses.map(b => b.latitude);
    if (![...lon, ...lat].every(Number.isFinite)) throw Error('Invalid plot coordinates');
    const minX = Math.min(...lon), maxX = Math.max(...lon), minY = Math.min(...lat), maxY = Math.max(...lat);
    const point = b => [28 + 544 * (b.longitude - minX) / (maxX - minX || 1), 408 - 376 * (b.latitude - minY) / (maxY - minY || 1)];
    const pos = new Map(buses.map(b => [b.id, point(b)]));
    const el = (tag, attrs) => { const node = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k,v] of Object.entries(attrs)) node.setAttribute(k, String(v)); svg.append(node); return node; };
    for (const flow of result.flows) {
      const a = pos.get(flow.from), b = pos.get(flow.to), ratio = Math.abs(flow.mw) / flow.limitMW;
      el('line', {x1:a[0], y1:a[1], x2:b[0], y2:b[1], stroke:ratio > .99 ? '#d7a970' : '#6c597f', 'stroke-width':ratio > .99 ? 1.7 : .8, opacity:ratio > .99 ? .9 : .37});
    }
    for (const bus of buses) { const p = pos.get(bus.id); el('circle', {cx:p[0],cy:p[1],r:2,fill:'#93809f',opacity:.75}); }
    for (const [id, color, shift] of [[result.targetBus,'#edc983',-12],[result.helperBus,'#bca4f0',21]]) {
      if (!id) continue; const p = pos.get(id); el('circle',{cx:p[0],cy:p[1],r:8,fill:'none',stroke:color,'stroke-width':2}); el('circle',{cx:p[0],cy:p[1],r:4,fill:color});
      const text = el('text',{x:p[0]+13,y:p[1]+shift,fill:color,'font-size':13,'font-family':'system-ui'}); text.textContent = (fr ? 'Nœud ' : 'Bus ') + id;
    }
  }
  function show(next) {
    mode = next;
    try {
      current = core.verify(data, mode);
      $('target-mw').textContent = number(current.targetMW); $('helper-mw').textContent = number(current.helperMW);
      $('target-label').textContent = mode === 'relocation' ? words.moved : words.target;
      $('target-bar-label').textContent = (fr ? 'Raccordement ' : 'Connection ') + current.targetBus;
      $('target-bar-value').textContent = number(current.targetMW) + ' MW'; $('helper-bar-value').textContent = number(current.helperMW) + ' MW';
      const upper = data.certificates.relocation.target_mw;
      $('target-bar').style.width = (100*current.targetMW/upper).toFixed(6)+'%'; $('helper-bar').style.width = (100*current.helperMW/upper).toFixed(6)+'%';
      $('mode-caption').textContent = words.caption + current.targetBus; $('mode-explanation').textContent = words[mode];
      for (const m of ['single','pair','relocation']) $('mode-'+m).setAttribute('aria-pressed', String(m===mode));
      $('verification-details').textContent = JSON.stringify({source:data.source, result:current}, null, 2); graphic(current);
    } catch (err) { current = null; dcChecks = null; acChecks = null; eligible(); status('verification-status',words.error + err.message,true); }
  }
  for (const m of ['single','pair','relocation']) $('mode-'+m).onclick = () => show(m);
  $('verify-discovery').onclick = () => {
    dcChecks = null;
    try { const results = {}; for (const m of ['single','pair','relocation']) results[m] = core.verify(data,m); dcChecks=results; status('verification-status',words.verified); $('verification-details').textContent=JSON.stringify({source:data.source,dc:dcChecks},null,2); }
    catch(err) { status('verification-status',words.error+err.message,true); }
    eligible();
  };
  $('verify-ac').onclick = () => {
    acChecks = null;
    try { const results={}; for(const m of ['single','pair','single_pf095','pair_pf095']) results[m]=core.verifyAC(data,m); acChecks=results; status('ac-status',words.ac); $('verification-details').textContent=JSON.stringify({source:data.source,dc:dcChecks,ac:acChecks},null,2); }
    catch(err) { status('ac-status',words.error+err.message,true); }
    eligible();
  };
  $('test-dependency').onclick = () => {
    try { const single=core.verify(data,'single'), pair=core.verify(data,'pair'); if(pair.targetMW<=single.upperBoundMW+1e-6) throw Error('No certified dependency'); status('dependency-status',words.dependency); }
    catch(err) { status('dependency-status',words.error+err.message,true); }
  };
  function download(name, value, type) { const blob=new Blob([value],{type}); const url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000); }
  $('save-opportunity').onclick = async () => {
    if(!dcChecks || !acChecks)return;
    const judgment = document.querySelector('input[name="judgment"]:checked').value;
    const record = {schema:'frontier/retained-opportunity/v1',name:'CAPACITY GENESIS Ω — Productive complements',language:fr?'fr':'en',scope:words.recordScope,
      selection:{method:'Assistant-guided opportunity selection; conventional finite optimization search; independent verification.',status:'Promising modeled opportunity; exceptional commercial asset not established.',judgment,reason:$('judgment-reason').value},
      retained_asset:{type:'Search constructor, source-derived model, independent verifiers and operating witnesses',rights:'Source-code rights only; no land, power or grid connection rights conveyed.'},
      evidence:data,verification:{dc:dcChecks,ac:acChecks},next_question:'Find a materially stronger productive complement under more representative data and a capable complete alternative; retain or reject through informed judgment.'};
    download('CAPACITY-GENESIS-opportunity.json',JSON.stringify(record,null,2)+'\n','application/json');status('retention-status',words.saved);
  };
  $('save-next-brief').onclick = () => {
    const text = fr ? `# FRONTIER Ω — Prochaine découverte\n\nObjectif : découvrir une possibilité économique exceptionnelle et conserver les moyens de découvrir la suivante.\n\nPoint de départ : CAPACITY GENESIS Ω, modèle public Maryland, source SHA-256 ${data.source.sha256}. Deux charges productives complémentaires permettent davantage de charge à un raccordement précis. Vérifications DC primal–dual et AC disponibles dans le fichier de possibilité conservé.\n\nNe confondez pas cette possibilité avec une capacité réelle approuvée. Le déplacement libre vers un autre nœud est une alternative supérieure dans ce modèle. Aucun besoin de rester sur place n’est établi. Les nœuds sont proches dans le modèle source.\n\nExaminez l’invention concrète, les alternatives complètes et ce qui en ferait une possibilité exceptionnelle. Comparez au moins trois directions sensiblement différentes lorsque le choix doit être renouvelé. Une meilleure découverte peut remplacer cette piste.\n\nExpérience utile : rechercher un cas où le raccordement existant compte réellement, puis tester le bénéfice sur plusieurs périodes et pannes avec les meilleurs moyens conventionnels. Vérifier les données et le rôle de la demande complémentaire. Ne pas imposer production, paiement ou comptabilité complète pour reconnaître la possibilité.\n\nConservez le constructeur, les témoins, la provenance et une leçon d’usage. Aucune transaction, opération réseau ou prise de contact n’est autorisée par ce mandat.\n` : `# FRONTIER Ω — Next discovery\n\nObjective: discover an exceptional economic opportunity and retain the means to discover the next one.\n\nStarting point: CAPACITY GENESIS Ω, public Maryland model, source SHA-256 ${data.source.sha256}. Two complementary productive loads enable more load at a particular connection. DC primal–dual and full AC checks are available in the retained opportunity record.\n\nDo not confuse the modeled opportunity with approved physical capacity. Free relocation to another node is a stronger alternative in this model. No fixed-site need has been established. Selected buses are geographically close in the source.\n\nInspect the concrete invention and capable complete alternatives; judge what could make it exceptional. Compare at least three materially different directions when fresh selection is justified. A better discovery may replace this one.\n\nUseful experiment: find a case where the existing connection materially matters, then test the benefit across time and outages with the strongest conventional means. Check input fidelity and the usefulness of the companion demand. Production, payment and complete costs are not prerequisites for recognizing an opportunity.\n\nRetain the constructor, witnesses, provenance and applicability lesson. This brief authorizes no transaction, grid operation or third-party contact.\n`;
    download(fr?'CAPACITY-GENESIS-prochain-mandat.txt':'CAPACITY-GENESIS-next-discovery.txt',text,'text/plain;charset=utf-8');status('retention-status',words.brief);
  };
  show('single');
})();
