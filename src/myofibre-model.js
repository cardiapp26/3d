/**
 * Muscle fibre layout of the left ventricular wall, traced through the wall
 * map (lv-wall-map.js). The helix angle runs smoothly from a right-handed
 * helix under the endocardium, through circular fibres in mid-wall, to a
 * left-handed helix under the epicardium. Rule-based teaching geometry: the
 * angles follow the described pattern, they are not measured in a patient.
 */
import { sampleLevel, sampleRadii } from './lv-wall-map.js';

export const ENDO_HELIX = Math.PI / 3;
export const POINTS_PER_FIBRE = 14;
const STEP = 0.055;            // arc length between two points, heart units
// Fibres stay between the ring and the apex; the inner layers end where the
// cavity ends, the outer ones wind over the tip.
const TOP = 0.02, INNER_TIP = 0.86, OUTER_TIP = 0.997;
const tipOf = depth => INNER_TIP + (OUTER_TIP - INNER_TIP) * depth;
const TAU = Math.PI * 2;

/** Helix angle (radians) at a depth: 0 = endocardium, 1 = epicardium. Positive = right-handed. */
export const helixAngle = depth => ENDO_HELIX * (1 - 2 * Math.max(0, Math.min(1, depth)));

/** Small seeded generator (mulberry32), so every load draws the same heart. */
function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * @returns {{count:number, position:Float32Array, tangent:Float32Array, depth:Float32Array, tint:Float32Array, index:Uint32Array}}
 */
export function traceFibres(wall, { count = 40000, seed = 7 } = {}) {
  const { frame, u, v } = wall, { base, axis, length } = frame;
  const n = POINTS_PER_FIBRE, rand = random(seed);
  const position = new Float32Array(count * n * 3), tangent = new Float32Array(count * n * 3);
  const depth = new Float32Array(count * n), tint = new Float32Array(count * n), index = new Uint32Array(count * (n - 1) * 2);
  const level = {}, radii = {};
  const radiusAt = (t, th, d) => { sampleLevel(wall, t, level); sampleRadii(wall, level, th, radii); return radii.ri + (radii.re - radii.ri) * d; };
  let rMax = 0;
  for (const r of wall.outer) rMax = Math.max(rMax, r);
  for (let f = 0; f < count; f++) {
    // Even density in the wall: accept a seed in proportion to its radius.
    let t, th, d;
    do { d = rand(); t = TOP + (OUTER_TIP - TOP) * rand(); th = rand() * TAU; } while (t > tipOf(d) || rand() * rMax > radiusAt(t, th, d));
    const alpha = helixAngle(d) + (rand() - 0.5) * 0.16, shade = rand();
    // Walk toward the end that has more room, then write the points in order.
    const dir = Math.sin(alpha) * (0.5 - t) >= 0 ? 1 : -1;
    for (let k = 0; k < n; k++) {
      const o = f * n + k, r = radiusAt(t, th, d);
      const a = level.ca + r * Math.cos(th), b = level.cb + r * Math.sin(th);
      for (let c = 0; c < 3; c++) position[o * 3 + c] = base[c] + axis[c] * length * t + u[c] * a + v[c] * b;
      depth[o] = d; tint[o] = shade;
      const slope = (radiusAt(Math.min(1, t + 0.01), th, d) - radiusAt(Math.max(0, t - 0.01), th, d)) / 0.02;
      th += dir * Math.cos(alpha) * STEP / Math.max(r, 0.04);
      t = Math.max(TOP, Math.min(tipOf(d), t + dir * Math.sin(alpha) * STEP / Math.hypot(length, slope)));
    }
    for (let k = 0; k < n; k++) {
      const o = (f * n + k) * 3, p = (f * n + Math.max(0, k - 1)) * 3, q = (f * n + Math.min(n - 1, k + 1)) * 3;
      const x = position[q] - position[p], y = position[q + 1] - position[p + 1], z = position[q + 2] - position[p + 2], l = Math.hypot(x, y, z) || 1;
      tangent[o] = x / l; tangent[o + 1] = y / l; tangent[o + 2] = z / l;
      if (k < n - 1) { const e = (f * (n - 1) + k) * 2; index[e] = f * n + k; index[e + 1] = f * n + k + 1; }
    }
  }
  return { count, position, tangent, depth, tint, index };
}
