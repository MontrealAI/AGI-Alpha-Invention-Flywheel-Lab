/* SPDX-License-Identifier: Apache-2.0; ESM adapter of HARNESS return core at 1cabc5a0b650221fc140497d207e4e8bceb87215. */
'use strict';
const clean=s=>s.trim().replace(/^#{1,6}\s+/,'').replace(/^\*\*|\*\*$/g,'').trim();
function review(raw){
  if(typeof raw!=='string'||raw.length>200000)return {title:'',lead:'',opportunities:[],next:'',capacity:null};
  const lines=raw.split(/\r?\n/).map(clean), non=lines.filter(Boolean);
  const titlePattern=/^[A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ0-9 &’'\-]{2,90}\sΩ$/u;
  const section=(re)=>{const i=lines.findIndex(x=>re.test(x));if(i<0)return '';return lines.slice(i+1).join('\n').split(/^\s*\d{1,2}\.\s+\S/m)[0].trim();};
  const next=section(/^\d*\.?\s*(?:proposed next operation|next decisive experiment|next operation|next step|prochaine opération|prochaine étape|prochain essai décisif)\b/i).slice(0,1800);
  const designation=lines.findIndex(x=>/(?:research designation|propose (?:the|this) (?:research )?(?:designation|name)|nom de recherche|désignation)/i.test(x));
  let title=designation>=0?lines.slice(designation+1,designation+5).find(x=>titlePattern.test(x)):undefined;
  const portfolio=[];const rx=/^\d{1,2}\s*[—–-]\s*(.{3,100})$/u;
  for(let i=0;i<lines.length;i++){const m=lines[i].match(rx);if(!m||!titlePattern.test(m[1]))continue;const chunk=[];for(let j=i+1;j<lines.length;j++){if(rx.test(lines[j])||/^\d{1,2}\.\s/.test(lines[j])||/^(?:Smallest decisive experiments|Challenge the leading opportunity|Plus petits essais décisifs)/i.test(lines[j]))break;if(lines[j])chunk.push(lines[j]);}const asset=chunk.find(s=>/^(?:Retain|Conserver)\s*:/i.test(s));const body=chunk.filter(x=>x!==asset).slice(0,3).join('\n\n');if(body)portfolio.push({title:m[1],hypothesis:body.slice(0,1500),productiveAsset:asset?asset.replace(/^[^:]+:\s*/,'').slice(0,800):'',sourceExcerpt:chunk.join('\n').slice(0,2200)});}
  title=title||portfolio[0]?.title||'';
  let lead='';const leadSection=section(/^\d*\.?\s*(?:a new direction worth investigating|une nouvelle piste|new economic opportunity|leading opportunity)\b/i);
  if(leadSection){lead=leadSection.split(/\n\s*\n/).filter(x=>x.trim()).slice(0,3).join('\n\n').slice(0,1700);}
  else if(title){const i=lines.indexOf(title);lead=lines.slice(i+1,i+12).filter(Boolean).slice(0,3).join('\n\n').slice(0,1700);}
  if(!lead)lead=non.slice(0,5).join('\n\n').slice(0,1700);
  if(title&&!portfolio.some(x=>x.title===title))portfolio.unshift({title,hypothesis:lead,productiveAsset:'',sourceExcerpt:lead});
  const get=(r)=>{const match=lines.find(x=>r.test(x));if(!match)return null;const tail=match.split(/\t|\s{2,}/).at(-1);const n=tail.match(/^\s*(\d+)\s*(?:units?|intervals?)?\s*$/i);return n?Number(n[1]):null;};
  const lowRow=lines.find(x=>/^Recurring constrained intervals\t/i.test(x));const lowMatch=lowRow&&lowRow.match(/\t\s*(\d+)\s+out of (?:every\s+)?(\d+)\s*$/i);
  const capacity={normal:get(/^Normal computational capacity per interval\t/i),low:get(/^Constrained computational capacity\t/i),protected:get(/^Existing protected workload\t/i),job:get(/^Computational work per new job\t/i),immediate:get(/^Essential immediate work\t/i),delay:get(/^Permitted completion delay\t/i),lowCount:lowMatch?Number(lowMatch[1]):null,period:lowMatch?Number(lowMatch[2]):null};
  let model=null;try{validate(capacity);model=capacity;}catch(_){}
  return {title,lead,opportunities:portfolio.slice(0,16),next,capacity:model};
}
function validate(p){if(!p||!['normal','low','protected','job','immediate','delay','lowCount','period'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0&&p[k]<=10000)||p.period<1||p.period>60||p.delay>60||p.lowCount>p.period||p.low>p.normal||p.protected>p.low||p.job<1||p.immediate>p.job)throw new Error('Use finite whole units, a period of 1–60, delay 0–60, and valid capacity relationships.');}
function analyze(p){
 validate(p);const capacities=Array.from({length:p.period},(_,i)=>(i<p.lowCount?p.low:p.normal)-p.protected);const min=Math.min(...capacities),total=capacities.reduce((a,b)=>a+b,0);const baseline=Math.floor(min/p.job);const bound=Math.min(Math.floor(total/(p.period*p.job)),p.immediate?Math.floor(min/p.immediate):Number.MAX_SAFE_INTEGER);const deferred=p.job-p.immediate;
 function run(rate,phase){let q=Array(p.delay+1).fill(0),seen=new Set(),rows=[];for(let cycle=0;cycle<30;cycle++){const key=q.join(',');if(seen.has(key))return {ok:true,periodic:true,rows};seen.add(key);rows=[];for(let i=0;i<p.period;i++){const cap=capacities[(i+phase)%p.period],instant=rate*p.immediate;if(instant>cap)return {ok:false,reason:'immediate demand exceeds capacity'};q[p.delay]+=rate*deferred;let spare=cap-instant;for(let k=0;k<q.length;k++){const work=Math.min(spare,q[k]);q[k]-=work;spare-=work;}if(q[0]>0)return {ok:false,reason:'deadline missed'};q.shift();q.push(0);rows.push({interval:i+1,capacity:cap+p.protected,used:cap-spare+p.protected,backlog:q.reduce((a,b)=>a+b,0)});}}return {ok:false,reason:'no repeat observed in 30 cycles'};}
 // Rates without an observed repeat are conservatively withheld.
 const check=rate=>{let first;for(let phase=0;phase<p.period;phase++){const r=run(rate,phase);if(!r.ok)return r;if(phase===0)first=r;}return first;};
 let lo=baseline,hi=bound;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(check(mid).ok)lo=mid;else hi=mid-1;}const witness=check(lo);return {baseline,flexible:lo,upperBound:bound,baselinePerCycle:baseline*p.period,flexiblePerCycle:lo*p.period,additionalPerCycle:(lo-baseline)*p.period,gainPercent:baseline?(lo-baseline)/baseline*100:null,periodic:witness.ok,rows:witness.rows||[],scope:'Authored synthetic model. Contiguous constrained intervals, all start phases tested, divisible work, fixed per-job immediate and deferred work, earliest-deadline-first service. Not a real workload or economic proof.'};
}
function mountCapacity(container, model, language='en', {example=false}={}){
 const doc=container.ownerDocument, fr=language==='fr', t=(en,frText)=>fr?frText:en;
 const node=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;};
 const fields=[['normal','Normal capacity','Capacité normale'],['low','Constrained capacity','Capacité réduite'],['protected','Protected work','Travail protégé'],['job','Total work per job','Travail total par tâche'],['immediate','Immediate work per job','Travail immédiat par tâche'],['delay','Allowed delay (intervals)','Délai autorisé (intervalles)'],['lowCount','Constrained intervals','Intervalles contraints'],['period','Cycle length','Durée du cycle']];
 container.replaceChildren();container.append(node('h3','',t('Run the capacity experiment','Exécuter l’expérience de capacité')),node('p','subtle',(example?t('The inputs below are an editable authored example. ','Les paramètres ci-dessous forment un exemple construit et modifiable. '):t('The inputs below are extracted from the returned report. ','Les paramètres proviennent du rapport retourné. '))+t('The built-in calculation assumes consecutive constrained intervals; it does not execute model-supplied code.','Le calcul intégré suppose des intervalles contraints consécutifs; aucun code fourni par le modèle n’est exécuté.')));
 const form=node('div','form-grid'), inputs={};for(const [key,en,frText] of fields){const label=node('label','',t(en,frText)),input=node('input');input.type='number';input.min='0';input.step='1';input.max='10000';input.value=String(model[key]);label.append(input);inputs[key]=input;form.append(label);}container.append(form);
 const controls=node('div','button-row'), run=node('button','button primary',t('Run model','Exécuter le modèle')), reset=node('button','button secondary',t('Restore report inputs','Restaurer les paramètres'));run.type=reset.type='button';controls.append(run,reset);container.append(controls);const output=node('div','capacity-output');output.setAttribute('aria-live','polite');container.append(output);
 function render(){output.replaceChildren();try{const p=Object.fromEntries(fields.map(([k])=>[k,inputs[k].value===''?NaN:Number(inputs[k].value)])),r=analyze(p);const metrics=node('div','metrics');for(const [label,value] of [[t('Immediate-only jobs / interval','Tâches immédiates / intervalle'),r.baseline],[t('Flexible jobs / interval','Tâches flexibles / intervalle'),r.flexible],[t('Extra jobs / cycle','Tâches supplémentaires / cycle'),r.additionalPerCycle]]){const m=node('div','metric');m.append(node('span','metric-label',label),node('strong','metric-value',value));metrics.append(m);}output.append(metrics,node('p','',t('Computed increase: ','Hausse calculée : ')+(r.gainPercent===null?t('not defined with zero baseline','non définie avec une référence nulle'):r.gainPercent.toFixed(1)+'%')+' · '+t('Average-capacity upper bound: ','Borne supérieure moyenne : ')+r.upperBound));const detail=node('details'),sum=node('summary','',t('Inspect the repeating schedule','Examiner le calendrier périodique')),table=node('table','');const hr=node('tr');for(const h of [t('Interval','Intervalle'),t('Capacity','Capacité'),t('Used','Utilisée'),t('Deferred work','Travail reporté')])hr.append(node('th','',h));table.append(hr);for(const row of r.rows){const tr=node('tr');for(const val of [row.interval,row.capacity,row.used,row.backlog])tr.append(node('td','',val));table.append(tr);}detail.append(sum,table);output.append(detail,node('p','bounded-details',t('Synthetic, divisible-work scheduling model. No real-world capacity, independent validation, profit or autonomous discovery is established.','Modèle synthétique d’ordonnancement divisible. Aucune capacité réelle, validation indépendante, rentabilité ou découverte autonome n’est établie.')));return r;}catch(e){output.append(node('p','',t('Cannot run these inputs: ','Paramètres invalides : ')+e.message));return null;}}
 run.addEventListener('click',render);reset.addEventListener('click',()=>{for(const [k] of fields)inputs[k].value=model[k];render();});return render();
}
export {review, analyze, mountCapacity};

