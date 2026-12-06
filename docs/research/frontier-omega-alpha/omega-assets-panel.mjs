/* SPDX-License-Identifier: Apache-2.0 */
export function setupOmegaAssets(member, language, transport) {
  const workspace = member.querySelector('#economic-workspace');
  if (!workspace) return ()=>{};
  const fr = language === 'fr';
  const t = (en, french) => fr ? french : en;
  const make = (tag, value, style) => {
    const element = member.ownerDocument.createElement(tag);
    if (value) element.textContent = value;
    if (style) element.className = style;
    return element;
  };
  const panel = make('section',null,'goal-result economic-studio');
  panel.id = 'my-productive-universe';
  panel.setAttribute('aria-labelledby','productive-universe-title');
  const title = make('h3',t('Certified Ω Assets','Actifs Ω certifiés'));
  title.id = 'productive-universe-title';
  const note = make('p',t('Connect your scoped local HARNESS session to see what your Ω Assets can do together.',
    'Jumelez votre session HARNESS locale pour découvrir ce que vos actifs Ω peuvent accomplir ensemble.'));
  const form = make('form',null,'goal-form');
  const label = make('label',t('Capability you need','Capacité recherchée'));
  const field = make('input');
  field.id = 'productive-capability'; label.htmlFor = field.id;
  field.pattern = '[A-Za-z0-9][A-Za-z0-9_.:\\-]{0,63}'; field.required = true; field.maxLength = 64;
  const find = make('button',t('Find authorized capabilities','Trouver des capacités autorisées'),'entry-button');
  find.type = 'submit'; form.append(label,field,find);
  const status = make('p',null,'entry-status'); status.setAttribute('role','status');
  const list = make('ul',null,'economic-return');
  const ownedSection = make('section');
  const owned = make('ul',null,'economic-return');
  ownedSection.append(make('h4',t('My Ω Assets and rights','Mes actifs Ω et mes droits')),owned);
  const serviceSection = make('section');
  const services = make('ul',null,'economic-return');
  serviceSection.append(make('h4',t('My service periods','Mes périodes de service')),services);
  ownedSection.hidden = serviceSection.hidden = true;
  const portfolioButton = make('button',t('Open my certified portfolio','Ouvrir mon portefeuille certifié'),'entry-button');
  portfolioButton.type = 'button';
  const portfolio = make('section'); portfolio.hidden = true;
  panel.append(title,note,portfolioButton,form,status,portfolio,list,ownedSection,serviceSection);
  const introduction = workspace.querySelector('.portfolio-intro');
  if (introduction) introduction.after(panel);
  else workspace.prepend(panel);
  let generation = 0, waiting = false, leaseTimer;
  const active = () => !member.hidden && transport.available();
  function clear() {
    generation++; waiting = false; status.textContent = '';
    for (const current of [list,owned,services,portfolio]) current.replaceChildren();
    portfolio.hidden = ownedSection.hidden = serviceSection.hidden = true;
  }
  function refresh() {
    clearTimeout(leaseTimer);
    form.hidden = !active(); note.hidden = active();
    portfolioButton.hidden = !active() || !transport.portfolioAvailable?.();
    if (!active()) clear();
    else leaseTimer=setTimeout(refresh, Math.max(0,transport.deadline()-Date.now()));
    find.disabled = portfolioButton.disabled = waiting;
  }
  window.addEventListener('frontier:member-lock',()=>{clear();refresh();});
  window.addEventListener('frontier:member-view',refresh);

  function show(graph) {
    if (!Array.isArray(graph.operating_dependencies) || !Array.isArray(graph.blocked)
      || !/^(0|[1-9][0-9]{0,18})$/.test(graph.height)) throw Error('Invalid certified graph');
    list.replaceChildren();
    for (const record of graph.operating_dependencies) {
      const item = make('li');
      const name = make('strong',`${t('Contract','Contrat')} ${record.contract}`);
      item.append(name,make('p',record.asset),make('p',`${t('Required assets','Actifs requis')} · ${record.requires.length}`));
      if (record.wallet_action === true && graph.candidate_assets.includes(record.asset)) {
        const operate = make('button',t('Review operation in SOVEREIGN Wallet','Examiner dans le portefeuille SOVEREIGN'),'entry-button');
        operate.type = 'button';
        operate.addEventListener('click',async()=>{
          if (!active() || operate.disabled) return;
          const epoch=generation; operate.disabled=true;
          try {
            await transport.operate(record.contract,graph.root);
            if(active() && epoch===generation) status.textContent=t('Unsigned operation delivered to Companion proposals. Review it in your wallet.',
              'Opération non signée déposée dans les propositions du compagnon. Relisez-la dans votre portefeuille.');
          } catch {
            if(active() && epoch===generation) status.textContent=t('The current rights or local scope refuse this operation.',
              'Les droits actuels ou la portée locale refusent cette opération.');
          } finally { operate.disabled=false; }
        });
        item.append(operate);
      }
      list.append(item);
    }
    for (const record of graph.blocked) {
      const missing = [...record.controls.map(reason=>({
        'operating-right':t('operating permission','autorisation d’utilisation'),
        'qualified-evidence':t('qualification evidence','preuve de qualification'),
        'artifact-availability':t('available implementation','mise en œuvre disponible'),
      })[reason] ?? reason),...record.missing_means];
      const item=make('li');
      item.append(make('strong',t('Blocked capability','Capacité bloquée')),make('p',record.asset));
      if(missing.length) item.append(make('p',missing.join(', ')));
      if(record.dependencies.length) item.append(make('p',`${t('Unavailable dependencies','Dépendances indisponibles')} · ${record.dependencies.length}`));
      list.append(item);
    }
    owned.replaceChildren();
    services.replaceChildren();
    for (const record of graph.asset_records ?? []) {
      const item=make('li');
      item.append(make('strong',`${t('Contract','Contrat')} ${record.contract}`),make('p',record.identity));
      if (record.owner) item.append(make('p',t('You own this record.','Ce registre vous appartient.')));
      item.append(make('p',record.operating_right?t('Operating right verified.','Droit d’exploitation vérifié.'):
        t('Current operating right unavailable.','Droit d’exploitation actuellement indisponible.')));
      if (record.rights.length) item.append(make('p',record.rights.map(right=>({operate:t('Operate','Exploiter'),modify:t('Modify','Modifier'),
        reproduce:t('Reproduce','Reproduire'),distribute:t('Distribute','Distribuer')})[right]).filter(Boolean).join(', ')));
      owned.append(item);
    }
    for (const job of graph.service_jobs ?? []) {
      const item=make('li');
      item.append(make('strong',job.id),make('p',`${t('Certified operations','Opérations certifiées')} · ${job.used}`),
        make('p',`${graph.financial
          ? t('Escrow, paid, refunded (native base units)','Sous séquestre, payé, remboursé (unités natives de base)')
          : t('Escrow, paid, refunded (test units)','Sous séquestre, payé, remboursé (unités d’essai)')} · ${job.escrow} / ${job.paid} / ${job.refunded}`));
      if (job.wallet_action === true && transport.meterAvailable()) {
        const button=make('button',t('Review metered operation in wallet','Examiner l’opération facturée dans le portefeuille'),'entry-button');
        button.type='button';
        button.addEventListener('click',async()=>{
          if(!active() || button.disabled)return;
          const epoch=generation;button.disabled=true;
          try {
            await transport.meter(job.id,graph.root);
            if(active()&&epoch===generation)status.textContent=t('Unsigned metered operation delivered to Companion proposals.',
              'Opération facturée non signée déposée dans les propositions du compagnon.');
          }catch{
            if(active()&&epoch===generation)status.textContent=t('The certified period or paired scope refused the request.',
              'La période certifiée ou la portée du jumelage a refusé cette demande.');
          }finally{button.disabled=false;}
        });
        item.append(button);
      }
      services.append(item);
    }
    ownedSection.hidden = !owned.childElementCount;
    serviceSection.hidden = !services.childElementCount;
    status.textContent=graph.unobserved_goal?t('No enrolled asset provides this capability.','Aucun actif inscrit ne fournit cette capacité.'):
      `${t('Verified height','Hauteur vérifiée')} ${graph.height} · ${graph.candidate_assets.length} ${t('usable assets','actifs utilisables')}`;
  }
  function action(label, run) {
    const button = make('button',label,'entry-button');
    button.type = 'button';
    button.addEventListener('click',async()=>{
      if (!active() || button.disabled) return;
      const epoch = generation;
      button.disabled = true;
      try {
        const result = await run();
        if (active() && epoch === generation) {
          if (result?.document) {
            const url = URL.createObjectURL(new Blob([result.document],{type:'application/json'}));
            const download = make('a');
            download.href = url; download.download = 'omega-asset-state-proof.json';
            download.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
            status.textContent = t('Portable proof exported. Verify it against an independently obtained state root.',
              'Preuve portable exportée. Vérifiez-la à partir d’une racine d’état obtenue de façon indépendante.');
          } else if (result?.inbox) status.textContent = t('Unsigned proposal delivered to SOVEREIGN Wallet.',
            'Proposition non signée transmise au portefeuille SOVEREIGN.');
        }
      } catch {
        if (active() && epoch === generation) status.textContent = t('The current certified state or pairing scope refused this request.',
          'L’état certifié actuel ou la portée du jumelage a refusé cette demande.');
      } finally { button.disabled = false; }
    });
    return button;
  }
  function group(label) {
    const section = make('section',null,'economic-studio');
    section.append(make('h4',label));
    const items = make('ul',null,'economic-return');
    section.append(items); portfolio.append(section);
    return items;
  }
  function serviceDecision(job, operation, root) {
    const form = make('form',null,'service-decision');
    const label = make('label',operation === 'review' ? t('Verdict commitment','Engagement du verdict')
      : t('Challenge commitment','Engagement de la contestation'));
    const field = make('input');
    field.required = true; field.maxLength = 193; field.pattern = '[a-f0-9]{96}:[a-f0-9]{96}';
    field.autocomplete = 'off'; field.spellcheck = false;
    label.append(field); form.append(label);
    const choice = make('select');
    if (operation === 'review') {
      const verdict = make('label',t('Decision','Décision'));
      choice.append(new Option(t('Reject','Rejeter'),'rejected'),new Option(t('Approve','Approuver'),'approved'));
      verdict.append(choice); form.append(verdict);
    }
    const button = make('button',t('Review in SOVEREIGN Wallet','Examiner dans le portefeuille SOVEREIGN'),'entry-button');
    button.type = 'submit'; form.append(button);
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if (!active() || button.disabled) return;
      const epoch = generation;
      button.disabled = true;
      try {
        const decision = operation === 'review' ? {verdict:field.value,approve:choice.value === 'approved'} : {challenge:field.value};
        const result = await transport.manage(job.id,operation,root,decision);
        if (active() && epoch === generation && result?.inbox) status.textContent = t(
          'Unsigned decision ready for wallet review.','Décision non signée prête à être relue dans le portefeuille.');
      } catch {
        if (active() && epoch === generation) status.textContent = t(
          'The certified state or your role refused this decision.','L’état certifié ou votre rôle a refusé cette décision.');
      } finally { button.disabled = false; }
    });
    const detail = make('details');
    detail.append(make('summary',operation === 'review' ? t('Review submitted evidence','Vérifier la preuve soumise')
      : t('Dispute this service period','Contester cette période de service')),form);
    return detail;
  }
  function renderPortfolio(value) {
    if (value.schema !== 'sovereign.omega-portfolio.v1' || !Array.isArray(value.assets)
      || !Array.isArray(value.services) || !/^(0|[1-9][0-9]{0,18})$/.test(value.height)) throw Error('Invalid portfolio');
    portfolio.replaceChildren();
    const intelligence = make('a',t('My Intelligence','Mon intelligence')); intelligence.href = '#my-intelligence';
    const help = make('p',t('Wallet actions appear under Send → Compute applications → Companion proposals.',
      'Les opérations sont sous Envoyer → Applications Compute → Propositions du compagnon.'));
    portfolio.append(make('p',`${t('Verified native height','Hauteur native vérifiée')} ${value.height} · ${value.account}`),intelligence,help);
    const assets = group(t('My Ω Assets','Mes actifs Ω'));
    const rights = group(t('My Rights and Licences','Mes droits et licences'));
    const enterprises = group(t('My Enterprises and Missions','Mes entreprises et missions'));
    const returns = group(t('My Economic Returns','Mes résultats économiques'));
    const next = group(t('My Next Frontier','Ma prochaine frontière'));
    const financial = Object.hasOwn(value,'page_base_units');
    const amounts = financial ? value.page_base_units : value.page_test_units;
    for (const asset of value.assets) {
      const item = make('li');
      const qualified = asset.qualification === 'exact-settled-job' ? t('Certified qualification Job','Mandat de qualification certifié')
        : asset.qualification === 'invalidated' ? t('Qualification invalidated','Qualification invalidée')
        : t('Qualification unestablished','Qualification non établie');
      const detail = make('details');
      detail.append(make('summary',t('Certified identifiers','Identifiants certifiés')),make('p',asset.identity),
        make('p',asset.implementation));
      if (asset.qualification_job) detail.append(make('p',`${t('Qualification Job','Mandat de qualification')} · ${asset.qualification_job}`));
      if (asset.predecessor) detail.append(make('p',`${t('Predecessor','Prédécesseur')} · ${asset.predecessor}`));
      item.append(make('strong',`${asset.type} · ${asset.version}`),make('p',qualified),detail,
        action(t('Export portable state proof','Exporter la preuve d’état portable'),()=>transport.proof(asset.contract)));
      assets.append(item);
      const grant = make('li');
      grant.append(make('strong',`${t('Contract','Contrat')} ${asset.contract}`),make('p',asset.owner
        ? t('You own the registered record.','Vous détenez le registre inscrit.')
        : t('This record is owned by another account.','Ce registre appartient à un autre compte.')));
      if (asset.licence) {
        const terms = {operate:t('Operate','Exploiter'),modify:t('Modify','Modifier'),reproduce:t('Reproduce','Reproduire'),
          distribute:t('Distribute','Distribuer')};
        grant.append(make('p',`${asset.licence.rights.map(right=>terms[right]).join(', ')} · ${t('expires at height','expire à la hauteur')} ${asset.licence.expires}`));
      }
      if (asset.quote) {
        const offer = asset.quote;
        const application = Object.hasOwn(offer,'payment_contract') || Object.hasOwn(offer,'payment_lot');
        const exact = value => typeof value === 'string' && /^(0|[1-9][0-9]{0,18})$/.test(value);
        const valid = exact(offer.amount) && exact(offer.deadline) && typeof offer.commitment === 'string'
          && /^[a-f0-9]{96}:[a-f0-9]{96}$/.test(offer.commitment)
          && (!application || (exact(offer.payment_contract) && offer.payment_contract !== '0' && exact(offer.payment_lot)));
        if (valid) {
          const unit = application
            ? t(`application units (contract ${offer.payment_contract}, lot ${offer.payment_lot})`,
                `unités applicatives (contrat ${offer.payment_contract}, lot ${offer.payment_lot})`)
            : financial ? t('native base units','unités natives de base') : t('native test units','unités natives d’essai');
          grant.append(make('p',`${t('Licence price','Prix de la licence')} · ${offer.amount} ${unit}`),
            make('p',`${t('Offer ends at height','Offre jusqu’à la hauteur')} ${offer.deadline}`),
            make('p',t('The wallet shows the separate native network fee before signing.',
              'Le portefeuille affiche les frais réseau en unités natives avant la signature.')),
            action(t('Review this licence in wallet','Examiner cette licence dans le portefeuille'),
              ()=>transport.acquire(asset.contract,offer.commitment)));
        } else {
          grant.append(make('p',t('The payment terms could not be verified. Refresh the certified portfolio.',
            'Les modalités de paiement n’ont pu être vérifiées. Actualisez le portefeuille certifié.')));
        }
      }
      rights.append(grant);
      const possibility = make('li');
      possibility.append(make('strong',asset.type),make('p',asset.capabilities.join(', ')));
      const requirements = asset.requirements.join(', ');
      if (requirements) possibility.append(make('p',`${t('Requires','Exige')} · ${requirements}`));
      possibility.append(make('p',asset.resolved === null
        ? t('Current rights, evidence or dependencies block this capability.','Les droits, preuves ou dépendances bloquent cette capacité.')
        : `${t('Available with verified dependencies','Disponible avec dépendances vérifiées')} · ${asset.resolved.length}`));
      next.append(possibility);
    }
    const phases = {open:t('Open','Ouvert'),submitted:t('Submitted','Soumis'),approved:t('Approved','Approuvé'),
      rejected:t('Rejected','Rejeté'),disputed:t('Disputed','Contesté'),accepted:t('Accepted','Accepté'),
      settled:t('Settled','Réglé'),refunded:t('Refunded','Remboursé')};
    const management = {submit:t('Review evidence submission','Relire le dépôt de preuve'),
      accept:t('Review acceptance','Relire l’acceptation'),settle:t('Review settlement','Relire le règlement'),
      cancel:t('Review cancellation','Relire l’annulation'),refund:t('Review refund','Relire le remboursement')};
    for (const job of value.services) {
      const item = make('li');
      item.append(make('strong',job.id),make('p',`${t('Contract','Contrat')} ${job.contract} · ${phases[job.phase] ?? job.phase}`),
        make('p',`${t('Certified operations','Opérations certifiées')} · ${job.used}`));
      if (job.operation_ready && transport.meterAvailable()) {
        item.append(action(t('Review metered operation in wallet','Examiner l’opération facturée dans le portefeuille'),
          ()=>transport.meter(job.id,value.root)));
      }
      if (transport.enterpriseAvailable?.()) {
        for (const operation of job.actions ?? []) {
          if (management[operation]) item.append(action(management[operation],()=>transport.manage(job.id,operation,value.root)));
          else if (transport.managementDecisions?.() && (operation === 'review' || operation === 'dispute')) {
            item.append(serviceDecision(job,operation,value.root));
          }
        }
      }
      enterprises.append(item);
    }
    const labels = {earned:t('Received','Reçu'),paid:t('Paid','Versé'),refunded:t('Refunded','Remboursé'),
      escrowed:t('Held in escrow','Sous séquestre')};
    for (const [name,label] of Object.entries(labels)) {
      returns.append(make('li',`${label} · ${amounts[name]} ${financial
        ? t('native base units on this page','unités natives de base sur cette page')
        : t('test units on this page','unités d’essai sur cette page')}`));
    }
    if (!value.assets.length) assets.append(make('li',t('No enrolled assets on this page.','Aucun actif inscrit sur cette page.')));
    if (!value.services.length) enterprises.append(make('li',t('No certified service periods on this page.','Aucune période de service certifiée sur cette page.')));
    const anchored = (after,serviceAfter)=>openPortfolio(after,serviceAfter,value);
    if (value.next_service && transport.enterpriseAvailable?.()) {
      portfolio.append(action(t('Next service periods','Périodes de service suivantes'),()=>anchored(value.page_after,value.next_service)));
    }
    if (value.service_after && transport.enterpriseAvailable?.()) {
      portfolio.append(action(t('First service periods','Premières périodes de service'),()=>anchored(value.page_after,'')));
    }
    if (value.next_after !== null) portfolio.append(action(t('Next asset page','Page d’actifs suivante'),()=>anchored(value.next_after,'')));
    if (value.page_after !== '0') portfolio.append(action(t('First asset page','Première page d’actifs'),()=>openPortfolio('0')));
    if (transport.planningAvailable?.() || (transport.missions?.() ?? []).length) renderMissions();
    portfolio.hidden = false;
    status.textContent = t('Certified portfolio loaded.','Portefeuille certifié chargé.');
  }
  function renderMissions() {
    const rows = group(t('My authorized missions','Mes missions autorisées'));
    const missions = make('li');
    const missionList = make('ul');
    missions.append(missionList);
    rows.append(missions);
    if (transport.planningAvailable?.()) {
      const planning = make('li');
      const form = make('form',null,'goal-form');
      const field = make('textarea');
      const label = make('label',t('What should this mission achieve?','Que doit accomplir cette mission?'));
      field.id = 'omega-enterprise-objective'; label.htmlFor = field.id; field.required = true; field.maxLength = 500;
      const button = make('button',t('Draft a plan for wallet review','Préparer un plan à relire dans le portefeuille'),'entry-button');
      const message = make('p');
      message.setAttribute('role','status'); button.type = 'submit';
      form.append(label,field,button,message);
      planning.append(form,action(t('Refresh signed missions','Actualiser les missions signées'),async()=>{
        const epoch = generation, result = await transport.listMissions();
        if (active() && epoch === generation) showMissions(result.missions);
      }));
      rows.prepend(planning);
      form.addEventListener('submit',async event=>{
        event.preventDefault();
        if (!active() || button.disabled) return;
        const epoch = generation; button.disabled = true;
        try {
          await transport.draft(field.value);
          if (active() && epoch === generation) message.textContent = t(
            'Draft sent to Agent mandate → Check companion drafts in SOVEREIGN Wallet.',
            'Brouillon déposé dans Mandat d’agent → Consulter les brouillons du compagnon du portefeuille SOVEREIGN.');
        } catch {
          if (active() && epoch === generation) message.textContent = t('The planner could not produce an enrolled plan.',
            'Le planificateur n’a pas pu produire de plan compatible avec les actions inscrites.');
        } finally { button.disabled = false; }
      });
    }
    const states = {waiting:t('Waiting','En attente'),pending:t('Awaiting wallet decision','En attente du portefeuille'),
      'external-ready':t('Ready for the enrolled supplier','Prêt pour le fournisseur inscrit'),
      'awaiting-certified-outcome':t('Awaiting certified outcome','En attente du résultat certifié'),
      complete:t('Complete','Terminé'),reverted:t('Reverted','Annulé par le registre'),
      'waiting-for-prerequisite':t('Awaiting prerequisite','En attente d’un prérequis')};
    function showMissions(values) {
      if (!Array.isArray(values)) throw Error('Invalid mission list');
      missionList.replaceChildren();
      for (const mission of values) {
      if (!/^[a-f0-9]{96}:[a-f0-9]{96}$/.test(mission)) continue;
      const row = make('li'), summary = make('ul'), observed = make('p');
      observed.setAttribute('aria-live','polite');
      const advance = action(t('Advance authorized mission','Poursuivre la mission autorisée'),async()=>{
        const epoch = generation;
        const result = await transport.mission(mission,true);
        if (active() && epoch === generation) {
          observed.textContent = states[result.status] ?? result.status;
          if (result.status === 'complete') advance.hidden = true;
        }
        return result;
      });
      advance.hidden = true;
      row.append(make('strong',mission),observed,summary,
        action(t('Read mission progress','Consulter la progression'),async()=>{
          const epoch = generation;
          const current = await transport.mission(mission,false);
          if (!active() || epoch !== generation) return;
          summary.replaceChildren(...current.steps.map(step=>make('li',`${step.id} · ${states[step.status] ?? step.status}`)));
          observed.textContent = current.revoked ? t('Revoked','Révoqué') : '';
          advance.hidden = current.revoked || current.steps.every(step=>step.status === 'complete');
        }),advance);
        missionList.append(row);
      }
    }
    showMissions(transport.missions?.() ?? []);
  }
  async function openPortfolio(after,serviceAfter='',anchor=null) {
    const epoch = ++generation;
    try {
      const value = anchor && transport.enterpriseAvailable?.()
        ? await transport.portfolioPage(after,serviceAfter,anchor.root,anchor.catalogue_commitment)
        : await transport.portfolio(after);
      if (active() && epoch === generation) renderPortfolio(value);
    } catch {
      if (active() && epoch === generation) status.textContent=t('Portfolio unavailable or changed. Reopen the certified portfolio.',
        'Portefeuille indisponible ou modifié. Rouvrez le portefeuille certifié.');
    }
  }
  portfolioButton.addEventListener('click',async()=>{
    if (!active() || waiting) return;
    waiting = true; refresh();
    try { await openPortfolio('0'); }
    catch { if (active()) status.textContent = t('The paired verifier could not load your portfolio.',
      'Le vérificateur jumelé n’a pas pu charger votre portefeuille.'); }
    finally { waiting = false; refresh(); }
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (!active() || waiting) return;
    const epoch=++generation; waiting=true; refresh();
    try { const graph=await transport.discover(field.value.trim()); if(active() && epoch===generation) show(graph); }
    catch { if(active() && epoch===generation) status.textContent=t('The paired verifier could not load the current catalogue.',
      'Le vérificateur jumelé n’a pas pu charger le catalogue actuel.'); }
    finally { if (epoch===generation) { waiting=false; refresh(); } }
  });
  refresh();
  return refresh;
}
