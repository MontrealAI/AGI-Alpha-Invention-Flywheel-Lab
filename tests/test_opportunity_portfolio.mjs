import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SCHEMA, MAX_BYTES, MAX_PROMPT_BYTES, createPortfolio, validatePortfolio,
  parsePortfolio, exportPortfolio, upsertOpportunity, upsertAsset, addSignal, setPortfolioFocus,
  recordJudgment, recordChallenge, reopenQueue, linkedAssets, portfolioSummary,
  buildInvestigationPrompt, buildChallengePrompt, createExperiment, recordExperimentResult,
  experimentCharterDigest, normalizeExperimentMissionReceipt, verifyExperimentReceiptBindings,
  normalizeDiscoveryProposal, upsertDiscoveryProposal, createDiscoveryOrigin, normalizeDiscoveryOrigin, buildDiscoveryPrompt, experimentSourcesForOpportunity,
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
const experimentCharter = {
  question:'Does the constructed method meet the same service target at lower complete cost?',
  protocol:'Freeze an authorized workload; run the direct method and construction with equal permissions, then independently check their outputs.',
  acceptance:'Both arms must meet the same error and latency thresholds; count construction, failures, and checking.',
  strongestAlternative:'Direct native adoption with the same source information and construction latitude.',
  costScope:'Record construction, execution, checking, maintenance, and unknown bills separately.',
  sources:[{url:'https://example.org/method/v1',version:'v1.0.0',sha256:'a'.repeat(64)}],
};

const returnedProposal = {
  title:'A replayable measurement constructor',outcome:'Recover an explicitly bounded useful measurement from available observations.',
  beneficiary:'A laboratory deciding whether another observation is necessary.',
  arrangement:'Pair retained measurements with a declared forward model and an independent reconstruction check.',
  constraint:'The observations do not determine every possible parameter.',
  missingMeans:'A calibrated interface between the observed samples and the reconstruction.',
  productiveMeans:'Versioned input fixtures, a reconstruction instrument and independent acceptance checks.',
  capturePath:'Retain the reusable method and seek a voluntary deployment agreement.',
  frontierDependency:'A source update may change the feasible reconstruction scope.',
  strongestAlternative:'Use the capable existing reconstruction package or acquire the missing observation.',
  decisiveExperiment:'Freeze observations and compare both methods on held-out known truth.',
  acceptance:'Report every supplied case, preserve failures, and meet the frozen error bounds.',
  nextPossibility:'Test whether the same retained means support a different measurement requirement.',
  exceptionalBecause:'A successful interface could make a formerly inaccessible measurement practical.',
  assumptions:['The supplied calibration is applicable.'],
  participants:[{role:'Laboratory',contribution:'Authorized observations',outsideOption:'Acquire another observation',reasonToJoin:'Test a less burdensome measurement path'}],
  limits:'No new physical information or economic advantage has been established.',
  capabilities:['science','verification'],
  sources:[{url:'https://example.org/primary-method',title:'Primary method',version:'v2',sha256:'a'.repeat(64),publishedAt:'2026-11-29'}],
};

test('structured discoveries preserve full arrangements and source identities without importing claimed authority',async()=>{
  const raw=JSON.stringify({opportunities:[returnedProposal]});
  const origin=await createDiscoveryOrigin(raw,{candidateIndex:0});
  const supplied={...returnedProposal,id:'capacity',status:'retain',evidenceKind:'independent-review',assetIds:['invented'],parentIds:['invented'],origin:{verified:true}};
  const draft=normalizeDiscoveryProposal(supplied,{origin});
  for(const key of ['title','outcome','constraint','productiveMeans','capturePath','frontierDependency','strongestAlternative','decisiveExperiment','nextPossibility'])assert.equal(draft[key],returnedProposal[key]);
  for(const key of ['beneficiary','arrangement','missingMeans','acceptance','exceptionalBecause','assumptions','participants','limits'])assert.deepEqual(draft.discovery[key],returnedProposal[key]);
  assert.deepEqual(draft.discovery.sourceReferences,returnedProposal.sources);assert.deepEqual(draft.sources,[returnedProposal.sources[0].url]);
  assert.equal(draft.evidenceKind,'hypothesis');assert.equal(draft.status,'explore');assert.deepEqual(draft.assetIds,[]);assert.deepEqual(draft.parentIds,[]);
  assert.deepEqual(draft.origin,origin);assert.notEqual(draft.id,'capacity');assert.ok(Object.isFrozen(draft.discovery.participants[0]));
  let state=upsertDiscoveryProposal(createPortfolio({opportunities:[inference]}),supplied,{origin});
  assert.equal(state.opportunities.length,2);assert.deepEqual(state.opportunities[0],createPortfolio({opportunities:[inference]}).opportunities[0]);
  const id=state.opportunities[1].id;
  state=upsertOpportunity(state,{id,title:'Member-refined title',evidenceNote:'Keep this local correction.'});
  state=recordJudgment(state,{opportunityId:id,decision:'investigate',reason:'The next comparison is worthwhile.'});
  const before=exportPortfolio(state);
  assert.equal(exportPortfolio(upsertDiscoveryProposal(state,supplied,{origin})),before,'same return cannot overwrite member edits or append a duplicate');
  assert.deepEqual(parsePortfolio(before),state);
  assert.deepEqual(normalizeDiscoveryProposal(draft,{origin}).discovery,draft.discovery,'normalization does not grow duplicate source references');
  const unbound=normalizeDiscoveryProposal({title:'A proposal',hypothesis:'A possible outcome.',productiveAsset:'A proposed means.',origin});
  assert.equal(unbound.origin,undefined);assert.equal(unbound.id,undefined);assert.equal(unbound.outcome,'A possible outcome.');
  assert.throws(()=>normalizeDiscoveryProposal({...returnedProposal,sources:[{url:'javascript:alert(1)'}]}),/URL/);
  assert.throws(()=>normalizeDiscoveryProposal({...returnedProposal,participants:[{role:'Lab',authorized:true}]}),/UNKNOWN_FIELD/);
  assert.throws(()=>normalizeDiscoveryProposal({...returnedProposal,acceptance:{verified:true}}),/TEXT/);
  assert.throws(()=>normalizeDiscoveryProposal({...returnedProposal,capabilities:['guaranteed-profit']}),/CHOICE/);
});

