import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, copyFile, writeFile, rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {createMission, addMissionArtifacts, beginMission, recordMission, exportMission} from '../docs/research/frontier-omega-alpha/frontier-mission.mjs';

// Exercise current modules against precisely the engine installed by the site
// builder, without generating files in the source tree or replacing the engine.
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const source = join(root, 'docs/research/frontier-omega-alpha');
const staged = await mkdtemp(join(tmpdir(), 'frontier-retained-test-'));
after(() => rm(staged, {recursive: true, force: true}));
for (const name of ['frontier-retained-instruments.mjs', 'frontier-artifact-exchange.mjs',
  'frontier-mission-instruments.mjs', 'foundry-core.mjs', 'outcome-receipt.mjs', 'opportunity-portfolio-core.mjs',
  'frontier-source-discovery.mjs', 'frontier-terminal-core.mjs']) {
  await copyFile(join(source, name), join(staged, name));
}
const memberBuilder = await readFile(join(root, 'scripts/frontier_member_value.py'), 'utf8');
const pin = memberBuilder.match(/^HARNESS_PIN = '([a-f0-9]{40})'$/m)?.[1];
assert.ok(pin, 'the test follows the actual site builder pin');
const engine = execFileSync('git', ['cat-file', 'blob', pin + ':products/alpha-genesis-harness/app/engine.js'], {cwd: root});
await writeFile(join(staged, 'harness-engine.js'), engine);
const retained = await import(pathToFileURL(join(staged, 'frontier-retained-instruments.mjs')));
const foundry = await import(pathToFileURL(join(staged, 'foundry-core.mjs')));
const artifacts = await import(pathToFileURL(join(staged, 'frontier-artifact-exchange.mjs')));
const portfolio = await import(pathToFileURL(join(staged, 'opportunity-portfolio-core.mjs')));
const {canonical, fingerprint} = await import(pathToFileURL(join(staged, 'outcome-receipt.mjs')));
const {normalizeRetainedInstrument, verifyRetainedInstrument, retainExecutedInstrument, runRetainedInstrument} = retained;
const clone = value => JSON.parse(JSON.stringify(value));
const sha = value => createHash('sha256').update(value).digest('hex');
const field = name => ({field: name});
const op = (name, ...args) => ({op: name, args});

// This is a finite declared qualification workload, not measured grid or
// hardware performance. The capable direct-arithmetic comparator has the same
// information and ties; no discovery-policy or commercial advantage is claimed.
const powerTask = {
  schema: 'frontier/foundry-mission-v1', language: 'en',
  objective: 'Check whether a declared workload fits an energy envelope while preserving reserve and restart allowance.',
  rule: 'Usable energy equals max(0, offered kW minus reserved kW) times available hours. Required energy includes work and restart. Admit exactly when required energy is no greater than usable energy.',
  inputs: {offeredKw: {min: 0, max: 100}, reservedKw: {min: 0, max: 100}, hours: {min: 0, max: 24},
    workKwh: {min: 0, max: 2400}, restartKwh: {min: 0, max: 100}},
  outputs: {usableKwh: 'integer', requiredKwh: 'integer', admit: 'boolean'},
  alternative: 'Direct arithmetic on the same supplied inputs, preserving the same reserve, restart allowance and deadline.',
  acceptance: 'Match all independent finite reference cases. These authored input profiles do not establish hardware energy, grid permission, demand, ownership or profit.',
};
function reference(input) {
  const usableKwh = Math.max(0, input.offeredKw - input.reservedKw) * input.hours;
  const requiredKwh = input.workKwh + input.restartKwh;
  return {usableKwh, requiredKwh, admit: requiredKwh <= usableKwh};
}
function draft(omitRestart = false) {
  const usable = op('mul', op('max', 0, op('sub', field('offeredKw'), field('reservedKw'))), field('hours'));
  const required = omitRestart ? field('workKwh') : op('add', field('workKwh'), field('restartKwh'));
  return {name: 'Work completion with preserved reserve', inputs: Object.keys(powerTask.inputs),
    outputs: {usableKwh: usable, requiredKwh: required, admit: op('lte', required, usable)}};
}
const originalInputs = [
  {offeredKw: 10, reservedKw: 2, hours: 2, workKwh: 15, restartKwh: 1},
  {offeredKw: 10, reservedKw: 2, hours: 2, workKwh: 16, restartKwh: 1},
  {offeredKw: 1, reservedKw: 3, hours: 1, workKwh: 1, restartKwh: 0},
  {offeredKw: 10, reservedKw: 2, hours: 0, workKwh: 1, restartKwh: 0},
];
async function suite(task, inputs = originalInputs, expected = reference) {
  return {schema: 'frontier/foundry-cases-v1', mission_sha256: await fingerprint(task),
    reference: 'Independent direct arithmetic on explicitly supplied finite cases; authored qualification data.',
    cases: inputs.map(input => ({input: clone(input), expected: expected(input)}))};
}
async function dataFile(name, value, revision = 1) {
  return artifacts.readMissionArtifact(new File([JSON.stringify(value, null, 2)], name), revision);
}
async function fixture({bad = false, experiment = null, claimSuccess = false} = {}) {
  const mission = createMission('Construct and test a power-to-work completion check.', {experiment});
  const confirmation = await suite(powerTask);
  const candidate = await dataFile('candidate.json', {schema: 'frontier/mission-instrument-candidate-v1', mission: powerTask, candidate: draft(bad)});
  const checks = await dataFile('confirmation.json', confirmation);
  const source = await dataFile('declared-workload.json', {input: originalInputs[0]});
  const batch = await dataFile('batch.json', {schema: 'frontier/mission-instrument-batch-v1',
    candidate_file_sha256: candidate.sha256, confirmation_file_sha256: checks.sha256,
    sources: [{name: source.name, sha256: source.sha256}], cases: [{id: 'declared-workload', source: source.name, path: ['input']}]});
  let supplied = addMissionArtifacts(mission, [candidate, checks, source, batch]);
  if (claimSuccess) {
    supplied = beginMission(supplied, {provider: 'assisted', route: 'invention'});
    supplied = recordMission(supplied, supplied.run.id, {route: 'invention', objective: supplied.ambition,
      nextAction: 'Retain the result.', work: 'The model claims all tests passed and the outcome is profitable.'});
  }
  const exported = await exportMission(supplied);
  return {mission: exported.mission, missionSha256: exported.sha256, batchSha256: batch.sha256, confirmation};
}
async function retainedFixture() {
  const input = await fixture();
  return {input, envelope: await retainExecutedInstrument(input)};
}
async function rehashEnvelope(value) {
  const {sha256: _prior, ...payload} = value;
  value.sha256 = await fingerprint(payload);
  return value;
}

