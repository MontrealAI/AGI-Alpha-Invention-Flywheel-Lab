/* SPDX-License-Identifier: Apache-2.0 */
/**
 * Deterministic arrangement construction and source-linked reassessment.
 * Published metadata changes are review prompts, never evidence that a member's
 * thesis condition, complete productive outcome, or commercial result is met.
 * Opportunities, assets and judgments remain in the canonical portfolio.
 */
import {validateEdition, verifyFeedBytes, safeSourceURL, localized} from './frontier-terminal-core.mjs';
import {CAPABILITIES, createPortfolio, validatePortfolio, addSignal} from './opportunity-portfolio-core.mjs';

export const ECONOMY_SCHEMA = 'frontier/economy-editorial/v1';
export const MEMORY_SCHEMA = 'frontier/economy-source-memory/v1';
export const MAX_MEMORY_BYTES = 2 * 1024 * 1024;
export const CHANGE_HISTORY_LIMIT = 128;
export const ARRANGEMENT_LIMITS = Object.freeze({objective: 1600, beneficiary: 600, obstruction: 1600});
export const CHANGE_KINDS = Object.freeze(['source-added','version-added','metadata-revised','source-unavailable','source-recovered']);
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/;
const sourceIdPattern = /^[a-zA-Z0-9][a-zA-Z0-9._:+-]{0,159}$/;
const hashPattern = /^[a-f0-9]{64}$/;
const shaPattern = /^[a-f0-9]{40}$/;
const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const fail = field => { throw Error('ECONOMY_INVALID: ' + field); };
const own = (value, field) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)
      || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) fail(field);
  return value;
};
const text = (value, field, max = 6000, required = true) => {
  if (typeof value !== 'string' || value.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value)
      || required && !value.trim()) fail(field);
  return value;
};
const identifier = (value, field) => { if (typeof value !== 'string' || !idPattern.test(value)) fail(field); return value; };
const isDate = value => typeof value === 'string' && isoPattern.test(value) && Number.isFinite(Date.parse(value))
  && new Date(value).toISOString().slice(0,19) === value.slice(0,19);
const isDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
const timestamp = (value, field) => { if (!isDate(value)) fail(field); return value; };
const strings = (value, field) => {
  if (!Array.isArray(value) || value.some(x => typeof x !== 'string') || new Set(value).size !== value.length) fail(field);
  return value;
};
const capabilities = value => { strings(value, 'capabilities'); if (!value.length || value.some(x => !CAPABILITIES.includes(x))) fail('capabilities'); return value; };
const bilingual = (value, field) => { own(value, field); for (const lang of ['en','fr']) text(value[lang], field + '.' + lang); return value; };
const sourceURL = (value, field) => { if (!safeSourceURL(value)) fail(field); return new URL(value).href; };
function copy(value, limit = MAX_MEMORY_BYTES) {
  let raw;
  try { raw = JSON.stringify(value); } catch { fail('serializable input'); }
  if (!raw || new TextEncoder().encode(raw).length > limit) fail('portable input bytes');
  return JSON.parse(raw);
}
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const item of Object.values(value)) freeze(item);
    Object.freeze(value);
  }
  return value;
}
const tr = (value, lang) => localized(value, lang);