test('discovery provenance hashes exact returned UTF-8 and snapshots mutable mission context before awaiting',async()=>{
  const missionId='01234567-89ab-4def-abcd-0123456789ab';
  const context={candidateIndex:2,missionId,missionRevision:3,runId:missionId+':7',requestId:'b'.repeat(64),reportSha256:'c'.repeat(64)};
  const raw='A returned possibility.\nUne possibilité. 🧠';
  let resume;const gate=new Promise(resolve=>{resume=resolve;});
  const pending=createDiscoveryOrigin(raw,context,{subtle:{digest:async(...args)=>{await gate;return crypto.subtle.digest(...args);}}});
  context.missionRevision=99;context.runId=missionId+':8';resume();
  const origin=await pending;
  assert.equal(origin.missionRevision,3);assert.equal(origin.runId,missionId+':7');assert.equal(origin.returnBytes,new TextEncoder().encode(raw).length);
  const expected=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))).toString('hex');
  assert.equal(origin.returnSha256,expected);assert.notEqual((await createDiscoveryOrigin(raw+'\n')).returnSha256,expected);
  assert.equal((await createDiscoveryOrigin(raw)).missionId,null);
  for(const changed of [{candidateIndex:16},{candidateIndex:NaN},{candidateIndex:-0},{missionRevision:1},{missionId,missionRevision:1,runId:'other:1'},{reportSha256:'x'},{verified:true}])await assert.rejects(createDiscoveryOrigin(raw,changed));
  assert.throws(()=>normalizeDiscoveryOrigin({...origin,returnBytes:0}),/BYTES/);
  await assert.rejects(createDiscoveryOrigin('🧠'.repeat(9000)),/BYTES/);
});

test('investigation and discovery use adverse results and costs while excluding unrelated private records',()=>{
  const secret='UNRELATED_PRIVATE_CONTEXT';
  let state=createPortfolio({opportunities:[inference,{...engineering,title:secret,outcome:secret}]});
  state=createExperiment(state,'capacity',experimentCharter);
  state=recordExperimentResult(state,'experiment-1',{outcome:'challenged',observation:'The direct public method won on the frozen workload.',costNote:'Construction required 4 hours; checking required 2 hours.',evidenceUrls:['https://example.org/failed-comparison']});
  const before=exportPortfolio(state);
  for(const lang of ['en','fr']){
    const investigation=buildInvestigationPrompt(state,'capacity',{lang});
    assert.match(investigation,/direct public method won/);assert.match(investigation,/Construction required 4 hours/);assert.doesNotMatch(investigation,new RegExp(secret));
    const empty=buildDiscoveryPrompt(state,{lang});assert.doesNotMatch(empty,/direct public method won|UNRELATED_PRIVATE_CONTEXT|Capacity rights/);
    const focused=buildDiscoveryPrompt(setPortfolioFocus(state,'capacity'),{lang,sourceContext:[{url:'https://example.org/current',title:'Current source',summary:'A declared current capability.',publishedAt:'2026-11-30'}]});
    assert.match(focused,/direct public method won/);assert.match(focused,/Construction required 4 hours/);assert.doesNotMatch(focused,new RegExp(secret));
    const data=JSON.parse(focused.slice(focused.indexOf('\n\n{')+2));
    assert.equal(data.experience.adverseFindings[0].outcome,'challenged');assert.equal(data.sourceContext[0].publishedAt,'2026-11-30');
    assert.match(buildDiscoveryPrompt(state,{lang,scope:'portfolio'}),new RegExp(secret));
    assert.ok(new TextEncoder().encode(focused).length<=MAX_PROMPT_BYTES);
  }
  assert.equal(exportPortfolio(state),before);
  assert.throws(()=>buildDiscoveryPrompt(state,{scope:'all-private-context'}),/CHOICE/);
  assert.throws(()=>buildDiscoveryPrompt(state,{sourceContext:[{url:'file:///private'}]}),/URL/);
});

