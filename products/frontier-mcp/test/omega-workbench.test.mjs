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
      if (args[0] === 'discover') assert.match(raw,/"contracts":\[9007199254740993\]/);
      assert.match(raw,/"(?:account|actor)":"member"/);
      calls++;
      return {stdout:'{"exact":9007199254740993}\n'};
    },
  });
  await assert.rejects(workbench.discover('eip155:1:0x'+'cd'.repeat(20),'replay'));
  await assert.rejects(workbench.operate(member,'9007199254740992'));
  await assert.rejects(workbench.portfolio(member,'9007199254740993'),/exact cursor/);
  const looked = await workbench.discover(member,'replay');
  assert.equal(looked.schema,'frontier.omega-member-graph.v1');
  assert.equal(looked.document,'{"exact":9007199254740993}');
  const offered = await workbench.operate(member,'9007199254740993');
  assert.equal(offered.schema,'frontier.native-job-handoff.v1');
  assert.equal(offered.document,looked.document);
  assert.equal(calls,2);
});

test('a metered request delivers only the enrolled native contract scope as exact integers',async()=>{
  const calls=[];
  const workbench=createOmegaWorkbench(fixed,{run:async (_program,args)=>{
    const text=await readFile(args[args.indexOf('--input')+1],'utf8');
    calls.push([args[0],text]);
    return {stdout:'{"authority":"unsigned-only"}\n'};
  }});
  await assert.rejects(workbench.meter('eip155:1:0x'+'cd'.repeat(20),'job-1'));
  await assert.rejects(workbench.meter(member,'../job-1'));
  const result=await workbench.meter(member,'job-1');
  assert.deepEqual(calls,[['prepare-usage','{"job":"job-1","action":"operate","actor":"member","capability":1,"contracts":[9007199254740993]}']]);
  assert.equal(result.document,'{"authority":"unsigned-only"}');
});

test('licence and service handoffs bind the quote, root, enrolled account and contract scope',async()=>{
  const calls=[];
  const root='ab'.repeat(48)+':'+ 'cd'.repeat(48);
  const quote='01'.repeat(48)+':'+ '23'.repeat(48);
  const contract=fixed.bindings[0].contracts[0];
  const workbench=createOmegaWorkbench(fixed,{
    read:async()=>`[{"contract":${contract}}]`,
    run:async (_program,args)=>{
      const input=await readFile(args[args.indexOf('--input')+1],'utf8');
      assert.ok(!args.includes('--inbox'));
      calls.push([args[0],input]);
      return {stdout:'{"authority":"unsigned-only"}'};
    },
  });
  await assert.rejects(workbench.purchase(member, '1', quote));
  await assert.rejects(workbench.purchase(member, contract, 'unreviewed'));
  await assert.rejects(workbench.manage(member,'job','settle',undefined));
  await assert.rejects(workbench.manage(member,'job','review',root,{verdict:quote,approve:'yes'}));
  await assert.rejects(workbench.manage(member,'job','refund',root,{recipient:'unexpected'}));
  await assert.rejects(workbench.operate(member,contract,'changed'));
  await assert.rejects(workbench.meter(member,'job','changed'));
  assert.equal((await workbench.purchase(member,contract,quote)).schema,'frontier.native-job-handoff.v1');
  await workbench.manage(member,'job','review',root,{verdict:quote,approve:false});
  await workbench.manage(member,'job','dispute',root,{challenge:quote});
  await workbench.manage(member,'job','refund',root);
  await workbench.operate(member,contract,root);
  await workbench.meter(member,'job',root);
  assert.deepEqual(calls.map(([action])=>action),['prepare-purchase','prepare-management','prepare-management',
    'prepare-management','prepare','prepare-usage']);
  assert.ok(calls[0][1].includes(`"contract":${contract},"quote":"${quote}"`));
  for (const [,data] of calls.slice(1)) assert.ok(data.includes(`"root":"${root}"`));
  for (const [,data] of calls.slice(1,4)) assert.ok(data.includes(`"contracts":[${contract}]`));
  assert.deepEqual(JSON.parse(calls[1][1]).decision,{verdict:quote,approve:false});
});
