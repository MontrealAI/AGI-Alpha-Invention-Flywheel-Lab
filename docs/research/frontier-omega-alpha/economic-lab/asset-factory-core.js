/* SPDX-License-Identifier: Apache-2.0
 * Copyright 2026 Vincent Boucher / MONTREAL.AI / QUEBEC.AI
 * Productive enclosure and shop-planning prototype. No network or financial effects.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FrontierAssetFactory = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function createFactory() {
  'use strict';
  const VERSION = '1.0.0';
  const RECIPE_SCHEMA = 'frontier/enclosure-recipe-v1';
  const DEFAULT_INPUT = Object.freeze({width:600,height:800,depth:400,thickness:18,quantity:4,
    materialPricePerM2:35,cutSpeedMmPerMinute:1200,assemblyMinutesPerUnit:24,
    setupMinutesPerBatch:12,wastePercent:10,cuttingRatePerHour:60,assemblyRatePerHour:45,markupPercent:30});
  const DEFAULT_CAPACITIES = Object.freeze({cuttingMinutesPerDay:240,assemblyMinutesPerDay:120,
    workdayMinutes:480,horizonDays:10,materialAvailableM2:100});
  const SPEC_KEYS = Object.keys(DEFAULT_INPUT).filter(k => k !== 'quantity');
  const SCOPE = 'Concept and manufacturing-planning prototype for a closed six-panel butt-jointed enclosure. Net panel area is geometric; the editable waste allowance is not sheet nesting or a kerf calculation. Joints, fasteners, load capacity, machining, safety and actual fabrication are not certified. Prices, rates, time and capacity are scenario inputs; quotes are nonbinding estimates.';
  const POLICY = 'Earliest due date, then original input order. Each work order is one batch: setup and all cutting precede assembly. Cutting and assembly have independent daily windows starting at minute zero of the same workday. Stages may pause between days. No interleaving on a resource within an order stage; no schedule optimality is claimed.';
  const EPS = 1e-9;
  function need(ok, message) { if (!ok) throw new Error(message); }
  function plain(x) { return x !== null && typeof x === 'object' && !Array.isArray(x) && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null); }
  function number(x, label, positive=false) {
    need(typeof x === 'number' && Number.isFinite(x) && (positive ? x > 0 : x >= 0), label + ' must be a finite ' + (positive ? 'positive' : 'nonnegative') + ' number.');
    need(!Number.isInteger(x) || Number.isSafeInteger(x), label + ' exceeds exact numeric representation.');
    return x;
  }
  function integer(x, label, positive=true) { number(x,label,positive); need(Number.isSafeInteger(x),label+' must be an integer.'); return x; }
  function canonical(value, depth=0) {
    need(depth <= 40,'Data nesting is too deep.');
    if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
    if (typeof value === 'number') { need(Number.isFinite(value),'Data contains a nonfinite number.'); return JSON.stringify(value); }
    if (Array.isArray(value)) return '[' + value.map(v=>canonical(v,depth+1)).join(',') + ']';
    need(plain(value),'Only plain JSON data is supported.');
    const keys=Object.keys(value).sort();
    need(keys.every(k=>!['__proto__','constructor','prototype'].includes(k)),'Unsafe data key.');
    return '{' + keys.map(k=>JSON.stringify(k)+':'+canonical(value[k],depth+1)).join(',') + '}';
  }
  function clone(value) { return JSON.parse(canonical(value)); }
  function freeze(value) { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; }
  // SHA-256 over UTF-8: identities bind actual recipe content, not a displayed label.
  function sha256(text) {
    const bytes = new TextEncoder().encode(text);
    const k=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const data=new Uint8Array(Math.ceil((bytes.length+9)/64)*64); data.set(bytes); data[bytes.length]=128;
    const dv=new DataView(data.buffer), bitLength=bytes.length*8;
    dv.setUint32(data.length-8,Math.floor(bitLength/4294967296)); dv.setUint32(data.length-4,bitLength>>>0);
    const rot=(x,n)=>(x>>>n)|(x<<(32-n)), w=new Uint32Array(64);
    for(let offset=0;offset<data.length;offset+=64) {
      for(let i=0;i<16;i++) w[i]=dv.getUint32(offset+i*4);
      for(let i=16;i<64;i++) { const a=w[i-15],b=w[i-2]; w[i]=(w[i-16]+(rot(a,7)^rot(a,18)^(a>>>3))+w[i-7]+(rot(b,17)^rot(b,19)^(b>>>10)))>>>0; }
      let [a,b,c,d,e,f,g,hh]=h;
      for(let i=0;i<64;i++) {
        const t1=(hh+(rot(e,6)^rot(e,11)^rot(e,25))+((e&f)^(~e&g))+k[i]+w[i])>>>0;
        const t2=((rot(a,2)^rot(a,13)^rot(a,22))+((a&b)^(a&c)^(b&c)))>>>0;
        hh=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;
      }
      [a,b,c,d,e,f,g,hh].forEach((v,i)=>{h[i]=(h[i]+v)>>>0;});
    }
    return h.map(v=>v.toString(16).padStart(8,'0')).join('');
  }
  function fingerprint(value) { return sha256(canonical(value)); }
  function finiteDerived(value, label) { need(Number.isFinite(value) && value >= 0 && (!Number.isInteger(value)||Number.isSafeInteger(value)),label+' exceeds supported numerical precision.'); return value; }
  function cash(value) { const cents=finiteDerived(value,'Scenario monetary amount')*100; need(Number.isFinite(cents)&&cents<=Number.MAX_SAFE_INTEGER,'Scenario monetary amount exceeds cent precision.'); return Math.round(cents)/100; }
  function normalizeInput(input={}) {
    need(plain(input),'Enclosure input must be an object.');
    need(Object.keys(input).every(k=>Object.hasOwn(DEFAULT_INPUT,k)),'Unknown enclosure input field.');
    const p={...DEFAULT_INPUT,...clone(input)};
    for(const k of Object.keys(p)) number(p[k],k,['width','height','depth','thickness','cutSpeedMmPerMinute'].includes(k));
    integer(p.quantity,'quantity');
    need(p.width>2*p.thickness && p.height>2*p.thickness && p.depth>2*p.thickness,'Each external dimension must exceed twice the panel thickness.');
    return p;
  }
  function panel(id,name,widthMm,heightMm,t,originMm,sizeMm) {
    return {id,name,widthMm,heightMm,thicknessMm:t,originMm,sizeMm,
      areaM2:finiteDerived(widthMm*heightMm/1e6,'Panel area'),perimeterMm:finiteDerived(2*(widthMm+heightMm),'Panel perimeter')};
  }
  function makeRecipe(p) {
    const W=p.width,H=p.height,D=p.depth,T=p.thickness;
    const panels=[
      panel('front','Front',W,H,T,[0,0,0],[W,T,H]),
      panel('back','Back',W,H,T,[0,D-T,0],[W,T,H]),
      panel('left','Left',D-2*T,H,T,[0,T,0],[T,D-2*T,H]),
      panel('right','Right',D-2*T,H,T,[W-T,T,0],[T,D-2*T,H]),
      panel('bottom','Bottom',W-2*T,D-2*T,T,[T,T,0],[W-2*T,D-2*T,T]),
      panel('top','Top',W-2*T,D-2*T,T,[T,T,H-T],[W-2*T,D-2*T,T])
    ];
    const area=panels.reduce((n,x)=>n+x.areaM2,0),length=panels.reduce((n,x)=>n+x.perimeterMm,0);
    const planned=finiteDerived(area*(1+p.wastePercent/100),'Planned material area');
    const body={schema:RECIPE_SCHEMA,units:{geometry:'mm',area:'m2',time:'minutes',currency:'CAD'},
      spec:Object.fromEntries(SPEC_KEYS.map(k=>[k,p[k]])),panels,
      material:{netAreaM2PerUnit:area,plannedAreaM2PerUnit:planned,costPerUnit:finiteDerived(planned*p.materialPricePerM2,'Material cost'),wastePercent:p.wastePercent},
      operations:{cutLengthMmPerUnit:length,cuttingMinutesPerUnit:finiteDerived(length/p.cutSpeedMmPerMinute,'Cutting time'),assemblyMinutesPerUnit:p.assemblyMinutesPerUnit,setupMinutesPerBatch:p.setupMinutesPerBatch},scope:SCOPE};
    const hash=fingerprint(body);
    return freeze({...body,id:'enclosure-'+hash.slice(0,16),sha256:hash});
  }
  function generateEnclosure(input={}) {
    const p=normalizeInput(input),recipe=makeRecipe(p),q=p.quantity;
    const cutting=finiteDerived(recipe.operations.cuttingMinutesPerUnit*q+p.setupMinutesPerBatch,'Batch cutting time');
    const assembly=finiteDerived(p.assemblyMinutesPerUnit*q,'Batch assembly time');
    const materialCost=finiteDerived(recipe.material.costPerUnit*q,'Batch material cost');
    const processing=finiteDerived(cutting*p.cuttingRatePerHour/60+assembly*p.assemblyRatePerHour/60,'Processing cost');
    const modeled=finiteDerived(materialCost+processing,'Modeled cost');
    return {recipe,quantity:q,bom:recipe.panels.map(x=>({panelId:x.id,name:x.name,widthMm:x.widthMm,heightMm:x.heightMm,thicknessMm:x.thicknessMm,quantity:q,areaM2Unit:x.areaM2,areaM2Total:finiteDerived(x.areaM2*q,'Batch panel area')})),
      totals:{panelCount:finiteDerived(6*q,'Panel count'),netAreaM2:finiteDerived(recipe.material.netAreaM2PerUnit*q,'Batch net area'),plannedMaterialM2:finiteDerived(recipe.material.plannedAreaM2PerUnit*q,'Batch planned area'),materialCost:cash(materialCost),cutLengthMm:finiteDerived(recipe.operations.cutLengthMmPerUnit*q,'Batch cut length'),cuttingMinutes:cutting,assemblyMinutes:assembly,totalProcessingMinutes:finiteDerived(cutting+assembly,'Total processing time'),processingCost:cash(processing),modeledCost:cash(modeled),quoteTotal:cash(modeled*(1+p.markupPercent/100))},
      warnings:[SCOPE,'Quantity scales the panels and per-unit operations; cutting setup is counted once for this batch. Scenario cost excludes unspecified obligations such as tax, delivery and certification.']};
  }
  function importRecipe(value) {
    let supplied=value;
    if(typeof value==='string') { need(value.length<=200000,'Recipe exceeds the local input envelope.'); try {supplied=JSON.parse(value);} catch {throw new Error('Recipe must contain valid JSON.');} }
    need(plain(supplied)&&supplied.schema===RECIPE_SCHEMA&&plain(supplied.spec),'Unsupported recipe.');
    need(Object.keys(supplied.spec).length===SPEC_KEYS.length&&SPEC_KEYS.every(k=>Object.hasOwn(supplied.spec,k)),'Recipe specification is incomplete.');
    const expected=makeRecipe(normalizeInput({...supplied.spec,quantity:1}));
    need(canonical(supplied)===canonical(expected),'Recipe content or fingerprint does not match its recomputed geometry and operations.');
    return expected;
  }
  function capacities(raw={}) {
    need(plain(raw),'Capacities must be an object.');
    need(Object.keys(raw).every(k=>Object.hasOwn(DEFAULT_CAPACITIES,k)||k==='maxSegments'),'Unknown capacity field.');
    const c={...DEFAULT_CAPACITIES,...clone(raw),maxSegments:raw.maxSegments===undefined?20000:raw.maxSegments};
    number(c.workdayMinutes,'workdayMinutes',true); integer(c.horizonDays,'horizonDays'); integer(c.maxSegments,'maxSegments');
    number(c.cuttingMinutesPerDay,'cuttingMinutesPerDay'); number(c.assemblyMinutesPerDay,'assemblyMinutesPerDay');
    need(c.cuttingMinutesPerDay<=c.workdayMinutes&&c.assemblyMinutesPerDay<=c.workdayMinutes,'Daily capacity cannot exceed the common workday length.');
    if(c.materialAvailableM2!==null) number(c.materialAvailableM2,'materialAvailableM2');
    finiteDerived(c.horizonDays*c.workdayMinutes,'Planning horizon'); return c;
  }
  function scheduleOrders(recipeInputs,orderInputs,capacityInput={}) {
    need(Array.isArray(recipeInputs)&&Array.isArray(orderInputs),'Recipes and orders must be arrays.');
    const recipes=new Map();
    for(const item of recipeInputs) { const r=importRecipe(item); need(!recipes.has(r.id),'Duplicate recipe identity.'); recipes.set(r.id,r); }
    const ids=new Set();
    const orders=orderInputs.map((o,index)=>{
      need(plain(o)&&Object.keys(o).every(k=>['id','recipeId','quantity','dueDay'].includes(k)),'Invalid work-order fields.');
      need(typeof o.id==='string'&&o.id.trim()&&o.id.length<=100&&!ids.has(o.id),'Work-order IDs must be nonempty and unique.'); ids.add(o.id);
      need(typeof o.recipeId==='string'&&recipes.has(o.recipeId),'Work order references a missing recipe.');
      integer(o.quantity,'order quantity');integer(o.dueDay,'dueDay');return {...clone(o),index};
    }).sort((a,b)=>a.dueDay-b.dueDay||a.index-b.index);
    const c=capacities(capacityInput),segments=[],cursor={cutting:0,assembly:0};
    let material=c.materialAvailableM2,allocated=0,shortage=0,required=0,cutLoad=0,assemblyLoad=0,processingLimit=false;
    const results=[];
    function allocate(order,resource,stage,duration,notBefore) {
      const capacity=resource==='cutting'?c.cuttingMinutesPerDay:c.assemblyMinutesPerDay;
      let remaining=duration,at=Math.max(cursor[resource],notBefore),first=null;
      if(remaining<=EPS) return {complete:true,end:notBefore,start:notBefore,remaining:0};
      if(capacity===0) return {complete:false,end:null,start:null,remaining};
      while(remaining>EPS) {
        if(segments.length>=c.maxSegments) {processingLimit=true;break;}
        let day=Math.floor(at/c.workdayMinutes),offset=at-day*c.workdayMinutes;
        if(offset>=capacity-EPS) {day++;offset=0;at=day*c.workdayMinutes;}
        if(day>=c.horizonDays) break;
        const take=Math.min(remaining,capacity-offset);
        need(take>0&&Number.isFinite(take),'Schedule made no numerical progress.');
        if(first===null) first=at;
        segments.push({orderId:order.id,recipeId:order.recipeId,resource,stage,day:day+1,startMinute:offset,endMinute:offset+take,minutes:take});
        at+=take;remaining=Math.max(0,remaining-take);cursor[resource]=at;
      }
      return {complete:remaining<=EPS,end:remaining<=EPS?at:null,start:first,remaining:remaining<=EPS?0:remaining};
    }
    for(const o of orders) {
      const r=recipes.get(o.recipeId),materialM2=finiteDerived(r.material.plannedAreaM2PerUnit*o.quantity,'Order material');
      const cutOnly=finiteDerived(r.operations.cuttingMinutesPerUnit*o.quantity,'Order cutting time');
      const cuttingMinutes=finiteDerived(cutOnly+r.operations.setupMinutesPerBatch,'Order cutting and setup');
      const assemblyMinutes=finiteDerived(r.operations.assemblyMinutesPerUnit*o.quantity,'Order assembly time');
      required+=materialM2;cutLoad+=cuttingMinutes;assemblyLoad+=assemblyMinutes;
      const row={id:o.id,recipeId:o.recipeId,quantity:o.quantity,dueDay:o.dueDay,status:'pending',materialM2,cuttingMinutes,assemblyMinutes,completionDay:null,completionMinute:null,lateDays:null,remainingCuttingMinutes:cuttingMinutes,remainingAssemblyMinutes:assemblyMinutes};
      results.push(row);
      if(material!==null&&materialM2>material+EPS) {row.status='material_shortage';row.materialShortageM2=materialM2-material;shortage+=row.materialShortageM2;continue;}
      if(material!==null) material=Math.max(0,material-materialM2);allocated+=materialM2;
      const setup=allocate(o,'cutting','setup',r.operations.setupMinutesPerBatch,0);
      const cut=setup.complete?allocate(o,'cutting','cutting',cutOnly,setup.end):{complete:false,remaining:cutOnly};
      row.remainingCuttingMinutes=setup.remaining+cut.remaining;
      if(!cut.complete) {row.status=processingLimit?'processing_limit':c.cuttingMinutesPerDay===0?'cutting_capacity_zero':'horizon_exceeded';continue;}
      const assembly=allocate(o,'assembly','assembly',assemblyMinutes,cut.end);
      row.remainingAssemblyMinutes=assembly.remaining;
      if(!assembly.complete) {row.status=processingLimit?'processing_limit':c.assemblyMinutesPerDay===0?'assembly_capacity_zero':'horizon_exceeded';continue;}
      const end=assembly.end;
      row.completionDay=Math.max(1,Math.ceil((end-EPS)/c.workdayMinutes));row.completionMinute=end;
      row.lateDays=Math.max(0,row.completionDay-o.dueDay);row.status=row.lateDays?'late':'on_time';
    }
    finiteDerived(required,'Total material');finiteDerived(cutLoad,'Total cutting');finiteDerived(assemblyLoad,'Total assembly');
    // Stock is shared across all orders. Per-order immediate gaps cannot be
    // summed because a blocked order leaves the same stock for later orders.
    shortage=c.materialAvailableM2===null?0:Math.max(0,required-c.materialAvailableM2);
    const daysMap=new Map();
    for(const segment of segments) {
      if(!daysMap.has(segment.day)) daysMap.set(segment.day,{day:segment.day,cuttingMinutes:0,assemblyMinutes:0,segments:[]});
      const d=daysMap.get(segment.day);d[segment.resource+'Minutes']+=segment.minutes;d.segments.push(segment);
    }
    const completed=results.filter(x=>x.completionDay!==null),cutDays=c.cuttingMinutesPerDay>0?cutLoad/c.cuttingMinutesPerDay:cutLoad>0?Infinity:0,assemblyDays=c.assemblyMinutesPerDay>0?assemblyLoad/c.assemblyMinutesPerDay:assemblyLoad>0?Infinity:0;
    let bottleneck=shortage>EPS?'material':cutDays>assemblyDays+EPS?'cutting':assemblyDays>cutDays+EPS?'assembly':cutLoad+assemblyLoad>EPS?'balanced':'none';
    return {schema:'frontier/shop-plan-v1',recipes:[...recipes.keys()],capacities:c,orders:results,segments,days:[...daysMap.values()].sort((a,b)=>a.day-b.day),
      summary:{ordersTotal:results.length,completedOrders:completed.length,onTimeOrders:results.filter(x=>x.status==='on_time').length,lateOrders:results.filter(x=>x.status==='late').length,blockedOrders:results.length-completed.length,materialRequiredM2:required,materialAllocatedM2:allocated,materialShortageM2:shortage,bottleneck,totalCuttingMinutes:cutLoad,totalAssemblyMinutes:assemblyLoad,makespanDays:completed.length?Math.max(...completed.map(x=>x.completionDay)):null},
      policy:POLICY,scope:SCOPE,processingLimitReached:processingLimit};
  }
  function compareCapacity(recipes,orders,baseline,changed) {
    const before=scheduleOrders(recipes,orders,baseline),after=scheduleOrders(recipes,orders,{...baseline,...changed});
    return {before,after,change:{completedOrders:after.summary.completedOrders-before.summary.completedOrders,onTimeOrders:after.summary.onTimeOrders-before.summary.onTimeOrders,lateOrders:after.summary.lateOrders-before.summary.lateOrders,makespanDays:before.summary.makespanDays===null||after.summary.makespanDays===null?null:after.summary.makespanDays-before.summary.makespanDays},scope:'Same recipes, orders and scheduling policy; only the supplied capacity fields change. Scenario comparison, not an optimal investment or realized return.'};
  }
  function enclosureObj(value) {
    const r=importRecipe(value),lines=['# FRONTIER enclosure concept; coordinates in metres','# '+r.id,'# '+SCOPE];let offset=1;
    const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],faces=[[1,4,3,2],[5,6,7,8],[1,2,6,5],[4,8,7,3],[1,5,8,4],[2,3,7,6]];
    for(const p of r.panels) {lines.push('o '+p.id);for(const q of corners) lines.push('v '+q.map((v,i)=>(p.originMm[i]+v*p.sizeMm[i])/1000).join(' '));for(const f of faces) lines.push('f '+f.map(v=>v+offset-1).join(' '));offset+=8;}
    return lines.join('\n')+'\n';
  }
  function enclosureSvg(value) {
    const r=importRecipe(value),maxW=Math.max(...r.panels.map(p=>p.widthMm)),maxH=Math.max(...r.panels.map(p=>p.heightMm)),scale=Math.min(420/maxW,180/maxH);
    const rows=r.panels.map((p,i)=>{const x=35+(i%2)*480,y=90+Math.floor(i/2)*240;return '<g><rect x="'+x+'" y="'+y+'" width="'+p.widthMm*scale+'" height="'+p.heightMm*scale+'" fill="#2d2340" stroke="#d9b875"/><text x="'+x+'" y="'+(y-12)+'">'+p.name+' · '+p.widthMm+' × '+p.heightMm+' × '+p.thicknessMm+' mm</text></g>';});
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 820" role="img" aria-label="Six panel schematic cut list"><rect width="1000" height="820" fill="#161221"/><g fill="#f4e9d6" font-family="sans-serif" font-size="17"><text x="35" y="34">FRONTIER Ω — six-panel schematic</text>'+rows.join('')+'<text x="35" y="790">Not sheet nesting, CNC instructions or a fabrication approval.</text></g></svg>';
  }
  function coreSource() {
    return '/* Copyright 2026 Vincent Boucher / MONTREAL.AI / QUEBEC.AI. SPDX-License-Identifier: Apache-2.0. License: https://www.apache.org/licenses/LICENSE-2.0 */\n('+createFactory.toString()+')()';
  }
  function exportProductHtml(kind,config={}) {
    need(kind==='enclosure'||kind==='planner','Product kind must be enclosure or planner.');
    need(plain(config),'Product configuration must be an object.');
    const payload=clone(config);
    if(kind==='enclosure') payload.input=normalizeInput(payload.input||{});
    else {
      payload.recipes=(payload.recipes||[]).map(importRecipe);
      payload.orders=payload.orders||[];payload.capacities=capacities(payload.capacities||{});
      scheduleOrders(payload.recipes,payload.orders,payload.capacities);
    }
    const json=JSON.stringify({kind,config:payload}).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
    const title=kind==='enclosure'?'Enclosure Studio':'Shop Capacity Planner';
    const script='window.FrontierAssetFactory='+coreSource()+';('+miniApp.toString()+')('+json+');';
    return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><title>FRONTIER Ω — '+title+'</title><!-- Copyright 2026 Vincent Boucher / MONTREAL.AI / QUEBEC.AI. SPDX-License-Identifier: Apache-2.0. https://www.apache.org/licenses/LICENSE-2.0 --><style>'+
      '*{box-sizing:border-box}body{margin:0;background:#14101e;color:#f7efdf;font:15px/1.55 system-ui,sans-serif}main{max-width:1180px;margin:auto;padding:32px}h1{font:clamp(34px,5vw,54px)/1.1 Georgia,serif;color:#e6c586;margin:36px 0 14px}h2{font-size:20px;margin:0 0 16px}p{max-width:82ch}button,select,input{font:inherit;border:1px solid #655274;border-radius:8px;background:#241c34;color:inherit;padding:10px}button{cursor:pointer;min-height:42px;background:#d8b97d;color:#201827;font-weight:600}button:hover{background:#ead09c}button:disabled{cursor:not-allowed;opacity:.5}.secondary{background:transparent;color:#e7d6b6}.secondary:hover{background:#372943}.remove{padding:5px 11px;font-size:13px;background:transparent;color:#f1b5ac;border-color:#77525b}input{width:100%;min-width:75px}label{display:grid;gap:6px;font-size:13px;color:#d8cbdc}#fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:16px}section.card{border:1px solid #493650;background:linear-gradient(145deg,#241b31,#1b1527);border-radius:16px;padding:24px;margin:24px 0}.note{color:#baafc5;font-size:13px}#error{color:#ffb1a7}#import-status{color:#a8dbc1}#error:empty,#import-status:empty{display:none}#graphic svg{max-height:580px;width:100%;border-radius:12px}header{display:flex;justify-content:space-between;gap:12px;align-items:center}header strong{letter-spacing:.13em;font-size:12px;color:#dec38d}a{color:#ead4a8}.actions{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.table-scroll{overflow:auto;width:100%}table{border-collapse:collapse;width:100%;min-width:620px;font-size:14px}th,td{text-align:left;padding:12px 10px;border-bottom:1px solid #46344f;vertical-align:middle}th{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#bba9c7}tbody tr:last-child td{border-bottom:0}td.number{text-align:right;font-variant-numeric:tabular-nums}td select{min-width:205px;max-width:285px;width:100%}td input{min-width:85px}#order-rows td:first-child input{min-width:115px}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:0 0 24px}.metric{padding:18px;background:#2c2139;border-radius:12px;border:1px solid #51405d}.metric span{display:block;color:#c8b8d0;font-size:12px}.metric strong{display:block;font:28px/1.3 Georgia,serif;color:#ecd6a7;margin-top:6px}.badge{display:inline-block;border-radius:20px;background:#3c2c4a;padding:4px 10px;font-size:12px}.badge.on_time{background:#173a30;color:#b4e8d1}.badge.late,.badge.material_shortage{background:#5a3035;color:#ffd2c5}.import-row{display:flex;align-items:end;gap:16px;flex-wrap:wrap;margin-top:20px}.import-row label{min-width:240px}input[type=file]{max-width:100%;font-size:13px}.bar-row{display:grid;grid-template-columns:70px 1fr 1fr;gap:18px;align-items:center;margin:12px 0;font-size:12px}.bar-row strong{color:#dfc38e}progress{display:block;width:100%;height:13px;accent-color:#cca76f}.bar-row small{color:#c7b9cf}details{margin-top:24px;border-top:1px solid #4b3756;padding-top:16px}summary{cursor:pointer;color:#d8c5e1;font-size:13px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#15101e;border:1px solid #45344e;border-radius:8px;padding:16px;font-size:12px;max-height:480px;overflow:auto}.totals-line{display:flex;justify-content:space-between;gap:20px;border-bottom:1px solid #44304c;padding:9px 0}.totals-line:last-child{font-size:19px;color:#ecd6a7;border:0;padding-top:15px}.result-columns{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(240px,1fr);gap:24px;align-items:start}.result-columns>div{min-width:0}footer{padding:28px 0;font-size:12px;color:#9e8eae}.empty{color:#cbbdd3;font-size:14px}.recipe-id{font-family:ui-monospace,monospace;font-size:11px;overflow-wrap:anywhere}:focus-visible{outline:3px solid #e7c782;outline-offset:3px}[hidden]{display:none!important}@media(max-width:700px){main{padding:20px 14px}section.card{padding:18px}.result-columns{grid-template-columns:1fr}.bar-row{grid-template-columns:48px 1fr 1fr;gap:8px}.actions button{flex:1 1 180px}header strong{font-size:10px}.metrics{grid-template-columns:1fr 1fr}.metric strong{font-size:24px}}'+
      '</style><main><header><strong>FRONTIER Ω · MONTREAL.AI</strong><select id="language" aria-label="Language / Langue"><option value="en">English</option><option value="fr">Français</option></select></header><h1 id="title"></h1><p id="intro"></p><p class="note" id="scope"></p><section class="card"><h2 id="inputs-title"></h2><div id="fields"></div></section><section class="card" id="order-editor" hidden><h2 id="orders-label"></h2><p class="note" id="order-help"></p><div class="table-scroll"><table><thead id="order-head"></thead><tbody id="order-rows"></tbody></table></div><div class="import-row"><button id="add-order" type="button"></button><label><span id="recipe-label-text"></span><input id="recipe-file" type="file" accept=".json,application/json"></label></div><p id="import-status" role="status"></p><p class="note" id="recipe-count"></p></section><div class="actions" id="actions"></div><p id="error" role="alert"></p><section class="card"><h2 id="result-title"></h2><div class="metrics" id="metrics"></div><div id="readable-result"></div><div id="graphic"></div><details id="technical-details"><summary id="technical-label"></summary><pre id="result"></pre></details></section><footer><p id="lineage"></p><p>© 2026 Vincent Boucher · MONTREAL.AI · QUÉBEC.AI · <a href="https://www.apache.org/licenses/LICENSE-2.0" rel="noopener" target="_blank">Apache License 2.0</a></p></footer></main><scr'+'ipt>'+script+'<'+ '/script></html>';
  }
  function miniApp(packet) {
    const F=window.FrontierAssetFactory,kind=packet.kind,cfg=packet.config,$=id=>document.getElementById(id);
    let language=cfg.language==='fr'?'fr':'en',last=null,imported=null;
    const workOrders=(cfg.orders||[]).map(x=>({...x}));
    const words={
      en:{enclosure:'Enclosure Studio',planner:'Shop Capacity Planner',intro:'Your specifications become a six-panel kit, a reusable production recipe and a transparent estimate.',plannerIntro:'Turn reusable product recipes into a daily cutting and assembly plan. Edit orders or capacity to see what changes.',scope:'Concept and manufacturing-planning prototype. Prices, time, material allowance and capacity are editable scenario inputs. Quotes are nonbinding; physical design and fabrication are not certified.',inputs:'Product and estimate settings',capacities:'Available shop capacity',result:'Your enclosure kit',planResult:'Your production plan',orders:'Work orders',orderHelp:'Choose a recipe for each order. Due dates use working-day numbers, starting with day 1. The plan updates as you edit.',run:'Recalculate',recipe:'Download reusable recipe',obj:'Download 3D OBJ',svg:'Download panel SVG',plan:'Download schedule JSON',saveApp:'Save this app with my settings',lineage:'Built with the shared FRONTIER productive kernel. This file works independently, offline. Source and recipe reuse remain available for your next product.',technical:'Technical detail and exact JSON',add:'Add an order',remove:'Remove',importRecipe:'Import a recipe JSON file',imported:'Recipe ready. Select it in a work order:',recipeCount:'Available recipes:',noRecipes:'Import a recipe to start planning.',order:'Order',recipeColumn:'Recipe',quantity:'Quantity',due:'Due day',finish:'Finish day',status:'Status',cutting:'Cutting',assembly:'Assembly',minutes:'min',panel:'Panel',width:'Width',height:'Height',thickness:'Thickness',area:'Net area',units:'Units',panels:'Panels',material:'Planned material',estimate:'Scenario quote',materialCost:'Material estimate',processing:'Cutting and assembly',modeled:'Modeled cost',markup:'Markup',quote:'Nonbinding quote',bom:'Panel cut list',costs:'Scenario estimate',completed:'Orders completed',onTime:'On time',late:'Late',blocked:'Unfinished',bottleneck:'Load bottleneck',stock:'Material required',daily:'Daily resource use',empty:'Add a work order to calculate a production plan.',invalid:'Check the inputs.',importFailed:'The recipe could not be imported.',fileSize:'Choose a recipe JSON file smaller than 200 kB.',day:'Day',stockUnlimited:'Material stock is not limiting in this scenario.',allowance:'The material allowance is not a sheet-nesting or saw-kerf calculation.',policy:'Earliest due date first. Each batch is cut before it is assembled. Resource windows start at minute zero of each shared workday. This is a feasible scheduling heuristic, not an optimality claim.',processingLimit:'The plan is partial because the local processing envelope was reached.',statusNames:{on_time:'On time',late:'Late',material_shortage:'Material shortage',cutting_capacity_zero:'No cutting capacity',assembly_capacity_zero:'No assembly capacity',horizon_exceeded:'Beyond horizon',processing_limit:'Partial plan',pending:'Pending'},bottlenecks:{assembly:'Assembly',cutting:'Cutting',material:'Material',balanced:'Balanced',none:'None'},panelNames:{front:'Front',back:'Back',left:'Left',right:'Right',bottom:'Bottom',top:'Top'}},
      fr:{enclosure:'Studio de coffrets',planner:'Planificateur de capacité d’atelier',intro:'Vos dimensions deviennent un ensemble de six panneaux, une recette de production réutilisable et une estimation transparente.',plannerIntro:'Transformez vos recettes réutilisables en un calendrier de coupe et d’assemblage. Modifiez les commandes ou les capacités pour voir ce qui change.',scope:'Prototype de conception et de planification. Prix, temps, marge de matériau et capacités sont des hypothèses modifiables. L’estimation est non contraignante; la conception physique et la fabrication ne sont pas certifiées.',inputs:'Produit et paramètres de l’estimation',capacities:'Capacité disponible de l’atelier',result:'Votre ensemble de panneaux',planResult:'Votre plan de production',orders:'Ordres de travail',orderHelp:'Choisissez une recette pour chaque commande. Les échéances sont des numéros de jours ouvrables, à partir du jour 1. Le plan se met à jour pendant la modification.',run:'Recalculer',recipe:'Télécharger la recette réutilisable',obj:'Télécharger le modèle 3D OBJ',svg:'Télécharger les panneaux SVG',plan:'Télécharger le calendrier JSON',saveApp:'Enregistrer l’application avec mes paramètres',lineage:'Créé avec le noyau productif partagé FRONTIER. Ce fichier fonctionne de façon autonome, hors ligne. Le code et les recettes peuvent être réutilisés pour votre prochain produit.',technical:'Détail technique et JSON exact',add:'Ajouter une commande',remove:'Retirer',importRecipe:'Importer un fichier de recette JSON',imported:'Recette prête. Choisissez-la dans une commande :',recipeCount:'Recettes disponibles :',noRecipes:'Importez une recette pour commencer.',order:'Commande',recipeColumn:'Recette',quantity:'Quantité',due:'Échéance · jour',finish:'Fin · jour',status:'État',cutting:'Coupe',assembly:'Assemblage',minutes:'min',panel:'Panneau',width:'Largeur',height:'Hauteur',thickness:'Épaisseur',area:'Surface nette',units:'Unités',panels:'Panneaux',material:'Matériau prévu',estimate:'Estimation du scénario',materialCost:'Matériau estimé',processing:'Coupe et assemblage',modeled:'Coût modélisé',markup:'Majoration',quote:'Estimation non contraignante',bom:'Liste de coupe des panneaux',costs:'Estimation du scénario',completed:'Commandes terminées',onTime:'À temps',late:'En retard',blocked:'Non terminées',bottleneck:'Ressource limitante',stock:'Matériau requis',daily:'Utilisation quotidienne',empty:'Ajoutez une commande pour calculer un plan de production.',invalid:'Vérifiez les données saisies.',importFailed:'La recette n’a pas pu être importée.',fileSize:'Choisissez un fichier de recette JSON de moins de 200 ko.',day:'Jour',stockUnlimited:'Le stock de matériau ne limite pas ce scénario.',allowance:'La marge de matériau ne remplace pas un calcul d’imbrication des panneaux ou de trait de scie.',policy:'Échéance la plus proche en premier. Chaque lot est coupé avant son assemblage. Les plages des ressources commencent à la minute zéro de la même journée. Il s’agit d’une méthode de planification réalisable, sans garantie d’optimalité.',processingLimit:'Le plan est partiel, car la limite locale de traitement a été atteinte.',statusNames:{on_time:'À temps',late:'En retard',material_shortage:'Manque de matériau',cutting_capacity_zero:'Aucune capacité de coupe',assembly_capacity_zero:'Aucune capacité d’assemblage',horizon_exceeded:'Hors de l’horizon',processing_limit:'Plan partiel',pending:'En attente'},bottlenecks:{assembly:'Assemblage',cutting:'Coupe',material:'Matériau',balanced:'Équilibrée',none:'Aucune'},panelNames:{front:'Avant',back:'Arrière',left:'Gauche',right:'Droite',bottom:'Bas',top:'Haut'}}
    };
    const fieldLabels={width:['Width · mm','Largeur · mm'],height:['Height · mm','Hauteur · mm'],depth:['Depth · mm','Profondeur · mm'],thickness:['Panel thickness · mm','Épaisseur · mm'],quantity:['Quantity','Quantité'],materialPricePerM2:['Scenario material · CAD/m²','Matériau du scénario · CAD/m²'],cutSpeedMmPerMinute:['Cut speed · mm/min','Vitesse de coupe · mm/min'],assemblyMinutesPerUnit:['Assembly · min/unit','Assemblage · min/unité'],setupMinutesPerBatch:['Batch setup · min','Préparation du lot · min'],wastePercent:['Material allowance · %','Marge de matériau · %'],cuttingRatePerHour:['Cutting · CAD/hour','Coupe · CAD/heure'],assemblyRatePerHour:['Assembly · CAD/hour','Assemblage · CAD/heure'],markupPercent:['Scenario markup · %','Majoration du scénario · %'],cuttingMinutesPerDay:['Cut capacity · min/day','Capacité de coupe · min/jour'],assemblyMinutesPerDay:['Assembly capacity · min/day','Assemblage · min/jour'],workdayMinutes:['Workday · min','Journée de travail · min'],horizonDays:['Horizon · days','Horizon · jours'],materialAvailableM2:['Material available · m²','Matériau disponible · m²']};
    const values=kind==='enclosure'?{...cfg.input}:{...cfg.capacities};delete values.maxSegments;
    const locale=()=>language==='fr'?'fr-CA':'en-CA';
    const fmt=(n,digits=1)=>new Intl.NumberFormat(locale(),{maximumFractionDigits:digits}).format(n);
    const money=n=>new Intl.NumberFormat(locale(),{style:'currency',currency:'CAD'}).format(n);
    function element(tag,text,className){const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(className)e.className=className;return e;}
    function download(name,text,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:type||'application/json'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
    function button(label,action,secondary=false){const b=element('button',label,secondary?'secondary':'');b.type='button';b.onclick=()=>{try{action();}catch(e){showError(e);}};$('actions').append(b);}
    function localError(error){
      if(language==='en')return error.message;
      const translated={'Each external dimension must exceed twice the panel thickness.':'Chaque dimension extérieure doit dépasser deux fois l’épaisseur des panneaux.','Daily capacity cannot exceed the common workday length.':'La capacité quotidienne ne peut pas dépasser la durée de la journée de travail.','Work-order IDs must be nonempty and unique.':'Chaque commande doit avoir un nom unique et non vide.','Work order references a missing recipe.':'Choisissez une recette disponible pour chaque commande.','Recipe must contain valid JSON.':'Le fichier doit contenir du JSON valide.','Unsupported recipe.':'Ce format de recette n’est pas pris en charge.','Recipe specification is incomplete.':'Les paramètres de la recette sont incomplets.','Recipe content or fingerprint does not match its recomputed geometry and operations.':'Le contenu ou l’empreinte de la recette ne correspond pas à sa géométrie et à ses opérations recalculées.','Data contains a nonfinite number.':'Renseignez tous les champs numériques avec des nombres finis.'};
      if(translated[error.message])return translated[error.message];
      const match=error.message.match(/^(.*?) (must be a finite positive number\.|must be a finite nonnegative number\.|must be an integer\.)$/);
      if(match){const key=match[1],name=(fieldLabels[key]||[key,key])[1],suffix=match[2].includes('positive')?'doit être un nombre strictement positif.':match[2].includes('nonnegative')?'doit être un nombre positif ou nul.':'doit être un nombre entier.';return (key==='order quantity'?'La quantité commandée':name)+' '+suffix;}
      return 'Vérifiez les paramètres et le fichier de recette. Le détail technique est disponible ci-dessous.';
    }
    function showError(error){$('error').textContent=words[language].invalid+' '+localError(error);$('result').textContent=JSON.stringify({error:error.message},null,2);}
    function localizedSvg(recipe){
      let svg=F.enclosureSvg(recipe);if(language==='en')return svg;
      svg=svg.replace('Six panel schematic cut list','Schéma de coupe de six panneaux').replace('FRONTIER Ω — six-panel schematic','FRONTIER Ω — schéma de six panneaux').replace('Not sheet nesting, CNC instructions or a fabrication approval.','Ni imbrication, ni instructions CNC, ni approbation de fabrication.');
      for(const [id,en] of Object.entries(words.en.panelNames))svg=svg.replace('>'+en+' · ','>'+words.fr.panelNames[id]+' · ');return svg;
    }
    function metric(label,value){const box=element('div',undefined,'metric');box.append(element('span',label),element('strong',value));$('metrics').append(box);}
    function table(headers,rows){const wrapper=element('div',undefined,'table-scroll'),tbl=element('table'),head=element('thead'),hr=element('tr'),body=element('tbody');headers.forEach(h=>hr.append(element('th',h)));head.append(hr);for(const row of rows){const tr=element('tr');for(const item of row){const td=element('td');if(item&&typeof item==='object'&&item.nodeType)td.append(item);else td.textContent=String(item);tr.append(td);}body.append(tr);}tbl.append(head,body);wrapper.append(tbl);return wrapper;}
    function renderImportNotice(){const t=words[language];$('import-status').textContent=imported?t.imported+' '+imported:'';$('recipe-count').textContent=cfg.recipes&&cfg.recipes.length?t.recipeCount+' '+cfg.recipes.length:t.noRecipes;}
    function renderOrderRows(){
      if(kind!=='planner')return;
      const t=words[language];$('order-head').replaceChildren();const h=element('tr');[t.order,t.recipeColumn,t.quantity,t.due,''].forEach(x=>h.append(element('th',x)));$('order-head').append(h);$('order-rows').replaceChildren();
      workOrders.forEach((order,index)=>{
        const row=element('tr'),id=element('input');id.type='text';id.value=order.id;id.maxLength=100;id.setAttribute('aria-label',t.order+' '+(index+1));id.oninput=()=>{order.id=id.value;compute();};
        const select=element('select');select.setAttribute('aria-label',t.recipeColumn+' '+(index+1));
        for(const r of cfg.recipes){const opt=element('option',r.spec.width+' × '+r.spec.height+' × '+r.spec.depth+' mm · '+r.id.slice(-6));opt.value=r.id;opt.selected=r.id===order.recipeId;select.append(opt);}
        select.value=order.recipeId;select.onchange=()=>{order.recipeId=select.value;compute();};
        const quantity=element('input');quantity.type='number';quantity.min='1';quantity.step='1';quantity.value=order.quantity;quantity.setAttribute('aria-label',t.quantity+' '+(index+1));quantity.oninput=()=>{order.quantity=quantity.value===''?NaN:Number(quantity.value);compute();};
        const due=element('input');due.type='number';due.min='1';due.step='1';due.value=order.dueDay;due.setAttribute('aria-label',t.due+' '+(index+1));due.oninput=()=>{order.dueDay=due.value===''?NaN:Number(due.value);compute();};
        const remove=element('button',t.remove,'remove');remove.type='button';remove.setAttribute('aria-label',t.remove+' '+order.id);remove.onclick=()=>{workOrders.splice(index,1);renderOrderRows();compute();};
        for(const control of [id,select,quantity,due,remove]){const td=element('td');td.append(control);row.append(td);}$('order-rows').append(row);
      });
      $('add-order').textContent=t.add;$('add-order').disabled=!cfg.recipes.length;$('recipe-label-text').textContent=t.importRecipe;renderImportNotice();
    }
    function renderEnclosure(){
      const t=words[language],n=last.totals,r=last.recipe;
      metric(t.units,fmt(last.quantity,0));metric(t.panels,fmt(n.panelCount,0));metric(t.material,fmt(n.plannedMaterialM2,3)+' m²');metric(t.estimate,money(n.quoteTotal));metric(t.cutting,fmt(n.cuttingMinutes)+' '+t.minutes);metric(t.assembly,fmt(n.assemblyMinutes)+' '+t.minutes);
      const columns=element('div',undefined,'result-columns'),bom=element('div'),costs=element('div');bom.append(element('h2',t.bom));bom.append(table([t.panel,t.width+' · mm',t.height+' · mm',t.thickness+' · mm',t.quantity],last.bom.map(p=>[t.panelNames[p.panelId],fmt(p.widthMm,2),fmt(p.heightMm,2),fmt(p.thicknessMm,2),fmt(p.quantity,0)])));
      costs.append(element('h2',t.costs));for(const [label,value] of [[t.materialCost,money(n.materialCost)],[t.processing,money(n.processingCost)],[t.modeled,money(n.modeledCost)],[t.markup,fmt(r.spec.markupPercent)+'%'],[t.quote,money(n.quoteTotal)]]){const line=element('div',undefined,'totals-line');line.append(element('span',label),element('strong',value));costs.append(line);}costs.append(element('p',t.allowance,'note'));columns.append(bom,costs);$('readable-result').append(columns);
      $('graphic').innerHTML=localizedSvg(r);
      $('result').textContent=JSON.stringify(last,null,2);
    }
    function renderPlanner(){
      const t=words[language],s=last.summary;
      metric(t.completed,s.completedOrders+' / '+s.ordersTotal);metric(t.onTime,fmt(s.onTimeOrders,0));metric(t.late,fmt(s.lateOrders,0));metric(t.blocked,fmt(s.blockedOrders,0));metric(t.bottleneck,t.bottlenecks[s.bottleneck]);metric(t.stock,fmt(s.materialRequiredM2,3)+' m²');
      if(!last.orders.length)$('readable-result').append(element('p',t.empty,'empty'));
      else $('readable-result').append(table([t.order,t.quantity,t.due,t.finish,t.status,t.cutting+' · min',t.assembly+' · min'],last.orders.map(o=>[o.id,fmt(o.quantity,0),fmt(o.dueDay,0),o.completionDay===null?'—':fmt(o.completionDay,0),element('span',t.statusNames[o.status]||o.status,'badge '+o.status),fmt(o.cuttingMinutes),fmt(o.assemblyMinutes)])));
      if(last.days.length){$('readable-result').append(element('h2',t.daily));for(const day of last.days){const row=element('div',undefined,'bar-row');row.append(element('strong',t.day+' '+day.day));for(const resource of ['cutting','assembly']){const used=day[resource+'Minutes'],capacity=values[resource+'MinutesPerDay'],box=element('div'),bar=element('progress');bar.max=capacity||1;bar.value=used;bar.setAttribute('aria-label',t[resource]+' '+t.day+' '+day.day);box.append(element('small',t[resource]+' · '+fmt(used)+' / '+fmt(capacity)+' '+t.minutes),bar);row.append(box);}$('readable-result').append(row);}}
      $('readable-result').append(element('p',t.policy,'note'));if(values.materialAvailableM2===null)$('readable-result').append(element('p',t.stockUnlimited,'note'));if(last.processingLimitReached)$('readable-result').append(element('p',t.processingLimit,'note'));$('result').textContent=JSON.stringify(last,null,2);
    }
    function compute(){
      try{$('error').textContent='';last=kind==='enclosure'?F.generateEnclosure(values):F.scheduleOrders(cfg.recipes,workOrders,values);$('metrics').replaceChildren();$('readable-result').replaceChildren();$('graphic').replaceChildren();if(kind==='enclosure')renderEnclosure();else renderPlanner();}
      catch(e){last=null;$('metrics').replaceChildren();$('readable-result').replaceChildren();$('graphic').replaceChildren();showError(e);}
    }
    function render(){
      const t=words[language];document.documentElement.lang=language;$('language').value=language;document.title='FRONTIER Ω — '+t[kind];$('title').textContent=t[kind];$('intro').textContent=kind==='enclosure'?t.intro:t.plannerIntro;$('scope').textContent=t.scope;$('inputs-title').textContent=kind==='enclosure'?t.inputs:t.capacities;$('result-title').textContent=kind==='enclosure'?t.result:t.planResult;$('lineage').textContent=t.lineage;$('technical-label').textContent=t.technical;
      $('fields').replaceChildren();for(const key of Object.keys(values)){const label=element('label'),input=element('input');label.append(document.createTextNode((fieldLabels[key]||[key,key])[language==='fr'?1:0]));input.type='number';input.min='0';input.step=['quantity','horizonDays'].includes(key)?'1':'any';input.value=values[key]===null?'':values[key];input.oninput=()=>{values[key]=key==='materialAvailableM2'&&input.value===''?null:input.value===''?NaN:Number(input.value);compute();};label.append(input);$('fields').append(label);}
      $('actions').replaceChildren();button(t.run,compute);
      if(kind==='enclosure'){button(t.recipe,()=>{compute();if(last)download(last.recipe.id+'.json',JSON.stringify(last.recipe,null,2));});button(t.obj,()=>{compute();if(last)download('enclosure.obj',F.enclosureObj(last.recipe),'text/plain');},true);button(t.svg,()=>{compute();if(last)download('panels.svg',localizedSvg(last.recipe),'image/svg+xml');},true);}
      else{$('order-editor').hidden=false;$('orders-label').textContent=t.orders;$('order-help').textContent=t.orderHelp;renderOrderRows();button(t.plan,()=>{compute();if(last)download('shop-schedule.json',JSON.stringify(last,null,2));});}
      button(t.saveApp,()=>{compute();if(last){const next=kind==='enclosure'?{input:values,language}:{recipes:cfg.recipes,orders:workOrders,capacities:values,language};download(kind==='enclosure'?'ENCLOSURE-STUDIO.html':'SHOP-CAPACITY-PLANNER.html',F.exportProductHtml(kind,next),'text/html');}},true);compute();
    }
    if(kind==='planner'){
      $('add-order').onclick=()=>{if(!cfg.recipes.length)return;let n=workOrders.length+1,id=words[language].order+' '+n;while(workOrders.some(o=>o.id===id)){n++;id=words[language].order+' '+n;}workOrders.push({id,recipeId:cfg.recipes[cfg.recipes.length-1].id,quantity:1,dueDay:1});renderOrderRows();compute();};
      $('recipe-file').onchange=async event=>{try{const file=event.target.files[0];if(!file)return;if(file.size>200000)throw Error(words[language].fileSize);const recipe=F.importRecipe(await file.text());cfg.recipes=cfg.recipes.filter(r=>r.id!==recipe.id).concat(recipe);imported=recipe.id;renderOrderRows();compute();}catch(e){imported=null;renderImportNotice();$('error').textContent=words[language].importFailed+' '+localError(e);$('result').textContent=JSON.stringify({error:e.message},null,2);}finally{event.target.value='';}};
    }
    $('language').onchange=event=>{language=event.target.value;render();};render();
  }
  return Object.freeze({VERSION,RECIPE_SCHEMA,DEFAULT_INPUT,DEFAULT_CAPACITIES,SCOPE,POLICY,canonical,fingerprint,sha256,generateEnclosure,importRecipe,scheduleOrders,compareCapacity,enclosureObj,enclosureSvg,coreSource,exportProductHtml});
});
