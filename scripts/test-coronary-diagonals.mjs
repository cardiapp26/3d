import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildSchematicDiagonals } from '../src/coronary-diagonals.js';

// Synthetic heart: the LV a unit sphere, the RV a smaller sphere on its -x side
// (so the LV lies toward +x), the LAD a tube over the front of the LV from the
// base to the apex, beside the RV, and a left main at its origin.
const LV_CENTRE = new THREE.Vector3(0.8, -1, 0);
const mesh = (geometry, at, userData = {}) => {
  geometry.translate(at.x, at.y, at.z);
  const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
  m.userData = userData;
  return m;
};
const lv = mesh(new THREE.SphereGeometry(1, 96, 72), LV_CENTRE);
const rv = mesh(new THREE.SphereGeometry(0.7, 32, 24), new THREE.Vector3(-0.8, -1, 0));

// LAD centreline: a meridian of the LV sphere on its septal front, 0.02 above the surface.
const ladPath = Array.from({ length: 81 }, (_, i) => {
  const t = 0.35 + (i / 80) * (Math.PI - 0.65);
  return new THREE.Vector3(-0.55 * Math.sin(t), Math.cos(t), 0.83 * Math.sin(t)).normalize().multiplyScalar(1.02).add(LV_CENTRE);
});
function tube(path, r = 0.014) {
  const positions = [], indices = [];
  path.forEach((c) => { for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; positions.push(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r); } });
  for (let i = 0; i + 1 < path.length; i++) for (let k = 0; k < 12; k++) {
    const a = i * 12 + k, b = i * 12 + ((k + 1) % 12);
    indices.push(a, a + 12, b, b, a + 12, b + 12);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  return g;
}
const lad = new THREE.Mesh(tube(ladPath), new THREE.MeshBasicMaterial());
lad.userData = { id: 'lad', color: 0xce7240 };
const lm = mesh(new THREE.SphereGeometry(0.03, 8, 6), ladPath[0].clone().add(new THREE.Vector3(0, 0.08, 0)));

assert.equal(buildSchematicDiagonals({ lad, lv, rv, lm: null }), null, 'no left main: nothing drawn');

const d = buildSchematicDiagonals({ lad, lv, rv, lm });
assert.ok(d, 'built');
assert.equal(d.userData.id, 'lad', 'part of the LAD: shown, hidden and named with it');
assert.equal(d.userData.system, 'left');
assert.equal(d.userData.layer, 'coronaries');
assert.equal(d.userData.provenance, 'schematic');
assert.equal(d.userData.nativeCoronary, true, 'fills with contrast in angiography');

// Names, TR and EN: the two diagonals, then the side twigs of each; every vertex belongs to one of them.
const { names, byVertex } = d.userData.branches;
assert.deepEqual(names.map((n) => n.abbr), ['D1', 'D2', 'D1', 'D2']);
assert.deepEqual(names.map((n) => n.tr), ['1. diagonal dal (D1)', '2. diagonal dal (D2)', 'D1 yan dalı', 'D2 yan dalı']);
assert.deepEqual(names.map((n) => n.en), ['Diagonal branch 1 (D1)', 'Diagonal branch 2 (D2)', 'Side branch of D1', 'Side branch of D2']);
assert.equal(byVertex.length, d.geometry.attributes.position.count);
assert.ok([0, 1, 2, 3].every((k) => byVertex.includes(k)) && byVertex.every((k) => k >= 0 && k <= 3));

// Takeoffs: D1 proximal-to-mid LAD, D2 mid LAD, no atlas diagonal here.
const [t1, t2] = d.userData.takeoffs;
assert.ok(t1 > 0.15 && t1 < 0.35, `D1 leaves the proximal-to-mid LAD (${t1})`);
assert.ok(t2 > t1 && t2 < 0.6, `D2 leaves the mid LAD, after D1 (${t2})`);

