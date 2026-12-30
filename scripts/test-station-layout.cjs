const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const { startApp } = require('./lib/app-server.cjs');

// A station may use a 3D canvas, an SVG, or a medical illustration. Ignore small icons.
function firstScene() {
  const scenes = [...document.querySelectorAll('.pathophys-content :is(canvas, svg, img)')]
    .map(node => node.getBoundingClientRect())
    .filter(rect => rect.width > 170 && rect.height > 90);
  return scenes.length ? Math.min(...scenes.map(rect => rect.top)) : null;
}

async function checkStations(browser, url, width, lang) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(`${url}/pathophysiology/?lang=${lang}`);
    await page.locator('.pathophys-nav-item.active').waitFor({ state: 'attached' });
    const ids = await page.locator('[data-station]').evaluateAll(items => items.map(item => item.dataset.station));
    assert.ok(ids.length >= 24);
    let latest = 0;
    for (const id of ids) {
      await page.evaluate(id => { location.hash = id; }, id);
      await page.locator(`[data-station="${id}"].active`).waitFor({ state: 'attached' });
      await page.waitForFunction(firstScene, null, { timeout: 8000 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        window.scrollTo(0, 0);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const top = await page.evaluate(firstScene);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.equal(overflow, 0, `${lang} ${width} ${id} horizontal overflow`);
      assert.ok(top !== null && top <= 700, `${lang} ${width} ${id} first scene at ${top}px`);
      latest = Math.max(latest, top);
    }
    assert.deepEqual(errors, []);
    console.log(`${lang} ${width}px, ${ids.length} stations, latest first scene at ${Math.round(latest)}px`);
  } finally {
    await page.close();
  }
}

(async () => {
  const app = await startApp();
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const lang of ['tr', 'en']) {
      for (const width of [1280, 390]) await checkStations(browser, app.url, width, lang);
    }
  } finally {
    await browser.close();
    await app.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
