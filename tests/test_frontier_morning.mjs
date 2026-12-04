import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, webcrypto} from 'node:crypto';
import {buildMorningBrief, buildOpportunityWire, exportMorningBrief, MORNING_SCHEMA} from '../docs/research/frontier-omega-alpha/frontier-morning-core.mjs';
import {terminalEdition} from '../docs/research/frontier-omega-alpha/frontier-terminal-editorial.mjs';
import {economyEdition} from '../docs/research/frontier-omega-alpha/frontier-economy-editorial.mjs';
import {createSourceMemory, observeSourceBytes, parseSourceMemory, exportSourceMemory, acknowledgeChanges, captureEconomy} from '../docs/research/frontier-omega-alpha/frontier-economy-core.mjs';
import {createPortfolio, setPortfolioFocus, upsertOpportunity, createExperiment, recordExperimentResult, linkedAssets} from '../docs/research/frontier-omega-alpha/opportunity-portfolio-core.mjs';
import {seedPortfolio} from '../docs/research/frontier-omega-alpha/opportunity-portfolio-seed.mjs';

const clone = value => JSON.parse(JSON.stringify(value));
const NOW = '2026-11-29T23:00:00Z';
const START = '2026-11-28T23:00:00Z';
const BEFORE = '2026-11-28T22:00:00Z';
const RECENT = '2026-11-29T22:00:00Z';
function oldEditions() {
  const terminal = clone(terminalEdition), economy = clone(economyEdition);
  for (const row of terminal.signals) {
    row.sourceDate = '2026-11-01';
    for (const source of row.additionalSources || []) if (typeof source !== 'string' && source.sourceDate) source.sourceDate = '2026-11-01';
  }
  for (const row of economy.constructions) for (const source of row.sources) source.sourceDate = '2026-11-01';
  return {terminalEdition: terminal, economyEdition: economy};
}
const base = () => ({now: NOW, windowStart: START, ...oldEditions()});
function paper(ref = '2611.34584v1', extra = {}) {
  return {id: 'arxiv:' + ref, identity: 'arxiv:' + ref.split('v')[0], source: 'arxiv', source_version: ref,
    title: 'A dated primary source', url: 'https://arxiv.org/abs/' + ref,
    source_published_at: '2026-11-25', source_published_precision: 'day', intake_observed_at: '2026-11-26T12:00:00Z',
    source_status: 'available', metadata_status: 'current', primary_sha256: 'b'.repeat(64),
    stream: 'possible-now', decision: 'watch', ...extra};
}
function envelope(rows = [paper()], checkedAt = RECENT, status) {
  const records = rows.map(row => ({...row, source_checked_at: checkedAt,
    source_fetched_at: row.source_status === 'available' ? checkedAt : BEFORE,
    metadata_status: row.source_status === 'available' ? 'current' : 'retained',
    error: row.source_status === 'available' ? null : {kind: 'upstream-unavailable', http_status: 503}}));
  const feed = {schema: 'frontier-omega-alpha/terminal-feed-v1', checked_at: checkedAt,
    source_commit: 'a'.repeat(40), workflow_run: String(Date.parse(checkedAt)),
    status: status || (!records.length ? 'empty' : records.every(row => row.source_status === 'available') ? 'complete' : 'partial'), records};
  const bytes = new TextEncoder().encode(JSON.stringify(feed));
  const release = {source_commit: feed.source_commit, workflow_run: feed.workflow_run,
    terminal_feed_sha256: createHash('sha256').update(bytes).digest('hex')};
  return {feed, bytes, release};
}
async function observe(memory, env) { return (await observeSourceBytes(memory, env.bytes, env.release, webcrypto)).memory; }
async function versionChange(portfolio = null) {
  const first = envelope([paper()], BEFORE), second = envelope([paper('2611.34584v2', {intake_observed_at: RECENT})], RECENT);
  const memory = await observe(await observe(createSourceMemory(), first), second);
  return {first, second, memory, brief: buildMorningBrief({...base(), feed: second.feed, memory, portfolio})};
}

