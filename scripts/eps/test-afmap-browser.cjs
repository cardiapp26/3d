// AF mapping page browser test: opens #/afmap and checks that the map, the EGM and the
// spectrum are painted, that the catheter readout agrees with the verdict at each named
// site (rotor core region, pivot, patch border, patch middle), that the basket warning,
// the "AF ended" state, the true-PS toggle and the 3D bridge work, TR/EN switching,
// and the 390 px layout (square map, no horizontal overflow) with no console errors.

const { chromium } = require(
  process.env.PLAYWRIGHT_MODULE ||
    '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright',
);
const assert = require('node:assert/strict');
const { startApp } = require('../lib/app-server.cjs');

const watch = (page) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push(m.text());
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  return errors;
};

/** Number of sampled pixels that differ from the canvas's top-left (background) pixel. */
const painted = (page, sel) =>
  page.locator(sel).evaluate((c) => {
    const ctx = c.getContext('2d');
    if (!ctx || !c.width || !c.height) return 0;
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4 * 37) {
      if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 60) n++;
    }
    return n;
  });

/** The catheter readout as { label: value }. */
const readout = (page) =>
  page.locator('[data-afmap-readout]').evaluate((dl) => {
    const out = {};
    let key = null;
    for (const node of dl.children) {
      if (node.tagName === 'DT') key = node.textContent;
      else if (key) out[key] = node.textContent;
    }
    return out;
  });

const verdict = (page) => page.locator('[data-afmap-verdict]').textContent();
const pickSite = (page, id) => page.locator('[data-afmap-site]').selectOption(id);

