// Procedural thorax for the schematic coronary fluoroscopy: vertebral column, ribs, sternum,
// clavicles, diaphragm domes, lungs, heart and mediastinal shadows. Pure geometry, no DOM.
//
// Model frame and units: the frame of CORONARY_VESSEL_TREES (+X patient right, +Y cranial,
// +Z anterior; one unit is about 3.5 cm). All sizes below are designed teaching proportions
// scaled to that heart, not measurements of a patient.

import { projectRigid } from './fluoro-projection.js';

/** Midline (spine, sternum) in model X; the heart (centre about -0.35) lies mostly to its left. */
export const MIDLINE_X = 0.15;
const SPINE = Object.freeze({
  bodyZ: -2.75, halfWidth: 0.6, halfDepth: 0.45, bodyHeight: 0.6, pitch: 0.74,
  topY: 4.3, count: 15, pedicleX: 0.42, pedicleZ: -3.2, spinousZ: -3.95, transverseX: 0.95
});
const CHEST = Object.freeze({ centreZ: -0.7, halfWidth: 4.0, halfDepth: 2.7, ribDrop: 2.4, ribHeight: 0.3 });
// Width of each rib arc relative to the mid-thorax ellipse (upper ribs are short; 11-12 float).
const RIB_WIDTH = Object.freeze([0.55, 0.74, 0.86, 0.94, 0.98, 1, 1, 1, 0.98, 0.95, 0.9, 0.84]);
const RIB_SAMPLES = 22;
const RIB_START = 0.22;
const RIB_END = 2.35;
const FLOATING_RIB_END = 1.35;
/** Highest points of the hemidiaphragm domes; the right dome sits higher than the left. */
export const DIAPHRAGM = Object.freeze({
  right: Object.freeze({ apexX: 1.75, apexY: -1.72 }),
  left: Object.freeze({ apexX: -1.9, apexY: -1.98 }),
  apexZ: -0.3, curveX: 0.11, curveZ: 0.09, posteriorDrop: 0.22, minZ: -3.3, maxZ: 1.9,
  minX: -5.2, maxX: 5.4, blend: 0.35
});
const DOME_X_SAMPLES = 40;
const DOME_Z_SAMPLES = 14;
/** Soft-tissue ellipsoids: centre and radii (model units). */
const SOFT = Object.freeze({
  heart: { c: [-0.4, -0.2, 0.05], r: [2.05, 1.75, 1.6] },
  mediastinum: { c: [MIDLINE_X, 2.9, -0.7], r: [0.95, 2.3, 1.2] },
  rightLung: { c: [MIDLINE_X + 2.3, 0.6, -0.9], r: [1.75, 3.3, 2.2] },
  leftLung: { c: [MIDLINE_X - 2.4, 0.5, -1.0], r: [1.6, 3.2, 2.1] }
});
/** Thoracic aorta centreline (ascending, arch, descending); the femoral catheter follows it. */
export const AORTA_PATH = Object.freeze([
  [0.2, 0.9, 0.0], [0.4, 1.9, -0.05], [0.42, 2.75, -0.25], [0.12, 3.45, -0.85],
  [-0.32, 3.35, -1.55], [-0.55, 2.7, -2.05], [-0.58, 0, -2.15], [-0.55, -4, -2.2], [-0.5, -8, -2.25]
].map(Object.freeze));

const project = (p, alpha, beta) => projectRigid(p[0], p[1], p[2], alpha, beta);

/** y of the centre of vertebra i (0 = upper thoracic, about T1). */
export function vertebraY(i) {
  return SPINE.topY - i * SPINE.pitch;
}

/**
 * 2D ellipse (u, v, semi-axes, angle) of a projected axis-aligned ellipsoid.
 * @param {{c:number[], r:number[]}} e
 * @param {number} alpha
 * @param {number} beta
 * @returns {{u:number, v:number, rx:number, ry:number, angle:number}}
 */
