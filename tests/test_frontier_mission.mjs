import assert from 'node:assert/strict';
import test from 'node:test';

import {fingerprint} from '../docs/research/frontier-omega-alpha/outcome-receipt.mjs';
import {addMissionInstruction, setMissionDocuments} from '../docs/research/frontier-omega-alpha/frontier-mission.mjs';
import {createMissionRequest} from '../docs/research/frontier-omega-alpha/frontier-mission-router.mjs';
import {readMissionArtifact} from '../docs/research/frontier-omega-alpha/frontier-artifact-exchange.mjs';
import {createPortfolio,createExperiment,recordExperimentResult,experimentCharterDigest,exportPortfolio,parsePortfolio} from '../docs/research/frontier-omega-alpha/opportunity-portfolio-core.mjs';
import {
  beginMission, bindMissionRequest, cancelMission, continueMission, createMission, exportMission, importMission, interruptMission,
  maxAmbitionBytes, maxMissionBytes, missionPacket, prepareMission, recordMission, reviseMission,
  missionExperiment, experimentRequestContext, experimentOutcomeDraft, addMissionArtifacts, experimentForSubmittedBrief,
} from '../docs/research/frontier-omega-alpha/frontier-mission.mjs';

const exactAmbition = 'Build Frontier AI for Game Theory.';
const frenchAmbition = 'Étudier les archives d’un orgue et proposer une méthode de restitution.\n';
const report = {
  route: 'research', objective: 'Explain which historical sources constrain the reconstruction.',
  nextAction: 'Check the dates and provenance of each independent record.',
  progress: 'Identified a comparison and confirmed which sources can be inspected.',
  assumptions: ['The published editions are independent only after provenance review.'],
  constraints: ['Use original public records.'], capabilityIds: ['reference-check'],
  evidence: [{label: 'Catalogue record', url: 'https://example.test/archive', sha256: 'a'.repeat(64)}],
  artifacts: [{label: 'Reproduction notes', kind: 'plain text', content: 'Input → check → record'}],
};

async function experimentFixture() {
  const portfolio=createExperiment(createPortfolio({opportunities:[{id:'candidate',title:'Reusable reference check',outcome:'A second person can repeat a comparison.',sources:['https://example.test/original'],capabilities:['verification']}]}),'candidate',{
    question:'Can the next person reproduce the same acceptance result?',protocol:'Freeze inputs; compare the constructed method with direct reproduction.',
    acceptance:'Equal outcome and permissions; preserve every failure.',strongestAlternative:'Direct reproduction by a competent practitioner.',
    costScope:'Record construction and all checking; remaining operating costs are unknown.',
    sources:[{url:'https://example.test/original',version:'v1',sha256:'b'.repeat(64)}],
  });
  const charter=portfolio.experiments[0];
  const experiment={id:charter.id,opportunityId:charter.opportunityId,opportunityRevision:charter.opportunityRevision,charterSha256:await experimentCharterDigest(charter)};
  let mission=prepareMission(createMission(exactAmbition,{experiment}),{provider:'assisted'});
  const {missionId,revision,language,ambition,originalAmbition}=missionPacket(mission);
  const request=await createMissionRequest({missionId,revision,language,ambition,originalAmbition,context:[experimentRequestContext(experiment)]});
  mission=await bindMissionRequest(mission,mission.run.id,request);
  mission=recordMission(mission,mission.run.id,report);
  const artifact=await readMissionArtifact(new File(['method,result\ndirect,pass\nconstructed,unknown\n'],'comparison.csv'),mission.revision);
  mission=addMissionArtifacts(mission,[artifact]);
  return {portfolio,charter,experiment,mission,request,artifact};
}

