// SPDX-License-Identifier: Apache-2.0
// Applicant construction from a released linear-DC offer; separate dispatch replay.
(function(root) {
  'use strict';
  const SOURCE_SHA = 'd39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410';
  const OFFER_SHA = 'd280bc789d5a32efd7ebd1fa1fbc92d3070e2225260e843afdc07fdc71a7a4c4';
  const WITNESS_SHA = '6e4d993beb25cc9a456c15930fcf721a233ed550558191dd22cf6d578b535026';
  const MODEL_SHA = 'e4cb5d40894cc871a478c2e339c28720c20547040585eee1da2325275ce17773';
  const verified = new WeakSet();
  const fail = message => { throw new Error('Connection discovery: ' + message); };
  const record = (v,label) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) fail(label + ' must be an object.');
    return v;
  };
  const numeric = (v,label,nonnegative=false) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || Object.is(v,-0) || (nonnegative && v<0)) fail(label + ' must be a finite ' + (nonnegative?'nonnegative ':'') + 'number.');
    return v;
  };
  const sequence = (v,label) => {
    if (!Array.isArray(v) || !v.length) fail(label + ' must be a nonempty array.');
    for(let i=0;i<v.length;i++) if(!(i in v))fail(label + ' has a missing item.');
    return v;
  };
  function freeze(v) {
    if(v && typeof v==='object' && !Object.isFrozen(v)){Object.values(v).forEach(freeze);Object.freeze(v);}
    return v;
  }
  function snapshot(v,label) {
    try{return freeze(root.structuredClone(v));}
    catch(_){fail(label+' cannot be safely copied for verification.');}
  }
  async function hash(text) {
    if(typeof text!=='string')fail('Digest input must be text.');
    const subtle = root.crypto && root.crypto.subtle ? root.crypto.subtle :
      (typeof require==='function' ? require('node:crypto').webcrypto.subtle : null);
    if(!subtle)fail('SHA-256 verification is unavailable in this browser context.');
    const bytes=await subtle.digest('SHA-256',new TextEncoder().encode(text));
    return Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
  }
  async function openOffer(text) {
    if(await hash(text)!==OFFER_SHA)fail('The offer does not match this release.');
    const offer=JSON.parse(text);
    if(offer.schema!=='frontier/capacity-offer/v1' || offer.physics!=='linear-dc-fixed-snapshot' || offer.source_sha256!==SOURCE_SHA)fail('Unknown offer or source.');
    const ids=new Set();
    for(const mode of sequence(offer.modes,'Modes')) {
      record(mode,'Mode');
      if(typeof mode.id!=='string' || ids.has(mode.id))fail('Duplicate or invalid mode.');
      ids.add(mode.id);
      const vertices=sequence(mode.vertices,'Vertices');
      if(vertices.length<3)fail('A two-dimensional envelope is required.');
      const vids=new Set();
      for(const vertex of vertices) {
        record(vertex,'Vertex');
        if(typeof vertex.id!=='string' || vids.has(vertex.id))fail('Duplicate or invalid vertex.');
        vids.add(vertex.id);
        if(!Array.isArray(vertex.demand_mw) || vertex.demand_mw.length!==2)fail('Invalid demand point.');
        vertex.demand_mw.forEach(x=>numeric(x,'Demand coordinate',true));
      }
    }
    freeze(offer);verified.add(offer);return offer;
  }
  function checkOffer(offer){if(!verified.has(offer))fail('Open and verify the released offer first.');}
  function requestOf(offer,request) {
    checkOffer(offer);record(request,'Request');
    const target=numeric(request.target_mw,'Target',true);
    const allowed=sequence(request.allowed_modes,'Allowed modes');
    const ids=new Set(offer.modes.map(m=>m.id));
    if(allowed.some(x=>typeof x!=='string'||!ids.has(x)) || new Set(allowed).size!==allowed.length)fail('Select unique explicitly permitted modes.');
    return {target_mw:target,allowed_modes:allowed.slice()};
  }
  function construct(offer,request) {
    const input=requestOf(offer,request), target=input.target_mw, choices=[];
    for(const mode of offer.modes.filter(m=>input.allowed_modes.includes(m.id))) {
      let best=null;
      for(let i=0;i<mode.vertices.length;i++) {
        const a=mode.vertices[i],b=mode.vertices[(i+1)%mode.vertices.length];
        const [ax,ay]=a.demand_mw,[bx,by]=b.demand_mw;
        if(target<Math.min(ax,bx)-1e-8 || target>Math.max(ax,bx)+1e-8)continue;
        let helper,weights;
        if(Math.abs(bx-ax)<1e-10) {
          if(Math.abs(target-ax)>1e-8)continue;
          const p=ay<=by?a:b;helper=p.demand_mw[1];weights=[{vertex:p.id,weight:1}];
        } else {
          const w=Math.min(1,Math.max(0,(target-ax)/(bx-ax)));
          helper=(1-w)*ay+w*by;
          weights=[{vertex:a.id,weight:1-w},{vertex:b.id,weight:w}];
        }
        if(!best || helper<best.helper_mw)best={mode:mode.id,target_bus:mode.target_bus,target_mw:target,
          helper_bus:mode.helper_bus,helper_mw:Math.max(0,helper),weights};
      }
      if(best)choices.push(best);
    }
    if(!choices.length)return {status:'no-offered-construction',target_mw:target,allowed_modes:input.allowed_modes};
    const rank=new Map(offer.modes.map((m,i)=>[m.id,i]));
    choices.sort((a,b)=>Math.round(a.helper_mw*1e7)-Math.round(b.helper_mw*1e7)||rank.get(a.mode)-rank.get(b.mode));
    return {status:'constructed-dc-research',...choices[0],
      alternatives:choices.map(({weights,...rest})=>rest)};
  }
  function membership(offer,modeId,target,helper) {
    checkOffer(offer);numeric(target,'Target',true);numeric(helper,'Companion',true);
    const mode=offer.modes.find(m=>m.id===modeId);if(!mode)fail('Unknown mode.');
    return mode.vertices.every((a,i)=>{
      const b=mode.vertices[(i+1)%mode.vertices.length], [ax,ay]=a.demand_mw,[bx,by]=b.demand_mw;
      return (bx-ax)*(helper-ay)-(by-ay)*(target-ax)>=-1e-7*Math.max(1,Math.hypot(bx-ax,by-ay));
    });
  }
  function sameKeys(value,keys,label) {
    record(value,label);
    const actual=Object.keys(value);
    if(actual.length!==keys.length || actual.some(k=>!keys.includes(k)))fail(label+' identifiers differ from the operating mode.');
    keys.forEach(k=>numeric(value[k],label+'.'+k));
  }
  function checkWitness(model,base,mode,witness) {
    record(witness,'Witness');
    if(Object.keys(witness).sort().join(',')!=='angles_rad,branch_mw,demand_mw,generation_mw')fail('Unexpected witness fields.');
    const removed=new Set(mode.removed_branches.map(String));
    const branches=model.branches.filter(b=>!removed.has(b.id));
    sameKeys(witness.branch_mw,branches.map(b=>b.id),'Branch flows');
    sameKeys(witness.angles_rad,model.buses.map(b=>b.id),'Bus angles');
    sameKeys(witness.generation_mw,model.generators.map(g=>g.id),'Generation');
    if(!Array.isArray(witness.demand_mw)||witness.demand_mw.length!==2)fail('Unexpected demand shape.');
    witness.demand_mw.forEach(x=>numeric(x,'Witness demand',true));
    const balance=new Map(model.buses.map((b,i)=>[b.id,-model.load_pu[i]*base]));
    balance.set(mode.target_bus,balance.get(mode.target_bus)-witness.demand_mw[0]);
    balance.set(mode.helper_bus,balance.get(mode.helper_bus)-witness.demand_mw[1]);
    let ohm=0,bound=0,angle=0;
    model.generators.forEach(g=>{
      const p=witness.generation_mw[g.id];
      balance.set(g.bus,balance.get(g.bus)+p);
      bound=Math.max(bound,g.pmin*base-p,p-g.pmax*base);
    });
    branches.forEach(b=>{
      const p=witness.branch_mw[b.id], difference=witness.angles_rad[b.from]-witness.angles_rad[b.to];
      ohm=Math.max(ohm,Math.abs(p-(difference-b.shift)/(b.reactance*b.tap)*base));
      balance.set(b.from,balance.get(b.from)-p);balance.set(b.to,balance.get(b.to)+p);
      bound=Math.max(bound,Math.abs(p)-b.rate*base);
      angle=Math.max(angle,b.angle_min-difference,difference-b.angle_max);
    });
    model.buses.filter(b=>b.reference).forEach(b=>{angle=Math.max(angle,Math.abs(witness.angles_rad[b.id]));});
    const result={max_balance_mw:Math.max(...Array.from(balance.values(),Math.abs)),max_ohm_mw:ohm,
      max_bound_violation_mw:Math.max(0,bound),max_angle_violation_rad:Math.max(0,angle)};
    Object.values(result).forEach(x=>numeric(x,'Residual',true));
    if(result.max_balance_mw>1e-5||ohm>1e-5||bound>1e-5||angle>1e-8)fail('The dispatch fails the full linear DC model.');
    return result;
  }
  async function verifyConstruction(offer,choice,witnessText,gridData,request) {
    // All caller-owned structures are copied before the first asynchronous hash.
    // A later UI edit or adversarial mutation cannot change the request, mode or
    // model between its validation, digest check and physical use.
    choice=snapshot(choice,'Construction');
    request=snapshot(request,'Request');
    gridData=snapshot(gridData,'Grid data');
    const input=requestOf(offer,request),expected=construct(offer,input);
    record(choice,'Construction');
    if(expected.status!=='constructed-dc-research'||choice.status!==expected.status)fail('No offered construction to verify.');
    for(const k of ['mode','target_bus','helper_bus'])if(choice[k]!==expected[k])fail('The selected permitted alternative changed.');
    for(const k of ['target_mw','helper_mw'])if(Math.abs(numeric(choice[k],k,true)-expected[k])>1e-7)fail('The request or companion requirement changed.');
    if(await hash(witnessText)!==WITNESS_SHA)fail('Operator witnesses do not match this release.');
    record(gridData,'Grid data');record(gridData.source,'Grid source');
    numeric(gridData.base_mva,'base_mva',true);
    if(gridData.source.sha256!==SOURCE_SHA || gridData.base_mva!==100)fail('Grid source or power base changed.');
    const modelText=JSON.stringify({source_sha256:gridData.source.sha256,base_mva:gridData.base_mva,model:gridData.model});
    if(await hash(modelText)!==MODEL_SHA)fail('The full verification model differs from the issued source.');
    const all=JSON.parse(witnessText),mode=offer.modes.find(m=>m.id===choice.mode),scoped=all[choice.mode];
    const vertices=new Set(mode.vertices.map(v=>v.id)),weights=sequence(choice.weights,'Convex weights');
    if(new Set(weights.map(w=>w.vertex)).size!==weights.length)fail('Repeated weighted vertex.');
    let total=0;
    for(const w of weights) {
      record(w,'Weight');
      if(Object.keys(w).sort().join(',')!=='vertex,weight'||!vertices.has(w.vertex)||!Object.hasOwn(scoped,w.vertex))fail('Unissued or cross-mode witness vertex.');
      const value=numeric(w.weight,'Convex weight',true);if(value>1)fail('Convex weight exceeds one.');total+=value;
      checkWitness(gridData.model,gridData.base_mva,mode,scoped[w.vertex]);
    }
    if(Math.abs(total-1)>1e-9)fail('Convex weights do not sum to one.');
    const example=scoped[weights[0].vertex];
    const replay={branch_mw:{},angles_rad:{},generation_mw:{},demand_mw:[0,0]};
    for(const field of ['branch_mw','angles_rad','generation_mw']) {
      for(const key of Object.keys(example[field]))replay[field][key]=weights.reduce((sum,w)=>sum+w.weight*scoped[w.vertex][field][key],0);
    }
    for(let i=0;i<2;i++)replay.demand_mw[i]=weights.reduce((sum,w)=>sum+w.weight*scoped[w.vertex].demand_mw[i],0);
    if(Math.abs(replay.demand_mw[0]-input.target_mw)>1e-7||Math.abs(replay.demand_mw[1]-choice.helper_mw)>1e-7)fail('The replayed dispatch does not deliver the requested demand.');
    const checks=checkWitness(gridData.model,gridData.base_mva,mode,replay);
    return {status:'verified-dc-research',mode:mode.id,source_sha256:SOURCE_SHA,offer_sha256:OFFER_SHA,
      target_mw:replay.demand_mw[0],helper_mw:replay.demand_mw[1],checks,
      scope:'Source-bound linear DC construction. AC feasibility, contingency security and real grid permission require separate evidence.'};
  }
  const api=Object.freeze({openOffer,construct,membership,verifyConstruction,sourceSha256:SOURCE_SHA,
    offerSha256:OFFER_SHA,witnessSha256:WITNESS_SHA,modelSha256:MODEL_SHA});
  if(typeof module==='object'&&module.exports)module.exports=api;else root.FrontierConnectionDiscovery=api;
})(globalThis);
