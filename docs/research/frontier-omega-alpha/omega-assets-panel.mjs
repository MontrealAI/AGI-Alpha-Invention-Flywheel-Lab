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
  const title = make('h3',t('My Productive Universe','Mon univers productif'));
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
  panel.append(title,note,form,status,list,ownedSection,serviceSection); workspace.prepend(panel);
  let generation = 0, waiting = false, leaseTimer;
  const active = () => !member.hidden && transport.available();
  function clear() {
    generation++; waiting = false; status.textContent = '';
    for (const current of [list,owned,services]) current.replaceChildren();
    ownedSection.hidden = serviceSection.hidden = true;
  }
  function refresh() {
    clearTimeout(leaseTimer);
    form.hidden = !active(); note.hidden = active();
    if (!active()) clear();
    else leaseTimer=setTimeout(refresh, Math.max(0,transport.deadline()-Date.now()));
    find.disabled = waiting;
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
            await transport.operate(record.contract);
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
        make('p',`${t('Escrow, paid, refunded (test units)','Sous séquestre, payé, remboursé (unités d’essai)')} · ${job.escrow} / ${job.paid} / ${job.refunded}`));
      if (job.wallet_action === true && transport.meterAvailable()) {
        const button=make('button',t('Review metered operation in wallet','Examiner l’opération facturée dans le portefeuille'),'entry-button');
        button.type='button';
        button.addEventListener('click',async()=>{
          if(!active() || button.disabled)return;
          const epoch=generation;button.disabled=true;
          try {
            await transport.meter(job.id);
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
