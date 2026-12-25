// C-arm projection of the schematic coronary teaching model. Pure math, no DOM.
//
// Model frame (the frame CORONARY_VESSEL_TREES uses): +X = patient's RIGHT (the RCA runs at +X,
// the circumflex and marginals at -X), +Y = cranial, +Z = anterior. One model unit is about 3.5 cm
// (the heart is about 3.6 units wide), a designed teaching scale.
//
// Display convention (cath lab monitor): the image is shown as if the viewer faces the patient,
// so in AP the patient's left is on screen right and cranial is up. LAO (alpha > 0) moves the
// detector to the patient's left: the spine (posterior) then falls on screen right and anterior
// structures on screen left. RAO (alpha < 0) is the mirror: spine on screen left. Cranial
// (beta > 0) tilts the detector towards the head.

const DEG = Math.PI / 180;
/** Virtual source-to-isocentre distance (model units) and depth weight of the perspective. */
const FOCAL_DIST = 8.5;
const DEPTH_WEIGHT = 0.42;
/** Peak fractional contraction of the coronary tree in systole (designed display value). */
const PULSE_AMPLITUDE = 0.045;

/**
 * Projects a model point to detector coordinates.
 * @param {ReadonlyArray<number>} pt [x, y, z] in the model frame (+X patient right, +Y cranial, +Z anterior)
 * @param {number} alpha RAO / LAO rotation in degrees (> 0 LAO, < 0 RAO, 0 AP)
 * @param {number} beta cranial / caudal angulation in degrees (> 0 cranial, < 0 caudal)
 * @param {number} [beatPhase] 0..1 cardiac cycle phase; 0 (or any whole number) is the rest frame
 * @returns {{u:number, v:number, depth:number, perspective:number}} u to screen right, v to screen
 *   down (cranial is up), depth towards the detector
 */
export function projectPoint(pt, alpha, beta, beatPhase = 0) {
  const pulse = 1.0 - PULSE_AMPLITUDE * Math.sin(beatPhase * Math.PI * 2);
  return projectRigid(pt[0] * pulse, pt[1] * pulse, pt[2] * pulse, alpha, beta);
}

/**
 * Projection without cardiac motion (bones, catheter route, thorax).
 * @param {number} px
 * @param {number} py
 * @param {number} pz
 * @param {number} alpha
 * @param {number} beta
 * @returns {{u:number, v:number, depth:number, perspective:number}}
 */
export function projectRigid(px, py, pz, alpha, beta) {
  const cosA = Math.cos(alpha * DEG);
  const sinA = Math.sin(alpha * DEG);
  // Rotation about the cranio-caudal axis: in LAO the patient's left (-X) turns towards the detector.
  const x1 = px * cosA + pz * sinA;
  const z1 = -px * sinA + pz * cosA;
  const cosB = Math.cos(beta * DEG);
  const sinB = Math.sin(beta * DEG);
  // Tilt about the rotated transverse axis: in cranial, cranial-anterior points face the detector.
  const y2 = py * cosB - z1 * sinB;
  const z2 = py * sinB + z1 * cosB;
  const perspective = FOCAL_DIST / (FOCAL_DIST + z2 * DEPTH_WEIGHT);
  return { u: -x1 * perspective, v: -y2 * perspective, depth: z2, perspective };
}

/**
 * Unit vector from the isocentre towards the detector, in the model frame.
 * @param {number} alpha
 * @param {number} beta
 * @returns {number[]}
 */
export function beamTowardsDetector(alpha, beta) {
  const a = alpha * DEG;
  const b = beta * DEG;
  return [-Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
}
