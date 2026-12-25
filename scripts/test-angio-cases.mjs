// Unit tests: hidden-lesion angiography case data, scoring and progress storage.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CORONARY_VESSEL_TREES, STANDARD_ANGIO_VIEWS } from '../src/angio/angio-data.js';
import { computeVesselForeshortening } from '../src/angio/fluoroscopy-sim.js';
import {
  ANGIO_CASES, ANGIO_CASE_SUMMARIES, CASE_LESION_CATALOG, CASE_SEGMENTS, GRADE_BUCKETS, SIGNIFICANT_PCT,
  DIFFICULTIES, getCaseById, resolveCaseLesions, pickRandomCaseId, segmentOfVessel
} from '../src/angio/cases/angio-case-data.js';
import {
  scoreCase, addViewToLog, countViewsBySystem, viewSeparationDeg, nearestBucketIndex, DISTINCT_VIEW_DEG
} from '../src/angio/cases/angio-case-score.js';
import { loadCaseProgress, recordCaseResult, CASE_PROGRESS_KEY } from '../src/angio/cases/angio-case-store.js';

const vesselOf = (system, id) => CORONARY_VESSEL_TREES[system].find(v => v.id === id);
const view = id => STANDARD_ANGIO_VIEWS.find(v => v.id === id);

// 1. Case catalog
const ids = ANGIO_CASES.map(c => c.id);
assert.equal(new Set(ids).size, ids.length, 'case ids are unique');
assert.ok(ids.every(id => /^ca-\d{3}$/.test(id)), 'case ids look like ca-001');
assert.ok(ANGIO_CASES.length >= 12 && ANGIO_CASES.length <= 15, '12 to 15 cases');
assert.ok(ANGIO_CASES.every(c => DIFFICULTIES.includes(c.difficulty)), 'known difficulty');
assert.ok(DIFFICULTIES.every(d => ANGIO_CASES.some(c => c.difficulty === d)), 'every difficulty used');
assert.deepEqual(ANGIO_CASE_SUMMARIES, ANGIO_CASES.map(({ id, difficulty }) => ({ id, difficulty })), 'summaries match cases');
assert.ok(ANGIO_CASE_SUMMARIES.every(s => Object.keys(s).join() === 'id,difficulty'), 'summaries hold id and difficulty only');
assert.ok(Object.isFrozen(ANGIO_CASE_SUMMARIES) && ANGIO_CASE_SUMMARIES.every(Object.isFrozen), 'summaries frozen');

const lesionIds = CASE_LESION_CATALOG.map(l => l.id);
assert.equal(new Set(lesionIds).size, lesionIds.length, 'lesion ids are unique');
for (const lesion of CASE_LESION_CATALOG) {
  assert.ok(vesselOf(lesion.system, lesion.vesselId), `${lesion.id}: vessel exists in its system`);
  assert.ok(segmentOfVessel(lesion.vesselId), `${lesion.id}: vessel is a reportable segment`);
  assert.equal(view(lesion.bestViewId)?.system, lesion.system, `${lesion.id}: best view exists in the same system`);
  if (lesion.avoidViewId) assert.equal(view(lesion.avoidViewId)?.system, lesion.system, `${lesion.id}: avoid view exists`);
  assert.ok(lesion.pct > 0 && lesion.pct <= 100 && lesion.posFraction > 0 && lesion.posFraction < 1, `${lesion.id}: pct and position`);
  assert.ok(lesion.nameTr && lesion.nameEn && lesion.descTr && lesion.descEn, `${lesion.id}: bilingual text`);
  assert.equal(lesion.significant, lesion.pct >= SIGNIFICANT_PCT, `${lesion.id}: significance flag`);
  // Designed gap: no case lesion in the ambiguous 40-69 % band.
  assert.ok(lesion.pct < 40 || lesion.pct >= SIGNIFICANT_PCT, `${lesion.id}: not in the ambiguous band`);
  if (lesion.pct >= 100) {
    const children = CORONARY_VESSEL_TREES[lesion.system].filter(v => v.parent === lesion.vesselId);
    assert.equal(children.length, 0, `${lesion.id}: total occlusion only on a vessel without drawn branches`);
  }
}
// Case-only lesions: best view not severely foreshortened in the project's own projection metric.
for (const lesion of CASE_LESION_CATALOG.filter(l => l.id.startsWith('case_'))) {
  const best = view(lesion.bestViewId);
  const bestEl = computeVesselForeshortening(lesion.system, best.alpha, best.beta)[lesion.vesselId].elongation;
  assert.ok(bestEl >= 0.7, `${lesion.id}: best view elongation ${bestEl}`);
  if (lesion.avoidViewId) {
    const avoid = view(lesion.avoidViewId);
    const avoidEl = computeVesselForeshortening(lesion.system, avoid.alpha, avoid.beta)[lesion.vesselId].elongation;
    assert.ok(avoidEl < bestEl, `${lesion.id}: avoid view shorter than best view`);
  }
}

