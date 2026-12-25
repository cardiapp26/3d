// Ladder (Lewis) diagram model for the ECG simulator. The ladder must show what the
// trace actually draws, so every event is checked against the sampler itself.
import assert from 'node:assert/strict';
import { CLINICAL_CONDITIONS, sampleConditionLeadMv } from '../src/ecg/clinical-ecg-simulator.js';
import { beatPhaseAt, timeAtBeatPhase, ladderSupport, buildSimLadder } from '../src/ecg/ecg-sim-ladder-model.js';
import { drawSimLadder, LADDER_W, LADDER_H } from '../src/ecg/ecg-sim-ladder-draw.js';

const WINDOW_END_SEC = 6;
const MS = 1000;
const cond = (id) => CLINICAL_CONDITIONS.find((c) => c.id === id);
const rrOf = (c) => 60 / c.hr;
const ladderOf = (c, fromSec = 0, toSec = WINDOW_END_SEC) => buildSimLadder(c, { rrSec: rrOf(c), fromSec, toSec });
const prsMs = (L) => L.atrial.filter((a) => a.fate === 'conducted' && a.vIndex !== undefined).map((a) => (L.ventricular[a.vIndex].t - a.t) * MS);
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const gaps = (list) => list.slice(1).map((e, i) => e.t - list[i].t);

// 1. Inverse mapping on the irregular rhythm.
for (const t of [0.37, 2.9, 11.4]) {
  const { beatIdx, phase } = beatPhaseAt(t, 0.508, true);
  near(timeAtBeatPhase(beatIdx + phase, 0.508, true), t, 1e-6, `inverse at ${t}`);
}
assert.equal(timeAtBeatPhase(0.01, 0.508, true), null, 'phase below the mapping start has no time');
near(timeAtBeatPhase(2.5, 0.8, false), 2.0, 1e-12, 'regular inverse is linear');

// 2. Normal sinus: 1:1. P onset to QRS onset is the rhythm's PR; peak to peak is 1 percent of the cycle shorter.
const peakPrMs = (c) => c.pr - 0.01 * rrOf(c) * MS;
const sinusC = cond('normal_sinus');
const sinus = ladderOf(sinusC, 0, 6 * rrOf(sinusC) - 0.001);
assert.equal(sinus.supported, true);
assert.equal(sinus.atrialMode, 'discrete');
assert.equal(sinus.atrial.length, 6);
assert.equal(sinus.ventricular.length, 6);
prsMs(sinus).forEach((pr) => near(pr, peakPrMs(sinusC), 0.2, 'sinus PR'));
assert.ok(sinus.atrial.every((a) => a.origin === 'sinus' && a.fate === 'conducted'));

// 3. First-degree block.
const avb1 = prsMs(ladderOf(cond('avb_1')));
avb1.forEach((pr) => near(pr, peakPrMs(cond('avb_1')), 0.3, 'avb_1 PR'));
assert.ok(avb1[0] > prsMs(sinus)[0]);

// 3b. Atrial parity: the trace draws its P peak where the ladder puts the P, also for a P that
// starts in the previous slot (long PR).
for (const id of ['normal_sinus', 'avb_1', 'sss_pccd_af_scn5a', 'wpw']) {
  const c = cond(id), rr = rrOf(c);
  const mvAt = (t) => { const { beatIdx, phase } = beatPhaseAt(t, rr, false); return sampleConditionLeadMv(c, 'II', phase, beatIdx); };
  const p = ladderOf(c).atrial.find((e) => e.t > rr);
  const STEP = 0.002, HALF = 0.03;
  let best = p.t - HALF;
  for (let t = p.t - HALF; t <= p.t + HALF; t += STEP) if (mvAt(t) > mvAt(best)) best = t;
  near(best, p.t, 2 * STEP, `${id}: trace P peak at the ladder P`);
  assert.ok(mvAt(p.t) > 0.08, `${id}: a P wave is drawn there`);
}

