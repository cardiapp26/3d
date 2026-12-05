// Wide QRS algorithm tab (src/eps/wct-dx-model.js, wct-dx-panel.js): every rule of the
// handbook's Figure 9c (ch. 9, p. 234-235) and its three footnotes, the Figure 9b worked
// case (p. 230-233), the "Is it VT?" clues (7.3A, p. 159) and the absent H / short HV triad.
import assert from 'node:assert/strict';
import { FAMILIES, FAMILY_IDS, MECHANISMS, FOOTNOTES, VERY_LIKELY, IMPOSSIBLE, CERTAIN, ACTIVATION, GROUPS, GROUP_IDS, optionIds, evaluate, familyOf } from '../../src/eps/wct-dx-model.js';
import { WCT_DX_TEXT } from '../../src/eps/wct-dx-text.js';
import { createWctDxPanel } from '../../src/eps/wct-dx-panel.js';
import { EP_VIEWS } from '../../src/eps/ep-panel.js';
import { EP_NAV_GROUPS } from '../../src/eps/ep-section-nav.js';

const sort = (list) => [...list].sort();
const left = (selection) => sort(evaluate(selection).remaining);
const status = (selection, id) => evaluate(selection).mechanisms.find((m) => m.id === id).status;
const statuses = (selection) => Object.fromEntries(evaluate(selection).mechanisms.map((m) => [m.id, m.status]));
const effect = (group, option) => GROUPS.find((g) => g.id === group).options[option];

// Fig 9c branches: SVT with aberrancy (the narrow list), pre-excited (AP in circuit / bystander), VT.
assert.deepEqual(FAMILY_IDS, ['aberrant', 'circuit', 'bystander', 'vt']);
assert.deepEqual(sort(FAMILIES.aberrant), sort(['atAb', 'avnrtAb', 'avrtAb', 'jtAb']), 'aberrant SVT: AT, AVNRT, AVRT, junctional tachycardia');
assert.deepEqual(sort(FAMILIES.circuit), sort(['antidromic', 'p2p', 'nvnf']), 'AP part of circuit: antidromic, pathway-to-pathway, NV/NF');
assert.deepEqual(sort(FAMILIES.bystander), sort(['atByst', 'avnrtByst']), 'bystander AP: AT and AVNRT');
assert.equal(MECHANISMS.length, 10);
assert.equal(familyOf('p2p'), 'circuit');
assert.equal(familyOf('nothing'), null);

// Footnote marks exactly as printed in Fig 9c.
assert.deepEqual(FOOTNOTES, { atAb: '*', avrtAb: '**', antidromic: '**', p2p: '**', nvnf: '**', atByst: '*', vt: '†' });
assert.deepEqual(sort(VERY_LIKELY), ['atAb', 'atByst']);
assert.deepEqual(sort(IMPOSSIBLE), sort(['avrtAb', 'antidromic', 'p2p', 'nvnf']));
assert.deepEqual(CERTAIN, ['vt']);

// Nothing picked: all ten open, no verdict.
assert.deepEqual(left({}), sort(MECHANISMS));
assert.equal(evaluate({}).certain, null);
assert.equal(evaluate({}).conflict, false);

// Footnote * (very likely if AV dissociation) and ** (impossible if AV dissociation): A > V.
{
  const s = statuses({ av: 'aMoreV' });
  for (const id of IMPOSSIBLE) assert.equal(s[id], 'excluded', `** ${id} impossible with AV dissociation`);
  for (const id of VERY_LIKELY) assert.equal(s[id], 'favored', `* ${id} very likely with AV dissociation`);
  for (const id of ['avnrtAb', 'jtAb', 'avnrtByst', 'vt']) assert.equal(s[id], 'possible', `${id} has no AV dissociation footnote`);
  assert.deepEqual(sort(effect('av', 'aMoreV').excludes), sort(IMPOSSIBLE));
}
// The same footnotes on adenosine AV block with the tachycardia continuing (ventricles dissociated).
{
  const s = statuses({ adeno: 'avBlock' });
  for (const id of IMPOSSIBLE) assert.equal(s[id], 'excluded', `adenosine AV block: ** ${id}`);
  for (const id of VERY_LIKELY) assert.equal(s[id], 'favored', `adenosine AV block: * ${id}`);
  assert.equal(s.vt, 'excluded', 'ventricles dropped out: not VT');
}
// Footnote † (certain if VA dissociation): V > A.
{
  const r = evaluate({ av: 'vMoreA' });
  assert.equal(r.certain, 'vt');
  assert.equal(status({ av: 'vMoreA' }, 'vt'), 'certain', '† VT certain with VA dissociation');
  for (const id of [...IMPOSSIBLE, 'atAb', 'atByst', 'avnrtByst']) assert.equal(status({ av: 'vMoreA' }, id), 'excluded', `V > A excludes ${id}`);
  assert.deepEqual(left({ av: 'vMoreA' }), sort(['avnrtAb', 'jtAb', 'vt']), 'rare exceptions stay open: AVNRT (6.4C) and junctional tachycardia (6.4E)');
  assert.equal(r.overridden, false);
}