for (const c of ANGIO_CASES) {
  const lesions = resolveCaseLesions(c);
  assert.equal(lesions.length, c.lesionIds.length, `${c.id}: every lesion id resolves`);
  // Renderer limit: one narrowing per vessel, counting the side-branch narrowing of a bifurcation lesion.
  const vessels = lesions.flatMap(l => [l.vesselId, l.sideBranch?.vesselId]).filter(Boolean);
  assert.equal(new Set(vessels).size, vessels.length, `${c.id}: at most one narrowing per vessel (renderer limit)`);
}
const significantCount = c => resolveCaseLesions(c).filter(l => l.significant).length;
assert.ok(ANGIO_CASES.filter(c => significantCount(c) === 0).length >= 2, 'at least two no-significant-lesion cases');
assert.ok(ANGIO_CASES.filter(c => c.lesionIds.length === 0).length >= 1, 'at least one completely normal case');
assert.ok(ANGIO_CASES.filter(c => c.lesionIds.length >= 2).length >= 3, 'at least three multi-lesion cases');
for (const sys of ['left', 'right']) {
  assert.ok(ANGIO_CASES.some(c => resolveCaseLesions(c).some(l => l.system === sys && l.significant)), `${sys} system covered`);
}

// Segments map to existing vessels and their stored AHA numbers.
for (const seg of CASE_SEGMENTS) {
  const vessel = vesselOf(seg.system, seg.vesselId);
  assert.ok(vessel, `segment ${seg.aha} vessel exists`);
  assert.equal(vessel.ahaSegment, seg.aha, `segment ${seg.vesselId} AHA number matches angio-data`);
}
assert.equal(new Set(CASE_SEGMENTS.map(s => s.aha)).size, CASE_SEGMENTS.length, 'segment numbers unique');
assert.deepEqual(GRADE_BUCKETS, [25, 50, 75, 90, 99, 100]);
assert.equal(getCaseById('ca-003').id, 'ca-003');
assert.equal(getCaseById('ca-999'), null);
assert.equal(pickRandomCaseId(() => 0), 'ca-001');
assert.equal(pickRandomCaseId(() => 0.9999), ANGIO_CASES.at(-1).id);
assert.notEqual(pickRandomCaseId(() => 0, 'ca-001'), 'ca-001', 'random avoids the current case');

// No em dash anywhere in the new sources.
for (const file of ['angio-case-data.js', 'angio-case-score.js', 'angio-case-store.js', 'angio-case-view.js', 'angio-case-mode.js', 'angio-case.css']) {
  const text = readFileSync(new URL(`../src/angio/cases/${file}`, import.meta.url), 'utf8');
  assert.ok(!text.includes('\u2014'), `${file} has no em dash`);
}