// 3c. Fast bigeminy: the P that starts in the previous slot belongs to the sinus beat, never to the PVC.
{
  const c = cond('pvc_bigeminy'), FAST_HR = 150, P_PHASE = 0.91;   // P centre is -0.09 at this rate
  const mv = (slot) => sampleConditionLeadMv(c, 'II', P_PHASE, slot, FAST_HR);
  assert.ok(mv(1) > 0.08, 'end of the PVC slot: P of the next sinus beat');
  // The end of the sinus slot holds the early PVC and nothing else: a P there would add to the PVC peak.
  near(mv(0), 1.05 * Math.exp(-0.5 * ((P_PHASE - 0.9) / 0.034) ** 2), 0.02, 'PVC alone, no P under it');
}

// 4. Mobitz I over slots 0 to 11.
const mob1c = cond('mobitz_1');
const mob1 = ladderOf(mob1c, 0, 12 * rrOf(mob1c) - 0.001);
assert.equal(mob1.atrial.filter((a) => a.fate === 'conducted').length, 9);
assert.equal(mob1.atrial.filter((a) => a.fate === 'blocked').length, 3);
const mob1Pr = prsMs(mob1);
[180, 240, 280].forEach((pr, i) => near(mob1Pr[i], pr - 0.01 * rrOf(mob1c) * MS, 0.2, `mobitz_1 PR ${i}`));
// The PR is in ms, so a faster rate does not shrink it, and the trace draws each P at the ladder P.
for (const hr of [58, 80]) {
  const rr = 60 / hr, L = buildSimLadder(mob1c, { rrSec: rr, fromSec: 4 * rr, toSec: 12 * rr });
  near(Math.min(...prsMs(L)), 180 - 0.01 * rr * MS, 0.5, `mobitz_1 shortest PR at ${hr}`);
  const mvAt = (t) => { const { beatIdx, phase } = beatPhaseAt(t, rr, false); return sampleConditionLeadMv(mob1c, 'II', phase, beatIdx, hr); };
  for (const a of L.atrial.slice(1, -1)) assert.ok(mvAt(a.t) > 0.08 && mvAt(a.t) > mvAt(a.t - 0.03) - 0.02, `mobitz_1 P drawn at ${a.t.toFixed(2)} (${hr}/min)`);
}
assert.equal(mob1.atrial.filter((a) => a.fate === 'blocked').every((a) => a.vIndex === undefined), true);
assert.equal(beatPhaseAt(mob1.atrial.filter((a) => a.fate === 'blocked')[0].t, rrOf(mob1c), false).beatIdx, 3);

// 5. Mobitz II: 3:2 with constant PR.
const mob2c = cond('mobitz_2');
const mob2 = ladderOf(mob2c, 0, 9 * rrOf(mob2c) - 0.001);
assert.equal(mob2.atrial.length, 9);
assert.equal(mob2.ventricular.length, 6);
const mob2Pr = prsMs(mob2);
mob2Pr.forEach((pr) => near(pr, mob2Pr[0], 1e-6, 'mobitz_2 constant PR'));

// 6. High-grade block: n P per QRS.
const hgc = cond('avb_high_grade');
const hg = ladderOf(hgc, 0, 9 * rrOf(hgc) - 0.001);
assert.equal(hg.atrial.length, 9);
assert.equal(hg.ventricular.length, 9 / hgc.morph.highGrade);
assert.equal(hg.atrial.filter((a) => a.fate === 'conducted').length, 3);

// 7. Complete block: nothing conducted, dissociated P at 1.73 per beat, constant escape.
const chbc = cond('avb_3');
const chb = ladderOf(chbc);
assert.equal(chb.atrial.filter((a) => a.fate === 'conducted').length, 0);
assert.ok(chb.atrial.length > 0 && chb.atrial.every((a) => a.fate === 'dissociated'));
chb.atrial.forEach((a) => near((1.73 * a.t / rrOf(chbc)) % 1, 0.2, 1e-9, 'CHB P phase'));
assert.ok(chb.ventricular.every((v) => v.origin === 'escape'));
gaps(chb.ventricular).forEach((g) => near(g, rrOf(chbc), 1e-9, 'CHB escape RR'));

