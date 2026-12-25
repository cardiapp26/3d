// Pure scoring for hidden-lesion angiography cases. No DOM, no storage.
// Point weights are designed teaching values, not a published scoring system.

import { STANDARD_ANGIO_VIEWS } from '../angio-data.js';
import { GRADE_BUCKETS, CASE_SYSTEMS, SIGNIFICANT_PCT } from './angio-case-data.js';

/** Two C-arm positions count as different views when their beams differ by more than this. */
export const DISTINCT_VIEW_DEG = 15;
/** A system counts as adequately imaged with at least this many distinct views. */
export const MIN_VIEWS_PER_SYSTEM = 2;

export const POINTS = Object.freeze({
  lesionFound: 2,
  gradeWithinOneBucket: 1,
  bestViewUsed: 1,
  systemImaged: 1,
  normalStudyCorrect: 3,
  falsePositive: -1
});

const DEG = Math.PI / 180;

/**
 * Unit beam direction of a C-arm position (alpha: LAO + / RAO -, beta: CRA + / CAU -).
 * @param {number} alpha
 * @param {number} beta
 * @returns {number[]}
 */
function beamDirection(alpha, beta) {
  const a = alpha * DEG;
  const b = beta * DEG;
  return [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)];
}

/**
 * Angle in degrees between two C-arm positions.
 * @param {{alpha:number, beta:number}} p
 * @param {{alpha:number, beta:number}} q
 * @returns {number}
 */
export function viewSeparationDeg(p, q) {
  const u = beamDirection(p.alpha, p.beta);
  const v = beamDirection(q.alpha, q.beta);
  const dot = Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]));
  return Math.acos(dot) / DEG;
}

/**
 * Adds a view to the log unless the same system already has a view within DISTINCT_VIEW_DEG.
 * @param {ReadonlyArray<{system:string, alpha:number, beta:number}>} log
 * @param {{system:string, alpha:number, beta:number}} view
 * @returns {ReadonlyArray<object>} the same log when nothing changed, otherwise a new frozen log
 */
export function addViewToLog(log, view) {
  if (!CASE_SYSTEMS.includes(view.system)) return log;
  const near = log.some(item => item.system === view.system && viewSeparationDeg(item, view) <= DISTINCT_VIEW_DEG);
  if (near) return log;
  const entry = Object.freeze({ system: view.system, alpha: Math.round(view.alpha), beta: Math.round(view.beta) });
  return Object.freeze([...log, entry]);
}

/**
 * Number of distinct views per case system.
 * @param {ReadonlyArray<{system:string}>} log
 * @returns {Record<string, number>}
 */
export function countViewsBySystem(log) {
  return Object.fromEntries(CASE_SYSTEMS.map(sys => [sys, log.filter(item => item.system === sys).length]));
}

/**
 * Index of the grade bucket nearest to a percent stenosis; a tie goes to the higher bucket.
 * @param {number} pct
 * @returns {number}
 */
export function nearestBucketIndex(pct) {
  let best = 0;
  GRADE_BUCKETS.forEach((bucket, i) => {
    if (Math.abs(bucket - pct) <= Math.abs(GRADE_BUCKETS[best] - pct)) best = i;
  });
  return best;
}

function bestViewUsed(lesion, log) {
  const view = STANDARD_ANGIO_VIEWS.find(v => v.id === lesion.bestViewId);
  if (!view) return false;
  return log.some(item => item.system === view.system && viewSeparationDeg(item, view) <= DISTINCT_VIEW_DEG);
}

