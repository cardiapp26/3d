// JT vs AVNRT workbench (src/eps/jet-avnrt-*.js).
import assert from 'node:assert/strict';
import { JET_CASE_IDS, WANG, overdrive, overdriveReading, overdriveTimeline, pacEffect, pacReading, pacTimeline, pacZone } from '../../src/eps/jet-avnrt-model.js';
import { JET_TEXT } from '../../src/eps/jet-avnrt-text.js';
import { createSvtManeuverLab } from '../../src/eps/svt-maneuver-lab.js';
import { makeDoc, walk } from './mini-dom.mjs';

assert.deepEqual(WANG, { avnrtMax: 22.55, jtMin: 294.9 }, 'Wang 2016 cut-offs');
// Overdrive (Fan 2011, Wang 2016).
for (let f = 10; f <= 40; f += 5) {
  assert.equal(overdrive('avnrt', f).response, 'AHA');
  assert.equal(overdriveReading(overdrive('avnrt', f)).verdict, 'avnrt');
  assert.equal(overdrive('jt', f).response, 'AHHA');
  assert.equal(overdriveReading(overdrive('jt', f)).verdict, 'jt');
}
assert.equal(overdriveReading(overdrive('avnrt', 5)).key, 'tooSlow');
assert.equal(overdriveReading(overdrive('avnrt', 50)).key, 'terminated');
assert.equal(overdriveReading(overdrive('jt', 50)).key, 'avBlock');
// Double ventricular response mimics JT: the trap.
const dbl = overdrive('avnrtDouble', 20);
assert.equal(dbl.response, 'AHHA'); assert.ok(dbl.diff > WANG.jtMin);
assert.equal(overdriveReading(dbl).verdict, 'jt', 'the trap gives the wrong answer on purpose');
// PAC (Padanilam 2008).
assert.equal(pacZone(-130), 'early'); assert.equal(pacZone(-60), 'middle'); assert.equal(pacZone(0), 'hisRefractory');
assert.equal(pacReading(pacEffect('jt', -130)).verdict, 'jt');
assert.equal(pacReading(pacEffect('avnrt', -130)).key, 'terminate');
assert.equal(pacReading(pacEffect('avnrt', 0)).verdict, 'avnrt');
assert.equal(pacReading(pacEffect('avnrt', -20)).verdict, 'avnrt');
for (let p = -20; p <= 40; p += 5) assert.equal(pacEffect('jt', p).outcome, 'none', `JT His-refractory PAC never perturbs (${p})`);
assert.equal(pacReading(pacEffect('avnrt', 30)).key, 'hrNone', 'imperfect sensitivity for AVNRT');
// Timelines.
const odJt = overdriveTimeline('jt', 20);
assert.equal(odJt.events.filter((e) => e.kind === 'H' && e.t > 0 && e.t < odJt.marks.aFirst).length, 2, 'A-H-H-A: two His before the first return A');
const odAv = overdriveTimeline('avnrt', 20);
assert.equal(odAv.events.filter((e) => e.kind === 'H' && e.t > 0 && e.t < odAv.marks.aFirst).length, 1, 'A-H-A');
assert.ok(!pacTimeline('avnrt', -130).events.some((e) => e.kind === 'H' && e.t > 0), 'AVNRT stops after the early PAC');
assert.ok(pacTimeline('jt', -130).events.some((e) => e.kind === 'H' && e.t > 300), 'JT continues');
// Text.
for (const lang of ['tr', 'en']) for (const id of JET_CASE_IDS) {
  for (let f = 0; f <= 60; f += 5) assert.ok(JET_TEXT[lang].readings[overdriveReading(overdrive(id, f)).key]);
  for (let p = -150; p <= 40; p += 5) { const e = pacEffect(id, p); assert.ok(JET_TEXT[lang].readings[pacReading(e).key] && JET_TEXT[lang].outcomes[e.outcome]); }
}
assert.ok(!JSON.stringify(JET_TEXT).includes(String.fromCharCode(0x2014)));
// UI.
const lab = createSvtManeuverLab(makeDoc(), () => 'tr');
const nodes = () => walk(lab.element);
const find = (attr, value) => nodes().find((n) => n.attributes[attr] === value);
const has = (attr) => nodes().find((n) => attr in n.attributes);
find('data-svt-lab-tool', 'jet').listeners.click();
assert.equal(has('data-jet').hidden, false);
find('data-jet-case', 'jt').listeners.click();
assert.equal(has('data-jet-reading').attributes['data-reading'], 'ahha');
assert.equal(has('data-jet-truth').hidden, true, 'diagnosis hidden first');
has('data-jet-reveal').listeners.click();
assert.equal(has('data-jet-truth').attributes['data-match'], 'yes');
find('data-jet-case', 'avnrtDouble').listeners.click();
has('data-jet-reveal').listeners.click();
assert.equal(has('data-jet-truth').attributes['data-match'], 'no');
assert.ok(nodes().some((n) => n.attributes['data-jet-pitfall'] === 'double'));
find('data-jet-maneuver', 'pac').listeners.click();
const r = has('data-jet-range'); r.value = '0'; r.listeners.input();
assert.equal(has('data-jet-verdict').attributes['data-verdict'], 'avnrt');
console.log('PASS jet-avnrt: overdrive A-H-A vs A-H-H-A, Wang cut-offs, capture window, double response trap, His-refractory and early PAC, hidden diagnosis, UI');
