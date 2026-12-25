// Totals and best streak of the quiz in one namespaced localStorage key.
// Missing, blocked or corrupt storage falls back to empty stats; writes never throw.

export const QUICK_STORAGE_KEY = 'cardia.angio.quick.v1';
const VERSION = 1;
const VERDICTS = ['correct', 'partly', 'wrong'];

/** Empty stats. */
export const EMPTY_STATS = Object.freeze({
  version: VERSION, bestStreak: 0, sessions: 0, lastLevel: null,
  totals: Object.freeze({ rounds: 0, correct: 0, partly: 0, wrong: 0 }),
  bestScore: Object.freeze({})
});

function defaultStorage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}

const count = x => (Number.isInteger(x) && x >= 0 && x < 1e9 ? x : 0);

function clean(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== VERSION) return EMPTY_STATS;
  const t = raw.totals && typeof raw.totals === 'object' ? raw.totals : {};
  const best = {};
  if (raw.bestScore && typeof raw.bestScore === 'object') {
    for (const [level, v] of Object.entries(raw.bestScore)) if (Number.isFinite(v) && v >= 0 && v <= 1000) best[level] = v;
  }
  return Object.freeze({
    version: VERSION, bestStreak: count(raw.bestStreak), sessions: count(raw.sessions),
    lastLevel: typeof raw.lastLevel === 'string' ? raw.lastLevel : null,
    totals: Object.freeze({ rounds: count(t.rounds), correct: count(t.correct), partly: count(t.partly), wrong: count(t.wrong) }),
    bestScore: Object.freeze(best)
  });
}

/**
 * Reads the stats; anything unreadable gives the empty stats.
 * @param {Storage|null} [storage]
 * @returns {Readonly<typeof EMPTY_STATS>}
 */
export function loadStats(storage = defaultStorage()) {
  try {
    const text = storage?.getItem(QUICK_STORAGE_KEY);
    return text ? clean(JSON.parse(text)) : EMPTY_STATS;
  } catch {
    return EMPTY_STATS;
  }
}

function save(stats, storage) {
  try { storage?.setItem(QUICK_STORAGE_KEY, JSON.stringify(stats)); } catch { /* storage full or blocked: keep in memory only */ }
  return stats;
}

/**
 * Adds one checked round.
 * @param {{verdict:string, streak:number}} entry streak is the session streak after this round
 * @param {Storage|null} [storage]
 * @returns {Readonly<object>} new stats
 */
export function recordRound({ verdict, streak }, storage = defaultStorage()) {
  const s = loadStats(storage);
  if (!VERDICTS.includes(verdict)) return s;
  const totals = { ...s.totals, rounds: s.totals.rounds + 1, [verdict]: s.totals[verdict] + 1 };
  return save(Object.freeze({ ...s, totals: Object.freeze(totals), bestStreak: Math.max(s.bestStreak, count(streak)) }), storage);
}

/**
 * Adds one finished session.
 * @param {{level:string, score:number}} entry
 * @param {Storage|null} [storage]
 * @returns {Readonly<object>} new stats
 */
export function recordSession({ level, score }, storage = defaultStorage()) {
  const s = loadStats(storage);
  const previous = s.bestScore[level] ?? 0;
  const bestScore = Object.freeze({ ...s.bestScore, [level]: Math.max(previous, score) });
  return save(Object.freeze({ ...s, sessions: s.sessions + 1, lastLevel: level, bestScore }), storage);
}

/**
 * Remembers the last level played.
 * @param {string} level
 * @param {Storage|null} [storage]
 * @returns {Readonly<object>}
 */
export function rememberLevel(level, storage = defaultStorage()) {
  return save(Object.freeze({ ...loadStats(storage), lastLevel: level }), storage);
}
