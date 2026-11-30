/* SPDX-License-Identifier: Apache-2.0 */
/** Exact selected public observations for discovery. This module calls no model. */
import {verifyFeedBytes, safeSourceURL, sourceAge} from './frontier-terminal-core.mjs';

export const SOURCE_CONTEXT_SCHEMA = 'frontier/source-discovery-provenance-v1';
export const SOURCE_COVERAGE_SCHEMA = 'frontier/source-discovery-coverage-v1';
export const MAX_DISCOVERY_SOURCES = 30;
export const MAX_SOURCE_CONTEXT_BYTES = 256 * 1024;
const verifiedSnapshots = new WeakSet();
const encoder = new TextEncoder();
const clone = value => JSON.parse(JSON.stringify(value));
const fail = reason => { throw Error('SOURCE_DISCOVERY_' + reason); };
const freeze = value => { if(value && typeof value === 'object'){for(const child of Object.values(value))freeze(child);Object.freeze(value);}return value; };
const isDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
const isInstant = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,19) === value.slice(0,19);
const sha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const validText = (value,max) => typeof value === 'string' && value.length <= max && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value);
function plain(value,keys){
  if(!value || typeof value !== 'object' || Array.isArray(value) || ![Object.prototype,null].includes(Object.getPrototypeOf(value)))fail('OBJECT');
  if(keys && Object.keys(value).some(key=>!keys.includes(key)))fail('UNKNOWN_FIELD');
  return value;
}
function jsonData(value,depth=0){
  if(depth>16)fail('DEPTH');
  if(value===null || typeof value==='boolean')return;
  if(typeof value==='string'){if(!validText(value,32768))fail('TEXT');return;}
  if(typeof value==='number'){if(!Number.isFinite(value))fail('NUMBER');return;}
  if(Array.isArray(value)){if(value.length>1000)fail('ARRAY');for(const child of value)jsonData(child,depth+1);return;}
  plain(value);for(const [key,child] of Object.entries(value)){if(['__proto__','constructor','prototype'].includes(key))fail('KEY');jsonData(child,depth+1);}
}
function checkedCopy(value){jsonData(value);const raw=JSON.stringify(value);if(encoder.encode(raw).length>MAX_SOURCE_CONTEXT_BYTES)fail('TOO_LARGE');return JSON.parse(raw);}
function optionalDate(value){if(value===null || value===undefined || value==='')return '';if(!isDay(value)&&!isInstant(value))fail('DATE');return value;}

/** Only exact bytes passing the installed feed verifier can acquire this identity. */
export async function verifyDiscoverySnapshot(bytes,release,cryptoImpl=globalThis.crypto){
  const identity={source_commit:release?.source_commit,workflow_run:release?.workflow_run,terminal_feed_sha256:release?.terminal_feed_sha256};
  const feed=await verifyFeedBytes(bytes,identity,cryptoImpl);
  const snapshot=freeze({feed,release:identity,feedSha256:identity.terminal_feed_sha256});
  verifiedSnapshots.add(snapshot);
  return snapshot;
}

