import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash,webcrypto} from 'node:crypto';
import {verifyDiscoverySnapshot,buildSourceDiscoveryContext,normalizeDiscoverySourceContext,
  normalizeDiscoverySourceCoverage,MAX_DISCOVERY_SOURCES} from '../docs/research/frontier-omega-alpha/frontier-source-discovery.mjs';
import {createPortfolio,upsertOpportunity,setPortfolioFocus,buildDiscoveryPrompt,MAX_PROMPT_BYTES} from '../docs/research/frontier-omega-alpha/opportunity-portfolio-core.mjs';

const NOW='2026-11-29T23:00:00Z',CHECK='2026-11-29T22:00:00Z';
const copy=value=>JSON.parse(JSON.stringify(value));
const record=(version='2611.12345v2',extra={})=>({id:'arxiv:'+version,identity:'arxiv:2611.12345',source:'arxiv',source_version:version,
  title:'A primary source outside the editorial catalogue',url:'https://arxiv.org/abs/'+version,
  source_published_at:'2026-11-28T18:12:40Z',source_published_precision:'second',source_status:'available',metadata_status:'current',
  primary_sha256:'b'.repeat(64),source_checked_at:CHECK,source_fetched_at:CHECK,intake_observed_at:'2026-11-29T18:00:00Z',
  publisher_commit:'c'.repeat(40),atlas_record_id:null,stream:'possible-now',decision:'watch',error:null,...extra});
function envelope(records=[record()],extra={}){
  const feed={schema:'frontier-omega-alpha/terminal-feed-v1',checked_at:CHECK,status:records.length?'complete':'empty',source_commit:'a'.repeat(40),workflow_run:'123',records,...extra};
  const bytes=new TextEncoder().encode(JSON.stringify(feed));
  return {feed,bytes,release:{source_commit:feed.source_commit,workflow_run:feed.workflow_run,terminal_feed_sha256:createHash('sha256').update(bytes).digest('hex')}};
}
const update=(extra={})=>({id:'update:source-1',sourceIdentity:'arxiv:2611.12345',sourceVersion:'2611.12345v2',sourceUrl:record().url,
  title:record().title,sourceStatus:'available',metadataStatus:'current',stateObservedAt:CHECK,stateBasis:'published-feed',
  publishedAt:'2026-11-28T18:12:40Z',publishedPrecision:'second',publicationInWindow:'exact',intakeObservedAt:'2026-11-29T18:00:00Z',
  observedAt:[],changeIds:[],events:[{kind:'watch-intake',at:'2026-11-29T18:00:00Z',precision:'second',basis:'public-watch-git'}],
  evidenceKinds:['primary-metadata'],kind:'watch-intake',kinds:['watch-intake'],at:'2026-11-29T18:00:00Z',precision:'second',basis:['public-watch-git'],availabilityOnly:false,conditionEvaluated:false,...extra});
const body=brief=>JSON.parse(brief.slice(brief.indexOf('\n\n{')+2));

test('verified bytes bind exact selected metadata without treating hashes as capability evidence',async()=>{
  const env=envelope(),snapshot=await verifyDiscoverySnapshot(env.bytes,env.release,webcrypto);
  const original=JSON.stringify(snapshot),out=buildSourceDiscoveryContext({snapshot,recordIds:[record().id],now:NOW});
  assert.equal(snapshot.feedSha256,env.release.terminal_feed_sha256);
  assert.deepEqual(out.sourceContext[0].provenance.record,env.feed.records[0]);
  assert.equal(out.sourceContext[0].publishedAt,record().source_published_at);
  assert.equal(out.sourceContext[0].sha256,record().primary_sha256);
  assert.notEqual(out.sourceContext[0].sha256,snapshot.feedSha256);
  assert.equal(out.sourceContext[0].provenance.hashScope,'publisher-response-reported-by-feed');
  assert.equal(out.sourceCoverage.snapshot.bytesVerified,true);
  assert.equal(out.sourceCoverage.snapshot.feedSha256,env.release.terminal_feed_sha256);
  assert.equal(out.sourceCoverage.snapshot.sourceCommit,env.feed.source_commit);
  assert.equal(out.sourceCoverage.snapshot.workflowRun,env.feed.workflow_run);
  assert.equal(out.sourceCoverage.selectedCount,1);
  assert.match(out.sourceContext[0].summary,/not reproduction, novelty, advantage or commercial value/);
  assert.equal(JSON.stringify(snapshot),original);assert.ok(Object.isFrozen(out.sourceContext[0].provenance.record));
  assert.throws(()=>buildSourceDiscoveryContext({snapshot:copy(snapshot),recordIds:[record().id]}),/UNVERIFIED_SNAPSHOT/);
  await assert.rejects(verifyDiscoverySnapshot(new TextEncoder().encode(JSON.stringify({...env.feed,status:'partial'})),env.release,webcrypto),/integrity mismatch/);
  await assert.rejects(verifyDiscoverySnapshot(env.bytes,{...env.release,source_commit:'d'.repeat(40)},webcrypto),/do not match/);
});

