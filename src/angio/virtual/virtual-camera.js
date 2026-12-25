// C-arm to 3D camera mapping of the virtual coronary page. Pure math, no Three.js, no DOM.
//
// The model frame (+X patient right, +Y cranial, +Z anterior) is mirrored against a right-handed
// screen frame: with +X on the patient's right and the viewer facing the patient, the patient's
// right appears on screen left. The 3D scene therefore stores model points as (-x, y, z)
// (toScene), and the camera sits on the detector side of the beam, looking towards the X-ray
// tube, with the monitor's up vector. Then the 3D view and the cine show the same orientation:
// screen right and up of both pictures agree (tests: test-angio-virtual.mjs, browser test).

import { beamTowardsDetector } from '../fluoro-projection.js';
import { screenAxes } from '../fluoro-stenosis.js';

/** Gantry limits used by the angiography studio (degrees). */
export const GANTRY = Object.freeze({ alphaMin: -90, alphaMax: 90, betaMin: -45, betaMax: 45 });
/** Degrees of C-arm rotation per pixel of drag (designed). */
export const DRAG_DEG_PER_PX = 0.45;

/**
 * Clamps angles to the gantry limits and rounds them to whole degrees.
 * @param {number} alpha
 * @param {number} beta
 * @returns {{alpha:number, beta:number}}
 */
export function clampAngles(alpha, beta) {
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(x) || 0)));
  return { alpha: clamp(alpha, GANTRY.alphaMin, GANTRY.alphaMax), beta: clamp(beta, GANTRY.betaMin, GANTRY.betaMax) };
}

/**
 * Model point to the 3D scene frame (mirror of X).
 * @param {ReadonlyArray<number>} p
 * @returns {number[]}
 */
export const toScene = p => [-p[0], p[1], p[2]];

/**
 * Camera basis in the scene frame for a C-arm position: unit vector from the isocentre to the
 * camera (the detector side), the camera up and right vectors.
 * @param {number} alpha
 * @param {number} beta
 * @returns {{toCamera:number[], up:number[], right:number[]}}
 */
export function cameraBasis(alpha, beta) {
  const axes = screenAxes(alpha, beta);
  return {
    toCamera: toScene(beamTowardsDetector(alpha, beta)),
    up: toScene(axes.up),
    right: toScene(axes.right)
  };
}

/**
 * Orthographic screen position of a model point in the 3D view (x right, y up), as a camera at
 * cameraBasis would see it. Used to check that the 3D view and the cine agree.
 * @param {ReadonlyArray<number>} p
 * @param {number} alpha
 * @param {number} beta
 * @returns {{x:number, y:number}}
 */
export function sceneScreenPoint(p, alpha, beta) {
  const q = toScene(p);
  const { up, toCamera } = cameraBasis(alpha, beta);
  // A camera looking along -toCamera with this up vector has right = up x toCamera (as Three's lookAt).
  const right = [up[1] * toCamera[2] - up[2] * toCamera[1], up[2] * toCamera[0] - up[0] * toCamera[2], up[0] * toCamera[1] - up[1] * toCamera[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return { x: dot(q, right), y: dot(q, up) };
}

/**
 * New C-arm angles after a drag on the 3D view: horizontal drag rotates around the patient's long
 * axis (drag right towards RAO, as an orbit camera turns), vertical drag tilts (drag down towards
 * cranial).
 * @param {{alpha:number, beta:number}} start angles when the drag began
 * @param {number} dx total horizontal drag (px)
 * @param {number} dy total vertical drag (px, down positive)
 * @returns {{alpha:number, beta:number}}
 */
export function dragAngles(start, dx, dy) {
  return clampAngles(start.alpha - dx * DRAG_DEG_PER_PX, start.beta + dy * DRAG_DEG_PER_PX);
}

/**
 * Monitor-style angle label (LAO 45° · CAU 35°).
 * @param {number} alpha
 * @param {number} beta
 * @returns {string}
 */
export function angleLabel(alpha, beta) {
  const rot = Math.abs(alpha) < 0.5 ? 'AP' : `${alpha > 0 ? 'LAO' : 'RAO'} ${Math.abs(Math.round(alpha))}°`;
  const ang = Math.abs(beta) < 0.5 ? '0°' : `${beta > 0 ? 'CRA' : 'CAU'} ${Math.abs(Math.round(beta))}°`;
  return `${rot} · ${ang}`;
}