// 8. Atrial fibrillation: no discrete atrial events, irregular ventricular response.
const af = ladderOf(cond('afib'));
assert.equal(af.atrial.length, 0);
assert.equal(af.atrialMode, 'fibrillation');
assert.ok(af.ventricular.length >= 10);
const afGaps = gaps(af.ventricular);
assert.ok(Math.max(...afGaps) - Math.min(...afGaps) > 0.08, 'AF RR varies');
assert.ok(af.ventricular.every((v) => v.origin === 'af'));

// 9. AF with block: regular escape.
const afchb = ladderOf(cond('afib_chb'));
assert.equal(afchb.atrialMode, 'fibrillation');
assert.ok(afchb.ventricular.length > 0 && afchb.ventricular.every((v) => v.origin === 'escape'));
gaps(afchb.ventricular).forEach((g) => near(g, rrOf(cond('afib_chb')), 1e-9, 'afib_chb RR'));

// 10. Reverse typical flutter: one conducted F per QRS, FR at least 100 ms.
const fl = ladderOf(cond('aflutter_reverse'));
assert.ok(fl.atrial.every((a) => a.kind === 'F' && a.origin === 'flutter'));
fl.ventricular.forEach((_, i) => assert.equal(fl.atrial.filter((a) => a.fate === 'conducted' && a.vIndex === i).length, 1));
prsMs(fl).forEach((fr) => assert.ok(fr >= 100, `FR ${fr}`));

// 10b. Fast flutter (rate slider at 210/min): the conducting F lies in the previous slot, never "all blocked".
for (const hr of [150, 180, 185, 210]) {
  const fast = buildSimLadder(cond('aflutter_reverse'), { rrSec: 60 / hr, fromSec: 0, toSec: 6 });
  const linked = fast.ventricular.filter((v) => v.aIndex !== undefined);
  assert.ok(linked.length >= fast.ventricular.length - 1, `flutter at ${hr}: every QRS but the first has a source`);
  for (const v of linked) {
    const fr = v.t - fast.atrial[v.aIndex].t;
    assert.ok(fr >= 0.1 - 1e-6 && fr < 0.1 + (60 / hr) / 4 + 1e-6, `flutter at ${hr}: FR ${fr}`);
  }
  assert.equal(fast.atrial.filter((a) => a.fate === 'conducted').length >= linked.length, true);
}

// 11. PVCs are premature: coupling 0.6 R-R, full compensatory pause, no P, and the trace peaks where the ladder says.
for (const [id, sinusGap] of [['pvc_bigeminy', 2], ['pvc_couplet', 3]]) {
  const c = cond(id), rr = rrOf(c), L = ladderOf(c, 0, 15 * rr);
  const V = L.ventricular, firsts = V.map((v, i) => i).filter((i) => i > 0 && V[i].origin === 'ectopic' && V[i - 1].origin === 'conducted');
  assert.ok(firsts.length >= 2, `${id}: PVCs present`);
  for (const i of firsts) {
    near((V[i].t - V[i - 1].t) / rr, 0.6, 1e-9, `${id} coupling`);
    const nextSinus = V.slice(i).find((v) => v.origin === 'conducted');
    if (nextSinus) near((nextSinus.t - V[i - 1].t) / rr, sinusGap, 1e-9, `${id} compensatory pause`);
  }
  if (id === 'pvc_couplet') for (const i of firsts) near((V[i + 1].t - V[i].t) / rr, 0.6, 1e-9, 'couplet interval');
  assert.equal(L.atrial.length, V.filter((v) => v.origin === 'conducted').length + (L.atrial.at(-1).t > V.at(-1).t ? 1 : 0), `${id}: only sinus beats have a P`);
  const mvAt = (t) => { const { beatIdx, phase } = beatPhaseAt(t, rr, false); return sampleConditionLeadMv(c, 'II', phase, beatIdx); };
  for (const v of V.filter((e) => e.origin === 'ectopic' && e.t < 14 * rr)) {
    assert.ok(mvAt(v.t) > 0.9 && mvAt(v.t) > mvAt(v.t - 0.04) && mvAt(v.t) > mvAt(v.t + 0.04), `${id}: trace peak at the ladder PVC`);
  }
  for (let k = 1; k < 14; k++) near(mvAt(k * rr - 1e-6), mvAt(k * rr + 1e-6), 0.002, `${id}: no jump at slot ${k}`);
}

