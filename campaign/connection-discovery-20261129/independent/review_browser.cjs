// Independent release-bound browser replay: no producer solver imports.
// Usage: node review_browser.cjs SOURCE_JSON SITE_LAB_DIR PYTHON_REVIEW_JSON OUTPUT_JSON
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [sourcePath,subject,pythonReviewPath,outputPath]=process.argv.slice(2);
if(!outputPath)throw Error('Provide source, site lab directory, independent Python receipt, output.');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const expected='d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410';
const nativeBytes=fs.readFileSync(sourcePath),source=JSON.parse(nativeBytes),rawHash=hash(nativeBytes);assert.equal(rawHash,expected);
const api=require(path.resolve(subject,'connection-discovery-core.js')),data=require(path.resolve(subject,'connection-discovery-data.js')),grid=require(path.resolve(subject,'capacity-genesis-data.js'));
const model=grid.model,review=JSON.parse(fs.readFileSync(pythonReviewPath,'utf8'));
assert.equal(grid.source.sha256,expected);assert.equal(grid.base_mva,source.baseMVA);
function sameIds(actual,expectedIds){assert.deepEqual(actual.map(x=>x.id).sort(),expectedIds.sort());}
sameIds(model.buses,Object.keys(source.bus));
sameIds(model.branches,Object.entries(source.branch).filter(([k,x])=>x.br_status).map(([k])=>k));
sameIds(model.generators,Object.entries(source.gen).filter(([k,x])=>x.gen_status).map(([k])=>k));
sameIds(model.shunts,Object.entries(source.shunt).filter(([k,x])=>x.status).map(([k])=>k));
for(const b of model.buses){const native=source.bus[b.id];for(const field of ['base_kv','vmin','vmax'])assert.equal(b[field],native[field]);assert.equal(b.reference,native.bus_type===3);}
for(const b of model.branches){const native=source.branch[b.id];assert.equal(b.from,String(native.f_bus));assert.equal(b.to,String(native.t_bus));for(const [k,v]of Object.entries({reactance:'br_x',resistance:'br_r',g_fr:'g_fr',g_to:'g_to',b_fr:'b_fr',b_to:'b_to',tap:'tap',shift:'shift',rate:'rate_a',angle_min:'angmin',angle_max:'angmax'}))assert.equal(b[k],native[v]);}
for(const g of model.generators){const native=source.gen[g.id];assert.equal(g.bus,String(native.gen_bus));for(const k of ['pmin','pmax','qmin','qmax'])assert.equal(g[k],native[k]);}
for(const s of model.shunts){const native=source.shunt[s.id];assert.equal(s.bus,String(native.shunt_bus));assert.equal(s.conductance,native.gs);assert.equal(s.susceptance,native.bs);}
for(const [i,b]of model.buses.entries()){for(const [target,field]of [['load_pu','pd'],['load_q_pu','qd']]){const v=Object.values(source.load).filter(x=>x.status&&String(x.load_bus)===b.id).reduce((total,x)=>total+x[field],0);assert.equal(model[target][i],v);}}
(async()=>{
 const offer=await api.openOffer(data.offer_text);let cases=0,replays=0;
 for(const arm of review.request_checks){
  const request={target_mw:arm.target_mw,allowed_modes:arm.allowed_modes},choice=api.construct(offer,request);
  assert.equal(choice.status,arm.choice.status);
  if(choice.status==='constructed-dc-research'){
   assert.equal(choice.mode,arm.choice.mode);assert.ok(Math.abs(choice.helper_mw-arm.choice.helper_mw)<1e-7);
   const checked=await api.verifyConstruction(offer,choice,data.witness_text,grid,request);
   assert.equal(checked.status,'verified-dc-research');assert.ok(Math.abs(checked.target_mw-request.target_mw)<1e-7);replays++;
  }
  cases++;
 }
 const request={target_mw:1000,allowed_modes:['original','switch-63']},alteredGrid=structuredClone(grid),choice=api.construct(offer,request);
 const pending=api.verifyConstruction(offer,choice,data.witness_text,alteredGrid,request);
 Object.assign(choice,api.construct(offer,{target_mw:1000,allowed_modes:['relocate-20']}));
 request.target_mw=1250;request.allowed_modes=['relocate-20'];alteredGrid.source.sha256='0'.repeat(64);alteredGrid.model.generators[0].pmax=1e6;
 const protectedReceipt=await pending;
 assert.equal(protectedReceipt.mode,'switch-63');assert.equal(protectedReceipt.target_mw,1000);assert.equal(protectedReceipt.source_sha256,expected);
 const files=['connection-discovery-core.js','connection-discovery-data.js','capacity-genesis-data.js'];
 const codeHashes=Object.fromEntries(files.map(f=>[f,hash(fs.readFileSync(path.join(subject,f)))]));
 const root=path.resolve(subject,'../../../..'),testFile=path.join(root,'tests/connection-discovery.test.cjs');
 codeHashes['tests/connection-discovery.test.cjs']=hash(fs.readFileSync(testFile));
 const result={schema:'frontier/independent-browser-connection-review/v1',source_sha256:expected,offer_sha256:hash(data.offer_text),witness_sha256:hash(data.witness_text),reviewed_files_sha256:codeHashes,
  independent_python_receipt_sha256:hash(fs.readFileSync(pythonReviewPath)),source_model_match:{buses:model.buses.length,branches:model.branches.length,generators:model.generators.length,shunts:model.shunts.length,exact_native_fields:true,baseline_p_q_loads:true},
  request_mode_comparisons:cases,feasible_dispatch_replays:replays,
  asynchronous_mutation:{attempted:['disallowed relocation choice','1250 MW request','new permission set','different source identity','relaxed generator bound'],verdict:'PASS immutable input snapshot preserves original switch-63,1000 MW and exact source',receipt:protectedReceipt},
  verdict:'PASS final browser core and exact raw-source model within the retained linear-DC research scope.',
  limits:'Numerical source-bound model replay. No AC interpolation, real operating authority, privacy proof, field capacity, market value, or algorithmic novelty established.'};
 fs.writeFileSync(outputPath,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
