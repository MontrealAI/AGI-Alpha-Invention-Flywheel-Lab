/* Replay the valueless usage and fungible-lot commerce campaign archives against installed native software. */
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {promisify} from 'node:util';
import {createOmegaWorkbench} from './omega-workbench.mjs';

const [mode,...paths]=process.argv.slice(2);
assert.ok(['usage','lot'].includes(mode) && paths.length===3,
  'Supply usage or lot, the campaign archive, installed native verifier, and the trusted terminal pins.');
const [history,executable,pinnedHead]=paths.map(path=>resolve(path));
const run=promisify(execFile);
const scratch=await mkdtemp(join(tmpdir(),'frontier-service-replay-'));
const subject='eip155:1:0x'+'ab'.repeat(20); // Controlled membership fixture.
const fields = text => JSON.parse(text, (_key,value,context)=>{
  if (typeof value === 'number') {
    assert.ok(Number.isSafeInteger(value) && String(value)===context.source,'This campaign expects small canonical fixture integers');
  }
  return value;
});
const read=async path=>fields(await readFile(path,'utf8'));
const put=(path,value)=>writeFile(path,JSON.stringify(value),{mode:0o600});
const archive=name=>read(join(history,name));
const block=async height=>(await archive(`seals/${String(height).padStart(8,'0')}.json`)).native_block.body;
const receipts=[];
const staleUsage=[];
try {
  const genesis=await archive('genesis.json');
  assert.ok(!Object.hasOwn(genesis,'financial_authority'));
  const final=await read(pinnedHead);
  const proof=await archive('asset-proof.json');
  const contract=String(proof.contract);
  const input=join(scratch,'proof.json');
  await put(input,{expected_contract:proof.contract,account:'worker-0',proof});
  await run(executable,['verify','--input',input,'--pins',pinnedHead,'--history',history],{maxBuffer:1024*1024});
  const catalogue=join(scratch,'catalogue.json');
  await put(catalogue,[{contract:proof.contract,description:proof.description}]);
  const pins=join(scratch,'cursor.json');
  const different='0'.repeat(96)+':'+'1'.repeat(96);
  const overlappingJob=mode==='usage' ? (await archive('overlap-receipt.json')).identity : null;
  const paid=mode==='lot' ? (await archive('paid-proof.json')).packet : null;
  const actions={job_submit:'submit',job_accept:'accept',job_review:'review',job_settle:'settle',job_cancel:'cancel'};
  for (let height=2; height<=final.height; height++) {
    const head=await block(height);
    assert.equal(head.transactions.length,1);
    const tx=head.transactions[0].body;
    const action=tx.payload.action;
    const job=tx.payload.input.job;
    if (paid && action==='omega_buy_licence' && tx.nonce!==paid.body.nonce) continue;
    if (!(action==='omega_buy_licence' || action==='omega_meter_operate' || (actions[action] && job?.startsWith('omega-')))) continue;
    const before=await block(height-1);
    await put(pins,{chain_id:final.chain_id,height:height-1,root:before.state_root,tip:head.parent_hash});
    const workbench=createOmegaWorkbench({executable,history,pins,artifacts:scratch,
      bindings:[{subject,account:tx.actor,catalogue,contracts:[contract]}]});
    let handoff;
    if (action==='omega_buy_licence') {
      const summary=fields((await workbench.portfolio(subject,'0')).document);
      const offer=summary.assets.find(asset=>asset.contract===contract).quote;
      assert.equal(offer.amount,String(tx.payload.input.amount));
      if (mode==='lot') {
        assert.equal(offer.payment_contract,String(tx.payload.input.payment_contract));
        assert.equal(offer.payment_lot,String(tx.payload.input.payment_lot));
      } else {
        assert.ok(!Object.hasOwn(offer,'payment_lot') && !Object.hasOwn(offer,'payment_contract'));
      }
      await assert.rejects(workbench.purchase(subject,contract,different));
      handoff=await workbench.purchase(subject,contract,offer.commitment);
    } else if (action==='omega_meter_operate') {
      if (head.transactions[0].body.payload.input.sequence===undefined) throw Error('Missing exact service sequence');
      await assert.rejects(workbench.meter(subject,job,different));
      handoff=await workbench.meter(subject,job,before.state_root);
    } else {
      const decision=action==='job_review' ? {approve:tx.payload.input.approve,verdict:tx.payload.input.verdict} : undefined;
      await assert.rejects(workbench.manage(subject,job,actions[action],different,decision));
      handoff=await workbench.manage(subject,job,actions[action],before.state_root,decision);
    }
    const prepared=fields(handoff.document);
    assert.equal(handoff.schema,'frontier.native-job-handoff.v1');
    assert.equal(prepared.authority,'unsigned-only');
    assert.equal(prepared.proposal.actor,tx.actor);
    if (action==='omega_meter_operate' && job===overlappingJob) {
      // The campaign deliberately sent an old sequence on the overlapping Job; the planner must advance it.
      const next=prepared.proposal.payload.input.sequence;
      assert.equal(next,tx.payload.input.sequence+1);
      assert.deepEqual(prepared.proposal.payload,{...tx.payload,input:{...tx.payload.input,sequence:next}});
      staleUsage.push({height,original:tx.payload.input.sequence,prepared:next});
      continue;
    }
    assert.deepEqual(prepared.proposal.payload,tx.payload);
    receipts.push({height,actor:tx.actor,action});
  }
  assert.ok(receipts.some(row=>row.action==='omega_buy_licence'));
  let settlement;
  if (mode==='usage') {
    assert.ok(receipts.some(row=>row.action==='job_settle'));
    assert.equal(staleUsage.length,1);
    settlement={};
    for (const name of ['primary','overlap','successor']) {
      const receipt=await archive(`${name}-receipt.json`);
      await put(input,{proof:receipt.proof,job:receipt.identity});
      const {stdout}=await run(executable,['verify-usage-receipt','--input',input,'--pins',pinnedHead,'--history',history]);
      const checked=fields(stdout);
      settlement[name]=[checked.reviewed_test_units,checked.refunded_test_units];
    }
    assert.deepEqual(settlement,{primary:[11,22],overlap:[0,33],successor:[11,22]});
  } else {
    settlement={};
    for (const name of ['paid','reverted']) {
      await put(input,{proof:await archive(`${name}-proof.json`)});
      const {stdout}=await run(executable,['verify-purchase','--input',input,'--pins',pinnedHead,'--history',history]);
      const checked=fields(stdout);
      assert.equal(checked.fee_asset,'native');
      assert.equal(checked.payment_contract,2);
      assert.equal(checked.payment_lot,7);
      settlement[name]={application_units:checked.paid_application_units,native_fee:checked.fee};
    }
    assert.equal(settlement.paid.application_units,37);
    assert.equal(settlement.reverted.application_units,0);
  }
  console.log(JSON.stringify({scope:'valueless certified archive; controlled member binding',mode,...final,
    exact_unsigned_proposals:receipts,stale_overlap:staleUsage,settlement},null,2));
} finally {
  await rm(scratch,{recursive:true,force:true});
}
