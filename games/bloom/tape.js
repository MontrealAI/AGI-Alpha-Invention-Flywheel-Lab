function Tape(G,M){
 const letters='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKL';
 const route='https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/bloom/index.html';
 const fresh=(seed=8633,l=1)=>({seed,l,moves:[]});
 function pack(x){
  return '#b1.'+x.seed.toString(36)+'.'+x.l+'.'+x.moves.map(([a,b])=>letters[a]+letters[b]).join('')
 }
 function parse(str){
  if(typeof str!=='string'||str.length>8000)return null;
  const m=/^#b1\.([0-9a-z]{1,7})\.([012])\.([0-9a-zA-L]*)$/.exec(str);
  if(!m||m[3].length%2)return null;
  const x=fresh(parseInt(m[1],36),Number(m[2]));
  if(x.seed>4294967295)return null;
  for(let k=0;k<m[3].length;k+=2)x.moves.push([letters.indexOf(m[3][k]),letters.indexOf(m[3][k+1])]);
  if(pack(x)!==str)return null;
  return x
 }
 function run(x,model=2){
  let state=G.fresh(x.seed,x.l),play=null,before=null;
  for(const p of x.moves){
   const step=M.step(state,p,'learn',model);
   if(!step)return null;
   before=state;state=step.state;play=step.play
  }
  return {state,play,before}
 }
 const read=(str,model=2)=>{const x=parse(str);return x&&run(x,model)?x:null};
 const link=(x,fr)=>route+'?lang='+(fr?'fr':'en')+pack(x);
 function advise(s,model=2){
  if(s.over)return null;
  let best=null;
  for(const p of G.pairs(s.b)){
   const play=M.plan(s,p,'learn',model);
   if(!best||play.quality>best.play.quality)best={p,play}
  }
  return best
 }
 return {route,pack,parse,run,read,fresh,link,advise}
}
if(typeof module!=='undefined')module.exports=Tape;
