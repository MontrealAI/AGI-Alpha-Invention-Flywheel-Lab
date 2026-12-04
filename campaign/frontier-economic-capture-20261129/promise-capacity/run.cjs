/* SPDX-License-Identifier: Apache-2.0 */
'use strict';
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const corePath = join(__dirname, '../../../products/alpha-genesis-harness/app/asset-factory-core.js');
const core = require(corePath);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const protocolBytes = readFileSync(join(__dirname, 'protocol.json'));
const releaseBytes = readFileSync(join(__dirname, 'release-protocol.json'));
const protocolSha256 = hash(protocolBytes);
const protocol = JSON.parse(protocolBytes);
const release = JSON.parse(releaseBytes);
assert.equal(hash(readFileSync(corePath)), protocol.assetFactoryCoreSha256);
assert.equal(release.parentProtocolSha256, protocolSha256);

const EPS = 1e-8;
const { capacity, committed, probes } = protocol;
const recipe = core.generateEnclosure(protocol.recipeSpec).recipe;
const capacities = { cutting: capacity.cuttingMinutesPerDay, assembly: capacity.assemblyMinutesPerDay };
const orders = rows => rows.map(row => ({ ...row, recipeId: recipe.id }));
const plan = (rows, settings = capacity) => core.scheduleOrders([recipe], orders(rows), settings);
const dueDays = [...new Set(committed.map(order => order.dueDay))].sort((a, b) => a - b);

function parentSegments(mode) {
  if (mode === 'earliest-due-day') {
    const result = plan(committed);
    assert.equal(result.summary.onTimeOrders, committed.length);
    return result.segments;
  }
  const segments = [];
  for (const day of dueDays) {
    const group = committed.filter(order => order.dueDay === day);
    const result = plan(group.map(order => ({ ...order, dueDay: 1 })), { ...capacity, horizonDays: 1 });
    assert.equal(result.summary.onTimeOrders, group.length);
    segments.push(...result.segments.map(segment => ({ ...segment, day })));
  }
  return segments;
}

function seal(mode) {
  const body = {
    schema: 'frontier/committed-capacity-v1', protocolSha256, mode,
    recipe, capacity, committed, segments: parentSegments(mode)
  };
  return serialize(body);
}

const serialize = body => JSON.stringify({ sha256: hash(core.canonical(body)), body });

function open(serialized, expectedCapacity = capacity, expectedOrders = committed) {
  const { sha256, body } = JSON.parse(serialized);
  assert.equal(hash(core.canonical(body)), sha256, 'Retained capacity bytes do not match their digest');
  assert.equal(body.protocolSha256, protocolSha256);
  assert.deepEqual(body.capacity, expectedCapacity, 'Capacity snapshot changed');
  assert.deepEqual(body.committed, expectedOrders, 'Committed orders changed');
  core.importRecipe(body.recipe);
  return body;
}

function* permutations(items) {
  if (items.length === 0) yield [];
  for (let i = 0; i < items.length; i++) {
    for (const tail of permutations(items.filter((_, j) => j !== i))) yield [items[i], ...tail];
  }
}

function gaps(parents, resource, lastDay) {
  const intervals = [];
  for (let day = 1; day <= lastDay; day++) {
    const blocked = parents.filter(s => s.resource === resource && s.day === day)
      .sort((a, b) => a.startMinute - b.startMinute);
    let start = 0;
    for (const segment of blocked) {
      if (segment.startMinute - start > EPS) intervals.push({ day, start, end: segment.startMinute });
      start = segment.endMinute;
    }
    if (capacities[resource] - start > EPS) intervals.push({ day, start, end: capacities[resource] });
  }
  return intervals;
}

