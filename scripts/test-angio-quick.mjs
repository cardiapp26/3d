// Unit tests of the quick angio quiz (/angio/quick/): seeded round generator (determinism, validity
// over many seeds per level, lesion visibility rule, level rules, no-lesion share), answer
// reducers, scoring, session, deep-link parameters, date seed, storage tolerance and text.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { generateRound } from '../src/angio/quick/quick-round.js';
import { LEVELS, ANSWER_SEGMENT_IDS, GRADE_BUCKETS, MIN_VIEW_SEPARATION_DEG, NO_SIGNIFICANT_SHARE, SIGNIFICANT_PCT, LOCAL_ELONGATION_MIN } from '../src/angio/quick/quick-data.js';
import { localElongation, apparentPct } from '../src/angio/quick/quick-visibility.js';
import { scoreRound } from '../src/angio/quick/quick-score.js';
import { EMPTY_DRAFT, toggleNone, pickSegment, pickGrade, addSlot, removeSlot, activateSlot, isComplete, toAnswer } from '../src/angio/quick/quick-answer.js';
import { newSession, recordResult, advance, isFinished, roundSeed, currentSeed, territoryTally, accuracyPct } from '../src/angio/quick/quick-session.js';
import { QUICK_ANGIO, dailySeed, quickAngioHref } from '../src/angio/quick/quick-descriptor.js';
import { parseQuickParams, quickQuery } from '../src/angio/quick/quick-url.js';
import { QUICK_STORAGE_KEY, EMPTY_STATS, loadStats, recordRound, recordSession, rememberLevel } from '../src/angio/quick/quick-store.js';
import { QUICK_TEXT } from '../src/angio/quick/quick-text.js';
import { buildFeedback } from '../src/angio/quick/quick-feedback.js';
import { STANDARD_ANGIO_VIEWS, viewsOfSystem } from '../src/angio/angio-data.js';
import { viewSeparationDeg } from '../src/angio/cases/angio-case-score.js';
import { computeVesselForeshortening } from '../src/angio/fluoroscopy-sim.js';
import { expandLesions } from '../src/angio/fluoro-stenosis.js';
import { LESION_TYPES } from '../src/angio/virtual/virtual-lesions.js';

const SEEDS = 320;
const LEVEL_IDS = Object.keys(LEVELS);
const DRAWN_TYPES = new Set(LESION_TYPES);

// 1. Determinism.
for (const level of LEVEL_IDS) {
  const a = JSON.stringify(generateRound(4242, level));
  assert.equal(JSON.stringify(generateRound(4242, level)), a, `${level}: same seed, same round`);
  assert.notEqual(JSON.stringify(generateRound(4243, level)), a, `${level}: another seed, another round`);
}
assert.ok(Object.isFrozen(generateRound(1, 'beginner')) && Object.isFrozen(generateRound(1, 'beginner').lesions), 'round is frozen');

