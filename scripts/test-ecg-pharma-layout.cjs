const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const { startApp } = require('./lib/app-server.cjs');

// Measure the first teaching visual. The drug interaction chapter uses a list.
function firstVisual() {
  const candidates = document.querySelectorAll('main :is(canvas, svg, img, .pharma-panel:has(.pharma-interactions) [data-pharma-card])');
  const tops = [...candidates].map(node => node.getBoundingClientRect())
    .filter(rect => rect.width > 155 && rect.height > 70).map(rect => rect.top);
  return tops.length ? Math.min(...tops) : null;
}

async function checkModule(browser, url, route, lang, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const ecg = route === 'ecg';
  try {
    await page.goto(`${url}/${route}/?lang=${lang}`);
    const tabs = page.locator(ecg ? '.guyton-tab-btn' : '[data-pharma-chapter]');
    await tabs.first().waitFor({ state: 'attached' });
    const count = await tabs.count();
    assert.ok(count >= (ecg ? 15 : 12));
    let latest = 0;
    for (let index = 0; index < count; index++) {
      // The chapter menu starts folded on narrow screens.
      if (await tabs.nth(index).isHidden()) await page.locator('main .sublist-toggle').first().click();
      await tabs.nth(index).click();
      await page.waitForFunction(firstVisual, null, { timeout: 8000 });
      await page.evaluate(async () => {
        await document.fonts.ready;
        window.scrollTo(0, 0);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const top = await page.evaluate(firstVisual);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      const label = `${route} ${index + 1} ${lang} ${width}px`;
      assert.equal(overflow, 0, label + ' overflow');
      assert.ok(top !== null && top <= 700, label + ' first visual at ' + top);
      latest = Math.max(latest, top);
    }
    assert.deepEqual(errors, []);
    console.log(`${route} ${lang} ${width}px, ${count} chapters, latest start ${Math.round(latest)}px`);
  } finally {
    await page.close();
  }
}

(async () => {
  const app = await startApp();
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const route of ['ecg', 'pharmacology']) {
      for (const lang of ['tr', 'en']) {
        for (const width of [1280, 390]) await checkModule(browser, app.url, route, lang, width);
      }
    }
  } finally {
    await browser.close();
    await app.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
