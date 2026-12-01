import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {createOmegaWorkbench} from '../omega-workbench.mjs';

const member = 'eip155:1:0x' + 'ab'.repeat(20);
const fixed = {executable:'/operator/bin/native',history:'/operator/native',pins:'/operator/pins.json',artifacts:'/operator/artifacts',
  bindings:[{subject:member,account:'member',catalogue:'/operator/catalogue.json',contracts:['9007199254740993']}]};

test('omega operator paths, member subjects and exact native integers remain scoped',async()=>{
  let calls=0;
  const workbench = createOmegaWorkbench(fixed, {
    read:async path=>{assert.equal(path,'/operator/catalogue.json');return '[{"contract":9007199254740993}]';},
    run:async (program,args)=>{
      assert.equal(program,fixed.executable);
      assert.equal(args[1],'--history');
      const raw=await readFile(args[args.indexOf('--input')+1],'utf8');
      assert.match(raw,/"contract":9007199254740993(?:[,}])/);
      assert.match(raw,/"(?:account|actor)":"member"/);
      calls++;
      return {stdout:'{"exact":9007199254740993}\n'};
    },
  });
  await assert.rejects(workbench.discover('eip155:1:0x'+'cd'.repeat(20),'replay'));
  await assert.rejects(workbench.operate(member,'9007199254740992'));
  const looked = await workbench.discover(member,'replay');
  assert.equal(looked.schema,'frontier.omega-member-graph.v1');
  assert.equal(looked.document,'{"exact":9007199254740993}');
  const offered = await workbench.operate(member,'9007199254740993');
  assert.equal(offered.schema,'frontier.native-job-handoff.v1');
  assert.equal(offered.document,looked.document);
  assert.equal(calls,2);
});
