/**
 * Session of one temporary pacing case: the box settings, the model and monitor states, what was
 * observed since the last dial change and the tasks done so far. Pure functions that return new
 * session objects; tasks are checked in order.
 */
import { createModelState, runModel, pausePacing, isPaused, restartTiming } from './tp-model.mjs';
import { createMonitor, runMonitor } from './tp-monitor.mjs';
import { stepDial, emergencySettings } from './tp-settings.mjs';

/** The PAUSE key releases itself after this time (ms), so a pause is never forgotten. */
export const PAUSE_MAX_MS = 10000;
const KEEP = 12;
const STEP_MS = 100;

/** @param {object} scenario one of SCENARIOS */
export function createSession(scenario) {
  return Object.freeze({
    scenario, settings: scenario.settings, before: null, free: false,
    model: createModelState(scenario.patient, scenario.seed), monitor: createMonitor(scenario.patient.hemo),
    device: Object.freeze([]), lastA: null, pauseFrom: null, pauseMs: 0, done: Object.freeze([])
  });
}

/** What the task tests see. */
const observed = (s) => ({ settings: s.settings, device: s.device, pauseMs: s.pauseMs, emergency: Boolean(s.before) });

function checkTasks(s) {
  const next = s.scenario.tasks[s.done.length];
  return next && next.done(observed(s)) ? { ...s, done: Object.freeze([...s.done, next.id]), device: Object.freeze([]), pauseMs: 0 } : s;
}

function record(s, event) {
  if (event.ch === 'A' && (event.kind === 'stim' || event.kind === 'sense')) return { ...s, lastA: event.kind };
  if (event.ch !== 'V' || (event.kind !== 'stim' && event.kind !== 'sense')) return s;
  const paced = event.kind === 'stim';
  const entry = Object.freeze({ paced, captured: Boolean(event.captured), cause: event.cause ?? null, after: s.lastA });
  return { ...s, lastA: null, device: Object.freeze([...s.device, entry].slice(-KEEP)) };
}

/**
 * Advance by `dt` ms.
 * @param {(t: number, sample: object) => void} [write] receives the monitor samples
 * @returns {{ session: object, events: object[] }}
 */
export function stepSession(session, dt, write) {
  const { patient } = session.scenario, events = [];
  let s = session;
  for (let left = dt; left > 0; left -= STEP_MS) {
    const until = s.model.t + Math.min(STEP_MS, left);
    const out = runModel(s.model, until, { patient, settings: s.settings });
    s = out.events.reduce(record, { ...s, model: out.state, monitor: runMonitor(s.monitor, out.events, until, patient.hemo, write) });
    s = checkTasks({ ...s, pauseMs: isPaused(s.model) ? until - s.pauseFrom : 0 });
    events.push(...out.events);
  }
  return { session: Object.freeze(s), events };
}

function withSettings(s, settings, patch = {}) {
  if (settings === s.settings) return s;
  const model = settings.mode === s.settings.mode ? s.model : restartTiming(s.model);
  return Object.freeze({ ...s, ...patch, settings, model, device: Object.freeze([]), lastA: null });
}

/** May the learner turn this dial now? */
export const dialOpen = (s, id) => !s.before && (s.free || s.scenario.unlocked.includes(id));
/** Turn one dial by one step. */
export const turnDial = (s, id, dir) => (dialOpen(s, id) ? withSettings(s, stepDial(s.settings, id, dir)) : s);
/** Emergency DOO on; pressed again, the earlier settings return. */
export const toggleEmergency = (s) => (s.before
  ? withSettings(s, s.before, { before: null })
  : withSettings({ ...s, model: pausePacing(s.model, 0) }, emergencySettings(s.settings), { before: s.settings }));
/** Hold the pacing output, or release it. */
export function togglePause(s) {
  const on = !isPaused(s.model);
  return Object.freeze({ ...s, model: pausePacing(s.model, on ? PAUSE_MAX_MS : 0), pauseFrom: on ? s.model.t : null, pauseMs: 0, device: Object.freeze([]) });
}
/** Open every dial (free practice). */
export const unlockAll = (s) => Object.freeze({ ...s, free: true });
export const sessionPaused = (s) => isPaused(s.model);
