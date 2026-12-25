const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const APP = (process.env.APP_URL || 'http://127.0.0.1:5189').replace(/\/$/, '');
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${APP}/eps/?lang=tr#/wpw`);
    await page.locator('[data-wpw]').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-wpw-card=loc] [data-wpw-map-site]').count(), 10, 'ten Arruda sites');
    assert.equal(await page.locator('[data-wpw-kent-type]').count(), 4, 'Normal, Type A, Type B and Type C cards');
    assert.equal(await page.locator('[data-wpw-kent-bullets] li').count(), 4, 'four Kent basics bullets');
    assert.match(await page.locator('[data-wpw-kent-basics]').textContent(), /10–12–2/);
    assert.match(await page.locator('[data-wpw-kent-detail]').textContent(), /QS/);
    assert.equal(await page.locator('[data-wpw-card=loc] [data-wpw-fibrous-arc="10-12-2"]').count(), 1, '10-12-2 fibrous arc on localization map');
    // Left AV groove section (Handbook 8.5A-B): three pathway variants, access risks and heparin.
    const groove = page.locator('[data-wpw-groove]');
    assert.equal(await groove.locator('[data-wpw-groove-variant]').count(), 3, 'endocardial, venous and epicardial variants');
    assert.equal(await groove.locator('[data-wpw-groove-access] li').count(), 4);
    assert.match(await groove.textContent(), /tamponad.*heparinize/s);
    await groove.locator('[data-wpw-groove-variant=venous]').click();
    assert.equal(await groove.locator('[data-wpw-groove-detail]').getAttribute('data-variant'), 'venous');
    await groove.locator('[data-wpw-groove-path=epi]').dispatchEvent('click');
    assert.equal(await groove.locator('[data-wpw-groove-detail]').getAttribute('data-variant'), 'epi', 'clicking the drawn pathway selects it');
    assert.equal(await groove.locator('[data-wpw-groove-path=epi]').getAttribute('data-selected'), 'true');
    const guide = page.locator('[data-wpw] [data-ap-boston-guide]');
    await guide.locator('summary').click();
    assert.match(await guide.textContent(), /delta.*retrograd P/s);
    assert.match(await guide.textContent(), /anteroseptal yollarda da/);
    assert.equal(await guide.locator('table tr').count(), 4);
    assert.equal(await guide.locator('a').count(), 4);
    // Braunwald simple algorithm: three clicks narrow the map, then load Arruda.
    const bw = page.locator('[data-wpw-bw]');
    assert.equal(await bw.locator('[data-wpw-bw-lead]').count(), 11, 'schematic 12-lead preview');
    for (const option of ['v1:negIso', 'transition:v4plus', 'inferior:pos']) await bw.locator(`[data-wpw-bw-option="${option}"]`).click();
    assert.equal(await bw.locator('[data-wpw-bw-result]').getAttribute('data-site'), 'rightAnterior');
    assert.equal(await bw.locator('[data-wpw-bw-focus]').getAttribute('data-wpw-bw-focus'), 'right:free:anterior');
    await bw.locator('[data-wpw-bw-load]').click();
    assert.equal(await page.locator('[data-wpw-verdict]').getAttribute('data-site'), 'rightAnterior', 'Braunwald loads the same site in Arruda');
    await bw.locator('[data-wpw-bw-reset]').click();
    const verdict = () => page.locator('[data-wpw-verdict]').getAttribute('data-site');
    await page.locator('[data-wpw-kent-type=typeC]').click();
    await page.locator('[data-wpw-kent-load]').click();
    assert.equal(await verdict(), 'midseptal', 'Kent Type C loads septal example');
    await page.locator('[data-wpw-example=leftLateral]').click();
    assert.equal(await verdict(), 'leftLateral');
    assert.equal(await page.locator('[data-wpw-kent-type=typeA]').getAttribute('aria-pressed'), 'true', 'left lateral syncs Kent Type A');
    assert.equal(await page.locator('[data-wpw-card=loc] [data-wpw-map-site=leftLateral]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-wpw-card=loc] [data-wpw-map-site=midseptal]').focus();
    await page.keyboard.press('Enter'); assert.equal(await verdict(), 'midseptal');
    assert.equal(await page.locator('[data-wpw-card=loc] [data-wpw-map-site=midseptal]').evaluate(el => el === document.activeElement), true, 'map retains keyboard focus');
    await page.locator('[data-wpw-reset]').click(); assert.equal(await verdict(), '');
    for (const option of ['d1:negIso', 'avf:neg']) await page.locator(`[data-wpw-option="${option}"]`).click();
    assert.equal(await verdict(), 'leftPosterior');
    await page.locator('[data-app-lang-option=en]').click(); assert.equal(await verdict(), 'leftPosterior');
    assert.match(await page.locator('[data-wpw-kent-basics]').textContent(), /right ventricular side.*right to left/s);
    assert.match(await page.locator('[data-wpw-progress]').textContent(), /Algorithm complete/);
    assert.match(await groove.textContent(), /submitral apparatus/, 'groove section follows the language');
    assert.match(await guide.textContent(), /Negative P in I also occurs with anteroseptal pathways/);
    assert.match(await guide.textContent(), /synthetic and were not measured/);
    const shots = process.env.SHOT_DIR || '/private/tmp/cardia-wpw-shots'; fs.mkdirSync(shots, { recursive: true });
    await page.locator('[data-wpw]').evaluate(el => { el.scrollTop = 0; });
    await page.screenshot({ path: `${shots}/wpw-desktop.png`, fullPage: true });
    for (const section of ['cs', 'risk', 'loc']) {
      await page.locator(`[data-wpw-page=${section}]`).click();
      assert.equal(await page.locator(`[data-wpw-card=${section}]`).isVisible(), true);
      assert.equal(await page.locator('[data-wpw-card]:visible').count(), 1);
      if (section === 'cs') {
        await page.locator('[data-wpw-cs-phase=normal]').click();
        assert.equal(await page.locator('[data-wpw-cs-bars] [data-earliest=true]').getAttribute('data-wpw-cs-channel'), 'cs910');
        assert.equal(await page.locator('[data-wpw-cs-title]').getAttribute('data-site'), 'none', 'no pathway: neutral title');
        assert.equal(await page.locator('[data-wpw-card=cs] [data-wpw-map-site][aria-pressed=true]').count(), 0, 'no region marked without a pathway');
        await page.locator('[data-wpw-cs-site=leftLateral]').click();
        await page.locator('[data-wpw-cs-phase=before]').click();
        assert.equal(await page.locator('[data-wpw-cs-bars] [data-earliest=true]').getAttribute('data-wpw-cs-channel'), 'cs12');
      }
      if (section === 'cs') {
        for (const site of ['leftLateral', 'leftPosterior', 'posteroseptalEpi', 'posteroseptalTricuspid', 'posteroseptalMitral', 'midseptal', 'anteroseptal', 'rightAnterior', 'rightLateral', 'rightPosterior']) {
          await page.locator(`[data-wpw-cs-site=${site}]`).click();
          assert.equal(await page.locator(`[data-wpw-card=cs] [data-wpw-map-site=${site}]`).getAttribute('aria-pressed'), 'true');
          const expected = site === 'leftLateral' ? 'cs12' : site === 'leftPosterior' ? 'cs56' : 'cs910';
          assert.equal(await page.locator('[data-wpw-cs-bars] [data-earliest=true]').getAttribute('data-wpw-cs-channel'), expected);
        }
        const map = await page.locator('[data-wpw-card=cs] .wpw-map-card').boundingBox();
        const trace = await page.locator('.wpw-cs-detail').boundingBox();
        assert.ok(map.x + map.width <= trace.x, 'desktop map and tracing side by side');
        await page.screenshot({ path: `${shots}/wpw-cs-desktop.png`, fullPage: true });
      }
      if (section === 'cs') {
        // Ablation lives on the same page: the selected pathway's monitor, before and after.
        await page.locator('[data-wpw-cs-site=posteroseptalTricuspid]').click();
        await page.locator('[data-wpw-cs-phase=before]').click();
        assert.equal(await page.locator('[data-wpw-monitor]').count(), 9, 'lead I, aVL, His, ABL d and five CS channels');
        assert.ok(await page.locator('[data-wpw-card=cs] [data-wave="δ"]').count() >= 2, 'delta named on lead I and aVL');
        assert.equal(await page.locator('.amap-readout[data-group]').getAttribute('data-group'), 'posteroseptal');
        await page.locator('[data-wpw-cs-phase=after]').click();
        assert.equal(await page.locator('[data-wpw-masked]').isVisible(), false, 'no masked block outside the lecture patient');
        await page.screenshot({ path: `${shots}/wpw-ablation-septal.png`, fullPage: true });
        await page.locator('[data-wpw-cs-site=leftLateral]').click();
        assert.equal(await page.locator('[data-wpw-masked]').isVisible(), true);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('[data-wpw-example=rightLateral]').click(); assert.equal(await verdict(), 'rightLateral');
    const bounds = await page.locator('[data-wpw]').evaluate(el => ({ width: el.clientWidth, scroll: el.scrollWidth }));
    assert.ok(bounds.scroll <= bounds.width + 1, `mobile overflow ${JSON.stringify(bounds)}`);
    await page.screenshot({ path: `${shots}/wpw-mobile.png`, fullPage: true });
    await page.locator('[data-wpw-page=cs]').click();
    const csBounds = await page.locator('[data-wpw]').evaluate(el => ({ width: el.clientWidth, scroll: el.scrollWidth }));
    assert.ok(csBounds.scroll <= csBounds.width + 1, 'CS mobile has no overflow');
    await page.screenshot({ path: `${shots}/wpw-cs-mobile.png`, fullPage: true });
    assert.deepEqual(errors, []);
    console.log('PASS: WPW map/examples, left AV groove section, manual ECG decisions, keyboard, language, three pages, merged CS and ablation with wave names, mobile overflow');
    console.log(`Screenshots: ${shots}`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
