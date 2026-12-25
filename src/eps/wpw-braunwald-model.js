// Simple three-step accessory pathway localization (the teaching algorithm of
// Braunwald's Heart Disease, chapter on pre-excitation), checked against the
// derivation study it simplifies: Fitzpatrick AP et al., J Am Coll Cardiol
// 1994;23:107-16 (doi:10.1016/0735-1097(94)90508-8) and Arruda 1998.
//   1. Delta wave in V1: positive = left side, negative or isoelectric = right side or septum.
//   2. Precordial transition to upright: V2 = septal, V3 or later = free wall
//      (Fitzpatrick: V3-V4 is a grey zone). With a positive V1 the transition is
//      already at V1, so lead I / aVL replaces this step (Arruda step 1).
//   3. Inferior delta waves: negative = posterior (inferior), positive =
//      anterior (superior), isoelectric = mid.
// Pure logic: no DOM. Sites are the atlas sites of wpw-loc-model.js.

export const BW_STEPS = Object.freeze(['v1', 'transition', 'lateral', 'inferior']);

export const BW_OPTIONS = Object.freeze({
  v1: Object.freeze(['pos', 'negIso']),
  transition: Object.freeze(['v2', 'v3', 'v4plus']),
  lateral: Object.freeze(['negIso', 'pos']),
  inferior: Object.freeze(['neg', 'iso', 'pos'])
});

// Candidate sites, the first one is the best single answer.
const TABLE = Object.freeze({
  'right:septal:neg': ['posteroseptalTricuspid', 'posteroseptalEpi'],
  'right:septal:iso': ['midseptal', 'posteroseptalMitral'],
  'right:septal:pos': ['anteroseptal'],
  'right:free:neg': ['rightPosterior'],
  'right:free:iso': ['rightLateral'],
  'right:free:pos': ['rightAnterior'],
  'left:free:neg': ['leftPosterior'],
  'left:free:iso': ['leftLateral', 'leftPosterior'],
  'left:free:pos': ['leftLateral'],
  'left:septal:neg': ['posteroseptalMitral', 'posteroseptalEpi'],
  'left:septal:iso': ['posteroseptalMitral'],
  // The anterior mitral annulus (10-12-2 o'clock) is fibrous: no Kent bundle there.
  'left:septal:pos': []
});

/** Which input the algorithm reads after `v1`: transition on the right, lead I / aVL on the left. */
export function wallInput(v1) {
  if (v1 === 'pos') return 'lateral';
  if (v1 === 'negIso') return 'transition';
  return null;
}

/**
 * Walks the three steps with the inputs chosen so far.
 * Returns { side, wall, level, sites, site, next, flags, path }.
 * `next` names the input still needed; `flags` lists caveats to show.
 */
export function braunwald(sel = {}) {
  const path = [];
  const flags = [];
  const out = (extra) => ({ side: null, wall: null, level: null, sites: [], site: null, next: null, flags, path, ...extra });
  if (!BW_OPTIONS.v1.includes(sel.v1)) return out({ next: 'v1' });
  const side = sel.v1 === 'pos' ? 'left' : 'right';
  path.push({ input: 'v1', option: sel.v1, means: side });
  const input = wallInput(sel.v1);
  const value = sel[input];
  if (!BW_OPTIONS[input].includes(value)) return out({ side, next: input });
  const wall = input === 'transition' ? (value === 'v2' ? 'septal' : 'free') : (value === 'negIso' ? 'free' : 'septal');
  path.push({ input, option: value, means: wall });
  if (input === 'transition' && value === 'v3') flags.push('greyZone');
  if (!BW_OPTIONS.inferior.includes(sel.inferior)) return out({ side, wall, next: 'inferior' });
  const level = sel.inferior === 'neg' ? 'posterior' : sel.inferior === 'pos' ? 'anterior' : 'mid';
  path.push({ input: 'inferior', option: sel.inferior, means: level });
  const sites = TABLE[`${side}:${wall}:${sel.inferior}`];
  if (sites.includes('posteroseptalEpi')) flags.push('epicardial');
  if (side === 'right' && wall === 'septal' && level === 'mid') flags.push('midOrMitral');
  if (side === 'left' && wall === 'septal' && level === 'anterior') flags.push('fibrous');
  if (side === 'left' && wall === 'septal') flags.push('leftSeptalV1');
  return out({ side, wall, level, sites: [...sites], site: sites[0] || null });
}

