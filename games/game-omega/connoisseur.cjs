// Synthetic challenge battery. It evaluates the shipped rules, never human preferences.
// Reproduce the matched pre-shadow controls with the previous duel.js next to this file.
//   git show 506a1f23640bcb99746400938f0ff3bf71e649e8:games/game-omega/duel.js > prior.cjs
//   node connoisseur.cjs --prior
'use strict';
function audit(D,profiles=['grid','mash','thumb','steal','greedy','rush','safe','rhythm','relax'],n=16,rounds=3,offset=0){
 const loop=(c,r=97,n=34,angle=0,rx=1,ry=1)=>D.list(n,i=>({x:c.x+Math.cos(i*D.TAU/n+angle)*r*rx,y:c.y+Math.sin(i*D.TAU/n+angle)*r*ry}));
 const g=D.imprint(loop(D.hatch,132),D.intro(),1,false);
 const out={};for(const tag of profiles){
  let hist=out[tag]=D.list(rounds,()=>({w:0,d:0,l:0,close:0,me:0,them:0,routs:0,first:0,moves:0,steals:0,bonus:0,fails:0,best:0,mirror:0,turns:0,redirs:0,water:0,roll:0,variety:0}));
  for(let k=0;k<n;k++){
   const seed=4031357+((offset+k)*1619);
   let prev=null;
   for(let j=0;j<rounds;j++){
    const rng=D.random(seed+8449+j*433);
    const [style,adapt]=tag.split(':');
    const name=['switch','feint','rethink','reverse','glance','corners','slide'].includes(tag)?(j%2?'back':'grid'):
     tag==='correct'?(prev&&prev.me<=prev.them?(prev.strategy==='grid'?'back':'grid'):prev?.strategy||'grid'):
     adapt&&j>0?adapt:style;
    let s=D.arena(seed,g);if(prev){s.encore=D.memories(prev);s.returning=true;if(D.pace)s.best=D.pace(prev)}D.tick(s,0);
    let first=0,move=0,ready=.8,flips=0,bonus=0,fails=0,steals=0,watch=null,aim=null,expires=0,seen=new Set(),live=[];
    let shadow=0,mir=0;
    while(!s.over){
     D.tick(s,1/30);if(s.over)break;
     if(s.ai?.borrowed)seen.add(s.ai);
     if(s.t>=18&&!mir){mir=1;shadow=s.me-s.them;}
     if(s.t+.0001<ready)continue;
     let v=D.active(s),a=s.ai,b=s.wing,c=s.nodes[4],r=97,dur=1,skew=0,hand=false;
     const cycle=[0,2,6,8,4,1,3,5,7], mint=x=>x&&x.end-s.t<=.6;
     if(['reverse','glance','corners','slide'].includes(tag)&&s.readAt&&s.t>=s.readAt+.5){
      const next=tag==='glance'?(v.find(x=>x.crown)||v[0])?.i:tag==='reverse'?8-move%9:tag==='slide'?(move+3)%9:cycle[move%9];
      c=s.nodes[next??0];dur=.44
     }
     else if(tag==='feint'&&s.readAt&&s.t>=s.readAt+.5){c=s.nodes[(move*2+2)%9];dur=.44}
     else if(tag==='rethink'&&j>=3){c=s.nodes[cycle[move%9]];dur=.44}
     else if(name==='grid'||name==='back'||name==='jump'){c=s.nodes[name==='back'?8-move%9:name==='jump'?(move*2+2)%9:move%9];dur=.44}
     else if(name==='read'){
      const cand=(s.reply||s.encore?.shadow)?.[s.cursor||0];const choices=v.filter(x=>cand&&D.has(cand.p,x));
      const target=choices[0]||v.find(x=>x.crown)||v[0];if(!target){ready+=.15;continue}c=s.nodes[target.i];dur=.44
     }
     else if(name==='mash'){c=s.nodes[move%9];dur=.26}
     else if(name==='rhythm'){c=s.nodes[cycle[move%9]];dur=.72}
     else if(name==='safe'){c=s.nodes[cycle[move%9]];dur=1.35}
     else if(name==='one'){c=s.nodes[4];dur=.40}
     else if(name==='thumb'||name==='relax'){
      const precision=name==='thumb';const center=v.find(x=>x.crown)||v[Math.floor(rng()*v.length)];if(!center){ready+=.22;continue}
      c=D.at(center,D.TAU*rng(),Math.sqrt(rng())*(precision?65:46));r=60+rng()*45;dur=precision?1.1+rng()*.72:1.72+rng()*.85;skew=.22*(rng()-.5);hand=true
     }else if(name==='rush'){c=a?.c||b?.c||s.nodes[cycle[move%9]];dur=1.21}
     else if(name==='steal'||name==='late'){
      if(!watch){watch=[a,b].filter(v=>v&&v.end-s.t>=.3).sort((x,y)=>x.end-y.end)[0];if(!watch)continue;
       expires=watch.end-.3+(rng()-.5)*(name==='late'?1.12:.32);aim={...watch.c}}
      if(s.t<expires)continue;c=aim;dur=.7;watch=null
     }else if(name==='greedy'||name==='expert'){
      let best=-1;for(let pos of s.nodes){let z=D.inspect(loop(pos),v,D.thorns(s));if(z.error)continue;
       let val=z.hit.length*10+20*+z.hit.some(x=>x.crown)+Math.max(0,z.hit.length-2)*5;
       for(let q of [a,b])if(q){const hit=z.hit.filter(x=>q.ids.includes(x.id)).length;if(hit)val+=hit*(mint(q)?8:4)+(mint(q)?20+(q.borrowed?19:0):0)}
       if(val>best){best=val;c=pos}
      }if(best<0){ready=s.t+.10;continue}
      dur=name==='expert'?.62:1.2;
     }
     const p=loop(c,r,hand?23:34,hand?rng()*6:0,1+skew,1-skew);
     const before=s.me,available=v.length;const z=D.stroke(s,p,dur);
     if(z.error){fails++}
     else {if(!first)first=s.t;if(z.steal)steals++;if(z.flip)flips++;bonus+=z.extra||0;live.push(s.me-before)}
     if(available-D.active(s).length!==((z.hit&&!z.error)?z.hit.length+z.extra:0))throw Error('budget');
     ready=s.t+dur;move++;
    }
    if(s.me!==live.reduce((x,y)=>x+y,0))throw Error('score');
    let a=hist[j],margin=s.me-s.them;
    a.w+=+(margin>0);
    a.d+=+(margin===0);
    a.l+=+(margin<0);
    a.close+=+(Math.abs(margin)<=(s.me+s.them)*.1);
    a.routs+=+(s.me>=2*Math.max(1,s.them));
    a.me+=s.me;
    a.them+=s.them;
    a.first+=first||24;
    a.moves+=s.moves;
    a.steals+=steals;
    a.bonus+=bonus;
    a.fails+=fails;
    a.best+=Math.max(0,...live);
    a.mirror+=+(shadow*margin<0);
    a.turns+=flips;
    a.redirs+=s.reroutes||0;
    a.water+=+(s.them===0);
    a.roll+=+(prev&&prev.me===s.me&&prev.them===s.them);
    a.variety+=seen.size;
    a.trained=(a.trained||0)+ +(!!s.encore?.shadow);
    a.shadow=(a.shadow||0)+(s.traceScore||0);
    a.effort=(a.effort||0)+move;
    if(s.encore?.shadow&&s.mirror)throw Error('Third opponent');
    if(D.pace){
     const track=D.pace(s);
     if(track.score!==Math.max(s.me,s.best?.score||0)||(track.splits.at(-1)?.sum||0)!==track.score)throw Error('pace');
    }
    if(s.encore?.shadow)for(const v of s.encore.shadow){
     if(v.time<1.25||v.time>=24)throw Error('shadow bounds');
    }
    s.strategy=name;a.seen=(a.seen||0)+ +(!!s.reply);
    if(s.encore?.book?.length>4)throw Error('unbounded');
    if(s.reply){
     const fixed=s.encore.shadow.filter(q=>q.time<s.readAt+1.25);
     if(s.reply.filter(q=>q.time<s.readAt+1.25).length!==fixed.length||!fixed.every((q,i)=>q===s.reply[i]))throw Error('withdrawal')
    }
    prev=s;
   }
  }
 }return {n,rounds,out}
}
const matches=["grid","mash","rhythm","thumb","safe","steal","late","expert","grid:back","grid:jump","grid:read"];
// git show a1e3dead3be7594e24922a0e8960d844d7796dde:games/game-omega/duel.js > single.cjs
const D=process.argv.includes('--prior')?require('./prior.cjs')():process.argv.includes('--single')?require('./single.cjs')():require('./duel')();
const long=['switch','correct','feint','rethink','safe','expert','steal','thumb'];
const warning=['switch','reverse','glance','corners','slide'];
const results=process.argv.includes('--warning')?audit(D,warning,32,3,9810):process.argv.includes('--long')?audit(D,long,16,9,8192):audit(D,matches,32,3,1744);
console.log(JSON.stringify(results,null,2));
