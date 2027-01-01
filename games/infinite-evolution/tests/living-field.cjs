// Run the actual board, collision, learning and pupil interpreters in an
// isolated test world. The renderer and payout are deliberately absent.
// This test measures field work only. The financial and browser tests are separate.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['memory','genome','living','weave'].map(n=>fs.readFileSync(path.join(__dirname,'../src/'+n+'.js'),'utf8')).join('\n');
function scenario(edition,seed,form){
 const world={seed,form,assert};
 const setup=`
 const {max,min,hypot,abs,cos,sin,PI}=Math,TAU=2*PI,clamp=(a,x,b)=>max(a,min(b,x)),t=x=>x;
 const mute=()=>{},msg=mute,casting=false,document={documentElement:{classList:{toggle:mute}}},$=()=>({addEventListener:mute,classList:{toggle:mute}}),pop=mute,save=mute,ping=mute,sync=mute,burst=mute,float=mute,window={addEventListener:mute};
 const w=1110,h=720,unit=720,u=1,narrow=false,short=false,arcade=true,sprint=false,harvest=3,Takeoff={touch:()=>false,launching:()=>false};
 const e={seed,levels:{mind:1,compute:0,tools:1}},archive={},leaves=Array.from({length:5},(_,i)=>({id:i})),
 towers=[{},{},{}],boosts=[{},{},{}],Foes={wave:()=>[]},closest=xs=>xs[0];
 let clock=0,model={},done=[],phase=0,parries=0,px=0,py=0,flip=1,cool=0,smile=0,immune=0,rush=0,flash=0;
 const dist=p=>hypot(p.x-px,p.y-py),relevant=a=>!phase&&!done.includes(a.id);
 function collect(a){if(relevant(a)){done.push(a.id);if(done.length===harvest)phase=1}}
 `;
 const play=`
 const stats={stars:0,seeds:0,duets:0,depth:0,denied:0,grand:0,orders:0,retained:0,distinct:[]};
 function stage(round){
  done=[];clock=0;phase=0;model={round,id:seed+'-'+round,stage:Math.floor(round/4)};
  prepareRun();layTracks(true);run.crown=0;
 }
 stage(1);
 // The actual self-intersection test must close a useful shape.
 const c=foePixel({x:.5,y:.5});
 for(let j=0;j<=56&&!run.loops;j++){
  const a=TAU*j/52,r=unit*(form===0?.116:.18);
  px=c.x+cos(a)*r;py=c.y+sin(a)*r*(form?.54:1);
  clock+=.016;weaveTrail()
 }
 assert.equal(run.loops,1);assert(run.life.newborn);assert(Living.valid(run.life));
 assert(Living.cross({x:0,y:0},{x:2,y:2},{x:0,y:2},{x:2,y:0}));
 const original=run.life.nodes[0].p.path;
 for(let j=2;j<=11;j++){
  stage(j);
  for(let i=1;i<=77;i++){
    clock=i/30;Living.tick(1/30);
    if(i===14){
     const before=JSON.stringify(run.life),snap=JSON.parse(JSON.stringify(run));
     prepareRun({weave:snap});layTracks(false);
     assert.equal(JSON.stringify(run.life),before);
     const bad=JSON.parse(before);bad.nodes[0].p.aim=99;
     assert(!Living.valid(bad));
    }
  }
  const s=run.life;
  assert(Living.valid(s));assert.equal(s.starts,1);
  assert.equal(run.power,run.gone.length);
  assert.equal(new Set([...run.gone,...s.stolen]).size,run.power+s.stolen.length);
  assert(s.wings.length>0&&s.wings.every(a=>a.closed));
  const work=run.power;Living.tick(0);assert.equal(run.power,work);
  for(const n of s.nodes)if(n.p.depth){assert(n.after>n.before);assert(n.parent&&n.parent<n.id)}
  stats.stars+=work;stats.seeds+=done.length;stats.duets=s.duets;
  stats.depth=max(...s.nodes.map(n=>n.p.depth));stats.grand=Number(!!s.grand);stats.denied=s.rejects;
  stats.retained=s.nodes.length;stats.orders++;
  if(j===5){assert(Living.choose(1))}
  if(j===6)assert.equal(s.wings[0].id,1);
 }
 stats.distinct=JSON.stringify(original);stats`;
 return vm.runInNewContext(setup+code.replace("const edition='duet';","const edition='"+edition+"';")+play,world,{timeout:12000})
}
const report={scope:'12 paired world seeds, two teaching gestures each, ten subsequent isolated boards. No moving enemies, player pickups after teaching, settlement, or time-dependent score. Includes reload at 467 ms and a deliberate reassignment. These are field outcomes, not estimates of human performance.',arms:{}};
for(const arm of ['fixed','solo','duet']){
 const rows=report.arms[arm]=[];
 for(let seed=51237;seed<51249;seed++){
   const a=scenario(arm,seed,0),b=scenario(arm,seed,1);assert.notEqual(a.distinct,b.distinct);
   delete a.distinct;delete b.distinct;
   rows.push({seed,circle:a,ellipse:b})
 }
}
const summary={};
for(const [arm,rows] of Object.entries(report.arms)){
 const all=rows.flatMap(a=>[a.circle,a.ellipse]);summary[arm]=Object.fromEntries(Object.keys(all[0]).map(k=>[k,all.reduce((s,r)=>s+r[k],0)]))
}
report.summary=summary;console.log(JSON.stringify(report,null,2));
