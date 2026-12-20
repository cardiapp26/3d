// Session of the quiz: rounds of QUICK_ANGIO.roundsPerSession, running score, streak and the
// per-territory tally. Pure and immutable (every function returns a new session). No DOM.

import { normaliseSeed } from '../virtual/virtual-rng.js';
import { QUICK_ANGIO } from './quick-descriptor.js';

/** Step between the seeds of consecutive rounds of a session (a prime, so seeds do not repeat within a session). */
const SEED_STEP = 7919;

/** Territories reported on the end screen; 'normal' collects rounds without a significant lesion. */
export const TERRITORIES = Object.freeze(['lad', 'lcx', 'rca', 'normal']);

/**
 * Seed of round `index` of a session; round 0 uses the base seed itself.
 * @param {number} baseSeed
 * @param {number} index
 * @returns {number}
 */
export const roundSeed = (baseSeed, index) => normaliseSeed(normaliseSeed(baseSeed) + index * SEED_STEP);

/**
 * New session.
 * @param {{level:string, baseSeed:number, daily?:boolean, length?:number}} options
 * @returns {Readonly<object>}
 */
export function newSession({ level, baseSeed, daily = false, length = QUICK_ANGIO.roundsPerSession }) {
  return Object.freeze({
    level, baseSeed: normaliseSeed(baseSeed), daily, length, index: 0, results: Object.freeze([]),
    score: 0, streak: 0, bestStreak: 0
  });
}

/** Territory entries of a scored round: one per significant lesion, or one 'normal' entry. */
function territoryEntries(round, result) {
  const ownerOf = id => (round.tree.both.find(v => v.id === id) || {}).territory || 'lad';
  const sig = result.lesions.filter(l => l.significant);
  if (!sig.length) return [{ territory: 'normal', hit: result.verdict === 'correct' }];
  return sig.map(l => ({ territory: ownerOf(l.vesselId), hit: l.found && l.gradeOk }));
}

/**
 * Records the result of the current round.
 * @param {object} session
 * @param {object} round generated round
 * @param {{verdict:string, value:number, lesions:ReadonlyArray<object>}} result scoreRound output
 * @returns {Readonly<object>}
 */
export function recordResult(session, round, result) {
  const streak = result.verdict === 'correct' ? session.streak + 1 : 0;
  const entry = Object.freeze({ seed: round.seed, verdict: result.verdict, value: result.value, territories: Object.freeze(territoryEntries(round, result)) });
  return Object.freeze({
    ...session,
    results: Object.freeze([...session.results, entry]),
    score: session.score + result.value,
    streak,
    bestStreak: Math.max(session.bestStreak, streak)
  });
}

/** Moves to the next round (the index may reach `length`, which means finished). */
export const advance = session => Object.freeze({ ...session, index: Math.min(session.length, session.index + 1) });

/** @param {object} session @returns {boolean} */
export const isFinished = session => session.index >= session.length;

/** Seed of the round the session is on. */
export const currentSeed = session => roundSeed(session.baseSeed, session.index);

/**
 * Accuracy per territory over the session.
 * @param {object} session
 * @returns {Record<string, {hits:number, total:number}>}
 */
export function territoryTally(session) {
  const tally = Object.fromEntries(TERRITORIES.map(t => [t, { hits: 0, total: 0 }]));
  for (const r of session.results) {
    for (const e of r.territories) {
      const key = tally[e.territory] ? e.territory : 'lad';
      tally[key] = { hits: tally[key].hits + (e.hit ? 1 : 0), total: tally[key].total + 1 };
    }
  }
  return tally;
}

/** Share of the session's best possible score, as a whole percent. */
export const accuracyPct = session => (session.results.length ? Math.round((session.score / session.results.length) * 100) : 0);
