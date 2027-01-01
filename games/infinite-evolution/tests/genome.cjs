'use strict';
// Standalone simulation. No browser, network, or live game state.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const G=require('../src/genome.js');
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const roles=['gather','guard','grow'];
const sum=a=>a.reduce((v,n)=>v+n,0);
const round=x=>Math.round(x*1000)/1000;
const clip=(x,a,b)=>Math.max(a,Math.min(x,b));
function random(s){
  return ()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)
}
function card(i){
  const r=.096+(i%8)*.018;
  return {path:list(49,k=>{
    const a=Math.PI*k/24,b=r*(1+.15*Math.cos(3*a+i));
    return {x:b*Math.cos(a),y:b*Math.sin(a)*(.70+.07*(i%6))}
  }),purpose:roles[i%3],duration:.74+.12*(i%7),stars:3,blocks:1,seeds:1}
}
const p=G.seed(card(1));
assert(G.valid(p));
const miss={stars:0,seeds:0,blocks:0,paired:false};
for(const x of [null,{},Infinity,[],{...p,depth:-1},{...p,path:[],depth:0},
  {...p,path:Array(16)},{...p,policy:Array(7)},{...p,delay:Infinity},
  {...p,program:'run'},{...p,outcome:{...miss,seeds:10000}},{...p,path:p.path.toReversed()}])assert(!G.valid(x));
for(const x of [null,{...card(1),path:Array(513)},{...card(1),purpose:'other'},{...card(1),duration:NaN},
  {...card(1),path:list(3,()=>({x:0,y:0}))}])assert.equal(G.seed(x),null);
const blank={me:{x:0,y:0},width:1,height:1,foes:[],seeds:[],stars:[],partner:null};
for(const s of [null,blank,{...blank,stars:Array(513)},{...blank,stars:[{x:NaN,y:0}]},
  {...blank,foes:[{x:.1,y:.1,vx:NaN,vy:0}]}])assert.equal(G.plan(p,s),null);
const partner={x:.3,y:.45},other={x:.54,y:.45};
assert.equal(G.plan(p,{...blank,partner,stars:[partner,other]}).x,other.x);
const one={...blank,foes:[{x:.2,y:.3,vx:.2,vy:.1}]};
const intercept=G.plan({...p,lead:4},one);
assert.equal(intercept.x,.2+.2*p.duration);
assert.equal(intercept.y,.3+.1*p.duration);
assert.equal(G.evolve(p,miss,null,Infinity,0).probes,0);
assert.equal(G.evolve(p,miss,null,16,0).probes,16);
assert.notDeepEqual(G.evolve(p,miss,null,16,0).counts,G.evolve(p,{...miss,blocks:3,paired:true},null,16,0).counts);
const clone=x=>JSON.parse(JSON.stringify(x));
const r0=G.evolve(p,miss,card(3),6,23);
assert.deepEqual(G.evolve(clone(p),miss,card(3),6,23),r0);
assert.deepEqual(G.courses(23,false),G.courses(23,false));
for(const b of G.courses(23,false))assert(!G.courses(23,true).some(q=>JSON.stringify(q)===JSON.stringify(b)));

