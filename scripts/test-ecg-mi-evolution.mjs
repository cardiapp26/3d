// MI time evolution selector: stage transforms checked against the real sampler.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLINICAL_CONDITIONS, sampleConditionLeadMv } from '../src/ecg/clinical-ecg-simulator.js';
import {
  MI_STAGES, MI_DEFAULT_STAGE, miEvolutionSupport, applyMiStage, miStageFor, miStageNote, miStagePearlHtml,
  miStagePillsHtml
} from '../src/ecg/ecg-mi-evolution.js';

const MODULE_URL = new URL('../src/ecg/ecg-mi-evolution.js', import.meta.url);
const EM_DASH = String.fromCharCode(0x2014);
const STEP = 0.002;
// Baseline is the PR segment: phase 0.05 sits on the P wave in some leads (V2 reads about +0.1 mV there).
const ST_PHASE = 0.37, BASE_PHASE = 0.20;
const T_FROM = 0.44, T_TO = 0.56;
const Q_FROM = 0.26, Q_TO = 0.295;
const FLAT_TOL = 0.03;
const cond = (id) => CLINICAL_CONDITIONS.find((c) => c.id === id);
const mvAt = (c, lead) => (phase) => sampleConditionLeadMv(c, lead, phase, 0, c.hr);
const st = (c, lead) => mvAt(c, lead)(ST_PHASE) - mvAt(c, lead)(BASE_PHASE);
function extreme(c, lead, from, to, pick) {
  const f = mvAt(c, lead);
  let best = f(from);
  for (let p = from; p <= to; p += STEP) best = pick(best, f(p));
  return best;
}
const tPeak = (c, lead) => extreme(c, lead, T_FROM, T_TO, Math.max);
const tMin = (c, lead) => extreme(c, lead, T_FROM, T_TO, Math.min);
const qMin = (c, lead) => extreme(c, lead, Q_FROM, Q_TO, Math.min);
const at = (id, stage) => applyMiStage(cond(id), stage);
const STEMI_IDS = ['anterior_stemi', 'inferior_stemi', 'rv_mi', 'lateral_stemi'];

// 1. Stage list and module hygiene.
assert.deepEqual(MI_STAGES.map((s) => s.id), ['hyperacute', 'acute', 'subacute', 'chronic']);
assert.equal(MI_DEFAULT_STAGE, 'acute');
for (const s of MI_STAGES) {
  assert.ok(s.tr && s.en && s.tr !== s.en, `${s.id} labels`);
  assert.ok(miStageNote(s.id, 'tr') && miStageNote(s.id, 'en') && miStageNote(s.id, 'tr') !== miStageNote(s.id, 'en'), `${s.id} note`);
}
assert.ok(!readFileSync(MODULE_URL, 'utf8').includes(EM_DASH), 'no em dash in module');

// 2. Support.
for (const id of STEMI_IDS) assert.equal(miEvolutionSupport(cond(id)), true, id);
for (const id of ['posterior_mi', 'sgarbossa_lbbb', 'de_winter', 'wellens', 'normal_sinus']) {
  assert.equal(miEvolutionSupport(cond(id)), false, id);
}

// 3. Reference rules and immutability.
const snapshot = JSON.stringify(CLINICAL_CONDITIONS);
const anterior = cond('anterior_stemi');
assert.equal(applyMiStage(anterior, 'acute'), anterior);
assert.equal(applyMiStage(anterior, 'bogus'), anterior);
assert.equal(applyMiStage(cond('wellens'), 'chronic'), cond('wellens'));
for (const id of STEMI_IDS) for (const s of MI_STAGES) assert.equal(applyMiStage(cond(id), s.id) === cond(id), s.id === 'acute', `${id} ${s.id} reference`);
assert.equal(JSON.stringify(CLINICAL_CONDITIONS), snapshot, 'conditions unchanged');
assert.ok(!('miT' in anterior.morph) && !('hyperT' in at('anterior_stemi', 'chronic').morph));

// 4. Anterior V2 evolution.
const [aHyper, aAcute, aSub, aChr] = MI_STAGES.map((s) => at('anterior_stemi', s.id));
const stV2 = [aAcute, aSub, aChr].map((c) => st(c, 'V2'));
assert.ok(stV2[0] > stV2[1] && stV2[1] > stV2[2], `V2 ST falls: ${stV2}`);
assert.ok(Math.abs(stV2[2]) < FLAT_TOL, `chronic V2 ST flat: ${stV2[2]}`);
assert.ok(tPeak(aHyper, 'V2') > 0.55, `hyperacute T ${tPeak(aHyper, 'V2')}`);
assert.ok(tMin(aSub, 'V2') < -0.25 && tMin(aSub, 'V2') < tMin(aChr, 'V2'), `subacute T ${tMin(aSub, 'V2')}`);
assert.ok(tMin(aChr, 'V2') > -0.25 && tMin(aChr, 'V2') < 0, `chronic T ${tMin(aChr, 'V2')}`);
assert.ok(qMin(aHyper, 'V2') > -0.2, `hyperacute Q ${qMin(aHyper, 'V2')}`);
assert.ok(qMin(aChr, 'V2') < -0.4, `chronic Q ${qMin(aChr, 'V2')}`);

