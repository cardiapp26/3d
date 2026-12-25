// Follow-up console pacing model (src/cied/followup/fu-model.mjs): capture against threshold and
// pulse width, sensing against sensitivity, VVI and DDD timers, mode switch, oversensing pauses.
import assert from 'node:assert/strict';
import { createModelState, runModel, thresholdAt, captures, senses, deviceDue, TIMING } from '../../src/cied/followup/fu-model.mjs';
import { nextRandom } from '../../src/cied/followup/fu-random.mjs';

const lead = (patch = {}) => ({ threshold: 1.0, amplitude: 10, impedance: 600, tAmp: 0, noise: null, ...patch });
const aLead = (patch = {}) => ({ threshold: 0.75, amplitude: 2.5, impedance: 500, ...patch });
const vvi = (patch = {}) => ({ mode: 'VVI', lowerRate: 60, avDelay: 180, a: null, v: { output: 2.5, pw: 0.4, sens: 2.5 }, ...patch });
const ddd = (patch = {}) => ({ mode: 'DDD', lowerRate: 60, avDelay: 180, a: { output: 2.5, pw: 0.4, sens: 0.5 }, v: { output: 2.5, pw: 0.4, sens: 2.5 }, ...patch });
const run = (patient, settings, ms, seed = 5) => runModel(createModelState(patient, seed), ms, { patient, settings });
const of = (events, kind, key, value) => events.filter((e) => e.kind === kind && (key ? e[key] === value : true));
const gaps = (times) => times.slice(1).map((t, i) => t - times[i]);

// Random source is repeatable and in range.
const [r1, s1] = nextRandom(42);
assert.deepEqual(nextRandom(42), [r1, s1]);
assert.ok(r1 >= 0 && r1 < 1);

// Strength-duration: threshold at 0.4 ms is the stated value; longer pulses need less voltage.
assert.equal(thresholdAt(1.0, 0.4), 1.0);
assert.ok(thresholdAt(1.0, 1.0) < 1.0 && thresholdAt(1.0, 0.2) > 1.0, 'longer pulse width lowers the voltage threshold');
assert.equal(captures({ output: 1.0, pw: 0.4 }, lead()), true, 'output at threshold captures');
assert.equal(captures({ output: 0.75, pw: 0.4 }, lead()), false, 'output below threshold does not capture');
assert.equal(captures({ output: 0.75, pw: 1.0 }, lead()), true, 'longer pulse width captures at the same voltage');
assert.equal(captures({ output: 7.5, pw: 1.0 }, null), false, 'no lead, no capture');
// Sensing: a lower sensitivity number senses smaller signals.
assert.equal(senses(2.0, 2.5), false);
assert.equal(senses(2.0, 1.0), true);

// VVI, pacing dependent: one paced beat per lower-rate interval, all captured.
const dependent = { rhythm: { sinusRate: 70, pr: null, escapeRate: null, at: null }, leads: { a: null, v: lead() } };
const paced = run(dependent, vvi(), 10000);
const vp = of(paced.events, 'marker', 'label', 'VP');
assert.ok(vp.length >= 9 && vp.length <= 11, `VVI 60: ~10 paces in 10 s (${vp.length})`);
assert.ok(gaps(vp.map((e) => e.t)).every((g) => g === 1000), 'VVI 60: 1000 ms intervals');
assert.equal(of(paced.events, 'heart', 'beat', 'paced').length, vp.length, 'every pace captured');
assert.equal(vp.at(-1).interval, 1000, 'marker carries the V-V interval');
// Below threshold: spikes without QRS (asystole in a dependent patient).
const lost = run(dependent, vvi({ v: { output: 0.5, pw: 0.4, sens: 2.5 } }), 5000);
assert.ok(of(lost.events, 'stim').length >= 4 && of(lost.events, 'heart', 'beat', 'paced').length === 0, 'loss of capture: no paced QRS');
assert.ok(of(lost.events, 'stim').every((e) => e.captured === false));

// VVI inhibition: an intrinsic rhythm faster than the lower rate is sensed and pacing stops.
const conducted = { rhythm: { sinusRate: 75, pr: 160, escapeRate: 40, at: null }, leads: { a: null, v: lead({ amplitude: 8 }) } };
const inhibited = run(conducted, vvi(), 10000);
assert.equal(of(inhibited.events, 'marker', 'label', 'VP').filter((m) => m.t > 1500).length, 0, 'sensed rhythm inhibits VVI (after the start-up beat)');
assert.ok(of(inhibited.events, 'marker', 'label', 'VS').length >= 11, 'VS markers');
// Undersensing: sensitivity above the R wave, the device paces over the rhythm.
const under = run(conducted, vvi({ v: { output: 2.5, pw: 0.4, sens: 10 } }), 10000);
assert.ok(of(under.events, 'marker', 'label', 'VP').length >= 5, 'undersensing: competitive pacing');

