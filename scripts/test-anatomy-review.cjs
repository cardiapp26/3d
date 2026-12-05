/**
 * Anatomy review fixes in the browser: RV and LV modes under Anatomy (one
 * chamber with its valves), the Eustachian valve and Chiari network in the RA
 * mode, "Coumadin ridge" and the posterior tricuspid leaflet naming, named
 * coronary side branches (D1 proximal to S1; hovering or clicking a branch
 * names it) and TTE presets without the pulmonary valve / PA / SVC where the
 * textbook view has none.
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const APP = (process.env.APP_URL || 'http://localhost:5173/').replace(/\/$/, '');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const open = async (hash) => {
      await page.goto(`${APP}/${hash}`);
      await page.waitForSelector('#viewport[data-model-ready=true]');
      await page.waitForTimeout(400);
    };
    const allLabels = async () => {
      await page.evaluate(() => { window.heart.setSceneLabelMode('all'); });
      await page.waitForTimeout(200);
      return page.locator('.scene-label:not([hidden])').allTextContents();
    };
    const visibleIds = () => page.evaluate(() => [...new Set(window.heart.getState().structures.filter((s) => s.visible).map((s) => s.valveId))].sort());

    // 1. Anatomy menu order and the two ventricle modes.
    await open('#/mode/anatomy');
    const anatomyMenu = await page.locator('[data-mode-group=modeGroupAnatomy] .mode-group-menu [data-mode]').evaluateAll((els) => els.map((e) => e.dataset.mode));
    assert.deepEqual(anatomyMenu, ['anatomy', 'atria', 'ra', 'rv', 'lv', 'defects'], 'RV and LV sit under Anatomy');
    await open('#/mode/rv');
    assert.match(await page.locator('#scene-context').textContent(), /^04 · Sağ ventrikül/);
    assert.deepEqual(await visibleIds(), ['moderator-band', 'pulmonary-valve', 'rv', 'rv-papillary', 'tricuspid', 'tricuspid-annulus'], 'RV mode shows the RV with its valves and the moderator band');
    // The moderator band runs along the RBB from the septum to the anterior papillary base.
    const band = await page.evaluate(() => {
      const h = window.heart, path = h.getMeshes('moderator-band')[0].userData.path;
      const rbb = h.scene.getObjectByName('Right bundle branch');
      const pts = []; const p = rbb.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 7) pts.push([p.getX(i), p.getY(i), p.getZ(i)]);
      const near = (q) => Math.min(...pts.map((r) => Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2])));
      const len = path.slice(1).reduce((s, q, k) => s + Math.hypot(q[0] - path[k][0], q[1] - path[k][1], q[2] - path[k][2]), 0);
      return { len, ends: [near(path[0]), near(path[path.length - 1])] };
    });
    assert.ok(band.len > 0.3 && band.len < 1, `moderator band length (${band.len.toFixed(2)})`);
    assert.ok(band.ends.every((d) => d < 0.08), `band ends on the RBB (${band.ends.map((d) => d.toFixed(3))})`);
    await page.hover('.workspace > aside');
    assert.equal(await page.locator('#rv-tools').isVisible(), true);
    assert.equal(await page.locator('#layers').isVisible(), false);
    await page.hover('.workspace > aside');
    await page.locator('[data-chamber-wall=rv]').fill('40');
    assert.ok((await page.evaluate(() => window.heart.getState().wallCuts.rv)) > 0.39, 'the RV wall slider cuts the RV');
    await page.hover('.workspace > aside');
    await page.locator('[data-chamber-focus=tricuspid]').click();
    assert.match(await page.locator('#structure-title').textContent(), /Triküspit/);
    // RVOT superior section (Miyazaki 2026; Aronis 2026): six segments, neighbours, cut below the pulmonary valve.
    await page.hover('.workspace > aside');
    await page.locator('[data-rvot-section] > label').click();
    const section = await page.evaluate(() => window.heart.getRvotSection());
    assert.equal(section.on, true, 'RVOT section on');
    for (const id of ['anterior', 'lateral', 'posterolateral', 'posterior', 'medial', 'septal']) assert.ok((section.counts[id] || 0) > 30, `segment ${id} has vertices (${section.counts[id]})`);
    assert.ok(section.cap?.visible && section.cap.rings >= 1 && section.cap.points > 50, `filled cut face drawn (${JSON.stringify(section.cap)})`);
    const beat = await page.evaluate(async () => { window.heart.setBeating(true); await new Promise(r => setTimeout(r, 400)); const s = window.heart.getRvotSection().cap; window.heart.setBeating(false); window.heart.seekCycle(0); return s; });
    assert.ok(beat.visible && beat.rings >= 1, 'cut face follows the beating heart');
    const sectionIds = await visibleIds();
    for (const id of ['rv', 'lv', 'aorta', 'lad', 'rca', 'rcc']) assert.ok(sectionIds.includes(id), `section shows neighbour ${id}`);
    assert.ok(!sectionIds.includes('pulmonary-valve') && !sectionIds.includes('tricuspid'), 'pulmonary root and tricuspid removed from the superior view');
    await page.hover('.workspace > aside');
    await page.locator('[data-rvot-section-segment=septal]').click();
    assert.equal((await page.evaluate(() => window.heart.getRvotSection())).segment, 'septal');
    assert.match(await page.locator('[data-rvot-section-card]').textContent(), /sağ dal bloğu/);
    await page.locator('[data-rvot-section-segment=posterior]').click();
    await page.locator('[data-rvot-section-variant=absent]').click();
    assert.match(await page.locator('[data-rvot-section-variant-box]').textContent(), /candy cane/);
    assert.equal((await page.evaluate(() => window.heart.getRvotSection())).variant, 'absent', 'posterior free wall variant reaches the 3D section (Figs. 10-12)');
    await page.locator('[data-rvot-section-camera=posterior]').click();
    const posteriorIds = await visibleIds();
    assert.ok(posteriorIds.includes('pa') && posteriorIds.includes('pulmonary-valve'), 'posterior view shows the uncut pulmonary root (Figs. 11-12 A-B)');
    assert.equal((await page.evaluate(() => window.heart.getRvotSection())).cap.visible, false, 'no cut face in the posterior view');
    assert.ok((await page.evaluate(() => window.heart.getMeshes('lad')[0].material.opacity)) < 0.3, 'coronaries faded in the posterior view');
    await page.locator('[data-rvot-section-camera=superior]').click();
    await page.locator('[data-rvot-section-variant=present]').click();
    await page.locator('[data-rvot-section] > label').click();
    assert.equal((await page.evaluate(() => window.heart.getRvotSection())).on, false);
    assert.equal((await page.evaluate(() => window.heart.getRvotSection())).cap.visible, false, 'cut face hidden with the section off');
    assert.deepEqual(await visibleIds(), ['moderator-band', 'pulmonary-valve', 'rv', 'rv-papillary', 'tricuspid', 'tricuspid-annulus'], 'section off restores the RV mode');
    // Miyazaki 2026 Figure 2: RV regions, crest and septomarginal trabeculation; exclusive with the RVOT section.
    await page.hover('.workspace > aside');
    await page.locator('[data-rv-fig2] > label').click();
    const fig2 = await page.evaluate(() => window.heart.getRvFigure2());
    assert.equal(fig2.on, true, 'Figure 2 view on');
    for (const id of ['inflow', 'outflow', 'apical', 'crest', 'smt']) assert.ok((fig2.counts[id] || 0) > 50, `Figure 2 region ${id} (${fig2.counts[id]})`);
    assert.ok(fig2.wallCut > 0.4, 'free wall opened');
    assert.equal(await page.locator('[data-chamber-wall=rv]').inputValue(), '45', 'RV slider follows the opened wall');
    await page.hover('.workspace > aside');
    await page.locator('[data-rvot-section] > label').click();
    assert.equal((await page.evaluate(() => window.heart.getRvFigure2())).on, false, 'the RVOT section replaces the Figure 2 view');
    assert.equal(await page.locator('[data-rv-fig2-toggle]').isChecked(), false);
    await page.locator('[data-rvot-section] > label').click();
    await page.evaluate(() => { window.heart.setWallCut('rv', 0); });
    // Miyazaki 2026 Figure 3A-B: electrodes on the chest frame, RVOT/LVOT crisscross, exclusive with the other RV views.
    await page.hover('.workspace > aside');
    await page.locator('[data-rv-fig3] > label').click();
    const fig3 = await page.evaluate(() => window.heart.getRvFigure3());
    assert.equal(fig3.on, true, 'Figure 3 view on');
    const e = fig3.measures.electrodes;
    assert.ok(e.V1[0] < e.V2[0] && Math.abs(e.V1[1] - e.V2[1]) < 1e-9, 'V1 right and V2 left of the sternum at one level');
    assert.ok(e.V4[1] < e.V2[1] && e.V4[0] > e.V2[0] && Math.abs(e.V3[0] - (e.V2[0] + e.V4[0]) / 2) < 1e-9, 'V4 lower and lateral, V3 midway');
    assert.ok(fig3.measures.rvotAxis.superior && fig3.measures.rvotAxis.posterior, 'RVOT axis runs posterosuperiorly');
    assert.ok(fig3.measures.lvotAxis.superior && fig3.measures.lvotAxis.right, 'LVOT axis runs right superiorly');
    assert.ok(fig3.measures.crossAngle > 30, `outflow axes cross (${fig3.measures.crossAngle.toFixed(0)}°)`);
    assert.match(await page.locator('[data-rv-fig3-measure]').textContent(), /V2/);
    // Figure 3C axial levels from above.
    for (const level of ['root', 'high', 'low']) {
      await page.hover('.workspace > aside');
      await page.locator(`[data-rv-fig3-level=${level}]`).click();
      const f = await page.evaluate(() => window.heart.getRvFigure3());
      assert.equal(f.level, level);
      assert.ok(f.caps.visible && f.caps.rv >= 1 && f.caps.aorta >= 1, `${level}: RV and aortic cut faces (${JSON.stringify(f.caps)})`);
    }
    const lv = await page.evaluate(() => window.heart.getRvFigure3().levels);
    assert.ok(lv.root > lv.high && lv.high > lv.low, 'levels descend from the pulmonary root to the low RVOT');
    assert.ok((await page.evaluate(() => window.heart.getRvFigure3())).caps.lv >= 1, 'low RVOT level cuts the LVOT');
    await page.locator('[data-rv-fig3-level=front]').click();
    assert.equal((await page.evaluate(() => window.heart.getRvFigure3())).caps.visible, false);
    assert.ok((await visibleIds()).includes('aorta') && (await visibleIds()).includes('pa'), 'great arteries shown');
    await page.hover('.workspace > aside');
    await page.locator('[data-rv-fig2] > label').click();
    assert.equal((await page.evaluate(() => window.heart.getRvFigure3())).on, false, 'Figure 2 replaces Figure 3');
    await page.locator('[data-rv-fig2] > label').click();
    await page.evaluate(() => { window.heart.setWallCut('rv', 0); });
    await open('#/mode/lv');
    assert.deepEqual(await visibleIds(), ['lcc', 'lv', 'lv-papillary', 'mitral', 'mitral-annulus', 'ncc', 'rcc'], 'LV mode shows the LV, mitral valve and aortic cusps');
    // A structure of another chamber is not selectable in a chamber mode.
    await page.locator('#structure-select').evaluate((s) => { s.value = 'ra'; s.dispatchEvent(new Event('change')); });
    assert.match(await page.locator('#structure-title').textContent(), /Sol ventrikül/);

    // 2. RA: Eustachian valve and Chiari network, labelled, with focus buttons.
    await open('#/mode/ra');
    const ra = await visibleIds();
    for (const id of ['ra', 'crista-terminalis', 'eustachian-valve']) assert.ok(ra.includes(id), `${id} shown in RA mode`);
    assert.ok(!ra.includes('chiari-network'), 'the Chiari network (a variant) is off by default');
    const labels = await allLabels();
    assert.ok(labels.includes('Östaki kapağı') && !labels.includes('Chiari ağı (varyant)'), `RA labels: ${labels}`);
    await page.hover('.workspace > aside');
    await page.locator('[data-chamber-focus=chiari-network]').click();
    await page.hover('.workspace > aside');
    assert.ok((await visibleIds()).includes('chiari-network') && await page.locator('[data-chiari-network]').isChecked(), 'picking the Chiari network switches it on');
    assert.ok((await allLabels()).includes('Chiari ağı (varyant)'), 'and labels it');
    assert.match(await page.locator('#structure-title').textContent(), /Chiari ağı/);
    const valve = await page.evaluate(() => {
      const v = window.heart.getMeshes('eustachian-valve')[0].userData;
      const len = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0);
      return { base: len(v.base), height: Math.max(...v.base.map((p, i) => Math.hypot(p[0] - v.edge[i][0], p[1] - v.edge[i][1], p[2] - v.edge[i][2]))) };
    });
    assert.ok(valve.base > 0.4 && valve.base < 1.3, `valve along the caval rim (${valve.base.toFixed(2)})`);
    assert.ok(valve.height > 0.1 && valve.height < 0.25, 'crescent height');

    // 3. Naming.
    await open('#/mode/atria');
    assert.ok((await allLabels()).includes('Coumadin ridge'));
    assert.match(await page.locator('#structure-select option[value=coumadin-ridge]').textContent(), /^Coumadin ridge/);
    assert.match(await page.locator('#structure-select option[value=tricuspid-inferior]').textContent(), /^Posterior triküspit/);

    // 4. Coronary branches: D1 proximal to S1, names on hover and click.
    await open('#/mode/anatomy');
    const order = await page.evaluate(async () => {
      const cb = await import('/src/coronary-branches.js');
      const h = window.heart;
      const lm = h.getMeshes('lm')[0];
      lm.geometry.computeBoundingBox();
      const tree = cb.arteryTree(cb.tubeComponents(h.getMeshes('lad')[0].geometry), lm.geometry.boundingBox.getCenter(lm.position.clone()));
      const lv = h.getMeshes('lv')[0].geometry, rv = h.getMeshes('rv')[0].geometry;
      lv.computeBoundingBox(); rv.computeBoundingBox();
      const toward = lv.boundingBox.getCenter(lm.position.clone()).sub(rv.boundingBox.getCenter(lm.position.clone()));
      const d1 = cb.ladBranchKinds(tree, toward).find((b) => b.kind === 'diagonal').node.arc;
      const septals = cb.tubeComponents(h.getMeshes('septal')[0].geometry).map((c) => cb.takeoffOnTrunk(tree, c));
      const lcx = cb.arteryTree(cb.tubeComponents(h.getMeshes('lcx')[0].geometry), lm.geometry.boundingBox.getCenter(lm.position.clone()));
      const om1 = Math.min(...lcx.nodes.filter((n) => n.parent === lcx.trunkIndex).map((n) => n.arc));
      return { d1: d1 / tree.arc.at(-1), s1: Math.min(...septals) / tree.arc.at(-1), om1: om1 / lcx.arc.at(-1), moves: h.atlasAdjustments().branchMoves, names: h.getMeshes('lad')[0].userData.branches.names.map((n) => n.abbr),
        drawn: h.getMeshes('lad').filter((m) => m.userData.provenance === 'schematic').map((m) => ({ names: m.userData.branches.names.map((n) => n.abbr), takeoffs: m.userData.takeoffs, visible: m.visible })) };
    });
    // Proximal LAD ends at D1 / S1, proximal LCX at OM1: the branches leave in the proximal third.
    assert.ok(order.d1 < 0.33, `D1 at ${order.d1.toFixed(2)} of the LAD`);
    assert.ok(order.s1 < order.d1 + 0.05, `S1 (${order.s1.toFixed(2)}) next to or before D1 (${order.d1.toFixed(2)})`);
    assert.ok(order.om1 < 0.4, `OM1 at ${order.om1.toFixed(2)} of the LCX`);
    assert.ok(order.moves.lad.length >= 1 && order.moves.lcx.length >= 1, 'branch moves are recorded as an atlas adjustment');
    assert.ok(order.names.includes('D1'), `LAD names: ${order.names}`);
    // The atlas diagonals are stubs in the groove: schematic D1 / D2 run over the anterolateral LV wall.
    assert.equal(order.drawn.length, 1, 'one schematic diagonal mesh, registered with the LAD');
    assert.deepEqual(order.drawn[0].names, ['D1', 'D2', 'D1', 'D2'], 'D1, D2 and their side twigs');
    assert.ok(order.drawn[0].visible, 'the diagonals show with the LAD');
    assert.ok(order.drawn[0].takeoffs[0] < 0.33 && order.drawn[0].takeoffs[1] > order.drawn[0].takeoffs[0] && order.drawn[0].takeoffs[1] < 0.6, `D1 proximal-to-mid, D2 mid LAD (${order.drawn[0].takeoffs})`);
    // Pick on a still camera (the opening fly-to must have settled).
    await page.waitForFunction(() => document.querySelector('#viewport')?.dataset.cameraSettled !== 'false');
    await page.waitForTimeout(300);
    // D1 now leaves near the base: try points along it until one is in view and names the branch.
    const targets = await page.evaluate(() => {
      const m = window.heart.getMeshes('lad')[0], t = m.userData.branches, pos = m.geometry.attributes.position;
      const k = t.names.findIndex((n) => n.tr === '1. diagonal dal (D1)');
      const verts = [...t.byVertex.keys()].filter((i) => t.byVertex[i] === k);
      return [0.5, 0.65, 0.8, 0.35, 0.9, 0.2].map((f) => {
        const mid = verts[Math.floor(verts.length * f / 12) * 12];
        const c = [0, 0, 0];
        for (let j = 0; j < 12; j++) { c[0] += pos.getX(mid + j) / 12; c[1] += pos.getY(mid + j) / 12; c[2] += pos.getZ(mid + j) / 12; }
        return window.heart.screenPoint(c);
      });
    });
    let target = null;
    for (const p of targets) {
      await page.mouse.move(p.x, p.y);
      await page.waitForTimeout(150);
      if (/LAD · 1\. diagonal dal \(D1\)/.test(await page.locator('#hover-badge').textContent())) { target = p; break; }
    }
    assert.ok(target, 'hover names the branch at some point along D1');
    await page.mouse.click(target.x, target.y);
    await page.waitForTimeout(150);
    assert.match(await page.locator('#structure-title').textContent(), /1\. diagonal dal \(D1\)/, 'click names the branch');
    // The schematic D2 over the LV wall is named on hover too (LAO view: the anterolateral LV wall faces the camera).
    await page.evaluate(() => window.heart.setView('lao'));
    await page.waitForTimeout(300);
    await page.waitForFunction(() => document.querySelector('#viewport')?.dataset.cameraSettled !== 'false');
    await page.waitForTimeout(300);
    const d2Points = await page.evaluate(() => {
      // Current (beating) vertex positions of the D2 tube: the mean of a short stretch lies on its centreline.
      const m = window.heart.getMeshes('lad').find((x) => x.userData.provenance === 'schematic');
      const t = m.userData.branches, pos = m.geometry.attributes.position;
      const verts = [...t.byVertex.keys()].filter((i) => t.byVertex[i] === 1);
      return [0.5, 0.35, 0.65, 0.8, 0.2].map((f) => {
        const at = Math.floor(verts.length * f), c = [0, 0, 0], n = 60;
        for (let j = 0; j < n; j++) { const v = verts[at + j]; c[0] += pos.getX(v) / n; c[1] += pos.getY(v) / n; c[2] += pos.getZ(v) / n; }
        return window.heart.screenPoint(c);
      });
    });
    let d2Named = false;
    const d2Seen = [];
    for (const p of d2Points) {
      await page.mouse.move(p.x, p.y);
      await page.waitForTimeout(150);
      const badge = await page.locator('#hover-badge').textContent();
      d2Seen.push(`${Math.round(p.x)},${Math.round(p.y)}: ${badge}`);
      if (/LAD · 2\. diagonal dal \(D2\)/.test(badge)) { d2Named = true; break; }
    }
    assert.ok(d2Named, `hover names the schematic D2 (${d2Seen.join(' | ')})`);
    const rcaNames = await page.evaluate(() => window.heart.getMeshes('rca')[0].userData.branches.names.map((n) => n.abbr));
    assert.ok(rcaNames.includes('Konus') && rcaNames.includes('AM'), `RCA names: ${rcaNames}`);
    const lcxNames = await page.evaluate(() => window.heart.getMeshes('lcx')[0].userData.branches.names.map((n) => n.abbr));
    assert.ok(lcxNames.includes('OM1'), `LCX names: ${lcxNames}`);

    // 4b. Ventricle wall regions: coloured in the LV/RV modes, named on hover; the aortic valve opens in ejection.
    await open('#/mode/lv');
    const lvState = await page.evaluate(() => {
      const m = window.heart.getMeshes('lv')[0];
      return { colours: m.material.vertexColors, names: m.userData.branches.names.map((n) => n.abbr) };
    });
    assert.equal(lvState.colours, true, 'LV mode colours the AHA segments');
    for (let n = 1; n <= 16; n++) assert.ok(lvState.names.includes(String(n)), `segment ${n}`);
    assert.ok(lvState.names.includes('LVOT'));
    await page.hover('.workspace > aside');
    await page.locator('#lv-tools [data-ventricle-regions]').uncheck();
    assert.equal(await page.evaluate(() => window.heart.getMeshes('lv')[0].material.vertexColors), false, 'the toggle removes the colours');
    await page.hover('.workspace > aside');
    await page.locator('#lv-tools [data-ventricle-regions]').check();
    await open('#/mode/rv');
    const rvNames = await page.evaluate(() => window.heart.getMeshes('rv')[0].userData.branches.names.map((n) => n.key));
    assert.deepEqual(rvNames.sort(), ['rv-anterior', 'rv-apical', 'rv-inferior', 'rv-inlet', 'rv-rvot', 'rv-septal']);
    await open('#/mode/anatomy');
    const aortic = await page.evaluate(() => {
      const h = window.heart;
      const read = () => h.getMeshes('ncc').map((m) => Array.from(m.geometry.attributes.position.array));
      h.seekCycle(0); const shut = read();
      h.seekCycle(0.6); const open = read();
      let max = 0;
      shut.forEach((arr, k) => { for (let i = 0; i < arr.length; i += 3) max = Math.max(max, Math.hypot(arr[i] - open[k][i], arr[i + 1] - open[k][i + 1], arr[i + 2] - open[k][i + 2])); });
      return max;
    });
    assert.ok(aortic > 0.15, `the NCC free edge moves toward the sinus wall in ejection (${aortic.toFixed(2)})`);

    // 5. TTE: no pulmonary trunk or SVC in PLAX, no PA in A2C, no pulmonary valve in A3C.
    await open('#/mode/echo');
    const lengths = await page.evaluate(() => Object.fromEntries(['plax', 'a2c', 'a3c'].map((v) => { window.cardiaEcho.selectView(v); return [v, window.cardiaEcho.getResult()]; })));
    for (const [view, absent] of [['plax', ['pa', 'svc']], ['a2c', ['pa', 'pulmonary-valve']], ['a3c', ['pulmonary-valve']]]) {
      for (const id of absent) assert.ok(!(lengths[view].lengths[id] > 0), `${view} without ${id}`);
      assert.deepEqual(lengths[view].missing, [], `${view} keeps its structures`);
    }
    await page.evaluate(() => window.cardiaEcho.selectView('plax'));
    assert.match(await page.locator('.echo-ice-info').first().textContent(), /pulmoner kapak görülmez/);
    // LV segments and leaflets in the cut (ASE 16-segment model).
    for (const [view, segments] of [['a4c', ['3', '9', '6', '12']], ['a2c', ['4', '10', '1', '7']], ['a3c', ['2', '8', '5', '11']], ['psax-mv', ['1', '2', '3', '4', '5', '6']], ['psax-pm', ['7', '8', '9', '10', '11', '12']]]) {
      await page.evaluate((v) => window.cardiaEcho.selectView(v), view);
      const line = await page.locator('.echo-parts').textContent();
      const lv = (line.match(/LV ([^|]*)/) || [])[1]?.split('·').map((x) => x.trim()) || [];
      for (const n of segments) assert.ok(lv.includes(n), `${view} shows LV segment ${n}: ${line}`);
    }
    await page.evaluate(() => window.cardiaEcho.selectView('a3c'));
    // The box sits in the collapsed display settings.
    await page.locator('[data-echo-control=parts]').evaluate((box) => { box.checked = false; box.dispatchEvent(new Event('change')); });
    assert.equal(await page.locator('.echo-parts').isVisible(), false, 'the parts toggle hides the list');

    // Quick label switches; with labels off the pointer names the contour and its part.
    await open('#/mode/echo');
    const hover = await page.evaluate(() => {
      window.cardiaEcho.selectView('a4c');
      for (const key of ['labels', 'parts']) {
        const b = document.querySelector(`[data-echo-quick=${key}]`);
        if (b.getAttribute('aria-pressed') === 'true') b.click();
      }
      const st = window.cardiaEcho.getState();
      const c = document.querySelector('.echo-canvas'), r = c.getBoundingClientRect(), tip = document.querySelector('.echo-tip');
      const found = new Set();
      for (let y = r.top + 20; y < r.bottom; y += 7) for (let x = r.left + 10; x < r.right; x += 7) {
        c.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, bubbles: true }));
        if (!tip.hidden) found.add(tip.textContent);
      }
      return { labels: st.labels, parts: st.parts, found: [...found] };
    });
    assert.equal(hover.labels, false); assert.equal(hover.parts, false);
    assert.ok(hover.found.some((t) => /Bazal inferoseptal \(3\)/.test(t)), `pointer names LV segments: ${hover.found}`);
    assert.ok(hover.found.some((t) => /Septal yaprakçık \(STL\)/.test(t)), 'and leaflets');
    assert.ok(hover.found.includes('Sağ atriyum (RA)'), 'and structures');

    // Echo review fixes: no angle on the view buttons, no target hint in a task, a start pose independent of the target.
    await open('#/mode/tee');
    const buttons = await page.locator('[data-echo-view]').allTextContents();
    assert.ok(buttons.length === 12 && buttons.every((t) => !t.includes('°')), `TEE buttons without angles: ${buttons}`);
    for (const seed of [3, 11]) {
      const task = await page.evaluate((sd) => {
        window.cardiaEcho.startTask('tee', { seed: sd });
        const st = window.cardiaEcho.getState();
        return { sub: document.querySelector('.echo-sub')?.textContent || '', flexion: st.tee.flexion, lateral: st.tee.lateralFlexion, target: st.task.target };
      }, seed);
      assert.ok(!task.sub.includes('°'), `task subtitle hides the atlas angle (${task.sub})`);
      assert.equal(task.flexion, 0, `TEE task starts with neutral flexion (target ${task.target})`);
      assert.equal(task.lateral, 0);
    }
    await open('#/mode/ice');
    // The ICE task starts near the home pose of the target's chamber (RA, LA or LV), whatever the target.
    const ice = await page.evaluate(async () => {
      const V = await import('/src/echo-views.js');
      window.cardiaEcho.startTask('ice', { seed: 5 });
      const st = window.cardiaEcho.getState();
      const home = { la: 'ice-la-home', lv: 'ice-lv-inferior' }[V.icePosition(V.viewById(st.task.target))] || 'ice-home';
      const h = V.icePreset(home);
      return { advance: st.ice.advance, home: h.advance, ap: st.ice.anteroposterior - h.anteroposterior, lr: st.ice.leftRight - h.leftRight, target: st.task.target };
    });
    assert.ok(Math.abs(ice.advance - ice.home) <= 0.081, `ICE task starts near its chamber's home (${ice.advance} vs ${ice.home}, target ${ice.target})`);
    assert.ok(Math.abs(ice.ap) <= 15 && Math.abs(ice.lr) <= 15, 'ICE knobs offset from the home pose');

    assert.deepEqual(errors, [], 'no page errors');
    console.log('PASS: RV/LV modes, Eustachian valve and Chiari network, ridge and posterior leaflet names, named coronary branches (D1, S1 and OM1 in the proximal third), ventricle wall regions, aortic valve opening, TTE presets without PV/PA/SVC and with the textbook LV segments');
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
