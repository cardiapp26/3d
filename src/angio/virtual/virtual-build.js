// Shared building blocks of the procedural coronary generator: vessel records, trunk splitting
// into AHA segments, Murray-like calibre steps, branch takeoff search. Pure, no DOM.

import { vesselName, TERRITORY_COLORS } from './virtual-names.js';
import { toHeart } from './virtual-surface.js';
import { PATH_STEP } from './virtual-path.js';

/** Model units per millimetre (one unit is about 3.5 cm). */
export const UNITS_PER_MM = 1 / 35;
/** Gap between the epicardium and the vessel wall (model units; designed display value). */
const EPI_GAP = 0.012;
/** Smallest calibre a branch tapers to (mm) and the distal fraction of its origin calibre. */
const MIN_CALIBER_MM = 0.7;
const BRANCH_TAPER = 0.55;
/** Calibre loss per model unit of a trunk between branches (designed: gentle taper). */
const TRUNK_TAPER_PER_UNIT = 0.035;
/** Arc after the free (blending) part before a vessel is counted as on the surface: resampling moves points by up to a step. */
const BLEND_SLACK = 2 * PATH_STEP;
/** Tortuosity amplitude by level (model units; designed display values). */
export const TORTUOSITY_AMP = Object.freeze({ low: 0.012, moderate: 0.027, high: 0.048 });

const round3 = x => Math.round(x * 1000) / 1000;

/**
 * Centre lift above the surface for a vessel of a calibre (mm): its radius plus a small gap.
 * @param {number} caliberMm
 * @returns {number}
 */
export const liftFor = caliberMm => EPI_GAP + (caliberMm / 2) * UNITS_PER_MM;

/**
 * Tortuosity amplitude for a vessel: small vessels wind more (designed display value).
 * @param {string} level
 * @param {number} caliberMm
 * @returns {number}
 */
export function tortuosityFor(level, caliberMm) {
  const k = Math.max(0.8, Math.min(1.6, Math.sqrt(3.5 / Math.max(0.8, caliberMm))));
  return (TORTUOSITY_AMP[level] ?? TORTUOSITY_AMP.moderate) * k;
}

/**
 * Murray-like calibre after a branch leaves: d^3 = parent^3 - branch^3 (never below 55 % of the parent).
 * @param {number} parentMm
 * @param {number} branchMm
 * @returns {number}
 */
export function murrayAfter(parentMm, branchMm) {
  return Math.max(parentMm * 0.55, Math.cbrt(Math.max(0, parentMm ** 3 - branchMm ** 3)));
}

/**
 * Calibre of each span (i, i+1) of a trunk: gentle taper plus a Murray step after each branch.
 * @param {number} count number of points
 * @param {number} startMm
 * @param {ReadonlyArray<{index:number, caliberMm:number}>} branches
 * @returns {number[]} length count - 1
 */
export function trunkCalibers(count, startMm, branches) {
  const out = [];
  let d = startMm;
  for (let i = 0; i < count - 1; i++) {
    for (const b of branches) if (b.index === i) d = murrayAfter(d, b.caliberMm);
    d = Math.max(MIN_CALIBER_MM, d * (1 - TRUNK_TAPER_PER_UNIT * PATH_STEP));
    out.push(d);
  }
  return out;
}

/** A side branch is at most this fraction of its parent trunk just before the takeoff (designed). */
export const BRANCH_MAX_FRACTION = 0.85;

/**
 * Caps branch calibres below their trunk and returns the trunk span calibres plus each branch's
 * takeoff calibre (the trunk calibre just before it leaves).
 * @param {number} count trunk point count
 * @param {number} startMm trunk calibre at its origin
 * @param {ReadonlyArray<{index:number, caliberMm:number}>} takeoffs
 * @returns {{spans:number[], takeoffs:object[]}}
 */
export function sizeTakeoffs(count, startMm, takeoffs) {
  const last = count - 1;
  const inner = list => list.filter(b => b.index < last);
  const pre = (spans, i) => (i > 0 ? spans[Math.min(i, spans.length) - 1] : startMm);
  const first = trunkCalibers(count, startMm, inner(takeoffs));
  const capped = takeoffs.map(b => ({ ...b, caliberMm: Math.min(b.caliberMm, BRANCH_MAX_FRACTION * pre(first, b.index)) }));
  const spans = trunkCalibers(count, startMm, inner(capped));
  return { spans, takeoffs: capped.map(b => ({ ...b, takeoffCaliberMm: pre(spans, b.index) })) };
}