// 1:1 VA does not exclude VT: concentric 1:1 keeps every candidate.
assert.deepEqual(left({ av: 'oneToOne' }), sort(MECHANISMS), '1:1 excludes nothing');
assert.deepEqual(left({ av: 'oneToOne', activation: 'concentric' }), sort(MECHANISMS), 'VT with VA conduction is in the concentric box');
assert.equal(status({ av: 'oneToOne', activation: 'concentric' }, 'vt'), 'possible');

// Fig 9c activation boxes.
assert.deepEqual(sort(ACTIVATION.concentric), sort(MECHANISMS), 'concentric box lists all ten');
assert.deepEqual(left({ activation: 'eccentric' }), sort(['atAb', 'avrtAb', 'p2p', 'atByst', 'vt']), 'eccentric: AT or AVRT with aberrancy, pathway-to-pathway, bystander AT, VT');
for (const id of ['avnrtAb', 'jtAb', 'antidromic', 'nvnf', 'avnrtByst']) assert.equal(status({ activation: 'eccentric' }, id), 'excluded', `${id} is concentric only`);
// Pre-excited and eccentric (Fig 9c last box): pathway-to-pathway in circuit, bystander AT.
assert.deepEqual(left({ activation: 'eccentric', his: 'hvShortVerified' }).filter((id) => familyOf(id) !== 'vt'), ['atByst', 'p2p']);

// His / HV: Fig 9b rules out VT and pre-excitation; absent H or short HV = VT, pre-excited or catheter site.
assert.deepEqual(left({ his: 'hvSinus' }), sort(FAMILIES.aberrant), 'His before every QRS with sinus HV: aberrant SVT');
assert.deepEqual(left({ his: 'hvShort' }), sort(MECHANISMS), 'unverified catheter: nothing excluded');
for (const id of ['vt', ...FAMILIES.circuit, ...FAMILIES.bystander]) assert.equal(status({ his: 'hvShort' }, id), 'favored');
assert.deepEqual(left({ his: 'hvShortVerified' }), sort(['vt', ...FAMILIES.circuit, ...FAMILIES.bystander]), 'verified short HV removes aberrancy');
// Bundle branch reentry (7.4D): His before every V, but VA dissociation proves VT.
{
  const r = evaluate({ his: 'hvSinus', av: 'vMoreA' });
  assert.equal(r.certain, 'vt');
  assert.equal(r.overridden, true, 'dagger outweighs the His rule');
}

// "Supportive but not proof" (7.3A): each favors VT and excludes nothing.
for (const [group, option] of [['induction', 'ventricleOnly'], ['adeno', 'noResponse'], ['qrs', 'atypical']]) {
  assert.deepEqual(left({ [group]: option }), sort(MECHANISMS), `${group}:${option} is not proof`);
  assert.equal(status({ [group]: option }, 'vt'), 'favored', `${group}:${option} supports VT`);
}
assert.deepEqual(left({ adeno: 'terminates' }), sort(MECHANISMS), 'adenosine termination does not exclude VT (RVOT VT)');
assert.deepEqual(left({ induction: 'atrium' }), sort(MECHANISMS));
// Morphology clues.
for (const id of FAMILIES.bystander) assert.equal(status({ qrs: 'sinusPreexcited' }, id), 'favored', 'QRS like the sinus pre-excited QRS: bystander (6.8B)');
for (const id of FAMILIES.circuit) assert.equal(status({ qrs: 'fullyPreexcited' }, id), 'favored');
for (const id of FAMILIES.aberrant) assert.equal(status({ qrs: 'typicalBbb' }, id), 'favored');

