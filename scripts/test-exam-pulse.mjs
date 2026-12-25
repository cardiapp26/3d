import assert from 'node:assert/strict';
import { CYCLE_SYNC as S } from '../src/cardiac-cycle.js';
import { FINDING_IDS } from '../src/exam-findings.js';
import { LESION_LINKS, linksFor } from '../src/exam-lesion-links.js';
import { physiologyOf } from '../src/exam-physiology.js';
import { CAROTID_CHARACTERS, pulseState } from '../src/exam-pulse.js';
import { examState } from '../src/exam-state.js';
import { SCENARIOS } from '../src/hemo-scenarios.js';
import { JVP_SCENARIOS } from '../src/jvp-physiology.js';

const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-9, `${message}: ${a} vs ${b}`);
const rest = physiologyOf('rest');
const pulse = (lesionId, maneuverId = 'rest', bpm = 72) => pulseState(lesionId, physiologyOf(maneuverId), { bpm });

// Links: every lesion points at existing scenarios; unknown or unlisted lesions fall back to normal
for (const lesionId of FINDING_IDS) {
  const link = linksFor(lesionId);
  assert.ok(SCENARIOS[link.hemoScenario], `${lesionId}: hemodynamic scenario ${link.hemoScenario}`);
  assert.ok(JVP_SCENARIOS.includes(link.jvpScenario), `${lesionId}: JVP scenario ${link.jvpScenario}`);
  assert.equal(link.exact, Boolean(LESION_LINKS[lesionId]?.hemoScenario), `${lesionId}: exact only with its own scenario`);
  assert.ok(Object.isFrozen(link));
}
for (const id of Object.keys(LESION_LINKS)) assert.ok(FINDING_IDS.includes(id), `link for a known lesion: ${id}`);
assert.equal(linksFor('aortic_stenosis').hemoScenario, 'aortic_stenosis_severe');
assert.equal(linksFor('hocm').hemoScenario, 'hocm');
assert.equal(linksFor('vsd').hemoScenario, 'vsd_left_to_right');
assert.equal(linksFor('tricuspid_regurgitation').jvpScenario, 'tr');
assert.deepEqual({ ...linksFor('innocent') }, { hemoScenario: 'normal', jvpScenario: 'normal', exact: false });
assert.deepEqual({ ...linksFor('nope') }, { hemoScenario: 'normal', jvpScenario: 'normal', exact: false });
assert.deepEqual({ ...linksFor('toString') }, { hemoScenario: 'normal', jvpScenario: 'normal', exact: false });

// At rest the blood pressure is the catheterization scenario's aortic pressure, unchanged
for (const lesionId of FINDING_IDS) {
  const { vitals, carotid } = pulse(lesionId);
  const ao = SCENARIOS[linksFor(lesionId).hemoScenario].stations.ao;
  assert.equal(vitals.sbp, ao.systolic, `${lesionId}: systolic`);
  assert.equal(vitals.dbp, ao.diastolic, `${lesionId}: diastolic`);
  assert.equal(vitals.pulsePressure, ao.systolic - ao.diastolic);
  assert.equal(vitals.hr, 72, 'rate at rest is the rate of the cardiac clock');
  assert.ok(CAROTID_CHARACTERS.includes(carotid.character), `${lesionId}: ${carotid.character}`);
  for (let i = 0; i <= 100; i++) {
    const p = carotid.pressure(i / 100);
    // The shared arterial generator may undershoot by a small fraction of a mmHg (spike-and-dome dip).
    assert.ok(p >= vitals.dbp - 0.5 && p <= vitals.sbp + 0.5, `${lesionId}: tracing within the blood pressure`);
  }
}
assert.deepEqual(JSON.parse(JSON.stringify(SCENARIOS.aortic_stenosis_severe.stations.ao)), { systolic: 115, diastolic: 70 }, 'scenario table untouched');

// Carotid character and shape
const trace = lesionId => Array.from({ length: 1001 }, (_, i) => pulse(lesionId).carotid.pressure(i / 1000));
const peakPhase = values => values.indexOf(Math.max(...values)) / 1000;
assert.equal(pulse('normal').carotid.character, 'normal');
assert.equal(pulse('aortic_stenosis').carotid.character, 'parvus_tardus');
assert.equal(pulse('hocm').carotid.character, 'spike_and_dome');
assert.equal(pulse('aortic_regurgitation').carotid.character, 'wide_pulse_pressure');
assert.ok(peakPhase(trace('aortic_stenosis')) > peakPhase(trace('normal')) + 0.03, 'AS: late peak');
assert.ok(peakPhase(trace('hocm')) < peakPhase(trace('normal')), 'HOCM: early spike');
assert.ok(pulse('aortic_regurgitation').vitals.pulsePressure >= 2 * pulse('normal').vitals.pulsePressure, 'AR: wide pulse pressure');
assert.ok(pulse('aortic_regurgitation').vitals.dbp < 60);
// HOCM: a mid-systolic dip between the spike and the dome
const hocm = trace('hocm');
const ejection = hocm.map((p, i) => [i / 1000, p]).filter(([u]) => u >= S.ejectionStart && u < S.ivrStart);
const dips = ejection.filter(([, p], i) => i > 0 && i < ejection.length - 1 && p < ejection[i - 1][1] && p <= ejection[i + 1][1]);
assert.ok(dips.length >= 1, 'HOCM: mid-systolic dip');
assert.ok(ejection.some(([u, p]) => u > dips[0][0] && p > dips[0][1] + 1), 'HOCM: a dome after the dip');
// The carotid upstroke comes after S1
const normal = trace('normal');
const upstroke = normal.findIndex((p, i) => i > S.avClosed * 1000 && p > normal[Math.round(S.avClosed * 1000)] + 2) / 1000;
assert.ok(upstroke > S.avClosed, `upstroke at ${upstroke} after S1 at ${S.avClosed}`);

