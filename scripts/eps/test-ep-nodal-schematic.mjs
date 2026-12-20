// Standardized AV nodal anatomy & circuit schematic (src/eps/ep-nodal-schematic.js):
// CN / RIE / LIE / FP / SP / H / Atrium / Ventricle scaffold, cNVP + TVA overlays,
// ablation rings, rhythm preset resolution, differential toggle (AVNRT + bystander
// cNVP vs Nodoventricular ORT), minimal-DOM safety, TR/EN parity, no em dash.
import assert from 'node:assert/strict';
import { NODAL_PRESETS, NODAL_TEXT, nodalPresetFor, createNodalSchematic } from '../../src/eps/ep-nodal-schematic.js';

// 1. Complete TR/EN texts and no em dash.
for (const lang of ['tr', 'en']) {
  const t = NODAL_TEXT[lang];
  assert.ok(t.heading && t.atrium && t.ventricle && t.spAbl && t.cnvpAbl && t.cnAbl, `${lang} labels`);
  for (const id of NODAL_PRESETS) {
    assert.ok(t.presets[id]?.title && t.presets[id]?.caption, `${lang} preset ${id}`);
  }
  assert.ok(!JSON.stringify(t).includes(String.fromCharCode(0x2014)), `${lang}: no em dash`);
}

// 2. Resolver maps every node-related rhythm and returns null for non-nodal rhythms.
assert.equal(nodalPresetFor({ id: 'avnrt-typ-svt', caseId: 'avnrt-typical' }), 'avnrt-sf');
assert.equal(nodalPresetFor({ id: 'avnrt-typ-hispvc', caseId: 'avnrt-typical', maneuver: 'his-pvc' }), 'avnrt-hispvc');
assert.equal(nodalPresetFor({ id: 'avnrt-atyp-svt', caseId: 'avnrt-atypical' }), 'avnrt-fs');
assert.equal(nodalPresetFor({ id: 'avnrt-atyp-slowslow', caseId: 'avnrt-atypical' }), 'avnrt-ss');
assert.equal(nodalPresetFor({ id: 'avnrt-ah-jump', caseId: 'avnrt-typical' }), 'ah-jump');
assert.equal(nodalPresetFor({ id: 'avnrt-jump-echo', caseId: 'avnrt-typical' }), 'ah-jump-echo');
assert.equal(nodalPresetFor({ id: 'avnrt-bystander-cnvp', mechanism: 'avnrt-bystander-cnvp' }), 'avnrt-bystander-cnvp');
assert.equal(nodalPresetFor({ id: 'nv-ort', mechanism: 'nv-ort' }), 'nv-ort');
assert.equal(nodalPresetFor({ id: 'junctional-rf', caseId: 'avnrt-typical' }), 'jet');
assert.equal(nodalPresetFor({ id: 'junctional-va-block', caseId: 'avnrt-typical' }), 'junctional-va-block');
assert.equal(nodalPresetFor({ id: 'avj-ablation', caseId: 'avnrt-typical' }), 'avj-ablation');
assert.equal(nodalPresetFor({ caseId: 'af-avj' }), 'avj-ablation');
assert.equal(nodalPresetFor({ caseId: 'jet' }), 'jet');
assert.equal(nodalPresetFor({ id: 'sinus', caseId: 'avnrt-typical' }), 'sinus-dual');
for (const nonNodal of [
  { id: 'ap-ll-svt', caseId: 'ap-left-lateral', mechanism: 'avrt-orthodromic' },
  { id: 'at-svt', caseId: 'focal-at', mechanism: 'focal-at' },
  { id: 'flutter-svt', caseId: 'flutter-cti', mechanism: 'flutter-ccw' },
  { id: 'vt-scar', caseId: 'vt-scar', mechanism: 'vt-scar' }
]) {
  assert.equal(nodalPresetFor(nonNodal), null, `${nonNodal.id}: non-nodal returns null`);
}

// 3. Minimal-DOM rendering across all presets + cNVP differential toggle.
class Node {
  constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.hidden = false; }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  append(...kids) { this.children.push(...kids); }
  replaceChildren(...kids) { this.children = [...kids]; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
}
const doc = { createElement: (t) => new Node(t), createElementNS: (_ns, t) => new Node(t) };
const walk = (n, out = []) => { out.push(n); n.children.forEach((c) => walk(c, out)); return out; };
const widget = createNodalSchematic(doc);
assert.equal(widget.element.hidden, true, 'hidden until a nodal preset is supplied');

for (const preset of NODAL_PRESETS) {
  for (const lang of ['tr', 'en']) {
    widget.update(preset, lang);
    assert.equal(widget.element.hidden, false, `${preset} visible`);
    assert.equal(widget.getPreset(), preset);
    const all = walk(widget.element);
    const texts = all.map((n) => n.textContent).filter(Boolean);
    for (const landmark of ['CN', 'LIE', 'RIE', 'FP', 'SP', 'H', 'A']) {
      assert.ok(texts.includes(landmark), `${preset} (${lang}) includes ${landmark}`);
    }
    assert.ok(texts.includes(NODAL_TEXT[lang].atrium) && texts.includes(NODAL_TEXT[lang].ventricle), `${preset} (${lang}) Atrium/Ventricle`);
  }
}

// AVNRT + bystander cNVP preset shows cNVP, TVA, pulse, both SP and cNVP ablation targets, and compares with NV-ORT.
widget.update('avnrt-bystander-cnvp', 'tr');
const cnvpNodes = walk(widget.element);
assert.ok(cnvpNodes.some((n) => n.attributes['data-nodal-part'] === 'cnvp'), 'cNVP conduit rendered');
assert.ok(cnvpNodes.some((n) => n.attributes['data-nodal-part'] === 'pulse'), 'PVC pulse rendered');
assert.ok(cnvpNodes.some((n) => n.attributes['data-nodal-target'] === 'sp'), 'SP ablation ring on RIE');
assert.ok(cnvpNodes.some((n) => n.attributes['data-nodal-target'] === 'cnvp'), 'cNVP ablation ring on TVA');
assert.ok(cnvpNodes.some((n) => n.textContent === 'Reset: A → H'), 'A -> H reset badge rendered');
const compareBar = cnvpNodes.find((n) => n.attributes['data-nodal-compare'] !== undefined);
assert.equal(compareBar.hidden, false, 'differential compare toggle visible for bystander cNVP');
const nvBtn = cnvpNodes.find((n) => n.attributes['data-nodal-mode'] === 'nv-ort');
nvBtn.listeners.click();
assert.equal(widget.getPreset(), 'nv-ort', 'compare button switches diagram to Nodoventricular ORT');
assert.equal(widget.element.attributes['data-nodal-preset'], 'nv-ort');

widget.update(null, 'tr');
assert.equal(widget.element.hidden, true, 'null hides the nodal schematic');

console.log(`PASS ep-nodal-schematic: ${NODAL_PRESETS.length} presets, CN/RIE/LIE/FP/SP/H anatomy, cNVP/TVA + SP/cNVP ablation rings, NV-ORT toggle, resolver, TR/EN, minimal DOM`);
