/* SPDX-License-Identifier: Apache-2.0 */
import {AsyncLocalStorage} from 'node:async_hooks';
import {createServer} from 'node:https';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRemoteJWKSet, jwtVerify} from 'jose';
import {McpServer, createMcpHandler} from '@modelcontextprotocol/server';
import {toNodeHandler} from '@modelcontextprotocol/node';
import * as z from 'zod/v4';
import {eligible} from '../../docs/research/frontier-omega-alpha/wallet-check.js';
import {findOpportunities, getFrontierDelta, listProductiveInstruments} from './core.mjs';
import {createNativeWorkbench} from './native-workbench.mjs';
import {createOmegaWorkbench} from './omega-workbench.mjs';

const scope = 'frontier:member:read';
const metadataPath = '/.well-known/oauth-protected-resource/mcp';
const maxRequestBodySize = 64 * 1024;
const algorithms = ['ES256', 'RS256'];

function httpsURL(value, hasQuery = false) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.hash || (!hasQuery && url.search)) {
    throw Error('HTTPS endpoint configuration is invalid');
  }
  return url;
}

export function ethereumRPC(endpoint) {
  const url = httpsURL(endpoint, true);
  const methods = new Set(['eth_chainId', 'eth_getBlockByNumber', 'eth_getCode', 'eth_call']);
  return {async request({method, params = []}) {
    if (!methods.has(method)) throw Error('Ethereum RPC method is outside the membership check');
    const response = await fetch(url, {method:'POST', redirect:'error', signal:AbortSignal.timeout(5000),
      headers:{'Content-Type':'application/json'}, body:JSON.stringify({jsonrpc:'2.0', id:1, method, params})});
    if (!response.ok || !response.body) throw Error('Ethereum RPC unavailable');
    const reader = response.body.getReader();
    const parts = [];
    let size = 0;
    try {
      for (;;) {
        const {done, value} = await reader.read();
        if (done) break;
        size += value.length;
        if (size > maxRequestBodySize) throw Error('Ethereum RPC response exceeded its bound');
        parts.push(value);
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    const data = JSON.parse(Buffer.concat(parts).toString('utf8'));
    if (data?.jsonrpc !== '2.0' || data.id !== 1 || data.error || !Object.hasOwn(data, 'result')) {
      throw Error('Ethereum RPC response is invalid');
    }
    return data.result;
  }};
}

function memberBriefServer(delta, nextUnsigned, omega, access) {
  const server = new McpServer({name:'frontier-omega-member', version:'0.1.0'});
  server.registerTool('get_member_brief', {
    title:'Get the FRONTIER Ω member brief',
    description:'Get the dated source watch, reviewed possibilities and productive instrument index for a member-selected search.',
    annotations:{readOnlyHint:true, destructiveHint:false, idempotentHint:true, openWorldHint:true},
    inputSchema:z.strictObject({lang:z.enum(['en','fr']).default('en'), query:z.string().max(500).default('')}),
  }, async ({lang, query}) => {
    const brief = {changes:await delta({lang, hours:24, limit:10}), opportunities:findOpportunities({lang, query, limit:5}),
      instruments:listProductiveInstruments(lang)};
    return {content:[{type:'text', text:JSON.stringify(brief)}], structuredContent:brief};
  });
  if (nextUnsigned) {
    server.registerTool('get_native_job_handoff', {
      title:'Prepare an enrolled SOVEREIGN Job handoff',
      description:'Read a certified Job or prepare an unsigned wallet proposal for this enrolled member. Signing remains with the wallet.',
      annotations:{readOnlyHint:true, destructiveHint:false, idempotentHint:true, openWorldHint:false},
      inputSchema:z.strictObject({job:z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/)}),
    }, async ({job}) => {
      const subject = access.getStore();
      if (!subject) return {isError:true,content:[{type:'text',text:'An authenticated member is required.'}]};
      try {
        const document = await nextUnsigned(subject, job);
        return {content:[{type:'text',text:document}],structuredContent:{
          schema:'frontier.native-job-handoff.v1',document,
        }};
      } catch {
        return {isError:true,content:[{type:'text',text:'This Job handoff is unavailable for the authenticated member.'}]};
      }
    });
  }
  if (omega) {
    const annotations = {readOnlyHint:true, destructiveHint:false, idempotentHint:true, openWorldHint:false};
    async function scoped(call) {
      const subject = access.getStore();
      if (subject) {
        try {
          const result = await call(subject);
          return {content:[{type:'text',text:result.document}],structuredContent:result};
        } catch { /* Bound responses deliberately disclose no enrolled paths or account mappings. */ }
      }
      return {isError:true,content:[{type:'text',text:'This Ω Asset request is unavailable for the authenticated member.'}]};
    }
    const stateCommitment = z.string().regex(/^[a-f0-9]{96}:[a-f0-9]{96}$/);
    const contractId = z.string().regex(/^[1-9][0-9]{0,18}$/);
    const jobId = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/);
    server.registerTool('get_member_omega_assets', {
      title:'Discover authorized productive assets', description:'Resolve capabilities, rights and evidence at the certified head.', annotations,
      inputSchema:z.strictObject({capability:z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/)}),
    }, ({capability}) => scoped(subject=>omega.discover(subject,capability)));
    server.registerTool('prepare_member_omega_operation', {
      title:'Request Ω Asset operating consent', description:'Return one unsigned request for explicit review in SOVEREIGN Wallet.', annotations,
      inputSchema:z.strictObject({contract:contractId,root:stateCommitment.optional()}),
    }, ({contract,root}) => scoped(subject=>omega.operate(subject,contract,root)));
    if (typeof omega.portfolio === 'function') server.registerTool('get_member_omega_portfolio', {
      title:'Read certified productive portfolio', description:'Read one enrolled page of assets, rights and native service records.', annotations,
      inputSchema:z.strictObject({after:z.string().regex(/^(0|[1-9][0-9]{0,18})$/).default('0'),
        page:z.strictObject({
          service_after:z.string().regex(/^(?:[A-Za-z0-9][A-Za-z0-9_.:-]{0,63})?$/),
          root:z.string().regex(/^[a-f0-9]{96}:[a-f0-9]{96}$/),
          catalogue:z.string().regex(/^[a-f0-9]{96}:[a-f0-9]{96}$/),
        }).optional()}),
    }, ({after,page}) => scoped(subject=>omega.portfolio(subject,after,page)));
    if (typeof omega.proof === 'function') server.registerTool('get_member_omega_proof', {
      title:'Export portable Ω Asset proof', description:'Export exact proof bytes for one enrolled contract.', annotations,
      inputSchema:z.strictObject({contract:z.string().regex(/^[1-9][0-9]{0,18}$/)}),
    }, ({contract}) => scoped(subject=>omega.proof(subject,contract)));
    if (typeof omega.meter === 'function') server.registerTool('prepare_member_metered_operation', {
      title:'Request metered operating consent', description:'Return an unsigned operation bound to one funded native Job.', annotations,
      inputSchema:z.strictObject({job:jobId,root:stateCommitment.optional()}),
    }, ({job,root}) => scoped(subject=>omega.meter(subject,job,root)));
    if (typeof omega.purchase === 'function') server.registerTool('prepare_member_omega_licence', {
      title:'Prepare a quoted Ω Asset licence', description:'Use the exact offer commitment from the member portfolio to prepare an unsigned licence purchase for wallet review.', annotations,
      inputSchema:z.strictObject({contract:contractId,quote:stateCommitment}),
    }, ({contract,quote}) => scoped(subject=>omega.purchase(subject,contract,quote)));
    if (typeof omega.manage === 'function') server.registerTool('prepare_member_service_action', {
      title:'Prepare a funded service action', description:'Prepare an unsigned action offered by the certified service period. Review and dispute require evidence commitments. The wallet reviews amounts and signs.', annotations,
      inputSchema:z.strictObject({job:jobId,root:stateCommitment,
        action:z.enum(['submit','review','dispute','accept','settle','cancel','refund']),
        decision:z.union([z.strictObject({verdict:stateCommitment,approve:z.boolean()}),
          z.strictObject({challenge:stateCommitment})]).optional()}),
    }, ({job,action,root,decision}) => scoped(subject=>omega.manage(subject,job,action,root,decision)));
  }
  return server;
}

