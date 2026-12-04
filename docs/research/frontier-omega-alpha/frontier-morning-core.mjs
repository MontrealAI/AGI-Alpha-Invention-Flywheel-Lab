/* SPDX-License-Identifier: Apache-2.0 */
/**
 * A read-only daily projection of accepted public evidence and an optional open
 * portfolio. The caller verifies feed bytes against the released manifest before
 * supplying them here. This module neither fetches sources nor certifies them.
 * Dates explain the recommendation; a link is not a satisfied thesis condition.
 */
import {FEED_SCHEMA, MAX_FEED_BYTES, validateEdition, sourceAge, safeSourceURL, safeInstrumentURL, localized} from './frontier-terminal-core.mjs';
import {validateEconomyEdition, createSourceMemory, validateSourceMemory, sourceIdentity, revisitMatches} from './frontier-economy-core.mjs';
import {createPortfolio, validatePortfolio, linkedAssets} from './opportunity-portfolio-core.mjs';

export const MORNING_SCHEMA = 'frontier/morning-brief/v1';
export const DAY_MS = 24 * 60 * 60 * 1000;
const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const healthKinds = new Set(['source-unavailable', 'source-recovered']);
const kindOrder = ['version-added', 'source-added', 'metadata-revised', 'watch-intake', 'source-publication', 'source-unavailable', 'source-recovered'];
const fail = field => { throw Error('MORNING_INVALID: ' + field); };
const clone = value => JSON.parse(JSON.stringify(value));
const bilingual = (en, fr) => ({en, fr});
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
function isInstant(value) {
  return typeof value === 'string' && iso.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 19) === value.slice(0, 19);
}
function isDay(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
}
function instant(value, name) {
  const number = typeof value === 'number' ? value : isInstant(value) ? Date.parse(value) : NaN;
  if (!Number.isFinite(number) || !Number.isFinite(new Date(number).getTime())) fail(name);
  return number;
}
function checkedFeed(input, now) {
  if (input === null || input === undefined) return null;
  const raw = JSON.stringify(input);
  if (!raw || new TextEncoder().encode(raw).length > MAX_FEED_BYTES) fail('feed bytes');
  const feed = JSON.parse(raw);
  if (feed.schema !== FEED_SCHEMA || !isInstant(feed.checked_at)
      || !['complete', 'partial', 'unavailable', 'empty'].includes(feed.status) || !Array.isArray(feed.records)
      || sourceAge(feed.checked_at, now) === 'future') fail('feed');
  const ids = new Set();
  for (const row of feed.records) {
    if (!row || typeof row.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:+-]{0,159}$/.test(row.id)
        || ids.has(row.id) || !['available', 'unavailable', 'invalid'].includes(row.source_status)
        || !['current', 'retained', 'missing'].includes(row.metadata_status)
        || !isInstant(row.source_checked_at) || Date.parse(row.source_checked_at) > Date.parse(feed.checked_at)) fail('feed record');
    ids.add(row.id);
    if (row.url != null && !safeSourceURL(row.url)) fail('feed URL');
    if (row.source_version != null && (typeof row.source_version !== 'string' || !row.source_version.trim())) fail('feed version');
    if (row.title != null && (typeof row.title !== 'string' || row.title.length > 2000)) fail('feed title');
    if (row.source_status === 'available' && (!safeSourceURL(row.url) || !row.title
        || row.metadata_status !== 'current' || !isInstant(row.source_fetched_at))) fail('available source');
    if (row.source_status !== 'available' && row.metadata_status === 'current') fail('unavailable metadata');
  }
  return feed;
}
function versionFromURL(url) {
  if (!safeSourceURL(url)) return null;
  const parsed = new URL(url);
  if (parsed.hostname === 'arxiv.org') return parsed.pathname.match(/\/(\d{4}\.\d{4,5}v[1-9]\d*)(?:\.pdf)?\/?$/)?.[1] || null;
  if (parsed.hostname === 'github.com') {
    const tag = parsed.pathname.match(/\/releases\/tag\/([^/]+)\/?$/)?.[1];
    if (tag) { try { return decodeURIComponent(tag); } catch { return tag; } }
  }
  return null;
}
function sourceKey(url, version) {
  const clean = new URL(url); clean.hash = '';
  return JSON.stringify([sourceIdentity(url), version || versionFromURL(url) || clean.href]);
}
function sourceDates(row, kind) {
  const sources = kind === 'construction' ? row.sources : [{...row.source, sourceDate: row.sourceDate}, ...(row.additionalSources || [])];
  return sources.map(source => typeof source === 'string' ? {url: source} : source).map(source => ({
    sourceUrl: source.url, title: source.title || '', publishedAt: source.sourceDate || null,
    precision: isDay(source.sourceDate) ? 'day' : isInstant(source.sourceDate) ? 'second' : null,
  }));
}

