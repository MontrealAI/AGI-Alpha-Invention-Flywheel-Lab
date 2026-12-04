// SPDX-License-Identifier: Apache-2.0
const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const vm=require('node:vm');
const F=require('../app/asset-factory-core.js');
const close=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} != ${b}`);
const probe={width:600,height:400,depth:300,thickness:18,quantity:3,wastePercent:10,cutSpeedMmPerMinute:5000,assemblyMinutesPerUnit:12,setupMinutesPerBatch:8};
const order=(r,id,quantity,dueDay)=>({id,recipeId:r.id,quantity,dueDay});

test('six panels exactly fill the rectangular shell without overlap',()=>{
  const {recipe:r,totals}=F.generateEnclosure(probe);
  const volume=r.panels.reduce((sum,p)=>sum+p.sizeMm.reduce((a,b)=>a*b,1),0);
  close(volume,600*400*300-(600-36)*(400-36)*(300-36));
  close(r.material.netAreaM2PerUnit,0.988992);
  close(r.operations.cutLengthMmPerUnit,9968);
  close(totals.plannedMaterialM2,3.2636736);
  for(let a=0;a<r.panels.length;a++) for(let b=a+1;b<r.panels.length;b++) {
    const p=r.panels[a],q=r.panels[b];
    const overlap=p.originMm.map((x,i)=>Math.max(0,Math.min(x+p.sizeMm[i],q.originMm[i]+q.sizeMm[i])-Math.max(x,q.originMm[i]))).reduce((x,y)=>x*y,1);
    close(overlap,0);
  }
});

test('quantity scales product resources while setup remains once per batch',()=>{
  const one=F.generateEnclosure({...probe,quantity:1}),three=F.generateEnclosure(probe);
  assert.equal(one.recipe.id,three.recipe.id);
  close(three.totals.cuttingMinutes,13.9808);close(three.totals.assemblyMinutes,36);
  close(three.totals.cuttingMinutes-8,3*(one.totals.cuttingMinutes-8));
  close(three.totals.netAreaM2,one.totals.netAreaM2*3);
  assert.equal(three.bom.length,6);assert.ok(three.bom.every(p=>p.quantity===3));
  assert.notEqual(F.generateEnclosure({...probe,thickness:20}).recipe.id,three.recipe.id);
});

test('recipe hashes match standard SHA-256 and imports recompute productive fields',()=>{
  for(const s of ['', 'abc','FRONTIER Ω ♾️']) assert.equal(F.sha256(s),crypto.createHash('sha256').update(s).digest('hex'));
  const r=F.generateEnclosure(probe).recipe;
  assert.deepEqual(F.importRecipe(JSON.stringify(r)),r);
  for(const mutate of [x=>x.operations.cuttingMinutesPerUnit=0,x=>x.panels[0].widthMm++,x=>x.material.plannedAreaM2PerUnit=0,x=>x.spec.thickness++,x=>x.sha256='0'.repeat(64)]){
    const changed=JSON.parse(JSON.stringify(r));mutate(changed);assert.throws(()=>F.importRecipe(changed));
  }
});

test('invalid dimensions and resource quantities cannot enter recipes or orders',()=>{
  for(const patch of [{width:36},{height:0},{depth:NaN},{thickness:Infinity},{quantity:1.5},{quantity:-1},{cutSpeedMmPerMinute:0},{wastePercent:-1},{materialPricePerM2:NaN}]) assert.throws(()=>F.generateEnclosure({...probe,...patch}));
  const r=F.generateEnclosure(probe).recipe;
  assert.throws(()=>F.scheduleOrders([r],[order(r,'x',0,1)]));
  assert.throws(()=>F.scheduleOrders([r],[order(r,'x',1,1)],{workdayMinutes:60,cuttingMinutesPerDay:61}));
  assert.throws(()=>F.scheduleOrders([r],[{id:'x',recipeId:'absent',quantity:1,dueDay:1}]));
});

test('cross-day cutting and assembly obey the same actual work clock',()=>{
  const r=F.generateEnclosure(probe).recipe;
  const p=F.scheduleOrders([r],[order(r,'frozen',3,2)],{cuttingMinutesPerDay:10,assemblyMinutesPerDay:480,workdayMinutes:480,horizonDays:4,materialAvailableM2:100});
  close(p.orders[0].completionMinute,519.9808);assert.equal(p.orders[0].status,'on_time');
  close(p.days[0].cuttingMinutes,10);close(p.days[1].cuttingMinutes,3.9808);
  const assembly=p.segments.find(x=>x.resource==='assembly');close(assembly.startMinute,3.9808);
});

test('multiple orders preserve dependencies and daily resource capacity',()=>{
  const r=F.generateEnclosure().recipe;
  const p=F.scheduleOrders([r],[order(r,'C',8,3),order(r,'A',4,1),order(r,'B',6,2)],F.DEFAULT_CAPACITIES);
  assert.deepEqual(p.orders.map(x=>x.id),['A','B','C']);assert.equal(p.summary.bottleneck,'assembly');
  for(const day of p.days) for(const resource of ['cutting','assembly']){
    assert.ok(day[resource+'Minutes']<=p.capacities[resource+'MinutesPerDay']+1e-8);
    const blocks=day.segments.filter(x=>x.resource===resource).sort((a,b)=>a.startMinute-b.startMinute);
    for(let i=0;i<blocks.length;i++){assert.ok(blocks[i].endMinute<=p.capacities[resource+'MinutesPerDay']+1e-8);if(i)assert.ok(blocks[i].startMinute>=blocks[i-1].endMinute-1e-8);}
  }
  for(const o of p.orders){const blocks=p.segments.filter(x=>x.orderId===o.id),cut=blocks.filter(x=>x.resource==='cutting'),assembly=blocks.filter(x=>x.resource==='assembly');const end=Math.max(...cut.map(x=>(x.day-1)*480+x.endMinute));assert.ok(Math.min(...assembly.map(x=>(x.day-1)*480+x.startMinute))>=end-1e-8);}
});

test('material stock is not counted again for each blocked order',()=>{
  const r=F.generateEnclosure(probe).recipe;
  const p=F.scheduleOrders([r],[order(r,'one',1,1),order(r,'two',1,2)],{materialAvailableM2:0.5});
  close(p.summary.materialRequiredM2,2.1757824);close(p.summary.materialShortageM2,1.6757824);
  assert.equal(p.summary.completedOrders,0);assert.equal(p.segments.length,0);assert.equal(p.summary.bottleneck,'material');
});

test('zero capacity and finite horizon report unfinished operations promptly',()=>{
  const r=F.generateEnclosure(probe).recipe;
  const cut=F.scheduleOrders([r],[order(r,'x',3,1)],{cuttingMinutesPerDay:0});
  assert.equal(cut.orders[0].status,'cutting_capacity_zero');assert.equal(cut.segments.length,0);
  const assembly=F.scheduleOrders([r],[order(r,'x',3,1)],{assemblyMinutesPerDay:0});
  assert.equal(assembly.orders[0].status,'assembly_capacity_zero');assert.equal(assembly.orders[0].completionDay,null);
  const horizon=F.scheduleOrders([r],[order(r,'x',3,1)],{cuttingMinutesPerDay:10,horizonDays:1});
  assert.equal(horizon.orders[0].status,'horizon_exceeded');close(horizon.orders[0].remainingCuttingMinutes,3.9808);assert.ok(horizon.segments.every(x=>x.resource==='cutting'));
});

test('capacity comparison holds recipes/orders/policy constant',()=>{
  const r=F.generateEnclosure().recipe,orders=[order(r,'A',4,1),order(r,'B',6,2),order(r,'C',8,3)];
  const comparison=F.compareCapacity([r],orders,F.DEFAULT_CAPACITIES,{assemblyMinutesPerDay:240});
  assert.equal(comparison.before.summary.makespanDays,5);assert.ok(comparison.after.summary.makespanDays<5);assert.ok(comparison.change.onTimeOrders>0);
  assert.equal(comparison.before.summary.totalCuttingMinutes,comparison.after.summary.totalCuttingMinutes);
});

test('OBJ contains six closed panel meshes with external dimensions in metres',()=>{
  const r=F.generateEnclosure(probe).recipe,text=F.enclosureObj(r),vertices=text.split('\n').filter(x=>x.startsWith('v ')).map(x=>x.split(' ').slice(1).map(Number));
  assert.equal(vertices.length,48);assert.equal(text.split('\n').filter(x=>x.startsWith('f ')).length,36);
  for(const [axis,maximum] of [[0,0.6],[1,0.3],[2,0.4]]){close(Math.min(...vertices.map(v=>v[axis])),0);close(Math.max(...vertices.map(v=>v[axis])),maximum);}
});

test('both standalone apps embed executable core without external scripts or injection',()=>{
  const r=F.generateEnclosure(probe).recipe;
  for(const [kind,config] of [['enclosure',{input:probe}],['planner',{recipes:[r],orders:[order(r,'</script><script>globalThis.injected=1</script>',1,1)]}]]){
    const html=F.exportProductHtml(kind,config);assert.equal((html.match(/<script>/g)||[]).length,1);assert.equal((html.match(/<\/script>/g)||[]).length,1);assert.doesNotMatch(html,/<script[^>]+src=/);
    const script=html.match(/<script>([\s\S]*)<\/script>/)[1];assert.doesNotThrow(()=>new vm.Script(script));assert.doesNotMatch(html,/<script>globalThis.injected/);
  }
  const exported=vm.runInNewContext(F.coreSource(),{TextEncoder});
  assert.equal(exported.sha256('abc'),F.sha256('abc'));assert.equal(exported.generateEnclosure().recipe.sha256,F.generateEnclosure().recipe.sha256);
});
