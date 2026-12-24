// Browser check of the rhythm stations: atrial rhythms, AV junction with accessory pathways, PVC sites.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const { startApp } = require('./lib/app-server.cjs');

const STATIONS = [
  { id: 'atrial-rhythms', num: '03', first: 'typical-ccw', cases: 10, cells: 600 },
  { id: 'av-reentry', num: '04', first: 'wpw', cases: 8, cells: 500 },
  { id: 'pvc-sites', num: '05', first: 'rvot-septal', cases: 12, ecgs: 12, cells: 500 }
];
const seek = (page, value) => page.$eval('[data-rl] [data-cycle-scrub]', (input, v) => {
  input.value = String(v);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  // The clock draws on the next animation frame.
  return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
}, value);
const fills = page => page.$$eval('[data-rl-map] [data-rl-cell]', nodes => nodes.map(n => n.getAttribute('fill')).join());

async function checkStation(page, { id, num, first, cases, cells, ecgs = cases }) {
  await page.click(`[data-station="${id}"]`);
  await page.waitForSelector(id === 'pvc-sites' ? '.pvc-stage[data-ready="true"] canvas' : '[data-rl-map] [data-rl-cell]', { state: 'attached' });
  assert.equal(await page.locator('[data-pathophys-station-num]').textContent(), `İSTASYON ${num}`);
  assert.equal(await page.locator('[data-rl]').count(), 1, 'the previous station is removed');
  assert.equal(await page.getAttribute('[data-rl]', 'data-rl-current'), first);
  if (id === 'pvc-sites') assert.equal(await page.locator('[data-rl-site]').count(), 12);
  else assert.ok(await page.locator('[data-rl-map] [data-rl-cell]').count() > cells, `${id} tissue cells`);
  const ids = await page.$$eval('[data-rl-case]', nodes => nodes.map(n => n.dataset.rlCase));
  assert.equal(ids.length, cases, `${id} cases`);
  assert.equal(await page.locator('.rl-table tbody tr').count(), cases, `${id} table rows`);
  const seen = new Set(), views = new Set();
  for (const item of ids) {
    await page.click(`[data-rl-case="${item}"]`);
    const frames = new Set();
    const atlas = id === 'pvc-sites';
    if (atlas) {
      const stage = page.locator('.pvc-stage:not([data-turning])');
      const wall = ['rvot-septal','para-his','tricuspid','moderator'].includes(item) ? 'rv'
        : ['lvot-cusp','mitral','papillary-al','papillary-pm','fascicle'].includes(item) ? 'lv' : 'none';
      assert.equal(await stage.getAttribute('data-wall'), wall, item);
      views.add(await stage.locator('[data-rl-site=mitral]').getAttribute('transform'));
    }
    for (const phase of atlas ? [.35,.505,.525] : [0.03, 0.05, 0.35, 0.37, 0.505, 0.54, 0.57]) {
      await seek(page, phase);
      frames.add(atlas ? (await page.locator('.pvc-stage canvas').screenshot()).toString('base64') : await fills(page));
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

(async () => {
  const app = await startApp();
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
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
    const canvas = page.locator('.pvc-stage canvas');
    for (let i=0;i<24;i++) {
      await canvas.press('ArrowRight');
      if (i===11) assert.notEqual(await face.getAttribute('transform'), front);
    }
    const coords = value => value.match(/-?[0-9.]+/g).map(Number);
    const end = coords(await face.getAttribute('transform'));
    assert.ok(coords(front).every((x,i)=>Math.abs(x-end[i])<.01), '360 degree orbit returns to start');
    const opaque = await canvas.screenshot();
    await page.click('.pvc-tools [aria-pressed]');
    assert.ok(!opaque.equals(await canvas.screenshot()), 'transparent walls');
    // A site on the heart selects the PVC; a name in the table does the same.
    await page.locator('[data-rl-site="crux"]').click();
    assert.equal(await page.getAttribute('[data-rl]', 'data-rl-current'), 'crux');
    await page.click('[data-rl-pick="fascicle"]');
    assert.equal(await page.getAttribute('[data-rl]', 'data-rl-current'), 'fascicle');
    await page.waitForSelector('.pvc-stage[data-wall=lv]:not([data-turning])');
    await page.evaluate(() => {
      for (const id of ['crux','mitral','moderator']) document.querySelector(`[data-rl-case="${id}"]`).click();
    });
    await page.waitForSelector('.pvc-stage[data-wall=rv]:not([data-turning])');
    await page.click('[data-rl-case=fascicle]');
    await page.waitForSelector('.pvc-stage[data-wall=lv]:not([data-turning])');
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
    for (const { id } of STATIONS) {
      await page.goto(`${app.url}/pathophysiology/?lang=en#${id}`, { waitUntil: 'load' });
      await page.reload({ waitUntil: 'load' });
      await page.waitForSelector(id === 'pvc-sites' ? '.pvc-stage[data-ready="true"] canvas' : '[data-rl-map] [data-rl-cell]', { state: 'attached' });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${id} fits a phone`);
    }
    assert.deepEqual(errors, []);
    console.log('PASS: rhythm stations browser verification.');
  } finally {
    await browser.close();
    await app.close();
  }
})();
