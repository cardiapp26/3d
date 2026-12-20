// User-placed lesions of the virtual coronary page: grades, types, side-branch search and the
// mapping to the renderer's lesion fields. Pure, no DOM. Lists are immutable (new arrays).

import { distance3D } from '../angio-data.js';

/** Diameter stenosis grades offered (percent). */
export const LESION_GRADES = Object.freeze([25, 50, 75, 90, 99, 100]);
/** Lesion types the renderer draws. */
export const LESION_TYPES = Object.freeze(['concentric', 'eccentric', 'bifurcation', 'occlusion']);
/** A side branch counts for a bifurcation lesion when it leaves within this distance (model units, about 1 cm). */
export const SIDE_BRANCH_REACH = 0.3;
/** Eccentric lesion: apparent grade across the plaque as a fraction of the true grade (designed). */
const ECCENTRIC_MILD_FRACTION = 0.45;
/** Side-branch ostial grade of a bifurcation lesion: main grade minus this, at least 50 % (designed). */
const SIDE_BRANCH_DROP = 20;
const SIDE_BRANCH_MIN = 50;
/** Side-branch ostium position along the branch. */
const SIDE_BRANCH_POS = 0.06;

/**
 * Point of a vessel at a renderer posFraction (fraction of the segment count, linear inside a segment).
 * @param {{points:ReadonlyArray<ReadonlyArray<number>>}} vessel
 * @param {number} posFraction
 * @returns {number[]}
 */
export function pointAtFraction(vessel, posFraction) {
  const pts = vessel.points;
  const segs = pts.length - 1;
  const f = Math.max(0, Math.min(1, posFraction));
  const seg = Math.min(segs - 1, Math.floor(f * segs));
  const t = f * segs - seg;
  return [0, 1, 2].map(i => pts[seg][i] + (pts[seg + 1][i] - pts[seg][i]) * t);
}

/**
 * Nearest child vessel leaving near a lesion position (for bifurcation lesions), or null.
 * @param {ReadonlyArray<object>} vessels
 * @param {string} vesselId
 * @param {number} posFraction
 * @returns {object|null}
 */
export function sideBranchNear(vessels, vesselId, posFraction) {
  const main = vessels.find(v => v.id === vesselId);
  if (!main) return null;
  const at = pointAtFraction(main, posFraction);
  let best = null;
  for (const v of vessels) {
    if (v.parent !== vesselId || v.points.length < 2) continue;
    const d = distance3D(v.points[0], at);
    if (d <= SIDE_BRANCH_REACH && (!best || d < best.d)) best = { d, v };
  }
  return best ? best.v : null;
}

/**
 * Types available at a position: bifurcation only where a side branch leaves nearby.
 * @param {ReadonlyArray<object>} vessels
 * @param {string} vesselId
 * @param {number} posFraction
 * @returns {string[]}
 */
export function availableTypes(vessels, vesselId, posFraction) {
  return LESION_TYPES.filter(t => t !== 'bifurcation' || Boolean(sideBranchNear(vessels, vesselId, posFraction)));
}

/**
 * Normalised lesion: grade from the list, type consistent with the grade (100 % is an occlusion).
 * @param {{vesselId:string, posFraction:number, pct:number, type?:string, severeAlpha?:number, severeBeta?:number}} input
 * @returns {Readonly<object>}
 */
export function makeLesion(input) {
  const pct = LESION_GRADES.includes(Number(input.pct)) ? Number(input.pct) : 75;
  let type = LESION_TYPES.includes(input.type) ? input.type : 'concentric';
  if (pct === 100) type = 'occlusion';
  const effectivePct = type === 'occlusion' ? 100 : pct;
  // The severe view only matters for an eccentric lesion; zero otherwise keeps the URL round trip exact.
  const eccentric = type === 'eccentric';
  return Object.freeze({
    id: `vl-${input.vesselId}`,
    vesselId: input.vesselId,
    posFraction: Math.round(Math.max(0.02, Math.min(0.98, Number(input.posFraction) || 0.5)) * 100) / 100,
    pct: effectivePct,
    type,
    severeAlpha: eccentric ? Math.round(Number(input.severeAlpha) || 0) : 0,
    severeBeta: eccentric ? Math.round(Number(input.severeBeta) || 0) : 0
  });
}

/**
 * Adds a lesion, replacing any lesion on the same segment (the renderer draws one per vessel).
 * @param {ReadonlyArray<object>} list
 * @param {object} lesion
 * @returns {object[]}
 */
export const upsertLesion = (list, lesion) => [...list.filter(l => l.vesselId !== lesion.vesselId), lesion];

/**
 * Removes the lesion of a segment.
 * @param {ReadonlyArray<object>} list
 * @param {string} vesselId
 * @returns {object[]}
 */
export const removeLesion = (list, vesselId) => list.filter(l => l.vesselId !== vesselId);

/**
 * Renderer lesion (fluoroscopy-sim activeLesions entry) of a placed lesion.
 * @param {object} lesion
 * @param {ReadonlyArray<object>} vessels vessels of the tree (for the side branch)
 * @returns {object}
 */
export function toRendererLesion(lesion, vessels) {
  const base = { id: lesion.id, vesselId: lesion.vesselId, pct: lesion.pct, posFraction: lesion.posFraction };
  if (lesion.type === 'eccentric') {
    const mildPct = Math.round(lesion.pct * ECCENTRIC_MILD_FRACTION);
    return { ...base, eccentric: { severeAlpha: lesion.severeAlpha, severeBeta: lesion.severeBeta, mildPct } };
  }
  if (lesion.type === 'bifurcation') {
    const side = sideBranchNear(vessels, lesion.vesselId, lesion.posFraction);
    if (side) return { ...base, sideBranch: { vesselId: side.id, pct: Math.max(SIDE_BRANCH_MIN, lesion.pct - SIDE_BRANCH_DROP), posFraction: SIDE_BRANCH_POS } };
  }
  return base;
}

/**
 * Drops lesions whose segment is not in a tree (after a new course).
 * @param {ReadonlyArray<object>} list
 * @param {ReadonlyArray<object>} vessels
 * @returns {object[]}
 */
export const keepLesionsIn = (list, vessels) => list.filter(l => vessels.some(v => v.id === l.vesselId));
