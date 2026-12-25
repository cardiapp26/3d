/**
 * EP lessons in the browser: the address opens a tab, the strip column sits
 * beside the side column and fills the screen, the neutral diagnosis keeps
 * the schematic zone hidden until "Show evidence", a delivered maneuver
 * replaces the clip, the treatment zone shows on the schematic, the
 * full-screen strip opens and closes, and the tab is written back to the
 * address.
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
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
    await page.goto(`${APP}/#/diagnosis`);
    await page.waitForSelector('.ep-lesson');
    assert.equal(await page.evaluate(() => window.epsLab.panel.getActiveView()), 'diagnosis', 'hash opens the tab');
    assert.equal(await page.locator('[data-ep-live]').isHidden(), true, 'live laboratory hidden');

    // Layout: strip column left and tall, side column right, no page scroll.
    const layout = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return { strip: r('.ep-strip'), side: r('.ep-side'), canvas: r('.egm-canvas'), scroll: document.documentElement.scrollHeight };
    });
    assert.ok(layout.side.left >= layout.strip.right, 'side column beside the strip');
    // The section menu takes a left column (ep-section-nav.js), so the strip is narrower than the window.
    assert.ok(layout.canvas.height >= 450 && layout.canvas.width >= 780, `strip fills the screen ${JSON.stringify(layout.canvas)}`);
    assert.ok(layout.scroll <= 900, 'no page scroll on desktop');

    // Neutral diagnosis: no zone or nodal diagram until the evidence is open.
    assert.equal(await page.locator('.ep-schematic .sch-zone').count(), 0, 'zone hidden while neutral');
    assert.equal(await page.locator('.ep-side [data-ep-nodal-schematic]').isVisible(), false, 'nodal schematic hidden while neutral');
    assert.match(await page.locator('.egm-title').textContent(), /mekanizma gizli/);
    await page.locator('[data-ep-evidence]').click();
    assert.equal(await page.locator('.ep-schematic .sch-zone').count(), 1, 'evidence reveals the zone');
    assert.equal(await page.locator('.ep-side [data-ep-nodal-schematic]').isVisible(), true, 'evidence reveals the standardized AV nodal schematic');
    assert.equal(await page.locator('.ep-side [data-ep-nodal-schematic]').getAttribute('data-nodal-preset'), 'avnrt-sf');
    assert.match(await page.locator('.ep-schematic-legend').textContent(), /Koch/);

    // Ladder diagram: locked while neutral, then a strip under the recording with its conduction lines.
    const ladderBtn = page.locator('[data-ep-ladder]');
    await page.locator('[data-ep-evidence]').click();   // back to the neutral view
    assert.equal(await ladderBtn.isDisabled(), true, 'ladder locked in the neutral diagnosis');
    // The impulse heart names the mechanism too: hidden while neutral, beside the strip once open.
    const heart = page.locator('.ep-side [data-impulse-view]');
    assert.equal(await page.locator('[data-ep-impulse]').isDisabled(), true, 'impulse locked in the neutral diagnosis');
    assert.equal(await heart.isVisible(), false);
    await page.locator('[data-ep-evidence]').click();
    assert.equal(await heart.isVisible(), true, 'impulse heart once the reading is open');
    assert.match(await heart.locator('[data-impulse-steps]').textContent(), /yavaş yoldan aşağı/);
    await heart.locator('[data-impulse-step="2"]').click();
    const hT = (await heart.locator('[data-impulse-caption]').textContent()).match(/t = (\d+)/)[1];
    assert.match(await page.locator('.ep-strip .ep-inspect').textContent(), new RegExp(`t = ${hT} ms`), 'step moves the strip cursor');
    assert.ok(await page.evaluate(() => document.scrollingElement.scrollTop === 0), 'no page scroll from the heart');
    // Space plays and pauses the heart whatever button was clicked last, also in full screen (not Close).
    const heartPlay = heart.locator('[data-impulse-play]');
    await page.locator('[data-ep-evidence]').focus();
    await page.keyboard.press('Space');
    assert.equal(await heartPlay.getAttribute('aria-pressed'), 'true', 'Space plays the impulse heart');
    assert.equal(await heart.isVisible(), true, 'Space did not press the focused evidence button');
    await page.keyboard.press('Space');
    assert.equal(await heartPlay.getAttribute('aria-pressed'), 'false', 'Space pauses it');
    await page.locator('.ep-strip button', { hasText: 'Tam ekran' }).click();
    const fsOpen = () => page.locator('.ep-fullscreen:visible').count();
    assert.equal(await fsOpen(), 1, 'full-screen strip open');
    await page.keyboard.press('Space');
    assert.equal(await heartPlay.getAttribute('aria-pressed'), 'true', 'Space plays in full screen');
    assert.equal(await fsOpen(), 1, 'Space does not close the full-screen strip');
    await page.keyboard.press('Space');
    await page.keyboard.press('Escape');
    assert.equal(await fsOpen(), 0, 'Escape closes it');
    await ladderBtn.click();
    assert.equal(await page.locator('[data-ep-ladder-canvas]').isVisible(), true, 'ladder under the strip once the reading is open');
    const lb = await page.locator('[data-ep-ladder-canvas]').boundingBox(), sb = await page.locator('.egm-canvas').boundingBox();
    assert.ok(lb.y >= sb.y + sb.height - 1 && Math.abs(lb.width - sb.width) < 2, 'same width, below the strip');
    assert.ok(await page.locator('[data-ep-ladder-canvas]').evaluate((c) => c.width > 0 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 0 && v > 200)), 'ladder lines drawn');

    // Maneuvers: deliver the His-refractory PVC from the simulator.
    await page.locator('[data-ep-section=maneuver]').click();
    assert.equal(await page.evaluate(() => location.hash), '#/maneuver', 'tab written to the address');
    await page.locator('[data-ep-sim-action=deliver]').click();
    assert.ok(await page.evaluate(() => Boolean(window.epsLab.panel.getView().sim)), 'delivered maneuver on the strip');
    assert.equal(await page.locator('[data-ep-lesson-item][aria-pressed=true]').count(), 0, 'no clip pressed while the delivery is shown');
    // AVNRT overdrive with lower common pathway block (Handbook 6.4D): the ventricle is dissociated, A-A = TCL, not PCL.
    assert.equal(await page.locator('[data-ep-sim-control=variant]').isVisible(), false, 'variant only for V overdrive');
    await page.locator('[data-ep-sim-control=maneuver]').selectOption('v-overdrive');
    await page.locator('[data-ep-sim-control=variant]').selectOption('lcp-block');
    await page.locator('[data-ep-sim-action=deliver]').click();
    const vod = await page.evaluate(() => { const r = window.epsLab.panel.getRecording(); return { reason: r.reason, pcl: r.choices.pcl }; });
    assert.equal(vod.reason, 'vDissociated');
    assert.match(await page.locator('[data-ep-sim] .ep-sim-result').textContent(), new RegExp(`PCL ${vod.pcl} ms · A-A 360 ms`), 'A-A = TCL (360), not the PCL');
    assert.match(await page.locator('[data-ep-sim] .ep-sim-reason').textContent(), /AVRT/);
    // Differential ventricular pacing in sinus (Handbook 5.6): RV apex, RV base and LV beats, no site or cycle controls.
    await page.locator('[data-ep-sim-control=maneuver]').selectOption('diff-v-pace');
    assert.equal(await page.locator('[data-ep-sim-control=site]').isVisible(), false, 'all three sites on one strip');
    await page.locator('[data-ep-sim-action=deliver]').click();
    const dvp = await page.evaluate(() => { const r = window.epsLab.panel.getRecording(); return { maneuver: r.maneuver, reason: r.reason, sites: r.markers.length }; });
    assert.deepEqual([dvp.maneuver, dvp.sites], ['diff-v-pace', 3]);
    assert.match(await page.locator('[data-ep-sim] .ep-sim-reason').textContent(), /apeks|apex/);
    // PVC scan (Handbook 6.6C): coupling slider and LV site; the latest advancing RV apical PVC reports the PEI.
    await page.locator('[data-ep-sim-control=maneuver]').selectOption('pvc-scan');
    assert.equal(await page.locator('[data-ep-sim-control=coupling]').isVisible(), true, 'coupling slider for the scan');
    assert.equal(await page.locator('[data-ep-sim-control=timing]').isVisible(), false, 'no His timing slider for the scan');
    assert.deepEqual(await page.locator('[data-ep-sim-control=site] option').evaluateAll((os) => os.map((o) => o.value)), ['rv-apex', 'lv']);
    const scanTcl = Number(await page.locator('[data-ep-sim-control=coupling]').getAttribute('max')) + 10;
    await page.locator('[data-ep-sim-control=coupling]').fill(String(scanTcl - 120));
    await page.locator('[data-ep-sim-action=deliver]').click();
    const noAdv = await page.evaluate(() => { const r = window.epsLab.panel.getRecording(); return { maneuver: r.maneuver, caseId: r.caseId, reason: r.reason }; });
    assert.deepEqual(noAdv, { maneuver: 'pvc-scan', caseId: 'avnrt-typical', reason: 'scanNoAdvance' }, 'AVNRT: no advance at 120 ms prematurity');
    await page.locator('[data-ep-sim-control=coupling]').fill(String(scanTcl - 130));
    await page.locator('[data-ep-sim-action=deliver]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.getRecording().pei), 130, 'AVNRT: the A advances only beyond 120 ms');
    assert.match(await page.locator('[data-ep-sim] .ep-sim-result').textContent(), /PEI 130 ms/);
    assert.match(await page.locator('[data-ep-sim] .ep-sim-reason').textContent(), /120 ms/);
    // PAC during antidromic AVRT (Handbook 6.8D, phase F48): the manifest pathway case offers only its PAC; from the
    // ABL the septal A stays and the V advances; from the His region the septal A advances too (not diagnostic).
    await chooseCase('ap-left-manifest');
    assert.equal(await page.locator('[data-ep-sim]').isVisible(), true, 'simulator on the antidromic case');
    assert.deepEqual(await page.locator('[data-ep-sim-control=maneuver] option').evaluateAll((os) => os.map((o) => o.value)), ['pac-antidromic']);
    assert.deepEqual(await page.locator('[data-ep-sim-control=site] option').evaluateAll((os) => os.map((o) => o.value)), ['insertion', 'septal']);
    assert.equal(await page.locator('[data-ep-sim-control=variant]').isVisible(), true, 'antegrade limb choice');
    await page.locator('[data-ep-sim-action=deliver]').click();
    const antiPac = await page.evaluate(() => { const r = window.epsLab.panel.getRecording(); return [r.maneuver, r.result, r.reason]; });
    assert.deepEqual(antiPac, ['pac-antidromic', 'valid', 'pacSeptalFixed']);
    assert.match(await page.locator('[data-ep-sim] .ep-sim-result').textContent(), /(V ilerlemesi|V advance) 50 ms · (septal A ilerlemesi|septal A advance) 0 ms/);
    assert.match(await page.locator('[data-ep-sim] .ep-sim-reason').textContent(), /6\.8d-ii/);
    await page.locator('[data-ep-sim-control=site]').selectOption('septal');
    await page.locator('[data-ep-sim-control=timing]').fill('-30');
    await page.locator('[data-ep-sim-action=deliver]').click();
    assert.equal(await page.evaluate(() => window.epsLab.panel.getRecording().reason), 'pacSeptalAdvance', 'PAC near the node: not diagnostic');
    assert.equal(await page.locator('[data-ep-sim] .ep-sim-result').getAttribute('data-result'), 'insufficientEvidence');

    // Treatment: zone on the schematic for a left free wall pathway.
    await page.locator('[data-ep-section=treatment]').click();
    await chooseCase('ap-left-lateral');
    assert.equal(await page.locator('.ep-schematic .sch-zone').getAttribute('data-shape'), 'left-free-wall');
    assert.match(await page.locator('.ep-endpoint').textContent(), /\S/);

    // Ladder on the channels: on and remembered; the strip still draws.
    await page.locator('[data-ep-links]').click();
    assert.equal(await page.locator('[data-ep-links]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => localStorage.getItem('eps-strip-links')), '1');
    assert.equal(await page.evaluate(() => window.epsLab.panel.getView().links), true);
    await page.locator('[data-ep-links]').click();

    // Full-screen strip.
    await page.locator('[data-ep-fullscreen-open]').click();
    assert.equal(await page.locator('.ep-fullscreen').isVisible(), true, 'full-screen strip open');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.ep-fullscreen').isVisible(), false, 'Escape closes it');

    // Activation mapping tab: the colour map, the timeline and the reading follow the controls.
    await page.locator('[data-ep-section=mapping]').click();
    assert.equal(await page.evaluate(() => location.hash), '#/mapping');
    assert.equal(await page.locator('[data-amap]').isVisible(), true, 'mapping view shown');
    assert.equal(await page.locator('.ep-lesson').isHidden(), true);
    const red = () => page.evaluate(() => window.epsLab.panel.mapping.set({}).reading);
    assert.equal((await red()).redRegions, 1, 'focal map: one red region');
    await page.locator('[data-amap-scenario-item="slow-scar"]').click();
    assert.equal(await page.locator('[data-amap-verdict]').getAttribute('data-level'), 'impossible', 'Y > X verdict');
    assert.ok((await red()).redRegions > 1, 'misleading map across both atria');
    await page.locator('[data-amap-window]').selectOption('dePonti');
    assert.match(await page.locator('[data-amap-warn]').textContent(), /De Ponti/, 'no diastole for De Ponti');
    await page.locator('[data-amap-window]').selectOption('symmetric');
    await page.locator('[data-amap-region]').selectOption('ra');
    assert.equal((await red()).redRegions, 1, 'right atrium alone: one red region');
    await page.locator('[data-amap-truth]').click();
    assert.equal(await page.locator('[data-amap-truth]').getAttribute('aria-pressed'), 'true');
    assert.ok(await page.locator('[data-amap-map]').evaluate((c) => c.width > 0 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 0 && v > 200)), 'map drawn');
    assert.ok(await page.locator('[data-amap-timeline]').evaluate((c) => c.width > 0), 'timeline drawn');

    // Pace map tab: catheter by click and jump list, the twelve-lead comparison and the reading follow the controls.
    await page.locator('[data-ep-section=pacemap]').click();
    assert.equal(await page.evaluate(() => location.hash), '#/pacemap');
    assert.equal(await page.locator('[data-pmap]').isVisible(), true, 'pace map view shown');
    assert.match(await page.locator('[data-pmap-limits]').textContent(), /12 lead|12 derivasyon/, 'pace map limit note (Handbook 8.4A-B)');
    assert.equal(await page.locator('[data-amap]').isHidden(), true);
    await page.locator('[data-pmap-site]').selectOption('origin');
    assert.equal(await page.locator('[data-pmap-verdict]').getAttribute('data-level'), 'good', 'source: excellent match');
    const box = await page.locator('[data-pmap-map]').boundingBox();
    await page.mouse.click(box.x + box.width * 0.72, box.y + box.height * 0.85);
    assert.equal(await page.locator('[data-pmap-verdict]').getAttribute('data-level'), 'poor', 'clicked remote site: poor match');
    // Wide screen: the pace map scenarios sit in a grouped list on the left; the select is hidden.
    assert.equal(await page.locator('[data-pmap-scenario-list]').isVisible(), true, 'pace map scenario list');
    assert.equal(await page.locator('[data-pmap-scenario]').isVisible(), false, 'pace map scenario select hidden beside the list');
    assert.equal(await page.locator('[data-pmap-scenario-item]').count(), await page.locator('[data-pmap-scenario] option').count(), 'every pace map scenario listed');
    await page.locator('[data-pmap-scenario-item="scar"]').click();
    assert.equal(await page.locator('[data-pmap-scenario-item="scar"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-pmap-mode]').isVisible(), true, 'rhythm choice for the scar VT');
    await page.locator('[data-pmap-site]').selectOption('isthmus');
    assert.equal(await page.locator('[data-pmap-verdict]').getAttribute('data-level'), 'poor', 'isthmus in sinus rhythm');
    await page.locator('[data-pmap-mode]').selectOption('vt');
    assert.equal(await page.locator('[data-pmap-verdict]').getAttribute('data-level'), 'good', 'isthmus during VT');
    assert.match(await page.locator('[data-pmap-readout]').textContent(), /PPI - TCL/);
    await page.locator('[data-pmap-mode]').selectOption('sinus');
    await page.locator('[data-pmap-site]').selectOption('bystander');
    assert.ok(await page.locator('[data-pmap-warn] li').count() > 0, 'long stim-QRS warning');
    await page.locator('[data-pmap-scoremap]').click();
    assert.equal(await page.locator('[data-pmap-legend]').isVisible(), true, 'match map legend');
    await page.locator('[data-pmap-truth]').click();
    assert.ok(await page.locator('[data-pmap-ecg]').evaluate((c) => c.width > 0 && c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 1 && v > 180)), 'twelve leads drawn');

    // EGM basics tab: diagram cards follow their controls.
    await page.locator('[data-ep-section=basics]').click();
    assert.equal(await page.evaluate(() => location.hash), '#/basics');
    assert.equal(await page.locator('[data-basics]').isVisible(), true, 'basics page shown');
    assert.equal(await page.locator('[data-basics-card]').count(), 6, 'six cards');
    await page.locator('[data-basics-source=origin]').click();
    assert.match(await page.locator('[data-basics-card=poles] .amap-readout').textContent(), /QS/, 'focus: unipolar QS');
    await page.locator('[data-basics-hp="30"]').click();
    assert.match(await page.locator('[data-basics-card=filters] .amap-readout').textContent(), /hayır/, '30 Hz breaks the QS');
    await page.locator('[data-basics-catheter=his]').dispatchEvent('click');
    assert.equal(await page.locator('[data-basics-koch]').isVisible(), true, 'His catheter shows the triangle of Koch');
    assert.ok(await page.locator('[data-basics-koch] polygon').count() > 100, 'peak frequency map drawn');
    await page.locator('[data-basics-koch-pf]').click();
    assert.equal(await page.locator('[data-basics-koch] polygon').count(), 0, 'map toggled off');
    await page.locator('[data-basics-koch-pf]').click();
    await page.locator('[data-basics-catheter=cs]').click();
    assert.equal(await page.locator('[data-basics-koch]').isHidden(), true, 'other catheters hide it');
    assert.match(await page.locator('[data-basics-catheter-name]').textContent(), /CS/);
    await page.locator('[data-basics-hv]').fill('105');
    assert.equal(await page.locator('[data-basics-iv=hv]').getAttribute('data-state'), 'high', 'HV 105: high risk');
    // Handbook ch. 9 p. 236: the rest of the normal-values table with its caveat on the intervals card.
    assert.match(await page.locator('[data-basics-card=intervals] [data-basics-normal-values]').textContent(), /AV nodal FRP 330-550 ms/);
    assert.match(await page.locator('[data-basics-card=intervals] [data-basics-normal-caveat]').textContent(), /kesim değil, beklentidir/);
    await page.locator('[data-basics-block=mobitz2-infra]').click();
    assert.equal(await page.locator('[data-basics-level]').getAttribute('data-level'), 'infraHis');
    assert.match(await page.locator('[data-basics-node=h]').getAttribute('class'), /is-seen/);
    assert.match(await page.locator('[data-basics-node=v]').getAttribute('class'), /is-missing/);
    await page.locator('[data-basics-variant=dual]').click();
    assert.equal(await page.locator('[data-basics-variant=dual]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-basics-a1a2]').fill('300');
    assert.match(await page.locator('[data-basics-card=decremental] .amap-readout').textContent(), /yavaş/, 'slow pathway at 300 ms');
    // Refractory periods: RRP > FRP > ERP; non-decremental tissue hides the RRP and has ERP = FRP.
    const chipsOf = async () => page.locator('[data-basics-card=decremental] .amap-readout').evaluate((dl) => Object.fromEntries([...dl.querySelectorAll('dt')].map((dt) => [dt.textContent, dt.nextElementSibling.textContent])));
    const dec = await chipsOf();
    const n = (v) => Number.parseInt(v, 10);
    assert.ok(n(dec.RRP) > n(dec['FRP (en kısa H1H2)']) && n(dec['FRP (en kısa H1H2)']) > n(dec.ERP), JSON.stringify(dec));
    await page.locator('[data-basics-variant=nondecremental]').click();
    const nd = await chipsOf();
    assert.ok(!('RRP' in nd) && nd.ERP === nd['FRP (en kısa H1H2)'], JSON.stringify(nd));
    await page.locator('[data-basics-variant=dual]').click();
    for (const sel of ['[data-basics-poles-canvas]', '[data-basics-filter-canvas]', '[data-basics-catheter-canvas]', '[data-basics-block-canvas]', '[data-basics-curve-canvas]']) {
      assert.ok(await page.locator(sel).evaluate((c) => c.width > 0), `${sel} drawn`);
    }

    // English labels follow the switch; back to the live tab.
    await page.locator('[data-app-lang-option=en]').click();
    assert.equal(await page.locator('[data-ep-section=treatment]').textContent(), 'Treatment');
    await page.locator('[data-ep-section=live]').click();
    assert.equal(await page.locator('.ep-lesson').isHidden(), true);
    assert.equal(await page.locator('[data-ep-live]').isVisible(), true);
    assert.deepEqual(errors, []);
    console.log('PASS ep-lessons-browser: hash tab, strip + side layout, neutral diagnosis then evidence zone, ladder and impulse heart locked until the reading, step to strip cursor, ladder on the channels, delivered maneuver, differential ventricular pacing, PVC scan PEI, treatment zone on the schematic, full-screen strip, activation mapping tab (focal, Y > X, De Ponti, region, truth), pace map tab (source, click, scar sinus vs VT, warnings, match map), EGM basics tab (QS, filter, catheter, HV limit, block level, AH jump), TR/EN, live tab');
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
