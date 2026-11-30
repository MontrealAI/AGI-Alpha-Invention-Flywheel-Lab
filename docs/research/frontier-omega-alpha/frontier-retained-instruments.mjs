/* SPDX-License-Identifier: Apache-2.0 */
/**
 * Portable, executable retained means. The existing Foundry is the only
 * interpreter and checker. Stored receipts never substitute for an actual
 * replay, and case agreement establishes neither external truth nor ownership.
 * Mission IDs describe the supplying workspace, not the artifact's authorship.
 */
import {isMissionArtifact, verifyMissionArtifact, maximumArtifacts, maximumArtifactBytes} from './frontier-artifact-exchange.mjs';
import {canonical, fingerprint} from './outcome-receipt.mjs';

export const RETAINED_INSTRUMENT_SCHEMA = 'frontier/retained-instrument-v1';
export const RETAINED_RECEIPT_SCHEMA = 'frontier/retained-instrument-receipt-v1';
// Existing 256 KiB of source files, with room for their JSON representation and
// the retained contract. The canonical portfolio's own byte guard also applies.
export const MAX_RETAINED_BYTES = maximumArtifactBytes * 4;
const MAX_MISSION_BYTES = 2 * 1024 * 1024;
const instrumentCandidate = 'frontier/mission-instrument-candidate-v1';
const instrumentBatch = 'frontier/mission-instrument-batch-v1';
const kinds = {asset: 'frontier/foundry-asset-v1', confirmation: 'frontier/foundry-cases-v1'};
const runtimeName = /^alpha-genesis-harness@\d+\.\d+\.\d+$/u;
const hash = /^[a-f0-9]{64}$/u;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/u;
const id = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/u;
const encoder = new TextEncoder();
const scope = 'Executed by the bounded local interpreter and compared with supplied cases. Reference truth, real-world acceptance, rights and economic advantage remain separate.';
const need = (condition, code = 'FORMAT') => { if (!condition) throw Error('RETAINED_' + code); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const exact = (value, keys) => object(value) && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const positive = value => Number.isSafeInteger(value) && value > 0;
const nullableHash = value => value === null || typeof value === 'string' && hash.test(value);
function immutable(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) immutable(child);
    Object.freeze(value);
  }
  return value;
}
function snapshot(value, limit = MAX_RETAINED_BYTES) {
  let raw;
  try { raw = JSON.stringify(value); } catch { need(false, 'SERIALIZABLE'); }
  need(typeof raw === 'string' && encoder.encode(raw).length <= limit, 'BYTES');
  return JSON.parse(raw);
}
function experiment(value) {
  return value === null || exact(value, ['id', 'opportunityId', 'opportunityRevision', 'charterSha256'])
    && id.test(value.id) && id.test(value.opportunityId) && positive(value.opportunityRevision) && hash.test(value.charterSha256);
}
function origin(value, revision) {
  need(exact(value, ['missionId', 'missionRevision', 'missionSha256', 'runId', 'requestId', 'reportSha256', 'experiment', 'parentSha256']), 'ORIGIN');
  need(nullableHash(value.missionSha256) && nullableHash(value.requestId) && nullableHash(value.reportSha256)
    && nullableHash(value.parentSha256) && experiment(value.experiment), 'ORIGIN');
  if (value.parentSha256 !== null) {
    need(['missionId', 'missionRevision', 'missionSha256', 'runId', 'requestId', 'reportSha256', 'experiment']
      .every(key => value[key] === null), 'ORIGIN');
  } else {
    need(typeof value.missionId === 'string' && uuid.test(value.missionId)
      && value.missionRevision === revision && hash.test(value.missionSha256), 'ORIGIN');
    if (value.runId !== null) {
      const prefix = value.missionId + ':';
      need(typeof value.runId === 'string' && value.runId.startsWith(prefix)
        && /^[1-9]\d*$/.test(value.runId.slice(prefix.length)) && hash.test(value.reportSha256), 'ORIGIN');
    } else need(value.requestId === null && value.reportSha256 === null, 'ORIGIN');
    need(value.requestId === null || value.experiment !== null, 'ORIGIN');
  }
}
function fileList(files, revision) {
  need(Array.isArray(files) && files.length > 0 && files.length <= maximumArtifacts
    && files.every(file => isMissionArtifact(file) && file.revision <= revision)
    && files.reduce((total, file) => total + file.bytes, 0) <= maximumArtifactBytes, 'FILES');
  const keys = files.map(file => canonical([file.name, file.revision, file.sha256]));
  need(new Set(keys).size === files.length, 'FILES');
}
const parseFile = file => {
  try { return JSON.parse(file.content.replace(/^\ufeff/u, '')); } catch { need(false, 'FILE_JSON'); }
};
const ref = file => ({name: file.name, sha256: file.sha256, bytes: file.bytes});
async function evaluator() {
  // The site builder installs the exact pinned evaluator at this relative path.
  // Portable record validation itself needs no executable runtime or network.
  const [foundry, instruments] = await Promise.all([import('./foundry-core.mjs'), import('./frontier-mission-instruments.mjs')]);
  return {...foundry, evaluateMissionInstruments: instruments.evaluateMissionInstruments};
}

