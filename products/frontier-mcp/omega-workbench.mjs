/* SPDX-License-Identifier: Apache-2.0 */
import {execFile} from 'node:child_process';
import {open, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {isAbsolute, join} from 'node:path';
import {promisify} from 'node:util';

const runNative = promisify(execFile);
const subjectPattern = /^eip155:1:0x[0-9a-f]{40}$/;
const name = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;
const address = /^[1-9][0-9]{0,18}$/;
const cursor = /^(?:0|[1-9][0-9]{0,18})$/;
const commitment = /^[a-f0-9]{96}:[a-f0-9]{96}$/;
const limit = 64 * 1024;

async function textFile(path) {
  const handle = await open(path, 'r');
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size > limit) throw Error('Operator input exceeds its bound');
    const data = Buffer.alloc(info.size + 1);
    const {bytesRead} = await handle.read(data, 0, data.length, 0);
    if (bytesRead !== info.size) throw Error('Operator input changed while reading');
    return new TextDecoder('utf-8', {fatal:true}).decode(data.subarray(0, bytesRead));
  } finally { await handle.close(); }
}

export function createOmegaWorkbench(config, {run = runNative, read = textFile} = {}) {
  const paths = Object.fromEntries(['executable','history','pins','artifacts'].map(key => {
    if (typeof config[key] !== 'string' || !isAbsolute(config[key])) throw Error('Use operator-owned absolute paths');
    return [key, config[key]];
  }));
  const enrolled = new Map();
  for (const lane of config.bindings ?? []) {
    if (!subjectPattern.test(lane.subject) || !name.test(lane.account) || !isAbsolute(lane.catalogue)
        || !Array.isArray(lane.contracts) || lane.contracts.some(value=>typeof value !== 'string' || !address.test(value))
        || enrolled.has(lane.subject)) throw Error('Invalid protected Ω Asset binding');
    enrolled.set(lane.subject, {account:lane.account, catalogue:lane.catalogue, contracts:new Set(lane.contracts)});
  }

  async function invoke(subject, request, {contract, capability, page, quote, root, action, decision} = {}) {
    const lane = enrolled.get(subject);
    if (!lane) throw Error('No protected Ω Asset binding');
    const graph = request === 'discover';
    const metered = request === 'meter';
    const manage = request === 'manage';
    const purchase = request === 'purchase';
    const portfolio = request === 'portfolio';
    const proof = request === 'proof';
    const permitted = portfolio ? typeof contract === 'string' && cursor.test(contract)
      : graph || metered || manage ? typeof capability === 'string' && name.test(capability)
      : lane.contracts.has(contract);
    if (!permitted) throw Error('Outside the member asset scope');
    if (portfolio && contract !== '0' && page === undefined) throw Error('A continued portfolio needs an exact cursor');
    if (page !== undefined && (!page || !commitment.test(page.root) || !commitment.test(page.catalogue)
        || typeof page.service_after !== 'string' || page.service_after && !name.test(page.service_after))) throw Error('Invalid portfolio cursor');
    if (purchase && (typeof quote !== 'string' || !commitment.test(quote))) throw Error('Invalid licence quote');
    if ((root !== undefined || manage) && (typeof root !== 'string' || !commitment.test(root))) throw Error('Invalid certified root');
    let input;
    const scope = `"contracts":[${[...lane.contracts].join(',')}]`;
    const rootField = root === undefined ? '' : `,"root":${JSON.stringify(root)}`;
    if (graph || portfolio || proof || purchase) {
      // Native contract IDs may exceed the safe JavaScript integer range.
      const catalogue = (await read(lane.catalogue)).trim();
      if (!(catalogue.startsWith('[') && catalogue.endsWith(']'))) throw Error('Expected an enrolled catalogue');
      let selector = `"contract":${contract}`;
      if (graph) selector = `"goal":${JSON.stringify(capability)},${scope}`;
      if (portfolio) selector = `"after":${contract},${scope}`;
      if (purchase) selector += `,"quote":${JSON.stringify(quote)}`;
      const anchor = page ? `,"expected_root":${JSON.stringify(page.root)},"expected_catalogue":${JSON.stringify(page.catalogue)},"service_after":${JSON.stringify(page.service_after)}` : '';
      input = `{"catalogue":${catalogue},${selector},"account":${JSON.stringify(lane.account)}${anchor}}`;
    } else if (manage) {
      const acts = ['submit','review','dispute','accept','settle','cancel','refund'];
      if (!acts.includes(action)) throw Error('Invalid service action');
      if (action === 'review' || action === 'dispute') {
        const review = action === 'review';
        const keys = review ? ['verdict','approve'] : ['challenge'];
        const evidence = decision?.[keys[0]];
        if (!decision || Object.keys(decision).length !== keys.length || !keys.every(key => Object.hasOwn(decision,key))
            || typeof evidence !== 'string' || !commitment.test(evidence) || (review && typeof decision.approve !== 'boolean')) {
          throw Error('Invalid service decision');
        }
      } else if (decision !== undefined) throw Error('Unexpected service decision');
      const fields = JSON.stringify({account:lane.account, job:capability, action, decision, root});
      input = `{${scope},${fields.slice(1)}`;
    } else if (metered) {
      input = `{"job":${JSON.stringify(capability)},"action":"operate","actor":${JSON.stringify(lane.account)},"capability":1,${scope}${rootField}}`;
    } else {
      input = `{"contract":${contract},"action":"operate","actor":${JSON.stringify(lane.account)},"parameters":{"capability":1}${rootField}}`;
    }
    const scratch = await mkdtemp(join(tmpdir(), 'frontier-omega-'));
    try {
      const path = join(scratch, 'request.json');
      await writeFile(path, input, {flag:'wx', mode:0o600});
      const actions = {discover:'discover', meter:'prepare-usage', operate:'prepare', portfolio:'portfolio', proof:'portfolio-proof', purchase:'prepare-purchase', manage:'prepare-management'};
      const args = [actions[request],'--history',paths.history,'--pins',paths.pins,'--input',path];
      if (graph || portfolio) args.push('--artifacts',paths.artifacts);
      const response = await run(paths.executable, args, {cwd:scratch, timeout:30000, maxBuffer:limit,
        env:{PATH:process.env.PATH ?? '', LANG:'C'}, encoding:'utf8'});
      const document = response.stdout.trimEnd();
      if (!/^\{[\x20-\x7e]*\}$/.test(document) || Buffer.byteLength(document) > limit) throw Error('Invalid native response');
      const schema = graph ? 'frontier.omega-member-graph.v1' : portfolio ? 'frontier.omega-member-portfolio.v1'
        : proof ? 'frontier.omega-member-proof.v1' : 'frontier.native-job-handoff.v1';
      return {schema, document};
    } finally { await rm(scratch, {force:true, recursive:true}); }
  }

  async function binding(subject) {
    const lane = enrolled.get(subject);
    if (!lane) return undefined;
    const chain = JSON.parse(await read(paths.pins)).chain_id;
    if (typeof chain !== 'string' || !commitment.test(chain)) throw Error('Native chain pin is invalid');
    return {account:lane.account, chain};
  }
  return {
    binding,
    discover:(subject, capability)=>invoke(subject,'discover',{capability}),
    operate:(subject, contract, root)=>invoke(subject,'operate',{contract,root}),
    meter:(subject, job, root)=>invoke(subject,'meter',{capability:job,root}),
    portfolio:(subject, after, page)=>invoke(subject,'portfolio',{contract:after,page}),
    proof:(subject, contract)=>invoke(subject,'proof',{contract}),
    purchase:(subject, contract, quote)=>invoke(subject,'purchase',{contract,quote}),
    manage:(subject, job, action, root, decision)=>invoke(subject,'manage',{capability:job,action,root,decision}),
  };
}
