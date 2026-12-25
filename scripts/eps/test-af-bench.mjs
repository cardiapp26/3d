// AF and flutter endpoint workbenches (src/eps/af-bench-*.js).
import assert from 'node:assert/strict';
import { VEINS, SVC_CUTOFF, pvSignals, pvReading, posteriorWall, pwReading, ML_TIME, ML_JUMP, mitralLine, mlReading } from '../../src/eps/af-bench-model.js';
import { AF_BENCH_TEXT } from '../../src/eps/af-bench-text.js';
import { createAfEndpointLab } from '../../src/eps/af-bench-tools.js';
import { makeDoc, walk } from './mini-dom.mjs';

// Shah 2006: SVC far-field 17 ms vs RSPV 52 ms; < 30 ms means SVC.
assert.deepEqual([VEINS.rspv.far, VEINS.rspv.pv, SVC_CUTOFF], [17, 52, 30]);
assert.equal(pvReading(pvSignals('rspv', 'isolated', 'sinus')), 'svcTiming');
assert.equal(pvReading(pvSignals('lspv', 'isolated', 'sinus')), 'unclear');
assert.equal(pvReading(pvSignals('lspv', 'gap', 'sinus')), 'twoComponents');
assert.equal(pvReading(pvSignals('lspv', 'isolated', 'neighbour')), 'farOnly');
assert.equal(pvReading(pvSignals('lipv', 'gap', 'neighbour')), 'gap');
assert.ok(pvSignals('lspv', 'isolated', 'neighbour').far < pvSignals('lspv', 'isolated', 'sinus').far, 'far-field moves to the stimulus');
// Davies 2015.
assert.equal(pwReading(posteriorWall('isolated', 'entrance')), 'entranceDissociated');
assert.equal(pwReading(posteriorWall('silent', 'entrance')), 'entranceSilent');
assert.equal(pwReading(posteriorWall('silent', 'exit')), 'exitNoCapture');
assert.equal(pwReading(posteriorWall('slow', 'entrance')), 'entranceSlow');
assert.equal(posteriorWall('slow', 'entrance').delay, 200);
assert.equal(pwReading(posteriorWall('roofGap', 'exit')), 'exitGap');
// Huemer 2015: 59 to 163 ms, jump >= 50 ms.
assert.deepEqual([ML_TIME.open, ML_TIME.block, ML_JUMP], [59, 163, 50]);
assert.equal(mlReading(mitralLine('block')), 'block');
assert.equal(mlReading(mitralLine('slowGap')), 'slowGap');
assert.equal(mitralLine('slowGap').blockByJump, false);
assert.equal(mlReading(mitralLine('open')), 'open');
assert.throws(() => mitralLine('x'));
assert.ok(!JSON.stringify(AF_BENCH_TEXT).includes(String.fromCharCode(0x2014)));
// UI.
const lab = createAfEndpointLab(makeDoc(), () => 'tr');
const nodes = () => walk(lab.element);
const find = (attr, value) => nodes().find((n) => n.attributes[attr] === value);
const has = (attr) => nodes().find((n) => attr in n.attributes);
find('data-pv-vein', 'rspv').listeners.click();
assert.equal(has('data-pv-reading').attributes['data-reading'], 'svcTiming');
find('data-pv-pacing', 'neighbour').listeners.click();
assert.equal(has('data-pv-reading').attributes['data-reading'], 'farOnly');
find('data-af-lab-tool', 'pw').listeners.click();
find('data-pw-test', 'exit').listeners.click();
assert.equal(has('data-pw-reading').attributes['data-reading'], 'exitBlock');
find('data-af-lab-tool', 'ml').listeners.click();
find('data-ml-status', 'block').listeners.click();
assert.equal(has('data-ml-reading').attributes['data-reading'], 'block');
console.log('PASS af-bench: SVC/LAA far-field vs PV potential, posterior wall entrance/exit, mitral line jump and differential pacing, UI');
