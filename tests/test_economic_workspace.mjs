import {compareRelease, RELEASE_PASSPORT_ROWS} from '../docs/research/frontier-omega-alpha/economic-return-core.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {inspectReturn,prepareReturnedProposal} from '../docs/research/frontier-omega-alpha/economic-workspace.mjs';
import {createDiscoveryOrigin,normalizeDiscoveryProposal,upsertDiscoveryProposal,createPortfolio,exportPortfolio,parsePortfolio,draftExperimentAcceptance} from '../docs/research/frontier-omega-alpha/opportunity-portfolio-core.mjs';
import {fingerprint} from '../docs/research/frontier-omega-alpha/outcome-receipt.mjs';
import {nativeDiscoveryBrief,nativeDiscoveryConnectionFailure,verifyNativeDiscoveryArtifact} from '../docs/research/frontier-omega-alpha/frontier-execution.mjs';
import {createHash,webcrypto} from 'node:crypto';

const proposal={
  title:'Construct a reusable, source-bound measurement',outcome:'Make a declared measurement attainable from authorized observations.',
  beneficiary:'A laboratory with a defined measurement requirement.',arrangement:'Combine a calibrated observation with a bounded executable reconstruction and independent checks.',
  constraint:'The available observation leaves some quantities underdetermined.',missingMeans:'A calibrated reconstruction interface.',
  productiveMeans:'An instrument, its source observations, and original checks.',capturePath:'Retain the method and pursue a voluntary deployment agreement.',
  frontierDependency:'A changed method may alter which requirements are attainable.',strongestAlternative:'Acquire another observation or use the strongest existing reconstruction package.',
  decisiveExperiment:'Compare both complete alternatives against frozen held-out cases.',acceptance:'Match every supplied case and report unsupported quantities.',
  nextPossibility:'Requalify the retained instrument for a different requirement.',exceptionalBecause:'The arrangement could make a formerly impractical measurement usable.',
  assumptions:['Calibration transfers to the selected scope.'],participants:[{role:'Laboratory',contribution:'Authorized observations',outsideOption:'Acquire an additional observation',reasonToJoin:'Investigate a lower-friction measurement path'}],
  limits:'The combined arrangement remains a hypothesis.',capabilities:['science','verification'],
  sources:[{url:'https://example.org/primary?v=2',title:'Primary capability',version:'v2',sha256:'a'.repeat(64),publishedAt:'2026-11-30'}],
};

test('structured returns preserve full arrangements, source metadata and decisive next action',async()=>{
  const raw=JSON.stringify({summary:'A proposed arrangement, not an observed advantage.',opportunities:[proposal],nextAction:'Acquire the authorized calibration fixture.'});
  const result=inspectReturn(raw),card=result.opportunities[0];
  assert.equal(result.opportunities.length,1);assert.equal(result.next,'Acquire the authorized calibration fixture.');assert.deepEqual(result.candidateIndices,[0]);
  assert.equal(card.hypothesis,proposal.outcome);assert.equal(card.productiveAsset,proposal.productiveMeans);
  for(const key of ['outcome','constraint','productiveMeans','capturePath','frontierDependency','strongestAlternative','decisiveExperiment','nextPossibility'])assert.equal(card[key],proposal[key]);
  for(const key of ['beneficiary','arrangement','missingMeans','acceptance','exceptionalBecause','assumptions','participants','limits'])assert.deepEqual(card.discovery[key],proposal[key]);
  assert.deepEqual(card.discovery.sourceReferences,proposal.sources);assert.deepEqual(card.sources,[proposal.sources[0].url]);
  const origin=await createDiscoveryOrigin(raw,{candidateIndex:result.candidateIndices[0]});
  const state=upsertDiscoveryProposal(createPortfolio(),card,{origin}),retained=state.opportunities[0];
  assert.deepEqual(retained.discovery,card.discovery);assert.deepEqual(retained.origin,origin);assert.equal(retained.evidenceKind,'hypothesis');
  assert.deepEqual(parsePortfolio(exportPortfolio(state)),state);
});

test('one fenced JSON return and a mission work fence preserve the same complete proposal',()=>{
  const fenced='Here is the proposed arrangement.\n\n```json\n'+JSON.stringify({opportunities:[proposal],nextAction:'Compare the complete alternatives.'},null,2)+'\n```\n\nThe proposal needs a test.';
  const direct=inspectReturn(fenced),nested=inspectReturn(JSON.stringify({work:fenced,verdict:'PASSED IN SCOPE'}));
  assert.deepEqual(direct.opportunities,nested.opportunities);assert.equal(direct.next,nested.next);
  assert.equal(direct.opportunities[0].discovery.acceptance,proposal.acceptance);
  assert.equal(direct.opportunities[0].evidenceKind,'hypothesis');
});