// Same UTF-8 SHA-256 routine already used by the released asset-factory core.
// Here it gives synchronous, collision-resistant (change, target) signal IDs.
function identityHash(value) {
  const bytes = new TextEncoder().encode(value);
  const k=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const data=new Uint8Array(Math.ceil((bytes.length+9)/64)*64);data.set(bytes);data[bytes.length]=128;
  const view=new DataView(data.buffer),bits=bytes.length*8;view.setUint32(data.length-8,Math.floor(bits/4294967296));view.setUint32(data.length-4,bits>>>0);
  const rotate=(x,n)=>(x>>>n)|(x<<(32-n)),w=new Uint32Array(64);
  for(let offset=0;offset<data.length;offset+=64){
    for(let i=0;i<16;i++)w[i]=view.getUint32(offset+i*4);
    for(let i=16;i<64;i++){const a=w[i-15],b=w[i-2];w[i]=(w[i-16]+(rotate(a,7)^rotate(a,18)^(a>>>3))+w[i-7]+(rotate(b,17)^rotate(b,19)^(b>>>10)))>>>0;}
    let[a,b,c,d,e,f,g,hh]=h;
    for(let i=0;i<64;i++){const x=(hh+(rotate(e,6)^rotate(e,11)^rotate(e,25))+((e&f)^(~e&g))+k[i]+w[i])>>>0,y=((rotate(a,2)^rotate(a,13)^rotate(a,22))+((a&b)^(a&c)^(b&c)))>>>0;hh=g;g=f;f=e;e=(d+x)>>>0;d=c;c=b;b=a;a=(x+y)>>>0;}
    [a,b,c,d,e,f,g,hh].forEach((v,i)=>{h[i]=(h[i]+v)>>>0;});
  }
  return h.map(v=>v.toString(16).padStart(8,'0')).join('');
}
export function sourceSignalId(changeId, opportunityId) {
  if (!/^source-[a-f0-9]{64}$/.test(changeId)) fail('change ID');
  identifier(opportunityId, 'signal target');
  return 'revisit-' + identityHash(JSON.stringify([changeId, opportunityId]));
}

/** Exact paper family, exact release repository, otherwise exact HTTPS resource. */
export function sourceIdentity(value) {
  if (!safeSourceURL(value)) return null;
  const url = new URL(value); url.hash = '';
  if (url.hostname === 'arxiv.org') {
    const match = url.pathname.match(/^\/(?:abs|html|pdf)\/(\d{4}\.\d{4,5})(?:v[1-9]\d*)?(?:\.pdf)?\/?$/);
    if (match && !url.search) return 'arxiv:' + match[1];
  }
  if (url.hostname === 'github.com') {
    const match = url.pathname.match(/^\/([^/]+)\/([^/]+)\/releases(?:\/tag\/[^/]+|\/latest)?\/?$/);
    if (match && !url.search) return 'github:' + match[1].toLowerCase() + '/' + match[2].toLowerCase();
  }
  return 'url:' + url.href;
}

const constructionFields = ['title','outcome','beneficiary','obstruction','arrangement','missingMeans','capturePath',
  'strongestAlternative','decisiveExperiment','retainedAsset','successor','limits','reopenWhen'];
export function validateEconomyEdition(input, terminalEdition) {
  own(input, 'edition');
  const edition = copy(input);
  if (edition.schema !== ECONOMY_SCHEMA || !isDay(edition.editionDate) || !isDate(edition.checkedAt)
      || !Array.isArray(edition.constructions)) fail('edition');
  const signals = terminalEdition ? new Set(validateEdition(copy(terminalEdition)).signals.map(row => row.id)) : null;
  const ids = new Set();
  for (const row of edition.constructions) {
    own(row, 'construction'); identifier(row.id, 'construction.id');
    if (ids.has(row.id)) fail('duplicate construction'); ids.add(row.id);
    for (const field of constructionFields) bilingual(row[field], field);
    capabilities(row.capabilities);
    if (row.kind !== 'future-economy' || row.evidence !== 'hypothesis') fail('construction evidence');
    if (!Array.isArray(row.ingredients) || !row.ingredients.length || !Array.isArray(row.participants)
        || !row.participants.length || !Array.isArray(row.sources) || !row.sources.length || !Array.isArray(row.watch)) fail('construction links');
    const components = new Set();
    for (const ingredient of row.ingredients) {
      own(ingredient, 'ingredient'); identifier(ingredient.signalId, 'ingredient.signalId'); bilingual(ingredient.role, 'ingredient.role');
      if (components.has(ingredient.signalId) || signals && !signals.has(ingredient.signalId)) fail('ingredient reference');
      components.add(ingredient.signalId);
    }
    for (const participant of row.participants) for (const field of ['role','contribution','outsideOption','reasonToJoin']) bilingual(participant[field], 'participant.' + field);
    for (const source of row.sources) { own(source, 'source'); text(source.title, 'source.title', 500); sourceURL(source.url, 'source.url'); }
    const watches = new Set();
    for (const watch of row.watch) {
      own(watch, 'watch'); sourceURL(watch.sourceUrl, 'watch.sourceUrl'); bilingual(watch.condition, 'watch.condition');
      if (watches.has(sourceIdentity(watch.sourceUrl))) fail('duplicate watch identity');
      watches.add(sourceIdentity(watch.sourceUrl));
    }
    if (row.opportunityId !== undefined && row.opportunityId !== null) identifier(row.opportunityId, 'opportunityId');
  }
  return freeze(edition);
}

