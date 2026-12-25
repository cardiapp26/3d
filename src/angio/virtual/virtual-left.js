// Left coronary system of the procedural generator: left main (or separate ostia), LAD with
// diagonals and septals, ramus intermedius, circumflex with obtuse marginals, and the
// dominance-dependent posterior branches when the circumflex is dominant. Pure, no DOM.
// Calibres in mm are designed teaching values with a seeded spread of about 8 %.

import { grooveT, surfacePoint, surfaceRadius, surfaceDistance, fromHeart, toHeart, posteriorGroove, LANDMARKS } from './virtual-surface.js';
import { epicardialPath, intramuralPath } from './virtual-path.js';
import { LEFT_MAIN_LENGTH } from './virtual-anatomy.js';
import { makeVessel, splitTrunk, segmentAt, sizeTakeoffs, indexAtHeight, liftFor, tortuosityFor } from './virtual-build.js';

const DEG = Math.PI / 180;
/** Left coronary ostium in the left sinus (the reference tree's LM origin). */
export const LEFT_OSTIUM = Object.freeze([-0.25, 0.95, 0.22]);
/** Designed calibres (mm) at the origin of each vessel. */
const CAL = Object.freeze({ lad: 3.6, lcxNonDominant: 3.1, lcxDominant: 3.7, ri: 2.3, d: [2.4, 1.9, 1.5], s: [1.4, 1.15, 1.0, 0.9, 0.8], om: [2.4, 2.0, 1.6], pda: 2.1, plb: 1.9, avna: 1.0, sna: 1.1 });
/** Takeoff heights (t) of diagonals and septals along the LAD (designed). */
const DIAG_T = Object.freeze([[-0.04, 0.1], [0.24, 0.38], [0.46, 0.56]]);
const SEPT_T = Object.freeze([[-0.06, 0.06], [0.16, 0.26], [0.34, 0.42], [0.5, 0.58], [0.64, 0.72]]);
/** Obtuse marginal takeoff azimuths (degrees, designed). */
const OM_THETA = Object.freeze([[-6, 6], [16, 26], [32, 42]]);
/** Azimuth where a non-dominant, co-dominant or dominant circumflex ends (degrees, designed). */
const LCX_END = Object.freeze({ right: [32, 50], co: [86, 94], left: [LANDMARKS.CRUX, LANDMARKS.CRUX] });

const spread = (rng, x) => x * rng.range(0.92, 1.08);
const along = (from, to, k) => from.map((x, i) => x + (to[i] - x) * k);

function leftMain(rng, anat) {
  if (anat.leftMain === 'absent') return null;
  const target = surfacePoint(LANDMARKS.LEFT_MAIN_BIFURCATION * DEG, grooveT(LANDMARKS.LEFT_MAIN_BIFURCATION * DEG) + 0.02, 0.06);
  const dir = target.map((x, i) => x - LEFT_OSTIUM[i]);
  const dist = Math.hypot(...dir);
  const len = LEFT_MAIN_LENGTH[anat.leftMain] * rng.range(0.9, 1.1);
  const bif = along(LEFT_OSTIUM, target, Math.min(1.05, len / dist));
  const mid = along(LEFT_OSTIUM, bif, 0.5).map((x, i) => x + (i === 1 ? 0.02 : rng.jitter(0.015)));
  return intramuralPath({ start: LEFT_OSTIUM, points: [mid, bif], rng, tortAmp: 0 });
}

function ladNodes(rng, anat) {
  const j = () => rng.jitter(3);
  const nodes = [
    { theta: -46 + j(), t: -0.1 }, { theta: -55 + j(), t: 0.14 }, { theta: -62 + j(), t: 0.38 },
    { theta: -68 + j(), t: 0.6 }, { theta: -77 + j(), t: 0.79 }
  ];
  if (!anat.ladWrap) return [...nodes, { theta: -88 + j(), t: rng.range(0.88, 0.93) }];
  return [...nodes, { theta: -95 + j(), t: 0.93 }, { theta: -120, t: 0.985 }, { theta: 85, t: 0.965 }, { theta: 82 + j(), t: rng.range(0.86, 0.9) }];
}

function lcxNodes(rng, startTheta, endTheta) {
  const nodes = [];
  const steps = Math.max(2, Math.ceil((endTheta - startTheta) / 16));
  for (let k = 1; k <= steps; k++) {
    const th = startTheta + ((endTheta - startTheta) * k) / steps + (k < steps ? rng.jitter(2) : 0);
    nodes.push({ theta: th, t: grooveT(th * DEG) + 0.03 + rng.jitter(0.015) });
  }
  return nodes;
}

function trunk(rng, anat, start, nodes, caliber, freeArc) {
  return epicardialPath({ start, nodes, lift: liftFor(caliber), rng, tortAmp: tortuosityFor(anat.tortuosity, caliber), freeArc });
}

/** A branch leaving its parent off the surface (near the aortic root) blends onto it over this arc. */
const OFF_SURFACE_BLEND = 0.25;
const ON_SURFACE_TOLERANCE = 0.04;

