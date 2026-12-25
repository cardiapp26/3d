// Scar VT functional mapping workbenches (src/eps/vt-map-*.js).
import assert from 'node:assert/strict';
import { DEEP, deep, deepReading, twgp, TWGP, hiddenSubstrate, UNI_NORMAL, bipolarVpp, voltageReading, ELECTRODES } from '../../src/eps/vt-map-model.js';
import { VT_MAP_TEXT } from '../../src/eps/vt-map-text.js';
import { createVtMapLab } from '../../src/eps/vt-map-lab.js';
import { makeDoc, walk } from './mini-dom.mjs';

// DeEP: delay grows with prematurity at the isthmus; a quiet isthmus is a false negative; bystander LP is static.
assert.ok(deep('isthmus', 300).delay > deep('isthmus', 400).delay);
assert.equal(deepReading(deep('isthmus', 300)), 'tp');
assert.equal(deep('isthmus', 240).blocked, true);
assert.equal(deepReading(deep('isthmus', 480)), 'fn', 'long coupling hides the DeEP');
assert.equal(deepReading(deep('isthmusQuiet', 250)), 'fn', 'limited sensitivity');
assert.equal(deepReading(deep('bystander', 250)), 'tn');
assert.equal(deepReading(deep('border', 250)), 'notLate');
assert.equal(DEEP.threshold, 10);
// TWGP: isthmus terminates only in the Katsume window; concealed capture gives stim-QRS = EGM-QRS.
assert.deepEqual(TWGP.window, [-45, 5]);
assert.equal(twgp('isthmus', -20).outcome, 'twgp');
assert.equal(twgp('isthmus', -100).outcome, 'noCapture');
const c = twgp('isthmus', -160); assert.equal(c.outcome, 'concealed'); assert.equal(c.stimQrs, c.egmQrs);
for (const id of ['bystander', 'outerLoop', 'remote']) for (let t = -220; t <= 40; t += 5) assert.notEqual(twgp(id, t).outcome, 'twgp');
// Hidden substrate: RVE unmasks; endocardial unipolar flags the epicardial site.
assert.equal(UNI_NORMAL, 8.27);
assert.equal(hiddenSubstrate('hidden', 'sinus').reading, 'masked');
assert.equal(hiddenSubstrate('hidden', 'rv').visible, false);
assert.equal(hiddenSubstrate('hidden', 'rve').reading, 'unmasked');
assert.equal(hiddenSubstrate('epicardial', 'sinus').reading, 'uniLow');
assert.equal(hiddenSubstrate('healthy', 'rve').reading, 'normal');
// Voltage fidelity (Beheshti 2018).
const gain = (tissue, a, b) => bipolarVpp(tissue, b, 0) - bipolarVpp(tissue, a, 0);
assert.ok(gain('healthy', 6, 8) < 0.2 * gain('healthy', 1, 3), 'healthy plateaus after ~4 mm');
assert.ok(Math.abs(gain('thinScar', 6, 8) - gain('thinScar', 1, 3)) < 0.01, 'diseased: linear, no plateau');
const angleDrop = (tissue) => 1 - bipolarVpp(tissue, 4, 85) / bipolarVpp(tissue, 4, 0);
assert.ok(angleDrop('thinScar') > 2 * angleDrop('healthy'), 'diseased tissue more angle-sensitive');
const ratio = (s) => bipolarVpp('intramural', s, 0) / bipolarVpp('healthy', s, 0);
assert.ok(ratio(1) > ratio(6), 'intramural scar harder to separate with small spacing');
assert.equal(voltageReading('channel', 8, 0, ELECTRODES.standard).key, 'channelHidden');
assert.equal(voltageReading('channel', 1, 0, ELECTRODES.micro).cls, 'border');
assert.equal(voltageReading('intramural', 2, 0, ELECTRODES.micro).key, 'intramuralMissed');
assert.ok(!JSON.stringify(VT_MAP_TEXT).includes(String.fromCharCode(0x2014)));
// UI.
const lab = createVtMapLab(makeDoc(), () => 'en');
const nodes = () => walk(lab.element);
const find = (attr, value) => nodes().find((n) => n.attributes[attr] === value);
const has = (attr) => nodes().find((n) => attr in n.attributes);
assert.equal(has('data-deep').hidden, false);
find('data-deep-site', 'isthmusQuiet').listeners.click();
has('data-deep-truth').listeners.click();
assert.equal(has('data-deep-role').attributes['data-match'], 'fn');
find('data-vt-lab-tool', 'twgp').listeners.click();
const r = has('data-twgp-time'); r.value = '-20'; r.listeners.input();
assert.equal(has('data-twgp-reading').attributes['data-reading'], 'twgp');
find('data-vt-lab-tool', 'hidden').listeners.click();
find('data-hidden-rhythm', 'rve').listeners.click();
assert.equal(has('data-hidden-reading').attributes['data-reading'], 'unmasked');
find('data-vt-lab-tool', 'voltage').listeners.click();
const sp = has('data-volt-spacing'); sp.value = '8'; sp.listeners.input();
assert.equal(has('data-volt-reading').attributes['data-reading'], 'channelHidden');
find('data-volt-tip', 'micro').listeners.click(); sp.value = '1'; sp.listeners.input();
assert.equal(has('data-volt-reading').attributes['data-reading'], 'ok');
console.log('PASS vt-map: DeEP true/false negative, TWGP window and concealed capture, RVE unmasking, unipolar epicardial, voltage spacing/angle/intramural/channel, UI');