test('a scoped successor inherits only its linked ancestor observations with their original acceptance',()=>{
  let state=createPortfolio({opportunities:[inference,{...engineering,outcome:'UNRELATED_PARENT_EXPERIMENT'}]});
  state=createExperiment(state,'capacity',experimentCharter);
  state=recordExperimentResult(state,'experiment-1',{outcome:'challenged',observation:'Parent checks failed on case three.',costNote:'Measured two local runs; external cost unknown.'});
  state=createExperiment(state,'engineering',{...experimentCharter,question:'UNRELATED_PARENT_EXPERIMENT'});
  state=recordExperimentResult(state,'experiment-2',{outcome:'supported',observation:'UNRELATED_PARENT_EXPERIMENT',costNote:'Unrelated recorded costs.'});
  state=upsertOpportunity(state,{id:'successor',title:'A materially different requirement',outcome:'Meet a new measurement acceptance.',parentIds:['capacity']});
  state=setPortfolioFocus(state,'successor');
  for(const make of [()=>buildInvestigationPrompt(state,'successor'),()=>buildDiscoveryPrompt(state)]){
    const prompt=make(),data=JSON.parse(prompt.slice(prompt.indexOf('\n\n{')+2));
    assert.match(prompt,/Parent checks failed on case three/);assert.doesNotMatch(prompt,/UNRELATED_PARENT_EXPERIMENT/);
    assert.deepEqual(data.inheritedExperience.opportunities.map(item=>item.id),['capacity']);
    assert.equal(data.inheritedExperience.experience.experiments[0].acceptance,experimentCharter.acceptance);
    assert.match(data.inheritedExperience.scope,/fresh successor qualification/);
    assert.equal(data.experience.experimentCount,0);
  }
});

test('large discovery handoffs disclose abbreviation and preserve source and return identities',async()=>{
  const long='界🧠'.repeat(600),source='https://example.org/method/'+ 'a'.repeat(1800);
  const origin=await createDiscoveryOrigin('An exact returned proposal.');
  const draft=normalizeDiscoveryProposal({...returnedProposal,
    ...Object.fromEntries(['outcome','constraint','productiveMeans','capturePath','frontierDependency','strongestAlternative','decisiveExperiment','nextPossibility','beneficiary','arrangement','missingMeans','exceptionalBecause','limits'].map(key=>[key,long])),
    acceptance:long+long,sources:[{url:source,title:'A large source reference',version:'v1',sha256:'d'.repeat(64),publishedAt:'2026-11-30'}],
  },{origin});
  let state=upsertOpportunity(createPortfolio(),draft);
  state=setPortfolioFocus(state,draft.id);
  const before=exportPortfolio(state);
  for(const lang of ['en','fr']){
    const prompt=buildDiscoveryPrompt(state,{lang});
    assert.ok(new TextEncoder().encode(prompt).length<=MAX_PROMPT_BYTES);
    const data=JSON.parse(prompt.slice(prompt.indexOf('\n\n{')+2));
    assert.ok(data.handoffNote);assert.equal(data.opportunities[0].sources[0],source);
    assert.equal(data.opportunities[0].discovery.sourceReferences[0].url,source);
    assert.equal(data.opportunities[0].discovery.sourceReferences[0].sha256,'d'.repeat(64));
    assert.equal(data.opportunities[0].origin.returnSha256,origin.returnSha256);
  }
  assert.equal(exportPortfolio(state),before);
});

test('daily focus is absent from fresh examples and old files until explicitly selected', () => {
  for(const language of ['en','fr']){
    const seeded=seedPortfolio(language);
    assert.equal(seeded.focusOpportunityId,null,'investigate statuses and available example means do not imply member focus');
    const legacy=JSON.parse(exportPortfolio(seeded));delete legacy.focusOpportunityId;
    const restored=parsePortfolio(JSON.stringify(legacy));
    assert.equal(restored.focusOpportunityId,null);
    for(const key of Object.keys(legacy))assert.deepEqual(restored[key],legacy[key]);
  }
  assert.equal(createPortfolio().focusOpportunityId,null);
});

test('explicit focus survives export and edits without changing frozen evidence or opportunity revisions',async()=>{
  const initial=createExperiment(createPortfolio({opportunities:[inference,engineering]}),'capacity',experimentCharter);
  const before=exportPortfolio(initial),charterHash=await experimentCharterDigest(initial.experiments[0]);
  const focused=setPortfolioFocus(initial,'engineering');
  assert.equal(focused.focusOpportunityId,'engineering');assert.equal(exportPortfolio(initial),before);
  for(const key of ['opportunities','assets','signals','judgments','challenges','experiments'])assert.deepEqual(focused[key],initial[key]);
  assert.equal(await experimentCharterDigest(focused.experiments[0]),charterHash);
  assert.deepEqual(parsePortfolio(exportPortfolio(focused)),focused);
  const edited=upsertOpportunity(focused,{id:'engineering',title:'A refined direction'});
  assert.equal(edited.focusOpportunityId,'engineering');
  assert.equal(await experimentCharterDigest(edited.experiments[0]),charterHash);
  assert.deepEqual(setPortfolioFocus(focused,null),initial);
  assert.deepEqual(setPortfolioFocus(focused,'engineering'),focused);
  assert.equal(createPortfolio({opportunities:[inference],focusOpportunityId:'capacity'}).focusOpportunityId,'capacity');
});

