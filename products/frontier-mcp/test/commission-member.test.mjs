import assert from 'node:assert/strict';
import {chmod, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {verifyMemberAsset} from '../commission-member.mjs';

test('asset check binds the independent pins, exact contract and certified rights', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'frontier-commission-test-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const hash = n => n.repeat(96) + ':' + n.repeat(96);
  const contract = '9007199254740993', account = 'licensed-user';
  const pins = join(dir, 'pins.json'), executable = join(dir, 'test-verifier.mjs');
  const anchor = {chain_id:hash('a'), root:hash('b'), tip:hash('c'), height:23};
  await writeFile(pins, JSON.stringify(anchor));
  const identity = hash('d');
  const entry = {contract, identity, version:'v1', implementation:hash('1'), qualification:'exact-settled-job',
    rights_commitment:hash('2'), owner:false, ownership_revision:'2', operating_right:true, retired:false, licence:null};
  const portfolio = {schema:'sovereign.omega-portfolio.v1', chain:anchor.chain_id, root:anchor.root, tip:anchor.tip,
    height:'23', catalogue_commitment:hash('3'), account, assets:[]};
  // This test fixture checks byte transport and comparison. Native proof replay has its own qualification.
  const view = {account, id:identity, contract, height:23, qualification:entry.qualification, owner_id:1,
    ownership_revision:2, retired:false, principal:{id:2, can_operate:true, licence_active:false},
    description:{version:'v1', implementation:entry.implementation, rights:entry.rights_commitment}};
  await writeFile(executable, `#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
assert.equal(process.env.FRONTIER_COMMISSION_TOKEN, undefined);
const input=readFileSync(process.argv.at(-1),'utf8');
assert.ok(input.includes('"expected_contract":${contract}'));
assert.ok(input.includes('"contract":${contract}'));
console.log(${JSON.stringify(JSON.stringify(view).replace('"contract":"'+contract+'"','"contract":'+contract))});
`);
  await chmod(executable, 0o700);
  let proof = '{"schema":"sovereign.omega-asset-proof.v1","contract":' + contract + '}';
  const reply = (schema, document) => ({structuredContent:{schema, document}});
  const client = {async callTool({name, arguments:args}) {
    if (name === 'get_member_omega_portfolio') {
      assert.equal(args.after, '9007199254740992');
      assert.deepEqual(args.page, {root:anchor.root, catalogue:portfolio.catalogue_commitment, service_after:''});
      return reply('frontier.omega-member-portfolio.v1', JSON.stringify({...portfolio, page_after:args.after, assets:[entry]}));
    }
    assert.equal(name, 'get_member_omega_proof');
    assert.equal(args.contract, contract);
    return reply('frontier.omega-member-proof.v1', proof);
  }};
  const args = {client, portfolio, expectedAccount:account, expectedChain:anchor.chain_id, expectedRoot:anchor.root,
    contract, executable, history:dir, pins};
  assert.equal((await verifyMemberAsset(args)).identity, identity);
  await assert.rejects(verifyMemberAsset({...args, expectedRoot:hash('4')}));
  entry.operating_right = false;
  await assert.rejects(verifyMemberAsset(args));
  entry.operating_right = true;
  proof = '{},"account":"different"';
  await assert.rejects(verifyMemberAsset(args));
});