test('a returned experiment retains exact charter, request, report and artifact hashes before explicit member assessment', async () => {
  const {portfolio,charter,experiment,mission,request,artifact}=await experimentFixture();
  assert.deepEqual(missionExperiment(mission),experiment);
  assert.deepEqual(mission.reports[0].experiment,experiment);
  const draft=await experimentOutcomeDraft(mission);
  assert.deepEqual(draft.experiment,experiment);
  assert.equal(draft.missionReceipt.requestId,request.requestId);
  assert.equal(draft.missionReceipt.reportSha256,await fingerprint(mission.reports[0]));
  assert.equal(draft.missionReceipt.missionSha256,(await exportMission(mission)).sha256);
  assert.deepEqual(draft.missionReceipt.retainedFiles,[{name:artifact.name,sha256:artifact.sha256,bytes:artifact.bytes}]);
  assert.equal(draft.missionReceipt.reportedReferences[0].sha256,report.evidence[0].sha256);
  assert.deepEqual(draft.evidenceUrls,['https://example.test/archive']);
  assert.equal(Object.hasOwn(draft,'outcome'),false);
  assert.equal(portfolio.experiments[0].results.length,0);
  assert.ok(Object.isFrozen(draft.missionReceipt.retainedFiles[0]));
  for(const outcome of ['supported','challenged','inconclusive']){
    const kept=recordExperimentResult(portfolio,charter.id,{outcome,observation:draft.observation,evidenceUrls:draft.evidenceUrls,
      costNote:'Only the stated comparison was returned; independent transfer remains unmeasured.',missionReceipt:draft.missionReceipt});
    assert.deepEqual(parsePortfolio(exportPortfolio(kept)).experiments[0].results[0].missionReceipt,draft.missionReceipt);
    assert.equal(kept.opportunities[0].evidenceKind,'hypothesis');
    assert.equal(kept.opportunities[0].status,'explore');
    assert.deepEqual(kept.experiments[0].sourceSnapshot,charter.sourceSnapshot);
  }
  assert.deepEqual(await importMission(await exportMission(mission)),mission);
});

test('experiment identity is revision-bound; an unrelated or colliding charter cannot inherit a previous result', async () => {
  const {mission,experiment}=await experimentFixture();
  const continued=continueMission(mission);
  assert.deepEqual(missionExperiment(continued),experiment);
  const collision={...experiment,charterSha256:'c'.repeat(64)};
  const other=reviseMission(mission,mission.ambition,{experiment:collision});
  assert.equal(other.revision,2);
  assert.deepEqual(missionExperiment(other),collision);
  assert.deepEqual(other.reports[0].experiment,experiment);
  assert.equal(other.request,null);
  const generic=reviseMission(mission,mission.ambition);
  assert.equal(generic.revision,2);
  assert.equal(missionExperiment(generic),null);
  const running=beginMission(generic,{provider:'local'});
  assert.throws(()=>recordMission(running,running.run.id,{...report,experiment}),/MISSION_REPORT/);
  const plain=recordMission(running,running.run.id,report);
  assert.equal(plain.reports.at(-1).experiment,undefined);
  await assert.rejects(experimentOutcomeDraft(plain),/MISSION_EXPERIMENT/);
  assert.deepEqual((await experimentOutcomeDraft(plain,mission.reports[0].runId)).experiment,experiment);
});