const pathLength = (pts) => pts.slice(1).reduce((s, p, i) => s + p.distanceTo(pts[i]), 0);
const nearestOnLad = (p) => ladPath.reduce((best, q, i) => (q.distanceTo(p) < best.d ? { d: q.distanceTo(p), i } : best), { d: Infinity, i: -1 });
const towardLv = new THREE.Vector3(1, 0, 0);
const [c1, c2] = d.userData.centerlines;
assert.ok(pathLength(c1) > pathLength(c2), 'D1 is the longer');
for (const [k, cl] of [c1, c2].entries()) {
  const label = `D${k + 1}`;
  // It starts on the LAD centreline.
  assert.ok(nearestOnLad(cl[0]).d < 0.03, `${label} starts on the LAD`);
  // It follows the epicardium: the centreline stays just above the LV surface, never inside it.
  for (const p of cl.slice(2)) {
    const h = p.distanceTo(LV_CENTRE) - 1;
    assert.ok(h > 0.002 && h < 0.03, `${label} on the epicardium (height ${h.toFixed(4)})`);
  }
  // Acute takeoff: the first stretch makes 25-65 degrees with the LAD running distally.
  const at = nearestOnLad(cl[0]).i;
  const ladDir = ladPath[Math.min(80, at + 3)].clone().sub(ladPath[Math.max(0, at - 3)]).normalize();
  const first = cl[6].clone().sub(cl[0]).normalize();
  const angle = THREE.MathUtils.radToDeg(first.angleTo(ladDir));
  assert.ok(angle > 25 && angle < 65, `${label} leaves at an acute angle (${angle.toFixed(1)} deg)`);
  // Toward the LV lateral wall, away from the septum and the RV.
  const tip = cl.at(-1);
  assert.ok(tip.clone().sub(cl[0]).dot(towardLv) > 0.2, `${label} runs toward the lateral wall`);
  assert.ok(tip.x > cl[0].x && nearestOnLad(tip).d > 0.4, `${label} ends on the LV wall, away from the LAD`);
  // Not a straight line: the course bows away from its chord and its direction changes along it.
  const chord = tip.clone().sub(cl[0]);
  const bow = Math.max(...cl.map((p) => p.clone().sub(cl[0]).cross(chord).length() / chord.length()));
  assert.ok(bow > 0.06 * chord.length(), `${label} curves (bow ${(bow / chord.length()).toFixed(3)} of its chord)`);
  // Tortuous, not a smooth spiral: the turn (about the surface normal) changes side along the vessel.
  const step = 4, signs = [];
  for (let i = step; i + step < cl.length; i += step) {
    const a = cl[i].clone().sub(cl[i - step]), b = cl[i + step].clone().sub(cl[i]);
    const turn = a.clone().cross(b).dot(cl[i].clone().sub(LV_CENTRE).normalize()) / (a.length() * b.length());
    if (Math.abs(turn) > 0.01) signs.push(Math.sign(turn));
  }
  const flips = signs.slice(1).filter((v, i) => v !== signs[i]).length;
  assert.ok(flips >= 1, `${label} meanders: its turn changes side (${flips} times)`);
}

// Side twigs: a few per diagonal, leaving it along its course and running on the epicardium.
const twigs = d.userData.twigs;
assert.deepEqual([0, 1].map((k) => twigs.filter((t) => t.parent === k).length), [3, 2], 'three twigs on D1, two on D2');
for (const { parent, points } of twigs) {
  const cl = [c1, c2][parent];
  const gap = Math.min(...cl.map((q) => q.distanceTo(points[0])));
  assert.ok(gap < 0.03, `a twig of D${parent + 1} leaves from it (${gap.toFixed(3)})`);
  assert.ok(points.at(-1).distanceTo(points[0]) > 0.15, 'a twig runs away from its parent');
  for (const p of points.slice(2)) {
    const h = p.distanceTo(LV_CENTRE) - 1;
    assert.ok(h > 0.001 && h < 0.02, `twig on the epicardium (height ${h.toFixed(4)})`);
  }
}

console.log('PASS: schematic diagonals: D1/D2 from the proximal-to-mid and mid LAD, acute takeoff, on the epicardium toward the lateral LV wall, curved course with side twigs, TR/EN names');