(async () => {
  const server = process.env.EPS_URL
    ? { url: process.env.EPS_URL.replace(/\/eps\/?$/, ''), close: async () => {} }
    : await startApp();
  const APP = (process.env.EPS_URL || `${server.url.replace(/\/$/, '')}/eps`).replace(/\/$/, '');
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = watch(page);

    await page.goto(`${APP}/?lang=tr#/afmap`);
    await page.locator('[data-afmap]').waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => window.epsLab.panel.getActiveView()), 'afmap');

    // Map, EGM and spectrum all painted; the map is square and the signals sit beside it.
    for (const sel of ['canvas[data-afmap-map]', '[data-afmap-trace]', '[data-afmap-spectrum]']) {
      assert.ok((await painted(page, sel)) > 50, `${sel} is painted`);
    }
    const mapBox = await page.locator('canvas[data-afmap-map]').boundingBox();
    const traceBox = await page.locator('[data-afmap-trace]').boundingBox();
    assert.ok(Math.abs(mapBox.width - mapBox.height) <= 2, 'map is square');
    assert.ok(mapBox.width >= 400, `map uses the stage (${mapBox.width} px)`);
    assert.ok(traceBox.x > mapBox.x + mapBox.width - 1, 'EGM beside the map on desktop');
    assert.ok(traceBox.y + traceBox.height <= 900, 'EGM above the fold');

    // Default site: the rotor core region. One sharp potential per beat, highest DF, not CFAE.
    assert.equal(await page.locator('[data-afmap-site]').inputValue(), 'core');
    let r = await readout(page);
    assert.match(r['Vuru başına defleksiyon'], /^1\.0 · tek potansiyel$/);
    assert.equal(r['CFAE (CFE-mean < 120 ms)'], 'hayır');
    assert.match(r.DF, /^7\.\d\d Hz$/);
    const rotorDf = r.DF;
    assert.match(await verdict(page), /^Rotor çekirdeği bölgesi/);

    // Pivot: low voltage, below threshold, no CFE-mean, but the same DF and a pivot verdict.
    await pickSite(page, 'pivot');
    r = await readout(page);
    assert.equal(r['Defleksiyon (3 s, eşiği geçen)'], '0');
    assert.match(r['Vuru başına defleksiyon'], /eşik altı/);
    assert.match(r['CFE-mean'], /^- \(3'ten az defleksiyon\)$/);
    assert.equal(r.DF, rotorDf, 'pivot DF equals the core DF');
    const amp = Number.parseInt(r['Genlik (yaprağın tipik sinyaline göre)'], 10);
    assert.ok(amp > 0 && amp < 15, `pivot amplitude low (${amp} %)`);
    const pivotText = await verdict(page);
    assert.match(pivotText, /^Rotorun pivotu \(PS\)/);
    assert.ok(pivotText.includes(`% ${amp}`), 'verdict quotes the readout amplitude');
    assert.ok((await painted(page, '[data-afmap-trace]')) > 50, 'pivot EGM still drawn');

    // Patch border: double potentials at the rotor DF, CFAE, passive.
    await pickSite(page, 'fibrosis');
    r = await readout(page);
    assert.match(r['Vuru başına defleksiyon'], /çift potansiyel/);
    assert.equal(r['CFAE (CFE-mean < 120 ms)'], 'evet');
    assert.equal(r.DF, rotorDf);
    assert.match(await verdict(page), /^Çift potansiyel/);

    // Patch middle: 2:1 conduction, half DF, long CFE-mean, not CFAE.
    await pickSite(page, 'block');
    r = await readout(page);
    assert.match(r.DF, /^3\.\d\d Hz$/);
    assert.equal(r['CFAE (CFE-mean < 120 ms)'], 'hayır');
    assert.ok(Number.parseInt(r['CFE-mean'], 10) > 240, 'long CFE-mean in the patch middle');
    assert.match(await verdict(page), /^Fibrilatuvar iletim/);

    // Remote tissue: driven 1:1.
    await pickSite(page, 'periphery');
    assert.match(await verdict(page), /^Rotorun 1:1 sürdüğü doku/);

    // Phase map: true-PS toggle; basket resolutions warn about false PS, full resolution does not.
    await page.locator('select[data-afmap-map]').selectOption('phase');
    const truthBtn = page.locator('[data-afmap-truth]');
    await truthBtn.waitFor({ state: 'visible' });
    const before = await truthBtn.getAttribute('aria-pressed');
    await truthBtn.click();
    assert.notEqual(await truthBtn.getAttribute('aria-pressed'), before, 'truth toggle flips');
    assert.ok(await page.locator('[data-afmap-mapnote]').isHidden(), 'no false-PS warning at full resolution');
    await page.locator('[data-afmap-resolution]').selectOption('basketPoor');
    await page.locator('[data-afmap-mapnote]').waitFor({ state: 'visible' });
    assert.match(await page.locator('[data-afmap-mapnote]').textContent(), /sahte rotor/);
    await page.locator('[data-afmap-resolution]').selectOption('full');

    // CFAE ablation: the rotor survives.
    await page.locator('[data-afmap-ablation]').selectOption('cfae');
    assert.match(await page.locator('[data-afmap-ablation-text]').textContent(), /AF sürer/);
    await page.locator('[data-afmap-ablation]').selectOption('none');

    // Wavelets with a long ERP: AF ends, so the catheter does not report DF or CFE-mean.
    await page.locator('[data-afmap-scenario]').selectOption('wavelets');
    await page.locator('[data-afmap-erp]').selectOption('1.6');
    r = await readout(page);
    assert.equal(r.DF, 'ölçülmez: AF kayıt içinde bitti');
    assert.equal(r['CFE-mean'], 'ölçülmez: AF kayıt içinde bitti');
    assert.match(r['Sonuç'] || Object.values(r).join(' '), /AF sonlandı/);

    // English.
    await page.locator('[data-afmap-scenario]').selectOption('rotor');
    await page.evaluate(() => window.epsLab.setLang('en'));
    await page.locator('[data-afmap-site]').waitFor();
    await pickSite(page, 'pivot');
    r = await readout(page);
    assert.match(r['Deflections per beat'] || '', /below threshold/);
    assert.match(await verdict(page), /^Rotor pivot \(PS\)/);
    assert.match(await page.locator('.afmap-bridge').textContent(), /3D/);
    await page.evaluate(() => window.epsLab.setLang('tr'));

    // Bridge to the 3D workstation.
    await page.locator('[data-open-eam3d="afmap"]').click();
    await page.locator('[data-eam3d-workstation]').waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => window.epsLab.panel.getActiveView()), 'eam3d');

    // Phone width: square map first, signals below, no horizontal overflow.
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    const phoneErrors = watch(phone);
    await phone.goto(`${APP}/?lang=tr#/afmap`);
    await phone.locator('[data-afmap]').waitFor({ state: 'visible' });
    await phone.waitForTimeout(300);
    const pMap = await phone.locator('canvas[data-afmap-map]').boundingBox();
    const pTrace = await phone.locator('[data-afmap-trace]').boundingBox();
    assert.ok(Math.abs(pMap.width - pMap.height) <= 2, 'phone map is square');
    assert.ok(pMap.width >= 300, `phone map wide enough (${pMap.width} px)`);
    assert.ok(pTrace.y >= pMap.y + pMap.height, 'phone EGM below the map');
    assert.ok(pTrace.height >= 150, 'phone EGM tall enough');
    const overflow = await phone.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `no horizontal overflow on phone (${overflow} px)`);
    for (const sel of ['canvas[data-afmap-map]', '[data-afmap-trace]', '[data-afmap-spectrum]']) {
      assert.ok((await painted(phone, sel)) > 50, `${sel} painted on phone`);
    }

    assert.deepEqual(errors, [], 'no console errors');
    assert.deepEqual(phoneErrors, [], 'no console errors on phone');
    console.log('PASS AF mapping browser');
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
