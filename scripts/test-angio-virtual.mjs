// Unit tests of the virtual coronary page: procedural generator (determinism, validity over many
// seeds, anatomy frequencies), renderer modules on generated trees, URL round trip, 3D camera
// versus cine orientation, lesion model and picking.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateCoronaryTree, referenceCoronaryTree, allVessels } from '../src/angio/virtual/virtual-generator.js';
import { sampleAnatomy, DOMINANCE_FREQ, LEFT_MAIN_FREQ, RAMUS_FREQ, LAD_WRAP_FREQ, CONUS_SEPARATE_FREQ, SNA_ORIGIN_FREQ, RCA_SHAPE_FREQ, TORTUOSITY_FREQ } from '../src/angio/virtual/virtual-anatomy.js';
import { createRng } from '../src/angio/virtual/virtual-rng.js';
import { surfaceDistance, insideCavity, toHeart } from '../src/angio/virtual/virtual-surface.js';
import { encodeVirtualHash, decodeVirtualHash } from '../src/angio/virtual/virtual-url.js';
import { sceneScreenPoint, cameraBasis, dragAngles, clampAngles } from '../src/angio/virtual/virtual-camera.js';
import { makeLesion, upsertLesion, removeLesion, toRendererLesion, sideBranchNear, availableTypes, keepLesionsIn } from '../src/angio/virtual/virtual-lesions.js';
import { lesionReadouts, overlapsAt } from '../src/angio/virtual/virtual-readout.js';
import { segmentGroups, mainVesselTrees } from '../src/angio/virtual/virtual-segments.js';
import { pickRegion } from '../src/angio/virtual/virtual-cine.js';
import { gizmoSvg } from '../src/angio/virtual/virtual-gizmo.js';
import { VIRTUAL_TEXT } from '../src/angio/virtual/virtual-text.js';
import { projectPoint } from '../src/angio/fluoro-projection.js';
import { buildFlowMap, injectionDuration } from '../src/angio/fluoro-contrast.js';
import { expandLesions } from '../src/angio/fluoro-stenosis.js';
import { projectCatheter } from '../src/angio/fluoro-catheter.js';
import { computeVesselForeshortening, injectionSeconds } from '../src/angio/fluoroscopy-sim.js';
import { CORONARY_VESSEL_TREES } from '../src/angio/angio-data.js';

const SEEDS = 500;
const SURFACE_MIN = -0.04;
const SURFACE_MAX = 0.16;
const REQUIRED = ['pLAD', 'mLAD', 'dLAD', 'D1', 'S1', 'S2', 'pLCx', 'dLCx', 'OM1', 'pRCA', 'mRCA', 'dRCA', 'Conus', 'SNA', 'AVNA', 'PDA', 'PLB', 'AM'];
const ORIGIN_OF = { right: { PDA: 'dRCA', PLB: 'dRCA', AVNA: 'dRCA' }, co: { PDA: 'dRCA', PLB: 'dLCx', AVNA: 'dRCA' }, left: { PDA: 'dLCx', PLB: 'dLCx', AVNA: 'dLCx' } };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// 1. Determinism per seed.
const a1 = JSON.stringify(generateCoronaryTree(12345));
assert.equal(JSON.stringify(generateCoronaryTree(12345)), a1, 'same seed, same tree');
assert.notEqual(JSON.stringify(generateCoronaryTree(12346)), a1, 'another seed, another tree');
assert.ok(Object.isFrozen(generateCoronaryTree(5).left[0].points), 'points are frozen');

function nearestOnParent(parent, start) {
  let best = 0;
  let bestD = Infinity;
  parent.points.forEach((p, i) => { const d = dist(p, start); if (d < bestD) { bestD = d; best = i; } });
  const k = best / (parent.points.length - 1);
  return { d: bestD, k };
}

