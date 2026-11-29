import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SCHEMA, MAX_BYTES, MAX_PROMPT_BYTES, createPortfolio, validatePortfolio,
  parsePortfolio, exportPortfolio, upsertOpportunity, upsertAsset, addSignal,
  recordJudgment, recordChallenge, reopenQueue, linkedAssets, portfolioSummary,
  buildInvestigationPrompt, buildChallengePrompt,
} from '../docs/research/frontier-omega-alpha/opportunity-portfolio-core.mjs';
import {seedPortfolio} from '../docs/research/frontier-omega-alpha/opportunity-portfolio-seed.mjs';

const inference = {
  id:'capacity', title:'Capacity rights', outcome:'Make more useful inference achievable with an existing fleet.',
  constraint:'Whether a measured improvement releases useful capacity on a compatible workload.',
  productiveMeans:'A reusable workload transformation and independent replay procedure.',
  capturePath:'Explore voluntary sharing of incremental avoidable expenditure.',
  frontierDependency:'New inference methods can change feasible throughput and incumbent alternatives.',
  strongestAlternative:'Direct native adoption with equal pooling latitude.',
  decisiveExperiment:'Replay the same authorized workload and compare capacity at matched service quality.',
  nextPossibility:'Revisit another workload when a new frontier method becomes available.',
  capabilities:['inference','verification'], evidenceKind:'hypothesis',
};
const engineering = {
  id:'engineering', title:'Adaptive engineering', outcome:'Produce designs for a fresh, difficult physical requirement.',
  productiveMeans:'A reusable constraint representation and test procedure.',
  strongestAlternative:'A capable specialist using ordinary design tools.',
  capabilities:['engineering','reasoning'],
};
const freshSignal = {
  id:'advance-1', title:'A reported inference improvement', summary:'Reported improvement in one studied workload; transfer is unmeasured.',
  sourceUrl:'https://example.org/paper', observedAt:'2026-11-29', capabilities:['inference'],
  provenance:'source-reported', effect:'enables',
};

test('bilingual discovery seed advances existing identities while preserving prior evidence and portfolio counts', () => {
  const repo='https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab';
  const original=repo+'/tree/5f812f84532375702c4702c38d499375cff68b80/campaign/capacity-genesis-20261129';
  const current=repo+'/tree/main/campaign/connection-discovery-20261129';
  for(const lang of ['en','fr']) {
    const state=seedPortfolio(lang);
    assert.deepEqual(state.opportunities.map(x=>x.id),['capacity-rights','adaptive-engineering','regenerating-software','capacity-genesis']);
    assert.equal(state.assets.length,5);
    const opportunity=state.opportunities.find(x=>x.id==='capacity-genesis');
    const asset=state.assets.find(x=>x.id==='capacity-genesis-instrument');
    assert.equal(opportunity.title,'CONNECTION DISCOVERY Ω');
    assert.equal(opportunity.revision,2);assert.equal(asset.revision,2);
    assert.equal(opportunity.status,'investigate');assert.equal(opportunity.evidenceKind,'local-experiment');
    assert.deepEqual(opportunity.assetIds,['capacity-genesis-instrument']);
    assert.deepEqual(asset.opportunityIds,['capacity-genesis']);
    assert.equal(asset.maturity,'tested');assert.equal(asset.access,'public-reusable');
    assert.equal(asset.sourceUrl,current);
    assert.ok(opportunity.sources.includes(original));assert.ok(opportunity.sources.includes(current));
    const suffix=lang==='fr'?'-fr':'';
    assert.ok(opportunity.sources.some(x=>x.endsWith('/economic-lab/connection-discovery'+suffix+'.html')));
    assert.ok(opportunity.sources.some(x=>x.endsWith('/economic-lab/capacity-genesis'+suffix+'.html')));
    assert.deepEqual(parsePortfolio(exportPortfolio(state)),state);
  }
});