test('daily focus rejects malformed or missing targets without changing the original portfolio',()=>{
  const initial=createPortfolio({opportunities:[inference]}),before=exportPortfolio(initial);
  for(const value of ['',undefined,0,{},[],true,'not a valid id'])assert.throws(()=>setPortfolioFocus(initial,value),/PORTFOLIO_ID/);
  assert.throws(()=>setPortfolioFocus(initial,'missing'),/MISSING_REFERENCE/);
  assert.throws(()=>validatePortfolio({...initial,focusOpportunityId:'missing'}),/MISSING_REFERENCE/);
  assert.throws(()=>parsePortfolio(JSON.stringify({...initial,focusOpportunityId:'missing'})),/MISSING_REFERENCE/);
  assert.throws(()=>createPortfolio({focusOpportunityId:'capacity'}),/MISSING_REFERENCE/);
  assert.equal(exportPortfolio(initial),before);
});

test('source-linked signals select only explicit opportunities without guessing capability tags or widening immutable scope', () => {
  const base = createPortfolio({opportunities:[inference,engineering,{...inference,id:'untagged',capabilities:[]}]});
  const specific = {...freshSignal,id:'specific',capabilities:[],opportunityIds:['engineering']};
  const state = addSignal(base, specific);
  assert.deepEqual(reopenQueue(state).map(row=>row.opportunityId), ['engineering']);
  assert.deepEqual(reopenQueue(addSignal(base,{...specific,opportunityIds:[]})), []);
  assert.deepEqual(reopenQueue(addSignal(base,{...specific,opportunityIds:['untagged']})).map(row=>row.opportunityId), ['untagged']);
  assert.deepEqual(reopenQueue(addSignal(base,freshSignal)).map(row=>row.opportunityId), ['capacity']);
  assert.deepEqual(parsePortfolio(exportPortfolio(state)), state);
  assert.throws(()=>addSignal(state,{...specific,opportunityIds:['engineering','capacity']}), /SIGNAL_IMMUTABLE/);
  assert.throws(()=>addSignal(base,{...specific,opportunityIds:['missing']}), /MISSING_REFERENCE/);
  assert.throws(()=>addSignal(base,{...specific,opportunityIds:['engineering','engineering']}), /DUPLICATE/);
  assert.throws(()=>addSignal(base,{...specific,opportunityIds:undefined}), /LIST/);
  assert.throws(()=>addSignal(base,{...freshSignal,capabilities:[]}), /CAPABILITY_REQUIRED/);
  assert.equal(state.opportunities[1].status, 'explore');
  assert.equal(state.opportunities[1].evidenceKind, 'hypothesis');
});

test('charter digests snapshot normalized inputs before asynchronous hashing and exclude later observations', async () => {
  const state = createExperiment(createPortfolio({opportunities:[inference]}), 'capacity', experimentCharter);
  const charter = state.experiments[0], mutable = structuredClone(charter);
  let resume;
  const gate = new Promise(resolve=>{resume=resolve;});
  const delayedCrypto = {subtle:{digest:async (...args)=>{await gate;return crypto.subtle.digest(...args);}}};
  const pending = experimentCharterDigest(mutable,delayedCrypto);
  mutable.acceptance='A different acceptance test'; mutable.sourceSnapshot[0].version='v99';
  resume();
  assert.equal(await pending, await experimentCharterDigest(charter));
  assert.notEqual(await experimentCharterDigest(mutable), await experimentCharterDigest(charter));
  const recorded = recordExperimentResult(state,charter.id,{outcome:'inconclusive',observation:'A needed observation is missing.',costNote:'Only local inspection was performed.'});
  assert.equal(await experimentCharterDigest(recorded.experiments[0]),await experimentCharterDigest(charter));
  const {results,...withoutResults}=charter;
  assert.equal(await experimentCharterDigest(withoutResults),await experimentCharterDigest(charter));
});