test('real bilingual editions produce a read-only brief without adopting seeded examples', () => {
  for (const lang of ['en', 'fr']) {
    const portfolio = seedPortfolio(lang), inputs = {now: NOW, terminalEdition, economyEdition, portfolio};
    const before = JSON.stringify(inputs), brief = buildMorningBrief(inputs);
    assert.equal(brief.schema, MORNING_SCHEMA); assert.equal(brief.focusOpportunityId, null); assert.equal(brief.focus, null);
    assert.equal(brief.openings.length, 11); assert.equal(brief.openings.filter(row => row.kind === 'construction').length, 4);
    assert.ok(brief.openings.every(row => row.title.en && row.title.fr && row.nextAction.en && row.nextAction.fr));
    assert.ok(brief.openings.filter(row => row.kind === 'construction').every(row => row.evidence === 'hypothesis'));
    assert.ok(brief.means.length); assert.ok(brief.means.every(row => row.kind === 'instrument' && row.scope === 'public-instrument' && row.ownershipEstablished === false));
    assert.ok(brief.actions.every(row => !row.opportunityId && !row.experimentId));
    assert.equal(JSON.stringify(inputs), before); assert.ok(Object.isFrozen(brief)); assert.ok(Object.isFrozen(brief.openings[0].title));
  }
});

test('hourly checks, fetch timestamps and editorial review times create no events', async () => {
  const initial = envelope([paper()], BEFORE), later = envelope([paper()], RECENT);
  const memory = await observe(await observe(createSourceMemory(), initial), later);
  const brief = buildMorningBrief({...base(), feed: later.feed, memory});
  assert.equal(brief.updates.length, 0); assert.equal(brief.revisit.length, 0); assert.equal(brief.coverage.historyCount, 0);
  assert.equal(brief.coverage.checkedAt, RECENT); assert.equal(brief.coverage.baselineCoversWindow, true);
  assert.ok(brief.openings.every(row => !row.recent && row.recommendationBasis === 'editorial-selection'));
  const changedReview = base(); changedReview.terminalEdition.checkedAt = NOW; changedReview.economyEdition.checkedAt = NOW;
  assert.equal(buildMorningBrief({...changedReview, feed: later.feed, memory}).updates.length, 0);
});

test('first local baseline can show a real recent public intake of an older paper', async () => {
  const env = envelope([paper('2611.34813v1', {intake_observed_at: '2026-11-29T18:56:30Z'})]);
  const memory = await observe(createSourceMemory(), env);
  const brief = buildMorningBrief({...base(), feed: env.feed, memory});
  assert.equal(brief.coverage.historyCount, 0); assert.equal(brief.coverage.baselineCoversWindow, false); assert.equal(brief.revisit.length, 0);
  assert.equal(brief.updates.length, 1); const row = brief.updates[0];
  assert.equal(row.kind, 'watch-intake'); assert.deepEqual(row.kinds, ['watch-intake']);
  assert.equal(row.publishedAt, '2026-11-25'); assert.equal(row.publishedPrecision, 'day'); assert.equal(row.publicationInWindow, null);
  assert.equal(row.intakeObservedAt, '2026-11-29T18:56:30Z'); assert.equal(row.observedAt.length, 0);
  assert.ok(!row.kinds.includes('version-added')); assert.ok(!brief.openings.some(opening => opening.updateIds.includes(row.id)));
  assert.ok(brief.actions.some(action => action.kind === 'inspect-source' && action.sourceUrl === row.sourceUrl));
});