/** Shape/resource validation only. Async verification must precede execution or import acceptance. */
export function normalizeRetainedInstrument(input) {
  const value = snapshot(input);
  need(exact(value, ['schema', 'runtime', 'revision', 'origin', 'batchSha256', 'files', 'qualification', 'sha256'])
    && value.schema === RETAINED_INSTRUMENT_SCHEMA && typeof value.runtime === 'string' && runtimeName.test(value.runtime) && positive(value.revision)
    && typeof value.batchSha256 === 'string' && hash.test(value.batchSha256)
    && typeof value.sha256 === 'string' && hash.test(value.sha256), 'ENVELOPE');
  origin(value.origin, value.revision); fileList(value.files, value.revision);
  need(value.files.every(file => ['data', 'text'].includes(file.kind)), 'FILES');
  const q = value.qualification;
  need(exact(q, ['asset', 'sha256']) && hash.test(q.sha256)
    && exact(q.asset, ['schema', 'runtime', 'mission', 'candidate', 'mission_sha256', 'candidate_sha256', 'comparison'])
    && q.asset.schema === kinds.asset && q.asset.runtime === value.runtime
    && hash.test(q.asset.mission_sha256) && hash.test(q.asset.candidate_sha256), 'QUALIFICATION');
  need(exact(q.asset.mission, ['schema', 'language', 'objective', 'rule', 'inputs', 'outputs', 'alternative', 'acceptance'])
    && q.asset.mission.schema === 'frontier/foundry-mission-v1' && ['en', 'fr'].includes(q.asset.mission.language)
    && ['objective', 'rule', 'alternative', 'acceptance'].every(key => typeof q.asset.mission[key] === 'string')
    && object(q.asset.mission.inputs) && object(q.asset.mission.outputs)
    && exact(q.asset.candidate, ['name', 'inputs', 'outputs']) && typeof q.asset.candidate.name === 'string'
    && Array.isArray(q.asset.candidate.inputs) && object(q.asset.candidate.outputs), 'QUALIFICATION');
  const c = q.asset.comparison;
  need(exact(c, ['reference', 'suite_sha256', 'matched', 'total', 'verdict']) && typeof c.reference === 'string'
    && c.reference.trim() && c.reference.length <= 640 && hash.test(c.suite_sha256)
    && positive(c.total) && c.total <= 64 && c.matched === c.total && c.verdict === 'MATCHED', 'QUALIFICATION');
  selectedFiles(value.files, value.revision, value.batchSha256);
  return immutable(value);
}

function selectedFiles(files, revision, batchSha256) {
  const batch = files.find(file => file.revision === revision && file.sha256 === batchSha256
    && file.kind === 'data' && /\.json$/iu.test(file.name));
  need(batch, 'BATCH');
  const spec = parseFile(batch);
  need(exact(spec, ['schema', 'candidate_file_sha256', 'confirmation_file_sha256', 'sources', 'cases'])
    && spec.schema === instrumentBatch && hash.test(spec.candidate_file_sha256)
    && typeof spec.confirmation_file_sha256 === 'string' && hash.test(spec.confirmation_file_sha256)
    && Array.isArray(spec.sources) && Array.isArray(spec.cases), 'BATCH');
  const candidate = files.find(file => file.sha256 === spec.candidate_file_sha256 && file.kind === 'data'
    && /\.json$/iu.test(file.name) && parseFile(file)?.schema === instrumentCandidate);
  const confirmation = files.find(file => file.sha256 === spec.confirmation_file_sha256 && file.kind === 'data'
    && /\.json$/iu.test(file.name) && parseFile(file)?.schema === kinds.confirmation);
  need(candidate && confirmation && batch !== candidate && batch !== confirmation && candidate !== confirmation, 'PROOF_FILES');
  const sources = spec.sources.map(source => {
    need(exact(source, ['name', 'sha256']) && typeof source.name === 'string' && hash.test(source.sha256), 'SOURCES');
    const file = files.find(item => item.revision === revision && item.name === source.name && item.sha256 === source.sha256
      && ['data', 'text'].includes(item.kind));
    need(file && file !== batch, 'SOURCES');
    return file;
  });
  const selected = new Set([batch, candidate, confirmation, ...sources]);
  return {files: files.filter(file => selected.has(file)), batch, candidate, confirmation, sources};
}