test('discovery handoff carries the updated constructor and experiment without upgrading its evidence status', () => {
  for(const lang of ['en','fr']) {
    const state=seedPortfolio(lang),prior=exportPortfolio(state);
    const prompt=buildInvestigationPrompt(state,'capacity-genesis',{lang});
    assert.ok(new TextEncoder().encode(prompt).length<=MAX_PROMPT_BYTES);
    const handoff=JSON.parse(prompt.slice(prompt.indexOf('\n\n{')+2));
    assert.equal(handoff.opportunity.id,'capacity-genesis');
    assert.equal(handoff.opportunity.title,'CONNECTION DISCOVERY Ω');
    assert.equal(handoff.opportunity.status,'investigate');
    assert.equal(handoff.opportunity.evidenceKind,'local-experiment');
    assert.ok(handoff.opportunity.decisiveExperiment);
    assert.ok(handoff.opportunity.strongestAlternative);
    assert.deepEqual(handoff.retainedMeans.map(x=>x.id),['capacity-genesis-instrument']);
    assert.match(handoff.retainedMeans[0].sourceUrl,/\/tree\/main\/campaign\/connection-discovery-20261129$/);
    assert.equal(exportPortfolio(state),prior);
  }
});

test('recognition is possible without sales, money, production, or a claimed breakthrough', () => {
  const initial = createPortfolio({opportunities:[inference, engineering]});
  const considered = recordJudgment(initial, {opportunityId:'capacity',decision:'investigate',reason:'The retained replay method could make multiple future improvements actionable.',exceptionalBecause:'A useful successor can reuse the same productive means.',weakness:'Direct native adoption could remove the capture opportunity.'});
  assert.equal(initial.opportunities[0].status, 'explore');
  assert.equal(considered.opportunities[0].status, 'investigate');
  assert.equal(considered.judgments[0].decision, 'investigate');
  assert.equal(considered.opportunities[0].evidenceKind, 'hypothesis');
  assert.equal(Object.hasOwn(considered, 'revenue'), false);
  assert.equal(Object.hasOwn(considered.opportunities[0], 'proven'), false);
  assert.equal(portfolioSummary(considered).byStatus.investigate, 1);
});

test('exact selected capability matches reopen records without interpreting impressive prose or graduating status', () => {
  const initial = createPortfolio({opportunities:[inference, engineering]});
  const noMatch = addSignal(initial, {...freshSignal,id:'unrelated',title:'inference capacity engineering breakthroughs',capabilities:['science']});
  assert.deepEqual(reopenQueue(noMatch), []);
  const next = addSignal(noMatch, freshSignal);
  assert.deepEqual(reopenQueue(next).map(item => [item.opportunityId,item.signalIds]), [['capacity',['advance-1']]]);
  assert.equal(next.opportunities[0].status, 'explore');
  assert.equal(next.opportunities[0].evidenceKind, 'hypothesis');
  assert.deepEqual(reopenQueue(next)[0].signals[0].capabilities, ['inference']);
});

test('a frontier advance may erode capture; human review applies only to named signals and current opportunity revision', () => {
  let state = createPortfolio({opportunities:[inference]});
  state = addSignal(state, freshSignal);
  state = addSignal(state, {...freshSignal,id:'native-adoption',effect:'challenges',summary:'The incumbent now offers the same transformation directly.'});
  state = recordJudgment(state, {opportunityId:'capacity',decision:'park',reason:'The native alternative removes the current differentiator.',signalIds:['native-adoption']});
  assert.deepEqual(reopenQueue(state)[0].signalIds, ['advance-1']);
  state = recordJudgment(state, {opportunityId:'capacity',decision:'park',reason:'The older report does not change this conclusion.',signalIds:['advance-1']});
  assert.deepEqual(reopenQueue(state), []);
  state = addSignal(state, {...freshSignal,id:'advance-2',observedAt:'2026-11-30'});
  assert.deepEqual(reopenQueue(state)[0].signalIds, ['advance-2']);
  assert.equal(state.opportunities[0].status, 'park');
  state = upsertOpportunity(state, {id:'capacity',constraint:'A new workload has a different limiting service requirement.'});
  assert.deepEqual(reopenQueue(state)[0].signalIds, ['advance-1','native-adoption','advance-2']);
  assert.equal(state.judgments[0].opportunityRevision, 1);
  assert.equal(state.opportunities[0].revision, 2);
  assert.equal(state.opportunities[0].status, 'park');
});