test('a cold return preserves recent publication evidence from saved baseline memory when the feed is unavailable', async () => {
  for (const [publishedAt, precision] of [['2026-11-29', 'day'], ['2026-11-29T18:00:00Z', 'second']]) {
    const env = envelope([paper('2611.34813v1', {source_published_at: publishedAt,
      source_published_precision: precision, intake_observed_at: null})]);
    const memory = parseSourceMemory(exportSourceMemory(await observe(createSourceMemory(), env)));
    assert.equal(memory.changes.length, 0, 'the saved first observation is a baseline, not a version event');
    const online = buildMorningBrief({...base(), feed: env.feed, memory});
    const offline = buildMorningBrief({...base(), feed: null, feedError: true, memory});
    assert.equal(online.updates.length, 1); assert.equal(offline.updates.length, 1);
    const update = offline.updates[0];
    assert.equal(update.id, online.updates[0].id); assert.equal(update.sourceVersion, '2611.34813v1');
    assert.equal(update.sourceUrl, env.feed.records[0].url); assert.equal(update.publishedAt, publishedAt);
    assert.equal(update.publishedPrecision, precision); assert.equal(update.at, publishedAt);
    assert.equal(update.publicationInWindow, precision === 'day' ? 'day-overlap' : 'exact');
    assert.deepEqual(update.kinds, ['source-publication']); assert.deepEqual(update.basis, ['publisher-date']);
    assert.equal(update.events.length, 1); assert.equal(update.stateBasis, 'local-source-memory');
    assert.equal(update.stateObservedAt, RECENT); assert.deepEqual(update.observedAt, []); assert.deepEqual(update.changeIds, []);
    assert.equal(offline.revisit.length, 0); assert.ok(offline.openings.every(row => !row.updateIds.includes(update.id)));
    assert.equal(offline.coverage.snapshotPresent, false); assert.equal(offline.coverage.feedStatus, 'unavailable');
    assert.equal(offline.coverage.checkedAt, null); assert.equal(offline.coverage.observedThrough, RECENT);
    assert.equal(offline.coverage.historyCount, 0); assert.equal(offline.coverage.refreshFailed, true);
    const expired = buildMorningBrief({...base(), now: '2026-12-01T23:00:00Z', windowStart: '2026-11-30T23:00:00Z', memory, feedError: true});
    assert.equal(expired.updates.length, 0, 'a retained publication is still subject to the requested date window');
  }
});

test('a selected new version groups its intake and local observation, with exact source-family relevance', async () => {
  const portfolio = seedPortfolio(), {memory, second} = await versionChange(portfolio);
  const unrelated = paper('2611.34462v2', {title: 'A dated primary source', intake_observed_at: RECENT});
  const withOther = envelope([...second.feed.records, unrelated], '2026-11-29T22:30:00Z');
  const finalMemory = await observe(memory, withOther);
  const brief = buildMorningBrief({...base(), feed: withOther.feed, memory: finalMemory, portfolio});
  const update = brief.updates.find(row => row.sourceVersion === '2611.34584v2');
  assert.deepEqual(new Set(update.kinds), new Set(['version-added', 'watch-intake']));
  assert.equal(brief.updates.filter(row => row.sourceVersion === '2611.34584v2').length, 1); assert.equal(update.conditionEvaluated, false);
  const target = brief.openings.find(row => row.constructionId === 'economy-flexible-compute');
  assert.equal(target.recent, true); assert.deepEqual(target.updateIds, [update.id]);
  assert.equal(brief.revisit.length, 2); // Public construction and separate authored seed both explicitly cite PARK.
  assert.ok(brief.revisit.every(row => row.sourceIdentity === 'arxiv:2611.34584' && row.conditionEvaluated === false && !row.focused));
  assert.deepEqual(new Set(brief.revisit.map(row => row.scope)), new Set(['public-construction', 'open-portfolio']));
  assert.equal(brief.updates.find(row => row.sourceVersion === '2611.34462v2').title, update.title);
});

test('source access loss and recovery remain health notices rather than capability improvements', async () => {
  const first = envelope([paper()], BEFORE), lost = envelope([paper(undefined, {source_status: 'unavailable'})], '2026-11-29T20:00:00Z');
  const recovered = envelope([paper()], RECENT);
  const memory = await observe(await observe(await observe(createSourceMemory(), first), lost), recovered);
  const brief = buildMorningBrief({...base(), feed: recovered.feed, memory});
  assert.equal(brief.updates.length, 1); assert.equal(brief.updates[0].availabilityOnly, true);
  assert.equal(brief.updates[0].kind, 'source-recovered'); assert.equal(brief.updates[0].at, RECENT);
  assert.deepEqual(new Set(brief.updates[0].kinds), new Set(['source-unavailable', 'source-recovered']));
  assert.ok(brief.openings.every(row => !row.recent)); assert.ok(brief.revisit.every(row => row.availabilityOnly && row.conditionEvaluated === false));
  assert.ok(!brief.actions.some(row => row.kind === 'inspect-source'));
});