/* RELEASE PASSPORT Ω — arithmetic on the author's reported Table 2, not model execution. */
export const RELEASE_PASSPORT_SOURCE='https://arxiv.org/html/2611.23751v1#S4.T2';
const passportRows=[
  {
    "backbone": "DeepSeek-V4.1-Flash",
    "task": "SOPBench",
    "incumbents": [
      {
        "name": "All-S2",
        "saving": 86,
        "quality": 83.2,
        "time": 25
      },
      {
        "name": "Jev",
        "saving": 87,
        "quality": 84,
        "time": 23.9
      }
    ],
    "candidates": [
      {
        "name": "AnyS1 warm",
        "saving": 91,
        "quality": 84.3,
        "time": 15.6
      },
      {
        "name": "AnyS1 cold",
        "saving": 87,
        "quality": 83.2,
        "time": 21.2
      }
    ]
  },
  {
    "backbone": "DeepSeek-V4.1-Flash",
    "task": "ALFWorld",
    "incumbents": [
      {
        "name": "All-S2",
        "saving": 81,
        "quality": 96.3,
        "time": 21.3
      },
      {
        "name": "Jev",
        "saving": 84,
        "quality": 96.3,
        "time": 20.5
      }
    ],
    "candidates": [
      {
        "name": "AnyS1 warm",
        "saving": 88,
        "quality": 95.5,
        "time": 12.9
      },
      {
        "name": "AnyS1 cold",
        "saving": 85,
        "quality": 95.5,
        "time": 15.7
      }
    ]
  },
  {
    "backbone": "DeepSeek-V4.1-Flash",
    "task": "WebShop",
    "incumbents": [
      {
        "name": "All-S2",
        "saving": 76,
        "quality": 66.9,
        "secondary": 38,
        "time": 29
      },
      {
        "name": "Jev",
        "saving": 83,
        "quality": 67.1,
        "secondary": 38.6,
        "time": 17.3
      }
    ],
    "candidates": [
      {
        "name": "AnyS1 warm",
        "saving": 86,
        "quality": 68.1,
        "secondary": 38.8,
        "time": 17.1
      },
      {
        "name": "AnyS1 cold",
        "saving": 89,
        "quality": 67.9,
        "secondary": 38,
        "time": 12.7
      }
    ]
  },
  {
    "backbone": "GPT-6 Sol",
    "task": "SOPBench",
    "incumbents": [
      {
        "name": "All-S2",
        "saving": 86,
        "quality": 82.1,
        "time": 124
      }
    ],
    "candidates": [
      {
        "name": "AnyS1 warm",
        "saving": 91,
        "quality": 82.5,
        "time": 75.8
      },
      {
        "name": "AnyS1 cold",
        "saving": 88,
        "quality": 82.5,
        "time": 107
      }
    ]
  },
  {
    "backbone": "GPT-6 Sol",
    "task": "ALFWorld",
    "incumbents": [
      {
        "name": "All-S2",
        "saving": 56,
        "quality": 96.3,
        "time": 193
      }
    ],
    "candidates": [
      {
        "name": "AnyS1 warm",
        "saving": 75,
        "quality": 95.5,
        "time": 101
      },
      {
        "name": "AnyS1 cold",
        "saving": 69,
        "quality": 94,
        "time": 134
      }
    ]
  },
  {
    "backbone": "GPT-6 Sol",
    "task": "WebShop",
    "incumbents": [
      {
        "name": "All-S2",
        "saving": 72,
        "quality": 70.6,
        "secondary": 41.8,
        "time": 81.4
      }
    ],
    "candidates": [
      {
        "name": "AnyS1 warm",
        "saving": 80,
        "quality": 70.4,
        "secondary": 40,
        "time": 49.4
      },
      {
        "name": "AnyS1 cold",
        "saving": 86,
        "quality": 70.1,
        "secondary": 40.4,
        "time": 33.3
      }
    ]
  }
];
export const RELEASE_PASSPORT_ROWS=Object.freeze(passportRows.map(row=>Object.freeze({...row,incumbents:Object.freeze(row.incumbents.map(Object.freeze)),candidates:Object.freeze(row.candidates.map(Object.freeze))})));
export function compareRelease(rows,tolerance=0){
 if(!Number.isFinite(tolerance)||tolerance<0||tolerance>100||!Array.isArray(rows)||!rows.length||rows.length>200)throw Error("RELEASE_INPUT");
 const finite=(x,min,max)=>typeof x==="number"&&Number.isFinite(x)&&x>=min&&x<=max;
 const round=x=>Math.round(x*1000000)/1000000;
 const outcomes=rows.map(row=>{
  if(!row||typeof row.task!=="string"||!row.task.trim()||typeof row.backbone!=="string"||!row.backbone.trim()||!Array.isArray(row.incumbents)||!row.incumbents.length||!Array.isArray(row.candidates)||!row.candidates.length||row.incumbents.length+row.candidates.length>40)throw Error("RELEASE_ROW");
  const all=[...row.incumbents,...row.candidates],reference=row.incumbents.find(arm=>arm?.name==='All-S2');
  if(!reference)throw Error('RELEASE_REFERENCE');
  const secondary=reference.secondary!==undefined;
  if(new Set(all.map(a=>a?.name)).size!==all.length||all.some(a=>!a||typeof a.name!=="string"||!a.name.trim()||!finite(a.saving,-1000000,100)||!finite(a.quality,0,100)||!finite(a.time,0,1e12)||(secondary?!finite(a.secondary,0,100):a.secondary!==undefined)))throw Error("RELEASE_MEASUREMENT");
  const eligible=a=>round(reference.quality-a.quality)<=tolerance&&(!secondary||round(reference.secondary-a.secondary)<=tolerance);
  const order=(a,b)=>b.saving-a.saving||a.time-b.time||a.name.localeCompare(b.name);
  const baseline=row.incumbents.filter(eligible).slice().sort(order)[0],candidate=row.candidates.filter(eligible).slice().sort(order)[0]||null;
  const choose=!!candidate&&candidate.saving>baseline.saving;
  const selected=choose?candidate:baseline;
  const warm=row.candidates.find(a=>a.name==="AnyS1 warm");
  return {backbone:row.backbone,task:row.task,reference:{...reference},baseline:{...baseline},selected:{...selected},candidate:candidate?{...candidate}:null,disposition:choose?"TEST_CANDIDATE":"KEEP_INCUMBENT",incrementalSaving:choose&&baseline.saving<100?round(100*(selected.saving-baseline.saving)/(100-baseline.saving)):0,primaryDelta:round(selected.quality-baseline.quality),secondaryDelta:secondary?round(selected.secondary-baseline.secondary):null,warmVsCompiled:warm&&reference.saving<100?round(100*(warm.saving-reference.saving)/(100-reference.saving)):null,rejectedCandidates:row.candidates.filter(a=>!eligible(a)).map(a=>({name:a.name,primaryDelta:round(a.quality-reference.quality),secondaryDelta:secondary?round(a.secondary-reference.secondary):null}))};
 });
 return {schema:"frontier/release-comparison-v1",tolerance,rows:outcomes,testCount:outcomes.filter(row=>row.disposition==="TEST_CANDIDATE").length,adoption:"ABSTAIN",scope:"Arithmetic on supplied same-reference source-reported benchmark costs and point estimates; no uncertainty or complete adoption cost. No deployment or economic return established."};
}