async function replayFiles(files, revision, batchSha256, engine) {
  const checks = await Promise.all(files.map(file => verifyMissionArtifact(file)));
  need(checks.every(Boolean), 'FILE_DIGEST');
  const selection = selectedFiles(files, revision, batchSha256);
  const results = await engine.evaluateMissionInstruments(selection.files, revision);
  const receipt = results.find(result => result.batch?.sha256 === batchSha256);
  need(receipt?.disposition === 'EXECUTED_INSTRUMENT' && receipt.comparison?.verdict === 'MATCHED'
    && receipt.asset !== null, 'CHECKS');
  return {selection, receipt};
}

/** Recompute every file digest and the original supplied-case qualification. */
export async function verifyRetainedInstrument(input) {
  const envelope = normalizeRetainedInstrument(input); // Copies before the first await.
  const engine = await evaluator();
  need(envelope.runtime === engine.runtime, 'RUNTIME');
  const {sha256, ...payload} = envelope;
  need(await fingerprint(payload) === sha256, 'DIGEST');
  const saved = await engine.reopen(envelope.qualification);
  const selection = selectedFiles(envelope.files, envelope.revision, envelope.batchSha256);
  const verified = await Promise.all(envelope.files.map(file => verifyMissionArtifact(file)));
  need(verified.every(Boolean), 'FILE_DIGEST');
  await engine.requalify(saved, parseFile(selection.confirmation));
  const replay = await replayFiles(envelope.files, envelope.revision, envelope.batchSha256, engine);
  need(canonical(replay.receipt.asset) === canonical(envelope.qualification), 'QUALIFICATION_BINDING');
  return immutable({envelope, receipt: {
    schema: RETAINED_RECEIPT_SCHEMA, disposition: 'REPLAYED_ORIGINAL', runtime: engine.runtime,
    envelopeSha256: envelope.sha256, origin: envelope.origin,
    missionSha256: envelope.qualification.asset.mission_sha256,
    candidateSha256: envelope.qualification.asset.candidate_sha256,
    comparison: envelope.qualification.asset.comparison,
    batch: ref(selection.batch), sources: selection.sources.map(ref), results: replay.receipt.results, scope,
  }});
}

async function seal(payload) {
  return normalizeRetainedInstrument({...payload, sha256: await fingerprint(payload)});
}

/**
 * The UI supplies its existing exportMission-verified snapshot. This independent
 * layer rechecks actual work-file bytes and derives its own execution receipt;
 * an assistant's claimed receipt or report verdict is never an input to admission.
 */
export async function retainExecutedInstrument({mission, batchSha256} = {}) {
  const saved = snapshot(mission, MAX_MISSION_BYTES);
  need(saved?.schema === 'frontier/universal-mission-v1' && uuid.test(saved.id) && positive(saved.revision)
    && typeof batchSha256 === 'string' && hash.test(batchSha256), 'MISSION');
  fileList(saved.workFiles, saved.revision);
  const selected = selectedFiles(saved.workFiles, saved.revision, batchSha256);
  const revision = saved.revisions?.findLast(row => row.revision === saved.revision);
  need(revision, 'MISSION');
  const binding = revision.experiment ?? null;
  need(experiment(binding), 'EXPERIMENT');
  const report = saved.reports?.findLast(row => row.revision === saved.revision) || null;
  if (report) {
    need(typeof report.runId === 'string' && report.runId.startsWith(saved.id + ':'), 'MISSION');
    if (report.experiment != null) need(canonical(report.experiment) === canonical(binding), 'EXPERIMENT');
  }
  const engine = await evaluator();
  // Verify the complete supplied snapshot's files before selecting the portable
  // dependency closure. Unrelated private file contents are not retained here.
  const verified = await Promise.all(saved.workFiles.map(file => verifyMissionArtifact(file)));
  need(verified.every(Boolean), 'FILE_DIGEST');
  const replay = await replayFiles(selected.files, saved.revision, batchSha256, engine);
  const context = {missionId: saved.id, missionRevision: saved.revision, missionSha256: await fingerprint(saved),
    runId: report?.runId ?? null, requestId: report?.requestId ?? null,
    reportSha256: report ? await fingerprint(report) : null, experiment: binding, parentSha256: null};
  return seal({schema: RETAINED_INSTRUMENT_SCHEMA, runtime: engine.runtime, revision: saved.revision, origin: context,
    batchSha256, files: selected.files, qualification: replay.receipt.asset});
}