// 2. Views
assert.equal(Math.round(viewSeparationDeg({ alpha: 0, beta: 0 }, { alpha: 30, beta: 0 })), 30);
assert.equal(Math.round(viewSeparationDeg({ alpha: 0, beta: 0 }, { alpha: 0, beta: -30 })), 30);
let log = Object.freeze([]);
log = addViewToLog(log, { system: 'left', alpha: 45, beta: -35 });
const same = addViewToLog(log, { system: 'left', alpha: 50, beta: -30 });
assert.equal(same, log, 'a view within 15 degrees is not new');
log = addViewToLog(log, { system: 'left', alpha: -30, beta: 30 });
log = addViewToLog(log, { system: 'right', alpha: 45, beta: 0 });
log = addViewToLog(log, { system: 'both', alpha: 0, beta: 0 });
assert.deepEqual(countViewsBySystem(log), { left: 2, right: 1 });
assert.ok(Object.isFrozen(log), 'view log is frozen');
assert.ok(DISTINCT_VIEW_DEG === 15);

// 3. Buckets
assert.equal(GRADE_BUCKETS[nearestBucketIndex(85)], 90);
assert.equal(GRADE_BUCKETS[nearestBucketIndex(80)], 75);
assert.equal(GRADE_BUCKETS[nearestBucketIndex(30)], 25);
assert.equal(GRADE_BUCKETS[nearestBucketIndex(100)], 100);

// 4. Scoring
const fullViews = [
  { system: 'left', alpha: -30, beta: 30 }, { system: 'left', alpha: 45, beta: -35 },
  { system: 'right', alpha: 45, beta: 0 }, { system: 'right', alpha: -30, beta: 0 }
];
const ca001 = resolveCaseLesions(getCaseById('ca-001')); // pLAD 85 %, best RAO cranial
const perfect = scoreCase(ca001, { noSignificantLesion: false, findings: [{ vesselId: 'pLAD', grade: 90 }] }, fullViews);
assert.equal(perfect.percent, 100, 'perfect answer scores 100');
assert.equal(perfect.lesions[0].found && perfect.lesions[0].gradeOk && perfect.lesions[0].bestViewUsed, true);
assert.ok(Object.isFrozen(perfect) && Object.isFrozen(perfect.lesions));

const offGrade = scoreCase(ca001, { findings: [{ vesselId: 'pLAD', grade: 50 }] }, fullViews);
assert.equal(offGrade.lesions[0].gradeOk, false, '50 vs true 90 is two buckets off');
assert.equal(scoreCase(ca001, { findings: [{ vesselId: 'pLAD', grade: 99 }] }, fullViews).lesions[0].gradeOk, true, 'one bucket off is accepted');

const missed = scoreCase(ca001, { noSignificantLesion: true, findings: [] }, fullViews);
assert.equal(missed.lesions[0].missed, true);
assert.equal(missed.points, 2, 'only the two systems-imaged points');

const wrongSeg = scoreCase(ca001, { findings: [{ vesselId: 'mLAD', grade: 90 }] }, fullViews);
assert.equal(wrongSeg.lesions[0].missed, true);
assert.equal(wrongSeg.falsePositives.length, 1);
assert.equal(wrongSeg.falsePositives[0].vesselId, 'mLAD');

const fewViews = scoreCase(ca001, { findings: [{ vesselId: 'pLAD', grade: 90 }] }, [{ system: 'left', alpha: 0, beta: 0 }]);
assert.deepEqual(fewViews.systems, { left: { views: 1, adequate: false }, right: { views: 0, adequate: false } });
assert.equal(fewViews.lesions[0].bestViewUsed, false);

const normal = resolveCaseLesions(getCaseById('ca-003'));
assert.equal(scoreCase(normal, { noSignificantLesion: true }, fullViews).percent, 100, 'normal study declared normal');
const normalFp = scoreCase(normal, { findings: [{ vesselId: 'mRCA', grade: 75 }] }, fullViews);
assert.equal(normalFp.normalStudyCorrect, false);
assert.ok(normalFp.percent < 100);