export function createSourceMemory() {
  return freeze({schema: MEMORY_SCHEMA, baselineAt: null, snapshot: null, sources: [], changes: [],
    retention: {changeLimit: CHANGE_HISTORY_LIMIT, discardedChanges: 0}});
}
function validateSnapshot(row) {
  own(row, 'snapshot'); timestamp(row.checkedAt, 'snapshot.checkedAt');
  if (!shaPattern.test(row.sourceCommit) || !hashPattern.test(row.feedSha256)
      || typeof row.workflowRun !== 'string' || !/^\d+$/.test(row.workflowRun)) fail('snapshot binding');
}
function validateHead(row) {
  own(row, 'source head');
  if (typeof row.id !== 'string' || !sourceIdPattern.test(row.id)) fail('source id');
  sourceURL(row.url, 'source url');
  if (row.identity !== sourceIdentity(row.url)) fail('source identity');
  text(row.version, 'source version', 128);
  if (row.title !== null) text(row.title, 'source title', 2000);
  if (row.publishedAt !== null && !isDay(row.publishedAt) && !isDate(row.publishedAt)) fail('publication date');
  if (row.primarySha256 !== null && !hashPattern.test(row.primarySha256)) fail('source digest');
  if (!['available','unavailable','invalid'].includes(row.status) || typeof row.selected !== 'boolean'
      || !Number.isSafeInteger(row.transition) || row.transition < 0) fail('source state');
  timestamp(row.firstSeenAt, 'source firstSeenAt'); timestamp(row.lastSeenAt, 'source lastSeenAt');
  if (Date.parse(row.firstSeenAt) > Date.parse(row.lastSeenAt)) fail('source chronology');
}
export function validateSourceMemory(input) {
  own(input, 'memory');
  const memory = copy(input);
  if (memory.schema !== MEMORY_SCHEMA || !Array.isArray(memory.sources) || !Array.isArray(memory.changes)
      || memory.changes.length > CHANGE_HISTORY_LIMIT || memory.retention?.changeLimit !== CHANGE_HISTORY_LIMIT
      || !Number.isSafeInteger(memory.retention?.discardedChanges) || memory.retention.discardedChanges < 0) fail('memory');
  if (memory.baselineAt === null) {
    if (memory.snapshot !== null || memory.sources.length || memory.changes.length || memory.retention.discardedChanges) fail('empty baseline');
  } else {
    timestamp(memory.baselineAt, 'baseline'); validateSnapshot(memory.snapshot);
    if (Date.parse(memory.baselineAt) > Date.parse(memory.snapshot.checkedAt)) fail('memory chronology');
  }
  const ids = new Set();
  for (const row of memory.sources) {
    validateHead(row);
    if (ids.has(row.id) || Date.parse(row.lastSeenAt) > Date.parse(memory.snapshot.checkedAt)) fail('duplicate or future source');
    ids.add(row.id);
  }
  const changes = new Set();
  for (const change of memory.changes) {
    own(change, 'change');
    if (!/^source-[a-f0-9]{64}$/.test(change.id) || changes.has(change.id) || !CHANGE_KINDS.includes(change.kind)
        || change.evidenceKind !== 'primary-metadata' || change.sourceIdentity !== sourceIdentity(change.sourceUrl)) fail('change identity');
    changes.add(change.id);
    timestamp(change.observedAt, 'change time'); validateSnapshot(change.snapshot);
    if (change.observedAt !== change.snapshot.checkedAt || Date.parse(change.observedAt) > Date.parse(memory.snapshot.checkedAt)) fail('change chronology');
    sourceURL(change.sourceUrl, 'change source'); text(change.sourceVersion, 'change version', 128);
    if (change.title !== null) text(change.title, 'change title', 2000);
    if (change.acknowledgedAt !== null && (!isDate(change.acknowledgedAt) || Date.parse(change.acknowledgedAt) < Date.parse(change.observedAt))) fail('acknowledgment');
    if (!Number.isSafeInteger(change.transition) || change.transition < 1) fail('change transition');
    if (change.before !== null) validateHead(change.before);
    validateHead(change.after);
    if (change.after.identity !== change.sourceIdentity || change.after.version !== change.sourceVersion
        || change.after.url !== change.sourceUrl || change.after.transition !== change.transition) fail('change binding');
  }
  return freeze(memory);
}
export function parseSourceMemory(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).length > MAX_MEMORY_BYTES) fail('memory bytes');
  let value; try { value = JSON.parse(raw); } catch { fail('memory JSON'); }
  return validateSourceMemory(value);
}
export function exportSourceMemory(memory) {
  const normalized = validateSourceMemory(memory);
  const readable = JSON.stringify(normalized, null, 2);
  // The stored/exported bytes must fit the same bound used on the next restore.
  return new TextEncoder().encode(readable).length <= MAX_MEMORY_BYTES ? readable : JSON.stringify(normalized);
}

