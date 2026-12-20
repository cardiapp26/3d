// Ghost sinus comparison overlay for the ECG simulator. The ghost must line up beat for beat
// with the active trace, so alignment is checked against the real sampler.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLINICAL_CONDITIONS, sampleConditionLeadMv } from '../src/ecg/clinical-ecg-simulator.js';
import { beatPhaseAt } from '../src/ecg/ecg-sim-ladder-model.js';
import {
  GHOST_STYLE, GHOST_LABELS, NSR_RR_SEC, NSR_ID,
  ghostAvailable, ghostTiming, ghostMvAt, ghostLegendText, drawGhostTrace
} from '../src/ecg/ecg-ghost-trace.js';

const LEAD = 'II';
const SCAN_STEP = 0.002;
const STEP_TOL = SCAN_STEP + 1e-9; // one sample step, with float slack
const WINDOW_SEC = 6;
const QRS_FROM = 0.2, QRS_TO = 0.4;
const cond = (id) => CLINICAL_CONDITIONS.find((c) => c.id === id);
const rrOf = (c) => 60 / c.hr;
const nsr = cond(NSR_ID);
const deps = (timing) => ({ nsrCond: nsr, lead: LEAD, timing, sampler: sampleConditionLeadMv, phaseMapper: beatPhaseAt });

// Highest sample inside each beat's QRS phase window, keyed by beat index.
function qrsPeaks(mvAt, rrSec, irregular) {
  const best = new Map();
  for (let t = 0; t < WINDOW_SEC; t += SCAN_STEP) {
    const { beatIdx, phase } = beatPhaseAt(t, rrSec, irregular);
    if (phase < QRS_FROM || phase > QRS_TO) continue;
    const mv = mvAt(t);
    if (!best.has(beatIdx) || mv > best.get(beatIdx).mv) best.set(beatIdx, { t, mv });
  }
  return best;
}
const realMv = (c, rr) => (t) => { const { beatIdx, phase } = beatPhaseAt(t, rr, Boolean(c.morph?.irregular)); return sampleConditionLeadMv(c, LEAD, phase, beatIdx, 60 / rr); };

// 1. Availability.
for (const mode of ['12lead', 'skillstat', 'compass', 'study']) {
  assert.deepEqual({ ...ghostAvailable({ mode, condId: 'afib' }) }, { visible: false, enabled: false }, `${mode} hidden`);
}
assert.deepEqual({ ...ghostAvailable({ mode: 'simulator', condId: NSR_ID }) }, { visible: true, enabled: false });
assert.deepEqual({ ...ghostAvailable({ mode: 'simulator', condId: 'afib' }) }, { visible: true, enabled: true });

// 2. Timing.
const afib = cond('afib');
const avb1 = cond('avb_1');
assert.ok(afib && avb1 && nsr, 'conditions exist');
assert.equal(ghostTiming(afib, rrOf(afib)).irregular, true);
assert.equal(ghostTiming(afib, rrOf(afib)).rrSec, rrOf(afib));
for (const id of ['vfib', 'torsades']) {
  const c = CLINICAL_CONDITIONS.find((x) => x.id === id || x.morph?.[id === 'vfib' ? 'vfib' : 'torsades']);
  assert.ok(c, `${id} exists`);
  const t = ghostTiming(c, 0.4);
  assert.equal(t.fixedRate, true);
  assert.equal(t.rrSec, NSR_RR_SEC);
  assert.equal(t.irregular, false);
}
const regular = ghostTiming(avb1, rrOf(avb1));
assert.deepEqual({ ...regular }, { rrSec: rrOf(avb1), irregular: false, fixedRate: false });

// 3. QRS alignment for avb_1.
{
  const rr = rrOf(avb1);
  const real = qrsPeaks(realMv(avb1, rr), rr, false);
  const timing = ghostTiming(avb1, rr);
  const ghost = qrsPeaks((t) => ghostMvAt(t, deps(timing)), rr, false);
  assert.ok(real.size >= 3);
  for (const [idx, p] of real) assert.ok(Math.abs(p.t - ghost.get(idx).t) <= STEP_TOL, `avb_1 R peak ${idx}`);
}