// 5. Reciprocal changes resolve with the stage.
for (const [id, lead] of [['anterior_stemi', 'III'], ['inferior_stemi', 'aVL'], ['lateral_stemi', 'aVF']]) {
  assert.ok(st(at(id, 'acute'), lead) < -0.08, `${id} ${lead} acute ${st(at(id, 'acute'), lead)}`);
  assert.ok(Math.abs(st(at(id, 'chronic'), lead)) < FLAT_TOL, `${id} ${lead} chronic ${st(at(id, 'chronic'), lead)}`);
}

// 6. Q waves appear only after the acute stage.
for (const [id, lead] of [['inferior_stemi', 'III'], ['lateral_stemi', 'aVL']]) {
  assert.ok(qMin(at(id, 'acute'), lead) > -0.15, `${id} acute Q ${qMin(at(id, 'acute'), lead)}`);
  for (const s of ['subacute', 'chronic']) assert.ok(qMin(at(id, s), lead) < -0.4, `${id} ${s} Q ${qMin(at(id, s), lead)}`);
}

// 7. RV infarction: the V1 ST rise clears by the chronic stage.
assert.ok(st(at('rv_mi', 'acute'), 'V1') > 0.08, `rv V1 acute ${st(at('rv_mi', 'acute'), 'V1')}`);
assert.ok(Math.abs(st(at('rv_mi', 'chronic'), 'V1')) < FLAT_TOL, `rv V1 chronic ${st(at('rv_mi', 'chronic'), 'V1')}`);

// 8. Pills.
const pills = (over) => miStagePillsHtml({ cond: anterior, stageId: 'subacute', lang: 'tr', blind: false, mode: 'simulator', ...over });
assert.equal(pills({ blind: true }), '');
assert.equal(pills({ mode: 'study' }), '');
assert.equal(pills({ cond: cond('wellens') }), '');
for (const html of [pills({}), pills({ mode: '12lead' })]) {
  assert.equal((html.match(/data-sim-mi-stage=/g) || []).length, 4);
  assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1);
}
assert.ok(pills({}).includes('Subakut (günler)') && pills({ lang: 'en' }).includes('Subacute (days)'));

assert.ok(pills({}).includes('role="group"'));

// 9. Effective stage: only simulator and 12-lead outside blind mode draw the chosen stage.
for (const mode of ['simulator', '12lead']) {
  assert.equal(miStageFor({ mode, blind: false, stageId: 'chronic' }), 'chronic');
  assert.equal(miStageFor({ mode, blind: true, stageId: 'chronic' }), MI_DEFAULT_STAGE);
}
for (const mode of ['study', 'skillstat', 'compass', 'unknown']) {
  assert.equal(miStageFor({ mode, blind: false, stageId: 'chronic' }), MI_DEFAULT_STAGE, mode);
}

// 10. Hyperacute scales ST in every territory lead, and the RV V1 rise follows the inferior leads.
assert.ok(st(aHyper, 'V2') < 0.7 * st(aAcute, 'V2') && st(aHyper, 'V2') > 0.05, `hyper V2 ${st(aHyper, 'V2')}`);
const rvRatio = st(at('rv_mi', 'hyperacute'), 'V1') / st(at('rv_mi', 'acute'), 'V1');
assert.ok(rvRatio > 0.2 && rvRatio < 0.6, `rv V1 hyper/acute ${rvRatio}`);
assert.ok(st(at('rv_mi', 'acute'), 'III') > st(at('rv_mi', 'acute'), 'II'), 'RV MI: STE III > II');

// 11. Q waves in the other territory leads.
for (const [id, lead] of [['anterior_stemi', 'V1'], ['anterior_stemi', 'V4'], ['lateral_stemi', 'V5'], ['lateral_stemi', 'V6']]) {
  assert.ok(qMin(at(id, 'chronic'), lead) < -0.4, `${id} ${lead} chronic Q ${qMin(at(id, 'chronic'), lead)}`);
}

// 12. Info-card line: only for a non-default stage of a supported condition.
assert.equal(miStagePearlHtml({ cond: anterior, stageId: 'acute', lang: 'tr' }), '');
assert.equal(miStagePearlHtml({ cond: cond('wellens'), stageId: 'chronic', lang: 'tr' }), '');
assert.ok(miStagePearlHtml({ cond: anterior, stageId: 'chronic', lang: 'tr' }).includes('Kronik (haftalar)'));
assert.ok(miStagePearlHtml({ cond: anterior, stageId: 'chronic', lang: 'en' }).includes('Chronic (weeks)'));

console.log('ecg-mi-evolution tests passed');