// Independent board generator. Labels are future positions, never in scene.
function board(key,kind){
  const draw=random(key);
  const u=()=>draw()-.5;
  const point=()=>({x:.08+1.24*draw(),y:.08+.84*draw()});
  const centers=list(4,point);
  function target(i){
    const a=centers[i%4];
    if(kind==='rails')return {x:.09+1.22*i/25,y:.5+.31*Math.sin(.33*i+key)+.15*u()};
    if(kind==='edge')return {x:.03+1.34*draw(),y:(i%2?.05:.95)+.08*u()};
    return {x:clip(a.x+.41*u(),.02,1.38),y:clip(a.y+.41*u(),.02,.98)};
  }
  const scene={width:1.4,height:1,me:point(),partner:key%2?centers[0]:null,
    stars:list(kind==='edge'?8:20,target),seeds:list(4,i=>target(i*5)),
    foes:list(6,i=>({...target(i*4),vx:.48*u(),vy:.48*u()}))};
  const turn=scene.foes.map(()=>kind==='reverse'?-.65-.5*draw():.78+.4*draw());
  return {scene,turn}
}
function outcomes(p,b){
  const s=b.scene,a=G.plan(p,s);
  assert(a&&a.delay>=0&&a.duration+a.delay<=2);
  for(const q of a.path){
    assert(q.x+a.x>=-1e-8&&q.x+a.x<=s.width+1e-8&&q.y+a.y>=-1e-8&&q.y+a.y<=s.height+1e-8)
  }
  const foes=s.foes.map((v,i)=>{
    const dt=b.turn[i]*(a.duration+a.delay);
    return {x:v.x+v.vx*dt,y:v.y+v.vy*dt}
  });
  const dist=q=>s.partner?Math.hypot(q.x-s.partner.x,q.y-s.partner.y):Infinity;
  function at(q){
    function hit(o){
      if(dist(o)**2<.018)return false;
      const x=o.x-q.x,y=o.y-q.y;
      if(Math.abs(x)>.241||Math.abs(y)>.241)return false;
      let yes=false,prev=a.path[15];
      for(const v of a.path){
        if((prev.y>y)!==(v.y>y)&&x<(prev.x-v.x)*(y-v.y)/(prev.y-v.y)+v.x)yes=!yes;
        prev=v
      }
      return yes
    }
    const paired=dist(q)>=.18&&dist(q)<=.32;
    const stars=s.stars.filter(hit).length,seeds=s.seeds.filter(hit).length,blocks=foes.filter(hit).length;
    const focus={grow:seeds*6,guard:blocks*6,gather:stars*2}[p.purpose];
    return {feedback:{paired,stars,seeds,blocks},score:stars+3*(seeds+blocks+paired)+focus}
  }
  return {actual:at(a),at}
}
// A direct optimizer samples absolute programs from a fixed prior. Never mutates
// its incumbent. Includes maximum-radius, full lead and dense search from day 1.
function radialPath(base,sample){
  return base.path.map((v,j)=>{
    const angle=j*Math.PI/8,r=sample();
    const coord=f=>Math.round(r*Math.round(1e6*f(angle))/1000)/1e6||0;
    return {x:coord(Math.cos),y:coord(Math.sin)}
  })
}
function direct(incumbent,base,budget,key){
  const draw=random(key^0x117cc892);
  const train=G.courses(key,false),exam=G.courses(key,true);
  let best,fit=-1;
  const trainBefore=G.score(incumbent,train);
  for(let i=0;i<budget;i++){
    const path=radialPath(base,()=>i%4===3?195+Math.floor(draw()*46):240);
    const candidate={...base,path,aim:i===0?3:Math.floor(draw()*4),lead:i===0?4:2+Math.floor(draw()*4),
      duet:Math.floor(draw()*5),focus:Math.floor(draw()*7),duration:i===0?.56:.56+.95*draw(),delay:i===0?0:.35*draw()};
    assert(G.valid(candidate));
    const score=G.score(candidate,train);
    if(score>fit){best=candidate;fit=score}
  }
  const before=G.score(incumbent,exam),after=G.score(best,exam);
  return fit>trainBefore&&after>before?best:incumbent
}

const lineages=48,rounds=7,probes=10,repeats=12;
const kinds=['cluster','rails','edge','reverse'];
const arms=['replay','direct','reset','inherited','radiusOnly'];
const byArm=fn=>Object.fromEntries(arms.map(a=>[a,fn(a)]));
const report={exploratory:{lineages:36,arenasPerArm:1728,meanPoints:{replay:15.429,direct:31.128,
  reset:29.054,inherited:28.924},note:'Prior version without a fixed challenger or saturation check. Historical summary only.'},
  lineages,rounds,probes,repeats,arenasPerArm:lineages*kinds.length*repeats,
  proposalEvaluationsPerOptimizedArm:lineages*rounds*probes,
  boardScoresPerOptimizedArm:lineages*rounds*((probes+1)*6+20),
  promotions:0,rejections:0,rejectedAfterTrainingGain:0,policyChangesProposals:0,methods:{},depths:[],
  arenas:{},comparisons:{},trace:[]};