function head(row, at, previous) {
  const result = {id: row.id, identity: sourceIdentity(row.url), version: row.source_version,
    url: sourceURL(row.url, 'feed source'), title: row.title ?? null,
    publishedAt: row.source_published_at ?? null, primarySha256: row.primary_sha256 ?? null,
    status: row.source_status, selected: true, firstSeenAt: previous?.firstSeenAt || at,
    lastSeenAt: at, transition: previous?.transition || 0};
  validateHead(result); return result;
}
const metadata = row => JSON.stringify([row.title, row.publishedAt]);
async function changeId(value, cryptoImpl) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const hash = await cryptoImpl.subtle.digest('SHA-256', bytes);
  return 'source-' + [...new Uint8Array(hash)].map(n => n.toString(16).padStart(2,'0')).join('');
}

/** Snapshot all arguments before hashing; older or identical snapshots cannot replay changes. */
export async function observeSourceBytes(input, bytes, release, cryptoImpl = globalThis.crypto) {
  const initial = validateSourceMemory(input), saved = copy(initial), binding = copy(release);
  if (!(bytes instanceof Uint8Array)) fail('feed bytes');
  const raw = bytes.slice();
  const feed = await verifyFeedBytes(raw, binding, cryptoImpl);
  const snapshot = {checkedAt: feed.checked_at, sourceCommit: binding.source_commit,
    workflowRun: String(binding.workflow_run), feedSha256: binding.terminal_feed_sha256};
  validateSnapshot(snapshot);
  if (saved.snapshot) {
    if (snapshot.feedSha256 === saved.snapshot.feedSha256) return freeze({memory: initial, changes: [], feed, status: 'unchanged'});
    if (Date.parse(snapshot.checkedAt) <= Date.parse(saved.snapshot.checkedAt)) return freeze({memory: initial, changes: [], feed, status: 'older-or-ambiguous-snapshot'});
  }
  const baseline = saved.baselineAt === null;
  const previousSources = new Map(saved.sources.map(row => [row.id, row]));
  const sources = new Map(saved.sources.map(row => [row.id, {...row, selected: false}]));
  const families = new Set(saved.sources.map(row => row.identity));
  const current = new Set();
  const pending = [];
  for (const row of feed.records) {
    if (current.has(row.id)) fail('duplicate current source'); current.add(row.id);
    const previous = previousSources.get(row.id), after = head(row, feed.checked_at, previous);
    let kind = null;
    if (!baseline) {
      if (!previous) kind = after.status === 'available' ? (families.has(after.identity) ? 'version-added' : 'source-added') : 'source-unavailable';
      else if (previous.status === 'available' && after.status !== 'available') kind = 'source-unavailable';
      else if (previous.status !== 'available' && after.status === 'available') kind = 'source-recovered';
      else if (after.status === 'available' && metadata(previous) !== metadata(after)) kind = 'metadata-revised';
    }
    if (kind) {
      after.transition += 1;
      const descriptor = {kind, sourceIdentity: after.identity, sourceVersion: after.version,
        sourceUrl: after.url, transition: after.transition, before: previous || null, after,
        observedAt: feed.checked_at, snapshot, title: after.title,
        evidenceKind: 'primary-metadata', acknowledgedAt: null};
      pending.push(changeId(descriptor, cryptoImpl).then(id => ({id, ...descriptor})));
    }
    sources.set(row.id, after); families.add(after.identity);
  }
  const changes = await Promise.all(pending);
  const history = [...saved.changes, ...changes];
  const discarded = Math.max(0, history.length - CHANGE_HISTORY_LIMIT);
  const memory = validateSourceMemory({schema: MEMORY_SCHEMA, baselineAt: saved.baselineAt || feed.checked_at,
    snapshot, sources: [...sources.values()], changes: history.slice(discarded),
    retention: {changeLimit: CHANGE_HISTORY_LIMIT, discardedChanges: saved.retention.discardedChanges + discarded}});
  return freeze({memory, changes, feed, status: baseline ? 'baseline' : changes.length ? 'changed' : 'checked'});
}

