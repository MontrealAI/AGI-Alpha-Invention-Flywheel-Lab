const Duel=require('./duel'),Swarm=require('./swarm');
function campaign(D,seed,mode,other=null){
 const {at,TAU,hatch,list}=D,first=list(32,i=>at(hatch,TAU*i/32,132));
 const g=D.imprint(first,D.intro(),1,false),s=D.arena(seed,g,other);
 let next=.9,cursor=0;
 for(let k=0;k<=24*30+1&&!s.over;k++){
  D.tick(s,1/30);
  if(s.t<next||s.over||mode==='idle')continue;
  let a=s.ai;
  if(mode==='cut'&&(!a||a.end-s.t>.49))continue;
  let n=mode==='cut'?a.c:mode==='attack'&&a?a.c:s.nodes[(cursor%9+9)%9];
  cursor+=mode==='camp'?0:2;
  const r=mode==='big'?310:mode==='cut'?128:mode==='fast'?91:97;
  const p=list(28,i=>at(n,TAU*i/28,r));
  D.stroke(s,p,.86);
  next=s.t+({slow:2.8,mid:1.86,cut:1,big:.96,attack:1.9,camp:1.2,fast:1.26})[mode]
 }
 return s
}
function qualify(D,campaign,N=24){
 const ok=(b,msg)=>{if(!b)throw Error(msg)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const summary={}, seeds=D.list(N,i=>881+i*175);
 for(const mode of ['idle','big','camp','slow','mid','attack','cut','fast']){
  const row=summary[mode]={wins:0,score:0,opponent:0,steals:0,misses:0};
  for(const seed of seeds){
   const s=campaign(D,seed,mode);
   ok(s.over&&s.t===24&&s.me>=0&&s.them>=0&&s.mirror,'round');
   ok(s.me===s.lessons.reduce((a,b)=>a+b.points,0),'scoring');
   ok(s.lessons.length===s.moves&&s.genes.n===s.moves+1,'teaching');
   const link=D.code(seed,s.genes),v=D.parse(link);
   ok(v&&eq(v.g,s.genes)&&v.seed===seed&&link.length<32,'link roundtrip');
   ok(!D.parse(link+'-')&&!D.parse('e1.0.XXXXXXXXXXXXXXXXXXX')&&!D.parse('e1.1.'+'A'.repeat(5e3)),'invalid link');
   row.wins+=+(s.me>s.them);row.score+=s.me;row.opponent+=s.them;row.steals+=s.flips;row.misses+=s.miss;
   if(seed===seeds[0]){
    ok(eq(s,campaign(D,seed,mode)),'determinism');
    const l=campaign(D,seed,'mid',v.g);
    ok(eq(l.learner,v.g)&&l.visitor&&l.genes!==l.learner,'challenge separation');
    ok(eq(l,campaign(D,seed,'mid',v.g)),'challenge replay')
   }
  }
 }
 const circle=D.list(36,i=>D.at(D.hatch,i*D.TAU/36,124)),oval=D.list(36,i=>D.at(D.hatch,i*D.TAU/36,118+39*Math.sin(D.TAU*i/18)));
 ok(D.inspect(circle,D.intro(),[]).hit.length===3,'hatch');ok(D.inspect(circle,D.intro(),[D.hatch]).error==='trap','trap');
 let changed=0;
 for(const seed of seeds){
  const test=p=>{const s=D.arena(seed,D.imprint(p,D.intro(),.9,false));D.tick(s,1/30);return s.ai.p};
  if(!eq(test(circle),test(oval)))changed++
 }
 ok(changed===N,'inheritance');
 return {seeds,changed,summary}
}
function qualifySun(D,S,N=24){
 const run=(seed,policy,world=1)=>{
  const s=campaign(D,seed,'mid');s.first=D.imprint(D.list(36,i=>D.at(D.hatch,i*D.TAU/36,133)),D.intro(),1,false);
  const u=S.begin(s,world);
  const assert=(x,k)=>{if(!x)throw Error(k)};
  let failed=0,gen=0,tries=0;
  const ablation={trials:0,direct:0,inherit:0,reset:0,win:0,loss:0,unique:0};
  assert(!S.submit(u,[])&&!S.submit(u,[S.C,S.C,S.C]),'invalid stroke');
  while(!u.done&&tries<180){
   const q=S.sky(u),n=q.jewels[(tries*3+(policy==='lab'?0:1))%12];
   const p=D.list(26,i=>D.at(S.C,n.a+(i/25-.065)*(policy==='lab'?1.62:1.62),214));
   tries++;
   const m=S.sample(p,q);
   if(!m.error&&u.lab>1){
    const score=x=>x?1+x.extras.length:0;
    const direct=score(S.search(u,p,q,m,'direct')),reset=score(S.search(u,p,q,m,'reset'));
    const learned=score(S.search(u,p,q,m));
    ablation.trials++;ablation.direct+=direct;ablation.reset+=reset;ablation.inherit+=learned;
    ablation.win+=+(learned>direct);ablation.loss+=+(learned<direct);
    ablation.unique+=+(learned>0&&direct===0)
   }
   if(!S.submit(u,p)){
    failed++;S.tick(u,.48);continue
   }
   assert(!S.submit(u,p),'double-submit');
   const {path}=u.flight.plan;
   assert(D.dist(p.at(-1),path[0])===0&&D.dist(p[0],path.at(-1))===0,'open path');
   assert(!q.hazards.some(v=>S.near(path,v)<27),'route unsafe');
   S.tick(u,1.46);gen++;
   assert(u.spent+u.stock===u.earned&&u.stock>=0&&u.gen===gen&&u.built<=4096,'conservation');
   assert(u.rounds.at(-1).own+u.rounds.at(-1).other<=12,'duplicate light');
   assert(D.parse(u.rounds.at(-1).child),'offspring')
  }
  assert(u.done&&u.built===4096,'destination');
  const z=u.earned;S.tick(u,940);assert(z===u.earned,'idle');
  assert(!S.submit(u,[S.C,S.C,S.C]),'after completion');
  return {seed,gen,tries,failed,ablation,relays:u.rounds.filter(r=>r.joint).length,lab:u.lab,works:u.works,earned:u.earned,invested:u.spent,
   active:u.rounds.filter(r=>r.other).length,visited:u.rounds.reduce((a,r)=>a+r.total,0)}
 };
 const builds=[];
 for(let i=0;i<N;i++){
  const seed=31547+i*1087;
  for(const p of ['lab','works'])builds.push(run(seed,p,i%3+1))
 }
 if(JSON.stringify(builds[0])!==JSON.stringify(run(31547,'lab')))throw Error('repeat');
 return builds
}
const D=Duel(),result={duel:qualify(D,campaign),solar:qualifySun(D,Swarm(D))};
console.log(JSON.stringify(result,null,2));
