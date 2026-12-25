// Temporary pacemaker simulator (src/cied/temp/): box timing in every mode, inhibition, tracking,
// PVARP, blanking and crosstalk, capture, noise, PAUSE; pressure effects; dials and locks; every
// case can be solved with its own open dials and shows its problem first; TR / EN text.
import assert from 'node:assert/strict';
import { createModelState, runModel, dueTimes, pausePacing, vaInterval, TIMING, CROSSTALK_MV_PER_MA } from '../../src/cied/temp/tp-model.mjs';
import { createMonitor, runMonitor, numbers, pulseOf } from '../../src/cied/temp/tp-monitor.mjs';
import { DIALS, DIAL_IDS, dialUsed, stepDial, emergencySettings } from '../../src/cied/temp/tp-settings.mjs';
import { SCENARIOS } from '../../src/cied/temp/tp-scenarios.mjs';
import { createSession, stepSession, turnDial, toggleEmergency, togglePause, unlockAll, dialOpen, sessionPaused, PAUSE_MAX_MS } from '../../src/cied/temp/tp-session.mjs';
import { createTrace, writer, keep, oldest, frameAt, lampOn, HISTORY_MS } from '../../src/cied/temp/tp-trace.mjs';
import { TP_TEXT } from '../../src/cied/temp/tp-text.mjs';

const base = Object.freeze({ mode: 'DDD', rate: 80, aOut: 10, vOut: 10, aSens: 0.5, vSens: 2, av: 160, pvarp: 300 });
const heart = (rhythm, patch = {}) => ({ rhythm: { kind: 'sinus', rate: 60, pr: null, escape: null, ...rhythm }, aAmp: 2, vAmp: 8, aThreshold: 3, vThreshold: 3, ...patch });
const run = (patient, patch, ms = 20000) => runModel(createModelState(patient, 3), ms, { patient, settings: { ...base, ...patch } }).events;
const of = (events, kind, ch, test = () => true) => events.filter((e) => e.kind === kind && e.ch === ch && test(e));
const gaps = (list) => list.slice(1).map((e, i) => Math.round(e.t - list[i].t));
const near = (list, value, what, tol = 1) => assert.ok(list.length > 3 && list.every((x) => Math.abs(x - value) <= tol), `${what}: ${list}`);

