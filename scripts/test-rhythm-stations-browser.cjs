// Browser check of the rhythm stations: atrial rhythms, AV junction with accessory pathways, PVC sites.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const { startApp } = require('./lib/app-server.cjs');

const STATIONS = [
  { id: 'atrial-rhythms', num: '03', first: 'typical-ccw', cases: 10, atlas: true, names: 10 },
  { id: 'av-reentry', num: '04', first: 'wpw', cases: 8, atlas: true, names: 7 },
  { id: 'pvc-sites', num: '05', first: 'rvot-septal', cases: 12, ecgs: 12, atlas: true }
];
// A station on the 3D atlas is ready when its canvas is; a 2D station when its tissue cells are drawn.
const READY = { true: '.rl-stage[data-ready="true"] canvas', false: '[data-rl-map] [data-rl-cell]' };
const CIRCUITS = ['typical-ccw', 'typical-cw', 'mitral-ccw', 'mitral-cw'];
// Names on the heart of the AV junction station that depend on the rhythm, and the rhythms that show them.
const AV_NAMES = { kent: ['wpw', 'orthodromic', 'antidromic'], mahaim: ['mahaim-sinus', 'mahaim'], slow: ['avnrt', 'avnrt-atypical'], fast: ['avnrt', 'avnrt-atypical'] };
const seek = (page, value) => page.$eval('[data-rl] [data-cycle-scrub]', (input, v) => {
  input.value = String(v);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  // The clock draws on the next animation frame.
  return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
}, value);
const fills = page => page.$$eval('[data-rl-map] [data-rl-cell]', nodes => nodes.map(n => n.getAttribute('fill')).join());

