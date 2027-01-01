const fs=require('node:fs'),assert=require('node:assert/strict'),D=require('./physics')(),G=require('./engine')(D);
const lens=require('./assist')(D,G);
const names=['impatient','thumb','crown','reader','arcade','precision','optimizer','relay','fixed','guided','copy','magnet','slide','halo','repeatSix'];
function sessions(mode,N,switchOn){
 let wins=0,draws=0,margin=0,links=0,full=0,swaps=0,observed=0,matched=0,zeroes=0,first=0,initial=0,winning=0,changed=0,opened=0,quality=0,battery=0;
 let returned=0,echo=0,lost=0,turns=0,distinct=new Set();
 for(let i=0;i<N;i++){
  const s=G.saga(412871+i*937),r=D.rng(574+i*711);let wasLoss=false;
  for(let j=0;j<7;j++){
   const w=G.start(s),v=w.v,guide=G.suggest(s,w);
   const cost=({slide:3,reader:6,arcade:16,precision:42,optimizer:112,relay:28})[mode]||1;
   function duel(a){
    const m=G.resolve(s,w,D.finger(a.x,a.y));
    if(!switchOn)m.score=G.meet(v,m.shot,m.enemy,true,false);
    return m
   }
   const pre=v.stars[~~(16*r())];
   let best=-Infinity,move=null;
   for(let b=0;b<cost;b++){
    let p=['slide','halo'].includes(mode)&&!b&&guide?guide.aim:['crown','repeatSix'].includes(mode)?v.stars[v.crown]:mode==='fixed'?{x:360,y:570}:
     mode==='guided'&&guide?guide.aim:mode==='copy'&&w.hint?w.hint:!b?pre:v.stars[~~(16*r())];
    const u=['thumb','magnet','slide','halo','repeatSix'].includes(mode)?56:cost>1?74:0;
    const a=D.finger(p.x+(r()-.5)*u,p.y+(r()-.5)*u);
    const m=['magnet','slide','halo','repeatSix'].includes(mode)?lens(s,w,a,false,guide):duel(a),k=m.score;
    const val=k.you-k.them+(mode==='relay'?k.link*16+k.count*.72:k.link*1.25);
    if(val>best){best=val;move=m}
   }
   const k=move.score;
   assert.equal(k.you+k.them,k.events.reduce((a,e)=>a+v.stars[e.id].value,0));
   assert.equal(k.events.length,new Set(k.events.map(e=>e.id)).size);
   assert.equal(w.team.agents.length,224);
   assert.ok(!w.team.old||w.team.champ.val>=w.team.old.val);
   assert.equal(w.team.champ.flyer.aim.x,G.target(v,w.team.champ.g).x);
   if(j===0){first+=+(k.you>0);initial+=+(k.you>k.them)}
   if(j>0&&s.rounds.at(-1).better){
    observed++;const p=s.rounds.at(-1),a=duel(w.hint),b=duel(p.enemy.aim);
    quality+=a.shot.raw-b.shot.raw;
    changed+=+(a.aim.x!==b.aim.x||a.aim.y!==b.aim.y);
    matched+=+(a.shot.raw>=p.enemy.raw);opened+=+(a.shot.raw>b.shot.raw);
   }
   distinct.add(move.shot.mask);
   if(wasLoss){lost++;returned+=+(k.you>k.them)}
   wasLoss=k.you<k.them;winning+=+(k.you>k.them);swaps+=+!!k.cut;echo+=+move.taught;zeroes+=+(k.you===0);turns++;
   G.settle(s,w,move)
  }
  if(switchOn&&i<4){
   const c=G.unpack(JSON.parse(JSON.stringify(G.pack(s))));assert(c);const x=G.replay(c);
   assert.deepEqual(x,s);
   assert.throws(()=>G.settle(s,G.start(x),s.rounds[6]));
   const brain=G.mix(s.brain,G.fresh());assert(brain.pool.length>0);assert(G.unpack(G.pack({...s,initial:brain})));
  }
  margin+=s.you-s.them;links+=s.links;wins+=+(s.you>s.them);draws+=+(s.you===s.them);full+=+(G.capacity(s)===48);battery+=s.battery
 }
 return {mode,N,switchOn,wins,draws,meanMargin:margin/N,firstNonzero:first,firstWin:initial,winning,turns,swaps,links,full,meanRange:battery/N,patterns:distinct.size,zeroes,echo,lossFollowups:lost,recoveries:returned,transfer:{observed,changed,matched,beatsReplay:opened,gain:quality/observed}}
}
const N=+process.argv[2]||48;
const records=[...names.map(x=>sessions(x,N,true)),...['reader','arcade','precision','thumb'].map(x=>sessions(x,N,false))];
for(const m of [[],null,'{}',[42,[],[2],[],[]],[34,[],Array(10).fill(5),null,Array(7).fill([48,999])]])assert.equal(G.unpack(m),null);
console.table(records.map(({mode,switchOn,wins,draws,meanMargin,firstNonzero,firstWin,zeroes,full,swaps,links})=>({mode,switchOn,wins,draws,meanMargin,firstNonzero,firstWin,zeroes,full,swaps,links})));
fs.writeFileSync('evidence/profiles.json',JSON.stringify(records,null,2)+'\n')
