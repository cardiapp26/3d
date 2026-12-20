/**
 * Session of one follow-up check (cied/#/followup): the case, the settings in force, the model
 * state, the running test, the pause tracker and today's measured values. Pure functions that
 * return new session objects; the panel keeps the current one.
 */
import { createModelState, runModel } from './fu-model.mjs';
import { startThreshold, startSensing, testSettings, feedTest, stopTest, testResult, createPauseTracker, trackPauses } from './fu-tests.mjs';
import { emergencySettings } from './fu-options.mjs';
import { chambersOf } from './fu-cases.mjs';

/** Longest model step in one call (ms); longer advances are split. */
const MAX_STEP_MS = 250;

/**
 * New session for a case.
 * @param {object} c case (fu-cases.mjs)
 */
export function createSession(c) {
  return Object.freeze({
    caseId: c.id, settings: c.programmed, model: createModelState(c.patient, c.seed), test: null,
    pauses: createPauseTracker(), measured: Object.freeze({}), interrogated: false, emergency: false, ended: false
  });
}

/** Settings the model runs with now (a running test overrides the programmed ones). */
export const activeSettings = (session) => testSettings(session.test, session.settings);

/** How much a result tells; a later test replaces an earlier one unless it tells less. */
const RESULT_RANK = Object.freeze({ notReached: 0, notMeasurable: 1, measured: 2, noCapture: 2 });

/** Store a finished test's result as today's value (an aborted test does not erase a measured one). */
function settle(session) {
  const test = session.test;
  if (!test || !test.done) return session;
  const result = testResult(test);
  const earlier = session.measured[test.chamber]?.[test.kind];
  if (earlier && RESULT_RANK[earlier.status] > RESULT_RANK[result.status]) return { ...session, test: null };
  const chamber = { ...(session.measured[test.chamber] || {}), [test.kind]: result };
  return { ...session, test: null, measured: Object.freeze({ ...session.measured, [test.chamber]: Object.freeze(chamber) }) };
}

/**
 * Advance the session by `dt` ms of model time.
 * @returns {{ session: object, events: object[] }}
 */
export function stepSession(session, c, dt) {
  let s = session;
  const events = [];
  for (let left = dt; left > 0; left -= MAX_STEP_MS) {
    const until = s.model.t + Math.min(MAX_STEP_MS, left);
    const testing = Boolean(s.test && !s.test.done);
    const out = runModel(s.model, until, { patient: c.patient, settings: activeSettings(s) });
    const test = feedTest(s.test, out.events, until);
    s = settle({ ...s, model: out.state, test, pauses: trackPauses(s.pauses, out.events, testing) });
    events.push(...out.events);
  }
  return { session: Object.freeze(s), events };
}

/** Interrogate: device data become visible. */
export const interrogate = (session) => Object.freeze({ ...session, interrogated: true });

/**
 * Start a test ('threshold' | 'sensing') in a chamber. A running test is stopped first.
 * Tests need an interrogated device and a lead in that chamber.
 */
export function beginTest(session, c, kind, chamber) {
  if (!session.interrogated || !chambersOf(c).includes(chamber)) return session;
  const stopped = settle({ ...session, test: stopTest(session.test) });
  const now = session.model.t;
  const test = kind === 'threshold' ? startThreshold(chamber, stopped.settings, c, now) : startSensing(chamber, c, now);
  return Object.freeze({ ...stopped, test });
}

/** The learner stops the running test; its result is stored. */
export const endTest = (session) => Object.freeze(settle({ ...session, test: stopTest(session.test) }));

/**
 * Program new settings (a shallow patch; chamber objects are merged).
 * @param {object} session
 * @param {{ mode?: string, lowerRate?: number, avDelay?: number, a?: object, v?: object }} patch
 */
export function program(session, patch) {
  const current = session.settings;
  const next = { ...current, ...patch };
  for (const ch of ['a', 'v']) if (current[ch] && patch[ch]) next[ch] = Object.freeze({ ...current[ch], ...patch[ch] });
  return Object.freeze({ ...session, settings: Object.freeze(next) });
}

/** Emergency VVI: high output VVI at once, any running test stops. */
export function emergency(session) {
  const stopped = settle({ ...session, test: stopTest(session.test) });
  return Object.freeze({ ...stopped, settings: emergencySettings(stopped.settings), emergency: true });
}
