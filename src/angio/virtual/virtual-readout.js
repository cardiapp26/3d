// View quality readout of a lesion: foreshortening of its segment (the project's metric,
// computeVesselForeshortening) and other vessels projected over the lesion in the current view.
// Pure, no DOM.

import { projectPoint } from '../fluoro-projection.js';
import { computeVesselForeshortening } from '../fluoroscopy-sim.js';
import { distance3D } from '../angio-data.js';
import { pointAtFraction } from './virtual-lesions.js';
import { UNITS_PER_MM } from './virtual-build.js';

/** Vessels whose 3D course comes this close to the lesion are its own junction, not overlap. */
const JUNCTION_REACH = 0.35;
/** Extra projected clearance (model units, about 1 mm) before two lumens count as separate. */
const OVERLAP_MARGIN = 0.03;

function distToSegment(p, a, b) {
  const dx = b.u - a.u;
  const dy = b.v - a.v;
  const l2 = dx * dx + dy * dy || 1e-9;
  const t = Math.max(0, Math.min(1, ((p.u - a.u) * dx + (p.v - a.v) * dy) / l2));
  return Math.hypot(p.u - (a.u + dx * t), p.v - (a.v + dy * t));
}

function nearJunction(v, at) {
  return v.points.some(q => distance3D(q, at) < JUNCTION_REACH);
}

/**
 * Vessels drawn over a lesion point in a view (each listed once, with whether it lies in front).
 * @param {ReadonlyArray<object>} vessels vessels shown in the cine
 * @param {object} lesion { vesselId, posFraction }
 * @param {number} alpha
 * @param {number} beta
 * @returns {{id:string, inFront:boolean}[]}
 */
export function overlapsAt(vessels, lesion, alpha, beta) {
  const main = vessels.find(v => v.id === lesion.vesselId);
  if (!main) return [];
  const at = pointAtFraction(main, lesion.posFraction);
  const p = projectPoint(at, alpha, beta);
  const halfMain = (main.caliberMm / 2) * UNITS_PER_MM;
  const out = [];
  for (const v of vessels) {
    if (v.id === main.id || v.points.length < 2 || nearJunction(v, at)) continue;
    const half = (v.caliberMm / 2) * UNITS_PER_MM;
    for (let i = 0; i < v.points.length - 1; i++) {
      const a = projectPoint(v.points[i], alpha, beta);
      const b = projectPoint(v.points[i + 1], alpha, beta);
      if (distToSegment(p, a, b) < halfMain + half + OVERLAP_MARGIN) {
        out.push({ id: v.id, inFront: (a.depth + b.depth) / 2 > p.depth });
        break;
      }
    }
  }
  return out;
}

/**
 * Readout of each lesion for a view.
 * @param {{both:object[]}} trees vessel trees (state.vesselTrees)
 * @param {string} system system shown in the cine
 * @param {ReadonlyArray<object>} lesions placed lesions
 * @param {number} alpha
 * @param {number} beta
 * @returns {{vesselId:string, foreshorteningPct:number, rating:string, overlaps:{id:string, inFront:boolean}[]}[]}
 */
export function lesionReadouts(trees, system, lesions, alpha, beta) {
  const metrics = computeVesselForeshortening('both', alpha, beta, trees);
  const shown = trees[system] || [];
  return lesions.map(l => {
    const m = metrics[l.vesselId];
    return {
      vesselId: l.vesselId,
      foreshorteningPct: m ? m.foreshorteningPct : 0,
      rating: m ? m.rating : 'moderate',
      overlaps: shown.some(v => v.id === l.vesselId) ? overlapsAt(shown, l, alpha, beta) : []
    };
  });
}