/**
 * Index of the first trunk point whose heart height t reaches t0 (from index `from`).
 * @param {ReadonlyArray<ReadonlyArray<number>>} pts
 * @param {number} t0
 * @param {number} [from]
 * @returns {number}
 */
export function indexAtHeight(pts, t0, from = 1) {
  for (let i = from; i < pts.length - 1; i++) if (toHeart(pts[i]).t >= t0) return i;
  return pts.length - 2;
}

/**
 * Index of the first trunk point whose unwrapped azimuth passes theta0 (degrees) in the trunk's
 * direction of travel.
 * @param {ReadonlyArray<ReadonlyArray<number>>} pts
 * @param {number} theta0 degrees, in the same unwrapping as the trunk start
 * @param {number} [from]
 * @returns {number}
 */
export function indexAtAzimuth(pts, theta0, from = 1) {
  let prev = (toHeart(pts[0]).theta * 180) / Math.PI;
  const dir = Math.sign(theta0 - prev) || 1;
  for (let i = 1; i < pts.length - 1; i++) {
    let th = (toHeart(pts[i]).theta * 180) / Math.PI;
    while (th - prev > 180) th -= 360;
    while (th - prev < -180) th += 360;
    prev = th;
    if (i >= from && (th - theta0) * dir >= 0) return i;
  }
  return pts.length - 2;
}

/**
 * Frozen vessel record in the structure of CORONARY_VESSEL_TREES, plus generator fields.
 * @param {{id:string, parent?:string|null, origin?:'rca'|'lcx', points:number[][], caliberMm:number,
 *   caliberEndMm?:number, course?:string, surfaceFromArc?:number, separateOstium?:boolean, takeoffCaliberMm?:number}} spec
 * @returns {object}
 */
export function makeVessel(spec) {
  const name = vesselName(spec.id, spec.origin);
  const caliberMm = round3(spec.caliberMm);
  const caliberEndMm = round3(Math.min(caliberMm, spec.caliberEndMm ?? Math.max(MIN_CALIBER_MM, caliberMm * BRANCH_TAPER)));
  const record = {
    id: spec.id,
    ...(spec.parent ? { parent: spec.parent } : {}),
    nameTr: name.tr,
    nameEn: name.en,
    ahaSegment: name.aha,
    territory: name.territory,
    caliberMm,
    caliberEndMm,
    color: TERRITORY_COLORS[name.territory],
    course: spec.course || 'epicardial',
    surfaceFromArc: round3(spec.surfaceFromArc ? spec.surfaceFromArc + BLEND_SLACK : 0),
    ...(spec.separateOstium ? { separateOstium: true } : {}),
    ...(spec.takeoffCaliberMm ? { takeoffCaliberMm: round3(spec.takeoffCaliberMm) } : {}),
    points: Object.freeze(spec.points.map(p => Object.freeze(p.map(round3))))
  };
  return Object.freeze(record);
}

/**
 * Splits a trunk into consecutive segments sharing their boundary points.
 * @param {number[][]} pts trunk points
 * @param {number[]} spanCalibers calibre of each span (trunkCalibers)
 * @param {ReadonlyArray<{id:string, end:number}>} parts segment ids with their last point index (the last part ends at the trunk end)
 * @param {{parent?:string|null, origin?:string, surfaceFromArc?:number}} first options of the first segment
 * @returns {{vessels:object[], ranges:{id:string, start:number, end:number}[]}}
 */
export function splitTrunk(pts, spanCalibers, parts, first = {}) {
  const ranges = [];
  let start = 0;
  parts.forEach((part, i) => {
    const end = i === parts.length - 1 ? pts.length - 1 : Math.max(start + 2, Math.min(pts.length - 3, part.end));
    ranges.push({ id: part.id, start, end });
    start = end;
  });
  const vessels = ranges.map((r, i) => makeVessel({
    id: r.id,
    parent: i === 0 ? first.parent : ranges[i - 1].id,
    origin: first.origin,
    points: pts.slice(r.start, r.end + 1),
    caliberMm: spanCalibers[Math.min(r.start, spanCalibers.length - 1)],
    caliberEndMm: spanCalibers[Math.max(r.start, r.end - 1)],
    surfaceFromArc: i === 0 ? first.surfaceFromArc : 0
  }));
  return { vessels, ranges };
}

/**
 * Segment (from splitTrunk ranges) that holds a takeoff index; a boundary belongs to the proximal one.
 * @param {ReadonlyArray<{id:string, start:number, end:number}>} ranges
 * @param {number} index
 * @returns {string}
 */
export function segmentAt(ranges, index) {
  const hit = ranges.find(r => index > r.start && index <= r.end) || ranges[0];
  return hit.id;
}