// Lower rate and AV interval.
const block = heart({});
near(gaps(of(run(block, { mode: 'VVI' }), 'stim', 'V')), 750, 'VVI 80: 750 ms');
{
  const e = run(block, {}), a = of(e, 'stim', 'A').slice(1), v = of(e, 'stim', 'V').slice(1);
  near(gaps(v), 750, 'DDD 80: 750 ms');
  near(a.slice(0, 8).map((x) => v.find((y) => y.t > x.t).t - x.t), 160, 'AV interval');
  assert.equal(vaInterval(base), 590);
}
// Inhibition by own beats; a demand box stays silent, an asynchronous one does not.
const own = heart({ rate: 90, pr: 140 });
assert.equal(of(run(own, { mode: 'VVI' }), 'stim', 'V', (e) => e.t > 1500).length, 0, 'own rhythm inhibits VVI');
near(gaps(of(run(own, { mode: 'VOO' }), 'stim', 'V')), 750, 'VOO ignores own beats');
assert.ok(of(run(own, { mode: 'DOO' }), 'sense', 'V').length === 0, 'DOO senses nothing');
assert.equal(run(own, { mode: 'ODO' }).filter((e) => e.kind === 'stim').length, 0, 'ODO paces nothing');
assert.ok(of(run(own, { mode: 'ODO' }), 'sense', 'V').length > 20);
assert.equal(of(run(own, { mode: 'AAI' }), 'stim', 'A', (e) => e.t > 1500).length, 0, 'own P waves inhibit AAI');
near(gaps(of(run(heart({ rate: 45, pr: 150 }), { mode: 'AAI' }), 'stim', 'A').slice(1)), 750, 'AAI paces a slow atrium');
// Tracking in DDD, not in DDI; upper tracking rate; PVARP hides an early P wave.
near(gaps(of(run(heart({ rate: 100 }), {}), 'stim', 'V').slice(1)), 600, 'DDD tracks 100/min');
near(gaps(of(run(heart({ rate: 100 }), { mode: 'DDI' }), 'stim', 'V').slice(1)), 750, 'DDI does not track');
assert.ok(gaps(of(run(heart({ rate: 150 }), { pvarp: 150, av: 100 }), 'stim', 'V')).every((g) => g >= 60000 / TIMING.upperRate - 1), 'upper tracking rate');
assert.ok(of(run(heart({ rate: 100 }), { pvarp: 500 }), 'sense', 'A').length < of(run(heart({ rate: 100 }), {}), 'sense', 'A').length, 'a long PVARP hides P waves');
// Capture, undersensing, noise, crosstalk.
assert.ok(of(run(block, { mode: 'VVI', vOut: 2 }), 'stim', 'V').every((e) => !e.captured), 'below threshold: no capture');
assert.ok(of(run(block, { mode: 'VVI', vOut: 3 }), 'stim', 'V').every((e) => e.captured), 'at threshold: capture');
near(gaps(of(run(own, { mode: 'VVI', vSens: 10 }), 'stim', 'V')), 750, 'undersensing: stimuli ignore the QRS');
const noisy = heart({}, { noise: { startMs: 2000, periodMs: 60000, burstMs: 5000, gapMs: 90, amplitude: 1 } });
assert.equal(of(run(noisy, { mode: 'VVI', vSens: 0.5 }), 'stim', 'V', (e) => e.t > 2100 && e.t < 7000).length, 0, 'noise inhibits');
assert.ok(of(run(noisy, { mode: 'VVI', vSens: 2 }), 'stim', 'V', (e) => e.t > 2100 && e.t < 7000).length >= 6, 'less sensitive: noise ignored');
assert.ok(20 * CROSSTALK_MV_PER_MA > 1.5 && 10 * CROSSTALK_MV_PER_MA < 1);
assert.equal(of(run(block, { aOut: 20, vSens: 0.8 }), 'stim', 'V').length, 0, 'crosstalk inhibits V pacing');
assert.ok(TIMING.crosstalkDelay > TIMING.vBlank);
// AF: no atrial capture, f waves tracked only when sensed.
const af = heart({ kind: 'af', rate: 82 });
assert.ok(of(run(af, { rate: 90 }), 'stim', 'A').every((e) => !e.captured), 'AF: the atrium is not captured');
assert.equal(of(run(af, {}), 'sense', 'A').length, 0);
assert.ok(of(run(af, { aSens: 0.2 }), 'sense', 'A').length > 10, 'very sensitive A channel senses f waves');
// PAUSE holds every stimulus, then pacing resumes.
{
  const ctx = { patient: block, settings: base }, a = runModel(createModelState(block, 1), 5000, ctx).state;
  const held = pausePacing(a, 4000);
  assert.deepEqual(dueTimes(held, base), { a: Infinity, v: Infinity });
  const e = runModel(held, 15000, ctx).events.filter((x) => x.kind === 'stim');
  assert.ok(e[0].t >= 9000 && e.length > 5, 'no stimulus during the pause, pacing after it');
}
// Same seed, any step size: same events.
{
  const ctx = { patient: af, settings: base }; let s = createModelState(af, 3), parts = [];
  for (let t = 37; t < 20037; t += 37) { const o = runModel(s, Math.min(t, 20000), ctx); s = o.state; parts.push(...o.events); }
  assert.deepEqual(parts, runModel(createModelState(af, 3), 20000, ctx).events);
}

// Pressure: filling, synchrony and activation route.
const hemo = SCENARIOS[1].patient.hemo, beat = { rr: 700, synced: true, beat: 'conducted' };
assert.ok(pulseOf({ ...beat, rr: 350 }, hemo) < pulseOf(beat, hemo) && pulseOf({ ...beat, synced: false }, hemo) < pulseOf(beat, hemo) && pulseOf({ ...beat, beat: 'paced' }, hemo) < pulseOf(beat, hemo));
{
  const flat = runMonitor(createMonitor(hemo), [], 6000, hemo), n = numbers(flat, hemo);
  assert.ok(n.asystole && n.hr === 0 && n.map < 30, 'no beats: asystole and falling pressure');
}

// Dials.
assert.equal(stepDial(base, 'rate', 1).rate, 85);
assert.equal(stepDial({ ...base, rate: 180 }, 'rate', 1).rate, 180);
for (const id of DIAL_IDS) assert.equal(typeof dialUsed(id, 'VVI'), 'boolean');
assert.deepEqual([dialUsed('aOut', 'VVI'), dialUsed('vSens', 'DOO'), dialUsed('pvarp', 'DDD')], [false, false, true]);
assert.equal(emergencySettings(base).mode, 'DOO');

