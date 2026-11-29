import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {
  validateEconomyEdition, sourceIdentity, createSourceMemory, observeSourceBytes,
  validateSourceMemory, parseSourceMemory, exportSourceMemory, acknowledgeChanges,
  revisitMatches, recordRevisitSignals, sourceSignalId, coverageForConstruction,
  captureEconomy, constructArrangement, ARRANGEMENT_LIMITS, CHANGE_HISTORY_LIMIT, MAX_MEMORY_BYTES,
} from '../docs/research/frontier-omega-alpha/frontier-economy-core.mjs';
import {terminalEdition} from '../docs/research/frontier-omega-alpha/frontier-terminal-editorial.mjs';
import {economyEdition} from '../docs/research/frontier-omega-alpha/frontier-economy-editorial.mjs';
import {createPortfolio,upsertOpportunity,reopenQueue,recordJudgment} from '../docs/research/frontier-omega-alpha/opportunity-portfolio-core.mjs';

const clone = value => JSON.parse(JSON.stringify(value));
const digest = value => createHash('sha256').update(value).digest('hex');
const start = Date.now() - 24*60*60*1000;
const at = minute => new Date(start+minute*60000).toISOString();
const day = new Date(start-24*60*60*1000).toISOString().slice(0,10);
function paper(ref='2611.34584v1', extra={}) {
  return {id:'arxiv:'+ref,identity:'arxiv:'+ref.split('v')[0],source:'arxiv',source_version:ref,
    title:'A source-reported capability',url:'https://arxiv.org/abs/'+ref,
    source_published_at:day,source_published_precision:'day',source_status:'available',metadata_status:'current',
    primary_sha256:'b'.repeat(64),stream:'possible-now',decision:'watch',...extra};
}
function envelope(rows=[paper()], minute=0) {
  const checked_at=at(minute);
  const records=rows.map(row=>({...row,source_checked_at:checked_at,
    source_fetched_at:row.source_status==='available'?checked_at:at(minute-1),
    metadata_status:row.source_status==='available'?'current':'retained',
    error:row.source_status==='available'?null:{kind:'upstream-unavailable',http_status:503}}));
  const value={schema:'frontier-omega-alpha/terminal-feed-v1',checked_at,source_commit:'a'.repeat(40),
    workflow_run:String(10000+minute),status:records.every(row=>row.source_status==='available')?'complete':'partial',records};
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  return {value,bytes,release:{source_commit:value.source_commit,workflow_run:value.workflow_run,terminal_feed_sha256:digest(bytes)}};
}
const observe=(memory,env,crypto=webcrypto)=>observeSourceBytes(memory,env.bytes,env.release,crypto);

test('the shipped economy graph has real ingredient references and bilingual hypothesis captures',()=>{
  const before=JSON.stringify(economyEdition), edition=validateEconomyEdition(economyEdition,terminalEdition);
  assert.equal(edition.constructions.length,4);
  for(const row of edition.constructions)for(const lang of ['en','fr']){
    const opportunity=captureEconomy(row,lang);
    assert.equal(opportunity.evidenceKind,'hypothesis');assert.equal(opportunity.status,'explore');
    assert.ok(opportunity.outcome.includes(row.beneficiary[lang]));
    assert.ok(opportunity.productiveMeans.includes(row.retainedAsset[lang]));
    assert.ok(opportunity.strongestAlternative);assert.ok(opportunity.decisiveExperiment);assert.ok(opportunity.sources.length);
    createPortfolio({opportunities:[opportunity]});
  }
  assert.equal(JSON.stringify(economyEdition),before);
  const missing=clone(economyEdition);missing.constructions[0].ingredients[0].signalId='made-up';
  assert.throws(()=>validateEconomyEdition(missing,terminalEdition),/ingredient/);
  const promoted=clone(economyEdition);promoted.constructions[0].evidence='independently-replayed';
  assert.throws(()=>validateEconomyEdition(promoted,terminalEdition),/evidence/);
});