/** Typical inputs of each atlas site, for the quiz and the "load" buttons. */
export const BW_EXAMPLES = Object.freeze({
  leftLateral: Object.freeze({ v1: 'pos', lateral: 'negIso', inferior: 'pos' }),
  leftPosterior: Object.freeze({ v1: 'pos', lateral: 'negIso', inferior: 'neg' }),
  posteroseptalMitral: Object.freeze({ v1: 'pos', lateral: 'pos', inferior: 'neg' }),
  posteroseptalTricuspid: Object.freeze({ v1: 'negIso', transition: 'v2', inferior: 'neg' }),
  midseptal: Object.freeze({ v1: 'negIso', transition: 'v2', inferior: 'iso' }),
  anteroseptal: Object.freeze({ v1: 'negIso', transition: 'v2', inferior: 'pos' }),
  rightAnterior: Object.freeze({ v1: 'negIso', transition: 'v4plus', inferior: 'pos' }),
  rightLateral: Object.freeze({ v1: 'negIso', transition: 'v4plus', inferior: 'iso' }),
  rightPosterior: Object.freeze({ v1: 'negIso', transition: 'v4plus', inferior: 'neg' })
});
export const BW_QUIZ_SITES = Object.freeze(Object.keys(BW_EXAMPLES));

/** Picks a quiz site different from `previous`; `rand` returns [0, 1). */
export function nextQuizSite(previous = null, rand = Math.random) {
  const pool = BW_QUIZ_SITES.filter((id) => id !== previous);
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))];
}

/** Judges a quiz answer: exact (first candidate), acceptable (other candidate) or wrong. */
export function judgeQuiz(site, answer) {
  const result = braunwald(BW_EXAMPLES[site]);
  if (answer === site) return 'exact';
  return result.sites.includes(answer) ? 'acceptable' : 'wrong';
}

/*
 * Schematic complex of every lead drawn in the ECG preview.
 * Each lead gets { delta, main } or null (not yet known):
 * delta: 'pos' | 'steep' | 'neg' | 'deepNeg' | 'iso'; main: 'R' | 'RS' | 'S'.
 */
export const PRECORDIAL = Object.freeze(['v1', 'v2', 'v3', 'v4', 'v5', 'v6']);
export const LIMB = Object.freeze(['i', 'avl', 'ii', 'iii', 'avf']);
const TRANSITION_INDEX = Object.freeze({ v2: 1, v3: 2, v4plus: 3 });

export function previewLeads(sel = {}) {
  const leads = Object.fromEntries([...PRECORDIAL, ...LIMB].map((id) => [id, null]));
  const left = sel.v1 === 'pos';
  if (sel.v1) leads.v1 = left ? { delta: 'pos', main: 'R' } : { delta: 'neg', main: 'S' };
  const t = left ? 0 : TRANSITION_INDEX[sel.transition];
  if (t !== undefined) {
    PRECORDIAL.forEach((id, k) => {
      if (k === 0) return;
      leads[id] = k < t ? { delta: 'iso', main: 'S' } : k === t ? { delta: 'pos', main: 'RS' } : { delta: 'pos', main: 'R' };
    });
  }
  // Right side and septum: the wave front runs toward the left, so I and aVL stay positive.
  if (sel.v1 === 'negIso') {
    leads.i = { delta: 'pos', main: 'R' };
    leads.avl = { delta: 'pos', main: 'RS' };
  }
  if (left && sel.lateral) {
    const neg = sel.lateral === 'negIso';
    leads.i = neg ? { delta: 'iso', main: 'RS' } : { delta: 'pos', main: 'R' };
    leads.avl = neg ? { delta: 'neg', main: 'S' } : { delta: 'pos', main: 'RS' };
  }
  if (sel.inferior) {
    const shape = sel.inferior === 'neg' ? { delta: 'deepNeg', main: 'S' }
      : sel.inferior === 'pos' ? { delta: 'steep', main: 'R' } : { delta: 'iso', main: 'RS' };
    for (const id of ['ii', 'iii', 'avf']) leads[id] = { ...shape };
  }
  return leads;
}