const mild = resolveCaseLesions(getCaseById('ca-006')); // mild mid LAD
assert.equal(scoreCase(mild, { noSignificantLesion: true }, fullViews).percent, 100, 'mild lesion need not be reported');
const mildReported = scoreCase(mild, { findings: [{ vesselId: 'mLAD', grade: 25 }] }, fullViews);
assert.equal(mildReported.normalStudyCorrect, true, 'reporting a mild lesion as mild is fine');
const mildOvercall = scoreCase(mild, { findings: [{ vesselId: 'mLAD', grade: 75 }] }, fullViews);
assert.equal(mildOvercall.lesions[0].overcalled, true);
assert.equal(mildOvercall.normalStudyCorrect, false);

const multi = resolveCaseLesions(getCaseById('ca-011'));
const partial = scoreCase(multi, { findings: [{ vesselId: 'mLAD', grade: 75 }, { vesselId: 'mRCA', grade: 90 }, { vesselId: 'D1', grade: 50 }] }, fullViews);
assert.deepEqual(partial.lesions.map(l => l.found), [true, false, true]);
assert.equal(partial.falsePositives.length, 1);
assert.ok(partial.percent > 0 && partial.percent < 100);
// The Medina 0,1,1 lesion also narrows the D2 ostium: reporting D2 is not a false positive.
const sideBranchReport = scoreCase(multi, { findings: [{ vesselId: 'mLAD', grade: 75 }, { vesselId: 'D2', grade: 75 }] }, fullViews);
assert.equal(sideBranchReport.falsePositives.length, 0, 'side-branch narrowing reported is not a false positive');
assert.equal(sideBranchReport.lesions[0].found, true);
for (const lesion of CASE_LESION_CATALOG.filter(l => l.sideBranch)) {
  const side = vesselOf(lesion.system, lesion.sideBranch.vesselId);
  assert.ok(side, `${lesion.id}: side branch exists`);
  assert.equal(side.parent, lesion.vesselId, `${lesion.id}: side branch arises from the lesion vessel`);
  assert.ok(lesion.sideBranch.pct > 0 && lesion.sideBranch.pct < 100, `${lesion.id}: side-branch percent`);
}
assert.equal(scoreCase(multi, { findings: [{ vesselId: 'X', grade: 90 }, { vesselId: 'Y', grade: 90 }, { vesselId: 'Z', grade: 90 }, { vesselId: 'W', grade: 90 }] }, []).points, 0, 'points never negative');

// 5. Storage
const memory = () => {
  const data = new Map();
  return { getItem: k => (data.has(k) ? data.get(k) : null), setItem: (k, v) => data.set(k, String(v)) };
};
const store = memory();
assert.deepEqual(loadCaseProgress(store).cases, {});
let progress = recordCaseResult('ca-002', 60, store);
assert.deepEqual(progress.cases['ca-002'], { best: 60, completed: true, attempts: 1 });
progress = recordCaseResult('ca-002', 40, store);
assert.deepEqual(progress.cases['ca-002'], { best: 60, completed: true, attempts: 2 }, 'best score kept');
assert.deepEqual(loadCaseProgress(store).cases['ca-002'].best, 60, 'persisted');
assert.equal(recordCaseResult('ca-999', 100, store).cases['ca-999'], undefined, 'unknown case ignored');
const corrupt = memory();
corrupt.setItem(CASE_PROGRESS_KEY, '{not json');
assert.deepEqual(loadCaseProgress(corrupt).cases, {}, 'corrupt JSON tolerated');
corrupt.setItem(CASE_PROGRESS_KEY, JSON.stringify({ version: 1, cases: { 'ca-001': { best: 'x' }, 'ca-002': { best: 80, completed: true, attempts: 3 }, 'bad': { best: 50 } } }));
assert.deepEqual(Object.keys(loadCaseProgress(corrupt).cases), ['ca-002'], 'bad entries dropped');
const throwing = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
assert.deepEqual(loadCaseProgress(throwing).cases, {});
assert.equal(recordCaseResult('ca-001', 50, throwing).cases['ca-001'].best, 50, 'write failure does not throw');
assert.deepEqual(loadCaseProgress(null).cases, {}, 'no storage');

console.log(`PASS angio cases: ${ANGIO_CASES.length} cases, ${CASE_LESION_CATALOG.length} lesions, ${CASE_SEGMENTS.length} segments, scoring and storage`);