test('explicit retention hashes the actual supplying report and snapshots context before awaiting',async()=>{
  const missionId='01234567-89ab-4def-abcd-0123456789ab',raw=JSON.stringify({opportunities:[proposal]});
  const context={missionId,missionRevision:2,runId:missionId+':3',requestId:'b'.repeat(64),reportSha256:'f'.repeat(64)};
  const report={revision:2,runId:context.runId,requestId:context.requestId,work:'A short returned summary.',artifacts:[{kind:'assisted-original',content:raw}],sha256:'f'.repeat(64)};
  const snapshot=structuredClone(report),candidate=structuredClone(proposal);
  const pending=prepareReturnedProposal(raw,candidate,{originContext:context,originReport:report});
  report.work='Changed after the call.';context.runId=missionId+':99';candidate.outcome='Changed after the call.';
  const prepared=await pending;
  assert.equal(prepared.outcome,proposal.outcome);assert.equal(prepared.origin.runId,snapshot.runId);
  assert.equal(prepared.origin.reportSha256,await fingerprint(snapshot));assert.notEqual(prepared.origin.reportSha256,snapshot.sha256);
  const secondReport={...snapshot,work:'A separately returned report, with the same proposed text.'};
  const second=await prepareReturnedProposal(raw,proposal,{originContext:{missionId,missionRevision:2,runId:snapshot.runId,requestId:snapshot.requestId},originReport:secondReport});
  assert.notEqual(prepared.id,second.id,'same text in a different actual report keeps a distinct source identity');
  assert.equal((await prepareReturnedProposal(raw,proposal)).origin.reportSha256,null,'standalone pasted research does not invent a mission report');
  const validContext={missionId,missionRevision:2,runId:snapshot.runId,requestId:snapshot.requestId};
  await assert.rejects(prepareReturnedProposal(raw,proposal,{originContext:validContext,originReport:{...snapshot,runId:missionId+':4'}}),/REPORT_BINDING/);
  await assert.rejects(prepareReturnedProposal(raw,proposal,{originContext:validContext,originReport:{...snapshot,artifacts:[]}}),/REPORT_TEXT/);
  await assert.rejects(prepareReturnedProposal(raw,{...proposal,outcome:'An unrelated substituted claim.'}),/PROPOSAL_BINDING/);
  await assert.rejects(prepareReturnedProposal(raw,proposal,{candidateIndex:1}),/PROPOSAL_BINDING/);
});

test('model-declared victories, links, origins and ownership never become retained authority',()=>{
  const result=inspectReturn(JSON.stringify({opportunities:[{...proposal,id:'owned-asset',assetIds:['invented'],parentIds:['invented'],status:'retain',evidenceKind:'independent-review',origin:{verified:true},verdict:'PASSED IN SCOPE',profit:9000}]}));
  const card=result.opportunities[0];assert.equal(card.id,undefined);assert.equal(card.origin,undefined);assert.equal(card.verdict,undefined);
  assert.deepEqual(card.assetIds,[]);assert.deepEqual(card.parentIds,[]);assert.equal(card.evidenceKind,'hypothesis');assert.equal(card.status,'explore');
  assert.deepEqual(inspectReturn(JSON.stringify({opportunities:[{title:'Candidate',hypothesis:'Test a useful method.',verdict:'PASSED IN SCOPE'}]})).opportunities,
    [{title:'Candidate',hypothesis:'Test a useful method.',productiveAsset:''}]);
});

test('invalid complete proposals stay in the original response without becoming partial retained cards',()=>{
  const invalid=[{...proposal,sources:[{url:'javascript:alert(1)'}]},{...proposal,acceptance:{approved:true}},{...proposal,title:'x'.repeat(161)},null];
  const result=inspectReturn(JSON.stringify({opportunities:[...invalid,proposal]}));
  assert.equal(result.opportunities.length,1);assert.deepEqual(result.candidateIndices,[4]);assert.equal(result.issues.length,invalid.length);
  assert.equal(result.opportunities[0].title,proposal.title);
  assert.equal(inspectReturn(JSON.stringify({opportunities:[{...proposal,strongestAlternative:'x'.repeat(2401)}]})).opportunities.length,0,'oversized comparison is not silently truncated');
  assert.equal(inspectReturn(JSON.stringify({opportunities:{title:'Not an array'}})).opportunities.length,0);
  assert.throws(()=>normalizeDiscoveryProposal({title:'A real title',outcome:'An outcome',sources:[{url:'https://name:secret@example.org'}]}),/URL/);
});