test('typed mission receipts preserve byte identities without promoting claims and reject malformed or misdirected imports', async () => {
  let state = createExperiment(createPortfolio({opportunities:[inference]}), 'capacity', experimentCharter);
  const exp=state.experiments[0], missionId='01234567-89ab-4def-abcd-0123456789ab';
  const receipt={schema:'frontier/experiment-mission-receipt-v1',
    experiment:{id:exp.id,opportunityId:exp.opportunityId,opportunityRevision:exp.opportunityRevision,charterSha256:await experimentCharterDigest(exp)},
    missionId,missionRevision:1,runId:missionId+':1',requestId:'1'.repeat(64),reportSha256:'2'.repeat(64),missionSha256:'3'.repeat(64),
    provider:'assisted',model:null,recordedAt:'2026-11-29T21:00:00.000Z',
    retainedFiles:[{name:'observations.csv',sha256:'4'.repeat(64),bytes:128}],
    reportedReferences:[{label:'Declared source',url:'https://example.org/report',sha256:'5'.repeat(64)}]};
  state=recordExperimentResult(state,exp.id,{outcome:'supported',observation:'Member-reported comparison passed.',costNote:'This is a member observation.',missionReceipt:receipt});
  assert.deepEqual(await verifyExperimentReceiptBindings(state),state);
  const focused=setPortfolioFocus(state,'capacity');
  assert.deepEqual(await verifyExperimentReceiptBindings(focused),focused);
  assert.deepEqual(focused.experiments,state.experiments,'selecting a focus cannot change a retained mission receipt or charter');
  assert.deepEqual(parsePortfolio(exportPortfolio(state)).experiments[0].results[0].missionReceipt,receipt);
  assert.equal(state.opportunities[0].evidenceKind,'hypothesis');
  assert.equal(state.opportunities[0].status,'explore');
  assert.ok(Object.isFrozen(state.experiments[0].results[0].missionReceipt.retainedFiles[0]));
  const attacks=[r=>r.verified=true,r=>r.experiment.id='different',r=>r.experiment.opportunityId='engineering',
    r=>r.experiment.opportunityRevision=2,r=>r.experiment.charterSha256='x',r=>delete r.experiment.opportunityRevision,
    r=>r.reportSha256='x',r=>r.requestId='unbound',r=>r.missionSha256='x',r=>r.missionId='not-a-uuid',
    r=>r.runId='different:1',r=>r.runId=missionId+':01',r=>r.missionRevision=0,r=>delete r.missionRevision,
    r=>r.provider='certified',r=>r.recordedAt=null,r=>r.retainedFiles[0].bytes=NaN,
    r=>r.retainedFiles[0].sha256='x',r=>r.retainedFiles[0].verified=true,
    r=>r.reportedReferences[0].url='javascript:alert(1)',r=>r.reportedReferences[0].sha256='x',
    r=>r.experiment.authorized=true];
  for(const mutate of attacks){const changed=structuredClone(state);mutate(changed.experiments[0].results[0].missionReceipt);assert.throws(()=>validatePortfolio(changed));}
  assert.equal(normalizeExperimentMissionReceipt({...receipt,requestId:null}).requestId,null);
  const collision=structuredClone(state);collision.experiments[0].acceptance='A substituted charter under the same ID.';
  await assert.rejects(verifyExperimentReceiptBindings(collision),/EXPERIMENT_RECEIPT_BINDING/);
  const mutable=structuredClone(state),pending=verifyExperimentReceiptBindings(mutable);
  mutable.experiments[0].acceptance='Modified after the import check began.';
  assert.deepEqual(await pending,state);
});

test('old v1 portfolios import with an empty experiment history and preserve their other records', () => {
  for(const language of ['en','fr']) {
    const current=seedPortfolio(language),legacy=JSON.parse(exportPortfolio(current));
    delete legacy.experiments;
    const restored=parsePortfolio(JSON.stringify(legacy));
    assert.equal(restored.schema,SCHEMA);assert.deepEqual(restored.experiments,[]);
    for(const key of Object.keys(legacy)) assert.deepEqual(restored[key],legacy[key]);
    assert.equal(portfolioSummary(restored).experiments,0);
    assert.equal(portfolioSummary(restored).experimentResults,0);
  }
});

test('experiment charters freeze the exact opportunity revision and supplied source metadata without executing or inventing a time', () => {
  const initial=createPortfolio({opportunities:[{...inference,sources:['https://example.org/original']}]});
  const supplied=structuredClone(experimentCharter),before=exportPortfolio(initial);
  const state=createExperiment(initial,'capacity',supplied),entry=state.experiments[0];
  assert.equal(exportPortfolio(initial),before);
  assert.equal(entry.id,'experiment-1');assert.equal(entry.opportunityId,'capacity');assert.equal(entry.opportunityRevision,1);
  assert.deepEqual(entry.opportunitySnapshot,initial.opportunities[0]);
  assert.deepEqual(entry.sourceSnapshot,supplied.sources);assert.equal(entry.createdAt,null);assert.deepEqual(entry.results,[]);
  supplied.sources[0].version='v2';supplied.acceptance='Weakened after seeing a result';
  assert.equal(entry.sourceSnapshot[0].version,'v1.0.0');assert.equal(entry.acceptance,experimentCharter.acceptance);
  assert.throws(()=>{entry.acceptance='Different threshold';},TypeError);
  assert.throws(()=>entry.results.push({}),TypeError);
  assert.throws(()=>{entry.opportunitySnapshot.title='Renamed';},TypeError);
  assert.throws(()=>{entry.sourceSnapshot[0].sha256='b'.repeat(64);},TypeError);
  const {sources,...withoutSources}=experimentCharter;
  const inherited=createExperiment(initial,'capacity',withoutSources).experiments[0];
  assert.deepEqual(inherited.sourceSnapshot,[{url:'https://example.org/original',version:'',sha256:''}]);
  assert.equal(inherited.createdAt,null);
  assert.equal(state.opportunities[0].status,'explore');assert.equal(state.opportunities[0].evidenceKind,'hypothesis');
  assert.deepEqual(parsePortfolio(exportPortfolio(state)),state);
});

