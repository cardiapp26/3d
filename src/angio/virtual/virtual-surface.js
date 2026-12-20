// Parametric epicardial surface for the procedural coronary generator. Pure math, no DOM.
//
// Frame: the model frame of CORONARY_VESSEL_TREES (+X patient right, +Y cranial, +Z anterior,
// one unit about 3.5 cm; see fluoro-projection.js). The surface is a heart-shaped body of
// revolution around a long axis, deformed by Fourier series in the azimuth:
//
//   heart coordinates (theta, t, r): t = 0 at the base centre, t = 1 at the apex (along the long
//   axis, in units of the axis length H); theta is the azimuth around the axis (0 = patient's left,
//   lateral LV wall; +90 deg = posterior; -90 deg = anterior; +-180 deg = right, RV free wall);
//   r is the distance from the axis.
//
//   ventricles (t >= tg(theta)): R = Rv(theta) * sqrt(1 - t^2) * W, W blends to waist(theta) at
//     the AV groove so the groove radius matches the reference tree;
//   atria and roots (t < tg(theta)): the groove radius shrinking upwards by ATRIAL_SHRINK.
//
// Derivation: the base centre is the centroid of the AV-groove vessels of the hand-made tree
// (LM, LCx, RCA points), the apex is between the reference LAD and PDA tips; Rv, tg and waist are
// least-squares Fourier fits of the reference tree points in heart coordinates (Rv: points of the
// LAD, diagonals, marginals, RI, RCA, AM, PDA and PLB; tg and waist: the LCx and RCA points). The
// fit keeps the generated vessels in the place and scale of the reference tree, so the thorax
// background, the framing and the catheter routes still fit. Rms residuals: Rv 0.16, tg 0.04 units.
// Groove angles (LANDMARKS) were read off the same points. The shape is a designed teaching
// surface, not a segmented heart.

const DEG = Math.PI / 180;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const scaleV = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const unit = a => scaleV(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];

/** Base centre (centroid of the reference AV-groove points) and apex, model frame. */
export const BASE_CENTRE = Object.freeze([-0.04, 0.27, 0.0]);
export const APEX = Object.freeze([0.02, -1.62, 0.58]);

function buildFrame() {
  const axis = sub(APEX, BASE_CENTRE);
  const length = Math.hypot(...axis);
  const w = unit(axis);
  const left = [-1, 0, 0];
  const u = unit(sub(left, scaleV(w, dot(left, w))));
  const v = cross(w, u);
  return Object.freeze({ origin: BASE_CENTRE, w: Object.freeze(w), u: Object.freeze(u), v: Object.freeze(v), length });
}

/** Heart frame: origin, long axis w (base to apex), u (towards patient's left), v (posterior). */
export const HEART_FRAME = buildFrame();

/** Fourier coefficients [a0, a1, b1, a2, b2] fitted to the reference tree (see header). */
const RV_COEF = Object.freeze([1.507, 0.209, 0.069, 0.289, 0.088]);
const TG_COEF = Object.freeze([-0.001, -0.24, 0.447, 0.044, -0.104]);
const WAIST_COEF = Object.freeze([0.891, -0.073, 0.258]);
/** Width (in t) of the blend from the groove waist to the ventricular profile. */
const WAIST_SPAN = 0.22;
/** Atrial radius loss above the groove and the height over which it happens (designed). */
const ATRIAL_SHRINK = 0.3;
const ATRIAL_SPAN = 0.45;
/** Highest point of the drawn shell above the groove (t units) and its lowest limit. */
const ATRIAL_HEIGHT = 0.45;
const SHELL_TOP_LIMIT = -0.78;
/** Highest t a snapped vessel point may take (just short of the apex tip). */
const APEX_T_MAX = 0.99;

/**
 * Groove and margin azimuths in degrees, read off the reference tree (designed teaching values).
 * SEPTUM is the azimuth of the interventricular septal plane (it contains the long axis).
 */
export const LANDMARKS = Object.freeze({
  OBTUSE_MARGIN: 15,
  ACUTE_MARGIN: -178,
  CRUX: 106,
  SEPTUM: -64,
  LEFT_MAIN_BIFURCATION: -31,
  RCA_OSTIUM: -130
});

/** Half thickness of the interventricular septum (model units, about 6 mm; designed). */
export const SEPTUM_HALF = 0.18;
/** Points deeper than this fraction of the local radius lie in a ventricular cavity. */
export const CAVITY_FRACTION = 0.72;
/** Cavity test starts this far below the groove: the basal band holds the aortic root and outflow tracts. */
const CAVITY_BASAL_MARGIN = 0.15;
const CAVITY_APICAL_LIMIT = 0.92;