export function createMemberResource({resource, issuer, keys, rpc, delta = getFrontierDelta, nextUnsigned, omega}) {
  const audience = httpsURL(resource);
  httpsURL(issuer);
  if (audience.pathname !== '/mcp' || typeof keys !== 'function' || typeof rpc?.request !== 'function') {
    throw Error('Member MCP requires an exact HTTPS resource, an OAuth key set and a server Ethereum RPC');
  }
  const url = `${audience.origin}${metadataPath}`;
  const limits = {maxRequestBodySize};
  const access = new AsyncLocalStorage();
  const mcp = createMcpHandler(() => memberBriefServer(delta, nextUnsigned, omega, access), limits);
  const handle = toNodeHandler(mcp, limits);

  function reject(res, status, tokenError) {
    const challenge = tokenError ? `, error="${tokenError}"` : '';
    res.writeHead(status, {'WWW-Authenticate':`Bearer resource_metadata="${url}", scope="${scope}"${challenge}`});
    res.end();
  }

  return {close:() => mcp.close(), async listener(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    if (req.headers.host !== audience.host || (req.headers.origin && req.headers.origin !== audience.origin)) {
      res.writeHead(403).end();
      return;
    }
    if (req.method === 'GET' && req.url === metadataPath) {
      res.writeHead(200, {'Content-Type':'application/json'}).end(JSON.stringify({resource:audience.href,
        authorization_servers:[issuer], bearer_methods_supported:['header'], scopes_supported:[scope]}));
      return;
    }
    const session = req.method === 'GET' && req.url === '/member-session' && typeof omega?.binding === 'function';
    if (req.url !== '/mcp' && !session) {
      res.writeHead(404).end();
      return;
    }
    const token = req.headers.authorization;
    if (typeof token !== 'string' || token.length > 8192 || !/^Bearer [A-Za-z0-9_.-]+$/i.test(token)) {
      reject(res, 401);
      return;
    }
    let claims;
    try {
      ({payload:claims} = await jwtVerify(token.slice(7), keys, {issuer, audience:audience.href, algorithms,
        typ:'at+jwt', maxTokenAge:'15 minutes', requiredClaims:['exp','iat','sub','client_id','jti']}));
      if (claims.aud !== audience.href || claims.exp <= claims.iat || claims.exp - claims.iat > 900
          || typeof claims.client_id !== 'string' || !claims.client_id || typeof claims.jti !== 'string' || !claims.jti
          || typeof claims.sub !== 'string' || !/^eip155:1:0x[0-9a-f]{40}$/.test(claims.sub)) throw Error('Invalid claims');
    } catch {
      reject(res, 401, 'invalid_token');
      return;
    }
    if (typeof claims.scope !== 'string' || !claims.scope.split(' ').includes(scope)) {
      reject(res, 403, 'insufficient_scope');
      return;
    }
    const route = claims.frontier_eligibility;
    const label = claims.frontier_ens_label;
    if ((route === 'club' && (typeof label !== 'string' || !/^[a-z0-9-]{1,63}$/.test(label)))
        || (route !== 'club' && route !== 'token')) {
      reject(res, 401, 'invalid_token');
      return;
    }
    try {
      if (!await eligible(rpc, claims.sub.slice('eip155:1:'.length), route, label)) {
        res.writeHead(403).end();
        return;
      }
    } catch {
      res.writeHead(503).end();
      return;
    }
    if (session) {
      const binding = await omega.binding(claims.sub);
      if (!binding) {
        res.writeHead(403).end();
        return;
      }
      res.writeHead(200, {'Content-Type':'application/json'}).end(JSON.stringify({
        schema:'frontier.member-session.v1', resource:audience.href, subject:claims.sub, ...binding, expires:claims.exp,
      }));
      return;
    }
    await access.run(claims.sub, () => handle(req, res));
  }};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.length === 3 && process.argv[2] === '--check-config';
  if (!check && process.argv.length > 2) throw Error('Use --check-config or start without arguments');
  const config = process.env;
  if (config.FRONTIER_MEMBER_REQUIRE_OMEGA === '1'
      && !(config.FRONTIER_NATIVE_WORKBENCH && config.FRONTIER_OMEGA_WORKBENCH)) {
    throw Error('Production configuration requires both enrolled native workbenches');
  }
  const issuer = config.FRONTIER_MEMBER_ISSUER;
  const jwks = httpsURL(config.FRONTIER_MEMBER_JWKS);
  if (jwks.origin !== httpsURL(issuer).origin) throw Error('Use a key set from the configured issuer origin');
  const nextUnsigned = config.FRONTIER_NATIVE_WORKBENCH ? createNativeWorkbench(
    JSON.parse(await readFile(config.FRONTIER_NATIVE_WORKBENCH, 'utf8'))
  ) : undefined;
  const omega = config.FRONTIER_OMEGA_WORKBENCH ? createOmegaWorkbench(
    JSON.parse(await readFile(config.FRONTIER_OMEGA_WORKBENCH, 'utf8'))
  ) : undefined;
  const resource = createMemberResource({resource:config.FRONTIER_MEMBER_RESOURCE, issuer, nextUnsigned, omega,
    keys:createRemoteJWKSet(jwks, {timeoutDuration:5000}), rpc:ethereumRPC(config.FRONTIER_MEMBER_ETHEREUM_RPC)});
  const [cert, key] = await Promise.all([readFile(config.FRONTIER_MEMBER_TLS_CERT), readFile(config.FRONTIER_MEMBER_TLS_KEY)]);
  const server = createServer({cert, key, minVersion:'TLSv1.2', requestTimeout:20_000, headersTimeout:10_000}, (req, res) => {
    void resource.listener(req, res).catch(() => {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
  });
  const port = Number(config.FRONTIER_MEMBER_PORT ?? 38502);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Invalid member MCP listener port');
  if (check) {
    await resource.close();
    console.log(JSON.stringify({configuration:'valid', listener:'held', network_test:'required'}));
  } else {
    server.maxConnections = 32;
    server.listen(port, '127.0.0.1', () => console.error('Member MCP HTTPS listener is ready on loopback.'));
    server.on('close', () => void resource.close());
    for (const signal of ['SIGINT','SIGTERM']) process.once(signal, () => {server.close(); server.closeAllConnections();});
  }
}
