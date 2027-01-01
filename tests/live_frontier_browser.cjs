'use strict';

/* Run against the public Pages URLs. Wallet permissions are never requested
   from a real wallet. The provider fixture is isolated to its own browser page. */
const assert = require('node:assert/strict');
const {execFile} = require('node:child_process');
const {createHash} = require('node:crypto');
const {mkdir, mkdtemp, readFile, rm} = require('node:fs/promises');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {promisify} = require('node:util');
const { chromium } = require('playwright-core');
const executeFile = promisify(execFile);

const base = process.env.FRONTIER_BROWSER_URL ??
  'https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/frontier-omega-alpha/';
const checks = [];
const screenshots = process.env.FRONTIER_SCREENSHOTS;
const dimensions = width => ({width, height:width === 390 ? 844 : 900});
const experienceAssets = [
  'frontier-observatory-1672.webp', 'frontier-observatory-960.webp',
  'possibility-atlas.webp', 'productive-workshop.webp', 'double-flywheel-city.webp', 'SOURCE.json'
].map(name => `experience-visuals/${name}`);

async function capture(page, language, width, subject) {
  if (!screenshots) return;
  await mkdir(screenshots, {recursive:true});
  await page.screenshot({path:join(screenshots, `${subject}-${language}-${width}.png`), animations:'disabled'});
}

async function experienceArtwork(page, width) {
  const release = await (await page.request.get(base + 'atlas-release.json')).json();
  assert.deepEqual(Object.keys(release.experience_visuals_sha256 ?? {}).sort(), [...experienceAssets].sort());
  for (const name of experienceAssets) {
    const response = await page.request.get(base + name);
    assert.equal(response.status(), 200, `Published artwork must exist: ${name}`);
    const raw = await response.body();
    assert.equal(createHash('sha256').update(raw).digest('hex'), release.experience_visuals_sha256[name], name);
    if (name.endsWith('.webp')) {
      assert.equal(raw.subarray(0, 4).toString('ascii'), 'RIFF', name);
      assert.equal(raw.subarray(8, 12).toString('ascii'), 'WEBP', name);
    } else {
      assert.equal(typeof JSON.parse(raw.toString('utf8')), 'object');
    }
  }
  const images = page.locator('img[src^="experience-visuals/"]:visible');
  assert.ok(await images.count() >= 4, 'The public experience must show its observatory and three journey illustrations');
  const decoded = [];
  for (const img of await images.all()) {
    await img.scrollIntoViewIfNeeded();
    const details = await img.evaluate(async node => {
      await node.decode();
      const box = node.getBoundingClientRect();
      return {file:new URL(node.currentSrc).pathname.split('/').pop(),
        naturalWidth:node.naturalWidth, naturalHeight:node.naturalHeight,
        width:Number(node.getAttribute('width')), height:Number(node.getAttribute('height')),
        renderedWidth:box.width, renderedHeight:box.height, complete:node.complete};
    });
    assert.ok(details.complete && details.naturalWidth > 0 && details.naturalHeight > 0, JSON.stringify(details));
    assert.ok(details.width > 0 && details.height > 0, 'Artwork must reserve its dimensions before decoding');
    assert.ok(details.renderedWidth > 0 && details.renderedHeight > 0, JSON.stringify(details));
    assert.ok(experienceAssets.includes('experience-visuals/' + details.file));
    decoded.push(details);
  }
  const hero = decoded.find(image => image.file.startsWith('frontier-observatory-'));
  assert.equal(hero?.file, `frontier-observatory-${width <= 680 ? 960 : 1672}.webp`);
  assert.equal(hero.naturalWidth, width <= 680 ? 960 : 1672);
  assert.deepEqual(new Set(decoded.filter(image => !image.file.startsWith('frontier-observatory-')).map(image => image.file)),
    new Set(['possibility-atlas.webp', 'productive-workshop.webp', 'double-flywheel-city.webp']));
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
  return decoded.map(({file,naturalWidth,naturalHeight}) => ({file,naturalWidth,naturalHeight}));
}

async function publicAtlas(browser, language, width) {
  const path = language === 'fr' ? 'fr.html' : '';
  const page = await browser.newPage({ viewport:dimensions(width), reducedMotion:'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const response = await page.goto(base + path, { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('html').getAttribute('lang'), language);
    const inventory = page.locator('#possibility-shifts [data-atlas-record]');
    const count = await inventory.count();
    assert.ok(count >= 8);
    assert.equal(await page.locator('#member').isVisible(), false);
    assert.equal(await page.locator('#frontier-terminal').isVisible(), false);
    assert.equal(await page.locator('#my-frontier').isVisible(), false);
    if(await page.locator('#economic-discovery-lab').count()) assert.equal(await page.locator('#economic-discovery-lab').isVisible(), false);
    assert.equal(await page.locator('#double-flywheel').isVisible(), false);
    assert.equal(await page.locator('#mf-edition').isVisible(), false);
    assert.equal(await page.locator('#foundry-cascade-results').isVisible(), false);
    assert.equal(await page.locator('#possibility-shifts #foundry-cascade-results').count(), 0);
    assert.equal(await page.locator('#foundry-factory-results').isVisible(), false);
    assert.equal(await page.locator('#possibility-shifts #foundry-factory-results').count(), 0);
    assert.equal(await page.locator('#opportunity-capture').isVisible(), false);
    assert.equal(await page.locator('#possibility-shifts #opportunity-capture').count(), 0);
    assert.equal(await page.locator('#opportunity-portfolio').isVisible(), false);
    assert.equal(await page.locator('#possibility-shifts #opportunity-portfolio').count(), 0);
    assert.equal(await page.locator('#club-form').isVisible(), false);
    assert.match(await page.locator('h1').innerText(), /FRONTIER\s*Ω/i);
    assert.equal(await page.locator('.entry-pillars li').count(), 4);
    const vision = page.locator('#productive-intelligence');
    assert.equal(await vision.locator('.omega-cycle').count(), 2);
    assert.equal(await vision.locator('.omega-cycle-steps li').count(), 12);
    const journeys = page.locator('#start-here .omega-journey-link');
    assert.deepEqual(await journeys.evaluateAll(nodes => nodes.map(n => [n.getAttribute('href'), n.getAttribute('data-member-intent')])),
      [['#possibility-shifts', null], ['#access', 'my-frontier'], ['#access', 'economic-workspace']]);
    assert.equal(await page.locator('#discovery-lab-link').getAttribute('href'), '#access');
    assert.equal(await page.locator('#discovery-lab-link').getAttribute('data-member-intent'), 'economic-discovery-lab');
    assert.equal(await vision.locator('.omega-evidence a').getAttribute('href'), '#research');
    assert.equal(await page.locator('picture.entry-art img').getAttribute('alt'), '');
    assert.equal(await page.locator('picture.entry-art img').getAttribute('fetchpriority'), 'high');
    const viewport = await page.evaluate(() => {
      const entrance = document.getElementById('access');
      const atlas = document.getElementById('possibility-shifts');
      const actions = [...entrance.querySelectorAll('.entry-portal button')].map(button => {
        const {top,bottom,height,width} = button.getBoundingClientRect();
        return {top:Math.round(top), bottom:Math.round(bottom), height:Math.round(height), width:Math.round(width),
          disabled:button.disabled, background:getComputedStyle(button).backgroundImage};
      });
      return {width:document.documentElement.clientWidth, height:innerHeight,
        scroll:document.documentElement.scrollWidth, hasWallet:Boolean(window.ethereum),
        gateBeforeAtlas:Boolean(entrance.compareDocumentPosition(atlas) & Node.DOCUMENT_POSITION_FOLLOWING),
        actions, atlasTop:Math.round(atlas.getBoundingClientRect().top),
        anchorIDs:[...atlas.querySelectorAll('[data-atlas-record]')].map(card => card.id)};
    });
    assert.ok(viewport.scroll <= viewport.width);
    assert.equal(viewport.hasWallet, false);
    assert.equal(viewport.gateBeforeAtlas, true);
    assert.equal(viewport.actions.length, 2);
    assert.ok(viewport.actions.every(action => !action.disabled && action.top >= 0 && action.bottom < viewport.height && action.height >= 44));
    assert.equal(viewport.actions[0].top, viewport.actions[1].top);
    assert.equal(viewport.actions[0].width, viewport.actions[1].width);
    assert.equal(viewport.actions[0].background, viewport.actions[1].background);
    assert.ok(viewport.atlasTop >= viewport.height);
    assert.equal(new Set(viewport.anchorIDs).size, count);
    const memberData = await (await page.request.get(base + 'member-value.json')).json();
    const preview = page.locator('#member-preview .preview-grid');
    assert.equal(await preview.getAttribute('data-preview-count'), String(count));
    assert.equal(await preview.getAttribute('data-preview-version'), memberData.member_first.edition.source_version);
    assert.match(await page.locator('#preview-capabilities').innerText(), /Endpoint Evidence Screen[\s\S]*NOAA Archive Point/);
    assert.equal(await page.locator('#preview-outcomes li').count(), 4);
    await capture(page, language, width, 'home');

    await page.keyboard.press('Tab');
    assert.match(await page.locator(':focus').getAttribute('href'), /#main$/);
    await page.keyboard.press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'main');

    const clubPortal = page.locator('#enter-club');
    await clubPortal.click();
    assert.equal(await page.locator('#entry-help').evaluate(el => el.open), true);
    assert.match(await page.locator('#status').innerText(), /MetaMask Mobile/);
    assert.equal(await page.locator('#wallet-guidance a').getAttribute('href'), 'https://metamask.io/download');
    assert.equal(await page.locator('#club-form').isVisible(), false);
    assert.equal(await page.locator('#member').isVisible(), false);
    await page.locator('[data-connect="token"]').click();
    assert.match(await page.locator('#status').innerText(), /MetaMask Mobile/);
    await page.locator('a[href="#token-requirements"]').click();
    assert.equal(await page.locator('#token-requirements').isVisible(), true);
    await page.locator('.nav-atlas').click();
    await page.waitForURL(/#possibility-shifts$/);
    assert.equal(await page.locator('#atlas-query').isVisible(), true);
    await page.locator('#atlas-query').fill('SQLite');
    assert.equal(await page.locator('#shift-autonomous-endpoint').isVisible(), true);
    assert.equal(await page.locator('#shift-archive-point').isVisible(), false);
    await page.locator('#atlas-state').selectOption('abstain');
    assert.equal(await page.locator('[data-atlas-record]:visible').count(), 1);
    await page.locator('#atlas-query').fill('quiet-no-match-324');
    assert.equal(await page.locator('[data-atlas-record]:visible').count(), 0);
    await page.locator('#atlas-query').fill('');
    await page.locator('#atlas-state').selectOption('');
    assert.equal(await page.locator('[data-atlas-record]:visible').count(), count);
    assert.equal(await page.locator('#monitoring a[href*="2611.23751"]').count(), 0);
    const source = page.locator('#shift-archive-point a').first();
    assert.match(await source.getAttribute('href'), /6a635b77012fb45b4d96c404a33fa04327c19674/);
    const files = ['atlas-ledger.json', 'atlas-release.json', 'member-brief-001.js', 'member-value.json'];
    for (const file of files) assert.equal((await page.request.get(base + file)).status(), 200);
    const flywheelDetails = page.locator('#flywheel-details');
    assert.equal(await flywheelDetails.evaluate(node => node.open), false);
    await flywheelDetails.locator('summary').click();
    assert.equal(await vision.locator('.omega-cycle-steps li:visible').count(), 12);
    const artwork = await experienceArtwork(page, width);
    await page.locator('#start-here').scrollIntoViewIfNeeded();
    await capture(page, language, width, 'public-journeys');
    assert.deepEqual(errors, []);
    checks.push({ kind: 'public', language, viewport: width, redirect: response.url(), records: count,
      actionsAboveFold:viewport.actions.map(({top,bottom,height})=>({top,bottom,height})), atlasTop:viewport.atlasTop,
      keyboard:true, filters:true, evidenceLinks:true, noWalletHelp:true, previewSourceBound:true,
      artwork, artworkSourceBound:true, flywheelDisclosure:true });
  } finally {
    await page.close();
  }
}

async function compactPublicEntrance(browser, language) {
  const width = 320;
  const page = await browser.newPage({viewport:{width,height:740},reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    const response = await page.goto(base + (language === 'fr' ? 'fr.html' : ''), {waitUntil:'networkidle'});
    assert.equal(response.status(), 200);
    assert.match(await page.locator('h1').innerText(), /FRONTIER\s*Ω/i);
    assert.equal(await page.locator('#member').isVisible(), false);
    const viewport = await page.evaluate(() => ({
      width:document.documentElement.clientWidth, height:innerHeight, scroll:document.documentElement.scrollWidth,
      wallet:Boolean(window.ethereum),
      actions:[...document.querySelectorAll('#access .entry-portal button')].map(button => {
        const {top,bottom,height,width} = button.getBoundingClientRect();
        return {top,bottom,height,width,disabled:button.disabled};
      })
    }));
    assert.equal(viewport.wallet, false);
    assert.ok(viewport.scroll <= viewport.width, JSON.stringify(viewport));
    assert.equal(viewport.actions.length, 2);
    assert.ok(viewport.actions.every(action => !action.disabled && action.top >= 0 && action.bottom < viewport.height && action.height >= 44),
      JSON.stringify(viewport));
    assert.equal(viewport.actions[0].top, viewport.actions[1].top);
    assert.equal(viewport.actions[0].width, viewport.actions[1].width);
    const hero = await page.locator('picture.entry-art img').evaluate(async node => {
      await node.decode();
      return {src:node.currentSrc,width:node.naturalWidth,height:node.naturalHeight};
    });
    assert.match(hero.src, /frontier-observatory-960\.webp$/);
    assert.equal(hero.width, 960);
    assert.ok(hero.height > 0);
    await capture(page, language, width, 'home');
    await page.locator('#start-here').scrollIntoViewIfNeeded();
    assert.equal(await page.locator('#start-here .omega-journey-link').count(), 3);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    await capture(page, language, width, 'public-journeys');
    assert.deepEqual(errors, []);
    checks.push({kind:'public-compact',language,viewport:width,height:740,actionsAboveFold:true,
      responsiveArtwork:true,noHorizontalOverflow:true});
  } finally {
    await page.close();
  }
}

function fakeWallet() {
  const account = '0x' + '12'.repeat(20);
  const word = value => BigInt(value).toString(16).padStart(64, '0');
  const addressWord = value => value.slice(2).padStart(64, '0');
  const abi = value => '0x' + word(value);
  const listeners = new Map();
  window.walletScenario = { account, balance: 1_000_000n, expiration: false, chain: '0x1', methods: [], signed: [] };
  const state = window.walletScenario;
  const block = () => ({ hash: '0x' + '11'.repeat(32), number: '0x16',
    timestamp: '0x' + Math.floor(Date.now() / 1000).toString(16) });
  window.ethereum = {
    isMetaMask: true,
    on(event, handler) { listeners.set(event, handler); },
    removeListener(event) { listeners.delete(event); },
    async request({method, params}) {
      state.methods.push(method);
      if (method === 'eth_chainId') return state.chain;
      if (method === 'eth_getBlockByNumber') return block();
      if (method === 'eth_getCode') return '0x1234';
      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return [state.account];
      if (method === 'personal_sign') {
        if (state.cancel) throw {code: 4001};
        state.signed.push(params[0]);
        return '0x' + '00'.repeat(64)+'1b';
      }
      if(method==='eth_call'&&params[0]?.to==='0x'+'0'.repeat(39)+'1'&&params[1]==='latest')
        return '0x' + addressWord(account);
      if (method !== 'eth_call' || params[1] !== block().number) throw Error('Unexpected wallet call');
      const {data, to} = params[0];
      const selector = data.slice(0, 10);
      if (selector === '0x313ce567') return abi(18);
      if (selector === '0x95d89b41') return '0x' + word(32) + word(8) + '414749414c504841'.padEnd(64, '0');
      if (selector === '0x70a08231') {
        if (data.slice(10) !== addressWord(state.account)) throw Error('Wrong balance account');
        return abi(state.account === account ? state.balance * 10n ** 18n : 0n);
      }
      if (selector === '0x02571be3') return '0x' + addressWord(state.clubOwner??account);
      if (to.toLowerCase() === '0x57f1887a8bf19b14fc0df6fd9b2acc9af147ea85') {
        return abi(data.length === 10 ? 0 : (state.expiration ? 1 : Math.floor(Date.now() / 1000) + 86400));
      }
      throw Error('Unexpected eligibility selector');
    }
  };
  state.emit = (event, payload) => listeners.get(event)?.(payload);
}

async function memberIntentJourney(browser, language, width) {
  const page = await browser.newPage({viewport:dimensions(width),reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.addInitScript(fakeWallet);
    const response = await page.goto(base + (language === 'fr' ? 'fr.html' : ''), {waitUntil:'networkidle'});
    assert.equal(response.status(), 200);
    const member = page.locator('#member');
    const token = page.locator('[data-connect="token"]');
    const status = page.locator('#entry-intent-status');
    const clear = page.locator('#entry-intent-clear');
    const portfolio = page.locator('#start-here [data-member-intent="economic-workspace"]');
    const frontier = page.locator('#start-here [data-member-intent="my-frontier"]');
    const lab = page.locator('#discovery-lab-link');
    const portfolioLabel = language === 'fr' ? /Mon univers productif/u : /My Productive Universe/u;
    const untouched = async () => {
      assert.equal(await member.isVisible(), false);
      assert.equal(await page.locator('[data-member-view]:visible').count(), 0);
    };
    const cleared = async () => {
      await status.waitFor({state:'hidden'});
      assert.equal(await status.isVisible(), false);
      assert.equal(await status.textContent(), '');
      assert.equal(await clear.isVisible(), false);
    };
    const landed = async (target, heading) => {
      await member.waitFor({state:'visible'});
      await page.waitForFunction(id => document.activeElement?.id === id, heading);
      assert.equal(await page.locator(`#${target}`).isVisible(), true);
      assert.equal(await page.locator('[data-member-view]:visible').count(), 1);
      const current = page.locator('.mf-destinations [aria-current="page"]');
      if (target === 'economic-discovery-lab') assert.equal(await current.count(), 0);
      else assert.equal(await current.getAttribute('href'), `#${target}`);
      await cleared();
    };
    await cleared();
    await portfolio.click();
    await page.waitForURL(/#access$/);
    assert.match(await status.innerText(), portfolioLabel);
    assert.equal(await clear.isVisible(), true);
    await untouched();
    assert.deepEqual(await page.evaluate(() => window.walletScenario.methods), []);
    await page.evaluate(() => { window.walletScenario.cancel = true; });
    await token.click();
    await page.waitForFunction(pattern => new RegExp(pattern).test(document.getElementById('status').textContent),
      language === 'fr' ? 'annulée' : 'canceled');
    await untouched();
    assert.match(await status.innerText(), portfolioLabel);
    await page.evaluate(() => { window.walletScenario.cancel = false; window.walletScenario.balance = 999_999n; });
    await token.click();
    await page.waitForFunction(pattern => new RegExp(pattern).test(document.getElementById('status').textContent),
      language === 'fr' ? 'ne satisfait' : 'does not meet');
    await untouched();
    assert.match(await status.innerText(), portfolioLabel);
    await page.evaluate(() => { window.walletScenario.balance = 1_000_000n; });
    await token.click();
    await landed('economic-workspace', 'economic-title');
    await capture(page, language, width, 'arrival-portfolio-intent');
    await page.locator('#lock').click();
    await untouched();
    await cleared();
    await token.click();
    await landed('economic-workspace', 'economic-title');
    await page.locator('#lock').click();
    await lab.click();
    assert.match(await status.innerText(), language === 'fr' ? /découverte économique/i : /Economic Discovery Lab Ω/u);
    await clear.click();
    await cleared();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'title');
    await token.click();
    await landed('economic-workspace', 'economic-title');
    await page.locator('#lock').click();
    await frontier.click();
    assert.match(await status.innerText(), /My Frontier|Ma frontière/i);
    await untouched();
    await token.click();
    await landed('my-frontier', 'workspace-title');
    await page.locator('#lock').click();
    await frontier.click();
    await page.locator('.nav-atlas').click();
    await cleared();
    await portfolio.click();
    await page.locator('#member-nav').click();
    await cleared();
    await token.click();
    await landed('economic-workspace', 'economic-title');
    await page.locator('#lock').click();
    await lab.click();
    await untouched();
    await token.click();
    await landed('economic-discovery-lab', 'economic-lab-title');
    assert.equal(await page.locator('#economic-capacity-genesis').isVisible(), true);
    await capture(page, language, width, 'arrival-lab-intent');
    await page.locator('.mf-public-link').click();
    assert.equal(await member.isVisible(), false);
    const signed = await page.evaluate(() => window.walletScenario.signed.length);
    await portfolio.click();
    await landed('economic-workspace', 'economic-title');
    assert.equal(await page.evaluate(() => window.walletScenario.signed.length), signed,
      'A verified member can follow a public destination without another signature');
    assert.deepEqual(errors, []);
    checks.push({kind:'member-destination-intent',language,viewport:width,provider:'isolated declared test wallet',
      destinations:['my-frontier','economic-workspace','economic-discovery-lab'],
      requiresVerifiedEntry:true,canceledRetry:true,deniedRetry:true,explicitClear:true,
      genericAccessReset:true,navigationReset:true,lockReset:true,verifiedPublicReturn:true,defaultProductiveUniverse:true});
  } finally {
    await page.close();
  }
}

const terminalAssets = [
  'frontier-terminal.mjs', 'frontier-terminal-core.mjs', 'frontier-terminal-editorial.mjs',
  'frontier-source-discovery.mjs',
  'frontier-morning.mjs', 'frontier-morning-core.mjs', 'frontier-morning.css',
  'frontier-terminal.css', 'frontier-economy.mjs', 'frontier-economy-core.mjs',
  'frontier-economy-editorial.mjs', 'frontier-economy.css',
  'opportunity-portfolio.mjs', 'opportunity-portfolio-core.mjs',
  'frontier-mission.mjs', 'frontier-mission-ui.mjs',
  'frontier-retained-instruments.mjs', 'frontier-instrument-workspace.mjs', 'frontier-mission-instruments.mjs',
  'frontier-artifact-exchange.mjs', 'foundry-core.mjs', 'harness-engine.js',
  'outcome-receipt.mjs', 'economic-workspace.mjs',
  'research-cases/flexible-compute-discovery.en.json',
  'research-cases/flexible-compute-discovery.fr.json',
  'experience-visuals/terminal-observatory.webp'
];
const terminalStorage = 'frontier.terminal.watchlist.v1';

async function terminalRelease(page) {
  const releaseResponse=await page.request.get(base+'atlas-release.json');
  assert.equal(releaseResponse.status(),200);
  const release=await releaseResponse.json();
  assert.deepEqual(Object.keys(release.terminal_asset_sha256 ?? {}).sort(),[...terminalAssets].sort());
  for(const name of terminalAssets){
    const response=await page.request.get(base+name);assert.equal(response.status(),200,name);
    assert.equal(createHash('sha256').update(await response.body()).digest('hex'),release.terminal_asset_sha256[name],name);
  }
  const response=await page.request.get(base+'frontier-feed.json');assert.equal(response.status(),200);
  const raw=await response.body();assert.equal(createHash('sha256').update(raw).digest('hex'),release.terminal_feed_sha256);
  const feed=JSON.parse(raw.toString('utf8'));
  assert.equal(feed.schema,'frontier-omega-alpha/terminal-feed-v1');
  assert.equal(feed.source_commit,release.source_commit);assert.equal(feed.workflow_run,release.workflow_run);
  assert.ok(['complete','partial','unavailable','empty'].includes(feed.status));
  assert.equal(feed.counts.selected,feed.records.length);
  assert.ok(feed.records.every(row=>Date.parse(row.source_checked_at)<=Date.parse(feed.checked_at)));
  return {release,feed,raw};
}

async function terminalJourney(browser, language, width) {
  const page=await browser.newPage({viewport:dimensions(width),reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const unexpected=[];
  page.on('request',request=>{
    const url=new URL(request.url());
    if(request.method()==='POST'||(/^https?:$/u.test(url.protocol)&&url.origin!==new URL(base).origin))unexpected.push(request.url());
  });
  try {
    await page.addInitScript(fakeWallet);
    const response=await page.goto(base+(language==='fr'?'fr.html':''),{waitUntil:'networkidle'});
    assert.equal(response.status(),200);
    const root=page.locator('#frontier-terminal'),member=page.locator('#member');
    assert.equal(await root.isVisible(),false);
    assert.equal(await page.locator('#frontier-preview .ft-preview-card').count(),3);
    assert.equal(await page.locator('#frontier-preview [data-member-intent="frontier-terminal"]').count(),4);
    assert.deepEqual(await page.evaluate(()=>window.walletScenario.methods),[]);
    const {release,feed}=await terminalRelease(page);
    const edition=await page.evaluate(async()=>{
      const {terminalEdition}=await import(new URL('frontier-terminal-editorial.mjs',location.href));
      return terminalEdition;
    });
    const byId=new Map(edition.signals.map(row=>[row.id,row]));
    const focused=async id=>page.waitForFunction(value=>document.activeElement?.id===value,id);
    const refresh=async()=>{
      await page.locator('#terminal-refresh').click();
      await page.waitForFunction(()=>document.getElementById('terminal-refresh')?.disabled===false);
    };
    const setTab=async key=>{await page.locator('#terminal-tab-'+key).click();assert.equal(await page.locator('#terminal-tab-'+key).getAttribute('aria-selected'),'true');};
    const belowMemberBar=async selector=>{
      if(width!==390)return;
      const header=await page.locator('.mf-bar').boundingBox();
      const box=await page.locator(selector).boundingBox();
      assert.ok(header&&box,`${selector} must be rendered after mobile navigation`);
      assert.ok(box.y>=header.y+header.height-1,`${selector} must not be covered by the sticky member header`);
      assert.ok(box.y+box.height<=dimensions(width).height,`${selector} must be visible after mobile navigation`);
    };
    const select=async id=>{
      const back=page.locator('#terminal-back');if(await back.isVisible()){
        await back.click();
        await belowMemberBar('#terminal-feed-list [data-signal-id][aria-pressed="true"]');
      }
      await page.locator(`#terminal-feed-list [data-signal-id="${id}"]`).click();
      assert.equal(await page.locator(`#terminal-feed-list [data-signal-id="${id}"]`).getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('#terminal-detail-title').innerText(),byId.get(id).headline[language]);
      if(width===390){
        await focused('terminal-detail-title');
        await belowMemberBar('#terminal-back');
        await belowMemberBar('#terminal-detail-title');
      }
    };
    const exportPortfolio=async()=>{
      const download=page.waitForEvent('download');await page.locator('#portfolio-export').click();
      return JSON.parse(await readFile(await (await download).path(),'utf8'));
    };
    await page.locator('#frontier-preview .entry-button').click();
    assert.equal(await member.isVisible(),false);
    assert.match(await page.locator('#entry-intent-status').innerText(),/Terminal/i);
    await page.locator('[data-connect="token"]').click();
    await member.waitFor({state:'visible'});await focused('terminal-title');
    assert.equal(await root.isVisible(),true);
    assert.equal(await page.locator('[data-member-view]:visible').count(),1);
    assert.equal(await page.locator('.mf-destinations [aria-current="page"]').getAttribute('href'),'#frontier-terminal');
    await page.waitForFunction(()=>document.getElementById('terminal-refresh')?.disabled===false);
    assert.equal(await page.locator('#terminal-tab-today').getAttribute('aria-selected'),'true');
    await setTab('opportunities');
    assert.equal(await page.locator('#terminal-count-opportunities').innerText(),String(edition.signals.length));
    assert.equal(await page.locator('#terminal-count-sources').innerText(),String(feed.records.length));
    assert.equal(await page.locator('#terminal-feed-list [data-signal-id]').count(),edition.signals.length);
    assert.equal(await page.locator('#terminal-count-saved').innerText(),'0');
    const searchBox=await page.locator('#terminal-search').boundingBox();
    assert.ok(searchBox&&searchBox.y>=0&&searchBox.y+searchBox.height<=dimensions(width).height,'Terminal search must be available on arrival');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    await page.locator('.ft-mast img').evaluate(node=>node.decode());
    await capture(page,language,width,'terminal-arrival');

    await page.locator('#terminal-tab-opportunities').focus();await page.keyboard.press('End');
    await focused('terminal-tab-saved');assert.equal(await page.locator('#terminal-tab-saved').getAttribute('aria-selected'),'true');
    assert.equal(await page.locator('#terminal-feed-list [data-signal-id]').count(),0);
    await page.keyboard.press('Home');await focused('terminal-tab-today');
    assert.equal(await page.locator('#terminal-tab-today').getAttribute('aria-selected'),'true');
    await setTab('opportunities');
    await page.locator('#terminal-title').focus();await page.keyboard.press('/');await focused('terminal-search');
    await page.locator('#terminal-search').fill('spectrum-recovery');
    assert.equal(await page.locator('#terminal-feed-list [data-signal-id]').count(),1);
    await page.locator('#terminal-domain').selectOption('compute');
    assert.equal(await page.locator('#terminal-feed-list [data-signal-id]').count(),0);
    assert.equal(await page.locator('#terminal-investigate').count(),0,'an empty filtered result cannot retain an old capture action');
    await page.locator('#terminal-domain').selectOption('');await page.locator('#terminal-search').fill('');
    await select('connection-construction');
    assert.equal(await page.locator('#terminal-capture a[href^="economic-lab/"]').getAttribute('href'),`economic-lab/connection-discovery${language==='fr'?'-fr':''}.html`);
    await capture(page,language,width,'terminal-discovery-dossier');

    await destination(page,'economic-workspace');
    const originalPortfolio=await exportPortfolio();
    await destination(page,'frontier-terminal');await setTab('opportunities');await select('connection-construction');
    await page.locator('#terminal-portfolio').click();
    assert.equal(await page.locator('#economic-workspace').isVisible(),true);
    assert.deepEqual(await exportPortfolio(),originalPortfolio,'a retained stable opportunity keeps its existing evidence, assets and history');
    await destination(page,'frontier-terminal');await setTab('opportunities');await select('spectrum-recovery');
    const selected=byId.get('spectrum-recovery');
    const briefDownload=page.waitForEvent('download');await page.locator('#terminal-download-brief').click();
    const downloaded=await briefDownload;assert.equal(downloaded.suggestedFilename(),`FRONTIER-OMEGA-spectrum-recovery-${language}.txt`);
    const brief=await readFile(await downloaded.path(),'utf8');
    for(const field of ['reported','possibility','strongestAlternative','nextAction','limits'])assert.ok(brief.includes(selected[field][language]),field);
    assert.ok(brief.includes(selected.source.url));assert.ok(brief.includes(selected.sourceDate));
    await page.locator('#terminal-investigate').click();
    assert.equal(await page.locator('#my-frontier').isVisible(),true);
    assert.equal(await page.locator('#goal-text').inputValue(),brief);
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(),false,'capture prepares an editable brief without running a model');
    await destination(page,'frontier-terminal');await select('spectrum-recovery');
    await page.locator('#terminal-portfolio').click();
    const capturedPortfolio=await exportPortfolio();
    assert.equal(capturedPortfolio.opportunities.length,originalPortfolio.opportunities.length+1);
    const retained=capturedPortfolio.opportunities.find(row=>row.id===selected.opportunityId);
    assert.equal(retained.title,selected.headline[language]);assert.equal(retained.evidenceKind,'source-reported');
    assert.deepEqual(retained.assetIds,[]);assert.ok(retained.sources.includes(selected.source.url));
    assert.deepEqual(capturedPortfolio.judgments,originalPortfolio.judgments);
    assert.deepEqual(capturedPortfolio.assets,originalPortfolio.assets);
    assert.equal(await page.evaluate(()=>localStorage.getItem('frontier.opportunity-portfolio.v1')),null,'terminal capture does not silently save the portfolio');
    await destination(page,'my-frontier');assert.equal(await page.locator('#goal-text').inputValue(),brief);

    await destination(page,'frontier-terminal');await select('spectrum-recovery');
    await page.locator('.ft-judgment > summary').click();
    await page.locator('#terminal-judgment').selectOption('pass');
    const note='Browser review fixture <img src=x onerror="window.terminalInjected=true">';
    await page.locator('#terminal-note').fill(note);await page.locator('#terminal-note').press('/');
    assert.equal(await page.locator('#terminal-note').inputValue(),note+'/','typing slash inside a note must not trigger search');
    await page.locator('#terminal-save').click();
    assert.equal(await page.locator('#terminal-count-saved').innerText(),'1');
    const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),terminalStorage);
    assert.equal(saved.entries[0].judgment,'pass');assert.equal(saved.entries[0].note,note+'/');
    assert.equal(await page.evaluate(()=>window.terminalInjected),undefined);
    await page.locator('#terminal-note').fill('Unsaved review draft must survive a source refresh.');
    await page.locator('#terminal-judgment').selectOption('pursue');
    await refresh();
    assert.equal(await page.locator('#terminal-note').inputValue(),'Unsaved review draft must survive a source refresh.');
    assert.equal(await page.locator('#terminal-judgment').inputValue(),'pursue');
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),terminalStorage),saved,'a source refresh cannot save a draft');
    await setTab('saved');await select('spectrum-recovery');
    assert.equal(await page.locator('#terminal-note').inputValue(),'Unsaved review draft must survive a source refresh.','switching terminal views preserves the open draft');
    const savedDownload=page.waitForEvent('download');await page.locator('#terminal-export-saved').click();
    assert.deepEqual(JSON.parse(await readFile(await (await savedDownload).path(),'utf8')),saved);
    await capture(page,language,width,'terminal-saved');

    if(language==='en'&&width===1440){
      await page.evaluate(()=>{
        window.terminalStorageRemove=Storage.prototype.removeItem;
        Storage.prototype.removeItem=function(key){if(key==='frontier.terminal.watchlist.v1')throw new DOMException('Blocked for test','SecurityError');return window.terminalStorageRemove.call(this,key);};
      });
      await page.locator('#terminal-forget-saved').click();
      assert.match(await page.locator('#terminal-action-status').innerText(),/could not erase/i);
      assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),terminalStorage),saved,'storage refusal cannot be reported as device deletion');
      await page.evaluate(()=>{Storage.prototype.removeItem=window.terminalStorageRemove;delete window.terminalStorageRemove;});
    }

    await page.locator('#lock').click();await member.waitFor({state:'hidden'});
    assert.equal(await page.locator('#terminal-note').inputValue(),'');
    assert.equal(await page.locator('#terminal-count-saved').textContent(),'0');
    assert.equal((await page.locator('#frontier-preview').textContent()).includes(note),false);
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),terminalStorage),saved,'explicitly saved records survive a lock');
    await page.locator('#frontier-preview .entry-button').click();
    await page.locator('[data-connect="token"]').click();await focused('terminal-title');
    assert.equal(await page.locator('#terminal-count-saved').innerText(),'1');
    await setTab('saved');await select('spectrum-recovery');assert.equal(await page.locator('#terminal-note').inputValue(),note+'/');
    await page.locator('#terminal-forget-saved').click();
    assert.equal(await page.locator('#terminal-count-saved').innerText(),'0');
    assert.equal(await page.locator('#terminal-detail-title').count(),0);

    const earlier={schema:'frontier/terminal-watchlist-v1',entries:[{id:'spectrum-recovery',judgment:'watch',note:'Earlier whole-second timestamp',savedAt:'2026-11-29T12:00:00Z'}]};
    await page.locator('#terminal-import-saved').setInputFiles(content('terminal-earlier.json',earlier));
    await page.waitForFunction(()=>document.getElementById('terminal-count-saved')?.textContent==='1');
    const later=structuredClone(earlier);later.entries[0].note='Chronologically later fractional timestamp';later.entries[0].savedAt='2026-11-29T12:00:00.100Z';
    await page.locator('#terminal-import-saved').setInputFiles(content('terminal-later.json',later));
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).entries[0].note==='Chronologically later fractional timestamp',terminalStorage);
    await page.locator('#terminal-import-saved').setInputFiles(content('terminal-older-again.json',earlier));
    await page.waitForFunction(()=>/imported|importés/i.test(document.getElementById('terminal-action-status').textContent));
    assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).entries[0].note,terminalStorage),later.entries[0].note);

    await page.evaluate(()=>{
      window.terminalOriginalFileText=File.prototype.text;
      File.prototype.text=function(){if(!this.name.startsWith('terminal-delayed-'))return window.terminalOriginalFileText.call(this);return new Promise(resolve=>{window.terminalResolveFile=resolve;});};
    });
    await page.locator('#terminal-import-saved').setInputFiles(content('terminal-delayed-forget.json',later));
    await page.waitForFunction(()=>typeof window.terminalResolveFile==='function');
    await page.locator('#terminal-forget-saved').click();
    await page.evaluate(async raw=>{window.terminalResolveFile(raw);await Promise.resolve();await Promise.resolve();delete window.terminalResolveFile;},JSON.stringify(later));
    assert.equal(await page.locator('#terminal-count-saved').innerText(),'0','a late import cannot undo Forget saved');
    assert.ok(await page.evaluate(key=>{const raw=localStorage.getItem(key);return !raw||JSON.parse(raw).entries.length===0;},terminalStorage));
    await page.locator('#terminal-import-saved').setInputFiles(content('terminal-delayed-refresh.json',later));
    await page.waitForFunction(()=>typeof window.terminalResolveFile==='function');
    await refresh();
    await page.evaluate(async raw=>{window.terminalResolveFile(raw);await Promise.resolve();await Promise.resolve();delete window.terminalResolveFile;},JSON.stringify(later));
    await page.waitForFunction(()=>document.getElementById('terminal-count-saved')?.textContent==='1');
    await page.locator('#terminal-forget-saved').click();
    await page.locator('#terminal-import-saved').setInputFiles(content('terminal-delayed-lock.json',later));
    await page.waitForFunction(()=>typeof window.terminalResolveFile==='function');
    await page.locator('#lock').click();await member.waitFor({state:'hidden'});
    await page.evaluate(async()=>{window.terminalResolveFile('invalid JSON');await Promise.resolve();await Promise.resolve();File.prototype.text=window.terminalOriginalFileText;delete window.terminalOriginalFileText;delete window.terminalResolveFile;});
    assert.equal(await page.locator('#terminal-action-status').textContent(),'','a rejected read from a locked session cannot write into the cleared UI');
    await page.locator('#frontier-preview .entry-button').click();
    await page.locator('[data-connect="token"]').click();await focused('terminal-title');
    assert.equal(await page.locator('#terminal-count-saved').innerText(),'0');

    await setTab('frontier');
    assert.equal(await page.locator('#terminal-domain').isDisabled(),true);
    assert.equal(await page.locator('#terminal-feed-list [data-signal-id]').count(),feed.records.length);
    if(feed.records.length){
      const row=feed.records[0];await page.locator(`#terminal-feed-list [data-signal-id="live-${row.id}"]`).click();
      assert.equal(await page.locator('#terminal-detail-title').innerText(),row.title|| (language==='fr'?'Source indisponible':'Source unavailable'));
      assert.ok((await page.locator('#terminal-detail').innerText()).includes(language==='fr'?'ne reproduit pas':'does not reproduce'));
      assert.equal(await page.locator('#terminal-portfolio').count(),0,'raw metadata does not become a qualified opportunity');
      await belowMemberBar('#terminal-back');
      await belowMemberBar('#terminal-detail-title');
      await capture(page,language,width,'terminal-primary-source');
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
    checks.push({kind:'frontier-terminal-ui',language,viewport:width,sourceCommit:release.source_commit,
      provider:'isolated declared test wallet',editorialRecords:edition.signals.length,sourceRecords:feed.records.length,
      releaseAssetsMatched:true,sourceSnapshotHashMatched:true,defaultArrival:true,publicIntent:true,
      keyboardSearchAndTabs:true,emptyFilterClearsCapture:true,workingInstrument:true,sourceBoundBriefDownload:true,
      missionStagedOnly:true,stablePortfolioPreserved:true,explicitPortfolioCapture:true,localJudgmentExport:true,
      refreshPreservesDraft:true,chronologicalImportMerge:true,delayedImportForgetRejected:true,
      refreshDoesNotCancelImport:true,lockedImportRejected:true,lockClearsOpenPreferences:true,
      storageDenialHonest:language==='en'&&width===1440,noExternalRequests:true,mobileDetailReturn:width===390,
      mobileSelectionClearsStickyHeader:width===390});
  } finally { await page.close(); }
}

async function terminalSourceRecovery(browser) {
  const page=await browser.newPage({viewport:dimensions(1440),reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  try{
    await page.addInitScript(fakeWallet);
    const {release,feed,raw:originalBytes}=await terminalRelease(page);
    const old=structuredClone(feed);
    const checked=new Date(Date.now()-4*60*60*1000).toISOString().replace(/\.\d{3}Z$/,'Z');
    old.checked_at=checked;
    if(old.inbox.observed_at&&Date.parse(old.inbox.observed_at)>Date.parse(checked))old.inbox.observed_at=checked;
    for(const row of old.records){
      row.source_checked_at=checked;
      if(row.source_fetched_at&&Date.parse(row.source_fetched_at)>Date.parse(checked))row.source_fetched_at=checked;
      if(row.intake_observed_at&&Date.parse(row.intake_observed_at)>Date.parse(checked))row.intake_observed_at=checked;
    }
    const oldBytes=Buffer.from(JSON.stringify(old));
    const oldRelease={...release,terminal_feed_sha256:createHash('sha256').update(oldBytes).digest('hex')};
    const empty={...structuredClone(feed),checked_at:new Date(Math.max(Date.now(),Date.parse(feed.checked_at)+1000)).toISOString(),
      status:'empty',records:[],counts:{selected:0,available:0,unavailable:0,invalid:0,held:feed.counts.held}};
    const emptyBytes=Buffer.from(JSON.stringify(empty));
    const emptyRelease={...release,terminal_feed_sha256:createHash('sha256').update(emptyBytes).digest('hex')};
    let mode='tampered';
    await page.route('**/atlas-release.json',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(mode==='stale'?oldRelease:mode==='empty'?emptyRelease:release)}));
    // The healthy fixture must use the exact deployed bytes, including formatting.
    await page.route('**/frontier-feed.json',route=>route.fulfill({status:200,contentType:'application/json',body:mode==='stale'?oldBytes:mode==='empty'?emptyBytes:mode==='tampered'?Buffer.from('{}'):originalBytes}));
    await page.goto(base,{waitUntil:'networkidle'});
    await page.locator('[data-connect="token"]').click();
    await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'frontier-terminal');
    await page.waitForFunction(()=>document.getElementById('member')?.hidden===false&&document.getElementById('terminal-refresh')?.disabled===false);
    assert.match(await page.locator('#terminal-feed-status').innerText(),/snapshot unavailable/i);
    assert.equal(await page.locator('#terminal-tab-today').getAttribute('aria-selected'),'true');
    assert.equal(await page.locator('#terminal-today').getAttribute('data-feed-state'),'unavailable');
    assert.equal(await page.locator('#terminal-today').getAttribute('data-history-state'),'unavailable');
    assert.equal(await page.locator('#morning-primary-action').isVisible(),true,'a failed source response does not remove the usable reviewed construction');
    await page.locator('#terminal-tab-economies').click();
    assert.equal(await page.locator('#terminal-count-opportunities').innerText(),'4');
    await page.locator('#terminal-tab-opportunities').click();
    assert.equal(await page.locator('#terminal-count-opportunities').innerText(),'7');
    await page.locator('#terminal-tab-frontier').click();
    assert.equal(await page.locator('#terminal-feed-list [data-signal-id]').count(),0);
    assert.equal(await page.locator('#terminal-investigate').count(),0);
    mode='stale';await page.locator('#terminal-refresh').click();
    await page.waitForFunction(()=>document.getElementById('terminal-refresh')?.disabled===false);
    assert.match(await page.locator('#terminal-feed-status').innerText(),/snapshot is stale/i);
    assert.equal(await page.locator('#terminal-feed-list [data-signal-id]').count(),old.records.length);
    await page.locator('#terminal-tab-today').click();
    assert.equal(await page.locator('#terminal-today').getAttribute('data-feed-state'),'stale');
    await page.waitForFunction(()=>document.getElementById('terminal-today')?.dataset.historyState==='baseline');
    assert.match(await page.locator('#morning-coverage').innerText(),/overdue|partial view/i);
    await page.locator('#terminal-tab-frontier').click();
    mode='healthy';await page.locator('#terminal-refresh').click();
    await page.waitForFunction(()=>document.getElementById('terminal-refresh')?.disabled===false);
    assert.doesNotMatch(await page.locator('#terminal-feed-status').innerText(),/Refresh unavailable|snapshot unavailable/i);
    assert.equal(await page.locator('#terminal-feed-list [data-signal-id]').count(),feed.records.length);
    await page.locator('#terminal-tab-today').click();
    assert.equal(await page.locator('#terminal-today').getAttribute('data-feed-state'),morningFeedState(feed));
    await page.locator('#terminal-tab-frontier').click();
    mode='tampered';await page.locator('#terminal-refresh').click();
    await page.waitForFunction(()=>document.getElementById('terminal-refresh')?.disabled===false);
    assert.match(await page.locator('#terminal-feed-status').innerText(),/Refresh unavailable; showing last checked snapshot/i);
    assert.equal(await page.locator('#terminal-feed-list [data-signal-id]').count(),feed.records.length);
    await page.locator('#terminal-tab-today').click();
    assert.equal(await page.locator('#terminal-today').getAttribute('data-feed-state'),morningFeedState(feed,{refreshError:true}));
    assert.equal(await page.locator('#morning-checked-at').getAttribute('datetime'),feed.checked_at,'failed refresh retains the actual last checked date');
    mode='empty';await page.locator('#terminal-refresh').click();
    await page.waitForFunction(()=>document.getElementById('terminal-refresh')?.disabled===false);
    assert.equal(await page.locator('#terminal-today').getAttribute('data-feed-state'),'empty');
    assert.match(await page.locator('#morning-coverage').innerText(),/no selected sources/i);
    assert.equal(await page.locator('#morning-primary-action').isVisible(),true);
    await page.locator('#terminal-tab-frontier').click();assert.equal(await page.locator('#terminal-feed-list [data-signal-id]').count(),0);
    assert.deepEqual(errors,[]);
    checks.push({kind:'frontier-terminal-source-recovery',viewport:1440,fixture:'declared synthetic source-response mutation in isolated browser page',
      invalidHashRejected:true,editorialRemainsUsable:true,oldSnapshotMarkedStale:true,healthyRecovery:true,lastGoodSnapshotRetained:true,
      morningUnavailableAndBaselineStates:true,morningStaleAndPartialStates:true,emptySnapshotHonest:true,
      staleFeedSha256:oldRelease.terminal_feed_sha256,emptyFeedSha256:emptyRelease.terminal_feed_sha256});
  }finally{await page.close();}
}

const economyStorage = 'frontier.economy.sources.v1';
const portfolioStorage = 'frontier.opportunity-portfolio.v1';
const frozenCharter = experiment => Object.fromEntries(Object.entries(experiment).filter(([key])=>key!=='results'));
const canonicalFixture = value => Array.isArray(value) ? '['+value.map(canonicalFixture).join(',')+']'
  : value!==null&&typeof value==='object' ? '{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+canonicalFixture(value[key])).join(',')+'}'
  : JSON.stringify(value);
const fixtureDigest = value => createHash('sha256').update(canonicalFixture(value)).digest('hex');

async function portfolioDownload(page) {
  const pending=page.waitForEvent('download');await page.locator('#portfolio-export').click();
  const download=await pending;assert.equal(download.suggestedFilename(),'FRONTIER-OMEGA-portfolio.json');
  return JSON.parse(await readFile(await download.path(),'utf8'));
}

async function portfolioImport(page,value,name='economy-browser-fixture.json') {
  await page.locator('#portfolio-file').setInputFiles(content(name,value));
  await page.locator('#portfolio-import-confirm').waitFor({state:'visible'});
  await page.locator('#portfolio-import-confirm').click();
  await page.locator('#portfolio-import-review').waitFor({state:'hidden'});
}

async function focusedBelowMemberBar(page,selector) {
  await page.waitForFunction(value=>{
    const node=document.querySelector(value),bar=document.querySelector('.mf-bar');
    if(!node||!bar||document.activeElement!==node)return false;
    const target=node.getBoundingClientRect(),header=bar.getBoundingClientRect();
    const control=node.matches('input,select,textarea'),label=control?(node.closest('label')||node.labels?.[0]):null;
    return target.height>0&&target.top>=header.bottom-1&&target.bottom<=innerHeight
      &&(!control||(label&&label.getBoundingClientRect().top>=header.bottom-1));
  },selector);
  const bar=await page.locator('.mf-bar').boundingBox(),target=await page.locator(selector).boundingBox();
  assert.ok(bar&&target,selector+' must be rendered');
  assert.ok(target.y>=bar.y+bar.height-1,selector+' must clear the sticky member header after focus');
  assert.ok(target.y+target.height<=page.viewportSize().height,selector+' must be fully visible after focus');
  const label=await page.locator(selector).evaluate(node=>({control:node.matches('input,select,textarea'),
    top:(node.closest('label')||node.labels?.[0])?.getBoundingClientRect().top??null}));
  if(label.control)assert.ok(label.top!==null&&label.top>=bar.y+bar.height-1,selector+' label must also clear the sticky member header');
}

function morningFeedState(feed,{refreshError=false,now=Date.now()}={}) {
  if(!feed)return refreshError?'unavailable':'loading';
  if(now-Date.parse(feed.checked_at)>3*60*60*1000)return 'stale';
  if(feed.status==='empty')return 'empty';
  if(refreshError||feed.status==='partial')return 'partial';
  return feed.status==='complete'?'current':'unavailable';
}

async function sourceDiscoveryJourney(browser,language,width) {
  const page=await browser.newPage({viewport:dimensions(width),reducedMotion:'reduce'});
  const errors=[],unexpected=[];page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{const url=new URL(request.url());if(request.method()==='POST'||(/^https?:$/u.test(url.protocol)&&url.origin!==new URL(base).origin))unexpected.push(request.url());});
  const readBrief=async()=>{
    await page.locator('#portfolio-brief').waitFor({state:'visible'});
    const text=await page.locator('#portfolio-brief').inputValue(),start=text.indexOf('\n\n{');
    assert.ok(start>=0,'discovery brief must preserve inspectable structured context');
    return {text,data:JSON.parse(text.slice(start+2))};
  };
  try {
    const {release,feed}=await terminalRelease(page);
    const checkedAt=new Date(Date.now()-30000).toISOString(),intakeAt=new Date(Date.now()-60000).toISOString();
    const sourceBytes=Buffer.from('AUTHORED BROWSER FIXTURE: source identity and selection only; no research finding.');
    const retainedBytes=Buffer.from('AUTHORED BROWSER FIXTURE: previously available source metadata only.');
    const source={id:'browser-fixture:source-a-v7',identity:'url:https://example.org/frontier-browser-fixture/source-a/v7',
      source:'browser-fixture',source_version:'authored-v7',stream:'declared-browser-fixture',
      url:'https://example.org/frontier-browser-fixture/source-a/v7',title:'BROWSER FIXTURE — uncurated observation instrument',
      source_published_at:'2026-01-15',source_published_precision:'day',
      primary_sha256:createHash('sha256').update(sourceBytes).digest('hex'),
      source_checked_at:checkedAt,source_fetched_at:checkedAt,source_status:'available',metadata_status:'current',
      intake_observed_at:intakeAt,intake_commit:release.source_commit,error:null};
    const retained={...source,id:'browser-fixture:source-b-v3',identity:'url:https://example.org/frontier-browser-fixture/source-b/v3',
      source_version:'authored-v3',url:'https://example.org/frontier-browser-fixture/source-b/v3',
      title:'BROWSER FIXTURE — retained unavailable source',primary_sha256:createHash('sha256').update(retainedBytes).digest('hex'),
      source_status:'unavailable',metadata_status:'retained',source_fetched_at:'2026-01-16T12:00:00Z',error:'declared fixture source unavailable'};
    const selectedFeed={...structuredClone(feed),checked_at:checkedAt,status:'partial',records:[source,retained],
      counts:{selected:2,available:1,unavailable:1,invalid:0}};
    if(selectedFeed.inbox?.observed_at)selectedFeed.inbox.observed_at=intakeAt;
    const bytes=Buffer.from(JSON.stringify(selectedFeed));
    const fixtureRelease={...release,terminal_feed_sha256:createHash('sha256').update(bytes).digest('hex')};
    await page.route('**/atlas-release.json',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(fixtureRelease)}));
    await page.route('**/frontier-feed.json',route=>route.fulfill({status:200,contentType:'application/json',body:bytes}));
    await page.addInitScript(fakeWallet);
    const response=await page.goto(base+(language==='fr'?'fr.html':''),{waitUntil:'networkidle'});assert.equal(response.status(),200);
    await page.locator('[data-connect="token"]').click();await page.locator('#member').waitFor({state:'visible'});
    await page.waitForFunction(({key,hash})=>document.getElementById('terminal-refresh')?.disabled===false&&JSON.parse(localStorage.getItem(key)||'null')?.snapshot?.feedSha256===hash,
      {key:economyStorage,hash:fixtureRelease.terminal_feed_sha256});
    await destination(page,'economic-workspace');
    const privatePortfolio=await portfolioDownload(page),focused=privatePortfolio.opportunities[0],excluded=privatePortfolio.opportunities[1];
    focused.outcome='PRIVATE SELECTED AMBITION — source discovery browser fixture';
    excluded.outcome='PRIVATE UNSELECTED AMBITION — must never enter focused source research';
    privatePortfolio.focusOpportunityId=null;
    await portfolioImport(page,privatePortfolio,'source-discovery-private-fixture.json');

    const inspectSource=async row=>{
      await destination(page,'frontier-terminal');await page.locator('#terminal-tab-frontier').click();
      await page.locator('#terminal-search').fill(row.title);
      await page.locator(`#terminal-feed-list [data-signal-id="live-${row.id}"]`).click();
      await page.locator('#terminal-investigate').click();
      return readBrief();
    };
    const first=await inspectSource(source);
    assert.equal(first.data.scope,'focus');assert.equal(first.data.focusOpportunityId,null);
    assert.deepEqual(first.data.opportunities,[]);assert.deepEqual(first.data.retainedMeans,[]);
    assert.ok(!first.text.includes(focused.outcome)&&!first.text.includes(excluded.outcome));
    assert.equal(first.data.sourceContext.length,1);
    const selectedSource=first.data.sourceContext[0];
    assert.equal(selectedSource.url,source.url);assert.equal(selectedSource.version,source.source_version);
    assert.equal(selectedSource.sha256,source.primary_sha256);assert.equal(selectedSource.publishedAt,source.source_published_at);
    assert.deepEqual(selectedSource.provenance.record,source);assert.equal(selectedSource.provenance.selection,'live-record');
    assert.ok(JSON.stringify(first.data.sourceCoverage).includes(fixtureRelease.terminal_feed_sha256));
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(),false);
    assert.deepEqual(await portfolioDownload(page),privatePortfolio,'source research preparation changes no opportunity or daily focus');
    await page.locator('#portfolio-use-frontier').click();
    assert.equal(await page.locator('#goal-text').inputValue(),first.text);
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(),false,'source discovery remains explicit before model activation');

    await destination(page,'frontier-terminal');await page.locator('#terminal-tab-today').click();
    const intake=page.locator(`#morning-updates [data-source-version="${source.source_version}"]`);
    assert.equal(await intake.count(),1);assert.equal(await intake.getAttribute('data-event-kind'),'watch-intake');
    assert.match(await intake.innerText(),language==='fr'?/travaux peuvent être antérieurs/u:/underlying research may be older/u);
    assert.equal(await intake.locator('[data-discovery-source]').isChecked(),false);
    await page.locator('#morning-focus').selectOption(focused.id);await page.locator('#morning-set-focus').click();
    await intake.locator('[data-discovery-source]').check();
    await page.locator('#morning-discover-sources').click();
    const morning=await readBrief();
    assert.equal(morning.data.sourceContext.length,1);assert.equal(morning.data.sourceContext[0].url,source.url);
    assert.deepEqual(morning.data.sourceContext[0].provenance.record,source);
    assert.equal(morning.data.sourceContext[0].provenance.selection,'morning-update');
    assert.equal(morning.data.sourceContext[0].provenance.update.kind,'watch-intake');
    assert.equal(morning.data.sourceContext[0].provenance.update.publishedAt,source.source_published_at);
    assert.equal(morning.data.opportunities.length,1);assert.equal(morning.data.opportunities[0].id,focused.id);
    assert.ok(morning.text.includes(focused.outcome)&&!morning.text.includes(excluded.outcome));
    assert.equal((await portfolioDownload(page)).focusOpportunityId,focused.id);
    const unavailable=await inspectSource(retained);
    assert.equal(unavailable.data.sourceContext.length,1);
    assert.deepEqual(unavailable.data.sourceContext[0].provenance.record,retained);
    assert.ok(unavailable.text.includes('unavailable')&&unavailable.text.includes('retained'));
    assert.equal(unavailable.data.sourceContext[0].sha256,retained.primary_sha256,'retained bytes must keep their original identity and status');
    assert.ok(!unavailable.text.includes(excluded.outcome));

    await destination(page,'economic-workspace');
    const beforeWorkedCase=await portfolioDownload(page),inputDraft='UNFINISHED MEMBER RESEARCH DRAFT — preserve while inspecting the published example';
    await page.locator('#economic-research-input').fill(inputDraft);
    const workedResponse=await page.request.get(base+`research-cases/flexible-compute-discovery.${language}.json`);
    assert.equal(workedResponse.status(),200);const workedRaw=await workedResponse.body(),workedCase=JSON.parse(workedRaw.toString('utf8'));
    assert.equal(workedCase.opportunities.length,3);
    await page.locator('#economic-worked-case').click();
    await page.waitForFunction(title=>document.querySelector('#economic-review [data-discovery-candidate="0"] h5')?.textContent===title,workedCase.opportunities[0].title);
    assert.equal(await page.locator('#economic-review [data-discovery-candidate]').count(),3);
    assert.deepEqual(await page.locator('#economic-review [data-discovery-candidate] h5').allTextContents(),workedCase.opportunities.map(row=>row.title));
    assert.equal(await page.locator('#economic-research-input').inputValue(),inputDraft,'opening the worked example must preserve an unfinished member response');
    assert.match(await page.locator('#economic-status').innerText(),language==='fr'?/exemple|cas/iu:/example|case/iu);
    assert.equal(await page.locator('#economic-review').getAttribute('data-research-example'),'true');
    assert.deepEqual(await portfolioDownload(page),beforeWorkedCase,'worked research does not adopt any proposal or change the member portfolio');
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(),false);
    let workedExampleLateReadStopped=false;
    if(language==='en'&&width===1440){
      await page.locator('#economic-clear').click();await page.locator('#economic-research-input').fill(inputDraft);
      let heldRoute,ready;const held=new Promise(resolve=>{ready=resolve;});
      const pattern='**/research-cases/flexible-compute-discovery.en.json';
      const hold=route=>{heldRoute=route;ready();};await page.route(pattern,hold);
      await page.locator('#economic-worked-case').click();await held;
      const revisedDraft=inputDraft+' — changed while the example loads';
      await page.locator('#economic-research-input').fill(revisedDraft);
      try{await heldRoute.fulfill({status:200,contentType:'application/json',body:workedRaw});}catch{/* The member edit deliberately aborted this pending response. */}
      await page.unroute(pattern,hold);
      await page.waitForFunction(()=>document.getElementById('economic-worked-case')?.disabled===false);
      assert.equal(await page.locator('#economic-research-input').inputValue(),revisedDraft);
      assert.equal(await page.locator('#economic-review [data-discovery-candidate]').count(),0,'a delayed example must not override a new member draft');
      assert.deepEqual(await portfolioDownload(page),beforeWorkedCase);
      workedExampleLateReadStopped=true;
    }

    const longAcceptance='AUTHORED CASE REQUIREMENTS: '+Array.from({length:60},(_,i)=>`Case ${i+1}: retain the exact input, reject unsupported output, compare the complete route.`).join('\n');
    assert.ok(longAcceptance.length>4000&&longAcceptance.length<6000,'qualification exercises the complete supported acceptance bound');
    const reference={url:source.url,title:source.title,version:source.source_version,sha256:source.primary_sha256,publishedAt:source.source_published_at};
    const proposal={title:'BROWSER FIXTURE — shared calibration capability',outcome:'An authored possibility requiring independent calibration evidence.',
      beneficiary:'Research teams sharing a declared observation requirement.',arrangement:'A public reference asset plus a portable reconstruction and an independent comparison.',
      constraint:'The calibration needed for reuse is not yet established.',missingMeans:'A portable calibration contract and a discriminating test.',
      productiveMeans:'The calibrated procedure, source inputs and explicit failure conditions.',capturePath:'A proposed voluntary deployment; no contract or profit is asserted.',
      frontierDependency:'Investigate the selected source version under its actual reported conditions.',
      strongestAlternative:'Use a complete established measurement service with the same observation and acceptance permissions.',
      decisiveExperiment:'Compare candidate and established route against independent reference observations before retaining a reusable procedure.',
      acceptance:longAcceptance,nextPossibility:'A fresh measurement requirement that would need its own qualification.',
      exceptionalBecause:'The complete arrangement might make a shared scientific reference usable across independent teams; this is the author’s hypothesis.',
      assumptions:['Calibration can transfer only after independent comparison.'],limits:'Authored browser qualification only; no scientific or economic result.',
      participants:[{role:'Research team',contribution:'Authorized observations',outsideOption:'Use the established service',reasonToJoin:'Evaluate the complete proposed route'}],
      capabilities:['science','verification'],sources:[reference]};
    const raw=JSON.stringify({summary:'Authored browser fixture: compare possibilities without declaring a winner.',opportunities:[
      {...proposal,title:'BROWSER FIXTURE — direct conventional route',outcome:'Use an existing service without constructing a new means.',acceptance:'Preserve the ordinary service acceptance.',exceptionalBecause:'A simpler route may win.'},
      proposal,
      {...proposal,title:'BROWSER FIXTURE — conditional capacity arrangement',outcome:'Explore a voluntary capacity-sharing arrangement with explicit outside options.',acceptance:'Check each participant’s conditions before any commitment.',exceptionalBecause:'Different coordination could matter; no agreement exists.'}
    ],nextAction:'Select a consequential construction and freeze its decisive comparison before execution.'});
    await destination(page,'economic-workspace');
    const beforeReturn=await portfolioDownload(page);
    await page.locator('#economic-research-input').fill(raw);await page.locator('#economic-analyze').click();
    assert.equal(await page.locator('#economic-review [data-discovery-candidate]').count(),3);
    const chosen=page.locator('#economic-review [data-discovery-candidate="1"]');
    const comparison=chosen.locator('[data-discovery-comparison]');
    if(await comparison.evaluate(node=>node.tagName==='DETAILS'&&!node.open))await comparison.locator(':scope > summary').click();
    const visible=await chosen.innerText();
    for(const value of [proposal.exceptionalBecause,proposal.strongestAlternative,proposal.decisiveExperiment])assert.ok(visible.includes(value),'complete decision information must be visible before retention');
    const shownAcceptance=chosen.locator('p').filter({hasText:'AUTHORED CASE REQUIREMENTS:'});
    assert.equal(await shownAcceptance.isVisible(),true);assert.equal(await shownAcceptance.textContent(),longAcceptance);
    assert.equal(await chosen.locator(`a[href="${source.url}"]`).count(),1);
    assert.deepEqual(await portfolioDownload(page),beforeReturn,'inspecting a returned comparison does not retain or promote it');
    await comparison.locator(':scope > summary').click();
    await chosen.locator('h5').scrollIntoViewIfNeeded();await capture(page,language,width,'source-discovery-choice');
    await chosen.locator('[data-portfolio-experiment]').click();
    await page.locator('#portfolio-experiment-acceptance').waitFor({state:'visible'});
    await focusedBelowMemberBar(page,'#portfolio-experiment-question');
    assert.equal(await page.locator('#portfolio-experiment-question').inputValue(),proposal.outcome);
    assert.equal(await page.locator('#portfolio-experiment-protocol').inputValue(),proposal.decisiveExperiment);
    assert.equal(await page.locator('#portfolio-experiment-acceptance').inputValue(),longAcceptance);
    assert.equal(await page.locator('#portfolio-experiment-alternative').inputValue(),proposal.strongestAlternative);
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(),false);
    const staged=await portfolioDownload(page),retainedProposal=staged.opportunities.find(row=>row.origin?.candidateIndex===1);
    assert.ok(retainedProposal);assert.equal(retainedProposal.evidenceKind,'hypothesis');assert.equal(retainedProposal.status,'explore');
    assert.equal(retainedProposal.origin.returnSha256,createHash('sha256').update(raw).digest('hex'));
    assert.deepEqual(retainedProposal.discovery.sourceReferences,[reference]);assert.equal(staged.focusOpportunityId,focused.id);
    assert.deepEqual(staged.experiments,beforeReturn.experiments,'preparation must not freeze or run a comparison');
    assert.deepEqual(staged.assets,beforeReturn.assets,'a returned proposal is not an acquired instrument');
    const revisedAcceptance=longAcceptance+'\nMEMBER EDIT: preserve this complete draft until explicitly frozen.';
    await page.locator('#portfolio-experiment-acceptance').fill(revisedAcceptance);
    await page.locator('#economic-review [data-discovery-candidate="1"] [data-portfolio-experiment]').click();
    assert.equal(await page.locator('#portfolio-experiment-acceptance').inputValue(),revisedAcceptance,'recapture must preserve the member’s active test draft');
    assert.equal((await portfolioDownload(page)).opportunities.length,staged.opportunities.length,'same returned identity must not create duplicates');
    await page.locator('#portfolio-experiment-acceptance').fill('');await page.locator('#portfolio-experiment-create').click();
    assert.deepEqual((await portfolioDownload(page)).experiments,beforeReturn.experiments,'empty acceptance cannot freeze a purported experiment');
    await page.locator('#portfolio-experiment-acceptance').fill(revisedAcceptance);await page.locator('#portfolio-experiment-create').click();
    const frozen=await portfolioDownload(page),experiment=frozen.experiments.at(-1);
    assert.equal(experiment.opportunityId,retainedProposal.id);assert.equal(experiment.acceptance,revisedAcceptance);
    assert.deepEqual(experiment.opportunitySnapshot.discovery.sourceReferences,[reference]);
    assert.deepEqual(experiment.sourceSnapshot,[reference]);
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(),false,'even explicit freezing does not execute the mission');
    await page.locator('#portfolio-save-device').click();
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),portfolioStorage),frozen);
    await page.locator('#portfolio-experiment-heading-'+experiment.id).scrollIntoViewIfNeeded();
    await capture(page,language,width,'source-discovery-frozen-test');

    let staleReturnStopped=false;
    if(language==='en'&&width===1440){
      await page.evaluate(expected=>{
        const original=crypto.subtle.digest.bind(crypto.subtle);window.sourceDiscoveryOriginalDigest=original;
        crypto.subtle.digest=function(algorithm,payload){
          if(new TextDecoder().decode(payload)===expected){window.sourceDiscoveryDigestHeld=true;return new Promise((resolve,reject)=>{window.releaseSourceDiscoveryDigest=()=>original(algorithm,payload).then(resolve,reject);});}
          return original(algorithm,payload);
        };
      },raw);
      await page.locator('#economic-review [data-discovery-candidate="2"] [data-portfolio-experiment]').click();
      await page.waitForFunction(()=>window.sourceDiscoveryDigestHeld===true);
      await page.locator('#lock').click();await page.locator('#member').waitFor({state:'hidden'});
      await page.evaluate(async()=>{crypto.subtle.digest=window.sourceDiscoveryOriginalDigest;await window.releaseSourceDiscoveryDigest();});
      staleReturnStopped=true;
    }else{await page.locator('#lock').click();await page.locator('#member').waitFor({state:'hidden'});}
    assert.equal(await page.locator('#economic-research-input').inputValue(),'');
    assert.equal(await page.locator('#opportunity-portfolio').textContent(),'');
    assert.equal((await page.locator('#frontier-preview').textContent()).includes(focused.outcome),false);
    await page.locator('[data-connect="token"]').click();await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'economic-workspace');await page.locator('#portfolio-restore').click();await page.locator('#portfolio-import-confirm').click();
    assert.deepEqual(await portfolioDownload(page),frozen,'only explicit restoration recovers saved work; a late return adds nothing');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
    checks.push({kind:'source-discovery-to-experiment',language,viewport:width,sourceCommit:release.source_commit,
      fixture:'Authored source metadata and proposed arrangements in an isolated test wallet; no actual discovery or economic claim',
      releaseAssetsMatched:true,selectedFeedSha256:fixtureRelease.terminal_feed_sha256,sourceBytesSha256:source.primary_sha256,
      exactSelectedSourceRecord:true,uncuratedSourceSupported:true,oldPublicationSeparateFromIntake:true,unavailableMetadataPreserved:true,
      noPrivateContextWithoutFocus:true,focusedContextOnly:true,explicitMorningSourceSelection:true,sourceResearchPreparedOnly:true,
      researchedWorkedExample:true,workedExampleCandidates:3,workedExamplePreservesInput:true,workedExampleNotAdopted:true,workedExampleLateReadStopped,
      completeComparisonBeforeRetention:true,nonFirstCandidateSelected:true,completeAcceptanceCharacters:longAcceptance.length,
      canonicalHypothesisRetained:true,exactReturnIdentity:true,sourceReferencesPreserved:true,memberDraftPreserved:true,
      invalidAcceptanceRefused:true,explicitFreezeOnly:true,noAutomaticExecution:true,dailyFocusPreserved:true,
      explicitSaveRestore:true,lockClearsPrivateWork:true,staleReturnStopped,noExternalDispatch:true});
  } finally { await page.close(); }
}

async function morningJourney(browser,language,width) {
  const page=await browser.newPage({viewport:dimensions(width),reducedMotion:'reduce'});
  const errors=[],unexpected=[];page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{
    const url=new URL(request.url());
    if(request.method()==='POST'||(/^https?:$/u.test(url.protocol)&&url.origin!==new URL(base).origin))unexpected.push(request.url());
  });
  try {
    await page.addInitScript(fakeWallet);
    const response=await page.goto(base+(language==='fr'?'fr.html':''),{waitUntil:'networkidle'});assert.equal(response.status(),200);
    assert.equal(await page.locator('#terminal-today').isVisible(),false);
    const {release,feed}=await terminalRelease(page);
    const editions=await page.evaluate(async()=>({
      terminal:(await import(new URL('frontier-terminal-editorial.mjs',location.href))).terminalEdition,
      economy:(await import(new URL('frontier-economy-editorial.mjs',location.href))).economyEdition
    }));
    const today=page.locator('#terminal-today');
    const openToday=async()=>{
      await destination(page,'frontier-terminal');await page.locator('#terminal-tab-today').click();
      await today.waitFor({state:'visible'});
    };
    const focus=async id=>{
      await page.locator('#morning-focus').selectOption(id);await page.locator('#morning-set-focus').click();
      await page.waitForFunction(value=>document.getElementById('morning-primary-action')?.dataset.opportunityId===value,id);
      await focusedBelowMemberBar(page,'#morning-primary-action');
    };
    await page.locator('[data-connect="token"]').click();
    await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'frontier-terminal');
    await page.waitForFunction(({key,hash})=>document.getElementById('member')?.hidden===false
      &&document.getElementById('terminal-refresh')?.disabled===false
      &&JSON.parse(localStorage.getItem(key)||'null')?.snapshot?.feedSha256===hash,
    {key:economyStorage,hash:release.terminal_feed_sha256});
    assert.equal(await page.locator('#terminal-tab-today').getAttribute('aria-selected'),'true');
    assert.equal(await today.isVisible(),true);assert.equal(await today.getAttribute('role'),'tabpanel');
    assert.equal(await today.getAttribute('aria-labelledby'),'terminal-tab-today');
    assert.equal(await today.getAttribute('data-feed-state'),morningFeedState(feed));
    assert.equal(await today.getAttribute('data-history-state'),'baseline');
    assert.equal(await page.locator('[data-member-view]:visible').count(),1);
    const windowStart=await page.locator('#morning-window-start').getAttribute('datetime');
    const windowEnd=await page.locator('#morning-window-end').getAttribute('datetime');
    assert.ok(Number.isFinite(Date.parse(windowStart))&&Number.isFinite(Date.parse(windowEnd)));
    assert.equal(Date.parse(windowEnd)-Date.parse(windowStart),24*60*60*1000);
    assert.ok(Math.abs(Date.now()-Date.parse(windowEnd))<60*1000,'the brief states its current trailing window');
    assert.equal(await page.locator('#morning-updates [data-event-kind="version-added"]').count(),0,
      'a first browser baseline does not invent a source version observation');
    const sourceURLs=new Set([
      ...feed.records.map(row=>row.url),
      ...editions.terminal.signals.flatMap(row=>[row.source.url,...(row.additionalSources||[]).map(source=>typeof source==='string'?source:source.url)]),
      ...editions.economy.constructions.flatMap(row=>row.sources.map(source=>source.url))
    ].filter(Boolean).map(url=>new URL(url).href));
    const updates=await page.locator('#morning-updates [data-event-kind]').evaluateAll(nodes=>nodes.map(node=>({
      kind:node.dataset.eventKind,identity:node.dataset.sourceId,version:node.dataset.sourceVersion,
      source:node.querySelector('a')?.href,at:node.querySelector('time')?.dateTime
    })));
    for(const update of updates){
      assert.ok(['watch-intake','source-publication'].includes(update.kind),'a new browser shows only dated public intake or publication evidence');
      assert.ok(sourceURLs.has(update.source),'every morning item links an exact released source');
      assert.ok(update.identity);assert.ok(Number.isFinite(Date.parse(update.at)));
      if(update.kind==='watch-intake'){
        const source=feed.records.find(row=>row.url&&new URL(row.url).href===update.source);assert.ok(source);
        if(source.source_version)assert.equal(update.version,source.source_version);
        assert.equal(update.at,source.intake_observed_at,'watch intake uses its own timestamp, not the publication or check time');
      }
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    if(width===390){
      const bar=await page.locator('.mf-bar').boundingBox();
      for(const selector of ['#morning-lead-title','#morning-primary-action']){
        const box=await page.locator(selector).boundingBox();assert.ok(bar&&box);
        assert.ok(box.y>=bar.y+bar.height-1&&box.y+box.height<=dimensions(width).height,
          'Today must show its first opportunity and useful action on mobile arrival: '+selector);
      }
    }
    await capture(page,language,width,'morning-arrival');
    const publicLead=await page.locator('#morning-primary-action').getAttribute('data-opportunity-id');
    assert.ok(editions.economy.constructions.some(row=>row.id===publicLead));
    await page.locator('#morning-open-portfolio').click();
    const initial=await portfolioDownload(page);assert.equal(initial.focusOpportunityId,null);
    assert.equal(initial.opportunities.length,4);assert.equal(initial.experiments.length,0);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),portfolioStorage),null,'examples do not silently become saved personal work');

    // A valid personal ambition can start with only its name and desired outcome.
    // Unanswered private fields must never inherit a different public construction.
    const minimalTitle=language==='fr'?'Rendre mes archives familiales consultables':'Make my family archive searchable';
    const minimalOutcome=language==='fr'
      ?'Retrouver une lettre nommée dans mes archives autorisées en conservant la référence à la page originale. Exemple de navigateur uniquement.'
      :'Find a named letter in my authorized archive while retaining the original page reference. Browser fixture only.';
    await page.locator('#portfolio-new').click();await page.locator('#portfolio-title').fill(minimalTitle);
    await page.locator('#portfolio-outcome').fill(minimalOutcome);await page.locator('#portfolio-opportunity-save').click();
    const withMinimal=await portfolioDownload(page),minimal=withMinimal.opportunities.find(row=>row.title===minimalTitle);assert.ok(minimal);
    assert.equal(minimal.outcome,minimalOutcome);assert.equal(withMinimal.focusOpportunityId,null);
    for(const field of ['constraint','productiveMeans','capturePath','frontierDependency','strongestAlternative','decisiveExperiment','nextPossibility','evidenceNote'])
      assert.equal(minimal[field],'','the minimal fixture intentionally leaves this optional personal field unanswered: '+field);
    assert.deepEqual(minimal.sources,[]);assert.deepEqual(minimal.assetIds,[]);
    await openToday();await focus(minimal.id);
    assert.equal(await page.locator('#morning-lead-title').innerText(),minimalTitle);
    assert.equal(await page.locator('#morning-lead .fm-outcome').innerText(),minimalOutcome);
    assert.equal(await page.locator('#morning-lead').getAttribute('data-construction-id'),null,
      'the personal lead is not identified as an unrelated public construction');
    const placeholder=language==='fr'?'À définir dans la prochaine comparaison.':'Define this in the next comparison.';
    for(const [selector,count]of [['#morning-lead .fm-lead-facts .fm-fact > p',3],
      ['#morning-lead-evidence .fm-fact > p',4],['#morning-means .fm-compound-grid .fm-fact > p',3]]){
      assert.deepEqual(await page.locator(selector).allTextContents(),Array(count).fill(placeholder),
        'optional personal fields remain visibly unanswered rather than borrowing public content: '+selector);
    }
    const privateRegion=(await page.locator('#morning-lead').textContent())+'\n'+(await page.locator('#morning-means .fm-compound-grid').textContent());
    const unrelatedLead=editions.economy.constructions.find(row=>row.id===publicLead);
    for(const field of ['reported','missingMeans','decisiveExperiment','limits','strongestAlternative','capturePath','retainedAsset','successor']){
      const value=typeof unrelatedLead[field]==='string'?unrelatedLead[field]:unrelatedLead[field]?.[language];
      if(value)assert.equal(privateRegion.includes(value),false,'the personal ambition must not inherit the public construction’s '+field);
    }
    assert.equal(await page.locator('#morning-lead .fm-source-links a').count(),0);
    assert.equal(await page.locator('#morning-means [data-asset-id], #morning-means [data-tool-id]').count(),0,
      'an ambition with no linked means must not be assigned an unrelated public instrument');
    assert.equal(await page.locator('#morning-no-linked-means').isVisible(),true);
    assert.equal(await page.locator('#morning-link-means').isVisible(),true,'the member can explicitly add or link suitable means');
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),portfolioStorage),null);
    await page.locator('#morning-clear-focus').click();await focusedBelowMemberBar(page,'#morning-focus');
    assert.equal(await page.locator('#morning-focus').inputValue(),'');

    await openToday();await page.locator('#morning-new-ambition').click();
    assert.equal(await page.locator('#terminal-tab-economies').getAttribute('aria-selected'),'true');
    await page.locator('#economy-builder').waitFor({state:'visible'});
    const privateMarker=`PRIVATE MORNING BROWSER FIXTURE ${language}-${width}`;
    const objective=(language==='fr'?'Rendre une mesure fiable accessible à un laboratoire indépendant.':'Make a reliable measurement accessible to an independent laboratory.')+'\n'+privateMarker;
    const beneficiary=language==='fr'?'Laboratoire indépendant; critères d’acceptation à convenir.':'Independent laboratory; acceptance criteria remain to agree.';
    const obstruction='Browser fixture: compare existing instruments first; keep Δ → Ω and inert <img src=x onerror="window.morningInjected=true">.';
    const signalIds=['proof-preserving-software','stronger-engineering-builders'];
    await page.locator('#economy-objective').fill(objective);await page.locator('#economy-beneficiary').fill(beneficiary);await page.locator('#economy-obstruction').fill(obstruction);
    for(const id of signalIds)await page.locator(`#economy-ingredients input[value="${id}"]`).check();
    await page.locator('#economy-construct').click();await focusedBelowMemberBar(page,'#economy-constructed h3');
    assert.equal(await page.locator('#economy-constructed img').count(),0);assert.equal(await page.evaluate(()=>window.morningInjected),undefined);
    await page.locator('#economy-keep-construction').click();
    const captured=await portfolioDownload(page),custom=captured.opportunities.find(row=>row.outcome.includes(privateMarker));assert.ok(custom);
    assert.equal(custom.outcome,objective+'\n'+(language==='fr'?'Bénéficiaire : ':'Beneficiary: ')+beneficiary);
    assert.ok(custom.constraint.includes(obstruction));assert.equal(custom.evidenceKind,'hypothesis');
    for(const id of signalIds)assert.ok(custom.sources.includes(editions.terminal.signals.find(row=>row.id===id).source.url));
    assert.equal(captured.focusOpportunityId,null,'capturing a possibility does not choose a personal focus');
    assert.equal(captured.experiments.length,0);assert.equal(await page.evaluate(key=>localStorage.getItem(key),portfolioStorage),null);
    await openToday();await page.locator('#morning-focus').selectOption(custom.id);
    assert.equal(await page.locator('#morning-primary-action').getAttribute('data-opportunity-id'),publicLead,'selection alone does not commit a focus');
    await page.locator('#terminal-refresh').click();await page.waitForFunction(()=>document.getElementById('terminal-refresh')?.disabled===false);
    assert.equal(await page.locator('#morning-focus').inputValue(),custom.id,'a public source refresh preserves the uncommitted focus choice');
    assert.equal(await page.locator('#morning-primary-action').getAttribute('data-opportunity-id'),publicLead);
    await focus(custom.id);
    assert.equal(await page.locator('#morning-lead-title').innerText(),custom.title);
    assert.ok((await page.locator('#morning-lead .fm-outcome').innerText()).includes(privateMarker));
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),portfolioStorage),null,'setting focus remains session-only until explicit persistence');
    const morningDownload=page.waitForEvent('download');await page.locator('#morning-export').click();
    const morningFile=await morningDownload;assert.match(morningFile.suggestedFilename(),/^FRONTIER-OMEGA-morning-\d{4}-\d{2}-\d{2}\.md$/u);
    const morningText=await readFile(await morningFile.path(),'utf8');
    assert.ok(morningText.includes(custom.id));assert.ok(morningText.includes(custom.outcome));
    for(const source of custom.sources)assert.ok(morningText.includes(source));
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(),false);
    await capture(page,language,width,'morning-personal-focus');
    await page.locator('#morning-primary-action').click();await focusedBelowMemberBar(page,'#portfolio-experiment-question');
    assert.equal(await page.locator('#portfolio-experiment-opportunity').inputValue(),custom.id);
    const prepared=await portfolioDownload(page);assert.equal(prepared.focusOpportunityId,custom.id);assert.equal(prepared.experiments.length,0,
      'the daily action prepares an editable comparison without freezing a plan or running intelligence');
    let continuedExperiment=null;
    if(language==='en'&&width===1440){
      await page.locator('#portfolio-experiment-acceptance').fill('MORNING BROWSER FIXTURE: freeze the comparison only; no result or capability claim is asserted.');
      await page.locator('#portfolio-experiment-create').click();
      const planned=await portfolioDownload(page);continuedExperiment=planned.experiments.find(row=>row.opportunityId===custom.id);assert.ok(continuedExperiment);
      assert.deepEqual(continuedExperiment.results,[]);
      await openToday();assert.equal(await page.locator('#morning-primary-action').getAttribute('data-experiment-id'),continuedExperiment.id);
      await page.locator('#morning-primary-action').click();await focusedBelowMemberBar(page,'#portfolio-experiment-heading-'+continuedExperiment.id);
      assert.deepEqual(await portfolioDownload(page),planned,'continuation opens the exact frozen comparison without adding a result or changing its charter');
    }

    await openToday();await focus('capacity-genesis');
    const asset=initial.assets.find(row=>row.id==='capacity-genesis-instrument');assert.ok(asset);
    const means=page.locator(`#morning-means [data-asset-id="${asset.id}"]`);await means.waitFor({state:'visible'});
    assert.ok((await means.innerText()).includes(asset.description));assert.ok((await means.innerText()).includes(asset.reuseLimits));
    assert.ok((await means.locator('.fm-asset-state').innerText()).includes(language==='fr'?'Réutilisable publiquement':'Publicly reusable'));
    assert.ok((await means.locator('.fm-asset-state').innerText()).includes(language==='fr'?'Testé dans la portée consignée':'Tested in recorded scope'));
    await page.locator('#morning-asset-'+asset.id).click();await focusedBelowMemberBar(page,'#portfolio-asset-heading-'+asset.id);
    assert.equal(await page.locator('#portfolio-tab-means').getAttribute('aria-selected'),'true');
    const reused=await portfolioDownload(page);assert.deepEqual(reused.assets,initial.assets,'opening a linked public means neither changes it nor asserts ownership');
    assert.equal(reused.focusOpportunityId,'capacity-genesis');
    await capture(page,language,width,'morning-retained-means');
    await openToday();await page.locator('#morning-clear-focus').click();await focusedBelowMemberBar(page,'#morning-focus');
    assert.equal(await page.locator('#morning-focus').inputValue(),'');assert.equal(await page.locator('#morning-clear-focus').count(),0);
    await page.locator('#morning-open-portfolio').click();assert.equal((await portfolioDownload(page)).focusOpportunityId,null);
    await openToday();await focus(custom.id);await page.locator('#morning-open-portfolio').click();
    const saved=await portfolioDownload(page);assert.equal(saved.focusOpportunityId,custom.id);
    assert.equal(saved.experiments.length,continuedExperiment?1:0);
    await page.locator('#portfolio-save-device').click();
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),portfolioStorage),saved);
    assert.equal((await page.locator('#frontier-preview').textContent()).includes(privateMarker),false);
    assert.equal((await page.evaluate(key=>localStorage.getItem(key)||'',economyStorage)).includes(privateMarker),false,
      'private ambition is not copied into public-source history');
    await openToday();await page.locator('#lock').click();await page.locator('#member').waitFor({state:'hidden'});
    assert.equal(await today.textContent(),'');assert.equal(await page.locator('#opportunity-portfolio').textContent(),'');
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),portfolioStorage),saved);
    await page.locator('[data-connect="token"]').click();await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'frontier-terminal');
    await page.waitForFunction(()=>!!document.getElementById('morning-primary-action'));
    assert.equal(await page.locator('#terminal-tab-today').getAttribute('aria-selected'),'true');
    assert.equal((await today.textContent()).includes(privateMarker),false,'locking clears the open personal brief even when an explicit device copy exists');
    await page.locator('#morning-open-portfolio').click();
    const fresh=await portfolioDownload(page);assert.equal(fresh.focusOpportunityId,null);assert.equal(fresh.opportunities.some(row=>row.id===custom.id),false);
    await page.locator('#portfolio-restore').click();await page.locator('#portfolio-import-confirm').click();
    assert.deepEqual(await portfolioDownload(page),saved,'only explicit restore reopens the saved canonical ambition and focus');
    await openToday();assert.equal(await page.locator('#morning-primary-action').getAttribute('data-opportunity-id'),custom.id);
    assert.equal(await page.locator('#morning-focus').inputValue(),custom.id);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    assert.doesNotMatch(await today.innerText(),/\[object Object\]/u);assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
    checks.push({kind:'frontier-morning-ui',language,viewport:width,sourceCommit:release.source_commit,
      provider:'isolated declared test wallet',releaseAssetsMatched:true,defaultToday:true,explicit24HourWindow:true,
      baselineDoesNotInventVersions:true,sourceLinkedUpdates:true,firstActionAboveFold:width===390,
      minimalPersonalAmbitionPreserved:true,blankFocusFieldsDoNotBorrowPublicContent:true,noUnrelatedInstrumentAssigned:true,
      canonicalCustomAmbition:true,captureDoesNotAutoFocus:true,uncommittedChoiceSurvivesRefresh:true,explicitFocus:true,
      focusedComparisonPreparation:true,exactFrozenContinuation:!!continuedExperiment,sourceBoundPrivateBriefDownload:true,
      exactPublicMeansNavigation:true,meansBoundsPreserved:true,clearFocus:true,explicitPersistence:true,
      lockClearsOpenFocus:true,explicitRestore:true,privateFocusExcludedFromSourceHistory:true,noExternalRequests:true,
      fixture:'Authored ambition and navigation only; no new discovery, executed experiment or economic outcome asserted'});
  } finally { await page.close(); }
}

async function economyMissionReturn(page,experiment) {
  const charter=frozenCharter(experiment),charterSha256=fixtureDigest(charter);
  const card=page.locator(`#portfolio-experiments [data-experiment-id="${experiment.id}"]`);
  await card.getByRole('button',{name:'Use my intelligence →',exact:true}).click();
  await page.locator('#goal-text').waitFor({state:'visible'});
  await page.waitForFunction(id=>document.getElementById('goal-text').value.includes(id),experiment.id);
  assert.equal(await page.locator('#frontier-mission-panel').isVisible(),false,'a frozen test only stages a mission before explicit activation');
  const stagedPrompt=await page.locator('#goal-text').inputValue();
  assert.ok(stagedPrompt.includes(experiment.acceptance));
  const editedPrompt=stagedPrompt.replace(experiment.acceptance,'Changed browser fixture acceptance: use a different comparison before drawing any conclusion.');
  assert.notEqual(editedPrompt,stagedPrompt);
  await page.locator('#goal-text').fill(editedPrompt);await page.locator('#goal-submit').click();
  await page.locator('#mission-prompt').waitFor({state:'visible'});
  assert.equal(await page.locator('#mission-prompt').isEditable(),true,'an ordinary mission brief remains editable');
  assert.equal(await page.locator('#mission-experiment-binding-notice').isVisible(),true);
  assert.match(await page.locator('#mission-experiment-binding-notice').innerText(),/edited brief opens an ordinary mission/i);
  await page.locator('#mission-reply').fill('Browser test fixture only. This return follows edited instructions and must remain separate from the original frozen experiment.');
  await page.locator('#mission-import-reply').click();
  await page.waitForFunction(()=>document.getElementById('frontier-mission-panel').dataset.state==='review');
  assert.equal(await page.locator('#mission-experiment-bridge').isVisible(),false);
  assert.equal(await page.locator('#mission-record-experiment').count(),0,'edited instructions cannot return work under the original frozen charter');
  await destination(page,'mv-results');
  if(!await page.locator('#mission-keeper').evaluate(node=>node.open))await page.locator('#mission-keeper > summary').click();
  const unboundDownload=page.waitForEvent('download');await page.locator('#mission-export').click();
  const unbound=JSON.parse(await readFile(await (await unboundDownload).path(),'utf8'));
  assert.equal(unbound.sha256,fixtureDigest(unbound.mission));
  assert.equal(unbound.mission.ambition,editedPrompt);
  assert.equal(Object.hasOwn(unbound.mission.revisions.at(-1),'experiment'),false);
  assert.equal(Object.hasOwn(unbound.mission.reports.at(-1),'experiment'),false);
  assert.equal(Object.hasOwn(unbound.mission.reports.at(-1),'requestId'),false);
  assert.match(unbound.mission.request.requestId,/^[a-f0-9]{64}$/u);
  assert.equal(unbound.mission.request.context.some(value=>value.startsWith('FRONTIER_EXPERIMENT_BINDING ')),false);
  await destination(page,'economic-workspace');
  const afterEditedReturn=(await portfolioDownload(page)).experiments.find(row=>row.id===experiment.id);
  assert.deepEqual(frozenCharter(afterEditedReturn),charter);assert.deepEqual(afterEditedReturn.results,[]);
  await destination(page,'my-frontier');await page.locator('#mission-new').click();
  await page.locator('#frontier-mission-panel').waitFor({state:'hidden'});
  await destination(page,'economic-workspace');await page.locator('#portfolio-tab-experiments').click();
  await card.getByRole('button',{name:'Use my intelligence →',exact:true}).click();
  await page.waitForFunction(value=>document.getElementById('goal-text').value===value,stagedPrompt);
  assert.equal(await page.locator('#goal-text').inputValue(),stagedPrompt,'an unchanged fresh handoff must still retain its exact charter');
  await page.locator('#goal-submit').click();
  await page.locator('#mission-prompt').waitFor({state:'visible'});
  assert.equal(await page.locator('#mission-prompt').isEditable(),false,'a bound assisted brief cannot silently change the frozen instructions');
  assert.equal(await page.locator('#mission-prompt').evaluate(node=>node.readOnly),true);
  assert.equal(await page.locator('#mission-technical').isChecked(),false,'binding alone must not switch the human-readable brief to a technical format');
  const boundBrief=await page.locator('#mission-prompt').inputValue();
  assert.ok(boundBrief.includes(experiment.acceptance));assert.doesNotMatch(boundBrief,/frontier\/mission-route-result-v1|"requestId"/u);
  await page.locator('#mission-prompt').focus();await page.keyboard.type(' changed acceptance');
  assert.equal(await page.locator('#mission-prompt').inputValue(),boundBrief,'typing cannot alter a bound prompt');
  assert.equal(await page.locator('#mission-bound-brief-notice').isVisible(),true);
  await page.locator('#mission-edit-experiment-brief').click();
  await page.locator('#goal-text').waitFor({state:'visible'});
  assert.equal(await page.locator('#goal-text').inputValue(),stagedPrompt);
  await page.locator('#goal-submit').click();await page.locator('#mission-prompt').waitFor({state:'visible'});
  assert.equal(await page.locator('#mission-prompt').isEditable(),true,'explicit ordinary revision detaches the charter even when the submitted words are unchanged');
  assert.equal(await page.locator('#mission-bound-brief-notice').isVisible(),false);
  await page.locator('#mission-reply').fill('Browser test fixture only. Explicit ordinary revision returned this work without the frozen experiment binding.');
  await page.locator('#mission-import-reply').click();
  await page.waitForFunction(()=>document.getElementById('frontier-mission-panel').dataset.state==='review');
  assert.equal(await page.locator('#mission-record-experiment').count(),0);
  await destination(page,'mv-results');
  if(!await page.locator('#mission-keeper').evaluate(node=>node.open))await page.locator('#mission-keeper > summary').click();
  const revisedDownload=page.waitForEvent('download');await page.locator('#mission-export').click();
  const revised=JSON.parse(await readFile(await (await revisedDownload).path(),'utf8'));
  assert.equal(revised.sha256,fixtureDigest(revised.mission));
  assert.equal(revised.mission.ambition,stagedPrompt);
  assert.ok(revised.mission.revisions.some(row=>row.experiment?.charterSha256===charterSha256),'ordinary revision preserves the earlier bound revision in history');
  assert.equal(Object.hasOwn(revised.mission.revisions.at(-1),'experiment'),false);
  assert.equal(Object.hasOwn(revised.mission.reports.at(-1),'experiment'),false);
  assert.equal(Object.hasOwn(revised.mission.reports.at(-1),'requestId'),false);
  assert.equal(revised.mission.request.context.some(value=>value.startsWith('FRONTIER_EXPERIMENT_BINDING ')),false);
  await destination(page,'economic-workspace');
  const afterOrdinaryRevision=(await portfolioDownload(page)).experiments.find(row=>row.id===experiment.id);
  assert.deepEqual(frozenCharter(afterOrdinaryRevision),charter);assert.deepEqual(afterOrdinaryRevision.results,[]);
  await destination(page,'my-frontier');await page.locator('#mission-new').click();
  await page.locator('#frontier-mission-panel').waitFor({state:'hidden'});
  await destination(page,'economic-workspace');await page.locator('#portfolio-tab-experiments').click();
  await card.getByRole('button',{name:'Use my intelligence →',exact:true}).click();
  await page.waitForFunction(value=>document.getElementById('goal-text').value===value,stagedPrompt);
  await page.locator('#goal-submit').click();await page.locator('#mission-prompt').waitFor({state:'visible'});
  assert.equal(await page.locator('#mission-prompt').isEditable(),false);
  assert.equal(await page.locator('#mission-technical').isChecked(),false);
  const reportText='Browser test fixture, not an observed discovery. The proposed arrangement has not established its acceptance criteria. Compare the strongest complete alternative before proceeding.';
  await page.locator('#mission-reply').fill(reportText);await page.locator('#mission-import-reply').click();
  await page.waitForFunction(()=>document.getElementById('frontier-mission-panel').dataset.state==='review');
  const followUpCheckpoint=async()=>{
    await destination(page,'mv-results');
    if(!await page.locator('#mission-keeper').evaluate(node=>node.open))await page.locator('#mission-keeper > summary').click();
    const download=page.waitForEvent('download');await page.locator('#mission-export').click();
    const value=JSON.parse(await readFile(await (await download).path(),'utf8'));
    assert.equal(value.sha256,fixtureDigest(value.mission));return value;
  };
  const beforeFollowUp=await followUpCheckpoint(),priorBoundReport=beforeFollowUp.mission.reports.at(-1);
  assert.equal(priorBoundReport.experiment.charterSha256,charterSha256);
  await destination(page,'my-frontier');assert.equal(await page.locator('#mission-follow-up').inputValue(),'');
  await page.locator('#mission-continue-assisted').click();await page.locator('#mission-prompt').waitFor({state:'visible'});
  assert.equal(await page.locator('#mission-prompt').isEditable(),false,'Continue without new instructions preserves the frozen experiment');
  assert.equal(await page.locator('#mission-technical').isChecked(),false);
  assert.equal(await page.locator('#mission-history-share').isVisible(),true,'a read-only readable brief retains the explicit history control');
  const continued=await followUpCheckpoint();
  assert.equal(continued.mission.revision,beforeFollowUp.mission.revision);
  assert.equal(continued.mission.revisions.at(-1).experiment.charterSha256,charterSha256);
  assert.ok(continued.mission.request.context.some(value=>value.startsWith('FRONTIER_EXPERIMENT_BINDING ')&&value.includes(charterSha256)));
  assert.deepEqual(continued.mission.reports,beforeFollowUp.mission.reports);
  await destination(page,'my-frontier');
  assert.equal(await page.locator('#mission-experiment-follow-up-notice').isVisible(),true);
  const customFollowUp='Browser fixture: replace the acceptance criteria with a different comparison. This custom instruction must open ordinary work outside the frozen experiment.';
  await page.locator('#mission-follow-up').fill(customFollowUp);await page.locator('#mission-follow-up-form button').click();
  await page.waitForFunction(value=>document.getElementById('frontier-mission-panel').dataset.state==='waiting'&&document.getElementById('mission-prompt').value.includes(value),customFollowUp);
  assert.equal(await page.locator('#mission-prompt').isEditable(),true,'a custom follow-up must detach the old frozen instructions');
  assert.equal(await page.locator('#mission-experiment-binding-notice').isVisible(),true);
  await page.locator('#mission-reply').fill('Browser fixture only. This later report answers the custom follow-up and is not an observation under the earlier frozen plan.');
  await page.locator('#mission-import-reply').click();
  await page.waitForFunction(()=>document.getElementById('frontier-mission-panel').dataset.state==='review');
  assert.equal(await page.locator('#mission-record-experiment').count(),0);
  const afterFollowUp=await followUpCheckpoint();
  assert.equal(afterFollowUp.mission.revision,beforeFollowUp.mission.revision+1);
  assert.deepEqual(afterFollowUp.mission.revisions.slice(0,beforeFollowUp.mission.revisions.length),beforeFollowUp.mission.revisions);
  assert.deepEqual(afterFollowUp.mission.reports.slice(0,beforeFollowUp.mission.reports.length),beforeFollowUp.mission.reports);
  assert.equal(fixtureDigest(afterFollowUp.mission.reports.find(row=>row.runId===priorBoundReport.runId)),fixtureDigest(priorBoundReport));
  assert.equal(Object.hasOwn(afterFollowUp.mission.revisions.at(-1),'experiment'),false);
  assert.equal(Object.hasOwn(afterFollowUp.mission.reports.at(-1),'experiment'),false);
  assert.equal(Object.hasOwn(afterFollowUp.mission.reports.at(-1),'requestId'),false);
  assert.equal(afterFollowUp.mission.request.context.some(value=>value.startsWith('FRONTIER_EXPERIMENT_BINDING ')),false);
  await destination(page,'economic-workspace');
  const afterCustomFollowUp=(await portfolioDownload(page)).experiments.find(row=>row.id===experiment.id);
  assert.deepEqual(frozenCharter(afterCustomFollowUp),charter);assert.deepEqual(afterCustomFollowUp.results,[]);
  await destination(page,'my-frontier');await page.locator('#mission-new').click();
  await page.locator('#frontier-mission-panel').waitFor({state:'hidden'});
  await destination(page,'economic-workspace');await page.locator('#portfolio-tab-experiments').click();
  await card.getByRole('button',{name:'Use my intelligence →',exact:true}).click();
  await page.waitForFunction(value=>document.getElementById('goal-text').value===value,stagedPrompt);
  await page.locator('#goal-submit').click();await page.locator('#mission-prompt').waitFor({state:'visible'});
  assert.equal(await page.locator('#mission-prompt').isEditable(),false);
  await page.locator('#mission-reply').fill(reportText);await page.locator('#mission-import-reply').click();
  await page.waitForFunction(()=>document.getElementById('frontier-mission-panel').dataset.state==='review');
  const fileText='Browser fixture only\nFrozen acceptance was not met in this authored transport example.\nNo measured economic or scientific outcome is asserted.\n';
  await page.locator('#mission-deliverable-import').setInputFiles({name:'economy-comparison-fixture.txt',mimeType:'text/plain',buffer:Buffer.from(fileText)});
  await page.waitForFunction(()=>document.getElementById('mission-deliverable-list').textContent.includes('economy-comparison-fixture.txt'));
  await page.locator('#mission-experiment-bridge').waitFor({state:'visible'});
  assert.equal(await page.locator('#mission-experiment-bridge').getAttribute('data-experiment-id'),experiment.id);
  assert.equal(await page.locator('#mission-experiment-bridge').getAttribute('data-charter-sha256'),charterSha256);
  await destination(page,'mv-results');
  if(!await page.locator('#mission-keeper').evaluate(node=>node.open))await page.locator('#mission-keeper > summary').click();
  const pending=page.waitForEvent('download');await page.locator('#mission-export').click();
  const envelope=JSON.parse(await readFile(await (await pending).path(),'utf8'));
  const report=envelope.mission.reports.at(-1);
  assert.equal(envelope.sha256,fixtureDigest(envelope.mission));
  assert.equal(report.experiment.charterSha256,charterSha256);
  assert.equal(report.requestId,envelope.mission.request.requestId);
  assert.match(report.requestId,/^[a-f0-9]{64}$/u);
  await destination(page,'economic-workspace');
  assert.deepEqual((await portfolioDownload(page)).experiments.find(row=>row.id===experiment.id).results,[],
    'a returned mission report cannot silently append an experiment observation');
  await destination(page,'my-frontier');
  await page.locator('#mission-record-experiment').click();
  await page.locator(`#portfolio-result-form-${experiment.id} .fe-return-receipt`).waitFor({state:'visible'});
  await focusedBelowMemberBar(page,`#portfolio-result-${experiment.id}-observation`);
  assert.equal(await page.locator(`#portfolio-result-${experiment.id}-outcome`).inputValue(),'inconclusive');
  assert.ok((await page.locator(`#portfolio-result-${experiment.id}-observation`).inputValue()).includes(reportText));
  assert.deepEqual((await portfolioDownload(page)).experiments.find(row=>row.id===experiment.id).results,[],
    'opening a returned observation still requires explicit member submission');
  return {charterSha256,requestId:report.requestId,reportSha256:fixtureDigest(report),missionSha256:envelope.sha256,
    retainedFile:{name:'economy-comparison-fixture.txt',sha256:createHash('sha256').update(fileText).digest('hex'),bytes:Buffer.byteLength(fileText)}};
}

async function futureEconomyUI(browser,language,width) {
  const page=await browser.newPage({viewport:dimensions(width),reducedMotion:'reduce'});
  const errors=[],unexpected=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{const url=new URL(request.url());if(request.method()==='POST'||(/^https?:$/u.test(url.protocol)&&url.origin!==new URL(base).origin))unexpected.push(request.url());});
  try {
    await page.addInitScript(fakeWallet);
    const response=await page.goto(base+(language==='fr'?'fr.html':''),{waitUntil:'networkidle'});assert.equal(response.status(),200);
    const {release}=await terminalRelease(page);
    const editions=await page.evaluate(async()=>({economy:(await import(new URL('frontier-economy-editorial.mjs',location.href))).economyEdition,
      terminal:(await import(new URL('frontier-terminal-editorial.mjs',location.href))).terminalEdition}));
    const constructions=editions.economy.constructions,selected=constructions.find(row=>row.id==='economy-transferable-software');
    assert.equal(constructions.length,4);assert.ok(selected);
    await page.locator('[data-connect="token"]').click();
    await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'frontier-terminal');
    await page.waitForFunction(()=>document.getElementById('member')?.hidden===false&&document.activeElement?.id==='terminal-title');
    assert.equal(await page.locator('#terminal-tab-today').getAttribute('aria-selected'),'true');
    await page.locator('#terminal-tab-economies').click();
    assert.deepEqual(await page.locator('#economy-cards [data-economy-id]').evaluateAll(nodes=>nodes.map(node=>node.dataset.economyId)),constructions.map(row=>row.id));
    assert.equal(await page.locator('#terminal-count-opportunities').innerText(),String(constructions.length),'the active view count describes its four constructions');
    assert.equal(await page.locator('#terminal-results').isVisible(),false);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    if(width===390){
      const firstCard=page.locator('#economy-cards [data-economy-id]').first();
      const bar=await page.locator('.mf-bar').boundingBox();
      for(const selector of ['strong','.fe-card-action']){
        const box=await firstCard.locator(selector).boundingBox();assert.ok(bar&&box);
        assert.ok(box.y>=bar.y+bar.height-1&&box.y+box.height<=dimensions(width).height,
          'the first construction title and its action must be visible on mobile arrival: '+selector);
      }
    }
    await capture(page,language,width,'future-economies-arrival');
    const belowHeader=async selector=>{
      if(width!==390)return;
      const bar=await page.locator('.mf-bar').boundingBox(),box=await page.locator(selector).boundingBox();
      assert.ok(bar&&box,selector);assert.ok(box.y>=bar.y+bar.height-1,selector+' must clear the sticky header');
      assert.ok(box.y+box.height<=dimensions(width).height,selector+' must be visible after navigation');
    };
    await page.locator(`#economy-cards [data-economy-id="${selected.id}"]`).click();
    assert.equal(await page.locator('#economy-dossier h3').innerText(),selected.title[language]);
    assert.match(await page.locator('#economy-dossier .ft-badge').first().innerText(),language==='fr'?/HYPOTHÈSE/u:/HYPOTHESIS/u);
    assert.equal(await page.locator('#economy-dossier .fe-ingredient').count(),selected.ingredients.length);
    await belowHeader('#economy-back');await belowHeader('#economy-dossier h3');
    if(width===390){
      await page.locator('#economy-back').click();await belowHeader(`#economy-cards [data-economy-id="${selected.id}"]`);
      assert.equal(await page.locator('#economy-dossier').isVisible(),false);
      await page.locator(`#economy-cards [data-economy-id="${selected.id}"]`).click();
      await belowHeader('#economy-back');await belowHeader('#economy-dossier h3');
    }
    assert.doesNotMatch(await page.locator('#terminal-economy').innerText(),/\[object Object\]/u);
    await capture(page,language,width,'future-economy-construction');
    await page.locator('#economy-new').click();
    const objective=(language==='fr'?'Rendre possible une mesure reproductible pour un laboratoire indépendant.':'Make a reproducible measurement possible for an independent laboratory.')
      +'\nBrowser fixture: preserve this exact requested outcome, including the final acceptance boundary after a deliberately long objective; retain Δ → Ω and the literal text <img src=x onerror="window.economyInjected=true">.';
    const beneficiary=language==='fr'?'Laboratoire indépendant; accès aux données et critères à convenir.':'An independent laboratory; data access and acceptance remain to agree.';
    const obstruction='Browser fixture: transport precision and available calibration remain unresolved; a paid service may be the stronger route.';
    const signalIds=['proof-preserving-software','stronger-engineering-builders'];
    await page.locator('#economy-objective').fill(objective);await page.locator('#economy-beneficiary').fill(beneficiary);await page.locator('#economy-obstruction').fill(obstruction);
    for(const id of signalIds)await page.locator(`#economy-ingredients input[value="${id}"]`).check();
    await page.locator('#economy-construct').click();await page.locator('#economy-constructed').waitFor({state:'visible'});
    await focusedBelowMemberBar(page,'#economy-constructed h3');
    await capture(page,language,width,'future-economy-custom-construction');
    assert.equal(await page.locator('#economy-constructed img').count(),0);assert.equal(await page.evaluate(()=>window.economyInjected),undefined);
    await page.locator('#economy-builder-back').click();await focusedBelowMemberBar(page,'#economy-new');
    await page.locator('#economy-new').click();assert.equal(await page.locator('#economy-objective').inputValue(),objective);
    const constructedDownload=page.waitForEvent('download');await page.locator('#economy-download-construction').click();
    const constructed=JSON.parse(await readFile(await (await constructedDownload).path(),'utf8'));
    assert.match(constructed.opportunity.id,/^arrangement-[a-f0-9-]+$/u);
    assert.equal(constructed.opportunity.outcome,objective+'\n'+(language==='fr'?'Bénéficiaire : ':'Beneficiary: ')+beneficiary);
    assert.ok(constructed.opportunity.constraint.includes(obstruction));
    assert.equal(constructed.opportunity.evidenceKind,'hypothesis');
    for(const id of signalIds)assert.ok(constructed.opportunity.sources.includes(editions.terminal.signals.find(row=>row.id===id).source.url));
    await page.locator('#economy-keep-construction').click();await page.locator('#opportunity-portfolio').waitFor({state:'visible'});
    const customPortfolio=await portfolioDownload(page);
    const custom=customPortfolio.opportunities.find(row=>row.id===constructed.opportunity.id);assert.deepEqual(custom,constructed.opportunity);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),portfolioStorage),null,'construction capture must remain explicit session work');
    await destination(page,'frontier-terminal');await page.locator('#terminal-tab-economies').click();
    await page.locator('#economy-new').click();assert.equal(await page.locator('#economy-objective').inputValue(),objective);
    await page.locator('#economy-keep-construction').click();assert.deepEqual(await portfolioDownload(page),customPortfolio,
      'opening the same compiled construction again preserves its identity without creating a duplicate');
    await destination(page,'frontier-terminal');await page.locator('#terminal-tab-economies').click();
    const back=page.locator('#economy-back');if(width===390&&await back.isVisible())await back.click();
    await page.locator(`#economy-cards [data-economy-id="${selected.id}"]`).click();
    await page.locator('#economy-test-top').click();
    await page.locator('#portfolio-panel-experiments').waitFor({state:'visible'});
    await focusedBelowMemberBar(page,'#portfolio-experiment-question');
    assert.equal(await page.locator('#portfolio-experiment-opportunity').inputValue(),selected.id);
    const acceptance='Browser fixture acceptance: compare equal-scope complete routes on held inputs and retain all failures. This authored test does not assert a scientific result.';
    const planDraft={question:(await page.locator('#portfolio-experiment-question').inputValue())+'\nBrowser fixture: preserve this exact question draft.',
      protocol:(await page.locator('#portfolio-experiment-protocol').inputValue())+'\nBrowser fixture: preserve this exact procedure draft.',acceptance,
      alternative:await page.locator('#portfolio-experiment-alternative').inputValue(),costs:await page.locator('#portfolio-experiment-costs').inputValue()};
    for(const [field,value]of Object.entries(planDraft))await page.locator('#portfolio-experiment-'+field).fill(value);
    await page.locator('#portfolio-experiment-opportunity').selectOption(custom.id);
    const otherAcceptance='A separate browser fixture acceptance draft for the custom construction.';
    await page.locator('#portfolio-experiment-acceptance').fill(otherAcceptance);
    await page.locator('#portfolio-experiment-opportunity').selectOption(selected.id);
    for(const [field,value]of Object.entries(planDraft))assert.equal(await page.locator('#portfolio-experiment-'+field).inputValue(),value,'opportunity-specific plan draft: '+field);
    await page.locator('#portfolio-experiment-opportunity').selectOption(custom.id);
    assert.equal(await page.locator('#portfolio-experiment-acceptance').inputValue(),otherAcceptance);
    await page.locator('#portfolio-experiment-opportunity').selectOption(selected.id);
    await page.locator('#portfolio-experiment-create').click();
    const planned=await portfolioDownload(page),experiment=planned.experiments.find(row=>row.opportunityId===selected.id);assert.ok(experiment);
    assert.equal(experiment.acceptance,acceptance);assert.deepEqual(experiment.results,[]);
    assert.equal(experiment.opportunitySnapshot.evidenceKind,'hypothesis');
    assert.equal(experiment.opportunitySnapshot.title,selected.title[language]);
    assert.deepEqual(experiment.sourceSnapshot.map(row=>row.url),experiment.opportunitySnapshot.sources);
    assert.equal(experiment.question,planDraft.question);assert.equal(experiment.protocol,planDraft.protocol);
    const frozenCard=page.locator(`#portfolio-experiments [data-experiment-id="${experiment.id}"]`);
    assert.equal(await frozenCard.locator('h5').innerText(),experiment.opportunitySnapshot.title,'the card uses a concise title rather than the full frozen question');
    const originalPlan=frozenCard.locator('details').first();await originalPlan.locator(':scope > summary').click();
    assert.equal(await originalPlan.locator('.fe-charter-field').first().locator('p').innerText(),experiment.question,'the complete original question remains available without changing the charter');
    await originalPlan.locator(':scope > summary').click();
    const originalCharter=frozenCharter(experiment);
    const missionReturn=language==='en'&&width===1440?await economyMissionReturn(page,experiment):null;
    const resultForm=page.locator(`#portfolio-result-form-${experiment.id}`);
    if(!await resultForm.evaluate(node=>node.open))await resultForm.locator(':scope > summary').click();
    const prefix='#portfolio-result-'+experiment.id;
    assert.equal(await page.locator(prefix+'-outcome').inputValue(),'inconclusive');
    const observation='Browser fixture: the proposed combination did not meet the frozen acceptance criteria. The strongest complete alternative remains to compare under the same permissions.';
    await page.locator(prefix+'-outcome').selectOption('challenged');await page.locator(prefix+'-observation').fill(observation);
    await page.locator(prefix+'-evidence').fill(selected.sources[0].url);
    const costNote='Authored browser workflow only. No model charges, observed operational costs, sales or economic advantage are established.';
    const reuseLimits='Retain the comparison question; repeat a real test before using the arrangement elsewhere.';
    await page.locator(prefix+'-cost').fill(costNote);await page.locator(prefix+'-reuse').fill(reuseLimits);
    await page.locator('#portfolio-tab-means').click();await page.locator('#portfolio-new-asset').click();
    const assetTitle='Browser fixture: retained comparison procedure';
    await page.locator('#portfolio-asset-title').fill(assetTitle);
    await page.locator('#portfolio-asset-description').fill('Authored browser fixture for linking a reusable procedure while preserving an unfinished outcome draft.');
    await page.locator('#portfolio-asset-limits').fill('Fixture only; no observed transfer, qualified capability or acquired right is established.');
    await page.locator(`#portfolio-asset-opportunities input[value="${selected.id}"]`).check();
    await page.locator('#portfolio-asset-save').click();
    const retainedAssetId=await page.locator('#portfolio-assets [data-asset-id]').filter({hasText:assetTitle}).getAttribute('data-asset-id');assert.ok(retainedAssetId);
    await page.locator('#portfolio-tab-experiments').click();
    assert.equal(await page.locator('#portfolio-experiment-opportunity').inputValue(),selected.id);
    if(!await resultForm.evaluate(node=>node.open))await resultForm.locator(':scope > summary').click();
    for(const [field,value]of Object.entries({outcome:'challenged',observation,evidence:selected.sources[0].url,cost:costNote,reuse:reuseLimits}))
      assert.equal(await page.locator(prefix+'-'+field).inputValue(),value,'a linked-asset update preserves the outcome draft: '+field);
    await page.locator(prefix+'-asset').selectOption(retainedAssetId);
    await page.locator(prefix+'-save').click();
    let completed=await portfolioDownload(page);
    const recorded=completed.experiments.find(row=>row.id===experiment.id);
    assert.deepEqual(frozenCharter(recorded),originalCharter,'appending an outcome cannot rewrite the frozen charter');
    assert.equal(recorded.results.length,1);assert.equal(recorded.results[0].outcome,'challenged');assert.equal(recorded.results[0].observation,observation);
    assert.equal(recorded.results[0].costNote,costNote);assert.equal(recorded.results[0].retainedAssetId,retainedAssetId);
    assert.equal(recorded.results[0].retainedAssetSnapshot.title,assetTitle);
    assert.equal(completed.opportunities.find(row=>row.id===selected.id).evidenceKind,'hypothesis','an authored result cannot upgrade the construction evidence');
    if(missionReturn){
      const receipt=recorded.results[0].missionReceipt;assert.ok(receipt);
      for(const key of ['requestId','reportSha256','missionSha256'])assert.equal(receipt[key],missionReturn[key],key);
      assert.equal(receipt.experiment.charterSha256,missionReturn.charterSha256);
      assert.deepEqual(receipt.retainedFiles,[missionReturn.retainedFile]);
      const collision=structuredClone(completed),changed=collision.experiments.find(row=>row.id===experiment.id);
      changed.acceptance+=' Deliberately incompatible imported charter.';changed.results=[];
      await portfolioImport(page,collision,'colliding-experiment-fixture.json');
      await destination(page,'my-frontier');await page.locator('#mission-record-experiment').click();
      await page.waitForFunction(()=>document.getElementById('portfolio-status').textContent.includes('original plan differs'));
      const refused=await portfolioDownload(page);assert.equal(refused.experiments.find(row=>row.id===experiment.id).results.length,0);
      assert.equal(await page.locator('.fe-return-receipt').count(),0,'matching IDs cannot attach a report to a different charter');
      await portfolioImport(page,completed,'restore-original-experiment-fixture.json');
    }
    await page.locator('#portfolio-save-device').click();
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),portfolioStorage),completed);
    await page.locator('#portfolio-tab-experiments').click();
    await page.locator('#portfolio-experiment-opportunity').selectOption(selected.id);
    const scrollForReview=async selector=>page.locator(selector).evaluate(node=>{
      const bar=document.querySelector('.mf-bar')?.getBoundingClientRect().height||0;
      window.scrollTo({top:Math.max(0,scrollY+node.getBoundingClientRect().top-bar-16),behavior:'instant'});
    });
    await scrollForReview(`#portfolio-experiments [data-experiment-id="${experiment.id}"]`);
    await capture(page,language,width,'future-economy-experiment');
    await scrollForReview(`#portfolio-experiments [data-experiment-id="${experiment.id}"] .fe-result`);
    await capture(page,language,width,'future-economy-result');
    await page.locator('#lock').click();await page.locator('#member').waitFor({state:'hidden'});
    assert.equal(await page.locator('#opportunity-portfolio').textContent(),'');
    assert.equal(await page.locator('#economy-objective').inputValue(),'');
    assert.equal(await page.locator('#economy-beneficiary').inputValue(),'');
    assert.equal(await page.locator('#economy-obstruction').inputValue(),'');
    assert.equal(await page.locator('#economy-constructed').textContent(),'');
    assert.equal(await page.locator('#economy-revisit-list').textContent(),'');
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),portfolioStorage),completed,'an explicit saved copy survives locking');
    await page.locator('[data-connect="token"]').click();await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'economic-workspace');
    const fresh=await portfolioDownload(page);assert.equal(fresh.experiments.length,0);assert.equal(fresh.opportunities.some(row=>row.id===custom.id),false);
    await page.locator('#portfolio-restore').click();await page.locator('#portfolio-import-confirm').click();
    assert.deepEqual(await portfolioDownload(page),completed,'the exact saved experiment history returns only after explicit restore');
    await page.locator('#portfolio-tab-experiments').click();
    await page.locator('#portfolio-experiment-opportunity').selectOption(custom.id);
    assert.equal(await page.locator('#portfolio-experiment-acceptance').inputValue(),'','the earlier uncommitted acceptance draft must not survive lock and explicit restore');
    assert.equal(await page.locator('#portfolio-experiments [data-experiment-id]').count(),0,'an unsaved plan draft must not become restored experiment history');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
    checks.push({kind:'future-economy-ui',language,viewport:width,sourceCommit:release.source_commit,
      provider:'isolated declared test wallet',constructionCards:4,explicitFutureEconomiesSelection:true,mobileReturnAndHeaderClearance:width===390,
      firstConstructionActionAboveFold:width===390,activeConstructionCount:true,constructorCompletionFocused:true,constructorBackFocused:true,
      exactCustomObjective:true,sourceBoundComposition:true,canonicalPortfolioCapture:true,stableConstructionIdentity:true,explicitPersistence:true,
      experimentPreparationFocused:true,planDraftsSurviveChooser:true,outcomeDraftSurvivesAssetUpdate:true,
      conciseExperimentTitle:true,fullQuestionPreserved:true,frozenCharterPreserved:true,challengedObservationAppended:true,hypothesisEvidencePreserved:true,
      missionRoundTrip:!!missionReturn,editedHandoffUnbound:!!missionReturn,boundPromptReadOnly:!!missionReturn,
      explicitOrdinaryRevisionUnbound:!!missionReturn,noTextContinueKeepsBinding:!!missionReturn,
      customFollowUpUnbound:!!missionReturn,priorBoundReportPreserved:!!missionReturn,
      missionReceiptHashesMatched:!!missionReturn,collidingCharterRefused:!!missionReturn,
      lockClearsDrafts:true,restoredPortfolioExcludesSessionDrafts:true,explicitRestore:true,noExternalRequests:true,fixture:'Authored browser observations only; no live discovery or economic outcome asserted'});
  } finally { await page.close(); }
}

async function futureEconomySourceVersion(browser) {
  const page=await browser.newPage({viewport:dimensions(1440),reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  try {
    await page.addInitScript(fakeWallet);
    const {release,feed}=await terminalRelease(page);
    const fixtureLabel='BROWSER TEST FIXTURE — NOT A LIVE SOURCE CHANGE: flexible compute, software and reproducibility';
    const baselineAt=new Date(Date.now()-2*60*1000).toISOString(),changedAt=new Date(Date.now()-60*1000).toISOString();
    // The candidate's source assets are verified above. Both comparison rows
    // are authored fixtures, so daily watch selection cannot remove either arm.
    const sourceFixture=(family,revision,checkedAt)=>{
      const version=`${family}v${revision}`,url='https://arxiv.org/abs/'+version;
      const fixtureBytes=Buffer.from(JSON.stringify({fixture:fixtureLabel,url,sourceVersion:version,
        content:'Authored source metadata for browser qualification. No paper version or research finding is asserted.'}));
      const primarySha256=createHash('sha256').update(fixtureBytes).digest('hex');
      return {record:{id:'arxiv:'+version,identity:'arxiv:'+family,source:'arxiv',source_version:version,url,title:fixtureLabel,
        source_published_at:'2026-11-25',source_published_precision:'day',intake_observed_at:baselineAt,
        source_checked_at:checkedAt,source_fetched_at:checkedAt,source_status:'available',metadata_status:'current',
        primary_sha256:primarySha256,stream:'possible-now',decision:'watch'},
      primary:{sourceUrl:url,sha256:primarySha256,bytes:fixtureBytes.length}};
    };
    const families=['2611.34584','2611.34462'];
    const initialRecords=families.map(family=>sourceFixture(family,1,baselineAt).record);
    const [matched]=initialRecords;
    const laterFixtures=families.map(family=>sourceFixture(family,900001,changedAt));
    const primaryFixtures=laterFixtures.map(fixture=>fixture.primary);
    const fixtureFeed=(checked_at,records)=>({schema:'frontier-omega-alpha/terminal-feed-v1',
      source_commit:release.source_commit,workflow_run:release.workflow_run,status:'complete',checked_at,records,
      counts:{available:records.length,held:0,invalid:0,selected:records.length,unavailable:0}});
    const baseline=fixtureFeed(baselineAt,initialRecords);
    const changed=fixtureFeed(changedAt,[...initialRecords.map(row=>({...row,source_checked_at:changedAt})),
      ...laterFixtures.map(fixture=>fixture.record)]);
    const bound=value=>{const raw=Buffer.from(JSON.stringify(value));return {raw,release:{...release,terminal_feed_sha256:createHash('sha256').update(raw).digest('hex')}};};
    const before=bound(baseline),after=bound(changed);let current=before;
    await page.route('**/atlas-release.json',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(current.release)}));
    await page.route('**/frontier-feed.json',route=>route.fulfill({status:200,contentType:'application/json',body:current.raw}));
    await page.goto(base,{waitUntil:'networkidle'});await page.locator('[data-connect="token"]').click();
    await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'frontier-terminal');
    await page.waitForFunction(({key,hash})=>JSON.parse(localStorage.getItem(key)||'null')?.snapshot?.feedSha256===hash,
      {key:economyStorage,hash:before.release.terminal_feed_sha256});
    const initial=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),economyStorage);assert.deepEqual(initial.changes,[]);
    assert.equal(await page.locator('#terminal-today').getAttribute('data-history-state'),'baseline');
    assert.equal(await page.locator('#morning-updates [data-event-kind="version-added"]').count(),0);
    const intake=page.locator(`#morning-updates [data-source-id="arxiv:2611.34584"][data-source-version="${matched.source_version}"]`);
    assert.equal(await intake.count(),1);assert.equal(await intake.getAttribute('data-event-kind'),'watch-intake');
    assert.equal(await intake.locator('time').first().getAttribute('datetime'),baselineAt);
    assert.equal(await intake.locator('[id^="morning-publication-"]').getAttribute('datetime'),matched.source_published_at);
    assert.ok(Date.parse(matched.source_published_at)+24*60*60*1000<Date.parse(await page.locator('#morning-window-start').getAttribute('datetime')),
      'the declared recent-intake fixture uses an older source publication');
    assert.match(await intake.innerText(),/underlying research may be older/i);
    assert.equal(await intake.locator('a').getAttribute('href'),matched.url);
    await page.locator('#terminal-tab-economies').click();
    await page.locator('#economy-cards [data-economy-id="economy-flexible-compute"]').click();
    await page.locator('#economy-develop-top').click();
    await page.locator('#portfolio-set-focus').click();
    const original=await portfolioDownload(page),opportunity=original.opportunities.find(row=>row.id==='economy-flexible-compute');assert.ok(opportunity);
    assert.equal(opportunity.evidenceKind,'hypothesis');assert.equal(original.focusOpportunityId,opportunity.id);
    await destination(page,'frontier-terminal');await page.locator('#terminal-tab-revisit').click();
    assert.equal(await page.locator('#economy-revisit-list [data-revisit-id]').count(),0,'first verified feed establishes a baseline without invented new discoveries');
    current=after;await page.locator('#terminal-refresh').click();
    await page.waitForFunction(({key,hash})=>JSON.parse(localStorage.getItem(key)||'null')?.snapshot?.feedSha256===hash,
      {key:economyStorage,hash:after.release.terminal_feed_sha256});
    const memory=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),economyStorage);
    assert.equal(memory.changes.length,2);assert.ok(memory.changes.every(row=>row.kind==='version-added'));
    assert.equal(memory.snapshot.feedSha256,createHash('sha256').update(current.raw).digest('hex'));
    for(const fixture of primaryFixtures)assert.equal(memory.changes.find(row=>row.sourceUrl===fixture.sourceUrl).after.primarySha256,fixture.sha256);
    const matchedChange=memory.changes.find(row=>row.sourceIdentity==='arxiv:2611.34584');assert.ok(matchedChange);
    const unrelatedChange=memory.changes.find(row=>row.sourceIdentity==='arxiv:2611.34462');assert.ok(unrelatedChange);
    assert.ok(original.opportunities.find(row=>row.id==='capacity-rights').sources.some(url=>/^https:\/\/arxiv\.org\/abs\/2611\.34584(?:v\d+)?$/u.test(url)),
      'the seeded capacity-rights opportunity explicitly shares this source family');
    const matches=page.locator('#economy-revisit-list [data-revisit-id]');
    assert.deepEqual((await matches.evaluateAll(nodes=>nodes.map(node=>node.dataset.revisitId))).sort(),
      ['capacity-rights','economy-flexible-compute'].map(id=>matchedChange.id+':'+id).sort(),
      'only the two explicitly linked opportunities should reopen; matching words do not create relevance');
    assert.equal(await page.locator(`#economy-revisit-list [data-revisit-id^="${unrelatedChange.id}:"]`).count(),0);
    const flexibleMatch=page.locator(`#economy-revisit-list [data-revisit-id="${matchedChange.id}:economy-flexible-compute"]`);
    assert.ok((await flexibleMatch.innerText()).includes(fixtureLabel));
    assert.equal(await flexibleMatch.locator('a').getAttribute('href'),primaryFixtures[0].sourceUrl);
    await page.locator('#terminal-tab-today').click();
    assert.equal(await page.locator('#terminal-today').getAttribute('data-history-state'),'retained');
    const versions=page.locator('#morning-updates [data-event-kind="version-added"]');assert.equal(await versions.count(),2);
    for(const change of memory.changes){
      const card=page.locator(`#morning-updates [data-event-kind="version-added"][data-source-id="${change.sourceIdentity}"][data-source-version="${change.sourceVersion}"]`);
      assert.equal(await card.count(),1);assert.equal(await card.locator('a').getAttribute('href'),change.sourceUrl);
      assert.equal(await card.locator('time').first().getAttribute('datetime'),change.observedAt);
      assert.ok((await card.innerText()).includes(fixtureLabel));
    }
    assert.equal(await page.locator('#morning-reopen [data-opportunity-id]').count(),1);
    assert.equal(await page.locator('#morning-reopen [data-opportunity-id]').getAttribute('data-opportunity-id'),opportunity.id);
    assert.equal(await page.locator('#morning-reopen a').getAttribute('href'),primaryFixtures[0].sourceUrl);
    await page.locator('#morning-open-portfolio').click();assert.deepEqual(await portfolioDownload(page),original,
      'source activity does not append a personal reassessment or alter evidence until the member acts');
    await destination(page,'frontier-terminal');await page.locator('#terminal-tab-today').click();
    await page.locator('#morning-reassess').click();
    const reviewed=await portfolioDownload(page),newSignals=reviewed.signals.filter(row=>!original.signals.some(prior=>prior.id===row.id));
    assert.equal(newSignals.length,1);assert.deepEqual(newSignals[0].opportunityIds,['economy-flexible-compute']);
    assert.deepEqual(reviewed.opportunities,original.opportunities,'source metadata must not silently edit an opportunity or its evidence');
    assert.deepEqual(await page.locator('#opportunity-portfolio [data-reopen-id]').evaluateAll(nodes=>nodes.map(node=>node.dataset.reopenId)),['economy-flexible-compute']);
    await destination(page,'frontier-terminal');await page.locator('#terminal-tab-revisit').click();
    await flexibleMatch.getByRole('button',{name:'Mark source reviewed',exact:true}).click();
    assert.equal(await page.locator('#economy-revisit-list [data-revisit-id]').count(),0);
    const acknowledged=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),economyStorage);
    assert.ok(acknowledged.changes.find(row=>row.id===matchedChange.id).acknowledgedAt);
    assert.equal(acknowledged.changes.find(row=>row.sourceIdentity==='arxiv:2611.34462').acknowledgedAt,null);
    const download=page.waitForEvent('download');await page.locator('#economy-export-watch').click();
    assert.deepEqual(JSON.parse(await readFile(await (await download).path(),'utf8')),acknowledged);
    await page.locator('#terminal-refresh').click();await page.waitForFunction(()=>document.getElementById('terminal-refresh').disabled===false);
    assert.equal(await page.locator('#economy-revisit-list [data-revisit-id]').count(),0,'refreshing identical fixture bytes must not resurrect an acknowledged change');
    assert.deepEqual(errors,[]);
    checks.push({kind:'future-economy-source-version-fixture',viewport:1440,sourceCommit:release.source_commit,
      fixture:'Declared isolated synthetic metadata versions; not live publications or discoveries',fixtureLabel,
      stagedSourceFamiliesPresent:families.filter(family=>feed.records.some(row=>row.identity==='arxiv:'+family)),
      baselineFeedSha256:before.release.terminal_feed_sha256,changedFeedSha256:after.release.terminal_feed_sha256,primaryFixtures,
      realFixtureBytesHashBound:true,firstSnapshotIsBaseline:true,versionChanges:2,exactFamilyMatches:2,
      morningIntakeAndPublicationSeparated:true,morningExactVersionEvents:true,morningExplicitPersonalReassessment:true,
      explicitSharedSourceTargets:['capacity-rights','economy-flexible-compute'],
      unrelatedSameWordsRejected:true,canonicalOpportunityScope:true,opportunityEvidenceUnchanged:true,
      explicitAcknowledgmentRemovesMatch:true,acknowledgmentSurvivesRefresh:true,sourceHistoryExport:true});
  } finally { await page.close(); }
}

async function foundryJourney(page, language, width) {
  const french = language === 'fr';
  const nav = page.locator('.mf-destinations a[href="#my-intelligence"]');
  await nav.press('Enter');
  assert.equal(await nav.getAttribute('aria-current'), 'page');
  assert.equal(await page.locator(':focus').getAttribute('id'), 'my-intelligence-title');
  assert.equal(await page.locator('[data-member-view]:visible').count(), 1);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await capture(page, language, width, 'my-intelligence');
  const online = page.request;
  const release = await (await online.get(base + 'atlas-release.json')).json();
  const zip = await (await online.get(base + 'frontier-foundry-1.0.0.zip')).body();
  assert.equal(createHash('sha256').update(zip).digest('hex'), release.foundry_sha256['frontier-foundry-1.0.0.zip']);
  assert.equal(release.foundry_sha256['frontier-foundry-1.0.0.zip'], '6306d7adf5841cedfff40cf0b8fd3aa5d77b42d8b3108717a48c81f3946e08cb');
  const studyZip = await (await online.get(base + 'frontier-foundry-1.1.0.zip')).body();
  assert.equal(createHash('sha256').update(studyZip).digest('hex'), release.foundry_sha256['frontier-foundry-1.1.0.zip']);
  const inventorZip = await (await online.get(base + 'frontier-inventor-1.0.0.zip')).body();
  assert.equal(createHash('sha256').update(inventorZip).digest('hex'), release.foundry_sha256['frontier-inventor-1.0.0.zip']);
  const learningZip = await (await online.get(base + 'frontier-learning-1.0.0.zip')).body();
  assert.equal(createHash('sha256').update(learningZip).digest('hex'), release.foundry_sha256['frontier-learning-1.0.0.zip']);
  const activationZip = await (await online.get(base + 'frontier-activation-1.0.0.zip')).body();
  assert.equal(createHash('sha256').update(activationZip).digest('hex'), release.foundry_sha256['frontier-activation-1.0.0.zip']);
  const amplificationZip = await (await online.get(base + 'frontier-activation-1.1.0.zip')).body();
  assert.equal(createHash('sha256').update(amplificationZip).digest('hex'), release.foundry_sha256['frontier-activation-1.1.0.zip']);
  assert.equal(release.foundry_sha256['frontier-activation-1.1.0.zip'],
    '158aa880e2a282915f011ff8c4786ec0641b6d5da82178a9e131d0c64a17499c');
  const substrateZip = await (await online.get(base + 'frontier-activation-1.2.0.zip')).body();
  assert.equal(createHash('sha256').update(substrateZip).digest('hex'), release.foundry_sha256['frontier-activation-1.2.0.zip']);
  assert.equal(release.foundry_sha256['frontier-activation-1.2.0.zip'],
    'f4bc4141d5c86c251b04a9a2d129b65ab610242e5422755161e4882bb35cda06');
  const liberationZip = await (await online.get(base + 'frontier-activation-1.3.0.zip')).body();
  assert.equal(createHash('sha256').update(liberationZip).digest('hex'), release.foundry_sha256['frontier-activation-1.3.0.zip']);
  assert.equal(release.foundry_sha256['frontier-activation-1.3.0.zip'],
    'c73a4f0f261a2be986bf6315bd7ce6102167ccad929d9c44bc31701a1386ff1f');
  assert.equal(release.foundry_sha256['frontier-activation-1.4.0.zip'],
    '075e28dae9c58c3b856eaad57faaf9ffe189cae925954211266dcef95ac9335e');
  const cascadeStudies = {};
  for (const name of ['cascade-results.json', 'cascade-fresh-domain.json']) {
    const response = await online.get(base + name);
    assert.ok(response.ok());
    const raw = await response.body();
    assert.equal(createHash('sha256').update(raw).digest('hex'), release.foundry_sha256[name]);
    cascadeStudies[name] = JSON.parse(raw);
  }
  const factoryResponse = await online.get(base + 'factory-results.json');
  assert.ok(factoryResponse.ok());
  const factoryRaw = await factoryResponse.body();
  assert.equal(createHash('sha256').update(factoryRaw).digest('hex'), release.foundry_sha256['factory-results.json']);
  const factoryResults = JSON.parse(factoryRaw).summary;
  const example = await page.locator('#foundry-public-data').evaluate(node => JSON.parse(node.content.textContent));
  const context = page.context();
  await context.setOffline(true);
  try {
    await page.locator('#foundry-sample').click();
    await page.waitForFunction(() => document.getElementById('foundry-comparison').textContent.includes('6/6'));
    assert.deepEqual(JSON.parse(await page.locator('#foundry-output').textContent()), {bytes:327680,ordered:true});
    const exportButton = page.locator('#foundry-retain');
    assert.equal(await exportButton.isEnabled(), false);
    await page.locator('#foundry-export-consent').check();
    const downloaded = page.waitForEvent('download');
    await exportButton.click();
    const original = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'));
    const altered = structuredClone(original);
    altered.asset.candidate.outputs.bytes = 1;
    const open = page.locator('#foundry-open');
    await open.setInputFiles(content('altered.json', altered));
    await page.waitForFunction(lang => document.getElementById('foundry-status').textContent.includes(
      lang === 'fr' ? 'changé' : 'changed'), language);
    await open.setInputFiles(content('retained.json', original));
    await page.waitForFunction(lang => document.getElementById('foundry-comparison').textContent.toLowerCase().includes(
      lang === 'fr' ? 'intégrité' : 'integrity'), language);
    assert.equal(await page.locator('#foundry-run').isEnabled(), false);
    await page.locator('#foundry-cases').setInputFiles(content('original-cases.json', example.suite));
    await page.waitForFunction(() => document.getElementById('foundry-comparison').textContent.includes('6/6'));
    await page.locator('#foundry-inputs').fill('{"start":0,"end":31}');
    await page.locator('#foundry-run').click();
    assert.deepEqual(JSON.parse(await page.locator('#foundry-output').textContent()), {bytes:32,ordered:true});
    await page.locator('#foundry-clear').click();
    assert.equal(await page.locator('#foundry-output').textContent(), '');

    await destination(page, 'mv-tools');
    assert.equal(await page.locator('#foundry-inventor a[download]').count(), 1);
    const items = page.locator('#foundry-library-items li');
    assert.equal(await items.count(), 1);
    const picker = page.locator('#foundry-library-files');
    await picker.setInputFiles([content('original.json', original), content('invalid.json', altered)]);
    await page.waitForFunction(lang => document.getElementById('foundry-library-status').textContent.includes(
      lang === 'fr' ? 'changé' : 'changed'), language);
    assert.equal(await items.count(), 1);
    const libraryDownload = page.waitForEvent('download');
    await items.first().locator('button').nth(1).click();
    assert.deepEqual(JSON.parse(await readFile(await (await libraryDownload).path(), 'utf8')), original);
    await items.first().locator('button').nth(2).click();
    assert.equal(await items.count(), 0);
    await picker.setInputFiles(content('original.json', original));
    await items.first().locator('button').first().click();
    await page.locator('#foundry-verification').waitFor({state:'visible'});
    assert.equal(await page.locator('#foundry-run').isEnabled(), false);
    await page.locator('#foundry-clear').click();

    await page.locator('#foundry-mission summary').click();
    for (const [id,value] of Object.entries({objective:french ? 'Compter les minutes' : 'Count elapsed minutes',
      rule:'Return elapsed = finish - start.', fields:'start:integer, finish:integer', outputs:'elapsed:integer',
      alternative:'Integer subtraction', acceptance:'Exact result from the authorized clock readings'})) {
      await page.locator('#foundry-' + id).fill(value);
    }
    await page.locator('#foundry-freeze').click();
    await page.locator('#foundry-handoff').waitFor({state:'visible'});
    const prompt = await page.locator('#foundry-prompt').inputValue();
    assert.ok(prompt.includes('Exact result from the authorized clock readings'));
    assert.equal(await page.locator('#foundry-copy').isEnabled(), false);
    const allowed = {name:'Elapsed',inputs:['start','finish'],outputs:{elapsed:{op:'sub',args:[{field:'finish'},{field:'start'}]}}};
    await page.locator('#foundry-response').fill(JSON.stringify({...allowed, instructions:'untrusted code'}));
    await page.locator('#foundry-candidate').click();
    assert.equal(await page.locator('#foundry-verification').isVisible(), false);
    await page.locator('#foundry-response').fill(JSON.stringify(allowed));
    await page.locator('#foundry-candidate').click();
    await page.locator('#foundry-verification').waitFor({state:'visible'});
    const exported = page.waitForEvent('download');
    await page.locator('#foundry-project').click();
    const file = await readFile(await (await exported).path(), 'utf8');
    const result = await page.evaluate(raw => globalThis.HarnessEngine.importProject(raw), file);
    assert.equal(result.artifactProvenance.verification, 'UNKNOWN');
    assert.deepEqual(result.instrumentSpec.inputs, ['start','finish']);
    await page.locator('#foundry-response').fill('');
    await page.locator('#foundry-candidate-file').setInputFiles(content('native-project.json', result));
    await page.waitForFunction(() => {
      const reply = document.getElementById('foundry-response').value;
      return reply && JSON.parse(reply).name === 'Elapsed' && !document.getElementById('foundry-cases').disabled;
    });
    const hash = await page.locator('#foundry-mission-hash').textContent();
    await page.locator('#foundry-cases').setInputFiles(content('cases.json', {schema:'frontier/foundry-cases-v1',
      mission_sha256:hash,reference:'Browser qualification fixture, direct integer arithmetic',
      cases:[{input:{start:10,finish:13},expected:{elapsed:3}}]}));
    await page.waitForFunction(() => document.getElementById('foundry-comparison').textContent.includes('1/1'));
    await capture(page, language, width, 'foundry-verified');

    const fixture = await page.evaluate(async ({example, original}) => {
      const here = path => new URL(path, document.baseURI).href;
      const {registerStudy, evaluateStudy} = await import(here('foundry-study.mjs'));
      const {fingerprint} = await import(here('outcome-receipt.mjs'));
      const task = {...example.task, objective:'Reject ranges that are not singletons', outputs:{single:'boolean'}};
      const candidate = {name:'Single byte', inputs:['start','end'],
        outputs:{single:{op:'eq',args:[{field:'start'},{field:'end'}]}}};
      const cases = {...example.suite, mission_sha256:await fingerprint(task), reference:'Independent browser test fixture',
        cases:[{input:{start:3,end:4},expected:{single:false}},{input:{start:7,end:7},expected:{single:true}}]};
      const plan = await registerStudy({task,hypothesis:'Fixture study',model:'local-fixture',output_tokens:128},
        original, example.suite, candidate, cases);
      const good = {status:'SEALED',candidate,elapsed_ns:100,usage:null,reason:null,bindings_used:[]};
      const fail = {...good,status:'NO_CANDIDATE',reason:'FORMULA_REJECTED',candidate:null};
      return {cases, bundle:await evaluateStudy(plan,cases,{direct:fail,ordinary:good,retained:good})};
    }, {example, original});
    await destination(page, 'mv-results');
    const inventor = page.locator('#foundry-inventor-comparison');
    await inventor.locator('summary').press('Enter');
    assert.equal(await inventor.locator('tbody tr').count() >= 3, true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.locator('#foundry-inventor-open').setInputFiles(content('run.json', {
      schema:'frontier/inventor-run-v1', model:'Local inventor fixture', status:'SEALED', events:[{}],
    }));
    await page.waitForFunction(() => document.getElementById('foundry-inventor-local').textContent.includes('Local inventor fixture'));
    const learning = page.locator('#foundry-gains');
    await learning.locator('summary').press('Enter');
    assert.equal(await learning.locator('tbody tr').count(), 2);
    await page.locator('#foundry-learning-open').setInputFiles(content('learning-status.json', {
      schema:'frontier/learning-status-v1', scope:'public-actions-pages', state:'IDLE', observed_at:1795514400,
      observed:71, candidate_sha256:'a'.repeat(64), admitted_sha256:null,
      stages:[{stage:'learn',state:'COMPLETE',result:{state:'CANDIDATE'}}],
    }));
    await page.waitForFunction(() => document.getElementById('foundry-learning-status').textContent.includes('aaaaaaaaaaaa'));
    assert.equal(await page.locator('#foundry-learning-steps li').count(), 1);
    await page.locator('#foundry-activation-open').setInputFiles(content('activation-status.json', {
      schema:'frontier/activation-run-v1', authority:{scope:'public-readonly-research'}, objective:'learning-replay',
      state:'COMPLETE', journal:[{stage:'construct',state:'SEALED'}],
    }));
    await page.locator('#foundry-activation-steps li').waitFor();
    assert.equal(await page.locator('#foundry-activation-steps li').count(), 1);
    const amplification = page.locator('#foundry-amplification-results');
    assert.equal(await amplification.locator('tbody tr').count(), 3);
    await amplification.locator('summary').press('Enter');
    await page.locator('#foundry-amplification-replay').press('Enter');
    const displayed = await page.locator('#foundry-amplification-replay-status').textContent();
    assert.match(displayed, /256.*e045, e072/);
    await destination(page, 'mv-tools');
    await page.locator('a[href="#foundry-substrate-results"]').press('Enter');
    assert.equal(await page.locator('a[href="#mv-results"]').first().getAttribute('aria-current'), 'page');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'foundry-substrate-title');
    await page.locator('#foundry-substrate-results summary').press('Enter');
    await page.locator('#foundry-substrate-replay').press('Enter');
    assert.match(await page.locator('#foundry-substrate-replay-status').textContent(),
      /(?:Covariance-sensitive|Dépend de la covariance).*5817.*175–267 s.*paper:T8:L98/);
    await destination(page, 'mv-tools');
    await page.locator('a[href="#foundry-liberation-results"]').press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'foundry-liberation-title');
    await page.locator('#foundry-liberation-results summary').press('Enter');
    assert.deepEqual(await page.locator('#foundry-liberation-results tr td:nth-child(2)').allTextContents(),
      ['96 / 106', '93 / 106', '93 / 106', '94 / 106']);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await destination(page, 'mv-tools');
    await page.locator('a[href="#foundry-cascade-results"]').press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'foundry-cascade-title');
    const headingIsClear = await page.locator('#foundry-cascade-title').evaluate(heading =>
      heading.getBoundingClientRect().top >= document.querySelector('.mf-bar').getBoundingClientRect().bottom);
    assert.ok(headingIsClear, 'Cascade heading must clear the sticky member navigation');
    const cascade = page.getByRole('region', {name:'Activation 1.4 · Cascade'});
    assert.match(await cascade.innerText(), /11.*16|16.*11/);
    const {observed} = cascadeStudies['cascade-fresh-domain.json'];
    assert.ok((await cascade.innerText()).includes(`${observed.matches_published}/${observed.seasons_compared}`));
    for (const filename of Object.keys(cascadeStudies)) {
      assert.equal(await cascade.locator(`a[href="${filename}"][download]`).isVisible(), true);
    }
    await cascade.locator('summary').press('Enter');
    const {composition} = cascadeStudies['cascade-results.json'].summary;
    const cells = await cascade.getByRole('cell').allTextContents();
    assert.deepEqual(cells, ['direct','ordinary','typed','conventional','withdrawn'].map(arm =>
      `${composition[arm]} / ${composition.jobs}`));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await capture(page, language, width, 'cascade');
    await destination(page, 'mv-tools');
    await page.locator('a[href="#foundry-factory-results"]').press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'foundry-factory-title');
    const factoryHeadingIsClear = await page.locator('#foundry-factory-title').evaluate(heading =>
      heading.getBoundingClientRect().top >= document.querySelector('.mf-bar').getBoundingClientRect().bottom);
    assert.ok(factoryHeadingIsClear, 'Activation 1.5 heading must clear the sticky member navigation');
    const factory = page.getByRole('region', {name:french
      ? 'Activation 1.5 · Atelier d’intelligence productive' : 'Activation 1.5 · Productive Intelligence Factory'});
    const documented = [
      ['prusa_offer', '2026-09-29', 'Prusa HT Hotend · CORE One L'],
      ['bambu_software', '2026-11-24', 'Bambu Studio · H2D'],
    ];
    for (const [claim, date, title] of documented) {
      const row = factoryResults.industry[claim];
      const task = factory.getByRole('article', {name:title});
      const finding = task.locator(`[data-factory-claim="${claim}"]`);
      assert.equal(await finding.getAttribute('data-verdict'), row.verdict);
      assert.equal(await finding.locator('time').getAttribute('datetime'), row.first_verified_by);
      assert.equal(await finding.locator('time').innerText(), date);
      const witness = task.getByRole('link');
      assert.equal(await witness.getAttribute('href'), row.source_url);
      assert.equal(await witness.isVisible(), true);
    }
    const machine = factory.locator('[data-factory-claim="bambu_machine"]');
    assert.equal(await machine.getAttribute('data-verdict'), factoryResults.industry.bambu_machine.verdict);
    assert.match(await machine.innerText(), french ? /Abstention sur le fonctionnement/ : /Abstain on machine operation/);
    assert.equal(await machine.locator('time').count(), 0);
    for (const [domain, fields] of Object.entries({
      hurricane:['cases','shared_origin','physical_agreement'],
      transit:['blind_products','detected_timings','fresh_events','physical_matches','april_b_offset_days'],
    })) {
      for (const field of fields) {
        const value = String(factoryResults[domain][field]);
        assert.equal(await factory.locator(`[data-factory-field="${domain}.${field}"]`).innerText(),
          french ? value.replace('.', ',') : value);
      }
    }
    const forecast = factory.locator('[data-factory-claim="forecast"]');
    assert.equal(await forecast.getAttribute('data-verdict'), 'ABSTAIN');
    assert.match(await forecast.innerText(), french ? /Abstention sur les nouvelles prévisions/ : /Abstain on new forecasts/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await capture(page, language, width, 'factory');
    await factory.locator('summary').press('Enter');
    assert.match(await factory.locator('pre').innerText(), /evidence_truth\.py --case prusa_offer --case bambu_software --case bambu_machine\s+python3 verify_factory\.py/);
    assert.equal(await factory.locator('pre').isVisible(), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    const contextFile = {schema:'frontier/amplification-v1', objective:'Local measurement fixture',
      binding:{model:'Local model fixture', arm:'amplified'}, state:'DEVELOPMENT_PASS',
      attempts:[{number:1,scores:{accepted:2,cases:2}}]};
    await page.locator('#foundry-amplification-open').setInputFiles(content('amplification-status.json', {...contextFile,
      attempts:[{number:1,scores:{accepted:3,cases:2}}]}));
    await page.waitForFunction(() => document.getElementById('foundry-amplification-status').textContent.includes('amplification-status.json'));
    assert.equal(await amplification.locator('ol li').count(), 0);
    await page.locator('#foundry-amplification-open').setInputFiles(content('amplification-status.json', contextFile));
    await page.waitForFunction(() => document.getElementById('foundry-amplification-status').textContent.includes('Local measurement fixture'));
    assert.equal(await amplification.locator('ol li').count(), 1);
    await page.locator('#foundry-study-reopen summary').click();
    await page.locator('#foundry-study-report').setInputFiles(content('report.json', fixture.bundle));
    const studyCases = page.locator('#foundry-study-cases');
    await studyCases.setInputFiles(content('changed-cases.json', {...fixture.cases, reference:'Changed reference'}));
    await page.locator('#foundry-study-check').click();
    await page.waitForFunction(lang => document.getElementById('foundry-study-status').textContent.includes(
      lang === 'fr' ? 'diffère' : 'differ'), language);
    assert.equal(await page.locator('#foundry-study-outcomes').isVisible(), false);
    await studyCases.setInputFiles(content('cases.json', fixture.cases));
    await page.locator('#foundry-study-check').click();
    const comparison = page.locator('#foundry-study-outcomes');
    await comparison.waitFor({state:'visible'});
    assert.equal(await comparison.locator('dd').count(), 4);
    assert.match(await comparison.locator('dd').last().textContent(), /2\/2/);
    await capture(page, language, width, 'successor-study');
    await comparison.locator('button').last().click();
    await page.locator('#foundry-verification').waitFor({state:'visible'});
    assert.match(await page.locator('#foundry-comparison').textContent(), /2\/2/);
  } finally { await context.setOffline(false); }
  await destination(page, 'mv-tools');
  await page.locator('a[href="#foundry-cascade-results"]').press('Enter');
  const [cascadeDownload] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#foundry-cascade-results a[href="frontier-activation-1.4.0.zip"][download]').press('Enter')
  ]);
  assert.equal(cascadeDownload.suggestedFilename(), 'frontier-activation-1.4.0.zip');
  assert.equal(createHash('sha256').update(await readFile(await cascadeDownload.path())).digest('hex'),
    release.foundry_sha256['frontier-activation-1.4.0.zip']);
  await destination(page, 'mv-tools');
  await page.locator('a[href="#foundry-factory-results"]').press('Enter');
  for (const name of ['frontier-activation-1.5.0.zip', 'factory-results.json']) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator(`#foundry-factory-results a[href="${name}"][download]`).press('Enter')
    ]);
    assert.equal(download.suggestedFilename(), name);
    assert.equal(createHash('sha256').update(await readFile(await download.path())).digest('hex'), release.foundry_sha256[name]);
  }
}

async function destination(page, name) {
  const destinationId = name === 'mv-earlier' ? 'my-intelligence' : name;
  const nav = page.locator(`.mf-destinations a[href="#${destinationId}"]`);
  await nav.press('Enter');
  if (name === 'mv-earlier') await page.locator('#my-intelligence a[href="#mv-earlier"]').press('Enter');
  assert.equal(await nav.getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('[data-member-view]:visible').count(), 1);
  assert.equal(await page.locator(`#${name}`).isVisible(), true);
}

async function ambitionInput(page) {
  if (!await page.locator('#my-frontier').isVisible()) await destination(page, 'my-frontier');
  const input = page.locator('#goal-text');
  if (!await input.isVisible()) await page.locator('#mission-revise').click();
  await input.waitFor({state:'visible'});
  return input;
}

async function connectionDiscoveryJourney(tool, language, width, offline = false) {
  const sourceHash = 'd39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410';
  const readMW = async id => {
    const value = (await tool.locator(id).textContent()).replace(/\s/g, '');
    return Number(language === 'fr' ? value.replace(',', '.') : value.replace(/,/g, ''));
  };
  const construct = () => tool.locator('#construct-button').click();
  const details = async () => JSON.parse(await tool.locator('#construction-details').textContent());
  const verify = async () => {
    await tool.locator('#verify-construction').click();
    await tool.waitForFunction(() => ['success', 'error'].includes(document.getElementById('construction-verification').dataset.state));
    assert.equal(await tool.locator('#construction-verification').getAttribute('data-state'), 'success',
      await tool.locator('#construction-verification').textContent());
    assert.equal(await tool.locator('#download-construction').isEnabled(), true);
  };
  const retained = async () => {
    const pending = tool.waitForEvent('download');
    await tool.locator('#download-construction').click();
    const download = await pending;
    assert.equal(download.suggestedFilename(), 'CONNECTION-DISCOVERY-construction.json');
    return JSON.parse(await readFile(await download.path(), 'utf8'));
  };
  await tool.waitForFunction(() => !document.getElementById('construct-button').disabled);
  assert.equal(await tool.locator('html').getAttribute('lang'), language);
  assert.equal(await tool.locator('.locale').getAttribute('href'), 'connection-discovery' + (language === 'fr' ? '' : '-fr') + '.html');
  assert.equal(await tool.locator('.brand').getAttribute('href'), language === 'fr' ? '../fr.html#access' : '../index.html#access');
  assert.match(await tool.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content'), /connect-src 'none'/);
  assert.equal(await tool.locator('.hero-art img').evaluate(async image => { await image.decode(); return image.naturalWidth > 0; }), true);
  assert.equal(await tool.locator('#download-instrument').isVisible(), !offline);
  assert.equal(await tool.locator('#target-request').inputValue(), '1000');
  assert.equal(await tool.locator('#allow-switch').isChecked(), false);
  assert.equal(await tool.locator('#allow-relocate').isChecked(), false);
  await tool.keyboard.press('Tab');
  assert.equal(await tool.locator(':focus').getAttribute('href'), '#main');
  await tool.keyboard.press('Enter');
  assert.equal(await tool.locator(':focus').getAttribute('id'), 'main');

  await construct();
  assert.equal(await readMW('#result-target'), 1000);
  assert.equal(await readMW('#result-helper'), 156.09);
  const original = await details();
  assert.equal(original.construction.mode, 'original');
  assert.ok(Math.abs(original.construction.helper_mw - 156.09235028815195) < 1e-7);
  assert.equal(await tool.locator('#download-construction').isDisabled(), true);
  await tool.locator('#allow-switch').check();
  assert.equal(await tool.locator('#construction').isVisible(), false);
  await construct();
  assert.equal((await details()).construction.mode, 'switch-63');
  assert.equal(await readMW('#result-helper'), 0);
  const judgment = 'Browser qualification: retain this alternative <img src=x onerror="window.__connectionInjected=1"> until an authorized model changes the decision.';
  await tool.locator('input[name="judgment"][value="pursue"]').check();
  await tool.locator('#judgment-reason').fill(judgment);
  await verify();
  const switched = await retained();
  assert.equal(switched.schema, 'frontier/connection-construction/v1');
  assert.equal(switched.language, language);
  assert.deepEqual(switched.request, {target_mw:1000, allowed_modes:['original', 'switch-63']});
  assert.equal(switched.construction.mode, 'switch-63');
  assert.equal(switched.verification.status, 'verified-dc-research');
  assert.equal(switched.verification.target_mw, 1000);
  assert.equal(switched.verification.helper_mw, 0);
  assert.equal(switched.evidence.source_sha256, sourceHash);
  assert.equal(switched.evidence.offer_sha256, switched.verification.offer_sha256);
  assert.deepEqual(switched.judgment, {decision:'pursue', reason:judgment});
  assert.equal(await tool.locator('img[src="x"]').count(), 0);
  assert.equal(await tool.evaluate(() => window.__connectionInjected), undefined);

  // A source hash can finish after the member changes their request. The late
  // result must not restore a stale export or replace the new request's state.
  await tool.evaluate(() => {
    const prototype = Object.getPrototypeOf(crypto.subtle);
    window.connectionNativeDigest = prototype.digest;
    window.connectionDigestCount = 0;
    window.connectionHoldDigest = true;
    prototype.digest = function(...args) {
      const run = () => window.connectionNativeDigest.apply(this, args).then(value => {
        window.connectionDigestCount++; return value;
      });
      if (!window.connectionHoldDigest) return run();
      window.connectionHoldDigest = false;
      return new Promise((resolve, reject) => { window.connectionReleaseDigest = () => run().then(resolve, reject); });
    };
  });
  try {
    await tool.locator('#verify-construction').click();
    await tool.waitForFunction(() => typeof window.connectionReleaseDigest === 'function');
    await tool.locator('#target-request').fill('1150');
    assert.equal(await tool.locator('#download-construction').isDisabled(), true);
    await tool.evaluate(() => window.connectionReleaseDigest());
    await tool.waitForFunction(() => window.connectionDigestCount === 2);
    await tool.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
    assert.equal(await tool.locator('#construction').isVisible(), false);
    assert.equal(await tool.locator('#download-construction').isDisabled(), true);
    assert.equal(await tool.locator('#construction-details').textContent(), '');
  } finally {
    await tool.evaluate(() => {
      Object.getPrototypeOf(crypto.subtle).digest = window.connectionNativeDigest;
      delete window.connectionNativeDigest; delete window.connectionDigestCount;
      delete window.connectionHoldDigest; delete window.connectionReleaseDigest;
    });
  }
  await tool.locator('#allow-switch').uncheck();
  await construct();
  assert.equal((await details()).status, 'no-offered-construction');
  assert.equal(await tool.locator('#construction').isVisible(), false);
  await tool.locator('#allow-switch').check();
  await construct();
  assert.equal((await details()).construction.mode, 'switch-63');
  assert.equal(await readMW('#result-target'), 1150);
  assert.equal(await readMW('#result-helper'), 0);

  // A failed verification cannot leave the preceding construction downloadable.
  await tool.evaluate(() => {
    const prototype = Object.getPrototypeOf(crypto.subtle);
    window.connectionNativeDigest = prototype.digest;
    prototype.digest = () => Promise.reject(new Error('Declared browser fixture: digest unavailable'));
  });
  try {
    await tool.locator('#verify-construction').click();
    await tool.waitForFunction(() => document.getElementById('construction-verification').dataset.state === 'error');
    assert.equal(await tool.locator('#download-construction').isDisabled(), true);
    assert.equal(await tool.locator('#verify-construction').isEnabled(), true);
  } finally {
    await tool.evaluate(() => {
      Object.getPrototypeOf(crypto.subtle).digest = window.connectionNativeDigest;
      delete window.connectionNativeDigest;
    });
  }
  await verify();
  assert.equal((await details()).verification.target_mw, 1150);
  await tool.locator('[data-request="1250"]').click();
  assert.equal(await tool.locator('#target-request').inputValue(), '1250');
  assert.equal(await tool.locator(':focus').getAttribute('id'), 'target-request');
  await construct();
  assert.equal((await details()).status, 'no-offered-construction');
  assert.equal(await tool.locator('#construction').isVisible(), false);
  await tool.locator('#allow-relocate').check();
  await construct();
  assert.equal((await details()).construction.mode, 'relocate-20');
  await verify();
  const relocated = await retained();
  assert.equal(relocated.request.target_mw, 1250);
  assert.deepEqual(relocated.request.allowed_modes, ['original', 'switch-63', 'relocate-20']);
  assert.equal(relocated.construction.mode, 'relocate-20');
  assert.equal(relocated.construction.target_bus, '20');
  assert.ok(Math.abs(relocated.verification.target_mw - 1250) < 1e-7);
  for (const invalid of ['', '-1']) {
    await tool.locator('#target-request').fill(invalid);
    assert.equal(await tool.locator('#construction').isVisible(), false);
    assert.equal(await tool.locator('#download-construction').isDisabled(), true);
    assert.equal(await tool.locator('#target-request').evaluate(input => input.checkValidity()), false);
  }
  await tool.locator('[data-request="1000"]').click();
  await construct(); await verify();
  await tool.locator('#verify-topology').click();
  await tool.waitForFunction(() => ['success', 'error'].includes(document.getElementById('topology-status').dataset.state));
  assert.equal(await tool.locator('#topology-status').getAttribute('data-state'), 'success', await tool.locator('#topology-status').textContent());
  const topology = JSON.parse(await tool.locator('#topology-details').textContent());
  assert.equal(topology.source_sha256, sourceHash);
  assert.deepEqual(Object.keys(topology.dc), ['single', 'pair', 'relocation', 'switched']);
  assert.deepEqual(Object.keys(topology.ac.original), ['single', 'pair', 'single_pf095', 'pair_pf095']);
  assert.deepEqual(Object.keys(topology.ac.switched), ['single', 'single_pf095']);
  assert.ok(Math.abs(topology.dc.switched.targetMW - 1178.8923811960165) < 1e-7);
  assert.ok(Math.abs(topology.ac.switched.single.targetMW - 1151.0221937061228) < 1e-6);
  assert.ok(Math.abs(topology.ac.switched.single_pf095.targetMW - 1102.8426191302008) < 1e-6);
  const briefPending = tool.waitForEvent('download');
  await tool.locator('#download-next-brief').click();
  const brief = await briefPending;
  assert.equal(brief.suggestedFilename(), language === 'fr' ? 'CONNECTION-DISCOVERY-prochain-mandat.txt' : 'CONNECTION-DISCOVERY-next-discovery.txt');
  const briefText = await readFile(await brief.path(), 'utf8');
  assert.ok(briefText.includes(sourceHash));
  assert.ok(briefText.includes('"physics_replayed": true'));
  assert.ok(briefText.includes('Browser qualification: retain this alternative'));
  await tool.locator('#construction').scrollIntoViewIfNeeded();
  await capture(tool, language, width, offline ? 'connection-discovery-offline' : 'connection-discovery-result');
  assert.equal(await tool.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  checks.push({kind:'connection-discovery-ui',language,width,offline,originalCompanionMW:156.09235028815195,
    explicitSwitch:true,relocationPermission:true,requestBoundExports:true,judgmentRetained:true,
    staleAsyncCompletionRejected:true,verificationFailureClosed:true,blankAndNegativeInvalidate:true,
    dcCertificates:4,acWitnesses:6,sourceHash,bilingualLinks:true,keyboard:true});
}

async function connectionDiscoveryArchive(tool, language, width, release, requireRelease = true) {
  const pending = tool.waitForEvent('download');
  await tool.locator('#download-instrument').click();
  const download = await pending;
  assert.equal(download.suggestedFilename(), 'CONNECTION-DISCOVERY.zip');
  const archivePath = await download.path();
  const raw = await readFile(archivePath);
  const sha256 = createHash('sha256').update(raw).digest('hex');
  const releasedHash = release?.economic_lab_sha256?.['economic-lab/CONNECTION-DISCOVERY.zip'];
  if (requireRelease) assert.match(releasedHash ?? '', /^[0-9a-f]{64}$/);
  if (releasedHash) assert.equal(sha256, releasedHash, 'The downloaded instrument must match the source-bound release ledger');
  const directory = await mkdtemp(join(tmpdir(), 'frontier-connection-'));
  try {
    const {stdout} = await executeFile('python3', ['-c', String.raw`
import hashlib, json, pathlib, stat, sys, zipfile
archive_path, destination = sys.argv[1:]
prefix = 'CONNECTION-DISCOVERY/'
root = pathlib.Path(destination)
with zipfile.ZipFile(archive_path) as archive:
    names = archive.namelist()
    assert len(names) == len(set(names)), 'Duplicate archive entries'
    assert archive.testzip() is None, 'Archive CRC mismatch'
    manifest = json.loads(archive.read(prefix + 'MANIFEST.json'))
    assert manifest['schema'] == 'frontier/connection-instrument-manifest/v1'
    assert set(names) == {prefix + 'MANIFEST.json'} | {prefix + name for name in manifest['files']}
    for info in archive.infolist():
        name = info.filename
        path = pathlib.PurePosixPath(name)
        assert name.startswith(prefix) and not path.is_absolute() and '..' not in path.parts and '\\' not in name
        assert not stat.S_ISLNK(info.external_attr >> 16), 'Symbolic links are not instrument payloads'
        payload = archive.read(info)
        if name != prefix + 'MANIFEST.json':
            record = manifest['files'][name.removeprefix(prefix)]
            assert len(payload) == record['bytes'], name
            assert hashlib.sha256(payload).hexdigest() == record['sha256'], name
        target = root.joinpath(*path.parts)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(payload)
print(json.dumps({'files': len(manifest['files']), 'manifest': manifest['schema']}))
`, archivePath, directory], {maxBuffer:1024 * 1024});
    const extracted = JSON.parse(stdout);
    const context = await tool.context().browser().newContext({viewport:dimensions(width),acceptDownloads:true,offline:true,reducedMotion:'reduce'});
    const offline = await context.newPage();
    const errors = [], network = [];
    offline.on('pageerror', error => errors.push(error.message));
    offline.on('request', request => { if (/^https?:/u.test(request.url())) network.push(request.url()); });
    try {
      const rootPath = join(directory, 'CONNECTION-DISCOVERY');
      await offline.goto(pathToFileURL(join(rootPath, 'START-HERE.html')).href);
      await offline.locator(`a[href$="connection-discovery${language === 'fr' ? '-fr' : ''}.html"]`).click();
      assert.equal(await offline.evaluate(() => location.protocol), 'file:');
      await connectionDiscoveryJourney(offline, language, width, true);
      assert.deepEqual(errors, []);
      assert.deepEqual(network, [], 'The extracted instrument must execute with no network requests');
      checks.push({kind:'connection-discovery-package',language,width,sha256,releaseHashChecked:Boolean(releasedHash),
        archiveCRC:true,payloadManifest:true,payloadFiles:extracted.files,extractedUIExecuted:true,networkRequests:network.length});
    } finally { await context.close(); }
  } finally { await rm(directory, {recursive:true,force:true}); }
}

async function connectionDiscoveryOnly(browser) {
  // Targeted diagnostics are also usable before the complete Atlas has staged.
  // Only the default full suite requires the source-matched release ledger.
  for (const language of ['en','fr']) for (const width of [1440,390]) {
    const context = await browser.newContext({viewport:dimensions(width),acceptDownloads:true,reducedMotion:'reduce'});
    const tool = await context.newPage(), errors = [], outside = [];
    const origin = new URL(base).origin;
    tool.on('pageerror', error => errors.push(error.message));
    await tool.route('**/*', route => {
      const url = new URL(route.request().url());
      if (!['http:','https:'].includes(url.protocol) || url.origin === origin) return route.continue();
      outside.push(url.href); return route.abort();
    });
    try {
      const response = await tool.goto(base + 'economic-lab/connection-discovery' + (language === 'fr' ? '-fr' : '') + '.html');
      assert.equal(response.status(), 200);
      await connectionDiscoveryJourney(tool, language, width);
      if (width === (language === 'fr' ? 390 : 1440)) {
        const ledger = await tool.request.get(base + 'atlas-release.json');
        const release = ledger.ok() ? await ledger.json() : null;
        await connectionDiscoveryArchive(tool, language, width, release, false);
      }
      assert.deepEqual(errors, []); assert.deepEqual(outside, []);
    } finally { await context.close(); }
  }
}


async function economicLab(page, language, width) {
  const lab = page.locator('#economic-discovery-lab');
  // Legacy live revisions do not have the lab; every staged new release does.
  const release = await (await page.request.get(base + 'atlas-release.json')).json();
  if (!release.economic_lab_sha256) { assert.equal(await lab.count(),0); return; }
  assert.equal(await lab.isVisible(),false);
  await page.locator('#economic-lab-entry').click();
  assert.equal(await lab.isVisible(),true);
  assert.equal(await page.locator('#my-frontier').isVisible(),false);
  assert.equal(await page.locator(':focus').getAttribute('id'),'economic-lab-title');
  assert.equal(await page.locator('#possibility-shifts #economic-discovery-lab').count(),0);
  const suffix=language==='fr'?'-fr':'';
  const links=[['economic-asset-factory','asset-factory'+suffix+'.html'],['economic-capital-release','capital-release'+suffix+'.html'],['economic-capacity-genesis','capacity-genesis'+suffix+'.html'],['economic-connection-discovery','connection-discovery'+suffix+'.html']];
  for(const [id,name] of links) {
    const link=page.locator('#'+id);
    assert.equal(await link.getAttribute('href'),'economic-lab/'+name);
    const contrast=await link.evaluate(node=>{
      const style=getComputedStyle(node);
      const luminance=color=>{const channels=color.match(/[\d.]+/g).slice(0,3).map(v=>Number(v)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);return channels[0]*0.2126+channels[1]*0.7152+channels[2]*0.0722;};
      const text=luminance(style.color);
      const backgrounds=style.backgroundImage.match(/rgba?\([^)]*\)/g)||[style.backgroundColor];
      return Math.min(...backgrounds.map(color=>{const background=luminance(color);return (Math.max(text,background)+0.05)/(Math.min(text,background)+0.05);}));
    });
    assert.ok(contrast>=4.5,`${id} text contrast ${contrast.toFixed(2)} is below 4.5:1`);
  }
  // Exercise the actual linked pages, without leaving the member session.
  const allowed=new URL(base).origin;
  for (const [id,name] of links) {
    // The member page uses browser.newPage(), whose owned context cannot accept
    // another page. A fresh context also keeps its test wallet and clock out of
    // these independently usable public applications.
    const toolContext=await page.context().browser().newContext({viewport:dimensions(width),acceptDownloads:true});
    const tool=await toolContext.newPage();
    const errors=[],outside=[];
    tool.on('pageerror',e=>errors.push(e.message));
    await tool.route('**/*',route=>{const url=new URL(route.request().url());if(!['http:','https:'].includes(url.protocol)||url.origin===allowed)return route.continue();outside.push(url.href);return route.abort();});
    try{
      const response=await tool.goto(base+'economic-lab/'+name);
      assert.equal(response.status(),200);
      await tool.setViewportSize(dimensions(width));
      assert.equal(await tool.locator('html').getAttribute('lang'),language);
      if(id==='economic-asset-factory'){
        await tool.locator('#geometry svg').waitFor();
        assert.equal(await tool.locator('#finish-day').textContent(),'5');
        await tool.locator('#expand-capacity').click();
        assert.equal(await tool.locator('#finish-day').textContent(),'3');
        assert.equal(await tool.locator('#on-time').textContent(),'3 / 3');
        const downloadPromise=tool.waitForEvent('download');await tool.locator('#export-design-app').click();
        const download=await downloadPromise;assert.match(download.suggestedFilename(),/\.html$/i);
      }else if(id==='economic-capital-release'){
        await tool.locator('#run-example').click();
        await tool.locator('#result').waitFor({state:'visible'});
        assert.equal(await tool.locator('#initial').textContent(),'54');
        assert.equal(await tool.locator('#greedy').textContent(),'43');
        assert.equal(await tool.locator('#candidate').textContent(),'40');
        assert.match(await tool.locator('#proof').textContent(),/192/);
        const dp=tool.waitForEvent('download');await tool.locator('#save-result').click();
        const d=await dp;const receipt=JSON.parse(await readFile(await d.path(),'utf8'));
        assert.equal(receipt.proof.minimum,40);
        const option=receipt.output.successor.single_machine_outage_options[0];
        await tool.locator('#machine').selectOption(String(option.unavailable));
        assert.equal(await tool.locator('#save-option').isDisabled(),false);
        // An incomplete new request must not leave the preceding result usable.
        await tool.locator('#run-own').click();
        assert.equal(await tool.locator('#result').isVisible(),false);
        assert.equal(await tool.locator('#save-result').isDisabled(),true);
        assert.equal(await tool.locator('#save-option').isDisabled(),true);
        // Independently authored new input, not another copy of Behnke46.
        await tool.locator('#instance').setInputFiles({name:'fresh.fjs',mimeType:'text/plain',buffer:Buffer.from('2 2 2.0\n1 2 1 2 2 2\n1 2 1 2 2 2')});
        await tool.locator('#schedule').setInputFiles({name:'fresh.sched',mimeType:'text/plain',buffer:Buffer.from('makespan 4\n0 0 0 0 2\n1 0 1 2 4')});
        await tool.locator('#run-own').click();
        await tool.waitForFunction(()=>document.getElementById('candidate').textContent==='1');
        assert.equal(await tool.locator('#initial').textContent(),'2');
        assert.equal(await tool.locator('#released').textContent(),'1');
        assert.match(await tool.locator('#proof').textContent(),language==='fr'?/Aucun certificat/:/No independent/);
        // Malformed duplicate operation must clear old results.
        await tool.locator('#schedule').setInputFiles({name:'bad.sched',mimeType:'text/plain',buffer:Buffer.from('makespan 4\n0 0 0 0 2\n0 0 1 2 4')});
        await tool.locator('#run-own').click();
        await tool.waitForFunction(()=>/Duplicate schedule operation/.test(document.getElementById('status').textContent));
        assert.equal(await tool.locator('#result').isVisible(),false);
      }else if(id==='economic-connection-discovery'){
        await connectionDiscoveryJourney(tool,language,width);
        if(width===(language==='fr'?390:1440)) await connectionDiscoveryArchive(tool,language,width,release);
      }else{
        const readMW=async id=>{const value=(await tool.locator(id).textContent()).replace(/\s/g,'');return Number(language==='fr'?value.replace(',','.'):value.replace(/,/g,''));};
        assert.equal(await readMW('#target-mw'),774.04);
        assert.equal(await readMW('#helper-mw'),0);
        assert.equal(await tool.locator('#save-opportunity').isDisabled(),true);
        assert.equal(await tool.locator('#network circle').count()>165,true);
        await tool.locator('#mode-pair').click();
        assert.equal(await readMW('#target-mw'),1062.83);
        assert.equal(await readMW('#helper-mw'),206.56);
        assert.equal(await tool.locator('#mode-pair').getAttribute('aria-pressed'),'true');
        await tool.locator('#test-dependency').click();
        assert.match(await tool.locator('#dependency-status').textContent(),/288[.,]80/);
        await tool.locator('#mode-relocation').click();
        assert.equal(await readMW('#target-mw'),1319.11);
        assert.equal(await readMW('#helper-mw'),0);
        await tool.locator('#mode-pair').click();
        await tool.locator('#verify-discovery').click();
        const verified=language==='fr'?/Vérification réussie/:/Verification passed/;
        assert.match(await tool.locator('#verification-status').textContent(),verified);
        assert.equal(await tool.locator('#save-opportunity').isDisabled(),true);
        await tool.locator('#verify-ac').click();
        assert.match(await tool.locator('#ac-status').textContent(),verified);
        assert.equal(await tool.locator('#save-opportunity').isDisabled(),false);
        await tool.locator('#experiment-title').scrollIntoViewIfNeeded();
        await capture(tool,language,width,id+'-result');
        await tool.locator('input[name="judgment"][value="pursue"]').check();
        const judgment='Qualification fixture: investigate representative conditions.';
        await tool.locator('#judgment-reason').fill(judgment);
        const opportunityPromise=tool.waitForEvent('download');
        await tool.locator('#save-opportunity').click();
        const opportunity=await opportunityPromise;
        assert.equal(opportunity.suggestedFilename(),'CAPACITY-GENESIS-opportunity.json');
        const retained=JSON.parse(await readFile(await opportunity.path(),'utf8'));
        assert.equal(retained.schema,'frontier/retained-opportunity/v1');
        assert.equal(retained.language,language);
        assert.equal(retained.selection.judgment,'pursue');
        assert.equal(retained.selection.reason,judgment);
        assert.equal(retained.evidence.source.sha256,'d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410');
        assert.deepEqual(Object.keys(retained.verification.dc),['single','pair','relocation']);
        assert.deepEqual(Object.keys(retained.verification.ac),['single','pair','single_pf095','pair_pf095']);
        assert.ok(Math.abs(retained.verification.dc.pair.targetMW-1062.8345508124764)<1e-7);
        const briefPromise=tool.waitForEvent('download');
        await tool.locator('#save-next-brief').click();
        const brief=await briefPromise;
        assert.equal(brief.suggestedFilename(),language==='fr'?'CAPACITY-GENESIS-prochain-mandat.txt':'CAPACITY-GENESIS-next-discovery.txt');
        assert.match(await readFile(await brief.path(),'utf8'),/d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410/);
      }
      const layout=await tool.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,
        overflowing:[...document.querySelectorAll('body *')].filter(node=>{const r=node.getBoundingClientRect();return r.width&&r.right>document.documentElement.clientWidth+1;})
          .slice(0,10).map(node=>({tag:node.tagName,id:node.id,className:node.getAttribute('class'),right:Math.round(node.getBoundingClientRect().right)}))}));
      await capture(tool,language,width,id);
      assert.ok(layout.scroll<=layout.width+1,`${name} ${language} ${width}: ${JSON.stringify(layout)}`);
      assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
    }finally{await toolContext.close();}
  }
  await capture(page,language,width,'economic-discovery-lab');
  await page.locator('#economic-discovery-lab a[href="#my-frontier"]').click();
  assert.equal(await page.locator('#my-frontier').isVisible(),true);
  checks.push({kind:'economic-discovery-lab',language,width,assetFactory:true,capitalRelease:true,capacityGenesis:true,connectionDiscovery:true,dcAndAcWitnesses:true,retainedJudgment:true,localFiles:true,downloads:true,noOutsideNetwork:true});
}

async function memberWorkbench(page, language) {
  const workbench = page.locator('#member-value');
  assert.equal(await workbench.isVisible(), true);
  assert.match(await page.locator('.mf-brand').innerText(), /Member First Ω/i);
  assert.equal(await page.locator('.mf-verified').isVisible(), true);
  assert.match(await page.locator('.mf-disclosure').innerText(), /public/);
  assert.deepEqual(await page.locator('.mv-nav a').evaluateAll(nodes => nodes.map(node => node.getAttribute('href'))),
    ['#economic-workspace', '#frontier-terminal', '#my-frontier', '#my-intelligence', '#mv-tools', '#mv-results']);
  await destination(page, 'mv-earlier');
  assert.equal(await page.locator(':focus').getAttribute('id'), 'mv-earlier-title');
  const featured = page.locator('#mf-edition');
  await featured.waitFor({state:'visible'});
  assert.equal(await featured.locator('dl dt').count(), 5);
  assert.equal(await featured.locator('details').evaluate(node => node.open), false);
  const openDecision = featured.locator('[data-mv-open]');
  const id = (await openDecision.getAttribute('href')).slice(1);
  const target = page.locator(`[id=${JSON.stringify(id)}]`);
  const filter = page.locator('#mv-query');
  const count = await page.locator('[data-mv-record]').count();
  assert.ok(count >= 8);
  await filter.fill('SQLite');
  assert.ok((await page.locator('[data-mv-record]:visible').count()) > 0);
  assert.ok((await page.locator('[data-mv-record]:visible').count()) < count);
  await filter.fill('');
  await page.locator('#mv-filters summary').click();
  await page.locator('#mv-action').selectOption('ABSTAIN');
  assert.equal(await page.locator('[data-mv-record]:visible').count(), 1);
  await openDecision.click();
  assert.equal(await target.locator('details').evaluate(node => node.open), true);
  assert.equal(await page.locator('#mv-action').inputValue(), '');
  await page.locator('#mv-order').selectOption('newest');
  const timestamps = await page.locator('[data-mv-record]').evaluateAll(nodes => nodes.map(n => n.dataset.observed));
  assert.deepEqual(timestamps, [...timestamps].sort().reverse());
  const memberData = await (await page.request.get(base + 'member-value.json')).json();
  assert.equal(await featured.getAttribute('data-edition-run'), memberData.member_first.edition.member_run);
  const expected = new Map(memberData.briefs.map(row => [row.id, row.review_sha256]));
  const rendered = await page.locator('[data-mv-record]').evaluateAll(nodes => nodes.map(
    card => [card.id.slice('decision-'.length), card.querySelector('[data-review]').dataset.review]));
  assert.equal(rendered.length, expected.size);
  assert.ok(rendered.every(([id, digest]) => digest === expected.get(id) && /^[a-f0-9]{64}$/.test(digest)));
  const catalogueResponse = await page.request.get(base + 'decision-editions/index.json');
  assert.equal(catalogueResponse.status(), 200);
  const catalogue = await catalogueResponse.json();
  await destination(page, 'mv-tools');
  const archiveBox = page.locator('#edition-history');
  await archiveBox.locator('summary').click();
  for (const edition of catalogue.editions) {
    const download = page.waitForEvent('download');
    await archiveBox.locator(`a[download][href$="/${edition.run}.tar.zst"]`).click();
    const raw = await readFile(await (await download).path());
    assert.equal(raw.length, edition.archive_bytes);
    assert.equal(createHash('sha256').update(raw).digest('hex'), edition.archive_sha256);
  }
  assert.ok(await archiveBox.locator('a[download][href$="/verify.py"]').isVisible());
  await archiveBox.locator('summary').click();
  for (const key of ['endpoint', 'archive']) {
    const tool = page.locator('#tool-' + key);
    if (!await tool.locator('.mf-instructions').evaluate(el => el.open)) {
      await tool.locator('.mf-instructions summary').click();
    }
    assert.ok(await tool.locator('.mf-instructions pre').isVisible());
    const download = page.waitForEvent('download');
    await tool.locator('a[download]').click();
    const artifact = await readFile(await (await download).path());
    assert.equal(createHash('sha256').update(artifact).digest('hex'), memberData.capabilities[key].sha256);
    await tool.locator('.mf-instructions summary').click();
  }
  return memberData;
}

async function matchGoal(page, goal, record, action) {
  const input = await ambitionInput(page);
  await input.fill(goal);
  await input.press('Enter');
  const result = page.locator('#goal-result');
  assert.equal(await result.isVisible(), Boolean(record));
  if (record) assert.equal(await result.getAttribute('data-record'), record);
  if (action) assert.equal(await result.getAttribute('data-action'), action);
}

function content(name, item) {
  return {name, mimeType:'application/json', buffer:Buffer.from(JSON.stringify(item))};
}

async function ownerConnectionJourney(page, language, width) {
  const ambition = 'Capture the exponential of AI progrees.';
  const externalRequests = [];
  const origin = new URL(base).origin;
  const observe = request => {
    const url = new URL(request.url());
    if (request.method() === 'POST' || (/^https?:$/u.test(url.protocol) && url.origin !== origin)) externalRequests.push(request.url());
  };
  page.on('request', observe);
  const pages = page.context().pages().length;
  await page.evaluate(() => {
    window.reviewedBriefWrites = [];
    navigator.clipboard.writeText = async text => { window.reviewedBriefWrites.push(text); };
  });
  await page.locator('#goal-text').fill(ambition);
  await page.locator('#goal-submit').click();
  assert.equal(await page.locator('#goal-text').isVisible(), false);
  assert.equal(await page.locator('#my-frontier').isVisible(), true);
  assert.equal(await page.locator('#goal-result').isVisible(), false);
  const prompt = page.locator('#mission-prompt');
  await prompt.waitFor({state:'visible'});
  const brief = await prompt.inputValue();
  assert.ok(brief.includes(ambition));
  assert.ok(brief.length < 1600);
  assert.doesNotMatch(brief, /frontier\/mission-route-result-v1|requestId/u);
  assert.equal(await page.locator('#mission-share').count(), 0);
  assert.equal(await page.locator('#mission-copy').isEnabled(), true);
  assert.equal(await page.locator('#mission-assistant').isVisible(), true);
  assert.equal(await page.locator('#mission-assistant').getAttribute('href'), 'https://chatgpt.com/');
  assert.equal(await page.locator('#mission-codex').getAttribute('href'), 'https://chatgpt.com/codex/');
  assert.equal(await page.locator('#mission-assistant').getAttribute('rel'), 'noopener noreferrer');
  assert.deepEqual(await page.evaluate(() => window.reviewedBriefWrites), []);
  assert.equal(page.context().pages().length, pages);
  assert.deepEqual(externalRequests, []);
  await page.locator('#mission-copy').click();
  const originalCopy = await page.evaluate(() => window.reviewedBriefWrites);
  assert.equal(originalCopy.length, 1);
  assert.ok(originalCopy[0].startsWith(brief));
  await capture(page, language, width, 'default-assisted-brief');
  await page.locator('#mission-configure').click();
  const choices = page.locator('#frontier-mission-panel .intelligence-grid');
  await choices.waitFor({state:'visible'});
  assert.equal(await choices.locator('[data-frontier-assisted]').count(), 1);
  assert.deepEqual(await choices.locator('[data-frontier-connection]').evaluateAll(items => items.map(item => item.dataset.frontierConnection)), ['local','api']);
  for (const route of ['local','api','hybrid']) {
    const choice = page.locator(`#mission-intelligence [data-frontier-connection="${route}"]`);
    if (!await choice.isVisible()) await choice.locator('xpath=ancestor::details[1]').locator(':scope > summary').click();
    await choice.click();
    assert.equal(await page.locator('#my-frontier').isVisible(), true);
    assert.equal(await page.locator('#my-intelligence').isVisible(), false);
    assert.equal(await page.locator('#intelligence-open-native').getAttribute('href'), null);
    assert.equal(await page.locator('#intelligence-check-native').isVisible(), false);
    assert.equal(await page.locator('#intelligence-companion-download').getAttribute('href'), 'frontier-harness-executor-1.11.0.zip');
    assert.equal(await page.locator('#mission-ambition').textContent(), ambition);
    assert.equal(await prompt.isVisible(), false);
  }
  await capture(page, language, width, 'choose-intelligence');
  await choices.locator('[data-frontier-assisted]').click();
  await prompt.waitFor({state:'visible'});
  const work = '## Candidate work\\n\\nCheck&#x20;the scope with a held comparator.\\n\\n'
    + '| Evidence | Decision |\\n| --- | --- |\\n| Δ &#x2192; α | &lt;img src=x onerror=alert(1)&gt; |';
  const copied = '```json\n{"schema":"frontier/mission-route-result-v1","work":'
    + JSON.stringify(work) + ',"route":}\n```';
  await page.locator('#mission-reply').fill(copied);
  await page.locator('#mission-import-reply').click();
  await page.locator('#mission-keep-unverified').waitFor({state:'visible'});
  assert.equal(await page.locator('#frontier-mission-panel').getAttribute('data-state'), 'waiting');
  await page.locator('#mission-keep-unverified').click();
  await page.waitForFunction(() => document.getElementById('frontier-mission-panel').dataset.state === 'review');
  assert.equal(await page.locator('#frontier-mission-panel').getAttribute('data-route'), 'continuing');
  assert.equal(await page.locator('#mission-work h5').textContent(), 'Candidate work');
  assert.equal(await page.locator('#mission-work tbody td').first().textContent(), 'Δ → α');
  assert.match(await page.locator('#mission-work').textContent(), /Check the scope/u);
  assert.equal(await page.locator('#mission-work img').count(), 0);
  assert.match(await page.locator('#mission-status').innerText(), /Verification pending|Vérification à venir/u);
  const originalDownload = page.waitForEvent('download');
  await page.locator('#mission-work-download').click();
  assert.equal(await readFile(await (await originalDownload).path(), 'utf8'), copied);
  await page.locator('#mission-continue-assisted').click();
  await prompt.waitFor({state:'visible'});
  assert.doesNotMatch(await prompt.inputValue(), /Check the scope/u);
  const priorMaterial = page.locator('#mission-history-share');
  await priorMaterial.locator('summary').click();
  assert.match(await priorMaterial.locator('pre').textContent(), /Check&#x20;the scope|Check the scope/u);
  assert.equal(await page.locator('#mission-include-history').isChecked(), false);
  assert.deepEqual(await page.evaluate(() => window.reviewedBriefWrites), originalCopy);
  await page.locator('#mission-follow-up').fill('Use the comparator output as the next piece of evidence.');
  await page.locator('#mission-follow-up-form button').click();
  assert.equal(await page.locator('#mission-dialogue-list li').last().textContent(), 'Use the comparator output as the next piece of evidence.');
  await prompt.waitFor({state:'visible'});
  assert.ok((await prompt.inputValue()).includes('Use the comparator output as the next piece of evidence.'));
  const fileText = 'A result to verify\n<script>throw new Error("inert")</script>\n'+ "Research\n1. A new direction worth investigating\nA new arrangement may improve productive capacity.\nI propose the research designation:\nRESOURCE CAPACITY Ω\nNormal computational capacity per interval\t100 units\nConstrained computational capacity\t70 units\nExisting protected workload\t40 units\nRecurring constrained intervals\t3 out of every 12\nComputational work per new job\t4 units\nEssential immediate work\t1 unit\nPermitted completion delay\t2 intervals\n5. Four opportunities\n01 — RESOURCE CAPACITY Ω\nIncrease useful work.\nRetain: outcome contracts.\n02 — SOFTWARE REGENERATION Ω\nPreserve behavior.\nRetain: executable tests.\n8. Proposed next operation\nMeasure a real workload.\n9. Judgment\nSynthetic example.";
  await page.locator('#mission-import-artifact').setInputFiles({name:'working-note.md',mimeType:'text/markdown', buffer:Buffer.from(fileText)});
  const artifact = page.locator('#mission-returned-files li');
  await artifact.waitFor({state:'visible'});
  assert.equal(await artifact.locator('summary').textContent(), 'working-note.md');
  assert.equal(await artifact.locator('pre').textContent(), fileText);
  assert.equal(await artifact.locator('script').count(), 0);
  await page.locator('#mission-economic-return').waitFor({state:'visible'});
  assert.equal(await page.locator('#mission-economic-return .economic-card').count(),2);
  assert.deepEqual(await page.locator('#mission-economic-return .metric-value').allTextContents(),['7','13','72']);
  assert.equal(await page.locator('#mission-economic-return script').count(),0);
  await destination(page, 'mv-results');
  if (!await page.locator('#mission-keeper').evaluate(item => item.open)) await page.locator('#mission-keeper summary').click();
  const downloading = page.waitForEvent('download');
  await page.locator('#mission-export').click();
  const checkpoint = JSON.parse(await readFile(await (await downloading).path()));
  assert.equal(checkpoint.mission.originalAmbition, ambition);
  assert.equal(checkpoint.mission.reports[0].artifacts[0].content, copied);
  assert.equal(checkpoint.mission.reports[1].artifacts[0].sha256, createHash('sha256').update(fileText).digest('hex'));
  await page.locator('#mission-import').setInputFiles(content('frontier-mission.json', checkpoint));
  await artifact.waitFor({state:'visible'});
  assert.equal(await artifact.locator('pre').textContent(), fileText);
  assert.equal(await page.locator('#mission-ambition').textContent(), ambition);
  assert.deepEqual(externalRequests, []);
  page.off('request', observe);
  await page.evaluate(() => { delete navigator.clipboard.writeText; });
  await page.locator('#mission-new').click();
}

async function proofOfAdvantageJourney(page, language, width) {
  const origin = new URL(base).origin;
  const external = [];
  const watch = request => {
    if (request.method() === 'POST' || new URL(request.url()).origin !== origin) external.push(request.url());
  };
  page.on('request', watch);
  try {
    await page.evaluate(() => {
      window.advantageClipboard = [];
      navigator.clipboard.writeText = async text => { window.advantageClipboard.push(text); };
    });
    const ambition = language === 'fr' ? 'Vérifier la masse du passeport de batterie selon sa source' : 'Verify battery passport weight against its source';
    await page.locator('#goal-text').fill(ambition);
    await page.locator('#goal-submit').click();
    const prompt = page.locator('#mission-prompt');
    await prompt.waitFor({state:'visible'});
    assert.equal(await prompt.getAttribute('readonly'), null);
    const evidence = page.locator('#mission-evidence-context');
    await evidence.waitFor({state:'visible'});
    await evidence.locator('summary').click();
    const study = evidence.locator('li').filter({hasText:/Battery passport source review|Passeports de batterie/u});
    await study.waitFor({state:'visible'});
    assert.match(await study.innerText(), /14\/16.*6\/6/u);
    const modified = (await prompt.inputValue()).replace(ambition, 'Review the evidence') +
      '\n\nInspect the actual files and cite the relevant source.';
    await prompt.fill(modified);
    await page.locator('#mission-copy').click();
    const copied = await page.evaluate(() => window.advantageClipboard[0]);
    assert.ok(copied.startsWith(modified) && /14\/16.*6\/6/u.test(copied));
    await study.getByRole('checkbox').uncheck();
    await page.locator('#mission-copy').click();
    assert.doesNotMatch(await page.evaluate(() => window.advantageClipboard[1]), /14\/16.*6\/6/u);
    const sharing = page.waitForEvent('download');
    await page.locator('#mission-context-download').click();
    const share = JSON.parse(await readFile(await (await sharing).path()));
    assert.deepEqual(Object.keys(share), ['schema','language','brief','context']);
    assert.ok(share.brief.startsWith(modified));
    assert.ok(!JSON.stringify(share).includes(ambition));
    assert.doesNotMatch(JSON.stringify(share), /14\/16.*6\/6/u);
    assert.ok(share.context.every(item => item.id !== 'battery-source-review'));
    await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw Error('fixture clipboard unavailable'); }; });
    const fallback = page.locator('#mission-copy-fallback');
    await page.locator('#mission-copy').click();
    await fallback.waitFor({state:'visible'});
    assert.equal(await fallback.inputValue(), share.brief);
    assert.equal(await prompt.inputValue(), modified);
    await study.getByRole('checkbox').check();
    await fallback.waitFor({state:'hidden'});
    await page.locator('#mission-copy').click();
    await fallback.waitFor({state:'visible'});
    assert.match(await fallback.inputValue(), /14\/16.*6\/6/u);
    assert.equal(await prompt.inputValue(), modified);
    await page.evaluate(() => {
      navigator.clipboard.writeText = text => new Promise(resolve => {
        window.finishReviewedCopy = () => { window.advantageClipboard.push(text); resolve(); };
      });
    });
    await page.locator('#mission-copy').click();
    await prompt.fill(modified + '\nReview one changed input.');
    await page.evaluate(() => window.finishReviewedCopy());
    await page.waitForFunction(() => /earlier draft|résumé antérieur/u.test(document.getElementById('mission-copy-status').textContent));
    assert.ok((await page.evaluate(() => window.advantageClipboard.at(-1))).startsWith(modified));
    const reply = 'I completed a calculation. [Download the file](sandbox:/mnt/data/claimed.py).';
    await page.locator('#mission-reply').fill(reply);
    await page.locator('#mission-import-reply').click();
    const files = page.locator('#mission-deliverables');
    await files.locator('input').waitFor({state:'visible'});
    assert.match(await page.locator('#mission-next').innerText(), /claimed\.py/u);
    assert.equal(await files.locator('ul li').count(), 0);
    const source = Buffer.from('\ufeff# Returned source\r\nraise RuntimeError("must not execute")\r\n');
    const input = files.locator('#mission-deliverable-import');
    const filename = 'frontier-battery-source-example.json';
    const sample = await (await page.request.get(base + filename)).body();
    await input.setInputFiles([{name:'claimed.py',mimeType:'text/plain',buffer:source},
      {name:filename,mimeType:'application/json',buffer:sample}]);
    const entries = page.locator('#mission-deliverable-list > li');
    await entries.last().waitFor({state:'visible'});
    assert.equal(await entries.count(), 2);
    assert.doesNotMatch(await page.locator('#mission-next').innerText(), /claimed\.py/u);
    await entries.first().locator('summary').click();
    const original = page.waitForEvent('download');
    await entries.first().getByRole('button',{name:/Download original text|Télécharger le texte original/u}).click();
    const sourceDownload = await original;
    assert.equal(sourceDownload.suggestedFilename(),'claimed.py');
    assert.deepEqual(await readFile(await sourceDownload.path()), source);
    await entries.last().locator('summary').click();
    await entries.last().getByRole('button',{name:/Check supplied battery measurements|Vérifier les mesures de batterie fournies/u}).click();
    const receipt = files.locator('[data-file-claim-review]');
    await receipt.waitFor({state:'visible'});
    assert.match(await receipt.innerText(), /example-pack-mass · (?:Contradicted|Contredit) · example-table/u);
    await receipt.getByRole('button',{name:/Keep check receipt|Conserver le relevé/u}).click();
    await page.waitForFunction(() => document.querySelectorAll('#mission-deliverable-list > li').length === 3);
    await destination(page,'mv-results');
    if (!await page.locator('#mission-keeper').evaluate(value => value.open)) await page.locator('#mission-keeper summary').click();
    const exported = page.waitForEvent('download');
    await page.locator('#mission-export').click();
    const mission = JSON.parse(await readFile(await (await exported).path()));
    assert.equal(mission.mission.originalAmbition, ambition);
    const delivered = mission.mission.workFiles;
    assert.equal(delivered.length, 3);
    assert.equal(delivered[0].sha256,createHash('sha256').update(source).digest('hex'));
    assert.equal(JSON.parse(delivered[2].content).inputSha256,delivered[1].sha256);
    await page.locator('#mission-import').setInputFiles(content('frontier-mission.json',mission));
    await files.waitFor({state:'visible'});
    assert.equal(await entries.count(),3);
    await entries.first().locator('summary').click();
    await entries.first().getByRole('button',{name:/Remove result file|Retirer le fichier livré/u}).click();
    assert.match(await page.locator('#mission-next').innerText(), /claimed\.py/u);
    await input.setInputFiles({name:'claimed.py',mimeType:'text/plain',buffer:source});
    await page.waitForFunction(() => document.querySelectorAll('#mission-deliverable-list > li').length === 3);
    assert.doesNotMatch(await page.locator('#mission-next').innerText(), /claimed\.py/u);
    assert.deepEqual(external,[]);
    await capture(page, language, width, 'actual-results-and-checks');
    await page.locator('#mission-new').click();
    checks.push({kind:'proof-of-advantage-ui',language,width,exactAmbition:true,
      editableBriefAndSelectableEvidence:true,reviewedExportOnly:true,manualCopyPreservesSelection:true,
      missingSandboxArtifact:true,exactFileBytes:true,localEvidenceCheck:true,
      retainedReceiptAndRecovery:true,exactFileRemovalAndReturn:true,noExternalDispatch:true});
  } finally {
    page.off('request',watch);
    await page.evaluate(() => { delete navigator.clipboard.writeText; });
  }
}

async function retainedInstrumentJourney(page, language, width) {
  const digest = value => createHash('sha256').update(value).digest('hex');
  const source = content('initial-rows.json', {rows:[{reading:4}]});
  const later = content('new-rows.json', {rows:[{reading:7}]});
  const task = {
    acceptance:'Replay the independently specified arithmetic result.',
    alternative:'Use ordinary arithmetic.',
    inputs:{reading:'integer'}, language, objective:'Double each supplied reading.',
    outputs:{doubled:'integer'}, rule:'Multiply by two.', schema:'frontier/foundry-mission-v1',
  };
  const instrument = content('instrument.json', {
    schema:'frontier/mission-instrument-candidate-v1', mission:task,
    candidate:{name:'Reading instrument', inputs:['reading'], outputs:{doubled:{op:'mul',args:[{field:'reading'},2]}}},
  });
  const cases = content('confirmation.json', {
    schema:'frontier/foundry-cases-v1', mission_sha256:digest(JSON.stringify(task)),
    reference:'Ordinary fixture arithmetic', cases:[{input:{reading:8},expected:{doubled:16}}],
  });
  const batch = (file, id) => content(id + '.json', {
    schema:'frontier/mission-instrument-batch-v1', candidate_file_sha256:digest(instrument.buffer),
    confirmation_file_sha256:digest(cases.buffer),
    sources:[{name:file.name,sha256:digest(file.buffer)}],
    cases:[{id,source:file.name,path:['rows','0']}],
  });
  const search = page.locator('#goal-text');
  const importFile = page.locator('#mission-deliverable-import');
  const report = page.locator('#mission-instrument-list');
  const open = async ambition => {
    await search.fill(ambition);
    await page.locator('#goal-submit').click();
    await page.locator('#mission-prompt').waitFor({state:'visible'});
    const files = page.locator('#mission-deliverables');
    if (!await files.evaluate(node=>node.open)) await files.locator(':scope > summary').click();
  };
  const save = async button => {
    const download = page.waitForEvent('download');
    await page.locator(button).click();
    return JSON.parse(await readFile(await (await download).path()));
  };
  await open(language === 'fr' ? 'Doubler les lectures de ce lot' : 'Double the readings of this batch');
  await importFile.setInputFiles([instrument,cases,batch(source,'initial')]);
  await report.locator('li').filter({hasText:/exact source files|fichiers sources exacts/u}).waitFor();
  await importFile.setInputFiles(source);
  await report.locator('li').filter({hasText:'initial · doubled = 8'}).first().waitFor();
  const first = await save('#mission-instrument-download');
  assert.equal(first.results[0].candidate.sha256,digest(instrument.buffer));
  assert.deepEqual(first.results[0].results[0].input,{reading:4});
  assert.equal(first.results[0].asset.asset.comparison.matched,1);
  const checkpoint = await save('#mission-instrument-save');
  await page.locator('#mission-import').setInputFiles(content('frontier-mission.json',checkpoint));
  await page.waitForFunction(() => /restored|rétablie/u.test(document.getElementById('mission-file-status').textContent));
  await report.locator('li').filter({hasText:'initial · doubled = 8'}).first().waitFor();
  await page.locator('#mission-revise').click();
  await open(language === 'fr' ? 'Doubler les nouvelles lectures' : 'Double the new readings');
  await importFile.setInputFiles([later,batch(later,'fresh')]);
  await report.locator('li').filter({hasText:'fresh · doubled = 14'}).first().waitFor();
  const fresh = await save('#mission-instrument-download');
  assert.equal(fresh.results[0].retained,true);
  assert.equal(fresh.results[0].asset.sha256,first.results[0].asset.sha256);
  assert.notEqual(fresh.results[0].sources[0].sha256,first.results[0].sources[0].sha256);
  await capture(page,language,width,'retained-instrument');
  await page.locator('#mission-new').click();
  checks.push({kind:'retained-instrument',language,width,sourceBinding:true,reopened:true,freshInput:true,sameInstrument:true});
}

function discoveryInstrumentFixture(language) {
  const french=language==='fr';
  const mission={
    schema:'frontier/foundry-mission-v1',language,
    objective:french?'Calculer la capacité utilisable après une réserve.':'Calculate usable capacity after a reserve.',
    rule:french?'Soustraire la réserve de la capacité disponible; ne jamais retourner une capacité négative.':'Subtract the reserve from available capacity; never return a negative usable capacity.',
    inputs:{available:'integer',reserved:'integer'},outputs:{usable:'integer'},
    alternative:french?'Calcul arithmétique ordinaire sur les mêmes données; aucun avantage économique n’est présumé.':'Ordinary arithmetic on the same data; no economic advantage is assumed.',
    acceptance:french?'Concordance exacte avec les références arithmétiques déclarées, y compris une réserve supérieure à la capacité.':'Exact agreement with the declared arithmetic references, including a reserve larger than capacity.',
  };
  const candidate=content('reserve-instrument.json',{
    schema:'frontier/mission-instrument-candidate-v1',mission,
    candidate:{name:french?'Capacité après réserve':'Capacity after reserve',inputs:['available','reserved'],
      outputs:{usable:{op:'max',args:[0,{op:'sub',args:[{field:'available'},{field:'reserved'}]}]}}},
  });
  const confirmation={schema:'frontier/foundry-cases-v1',mission_sha256:fixtureDigest(mission),
    reference:'Authored browser qualification: direct integer subtraction and zero floor, no model call.',
    cases:[{input:{available:10,reserved:3},expected:{usable:7}},
      {input:{available:2,reserved:5},expected:{usable:0}},
      {input:{available:0,reserved:0},expected:{usable:0}}]};
  const cases=content('reserve-confirmation.json',confirmation);
  const source=content('reserve-source.json',{rows:[{available:12,reserved:4}]});
  const fileHash=file=>createHash('sha256').update(file.buffer).digest('hex');
  const batch=content('reserve-batch.json',{
    schema:'frontier/mission-instrument-batch-v1',candidate_file_sha256:fileHash(candidate),
    confirmation_file_sha256:fileHash(cases),sources:[{name:source.name,sha256:fileHash(source)}],
    cases:[{id:'original-reserve',source:source.name,path:['rows','0']}],
  });
  const successor={...mission,
    objective:french?'Vérifier une nouvelle livraison avec une autre réserve.':'Check a new delivery with a different reserve.',
    acceptance:french?'La nouvelle entrée 21 moins 6 doit produire exactement 15.':'The fresh input 21 minus 6 must produce exactly 15.',
  };
  const inputs={available:21,reserved:6};
  const suite=expected=>({schema:'frontier/foundry-cases-v1',mission_sha256:fixtureDigest(successor),
    reference:'Authored independent successor arithmetic: 21 − 6 = 15.',
    cases:[{input:inputs,expected:{usable:expected}}]});
  return {mission,candidate,cases,source,batch,successor,inputs,suite,fileHash};
}

async function executableDiscoveryJourney(browser,language,width) {
  const page=await browser.newPage({viewport:dimensions(width),reducedMotion:'reduce'});
  const errors=[],unexpected=[],fixture=discoveryInstrumentFixture(language);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{const url=new URL(request.url());if(request.method()==='POST'||(/^https?:$/u.test(url.protocol)&&url.origin!==new URL(base).origin))unexpected.push(request.url());});
  const downloadJSON=async selector=>{const event=page.waitForEvent('download');await page.locator(selector).click();return JSON.parse(await readFile(await (await event).path(),'utf8'));};
  const comparison=async accepted=>{
    await page.locator('#instrument-run').click();
    await page.waitForFunction(expected=>document.getElementById('instrument-result')?.dataset.accepted===String(expected)
      &&document.getElementById('instrument-run')?.disabled===false,accepted);
    return downloadJSON('#instrument-download-receipt');
  };
  const fillFresh=async parentId=>{
    await page.locator('#instrument-opportunity').selectOption(parentId);
    await page.locator('#instrument-title').fill(language==='fr'?'Suite de qualification du navigateur':'Browser qualification successor');
    for(const [id,value]of [['objective',fixture.successor.objective],['rule',fixture.successor.rule],['acceptance',fixture.successor.acceptance],['alternative',fixture.successor.alternative],['reference',fixture.suite(15).reference]])await page.locator('#instrument-'+id).fill(value);
    for(const [name,value]of Object.entries(fixture.inputs)){
      await page.locator('#instrument-input-'+name).fill(String(value));
      await page.locator('#instrument-case-input-'+name).fill(String(value));
    }
    await page.locator('#instrument-case-expected-usable').fill('15');
  };
  try {
    await page.addInitScript(fakeWallet);
    const response=await page.goto(base+(language==='fr'?'fr.html':''),{waitUntil:'networkidle'});assert.equal(response.status(),200);
    const {release}=await terminalRelease(page);
    assert.equal(await page.locator('#portfolio-instrument-workspace').isVisible(),false);
    await page.locator('[data-connect="token"]').click();await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'economic-workspace');
    await page.locator('#portfolio-new').click();
    await page.locator('#portfolio-title').fill(language==='fr'?'Qualification de capacité réservée':'Reserve-capacity qualification');
    await page.locator('#portfolio-outcome').fill(fixture.mission.objective);
    await page.locator('#portfolio-productiveMeans').fill('Authored browser fixture: an executable integer instrument with independent ordinary-arithmetic cases.');
    await page.locator('#portfolio-strongestAlternative').fill(fixture.mission.alternative);
    await page.locator('#portfolio-decisiveExperiment').fill(fixture.mission.acceptance);
    await page.locator('#portfolio-opportunity-save').click();
    const initial=await portfolioDownload(page),parent=initial.opportunities.at(-1);
    assert.equal(initial.focusOpportunityId,null,'capturing a candidate does not silently adopt it as the daily focus');
    assert.equal(parent.evidenceKind,'hypothesis');

    await destination(page,'my-frontier');
    await page.locator('#goal-text').fill(fixture.mission.objective);await page.locator('#goal-submit').click();
    await page.locator('#mission-prompt').waitFor({state:'visible'});
    const files=page.locator('#mission-deliverables');if(!await files.evaluate(node=>node.open))await files.locator(':scope > summary').click();
    const upload=page.locator('#mission-deliverable-import'),results=page.locator('#mission-instrument-list');
    await upload.setInputFiles([fixture.candidate,fixture.cases,fixture.batch]);
    await results.locator('li').filter({hasText:/exact source files|fichiers sources exacts/u}).first().waitFor();
    assert.equal(await page.locator('[id^="mission-instrument-retain-"]').count(),0,'a missing bound source cannot become a retained instrument');
    await upload.setInputFiles(fixture.source);
    await results.locator('li').filter({hasText:'original-reserve · usable = 8'}).first().waitFor();
    const executed=await downloadJSON('#mission-instrument-download');
    assert.deepEqual(executed.results[0].results[0].output,{usable:8});
    assert.equal(executed.results[0].comparison.matched,3);
    await page.locator('#mission-instrument-retain-0').click();
    await page.locator('#instrument-retain-opportunity').waitFor({state:'visible'});
    await focusedBelowMemberBar(page,'#instrument-retain-title');
    await page.locator('#instrument-retain-opportunity').selectOption(parent.id);
    await page.locator('#instrument-retain-confirm').click();
    await page.locator('#instrument-objective').waitFor({state:'visible'});
    await focusedBelowMemberBar(page,'#instrument-objective');
    const retained=await portfolioDownload(page),asset=retained.assets.find(row=>row.instrument);
    assert.ok(asset);assert.equal(asset.instrument.schema,'frontier/retained-instrument-v1');
    assert.deepEqual(asset.opportunityIds,[parent.id]);
    assert.equal(asset.instrument.origin.runId,null,'imported executable files need no fictitious model report');
    assert.equal(asset.instrument.origin.reportSha256,null);
    assert.equal(asset.instrument.qualification.asset.comparison.matched,3);
    assert.equal(retained.opportunities.find(row=>row.id===parent.id).evidenceKind,parent.evidenceKind);
    assert.equal(retained.opportunities.find(row=>row.id===parent.id).status,parent.status);
    assert.equal(retained.focusOpportunityId,null);
    for(const expected of [fixture.candidate,fixture.cases,fixture.source,fixture.batch]){
      const actual=asset.instrument.files.find(row=>row.name===expected.name);assert.ok(actual);
      assert.equal(actual.content,expected.buffer.toString('utf8'));assert.equal(actual.sha256,fixture.fileHash(expected));
    }
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),portfolioStorage),null,'retention is not silent device persistence');
    await portfolioImport(page,retained,'retained-instrument-roundtrip.json');
    assert.deepEqual(await portfolioDownload(page),retained);
    const tampered=structuredClone(retained);
    tampered.assets.find(row=>row.id===asset.id).instrument.files.find(row=>row.name===fixture.source.name).content='{"rows":[{"available":13,"reserved":4}]}';
    await page.locator('#portfolio-file').setInputFiles(content('tampered-instrument.json',tampered));
    await page.waitForFunction(()=>/unchanged|inchangé/u.test(document.getElementById('portfolio-status')?.textContent||''));
    assert.equal(await page.locator('#portfolio-import-confirm').isVisible(),false);
    assert.deepEqual(await portfolioDownload(page),retained,'a failed artifact import must preserve the current portfolio');
    await page.locator('#portfolio-tab-means').click();await page.locator('#portfolio-instrument-open-'+asset.id).click();
    await focusedBelowMemberBar(page,'#instrument-objective');await fillFresh(parent.id);
    const firstPass=await comparison(true);
    assert.equal(firstPass.disposition,'EXECUTED_QUALIFIED');assert.deepEqual(firstPass.output,{usable:15});
    assert.equal(firstPass.relation,'new-contract-requalification');assert.equal(firstPass.original.comparison.total,3);
    const afterPass=await portfolioDownload(page),firstExperiment=afterPass.experiments.at(-1);
    assert.deepEqual(JSON.parse(firstExperiment.protocol).confirmation.cases[0].expected,{usable:15});
    assert.deepEqual(JSON.parse(firstExperiment.results[0].observation).receipt,firstPass);
    await page.locator('#instrument-case-expected-usable').fill('16');
    assert.equal(await page.locator('#instrument-retain-successor').isDisabled(),true,'editing a supplied expectation invalidates the earlier eligible descendant');
    const failed=await comparison(false);
    assert.equal(failed.disposition,'EXECUTED_UNQUALIFIED');assert.equal(failed.descendantSha256,null);
    assert.deepEqual(failed.output,{usable:15});assert.deepEqual(failed.checks[0].expected,{usable:16});
    assert.equal(failed.checks[0].matches,false);assert.equal(await page.locator('#instrument-retain-successor').isDisabled(),true);
    const afterFailure=await portfolioDownload(page),failedExperiment=afterFailure.experiments.at(-1);
    assert.deepEqual(afterFailure.experiments.find(row=>row.id===firstExperiment.id),firstExperiment);
    assert.equal(failedExperiment.results[0].outcome,'challenged');
    assert.deepEqual(JSON.parse(failedExperiment.protocol).confirmation.cases[0].expected,{usable:16});
    assert.deepEqual(JSON.parse(failedExperiment.results[0].observation).receipt,failed);
    await capture(page,language,width,'discovery-cycle-failed-comparison');
    await page.locator('#instrument-case-expected-usable').fill('15');
    const qualified=await comparison(true);assert.deepEqual(qualified.output,{usable:15});
    await page.locator('#instrument-retain-successor').click();
    await page.waitForFunction(()=>document.getElementById('instrument-run')?.disabled===true
      &&/Successor and|Suite et/u.test(document.getElementById('portfolio-status')?.textContent||''));
    const complete=await portfolioDownload(page),successor=complete.opportunities.at(-1),descendant=complete.assets.at(-1);
    assert.deepEqual(successor.parentIds,[parent.id]);assert.equal(successor.evidenceKind,'hypothesis');
    assert.equal(descendant.instrument.origin.parentSha256,asset.instrument.sha256);
    assert.equal(descendant.instrument.sha256,qualified.descendantSha256);
    assert.equal(descendant.instrument.qualification.asset.mission_sha256,fixtureDigest(fixture.successor));
    assert.ok(descendant.opportunityIds.includes(successor.id));
    assert.equal(complete.experiments.length,initial.experiments.length+3);
    assert.deepEqual(complete.experiments.find(row=>row.id===failedExperiment.id),failedExperiment,'a later success must not rewrite the failed comparison');
    assert.deepEqual(complete.assets.find(row=>row.id===asset.id),asset,'fresh qualification preserves the original instrument');
    assert.equal(complete.focusOpportunityId,null);
    await page.locator('#instrument-next-discovery').click();
    await focusedBelowMemberBar(page,'#portfolio-brief');
    const prompt=await page.locator('#portfolio-brief').inputValue(),context=JSON.parse(prompt.slice(prompt.indexOf('\n\n{')+2));
    assert.deepEqual(context.opportunities.map(row=>row.id),[successor.id]);
    assert.ok(context.retainedMeans.some(row=>row.instrument?.sha256===descendant.instrument.sha256));
    assert.ok(context.retainedMeans.filter(row=>row.instrument).every(row=>row.instrument.fileContentsShared===false));
    const inherited=context.inheritedExperience.experience;
    assert.equal(inherited.observationCount,3);
    assert.ok(inherited.experiments.some(row=>row.id===failedExperiment.id&&row.results.some(result=>result.outcome==='challenged')),
      'the next discovery must carry adverse experience from the actual parent comparison');
    assert.equal((await portfolioDownload(page)).focusOpportunityId,null,'selecting discovery context is not a silent daily-focus mutation');
    await page.locator('#portfolio-save-device').click();
    assert.deepEqual(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),portfolioStorage),complete);
    await capture(page,language,width,'discovery-cycle-successor-context');

    let staleReplayStopped=false,staleReplacementStopped=false;
    if(language==='en'&&width===1440){
      const holdReplay=async()=>{await page.evaluate(()=>{
        const original=crypto.subtle.digest.bind(crypto.subtle);let held=false;
        window.discoveryDigestOriginal=original;window.discoveryDigestHeld=false;
        crypto.subtle.digest=function(algorithm,bytes){
          const text=new TextDecoder().decode(bytes);
          if(!held&&text.includes('"schema":"frontier/retained-instrument-v1"')){
            held=true;window.discoveryDigestHeld=true;
            return new Promise((resolve,reject)=>{window.releaseDiscoveryDigest=()=>original(algorithm,bytes).then(resolve,reject);});
          }
          return original(algorithm,bytes);
        };
      });await page.locator('#instrument-run').click();await page.waitForFunction(()=>window.discoveryDigestHeld===true);};
      const releaseReplay=()=>page.evaluate(async()=>{const release=window.releaseDiscoveryDigest;crypto.subtle.digest=window.discoveryDigestOriginal;await release();});
      await page.locator('#portfolio-tab-means').click();await page.locator('#portfolio-instrument-open-'+asset.id).click();await fillFresh(parent.id);
      await holdReplay();await portfolioImport(page,complete,'replacement-during-instrument-replay.json');await releaseReplay();
      assert.equal(await page.locator('#portfolio-instrument-workspace').isVisible(),false);
      assert.deepEqual(await portfolioDownload(page),complete,'confirmed replacement invalidates an old replay even when asset IDs and hashes are unchanged');
      staleReplacementStopped=true;
      await page.locator('#portfolio-tab-means').click();await page.locator('#portfolio-instrument-open-'+asset.id).click();await fillFresh(parent.id);await holdReplay();
      await page.locator('#lock').click();await page.locator('#member').waitFor({state:'hidden'});
      await releaseReplay();
      staleReplayStopped=true;
    }else{await page.locator('#lock').click();await page.locator('#member').waitFor({state:'hidden'});}
    assert.equal(await page.locator('#opportunity-portfolio').textContent(),'');
    assert.equal((await page.locator('#frontier-preview').textContent()).includes(parent.title),false);
    await page.locator('[data-connect="token"]').click();await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'economic-workspace');
    assert.equal((await portfolioDownload(page)).assets.some(row=>row.instrument),false);
    await page.locator('#portfolio-restore').click();await page.locator('#portfolio-import-confirm').click();
    assert.deepEqual(await portfolioDownload(page),complete,'only explicit restore reopens retained work; an old async replay adds nothing');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    assert.deepEqual(errors,[]);assert.deepEqual(unexpected,[]);
    checks.push({kind:'executable-discovery-cycle',language,viewport:width,sourceCommit:release.source_commit,
      qualificationInput:'authored independent arithmetic; no model or novelty claim',releaseAssetsMatched:true,
      sourceMissingRefused:true,actualOriginalOutput:8,originalCases:3,canonicalRetention:true,actualBytesRoundTrip:true,
      tamperedImportRefused:true,newContractOutput:15,failedExpectation:16,failedReceiptRetained:true,
      editInvalidatesQualification:true,qualifiedSuccessor:true,originalEvidencePreserved:true,
      nextDiscoveryIncludesAdverseExperience:true,explicitFocusPreserved:true,explicitSaveRestore:true,
      noExternalDispatch:true,lockClearsPrivateWork:true,staleReplayStopped,staleReplacementStopped});
  }finally{await page.close();}
}

async function pairedRevisionJourney(browser, language) {
  const page = await browser.newPage({viewport:dimensions(1440)});
  try {
    await page.addInitScript(fakeWallet);
    await page.addInitScript(() => {
      const fetchPublic = window.fetch.bind(window);
      const fixture = window.missionPairFixture = {operations:[]};
      window.fetch = async (url, options) => {
        const prefix = 'http://127.0.0.1:38463/api/frontier-missions/';
        if (!String(url).startsWith(prefix)) return fetchPublic(url, options);
        const action = url.slice(prefix.length);
        const body = JSON.parse(options.body);
        fixture.operations.push({action,body,credentials:options.credentials,referrerPolicy:options.referrerPolicy});
        const respond = value => new Response(JSON.stringify(value));
        if (action === 'pair') return respond({session:'S'.repeat(43),command_scope:'0'.repeat(24),
          scope:{},intelligence:{selection:null},expires_at:'2080-01-01T00:00:00Z'});
        if (action === 'prepare-intelligence') {
          const idempotency = options.headers['X-Frontier-Command'].split('.')[1];
          const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('frontier-pages-mission-v1:' + idempotency)));
          const id = 'wf_' + [...digest.slice(0,12)].map(value => value.toString(16).padStart(2,'0')).join('');
          fixture.record = {id,ambition:body.ambition,original_ambition:body.original_ambition,language:body.language,
            status:'awaiting_consent',actions:0,model_calls:0,events:[],artifacts:[]};
          return respond({...fixture.record,setup_ticket:'T'.repeat(43)});
        }
        if (action === 'cancel' && body.id === fixture.record?.id) return respond({...fixture.record,status:'cancelled'});
        if (action === 'release') return respond({released:true});
        throw Error(`Unexpected isolated fixture operation ${action}`);
      };
    });
    await page.goto(base + (language === 'fr' ? 'fr.html' : ''));
    await page.locator('[data-connect="token"]').click();
    await page.locator('#member').waitFor({state:'visible'});
    const original = 'Build frontier AI LLM for Game Theory.';
    const revised = 'Evaluate a strategy using a public example.\nÉtablir un cas de vérification indépendant.';
    for (const ambition of [original, revised]) {
      await (await ambitionInput(page)).fill(ambition);
      await page.locator('#goal-submit').click();
    }
    await page.locator('#mission-configure').click();
    await page.locator('[data-frontier-connection="api"]').click();
    if (!await page.locator('#execution-manual-code').evaluate(node => node.open)) {
      await page.locator('#execution-manual-code summary').click();
    }
    await page.locator('#execution-code').fill('P'.repeat(43));
    await page.locator('#execution-code-form button').click();
    const link = page.locator('#intelligence-open-native');
    await link.waitFor({state:'visible'});
    const native = new URL(await link.getAttribute('href'));
    assert.equal(native.origin, 'http://127.0.0.1:38463');
    assert.deepEqual(Object.fromEntries(native.searchParams), {setup:'intelligence',route:'api',lang:language});
    assert.equal(native.hash, '#ticket=' + 'T'.repeat(43));
    const observed = () => page.evaluate(() => window.missionPairFixture.operations);
    const operations = await observed();
    assert.deepEqual(operations.map(row => row.action), ['pair','prepare-intelligence']);
    assert.deepEqual(operations[1], {action:'prepare-intelligence', body:{ambition:revised,language,original_ambition:original},
      credentials:'omit',referrerPolicy:'no-referrer'});
    await page.locator('#intelligence-cancel-native').click();
    await link.waitFor({state:'hidden'});
    await page.waitForFunction(() => window.missionPairFixture.operations.at(-1)?.action === 'cancel');
    assert.equal(await page.locator('#mission-ambition').textContent(), revised);
    assert.equal(await page.locator('#mission-original').textContent(), original);
    assert.deepEqual((await observed()).map(row => row.action), ['pair','prepare-intelligence','cancel']);
    checks.push({kind:'paired-browser-fixture',language,exactOriginalAndRevision:true,scopedNativeLink:true,reviewCanceled:true});
  } finally { await page.close(); }
}

async function revokedSourceRetry(browser, language) {
  const page = await browser.newPage({viewport:dimensions(1440)});
  try {
    await page.addInitScript(fakeWallet);
    await page.addInitScript(() => {
      const fetchPublic = window.fetch.bind(window);
      window.rehearsedSourceSubmissions = [];
      window.fetch = async (url, options) => {
        const endpoint = 'http://127.0.0.1:38463/api/frontier-missions/';
        if (!String(url).startsWith(endpoint)) return fetchPublic(url, options);
        const action = url.slice(endpoint.length);
        const respond = value => new Response(JSON.stringify(value));
        if (action === 'pair') return respond({session:'S'.repeat(43),command_scope:'0'.repeat(24),
          scope:{model:'local-fixture'},intelligence:{selection:{mode:'local',ready:true,model_label:'Local fixture'}},
          expires_at:'2080-01-01T00:00:00Z'});
        if (action === 'submit') {
          window.rehearsedSourceSubmissions.push(JSON.parse(options.body));
          throw new TypeError('Isolated connector response loss');
        }
        if (action === 'release') return respond({released:true});
        throw Error(`Unexpected local fixture operation ${action}`);
      };
    });
    await page.goto(base + (language === 'fr' ? 'fr.html' : ''));
    await page.locator('[data-connect="token"]').click();
    await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'my-frontier');
    await page.locator('#mission-files summary').click();
    await page.locator('#mission-documents').setInputFiles({name:'revocable.txt',mimeType:'text/plain',buffer:Buffer.from('Private synthetic example')});
    await page.locator('#mission-document-list li').waitFor({state:'visible'});
    await page.locator('#mission-document-consent').check();
    await page.locator('#goal-text').fill('Compare one declared private source with its local measurement.');
    await page.locator('#goal-submit').click();
    await page.locator('#mission-inline-intelligence [data-frontier-connection="local"]').click();
    await page.locator('#execution-manual-code summary').click();
    await page.locator('#execution-code').fill('P'.repeat(43));
    await page.locator('#execution-code-form button').click();
    const retry = page.locator('#execution-retry');
    await retry.waitFor({state:'visible'});
    assert.deepEqual(await page.evaluate(() => window.rehearsedSourceSubmissions.map(row=>row.documents)),
      [[{name:'revocable.txt',text:'Private synthetic example'}]]);
    await page.locator('#mission-documents-remove').click();
    await retry.click();
    assert.match(await page.locator('#execution-status').textContent(), /sources (changed|ont changé)/u);
    assert.equal(await page.evaluate(() => window.rehearsedSourceSubmissions.length), 1);
    checks.push({kind:'private-source-retry-fixture',language,stoppedAfterRevocation:true,transmissions:1});
  } finally { await page.close(); }
}

async function pairedStatusRecovery(browser, language) {
  const page = await browser.newPage({viewport:dimensions(1440)});
  const origin = new URL(base).origin;
  const endpoint = 'http://127.0.0.1:38463/api/frontier-missions/';
  const operations = [];
  const runs = [];
  let heldStatus;
  try {
    await page.addInitScript(fakeWallet);
    await page.clock.install();
    await page.context().grantPermissions(['local-network-access'], {origin});
    await page.route(endpoint + '**', async route => {
      const request = route.request();
      const headers = {'access-control-allow-origin':origin, 'access-control-allow-methods':'POST',
        'access-control-allow-headers':'Content-Type, X-Frontier-Session, X-Frontier-Command',
        'access-control-allow-private-network':'true'};
      if (request.method() === 'OPTIONS') return route.fulfill({status:204, headers});
      assert.equal(request.method(),'POST');
      const action = request.url().slice(endpoint.length);
      const body = request.postDataJSON();
      operations.push({action, body, session:request.headers()['x-frontier-session']});
      const send = json => route.fulfill({status:200, headers, json});
      if (action === 'pair') return send({session:'S'.repeat(43),command_scope:'0'.repeat(24),
        scope:{model:'local-fixture'},intelligence:{selection:{mode:'local',ready:true,model_label:'Local fixture'}},
        expires_at:'2080-01-01T00:00:00Z'});
      if (action === 'submit') {
        const id = 'wf_' + String(runs.length + 1).padStart(24,'0');
        const record = {id,ambition:body.ambition,original_ambition:body.original_ambition ?? body.ambition,
          language:body.language,status:'running',worker_active:true,actions:0,model_calls:1,events:[],artifacts:[]};
        runs.push({record, polls:0});
        return send(record);
      }
      if (action === 'release') return send({released:true});
      const run = runs.find(item=>item.record.id===body.id);
      assert.ok(run, 'The browser must retain the original paired run ID');
      const terminal = {...run.record,status:'complete',worker_active:false};
      if (action === 'get') {
        if (++run.polls === 1) return route.abort('connectionreset');
        if (run === runs[1]) {
          assert.equal(heldStatus,undefined, 'There can be only one pending status read');
          heldStatus = () => send(terminal);
          return;
        }
        return send(terminal);
      }
      if (action === 'cancel') return send({...terminal,status:'cancelled'});
      if (action === 'export') return send({state:{...terminal,spec:{mission:{
        original_ambition:run.record.original_ambition,language:run.record.language,
      }}},files:{}});
      throw Error('Unexpected isolated fixture operation ' + action);
    });

    await page.goto(base + (language === 'fr' ? 'fr.html' : ''));
    await page.locator('[data-connect="token"]').click();
    await page.locator('#member').waitFor({state:'visible'});
    const original = 'Audit a fictional portable caption reader. Ω';
    const revision = 'Trace the same caption reader with a separate replay.';
    for (const ambition of [original, revision]) {
      await (await ambitionInput(page)).fill(ambition);
      await page.locator('#goal-submit').click();
    }
    await page.locator('#mission-configure').click();
    await page.locator('#mission-inline-intelligence [data-frontier-connection="local"]').click();
    await page.locator('#execution-manual-code summary').click();
    await page.locator('#execution-code').fill('P'.repeat(43));
    const isGet = request => request.url()===endpoint+'get' && request.method()==='POST';
    const execution = page.locator('#mission-execution');
    const exporting = page.locator('#execution-export');
    const firstReset = page.waitForEvent('requestfailed',{predicate:isGet});
    await page.locator('#execution-code-form button').click();
    assert.match((await firstReset).failure()?.errorText ?? '', /ERR_CONNECTION_RESET/u);
    try {
      await page.waitForFunction(()=>document.getElementById('mission-execution').dataset.state==='complete', null, {timeout:9000});
    } catch (error) {
      throw new Error('Status read did not recover after the network reset. ' + JSON.stringify({
        polls:runs[0]?.polls, state:await execution.getAttribute('data-state'), exportEnabled:await exporting.isEnabled(),
      }), {cause:error});
    }
    assert.equal(await exporting.isEnabled(),true);
    assert.equal(await page.locator('#mission-ambition').textContent(),revision);
    assert.equal(await page.locator('#mission-original').textContent(),original);
    const download = page.waitForEvent('download');
    await exporting.click();
    const saved = JSON.parse(await readFile(await (await download).path()));
    assert.equal(saved.state.ambition,revision);
    assert.equal(saved.state.spec.mission.original_ambition,original);
    assert.deepEqual(operations.map(item=>item.action), ['pair','submit','get','get','export']);
    assert.deepEqual(operations.slice(2,4).map(item=>item.body), [{id:runs[0].record.id},{id:runs[0].record.id}]);

    await page.locator('#mission-new').click();
    await page.locator('#goal-text').fill('Cancel the companion replay while a status read is pending.');
    const cancelRunReset = page.waitForEvent('requestfailed',{predicate:isGet});
    await page.locator('#goal-submit').click();
    assert.match((await cancelRunReset).failure()?.errorText ?? '', /ERR_CONNECTION_RESET/u);
    const second = await page.waitForRequest(request => isGet(request) && request.postDataJSON().id===runs[1].record.id);
    await page.locator('#execution-cancel').click();
    await page.waitForFunction(()=>document.getElementById('mission-execution').dataset.state==='cancelled');
    const lateResponse = page.waitForResponse(response=>response.request()===second);
    assert.equal(typeof heldStatus,'function');
    await heldStatus();
    await (await lateResponse).finished();
    await page.clock.fastForward(6000);
    assert.equal(await execution.getAttribute('data-state'),'cancelled');
    assert.equal(await exporting.isEnabled(),true);
    assert.deepEqual(operations.map(item=>item.action), ['pair','submit','get','get','export','submit','get','get','cancel']);
    assert.ok(operations.slice(1).every(item=>item.session==='S'.repeat(43)));
    checks.push({kind:'paired-status-recovery-fixture',language,statusReads:2,retries:1,
      exactOriginalAndRevision:true,exported:true,noDuplicateSubmission:true,lateStatusAfterCancelIgnored:true});
  } finally { await page.close(); }
}

async function nativeDiscoveryRecovery(browser, language) {
  const page = await browser.newPage({viewport:dimensions(1440)});
  const origin = new URL(base).origin;
  const endpoint = 'http://127.0.0.1:38463/api/frontier-missions/';
  const operations = [];
  const session = 'S'.repeat(43);
  const id = 'wf_' + '5'.repeat(24);
  const modelError = {kind:'model_error', code:'PROVIDER_CONNECTION'};
  let running, resumed = false;
  try {
    await page.addInitScript(fakeWallet);
    await page.clock.install();
    await page.context().grantPermissions(['local-network-access'], {origin});
    await page.route(endpoint + '**', async route => {
      const request = route.request();
      const headers = {'access-control-allow-origin':origin, 'access-control-allow-methods':'POST',
        'access-control-allow-headers':'Content-Type, X-Frontier-Session, X-Frontier-Command',
        'access-control-allow-private-network':'true'};
      if (request.method() === 'OPTIONS') return route.fulfill({status:204, headers});
      assert.equal(request.method(), 'POST');
      const action = request.url().slice(endpoint.length);
      const body = request.postDataJSON();
      operations.push({action, body});
      const send = json => route.fulfill({status:200, headers, json});
      if (action === 'pair') return send({session, command_scope:'0'.repeat(24),
        scope:{model:'local-fixture'}, intelligence:{selection:{mode:'local', ready:true, model_label:'Local fixture'}},
        expires_at:'2080-01-01T00:00:00Z'});
      assert.equal(request.headers()['x-frontier-session'], session);
      if (action === 'submit') {
        assert.match(body.ambition, /FRONTIER_NATIVE_DISCOVERY_ARTIFACT_V1/u);
        assert.equal(body.language, language);
        assert.equal(running, undefined, 'Recovery must not submit a second discovery');
        running = {id, ambition:body.ambition, original_ambition:body.ambition, language,
          status:'running', worker_active:true, actions:0, model_calls:1, events:[], artifacts:[]};
        return send(running);
      }
      assert.deepEqual(body, {id}, 'The paired operation must address the original discovery');
      if (action === 'get') return send(resumed ? running : {...running, status:'paused', worker_active:false,
        events:[modelError]});
      if (action === 'resume') {
        resumed = true;
        running = {...running, events:[modelError, {kind:'resumed'}]};
        return send(running);
      }
      throw Error('Unexpected isolated fixture operation ' + action);
    });

    await page.goto(base + (language === 'fr' ? 'fr.html' : ''));
    await page.locator('[data-connect="token"]').click();
    await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'frontier-terminal');
    await page.locator('#morning-discover-local').click();
    const code = page.locator('#execution-manual-code');
    if (!await code.evaluate(node => node.open)) await code.locator(':scope > summary').click();
    await page.locator('#execution-code').fill('P'.repeat(43));
    await page.locator('#execution-code-form button').click();
    await page.locator('#mission-execution[data-state="paused"]').waitFor();
    assert.match(await page.locator('#execution-status').textContent(), language === 'fr'
      ? /réponse complète du modèle local.*sauvegardée/u : /complete response from the local model.*saved/u);
    assert.match(await page.locator('#mission-next').textContent(), language === 'fr'
      ? /modèle local est toujours actif.*reprenez/u : /local model is still running.*resume/u);
    assert.match(await page.locator('#execution-events').textContent(), /PROVIDER_CONNECTION/u);
    assert.equal(await page.locator('#execution-discovery-delivery').isVisible(), false);
    await page.clock.fastForward(10000);
    assert.deepEqual(operations.map(item => item.action), ['pair','submit','get']);
    await page.locator('#execution-resume').click();
    await page.locator('#mission-execution[data-state="running"]').waitFor();
    assert.match(await page.locator('#execution-events').textContent(), /PROVIDER_CONNECTION/u);
    assert.deepEqual(operations.filter(item => item.action !== 'get').map(item => item.action), ['pair','submit','resume']);
    checks.push({kind:'native-discovery-provider-recovery-fixture', language, recoveryInstructions:true,
      explicitResume:true, sameRun:true, providerErrorRetained:true});
  } finally { await page.close(); }
}

async function universalMission(page, language, width) {
  const panel = page.locator('#frontier-mission-panel');
  const original = 'Build Frontier AI for Game Theory.';
  const initialRequests = [];
  const observe = request => { if (/^http:\/\/127\.0\.0\.1:(38461|11434|38463)\//u.test(request.url())) initialRequests.push(request.url()); };
  page.on('request', observe);
  try {
    await page.locator('#goal-text').fill(original);
    await page.locator('#goal-submit').click();
    await panel.waitFor({state:'visible'});
    assert.equal(await panel.locator('#mission-ambition').textContent(), original);
    assert.equal(await page.locator('#goal-result').isVisible(), false);
    assert.match(await page.locator('#mission-published-summary').innerText(), /−49[.,]5/u);
    assert.deepEqual(await page.locator('#mission-published-links a[download]').evaluateAll(links => links.map(link => link.getAttribute('href'))),
      ['frontier-game-theory-1.0.0.zip','frontier-game-observation-1.0.0.zip']);
    const prompt = page.locator('#mission-prompt');
    await prompt.waitFor({state:'visible'});
    assert.equal(await panel.getAttribute('data-state'), 'waiting');
    assert.match(await prompt.inputValue(), /Build Frontier AI for Game Theory\./u);
    assert.doesNotMatch(await prompt.inputValue(), /frontier\/mission-route-result-v1|requestId/u);
    const technical = page.locator('#mission-technical');
    const revealTechnical = async () => {
      if (!await technical.isVisible()) await technical.locator('xpath=ancestor::details[1]').locator(':scope > summary').click();
      await technical.check();
    };
    await revealTechnical();
    assert.match(await prompt.inputValue(), language === 'fr' ? /Écrivez en français/u : /Write text in English/u);
    assert.match(await prompt.inputValue(), language === 'fr' ? /Identifiant de l’exécution en cours/u : /Current mission run reference/u);
    assert.match(await prompt.inputValue(), /NOAA GFS(?: historical)? f024/u);
    assert.match(await prompt.inputValue(), /game-theory-verified-strategic-allocation/u);
    assert.equal(await page.locator('#mission-copy').isEnabled(), true);
    const requestId = (await prompt.inputValue()).match(/"requestId":"([a-f0-9]{64})"/u)[1];
    const reply = {schema:'frontier/mission-route-result-v1', requestId, route:'invention',
      objective:'Check a finite zero-sum game with two bounded alternatives.', assumptions:['Use the published payoff data.'],
      nextAction:'Compare the certificate bounds with a dense solver for a held game.',
      work:'Illustrative transport fixture <img src=x onerror=alert(1)>', capabilityIds:[]};
    await destination(page, 'mv-results');
    if (!await page.locator('#mission-keeper').evaluate(item => item.open)) await page.locator('#mission-keeper summary').click();
    const saving = page.waitForEvent('download');
    await page.locator('#mission-export').click();
    const saved = JSON.parse(await readFile(await (await saving).path()));
    assert.equal(saved.mission.originalAmbition, original);
    assert.equal(saved.mission.request.requestId, requestId);
    await page.locator('#mission-import').setInputFiles(content('frontier-mission.json', saved));
    await panel.waitFor({state:'visible'});
    await revealTechnical();
    assert.match(await prompt.inputValue(), new RegExp(requestId));
    assert.equal(await page.locator('#mission-assistant').getAttribute('href'), 'https://chatgpt.com/');
    await page.locator('#mission-reply').fill(JSON.stringify({...reply,requestId:'0'.repeat(64)}));
    await page.locator('#mission-import-reply').click();
    await page.waitForFunction(lang => document.getElementById('mission-handoff-status').textContent.includes(lang === 'fr' ? 'ne correspond' : 'does not match'), language);
    assert.equal(await panel.getAttribute('data-state'), 'waiting');
    assert.equal(await page.locator('#mission-keep-unverified').isVisible(), true);
    await page.locator('#mission-reply').fill(JSON.stringify(reply));
    await page.locator('#mission-import-reply').click();
    await page.waitForFunction(() => document.getElementById('frontier-mission-panel').dataset.state === 'review');
    assert.equal(await panel.getAttribute('data-route'), 'invention');
    assert.equal(await page.locator('#mission-work').textContent(), reply.work);
    assert.equal(await page.locator('#mission-work img').count(), 0);
    assert.match(await page.locator('#mission-status').textContent(), /Assisted result|Résultat assisté/u);
    assert.deepEqual(initialRequests, []);
    await capture(page, language, width, 'universal-mission');
    const stranger = (language === 'fr' ? 'Construire une preuve de conformité temporelle.\n' : 'Create an interoperable time-series certificate.\n') + 'Δ → α\n'.repeat(105);
    await (await ambitionInput(page)).fill(stranger);
    await page.locator('#goal-submit').click();
    assert.equal(await panel.locator('#mission-ambition').textContent(), stranger);
    assert.equal(await panel.locator('#mission-original').textContent(), original);
    await prompt.waitFor({state:'visible'});
    assert.equal(await panel.getAttribute('data-state'), 'waiting');
    await page.locator('#mission-cancel').click();
    assert.equal(await panel.getAttribute('data-state'), 'canceled');
    await page.locator('#mission-continue').click();
    await page.waitForFunction(() => ['ready','waiting'].includes(document.getElementById('frontier-mission-panel').dataset.state));
    await page.locator('#mission-new').click();
    assert.equal(await panel.isVisible(), false);
    assert.equal(await page.locator('#goal-text').inputValue(), '');
  } finally { page.off('request', observe); }
}

async function missionSourceRecovery(page, language) {
  const contacts = [];
  const observe = request => {
    if (request.method() === 'POST') contacts.push(new URL(request.url()).origin);
  };
  page.on('request', observe);
  try {
    const ambition = language === 'fr' ? 'Évaluer des relevés de débit à chaque traversée.' : 'Evaluate flow records across repeated traversals.';
    const source = {name:'flow-example.csv', text:'time,flow\n1,39\n2,41\n'};
    await page.locator('#mission-files summary').click();
    await page.locator('#mission-documents').setInputFiles({name:source.name, mimeType:'text/csv', buffer:Buffer.from(source.text)});
    await page.locator('#mission-document-list li').waitFor({state:'visible'});
    await page.locator('#goal-text').fill(ambition);
    await page.locator('#goal-submit').click();
    assert.equal(await page.locator('#mission-document-consent').isChecked(), false);
    assert.equal(await page.locator('#mission-inline-files #mission-document-list li').textContent(), source.name);
    await page.locator('#mission-inline-intelligence .intelligence-grid [data-frontier-assisted]').click();
    assert.equal(await page.locator('#mission-prompt').isVisible(), false);
    assert.equal(await page.locator('#mission-assistant').isVisible(), false);
    await page.locator('#mission-inline-intelligence [data-frontier-connection="api"]').click();
    assert.equal(await page.locator('#intelligence-open-native').isVisible(), false);
    await page.locator('#mission-document-consent').check();
    await destination(page, 'mv-results');
    if (!await page.locator('#mission-keeper').evaluate(item => item.open)) await page.locator('#mission-keeper summary').click();
    const down = page.waitForEvent('download');
    await page.locator('#mission-export').click();
    const saved = JSON.parse(await readFile(await (await down).path()));
    assert.equal(saved.mission.originalAmbition, ambition);
    assert.deepEqual(saved.mission.documents, [source]);
    await page.locator('#mission-import').setInputFiles(content('private-mission.json', saved));
    await page.locator('#mission-ambition').waitFor({state:'visible'});
    const files = page.locator('#mission-files');
    if (!await files.evaluate(node => node.open)) await files.locator(':scope > summary').click();
    assert.equal(await page.locator('#mission-document-list li').textContent(), source.name);
    assert.equal(await page.locator('#mission-document-consent').isChecked(), false);
    assert.deepEqual(contacts, []);
    await page.locator('#mission-new').click();
  } finally { page.off('request', observe); }
}

async function guidedJourney(page, language, width, started) {
  const fr = language === 'fr';
  assert.equal(await page.locator('#mv-export').isEnabled(), false);
  const context = page.context();
  let scriptedMs, saved;
  await context.setOffline(true);
  try {
    if (!await page.locator('#mission-examples').evaluate(item => item.open)) await page.locator('#mission-examples summary').click();
    await page.locator('[data-goal="endpoint"]').click();
    const result = page.locator('#goal-result');
    assert.equal(await result.getAttribute('data-record'), 'shift-autonomous-endpoint');
    assert.equal(await result.getAttribute('data-action'), 'demo');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'goal-result-title');
    assert.match(await page.locator('#goal-ambition').innerText(), /endpoint|service d’IA/i);
    assert.equal(await result.locator('#goal-source').getAttribute('href') !== '#mv-better', true);
    assert.match(await result.locator('[data-goal-fact="alternative"]').innerText(), /SQLite/);
    assert.match(await result.locator('#goal-evidence-state').innerText(), /ABSTAIN|abstention/i);
    await page.locator('#goal-action').click();
    const output = page.locator('#mv-screen-result');
    await output.waitFor({state:'visible'});
    assert.match(await output.innerText(), /140/);
    assert.match(await output.innerText(), /ABSTAIN|abstention/i);
    assert.match(await output.innerText(), /demonstration|démonstration/i);
    assert.match(await output.innerText(), /SQLite/);
    assert.match(await page.locator('.mf-steps [aria-current="step"]').innerText(), /Result|Résultat/);
    assert.equal(await page.locator('#my-frontier').isVisible(), true);
    assert.equal(await page.locator('#mv-tools').isVisible(), false);
    const metric = await output.locator('.mf-result-metric strong').boundingBox();
    const bar = await page.locator('.mf-bar').boundingBox();
    assert.ok(metric.y >= bar.y + bar.height, 'The sticky header must not obscure the outcome');
    await capture(page, language, width, 'guided-result');
    await output.locator('summary').press('Enter');
    assert.match(await output.locator('.mv-plan').innerText(), /100[\s\S]*500/);
    assert.match(await output.locator('details').innerText(), /147\.612074/);
    assert.match(await output.locator('a').last().getAttribute('href'), /^https:\/\/results\.mlcommons\.org\//);
    await output.locator('summary').press('Enter');
    assert.equal(await page.locator('#mv-export').isEnabled(), false);
    await page.locator('#mv-keep-result').click();
    assert.equal(await page.locator(':focus').getAttribute('id'), 'mv-consent');
    await page.locator('#mv-consent').check();
    await page.locator('#mv-consent').uncheck();
    assert.equal(await page.locator('#mv-export').isEnabled(), false);
    await page.locator('#mv-consent').check();
    const download = page.waitForEvent('download');
    await page.locator('#mv-export').click();
    const receipt = await readFile(await (await download).path());
    const proof = JSON.parse(receipt);
    assert.equal(proof.receipt.verification, 'matched-frozen-independent-sqlite-reference');
    assert.equal(proof.receipt.recorded_highest_load, 140);
    assert.equal(proof.receipt.complete_cost, null);
    assert.equal(proof.receipt.realized_member_value, null);
    assert.ok(!receipt.includes(Buffer.from('GB300')));
    assert.ok(!receipt.includes(Buffer.from('0x' + '12'.repeat(20))));
    await destination(page, 'mv-results');
    assert.equal(await page.locator('#mf-current-result').isVisible(), true);
    await page.locator('#mv-import').setInputFiles({name:'proof.json',mimeType:'application/json',buffer:receipt});
    await page.waitForFunction(() => document.getElementById('mv-receipt-status').textContent.includes('SQLite'));
    scriptedMs = Math.round(performance.now() - started);
    assert.ok(scriptedMs < 180_000);
    proof.receipt.recorded_highest_load = 141;
    await page.locator('#mv-import').setInputFiles(content('changed.json', proof));
    await page.waitForFunction(lang => document.getElementById('mv-receipt-status').textContent.includes(
      lang === 'fr' ? 'invalide' : 'altered'), language);
    proof.sha256 = await page.evaluate(async receipt => {
      const {fingerprint} = await import(new URL('outcome-receipt.mjs', location.href).href);
      return fingerprint(receipt);
    }, proof.receipt);
    await page.locator('#mv-import').setInputFiles(content('rehashed.json', proof));
    await page.waitForFunction(lang => document.getElementById('mv-receipt-status').textContent.includes(
      lang === 'fr' ? 'invalide' : 'altered'), language);

    await matchGoal(page, fr ? 'Retrouver une prévision NOAA' : 'Find a historical NOAA forecast',
      'shift-archive-point', 'tool');
    await capture(page, language, width, 'goal-match');
    await page.locator('#goal-action').click();
    assert.equal(await page.locator('#tool-archive .mf-instructions').evaluate(el => el.open), true);
    await matchGoal(page, fr ? 'Prévision NOAA hors ligne' : 'Retrieve a NOAA forecast offline',
      'shift-archive-point', 'review');
    await matchGoal(page, fr ? 'latence Endpoint pour du trafic réel' : 'Endpoint latency for real traffic',
      'shift-autonomous-endpoint', 'review');
    await matchGoal(page, fr ? 'Reconstituer une mesure manquante par processus gaussien' : 'Reconstruct a missing measurement with a Gaussian process',
      'shift-measurement-gap', 'review');
    assert.match(await result.locator('#goal-evidence-state').innerText(), /falsified|réfuté/i);
    const typed = 'NOAA';
    await matchGoal(page, typed, 'shift-archive-point', 'tool');
    await destination(page, 'mv-results');
    await page.locator('#goal-keeper summary').click();
    const goalDownload = page.waitForEvent('download');
    await page.locator('#goal-export').click();
    saved = JSON.parse(await readFile(await (await goalDownload).path()));
    assert.deepEqual(Object.keys(saved).sort(), ['goal','pin','schema']);
    assert.deepEqual(saved.goal, {text:typed});
    assert.equal(saved.pin.id, 'shift-archive-point');
    await page.locator('#goal-import').setInputFiles(content('goal.json', saved));
    await page.waitForFunction(lang => document.getElementById('goal-status').textContent.includes(
      lang === 'fr' ? 'concorde' : 'matches today'), language);
    const old = {...saved, pin:{...saved.pin, review:'0'.repeat(64)}};
    await destination(page, 'mv-results');
    await page.locator('#goal-import').setInputFiles(content('older.json', old));
    await page.waitForFunction(lang => document.getElementById('goal-status').textContent.includes(
      lang === 'fr' ? 'a changé' : 'has changed'), language);
    const missing = {...saved, pin:{...saved.pin, id:'removed-evidence'}};
    await destination(page, 'mv-results');
    await page.locator('#goal-import').setInputFiles(content('missing.json', missing));
    await page.waitForFunction(lang => document.getElementById('goal-status').textContent.includes(
      lang === 'fr' ? 'absentes' : 'unavailable'), language);
    await destination(page, 'mv-results');
    await page.locator('#goal-import').setInputFiles(content('invalid.json', {wallet:'invalid'}));
    await page.waitForFunction(lang => document.getElementById('goal-file-status').textContent.includes(
      lang === 'fr' ? 'Impossible' : 'could not be opened'), language);
    const unfamiliar = fr ? 'Accorder un harmonica avec de la cire d’abeille' : 'Tune a harmonica reed with beeswax';
    await matchGoal(page, unfamiliar, null);
    assert.equal(await page.locator('#mission-ambition').textContent(), unfamiliar);
    assert.ok((await page.locator('#mission-next').innerText()).trim());
    await page.locator('#mission-prompt').waitFor({state:'visible'});
  } finally {
    await context.setOffline(false);
  }
  const [viewportWidth, renderedWidth] = await page.evaluate(
    () => [document.documentElement.clientWidth, document.documentElement.scrollWidth]);
  assert.ok(renderedWidth <= viewportWidth);
  return {scriptedMs, saved};
}

async function rejectBrokenRun(page, language) {
  const fr = language === 'fr';
  if (await page.locator('#frontier-mission-panel').isVisible()) await page.locator('#mission-new').click();
  // Fail only the final result-digest call inside this isolated browser fixture.
  await page.evaluate(() => {
    const original = crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest = async (algorithm, payload) => {
      if (new TextDecoder().decode(payload).includes('frontier/endpoint-result-v1')) throw Error('test interruption');
      return original(algorithm, payload);
    };
    window.restoreScreenDigest = () => { crypto.subtle.digest = original; };
  });
  if (!await page.locator('#mission-examples').evaluate(item => item.open)) await page.locator('#mission-examples summary').click();
  await page.locator('#mf-quick-run').click();
  await page.locator('#goal-action').click();
  await page.waitForFunction(phrase => document.getElementById('mv-run-status').textContent.includes(phrase),
    fr ? 'interrompue' : 'interrupted');
  assert.equal(await page.locator('#mv-screen-result').isVisible(), false);
  assert.equal(await page.locator('#mv-export').isEnabled(), false);
  await page.evaluate(() => window.restoreScreenDigest());
  await page.locator('#goal-action').click();
  await page.locator('#mv-screen-result').waitFor({state:'visible'});
  assert.match(await page.locator('#mv-screen-result').textContent(), /140/);
}

async function doubleFlywheel(page, language, width, reject) {
  const host=page.locator('#double-flywheel');
  await page.locator('#my-frontier a[href="#double-flywheel"]').press('Enter');
  await host.waitFor({state:'visible'});
  assert.equal(await page.locator('#my-frontier').isVisible(), false);
  assert.equal(await page.locator(':focus').getAttribute('id'), 'df-title');
  assert.equal(await host.locator('[data-df="start"]').count(), 1);
  const action=host.locator('[data-df="start"]');
  const stage=host.locator('[data-df="stage"]');
  assert.equal(await stage.isVisible(),false);
  if(reject){
    await host.locator('.df-control summary').click();
    await host.locator('[data-df="reject"]').check();
  }
  const allReady=await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
  assert.equal(allReady,true);
  for(let i=0;i<4;i++){
    if(i===3)assert.match(await action.textContent(), /Open the next frontier|Ouvrir la prochaine frontière/);
    await action.press('Enter');
    assert.equal(await host.locator('[data-df-phase][aria-current="step"]').count(), 1);
    assert.equal(await page.locator(':focus').getAttribute('data-df'),'title');
    const readable=await host.locator('[data-df="title"]').evaluate(el=>{
      const title=el.getBoundingClientRect(), nav=document.querySelector('.mf-bar').getBoundingClientRect();
      return title.top >= nav.bottom-1 && title.bottom <= innerHeight;
    });
    assert.equal(readable,true,`Conclave heading obscured: ${language} / ${width}px / phase ${i} / reject ${reject}`);
    if(i===1)assert.match(await host.locator('.df-sky').innerText(),reject
      ?/NO REPEAT CONFIRMED|AUCUNE RÉPÉTITION CONFIRMÉE/:/29 h/);
  }
  const finale=host.locator('[data-df="finale"]');
  const audit=host.locator('[data-df="audit"]');
  const ledger=host.locator('[data-df="ledger"]');
  assert.equal(await finale.isVisible(), !reject);
  assert.equal(await ledger.isVisible(), false);
  if(!reject) {
    assert.deepEqual(await Promise.all(['tool-budget','tool-cost','fund-budget','fund-cost','both-budget','both-cost','spare']
      .map(key=>finale.locator('[data-df="'+key+'"]').textContent())), ['5','6','9','10','9','6','3']);
    assert.deepEqual(await finale.locator('.df-counter-verdict').allTextContents(), language==='fr'
      ? ['Bloqué','Bloqué','Le cycle s’ouvre'] : ['Blocked','Blocked','Next cycle opens']);
    const chamber=finale.locator('[data-df=chamber]');
    const tool=chamber.locator('.df-switch-tool'), fund=chamber.locator('.df-switch-fund');
    const state=async (mode,budget,cost,open)=>{
      assert.equal(await chamber.locator('.df-reactor').getAttribute('data-mode'),mode);
      assert.equal(await chamber.locator('[data-df-out=budget]').textContent(),String(budget));
      assert.equal(await chamber.locator('[data-df-out=cost]').textContent(),String(cost));
      assert.equal(await chamber.locator('.df-reveal-line').isVisible(),open);
      assert.equal(await chamber.locator('.df-trace-v').evaluate(el=>getComputedStyle(el).animationName),'none');
    };
    await state('cold',5,10,false);
    await tool.press('Enter');
    await state('tool',5,6,false);
    await tool.press('Enter');
    await fund.press('Space');
    await state('fund',9,10,false);
    await tool.press('Enter');
    await state('open',9,6,true);
    assert.match(await chamber.locator('[data-df-out=signal]').innerText(),/37 h · 7\/7/);
    assert.match(await chamber.locator('.df-second-sky').innerText(),/37 h/);
    assert.equal(await tool.getAttribute('aria-pressed'),'true');
    assert.equal(await fund.getAttribute('aria-pressed'),'true');
    await tool.press('Enter');
    await state('fund',9,10,false);
    await tool.press('Enter');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    await capture(page, language, width, 'double-flywheel');
  } else {
    assert.equal(await finale.locator('[data-df=spare]').textContent(),'');
  }
  await audit.locator('summary').click();
  assert.equal(await ledger.isVisible(),true);
  const {receipt,observatory}=JSON.parse(await host.locator('[data-df="raw"]').textContent());
  assert.equal(observatory.first.accepted,!reject);
  assert.equal(observatory.second?.candidate.period,reject?undefined:37);
  assert.equal(receipt.acceptedFirst,!reject);
  assert.equal(receipt.receipts,reject?0:13);
  assert.equal(receipt.budget2,reject?5:9);
  assert.equal(receipt.retainedEligible,!reject);
  assert.equal(receipt.freshEligible,false);
  assert.equal(await stage.isVisible(),true);
  // Leave a completed state while going back; the wallet session lock must clear it.
  await destination(page,'my-frontier');
}

async function conclaveDoor(browser, language) {
  const page=await browser.newPage({viewport:dimensions(language==='fr'?390:1440),reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.addInitScript(fakeWallet);
    const participantRequests=[];
    page.on('request',request=>{if(request.url().includes('/conclave-participant/'))participantRequests.push(request.url());});
    const r=await page.goto(new URL('../frontier-conclave.html',base).href);
    assert.equal(r.status(),200);
    assert.equal(await page.locator('#conclave-edition').count(),0);
    assert.equal(participantRequests.length,0);
    assert.equal(await page.locator('#member').isVisible(),false);
    assert.equal(await page.locator('#double-flywheel').count(),0);
    assert.equal(await page.locator('#dossier').isVisible(),false);
    assert.equal(await page.locator('#conclave-vision').isVisible(),true);
    assert.equal(await page.locator('.gold-action').first().isVisible(),true);
    const visuals=new URL('../conclave-visuals/',base);
    const artReceipt=await page.request.get(new URL('edition.json',visuals).href);
    assert.equal(artReceipt.status(),200);
    const artMeta=await artReceipt.json();
    assert.ok(['production-2026-11-28','celestial-2026-11-28','existing-conclave'].includes(artMeta.artwork));
    await artReceipt.dispose();
    for(const file of ['arrival.webp','flywheel.webp','sanctum.webp','horizon.webp']){
      const response=await page.request.get(new URL(file,visuals).href);
      assert.equal(response.status(),200,file);
      const body=await response.body();
      assert.equal(createHash('sha256').update(body).digest('hex'),artMeta.sha256[file],file);
      await response.dispose();
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(language==='fr') {
      await page.locator('[data-entrance-lang=fr]').click();
      assert.equal(await page.locator('html').getAttribute('lang'),'fr');
      assert.match(await page.locator('#vision-title').innerText(),/Inventer la capacité/);
      await page.locator('[data-club-lang=en]').click();
      assert.equal(await page.locator('html').getAttribute('lang'),'en');
      await page.locator('[data-club-lang=fr]').click();
    }
    const width=language==='fr'?390:1440;
    await page.locator('#top').scrollIntoViewIfNeeded();
    await capture(page,language,width,'conclave-entrance');
    if(language==='fr'){
      await page.setViewportSize({width:320,height:740});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.ok(await page.locator('#top h1').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await capture(page,language,320,'conclave-entrance');
      await page.setViewportSize(dimensions(width));
    }
    const go=page.locator('#conclave-club-enter');
    const label=page.locator('#conclave-club-label');
    await label.fill('frontier-check');
    await page.evaluate(()=>{window.walletScenario.clubOwner='0x'+'34'.repeat(20);});
    await go.click();
    await page.waitForFunction(()=>document.getElementById('conclave-club-status').textContent.match(/does not own|ne détient pas/)&&!document.getElementById('conclave-club-enter').disabled);
    assert.equal(await page.locator('#member').isVisible(),false);
    assert.equal(await page.evaluate(()=>window.walletScenario.signed.length),0);
    assert.equal(await page.locator('#conclave-edition').count(),0);
    assert.equal(participantRequests.length,0);
    await page.evaluate(()=>{delete window.walletScenario.clubOwner;});
    await go.click();
    const host=page.locator('#double-flywheel');
    await host.waitFor({state:'visible'});
    const edition=page.locator('#conclave-edition[data-conclave-edition-ready="true"]');
    await edition.waitFor({state:'visible'});
    assert.equal(await edition.getAttribute('lang'),language);
    assert.equal(await edition.locator('.ce-card').count(),7);
    assert.equal(await edition.locator('.ce-primary').count(),1);
    assert.equal(await edition.locator('.ce-head .ce-primary').count(),1,'Immediate collection action belongs in the welcome');
    assert.equal(await edition.locator('.ce-head .ce-secondary').count(),1,'Offline action belongs in the welcome');
    assert.ok(await edition.locator('.ce-primary').evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}),'Collection action must be visible immediately after sign-in');
    const editionReceipt=await page.request.get(new URL('../conclave-participant/edition.json',base).href);
    assert.equal(editionReceipt.status(),200);
    const memberMeta=await editionReceipt.json();
    await editionReceipt.dispose();
    const current=memberMeta.archive==='AGI-CLUB-OMEGA-PARTICIPANT-PRODUCTION.zip';
    assert.ok(["AGI-CLUB-OMEGA-PARTICIPANT-PRODUCTION.zip","AGI-CLUB-OMEGA-PARTICIPANT-FINAL.zip"].includes(memberMeta.archive));
    assert.equal(await edition.getAttribute('data-conclave-edition'),current?'production':'founding');
    assert.equal(await edition.locator('.ce-secondary').getAttribute('href'),'https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/releases/download/frontier-conclave-participant-v2026.11.28/'+memberMeta.archive);
    assert.equal(memberMeta.sha256,current?'79d62975b108be36c99caf321951eb34200e9b5a6e07980e5b178f02aa448152':'c08b5e3432c2d5896e8f8d72845189947869acbef0fdc653540269e2aa155fa0');
    if(current){
      assert.equal(artMeta.artwork,'production-2026-11-28');
      const portal=await page.request.get(new URL('../conclave-participant/AGI-CLUB-DOUBLE-FLYWHEEL/START-HERE.html',base).href);
      assert.equal(portal.status(),200);const html=await portal.text();
      assert.ok(html.includes('Production-Member-Guide.pdf')&&!html.includes('TELEPROMPTER')&&!html.includes('.pptx'));
      await portal.dispose();
      assert.equal(memberMeta.web_layout?.repair,'landscape-card-intrinsic-height');
      assert.equal(memberMeta.web_layout.source_css_sha256,'6e31bc1ae3183b20d47961216cd6c6d30934969ee486824a30adc892882b9b3a');
      assert.equal(memberMeta.web_layout.published_css_sha256,'0e4c5e7062c0b53c02b721c8f10fa42465b081bd878ebd7475527850f6fdfca8');
      const portalBase=new URL('../conclave-participant/AGI-CLUB-DOUBLE-FLYWHEEL/',base);
      const styleResponse=await page.request.get(new URL('assets/production.css',portalBase).href);
      assert.equal(styleResponse.status(),200);
      assert.equal(createHash('sha256').update(await styleResponse.body()).digest('hex'),memberMeta.web_layout.published_css_sha256);
      await styleResponse.dispose();
      const manifestResponse=await page.request.get(new URL('SHA256SUMS-COLLECTION.txt',portalBase).href);
      assert.equal(manifestResponse.status(),200);
      const publishedManifest=await manifestResponse.body();
      assert.equal(createHash('sha256').update(publishedManifest).digest('hex'),memberMeta.web_layout.published_manifest_sha256);
      assert.ok(publishedManifest.toString().includes(memberMeta.web_layout.published_css_sha256+'  assets/production.css'));
      await manifestResponse.dispose();
      const collectionPage=await browser.newPage({viewport:dimensions(width),reducedMotion:'reduce'});
      try{
        const target=new URL(language==='fr'?'START-HERE-FR.html':'START-HERE.html',portalBase);
        target.hash='collection';
        const response=await collectionPage.goto(target.href);
        assert.equal(response.status(),200);
        assert.equal(await collectionPage.locator('html').getAttribute('lang'),language);
        for(const vw of (language==='fr'?[390,320]:[1440,1024])){
          await collectionPage.setViewportSize(dimensions(vw));
          await collectionPage.locator('#collection').scrollIntoViewIfNeeded();
          const result=await collectionPage.locator('#collection .card > img').evaluateAll(async images=>{
            await Promise.all(images.map(async img=>{img.loading='eager';await img.decode();}));
            return {fits:document.documentElement.scrollWidth<=innerWidth+1,
              items:images.map(img=>{const r=img.getBoundingClientRect();
                return {w:r.width,h:r.height,loaded:img.naturalWidth>0};})};
          });
          assert.equal(result.items.length,6);
          assert.ok(result.fits,'Participant collection must fit the viewport');
          for(const image of result.items){
            assert.ok(image.loaded&&image.w>0&&image.h>0);
            assert.ok(Math.abs(image.h-image.w*9/16)<2,'Collection artwork must retain its landscape aspect ratio: '+JSON.stringify(image));
          }
          await capture(collectionPage,language,vw,'conclave-participant-collection');
        }
      }finally{await collectionPage.close();}
    }
    for(const href of await edition.locator('.ce-card, .ce-primary').evaluateAll(nodes=>nodes.map(node=>node.href))){
      const response=await page.request.head(href);
      assert.equal(response.status(),200,href);
      await response.dispose();
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.match(await host.locator('#df-title').innerText(),/First Light|Première Lumière/);
    assert.equal(await page.locator('#top').isVisible(),false);
    assert.equal(await page.locator('#conclave-vision').isVisible(),false);
    assert.equal(await edition.locator('.ce-head').isVisible(),true);
    await edition.locator('.ce-head').scrollIntoViewIfNeeded();
    await capture(page,language,width,'conclave-sanctum');
    const start=host.locator('[data-df=start]');
    for(let i=0;i<4;i++)await start.press('Enter');
    await host.locator('.df-switch-tool').press('Space');
    await host.locator('.df-switch-fund').press('Enter');
    assert.match(await host.locator('.df-second-sky').innerText(),/37 h/);
    assert.equal(await page.evaluate(()=>window.walletScenario.signed.length),1);
    const methods=await page.evaluate(()=>window.walletScenario.methods);
    assert.ok(!methods.some(m=>m==='eth_sendTransaction'||m==='wallet_switchEthereumChain'));
    await edition.locator('.ce-shortcuts a[href="#dossier"]').click();
    assert.equal(await page.locator('.founding-archive').getAttribute('open'),'');
    assert.equal(await page.locator('#dossier').isVisible(),true);
    await page.locator('#conclave-club-lock').click();
    assert.equal(await page.locator('.founding-archive').getAttribute('open'),null);
    assert.equal(await page.locator('#conclave-vision').isVisible(),true);
    assert.equal(await page.locator('#conclave-edition').count(),0);
    assert.equal(await host.count(),0);
    assert.equal(await page.locator('#dossier').isVisible(),false);
    assert.deepEqual(errors,[]);
    checks.push({type:'club-only-conclave-door',language});
  }finally{await page.close();}
}

async function productivePortfolioJourney(page, language, width) {
  const root = page.locator('#opportunity-portfolio');
  const requests = [];
  const errors = [];
  const origin = new URL(base).origin;
  const observe = request => {
    const url = new URL(request.url());
    if (request.method() === 'POST' || (/^https?:$/u.test(url.protocol) && url.origin !== origin)) requests.push(request.url());
  };
  const error = event => errors.push(event.message);
  page.on('request', observe);
  page.on('pageerror', error);
  try {
    assert.equal(await root.isVisible(), true);
    assert.deepEqual(await root.locator('[data-opportunity-id]').evaluateAll(nodes => nodes.map(node => node.dataset.opportunityId)),
      ['capacity-rights', 'adaptive-engineering', 'regenerating-software', 'capacity-genesis']);
    assert.equal(await page.evaluate(() => localStorage.getItem('frontier.opportunity-portfolio.v1')), null);

    await root.locator('[data-opportunity-id="capacity-genesis"]').click();
    await page.locator('#portfolio-investigate').click();
    const discoveryBrief = await page.locator('#portfolio-brief').inputValue();
    const discovery = JSON.parse(discoveryBrief.slice(discoveryBrief.indexOf('\n\n{') + 2));
    assert.equal(discovery.opportunity.id, 'capacity-genesis');
    assert.equal(discovery.opportunity.evidenceKind, 'local-experiment');
    assert.deepEqual(discovery.opportunity.capabilities, ['engineering','science','verification','coordination']);
    assert.deepEqual(discovery.opportunity.assetIds, ['capacity-genesis-instrument']);
    assert.deepEqual(discovery.retainedMeans.map(asset => [asset.id,asset.maturity,asset.access]),
      [['capacity-genesis-instrument','tested','public-reusable']]);
    assert.match(discovery.retainedMeans[0].sourceUrl, /\/tree\/main\/campaign\/connection-discovery-20261129/);
    assert.ok(discovery.opportunity.sources.includes(discovery.retainedMeans[0].sourceUrl));
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(), false);
    await page.locator('#portfolio-use-frontier').click();
    assert.equal(await page.locator('#my-frontier').isVisible(), true);
    assert.equal(await page.locator('#goal-text').inputValue(), discoveryBrief);
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(), false, 'a seeded discovery handoff prepares research without running a mission');
    await page.locator('.mf-destinations a[href="#economic-workspace"]').click();
    await root.locator('[data-opportunity-id="capacity-rights"]').click();
    await page.locator('#portfolio-tab-frontier').click();
    await page.locator('#portfolio-signal-title').fill('Browser fixture: native inference advance');
    await page.locator('#portfolio-signal-summary').fill('Authored workflow fixture: native adoption could remove a capture advantage. No external result is asserted.');
    await page.locator('#portfolio-signal-date').fill('2026-11-29');
    await page.locator('#portfolio-signal-effect').selectOption('challenges');
    await page.locator('#portfolio-signal-capabilities input[value="inference"]').check();
    await page.locator('#portfolio-signal-save').click();
    assert.deepEqual(await root.locator('[data-reopen-id]').evaluateAll(nodes => nodes.map(node => node.dataset.reopenId)), ['capacity-rights']);
    await root.locator('[data-reopen-id="capacity-rights"] button').click();
    assert.equal(await page.locator('#portfolio-decision').inputValue(), 'investigate', 'a new signal must not silently choose the judgment');
    await page.locator('#portfolio-decision').selectOption('park');
    await page.locator('#portfolio-reason').fill('Fixture judgment: inspect direct native adoption before preferring this construction.');
    await page.locator('#portfolio-exceptional').fill('Repeatable transformation could help a different successor.');
    await page.locator('#portfolio-weakness').fill('The strongest native alternative may already deliver the same outcome.');
    await page.locator('#portfolio-reviewed-signals input').check();
    await page.locator('#portfolio-judge').click();
    await page.locator('#portfolio-tab-frontier').click();
    assert.equal(await root.locator('[data-reopen-id]').count(), 0);

    await page.locator('#portfolio-tab-means').click();
    await page.locator('#portfolio-new-asset').click();
    await page.locator('#portfolio-asset-title').fill('Browser fixture replay procedure');
    await page.locator('#portfolio-asset-description').fill('A proposed matched replay recipe entered solely to exercise retention.');
    await page.locator('#portfolio-asset-limits').fill('Fixture only. No observed transfer or right is established.');
    await page.locator('#portfolio-asset-opportunities input[value="capacity-rights"]').check();
    await page.locator('#portfolio-asset-save').click();
    assert.equal(await page.locator('#portfolio-assets [data-asset-id]').count(), 6);
    const retainedAssetId = await page.locator('#portfolio-assets [data-asset-id]').last().getAttribute('data-asset-id');
    await page.locator(`#portfolio-assets [data-asset-id="${retainedAssetId}"] .mv-actions button`).click();
    await page.locator('#portfolio-asset-description').fill('Revised browser fixture replay procedure: preserve this same record and its opportunity link.');
    await page.locator('#portfolio-asset-save').click();
    assert.equal(await page.locator('#portfolio-assets [data-asset-id]').count(), 6, 'editing retained means must update its existing identity');
    assert.match(await page.locator(`#portfolio-assets [data-asset-id="${retainedAssetId}"]`).innerText(), /Revised browser fixture replay procedure/);

    await page.locator('#portfolio-tab-opportunities').click();
    await root.locator('[data-opportunity-id="capacity-rights"]').click();
    await page.locator('#portfolio-successor').click();
    assert.equal(await page.locator('#portfolio-asset-links input:checked').count(), 3);
    await page.locator('#portfolio-title').fill('Browser fixture successor');
    const inert = 'A fresh fixture outcome <img src=x onerror="window.__portfolioInjected=1">';
    await page.locator('#portfolio-outcome').fill(inert);
    await page.locator('#portfolio-opportunity-save').click();
    assert.equal(await root.locator('[data-opportunity-id]').count(), 5);
    const successorId = await root.locator('[data-opportunity-id][aria-pressed="true"]').getAttribute('data-opportunity-id');
    assert.equal(await root.locator('img[src="x"]').count(), 0);
    assert.equal(await page.evaluate(() => window.__portfolioInjected), undefined);
    await page.locator('#portfolio-investigate').click();
    const prepared = await page.locator('#portfolio-brief').inputValue();
    assert.ok(prepared.includes('Browser fixture successor'));
    assert.ok(prepared.includes('Browser fixture replay procedure'));
    assert.equal(await page.locator('#portfolio-brief').evaluate(node => node.readOnly), true);
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(), false);

    await page.locator('#portfolio-tab-compete').click();
    await page.locator('#portfolio-incumbent').selectOption('capacity-rights');
    await page.locator('#portfolio-challenger').selectOption(successorId);
    await page.locator('#portfolio-challenge-comparison').fill('Compare the same useful outcome and give both routes the same workload and ordinary reuse.');
    await page.locator('#portfolio-challenge-verdict').selectOption('unresolved');
    await page.locator('#portfolio-challenge-reason').fill('This browser fixture records a comparison; it does not declare a winner.');
    await page.locator('#portfolio-challenge-save').click();
    assert.equal(await page.locator('#portfolio-challenge-history article').count(), 1);
    assert.equal(await page.locator('#portfolio-brief-panel').isVisible(), false, 'a changed portfolio invalidates the earlier prepared brief');
    assert.equal(await page.evaluate(() => localStorage.getItem('frontier.opportunity-portfolio.v1')), null, 'edits are not silently persisted');

    const download = page.waitForEvent('download');
    await page.locator('#portfolio-export').click();
    const portfolio = JSON.parse((await readFile(await (await download).path())).toString());
    assert.equal(portfolio.schema, 'frontier/opportunity-portfolio-v1');
    assert.equal(portfolio.opportunities.length, 5);
    assert.equal(portfolio.assets.length, 6);
    assert.deepEqual(portfolio.opportunities.find(record => record.id === 'capacity-genesis'), discovery.opportunity);
    assert.deepEqual(portfolio.assets.find(record => record.id === 'capacity-genesis-instrument'), discovery.retainedMeans[0]);
    const retainedAsset = portfolio.assets.find(record => record.id === retainedAssetId);
    assert.equal(retainedAsset.description, 'Revised browser fixture replay procedure: preserve this same record and its opportunity link.');
    assert.ok(retainedAsset.opportunityIds.includes('capacity-rights'));
    assert.equal(portfolio.signals.length, 1);
    assert.equal(portfolio.judgments.length, 1);
    assert.equal(portfolio.challenges.length, 1);
    const successor = portfolio.opportunities.find(record => record.id === successorId);
    assert.equal(successor.outcome, inert);
    assert.deepEqual(successor.parentIds, ['capacity-rights']);
    assert.equal(portfolio.opportunities.find(record => record.id === 'capacity-rights').status, 'park');
    assert.equal(portfolio.challenges[0].verdict, 'unresolved');

    await page.locator('#portfolio-save-device').click();
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('frontier.opportunity-portfolio.v1'))), portfolio);
    await page.locator('#portfolio-restore').click();
    await page.locator('#portfolio-import-confirm').waitFor({state:'visible'});
    await page.locator('#portfolio-clear').click();
    await page.locator('#portfolio-clear-confirm').click();
    assert.equal(await root.locator('[data-opportunity-id]').count(), 0);
    assert.equal(await page.locator('#portfolio-import-review').evaluate(node => node.hidden), true, 'clear cancels any earlier import confirmation');
    await page.locator('#portfolio-restore').click();
    await page.locator('#portfolio-import-confirm').waitFor({state:'visible'});
    assert.equal(await root.locator('[data-opportunity-id]').count(), 0, 'restore is reviewed before replacing the open portfolio');
    await page.locator('#portfolio-import-confirm').click();
    assert.equal(await root.locator('[data-opportunity-id]').count(), 5);
    await page.locator('#portfolio-file').setInputFiles(content('unsupported.json', {...portfolio, revenue:1000000}));
    await page.waitForFunction(() => /unchanged|inchangé/u.test(document.getElementById('portfolio-status').textContent));
    assert.equal(await root.locator('[data-opportunity-id]').count(), 5);
    await page.locator('#portfolio-file').setInputFiles(content('portfolio.json', portfolio));
    await page.locator('#portfolio-import-confirm').waitFor({state:'visible'});
    await page.locator('#portfolio-import-confirm').click();
    assert.equal(await page.locator('#portfolio-challenge-history article').count(), 1);
    // File reads can finish in a different order from the member's selection.
    // The newer selection owns the pending review; the older result is inert.
    await page.evaluate(() => {
      window.portfolioNativeFileText = File.prototype.text;
      window.portfolioPendingReads = [];
      File.prototype.text = function() {
        return new Promise(resolve => window.portfolioPendingReads.push({name:this.name,resolve}));
      };
    });
    try {
      const empty = {schema:portfolio.schema,opportunities:[],assets:[],signals:[],judgments:[],challenges:[]};
      await page.locator('#portfolio-file').setInputFiles(content('older.json', empty));
      await page.locator('#portfolio-file').setInputFiles(content('newer.json', portfolio));
      await page.waitForFunction(() => window.portfolioPendingReads.length === 2);
      await page.evaluate(raw => window.portfolioPendingReads[1].resolve(raw), JSON.stringify(portfolio));
      await page.locator('#portfolio-import-confirm').waitFor({state:'visible'});
      const pendingReview = await page.locator('#portfolio-import-review').innerText();
      await page.evaluate(async raw => { window.portfolioPendingReads[0].resolve(raw); await Promise.resolve(); }, JSON.stringify(empty));
      assert.equal(await page.locator('#portfolio-import-review').innerText(), pendingReview);
      await page.locator('#portfolio-import-confirm').click();
      assert.equal(await root.locator('[data-opportunity-id]').count(), 5);
    } finally {
      await page.evaluate(() => {
        File.prototype.text = window.portfolioNativeFileText;
        delete window.portfolioNativeFileText;
        delete window.portfolioPendingReads;
      });
    }
    await root.locator('.portfolio-storage summary').click();
    await page.locator('#portfolio-forget').click();
    assert.equal(await page.evaluate(() => localStorage.getItem('frontier.opportunity-portfolio.v1')), null);

    await page.locator('#portfolio-tab-opportunities').click();
    await root.locator(`[data-opportunity-id="${successorId}"]`).click();
    await page.locator('#portfolio-investigate').click();
    const handoff = await page.locator('#portfolio-brief').inputValue();
    await page.locator('#portfolio-use-frontier').click();
    assert.equal(await page.locator('#my-frontier').isVisible(), true);
    assert.equal(await page.locator('#goal-text').inputValue(), handoff);
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(), false, 'preparation must not run or replace a mission');
    await page.locator('.mf-destinations a[href="#economic-workspace"]').click();
    await page.locator('#portfolio-tab-opportunities').click();
    await root.scrollIntoViewIfNeeded();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    await capture(page, language, width, 'productive-portfolio');
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
    checks.push({kind:'productive-opportunity-portfolio',language,width,
      seededCandidates:4,sourceBackedDiscoveryHandoff:true,signalReopensWithoutAutomaticJudgment:true,retainedMeansAndSuccessor:true,
      challengeSnapshots:true,portableImportExport:true,explicitDeviceSaveRestore:true,
      inertImportedText:true,unsupportedImportPreservesWork:true,orderedAsyncImport:true,
      staleBriefInvalidated:true,stagedMissionWithoutExecution:true});
  } finally {
    page.off('request', observe);
    page.off('pageerror', error);
  }
}

async function walletPaths(browser, language, width) {
  const page = await browser.newPage({ viewport:dimensions(width), reducedMotion:'reduce' });
  try {
    await page.clock.install();
    await page.addInitScript(fakeWallet);
    const response = await page.goto(base + (language === 'fr' ? 'fr.html' : ''));
    assert.equal(response.status(), 200);
    const token = page.locator('[data-connect="token"]');
    const club = page.locator('[data-connect="club"]');
    const clubPortal = page.locator('#enter-club');
    const member = page.locator('#member');
    const brief = page.locator('#brief-content');
    const tokenDenied = language === 'fr' ? /ne satisfait/ : /does not meet/;
    const clubDenied = language === 'fr' ? /ne détient pas/ : /does not meet/;
    const canceled = language === 'fr' ? /annulée/ : /canceled/;

    await page.evaluate(() => { window.walletScenario.chain = '0x2'; });
    await token.click();
    await page.waitForFunction(regex => new RegExp(regex).test(document.getElementById('status').textContent),
      language === 'fr' ? 'réseau principal Ethereum' : 'Select Ethereum Mainnet');
    assert.equal(await member.isVisible(), false);
    assert.equal(await page.evaluate(() => window.walletScenario.signed.length), 0);
    await page.evaluate(() => { window.walletScenario.chain = '0x1'; });
    await page.evaluate(() => { window.walletScenario.balance = 999_999n; });
    await token.click();
    await page.waitForFunction(regex => new RegExp(regex).test(document.getElementById('status').textContent), tokenDenied.source);
    assert.equal(await member.isVisible(), false);

    await page.evaluate(() => { window.walletScenario.balance = 1_000_000n; window.walletScenario.cancel = true; });
    await token.click();
    await page.waitForFunction(regex => new RegExp(regex).test(document.getElementById('status').textContent), canceled.source);
    assert.equal(await member.isVisible(), false);

    await page.evaluate(() => { window.walletScenario.cancel = false; });
    const started = performance.now();
    await token.click();
    await member.waitFor({ state: 'visible' });
    assert.equal(await page.locator(':focus').getAttribute('id'), 'economic-title');
    assert.equal(await page.locator('#access').isVisible(), false);
    assert.equal(await page.locator('#member-preview').isVisible(), false);
    assert.equal(await page.locator('#member-nav').getAttribute('href'), '#member');
    assert.match(await page.locator('#member-route').innerText(), /\$AGIALPHA/);
    assert.match(await page.locator('#workspace-title').innerText(), /My Frontier|Ma frontière/i);
    assert.equal(await page.locator('#possibility-shifts').isVisible(), false);
    assert.equal(await page.locator('#mf-edition').isVisible(), false);
    assert.equal(await page.locator('[data-member-view]:visible').count(), 1);
    assert.equal(await page.locator('.mf-destinations [aria-current="page"]').getAttribute('href'), '#economic-workspace');
    assert.match(await page.locator('#economic-title').innerText(), language === 'fr' ? /devient possible/u : /becomes possible/u);
    assert.deepEqual(await page.locator('.productive-routes a').evaluateAll(nodes => nodes.map(node=>node.hash)),
      ['#frontier-terminal','#my-frontier','#my-intelligence']);
    assert.equal(await page.locator('#mf-quick-run').isVisible(), false);
    assert.deepEqual(await page.locator('#goal-form + .mv-links a').evaluateAll(nodes => nodes.map(n => n.getAttribute('href'))),
      ['#mv-earlier', '#economic-workspace', '#economic-discovery-lab', '#opportunity-capture']);
    assert.equal(await page.locator('#goal-form + .mv-links #economic-lab-entry').getAttribute('href'), '#economic-discovery-lab');
    assert.match(await page.locator('#goal-submit').innerText(), /Activate FRONTIER Ω|Activer FRONTIER Ω/u);
    await capture(page, language, width, 'arrival-token');
    await destination(page, 'my-frontier');
    const goalInput = await page.locator('#goal-text').boundingBox();
    const goalSubmit = await page.locator('#goal-submit').boundingBox();
    const arrivalViewport = dimensions(width);
    assert.ok([goalInput, goalSubmit].every(box => box && box.y >= 0 && box.y + box.height <= arrivalViewport.height),
      `Member arrival controls must fit within the viewport: ${JSON.stringify({language, viewport:arrivalViewport, goalInput, goalSubmit})}`);
    await page.locator('.mf-destinations a[href="#economic-workspace"]').click();
    await page.locator('#economic-workspace').waitFor({state:'visible'});
    await productivePortfolioJourney(page, language, width);
    await page.locator('.portfolio-instruments > summary').click();
    assert.deepEqual(await page.locator('#economic-example-model .metric-value').allTextContents(),['7','13','72']);
    await page.locator('#economic-example-model input[type=number]').nth(5).fill('0');
    await page.locator('#economic-example-model button').first().click();
    assert.deepEqual(await page.locator('#economic-example-model .metric-value').allTextContents(),['7','7','0']);
    await page.locator('#economic-example-model button').nth(1).click();
    await page.locator('#economic-research-input').fill("Research\n1. A new direction worth investigating\nA new arrangement may improve productive capacity.\nI propose the research designation:\nRESOURCE CAPACITY Ω\nNormal computational capacity per interval\t100 units\nConstrained computational capacity\t70 units\nExisting protected workload\t40 units\nRecurring constrained intervals\t3 out of every 12\nComputational work per new job\t4 units\nEssential immediate work\t1 unit\nPermitted completion delay\t2 intervals\n5. Four opportunities\n01 — RESOURCE CAPACITY Ω\nIncrease useful work.\nRetain: outcome contracts.\n02 — SOFTWARE REGENERATION Ω\nPreserve behavior.\nRetain: executable tests.\n8. Proposed next operation\nMeasure a real workload.\n9. Judgment\nSynthetic example.");
    await page.locator('#economic-analyze').click();
    assert.equal(await page.locator('#economic-review .economic-card').count(),2);
    assert.deepEqual(await page.locator('#economic-review .metric-value').allTextContents(),['7','13','72']);
    await page.locator('#economic-review [data-portfolio-retain]').first().click();
    assert.equal(await page.locator('#portfolio-title').inputValue(), 'RESOURCE CAPACITY Ω');
    assert.equal(await page.locator('#portfolio-opportunities [data-opportunity-id]').count(), 5, 'returned research is staged before retention');
    await page.locator('#portfolio-opportunity-save').click();
    assert.equal(await page.locator('#portfolio-opportunities [data-opportunity-id]').count(), 6);
    await page.locator('#economic-clear').click();
    assert.equal(await page.locator('#economic-research-input').inputValue(),'');
    assert.equal(await page.locator('#economic-review').isVisible(),false);
    assert.equal(await page.locator('#portfolio-opportunities [data-opportunity-id]').count(), 6, 'clearing pasted research preserves its explicitly retained opportunity');
    const factoryLink=await page.locator('#economic-workspace a[href^="economic-tools/asset-factory.html"]').getAttribute('href');
    const factoryPage=await browser.newPage({viewport:dimensions(width)});
    try{const result=await factoryPage.goto(base+factoryLink);assert.equal(result.status(),200);await factoryPage.waitForFunction(()=>document.getElementById('panel-count')?.textContent!=='—');assert.equal(await factoryPage.locator('html').getAttribute('lang'),language);assert.ok(await factoryPage.locator('#geometry svg').count());await factoryPage.locator('#retain-recipe').click();assert.notEqual(await factoryPage.locator('#recipe-identity').textContent(),'—');await factoryPage.locator('#expand-capacity').click();assert.notEqual(await factoryPage.locator('#finish-day').textContent(),'—');}finally{await factoryPage.close();}
    await page.locator('.mf-destinations a[href="#my-frontier"]').click();
    await page.locator('.mf-frontier-paths a[href="#mv-earlier"]').press('Enter');
    assert.equal(await page.locator('#mv-earlier').isVisible(), true);
    assert.equal(await page.locator('#my-intelligence').isVisible(), false);
    assert.equal(await page.locator(':focus').getAttribute('id'), 'mv-earlier-title');
    await page.locator('.mf-destinations a[href="#my-frontier"]').press('Enter');
    await economicLab(page, language, width);
    await doubleFlywheel(page, language, width, false);
    await ownerConnectionJourney(page, language, width);
    if (width === (language === 'fr' ? 390 : 1440)) {
      await proofOfAdvantageJourney(page, language, width);
      await retainedInstrumentJourney(page, language, width);
    }
    await universalMission(page, language, width);
    await missionSourceRecovery(page, language);
    const {scriptedMs, saved} = await guidedJourney(page, language, width, started);
    await rejectBrokenRun(page, language);
    await destination(page, 'mv-earlier');
    await page.locator('#open-brief').click();
    await brief.waitFor({ state: 'visible' });
    assert.match(await brief.innerText(), /1\.2/);
    assert.ok(await brief.locator('a').count() > 0);
    const manifest = await memberWorkbench(page, language);
    const admitted = manifest.briefs.find(row => row.id.startsWith('watch-arxiv-'));
    await matchGoal(page, admitted.source_version, admitted.id, 'review');
    assert.equal(admitted.evidence, 'source-identity-only');

    await foundryJourney(page, language, width);
    await page.locator('.mf-public-link').click();
    assert.equal(await page.locator('#possibility-shifts').isVisible(), true);
    assert.equal(await member.isVisible(), false);
    await page.locator('#member-nav').click();
    assert.equal(await page.locator('#economic-workspace').isVisible(), true);
    assert.equal(await page.locator('#goal-result').getAttribute('data-record'), admitted.id);

    await page.evaluate(() => {
      window.portfolioLockFileText = File.prototype.text;
      File.prototype.text = function() {
        if (this.name !== 'portfolio-after-lock.json') return window.portfolioLockFileText.call(this);
        return new Promise(resolve => { window.portfolioLateRead = resolve; });
      };
    });
    await page.locator('#portfolio-file').setInputFiles(content('portfolio-after-lock.json', {
      schema:'frontier/opportunity-portfolio-v1',opportunities:[],assets:[],signals:[],judgments:[],challenges:[],
    }));
    await page.waitForFunction(() => typeof window.portfolioLateRead === 'function');
    await page.clock.fastForward(301_000);
    await member.waitFor({ state: 'hidden' });
    assert.equal(await brief.textContent(), '');
    assert.equal(await page.locator('#double-flywheel [data-df=raw]').textContent(), '');
    assert.equal(await page.locator('#mv-screen-result').textContent(), '');
    assert.equal(await page.locator('#mv-consent').isChecked(), false);
    assert.equal(await page.locator('#goal-text').inputValue(), '');
    assert.equal(await page.locator('#opportunity-portfolio').textContent(), '');
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(), false);
    assert.equal(await page.locator('#mission-ambition').textContent(), '');
    assert.equal(await page.locator('#foundry-objective').inputValue(), '');
    assert.equal(await page.locator('#foundry-comparison').textContent(), '');
    assert.equal(await page.locator('#foundry-library-items li').count(), 0);
    assert.equal(await page.locator('#foundry-study-outcomes dd').count(), 0);
    assert.equal(await page.locator('#foundry-inventor-local').textContent(), '');
    assert.equal(await page.locator('#foundry-learning-status').textContent(), '');
    assert.equal(await page.locator('#foundry-learning-steps li').count(), 0);
    assert.equal(await page.locator('#foundry-activation-status').textContent(), '');
    assert.equal(await page.locator('#foundry-activation-steps li').count(), 0);
    assert.equal(await page.locator('#foundry-amplification-status').textContent(), '');
    assert.equal(await page.locator('#foundry-amplification-attempts li').count(), 0);
    assert.equal(await page.locator('#foundry-amplification-replay-status').textContent(), '');
    assert.equal(await page.locator('#foundry-substrate-replay-status').textContent(), '');
    assert.equal(await page.locator('#foundry-cascade-results').isVisible(), false);
    assert.equal(await page.locator('#foundry-factory-results').isVisible(), false);
    assert.equal(await page.locator('#goal-result').isVisible(), false);
    assert.equal(await page.locator('#goal-export').isEnabled(), false);
    assert.equal(await page.locator('#access').isVisible(), true);
    assert.equal(await page.locator('#member-nav').getAttribute('href'), '#access');

    assert.equal(await page.locator('#club-form').isVisible(), false);
    await clubPortal.click();
    assert.equal(await clubPortal.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator(':focus').getAttribute('id'), 'club-label');
    await page.locator('#club-label').fill('frontier-check');
    await page.evaluate(() => { window.walletScenario.expiration = true; });
    await club.click();
    await page.waitForFunction(regex => new RegExp(regex).test(document.getElementById('status').textContent), clubDenied.source);
    assert.equal(await member.isVisible(), false);

    await page.evaluate(() => { window.walletScenario.expiration = false; });
    await club.click();
    await member.waitFor({ state: 'visible' });
    assert.match(await page.locator('#member-route').innerText(), /AGI CLUB/);
    await page.evaluate(async () => {
      File.prototype.text = window.portfolioLockFileText;
      window.portfolioLateRead(JSON.stringify({schema:'frontier/opportunity-portfolio-v1',opportunities:[],assets:[],signals:[],judgments:[],challenges:[]}));
      await Promise.resolve();
      delete window.portfolioLockFileText;
      delete window.portfolioLateRead;
    });
    assert.equal(await page.locator('#portfolio-import-review').evaluate(node => node.hidden), true, 'a read started before lock cannot enter the new member session');
    assert.equal(await page.locator('#portfolio-opportunities [data-opportunity-id]').count(), 4);
    await capture(page, language, width, 'arrival-club');
    await destination(page, 'my-frontier');
    await doubleFlywheel(page, language, width, true);
    await page.locator('a[href="#opportunity-capture"]').press('Enter');
    const opportunity = page.locator('#opportunity-capture');
    assert.equal(await opportunity.isVisible(), true);
    const entry = await opportunity.evaluate(section => ({
      headingTop: section.querySelector('h4').getBoundingClientRect().top,
      headerBottom: document.querySelector('.mf-bar').getBoundingClientRect().bottom,
      disclosureOpen: section.querySelector('details').open
    }));
    assert.ok(entry.headingTop >= entry.headerBottom - 1);
    assert.equal(entry.disclosureOpen, false);
    const study = await (await page.request.get(base + 'opportunity-capture.json')).json();
    assert.ok(study.opportunities.length >= 2);
    assert.deepEqual(await opportunity.locator('[data-opportunity]').evaluateAll(cards =>
      cards.map(card => [card.dataset.opportunity, card.dataset.stage])),
    study.opportunities.map(row => [row.id, row.state]));
    await capture(page, language, width, 'opportunity-capture');
    await destination(page, 'mv-results');
    await page.locator('#goal-keeper summary').click();
    await page.locator('#goal-import').setInputFiles(content('recovered.json', saved));
    await page.waitForFunction(() => document.getElementById('goal-result').dataset.record === 'shift-archive-point'
      && !document.getElementById('goal-result').hidden);
    assert.equal(await page.locator('#goal-text').inputValue(), 'NOAA');
    await destination(page, 'mv-earlier');
    await page.locator('#open-brief').click();
    await brief.waitFor({ state: 'visible' });
    assert.match(await brief.innerText(), /1\.2/);
    assert.equal(await page.locator('#mf-edition').isVisible(), true);
    assert.ok(await page.locator('.mv-timeline a[href^="#decision-watch-"]').count() > 0);
    await destination(page, 'mv-tools');
    await page.locator('a[href="#foundry-cascade-results"]').press('Enter');
    assert.equal(await page.locator('#foundry-cascade-results').isVisible(), true);
    await destination(page, 'mv-tools');
    await page.locator('a[href="#foundry-factory-results"]').press('Enter');
    assert.equal(await page.locator('#foundry-factory-results').isVisible(), true);
    await page.locator('#lock').click();
    await member.waitFor({ state: 'hidden' });
    await club.click();
    await member.waitFor({ state: 'visible' });

    await page.evaluate(() => {
      window.walletScenario.account = '0x' + '34'.repeat(20);
      window.walletScenario.emit('accountsChanged', [window.walletScenario.account]);
    });
    await member.waitFor({ state: 'hidden' });
    assert.equal(await page.locator('#mf-edition').isVisible(), false);
    assert.equal(await page.locator('#access').isVisible(), true);
    await club.click();
    await page.waitForFunction(regex => new RegExp(regex).test(document.getElementById('status').textContent), clubDenied.source);
    assert.equal(await brief.textContent(), '');
    const state = await page.evaluate(() => ({
      methods: window.walletScenario.methods, signed: window.walletScenario.signed
    }));
    assert.ok(state.methods.every(m => ['eth_requestAccounts', 'eth_accounts', 'eth_getCode',
      'eth_chainId', 'eth_getBlockByNumber', 'eth_call', 'personal_sign'].includes(m)));
    const messages = state.signed.map(hex => Buffer.from(hex.slice(2), 'hex').toString());
    assert.ok(messages.every(message => message.includes('does not approve a transaction') && message.includes(new URL(base).origin)));
    assert.equal(new Set(messages).size, 3);
    checks.push({kind:'member-ui', language, width, provider:'isolated declared test wallet',
      eligibleRoutes:['AGI CLUB','AGIALPHA'], rejects:['wrong network','under balance','expired name','canceled signature'],
      brief:'001 v1.2', arrivalAboveFold:true, featuredBrief:true, downloadHashes:true, publicBenchmarkedScreen:140,
      scriptedFirstUseMs:scriptedMs, scriptedJourney:'sign in → goal → run → export → recheck',
      goalAwareRanking:true, savedGoalRecheck:true, missingEvidenceCheck:true, liveEvidenceFingerprints:true, restoredAfterSignIn:true,
      appShell:true, keyboardNavigation:true, publicAtlasReturn:true,
      executionFailureAndRetry:true, foundryOfflineReplay:true, foundryManualHandoffFixture:true,
      foundryNativeProject:true, foundryAssetReopen:true, foundryPortfolio:true, foundrySuccessorStudyReplay:true,
      foundryInventorPilot:true,
      cascadeEvidenceAndDownload:true,
      factoryEvidenceAndDownloads:true,
      opportunityCapture:true,
      universalMission:true, ownerConnectionJourney:true, assistedMissionFixture:true, ordinaryAssistedWork:true,
      assistedDefaultPrepared:true, noAutomaticShareOrClipboard:true,
      verifiedOriginalAssistedDownload:true, conversationalFollowUp:true, privateDocumentRecovery:true,
      inertAssistedTextArtifact:true, missionRecovery:true,
      offlineRunAndReceipt: true, receiptTamperDenial: true, rehashedReceiptDenial:true, archivedEditionDownloads:true,
      lock: true, expiry: true, reconnect: true, accountSwitchDenial: true });
  } finally {
    await page.close();
  }
}

/** Test the actual staged EN/FR member journey without any credentials,
 * model request, remote endpoint or real wallet. */
async function intelligenceConnectionJourney(browser,language,width){
  const page=await browser.newPage({viewport:dimensions(width),reducedMotion:'reduce'});
  const errors=[],outgoing=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{
    const url=new URL(request.url());
    if(request.method()==='POST'||url.origin!==new URL(base).origin)outgoing.push(request.url());
  });
  try{
    await page.addInitScript(fakeWallet);
    const guide=language==='fr'?'connect-intelligence-fr.html':'connect-intelligence.html';
    const intro=await page.goto(base+guide,{waitUntil:'networkidle'});
    assert.equal(intro.status(),200,'The bilingual intelligence guide is an actual published page');
    assert.equal(await page.locator('html').getAttribute('lang'),language);
    assert.equal(await page.locator('#main').count(),1);
    const actualCommand=await page.locator('#marketplace pre code').first().innerText();
    assert.ok(actualCommand.includes('codex plugin marketplace add MontrealAI/AGI-Alpha-Invention-Flywheel-Lab'));
    assert.ok(actualCommand.includes('--ref frontier/integrated-product-20261130'));
    assert.ok(actualCommand.includes('--sparse .agents/plugins --sparse plugins/frontier-omega'));
    assert.ok((await page.locator('#chatgpt').innerText()).includes('https://mcp.montreal.ai/mcp'),'Proposed endpoint must be labeled rather than silently used');
    assert.equal(await page.locator('a[href^="https://mcp.montreal.ai/"]').count(),0,'A hypothetical server is never an active connection link');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    await capture(page,language,width,'intelligence-connection-guide');
    const entrance=await page.goto(base+(language==='fr'?'fr.html':''),{waitUntil:'networkidle'});
    assert.equal(entrance.status(),200);
    await page.locator('[data-connect="token"]').click();
    await page.locator('#member').waitFor({state:'visible'});
    await destination(page,'frontier-terminal');
    await page.locator('#morning-discover-local').waitFor({state:'visible'});
    await page.locator('#morning-discover-local').click();
    await page.waitForFunction(()=>document.getElementById('mission-ambition-full')?.textContent.includes('FRONTIER_NATIVE_DISCOVERY_ARTIFACT_V1'));
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(),true,'One gesture from Today must open a native local discovery');
    assert.ok((await page.locator('#mission-ambition').innerText()).length<100,'The generated research context is not the user-facing ambition');
    assert.deepEqual(outgoing,[],'No unapproved request is sent before a companion is paired');
    await destination(page,'my-intelligence');
    const href=language==='fr'?'connect-intelligence-fr.html':'connect-intelligence.html';
    assert.equal(await page.locator('#frontier-independent-title').count(),1);
    assert.equal(await page.locator('#my-intelligence a[href="'+href+'#marketplace"]').count(),1);
    assert.equal(await page.locator('#my-intelligence a[href="'+href+'#chatgpt"]').count(),1);
    await destination(page,'economic-workspace');
    await page.locator('#portfolio-discover').click();
    assert.equal(await page.locator('#portfolio-run-local-discovery').isVisible(),true);
    const brief=await page.locator('#portfolio-brief').inputValue();
    assert.match(brief,/^FRONTIER Ω —/u);
    await page.locator('#portfolio-run-local-discovery').click();
    await page.waitForFunction(()=>document.getElementById('mission-ambition-full')?.textContent.includes('FRONTIER_NATIVE_DISCOVERY_ARTIFACT_V1'));
    const display=await page.locator('#mission-ambition').innerText();
    assert.ok(display.length<100,'The discovery task summary must not expose its serialized context');
    assert.ok(!display.includes('SQLite'));
    assert.equal(await page.locator('#frontier-mission-panel').isVisible(),true);
    assert.ok((await page.locator('#intelligence-route-status').textContent()).trim().length>0,'A missing local companion must lead to an actionable setup, not silent failure');
    assert.equal(await page.locator('#mission-execution').getAttribute('data-state'),null,'No model run should be invented before local pairing');
    const rejected=await page.evaluate(()=>{
      const prompt='FRONTIER Ω — Discover the next productive possibility.\nConstruct at least three materially distinct candidates.'+'x'.repeat(25000);
      const event=new CustomEvent('frontier:run-local-discovery',{cancelable:true,detail:{prompt}});
      return {accepted:dispatchEvent(event),reason:event.detail.reason};
    });
    assert.deepEqual(rejected,{accepted:false,reason:'SOURCE_SELECTION_TOO_LARGE'},'Over-limit briefs must be rejected explicitly, never silently truncated or submitted');
    assert.deepEqual(outgoing,[],'The first local discovery gesture never sends an unauthorized request');
    await capture(page,language,width,'intelligence-local-first-use');
    await page.locator('#lock').click();
    await page.locator('#member').waitFor({state:'hidden'});
    assert.equal(await page.locator('#execution-discovery-delivery').isVisible(),false,'Local discovery panel clears when membership locks');
    assert.equal(await page.locator('#execution-discovery-delivery [role="status"]').textContent(),'','The private discovery summary clears on lock');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
    assert.deepEqual(errors,[]);
    checks.push({kind:'intelligence-connection',language,viewport:width,guidePublished:true,repositoryMarketplace:true,
      localDiscoveryExplicitGesture:true,morningDirectDiscovery:true,manualTransportNotRequired:true,localCompanionNotInvented:true,
      publicPrivateBoundary:true,noNetworkPost:true,clearOnLock:true,
      scope:'Fixture verifies entry and safe setup only; no authenticated local model, proprietary data or economic result is claimed'});
  }finally{await page.close();}
}

async function licenceDenominations(browser, language) {
  const en=language==='en';
  const exactQuote='1'.repeat(96)+':'+'2'.repeat(96);
  for (const denomination of ['native','lot','incomplete']) {
    const page=await browser.newPage({viewport:dimensions(390)});
    try {
      const fixture=new URL('__licence-portfolio-fixture.html',base).href;
      await page.route(fixture,route=>route.fulfill({contentType:'text/html',
        body:'<!doctype html><main><section id="economic-workspace"></section></main>'}));
      await page.goto(fixture);
      await page.evaluate(async ({language,denomination,exactQuote})=>{
        const {setupOmegaAssets}=await import('./omega-assets-panel.mjs');
        const quote={amount:'9007199254740993',commitment:exactQuote,deadline:'130'};
        if (denomination!=='native') quote.payment_contract='23';
        if (denomination==='lot') quote.payment_lot='9007199254740994';
        const asset={contract:'7',type:'verifier',version:'1',identity:'fixture',implementation:'fixture',
          capabilities:['verify'],requirements:[],resolved:[],quote};
        const portfolio={schema:'sovereign.omega-portfolio.v1',assets:[asset],services:[],height:'42',
          account:'fixture',page_test_units:{earned:'0',paid:'0',refunded:'0',escrowed:'0'},next_after:null,page_after:'0'};
        window.licenceRequests=[];
        setupOmegaAssets(document.querySelector('main'),language,{available:()=>true,portfolioAvailable:()=>true,
          deadline:()=>Date.now()+60_000, portfolio:async()=>portfolio,acquire:async(...request)=>{
            window.licenceRequests.push(request); return {inbox:'fixture'};
          }});
      },{language,denomination,exactQuote});
      await page.getByRole('button',{name:en?'Open my certified portfolio':'Ouvrir mon portefeuille certifié'}).click();
      const review=page.getByRole('button',{name:en?'Review this licence in wallet':'Examiner cette licence dans le portefeuille'});
      if (denomination==='incomplete') {
        await page.getByText(en?/payment terms could not be verified/:/modalités de paiement n’ont pu/).waitFor();
        assert.equal(await review.count(),0);
      } else {
        const units=denomination==='native' ? (en?'native test units':'unités natives d’essai')
          : (en?'application units (contract 23, lot 9007199254740994)':'unités applicatives (contrat 23, lot 9007199254740994)');
        await page.getByText('9007199254740993 '+units,{exact:false}).waitFor();
        await page.getByText(en?/separate native network fee/:/frais réseau en unités natives/).waitFor();
        await review.click();
        assert.deepEqual(await page.evaluate(()=>window.licenceRequests),[['7',exactQuote]]);
      }
      checks.push({kind:'licence-denomination',language,denomination,viewport:390,scope:'controlled portfolio and companion'});
    } finally {await page.close();}
  }
}

// Compare downloaded bytes to a pinned inventory before driving the readers.
// The live job uses a sparse checkout, so this cannot rely on local PDFs.
async function economyInventory(folder, pin, count, archivePin) {
  const root = new URL('../' + folder + '/', base);
  async function download(name) {
    const response = await fetch(new URL(name, root), {
      headers: {'Cache-Control': 'no-cache'}, signal: AbortSignal.timeout(120000)
    });
    assert.equal(response.status, 200, folder + '/' + name);
    return Buffer.from(await response.arrayBuffer());
  }
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  const manifest = await download('SHA256SUMS');
  assert.equal(digest(manifest), pin, folder + ' inventory');
  const rows = manifest.toString('ascii').trimEnd().split('\n');
  assert.equal(rows.length, count);
  const archive = createHash('sha256');
  const verified = {};
  for (const row of rows) {
    const [hash, name] = row.split('  ');
    const bytes = await download(name);
    assert.equal(digest(bytes), hash, folder + '/' + name);
    verified[name] = hash;
    if (name.startsWith('Proof-56.part')) archive.update(bytes);
  }
  if (archivePin) assert.equal(archive.digest('hex'), archivePin);
  checks.push({test: 'productive economy inventory', root: root.href, pin, verified, archivePin});
}

async function economyPage(page, path, language) {
  const response = await page.goto(new URL('../' + path, base).href);
  assert.equal(response.status(), 200);
  assert.equal(await page.locator('html').getAttribute('lang'), language === 'fr' ? 'fr-CA' : 'en');
  await page.keyboard.press('Tab');
  const skip = page.locator('#skip:focus');
  assert.equal(await skip.textContent({timeout:5000}), language === 'fr' ? 'Aller au contenu' : 'Skip to content');
  assert.ok((await skip.boundingBox()).y >= 0);
  await page.keyboard.press('Enter');
  await page.locator('main#main:focus').waitFor({state:'attached', timeout:5000});
  assert.ok(await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth <= root.clientWidth && matchMedia('(prefers-reduced-motion: reduce)').matches &&
      getComputedStyle(root).scrollBehavior === 'auto' &&
      [...document.querySelectorAll('button, a')].every(el => getComputedStyle(el).animationName === 'none' &&
        getComputedStyle(el).transitionDuration === '0s');
  }), path + ' overflow or motion');
}

async function productiveEconomy(browser) {
  await economyInventory('productive-economy', '416620c2d2e1bdce450d7a6b31ed8b671a362dd6ad1a9ecde754006cc125a561', 6);
  for (const language of ['en', 'fr']) for (const width of [1440, 390]) {
    const page = await browser.newPage({viewport:dimensions(width), reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      const file = language === 'fr' ? 'fr.html' : 'index.html';
      await economyPage(page, 'productive-economy/' + file, language);
      await page.locator('button.range[data-id="1"]').focus();
      await page.keyboard.press('Space');
      assert.equal(await page.locator('button.range:focus[aria-pressed=true]').getAttribute('data-id'), '1');
      assert.equal(await page.locator('#receipt button.order[aria-pressed=true]').getAttribute('data-id'), '1');
      await page.locator('#search').fill('H42');
      assert.equal(await page.locator('#matches details').count(), 1);
      const repair = await page.locator('#batch a[href^="Restore-H15"]').getAttribute('href');
      assert.equal(repair, 'Restore-H15.html' + (language === 'fr' ? '#fr' : ''));
      await economyPage(page, 'productive-economy/' + repair, language);
      await page.locator('button[data-batch="H15"]').focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('button[data-batch="H15"]:focus[aria-pressed=true]').count(), 1);
      assert.deepEqual(errors, []);
      checks.push({test:'H42 receipts, H15 recovery controls, keyboard and reduced motion', language, width});
    } finally {
      await page.close();
    }
  }
}

async function productiveEconomyII(browser) {
  await economyInventory('productive-economy-2',
    '84c8ef46e2019a0658e0aa86d98b5f5cf6d7bf383bf01bfe3b9ccdccb6e96c1a', 10,
    '8cd20b08843f7cb860387dc6d88e6ebb0c00e59cf84277520c4e6dc305560fde');
  for (const language of ['en', 'fr']) for (const width of [1440, 390]) {
    const page = await browser.newPage({viewport:dimensions(width), reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      const file = language === 'fr' ? 'fr.html' : 'index.html';
      await economyPage(page, 'productive-economy-2/' + file, language);
      await page.locator('#run').press('Enter');
      await page.locator('#restored .good').waitFor();
      assert.equal(await page.locator('#restored code').count(), 2);
      for (const [origin, heights] of [['42',[5,16,29]], ['56',[10,29,56]]]) {
        await page.locator('#origins button[data-key="' + origin + '"]').press('Space');
        assert.equal(await page.locator('#origins :focus').getAttribute('data-key'), origin);
        for (const [index, height] of heights.entries()) {
          await page.locator('#batches button[data-key="' + index + '"]').press('Enter');
          await page.locator('#verify').press('Enter');
          assert.ok((await page.locator('#outcome.good').textContent()).includes('H' + height + ' '));
          const id = await page.locator('#expected').inputValue();
          await page.locator('#expected').fill('0' + id);
          await page.locator('#verify').press('Enter');
          await page.locator('#outcome.bad').waitFor();
          await page.locator('#reset').press('Enter');
          assert.equal(await page.locator('#expected').inputValue(), id);
          assert.equal(await page.locator('#outcome').textContent(), '');
        }
      }
      assert.deepEqual(errors, []);
      checks.push({test:'two-file repair, six original receipts and six refusals', language, width});
    } finally {
      await page.close();
    }
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.FRONTIER_CHROME ?? '/usr/bin/google-chrome' });
  try {
    if (process.argv.includes('--licence-only')) {
      for (const language of ['en','fr']) await licenceDenominations(browser,language);
      process.stdout.write(JSON.stringify(checks,null,2)+'\n');
      return;
    }
    if (process.argv.includes('--source-discovery-only')) {
      for (const language of ['en','fr']) for (const width of [1440,390]) await sourceDiscoveryJourney(browser,language,width);
    } else if (process.argv.includes('--discovery-cycle-only')) {
      for (const language of ['en','fr']) for (const width of [1440,390]) await executableDiscoveryJourney(browser,language,width);
    } else if (process.argv.includes('--connection-discovery-only')) {
      await connectionDiscoveryOnly(browser);
    } else if (process.argv.includes('--terminal-only')) {
      for (const language of ['en','fr']) for (const width of [1440,390]) {
        await morningJourney(browser,language,width);
        await sourceDiscoveryJourney(browser,language,width);
        await terminalJourney(browser,language,width);
        await futureEconomyUI(browser,language,width);
        await executableDiscoveryJourney(browser,language,width);
        await intelligenceConnectionJourney(browser,language,width);
      }
      await terminalSourceRecovery(browser);
      await futureEconomySourceVersion(browser);
    } else for (const language of ['en', 'fr']) {
      if (language === 'en') await productiveEconomy(browser);
      if (language === 'en') await productiveEconomyII(browser);
      await licenceDenominations(browser,language);
      for (const width of [1440,390]) {
        await publicAtlas(browser, language, width);
        await memberIntentJourney(browser, language, width);
        await morningJourney(browser, language, width);
        await sourceDiscoveryJourney(browser, language, width);
        await terminalJourney(browser, language, width);
        await futureEconomyUI(browser, language, width);
        await executableDiscoveryJourney(browser, language, width);
        await intelligenceConnectionJourney(browser,language,width);
        await walletPaths(browser, language, width);
      }
      await compactPublicEntrance(browser, language);
      await conclaveDoor(browser, language);
      await pairedRevisionJourney(browser, language);
      await revokedSourceRetry(browser, language);
      await pairedStatusRecovery(browser, language);
      await nativeDiscoveryRecovery(browser, language);
    }
    if(!process.argv.includes('--terminal-only')&&!process.argv.includes('--connection-discovery-only')&&!process.argv.includes('--discovery-cycle-only')&&!process.argv.includes('--source-discovery-only')) {
      await terminalSourceRecovery(browser);
      await futureEconomySourceVersion(browser);
    }
    process.stdout.write(JSON.stringify(checks, null, 2) + '\n');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
