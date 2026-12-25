// Per-case progress (best score, completion) in one namespaced localStorage key.
// Missing, blocked or corrupt storage falls back to empty progress; writes never throw.

import { getCaseById } from './angio-case-data.js';

export const CASE_PROGRESS_KEY = 'cardia.angio.cases.v1';
const PROGRESS_VERSION = 1;
const EMPTY = Object.freeze({ version: PROGRESS_VERSION, cases: Object.freeze({}) });

function defaultStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

function cleanEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const best = Number(entry.best);
  const attempts = Number(entry.attempts);
  if (!Number.isFinite(best) || best < 0 || best > 100) return null;
  return Object.freeze({
    best: Math.round(best),
    completed: entry.completed === true,
    attempts: Number.isInteger(attempts) && attempts > 0 ? attempts : 1
  });
}

/**
 * Reads progress; unknown case ids and malformed entries are dropped.
 * @param {Storage|null} [storage]
 * @returns {{version:number, cases: Record<string, {best:number, completed:boolean, attempts:number}>}}
 */
export function loadCaseProgress(storage = defaultStorage()) {
  try {
    const raw = storage?.getItem(CASE_PROGRESS_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== PROGRESS_VERSION || typeof parsed.cases !== 'object') return EMPTY;
    const cases = Object.entries(parsed.cases)
      .filter(([id]) => getCaseById(id))
      .map(([id, entry]) => [id, cleanEntry(entry)])
      .filter(([, entry]) => entry);
    return Object.freeze({ version: PROGRESS_VERSION, cases: Object.freeze(Object.fromEntries(cases)) });
  } catch {
    return EMPTY;
  }
}

/**
 * Records one submitted attempt and returns the new progress (also written to storage when possible).
 * @param {string} caseId
 * @param {number} percent score 0 to 100
 * @param {Storage|null} [storage]
 * @returns {object} new progress
 */
export function recordCaseResult(caseId, percent, storage = defaultStorage()) {
  const progress = loadCaseProgress(storage);
  if (!getCaseById(caseId)) return progress;
  const previous = progress.cases[caseId];
  const entry = Object.freeze({
    best: Math.max(previous?.best ?? 0, Math.round(Math.max(0, Math.min(100, percent)))),
    completed: true,
    attempts: (previous?.attempts ?? 0) + 1
  });
  const next = Object.freeze({ version: PROGRESS_VERSION, cases: Object.freeze({ ...progress.cases, [caseId]: entry }) });
  try { storage?.setItem(CASE_PROGRESS_KEY, JSON.stringify(next)); } catch { /* storage full or blocked: keep in memory only */ }
  return next;
}
