// Trace the bright half-circle without shortcut input or setting game state.
const {chromium}=require('playwright'),{pathToFileURL}=require('url'),fs=require('fs'),assert=require('assert');
const sha256=require('crypto').createHash('sha256').update(fs.readFileSync(process.argv[2])).digest('hex');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-gpu','--disable-webgl']});
 const report={sha256};
 try{
 const p=await b.newPage({viewport:{width:1280,height:760}});
 await p.goto(pathToFileURL(process.argv[2]).href+'?lang=en');
 await p.waitForSelector('html.arcade #flight[data-renderer]');
 await p.locator('#sites [data-id^=idea].target').first().click();
 await p.waitForFunction(()=>Takeoff.orbit(),null,{timeout:4000});
 await p.waitForTimeout(450);
 const z=await p.evaluate(()=>({a:foePixel({x:.5,y:.5}),r:Math.min(.152*unit,.278*arcBounds.w,.32*arcBounds.h),px,py}));
 const a=Math.atan2(z.py-z.a.y,z.px-z.a.x);
 const move=i=>p.mouse.move(z.a.x+z.r*Math.cos(a+Math.PI*i/18),z.a.y+z.r*Math.sin(a+Math.PI*i/18));
 await move(0);await p.mouse.down();
 for(let i=1;i<=18;i++){await move(i);await p.waitForTimeout(24)}
 await p.mouse.up();await p.waitForTimeout(830);
 report.goal=await p.locator('#goal').innerText();
 assert(/Close the loop/.test(report.goal));
 for(let i=19;i<=37;i++){
   if(i===19)await p.mouse.down();
   await move(i);await p.waitForTimeout(24)
 }
 await p.mouse.up();await p.waitForTimeout(800);
 report.result=await p.evaluate(()=>({loops:run.loops,pupils:run.life.blooms,goal:$('goal').textContent}));
 assert(report.result.loops&&report.result.pupils);report.pass=true;
 }catch(x){report.error=String(x);process.exitCode=1}
 finally{console.log(JSON.stringify(report,null,2));await b.close()}
})()