/** Validates portable context as data; supplied provenance is never execution authority. */
export function normalizeDiscoverySourceContext(value=[]){
  if(!Array.isArray(value)||value.length>MAX_DISCOVERY_SOURCES)fail('SELECTION_LIMIT');
  const result=value.map(item=>{
    plain(item,['url','title','version','sha256','publishedAt','summary','provenance']);
    if(!safeSourceURL(item.url))fail('URL');
    const row={url:item.url,title:item.title??'',version:item.version??'',sha256:item.sha256??'',publishedAt:optionalDate(item.publishedAt),summary:item.summary??''};
    if(!validText(row.title,2000)||!validText(row.version,200)||!validText(row.summary,4000)||row.sha256!==''&&!sha(row.sha256))fail('SOURCE_FIELD');
    if(item.provenance!==undefined){
      const provenance=checkedCopy(item.provenance);
      plain(provenance,['schema','selection','recordMatch','hashScope','record','update']);
      if(provenance.schema!==SOURCE_CONTEXT_SCHEMA || !['live-record','morning-update'].includes(provenance.selection)
        || !['exact-selected-version','not-in-current-snapshot','no-snapshot'].includes(provenance.recordMatch)
        || !['publisher-response-reported-by-feed','unavailable'].includes(provenance.hashScope))fail('PROVENANCE');
      if(provenance.record!==null){
        plain(provenance.record);
        if(provenance.record.url!==row.url || (provenance.record.source_version??'')!==row.version
          || (provenance.record.primary_sha256??'')!==row.sha256 || provenance.recordMatch!=='exact-selected-version')fail('RECORD_BINDING');
      }else if(provenance.recordMatch==='exact-selected-version'||row.sha256!=='')fail('RECORD_BINDING');
      if(provenance.update!==null){plain(provenance.update);if(provenance.update.sourceUrl!==row.url || (provenance.update.sourceVersion??'')!==row.version)fail('UPDATE_BINDING');}
      if((row.sha256?'publisher-response-reported-by-feed':'unavailable')!==provenance.hashScope)fail('HASH_SCOPE');
      row.provenance=provenance;
    }
    return row;
  });
  return freeze(checkedCopy(result));
}

export function normalizeDiscoverySourceCoverage(value){
  if(value===undefined || value===null)return null;
  const result=checkedCopy(value);
  plain(result,['schema','selection','selectedCount','feedRecordCount','snapshot','refreshFailed','window','morning','scope']);
  if(result.schema!==SOURCE_COVERAGE_SCHEMA || !['selected','not-selected'].includes(result.selection)
    || !Number.isSafeInteger(result.selectedCount) || result.selectedCount<0 || result.selectedCount>MAX_DISCOVERY_SOURCES
    || result.selection!==(result.selectedCount?'selected':'not-selected') || typeof result.refreshFailed!=='boolean')fail('COVERAGE');
  if(result.feedRecordCount!==null && (!Number.isSafeInteger(result.feedRecordCount)||result.feedRecordCount<0||result.feedRecordCount>200))fail('COVERAGE');
  plain(result.snapshot,['bytesVerified','sourceCommit','workflowRun','feedSha256','checkedAt','status','age']);
  const s=result.snapshot;
  if(typeof s.bytesVerified!=='boolean'||!['complete','partial','empty','unavailable'].includes(s.status)||!['recent','stale','unknown','future'].includes(s.age))fail('COVERAGE');
  if(s.bytesVerified){if(!/^[a-f0-9]{40}$/.test(s.sourceCommit)||!sha(s.feedSha256)||!isInstant(s.checkedAt)||!validText(s.workflowRun,100))fail('SNAPSHOT');}
  else if([s.sourceCommit,s.workflowRun,s.feedSha256,s.checkedAt].some(v=>v!==null))fail('UNVERIFIED_SNAPSHOT');
  if(result.window!==null){plain(result.window,['from','to','basis']);if(!isInstant(result.window.from)||!isInstant(result.window.to)||Date.parse(result.window.from)>=Date.parse(result.window.to)||!validText(result.window.basis,100))fail('WINDOW');}
  if(result.morning!==null)plain(result.morning);
  if(!validText(result.scope,2000))fail('COVERAGE');
  return freeze(result);
}

function description(update,row){
  const lines=['Read the exact primary source before inferring a changed capability. These observations establish source identity, metadata and access, not reproduction, novelty, advantage or commercial value.'];
  if(update){
    const kinds=update.kinds||[update.kind];
    if(kinds.includes('watch-intake'))lines.push('Added to this selected public watch; the underlying source may be older.');
    if(kinds.includes('source-added'))lines.push('First observed in this browser history; not necessarily a newly published source.');
    if(kinds.includes('version-added'))lines.push('A different selected source version was observed; whether it improves any capability still requires investigation.');
    if(kinds.includes('metadata-revised'))lines.push('Source metadata changed; this alone establishes no capability gain.');
    if(update.availabilityOnly)lines.push('Only source access changed. This is not a new capability event.');
    if(update.publishedPrecision==='day')lines.push('The publication day is known; the exact publication time is unknown.');
  }
  if(!row)lines.push('This selected observation is not matched to the current verified feed. Its record is supplied from the displayed morning history or editorial evidence, without a current source-response digest.');
  else if(row.source_status!=='available')lines.push('The latest source check did not succeed. Any retained title, date and digest describe earlier metadata from this exact selected version.');
  return lines.join(' ');
}

