// The same pointer stroke on both attempts. Only its release moves by 3 ticks.
const cv=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path'),G=require('./sky')(),F=require('./tape')(G);
const reel=require('./film.json').reel,late=F.parse(reel),early=F.parse(reel);early.rows[2][0]=18;
const lang=process.argv[2],dir=path.resolve(process.argv[3]),sample=process.argv.includes('--sample'),fr=lang==='FR',T=(a,b)=>fr?b:a;
const mat=JSON.parse(fs.readFileSync(path.join(dir,'qr-'+lang+'.json'),'utf8'));
const out=cv.createCanvas(1080,1920),b=out.getContext('2d'),screen=cv.createCanvas(1440,2440),c=screen.getContext('2d');
const scene=require('./paint')(c,G,cv.createCanvas),gold='#ffd16e',milk='#fff7e4',mint='#82ffe4',ink='#06091a';
const clamp=x=>Math.max(0,Math.min(1,x));
function key(t,keys,smooth=false){
 for(let i=1;i<keys.length;i++){
  const [a,x]=keys[i-1],[d,y]=keys[i];if(t<d){const q=clamp((t-a)/(d-a));return x+(y-x)*(smooth?.5-.5*Math.cos(q*Math.PI):q)}
 }return keys.at(-1)[1]
}
function txt(s,x,y,size,color,max=644,font='Inter'){
 b.textAlign='center';b.textBaseline='middle';b.font='700 '+size+'px "'+font+'"';b.fillStyle=color;b.fillText(s,x,y,max)
}
function cap(t,at,h,v,col=gold){
 const f=clamp((t-at)/.26);
 b.save();b.translate(360,1010+16*(1-f)**2);const a=1+.03*Math.sin(f*Math.PI);b.scale(a,a);
 txt(h,0,-43,39,milk);txt(v,0,32,68,col,637,'Space Grotesk');b.restore()
}
function rect(x,y,w,h,f){b.fillStyle=f;b.fillRect(x,y,w,h)}
function fade(y,z){const g=b.createLinearGradient(0,y,0,z);g.addColorStop(0,ink);g.addColorStop(1,ink+'00');rect(0,Math.min(y,z),720,Math.abs(y-z),g)}
const times=[[0,5],[.98,19],[1.91,49],[2.27,62],[2.68,0],[3.85,18],[4.22,22],[5.15,38],[7.2,86],[9.43,137],[11.18,179],[13.65,233],[14.74,259],[16.7,300],[18.41,341]];
const camera=[
 [0,3.35,278,864],[.93,2.68,202,805],[1.7,2.52,190,788],[2.3,1.52,221,728],[2.72,2.52,267,830],[3.95,2.55,213,812],[5.18,2.03,186,763],
 [6.17,1.81,160,649],[7.23,1.77,188,500],[9.41,1.56,202,340],[10.2,1.21,320,385],[11.19,1.54,470,345],[12.15,1.84,521,365],
 [13.47,2.05,533,492],[14.78,2.09,534,539],[15.74,1.92,519,661],[16.58,1.86,518,736],[17.35,1,360,542],[18.4,1,360,542]];