test('publication days overlap boundaries without inventing an hour or exact version publication', () => {
  const day = envelope([paper(undefined, {source_published_at: '2026-11-28'})]);
  const brief = buildMorningBrief({...base(), feed: day.feed});
  assert.equal(brief.updates.length, 1); assert.equal(brief.updates[0].publicationInWindow, 'day-overlap');
  assert.equal(brief.updates[0].events[0].precision, 'day'); assert.equal(brief.updates[0].events[0].approximate, true);
  const opening = brief.openings.find(row => row.constructionId === 'economy-flexible-compute');
  assert.equal(opening.timingPrecision, 'day-overlap'); assert.match(opening.whyNow.en, /overlaps.*unknown/);
  const exactStart = envelope([paper(undefined, {source_published_at: START, source_published_precision: 'second'})]);
  assert.equal(buildMorningBrief({...base(), feed: exactStart.feed}).updates.length, 0);
  const exactEnd = envelope([paper(undefined, {source_published_at: NOW, source_published_precision: 'second'})]);
  assert.equal(buildMorningBrief({...base(), feed: exactEnd.feed}).updates[0].publicationInWindow, 'exact');
  const future = envelope([paper(undefined, {source_published_at: '2026-11-30', intake_observed_at: '2026-11-30T00:00:00Z'})]);
  const ignored = buildMorningBrief({...base(), feed: future.feed});
  assert.equal(ignored.updates.length, 0); assert.equal(ignored.coverage.dateIssues.length, 2);
  assert.ok(ignored.coverage.gaps.includes('source-date-issues'));
});

test('unavailable, empty, partial and stale snapshots keep distinct honest coverage', () => {
  const missing = buildMorningBrief(base());
  assert.equal(missing.coverage.feedStatus, 'unavailable'); assert.equal(missing.coverage.snapshotPresent, false);
  const empty = buildMorningBrief({...base(), feed: envelope([]).feed});
  assert.equal(empty.coverage.feedStatus, 'empty'); assert.equal(empty.coverage.snapshotPresent, true); assert.equal(empty.coverage.counts.selected, 0);
  const partial = buildMorningBrief({...base(), feed: envelope([paper(), paper('2611.34462v1', {source_status: 'unavailable'})]).feed});
  assert.equal(partial.coverage.feedStatus, 'partial'); assert.deepEqual(partial.coverage.counts, {selected: 2, available: 1, unavailable: 1, invalid: 0, held: 0});
  const stale = buildMorningBrief({...base(), feed: envelope([paper()], '2026-11-29T18:00:00Z').feed, feedError: true});
  assert.equal(stale.coverage.stale, true); assert.equal(stale.coverage.refreshFailed, true); assert.equal(stale.coverage.checkedAt, '2026-11-29T18:00:00Z');
  assert.ok(stale.coverage.gaps.includes('stale-published-snapshot')); assert.ok(stale.coverage.gaps.includes('refresh-failed'));
});

test('newer local history and an older published feed keep separate clocks and source state', async () => {
  const first = envelope([paper()], BEFORE), lost = envelope([paper(undefined, {source_status: 'unavailable'})], RECENT);
  const memory = await observe(await observe(createSourceMemory(), first), lost);
  const brief = buildMorningBrief({...base(), feed: first.feed, memory});
  assert.equal(brief.coverage.historyAheadOfFeed, true); assert.equal(brief.coverage.checkedAt, BEFORE); assert.equal(brief.coverage.observedThrough, RECENT);
  assert.ok(brief.coverage.gaps.includes('published-snapshot-behind-local-history'));
  assert.equal(brief.updates[0].sourceStatus, 'unavailable'); assert.equal(brief.updates[0].stateBasis, 'local-source-memory');
  assert.equal(brief.updates[0].stateObservedAt, RECENT); assert.equal(brief.updates[0].availabilityOnly, true);
  const earlier = buildMorningBrief({...base(), now: '2026-11-29T21:00:00Z', feed: first.feed, memory});
  assert.equal(earlier.updates.length, 0); assert.equal(earlier.revisit.length, 0); assert.ok(earlier.coverage.gaps.includes('local-snapshot-after-window'));
});