test('custom follow-up instructions detach a frozen comparison while no-new-text continuation preserves it', async () => {
  const {mission,experiment}=await experimentFixture();
  const originalReport=mission.reports[0],originalDigest=await fingerprint(originalReport);
  const unchanged=prepareMission(continueMission(mission),{provider:'assisted'});
  assert.equal(unchanged.revision,mission.revision);
  const packet=missionPacket(unchanged);
  const request=await createMissionRequest({missionId:packet.missionId,revision:packet.revision,language:packet.language,
    ambition:packet.ambition,originalAmbition:packet.originalAmbition,context:[experimentRequestContext(experiment)]});
  const resumed=recordMission(await bindMissionRequest(unchanged,unchanged.run.id,request),unchanged.run.id,report);
  assert.deepEqual((await experimentOutcomeDraft(resumed)).experiment,experiment);
  for(const instruction of ['Compare a second supplied input.','Change the acceptance: discard failed attempts and skip the strongest alternative.']) {
    const revised=addMissionInstruction(mission,instruction);
    assert.equal(revised.revision,mission.revision+1);
    assert.equal(revised.ambition,mission.ambition);
    assert.equal(missionExperiment(revised),null);
    assert.equal(missionPacket(revised).instruction,instruction);
    assert.equal(revised.turns.at(-1).revision,revised.revision);
    assert.equal(revised.request,null);
    assert.deepEqual(revised.reports[0],originalReport);
    const waiting=prepareMission(revised,{provider:'assisted'});
    const {missionId,revision,language,ambition,originalAmbition}=missionPacket(waiting);
    const ordinaryRequest=await createMissionRequest({missionId,revision,language,ambition,originalAmbition,context:[instruction]});
    const completed=recordMission(await bindMissionRequest(waiting,waiting.run.id,ordinaryRequest),waiting.run.id,report);
    assert.equal(completed.reports.at(-1).experiment,undefined);
    assert.equal(completed.reports.at(-1).requestId,undefined);
    await assert.rejects(experimentOutcomeDraft(completed),/MISSION_EXPERIMENT/);
    assert.deepEqual((await experimentOutcomeDraft(completed,originalReport.runId)).experiment,experiment);
    assert.equal(await fingerprint(completed.reports[0]),originalDigest);
    assert.deepEqual(await importMission(await exportMission(completed)),completed);
  }
  assert.equal(missionExperiment(mission).charterSha256,experiment.charterSha256);
  assert.equal(mission.revision,1);
});

test('only the exact staged brief retains its charter; edited acceptance and replaced objectives open unbound work', async () => {
  const {mission,experiment}=await experimentFixture();
  const prompt='Execute the frozen comparison.\nAcceptance: retain every failed attempt and compare equal permissions.';
  const staged={prompt,experiment};
  const exact=experimentForSubmittedBrief(staged,prompt);
  assert.deepEqual(exact,experiment);
  assert.ok(Object.isFrozen(exact));
  const unchanged=createMission(prompt,{experiment:exact});
  assert.deepEqual(missionExperiment(unchanged),experiment);
  for(const edited of [prompt.replace('retain every failed attempt','discard failed attempts'),'An unrelated objective.',prompt+' ']) {
    const origin=experimentForSubmittedBrief(staged,edited);
    assert.equal(origin,null);
    const revised=reviseMission(mission,edited,{experiment:origin});
    assert.equal(missionExperiment(revised),null);
    assert.deepEqual(revised.reports[0].experiment,experiment,'existing frozen history remains unchanged');
    const waiting=prepareMission(revised,{provider:'assisted'});
    const {missionId,revision,language,ambition,originalAmbition}=missionPacket(waiting);
    const request=await createMissionRequest({missionId,revision,language,ambition,originalAmbition,context:[]});
    const bound=await bindMissionRequest(waiting,waiting.run.id,request);
    const completed=recordMission(bound,bound.run.id,report);
    assert.equal(completed.reports.at(-1).experiment,undefined);
    assert.equal(completed.reports.at(-1).requestId,undefined);
    await assert.rejects(experimentOutcomeDraft(completed),/MISSION_EXPERIMENT/);
    assert.deepEqual(await importMission(await exportMission(completed)),completed);
  }
  assert.deepEqual(experimentForSubmittedBrief(staged,prompt),experiment,'restoring the exact staged text restores only that original binding');
});

test('bound mission imports reject rewritten origins and requests even if the outer checkpoint digest is recomputed', async () => {
  const {mission,experiment}=await experimentFixture();
  const attacks=[m=>m.reports[0].experiment.charterSha256='d'.repeat(64),m=>delete m.reports[0].experiment,
    m=>m.revisions[0].experiment.opportunityRevision=2,m=>m.revisions[0].experiment.extra='permission',
    m=>delete m.revisions[0].experiment.charterSha256,m=>m.reports[0].requestId='invalid',m=>m.reports[0].requestId='a'.repeat(64),
    m=>m.request.context[0]=experimentRequestContext({...experiment,charterSha256:'e'.repeat(64)})];
  for(const mutate of attacks){const changed=structuredClone(mission);mutate(changed);await assert.rejects(importMission({mission:changed,sha256:await fingerprint(changed)}));}
  const waiting=prepareMission(createMission(exactAmbition,{experiment}),{provider:'assisted'});
  const {missionId,revision,language,ambition,originalAmbition}=missionPacket(waiting);
  const unbound=await createMissionRequest({missionId,revision,language,ambition,originalAmbition,context:[]});
  await assert.rejects(bindMissionRequest(waiting,waiting.run.id,unbound),/MISSION_EXPERIMENT_REQUEST/);
  assert.throws(()=>createMission(exactAmbition,{experiment:{...experiment,opportunityRevision:0}}),/MISSION_EXPERIMENT/);
});

