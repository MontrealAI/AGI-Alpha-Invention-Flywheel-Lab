// SPDX-License-Identifier: Apache-2.0
'use strict';
// Independent fixed-start verifier: no optimizer, model, or search code.
const fs=require('node:fs');
function read(instance,schedule){
 const lines=instance.trim().split(/\r?\n/),[J,M]=lines[0].trim().split(/\s+/).map(Number),jobs=[];
 if(lines.length!==J+1)throw Error('job count');
 for(const line of lines.slice(1)){const t=line.trim().split(/\s+/).map(Number),n=t.shift(),job=[];for(let o=0;o<n;o++){const k=t.shift(),c={};for(let i=0;i<k;i++){let m=t.shift()-1,d=t.shift();if(m in c||m<0||m>=M||!Number.isSafeInteger(d)||d<=0)throw Error('invalid option');c[m]=d;}job.push(c);}if(t.length)throw Error('trailing data');jobs.push(job);}
 const rows=schedule.split(/\r?\n/).filter(l=>/^\d+\s/.test(l.trim())).map(l=>l.trim().split(/\s+/).map(Number)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 if(rows.length!==jobs.reduce((n,j)=>n+j.length,0))throw Error('operation count');
 return {J,M,jobs,rows,deadline:Number(schedule.match(/^makespan\s+(\d+)/m)?.[1])};
}
function verify(x,rows,excluded=null){
 const original=Object.fromEntries(x.rows.map(r=>[r[0]+':'+r[1],r])),found={},ticks=new Set(),machines=new Set();
 if(rows.length!==x.rows.length)throw Error('count');
 for(const r of rows){if(r.length!==5||!r.every(Number.isSafeInteger))throw Error('row');const[j,o,m,s,e]=r,k=j+':'+o,b=original[k];if(!b||k in found||m===excluded||m<0||m>=x.M||s<0||s!==b[3]||e>b[4]||e>x.deadline||x.jobs[j]?.[o]?.[m]!==e-s)throw Error('invalid assignment');found[k]=r;machines.add(m);for(let t=s;t<e;t++){let k=m+':'+t;if(ticks.has(k))throw Error('overlap');ticks.add(k);}}
 for(let j=0;j<x.J;j++)for(let o=0;o<x.jobs[j].length;o++){let r=found[j+':'+o];if(!r||o>0&&found[j+':'+(o-1)][4]>r[3])throw Error('precedence');}
 return {active:machines.size,operations:rows.length,makespan:Math.max(...rows.map(r=>r[4]))};
}
function dual(x,c){
 const weights=new Map(),budget=Array(x.M).fill(0);
 if(c.alpha.length!==x.rows.length||!c.alpha.every(Number.isSafeInteger))throw Error('alpha');
 for(const[m,t,w]of c.beta){const k=m+':'+t;if(![m,t,w].every(Number.isSafeInteger)||m<0||m>=x.M||t<0||t>=x.deadline||w<0||weights.has(k))throw Error('dual slot');weights.set(k,w);budget[m]+=w;}
 if(budget.some(w=>w>1))throw Error('machine weight budget');
 let n=0;x.rows.forEach(([j,o,_,s,e],i)=>{for(const[m,d]of Object.entries(x.jobs[j][o]))if(d<=e-s){let v=0;for(let t=s;t<s+d;t++)v+=weights.get(m+':'+t)||0;if(c.alpha[i]>v)throw Error('uncovered alternative');n++;}});
 if(c.alpha.reduce((a,b)=>a+b,0)!==c.lower_bound)throw Error('false bound');
 return {lower_bound:c.lower_bound,alternatives:n,machine_budgets:x.M};
}
if(require.main===module){const[i,s,e,c]=process.argv.slice(2);if(!i||!s||!e||!c)throw Error('Usage: node verify.cjs INSTANCE SCHEDULE exact-review.json lower-bound-certificate.json');const x=read(fs.readFileSync(i,'utf8'),fs.readFileSync(s,'utf8')),a=JSON.parse(fs.readFileSync(e,'utf8')).exact_assignment,cert=JSON.parse(fs.readFileSync(c,'utf8'));const rows=x.rows.map(([j,o,_,s],i)=>[j,o,a[i],s,s+x.jobs[j][o][a[i]]]);const w=verify(x,rows),b=dual(x,cert);if(w.active!==b.lower_bound)throw Error('not optimal');const bad=JSON.parse(JSON.stringify(cert));bad.alpha[0]++;bad.lower_bound++;let refused=false;try{dual(x,bad)}catch{refused=true;}if(!refused)throw Error('bad certificate accepted');console.log(JSON.stringify({witness:w,bound:b,false_bound_rejected:refused},null,2));}
module.exports={read,verify,dual};
