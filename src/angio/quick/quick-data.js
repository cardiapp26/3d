// Constants of the quick angio quiz: levels, answerable segments, thresholds. Plain data, no DOM.
// Every frequency and threshold below is a DESIGNED TEACHING VALUE, not a published figure.

import { GRADE_BUCKETS, SIGNIFICANT_PCT, CASE_SEGMENTS } from '../cases/angio-case-data.js';

export { GRADE_BUCKETS, SIGNIFICANT_PCT };

/** Share of rounds with no significant lesion (designed). */
export const NO_SIGNIFICANT_SHARE = 0.2;
/** Two shown views must differ by at least this many degrees of beam direction. */
export const MIN_VIEW_SEPARATION_DEG = 30;
/** A significant lesion is visible in a view when the segment is not rated 'severe' by the project metric
 *  and the stretch of vessel around the lesion keeps at least this projected-to-true length ratio. */
export const LOCAL_ELONGATION_MIN = 0.5;
/** Cost units: foreshortening percent plus this much per vessel projected over the lesion. */
export const OVERLAP_COST = 8;
/** Weight of the weaker view of a pair in the pair cost. */
export const SECONDARY_VIEW_WEIGHT = 0.3;
/** Lesion centre range along the segment (designed). */
export const POSITION_RANGE = Object.freeze([0.3, 0.7]);
/** Sampling attempts before the fixed fallback round. */
export const MAX_ATTEMPTS = 40;
/** Pair of conventional views of a normal study, by system (ids of STANDARD_ANGIO_VIEWS). */
export const NORMAL_VIEW_IDS = Object.freeze({
  left: Object.freeze(['rao-caudal', 'lao-cranial']),
  right: Object.freeze(['rca-rao', 'rca-lao'])
});

/** Segments the learner can report (CASE_SEGMENTS ids). */
export const ANSWER_SEGMENT_IDS = Object.freeze(CASE_SEGMENTS.map(s => s.vesselId));
const MAIN_IDS = Object.freeze(['pLAD', 'mLAD', 'dLAD', 'pLCx', 'dLCx', 'pRCA', 'mRCA', 'dRCA']);
/** Beginner lesions sit in these main vessel segments (no left main, no branches). */
const BEGINNER_IDS = Object.freeze(['pLAD', 'mLAD', 'pLCx', 'pRCA', 'mRCA', 'dRCA']);

const w = o => Object.freeze(o);

/** Level settings: a sampling table per level. */
export const LEVELS = Object.freeze({
  beginner: w({
    segmentIds: BEGINNER_IDS,
    tortuosity: 'low',
    lesionCount: w({ 1: 1 }),
    significantGrades: w({ 75: 0.4, 90: 0.35, 99: 0.2, 100: 0.05 }),
    types: w({ concentric: 1 }),
    mildDistractor: 0
  }),
  intermediate: w({
    segmentIds: ANSWER_SEGMENT_IDS,
    tortuosity: null,
    lesionCount: w({ 1: 1 }),
    significantGrades: w({ 75: 0.35, 90: 0.3, 99: 0.2, 100: 0.15 }),
    types: w({ concentric: 0.8, eccentric: 0.2 }),
    mildDistractor: 0.4
  }),
  advanced: w({
    segmentIds: ANSWER_SEGMENT_IDS,
    tortuosity: 'high',
    lesionCount: w({ 1: 0.45, 2: 0.55 }),
    significantGrades: w({ 75: 0.3, 90: 0.3, 99: 0.2, 100: 0.2 }),
    types: w({ concentric: 0.4, eccentric: 0.35, bifurcation: 0.25 }),
    mildDistractor: 0.5
  })
});

/** Mild (not significant) grades used as distractors. */
export const MILD_GRADES = Object.freeze([25, 50]);
/** Probability that a second lesion of an advanced round is significant (designed). */
export const SECOND_SIGNIFICANT_SHARE = 0.6;

const mainSet = new Set(MAIN_IDS);
/** @param {string} id vessel id @returns {boolean} */
export const isMainVessel = id => mainSet.has(id);

/** Short chip names by segment id: [Turkish, English]. */
export const SHORT_NAMES = Object.freeze({
  LMCA: ['Sol ana', 'Left main'], pLAD: ['Proksimal LAD', 'Proximal LAD'], mLAD: ['Orta LAD', 'Mid LAD'],
  dLAD: ['Distal LAD', 'Distal LAD'], D1: ['D1', 'D1'], D2: ['D2', 'D2'], RI: ['Ramus', 'Ramus'],
  pLCx: ['Proksimal LCx', 'Proximal LCx'], OM1: ['OM1', 'OM1'], dLCx: ['Distal LCx', 'Distal LCx'], OM2: ['OM2', 'OM2'],
  pRCA: ['Proksimal RCA', 'Proximal RCA'], mRCA: ['Orta RCA', 'Mid RCA'], dRCA: ['Distal RCA', 'Distal RCA'],
  PDA: ['PDA', 'PDA'], PLB: ['Posterolateral', 'Posterolateral']
});

/** Chip groups of the segment picker: id, title [tr, en] and member segment ids. */
export const CHIP_GROUPS = Object.freeze([
  w({ id: 'lm', title: ['Sol ana', 'Left main'], ids: ['LMCA'] }),
  w({ id: 'lad', title: ['LAD ve dalları', 'LAD and branches'], ids: ['pLAD', 'mLAD', 'dLAD', 'D1', 'D2', 'RI'] }),
  w({ id: 'lcx', title: ['Sirkumfleks', 'Circumflex'], ids: ['pLCx', 'OM1', 'dLCx', 'OM2'] }),
  w({ id: 'rca', title: ['RCA', 'RCA'], ids: ['pRCA', 'mRCA', 'dRCA'] }),
  w({ id: 'post', title: ['Arka dallar', 'Posterior branches'], ids: ['PDA', 'PLB'] })
]);
