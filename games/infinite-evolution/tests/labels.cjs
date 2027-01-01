'use strict';
// Render the real notification functions in a browser canvas.
// Exercise plain points (no site colour) as well as explicit seed colours.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const file=path.resolve(process.argv[2]||'index.html'),report={sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),profiles:[]};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-webgl','--disable-gpu']});
 try{
  for(const fr of [false,true]){
   const context=await browser.newContext({offline:true,viewport:fr?{width:390,height:844}:{width:1366,height:768},locale:fr?'fr-CA':'en-CA'});
   const p=await context.newPage();
   await p.goto(pathToFileURL(file).href);
   await p.locator('html.arcade #flight[data-renderer]').waitFor();
   await p.evaluate(()=>document.fonts.ready);
   const rows=await p.evaluate(fr=>{
    const words=fr?['Boucle  +5 ★','Écho','Couronne brisée !','Choc !','Redémarrage !']:['Loop  +5 ★','Echo','Crown broken!','Hit!','Reboot!'];
    const pt={x:w*.5,y:h*.55},list=[];
    const draw=ctx.fillText;
    ctx.fillText=function(word,...args){
      const colour=ctx.fillStyle;
      draw.call(ctx,word,...args);
      const [x,y]=args;
      const box=ctx.getImageData(Math.round((x-25)*ratio),Math.round((y-5)*ratio),Math.round(50*ratio),Math.round(10*ratio)).data;
      let pixels=0;
      for(let i=0;i<box.length;i+=4)if(box[i]+box[i+1]+box[i+2]>470)pixels++;
      list.push({word,colour,pixels});
    };
    for(const word of words){float(pt,word);const b=texts.pop();tag(b.x,b.y,b.str,b.c,true,17)}
    ctx.fillText=draw;return list
   },fr);
   report.profiles.push(rows);
   assert.equal(rows.length,5);
   for(const r of rows){assert.match(r.colour,/^#(fff39b|8ffbff|ffb4c8)$/i);assert(r.pixels>5)}
   await context.close()
  }
  report.pass=true;
 }finally{await browser.close();console.log(JSON.stringify(report,null,2))}
})().catch(e=>{console.error(e);process.exitCode=1});