async function main(){
 const poster=await cv.loadImage('../../docs/research/infinite-evolution/living-singularity/fan.webp');
 const cues=[];c.scale(2,2);let last=4;
 for(let i=0;i<660;i++){
  if(i%22===0)global.gc?.();
  if(sample&&![0,29,56,90,120,143,185,224,296,361,408,447,495,534,580].includes(i))continue;
  let t=i/30,tick=Math.floor(key(t,times)),clip=t<2.68?early:late;
  const s=F.run(clip,Math.min(300,tick)),part=j=>key(t,camera.map(v=>[v[0],v[j]]),true),z=part(1),x=part(2),y=part(3);
  for(let e of s.events)if(last<e.t&&e.t<=tick&&['sun','food','birth'].includes(e.kind))cues.push([i,e.kind,e.id??e.star]);
  last=tick;
  b.save();b.scale(1.5,1.5);rect(0,0,720,1280,ink);
  if(t<18.4){
   scene.draw(s,tick,{fr,film:true,aim:s.intent,post:Math.max(0,tick-300)});
   const X=Math.min(0,Math.max(720*(1-z),360-x*z)),Y=Math.min(192-112*z,Math.max(957-1000*z,542-y*z));
   b.save();b.beginPath();b.rect(0,124,720,875);b.clip();b.drawImage(screen,X,Y,720*z,1220*z);b.restore();
   rect(0,0,720,136,ink);fade(136,210);fade(1000,858);
   txt('GAME Ω  /  X',148,83,28,gold,246);
   txt(T('SUNS','SOLEILS')+'   '+s.wake+' / 6',563,83,30,milk,259);
   rect(53,124,614,2,'#635580');rect(53,122,614*s.wake/6,5,gold);
   if(t<2.67)cap(t,0,T('I LET GO','J’AI LÂCHÉ'),T('TOO SOON.','TROP TÔT.'),'#ffa68a');
   else if(t<4.76)cap(t,2.67,T('THIS TIME I WAIT','CETTE FOIS, J’ATTENDS'),T('⅛ SECOND.','⅛ DE SECONDE.'));
   else if(t<7.19)cap(t,4.76,T('MY CHAIN','MA CHAÎNE'),T('TAKES OFF.','S’ENVOLE.'),mint);
   else if(t<9.41)cap(t,7.19,T('MY HAND IS','JE NE TOUCHE'),T('OFF THE SCREEN.','PLUS À RIEN.'),mint);
   else if(t<12.12)cap(t,9.41,T('THEY LEARN','ILS APPRENNENT'),T('TOGETHER.','ENSEMBLE.'));
   else if(t<14.73)cap(t,12.12,T('LOW ON POWER.','PRESQUE À SEC.'),T('WATCH THE RING.','REGARDEZ L’ANNEAU.'),mint);
   else if(t<16.73)cap(t,14.73,T('THE ORBIT','L’ORBITE'),T('REACHED THEM.','LES A REJOINTS.'));
   else cap(t,16.73,T('I LIT ONE.','J’EN AI ÉVEILLÉ UN.'),T('THEY LIT FIVE.','EUX, CINQ.'),mint);
   txt(t<2.68?T('TAKE  01     /     1 SUN AT THE END','ESSAI  01     /     1 SOLEIL À LA FIN'):T('TAKE  02     /     ONE GESTURE','ESSAI  02     /     UN SEUL GESTE'),360,1154,24,'#d1c5e7');
  }else{
   txt('GAME Ω  /  X',360,94,31,gold);txt(T('The Living Singularity','La singularité vivante'),360,170,56,milk,662,'Space Grotesk');
   b.drawImage(poster,0,230,720,405);
   txt(T('When would you let go?','Quand lâcheriez-vous ?'),360,713,46,milk);
   const n=mat.length,side=(n+8)*8,x0=540-side/2,y0=1154;
   b.save();b.resetTransform();rect(x0,y0,side,side,'#fff');
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(mat[y][x])rect(x0+(x+4)*8,y0+(y+4)*8,8,8,'#0b0919');
   b.restore();txt(T('PLAY THIS SKY','JOUEZ DANS CE CIEL'),360,1120,30,gold);
   txt('α × Ω = ∞',360,1184,29,milk)
  }
  for(const a of [2.68,4.22,9.43,16.7,18.4])if(t>=a&&t-a<.24)rect(0,0,720,1280,'rgba(255,242,193,'+.195*(1-(t-a)/.24)**2+')');
  b.restore();
  if(sample)fs.writeFileSync(path.join(dir,lang+i+'.jpg'),out.toBuffer('image/jpeg',92));
  else if(!process.stdout.write(Buffer.from(out.data())))await new Promise(ok=>process.stdout.once('drain',ok))
 }
 if(!sample)fs.writeFileSync(path.join(dir,lang+'.json'),JSON.stringify(cues))
}
main().catch(e=>{console.error(e);process.exitCode=1});
