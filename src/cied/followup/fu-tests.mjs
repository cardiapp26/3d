/**
 * Tests the learner runs during the follow-up check (cied/#/followup), as pure state machines:
 * - threshold test: the output steps down every few paced beats at a rate above the patient's own;
 *   the learner stops it when capture is lost;
 * - sensing test: pacing is held back (ventricle) or the lower rate falls (atrium) to expose the
 *   intrinsic rhythm; the sensed amplitude is measured, or "not measurable" if none appears;
 * - pause tracker: ventricular pauses during tests (time without a ventricular beat).
 * Values are designed teaching values, not a manufacturer test protocol.
 */
import { pacingDependent } from './fu-cases.mjs';

/** Output steps of the threshold test (V), from the start value down. */
export const THRESHOLD_STEPS = Object.freeze([5.0, 4.5, 4.0, 3.5, 3.0, 2.5, 2.0, 1.75, 1.5, 1.25, 1.0, 0.75, 0.5, 0.25]);
export const BEATS_PER_STEP = 3;
export const TEST_RATE = Object.freeze({ min: 70, max: 110, above: 15 });
/** Atrial sensing test: lower rate during the test (bpm). */
export const SENSING_RATE = 30;
/** Sensing test ends by itself after this many intrinsic beats or this time. */
export const SENSING_BEATS = 3;
export const SENSING_MAX_MS = 10000;
/** A gap between ventricular beats longer than this counts as asystole (ms). */
export const ASYSTOLE_MS = 2000;

const VENTRICULAR = Object.freeze(['conducted', 'escape', 'paced']);
const intrinsicBeat = (chamber, beat) => (chamber === 'a' ? beat === 'P' : beat === 'conducted' || beat === 'escape');

/** Rate of the threshold test: above the patient's own rate. */
export function testRate(caseData) {
  const { rhythm } = caseData.patient;
  const own = Math.max(rhythm.escapeRate || 0, rhythm.sinusRate || 0);
  return Math.min(TEST_RATE.max, Math.max(TEST_RATE.min, Math.round((own + TEST_RATE.above) / 5) * 5));
}

/**
 * Start a threshold test.
 * @param {'a'|'v'} chamber
 * @param {object} settings programmed settings (pulse width kept)
 * @param {object} caseData
 * @param {number} now model time (ms)
 */
export function startThreshold(chamber, settings, caseData, now) {
  return Object.freeze({ kind: 'threshold', chamber, step: 0, beats: 0, pw: settings[chamber].pw, rate: testRate(caseData),
    lowestCaptured: null, firstLoss: null, lostBeats: 0, startedAt: now, done: false, stopped: false });
}

/** Start a sensing test. */
export function startSensing(chamber, caseData, now) {
  return Object.freeze({ kind: 'sensing', chamber, amplitude: caseData.patient.leads[chamber]?.amplitude ?? 0, measured: [],
    dependent: pacingDependent(caseData), startedAt: now, done: false, stopped: false });
}

/** Output (V) of the current threshold step. */
export const stepOutput = (test) => THRESHOLD_STEPS[Math.min(test.step, THRESHOLD_STEPS.length - 1)];

/**
 * Settings in force while a test runs (the programmed settings return when it ends).
 * @param {object|null} test
 * @param {object} settings programmed settings
 */
export function testSettings(test, settings) {
  if (!test || test.done) return settings;
  const ch = test.chamber;
  if (test.kind === 'threshold') {
    const chamberSettings = { ...settings[ch], output: stepOutput(test), pw: test.pw };
    const mode = ch === 'v' ? 'VVI' : 'DDD';
    return { ...settings, mode, lowerRate: test.rate, [ch]: chamberSettings };
  }
  if (ch === 'v') return { ...settings, mode: 'ODO' };
  return { ...settings, mode: 'DDD', lowerRate: SENSING_RATE };
}