function scoreLesion(lesion, finding, log) {
  const trueBucket = GRADE_BUCKETS[nearestBucketIndex(lesion.pct)];
  const gradeDelta = finding ? Math.abs(GRADE_BUCKETS.indexOf(finding.grade) - nearestBucketIndex(lesion.pct)) : null;
  return Object.freeze({
    lesionId: lesion.id,
    vesselId: lesion.vesselId,
    significant: lesion.significant,
    found: Boolean(finding),
    missed: !finding && lesion.significant,
    // A mild lesion reported as significant counts against the learner like a false positive.
    overcalled: Boolean(finding) && !lesion.significant && finding.grade >= SIGNIFICANT_PCT,
    reportedGrade: finding ? finding.grade : null,
    trueBucket,
    gradeOk: finding ? GRADE_BUCKETS.includes(finding.grade) && gradeDelta <= 1 : false,
    bestViewUsed: bestViewUsed(lesion, log)
  });
}

function lesionPoints(item) {
  // Grade and best-view points count only for a significant lesion the learner found.
  if (!item.significant || !item.found) return 0;
  return POINTS.lesionFound
    + (item.gradeOk ? POINTS.gradeWithinOneBucket : 0)
    + (item.bestViewUsed ? POINTS.bestViewUsed : 0);
}

const LESION_MAX = POINTS.lesionFound + POINTS.gradeWithinOneBucket + POINTS.bestViewUsed;

/**
 * Scores a submitted case.
 * @param {ReadonlyArray<object>} lesions resolved case lesions (with `significant`)
 * @param {{ noSignificantLesion: boolean, findings: ReadonlyArray<{vesselId:string, grade:number}> }} submission
 * @param {ReadonlyArray<{system:string, alpha:number, beta:number}>} viewLog
 * @returns {object} frozen result: lesions, falsePositives, systems, points, maxPoints, percent
 */
export function scoreCase(lesions, submission, viewLog) {
  const findings = submission.noSignificantLesion ? [] : [...(submission.findings || [])];
  const used = new Set();
  const lesionResults = lesions.map(lesion => {
    const index = findings.findIndex((f, i) => !used.has(i) && f.vesselId === lesion.vesselId);
    if (index >= 0) used.add(index);
    return scoreLesion(lesion, index >= 0 ? findings[index] : null, viewLog);
  });
  // A bifurcation lesion also narrows its side-branch ostium (drawn by the renderer): reporting
  // that branch is a true observation, not a false positive, and earns no extra points.
  const sideBranches = new Set(lesions.map(l => l.sideBranch && l.sideBranch.vesselId).filter(Boolean));
  findings.forEach((f, i) => { if (!used.has(i) && sideBranches.has(f.vesselId)) used.add(i); });
  const falsePositives = Object.freeze(findings.filter((_, i) => !used.has(i)).map(f => Object.freeze({ ...f })));
  const counts = countViewsBySystem(viewLog);
  const systems = Object.freeze(Object.fromEntries(CASE_SYSTEMS.map(sys =>
    [sys, Object.freeze({ views: counts[sys], adequate: counts[sys] >= MIN_VIEWS_PER_SYSTEM })])));

  const significantCount = lesionResults.filter(l => l.significant).length;
  const normalStudy = significantCount === 0;
  const overcalls = lesionResults.filter(l => l.overcalled).length;
  const errors = falsePositives.length + overcalls;
  const normalStudyCorrect = normalStudy ? errors === 0 : null;
  const systemPoints = CASE_SYSTEMS.filter(sys => systems[sys].adequate).length * POINTS.systemImaged;
  const earned = lesionResults.reduce((sum, l) => sum + lesionPoints(l), 0)
    + (normalStudyCorrect ? POINTS.normalStudyCorrect : 0)
    + systemPoints
    + errors * POINTS.falsePositive;
  const maxPoints = significantCount * LESION_MAX + (normalStudy ? POINTS.normalStudyCorrect : 0)
    + CASE_SYSTEMS.length * POINTS.systemImaged;
  const points = Math.max(0, earned);
  return Object.freeze({
    lesions: Object.freeze(lesionResults),
    falsePositives,
    systems,
    normalStudy,
    normalStudyCorrect,
    points,
    maxPoints,
    percent: Math.round((points / maxPoints) * 100)
  });
}
