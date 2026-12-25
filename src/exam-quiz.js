// "Test yourself" logic of the physical examination: a seeded run of hidden
// lesions, the answer check and the score. Pure and immutable: every step
// returns a new frozen state, and nothing is stored. The lesion of the open
// case is in the state for the panel that must play it (quizLesion); the
// public view (quizPublic) never carries it before the answer.

import { FINDINGS, FINDING_IDS, matchesExpected, respond } from './exam-findings.js';

const DEFAULT_COUNT = 5;

/** Small seeded generator (mulberry32): the same seed gives the same run. */
function generator(seed) {
  let a = (Number(seed) || 0) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(items, seed) {
  const random = generator(seed), list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const state = fields => Object.freeze({ ...fields, cases: Object.freeze(fields.cases), results: Object.freeze(fields.results) });

/**
 * Start a run.
 * @param {{ seed?: number, count?: number, pool?: string[] }} [options] pool: lesions to draw from (default: all)
 */
export function quizStart({ seed = 1, count = DEFAULT_COUNT, pool = FINDING_IDS } = {}) {
  const known = [...new Set(pool)].filter(id => Object.hasOwn(FINDINGS, id));
  if (!known.length) throw new RangeError('The quiz pool holds no known lesion');
  const total = Math.max(1, Math.min(known.length, Math.round(count) || DEFAULT_COUNT));
  return state({ cases: shuffled(known, seed).slice(0, total), results: [], index: 0, finished: false });
}

const answeredNow = quiz => quiz.results.length > quiz.index;

/** Lesion the panel must play for the open case; null when the run is over. Not for display. */
export function quizLesion(quiz) {
  return quiz.finished ? null : quiz.cases[quiz.index];
}

/** Check an answer; returns a new state. */
export function quizAnswer(quiz, lesionId) {
  if (!Object.hasOwn(FINDINGS, lesionId)) throw new RangeError(`Unknown lesion: ${lesionId}`);
  if (quiz.finished || answeredNow(quiz)) throw new Error('This case is already answered');
  const truth = quiz.cases[quiz.index];
  const result = Object.freeze({ correct: lesionId === truth, answer: lesionId, lesionId: truth });
  return state({ ...quiz, results: [...quiz.results, result] });
}

/** Go to the next case, or finish after the last one; returns a new state. */
export function quizNext(quiz) {
  if (quiz.finished) return quiz;
  if (!answeredNow(quiz)) throw new Error('This case is not answered yet');
  const last = quiz.index >= quiz.cases.length - 1;
  return state({ ...quiz, index: last ? quiz.index : quiz.index + 1, finished: last });
}

/**
 * What may be shown: case number, score, and the result once the case is answered.
 * @returns {{ number: number, total: number, answered: boolean, finished: boolean,
 *   score: { correct: number, answered: number, total: number }, result: object|null }}
 */
export function quizPublic(quiz) {
  const answered = answeredNow(quiz);
  return {
    number: quiz.index + 1, total: quiz.cases.length, answered, finished: quiz.finished,
    score: { correct: quiz.results.filter(result => result.correct).length, answered: quiz.results.length, total: quiz.cases.length },
    result: answered ? { ...quiz.results[quiz.index] } : null
  };
}

/** Every lesion as an answer option, sorted by its label. */
export function quizOptions(lang = 'tr') {
  const key = lang === 'en' ? 'en' : 'tr';
  return FINDING_IDS.map(id => ({ id, label: FINDINGS[id].label[key] })).sort((a, b) => a.label.localeCompare(b.label, key));
}

/** For the feedback: the model response next to the textbook response, for each maneuver the table lists. */
export function quizComparison(lesionId) {
  const expected = FINDINGS[lesionId]?.expected || {};
  return Object.keys(expected).map(maneuverId => {
    const model = respond(lesionId, maneuverId).direction;
    return { maneuverId, expected: expected[maneuverId], model, match: matchesExpected(lesionId, maneuverId, model) };
  });
}