function checkVessel(v, byId, seed) {
  const tag = `seed ${seed} ${v.id}`;
  assert.ok(v.points.length >= 2 && v.points.every(p => p.length === 3 && p.every(Number.isFinite)), `${tag}: finite points`);
  assert.ok(v.caliberEndMm <= v.caliberMm + 1e-9 && v.caliberEndMm > 0, `${tag}: tapers distally`);
  assert.ok(typeof v.ahaSegment === 'number' && v.nameTr && v.nameEn, `${tag}: named and numbered`);
  if (v.parent) {
    const parent = byId.get(v.parent);
    assert.ok(parent, `${tag}: parent ${v.parent} exists`);
    const at = nearestOnParent(parent, v.points[0]);
    assert.ok(at.d < 2e-3, `${tag}: starts on ${v.parent} (${at.d.toFixed(4)})`);
    if (v.takeoffCaliberMm) {
      // Side branch: narrower than its parent just before the takeoff, which lies within the parent's calibre range.
      assert.ok(v.caliberMm < v.takeoffCaliberMm, `${tag}: narrower than ${v.parent} at the takeoff (${v.caliberMm} vs ${v.takeoffCaliberMm})`);
      assert.ok(v.takeoffCaliberMm <= parent.caliberMm + 0.01 && v.takeoffCaliberMm >= parent.caliberEndMm - 0.01, `${tag}: takeoff calibre within ${v.parent}`);
    } else {
      // Continuation (next segment) or a branch of the left main: never wider than the parent's distal end.
      assert.ok(v.caliberMm <= parent.caliberEndMm + 0.01, `${tag}: not wider than the end of ${v.parent} (${v.caliberMm} vs ${parent.caliberEndMm})`);
    }
  }
  let arc = 0;
  v.points.forEach((p, i) => {
    if (i) arc += dist(p, v.points[i - 1]);
    assert.ok(!insideCavity(p), `${tag}: point ${i} inside a ventricular cavity`);
    if (v.course === 'epicardial' && arc > v.surfaceFromArc) {
      const d = surfaceDistance(p);
      assert.ok(d > SURFACE_MIN && d < SURFACE_MAX, `${tag}: point ${i} ${d.toFixed(3)} from the surface`);
    }
  });
}

function checkRenderer(tree, seed) {
  for (const sys of ['left', 'right', 'both']) {
    const list = tree[sys];
    assert.ok(list.length > 3, `seed ${seed} ${sys}: vessels`);
    const lesion = { vesselId: list[Math.min(2, list.length - 1)].id, pct: 99, posFraction: 0.4 };
    const flow = buildFlowMap(list, expandLesions([lesion]));
    assert.equal(flow.size, list.length, `seed ${seed} ${sys}: flow map covers the tree`);
    assert.ok(Number.isFinite(injectionDuration(flow)) && injectionSeconds(sys, [lesion], tree) > 1, `seed ${seed} ${sys}: injection timing`);
    const fs1 = computeVesselForeshortening(sys, 45, -35, tree);
    assert.equal(Object.keys(fs1).length, list.length, `seed ${seed} ${sys}: foreshortening of every vessel`);
    const frame = { alpha: -30, beta: 30, beatPhase: 0.3, originX: 280, originY: 260, scale: 90 };
    assert.ok(projectCatheter(sys, 'radial', list[0].points[0], frame).every(p => Number.isFinite(p.x)), `seed ${seed}: catheter`);
  }
}

