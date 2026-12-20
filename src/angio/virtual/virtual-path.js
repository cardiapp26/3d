// Smooth vessel centrelines on the epicardial surface for the procedural generator. Pure, no DOM.
// Control nodes are given in heart coordinates (azimuth in degrees, height t) or as model points;
// the course is a centripetal Catmull-Rom spline, resampled at a uniform step, snapped onto the
// lifted surface, then given small-scale tortuosity (sums of sines along the surface, seeded).

import { surfacePoint, snapToSurface, HEART_FRAME } from './virtual-surface.js';

const DEG = Math.PI / 180;
/** Spline samples per control span before resampling. */
const SPLINE_SAMPLES = 24;
/** Uniform spacing of the final centreline points (model units, about 2.5 mm). */
export const PATH_STEP = 0.07;
/** Tortuosity wavelengths (model units) and their relative weights (designed display values). */
const TORT_WAVES = Object.freeze([[0.3, 0.45], [0.52, 0.35], [0.95, 0.3]]);
/** Arc length over which the tortuosity fades in after the origin. */
const TORT_FADE_IN = 0.3;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = a => Math.hypot(a[0], a[1], a[2]);
const unit = a => mul(a, 1 / (len(a) || 1));
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const smooth01 = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/**
 * Cumulative arc lengths of a polyline.
 * @param {ReadonlyArray<ReadonlyArray<number>>} pts
 * @returns {number[]}
 */
export function cumulative(pts) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + len(sub(pts[i], pts[i - 1])));
  return cum;
}

/**
 * Point at an arc position of a polyline (linear between vertices).
 * @param {ReadonlyArray<ReadonlyArray<number>>} pts
 * @param {number[]} cum
 * @param {number} s
 * @returns {number[]}
 */
export function pointAtArc(pts, cum, s) {
  let i = 0;
  while (i < pts.length - 2 && cum[i + 1] < s) i++;
  const seg = cum[i + 1] - cum[i] || 1;
  const t = Math.max(0, Math.min(1, (s - cum[i]) / seg));
  return add(pts[i], mul(sub(pts[i + 1], pts[i]), t));
}

function catmullPoint(p0, p1, p2, p3, t) {
  // Centripetal Catmull-Rom (alpha 0.5): no cusps or self-loops on uneven control spacing.
  const k = (a, b) => Math.max(1e-4, Math.sqrt(len(sub(b, a))));
  const t1 = k(p0, p1);
  const t2 = t1 + k(p1, p2);
  const t3 = t2 + k(p2, p3);
  const u = t1 + (t2 - t1) * t;
  const lerp = (a, b, ta, tb) => add(mul(a, (tb - u) / (tb - ta)), mul(b, (u - ta) / (tb - ta)));
  const a1 = lerp(p0, p1, 0, t1);
  const a2 = lerp(p1, p2, t1, t2);
  const a3 = lerp(p2, p3, t2, t3);
  const b1 = lerp(a1, a2, 0, t2);
  const b2 = lerp(a2, a3, t1, t3);
  return lerp(b1, b2, t1, t2);
}

/**
 * Dense smooth curve through control points.
 * @param {ReadonlyArray<ReadonlyArray<number>>} ctrl
 * @returns {number[][]}
 */
export function splineThrough(ctrl) {
  if (ctrl.length < 3) return ctrl.map(p => [...p]);
  const ext = [add(ctrl[0], sub(ctrl[0], ctrl[1])), ...ctrl, add(ctrl[ctrl.length - 1], sub(ctrl[ctrl.length - 1], ctrl[ctrl.length - 2]))];
  const out = [[...ctrl[0]]];
  for (let i = 1; i < ext.length - 2; i++) {
    for (let k = 1; k <= SPLINE_SAMPLES; k++) out.push(catmullPoint(ext[i - 1], ext[i], ext[i + 1], ext[i + 2], k / SPLINE_SAMPLES));
  }
  return out;
}

/**
 * Resamples a polyline at a uniform arc step (keeps the first point exactly and ends at the last).
 * @param {ReadonlyArray<ReadonlyArray<number>>} pts
 * @param {number} step
 * @returns {number[][]}
 */
