// Anatomical variant sampling for the procedural coronary generator. Pure, no DOM.
//
// Every frequency below is a DESIGNED TEACHING VALUE: chosen to be in the range usually quoted in
// angiography teaching (right dominance most common, absent left main rare, and so on), not taken
// from one cited study. An expert should check them before they are presented as prevalence data.

/** Coronary dominance (origin of the PDA): designed teaching values. */
export const DOMINANCE_FREQ = Object.freeze({ right: 0.8, co: 0.1, left: 0.1 });
/** Left main length: designed teaching values ('absent' = separate LAD and LCx ostia). */
export const LEFT_MAIN_FREQ = Object.freeze({ normal: 0.72, short: 0.14, long: 0.12, absent: 0.02 });
/** Left main length in model units by type (about 9, 15 and 23 mm; designed). */
export const LEFT_MAIN_LENGTH = Object.freeze({ short: 0.26, normal: 0.42, long: 0.66 });
/** Ramus intermedius present (only with a left main): designed teaching value. */
export const RAMUS_FREQ = 0.22;
/** Number of named diagonals (1..3): designed teaching values. */
export const DIAGONAL_COUNT_FREQ = Object.freeze({ 1: 0.25, 2: 0.5, 3: 0.25 });
/** Number of obtuse marginals (1..3): designed teaching values. */
export const MARGINAL_COUNT_FREQ = Object.freeze({ 1: 0.3, 2: 0.5, 3: 0.2 });
/** Number of drawn septal perforators (2..5): designed display values. */
export const SEPTAL_COUNT_FREQ = Object.freeze({ 2: 0.2, 3: 0.35, 4: 0.3, 5: 0.15 });
/** Number of small right ventricular branches of the RCA (0..2): designed display values. */
export const RV_BRANCH_COUNT_FREQ = Object.freeze({ 0: 0.25, 1: 0.45, 2: 0.3 });
/** LAD wraps around the apex onto the inferior wall: designed teaching value. */
export const LAD_WRAP_FREQ = 0.65;
/** RCA shape: designed teaching values. */
export const RCA_SHAPE_FREQ = Object.freeze({ cShape: 0.9, shepherdsCrook: 0.1 });
/** Conus branch from its own ostium in the right sinus instead of the RCA: designed value. */
export const CONUS_SEPARATE_FREQ = 0.35;
/** Sinus node artery origin: designed teaching values. */
export const SNA_ORIGIN_FREQ = Object.freeze({ rca: 0.6, lcx: 0.4 });
/** Tortuosity level: designed display values. */
export const TORTUOSITY_FREQ = Object.freeze({ low: 0.45, moderate: 0.4, high: 0.15 });

export const DOMINANCE_IDS = Object.freeze(Object.keys(DOMINANCE_FREQ));
export const LEFT_MAIN_IDS = Object.freeze(Object.keys(LEFT_MAIN_FREQ));
export const TORTUOSITY_IDS = Object.freeze(Object.keys(TORTUOSITY_FREQ));

const pickIn = (rng, value, ids, freq) => (ids.includes(value) ? value : rng.pick(freq));

/**
 * Samples one anatomical variant. Overrides fix a feature (unknown override values are ignored).
 * The sample order is fixed, so a seed always gives the same variant.
 * @param {ReturnType<import('./virtual-rng.js').createRng>} rng
 * @param {{dominance?:string, leftMain?:string, ramus?:boolean, tortuosity?:string, ladWrap?:boolean}} [overrides]
 * @returns {Readonly<{dominance:string, leftMain:string, ramus:boolean, diagonals:number, marginals:number,
 *   septals:number, rvBranches:number, ladWrap:boolean, rcaShape:string, conusSeparate:boolean, snaOrigin:string, tortuosity:string}>}
 */
export function sampleAnatomy(rng, overrides = {}) {
  const dominance = pickIn(rng, overrides.dominance, DOMINANCE_IDS, DOMINANCE_FREQ);
  const leftMain = pickIn(rng, overrides.leftMain, LEFT_MAIN_IDS, LEFT_MAIN_FREQ);
  const ramusDraw = rng.chance(RAMUS_FREQ);
  const ramus = leftMain !== 'absent' && (typeof overrides.ramus === 'boolean' ? overrides.ramus : ramusDraw);
  const diagonals = Number(rng.pick(DIAGONAL_COUNT_FREQ));
  const marginals = Number(rng.pick(MARGINAL_COUNT_FREQ));
  const septals = Number(rng.pick(SEPTAL_COUNT_FREQ));
  const rvBranches = Number(rng.pick(RV_BRANCH_COUNT_FREQ));
  const wrapDraw = rng.chance(LAD_WRAP_FREQ);
  const ladWrap = typeof overrides.ladWrap === 'boolean' ? overrides.ladWrap : wrapDraw;
  const rcaShape = rng.pick(RCA_SHAPE_FREQ);
  const conusSeparate = rng.chance(CONUS_SEPARATE_FREQ);
  const snaOrigin = rng.pick(SNA_ORIGIN_FREQ);
  const tortuosity = pickIn(rng, overrides.tortuosity, TORTUOSITY_IDS, TORTUOSITY_FREQ);
  return Object.freeze({ dominance, leftMain, ramus, diagonals, marginals, septals, rvBranches, ladWrap, rcaShape, conusSeparate, snaOrigin, tortuosity });
}
