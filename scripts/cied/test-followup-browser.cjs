// Device follow-up console on the CIED page (cied/#/followup): random case with nothing that names
// the diagnosis in the page, deep link, interrogation, threshold test stopped at loss of capture,
// sensing test, settings, freeze and speed, emergency VVI, end check with score and reveal, best
// score in storage, language switch and a 390 px wide phone viewport without horizontal overflow.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');
const BASE=(process.env.APP_URL || 'http://127.0.0.1:5173').replace(/\/$/, '');
const APP=`${BASE}/cied`;
const KEY='cardia.cied.followup.best.v1';
(async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const fu=(fn,arg)=>page.evaluate(fn,arg);
  const state=()=>fu(()=>{const s=window.ciedLab.panel.followup.getState();return {caseId:s.caseId,interrogated:s.session?.interrogated,test:s.session?.test,measured:s.session?.measured,settings:s.session?.settings,frozen:s.frozen,speed:s.speed,score:s.score,ended:s.session?.ended,emergency:s.session?.emergency};});
  const tick=ms=>fu(ms=>window.ciedLab.panel.followup.tick(ms),ms);
  const pick=async(field,value)=>page.locator(`[data-fu-field=${field}]`).selectOption(String(value));

  // 1. Random case from the address; the page names no diagnosis before the reveal.
  await page.goto(`${APP}/?lang=en#/followup?case=random`);await page.evaluate(k=>localStorage.removeItem(k),KEY);
  await page.locator('[data-fu-console]').waitFor({state:'visible'});
  const randomId=(await state()).caseId;assert.match(randomId,/^pm-\d{3}$/);
  const leak=await page.evaluate(async(id)=>{
   const {CASE_NOTES}=await import('/src/cied/followup/fu-case-notes.mjs');const {caseById,FINDINGS}=await import('/src/cied/followup/fu-cases.mjs');
   const html=document.documentElement.outerHTML.toLowerCase();const text=document.body.innerText.toLowerCase();
   const names=['tr','en'].map(l=>CASE_NOTES[id][l].diagnosis.toLowerCase());
   const ids=caseById(id).findings.required.filter(f=>f!=='normal'&&new RegExp(`\\b${f.toLowerCase()}\\b`).test(html));
   const labels=[...document.querySelectorAll('[aria-label],[title]')].map(n=>`${n.getAttribute('aria-label')||''} ${n.getAttribute('title')||''}`.toLowerCase()).join(' ');
   return {names:names.filter(n=>html.includes(n)||text.includes(n)||document.title.toLowerCase().includes(n)||labels.includes(n)),ids,pickers:document.querySelectorAll('[data-fu-finding],[data-fu-handling]').length,findingLabels:FINDINGS.length};
  },randomId);
  assert.deepEqual(leak.names,[],'no diagnosis text in DOM, title or labels');assert.deepEqual(leak.ids,[],'no finding ids in the markup');assert.equal(leak.pickers,0,'finding list not in the page before End check');
  assert.equal(await page.locator('[data-fu-device]').isVisible(),false,'device panels hidden before interrogation');
  assert.match(await page.locator('[data-fu-running]').textContent(),/Only the surface ECG/);
  assert.match(await page.locator('[data-fu-case-label]').textContent(),/^Case \d+ · Difficulty \d\/3$/,'case label: number and difficulty only');
  assert.equal(await page.locator('.cied-nav-tab[data-cied-section=followup]').getAttribute('aria-current'),'page','menu tab active');
  assert.match(await page.locator('[data-fu-disclaimer]').textContent(),/not a manufacturer algorithm/);

  // 2. Deep link to a fixed case (single chamber, rising threshold).
  await page.evaluate(()=>{location.hash='#/followup?case=pm-002';});await page.waitForFunction(()=>window.ciedLab.panel.followup.getState().caseId==='pm-002');
  assert.equal(await page.locator('[data-fu-case-label]').textContent(),'Case 2 · Difficulty 2/3');
  const t0=(await fu(()=>window.ciedLab.panel.followup.getState().sweepTime));await page.waitForTimeout(300);
  assert.ok(await fu(()=>window.ciedLab.panel.followup.getState().sweepTime)>t0,'surface ECG sweep runs before interrogation');

  // 3. Interrogate: settings, lead panels, battery, counters, episodes.
  await page.locator('[data-fu-interrogate]').click();
  assert.equal((await state()).interrogated,true);
  for(const sel of ['[data-fu-programmed]','[data-fu-leads]','[data-fu-battery]','[data-fu-counters]','[data-fu-episodes]','[data-fu-tests]'])assert.equal(await page.locator(sel).isVisible(),true,`${sel} visible`);
  assert.equal(await page.locator('[data-fu-lead]').count(),1,'single chamber: one lead');
  assert.equal(await page.locator('[data-fu-test=threshold-a]').isHidden(),true,'no atrial tests without an atrial lead');
  assert.equal(await page.locator('[data-fu-setting=mode] output').textContent(),'VVI');
  assert.equal(await page.locator('[data-fu-counter=vp] output').textContent(),'92 %');

  // 4. Threshold test: step down until capture is lost, then stop.
  await page.locator('[data-fu-test=threshold-v]').click();assert.equal((await state()).test.kind,'threshold');
  assert.match(await page.locator('[data-fu-running]').textContent(),/threshold test: 5\.0 V/);
  for(let i=0;i<80&&(await state()).test?.firstLoss==null;i++)await tick(500);
  { const st=await state(); assert.equal(st.test?.firstLoss,2,`capture lost at 2.0 V ${JSON.stringify(st.test)} ${JSON.stringify(st.measured)}`); }
  await page.locator('[data-fu-stop]').click();
  const thr=(await state()).measured.v.threshold;assert.equal(thr.status,'measured');assert.equal(thr.value,2.5,'threshold = lowest captured step');
  assert.match(await page.locator('[data-fu-result=v] [data-fu-result-kind=threshold]').textContent(),/2\.5 V \/ 0\.4 ms/);
  assert.match(await page.locator('[data-fu-metric=v-threshold]').textContent(),/Today \(measured\): 2\.5 V/);
  // 5. Sensing test: pacing held back, the escape rhythm is measured; it ends by itself.
  await page.locator('[data-fu-test=sensing-v]').click();await tick(15000);
  const sens=(await state()).measured.v.sensing;assert.equal(sens.status,'measured');assert.ok(Math.abs(sens.value-9)<0.5,'R wave about 9 mV');
  assert.equal((await state()).test,null,'sensing test finished');

  // 6. Settings dialog: output and pulse width; the model uses them at once.
  await page.locator('[data-fu-settings-open]').click();assert.equal(await page.locator('[data-fu-settings]').isVisible(),true);
  await pick('v-output',5);assert.equal((await state()).settings.v.output,5);
  assert.equal(await page.locator('[data-fu-setting=v-output] output').textContent(),'5.0 / 0.4');
  await page.locator('[data-fu-settings-close]').click();assert.equal(await page.locator('[data-fu-settings]').isVisible(),false);
  // Freeze (Space key), pause, speed.
  await page.locator('body').click({position:{x:5,y:5}});await page.keyboard.press('Space');assert.equal((await state()).frozen,true,'Space freezes');
  await page.keyboard.press('Space');assert.equal((await state()).frozen,false,'Space unfreezes');
  await page.locator('[data-fu-speed="4"]').click();assert.equal((await state()).speed,4);await page.locator('[data-fu-speed="1"]').click();
  await page.locator('[data-fu-pause]').click();const p0=await fu(()=>window.ciedLab.panel.followup.getState().sweepTime);await page.waitForTimeout(200);
  assert.equal(await fu(()=>window.ciedLab.panel.followup.getState().sweepTime),p0,'pause stops the model');await page.locator('[data-fu-pause]').click();
  // Emergency VVI works at any time, also during a test; then program back.
  await page.locator('[data-fu-test=threshold-v]').click();await page.locator('[data-fu-emergency]').click();
  const em=await state();assert.equal(em.emergency,true);assert.equal(em.test,null,'emergency stops the test');assert.equal(em.settings.mode,'VVI');assert.equal(em.settings.v.output,7.5);assert.equal(em.settings.v.pw,1);
  assert.match(await page.locator('[data-fu-status]').textContent(),/Emergency VVI/);
  await page.locator('[data-fu-settings-open]').click();await pick('v-output',5);await pick('v-pw',0.4);await pick('lowerRate',60);await page.locator('[data-fu-settings-close]').click();

  // 7. End check: findings and handling, score and reveal; best score stored.
  await page.locator('[data-fu-end]').click();assert.equal(await page.locator('[data-fu-endcheck]').isVisible(),true);
  await page.locator('[data-fu-finding=thresholdRise]').check();await page.locator('[data-fu-handling=raiseOutput]').check();await page.locator('[data-fu-submit]').click();
  assert.equal(await page.locator('[data-fu-reveal]').isVisible(),true);
  assert.match(await page.locator('[data-fu-score]').textContent(),/Score \(teaching only\): \d+ \/ 100/);
  assert.match(await page.locator('[data-fu-diagnosis]').textContent(),/Rising ventricular threshold/);
  assert.equal(await page.locator('[data-fu-score-item=outputMargin][data-ok=true]').count(),1,'5.0 V at 0.4 ms is twice the 2.25 V threshold');
  assert.equal(await page.locator('[data-fu-score-item=findings][data-ok=true]').count(),1);
  const total=(await state()).score.total;assert.ok(total>=90,`good run scores high (${total})`);
  assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k))['pm-002'],KEY),total,'best score stored under one key');
  assert.equal(await page.locator('[data-fu-end]').isDisabled(),true,'check ended');
  await page.locator('[data-app-lang-option=tr]').click();
  assert.match(await page.locator('[data-fu-diagnosis]').textContent(),/eşik yükselmesi/,'reveal follows the language');
  assert.match(await page.locator('[data-fu-score]').textContent(),/Puan \(öğretim amaçlı\)/);
  // New case returns to the list, which shows the best score.
  await page.locator('[data-fu-again]').click();assert.equal(await page.locator('[data-fu-start]').isVisible(),true);
  assert.match(await page.locator('[data-fu-case="pm-002"]').textContent(),new RegExp(`En iyi puan: ${total}`));
  assert.equal(await page.locator('[data-fu-case]').count(),10);
  // Corrupt storage is tolerated.
  await page.evaluate(k=>localStorage.setItem(k,'{not json'),KEY);await page.reload();await page.locator('[data-fu]').waitFor({state:'visible'});
  assert.deepEqual(await fu(()=>window.ciedLab.panel.followup.getState().best),{},'corrupt storage: empty best list');

  // 8. Phone width: a dual-chamber case, interrogated, settings and end dialog, no horizontal overflow.
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{location.hash='#/followup?case=pm-009';});await page.waitForFunction(()=>window.ciedLab.panel.followup.getState().caseId==='pm-009');
  await page.locator('[data-fu-interrogate]').click();await tick(3000);
  const overflow=()=>page.evaluate(()=>({doc:document.documentElement.scrollWidth-document.documentElement.clientWidth,lab:(n=>n.scrollWidth-n.clientWidth)(document.querySelector('[data-fu]'))}));
  let o=await overflow();assert.ok(o.doc<=1&&o.lab<=1,`no horizontal overflow at 390 px (${JSON.stringify(o)})`);
  assert.equal(await page.locator('[data-fu-lead]').count(),2,'dual chamber: two leads');
  assert.ok(await page.locator('[data-fu-episode=ahr]').count()>0,'stored episodes listed');
  await page.locator('[data-fu-settings-open]').click();o=await overflow();assert.ok(o.doc<=1,'settings dialog fits');await page.keyboard.press('Escape');
  await page.locator('[data-fu-end]').click();o=await overflow();assert.ok(o.doc<=1,'end dialog fits');
  const box=await page.locator('[data-fu-sweep]').boundingBox();assert.ok(box.width<=390&&box.width>300,'sweep canvas fits the phone');
  assert.deepEqual(errors,[]);
  console.log('PASS followup-browser (CIED #/followup): random case without diagnosis text, deep link, interrogation panels, threshold test stopped at loss, sensing test, settings, Space freeze, pause, speed, emergency VVI during a test, end check score and reveal, best score and corrupt storage, TR/EN, 390 px layout; no page errors');
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