export function resample(pts, step) {
  const cum = cumulative(pts);
  const total = cum[cum.length - 1];
  const n = Math.max(2, Math.round(total / step) + 1);
  return Array.from({ length: n }, (_, i) => (i === 0 ? [...pts[0]] : pointAtArc(pts, cum, (total * i) / (n - 1))));
}

/** Outward direction from the long axis at a point. */
function radialOut(p) {
  const { origin, w } = HEART_FRAME;
  const d = sub(p, origin);
  return unit(sub(d, mul(w, dot(d, w))));
}

/**
 * Snaps a polyline onto the lifted surface; the first `freeArc` units blend in from the free
 * course (vessels that leave the aortic root reach the surface gradually). The first point stays.
 * @param {number[][]} pts
 * @param {number} lift
 * @param {number} freeArc
 * @returns {number[][]}
 */
export function snapPath(pts, lift, freeArc = 0) {
  const cum = cumulative(pts);
  return pts.map((p, i) => {
    if (i === 0) return p;
    const k = freeArc > 0 ? smooth01(cum[i] / freeArc) : 1;
    const q = snapToSurface(p, lift);
    return add(mul(p, 1 - k), mul(q, k));
  });
}

/**
 * Seeded small-scale tortuosity: lateral offsets along the surface, fading in after the origin.
 * @param {number[][]} pts uniformly spaced points
 * @param {{amp:number, rng:object, normal?:(p:number[]) => number[]}} opts
 * @returns {number[][]}
 */
export function addTortuosity(pts, { amp, rng, normal = radialOut }) {
  if (amp <= 0 || pts.length < 3) return pts;
  const waves = TORT_WAVES.map(([lambda, weight]) => ({ k: (2 * Math.PI) / (lambda * rng.range(0.8, 1.25)), weight, phase: rng.range(0, 2 * Math.PI) }));
  const cum = cumulative(pts);
  return pts.map((p, i) => {
    if (i === 0) return p;
    const tangent = unit(sub(pts[Math.min(pts.length - 1, i + 1)], pts[i - 1]));
    const side = unit(cross(tangent, normal(p)));
    const fade = smooth01(cum[i] / TORT_FADE_IN);
    const f = waves.reduce((s, wv) => s + wv.weight * Math.sin(wv.k * cum[i] + wv.phase), 0);
    return add(p, mul(side, amp * fade * f));
  });
}

/**
 * Control node to a model point: { theta (deg), t } on the lifted surface, or { p } as given.
 * @param {{theta?:number, t?:number, p?:ReadonlyArray<number>}} node
 * @param {number} lift
 * @returns {number[]}
 */
export function nodePoint(node, lift) {
  return node.p ? [...node.p] : surfacePoint(node.theta * DEG, node.t, lift);
}

/**
 * Epicardial centreline from control nodes: spline, uniform resampling, snapping, tortuosity.
 * @param {{start:ReadonlyArray<number>, nodes:object[], lift:number, rng:object, tortAmp:number, freeArc?:number}} spec
 * @returns {number[][]}
 */
export function epicardialPath({ start, nodes, lift, rng, tortAmp, freeArc = 0 }) {
  const ctrl = [[...start], ...nodes.map(n => nodePoint(n, lift))];
  const smooth = snapPath(resample(splineThrough(ctrl), PATH_STEP / 2), lift, freeArc);
  const wavy = addTortuosity(smooth, { amp: tortAmp, rng });
  return resample(snapPath(wavy, lift, freeArc), PATH_STEP);
}

/**
 * Intramural centreline (septal perforators, AV node artery): spline through model points, no
 * snapping; tortuosity uses a fixed reference normal.
 * @param {{start:ReadonlyArray<number>, points:ReadonlyArray<ReadonlyArray<number>>, rng:object, tortAmp:number}} spec
 * @returns {number[][]}
 */
export function intramuralPath({ start, points, rng, tortAmp }) {
  const ctrl = [[...start], ...points.map(p => [...p])];
  const smooth = resample(splineThrough(ctrl), PATH_STEP / 2);
  const wavy = addTortuosity(smooth, { amp: tortAmp, rng, normal: () => HEART_FRAME.w });
  return resample(wavy, PATH_STEP);
}
