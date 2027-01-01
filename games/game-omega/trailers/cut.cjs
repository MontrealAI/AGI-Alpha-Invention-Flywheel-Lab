'use strict';
const {createCanvas,GlobalFonts,D,S,reel,Illustrator,Atelier,api,setup,sendJPEG}=require('./stage.cjs');
const fs=require('node:fs');
const {spawn}=require('node:child_process');
const {sin,cos,PI,max,min,pow,abs,floor,round}=Math,T=2*PI;
const clamp=x=>min(1,max(0,x)),e=x=>clamp(x)**2*(3-2*clamp(x)),out=x=>1-(1-clamp(x))**4;
const gold='#ffda57',mint='#70fff2',pink='#ff68a6',pearl='#fff8dd',ink='#10051f';
const W=720,H=1280,FPS=30,N=FPS*24;
const rng=D.random(31245),dust=D.list(180,()=>[rng()*T,rng(),rng(),rng()]),particles=D.list(84,()=>[rng()*T,rng(),rng(),rng()]);
const color=(i)=>[gold,pearl,mint,pink][i%4];
function studio(assets,lang,res=1.5){
 const L=(x,y)=>lang==='FR'?y:x;
 const c=createCanvas(W*res,H*res),b=c.getContext('2d');
 const game=Illustrator(b,D,assets.poster,assets.sky,L),A=Atelier(b,api);
 const {line,glow,oval,shape,bot,star,blend,fan,obj}=A;
 const canvas=(fn)=>{b.save();fn();b.restore()};
 const pos=(x,y,a,r)=>({x:x+cos(a)*r,y:y+sin(a)*r});
 const rect=(x,y,w,h,paint)=>{b.fillStyle=paint;b.fillRect(x,y,w,h)};
 const type=(str,x,y,px,w,col=pearl,dx=0,stroke=0,slant=0)=>{
  canvas(()=>{
   b.font='bold '+px+'px "DejaVu Sans"';b.textAlign='center';b.textBaseline='middle';
   const width=b.measureText(str).width,ratio=min(1,w/width);b.translate(x,y+dx);b.transform(ratio,0,-slant,1,0,0);
   if(stroke){b.strokeStyle=ink;b.lineWidth=stroke;b.strokeText(str,0,0)}
   b.fillStyle=col;b.fillText(str,0,0)
  })
 };
 const headline=(str,x,y,px,w,col,ang=-.047)=>canvas(()=>{
   b.translate(x,y);b.rotate(ang);type(str,0,0,px,w,'#31113b',8,14,.10);
   type(str,0,0,px,w,'#cd3564',5,0,.10);type(str,0,0,px,w,col,0,0,.10)
 });
 const tag=(str,y,c=mint)=>{const len=min(582,str.length*14.8+60);
  b.beginPath();b.roundRect(360-len/2,y-21,len,42,21);b.fillStyle=c;b.fill();type(str,360,y+1,23,len-27,ink)};
 function words(t,begin,a,z,clr=gold,y=1016){
  const d=t-begin,dy=39*(1-out(d/.22)),sc=1+.055*sin(clamp(d/.25)*PI);
  canvas(()=>{
   b.translate(360,y+dy);b.scale(sc,sc);
   if(z){headline(a,0,-33,49,613,pearl);headline(z,0,36,84,620,clr)}
   else headline(a,0,0,68,612,clr)
  })
 }
 function backdrop(t,f=0,x=360,y=565){
  rect(0,0,W,H,'#11062a');b.drawImage(assets.sky,-215,0,1150,H);
  rect(0,0,W,H,blend(0,0,0,H,'#0a021ced','#2109387d','#300a5769','#0d0319ee'));
  glow(x,y,610,'#6422b6');
  for(const [a,r,h,l] of dust){
   const u=(r+t*(.041+h*.10))%1,dist=114+u*u*905,p=pos(x,y,a,dist),q=pos(x,y,a,dist+u*(7+f*143)*l);
   if(p.x< -160||p.x>880)continue;
   if(l>.4)line([p,q],h<.5?'#ffda8975':'#e1a7ff66',1+l*2);
   else star(p.x,p.y,1.4+l*7,pearl,a+t*.4)
  }
 }
 function burst(x,y,k,r=1){
  if(k<0||k>1)return;
  canvas(()=>{
   b.globalAlpha=1-e((k-.3)/.7);
   for(let [a,v,u,h] of particles){
    const p=pos(x,y,a,22+r*(94+v*394)*(1-(1-k)**3));
    const col=color(floor(h*4));
    if(v<.4)star(p.x,p.y,(4+u*14)*(1-k),col,a+k*PI);
    else if(u>.82)fan(p.x,p.y,1.13*(1-k),a+5*k,col);
    else line([p,pos(p.x,p.y,a,5+(1-k)*46*h)],col,2+3*v)
   }
   canvas(()=>{b.globalAlpha*=(1-k)*.72;oval(x,y,5+k*r*405,5+k*r*405,null,pearl,5*(1-k))});
   if(k<.36){glow(x,y,r*(420-550*k),'#ffb128');star(x,y,112*(1-k/.36),pearl,k*.6)}
  })
 }
 function trail(p,col,w){
  line(p,col+'18',w*5.5);line(p,col+'54',w*2.5);line(p,col,w);line(p,'#fffbd8',w*.36)
 }
 function hook(t){
  const a=out(t/1.04),bloom=e((t-.7)/.46);
  backdrop(t,1-a*.86);
  const x=360,y=618;
  for(let i=0;i<3;i++){
   const arc=D.list(56,j=>pos(x,y,t*1.2+i*2.094+j*.025,277-28*j/56));
   line(arc,i%2?'#8ffaff62':'#ffcc5480',3);
   const tip=arc.at(-1);star(tip.x,tip.y,14,pearl,t*3)
  }
  glow(x,y,380,'#ff8924');
  let m=2.42+T*(.102+.898*(t<.93?e(.16+t*.90):1));
  for(let i=0;i<3;i++){
   const p=pos(x,y,i*T/3-.69+t*.9,88+9*sin(t*4+i));glow(p.x,p.y,97,'#ffaf26');
   star(p.x,p.y,35+3*sin(t*6+i),gold,.14);star(p.x,p.y,21,pearl,.14)
  }
  star(x,y,44+9*sin(16*t),pearl,.2);
  const r=198+9*sin(T*t);
  const q=D.list(112,i=>pos(x,y,2.42+(m-2.42)*i/111,r+7*sin(i*.23)));
  for(let i=0;i<54;i++){const p=pos(x,y,i*T/54,r);oval(p.x,p.y,3,3,'#ffdc96ab')}
  trail(q,gold,15);
  const h=q.at(-1);
  const size=135-60*out(t/.41);
  bot(h.x,h.y,size,t,false,false,.23*sin(m));
  if(bloom>0){const p=pos(x,y,m+PI,175*bloom);bot(p.x,p.y,116*bloom,t,true,false,-.25);burst(x,y,(t-.82)/.5,.81)}
  headline(L('I DREW','J’AI TRACÉ'),360,142,71,578,pearl);
  headline(L('A LOOP.','UNE BOUCLE.'),360,224,96,616,gold);
  const k=e((t-.62)/.20);
  if(k>.01)canvas(()=>{b.globalAlpha=k;words(t,.62,L('IT FOUGHT','ELLE M’A'),L('BACK.','DÉFIÉ.'),pink,1000)});
  for(let i=0;i<7;i++){const v=pos(x,y,t*.24+i*2.41,353+i*13);if(v.y>289&&v.y<890)fan(v.x,v.y,1.1+i*.08,t*1.3+i*2.8)}
 }
 function matte(){
  rect(0,849,720,431,blend(0,849,0,1150,'#12062700','#10051ad9','#10041bf8'));
  rect(0,1150,720,130,'#10041b')
 }
 function match(sec,t,zoom=1,cx=360,cy=559){
  const frame=reel.frames[min(720,round(sec*30))];
  canvas(()=>{b.translate(360,553);b.scale(zoom,zoom);b.translate(-cx,-cy);game.paint({...frame,t})})
 }
 function inside(v,t,scale=1,cy=560){
  canvas(()=>{b.translate(360,560);b.scale(scale,scale);b.translate(-360,-cy);game.paint({...v,t})})
 }
 function fire(t,start,x,y,sz=1){burst(x,y,(t-start)/.67,sz)}
 function score(t){
  backdrop(t,.86);glow(360,519,460,'#9c41c5');
  const u=e((t-9.65)/.93),j=t-9.4;
  const pl=165+u*80,pr=720-pl,py=513+14*sin(6*t);
  const left=D.list(55,i=>({x:pl-510+i*510/54,y:py+sin(i*.11+j)*27})),right=left.map(p=>({x:720-p.x,y:2*py-p.y}));
  trail(left,gold,19);trail(right,pink,19);
  bot(pl,py,112,j,false,true,.18);bot(pr,py,112,j,true,u>.5,-.14);
  const z=reel.summary;
  headline(String(z.score),180,755,107,243,gold);headline(String(z.echo),540,755,107,243,pink);
  type('VS',360,755,35,67,pearl,0,6);
  tag(L('FINAL SCORE','SCORE FINAL'),224,gold);
  words(t,9.4,L('THEN I NEEDED','PUIS J’AI EU BESOIN'),L('ITS HELP.','DE SON AIDE.'),mint);
  fire(t,10.50,360,535,.9)
 }
 function endplate(t){
  backdrop(t,.08);const p=assets.city;
  b.drawImage(p,0,65,720,900);
  rect(0,841,720,126,blend(0,841,0,958,'#15052a00','#160926','#10051e'));
  rect(0,962,720,318,blend(0,962,0,1280,'#10051e','#210b39'));
  for(let j=0;j<18;j++){const a=T*j/18+t*.12,p=pos(360,430,a,204+10*sin(j+2*t));star(p.x,p.y,2.5+sin(t*5+j)*2,pearl,a)}
  const dt=t-21.3;
  // Two comet trails converge on the same spark. The final gold orbit carries into frame one.
  for(const dir of [-1,1]){
   const p=D.list(67,i=>{
    const a=dir*(dt*2.7+1.45+(i-66)*.022);
    const r=146+15*sin(dt*4)+44*cos(a*2.0);
    return {x:360+sin(a)*r,y:420-cos(a)*r*.85}
   });
   const col=dir>0?mint:gold;
   canvas(()=>{b.globalAlpha=.72;trail(p,col,5)});
   const h=p.at(-1);glow(h.x,h.y,42,col);star(h.x,h.y,14,pearl,t*4)
  }
  for(let i=0;i<17;i++){
   const a=dt*1.31+i*3.75,py=1172-((dt*213+i*535)%960);
   const px=(i%2?675:47)+36*cos(a)+20*sin(py*.04);
   fan(px,py,.64+(i%4)*.22,a+i*1.25,i%5?gold:mint)
  }
  const tail=e((dt-2.19)/.55);
  if(tail>0){
   canvas(()=>{b.globalAlpha=tail;hook(0)})
  }
  fire(t,21.28,360,736,.64);
  canvas(()=>{b.globalAlpha=1-tail;words(t,21.26,L('CAN YOU BEAT','PEUX-TU BATTRE'),L('MY ECHO?','MON ÉCHO?'),gold,948);
  tag(L('24 SECONDS  •  PLAY FREE','24 SECONDES  •  JEU GRATUIT'),1094) });
 }
 function render(t){
  b.setTransform(res,0,0,res,0,0);b.lineJoin='round';b.lineCap='round';b.globalAlpha=1;
  rect(0,0,720,1280,ink);
  if(t<1.30)hook(t);
  else if(t<3.4){
   const v=e((t-1.35)/.65),z=1.65+.45*v-.23*e((t-2.10)/.68);
   match(4.925+(t-1.3)*.957,t,z,356,565);
   matte();tag(L('24 SECOND DUEL','DUEL DE 24 SECONDES'),153);
   words(t,1.3,L('IT FOUGHT','ELLE M’A'),L('BACK.','DÉFIÉ.'),pink);
   fire(t,2.15,351,575,1.05)
  }else if(t<6.5){
   const close=1-e((t-3.82)/.88);match(9.9+(t-3.4)*1.064,t,1+.56*close,360-136*close,468+287*close);
   matte();words(t,3.4,L('IT COPIED','ELLE A COPIÉ'),L('MY MOVE.','MON GESTE.'),mint);
   fire(t,4.14,205,697,.54);
  }else if(t<9.4){
   match(20.25+(t-6.5)*1.22,t,1,360,468);
   matte();words(t,6.50,L('I STOLE','J’AI VOLÉ'),L('ITS STARS.','SES ÉTOILES.'),gold);
   fire(t,6.99,362,654,.64);fire(t,8.43,136,378,.48)
  }else if(t<11.1)score(t);
  else if(t<14.1){
   const p=(t-11.1)/3;
   inside(reel.solar(0,p,t),t,1.032-.032*e(p),482);matte();
   words(t,11.1,L('I STARTED','J’AI TRACÉ'),L('AN ORBIT.','UN ARC.'),gold);
   fire(t,13.75,360,578,.54)
  }else if(t<16.6){
   const p=(t-14.1)/2.50;
   inside(reel.solar(reel.summary.feature,p,t),t,1.023,482);matte();
   words(t,14.1,L('ECHO CLOSED','ÉCHO A FERMÉ'),L('THE LOOP.','LA BOUCLE.'),mint);
   fire(t,16.34,360,580,.65)
  }else if(t<19.9){
   const speed=(t-16.6)/3.3*10,idx=min(13,4+floor(speed));
   inside(reel.solar(idx,speed%1,t),t,1,474);matte();
   words(t,16.60,L('WE BUILT','ENSEMBLE, ON A BÂTI'),L('A CITY.','UNE CITÉ.'),gold);
   type(L('TIME LAPSE','ACCÉLÉRÉ'),360,1145,20,388,mint)
  }else if(t<21.30){
   inside(reel.scene(28.6+t-19.9),t,1,474);
   matte();words(t,19.9,L('POWERED BY','ALIMENTÉE PAR'),L('A STAR.','UNE ÉTOILE.'),gold);fire(t,19.90,360,637,1.26)
  }else endplate(t);
  return c
 }
 return render
}
async function run(){
 const assets=await setup();
 if(process.argv[2]==='proof'){
  const l=[0,.16,.28,.42,.54,.70,.86,1.02,1.22,1.55,2.05,2.24,3.96,5.67,7.45,10.3,11.69,13.26,15.25,16.8,18.68,20.57,21.65,23.33];
  for(const lang of ['EN','FR']){
   const frame=studio(assets,lang,.75),w=207,h=368;
   for(let j=0;j<2;j++){
    const sheet=createCanvas(w*6,h*2),z=sheet.getContext('2d');
    l.slice(j*12,(j+1)*12).forEach((t,i)=>z.drawImage(frame(t),i%6*w,floor(i/6)*h,w,h));
    sendJPEG(sheet,lang+j)
   }
  }
  return
 }
 const lang=process.argv[2];assertName(lang);
 const frame=studio(assets,lang),video=spawn('ffmpeg',['-hide_banner','-loglevel','warning','-y','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','30','-i','pipe:0','-i','mix.wav','-map','0:v:0','-map','1:a:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setsar=1','-c:v','libx264','-profile:v','high','-level:v','4.1','-preset','fast','-threads','4','-crf','16','-maxrate','7800k','-bufsize','10000k','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','60','-bf','2','-c:a','aac','-profile:a','aac_low','-ar','48000','-ac','2','-b:a','192k','-metadata','title=GAME Ω v8.8.8 ∞ — '+(lang==='EN'?'Beat My Echo':'Défie mon Écho'),'-metadata:s:a:0','language='+({EN:'eng',FR:'fra'})[lang],'-movflags','+faststart','GAME-OMEGA-X-'+lang+'.mp4'],{stdio:['pipe','inherit','inherit']});
 const done=new Promise((yes,no)=>video.on('close',code=>code?no(Error('FFmpeg '+code)):yes()));
 for(let i=0;i<N;i++){
   const pix=frame(i/FPS).data();
   if(!video.stdin.write(Buffer.from(pix)))await require('node:events').once(video.stdin,'drain');
   if(i%120===0)console.log('Frame',lang,i)
 }
 video.stdin.end();await done
}
function assertName(n){if(!['EN','FR'].includes(n))throw Error('language')}
run().catch(e=>{console.error(e);process.exitCode=1});
