// Browser test: schematic coronary fluoroscopy cine look (/angio/). The image is not blank, an
// injection changes vessel pixels over time, the route control changes the catheter, 90 % and
// 99 % lesions draw differently, and frame time stays reasonable (desktop and 390 px).
// SHOT_DIR (optional) receives PNG renders of the lesion examples.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { startApp } = require('./lib/app-server.cjs');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const FRAMES = 120;
const MAX_SCRIPT_MS = 6;
/** 60 Hz frame is 16.7 ms; allow a few missed frames in a busy test machine. */
const MAX_INTERVAL_MS = 22;

/** Renders states into a detached 560x520 canvas and returns per-state pixel statistics. */
const renderStats = (page, states) => page.evaluate(async list => {
  const { renderFluoroscopyCanvas } = await import('/src/angio/fluoroscopy-sim.js');
  return list.map(state => {
    const c = document.createElement('canvas');
    c.width = 560; c.height = 520;
    renderFluoroscopyCanvas(c, state);
    const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    let dark = 0, sum = 0, sum2 = 0, n = 0;
    const cx = c.width / 2, cy = c.height / 2, r = Math.min(c.width, c.height) * 0.4;
    for (let y = 0; y < c.height; y += 1) for (let x = 0; x < c.width; x += 1) {
      if (Math.hypot(x - cx, y - cy) > r) continue;
      const i = (y * c.width + x) * 4;
      const g = (data[i] + data[i + 1] + data[i + 2]) / 3;
      if (g < 45) dark += 1;
      sum += g; sum2 += g * g; n += 1;
    }
    const mean = sum / n;
    return { dark, mean, sd: Math.sqrt(sum2 / n - mean * mean), url: c.toDataURL() };
  });
}, states);

/**
 * Renderer cost in the page: one render per requestAnimationFrame for FRAMES frames, on a separate
 * canvas of the studio size. `js` is the script time per render; `interval` is the mean time
 * between frames, which includes raster and compositing (about 16.7 ms when the display rate is
 * kept). No pixel readback: readback can move Chrome's canvas to the CPU and distort the time.
 */
const frameTimes = (page, moving) => page.evaluate(async ({ frames, moving }) => {
  const { renderFluoroscopyCanvas } = await import('/src/angio/fluoroscopy-sim.js');
  const host = document.querySelector('#angio-fluo-canvas');
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `position:fixed;left:0;top:0;width:${host.clientWidth}px;height:${host.clientHeight}px;z-index:9999`;
  document.body.append(canvas);
  let js = 0;
  const stamps = [];
  await new Promise(resolve => {
    let i = 0;
    const tick = now => {
      stamps.push(now);
      const t0 = performance.now();
      renderFluoroscopyCanvas(canvas, {
        alpha: moving ? 45 - (i % 60) : 45, beta: -35, system: 'left', beatPhase: (i / 30) % 1,
        injectionTime: (i % 90) / 30, holdContrast: false
      });
      js += performance.now() - t0;
      i += 1;
      if (i < frames) requestAnimationFrame(tick); else resolve();
    };
    requestAnimationFrame(tick);
  });
  canvas.remove();
  const intervals = stamps.slice(1).map((t, k) => t - stamps[k]).sort((a, b) => a - b);
  return {
    js: js / frames,
    interval: intervals.reduce((a, b) => a + b, 0) / intervals.length,
    p95: intervals[Math.floor(intervals.length * 0.95)],
    size: `${host.clientWidth}x${host.clientHeight}`,
    dpr: window.devicePixelRatio
  };
}, { frames: FRAMES, moving });

function savePng(dir, name, url) {
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
}

