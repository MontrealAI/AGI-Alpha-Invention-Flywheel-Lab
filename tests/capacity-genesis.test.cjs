'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '../docs/research/frontier-omega-alpha/economic-lab');
const core = require(path.join(root, 'capacity-genesis-core.js'));
const data = require(path.join(root, 'capacity-genesis-data.js'));
const clone = () => structuredClone(data);
const z = () => data.model.branches.length + data.model.buses.length + data.model.generators.length;
function changed(mutator, mode = 'pair') { const d = clone(); mutator(d); assert.throws(() => core.verify(d, mode), /Capacity verification:/); }

test('independent DC witnesses reconstruct the gain and the stronger relocation alternative', () => {
  const a = core.verify(data, 'single'), b = core.verify(data, 'pair'), c = core.verify(data, 'relocation');
  assert.ok(Math.abs(a.targetMW - 774.0367061123331) < 1e-7);
  assert.ok(Math.abs(b.targetMW - 1062.8345508124764) < 1e-7);
  assert.ok(Math.abs(b.helperMW - 206.56178312206563) < 1e-7);
  assert.ok(Math.abs(c.targetMW - 1319.1083195999736) < 1e-7);
  assert.equal(c.targetBus, '20');
  assert.ok(c.targetMW > b.targetMW + b.helperMW);
  assert.deepEqual(a.counts, { buses: 165, branches: 385, generators: 27, variables: 578, equalityConstraints: 550, inequalityConstraints: 770 });
  for (const v of [a,b,c]) {
    assert.ok(v.checks.balanceMaxMW < 1e-7);
    assert.ok(v.checks.ohmMaxMW < 1e-7);
    assert.ok(v.checks.dualStationarityMax < 1e-8);
    assert.ok(v.checks.dualityGapMW < 1e-7);
  }
});
test('source identity and search selection preserve negative cases', () => {
  assert.equal(data.source.sha256, 'd39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410');
  assert.equal(data.source.model_datetime, '2024-07-15T16:00');
  assert.deepEqual(data.search.cases.map(x => x.material_gain_found), [false,false,true]);
  assert.equal(data.search.cases[2].dual_excluded_pairs + data.search.cases[2].pair_solves, 165*164);
  assert.match(data.search.selection, /not a withheld/);
});
test('verification leaves the deeply frozen retained asset unchanged', () => {
  const before = JSON.stringify(data); core.verify(data, 'pair');
  assert.equal(JSON.stringify(data), before);
  assert.ok(Object.isFrozen(data) && Object.isFrozen(data.model.branches[0]) && Object.isFrozen(data.certificates.pair.x));
});
test('missing generator cannot disappear from the claim', () => changed(d => d.model.generators.pop()));
test('unbalanced generation is rejected', () => changed(d => { d.certificates.pair.x[d.model.branches.length+d.model.buses.length] += 0.1; }));
test('tampered branch flow is rejected', () => changed(d => { d.certificates.pair.x[0] += 0.1; }));
test('a global angle shift cannot evade the reference constraint', () => changed(d => {
  const p=d.certificates.pair.x, start=d.model.branches.length;
  for(let i=0;i<d.model.buses.length;i++)p[start+i]+=0.01;
}));
test('a reduced native thermal rating cannot retain an old capacity claim', () => changed(d => { d.model.branches.find(b=>b.id==='63').rate=1; }));
test('forged equality dual fails independently of the feasible primal', () => changed(d => { d.certificates.pair.dual.equality[0] += 1; }));
test('invalid inequality dual sign is rejected', () => changed(d => { d.certificates.pair.dual.inequality[0]=1; }));
test('unbounded demand cannot carry a fictitious upper-bound multiplier', () => changed(d => { d.certificates.pair.dual.upper[z()]=-1; }));
test('reported capacity must be computed from the witness', () => changed(d => { d.certificates.pair.target_mw += 100; }));
test('NaN, Infinity and strings cannot enter numerical proof fields', () => {
  changed(d => { d.certificates.pair.x[0]=NaN; });
  changed(d => { d.certificates.pair.dual.equality[0]=Infinity; });
  changed(d => { d.model.branches[0].reactance='0.01'; });
});
test('sparse arrays and duplicate source identities are rejected', () => {
  changed(d => { delete d.certificates.pair.x[0]; });
  changed(d => { d.model.generators[1].id=d.model.generators[0].id; });
  changed(d => { d.model.branches[0].to='999999'; });
});
test('certificate shape, helper identity and modes cannot be exchanged', () => {
  changed(d => { d.certificates.pair.dual.lower.pop(); });
  changed(d => { d.certificates.pair.helper_bus=d.target_bus; });
  assert.throws(()=>core.verify(data,'ac'),/unknown mode/);
});
test('browser globals execute without imports or a network capability', () => {
  const context = vm.createContext({});
  for(const name of ['capacity-genesis-data.js','capacity-genesis-core.js'])vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context,{filename:name});
  const result=vm.runInContext('CapacityGenesis.verify(CAPACITY_GENESIS_DATA,"pair")',context);
  assert.ok(Math.abs(result.targetMW-1062.8345508124764)<1e-7);
  const ac=vm.runInContext('CapacityGenesis.verifyAC(CAPACITY_GENESIS_DATA,"pair_pf095")',context);
  assert.ok(Math.abs(ac.targetMW-995.5646944833552)<1e-7);
});
test('all four AC operating points obey original complex power and native bounds', () => {
  const expected={single:[782.3682717884328,0],pair:[1043.9023817443785,193.71757370054743],single_pf095:[760.4793766563189,0],pair_pf095:[995.5646944833552,189.20625337704428]};
  for(const [mode,values] of Object.entries(expected)){
    const r=core.verifyAC(data,mode);
    assert.ok(Math.abs(r.targetMW-values[0])<1e-7);
    assert.ok(Math.abs(r.helperMW-values[1])<1e-7);
    assert.ok(r.checks.balanceMaxPU<1e-6);
    assert.equal(r.checks.boundExcessMW,0);
    assert.equal(r.checks.voltageExcessPU,0);
    assert.equal(r.checks.apparentPowerExcessMVA,0);
    assert.equal(r.checks.negativeBranchLossMW,0);
    assert.equal(r.upperBoundMW,undefined); // Feasibility does not establish an AC optimum.
  }
});
function changedAC(mutator,mode='pair') {const d=clone();mutator(d);assert.throws(()=>core.verifyAC(d,mode),/Capacity verification:/);}
test('AC active and reactive generation cannot be altered without rechecking balance',()=>{
  changedAC(d=>{d.ac.cases.pair.pg[0]+=0.1;});
  changedAC(d=>{d.ac.cases.pair.qg[0]+=0.1;});
});
test('AC apparent-power and voltage limits remain binding',()=>{
  changedAC(d=>{d.model.branches.find(b=>b.id==='63').rate=1;});
  changedAC(d=>{d.ac.cases.pair.vm[0]=1.2;});
});
test('AC power factor and demand declarations cannot be changed to flatter the result',()=>{
  changedAC(d=>{d.ac.cases.pair_pf095.extras[0].q_mvar=0;},'pair_pf095');
  changedAC(d=>{d.ac.cases.pair.power_factor=0.95;});
  changedAC(d=>{d.ac.cases.pair.target_mw+=1;});
});
test('AC missing records, shunts and nonfinite data are rejected',()=>{
  changedAC(d=>{d.ac.cases.pair.vm.pop();});
  changedAC(d=>{d.model.shunts=[];});
  changedAC(d=>{d.model.branches[0].resistance=Infinity;});
  changedAC(d=>{d.ac.cases.pair.qg[0]=NaN;});
});
test('AC extra-load identities and reference cannot be spoofed',()=>{
  changedAC(d=>{d.ac.cases.pair.extras[1].bus=d.ac.cases.pair.extras[0].bus;});
  changedAC(d=>{d.ac.cases.pair.va=d.ac.cases.pair.va.map(x=>x+0.1);});
  assert.throws(()=>core.verifyAC(data,'relocation'),/unknown AC mode/);
});
