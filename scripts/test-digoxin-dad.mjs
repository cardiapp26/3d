import test from 'node:test';
import assert from 'node:assert/strict';
import { dadFrame, duration } from '../src/pathophysiology/digoxin-dad.js';

test('spontaneous calcium release follows repolarization and precedes DAD', () => {
  for (const trigger of [false, true]) {
    const rest = dadFrame(550, trigger);
    const release = dadFrame(620, trigger);
    assert.equal(rest.vm, -90);
    assert.ok(release.ca > rest.ca);
    assert.equal(release.vm, rest.vm);
    assert.ok(dadFrame(690, trigger).vm > rest.vm);
    assert.equal(dadFrame(690, trigger).ecg, 0);
  }
});

test('only the suprathreshold example gives an extra AP and QRS', () => {
  for (let ms = 600; ms <= duration; ms++) {
    const small = dadFrame(ms, false);
    assert.ok(small.vm < -65);
    assert.equal(small.ecg, 0);
    for (const sample of [small, dadFrame(ms, true)]) {
      assert.ok(sample.ca >= 0 && sample.ca <= 1);
      assert.ok(Object.values(sample).every(Number.isFinite));
    }
  }
  assert.equal(dadFrame(740, true).vm, -65);
  assert.ok(dadFrame(746, true).vm > 0);
  assert.ok(dadFrame(790, true).ecg > 0);
  assert.equal(dadFrame(duration, true).vm, -90);
});