test('ambiguous multiple structured returns need review and candidate bounds are visible',()=>{
  const block='```json\n'+JSON.stringify({opportunities:[proposal]})+'\n```';
  const ambiguous=inspectReturn(block+'\n'+block);
  assert.deepEqual(ambiguous.opportunities,[]);assert.equal(ambiguous.issues[0].reason,'AMBIGUOUS_STRUCTURED_RETURNS');
  const small={title:'A useful direction',outcome:'A possible useful outcome.'};
  const bounded=inspectReturn(JSON.stringify({opportunities:Array.from({length:17},()=>small)}));
  assert.equal(bounded.opportunities.length,16);assert.equal(bounded.issues[0].reason,'CANDIDATE_LIMIT');
});

test('ordinary prose remains research and UTF-8 resource limits do not manufacture discoveries',()=>{
  assert.equal(inspectReturn('Use the strongest existing method.').opportunities.length,0);
  assert.equal(inspectReturn('Use the strongest existing method.').capacity,null);
  assert.equal(inspectReturn(''),null);assert.equal(inspectReturn({opportunities:[proposal]}),null);
  assert.equal(inspectReturn('🧠'.repeat(8193)),null);
  assert.ok(inspectReturn('🧠'.repeat(8192)));
});

test('one complete unfenced opportunity packet after prose is recognized without promoting prose as evidence',()=>{
 const raw='Here is the returned work.\n'+JSON.stringify({summary:'Source reported.',opportunities:[proposal],nextAction:'Test it.'},null,2)+'\nEnd.';
 const result=inspectReturn(raw);assert.equal(result.opportunities[0].title,proposal.title);assert.equal(result.next,'Test it.');
 const bad=inspectReturn(JSON.stringify({opportunities:[{...proposal,capabilities:['software']}]}));
 assert.equal(bad.opportunities.length,0);assert.equal(bad.unretained[0].title,proposal.title);assert.ok(bad.issues[0].field.includes('capabilities'));
});
test('release passport rebases reported savings and applies both quality metrics',()=>{
 const result=compareRelease(RELEASE_PASSPORT_ROWS,0);
 assert.equal(result.testCount,3);assert.equal(result.adoption,'ABSTAIN');
 assert.equal(result.rows[0].baseline.name,'Jev');assert.equal(result.rows[0].incrementalSaving,30.769231);
 assert.equal(result.rows[2].selected.name,'AnyS1 cold');assert.equal(result.rows[2].secondaryDelta,-0.6);
 assert.equal(result.rows[5].disposition,'KEEP_INCUMBENT');
 const warm=result.rows.map(row=>row.warmVsCompiled);assert.equal(Math.min(...warm),28.571429);assert.equal(Math.max(...warm),43.181818);
 assert.equal(compareRelease(RELEASE_PASSPORT_ROWS,2).testCount,6);
 assert.throws(()=>compareRelease(RELEASE_PASSPORT_ROWS,-1),/RELEASE_INPUT/);
 const bad=structuredClone(RELEASE_PASSPORT_ROWS);bad[0].candidates[0].saving=101;assert.throws(()=>compareRelease(bad),/RELEASE_MEASUREMENT/);
});
test('release passport binds the compiled All-S2 quality floor across input orderings',()=>{
 const original=compareRelease(RELEASE_PASSPORT_ROWS,0);
 const reordered=structuredClone(RELEASE_PASSPORT_ROWS);
 for(const row of reordered){row.incumbents.reverse();row.candidates.reverse();}
 const result=compareRelease(reordered,0);
 for(let index=0;index<result.rows.length;index++){
  assert.equal(result.rows[index].reference.name,'All-S2');
  assert.equal(result.rows[index].selected.name,original.rows[index].selected.name);
  assert.equal(result.rows[index].incrementalSaving,original.rows[index].incrementalSaving);
 }
 reordered[2].incumbents=reordered[2].incumbents.filter(arm=>arm.name!=='All-S2');
 assert.throws(()=>compareRelease(reordered,0),/RELEASE_REFERENCE/);
});
test('experiment acceptance preserves member criteria and proposes power-work acceptance',()=>{
 assert.equal(draftExperimentAcceptance({discovery:{acceptance:'Exact agreed scope'}}),'Exact agreed scope');
 const o={id:'economy-flexible-compute',decisiveExperiment:'Replay a curtailment'};
 for(const lang of ['en','fr'])assert.ok(draftExperimentAcceptance(o,lang).length>100);
 assert.match(draftExperimentAcceptance(o),/curtailment and restart/);
 assert.equal(draftExperimentAcceptance({}), '');
 for(const lang of ['en','fr'])assert.equal(draftExperimentAcceptance({id:'custom-member-opportunity',decisiveExperiment:'A member-defined experiment'},lang),'','Unreviewed custom experiments must not acquire synthetic acceptance criteria on restore.');
});

