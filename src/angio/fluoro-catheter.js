// Diagnostic catheter for the schematic coronary fluoroscopy: a 3D route (femoral or right
// radial) to the engaged ostium, projected like the vessels. Routes are designed teaching
// shapes in the model frame of CORONARY_VESSEL_TREES (+X patient right, +Y cranial, +Z anterior).

import { projectRigid, projectPoint } from './fluoro-projection.js';
import { AORTA_PATH } from './fluoro-thorax-geometry.js';

export const CATHETER_ROUTES = Object.freeze(['femoral', 'radial']);
/** 6F outer diameter (2 mm) in model units (one unit is about 3.5 cm). */
const CATHETER_DIAMETER = 0.057;
const MIN_WIDTH_PX = 2.2;
/** Right arm route: axillary, subclavian, brachiocephalic trunk, top of the ascending aorta. */
const RADIAL_ENTRY = Object.freeze([[6.5, 5.2, -0.7], [3.6, 4.5, -0.55], [2.0, 4.05, -0.45], [0.95, 3.55, -0.35], [0.5, 2.8, -0.22]]);
/** Femoral route: descending aorta (from below), arch, top of the ascending aorta. */
const FEMORAL_ENTRY = Object.freeze([...AORTA_PATH].reverse().slice(0, -2));
/** Left subclavian origin and course, for a LIMA engaged from the arch. */
const LEFT_SUBCLAVIAN = Object.freeze([[-0.45, 3.55, -1.3], [-1.3, 3.75, -1.0], [-1.25, 2.6, -0.55]]);
const ASCENDING_LOW = Object.freeze([0.38, 1.85, -0.05]);

function approachFor(system, ostium) {
  if (system === 'lima') return [...LEFT_SUBCLAVIAN];
  // Primary curves: a left Judkins-like tip drops into the left sinus, a right one turns rightwards.
  const lateral = ostium[0] < 0.1 ? 0.12 : -0.05;
  return [ASCENDING_LOW, [ostium[0] * 0.5 + lateral, ostium[1] + 0.32, ostium[2] * 0.4]];
}

/**
 * Rigid waypoints of the catheter from the image edge to just before the ostium.
 * @param {string} system coronary system id (LIMA engages from the left subclavian)
 * @param {'femoral'|'radial'} route
 * @param {number[]} ostium first point of the engaged vessel
 * @returns {number[][]}
 */
export function catheterWaypoints(system, route, ostium) {
  const entry = route === 'radial' ? RADIAL_ENTRY : FEMORAL_ENTRY;
  if (system === 'lima') {
    // From the right arm the catheter crosses the arch to reach the left subclavian.
    const arch = route === 'radial' ? [[0.12, 3.45, -0.85]] : [];
    const access = route === 'radial' ? entry.slice(0, -1) : entry.slice(0, -2);
    return [...access, ...arch, ...approachFor(system, ostium)];
  }
  return [...entry, ...approachFor(system, ostium)];
}

/**
 * Projected catheter polyline in canvas px; the tip follows the beating ostium.
 * @returns {{x:number, y:number}[]}
 */
export function projectCatheter(system, route, ostium, frame) {
  const { alpha, beta, beatPhase, originX, originY, scale } = frame;
  const pts = catheterWaypoints(system, route, ostium).map(p => {
    const q = projectRigid(p[0], p[1], p[2], alpha, beta);
    return { x: originX + q.u * scale, y: originY + q.v * scale };
  });
  const tip = projectPoint(ostium, alpha, beta, beatPhase);
  pts.push({ x: originX + tip.u * scale, y: originY + tip.v * scale });
  return pts;
}

function smoothPath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

/**
 * Draws the catheter: a radiopaque wall with a lumen that darkens while contrast passes.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{x:number, y:number}[]} pts
 * @param {number} scale canvas px per model unit
 * @param {number} lumenContrast 0..1 contrast in the catheter lumen
 */
export function drawCatheter(ctx, pts, scale, lumenContrast) {
  if (pts.length < 2) return;
  const width = Math.max(MIN_WIDTH_PX, CATHETER_DIAMETER * scale);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  smoothPath(ctx, pts);
  ctx.strokeStyle = 'rgba(22, 22, 24, 0.62)';
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.strokeStyle = `rgba(10, 10, 12, ${0.15 + 0.7 * lumenContrast})`;
  ctx.lineWidth = width * 0.5;
  ctx.stroke();
  ctx.restore();
}
