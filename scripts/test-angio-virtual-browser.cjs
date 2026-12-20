/**
 * Browser E2E of the virtual coronary page (/angio/virtual/): loads without console errors, a new
 * course changes the tree, dragging the 3D view changes the angles and the cine, a lesion placed
 * from a cine click shows in the 3D view and the cine, the copied link restores the scene, the 3D
 * camera and the cine agree in orientation, no horizontal overflow at 390 px, and frame timing at
 * desktop and phone size. VIRTUAL_SHOT_DIR saves screenshots.
 */
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { startApp } = require('./lib/app-server.cjs');

const SHOT_DIR = process.env.VIRTUAL_SHOT_DIR || '';
const debug = page => page.evaluate(() => {
  const d = window.__virtualCoronary.debug();
  return { state: { seed: d.state.seed, alpha: d.state.alpha, beta: d.state.beta, system: d.state.system, lesions: d.state.lesions, draft: d.state.draft, reference: d.state.reference, ids: d.state.tree.both.map(v => v.id) }, cine: d.cine, scene: d.scene, regions: d.regions };
});
const cineHash = page => page.evaluate(() => {
  const c = document.querySelector('[data-vc-cine]');
  const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let h = 0;
  for (let i = 0; i < data.length; i += 97) h = (h * 31 + data[i]) >>> 0;
  return h;
});
const redPixels = page => page.evaluate(() => {
  const c = document.querySelector('[data-vc-cine]');
  const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let n = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i] > 190 && data[i + 1] < 70 && data[i + 2] < 70) n++;
  return n;
});

async function frameTiming(page, ms = 2000) {
  const raf = await page.evaluate(wait => new Promise(resolve => {
    const t = [];
    const step = now => { t.push(now); if (t.length < 2 || now - t[0] < wait) requestAnimationFrame(step); else resolve((t[t.length - 1] - t[0]) / (t.length - 1)); };
    requestAnimationFrame(step);
  }), ms);
  const d = await debug(page);
  return { rafIntervalMs: Number(raf.toFixed(2)), cineRenderMs: Number(d.cine.meanMs.toFixed(2)), last3dRenderMs: Number(d.scene.lastRenderMs.toFixed(2)) };
}

async function orientation(page) {
  const { projectPoint } = await import(path.resolve('src/angio/fluoro-projection.js'));
  const pts = [[1.2, 0.3, 0.4], [-1.5, -0.4, 0.2], [0.1, -1.4, 0.7], [-0.6, 0.9, -0.8]];
  for (const [a, b] of [[45, -35], [-30, 30], [45, 0], [0, 40]]) {
    await page.evaluate(([x, y]) => { location.hash = `#seed=1&sys=left&a=${x}&b=${y}`; }, [a, b]);
    await page.waitForFunction(([x, y]) => window.__virtualCoronary.debug().state.alpha === x && window.__virtualCoronary.debug().state.beta === y, [a, b]);
    const s3 = await page.evaluate(list => list.map(p => window.__virtualCoronary.debug().project3d(p)), pts);
    for (let i = 1; i < pts.length; i++) {
      const c0 = projectPoint(pts[0], a, b);
      const c1 = projectPoint(pts[i], a, b);
      const du = c1.u - c0.u; const dv = c1.v - c0.v;
      if (Math.abs(du) > 0.1) assert.equal(Math.sign(s3[i].x - s3[0].x), Math.sign(du), `3D and cine screen x agree at ${a}/${b}`);
      if (Math.abs(dv) > 0.1) assert.equal(Math.sign(s3[i].y - s3[0].y), Math.sign(dv), `3D and cine screen y agree at ${a}/${b}`);
    }
  }
}