test('native discovery delivers local artifact with exact run and byte binding',async()=>{
 const enc=new TextEncoder(),sha=value=>createHash('sha256').update(value).digest('hex');
 const brief='FRONTIER Ω — Discover the next productive possibility.\nConstruct at least three materially distinct candidates.';
 const ambition=nativeDiscoveryBrief(brief),id='wf_'+'a'.repeat(24),name='frontier-opportunities.txt';
 const raw=JSON.stringify({summary:'Hypotheses, not validation.',opportunities:[proposal],nextAction:'Compare the two arrangements.'});
 const record={kind:'document',sha256:sha(raw),bytes:enc.encode(raw).length};
 const result={id,status:'complete',worker_active:false,ambition,original_ambition:ambition,language:'en',artifacts:[{name,kind:'document',sha256:record.sha256}]};
 const archive={schema:'alpha-genesis-workflow-export/v1',state:{id,status:'complete',spec:{objective:ambition,local_only:true,mission:{language:'en',original_ambition:ambition}},artifacts:{[name]:record}},files:{[name]:raw}};
 const bytes=enc.encode(JSON.stringify(archive)),delivered=await verifyNativeDiscoveryArtifact(result,bytes,webcrypto);
 assert.equal(delivered.raw,raw);assert.equal(delivered.runId,id);assert.equal(delivered.artifactSha256,record.sha256);
 assert.equal(delivered.originContext.reportSha256,sha(bytes));
 const selected=inspectReturn(delivered.raw).opportunities[0];
 const retained=await prepareReturnedProposal(delivered.raw,selected,{originContext:delivered.originContext,candidateIndex:0});
 assert.equal(retained.origin.returnSha256,sha(raw));assert.equal(retained.origin.reportSha256,sha(bytes));
 assert.equal(retained.origin.nativeRunId,id);
 assert.equal(retained.evidenceKind,'hypothesis');
 const incomplete=structuredClone(archive);incomplete.state.spec.mission.native_discovery=1;
 await assert.rejects(verifyNativeDiscoveryArtifact(result,enc.encode(JSON.stringify(incomplete)),webcrypto),/NATIVE_DISCOVERY_FORMAT/);
 await assert.rejects(verifyNativeDiscoveryArtifact({...result,status:'exhausted'},bytes,webcrypto),/NATIVE_DISCOVERY_RUN/);
 await assert.rejects(verifyNativeDiscoveryArtifact({...result,worker_active:true},bytes,webcrypto),/NATIVE_DISCOVERY_RUN/);
 await assert.rejects(verifyNativeDiscoveryArtifact({...result,id:'wf_'+'b'.repeat(24)},bytes,webcrypto),/NATIVE_DISCOVERY_BINDING/);
 const remote=structuredClone(archive);remote.state.spec.local_only=false;
 await assert.rejects(verifyNativeDiscoveryArtifact(result,enc.encode(JSON.stringify(remote)),webcrypto),/NATIVE_DISCOVERY_BINDING/);
 const tampered=structuredClone(archive);tampered.files[name]=raw+' ';
 await assert.rejects(verifyNativeDiscoveryArtifact(result,enc.encode(JSON.stringify(tampered)),webcrypto),/NATIVE_DISCOVERY_DIGEST/);
 await assert.rejects(verifyNativeDiscoveryArtifact({...result,artifacts:[]},bytes,webcrypto),/NATIVE_DISCOVERY_ARTIFACT/);
 assert.throws(()=>nativeDiscoveryBrief(ambition),/NATIVE_DISCOVERY_BRIEF/);
 assert.throws(()=>nativeDiscoveryBrief('Ordinary mission'),/NATIVE_DISCOVERY_BRIEF/);
 assert.throws(()=>nativeDiscoveryBrief(brief+'x'.repeat(25000)),/NATIVE_DISCOVERY_BRIEF_SIZE/);
});

