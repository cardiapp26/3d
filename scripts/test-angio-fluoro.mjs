// Unit tests: schematic coronary fluoroscopy pure modules (projection convention, thorax
// geometry, contrast timing, stenosis width mapping, eccentric lesions, catheter routes).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CORONARY_VESSEL_TREES, CLINICAL_LESIONS, STANDARD_ANGIO_VIEWS } from '../src/angio/angio-data.js';
import { projectPoint, projectRigid, beamTowardsDetector } from '../src/angio/fluoro-projection.js';
import { projectPoint as reexported } from '../src/angio/fluoroscopy-sim.js';
import { buildThoraxScene, spineCentreAt, diaphragmEnvelope, ribCentreline } from '../src/angio/fluoro-thorax-geometry.js';
import { buildFlowMap, arrivalAt, opacityAt, frontOn, injectionDuration, lesionArc } from '../src/angio/fluoro-contrast.js';
import { lumenFraction, shoulderWidth, apparentEccentricPct, expandLesions, LESION_ZONE_HALF_PX } from '../src/angio/fluoro-stenosis.js';
import { catheterWaypoints, CATHETER_ROUTES } from '../src/angio/fluoro-catheter.js';

const HEART_CENTRE = [-0.4, -0.2, 0.05];
const APEX = [0.10, -1.50, 0.78];
const finite = x => Number.isFinite(x);

// 1. Projection convention (model frame: +X patient right, +Y cranial, +Z anterior).
assert.equal(reexported, projectPoint, 'fluoroscopy-sim re-exports projectPoint');
const rca = [1.4, 0, 0.2];
const lcx = [-1.8, 0.5, -0.4];
assert.ok(projectPoint(rca, 0, 0).u < 0 && projectPoint(lcx, 0, 0).u > 0, 'AP: patient right on screen left, patient left on screen right');
assert.ok(projectPoint(lcx, 45, 0).depth > projectPoint(rca, 45, 0).depth, 'LAO: the patient left side is nearer the detector');
assert.ok(projectPoint(rca, -30, 0).depth > projectPoint(lcx, -30, 0).depth, 'RAO: the patient right side is nearer the detector');
assert.ok(projectRigid(0, 0, 1, 90, 0).u < 0, 'LAO 90 (left lateral): anterior on screen left');
assert.ok(projectRigid(0, 1, 0, 0, 0).v < 0, 'cranial is up on screen');
for (const [a, b] of [[45, -35], [-30, 30], [0, 40]]) {
  const d = beamTowardsDetector(a, b);
  const p = projectRigid(d[0], d[1], d[2], a, b);
  assert.ok(Math.abs(p.u) < 1e-9 && Math.abs(p.v) < 1e-9 && p.depth > 0.99, `beam vector is the depth axis at ${a}/${b}`);
}

// 2. Thorax geometry: spine side, diaphragm direction, everything finite.
for (const [a, b] of [[45, 0], [45, -35], [40, 30], [90, 0]]) {
  assert.ok(spineCentreAt(0, a, b).u > projectPoint(HEART_CENTRE, a, b).u, `LAO ${a}/${b}: spine on screen right of the heart`);
}
for (const [a, b] of [[-30, 0], [-30, -30], [-30, 30]]) {
  assert.ok(spineCentreAt(0, a, b).u < projectPoint(HEART_CENTRE, a, b).u, `RAO ${a}/${b}: spine on screen left of the heart`);
}
const domeTopBelowApex = (a, b) => Math.min(...diaphragmEnvelope(a, b).map(p => p.v)) - projectPoint(APEX, a, b).v;
assert.ok(domeTopBelowApex(0, 40) < domeTopBelowApex(0, -30), 'cranial raises the diaphragm against the heart more than caudal');
assert.ok(domeTopBelowApex(30, 30) < domeTopBelowApex(30, -30), 'same with rotation');
for (const [a, b] of [[0, 0], [45, -35], [-30, 30], [90, 0], [-90, 45]]) {
  const scene = buildThoraxScene(a, b);
  const pts = [
    ...scene.vertebrae.flatMap(vt => [...vt.body, ...vt.plates.flat(), ...vt.pedicles, vt.spinous]),
    ...scene.ribs.flatMap(r => r.pts), ...scene.sternum, ...scene.clavicles.flat(), ...scene.diaphragm,
    ...Object.values(scene.soft), ...scene.aorta
  ];
  assert.ok(pts.length > 500 && pts.every(p => finite(p.u) && finite(p.v)), `thorax finite at ${a}/${b}`);
  assert.equal(scene.ribs.length, 24, '12 rib pairs');
  assert.ok(Object.isFrozen(scene), 'scene is frozen');
}
assert.ok(ribCentreline(6, 1)[0][1] > ribCentreline(6, 1).at(-1)[1], 'ribs descend from the spine to the front');
assert.ok(ribCentreline(6, 1).at(-1)[2] > ribCentreline(6, 1)[0][2], 'ribs run from posterior to anterior');

