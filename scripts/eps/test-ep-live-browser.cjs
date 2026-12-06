/**
 * EPS laboratory in the browser: the full-screen workstation (monitor beside
 * the console), Space freezes the sweep, the language switch, a programmed
 * S2 induces AVNRT in the dual-pathway substrate, freeze enables review and vertical calipers,
 * cardioversion restores sinus rhythm, hidden case quiz, RF, maneuvers and
 * the AV block cycle length protocol.
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
// The EPS page of Cardia: EPS_URL, else APP_URL + /eps.
const APP = (process.env.EPS_URL || `${(process.env.APP_URL || 'http://localhost:5173/').replace(/\/$/, '')}/eps`).replace(/\/$/, '');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${APP}/`);
    await page.waitForSelector('[data-ep-live]');
    assert.equal(await page.locator('[data-ep-live]').isVisible(), true, 'live laboratory shown');

    // Workstation: the monitor fills most of the screen, the console is beside it.
    const layout = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return { canvas: r('.ep-live-canvas'), deck: r('.ep-live-console'), scroll: document.documentElement.scrollHeight };
    });
    // The section menu takes a left column (ep-section-nav.js), so the monitor is narrower than the window.
    assert.ok(layout.canvas.height >= 900 * 0.55 && layout.canvas.width >= 820, `monitor fills the screen ${JSON.stringify(layout.canvas)}`);
    assert.ok(layout.deck.left >= layout.canvas.right, 'console to the right of the monitor');
    assert.ok(layout.scroll <= 900, 'no page scroll on desktop');

    // The monitor sweeps on its own (animation loop).
    const t0 = await page.evaluate(() => window.epsLab.live.getState().now);
    await page.waitForTimeout(600);
    assert.ok(await page.evaluate(() => window.epsLab.live.getState().now) > t0 + 300, 'simulation time advances');

    // Space freezes and resumes; the language switch relabels the console.
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().running), false, 'Space freezes');
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().running), true, 'Space resumes');
    // With a console button focused (after a click), Space still toggles the sweep and does not press the button.
    await page.locator('[data-ep-live-waves]').focus();
    const wavesBefore = await page.locator('[data-ep-live-waves]').getAttribute('aria-pressed');
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().running), false, 'Space freezes with a button focused');
    assert.equal(await page.locator('[data-ep-live-waves]').getAttribute('aria-pressed'), wavesBefore, 'the focused button is not pressed');
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().running), true, 'Space resumes with a button focused');
    // With a select or number input focused, Space still toggles the sweep.
    await page.locator('[data-ep-live-speed]').focus();
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().running), false, 'Space freezes with speed select focused');
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().running), true, 'Space resumes with speed select focused');
    await page.locator('[data-ep-live-stim=s1]').focus();
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().running), false, 'Space freezes with S1 number input focused');
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().running), true, 'Space resumes with S1 number input focused');
    // Wave names: on in the running sweep, kept when frozen, shared with the lesson strips, off again.
    await page.locator('[data-ep-live-waves]').click();
    assert.equal(await page.locator('[data-ep-live-waves]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().waves), true, 'wave names in the live sweep');
    await page.locator('[data-ep-live-run]').click();
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().waves), true, 'kept on the frozen strip');
    await page.locator('[data-ep-live-run]').click();
    await page.locator('[data-ep-section=diagnosis]').click();
    assert.equal(await page.locator('[data-ep-waves]').getAttribute('aria-pressed'), 'true', 'same choice on the lesson strip');
    await page.locator('[data-ep-section=live]').click();
    await page.reload();
    await page.waitForSelector('[data-ep-live]');
    assert.equal(await page.locator('[data-ep-live-waves]').getAttribute('aria-pressed'), 'true', 'choice remembered');
    await page.locator('[data-ep-live-waves]').click();
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().waves), false, 'turned off');

    // Ladder diagram: a strip under the monitor on the same time axis; kept frozen, remembered, off again.
    assert.equal(await page.locator('[data-ep-live-ladder-canvas]').isHidden(), true, 'ladder off by default');
    await page.locator('[data-ep-live-ladder]').click();
    assert.equal(await page.locator('[data-ep-live-ladder-canvas]').isVisible(), true, 'ladder shown');
    const ladderBox = await page.locator('[data-ep-live-ladder-canvas]').boundingBox();
    const stripBox = await page.locator('.ep-live-canvas').boundingBox();
    assert.ok(ladderBox.y >= stripBox.y + stripBox.height - 1 && Math.abs(ladderBox.width - stripBox.width) < 2, 'under the strip, same width');
    await page.locator('[data-ep-live-run]').click();
    assert.equal(await page.locator('[data-ep-live-ladder-canvas]').isVisible(), true, 'kept on the frozen strip');
    await page.locator('[data-ep-live-run]').click();
    await page.reload();
    await page.waitForSelector('[data-ep-live]');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().ladder), true, 'ladder choice remembered');
    await page.locator('[data-ep-live-ladder]').click();
    assert.equal(await page.locator('[data-ep-live-ladder-canvas]').isHidden(), true, 'ladder off');
    // Ladder on the channels: drawn on the strip itself, remembered, free during a hidden case.
    await page.locator('[data-ep-live-links]').click();
    assert.equal(await page.locator('[data-ep-live-links]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().links), true);

    await page.locator('[data-app-lang-option=en]').click();
    assert.equal(await page.locator('[data-ep-live-action=shock]').textContent(), 'Cardiovert');
    assert.match(await page.locator('[data-app-disclaimer]').textContent(), /teaching only/);
    await page.locator('[data-app-lang-option=tr]').click();
    assert.equal(await page.locator('[data-ep-live-action=shock]').textContent(), 'Kardiyoversiyon');
    // Practical cards before a run (Handbook 1.2B, 2.1C, ch. 7) and the cardioversion tooltip (7.3D), both languages.
    assert.deepEqual(await page.locator('[data-ep-live-prep-card]').evaluateAll((d) => d.map((n) => n.getAttribute('data-ep-live-prep-card'))), ['prep', 'sedation', 'pvs']);
    assert.match(await page.locator('[data-ep-live-prep-card=prep] summary').textContent(), /el kitabı 1\.2B/);
    assert.match(await page.locator('[data-ep-live-prep-card=pvs]').textContent(), /\(iv\) Tedavinin etkinliğini/);
    assert.match(await page.locator('[data-ep-live-action=shock]').getAttribute('title'), /senkronize kardiyoversiyon.*midazolam/s);
    await page.locator('[data-app-lang-option=en]').click();
    assert.match(await page.locator('[data-ep-live-prep-card=sedation] summary').textContent(), /Handbook 1\.2B, 2\.1C/);
    assert.equal(await page.locator('[data-ep-live-prep-card=pvs] li').count(), 7, 'PVS card: seven items');
    assert.match(await page.locator('[data-ep-live-action=shock]').getAttribute('title'), /synchronized cardioversion.*midazolam/s);
    await page.locator('[data-app-lang-option=tr]').click();

    // Freeze to step deterministically; S1 600 × 8 + S2 370 from HRA induces AVNRT.
    await page.locator('[data-ep-live-run]').click();
    // At 1400 px the monitor keeps its width: the case select, no list. From 1600 px the cases sit in a
    // grouped list on the left (ep-live-case-list.js) and the select is hidden.
    assert.equal(await page.locator('[data-ep-live-case-list]').isVisible(), false, 'no case list at 1400 px');
    assert.equal(await page.locator('[data-ep-live-case]').isVisible(), true, 'case select at 1400 px');
    await page.setViewportSize({ width: 1700, height: 900 });
    assert.equal(await page.locator('[data-ep-live-case-list]').isVisible(), true, 'grouped case list shown from 1600 px');
    assert.equal(await page.locator('[data-ep-live-case]').isVisible(), false, 'case select hidden beside the list');
    assert.equal(await page.locator('[data-ep-live-case-item]').count(), await page.locator('[data-ep-live-case] option').count(), 'every case listed');
    const wide = await page.evaluate(() => ({ list: document.querySelector('[data-ep-live-case-list]').getBoundingClientRect(), canvas: document.querySelector('.ep-live-canvas').getBoundingClientRect() }));
    assert.ok(wide.list.right <= wide.canvas.left && wide.canvas.width >= 820, `list left of a wide monitor ${JSON.stringify(wide)}`);
    await page.locator('[data-ep-live-case-item="avnrt-typical"]').click();
    assert.equal(await page.locator('[data-ep-live-case-item="avnrt-typical"]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-ep-live-case]').inputValue(), 'avnrt-typical', 'list and select agree');
    await page.setViewportSize({ width: 1400, height: 900 });
    await page.locator('[data-ep-live-stim=s1]').fill('600');
    await page.locator('[data-ep-live-stim=s2]').fill('370');
    await page.locator('[data-ep-live-action=pace]').click();   // resumes the sweep
    await page.locator('[data-ep-live-run]').click();           // freeze again, step by hand
    await page.evaluate(() => { window.epsLab.live.advance(9000); });
    const iv = await page.evaluate(() => window.epsLab.live.intervals());
    assert.ok(iv.rr > 330 && iv.rr < 370 && iv.va <= 50, `AVNRT induced: ${JSON.stringify(iv)}`);
    assert.match(await page.locator('[data-ep-live-intervals]').textContent(), /VA 4\d ms/);
    // Stop pacing: the stimuli stop at once, the induced tachycardia goes on and the status says so.
    await page.locator('[data-ep-live-run]').click();
    await page.locator('[data-ep-live-action=stop]').click();
    await page.waitForFunction(() => /ritim sürüyor/.test(document.querySelector('.ep-live-info')?.textContent || ''), null, { timeout: 15000 });
    await page.locator('[data-ep-live-run]').click();

    // Frozen: review slider active; two clicks place vertical calipers.
    assert.equal(await page.locator('[data-ep-live-review]').isDisabled(), false, 'review enabled when frozen');
    await page.locator('[data-ep-live-caliper]').click();
    const box = await page.locator('.ep-live-canvas').boundingBox();
    await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.6);
    await page.mouse.click(box.x + box.width * 0.7, box.y + box.height * 0.6);
    const cal = await page.evaluate(() => window.epsLab.live.getState().caliper);
    assert.ok(cal.a != null && cal.b != null && cal.b > cal.a, `caliper placed ${JSON.stringify(cal)}`);
    assert.match(await page.locator('.ep-live-info').textContent(), /Kaliper: \d+ ms/);
    assert.doesNotMatch(await page.locator('.ep-live-info').textContent(), /sürükle/, 'no drag hint on the live monitor');

    // Cardioversion: sinus rhythm returns.
    await page.locator('[data-ep-live-action=shock]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(6000); });
    assert.equal((await page.evaluate(() => window.epsLab.live.intervals())).rr, 800, 'sinus after cardioversion');

    // Hidden case: the name is withheld until the diagnosis is answered; hints follow.
    await page.evaluate(() => window.epsLab.live.setCase('flutter-cti', { hidden: true }));
    assert.equal(await page.locator('[data-ep-live-case]').inputValue(), 'hidden', 'name hidden');
    assert.equal(await page.locator('[data-ep-live-case-item][aria-pressed=true]').count(), 0, 'the list does not mark a hidden case');
    assert.equal(await page.locator('[data-ep-live-ladder]').isDisabled(), true, 'ladder locked during a hidden case');
    assert.equal(await page.locator('[data-ep-live-links]').isDisabled(), false, 'activations still joined on the channels (no conduction lines)');
    await page.locator('[data-ep-live-diagnose]').click();
    await page.locator('[data-ep-live-answer=avnrt-typical]').click();
    assert.equal(await page.locator('[data-ep-live-ladder]').isDisabled(), false, 'ladder free after the answer');
    assert.match(await page.locator('[data-ep-live-quiz] .ep-pace-result').textContent(), /Yanlış\. Doğru yanıt: Tipik \(CTI bağımlı\) atriyal flutter/);
    assert.equal(await page.locator('[data-ep-live-case]').inputValue(), 'flutter-cti', 'name revealed after the answer');
    assert.equal(await page.locator('[data-ep-live-hint-list] li').count() >= 3, true, 'hints shown');

    // RF: induce flutter, ablate the CTI; the lesion ends it.
    await page.locator('[data-ep-live-stim=s1]').fill('250');
    await page.locator('[data-ep-live-action=burst]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(5000); });
    assert.equal(await page.evaluate(() => window.epsLab.live.status().flutterActive), true, 'flutter induced');
    await page.locator('[data-ep-live-target]').selectOption('cti');
    await page.locator('[data-ep-live-rf]').click();   // resumes the sweep
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(5000); });
    assert.equal(await page.evaluate(() => window.epsLab.live.status().flutterActive), false, 'CTI lesion ends flutter');
    assert.match(await page.locator('[data-ep-live-lesion]').textContent(), /CTI bloğu/);
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().rfOn), false, 'RF stops when the lesion completes');

    // Maneuvers: His-refractory PVC advances the atrium in ORT; V overdrive reads AVNRT.
    const runCase = async (id, site, s2) => {
      await page.evaluate((c) => window.epsLab.live.setCase(c), id);
      await page.locator('[data-ep-live-stim=site]').selectOption(site);
      await page.locator('[data-ep-live-stim=s1]').fill('600');
      await page.locator('[data-ep-live-stim=n]').fill('8');
      await page.locator('[data-ep-live-stim=s2]').fill(String(s2));
      await page.locator('[data-ep-live-action=pace]').click();
      await page.locator('[data-ep-live-run]').click();
      await page.evaluate(() => { window.epsLab.live.advance(8000); });
    };
    await runCase('ort-left', 'rv', 250);
    await page.locator('[data-ep-live-maneuver=his-pvc]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(3000); });
    assert.match(await page.locator('[data-ep-live-maneuver-result]').textContent(), /erken geldi.*aksesuar yol var/);
    await runCase('avnrt-typical', 'hra', 370);
    await page.locator('[data-ep-live-maneuver=v-od]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(12000); });
    const vod = await page.locator('[data-ep-live-maneuver-result]').textContent();
    assert.match(vod, /cPPI−TCL \d+ ms.*yanıt V-A-V.*AVNRT lehine/, vod);
    await page.locator('[data-ep-live-maneuver=a-od]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(8000); });
    const aod = await page.locator('[data-ep-live-maneuver-result]').textContent();
    assert.match(aod, /VA\(SVT\) \d+ · VA\(dönüş\) \d+ · ΔVA \d ms.*ΔVA < 10 ms \(VA bağlı\): AVNRT veya ORT lehine/, aod);
    // F46 (Handbook 7.3A): scar VT with 1:1 VA; atrial overdrive dissociates the atria, the VT runs on: read as VT, no VA linking.
    await page.locator('[data-ep-live-stim=s3]').fill('260');
    await runCase('vt-scar-va', 'rv', 280);
    await page.locator('[data-ep-live-stim=s3]').fill('0');
    assert.equal(await page.evaluate(() => window.epsLab.live.status().vtActive), true, 'VT with 1:1 VA induced');
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await page.locator('[data-ep-live-maneuver=a-od]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(8000); });
    const vtAod = await page.locator('[data-ep-live-maneuver-result]').textContent();
    assert.match(vtAod, /TCL 380 · pacing 360 .*V-V \(pacing sırasında\) 380 · V-V \(taşikardi\) 380 ms\. Atriyumlar dissosiye.*VT tanısını koydurur/, vtAod);
    assert.ok(!/VA\(dönüş\)|VA bağlı|VA bağımsız|devrenin (içinde|dışında)/.test(vtAod), 'no VA linking or circuit verdict');
    assert.equal(await page.evaluate(() => window.epsLab.live.status().vtActive), true, 'the VT runs on');

    // Protocol: incremental atrial pacing down to the 300 ms floor (Handbook 2.8): the normal node conducts 1:1.
    await page.evaluate(() => window.epsLab.live.setCase('normal'));
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await page.locator('[data-ep-live-protocol]').selectOption('avbcl');
    await page.locator('[data-ep-live-protocol-run]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(100000); });
    const proto = await page.evaluate(() => window.epsLab.live.protocol());
    assert.equal(proto.running, false);
    assert.match(proto.summary, /300 ms'ye kadar 1:1 AV iletim, blok yok \(AV WCL < 300 ms\)/);
    assert.match(proto.summary, /PR hiçbir adımda PP'yi aşmadı/, 'normal node: no PR > PP');
    // Incremental ventricular pacing (Handbook 2.7B): VA WCL 330 ms with block in the node, VH and HA per row.
    await page.locator('[data-ep-live-protocol]').selectOption('vabcl');
    await page.locator('[data-ep-live-protocol-run]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(100000); });
    const vaProto = await page.evaluate(() => window.epsLab.live.protocol());
    assert.equal(vaProto.running, false, 'stops at the first VA block');
    assert.match(vaProto.summary, /VA blok siklusu \(VA WCL\): 330 ms; retrograd His var, A yok: blok düğümde.*gecikme HA'da/);
    const vaRows = await page.locator('[data-ep-live-protocol-rows] li').allTextContents();
    assert.match(vaRows[0], /^RV 560: 1:1 VA \d+ \(VH 70 \+ HA \d+\), konsantrik$/);
    assert.match(vaRows.at(-1), /^RV 330: VA blok/);
    // His-Purkinje disease: incremental atrial pacing meets HV block (an H without a QRS) at 440 ms.
    await page.evaluate(() => window.epsLab.live.setCase('hps-disease'));
    await page.locator('[data-ep-live-protocol]').selectOption('avbcl');
    await page.locator('[data-ep-live-protocol-run]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(60000); });
    const hpsProto = await page.evaluate(() => window.epsLab.live.protocol());
    assert.equal(hpsProto.running, false);
    assert.match(hpsProto.summary, /440 ms'de HV blok: H var, QRS yok; blok His'in altında.*HV 70 ms: uzun/);
    assert.match((await page.locator('[data-ep-live-protocol-rows] li').allTextContents()).at(-1), /^S1 440: HV blok \(H var, QRS yok: His altında\)/);

    // Sinus node (Handbook 2.2A-B): the SNRT series 800-350 with TRT (800 ms does not overdrive an 800 ms sinus: not
    // measurable), then SACT from single HRA extrastimuli in sinus rhythm (about 75 ms in the normal case).
    await page.evaluate(() => window.epsLab.live.setCase('normal'));
    await page.locator('[data-ep-live-protocol]').selectOption('snrt');
    await page.locator('[data-ep-live-protocol-run]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(150000); });
    const snrtProto = await page.evaluate(() => window.epsLab.live.protocol());
    assert.equal(snrtProto.running, false, 'SNRT series ended');
    assert.match(snrtProto.summary, /En uzun SNRT \d+ ms \(normal; .*S1 500\).*en uzun TRT \d+ ms \(normal; beklenen < 5 s/);
    const snrtRows = await page.locator('[data-ep-live-protocol-rows] li').allTextContents();
    assert.equal(snrtRows.length, 5);
    assert.match(snrtRows[0], /^S1 800: ölçülemez \(.*overdrive yok\)$/);
    assert.match(snrtRows[2], /^S1 500: SNRT \d+, CSNRT \d+ ms, TRT \d+ ms/);
    await page.locator('[data-ep-live-protocol]').selectOption('sact');
    await page.locator('[data-ep-live-protocol-run]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(90000); });
    const sactProto = await page.evaluate(() => window.epsLab.live.protocol());
    assert.equal(sactProto.running, false, 'SACT ended at the atrial ERP');
    assert.match(sactProto.summary, /SACT = \(A2A3 − A1A1\) \/ 2 = \(950 − 800\) \/ 2 = 75 ms \(normal; beklenen 50-115 ms\)/);
    assert.match((await page.locator('[data-ep-live-protocol-rows] li').allTextContents())[0], /^A1A2 \d+: A2A3 \d+, toplam 1600 \(2 × A1A1 = 1600\): sıfırlama yok/);

    // Dual AV nodal physiology with incremental pacing: AH jump, then PR > PP down to the 300 ms floor.
    await page.evaluate(() => window.epsLab.live.setCase('avnrt-typical'));
    await page.locator('[data-ep-live-protocol]').selectOption('avbcl');
    await page.locator('[data-ep-live-protocol-run]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(120000); });
    const dual = await page.evaluate(() => window.epsLab.live.protocol());
    assert.equal(dual.running, false, 'protocol ended (1:1 down to the 300 ms floor)');
    assert.match(dual.summary, /AH sıçraması 370 ms'de/);
    assert.match(dual.summary, /PR, PP'yi 350 ms'de aştı \(AH \d+ ms\): uyarı yavaş yoldan iniyor; dual AV düğüm fizyolojisini destekler/);
    assert.ok((await page.locator('[data-ep-live-protocol-rows] li').allTextContents()).some((t) => /^S1 350: 1:1, AH \d+, HV 45, PR \d+ > PP$/.test(t)), 'row marks PR > PP');
    assert.ok(await page.locator('[data-ep-live-protocol-rows] li').count() >= 10, 'protocol rows listed');

    // VT induction protocol (Handbook 7.1-7.2B): scar VT stops at the inducing stage; a normal heart completes
    // all six stages and the polymorphic run after triple extrastimuli is not counted as VT.
    const vtProtocol = async (caseId, ms) => {
      await page.evaluate((c) => window.epsLab.live.setCase(c), caseId);
      await page.locator('[data-ep-live-protocol]').selectOption('vt');
      await page.locator('[data-ep-live-protocol-run]').click();
      await page.locator('[data-ep-live-run]').click();
      await page.evaluate((t) => { window.epsLab.live.advance(t); }, ms);
      return { ...(await page.evaluate(() => window.epsLab.live.protocol())), status: await page.evaluate(() => window.epsLab.live.status()), rows: await page.locator('[data-ep-live-protocol-rows] li').allTextContents() };
    };
    const scarVt = await vtProtocol('vt-scar', 125000);
    assert.equal(scarVt.running, false, 'scar VT: the protocol ended');
    assert.ok(scarVt.status.vtActive, 'scar VT running');
    assert.match(scarVt.summary, /Sürekli monomorfik VT: aşama 2\/6, 600-\d+-\d+ .*VT siklusu 380 ms\. Protokol indükleyen aşamada durdu/);
    assert.match(scarVt.rows.at(-1), /^Aşama 2\/6 \(S3\) 600-\d+-\d+: yakaladı.*sürekli monomorfik VT/);
    // Induced VT 12-lead box (Handbook 7.3, 7.3B, 8.4A): snapshot, V1 terminal name, clinical vs nonclinical.
    assert.equal(await page.locator('[data-ep-live-vt12-view]').isVisible(), false, 'no 12-lead before the snapshot');
    await page.evaluate(() => window.epsLab.live.setClinicalVt('rbbb-inferior'));
    await page.locator('[data-ep-live-vt12-snap]').scrollIntoViewIfNeeded();
    await page.locator('[data-ep-live-vt12-snap]').click();
    assert.equal(await page.locator('[data-ep-live-vt12-view]').isVisible(), true, '12-lead shown during VT');
    const vtSnap = await page.evaluate(() => window.epsLab.live.vt12().snap);
    assert.ok(vtSnap.bundle === 'rbbb' && vtSnap.qrs > 140 && !vtSnap.axis.inferior && Math.abs(vtSnap.cl - 380) <= 5, `snapshot ${JSON.stringify(vtSnap)}`);
    assert.match(await page.locator('[data-ep-live-vt12-readout]').textContent(), /V1 terminali pozitif: RBBB morfolojisi.*superior.*siklus 3[78]\d ms/);
    const ecgPx = await page.locator('[data-ep-live-vt12-ecg=induced]').evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 1; i < d.length; i += 4) if (d[i] > 200) n++; return { w: c.clientWidth, h: c.clientHeight, n }; });
    assert.ok(ecgPx.w > 200 && ecgPx.h >= 150 && ecgPx.n > 200, `12-lead drawn ${JSON.stringify(ecgPx)}`);
    await page.locator('[data-ep-live-vt12-answer=clinical]').click();
    assert.match(await page.locator('[data-ep-live-vt12-result]').textContent(), /^Yanlış\. V1 terminali iki kayıtta da pozitif.*klinik dışıdır\. \d\/12 derivasyon benzer .*benzemeyen: .*II, III/);
    await page.locator('[data-ep-live-vt12-answer=nonclinical]').click();
    assert.match(await page.locator('[data-ep-live-vt12-result]').textContent(), /^Doğru\./);
    assert.equal(await page.locator('[data-ep-live-vt12-answer=nonclinical]').getAttribute('class'), 'ep-pace-retry is-correct');
    await page.evaluate(() => window.epsLab.live.setClinicalVt('same'));
    await page.locator('[data-ep-live-vt12-compare]').click();
    assert.match(await page.locator('[data-ep-live-vt12-result]').textContent(), /^12\/12 derivasyon benzer/);
    await page.locator('[data-ep-live-vt12-answer=clinical]').click();
    assert.match(await page.locator('[data-ep-live-vt12-result]').textContent(), /^Doğru\. 12 derivasyonun hepsi benzer: indüklenen VT klinik VT/);
    assert.match(await page.locator('[data-ep-live-vt12-card] summary').textContent(), /V1 terminal adı/);
    // Pace-termination (Handbook 7.3D): a gentle ramp ends the VT; re-induced, an aggressive burst accelerates it.
    const stimSet = async (vals) => { for (const [k, v] of Object.entries(vals)) await page.locator(`[data-ep-live-stim=${k}]`).fill(String(v)); };
    const paceVt = async (action, vals) => {
      await page.locator('[data-ep-live-stim=site]').selectOption('rv'); await stimSet(vals);
      await page.locator(`[data-ep-live-action=${action}]`).click();
      await page.evaluate(() => { window.epsLab.live.advance(6000); });
      return { info: await page.locator('.ep-live-info').textContent(), status: await page.evaluate(() => window.epsLab.live.status()) };
    };
    if (await page.evaluate(() => window.epsLab.live.getState().caliper)) await page.locator('[data-ep-live-caliper]').click();   // the info line shows the status
    assert.equal(await page.locator('[data-ep-live-action=ramp]').textContent(), 'Rampa (her aralık dekrement kadar kısalır)');
    const rampEnd = await paceVt('ramp', { s1: 340, n: 8, step: 10 });
    assert.ok(!rampEnd.status.vtActive, 'ramp 340 -10 ends the VT');
    assert.match(rampEnd.info, /VT sırasında rampa 340 → 280 ms × 8 .*VT sonlandı/);
    const reinduced = await paceVt('pace', { s1: 600, n: 8, s2: 280, s3: 260, s4: 0 });
    assert.ok(reinduced.status.vtActive && !reinduced.status.vtAccelerated, 'VT re-induced');
    // The re-induced VT had run only about 1.2 s; let it settle into its own cycle before the burst so the burst
    // meets an established VT (the step failed intermittently on the burst timing against a newborn VT).
    await page.evaluate(() => { window.epsLab.live.advance(3000); });
    const settled = await page.evaluate(() => window.epsLab.live.status());
    assert.ok(settled.vtActive && !settled.vtAccelerated, 'VT established before the burst');
    const fastBurst = await paceVt('burst', { s1: 260, n: 8 });
    assert.ok(fastBurst.status.vtActive && fastBurst.status.vtAccelerated, 'aggressive burst accelerates the VT');
    assert.match(fastBurst.info, /VT sırasında burst 260 ms × 8 \(en kısa aralık TCL 380 ms'nin %68'i\): VT hızlandı \(siklus 280 ms\)/);
    await page.locator('[data-ep-live-action=shock]').click();
    await page.evaluate(() => { window.epsLab.live.advance(3000); });
    assert.ok(!(await page.evaluate(() => window.epsLab.live.status())).vtActive, 'cardioversion ends the accelerated VT');
    const normVt = await vtProtocol('normal', 235000);
    assert.equal(normVt.running, false, 'normal: the protocol ended');
    assert.ok(!normVt.status.vtActive, 'normal: no VT');
    assert.match(normVt.summary, /Sürekli monomorfik VT indüklenemedi: 3 ekstrastimulus ve 2 sürüş siklusunda/);
    assert.match(normVt.summary, /Sürmeyen polimorfik koşu \(\d vuru\) 600-\d+-\d+-\d+: VT indüksiyonu sayılmaz\. .*özgül olmayan/);
    assert.ok(normVt.rows.some((t) => /^Aşama 6\/6 \(S4\) 400-/.test(t)), 'sixth stage reached');
    assert.ok(normVt.rows.some((t) => /polimorfik koşu ×\d \(VT değil\)/.test(t)), 'polymorphic run row');
    // No sustained monomorphic VT: no 12-lead snapshot (a new case also clears the last one).
    assert.equal(await page.locator('[data-ep-live-vt12-view]').isVisible(), false, 'snapshot cleared with the case');
    await page.locator('[data-ep-live-vt12-snap]').click();
    assert.equal(await page.locator('[data-ep-live-vt12-view]').isVisible(), false, 'no snapshot without VT');
    assert.match(await page.locator('[data-ep-live-vt12-msg]').textContent(), /Sürekli monomorfik VT yok.*polimorfik koşu özgül değildir/);

    // Programmed stimulation: auto decrement of S2 from a mid CS bipole finds the AV nodal and atrial ERPs.
    await page.evaluate(() => window.epsLab.live.setCase('normal'));
    assert.ok(await page.locator('[data-ep-live-stim=site] option[value=cs-56]').count(), 'every CS bipole is a pacing site');
    await page.locator('[data-ep-live-stim=site]').selectOption('cs-56');
    await page.locator('[data-ep-live-stim=s1]').fill('600');
    await page.locator('[data-ep-live-stim=s2]').fill('320');
    await page.locator('[data-ep-live-stim=s3]').fill('0');
    await page.locator('[data-ep-live-stim=step]').fill('20');
    await page.locator('[data-ep-live-action=prog]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(90000); });
    const prog = await page.evaluate(() => window.epsLab.live.programmed());
    assert.equal(prog.running, false, 'run ends at the refractory period');
    assert.match(await page.locator('[data-ep-live-prog-summary]').textContent(), /AERP 2\d0 · AV nodal ERP: S2 2\d0 \/ A1A2 \(His\) 2\d0\. Refrakter periyoda ulaşıldı\./);
    // Handbook ch. 9 p. 236: the run is graded against the expected values with its drive cycle and the caveat.
    const graded = await page.locator('[data-ep-live-prog-summary]').textContent();
    assert.match(graded, /AERP 2\d0 ms normal \(beklenen 180-330\), AV nodal ERP 2\d0 ms normal \(beklenen 250-400\)/);
    assert.match(graded, /Sürüş siklusu S1S1 600 ms, bazal .* 400 ms sürüşte de ölçün/);
    assert.match(graded, /kesim değil, beklentidir/);
    assert.match((await page.locator('[data-ep-live-prog-rows] li').allTextContents())[0], /^S2 320: A-H \d+$/);
    // Handbook 2.4B, 2.5A: the step just above the AERP captures late (S2-A2 > S1-A1, A1A2 > S1S2); refractoriness
    // shortens at a faster drive (Handbook ch. 2), so the old drive-independent sentence is gone.
    assert.ok((await page.locator('[data-ep-live-prog-rows] li').allTextContents()).some((r) => /latans: S2-A2 \d+ ms \(S1-A1 \d+\), A1A2 \d+ > S1S2 2\d0/.test(r)), 'a latency row');
    assert.match(graded, /ARRP S2 2\d0 \(latans başlar\).*Latans:.*2\.4B, 2\.5A/);
    assert.match(graded, /600 ms'den kısa sürüşte kısalır/); assert.doesNotMatch(graded, /yalnız ilaçla/);
    // F41, Handbook 2.6A (Tracing 2.6a): atrial S2 at drive 500 in the gap case, LBBB, then narrow, then AV nodal
    // block; the rows give H1H2 and the coach names the gap and the first-block rule.
    await page.evaluate(() => window.epsLab.live.setCase('gap-lbb'));
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await stimSet({ s1: 500, s2: 400, s3: 0, step: 20 });
    await page.locator('[data-ep-live-action=prog]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(90000); });
    const gapRows = await page.locator('[data-ep-live-prog-rows] li').allTextContents();
    const rowAt = (c) => gapRows.find((r) => r.startsWith(`S2 ${c}:`)) ?? '';
    assert.match(rowAt(280), /LBBB aberasyonu \(H1H2 325\)/);
    assert.match(rowAt(260), /QRS yeniden dar \(H1H2 351: gap\)/);
    assert.match(rowAt(240), /AV nodal blok/);
    assert.match(await page.locator('[data-ep-live-prog-summary]').textContent(), /His-Purkinje gap: S2 320–280 ms'de LBBB.*S2 260 ms'de dar QRS \(H1H2 351\).*ilk blokta/);
    const gapCoach = await page.locator('[data-ep-live-coach] li').allTextContents();
    assert.ok(gapCoach.some((n) => /^Gap: S2 kısalırken kaybolan iletim.*His-Purkinje gap.*görünür paradoks iletimin en sık nedeni gap/.test(n)), `coach names the gap: ${gapCoach.join(' | ')}`);
    const gapQrs = await page.evaluate(() => window.epsLab.live.programmed().rows.filter((r) => r.capture).map((r) => (r.ah == null ? 'block' : r.aberr ?? 'narrow')));
    assert.ok(gapQrs.indexOf('lbbb') < gapQrs.indexOf('narrow', gapQrs.indexOf('lbbb')) && gapQrs.indexOf('narrow', gapQrs.indexOf('lbbb')) < gapQrs.indexOf('block'), `LBBB, narrow, block: ${gapQrs.join(' ')}`);
    await stimSet({ s1: 600 });   // the next run keeps the earlier S1
    // Typical AVNRT from the HRA: the jump, the echo and the induction stop the run.
    await page.evaluate(() => window.epsLab.live.setCase('avnrt-typical'));
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await page.locator('[data-ep-live-stim=s2]').fill('400');
    await page.locator('[data-ep-live-stim=step]').fill('10');
    await page.locator('[data-ep-live-action=prog]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(40000); });
    assert.match(await page.locator('[data-ep-live-prog-summary]').textContent(), /sıçrama S2 370 · echo S2 370 · taşikardi S2 370\. Taşikardi başladığı için durdu\./);
    assert.match(await page.locator('[data-ep-live-intervals]').textContent(), /^Hız 1[5-9]\d\/dk/, 'live heart rate of the tachycardia');
    // Handbook 6.1: the coach reports the AH of the initiating beat against the first S2.
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /Başlatan vurunun AH'si \d+ ms \(S2 400 ms'de \d+ ms; \+\d+\): belirgin AH uzaması.*6\.1\)/);
    // Handbook 4.3A: RV extrastimuli in dual retrograde AV nodal pathways; the rows split VA into VH and HA
    // at the retrograde His, the jump sits in the HA with CS 9-10 earliest and a V' echo, the coach names it.
    await page.evaluate(() => window.epsLab.live.setCase('avnrt-retro-dual'));
    await page.locator('[data-ep-live-stim=site]').selectOption('rv');
    await page.locator('[data-ep-live-stim=s2]').fill('400');
    await page.locator('[data-ep-live-action=prog]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(150000); });
    const vRows = await page.locator('[data-ep-live-prog-rows] li').allTextContents();
    assert.ok(vRows.some((t) => /^S2 400: VA \d+ = VH 70 \+ HA \d+$/.test(t)), `VH and HA columns: ${vRows[0]}`);
    assert.ok(vRows.some((t) => /^S2 330: VA \d+ = VH 70 \+ HA \d+ \(retrograd sıçrama, HA'da: ikili retrograd AV nodal yol\), en erken A CS 9-10, V' eko$/.test(t)), `dual pathway jump row: ${vRows.join(' | ')}`);
    assert.match(await page.locator('[data-ep-live-prog-summary]').textContent(), /sıçrama S2 330 \(HA'da: ikili retrograd AV nodal yol\) · V' eko S2 330/);
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /retrograd VA sıçraması HA'da.*CS 9-10.*atipik eko.*4\.3A/);
    // Handbook 5.2A-C: concentric -> eccentric (S2 380) -> late concentric (S2 300) -> VA block, each row names its sequence.
    await page.evaluate(() => window.epsLab.live.setCase('ort-left-shift'));
    await page.locator('[data-ep-live-stim=site]').selectOption('rv');
    await page.locator('[data-ep-live-stim=s2]').fill('400');
    await page.locator('[data-ep-live-action=prog]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(150000); });
    const sRows = await page.locator('[data-ep-live-prog-rows] li').allTextContents();
    assert.ok(sRows.some((t) => /^S2 380: VA \d+, eksantrik \(en erken A CS 1-2: aksesuar yol\)$/.test(t)), `eccentric row: ${sRows.join(' | ')}`);
    assert.ok(sRows.some((t) => /^S2 300: VA \d+ = VH 70 \+ HA \d+, yeniden konsantrik \(His en erken: AV düğüm\)$/.test(t)), `late concentric row: ${sRows.join(' | ')}`);
    assert.match(await page.locator('[data-ep-live-prog-summary]').textContent(), /dizilim: konsantrik → eksantrik \(S2 380\) → konsantrik \(S2 300\)/);
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /^Retrograd dizilim S2 kısaldıkça değişti: başta konsantrik.*S2 380 ms'de eksantrik.*S2 300 ms'de yeniden konsantrik ama geç.*VA blok S2 \d+ ms.*5\.2A-C/);
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    // Continuous pacing: runs at S1 until stopped, a new S1 applies at once.
    await page.evaluate(() => window.epsLab.live.setCase('normal'));
    await page.locator('[data-ep-live-stim=s1]').fill('500');
    await page.locator('[data-ep-live-action=continuous]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(6000); });
    assert.equal((await page.evaluate(() => window.epsLab.live.intervals())).pp, 500);
    await page.locator('[data-ep-live-stim=s1]').fill('400');
    await page.locator('[data-ep-live-stim=s1]').dispatchEvent('change');
    await page.evaluate(() => { window.epsLab.live.advance(3000); });
    assert.equal((await page.evaluate(() => window.epsLab.live.intervals())).pp, 400, 'new S1 applied');
    assert.match(await page.locator('[data-ep-live-intervals]').textContent(), /^Hız 150\/dk/);
    await page.locator('[data-ep-live-action=continuous]').click();
    await page.evaluate(() => { window.epsLab.live.advance(4000); });
    assert.equal((await page.evaluate(() => window.epsLab.live.intervals())).pp, 800, 'sinus after continuous pacing stops');

    // Recorder: per-channel gain (chooser, a click on a channel name, all channels at once).
    await page.locator('[data-ep-live-gain-ch]').selectOption('his-d');
    await page.locator('[data-ep-live-gain=up]').click();
    await page.locator('[data-ep-live-gain=up]').click();
    assert.equal((await page.evaluate(() => window.epsLab.live.getState().gains))['his-d'], 2, 'His d gain raised twice');
    assert.equal(await page.locator('[data-ep-live-gain-val]').textContent(), '×2');
    const strip = await page.locator('.ep-live-canvas').boundingBox();
    await page.mouse.click(strip.x + 12, strip.y + strip.height - 26);   // RV, the last row
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().gainCh), 'rv', 'channel name picks the gain channel');
    await page.locator('[data-ep-live-gain-ch]').selectOption('all');
    await page.locator('[data-ep-live-gain=down]').click();
    const gains = await page.evaluate(() => window.epsLab.live.getState().gains);
    assert.equal(gains['his-d'], 1.5); assert.equal(gains.rv, 0.75);
    assert.equal(await page.locator('[data-ep-live-gain-val]').textContent(), '×…', 'mixed gains');
    // Pacing artifact: the calipers across a paced HRA train read the saturated bipole; RV reads its own signal.
    for (const [k, v] of [['site', 'hra'], ['s1', '600'], ['n', '3'], ['s2', '0']]) {
      if (k === 'site') await page.locator('[data-ep-live-stim=site]').selectOption(v); else await page.locator(`[data-ep-live-stim=${k}]`).fill(v);
    }
    await page.locator('[data-ep-live-action=pace]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(3000); });
    if (!(await page.evaluate(() => window.epsLab.live.getState().caliper))) await page.locator('[data-ep-live-caliper]').click();
    const unit = (strip.height - 34) / (3 * 1.55 + 9);
    const rowY = (i) => strip.y + 18 + 3 * 1.55 * unit + (i - 3 + 0.5) * unit;   // rows 3.. are the intracardiac channels
    const across = async (y) => { await page.mouse.click(strip.x + 66, y); await page.mouse.click(strip.x + strip.width - 12, y); return page.evaluate(() => window.epsLab.live.getState().caliper); };
    const hraCal = await across(rowY(3));
    assert.equal(hraCal.ch, 'hra');
    assert.ok(hraCal.amp >= 5, `paced bipole saturates: ${JSON.stringify(hraCal)}`);
    assert.match(await page.locator('.ep-live-info').textContent(), /HRA tepe-tepe ≥ 5 mV \(satürasyon\)/);
    const rvCal = await across(rowY(11));
    assert.equal(rvCal.ch, 'rv');
    assert.ok(rvCal.amp > 0.5 && rvCal.amp < 5, `RV amplitude ${rvCal.amp}`);
    assert.match(await page.locator('.ep-live-info').textContent(), /RV tepe-tepe \d\.\d\d mV/);
    // Review page by page.
    assert.equal(await page.locator('[data-ep-live-page=next]').isDisabled(), true, 'already at the current page');
    await page.locator('[data-ep-live-page=prev]').click();
    const back1 = await page.evaluate(() => window.epsLab.live.getState().back);
    assert.ok(back1 > 2000, `one page back: ${back1}`);
    assert.match(await page.locator('[data-ep-live-page-at]').textContent(), /^\d+\.\d s geride$/);
    await page.locator('[data-ep-live-page=first]').click();
    assert.ok(await page.evaluate(() => window.epsLab.live.getState().back) >= back1, 'oldest page');
    await page.locator('[data-ep-live-page=last]').click();
    assert.equal(await page.evaluate(() => window.epsLab.live.getState().back), 0);
    assert.equal(await page.locator('[data-ep-live-page-at]').textContent(), 'şimdi');

    // Drugs and coach: echo-only AVNRT is not inducible at baseline, isoproterenol (S1 below the sinus cycle) induces it.
    for (const id of ['avnrt-jump', 'avnrt-echo', 'avnrt-slow-slow', 'va-block']) assert.ok(await page.locator(`[data-ep-live-case] option[value=${id}]`).count(), `case ${id}`);
    await page.evaluate(() => window.epsLab.live.setCase('avnrt-echo'));
    assert.match(await page.locator('.ep-live-drugs .ep-pace-note').textContent(), /dekrement protokolü/);
    for (const [k, v] of [['s1', '600'], ['n', '8'], ['s2', '400'], ['s3', '0'], ['step', '10']]) await page.locator(`[data-ep-live-stim=${k}]`).fill(v);
    await page.locator('[data-ep-live-action=prog]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(180000); });
    assert.match(await page.locator('[data-ep-live-prog-summary]').textContent(), /sıçrama S2 370 · echo S2 370\. Refrakter periyoda ulaşıldı\./);
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /echo var ama taşikardi sürmedi.*İzoproterenol ile/);
    await page.locator('[data-ep-live-drug=iso]').click();
    assert.equal(await page.locator('[data-ep-live-drug=iso]').getAttribute('aria-pressed'), 'true');
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /^İzoproterenol başladı, sinüs siklusu 560 ms/);
    await page.evaluate(() => { window.epsLab.live.advance(4000); });
    assert.equal((await page.evaluate(() => window.epsLab.live.intervals())).pp, 560, 'faster sinus on isoproterenol');
    await page.locator('[data-ep-live-stim=s1]').fill('500');
    await page.locator('[data-ep-live-action=prog]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(90000); });
    assert.match(await page.locator('[data-ep-live-prog-summary]').textContent(), /taşikardi S2 300\. Taşikardi başladığı için durdu\./);
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /^İlaç altında S2 300 ms ile taşikardi başladı/);
    assert.equal(await page.locator('[data-ep-live-coach] li').count(), 3, 'run, drug and run notes');
    // F36 (Handbook 8.3C): slow pathway RF in the echo-only case leaves a residual jump without echo; the coach
    // asks for isoproterenol, then calls the result acceptable once it stays non-inducible on the drug.
    await page.evaluate(() => window.epsLab.live.setCase('avnrt-echo'));
    await page.locator('[data-ep-live-target]').selectOption('slow-pathway');
    await page.locator('[data-ep-live-rf]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(5000); });
    assert.match(await page.locator('[data-ep-live-lesion]').textContent(), /yavaş yol modifiye edildi/);
    await page.locator('[data-ep-live-stim=s1]').fill('600');
    await page.locator('[data-ep-live-action=prog]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(180000); });
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /artık AH sıçraması var, ama echo ve AVNRT yok.*İzoproterenol altında tekrarlayın/);
    await page.locator('[data-ep-live-drug=iso]').click();
    await page.locator('[data-ep-live-stim=s1]').fill('500');
    await page.locator('[data-ep-live-action=prog]').click();
    await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(180000); });   // no induction: the run goes on to the limit
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /İzoproterenol altında da indüklenmiyor.*izlemek/);
    await page.evaluate(() => window.epsLab.live.setCase('normal'));
    assert.equal(await page.locator('[data-ep-live-drug=iso]').getAttribute('aria-pressed'), 'false', 'a new case starts without drugs');
    assert.equal(await page.locator('[data-ep-live-coach] li').count(), 0);
    // Adenosine bolus (Handbook 5.1B): in WPW the window brings maximal pre-excitation and loses the H, the coach reads it once it wears off.
    await page.evaluate(() => window.epsLab.live.setCase('wpw-left'));
    assert.equal(await page.locator('[data-ep-live-bolus=adenosine]').textContent(), 'Adenozin bolusu');
    await page.locator('[data-ep-live-bolus=adenosine]').click();
    assert.equal(await page.locator('[data-ep-live-bolus=adenosine]').getAttribute('aria-pressed'), 'true', 'bolus window open');
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /^Adenozin bolusu: yaklaşık 1 s sonra AV düğüm yavaşlar/);
    await page.evaluate(() => { window.epsLab.live.advance(6000); });
    assert.equal((await page.evaluate(() => window.epsLab.live.intervals())).hv, null, 'no H inside the block');
    await page.evaluate(() => { window.epsLab.live.advance(6000); });
    assert.equal(await page.locator('[data-ep-live-bolus=adenosine]').getAttribute('aria-pressed'), 'false', 'bolus window closed');
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /preeksitasyon derecesi %70 iken blokta %100.*H görülmedi.*5\.1B/);
    assert.ok((await page.evaluate(() => window.epsLab.live.intervals())).hv != null, 'H back after the window');
    assert.ok(await page.locator('[data-ep-live-case] option[value=ort-left-nodal]').count(), 'case ort-left-nodal');
    // Handbook 6.4E (F26): JET runs from the start, a narrow QRS at a fixed RR with a normal HV and no AH.
    assert.ok(await page.locator('[data-ep-live-case] option[value=jet]').count(), 'case jet');
    await page.evaluate(() => window.epsLab.live.setCase('jet'));
    await page.evaluate(() => { window.epsLab.live.advance(6000); });
    const jetIv = await page.evaluate(() => window.epsLab.live.intervals());
    assert.equal(jetIv.rr, 400, 'JET: fixed cycle');
    assert.equal(jetIv.hv, 45, 'JET: normal HV');
    assert.equal(jetIv.ah, null, 'JET: no AH');
    // Handbook 3.2A-B (F31): three focal AT substrates; the automatic one appears only on isoproterenol,
    // and each shows the shared decision card in its hints.
    for (const id of ['at-focal', 'at-microreentry', 'at-automatic']) assert.ok(await page.locator(`[data-ep-live-case] option[value=${id}]`).count(), `case ${id}`);
    await page.evaluate(() => window.epsLab.live.setCase('at-automatic'));
    await page.evaluate(() => { window.epsLab.live.advance(4000); });
    assert.equal((await page.evaluate(() => window.epsLab.live.intervals())).rr, 800, 'automatic AT: sinus at baseline');
    await page.locator('[data-ep-live-drug=iso]').click();
    await page.evaluate(() => { window.epsLab.live.advance(5000); });
    assert.equal((await page.evaluate(() => window.epsLab.live.intervals())).rr, 374, 'automatic AT on isoproterenol');
    if (!(await page.locator('[data-ep-live-hint-list] li').count())) await page.locator('[data-ep-live-hints]').click();
    assert.match(await page.locator('[data-ep-live-hint-list]').textContent(), /Karar kartı \(el kitabı 3\.2A-B\).*Mikro-reentri.*Tetiklenmiş aktivite.*Anormal otomatisite/);
    assert.match(await page.locator('[data-ep-live-case] option[value=at-focal]').textContent(), /tetiklenmiş aktivite/);
    // Handbook 5.4 (F19): in the manifest posteroseptal case an auto-decremented HRA S2 loses the delta at 290 and starts ORT on that beat.
    await page.evaluate(() => window.epsLab.live.setCase('ort-manifest-ps'));
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    for (const [k, v] of [['s1', '600'], ['n', '8'], ['s2', '400'], ['s3', '0'], ['step', '10']]) await page.locator(`[data-ep-live-stim=${k}]`).fill(v);
    await page.locator('[data-ep-live-action=prog]').click();
    if (await page.evaluate(() => window.epsLab.live.getState().running)) await page.locator('[data-ep-live-run]').click();
    await page.evaluate(() => { window.epsLab.live.advance(90000); });
    assert.match(await page.locator('[data-ep-live-prog-summary]').textContent(), /taşikardi S2 290\. Taşikardi başladığı için durdu\./);
    assert.doesNotMatch(await page.locator('[data-ep-live-prog-summary]').textContent(), /AV nodal ERP/, 'pre-excited rows are not read as nodal block');
    assert.match(await page.locator('[data-ep-live-prog-rows] li').last().textContent(), /^S2 290: A-H \d+, delta kayboldu \(yolda antegrad blok\)/);
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /S2 290 ms'de delta kayboldu ve taşikardi aynı vuruda başladı.*5\.4/);
    await page.locator('[data-ep-live-run]').click();

    // Ring (LAO): the flutter circuit beside lead II, in the console; locked on a hidden case.
    const freezeLive = async (on) => { if ((await page.evaluate(() => window.epsLab.live.getState().running)) === on) await page.locator('[data-ep-live-run]').click(); };
    await page.evaluate(() => window.epsLab.live.setCase('flutter-cti'));
    assert.equal(await page.locator('[data-ep-live-circuit-view]').isVisible(), false, 'ring off by default');
    await page.locator('[data-ep-live-circuit]').click();
    assert.equal(await page.locator('[data-ep-live-circuit]').getAttribute('aria-pressed'), 'true');
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await page.locator('[data-ep-live-stim=s1]').fill('250');
    await page.locator('[data-ep-live-action=burst]').click();
    await freezeLive(true);
    await page.evaluate(() => { window.epsLab.live.advance(6000); });
    const ring = await page.evaluate(() => window.epsLab.live.circuit());
    assert.equal(ring.active, true, `flutter circuit drawn ${JSON.stringify(ring)}`);
    assert.ok(['septum', 'roof', 'lateral', 'cti'].includes(ring.segment));
    assert.equal(await page.locator('[data-ep-live-circuit-head]').count(), 1, 'wavefront head');
    assert.match(await page.locator('[data-ep-live-circuit-front]').textContent(), /^Dalga cephesi: /);
    assert.equal(await page.locator('.ep-circ-legend li').count(), 5, 'four limbs and the crista block in the legend');
    // F34: the functional block along the crista is drawn while the front circles the ring (Handbook 3.3A).
    assert.equal(ring.cristaBlock, true, 'crista block during flutter');
    assert.equal(await page.locator('[data-ep-live-circuit-crista]').evaluate((n) => n.style.display), '', 'crista block line visible');
    assert.ok(await page.locator('.ep-circ-trace .ep-circ-f').count() >= 4, 'lead II F wave split into limbs');
    const ringBox = await page.locator('[data-ep-live-circuit-view]').boundingBox();
    const deckBox = await page.locator('.ep-live-console').boundingBox();
    assert.ok(ringBox.x >= deckBox.x - 1 && ringBox.x + ringBox.width <= deckBox.x + deckBox.width + 1, 'ring in the console');
    assert.equal(await page.locator('[data-ep-live-circuit-replay]').isVisible(), true, 'replay offered on a frozen flutter strip');
    await page.locator('[data-ep-live-circuit-replay]').click();
    assert.equal(await page.evaluate(() => window.epsLab.live.circuit().replaying), true, 'slow replay runs');
    await page.locator('[data-ep-live-circuit-replay]').click();
    assert.equal(await page.evaluate(() => window.epsLab.live.circuit().replaying), false, 'replay stopped');
    // Teaching animation: typical (counterclockwise) cycles, then reverse typical (clockwise), then back to the live ring.
    await page.locator('[data-ep-live-circuit-demo]').click();
    assert.equal(await page.locator('[data-ep-live-circuit-demo]').getAttribute('aria-pressed'), 'true');
    await page.evaluate(() => window.epsLab.live.circuitDemo('seek', 300));
    let demo = await page.evaluate(() => window.epsLab.live.circuit());
    assert.equal(demo.demo.dir, 'ccw', `demo starts counterclockwise ${JSON.stringify(demo)}`);
    assert.match(await page.locator('[data-ep-live-circuit-front]').textContent(), /^Saat yönünün tersine \(tipik\)/);
    await page.evaluate(() => window.epsLab.live.circuitDemo('seek', 240 * 4 + 300));
    demo = await page.evaluate(() => window.epsLab.live.circuit());
    assert.equal(demo.demo.dir, 'cw', 'then clockwise');
    assert.match(await page.locator('[data-ep-live-circuit-front]').textContent(), /^Saat yönünde \(ters tipik\): DII'de pozitif/);
    await page.locator('[data-ep-live-circuit-demo]').click();
    demo = await page.evaluate(() => window.epsLab.live.circuit());
    assert.equal(demo.demo, null, 'demo stopped');
    assert.equal(demo.origin, 'flutter', 'live ring back after the demo');
    // Entrainment from the isthmus (ABL d): paced fronts on the ring, then the PPI with concealed fusion.
    await page.locator('[data-ep-live-stim=site]').selectOption('cti');
    await page.locator('[data-ep-live-maneuver=a-od]').click();
    await freezeLive(true);
    const paced = await page.evaluate(() => { const L = window.epsLab.live; for (let i = 0; i < 60; i++) { L.advance(50); const c = L.circuit(); if (c.spot === 'paced') return c; } return null; });
    assert.ok(paced && paced.entrain.fronts.includes('ortho'), `paced fronts on the ring ${JSON.stringify(paced)}`);
    assert.match(await page.locator('[data-ep-live-circuit-front]').textContent(), /^Entrainment, CTI \(ABL d\)/);
    await page.evaluate(() => window.epsLab.live.advance(4000));
    assert.match(await page.locator('[data-ep-live-circuit-entrain]').textContent(), /^CTI \(ABL d\): PPI 245 ms, PPI−TCL 5 ms → devre içi; gizli füzyon/);
    // F33: the readout and the coach name the entrainment criteria (Handbook 3.4); concealed at the isthmus.
    assert.match(await page.locator('[data-ep-live-circuit-entrain]').textContent(), /Gizli füzyon: 1\. ve 2\. ölçütün füzyonu yüzeyde görülmez/);
    await page.evaluate(() => window.epsLab.live.advance(1500));   // the maneuver reads its result once the train has returned
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /^Flutter entrainment'ı, CTI \(ABL d\), PCL 220 ms: gizli füzyon/);
    assert.equal(await page.evaluate(() => window.epsLab.live.circuit().active), true, 'the circuit runs on after the train');
    // Reset curve (Handbook 3.4) of the latest pacing site: refractory, flat reset and late zones.
    assert.equal(await page.locator('[data-ep-live-circuit-reset-box]').isVisible(), false, 'reset curve off by default');
    await page.locator('[data-ep-live-circuit-reset]').click();
    assert.equal(await page.locator('[data-ep-live-circuit-reset]').getAttribute('aria-pressed'), 'true');
    const resetState = await page.evaluate(() => window.epsLab.live.circuit().reset);
    assert.deepEqual([resetState.site, resetState.outcomes, resetState.returnCycles], ['cti', ['refractory', 'reset', 'late'], [245]], `reset curve of the CTI ${JSON.stringify(resetState)}`);
    assert.ok(await page.locator('[data-ep-live-circuit-reset-box] [data-outcome=reset]').count() > 10, 'reset points plotted');
    assert.match(await page.locator('[data-ep-live-circuit-reset-summary]').textContent(), /CTI \(ABL d\): 160–230 ms kuplajda reset; dönüş siklusu her kuplajda 245 ms/);
    await page.locator('[data-ep-live-circuit-reset]').click();
    assert.equal(await page.locator('[data-ep-live-circuit-reset-box]').isVisible(), false, 'reset curve hidden again');
    // F33: from the HRA (manifest fusion) the readout and the coach name criterion 1 and suggest the second train for criterion 2.
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await page.locator('[data-ep-live-maneuver=a-od]').click();
    await page.evaluate(() => window.epsLab.live.advance(7000));
    assert.match(await page.locator('[data-ep-live-circuit-entrain]').textContent(), /^HRA: PPI 260 ms.*Entrainment ölçütü karşılandı: 1\. ölçüt \(sabit hızda sabit füzyon, son entrain edilen vuru füzyonsuz\)/);
    assert.match(await page.locator('[data-ep-live-coach] li').first().textContent(), /^Flutter entrainment'ı, HRA, PCL 220 ms: 1\. ölçüt .* karşılandı.*2\. ölçüt için/);
    assert.equal(await page.locator('[data-ep-live-coach] li').count(), 1, 'the newer entrainment note replaces the older one');
    await page.locator('[data-app-lang-option=en]').click();
    assert.equal(await page.locator('.ep-circ-title').textContent(), 'Right atrium, LAO: tricuspid annulus');
    assert.match(await page.locator('[data-ep-live-circuit-front]').textContent(), /^Wavefront: /);
    await page.locator('[data-app-lang-option=tr]').click();
    await page.locator('[data-ep-live-surprise]').click();
    assert.equal(await page.locator('[data-ep-live-circuit]').isDisabled(), true, 'ring locked on a hidden case');
    assert.equal(await page.locator('[data-ep-live-circuit-view]').isVisible(), false);
    await page.evaluate(() => { window.epsLab.live.setCase('normal'); window.epsLab.live.advance(1200); });
    assert.equal(await page.locator('[data-ep-live-circuit-view]').isVisible(), true, 'shown again on a named case');
    assert.match(await page.locator('[data-ep-live-circuit-front]').textContent(), /^Makro-reentri yok · son atriyal aktivasyon: sinüs düğümü/);
    assert.equal(await page.evaluate(() => window.epsLab.live.circuit().cristaBlock), false, 'no crista block in sinus rhythm');
    assert.equal(await page.locator('[data-ep-live-circuit-crista]').evaluate((n) => n.style.display), 'none', 'crista block line hidden in sinus rhythm');
    // Isthmus line on the ring while RF runs, then the block check from the CS ostium; clockwise flutter.
    await page.evaluate(() => window.epsLab.live.setCase('flutter-cti'));
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await page.locator('[data-ep-live-stim=s1]').fill('250');
    await page.locator('[data-ep-live-stim=n]').fill('8');
    await page.locator('[data-ep-live-action=burst]').click();
    await freezeLive(true);
    await page.evaluate(() => window.epsLab.live.advance(6000));
    await page.locator('[data-ep-live-target]').selectOption('cti');
    await page.locator('[data-ep-live-rf]').click();
    await freezeLive(true);
    await page.evaluate(() => window.epsLab.live.advance(2000));
    assert.equal(await page.locator('.ep-circ-lesion').evaluate((n) => n.style.display !== 'none' && !n.classList.contains('is-done')), true, 'line growing during RF');
    await page.evaluate(() => window.epsLab.live.advance(3000));
    assert.equal(await page.locator('.ep-circ-lesion.is-done').count(), 1, 'line complete');
    assert.equal(await page.evaluate(() => window.epsLab.live.status().ctiBlock), true);
    await page.locator('[data-ep-live-stim=site]').selectOption('cs-prox');
    await page.locator('[data-ep-live-stim=s1]').fill('600');
    await page.locator('[data-ep-live-stim=n]').fill('3');
    await page.locator('[data-ep-live-action=burst]').click();
    await freezeLive(true);
    await page.evaluate(() => window.epsLab.live.advance(2400));
    assert.match(await page.locator('[data-ep-live-circuit-entrain]').textContent(), /^Blok kontrolü, CS 9-10 \(proksimal\): ABL d \(lateral\) 1\d\d ms, HRA önce → istmus bloklu/);
    // F60 (Handbook 8.6A): clockwise block alone prompts low lateral RA pacing; the lateral side then shows bidirectional block.
    assert.match(await page.locator('[data-ep-live-circuit-entrain]').textContent(), /Saat yönünde blok gösterildi; çift yönlü blok için düşük lateral RA'dan/);
    assert.equal(await page.evaluate(() => window.epsLab.live.circuit().dirs.verdict), 'needLra');
    await page.locator('[data-ep-live-stim=site]').selectOption('cti');
    await page.locator('[data-ep-live-action=burst]').click();
    await freezeLive(true);
    await page.evaluate(() => window.epsLab.live.advance(2400));
    assert.match(await page.locator('[data-ep-live-circuit-entrain]').textContent(), /^Blok kontrolü, CTI \(ABL d\): CS ağzı 1\d\d ms.*İki yönde de blok: çift yönlü istmus bloğu/);
    assert.equal(await page.evaluate(() => window.epsLab.live.circuit().dirs.verdict), 'bidirectional');
    // F60: the segmental line during proximal CS pacing, the Halo flip with the last gap, then the LRA prompt.
    assert.equal(await page.locator('[data-ep-live-circuit-line-box]').isVisible(), false, 'line box off by default');
    await page.locator('[data-ep-live-circuit-line]').click();
    assert.equal(await page.locator('[data-ep-live-circuit-line-box]').isVisible(), true, 'line box shown');
    assert.match(await page.locator('[data-ep-live-cti-egm]').textContent(), /^ABL d, durak 1\/9.*V baskın/);
    const cti = (k) => page.locator(`[data-ep-live-cti=${k}]`).click();
    for (let i = 0; i < 7; i++) { await cti('rf'); await cti('withdraw'); }
    let lineSt = await page.evaluate(() => window.epsLab.live.circuit().line);
    assert.equal(lineSt.verdict, 'conducts', `one gap left ${JSON.stringify(lineSt)}`);
    assert.equal(lineSt.haloOrder.at(-1), 'halo-910', 'Halo 9-10 last while the isthmus conducts');
    assert.match(await page.locator('[data-ep-live-cti-egm]').textContent(), /A baskın/);
    await cti('rf');
    lineSt = await page.evaluate(() => window.epsLab.live.circuit().line);
    assert.equal(lineSt.flipAt, 8, 'Halo flips with the 8th application');
    assert.equal(lineSt.verdict, 'cwBlock');
    assert.equal(lineSt.haloOrder.at(-1), 'halo-12', 'Halo 1-2 last after block');
    assert.match(await page.locator('[data-ep-live-cti-status]').textContent(), /Son boşluk 8\. uygulamada kapandı.*düşük lateral sağ atriyumdan \(Halo 1-2\) pace edin/);
    assert.equal(await page.locator('[data-ep-live-cti-line] line[data-done=true]').count(), 8, 'eight burnt sites on the ring');
    assert.equal(await page.locator('[data-ep-live-cti-halo] circle').count(), 10, 'Halo now and before block');
    await cti('withdraw');
    assert.match(await page.locator('[data-ep-live-cti-egm]').textContent(), /elektrogram yok: IVC/);
    await cti('lra');
    lineSt = await page.evaluate(() => window.epsLab.live.circuit().line);
    assert.equal(lineSt.verdict, 'bidirectional');
    assert.match(await page.locator('[data-ep-live-cti-status]').textContent(), /LRA-PCS 172 ms.*çift yönlü istmus bloğu.*AF'nin nüksünü önlemez/);
    await page.locator('[data-app-lang-option=en]').click();
    assert.match(await page.locator('[data-ep-live-cti-status]').textContent(), /LRA-PCS 172 ms.*bidirectional isthmus block.*does not prevent/);
    await page.locator('[data-app-lang-option=tr]').click();
    await cti('restart');
    assert.equal(await page.evaluate(() => window.epsLab.live.circuit().line.apps), 0, 'restart');
    await page.locator('[data-ep-live-circuit-line]').click();
    assert.equal(await page.locator('[data-ep-live-circuit-line-box]').isVisible(), false, 'line box hidden again');
    await page.evaluate(() => window.epsLab.live.setCase('flutter-cw'));
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await page.locator('[data-ep-live-stim=s1]').fill('250');
    await page.locator('[data-ep-live-stim=n]').fill('8');
    await page.locator('[data-ep-live-action=burst]').click();
    await freezeLive(true);
    await page.evaluate(() => window.epsLab.live.advance(6000));
    assert.equal(await page.evaluate(() => window.epsLab.live.circuit().active), true, 'clockwise circuit drawn');
    assert.match(await page.locator('.ep-circ-legend li').first().textContent(), /yukarıdan aşağı/, 'legend worded for the clockwise direction');
    assert.equal(await page.locator('.ep-circ-lesion').evaluate((n) => n.style.display), 'none', 'a new case starts without a line');
    // F34: true atypical (perimitral) flutter is not drawn on the RA ring; the view says why (Handbook Tracing 3.5).
    assert.ok(await page.locator('[data-ep-live-case] option[value=flutter-atypical]').count(), 'case flutter-atypical');
    await page.evaluate(() => window.epsLab.live.setCase('flutter-atypical'));
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await page.locator('[data-ep-live-stim=s1]').fill('230');
    await page.locator('[data-ep-live-stim=n]').fill('8');
    await page.locator('[data-ep-live-action=burst]').click();
    await freezeLive(true);
    await page.evaluate(() => window.epsLab.live.advance(6000));
    assert.equal(await page.evaluate(() => window.epsLab.live.status().flutterActive), true, 'atypical flutter induced');
    const offRing = await page.evaluate(() => window.epsLab.live.circuit());
    assert.equal(offRing.active, false, 'no front on the RA ring');
    assert.equal(offRing.offRing, true);
    assert.equal(offRing.cristaBlock, false);
    assert.match(await page.locator('[data-ep-live-circuit-front]').textContent(), /^Sol atriyal \(perimitral\) flutter: .*His A'sı HRA'dan sonra/);
    await page.locator('[data-ep-live-circuit]').click();
    assert.equal(await page.locator('[data-ep-live-circuit-view]').isVisible(), false, 'ring off');

    // Guided minimum diagnostic study (Handbook pp. 51-52): the order from the clinical stem with the rationale, six steps, the
    // results sheet filled and, with the ventricle first in the VA block case, "VA absent: AVRT/AVNRT unlikely" after step 3.
    await page.evaluate(() => window.epsLab.live.setCase('va-block'));
    assert.match(await page.locator('[data-ep-live-guide-stem]').textContent(), /SVT/);
    await page.locator('[data-ep-live-guide-order=a]').click();
    assert.match(await page.locator('[data-ep-live-guide-feedback]').textContent(), /(ventrikül uyarımıyla başlar|starts with ventricular stimulation).*(AF riski|atrial fibrillation)/);
    await page.locator('[data-ep-live-guide-order=v]').click();
    assert.match(await page.locator('[data-ep-live-guide-feedback]').textContent(), /^(Doğru|Right)/);
    await page.locator('[data-ep-live-guide-run]').click();
    assert.equal(await page.evaluate(() => window.epsLab.live.guide().status), 'running');
    assert.equal(await page.locator('[data-ep-live-guide-step=intervals]').getAttribute('data-state'), 'done', 'basic intervals read at once');
    await page.locator('[data-ep-live-run]').click();
    const mid = await page.evaluate(() => { const live = window.epsLab.live; for (let i = 0; i < 100 && !live.guide().notes.length; i++) live.advance(5000); return live.guide(); });
    assert.ok(mid.done.includes('vext') && !mid.done.includes('vabcl') && mid.notes.length === 1, `note after step 3 ${JSON.stringify(mid.done)}`);
    assert.match(await page.locator('[data-ep-live-guide-notes]').textContent(), /^(VA yok: AVRT\/AVNRT olası değil \(3\. adımdan sonra\)|VA absent: AVRT\/AVNRT unlikely \(after step 3\))/);
    await page.evaluate(() => { window.epsLab.live.advance(600000); });
    assert.equal(await page.evaluate(() => window.epsLab.live.guide().status), 'done');
    const guideLines = await page.locator('[data-ep-live-guide-sheet] li').evaluateAll((els) => els.map((e) => [e.getAttribute('data-done'), e.textContent]));
    assert.equal(guideLines.length, 6);
    assert.ok(guideLines.every(([done, text]) => done === 'true' && !/undefined|null|NaN/.test(text)), JSON.stringify(guideLines));
    assert.match(guideLines[2][1], /S1 600: VERP \d+ ms .*(VA iletim yok|no VA conduction)/);
    assert.ok(await page.locator('[data-ep-live-guide-addons] li').count() >= 1, 'add-on maneuvers listed');
    assert.equal(await page.locator('[data-ep-live-guide-steps] li[data-state=done]').count(), 6);
    await page.locator('[data-ep-live-run]').click();

    // F50 (Handbook 1.4A, 2.7C): stimulator output and threshold, sensed S2, step-up, inhibited pacing, long-short preset.
    await page.evaluate(() => window.epsLab.live.setCase('normal'));
    await freezeLive(true);
    for (const key of ['ma', 'pw', 'mode', 'dir']) assert.equal(await page.locator(`[data-ep-live-out=${key}]`).count(), 1, `output control ${key}`);
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await stimSet({ s1: 600, n: 8, s2: 0, s3: 0 });
    await page.locator('[data-ep-live-out=ma]').fill('0.5');
    if (await page.evaluate(() => window.epsLab.live.getState().caliper)) await page.locator('[data-ep-live-caliper]').click();   // the info line shows the status
    await page.locator('[data-ep-live-action=pace]').click();
    assert.match(await page.locator('.ep-live-info').textContent(), /Çıkış eşiğin altında: yalnız artefakt, yakalama yok\./);
    await freezeLive(true);
    await page.locator('[data-ep-live-out=ma]').fill('10');
    await page.locator('[data-ep-live-out-action=threshold]').click();
    await freezeLive(true);
    await page.evaluate(() => { window.epsLab.live.advance(20000); });
    const out = await page.evaluate(() => window.epsLab.live.output());
    assert.equal(out.running, false);
    assert.equal(out.thresholds.hra.value, 0.8, JSON.stringify(out));
    assert.match(await page.locator('[data-ep-live-out-result]').textContent(), /Diyastolik eşik HRA: 0\.8 mA \(2 ms\); 0\.7 mA'de yakalama yok.*iki katına.*1\.6 mA/);
    await page.locator('[data-ep-live-out-action=twice]').click();
    assert.equal(await page.locator('[data-ep-live-out=ma]').inputValue(), '1.6');
    assert.match(await page.locator('[data-ep-live-out-result]').textContent(), /Çıkış 1\.6 mA, .* iki katı \(1\.6 mA\) ya da üstü/);
    // Sensed S2 (S1 count 0): coupled to the sensed sinus beat, decremented to the atrial ERP.
    await stimSet({ n: 0, s2: 500, step: 20 });
    await page.locator('[data-ep-live-action=prog]').click();
    await freezeLive(true);
    await page.evaluate(() => { window.epsLab.live.advance(90000); });
    const sensedRun = await page.evaluate(() => window.epsLab.live.programmed());
    assert.equal(sensedRun.running, false);
    assert.ok(sensedRun.rows.length > 3 && sensedRun.rows.every((r) => r.sensed && r.sensedOk), 'sensed S2 rows');
    assert.match((await page.locator('[data-ep-live-prog-rows] li').allTextContents())[0], /^Algılanan S2 500: A-H \d+$/);
    assert.match(await page.locator('[data-ep-live-prog-summary]').textContent(), /AERP 2\d0 .*Refrakter periyoda ulaşıldı\./);
    // Step-up from the RV: from 150 ms upwards to the first capture, VERP as with the decrement.
    await page.locator('[data-ep-live-stim=site]').selectOption('rv');
    await stimSet({ n: 8, s2: 400, step: 10, limit: 150 });
    await page.locator('[data-ep-live-out=ma]').fill('10');
    await page.locator('[data-ep-live-out=dir]').selectOption('up');
    await page.locator('[data-ep-live-action=prog]').click();
    await freezeLive(true);
    await page.evaluate(() => { window.epsLab.live.advance(90000); });
    const upRun = await page.evaluate(() => window.epsLab.live.programmed());
    assert.ok(upRun.summary.stepUp && upRun.summary.erp === upRun.summary.firstCapture - 10, JSON.stringify(upRun.summary));
    assert.match(await page.locator('[data-ep-live-prog-summary]').textContent(), /^Step-up S2: VERP 2\d0 ms \(yakalamayan en uzun kuplaj\), ilk yakalama 2\d0 ms/);
    await page.locator('[data-ep-live-out=dir]').selectOption('down');
    // Inhibited continuous pacing slower than the sinus rhythm: every stimulus withheld.
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await stimSet({ s1: 1000 });
    await page.locator('[data-ep-live-out=mode]').selectOption('inhibited');
    await page.locator('[data-ep-live-action=continuous]').click();
    assert.match(await page.locator('.ep-live-info').textContent(), /İnhibe mod/);
    await freezeLive(true);
    await page.evaluate(() => { window.epsLab.live.advance(6000); });
    const contState = await page.evaluate(() => window.epsLab.live.programmed().continuous);
    assert.equal(contState.mode, 'inhibited');
    assert.ok(contState.sensed > 0, 'the pacer sensed the sinus beats');
    await page.locator('[data-ep-live-action=stop]').click();
    await page.locator('[data-ep-live-out=mode]').selectOption('fixed');
    // Long-short preset: S2 twice the drive (at most 1000 ms), S3 the drive cycle.
    await stimSet({ s1: 400 });
    await page.locator('[data-ep-live-out-action=long-short]').click();
    assert.deepEqual([await page.locator('[data-ep-live-stim=s2]').inputValue(), await page.locator('[data-ep-live-stim=s3]').inputValue()], ['800', '400']);
    await stimSet({ s1: 600, n: 8, s2: 370, s3: 0, limit: 200 });
    await freezeLive(true);

    // F51 (Handbook 3.1A): on sinus tachycardia atrial overdrive suppresses, adenosine blocks the node, nothing says "terminated".
    await page.evaluate(() => { window.epsLab.live.setCase('sinus-tachycardia'); window.epsLab.live.advance(4000); });
    assert.match(await page.locator('[data-ep-live-case] option[value=sinus-tachycardia]').textContent(), /Sinüs taşikardisi/);
    assert.ok(await page.locator('[data-ep-live-case] option[value=sinus-node-reentry]').count(), 'case sinus-node-reentry');
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await page.locator('[data-ep-live-maneuver=a-od]').click();
    await page.evaluate(() => window.epsLab.live.advance(9000));
    const stAod = await page.locator('[data-ep-live-maneuver-result]').textContent();
    assert.match(stAod, /sinüs taşikardisi\): overdrive sinüs düğümünü baskıladı/);
    assert.doesNotMatch(stAod, /(?<!\p{L})sonlandı(?!\p{L})/u, 'never "terminated" on sinus tachycardia');
    await page.locator('[data-ep-live-bolus]').click();
    await page.evaluate(() => window.epsLab.live.advance(12500));
    const stBolus = await page.locator('[data-ep-live-coach] li').first().textContent();
    assert.match(stBolus, /^Adenozin AV düğümde geçici blok yaptı.*sinüs P dalgaları/);
    assert.doesNotMatch(stBolus, /(?<!\p{L})sonlandırdı(?!\p{L})/u);
    // F55 (Handbook 1.2A iii, Tracing 3.6): AF during an SVT study. On the case's default seed the aggressive HRA train
    // (S1 200 x 10, S2 180, S3 170) starts nothing twice, then a self-terminating AF episode.
    await page.evaluate(() => { window.epsLab.live.setCase('af-incidental'); window.epsLab.live.advance(3000); });
    assert.match(await page.locator('[data-ep-live-case] option[value=af-incidental]').textContent(), /SVT çalışmasında AF/);
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await stimSet({ s1: 200, n: 10, s2: 180, s3: 170, s4: 160 });
    const afSeen = [];
    for (let k = 0; k < 3; k++) {
      await page.locator('[data-ep-live-action=pace]').click();
      afSeen.push(await page.evaluate(() => { const s = []; for (let i = 0; i < 28; i++) { window.epsLab.live.advance(500); const st = window.epsLab.live.status(); s.push(st.afActive ? (st.afSustained ? 'S' : 'a') : '.'); } return s.join(''); }));
    }
    assert.deepEqual(afSeen.map((s) => (s.includes('S') ? 'sustained' : s.includes('a') ? (s.endsWith('.') ? 'self' : 'running') : 'none')), ['none', 'none', 'self'], `AF episodes ${afSeen.join(' | ')}`);
    // F57 (Handbook 8.2A, Tracing 8.2a-ii): permanent AF, AV junction ablation. RF stopped after 9 s leaves AV conduction;
    // 15 s of continuous RF at the compact node gives complete block with a junctional escape.
    await page.evaluate(() => { window.epsLab.live.setCase('af-avj'); window.epsLab.live.advance(3000); });
    assert.match(await page.locator('[data-ep-live-case] option[value=af-avj]').textContent(), /Kalıcı AF/);
    assert.equal(await page.evaluate(() => window.epsLab.live.status().afActive), true, 'AF from the start');
    await page.locator('[data-ep-live-target]').selectOption('compact-node');
    await page.locator('[data-ep-live-rf]').click();
    assert.match(await page.locator('[data-ep-live-lesion]').textContent(), /15 s sürekli RF/);
    await page.evaluate(() => window.epsLab.live.advance(9000));
    await page.locator('[data-ep-live-rf]').click();
    await page.evaluate(() => window.epsLab.live.advance(12000));
    assert.equal(await page.evaluate(() => window.epsLab.live.status().avBlock), false, 'early stop: no block');
    await page.locator('[data-ep-live-rf]').click();
    await page.evaluate(() => window.epsLab.live.advance(15500));
    assert.equal(await page.evaluate(() => window.epsLab.live.status().avBlock), true, 'sustained RF: complete AV block');
    assert.match(await page.locator('[data-ep-live-lesion]').textContent(), /tam AV blok/);
    assert.equal(await page.locator('[data-ep-live-rf]').getAttribute('aria-pressed'), 'false', 'RF ends on the lesion');
    // F59 (Handbook 8.1B, 8.5D, 8.8A): RF at the left lateral pathway during ORT ends it on a V; stopped after 4 s the
    // pathway is only injured and conducts again after "Wait 30 min"; cryomapping the compact node blocks reversibly.
    await page.evaluate(() => { window.epsLab.live.setCase('ort-left'); });
    await page.locator('[data-ep-live-stim=site]').selectOption('rv');
    await stimSet({ s1: 600, n: 8, s2: 250, s3: 0, s4: 0 });
    await page.locator('[data-ep-live-action=pace]').click();
    await page.evaluate(() => window.epsLab.live.advance(7000));
    assert.ok((await page.evaluate(() => window.epsLab.live.intervals())).rr < 400, 'ORT induced');
    await page.locator('[data-ep-live-energy]').selectOption('rf');
    await page.locator('[data-ep-live-target]').selectOption('left-lateral');
    await page.locator('[data-ep-live-rf]').click();
    assert.match(await page.locator('[data-ep-live-lesion]').textContent(), /birkaç saniye içinde.*en az 30 s/);
    await page.evaluate(() => window.epsLab.live.advance(4000));
    assert.match(await page.locator('[data-ep-live-lesion]').textContent(), /Yol bloğu RF başladıktan 1 s sonra/);
    assert.match(await page.locator('[data-ep-live-rf-end]').textContent(), /son olay V/);
    await page.locator('[data-ep-live-rf]').click();
    assert.match(await page.locator('[data-ep-live-lesion]').textContent(), /30 dk bekleyip/);
    assert.equal(await page.evaluate(() => window.epsLab.live.status().ap), false, 'injured pathway blocked');
    await page.locator('[data-ep-live-wait]').click();
    assert.match(await page.locator('[data-ep-live-lesion]').textContent(), /30 dk sonra iletim geri döndü: Sol lateral/);
    assert.equal(await page.evaluate(() => window.epsLab.live.status().ap), true, 'conduction back after the wait');
    await page.locator('[data-ep-live-energy]').selectOption('cryo-map');
    assert.equal(await page.locator('[data-ep-live-target] option[value=cti]').evaluate((n) => n.disabled), true, 'no cryo at the CTI');
    assert.equal(await page.locator('[data-ep-live-rf]').textContent(), 'Kriyo başlat');
    await page.locator('[data-ep-live-target]').selectOption('compact-node');
    await page.locator('[data-ep-live-rf]').click();
    await page.evaluate(() => window.epsLab.live.advance(5000));
    assert.equal(await page.evaluate(() => window.epsLab.live.status().avBlock), true, 'AV block during cryomapping');
    assert.match(await page.locator('[data-ep-live-lesion]').textContent(), /Kriyo etkisi 3 s'de: AV blok/);
    await page.locator('[data-ep-live-rf]').click();
    await page.evaluate(() => window.epsLab.live.advance(3000));
    assert.equal(await page.evaluate(() => window.epsLab.live.status().avBlock), false, 'AV conduction back after rewarming');
    assert.match(await page.locator('[data-ep-live-lesion]').textContent(), /geri dönüşlü/);
    await page.locator('[data-ep-live-energy]').selectOption('rf');
    await page.locator('[data-ep-live-stim=site]').selectOption('hra');
    await stimSet({ s1: 600, n: 8, s2: 370, s3: 0, s4: 0 });
    await page.locator('[data-ep-section=svt]').click();
    assert.match(await page.locator('[data-svt-sinus] h4').textContent(), /Sinüs bölgesi taşikardileri \(el kitabı 3\.1/);
    assert.equal(await page.locator('[data-svt-sinus] li').count(), 4, 'SVT tab: sinus region card');

    // AF mapping: Space plays and pauses the activation / phase map (a focused button is not pressed); no playback on the DF map.
    await page.locator('[data-ep-section=afmap]').click();
    await page.waitForFunction(() => window.epsLab.panel.afmap.getState().active);
    await page.locator('[data-afmap-truth]').focus();
    const truthBefore = await page.evaluate(() => window.epsLab.panel.afmap.getState().truth);
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.panel.afmap.getState().playing), true, 'Space plays the AF map');
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.panel.afmap.getState().playing), false, 'Space pauses the AF map');
    assert.equal(await page.evaluate(() => window.epsLab.panel.afmap.getState().truth), truthBefore, 'the focused button is not pressed');
    await page.evaluate(() => window.epsLab.panel.afmap.set({ map: 'df' }));
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.epsLab.panel.afmap.getState().playing), false, 'DF map: nothing to play');
    // F54 substrate levers (Handbook 3.6A): only in the multiple wavelet scenario; ERP x 1.6 ends AF, a shorter ERP keeps it.
    assert.equal(await page.locator('[data-afmap-erp]').isVisible(), false, 'rotor scenario: no ERP lever');
    await page.locator('[data-afmap-scenario]').selectOption('wavelets');
    assert.equal(await page.locator('[data-afmap-erp] option').count(), 5, 'five ERP steps');
    assert.equal(await page.locator('[data-afmap-cv] option').count(), 3, 'three CV steps');
    assert.match(await page.locator('[data-afmap-readout]').textContent(), /Dalga boyu \(CV × ERP\)\d+\.\d mm/);
    await page.locator('[data-afmap-erp]').selectOption('1.6');
    assert.equal(await page.evaluate(() => window.epsLab.panel.afmap.getState().erp), 1.6);
    const longErp = await page.locator('[data-afmap-readout]').textContent();
    assert.match(longErp, /SonuçAF sonlandı/, 'ERP x 1.6: AF ends');
    assert.match(longErp, /AF'nin bittiği an\d+ ms/);
    assert.match(await page.locator('[data-afmap-verdict]').textContent(), /yeterli sayıda dalgacık sığmıyor/);
    await page.locator('[data-afmap-erp]').selectOption('0.8');
    assert.match(await page.locator('[data-afmap-readout]').textContent(), /SonuçAF sürüyor/, 'ERP x 0.8: AF persists');
    assert.match(await page.locator('[data-afmap-verdict]').textContent(), /Kısa dalga boyu/);
    await page.locator('[data-afmap-scenario]').selectOption('rotor');
    assert.equal(await page.evaluate(() => window.epsLab.panel.afmap.getState().erp), 1, 'scenario change resets the levers');

    assert.deepEqual(errors, []);
    console.log('PASS ep-live-browser: full-screen workstation, Space freeze, wave names on/off (live, frozen, lessons, remembered), ladder on the channels, ladder diagram on/off, TR/EN switch, sweeping monitor, S2-induced AVNRT, freeze + review + calipers, cardioversion, hidden case quiz and hints, flutter + CTI RF, His-refractory PVC, V overdrive verdict, AVBCL protocol, incremental pacing with AH jump and PR > PP, VT induction protocol (scar VT stops at stage 2, normal heart not inducible with a polymorphic run that is not VT; induced VT 12-lead snapshot with the V1 terminal name, clinical vs nonclinical classification against the clinical VT record, none without VT), auto-decrement S2 from a CS bipole (ERPs) and in AVNRT (jump, echo, induction), RV decrement in dual retrograde pathways (VH and HA columns, HA jump, CS 9-10, V\' echo, coach), RV decrement with a concealed left pathway (concentric, eccentric, late concentric rows and coach), initiating AH in the coach, continuous pacing with live S1 change and heart rate, per-channel gain, saturating pacing artifact and caliper amplitude, page-by-page review, drugs (isoproterenol) with the coach on an echo-only AVNRT, adenosine bolus in WPW read by the coach, Space play / pause on the AF map, AF map ERP lever (x 1.6 ends AF, x 0.8 keeps it), LAO flutter ring (circuit with coloured lead II in the console, slow replay, CTI entrainment with concealed fusion, entrainment criteria named by the readout and the coach (concealed at the CTI, criterion 1 from the HRA), isthmus line and block check, clockwise flutter, crista functional block only during flutter, atypical perimitral flutter off the RA ring, EN, locked on a hidden case, sinus origin); incremental pacing to 300 ms, VA WCL 330 ms (node), HV block at 440 ms in His-Purkinje disease; SNRT series 800-350 with TRT and not measurable without overdrive, SACT 75 ms; guided minimum protocol (order feedback, six steps, results sheet filled, VA absent after step 3 in the VA block case); F50 stimulator output (no capture below threshold, threshold test 0.8 mA at the HRA, 2x threshold), sensed S2, RV step-up VERP, inhibited continuous pacing, long-short preset; F51 sinus tachycardia (overdrive suppresses, adenosine AV block with P waves on, never terminated) and the SVT tab sinus region card; F59 RF during ORT ends on a V, injured pathway back after the 30-minute wait, reversible cryomapping AV block');
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
