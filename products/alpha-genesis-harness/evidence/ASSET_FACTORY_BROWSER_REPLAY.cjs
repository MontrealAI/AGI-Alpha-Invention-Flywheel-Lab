/* SPDX-License-Identifier: Apache-2.0 */
// Operate both real local products and their independent exports in Chromium.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.FRONTIER_PLAYWRIGHT_MODULE || 'playwright-core');
const product = path.resolve(__dirname, '..');
const app = path.join(product, 'app');
const output = path.resolve(process.env.HARNESS_SCREENSHOT_DIR || path.join(os.tmpdir(), 'frontier-asset-factory-browser'));
fs.mkdirSync(output, {recursive:true});
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const sources = {};
for (const name of ['asset-factory.html','asset-factory.css','asset-factory.js','asset-factory-core.js','engine.js'])
  sources[name] = digest(fs.readFileSync(path.join(app,name)));
function browserPath() {
  if (process.env.FRONTIER_BROWSER) return process.env.FRONTIER_BROWSER;
  for (const name of ['google-chrome','google-chrome-stable','chromium','chromium-browser'])
    try { return execFileSync('which',[name],{stdio:['ignore','pipe','ignore']}).toString().trim(); } catch {}
  throw new Error('Chrome/Chromium is required for actual browser verification.');
}
const server = http.createServer((req,res) => {
  const name = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const target = path.resolve(app,'.'+(name==='/'?'/asset-factory.html':name));
  if (!target.startsWith(app+path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
    res.writeHead(404);res.end();return;
  }
  const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[path.extname(target)] || 'application/octet-stream';
  res.writeHead(200,{'Content-Type':type});res.end(fs.readFileSync(target));
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const checks=[],errors=[],externalRequests=[],screenshots=[],downloads=[];
  let browser,page,verdict='FAIL',failure=null;
  const saveDownload=async(id,name)=>{
    const waiting=page.waitForEvent('download');await page.locator('#'+id).click();const d=await waiting;
    const target=path.join(output,name);await d.saveAs(target);downloads.push({name,bytes:fs.statSync(target).size,sha256:digest(fs.readFileSync(target))});return target;
  };
  const shot=async(name,locator=null)=>{
    const target=path.join(output,name);if(locator)await page.locator(locator).screenshot({path:target});else await page.screenshot({path:target,fullPage:true});screenshots.push(name);
  };
  try {
    browser=await chromium.launch({executablePath:browserPath(),headless:true,args:process.platform==='linux'?['--no-sandbox']:[]});
    page=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true,reducedMotion:'reduce'});
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>{const u=new URL(request.url());if(['http:','https:'].includes(u.protocol)&&u.origin!==base)externalRequests.push(request.url());});
    await page.goto(base+'/asset-factory.html');await page.locator('#geometry svg').waitFor();
    assert.equal(await page.locator('#quote-total').textContent(),'560.72');
    assert.equal(await page.locator('#on-time').textContent(),'0 / 3');
    assert.equal(await page.locator('#finish-day').textContent(),'5');
    checks.push('initial scenario renders actual geometry, modeled quote and five-day plan');
    await shot('ASSET-FACTORY-desktop-en.png');await shot('ASSET-FACTORY-design-en.png','.design-workspace');
    const firstIdentity=await page.locator('#recipe-identity').textContent();
    await page.locator('#width').evaluate(el=>{el.value='900';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('#quantity').fill('7');
    assert.notEqual(await page.locator('#quote-total').textContent(),'560.72');
    await page.locator('#retain-recipe').click();
    assert.notEqual(await page.locator('#recipe-identity').textContent(),firstIdentity);
    assert.equal(await page.locator('#order-rows tr').first().locator('input').first().inputValue(),'7');
    checks.push('changed design is serialized, reimported and used by successor order');
    await page.locator('#reset-scenario').click();await page.locator('#expand-capacity').click();
    assert.equal(await page.locator('#on-time').textContent(),'3 / 3');
    assert.equal(await page.locator('#finish-day').textContent(),'3');
    checks.push('same recipes/orders with doubled assembly capacity change zero to three on-time orders and five to three completion days');
    await shot('ASSET-FACTORY-expanded-plan.png','.planner-workspace');
    await page.locator('#cut-capacity').evaluate(el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));});
    assert.equal(await page.locator('#finish-day').textContent(),'—');
    assert.equal(await page.locator('#order-rows .blocked').count(),3);
    checks.push('zero cutting capacity cannot produce a completed commitment');
    await page.locator('#reset-scenario').click();
    await page.locator('#thickness').fill('5000');
    assert.equal(await page.locator('#download-obj').isDisabled(),true);
    assert.equal(await page.locator('#geometry svg').count(),0);
    checks.push('invalid geometry clears stale output and disables artifact downloads');
    await page.locator('#reset-scenario').click();
    await page.locator('.scenario-details').evaluate(el=>{el.open=true;});
    await page.locator('#materialPricePerM2').fill('');
    assert.equal(await page.locator('#quote-total').textContent(),'—');
    assert.equal(await page.locator('#download-recipe').isDisabled(),true);
    checks.push('an empty price assumption is invalid rather than silently treated as free material');
    await page.locator('#reset-scenario').click();
    await page.locator('#material-stock').fill('');
    assert.equal(await page.locator('#finish-day').textContent(),'—');
    assert.equal(await page.locator('#order-rows .late').count(),0);
    assert.equal(await page.locator('#download-schedule').isDisabled(),true);
    checks.push('invalid planning inputs clear stale delivery results');
    await page.locator('#reset-scenario').click();
    const recipePath=await saveDownload('download-recipe','ASSET-FACTORY-recipe.json');
    await page.locator('#import-recipe').setInputFiles(recipePath);
    // File.text() completes asynchronously after the file-input event returns.
    // Wait for the imported order before checking the completed interaction.
    await page.locator('#order-rows tr').nth(3).waitFor();
    assert.equal(await page.locator('#order-rows tr').count(),4);
    checks.push('downloaded recipe imports as a real additional work order');
    await page.locator('#reset-scenario').click();
    await page.locator('[data-judgment="pursue"]').click();
    const portfolioPath=await saveDownload('export-showcase','ASSET-FACTORY-portfolio.json');
    const portfolio=JSON.parse(fs.readFileSync(portfolioPath,'utf8'));
    assert.equal(portfolio.schema,'alpha-genesis-project/v1');
    assert.equal(portfolio.runs[0].retainedRecipes.length,3);
    assert.equal(portfolio.runs[0].assets.length,2);
    assert.equal(portfolio.opportunities[0].interestingness.userJudgment.decision,'pursue');
    const E=require(path.join(app,'engine.js'));E.importProject(JSON.stringify(portfolio));
    checks.push('canonical HARNESS portfolio reopens with actual lineage, artifacts and viewer judgment');
    const designPath=await saveDownload('export-design-app','ASSET-FACTORY-Enclosure-Studio.html');
    const plannerPath=await saveDownload('export-planner-app','ASSET-FACTORY-Shop-Planner.html');
    for (const [file,kind] of [[designPath,'enclosure'],[plannerPath,'planner']]) {
      const standalone=await browser.newPage({viewport:{width:1280,height:900}});
      standalone.on('pageerror',e=>errors.push(e.message));
      await standalone.route('http://**/*',route=>route.abort());
      await standalone.route('https://**/*',route=>route.abort());
      await standalone.goto(pathToFileURL(file).href);
      assert.equal(await standalone.locator('#error').textContent(),'');
      let result=JSON.parse(await standalone.locator('#result').textContent());
      if(kind==='enclosure')assert.equal(result.totals.quoteTotal,560.72);else assert.equal(result.summary.makespanDays,5);
      await standalone.locator('#language').selectOption('fr');
      assert.equal(await standalone.locator('html').getAttribute('lang'),'fr');
      assert.equal(await standalone.locator('#error').textContent(),'');
      const name='ASSET-FACTORY-independent-'+kind+'-fr.png';await standalone.screenshot({path:path.join(output,name),fullPage:true});screenshots.push(name);
      await standalone.close();
    }
    checks.push('both independently downloaded products execute from local files with external networking blocked and French enabled');
    const packageDir=path.resolve(process.env.HARNESS_ASSET_FACTORY_PACKAGE_DIR||path.join(output,'ASSET-FACTORY-package'));
    execFileSync(process.execPath,[path.join(product,'scripts','build_asset_factory.cjs'),packageDir],{stdio:'pipe'});
    const portable=await browser.newPage({viewport:{width:1440,height:1000},acceptDownloads:true});
    portable.on('pageerror',e=>errors.push(e.message));
    await portable.route('http://**/*',route=>route.abort());
    await portable.route('https://**/*',route=>route.abort());
    await portable.goto(pathToFileURL(path.join(packageDir,'FRONTIER-OMEGA-OPPORTUNITY.html')).href);
    assert.equal(await portable.locator('#quote-total').textContent(),'560.72');
    assert.equal(await portable.locator('#finish-day').textContent(),'5');
    await portable.locator('#expand-capacity').click();
    assert.equal(await portable.locator('#on-time').textContent(),'3 / 3');
    assert.equal(await portable.locator('#finish-day').textContent(),'3');
    await portable.locator('#language').click();
    assert.equal(await portable.locator('html').getAttribute('lang'),'fr');
    const portableShot='ASSET-FACTORY-portable-fr.png';await portable.screenshot({path:path.join(output,portableShot),fullPage:true});screenshots.push(portableShot);
    await portable.close();
    checks.push('complete self-contained download operates both products and language switch from a local file with networking blocked');
    await page.locator('#language').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'fr');
    assert.match(await page.locator('#create-title').textContent(),/besoin/);
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),true);
    await shot('ASSET-FACTORY-mobile-fr.png');
    checks.push('French mobile interface has no page-level horizontal overflow');
    assert.deepEqual(errors,[]);assert.deepEqual(externalRequests,[]);
    checks.push('no browser execution errors or external network requests in the main demonstration');
    verdict='PASS';
  } catch(e) {failure=e.stack||e.message;if(page)try{await shot('ASSET-FACTORY-failure.png');}catch{}}
  finally {
    if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));
    const result={schema:'frontier/asset-factory-browser/v1',verdict,sourceRevision:process.env.EXPECTED_SOURCE||null,sources,checks,errors,externalRequests,screenshots,downloads,failure,scope:'Actual Chromium interaction with local product code and independent exports. Scenario results and productive reuse; no financial transaction, autonomous open-ended invention or commercial performance claim.'};
    fs.writeFileSync(path.join(output,'ASSET-FACTORY-BROWSER.json'),JSON.stringify(result,null,2)+'\n');
    console.log(JSON.stringify({verdict,checks:checks.length,errors,failure,output},null,2));
    if(verdict!=='PASS')process.exitCode=1;
  }
})();
