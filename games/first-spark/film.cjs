// A moving camera, one legal replay and a labelled parent-policy comparison.
const cv=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path'),G=require('./spark')(),F=require('./tape')(G);
const record=require('./film.json'),w=F.unpack(record.code),start=F.replay(w,1),l=F.lesson(w);
const lang=process.argv[2],dir=path.resolve(process.argv[3]),sample=process.argv.includes('--sample'),fr=lang==='FR',T=(a,b)=>fr?b:a;
process.chdir(__dirname);
const mat=JSON.parse(fs.readFileSync(path.join(dir,'qr-'+lang+'.json'),'utf8'));
const out=cv.createCanvas(1080,1920),b=out.getContext('2d'),screen=cv.createCanvas(1080,1830),c=screen.getContext('2d');
const E=require('./bloom'),scene=E(c,G,cv.createCanvas,lang.toLowerCase()),{text,rect,gradient,glow,bot,flare,gem}=E(b,G,cv.createCanvas,lang.toLowerCase());
const cyan='#82ffee',milk='#fffae5',gold='#ffdb55',ink='#0a061a';
const clamp=x=>Math.max(0,Math.min(1,x)),sin=Math.sin;
function key(t,keys,smooth=false){
 for(let i=1;i<keys.length;i++){
  const [a,x]=keys[i-1],[d,y]=keys[i];if(t<d){const q=clamp((t-a)/(d-a));return x+(y-x)*(smooth?.5-.5*Math.cos(q*Math.PI):q)}
 }return keys.at(-1)[1]
}
function caption(t,at,a,z,color=gold){
 const h=1+.083*Math.sin(Math.PI*clamp((t-at)/.37));
 b.save();b.translate(360,1024);b.scale(h,h);
 text(a,0,-41,52,milk,626,900,9,true);text(z,0,37,79,color,625,900,10,true);b.restore()
}
const times=[[0,84],[.48,84],[1.58,114],[2.55,136],[3.3,158],[5.36,227],[7.16,227],[8.94,255],[10.45,318],[12.56,390],[14.6,471],[15.94,509],[17.85,584],[22,585]];
const scale=[[0,2.65],[.48,1.16],[1.62,1.96],[2.48,1.28],[3.35,1.43],[4.05,1.77],[5.62,1.9],[8.56,1.88],[9.7,1.24],[11.1,1.6],[12.57,1.33],[14.5,1.37],[15.76,1.61],[16.62,1.02],[17.85,1.06]];
async function main(){
 const poster=await cv.loadImage('../../docs/research/infinite-evolution/first-spark/'+lang+'.webp');
 const cues=[];c.scale(1.5,1.5);let last=84;
 for(let i=0;i<660;i++){
  if(sample&&![0,30,50,84,112,178,246,310,443,489,523,590].includes(i))continue;
  const t=i/30,tick=key(t,times),parent=t>=5.36&&t<7.16;
  const z=key(t,scale,true);
  const x=key(t,[[0,360],[.48,360],[1.59,525],[2.44,467],[3.28,478],[4,497],[5.56,224],[8.7,202],[9.6,337],[11.35,385],[12.8,430],[13.9,389],[15.9,222],[16.66,360]],true);
  const y=key(t,[[0,952],[.48,731],[1.59,689],[2.44,518],[3.49,590],[4.1,612],[5.53,438],[8.7,443],[10.92,452],[12,506],[13.86,625],[15.9,627],[16.6,564]],true);
  for(const e of w.events)if(last<e.at&&e.at<=tick)cues.push([i,e.id<6?'heart':e.birth?'birth':'hit',e.id]);
  last=tick;
  const aim=t<.48?w.flights[1]:parent?l.base:undefined;
  scene.scene(t<.48?start:w,parent?226.99:tick,{now:t,aim,ghost:parent,pointer:t<.65?w.cells[5]:null,idle:t<.48,clean:true,remaining:t<.48?1:0});
  b.save();b.scale(1.5,1.5);b.lineJoin=b.lineCap='round';b.fillStyle=ink;b.fillRect(0,0,720,1280);
  const X=Math.min(0,Math.max(720*(1-z),360-x*z)),Y=Math.max(980-1220*z,532-y*z);
  b.save();b.beginPath();b.rect(0,150,720,906);b.clip();b.drawImage(screen,X,Y,720*z,1220*z);b.restore();
  b.drawImage(screen,0,0,1080,220,0,8,720,146.67);
  b.fillStyle=gradient(0,820,0,1010,'#0a061a00',ink);b.fillRect(0,820,720,460);
  b.fillStyle=gradient(0,148,0,226,'#0d0622','#0d062200');b.fillRect(0,148,720,78);
  if(parent){
   const phase=(t-5.36)/1.8,pt=l.base.path[Math.min(l.base.path.length-1,Math.floor(phase*1.6*l.base.path.length))];
   bot(X+z*pt.x,Y+z*pt.y,37,t,1,-1,-.16)
  }
  if(t<2.4)caption(t,0,T('5 DARK HEARTS.','5 CŒURS ÉTEINTS.'),T('ONE SHOT.','UN SEUL TIR.'));
  else if(t<5.36)caption(t,2.4,T('I LET GO.','JE LÂCHE.'),T('THEY FLY.','ILS VOLENT.'),cyan);
  else if(t<7.16)caption(t,5.36,T('PARENT’S RULE','RÈGLE DU PARENT'),T('1 LIGHT','1 LUMIÈRE'),'#c79eff');
  else if(t<9.42)caption(t,7.16,T('PILOT 5’S CURVE','COURBE DU PILOTE 5'),T('2 LIGHTS','2 LUMIÈRES'),cyan);
  else if(t<12.63)caption(t,9.42,T('EACH PAIR','CHAQUE PAIRE'),T('A NEW PILOT','UN PILOTE'),gold);
  else if(t<15.94){
   const f=w.flights.filter(q=>q.start<=tick).at(-1);caption(t,12.63,T('STILL FLYING','TOUJOURS EN VOL'),T('GENERATION ','GÉNÉRATION ')+f.gen,cyan)
  }else if(t<17.85)caption(t,15.94,T('10 GENERATIONS.','10 GÉNÉRATIONS.'),T('STAR AWAKE.','L’ÉTOILE VIT.'));
  if(t<17.85)text(T('GAME Ω IX   /   THE FIRST SPARK','GAME Ω IX   /   LA PREMIÈRE ÉTINCELLE'),360,1163,23,'#dfcffa',640,800);
  else{
   b.fillStyle=ink;b.fillRect(0,0,720,1280);glow(360,631,652,'#631bc2',.52);
   for(let j=0;j<60;j++)flare(12+(j*193.6)%691,70+(j*103)%1118,4+2*sin(t*4+j),j%2?gold:milk,j*.4);
   text(T('YOUR TURN.','À TON TOUR.'),360,152,72,milk,653,900,8,true);
   const f=1+.021*clamp((t-17.85)/4);b.save();b.translate(360,417);b.scale(f,f);b.drawImage(poster,-350,-197,700,394);b.restore();
   text(T('PLAY THE LAST SHOT','REJOUE LE DERNIER TIR'),360,688,41,gold,638,900,0,true);
   const n=mat.length,side=(n+8)*8,x0=540-side/2,y0=1092;
   b.save();b.resetTransform();b.fillStyle='#fff';b.fillRect(x0,y0,side,side);b.fillStyle='#160826';
   for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(mat[y][x])b.fillRect(x0+(x+4)*8,y0+(y+4)*8,8,8);
   b.restore();
   text(T('SKY 426452  ·  ONE SHOT','CIEL 426452  ·  UN TIR'),360,1080,26,milk,602,800);
   text('α × Ω = ∞',360,1153,38,gold)
  }
  for(const a of [.48,3.3,7.16,15.94,17.85])if(t>=a&&t-a<.27){b.fillStyle='rgba(255,242,193,'+.23*(1-(t-a)/.27)**2+')';b.fillRect(0,0,720,1280)}
  b.restore();
  if(sample)fs.writeFileSync(path.join(dir,lang+i+'.jpg'),out.toBuffer('image/jpeg',92));
  else if(!process.stdout.write(Buffer.from(out.data())))await new Promise(ok=>process.stdout.once('drain',ok))
 }
 if(!sample)fs.writeFileSync(path.join(dir,lang+'.json'),JSON.stringify(cues))
}
main().catch(e=>{console.error(e);process.exitCode=1});
