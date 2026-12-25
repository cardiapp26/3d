import assert from 'node:assert/strict';
import { register } from 'node:module';

// exam-panel.js imports its stylesheet for Vite; resolve .css imports to an empty module under Node.
register('data:text/javascript,' + encodeURIComponent(
  "export async function resolve(specifier, context, next) {" +
  "  if (specifier.endsWith('.css')) return { url: 'stub:css', shortCircuit: true };" +
  "  return next(specifier, context);" +
  "}" +
  "export async function load(url, context, next) {" +
  "  if (url === 'stub:css') return { format: 'module', source: '', shortCircuit: true };" +
  "  return next(url, context);" +
  "}"
));

const { sampleExamStrip, responseTable, createExamPanel } = await import('../src/exam-panel.js');
const { CYCLE_SYNC: S } = await import('../src/cardiac-cycle.js');
const { MANEUVER_IDS } = await import('../src/exam-physiology.js');
const { FINDING_IDS } = await import('../src/exam-findings.js');
const { TEXT, bestPiece, heardSound, listenNotice, maneuverStage, overriddenNotice, s2Text, samGeometry } = await import('../src/exam-panel-parts.js');
const { STRIP_BEATS, jvpScenarioOf, sampleHeardStrip } = await import('../src/exam-strip-model.js');
const { murmurTexture, stripGeometry } = await import('../src/exam-strip.js');
const { jvpCurve } = await import('../src/jvp-physiology.js');
const { examState } = await import('../src/exam-state.js');
const { createExamAudio } = await import('../src/exam-audio.js');

assert.equal(typeof createExamPanel, 'function', 'createExamPanel exported');
const columns = 400;

// Lengths match columns for every finding
for (const findingId of FINDING_IDS) {
  const strip = sampleExamStrip({ findingId, maneuverId: 'rest', level: 0, beats: 2, bpm: 72, rhythm: 'sinus', columns });
  for (const key of ['times', 'phases', 'murmur', 'ecg']) assert.equal(strip[key].length, columns, `${findingId}.${key} length`);
  assert.ok(strip.murmur.every(v => Number.isFinite(v) && v >= 0), `${findingId} murmur finite and non-negative`);
  assert.ok(strip.sounds.every(s => s.x >= 0 && s.x < columns), `${findingId} sound columns in range`);
}

// Aortic stenosis at rest: silent in diastole, present in mid-systole
const as = sampleExamStrip({ findingId: 'aortic_stenosis', maneuverId: 'rest', level: 0, beats: 2, bpm: 72, columns });
let diastolic = 0, midSystolic = 0;
for (let i = 0; i < columns; i++) {
  const u = as.phases[i];
  if (u < S.avClosed || u > S.ivrStart) { diastolic++; assert.equal(as.murmur[i], 0, `AS silent in diastole (u=${u.toFixed(3)})`); }
  if (Math.abs(u - 0.7) < 0.03) { midSystolic++; assert.ok(as.murmur[i] > 0, `AS audible in mid-systole (u=${u.toFixed(3)})`); }
}
assert.ok(diastolic > 50 && midSystolic > 5, 'diastolic and mid-systolic columns were sampled');

// Exactly two S1 events over two beats, one per beat
const s1 = as.sounds.filter(s => s.label === 'S1');
assert.equal(s1.length, 2, 'two S1 events for two beats');
assert.ok(s1[0].x < columns / 2 && s1[1].x >= columns / 2, 'one S1 in each beat');
assert.equal(sampleExamStrip({ findingId: 'aortic_stenosis', beats: 2, bpm: 110, columns }).sounds.filter(s => s.label === 'S1').length, 2, 'two S1 at 110 bpm');
assert.ok(Math.abs(as.times[columns - 1] - 2 * 60 / 72) < 1e-3, 'two beats at 72 bpm span 1.667 s');