function firstFit(available, resource, order, duration, notBefore) {
  const at = (day, offset) => (day - 1) * capacity.workdayMinutes + offset;
  for (let i = 0; i < available.length; i++) {
    const first = available[i];
    let remaining = duration;
    let endTime;
    const segments = [];
    for (let j = i; j < available.length; j++) {
      const slot = available[j];
      if (slot.day > order.dueDay) break;
      const previous = available[j - 1];
      if (j > i && (slot.day !== previous.day + 1 || slot.start !== 0
        || previous.end !== capacities[resource])) break;
      const startMinute = j === i ? Math.max(slot.start, notBefore - at(slot.day, 0)) : 0;
      if (slot.end - startMinute <= EPS) break;
      const minutes = Math.min(remaining, slot.end - startMinute);
      const endMinute = startMinute + minutes;
      segments.push({
        orderId: order.id, recipeId: recipe.id, resource,
        stage: resource === 'cutting' ? 'setup-and-cutting' : 'assembly',
        day: slot.day, startMinute, endMinute, minutes
      });
      endTime = at(slot.day, endMinute);
      remaining -= minutes;
      if (remaining <= EPS) return { segments, endTime };
    }
  }
  return null;
}

function offerPlan(retained, offers) {
  const material = [...retained.committed, ...offers]
    .reduce((sum, order) => sum + order.quantity * recipe.material.plannedAreaM2PerUnit, 0);
  if (material - capacity.materialAvailableM2 > EPS) {
    return { feasible: false, reason: 'insufficient-material', material };
  }
  const lastDay = Math.max(...offers.map(order => order.dueDay));
  const cutGaps = gaps(retained.segments, 'cutting', lastDay);
  const assemblyGaps = gaps(retained.segments, 'assembly', lastDay);
  for (const cutOrder of permutations(offers)) {
    const cuts = new Map();
    let cuttingEnd = 0;
    for (const order of cutOrder) {
      const duration = recipe.operations.setupMinutesPerBatch
        + order.quantity * recipe.operations.cuttingMinutesPerUnit;
      const slot = firstFit(cutGaps, 'cutting', order, duration, cuttingEnd);
      if (!slot) break;
      cuts.set(order.id, slot);
      cuttingEnd = slot.endTime;
    }
    if (cuts.size !== offers.length) continue;
    for (const assemblyOrder of permutations(offers)) {
      let assemblyEnd = 0;
      const assembly = [];
      for (const order of assemblyOrder) {
        const duration = order.quantity * recipe.operations.assemblyMinutesPerUnit;
        const slot = firstFit(assemblyGaps, 'assembly', order, duration,
          Math.max(assemblyEnd, cuts.get(order.id).endTime));
        if (!slot) break;
        assembly.push(slot);
        assemblyEnd = slot.endTime;
      }
      if (assembly.length === offers.length) {
        return {
          feasible: true, material,
          addedSegments: [...cuts.values(), ...assembly].flatMap(slot => slot.segments)
        };
      }
    }
  }
  return { feasible: false, reason: 'no-placement-in-protected-slots', material };
}

function runArm(mode) {
  const serialized = seal(mode);
  const retained = open(serialized);
  const edited = JSON.parse(serialized);
  edited.body.segments[0].endMinute++;
  assert.throws(() => open(JSON.stringify(edited)), /bytes do not match/);
  assert.throws(() => open(serialized, { ...capacity, assemblyMinutesPerDay: capacity.assemblyMinutesPerDay - 1 }),
    /Capacity snapshot changed/);
  const changed = [{ ...committed[0], dueDay: 2 }, ...committed.slice(1)];
  assert.throws(() => open(serialized, capacity, changed), /Committed orders changed/);
  return {
    mode, retained: JSON.parse(serialized),
    probes: probes.map(({ id, offers }) => ({ id, ...offerPlan(retained, offers) }))
  };
}