test('constructor preserves maximal member inputs and all seven components in both languages',()=>{
  const input={objective:'🚀'.repeat(ARRANGEMENT_LIMITS.objective/2),beneficiary:'é'.repeat(ARRANGEMENT_LIMITS.beneficiary),
    obstruction:'∞'.repeat(ARRANGEMENT_LIMITS.obstruction),signalIds:terminalEdition.signals.map(row=>row.id)};
  const original=JSON.stringify(input);
  for(const lang of ['en','fr']){
    const result=constructArrangement(input,terminalEdition,lang);
    assert.deepEqual(result.original,input);assert.equal(result.components.length,7);
    assert.equal(result.opportunity.id,undefined);
    assert.ok(result.opportunity.outcome.startsWith(input.objective));
    assert.ok(result.opportunity.outcome.includes(input.beneficiary));
    assert.equal(result.opportunity.constraint,input.obstruction);
    assert.ok(result.opportunity.title.length<=160);assert.doesNotMatch(result.opportunity.title,/\p{Cs}/u);
    for(const key of ['outcome','constraint','productiveMeans','frontierDependency','strongestAlternative','decisiveExperiment'])assert.ok(result.opportunity[key].length<=2400,key);
    assert.equal(result.opportunity.evidenceKind,'hypothesis');
    for(const value of [input.objective,input.beneficiary,input.obstruction])assert.ok(result.brief.includes(value));
    for(const component of result.components)for(const key of ['reported','alternative','productiveMeans','limits','sourceUrl'])assert.ok(result.brief.includes(component[key]),key);
    assert.match(result.opportunity.frontierDependency,lang==='en'?/Condensed/:/abrégés/);
    assert.ok(result.unresolved.length);assert.equal(result.components[0].evidence,terminalEdition.signals[0].evidence);
    assert.equal(JSON.stringify(input),original);
  }
});

test('constructor rejects missing or invented means and never turns component proof into outcome proof',()=>{
  const input={objective:'Make a locally useful water decision',beneficiary:'A local planner',obstruction:'Inputs do not support an accepted local decision',signalIds:['weather-decision-inputs']};
  const value=constructArrangement(input,terminalEdition);
  assert.equal(value.opportunity.evidenceKind,'hypothesis');assert.match(value.opportunity.strongestAlternative,/complete route/);
  assert.match(value.opportunity.capturePath,/jointly design/);assert.match(value.opportunity.decisiveExperiment,/removes the recorded obstruction/);
  assert.deepEqual(constructArrangement(input,terminalEdition),value);
  for(const changed of [{signalIds:[]},{signalIds:['unknown']},{signalIds:['weather-decision-inputs','weather-decision-inputs']},
    {objective:' '},{beneficiary:'x'.repeat(ARRANGEMENT_LIMITS.beneficiary+1)}])assert.throws(()=>constructArrangement({...input,...changed},terminalEdition));
});

test('source identity matches only an exact paper family, release repository or resource',()=>{
  assert.equal(sourceIdentity('https://arxiv.org/abs/2611.34584v1'),sourceIdentity('https://arxiv.org/pdf/2611.34584v2.pdf'));
  assert.equal(sourceIdentity('https://github.com/ggml-org/llama.cpp/releases/tag/v1.2.3%2Bcpu'),sourceIdentity('https://github.com/GGML-ORG/llama.cpp/releases/tag/v2.0.0'));
  assert.notEqual(sourceIdentity('https://arxiv.org/abs/2611.34584v1'),sourceIdentity('https://arxiv.org/abs/2611.34585v1'));
  assert.notEqual(sourceIdentity('https://example.com/a'),sourceIdentity('https://example.com/b'));
  assert.equal(sourceIdentity('https://example.com/a#section'),sourceIdentity('https://example.com/a'));
  assert.equal(sourceIdentity('http://example.com/a'),null);assert.equal(sourceIdentity('javascript:alert(1)'),null);
});

test('first sync is a baseline and identical facts never manufacture new discoveries',async()=>{
  const input=createSourceMemory(), first=envelope();
  const baseline=await observe(input,first);assert.equal(baseline.status,'baseline');assert.equal(baseline.changes.length,0);
  assert.equal(input.baselineAt,null);
  const repeated=await observe(baseline.memory,first);assert.equal(repeated.status,'unchanged');assert.deepEqual(repeated.memory,baseline.memory);
  const next=await observe(baseline.memory,envelope([paper(undefined,{primary_sha256:'c'.repeat(64)})],1));
  assert.equal(next.status,'checked');assert.equal(next.changes.length,0);
  assert.equal(next.memory.sources[0].primarySha256,'c'.repeat(64));
  assert.equal(next.memory.baselineAt,baseline.memory.baselineAt);
  assert.equal(next.memory.sources[0].firstSeenAt,baseline.memory.sources[0].firstSeenAt);
});