// HOCM is louder during Valsalva strain than at rest
const peak = arr => Math.max(...arr);
const hocmRest = sampleExamStrip({ findingId: 'hocm', maneuverId: 'rest', level: 0, columns });
const hocmStrain = sampleExamStrip({ findingId: 'hocm', maneuverId: 'valsalva_strain', level: 1, columns });
assert.ok(peak(hocmStrain.murmur) > peak(hocmRest.murmur), `HOCM Valsalva peak ${peak(hocmStrain.murmur).toFixed(3)} > rest ${peak(hocmRest.murmur).toFixed(3)}`);

// The strip shows what is heard: listening site, chest piece and breathing change it
const stripOf = options => sampleExamStrip({ maneuverId: 'rest', level: 0, columns, ...options });
const labels = strip => [...new Set(strip.sounds.map(x => x.label))].sort();
const asPeak = peak(stripOf({ findingId: 'aortic_stenosis' }).murmur);
assert.ok(Math.abs(peak(stripOf({ findingId: 'aortic_stenosis', areaId: 'carotid' }).murmur) / asPeak - examState({ lesionId: 'aortic_stenosis' }).areaGain.carotid) < 1e-5, 'AS at the carotids: scaled by the area gain');
assert.equal(peak(stripOf({ findingId: 'mitral_stenosis', areaId: 'aortic', piece: 'bell' }).murmur), 0, 'MS: silent at the aortic area');
assert.ok(peak(stripOf({ findingId: 'mitral_stenosis', piece: 'bell' }).murmur) >= 1.99 * peak(stripOf({ findingId: 'mitral_stenosis', piece: 'diaphragm' }).murmur), 'MS: louder with the bell');
assert.deepEqual(labels(stripOf({ findingId: 'normal', areaId: 'pulmonic' })), ['A2', 'P2', 'S1']);
assert.deepEqual(labels(stripOf({ findingId: 'normal', areaId: 'mitral' })), ['A2', 'S1'], 'normal P2 is not drawn at the apex');
const splitColumns = respiration => {
  const [a2, p2] = ['A2', 'P2'].map(label => stripOf({ findingId: 'normal', areaId: 'pulmonic', respiration, columns: 4000 }).sounds.find(x => x.label === label).x);
  return p2 - a2;
};
assert.ok(splitColumns('exp-hold') < splitColumns('normal') && splitColumns('normal') < splitColumns('insp-hold'), 'S2 split follows the breathing');