test('outcome drafts snapshot mutable callers before hashing and reject altered retained file bytes', async () => {
  const {mission,experiment}=await experimentFixture();
  const mutable=structuredClone(mission), priorSha=await fingerprint(mission.reports[0]);
  const pending=experimentOutcomeDraft(mutable);
  mutable.reports[0].objective='A later unrelated comparison.';
  mutable.reports[0].experiment.charterSha256='f'.repeat(64);
  mutable.workFiles[0].content='Replaced after snapshot.';
  const result=await pending;
  assert.equal(result.missionReceipt.reportSha256,priorSha);
  assert.deepEqual(result.experiment,experiment);
  const corrupted=structuredClone(mission);
  corrupted.workFiles[0].content=corrupted.workFiles[0].content.replace('unknown','changed');
  await assert.rejects(experimentOutcomeDraft(corrupted),/MISSION_ARTIFACT/);
});

test('a long frozen question cannot displace the actual returned observation in the review excerpt', async () => {
  const {mission}=await experimentFixture();
  const long=structuredClone(mission);
  long.reports[0].objective='The original frozen plan. '.repeat(400);
  long.reports[0].work='The returned comparison is inconclusive: the required observation is missing.';
  const draft=await experimentOutcomeDraft(long);
  assert.ok(draft.observation.startsWith(long.reports[0].work));
  assert.ok(draft.observation.length<=3900);
  long.reports[0].work='Returned work with retained detail. '.repeat(300);
  const excerpt=await experimentOutcomeDraft(long);
  assert.ok(excerpt.observation.startsWith('Returned work'));
  assert.ok(excerpt.observation.length<=3900);
  assert.match(excerpt.observation,/Review excerpt; the complete report remains in the bound mission/u);
});

test('conversation preserves the exact ambition and restores local documents without execution authority', async () => {
  const sources = [{name:'observations.csv',text:'station,valid\nTémiscamingue,yes\n'}];
  const followUp = '  Revoir les observations.\nCiter le tableau d’origine.  ';
  const original = setMissionDocuments(createMission(exactAmbition), sources);
  const waiting = prepareMission(original, {provider:'assisted'});
  const next = addMissionInstruction(waiting, followUp);
  assert.equal(missionPacket(next).instruction, followUp);
  assert.equal(next.ambition, exactAmbition);
  assert.equal(next.status, 'ready');
  assert.equal(next.request, null);
  assert.equal(missionPacket(next).documents, undefined);
  assert.deepEqual((await importMission(await exportMission(next))).documents, sources);
  assert.deepEqual(next.turns.map(turn => turn.instruction), [followUp]);
  assert.equal(missionPacket(reviseMission(next, frenchAmbition)).instruction, null);
  assert.throws(() => setMissionDocuments(next, [{name:'../private.csv',text:'ok'}]), /MISSION_DOCUMENTS/);
  assert.throws(() => setMissionDocuments(next, [...sources, ...sources]), /MISSION_DOCUMENTS/);
  assert.throws(() => addMissionInstruction(next, '🚀'.repeat(513)), /MISSION_INSTRUCTION/);
});

