// Query parameters of the quick angio page. Pure, no DOM.
//   ?seed=<n>   reproduces the round with that seed (the session continues from it)
//   ?level=beginner|intermediate|advanced
//   ?daily=1    session seeded from the local date (the same on every device that day)
//   ?lang=tr|en

import { QUICK_ANGIO, dailySeed } from './quick-descriptor.js';

const P = QUICK_ANGIO.params;
const MAX_SEED_TEXT = 10;

/**
 * Reads the page parameters.
 * @param {string} search location.search
 * @param {{storedLevel?:string|null, today?:Date}} [options]
 * @returns {{level:string, baseSeed:number|null, daily:boolean, lang:string|null}}
 *   baseSeed is null when the session should start from a random seed
 */
export function parseQuickParams(search, { storedLevel = null, today = new Date() } = {}) {
  const p = new URLSearchParams(search || '');
  const levelParam = p.get(P.level);
  const level = QUICK_ANGIO.levels.includes(levelParam) ? levelParam
    : QUICK_ANGIO.levels.includes(storedLevel) ? storedLevel : QUICK_ANGIO.defaultLevel;
  const seedText = p.get(P.seed);
  const seedValid = typeof seedText === 'string' && /^\d+$/.test(seedText) && seedText.length <= MAX_SEED_TEXT;
  const daily = !seedValid && p.get(P.daily) === '1';
  const baseSeed = seedValid ? Number(seedText) % 0x100000000 : daily ? dailySeed(today) : null;
  const lang = ['tr', 'en'].includes(p.get(P.lang)) ? p.get(P.lang) : null;
  return { level, baseSeed, daily, lang };
}

/**
 * Query string that reproduces the current round (the daily session keeps ?daily=1 instead of a seed).
 * @param {{level:string, daily:boolean, seed:number}} state
 * @returns {string} starting with '?'
 */
export function quickQuery({ level, daily, seed }) {
  const p = new URLSearchParams();
  p.set(P.level, level);
  if (daily) p.set(P.daily, '1');
  else p.set(P.seed, String(seed));
  return `?${p.toString()}`;
}