const totals=byArm(()=>list(lineages,()=>0));
for(const kind of kinds)report.arenas[kind]=byArm(()=>({points:0,regret:0,worseThanReplay:0,focusHits:0,paired:0}));
for(let i=0;i<lineages;i++){
  const base=G.seed(card(i));
  const pupils=byArm(()=>base);
  pupils.radiusOnly={...base,path:radialPath(base,()=>240)};
  for(let j=0;j<rounds;j++){
    const key=0x231b0000+i*1000+j,experience=board(key^0x155b0cb1,'cluster');
    const example=card((i+3*j+6)%lineages);
    pupils.direct=direct(pupils.direct,base,probes,key);
    for(const arm of ['reset','inherited']){
      const parent={...pupils[arm]};
      if(arm==='reset')parent.policy=base.policy;
      const feedback=outcomes(parent,experience).actual.feedback;
      const old=clone(parent),r=G.evolve(parent,feedback,example,probes,key);
      assert.deepEqual(parent,old);
      assert.equal(r.probes,probes);
      assert.equal(sum(r.counts),probes);
      assert(G.valid(r.program));assert.deepEqual(r.program,clone(r.program));
      assert.equal(r.accepted,r.trainAfter>r.trainBefore&&r.after>r.before);
      if(!r.accepted)assert.equal(r.program,parent);
      else {
        assert.equal(r.program.depth,parent.depth+1);
        assert.deepEqual(r.program.outcome,feedback);
        assert.equal(r.program.purpose,base.purpose)
      }
      pupils[arm]=r.program;
      if(arm==='inherited'){
        if(i===0)report.trace.push({key,feedback,train:[r.trainBefore,r.trainAfter],exam:[r.before,r.after],
          accepted:r.accepted,method:r.method,policy:r.program.policy,counts:r.counts});
        if(r.accepted){
          report.promotions++;report.methods[r.method]=(report.methods[r.method]||0)+1
        }else{
          report.rejections++;
          if(r.trainAfter>r.trainBefore)report.rejectedAfterTrainingGain++
        }
        // Counterfactual never feeds either contestant.
        const alt=G.evolve({...parent,policy:base.policy},feedback,example,probes,key);
        if(alt.counts.some((n,k)=>n!==r.counts[k]))report.policyChangesProposals++;
        // Recompute both gate scores without trusting the acceptance flag.
        if(r.accepted){
          assert.equal(G.score(r.program,G.courses(key,true)),r.after);
          assert.equal(G.score(parent,G.courses(key,true)),r.before);
          assert.equal(G.score(r.program,G.courses(key,false)),r.trainAfter);
          assert.equal(G.score(parent,G.courses(key,false)),r.trainBefore)
        }
      }
    }
  }
  report.depths.push(pupils.inherited.depth);
  for(const [k,kind] of kinds.entries())for(let j=0;j<repeats;j++){
    const b=board(0x78320000+7919*i+101*k+j,kind);
    const test=byArm(arm=>outcomes(pupils[arm],b));
    for(const arm of arms){
      const row=report.arenas[kind][arm],{at,actual}=test[arm];
      const h=actual.feedback;
      row.focusHits+=h[{gather:'stars',guard:'blocks',grow:'seeds'}[base.purpose]];
      row.paired+=Number(h.paired);
      row.points+=actual.score;
      totals[arm][i]+=actual.score;
      if(actual.score<test.replay.actual.score)row.worseThanReplay++;
      // Hindsight, same path and closure time. Finite comparison, not an optimum.
      let best=actual.score;
      const path=pupils[arm].path;
      const xs=path.map(q=>q.x),ys=path.map(q=>q.y);
      const l=-Math.min(...xs),r=1.4-Math.max(...xs),t=-Math.min(...ys),d=1-Math.max(...ys);
      for(let x=0;x<=12;x++)for(let y=0;y<=8;y++)
        best=Math.max(best,at({x:l+(r-l)*x/12,y:t+(d-t)*y/8}).score);
      row.regret+=best-actual.score
    }
  }
}
assert(report.promotions&&report.rejections&&report.rejectedAfterTrainingGain&&report.policyChangesProposals);
for(const arm of arms){
  const delta=totals.inherited.map((n,i)=>(n-totals[arm][i])/(kinds.length*repeats));
  const mean=sum(delta)/lineages;
  const se=Math.sqrt(sum(delta.map(x=>(x-mean)**2))/lineages/(lineages-1));
  report.comparisons[arm]={meanPoints:round(sum(totals[arm])/report.arenasPerArm),
    inheritedMinusArm:round(mean),pairedLineageSE:round(se),wins:delta.filter(x=>x>0).length,
    ties:delta.filter(x=>x===0).length,losses:delta.filter(x=>x<0).length}
}
const file=path.join(__dirname,'..','evidence','genome.json'),data=JSON.stringify(report,null,2)+'\n';
if(process.argv.includes('--record'))fs.writeFileSync(file,data);
else assert.equal(fs.readFileSync(file,'utf8'),data);
console.log(report.comparisons);
