/**
 * Beat attachment measurement (report section 12, phases A to D).
 * For structures that touch a chamber wall at rest, the offset to the nearest
 * chamber vertex should stay constant while the heart beats. This samples 24
 * phases (plus both sides of each phase boundary) and reports the largest
 * change of that offset, as a percentage of heart length (the normalized
 * atlas spans 3.3 units on its longest chamber axis).
 * Usage: APP_URL=... node scripts/measure-beat-attachment.cjs [screenshotPrefix] [--assert]
 */
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '/Users/yh/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const APP = process.env.APP_URL || 'http://127.0.0.1:5173';
const shotPrefix = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null;
const assertMode = process.argv.includes('--assert');

(async () => {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`${APP}/#/mode/anatomy`);
    await page.waitForSelector('#viewport[data-model-ready=true]');
    const result = await page.evaluate(() => {
      const HEART_LENGTH = 3.3;
      const CONTACT = 0.06; // "touching" at rest
      const groups = {
        coronaries: m => m.userData.layer === 'coronaries',
        cardiacVeins: m => ['cs', 'gcv', 'mcv', 'piv', 'cardiac-veins'].includes(m.userData.id) || m.userData.veinGroup === 'cardiac-veins',
        papillary: m => ['lv-papillary', 'rv-papillary'].includes(m.userData.id),
        annuli: m => ['mitral-annulus', 'tricuspid-annulus'].includes(m.userData.id),
        greatVessels: m => ['aorta', 'pa', 'svc', 'ivc', 'lspv', 'lipv', 'rspv', 'ripv', 'pv'].includes(m.userData.id),
        // The transseptal fossa marker is a lesson overlay (phase D), not conduction tissue.
        conduction: m => m.userData.layer === 'conduction' && m.userData.id !== 'fossa',
        ridges: m => ['crista-terminalis', 'coumadin-ridge'].includes(m.userData.id),
      };
      const chambers = ['lv', 'rv', 'la', 'ra'];
      const meshes = [];
      window.heart.scene.traverse(o => { if (o.isMesh && o.userData.id) meshes.push(o); });
      const world = m => { m.updateWorldMatrix(true, false); const p = m.geometry.attributes.position, e = m.matrixWorld.elements, a = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); a[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; a[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; a[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; } return a; };
      // Rest reference: the atlas pose. With the phase C size law no phase is
      // undeformed, so take it with reduced motion (animation reset).
      window.heart.setReducedMotion(true);
      const chamberMeshes = chambers.map(id => meshes.find(m => m.userData.id === id)).filter(Boolean);
      const chamberRest = chamberMeshes.map(world);
      // Coarse grid over chamber vertices for nearest queries.
      const cell = 0.1, grid = new Map();
      chamberRest.forEach((arr, c) => { for (let i = 0; i < arr.length; i += 3) { const k = `${Math.floor(arr[i] / cell)},${Math.floor(arr[i + 1] / cell)},${Math.floor(arr[i + 2] / cell)}`; (grid.get(k) || grid.set(k, []).get(k)).push(c, i); } });
      const perChamber = (x, y, z) => { const best = chamberRest.map(() => Infinity); const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const list = grid.get(`${cx + dx},${cy + dy},${cz + dz}`); if (!list) continue;
          for (let j = 0; j < list.length; j += 2) { const a = chamberRest[list[j]], i = list[j + 1]; const d = (a[i] - x) ** 2 + (a[i + 1] - y) ** 2 + (a[i + 2] - z) ** 2; if (d < best[list[j]]) best[list[j]] = d; } }
        return best.map(Math.sqrt).sort((a, b) => a - b); };
      const nearest = (x, y, z) => { let best = Infinity, bc = -1, bi = -1; const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const list = grid.get(`${cx + dx},${cy + dy},${cz + dz}`); if (!list) continue;
          for (let j = 0; j < list.length; j += 2) { const a = chamberRest[list[j]], i = list[j + 1]; const d = (a[i] - x) ** 2 + (a[i + 1] - y) ** 2 + (a[i + 2] - z) ** 2; if (d < best) { best = d; bc = list[j]; bi = i; } } }
        return { d: Math.sqrt(best), c: bc, i: bi }; };
      const samples = {};
      for (const [name, test] of Object.entries(groups)) {
        const list = [];
        for (const m of meshes.filter(test)) { const rest = world(m); const step = Math.max(1, Math.floor(rest.length / 3 / 400));
          for (let v = 0; v < rest.length / 3; v += step) { const i = v * 3; const n = nearest(rest[i], rest[i + 1], rest[i + 2]); if (n.d <= CONTACT) list.push({ m, i, c: n.c, ci: n.i, seam: (() => { const d = perChamber(rest[i], rest[i + 1], rest[i + 2]); return d[1] - d[0] < 0.05; })(), off: [rest[i] - chamberRest[n.c][n.i], rest[i + 1] - chamberRest[n.c][n.i + 1], rest[i + 2] - chamberRest[n.c][n.i + 2]] }); } }
        samples[name] = list;
      }
      window.heart.setReducedMotion(false);
      const phases = [];
      for (let k = 0; k < 24; k++) phases.push(k / 24);
      for (const b of [0.08, 0.32, 0.45, 0.53, 0.60, 0.84, 0.88]) phases.push(b - 0.002, b + 0.002);
      const worst = Object.fromEntries(Object.keys(samples).map(k => [k, 0]));
      for (const list of Object.values(samples)) for (const sm of list) sm.max = 0;
      for (const phase of phases) {
        window.heart.seekCycle(phase);
        const cache = new Map();
        const cur = m => cache.get(m) || cache.set(m, world(m)).get(m);
        const chamberNow = chamberMeshes.map(cur);
        for (const [name, list] of Object.entries(samples)) for (const s of list) {
          const p = cur(s.m), q = chamberNow[s.c];
          const dev = Math.hypot(p[s.i] - q[s.ci] - s.off[0], p[s.i + 1] - q[s.ci + 1] - s.off[1], p[s.i + 2] - q[s.ci + 2] - s.off[2]);
          if (dev > worst[name]) worst[name] = dev;
          if (dev > s.max) s.max = dev;
        }
      }
      // Distribution, and how close the worst contact is to a second chamber
      // (a groove between two walls that move differently).
      const secondGap = s => { const p = world(s.m); let d1 = Infinity, d2 = Infinity;
        chamberRest.forEach(a => { let b = Infinity; for (let i = 0; i < a.length; i += 3) { const d = (a[i] - p[s.i]) ** 2 + (a[i + 1] - p[s.i + 1]) ** 2 + (a[i + 2] - p[s.i + 2]) ** 2; if (d < b) b = d; } b = Math.sqrt(b); if (b < d1) { d2 = d1; d1 = b; } else if (b < d2) d2 = b; });
        return { d1: +d1.toFixed(3), d2: +d2.toFixed(3) }; };
      return Object.fromEntries(Object.entries(worst).map(([k, v]) => {
        const devs = samples[k].map(sm => sm.max).sort((a, b) => a - b);
        const pct = x => +(x / HEART_LENGTH * 100).toFixed(2);
        const worstSample = samples[k].reduce((b, sm) => (!b || sm.max > b.max ? sm : b), null);
        const clear = samples[k].filter(sm => !sm.seam).map(sm => sm.max);
        return [k, { contacts: devs.length, seamContacts: devs.length - clear.length, maxOffSeamPct: clear.length ? pct(Math.max(...clear)) : 0, maxDeviationPct: pct(v), p99Pct: devs.length ? pct(devs[Math.floor(0.99 * (devs.length - 1))]) : 0, overOnePct: devs.length ? +(devs.filter(d => d >= HEART_LENGTH * 0.01).length / devs.length * 100).toFixed(1) : 0, worstWalls: worstSample ? secondGap(worstSample) : null, worstMesh: worstSample?.m.name || null, worstOffSeamMesh: samples[k].filter(sm => !sm.seam).reduce((b, sm) => (!b || sm.max > b.max ? sm : b), null)?.m.name || null }];
      }));
    });
    // Tearing, drift and reset: edge stretch of follower meshes across the
    // cycle, and exact return to rest after 100 cycles and after reset.
    const integrity = await page.evaluate(() => {
      const followers = [];
      window.heart.scene.traverse(o => { if (o.isMesh && o.userData.id && (o.userData.layer === 'coronaries' || /papillary|annulus/.test(o.userData.id)) && o.geometry.index) followers.push(o); });
      window.heart.setReducedMotion(true);
      const rest = new Map(followers.map(m => [m, Float32Array.from(m.geometry.attributes.position.array)]));
      window.heart.setReducedMotion(false);
      const edgeLen = (a, i, j) => Math.hypot(a[i * 3] - a[j * 3], a[i * 3 + 1] - a[j * 3 + 1], a[i * 3 + 2] - a[j * 3 + 2]);
      let stretch = 0, stretchAbs = 0, stretchMesh = '';
      const byGroup = {};
      const groupOf = m => m.userData.layer === 'coronaries' ? 'coronaries' : /papillary/.test(m.userData.id) ? 'papillary' : 'annuli';
      for (const phase of [0.38, 0.5, 0.65, 0.8]) {
        window.heart.seekCycle(phase);
        for (const m of followers) {
          const idx = m.geometry.index.array, cur = m.geometry.attributes.position.array, r = rest.get(m);
          for (let t = 0; t < idx.length; t += 9) for (const [a, b] of [[idx[t], idx[t + 1]], [idx[t + 1], idx[t + 2]]]) {
            const l0 = edgeLen(r, a, b), l1 = edgeLen(cur, a, b);
            if (Math.abs(l1 - l0) > stretchAbs) { stretchAbs = Math.abs(l1 - l0); stretchMesh = m.name; }
            const g = groupOf(m); byGroup[g] = Math.max(byGroup[g] || 0, Math.abs(l1 - l0));
            if (l0 >= 0.01) stretch = Math.max(stretch, Math.abs(l1 / l0 - 1));
          }
        }
      }
      // Drift: the same phase before and after 100 cycles gives the same pose.
      window.heart.seekCycle(0.3);
      const before = new Map(followers.map(m => [m, Float32Array.from(m.geometry.attributes.position.array)]));
      for (let c = 0; c < 100; c++) for (const f of [0.1, 0.38, 0.55, 0.65, 0.8, 0.95]) window.heart.seekCycle(c + f);
      window.heart.seekCycle(0.3);
      let drift = 0;
      for (const m of followers) { const cur = m.geometry.attributes.position.array, r = before.get(m); for (let i = 0; i < r.length; i++) drift = Math.max(drift, Math.abs(cur[i] - r[i])); }
      window.heart.seekCycle(0.65);
      document.querySelector('#viewport-reset').click();
      let resetGap = 0;
      for (const m of followers) { const cur = m.geometry.attributes.position.array, r = rest.get(m); for (let i = 0; i < r.length; i++) resetGap = Math.max(resetGap, Math.abs(cur[i] - r[i])); }
      // Relative stretch on edges of at least 0.01 units; absolute change as % of heart length.
      return { maxEdgeStretchPct: +(stretch * 100).toFixed(1), maxEdgeChangePctOfHeart: +(stretchAbs / 3.3 * 100).toFixed(2), worstEdgeMesh: stretchMesh, edgeChangePctOfHeartByGroup: Object.fromEntries(Object.entries(byGroup).map(([k, v]) => [k, +(v / 3.3 * 100).toFixed(2)])), driftAfter100Cycles: drift, resetGap };
    });
    result.integrity = integrity;
    // Seam integrity: vertex pairs of two different chambers within 0.06 at
    // rest (septa, grooves, AV junction) should not drift apart.
    result.seams = await page.evaluate(() => {
      const ids = ['lv', 'rv', 'la', 'ra'];
      const ch = []; window.heart.scene.traverse(o => { if (o.isMesh && ids.includes(o.userData.id) && !ch.find(c => c.userData.id === o.userData.id)) ch.push(o); });
      window.heart.setReducedMotion(true);
      const rest = ch.map(m => Float32Array.from(m.geometry.attributes.position.array));
      window.heart.setReducedMotion(false);
      const cell = 0.06, grid = new Map();
      rest.forEach((a, c) => { for (let i = 0; i < a.length; i += 3) { const k = `${Math.floor(a[i] / cell)},${Math.floor(a[i + 1] / cell)},${Math.floor(a[i + 2] / cell)}`; (grid.get(k) || grid.set(k, []).get(k)).push(c, i); } });
      const pairs = [];
      rest.forEach((a, c) => { for (let i = 0; i < a.length; i += 9) { const cx = Math.floor(a[i] / cell), cy = Math.floor(a[i + 1] / cell), cz = Math.floor(a[i + 2] / cell); let best = cell * cell, bo = -1, bi = -1;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const l = grid.get(`${cx + dx},${cy + dy},${cz + dz}`); if (!l) continue; for (let j = 0; j < l.length; j += 2) { if (l[j] === c) continue; const b = rest[l[j]], k = l[j + 1]; const d = (a[i] - b[k]) ** 2 + (a[i + 1] - b[k + 1]) ** 2 + (a[i + 2] - b[k + 2]) ** 2; if (d < best) { best = d; bo = l[j]; bi = k; } } }
        if (bo >= 0) pairs.push([c, i, bo, bi, Math.sqrt(best)]); } });
      let worst = 0;
      for (let k = 0; k < 24; k++) { window.heart.seekCycle(k / 24); const cur = ch.map(m => m.geometry.attributes.position.array);
        for (const [c, i, o, j, d0] of pairs) { const a = cur[c], b = cur[o]; const d = Math.hypot(a[i] - b[j], a[i + 1] - b[j + 1], a[i + 2] - b[j + 2]); worst = Math.max(worst, Math.abs(d - d0)); } }
      return { pairs: pairs.length, maxSeparationChangePctOfHeart: +(worst / 3.3 * 100).toFixed(2) };
    });
    // Leaflets on their supports: hinge vertices on the annulus ring or root
    // wall and chordal tips on the papillary heads should keep their offset
    // (phase D carries the leaflets with the ventricle). Measured while the
    // valve is closed, so the opening motion itself is not counted: AV valves
    // through ventricular systole, semilunar valves through diastole.
    result.leaflets = await page.evaluate(() => {
      const HEART_LENGTH = 3.3, CONTACT = 0.06;
      const pairs = { mitral: [['mitral'], ['mitral-annulus', 'lv-papillary'], 'av'], tricuspid: [['tricuspid'], ['tricuspid-annulus', 'rv-papillary'], 'av'], aortic: [['lcc', 'rcc', 'ncc'], ['aorta'], 'semilunar'], pulmonary: [['pulmonary-valve'], ['pa'], 'semilunar'] };
      const meshesOf = ids => { const list = []; window.heart.scene.traverse(o => { if (o.isMesh && ids.includes(o.userData.id)) list.push(o); }); return list; };
      window.heart.setReducedMotion(true);
      const snap = list => list.map(m => Float32Array.from(m.geometry.attributes.position.array));
      const setup = Object.entries(pairs).map(([name, [leafIds, partIds, kind]]) => {
        const leaves = meshesOf(leafIds), parts = meshesOf(partIds), lr = snap(leaves), pr = snap(parts);
        const samples = [];
        lr.forEach((a, m) => { for (let i = 0; i < a.length; i += 3) { let best = CONTACT * CONTACT, bp = -1, bi = -1;
          pr.forEach((b, p) => { for (let j = 0; j < b.length; j += 3) { const d = (a[i] - b[j]) ** 2 + (a[i + 1] - b[j + 1]) ** 2 + (a[i + 2] - b[j + 2]) ** 2; if (d < best) { best = d; bp = p; bi = j; } } });
          if (bp >= 0) samples.push({ m, i, p: bp, j: bi, part: parts[bp].userData.id, off: [a[i] - pr[bp][bi], a[i + 1] - pr[bp][bi + 1], a[i + 2] - pr[bp][bi + 2]] }); } });
        return { name, kind, leaves, parts, samples };
      });
      window.heart.setReducedMotion(false);
      // Closed windows from the shared cycle marks (cardiac-cycle.js): AV
      // valves shut from 0.45 to 0.88, semilunar valves open from 0.53 to 0.88.
      const closed = { av: p => p > 0.46 && p < 0.87, semilunar: p => p < 0.52 || p > 0.9 };
      const phases = []; for (let k = 0; k < 48; k++) phases.push(k / 48);
      const worst = {};
      for (const phase of phases) {
        window.heart.seekCycle(phase);
        for (const { name, kind, leaves, parts, samples } of setup) {
          if (!closed[kind](phase)) continue;
          const lc = leaves.map(m => m.geometry.attributes.position.array), pc = parts.map(m => m.geometry.attributes.position.array);
          for (const s of samples) { const a = lc[s.m], b = pc[s.p]; const dev = Math.hypot(a[s.i] - b[s.j] - s.off[0], a[s.i + 1] - b[s.j + 1] - s.off[1], a[s.i + 2] - b[s.j + 2] - s.off[2]);
            const key = `${name}:${s.part}`; worst[key] = Math.max(worst[key] || 0, dev); }
        }
      }
      return Object.fromEntries(setup.flatMap(({ name, samples }) => [...new Set(samples.map(s => s.part))].map(part => [`${name}:${part}`, { contacts: samples.filter(s => s.part === part).length, maxDeviationPct: +((worst[`${name}:${part}`] || 0) / HEART_LENGTH * 100).toFixed(2) }])));
    });
    if (shotPrefix) {
      for (const [view, phase] of [['anterior', 0.65], ['posterior', 0.65], ['lao', 0.65], ['rao', 0.65]]) {
        await page.evaluate(([v, p]) => { window.heart.setView(v); window.heart.seekCycle(p); }, [view, phase]);
        await page.waitForTimeout(300);
        await page.waitForSelector('#viewport[data-camera-settled=true]');
        await page.locator('#viewport').screenshot({ path: `${shotPrefix}-${view}.png` });
      }
    }
    console.log(JSON.stringify({ errors, result }, null, 1));
    if (assertMode) {
      const limit = 1; // report target: below 1% of heart length
      // The LV wall thickens in systole. The papillary muscles are embedded in
      // its inner, most strained layer and ride the same continuous field.
      const limitOf = k => k === 'papillary' ? 2 : limit;
      // Phase C shares the field across seams, so the gate includes them.
      const bad = Object.entries(result).filter(([k, r]) => r.contacts && r.maxDeviationPct >= limitOf(k) && ['coronaries', 'cardiacVeins', 'papillary', 'annuli', 'greatVessels', 'conduction', 'ridges'].includes(k));
      if (result.seams.maxSeparationChangePctOfHeart >= limit) bad.push(['seams', result.seams]);
      for (const [k, r] of Object.entries(result.leaflets)) if (r.maxDeviationPct >= limit) bad.push([`leaflet ${k}`, r]);
      if (result.integrity.driftAfter100Cycles > 1e-6) bad.push(['drift', result.integrity.driftAfter100Cycles]);
      if (result.integrity.resetGap > 1e-6) bad.push(['reset', result.integrity.resetGap]);
      if (bad.length || errors.length) { console.error('FAIL', bad, errors); process.exit(1); }
      console.log('PASS: attached structures (seams included) stay within 1% of heart length of their wall (papillary muscles 2%); chamber seams do not separate; closed leaflets stay on their annulus, papillary heads and roots; no drift; exact reset');
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