// 12. WPW: delta wave precedes the QRS.
const wpw = ladderOf(cond('wpw'));
assert.ok(wpw.ventricular.length > 0);
wpw.atrial.forEach((a) => {
  const v = wpw.ventricular[a.vIndex];
  assert.ok(v.deltaT > a.t && v.deltaT < v.t, 'P to delta is shorter than P to QRS');
});

// 13. Unsupported rhythms and the general contract.
assert.deepEqual(ladderSupport(cond('vfib')), { ok: false, reason: 'chaotic' });
assert.deepEqual(ladderSupport(cond('torsades')), { ok: false, reason: 'chaotic' });
assert.deepEqual(ladderSupport(cond('aflutter_2to1')), { ok: true });
assert.equal(ladderOf(cond('vfib')).supported, false);
assert.equal(ladderOf(cond('vfib')).reason, 'chaotic');
{
  // 2:1 flutter: two F waves per QRS, one conducted.
  const L = ladderOf(cond('aflutter_2to1'));
  const perQrs = L.atrial.length / L.ventricular.length;
  assert.ok(Math.abs(perQrs - 2) < 0.2, `2:1 flutter draws two F waves per QRS, got ${perQrs}`);
  assert.ok(L.atrial.filter((e) => e.fate === 'conducted').length >= L.ventricular.length - 1);
}
const sorted = (list) => list.every((e, i) => i === 0 || list[i - 1].t <= e.t);
const SUPPORTED = CLINICAL_CONDITIONS.filter((c) => ladderSupport(c).ok);
const MIN_CONDUCTION_SEC = 0.04, MAX_CONDUCTION_SEC = 0.40;
for (const c of SUPPORTED) {
  const L = ladderOf(c);
  assert.equal(L.supported, true, c.id);
  assert.ok(sorted(L.atrial) && sorted(L.ventricular), `${c.id} sorted`);
  L.atrial.filter((a) => a.fate === 'conducted' && a.vIndex !== undefined).forEach((a) => {
    const dt = L.ventricular[a.vIndex].t - a.t;
    assert.ok(dt > MIN_CONDUCTION_SEC && dt < MAX_CONDUCTION_SEC, `${c.id} conduction ${dt}`);
  });
}
assert.ok(SUPPORTED.length >= 50);

