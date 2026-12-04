/**
 * Slow pathway mapping panel in the Koch step of the ablation lesson: the
 * schematic places the 3D ablation tip, the reading follows the site, the
 * RAO/LAO buttons show the close-ups under fluoroscopy, other steps hide it.
 * Usage: APP_URL=... node scripts/test-koch-sp-browser.cjs
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const APP = (process.env.APP_URL || 'http://127.0.0.1:5173').replace(/\/$/, '');
const SHOTS = process.env.SHOT_DIR || null;

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { localStorage.setItem('cardia_lang', 'tr'); localStorage.setItem('cardia_lang_explicit', '1'); });
    await page.goto(`${APP}/#/mode/ablation`);
    await page.waitForSelector('#viewport[data-model-ready=true]');
    await page.locator('#steps [data-step="1"]').click();
    const panel = page.locator('.ksp');
    assert.equal(await panel.isVisible(), true, 'mapping panel in the Koch step');
    assert.equal(await panel.getAttribute('data-zone'), 'target');

    // AV block risk reading (Handbook 8.3B) follows the catheter height: 0.5-1 % at the CS ostium level, rising upward.
    const riskRead = async () => ({ level: await page.locator('.ksp-risk').getAttribute('data-risk'), text: await page.locator('.ksp-risk').textContent() });
    const base = await riskRead();
    assert.equal(base.level, '0');
    assert.match(base.text, /AV blok riski.*%0,5-1/);
    assert.match(await page.locator('.ksp-counsel').textContent(), /genç hasta/);
    await page.locator('.ksp-tip').focus();
    const seenRisk = [base.text];
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('ArrowUp');
      const r = await riskRead();
      if (r.text !== seenRisk[seenRisk.length - 1]) seenRisk.push(r.text);
    }
    assert.equal(seenRisk.length, 5, `risk reading changes at every height band (${seenRisk.length})`);
    assert.equal((await riskRead()).level, '4');
    assert.match((await riskRead()).text, /ablasyon yeri değil/);
    await page.locator('[data-ksp-action=target]').click();
    assert.equal((await riskRead()).level, '0', 'go to target returns to the low-risk reading');

    // SP potential morphology follows the height (Handbook 4.4B): discrete at the target (Y), broad near the CS ostium (X),
    // neither SP nor His higher up (Z, compact node); the SP mark on the recording comes and goes with it.
    const pot = () => page.locator('.ksp-potential').getAttribute('data-potential');
    const spMark = () => page.locator('.ksp-egm-mark-sp').evaluate(n => getComputedStyle(n).display !== 'none');
    assert.equal(await pot(), 'spDiscrete');
    assert.match(await page.locator('.ksp-potential').textContent(), /\(Y\).*His'ten önce/);
    assert.equal(await spMark(), true);
    await page.locator('.ksp-tip').focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
    assert.equal(await pot(), 'spBroad');
    assert.match(await page.locator('.ksp-status .ksp-facts').textContent(), /düşük frekanslı/);
    for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowUp');
    assert.equal(await pot(), 'node');
    assert.equal(await spMark(), false, 'no SP mark where there is no SP potential');
    assert.match(await page.locator('.ksp-potential').textContent(), /kompakt AV düğüm/);

    // RF too high (mid zone, Handbook 8.3B): a non-conducted A first, recovery when stopped at once, permanent block if RF goes on.
    const stage = () => page.locator('.ksp-rf-read').getAttribute('data-rf-stage');
    assert.equal(await panel.getAttribute('data-zone'), 'mid');
    assert.equal(await stage(), 'idle');
    await page.locator('[data-ksp-action=rf]').click();
    assert.equal(await stage(), 'intermittent');
    assert.match(await page.locator('.ksp-rf-read').textContent(), /iletilmeyen A/);
    await page.locator('[data-ksp-action=rfstop]').click();
    assert.equal(await stage(), 'recovered');
    await page.locator('[data-ksp-action=rf]').click();
    await page.locator('[data-ksp-action=rf]').click();
    assert.equal(await stage(), 'permanent');
    await page.locator('[data-ksp-action=target]').click();
    assert.equal(await stage(), 'idle', 'moving the tip resets the RF counter');
    await page.locator('[data-ksp-action=rf]').click();
    assert.equal(await stage(), 'junctional', '1:1 junctional rhythm at the slow pathway target');

    // Beyond the His (Tracing 4.4b): a click on the ventricular side past the apex records an RB potential.
    const clickAt = (x, y) => page.evaluate(([sx, sy]) => {
      const p = new DOMPoint(sx, sy).matrixTransform(document.querySelector('.ksp-schematic').getScreenCTM());
      return { x: p.x, y: p.y };
    }, [x, y]).then(p => page.mouse.click(p.x, p.y));
    await clickAt(246, 64);
    assert.equal(await panel.getAttribute('data-zone'), 'rb');
    assert.equal(await pot(), 'rb');
    assert.equal(await page.locator('.ksp-egm-mark-rb').evaluate(n => getComputedStyle(n).display !== 'none'), true, 'RB mark on the recording');
    assert.match(await page.locator('.ksp-advice').textContent(), /sağ dal \(RB\)/);

    // AV junction ablation mode (Handbook 8.2A): its own target, no slow pathway risk reading, block only with sustained RF.
    await page.locator('[data-ksp-mode=avj]').click();
    assert.equal(await panel.getAttribute('data-mode'), 'avj');
    assert.equal(await page.locator('.ksp-title').textContent(), 'AV kavşak ablasyonu');
    assert.equal(await page.locator('.ksp-risk').isVisible(), false, 'slow pathway risk reading hidden');
    assert.match(await page.locator('.ksp-counsel').textContent(), /pacemaker bağımlılığı/);
    await page.locator('[data-ksp-action=target]').click();
    assert.equal(await panel.getAttribute('data-zone'), 'avjTarget');
    assert.match(await page.locator('.ksp-advice').textContent(), /1 cm/);
    const avjStages = [];
    for (let i = 0; i < 3; i++) { await page.locator('[data-ksp-action=rf]').click(); avjStages.push(await stage()); }
    assert.deepEqual(avjStages, ['avjJunctional', 'wenckebach', 'avjComplete']);
    assert.match(await page.locator('.ksp-rf-read').textContent(), /sağ ventrikül pacing/);
    await page.locator('[data-ksp-action=target]').click();
    await page.locator('[data-ksp-action=rf]').click();
    await page.locator('[data-ksp-action=rf]').click();
    await page.locator('[data-ksp-action=rfstop]').click();
    assert.equal(await stage(), 'avjRecovered', 'early stop: conduction may recover');
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await panel.screenshot({ path: `${SHOTS}/koch-sp-avj.png` }); }
    await page.locator('[data-ksp-mode=sp]').click();
    assert.equal(await page.locator('.ksp-risk').isVisible(), true);
    await page.locator('[data-ksp-action=target]').click();
    assert.equal(await panel.getAttribute('data-zone'), 'target');

    const tip3d = () => page.evaluate(() => {
      const h = window.heart;
      const tip = h.scene.getObjectByName('Slow pathway catheter tip').position;
      return {
        site: h.getKochTip(),
        toTarget: tip.distanceTo(h.scene.getObjectByName('Slow pathway / septal isthmus (ablation target)').position),
        toAv: tip.distanceTo(h.scene.getObjectByName('Compact AV node (Koch apex)').position)
      };
    });
    const start = await tip3d();
    assert.ok(start.toTarget < 1e-6, 'default tip on the slow pathway target');

    // Click near the apex of the schematic: His zone, tip moves up toward the node.
    const clickSchematic = (x, y) => page.evaluate(([sx, sy]) => {
      const root = document.querySelector('.ksp-schematic');
      const p = new DOMPoint(sx, sy).matrixTransform(root.getScreenCTM());
      return { x: p.x, y: p.y };
    }, [x, y]).then(p => page.mouse.click(p.x, p.y));
    await clickSchematic(232, 72);
    assert.equal(await panel.getAttribute('data-zone'), 'his');
    assert.match(await page.locator('.ksp-advice').textContent(), /AV blok/);
    const high = await tip3d();
    assert.ok(high.site.u > 0.75, `site near the apex (${JSON.stringify(high.site)})`);
    assert.ok(high.toAv < start.toAv * 0.5, '3D tip moved toward the compact AV node');
    if (SHOTS) await panel.screenshot({ path: `${SHOTS}/koch-sp-his.png` });

    // Keyboard: down the triangle leaves the danger zone.
    await page.locator('.ksp-tip').focus();
    for (let i = 0; i < 22; i++) await page.keyboard.press('ArrowDown');
    const low = await tip3d();
    assert.ok(low.site.u < 0.15, 'arrow keys lower the tip');
    assert.ok(!['his', 'fast', 'mid'].includes(await panel.getAttribute('data-zone')));

    // Annulus side: too ventricular; back to target.
    for (let i = 0; i < 26; i++) await page.keyboard.press('ArrowRight');
    assert.equal(await panel.getAttribute('data-zone'), 'ventricular');
    assert.equal(await page.locator('#steps .current').getAttribute('data-step'), '1', 'arrow keys on the tip do not change the lesson step');
    await page.locator('[data-ksp-action=target]').click();
    assert.equal(await panel.getAttribute('data-zone'), 'target');
    assert.ok((await tip3d()).toTarget < 1e-6, 'go to target restores the target tip');

    // Functional layers (Sakamoto 2026): one at a time under the schematic; a heat layer hides the zones.
    assert.equal(await page.locator('.ksp-func > *').count(), 0, 'no layer by default');
    assert.equal(await page.locator('[data-ksp-layer=zones]').getAttribute('aria-pressed'), 'true', 'zones view by default');
    assert.ok(await page.evaluate(() => { const bar = document.querySelector('.ksp-layerbar').getBoundingClientRect(), map = document.querySelector('.ksp-schematic').getBoundingClientRect(); return bar.top - map.bottom < 60; }), 'layer bar right under the schematic');
    await page.locator('[data-ksp-layer=pf]').click();
    assert.equal(await page.locator('.ksp-heat-pf polygon').count(), 400);
    assert.equal(await page.locator('.ksp-zones').isVisible(), false, 'zone colours hidden under a heat layer');
    assert.equal(await page.locator('.ksp-scale').isVisible(), true, 'colour scale shown');
    assert.match(await page.locator('.ksp-func-take').textContent(), /c noktası/);
    await page.locator('[data-ksp-layer=vectors]').click();
    assert.ok(await page.locator('.ksp-vec').count() > 30);
    assert.equal(await page.locator('.ksp-heat-pf').count(), 0, 'one layer at a time');
    assert.equal(await page.locator('[data-ksp-layer][aria-pressed=true]').count(), 1);
    await page.locator('[data-ksp-layer=landmarks]').click();
    assert.equal(await page.locator('.ksp-lm').count(), 5);
    await page.locator('[data-landmark=a]').click();
    assert.equal(await panel.getAttribute('data-zone'), 'his', 'landmark a (His) moves the tip to the His zone');
    assert.match(await page.locator('.ksp-func-point').textContent(), /His/);
    await page.locator('[data-landmark=c]').click();
    assert.equal(await panel.getAttribute('data-zone'), 'target');
    assert.match(await page.locator('.ksp-funcbox .ksp-facts').textContent(), /100 %/, 'PF and wave speed at the entrance');
    await page.locator('[data-ksp-layer=landmarks]').click();
    assert.equal(await page.locator('.ksp-func > *').count(), 0, 'clicking the open layer returns to the zones');
    assert.equal(await page.locator('.ksp-zones').isVisible(), true);

    // Fluoroscopy close-ups from the panel.
    await page.locator('[data-ksp-action=rao]').click();
    await page.waitForSelector('#viewport[data-camera-settled=true]');
    const rao = await page.evaluate(() => ({ laoRao: window.heart.getState().angio.laoRao, fluoro: document.querySelector('main').classList.contains('fluoroscopy-active') }));
    assert.deepEqual(rao, { laoRao: -30, fluoro: true });
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/koch-sp-rao.png` });
    await page.locator('[data-ksp-action=lao]').click();
    await page.waitForSelector('#viewport[data-camera-settled=true]');
    assert.equal(await page.evaluate(() => window.heart.getState().angio.laoRao), 45);
    await page.locator('[data-ksp-action="3d"]').click();
    assert.equal(await page.evaluate(() => document.querySelector('main').classList.contains('fluoroscopy-active')), false);

    // Language and other steps.
    await page.locator('#lang-btn').click();
    assert.equal(await page.locator('.ksp-zone').textContent(), 'Suitable site');
    assert.match(await page.locator('.ksp-risk').textContent(), /AV block risk.*0\.5-1 %/);
    await page.locator('#steps [data-step="2"]').click();
    assert.equal(await panel.isVisible(), false, 'PVI step hides the mapping panel');
    await page.locator('#steps [data-step="1"]').click();
    assert.equal(await panel.isVisible(), true);

    // Phone: inside the Learn sheet, no horizontal overflow.
    await page.setViewportSize({ width: 390, height: 844 });
    if (await page.evaluate(() => document.body.dataset.sheet !== 'learn')) await page.locator('.mobile-tab[data-sheet=learn]').click();
    await panel.scrollIntoViewIfNeeded();
    const box = await panel.evaluate(el => ({ w: el.clientWidth, s: el.scrollWidth }));
    assert.ok(box.s <= box.w + 1, 'no horizontal overflow on a phone');
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await panel.screenshot({ path: `${SHOTS}/koch-sp-mobile.png` }); }

    assert.deepEqual(errors, []);
    console.log('PASS koch-sp browser: schematic places the 3D tip, height-based AV block risk reading, SP morphology by height, RF too high (non-conducted A, recovery, permanent block), RB potential beyond the His, AV junction mode and RF course, His/ventricular/target readings, keyboard, functional layers, fluoro RAO/LAO, language, steps, phone');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