test('new evidence cannot be hidden under a previously reviewed signal identity', () => {
  const state = createPortfolio({opportunities:[inference],signals:[freshSignal]});
  assert.deepEqual(addSignal(state, freshSignal), state);
  assert.throws(() => addSignal(state, {...freshSignal,summary:'The old result was retracted.'}), /SIGNAL_IMMUTABLE/);
  assert.throws(() => recordJudgment(state, {opportunityId:'capacity',decision:'retain',reason:'Reviewed.',signalIds:['missing']}), /MISSING_REFERENCE/);
  assert.throws(() => recordJudgment(state, {opportunityId:'capacity',decision:'retain',reason:''}), /REQUIRED/);
});

test('retained means distinguish reusable public methods, proposed assets, and recorded rights', () => {
  let state = createPortfolio({opportunities:[inference, engineering]});
  state = upsertAsset(state, {id:'replay',title:'Replay method',description:'Compare original and transformed workloads.',reuseLimits:'Only compatible measured workloads; service acceptance must be rechecked.',opportunityIds:['capacity'],maturity:'available',access:'built'});
  state = upsertAsset(state, {id:'public-method',title:'Public inference method',description:'A method reported by its external authors.',reuseLimits:'Read the implementation license and recheck transfer.',kind:'software',access:'public-reusable',sourceUrl:'https://example.org/method'});
  state = upsertOpportunity(state, {id:'capacity',assetIds:['public-method','replay']});
  assert.deepEqual(linkedAssets(state, 'capacity').map(item => item.id), ['replay','public-method']);
  assert.equal(linkedAssets(state, 'engineering').length, 0);
  assert.equal(portfolioSummary(state).availableAssets, 1);
  assert.equal(portfolioSummary(state).proposedAssets, 1);
  assert.throws(() => upsertAsset(state, {id:'rights',title:'Usage rights',kind:'rights',description:'Recorded permitted access.',reuseLimits:'Limited to the stated parties and scope.',access:'licensed'}), /EVIDENCE_REQUIRED/);
  state = upsertAsset(state, {id:'rights',title:'Usage rights',kind:'rights',description:'A member describes an existing permission.',reuseLimits:'Limited to the recorded agreement.',access:'licensed',maturity:'available',evidenceNote:'Member-entered agreement reference; not independently verified by this workspace.'});
  assert.equal(state.assets.at(-1).access, 'licensed');
  assert.equal(Object.hasOwn(state.assets.at(-1), 'authorized'), false);
  assert.throws(() => upsertAsset(state, {id:'unknown-public',title:'Public artifact',kind:'software',description:'Allegedly reusable.',reuseLimits:'Unknown.',access:'public-reusable'}), /SOURCE_REQUIRED/);
});

test('successor links preserve lineage and reject self-inheritance, cycles and missing assets', () => {
  let state = createPortfolio({opportunities:[inference,engineering]});
  state = upsertOpportunity(state, {id:'successor',title:'A fresh successor',outcome:'Apply the retained means to a different useful requirement.',parentIds:['capacity'],capabilities:['verification']});
  assert.equal(portfolioSummary(state).successors, 1);
  assert.throws(() => upsertOpportunity(state, {id:'capacity',parentIds:['successor']}), /ANCESTRY_CYCLE/);
  assert.throws(() => upsertOpportunity(state, {id:'capacity',parentIds:['capacity']}), /ANCESTRY_CYCLE/);
  assert.throws(() => upsertOpportunity(state, {id:'capacity',assetIds:['imaginary']}), /MISSING_REFERENCE/);
  assert.throws(() => upsertOpportunity(state, {id:'capacity',parentIds:['imaginary']}), /MISSING_REFERENCE/);
  assert.equal(state.opportunities[0].revision, 1);
});