// Synchronized strip: ECG, phonocardiogram, carotid and JVP share one time axis
assert.equal(STRIP_BEATS, 2);
const sync = (options, cols = 2000) => sampleHeardStrip(examState(options), { columns: cols });
const base = sync({});
for (const key of ['times', 'phases', 'murmur', 'ecg', 'carotid', 'jvp']) assert.equal(base[key].length, 2000, `${key}: same sample count`);
assert.ok([...base.carotid, ...base.jvp].every(Number.isFinite));
const firstOf = (strip, label) => strip.sounds.find(x => x.label === label && x.beat === 0).x;
const pulsePressure = base.vitals.sbp - base.vitals.dbp;
const upstroke = base.carotid.findIndex((p, i) => i > firstOf(base, 'S1') && p > base.vitals.dbp + 0.1 * pulsePressure);
assert.ok(upstroke > firstOf(base, 'S1') && upstroke < firstOf(base, 'A2'), 'S1, then the carotid upstroke, then A2');
const wave = (strip, id) => strip.jvpLabels.find(l => l.id === id && l.beat === 0);
assert.deepEqual([...new Set(base.jvpLabels.map(l => l.id))], ['a', 'x', 'c', 'xp', 'v', 'y']);
assert.ok(wave(base, 'c').x >= firstOf(base, 'S1') && wave(base, 'c').x < upstroke, 'c wave between S1 and the carotid upstroke (isovolumic contraction)');
assert.ok(wave(base, 'v').x > firstOf(base, 'A2'), 'v peak after S2');
assert.ok(wave(base, 'a').x < firstOf(base, 'S1'), 'a wave before S1');
assert.equal(base.jvpLabels.length, 12, 'labels on both beats');
assert.ok(wave(base, 'a').x < 1000 && base.jvpLabels.find(l => l.id === 'a' && l.beat === 1).x >= 1000);
assert.ok(Math.abs(base.jvp[wave(base, 'a').x] - jvpCurve('normal').labels.find(l => l.id === 'a').p) < 0.2, 'JVP channel is the JVP module curve');
assert.deepEqual(sync({ lesionId: 'hocm', maneuverId: 'squat', bpm: 95 }), sync({ lesionId: 'hocm', maneuverId: 'squat', bpm: 95 }), 'same input, same samples');
// The venous pattern follows the lesion, the breathing and the rhythm
assert.equal(jvpScenarioOf(examState({ lesionId: 'tricuspid_regurgitation' })), 'tr');
assert.equal(jvpScenarioOf(examState({ rhythm: 'afib' })), 'af', 'no a wave in atrial fibrillation');
assert.equal(jvpScenarioOf(examState({ lesionId: 'tricuspid_regurgitation', rhythm: 'afib' })), 'tr');
assert.ok(!sync({ rhythm: 'afib' }).jvpLabels.some(l => l.id === 'a'));
assert.ok(sync({ lesionId: 'tricuspid_regurgitation' }).jvpMean > base.jvpMean + 3, 'TR: raised venous pressure');
assert.ok(sync({ respiration: 'insp-hold' }).jvpMean < base.jvpMean, 'inspiration lowers the venous pressure');
assert.equal(sync({ respiration: 'exp-hold' }).jvpMean, base.jvpMean);
// The carotid channel is the state's pulse
const asStrip = sync({ lesionId: 'aortic_stenosis' });
const peakAt = values => values.indexOf(Math.max(...values.slice(0, 1000)));
assert.ok(peakAt(asStrip.carotid) > peakAt(base.carotid), 'AS: carotid peaks late');
assert.ok(Math.abs(Math.max(...asStrip.carotid) - asStrip.vitals.sbp) < 1);
// Lanes of the canvas do not overlap and stay inside it
for (const [w, h] of [[320, 210], [600, 250], [973, 250]]) {
  const g = stripGeometry(w, h);
  const lanes = [g.phono, g.carotid, g.jvp, g.ecg];
  assert.ok(g.top >= 0 && lanes.every((lane, i) => lane.h > 12 && (i === 0 || lane.top >= lanes[i - 1].top + lanes[i - 1].h)), `${w}x${h}: lanes in order`);
  assert.ok(g.ecg.top + g.ecg.h <= h, `${w}x${h}: inside the canvas`);
  assert.equal(g.n, Math.round(w - 16));
}

// heardSound is what both the strip and the sound engine use
const silent = heardSound(examState({ lesionId: 'mitral_stenosis', areaId: 'aortic' }));
assert.equal(silent.murmur(0.1), 0);
assert.ok(silent.sounds.length > 0 && silent.sounds.every(x => x.amp > 0), 'heart sounds stay');

