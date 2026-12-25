// Temporary pacemaker simulator in the browser (cied/#/temp): menu, first case with its tasks and
// question, playback, emergency key, locks, deep link, language and a 390 px phone layout.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');
const APP=`${(process.env.APP_URL || 'http://127.0.0.1:5173').replace(/\/$/, '')}/cied`;
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const state=()=>page.evaluate(()=>window.ciedLab.panel.temp.getState());
  const tick=ms=>page.evaluate(ms=>window.ciedLab.panel.temp.tick(ms),ms);
  const press=async(sel,n=1)=>{for(let i=0;i<n;i++)await page.locator(sel).click();};
  const task=id=>page.locator(`[data-tp-task=${id}]`).getAttribute('data-state');

  // Menu and first case.
  await page.goto(`${APP}/?lang=en#/csp`);await page.locator('[data-cied-section=temp]').click();
  await page.locator('[data-tp]').waitFor({state:'visible'});assert.match(page.url(),/#\/temp$/);
  assert.equal((await state()).caseId,'af');assert.equal(await page.locator('[data-tp-case]').count(),6);
  const t0=(await state()).time;await page.waitForFunction(t=>window.ciedLab.panel.temp.getState().time>t+300,t0);
  const painted=await page.locator('[data-tp-canvas]').evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+1]>150)n++;return n;});
  assert.ok(painted>500,`traces drawn (${painted})`);

  // Playback: Space stops, step back reviews, step forward past live advances the model.
  await page.keyboard.press('Space');let s=await state();assert.equal(s.playing,false);const stopped=s.time;
  await press('[data-tp-back]',2);s=await state();assert.equal(s.view,stopped-500);assert.equal(s.time,stopped);
  assert.match(await page.locator('[data-tp-clock]').textContent(),/0\.50 s ago/);
  await press('[data-tp-forward]',3);s=await state();assert.equal(s.view,s.time);assert.ok(Math.abs(s.time-stopped-250)<=4,'one step, to the nearest 4 ms sample');

  // Tasks of the first case, with the monitor stopped and the model advanced by the test.
  assert.equal(await page.locator('[data-tp-step="vOut:1"]').isDisabled(),true,'locked dial');
  await tick(12000);const low=(await state()).numbers.map;
  await press('[data-tp-pause]');assert.equal((await state()).paused,true);await tick(4500);assert.equal(await task('underlying'),'done');
  await press('[data-tp-pause]');await press('[data-tp-step="rate:1"]',4);assert.match(await page.locator('[data-tp-value=rate]').textContent(),/^110\/min$/);
  await tick(15000);assert.equal(await task('overdrive'),'done');assert.equal(await page.locator('[data-tp-question]').isVisible(),false);
  await press('[data-tp-step="rate:-1"]',10);await tick(20000);assert.equal(await task('inhibit'),'done');
  assert.ok((await state()).numbers.map>low,'pressure is higher in rate-controlled AF');
  await press('[data-tp-option="0"]');assert.match(await page.locator('[data-tp-why]').textContent(),/Correct answer/);
  await press('[data-tp-next]');assert.equal((await state()).caseId,'sync');

  // Deep link, language, emergency key and free practice.
  await page.evaluate(()=>{location.hash='#/temp?case=oversensing';});await page.waitForFunction(()=>window.ciedLab.panel.temp.getState().caseId==='oversensing');
  await press('[data-tp-emergency]');s=await state();assert.equal(s.settings.mode,'DOO');assert.match(await page.locator('[data-tp-status]').textContent(),/DOO 80/);
  await page.locator('[data-app-lang-option=tr]').click();assert.match(await page.locator('[data-tp-emergency]').textContent(),/DOO’dan çık/);
  await press('[data-tp-emergency]');assert.equal((await state()).settings.mode,'VVI');
  await press('[data-tp-free]');assert.equal(await page.locator('[data-tp-step="rate:1"]').isDisabled(),false,'free practice opens the dials');
  await page.evaluate(()=>{location.hash='#/temp?case=nope';});assert.equal((await state()).caseId,'oversensing','unknown case ignored');

  // Phone.
  await page.setViewportSize({width:390,height:844});await tick(200);
  for(const lang of ['tr','en']){
   await page.locator(`[data-app-lang-option=${lang}]`).click();
   const o=await page.evaluate(()=>({doc:document.documentElement.scrollWidth-document.documentElement.clientWidth,clipped:[...document.querySelectorAll('[data-tp] button,[data-tp] output')].filter(n=>n.offsetWidth&&n.scrollWidth>n.clientWidth+1&&getComputedStyle(n).display!=='inline').map(n=>n.outerHTML)}));
   assert.ok(o.doc<=1,`no horizontal overflow (${o.doc})`);assert.deepEqual(o.clipped,[]);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS temp-browser (CIED #/temp): menu, traces, Space, step back and forward, locks, three tasks and question, deep link, emergency DOO, free practice, TR/EN, 390 px; no page errors');
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