export function acknowledgeChanges(input, ids, at = new Date().toISOString()) {
  const memory = copy(validateSourceMemory(input)); strings(ids, 'acknowledged IDs'); timestamp(at, 'acknowledgment');
  const selected = new Set(ids), known = new Set(memory.changes.map(row => row.id));
  if (ids.some(id => !known.has(id))) fail('unknown change acknowledgment');
  for (const row of memory.changes) if (selected.has(row.id)) row.acknowledgedAt = at;
  return validateSourceMemory(memory);
}

export function coverageForConstruction(construction, feed) {
  const tracked = [], untracked = [];
  for (const watch of construction.watch || []) {
    const identity = sourceIdentity(watch.sourceUrl);
    const records = (feed?.records || []).filter(row => sourceIdentity(row.url) === identity);
    (records.length ? tracked : untracked).push({sourceUrl: watch.sourceUrl, identity, ...(records.length ? {records} : {})});
  }
  return {tracked, untracked};
}

function thesisRows(input) {
  if (!Array.isArray(input)) fail('member theses');
  return input.map(row => {
    own(row, 'member thesis'); identifier(row.opportunityId, 'thesis opportunity');
    sourceURL(row.sourceUrl, 'thesis source'); text(row.condition, 'member condition', 4000);
    if (row.active !== undefined && typeof row.active !== 'boolean') fail('thesis activation');
    return copy(row);
  });
}

/** Source links explain relevance. Free-text member conditions are deliberately not evaluated. */
export function revisitMatches(editionInput, portfolioInput, changes, memberTheses = []) {
  const edition = validateEconomyEdition(editionInput), portfolio = validatePortfolio(portfolioInput);
  if (!Array.isArray(changes)) fail('changes');
  const theses = thesisRows(memberTheses), targets = new Map();
  for (const construction of edition.constructions) {
    const id = construction.opportunityId || construction.id;
    const opportunity = portfolio.opportunities.find(row => row.id === id);
    targets.set(id, {id, constructionId: construction.id, opportunityId: opportunity?.id || null,
      title: construction.title, capabilities: construction.capabilities,
      links: construction.watch.map(row => ({sourceUrl: row.sourceUrl, condition: row.condition}))});
  }
  for (const opportunity of portfolio.opportunities) {
    const target = targets.get(opportunity.id) || {id: opportunity.id, constructionId: null,
      opportunityId: opportunity.id, title: opportunity.title, capabilities: opportunity.capabilities, links: []};
    target.title = opportunity.title;
    target.capabilities = opportunity.capabilities;
    target.memberCondition = opportunity.frontierDependency || null;
    target.links.push(...opportunity.sources.map(sourceUrl => ({sourceUrl, condition: null})));
    target.links.push(...theses.filter(row => row.opportunityId === opportunity.id && row.active !== false));
    targets.set(opportunity.id, target);
  }
  const matches = [];
  for (const change of changes) {
    if (change.acknowledgedAt) continue;
    if (!CHANGE_KINDS.includes(change.kind) || change.sourceIdentity !== sourceIdentity(change.sourceUrl)
        || !/^source-[a-f0-9]{64}$/.test(change.id)) fail('revisit change');
    for (const target of targets.values()) {
      const links = target.links.filter(row => sourceIdentity(row.sourceUrl) === change.sourceIdentity);
      if (!links.length) continue;
      const signalId = sourceSignalId(change.id, target.id);
      const opportunity = portfolio.opportunities.find(row => row.id === target.opportunityId);
      if (opportunity && portfolio.judgments.some(row => row.opportunityId === opportunity.id
          && row.opportunityRevision === opportunity.revision && row.signalIds.includes(signalId))) continue;
      const conditions = [...links.map(row => row.condition), target.memberCondition].filter(Boolean);
      const uniqueConditions = [...new Map(conditions.map(value => [JSON.stringify(value), value])).values()];
      matches.push({id: change.id + ':' + target.id, changeId: change.id, signalId,
        constructionId: target.constructionId, opportunityId: target.opportunityId, title: copy(target.title),
        capabilities: [...target.capabilities], sourceUrl: change.sourceUrl, sourceIdentity: change.sourceIdentity,
        sourceVersion: change.sourceVersion, observedAt: change.observedAt, kind: change.kind,
        conditions: uniqueConditions, conditionEvaluated: false,
        evidenceKind: 'primary-metadata', change: copy(change)});
    }
  }
  return freeze(matches);
}

