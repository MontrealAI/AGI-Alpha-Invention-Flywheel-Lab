const pw=require('playwright-core'),assert=require('assert');
(async()=>{const browser=await pw.chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--disable-gpu','--disable-dev-shm-usage']});
try{const p=await browser.newPage({viewport:{width:900,height:800}});p.on('pageerror',e=>console.error(e));
await p.goto(require('url').pathToFileURL(__dirname+'/prototypes.html').href);
const box=await p.locator('canvas').boundingBox(),out=[];
for(let i=0;i<3;i++){
 await p.locator('button').nth(i).click();const row=[];
 for(let turn of [1,.91,.5,.1]){
 for(let j=0;j<=36;j++){let a=turn*2*Math.PI*j/36;await p.mouse.move(box.x+box.width*(.5+.3*Math.cos(a)),box.y+box.height*(.5+.3*Math.sin(a)));if(!j)await p.mouse.down()}
 await p.mouse.up();row.push(await p.locator('output').innerText())}
 out.push(row)
}console.log(JSON.stringify([browser.version(),out]));assert.equal(out[2][2],'Shared')
}finally{await browser.close()}})()