function branch(rng, anat, { id, parent, origin, start, nodes, caliber, takeoff }) {
  const off = Math.abs(surfaceDistance(start) - liftFor(caliber)) > ON_SURFACE_TOLERANCE;
  const freeArc = off ? OFF_SURFACE_BLEND : 0;
  const points = trunk(rng, anat, start, nodes, caliber, freeArc);
  return makeVessel({ id, parent, origin, points, caliberMm: caliber, takeoffCaliberMm: takeoff, surfaceFromArc: freeArc });
}

function septal(rng, { id, parent, start, caliber, size, takeoff }) {
  const h = toHeart(start);
  const sept = LANDMARKS.SEPTUM * DEG;
  const at = (dt, f) => fromHeart(sept, h.t + dt * size, f * surfaceRadius(sept, h.t + dt * size));
  const points = intramuralPath({ start, points: [at(0.05, 0.82), at(0.14, 0.6), at(0.24, 0.4)], rng, tortAmp: 0.006 });
  return makeVessel({ id, parent, points, caliberMm: caliber, course: 'intramural', takeoffCaliberMm: takeoff });
}

function diagonalNodes(rng, h, size) {
  const th = h.theta / DEG;
  return [
    { theta: th + 13 + rng.jitter(3), t: h.t + 0.07 },
    { theta: th + 28 + rng.jitter(4), t: h.t + 0.2 * size },
    { theta: th + 40 + rng.jitter(5), t: Math.min(0.9, h.t + 0.38 * size) }
  ];
}

function marginalNodes(rng, h, size) {
  const th = h.theta / DEG;
  return [
    { theta: th + 4 + rng.jitter(2), t: h.t + 0.14 },
    { theta: th + 8 + rng.jitter(4), t: h.t + 0.38 * size },
    { theta: th + 10 + rng.jitter(5), t: Math.min(0.86, h.t + 0.66 * size) },
    { theta: th + 9 + rng.jitter(5), t: Math.min(0.9, h.t + 0.85 * size) }
  ];
}

function ladTakeoffs(rng, anat, pts) {
  const takeoffs = [];
  const used = new Set();
  const place = (kind, idx, k) => {
    let i = Math.max(4, idx);
    while (used.has(i) || used.has(i - 1) || used.has(i + 1)) i++;
    used.add(i);
    takeoffs.push({ kind, k, index: i });
  };
  for (let k = 0; k < anat.diagonals; k++) place('D', indexAtHeight(pts, rng.range(...DIAG_T[k])), k);
  for (let k = 0; k < anat.septals; k++) place('S', indexAtHeight(pts, rng.range(...SEPT_T[k])), k);
  return takeoffs.sort((a, b) => a.index - b.index).map(b => ({
    ...b,
    caliberMm: spread(rng, b.kind === 'D' ? CAL.d[b.k] : CAL.s[b.k])
  }));
}

function buildLad(rng, anat, start, parent) {
  const caliber = spread(rng, CAL.lad);
  const freeArc = parent ? 0.45 : 0.55;
  const pts = trunk(rng, anat, start, ladNodes(rng, anat), caliber, freeArc);
  const { spans, takeoffs } = sizeTakeoffs(pts.length, caliber, ladTakeoffs(rng, anat, pts));
  const firstMajor = takeoffs.find(b => (b.kind === 'D' && b.k === 0) || (b.kind === 'S' && b.k === 0));
  const d2 = takeoffs.find(b => b.kind === 'D' && b.k === 1);
  const pEnd = firstMajor.index;
  const mEnd = d2 ? d2.index : Math.max(pEnd + 4, Math.round(pts.length * 0.55));
  const { vessels, ranges } = splitTrunk(pts, spans, [{ id: 'pLAD', end: pEnd }, { id: 'mLAD', end: mEnd }, { id: 'dLAD' }], { parent, surfaceFromArc: freeArc });
  const branches = takeoffs.map((b) => {
    const segParent = segmentAt(ranges, b.index);
    const startPt = pts[b.index];
    if (b.kind === 'S') return septal(rng, { id: `S${b.k + 1}`, parent: segParent, start: startPt, caliber: b.caliberMm, size: b.k === 0 ? 1.2 : 1 - b.k * 0.12, takeoff: b.takeoffCaliberMm });
    const size = rng.range(0.8, 1.15) * (1 - b.k * 0.12);
    return branch(rng, anat, { id: `D${b.k + 1}`, parent: segParent, start: startPt, nodes: diagonalNodes(rng, toHeart(startPt), size), caliber: b.caliberMm, takeoff: b.takeoffCaliberMm });
  });
  return [...vessels, ...branches];
}

function ramus(rng, anat, bif) {
  const caliber = spread(rng, CAL.ri);
  const nodes = [{ theta: -27 + rng.jitter(3), t: -0.06 }, { theta: -20 + rng.jitter(4), t: 0.14 }, { theta: -14 + rng.jitter(4), t: 0.34 }, { theta: -10 + rng.jitter(5), t: rng.range(0.5, 0.62) }];
  const points = trunk(rng, anat, bif, nodes, caliber, 0.3);
  return makeVessel({ id: 'RI', parent: 'LMCA', points, caliberMm: caliber, surfaceFromArc: 0.3 });
}

export { spread, trunk, branch, CAL, LCX_END, OM_THETA, marginalNodes, posteriorGroove };
export { buildLad, leftMain, ramus, lcxNodes };