test('amendments create a new charter while opportunity edits and observation corrections retain prior history', () => {
  let state=createExperiment(createPortfolio({opportunities:[inference]}),'capacity',{...experimentCharter,createdAt:'2026-11-29T20:00:00Z'});
  const original=JSON.stringify(state.experiments[0]);
  state=upsertOpportunity(state,{id:'capacity',title:'A revised opportunity',sources:['https://example.org/method/v2']});
  assert.equal(JSON.stringify(state.experiments[0]),original);
  state=createExperiment(state,'capacity',{...experimentCharter,acceptance:'A separately registered new acceptance threshold.',createdAt:'2026-11-29T20:01:00Z'});
  assert.equal(state.experiments[1].id,'experiment-2');assert.equal(state.experiments[1].opportunityRevision,2);
  assert.equal(JSON.stringify(state.experiments[0]),original);
  assert.throws(()=>createExperiment(state,'capacity',{...experimentCharter,id:'experiment-1'}),/UNKNOWN_FIELD/);
  state=recordExperimentResult(state,'experiment-1',{outcome:'supported',observation:'The member observed both arms meet the registered threshold.',costNote:'Complete cost remains unmeasured.',evidenceUrls:['https://example.org/result'],recordedAt:'2026-11-29T20:02:00Z'});
  const first=JSON.stringify(state.experiments[0].results[0]);
  state=recordExperimentResult(state,'experiment-1',{outcome:'challenged',observation:'Correction: an omitted source condition invalidates transfer.',costNote:'The failed attempt remains a cost.',recordedAt:'2026-11-29T20:03:00Z'});
  assert.equal(JSON.stringify(state.experiments[0].results[0]),first);
  assert.deepEqual(state.experiments[0].results.map(r=>[r.id,r.experimentId,r.outcome]),[['result-1','experiment-1','supported'],['result-2','experiment-1','challenged']]);
  assert.equal(state.experiments[0].acceptance,experimentCharter.acceptance);
  assert.equal(state.opportunities[0].status,'explore');assert.equal(state.opportunities[0].evidenceKind,'hypothesis');
  assert.equal(state.assets.length,0);assert.equal(Object.hasOwn(state,'revenue'),false);
  assert.equal(portfolioSummary(state).experiments,2);assert.equal(portfolioSummary(state).experimentResults,2);
  assert.throws(()=>recordExperimentResult(state,'experiment-1',{outcome:'inconclusive',observation:'Attempted replacement',costNote:'Unknown',id:'result-1'}),/UNKNOWN_FIELD/);
  assert.throws(()=>{state.experiments[0].results[0].outcome='inconclusive';},TypeError);
});

test('retaining an experiment asset requires an existing link and preserves the recorded asset after later edits', () => {
  let state=createExperiment(createPortfolio({opportunities:[inference,engineering]}),'capacity',experimentCharter);
  const observation={outcome:'inconclusive',observation:'The replay procedure works; the proposed service advantage is unresolved.',costNote:'Construction cost recorded separately.',retainedAssetId:'replay',reuseLimits:'Recheck inputs, service acceptance, and current permission.'};
  assert.throws(()=>recordExperimentResult(state,'experiment-1',observation),/EXPERIMENT_ASSET_LINK/);
  state=upsertAsset(state,{id:'replay',title:'Useful replay',kind:'software',description:'A reusable comparison procedure.',reuseLimits:'Compatible workloads only.',opportunityIds:['engineering'],maturity:'tested',access:'built'});
  assert.throws(()=>recordExperimentResult(state,'experiment-1',observation),/EXPERIMENT_ASSET_LINK/);
  state=upsertAsset(state,{id:'replay',opportunityIds:['capacity','engineering']});
  assert.throws(()=>recordExperimentResult(state,'experiment-1',{...observation,reuseLimits:''}),/REQUIRED/);
  const oneSided=structuredClone(state);
  oneSided.assets.find(item=>item.id==='replay').opportunityIds=[];
  assert.equal(linkedAssets(oneSided,'capacity')[0].id,'replay');
  const fromLegacyLink=recordExperimentResult(oneSided,'experiment-1',observation);
  assert.deepEqual(fromLegacyLink.experiments[0].results[0].retainedAssetSnapshot.opportunityIds,[]);
  assert.deepEqual(parsePortfolio(exportPortfolio(fromLegacyLink)),fromLegacyLink);
  state=recordExperimentResult(state,'experiment-1',observation);
  const retained=JSON.stringify(state.experiments[0].results[0]);
  assert.equal(state.experiments[0].results[0].retainedAssetSnapshot.title,'Useful replay');
  assert.equal(state.experiments[0].results[0].recordedAt,null);
  state=upsertAsset(state,{id:'replay',title:'Changed description',reuseLimits:'New conditions require review.',opportunityIds:['engineering']});
  assert.equal(JSON.stringify(state.experiments[0].results[0]),retained);
  assert.throws(()=>recordExperimentResult(state,'experiment-1',observation),/EXPERIMENT_ASSET_LINK/);
  assert.deepEqual(parsePortfolio(exportPortfolio(state)),state);
  state=upsertOpportunity(state,{id:'successor',title:'A distinct successor',outcome:'Test a different useful workload.',parentIds:['capacity'],assetIds:['replay'],capabilities:['verification']});
  assert.equal(state.opportunities.at(-1).status,'explore');assert.equal(state.opportunities.at(-1).evidenceKind,'hypothesis');
  assert.equal(JSON.stringify(state.experiments[0].results[0]),retained);
});