test('snapshot verification captures release identity before awaiting and freezes source metadata',async()=>{
  const env=envelope();let release;const gate=new Promise(resolve=>release=resolve);
  const pending=verifyDiscoverySnapshot(env.bytes,env.release,{subtle:{digest:async(...args)=>{await gate;return webcrypto.subtle.digest(...args);}}});
  env.release.source_commit='d'.repeat(40);env.release.terminal_feed_sha256='e'.repeat(64);env.bytes.fill(0);release();
  const snapshot=await pending;
  assert.equal(snapshot.release.source_commit,'a'.repeat(40));assert.notEqual(snapshot.feedSha256,'e'.repeat(64));
  assert.throws(()=>{snapshot.feed.records[0].title='changed';},TypeError);
});

test('morning selection keeps exact event, publication precision, window and coverage',async()=>{
  const env=envelope([record('2611.12345v2',{source_published_at:'2026-11-28',source_published_precision:'day'})]);
  const snapshot=await verifyDiscoverySnapshot(env.bytes,env.release,webcrypto);
  const chosen=update({publishedAt:'2026-11-28',publishedPrecision:'day',publicationInWindow:'day-overlap'});
  const coverage={scope:'selected-public-watch',stale:false,historyTruncated:true,discardedChanges:2,gaps:['discarded-source-history']};
  const window={from:'2026-11-28T23:00:00.000Z',to:'2026-11-29T23:00:00.000Z',basis:'trailing-window'};
  const out=buildSourceDiscoveryContext({snapshot,updates:[chosen],coverage,window,now:NOW});
  assert.deepEqual(out.sourceContext[0].provenance.update,chosen);
  assert.deepEqual(out.sourceCoverage.window,window);assert.deepEqual(out.sourceCoverage.morning,coverage);
  assert.equal(out.sourceContext[0].publishedAt,'2026-11-28');
  assert.match(out.sourceContext[0].summary,/underlying source may be older/);
  assert.match(out.sourceContext[0].summary,/exact publication time is unknown/);
  assert.equal(out.sourceContext[0].provenance.recordMatch,'exact-selected-version');
});

test('an old version or missing feed does not borrow a current version response hash',async()=>{
  const env=envelope(),snapshot=await verifyDiscoverySnapshot(env.bytes,env.release,webcrypto);
  const old=update({sourceVersion:'2611.12345v1',sourceUrl:'https://arxiv.org/abs/2611.12345v1'});
  for(const current of [snapshot,null]){
    const out=buildSourceDiscoveryContext({snapshot:current,updates:[old],now:NOW,refreshFailed:true});
    assert.equal(out.sourceContext[0].sha256,'');assert.equal(out.sourceContext[0].provenance.record,null);
    assert.equal(out.sourceContext[0].provenance.recordMatch,current?'not-in-current-snapshot':'no-snapshot');
    assert.deepEqual(out.sourceContext[0].provenance.update,old);
    assert.equal(out.sourceCoverage.refreshFailed,true);
    if(!current){assert.equal(out.sourceCoverage.snapshot.bytesVerified,false);assert.equal(out.sourceCoverage.snapshot.feedSha256,null);assert.equal(out.sourceCoverage.feedRecordCount,null);}
  }
});

test('stale, unavailable, access-only, empty and not-selected states remain separate',async()=>{
  const env=envelope([record('2611.12345v2',{source_status:'unavailable',metadata_status:'retained',source_fetched_at:'2026-11-28T22:00:00Z',error:{kind:'upstream-unavailable',http_status:503}})],{status:'partial'});
  const snapshot=await verifyDiscoverySnapshot(env.bytes,env.release,webcrypto);
  const access=update({sourceStatus:'unavailable',metadataStatus:'retained',kind:'source-unavailable',kinds:['source-unavailable'],availabilityOnly:true,events:[{kind:'source-unavailable',at:CHECK,precision:'second',basis:'browser-observation'}]});
  const out=buildSourceDiscoveryContext({snapshot,updates:[access],now:'2026-11-30T02:00:00Z'});
  assert.equal(out.sourceCoverage.snapshot.age,'stale');assert.equal(out.sourceCoverage.snapshot.status,'partial');
  assert.equal(out.sourceContext[0].provenance.record.source_fetched_at,'2026-11-28T22:00:00Z');
  assert.match(out.sourceContext[0].summary,/Only source access changed/);assert.match(out.sourceContext[0].summary,/earlier metadata/);
  const none=buildSourceDiscoveryContext({snapshot,now:NOW});assert.equal(none.sourceCoverage.selection,'not-selected');assert.equal(none.sourceContext.length,0);
  const emptyEnv=envelope([]),empty=buildSourceDiscoveryContext({snapshot:await verifyDiscoverySnapshot(emptyEnv.bytes,emptyEnv.release,webcrypto),now:NOW});
  assert.equal(empty.sourceCoverage.snapshot.status,'empty');assert.equal(empty.sourceCoverage.feedRecordCount,0);assert.equal(empty.sourceCoverage.selection,'not-selected');
});

