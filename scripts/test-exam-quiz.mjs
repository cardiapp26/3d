import assert from 'node:assert/strict';
import { FINDINGS, FINDING_IDS } from '../src/exam-findings.js';
import { quizAnswer, quizComparison, quizLesion, quizNext, quizOptions, quizPublic, quizStart } from '../src/exam-quiz.js';

// The same seed gives the same cases; another seed gives another order
const lesions = state => { const out = []; for (let s = state; !quizPublic(s).finished; s = quizNext(quizAnswer(s, 'normal'))) out.push(quizLesion(s)); return out; };
const a = quizStart({ seed: 7, count: 6 });
assert.deepEqual(lesions(a), lesions(quizStart({ seed: 7, count: 6 })), 'same seed, same cases');
assert.notDeepEqual(lesions(a), lesions(quizStart({ seed: 8, count: 6 })), 'another seed, another order');
assert.equal(lesions(a).length, 6);
assert.equal(new Set(lesions(a)).size, 6, 'no lesion twice in one run');
assert.ok(lesions(a).every(id => FINDINGS[id]));
assert.equal(lesions(quizStart({ seed: 1, count: 999 })).length, FINDING_IDS.length, 'count is capped at the number of lesions');
assert.equal(lesions(quizStart({ seed: 1, count: 3, pool: ['hocm', 'asd', 'no_such', 'vsd'] })).sort().join(), 'asd,hocm,vsd', 'unknown lesions are dropped from the pool');
assert.throws(() => quizStart({ seed: 1, pool: [] }), RangeError);

// The public view never carries the lesion of an unanswered case
assert.ok(Object.isFrozen(a));
const open = quizPublic(a);
assert.deepEqual(open, { number: 1, total: 6, answered: false, finished: false, score: { correct: 0, answered: 0, total: 6 }, result: null });
for (let s = a, i = 0; i < 6; i++, s = quizNext(quizAnswer(s, 'normal'))) {
  const text = JSON.stringify(quizPublic(s));
  assert.ok(!text.includes(quizLesion(s)) || quizLesion(s) === 'normal', `case ${i + 1}: hidden`);
  assert.ok(!FINDING_IDS.some(id => id !== 'normal' && text.includes(`"${id}"`)), `case ${i + 1}: no lesion id in the public view`);
}

// Answers and the score
const truth = quizLesion(a), wrong = FINDING_IDS.find(id => id !== truth);
const right = quizAnswer(a, truth);
assert.notEqual(right, a, 'a new state, the old one is untouched');
assert.equal(quizPublic(a).answered, false);
assert.deepEqual(quizPublic(right).score, { correct: 1, answered: 1, total: 6 });
assert.deepEqual(quizPublic(right).result, { correct: true, answer: truth, lesionId: truth });
const missed = quizAnswer(a, wrong);
assert.deepEqual(quizPublic(missed).score, { correct: 0, answered: 1, total: 6 });
assert.deepEqual(quizPublic(missed).result, { correct: false, answer: wrong, lesionId: truth });
assert.throws(() => quizAnswer(right, truth), /already answered/);
assert.throws(() => quizAnswer(a, 'no_such_lesion'), RangeError);
assert.throws(() => quizNext(a), /not answered/);
let s = a, correct = 0;
for (let i = 0; i < 6; i++) {
  const hit = i % 2 === 0;
  s = quizAnswer(s, hit ? quizLesion(s) : FINDING_IDS.find(id => id !== quizLesion(s)));
  correct += hit ? 1 : 0;
  s = quizNext(s);
}
assert.deepEqual(quizPublic(s), { number: 6, total: 6, answered: true, finished: true, score: { correct, answered: 6, total: 6 }, result: quizPublic(s).result });
assert.equal(quizLesion(s), null, 'nothing hidden after the end');
assert.equal(quizNext(s), s, 'the end stays the end');

// Options: every lesion once, sorted by label, the same list for every case
for (const lang of ['tr', 'en']) {
  const options = quizOptions(lang);
  assert.deepEqual(options.map(o => o.id).sort(), [...FINDING_IDS].sort());
  assert.deepEqual(options.map(o => o.label), [...options.map(o => o.label)].sort((x, y) => x.localeCompare(y, lang)));
  assert.ok(options.every(o => o.label === FINDINGS[o.id].label[lang]));
}

// After the answer: the model next to the textbook table
const rows = quizComparison('hocm');
assert.ok(rows.length >= 8 && rows.every(row => row.match === true), 'HOCM: the model agrees with every textbook response');
assert.deepEqual(Object.keys(rows[0]).sort(), ['expected', 'maneuverId', 'match', 'model']);
assert.deepEqual(quizComparison('normal'), []);
console.log('PASS: examination quiz (seeded cases, hidden lesion, score, model and textbook comparison)');