/** Build from explicitly selected IDs or displayed morning entries; never selects on behalf of a member. */
export function buildSourceDiscoveryContext({snapshot=null,recordIds=[],updates=[],coverage=null,window=null,now=Date.now(),refreshFailed=false}={}){
  if(snapshot!==null && !verifiedSnapshots.has(snapshot))fail('UNVERIFIED_SNAPSHOT');
  const time=typeof now==='string'?Date.parse(now):now;if(!Number.isFinite(time))fail('NOW');
  if(!Array.isArray(recordIds)||!Array.isArray(updates)||recordIds.length+updates.length>MAX_DISCOVERY_SOURCES)fail('SELECTION_LIMIT');
  if(new Set(recordIds).size!==recordIds.length || recordIds.some(id=>!validText(id,160)))fail('SELECTION');
  const feed=snapshot?.feed,selected=[],seen=new Set();
  function keep(row,update){
    const url=update?.sourceUrl??row?.url,version=update?.sourceVersion??row?.source_version??'';
    if(!safeSourceURL(url))fail('URL');
    const key=JSON.stringify([url,version]);if(seen.has(key))fail('DUPLICATE_SELECTION');seen.add(key);
    const title=update?.title??row?.title??'',publishedAt=update?.publishedAt??row?.source_published_at??'';
    selected.push({url,title,version,sha256:row?.primary_sha256??'',publishedAt:optionalDate(publishedAt),summary:description(update,row),
      provenance:{schema:SOURCE_CONTEXT_SCHEMA,selection:update?'morning-update':'live-record',recordMatch:row?'exact-selected-version':snapshot?'not-in-current-snapshot':'no-snapshot',
        hashScope:row?.primary_sha256?'publisher-response-reported-by-feed':'unavailable',record:row?clone(row):null,update:update?checkedCopy(update):null}});
  }
  for(const id of recordIds){const row=feed?.records.find(row=>row.id===id);if(!row)fail('SOURCE_NOT_SELECTED');keep(row,null);}
  for(const input of updates){
    const update=checkedCopy(input);plain(update);
    if(!validText(update.sourceVersion??'',200)||!Array.isArray(update.events)||!Array.isArray(update.kinds)||typeof update.availabilityOnly!=='boolean')fail('UPDATE');
    const row=feed?.records.find(row=>row.url===update.sourceUrl&&(row.source_version??'')===(update.sourceVersion??''));
    keep(row||null,update);
  }
  const sourceContext=normalizeDiscoverySourceContext(selected);
  const sourceCoverage=normalizeDiscoverySourceCoverage({schema:SOURCE_COVERAGE_SCHEMA,selection:selected.length?'selected':'not-selected',selectedCount:selected.length,
    feedRecordCount:feed?.records.length??null,snapshot:feed?{bytesVerified:true,sourceCommit:snapshot.release.source_commit,workflowRun:String(snapshot.release.workflow_run),feedSha256:snapshot.feedSha256,checkedAt:feed.checked_at,status:feed.status,age:sourceAge(feed.checked_at,time)}
      :{bytesVerified:false,sourceCommit:null,workflowRun:null,feedSha256:null,checkedAt:null,status:'unavailable',age:'unknown'},
    refreshFailed:Boolean(refreshFailed),window:window===null?null:checkedCopy(window),morning:coverage===null?null:checkedCopy(coverage),
    scope:'Explicitly selected public observations. The watch covers selected sources, not the entire frontier. No source text was retrieved by this preparation. Source-response hashes are recorded by the publisher feed; only the supplied feed bytes were verified here.'});
  if(encoder.encode(JSON.stringify({sourceContext,sourceCoverage})).length>MAX_SOURCE_CONTEXT_BYTES)fail('TOO_LARGE');
  return freeze({sourceContext,sourceCoverage});
}