function followUp(initialPath) {
  const bytes = readFileSync(initialPath);
  const initial = JSON.parse(bytes);
  const coupled = initial.schema === 'frontier/promise-capacity-follow-up-receipt-v1';
  const followUpBytes = readFileSync(join(__dirname, coupled ? 'coupled-protocol.json' : 'follow-up-protocol.json'));
  const followUpProtocol = JSON.parse(followUpBytes);
  assert.equal(hash(bytes), followUpProtocol.priorReceiptSha256);
  const parentMode = coupled ? 'retained-cutting-and-reserved-assembly' : 'earliest-due-day';
  const source = initial.arms.find(arm => arm.mode === parentMode).retained;
  assert.equal(source.sha256, followUpProtocol.priorVerifiedAssetSha256);
  const original = open(JSON.stringify(source));
  const mode = coupled ? 'coupled-capacity-reservation' : 'retained-cutting-and-reserved-assembly';
  const segments = coupled ? reserveCoupledPath(original) : reserveAssembly(original);
  const serialized = serialize({ ...original, mode, segments, predecessorSha256: source.sha256,
    followUpProtocolSha256: hash(followUpBytes) });
  const retained = open(serialized);
  const previousProbes = coupled ? JSON.parse(readFileSync(join(__dirname, 'follow-up-protocol.json'))).freshProbes : [];
  const followUpProbes = [...probes, ...previousProbes, ...followUpProtocol.freshProbes];
  return {
    schema: coupled ? 'frontier/promise-capacity-coupled-receipt-v1' : 'frontier/promise-capacity-follow-up-receipt-v1',
    source: { ...sourceIdentity, followUpProtocolSha256: hash(followUpBytes), priorReceiptSha256: hash(bytes) },
    arms: [{ mode, retained: JSON.parse(serialized),
      probes: followUpProbes.map(({ id, offers }) => ({ id, ...offerPlan(retained, offers) })) }],
    earliestDueDayControls: dueDayControls(followUpProbes)
  };
}

function reserveCoupledPath(original) {
  const reference = { ...probes.find(probe => probe.id === 'first-quote').offers[0], id: 'REFERENCE-ONLY' };
  const work = plan([...committed, reference]);
  assert.equal(work.summary.onTimeOrders, committed.length + 1);
  const committedCutting = work.segments.filter(segment =>
    segment.resource === 'cutting' && segment.orderId !== reference.id);
  return [...committedCutting, ...original.segments.filter(segment => segment.resource === 'assembly')];
}

function reserveAssembly(original) {
  const segments = original.segments.filter(segment => segment.resource === 'cutting');
  for (const day of dueDays) {
    const group = committed.filter(order => order.dueDay === day);
    const dayStart = (day - 1) * capacity.workdayMinutes;
    let availableAt = dayStart;
    for (const order of group) {
      const lastCut = segments.filter(segment => segment.orderId === order.id && segment.resource === 'cutting')
        .reduce((end, segment) => Math.max(end, (segment.day - 1) * capacity.workdayMinutes + segment.endMinute), 0);
      const startMinute = Math.max(lastCut, availableAt) - dayStart;
      const minutes = order.quantity * recipe.operations.assemblyMinutesPerUnit;
      const endMinute = startMinute + minutes;
      assert.ok(endMinute <= capacities.assembly, 'Committed assembly exceeds its reserved day');
      segments.push({ orderId: order.id, recipeId: recipe.id, resource: 'assembly',
        stage: 'assembly', day, startMinute, endMinute, minutes });
      availableAt = dayStart + endMinute;
    }
  }
  return segments;
}

function dueDayControls(registeredProbes) {
  return registeredProbes.map(({ id, offers }) => {
    const result = plan([...committed, ...offers]);
    return { id, onTime: result.summary.onTimeOrders, totalOrders: result.summary.ordersTotal };
  });
}

const sourceIdentity = {
  commit: protocol.sourceCommit, protocolSha256, releaseProtocolSha256: hash(releaseBytes),
  coreSha256: protocol.assetFactoryCoreSha256
};
const initialPath = process.argv[2];
const executed = initialPath ? followUp(initialPath) : {
  schema: 'frontier/promise-capacity-receipt-v1',
  source: sourceIdentity,
  arms: ['earliest-due-day', 'due-day-reservation'].map(runArm),
  earliestDueDayControls: dueDayControls(probes)
};
process.stdout.write(JSON.stringify(executed, null, 2) + '\n');
