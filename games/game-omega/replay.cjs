// Run with node replay.cjs. Uses the shipped browser trial and engine.
const fs=require('node:fs'),path=require('node:path');
const D=require('./duel')();
const trial=fs.readFileSync(path.join(__dirname,'play.js'),'utf8').split('(()=>{')[0];
const ReplayTrial=Function(trial+'\nreturn ReplayTrial')();
function compare(D,ReplayTrial,count=48,holdout=false){
 const assert=(x,k)=>{if(!x)throw Error(k)},list=D.list;
 const trial=ReplayTrial('echo'),fake={over:true,moves:3,me:56,them:77};
 trial.present(fake,400);trial.present(fake,600);trial.choose('repeat',1950);trial.catchAt(0);
 assert(!trial.summary().secondActive&&!trial.summary().unprompted,'one tap');
 trial.catchAt(.99);assert(!trial.summary().secondActive,'double-tap');
 trial.catchAt(1.21);assert(trial.summary().secondActive&&!trial.summary().unprompted,'unconfirmed');
 trial.present(fake,54000);trial.answer('own');
 assert(trial.summary().unprompted&&trial.summary().immediate&&trial.summary().secondComplete&&trial.summary().latencyMs===1550,'active');
 const controls=['share','clip','stop','sun'];
 for(const choice of controls){
  const t=ReplayTrial('plain');t.present(fake,0);t.choose(choice,35);t.choose('repeat',97);t.catchAt(.2);t.catchAt(3);t.answer('own');
  assert(!t.summary().unprompted,'false replay')
 }
 for(const [arm,reason] of [['plain','asked'],['echo','unsure'],[null,'own']]){
  const t=ReplayTrial(arm);t.present(fake,0);t.choose('fresh',500);t.catchAt(.2);t.catchAt(4);t.answer(reason);
  assert(!t.summary().unprompted,'no inference')
 }
 const metrics={};let introduced=0,grab=0,extra=0,attempts=0;
 const loop=(c,r,n=28)=>list(n,i=>D.at(c,i*D.TAU/n,r));
 const g=D.imprint(loop(D.hatch,115),D.intro(),.91,false);
 function simulate(seed,prev,policy){
  const s=D.arena(seed,g);if(prev)s.encore=D.memories(prev);D.tick(s,0);
  if(prev){
   assert(s.me===0&&s.them===0&&s.claimed===0&&s.t===0,'rollover');
   assert(!s.encore.length||s.encore[0].points===Math.max(...prev.catches.map(c=>c.points)),'wrong stroke');
   if(s.ai.borrowed){introduced++;assert(s.ai.p.every((p,i)=>Math.abs(D.dist(p,s.ai.c)-D.dist(s.encore[0].p[i],s.encore[0].c))<1e-6),'shape')}
  }
  let next=.9,k=0;
  while(!s.over){
   D.tick(s,1/30);if(s.over||s.t<next)continue;
   let a=s.ai;if(policy==='wait'&&(!a||a.end-s.t>.48))continue;
   let c=policy==='roam'?s.nodes[(k*2)%9]:policy==='camp'?s.nodes[4]:a?.c||s.nodes[0],r=policy==='wide'?298:93;
   if(policy==='wait'&&a.borrowed){c=D.active(s).find(v=>a.ids.includes(v.id))||a.c;r=31}
   let before=s.claimed,old=s.me,stars=D.active(s).length;
   const z=D.stroke(s,loop(c,r),.77);
   if(z.flip){grab++;extra+=z.extra}
   assert(stars-D.active(s).length===s.claimed-before,'duplicate');
   assert(s.me===old+(z.points||0),'unearned');
   assert(D.stroke(s,loop(c,r),.77).error==='rest'&&s.me===old+(z.points||0),'same timestamp');
   next=s.t+(policy==='camp'?1.2:policy==='wait'?1:1.86);k++
  }
  assert(s.me===s.lessons.reduce((a,r)=>a+r.points,0),'total');
  return s
 }
 for(let i=0;i<count;i++){
  const seed=holdout?983171+i*293:720711+i*79;
  const prev=simulate(seed,null,'roam');
  for(const k of ['roam','rush','camp','wide','wait']){
   const a=simulate(seed,prev,k),m=metrics[k]??={wins:0,score:0,echo:0,flips:0,extra:0};
   attempts++;m.wins+=Number(a.me>a.them);m.score+=a.me;m.echo+=a.them;m.flips+=a.turned||0;m.extra+=a.extra||0
  }
 }
 return {count,attempts,introduced,grab,extra,metrics}
}
for(const fresh of [false,true]) console.log(JSON.stringify(compare(D,ReplayTrial,48,fresh),null,2));