test('selection and portable provenance refuse mismatched, unsafe or excessive inputs without truncation',async()=>{
  const env=envelope(),snapshot=await verifyDiscoverySnapshot(env.bytes,env.release,webcrypto);
  assert.throws(()=>buildSourceDiscoveryContext({snapshot,recordIds:['not-selected']}),/SOURCE_NOT_SELECTED/);
  assert.throws(()=>buildSourceDiscoveryContext({snapshot,recordIds:[record().id,record().id]}),/SELECTION/);
  assert.throws(()=>buildSourceDiscoveryContext({snapshot,recordIds:[record().id],updates:[update()]}),/DUPLICATE_SELECTION/);
  assert.throws(()=>buildSourceDiscoveryContext({snapshot,recordIds:Array(MAX_DISCOVERY_SOURCES+1).fill('a')}),/SELECTION_LIMIT/);
  assert.throws(()=>buildSourceDiscoveryContext({updates:[update({sourceUrl:'file:///secret'})]}),/URL/);
  const {sourceContext,sourceCoverage}=buildSourceDiscoveryContext({snapshot,recordIds:[record().id],now:NOW});
  const bad=copy(sourceContext);bad[0].sha256='e'.repeat(64);assert.throws(()=>normalizeDiscoverySourceContext(bad),/RECORD_BINDING/);
  const forged=copy(sourceCoverage);forged.snapshot.bytesVerified=false;assert.throws(()=>normalizeDiscoverySourceCoverage(forged),/UNVERIFIED_SNAPSHOT/);
  const invalidDate=copy(sourceContext);invalidDate[0].publishedAt='2026-02-30';assert.throws(()=>normalizeDiscoverySourceContext(invalidDate),/DATE/);
});

test('source-driven discovery excludes unrelated private records, keeps all selected metadata and needs no model',async()=>{
  const env=envelope(),snapshot=await verifyDiscoverySnapshot(env.bytes,env.release,webcrypto);
  const context=buildSourceDiscoveryContext({snapshot,recordIds:[record().id],now:NOW});
  let portfolio=upsertOpportunity(createPortfolio(),{id:'public-focus',title:'Chosen ambition',outcome:'A consequential useful output'});
  portfolio=upsertOpportunity(portfolio,{id:'unrelated',title:'UNRELATED_PRIVATE_SECRET',outcome:'UNRELATED_PRIVATE_SECRET'});
  const original=JSON.stringify(portfolio);
  for(const lang of ['en','fr']){
    const noFocus=buildDiscoveryPrompt(portfolio,{lang,...context});
    assert.ok(!noFocus.includes('UNRELATED_PRIVATE_SECRET'));assert.ok(!noFocus.includes('Chosen ambition'));
    assert.deepEqual(body(noFocus).sourceContext,context.sourceContext);assert.deepEqual(body(noFocus).sourceCoverage,context.sourceCoverage);
    const focused=buildDiscoveryPrompt(setPortfolioFocus(portfolio,'public-focus'),{lang,...context});
    assert.ok(focused.includes('Chosen ambition'));assert.ok(!focused.includes('UNRELATED_PRIVATE_SECRET'));
    assert.equal(body(focused).sourceContext[0].publishedAt,'2026-11-28T18:12:40Z');
    assert.ok(new TextEncoder().encode(focused).length<=MAX_PROMPT_BYTES);
  }
  assert.equal(JSON.stringify(portfolio),original);
  assert.throws(()=>buildDiscoveryPrompt(portfolio,{...context,sourceCoverage:{...context.sourceCoverage,selectedCount:2}}),/SOURCE_SELECTION_BINDING/);
});

test('selected source details survive portfolio abbreviation; oversized selection fails visibly',()=>{
  let portfolio=createPortfolio();
  for(let i=0;i<12;i++)portfolio=upsertOpportunity(portfolio,{id:'o'+i,title:'Opportunity '+i,outcome:'Substantive complete possibility. '.repeat(60),strongestAlternative:'A capable direct method. '.repeat(40)});
  const sourceContext=Array.from({length:3},(_,i)=>({url:'https://example.org/source/'+i,title:'Full title '+i,version:'v2',sha256:'a'.repeat(64),publishedAt:'2026-11-29',summary:'Exact chosen observation '+i+'. '.repeat(500)}));
  const brief=buildDiscoveryPrompt(portfolio,{scope:'portfolio',sourceContext});
  assert.match(brief,/Abbreviated handoff/);
  assert.deepEqual(body(brief).sourceContext,normalizeDiscoverySourceContext(sourceContext));
  assert.ok(new TextEncoder().encode(brief).length<=MAX_PROMPT_BYTES);
  const oversized=Array.from({length:10},(_,i)=>({...sourceContext[0],url:'https://example.org/source/'+i,summary:'x'.repeat(3900)}));
  assert.throws(()=>buildDiscoveryPrompt(createPortfolio(),{sourceContext:oversized}),/SOURCE_CONTEXT_TOO_LARGE/);
});
