/**
 * EP exercise panels in the browser: atropine / Isuprel examples, the
 * atrial pacing laboratory (routes on the schematic only after the answer),
 * the narrow QRS task, the PAC / PVC source region with the 12-lead ECG,
 * phase D cases and the PVI exercise on the 2D lesion map (mouse clicks and
 * keyboard on the map points).
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
// Reading order (phase F35): answer the open step, trying the options in order until it is accepted.
async function walkReading(scope) {
  for (let guard = 0; guard < 12; guard++) {
    if (await scope.locator('[data-reading-done]').isVisible()) return;
    const values = (await scope.locator('[data-reading-answer] option').evaluateAll((o) => o.map((x) => x.value))).filter(Boolean);
    for (const v of values) {
      await scope.locator('[data-reading-answer]').selectOption(v);
      await scope.locator('[data-reading-check]').click();
      if ((await scope.locator('[data-reading-feedback]').getAttribute('data-grade')) === 'correct') break;
    }
  }
  throw new Error('reading order not completed');
}
// The EPS page of Cardia: EPS_URL, else APP_URL + /eps.
const APP = (process.env.EPS_URL || `${(process.env.APP_URL || 'http://localhost:5173/').replace(/\/$/, '')}/eps`).replace(/\/$/, '');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    // Maneuvers list their recordings in a side list (ep-lesson-list.js); the other lesson tabs keep the case select and clip chips.
    const listShown = () => page.locator('[data-ep-lesson-list]').isVisible();
    // List layout (Maneuvers, Treatment): the case's laboratory entry, else its first recording.
    const chooseCase = async (id) => {
      if (!(await listShown())) return page.locator('[data-ep-case]').selectOption(id);
      const lab = page.locator(`[data-ep-lesson-lab="${id}"]`);
      return ((await lab.count()) ? lab : page.locator(`[data-ep-lesson-case="${id}"]`).first()).click();
    };
    const chooseClip = async (id) => {
      const attr = (await listShown()) ? 'data-ep-lesson-item' : 'data-egm-scenario';
      return page.locator(id ? `[${attr}="${id}"]` : `[${attr}]`).first().click();
    };
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${APP}/#/maneuver`);
    await page.waitForSelector('.ep-lesson');

    // Atropine and Isuprel: paired recordings, matching pacing rate, alternative
    // single-echo/induced/noninduced examples, and stale-result cleanup.
    await chooseCase('avnrt-typical');
    const pharma = page.locator('[data-ep-pharma]');
    assert.equal(await pharma.isVisible(), true);
    // The Maneuvers list groups the clips by case; the laboratory entry of a case brings its panels into view.
    assert.equal(await page.locator('.ep-lesson').getAttribute('data-layout'), 'list', 'Maneuvers: recording list layout');
    assert.equal(await page.locator('[data-ep-case]').isVisible(), false, 'the list replaces the case select on a wide screen');
    await page.locator('[data-ep-lesson-lab="avnrt-typical"]').click();
    await page.waitForFunction(() => {
      const body = document.querySelector('.ep-lesson-body').getBoundingClientRect();
      const lab = document.querySelector('.ep-lesson [data-ep-sim]').getBoundingClientRect();
      return lab.top >= body.top - 1 && lab.top < body.bottom - 40;
    }, null, { timeout: 3000 });
    // Every case, flutter included, offers the drug challenge.
    await chooseCase('flutter-cti');
    assert.equal(await pharma.isVisible(), true, 'drug challenge in the flutter case');
    assert.deepEqual(await page.locator('[data-ep-pharma-control=example] option').evaluateAll((o) => o.map((x) => x.value)), ['sinus-av']);
    await chooseCase('avnrt-typical');
    const pharmaMeasure = (key) => page.locator(`[data-ep-pharma-measure="${key}"]`).textContent();
    await page.locator('[data-ep-pharma-action=show]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.getRecording().lab), 'pharma');
    assert.match(await pharmaMeasure('pp'), /850 ms650 ms/);
    assert.match(await pharmaMeasure('drive'), /500 ms500 ms/);
    assert.match(await pharmaMeasure('ah'), /80 ms65 ms/);
    await page.locator('[data-ep-pharma-phase=before]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.getRecording().phase), 'before');
    assert.match(await page.locator('.egm-title').textContent(), /Atropin.*Önce/);
    await page.locator('[data-ep-pharma-control=drug]').selectOption('isuprel');
    assert.equal(await page.locator('[data-ep-pharma-comparison]').isHidden(), true, 'new selection retires the previous comparison');
    assert.notEqual(await page.evaluate(() => window.epsLab.panel.getRecording().lab), 'pharma', 'stale EGM cleared');
    await page.locator('[data-ep-pharma-action=show]').click();
    assert.match(await pharmaMeasure('pp'), /850 ms550 ms/);
    assert.match(await pharmaMeasure('ah'), /80 ms55 ms/);
    assert.match(await pharmaMeasure('induced'), /YokYok/);
    await page.locator('[data-ep-pharma-control=example]').selectOption('echo-only');
    await page.locator('[data-ep-pharma-action=show]').click();
    assert.match(await pharmaMeasure('echo'), /YokVar/);
    assert.match(await pharmaMeasure('induced'), /YokYok/);
    assert.match(await pharmaMeasure('va'), /30 ms/);
    await page.locator('[data-ep-pharma-control=example]').selectOption('induced');
    await page.locator('[data-ep-pharma-action=show]').click();
    assert.match(await pharmaMeasure('induced'), /YokVar/);
    assert.match(await pharmaMeasure('tcl'), /330 ms/);
    await page.evaluate(() => window.epsLab.setLang('en'));
    assert.match(await page.locator('.egm-title').textContent(), /Isuprel.*After/);
    assert.match(await pharmaMeasure('induced'), /AbsentPresent/);
    await page.evaluate(() => window.epsLab.setLang('tr'));
    await page.locator('[data-ep-pharma-control=example]').selectOption('noninduced');
    await page.locator('[data-ep-pharma-action=show]').click();
    assert.match(await pharmaMeasure('induced'), /YokYok/);
    assert.match(await pharma.locator('.ep-pace-result').textContent(), /aritmiyi dışlamaz/);


    // Atrial pacing laboratory (EasyECG report phase A): the manifest pathway case is listed in the
    // Maneuvers tab, the input changes the recording, the route question grades the test beat, and
    // the schematic routes appear only after the answer; a non-capturing S2 asks no route question.
    await page.locator('[data-ep-section=maneuver]').click();
    await chooseCase('ap-left-manifest');
    assert.equal(await page.locator('[data-ep-pace]').isVisible(), true, 'pacing laboratory in the Maneuvers tab');
    const pace = (key, value) => page.evaluate(([key, value]) => { const el = document.querySelector(`[data-ep-pace-control="${key}"]`); el.value = String(value); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [key, value]);
    await pace('site', 'cs-dist');
    await page.locator('[data-ep-pace-action=deliver]').click();
    const paced = await page.evaluate(() => window.epsLab.panel.getRecording());
    assert.equal(paced.lab, 'pacing');
    assert.equal(paced.test.answer, 'ap', 'distal CS pacing: full preexcitation');
    assert.deepEqual(await page.evaluate(() => window.epsLab.panel.schematic.getOptions().paths), [], 'routes hidden before the answer');
    await page.locator('[data-ep-pace-answer=ap]').click();
    assert.equal(await page.locator('[data-ep-pace] .ep-pace-grade').getAttribute('data-grade'), 'correct');
    assert.equal(await page.evaluate(() => Boolean(document.querySelector('.ep-schematic [data-shape=ap]'))), true, 'pathway route drawn after the answer');
    await pace('site', 'hra');
    await pace('s2', 260);
    await page.locator('[data-ep-pace-action=deliver]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.getRecording().reason), 'apRefractoryEcho', 'S2 below the pathway refractory period');
    await page.locator('[data-ep-pace-answer=fusion]').click();
    assert.equal(await page.locator('[data-ep-pace] .ep-pace-grade').getAttribute('data-grade'), 'incorrect');
    assert.deepEqual(await page.evaluate(() => window.epsLab.panel.schematic.getOptions()), { zone: 'left-free-wall', halo: false, circuit: 'orthodromic', paths: ['avn'], origin: null }, 'nodal route and orthodromic echo circuit');
    await pace('s2', 190);
    await page.locator('[data-ep-pace-action=deliver]').click();
    assert.equal(await page.locator('[data-ep-pace] .ep-pace-result').getAttribute('data-result'), 'invalidCapture');
    assert.equal(await page.locator('[data-ep-pace] .ep-pace-answers').isHidden(), true, 'no route question without capture');
    await chooseCase('avnrt-typical');
    await pace('s2', 310);
    await page.locator('[data-ep-pace-action=deliver]').click();
    await pace('s2', 300);
    await page.locator('[data-ep-pace-action=deliver]').click();
    assert.equal(await page.locator('[data-ep-pace] .ep-pace-compare').getAttribute('data-jump'), 'true', 'AH jump measured against the previous delivery');
    await page.locator('[data-ep-pace-answer=avn-slow]').click();
    // Another recording on the strip hides the laboratory's result and question (no stale answer).
    await chooseClip();
    assert.equal(await page.locator('[data-ep-pace] .ep-pace-quiz').isHidden(), true, 'quiz hidden while a clip is shown');
    assert.deepEqual(await page.evaluate(() => window.epsLab.panel.schematic.getOptions().paths), [], 'no pacing routes for a clip');
    await page.locator('[data-ep-pace-control=mode]').selectOption('incremental');
    await page.locator('[data-ep-pace-action=deliver]').click();
    assert.equal(await page.locator('[data-ep-pace] .ep-pace-compare').isHidden(), true, 'no stale comparison after an incremental delivery');
    // A laboratory-only case entered from Diagnosis opens on its baseline strip (its first Diagnosis strip,
    // sinus with a delta) and stays in the Maneuvers tab; a delivery replaces it with the paced recording.
    await page.locator('[data-ep-section=diagnosis]').click();
    await chooseCase('ap-left-manifest');
    await page.locator('[data-ep-section=maneuver]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.getState().caseId), 'ap-left-manifest', 'case kept in the Maneuvers tab');
    assert.equal(await page.locator('.egm-canvas').isVisible(), true, 'baseline strip before a delivery');
    assert.equal(await page.evaluate(() => window.epsLab.panel.getState().clipId), 'ap-lm-sinus', 'baseline: sinus with pre-excitation');
    assert.equal(await page.locator('[data-ep-lesson-item="ap-lm-sinus"]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-ep-lesson-item="ap-lm-sinus"]').click();
    assert.equal(await page.evaluate(() => location.hash), '#/maneuver', 'the baseline stays in the Maneuvers tab');
    await page.locator('[data-ep-pace-action=deliver]').click();
    assert.equal(await page.locator('.egm-canvas').isVisible(), true, 'strip after the delivery');
    assert.equal(await page.locator('[data-ep-lesson-item="ap-lm-sinus"]').getAttribute('aria-pressed'), 'false', 'the delivery replaces the baseline');
    // Handbook 5.1A, 5.5 (phase F18): comparison substrates. Latent left lateral: no delta from the HRA at S1 600,
    // a delta from CS 1-2; a right free wall pathway paced at Halo 5-6 is drawn on the right annulus with its own zone.
    assert.equal(await page.locator('[data-ep-pace-control=variant]').isVisible(), true, 'substrate choice for a pathway case');
    await pace('variant', 'ap-left-latent');
    assert.match(await page.locator('[data-ep-pace-variant-note]').textContent(), /[Ll]atent/);
    await pace('mode', 'extra');
    await pace('site', 'hra');
    await pace('s1', 600);
    await pace('s2', 500);
    await page.locator('[data-ep-pace-action=deliver]').click();
    const latentHra = await page.evaluate(() => window.epsLab.panel.getRecording());
    assert.equal(latentHra.choices.variant, 'ap-left-latent');
    assert.equal(latentHra.events['ecg-ii'].filter((e) => e.type === 'delta').length, 0, 'latent: no delta from the HRA');
    assert.equal(latentHra.reason, 'latent');
    await pace('site', 'cs-dist');
    await page.locator('[data-ep-pace-action=deliver]').click();
    const latentCs = await page.evaluate(() => window.epsLab.panel.getRecording());
    assert.equal(latentCs.events['ecg-ii'].filter((e) => e.type === 'delta').length, 3, 'latent: a delta from CS 1-2');
    await pace('variant', 'ap-right-free-wall');
    await pace('site', 'halo-56');
    await page.locator('[data-ep-pace-action=deliver]').click();
    assert.ok((await page.evaluate(() => window.epsLab.panel.getRecording().channels)).includes('halo-56'), 'Halo channels on the strip');
    assert.deepEqual(await page.evaluate(() => window.epsLab.panel.schematic.getOptions().zone), null, 'substrate zone hidden before the answer');
    await page.locator('[data-ep-pace-answer=ap]').click();
    assert.equal(await page.locator('[data-ep-pace] .ep-pace-grade').getAttribute('data-grade'), 'correct');
    const rfwScene = await page.evaluate(() => window.epsLab.panel.schematic.getOptions());
    assert.equal(rfwScene.zone, 'right-lateral', 'the substrate names its own zone');
    assert.deepEqual(rfwScene.paths, ['avn', 'ap@right-lateral']);
    assert.equal(await page.evaluate(() => Boolean(document.querySelector('.ep-schematic [data-shape=ap]'))), true, 'right-sided pathway route drawn');
    await page.locator('[data-ep-pace-action=reset]').click();
    assert.equal(await page.locator('[data-ep-pace-control=variant]').inputValue(), 'ap-right-free-wall', 'reset keeps the substrate');
    await chooseCase('focal-at');
    assert.equal(await page.locator('[data-ep-pace-control=variant]').isHidden(), true, 'no substrate choice without a pathway');

    // Narrow QRS task (EasyECG report phase B): hidden case, neutral title and zone until the answer,
    // each delivered maneuver classified in the ledger from its events.
    // The exercises live in their topic tabs: none in the Diagnosis case list.
    await page.locator('[data-ep-section=diagnosis]').click();
    assert.equal(await page.locator('[data-ep-task]').isHidden(), true, 'no narrow QRS task in Diagnosis');
    assert.equal(await page.locator('[data-ep-origin]').isHidden(), true, 'no source-region exercise in Diagnosis');
    // Entered from the SVT algorithm tab: same strip, the SVT tab stays selected, no case list.
    await page.locator('[data-ep-section=svt]').click();
    await page.locator('[data-svt-practice]').click();
    assert.match(page.url(), /#\/svt-practice$/, 'practice address');
    assert.equal(await page.locator('[data-ep-section=svt]').getAttribute('aria-selected'), 'true', 'SVT tab selected while practising');
    assert.equal(await page.locator('[data-ep-section=diagnosis]').getAttribute('aria-selected'), 'false');
    assert.equal(await page.locator('[data-ep-case]').isHidden(), true, 'no case list in the practice view');
    assert.equal(await page.locator('[data-ep-task]').isVisible(), true, 'task panel shown');
    // Hidden CS ostium AT (phase F22, Handbook 6.7A): the A-A-V response after overdrive supports focal AT only.
    await page.evaluate(() => window.epsLab.panel.task.start('focal-at-csos'));
    assert.match(await page.locator('.egm-title').textContent(), /^Görev \d+: Taşikardi kaydı$/, 'neutral title for the CS ostium AT task');
    await page.locator('[data-ep-task-sim] [data-ep-task-sim-control=maneuver]').selectOption('v-overdrive');
    await page.locator('[data-ep-task-sim] [data-ep-task-sim-action=deliver]').click();
    const aavCells = await page.locator('[data-ep-task-ledger] tr:last-child td[data-state]').evaluateAll((tds) => tds.map((td) => td.dataset.state));
    assert.deepEqual(aavCells, ['against', 'against', 'against', 'against', 'supports', 'against'], 'A-A-V after overdrive supports the CS ostium AT');
    // Reading order (Handbook 9.1, phase F35): the mechanism answer stays locked until the seven steps are done.
    const task = page.locator('[data-ep-task]');
    assert.equal(await page.locator('[data-ep-task-answer]').isDisabled(), true, 'answer locked before the reading order');
    assert.equal(await page.locator('[data-ep-task-answer-locked]').isVisible(), true);
    assert.equal(await task.locator('[data-reading-step][data-state=locked]').count(), 6);
    await walkReading(task);
    assert.equal(await page.locator('[data-ep-task-answer]').isDisabled(), false, 'answer open after the reading order');
    assert.equal(await page.evaluate(() => window.epsLab.panel.task.readingDone()), true);
    await page.locator('[data-ep-task-answer]').selectOption('focal-at');
    await page.locator('[data-ep-task-action=answer]').click();
    assert.equal(await page.locator('[data-ep-task-verdict]').getAttribute('data-grade'), 'correct');
    assert.match(await page.locator('[data-ep-task]').textContent(), /CS ağzı/, 'the reveal names the CS ostium AT');
    await page.evaluate(() => window.epsLab.panel.task.start('pjrt'));
    assert.match(await page.locator('.egm-title').textContent(), /^Görev \d+: Taşikardi kaydı$/, 'neutral task title');
    assert.equal(await page.evaluate(() => window.epsLab.panel.schematic.getOptions().zone), null, 'zone hidden during the task');
    assert.equal(await page.evaluate(() => window.epsLab.panel.getRecording().channels.includes('abl-d')), false, 'no ablation catheter on the task strip');
    const taskSim = page.locator('[data-ep-task-sim]');
    await taskSim.locator('[data-ep-task-sim-control=maneuver]').selectOption('his-pvc');
    await page.evaluate(() => { const el = document.querySelector('[data-ep-task-sim-control=timing]'); el.value = '15'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await taskSim.locator('[data-ep-task-sim-action=deliver]').click();
    assert.match(await page.locator('.egm-title').textContent(), /His-refrakter PVC$/);
    const cells = await page.locator('[data-ep-task-ledger] tr:last-child td[data-state]').evaluateAll((tds) => tds.map((td) => td.dataset.state));
    assert.deepEqual(cells, ['against', 'against', 'neutral', 'supports', 'neutral', 'against'], 'A delayed by a His-refractory PVC supports PJRT');
    assert.equal(await task.locator('[data-reading-step][data-state=current]').getAttribute('data-reading-step'), 'surface', 'a new task starts the reading again');
    await walkReading(task);
    await page.locator('[data-ep-task-answer]').selectOption('pjrt');
    await page.locator('[data-ep-task-action=answer]').click();
    assert.equal(await page.locator('[data-ep-task-verdict]').getAttribute('data-grade'), 'correct');
    assert.equal(await page.evaluate(() => window.epsLab.panel.schematic.getOptions().zone), 'inferior-paraseptal', 'zone revealed after the answer');
    assert.equal(await taskSim.isHidden(), true, 'no maneuvers after the answer');
    assert.equal(await page.evaluate(() => window.epsLab.panel.task.getEvidence().length), 2, 'evidence closed with the answer');

    // Source region (phase C): the 12 leads are drawn, an overlapping pattern grades as compatible,
    // the schematic marker appears after the answer; an atrial focus puts its catheter activation on the strip.
    // PAC / PVC source region: the practice page of the PAC / VES localization tab.
    await page.locator('[data-ep-section=ves]').click();
    await page.locator('[data-ves-practice]').click();
    assert.match(page.url(), /#\/ves-practice$/);
    assert.equal(await page.locator('[data-ep-section=ves]').getAttribute('aria-selected'), 'true', 'VES tab selected while practising');
    assert.equal(await page.locator('[data-ep-task]').isHidden(), true, 'only the source-region exercise');
    await page.evaluate(() => window.epsLab.panel.origin.show('pvc-rvot-v3'));
    assert.equal(await page.locator('[data-ep-origin] .ecg12-canvas').isVisible(), true, '12-lead canvas');
    assert.ok(await page.locator('[data-ep-origin] .ecg12-canvas').evaluate((c) => c.width > 0 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 1 && v > 200)), '12-lead traces drawn');
    assert.equal(await page.evaluate(() => window.epsLab.panel.schematic.getOptions().origin), null, 'no marker before the answer');
    await page.locator('[data-ep-origin-answer="lvot-cusp"]').click();
    assert.equal(await page.locator('[data-ep-origin] .ep-pace-grade').getAttribute('data-grade'), 'compatible');
    assert.equal(await page.evaluate(() => Boolean(document.querySelector('.ep-schematic [data-shape=rvot]'))), true, 'source region marked on the schematic');
    await page.evaluate(() => window.epsLab.panel.origin.show('pac-rspv'));
    assert.notEqual(await page.evaluate(() => window.epsLab.panel.getRecording()?.lab), 'origin', 'catheter strip held back until the answer');
    assert.equal(await page.evaluate(() => window.epsLab.panel.schematic.getOptions().origin), null, 'marker cleared with the next example');
    await page.locator('[data-ep-origin-answer="rspv"]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.getRecording().lab), 'origin', 'catheter activation on the strip after the answer');
    assert.match(await page.locator('[data-ep-origin]').textContent(), /örnekleme sınırı/, 'sampling limit explained');
    // Handbook 3.2 four-catheter reading: LRA on the strip, the bar chart drawn and the six-rule card with the example's rule marked.
    assert.ok((await page.evaluate(() => window.epsLab.panel.getRecording().channels)).includes('lra'), 'LRA channel on the strip');
    assert.equal(await page.locator('[data-ep-origin-catheter]').isVisible(), true, 'four-catheter card after the answer');
    assert.equal(await page.locator('[data-ep-origin-rule]').count(), 6, 'six rules');
    assert.equal(await page.locator('[data-ep-origin-rule][data-match]').getAttribute('data-ep-origin-rule'), 'hra-before-cs', 'RSPV: HRA before the CS');
    assert.ok(await page.locator('[data-ep-origin-map]').evaluate((c) => c.width > 0 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 0 && v > 150)), 'activation bars drawn');
    assert.match(await page.locator('[data-ep-origin-map]').getAttribute('aria-label'), /^HRA 0, LRA 30, His d 10/, 'bar chart: HRA earliest');
    await page.evaluate(() => window.epsLab.panel.origin.show('pac-la-high'));
    assert.equal(await page.locator('[data-ep-origin-catheter]').isHidden(), true, 'card held back until the answer');
    await page.locator('[data-ep-origin-answer="la-high"]').click();
    assert.equal(await page.locator('[data-ep-origin-rule][data-match]').getAttribute('data-ep-origin-rule'), 'cs-simultaneous', 'high LA: CS bipoles simultaneous');
    assert.equal(await page.evaluate(() => Boolean(document.querySelector('.ep-schematic [data-shape=la-high]'))), true, 'high LA marked on the schematic');
    await page.locator('[data-ep-practice-back]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.getActiveView()), 'ves', 'back to the localization tab');
    await page.locator('[data-ep-section=diagnosis]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.schematic.getOptions().origin), null, 'marker cleared on leaving the practice');
    // Coming back resumes the same task where it was left.
    await page.locator('[data-ep-section=svt]').click();
    await page.locator('[data-svt-practice]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.task.getCase()), 'pjrt', 'task resumed');
    assert.equal(await page.evaluate(() => window.epsLab.panel.task.isAnswered()), true);
    await page.evaluate(() => window.epsLab.setLang('en'));
    assert.match(await page.locator('[data-ep-task] summary').textContent(), /narrow QRS/i, 'task panel follows the language');
    await page.evaluate(() => window.epsLab.setLang('tr'));

    // AVNRT variants (Handbook 4.5): every strip measures AH and HA on the His channel; once
    // the evidence is open the four-column variant card classifies by AH against HA.
    await page.locator('[data-ep-section=diagnosis]').click();
    await chooseCase('avnrt-atypical');
    for (const [id, ah, ha] of [['avnrt-atyp-svt', 120, 260], ['avnrt-atyp-post', 285, 85], ['avnrt-atyp-slowslow', 220, 130]]) {
      await chooseClip(id);
      const m = await page.locator('.ep-measures').textContent();
      assert.ok(m.includes(`AH ${ah} ms`) && m.includes(`HA ${ha} ms`), `${id}: AH/HA measured from the His events (${m})`);
      assert.equal(await page.locator('.ep-compare-card').isHidden(), true, `${id}: variant card hidden before the evidence`);
    }
    await page.locator('[data-ep-evidence]').click();
    const variantCard = await page.locator('.ep-compare-card').textContent();
    assert.ok(/Slow-slow/.test(variantCard) && /posterior çıkış/.test(variantCard) && /common AVNRT/.test(variantCard), 'variant card rendered with the four forms');
    assert.match(await page.locator('.egm-text').textContent(), /4\.5D/, 'slow-slow evidence cites the handbook');
    await page.locator('[data-ep-evidence]').click();

    // Handbook strips (phase F20, ep-cases-dx.js) on existing cases: the His extrasystole in the manifest
    // pathway diagnosis, the para-Hisian RV apex strip, the infra-His VA jump and the two-for-one response.
    await page.locator('[data-ep-section=diagnosis]').click();
    await chooseCase('ap-left-manifest');
    await chooseClip('his-extrasystole');
    assert.match(await page.locator('.ep-measures').textContent(), /HV \(His ES\) 45 ms/, 'His extrasystole HV measured from the events');
    await page.locator('[data-ep-evidence]').click();
    assert.match(await page.locator('.egm-text').textContent(), /5\.1C/, 'His extrasystole evidence cites the handbook');
    await page.locator('[data-ep-evidence]').click();
    // Phase F47 (Handbook 6.8B, 6.8E, Figure 9c): bystander and pathway-to-pathway strips with the in-circuit card.
    await chooseClip('ap-lm-byst-avnrt');
    const bystMeasures = await page.locator('.ep-measures').textContent();
    assert.ok(/H-delta 25 ms/.test(bystMeasures) && /A-A \(narrow\) 380 ms/.test(bystMeasures), `bystander strip measured (${bystMeasures})`);
    assert.equal(await page.locator('.ep-compare-card').isHidden(), true, 'in-circuit card hidden before the evidence');
    await page.locator('[data-ep-evidence]').click();
    assert.match(await page.locator('.egm-text').textContent(), /6\.8B/, 'bystander evidence cites the handbook');
    assert.equal(await page.locator('.ep-compare-card th').count(), 4, 'antidromic, pathway-to-pathway and bystander columns');
    await chooseClip('ap-p2p');
    assert.match(await page.locator('.ep-measures').textContent(), /CS 1-2 → His A 50 ms/, 'eccentric A measured');
    assert.match(await page.locator('.egm-text').textContent(), /6\.8E/, 'pathway-to-pathway evidence');
    await page.locator('[data-ep-evidence]').click();
    // Phase F61 (Handbook 6.8A, Tracing 6.8a): pre-excited AF card, the book's 200 ms against ESC 2019's 250 ms.
    await chooseClip('af-preexcited');
    assert.equal(await page.locator('.ep-compare-card').isHidden(), true, 'pre-excited AF card hidden before the evidence');
    await page.locator('[data-ep-evidence]').click();
    assert.equal(await page.locator('.ep-compare-card tr').count(), 5, 'pre-excited AF card: header and four rows');
    assert.match(await page.locator('.ep-compare-card').textContent(), /200 ms'nin altında.*ESC 2019.*bütün kayıtta/s, 'pre-excited AF thresholds and whole-recording search');
    await page.locator('[data-ep-evidence]').click();
    await chooseCase('focal-at');
    await chooseClip('wct-rspv-at');
    assert.match(await page.locator('.ep-measures').textContent(), /CS 5-6 → CS 1-2 \(tachycardia\) 7 ms/, 'flat CS spread measured');
    await page.locator('[data-ep-evidence]').click();
    assert.equal(await page.locator('.ep-compare-card tr').count(), 6, 'Figure 9b five-step card');
    await page.locator('[data-ep-evidence]').click();
    await chooseCase('ap-left-manifest');
    await page.locator('[data-ep-section=maneuver]').click();
    await chooseCase('ap-parahisian');
    await chooseClip('ph-parahis-rva');
    assert.ok((await page.evaluate(() => window.epsLab.panel.getRecording().channels)).includes('rva'), 'RV apex channel on the strip');
    assert.match(await page.locator('.ep-measures').textContent(), /S-RVA \(RV\) 85 ms/, 'stimulus to RV apex measured');
    await chooseCase('avnrt-typical');
    await chooseClip('v-extra-infrahis');
    assert.match(await page.locator('.ep-measures').textContent(), /VH \(S2\) 160 ms/, 'VH after S2 measured from the retrograde His');
    assert.match(await page.locator('.ep-card').textContent(), /retrograd His/, 'v-extra card rendered');
    await chooseClip('two-for-one');
    assert.match(await page.locator('.ep-measures').textContent(), /A2H2' 320 ms/, 'second (slow pathway) response measured');
    // Slow pathway RF warning strips (phase F36, Handbook 8.3B) on the AVNRT treatment tab.
    await page.locator('[data-ep-section=treatment]').click();
    await chooseCase('avnrt-typical');
    assert.equal((await page.locator('[data-egm-scenario=junctional-av-block]').textContent()).trim(), 'İletilmeyen A', 'RF strip button label');
    await chooseClip('junctional-av-block');
    assert.match(await page.locator('.ep-measures').textContent(), /A-A \(sinus\) 800 ms/, 'non-conducted A strip measured');
    assert.match(await page.locator('.egm-text').textContent(), /düğümün kendisinin hasarını/, 'node injury warning shown');
    await chooseClip('rf-pac-mimic');
    assert.match(await page.locator('.ep-measures').textContent(), /A-V \(ectopy\) 145 ms/, 'ectopy A before V measured');
    assert.match(await page.locator('.ep-measures').textContent(), /V-A \(junctional\) 70 ms/, 'junctional V before A measured');
    // F57, Tracing 8.2a-ii: the AV node ablation response (junctional tachycardia, Wenckebach, block without escape, pacing).
    assert.equal((await page.locator('[data-egm-scenario=avj-ablation]').textContent()).trim(), 'AV düğüm ablasyonu yanıtı', 'AV node ablation strip button');
    await chooseClip('avj-ablation');
    assert.match(await page.locator('.ep-measures').textContent(), /AH \(Wenckebach 2\) 170 ms.*R-R \(block to pacing\) 1650 ms/, 'Wenckebach AH and the pause before pacing measured');
    // Onset and termination strips (phase F21, Handbook 6.1-6.2): the last-event caliper and the AT onset AH.
    await page.locator('[data-ep-section=diagnosis]').click();
    await chooseCase('avnrt-typical');
    assert.equal((await page.locator('[data-egm-scenario=avnrt-term-a]').textContent()).trim(), 'Sonlanma', 'strip button label from the clip text');
    await chooseClip('avnrt-term-a');
    assert.match(await page.locator('.ep-measures').textContent(), /V-A \(last\) 30 ms/, 'AVNRT termination: last-event caliper ends on the A');
    await page.locator('[data-ep-evidence]').click();
    assert.match(await page.locator('.egm-text').textContent(), /6\.2A/, 'termination evidence cites the handbook');
    await page.locator('[data-ep-evidence]').click();
    await chooseCase('focal-at');
    await chooseClip('at-term-v');
    assert.match(await page.locator('.ep-measures').textContent(), /A-V \(last\) 133 ms/, 'AT termination: last-event caliper ends on the V');
    await chooseClip('at-onset');
    assert.match(await page.locator('.ep-measures').textContent(), /AH \(P'\) 88 ms/, 'AT onset: AH of the first P\' measured');
    // Cycle length variation pair (phase F22, Handbook 6.3): paired HH / AA / HA calipers; the CS ostium AT
    // joins the CS ostium comparison and opens the five-way card with the evidence.
    assert.equal((await page.locator('[data-egm-scenario=at-csos]').textContent()).trim(), 'Siklus değişkenliği');
    await chooseClip('at-csos');
    const csosMeasures = await page.locator('.ep-measures').textContent();
    assert.match(csosMeasures, /HA 3 344 ms/, 'CS ostium AT: HA caliper');
    assert.match(csosMeasures, /HA 5 306 ms/, 'CS ostium AT: HA varies by 38 ms');
    assert.match(await page.locator('.ep-compare').textContent(), /beş mekanizma/, 'CS ostium comparison note on the strip');
    await page.locator('[data-ep-evidence]').click();
    assert.equal(await page.locator('.ep-compare-card th').count(), 6, 'five-way CS ostium card');
    assert.match(await page.locator('.egm-text').textContent(), /38 ms/);
    await page.locator('[data-ep-evidence]').click();
    // Tracing 3.2 (phase F31, Handbook 3.2B): AT at 560 ms, distal CS burst at 210 ms, 380 ms with Wenckebach.
    assert.equal((await page.locator('[data-egm-scenario=at-burst-accel]').textContent()).trim(), 'Burst ile hızlanma');
    await chooseClip('at-burst-accel');
    const accelMeasures = await page.locator('.ep-measures').textContent();
    assert.match(accelMeasures, /A-A \(önce\) 560 ms/, 'AT cycle before the burst');
    assert.match(accelMeasures, /S1-S1 210 ms/, 'burst cycle');
    assert.match(accelMeasures, /A-A \(sonra\) 380 ms/, 'accelerated AT');
    assert.match(accelMeasures, /AH 2 170 ms/, 'Wenckebach AH lengthening');
    // Tracing 8.4b-iii (phase F38, Handbook 8.4B): the focal AT treatment strip, ABL before A*, distal before proximal, RF acceleration.
    await page.locator('[data-ep-section=treatment]').click();
    await chooseCase('focal-at');
    assert.equal((await page.locator('[data-egm-scenario=at-rf-accel-term]').textContent()).trim(), 'RF: hızlanma, sonlanma', 'RF strip button label');
    await chooseClip('at-rf-accel-term');
    const rfMeasures = await page.locator('.ep-measures').textContent();
    assert.match(rfMeasures, /ABL d → A\* \(CS 1-2\) 18 ms/, 'ABL earlier than the distal CS reference');
    assert.match(rfMeasures, /ABL d → ABL p 8 ms/, 'distal bipole first');
    assert.match(rfMeasures, /A-A \(RF\) 290 ms/, 'acceleration during RF');
    assert.match(await page.locator('.egm-text').textContent(), /8\.4b-ii/, 'handbook tracing cited');
    await page.locator('[data-ep-section=diagnosis]').click();
    await chooseCase('ap-left-lateral');
    await chooseClip('avrt-cl-var');
    const avrtMeasures = await page.locator('.ep-measures').textContent();
    assert.match(avrtMeasures, /HH 2 430 ms · AA 2 430 ms · HA 2 170 ms/, 'AVRT: HH predicts the subsequent AA, HA fixed');
    // Bundle branch block pair (phase F23, Handbook 6.5): true VA from the QRS onset against the local CS VA.
    assert.equal((await page.locator('[data-egm-scenario=avrt-lbbb]').textContent()).trim(), 'Dal bloğu: sol');
    await chooseClip('avrt-lbbb');
    const lbbbMeasures = await page.locator('.ep-measures').textContent();
    assert.match(lbbbMeasures, /VA QRS \(LBBB\) 120 ms/, 'LBBB: true VA from the QRS onset');
    assert.match(lbbbMeasures, /VA CS 1-2 \(LBBB\) 30 ms/, 'LBBB: short local CS VA (the pitfall)');
    assert.match(lbbbMeasures, /RR 305 ms/, 'RR shortens once the LBBB is gone');
    await chooseClip('avrt-rbbb');
    assert.match(await page.locator('.ep-measures').textContent(), /RR \(RBBB\) 330 ms/, 'RBBB strip measured');
    await page.locator('[data-ep-evidence]').click();
    assert.match(await page.locator('.egm-text').textContent(), /6\.5C/, 'RBBB evidence cites the handbook');
    await page.locator('[data-ep-evidence]').click();
    // AVNRT with 2:1 block below the node (Handbook 6.4C): H-H = TCL, V-V = 2 x TCL.
    await chooseCase('avnrt-typical');
    await chooseClip('avnrt-2to1');
    const avnrt21 = await page.locator('.ep-measures').textContent();
    assert.match(avnrt21, /H-H 360 ms/, '2:1: H-H equals the TCL');
    assert.match(avnrt21, /V-V 720 ms/, '2:1: V-V is twice the TCL');
    await page.locator('[data-ep-evidence]').click();
    assert.match(await page.locator('.egm-text').textContent(), /flutter/, '2:1 evidence compares with 2:1 flutter');
    await page.locator('[data-ep-evidence]').click();

    // Advanced cases (phase D): the BBR diagnosis carries H before V on the
    // strip, and the fascicular VT entrainment clip lives in the Maneuvers tab.
    await page.locator('[data-ep-section=diagnosis]').click();
    await chooseCase('bbr-vt');
    await chooseClip('bbr-vt');
    const bbrMeasures = await page.locator('.ep-measures').textContent();
    assert.match(bbrMeasures, /HV \(VT\) 95 ms/, 'BBR VT HV measured from events');
    assert.match(bbrMeasures, /HV \(sinüs\) 85 ms/, 'WP3: sinus HV caliper on the same strip');
    await page.locator('[data-ep-evidence]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.schematic.getOptions().zone), 'right-bundle', 'right bundle zone revealed');
    // Handbook 7.4D (phase F30): six-criteria card, and the RV apical extrastimulus keeps the HV and varies the VH.
    assert.equal(await page.locator('.ep-compare-card tr').count(), 7, 'BBR six-criteria card');
    await page.locator('[data-ep-evidence]').click();
    assert.equal((await page.locator('[data-egm-scenario=bbr-perturb]').textContent()).trim(), 'RV ekstrastimulus');
    await chooseClip('bbr-perturb');
    const perturbMeasures = await page.locator('.ep-measures').textContent();
    assert.match(perturbMeasures, /HV \(önce\) 95 ms/, 'HV before the extrastimulus');
    assert.match(perturbMeasures, /HV \(sonra\) 95 ms/, 'HV constant after it');
    assert.match(perturbMeasures, /V\*H 245 ms/, 'V*H differs');
    assert.match(perturbMeasures, /VH \(önce\) 225 ms/, 'VH elsewhere');
    await chooseClip('bbr-induction');
    assert.match(await page.locator('.ep-measures').textContent(), /VH \(S2\) 230 ms/, 'induction: critical VH delay');
    await page.locator('[data-ep-section=maneuver]').click();
    await chooseCase('fascicular-vt');
    await chooseClip('fvt-entrain');
    assert.match(await page.locator('.ep-measures').textContent(), /P1-P1 \(pacing\) 310 ms/, 'entrainment P1 cycle measured');
    assert.match(await page.locator('.ep-card').textContent(), /eksitabl/i, 'entrain-rv card rendered');
    // Exit against entrance target (Handbook 7.4C) in the Treatment tab.
    await page.locator('[data-ep-section=treatment]').click();
    await chooseCase('fascicular-vt');
    await chooseClip('fvt-targets');
    assert.match(await page.locator('.ep-measures').textContent(), /P2 → QRS \(çıkış\) 25 ms/, 'exit P2 caliper');
    assert.match(await page.locator('.egm-text').textContent(), /moderatör bant/, 'exit/entrance text rendered');

    // PVI exercise: the Treatment tab of the AF case activates the 2D lesion map;
    // burning a full ring silences the vein, all four return sinus, reset restores AF.
    await page.locator('[data-ep-section=treatment]').click();
    await chooseCase('af-pvi');
    assert.equal(await page.locator('[data-ep-pvi]').isVisible(), true, 'PVI panel in the Treatment tab');
    assert.equal(await page.evaluate(() => window.epsLab.panel.pvi.map.isActive() && window.epsLab.panel.pvi.map.dotCount() === 40), true, '40 candidate dots over 4 veins');
    assert.equal(await page.evaluate(() => window.epsLab.panel.getRecording()?.lab), 'pvi', 'PVI strip on open');
    assert.equal(await page.evaluate(() => { const r = window.epsLab.panel.getRecording(); return r.events.pv.some((e) => e.type === 'PV'); }), true, 'PV potentials while conducting');
    await page.evaluate(() => { for (let i = 0; i < 10; i++) window.epsLab.panel.pvi.map.burn('lspv', i); });
    assert.equal(await page.evaluate(() => { const r = window.epsLab.panel.getRecording(); return r.events.pv.some((e) => e.type === 'PV'); }), false, 'entrance block: PV potentials gone');
    assert.match(await page.locator('[data-ep-pvi-veins]').textContent(), /10 \/ 10/, 'vein progress rendered');
    await page.evaluate(() => { for (const v of ['lipv', 'rspv', 'ripv']) for (let i = 0; i < 10; i++) window.epsLab.panel.pvi.map.burn(v, i); });
    assert.equal(await page.evaluate(() => window.epsLab.panel.getRecording().sinus), true, 'sinus after all four rings');
    await page.locator('[data-ep-pvi-action=reset]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.getRecording().sinus), false, 'reset restores AF');
    await page.locator('[data-ep-section=diagnosis]').click();
    // F55, Tracing 3.6: AF on the standard catheters in the AF case diagnosis (regular distal CS, chaotic HRA).
    await chooseClip('af-catheters');
    assert.match(await page.locator('.ep-measures').textContent(), /CS 1-2 A-A \(1\) 147 ms.*HRA A-A \(2\) 112 ms/);

    // PVI by hand: clicks on the map points and the keyboard ablate them.
    await page.locator('[data-ep-section=treatment]').click();
    await chooseCase('af-pvi');
    await page.locator('[data-ep-pvi-action=reset]').click();
    await page.locator('[data-pvi-dot="rspv:0"]').click();
    await page.locator('[data-pvi-dot="rspv:1"]').focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => window.epsLab.panel.pvi.map.burnedCount('rspv')), 2, 'mouse and keyboard ablate');
    assert.equal(await page.locator('[data-pvi-dot="rspv:0"]').getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('[data-ep-pvi]').textContent(), /Şemada/);
    assert.deepEqual(errors, []);
    console.log('PASS ep-labs-browser: atropine/Isuprel examples, atrial pacing laboratory with schematic routes after the answer, narrow QRS task (six mechanisms, reading order locks the answer), PAC/PVC source region and 12 leads, phase D cases, PVI on the 2D lesion map (mouse, keyboard, entrance block, sinus, reset)');
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
