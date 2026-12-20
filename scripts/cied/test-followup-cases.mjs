// Follow-up console cases, test procedures and scoring (src/cied/followup/): ids unique, data
// complete, every case solvable (a correct end state scores full marks), the threshold and sensing
// tests on the model, pauses during tests, and the score items.
import assert from 'node:assert/strict';
import { CASES, CASE_SUMMARY, FINDINGS, HANDLING, caseById, chambersOf, pacingDependent } from '../../src/cied/followup/fu-cases.mjs';
import { createModelState, runModel } from '../../src/cied/followup/fu-model.mjs';
import { scoreCheck, suggestedSettings, outputMargin, sensingMargin, WEIGHTS, ASYSTOLE_LIMITS } from '../../src/cied/followup/fu-score.mjs';
import { startThreshold, startSensing, testSettings, feedTest, stopTest, testResult, createPauseTracker, trackPauses, THRESHOLD_STEPS } from '../../src/cied/followup/fu-tests.mjs';
import { OPTIONS, DEVICE_MODES, emergencySettings } from '../../src/cied/followup/fu-options.mjs';
import { createSession, stepSession, interrogate, beginTest, endTest, program, emergency } from '../../src/cied/followup/fu-session.mjs';
import { loadBest, recordBest, caseFromParams, STORAGE_KEY } from '../../src/cied/followup/fu-storage.mjs';
import { batteryStatus } from '../../src/cied/followup/fu-battery.mjs';
import { FU_TEXT } from '../../src/cied/followup/fu-text.mjs';
import { CASE_NOTES } from '../../src/cied/followup/fu-case-notes.mjs';

// ---- Case data ----
assert.equal(CASES.length, 10, 'ten cases');
assert.equal(new Set(CASES.map((c) => c.id)).size, CASES.length, 'ids unique');
assert.ok(CASES.every((c) => /^pm-\d{3}$/.test(c.id)), 'ids pm-NNN');
assert.ok(Object.isFrozen(CASES) && Object.isFrozen(CASES[0].patient.leads), 'case data frozen');
assert.deepEqual(CASE_SUMMARY, CASES.map(({ id, difficulty }) => ({ id, difficulty })), 'summary list: id and difficulty only');
assert.ok(CASE_SUMMARY.every((c) => Object.keys(c).length === 2), 'summary reveals nothing else');
assert.ok(CASES.some((c) => c.device === 'single') && CASES.some((c) => c.device === 'dual'), 'single and dual chamber');
assert.deepEqual([...new Set(CASES.map((c) => c.difficulty))].sort(), [1, 2, 3], 'three difficulty levels');
assert.equal(caseById('pm-003').id, 'pm-003');
assert.equal(caseById('nope'), null);
const required = CASES.flatMap((c) => c.findings.required);
for (const id of ['normal', 'thresholdRise', 'conductorFracture', 'insulationBreach', 'atrialUndersensing', 'ventricularOversensing', 'batteryEri', 'atrialDislodgement', 'ahre', 'unnecessaryRvPacing']) {
  assert.ok(required.includes(id), `a case teaches ${id}`);
}
for (const c of CASES) {
  for (const id of [...c.findings.required, ...c.findings.acceptable]) assert.ok(FINDINGS.includes(id), `${c.id}: finding ${id} listed`);
  for (const id of [...c.handling.required, ...c.handling.acceptable]) assert.ok(HANDLING.includes(id), `${c.id}: handling ${id} listed`);
  assert.equal(c.device === 'single', c.patient.leads.a === null, `${c.id}: single chamber has no atrial lead`);
  assert.equal(Boolean(c.programmed.a), Boolean(c.patient.leads.a), `${c.id}: settings per lead`);
  assert.ok(DEVICE_MODES[c.device].includes(c.programmed.mode), `${c.id}: programmed mode offered`);
  for (const ch of chambersOf(c)) {
    const h = c.history[ch];
    assert.ok(h && h.threshold.length === h.amplitude.length && h.amplitude.length === h.impedance.length, `${c.id}/${ch}: history`);
    assert.ok(OPTIONS.output.includes(c.programmed[ch].output) && OPTIONS.pw.includes(c.programmed[ch].pw), `${c.id}/${ch}: output on the option list`);
    assert.ok((ch === 'a' ? OPTIONS.sensA : OPTIONS.sensV).includes(c.programmed[ch].sens), `${c.id}/${ch}: sensitivity on the option list`);
  }
  for (const lang of ['tr', 'en']) {
    assert.ok(c.vignette[lang] && CASE_NOTES[c.id]?.[lang]?.diagnosis && CASE_NOTES[c.id][lang].explanation, `${c.id}: ${lang} texts`);
    assert.ok(!c.vignette[lang].toLowerCase().includes(CASE_NOTES[c.id][lang].diagnosis.toLowerCase()), `${c.id}: vignette does not name the diagnosis`);
  }
  // The model runs a minute of the case without error and paces or senses.
  const { events } = runModel(createModelState(c.patient, c.seed), 60000, { patient: c.patient, settings: c.programmed });
  assert.ok(events.some((e) => e.kind === 'marker'), `${c.id}: markers`);
}
for (const lang of ['tr', 'en']) {
  for (const id of FINDINGS) assert.ok(FU_TEXT[lang].findings[id], `${lang}: finding label ${id}`);
  for (const id of HANDLING) assert.ok(FU_TEXT[lang].handling[id], `${lang}: handling label ${id}`);
}

