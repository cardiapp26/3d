const { chromium } = require('/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,channel:'chrome'});try{
const page=await browser.newPage({viewport:{width:1400,height:900}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(`${process.env.EPS_URL || 'http://127.0.0.1:5173/eps'}/#/mapping`);await page.locator('[data-amap-map]').waitFor();
// Wide screen: the scenarios in a grouped list on the left, the select hidden; the active one pressed.
assert.equal(await page.locator('[data-amap-scenario-list]').isVisible(),true,'scenario list');assert.equal(await page.locator('[data-amap-scenario]').isVisible(),false,'select hidden beside the list');
assert.equal(await page.locator('[data-amap-scenario-item]').count(),await page.locator('[data-amap-scenario] option').count(),'every scenario listed');assert.equal(await page.locator('[data-amap-scenario-item="focal-ra"]').getAttribute('aria-pressed'),'true');
assert.equal(await page.locator('[data-amap-motion]').inputValue(),'live');assert.equal(await page.evaluate(()=>window.epsLab.panel.mapping.getState().playing),true,'live on opening');await page.locator('[data-amap-motion]').selectOption('lat');
const map=page.locator('[data-amap-map]');await map.focus();await page.keyboard.press('ArrowRight');assert.match(await page.locator('[data-amap-point]').textContent(),/LAT/);
await page.evaluate(()=>window.mappingOption = document.querySelector('[data-amap-reference] option'));
await page.locator('[data-amap-play]').click();await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>window.mappingOption === document.querySelector('[data-amap-reference] option')),true,'playback preserves dropdown options');let state=await page.evaluate(()=>window.epsLab.panel.mapping.getState());assert.ok(state.playing && state.progress>0 && state.progress<100);
await page.locator('[data-amap-play]').click();state=await page.evaluate(()=>window.epsLab.panel.mapping.getState());assert.equal(state.playing,false);
await page.locator('[data-amap-full]').click();assert.equal(await page.locator('[data-amap-progress]').inputValue(),'100');
await page.locator('[data-amap-scenario-item="slow-scar"]').click();await page.locator('[data-amap-play]').click();await page.locator('[data-amap-window]').selectOption('dePonti');assert.equal(await page.locator('[data-amap-play]').isDisabled(),true);assert.equal(await page.locator('[data-amap-play]').getAttribute('aria-pressed'),'false');
await page.locator('[data-amap-scenario-item="focal-ra"]').click();await page.evaluate(()=>window.epsLab.setLang('en'));assert.match(await page.locator('[data-amap-play]').textContent(),/Play LAT/);
await page.locator('[data-amap-play]').click();await page.locator('[data-ep-section=live]').click();assert.equal(await page.evaluate(()=>window.epsLab.panel.mapping.getState().playing),false);
await page.locator('[data-ep-section=mapping]').click();await page.setViewportSize({width:390,height:844});await page.waitForTimeout(100);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'no horizontal overflow');assert.equal(await page.locator('[data-amap-scenario-list]').isVisible(),false,'phone: no scenario list');assert.equal(await page.locator('[data-amap-scenario]').isVisible(),true,'phone: scenario select');
await page.setViewportSize({width:1400,height:900});await page.waitForTimeout(100);
await page.locator('[data-amap-scenario-item="flutter"]').click();
await page.locator('[data-amap-motion]').selectOption('live');
await page.waitForTimeout(100);
assert.equal(await page.evaluate(()=>window.epsLab.panel.mapping.getState().playing),true);
assert.match(await page.locator('[data-amap-live-status]').textContent(),/Reentry/);
await page.locator('[data-amap-speed]').selectOption('1');
await page.waitForTimeout(650);
assert.ok(await page.evaluate(()=>window.epsLab.panel.mapping.getState().elapsed)>300,'live repeats across cycles');
await page.locator('[data-amap-play]').click();
const frozen=await page.evaluate(()=>window.epsLab.panel.mapping.getState().elapsed);
await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>window.epsLab.panel.mapping.getState().elapsed),frozen);
const front=()=>page.evaluate(()=>{window.epsLab.panel.mapping.set({elapsed:60});const c=document.querySelector('[data-amap-map]'),ctx=c.getContext('2d'),cs=Math.floor(Math.min(c.clientWidth/30,c.clientHeight/16)),ox=Math.floor((c.clientWidth-cs*30)/2),oy=Math.floor((c.clientHeight-cs*16)/2),dpr=c.width/c.clientWidth,out=[];for(let y=0;y<16;y++)for(let x=0;x<30;x++){if([[2,2],[20,13],[24,3]].some(([a,b])=>a===x&&b===y))continue;const d=ctx.getImageData(Math.floor((ox+(x+.5)*cs)*dpr),Math.floor((oy+(y+.5)*cs)*dpr),1,1).data;if(d[0]===255&&d[1]===255&&d[2]===255)out.push(y*30+x)}return out});
const before=await front();assert.ok(before.length>0,'visible wavefront');
await page.locator('[data-amap-reference]').selectOption('crista');await page.locator('[data-amap-artifact]').click();await page.locator('[data-amap-window]').selectOption('mgh');
assert.deepEqual(await front(),before,'physical wavefront independent of LAT annotation and window');
await page.locator('[data-amap-scenario-item="slow-scar"]').click();await page.locator('[data-amap-window]').selectOption('dePonti');assert.equal(await page.locator('[data-amap-play]').isDisabled(),false,'physical propagation works without LAT window');
assert.match(await page.locator('[data-amap-live-status]').textContent(),/Focal/);
await page.locator('[data-ep-section=live]').click();assert.equal(await page.evaluate(()=>window.epsLab.panel.mapping.getState().playing),false);
await page.locator('[data-ep-section=mapping]').click();await page.locator('[data-amap-full]').click();assert.equal(await page.locator('[data-amap-motion]').inputValue(),'lat');
// Roving catheter site selection (phase F38, Handbook 8.4B): card on the focal right atrial map only, traces per site, graded choice.
await page.locator('[data-amap-scenario-item="slow-scar"]').click();assert.equal(await page.locator('[data-amap-roving]').isVisible(),false,'roving card only on its scenario');
await page.locator('[data-amap-scenario-item="focal-ra"]').click();assert.equal(await page.locator('[data-amap-roving]').isVisible(),true);
assert.equal(await page.locator('[data-amap-site]').count(),4);assert.equal(await page.locator('[data-amap-site-verdict]').isVisible(),false,'no verdict before a choice');
await page.locator('[data-amap-site="1"]').click();assert.equal(await page.locator('[data-amap-traces] polyline').count(),4,'P, Map D, Map P, Uni');assert.match(await page.locator('[data-amap-site-measure]').textContent(),/cavity potential/);
await page.locator('[data-amap-site="4"]').click();await page.locator('[data-amap-choose]').click();
assert.equal(await page.locator('[data-amap-site-verdict]').getAttribute('data-grade'),'incorrect');assert.equal(await page.locator('[data-amap-check=distalFirst]').getAttribute('data-ok'),'true');assert.equal(await page.locator('[data-amap-check=sharpQS]').getAttribute('data-ok'),'false');
await page.locator('[data-amap-site="2"]').click();assert.equal(await page.locator('[data-amap-site-verdict]').isVisible(),false,'a new site clears the verdict');
assert.deepEqual(await page.locator('[data-amap-beat]').evaluateAll(n=>n.map(x=>x.dataset.amapBeat)),['catheter','tachycardia'],'catheter beat then the tachycardia beat');
await page.locator('[data-amap-choose]').click();assert.equal(await page.locator('[data-amap-site-verdict]').getAttribute('data-grade'),'incorrect');assert.equal(await page.locator('[data-amap-check=tachycardia]').getAttribute('data-ok'),'false');assert.equal(await page.locator('[data-amap-check=sharpQS]').getAttribute('data-ok'),'true');
await page.locator('[data-amap-site="3"]').click();await page.locator('[data-amap-choose]').click();assert.equal(await page.locator('[data-amap-site-verdict]').getAttribute('data-grade'),'correct');
assert.equal(await page.locator('[data-amap-site-verdict] [data-ok=false]').count(),0);assert.match(await page.locator('[data-amap-site-note]').textContent(),/directly beneath/);
await page.evaluate(()=>window.epsLab.setLang('tr'));assert.match(await page.locator('[data-amap-choose]').textContent(),/RF ver/);assert.match(await page.locator('[data-amap-site-verdict]').textContent(),/Doğru yer/);
// Pace map and Substrate tabs: the scenarios in a grouped list on the left (ep-grouped-list.js), the select hidden.
for(const [tab,key,ids] of [['pacemap','pmap',['focal','papillary','fascicular','scar']],['substrate','smap',['ischemic','nicm']]]){await page.goto(`${process.env.EPS_URL || 'http://127.0.0.1:5173/eps'}/#/${tab}`);await page.locator(`[data-${key}-scenario-list]`).waitFor();
assert.equal(await page.locator(`[data-${key}-scenario]`).isVisible(),false,`${tab}: select hidden beside the list`);assert.deepEqual(await page.locator(`[data-${key}-scenario-item]`).evaluateAll((n,attr)=>n.map((b)=>b.getAttribute(attr)),`data-${key}-scenario-item`),ids,`${tab}: every scenario listed in group order`);
await page.locator(`[data-${key}-scenario-item="${ids.at(-1)}"]`).click();assert.equal(await page.locator(`[data-${key}-scenario-item="${ids.at(-1)}"]`).getAttribute('aria-pressed'),'true');assert.equal(await page.locator(`[data-${key}-scenario]`).inputValue(),ids.at(-1),`${tab}: list and select agree`);}
assert.deepEqual(errors,[]);console.log('PASS mapping UI: selection, playback, pause, full map, invalid window, EN, hidden-tab stop, mobile overflow, resize, live reentry cycles, speed, physical wavefront independent of LAT, focal spread, pace map and substrate scenario lists, roving catheter site selection (4 sites, traces, catheter ectopy pitfall, graded choice, TR/EN)');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
