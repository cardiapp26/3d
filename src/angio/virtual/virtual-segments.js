// Segment table of a coronary tree for the lesion picker: grouped RCA / LM / LAD / LCx, sorted by
// AHA number. Pure, no DOM.

/** Group order and labels of the picker. */
export const SEGMENT_GROUPS = Object.freeze([
  Object.freeze({ id: 'rca', tr: 'RCA', en: 'RCA' }),
  Object.freeze({ id: 'lm', tr: 'Sol ana koroner', en: 'Left main' }),
  Object.freeze({ id: 'lad', tr: 'LAD sistemi', en: 'LAD system' }),
  Object.freeze({ id: 'lcx', tr: 'Sirkumfleks sistemi', en: 'Circumflex system' })
]);

/** Segments drawn when "main vessels only" is on. */
export const MAIN_VESSEL_IDS = Object.freeze(new Set(['LMCA', 'pLAD', 'mLAD', 'dLAD', 'D1', 'D2', 'RI', 'pLCx', 'dLCx', 'OM1', 'OM2', 'pRCA', 'mRCA', 'dRCA', 'AM', 'PDA', 'PLB']));

const groupOf = v => (v.id === 'LMCA' ? 'lm' : v.territory || (/RCA|Conus|AM|SNA|AVNA|PDA|PLB|RV/.test(v.id) ? 'rca' : /LCx|OM/.test(v.id) ? 'lcx' : 'lad'));

/**
 * Picker groups of a list of vessels (one entry per segment id).
 * @param {ReadonlyArray<object>} vessels
 * @returns {{id:string, tr:string, en:string, segments:{id:string, aha:number, nameTr:string, nameEn:string}[]}[]}
 */
export function segmentGroups(vessels) {
  return SEGMENT_GROUPS.map(g => ({
    ...g,
    segments: vessels
      .filter(v => groupOf(v) === g.id)
      .map(v => ({ id: v.id, aha: v.ahaSegment, nameTr: v.nameTr, nameEn: v.nameEn }))
      .sort((a, b) => a.aha - b.aha)
  })).filter(g => g.segments.length);
}

const mainCache = new WeakMap();

/**
 * The same trees with only the main vessels (identity is cached per source tree for the renderer memo).
 * @param {{left:object[], right:object[], both:object[]}} trees
 * @returns {{left:object[], right:object[], both:object[]}}
 */
export function mainVesselTrees(trees) {
  if (!mainCache.has(trees)) {
    const keep = list => Object.freeze(list.filter(v => MAIN_VESSEL_IDS.has(v.id)));
    mainCache.set(trees, Object.freeze({ ...trees, left: keep(trees.left), right: keep(trees.right), both: keep(trees.both), extras: Object.freeze([]) }));
  }
  return mainCache.get(trees);
}
