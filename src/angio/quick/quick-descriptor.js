// Public descriptor of the quick angio page (/angio/quick/) for other pages (home, links).
// No imports: a page that only links here does not pull in Three.js, the renderer or the
// round generator. Plain data and two small pure functions.

/** Frozen page descriptor. `path` is relative to the site root (like site-modules.js paths). */
export const QUICK_ANGIO = Object.freeze({
  id: 'angio-quick',
  path: './angio/quick/',
  levels: Object.freeze(['beginner', 'intermediate', 'advanced']),
  defaultLevel: 'beginner',
  roundsPerSession: 10,
  params: Object.freeze({ seed: 'seed', level: 'level', daily: 'daily', lang: 'lang' })
});

/** Seeds of the daily session stay in 1..DAILY_SEED_RANGE so a link stays short. */
const DAILY_SEED_RANGE = 999983;
const KNUTH = 0x9e3779b1;

/**
 * Seed of the daily session for a local calendar date (same date, same seed, on every device).
 * @param {Date} [date] defaults to now; its LOCAL year, month and day are used
 * @returns {number} integer in 1..999983
 */
export function dailySeed(date = new Date()) {
  const ymd = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return (Math.imul(ymd, KNUTH) >>> 0) % DAILY_SEED_RANGE + 1;
}

/**
 * Relative link to the page.
 * @param {{level?:string, daily?:boolean, seed?:number}} [options]
 * @returns {string} for example './angio/quick/?level=beginner&daily=1'
 */
export function quickAngioHref({ level, daily, seed } = {}) {
  const p = new URLSearchParams();
  if (QUICK_ANGIO.levels.includes(level)) p.set(QUICK_ANGIO.params.level, level);
  if (daily) p.set(QUICK_ANGIO.params.daily, '1');
  else if (Number.isFinite(seed)) p.set(QUICK_ANGIO.params.seed, String(Math.floor(Math.abs(seed))));
  const query = p.toString();
  return query ? `${QUICK_ANGIO.path}?${query}` : QUICK_ANGIO.path;
}
