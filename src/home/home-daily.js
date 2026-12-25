// "Case of the day" logic of the welcome page. No DOM and no heavy imports: the case lists
// (summaries with id and difficulty only) come in as arguments, so the welcome page can load
// them after first paint. The same local calendar day always gives the same items; the
// rotation walks every case once before any case repeats.

import { QUICK_ANGIO, quickAngioHref } from '../angio/quick/quick-descriptor.js';
import { DAILY_KINDS, DAILY_TEXT } from './home-daily-text.js';

export { DAILY_KINDS };

const MS_PER_DAY = 86_400_000;
/** Preferred steps through each list; the nearest step that shares no factor with the list length is used. */
const STRIDES = Object.freeze({ angio: 7, pacing: 3 });
const PACING_LEVELS = Object.freeze({ 1: 'beginner', 2: 'intermediate', 3: 'advanced' });
const LEVELS = Object.freeze(Object.keys(DAILY_TEXT.difficulty));
const RANDOM_SEED_RANGE = 999_983;
const ANGIO_PATH = './angio/';
const PACING_PATH = './cied/#/followup';

/**
 * Whole days of a local calendar date, counted from 1970-01-01 (stable across time zones and DST).
 * @param {Date} date
 * @returns {number}
 */
export function dayNumber(date) {
  return Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY);
}

const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

/**
 * Step that visits every index of a list of `count` entries before repeating (and never stays put).
 * @param {number} count list length
 * @param {number} preferred first step to try
 * @returns {number}
 */
export function coprimeStride(count, preferred) {
  if (count <= 1) return 1;
  let step = Math.max(2, preferred);
  while (gcd(step, count) !== 1 || step % count === 0) step += 1;
  return step;
}

/**
 * Index into a list for a day: every index appears once in any `count` consecutive days.
 * @param {number} count list length
 * @param {number} day value from dayNumber()
 * @param {number} preferred preferred stride
 * @returns {number}
 */
export function rotationIndex(count, day, preferred) {
  if (!(count > 0)) return -1;
  return (((day * coprimeStride(count, preferred)) % count) + count) % count;
}

/**
 * Difficulty as one of 'beginner', 'intermediate', 'advanced' (angio cases use these words, the
 * follow-up cases use 1 to 3).
 * @param {string|number} value
 * @returns {string|null}
 */
export function normalizeDifficulty(value) {
  if (typeof value === 'number') return PACING_LEVELS[value] || null;
  return LEVELS.includes(value) ? value : null;
}

function caseItem(kind, summary, href) {
  const text = DAILY_TEXT.kinds[kind];
  return Object.freeze({
    kind, id: summary.id, title: text.title, kicker: text.kicker, task: text.task,
    difficulty: normalizeDifficulty(summary.difficulty), href
  });
}

/**
 * The three exercises of a local calendar day.
 * @param {Date} date
 * @param {{angio: ReadonlyArray<{id:string, difficulty:string}>, pacing: ReadonlyArray<{id:string, difficulty:number}>}} sources case summaries
 * @returns {ReadonlyArray<Readonly<{kind:string, id:string, title:object, kicker:object, task:object, difficulty:string|null, href:string}>>}
 */
export function dailyItems(date, sources) {
  const day = dayNumber(Number.isFinite(date?.getTime?.()) ? date : new Date());
  const items = [];
  const angio = sources?.angio || [];
  const pacing = sources?.pacing || [];
  if (angio.length) {
    const c = angio[rotationIndex(angio.length, day, STRIDES.angio)];
    items.push(caseItem('angio', c, `${ANGIO_PATH}?case=${encodeURIComponent(c.id)}`));
  }
  if (pacing.length) {
    const c = pacing[rotationIndex(pacing.length, day, STRIDES.pacing)];
    items.push(caseItem('pacing', c, `${PACING_PATH}?case=${encodeURIComponent(c.id)}`));
  }
  const text = DAILY_TEXT.kinds.quick;
  items.push(Object.freeze({
    kind: 'quick', id: 'daily', title: text.title, kicker: text.kicker, task: text.task,
    difficulty: QUICK_ANGIO.defaultLevel, href: quickAngioHref({ daily: true })
  }));
  return Object.freeze(items);
}

/**
 * Link to one of the exercise types, chosen at random, with its own random case (or a fresh seed).
 * @param {{angio?: ReadonlyArray<object>, pacing?: ReadonlyArray<object>}} [sources]
 * @param {() => number} [random] returns [0, 1)
 * @returns {{kind:string, href:string}}
 */
export function randomExercise(sources, random = Math.random) {
  const kinds = DAILY_KINDS.filter((k) => k === 'quick' || (sources?.[k]?.length > 0));
  const kind = kinds[Math.min(kinds.length - 1, Math.floor(random() * kinds.length))];
  if (kind === 'angio') return { kind, href: `${ANGIO_PATH}?case=random` };
  if (kind === 'pacing') return { kind, href: `${PACING_PATH}?case=random` };
  const seed = 1 + Math.min(RANDOM_SEED_RANGE - 1, Math.floor(random() * RANDOM_SEED_RANGE));
  return { kind, href: quickAngioHref({ seed }) };
}

/**
 * Completion marks from storage. Anything missing, blocked or corrupt gives no mark.
 * @param {ReadonlyArray<{kind:string, id:string}>} items
 * @param {{angio?: (storage:Storage|null) => {cases?: Record<string, {best:number, completed:boolean}>}, pacing?: (storage:Storage|null) => Record<string, number>}} loaders
 * @param {Storage|null} storage
 * @returns {Readonly<Record<string, number>>} best percent (0 to 100) by item id of the finished cases
 */
export function readProgress(items, loaders, storage) {
  const marks = {};
  const read = (fn) => { try { return fn ? fn(storage) : null; } catch { return null; } };
  const angio = read(loaders?.angio)?.cases || {};
  const pacing = read(loaders?.pacing) || {};
  for (const item of items) {
    if (item.kind === 'angio' && angio[item.id]?.completed === true && Number.isFinite(angio[item.id].best)) marks[item.id] = angio[item.id].best;
    if (item.kind === 'pacing' && Number.isFinite(pacing[item.id])) marks[item.id] = Math.round(pacing[item.id]);
  }
  return Object.freeze(marks);
}