// Dissociation maneuvers: atrial pacing dissociates the atria (VT certain); ventricles dissociated (VT excluded).
assert.equal(status({ dissoc: 'atria' }, 'vt'), 'certain');
assert.deepEqual(left({ dissoc: 'atria' }), sort(['avnrtAb', 'jtAb', 'vt']));
assert.deepEqual(left({ dissoc: 'ventricles' }), sort(['atAb', 'avnrtAb', 'jtAb', 'atByst', 'avnrtByst']), 'formal exclusion of VT; bystanders stay (6.8B)');

// Fig 9b worked case: typical LBBB, 1:1, His before each QRS with HV 50 ms: aberrant SVT.
assert.deepEqual(left({ qrs: 'typicalBbb', av: 'oneToOne', his: 'hvSinus' }), sort(FAMILIES.aberrant));
assert.deepEqual(left({ qrs: 'typicalBbb', av: 'oneToOne', his: 'hvSinus', activation: 'eccentric' }), ['atAb', 'avrtAb']);
assert.equal(evaluate({ his: 'hvSinus', activation: 'eccentric', adeno: 'avBlock' }).single, 'atAb', 'AV block with the tachycardia going on leaves the AT');

// Invariants over every combination of findings: a dagger always proves VT, nothing ever empties the list.
const choices = GROUPS.map((g) => [undefined, ...Object.keys(g.options)]);
let combos = 0;
const walk = (i, selection) => {
  if (i === GROUPS.length) {
    combos++;
    const r = evaluate(selection);
    assert.ok(r.remaining.length > 0, `no empty list for ${JSON.stringify(selection)}`);
    if (selection.av === 'vMoreA' || selection.dissoc === 'atria') assert.equal(r.certain, 'vt');
    else assert.equal(r.certain, null);
    if (selection.av === 'aMoreV' || selection.dissoc === 'ventricles' || selection.adeno === 'avBlock') for (const id of IMPOSSIBLE) assert.ok(!r.remaining.includes(id));
    return;
  }
  for (const option of choices[i]) walk(i + 1, option ? { ...selection, [GROUPS[i].id]: option } : selection);
};
walk(0, {});
assert.equal(combos, choices.reduce((n, c) => n * c.length, 1));

// Every effect names real mechanisms; options listed.
for (const g of GROUPS) for (const e of Object.values(g.options)) for (const id of [...(e.excludes ?? []), ...(e.favors ?? []), ...(e.certain ?? [])]) assert.ok(MECHANISMS.includes(id), `${g.id}: ${id}`);
assert.deepEqual(optionIds('his'), ['hvSinus', 'hvShort', 'hvShortVerified']);
assert.deepEqual(optionIds('none'), []);

