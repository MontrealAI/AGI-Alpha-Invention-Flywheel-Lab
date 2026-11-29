/* SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash, webcrypto} from 'node:crypto';
import {
  WATCH_SCHEMA, FEED_SCHEMA, MAX_FEED_BYTES, MAX_WATCH_BYTES, safeSourceURL, safeInstrumentURL,
  localized, validateEdition, sourceAge, validateFeed, verifyFeedBytes,
  searchSignals, emptyWatchlist, parseWatchlist, exportWatchlist, saveJudgment,
  captureOpportunity, captureBrief,
} from '../docs/research/frontier-omega-alpha/frontier-terminal-core.mjs';
import {terminalEdition} from '../docs/research/frontier-omega-alpha/frontier-terminal-editorial.mjs';
import {createPortfolio, upsertOpportunity, validatePortfolio} from '../docs/research/frontier-omega-alpha/opportunity-portfolio-core.mjs';

const clone = value => structuredClone(value);
const at = '2026-11-29T12:00:00Z';
const now = Date.parse(at);
const revision = 'a'.repeat(40);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const encoded = value => new TextEncoder().encode(JSON.stringify(value));
function snapshot() {
  return {
    schema:FEED_SCHEMA, checked_at:at, source_commit:revision, workflow_run:'42',
    status:'complete', counts:{selected:1,available:1,unavailable:0,invalid:0,held:0},
    refresh:{scheduled_minutes:60,browser_poll_seconds:60,continuous:false},
    inbox:{head_commit:revision,selected_commit:revision,observed_at:at,status:'current',rejected_revisions:0},
    records:[{
      id:'arxiv:2611.09822v3',identity:'arxiv:2611.09822',source:'arxiv',source_version:'2611.09822v3',
      stream:'living-possibility-watch',decision:'test',url:'https://arxiv.org/abs/2611.09822v3',
      publisher_commit:revision,intake_observed_at:at,atlas_record_id:'watch-arxiv-2611.09822',
      title:'A versioned primary report',source_published_at:'2026-11-23',source_published_precision:'day',
      primary_sha256:'b'.repeat(64),source_status:'available',metadata_status:'current',
      source_checked_at:at,source_fetched_at:at,error:null,
    }],
  };
}
function bound(value = snapshot()) {
  const bytes = encoded(value);
  return {value,bytes,release:{source_commit:value.source_commit,workflow_run:value.workflow_run,terminal_feed_sha256:digest(bytes)}};
}

test('the actual bilingual edition produces valid portfolio records and bounded, source-attributed handoffs', () => {
  const prior = JSON.stringify(terminalEdition);
  const edition = validateEdition(terminalEdition);
  assert.equal(edition.signals.length, 7);
  assert.equal(new Set(edition.signals.map(row => row.id)).size, 7);
  assert.equal(edition.signals.filter(row => row.evidence === 'independently-replayed').length, 1);
  for (const lang of ['en','fr']) {
    for (const row of edition.signals) {
      const record = captureOpportunity(row, lang);
      const portfolio = upsertOpportunity(createPortfolio(), record);
      assert.equal(validatePortfolio(portfolio).opportunities.length, 1);
      assert.equal(record.title, localized(row.headline, lang));
      assert.equal(record.evidenceKind, row.evidence === 'independently-replayed' ? 'local-experiment' : 'source-reported');
      assert.equal(portfolio.judgments.length, 0, 'editorial selection does not create a member judgment');
      assert.equal(portfolio.assets.length, 0, 'a proposed retained asset is not already owned');
      const brief = captureBrief(row, lang, edition.editionDate);
      assert.ok(new TextEncoder().encode(brief).length <= 24576, row.id + ': ordinary mission handoff byte limit');
      for (const field of ['reported','possibility','strongestAlternative','nextAction','limits']) {
        assert.ok(brief.includes(localized(row[field], lang)), row.id + ':' + field);
      }
      assert.ok(brief.includes(row.source.url));
      assert.ok(brief.includes(row.sourceDate));
      assert.ok(brief.includes(edition.editionDate));
      if (row.toolHref) assert.ok(safeInstrumentURL(localized(row.toolHref,lang)));
    }
  }
  assert.equal(JSON.stringify(terminalEdition), prior, 'capture does not rewrite the editorial source');
});

test('invalid editorial identities, ambiguous evidence and unsafe sources fail before rendering', () => {
  const changes = [
    row => { delete row.id; }, row => { row.id=12; }, row => { row.id=['valid-looking']; },
    row => { row.opportunityId=12; }, row => { row.sourceDate='2026-02-30'; },
    row => { row.evidence='commercially-proven'; }, row => { row.decision='buy'; },
    row => { row.headline.fr=''; }, row => { row.source.url='javascript:alert(1)'; },
    row => { row.additionalSources=[{url:'https://reader:secret@example.org/'}]; },
    row => { row.toolHref={en:'https://example.org/tool',fr:'#economic-workspace'}; },
  ];
  for (const change of changes) {
    const edited=clone(terminalEdition); change(edited.signals[0]);
    assert.throws(() => validateEdition(edited), undefined, change.toString());
  }
  const duplicate=clone(terminalEdition);duplicate.signals.push(clone(duplicate.signals[0]));
  assert.throws(() => validateEdition(duplicate));
});

test('source links are HTTPS without credentials and instruments stay within explicit product routes', () => {
  assert.equal(safeSourceURL('https://example.org/report?v=2#scope'),'https://example.org/report?v=2#scope');
  for(const bad of ['javascript:alert(1)','data:text/html,x','http://example.org','//example.org','https://x:y@example.org/',null]) assert.equal(safeSourceURL(bad),null);
  for(const name of ['connection-discovery','capacity-genesis','capital-release','asset-factory']) {
    for(const suffix of ['','-fr']) assert.equal(safeInstrumentURL(`economic-lab/${name}${suffix}.html`),`economic-lab/${name}${suffix}.html`);
  }
  for(const bad of ['economic-lab/../wallet-check.js','economic-lab/connection-discovery.html?script=1','#access','//example.org','https://example.org/tool']) assert.equal(safeInstrumentURL(bad),null);
});

test('search intersects query, sector and saved identities without changing evidence', () => {
  const rows=terminalEdition.signals, before=JSON.stringify(rows);
  assert.deepEqual(searchSignals(rows,{query:'connection construction',lang:'en'}).map(row=>row.id),['connection-construction']);
  assert.deepEqual(searchSignals(rows,{query:'no-such-frontier-9f98b1'}),[]);
  const selected=rows[0];
  assert.deepEqual(searchSignals(rows,{saved:new Set([selected.id])}).map(row=>row.id),[selected.id]);
  assert.deepEqual(searchSignals(rows,{saved:new Set()}),[]);
  assert.ok(searchSignals(rows,{domain:'science'}).every(row=>row.domain==='science'));
  assert.deepEqual(searchSignals(rows,{query:'',domain:''}),rows);
  const custom=[{...selected,headline:{en:'A precise test',fr:'Énergie vérifiée'},reported:{en:'',fr:''},possibility:{en:'',fr:''}}];
  assert.equal(searchSignals(custom,{query:'energie verifiee',lang:'fr'}).length,1);
  assert.equal(JSON.stringify(rows),before);
});

test('saved judgments are explicit immutable records and reject malformed imports', () => {
  const empty=emptyWatchlist();
  const entry={id:'connection-construction',judgment:'watch',note:'Compare the operator alternative.',savedAt:at};
  const saved=saveJudgment(empty,entry);
  assert.deepEqual(empty,{schema:WATCH_SCHEMA,entries:[]});
  assert.deepEqual(parseWatchlist(JSON.stringify(saved)),saved);
  const revised=saveJudgment(saved,{...entry,judgment:'pass',note:'A capable existing route wins.',savedAt:'2026-11-29T12:00:01.100Z'});
  assert.equal(revised.entries.length,1);assert.equal(saved.entries[0].judgment,'watch');assert.equal(revised.entries[0].judgment,'pass');
  const invalid=[
    {...entry,id:undefined},{...entry,id:42},{...entry,id:['connection-construction']},
    {...entry,judgment:'guaranteed-profit'},{...entry,note:12},{...entry,savedAt:'2026-02-30T12:00:00Z'},
    {...entry,note:'x'.repeat(2001)},{...entry,account:'0xprivate'},
  ];
  for(const row of invalid) assert.throws(()=>parseWatchlist({schema:WATCH_SCHEMA,entries:[row]}));
  assert.throws(()=>parseWatchlist({schema:WATCH_SCHEMA,entries:[entry,entry]}));
  assert.throws(()=>parseWatchlist({schema:WATCH_SCHEMA,entries:[],secret:'x'}));
  assert.throws(()=>parseWatchlist('{'));
  assert.throws(()=>parseWatchlist(' '.repeat(512*1024+1)));
});

test('near-limit Unicode saved judgments export within the unchanged import byte guard', () => {
  const state=emptyWatchlist(),count=200,bytes=value=>new TextEncoder().encode(value).length;
  state.entries=Array.from({length:count},(_,index)=>({id:'boundary-'+index,judgment:'watch',note:'',savedAt:at}));
  const repeats=Math.floor((MAX_WATCH_BYTES-bytes(JSON.stringify(state))-128)/(count*bytes('界')));
  for(const row of state.entries)row.note='界'.repeat(repeats);
  state.entries.at(-1).note+='x'.repeat(MAX_WATCH_BYTES-1-bytes(JSON.stringify(state)));
  assert.equal(bytes(JSON.stringify(state)),MAX_WATCH_BYTES-1);
  assert.ok(bytes(JSON.stringify(state,null,2))>MAX_WATCH_BYTES);
  const original=clone(state),exported=exportWatchlist(state);
  assert.ok(bytes(exported)<=MAX_WATCH_BYTES);
  assert.deepEqual(parseWatchlist(exported),original);
  assert.deepEqual(state,original);
  assert.throws(()=>parseWatchlist('  '+exported),/too large/);
  const oversized=clone(state);oversized.entries.at(-1).note+='界';
  assert.throws(()=>exportWatchlist(oversized),/too large/);
});

test('source freshness describes the actual check time, including unavailable and future clocks', () => {
  assert.equal(sourceAge(at,now),'recent');
  assert.equal(sourceAge(at,now+3*60*60*1000),'recent');
  assert.equal(sourceAge(at,now+3*60*60*1000+1),'stale');
  assert.equal(sourceAge(at,now-5*60*1000-1),'future');
  assert.equal(sourceAge('2026-02-30T12:00:00Z',now),'unknown');
  assert.equal(sourceAge(at,NaN),'unknown');
});

test('a source snapshot is tied to exact bytes, source commit and publishing run', async () => {
  const {value,bytes,release}=bound();
  assert.deepEqual(validateFeed(value,release,now),value);
  assert.deepEqual(await verifyFeedBytes(bytes,release,webcrypto),value);
  const tampered=bytes.slice();tampered[tampered.length-2]^=1;
  await assert.rejects(verifyFeedBytes(tampered,release,webcrypto),/integrity/i);
  await assert.rejects(verifyFeedBytes(bytes,{...release,source_commit:'f'.repeat(40)},webcrypto),/release/i);
  await assert.rejects(verifyFeedBytes(bytes,{...release,workflow_run:'43'},webcrypto),/release/i);
  await assert.rejects(verifyFeedBytes(new Uint8Array(MAX_FEED_BYTES+1),release,webcrypto));
  await assert.rejects(verifyFeedBytes(bytes,release,{}));
  const badUTF8=new Uint8Array([0xff]);
  await assert.rejects(verifyFeedBytes(badUTF8,{...release,terminal_feed_sha256:digest(badUTF8)},webcrypto));
});

test('published release identities retain prerelease and build metadata without broadening saved identities', async () => {
  for(const [source,repository,version] of [
    ['lean4','leanprover/lean4','v1.2.3+cpu'],
    ['llama-cpp','ggml-org/llama.cpp','1.2.3-rc.1+cpu.x86-64'],
    ['rocm','ROCm/rocm-systems','therock-7.1.0+gfx942'],
  ]) {
    const value=snapshot();
    Object.assign(value.records[0],{id:source+':'+version,identity:source+':'+version,source,source_version:version,
      url:'https://github.com/'+repository+'/releases/tag/'+encodeURIComponent(version)});
    const {bytes,release}=bound(value);
    assert.deepEqual(await verifyFeedBytes(bytes,release,webcrypto),value);
  }
  const entry={id:'lean4:v1.2.3+cpu',judgment:'watch',note:'',savedAt:at};
  assert.throws(()=>parseWatchlist({schema:WATCH_SCHEMA,entries:[entry]}));
  const {value,release}=bound();
  for(const id of ['lean4:v1.2.3+cpu/escape','lean4:v1.2.3+<script>','lean4:v1.2.3+cpu\n']) {
    const invalid=clone(value);invalid.records[0].id=id;
    assert.throws(()=>validateFeed(invalid,release,now));
  }
});

test('bad source identities and contradictory availability timestamps fail closed', () => {
  const {value,release}=bound();
  const changes=[
    row=>{delete row.id;},row=>{row.id=22;},row=>{row.url='javascript:alert(1)';},
    row=>{row.primary_sha256='unverified';},row=>{row.source_fetched_at=null;},
    row=>{row.source_status='unavailable';row.metadata_status='current';},
    row=>{row.source_checked_at='2026-11-29T12:00:01Z';},
    row=>{row.source_fetched_at='2026-11-29T12:00:01Z';},
  ];
  for(const change of changes){const bad=clone(value);change(bad.records[0]);assert.throws(()=>validateFeed(bad,release,now),undefined,change.toString());}
  const duplicate=clone(value);duplicate.records.push(clone(duplicate.records[0]));assert.throws(()=>validateFeed(duplicate,release,now));
  const future=clone(value);future.checked_at='2026-11-29T12:10:00Z';assert.throws(()=>validateFeed(future,release,now));
});

test('an unsuccessful check can retain old source metadata without making it freshly fetched', () => {
  const {value,release}=bound();
  value.status='unavailable';value.counts={selected:1,available:0,unavailable:1,invalid:0,held:0};
  Object.assign(value.records[0],{source_status:'unavailable',metadata_status:'retained',source_fetched_at:null,error:{kind:'upstream-unavailable',http_status:503}});
  assert.equal(validateFeed(value,release,now).records[0].source_fetched_at,null);
  value.records[0].metadata_status='missing';value.records[0].title=null;value.records[0].primary_sha256=null;
  value.records[0].source_published_at=null;value.records[0].source_published_precision=null;
  assert.equal(validateFeed(value,release,now).records[0].metadata_status,'missing');
});

test('mutating caller bytes or the expected release during hashing cannot change what was authorized', async () => {
  const initial=bound();
  let complete;
  const delayed={subtle:{digest:(_algorithm,copied)=>new Promise(resolve=>{complete=()=>webcrypto.subtle.digest('SHA-256',copied).then(resolve);})}};
  const original=clone(initial.value);
  const pending=verifyFeedBytes(initial.bytes,initial.release,delayed);
  initial.bytes.fill(0);initial.release.source_commit='f'.repeat(40);initial.release.workflow_run='99';initial.release.terminal_feed_sha256='0'.repeat(64);
  await complete();assert.deepEqual(await pending,original);

  const alternative=snapshot();alternative.source_commit='d'.repeat(40);alternative.workflow_run='100';
  const other=bound(alternative),expected=bound().release;
  const substituted=verifyFeedBytes(other.bytes,expected,delayed);
  Object.assign(expected,other.release);
  await complete();await assert.rejects(substituted,/integrity|release/i);
});
