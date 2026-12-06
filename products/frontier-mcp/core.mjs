/* SPDX-License-Identifier: Apache-2.0 */
import {webcrypto} from 'node:crypto';
import {terminalEdition} from '../../docs/research/frontier-omega-alpha/frontier-terminal-editorial.mjs';
import {economyEdition} from '../../docs/research/frontier-omega-alpha/frontier-economy-editorial.mjs';
import {validateEdition,verifyFeedBytes,safeInstrumentURL,localized,MAX_FEED_BYTES} from '../../docs/research/frontier-omega-alpha/frontier-terminal-core.mjs';
import {validateEconomyEdition} from '../../docs/research/frontier-omega-alpha/frontier-economy-core.mjs';
import {buildMorningBrief} from '../../docs/research/frontier-omega-alpha/frontier-morning-core.mjs';
import {analyze} from '../../docs/research/frontier-omega-alpha/economic-return-core.mjs';

export const SITE='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/frontier-omega-alpha/';
const SOURCE='https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/blob/edbbbbe5c20e1bc8a61b599c6419c3727ba2f368/docs/research/frontier-omega-alpha/';
const terminal=validateEdition(structuredClone(terminalEdition)),economy=validateEconomyEdition(economyEdition,terminal);
const scope='Public reviewed research and source metadata only. Proposed value, ownership, operating access and realized economic returns are not established.';
const norm=value=>String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
function language(lang){if(!['en','fr'].includes(lang))throw Error('INVALID_LANGUAGE');return lang;}
function limitOf(limit,max=20){if(!Number.isInteger(limit)||limit<1||limit>max)throw Error('INVALID_LIMIT');return limit;}
function source(row){
 if(typeof row==='string')return {url:row};
 return {url:row.url,title:row.title??'',publisher:row.publisher??'',sourceDate:row.sourceDate??null};
}
function catalogue(lang='en'){
 language(lang);const tr=value=>localized(value,lang);
 const signal=terminal.signals.map(row=>({
  id:'signal:'+row.id,kind:'reviewed-signal',title:tr(row.headline),domain:row.domain,evidence:row.evidence,sourceDate:row.sourceDate,
  reported:tr(row.reported),outcome:tr(row.possibility),beneficiary:tr(row.beneficiary),missingMeans:tr(row.missingMeans),
  whyInteresting:tr(row.exceptionalBecause),capturePath:tr(row.captureRoute),strongestAlternative:tr(row.strongestAlternative),
  nextAction:tr(row.nextAction),retainedAsset:tr(row.retainedAsset),limits:tr(row.limits),
  sources:[{...source(row.source),sourceDate:row.sourceDate},...(row.additionalSources??[]).map(source)],
  url:SOURCE+'frontier-terminal-editorial.mjs',instrument:safeInstrumentURL(tr(row.toolHref))||null,capabilities:row.capabilities
 }));
 const constructions=economy.constructions.map(row=>({
  id:'construction:'+row.id,kind:'proposed-arrangement',title:tr(row.title),domain:row.domain,evidence:'hypothesis',sourceDate:row.sourceDate,
  reported:tr(row.reported),outcome:tr(row.outcome),beneficiary:tr(row.beneficiary),missingMeans:tr(row.missingMeans),
  obstruction:tr(row.obstruction),arrangement:tr(row.arrangement),whyInteresting:tr(row.exceptionalBecause),
  capturePath:tr(row.capturePath),strongestAlternative:tr(row.strongestAlternative),nextAction:tr(row.decisiveExperiment),
  retainedAsset:tr(row.retainedAsset),successor:tr(row.successor),limits:tr(row.limits),sources:row.sources.map(source),
  participants:row.participants.map(p=>Object.fromEntries(['role','contribution','outsideOption','reasonToJoin'].map(k=>[k,tr(p[k])]))),
  url:SOURCE+'frontier-economy-editorial.mjs',capabilities:row.capabilities
 }));
 return [...constructions,...signal];
}
export function findOpportunities({query='',lang='en',limit=10}={}){
 if(typeof query!=='string'||query.length>500)throw Error('INVALID_QUERY');
 const terms=norm(query).trim().split(/\s+/u).filter(Boolean),rows=catalogue(lang);
 const matches=rows.filter(row=>{
  const haystack=norm([row.title,row.outcome,row.beneficiary,row.missingMeans,row.domain,...row.capabilities].join(' '));
  return terms.every(term=>haystack.includes(term));
 });
 return {scope,editorialDate:terminal.editionDate,economyReview:economy.checkedAt,total:matches.length,opportunities:matches.slice(0,limitOf(limit)).map(row=>({
  id:row.id,title:row.title,kind:row.kind,domain:row.domain,evidence:row.evidence,outcome:row.outcome,beneficiary:row.beneficiary,
  missingMeans:row.missingMeans,capturePath:row.capturePath,nextAction:row.nextAction,sourceDate:row.sourceDate,url:row.url
 }))};
}
export function getOpportunity({id,lang='en'}){
 if(typeof id!=='string'||id.length>160)throw Error('INVALID_ID');
 const row=catalogue(lang).find(item=>item.id===id);
 if(!row)throw Error('UNKNOWN_OPPORTUNITY');
 return {scope,editorialDate:terminal.editionDate,economyReview:economy.checkedAt,...row};
}
export function searchCatalogue(query){
 if(typeof query!=='string'||query.length>500||!query.trim())return {results:[]};
 const rows=[...findOpportunities({query,lang:'en',limit:20}).opportunities,...findOpportunities({query,lang:'fr',limit:20}).opportunities];
 return {results:[...new Map(rows.map(row=>[row.id,{id:row.id,title:row.title,url:row.url}])).values()].slice(0,20)};
}
export function fetchCatalogue(id){
 const row=getOpportunity({id});
 return {id:row.id,title:row.title,url:row.url,text:JSON.stringify(row,null,2),metadata:{evidence:row.evidence,sourceDate:row.sourceDate}};
}
export function listProductiveInstruments(lang='en'){
 return {scope,publicInstruments:catalogue(lang).filter(row=>row.instrument).map(row=>({
  id:row.id,title:row.title,url:new URL(row.instrument,SITE).href,retainedAsset:row.retainedAsset,evidence:row.evidence,limits:row.limits,sources:row.sources
 }))};
}
async function boundedBytes(filename,max,fetchImpl){
 const response=await fetchImpl(SITE+filename,{redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('SOURCE_UNAVAILABLE');
 const declared=response.headers.get('content-length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>max))throw Error('SOURCE_SIZE');
 const reader=response.body?.getReader();if(!reader)throw Error('SOURCE_BODY');
 const chunks=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max)throw Error('SOURCE_SIZE');chunks.push(value);}}
 finally{await reader.cancel().catch(()=>{});}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}return bytes;
}
export async function loadVerifiedFeed(fetchImpl=globalThis.fetch){
 const [manifest,bytes]=await Promise.all([boundedBytes('atlas-release.json',32768,fetchImpl),boundedBytes('frontier-feed.json',MAX_FEED_BYTES,fetchImpl)]);
 const release=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(manifest));
 const feed=await verifyFeedBytes(bytes,release,webcrypto);
 return {feed,binding:{sourceCommit:release.source_commit,workflowRun:String(release.workflow_run),feedSha256:release.terminal_feed_sha256}};
}
export async function getFrontierDelta({hours=24,limit=20,lang='en'}={}, {load=loadVerifiedFeed,now=Date.now()}={}){
 language(lang);limitOf(limit,40);
 if(!Number.isInteger(hours)||hours<1||hours>168||!Number.isFinite(now))throw Error('INVALID_WINDOW');
 let feed=null,binding=null,feedError=false;
 try{({feed,binding}=await load());}catch{feedError=true;}
 const brief=buildMorningBrief({now,windowStart:now-hours*3600000,feed,feedError,terminalEdition:terminal,economyEdition:economy});
 const updates=brief.updates.map(row=>({
  id:row.id,title:row.title,url:row.sourceUrl,version:row.sourceVersion,sourceStatus:row.sourceStatus,
  publication:row.publishedAt,publicationPrecision:row.publishedPrecision,watchIntake:row.intakeObservedAt,
  events:row.events,availabilityOnly:row.availabilityOnly,capabilityGainEstablished:false
 }));
 return {scope,window:brief.window,coverage:brief.coverage,binding,editorialDate:terminal.editionDate,totalUpdates:updates.length,updates:updates.slice(0,limit),
  relatedDirections:brief.openings.filter(row=>row.updateIds.length).map(row=>({
   id:(row.constructionId?'construction:':'signal:')+row.id,title:localized(row.title,lang),whyNow:localized(row.whyNow,lang),
   sourceUpdateIds:row.updateIds,evidence:row.evidence
  })),
  notice:'Dates represent publication, watch intake or observations, not a demonstrated change in capability. This stateless server has no private observation history. On unavailable or stale feed, coverage is explicitly incomplete.'};
}
export function runCapacityScenario(input){
 // Existing bounded mathematical model; never run model-supplied programs.
 const fields=['normal','low','protected','job','immediate','delay','lowCount','period'];
 if(!input||typeof input!=='object'||Object.keys(input).length!==fields.length||fields.some(k=>!Object.hasOwn(input,k)))throw Error('INVALID_CAPACITY_INPUT');
 const result=analyze(input);
 return {scope:'Synthetic divisibility and deadline scheduling calculation; not operational or financial evidence.',inputs:{...input},result};
}
