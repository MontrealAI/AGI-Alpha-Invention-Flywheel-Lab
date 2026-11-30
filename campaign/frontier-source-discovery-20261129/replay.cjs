/* SPDX-License-Identifier: Apache-2.0 */
// Reuse the released constructor/checker; do not introduce another solver.
// node campaign/frontier-source-discovery-20261129/replay.cjs [OUTPUT_JSON]
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const read=rel=>fs.readFileSync(path.join(root,rel));
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const protocolPath='campaign/frontier-source-discovery-20261129/PROTOCOL.json';
const protocol=JSON.parse(read(protocolPath));
const lab='docs/research/frontier-omega-alpha/economic-lab/';
const api=require(path.join(root,lab,'connection-discovery-core.js'));
const data=require(path.join(root,lab,'connection-discovery-data.js'));
const grid=require(path.join(root,lab,'capacity-genesis-data.js'));
const referencePath=protocol.comparator.path;
const reference=JSON.parse(read(referencePath));
const command=['node','campaign/frontier-source-discovery-20261129/replay.cjs',...process.argv.slice(2)].join(' ');
(async()=>{
  const offer=await api.openOffer(data.offer_text);
  assert.equal(hash(data.offer_text),reference.offer_sha256);
  assert.equal(api.sourceSha256,reference.source_sha256);
  const records=[];
  for(const target_mw of protocol.targetMW)for(const allowed_modes of protocol.permissionArms){
    const request={target_mw,allowed_modes:[...allowed_modes]};
    const baseline=reference.request_checks.find(row=>row.target_mw===target_mw&&JSON.stringify(row.allowed_modes)===JSON.stringify(allowed_modes));
    assert.ok(baseline,'No independent reference for the registered request.');
    const choice=api.construct(offer,request);
    assert.equal(choice.status,baseline.choice.status);
    let verification=null;
    if(choice.status==='constructed-dc-research'){
      assert.equal(choice.mode,baseline.choice.mode);
      assert.ok(Math.abs(choice.helper_mw-baseline.choice.helper_mw)<1e-6);
      verification=await api.verifyConstruction(offer,choice,data.witness_text,grid,request);
      assert.equal(verification.status,'verified-dc-research');
    }
    records.push({request,choice,verification,fullInformationReference:baseline.full_information.map(row=>({mode:row.mode,feasible:row.feasible,...(row.demand_mw?{demand_mw:row.demand_mw}:{})})),matchesRetainedIndependentComparison:true});
  }
  const request={target_mw:1000,allowed_modes:['original','switch-63']};
  const altered=api.construct(offer,request);altered.target_mw=1001;
  await assert.rejects(api.verifyConstruction(offer,altered,data.witness_text,grid,request));
  const dependencies=[protocolPath,'campaign/frontier-source-discovery-20261129/replay.cjs',referencePath,lab+'connection-discovery-core.js',lab+'connection-discovery-data.js',lab+'capacity-genesis-data.js'];
  const result={schema:'frontier/source-discovery-example-replay-v1',gridInstrumentSourceCommit:protocol.gridInstrumentSourceCommit,
    command,commandSha256:hash(command),runtime:process.version,
    dependenciesSha256:Object.fromEntries(dependencies.map(rel=>[rel,hash(read(rel))])),
    sourceSha256:api.sourceSha256,offerSha256:hash(data.offer_text),offerBytes:Buffer.byteLength(data.offer_text),witnessSha256:hash(data.witness_text),
    records,counts:{requests:records.length,verifiedDispatches:records.filter(row=>row.verification).length,refusals:records.filter(row=>!row.verification).length},
    alteredTargetRejected:true,
    comparison:'All registered choices match the retained independently executed full-information LP results. The LP was not rerun by this command.',
    verdict:'PASS existing source-bound instrument replay; proposed temporal completion connector NOT TESTED.',
    scope:protocol.executedScope,costScope:protocol.costScope,
    lesson:'A permission change can remove the companion requirement. A static power-capacity result still supplies no deadline-completion promise; qualify temporal capacity and recovery demand before reuse for that outcome.'};
  const json=JSON.stringify(result,null,2)+'\n';
  if(process.argv[2])fs.writeFileSync(path.resolve(process.argv[2]),json);
  else process.stdout.write(json);
})().catch(error=>{console.error(error);process.exitCode=1;});