test('editing links from either side removes hidden inverse links and preserves unrelated edits', () => {
  let state = createPortfolio({opportunities:[{...inference,assetIds:['method']},engineering],assets:[{id:'method',title:'Shared method',description:'A reusable method.',reuseLimits:'Only the stated applicability.',opportunityIds:['capacity']}]});
  assert.equal(linkedAssets(state, 'capacity').length, 1);
  state = upsertOpportunity(state, {id:'capacity',assetIds:[]});
  assert.deepEqual(state.assets[0].opportunityIds, []);
  assert.equal(linkedAssets(state, 'capacity').length, 0);
  state = upsertAsset(state, {id:'method',opportunityIds:['capacity','engineering']});
  assert.deepEqual(state.opportunities[0].assetIds, ['method']);
  assert.deepEqual(state.opportunities[1].assetIds, ['method']);
  state = upsertAsset(state, {id:'method',opportunityIds:['engineering']});
  assert.equal(linkedAssets(state, 'capacity').length, 0);
  assert.equal(linkedAssets(state, 'engineering').length, 1);
  state = upsertOpportunity(state, {id:'engineering',title:'Another title'});
  assert.equal(linkedAssets(state, 'engineering').length, 1);
  const oneSided = createPortfolio({opportunities:[inference],assets:[{id:'method',title:'Imported method',description:'An imported one-sided link.',reuseLimits:'Recorded scope.',opportunityIds:['capacity']}]});
  assert.equal(linkedAssets(oneSided,'capacity').length, 1);
  assert.equal(linkedAssets(upsertOpportunity(oneSided,{id:'capacity',assetIds:[]}),'capacity').length, 0);
});

test('compete-to-surpass records a reasoned comparison and immutable snapshots, never an automatic winner', () => {
  let state = createPortfolio({opportunities:[inference, engineering]});
  state = recordChallenge(state, {incumbentId:'capacity',challengerId:'engineering',verdict:'unresolved',reason:'The prototype has not resolved physical transfer.',comparison:'Both candidates receive competent alternatives, equal construction latitude, and a decisive test.'});
  assert.equal(state.challenges[0].verdict, 'unresolved');
  assert.equal(state.opportunities[0].status, 'explore');
  state = upsertOpportunity(state, {id:'engineering',title:'Revised engineering candidate'});
  assert.equal(state.challenges[0].challengerSnapshot.title, 'Adaptive engineering');
  assert.equal(state.challenges[0].challengerSnapshot.revision, 1);
  assert.equal(state.opportunities[1].revision, 2);
  assert.throws(() => recordChallenge(state, {incumbentId:'capacity',challengerId:'capacity',verdict:'challenger',reason:'Compared itself.',comparison:'Same item.'}), /CHALLENGE_IDENTITIES/);
  assert.throws(() => recordChallenge(state, {incumbentId:'capacity',challengerId:'engineering',verdict:'challenger',reason:'',comparison:'Different possibilities.'}), /REQUIRED/);
});

test('portable exports round trip and reject unsupported claims, malformed references and unsafe sources', () => {
  const state = createPortfolio({opportunities:[inference,engineering],signals:[freshSignal]});
  assert.deepEqual(parsePortfolio(exportPortfolio(state)), state);
  assert.throws(() => parsePortfolio(JSON.stringify({...state,schema:'frontier/opportunity-portfolio-v2'})), /SCHEMA/);
  assert.throws(() => parsePortfolio(JSON.stringify({...state,verified:true})), /UNKNOWN_FIELD/);
  assert.throws(() => createPortfolio({opportunities:[{...inference,profit:999999}]}), /UNKNOWN_FIELD/);
  assert.throws(() => createPortfolio({opportunities:[{...inference,status:'proven'}]}), /CHOICE/);
  assert.throws(() => createPortfolio({opportunities:[inference,inference]}), /DUPLICATE/);
  assert.throws(() => createPortfolio({opportunities:[{...inference,sources:['javascript:alert(1)']}]}), /URL/);
  assert.throws(() => addSignal(state, {...freshSignal,id:'bad-url',sourceUrl:'https://name:secret@example.org/'}), /URL/);
  assert.throws(() => addSignal(state, {...freshSignal,id:'bad-date',observedAt:'2026-02-30'}), /DATE/);
  assert.throws(() => validatePortfolio({...state,judgments:[{id:'j',opportunityId:'capacity',opportunityRevision:99,decision:'investigate',reason:'Future judgment.'}]}), /FUTURE_REVISION/);
  assert.throws(() => createPortfolio({opportunities:null}), /LIST/);
  assert.throws(() => parsePortfolio('🧠'.repeat(MAX_BYTES / 4 + 1)), /TOO_LARGE/);
  assert.throws(() => parsePortfolio('{"schema":'), /JSON/);
});

