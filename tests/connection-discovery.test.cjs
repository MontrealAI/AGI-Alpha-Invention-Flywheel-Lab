// SPDX-License-Identifier: Apache-2.0
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=path.join(__dirname,'../docs/research/frontier-omega-alpha/economic-lab');
const api=require(path.join(base,'connection-discovery-core.js'));
const data=require(path.join(base,'connection-discovery-data.js'));
const model=require(path.join(base,'capacity-genesis-data.js'));
const receipt=JSON.parse(fs.readFileSync(path.join(__dirname,'../campaign/connection-discovery-20261129/RESULT.json'),'utf8'));
const ready=api.openOffer(data.offer_text);
const copy=x=>JSON.parse(JSON.stringify(x));

test('released compact offer agrees with all nine full-information scientific control arms',async()=>{
  const offer=await ready;
  for(const arm of receipt.use_cases){
    const request={target_mw:arm.choice.target_mw,allowed_modes:arm.allowed_modes};
    const choice=api.construct(offer,request);
    assert.equal(choice.status,arm.choice.status);
    if(choice.status==='constructed-dc-research'){
      assert.equal(choice.mode,arm.choice.mode);
      assert.ok(Math.abs(choice.helper_mw-arm.choice.helper_mw)<1e-7);
      const checked=await api.verifyConstruction(offer,choice,data.witness_text,model,request);
      assert.equal(checked.status,'verified-dc-research');
      assert.ok(Math.abs(checked.target_mw-request.target_mw)<1e-7);
      assert.ok(checked.checks.max_balance_mw<1e-5);
    }
  }
});
test('fixed-site construction replaces an unnecessary companion when switching is explicitly allowed',async()=>{
  const offer=await ready;
  const original=api.construct(offer,{target_mw:1000,allowed_modes:['original']});
  assert.ok(Math.abs(original.helper_mw-156.09235028815)<1e-7);
  const switched=api.construct(offer,{target_mw:1000,allowed_modes:['original','switch-63']});
  assert.equal(switched.mode,'switch-63');assert.equal(switched.helper_mw,0);
  assert.deepEqual(offer.modes.find(m=>m.id==='switch-63').removed_branches,[63]);
});
test('offers retain mode scope and refuse unsupported amounts',async()=>{
  const offer=await ready;
  assert.equal(api.construct(offer,{target_mw:1150,allowed_modes:['original']}).status,'no-offered-construction');
  assert.equal(api.construct(offer,{target_mw:1250,allowed_modes:['original','switch-63']}).status,'no-offered-construction');
  assert.equal(api.construct(offer,{target_mw:1250,allowed_modes:['original','switch-63','relocate-20']}).mode,'relocate-20');
  assert.equal(api.construct(offer,{target_mw:2000,allowed_modes:['original','switch-63','relocate-20']}).status,'no-offered-construction');
});
test('input amounts and permission sets fail closed',async()=>{
  const offer=await ready;
  for(const amount of [true,false,NaN,Infinity,-Infinity,'1000','',null,undefined,-1,-0])
    assert.throws(()=>api.construct(offer,{target_mw:amount,allowed_modes:['original']}));
  for(const modes of [[],['original','original'],['missing'],['original',null],'original',null])
    assert.throws(()=>api.construct(offer,{target_mw:1000,allowed_modes:modes}));
  assert.throws(()=>api.construct(copy(offer),{target_mw:1000,allowed_modes:['original']}));
});
test('offer is immutable and altered or stale text cannot be opened',async()=>{
  const offer=await ready;
  assert.ok(Object.isFrozen(offer));assert.ok(Object.isFrozen(offer.modes[0].vertices[0].demand_mw));
  assert.throws(()=>{offer.modes[0].vertices[0].demand_mw[0]=2000;});
  await assert.rejects(api.openOffer(data.offer_text+' '),/does not match/);
  const altered=JSON.parse(data.offer_text);altered.source_sha256='0'.repeat(64);
  await assert.rejects(api.openOffer(JSON.stringify(altered)),/does not match/);
});
test('zero-load witness cannot be substituted for the requested 1000MW dispatch',async()=>{
  const offer=await ready,request={target_mw:1000,allowed_modes:['original','switch-63']};
  const choice=api.construct(offer,request);
  choice.weights=[{vertex:'switch-63:0',weight:1}];
  await assert.rejects(api.verifyConstruction(offer,choice,data.witness_text,model,request),/does not deliver/);
});
test('weights cannot mix modes, extrapolate, omit mass, duplicate vertices or contain nonfinite values',async()=>{
  const offer=await ready,request={target_mw:1000,allowed_modes:['original','switch-63']};
  for(const weights of [
    [{vertex:'original:4',weight:1}],
    [{vertex:'switch-63:0',weight:-0.1},{vertex:'switch-63:1',weight:1.1}],
    [{vertex:'switch-63:0',weight:0.9}],
    [{vertex:'switch-63:0',weight:0.5},{vertex:'switch-63:0',weight:0.5}],
    [{vertex:'switch-63:0',weight:NaN}],
    [{vertex:'switch-63:0',weight:Infinity}],
    [{vertex:'switch-63:0',weight:true}],
    [{vertex:'switch-63:0',weight:-0}],
    []
  ]){
    const choice=api.construct(offer,request);choice.weights=weights;
    await assert.rejects(api.verifyConstruction(offer,choice,data.witness_text,model,request));
  }
});
test('verification binds requested amount, permitted mode, full model and operator witness bytes',async()=>{
  const offer=await ready,request={target_mw:1000,allowed_modes:['original','switch-63']};
  const choice=api.construct(offer,request);
  await assert.rejects(api.verifyConstruction(offer,choice,data.witness_text,model,{...request,target_mw:999}));
  await assert.rejects(api.verifyConstruction(offer,choice,data.witness_text,model,{...request,allowed_modes:['original']}));
  await assert.rejects(api.verifyConstruction(offer,choice,data.witness_text+' ',model,request),/witnesses do not match/);
  for(const mutate of [
    x=>{x.base_mva=101;},
    x=>{x.source.sha256='0'.repeat(64);},
    x=>{x.model.branches.find(b=>b.id==='63').rate*=2;},
    x=>{x.model.load_pu[5]=NaN;},
    x=>{x.model.generators[2].pmax=Infinity;}
  ]){
    const changed=copy(model);mutate(changed);
    await assert.rejects(api.verifyConstruction(offer,choice,data.witness_text,changed,request));
  }
});
test('membership handles actual mode polygons, not their cross-mode convex hull',async()=>{
  const offer=await ready;
  assert.equal(api.membership(offer,'original',1000,0),false);
  assert.equal(api.membership(offer,'switch-63',1000,0),true);
  assert.equal(api.membership(offer,'relocate-20',1250,0),true);
  assert.equal(api.membership(offer,'switch-63',1250,0),false);
  assert.throws(()=>api.membership(offer,'unknown',1000,0));
  assert.throws(()=>api.membership(offer,'original',1000,NaN));
});
test('asynchronous hashes cannot race caller edits into unauthorized modes or altered models',async()=>{
  const offer=await ready,request={target_mw:1000,allowed_modes:['original','switch-63']};
  const choice=api.construct(offer,request),grid=copy(model);
  const pending=api.verifyConstruction(offer,choice,data.witness_text,grid,request);
  Object.assign(choice,api.construct(offer,{target_mw:1000,allowed_modes:['relocate-20']}));
  request.target_mw=1250;request.allowed_modes.splice(0,2,'relocate-20');
  grid.base_mva=500;grid.model.branches[0].rate=0;grid.model.generators[0].pmax=NaN;
  const checked=await pending;
  assert.equal(checked.status,'verified-dc-research');assert.equal(checked.mode,'switch-63');
  assert.ok(Math.abs(checked.target_mw-1000)<1e-7);
  assert.equal(checked.source_sha256,api.sourceSha256);
});