test('the exact staged runtime rejects a wrong instrument despite its claimed successful report, then executes the correction', async () => {
  const wrong = await fixture({bad: true, claimSuccess: true});
  await assert.rejects(retainExecutedInstrument(wrong), /RETAINED_CHECKS/);
  const corrected = await fixture({claimSuccess: true});
  const before = JSON.stringify(corrected), envelope = await retainExecutedInstrument(corrected);
  assert.equal(envelope.runtime, foundry.runtime); assert.equal(envelope.qualification.asset.comparison.verdict, 'MATCHED');
  assert.equal(envelope.qualification.asset.comparison.total, originalInputs.length);
  assert.equal(envelope.origin.missionSha256, corrected.missionSha256);
  assert.equal(envelope.origin.runId, corrected.mission.reports[0].runId);
  assert.equal(envelope.origin.reportSha256, await fingerprint(corrected.mission.reports[0]));
  const replay = await verifyRetainedInstrument(envelope);
  assert.deepEqual(replay.receipt.results[0].output, reference(originalInputs[0]));
  assert.equal(JSON.stringify(corrected), before); assert.ok(Object.isFrozen(envelope.files[0]));
  assert.ok(engine.length > 0); assert.equal(sha(await readFile(join(staged, 'harness-engine.js'))), sha(engine));
});

test('retention keeps actual source dependencies and the original suite without retaining unrelated private content', async () => {
  const input = await fixture();
  const privateFile = await dataFile('private-unrelated.json', {privateNote: 'Do not retain this unrelated personal context.'});
  input.mission = addMissionArtifacts(input.mission, [privateFile]);
  const envelope = await retainExecutedInstrument(input);
  assert.deepEqual(new Set(envelope.files.map(file => file.name)), new Set(['candidate.json', 'confirmation.json', 'declared-workload.json', 'batch.json']));
  assert.ok(!JSON.stringify(envelope).includes('private-unrelated')); assert.ok(!JSON.stringify(envelope).includes('unrelated personal context'));
  assert.deepEqual(normalizeRetainedInstrument(JSON.parse(JSON.stringify(envelope))), envelope);
  assert.equal((await verifyRetainedInstrument(envelope)).receipt.comparison.total, originalInputs.length);
});