test('a source version or semantic metadata change creates one immutable review receipt',async()=>{
  const baseline=await observe(createSourceMemory(),envelope());
  const version=await observe(baseline.memory,envelope([paper('2611.34584v2')],1));
  assert.equal(version.changes.length,1);assert.equal(version.changes[0].kind,'version-added');
  assert.equal(version.changes[0].evidenceKind,'primary-metadata');assert.ok(Object.isFrozen(version.changes[0]));
  const replay=await observe(version.memory,envelope([paper('2611.34584v2')],2));assert.equal(replay.changes.length,0);
  const revised=await observe(replay.memory,envelope([paper('2611.34584v2',{title:'A corrected source title'})],3));
  assert.equal(revised.changes[0].kind,'metadata-revised');
  assert.equal(revised.changes[0].before.title,'A source-reported capability');
  assert.equal(revised.changes[0].before.selected,true);
  assert.equal(revised.changes[0].after.title,'A corrected source title');
  assert.equal(revised.memory.changes.length,2);
  assert.deepEqual(await observe(baseline.memory,envelope([paper('2611.34584v2')],1)),version);
});

test('source loss and recovery remain health events; watch deselection is not source loss',async()=>{
  const baseline=await observe(createSourceMemory(),envelope());
  const lost=await observe(baseline.memory,envelope([paper(undefined,{source_status:'unavailable'})],1));
  assert.equal(lost.changes[0].kind,'source-unavailable');
  const stillLost=await observe(lost.memory,envelope([paper(undefined,{source_status:'unavailable'})],2));assert.equal(stillLost.changes.length,0);
  const restored=await observe(stillLost.memory,envelope([paper()],3));assert.equal(restored.changes[0].kind,'source-recovered');
  const noSelection=await observe(restored.memory,envelope([],4));assert.equal(noSelection.changes.length,0);assert.equal(noSelection.memory.sources[0].selected,false);
  const reselected=await observe(noSelection.memory,envelope([paper()],5));assert.equal(reselected.changes.length,0);
  const again=await observe(reselected.memory,envelope([paper(undefined,{source_status:'unavailable'})],6));
  assert.notEqual(again.changes[0].id,lost.changes[0].id);
});

test('older snapshots and edited feed bytes cannot replace source memory',async()=>{
  const baseline=await observe(createSourceMemory(),envelope());
  const current=await observe(baseline.memory,envelope([paper('2611.34584v2')],2));
  const rollback=await observe(current.memory,envelope([paper()],1));
  assert.equal(rollback.status,'older-or-ambiguous-snapshot');assert.deepEqual(rollback.memory,current.memory);assert.equal(rollback.changes.length,0);
  const ambiguous=await observe(current.memory,envelope([paper('2611.34584v3')],2));assert.equal(ambiguous.changes.length,0);
  const broken=envelope([paper('2611.34584v3')],3);broken.bytes[0]=32;
  await assert.rejects(observe(current.memory,broken),/integrity/i);
});

test('bounded history is explicit and acknowledgment does not alter source evidence',async()=>{
  let result=await observe(createSourceMemory(),envelope());
  for(let i=1;i<=CHANGE_HISTORY_LIMIT+2;i++)result=await observe(result.memory,envelope([paper('2611.34584v'+(i+1))],i));
  assert.equal(result.memory.changes.length,CHANGE_HISTORY_LIMIT);assert.equal(result.memory.retention.discardedChanges,2);
  const last=result.memory.changes.at(-1),marked=acknowledgeChanges(result.memory,[last.id],at(CHANGE_HISTORY_LIMIT+3));
  assert.equal(marked.changes.at(-1).acknowledgedAt,at(CHANGE_HISTORY_LIMIT+3));
  assert.equal(result.memory.changes.at(-1).acknowledgedAt,null);
  assert.deepEqual(marked.sources,result.memory.sources);
  assert.deepEqual(parseSourceMemory(exportSourceMemory(marked)),marked);
  assert.throws(()=>acknowledgeChanges(result.memory,['missing']),/unknown/);
  assert.throws(()=>acknowledgeChanges(result.memory,[last.id],at(0)),/acknowledgment/);
});