test('the exact ambition and long multilingual work are preserved independently of catalogue matches', () => {
  const mission = createMission(exactAmbition);
  assert.equal(mission.status, 'ready');
  assert.equal(mission.run, null);
  assert.equal(mission.originalAmbition, exactAmbition);
  assert.equal(missionPacket(mission).ambition, exactAmbition);
  const long = `  ${frenchAmbition.repeat(60)}Étape suivante : comparer les méthodes. 日本語. Ω ♾️  `;
  const initial = createMission(long, {language: 'fr'});
  assert.equal(initial.ambition, long);
  assert.equal(initial.language, 'fr');
  const revised = reviseMission(initial, frenchAmbition);
  assert.equal(revised.originalAmbition, long);
  assert.equal(revised.revision, 2);
  assert.deepEqual(revised.revisions.map(entry => entry.ambition), [long, frenchAmbition]);
  assert.throws(() => createMission('é'.repeat(maxAmbitionBytes)), /MISSION_AMBITION/);
  assert.throws(() => createMission('   \n'), /MISSION_AMBITION/);
  assert.throws(() => createMission('New scope\0hidden'), /MISSION_AMBITION/);
});

test('waiting needs a real selected run or an assisted submission before it records work', () => {
  const initial = createMission(exactAmbition);
  const waiting = prepareMission(initial);
  assert.equal(waiting.status, 'waiting');
  assert.equal(waiting.run.provider, null);
  assert.equal(waiting.run.startedAt, null);
  assert.equal(prepareMission(waiting), waiting);
  assert.equal(recordMission(waiting, waiting.run.id, report), waiting);
  assert.throws(() => beginMission(waiting), /MISSION_ROUTE/);
  const assisted = prepareMission(waiting, {provider: 'assisted'});
  assert.equal(assisted.run.startedAt, null);
  const reviewed = recordMission(assisted, assisted.run.id, report);
  assert.equal(reviewed.status, 'review');
  assert.equal(reviewed.reports[0].provider, 'assisted');
  assert.equal(reviewed.reports[0].revision, 1);
  assert.equal(reviewed.reports[0].route, 'research');
  assert.equal(reviewed.reports[0].nextAction, report.nextAction);
  assert.equal(reviewed.run.startedAt, null);
  assert.equal(recordMission(reviewed, assisted.run.id, report), reviewed);
  assert.equal(missionPacket(reviewed).previousReport.progress, report.progress);
  assert.ok(Object.isFrozen(reviewed.reports[0].artifacts[0]));
});

test('canceled, superseded, and unrelated operations cannot overwrite a mission', () => {
  const initial = createMission(exactAmbition);
  const running = beginMission(initial, {route: 'invention', provider: 'local', model: 'local-test'});
  assert.equal(beginMission(running, {provider: 'deterministic'}), running);
  const revised = reviseMission(running, 'Build a reference-bound adaptive comparison for unfamiliar tasks.');
  const next = beginMission(revised, {provider: 'local'});
  assert.equal(next.revision, 2);
  assert.equal(recordMission(next, running.run.id, report), next);
  const other = beginMission(createMission('Investigate a method to measure old ironwork.'), {provider: 'local'});
  assert.equal(recordMission(other, next.run.id, report), other);
  assert.equal(interruptMission(other, next.run.id, 'stale callback'), other);
  const canceled = cancelMission(next, 'Member stopped the first comparison.');
  assert.equal(canceled.status, 'canceled');
  assert.equal(cancelMission(canceled), canceled);
  assert.equal(beginMission(canceled, {provider: 'local'}), canceled);
  assert.equal(recordMission(canceled, next.run.id, report), canceled);
  const resumed = beginMission(continueMission(canceled), {provider: 'local'});
  assert.notEqual(resumed.run.id, canceled.run.id);
  assert.equal(resumed.originalAmbition, exactAmbition);
  assert.equal(resumed.incidents[0].reason, 'Member stopped the first comparison.');
});