test('a later source-date correction replaces an older feed publication claim without erasing the correction', async () => {
  const initial = envelope([paper(undefined, {source_published_at: '2026-11-29'})], '2026-11-29T12:00:00Z');
  const corrected = envelope([paper(undefined, {source_published_at: '2026-11-25', title: 'Corrected source metadata'})], RECENT);
  const memory = await observe(await observe(createSourceMemory(), initial), corrected);
  const brief = buildMorningBrief({...base(), feed: initial.feed, memory});
  assert.equal(brief.updates.length, 1); assert.equal(brief.updates[0].kind, 'metadata-revised');
  assert.equal(brief.updates[0].title, 'Corrected source metadata'); assert.equal(brief.updates[0].publishedAt, '2026-11-25');
  assert.equal(brief.updates[0].publicationInWindow, null); assert.ok(!brief.updates[0].kinds.includes('source-publication'));
  assert.equal(brief.updates[0].stateBasis, 'local-source-memory'); assert.equal(brief.coverage.checkedAt, initial.feed.checked_at);
  const offline = buildMorningBrief({...base(), feed: null, feedError: true, memory});
  assert.equal(offline.updates.length, 1); assert.equal(offline.updates[0].publishedAt, '2026-11-25');
  assert.deepEqual(offline.updates[0].kinds, ['metadata-revised']);
  assert.deepEqual(offline.updates[0].changeIds, brief.updates[0].changeIds);
});

test('acknowledgments suppress reassessment without erasing dated history; discarded history stays explicit', async () => {
  const {memory, second} = await versionChange();
  const acknowledged = acknowledgeChanges(memory, memory.changes.map(row => row.id), NOW);
  const truncated = clone(acknowledged); truncated.retention.discardedChanges = 7;
  const brief = buildMorningBrief({...base(), feed: second.feed, memory: truncated});
  assert.equal(brief.revisit.length, 0); assert.equal(brief.updates.length, 1); assert.equal(brief.coverage.historyCount, 1);
  assert.equal(brief.coverage.discardedChanges, 7); assert.equal(brief.coverage.historyTruncated, true);
  assert.ok(brief.coverage.gaps.includes('discarded-source-history'));
  const later = buildMorningBrief({...base(), now: '2026-12-01T23:00:00Z', windowStart: '2026-11-30T23:00:00Z', feed: second.feed, memory});
  assert.equal(later.updates.length, 0); assert.ok(later.revisit.length); assert.ok(later.revisit.every(row => !row.inWindow));
});

test('only an explicit focus changes personal action and means; no matching or adoption is inferred', async () => {
  const seed = seedPortfolio(), focused = setPortfolioFocus(seed, 'capacity-rights');
  const {memory, second} = await versionChange(focused);
  const brief = buildMorningBrief({...base(), feed: second.feed, memory, portfolio: focused});
  assert.equal(brief.focusOpportunityId, 'capacity-rights'); assert.equal(brief.focus.id, 'capacity-rights');
  assert.equal(brief.revisit.filter(row => row.focused).length, 1);
  assert.equal(brief.actions[0].kind, 'revisit'); assert.equal(brief.actions[0].opportunityId, 'capacity-rights');
  assert.ok(brief.actions.some(row => row.kind === 'prepare-experiment' && row.opportunityId === 'capacity-rights'));
  assert.deepEqual(brief.means.map(row => row.assetId), linkedAssets(focused, 'capacity-rights').map(row => row.id));
  assert.ok(brief.means.every(row => row.scope === 'linked-to-focus' && !row.ownershipEstablished));
  assert.equal(seed.focusOpportunityId, null); assert.equal(seed.experiments.length, 0);
  const privateText = exportMorningBrief(brief, 'en');
  assert.ok(privateText.includes(focused.opportunities[0].id)); assert.ok(privateText.includes(focused.opportunities[0].outcome));
  assert.ok(privateText.includes(focused.opportunities[0].constraint)); assert.ok(privateText.includes(brief.window.to));
});

