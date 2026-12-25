// Loads the case lists and the stored results for the "case of the day" block. The case data of
// the angiography page pulls in the whole coronary model, so it is imported only here, after
// first paint, and never by the welcome page's own bundle.

import { readProgress } from './home-daily.js';

/** @returns {Storage|null} localStorage, or null when the browser blocks it */
export function safeStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

/**
 * Imports the case summaries and the result loaders of the angiography cases and the pacemaker
 * follow-up console.
 * @returns {Promise<{angio: ReadonlyArray<object>, pacing: ReadonlyArray<object>, loaders: object}>}
 */
export async function loadDailySources() {
  const [angioData, angioStore, pacingData, pacingStore] = await Promise.all([
    import('../angio/cases/angio-case-data.js'),
    import('../angio/cases/angio-case-store.js'),
    import('../cied/followup/fu-cases.mjs'),
    import('../cied/followup/fu-storage.mjs')
  ]);
  return {
    angio: angioData.ANGIO_CASE_SUMMARIES,
    pacing: pacingData.CASE_SUMMARY,
    loaders: { angio: angioStore.loadCaseProgress, pacing: pacingStore.loadBest }
  };
}

/**
 * Completion marks of the given items right now (storage is read again on every call).
 * @param {ReadonlyArray<object>} items
 * @param {{loaders: object}} sources
 * @returns {Readonly<Record<string, number>>}
 */
export function currentProgress(items, sources) {
  return readProgress(items, sources.loaders, safeStorage());
}