test('experiment imports reject malformed charters, result bindings, unsafe evidence, fabricated authority fields and future revisions', () => {
  let state=createExperiment(createPortfolio({opportunities:[inference,engineering]}),'capacity',experimentCharter);
  state=upsertAsset(state,{id:'replay',title:'Replay',description:'A method.',reuseLimits:'Recheck scope.',opportunityIds:['capacity']});
  state=recordExperimentResult(state,'experiment-1',{outcome:'supported',observation:'Member-entered observation, not certification.',costNote:'Not measured.',retainedAssetId:'replay',reuseLimits:'Recheck current applicability.'});
  const changes=[
    v=>{v.experiments[0].acceptance='';},
    v=>{v.experiments[0].opportunitySnapshot.id='engineering';},
    v=>{v.experiments[0].opportunityRevision=99;v.experiments[0].opportunitySnapshot.revision=99;},
    v=>{v.experiments.push(structuredClone(v.experiments[0]));},
    v=>{v.experiments[0].sourceSnapshot[0].url='javascript:alert(1)';},
    v=>{v.experiments[0].sourceSnapshot[0].url='https://user:password@example.org/file';},
    v=>{v.experiments[0].sourceSnapshot[0].sha256='not a hash';},
    v=>{v.experiments[0].sourceSnapshot.push(structuredClone(v.experiments[0].sourceSnapshot[0]));},
    v=>{v.experiments[0].createdAt='2026-02-30T00:00:00Z';},
    v=>{v.experiments[0].results[0].experimentId='experiment-2';},
    v=>{v.experiments[0].results.push(structuredClone(v.experiments[0].results[0]));},
    v=>{v.experiments[0].results[0].outcome='proven';},
    v=>{v.experiments[0].results[0].observation='';},
    v=>{delete v.experiments[0].results[0].costNote;},
    v=>{v.experiments[0].results[0].evidenceUrls=['data:text/html,hello'];},
    v=>{v.experiments[0].results[0].retainedAssetSnapshot.id='missing';},
    v=>{v.experiments[0].results[0].retainedAssetSnapshot.revision=99;},
    v=>{v.experiments[0].results[0].verified=true;},
    v=>{v.experiments[0].results[0].revenue=1;},
    v=>{v.assets=[];v.opportunities[0].assetIds=[];},
  ];
  for(const change of changes){const invalid=structuredClone(state);change(invalid);assert.throws(()=>parsePortfolio(JSON.stringify(invalid)));}
  assert.deepEqual(validatePortfolio(state),state);
});

test('explicit experiment times preserve chronology numerically while undated records stay undated', () => {
  let state=createExperiment(createPortfolio({opportunities:[inference]}),'capacity',{...experimentCharter,createdAt:'2026-11-29T20:00:00Z'});
  const result={outcome:'inconclusive',observation:'An incomplete comparison.',costNote:'Unknown.'};
  assert.throws(()=>recordExperimentResult(state,'experiment-1',{...result,recordedAt:'2026-11-29T19:59:59Z'}),/CHRONOLOGY/);
  state=recordExperimentResult(state,'experiment-1',{...result,recordedAt:'2026-11-29T20:00:00.100Z'});
  state=recordExperimentResult(state,'experiment-1',result);
  assert.equal(state.experiments[0].results[1].recordedAt,null);
  assert.throws(()=>recordExperimentResult(state,'experiment-1',{...result,recordedAt:'2026-11-29T20:00:00Z'}),/CHRONOLOGY/);
  state=recordExperimentResult(state,'experiment-1',{...result,recordedAt:'2026-11-29T20:00:00.101Z'});
  assert.equal(state.experiments[0].results.length,3);
  assert.throws(()=>createExperiment(state,'missing',experimentCharter),/MISSING_REFERENCE/);
  assert.throws(()=>recordExperimentResult(state,'missing',result),/MISSING_REFERENCE/);
});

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

test('a near-limit Unicode portfolio exports and restores within the same UTF-8 byte bound', () => {
  const bytes = value => new TextEncoder().encode(value).length;
  const count = 200;
  const state = createPortfolio({focusOpportunityId:'boundary-0',opportunities:Array.from({length:count}, (_, index) => ({
    id:'boundary-'+index, title:'Retained opportunity '+index, outcome:'A useful accepted outcome.',
  }))});
  const repeats = Math.floor((MAX_BYTES - bytes(JSON.stringify(state)) - 128) / (count * bytes('界')));
  for (const item of state.opportunities) item.productiveMeans = '界'.repeat(repeats);
  state.opportunities.at(-1).productiveMeans += 'x'.repeat(MAX_BYTES - 1 - bytes(JSON.stringify(state)));
  assert.equal(bytes(JSON.stringify(state)), MAX_BYTES - 1);
  assert.ok(bytes(JSON.stringify(state, null, 2)) > MAX_BYTES, 'indentation alone exceeds the import bound');
  const original = structuredClone(state);
  const exported = exportPortfolio(state);
  assert.ok(bytes(exported) <= MAX_BYTES, 'the actual exported bytes must be restorable');
  assert.deepEqual(parsePortfolio(exported), original);
  assert.deepEqual(state, original, 'export does not shorten or change retained content');
  assert.throws(() => parsePortfolio('  ' + exported), /TOO_LARGE/, 'the original import guard still applies');
  const oversized = structuredClone(state);
  oversized.opportunities.at(-1).productiveMeans += '界';
  assert.throws(() => exportPortfolio(oversized), /TOO_LARGE/, 'multibyte content cannot exceed the normalized document bound');
});

