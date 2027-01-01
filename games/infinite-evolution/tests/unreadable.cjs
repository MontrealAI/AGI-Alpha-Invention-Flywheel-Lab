// Fixtures exercise local browser storage only. No gameplay state is injected.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert/strict'),path=require('path');
const file=path.resolve(process.argv[2]),url=require('url').pathToFileURL(file).href;
const report={sha256:require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),errors:[],cases:[]};
const key='infinite-evolution-living';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,headless:true,args:['--disable-webgl','--disable-gpu']});
 try{
  for(const flavor of ['truncated','priorBackup','quota']){
   const ctx=await b.newContext({offline:true,reducedMotion:'reduce'});
   const broken='{"oldGame":';
   await ctx.addInitScript(({key,flavor,broken})=>{
    if(localStorage.getItem(key)===null)localStorage.setItem(key,broken);
    if(flavor==='priorBackup')localStorage.setItem(key+'-unreadable','older');
    if(flavor==='quota'){
     const set=Storage.prototype.setItem;
     Storage.prototype.setItem=function(k,v){
      if(k===key+'-unreadable')throw new DOMException('quota','QuotaExceededError');
      return set.call(this,k,v)
     }
    }
   },{key,flavor,broken});
   const p=await ctx.newPage();
   p.on('pageerror',e=>report.errors.push(e.message));
   await p.goto(url+'?lang='+(flavor==='quota'?'fr':'en'));
   for(let i=0;i<2;i++){
    await p.locator('#flight[data-renderer]').waitFor({timeout:9000});
    await p.locator('#flight').focus();await p.keyboard.press('Enter');
    await p.waitForFunction(()=>flightTime>.15,null,{timeout:9000});
    const row=await p.evaluate(k=>[localStorage.getItem(k),localStorage.getItem(k+'-unreadable'),storageOK],key);
    if(flavor==='truncated'){
     assert(row[2]);assert(JSON.parse(row[0]).e);assert.equal(row[1],broken)
    }else{
     assert(!row[2]);assert.equal(row[0],broken);assert.equal(row[1],flavor==='quota'?null:'older')
    }
    if(!i)await p.reload()
   }
   report.cases.push({flavor,originalRetained:true,canFlyAfterReload:true});
   await ctx.close()
  }
  assert.deepEqual(report.errors,[]);report.pass=true
 }finally{await b.close()}
})().catch(e=>{report.error=e.stack;process.exitCode=1}).finally(()=>console.log(JSON.stringify(report,null,2)));