test('download includes the chosen focus and public revisit context without unrelated private ambitions', async () => {
  let portfolio = seedPortfolio();
  portfolio = upsertOpportunity(portfolio, {id: 'private-other', title: 'PRIVATE unrelated laboratory ambition',
    outcome: 'PRIVATE undisclosed accepted outcome', frontierDependency: 'PRIVATE undisclosed reopening condition',
    sources: ['https://arxiv.org/abs/2611.34584v1']});
  portfolio = setPortfolioFocus(portfolio, 'capacity-rights');
  const {memory, second} = await versionChange(portfolio);
  const brief = buildMorningBrief({...base(), feed: second.feed, memory, portfolio});
  assert.ok(brief.revisit.some(row => row.opportunityId === 'private-other'), 'the complete internal Revisit queue is preserved');
  for (const lang of ['en', 'fr']) {
    const exported = exportMorningBrief(brief, lang);
    assert.ok(exported.includes(portfolio.opportunities[0].outcome));
    assert.ok(exported.includes(economyEdition.constructions[0].title[lang]));
    assert.doesNotMatch(exported, /PRIVATE|private-other/);
  }
});

test('one latest unfinished frozen plan for the current revision is offered without execution', () => {
  let portfolio = setPortfolioFocus(seedPortfolio(), 'capacity-rights');
  const plan = {question: 'Does this accepted complete outcome work?', protocol: 'Execute the finite replay and compare the complete route.',
    acceptance: 'Meet the same accepted result.', strongestAlternative: 'Competent direct construction.', costScope: 'All replay and checking work.', createdAt: BEFORE};
  portfolio = createExperiment(portfolio, 'capacity-rights', plan);
  portfolio = createExperiment(portfolio, 'capacity-rights', {...plan, protocol: 'A second frozen, distinct procedure.'});
  const before = JSON.stringify(portfolio), brief = buildMorningBrief({...base(), portfolio});
  const actions = brief.actions.filter(row => row.kind === 'experiment');
  assert.equal(actions.length, 1); assert.equal(actions[0].experimentId, portfolio.experiments[1].id);
  assert.equal(actions[0].nextAction, portfolio.experiments[1].protocol); assert.ok(!brief.actions.some(row => row.kind === 'prepare-experiment'));
  assert.equal(JSON.stringify(portfolio), before);
  const changed = upsertOpportunity(portfolio, {...portfolio.opportunities[0], outcome: 'A changed accepted outcome.'});
  const revised = buildMorningBrief({...base(), portfolio: changed});
  assert.equal(revised.actions.filter(row => row.kind === 'experiment').length, 0); assert.equal(revised.actions.filter(row => row.kind === 'prepare-experiment').length, 1);
  assert.equal(changed.experiments.length, 2);
  const completed = recordExperimentResult(portfolio, portfolio.experiments[1].id, {outcome: 'inconclusive', observation: 'No accepted result yet.', evidenceUrls: [], costNote: 'Checking effort recorded locally.'});
  assert.equal(buildMorningBrief({...base(), portfolio: completed}).actions.find(row => row.kind === 'experiment').experimentId, portfolio.experiments[0].id);
});

test('captured public construction and portfolio source links deduplicate one exact target', async () => {
  const row = captureEconomy(economyEdition.constructions[0]);
  const portfolio = setPortfolioFocus(createPortfolio({opportunities: [row]}), row.id);
  const {brief} = await versionChange(portfolio);
  assert.equal(brief.revisit.length, 1); assert.equal(brief.revisit[0].constructionId, 'economy-flexible-compute');
  assert.equal(brief.revisit[0].opportunityId, row.id); assert.equal(brief.revisit[0].focused, true);
});