async function checkStation(page, { id, num, first, cases, names, atlas = false, ecgs = cases }) {
  await page.click(`[data-station="${id}"]`);
  await page.waitForSelector(READY[atlas], { state: 'attached' });
  assert.equal(await page.locator('[data-pathophys-station-num]').textContent(), `İSTASYON ${num}`);
  assert.equal(await page.locator('[data-rl]').count(), 1, 'the previous station is removed');
  assert.equal(await page.getAttribute('[data-rl]', 'data-rl-current'), first);
  if (id === 'pvc-sites') assert.equal(await page.locator('[data-rl-site]').count(), 12);
  else assert.ok(await page.locator('[data-rl-map] [data-at]').count() > names, `${id} names on the atlas`);
  const ids = await page.$$eval('[data-rl-case]', nodes => nodes.map(n => n.dataset.rlCase));
  assert.equal(ids.length, cases, `${id} cases`);
  assert.equal(await page.locator('.rl-table tbody tr').count(), cases, `${id} table rows`);
  const seen = new Set(), views = new Set();
  for (const item of ids) {
    await page.click(`[data-rl-case="${item}"]`);
    const frames = new Set();
    if (id === 'atrial-rhythms') {
      // A circuit is seen from the ventricles, which turn to glass; a focus has its mark on the heart.
      const stage = page.locator('.rl-stage:not([data-turning])'), circuit = CIRCUITS.includes(item);
      assert.equal(await stage.getAttribute('data-wall'), circuit ? 'ventricles' : 'none', item);
      assert.equal(await stage.locator('[data-atr-focus]').count(), circuit ? 0 : item === 'mat' ? 4 : 1, `${item} foci`);
    }
    if (id === 'av-reentry') {
      // The AV node is seen through the right atrium; a pathway has its name on the heart only when the rhythm uses it.
      const stage = page.locator('.rl-stage:not([data-turning])');
      assert.equal(await stage.getAttribute('data-wall'), AV_NAMES.slow.includes(item) ? 'ra' : 'none', item);
      for (const [name, rhythms] of Object.entries(AV_NAMES)) assert.equal(await stage.locator(`[data-avr-name="${name}"]`).count(), Number(rhythms.includes(item)), `${item} ${name}`);
      // The strip is drawn with the times of the heart on the screen: on the atlas the left lateral Kent bundle gives RP 120 ms.
      if (item === 'orthodromic') assert.match(await page.locator('[data-rl-strip]').textContent(), /RP 120 ms/, 'the strip takes the times of the atlas');
    }
    if (id === 'pvc-sites') {
      const stage = page.locator('.rl-stage:not([data-turning])');
      const wall = ['rvot-septal','para-his','tricuspid','moderator'].includes(item) ? 'rv'
        : ['lvot-cusp','mitral','papillary-al','papillary-pm','fascicle'].includes(item) ? 'lv' : 'none';
      assert.equal(await stage.getAttribute('data-wall'), wall, item);
      assert.equal(await page.locator('.lv-cards [data-axis]').count(),12);
      await page.locator('[data-axis="II"]').click();
      await page.locator('.lv-detail button').first().click();
      assert.equal(await stage.locator('[data-pole] text').textContent(),'II +');
      await page.locator('.lead-vectors[data-active=true]').waitFor();
      views.add(await stage.locator('[data-rl-site=mitral]').getAttribute('transform'));
    }
    for (const phase of id === 'pvc-sites' ? [.35,.505,.525] : [0.03, 0.05, 0.35, 0.37, 0.505, 0.54, 0.57]) {
      await seek(page, phase);
      frames.add(atlas ? (await page.locator('.rl-stage canvas').screenshot()).toString('base64') : await fills(page));
    }
    assert.ok(frames.size >= 3, `${id} ${item}: the wave moves with the clock`);
    assert.equal(await page.locator('[data-rl-case][aria-pressed="true"]').getAttribute('data-rl-case'), item);
    assert.equal(await page.locator('.rl-table tr.is-current').getAttribute('data-rl-row'), item);
    const markup = await page.$eval('[data-rl]', node => node.innerHTML);
    assert.ok(!/NaN|undefined|\[object/.test(markup), `${id} ${item} markup`);
    seen.add(await page.$eval('[data-rl-strip]', node => node.innerHTML));
  }
  if (id === 'pvc-sites') assert.equal(views.size, cases, 'distinct site views');
  assert.equal(seen.size, ecgs, `${id}: number of different ECGs`);
}

// The PVC heart while the atlas loads, without the atlas, and after the station closes; the atrial map and the AV junction without the atlas.
async function checkAtlasStates(browser, url) {
  const open = async (handler, station = 'pvc-sites') => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 950 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/cardiovascular.glb', handler);
    await page.goto(`${url}/pathophysiology/?lang=tr`, { waitUntil: 'load' });
    await page.click(`[data-station="${station}"]`);
    return { page, errors };
  };
  let release;
  const held = new Promise(done => { release = done; });
  const slow = await open(async route => { await held; await route.continue(); });
  await slow.page.waitForSelector('.rl-stage canvas');
  await slow.page.click('.rl-tools [data-visual-action="reset"]');
  await slow.page.press('.rl-stage canvas', 'Home');
  release();
  await slow.page.waitForSelector('.rl-stage[data-ready="true"]');
  const canvas = await slow.page.$('.rl-stage canvas');
  assert.equal(await canvas.getAttribute('role'), 'img');
  await slow.page.click('[data-station="flutter-af"]');
  assert.ok(await canvas.evaluate(node => node.getContext('webgl2').isContextLost()), 'closing the station frees its WebGL context');
  assert.deepEqual(slow.errors, []);

  const flat = await open(route => route.abort());
  const map = flat.page.locator('[data-rl-map]');
  await map.locator('[data-rl-cell]').first().waitFor({ state: 'attached' });
  assert.equal(await flat.page.locator('.rl-stage').count(), 0);
  assert.equal(await map.getAttribute('aria-hidden'), null, 'the 2D diagram is not hidden from screen readers');
  await flat.page.click('.rl-figures figure:first-child [data-visual-action="plus"]');
  assert.notEqual(await map.getAttribute('viewBox'), '0 0 520 400', 'the 2D diagram zooms');
  await flat.page.click('.rl-figures figure:first-child [data-visual-action="reset"]');
  await map.locator('[data-rl-site="crux"]').click();
  assert.equal(await flat.page.getAttribute('[data-rl]', 'data-rl-current'), 'crux');
  await seek(flat.page, .35);
  const before = await fills(flat.page);
  await seek(flat.page, .505);
  assert.notEqual(await fills(flat.page), before, 'the 2D wave moves with the clock');
  assert.deepEqual(flat.errors, []);

  const atria = await open(route => route.abort(), 'atrial-rhythms');
  await atria.page.locator('[data-rl-map] [data-rl-cell]').first().waitFor({ state: 'attached' });
  assert.equal(await atria.page.locator('.rl-stage').count(), 0);
  assert.ok(await atria.page.locator('[data-rl-map] [data-rl-cell]').count() > 600, 'the 2D atria have their tissue cells');
  await atria.page.click('[data-rl-case="at-csos"]');
  await seek(atria.page, .03);
  const early = await fills(atria.page);
  await seek(atria.page, .35);
  assert.notEqual(await fills(atria.page), early, 'the 2D atrial wave moves with the clock');
  assert.deepEqual(atria.errors, []);

  const junction = await open(route => route.abort(), 'av-reentry');
  await junction.page.locator('[data-rl-map] [data-rl-cell]').first().waitFor({ state: 'attached' });
  assert.equal(await junction.page.locator('.rl-stage').count(), 0);
  assert.ok(await junction.page.locator('[data-rl-map] [data-rl-cell]').count() > 500, 'the 2D heart section has its tissue cells');
  await junction.page.click('[data-rl-case="orthodromic"]');
  assert.equal(await junction.page.locator('[data-rl-map] [data-avr-run="kent"]').count(), 1, 'the 2D section draws the Kent bundle');
  assert.match(await junction.page.locator('[data-rl-strip]').textContent(), /RP 90 ms/, 'without the atlas the strip takes the times of the section');
  await seek(junction.page, .03);
  const systole = await fills(junction.page);
  await seek(junction.page, .07);
  assert.notEqual(await fills(junction.page), systole, 'the 2D wave of the AV junction moves with the clock');
  assert.deepEqual(junction.errors, []);
  await Promise.all([slow.page.close(), flat.page.close(), atria.page.close(), junction.page.close()]);
}

