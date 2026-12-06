// Unit tests for Scoring & Cutting Balloon Plaque Modification Simulator
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DEVICES, DEVICE_METRICS, LESION_PRESETS, SHELL_TEXT } from '../src/angio/plaque/plaque-data.js';
import { computePlaqueFlyPose, computePlaqueState } from '../src/angio/plaque/plaque-sim.js';

const bilingual = (o, ctx) => assert.ok(o?.tr?.trim() && o?.en?.trim(), `${ctx} bilingual`);

assert.equal(DEVICES.length, 4, '4 devices: Cutting, Helical Scoring, NC Scoring, Plain NC');
assert.equal(LESION_PRESETS.length, 4, '4 lesion phenotypes');
bilingual(SHELL_TEXT.tr ? { tr: SHELL_TEXT.tr.title, en: SHELL_TEXT.en.title } : null, 'shell title');

for (const dev of DEVICES) {
  bilingual(dev.name, `${dev.id}.name`);
  bilingual(dev.summary, `${dev.id}.summary`);
  assert.equal(dev.steps.length, 7, `${dev.id} has 7 procedural steps`);
  assert.ok(DEVICE_METRICS[dev.id], `metrics exist for ${dev.id}`);
  for (let i = 0; i < dev.steps.length; i++) {
    bilingual(dev.steps[i].title, `${dev.id}.step[${i}].title`);
    bilingual(dev.steps[i].note, `${dev.id}.step[${i}].note`);
    const st = computePlaqueState(dev.id, i, { lesionId: 'concentric-calcium', vesselDiamMm: 3.0 });
    assert.equal(st.deviceId, dev.id);
    assert.ok(Number.isFinite(st.metrics.currentMlaMm2));
  }
}

// Clinical & mechanical invariants in 360° Concentric Calcium
const cutPeak = computePlaqueState('cutting', 4, { lesionId: 'concentric-calcium', vesselDiamMm: 3.0 });
const helPeak = computePlaqueState('scoring-helical', 4, { lesionId: 'concentric-calcium', vesselDiamMm: 3.0 });
const ncPeak = computePlaqueState('plain-nc', 4, { lesionId: 'concentric-calcium', vesselDiamMm: 3.0 });

assert.ok(cutPeak.metrics.focalStressX >= 20, 'Cutting balloon amplifies focal stress >=20x');
assert.ok(helPeak.metrics.focalStressX >= 15, 'Helical scoring amplifies focal stress >=15x');
assert.equal(ncPeak.metrics.focalStressX, 1, 'Plain NC has 1x diffuse stress');
assert.equal(cutPeak.plaque.fractureDepth, 1.0, 'Cutting achieves full controlled fracture');
assert.equal(cutPeak.plaque.dissectionFlap, 0, 'Cutting avoids uncontrolled dissection flap');
assert.ok(ncPeak.balloon.dogBoning > 0.7 && ncPeak.plaque.dissectionFlap > 0.7, 'Plain NC dog-bones and dissects in 360° calcium');

// ISR watermelon-seeding slippage check
const isrNc = computePlaqueState('plain-nc', 2, { lesionId: 'isr' });
const isrCut = computePlaqueState('cutting', 2, { lesionId: 'isr' });
assert.ok(isrNc.balloon.axialSlipMm > 1.0, 'Plain NC slips in ISR');
assert.equal(isrCut.balloon.axialSlipMm, 0, 'Cutting locks with zero slippage in ISR');

// Final DES expansion superiority after plaque modification
const cutFinal = computePlaqueState('cutting', 'final', { lesionId: 'concentric-calcium' });
const ncFinal = computePlaqueState('plain-nc', 'final', { lesionId: 'concentric-calcium' });
assert.ok(cutFinal.stent.expansionPct >= 90 && ncFinal.stent.expansionPct < 75, 'Modified calcium yields circular DES MSA > 90% vs under-expanded Plain NC');

// Fly-through spline finite
for (const p of [0, 0.5, 1]) {
  const pose = computePlaqueFlyPose(p);
  assert.ok(pose.pos.every(Number.isFinite) && pose.look.every(Number.isFinite));
}

assert.ok(!fs.readFileSync(new URL('../src/angio/plaque/plaque-data.js', import.meta.url), 'utf8').includes('\u2014'), 'no em-dash');
console.log('PASS angio-plaque unit tests: 4 devices, 4 lesions, focal stress, controlled fracture, dog-boning/dissection, ISR anchor, DES MSA');