export function mountReleasePassport(container,language='en'){
 const doc=container.ownerDocument,fr=language==='fr',t=(en,f)=>fr?f:en;
 const n=(tag,copy,cls)=>{const e=doc.createElement(tag);if(copy!==undefined)e.textContent=String(copy);if(cls)e.className=cls;return e;};
 const number=new Intl.NumberFormat(fr?'fr-CA':'en-CA',{maximumFractionDigits:1});
 const section=n('section',undefined,'fm-passport');section.setAttribute('aria-label',t('Release Passport Ω','Passeport de version Ω'));
 section.append(n('p',t('OPERATE NOW · SOURCE-REPORTED EVIDENCE','OPÉRER MAINTENANT · PREUVES RAPPORTÉES'),'ft-kicker'),n('h3','RELEASE PASSPORT Ω'),n('p',t('Which new AI capability deserves an adoption experiment? AnyS1, 18 November 2026: a native comparison of warm and cold delegation with compiled All-S2 and, where reported, Jev.','Quelle nouvelle capacité d’IA mérite un essai d’adoption ? AnyS1, 18 novembre 2026 : une comparaison locale des délégations warm et cold avec All-S2 compilé et, lorsque disponible, Jev.')));
 const source=n('a',t('Primary source · Table 2','Source primaire · tableau 2'));source.href=RELEASE_PASSPORT_SOURCE;source.target='_blank';source.rel='noopener noreferrer';section.append(source);
 const summary=n('p',undefined,'fm-passport-result');summary.setAttribute('aria-live','polite');section.append(summary);
 const detail=n('details',undefined,'fm-evidence');detail.append(n('summary',t('Operate the comparison & inspect evidence','Opérer la comparaison et examiner les preuves')));
 const label=n('label',t('Maximum allowed loss vs compiled All-S2 on each quality metric (points)','Perte maximale autorisée par rapport à All-S2 compilé sur chaque mesure de qualité (points)'));
 const select=n('select');for(const v of [0,0.5,1,2,3]){const opt=n('option',number.format(v));opt.value=String(v);select.append(opt);}label.append(select);detail.append(label,n('p',t('Among reported incumbents satisfying the floor, use the cheapest. A new candidate must satisfy the same floor and reduce reported episode cost. WebShop must satisfy both score and exact-match success. A stricter buyer may reject a trade-off against Jev even when it meets the All-S2 floor.','Parmi les méthodes de référence satisfaisant le seuil, retenir la moins coûteuse. Une nouvelle méthode doit respecter le même seuil et réduire le coût rapporté par épisode. WebShop doit satisfaire le score et la réussite exacte. Un acheteur plus exigeant peut rejeter un compromis face à Jev même s’il respecte le seuil All-S2.'),'fm-update-note'));
 const output=n('div',undefined,'fm-passport-table');detail.append(output);
 const status=n('p',undefined,'fm-update-note');status.setAttribute('role','status');
 const download=n('button',t('Download inputs, decision & source ↓','Télécharger les entrées, la décision et la source ↓'),'ft-button');download.type='button';
 detail.append(download,status);section.append(detail,n('p',t('The result identifies trials worth considering, not local performance or permission to deploy. Measure absolute costs, calibration, failures, serving overhead, independent acceptance and migration on the same authorized workload before adoption.','Le résultat identifie des essais à considérer, non des performances locales ou une autorisation de déployer. Mesurer les coûts absolus, l’étalonnage, les échecs, les frais de service, l’acceptation indépendante et la migration sur la même charge autorisée avant l’adoption.'),'fm-update-note'));
 let result;
 function paint(){
  result=compareRelease(RELEASE_PASSPORT_ROWS,Number(select.value));
  const warm=result.rows.map(r=>r.warmVsCompiled).filter(v=>v!==null);
  summary.textContent=t('Test candidates: ','Pistes à tester : ')+result.testCount+' / '+result.rows.length+' · '+t('Warm savings vs compiled: ','Économie warm par rapport à All-S2 : ')+number.format(Math.min(...warm))+'–'+number.format(Math.max(...warm))+'% · '+t('Adoption: not established','Adoption : non établie');
  const table=n('table');const caption=n('caption',t('Reported benchmark data; no fresh model run.','Données de référence rapportées ; aucune nouvelle exécution du modèle.'));table.append(caption);
  const h=table.createTHead().insertRow();for(const title of [t('Workload','Charge'),t('Best eligible incumbent','Référence admissible'),t('Decision','Décision'),t('Incremental savings','Économie supplémentaire'),t('Quality change vs incumbent (pts)','Variation de qualité (pts)')]){const th=n('th',title);th.scope='col';h.append(th);}
  const body=table.createTBody();for(const r of result.rows){const tr=body.insertRow();for(const value of [r.backbone+' · '+r.task,r.baseline.name,(r.disposition==='TEST_CANDIDATE'?t('Test ','Tester '):t('Keep ','Conserver '))+r.selected.name,number.format(r.incrementalSaving)+'%',number.format(r.primaryDelta)+(r.secondaryDelta===null?'':' / '+number.format(r.secondaryDelta))])tr.insertCell().textContent=value;}
  output.replaceChildren(table);
 }
 select.addEventListener('change',paint);download.addEventListener('click',()=>{if(container.closest('#member')?.hidden)return;const payload={source:RELEASE_PASSPORT_SOURCE,publication:'2026-11-18',table:2,inputs:RELEASE_PASSPORT_ROWS,result};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=n('a');a.href=url;a.download='FRONTIER-OMEGA-release-passport.json';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent=t('Decision and input record downloaded.','Dossier de décision et entrées téléchargés.');});
 container.append(section);paint();return result;
}
