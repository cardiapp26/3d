// SpO2 pleth strip and cardiac arrest rhythms (asystole, PEA) in the ECG simulator.
// The pleth is derived from the ventricular events of the ladder model, so the checks run the
// real sampler, the real ladder and the real drawing function against a fake canvas.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLINICAL_CONDITIONS, sampleConditionLeadMv, conductionTimeline } from '../src/ecg/clinical-ecg-simulator.js';
import { buildSimLadder, ladderSupport } from '../src/ecg/ecg-sim-ladder-model.js';
import {
  COUNT_AMP_MIN, ECTOPIC_FACTOR, PLETH_TEXT, buildPulses, drawPleth, droppedVentricularRate, hasBeats, perfusionState, plethAt, plethReadoutText, pulseRate, spo2Reading
} from '../src/ecg/ecg-pleth.js';
import { timeAtX } from '../src/ecg/ecg-caliper.js';

const LEADS = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
const EM_DASH = String.fromCharCode(0x2014);
const ASYSTOLE_MAX_MV = 0.03, BEATS = 10, PHASE_STEP = 0.01, BOUNDARY_JUMP_MV = 0.01;
const cond = (id) => CLINICAL_CONDITIONS.find((c) => c.id === id);
const rrOf = (c) => 60 / c.hr;
const WIN = { fromSec: 10, toSec: 70 };
const pulsesOf = (c, rr = rrOf(c), win = WIN) => buildPulses(c, { rrSec: rr, ...win });
const mv = (c, lead, beat, phase) => sampleConditionLeadMv(c, lead, phase, beat, 72);

// 1. Asystole: flat, small, continuous in every lead.
const asys = cond('asystole');
assert.ok(asys && asys.morph.asystole && asys.hr === 0 && asys.cat === 'arrhythmia', 'asystole defined');
for (const lead of LEADS) {
  for (let b = 0; b < BEATS; b++) {
    for (let p = 0; p < 1; p += PHASE_STEP) assert.ok(Math.abs(mv(asys, lead, b, p)) <= ASYSTOLE_MAX_MV, `${lead} flat`);
    const jump = Math.abs(mv(asys, lead, b, 0.9999) - mv(asys, lead, b + 1, 0));
    assert.ok(jump < BOUNDARY_JUMP_MV, `${lead} continuous across beat ${b}`);
  }
}
assert.equal(hasBeats(cond('vfib')), false);
assert.equal(hasBeats(asys), false);
assert.equal(hasBeats(cond('pea')), true);
assert.equal(hasBeats(cond('torsades')), true);
assert.equal(hasBeats(cond('normal_sinus')), true);

// 2. PEA: organised ECG, no pulse.
const pea = cond('pea');
assert.ok(pea && pea.morph.pea && pea.hr === 56 && pea.cat === 'arrhythmia', 'pea defined');
let peak = 0;
for (let p = 0; p < 1; p += 0.005) peak = Math.max(peak, mv(pea, 'II', 3, p));
assert.ok(peak > 0.5, `PEA lead II has a normal QRS (${peak.toFixed(2)} mV)`);
assert.equal(ladderSupport(pea).ok, true);
assert.equal(pulsesOf(pea).length, 0);
for (let t = 0; t < 8; t += 0.05) assert.equal(plethAt(t, pulsesOf(pea)), 0);

// 3. Perfusion states and empty pulses.
for (const [id, state] of [['vfib', 'pulseless'], ['asystole', 'pulseless'], ['pea', 'pulseless'], ['torsades', 'lost'], ['normal_sinus', 'pulsatile']]) {
  assert.equal(perfusionState(cond(id)), state, id);
  const c = cond(id), rr = 60 / (c.hr || 72);
  assert.equal(pulsesOf(c, rr).length === 0, state !== 'pulsatile', `${id} pulses`);
}
assert.equal(ladderSupport(asys).reason, 'chaotic');