// 2. Validity over many seeds per level.
function checkRound(r, level, seed) {
  const tag = `${level} seed ${seed}`;
  const shown = r.tree[r.system];
  assert.ok(['left', 'right'].includes(r.system), `${tag}: system`);
  assert.ok(r.lesions.length <= (level === 'advanced' ? 2 : 1), `${tag}: lesion count`);
  assert.equal(r.views.length, 2, `${tag}: two views`);
  assert.notEqual(r.views[0].id, r.views[1].id, `${tag}: distinct views`);
  assert.ok(viewSeparationDeg(r.views[0], r.views[1]) >= MIN_VIEW_SEPARATION_DEG - 1e-9, `${tag}: views at least ${MIN_VIEW_SEPARATION_DEG} deg apart`);
  assert.ok(r.views.every(v => viewsOfSystem(r.system).some(s => s.id === v.id && s.alpha === v.alpha && s.beta === v.beta)), `${tag}: standard views of the system`);
  assert.ok(r.views[0].alpha <= r.views[1].alpha, `${tag}: RAO side first`);
  assert.equal(new Set(r.lesions.map(l => l.vesselId)).size, r.lesions.length, `${tag}: one lesion per vessel`);
  assert.equal(expandLesions(r.rendererLesions).length >= r.lesions.length, true, `${tag}: renderer keeps every lesion`);
  assert.equal(new Set(expandLesions(r.rendererLesions).map(l => l.vesselId)).size, expandLesions(r.rendererLesions).length, `${tag}: renderer lesions on distinct vessels`);
  for (const l of r.lesions) {
    const vessel = shown.find(v => v.id === l.vesselId);
    assert.ok(vessel, `${tag}: lesion vessel ${l.vesselId} exists in the ${r.system} system`);
    assert.ok(ANSWER_SEGMENT_IDS.includes(l.vesselId), `${tag}: ${l.vesselId} is an answerable segment`);
    assert.ok(GRADE_BUCKETS.includes(l.pct), `${tag}: grade from the bucket set`);
    assert.ok(DRAWN_TYPES.has(l.type), `${tag}: drawn type`);
    assert.ok(l.posFraction >= 0.02 && l.posFraction <= 0.98, `${tag}: position`);
    if (l.pct === 100) assert.equal(l.type, 'occlusion', `${tag}: 100 percent is an occlusion`);
    if (l.type === 'eccentric') assert.ok(r.views.some(v => v.alpha === l.severeAlpha && v.beta === l.severeBeta), `${tag}: severe view is a shown view`);
  }
  const sig = r.lesions.filter(l => l.pct >= SIGNIFICANT_PCT);
  assert.equal(r.significantCount, sig.length, `${tag}: significantCount`);
  if (r.kind === 'normal') assert.equal(r.lesions.length, 0, `${tag}: normal has no lesion`);
  if (r.kind === 'mild') assert.ok(r.lesions.length > 0 && sig.length === 0, `${tag}: mild round has only mild lesions`);
  if (r.kind === 'lesion') assert.ok(sig.length >= 1, `${tag}: lesion round has a significant lesion`);
  // Visibility rule, recomputed here with the renderer's own metric: every significant lesion is
  // visibly narrowed (segment not rated severe, stretch around it keeps its length, eccentric
  // plaque still looks significant) in at least one of the two views.
  for (const l of sig) {
    const vessel = shown.find(v => v.id === l.vesselId);
    const seen = r.views.some(v => {
      const m = computeVesselForeshortening('both', v.alpha, v.beta, r.tree)[l.vesselId];
      return m && m.rating !== 'severe' && localElongation(vessel, l.posFraction, v.alpha, v.beta) >= LOCAL_ELONGATION_MIN
        && apparentPct(l, vessel, r.tree.both, v.alpha, v.beta) >= SIGNIFICANT_PCT;
    });
    assert.ok(seen, `${tag}: ${l.vesselId} ${l.pct}% ${l.type} visible in a shown view`);
  }
}

const kinds = {};
for (const level of LEVEL_IDS) {
  const counts = { normal: 0, mild: 0, lesion: 0 };
  const cfg = LEVELS[level];
  for (let seed = 1; seed <= SEEDS; seed++) {
    const r = generateRound(seed, level);
    checkRound(r, level, seed);
    counts[r.kind]++;
    if (level === 'beginner') {
      assert.equal(r.tree.anatomy.tortuosity, 'low', `beginner ${seed}: low tortuosity`);
      assert.ok(r.lesions.length <= 1 && r.lesions.every(l => l.pct >= 75 && cfg.segmentIds.includes(l.vesselId) && l.type !== 'eccentric' && l.type !== 'bifurcation'), `beginner ${seed}: one lesion of 75 percent or more in a main vessel`);
      assert.equal(counts.mild, 0, 'beginner has no mild distractors');
    }
    if (level === 'advanced') assert.equal(r.tree.anatomy.tortuosity, 'high', `advanced ${seed}: high tortuosity`);
  }
  kinds[level] = counts;
  const share = (counts.normal + counts.mild) / SEEDS;
  assert.ok(Math.abs(share - NO_SIGNIFICANT_SHARE) < 0.08, `${level}: no-significant share ${share.toFixed(2)} near ${NO_SIGNIFICANT_SHARE}`);
}
const adv = Array.from({ length: SEEDS }, (_, i) => generateRound(i + 1, 'advanced'));
assert.ok(adv.some(r => r.lesions.length === 2), 'advanced has two-lesion rounds');
assert.ok(adv.some(r => r.lesions.some(l => l.type === 'eccentric')), 'advanced has eccentric lesions');
assert.ok(adv.some(r => r.lesions.some(l => l.type === 'bifurcation')), 'advanced has bifurcation lesions');
assert.ok(adv.some(r => r.lesions.some(l => ['D1', 'D2', 'OM1', 'OM2', 'RI', 'PDA', 'PLB'].includes(l.vesselId))), 'advanced has side-branch lesions');
const inter = Array.from({ length: SEEDS }, (_, i) => generateRound(i + 1, 'intermediate'));
assert.ok(inter.some(r => r.lesions.some(l => !['pLAD', 'mLAD', 'dLAD', 'pLCx', 'dLCx', 'pRCA', 'mRCA', 'dRCA'].includes(l.vesselId))), 'intermediate reaches branches and the left main');
assert.ok(adv.some(r => r.system === 'right') && adv.some(r => r.system === 'left'), 'both systems occur');

