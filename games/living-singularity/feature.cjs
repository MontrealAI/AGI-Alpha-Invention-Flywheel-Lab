// Deliberately selected one-stroke flight. Same inputs until the final lift.
const G=require('./sky')(),F=require('./tape')(G),fs=require('node:fs'),assert=require('node:assert/strict');
let clip=F.fresh(5385468);
clip.rows=[[0,1,245,811],[11,1,110,773],[21,2]];
let s=F.run(clip),timing=[];
for(let t=15;t<=26;t++){
 let alt=F.parse(F.pack(clip));alt.rows[2][0]=t;
 timing.push({at:t,...G.outcome(F.run(alt))})
}
const proof={reel:F.pack(clip),result:G.outcome(s),timing};
assert.deepEqual(F.shift(clip).n,timing[3]&&G.outcome(F.run({...clip,rows:[...clip.rows.slice(0,-1),[18,2]]})));
assert.equal(s.wake,6);assert.equal(s.hands,1);assert.equal(G.outcome(s).solo,5);assert.equal(timing[3].suns,1);
assert.equal(F.digest(F.run(F.parse(proof.reel))),F.digest(s));
const text=JSON.stringify(proof)+'\n';
if(process.argv.includes('--write'))fs.writeFileSync('film.json',text);else assert.equal(text,fs.readFileSync('film.json','utf8'));
console.log(proof.reel,proof.result)
