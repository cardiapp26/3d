// Browser test: hidden-lesion case mode in /angio/ (random case, no leak, two views per system,
// findings, score and reveal, deep link, leaving case mode, phone width).
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const { startApp } = require('./lib/app-server.cjs');
const assert = require('node:assert/strict');

const DWELL_WAIT_MS = 900; // longer than VIEW_DWELL_MS (600) in angio-case-mode.js

/** Every visible and hidden text plus attribute values in the studio, for leak checks. */
const studioText = page => page.evaluate(() => {
  const root = document.querySelector('[data-angio-workspace]');
  const attrs = [...root.querySelectorAll('*')].flatMap(el => [...el.attributes].map(a => a.value));
  return `${root.textContent}\n${attrs.join('\n')}\n${document.title}\n${location.href}`;
});

async function lesionWords(page) {
  return page.evaluate(async () => {
    const data = await import('/src/angio/cases/angio-case-data.js');
    return data.CASE_LESION_CATALOG.flatMap(l => [l.nameTr, l.nameEn, l.descTr, l.descEn, l.id]);
  });
}

/** Pixels of the red stenosis marker colour (#dc2626) on the schematic canvas. */
const redMarkerPixels = page => page.evaluate(() => {
  const canvas = document.querySelector('#angio-fluo-canvas');
  const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
  let count = 0;
  for (let i = 0; i < data.length; i += 4) if (data[i] > 190 && data[i + 1] < 70 && data[i + 2] < 70) count += 1;
  return count;
});

async function viewProjection(page, viewId) {
  await page.locator(`[data-angio-view="${viewId}"]`).click();
  await page.waitForTimeout(DWELL_WAIT_MS);
}

