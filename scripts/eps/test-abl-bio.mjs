// Ablation biophysics workbenches (src/eps/abl-bio-*.js).
import assert from 'node:assert/strict';
import { lesion, gatingRisk, AVN, avNode, avReading, LI_TARGET, impedance, impedanceReading, GI_RATIO } from '../../src/eps/abl-bio-model.js';
import { ABL_TEXT } from '../../src/eps/abl-bio-text.js';
import { createAblationLab } from '../../src/eps/abl-bio-tools.js';
import { makeDoc, walk } from './mini-dom.mjs';

// Depth (Im 2022, Kawamura 2023).
assert.equal(lesion('pfa', 'scar', 5).mean > lesion('rf', 'scar', 5).mean, true);
assert.deepEqual([lesion('rf', 'scar', 5).mean, lesion('rf', 'scar', 5).sd], [3.8, 1.7]);
assert.ok(Math.abs(lesion('pfa', 'scar', 5).mean - lesion('pfa', 'healthy', 5).mean) < 0.5, 'PFA depth similar in scar and healthy');
assert.equal(lesion('rf', 'scar', 7).reach, 'unlikely');
assert.equal(lesion('pfa', 'scar', 4).reach, 'likely');
assert.equal(gatingRisk(false), 2.1); assert.equal(gatingRisk(true), 0);
// AV node (Shen 2025).
assert.deepEqual([AVN.blockMean, AVN.safeMean], [7.7, 11.3]);
assert.equal(avReading(avNode('pfa', 7.5, 'moderate')), 'pfaNear');
assert.equal(avNode('pfa', 7.5, 'moderate').ahDelay, true);
assert.equal(avReading(avNode('pfa', 12, 'moderate')), 'pfaSjr');
assert.equal(avReading(avNode('pfa', 12, 'low')), 'pfaNoSjr');
assert.equal(avReading(avNode('rf', 6, 'moderate')), 'rfNear');
// Impedance (García-Bolao 2022, Gunawardene 2019).
assert.deepEqual(LI_TARGET, { anterior: 16.9, posterior: 14.2 });
assert.equal(GI_RATIO, 2.15);
assert.equal(impedanceReading(impedance('healthy', 'anterior', 'good', 25)), 'reached');
assert.equal(impedanceReading(impedance('healthy', 'anterior', 'good', 3)), 'wait');
assert.equal(impedanceReading(impedance('healthy', 'anterior', 'low', 25)), 'lowForce');
assert.equal(impedanceReading(impedance('lowVoltage', 'posterior', 'good', 25)), 'lowBase');
assert.equal(impedanceReading(impedance('poorContact', 'posterior', 'good', 25)), 'noContact');
const r = impedance('healthy', 'posterior', 'good', 20);
assert.ok(Math.abs(r.drop / r.giDrop - GI_RATIO) < 0.1);
assert.ok(!JSON.stringify(ABL_TEXT).includes(String.fromCharCode(0x2014)));
// UI.
const lab = createAblationLab(makeDoc(), () => 'tr');
const nodes = () => walk(lab.element);
const find = (attr, value) => nodes().find((n) => n.attributes[attr] === value);
const has = (attr) => nodes().find((n) => attr in n.attributes);
const slide = (attr, v) => { const n = has(attr); n.value = String(v); n.listeners.input(); };
slide('data-depth-target', 7);
assert.equal(has('data-depth-reading').attributes['data-reading'], 'unlikely');
find('data-depth-energy', 'pfa').listeners.click();
assert.equal(has('data-depth-reading').attributes['data-reading'], 'variable');
find('data-abl-lab-tool', 'avn').listeners.click();
slide('data-avn-distance', 7);
assert.equal(has('data-avn-reading').attributes['data-reading'], 'pfaNear');
find('data-abl-lab-tool', 'imp').listeners.click();
find('data-imp-site', 'lowVoltage').listeners.click();
assert.equal(has('data-imp-reading').attributes['data-reading'], 'lowBase');
console.log('PASS abl-bio: PFA vs RF depth in scar, gating, PFA distance to His and junctional rhythm, LI drop targets, low baseline, contact, UI');