// 2. Validity over many seeds.
const counts = { dominance: {}, leftMain: {}, ramus: 0, wrap: 0, conus: 0 };
for (let seed = 1; seed <= SEEDS; seed++) {
  const tree = generateCoronaryTree(seed * 2654435761);
  const vessels = allVessels(tree);
  const byId = new Map(vessels.map(v => [v.id, v]));
  assert.equal(byId.size, vessels.length, `seed ${seed}: unique ids`);
  const a = tree.anatomy;
  for (const id of [...REQUIRED, ...(a.leftMain === 'absent' ? [] : ['LMCA'])]) assert.ok(byId.has(id), `seed ${seed} (${a.dominance}): ${id} present`);
  for (const [id, parent] of Object.entries(ORIGIN_OF[a.dominance])) assert.equal(byId.get(id).parent, parent, `seed ${seed} ${a.dominance}: ${id} from ${parent}`);
  assert.equal(byId.get('PDA').ahaSegment, a.dominance === 'left' ? 15 : 4, `seed ${seed}: PDA segment number by origin`);
  assert.equal(byId.has('RI'), a.ramus, `seed ${seed}: ramus matches the anatomy`);
  assert.equal(byId.get('Conus').separateOstium === true, a.conusSeparate, `seed ${seed}: conus origin`);
  assert.equal(tree.right.some(v => v.id === 'Conus'), !a.conusSeparate, `seed ${seed}: separate conus not filled by the RCA injection`);
  assert.ok(['pLAD', 'LMCA'].includes(tree.left[0].id) && tree.right[0].id === 'pRCA', `seed ${seed}: ostial vessel first (catheter)`);
  vessels.forEach(v => checkVessel(v, byId, seed));
  if (seed % 5 === 0) checkRenderer(tree, seed);
  counts.dominance[a.dominance] = (counts.dominance[a.dominance] || 0) + 1;
  counts.leftMain[a.leftMain] = (counts.leftMain[a.leftMain] || 0) + 1;
  counts.ramus += a.ramus ? 1 : 0;
  counts.wrap += a.ladWrap ? 1 : 0;
  counts.conus += a.conusSeparate ? 1 : 0;
}
const near = (n, p, total, label) => {
  const sd = Math.sqrt(p * (1 - p) / total);
  assert.ok(Math.abs(n / total - p) < 4 * sd + 0.01, `${label}: ${(n / total).toFixed(3)} vs ${p}`);
};
Object.entries(DOMINANCE_FREQ).forEach(([k, p]) => near(counts.dominance[k] || 0, p, SEEDS, `dominance ${k} (trees)`));
near(counts.wrap, LAD_WRAP_FREQ, SEEDS, 'LAD wrap (trees)');
near(counts.conus, CONUS_SEPARATE_FREQ, SEEDS, 'separate conus (trees)');

// 3. Frequencies of the sampler (many draws, no geometry).
const DRAWS = 20000;
const f = { dominance: {}, leftMain: {}, sna: {}, rca: {}, tort: {}, ramusDraws: 0, ramusWithLm: 0 };
const bump = (o, k) => { o[k] = (o[k] || 0) + 1; };
for (let i = 0; i < DRAWS; i++) {
  const a = sampleAnatomy(createRng(i * 7919 + 17));
  bump(f.dominance, a.dominance); bump(f.leftMain, a.leftMain); bump(f.sna, a.snaOrigin); bump(f.rca, a.rcaShape); bump(f.tort, a.tortuosity);
  if (a.leftMain !== 'absent') { f.ramusWithLm++; if (a.ramus) f.ramusDraws++; }
  assert.ok(a.diagonals >= 1 && a.diagonals <= 3 && a.marginals >= 1 && a.marginals <= 3 && a.septals >= 2 && a.septals <= 5, 'branch counts in range');
}
for (const [table, freq] of [[f.dominance, DOMINANCE_FREQ], [f.leftMain, LEFT_MAIN_FREQ], [f.sna, SNA_ORIGIN_FREQ], [f.rca, RCA_SHAPE_FREQ], [f.tort, TORTUOSITY_FREQ]]) {
  Object.entries(freq).forEach(([k, p]) => near(table[k] || 0, p, DRAWS, `sampler ${k}`));
}
near(f.ramusDraws, RAMUS_FREQ, f.ramusWithLm, 'sampler ramus');
assert.equal(sampleAnatomy(createRng(3), { dominance: 'left', leftMain: 'absent', ramus: true }).ramus, false, 'no ramus without a left main');
assert.equal(generateCoronaryTree(9, { dominance: 'left' }).anatomy.dominance, 'left', 'dominance override');

