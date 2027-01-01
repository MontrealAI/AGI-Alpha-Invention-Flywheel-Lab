// Select an actual seven-flight story by testing legal inputs. No edits to contestants or scores.
const fs=require('node:fs'),assert=require('node:assert/strict');
const D=require('./physics')(),G=require('./engine')(D),lens=require('./assist')(D,G);
const base=765810;
for(let i=0;i<1800;i++){
 const s=G.saga(base+i),r=D.rng(735*i+1321),gestures=[],facts=[];
 for(let t=0;t<7;t++){
  const w=G.start(s),g=G.suggest(s,w);
  if(t===1&&w.team.champ.flyer.raw<=Math.max(...w.team.agents.filter(a=>a.op===-1).map(a=>a.flyer.raw)))break;
  if(t===2&&(!g||g.score.you<=g.score.them||g.score.you<8))break;
  let best=-Infinity,move,press;
  for(let k=0;k<(t===2?1:45);k++){
   const z=w.v.stars[~~(16*r())],q=k===0&&g?g.aim:D.finger(z.x+(r()-.5)*82,z.y+(r()-.5)*90);
   const m=lens(s,w,q,false,g),a=m.score,c=a.cut,delta=a.you-a.them;
   if(!t&&(!c||delta<4||a.you<10||c.x<125||c.x>595||c.y>772||c.y<370))continue;
   if(t===1&&(!m.better||delta>=-3||a.you<4||a.them<10))continue;
   if(t===3&&!a.link)continue;
   if(t===6&&(s.you+delta<=s.them||s.you+delta>s.them+12||s.power+a.count<48))continue;
   const val=!t?delta+3*a.count: t===1?a.them+a.count-a.you/5: t===2?delta: t===6?12-delta+a.you:3*a.count+2*a.link-Math.abs(s.you+delta-s.them-2)*.55;
   if(val>best){best=val;move=m;press=q}
  }
  if(!move)break;
  gestures.push([press.x,press.y]);
  const {you,them,cut,link,count}=move.score;
  facts.push({you,them,cut:cut&&[cut.x,cut.y,cut.at].map(v=>Math.round(v*100)/100),link,count,prior:move.previous,pilot:move.leader+1,solo:move.enemy.raw,discovery:move.better,borrowed:!!t&&!!g&&move.aim.x===g.aim.x&&move.aim.y===g.aim.y});
  G.settle(s,w,move)
 }
 if(s.rounds.length===7&&G.capacity(s)===48){
  assert.deepEqual(G.replay(G.unpack(G.pack(s))),s);
  const data={seed:s.seed,gestures,pack:G.pack(s),facts,score:[s.you,s.them],links:s.links,capacity:G.capacity(s),fragment:'#s1.'+Buffer.from(JSON.stringify(G.pack(s))).toString('base64url')};
  fs.writeFileSync('evidence/feature.json',JSON.stringify(data,null,2)+'\n');console.log(data.seed,data.score);console.table(facts);break
 }
 if(i===1799)throw Error('No complete flight found')
}
