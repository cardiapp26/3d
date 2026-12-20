/**
 * Small seeded random source (mulberry32) for the follow-up console: the same seed gives the same
 * rhythm, so tests and replays are repeatable. Pure: returns the value and the next seed.
 * @param {number} seed 32-bit unsigned integer
 * @returns {[number, number]} [value in 0..1, next seed]
 */
export function nextRandom(seed) {
  const next = (seed + 0x6d2b79f5) >>> 0;
  let x = next;
  x = Math.imul(x ^ (x >>> 15), x | 1);
  x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
  return [((x ^ (x >>> 14)) >>> 0) / 4294967296, next];
}

/**
 * Pick one item of a list with a seed.
 * @template T
 * @param {readonly T[]} list
 * @param {number} seed
 * @returns {T}
 */
export const pickSeeded = (list, seed) => list[Math.floor(nextRandom(seed >>> 0)[0] * list.length) % list.length];