export function projectEllipsoid(e, alpha, beta) {
  const c = project(e.c, alpha, beta);
  // Columns of the local projection Jacobian times the radii.
  const cols = [0, 1, 2].map(k => {
    const p = [...e.c];
    p[k] += e.r[k];
    const q = project(p, alpha, beta);
    return [q.u - c.u, q.v - c.v];
  });
  const sxx = cols.reduce((s, [a]) => s + a * a, 0);
  const syy = cols.reduce((s, [, b]) => s + b * b, 0);
  const sxy = cols.reduce((s, [a, b]) => s + a * b, 0);
  const tr = (sxx + syy) / 2;
  const det = Math.sqrt(Math.max(0, ((sxx - syy) / 2) ** 2 + sxy * sxy));
  return {
    u: c.u, v: c.v,
    rx: Math.sqrt(tr + det), ry: Math.sqrt(Math.max(0, tr - det)),
    angle: 0.5 * Math.atan2(2 * sxy, sxx - syy)
  };
}

function convexHull(points) {
  const pts = [...points].sort((a, b) => a.u - b.u || a.v - b.v);
  const cross = (o, a, b) => (a.u - o.u) * (b.v - o.v) - (a.v - o.v) * (b.u - o.u);
  const half = list => list.reduce((hull, p) => {
    while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop();
    hull.push(p);
    return hull;
  }, []);
  const lower = half(pts);
  const upper = half([...pts].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function endPlate(y, alpha, beta) {
  const n = 12;
  return Array.from({ length: n }, (_, k) => {
    const t = (k / n) * Math.PI * 2;
    const p = [MIDLINE_X + SPINE.halfWidth * Math.cos(t), y, SPINE.bodyZ + SPINE.halfDepth * Math.sin(t)];
    const q = project(p, alpha, beta);
    return { u: q.u, v: q.v };
  });
}

function vertebra(i, alpha, beta) {
  const y = vertebraY(i);
  const top = endPlate(y + SPINE.bodyHeight / 2, alpha, beta);
  const bottom = endPlate(y - SPINE.bodyHeight / 2, alpha, beta);
  const ell = (c, r) => projectEllipsoid({ c, r }, alpha, beta);
  return {
    index: i,
    body: convexHull([...top, ...bottom]),
    plates: [top, bottom],
    pedicles: [-1, 1].map(s => ell([MIDLINE_X + s * SPINE.pedicleX, y + 0.08, SPINE.pedicleZ], [0.1, 0.15, 0.22])),
    transverse: [-1, 1].map(s => ell([MIDLINE_X + s * SPINE.transverseX, y + 0.1, -3.35], [0.32, 0.11, 0.14])),
    spinous: ell([MIDLINE_X, y - 0.25, SPINE.spinousZ], [0.1, 0.32, 0.45])
  };
}

/**
 * Centreline of one rib in the model frame, from the costovertebral joint to the anterior end.
 * @param {number} n rib number 1..12
 * @param {number} side +1 patient right, -1 patient left
 * @returns {number[][]}
 */
export function ribCentreline(n, side) {
  const width = RIB_WIDTH[n - 1];
  const end = n >= 11 ? FLOATING_RIB_END : RIB_END;
  const y0 = vertebraY(n - 1) + 0.12;
  return Array.from({ length: RIB_SAMPLES }, (_, k) => {
    const phi = RIB_START + (end - RIB_START) * (k / (RIB_SAMPLES - 1));
    const t = (phi - RIB_START) / (RIB_END - RIB_START);
    return [
      MIDLINE_X + side * CHEST.halfWidth * width * Math.sin(phi),
      y0 + 0.18 * Math.sin(t * Math.PI) - CHEST.ribDrop * t ** 1.6,
      CHEST.centreZ - CHEST.halfDepth * Math.cos(phi)
    ];
  });
}

function hemiDomeY(side, x, dz) {
  const d = DIAPHRAGM[side];
  const posterior = dz < 0 ? DIAPHRAGM.posteriorDrop * dz * dz : 0;
  return d.apexY - DIAPHRAGM.curveX * (x - d.apexX) ** 2 - DIAPHRAGM.curveZ * dz * dz - posterior;
}

/** Height of the diaphragm surface: the two domes joined by a smooth maximum (central tendon). */
export function domeY(x, z) {
  const dz = z - DIAPHRAGM.apexZ;
  const a = hemiDomeY('right', x, dz);
  const b = hemiDomeY('left', x, dz);
  return (a + b + Math.sqrt((a - b) ** 2 + DIAPHRAGM.blend ** 2)) / 2;
}

/**
 * Upper outline of the projected diaphragm: for each lateral sample, the highest projected point
 * of the dome surface (the silhouette the beam sees).
 * @param {number} alpha
 * @param {number} beta
 * @returns {{u:number, v:number}[]} ordered by model x (patient left to right)
 */
export function diaphragmEnvelope(alpha, beta) {
  return Array.from({ length: DOME_X_SAMPLES }, (_, i) => {
    const x = DIAPHRAGM.minX + (DIAPHRAGM.maxX - DIAPHRAGM.minX) * (i / (DOME_X_SAMPLES - 1));
    let best = null;
    for (let k = 0; k < DOME_Z_SAMPLES; k++) {
      const z = DIAPHRAGM.minZ + (DIAPHRAGM.maxZ - DIAPHRAGM.minZ) * (k / (DOME_Z_SAMPLES - 1));
      const q = project([x, domeY(x, z), z], alpha, beta);
      if (!best || q.v < best.v) best = { u: q.u, v: q.v };
    }
    return best;
  });
}

const projectLine = (pts, alpha, beta) => pts.map(p => {
  const q = project(p, alpha, beta);
  return { u: q.u, v: q.v, s: q.perspective };
});

function sternum(alpha, beta) {
  const zAt = y => CHEST.centreZ + CHEST.halfDepth - 0.05 * (3.4 - y);
  return projectLine([3.5, 2.6, 1.6, 0.6, -0.4, -1.3].map(y => [MIDLINE_X, y, zAt(y)]), alpha, beta);
}

function clavicle(side, alpha, beta) {
  const pts = [[0.35, 3.75, 1.75], [1.6, 3.95, 1.3], [2.9, 4.25, 0.4], [3.9, 4.45, -0.5]]
    .map(([x, y, z]) => [MIDLINE_X + side * x, y, z]);
  return projectLine(pts, alpha, beta);
}

/**
 * Whole thorax projected for one C-arm position, in projection units (same u, v as
 * projectPoint). Bones do not move with the cardiac cycle.
 * @param {number} alpha
 * @param {number} beta
 * @returns {object} frozen scene: vertebrae, ribs, sternum, clavicles, diaphragm, soft, aorta
 */
export function buildThoraxScene(alpha, beta) {
  const vertebrae = Array.from({ length: SPINE.count }, (_, i) => vertebra(i, alpha, beta));
  const ribs = [];
  for (let n = 1; n <= RIB_WIDTH.length; n++) {
    for (const side of [1, -1]) ribs.push({ n, side, pts: projectLine(ribCentreline(n, side), alpha, beta) });
  }
  const soft = Object.fromEntries(Object.entries(SOFT).map(([k, e]) => [k, projectEllipsoid(e, alpha, beta)]));
  return Object.freeze({
    vertebrae, ribs, ribHeight: CHEST.ribHeight,
    sternum: sternum(alpha, beta),
    clavicles: [clavicle(1, alpha, beta), clavicle(-1, alpha, beta)],
    diaphragm: diaphragmEnvelope(alpha, beta),
    soft,
    aorta: projectLine(AORTA_PATH, alpha, beta)
  });
}

/**
 * Projected centre of the vertebral column at a height (u, v), for tests and labels.
 * @param {number} y model height
 * @param {number} alpha
 * @param {number} beta
 * @returns {{u:number, v:number}}
 */
export function spineCentreAt(y, alpha, beta) {
  const q = project([MIDLINE_X, y, SPINE.bodyZ], alpha, beta);
  return { u: q.u, v: q.v };
}
