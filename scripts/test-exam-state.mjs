import assert from 'node:assert/strict';
import { CHEST_PIECES, POSITIONS, RESPIRATIONS, composePhysio } from '../src/exam-bedside.js';
import { FINDINGS, FINDING_IDS, respond } from '../src/exam-findings.js';
import { phaseToTime } from '../src/cardiac-cycle.js';
import { heartSoundEvents, murmurEnvelope } from '../src/exam-phono.js';
import { MANEUVER_IDS, physiologyOf } from '../src/exam-physiology.js';
import { examState } from '../src/exam-state.js';

const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-9, `${message}: ${a} vs ${b}`);
const plain = value => JSON.parse(JSON.stringify(value));
const codes = state => state.warnings.map(w => `${w.axis}:${w.code}`);

// Axis tables: ids, two languages, frozen
assert.deepEqual(Object.keys(RESPIRATIONS), ['normal', 'exp-hold', 'insp-hold']);
assert.deepEqual(Object.keys(POSITIONS), ['supine', 'left-lateral', 'sitting-forward']);
assert.deepEqual(Object.keys(CHEST_PIECES), ['diaphragm', 'bell']);
for (const table of [RESPIRATIONS, POSITIONS, CHEST_PIECES]) {
  assert.ok(Object.isFrozen(table));
  for (const [id, entry] of Object.entries(table)) {
    assert.equal(entry.id, id);
    assert.ok(Object.isFrozen(entry) && entry.label.tr && entry.label.en, `${id}: frozen, bilingual`);
    assert.ok(!Object.values(entry.label).join('').includes('\u2014'), `${id}: no em dash`);
  }
}

// The maneuver axis alone reproduces respond() exactly, for every pair
for (const lesionId of FINDING_IDS) for (const maneuverId of MANEUVER_IDS) for (const level of [0.37, 1]) {
  const s = examState({ lesionId, maneuverId, level });
  const r = respond(lesionId, maneuverId, level);
  const tag = `${lesionId}/${maneuverId}/${level}`;
  assert.deepEqual(codes(s), [], `${tag}: no warning`);
  for (const key of ['score', 'grade', 'direction', 'lvotGradient', 'clickPhase']) assert.equal(s.murmur[key], r[key], `${tag}: ${key}`);
  for (const [key, value] of Object.entries(r.physio)) assert.ok(s.physio[key] === value, `${tag}: physio.${key}`);
  for (const u of [0.02, 0.2, 0.42, 0.5, 0.7, 0.86, 0.9]) {
    assert.equal(s.murmur.envelope(u), murmurEnvelope(lesionId, u, r.physio), `${tag}: envelope at ${u}`);
  }
}

// Frozen and deterministic
const input = { lesionId: 'mitral_stenosis', position: 'left-lateral', respiration: 'exp-hold', piece: 'bell', maneuverId: 'amyl_nitrite', bpm: 95, rhythm: 'afib' };
const ms = examState(input);
for (const part of [ms, ms.input, ms.physio, ms.murmur, ms.sounds, ms.sounds[0], ms.s2, ms.warnings]) assert.ok(Object.isFrozen(part));
assert.deepEqual(plain(ms), plain(examState({ ...input })), 'same input, same output');
assert.equal(ms.input.piece, 'bell');

// Axes add up, and lvSize stays consistent with its determinants
const both = composePhysio({ maneuverId: 'handgrip', respiration: 'insp-hold', position: 'left-lateral' }).physio;
near(both.afterload, physiologyOf('handgrip').afterload, 'handgrip afterload kept');
near(both.rightReturn, physiologyOf('inspiration').rightReturn, 'inspiration adds right-sided return');
near(both.proximity, 1, 'left lateral brings the apex closer');
near(both.lvSize, both.preload + 0.4 * both.afterload - 0.4 * both.contractility, 'lvSize follows the sum');

// Breathing and position now combine with a maneuver
const score = extra => examState(extra).murmur.score;
assert.ok(score({ lesionId: 'tricuspid_regurgitation', maneuverId: 'leg_raise', respiration: 'insp-hold' })
  > score({ lesionId: 'tricuspid_regurgitation', maneuverId: 'leg_raise' }), 'TR: inspiration adds to leg raise');
