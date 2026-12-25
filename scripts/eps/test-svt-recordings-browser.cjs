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
(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${process.env.APP_URL || 'http://127.0.0.1:5198'}/eps/#/svt`);
    await page.locator('[data-svt-example-list]').waitFor();
    const examples = await page.locator('[data-svt-example] option').evaluateAll((nodes) => nodes.map((n) => n.value));
    // Desktop: grouped side list, every example once, the select hidden; the chosen item is pressed.
    assert.deepEqual(await page.locator('[data-svt-example-item]').evaluateAll((nodes) => nodes.map((n) => n.dataset.svtExampleItem)), examples);
    assert.equal(await page.locator('[data-svt-example]').isVisible(), false);
    assert.equal(await page.locator('[data-svt-example-item][aria-pressed=true]').count(), 1);
    assert.equal(examples.length, 33);
    // Standard EPS strips have their own tab (#/stdeps); the maneuvers are links to the Maneuvers tab, the wide QRS
    // strips sit in the wide QRS tab and the AP ablation strips in the Treatment tab.
    for (const id of ['eps-baseline', 'eps-snrt', 'eps-sact', 'eps-block-intranodal', 'eps-block-intrahis', 'eps-block-infrahis', 'eps-gap-lbb']) assert.ok(!examples.includes(id), `${id} not in the SVT list`);
    for (const id of ['eps-ppi', 'eps-cppi', 'avnrt-typ-hispvc', 'ap-ll-hispvc', 'at-vop', 'wct-vt-vs-svt', 'wct-rspv-at', 'ap-map-retrograde']) assert.ok(!examples.includes(id), `${id} not in the SVT list`);
    assert.deepEqual(await page.locator('[data-svt-example-link]:visible').evaluateAll((nodes) => nodes.map((n) => n.dataset.svtExampleLink)),
      ['avnrt-typ-hispvc', 'avnrt-typ-vop', 'ap-ll-hispvc', 'ap-ips-cppi', 'ph-parahis-extranodal', 'ap-lm-uni-site1', 'at-vop', 'at-rf-accel-term', 'flutter-entrain-cti']);
    assert.match(await page.locator('[data-svt-example-link="ap-ips-cppi"]').textContent(), /^Manevralar: Düzeltilmiş PPI/);
    assert.match(await page.locator('[data-svt-example-link="ap-lm-uni-site1"]').textContent(), /^Tedavi: AP ablasyonu/);
    assert.ok(examples.includes('ap-decremental-av'), 'rate-dependent atrioventricular pathway (Handbook Tracing 5.8) in the worked recordings');
    assert.ok(examples.includes('ap-concealed-compare'), 'concealed versus manifest pathway in the worked recordings');
    assert.ok(examples.includes('ap-lm-antidromic'), 'antidromic AVRT in the worked recordings');
    for (const id of examples) {
      await page.locator(`[data-svt-example-item="${id}"]`).click();
      assert.equal(await page.locator('[data-svt-recordings]').getAttribute('data-recording'), id);
      assert.ok(await page.locator('[data-svt-strip]').evaluate((c) => c.width > 0 && c.height > 0));
      assert.ok(await page.locator('[data-svt-ladder]').evaluate((c) => c.width > 0 && c.height > 0));
      // Nine listed SVT candidates (sinus tachycardia and JET included); fascicular VT stays outside and hidden.
      assert.equal(await page.locator('[data-svt-mechanism][data-status=possible]').count(), 9);
      assert.equal(await page.locator('[data-svt-mechanism=fascVt]').isHidden(), true);
      assert.ok((await page.locator('[data-svt-interpretation]').textContent()).length > 20);
    }
    // Handbook 5.8A-B: the rate-dependent pathway strip carries the nomenclature and the Mahaim eponym note.
    await page.locator('[data-svt-example-item="ap-decremental-av"]').click();
    assert.match(await page.locator('[data-svt-interpretation]').textContent(), /fasikülo-ventriküler|fasciculoventricular/);
    // Handbook 2.6A-B (phase F61): the supernormality strip lists gap, preceding cycle and peeling back first.
    await page.locator('[data-svt-example-item="ep-supernormality"]').click();
    assert.match(await page.locator('[data-svt-interpretation]').textContent(), /(Süpernormal demeden önce|Before calling it supernormal).*(H1H2 410 ms|H1H2 is 410 ms).*(peeling back|Peeling back)/s);
    // Follow the impulse + standardized AV nodal schematic: steps of the mechanism and CN/RIE/LIE/FP/SP/H diagram.
    await page.locator('[data-svt-example-item="avnrt-typ-svt"]').click();
    const nodal = page.locator('[data-svt-recordings] [data-ep-nodal-schematic]');
    assert.equal(await nodal.isVisible(), true, 'standardized AVN schematic visible for AVNRT');
    assert.equal(await nodal.getAttribute('data-nodal-preset'), 'avnrt-sf');
    assert.match(await nodal.textContent(), /CN.*RIE.*LIE|LIE.*CN.*RIE/s);
    // AVNRT with bystander cNVP: A->H reset measurements + standardized cNVP diagram & NV-ORT comparison toggle.
    await page.locator('[data-svt-example-item="avnrt-bystander-cnvp"]').click();
    assert.equal(await nodal.getAttribute('data-nodal-preset'), 'avnrt-bystander-cnvp');
    assert.match(await page.locator('[data-svt-measures]').textContent(), /TCL 360 ms.*PVC \(V-V\) 280 ms.*A-A \(reset\) 350 ms.*H-H \(PVC\) 360 ms.*H-H \(reset\) 340 ms/);
    await nodal.locator('[data-nodal-mode="nv-ort"]').click();
    assert.equal(await nodal.getAttribute('data-nodal-preset'), 'nv-ort');
    await nodal.locator('[data-nodal-mode="avnrt-bystander-cnvp"]').click();
    assert.equal(await nodal.getAttribute('data-nodal-preset'), 'avnrt-bystander-cnvp');
    await page.locator('[data-svt-example-item="avnrt-typ-svt"]').click();
    const impulse = page.locator('[data-svt-recordings] [data-impulse-view]');
    assert.ok(await impulse.isVisible());
    assert.match(await impulse.locator('[data-impulse-steps]').textContent(), /yavaş yoldan aşağı.*Hızlı yoldan yukarı|slow pathway.*fast pathway/s);
    await impulse.locator('[data-impulse-step="1"]').click();
    const stepT = Number((await impulse.locator('[data-impulse-caption]').textContent()).match(/t = (\d+)/)[1]);
    assert.match(await page.locator('[data-svt-inspect]').textContent(), new RegExp(`t = ${stepT} ms`));
    assert.equal(await impulse.locator('[data-impulse-step="1"]').getAttribute('aria-current'), 'true');
    assert.ok(await impulse.locator('.impulse-active').count() >= 1, 'a conduction route is drawn at the step');
    await impulse.locator('[data-impulse-speed]').selectOption('1');
    await impulse.locator('[data-impulse-play]').click();
    await page.waitForTimeout(400);
    await impulse.locator('[data-impulse-play]').click();
    const played = Number((await page.locator('[data-svt-inspect]').textContent()).match(/t = (\d+)/)[1]);
    assert.ok(played !== stepT, 'playback moved the strip cursor');
    assert.match(await impulse.locator('[data-impulse-caption]').textContent(), new RegExp(`t = ${played} ms`));
    // A click on the strip moves the heart; the pathway shows for an accessory pathway circuit.
    await page.locator('[data-svt-example-item="ap-ll-svt"]').click();
    const box = await page.locator('[data-svt-strip]').boundingBox();
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
    const clicked = Number((await page.locator('[data-svt-inspect]').textContent()).match(/t = (\d+)/)[1]);
    assert.match(await impulse.locator('[data-impulse-caption]').textContent(), new RegExp(`t = ${clicked} ms`));
    assert.notEqual(await impulse.locator('.impulse-route-ap').getAttribute('points'), '');
    await page.locator('[data-svt-example-item="flutter-svt"]').click();
    await impulse.locator('[data-impulse-step="0"]').click();
    assert.equal(await impulse.locator('.impulse-flutter-head').count(), 1);
    await page.locator('[data-svt-display=impulse]').click();
    assert.equal(await impulse.isVisible(), false);
    await page.locator('[data-svt-display=impulse]').click();
    await page.locator('[data-svt-example-item="at-microreentry-block"]').click();
    assert.match(await page.locator('[data-svt-measures]').textContent(), /A–A post 300 ms.*V–V post 600 ms.*Fragment span 270 ms/);
    assert.match(await page.locator('[data-svt-localization-source]').getAttribute('href'), /aer.2019.17.2/);
    await page.locator('[data-svt-example-item="at-atrial-entrainment"]').click();
    assert.match(await page.locator('[data-svt-measures]').textContent(), /TCL 300 ms.*PCL 240 ms.*PPI 320 ms.*PPI−TCL 20 ms/);
    const atGuide = page.locator('[data-svt] [data-at-markowitz]');
    await atGuide.locator('summary').click();
    assert.equal(await atGuide.locator('[data-at-step]').count(), 4);
    assert.match(await atGuide.textContent(), /OPAL.*CARTO.*※.*NCC.*pseudo-blok/s);
    for (const id of ['avrt-left-anterolateral', 'avrt-left-posterolateral']) {
      await page.locator(`[data-svt-example-item="${id}"]`).click();
      assert.match(await page.locator('[data-svt-measures]').textContent(), /TCL 400 ms.*VA local 85 ms/);
      assert.match(await page.locator('[data-svt-interpretation]').textContent(), /Boston/);
    }
    // Handbook 5.3: retrograde V extrastimulus by location; S-A to the earliest A unchanged over a pathway, longer over the node.
    for (const [id, re] of [['vex-left-lateral', /S1S2 340 ms.*Delta S-A His 0 ms.*Delta S-A earliest 0 ms/], ['vex-inferior-paraseptal', /Delta S-A His 30 ms.*Delta S-A earliest 0 ms/],
      ['vex-superior-paraseptal', /S-A His S1 90 ms.*S-A His S2 90 ms/], ['vex-nodal', /Delta S-A His 60 ms.*Delta S-A earliest 60 ms/]]) {
      await page.locator(`[data-svt-example-item="${id}"]`).click();
      assert.match(await page.locator('[data-svt-measures]').textContent(), re, id);
      assert.equal(await page.locator('[data-svt-localization-source]').isVisible(), false, `${id}: handbook cited in the note, no article link`);
    }
    await page.locator('[data-svt-example-item="vex-right-lateral"]').click();
    assert.match(await page.locator('[data-svt-interpretation]').textContent(), /kateterlerin yerinden oynamadığı.*Trase 5.3b/);
    await page.locator('[data-svt-example-item="avnrt-ector-induction"]').click();
    assert.match(await page.locator('[data-svt-measures]').textContent(), /AH FP 90 ms.*AH SP 240 ms.*TCL 320 ms/);
    assert.equal(await page.locator('[data-svt-induction-stages] li').count(), 3);
    assert.match(await page.locator('[data-svt-signal-legend]').textContent(), /S: pacing.*RAA/);
    assert.match(await page.locator('[data-svt-localization-source]').getAttribute('href'), /ytaa129/);
    // A link opens the maneuver in the Maneuvers tab (one place for the maneuvers), then back to the list.
    await page.locator('[data-svt-example-link="ap-ips-cppi"]').click();
    assert.equal(await page.locator('[data-ep-section=maneuver]').getAttribute('aria-selected'), 'true', 'link opens the Maneuvers tab');
    assert.equal(await page.evaluate(() => window.epsLab.panel.getScenario()), 'ap-ips-cppi');
    assert.match(await page.locator('.ep-lesson .ep-measures').textContent(), /TCL 380 ms.*PPI 530 ms.*AH tachy 260 ms.*AH return 340 ms/);
    assert.match(await page.evaluate(() => location.hash), /#\/maneuver/);
    await page.locator('[data-ep-section=svt]').click();
    await page.locator('[data-svt-example-list]').waitFor();
    await page.locator('[data-svt-example-item="avrt-right-lateral"]').click();
    const channelLabel = await page.locator('[data-svt-strip]').getAttribute('aria-label');
    assert.match(channelLabel, /halo-56/);
    assert.match(channelLabel, /abl-d/);
    assert.match(await page.locator('[data-svt-measures]').textContent(), /VA local 85 ms/);
    assert.equal(await page.locator('[data-svt-localization-source]').isVisible(), true);
    await page.locator('[data-svt-example-item="avnrt-typ-svt"]').click();
    assert.match(await page.locator('[data-svt-measures]').textContent(), /TCL 360 ms.*VA 30 ms/);
    // Reading order (Handbook 9.1, phase F35): seven steps, only the open one can be answered, a wrong answer
    // gets the reason and keeps the step, the interpretation stays hidden until the last step, then the
    // transitions are named.
    const rec = page.locator('[data-svt-recordings]');
    await page.locator('[data-svt-example-item="avnrt-jump-echo"]').click();
    assert.equal(await rec.locator('[data-reading-stepper]').isHidden(), true, 'reading order off by default');
    await page.locator('[data-svt-reading]').click();
    assert.equal(await page.locator('[data-svt-reading]').getAttribute('aria-pressed'), 'true');
    assert.equal(await rec.locator('[data-reading-stepper]').isVisible(), true);
    assert.equal(await rec.locator('[data-reading-step]').count(), 7);
    assert.equal(await rec.locator('[data-reading-step][data-state=locked]').count(), 6, 'only the surface ECG step is open');
    assert.equal(await page.locator('[data-svt-interpretation]').isHidden(), true, 'interpretation hidden while reading');
    assert.equal(await rec.locator('[data-impulse-view]').isHidden(), true, 'impulse steps hidden while reading');
    await rec.locator('[data-reading-answer]').selectOption('wide');
    await rec.locator('[data-reading-check]').click();
    assert.equal(await rec.locator('[data-reading-feedback]').getAttribute('data-grade'), 'incorrect');
    assert.match(await rec.locator('[data-reading-feedback]').textContent(), /Geniş QRS için.*QRS dar/, 'wrong answer gets the reason');
    assert.equal(await rec.locator('[data-reading-step][data-state=locked]').count(), 6, 'a wrong answer opens nothing');
    assert.deepEqual(await rec.locator('[data-reading-answer] option').evaluateAll((o) => o.map((x) => x.value)), ['', 'narrow', 'wide', 'preexcited'], 'only the open step is offered');
    await walkReading(rec);
    assert.equal(await rec.locator('[data-reading-step][data-state=done]').count(), 7);
    assert.match(await rec.locator('[data-reading-feedback]').textContent(), /vuru 3.*vuru 4/, 'the transitions are named');
    assert.equal(await page.locator('[data-svt-interpretation]').isVisible(), true, 'interpretation after the reading');
    assert.equal(await rec.locator('[data-impulse-view]').isVisible(), true, 'impulse steps after the reading');
    // A new example starts the reading again.
    await page.locator('[data-svt-example-item="ap-ll-svt"]').click();
    assert.equal(await rec.locator('[data-reading-step][data-state=current]').getAttribute('data-reading-step'), 'surface');
    assert.equal(await page.locator('[data-svt-interpretation]').isHidden(), true);
    await page.locator('[data-svt-reading]').click();
    assert.equal(await page.locator('[data-svt-interpretation]').isVisible(), true, 'reading off: interpretation back');
    await page.locator('[data-svt-example-item="avnrt-typ-svt"]').click();
    // Handbook 6.1 (phase F21): the onset group; no AH prolongation with a different first P' leaves AT and flutter.
    await page.locator('[data-svt-option="onset:noAhJump"]').click();
    assert.equal(await page.locator('[data-svt-mechanism="avnrtTyp"]').getAttribute('data-status'), 'excluded', 'onset without AH jump excludes AVNRT');
    assert.equal(await page.locator('[data-svt-mechanism="at"]').getAttribute('data-status'), 'favored', 'onset without AH jump favors AT');
    await page.locator('[data-svt-option="onset:noAhJump"]').click();
    // Handbook 6.4C-E (phase F26): V > A brings JET forward and reports no conflict.
    await page.locator('[data-svt-option="av:vMoreA"]').click();
    assert.equal(await page.locator('[data-svt-mechanism="jet"]').getAttribute('data-status'), 'favored', 'V > A favors JET');
    assert.equal(await page.locator('[data-svt-mechanism="avnrtTyp"]').getAttribute('data-status'), 'possible', 'V > A keeps AVNRT possible (extremely rare)');
    assert.equal(await page.locator('[data-svt-mechanism="avrt"]').getAttribute('data-status'), 'excluded', 'V > A excludes AVRT');
    assert.doesNotMatch(await page.locator('[data-svt-verdict]').textContent(), /çelişiyor|contradict/, 'no conflict verdict');
    await page.locator('[data-svt-option="av:vMoreA"]').click();
    // Handbook 6.5 (phase F23): a slight VA rise with bundle branch block still favors AVRT and removes AVNRT.
    await page.locator('[data-svt-option="bbb:vaSlight"]').click();
    assert.equal(await page.locator('[data-svt-mechanism="avrt"]').getAttribute('data-status'), 'favored', 'slight VA rise favors AVRT');
    assert.equal(await page.locator('[data-svt-mechanism="avnrtTyp"]').getAttribute('data-status'), 'excluded', 'slight VA rise excludes AVNRT');
    await page.locator('[data-svt-option="bbb:vaSlight"]').click();
    await page.locator('[data-svt-option="va:lt70"]').click();
    await page.locator('[data-svt-example-item="at-svt"]').click();
    assert.equal(await page.locator('[data-svt-option="va:lt70"]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-svt-display=ladder]').click();
    assert.equal(await page.locator('[data-svt-ladder]').isHidden(), true);
    await page.locator('[data-svt-display=ladder]').click();
    const stripBox = await page.locator('[data-svt-strip]').boundingBox();
    await page.mouse.click(stripBox.x + stripBox.width * 0.4, stripBox.y + stripBox.height * 0.4);
    assert.match(await page.locator('[data-svt-inspect]').textContent(), /^t = \d+ ms/);
    await page.locator('[data-svt-caliper]').click();
    assert.equal(await page.locator('[data-svt-caliper]').getAttribute('aria-pressed'), 'true');
    await page.mouse.click(stripBox.x + stripBox.width * 0.3, stripBox.y + stripBox.height * 0.5);
    await page.mouse.click(stripBox.x + stripBox.width * 0.7, stripBox.y + stripBox.height * 0.5);
    assert.match(await page.locator('[data-svt-inspect]').textContent(), /Kaliper: \d+ ms · \d+ \/dk/);
    await page.locator('[data-svt-caliper]').click();
    assert.equal(await page.locator('[data-svt-caliper]').getAttribute('aria-pressed'), 'false');
    await page.evaluate(() => window.epsLab.setLang('en'));
    assert.match(await page.locator('[data-svt-recordings] h4').textContent(), /Worked recordings/);
    assert.match(await atGuide.textContent(), /bidirectional conduction block.*pseudoblock/s);
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.locator('[data-svt-example-list]').isVisible(), false, 'phone: no side list');
    assert.equal(await page.locator('[data-svt-example]').isVisible(), true, 'phone: compact picker');
    await page.waitForTimeout(250);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    assert.ok(await page.locator('[data-svt-strip]').evaluate((c) => c.getBoundingClientRect().width >= 720 && c.width > 0));
    await page.setViewportSize({ width: 1400, height: 1000 });
    await page.waitForTimeout(250);
    await page.screenshot({ path: '/tmp/svt-recordings.png' });
    await page.locator('[data-ep-section=basics]').click();
    await page.locator('[data-basics-block=mobitz1-infra]').click();
    assert.match(await page.locator('[data-basics-card=block]').textContent(), /HV lengthens.*permanent pacing/);
    await page.locator('[data-ep-section=treatment]').click();
    // Treatment uses the grouped list on a wide screen: a case opens from its first recording or its laboratory entry.
    await page.locator('[data-ep-lesson-case="at-parahisian"]').first().click();
    assert.equal(await page.locator('[data-at-markowitz]:visible').count(), 1);
    await page.locator('[data-ep-lesson-lab="ap-left-manifest"]').click();
    assert.equal(await page.locator('[data-ap-ablation]').evaluate((d) => d.open), true, 'the laboratory entry unfolds the AP ablation panel');
    for (const id of ['ap-map-antegrade', 'ap-map-potential', 'ap-map-retrograde']) {
      await page.locator(`[data-ap-recording="${id}"]`).click();
      assert.ok((await page.locator('[data-ap-ablation]').textContent()).includes('Prystowsky'));
      assert.ok((await page.locator('canvas.egm-canvas').first().getAttribute('aria-label')).includes('AP'));
    }
    // Site ranking (phase F39, Handbook 8.5C-D): open a site, rank wrongly, read the deciding features, then RF during ORT.
    await page.locator('[data-ap-site="ap-site-ante-b"]').click();
    assert.ok((await page.locator('canvas.egm-canvas').first().getAttribute('aria-label')).includes('Site B'));
    assert.match(await page.locator('.ep-measures').textContent(), /delta → Map V 30 ms/);
    for (const [id, v] of [['ap-site-ante-a', '1'], ['ap-site-ante-b', '2'], ['ap-site-ante-c', '3']]) await page.locator(`[data-ap-rank="${id}"]`).selectOption(v);
    await page.locator('[data-ap-rank-check="ante"]').click();
    assert.match(await page.locator('[data-ap-rank-feedback="ante"]').textContent(), /Site C/);
    assert.equal(await page.locator('[data-ap-recording="ap-ps-rf-ort"]').isVisible(), false, 'RF result waits for the check');
    await page.locator('[data-ap-rank="ap-site-ps-a"]').selectOption('1');
    await page.locator('[data-ap-rank="ap-site-ps-b"]').selectOption('2');
    await page.locator('[data-ap-rank-check="ps"]').click();
    await page.locator('[data-ap-recording="ap-ps-rf-ort"]').click();
    assert.match(await page.locator('[data-ap-ablation]').textContent(), /700 ms/);
    // Two left pathways on the manifest case's treatment tab (Tracings 8.5c-iv/v, ep-cases-dx2.js).
    await page.locator('[data-ep-lesson-item=ap-two-path-rf1]').click();
    assert.match(await page.locator('.ep-measures').textContent(), /S–V DCS \(after\) 222 ms/);
    await page.locator('[data-ep-lesson-item=ap-two-path-rf2]').click();
    assert.match(await page.locator('.ep-measures').textContent(), /delta → Map V -20 ms/);
    await page.locator('[data-ep-lesson-lab="af-pvi"]').click();

    await page.locator('[data-ep-pvi-energy] summary').click();
    assert.match(await page.locator('[data-ep-pvi-energy]').textContent(), /irreversible electroporation.*does not mean zero risk/);
    await page.evaluate(() => window.epsLab.setLang('tr'));
    assert.match(await page.locator('[data-ep-pvi-energy]').textContent(), /geri dönüşümsüz elektroporasyon/);
    await page.locator('[data-ep-section=svt]').click();
    // Wide QRS algorithm tab (phase F45, handbook Figure 9c): footnote effects in the page.
    await page.setViewportSize({ width: 1400, height: 1000 });
    await page.goto(`${process.env.APP_URL || 'http://127.0.0.1:5198'}/eps/#/wct`);
    await page.locator('[data-wct]').waitFor();
    assert.equal(await page.locator('[data-ep-section=wct]').getAttribute('aria-selected'), 'true', 'wide QRS tab selected from #/wct');
    assert.equal(await page.locator('[data-svt]').isHidden(), true, 'SVT algorithm hidden');
    assert.equal(await page.locator('[data-wct-mechanism]').count(), 10);
    // The wide QRS worked recordings live in this tab (moved from the SVT list).
    assert.deepEqual(await page.locator('[data-wctrec-example-item]').evaluateAll((nodes) => nodes.map((n) => n.dataset.wctrecExampleItem)),
      ['wct-vt-vs-svt', 'scar-vt-entrain', 'wct-vt-va-overdrive', 'wct-rspv-at', 'ap-lm-byst-avnrt', 'ap-p2p']);
    // Handbook Figure 9b and 6.8B/E: the catalog strips show their evidence text.
    await page.locator('[data-wctrec-example-item="wct-rspv-at"]').click();
    assert.match(await page.locator('[data-wctrec-interpretation]').textContent(), /sağ üst pulmoner ven|right upper pulmonary vein/);
    await page.locator('[data-wctrec-example-item="ap-lm-byst-avnrt"]').click();
    assert.match(await page.locator('[data-wctrec-interpretation]').textContent(), /seyirci|bystander/);
    await page.locator('[data-wctrec-example-item="ap-p2p"]').click();
    assert.match(await page.locator('[data-wctrec-interpretation]').textContent(), /6\.8E/);
    // Handbook 7.3A: VT with 1:1 VA dissociated by HRA pacing, sourced to the handbook (no external link).
    await page.locator('[data-wctrec-example-item="wct-vt-va-overdrive"]').click();
    assert.match(await page.locator('[data-wctrec-interpretation]').textContent(), /1:1 VA ise VT'yi dışlamaz|1:1 VA does not exclude VT/);
    const vtVaSource = page.locator('[data-wctrec-localization-source]');
    assert.match(await vtVaSource.textContent(), /Handbook of cardiac electrophysiology, 7\.3A/);
    assert.equal(await vtVaSource.getAttribute('href'), null);
    await page.locator('[data-wctrec-example-item="wct-vt-vs-svt"]').click();
    assert.match(await vtVaSource.getAttribute('href'), /doi\.org/);
    await page.locator('[data-wct-option="av:oneToOne"]').click();
    await page.locator('[data-wct-option="activation:concentric"]').click();
    assert.equal(await page.locator('[data-wct-mechanism=vt]').getAttribute('data-status'), 'possible', '1:1 concentric VA keeps VT');
    await page.locator('[data-wct-option="av:aMoreV"]').click();
    assert.equal(await page.locator('[data-wct-mechanism=antidromic]').getAttribute('data-status'), 'excluded', '** impossible with AV dissociation');
    assert.equal(await page.locator('[data-wct-mechanism=atByst]').getAttribute('data-status'), 'favored', '* very likely with AV dissociation');
    await page.locator('[data-wct-option="av:vMoreA"]').click();
    assert.equal(await page.locator('[data-wct-mechanism=vt]').getAttribute('data-status'), 'certain', '† certain with VA dissociation');
    assert.match(await page.locator('[data-wct-verdict]').textContent(), /VT kesin/);
    await page.locator('[data-wct-reset]').click();
    assert.equal(await page.locator('[data-wct-mechanism][data-status=possible]').count(), 10);
    await page.locator('[data-ep-section=svt]').click();
    assert.match(page.url(), /#\/svt$/);
    assert.equal(await page.locator('[data-wct]').isHidden(), true);
    // Temel EPS tab: last of the foundations; the tachycardia work-up opens with the one Maneuvers section, then the SVT algorithm.
    const navTabs = await page.locator('[data-ep-section]').evaluateAll((n) => n.map((b) => b.dataset.epSection));
    assert.deepEqual(navTabs.slice(navTabs.indexOf('stdeps'), navTabs.indexOf('stdeps') + 3), ['stdeps', 'maneuver', 'svt']);
    assert.equal(await page.locator('[data-svt-example-list] .svt-example-group', { hasText: /^Manevralar$|^Maneuvers$/ }).count(), 0, 'one Maneuvers heading');
    assert.equal(await page.locator('[data-ep-group=foundations] [data-ep-section=stdeps]').count(), 1);
    await page.locator('[data-ep-section=stdeps]').click();
    assert.match(page.url(), /#\/stdeps$/);
    assert.equal(await page.locator('[data-svt]').isHidden(), true, 'SVT algorithm hidden');
    const std = page.locator('[data-std-eps]');
    assert.equal(await std.isVisible(), true);
    assert.deepEqual(await page.locator('[data-stdeps-example-item]').evaluateAll((n) => n.map((b) => b.dataset.stdepsExampleItem)),
      ['eps-baseline', 'eps-snrt', 'eps-sact', 'eps-block-intranodal', 'eps-block-intrahis', 'eps-block-infrahis', 'eps-gap-lbb']);
    assert.ok(await page.locator('[data-stdeps-strip]').evaluate((c) => c.width > 0 && c.height > 0));
    await page.locator('[data-stdeps-example-item="eps-baseline"]').click();
    assert.match(await page.locator('[data-stdeps-measures]').textContent(), /PA 35 ms.*AH 80 ms.*HV 45 ms.*PR 160 ms/);
    await page.locator('[data-stdeps-example-item="eps-snrt"]').click();
    assert.match(await page.locator('[data-stdeps-measures]').textContent(), /SNRT 1200 ms.*cSNRT 400 ms/);
    // Handbook 2.2B, Tracing 2.2b: no reset at A1A2 756 (sum 2 x A1A1), reset at 592 (A2A3 1040), SACT 75 ms.
    await page.locator('[data-stdeps-example-item="eps-sact"]').click();
    assert.match(await page.locator('[data-stdeps-measures]').textContent(), /A1A1 890 ms.*A2A3 \(ii\) 1040 ms.*A1A3 \(i\) 1780 ms.*A1A3 \(ii\) 1632 ms.*2 × SACT 150 ms/);
    // F41, Handbook Tracing 2.6a: the gap strip pair reads S1S2 280 / H1H2 325 and S1S2 260 / H1H2 351 from its events.
    await page.locator('[data-stdeps-example-item="eps-gap-lbb"]').click();
    assert.match(await page.locator('[data-stdeps-measures]').textContent(), /S1S2 \(i\) 280 ms.*H1H2 \(i\) 325 ms.*S1S2 \(ii\) 260 ms.*H1H2 \(ii\) 351 ms.*ΔH1H2 26 ms/);
    assert.match(await page.locator('[data-std-eps] .amap-note').last().textContent(), /SVT algoritması/);
    await page.goto(`${process.env.APP_URL || 'http://127.0.0.1:5198'}/eps/#/stdeps`);
    await page.locator('[data-stdeps-example-list]').waitFor();
    assert.equal(await page.locator('[data-ep-section=stdeps]').getAttribute('aria-selected'), 'true', '#/stdeps opens the tab');
    assert.deepEqual(errors, []);
    console.log('PASS EPS recordings browser: 32 SVT examples with links to the Maneuvers and Treatment tabs, 6 wide QRS examples in their tab, and 7 Temel EPS examples (own tab #/stdeps) (F47 RSPV AT, bystander and pathway-to-pathway strips), reading order (7 locked steps, reason on a wrong answer, interpretation after the last step, transitions named), V extrastimulus S1/S2 S-A by location, follow the impulse (steps, strip cursor sync both ways, playback, pathway, flutter ring, toggle) (antidromic AVRT, concealed versus manifest pathway, AV block levels, WCT and scar VT, Mahaim, supernormality), Ector induction and signal definitions, AP site ranking with RF during ORT and the two-pathway strips, PA/AH/HV, SNRT/cSNRT, SACT (Tracing 2.2b), PPI/cPPI, gap strip pair (Tracing 2.6a), localization channels, rendering, findings preservation, toggles, translation, mobile resize, infra-His warning, PFA text, wide QRS algorithm tab (Fig 9c footnotes)');
  } finally { await browser.close(); }
})().catch((error) => { console.error(error); process.exitCode = 1; });