export function recordRevisitSignals(input, matches, lang = 'en') {
  let portfolio = validatePortfolio(input);
  const grouped = new Map();
  for (const match of matches) {
    if (match.conditionEvaluated !== false || match.evidenceKind !== 'primary-metadata') fail('revisit evidence');
    if (!match.opportunityId) continue; // Public proposals acquire a target only after a member retains them.
    if (!portfolio.opportunities.some(row => row.id === match.opportunityId)
        || match.signalId !== sourceSignalId(match.changeId, match.opportunityId)) fail('signal target');
    if (!grouped.has(match.signalId)) grouped.set(match.signalId, []);
    grouped.get(match.signalId).push(match);
  }
  for (const [id, rows] of grouped) {
    const existing = portfolio.signals.find(row => row.id === id);
    if (existing) {
      if (JSON.stringify(existing.opportunityIds) !== JSON.stringify([rows[0].opportunityId])) fail('immutable signal target');
      continue;
    }
    const row = rows[0], tags = [...new Set(rows.flatMap(item => item.capabilities))];
    const fr = lang === 'fr', health = ['source-unavailable','source-recovered'].includes(row.kind);
    portfolio = addSignal(portfolio, {id, title: (fr ? 'Source à réexaminer : ' : 'Source to reassess: ') + (row.change.title || row.sourceVersion).slice(0,170),
      summary: (fr ? 'Changement observé : ' : 'Observed change: ') + row.kind + '. ' +
        (fr ? 'Correspondance explicite de source. La condition de la thèse et le résultat économique restent à établir.'
          : 'Explicit source link match. The thesis condition and economic outcome remain unestablished.'),
      sourceUrl: row.sourceUrl, observedAt: row.observedAt.slice(0,10), capabilities: tags, opportunityIds: [row.opportunityId],
      provenance: health ? 'member-recorded' : 'source-reported', effect: 'uncertain',
      relevanceNote: (fr ? 'Liens concernés : ' : 'Linked records: ') + rows.map(item => item.opportunityId || item.constructionId).join(', ')});
  }
  return portfolio;
}