// ---- Solvable: the suggested end state with the right picks scores full marks ----
const fullSession = (c, settings = suggestedSettings(c)) => ({
  findings: [...c.findings.required], handling: [...c.handling.required], asystoleMs: 0, settings,
  measured: Object.fromEntries(chambersOf(c).map((ch) => [ch, { threshold: { status: 'measured', value: 1 }, sensing: { status: 'notMeasurable', value: null } }]))
});
for (const c of CASES) {
  const score = scoreCheck(c, fullSession(c));
  assert.equal(score.total, 100, `${c.id}: correct end state scores 100 (${JSON.stringify(score.items.filter((i) => !i.ok))})`);
}

// ---- Score items ----
const rising = caseById('pm-002');
assert.equal(outputMargin(rising, rising.programmed, 'v').ok, false, 'pm-002: programmed output below twice the threshold');
const kept = scoreCheck(rising, fullSession(rising, rising.programmed));
assert.equal(kept.items.find((i) => i.id === 'outputMargin').points, 0, 'leaving a small margin loses the output points');
const longer = { ...rising.programmed, v: { ...rising.programmed.v, output: 3.5, pw: 1.0 } };
assert.equal(outputMargin(rising, longer, 'v').ok, true, 'a longer pulse width can give the margin at a lower voltage');
const twos = caseById('pm-006');
assert.equal(sensingMargin(twos, twos.programmed, 'v').ok, false, 'pm-006: T wave above the sensitivity');
assert.equal(sensingMargin(twos, { v: { ...twos.programmed.v, sens: 8.0 } }, 'v').ok, false, 'too insensitive: R wave margin lost');
assert.equal(sensingMargin(twos, { v: { ...twos.programmed.v, sens: 3.0 } }, 'v').ok, true);
const fracture = caseById('pm-003');
const leftAsIs = scoreCheck(fracture, { ...fullSession(fracture), handling: ['noChange'] });
assert.equal(leftAsIs.items.find((i) => i.id === 'handling').points, WEIGHTS.handling - 10, 'fractured lead left as is: no handling pick points');
const wrongFinding = scoreCheck(fracture, { ...fullSession(fracture), findings: ['conductorFracture', 'batteryEri'] });
assert.equal(wrongFinding.items.find((i) => i.id === 'findings').points, 0, 'a wrong finding cancels a right one');
const acceptable = scoreCheck(fracture, { ...fullSession(fracture), findings: ['conductorFracture', 'ventricularOversensing'] });
assert.equal(acceptable.items.find((i) => i.id === 'findings').points, WEIGHTS.findings, 'acceptable extra finding costs nothing');
const rv = caseById('pm-010');
assert.equal(scoreCheck(rv, fullSession(rv, rv.programmed)).items.find((i) => i.id === 'handling').points, 10, 'pm-010: AV delay left short loses the settings part');
const pauses = (ms) => scoreCheck(rv, { ...fullSession(rv), asystoleMs: ms }).items.find((i) => i.id === 'asystole').points;
assert.equal(pauses(ASYSTOLE_LIMITS.free), WEIGHTS.asystole);
assert.equal(pauses(ASYSTOLE_LIMITS.zero), 0);
assert.ok(pauses(5500) > 0 && pauses(5500) < WEIGHTS.asystole, 'asystole scales between the limits');
const missing = scoreCheck(rv, { ...fullSession(rv), measured: {} });
assert.equal(missing.items.find((i) => i.id === 'thresholds').points, 0, 'no thresholds measured');
assert.equal(missing.total, 100 - WEIGHTS.thresholds - WEIGHTS.sensing);
const emergencyPlan = emergencySettings(rv.programmed);
assert.equal(emergencyPlan.mode, 'VVI');
assert.equal(emergencyPlan.v.output, 7.5);