// 4. AF: irregular beat mapping is shared.
{
  const rr = rrOf(afib);
  const real = qrsPeaks(realMv(afib, rr), rr, true);
  const ghost = qrsPeaks((t) => ghostMvAt(t, deps(ghostTiming(afib, rr))), rr, true);
  assert.ok(real.size >= 5);
  for (const [idx, p] of real) assert.ok(Math.abs(p.t - ghost.get(idx).t) <= STEP_TOL, `AF R peak ${idx}`);
}

// 5. NSR at its own rate equals the sampler.
{
  const rr = rrOf(nsr), timing = ghostTiming(nsr, rr);
  for (const t of [0.13, 0.52, 1.7, 4.04]) {
    const { beatIdx, phase } = beatPhaseAt(t, rr, false);
    assert.equal(ghostMvAt(t, deps(timing)), sampleConditionLeadMv(nsr, LEAD, phase, beatIdx, 60 / rr));
  }
}

// 6. Null time.
assert.equal(ghostMvAt(null, deps(ghostTiming(nsr, rrOf(nsr)))), null);

// 7. Legend text.
const [tr, en, trFixed, enFixed] = [ghostLegendText('tr', false), ghostLegendText('en', false), ghostLegendText('tr', true), ghostLegendText('en', true)];
assert.ok(tr && en && trFixed && enFixed);
assert.notEqual(tr, en);
assert.notEqual(tr, trFixed);
assert.notEqual(en, enFixed);

// 8. Drawing with a recording context.
{
  const calls = [];
  const rec = (name) => (...args) => { calls.push([name, ...args]); };
  const ctx = {
    save: rec('save'), restore: rec('restore'), beginPath: rec('beginPath'), stroke: rec('stroke'),
    moveTo: rec('moveTo'), lineTo: rec('lineTo'), setLineDash: rec('setLineDash'), fillText: rec('fillText'),
    measureText: (s) => ({ width: s.length })
  };
  const GAP_FROM = 20, GAP_TO = 30;
  drawGhostTrace(ctx, {
    xFrom: 10, xTo: 50, step: 1, yMid: 100, pxPerMv: 40,
    mvAt: () => 0.5, timeAt: (x) => (x >= GAP_FROM && x < GAP_TO ? null : x / 10),
    legend: { xRight: 200, y: 36, text: tr }
  });
  const names = calls.map((c) => c[0]);
  assert.ok(names.indexOf('save') < names.indexOf('setLineDash'), 'save before setLineDash');
  assert.equal(names.at(-1), 'restore');
  assert.equal(names.filter((n) => n === 'save').length, names.filter((n) => n === 'restore').length);
  const trace = calls.filter((c) => (c[0] === 'moveTo' || c[0] === 'lineTo') && c[2] === 100 - 0.5 * 40);
  assert.ok(trace.some((c) => c[0] === 'moveTo' && c[1] === GAP_TO), 'moveTo after the gap');
  assert.ok(!trace.some((c) => c[0] === 'lineTo' && c[1] >= GAP_FROM && c[1] < GAP_TO), 'no lineTo inside the gap');
  assert.ok(trace.some((c) => c[0] === 'lineTo' && c[1] === GAP_FROM - 1), 'trace drawn before the gap');
  assert.deepEqual(calls.find((c) => c[0] === 'setLineDash')[1], [...GHOST_STYLE.dash]);
}

// 9. No em dash in the module source.
assert.ok(!readFileSync(new URL('../src/ecg/ecg-ghost-trace.js', import.meta.url), 'utf8').includes('\u2014'), 'no em dash');

// 10. Frozen exports.
for (const obj of [GHOST_STYLE, GHOST_STYLE.dash, GHOST_LABELS, GHOST_LABELS.tr, GHOST_LABELS.en, ghostTiming(afib, 0.5), ghostAvailable({ mode: 'simulator', condId: 'afib' })]) {
  assert.ok(Object.isFrozen(obj));
}

console.log('ecg-ghost tests passed');