// Notices and the S2 line
const noticeOf = (options, lang = 'en') => listenNotice(examState(options), lang);
assert.equal(bestPiece('mitral_stenosis'), 'bell');
assert.equal(bestPiece('aortic_regurgitation'), 'diaphragm');
assert.equal(bestPiece('hocm'), 'diaphragm', 'either piece: the diaphragm');
assert.equal(noticeOf({ lesionId: 'aortic_stenosis' }), '');
assert.equal(noticeOf({ lesionId: 'normal', areaId: 'mitral' }), '', 'no murmur, no notice');
assert.equal(noticeOf({ lesionId: 'mitral_stenosis', areaId: 'aortic', piece: 'bell' }), TEXT.en.siteSilent);
assert.equal(noticeOf({ lesionId: 'aortic_regurgitation', areaId: 'aortic', piece: 'bell' }), TEXT.en.pieceSilent('diaphragm'), 'the other piece would hear it');
assert.equal(noticeOf({ lesionId: 'aortic_regurgitation', areaId: 'mitral', piece: 'bell' }), TEXT.en.siteSilent, 'neither piece hears it here');
assert.equal(noticeOf({ lesionId: 'mitral_stenosis', piece: 'diaphragm' }, 'tr'), TEXT.tr.pieceSoft('çan'));
assert.equal(overriddenNotice(examState({ maneuverId: 'handgrip', respiration: 'insp-hold' }), 'en'), '');
assert.equal(overriddenNotice(examState({ maneuverId: 'stand', position: 'left-lateral' }), 'en'), TEXT.en.overridden([TEXT.en.axisObject.position]));
assert.match(s2Text(examState({ areaId: 'pulmonic', respiration: 'insp-hold' }), 'tr'), /A2.*P2.*28 ms.*öğretim değeri/);
assert.equal(s2Text(examState({ areaId: 'pulmonic', respiration: 'exp-hold' }), 'en'), TEXT.en.s2Single);
assert.equal(s2Text(examState({ areaId: 'mitral', respiration: 'insp-hold' }), 'en'), TEXT.en.s2Only('A2'));

// Sound engine: plays what is heard, chest piece colours it, volume is adjustable (stub AudioContext)
class Param { constructor() { this.value = 0; this.calls = []; } }
for (const name of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime', 'cancelScheduledValues']) {
  Param.prototype[name] = function (value) { this.calls.push([name, value]); if (name !== 'cancelScheduledValues') this.value = value; };
}
let made = null;
class StubContext {
  constructor() { made = { gains: [], filters: [] }; this.currentTime = 0; this.sampleRate = 100; this.state = 'running'; this.destination = {}; }
  node(extra) { return { connect() {}, disconnect() {}, start() {}, stop() {}, ...extra }; }
  createGain() { const n = this.node({ gain: new Param() }); made.gains.push(n); return n; }
  createBiquadFilter() { const n = this.node({ type: '', frequency: new Param(), Q: new Param(), gain: new Param() }); made.filters.push(n); return n; }
  createOscillator() { return this.node({ frequency: new Param() }); }
  createBufferSource() { return this.node(); }
  createBuffer(_, length) { return { getChannelData: () => new Float32Array(length) }; }
  close() { return Promise.resolve(); }
  suspend() { return Promise.resolve(); }
}
const play = (options, volume) => {
  const st = examState(options);
  const engine = createExamAudio({ getParams: () => ({ findingId: st.input.lesionId, physio: st.physio, pitch: 'low', piece: st.input.piece, heard: heardSound(st), bpm: 72, phase: 0.99, active: true }) });
  if (volume != null) engine.setVolume(volume);
  assert.equal(engine.setEnabled(true), true);
  const [master, murmur] = made.gains;
  const out = { master: master.gain.value, murmurPeak: Math.max(...murmur.gain.calls.filter(c => c[0] === 'linearRampToValueAtTime').map(c => c[1])), filters: made.filters.map(f => [f.type, f.gain.value]) };
  engine.destroy();
  return out;
};
globalThis.AudioContext = StubContext;
const loud = play({ lesionId: 'mitral_stenosis', piece: 'bell' }), soft = play({ lesionId: 'mitral_stenosis', piece: 'diaphragm' });
assert.ok(loud.murmurPeak > 1.9 * soft.murmurPeak && soft.murmurPeak > 0, 'bell plays the rumble louder');
assert.equal(play({ lesionId: 'mitral_stenosis', areaId: 'aortic', piece: 'bell' }).murmurPeak, 0, 'nothing played where nothing is heard');
assert.notDeepEqual(loud.filters, soft.filters, 'the chest piece changes the filter');
assert.equal(play({}, 0).master, 0, 'volume 0 is silent');
assert.ok(Math.abs(play({}, 0.5).master - 0.5 * play({}).master) < 1e-9, 'volume scales the master gain');
assert.equal(play({}, 99).master, play({}, 1.5).master, 'volume is limited');
delete globalThis.AudioContext;