/**
 * Window membership is (from, to] for real instants. A source supplying only a
 * calendar date overlaps that UTC day; it cannot establish an exact 24h event.
 * Source check/fetch times never create an update. The first browser baseline
 * may still show a real, separately dated intake into the public watch.
 */
export function buildMorningBrief({now = Date.now(), windowStart, feed: feedInput = null, memory: memoryInput = null,
  terminalEdition: terminalInput, economyEdition: economyInput, portfolio: portfolioInput = null, feedError = false} = {}) {
  const end = instant(now, 'now'), start = instant(windowStart === undefined ? end - DAY_MS : windowStart, 'windowStart');
  if (start >= end || typeof feedError !== 'boolean') fail('window');
  const terminal = clone(validateEdition(clone(terminalInput)));
  const economy = validateEconomyEdition(economyInput, terminal);
  const memory = memoryInput === null ? createSourceMemory() : validateSourceMemory(memoryInput);
  const portfolio = portfolioInput === null ? createPortfolio() : validatePortfolio(portfolioInput);
  const feed = checkedFeed(feedInput, end), focusId = portfolio.focusOpportunityId;
  const focus = portfolio.opportunities.find(row => row.id === focusId) || null;
  const inWindow = value => isInstant(value) && Date.parse(value) > start && Date.parse(value) <= end;
  const dateIssues = [], groups = new Map();
  const publication = (value, precision, sourceUrl) => {
    if (value == null) return null;
    const valid = precision === 'day' ? isDay(value) : precision === 'second' && isInstant(value);
    if (!valid || Date.parse(value) > end) {
      dateIssues.push({sourceUrl, value, reason: valid ? 'future-publication' : 'invalid-publication-date'});
      return null;
    }
    const overlaps = precision === 'day' ? Date.parse(value) <= end && Date.parse(value) + DAY_MS > start : inWindow(value);
    return {value, precision, overlaps, membership: precision === 'day' ? 'day-overlap' : 'exact'};
  };
  const ensure = source => {
    if (!sourceIdentity(source.url)) return null;
    const version = source.version || versionFromURL(source.url), key = sourceKey(source.url, version);
    const created = !groups.has(key);
    if (created) groups.set(key, {
      id: 'update:' + encodeURIComponent(key), sourceIdentity: sourceIdentity(source.url), sourceVersion: version,
      sourceUrl: source.url, title: source.title || source.url, sourceStatus: source.status || 'not-in-watch',
      metadataStatus: source.metadataStatus || null, stateObservedAt: source.observedAt || null,
      stateBasis: source.stateBasis || 'reviewed-editorial', publishedAt: null, publishedPrecision: null,
      publicationInWindow: null, intakeObservedAt: null, observedAt: [], changeIds: [], events: [], evidenceKinds: [],
    });
    const group = groups.get(key);
    if (isInstant(source.observedAt) && Date.parse(source.observedAt) <= end
        && (created || !group.stateObservedAt || Date.parse(source.observedAt) > Date.parse(group.stateObservedAt))) {
      group.stateObservedAt = source.observedAt; group.stateBasis = source.stateBasis;
      group.sourceStatus = source.status; group.metadataStatus = source.metadataStatus || null;
      if (source.title) group.title = source.title;
      if (Object.hasOwn(source, 'publishedAt')) {
        // Initialize retained publication evidence even without a fresh feed.
        // A later correction replaces old metadata rather than leaving an
        // obsolete "published today" event from a rolled-back feed.
        const date = publication(source.publishedAt, isDay(source.publishedAt) ? 'day' : 'second', source.url);
        group.publishedAt = date?.value || null; group.publishedPrecision = date?.precision || null;
        group.publicationInWindow = date?.overlaps ? date.membership : null;
        group.events = group.events.filter(event => event.kind !== 'source-publication' || event.basis !== 'publisher-date');
        if (date?.overlaps) {
          group.events.push({kind: 'source-publication', at: date.value, precision: date.precision, basis: 'publisher-date', approximate: date.precision === 'day'});
          if (!group.evidenceKinds.includes('primary-metadata')) group.evidenceKinds.push('primary-metadata');
        }
      }
    }
    return group;
  };
  const add = (group, event, evidence = 'primary-metadata') => {
    if (!group) return;
    if (!group.events.some(old => old.kind === event.kind && old.at === event.at && old.basis === event.basis && old.changeId === event.changeId)) group.events.push(event);
    if (!group.evidenceKinds.includes(evidence)) group.evidenceKinds.push(evidence);
  };
  const addPublication = (group, value, precision, basis, evidence = 'primary-metadata') => {
    if (!group) return;
    if (basis === 'reviewed-source-date' && group.stateBasis !== 'reviewed-editorial' && group.publishedAt !== null) return;
    const date = publication(value, precision, group.sourceUrl);
    if (!date) return;
    // Prefer the publisher's own timestamp when an editorial day also exists.
    if (group.publishedAt === null || group.publishedPrecision === 'day' && date.precision === 'second') {
      group.publishedAt = date.value; group.publishedPrecision = date.precision;
    }
    if (date.overlaps) {
      group.publicationInWindow = date.membership;
      add(group, {kind: 'source-publication', at: date.value, precision: date.precision, basis, approximate: date.precision === 'day'}, evidence);
    }
  };
  for (const row of feed?.records || []) {
    const group = ensure({url: row.url, version: row.source_version, title: row.title, status: row.source_status,
      metadataStatus: row.metadata_status, observedAt: feed.checked_at, stateBasis: 'published-feed'});
    if (!group) continue;
    if (row.intake_observed_at != null) {
      if (isInstant(row.intake_observed_at) && Date.parse(row.intake_observed_at) <= Date.parse(feed.checked_at)) {
        group.intakeObservedAt = row.intake_observed_at;
        if (inWindow(row.intake_observed_at)) add(group, {kind: 'watch-intake', at: row.intake_observed_at, precision: 'second', basis: 'public-watch-intake'});
      } else dateIssues.push({sourceUrl: row.url, value: row.intake_observed_at, reason: 'invalid-intake-date'});
    }
    addPublication(group, row.source_published_at, row.source_published_precision, 'publisher-date');
  }
  const usableChanges = memory.changes.filter(change => Date.parse(change.observedAt) <= end);
  for (const change of usableChanges) {
    if (!inWindow(change.observedAt)) continue;
    const group = ensure({url: change.sourceUrl, version: change.sourceVersion, title: change.title, status: change.after.status,
      observedAt: change.observedAt, stateBasis: 'local-source-memory', publishedAt: change.after.publishedAt});
    if (!group) continue;
    group.changeIds.push(change.id); group.observedAt.push(change.observedAt);
    add(group, {kind: change.kind, at: change.observedAt, precision: 'second', basis: 'local-observation', changeId: change.id});
    if (group.publishedAt === null) {
      const date = publication(change.after.publishedAt, isDay(change.after.publishedAt) ? 'day' : 'second', change.sourceUrl);
      if (date) { group.publishedAt = date.value; group.publishedPrecision = date.precision; }
    }
  }
  // A retained newer local snapshot can outlive a temporarily older deployment.
  // Preserve its latest source state without claiming the older feed checked it.
  for (const head of memory.sources) if (Date.parse(head.lastSeenAt) <= end) {
    ensure({url: head.url, version: head.version, title: head.title, status: head.status,
      observedAt: head.lastSeenAt, stateBasis: 'local-source-memory', publishedAt: head.publishedAt});
  }
  const catalog = [...economy.constructions.map(row => ({row, kind: 'construction'})), ...terminal.signals.map(row => ({row, kind: 'signal'}))];
  for (const {row, kind} of catalog) for (const source of sourceDates(row, kind)) {
    if (source.publishedAt === null) continue;
    const group = ensure({url: source.sourceUrl, title: source.title});
    addPublication(group, source.publishedAt, source.precision, 'reviewed-source-date', kind === 'signal' ? row.evidence : 'source-reported');
  }
  const updates = [...groups.values()].filter(group => group.events.length).map(group => {
    const availabilityOnly = group.events.every(event => healthKinds.has(event.kind));
    group.events.sort((a, b) => (availabilityOnly ? 0 : kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind)) || Date.parse(b.at) - Date.parse(a.at));
    const first = group.events[0];
    return {...group, kind: first.kind, kinds: [...new Set(group.events.map(event => event.kind))],
      at: first.at, precision: first.precision, basis: [...new Set(group.events.map(event => event.basis))],
      availabilityOnly, conditionEvaluated: false};
  }).sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id));
  const openings = catalog.map(({row, kind}, order) => {
    const dates = sourceDates(row, kind);
    const identities = new Set([...dates.map(source => sourceIdentity(source.sourceUrl)), ...(row.watch || []).map(watch => sourceIdentity(watch.sourceUrl))]);
    const matched = updates.filter(update => identities.has(update.sourceIdentity));
    const recent = matched.some(update => !update.availabilityOnly && update.sourceStatus !== 'invalid');
    const exactTiming = matched.some(update => !update.availabilityOnly && update.sourceStatus !== 'invalid' && update.events.some(event => !healthKinds.has(event.kind) && event.precision === 'second'));
    return {
      id: row.id, kind, constructionId: kind === 'construction' ? row.id : null, signalId: kind === 'signal' ? row.id : null,
      title: kind === 'construction' ? row.title : row.headline, updateIds: matched.map(update => update.id), recent,
      whyNow: recent
        ? exactTiming
          ? bilingual('A linked source has a dated event in this window. Reassess the proposed connector; a source update does not establish that it works.', 'Une source liée présente un événement daté dans cette période. Réexaminer le connecteur proposé; une mise à jour ne démontre pas son fonctionnement.')
          : bilingual('A linked source’s publication day overlaps this window; its exact time is unknown. The proposed connector still requires its decisive test.', 'Le jour de publication d’une source liée chevauche cette période; son heure exacte est inconnue. Le connecteur proposé reste à éprouver par son test décisif.')
        : bilingual('A reviewed research direction, not a claim of a new development in this window.', 'Une direction de recherche examinée, sans affirmation de nouveauté dans cette période.'),
      reported: row.reported || null, possibility: kind === 'construction' ? row.outcome : row.possibility,
      beneficiary: row.beneficiary, missingMeans: row.missingMeans, strongestAlternative: row.strongestAlternative,
      nextAction: kind === 'construction' ? row.decisiveExperiment : row.nextAction,
      capturePath: kind === 'construction' ? row.capturePath : row.captureRoute,
      retainedAsset: row.retainedAsset, successor: kind === 'construction' ? row.successor : null,
      limits: row.limits, evidence: row.evidence, sourceDates: dates, toolHref: row.toolHref || null,
      recommendationBasis: recent ? 'dated-linked-source' : 'editorial-selection', timingPrecision: recent ? exactTiming ? 'second' : 'day-overlap' : null,
      order,
    };
  }).sort((a, b) => Number(b.recent) - Number(a.recent) || a.order - b.order).map(({order, ...row}) => row);
  const revisit = revisitMatches(economy, portfolio, usableChanges).map(match => ({...match,
    inWindow: inWindow(match.observedAt), focused: match.opportunityId !== null && match.opportunityId === focusId,
    scope: match.opportunityId === focusId && focusId !== null ? 'focus' : match.opportunityId !== null ? 'open-portfolio' : 'public-construction',
    availabilityOnly: healthKinds.has(match.kind),
  })).sort((a, b) => Number(b.focused) - Number(a.focused) || Date.parse(b.observedAt) - Date.parse(a.observedAt) || a.id.localeCompare(b.id));
  const actions = [];
  const action = (kind, targetId, fields) => actions.push({id: kind + ':' + targetId, kind, targetId,
    constructionId: null, signalId: null, opportunityId: null, experimentId: null, updateIds: [], ...fields});
  if (focus) {
    const matches = revisit.filter(match => match.focused);
    if (matches.length) action('revisit', focus.id, {opportunityId: focus.id, matchIds: matches.map(match => match.id),
      updateIds: updates.filter(update => update.changeIds.some(id => matches.some(match => match.changeId === id))).map(update => update.id),
      reason: 'focused-source-link', nextAction: bilingual('Reassess the linked source change against your recorded ambition and strongest alternative.', 'Réexaminer la source liée au regard de votre ambition enregistrée et de la meilleure solution de rechange.')});
    const plan = [...portfolio.experiments].reverse().find(item => item.opportunityId === focus.id
      && item.opportunityRevision === focus.revision && !item.results.length);
    if (plan) action('experiment', plan.id, {opportunityId: focus.id, experimentId: plan.id,
      opportunityRevision: plan.opportunityRevision, reason: 'existing-frozen-plan', nextAction: plan.protocol});
    else action('prepare-experiment', focus.id, {opportunityId: focus.id,
      reason: 'explicitly-focused-ambition', nextAction: focus.decisiveExperiment || bilingual(
        'Define a decisive comparison for the chosen outcome and its strongest complete alternative.',
        'Définir une comparaison décisive pour le résultat choisi et sa meilleure solution de rechange complète.')});
  }
  const lead = openings.find(row => row.kind === 'construction' && row.recent)
    || openings.find(row => row.kind === 'construction') || openings[0];
  if (lead) action(lead.kind === 'construction' ? 'inspect-construction' : 'inspect-signal', lead.id,
    {constructionId: lead.constructionId, signalId: lead.signalId, updateIds: lead.updateIds, reason: lead.recommendationBasis, nextAction: lead.nextAction});
  const matchedIds = new Set(openings.flatMap(row => row.updateIds));
  for (const update of updates.filter(row => !row.availabilityOnly && !matchedIds.has(row.id))) action('inspect-source', update.id, {
    sourceUrl: update.sourceUrl, updateIds: [update.id], reason: 'source-without-reviewed-opening',
    nextAction: bilingual('Read the primary source and identify a specific changed capability before proposing an opportunity.', 'Lire la source primaire et préciser la capacité modifiée avant de proposer une opportunité.'),
  });
  const means = focus ? linkedAssets(portfolio, focus.id).map(asset => ({...asset, id: 'asset:' + asset.id,
    kind: 'asset', assetKind: asset.kind, assetId: asset.id, scope: 'linked-to-focus', ownershipEstablished: false}))
    : terminal.signals.filter(row => row.toolHref && ['en', 'fr'].every(lang => safeInstrumentURL(localized(row.toolHref, lang)))).map(row => ({
      id: 'instrument:' + row.id, kind: 'instrument', toolId: row.id, signalId: row.id, title: row.headline,
      description: row.retainedAsset, toolHref: row.toolHref, maturity: 'published-tool', access: 'public-tool',
      reuseLimits: row.limits, sourceUrl: row.source.url, evidence: row.evidence, scope: 'public-instrument', ownershipEstablished: false,
    }));
  const counts = {selected: feed?.records.length || 0, available: 0, unavailable: 0, invalid: 0,
    held: Number.isSafeInteger(feed?.counts?.held) && feed.counts.held >= 0 ? feed.counts.held : 0};
  for (const row of feed?.records || []) counts[row.source_status]++;
  const age = sourceAge(feed?.checked_at, end), baselineCoversWindow = memory.baselineAt !== null && Date.parse(memory.baselineAt) <= start;
  const gaps = [];
  if (!feed) gaps.push('no-published-snapshot');
  if (feedError) gaps.push('refresh-failed');
  if (age === 'stale') gaps.push('stale-published-snapshot');
  if (feed && ['partial', 'unavailable'].includes(feed.status)) gaps.push('incomplete-source-availability');
  if (memory.baselineAt === null) gaps.push('no-local-baseline');
  else if (!baselineCoversWindow) gaps.push('baseline-after-window-start');
  if (memory.retention.discardedChanges) gaps.push('discarded-source-history');
  if (memory.snapshot && Date.parse(memory.snapshot.checkedAt) > end) gaps.push('local-snapshot-after-window');
  const historyAheadOfFeed = Boolean(feed && memory.snapshot && Date.parse(memory.snapshot.checkedAt) > Date.parse(feed.checked_at));
  if (historyAheadOfFeed) gaps.push('published-snapshot-behind-local-history');
  if (dateIssues.length) gaps.push('source-date-issues');
  return freeze({schema: MORNING_SCHEMA, window: {from: new Date(start).toISOString(), to: new Date(end).toISOString(), basis: 'trailing-window'},
    inputScope: {public: ['accepted-source-feed', 'public-source-memory', 'reviewed-editorial'], private: portfolioInput === null ? null : 'open-portfolio'},
    coverage: {scope: 'selected-public-watch', snapshotPresent: feed !== null, feedStatus: feed?.status || 'unavailable', checkedAt: feed?.checked_at || null,
      age, stale: age === 'stale', refreshFailed: feedError, counts, baselineAt: memory.baselineAt, baselineCoversWindow,
      observedThrough: memory.snapshot?.checkedAt || null, historyCount: memory.changes.length,
      discardedChanges: memory.retention.discardedChanges, historyTruncated: memory.retention.discardedChanges > 0, historyAheadOfFeed, gaps, dateIssues},
    focusOpportunityId: focusId, focus: focus ? clone(focus) : null, updates, openings, revisit, actions, means});
}

