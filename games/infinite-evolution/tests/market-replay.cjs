// Migration fixtures and misuse cases for the actual local-game transition.
'use strict';
const assert=require('node:assert/strict'),E=require('../src/economy.js');
const B=BigInt,copy=s=>JSON.parse(JSON.stringify(s));
const digest=x=>require('node:crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
// NOVA #664, 50782a0264c2fa19ce506d1cd57f92a4f86d1816, seed 9226.
// Each triplet records the pending ledger, exact English offers, invested ledger.
const fixtures={
  1:["8587631acb0434ec01e49ca823a7afd664cc0a7abb262e8fc7f67c2ca809e355","5e7296dada1abd48b41da133744ff4fdba01e2dd854c04885e5f7cc62e7528eb","be09880354569582473b43197852a462995491c5e818073ec3102e836fe89aab"],
  2:["9154ba6e3dc125f301cb778c4480f7c54e3ae9b028294b4f8a2473db2d8940e7","a2dadc48e0c811e42c2a307b3f7661440f5c656687c465e387a9ca0c6080a3bb","cd08ec9dd4b7188ae66e0387487a79bc5441f338f8031c0990cff12e6447fa98"],
  8:["964566c4c147581b7d74d36786b54e0b11478cec91453c317f37e7506e388242","0507ec3d90bdc78637fee441dd2a9d51199b19de06cbad4850331f6bf13eff57","2a3687c399d6130dfdc2a3b6f863f768673661f5593a32639b33a885ed5eb83e"],
  17:["61bfe20fe100531409ac2b3cd80719bc6d0f118cace901b769189f9cd403c414","1ba55915a24aca84a9ec6fb34eb2e20293b206f7724dc8d0d4689e4362053d5d","438d979ee51f3ab0786cfaf1b6d378fa6e32d3c3d812495bfafc45e926e72f5e"],
  24:["69943748c8fd1d809121eb983ec063d8b80a8d6e51795b33fe40c165866e8c3f","8e0dabc005e1d1aa47f1a86023181e2bece6fcb66c2c05356bc4e1b638d120eb","987b99cb6e84f5bbadcfe71690b73754688fde69dde81393ad2de4573dc54dd0"],
  30:["b24fc7d77a0efd53e57293db9ae2a92f5128de35358dadc087f16881c910f169","5003de78f7ddfe3fddd6a4ca5b1403f95a92956e90bf080ef476584b7e4efd4f","91a454d06108f307f4f5c73e407fb48070a25ffa6cd226c48934f22bd8b92dc8"]
};
const count={digests:0,legacyRestores:0,continuations:0,rejected:0,tamper:0,sales:0,investment:0,
  invalidFields:0,researchDefences:0,activated:{},missed:{},restores:0,overForecast:0,underForecast:0};
const legacy=E.newGame(9226);
for(let n=1;n<=30;n++){
  const m=E.market(legacy),cmd={id:m.id,proof:true,hits:n%3,...(n===1?{}:{field:[1,1,1],[m.bonus]:true})};
  assert(E.settle(legacy,cmd));const queued=copy(legacy);
  E.ascend(queued);assert.deepEqual(legacy,queued);
  const menu=E.options(queued),choice=menu[(n+1)%3].key;
  assert(E.invest(legacy,choice));
  if(fixtures[n]){
    assert.deepEqual([digest(queued),digest(menu),digest(legacy)],fixtures[n]);count.digests+=3;
  }
  assert(E.valid(queued));assert(E.invest(queued,choice));assert.deepEqual(queued,legacy);
  E.ascend(queued);assert(E.valid(queued));assert.equal(queued.ascend,n+1);
  const original=copy(queued);delete original.ascend;assert.deepEqual(original,legacy);count.legacyRestores++;
  for(let j=0;j<3;j++){
    const r=E.settle(queued,{id:E.market(queued).id,proof:true,field:[1,1,1]});assert(r);
    assert(E.valid(copy(queued)));assert(E.invest(queued,E.options(queued)[0].key));assert(E.valid(copy(queued)));
    count.continuations++;
  }
}
function reject(s,f){
  const before=JSON.stringify(s);
  assert(!f());assert.equal(JSON.stringify(s),before);count.rejected++
}
const add=(o,k)=>o[k]=(o[k]||0)+1;
function play(seed,rounds){
  let s=E.newGame(seed);E.ascend(s);
  let other=10n**15n,owner=0n,reserve=0n,volume=0n,score=0n,capital=0n,revenue=0n,cost=0n,agi=0n,annualNet=0n,drawn=0n,prev=null;
  const reconcile=()=>{
    assert.equal(owner+reserve+other,10n**15n);assert([owner,reserve,other].every(n=>n>=0n));
    assert.equal(B(s.capital),capital);assert.equal(B(s.cash),score-capital);assert.equal(B(s.score),score);
    assert.equal(B(s.revenue),revenue);assert.equal(B(s.cost),cost);
    assert.equal(B(s.sov),owner);assert.equal(B(s.reserve),reserve);assert.equal(B(s.volume),volume);
    assert.equal(B(s.agi),agi);assert.equal(B(s.drawn),drawn);assert.equal(B(s.annualNet),annualNet);
    assert(agi<=drawn&&drawn<=15n*10n**15n);assert(annualNet<=128n*10n**18n);
  };
  const reload=()=>{
    const x=copy(s);assert(E.valid(x));assert.deepEqual(x,s);s=x;count.restores++;
  };
  for(let n=1;n<=rounds;n++){
    const m=E.market(s),a={id:m.id,proof:true,hits:(n+seed)%9};
    const bad=patch=>reject(s,()=>E.settle(s,{...a,...patch}));
    for(const badInput of [{proof:false},{buyer:'self'},{identity:'new'},{sov:'1'},{price:'9999'},{reserve:0},{hits:-1},{security:true,coop:true}])bad(badInput);
    if(n===1){bad({security:true});bad({field:[1,1,1]})}
    else{
      const rare=(2+seed+Math.floor((n-1)/3))%3,valid=[];
      for(let i=0;i<=3;i++)for(let j=0;j<=3-i;j++){
        const field=[i,j,3-i-j];
        if(field[rare]>1||Math.max(...field)>2){bad({field});count.invalidFields++}
        else valid.push(field);
      }
      assert.equal(valid.length,5);bad({});
      // Select an admissible, learnable recipe. Exercise revealed terms in
      // both branches without modifying the live ledger.
      const v=valid[(n+seed)%valid.length];
      a.field=n%5<2&&m.copied?m.copied:v;
      if(n%4!==0)a[['','research','coop','security'][n%4]]=true;
      if(m.copied){
        const command={proof:true,id:m.id,field:m.copied};
        const x=E.settle(copy(s),command),y=E.settle(copy(s),{...command,research:true});
        assert.equal(x.undercut,64);assert.equal(y.undercut,18);assert(+y.alternative-Number(x.alternative)===46);
        assert(B(x.net)<=B(y.net));count.researchDefences++;
      }
    }
    const r=E.settle(s,a);assert(r);count.sales++;
    if(prev){
      assert.equal(r.trial,a.field[prev.fuel]?prev.key:'');
      add(r.trial?count.activated:count.missed,prev.key);
      assert.equal(r.undercut,String(m.copied)===String(r.field)?a.research?18:64:0);
      if(B(r.units)>B(prev.units))count.overForecast++;
      if(B(r.units)<B(prev.units))count.underForecast++;
    }
    const units=B(r.units),price=B(r.price),sold=units*price,billed=B(r.cost),net=sold-billed;
    const spent=sold+(B(r.orders)-units)*B(r.alternative);
    assert(spent<=B(r.budget));assert.equal(B(r.marketSpend),spent);assert.equal(net,B(r.net));assert(net>0n);
    assert(units-B(r.hired)<=130n*B(m.units)/100n);assert(a.coop||!B(r.hired));
    if(r.scenario==='AGI'){agi+=net;drawn+=spent}else annualNet=net;
    score+=net;cost+=billed;revenue+=sold;
    const gross=B(r.grossSov),expense=gross*billed/sold,held=gross/40n;
    assert(expense>=held&&other>=gross);
    owner+=gross-expense;other+=reserve+expense-held-gross;volume+=gross+expense+reserve;reserve=held;reconcile();
    reject(s,()=>E.settle(s,a));
    if(n<=4||n%17===0||n===rounds){
      reload();
      for(const alter of [z=>z.last.net='0',z=>z.ascend=z.log.length+1,z=>z.last.undercut=-1,z=>z.capital='-1']){
        const z=copy(s);alter(z);assert(!E.valid(z));count.tamper++;
      }
    }
    const choices=E.options(s),otherLang=E.options(s,true);
    for(const [i,o] of choices.entries()){
      assert(o.effect&&o.risk&&o.capacity);assert.notEqual(o.effect,otherLang[i].effect);
      assert.equal(o.fuel,otherLang[i].fuel);
    }
    const pick=choices[(n+seed)%3];prev=pick;
    const share={mind:71,compute:79,energy:72,relay:68,shield:65,tools:77}[pick.key];
    const ticket=owner-(gross-expense)*B(100-share)/100n;
    assert.equal(B(pick.cost),score-capital-net*B(100-share)/100n);
    assert(E.invest(s,pick.key));count.investment++;
    other+=ticket;owner-=ticket;volume+=ticket;capital+=B(pick.cost);reconcile();
    reject(s,()=>E.invest(s,pick.key));reject(s,()=>E.settle(s,a));
    if(n%19===0||n===rounds)reload();
  }
  return String(score)
}
for(let i=0;i<32;i++)play(128500+i,36);
const long=play(0xffffffff,1024);
for(const key of Object.keys(legacy.levels))assert(count.activated[key]>0&&count.missed[key]>0);
assert(count.overForecast>0&&count.underForecast>0);assert(B(long)>2n**64n);
assert.equal(E.money('999499999999999999'),'$999Qa');
assert.equal(E.money('999500000000000000'),'$1Qi');
assert.equal(E.money('999499999999999999',true),'999P $');
assert.equal(E.money('1525000000000000000',true),'1,53E $');
assert.equal(E.exactShare({...legacy,annualNet:'1'},false,'ASI'),'0.00000000000000000078125%');
assert.equal(E.exactShare({...legacy,agi:'7500000000000000'},true,'AGI'),'50 %');
console.log(JSON.stringify({fixtureSeed:9226,fixtureOrders:Object.keys(fixtures),seeds:'128500…128531 × 36 and 4294967295 × 1024',long,count},null,2));
