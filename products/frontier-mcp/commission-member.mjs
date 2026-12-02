/* Read-only commissioning check against an operator-selected protected MCP resource. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export async function commissionMember({project, resource, issuer, token, expectedAccount, expectedRoot, expectedSubject, expectedChain}) {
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
    assert.equal(response.structuredContent.schema,'frontier.omega-member-portfolio.v1');
    const report = JSON.parse(response.structuredContent.document);
    if (report.account !== expectedAccount || report.root !== expectedRoot) throw Error('Enrolled account or certified root differs');
    return {issuer_matched:true,audience_matched:true,anonymous_denied:true,enrolled_account_matched:true,
      independently_supplied_root_matched:true,certified_height:report.height,scoped_read_only:true,scopedSession};
  } finally {
    await client.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const project = fileURLToPath(new URL('../../', import.meta.url));
  const [resource,issuer,expectedAccount,expectedRoot,expectedSubject,expectedChain] = process.argv.slice(2);
  const value = await commissionMember({project,resource,issuer,expectedAccount,expectedRoot,expectedSubject,expectedChain,
    token:process.env.FRONTIER_COMMISSION_TOKEN});
  console.log(JSON.stringify(value,null,2));
}
