'use strict';
// Use the game's original 32s track in a 24s edit, with its catch glissandi and flight foley.
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const rate=48000,total=rate*24,buffer=new Float32Array(total*2);
const song=execFileSync('ffmpeg',['-v','error','-i','../../first-star/assets/leaf.mp3','-ac','2','-ar','48000','-f','f32le','-'],{maxBuffer:32e6});
const {sin,cos,exp,pow,sqrt,max,min,PI}=Math,T=2*PI,clamp=x=>min(1,max(0,x));
const rng=require('../duel')().random(888);
function audio(start,len,fn){
 const index=Math.round(start*rate),n=Math.round(len*rate);
 for(let i=0;i<n&&index+i<total;i++){
  const f=i/n,t=i/rate,k=(index+i)*2;
  const [v,p=0]=fn(t,f);
  buffer[k]+=v*sqrt(.5-.5*p);buffer[k+1]+=v*sqrt(.5+.5*p)
 }
}
function ping(start,from,to,len,amount,p=0){
 let a=0;
 audio(start,len,(t,x)=>{
  a+=T*from/rate*pow(to/from,1-(1-x)**2);
  return [amount*sin(a)*min(1,t*350)*exp(-3.4*x)*(1-x*x),p]
 })
}
function breeze(start,len,strength,pan=0,back=false){
 let slow=0,mid=0;
 audio(start,len,(t,x)=>{
  const y=back?1-x:x,f=rng()*2-1;
  mid+=(f-mid)*(.05+.42*y*y);slow+=(mid-slow)*(.014+.07*y);
  return [strength*(mid-slow)*sin(x*PI)**2,pan*cos(x*PI)]
 })
}
function thump(start,gain){
 let a=0;
 audio(start,.49,(t,x)=>{
  a+=T*(50+181*exp(-t*45))/rate;
  return [gain*(sin(a)+.33*sin(2*a))*min(t*320,1)*exp(-6*x)*(1-x)]
 });
 breeze(start,.135,gain*.76,.1,true)
}
function spark(t,gain){
 for(let j=0;j<14;j++){
  const r=1100+2000*rng();
  ping(t+.04+rng()*.31,r,r*1.41,.09+.12*rng(),gain*.077,(rng()*2-1)*.8)
 }
}
for(let i=0;i<total;i++){
 const t=i/rate;
 // Small dip under the moment the two rivals meet.
 const music=.80*clamp(t/.015)*clamp((24-t)/.48)*(1-.55*clamp((t-9.1)/.48)*clamp((11.35-t)/.74));
 const a=(i+rate*8)*8;
 if(a+8<=song.length){buffer[i*2]=music*song.readFloatLE(a);buffer[i*2+1]=music*song.readFloatLE(a+4)}
}
thump(0,.40);ping(.015,330,1180,.25,.19,-.5);breeze(0,.89,.35,-.86);
ping(.24,541,1511,.35,.093,-.24);ping(.52,1140,286,.29,.115,.61);
thump(.83,.42);spark(.83,.62);ping(.84,340,1250,.42,.18,.14);
breeze(1.02,.49,.38,.5);ping(1.26,393,190,.22,.20,.7);
breeze(1.61,.62,.34,-.7);
for(const [t,p] of [[2.15,0],[4.13,-.55],[6.97,.25],[8.44,-.6]]){
 thump(t,.31);ping(t,620,1710,.29,.18,p);spark(t,.67);
}
for(const t of [3.4,4.49,6.46,9.40,10.53,13.73,16.34,19.9,21.3]){thump(t,.31);breeze(t-.28,.38,.32,.71)}
ping(4.47,417,880,.32,.18,-.51);ping(4.56,875,324,.24,.18,.54);
ping(7.34,395,192,.18,.15,.6);ping(9.4,400,1300,.37,.16,-.3);
ping(10.52,350,930,.17,.2,.2);spark(10.52,.7);
for(const time of [11.11,14.10]){breeze(time,.98,.28,-.7);ping(time+.83,429,840,.31,.137,-.52);breeze(time+.78,1.37,.26,.8,true)}
for(const time of [13.74,16.34,19.9]){ping(time,280,930,.35,.175,.15);spark(time,.85)}
for(let j=0;j<10;j++)ping(16.88+.33*j,280,930,.15,.101,j%2?.43:-.43);
breeze(18.76,1.47,.42,.37);thump(19.93,.4);breeze(20.96,.55,.37,.2);
ping(21.31,280,1610,.76,.19,.1);spark(21.35,.86);spark(21.88,.51);
for(let i=0;i<buffer.length;i++)buffer[i]=.89*Math.tanh(1.30*buffer[i]);
fs.writeFileSync('mixed.f32',Buffer.from(buffer.buffer));