// DDD, complete heart block: AS then VP after the AV delay (P wave tracking).
const chb = { rhythm: { sinusRate: 70, pr: null, escapeRate: null, at: null }, leads: { a: aLead(), v: lead() } };
const tracked = run(chb, ddd(), 10000);
const markers = of(tracked.events, 'marker');
const pairs = markers.map((m, i) => [m, markers[i + 1]]).filter(([m, n]) => m.label === 'AS' && n?.label === 'VP');
assert.ok(pairs.length >= 9, `DDD tracks: AS-VP pairs (${pairs.length})`);
assert.ok(pairs.every(([m, n]) => n.t - m.t === 180), 'AV delay 180 ms after AS');
// DDD, sinus slower than the lower rate: AP then VP, V-A interval = lower-rate interval - AV delay.
const slow = { rhythm: { sinusRate: 45, pr: null, escapeRate: null, at: null }, leads: { a: aLead(), v: lead() } };
const apvp = of(run(slow, ddd(), 10000).events, 'marker').filter((m) => m.label === 'AP' || m.label === 'VP');
const ap = apvp.filter((m) => m.label === 'AP');
assert.ok(ap.length >= 8, 'atrial pacing below the sinus rate');
assert.ok(gaps(ap.map((m) => m.t)).every((g) => g === 1000), 'A-A 1000 ms at 60 bpm');
// Intact conduction with a long AV delay: AS-VS (intrinsic conduction promoted).
const intact = { rhythm: { sinusRate: 72, pr: 200, escapeRate: 40, at: null }, leads: { a: aLead(), v: lead() } };
const shortAvd = of(run(intact, ddd({ avDelay: 150 }), 10000).events, 'marker');
const longAvd = of(run(intact, ddd({ avDelay: 250 }), 10000).events, 'marker');
assert.ok(shortAvd.filter((m) => m.label === 'VP').length >= 10, 'short AV delay paces the ventricle');
assert.equal(longAvd.filter((m) => m.label === 'VP' && m.t > 1500).length, 0, 'AV delay longer than PR: no ventricular pacing');
// Atrial undersensing: P waves not sensed, the device paces the atrium.
const aUnder = of(run(intact, ddd({ a: { output: 2.5, pw: 0.4, sens: 4.0 } }), 10000).events, 'marker');
assert.equal(aUnder.filter((m) => m.label === 'AS').length, 0, 'P wave below sensitivity: no AS');
assert.ok(aUnder.filter((m) => m.label === 'AP').length >= 5, 'AP delivered');

// T-wave oversensing: VS markers after each paced beat lengthen the cycle (pauses).
const twave = { rhythm: { sinusRate: null, pr: null, escapeRate: null, at: null }, leads: { a: null, v: lead({ tAmp: 2 }) } };
const oversensed = of(run(twave, vvi({ v: { output: 2.5, pw: 0.4, sens: 1.0 } }), 10000).events, 'marker');
assert.ok(oversensed.filter((m) => m.label === 'VS').length >= 4, 'T wave sensed as VS');
const fixedT = of(run(twave, vvi({ v: { output: 2.5, pw: 0.4, sens: 2.5 } }), 10000).events, 'marker');
assert.equal(fixedT.filter((m) => m.label === 'VS').length, 0, 'less sensitive: T wave ignored');
assert.equal(TIMING.tWaveDelayPaced > TIMING.vrp, true, 'T wave falls outside the VRP');

// Noise (conductor fracture): noise sensed as VS inhibits pacing, pauses appear.
const fracture = { rhythm: { sinusRate: null, pr: null, escapeRate: null, at: null }, leads: { a: null, v: lead({ noise: { amplitude: 4 } }) } };
const noisy = run(fracture, vvi(), 30000, 9).events;
const beats = of(noisy, 'heart', 'beat', 'paced').map((e) => e.t);
assert.ok(of(noisy, 'noise').length > 10, 'noise spikes');
assert.ok(Math.max(...gaps(beats)) > 1500, 'noise inhibition: a pause longer than the lower-rate interval');

// Mode switch: atrial tachycardia burst switches DDD to non-tracking, then back.
const at = { rhythm: { sinusRate: 70, pr: null, escapeRate: null, at: { startMs: 3000, periodMs: 30000, durationMs: 8000, cycleMs: 190, amplitudeFactor: 0.6 } }, leads: { a: aLead(), v: lead() } };
const ms = run(at, ddd(), 20000).events;
const switchOn = of(ms, 'marker', 'label', 'MS')[0];
assert.ok(switchOn && switchOn.t > 3000 && switchOn.t < 5000, 'mode switch shortly after the burst starts');
assert.ok(of(ms, 'marker', 'label', 'MS-')[0]?.t > 11000, 'mode switch ends after the burst');
const vDuring = of(ms, 'marker', 'label', 'VP').filter((m) => m.t > switchOn.t + 200 && m.t < 11000);
assert.ok(gaps(vDuring.map((m) => m.t)).every((g) => g >= 990), 'no tracking at the atrial rate during mode switch');
assert.equal(deviceDue({ lastV: 0, lastA: 0, aSinceV: null, pendingVp: null, modeSwitched: false }, vvi()).vp, 1000);

// Immutability: the state object returned is frozen and a re-run from the same state is identical.
const start = createModelState(chb, 3);
assert.ok(Object.isFrozen(start));
const a1 = runModel(start, 5000, { patient: chb, settings: ddd() });
const a2 = runModel(start, 5000, { patient: chb, settings: ddd() });
assert.deepEqual(a1.events, a2.events, 'pure: same input, same events');
// Running in chunks gives the same events as one run.
const half = runModel(start, 2500, { patient: chb, settings: ddd() });
const rest = runModel(half.state, 5000, { patient: chb, settings: ddd() });
assert.deepEqual([...half.events, ...rest.events], a1.events, 'chunked run equals one run');

console.log('PASS followup-model: strength-duration capture, sensing vs sensitivity, VVI and DDD timers, AV delay, under/oversensing, noise pauses, mode switch, pure and chunkable');