test('source-link notices target exact canonical opportunities and do not wake unrelated tags',async()=>{
  const baseline=await observe(createSourceMemory(),envelope());
  const updated=await observe(baseline.memory,envelope([paper('2611.34584v2')],1));
  let portfolio=createPortfolio({opportunities:[
    {id:'linked',title:'Linked thesis',outcome:'Useful outcome',sources:['https://arxiv.org/abs/2611.34584v1'],capabilities:['verification'],status:'park'},
    {id:'unrelated',title:'Unrelated thesis',outcome:'Other outcome',sources:['https://arxiv.org/abs/2611.99999v1'],capabilities:['verification'],status:'park'},
  ]});
  const before=JSON.stringify(portfolio),matches=revisitMatches(economyEdition,portfolio,updated.memory.changes);
  const linked=matches.find(row=>row.opportunityId==='linked');assert.ok(linked);
  assert.equal(linked.conditionEvaluated,false);assert.equal(linked.evidenceKind,'primary-metadata');
  assert.equal(matches.some(row=>row.opportunityId==='unrelated'),false);
  portfolio=recordRevisitSignals(portfolio,matches);
  assert.deepEqual(reopenQueue(portfolio).map(row=>row.opportunityId),['linked']);
  assert.deepEqual(portfolio.signals[0].opportunityIds,['linked']);assert.equal(portfolio.signals[0].effect,'uncertain');
  assert.equal(portfolio.opportunities[0].status,'park');
  assert.deepEqual(recordRevisitSignals(portfolio,matches),portfolio);
  assert.equal(JSON.parse(before).signals.length,0);
  portfolio=upsertOpportunity(portfolio,{id:'linked-two',title:'Second linked thesis',outcome:'Another outcome',sources:['https://arxiv.org/abs/2611.34584v1'],capabilities:['verification']});
  const second=revisitMatches(economyEdition,portfolio,updated.memory.changes);
  portfolio=recordRevisitSignals(portfolio,second);
  assert.equal(portfolio.signals.length,2);assert.notEqual(portfolio.signals[0].id,portfolio.signals[1].id);
  assert.deepEqual(portfolio.signals.map(row=>row.opportunityIds),[['linked'],['linked-two']]);
  portfolio=recordJudgment(portfolio,{opportunityId:'linked',decision:'park',reason:'Version alone does not settle my thesis.',signalIds:[linked.signalId]});
  const after=revisitMatches(economyEdition,portfolio,updated.memory.changes);
  assert.equal(after.some(row=>row.opportunityId==='linked'),false);assert.ok(after.some(row=>row.opportunityId==='linked-two'));
});

test('member-authored reopen conditions remain unevaluated source links',async()=>{
  const baseline=await observe(createSourceMemory(),envelope());
  const updated=await observe(baseline.memory,envelope([paper('2611.34584v2')],1));
  const portfolio=createPortfolio({opportunities:[{id:'mine',title:'My thesis',outcome:'Accepted delivery',capabilities:['verification']}]});
  const condition='Revisit only if a complete local experiment meets my acceptance standard.';
  const matches=revisitMatches(economyEdition,portfolio,updated.changes,[{opportunityId:'mine',sourceUrl:paper().url,condition}]);
  const row=matches.find(row=>row.opportunityId==='mine');assert.ok(row);assert.deepEqual(row.conditions,[condition]);assert.equal(row.conditionEvaluated,false);
  assert.equal(revisitMatches(economyEdition,portfolio,updated.changes,[{opportunityId:'mine',sourceUrl:paper().url,condition,active:false}]).some(row=>row.opportunityId==='mine'),false);
  const acknowledged=acknowledgeChanges(updated.memory,[updated.changes[0].id],at(2));
  assert.equal(revisitMatches(economyEdition,portfolio,acknowledged.changes).length,0);
});

test('canonical member condition is shown once and an exact untagged source watch records no invented capability',async()=>{
  const baseline=await observe(createSourceMemory(),envelope());
  const updated=await observe(baseline.memory,envelope([paper('2611.34584v2')],1));
  const condition='Revisit if independent local validation removes my actual bottleneck.';
  const portfolio=createPortfolio({opportunities:[{id:'untagged',title:'Member-owned hypothesis',outcome:'Accepted result',
    capabilities:[],sources:[paper().url],frontierDependency:condition,status:'park'}]});
  const matches=revisitMatches(economyEdition,portfolio,updated.changes);
  const row=matches.find(match=>match.opportunityId==='untagged');
  assert.ok(row);assert.deepEqual(row.conditions,[condition]);assert.equal(row.conditionEvaluated,false);
  const recorded=recordRevisitSignals(portfolio,matches);
  assert.deepEqual(recorded.signals[0].capabilities,[]);assert.deepEqual(recorded.signals[0].opportunityIds,['untagged']);
  assert.equal(recorded.opportunities[0].status,'park');assert.equal(recorded.opportunities[0].frontierDependency,condition);
  assert.deepEqual(reopenQueue(recorded).map(match=>match.opportunityId),['untagged']);
});