// Response table: a row per maneuver, HOCM agrees with the textbook
const hocm = responseTable('hocm', 'tr');
assert.equal(hocm.length, MANEUVER_IDS.length, 'one row per maneuver');
assert.deepEqual(hocm.map(r => r.maneuverId), [...MANEUVER_IDS], 'rows follow MANEUVER_IDS order');
assert.ok(hocm.filter(r => r.match === true).length >= 10, 'at least 10 HOCM matches');
assert.ok(!hocm.some(r => r.match === false), 'no HOCM mismatches');
const stand = hocm.find(r => r.maneuverId === 'stand');
assert.equal(stand.modelText, '↑');
assert.equal(stand.lembo, 'Se %95, Sp %84');
assert.ok(stand.lvot > 40, 'standing provokes the LVOT gradient');
assert.equal(hocm.find(r => r.maneuverId === 'rest').expected, null, 'rest has no textbook entry');
assert.equal(responseTable('hocm', 'en').find(r => r.maneuverId === 'stand').lembo, 'Se 95%, Sp 84%');
assert.equal(responseTable('aortic_stenosis', 'en').find(r => r.maneuverId === 'handgrip').expected, '↓/↔', 'alternatives joined with a slash');
assert.deepEqual(responseTable('nope', 'tr'), [], 'unknown finding gives no rows');

// MVP uses timing words, not arrows
const durTr = Object.values(TEXT.tr.durDir), durEn = Object.values(TEXT.en.durDir);
const mvpTr = responseTable('mvp', 'tr');
assert.ok(mvpTr.every(r => durTr.includes(r.modelText)), 'MVP model column uses the Turkish duration wording');
assert.equal(mvpTr.find(r => r.maneuverId === 'valsalva_strain').modelText, 'daha erken/uzun');
assert.equal(responseTable('mvp', 'en').find(r => r.maneuverId === 'squat').modelText, 'later/shorter');
assert.ok(responseTable('mvp', 'en').every(r => durEn.includes(r.modelText)));

// Helpers
assert.equal(maneuverStage('rest', 3).stage, 'rest');
const vs = maneuverStage('valsalva_strain', 5);
assert.equal(vs.stage, 'hold');
assert.equal(vs.total, 3 + 10 + 3);
assert.equal(maneuverStage('valsalva_strain', 99).stage, 'done');
for (let i = 0; i < 200; i++) for (const p of ['low', 'harsh', 'blowing', 'musical']) {
  const v = murmurTexture(i, p);
  assert.ok(v >= 0.3 && v <= 1.0001, `texture in range (${p})`);
}
assert.ok(samGeometry(120).gap < samGeometry(20).gap, 'SAM gap narrows as the gradient rises');

// Both languages carry the same keys
const keysOf = (v, path = '') => (v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => keysOf(x, `${path}.${k}`)) : [`${path}:${typeof v}`]);
assert.deepEqual(keysOf(TEXT.tr).sort(), keysOf(TEXT.en).sort(), 'same text keys in Turkish and English');

// No em dash in any UI string
const walk = v => (typeof v === 'string' ? [v] : typeof v === 'function' ? [v(['1'], '2', '3')] : v && typeof v === 'object' ? Object.values(v).flatMap(walk) : []);
assert.ok(!walk(TEXT).some(s => s.includes('\u2014')), 'no em dash in TEXT');

console.log('exam-panel tests passed');