test('a new deadline contract gets fresh cases and actual inputs; direct arithmetic ties and the retained descendant replays', async () => {
  const {envelope} = await retainedFixture();
  const task = {...powerTask, objective: 'Apply the retained completion check to a second declared workload with a tighter deadline.'};
  const inputs = {offeredKw: 12, reservedKw: 2, hours: 1, workKwh: 8, restartKwh: 2};
  const freshCases = [inputs, {...inputs, workKwh: 9}, {...inputs, hours: 0}];
  const request = {mission: task, confirmation: await suite(task, freshCases), inputs};
  const result = await runRetainedInstrument(envelope, request);
  assert.equal(result.receipt.disposition, 'EXECUTED_QUALIFIED'); assert.equal(result.receipt.relation, 'new-contract-requalification');
  assert.equal(result.receipt.newCases, true); assert.equal(result.receipt.comparison.matched, 3);
  assert.deepEqual(result.receipt.output, reference(inputs)); assert.equal(result.receipt.output.admit, true);
  assert.equal(result.receipt.original.comparison.total, originalInputs.length);
  assert.equal(result.descendant.origin.parentSha256, envelope.sha256); assert.equal(result.descendant.origin.missionId, null);
  assert.equal(result.receipt.descendantSha256, result.descendant.sha256);
  const replay = await verifyRetainedInstrument(result.descendant);
  assert.deepEqual(replay.receipt.results[0].output, reference(inputs));
  assert.notEqual(result.descendant.qualification.asset.mission_sha256, envelope.qualification.asset.mission_sha256);
  assert.match(result.receipt.scope, /Reference truth.*economic advantage remain separate/);
});

test('a changed obligation can falsify reuse; actual unqualified output remains visible and no descendant is retained', async () => {
  const {envelope} = await retainedFixture();
  const task = {...powerTask, objective: 'Complete the new workload while also preserving a five kWh shutdown allowance.',
    rule: powerTask.rule + ' Also add five kWh of shutdown energy to the required total.'};
  const inputs = {offeredKw: 12, reservedKw: 2, hours: 1, workKwh: 8, restartKwh: 2};
  const strongerReference = value => { const actual = reference(value); return {...actual, requiredKwh: actual.requiredKwh + 5, admit: actual.requiredKwh + 5 <= actual.usableKwh}; };
  const result = await runRetainedInstrument(envelope, {mission: task, confirmation: await suite(task, [inputs], strongerReference), inputs});
  assert.equal(result.receipt.disposition, 'EXECUTED_UNQUALIFIED'); assert.equal(result.receipt.comparison.verdict, 'REJECTED');
  assert.deepEqual(result.receipt.checks[0].expected, strongerReference(inputs)); assert.deepEqual(result.receipt.checks[0].actual, reference(inputs));
  assert.deepEqual(result.receipt.output, reference(inputs)); assert.equal(result.receipt.execution.status, 'executed');
  assert.equal(result.descendant, null); assert.equal(result.receipt.descendantSha256, null);
  assert.equal((await verifyRetainedInstrument(envelope)).receipt.comparison.verdict, 'MATCHED', 'a failed successor does not rewrite original evidence');
});

test('same-contract reuse stays distinct from new scope, and a new contract cannot borrow the old suite binding', async () => {
  const {input, envelope} = await retainedFixture();
  const result = await runRetainedInstrument(envelope, {mission: powerTask, confirmation: input.confirmation, inputs: originalInputs[1]});
  assert.equal(result.receipt.relation, 'same-contract-reuse'); assert.equal(result.receipt.newCases, false);
  assert.deepEqual(result.receipt.output, reference(originalInputs[1]));
  await assert.rejects(runRetainedInstrument(envelope, {mission: {...powerTask, objective: 'A differently declared outcome.'},
    confirmation: input.confirmation, inputs: originalInputs[0]}), /SUITE/);
});

test('out-of-contract inputs are withheld even when the fresh cases match', async () => {
  const {input, envelope} = await retainedFixture();
  const result = await runRetainedInstrument(envelope, {mission: powerTask, confirmation: input.confirmation,
    inputs: {...originalInputs[0], offeredKw: -1}});
  assert.equal(result.receipt.comparison.verdict, 'MATCHED'); assert.equal(result.receipt.disposition, 'WITHHELD');
  assert.equal(result.receipt.execution.error, 'INPUT'); assert.equal(result.receipt.output, null); assert.equal(result.descendant, null);
});

