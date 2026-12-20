// Seeded pseudo-random numbers for the procedural coronary generator. Pure, no DOM.
// mulberry32: a small 32-bit generator; the same seed always gives the same sequence.

const UINT32 = 0x100000000;

/**
 * Normalises any number to an unsigned 32-bit seed.
 * @param {number} seed
 * @returns {number}
 */
export function normaliseSeed(seed) {
  const n = Math.floor(Math.abs(Number(seed) || 0));
  return n % UINT32;
}

/**
 * Creates a seeded generator with helpers.
 * @param {number} seed
 * @returns {{next:() => number, range:(a:number, b:number) => number, chance:(p:number) => boolean,
 *   pick:<T>(weights:Record<string, number>) => string, jitter:(scale:number) => number, int:(a:number, b:number) => number}}
 */
export function createRng(seed) {
  let state = normaliseSeed(seed) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / UINT32;
  };
  const range = (a, b) => a + (b - a) * next();
  const pick = (weights) => {
    const entries = Object.entries(weights);
    const total = entries.reduce((s, [, w]) => s + w, 0);
    let x = next() * total;
    for (const [key, w] of entries) {
      x -= w;
      if (x < 0) return key;
    }
    return entries[entries.length - 1][0];
  };
  return Object.freeze({
    next,
    range,
    chance: p => next() < p,
    pick,
    jitter: scale => (next() * 2 - 1) * scale,
    int: (a, b) => Math.floor(range(a, b + 1))
  });
}

/**
 * A fresh random seed (not reproducible; for the "new course" button).
 * @returns {number}
 */
export function randomSeed() {
  const buf = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(buf);
  else buf[0] = Math.floor(Math.random() * UINT32);
  return buf[0] || 1;
}
