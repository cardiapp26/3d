// Stenosis display math for the schematic coronary fluoroscopy. Pure, no DOM.
// Percent values are diameter stenosis. The lumen shapes are designed teaching shapes.

const DEG = Math.PI / 180;
/** Below this residual lumen the drawn width is compressed so 90 % and 99 % stay distinct. */
const COMPRESS_BELOW = 0.25;
/** Half length of the narrowest part of a lesion and length of each tapered shoulder (canvas px). */
export const THROAT_HALF_PX = 2.5;
export const SHOULDER_PX = 6;
/** Total half length of the drawn lesion zone (canvas px). */
export const LESION_ZONE_HALF_PX = THROAT_HALF_PX + SHOULDER_PX;

/**
 * Drawn lumen as a fraction of the reference diameter. Equal to the true residual lumen down
 * to 25 %, then compressed with a square root so a 99 % lesion still draws a faint thread that
 * is thinner than a 90 % lesion. 100 % gives 0.
 * @param {number} pct diameter stenosis, 0..100
 * @returns {number}
 */
export function lumenFraction(pct) {
  const residual = Math.max(0, Math.min(1, 1 - pct / 100));
  if (residual >= COMPRESS_BELOW) return residual;
  return COMPRESS_BELOW * Math.sqrt(residual / COMPRESS_BELOW);
}

/**
 * Width factor (0..1 of the reference width) at a distance from the lesion centre: the throat,
 * then a cosine shoulder back to the full lumen.
 * @param {number} distPx distance along the vessel from the lesion centre (canvas px)
 * @param {number} residual drawn lumen fraction at the throat
 * @returns {number}
 */
export function shoulderWidth(distPx, residual) {
  const d = Math.abs(distPx);
  if (d <= THROAT_HALF_PX) return residual;
  if (d >= LESION_ZONE_HALF_PX) return 1;
  const t = (d - THROAT_HALF_PX) / SHOULDER_PX;
  return residual + (1 - residual) * (1 - Math.cos(Math.PI * t)) / 2;
}

/**
 * Screen axes of a C-arm position as model-frame vectors: right and up on the monitor.
 * @param {number} alpha
 * @param {number} beta
 * @returns {{right:number[], up:number[]}}
 */
export function screenAxes(alpha, beta) {
  const a = alpha * DEG;
  const b = beta * DEG;
  return {
    right: [-Math.cos(a), 0, -Math.sin(a)],
    up: [Math.sin(a) * Math.sin(b), Math.cos(b), -Math.cos(a) * Math.sin(b)]
  };
}

const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const scale = (p, k) => p.map(x => x * k);
const sub = (p, q) => p.map((x, i) => x - q[i]);
const norm = p => scale(p, 1 / (Math.hypot(...p) || 1));
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];

/**
 * In-screen direction perpendicular to the projected vessel axis, as a model vector, plus the
 * matching canvas normal (-ty, tx) of the projected axis (canvas y points down).
 * @param {number[]} axis unit vessel direction (model frame)
 * @param {number} alpha
 * @param {number} beta
 * @returns {number[]} model-frame unit vector perpendicular to the axis
 */
export function screenNormalOfAxis(axis, alpha, beta) {
  const { right, up } = screenAxes(alpha, beta);
  const tx = dot(axis, right);
  const ty = -dot(axis, up);
  const len = Math.hypot(tx, ty) || 1;
  const [nx, ny] = [-ty / len, tx / len];
  const e = sub(scale(right, nx), scale(up, ny));
  return norm(sub(e, scale(axis, dot(e, axis))));
}

/**
 * Apparent lumen of an eccentric lesion in one view. The residual lumen is modelled as an
 * ellipse: narrow (the true percent) along the plaque direction, wide (mildPct) across it. The
 * plaque direction is the in-screen normal of the vessel in the lesion's severe view.
 * @param {{pct:number, eccentric:{severeAlpha:number, severeBeta:number, mildPct:number}}} lesion
 * @param {number[]} axis unit vessel direction at the lesion (model frame)
 * @param {number} alpha
 * @param {number} beta
 * @returns {{residual:number, shift:number}} residual lumen fraction seen, and the shift of the
 *   lumen centre along the canvas normal (-ty, tx), in units of the reference radius
 */
export function eccentricLumen(lesion, axis, alpha, beta) {
  const ecc = lesion.eccentric;
  const a = norm(axis);
  const n = screenNormalOfAxis(a, ecc.severeAlpha, ecc.severeBeta);
  const m = cross(a, n);
  const e = screenNormalOfAxis(a, alpha, beta);
  const rn = 1 - lesion.pct / 100;
  const rm = 1 - ecc.mildPct / 100;
  const sn = dot(n, e);
  const residual = Math.hypot(rn * sn, rm * dot(m, e));
  // The lumen hugs the wall opposite the plaque (plaque on +n).
  return { residual, shift: -(1 - residual) * sn };
}

/**
 * Apparent percent stenosis of an eccentric lesion in a view (for tests and lesion text).
 * @param {object} lesion
 * @param {number[]} axis
 * @param {number} alpha
 * @param {number} beta
 * @returns {number}
 */
export function apparentEccentricPct(lesion, axis, alpha, beta) {
  return Math.round((1 - eccentricLumen(lesion, axis, alpha, beta).residual) * 100);
}

/**
 * Lesions as drawn: each lesion plus, for a bifurcation lesion, a second narrowing at the
 * side-branch ostium. At most one entry per vessel (the first lesion on a vessel wins).
 * @param {ReadonlyArray<object>} lesions
 * @returns {object[]}
 */
export function expandLesions(lesions) {
  const out = [];
  const seen = new Set();
  const push = l => { if (l && l.vesselId && l.pct > 0 && !seen.has(l.vesselId)) { seen.add(l.vesselId); out.push(l); } };
  lesions.forEach(push);
  lesions.forEach(l => {
    const sb = l && l.sideBranch;
    if (sb) push({ id: `${l.id}:side`, vesselId: sb.vesselId, pct: sb.pct, posFraction: sb.posFraction, parentLesionId: l.id });
  });
  return out;
}
