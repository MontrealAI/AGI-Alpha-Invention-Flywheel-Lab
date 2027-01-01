// Off-screen camera over two legal input tapes. The match never reads the camera.
const cv=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path');
const lang=process.argv[2]||'EN',fr=lang==='FR',pick=(a,b)=>fr?b:a;
const work=path.resolve(process.argv[3]||'.');
process.chdir(__dirname);
const G=require('./engine')(),F=require('./tape')(G),film=require('./film.json'),lost=F.unpack(film.lost),won=F.unpack(film.won);
const out=cv.createCanvas(1080,1920),b=out.getContext('2d'),scene=cv.createCanvas(1080,1824),c=scene.getContext('2d');
const clamp=u=>Math.min(1,Math.max(0,u)),ease=u=>(1-Math.cos(Math.PI*clamp(u)))*.5;
const key=(t,p)=>{for(let j=1;j<p.length;j++){let [a,x]=p[j-1],[h,y]=p[j];if(t<h)return x+(y-x)*clamp((t-a)/(h-a))}return p.at(-1)[1]};
const gold='#ffda4b',pink='#ff62b1',milk='#fffde8',cyan='#88fff1',ink='#0b0620';
const title=pick('STAR THIEF','VOLEUR D’ÉTOILES'),timing=[];
async function main(){
 const night=await cv.loadImage('cosmos.webp'),poster=await cv.loadImage('../../docs/research/infinite-evolution/star-thief/'+lang+'.webp');
 c.scale(1.5,1.5);
 const play=require('./paint')(c,G,night,cv.createCanvas,lang.toLowerCase()),fx=require('./paint')(b,G,night,cv.createCanvas,lang.toLowerCase());
 const {text,bot,glow,flare,rect,gradient}=fx;
 let last=-1;
 const hit=(a,n=.27)=>1+.10*Math.sin(Math.PI*clamp((a)/n));
 const badge=(w,t,col,accent)=>{
  b.save();b.translate(360,892);b.scale(hit(t),hit(t));
  rect(-w,-28,2*w,56,24,ink,col,2);
  text(accent,0,0,31,col,2*w-21,800);b.restore()
 };
 const words=(a,k,col,d=0)=>{
  b.save();b.translate(360,991);b.scale(hit(d,.33),hit(d,.33));
  text(a,0,-10,66,milk,637,900,11,true);text(k,0,78,89,col,644,900,12,true);b.restore()
 };
 const score=(a,k,col,t)=>{
  b.save();b.translate(360,1022);b.scale(hit(t),hit(t));
  text(a,0,-50,55,milk,638,900,9,true);text(k,0,53,118,col,630,900,10,true);b.restore()
 };
 for(let i=0;i<540;i++){
  if(process.argv.includes("--sample")&&![0,37,72,99,155,218,255,307,358,399,456].includes(i))continue;
  const t=i/30,reverse=t>=2.8&&t<4.0,second=t>=4.0,q=second?won:lost;
  const tick=Math.round(key(t,[[0,351],[1.1,404],[2.08,447],[2.8,447],[4,303],[4.4,303],[6,388],[7.15,423],[8.2,465],[9.5,541],[10.18,558],[11.5,593],[12.48,623]]));
  const s=F.replay(q,tick),a=s.bots[0],r=s.bots[1];
  if(!reverse&&tick>last)for(const e of s.events)if(e.t>last&&e.t<=tick&&last>=0)timing.push([t,e.kind,e.p,e.count]);
  last=tick;
  play.draw(s,{time:tick/60,extra:s.done?Math.max(0,(t-(second?12.48:2.08))*52):0,aim:s.done?null:F.aim(q.steps[Math.floor(tick/3)])});
  b.save();b.scale(1.5,1.5);b.lineJoin=b.lineCap='round';
  b.fillStyle=ink;b.fillRect(0,0,720,1280);
  const z=key(t,[[0,1.6],[1,1.89],[2.1,1.42],[2.8,1.42],[4,1],[5.5,1.19],[7,1.62],[8.25,1.13],[9.5,1.29],[11.4,1.93],[12.6,1.29],[14,1.21]]);
  const focusX=key(t,[[0,285],[2,340],[4,360],[6,311],[8,360],[9.6,493],[11.4,478],[12.7,366]]);
  const focusY=key(t,[[0,424],[1.6,450],[2.3,508],[4,491],[5,419],[6.5,482],[9,550],[11,562],[13,595]]);
  const x=Math.max(720*(1-z),Math.min(0,360-focusX*z)),y=Math.min(0,515-focusY*z);
  b.save();b.beginPath();b.rect(0,142,720,1064);b.clip();
  b.drawImage(scene,x,Math.max(1100-z*1216,y),720*z,1216*z);
  b.restore();
  b.fillStyle=gradient(0,0,0,238,ink,ink,'#0b062000');b.fillRect(0,0,720,243);
  b.drawImage(scene,0,0,1080,209,0,2,720,139.33);
  b.fillStyle=gradient(0,766,0,1150,'#0b062000','#0b0620b8',ink);b.fillRect(0,766,720,514);
  if(t<2.8){
   if(t<1.85){
    badge(159,t,pink,'NYX');words(pick('SHE STOLE','ELLE A VOLÉ'),pick('ALL THREE.','LES TROIS.'),pink,t)
   }else score(pick('I LOST.','J’AI PERDU.'),'5 – 9',pink,t-1.85)
  }else if(reverse){
   for(let j=0;j<24;j++){
    const x=(1430+j*49-t*(370+j*6))%930;
    b.fillStyle=cyan+'44';b.fillRect(x,187+j*28,70+j*3,2)
   }
   words(pick('WAIT.','ATTENDS.'),pick('REWIND.','ON REMBOBINE.'),cyan,t-2.8);
  }else if(t<6.5){
   badge(176,t-4,cyan,pick('SAME SKY','MÊME CIEL'));
   words(pick('SAME RIVAL.','MÊME RIVALE.'),pick('NEW MOVE.','AUTRE COUP.'),gold,t-4)
  }else if(t<8.2){
   words(pick('CUT THE','COUPE LA'),pick('PINK TAIL.','PISTE ROSE.'),pink,t-6.5)
  }else if(t<10.14){
   score(pick('ONE STAR LEFT.','DERNIÈRE ÉTOILE.'),'7 – 7',gold,t-8.15)
  }else if(t<11.52)words(pick('SHE GOT IT.','ELLE L’A.'),pick('AGAIN.','ENCORE.'),pink,t-10.14);
  else if(t<12.56)words(pick('STOLE IT','JE LA'),pick('BACK.','REPRENDS.'),gold,t-11.52);
  else if(t<14){
   glow(360,690,328,gold,.48);bot(360,702-12*Math.sin(t*6),109*hit(t-12.56),t,false,1,.2,-.15);
   score(pick('I WON.','J’AI GAGNÉ.'),'8 – 7',gold,t-12.56)
  }
  if(t<14)text('GAME Ω  VIII    /    '+title,360,1162,22,'#dec8ff',623,800);
  else{
   b.fillStyle=ink;b.fillRect(0,0,720,1280);
   b.drawImage(night,0,0,720,1280);
   glow(360,504,470,'#691cff',.62);
   for(let j=0;j<52;j++)flare(23+(j*161.47)%684,69+(j*273)%1100,5+3*Math.sin(j+4*t),j%2?milk:gold,j*.4);
   const size=1+.034*ease((t-14)/4);
   text('α × Ω = ∞',360,158,44,gold,620,900);
   text(pick('YOUR TURN.','À TON TOUR.'),360,279,80,milk,665,900,6,true);
   b.save();b.translate(360,562);b.scale(size,size);
   b.drawImage(poster,-350,-197,700,394);b.restore();
   text(pick('Can you win from here?','Peux-tu renverser la partie ?'),360,850,41,milk,640,800);
   rect(80,911,560,92,41,gold);text(pick('PLAY THIS MOMENT','REJOUE CE MOMENT'),360,957,36,ink,514,900,0,true);
   text(pick('GAME Ω ARCADE    /    VIII','ARCADE GAME Ω    /    VIII'),360,1080,27,'#e0caff',600,800)
  }
  for(const a of [1.1,4,7.15,11.5,12.55,14])if(t>=a&&t-a<.2){b.fillStyle='rgba(255,247,217,'+.24*(1-(t-a)/.2)**2+')';b.fillRect(0,0,720,1280)}
  b.restore();
  if(process.argv.includes('--sample')){if([0,37,72,99,155,218,255,307,358,399,456].includes(i))fs.writeFileSync(path.resolve(work,lang+i+'.jpg'),out.toBuffer('image/jpeg',90))}
  else if(!process.stdout.write(Buffer.from(out.data())))await new Promise(done=>process.stdout.once('drain',done))
 }
 fs.writeFileSync(path.join(work,'timing-'+lang+'.json'),JSON.stringify(timing));
}
main().catch(e=>{console.error(e);process.exitCode=1});