// 3. Answer reducers.
let d = EMPTY_DRAFT;
assert.equal(isComplete(d), false);
d = pickSegment(d, 'pLAD');
assert.equal(isComplete(d), false, 'segment alone is incomplete');
d = pickGrade(d, 75);
assert.equal(isComplete(d), true);
assert.deepEqual(toAnswer(d), { answeredNone: false, findings: [{ vesselId: 'pLAD', grade: 75 }] });
d = addSlot(d);
assert.equal(d.slots.length, 2); assert.equal(d.active, 1); assert.equal(isComplete(d), false, 'open second slot must be filled');
assert.equal(pickSegment(d, 'pLAD'), d, 'segment of the other slot is refused');
d = pickGrade(pickSegment(d, 'OM1'), 90);
assert.equal(isComplete(d), true);
assert.equal(addSlot(d), d, 'at most two slots');
assert.equal(pickGrade(d, 33), d, 'grade outside the bucket set is refused');
assert.deepEqual(toAnswer(removeSlot(d, 0)).findings, [{ vesselId: 'OM1', grade: 90 }]);
assert.equal(activateSlot(d, 5), d);
assert.deepEqual(toAnswer(toggleNone(d)), { answeredNone: true, findings: [] });
assert.equal(toggleNone(toggleNone(d)), EMPTY_DRAFT);
assert.equal(isComplete(toggleNone(EMPTY_DRAFT)), true);

// 4. Scoring.
const roundOf = (lesions, extra = {}) => ({ lesions, rendererLesions: [], ...extra });
const L = (vesselId, pct) => ({ id: `vl-${vesselId}`, vesselId, pct, type: 'concentric' });
const S = (round, answer) => scoreRound(round, answer);
const one = roundOf([L('pLAD', 90)]);
assert.equal(S(one, { answeredNone: false, findings: [{ vesselId: 'pLAD', grade: 90 }] }).verdict, 'correct');
assert.equal(S(one, { answeredNone: false, findings: [{ vesselId: 'pLAD', grade: 99 }] }).verdict, 'correct', 'neighbouring bucket is accepted');
assert.equal(S(one, { answeredNone: false, findings: [{ vesselId: 'pLAD', grade: 50 }] }).verdict, 'partly', 'right segment, grade two buckets off');
assert.equal(S(one, { answeredNone: false, findings: [{ vesselId: 'mLAD', grade: 90 }] }).verdict, 'wrong', 'wrong segment');
assert.equal(S(one, { answeredNone: true, findings: [] }).verdict, 'wrong', 'missed lesion');
assert.equal(S(one, { answeredNone: false, findings: [{ vesselId: 'pLAD', grade: 90 }, { vesselId: 'D1', grade: 75 }] }).verdict, 'partly', 'found but with a false positive');
const two = roundOf([L('pLAD', 90), L('OM1', 75)]);
assert.equal(S(two, { answeredNone: false, findings: [{ vesselId: 'OM1', grade: 75 }, { vesselId: 'pLAD', grade: 90 }] }).verdict, 'correct', 'order does not matter');
assert.equal(S(two, { answeredNone: false, findings: [{ vesselId: 'pLAD', grade: 90 }] }).verdict, 'partly', 'one of two lesions');
const none = roundOf([]);
assert.equal(S(none, { answeredNone: true, findings: [] }).verdict, 'correct');
assert.equal(S(none, { answeredNone: false, findings: [{ vesselId: 'mLAD', grade: 75 }] }).verdict, 'wrong', 'false positive on a normal study');
const mild = roundOf([L('mRCA', 50)]);
assert.equal(S(mild, { answeredNone: true, findings: [] }).verdict, 'correct', 'mild lesion: none is right');
assert.equal(S(mild, { answeredNone: false, findings: [{ vesselId: 'mRCA', grade: 50 }] }).verdict, 'correct', 'mild lesion reported as mild');
assert.equal(S(mild, { answeredNone: false, findings: [{ vesselId: 'mRCA', grade: 90 }] }).verdict, 'wrong', 'mild lesion overcalled');
const bif = roundOf([{ ...L('pLAD', 90), type: 'bifurcation' }], { rendererLesions: [{ vesselId: 'pLAD', sideBranch: { vesselId: 'D1' } }] });
assert.equal(S(bif, { answeredNone: false, findings: [{ vesselId: 'pLAD', grade: 90 }, { vesselId: 'D1', grade: 75 }] }).verdict, 'correct', 'side-branch narrowing is not a false positive');
assert.equal(S(one, { answeredNone: false, findings: [{ vesselId: 'pLAD', grade: 33 }] }).verdict, 'wrong', 'unknown grade ignored');