async function desktop(browser, url) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // The dev server has no favicon for any page of the site; that request is not part of this page.
  page.on('console', m => { if (m.type() === 'error' && !/favicon\.ico/.test(m.location().url)) errors.push(`${m.text()} ${m.location().url}`); });
  await page.goto(`${url}/angio/virtual/?lang=en#seed=1&sys=left&a=45&b=-35`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.vc-3d-canvas');
  await page.waitForTimeout(300);
  const timing = await frameTiming(page);
  const first = await debug(page);
  assert.equal(first.state.seed, 1);
  assert.ok(first.scene.tubes > 15, '3D tubes drawn');
  assert.ok(await page.locator('.vc-label').count() > 10, 'segment labels');

  // New course: another seed and another tree.
  await page.click('[data-vc-act="new"]');
  const second = await debug(page);
  assert.notEqual(second.state.seed, first.state.seed, 'new seed');
  assert.ok(second.scene.geometries > 0);
  await page.evaluate(() => { location.hash = '#seed=1&sys=left&a=45&b=-35'; });
  await page.waitForFunction(() => window.__virtualCoronary.debug().state.seed === 1);

  // Pause, then drag the 3D view: angles, readout and cine change.
  await page.click('[data-vc-act="play"]');
  await page.waitForTimeout(150);
  const before = await cineHash(page);
  const box = await page.locator('.vc-3d-canvas').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 40, { steps: 6 });
  await page.mouse.move(box.x + box.width / 2 + 160, box.y + box.height / 2 + 60, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(150);
  const dragged = await debug(page);
  assert.ok(dragged.state.alpha < 45 && dragged.state.beta > -35, `drag turned the C-arm (${dragged.state.alpha}/${dragged.state.beta})`);
  assert.match(await page.locator('[data-vc-angle]').textContent(), /RAO|LAO|AP/);
  assert.ok((await page.evaluate(() => location.hash)).includes(`a=${dragged.state.alpha}&b=${dragged.state.beta}`), 'URL follows the drag');
  assert.notEqual(await cineHash(page), before, 'cine redrawn at the new angles');

  // Standard view, then click a vessel in the cine: the lesion control opens for it.
  await page.click('[data-vc-view="rao-cranial"]');
  await page.waitForTimeout(100);
  const regions = (await debug(page)).regions.filter(r => r.id === 'pLAD' || r.id === 'mLAD');
  const target = regions[0];
  const mid = target.points[Math.floor(target.points.length / 2)];
  const cBox = await page.locator('[data-vc-cine]').boundingBox();
  await page.mouse.click(cBox.x + mid.x * cBox.width / 560, cBox.y + mid.y * cBox.height / 520);
  const picked = await debug(page);
  assert.equal(picked.state.draft.vesselId, target.id, 'cine click opens the lesion control for that segment');
  assert.ok(picked.state.draft.posFraction > 0.2 && picked.state.draft.posFraction < 0.8, 'at that position');
  const redBefore = await redPixels(page);
  await page.selectOption('[data-vc-lesion="grade"]', '90');
  await page.click('[data-vc-lesion="add"]');
  await page.waitForTimeout(150);
  const placed = await debug(page);
  assert.equal(placed.state.lesions.length, 1, 'lesion placed');
  assert.equal(placed.scene.markers, 1, 'marker ring in the 3D view');
  assert.ok(await redPixels(page) > redBefore + 20, 'lesion marker in the cine');
  assert.equal(await page.locator('.vc-lesion-row').count(), 1);
  assert.match(await page.locator('.vc-readout').textContent(), /foreshortening/);

  // Click in the 3D view on a vessel picks it.
  const p3 = await page.evaluate(() => { const d = window.__virtualCoronary.debug(); const v = d.state.tree.both.find(x => x.id === 'pRCA') || d.state.tree.both[0]; return d.project3d(v.points[Math.floor(v.points.length / 2)]); });
  const b3 = await page.locator('.vc-3d-canvas').boundingBox();
  await page.mouse.click(b3.x + p3.x, b3.y + p3.y);
  assert.ok((await debug(page)).state.draft.vesselId, '3D click keeps a draft segment');

  // Link round trip in a fresh page.
  const href = page.url();
  if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, 'desktop-full.png'), fullPage: true });
  const copy = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
  await copy.goto(href, { waitUntil: 'networkidle' });
  await copy.waitForSelector('.vc-3d-canvas');
  const restored = await debug(copy);
  for (const k of ['seed', 'alpha', 'beta', 'system']) assert.equal(restored.state[k], placed.state[k], `link restores ${k}`);
  assert.deepEqual(restored.state.lesions, placed.state.lesions, 'link restores the lesions');
  await copy.close();

  await orientation(page);
  assert.deepEqual(errors, [], `no console errors: ${errors.join(' | ')}`);
  await page.close();
  return timing;
}

async function phone(browser, url) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`${url}/angio/virtual/?lang=tr#seed=7&sys=right&a=45&b=0&l=mRCA_50_90_c`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.vc-3d-canvas');
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 0, `no horizontal overflow at 390 px (${overflow})`);
  const b3 = await page.locator('.vc-3d').boundingBox();
  const bc = await page.locator('[data-vc-cine]').boundingBox();
  assert.ok(bc.y >= b3.y + b3.height - 2, '3D above the cine on a phone');
  const timing = await frameTiming(page);
  if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, 'phone-full.png'), fullPage: true });
  assert.deepEqual(errors, []);
  await ctx.close();
  return timing;
}

(async () => {
  const app = await startApp();
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const d = await desktop(browser, app.url);
    const p = await phone(browser, app.url);
    console.log(`PASS angio virtual browser: load, new course, drag to turn the C-arm, cine pick and lesion in both views, link round trip, 3D/cine orientation, 390 px layout. Frame timing desktop ${JSON.stringify(d)}, phone ${JSON.stringify(p)}`);
  } finally {
    await browser.close();
    await app.close();
  }
})().catch(err => { console.error(err); process.exit(1); });
