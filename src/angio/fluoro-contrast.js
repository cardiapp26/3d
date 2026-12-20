// Contrast injection timing for the schematic coronary fluoroscopy. Pure, no DOM.
// Arrival is proportional to the path length from the ostium along the model tree (3D length,
// independent of the C-arm view). Speeds and durations are designed teaching values.

import { distance3D } from './angio-data.js';

/** Contrast front speed along the tree (model units per second, about 14 cm/s). */
export const FLOW_SPEED = 4.0;
/** Time for a point to reach full opacity once the front arrives (s). */
export const RISE_S = 0.12;
/** Bolus length in time: a point stays filled this long after arrival before washout (s). */
export const BOLUS_S = 1.7;
/** Washout time constant (s). */
export const WASHOUT_TAU_S = 0.55;
/** Lesions at or above this percent slow distal filling (TIMI 1-2 style, designed value). */
export const SLOW_FLOW_PCT = 95;
const SLOW_DELAY_S = 0.55;
const SLOW_SPEED_FACTOR = 0.35;
const SLOW_PEAK = 0.45;
/** Washout time constants counted before an injection is treated as finished. */
const WASHOUT_TAILS = 4;

function cumulative(points) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + distance3D(points[i - 1], points[i]));
  return cum;
}

/** Arc position on a polyline nearest to a point (projection onto each segment). */
function arcOfNearest(points, cum, p) {
  let best = { d: Infinity, s: 0 };
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / len2));
    const d = distance3D(p, [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]);
    if (d < best.d) best = { d, s: cum[i] + (cum[i + 1] - cum[i]) * t };
  }
  return best.s;
}

/**
 * Arc position (model units) of a lesion on its vessel, using the renderer's posFraction rule
 * (fraction of the segment count, then linear inside the segment).
 * @param {number[]} cum cumulative 3D lengths of the vessel points
 * @param {number} posFraction
 * @returns {number}
 */
export function lesionArc(cum, posFraction) {
  const segs = cum.length - 1;
  const seg = Math.min(segs - 1, Math.floor(posFraction * segs));
  const t = posFraction * segs - seg;
  return cum[seg] + (cum[seg + 1] - cum[seg]) * t;
}

function lesionEffect(entry, lesion) {
  if (!lesion) return null;
  const s = lesionArc(entry.cum, lesion.posFraction ?? 0.5);
  if (lesion.pct >= 100) return { s, blocked: true };
  if (lesion.pct >= SLOW_FLOW_PCT) return { s, blocked: false, slow: true };
  return null;
}

function inheritFrom(parent, attach) {
  const fx = parent.effect;
  const before = fx && fx.s <= attach;
  return {
    start: parent.start + attach,
    blocked: parent.blocked || Boolean(before && fx.blocked),
    slow: parent.slow || Boolean(before && fx.slow)
  };
}

/**
 * Flow map of a vessel tree: for each vessel its start distance from the ostium, cumulative
 * lengths, and whether an upstream lesion blocks or slows it.
 * @param {ReadonlyArray<{id:string, parent?:string, points:number[][]}>} vessels
 * @param {ReadonlyArray<{vesselId:string, pct:number, posFraction?:number}>} lesions
 * @returns {Map<string, object>}
 */
export function buildFlowMap(vessels, lesions = []) {
  const map = new Map();
  const byId = new Map(vessels.map(v => [v.id, v]));
  const visit = v => {
    if (map.has(v.id)) return map.get(v.id);
    const cum = cumulative(v.points);
    const parentVessel = v.parent ? byId.get(v.parent) : null;
    const parent = parentVessel ? visit(parentVessel) : null;
    const base = parent
      ? inheritFrom(parent, arcOfNearest(parentVessel.points, parent.cum, v.points[0]))
      : { start: 0, blocked: false, slow: false };
    const entry = { id: v.id, cum, length: cum[cum.length - 1], ...base };
    entry.effect = lesionEffect(entry, lesions.find(l => l && l.vesselId === v.id && l.pct > 0));
    map.set(v.id, entry);
    return entry;
  };
  vessels.forEach(visit);
  return map;
}

/**
 * Timing of the contrast front at a point of a vessel.
 * @param {object} entry flow map entry
 * @param {number} s arc position on the vessel (model units)
 * @returns {{arrival:number, peak:number}} arrival in seconds (Infinity when nothing fills)
 */
export function arrivalAt(entry, s) {
  const fx = entry.effect;
  if (entry.blocked || (fx && fx.blocked && s > fx.s)) return { arrival: Infinity, peak: 0 };
  const distal = fx && fx.slow && s > fx.s;
  let arrival = (entry.start + s) / FLOW_SPEED;
  if (entry.slow || distal) {
    const slowFrom = distal ? entry.start + fx.s : entry.start;
    const slowLen = entry.start + s - slowFrom;
    arrival = slowFrom / FLOW_SPEED + SLOW_DELAY_S + slowLen / (FLOW_SPEED * SLOW_SPEED_FACTOR);
  }
  return { arrival, peak: entry.slow || distal ? SLOW_PEAK : 1 };
}

const smoothstep = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/**
 * Contrast opacity (0..1) at a point.
 * @param {object} entry flow map entry
 * @param {number} s arc position on the vessel
 * @param {number|null} t seconds since the injection began; null means no injection running
 * @param {boolean} hold true keeps the tree filled outside injections and after washout
 * @returns {number}
 */
export function opacityAt(entry, s, t, hold) {
  const { arrival, peak } = arrivalAt(entry, s);
  if (!Number.isFinite(arrival)) return 0;
  if (t === null || t === undefined) return hold ? peak : 0;
  const fill = smoothstep((t - arrival) / RISE_S);
  const washStart = arrival + BOLUS_S;
  const wash = t > washStart ? Math.exp(-(t - washStart) / WASHOUT_TAU_S) : 1;
  const level = fill * wash;
  // In hold mode the tree refills to its held level once the front has passed.
  return peak * (hold && t > arrival ? Math.max(level, fill) : level);
}

/**
 * Arc position the contrast front has reached on a vessel at time t (the vessel length when
 * the whole vessel has filled, 0 when nothing has arrived).
 * @param {object} entry
 * @param {number|null} t
 * @param {boolean} hold
 * @returns {number}
 */
export function frontOn(entry, t, hold) {
  const fx = entry.effect;
  const end = fx && fx.blocked ? fx.s : entry.length;
  if (entry.blocked) return 0;
  if (t === null || t === undefined) return hold ? end : 0;
  let lo = 0;
  let hi = end;
  if (arrivalAt(entry, 0).arrival > t) return 0;
  if (arrivalAt(entry, end).arrival <= t) return end;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (arrivalAt(entry, mid).arrival <= t) lo = mid; else hi = mid;
  }
  return lo;
}

/**
 * Seconds until the last filled point of the tree has washed out.
 * @param {Map<string, object>} flowMap
 * @returns {number}
 */
export function injectionDuration(flowMap) {
  let last = 0;
  for (const entry of flowMap.values()) {
    const end = entry.effect && entry.effect.blocked ? entry.effect.s : entry.length;
    const { arrival } = arrivalAt(entry, end);
    if (Number.isFinite(arrival)) last = Math.max(last, arrival);
  }
  return last + BOLUS_S + WASHOUT_TAILS * WASHOUT_TAU_S;
}
