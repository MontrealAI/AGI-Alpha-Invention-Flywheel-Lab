'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const src=['economy','flight','field','guide','genome','living','tree','logbook'].map(p=>fs.readFileSync(__dirname+'/../src/'+p+'.js','utf8')).join('\n');
const mock=`
let previous=0;const skyChange=()=>{},float=()=>{},burst=()=>{},paint=()=>{},frame=()=>{},requestAnimationFrame=()=>{};
launch();
return {
 state:()=>({e,garden,phase,done,hits,bonus,w,h,clock,flightTime,cool,px,py,chain,fr,page,version,model,stats,storageOK,best,blocked,delegate,retro,win,goals:goals().map(g=>g.id),active}),
 options:()=>Econ.options(e,fr),
 enter:()=>document.listeners.keydown({key:'Enter',preventDefault(){},target:canvas}),
 next:()=>nextTarget()?.id,
 directed,dispatchField,goals,step,save,buy,openPage,closePage,editSetting,valid:()=>Econ.valid(e),
 crystal:()=>{const a=boosts.find(b=>b.id===model.bonus);if(a)go(a)},
 proof:()=>go(towers[1]),
 html:()=>sheet.innerHTML
}
`;
const create=new Function('winWidth','winHeight','localStorage','seedValue','code',`
const all=new Map(); const matchMedia=()=>({matches:false}),history={replaceState(){}},window={addEventListener(){}},addEventListener=()=>{},devicePixelRatio=1,crypto={getRandomValues:()=>[seedValue]},location={search:'?mode=garden',href:'https://example.org/'};
function el(){return {clientWidth:winWidth,clientHeight:winHeight,classList:{add(){},remove(){},toggle(){},contains(){return false}},style:{},dataset:{},getContext(){return {setTransform(){}}},addEventListener(){},append(){},setAttribute(){},replaceChildren(){},focus(){},querySelector(){return el()},showModal(){this.open=true},close(){this.open=false},closest(){return null}}}
const document={getElementById(k){if(!all.has(k))all.set(k,el());return all.get(k)},querySelector:el,createElement:el,documentElement:el(),listeners:{},addEventListener(k,fn){this.listeners[k]=fn}};
`+src+'\n'+mock);
function storage(){return {record:null,getItem(){return this.record}, setItem(k,v){this.record=v}}}
const B=BigInt,rounds=Number(process.env.COUNT||128);
const report={codeSha:crypto.createHash('sha256').update(src).digest('hex'),exec:'UI transitions via original step, key handler, actions and campaign code. Stubbed DOM/storage. No rendering or network.',routes:[]};
for(const [w,h,seed] of [[1440,900,53],[320,568,698],[568,320,87],[390,844,4232]]){
 const mem=storage();let ui=create(w,h,mem,seed),checks=0,archives=0,upgrades=0,paid=0,score=0n,firstFull=null,stages=new Set(),pending=0,bookKB=0,steady=0;
 ui.editSetting('sound');
 const reload=()=>{
   ui.save();const a=ui.state(),next=create(w,h,mem,seed),b=next.state();
   for(const k of ['e','garden','phase','done','bonus','hits','chain','best','fr','delegate','blocked'])assert.deepEqual(b[k],a[k],k);
   assert(b.storageOK);ui=next;checks++;
 };
 for(let i=1;i<=rounds;i++){
  assert.equal(ui.state().model.round,i);stages.add(ui.state().model.stage);
  if(i%3===0)ui.editSetting('lang');
  if(i===6)ui.editSetting('delegate');
  let a=ui.state();assert.equal(a.phase,0);
  if(i===3||i===12){
    const available=ui.goals(),target=available.at(-1);
    assert(ui.dispatchField(target));assert.equal(ui.dispatchField(target),false);
    assert.notEqual(ui.next(),target.id);
    const start=ui.state(),energy=JSON.stringify(start.e),initial=start.garden.beds.map(b=>b.juice);
    ui.step(.05);
    const g=ui.state().garden;
    assert(g.beds[4].juice-initial[4]>g.beds[0].juice-initial[0],'directed growth faster than natural growth');
    assert(g.beds[0].juice>initial[0],'unattended garden advances');
    assert.deepEqual(JSON.stringify(ui.state().e),energy);
    reload();
    if(i===12){
      const preferred=ui.goals().find(a=>a.id===ui.next());
      assert(ui.dispatchField(preferred));assert.notEqual(ui.next(),preferred.id);
      assert.notEqual(ui.next(),target.id)
    }
  }
  assert.equal(a.stats.count,i-1);assert.equal(B(a.e.score),score);
  
  for(let q=0;q<20&&ui.state().phase<5;q++){
   a=ui.state();const entry=JSON.stringify(a.e);
   assert(a.goals.length>0,'no reachable next goal');
   if(a.phase===1&&!a.bonus&&i>1&&i%4===3){ui.crystal();for(let k=0;k<300&&!ui.state().bonus&&ui.state().phase===1;k++)ui.step(1/60);a=ui.state()}
   if(a.phase===4){assert(a.e.pending);assert.equal(a.e.log.length,i);reload();archives++}
   if(i<=14||i%32===0)reload();
   ui.enter();let k;
   for(k=0;k<300;k++){
     ui.step(1/60);let b=ui.state();
     if(b.phase!==a.phase||b.blocked!==a.blocked||b.goals.join()!==a.goals.join())break;
   }
   assert(k<300,'No progress in 5 sec at '+JSON.stringify({i,w,h,a}));
   if(a.phase===4)assert.equal(JSON.stringify(ui.state().e),entry);
  }
  a=ui.state();assert.equal(a.phase,5);assert(a.e.pending);
  if(i%3===0){reload();pending++}
  for(let k=0;k<60&&!ui.state().page;k++)ui.step(1/60);
  a=ui.state();assert.equal(a.page,'buy');assert.equal(a.e.log.length,i);assert(ui.valid());
  assert(!/undefined|NaN/.test(ui.html()));
  const r=a.e.last;score+=B(r.revenue)-B(r.cost);assert.equal(B(a.e.score),score);
  assert.equal(B(a.best),score);assert.equal(B(a.e.cash)+B(a.e.capital),score);paid++;
  if(i===1||i%32===0||i===rounds){
    const before=JSON.stringify(a.e);ui.openPage('book');const text=ui.html();bookKB=Buffer.byteLength(text)/1024;
    assert.equal((text.match(/<summary>\d+ · /g)||[]).length,Math.min(i,12));assert(!/undefined|NaN/.test(text));assert.equal(JSON.stringify(ui.state().e),before);ui.closePage();
    assert.equal(ui.state().page,'buy');
  }
  const o=ui.options()[i%3];ui.buy(o.key);upgrades++;assert.equal(ui.state().stats.units,o.units);assert.equal(B(ui.state().e.score),score);
  assert(!ui.state().page);assert.equal(ui.state().e.log.length,i);if(ui.state().e.orbit?.active)firstFull??=i;
 }
 const different=create(w,h,mem,seed);ui.editSetting('lang');const old=mem.record;different.editSetting('motion');assert.equal(old,mem.record);assert(!different.state().storageOK);
 if(rounds>=60)assert(firstFull);
 report.routes.push({w,h,seed,firstFull,checks,archives,upgrades,paid,stages:[...stages],pendingReloads:pending,score:String(score),lastBookKB:Math.round(bookKB),savedBytes:mem.record.length,conflictPreserved:true});
}
console.log(JSON.stringify(report,null,2));
