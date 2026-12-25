// PVC during SVT workbench (src/eps/pvc-svt-*.js).
import assert from 'node:assert/strict';
import { PVC_CASE_IDS, HIS_WINDOW, pvcEffect, pvcReading, preexcitationIndex, pvcScan, pvcTimeline } from '../../src/eps/pvc-svt-model.js';
import { PVC_TEXT } from '../../src/eps/pvc-svt-text.js';
import { createSvtManeuverLab } from '../../src/eps/svt-maneuver-lab.js';
import { makeDoc, walk } from './mini-dom.mjs';

assert.equal(HIS_WINDOW, 35, 'Shah 2022: early PVC is more than 35 ms ahead of the His');
assert.equal(pvcEffect('avnrt', -35).hisRefractory, true);
assert.equal(pvcEffect('avnrt', -36).hisRefractory, false);
// AVNRT: a His-refractory PVC never touches the atrium; an early one may, without an AP response.
for (let s = -35; s <= 40; s += 5) assert.equal(pvcEffect('avnrt', s).outcome, 'none');
for (let s = -160; s < -35; s += 5) assert.equal(pvcEffect('avnrt', s).apResponse, false, `AVNRT never gives an AP response (${s})`);
// Septal ORT: His-refractory PVC advances the atrium; early PVC gives the AP response.
assert.equal(pvcReading(pvcEffect('ortSeptal', -25)).key, 'hrAdvance');
assert.equal(pvcEffect('ortSeptal', -60).apResponse, true);
// Left lateral: no effect in most of the His-refractory window (far pathway).
assert.equal(pvcReading(pvcEffect('ortLeftLateral', -10)).key, 'hrNone');
// Decremental pathway: delay, then termination without atrial activation.
assert.equal(pvcReading(pvcEffect('pjrt', -20)).key, 'hrDelay');
assert.equal(pvcEffect('pjrt', -30).outcome, 'terminateNoA');
// Atrial tachycardia: nothing.
assert.ok(pvcScan('at').every((p) => p.value === 0 && p.outcome === 'none'));
// Bystander NV pathway: His-refractory termination without A in AVNRT (Onuki 2024).
assert.equal(pvcReading(pvcEffect('avnrtNv', -20)).key, 'hrTerminate');
// Pre-excitation index (Miles 1986): septal small, left free wall larger, AVNRT in the upper free wall range.
const pi = (id) => preexcitationIndex(id)?.pi ?? null;
assert.ok(pi('ortSeptal') < 45, `septal PI ${pi('ortSeptal')}`);
assert.ok(pi('ortLeftLateral') > 75, `left lateral PI ${pi('ortLeftLateral')}`);
assert.ok(pi('avnrt') >= pi('ortLeftLateral'), 'AVNRT PI in the upper free wall range');
assert.equal(pi('at'), null); assert.equal(pi('pjrt'), null);
// Timeline: terminated tachycardia has no further beats; advanced A drawn early.
const ended = pvcTimeline('pjrt', -30);
assert.ok(!ended.events.some((ev) => ev.t > 100 && ev.kind === 'qrs'), 'no beat after termination');
const adv = pvcTimeline('ortSeptal', -25);
assert.ok(adv.events.some((ev) => ev.ch === 'atr' && ev.tone === 'early' && ev.t === adv.marks.aNext));
// Text in both languages for every reading and outcome; no em dash.
for (const lang of ['tr', 'en']) {
  for (const id of PVC_CASE_IDS) assert.ok(PVC_TEXT[lang].cases[id]);
  for (const id of PVC_CASE_IDS) for (let s = -160; s <= 40; s += 5) {
    const e = pvcEffect(id, s);
    assert.ok(PVC_TEXT[lang].readings[pvcReading(e).key] && PVC_TEXT[lang].outcomes[e.outcome]);
  }
}
assert.ok(!JSON.stringify(PVC_TEXT).includes(String.fromCharCode(0x2014)));
// UI.
const lab = createSvtManeuverLab(makeDoc(), () => 'tr');
const nodes = () => walk(lab.element);
const find = (attr, value) => nodes().find((n) => n.attributes[attr] === value);
const has = (attr) => nodes().find((n) => attr in n.attributes);
find('data-svt-lab-tool', 'pvc').listeners.click();
assert.equal(has('data-pvc').hidden, false);
assert.equal(has('data-sava').hidden, true);
find('data-pvc-case', 'pjrt').listeners.click();
find('data-pvc-preset', 'hr').listeners.click();
assert.equal(has('data-pvc-reading').attributes['data-reading'], 'hrDelay');
const s = has('data-pvc-s'); s.value = '-120'; s.listeners.input();
assert.equal(has('data-pvc-zone').attributes['data-status'], 'tooFast');
assert.equal(has('data-pvc-cursor').attributes['data-pvc-cursor'], '-120');
find('data-pvc-case', 'avnrtNv').listeners.click();
assert.ok(nodes().some((n) => n.attributes['data-pvc-pitfall'] === 'bystanderNv'));
console.log('PASS pvc-svt: His-refractory window, AP response, PI by site, decremental delay and block, AT, bystander NV, timeline, scan, UI');