test('plain-text exports keep bilingual reasoning, source dates, next tests and scope', () => {
  const brief = buildMorningBrief({now: NOW, terminalEdition, economyEdition});
  for (const lang of ['en', 'fr']) {
    const text = exportMorningBrief(brief, lang);
    assert.ok(text.includes(brief.window.from) && text.includes(brief.window.to));
    for (const row of brief.openings) {
      assert.ok(text.includes(row.title[lang])); assert.ok(text.includes(row.nextAction[lang])); assert.ok(text.includes(row.limits[lang]));
      assert.ok(text.includes(row.sourceDates[0].sourceUrl));
    }
    assert.doesNotMatch(text, /undefined|\[object Object\]/);
  }
  assert.throws(() => exportMorningBrief(brief, 'de'), /MORNING_INVALID/);
});

test('malformed chronology and unsafe sources fail rather than fabricate a morning result', () => {
  assert.throws(() => buildMorningBrief({...base(), windowStart: NOW}), /window/);
  assert.throws(() => buildMorningBrief({...base(), now: '2026-02-30T12:00:00Z'}), /now/);
  assert.throws(() => buildMorningBrief({...base(), feed: envelope([paper(undefined, {url: 'javascript:alert(1)'})]).feed}), /URL/);
  assert.throws(() => buildMorningBrief({...base(), feed: envelope([paper()], '2026-11-30T00:00:00Z').feed}), /feed/);
  assert.throws(() => buildMorningBrief({...base(), portfolio: {...seedPortfolio(), focusOpportunityId: 'unknown'}}), /REFERENCE/);
});

test('opportunity wire preserves the entire catalogue and capture routes in both languages', () => {
  const brief=buildMorningBrief(base()),wire=buildOpportunityWire(brief);
  assert.equal(wire.linked.length,0);
  assert.equal(wire.ongoing.length,brief.openings.length);
  assert.equal(wire.unreviewed.length,0);
  assert.equal(wire.excludedCount,0);
  assert.ok(Object.isFrozen(wire));
  for(const {opening,matches} of wire.ongoing){
    assert.equal(matches.length,0);
    assert.ok(opening.capturePath.en && opening.capturePath.fr);
  }
  for(const lang of ['en','fr'])assert.ok(exportMorningBrief(brief,lang).includes(brief.openings[0].capturePath[lang]));
});

test('wire separates unmatched evidence from dated reviewed directions without inventing opportunities', async () => {
  const inputs=base();
  const source=inputs.terminalEdition.signals[0].source.url;
  const known=paper('2611.34813v1',{id:'linked-source',url:source,intake_observed_at:RECENT});
  const unknown=paper('2611.34814v1',{intake_observed_at:RECENT});
  const env=envelope([known,unknown]);
  const memory=await observe(createSourceMemory(),env);
  const brief=buildMorningBrief({...inputs,feed:env.feed,memory});
  const wire=buildOpportunityWire(brief);
  assert.equal(wire.linked.length+wire.ongoing.length,brief.openings.length);
  assert.ok(wire.linked.some(item=>item.opening.id===inputs.terminalEdition.signals[0].id));
  assert.ok(wire.linked.every(item=>item.matches.length>0));
  assert.equal(wire.unreviewed.length,1);
  assert.equal(wire.unreviewed[0].sourceUrl,unknown.url);
  assert.ok(wire.unreviewed[0].kinds.includes('watch-intake'));
  assert.notEqual(wire.unreviewed[0].publishedAt,wire.unreviewed[0].intakeObservedAt);
});

test('wire excludes availability-only and invalid observations even when linked', () => {
  const brief=buildMorningBrief(base());
  const opening=brief.openings[0];
  const synthetic={...brief,openings:[{...opening,updateIds:['access','bad','good']}],updates:[
    {id:'access',availabilityOnly:true,sourceStatus:'unavailable'},
    {id:'bad',availabilityOnly:false,sourceStatus:'invalid'},
    {id:'good',availabilityOnly:false,sourceStatus:'available'},
    {id:'unmatched',availabilityOnly:false,sourceStatus:'available'}
  ]};
  const before=JSON.stringify(synthetic),wire=buildOpportunityWire(synthetic);
  assert.deepEqual(wire.linked[0].matches.map(row=>row.id),['good']);
  assert.deepEqual(wire.unreviewed.map(row=>row.id),['unmatched']);
  assert.equal(wire.excludedCount,2);
  assert.equal(JSON.stringify(synthetic),before);
});