// 3. Contrast timing: arrival grows with path length; nothing distal to an occlusion.
const left = CORONARY_VESSEL_TREES.left;
const flow = buildFlowMap(left, []);
for (const v of left) {
  const e = flow.get(v.id);
  const samples = Array.from({ length: 12 }, (_, i) => arrivalAt(e, (e.length * i) / 11).arrival);
  assert.ok(samples.every((t, i) => i === 0 || t > samples[i - 1]), `${v.id}: arrival increases along the vessel`);
}
assert.ok(arrivalAt(flow.get('dLAD'), 0).arrival > arrivalAt(flow.get('pLAD'), 0).arrival, 'distal LAD fills after the proximal LAD');
assert.ok(arrivalAt(flow.get('OM2'), 0).arrival > arrivalAt(flow.get('LMCA'), 0).arrival, 'OM2 fills after the left main');
const occl = buildFlowMap(left, [{ vesselId: 'mLAD', pct: 100, posFraction: 0.15 }]);
const mlad = occl.get('mLAD');
const cut = lesionArc(mlad.cum, 0.15);
assert.ok(Number.isFinite(arrivalAt(mlad, cut * 0.9).arrival), 'fills up to the occlusion');
assert.equal(arrivalAt(mlad, cut * 1.05).arrival, Infinity, 'nothing fills beyond the occlusion');
for (const id of ['dLAD', 'D2', 'S2']) {
  assert.equal(occl.get(id).blocked, true, `${id} (beyond the mid LAD occlusion) is blocked`);
  for (const t of [0.5, 1, 2, 4]) assert.equal(opacityAt(occl.get(id), 0, t, true), 0, `${id} empty at ${t} s`);
}
assert.equal(occl.get('D1').blocked, false, 'D1 (before the occlusion) still fills');
assert.ok(frontOn(mlad, 10, false) <= cut + 1e-9, 'contrast front stops at the occlusion');
const slow = buildFlowMap(left, [{ vesselId: 'pLCx', pct: 99, posFraction: 0.4 }]);
assert.ok(arrivalAt(slow.get('OM2'), 0).arrival > arrivalAt(flow.get('OM2'), 0).arrival + 0.3, '99 %: slow distal filling');
assert.ok(opacityAt(slow.get('OM2'), 0, null, true) < 0.6, '99 %: faint distal filling');
const lmca = flow.get('LMCA');
assert.equal(opacityAt(lmca, 0, null, true), 1, 'hold: filled between injections');
assert.equal(opacityAt(lmca, 0, null, false), 0, 'no hold: empty between injections');
assert.equal(opacityAt(lmca, 0.2, 0, false), 0, 'empty at the start of an injection');
assert.ok(opacityAt(lmca, 0.2, 0.6, false) > 0.9, 'filled during the bolus');
assert.ok(opacityAt(lmca, 0.2, 5, false) < 0.05, 'washed out without hold');
assert.equal(opacityAt(lmca, 0.2, 5, true), 1, 'refilled to the held level with hold');
const duration = injectionDuration(flow);
assert.ok(duration > 2 && duration < 6, `injection lasts a few seconds (${duration.toFixed(2)} s)`);

