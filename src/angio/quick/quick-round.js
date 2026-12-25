// Round generator of the quick angio quiz: a pure function of (seed, level). No DOM, no storage.
// Procedural teaching anatomy and designed lesions, not patient data.

import { generateCoronaryTree } from '../virtual/virtual-generator.js';
import { createRng, normaliseSeed } from '../virtual/virtual-rng.js';
import { toRendererLesion, makeLesion } from '../virtual/virtual-lesions.js';
import { lesionReadouts } from '../virtual/virtual-readout.js';
import { LEVELS, NO_SIGNIFICANT_SHARE, MAX_ATTEMPTS, SIGNIFICANT_PCT, ANSWER_SEGMENT_IDS } from './quick-data.js';
import { sampleLesions } from './quick-lesions.js';
import { chooseViews, normalViews } from './quick-views.js';

/** Fraction of left-system rounds (the LCA has more segments than the RCA; designed). */
const LEFT_SHARE = 0.62;
/** Stream salts: the tree and the round use separate seeded streams. */
const SALT = Object.freeze({ tree: 0x1f3a5b7d, round: 0x6c8e9cf5 });
/** Fallback lesion when sampling keeps failing: 90 % concentric mid LAD. */
const FALLBACK = Object.freeze({ vesselId: 'mLAD', posFraction: 0.5, pct: 90, type: 'concentric' });

/** Answerable segments of a system in a tree (vessel entries of CASE_SEGMENTS ids that exist). */
export function answerSegments(tree, system) {
  return tree[system].filter(v => ANSWER_SEGMENT_IDS.includes(v.id));
}

function pickKind(rng, level) {
  if (!rng.chance(NO_SIGNIFICANT_SHARE)) return 'lesion';
  return rng.chance(LEVELS[level].mildDistractor) ? 'mild' : 'normal';
}

function treeOptions(level) {
  const t = LEVELS[level].tortuosity;
  return t ? { tortuosity: t } : {};
}

function build(seed, level, tree, system, kind, lesions, views) {
  const rendererLesions = lesions.map(l => toRendererLesion(l, tree.both));
  return Object.freeze({
    seed, level, tree, system, kind,
    lesions: Object.freeze(lesions),
    rendererLesions: Object.freeze(rendererLesions),
    views,
    significantCount: lesions.filter(l => l.pct >= SIGNIFICANT_PCT).length
  });
}

function attempt(rng, level, tree, system, kind) {
  const lesions = sampleLesions(rng, { level, tree, system, kind });
  if (!lesions.length) return null;
  const chosen = chooseViews(tree, system, lesions);
  return chosen ? { lesions: chosen.lesions, views: chosen.views } : null;
}

/**
 * One round.
 * @param {number} seed any number (normalised to an unsigned 32-bit integer); the same seed and level give the same round
 * @param {'beginner'|'intermediate'|'advanced'} [level]
 * @returns {Readonly<{seed:number, level:string, tree:object, system:'left'|'right', kind:'normal'|'mild'|'lesion',
 *   lesions:ReadonlyArray<object>, rendererLesions:ReadonlyArray<object>,
 *   views:ReadonlyArray<{id:string, alpha:number, beta:number}>, significantCount:number}>}
 *   lesions are placed lesions (id, vesselId, posFraction, pct, type, severeAlpha, severeBeta); kind 'normal' has none,
 *   'mild' only 25 or 50 % lesions, 'lesion' at least one lesion of 70 % or more. Every significant lesion is visibly
 *   narrowed in at least one of the two views.
 */
export function generateRound(seed, level = 'intermediate') {
  const lvl = LEVELS[level] ? level : 'intermediate';
  const s = normaliseSeed(seed);
  const rng = createRng(s ^ SALT.round);
  const tree = generateCoronaryTree(s ^ SALT.tree, treeOptions(lvl));
  const system = rng.chance(LEFT_SHARE) ? 'left' : 'right';
  const kind = pickKind(rng, lvl);
  for (let i = 0; i < MAX_ATTEMPTS && kind !== 'normal'; i++) {
    const found = attempt(rng, lvl, tree, system, kind);
    if (found) return build(s, lvl, tree, system, kind, found.lesions, found.views);
  }
  if (kind !== 'lesion') return build(s, lvl, tree, system, 'normal', [], normalViews(system));
  return fallbackRound(s, lvl, tree);
}

/** Last resort: a fixed 90 % mid LAD lesion with the best acceptable pair of views. */
function fallbackRound(seed, level, tree) {
  const chosen = chooseViews(tree, 'left', [makeLesion(FALLBACK)]);
  if (!chosen) return build(seed, level, tree, 'left', 'normal', [], normalViews('left'));
  return build(seed, level, tree, 'left', 'lesion', chosen.lesions, chosen.views);
}

/**
 * Per-view numbers of a round's lesions at given angles (project foreshortening metric).
 * @param {object} round
 * @param {number} alpha
 * @param {number} beta
 * @returns {{vesselId:string, foreshorteningPct:number, rating:string, overlaps:{id:string, inFront:boolean}[]}[]}
 */
export function roundReadouts(round, alpha, beta) {
  return lesionReadouts(round.tree, round.system, round.lesions, alpha, beta);
}