(async () => {
  const app = await startApp();
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${app.url}/angio/?lang=en`);
    await page.waitForFunction(() => document.querySelector('[data-angio-atlas]')?.dataset.ready === 'true', undefined, { timeout: 60000 });

    // 1. Entry: case list shows number and difficulty only.
    assert.equal(await page.locator('[data-case-start]').count(), 15);
    assert.match(await page.locator('[data-case-start="ca-003"]').textContent(), /Case 3\s*Beginner/);
    const words = await lesionWords(page);
    const entryText = await studioText(page);
    const caseWords = words.filter(w => !/^Normal/.test(w));
    // The normal lesion picker still lists lesion names outside a case; the case list itself must not.
    const listText = await page.locator('.angio-case-list').textContent();
    assert.ok(!caseWords.some(w => listText.includes(w)), 'case list has no lesion text');
    assert.ok(entryText.includes('Select Coronary Lesion'), 'normal lesion picker visible outside case mode');

    // 2. Random case: diagnosis hidden everywhere in the DOM.
    await page.locator('[data-case-random]').first().click();
    await page.waitForFunction(() => window.angioStudio.getCaseState()?.caseId);
    const caseId = (await page.evaluate(() => window.angioStudio.getCaseState())).caseId;
    assert.ok(page.url().includes(`case=${caseId}`), 'URL carries the case id');
    const hidden = await studioText(page);
    const leaks = caseWords.filter(w => hidden.includes(w));
    assert.deepEqual(leaks, [], 'no lesion name, description or id in DOM text or attributes');
    assert.equal(await page.locator('#angio-lesion-select').count(), 0, 'lesion picker hidden');
    assert.equal(await page.locator('[data-angio-schematic]').evaluate(d => d.open), true, 'schematic angiogram opened');
    assert.equal(await page.locator('[data-angio-sys="lima"]').isDisabled(), true, 'graft systems disabled in a case');

    // 3. Views: two projections in each native system.
    await viewProjection(page, 'rao-cranial');
    await viewProjection(page, 'lao-caudal');
    await page.locator('[data-angio-sys="right"]').click();
    await page.waitForTimeout(DWELL_WAIT_MS);
    await viewProjection(page, 'rca-rao');
    const views = (await page.evaluate(() => window.angioStudio.getCaseState())).views;
    assert.ok(views.left >= 2 && views.right >= 2, `two views per system: ${JSON.stringify(views)}`);
    assert.match(await page.locator('[data-case-views]').textContent(), /LCA [2-9].*RCA [2-9]/);

    // 4. Findings: validation, then one finding.
    await page.locator('[data-case-submit]').click();
    assert.equal(await page.locator('.angio-case-error').isVisible(), true, 'empty submission rejected');
    await page.locator('[data-case-add]').click();
    await page.locator('[data-case-finding="0"] [data-case-field="vesselId"]').selectOption('pLAD');
    await page.locator('[data-case-finding="0"] [data-case-field="grade"]').selectOption('90');
    await page.locator('[data-case-submit]').click();

    // 5. Score and reveal.
    await page.locator('[data-case-result]').waitFor();
    assert.match(await page.locator('[data-case-score]').textContent(), /^%\d+$/);
    const state = await page.evaluate(() => window.angioStudio.getCaseState());
    assert.equal(state.submitted, true);
    const lesionCount = await page.evaluate(async id => {
      const data = await import('/src/angio/cases/angio-case-data.js');
      return data.getCaseById(id).lesionIds.length;
    }, caseId);
    assert.equal(await page.locator('[data-case-reveal]').count(), lesionCount, 'every lesion revealed');
    if (lesionCount) {
      await page.locator('[data-case-jump]').first().click();
      assert.match(await page.locator('[data-cine-angle]').textContent(), /LAO|RAO|AP/, 'jumped to best view');
    }
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cardia.angio.cases.v1')));
    assert.equal(stored.cases[caseId].completed, true, 'completion stored');

    // 6. Deep link to a known case, then leave case mode.
    await page.goto(`${app.url}/angio/?lang=en&case=ca-001`);
    await page.waitForFunction(() => window.angioStudio?.getCaseState()?.caseId === 'ca-001');
    const ca001 = await studioText(page);
    assert.ok(!ca001.includes('Proximal LAD Critical') && !ca001.includes('pre-D1'), 'deep-linked case hides lesion');
    await page.locator('[data-toggle-cine]').click(); // freeze so the frame is stable
    await viewProjection(page, 'rao-cranial');
    assert.equal(await redMarkerPixels(page), 0, 'no red marker or label on the canvas during a case');
    await page.locator('[data-case-add]').click();
    await page.locator('[data-case-finding="0"] [data-case-field="vesselId"]').selectOption('pLAD');
    await page.locator('[data-case-submit]').click();
    await page.locator('[data-case-result]').waitFor();
    await viewProjection(page, 'rao-cranial');
    assert.ok(await redMarkerPixels(page) > 0, 'marker shown again after the reveal (detector sanity check)');
    await page.locator('[data-case-exit]').click();
    assert.equal(await page.evaluate(() => window.angioStudio.getCaseState()), null);
    assert.ok(!page.url().includes('case='), 'case parameter removed');
    assert.equal(await page.locator('#angio-lesion-select').count(), 1, 'normal studio restored');
    assert.equal(await page.locator('[data-angio-sys="lima"]').isDisabled(), false, 'grafts enabled again');
    assert.equal(await page.locator('[data-case-start="ca-001"] .angio-case-badge').count(), 1, 'ca-001 shows its best score');

    // 7. Phone width and Turkish.
    await page.goto(`${app.url}/angio/?lang=tr&case=random`);
    await page.waitForFunction(() => window.angioStudio?.getCaseState()?.caseId);
    assert.ok(!page.url().includes('case=random'), 'random replaced by the chosen id');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('[data-case-add]').click();
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'no horizontal overflow at 390 px');
    assert.match(await page.locator('.angio-case-panel').textContent(), /Vaka modu/);

    assert.deepEqual(errors, [], 'no page errors');
    console.log(`PASS angio case mode: random case ${caseId} hidden, ${JSON.stringify(views)} views, submit, score ${state.percent}%, reveal, storage, deep link, exit, TR and 390 px`);
  } finally {
    await browser.close();
    await app.close();
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