test('a legacy v1 portfolio at the byte boundary keeps its complete content after focus normalization',()=>{
  const bytes=value=>new TextEncoder().encode(value).length,count=200;
  const legacy=createPortfolio({opportunities:Array.from({length:count},(_,index)=>({id:'legacy-'+index,title:'Retained '+index,outcome:'Useful accepted outcome.'}))});
  delete legacy.focusOpportunityId;
  const repeats=Math.floor((MAX_BYTES-bytes(JSON.stringify(legacy))-128)/(count*bytes('界')));
  for(const item of legacy.opportunities)item.productiveMeans='界'.repeat(repeats);
  legacy.opportunities.at(-1).productiveMeans+='x'.repeat(MAX_BYTES-1-bytes(JSON.stringify(legacy)));
  const raw=JSON.stringify(legacy);assert.equal(bytes(raw),MAX_BYTES-1);
  const restored=parsePortfolio(raw);assert.equal(restored.focusOpportunityId,null);
  for(const key of Object.keys(legacy))assert.deepEqual(restored[key],legacy[key]);
  assert.ok(bytes(JSON.stringify(restored))>MAX_BYTES,'only the normalized optional default crosses the old limit');
  const exported=exportPortfolio(restored);assert.equal(exported,raw,'the optional null can remain implicit without losing any record');
  assert.deepEqual(parsePortfolio(exported),restored);
  assert.throws(()=>setPortfolioFocus(restored,'legacy-0'),/TOO_LARGE/,'a real selection cannot be silently omitted to fit');
  assert.throws(()=>parsePortfolio(raw+'  '),/TOO_LARGE/,'the original raw input bound is unchanged');
  const oversized=structuredClone(restored);oversized.opportunities.at(-1).productiveMeans+='界';
  assert.throws(()=>exportPortfolio(oversized),/TOO_LARGE/,'content cannot exceed the portable bound');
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

test('a returned proposal freezes complete acceptance and current supplied source identities',async()=>{
  const acceptance='Reject a completion promise unless every allowed interruption preserves the accepted output and deadline. '.repeat(48);
  assert.ok(acceptance.length>4000&&acceptance.length<6000);
  const source={url:'https://example.org/operating-envelope/v2',title:'Declared operating envelope',version:'v2',sha256:'b'.repeat(64),publishedAt:'2026-11-24'};
  const candidate={title:'Conditional power to accepted work',outcome:'Deliver an accepted computation under a declared operating envelope.',productiveMeans:'A portable completion contract.',strongestAlternative:'The strongest direct scheduler under the same power and information.',decisiveExperiment:'Compare complete jobs with independent interruption cases.',acceptance,sources:[source]};
  const raw=JSON.stringify({opportunities:[candidate]});
  const origin=await createDiscoveryOrigin(raw,{candidateIndex:0});
  let state=upsertDiscoveryProposal(createPortfolio(),candidate,{origin});
  const opportunity=state.opportunities[0];
  assert.deepEqual(experimentSourcesForOpportunity(opportunity),[source]);
  state=createExperiment(state,opportunity.id,{question:opportunity.outcome,protocol:opportunity.decisiveExperiment,acceptance:opportunity.discovery.acceptance,strongestAlternative:opportunity.strongestAlternative,costScope:'Construction, recovery, execution, verification and unknown hardware costs.'});
  const frozen=state.experiments[0];
  assert.equal(frozen.acceptance,acceptance.trim());
  assert.deepEqual(frozen.sourceSnapshot,[source]);
  const edited=upsertOpportunity(state,{...opportunity,discovery:{...opportunity.discovery,acceptance:'A later proposal with different criteria.'}});
  assert.equal(edited.experiments[0].acceptance,acceptance.trim());
  assert.deepEqual(parsePortfolio(exportPortfolio(edited)).experiments[0].sourceSnapshot,[source]);
});

test('experiment source references follow edited source links and keep distinct supplied versions',()=>{
  let state=upsertDiscoveryProposal(createPortfolio(),{title:'Portable reconstruction',outcome:'Reconstruct an accepted result.',sources:[{url:'https://example.org/source',version:'v1',sha256:'a'.repeat(64)},{url:'https://example.org/source',version:'v2',sha256:'b'.repeat(64)},{url:'https://example.org/removed',version:'old'}]});
  const item=state.opportunities[0];
  state=upsertOpportunity(state,{...item,sources:['https://example.org/source','https://example.org/new']});
  const sources=experimentSourcesForOpportunity(state.opportunities[0]);
  assert.equal(sources.length,3);
  assert.deepEqual(sources.map(source=>[source.url,source.version]),[['https://example.org/source','v1'],['https://example.org/source','v2'],['https://example.org/new','']]);
  assert.equal(sources.some(source=>source.url.includes('removed')),false);
});