async function dataFile(name, value) {
  const content = JSON.stringify(value, null, 2), bytes = encoder.encode(content);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const sha256 = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
  const file = {name, kind: 'data', bytes: bytes.length, sha256, content, revision: 1};
  need(isMissionArtifact(file), 'FILES');
  return file;
}

/**
 * Run one explicit new input. Replaying original checks is separate from checking
 * the new declared contract. Failed new checks remain visible alongside bounded
 * development output and cannot produce a qualified descendant.
 */
export async function runRetainedInstrument(input, request) {
  const envelope = normalizeRetainedInstrument(input);
  const proposed = snapshot(request);
  need(exact(proposed, ['mission', 'confirmation', 'inputs']) && object(proposed.inputs), 'REQUEST');
  const engine = await evaluator();
  const task = engine.mission(proposed.mission);
  const original = await verifyRetainedInstrument(envelope);
  const frozen = await engine.freeze(task, envelope.qualification.asset.candidate);
  const comparison = await engine.compare(frozen, proposed.confirmation);
  let output = null, executionError = null;
  try { output = engine.run(frozen, proposed.inputs); } catch (error) {
    executionError = ['INPUT', 'OUTPUT', 'EXECUTION'].includes(error.message) ? error.message : 'EXECUTION';
  }
  let descendant = null;
  if (comparison.summary.verdict === 'MATCHED' && executionError === null) {
    const candidate = await dataFile('retained-candidate.json', {schema: instrumentCandidate, mission: task, candidate: frozen.instrument});
    const confirmation = await dataFile('retained-confirmation.json', proposed.confirmation);
    const source = await dataFile('retained-input.json', {input: proposed.inputs});
    const batch = await dataFile('retained-batch.json', {schema: instrumentBatch,
      candidate_file_sha256: candidate.sha256, confirmation_file_sha256: confirmation.sha256,
      sources: [{name: source.name, sha256: source.sha256}], cases: [{id: 'explicit-input', source: source.name, path: ['input']}]});
    const qualification = await engine.retain(frozen, proposed.confirmation);
    descendant = await seal({schema: RETAINED_INSTRUMENT_SCHEMA, runtime: engine.runtime, revision: 1,
      origin: {missionId: null, missionRevision: null, missionSha256: null, runId: null, requestId: null,
        reportSha256: null, experiment: null, parentSha256: envelope.sha256}, batchSha256: batch.sha256,
      files: [candidate, confirmation, source, batch], qualification});
  }
  const oldSuite = parseFile(selectedFiles(envelope.files, envelope.revision, envelope.batchSha256).confirmation);
  const newContract = frozen.mission_sha256 !== envelope.qualification.asset.mission_sha256;
  return immutable({receipt: {schema: RETAINED_RECEIPT_SCHEMA,
    disposition: executionError ? 'WITHHELD' : comparison.summary.verdict === 'MATCHED' ? 'EXECUTED_QUALIFIED' : 'EXECUTED_UNQUALIFIED',
    runtime: engine.runtime, parentSha256: envelope.sha256, relation: newContract ? 'new-contract-requalification' : 'same-contract-reuse',
    newCases: canonical(oldSuite.cases) !== canonical(proposed.confirmation.cases),
    original: {missionSha256: original.receipt.missionSha256, candidateSha256: original.receipt.candidateSha256,
      comparison: original.receipt.comparison},
    mission: task, missionSha256: frozen.mission_sha256, candidateSha256: frozen.instrument_sha256,
    comparison: comparison.summary, checks: comparison.rows, input: proposed.inputs, output,
    execution: {status: executionError ? 'withheld' : 'executed', error: executionError},
    descendantSha256: descendant?.sha256 || null, scope}, descendant});
}