test('investigation handoff carries productive means, skeptical taste, evidence and current challenges', () => {
  let state = createPortfolio({opportunities:[inference, engineering],signals:[freshSignal]});
  state = upsertAsset(state, {title:'Retained constructor',description:'Construct related tests.',reuseLimits:'Only within its measured applicability.',opportunityIds:['capacity']});
  state = recordJudgment(state, {opportunityId:'capacity',decision:'investigate',reason:'The next experiment is consequential.'});
  state = recordChallenge(state, {incumbentId:'capacity',challengerId:'engineering',verdict:'unresolved',reason:'Both need a decisive experiment.',comparison:'Equal resources and capable complete alternatives.'});
  const prompt = buildInvestigationPrompt(state, 'capacity');
  assert.match(prompt, /does not require sales, payment, real production, or full cost accounting/);
  assert.match(prompt, /what survives a model upgrade/);
  assert.match(prompt, /erode our ability to capture/);
  assert.match(prompt, /Retained constructor/);
  assert.match(prompt, /Only within its measured applicability/);
  assert.match(prompt, /priorChallenges/);
  assert.match(prompt, /priorJudgments/);
  assert.match(prompt, /Adaptive engineering/);
  assert.match(buildInvestigationPrompt(state, 'capacity', {lang:'fr'}), /ni ventes, ni paiement/);
  assert.equal(state.judgments.length, 1);
});

test('large multilingual handoffs fit the existing mission input and announce abbreviation without changing stored evidence', () => {
  const long = '前沿'.repeat(1100);
  const huge = {...inference,outcome:long,constraint:long,productiveMeans:long,capturePath:long,frontierDependency:long,strongestAlternative:long,decisiveExperiment:long,nextPossibility:long,evidenceNote:long,sources:['https://example.org/' + 'a'.repeat(1800)]};
  let state = createPortfolio({opportunities:[huge,...Array.from({length:8},(_,i)=>({...engineering,id:'other-'+i,outcome:long,productiveMeans:long,strongestAlternative:long}))]});
  for (let i=0;i<8;i++) state = upsertAsset(state, {id:'means-'+i,title:'Means '+i,description:long,reuseLimits:long,opportunityIds:['capacity'],sourceUrl:'https://example.org/'+String(i)+'a'.repeat(1800)});
  for (let i=0;i<8;i++) state = addSignal(state, {...freshSignal,id:'new-'+i,summary:long,sourceUrl:'https://example.org/'+String(i)+'b'.repeat(1800)});
  for (let i=0;i<5;i++) state = recordJudgment(state, {opportunityId:'capacity',decision:'explore',reason:long,exceptionalBecause:long,weakness:long});
  const prompt = buildInvestigationPrompt(state, 'capacity');
  assert.ok(new TextEncoder().encode(prompt).length <= MAX_PROMPT_BYTES);
  assert.match(prompt, /Abbreviated handoff/);
  assert.equal(state.opportunities[0].outcome, long);
  const data = JSON.parse(prompt.slice(prompt.indexOf('\n\n{') + 2));
  for (const source of data.opportunity.sources) assert.doesNotThrow(() => new URL(source));
  assert.equal(data.opportunity.sources[0], huge.sources[0]);
});