// 14. Parity with the trace: a slot has a QRS-sized deflection in V5 exactly when it has a V event.
const QRS_FROM = 0.24, QRS_TO = 0.36, PHASE_STEP = 0.002;
const QRS_MIN_MV = 0.2, QUIET_MAX_MV = 0.05;
const peakMv = (c, slot) => {
  let peak = 0;
  for (let p = QRS_FROM; p <= QRS_TO + 1e-9; p += PHASE_STEP) peak = Math.max(peak, Math.abs(sampleConditionLeadMv(c, 'V5', p, slot)));
  return peak;
};
const hasPvc = (c) => Boolean(c.morph?.bigeminy || c.morph?.couplet);
for (const c of SUPPORTED.filter((x) => !hasPvc(x))) {
  const rr = rrOf(c), irr = Boolean(c.morph?.irregular);
  const L = ladderOf(c);
  const withV = new Set(L.ventricular.map((v) => beatPhaseAt(v.t, rr, irr).beatIdx));
  for (let slot = 1; (slot + 1) * rr < WINDOW_END_SEC - 0.5; slot++) {
    const peak = peakMv(c, slot);
    if (withV.has(slot)) assert.ok(peak > QRS_MIN_MV, `${c.id} slot ${slot} has a V event but peak ${peak.toFixed(3)} mV`);
    else assert.ok(peak < QUIET_MAX_MV, `${c.id} slot ${slot} has no V event but peak ${peak.toFixed(3)} mV`);
  }
}

// 14b. The same parity for PVC rhythms, whose early beats lie outside the fixed slot window: every V event
// has a QRS-sized deflection, and no such deflection exists away from a V event.
const QRS_REACH_RR = 0.12, PVC_T_MAX_MV = 0.4;
for (const c of SUPPORTED.filter(hasPvc)) {
  const rr = rrOf(c), V = ladderOf(c).ventricular.map((v) => v.t);
  const mvAt = (t) => { const { beatIdx, phase } = beatPhaseAt(t, rr, false); return Math.abs(sampleConditionLeadMv(c, 'V5', phase, beatIdx)); };
  for (const t of V) assert.ok(mvAt(t) > PVC_T_MAX_MV, `${c.id}: QRS drawn at the V event ${t.toFixed(2)}`);
  for (let t = V[0]; t < V.at(-1); t += 0.002) {
    if (V.every((x) => Math.abs(x - t) > QRS_REACH_RR * rr)) assert.ok(mvAt(t) < PVC_T_MAX_MV, `${c.id}: QRS-sized deflection without a V event at ${t.toFixed(2)}`);
  }
}

// 15. Drawing smoke test with a recording context.
const makeCanvas = () => {
  const calls = [];
  const ctx = new Proxy({}, { get: (_, k) => (...a) => { calls.push([k, ...a]); }, set: () => true });
  return { calls, canvas: { dataset: {}, width: 0, height: 0, getAttribute: () => null, getContext: () => ctx } };
};
const GEOMS = [
  { sweepSec: 5.3, spanSec: 6, x0: 44, usableW: 704, running: false },
  { sweepSec: 14.5, spanSec: 6, x0: 44, usableW: 704, running: true },
  { sweepSec: 7.9, spanSec: 3.2, x0: 44, usableW: 704, running: true },
];
for (const c of CLINICAL_CONDITIONS) {
  for (const lang of ['tr', 'en']) {
    for (const geom of GEOMS) {
      const { canvas, calls } = makeCanvas();
      drawSimLadder(canvas, { cond: c, rrSec: 60 / Math.max(30, c.hr), geom, lang, blind: false });
      assert.ok(calls.length > 0, `${c.id} draws`);
      assert.equal(canvas.dataset.logicalW, String(LADDER_W));
      assert.equal(canvas.dataset.logicalH, String(LADDER_H));
    }
  }
  const blind = makeCanvas();
  drawSimLadder(blind.canvas, { cond: c, rrSec: 60 / Math.max(30, c.hr), geom: GEOMS[0], lang: 'en', blind: true });
  assert.equal(blind.calls.filter((k) => k[0] === 'arc').length, 0, `${c.id} blind draws no dots`);
}
const ectopic = makeCanvas();
drawSimLadder(ectopic.canvas, { cond: cond('pvc_bigeminy'), rrSec: rrOf(cond('pvc_bigeminy')), geom: GEOMS[0], lang: 'en', blind: false });
assert.ok(ectopic.calls.some((k) => k[0] === 'arc'), 'ectopic focus is drawn as a dot');

process.stdout.write('ecg-sim-ladder tests passed\n');