// ---- Threshold test on the model (pacing-dependent case): steps down, capture lost, stop ----
function runTest(c, test, settings, ms, stopOnLoss) {
  let state = createModelState(c.patient, c.seed), t = test, pauses = createPauseTracker(), now = 0;
  while (now < ms && !t.done) {
    now += 100;
    const out = runModel(state, now, { patient: c.patient, settings: testSettings(t, settings) });
    state = out.state; t = feedTest(t, out.events, now); pauses = trackPauses(pauses, out.events, true);
    if (stopOnLoss && t.firstLoss !== null) t = stopTest(t);
  }
  // Programmed settings return; the next ventricular beat closes a pause that began in the test.
  const after = runModel(state, now + 3000, { patient: c.patient, settings });
  return { test: t, pauses: trackPauses(pauses, after.events, false) };
}
const eri = caseById('pm-007');
// pm-007 without its escape rhythm: a pacing-dependent patient with normal leads.
const dependent = { ...eri, patient: { ...eri.patient, rhythm: { ...eri.patient.rhythm, escapeRate: null } } };
assert.equal(pacingDependent(fracture), true);
const thr = runTest(dependent, startThreshold('v', dependent.programmed, dependent, 0), dependent.programmed, 120000, true);
const thrResult = testResult(thr.test);
assert.equal(thrResult.status, 'measured');
assert.equal(thrResult.value, 0.75, 'threshold = lowest output that captured (lead threshold 0.75 V)');
assert.equal(thrResult.late, false, 'stopped at the first lost beat');
assert.equal(thr.pauses.total, 0, 'stopping at once: no asystole');
const late = runTest(dependent, startThreshold('v', dependent.programmed, dependent, 0), dependent.programmed, 120000, false);
assert.equal(testResult(late.test).late, true, 'test left running to the end');
assert.ok(late.pauses.total > ASYSTOLE_LIMITS.free, 'running on after loss of capture causes asystole in a dependent patient');
const dislodged = caseById('pm-008');
const aThr = runTest(dislodged, startThreshold('a', dislodged.programmed, dislodged, 0), dislodged.programmed, 60000, true);
assert.equal(testResult(aThr.test).status, 'noCapture', 'dislodged atrial lead: no capture at the start output');
assert.equal(testResult(aThr.test).value, THRESHOLD_STEPS[0]);
const early = testResult(stopTest(startThreshold('v', dependent.programmed, dependent, 0)));
assert.equal(early.status, 'notReached', 'stopped before loss: threshold not reached');