test('pairwise handoff carries both candidates, source URLs, statuses, alternatives, experiments and parent context', () => {
  let state = createPortfolio({opportunities:[{...inference,sources:['https://example.org/capacity-v1']},{...engineering,decisiveExperiment:'Compare constructed designs on a fresh requirement.',sources:['https://example.org/engineering-v2'],parentIds:['capacity'],status:'investigate'}]});
  state = recordJudgment(state, {opportunityId:'capacity',decision:'retain',reason:'Keep the productive means for a later comparison.'});
  const prior = exportPortfolio(state);
  for (const lang of ['en','fr']) {
    const prompt = buildChallengePrompt(state, 'capacity', 'engineering', {lang});
    const data = JSON.parse(prompt.slice(prompt.indexOf('\n\n{') + 2));
    assert.equal(data.incumbent.id, 'capacity');
    assert.equal(data.challenger.id, 'engineering');
    assert.equal(data.incumbent.status, 'retain');
    assert.equal(data.challenger.status, 'investigate');
    assert.deepEqual(data.incumbent.sources, ['https://example.org/capacity-v1']);
    assert.deepEqual(data.challenger.sources, ['https://example.org/engineering-v2']);
    assert.equal(data.incumbent.strongestAlternative, inference.strongestAlternative);
    assert.equal(data.challenger.strongestAlternative, engineering.strongestAlternative);
    assert.equal(data.incumbent.decisiveExperiment, inference.decisiveExperiment);
    assert.equal(data.challenger.decisiveExperiment, 'Compare constructed designs on a fresh requirement.');
    assert.equal(data.parentOpportunities.challenger[0].status, 'retain');
    assert.ok(new TextEncoder().encode(prompt).length <= MAX_PROMPT_BYTES);
  }
  assert.equal(exportPortfolio(state), prior);
  assert.match(buildChallengePrompt(state,'capacity','engineering'), /incumbent, challenger, tie, or unresolved/);
  assert.throws(() => buildChallengePrompt(state,'capacity','capacity'), /CHALLENGE_IDENTITIES/);
  assert.throws(() => buildChallengePrompt(state,'capacity','missing'), /MISSING_REFERENCE/);
});

test('maximum-field Unicode pairwise handoff remains under20KiB with both sources intact and explicit abbreviation', () => {
  const long = '新🧠'.repeat(700);
  const detailed = {outcome:long,constraint:long,productiveMeans:long,capturePath:long,frontierDependency:long,strongestAlternative:long,decisiveExperiment:long,nextPossibility:long,evidenceNote:long};
  const sourceA = 'https://example.org/incumbent/' + 'a'.repeat(1900);
  const sourceB = 'https://example.org/challenger/' + 'b'.repeat(1900);
  let state = createPortfolio({opportunities:[{...inference,...detailed,sources:[sourceA],status:'retain'},{...engineering,...detailed,sources:[sourceB],status:'investigate',parentIds:['capacity']}]});
  for (let i=0;i<5;i++) state = upsertAsset(state,{id:'asset-'+i,title:'Retained means '+i,description:long,reuseLimits:long,opportunityIds:['capacity','engineering'],sourceUrl:'https://example.org/asset-'+i+'c'.repeat(1900)});
  for (let i=0;i<5;i++) state = addSignal(state,{...freshSignal,id:'signal-'+i,capabilities:['inference','engineering'],summary:long,sourceUrl:'https://example.org/signal-'+i+'d'.repeat(1900)});
  state = recordChallenge(state,{incumbentId:'capacity',challengerId:'engineering',verdict:'unresolved',reason:long,comparison:long});
  const prior = exportPortfolio(state);
  for (const lang of ['en','fr']) {
    const prompt = buildChallengePrompt(state,'capacity','engineering',{lang});
    const bytes = new TextEncoder().encode(prompt).length;
    assert.ok(bytes <= MAX_PROMPT_BYTES, `Challenge prompt used ${bytes} bytes`);
    const data = JSON.parse(prompt.slice(prompt.indexOf('\n\n{') + 2));
    assert.ok(data.handoffNote);
    assert.equal(data.incumbent.id, 'capacity');
    assert.equal(data.challenger.id, 'engineering');
    assert.equal(data.incumbent.status, 'retain');
    assert.equal(data.challenger.status, 'investigate');
    assert.deepEqual(data.incumbent.sources, [sourceA]);
    assert.deepEqual(data.challenger.sources, [sourceB]);
    assert.ok(data.incumbent.strongestAlternative);
    assert.ok(data.challenger.strongestAlternative);
    assert.ok(data.incumbent.decisiveExperiment);
    assert.ok(data.challenger.decisiveExperiment);
    assert.equal(data.parentOpportunities.challenger[0].status, 'retain');
  }
  assert.equal(exportPortfolio(state), prior);
});