// Neck and pulse card: the venous column on a 45 degree figure, the carotid, the pulse and palpation
{
  const { NECK_RULER_MAX, RAISED_ABOVE_CM, NECK_TEXT, columnPoint, neckModel, venousHeightAt } = await import('../src/exam-neck-card.js');
  const { heightAboveSternalAngle } = await import('../src/jvp-physiology.js');
  const { FINDINGS } = await import('../src/exam-findings.js');
  const rest = neckModel(examState({}));
  assert.ok(Object.isFrozen(rest));
  assert.equal(rest.jvpScenario, 'normal');
  assert.equal(rest.heightCm, heightAboveSternalAngle(jvpCurve('normal').mean), 'ruler height is the JVP module height');
  assert.equal(rest.raised, false);
  assert.equal(NECK_RULER_MAX, 12);
  const tr = neckModel(examState({ lesionId: 'tricuspid_regurgitation' }));
  assert.equal(tr.jvpScenario, 'tr');
  assert.equal(tr.heightCm, heightAboveSternalAngle(jvpCurve('tr').mean));
  assert.ok(tr.raised && tr.heightCm > RAISED_ABOVE_CM);
  assert.equal(tr.apex, 'rv_heave');
  assert.equal(neckModel(examState({ rhythm: 'afib' })).jvpScenario, 'af');
  assert.ok(neckModel(examState({ respiration: 'insp-hold' })).heightCm < rest.heightCm, 'inspiration lowers the column');
  // The moving column is the venous curve read as a height
  for (const u of [0, 0.1, 0.4, 0.72, 0.97]) {
    assert.equal(venousHeightAt(tr, u), heightAboveSternalAngle(jvpCurve('tr').pressure(u)));
  }
  assert.ok(venousHeightAt(rest, 0.40) > venousHeightAt(rest, 0.72), 'a wave above the x descent');
  // Carotid, pulse and palpation follow the state
  assert.equal(neckModel(examState({ lesionId: 'aortic_stenosis' })).carotid, 'parvus_tardus');
  assert.equal(neckModel(examState({ lesionId: 'hocm' })).carotid, 'spike_and_dome');
  assert.equal(neckModel(examState({ lesionId: 'aortic_regurgitation' })).carotid, 'wide_pulse_pressure');
  assert.equal(neckModel(examState({ lesionId: 'aortic_stenosis' })).apex, 'sustained');
  assert.equal(neckModel(examState({ lesionId: 'mitral_stenosis' })).apex, 'tapping');
  assert.equal(neckModel(examState({ lesionId: 'vsd' })).thrill, true, 'grade 4: a thrill');
  assert.equal(rest.thrill, false);
  assert.equal(neckModel(examState({ lesionId: 'hocm', maneuverId: 'squat' })).thrill, false);
  assert.equal(rest.vitals.sbp, examState({}).vitals.sbp);
  // Geometry: the column climbs a 45 degree neck, so height and run are equal; the ruler is vertical
  const p0 = columnPoint(0), p6 = columnPoint(6), p12 = columnPoint(12);
  assert.ok(Math.abs((p0.y - p6.y) - (p6.x - p0.x)) < 1e-6, '45 degrees');
  assert.ok(Math.abs((p0.y - p12.y) - 2 * (p0.y - p6.y)) < 1e-6, 'linear in cm');
  assert.deepEqual(columnPoint(20), p12, 'clamped at the top of the ruler');
  assert.ok(columnPoint(-9).y > p0.y && columnPoint(-9).y <= columnPoint(-50).y, 'below the sternal angle: inside the chest, clamped');
  // Text parity
  const keysOf = o => Object.keys(o).sort();
  assert.deepEqual(keysOf(NECK_TEXT.tr), keysOf(NECK_TEXT.en));
  for (const key of ['apex', 'carotid', 'pattern']) assert.deepEqual(keysOf(NECK_TEXT.tr[key]), keysOf(NECK_TEXT.en[key]), key);
  for (const id of Object.keys(FINDINGS)) {
    const m = neckModel(examState({ lesionId: id }));
    for (const lang of ['tr', 'en']) assert.ok(NECK_TEXT[lang].apex[m.apex] && NECK_TEXT[lang].carotid[m.carotid] && NECK_TEXT[lang].pattern[m.jvpScenario], `${id}: words in ${lang}`);
  }
}
console.log('exam neck card tests passed');

