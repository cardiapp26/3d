import assert from 'node:assert/strict';
import { FINDINGS, FINDING_IDS, LISTENING_SITES } from '../src/exam-findings.js';
import { MANEUVERS } from '../src/exam-physiology.js';
import { CHEST_PIECES, POSITIONS, RESPIRATIONS } from '../src/exam-bedside.js';
import { examState } from '../src/exam-state.js';
import { STATIONS } from '../src/exam-stations-data.js';
import { TOUR_VIEWS, tourFor, tourTargetHeard } from '../src/exam-tour.js';

let total = 0;
for (const lesionId of FINDING_IDS) {
  const steps = tourFor(lesionId);
  assert.ok(Object.isFrozen(steps) && steps.length >= 5 && steps.length <= 7, `${lesionId}: ${steps.length} steps`);
  assert.equal(new Set(steps.map(step => step.id)).size, steps.length, `${lesionId}: unique step ids`);
  assert.equal(steps[0].kind, 'best', `${lesionId}: starts where the finding is best heard`);
  for (const step of steps) {
    total++;
    const where = `${lesionId}/${step.id}`;
    // Every step is a valid examination input
    const { input } = step;
    assert.equal(input.lesionId, lesionId, where);
    assert.ok(LISTENING_SITES[input.areaId] && CHEST_PIECES[input.piece] && POSITIONS[input.position] && RESPIRATIONS[input.respiration] && MANEUVERS[input.maneuverId], `${where}: valid input`);
    const st = examState(input);
    assert.deepEqual(st.warnings, [], `${where}: no invalid or overridden axis`);
    assert.ok(TOUR_VIEWS.includes(step.view), `${where}: view`);
    if (step.view === 'bedside') assert.ok(STATIONS[step.station], `${where}: station`);
    // What the step asks the learner to hear is audible in that state
    assert.equal(tourTargetHeard(step), true, `${where}: target ${step.target} is heard`);
    // Two languages: the text and two hints
    for (const lang of ['tr', 'en']) {
      assert.ok(step.text[lang].length > 20, `${where}: text ${lang}`);
      assert.equal(step.hints[lang].length, 2, `${where}: two hints ${lang}`);
      for (const value of [step.text[lang], ...step.hints[lang]]) {
        assert.ok(value && !value.includes('\u2014') && !/undefined|\[object/.test(value), `${where}: clean text ${lang}: ${value}`);
      }
    }
  }
}

// Targets follow the lesion
const kinds = id => tourFor(id).map(step => step.kind);
assert.ok(kinds('aortic_stenosis').includes('radiation') && tourFor('aortic_stenosis').find(s => s.kind === 'radiation').input.areaId === 'carotid', 'AS: listen at the carotids');
assert.equal(tourFor('mitral_stenosis').find(s => s.kind === 'position').input.position, 'left-lateral');
assert.equal(tourFor('aortic_regurgitation').find(s => s.kind === 'position').input.position, 'sitting-forward');
assert.equal(tourFor('acute_pericarditis').find(s => s.kind === 'position').input.position, 'sitting-forward');
const louder = tourFor('hocm').find(s => s.kind === 'louder');
assert.equal(FINDINGS.hocm.expected[louder.input.maneuverId], '+');
assert.ok(examState(louder.input).murmur.grade > examState({ lesionId: 'hocm' }).murmur.grade);
assert.equal(tourFor('constriction_exam')[0].target, 'sound:K');
assert.equal(tourFor('normal')[0].target, 'sound:S1');
assert.ok(!kinds('normal').includes('louder'), 'no maneuver step without a murmur');
assert.deepEqual(tourFor('no_such_lesion'), [], 'unknown lesion: no tour');
assert.equal(tourFor('hocm'), tourFor('hocm'), 'tours are built once');
console.log(`PASS: examination tours (${FINDING_IDS.length} lesions, ${total} steps, every listening target audible)`);