function normalizeOpportunity(record) {
  const normalized = createPortfolio({opportunities: [{...record, id: record.id || 'economy-draft'}]}).opportunities[0];
  if (!record.id) delete normalized.id;
  return normalized;
}
export function captureEconomy(construction, lang = 'en') {
  const t = field => tr(construction[field], lang), fr = lang === 'fr';
  const participants = construction.participants.map(row =>
    tr(row.role,lang) + ': ' + tr(row.contribution,lang) + ' / ' + tr(row.outsideOption,lang) + ' / ' + tr(row.reasonToJoin,lang)).join('\n');
  return normalizeOpportunity({id: construction.opportunityId || construction.id, title: t('title'),
    outcome: t('outcome') + '\n' + (fr ? 'Bénéficiaire : ' : 'Beneficiary: ') + t('beneficiary'),
    constraint: t('obstruction'), productiveMeans: t('arrangement') + '\n' + t('missingMeans') + '\n' +
      (fr ? 'Moyens à conserver : ' : 'Asset to retain: ') + t('retainedAsset'),
    capturePath: t('capturePath'), frontierDependency: t('reopenWhen'), strongestAlternative: t('strongestAlternative'),
    decisiveExperiment: t('decisiveExperiment'), nextPossibility: t('successor'), capabilities: construction.capabilities,
    assetIds: [], sources: [...new Set([...construction.sources.map(row => row.url), ...construction.watch.map(row => row.sourceUrl)])],
    status: 'explore', evidenceKind: 'hypothesis', evidenceNote: t('limits') + '\n\n' +
      (fr ? 'Participation proposée et solutions de rechange :\n' : 'Proposed participation and outside options:\n') + participants,
    parentIds: [], revision: 1});
}