// New lesions have their own group, words and palpation row
{
  const { TEXT: T, findingWords } = await import('../src/exam-panel-parts.js');
  const { FINDINGS } = await import('../src/exam-findings.js');
  const { neckModel } = await import('../src/exam-neck-card.js');
  for (const lang of ['tr', 'en']) {
    for (const finding of Object.values(FINDINGS)) {
      assert.ok(T[lang][finding.kind], `${finding.id}: group label in ${lang}`);
      assert.ok(!findingWords(finding, lang).timing.includes(`(${finding.shape})`), `${finding.id}: timing words in ${lang}`);
    }
    assert.ok(findingWords(FINDINGS.asd, lang).timing.includes(T[lang].fixedSplit));
    assert.equal(findingWords(FINDINGS.tamponade_exam, lang).timing, T[lang].shapes.muffled);
    assert.equal(findingWords(FINDINGS.constriction_exam, lang).timing, T[lang].shapes.knock);
    assert.equal(findingWords(FINDINGS.acute_pericarditis, lang).timing, T[lang].shapes.rub);
    assert.equal(findingWords(FINDINGS.normal, lang).timing, T[lang].shapes.none);
  }
  assert.equal(neckModel(examState({ lesionId: 'tamponade_exam' })).apex, 'faint');
  assert.equal(neckModel(examState({ lesionId: 'tamponade_exam' })).jvpScenario, 'tamponade');
  assert.ok(neckModel(examState({ lesionId: 'constriction_exam' })).raised);
  assert.equal(neckModel(examState({ lesionId: 'asd' })).apex, 'rv_heave');
}
console.log('exam new lesion words passed');

// Text equivalent of the strip (the canvas label): the sounds in order, where the murmur lies, pulse and venous pressure
{
  const { stripSummary } = await import('../src/exam-strip.js');
  const { FINDINGS } = await import('../src/exam-findings.js');
  const sum = (options, lang = 'tr') => stripSummary(stripOf(options), { lang, bpm: 72 });
  assert.match(sum({ findingId: 'normal', areaId: 'pulmonic' }), /S1, A2, P2/);
  assert.match(sum({ findingId: 'normal', areaId: 'pulmonic' }), /üfürüm yok/);
  assert.match(sum({ findingId: 'aortic_stenosis' }), /sistolik üfürüm/);
  assert.match(sum({ findingId: 'aortic_stenosis' }, 'en'), /systolic murmur/);
  assert.match(sum({ findingId: 'mitral_stenosis', piece: 'bell' }), /diyastolik üfürüm/);
  assert.match(sum({ findingId: 'mitral_stenosis', areaId: 'aortic', piece: 'bell' }), /üfürüm yok/, 'what is not heard is not described');
  assert.match(sum({ findingId: 'acute_pericarditis' }, 'en'), /systolic and diastolic/);
  assert.match(sum({ findingId: 'normal' }, 'en'), /72\/min.*carotid \d+\/\d+ mmHg.*venous pressure \d+ mmHg/);
  assert.notEqual(sum({ findingId: 'hocm' }), sum({ findingId: 'hocm', maneuverId: 'valsalva_strain', level: 1 }), 'the text follows the maneuver');
  for (const id of Object.keys(FINDINGS)) for (const lang of ['tr', 'en']) assert.ok(!sum({ findingId: id }, lang).includes(FINDINGS[id].label[lang]), `${id}: the text does not name the lesion`);
  console.log('exam strip text equivalent passed');
}
