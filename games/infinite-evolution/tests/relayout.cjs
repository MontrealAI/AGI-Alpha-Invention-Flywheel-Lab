// Run the actual board, collision, learning and pupil interpreters in an
// isolated test world. The renderer and payout are deliberately absent.
// This test measures field work only. The financial and browser tests are separate.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=['memory','genome','living','weave'].map(n=>fs.readFileSync(path.join(__dirname,'../src/'+n+'.js'),'utf8')).join('\n');
function scenario(seed,form,redraw){
 const world={seed,form,redraw,assert};
 const setup=`
 const {max,min,hypot,abs,cos,sin,PI}=Math,TAU=2*PI,clamp=(a,x,b)=>max(a,min(b,x)),t=x=>x;
 const mute=()=>{},msg=mute,casting=false,document={documentElement:{classList:{toggle:mute}}},$=()=>({addEventListener:mute,classList:{toggle:mute}}),pop=mute,save=mute,ping=mute,sync=mute,burst=mute,float=mute,window={addEventListener:mute};
 let narrow=false;const w=1110,h=720,unit=720,u=1,short=false,arcade=true,sprint=false,harvest=3,Takeoff={touch:()=>false,launching:()=>false};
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
 for(const round of [2,3]){
  stage(round);
  for(let i=1;i<=225;i++){
   clock=i/90;Living.tick(1/90);
   if(round===3 && (i===redraw || redraw===-1 && i%3===1)){
    if(redraw===-1)narrow=!narrow;
    layTracks(false);
   }
  }
 }
 const cargo=run.life.stolen.slice(),claimed=run.gone.slice();
 const before=JSON.stringify(run.life),nodes=run.life.nodes.length;
 const sound=Living.valid(run.life);
 const conserved=new Set([...cargo,...claimed]).size===cargo.length+claimed.length;
 prepareRun({weave:JSON.parse(JSON.stringify(run))});layTracks(false);
 ({seed,form,redraw,cargo,conserved,sound,nodes,reloaded:run.life.nodes.length,exact:JSON.stringify(run.life)===before})`;
 return vm.runInNewContext(setup+code+play,world,{timeout:4000});
}
const rows=[];
for(const seed of [51237,51238,51247])for(const form of [0,1])for(const redraw of [0,1,11,16,39,77,105,201,-1])
 rows.push(scenario(seed,form,redraw));
const failed=rows.filter(r=>!(r.conserved&&r.sound&&r.nodes&&r.exact));
console.log(JSON.stringify({frames:225,hz:90,cases:rows.length,control:rows[0],firstResize:rows[1],failures:failed.length,failed},null,2));
assert.equal(failed.length,0);
