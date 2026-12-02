/* Read-only commissioning check against an operator-selected protected MCP resource. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {isAbsolute, join, resolve} from 'node:path';
import {execFile} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';

const decimal = /^(0|[1-9][0-9]{0,18})$/;
const fingerprint = /^[a-f0-9]{96}:[a-f0-9]{96}$/;
const maxDocument = 64 * 1024;
const run = promisify(execFile);

function exactIntegers(text) {
  return JSON.parse(text, (_key, value, context) => {
    if (typeof value !== 'number') return value;
    assert.match(context.source, decimal);
    return context.source;
  });
}

function documentOf(response, schema) {
  assert.ok(!response.isError);
  assert.equal(response.structuredContent?.schema, schema);
  const document = response.structuredContent.document;
  assert.equal(typeof document, 'string');
  assert.ok(Buffer.byteLength(document) <= maxDocument);
  return document;
}

export async function verifyMemberAsset({client, portfolio, expectedAccount, expectedRoot, expectedChain,
                                         contract, executable, history, pins}) {
  assert.equal(typeof contract, 'string');
  assert.match(contract, /^[1-9][0-9]{0,18}$/);
  for (const path of [executable, history, pins]) assert.ok(isAbsolute(path));
  const pinBytes = await readFile(pins);
  assert.ok(pinBytes.length <= maxDocument);
  const anchor = exactIntegers(pinBytes.toString('utf8'));
  assert.equal(anchor.chain_id, expectedChain);
  assert.equal(anchor.root, expectedRoot);
  assert.equal(typeof anchor.tip, 'string');
  assert.match(anchor.tip, fingerprint);
  assert.match(anchor.height, decimal);

  function checkPage(page) {
    assert.equal(page.schema, 'sovereign.omega-portfolio.v1');
    assert.equal(page.account, expectedAccount);
    assert.equal(page.chain, expectedChain);
    assert.equal(page.root, expectedRoot);
    assert.equal(page.tip, anchor.tip);
    assert.equal(page.height, anchor.height);
    assert.ok(Array.isArray(page.assets));
  }
  checkPage(portfolio);
  let entry = portfolio.assets.find(row => row.contract === contract);
  if (!entry) {
    assert.match(portfolio.catalogue_commitment, fingerprint);
    const after = (BigInt(contract) - 1n).toString();
    const response = await client.callTool({name:'get_member_omega_portfolio', arguments:{after, page:{
      root:expectedRoot, catalogue:portfolio.catalogue_commitment, service_after:'',
    }}});
    const page = JSON.parse(documentOf(response, 'frontier.omega-member-portfolio.v1'));
    checkPage(page);
    assert.equal(page.page_after, after);
    assert.equal(page.catalogue_commitment, portfolio.catalogue_commitment);
    entry = page.assets.find(row => row.contract === contract);
  }
  assert.ok(entry, 'The requested contract is absent from the enrolled portfolio');
  const response = await client.callTool({name:'get_member_omega_proof', arguments:{contract}});
  const document = documentOf(response, 'frontier.omega-member-proof.v1');
  assert.equal(JSON.parse(document)?.schema, 'sovereign.omega-asset-proof.v1');
  // Preserve the exact integer lexemes of the portable proof across the process boundary.
  const scratch = await mkdtemp(join(tmpdir(), 'frontier-certified-asset-'));
  try {
    const input = join(scratch, 'request.json'), snapshot = join(scratch, 'pins.json');
    await writeFile(snapshot, pinBytes, {mode:0o600, flag:'wx'});
    const request = '{"account":' + JSON.stringify(expectedAccount) + ',"expected_contract":' + contract
      + ',"proof":' + document + '}';
    await writeFile(input, request, {mode:0o600, flag:'wx'});
    const {stdout} = await run(executable, ['verify', '--history', history, '--pins', snapshot, '--input', input],
      {cwd:scratch, env:{PATH:process.env.PATH ?? '', LANG:'C'}, timeout:120000, maxBuffer:maxDocument});
    const verified = exactIntegers(stdout);
    assert.equal(verified.account, expectedAccount);
    assert.equal(verified.contract, contract);
    assert.equal(verified.height, anchor.height);
    assert.equal(verified.id, entry.identity);
    assert.equal(verified.qualification, entry.qualification);
    assert.equal(verified.ownership_revision, entry.ownership_revision);
    assert.equal(verified.retired, entry.retired);
    assert.equal(verified.owner_id === verified.principal.id, entry.owner);
    assert.equal(verified.principal.can_operate, entry.operating_right);
    assert.deepEqual(verified.principal.licence_active ? verified.principal.licence : null, entry.licence);
    assert.equal(verified.description.version, entry.version);
    assert.equal(verified.description.implementation, entry.implementation);
    assert.equal(verified.description.rights ?? null, entry.rights_commitment);
    return {contract, identity:verified.id, qualification:verified.qualification, owned:entry.owner,
      operating_right:entry.operating_right, certified_height:anchor.height};
  } finally {
    await rm(scratch, {recursive:true, force:true});
  }
}

export async function commissionMember({project, resource, issuer, token, expectedAccount, expectedRoot, expectedSubject, expectedChain, asset}) {
  const url = new URL(resource);
  const identity = new URL(issuer);
  assert.equal(url.protocol, 'https:');
  assert.equal(identity.protocol, 'https:');
  assert.equal(url.pathname, '/mcp');
  assert.ok(!url.username && !url.password && !url.search && !url.hash);
  assert.ok(!identity.username && !identity.password && !identity.search && !identity.hash);
  if (typeof token !== 'string' || !/^[A-Za-z0-9_.-]{1,8192}$/.test(token)) throw Error('An approved bearer token is required');
  assert.match(expectedAccount, /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/);
  assert.match(expectedRoot, /^[a-f0-9]{96}:[a-f0-9]{96}$/);
  if (asset) {
    assert.match(expectedSubject, /^eip155:1:0x[0-9a-f]{40}$/);
    assert.match(expectedChain, fingerprint);
  }
  const load = createRequire(resolve(project, 'products/frontier-mcp/package.json'));
  const {Client, StreamableHTTPClientTransport} = load('@modelcontextprotocol/client');
  const metadataUrl = new URL('/.well-known/oauth-protected-resource/mcp', url);
  const metadata = await fetch(metadataUrl, {redirect:'error',signal:AbortSignal.timeout(5000)});
  assert.equal(metadata.status,200);
  const body = await metadata.json();
  assert.equal(body.resource,url.href);
  assert.deepEqual(body.authorization_servers,[issuer]);
  assert.ok(body.scopes_supported.includes('frontier:member:read'));
  const anonymous = await fetch(url, {redirect:'error',signal:AbortSignal.timeout(5000)});
  assert.equal(anonymous.status,401);
  let scopedSession = false;
  if (expectedSubject !== undefined || expectedChain !== undefined) {
    assert.match(expectedSubject, /^eip155:1:0x[0-9a-f]{40}$/);
    assert.match(expectedChain, /^[a-f0-9]{96}:[a-f0-9]{96}$/);
    const binding = new URL('/member-session',url);
    assert.equal((await fetch(binding,{redirect:'error',signal:AbortSignal.timeout(5000)})).status,401);
    const response = await fetch(binding,{headers:{authorization:`Bearer ${token}`},redirect:'error',
      signal:AbortSignal.timeout(5000)});
    assert.equal(response.status,200);
    const details = await response.json(), now = Math.floor(Date.now()/1000);
    assert.equal(details.schema,'frontier.member-session.v1');
    assert.equal(details.resource,url.href);
    assert.equal(details.subject,expectedSubject);
    assert.equal(details.account,expectedAccount);
    assert.equal(details.chain,expectedChain);
    assert.ok(Number.isInteger(details.expires) && now < details.expires && details.expires <= now+900);
    scopedSession = true;
  }
  const transport = new StreamableHTTPClientTransport(url,{requestInit:{
    headers:{authorization:`Bearer ${token}`},redirect:'error',
  }});
  const client = new Client({name:'frontier-member-commissioning',version:'1.0.0'});
  try {
    await client.connect(transport);
    const names = (await client.listTools()).tools.map(tool=>tool.name);
    assert.ok(names.includes('get_member_omega_portfolio') && names.includes('get_member_omega_proof'));
    const response = await client.callTool({name:'get_member_omega_portfolio',arguments:{after:'0'}});
    const report = JSON.parse(documentOf(response, 'frontier.omega-member-portfolio.v1'));
    if (report.account !== expectedAccount || report.root !== expectedRoot) throw Error('Enrolled account or certified root differs');
    const certifiedAsset = asset ? await verifyMemberAsset({...asset, client, portfolio:report, expectedAccount, expectedRoot, expectedChain}) : null;
    return {certified_asset:certifiedAsset,issuer_matched:true,audience_matched:true,anonymous_denied:true,enrolled_account_matched:true,
      independently_supplied_root_matched:true,certified_height:report.height,scoped_read_only:true,scopedSession};
  } finally {
    await client.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const project = fileURLToPath(new URL('../../', import.meta.url));
  const [resource,issuer,expectedAccount,expectedRoot,expectedSubject,expectedChain,...options] = process.argv.slice(2);
  let asset;
  if (options.length) {
    assert.ok(options.length === 5 && options[0] === '--verify-asset', 'Expected --verify-asset CONTRACT EXECUTABLE HISTORY PINS');
    const [,contract,executable,history,pins] = options;
    asset = {contract,executable,history,pins};
  }
  const value = await commissionMember({project,resource,issuer,expectedAccount,expectedRoot,expectedSubject,expectedChain,asset,
    token:process.env.FRONTIER_COMMISSION_TOKEN});
  console.log(JSON.stringify(value,null,2));
}
