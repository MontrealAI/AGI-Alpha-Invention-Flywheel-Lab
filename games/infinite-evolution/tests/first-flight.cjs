'use strict';
// node game/tests/first-flight.cjs INPUT.html SHOT_DIR > first-flight.json
// Optional CHROMIUM=/path/to/chromium and PROFILES=desktop-en,phone-fr.
// Automated UI acceptance, not a human comprehension or enjoyment study.
// Real browser clock, no fixtures, gameplay hooks, storage writes or pausing time.
// Use only visible instructions, accessible targets and normal user input to
// steer. Audit the game’s own persisted records separately at each transition.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),crypto=require('node:crypto');
const {chromium}=(()=>{try{return require('playwright')}catch{return require('playwright-core')}})();
const file=path.resolve(process.argv[2]||path.join(__dirname,'..','index.html'));
const out=path.resolve(process.argv[3]||process.env.SHOTS||'first-flight-shots');
const campaign='infinite-evolution-living',practice=campaign+'-practice';
const cards='#fork:not([hidden]) [data-pick]';
const profiles={
  'desktop-en':{input:'keyboard',lang:'en',reduce:false},
  'phone-fr':{input:'touch',lang:'fr',reduce:false},
  'desktop-fr':{input:'mouse',lang:'fr',reduce:true},
  'phone-en':{input:'touch',lang:'en',reduce:true}
};
const selected=process.env.PROFILES?.split(',')||Object.keys(profiles);
assert(selected.every(n=>Object.hasOwn(profiles,n)),'Invalid PROFILES');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const report={artifact:path.basename(file),sha256:hash(fs.readFileSync(file)),passed:false,
  method:'Automated Chromium UI checks. Touch viewports are emulated. No human ratings.',profiles:[]};
fs.mkdirSync(out,{recursive:true});

