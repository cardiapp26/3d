// 3D EAM & Whole-Heart Simulation workstation browser test:
// Opens #/eam3d, loads the 3D four-chamber atlas (or 2D fallback), verifies scenario and map mode
// switching, chamber/wall levers, C-arm views, 26-channel live polygraph painting, Space play/pause,
// programmed stimulation (burst termination & S1-S2 induction), point-by-point RF ablation (readout,
// Space, gaps, oedema block and reconduction after the 20-minute wait),
// "Find the Circuit" probabilistic circuit survey, 2D-to-3D bridge buttons, TR/EN localization,
// and 390px mobile responsiveness with zero console/page errors.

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
    if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) {
      errors.push(m.text());
    }
  });
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  return errors;
};

const painted = (page, sel) =>
  page.locator(sel).evaluate((c) => {
    const ctx = c.getContext('2d');
    if (!ctx) return 0;
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4 * 47) {
      if (d[i] + d[i + 1] + d[i + 2] > 180) n++;
    }
    return n;
  });

(async () => {
  const server = process.env.EPS_URL
    ? { url: process.env.EPS_URL.replace(/\/eps\/?$/, ''), close: async () => {} }
    : await startApp();
  const APP = (process.env.EPS_URL || `${server.url.replace(/\/$/, '')}/eps`).replace(/\/$/, '');
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });

  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const errors = watch(page);

    await page.goto(`${APP}/?lang=tr#/eam3d`);
    const ws = page.locator('[data-eam3d-workstation]');
    await ws.waitFor({ state: 'visible' });

    assert.equal(await page.evaluate(() => window.epsLab.panel.getActiveView()), 'eam3d');
    assert.equal(
      await page.locator('[data-ep-section="eam3d"]').getAttribute('aria-selected'),
      'true',
    );

    // Wait briefly for 3D atlas or fallback readiness
    await page.waitForFunction(
      () => {
        const atlas = window.epsLab?.panel?.eam3d?.getAtlas?.();
        const fallback = document
          .querySelector('[data-eam3d-stage]')
          ?.classList.contains('is-fallback');
        return Boolean((atlas && atlas.isReady()) || fallback);
      },
      null,
      { timeout: 45000 },
    );

    // Verify 26-channel polygraph canvas is actively painted
    await page.waitForTimeout(250);
    const polyPixels = await painted(page, '[data-eam3d-poly-canvas]');
    assert.ok(polyPixels > 25, `26-channel polygraph painted (${polyPixels} bright samples)`);

    // Space bar toggles simulation running state
    const runningBefore = await page.evaluate(
      () => window.epsLab.panel.eam3d.getState().running,
    );
    await page.locator('body').click({ position: { x: 8, y: 8 } });
    await page.keyboard.press('Space');
    const runningAfter = await page.evaluate(
      () => window.epsLab.panel.eam3d.getState().running,
    );
    assert.equal(runningAfter, !runningBefore, 'Space toggles 3D EAM simulation running');
    await page.keyboard.press('Space');
    assert.equal(
      await page.evaluate(() => window.epsLab.panel.eam3d.getState().running),
      runningBefore,
    );

    // Map mode buttons (live, lat, voltage, phase)
    for (const mode of ['lat', 'voltage', 'phase', 'live']) {
      await ws.locator(`[data-eam3d-map-mode="${mode}"]`).click();
      assert.equal(
        await page.evaluate(() => window.epsLab.panel.eam3d.getState().mapMode),
        mode,
      );
    }

    // Wall layer buttons and C-arm presets
    await ws.locator('[data-eam3d-wall="endo"]').click();
    assert.equal(
      await page.evaluate(() => window.epsLab.panel.eam3d.getState().levers.wallLayer),
      'endo',
    );
    await ws.locator('[data-eam3d-wall="all"]').click();

    for (const carm of ['rao30', 'lao30', 'xray', 'ap']) {
      await ws.locator(`[data-eam3d-carm="${carm}"]`).click();
      assert.equal(
        await page.evaluate(() => window.epsLab.panel.eam3d.getState().carmPreset),
        carm,
      );
    }

    // Stimulator output (Handbook 1.4A): twice the diastolic threshold of the pacing site at 2 ms, not a
    // fixed 10 mA; a new pacing channel changes the line.
    const verdictLine = () => ws.locator('[data-eam3d-stim-verdict]').textContent();
    assert.match(await verdictLine(), /1\.2 mA = 2x eşik \(0\.6 mA\) · 2\.0 ms · RV d/);
    await ws.locator('[data-eam3d-stim-channel]').selectOption('cs-9-10');
    assert.match(await verdictLine(), /5\.0 mA = 2x eşik \(2\.5 mA\)/, 'CS: higher threshold, output 5 mA');
    await ws.locator('[data-eam3d-stim-channel]').selectOption('rv-d');
    assert.ok(!(await verdictLine()).includes('10.0 mA'));

    // Four-wire placement under fluoroscopy (Handbook 1.3A-B): anatomic and signal rules per catheter, the
    // vertebral border as the CS landmark on the PA view.
    const placement = ws.locator('[data-eam3d-placement]');
    const placeState = () => page.evaluate(() => window.epsLab.panel.eam3d.getState().placement);
    await placement.scrollIntoViewIfNeeded();
    assert.equal((await placeState()).passed, 0, 'every catheter starts off target');
    assert.match(await placement.locator('[data-eam3d-placement-summary]').textContent(), /0\/4/);
    assert.match(await placement.locator('[data-eam3d-placement-access]').textContent(), /Seldinger/);
    assert.match(await placement.locator('[data-eam3d-placement-row="cs"]').textContent(), /vertebra gövdelerinin lateral kenarı/);
    const placeCanvas = placement.locator('[data-eam3d-placement-canvas]');
    assert.ok((await painted(page, '[data-eam3d-placement-canvas]')) > 20, 'fluoroscopy image painted');
    // Drag the CS tip one position deeper on the PA image: the proximal bipole lands on the vertebral border.
    const { projectFluoro, siteOf, tipOf } = await import('../../src/eps/eam3d-placement.js');
    const csTipAt = (siteId) => projectFluoro(tipOf('cs', siteOf('cs', siteId)), 'pa');
    const csDrop = { from: csTipAt('shallow'), to: csTipAt('os-at-spine') };
    const box = await placeCanvas.boundingBox();
    const toScreen = ([x, y]) => {
      const scale = Math.min(320 / 3.7, 300 / 3.95);
      return [box.x + ((x + 2.05) * scale * box.width) / 320, box.y + ((1.95 - y) * scale * box.height) / 356];
    };
    const [fx, fy] = toScreen(csDrop.from);
    const [tx, ty] = toScreen(csDrop.to);
    await page.mouse.move(fx, fy);
    await page.mouse.down();
    await page.mouse.move((fx + tx) / 2, (fy + ty) / 2, { steps: 4 });
    await page.mouse.move(tx, ty, { steps: 4 });
    await page.mouse.up();
    let placed = await placeState();
    assert.equal(placed.positions.cs, 'os-at-spine', 'CS dropped at the os, proximal bipole on the vertebral border');
    assert.deepEqual(placed.results.cs, { anatomy: true, signal: true, pass: true });
    // The other three by the position buttons; the low lateral RA passes the signal rule only.
    assert.deepEqual(placed.results.hra, { anatomy: false, signal: true, pass: false });
    for (const id of ['hra', 'his', 'rv']) {
      await placement.locator(`[data-eam3d-placement-catheter="${id}"]`).click();
      await placement.locator('[data-eam3d-placement-step="1"]').click();
    }
    placed = await placeState();
    assert.equal(placed.passed, 4, `all four in place: ${JSON.stringify(placed.positions)}`);
    assert.equal(await placement.locator('[data-eam3d-placement-row][data-pass="true"]').count(), 4);
    await placement.locator('[data-eam3d-placement-view="lao30"]').click();
    assert.match(await placement.locator('[data-eam3d-placement-access]').textContent(), /PA görüntüsünde/);
    await placement.locator('[data-eam3d-placement-route]').selectOption('femoral');
    assert.match(await placement.locator('[data-eam3d-placement-row="cs"]').textContent(), /yönlendirilebilir/);
    assert.equal((await placeState()).passed, 4, 'the femoral CS route with a steerable catheter also works');
    await placement.locator('[data-eam3d-placement-reset]').click();
    assert.equal((await placeState()).passed, 0);

    // Programmed Stimulation: Burst overdrive in AVNRT terminates to sinus; S1-S2 re-induces AVNRT
    await ws.locator('[data-eam3d-stim-mode="burst"]').click();
    await ws.locator('[data-eam3d-stim-bcl]').fill('240');
    await ws.locator('[data-eam3d-stim-bcl]').dispatchEvent('change');
    await ws.locator('[data-eam3d-deliver-stim]').click();
    assert.equal(
      await page.evaluate(() => window.epsLab.panel.eam3d.getState().scenarioId),
      'sinus',
      'Burst overdrive terminates AVNRT to sinus',
    );

    await ws.locator('[data-eam3d-stim-mode="s1s2"]').click();
    await ws.locator('[data-eam3d-stim-s2]').fill('270');
    await ws.locator('[data-eam3d-stim-s2]').dispatchEvent('change');
    await ws.locator('[data-eam3d-deliver-stim]').click();
    assert.equal(
      await page.evaluate(() => window.epsLab.panel.eam3d.getState().scenarioId),
      'avnrt',
      'S1-S2 270 ms re-induces AVNRT',
    );

    // 3D RF ablation console: the scenario picks its line; ideal lesions end AVNRT.
    const rfState = () => page.evaluate(() => window.epsLab.panel.eam3d.getState().rf);
    const applied = () => page.evaluate(() => window.epsLab.panel.eam3d.getState().appliedLesions);
    // The bottom bar switches between the stimulator and the RF console
    assert.equal(await ws.locator('[data-eam3d-rf-console]').isVisible(), false, 'stimulator shown first');
    await ws.locator('[data-eam3d-open-rf]').click();
    assert.equal(await ws.locator('[data-eam3d-rf-console]').isVisible(), true, 'RF console opens from the stimulator bar');
    assert.equal(await ws.locator('[data-eam3d-stimbar]').isVisible(), false);
    await ws.locator('[data-eam3d-open-stim]').click();
    assert.equal(await ws.locator('[data-eam3d-stimbar]').isVisible(), true, 'back to the stimulator');
    await ws.locator('[data-eam3d-rail="ablate"]').click();
    assert.equal(await ws.locator('[data-eam3d-rf-target]').inputValue(), 'slow-pathway', 'AVNRT targets the slow pathway');
    assert.equal(await ws.locator('[data-eam3d-rf-hud]').isVisible(), true, 'RF readout over the 3D view');
    await ws.locator('[data-eam3d-rf-demo]').click();
    const verdictTr = await ws.locator('[data-eam3d-ablation-verdict]').textContent();
    assert.ok(verdictTr.includes('sinüs ritmi'), `ideal slow pathway lesions end AVNRT: ${verdictTr}`);
    assert.deepEqual(await applied(), ['slow-pathway']);
    await ws.locator('[data-eam3d-clear-lesions]').click();
    assert.equal((await applied()).length, 0);

    // One real application: 50 W HPSD, 20 g on the CTI, started with Space, watched on the readout.
    await ws.locator('[data-eam3d-rf-target]').selectOption('cti-line');
    await ws.locator('[data-eam3d-rf-power="50"]').click();
    await ws.locator('[data-eam3d-rf-force]').fill('20');
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('Space');
    await page.waitForFunction(() => (window.epsLab.panel.eam3d.getState().rf.delivery?.t || 0) > 1);
    assert.match(await ws.locator('[data-eam3d-rf-hud-rf]').textContent(), /RF ON 50 W/);
    await page.waitForFunction(() => window.epsLab.panel.eam3d.getState().rf.lesions.length === 1, null, { timeout: 20000 });
    const first = (await rfState()).lesions[0];
    assert.equal(first.stopReason, 'target', `HPSD reaches the CTI target (${first.index})`);
    assert.ok(first.index >= 450 && first.depthMm >= 4.5, `full-thickness CTI lesion: index ${first.index}, ${first.depthMm} mm`);
    assert.equal((await rfState()).positionMm, Math.min(28, first.sMm + 5), 'catheter steps 5 mm along the line');
    assert.match(await ws.locator('[data-eam3d-ablation-verdict]').textContent(), /Boşluk/);

    // Shallow lesions on typical flutter: oedema blocks now, conduction returns after the wait.
    await ws.locator('[data-eam3d-clear-lesions]').click();
    await ws.locator('[data-eam3d-scenario]').selectOption('flutter-typical');
    await page.evaluate(() => {
      const rf = window.epsLab.panel.eam3d.rf;
      for (const sMm of [2, 7, 12, 17, 22, 26]) rf.deliverNow({ lineId: 'cti-line', sMm, powerW: 30, forceG: 10, autoStop: false, maxSeconds: 20 });
    });
    assert.deepEqual(await applied(), ['cti-line'], 'shallow but contiguous lesions block acutely');
    assert.ok((await ws.locator('[data-eam3d-ablation-verdict]').textContent()).includes('sinüs ritmi'), 'acute CTI block ends flutter');
    await ws.locator('[data-eam3d-rf-wait]').click();
    assert.deepEqual(await applied(), [], 'after 20 min the shallow line reconnects');
    assert.match(await ws.locator('[data-eam3d-ablation-verdict]').textContent(), /ileti geri döndü/);
    assert.equal(await page.evaluate(() => window.epsLab.panel.eam3d.getState().scenarioId), 'flutter-typical');
    await ws.locator('[data-eam3d-clear-lesions]').click();

    // RF biophysics (Handbook 8.1B-C, 8.8A): a 4 mm tip at a low-flow site chars and cuts off; on a ridged
    // isthmus a 4 mm tip leaves the crests open and an 8 mm tip at 50 W closes the line.
    const ctiLine = (powerW) => page.evaluate((w) => {
      const rf = window.epsLab.panel.eam3d.rf;
      for (const sMm of [2, 7, 12, 17, 22, 26]) rf.deliverNow({ lineId: 'cti-line', sMm, powerW: w, forceG: 15 });
    }, powerW);
    assert.match(await ws.locator('[data-eam3d-rf-physics]').textContent(), /300-750 kHz/, 'RF physics lesson');
    assert.equal(await ws.locator('[data-eam3d-rf-ridges]').isVisible(), true, 'ridged isthmus option on the CTI');
    await ws.locator('[data-eam3d-rf-tip="4mm"]').click();
    assert.doesNotMatch(await ws.locator('[data-eam3d-rf-power="50"]').textContent(), /HPSD/, 'no HPSD label on a 4 mm tip');
    await ws.locator('[data-eam3d-rf-lowflow]').check();
    await page.evaluate(() => window.epsLab.panel.eam3d.rf.deliverNow({ lineId: 'cti-line', sMm: 5, powerW: 30, forceG: 15 }));
    const charred = (await rfState()).lesions.at(-1);
    assert.equal(charred.stopReason, 'impedance', `low flow at 30 W: cut-off (${charred.seconds} s, ${charred.depthMm} mm)`);
    assert.match(await ws.locator('[data-eam3d-rf-safety]').textContent(), /Empedans yükseldi/);
    await ws.locator('[data-eam3d-rf-mode="temperature"]').click();
    assert.match(await ws.locator('[data-eam3d-rf-hud-tip]').textContent(), /\/ 60 °C/, 'servo target on the readout');
    await page.evaluate(() => window.epsLab.panel.eam3d.rf.deliverNow({ lineId: 'cti-line', sMm: 5, powerW: 30, forceG: 15 }));
    const servoed = (await rfState()).lesions.at(-1);
    assert.ok(servoed.stopReason !== 'impedance' && servoed.deliveredW < 30, `temperature control at low flow: ${servoed.deliveredW} W, no cut-off`);
    await ws.locator('[data-eam3d-rf-mode="power"]').click();
    await ws.locator('[data-eam3d-rf-lowflow]').uncheck();
    await ws.locator('[data-eam3d-clear-lesions]').click();
    await ws.locator('[data-eam3d-rf-ridges]').check();
    assert.match(await ws.locator('[data-eam3d-rf-ridge-note]').textContent(), /12, 22 mm/);
    await ctiLine(30);
    assert.deepEqual(await applied(), [], '4 mm tip leaves the ridged CTI open');
    assert.match(await ws.locator('[data-eam3d-ablation-verdict]').textContent(), /Boşluk: 10-14 mm/);
    await ws.locator('[data-eam3d-clear-lesions]').click();
    await ws.locator('[data-eam3d-rf-tip="8mm"]').click();
    await ctiLine(50);
    assert.deepEqual(await applied(), ['cti-line'], '8 mm tip at 50 W closes the ridged CTI');
    assert.ok((await ws.locator('[data-eam3d-ablation-verdict]').textContent()).includes('sinüs ritmi'), 'ridged CTI block ends flutter');
    await ws.locator('[data-eam3d-rf-ridges]').uncheck();
    await ws.locator('[data-eam3d-rf-tip="irrigated"]').click();
    await ws.locator('[data-eam3d-clear-lesions]').click();
    await ws.locator('[data-eam3d-rf-target]').selectOption('slow-pathway');
    assert.equal(await ws.locator('[data-eam3d-rf-ridges]').isVisible(), false, 'no ridge option off the CTI');
    await ws.locator('[data-eam3d-rf-target]').selectOption('cti-line');

    // Incisional flutter around a lateral RA atriotomy (Handbook 3.5D, 8.68): the CTI line alone
    // leaves it running, the scar-IVC line ends it; its note and atriotomy survey map come with it.
    const scenarioNow = () => page.evaluate(() => window.epsLab.panel.eam3d.getState().scenarioId);
    await ws.locator('[data-eam3d-scenario]').selectOption('ra-incisional-flutter');
    const incNote = ws.locator('[data-eam3d-scenario-note]');
    assert.equal(await incNote.isVisible(), true, 'incisional flutter shows its teaching note');
    assert.match(await incNote.textContent(), /IVC/);
    assert.equal(await page.evaluate(() => window.epsLab.panel.eam3d.getState().surveyPreset), 'ra-atriotomy', 'atriotomy survey map selected');
    await ws.locator('[data-eam3d-rf-target]').selectOption('cti-line');
    await ws.locator('[data-eam3d-rf-demo]').click();
    assert.deepEqual(await applied(), ['cti-line']);
    assert.match(await ws.locator('[data-eam3d-ablation-verdict]').textContent(), /sonlandırmıyor/, 'complete CTI line does not end incisional flutter');
    assert.equal(await scenarioNow(), 'ra-incisional-flutter');
    assert.match(await ws.locator('[data-eam3d-summary]').textContent(), /İnsizyonel/, 'monitor still shows incisional flutter');
    await ws.locator('[data-eam3d-rf-target]').selectOption('scar-ivc-line');
    await ws.locator('[data-eam3d-rf-demo]').click();
    assert.deepEqual((await applied()).sort(), ['cti-line', 'scar-ivc-line']);
    assert.ok((await ws.locator('[data-eam3d-ablation-verdict]').textContent()).includes('sinüs ritmi'), 'scar-IVC line ends incisional flutter');
    assert.match(await ws.locator('[data-eam3d-summary]').textContent(), /Sinüs/, 'sinus rhythm after the scar-IVC line');
    await ws.locator('[data-eam3d-clear-lesions]').click();
    await ws.locator('[data-eam3d-scenario]').selectOption('atrial-scar-flutter');
    assert.match(await incNote.textContent(), /200 ms/, 'atypical flutter cycle-length note (Handbook 3.5C)');
    await ws.locator('[data-eam3d-scenario]').selectOption('flutter-typical');
    assert.equal(await incNote.isVisible(), false, 'no note for typical flutter');

    // Point-by-point mapping: catheter choice sets the system palette, the map builds beat by beat
    await ws.locator('[data-eam3d-rail="map"]').click();
    assert.match(await ws.locator('[data-eam3d-mapping-system]').textContent(), /CARTO/, 'PentaRay maps in CARTO colours');
    await ws.locator('[data-eam3d-mapping-catheter]').selectOption('hdgrid');
    assert.match(await ws.locator('[data-eam3d-mapping-system]').textContent(), /EnSite/, 'HD Grid maps in EnSite colours');
    assert.match(await ws.locator('[data-eam3d-scale-label]').textContent(), /Canlı|Live/, 'live mode keeps its own legend');
    await ws.locator('[data-eam3d-mapping-toggle]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.eam3d.getState().mapMode), 'lat', 'mapping opens the activation map');
    assert.match(await ws.locator('[data-eam3d-scale-label]').textContent(), /EnSite/);
    await page.waitForFunction(() => (window.epsLab.panel.eam3d.getState().mappingProgress?.stats?.pointsUsed || 0) > 40, null, { timeout: 20000 });
    const mapping = await page.evaluate(() => window.epsLab.panel.eam3d.getState().mappingProgress);
    assert.ok(mapping.stats.coveragePct > 0 && mapping.stats.coveragePct < 100, `map is partly built: ${mapping.stats.coveragePct}%`);
    assert.ok(mapping.stats.pointsTaken >= mapping.stats.pointsUsed, 'some points may be refused for contact');
    await ws.locator('[data-eam3d-mapping-toggle]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.eam3d.getState().mappingRunning), false);
    await ws.locator('[data-eam3d-mapping-reset]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.eam3d.getState().mappingProgress), null, 'clearing the map returns to the ideal map');
    await ws.locator('[data-eam3d-map-mode="live"]').click();

    // Probabilistic Circuit Survey ("Find the circuit")
    await ws.locator('[data-eam3d-import-map]').click();
    assert.equal(
      await page.evaluate(() => window.epsLab.panel.eam3d.getState().activeRail),
      'survey',
    );
    assert.equal(await ws.locator('[data-eam3d-circuit-row]').count(), 6);
    await ws.locator('[data-eam3d-circuit-row="1"]').click();
    assert.equal(
      await page.evaluate(() => window.epsLab.panel.eam3d.getState().selectedCircuitIndex),
      1,
    );

    // Apply proposed minimal-intervention ablation line
    await ws.locator('[data-eam3d-apply-line]').first().click();
    assert.ok(
      (await page.evaluate(() => window.epsLab.panel.eam3d.getState().appliedLesions.length)) >= 1,
    );

    // Bridge buttons from 2D mapping panels open 3D EAM with matching preset
    await page.locator('[data-ep-section="substrate"]').click();
    await page.locator('[data-open-eam3d="substrate"]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.getActiveView()), 'eam3d');
    assert.equal(
      await page.evaluate(() => window.epsLab.panel.eam3d.getState().scenarioId),
      'vt-ischemic',
    );
    assert.equal(
      await page.evaluate(() => window.epsLab.panel.eam3d.getState().mapMode),
      'voltage',
    );

    // English language switch
    await page.evaluate(() => window.epsLab.setLang('en'));
    assert.equal(
      await page.locator('[data-ep-section="eam3d"]').textContent(),
      '3D electroanatomic map',
    );
    assert.ok(
      (await ws.locator('.eam3d-deck-title').textContent()).includes('3D Electroanatomical Mapping'),
    );

    assert.deepEqual(errors, [], `desktop errors: ${errors.join(' | ')}`);
    await page.close();

    // Mobile 390px viewport check (no horizontal overflow)
    const phone = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const phoneErrors = watch(phone);
    await phone.goto(`${APP}/?lang=en#/eam3d`);
    await phone.locator('[data-eam3d-workstation]').waitFor({ state: 'visible' });
    const fit = await phone.evaluate(() => {
      const el = document.querySelector('[data-eam3d-workstation]');
      return {
        docScrollW: document.documentElement.scrollWidth,
        wsOverflow: el.scrollWidth - el.clientWidth,
      };
    });
    assert.ok(fit.docScrollW <= 390, `mobile scrollWidth ${fit.docScrollW} <= 390`);
    assert.equal(fit.wsOverflow, 0, 'workstation has no horizontal overflow on 390px');
    assert.deepEqual(phoneErrors, [], `phone errors: ${phoneErrors.join(' | ')}`);
    await phone.close();

    console.log(
      'PASS test-eam3d-browser: 3D EAM workstation, 4-chamber atlas, 26-channel polygraph, 2x threshold output, four-wire placement, stimulation, RF ablation, circuit survey, bridges, TR/EN, mobile 390px',
    );
  } finally {
    await browser.close();
    await server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
