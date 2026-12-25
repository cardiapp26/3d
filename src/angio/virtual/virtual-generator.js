// Procedural coronary course generator. Pure and seeded: no DOM, no Three.js.
//
// generateCoronaryTree(seed, options) returns a tree in the structure of CORONARY_VESSEL_TREES
// ({ left, right, both } arrays of vessels with id, parent, ahaSegment, caliberMm, points) so the
// fluoroscopy renderer draws it through state.vesselTrees. Vessels lie on the parametric
// epicardial surface of virtual-surface.js, in the frame and scale of the hand-made tree.
// Procedural teaching anatomy, not patient data.

import { CORONARY_VESSEL_TREES } from '../angio-data.js';
import { createRng, normaliseSeed } from './virtual-rng.js';
import { sampleAnatomy } from './virtual-anatomy.js';
import { leftMain, buildLad, ramus, LEFT_OSTIUM } from './virtual-left.js';
import { buildCircumflex } from './virtual-lcx.js';
import { buildRightSystem } from './virtual-right.js';
import { makeVessel, murrayAfter } from './virtual-build.js';

/** Separate LAD and LCx ostia in the left sinus when the left main is absent (offsets, designed). */
const LAD_OSTIUM_OFFSET = Object.freeze([-0.03, -0.02, 0.06]);
const LCX_OSTIUM_OFFSET = Object.freeze([-0.06, 0.0, -0.05]);
/** Upper bound of the left main calibre (mm, designed). */
const LM_MAX_MM = 5.5;

const offset = (p, d) => p.map((x, i) => x + d[i]);

function leftMainVessel(lmPoints, lad, lcx, ri) {
  const sum = [lad, lcx, ri].filter(Boolean).reduce((s, v) => s + v.caliberMm ** 3, 0);
  const caliber = Math.min(LM_MAX_MM, Math.cbrt(sum));
  return makeVessel({
    id: 'LMCA', points: lmPoints, caliberMm: caliber, caliberEndMm: murrayAfter(caliber, 0) * 0.97,
    course: 'root', surfaceFromArc: 99
  });
}

function buildLeftSystem(rng, anat) {
  const lmPoints = leftMain(rng, anat);
  const hasLm = Boolean(lmPoints);
  const bif = hasLm ? lmPoints[lmPoints.length - 1] : null;
  const lad = buildLad(rng, anat, hasLm ? bif : offset(LEFT_OSTIUM, LAD_OSTIUM_OFFSET), hasLm ? 'LMCA' : null);
  const lcx = buildCircumflex(rng, anat, hasLm ? bif : offset(LEFT_OSTIUM, LCX_OSTIUM_OFFSET), hasLm ? 'LMCA' : null);
  const ri = anat.ramus && hasLm ? ramus(rng, anat, bif) : null;
  if (!hasLm) return [...lad, ...lcx];
  const lm = leftMainVessel(lmPoints, lad[0], lcx[0], ri);
  return [lm, ...lad, ...(ri ? [ri] : []), ...lcx];
}

/**
 * Generates one coronary course.
 * @param {number} seed any number; normalised to an unsigned 32-bit integer
 * @param {{dominance?:'right'|'left'|'co', leftMain?:'normal'|'short'|'long'|'absent', ramus?:boolean,
 *   tortuosity?:'low'|'moderate'|'high', ladWrap?:boolean}} [options] fixed features (others are sampled)
 * @returns {Readonly<{seed:number, reference:false, anatomy:object, left:object[], right:object[], both:object[], extras:object[]}>}
 */
export function generateCoronaryTree(seed, options = {}) {
  const s = normaliseSeed(seed);
  const rng = createRng(s);
  const anatomy = sampleAnatomy(rng, options);
  // Separate streams per system: a feature of one system does not reshuffle the other.
  const left = buildLeftSystem(createRng(s ^ 0x51ed270b), anatomy);
  const { vessels: right, extras } = buildRightSystem(createRng(s ^ 0x2545f491), anatomy);
  return Object.freeze({
    seed: s,
    reference: false,
    anatomy,
    left: Object.freeze(left),
    right: Object.freeze(right),
    both: Object.freeze([...left, ...right]),
    extras: Object.freeze(extras)
  });
}

/** Anatomy summary of the hand-made reference tree. */
const REFERENCE_ANATOMY = Object.freeze({
  dominance: 'right', leftMain: 'normal', ramus: true, diagonals: 2, marginals: 2, septals: 2, rvBranches: 0,
  ladWrap: true, rcaShape: 'cShape', conusSeparate: false, snaOrigin: 'rca', tortuosity: 'low'
});

/**
 * The hand-made reference tree of angio-data.js in the generator's structure.
 * @returns {Readonly<{seed:null, reference:true, anatomy:object, left:object[], right:object[], both:object[], extras:object[]}>}
 */
export function referenceCoronaryTree() {
  return Object.freeze({
    seed: null,
    reference: true,
    anatomy: REFERENCE_ANATOMY,
    left: CORONARY_VESSEL_TREES.left,
    right: CORONARY_VESSEL_TREES.right,
    both: CORONARY_VESSEL_TREES.both,
    extras: Object.freeze([])
  });
}

/**
 * Every vessel of a tree, including the ones not filled by a selective injection.
 * @param {{both:object[], extras?:object[]}} tree
 * @returns {object[]}
 */
export const allVessels = tree => [...tree.both, ...(tree.extras || [])];