test('actual raw bytes and original proof are checked even after an attacker recomputes the outer envelope digest', async () => {
  const {envelope} = await retainedFixture();
  const changed = clone(envelope), file = changed.files.find(file => file.name === 'declared-workload.json');
  file.content = file.content.replace('15', '16'); // Same byte count, deliberately stale file digest.
  await rehashEnvelope(changed);
  await assert.rejects(verifyRetainedInstrument(changed), /RETAINED_FILE_DIGEST/);
  const missing = clone(envelope); missing.files = missing.files.filter(file => file.name !== 'confirmation.json');
  await assert.rejects(verifyRetainedInstrument(await rehashEnvelope(missing)), /RETAINED_PROOF_FILES/);
  const falseSummary = clone(envelope);
  falseSummary.qualification.asset.comparison.total = falseSummary.qualification.asset.comparison.matched = 64;
  falseSummary.qualification.sha256 = await fingerprint(falseSummary.qualification.asset);
  await assert.rejects(verifyRetainedInstrument(await rehashEnvelope(falseSummary)), /RECHECK/);
  const oldRuntime = clone(envelope); oldRuntime.runtime = oldRuntime.qualification.asset.runtime = 'alpha-genesis-harness@999.0.0';
  oldRuntime.qualification.sha256 = await fingerprint(oldRuntime.qualification.asset);
  await assert.rejects(verifyRetainedInstrument(await rehashEnvelope(oldRuntime)), /RETAINED_RUNTIME/);
});

test('all async paths snapshot supplied mission, envelope, contract, cases and inputs before their first await', async () => {
  const fixtureInput = await fixture(), supplied = clone(fixtureInput);
  const pendingRetention = retainExecutedInstrument(supplied);
  supplied.mission.id = 'ffffffff-ffff-ffff-ffff-ffffffffffff'; supplied.mission.workFiles[0].content = '{}';
  const envelope = await pendingRetention;
  assert.equal(envelope.origin.missionId, fixtureInput.mission.id); assert.equal(envelope.origin.missionSha256, fixtureInput.missionSha256);
  const suppliedEnvelope = clone(envelope), pendingVerification = verifyRetainedInstrument(suppliedEnvelope);
  suppliedEnvelope.files[0].content = '{}'; suppliedEnvelope.qualification.asset.candidate.name = 'Changed after the call';
  assert.deepEqual((await pendingVerification).envelope, envelope);
  const request = {mission: clone(powerTask), confirmation: clone(fixtureInput.confirmation), inputs: clone(originalInputs[0])};
  const pendingRun = runRetainedInstrument(envelope, request);
  request.mission.objective = 'Changed after the call'; request.confirmation.cases[0].expected.admit = false; request.inputs.workKwh = 2400;
  const result = await pendingRun;
  assert.equal(result.receipt.mission.objective, powerTask.objective); assert.deepEqual(result.receipt.input, originalInputs[0]);
  assert.deepEqual(result.receipt.output, reference(originalInputs[0])); assert.equal(result.receipt.comparison.verdict, 'MATCHED');
});

test('experiment context remains a scoped reference and malformed bindings or oversized files fail visibly', async () => {
  const binding = {id: 'experiment-1', opportunityId: 'power-work', opportunityRevision: 1, charterSha256: 'a'.repeat(64)};
  const input = await fixture({experiment: binding});
  const envelope = await retainExecutedInstrument(input);
  assert.deepEqual(envelope.origin.experiment, binding); assert.equal(envelope.origin.runId, null); assert.equal(envelope.origin.requestId, null);
  const malformed = clone(input); malformed.mission.revisions[0].experiment.charterSha256 = 'unbound';
  await assert.rejects(retainExecutedInstrument(malformed), /RETAINED_EXPERIMENT/);
  const tooMany = clone(envelope); tooMany.files = [...tooMany.files, ...tooMany.files, ...tooMany.files];
  assert.throws(() => normalizeRetainedInstrument(tooMany), /RETAINED_FILES/);
  const oversized = clone(envelope); oversized.files[0].content = 'x'.repeat(retained.MAX_RETAINED_BYTES);
  assert.throws(() => normalizeRetainedInstrument(oversized), /RETAINED_BYTES/);
  const nonExecutable = clone(envelope); nonExecutable.qualification.asset.candidate.outputs.admit = {op: 'eval', args: ['fetch("https://example.com")']};
  nonExecutable.qualification.asset.candidate_sha256 = await fingerprint(nonExecutable.qualification.asset.candidate);
  nonExecutable.qualification.sha256 = await fingerprint(nonExecutable.qualification.asset);
  await assert.rejects(verifyRetainedInstrument(await rehashEnvelope(nonExecutable)), /CANDIDATE/);
});