/**
 * Complete, read-only economic wire. A source event invites investigation; it
 * does not establish a changed capability, an economic result or a new market.
 * Access-only and invalid observations remain in the source watch, never in the
 * economic wire. Editorial directions without a dated link remain accessible.
 */
export function buildOpportunityWire(brief) {
  if (brief?.schema !== MORNING_SCHEMA) fail('wire brief');
  const eligible = brief.updates.filter(update => !update.availabilityOnly && update.sourceStatus !== 'invalid');
  const linkedIds = new Set();
  const linked = [], ongoing = [];
  for (const opening of brief.openings) {
    const matches = eligible.filter(update => opening.updateIds.includes(update.id));
    for (const update of matches) linkedIds.add(update.id);
    const item = {opening, matches};
    (matches.length ? linked : ongoing).push(item);
  }
  return freeze({linked, ongoing, unreviewed: eligible.filter(update => !linkedIds.has(update.id)),
    excludedCount: brief.updates.length - eligible.length});
}

/** Plain text for an explicit member download; never an automatic publication. */
export function exportMorningBrief(brief, lang = 'en') {
  if (brief?.schema !== MORNING_SCHEMA || !['en', 'fr'].includes(lang)) fail('brief export');
  const fr = lang === 'fr', tr = value => localized(value, lang), lines = [];
  const line = value => { if (value !== null && value !== undefined && value !== '') lines.push(String(value)); };
  const label = (en, french, value) => { if (value !== null && value !== undefined && value !== '') line((fr ? french : en) + ': ' + tr(value)); };
  line(fr ? 'FRONTIER Ω — Aujourd’hui' : 'FRONTIER Ω — Today');
  line(brief.window.from + ' → ' + brief.window.to);
  line(fr ? 'Période glissante; les dates de publication sans heure restent approximatives.' : 'A trailing time window; publication dates without a time remain approximate.');
  label('Feed status', 'État du flux', brief.coverage.feedStatus);
  label('Source check', 'Vérification des sources', brief.coverage.checkedAt);
  label('Coverage gaps', 'Limites de couverture', brief.coverage.gaps.join(', '));
  label('Discarded history records', 'Événements historiques écartés', String(brief.coverage.discardedChanges));
  if (brief.focus) line(fr ? 'Comprend la priorité choisie explicitement et les éléments liés du portefeuille ouvert; aucune autre ambition privée n’est exportée.' : 'Includes the explicitly chosen focus and its linked open-portfolio records; other private ambitions are not exported.');
  if (brief.focus) {
    line(''); line(fr ? 'AMBITION CHOISIE EXPLICITEMENT' : 'EXPLICITLY CHOSEN AMBITION');
    line(brief.focus.id + ' — ' + brief.focus.title);
    label('Outcome', 'Résultat', brief.focus.outcome); label('Constraint', 'Contrainte', brief.focus.constraint);
    label('Productive means', 'Moyens productifs', brief.focus.productiveMeans); label('Capture path', 'Voie de capture', brief.focus.capturePath);
    label('Reopen context', 'Contexte de réexamen', brief.focus.frontierDependency);
    label('Strongest alternative', 'Meilleure solution de rechange', brief.focus.strongestAlternative);
    label('Decisive experiment', 'Expérience décisive', brief.focus.decisiveExperiment);
    label('Next possibility', 'Possibilité suivante', brief.focus.nextPossibility);
    label('Evidence', 'Preuves', brief.focus.evidenceKind); label('Evidence note', 'Note sur les preuves', brief.focus.evidenceNote);
    for (const source of brief.focus.sources) line(source);
  }
  line(''); line(fr ? 'SOURCES DATÉES' : 'DATED SOURCES');
  for (const row of brief.updates) {
    line(row.title); line(row.sourceUrl);
    label('Basis', 'Fondement', row.basis.join(', '));
    label('Source publication', 'Publication de la source', row.publishedAt ? row.publishedAt + ' (' + row.publishedPrecision + ')' : null);
    label('Public watch intake', 'Ajout à la veille publique', row.intakeObservedAt);
    for (const event of row.events) line(event.kind + ' — ' + event.at + ' (' + event.precision + ', ' + event.basis + ')');
    line('');
  }
  line(fr ? 'POSSIBILITÉS À EXAMINER' : 'OPENINGS TO EXAMINE');
  for (const row of brief.openings) {
    line(tr(row.title)); label('Why now', 'Pourquoi maintenant', row.whyNow); label('Evidence', 'Preuves', row.evidence);
    label('Reported result', 'Résultat rapporté', row.reported); label('Proposed outcome', 'Résultat proposé', row.possibility);
    label('Beneficiary', 'Bénéficiaire', row.beneficiary); label('Missing means', 'Moyens manquants', row.missingMeans);
    label('Strongest alternative', 'Meilleure solution de rechange', row.strongestAlternative); label('Next action', 'Prochaine action', row.nextAction);
    label('Proposed capture route', 'Voie de création de valeur proposée', row.capturePath); label('Retained means', 'Moyens à conserver', row.retainedAsset); label('Successor', 'Suite rendue possible', row.successor); label('Limits', 'Limites', row.limits);
    for (const source of row.sourceDates) line(source.sourceUrl + (source.publishedAt ? ' — ' + source.publishedAt + ' (' + source.precision + ')' : ''));
    line('');
  }
  line(fr ? 'À RÉEXAMINER' : 'REVISIT');
  for (const row of brief.revisit.filter(match => match.focused || match.scope === 'public-construction')) {
    line(tr(row.title)); line(row.scope + ' — ' + row.kind + ' — ' + row.observedAt); line(row.sourceUrl);
    for (const condition of row.conditions) line(tr(condition));
  }
  line(''); line(fr ? 'ACTIONS PROPOSÉES' : 'PROPOSED ACTIONS');
  for (const row of brief.actions) { line(row.kind + ' — ' + row.reason); line(tr(row.nextAction)); if (row.sourceUrl) line(row.sourceUrl); }
  line(''); line(fr ? 'MOYENS RÉUTILISABLES À EXAMINER' : 'REUSABLE MEANS TO EXAMINE');
  for (const row of brief.means) { line(tr(row.title)); line(row.maturity + ' — ' + row.access); label('Reuse limits', 'Limites de réutilisation', row.reuseLimits); if (row.sourceUrl) line(row.sourceUrl); if (row.toolHref) line(tr(row.toolHref)); }
  line(''); line(fr ? 'Les liens invitent à réexaminer. Aucune condition, propriété, participation ou rentabilité n’est déduite automatiquement.' : 'Source links invite reassessment. No condition, ownership, participation or profitability is inferred automatically.');
  return lines.join('\n') + '\n';
}
