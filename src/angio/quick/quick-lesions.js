// Sampling of the lesions of a round by level. Pure, no DOM, seeded (an rng from virtual-rng.js).
// Grades come from the case-mode bucket set; only lesion types the renderer draws are used.

import { makeLesion, pointAtFraction, SIDE_BRANCH_REACH, sideBranchNear } from '../virtual/virtual-lesions.js';
import { distance3D } from '../angio-data.js';
import { LEVELS, MILD_GRADES, POSITION_RANGE, SECOND_SIGNIFICANT_SHARE, GRADE_BUCKETS } from './quick-data.js';

const FRACTION_STEP = 0.02;

/** Grade of a significant or mild lesion. */
function sampleGrade(rng, level, significant) {
  if (!significant) return MILD_GRADES[rng.int(0, MILD_GRADES.length - 1)];
  const grade = Number(rng.pick(LEVELS[level].significantGrades));
  return GRADE_BUCKETS.includes(grade) ? grade : 75;
}

/** Position along `main` where the child `branch` leaves (nearest control fraction), or null if too far. */
function branchFraction(main, branch) {
  let best = null;
  for (let f = 0.1; f <= 0.9 + 1e-9; f += FRACTION_STEP) {
    const d = distance3D(pointAtFraction(main, f), branch.points[0]);
    if (!best || d < best.d) best = { d, f };
  }
  return best && best.d <= SIDE_BRANCH_REACH * 0.8 ? best.f : null;
}

/** Candidate bifurcation sites on the answerable vessels: {vessel, posFraction}. */
function bifurcationSites(vessels, candidates) {
  const sites = [];
  for (const main of candidates) {
    for (const child of vessels) {
      if (child.parent !== main.id || child.points.length < 2) continue;
      const f = branchFraction(main, child);
      if (f !== null && sideBranchNear(vessels, main.id, f)) sites.push({ vessel: main, posFraction: f });
    }
  }
  return sites;
}

const pickOf = (rng, list) => list[Math.min(list.length - 1, Math.floor(rng.next() * list.length))];

/**
 * One lesion on a free vessel.
 * @param {ReturnType<import('../virtual/virtual-rng.js').createRng>} rng
 * @param {{level:string, vessels:ReadonlyArray<object>, candidates:ReadonlyArray<object>, significant:boolean}} spec
 * @returns {object|null} placed lesion (eccentric lesions get their severe view later), or null without a free vessel
 */
export function sampleLesion(rng, { level, vessels, candidates, significant }) {
  if (!candidates.length) return null;
  const pct = sampleGrade(rng, level, significant);
  const type = pct === 100 || !significant ? 'concentric' : rng.pick(LEVELS[level].types);
  if (type === 'bifurcation') {
    const sites = bifurcationSites(vessels, candidates);
    if (sites.length) {
      const site = pickOf(rng, sites);
      return makeLesion({ vesselId: site.vessel.id, posFraction: site.posFraction, pct, type });
    }
  }
  const vessel = pickOf(rng, candidates);
  const posFraction = rng.range(POSITION_RANGE[0], POSITION_RANGE[1]);
  return makeLesion({ vesselId: vessel.id, posFraction, pct, type: type === 'bifurcation' ? 'concentric' : type });
}

/**
 * Lesions of a round of a kind.
 * @param {ReturnType<import('../virtual/virtual-rng.js').createRng>} rng
 * @param {{level:string, tree:object, system:string, kind:'normal'|'mild'|'lesion'}} spec
 * @returns {object[]} 0 to 2 lesions, one per vessel, none on another lesion's side branch
 */
export function sampleLesions(rng, { level, tree, system, kind }) {
  if (kind === 'normal') return [];
  const vessels = tree.both;
  const answerable = tree[system].filter(v => LEVELS[level].segmentIds.includes(v.id) && v.points.length >= 2);
  const first = sampleLesion(rng, { level, vessels, candidates: answerable, significant: kind === 'lesion' });
  if (!first) return [];
  const lesions = [first];
  const wantsSecond = kind === 'lesion' && Number(rng.pick(LEVELS[level].lesionCount)) === 2;
  if (!wantsSecond) return lesions;
  const side = sideBranchNear(vessels, first.vesselId, first.posFraction);
  const free = answerable.filter(v => v.id !== first.vesselId && (first.type !== 'bifurcation' || !side || v.id !== side.id));
  const second = sampleLesion(rng, { level, vessels, candidates: free, significant: rng.chance(SECOND_SIGNIFICANT_SHARE) });
  if (!second) return lesions;
  // The renderer draws one lesion per vessel: a bifurcation lesion must not hide the first lesion in its side branch.
  const sb = second.type === 'bifurcation' ? sideBranchNear(vessels, second.vesselId, second.posFraction) : null;
  return [...lesions, sb && sb.id === first.vesselId ? makeLesion({ ...second, type: 'concentric' }) : second];
}