// 4. Normal sinus: one pulse per QRS, peak 0.25 to 0.45 s after it, rate equals the heart rate.
const nsr = cond('normal_sinus'), nsrRr = rrOf(nsr);
assert.ok(Math.abs(pulseRate(nsr, nsrRr) - nsr.hr) <= 1, 'NSR pulse rate');
const nsrQrs = buildSimLadder(nsr, { rrSec: nsrRr, ...WIN }).ventricular;
const nsrPulses = pulsesOf(nsr).filter((p) => p.onset >= WIN.fromSec);
assert.equal(nsrPulses.length, nsrQrs.length, 'one pulse per QRS');
for (const q of nsrQrs.slice(2, 12)) {
  let best = { t: 0, v: -1 };
  for (let t = q.t; t < q.t + nsrRr; t += 0.001) { const v = plethAt(t, nsrPulses); if (v > best.v) best = { t, v }; }
  const lag = best.t - q.t;
  assert.ok(lag >= 0.25 && lag <= 0.45, `pulse peak lag ${lag.toFixed(3)} s`);
}

// 5. Bigeminy: pulse deficit.
const big = cond('pvc_bigeminy'), bigRr = rrOf(big);
const bigVentricular = buildSimLadder(big, { rrSec: bigRr, ...WIN }).ventricular.length;
const bigPulse = pulseRate(big, bigRr);
assert.ok(Math.abs(bigPulse - bigVentricular / 2) <= 2, `bigeminy pulse ${bigPulse} vs ventricular ${bigVentricular}`);

// 6. AF: irregular filling gives varying amplitudes, monotone in the preceding R-R.
const af = cond('afib'), afRr = rrOf(af);
const afEvents = buildSimLadder(af, { rrSec: afRr, ...WIN }).ventricular;
const afPulses = pulsesOf(af).filter((p) => p.onset >= WIN.fromSec);
const amps = afPulses.map((p) => p.amp);
assert.ok(Math.max(...amps) - Math.min(...amps) > 0.1, 'AF amplitudes vary');
const pairs = afEvents.slice(1).map((e, i) => ({ rr: e.t - afEvents[i].t, amp: afPulses[i + 1].amp }));
for (const a of pairs) for (const b of pairs) if (a.rr > b.rr) assert.ok(a.amp >= b.amp - 1e-12, 'longer R-R never smaller amp');

// 7. Mobitz II: a dropped beat gives no pulse.
const mob = cond('mobitz_2'), mobRr = rrOf(mob);
const mobL = buildSimLadder(mob, { rrSec: mobRr, ...WIN });
const mobPulse = pulseRate(mob, mobRr);
assert.equal(mobPulse, mobL.ventricular.length, 'pulse rate equals ventricular rate');
assert.ok(mobPulse < mobL.atrial.length, 'below the atrial rate');

// 8. Fast rate: smaller pulse.
const fastAmp = pulsesOf(nsr, 60 / 180).slice(-5)[0].amp;
const slowAmp = pulsesOf(nsr).slice(-5)[0].amp;
assert.ok(fastAmp < slowAmp, `rate 180 amp ${fastAmp.toFixed(2)} < rate 72 amp ${slowAmp.toFixed(2)}`);

// 9. Shape: continuous, with a dicrotic notch and a second local maximum.
const one = [{ onset: 1, amp: 1 }];
let maxStep = 0;
for (let t = 0.5; t < 2.5; t += 0.001) maxStep = Math.max(maxStep, Math.abs(plethAt(t + 0.001, one) - plethAt(t, one)));
assert.ok(maxStep < 0.02, `continuous (max 1 ms step ${maxStep.toFixed(4)})`);
assert.equal(plethAt(1, one), 0);
assert.equal(plethAt(0.5, one), 0);
const series = [];
for (let s = 0.05; s < 0.5; s += 0.002) series.push({ s, v: plethAt(1 + s, one) });
const maxima = series.filter((p, i) => i > 0 && i < series.length - 1 && p.v > series[i - 1].v && p.v > series[i + 1].v);
assert.equal(maxima.length, 2, 'systolic peak and dicrotic wave');
assert.ok(maxima[0].v > maxima[1].v && maxima[1].s > 0.3 && maxima[1].s < 0.42, 'dicrotic wave after the notch');
const sinusPulses = pulsesOf(nsr);
assert.ok(plethAt(sinusPulses[3].onset + 0.14, sinusPulses) > 0.9, 'normal sinus systolic peak');