test('canonical portfolio round trips and rechecks current and historical instruments without upgrading claims or sharing their contents', async () => {
  const {envelope} = await retainedFixture();
  let state = portfolio.createPortfolio({opportunities:[{
    id:'power-work', title:'A declared power-to-work possibility', outcome:'Check the supplied workload against its declared energy envelope.',
    capabilities:['verification'],
  }], focusOpportunityId:'power-work'});
  state = portfolio.upsertAsset(state, {
    id:'completion-check', title:'Retained completion check', kind:'method',
    description:'A bounded expression with its original reference cases and source bytes.',
    reuseLimits:'Recheck the original bytes and compare against fresh acceptance before reuse.',
    opportunityIds:['power-work'], instrument:envelope,
  });
  assert.equal(state.assets[0].maturity, 'proposed'); assert.equal(state.assets[0].access, 'proposed');
  assert.equal(state.opportunities[0].status, 'explore'); assert.equal(state.opportunities[0].evidenceKind, 'hypothesis');
  state = portfolio.createExperiment(state, 'power-work', {
    question:'Does this finite completion check preserve the declared obligations?',
    protocol:'Compare the supplied expression against independently calculated expectations and retain all failures.',
    acceptance:'Every supplied case must match exactly; real energy and commercial value remain unmeasured.',
    strongestAlternative:'Direct arithmetic on the same inputs and obligations.',
    costScope:'Only the local typed interpreter was used; no model or real equipment was run.',
  });
  state = portfolio.recordExperimentResult(state, 'experiment-1', {
    outcome:'inconclusive', observation:'Finite checks matched; practical transfer and economic value are unknown.',
    costNote:'Local comparison only.', retainedAssetId:'completion-check', reuseLimits:'Fresh acceptance is required for another task.',
  });
  const restored = portfolio.parsePortfolio(portfolio.exportPortfolio(state));
  assert.deepEqual(restored.assets[0].instrument, envelope);
  assert.deepEqual(restored.experiments[0].results[0].retainedAssetSnapshot.instrument, envelope);
  assert.deepEqual(await portfolio.verifyExperimentReceiptBindings(restored), restored);

  for (const location of ['current', 'historical']) {
    const changed = clone(restored);
    const instrument = location === 'current' ? changed.assets[0].instrument
      : changed.experiments[0].results[0].retainedAssetSnapshot.instrument;
    instrument.files.find(file => file.name === 'declared-workload.json').content =
      instrument.files.find(file => file.name === 'declared-workload.json').content.replace('15', '16');
    await rehashEnvelope(instrument);
    // A structurally valid, freshly outer-hashed envelope still has to replay
    // the original file bytes, including a snapshot no longer used as current.
    const parsed = portfolio.parsePortfolio(portfolio.exportPortfolio(changed));
    await assert.rejects(portfolio.verifyExperimentReceiptBindings(parsed), /RETAINED_FILE_DIGEST/);
  }
  const mutable = clone(restored), pending = portfolio.verifyExperimentReceiptBindings(mutable);
  mutable.assets[0].instrument.files[0].content = '{}';
  mutable.experiments[0].results[0].retainedAssetSnapshot.instrument.files[0].content = '{}';
  assert.deepEqual(await pending, restored, 'the async import accepts the exact snapshot it checked');

  for (const prompt of [portfolio.buildInvestigationPrompt(restored, 'power-work'), portfolio.buildDiscoveryPrompt(restored)]) {
    assert.ok(new TextEncoder().encode(prompt).length <= portfolio.MAX_PROMPT_BYTES);
    const data = JSON.parse(prompt.slice(prompt.indexOf('\n\n{') + 2));
    const descriptor = data.retainedMeans[0].instrument;
    assert.equal(descriptor.sha256, envelope.sha256);
    assert.equal(descriptor.candidateSha256, envelope.qualification.asset.candidate_sha256);
    assert.deepEqual(descriptor.comparison, envelope.qualification.asset.comparison);
    assert.deepEqual(descriptor.mission, powerTask); assert.equal(descriptor.fileContentsShared, false);
    assert.ok(descriptor.files.every(file => !Object.hasOwn(file, 'content')));
    assert.ok(!Object.hasOwn(descriptor, 'candidate'));
    const encoded = JSON.stringify(data);
    for (const file of envelope.files) assert.ok(!encoded.includes(JSON.stringify(file.content)), 'actual file contents stay out of the handoff');
    assert.ok(!encoded.includes('"op":"mul"'), 'declarative expression code stays out of the handoff');
  }
});