test('structured discovery without narrative never displays serialized JSON in the lead',()=>{
  const raw=JSON.stringify({opportunities:[proposal],nextAction:'Test a true held-out case.'});
  const value=inspectReturn(raw);
  assert.equal(value.opportunities.length,1);
  assert.equal(value.lead,'');
  assert.equal(value.title,proposal.title);
  assert.equal(value.next,'Test a true held-out case.');
  const missing=inspectReturn(JSON.stringify({opportunities:[{...proposal,acceptance:{not:'text'}}]}));
  assert.equal(missing.opportunities.length,0);assert.equal(missing.unretained.length,1);
  assert.equal(missing.lead,'');
});
test('native discovery brief instructs exact bounded document delivery in both languages',()=>{
  for(const [lang,prefix] of [['en','FRONTIER Ω — Discover the next productive possibility.\nConstruct at least three materially distinct candidates.'],['fr','FRONTIER Ω — Découvrir la prochaine possibilité productive.\nConstruis au moins trois pistes matériellement différentes.']]){
    const brief=nativeDiscoveryBrief(prefix,lang);
    assert.match(brief,/write_document/);
    assert.match(brief,/frontier-opportunities\.txt/);
    assert.match(brief,/opportunities/);
    assert.match(brief,/nextAction/);
    assert.match(brief,/strongestAlternative/);
    assert.match(brief,/FRONTIER_NATIVE_DISCOVERY_ARTIFACT_V1/);
    assert.ok(new TextEncoder().encode(brief).length<=24576);
  }
});

test('paused local discovery gives recovery instructions in both languages',()=>{
  const ambition=nativeDiscoveryBrief('FRONTIER Ω — Discover the next productive possibility.\nConstruct at least three materially distinct candidates.');
  const result={ambition,status:'paused',events:[{kind:'model_error',code:'PROVIDER_CONNECTION'}]};
  const english=nativeDiscoveryConnectionFailure(result,'en');
  assert.match(english.status,/complete response from the local model.*saved/u);
  assert.match(english.nextAction,/local model is still running.*resume/u);
  const french=nativeDiscoveryConnectionFailure(result,'fr');
  assert.match(french.status,/réponse complète du modèle local.*sauvegardée/u);
  assert.match(french.nextAction,/modèle local est toujours actif.*reprenez/u);
  assert.equal(nativeDiscoveryConnectionFailure({...result,status:'running'}),undefined);
  assert.equal(nativeDiscoveryConnectionFailure({...result,ambition:'An unrelated local mission'}),undefined);
  assert.equal(nativeDiscoveryConnectionFailure({...result,events:[...result.events,{kind:'paused'}]}),undefined);
});


test('native shortlist preserves exact selected public observations and focus without conflicting rich-output instructions',()=>{
  const context={scope:'focus',focusOpportunityId:'economy-flexible-compute',opportunities:[],retainedMeans:[],
    sourceContext:[{id:'reviewed-source-1',url:'https://example.org/paper/v2',version:'v2',observation:'Test the actual bytes, not a title.'}],
    sourceCoverage:{selectedCount:1},priorJudgments:[{decision:'unresolved',reason:'No accepted proof yet.'}]};
  const lead='FRONTIER Ω — Discover the next productive possibility.\nConstruct at least three materially distinct candidates.\nRich manual import contract: every field required, enormous long-form JSON.';
  const original=lead+'\n\n'+JSON.stringify(context,null,2);
  const native=nativeDiscoveryBrief(original,'en');
  assert.equal(native.startsWith('FRONTIER Ω — Discover the next productive possibility.'),true);
  assert.ok(native.includes('write_document'));
  assert.ok(native.includes('2,500 bytes'));
  assert.ok(!native.includes('Rich manual import contract'));
  const exact=native.slice(native.indexOf('\n\n{\n')+2);
  assert.equal(exact,JSON.stringify(context,null,2),'Selected source evidence is not shortened or silently omitted');
  assert.deepEqual(JSON.parse(exact),context);
  assert.throws(()=>nativeDiscoveryBrief(lead+'\n\n{invalid json'),/NATIVE_DISCOVERY_CONTEXT/);
  assert.throws(()=>nativeDiscoveryBrief(lead+'\n\n'+JSON.stringify({scope:'focus',sourceContext:[]})),/NATIVE_DISCOVERY_CONTEXT/);
});