// 10. Readings.
assert.deepEqual({ ...spo2Reading(nsr, nsrRr) }, { spo2: 97, pulse: 72, state: 'pulsatile' });
assert.equal(spo2Reading(cond('pulmonary_embolism'), rrOf(cond('pulmonary_embolism'))).spo2, 89);
for (const id of ['vfib', 'asystole', 'pea']) assert.deepEqual({ ...spo2Reading(cond(id), 1) }, { spo2: null, pulse: 0, state: 'pulseless' });
assert.deepEqual({ ...spo2Reading(cond('torsades'), 0.3) }, { spo2: null, pulse: 0, state: 'lost' });
assert.equal(plethReadoutText(spo2Reading(nsr, nsrRr), 'tr'), 'SpO₂ %97 · nabız 72/dk');
assert.equal(plethReadoutText(spo2Reading(nsr, nsrRr), 'en'), 'SpO₂ 97% · pulse 72/min');
assert.equal(plethReadoutText(spo2Reading(pea, 1), 'en'), 'No pleth signal · check the pulse');
assert.equal(plethReadoutText(spo2Reading(cond('torsades'), 1), 'tr'), 'Pleth sinyali yok · nabzı kontrol et');

// 10b. A fast narrow rhythm keeps a countable pulse; VT gives small pulses and no number.
for (const hr of [150, 180, 210]) assert.ok(Math.abs(pulseRate(nsr, 60 / hr) - hr) <= 1, `sinus ${hr}: ${pulseRate(nsr, 60 / hr)}`);
const avnrt = cond('avnrt'), vt = cond('mono_vt');
assert.ok(Math.abs(pulseRate(avnrt, rrOf(avnrt)) - avnrt.hr) <= 1, `avnrt ${pulseRate(avnrt, rrOf(avnrt))}`);
assert.deepEqual({ ...spo2Reading(vt, rrOf(vt)) }, { spo2: null, pulse: 0, state: 'weak' });
assert.ok(buildPulses(vt, { rrSec: rrOf(vt), fromSec: 2, toSec: 8 }).every((p) => p.amp > 0.1), 'VT pulses stay visible');
assert.equal(plethReadoutText(spo2Reading(vt, rrOf(vt)), 'en'), 'SpO₂ unreliable · very weak pulse');
for (const c of CLINICAL_CONDITIONS) {
  const r = spo2Reading(c, rrOf(c));
  assert.equal(r.spo2 === null, r.pulse === 0, `${c.id}: a saturation value needs a counted pulse`);
}

// 10c. The VT threshold is stable: no rate gives a half-counted pulse.
for (let hr = 140; hr <= 160; hr++) {
  const n = pulseRate(vt, 60 / hr);
  assert.ok(n === 0 || Math.abs(n - hr) <= 1, `vt ${hr}: ${n}`);
}

// 10d. AV block: ventricular rate next to the atrial rate, equal to the pulse; null without dropped beats.
for (const id of ['mobitz_1', 'mobitz_2', 'avb_high_grade']) {
  const c = cond(id), v = droppedVentricularRate(c, rrOf(c));
  assert.ok(v > 0 && v < c.hr, `${id} ventricular ${v}`);
  assert.equal(v, pulseRate(c, rrOf(c)), id);
}
for (const c of [nsr, asys, cond('afib')]) assert.equal(droppedVentricularRate(c, 1), null, c.id);