// ---- Sensing test: intrinsic R wave measured, or not measurable with asystole ----
const conducted = caseById('pm-010');
const rSense = runTest(conducted, startSensing('v', conducted, 0), conducted.programmed, 20000, false);
assert.equal(testResult(rSense.test).status, 'measured');
assert.ok(Math.abs(testResult(rSense.test).value - conducted.patient.leads.v.amplitude) < 1, 'R wave amplitude measured');
const none = runTest(fracture, startSensing('v', fracture, 0), fracture.programmed, 20000, false);
assert.equal(testResult(none.test).status, 'notMeasurable', 'no intrinsic rhythm: not measurable');
assert.equal(none.test.done, true, 'sensing test ends by itself');
const pSense = runTest(conducted, startSensing('a', conducted, 0), conducted.programmed, 20000, false);
assert.ok(Math.abs(testResult(pSense.test).value - conducted.patient.leads.a.amplitude) < 0.3, 'P wave amplitude measured');

// ---- Session: tests need interrogation, results are kept, emergency stops a test ----
let session = createSession(rv);
assert.equal(beginTest(session, rv, 'threshold', 'v').test, null, 'no test before interrogation');
session = beginTest(interrogate(session), rv, 'threshold', 'v');
for (let i = 0; i < 60 && session.test?.firstLoss === null; i++) session = stepSession(session, rv, 500).session;
session = endTest(session);
assert.equal(session.measured.v.threshold.status, 'measured');
assert.equal(session.measured.v.threshold.value, 0.75, 'pm-010 lead threshold 0.75 V: lowest captured step 0.75 V');
const measuredBefore = session.measured;
session = emergency(beginTest(session, rv, 'threshold', 'v'));
assert.equal(session.measured.v.threshold, measuredBefore.v.threshold, 'an aborted test does not erase a measured threshold');
assert.equal(session.settings.mode, 'VVI');
session = program(session, { mode: 'DDD', v: { output: 2.5, pw: 0.4 } });
assert.equal(session.settings.v.output, 2.5);
assert.equal(session.settings.v.sens, rv.programmed.v.sens, 'chamber patch keeps the other values');
assert.ok(Object.isFrozen(session) && Object.isFrozen(session.settings));

// ---- Storage and route ----
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const store = memory();
let best = loadBest(store);
assert.deepEqual(best, {});
best = recordBest(store, best, 'pm-001', 70).best;
best = recordBest(store, best, 'pm-001', 60).best;
assert.equal(best['pm-001'], 70, 'best kept');
assert.deepEqual(loadBest(store), { 'pm-001': 70 }, `stored under ${STORAGE_KEY}`);
store.setItem(STORAGE_KEY, '{broken');
assert.deepEqual(loadBest(store), {}, 'corrupt storage tolerated');
assert.deepEqual(loadBest({ getItem() { throw new Error('blocked'); } }), {}, 'blocked storage tolerated');
assert.equal(recordBest({ setItem() { throw new Error('quota'); } }, {}, 'pm-002', 50).saved, false);
assert.equal(recordBest(null, {}, 'pm-002', 50).best['pm-002'], 50, 'memory fallback');
assert.equal(caseFromParams(new URLSearchParams('case=pm-003')), 'pm-003');
assert.equal(caseFromParams(new URLSearchParams('case=random')), 'random');
assert.equal(caseFromParams(new URLSearchParams('case=pm-999')), null);
assert.equal(batteryStatus(caseById('pm-007').battery).stage, 'eri');
assert.equal(batteryStatus(caseById('pm-001').battery).stage, 'bol');
assert.ok(batteryStatus(caseById('pm-007').battery).magnetRate < batteryStatus(caseById('pm-001').battery).magnetRate, 'magnet rate drops at ERI');

console.log('PASS followup-cases: 10 frozen cases (ids, labels, texts, model runs), each solvable at 100, score items (margins, picks, asystole, handling), threshold test (measured, late, no capture, not reached), sensing test (measured, not measurable), session, storage, route, battery');