const fourier = (c, th) => {
  let s = c[0];
  for (let k = 1; 2 * k <= c.length - 1; k++) s += c[2 * k - 1] * Math.cos(k * th) + c[2 * k] * Math.sin(k * th);
  return s;
};
const smooth01 = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/**
 * Height (t) of the atrioventricular groove at an azimuth.
 * @param {number} theta radians
 * @returns {number}
 */
export function grooveT(theta) {
  return fourier(TG_COEF, theta);
}

/**
 * Anterior interventricular groove azimuth (radians) at a height t (designed fit).
 * @param {number} t
 * @returns {number}
 */
export function anteriorGroove(t) {
  return (-52 - 26 * Math.max(0, Math.min(1, t))) * DEG;
}

/**
 * Posterior interventricular groove azimuth (radians) at a height t (designed fit).
 * @param {number} t
 * @returns {number}
 */
export function posteriorGroove(t) {
  const x = Math.max(0, Math.min(1, (t - 0.5) / 0.5));
  return (LANDMARKS.CRUX - 38 * x * x) * DEG;
}

/**
 * Epicardial radius at heart coordinates.
 * @param {number} theta radians
 * @param {number} t
 * @returns {number}
 */
export function surfaceRadius(theta, t) {
  if (t >= 1) return 0;
  const tg = grooveT(theta);
  const rv = fourier(RV_COEF, theta);
  const waist = fourier(WAIST_COEF, theta);
  if (t >= tg) {
    const blend = Math.exp(-(((t - tg) / WAIST_SPAN) ** 2));
    return rv * Math.sqrt(Math.max(0, 1 - t * t)) * (1 + (waist - 1) * blend);
  }
  const groove = rv * Math.sqrt(Math.max(0, 1 - tg * tg)) * waist;
  return groove * (1 - ATRIAL_SHRINK * smooth01((tg - t) / ATRIAL_SPAN));
}

/**
 * Top of the drawn shell at an azimuth (t).
 * @param {number} theta
 * @returns {number}
 */
export function shellTop(theta) {
  return Math.min(grooveT(theta) - ATRIAL_HEIGHT, SHELL_TOP_LIMIT);
}

/**
 * Model point to heart coordinates.
 * @param {ReadonlyArray<number>} p
 * @returns {{theta:number, t:number, r:number}}
 */
export function toHeart(p) {
  const { origin, w, u, v, length } = HEART_FRAME;
  const d = sub(p, origin);
  const a = dot(d, u);
  const b = dot(d, v);
  return { theta: Math.atan2(b, a), t: dot(d, w) / length, r: Math.hypot(a, b) };
}

/**
 * Heart coordinates to a model point.
 * @param {number} theta
 * @param {number} t
 * @param {number} r
 * @returns {number[]}
 */
export function fromHeart(theta, t, r) {
  const { origin, w, u, v, length } = HEART_FRAME;
  const c = Math.cos(theta) * r;
  const s = Math.sin(theta) * r;
  return [0, 1, 2].map(i => origin[i] + w[i] * t * length + u[i] * c + v[i] * s);
}

/**
 * Point on the surface, lifted outwards by `lift` model units.
 * @param {number} theta
 * @param {number} t
 * @param {number} [lift]
 * @returns {number[]}
 */
export function surfacePoint(theta, t, lift = 0) {
  return fromHeart(theta, t, surfaceRadius(theta, t) + lift);
}

/**
 * Radial projection of a model point onto the lifted surface.
 * @param {ReadonlyArray<number>} p
 * @param {number} lift
 * @returns {number[]}
 */
export function snapToSurface(p, lift) {
  const h = toHeart(p);
  // Points past the apex tip are pulled back onto the apical cap.
  return surfacePoint(h.theta, Math.min(h.t, APEX_T_MAX), lift);
}

/**
 * Signed radial distance of a point from the surface (> 0 outside).
 * @param {ReadonlyArray<number>} p
 * @returns {number}
 */
export function surfaceDistance(p) {
  const h = toHeart(p);
  return h.r - surfaceRadius(h.theta, h.t);
}

/**
 * Distance of a point from the septal plane (the plane through the long axis at LANDMARKS.SEPTUM).
 * @param {ReadonlyArray<number>} p
 * @returns {number}
 */
export function septalDistance(p) {
  const h = toHeart(p);
  return Math.abs(h.r * Math.sin(h.theta - LANDMARKS.SEPTUM * DEG));
}

/**
 * True when a point lies inside a ventricular cavity (deep in the ventricles, outside the septum).
 * @param {ReadonlyArray<number>} p
 * @returns {boolean}
 */
export function insideCavity(p) {
  const h = toHeart(p);
  const tg = grooveT(h.theta);
  if (h.t < tg + CAVITY_BASAL_MARGIN || h.t > CAVITY_APICAL_LIMIT) return false;
  if (septalDistance(p) < SEPTUM_HALF) return false;
  return h.r < CAVITY_FRACTION * surfaceRadius(h.theta, h.t);
}