// Text: bilingual coverage, the key teaching sentences.
for (const lang of ['tr', 'en']) {
  const t = WCT_DX_TEXT[lang];
  for (const id of MECHANISMS) assert.ok(t.mechanisms[id].name && t.mechanisms[id].note, `${lang} ${id}`);
  for (const f of FAMILY_IDS) assert.ok(t.families[f], `${lang} family ${f}`);
  for (const mark of ['*', '**', '†']) assert.ok(t.footnotes[mark], `${lang} footnote ${mark}`);
  for (const id of GROUP_IDS) {
    assert.ok(t.groups[id].title && t.groups[id].hint, `${lang} group ${id}`);
    assert.deepEqual(Object.keys(t.groups[id].options), optionIds(id), `${lang} ${id} options`);
    for (const o of Object.values(t.groups[id].options)) assert.ok(o.label && o.why);
  }
  for (const step of new Set(GROUPS.map((g) => g.step))) assert.ok(t.steps[step]);
  assert.equal(t.supportive.items.length, 3, `${lang}: the three supportive clues of 7.3A`);
  const noExclude = lang === 'tr' ? /1:1 VA iletim VT'yi dışlamaz/ : /1:1 VA conduction does not exclude VT/;
  for (const text of [t.groups.av.options.oneToOne.why, t.supportive.proof]) assert.match(text, noExclude, `${lang}: 1:1 VA does not exclude VT`);
  assert.match(t.groups.av.hint, lang === 'tr' ? /VT'yi dışlamaz/ : /does not exclude VT/);
  assert.match(t.groups.his.options.hvShort.why, lang === 'tr' ? /uygunsuz kateter konumu/ : /inappropriate His recording site/);
  assert.match(t.groups.adeno.options.terminates.why, /7\.4B/);
  assert.match(t.certain('VT', true), /7\.4D/);
  assert.doesNotMatch(t.certain('VT', false), /7\.4D/);
}

// Tab registration.
assert.ok(EP_VIEWS.includes('wct'), '#/wct is a view');
assert.ok(EP_NAV_GROUPS.find((g) => g.id === 'cases').sections.includes('wct'), 'listed beside the SVT algorithm');

// Panel on a minimal DOM.
class Node {
  constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.hidden = false; }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  append(...kids) { this.children.push(...kids); }
  appendChild(k) { this.children.push(k); return k; }
  replaceChildren(...kids) { this.children = [...kids]; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
}
const doc = { createElement: (tag) => new Node(tag), createElementNS: (ns, tag) => new Node(tag) };
const tree = (n, out = []) => { out.push(n); n.children.forEach((c) => tree(c, out)); return out; };
let lang = 'tr';
const panel = createWctDxPanel(doc, { getLang: () => lang });
assert.equal(panel.element.hidden, true);
// Worked recordings of the tab (moved from the SVT list): six wide QRS strips and a link to the fascicular VT
// entrainment clip of the Maneuvers tab, shown only when the panel can open it.
const recItems = tree(panel.element).filter((n) => n.attributes['data-wctrec-example-item'] !== undefined);
assert.deepEqual(recItems.map((n) => n.attributes['data-wctrec-example-item']), ['wct-vt-vs-svt', 'scar-vt-entrain', 'wct-vt-va-overdrive', 'wct-rspv-at', 'ap-lm-byst-avnrt', 'ap-p2p']);
assert.equal(tree(panel.element).find((n) => n.attributes['data-wctrec-example-link'] === 'fvt-entrain').hidden, true, 'no link without onOpenClip');
{
  const opened = [];
  const linked = createWctDxPanel(doc, { getLang: () => lang, onOpenClip: (id) => opened.push(id) });
  const link = tree(linked.element).find((n) => n.attributes['data-wctrec-example-link'] === 'fvt-entrain');
  assert.equal(link.hidden, false);
  link.listeners.click();
  assert.deepEqual(opened, ['fvt-entrain']);
}
panel.setActive(true);
const nodes = () => tree(panel.element);
const attr = (name, value) => nodes().find((n) => n.attributes[name] === value);
const row = (id) => attr('data-wct-mechanism', id);
const verdict = () => nodes().find((n) => n.attributes['data-wct-verdict'] !== undefined);
assert.equal(nodes().filter((n) => n.attributes['data-wct-mechanism']).length, 10, 'one row per candidate');
assert.equal(nodes().filter((n) => n.attributes['data-wct-family']).length, 4, 'grouped by Fig 9c branch');
assert.equal(nodes().filter((n) => n.attributes['data-wct-footnote']).length, 3, 'footnote legend');
assert.match(row('vt').children[0].textContent, /†$/, 'mark shown beside the name');
assert.equal(verdict().hidden, true);
attr('data-wct-option', 'av:vMoreA').listeners.click();
assert.equal(row('vt').attributes['data-status'], 'certain');
assert.equal(row('p2p').attributes['data-status'], 'excluded');
assert.match(verdict().textContent, /VT kesin/);
attr('data-wct-option', 'his:hvSinus').listeners.click();
assert.match(verdict().textContent, /dal-dal reentri/, 'bundle branch reentry named when the dagger outweighs the His rule');
assert.ok(nodes().some((n) => n.attributes['data-wct-reason'] === 'vt:certain'));
attr('data-wct-option', 'av:vMoreA').listeners.click();
assert.equal(panel.getState().selection.av, undefined, 'a second click clears the finding');
assert.equal(row('vt').attributes['data-status'], 'excluded');
nodes().find((n) => n.attributes['data-wct-reset'] !== undefined).listeners.click();
assert.deepEqual(panel.getState().selection, {});
lang = 'en';
panel.render();
assert.equal(row('vt').children[2].textContent, 'possible');
assert.match(nodes().find((n) => n.attributes['data-wct-supportive'] !== undefined).children[0].textContent, /Supportive, not proof/);
panel.setActive(false);
assert.equal(panel.element.hidden, true);
console.log(`PASS wct-dx: Fig 9c branches and footnotes (* very likely, ** impossible, † certain), concentric and eccentric boxes, 1:1 VA does not exclude VT, His/HV rules with bundle branch reentry, supportive-not-proof clues, dissociation maneuvers, ${combos} finding combinations, text, tab registration, panel`);