// 11. Drawing: the line follows plethAt on the caliper time axis and leaves the sweep gap open.
function fakeCanvas() {
  const points = [], fills = [];
  const ctx = {
    setTransform() {}, fillRect() {}, strokeRect() {}, beginPath() {}, stroke() {},
    fillText(text) { fills.push({ text, color: this.fillStyle }); },
    moveTo(x, y) { points.push({ x, y, move: true }); },
    lineTo(x, y) { points.push({ x, y, move: false }); },
  };
  return { points, fills, canvas: { width: 0, height: 0, dataset: {}, getContext: () => ctx } };
}
const drawn = (c, geom, lang = 'en') => {
  const fake = fakeCanvas();
  drawPleth(fake.canvas, { cond: c, rrSec: 60 / (c.hr || 72), geom, lang });
  return fake;
};
const geomAt = (sweepSec, spanSec = 6, running = true) => ({ sweepSec, spanSec, x0: 44, usableW: 704, running });
for (const geom of [geomAt(8), geomAt(2.5), geomAt(8, 3.2), geomAt(8, 6, false)]) {
  const { points } = drawn(nsr, geom);
  const pulses = buildPulses(nsr, { rrSec: nsrRr, fromSec: 0, toSec: geom.sweepSec });
  const base = Math.max(...points.map((p) => p.y)), top = Math.min(...points.map((p) => p.y));
  assert.ok(base - top > 25, 'visible pulses');
  const scale = points.map((p) => ({ v: plethAt(timeAtX(p.x, geom), pulses), dy: base - p.y })).filter((p) => p.v > 0.2 && p.v < 1);
  const ratio = scale[0].dy / scale[0].v;
  assert.ok(scale.length > 20 && scale.every((p) => Math.abs(p.dy - p.v * ratio) < 0.5), `line follows plethAt ${JSON.stringify(geom)}`);
  for (const p of points) assert.notEqual(timeAtX(p.x, geom), null, 'nothing drawn in the gap');
}
for (const c of [pea, asys, cond('vfib'), cond('torsades')]) {
  const { points, fills } = drawn(c, geomAt(8));
  assert.ok(points.length > 100 && new Set(points.map((p) => p.y)).size === 1, `${c.id} flat line`);
  assert.ok(fills.some((f) => f.text === 'No pleth signal · check the pulse' && f.color === '#dc2626'), `${c.id} alarm text`);
}
assert.ok(drawn(cond('pulmonary_embolism'), geomAt(8)).fills.some((f) => f.text.includes('89%') && f.color === '#dc2626'), 'SpO2 below 90 alarms');

// 12. Every condition gives finite values.
for (const c of CLINICAL_CONDITIONS) {
  const rr = 60 / (c.hr || 72);
  const pulses = buildPulses(c, { rrSec: rr, fromSec: 2, toSec: 12 });
  for (let t = 0; t < 12; t += 0.37) assert.ok(Number.isFinite(plethAt(t, pulses)), `${c.id} finite`);
  const r = spo2Reading(c, rr);
  assert.ok(Number.isFinite(r.pulse) && r.pulse >= 0, `${c.id} pulse`);
  assert.ok(r.spo2 === null || Number.isFinite(r.spo2), `${c.id} spo2`);
  assert.ok(Object.isFrozen(pulses));
}

// 13. No em dash in the new module or its texts.
assert.ok(!readFileSync(new URL('../src/ecg/ecg-pleth.js', import.meta.url), 'utf8').includes(EM_DASH));
assert.ok(!JSON.stringify(PLETH_TEXT, (_, v) => (typeof v === 'function' ? v(97, 72) : v)).includes(EM_DASH));
assert.ok(COUNT_AMP_MIN > ECTOPIC_FACTOR, 'counting threshold sits above the ectopic pulse');

// 14. Asystole has no conduction sequence.
for (const id of ['asystole', 'vfib', 'torsades']) {
  assert.equal(conductionTimeline(cond(id)).chaotic, true);
  assert.equal(conductionTimeline(cond(id)).atrial, 'none', `${id} has no sinus stage`);
}
assert.ok(conductionTimeline(cond('avb_high_grade')).dropped(1) && !conductionTimeline(cond('avb_high_grade')).dropped(0));
assert.equal(conductionTimeline(pea).chaotic, false);

console.log('ecg-pleth tests passed');
