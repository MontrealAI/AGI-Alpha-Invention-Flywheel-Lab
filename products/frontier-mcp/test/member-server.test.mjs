/* SPDX-License-Identifier: Apache-2.0 */
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {test} from 'node:test';
import {createLocalJWKSet, exportJWK, generateKeyPair, SignJWT} from 'jose';
import {Client} from '@modelcontextprotocol/client';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/client';
import {createMemberResource} from '../member-server.mjs';

async function exerciseMemberResource(enableHandoff = false, enableOmega = false) {
  const issuer = 'https://issuer.example.test';
  let resource;
  const wallet = '0x' + 'ab'.repeat(20);
  const {privateKey, publicKey} = await generateKeyPair('ES256');
  const {privateKey:unknownKey} = await generateKeyPair('ES256');
  const jwk = await exportJWK(publicKey);
  const keys = createLocalJWKSet({keys:[{...jwk, kid:'member'}]});
  const now = Math.floor(Date.now() / 1000);
  const signed = (overrides = {}, key = privateKey, typ = 'at+jwt') => new SignJWT({
    iss:issuer, aud:resource, sub:`eip155:1:${wallet}`, iat:now, exp:now+180, client_id:'test-client', jti:'test-id',
    scope:'frontier:member:read', frontier_eligibility:'token', ...overrides,
  }).setProtectedHeader({alg:'ES256', kid:'member', typ}).sign(key);

  let amount = 1_000_000n, healthy = true, rpcCalls = 0;
  const word = n => BigInt(n).toString(16).padStart(64,'0');
  const rpc = {async request({method, params}) {
    rpcCalls++;
    if (!healthy) throw Error('RPC is unavailable');
    if (method === 'eth_chainId') return '0x1';
    if (method === 'eth_getBlockByNumber') return {hash:'0x'+'aa'.repeat(32), number:'0x100', timestamp:'0x'+now.toString(16)};
    if (method === 'eth_getCode') return '0x1234';
    assert.equal(method,'eth_call');
    assert.equal(params[1],'0x100');
    const {data,to} = params[0];
    assert.equal(to.toLowerCase(),'0xa61a3b3a130a9c20768eebf97e21515a6046a1fa');
    if (data === '0x313ce567') return '0x'+word(18);
    if (data === '0x95d89b41') return '0x'+word(32)+word(8)+Buffer.from('AGIALPHA').toString('hex').padEnd(64,'0');
    assert.equal(data,'0x70a08231'+wallet.slice(2).padStart(64,'0'));
    return '0x'+word(amount * 10n ** 18n);
  }};
  let deltaCalls = 0;
  let member;
  const web = createServer((req,res)=>void member.listener(req,res).catch(()=>res.writeHead(500).end()));
  web.listen(0,'127.0.0.1');
  await once(web,'listening');
  const origin = `http://127.0.0.1:${web.address().port}`;
  resource = new URL('/mcp', origin.replace('http:', 'https:')).href;
  let handoffs = 0;
  const nextUnsigned = enableHandoff ? async (subject, job) => {
    assert.equal(subject, `eip155:1:${wallet}`);
    if (job !== "enrolled") throw Error("job has no binding");
    handoffs++;
    return '{"amount":9007199254740993}';
  } : undefined;
  const omega = enableOmega ? {
    purchase:async (subject, contract, quote)=>{
      assert.equal(subject,`eip155:1:${wallet}`);
      assert.equal(contract,'9007199254740993');
      assert.equal(quote,'1'.repeat(96)+':'+'2'.repeat(96));
      return {schema:'frontier.native-job-handoff.v1',document:'{"authority":"unsigned-only"}'};
    },
    manage:async (subject, job, action, root, decision)=>{
      assert.equal(subject,`eip155:1:${wallet}`);
      assert.equal(job,'enrolled-service');
      assert.equal(action,'review');
      assert.equal(root,'1'.repeat(96)+':'+'2'.repeat(96));
      assert.deepEqual(decision,{verdict:root,approve:false});
      return {schema:'frontier.native-job-handoff.v1',document:'{"authority":"unsigned-only"}'};
    },
    binding:async subject => subject === `eip155:1:${wallet}`
      ? {account:'native-member',chain:'1'.repeat(96)+':'+'2'.repeat(96)} : undefined,
    discover:async (subject, capability)=>{
      assert.equal(subject,`eip155:1:${wallet}`);
      assert.equal(capability,'audit-history');
      return {schema:'frontier.omega-member-graph.v1', document:'{"height":18}'};
    },
    operate:async (subject, contract)=>{
      assert.equal(subject,`eip155:1:${wallet}`);
      if(contract!=='7') throw Error('unenrolled');
      return {schema:'frontier.native-job-handoff.v1',document:'{"authority":"unsigned-only"}'};
    },
  } : undefined;
  member = createMemberResource({resource,issuer,keys,rpc,nextUnsigned,omega,delta:async ({lang}) => {
    deltaCalls++;
    return {lang, records:[]};
  }});
  const request = (path, token, headers={}) => fetch(origin+path,{headers:{
    ...(token ? {authorization:`Bearer ${token}`} : {}), ...headers}});
  let client;
  try {
    const metadata = await request('/.well-known/oauth-protected-resource/mcp');
    assert.equal(metadata.status,200);
    assert.deepEqual(await metadata.json(),{resource,authorization_servers:[issuer],bearer_methods_supported:['header'],
      scopes_supported:['frontier:member:read']});
    const anonymous = await request('/mcp');
    assert.equal(anonymous.status,401);
    assert.ok(anonymous.headers.get('www-authenticate').includes(new URL('/.well-known/oauth-protected-resource/mcp',resource).href));
    assert.equal((await request('/mcp',await signed({aud:'https://different.example.test/mcp'}))).status,401);
    assert.equal((await request('/mcp',await signed({iss:'https://other.example.test'}))).status,401);
    assert.equal((await request('/mcp',await signed({},unknownKey))).status,401);
    assert.equal((await request('/mcp',await signed({},privateKey,'JWT'))).status,401);
    assert.equal((await request('/mcp',await signed({exp:now-1}))).status,401);
    assert.equal((await request('/mcp',await signed({scope:'frontier:public'}))).status,403);
    assert.equal((await request('/mcp',await signed(),{origin:'https://foreign.example.test'})).status,403);
    assert.equal(rpcCalls,0,'Refused identity must not query membership');

    const token = await signed();
    const transport = new StreamableHTTPClientTransport(new URL('/mcp',origin),{
      requestInit:{headers:{authorization:`Bearer ${token}`}},
    });
    client = new Client({name:'member-test',version:'1.0.0'});
    await client.connect(transport);
    const expected = enableHandoff ? ['get_member_brief','get_native_job_handoff'] : ['get_member_brief'];
    if (enableOmega) expected.push('get_member_omega_assets','prepare_member_omega_operation','prepare_member_omega_licence','prepare_member_service_action');
    assert.deepEqual((await client.listTools()).tools.map(tool=>tool.name),expected);
    const result = await client.callTool({name:'get_member_brief',arguments:{lang:'fr'}});
    assert.equal(result.structuredContent.changes.lang,'fr');
    assert.equal(deltaCalls,1);
    if (enableHandoff) {
      const allowed = await client.callTool({name:'get_native_job_handoff',arguments:{job:'enrolled'}});
      assert.equal(allowed.structuredContent.document,'{"amount":9007199254740993}');
      const denied = await client.callTool({name:'get_native_job_handoff',arguments:{job:'elsewhere'}});
      assert.equal(denied.isError,true);
      assert.equal(handoffs,1);
    }
    if (enableOmega) {
      assert.equal((await request('/member-session')).status,401);
      assert.equal((await request('/member-session',await signed({aud:'https://wrong.example.test/mcp'}))).status,401);
      const session = await request('/member-session',token);
      assert.equal(session.status,200);
      assert.deepEqual(await session.json(),{schema:'frontier.member-session.v1',resource,
        subject:`eip155:1:${wallet}`,account:'native-member',chain:'1'.repeat(96)+':'+'2'.repeat(96),expires:now+180});
      const found = await client.callTool({name:'get_member_omega_assets',arguments:{capability:'audit-history'}});
      assert.equal(found.structuredContent.document,'{"height":18}');
      const operation = await client.callTool({name:'prepare_member_omega_operation',arguments:{contract:'7'}});
      assert.equal(operation.structuredContent.schema,'frontier.native-job-handoff.v1');
      const root='1'.repeat(96)+':'+'2'.repeat(96);
      const bought=await client.callTool({name:'prepare_member_omega_licence',arguments:{contract:'9007199254740993',quote:root}});
      assert.equal(bought.structuredContent.document,'{"authority":"unsigned-only"}');
      const service=await client.callTool({name:'prepare_member_service_action',arguments:{
        job:'enrolled-service',action:'review',root,decision:{verdict:root,approve:false}}});
      assert.equal(service.structuredContent.document,'{"authority":"unsigned-only"}');
      const declined = await client.callTool({name:'prepare_member_omega_operation',arguments:{contract:'8'}});
      assert.equal(declined.isError,true);
    }

    amount = 999_999n;
    assert.equal((await request('/mcp',token)).status,403);
    if (enableOmega) assert.equal((await request('/member-session',token)).status,403);
    healthy = false;
    assert.equal((await request('/mcp',token)).status,503);
    assert.equal(deltaCalls,1);
  } finally {
    await client?.close();
    web.closeAllConnections();
    await new Promise(resolveClose=>web.close(resolveClose));
    await member.close();
  }
}

test('member resource checks signature, audience, scope and current server-side eligibility', () => exerciseMemberResource());
test('the protected transport binds the Job operation to the authenticated member', () => exerciseMemberResource(true));
test('protected asset tools are scoped to the enrolled member and preserve unsigned authority', () => exerciseMemberResource(false,true));