// 5. Session.
assert.equal(roundSeed(777, 0), 777);
assert.equal(new Set(Array.from({ length: 10 }, (_, i) => roundSeed(777, i))).size, 10);
let session = newSession({ level: 'beginner', baseSeed: 99 });
assert.equal(session.length, 10); assert.equal(currentSeed(session), 99);
const roundWithTree = generateRound(99, 'intermediate');
const verdicts = ['correct', 'correct', 'partly', 'correct', 'wrong'];
for (const verdict of verdicts) {
  const result = { verdict, value: { correct: 1, partly: 0.5, wrong: 0 }[verdict], lesions: roundWithTree.lesions.map(l => ({ vesselId: l.vesselId, significant: l.pct >= 70, found: verdict !== 'wrong', gradeOk: verdict === 'correct' })) };
  session = advance(recordResult(session, roundWithTree, result));
}
assert.equal(session.score, 3.5); assert.equal(session.streak, 0); assert.equal(session.bestStreak, 2); assert.equal(session.index, 5);
assert.equal(isFinished(session), false);
assert.equal(accuracyPct(session), 70);
const tally = territoryTally(session);
assert.equal(Object.values(tally).reduce((s, t) => s + t.total, 0) >= 5, true);
let fin = session;
for (let i = 0; i < 20; i++) fin = advance(fin);
assert.ok(isFinished(fin) && fin.index === 10, 'index stops at the session length');
assert.ok(Object.isFrozen(session) && Object.isFrozen(session.results), 'session is immutable');

// 6. Descriptor, date seed, parameters.
assert.ok(Object.isFrozen(QUICK_ANGIO) && Object.isFrozen(QUICK_ANGIO.levels));
assert.equal(QUICK_ANGIO.id, 'angio-quick'); assert.equal(QUICK_ANGIO.path, './angio/quick/');
assert.deepEqual([...QUICK_ANGIO.levels], ['beginner', 'intermediate', 'advanced']);
const descriptorSrc = fs.readFileSync('src/angio/quick/quick-descriptor.js', 'utf8');
assert.ok(!/^\s*(import|export .* from)\b/m.test(descriptorSrc), 'the descriptor imports nothing (no Three.js, no renderer)');
assert.equal(dailySeed(new Date(2026, 11, 19)), dailySeed(new Date(2026, 11, 19, 23, 59)), 'same local date, same seed');
assert.notEqual(dailySeed(new Date(2026, 11, 19)), dailySeed(new Date(2026, 11, 20)), 'next day, another seed');
assert.ok([new Date(2026, 0, 1), new Date(2026, 11, 31), new Date(2030, 5, 15)].every(x => { const v = dailySeed(x); return Number.isInteger(v) && v >= 1 && v <= 999983; }));
assert.equal(dailySeed(new Date(2026, 11, 19, 0, 0, 1)), dailySeed(new Date(2026, 11, 19, 23, 59, 59)), 'local midnight boundaries');
assert.equal(quickAngioHref(), './angio/quick/');
assert.equal(quickAngioHref({ level: 'advanced', daily: true }), './angio/quick/?level=advanced&daily=1');
assert.equal(quickAngioHref({ level: 'bogus', seed: 12 }), './angio/quick/?seed=12');
const today = new Date(2026, 11, 19);
assert.deepEqual(parseQuickParams('?seed=123&level=advanced'), { level: 'advanced', baseSeed: 123, daily: false, lang: null });
assert.deepEqual(parseQuickParams('?daily=1', { today }), { level: 'beginner', baseSeed: dailySeed(today), daily: true, lang: null });
assert.equal(parseQuickParams('?seed=abc&level=nope', { storedLevel: 'intermediate' }).baseSeed, null);
assert.equal(parseQuickParams('?seed=abc&level=nope', { storedLevel: 'intermediate' }).level, 'intermediate');
assert.equal(parseQuickParams('?seed=99999999999999').baseSeed, null, 'oversized seed is ignored');
assert.equal(parseQuickParams('?seed=5&daily=1', { today }).daily, false, 'an explicit seed wins over daily');
assert.equal(parseQuickParams('?lang=en').lang, 'en');
assert.equal(quickQuery({ level: 'advanced', daily: false, seed: 77 }), '?level=advanced&seed=77');
assert.equal(quickQuery({ level: 'advanced', daily: true, seed: 77 }), '?level=advanced&daily=1');
const q = parseQuickParams(quickQuery({ level: 'intermediate', daily: false, seed: 4093 }));
assert.deepEqual([q.level, q.baseSeed], ['intermediate', 4093], 'query round trip');