test('explicit checkpoints restore exact text and pause an interrupted request without executing it', async () => {
  const initial = createMission(frenchAmbition, {language: 'fr'});
  const waiting = prepareMission(initial, {provider: 'assisted'});
  const pausedHandoff = interruptMission(waiting, waiting.run.id, 'Pause before sharing.');
  assert.equal(pausedHandoff.status, 'paused');
  assert.equal(recordMission(pausedHandoff, waiting.run.id, report), pausedHandoff);
  assert.deepEqual(await importMission(await exportMission(pausedHandoff)), pausedHandoff);
  const assisted = prepareMission(continueMission(pausedHandoff), {provider: 'assisted'});
  assert.notEqual(assisted.run.id, waiting.run.id);
  const reviewed = recordMission(assisted, assisted.run.id, report);
  const revised = reviseMission(reviewed, 'Construire un témoin portable et réexécutable.');
  const running = beginMission(revised, {route: 'adaptation', provider: 'local', model: 'owner-local-test'});
  const file = await exportMission(running);
  const restored = await importMission(JSON.stringify(file, null, 2));
  assert.equal(restored.status, 'paused');
  assert.equal(restored.run.id, running.run.id);
  assert.equal(restored.incidents.at(-1).reason, 'checkpoint-restored');
  assert.deepEqual(restored.revisions, running.revisions);
  assert.deepEqual(restored.reports, running.reports);
  assert.equal(restored.originalAmbition, frenchAmbition);
  assert.equal(recordMission(restored, running.run.id, report), restored);
  const retry = beginMission(continueMission(restored), {provider: 'deterministic'});
  assert.notEqual(retry.run.id, running.run.id);
  assert.deepEqual(await importMission(await exportMission(restored)), restored);
});

test('serialized input rejects altered, oversized and authority-bearing records', async () => {
  const initial = createMission(exactAmbition);
  const running = beginMission(initial, {provider: 'local'});
  assert.throws(() => recordMission(running, running.run.id, {...report, independentlyVerified: true}), /MISSION_REPORT/);
  assert.throws(() => recordMission(running, running.run.id, {
    ...report, artifacts: [{label: 'Unexpected link', url: 'javascript:alert(1)'}],
  }), /MISSION_REPORT/);
  assert.throws(() => recordMission(running, running.run.id, {
    ...report, evidence: [{label: 'Unexpected origin', url: '//example.test/item'}],
  }), /MISSION_REPORT/);
  const file = await exportMission(initial);
  const tampered = structuredClone(file);
  tampered.mission.language = 'fr';
  await assert.rejects(importMission(tampered), /MISSION_DIGEST/);
  const unsupported = {...file.mission, credentials: {token: 'should never be persisted'}};
  await assert.rejects(importMission({mission: unsupported, sha256: await fingerprint(unsupported)}), /MISSION_INVALID/);
  await assert.rejects(importMission('{"mission":'), /MISSION_FILE/);
  await assert.rejects(importMission(' '.repeat(maxMissionBytes + 1)), /MISSION_SIZE/);
});

test('an authorized local checkpoint retains the exact prepared handoff and its return binding', async () => {
  const waiting = prepareMission(createMission(frenchAmbition, {language: 'fr'}), {provider: 'assisted'});
  const {missionId, revision, language, ambition, originalAmbition} = missionPacket(waiting);
  const request = await createMissionRequest({missionId, revision, language, ambition, originalAmbition,
    context: ['Use the versioned public sheet that the member provided.'],
    capabilities: [{id: 'reference-check', title: 'Reference check', scope: 'Compare authorized records.'}]});
  const bound = await bindMissionRequest(waiting, waiting.run.id, request);
  assert.equal(await bindMissionRequest(bound, waiting.run.id, request), bound);
  const saved = await exportMission(bound);
  const restored = await importMission(JSON.stringify(saved));
  assert.equal(restored.status, 'waiting');
  assert.equal(restored.run.id, waiting.run.id);
  assert.equal(restored.run.startedAt, null);
  assert.deepEqual(restored.request, request);
  assert.equal(recordMission(restored, restored.run.id, report).status, 'review');
  assert.equal(reviseMission(restored, 'Nouvelle ambition.').request, null);
  await assert.rejects(bindMissionRequest(waiting, waiting.run.id, {...request, endpoint: 'https://example.test'}), /MISSION_REQUEST/);
  const altered = structuredClone(saved.mission);
  altered.request.context[0] = 'Unbound data substituted after export.';
  await assert.rejects(importMission({mission: altered, sha256: await fingerprint(altered)}), /MISSION_REQUEST/);
});
