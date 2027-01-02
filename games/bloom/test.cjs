const assert=require('node:assert/strict');
const G=require('./engine')(),M=require('./minds')(G,require('./prior.json')),T=require('./tape')(G,M);
const initial=G.fresh(8633),open=[6,11],first=M.plan(initial,open);
assert.deepEqual([0,1,2].map(m=>M.plan(initial,open,'learn',m).count),[6,17,18]);
assert.deepEqual(first.attempts.map(a=>a[0]),[11,11,15,8,18,11]);
assert.equal(first.lines[0].cells.length,6);
assert.equal(first.depth,5);
assert.equal(first.next.generation,1);
assert.equal(Math.max(...G.pairs(initial.b).map(p=>M.plan(initial,p).count)),20);
assert.equal(T.pack({...T.fresh(),moves:[open]}),'#b1.6nt.1.6b');
assert.equal(T.run(T.read('#b1.6nt.1.6b')).state.echo,12);
for(const invalid of ['#b1.6nt.1.6bL','#b1.0.1.00','#b1.00.1.','#b1.zzzzzzz.1.','#b1.6nt.3.','#b1.6nt.1.M0',null,'#b1.6nt.1.'+'6b'.repeat(4000)])assert.equal(T.read(invalid),null);
const gap=initial.b.slice();gap[8]=0;assert.equal(G.line(gap,6,11),null);
assert.equal(G.line(initial.b,6,14),null);
let turns=0,rounds=0,carry=0,max=0;
for(let l=0;l<3;l++)for(let k=0;k<120;k++){
 const seed=G.word(2222+k),x=T.fresh(seed,l),rnd=G.random(seed);
 let s=G.fresh(seed,l);
 while(!s.over&&s.t<45){
  const actions=G.pairs(s.b);
  const p=k<4?T.advise(s).p:actions[Math.floor(rnd()*actions.length)];
  const {state:n,play:t}=M.step(s,p);
  assert.deepEqual(t,M.plan(s,p.slice().reverse()));
  if(s.mind?.generation&&t.w===s.mind.w)carry++;
  assert.equal(t.attempts.length,6);
  assert.equal(t.quality,Math.max(...t.attempts.map(a=>a[2])));
  assert.equal(n.total-s.total,t.count);assert.equal(n.echo-s.echo,t.count-t.lines[0].cells.length);
  const old=s.b.filter(Boolean).length,added=G.tide(s).flat().length;
  const spill=n.drops.filter(([a,b])=>b>=G.N).length;
  assert.equal(old+added,n.b.filter(Boolean).length+t.count+spill);assert.equal(t.danger,spill);
  assert.equal(n.over,spill>0||!G.pairs(n.b).length);
  const seen=new Set(),hubs=new Set();
  for(const a of t.lines){
   const segment=G.line(s.b,a.from,a.to);assert.deepEqual(segment,a.cells);
   if(a.depth){
    const host=t.lines.find(b=>b.depth===a.depth-1&&b.cells.slice(1,-1).includes(a.from));
    assert(host&&!hubs.has(a.from));hubs.add(a.from);
    assert.notEqual(Math.abs(host.cells[0]-host.cells[1]),Math.abs(segment[0]-segment[1]));segment.shift()
   }
   for(const i of segment){assert(!seen.has(i)&&t.used[i]);seen.add(i)}
  }
  assert.equal(seen.size,t.count);
  for(const [i,v] of G.heights(n.b).entries())for(let j=0;j<G.H;j++)assert.equal(!!n.b[G.idx(i,j)],j<v);
  turns++;s=n;x.moves.push(p);max=Math.max(s.depth,max)
 }
 const y=T.read(T.pack(x));assert.deepEqual(y,x);assert.deepEqual(T.run(y).state,s);
 if(s.over)assert.equal(T.read(T.pack(x)+'6b'),null);
 rounds++
}
// Keep curated discoveries separate from the unselected runs above.
console.log({rounds,turns,carry,max});
for(const [token,win,reset] of [['#b1.13d3.1.osgm675bhF',28,23],['#b1.6nt.1.6b67hn06nz',17,16]]){
 const x=T.read(token),p=x.moves.at(-1),r=T.run(x);
 const parent=M.step(G.fresh(x.seed,x.l),x.moves[0]).play;
 assert(parent.gain);assert.equal(r.play.count,win);
 assert.equal(r.play.w,r.before.mind.w);
 assert.deepEqual(parent.w,r.play.w);
 assert.equal(M.plan(r.before,p,'reset').count,reset);
 assert.equal(M.plan(r.before,p,'portfolio').count,reset);
 assert.equal(M.plan({...r.before,mind:undefined},p).count,reset);
 console.log(token,r.play.count,reset)
}
