/**
 * Best score per follow-up case, kept in localStorage under one namespaced key. Missing,
 * blocked or corrupt storage is tolerated: the scores then live in memory for the session.
 */
import { CASES } from './fu-cases.mjs';

export const STORAGE_KEY = 'cardia.cied.followup.best.v1';
const MAX_SCORE = 100;
const validId = (id) => CASES.some((c) => c.id === id);
const validScore = (x) => Number.isFinite(x) && x >= 0 && x <= MAX_SCORE;

/**
 * Read the best scores.
 * @param {Storage|null} storage
 * @returns {Readonly<Record<string, number>>}
 */
export function loadBest(storage) {
  try {
    const parsed = JSON.parse(storage?.getItem(STORAGE_KEY) || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return Object.freeze({});
    return Object.freeze(Object.fromEntries(Object.entries(parsed).filter(([id, s]) => validId(id) && validScore(s))));
  } catch {
    return Object.freeze({});
  }
}

/**
 * Record a score; the best per case is kept.
 * @param {Storage|null} storage
 * @param {Record<string, number>} best current best scores
 * @param {string} id case id
 * @param {number} score
 * @returns {{ best: Readonly<Record<string, number>>, saved: boolean }}
 */
export function recordBest(storage, best, id, score) {
  if (!validId(id) || !validScore(score)) return { best, saved: false };
  const next = Object.freeze({ ...best, [id]: Math.max(best[id] ?? 0, score) });
  try {
    if (!storage) return { best: next, saved: false };
    storage.setItem(STORAGE_KEY, JSON.stringify(next));
    return { best: next, saved: true };
  } catch {
    return { best: next, saved: false };
  }
}

/**
 * Case asked for in the route (#/followup?case=pm-003 or ?case=random).
 * @param {URLSearchParams|null} params
 * @returns {string|null} a case id, 'random' or null
 */
export function caseFromParams(params) {
  const id = params?.get?.('case');
  if (id === 'random') return 'random';
  return validId(id) ? id : null;
}