// 4. Stenosis width mapping: strictly decreasing lumen from 25 to 99 %, 90 and 99 distinct.
const pcts = Array.from({ length: 75 }, (_, i) => 25 + i);
const fractions = pcts.map(lumenFraction);
assert.ok(fractions.every((f, i) => i === 0 || f < fractions[i - 1]), 'lumen strictly decreases from 25 to 99 %');
assert.equal(lumenFraction(100), 0);
assert.ok(lumenFraction(90) > 2.5 * lumenFraction(99), '99 % draws clearly thinner than 90 %');
assert.ok(lumenFraction(99) > 0, '99 % still draws a thread');
assert.equal(shoulderWidth(0, 0.2), 0.2, 'throat');
assert.equal(shoulderWidth(LESION_ZONE_HALF_PX, 0.2), 1, 'full lumen at the end of the shoulder');
const shoulder = [3, 4, 5, 6, 7, 8].map(d => shoulderWidth(d, 0.2));
assert.ok(shoulder.every((w, i) => i === 0 || w > shoulder[i - 1]), 'tapered shoulder, no step');

// 5. Eccentric mid RCA lesion: severity depends on the view, as its text says.
const ecc = CLINICAL_LESIONS.find(l => l.id === 'rca_mid_eccentric');
const m = CORONARY_VESSEL_TREES.right.find(v => v.id === 'mRCA').points;
const axis = [m[2][0] - m[1][0], m[2][1] - m[1][1], m[2][2] - m[1][2]];
assert.equal(apparentEccentricPct(ecc, axis, -30, 0), 90, 'RAO 30 shows the true 90 %');
const laoPct = apparentEccentricPct(ecc, axis, 45, 0);
assert.ok(laoPct >= 35 && laoPct <= 45, `LAO 45 shows about 40 % (${laoPct} %)`);

// 6. Bifurcation lesion and the other lesion texts versus the picture.
const medina = CLINICAL_LESIONS.find(l => l.id === 'lad_diagonal_medina');
const drawn = expandLesions([medina]);
assert.deepEqual(drawn.map(l => l.vesselId), ['mLAD', 'D2'], 'Medina 0,1,1: main vessel and side-branch ostium narrowed');
assert.equal(CORONARY_VESSEL_TREES.left.find(v => v.id === 'D2').parent, 'mLAD');
const view = id => STANDARD_ANGIO_VIEWS.find(v => v.id === id);
const crux = view(CLINICAL_LESIONS.find(l => l.id === 'rca_crux_bifurcation').bestViewId);
const { computeVesselForeshortening } = await import('../src/angio/fluoroscopy-sim.js');
assert.ok(computeVesselForeshortening('right', crux.alpha, crux.beta).dRCA.elongation >= 0.9, 'crux lesion best view elongates the distal RCA');
for (const lesion of CLINICAL_LESIONS.filter(l => l.vesselId && l.avoidViewId)) {
  const best = view(lesion.bestViewId);
  const avoid = view(lesion.avoidViewId);
  const el = (vw, id) => computeVesselForeshortening(lesion.system, vw.alpha, vw.beta)[id].elongation;
  const subject = lesion.sideBranch ? lesion.sideBranch.vesselId : lesion.vesselId;
  assert.ok(el(avoid, subject) < el(best, subject), `${lesion.id}: avoid view shortens ${subject} more than the best view`);
}

// 7. Catheter routes: finite, start outside the heart, end next to the ostium.
for (const system of ['left', 'right', 'both', 'lima', 'svg-om', 'svg-pda']) {
  const ostium = CORONARY_VESSEL_TREES[system][0].points[0];
  for (const route of CATHETER_ROUTES) {
    const pts = catheterWaypoints(system, route, ostium);
    assert.ok(pts.length >= 4 && pts.flat().every(finite), `${system} ${route}: finite route`);
    const [x, y] = pts[0];
    assert.ok(route === 'femoral' ? y < -5 : x > 5, `${system} ${route}: enters from the ${route === 'femoral' ? 'abdomen' : 'right arm'}`);
  }
}

// 8. No em dash in the new sources.
for (const file of ['fluoro-projection.js', 'fluoro-thorax-geometry.js', 'fluoro-background.js', 'fluoro-vessels.js', 'fluoro-stenosis.js', 'fluoro-contrast.js', 'fluoro-catheter.js', 'fluoroscopy-sim.js', 'angio-fluoro-controls.js']) {
  assert.ok(!readFileSync(new URL(`../src/angio/${file}`, import.meta.url), 'utf8').includes('\u2014'), `${file} has no em dash`);
}

console.log('PASS angio fluoro: projection convention, thorax (spine side, diaphragm), contrast timing, stenosis widths, eccentric lesion, bifurcation, catheter routes');