function onThresholdStim(test, event) {
  const output = stepOutput(test);
  const lost = !event.captured;
  const lowestCaptured = lost ? test.lowestCaptured : Math.min(test.lowestCaptured ?? Infinity, output);
  const firstLoss = lost && test.firstLoss === null ? output : test.firstLoss;
  const lostBeats = test.lostBeats + (lost ? 1 : 0);
  const beats = test.beats + 1;
  const nextStep = beats >= BEATS_PER_STEP ? test.step + 1 : test.step;
  const done = nextStep >= THRESHOLD_STEPS.length;
  return { ...test, lowestCaptured, firstLoss, lostBeats, beats: beats >= BEATS_PER_STEP ? 0 : beats, step: Math.min(nextStep, THRESHOLD_STEPS.length - 1), done };
}

function onSensingBeat(test, event) {
  const index = test.measured.length;
  const value = Math.round(test.amplitude * (1 + ((index % 3) - 1) * 0.03) * 10) / 10;
  const measured = [...test.measured, value];
  return { ...test, measured, done: measured.length >= SENSING_BEATS };
}

/**
 * Feed model events to the test.
 * @param {object} test
 * @param {object[]} events from runModel
 * @param {number} now model time at the end of the events
 * @returns {object} new test
 */
export function feedTest(test, events, now) {
  if (!test || test.done) return test;
  let next = test;
  for (const event of events) {
    if (next.done) break;
    if (next.kind === 'threshold' && event.kind === 'stim' && event.chamber.toLowerCase() === next.chamber) next = onThresholdStim(next, event);
    if (next.kind === 'sensing' && event.kind === 'heart' && intrinsicBeat(next.chamber, event.beat)) next = onSensingBeat(next, event);
  }
  if (next.kind === 'sensing' && now - next.startedAt >= SENSING_MAX_MS) next = { ...next, done: true };
  return Object.freeze(next);
}

/** The learner stops the test. */
export const stopTest = (test) => (test ? Object.freeze({ ...test, done: true, stopped: true }) : test);

/**
 * Result of a finished test, stored as today's value.
 * threshold: { status: 'measured' | 'noCapture' | 'notReached', value, pw, lostBeats, late }
 * sensing: { status: 'measured' | 'notMeasurable', value }
 */
export function testResult(test) {
  if (test.kind === 'sensing') {
    const value = test.measured.length ? Math.round((test.measured.reduce((a, b) => a + b, 0) / test.measured.length) * 10) / 10 : null;
    return Object.freeze({ kind: 'sensing', chamber: test.chamber, status: value === null ? 'notMeasurable' : 'measured', value });
  }
  const base = { kind: 'threshold', chamber: test.chamber, pw: test.pw, lostBeats: test.lostBeats, late: test.lostBeats > BEATS_PER_STEP };
  if (test.firstLoss === null) return Object.freeze({ ...base, status: 'notReached', value: test.lowestCaptured });
  if (test.lowestCaptured === null) return Object.freeze({ ...base, status: 'noCapture', value: THRESHOLD_STEPS[0] });
  return Object.freeze({ ...base, status: 'measured', value: test.lowestCaptured });
}

/** Pause tracker: ventricular gaps longer than ASYSTOLE_MS while a test runs. */
export const createPauseTracker = () => Object.freeze({ lastV: null, duringTest: false, total: 0, longest: 0, count: 0 });

/**
 * Update the pause tracker with model events.
 * @param {object} tracker
 * @param {object[]} events
 * @param {boolean} testActive a test ran during these events
 */
export function trackPauses(tracker, events, testActive) {
  let next = { ...tracker, duringTest: tracker.duringTest || testActive };
  for (const event of events) {
    if (event.kind !== 'heart' || !VENTRICULAR.includes(event.beat)) continue;
    const gap = next.lastV === null ? 0 : event.t - next.lastV;
    const counted = next.duringTest && gap > ASYSTOLE_MS;
    next = { ...next, lastV: event.t, duringTest: testActive, total: next.total + (counted ? gap : 0), longest: Math.max(next.longest, counted ? gap : 0), count: next.count + (counted ? 1 : 0) };
  }
  return Object.freeze(next);
}

/** Current pause (ms since the last ventricular beat). */
export const currentPause = (tracker, now) => (tracker.lastV === null ? 0 : Math.max(0, now - tracker.lastV));