(async () => {
  const app = await startApp();
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const atlasStates = checkAtlasStates(browser, app.url).then(() => null, error => error);
    const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${app.url}/pathophysiology/?lang=tr`, { waitUntil: 'load' });
    for (const station of STATIONS) await checkStation(page, station);

    const map = page.locator('[data-rl-map]');
    await map.scrollIntoViewIfNeeded();
    const box = await map.boundingBox();
    const face = map.locator('[data-rl-site=mitral]');
    const front = await face.getAttribute('transform');
    await page.mouse.move(box.x + box.width * .5, box.y + box.height * .5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .64, box.y + box.height * .56, { steps: 6 });
    await page.mouse.up();
    assert.notEqual(await face.getAttribute('transform'), front);
    await page.locator('.rl-figures figure:first-child [data-visual-action="reset"]').click();
    assert.equal(await face.getAttribute('transform'), front);
    const canvas = page.locator('.rl-stage canvas');
    for (let i=0;i<24;i++) {
      await canvas.press('ArrowRight');
      if (i===11) assert.notEqual(await face.getAttribute('transform'), front);
    }
    const coords = value => value.match(/-?[0-9.]+/g).map(Number);
    const end = coords(await face.getAttribute('transform'));
    assert.ok(coords(front).every((x,i)=>Math.abs(x-end[i])<.01), '360 degree orbit returns to start');
    // Arrow keys move the viewer: from higher up, a focus on the near wall sits lower on the screen.
    const nearSite = map.locator('[data-rl-site=moderator]'), height = async () => coords(await nearSite.getAttribute('transform'))[1];
    const level = await height();
    await canvas.press('ArrowUp');
    assert.ok(await height() > level, 'ArrowUp raises the viewpoint');
    await canvas.press('ArrowDown');
    assert.ok(Math.abs(await height() - level) < .01, 'ArrowDown undoes ArrowUp');
    const opaque = await canvas.screenshot();
    await page.click('.rl-tools [aria-pressed]');
    assert.ok(!opaque.equals(await canvas.screenshot()), 'transparent walls');
    // A site on the heart selects the PVC; a name in the table does the same.
    await page.locator('[data-rl-site="crux"]').click();
    assert.equal(await page.getAttribute('[data-rl]', 'data-rl-current'), 'crux');
    await page.click('[data-rl-pick="fascicle"]');
    assert.equal(await page.getAttribute('[data-rl]', 'data-rl-current'), 'fascicle');
    await page.waitForSelector('.rl-stage[data-wall=lv]:not([data-turning])');
    await page.evaluate(() => {
      for (const id of ['crux','mitral','moderator']) document.querySelector(`[data-rl-case="${id}"]`).click();
    });
    await page.waitForSelector('.rl-stage[data-wall=rv]:not([data-turning])');
    await page.click('[data-rl-case=fascicle]');
    await page.waitForSelector('.rl-stage[data-wall=lv]:not([data-turning])');
    // The language switch keeps the case.
    await page.click('[data-pathophys-lang="en"]');
    assert.equal(await page.getAttribute('[data-rl]', 'data-rl-current'), 'fascicle');
    assert.match(await page.locator('[data-rl-name]').textContent(), /Left posterior fascicle/);
    // Playing moves the clock.
    const before = await page.inputValue('[data-rl] [data-cycle-scrub]');
    await page.click('[data-rl] [data-motion-toggle]');
    await page.waitForTimeout(400);
    assert.notEqual(await page.inputValue('[data-rl] [data-cycle-scrub]'), before, 'play runs the clock');

    // Phone: no sideways scroll of the page, in either language.
    await page.setViewportSize({ width: 390, height: 844 });
    for (const { id, atlas = false } of STATIONS) {
      await page.goto(`${app.url}/pathophysiology/?lang=en#${id}`, { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector(READY[atlas], { state: 'attached' });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id} fits a phone`);
    }
    const atlasError = await atlasStates;
    if (atlasError) throw atlasError;
    assert.deepEqual(errors, []);
    console.log('PASS: rhythm stations browser verification.');
  } finally {
    await browser.close();
    await app.close();
  }
})();