(async () => {
  const app = await startApp();
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  const shots = process.env.SHOT_DIR || '';
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${app.url}/angio/?lang=en`);
    await page.waitForFunction(() => document.querySelector('[data-angio-atlas]')?.dataset.ready === 'true', undefined, { timeout: 60000 });
    await page.locator('[data-angio-schematic] summary').click();
    const canvas = page.locator('#angio-fluo-canvas');
    await canvas.waitFor();

    // 1. Not blank: thorax texture plus dark contrast vessels.
    const base = { alpha: 45, beta: -35, system: 'left', showLabels: false, frameIndex: 0 };
    const [still] = await renderStats(page, [base]);
    assert.ok(still.sd > 12 && still.dark > 1500, `image has structure (sd ${still.sd.toFixed(1)}, dark ${still.dark})`);

    // 2. Injection: vessels absent before, filling, filled, washed out (hold off).
    const times = [0, 0.15, 0.4, 1.2, 6];
    const inj = await renderStats(page, times.map(t => ({ ...base, holdContrast: false, injectionTime: t, showCatheter: false })));
    const dark = inj.map(s => s.dark);
    assert.ok(dark[1] > dark[0] && dark[2] > dark[1] && dark[3] >= dark[2] * 0.95, `contrast advances: ${dark.join(', ')}`);
    assert.ok(dark[4] < dark[3] * 0.3, `contrast washes out: ${dark.join(', ')}`);
    inj.forEach((s, i) => savePng(shots, `inject-${times[i]}s`, s.url));

    // 3. Route state changes the catheter.
    const [fem, rad] = await renderStats(page, [{ ...base, catheterRoute: 'femoral' }, { ...base, catheterRoute: 'radial' }]);
    assert.notEqual(fem.url, rad.url, 'route changes pixels');
    savePng(shots, 'route-femoral', fem.url);
    savePng(shots, 'route-radial', rad.url);

    // 4. Studio controls: route buttons, hold toggle, inject button over time.
    await page.locator('[data-toggle-cine]').click(); // freeze
    const before = await canvas.evaluate(el => el.toDataURL());
    await page.locator('[data-catheter-route="radial"]').click();
    assert.equal(await page.locator('[data-catheter-route="radial"]').getAttribute('aria-pressed'), 'true');
    assert.notEqual(await canvas.evaluate(el => el.toDataURL()), before, 'route control redraws the catheter');
    await page.locator('[data-hold-contrast]').uncheck();
    const idle = await canvas.evaluate(el => el.toDataURL());
    await page.locator('[data-inject-contrast]').click();
    const frames = [];
    for (let i = 0; i < 4; i++) { await page.waitForTimeout(220); frames.push(await canvas.evaluate(el => el.toDataURL())); }
    assert.ok(new Set([idle, ...frames]).size >= 4, 'injection changes the frozen image over time');
    await page.locator('[data-hold-contrast]').check();
    await page.locator('[data-angio-lang="tr"]').click();
    assert.match(await page.locator('[data-fluoro-controls]').textContent(), /Radyal \(sağ\)/);
    assert.match(await page.locator('[data-fluoro-controls]').textContent(), /Kontrastı tut/);
    assert.equal(await page.locator('[data-catheter-route="radial"]').getAttribute('aria-pressed'), 'true', 'route survives a language switch');

    // 5. 90 % versus 99 % (hidden markers), eccentric RCA in two views, bifurcation, occlusion.
    const lcx = pct => ({ ...base, alpha: -30, beta: -30, hideLesionMarkers: true, activeLesions: [{ vesselId: 'pLCx', pct, posFraction: 0.5 }] });
    const [s90, s99] = await renderStats(page, [lcx(90), lcx(99)]);
    assert.ok(s99.dark < s90.dark, `99 % draws less contrast than 90 % (${s99.dark} < ${s90.dark})`);
    savePng(shots, 'lcx-90', s90.url);
    savePng(shots, 'lcx-99', s99.url);
    const examples = await page.evaluate(async () => (await import('/src/angio/angio-data.js')).CLINICAL_LESIONS
      .filter(l => ['rca_mid_eccentric', 'lad_diagonal_medina'].includes(l.id)));
    const [eccRao, eccLao, medina, cto] = await renderStats(page, [
      { ...base, system: 'right', alpha: -30, beta: 0, activeLesion: examples.find(l => l.id === 'rca_mid_eccentric') },
      { ...base, system: 'right', alpha: 45, beta: 0, activeLesion: examples.find(l => l.id === 'rca_mid_eccentric') },
      { ...base, alpha: 40, beta: 35, activeLesion: examples.find(l => l.id === 'lad_diagonal_medina') },
      { ...base, alpha: 90, beta: 0, hideLesionMarkers: true, activeLesions: [{ vesselId: 'dLAD', pct: 100, posFraction: 0.35 }] }
    ]);
    [['rca-eccentric-rao30', eccRao], ['rca-eccentric-lao45', eccLao], ['medina-lao-cranial', medina], ['dlad-cto-lateral', cto]]
      .forEach(([name, s]) => savePng(shots, name, s.url));

    // 6. Frame time (renderer only), desktop then 390 px phone width.
    const desktop = { cine: await frameTimes(page, false), dragging: await frameTimes(page, true) };
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'no overflow at 390 px');
    const phone = { cine: await frameTimes(page, false), dragging: await frameTimes(page, true) };
    const fmt = t => `${t.size} css px, dpr ${t.dpr}: script ${t.js.toFixed(2)} ms/frame, frame interval ${t.interval.toFixed(1)} ms (p95 ${t.p95.toFixed(1)})`;
    for (const [name, r] of [['desktop 1440', desktop], ['phone 390', phone]]) {
      console.log(`${name} cine     ${fmt(r.cine)}`);
      console.log(`${name} dragging ${fmt(r.dragging)}`);
      assert.ok(r.cine.js < MAX_SCRIPT_MS && r.dragging.js < MAX_SCRIPT_MS, `${name}: renderer script time is small`);
      assert.ok(r.cine.interval < MAX_INTERVAL_MS, `${name}: cine keeps the display rate`);
    }
    assert.deepEqual(errors, [], 'no page errors');
    console.log('PASS angio fluoro browser: structure, injection over time, route control, hold toggle, TR labels, 90 vs 99 %, frame time');
  } finally { await browser.close(); await app.close(); }
})().catch(e => { console.error(e); process.exit(1); });
