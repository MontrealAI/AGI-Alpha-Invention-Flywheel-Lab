/* SPDX-License-Identifier: Apache-2.0 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client';
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio';
import {SITE,findOpportunities,getOpportunity,searchCatalogue,fetchCatalogue,listProductiveInstruments,loadVerifiedFeed,getFrontierDelta,runCapacityScenario} from '../core.mjs';
import {createFrontierHttpServer,createFrontierServer} from '../server.mjs';
import {fileURLToPath} from 'node:url';
const sample={normal:100,low:70,protected:40,job:4,immediate:1,delay:2,lowCount:3,period:12};
test('canonical public catalogue and bilingual evidence',()=>{
 const en=findOpportunities({limit:20}),fr=findOpportunities({lang:'fr',limit:20});
 assert.ok(en.total>=7);assert.equal(fr.total,en.total);
 assert.deepEqual(en.opportunities.map(x=>x.id),fr.opportunities.map(x=>x.id));
 for(const row of en.opportunities){
  const full=getOpportunity({id:row.id});
  assert.ok(full.sources.length&&full.strongestAlternative&&full.limits&&full.capturePath&&full.nextAction);
  if(row.kind==='proposed-arrangement')assert.equal(row.evidence,'hypothesis');
 }
 const hits=searchCatalogue('compute');assert.ok(hits.results.length);
 const found=fetchCatalogue(hits.results[0].id);assert.ok(found.text.includes('limits'));assert.equal(found.url,hits.results[0].url);
 assert.throws(()=>fetchCatalogue('../../private/config.json'),/UNKNOWN_OPPORTUNITY/);
 assert.ok(listProductiveInstruments().publicInstruments.every(row=>row.url.startsWith(SITE)));
 assert.equal(findOpportunities({query:'a completely unmatched gibberish phrase'}).total,0);
});
function feedFixture(){
 const checked=new Date(Date.now()-60000).toISOString();
 const feed={schema:'frontier-omega-alpha/terminal-feed-v1',checked_at:checked,source_commit:'a'.repeat(40),workflow_run:'123',status:'complete',records:[{
  id:'arxiv:2611.34584v1',source_version:'2611.34584v1',url:'https://arxiv.org/abs/2611.34584v1',title:'Fixture source observation',
  source_status:'available',metadata_status:'current',source_checked_at:checked,source_fetched_at:checked,
  primary_sha256:'b'.repeat(64),source_published_at:checked,source_published_precision:'second',intake_observed_at:checked
 }]};
 const bytes=JSON.stringify(feed),release={source_commit:feed.source_commit,workflow_run:feed.workflow_run,terminal_feed_sha256:createHash('sha256').update(bytes).digest('hex')};
 return {feed,bytes,release};
}
test('release digest and incomplete-feed fallback',async()=>{
 const {feed,bytes,release}=feedFixture(),seen=[];
 const fetchImpl=async(url,options)=>{
  seen.push(url);assert.equal(options.redirect,'error');assert.equal(options.credentials,'omit');
  return new Response(url.endsWith('atlas-release.json')?JSON.stringify(release):bytes);
 };
 const loaded=await loadVerifiedFeed(fetchImpl);assert.deepEqual(loaded.feed,feed);
 assert.deepEqual(seen.sort(),[SITE+'atlas-release.json',SITE+'frontier-feed.json'].sort());
 const delta=await getFrontierDelta({hours:24},{load:async()=>loaded});
 assert.equal(delta.coverage.feedStatus,'complete');assert.equal(delta.binding.feedSha256,release.terminal_feed_sha256);
 assert.ok(delta.updates.some(x=>x.title==='Fixture source observation'&&x.capabilityGainEstablished===false));
 await assert.rejects(loadVerifiedFeed(async url=>new Response(url.endsWith('atlas-release.json')?JSON.stringify(release):bytes+' ')),/integrity/i);
 const offline=await getFrontierDelta({}, {load:async()=>{throw Error('offline');}});
 assert.equal(offline.binding,null);assert.equal(offline.coverage.refreshFailed,true);assert.equal(offline.coverage.feedStatus,'unavailable');
});
test('bounded calculation and invalid inputs',()=>{
 const r=runCapacityScenario(sample);
 assert.equal(r.result.baseline,7);assert.ok(r.result.flexible>=r.result.baseline);assert.ok(r.result.rows.length);
 assert.throws(()=>runCapacityScenario({...sample,period:0}));
 assert.throws(()=>runCapacityScenario({...sample,arbitraryCode:'alert(1)'}));
});
const expected=['fetch','find_opportunities','get_frontier_delta','get_opportunity','list_productive_instruments','run_capacity_scenario','search'];
const call=async(client,name,args)=>{const r=await client.callTool({name,arguments:args});assert.notEqual(r.isError,true);return r.structuredContent??JSON.parse(r.content[0].text);};
async function qualify(client){
 const tools=(await client.listTools()).tools;
 assert.deepEqual(tools.map(x=>x.name).sort(),expected);
 assert.ok(tools.every(x=>x.annotations.readOnlyHint===true&&x.annotations.destructiveHint===false));
 const list=await call(client,'find_opportunities',{limit:2});assert.equal(list.opportunities.length,2);
 const found=await call(client,'get_opportunity',{id:list.opportunities[0].id});assert.ok(found.capturePath);
 const r=await call(client,'run_capacity_scenario',sample);assert.equal(r.result.baseline,7);
 const bad=await client.callTool({name:'fetch',arguments:{id:'../../private/config.json'}});assert.equal(bad.isError,true);
 const hits=await call(client,'search',{query:'compute'});assert.ok(hits.results.length);
 const record=await call(client,'fetch',{id:hits.results[0].id});assert.ok(record.text.includes('strongestAlternative'));
}
for(const mode of ['legacy','auto'])test('MCP HTTP round trip: '+mode,{timeout:30000},async()=>{
 const server=createFrontierHttpServer(()=>createFrontierServer({delta:async()=>({coverage:{feedStatus:'empty'},notice:'Authored transport fixture only'})}));
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const url=new URL('http://127.0.0.1:'+server.address().port+'/mcp');
 const client=new Client({name:'frontier-gateway-test',version:'0.1.0'},{versionNegotiation:{mode}});
 try{
  await client.connect(new StreamableHTTPClientTransport(url));await qualify(client);
  const delta=await call(client,'get_frontier_delta',{});assert.equal(delta.coverage.feedStatus,'empty');
  const rejected=await fetch(url,{method:'POST',headers:{origin:'https://untrusted.example','content-type':'application/json'},body:'{}'});
  assert.equal(rejected.status,403);
 }finally{await client.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
test('HTTP enforces the same body limit for declared and streamed requests',async()=>{
 const server=createFrontierHttpServer();
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const url=new URL('http://127.0.0.1:'+server.address().port+'/mcp');
 const body=Buffer.alloc(64*1024+1,0x20);
 const options={method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout(5000)};
 try{
  const declared=await fetch(url,{...options,body});
  assert.equal(declared.status,413);
  const streamed=await fetch(url,{...options,duplex:'half',body:new ReadableStream({
   start(controller){
    controller.enqueue(body.subarray(0,32*1024));
    controller.enqueue(body.subarray(32*1024));
    controller.close();
   }
  })});
  assert.equal(streamed.status,413);
  await streamed.body?.cancel();
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
test('stdio round trip',{timeout:30000},async()=>{
 const client=new Client({name:'frontier-local-test',version:'0.1.0'});
 const script=process.env.FRONTIER_PACKAGED_SERVER||fileURLToPath(new URL('../server.mjs',import.meta.url));
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[script],stderr:'inherit'}));
  await qualify(client);
 }finally{await client.close();}
});

test('repository marketplace has one explicit installable plugin path and a loopback-only connection',async()=>{
 const {readFile}=await import('node:fs/promises');
 const repoRoot=new URL('../../../',import.meta.url);
 const read=async path=>JSON.parse(await readFile(new URL(path,repoRoot),'utf8'));
 const market=await read('.agents/plugins/marketplace.json');
 assert.equal(market.name,'montreal-ai-frontier');
 assert.equal(market.plugins.length,1);
 const entry=market.plugins[0];
 assert.equal(entry.name,'frontier-omega');
 assert.deepEqual(entry.source,{source:'local',path:'./plugins/frontier-omega'});
 assert.equal(entry.policy.installation,'AVAILABLE');
 assert.equal(entry.policy.authentication,'ON_INSTALL');
 const plugin=await read('plugins/frontier-omega/plugin.json');
 assert.equal(plugin.name,entry.name);
 assert.equal(plugin.extensions['com.openai'].requires_local_executor,true);
 const bundled=await read('products/frontier-mcp/plugin/plugin.json');
 assert.equal(bundled.extensions['com.openai'].requires_local_executor,true);
 const mcp=await read('plugins/frontier-omega/mcp.json');
 assert.deepEqual(mcp.mcpServers['frontier-omega'],{type:'streamable-http',url:'http://127.0.0.1:38501/mcp'});
 for(const skill of ['connect-frontier','frontier-discovery']){
  const raw=await readFile(new URL('plugins/frontier-omega/skills/'+skill+'/SKILL.md',repoRoot),'utf8');
  assert.ok(raw.startsWith('---\n'));
 }
});