/** Compose selected published means into an explicit draft; no prose inference or autonomous execution. */
function shortened(value, maximum) {
  if (value.length <= maximum) return value;
  let result = '';
  for (const character of value) {
    if (result.length + character.length > Math.max(0, maximum - 1)) break;
    result += character;
  }
  return result + (maximum ? '…' : '');
}
function summaryList(rows, maximum) {
  const each = Math.max(0, Math.floor((maximum - Math.max(0, rows.length - 1)) / rows.length));
  return rows.map(row => shortened(row, each)).join('\n');
}
export function constructArrangement(input, editionInput, lang = 'en') {
  own(input, 'arrangement input');
  const objective = text(input.objective, 'objective', ARRANGEMENT_LIMITS.objective);
  const beneficiary = text(input.beneficiary, 'beneficiary', ARRANGEMENT_LIMITS.beneficiary);
  const obstruction = text(input.obstruction, 'obstruction', ARRANGEMENT_LIMITS.obstruction);
  strings(input.signalIds, 'selected signal IDs'); if (!input.signalIds.length) fail('selected means');
  const edition = validateEdition(copy(editionInput)), byId = new Map(edition.signals.map(row => [row.id,row]));
  const signals = input.signalIds.map(id => { if (!byId.has(id)) fail('unknown selected means'); return byId.get(id); });
  if (input.id !== undefined) identifier(input.id, 'arrangement id');
  const fr = lang === 'fr', t = (en, french) => fr ? french : en;
  const components = signals.map(row => ({signalId: row.id, title: tr(row.headline,lang),
    productiveMeans: tr(row.retainedAsset,lang), reported: tr(row.reported,lang), evidence: row.evidence,
    alternative: tr(row.strongestAlternative,lang), sourceUrl: row.source.url,
    sourceDate: row.sourceDate, limits: tr(row.limits,lang)}));
  const selected = components.map(row => '• ' + row.title + ': ' + row.productiveMeans).join('\n');
  const unresolved = [
    t('Build and test the connector that removes the stated obstruction.', 'Construire et tester le connecteur qui lève l’obstacle déclaré.'),
    t('Find the strongest complete route to the member’s outcome; component alternatives alone do not settle that comparison.',
      'Trouver la meilleure voie complète vers le résultat du membre; les solutions de rechange des composants ne suffisent pas à trancher.'),
    t('Agree on observable acceptance with the beneficiary, voluntary participation and required rights.',
      'Définir avec le bénéficiaire une acceptation observable, une participation volontaire et les droits requis.'),
    t('Measure construction, failed attempts, verification, delivery, maintenance and funding needs; unknown costs remain unknown.',
      'Mesurer construction, essais infructueux, vérification, livraison, entretien et financement; les coûts inconnus restent inconnus.'),
  ];
  const sources = [...new Set(signals.flatMap(row => [row.source.url, ...(row.additionalSources || []).map(s => typeof s === 'string' ? s : s.url)]))];
  const condensed = t('Condensed component summaries; complete descriptions, limits and sources are retained in the compiled brief.',
    'Résumés abrégés des composants; descriptions complètes, limites et sources conservées dans le plan compilé.');
  const opportunity = normalizeOpportunity({...(input.id ? {id: input.id} : {}), title: shortened(objective.trim().replace(/\s+/gu,' '),160),
    outcome: objective + '\n' + t('Beneficiary: ', 'Bénéficiaire : ') + beneficiary,
    constraint: obstruction,
    productiveMeans: t('Construct the connector between the selected means and the member’s recorded outcome. Test whether it removes the recorded obstruction.\n',
      'Construire le connecteur entre les moyens sélectionnés et le résultat consigné du membre. Tester s’il lève l’obstacle consigné.\n') +
      condensed + '\n' + summaryList(components.map(row => row.title + ': ' + row.productiveMeans), 1900),
    capturePath: t('Proposed route: jointly design observable acceptance, voluntary participation, rights, required funding and allocation of value with the beneficiary. Demand, agreed terms and actual financing remain to establish.',
      'Voie proposée : concevoir ensemble acceptation observable, participation volontaire, droits, financement requis et répartition de la valeur avec le bénéficiaire. Demande, modalités convenues et financement réel restent à établir.'),
    frontierDependency: condensed + '\n' + summaryList(components.map(row => row.title + ': ' + row.reported), 2200),
    strongestAlternative: unresolved[1] + '\n' + condensed + '\n' + summaryList(components.map(row => row.title + ': ' + row.alternative), 2000),
    decisiveExperiment: t('Freeze one representative beneficiary case and an observable acceptance contract for the exact outcome recorded above. Compare the strongest complete alternative with the proposed combination. Preserve the requested outcome and actual constraints; test whether the connector removes the recorded obstruction. Record failures and residual obligations.\n',
      'Fixer un cas représentatif du bénéficiaire et une acceptation observable du résultat exact consigné ci-dessus. Comparer la meilleure solution complète et la combinaison proposée. Conserver le résultat demandé et les contraintes réelles; tester si le connecteur lève l’obstacle consigné. Consigner échecs et obligations résiduelles.\n') + unresolved[3],
    nextPossibility: t('Retain the accepted connector, measured failure boundaries and reusable component interfaces; identify the next outcome they could make reachable.',
      'Conserver le connecteur accepté, ses limites mesurées et les interfaces réutilisables; identifier le prochain résultat qu’ils pourraient rendre accessible.'),
    capabilities: [...new Set(signals.flatMap(row => row.capabilities))], assetIds: [], sources,
    status: 'explore', evidenceKind: 'hypothesis', evidenceNote: t('Member-authored objective and deterministic composition of selected published means. Component evidence does not demonstrate the combination or economic viability.',
      'Objectif du membre et composition déterministe de moyens publiés sélectionnés. Les preuves des composants ne démontrent ni la combinaison ni sa viabilité économique.'),
    parentIds: [], revision: 1});
  const original = {objective, beneficiary, obstruction, signalIds: [...input.signalIds], ...(input.id ? {id: input.id} : {})};
  const brief = ['# ' + objective, '', t('Beneficiary: ', 'Bénéficiaire : ') + beneficiary,
    t('Obstruction: ', 'Obstacle : ') + obstruction, '', '## ' + t('Selected productive means', 'Moyens productifs sélectionnés'), selected,
    ...components.flatMap(row => ['', '### ' + row.title, t('Reported finding: ', 'Résultat rapporté : ') + row.reported,
      t('Component alternative: ', 'Solution de rechange du composant : ') + row.alternative,
      t('Evidence scope: ', 'Périmètre des preuves : ') + row.limits,
      t('Source date: ', 'Date de la source : ') + row.sourceDate, row.sourceUrl]),
    '', '## ' + t('Decisive experiment', 'Essai décisif'), opportunity.decisiveExperiment,
    '', '## ' + t('Proposed productive arrangement', 'Arrangement productif proposé'), opportunity.capturePath,
    '', '## ' + t('What remains to construct and establish', 'Ce qui reste à construire et à établir'), ...unresolved.map(row => '- ' + row),
    '', '## Sources', ...sources.map(url => '- ' + url)].join('\n');
  return freeze({opportunity, original, components, unresolved, brief});
}
