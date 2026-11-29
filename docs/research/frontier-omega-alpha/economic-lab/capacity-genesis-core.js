// SPDX-License-Identifier: Apache-2.0
// Independent numerical checker. No solver, network access, or model inference.
(function (root) {
  'use strict';
  const SCHEMA = 'frontier/capacity-genesis/v1';
  const TOL = Object.freeze({ primalPU: 1e-7, angleRad: 1e-8, dual: 1e-8, gapMW: 1e-5, reportedMW: 1e-6 });
  const fail = message => { throw new Error('Capacity verification: ' + message); };
  const record = (v, label) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) fail(label + ' must be an object');
    return v;
  };
  const num = (v, label) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) fail(label + ' must be finite');
    return v;
  };
  const id = (v, label) => {
    if (typeof v !== 'string' || !/^\d+$/.test(v)) fail(label + ' must be a numeric string');
    return v;
  };
  const array = (v, n, label) => {
    if (!Array.isArray(v) || (n !== null && v.length !== n) || !v.length) fail(label + ' shape');
    for (let i = 0; i < v.length; i++) if (!(i in v)) fail(label + ' has a missing element');
    return v;
  };
  const vector = (v, n, label) => array(v, n, label).map((x, i) => num(x, label + '[' + i + ']'));
  const unique = (rows, label) => {
    const ids = new Set();
    rows.forEach(v => { record(v, label); id(v.id, label + '.id'); if (ids.has(v.id)) fail(label + ' duplicate id'); ids.add(v.id); });
  };

  function verify(data, mode) {
    record(data, 'data');
    if (data.schema !== SCHEMA) fail('unknown schema');
    if (!['single', 'pair', 'relocation'].includes(mode)) fail('unknown mode');
    const base = num(data.base_mva, 'base_mva');
    if (!(base > 0)) fail('base_mva must be positive');
    const source = record(data.source, 'source');
    if (typeof source.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(source.sha256)) fail('source hash format');
    const m = record(data.model, 'model');
    const buses = array(m.buses, null, 'buses'), branches = array(m.branches, null, 'branches'), generators = array(m.generators, null, 'generators');
    unique(buses, 'bus'); unique(branches, 'branch'); unique(generators, 'generator');
    const nb = buses.length, ne = branches.length, ng = generators.length;
    const index = new Map(buses.map((b, i) => [b.id, i]));
    const node = (v, label) => { id(v, label); if (!index.has(v)) fail(label + ' is absent'); return index.get(v); };
    const loads = vector(m.load_pu, nb, 'load_pu');
    if (loads.some(x => x < 0)) fail('load must be nonnegative');
    let references = 0;
    buses.forEach(b => {
      if (typeof b.reference !== 'boolean') fail('reference must be boolean');
      if (typeof b.name !== 'string') fail('bus name must be text');
      num(b.latitude, 'latitude'); num(b.longitude, 'longitude'); num(b.base_kv, 'base_kv');
      num(b.vmin, 'vmin'); num(b.vmax, 'vmax');
      if (Math.abs(b.latitude) > 90 || Math.abs(b.longitude) > 180 || b.base_kv <= 0 || b.vmin <= 0 || b.vmin > b.vmax) fail('invalid bus metadata');
      if (b.reference) references++;
    });
    if (!references) fail('missing angle reference');
    const edges = branches.map(b => {
      const f = node(b.from, 'branch.from'), t = node(b.to, 'branch.to');
      ['reactance', 'tap', 'shift', 'rate', 'angle_min', 'angle_max'].forEach(k => num(b[k], 'branch.' + k));
      if (f === t || b.reactance <= 0 || b.tap <= 0 || b.rate <= 0 || b.angle_min > b.angle_max) fail('invalid branch');
      const susceptance = 1 / (b.reactance * b.tap);
      num(susceptance, 'branch susceptance');
      return { f, t, b: susceptance, source: b };
    });
    const gens = generators.map(g => {
      const bus = node(g.bus, 'generator.bus');
      num(g.pmin, 'generator.pmin'); num(g.pmax, 'generator.pmax');
      if (g.pmin < 0 || g.pmin > g.pmax) fail('invalid generator bounds');
      return { bus, source: g };
    });
    const cert = record(record(data.certificates, 'certificates')[mode], mode + ' certificate');
    const target = node(cert.target_bus, 'target_bus');
    const hasHelper = cert.helper_bus !== null;
    if (hasHelper !== (mode === 'pair')) fail('helper/mode mismatch');
    const helper = hasHelper ? node(cert.helper_bus, 'helper_bus') : null;
    if (helper === target) fail('target and helper coincide');
    if (mode !== 'relocation' && cert.target_bus !== data.target_bus) fail('target identity mismatch');
    if (hasHelper && cert.helper_bus !== data.helper_bus) fail('helper identity mismatch');
    const z = ne + nb + ng, nv = z + 1 + Number(hasHelper);
    const x = vector(cert.x, nv, 'primal');
    const dual = record(cert.dual, 'dual');
    const eq = vector(dual.equality, ne + nb, 'dual.equality');
    const mu = vector(dual.inequality, 2 * ne, 'dual.inequality');
    const lower = vector(dual.lower, nv, 'dual.lower'), upper = vector(dual.upper, nv, 'dual.upper');
    const balance = loads.slice(), stationarity = Array(nv).fill(0);
    stationarity[z] = -1;
    let ohm = 0, bound = 0, angle = 0, sign = 0, unboundedMultiplier = 0, dualObjective = 0;
    const flows = [];
    function bounds(i, lo, hi) {
      if (lo !== null) { bound = Math.max(bound, lo - x[i]); dualObjective += lo * lower[i]; }
      else unboundedMultiplier = Math.max(unboundedMultiplier, Math.abs(lower[i]));
      if (hi !== null) { bound = Math.max(bound, x[i] - hi); dualObjective += hi * upper[i]; }
      else unboundedMultiplier = Math.max(unboundedMultiplier, Math.abs(upper[i]));
      sign = Math.max(sign, -lower[i], upper[i]);
      stationarity[i] -= lower[i] + upper[i];
    }
    edges.forEach((e, i) => {
      const b = e.source, difference = x[ne + e.f] - x[ne + e.t];
      ohm = Math.max(ohm, Math.abs(x[i] - e.b * (difference - b.shift)));
      balance[e.f] += x[i]; balance[e.t] -= x[i];
      angle = Math.max(angle, difference - b.angle_max, b.angle_min - difference);
      stationarity[i] -= eq[i] + eq[ne + e.f] - eq[ne + e.t];
      const angleDual = mu[2 * i] - mu[2 * i + 1];
      stationarity[ne + e.f] -= -e.b * eq[i] + angleDual;
      stationarity[ne + e.t] -= e.b * eq[i] - angleDual;
      dualObjective += -e.b * b.shift * eq[i] + b.angle_max * mu[2 * i] - b.angle_min * mu[2 * i + 1];
      sign = Math.max(sign, mu[2 * i], mu[2 * i + 1]);
      bounds(i, -b.rate, b.rate);
      flows.push({ id: b.id, from: b.from, to: b.to, mw: x[i] * base, limitMW: b.rate * base });
    });
    buses.forEach((b, i) => {
      bounds(ne + i, b.reference ? 0 : null, b.reference ? 0 : null);
      dualObjective -= loads[i] * eq[ne + i];
    });
    gens.forEach((g, i) => {
      const j = ne + nb + i;
      balance[g.bus] -= x[j]; stationarity[j] += eq[ne + g.bus];
      bounds(j, g.source.pmin, g.source.pmax);
    });
    balance[target] += x[z]; stationarity[z] -= eq[ne + target]; bounds(z, 0, null);
    if (hasHelper) {
      balance[helper] += x[z + 1]; stationarity[z + 1] -= eq[ne + helper]; bounds(z + 1, 0, null);
    }
    const targetMW = x[z] * base, helperMW = hasHelper ? x[z + 1] * base : 0;
    const upperBoundMW = -dualObjective * base;
    const checks = {
      balanceMaxMW: Math.max(...balance.map(Math.abs)) * base,
      ohmMaxMW: ohm * base,
      boundExcessMW: Math.max(0, bound) * base,
      angleExcessRad: Math.max(0, angle),
      dualStationarityMax: Math.max(...stationarity.map(Math.abs)),
      dualSignError: Math.max(0, sign),
      unboundedMultiplierMax: unboundedMultiplier,
      dualityGapMW: Math.abs(upperBoundMW - targetMW)
    };
    Object.entries(checks).forEach(([k, v]) => num(v, k));
    [targetMW, helperMW, upperBoundMW].forEach(v => num(v, 'result'));
    if (checks.balanceMaxMW > TOL.primalPU * base) fail('nodal power balance');
    if (checks.ohmMaxMW > TOL.primalPU * base) fail('branch flow equation');
    if (checks.boundExcessMW > TOL.primalPU * base) fail('flow, generation, demand or reference bounds');
    if (checks.angleExcessRad > TOL.angleRad) fail('angle bounds');
    if (checks.dualStationarityMax > TOL.dual) fail('dual stationarity');
    if (checks.dualSignError > TOL.dual || checks.unboundedMultiplierMax > TOL.dual) fail('dual bound/sign');
    if (checks.dualityGapMW > TOL.gapMW) fail('primal/dual gap');
    num(cert.target_mw, 'reported target'); num(cert.helper_mw, 'reported helper');
    if (Math.abs(cert.target_mw - targetMW) > TOL.reportedMW || Math.abs(cert.helper_mw - helperMW) > TOL.reportedMW) fail('reported capacity differs from witness');
    return {
      mode, targetBus: cert.target_bus, helperBus: cert.helper_bus, targetMW, helperMW, upperBoundMW,
      checks, counts: { buses: nb, branches: ne, generators: ng, variables: nv, equalityConstraints: ne + nb, inequalityConstraints: 2 * ne }, flows,
      scope: 'Numerically checked primal and dual witnesses for the stated DC linear program. Not a formal exact-arithmetic proof, AC result, interconnection approval or physical operating limit.'
    };
  }
  const AC_TOL = Object.freeze({ balancePU: 1e-6, boundPU: 1e-7, angleRad: 1e-8, powerFactorMvar: 1e-5 });
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const conjugate = a => [a[0], -a[1]];
  const scale = (a, k) => [a[0] * k, a[1] * k];
  const divide = (a, b) => scale(mul(a, conjugate(b)), 1 / (b[0] * b[0] + b[1] * b[1]));
  const magnitude = a => Math.hypot(a[0], a[1]);

  function verifyAC(data, mode) {
    record(data, 'data');
    if (data.schema !== SCHEMA) fail('unknown schema');
    if (!['single', 'pair', 'single_pf095', 'pair_pf095'].includes(mode)) fail('unknown AC mode');
    const m = record(data.model, 'model'), base = num(data.base_mva, 'base_mva');
    if (base <= 0) fail('base_mva must be positive');
    const buses = array(m.buses, null, 'buses'), branches = array(m.branches, null, 'branches'), gens = array(m.generators, null, 'generators');
    unique(buses, 'bus'); unique(branches, 'branch'); unique(gens, 'generator');
    const nb = buses.length, ne = branches.length, ng = gens.length;
    const ix = new Map(buses.map((b, i) => [b.id, i]));
    const node = (key, label) => { id(key, label); if (!ix.has(key)) fail(label + ' is absent'); return ix.get(key); };
    const p = vector(m.load_pu, nb, 'load_pu'), q = vector(m.load_q_pu, nb, 'load_q_pu');
    if (p.some(v => v < 0)) fail('negative original active load');
    const ac = record(data.ac, 'ac'), c = record(record(ac.cases, 'AC cases')[mode], 'AC case');
    const paired = mode.startsWith('pair');
    if (c.target_bus !== data.target_bus || c.helper_bus !== (paired ? data.helper_bus : null)) fail('AC target/helper identity');
    const target = node(c.target_bus, 'AC target'), helper = paired ? node(c.helper_bus, 'AC helper') : null;
    if (target === helper) fail('AC target/helper coincide');
    const pf = num(c.power_factor, 'power factor');
    if (pf <= 0 || pf > 1 || Math.abs(pf - (mode.endsWith('pf095') ? 0.95 : 1)) > 1e-12) fail('power factor/mode mismatch');
    const vm = vector(c.vm, nb, 'AC vm'), va = vector(c.va, nb, 'AC va');
    const pg = vector(c.pg, ng, 'AC pg'), qg = vector(c.qg, ng, 'AC qg');
    const extras = array(c.extras, paired ? 2 : 1, 'AC extras');
    const voltage = vm.map((v, i) => { if (v <= 0) fail('nonpositive voltage'); return [v * Math.cos(va[i]), v * Math.sin(va[i])]; });
    const residual = p.map((value, i) => [-value, -q[i]]);
    let vExcess = 0, gExcess = 0, angleExcess = 0, thermalExcess = 0, negativeLoss = 0, referenceError = 0, references = 0, totalLoss = 0;
    buses.forEach((b, i) => {
      num(b.vmin, 'vmin'); num(b.vmax, 'vmax');
      if (b.vmin <= 0 || b.vmin > b.vmax || typeof b.reference !== 'boolean') fail('invalid AC bus bounds');
      vExcess = Math.max(vExcess, b.vmin - vm[i], vm[i] - b.vmax);
      if (b.reference) { references++; referenceError = Math.max(referenceError, Math.abs(va[i])); }
    });
    if (!references) fail('missing AC reference');
    gens.forEach((g, i) => {
      const bus = node(g.bus, 'generator.bus');
      ['pmin', 'pmax', 'qmin', 'qmax'].forEach(k => num(g[k], 'generator.' + k));
      if (g.pmin < 0 || g.pmin > g.pmax || g.qmin > g.qmax) fail('invalid AC generation bounds');
      gExcess = Math.max(gExcess, g.pmin - pg[i], pg[i] - g.pmax, g.qmin - qg[i], qg[i] - g.qmax);
      residual[bus] = add(residual[bus], [pg[i], qg[i]]);
    });
    const seenExtras = new Set(); let factorError = 0, targetMW = 0, helperMW = 0;
    extras.forEach(e => {
      record(e, 'extra'); const bus = node(e.bus, 'extra.bus');
      if (seenExtras.has(e.bus) || (bus !== target && bus !== helper)) fail('duplicate or unrelated AC demand');
      seenExtras.add(e.bus); num(e.p_mw, 'extra active demand'); num(e.q_mvar, 'extra reactive demand');
      if (e.p_mw < 0 || e.q_mvar < 0) fail('negative extra demand');
      factorError = Math.max(factorError, Math.abs(e.q_mvar - e.p_mw * Math.tan(Math.acos(pf))));
      residual[bus] = add(residual[bus], [-e.p_mw / base, -e.q_mvar / base]);
      if (bus === target) targetMW = e.p_mw; else helperMW = e.p_mw;
    });
    if (!seenExtras.has(c.target_bus) || (paired && !seenExtras.has(c.helper_bus))) fail('missing extra demand');
    const flows = branches.map(b => {
      const f = node(b.from, 'branch.from'), t = node(b.to, 'branch.to');
      ['resistance', 'reactance', 'tap', 'shift', 'rate', 'angle_min', 'angle_max', 'g_fr', 'g_to', 'b_fr', 'b_to'].forEach(k => num(b[k], 'AC branch.' + k));
      if (f === t || b.resistance < 0 || b.reactance <= 0 || b.tap <= 0 || b.rate <= 0 || b.angle_min > b.angle_max) fail('invalid AC branch');
      const y = divide([1, 0], [b.resistance, b.reactance]);
      const tap = [b.tap * Math.cos(b.shift), b.tap * Math.sin(b.shift)];
      const ff = scale(add(y, [b.g_fr, b.b_fr]), 1 / (b.tap * b.tap));
      const ft = scale(divide(y, conjugate(tap)), -1);
      const tf = scale(divide(y, tap), -1), tt = add(y, [b.g_to, b.b_to]);
      const sf = mul(voltage[f], conjugate(add(mul(ff, voltage[f]), mul(ft, voltage[t]))));
      const st = mul(voltage[t], conjugate(add(mul(tf, voltage[f]), mul(tt, voltage[t]))));
      residual[f] = add(residual[f], scale(sf, -1)); residual[t] = add(residual[t], scale(st, -1));
      thermalExcess = Math.max(thermalExcess, magnitude(sf) - b.rate, magnitude(st) - b.rate);
      angleExcess = Math.max(angleExcess, b.angle_min - va[f] + va[t], va[f] - va[t] - b.angle_max);
      const loss = sf[0] + st[0]; totalLoss += loss; negativeLoss = Math.max(negativeLoss, -loss);
      return { id: b.id, from: b.from, to: b.to, pfMW: sf[0] * base, qfMvar: sf[1] * base, ptMW: st[0] * base, qtMvar: st[1] * base, limitMVA: b.rate * base, loading: Math.max(magnitude(sf), magnitude(st)) / b.rate };
    });
    if (!Array.isArray(m.shunts)) fail('shunts shape');
    unique(m.shunts, 'shunt');
    m.shunts.forEach(s => {
      const bus = node(s.bus, 'shunt.bus');
      num(s.conductance, 'shunt.conductance'); num(s.susceptance, 'shunt.susceptance');
      residual[bus] = add(residual[bus], scale([s.conductance, -s.susceptance], -vm[bus] * vm[bus]));
    });
    const balance = Math.max(...residual.map(magnitude));
    const checks = {
      balanceMaxMW: Math.max(...residual.map(v => Math.abs(v[0]))) * base,
      balanceMaxMvar: Math.max(...residual.map(v => Math.abs(v[1]))) * base,
      balanceMaxMVA: balance * base, balanceMaxPU: balance,
      boundExcessMW: Math.max(0, gExcess) * base,
      voltageExcessPU: Math.max(0, vExcess), angleExcessRad: Math.max(0, angleExcess),
      apparentPowerExcessMVA: Math.max(0, thermalExcess) * base,
      powerFactorErrorMvar: factorError, negativeBranchLossMW: Math.max(0, negativeLoss) * base,
      referenceErrorRad: referenceError
    };
    Object.entries(checks).forEach(([k, v]) => num(v, k)); num(totalLoss, 'loss');
    if (balance > AC_TOL.balancePU) fail('AC nodal power balance');
    if (Math.max(gExcess, vExcess, thermalExcess, negativeLoss) > AC_TOL.boundPU) fail('AC generation, voltage or thermal bounds');
    if (angleExcess > AC_TOL.angleRad || referenceError > AC_TOL.angleRad) fail('AC angle/reference bounds');
    if (factorError > AC_TOL.powerFactorMvar) fail('AC demand power factor');
    num(c.target_mw, 'reported AC target'); num(c.helper_mw, 'reported AC helper');
    if (Math.abs(c.target_mw - targetMW) > TOL.reportedMW || Math.abs(c.helper_mw - helperMW) > TOL.reportedMW) fail('reported AC capacity differs from witness');
    return { mode, targetBus: c.target_bus, helperBus: c.helper_bus, targetMW, helperMW, powerFactor: pf, checks,
      counts: { buses: nb, branches: ne, generators: ng, shunts: m.shunts.length, extraLoads: extras.length },
      flows, activeLossesMW: totalLoss * base,
      scope: 'Numerically feasible AC operating point at this snapshot. Global AC optimality, contingency security, annual operation and physical connection capacity are unproven.' };
  }
  const api = Object.freeze({ verify, verifyAC, schema: SCHEMA, tolerance: TOL, acTolerance: AC_TOL });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CapacityGenesis = api;
})(globalThis);