// Maneuvers move rate and pressure in the taught direction
const [base, strain, grip, release, amyl] = ['rest', 'valsalva_strain', 'handgrip', 'valsalva_release', 'amyl_nitrite'].map(m => pulse('normal', m).vitals);
assert.ok(strain.hr > base.hr && strain.pulsePressure < base.pulsePressure, 'Valsalva strain: faster, narrower pulse pressure');
assert.ok(strain.sbp < base.sbp);
assert.ok(grip.sbp > base.sbp && grip.dbp > base.dbp && grip.hr > base.hr, 'handgrip: pressure and rate rise');
assert.ok(release.sbp > base.sbp && release.hr < base.hr, 'Valsalva release: overshoot and slowing');
assert.ok(amyl.sbp < base.sbp && amyl.hr > base.hr, 'amyl nitrite: pressure falls, rate rises');
for (const lesionId of FINDING_IDS) for (const maneuverId of ['valsalva_strain', 'amyl_nitrite', 'handgrip', 'exercise', 'phenylephrine']) {
  const v = pulse(lesionId, maneuverId).vitals;
  assert.ok(v.dbp >= 20 && v.sbp > v.dbp + 5 && v.sbp < 260 && v.hr >= 30 && v.hr <= 220, `${lesionId}/${maneuverId}: plausible ${v.sbp}/${v.dbp}, ${v.hr}`);
  near(v.pulsePressure, v.sbp - v.dbp, 'pulse pressure');
}
// Brockenbrough-Braunwald-Morrow: after a PVC the pulse pressure falls in HOCM and rises in fixed stenosis
assert.ok(pulse('hocm', 'post_pvc').vitals.pulsePressure < pulse('hocm').vitals.pulsePressure, 'HOCM: narrower after a PVC');
assert.ok(pulse('aortic_stenosis', 'post_pvc').vitals.pulsePressure > pulse('aortic_stenosis').vitals.pulsePressure, 'AS: wider after a PVC');
assert.ok(pulse('normal', 'post_pvc').vitals.pulsePressure > pulse('normal').vitals.pulsePressure);

// Frozen, deterministic, and safe with odd input
const p = pulse('hocm', 'valsalva_strain', 95);
for (const part of [p, p.vitals, p.carotid]) assert.ok(Object.isFrozen(part));
assert.deepEqual(JSON.parse(JSON.stringify(p)), JSON.parse(JSON.stringify(pulse('hocm', 'valsalva_strain', 95))));
assert.equal(pulseState('nope', rest, { bpm: 72 }).vitals.sbp, SCENARIOS.normal.stations.ao.systolic, 'unknown lesion: normal');
assert.equal(pulseState('normal', rest).vitals.hr, 72, 'default rate');
assert.equal(pulseState('normal', rest, { bpm: NaN }).vitals.hr, 72);
assert.equal(pulseState('normal', {}, { bpm: 72 }).vitals.sbp, 115, 'missing determinants count as rest');

// examState carries the pulse and the links
const st = examState({ lesionId: 'aortic_regurgitation', maneuverId: 'handgrip', bpm: 80 });
assert.deepEqual(st.vitals, pulseState('aortic_regurgitation', st.physio, { bpm: 80 }).vitals);
assert.equal(st.carotid.character, 'wide_pulse_pressure');
assert.equal(st.carotid.pressure(0.7), pulseState('aortic_regurgitation', st.physio, { bpm: 80 }).carotid.pressure(0.7));
assert.deepEqual({ ...st.links }, { ...linksFor('aortic_regurgitation') });
for (const part of [st.vitals, st.carotid, st.links]) assert.ok(Object.isFrozen(part));
// The stethoscope does not change the pulse
assert.deepEqual(examState({ lesionId: 'hocm', areaId: 'carotid', piece: 'bell' }).vitals, examState({ lesionId: 'hocm' }).vitals);

console.log('PASS: examination pulse (lesion links, carotid character, blood pressure, maneuvers, Brockenbrough)');