function hud(){
  function inspect(b){
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    const css=getComputedStyle(b),shown=!!b.getClientRects().length&&css.visibility==='visible'&&Number(css.opacity)>0;
    return {id:b.dataset.id||b.id,text:b.innerText.trim(),label:b.getAttribute('aria-label'),
      visible:shown,x,y,inView:r.left>=-1&&r.top>=-1&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1,
      reachable:shown&&!b.disabled&&b.contains(document.elementFromPoint(x,y))}
  }
  const by=id=>document.getElementById(id);
  const text=id=>by(id)?.getClientRects().length?by(id).innerText.trim():'';
  const buttons=sel=>[...document.querySelectorAll(sel)].map(inspect);
  return {goal:text('goal'),clue:text('clue'),help:text('controls'),meter:text('meter'),
    gen:text('gen'),fly:by('flyNow')?inspect(by('flyNow')):null,
    sites:buttons('#sites .target'),cards:buttons('#fork:not([hidden]) [data-pick]'),
    modal:!!document.querySelector('dialog[open]')}
}
function reconcile(e){
  assert.equal(BigInt(e.cash)+BigInt(e.capital),BigInt(e.score),'Wealth');
  assert.equal(BigInt(e.revenue)-BigInt(e.cost),BigInt(e.score),'Net profit');
  for(const k of ['cash','capital','sov','reserve','score'])assert(BigInt(e[k])>=0n,k)
}
async function run(name,row){
  const {input,lang,reduce}=row,touch=input==='touch',keys=input==='keyboard';
  const fr=lang==='fr',viewport=row.viewport=touch?{width:390,height:844}:{width:1280,height:720};
  const url=pathToFileURL(file);url.searchParams.set('lang',lang);
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,
    args:['--disable-gpu','--disable-webgl','--disable-dev-shm-usage','--num-raster-threads=1']});
  row.chromium=browser.version();
  try{
    const context=await browser.newContext({offline:true,serviceWorkers:'block',viewport,
      deviceScaleFactor:1,isMobile:touch,hasTouch:touch,locale:lang+'-CA',reducedMotion:reduce?'reduce':'no-preference'});
    const p=await context.newPage(),L=s=>p.locator(s);
    p.setDefaultTimeout(10000);
    p.on('pageerror',e=>row.errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))row.external.push(r.url())});
    const read=(key=campaign)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const observe=()=>p.evaluate(hud);
    const shot=async label=>{
      const image=name+'-'+label+'.png';
      const data=await p.screenshot({path:path.join(out,image)});
      row.screens.push({image,sha256:hash(data)})
    };
    const click=async b=>touch?b.tap():b.click();
    const press=async key=>{await L('#flight').focus();await p.keyboard.press(key)};
    const pause=async()=>{
      await click(L('#pause'));
      await L('dialog[open].pause').waitFor()
    };
    const action=id=>click(L('dialog[open] [data-act="'+id+'"]').first());
    const ready=async key=>{
      await L('html.arcade #flight[data-renderer]').waitFor();
      await p.waitForFunction(k=>!!localStorage.getItem(k)&&document.querySelector('#goal')?.innerText.trim().length>0,key);
      await p.evaluate(()=>document.fonts.ready.then(()=>null));
      assert.equal(await L('html').getAttribute('lang'),fr?'fr-CA':'en');
      assert.equal(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),reduce);
      const state=await read(key);assert.equal(state.low,reduce);return state
    };
    // Guided flight. Wait for each new instruction, never feed Enter to a
    // pending receipt or infer which path the game will choose internally.
    async function teach(practiceOnly=false){
      const traces=practiceOnly?row.practice.steps:row.lesson;
      const started=Date.now();let last='',changed=0,repeat=0,watching=false;
      for(;;){
        const s=await observe();
        if(s.cards.length){assert(!practiceOnly);break}
        assert(!s.modal,'Unexpected dialog while flying');
        assert(Date.now()-started<40000,'First flight stalled '+JSON.stringify(s));
        const cue=s.fly?.text||'';
        const signature=[cue.replace(/^(?:Enter|Entrée) · |\s*↵$/g,''),s.goal,s.clue.match(/\d+\s*\/\s*\d+/)?.[0]].join('|');
        if(practiceOnly&&traces.length&&signature!==last&&(await read(practice)).f.done.length>0)return;
        if(/Watch my trail|Suis ma traînée/i.test(cue)){
          if(!watching&&!practiceOnly){
            row.trailPrompts.push({cue,goal:s.goal,clue:s.clue});
            if(row.trailPrompts.length<=2)await shot('trail-'+row.trailPrompts.length)
          }
          watching=true;await p.waitForTimeout(65);continue
        }
        watching=false;
        if(!cue||!s.fly.reachable||!s.fly.inView||signature===last&&Date.now()-changed<2450){
          await p.waitForTimeout(70);continue
        }
        if(signature===last)assert(++repeat<=2,'Stuck at '+signature);
        else repeat=0;
        const entry={cue,goal:s.goal,clue:s.clue,help:s.help,meter:s.meter,atMs:Date.now()-started};
        traces.push(entry);
        if(!practiceOnly&&traces.length<=12)await shot('step-'+String(traces.length).padStart(2,'0'));
        last=signature;changed=Date.now();
        if(practiceOnly&&traces.length===1){
          // During practice follow the board's direct seed invitation too.
          await click(L('#sites [data-id^=idea]').first())
        }else if(keys)await press('Enter');else await click(L('#flyNow'));
        await p.waitForTimeout(110)
      }
      assert(traces.length>=3,'Too few guided actions');
      const copy=traces.map(v=>[v.cue,v.goal,v.clue,v.help].join(' ')).join('\n');
      assert.match(copy,fr?/graine|germe|pousse|fleur/i:/seed|sprout|bloom/i);
      assert.match(copy,fr?/boucle|cercle|tour|encercle/i:/loop|circle|arc|turn/i);
      const cues=traces.map(t=>t.cue).join(' ');
      assert.match(cues,fr?/demi-cercle.*boucle.*inventer.*vérifier.*livrer/i:
        /half circle.*loop.*invent.*verify.*deliver/i,'Missing or out-of-order first flight cues')
    }
    // An actual pointer stroke across the middle of the visible star tracks.
    // Use the browser input pipeline for touch as well as mouse drag.
    async function sweep(index){
      const {width:w,height:h}=viewport;
      const cx=touch?w*.5:w*[.50,.28,.72][index%3],cy=touch?h*[.49,.37,.62][index%3]:h*.49;
      const rx=w*(touch?.30:.142),ry=h*(touch?.145:.144);
      const cdp=touch?await context.newCDPSession(p):null;
      const contact=async(type,x,y)=>cdp.send('Input.dispatchTouchEvent',
        {type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
      try{
        for(let j=0;j<=27;j++){
          const angle=Math.PI*(1+j/12),x=cx+rx*Math.cos(angle),y=cy+ry*Math.sin(angle);
          if(touch)await contact(j?'touchMove':'touchStart',x,y);
          else {await p.mouse.move(x,y);if(!j)await p.mouse.down()}
          await p.waitForTimeout(24)
        }
        if(touch)await contact('touchEnd');else await p.mouse.up()
      }finally{await cdp?.detach()}
    }
    async function independent(){
      await L('#echo').waitFor();await shot('echo-ready');
      const prompt=await observe();
      assert.match(prompt.help,fr?/écho/i:/echo/i);
      row.echoPrompt=prompt.help;
      if(keys)await press('e');else await click(L('#echo'));
      const firstCast=(await read()).f.weave.memory;
      assert(firstCast.sent>0&&firstCast.spent,'Echo command was not accepted');
      await p.waitForTimeout(220);await shot('echo-in-flight');
      await p.waitForTimeout(1050);
      if(keys){
        const x=(await read()).f.x;
        await p.keyboard.down('ArrowRight');await p.waitForTimeout(210);await p.keyboard.up('ArrowRight');
        await pause();
        row.keyboardDisplacement=(await read()).f.x-x;
        assert(row.keyboardDisplacement>0,'ArrowRight did not move Luma');
        await action('resume');await press('Space')
      }
      let last='',sent=0,loops=0;const started=Date.now();
      for(;;){
        const s=await observe();if(s.cards.length)break;
        assert(!s.modal&&Date.now()-started<42000,'Second flight stalled '+JSON.stringify(s));
        if(row.second.at(-1)?.goal!==s.goal)row.second.push({goal:s.goal,clue:s.clue,help:s.help,meter:s.meter});
        if(keys){
          await press('Enter');await p.waitForTimeout(215);continue
        }
        const site=s.sites.find(b=>b.reachable&&/^(idea\d+|lab|proof|gate)$/.test(b.id));
        if(site){
          if(site.id!==last||Date.now()-sent>1800){
            last=site.id;sent=Date.now();
            if(touch)await p.touchscreen.tap(site.x,site.y);else await p.mouse.click(site.x,site.y);
            row.targets.push(site.label)
          }
          await p.waitForTimeout(100)
        }else if(loops<4){
          await sweep(loops++);await p.waitForTimeout(1000)
        }else{
          await click(L('#dash'));await p.waitForTimeout(550)
        }
      }
      row.freehandSweeps=loops
    }
    async function invest(n,prev){
      await L(cards).nth(2).waitFor();
      await p.waitForFunction(fn=>[...document.querySelectorAll(fn)].every(b=>{
        const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }),cards);
      const s=await observe(),{e:paid,f}=await read();
      assert.equal(s.cards.length,3);assert(s.cards.every(b=>b.text&&b.inView&&b.reachable),'Upgrade cards inaccessible');
      assert(paid.pending&&f.phase===5&&f.done.length===3);
      assert.equal(paid.log.length,n);assert.equal(paid.last.id,f.id);reconcile(paid);
      const earned=BigInt(paid.last.net);
      assert(earned>0n);assert.equal(BigInt(paid.score)-BigInt(prev.score),earned);
      if(n===1)assert(f.weave.loops>0&&f.weave.memory.pending,'Guided loop did not become a lesson');
      else assert(f.weave.memory.spent&&f.weave.memory.sent>0);
      await shot('receipt-'+n);
      const choices=await L(cards).evaluateAll(nodes=>nodes.map(b=>({key:b.dataset.pick,text:b.innerText})));
      const choice=choices[n-1].key;
      if(keys)await press(String(n));else await click(L(cards).nth(n-1));
      await L('#fork').waitFor({state:'hidden'});
      const after=await read(),e=after.e;
      assert.equal(e.pending,false);assert.equal(e.score,paid.score);reconcile(e);
      assert.equal(e.log.length,n);assert.equal(e.log.at(-1)[2],choice);
      assert.equal(e.levels[choice],paid.levels[choice]+1);
      const spend=BigInt(e.capital)-BigInt(paid.capital);
      assert(spend>0n&&spend===BigInt(paid.cash)-BigInt(e.cash));
      if(n===1)assert.deepEqual(after.f.weave.memory.cards[0],f.weave.memory.pending);
      row.receipts.push({id:paid.last.id,earned:String(earned),score:e.score,cash:e.cash,capital:e.capital,
        stars:f.weave.power,loops:f.weave.loops,echoes:f.weave.memory.sent,choices,choice,spend:String(spend)});
      return e
    }
    try{
      await p.goto(url.href);const initial=await ready(campaign);
      assert.equal(initial.e.score,'0');assert.equal(initial.e.log.length,0);
      row.renderer=await L('#flight').getAttribute('data-renderer');
      assert.match(await L('#fiction').innerText(),fr?/monétaire/i:/cash value/i);
      await L('#flyNow').waitFor();
      await teach();
      const first=await invest(1,initial.e);
      await independent();
      const second=await invest(2,first);
      await L('#split').waitFor();await shot('parallel-unlocked');
      await p.reload();
      const saved=await ready(campaign);assert.deepEqual(saved.e,second);await L('#split').waitFor();
      row.reload=true;
      await pause();await shot('pause');
      await Promise.all([p.waitForURL(u=>u.searchParams.get('practice')==='1'),action('practice')]);
      const original=await ready(practice);
      assert.equal(original.e.score,'0');assert.equal(original.e.log.length,0);
      assert.deepEqual((await read()).e,second);
      await L('#flyNow').waitFor();await shot('practice');
      await teach(true);await pause();
      const attempt=await read(practice);assert(attempt.f.done.length>0);
      await action('replay');
      await p.waitForFunction(k=>{
        const x=JSON.parse(localStorage.getItem(k));return x?.f.done.length===0&&!document.querySelector('dialog[open]')
      },practice);
      await L('#flyNow').waitFor();
      const again=await ready(practice);
      assert.deepEqual(again.e,original.e);assert.equal(again.f.done.length,0);
      assert.deepEqual((await read()).e,second);await shot('practice-replay');
      await pause();
      await Promise.all([p.waitForURL(u=>!u.searchParams.has('practice')),action('campaign')]);
      const home=await ready(campaign);assert.deepEqual(home.e,second);
      assert.equal(home.f.id,saved.f.id);assert.deepEqual(home.f.weave.memory,saved.f.weave.memory);
      await L('#split').waitFor();await shot('return');
      Object.assign(row.practice,{started:true,bloomed:attempt.f.done.length,replay:true,campaignUnchanged:true});
      assert.deepEqual(row.external,[]);assert.deepEqual(row.errors,[]);
      row.passed=true
    }catch(err){
      row.failure=String(err.stack);await shot('failure').catch(()=>{})
    }
  }finally{await browser.close()}
}
(async()=>{
  for(const name of selected){
    const row={name,...profiles[name],passed:false,lesson:[],trailPrompts:[],second:[],receipts:[],targets:[],
      practice:{steps:[]},screens:[],errors:[],external:[]};
    report.profiles.push(row);
    try{await run(name,row)}catch(error){row.failure=String(error.stack)}
    fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(row,null,2));
    console.error(name,row.passed?'PASS':row.failure)
  }
  report.passed=report.profiles.every(r=>r.passed);
  if(!report.passed)process.exitCode=1
})().catch(e=>{console.error(e);process.exitCode=1})
.finally(()=>console.log(JSON.stringify(report,null,2)));
