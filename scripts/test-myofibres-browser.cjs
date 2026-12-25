// Muscle fibre view in the browser. Usage: APP_URL=... node scripts/test-myofibres-browser.cjs [screenshotPrefix]
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const APP = process.env.APP_URL || 'http://127.0.0.1:5173', shot = process.argv[2];

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    for (const [name, viewport, lang] of [['desktop', { width: 1440, height: 950 }, 'tr'], ['phone', { width: 390, height: 844 }, 'en']]) {
      const page = await browser.newPage({ viewport });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
      page.on('response', r => { if (r.status() >= 400) console.log(`note: ${r.status()} ${r.url()}`); });
      await page.addInitScript(l => localStorage.setItem('cardia_lang', l), lang);
      await page.goto(`${APP}/#/mode/anatomy`);
      await page.waitForSelector('#viewport[data-model-ready=true]');
      const state = () => page.evaluate(() => ({ ...window.heart.getMyofibres(), playing: window.heart.getCycleState().playing, speed: window.heart.getCycleState().speed, dark: window.heart.getStudioDark(), seg: window.heart.getState().segmentation, lv: window.heart.getMeshes('lv')[0].visible, rv: window.heart.getMeshes('rv')[0].visible }));
      const pick = selector => page.locator(selector).evaluate(el => el.click());
      await pick('#fibre-toggle');
      let s = await state();
      assert.ok(s.shown && s.playing && s.dark && !s.lv && s.rv, `${name}: fibres replace the LV wall, beat runs, dark stage`);
      assert.ok(s.vertices > 200000 || name === 'phone', 'desktop fibre count');
      const read = phase => page.evaluate(p => { window.heart.setBeating(false); window.heart.seekCycle(p); return [...document.querySelectorAll('[data-fibre-value]')].map(e => e.textContent); }, phase);
      assert.deepEqual(await read(0.88), ['↺ 11°', '↻ 5°', '↺ 15°'], 'end-systolic rotation of apex, base and twist');
      assert.deepEqual(await read(0.3), ['0°', '0°', '0°'], 'untwisted in diastasis');
      const box = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(); const p = r('.fibre-panel'), v = r('#viewport'), d = r('.view-controls'); return { inside: p.left >= v.left && p.right <= v.right + 1 && p.bottom <= v.bottom + 1, clear: p.bottom <= d.top || p.right <= d.left || p.left >= d.right }; });
      if (shot) { await read(0.88); await page.waitForTimeout(300); await page.screenshot({ path: `${shot}-${name}.png` }); }
      assert.ok(box.inside, `${name}: panel inside the viewport`);
      assert.ok(box.clear, `${name}: panel clear of the view dock`);
      for (const layer of ['endo', 'mid', 'epi']) { await pick(`[data-fibre-layer=${layer}]`); assert.equal((await state()).layer, layer); if (shot) { await page.waitForTimeout(150); await page.screenshot({ path: `${shot}-${name}-${layer}.png` }); } }
      await pick('[data-fibre-toggle=slow]');
      await pick('[data-fibre-toggle=inside]');
      s = await state();
      assert.ok(s.inside && s.speed < 0.5 && !s.rv, 'inside view and slow motion');
      await pick('[data-view=posterior]');
      s = await state();
      assert.ok(!s.inside && s.rv, 'a view button leaves the cavity');
      assert.equal(await page.locator('[data-fibre-toggle=inside]').getAttribute('aria-pressed'), 'false');
      await pick('#segmentation-toggle');
      s = await state();
      assert.ok(!s.on && s.seg && !s.dark && s.speed === 1 && s.lv, 'segmentation closes the fibre view and restores stage and speed');
      await page.keyboard.press('h');
      assert.ok((await state()).shown, 'H opens the view');
      await page.keyboard.press('h');
      assert.ok(!(await state()).shown && await page.locator('.fibre-panel').isHidden(), 'H closes it');
      if (name === 'desktop') {
        await page.keyboard.press('h');
        const fps = await page.evaluate(() => new Promise(done => { window.heart.setBeating(true); let n = 0; const t0 = performance.now(); const f = () => { n++; const t = performance.now() - t0; if (t > 2000) done(n / t * 1000); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
        console.log(`frame rate with fibres beating: ${fps.toFixed(0)} per second`);
      }
      assert.deepEqual(errors, [], `${name}: no page errors`);
      await page.close();
    }
    console.log('PASS myofibres-browser: toggle and H, layers, rotation readout, inside view, slow motion, exclusive with segmentation, desktop and phone layout');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