// 7. Storage tolerance.
const mem = (initial = null) => { let v = initial; return { getItem: () => v, setItem: (_, x) => { v = x; }, peek: () => v }; };
assert.deepEqual(loadStats(null), EMPTY_STATS, 'no storage');
assert.deepEqual(loadStats(undefined === 1 ? null : { getItem() { throw new Error('blocked'); } }), EMPTY_STATS, 'getItem throws');
for (const bad of ['{not json', '[]', '"x"', 'null', JSON.stringify({ version: 99 }), JSON.stringify({ version: 1, totals: 'x', bestStreak: -4, bestScore: [] })]) {
  const s = loadStats(mem(bad));
  assert.equal(s.bestStreak, 0, `corrupt: ${bad}`); assert.equal(s.totals.rounds, 0);
}
const store = mem();
recordRound({ verdict: 'correct', streak: 3 }, store);
recordRound({ verdict: 'wrong', streak: 0 }, store);
recordRound({ verdict: 'nonsense', streak: 9 }, store);
recordSession({ level: 'advanced', score: 6.5 }, store);
recordSession({ level: 'advanced', score: 4 }, store);
rememberLevel('beginner', store);
const stats = loadStats(store);
assert.deepEqual(stats.totals, { rounds: 2, correct: 1, partly: 0, wrong: 1 });
assert.equal(stats.bestStreak, 3); assert.equal(stats.sessions, 2); assert.equal(stats.bestScore.advanced, 6.5); assert.equal(stats.lastLevel, 'beginner');
assert.ok(JSON.parse(store.peek()).version === 1 && QUICK_STORAGE_KEY === 'cardia.angio.quick.v1', 'one namespaced key');
assert.doesNotThrow(() => recordRound({ verdict: 'correct', streak: 1 }, { getItem: () => null, setItem() { throw new Error('quota'); } }), 'write failure is swallowed');
assert.doesNotThrow(() => recordSession({ level: 'beginner', score: 1 }, null));

// 8. Text and feedback.
const walk = (o, path = '') => { for (const [k, v] of Object.entries(o)) { if (typeof v === 'string') assert.ok(!v.includes('\u2014'), `no em dash in ${path}${k}`); else if (v && typeof v === 'object') walk(v, `${path}${k}.`); } };
walk(QUICK_TEXT);
const keysOf = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keysOf(v, `${p}${k}.`) : [`${p}${k}`]));
assert.deepEqual(keysOf(QUICK_TEXT.tr).sort(), keysOf(QUICK_TEXT.en).sort(), 'TR and EN have the same keys');
for (const lang of ['tr', 'en']) {
  for (let seed = 1; seed <= 40; seed++) {
    const r = generateRound(seed, 'advanced');
    const fb = buildFeedback({ round: r, answer: { answeredNone: true, findings: [] }, result: scoreRound(r, { answeredNone: true, findings: [] }), angles: r.views, lang });
    assert.ok(fb.notes.length > 0 && fb.notes.every(n => typeof n === 'string' && !n.includes('\u2014') && !n.includes('undefined') && !n.includes('NaN')), `feedback notes (${lang} ${seed})`);
    assert.equal(fb.truth.length, r.lesions.length);
  }
}
const withLesion = Array.from({ length: 60 }, (_, i) => generateRound(i + 1, 'beginner')).find(r => r.lesions.length);
const fbEn = buildFeedback({ round: withLesion, answer: { answeredNone: true, findings: [] }, result: scoreRound(withLesion, { answeredNone: true, findings: [] }), angles: withLesion.views, lang: 'en' });
assert.match(fbEn.notes.join(' '), /foreshorten/i, 'feedback names the foreshortening numbers');
assert.match(fbEn.notes.join(' '), /\d+ ?%/, 'feedback carries percentages');

// 9. Source hygiene: no em dash, file and function size limits.
for (const dir of ['src/angio/quick', 'angio/quick']) {
  for (const f of fs.readdirSync(dir)) {
    const text = fs.readFileSync(`${dir}/${f}`, 'utf8');
    assert.ok(!text.includes('\u2014'), `no em dash in ${dir}/${f}`);
    assert.ok(!/console\.log/.test(text), `no console.log in ${dir}/${f}`);
    assert.ok(text.split('\n').length <= 800, `${dir}/${f} under 800 lines`);
  }
}
console.log(`PASS test-angio-quick (${SEEDS} seeds x ${LEVEL_IDS.length} levels; kinds ${JSON.stringify(kinds)})`);
