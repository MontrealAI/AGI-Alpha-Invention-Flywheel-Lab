/* SPDX-License-Identifier: Apache-2.0 */
/** Read-only frontier evidence and explicit member capture. No economic verdict is inferred. */
export const WATCH_SCHEMA = 'frontier/terminal-watchlist-v1';
export const FEED_SCHEMA = 'frontier-omega-alpha/terminal-feed-v1';
export const MAX_FEED_BYTES = 1024 * 1024;
export const MAX_WATCH_BYTES = 512 * 1024;
const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,159}$/;
// Published release tags may contain semantic-version build metadata.
// Keep this separate from member-authored and editorial identities.
const feedIdPattern = /^[a-zA-Z0-9][a-zA-Z0-9._:+-]{0,159}$/;
const text = (v, max = 6000) => typeof v === 'string' && v.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v);
const date = v => typeof v === 'string' && iso.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,19) === v.slice(0,19);
const day = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v;
export function safeSourceURL(value) {
  if (!text(value,2048)) return null;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password ? url.href : null; } catch { return null; }
}
export function safeInstrumentURL(value) {
  if (typeof value !== 'string') return null;
  const base='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/frontier-omega-alpha/';
  if (value.startsWith(base)) value=value.slice(base.length);
  if (value.startsWith('./')) value=value.slice(2);
  const allowed = /^(?:economic-lab\/(?:connection-discovery|capacity-genesis|capital-release|asset-factory)(?:-fr)?\.html|#(?:economic-workspace|mv-tools|my-frontier|opportunity-capture))$/;
  return allowed.test(value) ? value : null;
}
export function localized(value, lang = 'en') { return typeof value === 'string' ? value : value?.[lang] || value?.en || ''; }
export function validateEdition(value) {
  if (!value || value.schema !== 'frontier/terminal-editorial/v1' || !date(value.checkedAt) || !day(value.editionDate) || !Array.isArray(value.signals) || value.signals.length > 80) throw Error('Invalid editorial edition');
  const ids = new Set();
  for (const row of value.signals) {
    if (!row || typeof row.id !== 'string' || !idPattern.test(row.id) || ids.has(row.id) || !day(row.sourceDate) || !safeSourceURL(row.source?.url) || !text(row.source?.title,500) || !text(row.source?.publisher,200)) throw Error('Invalid editorial source');
    ids.add(row.id);
    if (!['compute','software','science','engineering','agents'].includes(row.domain) || !['inspect','test','watch'].includes(row.decision) || !['source-reported','independently-replayed'].includes(row.evidence)) throw Error('Invalid editorial state');
    for (const key of ['headline','reported','possibility','captureRoute','retainedAsset','strongestAlternative','nextAction','limits','beneficiary','missingMeans','exceptionalBecause']) {
      if (!row[key] || !['en','fr'].every(lang => text(row[key][lang]) && row[key][lang].trim())) throw Error('Missing bilingual editorial content: ' + key);
    }
    if (!Array.isArray(row.capabilities) || row.capabilities.some(x=>!['inference','reasoning','agents','engineering','science','verification','coordination'].includes(x))) throw Error('Invalid capability');
    if (row.opportunityId !== null && row.opportunityId !== undefined && (typeof row.opportunityId !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(row.opportunityId))) throw Error('Invalid portfolio identity');
    if ((row.additionalSources || []).some(s=>!safeSourceURL(typeof s === 'string' ? s : s.url))) throw Error('Invalid additional source');
    if (row.toolHref && !['en','fr'].every(lang=>safeInstrumentURL(localized(row.toolHref,lang)))) throw Error('Invalid instrument route');
  }
  return value;
}
export function sourceAge(checkedAt, now = Date.now()) {
  if (!date(checkedAt) || !Number.isFinite(now)) return 'unknown';
  const age = now - Date.parse(checkedAt);
  if (age < -300000) return 'future';
  return age > 3 * 60 * 60 * 1000 ? 'stale' : 'recent';
}
export function validateFeed(value, release, now = Date.now()) {
  if (!value || value.schema !== FEED_SCHEMA || !date(value.checked_at) || !['complete','partial','unavailable','empty'].includes(value.status) || !Array.isArray(value.records) || value.records.length > 200) throw Error('Invalid source feed');
  if (!release || !/^[a-f0-9]{40}$/.test(release.source_commit) || value.source_commit !== release.source_commit || String(value.workflow_run) !== String(release.workflow_run) || !/^[a-f0-9]{64}$/.test(release.terminal_feed_sha256)) throw Error('Feed and release do not match');
  if (sourceAge(value.checked_at, now) === 'future') throw Error('Source check is future-dated');
  const ids = new Set();
  for (const row of value.records) {
    const identity = row.id;
    if (typeof identity !== 'string' || !feedIdPattern.test(identity) || ids.has(identity) || !['available','unavailable','invalid'].includes(row.source_status) || !['current','retained','missing'].includes(row.metadata_status) || !date(row.source_checked_at) || Date.parse(row.source_checked_at)>Date.parse(value.checked_at)) throw Error('Invalid feed record');
    ids.add(identity);
    if (row.url !== null && row.url !== undefined && !safeSourceURL(row.url)) throw Error('Unsafe source link');
    if (row.title !== null && row.title !== undefined && !text(row.title,2000)) throw Error('Invalid source title');
    if (row.source_fetched_at !== null && row.source_fetched_at !== undefined && (!date(row.source_fetched_at) || Date.parse(row.source_fetched_at)>Date.parse(value.checked_at))) throw Error('Invalid source fetch time');
    if (row.source_status !== 'available' && row.metadata_status === 'current') throw Error('Unavailable source cannot be current');
    if (row.source_status === 'available' && (row.metadata_status !== 'current' || !safeSourceURL(row.url) || !text(row.title,2000) || !/^[a-f0-9]{64}$/.test(row.primary_sha256) || !date(row.source_fetched_at))) throw Error('Unbound available source');
  }
  return value;
}
export async function verifyFeedBytes(bytes, release, cryptoImpl = globalThis.crypto) {
  if (!(bytes instanceof Uint8Array) || bytes.length > MAX_FEED_BYTES || !bytes.length || !cryptoImpl?.subtle || !/^[a-f0-9]{64}$/.test(release?.terminal_feed_sha256)) throw Error('Feed integrity check unavailable');
  const copied = bytes.slice();
  const expected = {source_commit:release.source_commit,workflow_run:release.workflow_run,terminal_feed_sha256:release.terminal_feed_sha256};
  const digest = [...new Uint8Array(await cryptoImpl.subtle.digest('SHA-256',copied))].map(n=>n.toString(16).padStart(2,'0')).join('');
  if (digest !== expected.terminal_feed_sha256) throw Error('Feed integrity mismatch');
  return validateFeed(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(copied)), expected);
}
export function searchSignals(rows, {query='',domain='',saved=null,lang='en'} = {}) {
  const normalize = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const terms = normalize(String(query)).trim().split(/\s+/u).filter(Boolean);
  return rows.filter(row => (!domain || row.domain === domain) && (!saved || saved.has(row.id)) && terms.every(term=>normalize([row.id,row.domain,row.source?.publisher,localized(row.headline,lang),localized(row.possibility,lang),localized(row.reported,lang)].join(' ')).includes(term)));
}
export function emptyWatchlist() { return {schema:WATCH_SCHEMA,entries:[]}; }
export function parseWatchlist(input) {
  const raw = typeof input === 'string' ? input : JSON.stringify(input);
  if (!raw || new TextEncoder().encode(raw).length > MAX_WATCH_BYTES) throw Error('Saved list is too large');
  const value = JSON.parse(raw);
  if (!value || value.schema !== WATCH_SCHEMA || !Array.isArray(value.entries) || value.entries.length > 500 || Object.keys(value).some(k=>!['schema','entries'].includes(k))) throw Error('Invalid saved list');
  const ids = new Set();
  for (const row of value.entries) {
    if (!row || typeof row.id !== 'string' || !idPattern.test(row.id) || ids.has(row.id) || !['pursue','watch','pass'].includes(row.judgment) || !text(row.note,2000) || !date(row.savedAt) || Object.keys(row).some(k=>!['id','judgment','note','savedAt'].includes(k))) throw Error('Invalid saved judgment');
    ids.add(row.id);
  }
  return value;
}
export function exportWatchlist(state) {
  const normalized = parseWatchlist(state);
  const readable = JSON.stringify(normalized, null, 2);
  // Keep every judgment importable under the same UTF-8 byte guard.
  return new TextEncoder().encode(readable).length <= MAX_WATCH_BYTES ? readable : JSON.stringify(normalized);
}
export function saveJudgment(state, entry) {
  const current = parseWatchlist(state);
  return parseWatchlist({schema:WATCH_SCHEMA,entries:[...current.entries.filter(row=>row.id!==entry.id),entry]});
}
export function captureOpportunity(row, lang='en') {
  const t=key=>localized(row[key],lang);
  return {
    id:row.opportunityId || 'terminal-'+row.id,title:t('headline').slice(0,160),
    outcome:t('possibility'),constraint:t('missingMeans'),productiveMeans:t('retainedAsset'),capturePath:t('captureRoute'),
    frontierDependency:t('reported'),strongestAlternative:t('strongestAlternative'),decisiveExperiment:t('nextAction'),nextPossibility:t('exceptionalBecause'),
    capabilities:row.capabilities,assetIds:[],sources:[row.source.url,...(row.additionalSources||[]).map(s=>typeof s==='string'?s:s.url)],
    status:row.decision==='test'?'investigate':'explore',evidenceKind:row.evidence==='independently-replayed'?'local-experiment':'source-reported',
    evidenceNote:t('limits'),parentIds:[],revision:1,
  };
}
export function captureBrief(row, lang='en', editionDate='') {
  const fr=lang==='fr', t=key=>localized(row[key],lang);
  const sections = [
    [fr?'Résultat à rendre possible':'Outcome to make possible',t('possibility')],
    [fr?'Bénéficiaire':'Beneficiary',t('beneficiary')],
    [fr?'Ce que rapporte la source':'What the source reports',t('reported')],
    [fr?'Pourquoi approfondir':'Why it deserves investigation',t('exceptionalBecause')],
    [fr?'Moyens manquants':'Missing productive means',t('missingMeans')],
    [fr?'Meilleure solution concurrente':'Strongest alternative',t('strongestAlternative')],
    [fr?'Prochaine action décisive':'Decisive next action',t('nextAction')],
    [fr?'Voie de création de valeur proposée':'Proposed capture route',t('captureRoute')],
    [fr?'Actif à conserver':'Asset to retain',t('retainedAsset')],
    [fr?'Périmètre des preuves et limites':'Evidence scope and limits',t('limits')],
  ];
  const sources = [row.source,...(row.additionalSources||[]).map(s=>typeof s==='string'?{title:s,url:s}:s)];
  return ['# FRONTIER Ω — '+t('headline'),'',(fr?'Analyse éditoriale : ':'Editorial review: ')+editionDate,
    (fr?'Date de la source : ':'Source date: ')+row.sourceDate,'',
    ...sections.flatMap(([title,body])=>['## '+title,body,'']),
    '## '+(fr?'Sources':'Sources'),...sources.map(s=>'- '+(s.title||s.url)+' — '+s.url),'',
    fr?'Consigne : utilisez ces sources comme éléments à examiner. Comparez la proposition à la meilleure solution complète, comptez les essais, la vérification, les droits, le déploiement et l’entretien; signalez les coûts inconnus. Préservez les distinctions entre résultat rapporté, résultat reproduit, hypothèse de valeur et résultat commercial. Construisez le plus petit résultat décisif autorisé et conservez le moyen utile. Ne supposez aucun client, droit, accord ou revenu.':'Instruction: treat these sources as evidence to examine. Compare the proposal with the strongest complete alternative. Include experimentation, verification, rights, deployment and maintenance, and identify unknown costs. Keep reported findings, reproduced results, value hypotheses and commercial outcomes distinct. Build the smallest authorized decisive result and retain the useful means. Do not assume a customer, right, agreement or revenue.'
  ].join('\n');
}
