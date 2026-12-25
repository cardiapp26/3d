import assert from 'node:assert/strict';
import { FINDINGS, FINDING_IDS } from '../src/exam-findings.js';
import { examState } from '../src/exam-state.js';
import { jvpCurve } from '../src/jvp-physiology.js';
import { EXAM_PARAMETERS, EXAM_STATUS, parameterById } from '../src/exam-parameters.js';
import { SIGNS, STATIONS, STATION_IDS, hillExample, paradoxusExample, stationFindings } from '../src/exam-stations-data.js';

// Seven stations, head to feet
assert.deepEqual(STATION_IDS, ['head', 'neck', 'hands', 'chest', 'abdomen', 'groin', 'legs']);
for (const id of STATION_IDS) assert.ok(STATIONS[id].label.tr && STATIONS[id].label.en, `${id}: bilingual label`);

// Every sign: bilingual label and description, a known station, a parameter record, no em dash
for (const [id, sign] of Object.entries(SIGNS)) {
  assert.ok(STATIONS[sign.station], `${id}: station`);
  for (const text of [sign.label, sign.how]) {
    assert.ok(text.tr && text.en, `${id}: bilingual text`);
    for (const value of Object.values(text)) assert.ok(!value.includes('\u2014'), `${id}: no em dash`);
  }
  assert.ok(parameterById(sign.source), `${id}: parameter record ${sign.source}`);
}
for (const id of STATION_IDS) assert.ok(Object.values(SIGNS).some(sign => sign.station === id), `${id}: has signs to look for`);

// Every lesion defines every station; a sign is either present or absent, never both
const idsOf = list => list.map(item => item.id);
for (const lesionId of FINDING_IDS) {
  const st = examState({ lesionId });
  for (const stationId of STATION_IDS) {
    const found = stationFindings(st, stationId);
    assert.ok(Object.isFrozen(found) && Array.isArray(found.present) && Array.isArray(found.absent), `${lesionId} at ${stationId}`);
    const all = [...idsOf(found.present), ...idsOf(found.absent)];
    assert.equal(new Set(all).size, all.length, `${lesionId} at ${stationId}: no sign twice`);
    assert.deepEqual([...all].sort(), Object.keys(SIGNS).filter(id => SIGNS[id].station === stationId).sort());
  }
}
const present = (lesionId, stationId, options = {}) => idsOf(stationFindings(examState({ lesionId, ...options }), stationId).present);
for (const stationId of STATION_IDS) assert.deepEqual(present('normal', stationId), [], `normal: nothing at ${stationId}`);
for (const lesionId of FINDING_IDS.filter(id => !['normal', 'innocent', 'mvp'].includes(id))) {
  assert.ok(STATION_IDS.some(stationId => present(lesionId, stationId).length), `${lesionId}: at least one sign`);
}

// Classic patterns
assert.ok(['quincke', 'water_hammer'].every(id => present('aortic_regurgitation', 'hands').includes(id)));
assert.ok(['traube', 'duroziez', 'hill'].every(id => present('aortic_regurgitation', 'groin').includes(id)));
assert.ok(present('aortic_regurgitation', 'head').includes('de_musset'));
assert.ok(present('mitral_stenosis', 'head').includes('malar_flush'));
assert.ok(present('aortic_stenosis', 'hands').includes('pulsus_parvus'), 'follows the carotid character of the pulse model');
assert.ok(present('tricuspid_regurgitation', 'abdomen').includes('pulsatile_liver'));
assert.ok(present('constriction_exam', 'legs').includes('edema') && present('constriction_exam', 'abdomen').includes('ascites'));
// Kussmaul: constriction yes, pure tamponade no (the JVP module decides)
assert.equal(jvpCurve('constriction').kussmaul, true);
assert.ok(present('constriction_exam', 'neck').includes('kussmaul'));
assert.ok(!present('tamponade_exam', 'neck').includes('kussmaul'));
assert.ok(present('tamponade_exam', 'neck').includes('jvp_raised') && present('tamponade_exam', 'hands').includes('pulsus_paradoxus'));
assert.ok(!present('constriction_exam', 'hands').includes('pulsus_paradoxus'));
// Thrill follows the murmur grade of the state
assert.ok(present('vsd', 'chest').includes('thrill'));
assert.ok(!present('hocm', 'chest', { maneuverId: 'squat' }).includes('thrill'));

// Numeric examples come from the pulse model, not from typed numbers
for (const lesionId of FINDING_IDS) {
  const st = examState({ lesionId });
  const hill = hillExample(st);
  assert.equal(hill.brachial, Math.round(st.vitals.sbp), `${lesionId}: brachial is the model pressure`);
  assert.equal(hill.difference, hill.popliteal - hill.brachial);
  const px = paradoxusExample(st);
  assert.equal(px.expiration, Math.round(st.vitals.sbp));
  assert.equal(px.fall, px.expiration - px.inspiration);
}
const hillAr = hillExample(examState({ lesionId: 'aortic_regurgitation' })), hillNormal = hillExample(examState({}));
assert.ok(hillAr.difference > 2 * hillNormal.difference && hillNormal.difference <= 20, 'Hill: wide in AR, small in normal');
assert.ok(hillExample(examState({ lesionId: 'aortic_regurgitation', maneuverId: 'amyl_nitrite' })).difference !== hillAr.difference, 'Hill follows the maneuver');
assert.ok(paradoxusExample(examState({ lesionId: 'tamponade_exam' })).fall > 10 && paradoxusExample(examState({})).fall <= 10);
const hillItem = stationFindings(examState({ lesionId: 'aortic_regurgitation' }), 'groin').present.find(item => item.id === 'hill');
assert.deepEqual(hillItem.example, hillAr);

// Parameter record: every entry has a status that is never "validated", and every lesion source key is there
const statuses = new Set(Object.values(EXAM_STATUS));
for (const p of EXAM_PARAMETERS) {
  assert.ok(p.id && statuses.has(p.status) && p.note.tr && p.note.en, `${p.id}: record`);
  assert.ok(!/valid|measured/i.test(p.status));
}
assert.equal(new Set(EXAM_PARAMETERS.map(p => p.id)).size, EXAM_PARAMETERS.length, 'unique ids');
for (const id of FINDING_IDS) if (FINDINGS[id].source) assert.ok(parameterById(FINDINGS[id].source), `${id}: ${FINDINGS[id].source}`);
// Eponym signs wait for expert review
for (const id of ['quincke', 'de_musset', 'traube', 'duroziez', 'hill', 'mayne', 'water_hammer', 'kussmaul', 'pulsus_paradoxus', 'friedreich']) {
  assert.equal(parameterById(SIGNS[id].source).status, EXAM_STATUS.review, `${id}: expert review pending`);
}
console.log(`PASS: examination stations (${Object.keys(SIGNS).length} signs, ${STATION_IDS.length} stations, ${EXAM_PARAMETERS.length} parameter records)`);