// 4. The surface was fitted to the reference tree: its epicardial points lie near it.
const refDev = CORONARY_VESSEL_TREES.both.filter(v => !/^S\d|AVNA|LMCA/.test(v.id)).flatMap(v => v.points.map(p => Math.abs(surfaceDistance(p))));
refDev.sort((x, y) => x - y);
assert.ok(refDev[Math.floor(refDev.length / 2)] < 0.2, `reference tree median distance to the surface ${refDev[Math.floor(refDev.length / 2)].toFixed(3)}`);
assert.ok(toHeart([0.02, -1.62, 0.58]).t > 0.99, 'apex at t = 1');

// 5. Reference tree in the generator structure; main-vessel trees keep their identity.
const ref = referenceCoronaryTree();
assert.equal(ref.left, CORONARY_VESSEL_TREES.left);
const gen = generateCoronaryTree(77);
assert.equal(mainVesselTrees(gen), mainVesselTrees(gen), 'main trees cached per tree');
assert.ok(mainVesselTrees(gen).both.every(v => !/^S\d/.test(v.id)), 'main trees drop septals');
assert.deepEqual(segmentGroups(ref.both).map(g => g.id), ['rca', 'lm', 'lad', 'lcx'], 'reference segments grouped');
assert.ok(segmentGroups(gen.both).find(g => g.id === 'lad').segments.every((s, i, l) => !i || l[i - 1].aha <= s.aha), 'segments sorted by AHA number');

// 6. URL round trip.
const lesions = [makeLesion({ vesselId: 'pLAD', posFraction: 0.45, pct: 90, type: 'concentric' }), makeLesion({ vesselId: 'mRCA', posFraction: 0.5, pct: 75, type: 'eccentric', severeAlpha: -30, severeBeta: 0 }), makeLesion({ vesselId: 'OM1', posFraction: 0.2, pct: 100 })];
const st = { seed: 3141592653, reference: false, system: 'both', alpha: -30, beta: 30, route: 'radial', lesions, labels: false, mainOnly: true };
const back = decodeVirtualHash(encodeVirtualHash(st));
assert.deepEqual(back, { ...st, lesions: [...lesions] }, 'hash round trip');
assert.equal(decodeVirtualHash(encodeVirtualHash({ ...st, reference: true })).reference, true, 'reference round trip');
const junk = decodeVirtualHash('#seed=%%&sys=x&a=999&b=-999&l=__~<script>_1_2_c~pLAD_50_33_z');
assert.equal(junk.seed, null); assert.equal(junk.system, 'left'); assert.equal(junk.alpha, 90); assert.equal(junk.beta, -45); assert.equal(junk.lesions.length, 0, 'invalid lesions dropped');
assert.equal(lesions[2].type, 'occlusion', '100 % is a total occlusion');

// 7. 3D camera and cine agree in orientation (screen x right, y up).
const angles = [[0, 0], [45, -35], [-30, 30], [45, 0], [-30, -30], [90, 0], [0, 40], [-90, 45], [60, -45]];
const probe = [[1.2, 0.3, 0.4], [-1.5, -0.4, 0.2], [0.1, -1.4, 0.7], [-0.6, 0.9, -0.8], [0.9, -0.9, -0.6]];
for (const [al, be] of angles) {
  const origin = projectPoint([0, 0, 0], al, be);
  for (const p of probe) {
    const c = projectPoint(p, al, be);
    const s3 = sceneScreenPoint(p, al, be);
    const cu = c.u - origin.u;
    const cv = -(c.v - origin.v);
    if (Math.abs(cu) > 0.05) assert.equal(Math.sign(s3.x), Math.sign(cu), `screen x agrees at ${al}/${be} for ${p}`);
    if (Math.abs(cv) > 0.05) assert.equal(Math.sign(s3.y), Math.sign(cv), `screen y agrees at ${al}/${be} for ${p}`);
  }
  const b = cameraBasis(al, be);
  assert.ok(Math.abs(b.up[0] * b.toCamera[0] + b.up[1] * b.toCamera[1] + b.up[2] * b.toCamera[2]) < 1e-9, 'up is perpendicular to the beam');
}
assert.deepEqual(clampAngles(120, -60), { alpha: 90, beta: -45 }, 'gantry limits');
assert.ok(dragAngles({ alpha: 0, beta: 0 }, 100, 0).alpha < 0 && dragAngles({ alpha: 0, beta: 0 }, 0, 100).beta > 0, 'drag directions');
assert.ok(gizmoSvg(45, 0, VIRTUAL_TEXT.en.gizmo).includes('Head'), 'gizmo labels');