test('monitor coverage never treats an unrelated source or publisher as tracked',()=>{
  const construction=economyEdition.constructions.find(row=>row.watch.some(w=>sourceIdentity(w.sourceUrl)==='arxiv:2611.34584'));
  assert.ok(construction);
  const coverage=coverageForConstruction(construction,envelope().value);
  assert.ok(coverage.tracked.some(row=>row.identity==='arxiv:2611.34584'));
  assert.equal(coverage.tracked.length+coverage.untracked.length,construction.watch.length);
  assert.equal(coverageForConstruction(construction,envelope([paper('2611.99999v1')]).value).tracked.length,0);
});

test('per-target signal IDs are full SHA-256 identities and compatible with canonical IDs',()=>{
  const change='source-'+'b'.repeat(64);
  for(const target of ['member-1','member-2','long-'+('a'.repeat(75))]){
    const id=sourceSignalId(change,target);
    assert.equal(id,'revisit-'+digest(JSON.stringify([change,target])));assert.equal(id.length,72);
  }
  assert.notEqual(sourceSignalId(change,'member-1'),sourceSignalId(change,'member-2'));
});

test('asynchronous verification snapshots feed bytes, release and previous memory',async()=>{
  const first=envelope(),baseline=await observe(createSourceMemory(),first);
  const incoming=envelope([paper('2611.34584v2')],1),memory=clone(baseline.memory);
  let resume,announce;
  const started=new Promise(resolve=>{announce=resolve;});
  const gate=new Promise(resolve=>{resume=resolve;});
  let calls=0;
  const crypto={subtle:{digest:async(...args)=>{calls++;if(calls===1){announce();await gate;}return webcrypto.subtle.digest(...args);}}};
  const pending=observe(memory,incoming,crypto);
  await started;
  memory.sources.length=0;incoming.bytes.fill(0);incoming.release.source_commit='f'.repeat(40);incoming.release.terminal_feed_sha256='0'.repeat(64);
  resume();const result=await pending;
  assert.equal(result.changes[0].kind,'version-added');assert.equal(result.memory.sources.length,2);
  assert.equal(result.memory.snapshot.sourceCommit,'a'.repeat(40));
});

test('near-limit Unicode source history remains fully restorable without relaxing its byte guard',async()=>{
  const baseline=await observe(createSourceMemory(),envelope());
  const memory=clone(baseline.memory),count=1000,bytes=value=>new TextEncoder().encode(value).length;
  const first=memory.sources[0];
  memory.sources=Array.from({length:count},(_,index)=>{
    const ref='2601.'+String(index).padStart(5,'0');
    return {...first,id:'arxiv:'+ref+'v1',identity:'arxiv:'+ref,version:ref+'v1',
      url:'https://arxiv.org/abs/'+ref+'v1',title:'',selected:false};
  });
  const repeats=Math.floor((MAX_MEMORY_BYTES-bytes(JSON.stringify(memory))-128)/(count*bytes('界')));
  for(const row of memory.sources)row.title='界'.repeat(repeats);
  const padding=Math.floor((MAX_MEMORY_BYTES-1-bytes(JSON.stringify(memory)))/count);
  for(const row of memory.sources)row.title+='x'.repeat(padding);
  memory.sources.at(-1).title+='x'.repeat(MAX_MEMORY_BYTES-1-bytes(JSON.stringify(memory)));
  assert.equal(bytes(JSON.stringify(memory)),MAX_MEMORY_BYTES-1);
  assert.ok(bytes(JSON.stringify(memory,null,2))>MAX_MEMORY_BYTES);
  const original=clone(memory),exported=exportSourceMemory(memory);
  assert.ok(bytes(exported)<=MAX_MEMORY_BYTES);
  assert.deepEqual(parseSourceMemory(exported),original);
  assert.deepEqual(memory,original);
  assert.throws(()=>parseSourceMemory('  '+exported),/memory bytes/);
  const oversized=clone(memory);oversized.sources.at(-1).title+='界';
  assert.throws(()=>exportSourceMemory(oversized),/portable input bytes/);
});

test('malformed memory, incomplete receipts and a fictitious future acknowledgment fail closed',async()=>{
  const baseline=await observe(createSourceMemory(),envelope());
  const updated=await observe(baseline.memory,envelope([paper('2611.34584v2')],1));
  const cases=[
    value=>{value.sources.push(clone(value.sources[0]));},
    value=>{value.changes[0].after.version='different';},
    value=>{value.changes[0].observedAt=at(90);},
    value=>{value.changes[0].acknowledgedAt=at(0);},
    value=>{value.retention.discardedChanges=-1;},
  ];
  for(const mutate of cases){const value=clone(updated.memory);mutate(value);assert.throws(()=>validateSourceMemory(value));}
  assert.throws(()=>parseSourceMemory('{bad JSON'));
});
