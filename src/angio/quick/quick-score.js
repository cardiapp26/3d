// Scoring of one quiz round. Pure, no DOM. Reuses the case-mode rules (angio-case-score.js,
// angio-case-data.js): grade buckets, "within one bucket", the 70 % significance threshold, a
// mild lesion reported as significant counts as an overcall, an unmatched finding is a false
// positive, and a side-branch narrowing of a bifurcation lesion is a neutral observation.

import { nearestBucketIndex } from '../cases/angio-case-score.js';
import { GRADE_BUCKETS, SIGNIFICANT_PCT } from './quick-data.js';

/** Round values: designed teaching weights. */
export const ROUND_VALUE = Object.freeze({ correct: 1, partly: 0.5, wrong: 0 });
export const VERDICTS = Object.freeze(['correct', 'partly', 'wrong']);

/**
 * @typedef {{vesselId:string, grade:number}} Finding
 * @typedef {{answeredNone:boolean, findings:ReadonlyArray<Finding>}} Answer
 */

/** Is a grade value one of the answer buckets? */
export const isGrade = g => GRADE_BUCKETS.includes(g);

function matchLesion(lesion, findings, used) {
  const index = findings.findIndex((f, i) => !used.has(i) && f.vesselId === lesion.vesselId);
  if (index >= 0) used.add(index);
  return index >= 0 ? findings[index] : null;
}

/**
 * Scores an answer against a round.
 * @param {{lesions:ReadonlyArray<{id:string, vesselId:string, pct:number, type:string}>,
 *   rendererLesions?:ReadonlyArray<{sideBranch?:{vesselId:string}}>}} round
 * @param {Answer} answer
 * @returns {Readonly<{verdict:'correct'|'partly'|'wrong', value:number, lesions:object[], falsePositives:Finding[],
 *   overcalls:number, significantCount:number, foundCount:number}>}
 */
export function scoreRound(round, answer) {
  const findings = answer.answeredNone ? [] : answer.findings.filter(f => f && isGrade(f.grade));
  const used = new Set();
  const lesions = round.lesions.map((lesion, i) => {
    const finding = matchLesion(lesion, findings, used);
    const significant = lesion.pct >= SIGNIFICANT_PCT;
    const gradeDelta = finding ? Math.abs(GRADE_BUCKETS.indexOf(finding.grade) - nearestBucketIndex(lesion.pct)) : null;
    return Object.freeze({
      lesionId: lesion.id, vesselId: lesion.vesselId, significant, pct: lesion.pct, index: i,
      found: Boolean(finding), reportedGrade: finding ? finding.grade : null,
      gradeOk: finding ? gradeDelta <= 1 : false,
      overcalled: Boolean(finding) && !significant && finding.grade >= SIGNIFICANT_PCT
    });
  });
  const sides = new Set((round.rendererLesions || []).map(l => l.sideBranch && l.sideBranch.vesselId).filter(Boolean));
  findings.forEach((f, i) => { if (!used.has(i) && sides.has(f.vesselId)) used.add(i); });
  const falsePositives = findings.filter((_, i) => !used.has(i)).map(f => Object.freeze({ ...f }));
  const overcalls = lesions.filter(l => l.overcalled).length;
  const significant = lesions.filter(l => l.significant);
  const found = significant.filter(l => l.found);
  const clean = falsePositives.length + overcalls === 0;
  let verdict = 'wrong';
  if (!significant.length) verdict = clean ? 'correct' : 'wrong';
  else if (found.length === significant.length && found.every(l => l.gradeOk) && clean) verdict = 'correct';
  else if (found.length > 0) verdict = 'partly';
  return Object.freeze({
    verdict, value: ROUND_VALUE[verdict], lesions: Object.freeze(lesions), falsePositives: Object.freeze(falsePositives),
    overcalls, significantCount: significant.length, foundCount: found.length
  });
}