// 8. Lesion model and readout.
const g2 = generateCoronaryTree(2024);
const d1 = g2.both.find(v => v.id === 'D1');
const parentId = d1.parent;
const parent = g2.both.find(v => v.id === parentId);
const takeoffFraction = parent.points.findIndex(p => dist(p, d1.points[0]) < 2e-3) / (parent.points.length - 1);
assert.equal(sideBranchNear(g2.both, parentId, takeoffFraction)?.parent, parentId, 'side branch found at a takeoff');
assert.ok(availableTypes(g2.both, parentId, takeoffFraction).includes('bifurcation'), 'bifurcation offered at a takeoff');
const bif = toRendererLesion(makeLesion({ vesselId: parentId, posFraction: takeoffFraction, pct: 90, type: 'bifurcation' }), g2.both);
assert.ok(bif.sideBranch && bif.sideBranch.pct === 70, 'bifurcation lesion has a side branch');
const ecc = toRendererLesion(makeLesion({ vesselId: 'mRCA', posFraction: 0.5, pct: 90, type: 'eccentric', severeAlpha: -30 }), g2.both);
assert.equal(ecc.eccentric.severeAlpha, -30);
let list = upsertLesion([], makeLesion({ vesselId: 'pLAD', posFraction: 0.3, pct: 50 }));
list = upsertLesion(list, makeLesion({ vesselId: 'pLAD', posFraction: 0.6, pct: 90 }));
assert.equal(list.length, 1, 'one lesion per segment'); assert.equal(list[0].pct, 90);
assert.equal(removeLesion(list, 'pLAD').length, 0);
assert.equal(keepLesionsIn([makeLesion({ vesselId: 'RI', pct: 50 })], generateCoronaryTree(1, { leftMain: 'absent' }).both).length, 0, 'lesions on missing segments dropped');
const reads = lesionReadouts(g2, 'left', [makeLesion({ vesselId: 'pLAD', posFraction: 0.5, pct: 75 })], 45, -35);
assert.ok(reads[0].foreshorteningPct >= 0 && reads[0].foreshorteningPct <= 90 && Array.isArray(reads[0].overlaps), 'readout');
// In a lateral view the LAD and the diagonals overlap more than in RAO cranial (sanity, not a rule for every seed).
const ov = (al, be) => overlapsAt(g2.left, { vesselId: 'mLAD', posFraction: 0.5 }, al, be).length;
assert.ok(Number.isInteger(ov(90, 0)) && Number.isInteger(ov(-30, 30)), 'overlap counts');

// 9. Picking on cine regions.
const regions = [{ id: 'pLAD', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }], vessel: { points: [0, 0, 0] } }];
assert.deepEqual(pickRegion(regions, 15, 2), { vesselId: 'pLAD', posFraction: 0.75 });
assert.equal(pickRegion(regions, 15, 40), null);

// 10. No em dash in the new files.
const dir = new URL('../src/angio/virtual/', import.meta.url);
for (const name of fs.readdirSync(dir)) assert.ok(!fs.readFileSync(new URL(name, dir), 'utf8').includes('\u2014'), `${name}: no em dash`);
for (const [k, v] of Object.entries(VIRTUAL_TEXT.tr)) assert.ok(k in VIRTUAL_TEXT.en && typeof v === typeof VIRTUAL_TEXT.en[k], `text ${k} bilingual`);

console.log(`PASS angio virtual: ${SEEDS} seeded trees valid (ids by dominance, takeoffs, calibres, surface, cavity), renderer modules on generated trees, frequencies, URL round trip, 3D and cine orientation, lesions and picking`);