assert.ok(score({ lesionId: 'mitral_stenosis', maneuverId: 'exercise', position: 'left-lateral' })
  > Math.max(score({ lesionId: 'mitral_stenosis', maneuverId: 'exercise' }), score({ lesionId: 'mitral_stenosis', position: 'left-lateral' })),
  'MS: left lateral after exercise is louder than either alone');

// Sitting forward brings out AR (base of the heart), not MS; held expiration does not undo it
const ar = examState({ lesionId: 'aortic_regurgitation', position: 'sitting-forward', respiration: 'exp-hold' });
assert.equal(ar.murmur.direction, '+');
assert.ok(ar.murmur.grade > FINDINGS.aortic_regurgitation.grade);
assert.equal(score({ lesionId: 'mitral_stenosis', position: 'sitting-forward' }), 0);

// A maneuver that fixes breathing or posture replaces that axis instead of counting it twice
const twice = examState({ lesionId: 'tricuspid_regurgitation', maneuverId: 'inspiration', respiration: 'insp-hold' });
near(twice.physio.rightReturn, physiologyOf('inspiration').rightReturn, 'inspiration counted once');
assert.deepEqual(codes(twice), ['respiration:overridden']);
assert.equal(twice.input.respiration, 'normal', 'effective axis is reported');
assert.deepEqual(codes(examState({ lesionId: 'hocm', maneuverId: 'valsalva_strain', respiration: 'insp-hold' })), ['respiration:overridden']);
for (const maneuverId of ['stand', 'squat', 'leg_raise', 'left_lateral']) {
  const s = examState({ lesionId: 'mitral_stenosis', maneuverId, position: 'left-lateral' });
  assert.deepEqual(codes(s), ['position:overridden'], maneuverId);
  near(s.physio.proximity, physiologyOf(maneuverId).proximity, `${maneuverId}: posture counted once`);
}

// S2: widens in inspiration, closes in held expiration, P2 moves with the reported split
const s2 = (lesionId, respiration, bpm = 72) => examState({ lesionId, respiration, bpm }).s2;
const [exp, rest, insp] = ['exp-hold', 'normal', 'insp-hold'].map(r => s2('normal', r));
assert.ok(exp.splitMs < rest.splitMs && rest.splitMs < insp.splitMs, `normal split ${exp.splitMs}/${rest.splitMs}/${insp.splitMs} ms`);
assert.equal(exp.order, 'single');
assert.equal(insp.order, 'A2P2');
const stripSplitMs = maneuverId => {
  const [a2, p2] = ['A2', 'P2'].map(label => heartSoundEvents('normal', physiologyOf(maneuverId)).find(e => e.label === label).u);
  return (phaseToTime(p2, 72) - phaseToTime(a2, 72)) * (60000 / 72);
};
near(rest.splitMs, stripSplitMs('rest'), 'resting split equals the strip');
near(insp.splitMs, stripSplitMs('inspiration'), 'inspiratory split equals the strip');
assert.ok(s2('pulmonic_stenosis', 'exp-hold').splitMs > insp.splitMs, 'PS: split stays wide in expiration');
assert.ok(s2('pulmonic_stenosis', 'exp-hold').splitMs < s2('pulmonic_stenosis', 'insp-hold').splitMs);
for (const respiration of Object.keys(RESPIRATIONS)) {
  const { sounds, s2: split } = examState({ lesionId: 'normal', respiration });
  const at = label => sounds.find(x => x.label === label).u;
  assert.equal(at('P2') > at('A2') + 1e-9, split.order === 'A2P2', `${respiration}: P2 position matches s2.order`);
}

// Invalid input falls back to defaults and says so; missing input is silent
assert.deepEqual(codes(examState()), []);
const bad = examState({ lesionId: 'nope', areaId: 'toString', piece: 'x', position: 'x', respiration: 'x', maneuverId: 'constructor', level: NaN, bpm: -5 });
assert.deepEqual(codes(bad).sort(), ['areaId', 'bpm', 'lesionId', 'level', 'maneuverId', 'piece', 'position', 'respiration'].map(a => `${a}:invalid`));
assert.deepEqual(plain({ ...bad, warnings: [] }), plain(examState()));
assert.equal(examState({ lesionId: 'aortic_stenosis' }).input.areaId, 'aortic', 'default area is where the finding is best heard');
assert.equal(examState({ bpm: 500 }).input.bpm, 200, 'rate is limited to the range of the cardiac clock');

console.log('PASS: examination state (axes, maneuver parity, S2 split, overrides, invalid input)');
