// Visibility of a lesion in a view: is the narrowing really seen, or hidden by foreshortening?
// Pure, no DOM. Uses the project metric (computeVesselForeshortening) plus a local check of the
// vessel stretch around the lesion.

import { projectPoint } from '../fluoro-projection.js';
import { distance3D } from '../angio-data.js';
import { apparentEccentricPct } from '../fluoro-stenosis.js';
import { toRendererLesion } from '../virtual/virtual-lesions.js';
import { LOCAL_ELONGATION_MIN, SIGNIFICANT_PCT } from './quick-data.js';

/** Control-point segments each side of the lesion that count as "around the lesion". */
const LOCAL_SPAN = 1;

/**
 * Projected-to-true length ratio of the vessel stretch around a lesion (1 = lying in the image plane).
 * Same normalisation as the project's elongation index.
 * @param {{points:ReadonlyArray<ReadonlyArray<number>>}} vessel
 * @param {number} posFraction lesion position as used by the renderer
 * @param {number} alpha
 * @param {number} beta
 * @returns {number}
 */
export function localElongation(vessel, posFraction, alpha, beta) {
  const pts = vessel.points;
  const segs = pts.length - 1;
  const centre = Math.min(segs - 1, Math.floor(Math.max(0, Math.min(1, posFraction)) * segs));
  const lo = Math.max(0, centre - LOCAL_SPAN);
  const hi = Math.min(segs, centre + 1 + LOCAL_SPAN);
  let true3D = 0;
  let proj2D = 0;
  for (let i = lo; i < hi; i++) {
    const a = projectPoint(pts[i], alpha, beta);
    const b = projectPoint(pts[i + 1], alpha, beta);
    true3D += distance3D(pts[i], pts[i + 1]);
    proj2D += Math.hypot(b.u - a.u, b.v - a.v);
  }
  return true3D > 0 ? Math.min(1, proj2D / (true3D * 0.95)) : 1;
}

/**
 * Unit direction of a vessel at a renderer position (model frame).
 * @param {{points:ReadonlyArray<ReadonlyArray<number>>}} vessel
 * @param {number} posFraction
 * @returns {number[]}
 */
export function axisAt(vessel, posFraction) {
  const pts = vessel.points;
  const segs = pts.length - 1;
  const i = Math.min(segs - 1, Math.floor(Math.max(0, Math.min(1, posFraction)) * segs));
  const d = [0, 1, 2].map(k => pts[i + 1][k] - pts[i][k]);
  const len = Math.hypot(...d) || 1;
  return d.map(x => x / len);
}

/**
 * Narrowing the eye sees at a lesion in a view: the true grade, except for an eccentric lesion
 * whose apparent grade depends on the view relative to its severe view.
 * @param {object} lesion placed lesion (virtual-lesions shape, with severeAlpha and severeBeta when eccentric)
 * @param {{points:any[], id:string}} vessel
 * @param {ReadonlyArray<object>} allVessels tree vessels (for the renderer lesion)
 * @param {number} alpha
 * @param {number} beta
 * @returns {number} percent
 */
export function apparentPct(lesion, vessel, allVessels, alpha, beta) {
  if (lesion.type !== 'eccentric') return lesion.pct;
  const renderer = toRendererLesion(lesion, allVessels);
  return apparentEccentricPct(renderer, axisAt(vessel, lesion.posFraction), alpha, beta);
}

/**
 * Is the lesion visibly narrowed in a view? Needs a segment that is not rated severely
 * foreshortened (project metric), a vessel stretch around the lesion that keeps its length, and
 * (eccentric lesion) an apparent grade that still looks significant.
 * @param {object} lesion
 * @param {{rating:string}|undefined} metric entry of computeVesselForeshortening for the lesion vessel
 * @param {object} vessel
 * @param {ReadonlyArray<object>} allVessels
 * @param {number} alpha
 * @param {number} beta
 * @returns {boolean}
 */
export function lesionVisible(lesion, metric, vessel, allVessels, alpha, beta) {
  if (!metric || metric.rating === 'severe' || !vessel) return false;
  if (localElongation(vessel, lesion.posFraction, alpha, beta) < LOCAL_ELONGATION_MIN) return false;
  return apparentPct(lesion, vessel, allVessels, alpha, beta) >= Math.min(lesion.pct, SIGNIFICANT_PCT);
}
