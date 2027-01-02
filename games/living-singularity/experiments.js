// Two alternate control laws over the same stars, pickups, clock and colony.
function Studies(G){
 function wind(s,a,b){
  // Return to an earlier point to close a real polygon around a star.
  const p=b.trail;
  if(p.length<9)return false;
  let w=0;
  for(let i=1;i<Math.min(64,p.length);i++){
   w+=G.wrap(G.dir(a,p[i])-G.dir(a,p[i-1]));
   if(i>7&&G.d(p[0],p[i])<36&&Math.abs(w)>5.2)return true
  }
  return false
 }
 function step(s,input){
  if(!s.rule)return G.tick(s,input);
  if(s.done)return;
  if(s.rule===1){
   G.tick(s,input);
   if(s.done)return;
   for(const a of s.stars)if(!a.lit&&wind(s,a,s.pilots[0]))G.light(s,a,[0],'lasso')
  }else{
   // Pin a point, pull the elastic, then fling the head. Reflect off the edge.
   if(input?.[0]===1){
    s.pin??=G.pt(input[1],input[2]);s.pull=G.pt(input[1],input[2])
   }
   if(input?.[0]===2&&s.pin){
    const n=Math.min(G.d(s.pin,s.pull)/6,30),a=G.dir(s.pull,s.pin);
    s.velocity=G.at({x:0,y:0},a,n);s.pin=null;s.pull=null;
    G.release(s,s.pilots[0]);s.hands++
   }
   if(s.velocity){
    const v=s.velocity,b=s.pilots[0];if(b.x+v.x<22||b.x+v.x>698)v.x*=-1;if(b.y+v.y<120||b.y+v.y>976)v.y*=-1;
    G.move(b,G.pt(b.x+v.x,b.y+v.y));v.x*=.955;v.y*=.955;
    if(G.d(v,{x:0,y:0})<.1)s.velocity=null
   }
   G.tick(s,null)
  }
  if(s.wake===6)s.done=true
 }
 return {step,wind}
}
if(typeof module!=='undefined')module.exports=Studies;