// Cases: valid settings, bilingual, and solvable step by step.
const go = (s, ms) => stepSession(s, ms).session;
const set = (s, id, value) => {
  assert.ok(dialOpen(s, id), `${id} is open`);
  const list = DIALS[id]; let next = s;
  for (let n = list.indexOf(value) - list.indexOf(s.settings[id]); n !== 0; n -= Math.sign(n)) next = turnDial(next, id, Math.sign(n));
  return next;
};
const vitals = (s) => numbers(s.monitor, s.scenario.patient.hemo);
const pauseLook = (s) => go(togglePause(s), 5000);
const SOLVE = {
  af: [pauseLook, (s) => go(set(togglePause(s), 'rate', 110), 15000), (s) => go(set(s, 'rate', 60), 20000)],
  sync: [pauseLook, (s) => go(set(set(togglePause(s), 'mode', 'DDD'), 'rate', 70), 15000)],
  capture: [(s) => go(set(s, 'vOut', 10), 12000), (s) => go(set(s, 'vOut', 6), 5000), (s) => go(set(s, 'vOut', 14), 12000)],
  undersensing: [(s) => go(set(s, 'vSens', 3), 12000), (s) => go(set(s, 'vSens', 1.5), 12000)],
  oversensing: [(s) => go(toggleEmergency(s), 10000), (s) => go(set(toggleEmergency(s), 'vSens', 2), 15000)],
  crosstalk: [(s) => go(set(s, 'aOut', 9), 12000), (s) => go(set(s, 'vSens', 2), 12000)]
};
const bilingual = (x) => assert.ok(x.tr && x.en);
assert.equal(new Set(SCENARIOS.map((s) => s.id)).size, SCENARIOS.length);
for (const c of SCENARIOS) {
  [c.title, c.vignette, c.question.text, c.question.why, ...c.question.options, ...c.tasks.map((k) => k.text)].forEach(bilingual);
  assert.ok(c.question.options[c.question.answer]);
  for (const id of DIAL_IDS) assert.ok(DIALS[id].includes(c.settings[id]), `${c.id} ${id} on the dial`);
  let s = go(createSession(c), 20000);
  const before = vitals(s);
  assert.deepEqual(s.done, [], `${c.id}: nothing done without the learner`);
  SOLVE[c.id].forEach((step, i) => { s = step(s); assert.equal(s.done.length, i + 1, `${c.id}: task ${c.tasks[i].id}`); });
  assert.ok(vitals(s).sys > before.sys + 2, `${c.id}: the systolic pressure improves (${before.sys} to ${vitals(s).sys})`);
}
// Locks, free practice, emergency restores the settings, PAUSE releases itself.
{
  const s = createSession(SCENARIOS[0]);
  assert.equal(turnDial(s, 'mode', 1), s, 'locked dial does not move');
  assert.notEqual(turnDial(unlockAll(s), 'mode', 1).settings.mode, 'DDD');
  const e = toggleEmergency(s);
  assert.equal(e.settings.mode, 'DOO'); assert.equal(turnDial(e, 'rate', 1), e);
  assert.equal(toggleEmergency(e).settings, s.settings);
  assert.equal(sessionPaused(toggleEmergency(togglePause(s))), false, 'emergency ends a pause');
  assert.equal(sessionPaused(go(togglePause(s), PAUSE_MAX_MS + 100)), false);
}
// Trace store: bounded history that can be looked up.
{
  const trace = createTrace(); let s = createSession(SCENARIOS[1]);
  for (let i = 0; i < 600; i++) { const o = stepSession(s, 100, writer(trace)); s = o.session; keep(trace, o.events, s.monitor); }
  assert.equal(trace.time, 60000); assert.ok(oldest(trace) >= 60000 - HISTORY_MS && trace.frames.length < 420);
  assert.equal(frameAt(trace, 50050).t, 50000);
  const stim = trace.events.findLast((e) => e.kind === 'stim');
  assert.ok(lampOn(trace, stim.t + 50, 'stim', 'V', 140) && !lampOn(trace, stim.t - 1, 'stim', 'V', 100));
}
const shape = (x) => (x && typeof x === 'object' ? Object.keys(x).map((k) => [k, shape(x[k])]) : typeof x);
assert.deepEqual(shape(TP_TEXT.tr), shape(TP_TEXT.en), 'same text keys');
console.log(`PASS cied-temp: 8 modes, inhibition, tracking, PVARP, blanking, crosstalk, capture, noise, PAUSE, pressure, dials and locks, ${SCENARIOS.length} solvable cases, trace store, TR/EN`);
