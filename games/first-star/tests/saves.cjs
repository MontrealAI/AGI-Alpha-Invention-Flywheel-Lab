const E=require('../../infinite-evolution/src/economy'),Sky=require('../sky'),O=require('../orbit'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const seed=505,e=E.newGame(seed);
assert(E.settle(e,{id:E.market(e).id,proof:true}));assert(E.valid(e));assert(BigInt(e.score)>0n);
const key='first-star-omega-v1',old='infinite-evolution-living',damaged='{"version":1,';
const mixed=JSON.stringify({e,f:{weave:{life:{last:2,nodes:[{id:2,parent:2,p:{path:[]}},null]}}},tag:'mémoire ✦'});
const report={cases:[],living:{score:e.score,cash:e.cash,sov:e.sov}};
for(const kind of ['fresh','mixed','truncated','quota','denied','conflict','interrupted','afterWrite']){
 const m=new Map([['infinite-evolution-v1','nova'],['infinite-evolution-stellar','stellar']]);
 if(kind!=='fresh')m.set(old,mixed);
 if(['quota','truncated','interrupted','afterWrite'].includes(kind))m.set(key,damaged);
 const order=[],mock={getItem(k){if(kind==='denied')throw Error('denied');return m.get(k)??null},setItem(k,v){order.push(k);if(kind==='quota'||kind==='interrupted'&&k===key)throw Error('quota');m.set(k,v);if(kind==='afterWrite'&&k===key)throw Error('interruption')}};
 const vault=vm.runInNewContext(fs.readFileSync(__dirname+'/../storage.js','utf8')+';Vault',{localStorage:mock,Sky,Econ:E}),v=vault.open();
 if(!['fresh','denied'].includes(kind)){assert.equal(v.ledger.score,e.score);assert.equal(v.ledger.sov,e.sov)}
 if(kind==='conflict')m.set(key,'other tab');
 const s=Sky.start(),c=Sky.map(s)[0];Sky.commit(s,Sky.result(s,c,O.sweep(c,0,O.T)));
 const ok=v.write(s);
 if(kind==='mixed')assert(v.preserve());
 if(kind!=='fresh')assert.equal(m.get(old),mixed);
 assert.equal(m.get('infinite-evolution-v1'),'nova');assert.equal(m.get('infinite-evolution-stellar'),'stellar');
 if(['quota','interrupted'].includes(kind))assert.equal(m.get(key),damaged);
 if(['interrupted','truncated','afterWrite'].includes(kind)){assert(order[0].startsWith(key+'-preserved'));assert.equal(m.get(order[0]),damaged)}
 if(kind==='conflict')assert.equal(m.get(key),'other tab');
 assert.equal(ok,['fresh','mixed','truncated'].includes(kind));
 if(ok||kind==='afterWrite')assert.equal(vault.open().state.family.length,1);
 for(const field of ['bank','cash','spent','world']){const bad=structuredClone(s);bad[field]++;assert.equal(vault.unpack(vault.pack(bad)),null)}
 const bad=structuredClone(s);bad.family[0].ring[0]=null;assert.equal(vault.unpack(vault.pack(bad)),null);
 report.cases.push({kind,ok,reason:v.reason,order})
}
console.log(JSON.stringify(report,null,2))
