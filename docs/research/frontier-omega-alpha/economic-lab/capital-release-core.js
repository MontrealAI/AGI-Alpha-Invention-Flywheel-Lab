// SPDX-License-Identifier: Apache-2.0
'use strict';
// Fixed-start capital-capacity inverse scheduling. Original operation deadlines are preserved.
function parse(inst,sched){
  const lines=inst.trim().split(/\r?\n/);const [J,M]=lines[0].trim().split(/\s+/).map(Number);
  const a=lines.slice(1).join(" ").trim().split(/\s+/).map(Number);let p=0;const ops=[];
  for(let j=0;j<J;j++){const n=a[p++];for(let o=0;o<n;o++){const k=a[p++],choices=[];for(let h=0;h<k;h++){choices.push([a[p++]-1,a[p++]]);}ops.push({j,o,choices});}}
  if(p!==a.length||ops.some(o=>o.choices.some(([m,d])=>!Number.isInteger(m)||m<0||m>=M||!Number.isInteger(d)||d<=0)))throw Error("instance malformed");
  const rows=sched.split(/\r?\n/).filter(x=>/^\d+\s/.test(x.trim())).map(x=>x.trim().split(/\s+/).map(Number));
  const map=new Map(rows.map(r=>[r[0]+":"+r[1],r]));
  if(rows.length!==ops.length||map.size!==rows.length)throw Error("schedule shape");
  for(const o of ops){const r=map.get(o.j+":"+o.o);if(!r)throw Error("missing row");o.original=r[2];o.start=r[3];o.end=r[4];}
  return {J,M,ops,claimed:Number(sched.match(/^makespan\s+(\d+)/m)?.[1])};
}
function verify(x,rows,active=null){
  const map=new Map(),busy=Array.from({length:x.M},()=>[]);
  if(rows.length!==x.ops.length)throw Error("wrong count");
  for(const r of rows){if(r.length!==5||!r.every(Number.isSafeInteger))throw Error("invalid row");const [j,o,m,s,e]=r,k=j+":"+o;if(map.has(k)||m<0||m>=x.M||s<0||e<=s||(active&&!active.includes(m)))throw Error("invalid assignment");map.set(k,r);busy[m].push(r);}
  let finish=0;for(const o of x.ops){const r=map.get(o.j+":"+o.o);if(!r||!o.choices.some(([m,d])=>m===r[2]&&d===r[4]-r[3]))throw Error("eligibility/duration");if(r[3]!==o.start||r[4]>o.end)throw Error("original commitment changed");if(o.o&&map.get(o.j+":"+(o.o-1))[4]>r[3])throw Error("precedence");finish=Math.max(finish,r[4]);}
  for(const list of busy){list.sort((a,b)=>a[3]-b[3]);for(let i=1;i<list.length;i++)if(list[i][3]<list[i-1][4])throw Error("overlap");}
  if(finish>x.claimed)throw Error("makespan exceeds claim");
  return {operations:rows.length,makespan:finish,used:busy.filter(a=>a.length).length,used_ids:busy.flatMap((a,i)=>a.length?[i]:[])};
}
function solve(x){
  const original=x.ops.map(o=>[o.j,o.o,o.original,o.start,o.end]);
  const orig=verify(x,original);if(orig.makespan!==x.claimed)throw Error("published claim mismatch");
  // Fixed starts, all alternatives with durations no longer than original. Shorter is allowed.
  const allowed=x.ops.map(o=>o.choices.filter(([m,d])=>d<=o.end-o.start).sort((a,b)=>a[1]-b[1]||a[0]-b[0]));
  function fit(i,m,d,occ){let s=x.ops[i].start;return occ[m].every(r=>s+d<=r[0]||s>=r[1]);}
  function insert(i,m,d,occ){let s=x.ops[i].start;occ[m].push([s,s+d,i]);}
  function rows(assign){return assign.map(([m,d],i)=>[x.ops[i].j,x.ops[i].o,m,x.ops[i].start,x.ops[i].start+d]);}
  function greedy(current,keep){
    const occ=Array.from({length:x.M},()=>[]),out=Array(x.ops.length).fill(null),todo=[];
    current.forEach((r,i)=>{if(keep.includes(r[2])){out[i]=[r[2],r[4]-r[3]];insert(i,...out[i],occ);}else todo.push(i);});
    todo.sort((a,b)=>allowed[a].filter(c=>keep.includes(c[0])).length-allowed[b].filter(c=>keep.includes(c[0])).length||x.ops[a].start-x.ops[b].start||a-b);
    for(const i of todo){const c=allowed[i].find(([m,d])=>keep.includes(m)&&fit(i,m,d,occ));if(!c)return null;out[i]=c;insert(i,...c,occ);}
    return rows(out);
  }
  function search(current,keep,cap=1500){
    const occ=Array.from({length:x.M},()=>[]),out=Array(x.ops.length).fill(null);let nodes=0,limited=false;
    const opts=allowed.map((cs,i)=>cs.filter(c=>keep.includes(c[0])).sort((a,b)=>Number(b[0]===current[i][2])-Number(a[0]===current[i][2])||a[1]-b[1]||a[0]-b[0]));
    function dfs(left){
      if(!left)return true;if(++nodes>cap){limited=true;return false;}
      let best=-1,bs=null;
      for(let i=0;i<out.length;i++)if(!out[i]){const cs=opts[i].filter(([m,d])=>fit(i,m,d,occ));if(!cs.length)return false;if(bs===null||cs.length<bs.length){best=i;bs=cs;if(cs.length===1)break;}}
      for(const c of bs){out[best]=c;insert(best,...c,occ);if(dfs(left-1))return true;occ[c[0]].pop();out[best]=null;if(limited)return false;}return false;
    }
    const ok=dfs(out.length);return {rows:ok?rows(out):null,nodes,limited};
  }
  function reduce(mode){
    let current=original,active=orig.used_ids.slice(),attempts=0,nodes=0,limits=0;const removed=[];
    while(true){
      let changed=false;
      const ranked=active.map(m=>[m,current.filter(r=>r[2]===m).length]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
      for(const [m] of ranked){const keep=active.filter(k=>k!==m);attempts++;
        let next=greedy(current,keep);
        if(!next&&mode==="search"){const r=search(current,keep);next=r.rows;nodes+=r.nodes;limits+=Number(r.limited);}
        if(next){verify(x,next,keep);current=next;active=verify(x,next).used_ids;removed.push(m);changed=true;break;}
      }
      if(!changed)break;
    }
    return {summary:verify(x,current,active),rows:current,active,removed,attempts,nodes,limits};
  }
  const control=reduce("greedy"),candidate=reduce("search");
  // Successor: using the retained capacity-lean schedule, test which single active machine
  // could be temporarily withdrawn with all original start/finish commitments preserved.
  const options=[];let successorNodes=0,successorLimits=0;
  for(const m of candidate.active){const keep=orig.used_ids.filter(k=>k!==m);let r=greedy(candidate.rows,keep);if(!r){const s=search(candidate.rows,keep);r=s.rows;successorNodes+=s.nodes;successorLimits+=Number(s.limited);}if(r){verify(x,r,keep);options.push({unavailable:m,used:verify(x,r).used,rows:r});}}
  return {original:orig,control,candidate,successor:{single_machine_outage_options:options,nodes:successorNodes,limits:successorLimits,scope:"Reserve machines limited to original active set; one outage at a time."}};
}

function admit(x){
  if(!x||!Number.isSafeInteger(x.J)||x.J<1||x.J>250||!Number.isSafeInteger(x.M)||x.M<1||x.M>80||!Number.isSafeInteger(x.claimed)||x.claimed<1||x.claimed>10000||!Array.isArray(x.ops)||!x.ops.length||x.ops.length>250)throw Error("Supported scope: 1–250 operations, 1–80 machines and time horizon 1–10000.");
  let j=0,o=0,options=0;
  for(const v of x.ops){
    if(v.j===j+1&&v.o===0&&o>0){j++;o=0;}
    if(v.j!==j||v.o!==o++||j>=x.J||!Number.isSafeInteger(v.original)||v.original<0||v.original>=x.M||!Number.isSafeInteger(v.start)||!Number.isSafeInteger(v.end)||v.start<0||v.end<=v.start||v.end>x.claimed||!Array.isArray(v.choices)||!v.choices.length||v.choices.length>x.M)throw Error("Invalid operation, index, machine or time.");
    const seen=new Set();for(const c of v.choices){if(!Array.isArray(c)||c.length!==2||!c.every(Number.isSafeInteger)||c[0]<0||c[0]>=x.M||c[1]<1||c[1]>10000||seen.has(c[0]))throw Error("Invalid or duplicate eligible machine.");seen.add(c[0]);options++;}
  }
  if(j!==x.J-1||options>20000)throw Error("Invalid job count or option envelope.");
  const old=x.ops.map(o=>[o.j,o.o,o.original,o.start,o.end]);if(verify(x,old).makespan!==x.claimed)throw Error("Original schedule does not match its makespan.");
  return x;
}
function readFiles(inst,sched){
  if(typeof inst!=="string"||typeof sched!=="string"||inst.length>200000||sched.length>200000)throw Error("Each input must be a text file under 200000 characters.");
  const lines=inst.trim().split(/\r?\n/),header=lines[0].trim().split(/\s+/);
  if(!/^\d+$/.test(header[0]||"")||!/^\d+$/.test(header[1]||"")||header.length<2||header.length>3)throw Error("Expected FJS header: jobs machines [average].");
  const [J,M]=header.map(Number);if(J<1||J>250||M<1||M>80||lines.length!==J+1)throw Error("Invalid FJS dimensions or row count.");
  const ops=[];let total=0;
  for(let j=0;j<J;j++){const raw=lines[j+1].trim().split(/\s+/);if(!raw.every(t=>/^\d+$/.test(t)))throw Error("FJS tokens must be nonnegative integers.");const a=raw.map(Number);let p=0,n=a[p++];if(!Number.isSafeInteger(n)||n<1||ops.length+n>250)throw Error("Unsupported operation count.");
    for(let o=0;o<n;o++){let k=a[p++],choices=[];if(!Number.isSafeInteger(k)||k<1||k>M||p+2*k>a.length||total+k>20000)throw Error("Invalid eligible choices.");for(let i=0;i<k;i++)choices.push([a[p++]-1,a[p++]]);total+=k;ops.push({j,o,choices});}
    if(p!==a.length)throw Error("Trailing FJS input.");
  }
  let claim=null;const rows=new Map();
  for(const line of sched.split(/\r?\n/)){const s=line.trim();if(!s||s.startsWith("#"))continue;
    if(/^makespan\s+\d+$/.test(s)){if(claim!==null)throw Error("Duplicate makespan.");claim=Number(s.split(/\s+/)[1]);continue;}
    const v=s.split(/\s+/);if(v.length!==5||!v.every(t=>/^\d+$/.test(t)))throw Error("Expected schedule rows: job operation machine start finish (zero-based).");
    const r=v.map(Number),key=r[0]+":"+r[1];if(rows.has(key))throw Error("Duplicate schedule operation.");rows.set(key,r);
  }
  if(rows.size!==ops.length||claim===null)throw Error("Schedule is incomplete or has no makespan.");
  for(const o of ops){const r=rows.get(o.j+":"+o.o);if(!r)throw Error("Missing operation.");[o.original,o.start,o.end]=r.slice(2);}
  return admit({J,M,ops,claimed:claim});
}
function proveExample(x,c,assignment){
  if(c.alpha.length!==x.ops.length||assignment.length!==x.ops.length||!c.alpha.every(v=>Number.isSafeInteger(v)&&v>=0))throw Error("Invalid proof weights.");
  const weights=new Map(),budget=Array(x.M).fill(0);
  for(const [m,t,w]of c.beta){const key=m+":"+t;if(![m,t,w].every(Number.isSafeInteger)||m<0||m>=x.M||t<0||t>=x.claimed||w<0||weights.has(key))throw Error("Invalid proof slot.");weights.set(key,w);budget[m]+=w;}
  if(budget.some(v=>v>1))throw Error("Machine proof budget exceeded.");
  let checked=0;const witness=[];
  x.ops.forEach((o,i)=>{for(const[m,d]of o.choices)if(d<=o.end-o.start){let v=0;for(let t=o.start;t<o.start+d;t++)v+=weights.get(m+":"+t)||0;if(v<c.alpha[i])throw Error("Uncovered proof alternative.");checked++;}
    const m=assignment[i],d=o.choices.find(a=>a[0]===m)?.[1];if(!d)throw Error("Invalid exact assignment.");witness.push([o.j,o.o,m,o.start,o.start+d]);
  });
  const low=c.alpha.reduce((a,b)=>a+b,0),upper=verify(x,witness);if(low!==c.lower_bound||upper.used!==low)throw Error("Proof bound and feasible witness disagree.");
  return {minimum:low,alternatives:checked,machine_budgets:budget.length,witness};
}

const CapitalRelease=Object.freeze({admit,readFiles,solve,verify,proveExample});
if(typeof module==='object'&&module.exports)module.exports=CapitalRelease;else globalThis.CapitalRelease=CapitalRelease;
