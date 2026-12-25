// Braunwald simple accessory pathway algorithm (src/eps/wpw-braunwald-*.js):
// the three steps, the caveats from Fitzpatrick 1994 / Arruda 1998, the
// schematic ECG preview, the quiz and the panel wiring.
import assert from 'node:assert/strict';
import { BW_OPTIONS, BW_EXAMPLES, braunwald, wallInput, previewLeads, judgeQuiz, nextQuizSite, BW_QUIZ_SITES } from '../../src/eps/wpw-braunwald-model.js';
import { BW_TEXT } from '../../src/eps/wpw-braunwald-text.js';
import { SITES } from '../../src/eps/wpw-loc-model.js';
import { WPW_LOC_TEXT } from '../../src/eps/wpw-loc-text.js';
import { createBraunwaldGuide, complexPaths } from '../../src/eps/wpw-braunwald-guide.js';
import { createWpwLocPanel } from '../../src/eps/wpw-loc-panel.js';

// Step 1: V1 delta decides the side; the wall input depends on it.
assert.equal(braunwald({}).next, 'v1');
assert.equal(braunwald({ v1: 'pos' }).side, 'left');
assert.equal(braunwald({ v1: 'pos' }).next, 'lateral', 'left side: the transition is already at V1');
assert.equal(braunwald({ v1: 'negIso' }).next, 'transition');
assert.equal(wallInput('bogus'), null);
// Step 2: V2 septal, V3 or later free wall; V3 flagged as a grey zone (Fitzpatrick 1994).
assert.equal(braunwald({ v1: 'negIso', transition: 'v2' }).wall, 'septal');
assert.equal(braunwald({ v1: 'negIso', transition: 'v4plus' }).wall, 'free');
assert.equal(braunwald({ v1: 'negIso', transition: 'v3' }).wall, 'free');
assert.ok(braunwald({ v1: 'negIso', transition: 'v3' }).flags.includes('greyZone'));
// Step 3: inferior delta: negative posterior, positive anterior, isoelectric mid.
const site = (sel) => braunwald(sel).site;
assert.equal(site({ v1: 'negIso', transition: 'v2', inferior: 'neg' }), 'posteroseptalTricuspid');
assert.equal(site({ v1: 'negIso', transition: 'v2', inferior: 'iso' }), 'midseptal');
assert.equal(site({ v1: 'negIso', transition: 'v2', inferior: 'pos' }), 'anteroseptal');
assert.equal(site({ v1: 'negIso', transition: 'v4plus', inferior: 'neg' }), 'rightPosterior');
assert.equal(site({ v1: 'negIso', transition: 'v4plus', inferior: 'iso' }), 'rightLateral');
assert.equal(site({ v1: 'negIso', transition: 'v4plus', inferior: 'pos' }), 'rightAnterior');
assert.equal(site({ v1: 'pos', lateral: 'negIso', inferior: 'pos' }), 'leftLateral');
assert.equal(site({ v1: 'pos', lateral: 'negIso', inferior: 'neg' }), 'leftPosterior');
assert.equal(site({ v1: 'pos', lateral: 'pos', inferior: 'neg' }), 'posteroseptalMitral');
// Caveats.
assert.ok(braunwald({ v1: 'negIso', transition: 'v2', inferior: 'neg' }).flags.includes('epicardial'));
assert.deepEqual(braunwald({ v1: 'negIso', transition: 'v2', inferior: 'iso' }).sites, ['midseptal', 'posteroseptalMitral']);
const fibrous = braunwald({ v1: 'pos', lateral: 'pos', inferior: 'pos' });
assert.equal(fibrous.site, null, 'no Kent bundle in the anterior mitral annulus');
assert.ok(fibrous.flags.includes('fibrous'));
// Stale inputs from the other branch are ignored.
assert.equal(site({ v1: 'pos', transition: 'v2', lateral: 'negIso', inferior: 'pos' }), 'leftLateral');

// Every combination gives known sites, and every flag / step / meaning has a text in both languages.
for (const v1 of BW_OPTIONS.v1) for (const w of BW_OPTIONS[wallInput(v1)]) for (const inferior of BW_OPTIONS.inferior) {
  const r = braunwald({ v1, [wallInput(v1)]: w, inferior });
  assert.equal(r.next, null);
  for (const id of r.sites) assert.ok(SITES.includes(id), id);
  for (const lang of ['tr', 'en']) {
    for (const f of r.flags) assert.ok(BW_TEXT[lang].flags[f], `${lang} flag ${f}`);
    for (const p of r.path) assert.ok(BW_TEXT[lang].means[p.means] && BW_TEXT[lang].steps[p.input].options[p.option], `${lang} ${p.input}`);
  }
}
// Examples reproduce their own site; the quiz judges them.
for (const id of BW_QUIZ_SITES) {
  assert.equal(site(BW_EXAMPLES[id]), id, `example ${id}`);
  assert.equal(judgeQuiz(id, id), 'exact');
}
assert.equal(judgeQuiz('midseptal', 'posteroseptalMitral'), 'acceptable');
assert.equal(judgeQuiz('leftLateral', 'rightAnterior'), 'wrong');
assert.notEqual(nextQuizSite('leftLateral', () => 0), 'leftLateral');
assert.ok(BW_QUIZ_SITES.includes(nextQuizSite(null, () => 0.9999)));

// Preview: transition lead, unknown leads, inferior polarity.
const lv = previewLeads({ v1: 'negIso', transition: 'v3' });
assert.equal(lv.v1.main, 'S'); assert.equal(lv.v2.main, 'S'); assert.equal(lv.v3.main, 'RS'); assert.equal(lv.v6.main, 'R');
assert.equal(lv.ii, null, 'inferior leads unknown until chosen');
assert.equal(previewLeads({ inferior: 'neg' }).avf.delta, 'deepNeg');
assert.equal(previewLeads({ v1: 'pos' }).v4.main, 'R', 'left pathway: every precordial lead upright');
assert.equal(previewLeads({ v1: 'negIso' }).i.delta, 'pos', 'right side: lead I delta positive');
assert.equal(previewLeads({ v1: 'pos' }).i, null, 'left side: lead I waits for its step');
assert.equal(previewLeads({ v1: 'pos', lateral: 'negIso' }).avl.delta, 'neg');
const d = complexPaths({ delta: 'pos', main: 'R' }, 0, 50, 100, 30);
assert.match(d.delta, /^M30\.0 50\.0 L42\.0 43\.4$/, 'delta slur rises from the PR end');
assert.ok(!/NaN/.test(d.qrs + d.p));

// No em dash in the text (user rule).
assert.ok(!JSON.stringify(BW_TEXT).includes(String.fromCharCode(0x2014)));

// Guide on a minimal DOM.
class Node {
  constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.hidden = false; }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  append(...kids) { this.children.push(...kids); }
  replaceChildren(...kids) { this.children = [...kids]; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
}
const doc = { createElement: (tag) => new Node(tag), createElementNS: (ns, tag) => new Node(tag) };
const walk = (n, out = []) => { out.push(n); n.children.forEach((c) => walk(c, out)); return out; };
const loaded = [];
const guide = createBraunwaldGuide(doc, { getLang: () => 'tr', siteName: (id) => WPW_LOC_TEXT.tr.loc.sites[id].name, onLoadSite: (id) => loaded.push(id) });
const nodes = () => walk(guide.element);
const by = (attr, value) => nodes().find((n) => n.attributes[attr] === value);
const click = (attr, value) => by(attr, value).listeners.click();
const result = () => nodes().find((n) => 'data-wpw-bw-result' in n.attributes);
assert.equal(nodes().filter((n) => n.attributes['data-wpw-bw-site']).length, 10, 'ten sites on the map');
assert.equal(nodes().filter((n) => n.attributes['data-wpw-bw-lead']).length, 11, 'V1-V6 plus I, aVL, II, III, aVF');
assert.equal(by('data-wpw-bw-step', 'lateral').hidden, true, 'lead I / aVL step hidden until V1 is positive');
click('data-wpw-bw-option', 'v1:negIso');
assert.equal(by('data-wpw-bw-lead', 'v2').attributes['data-focus'], 'true', 'precordial leads highlighted for step 2');
click('data-wpw-bw-option', 'transition:v2');
click('data-wpw-bw-option', 'inferior:pos');
assert.equal(result().attributes['data-site'], 'anteroseptal');
assert.match(result().textContent, new RegExp(WPW_LOC_TEXT.tr.loc.sites.anteroseptal.name));
assert.equal(by('data-wpw-bw-site', 'anteroseptal').attributes['data-status'], 'best');
assert.ok(by('data-wpw-bw-focus', 'right:septal:anterior'), 'focus window narrows to side, wall and level');
assert.ok(by('data-wpw-bw-transition', 'v2'), 'transition marked on V2');
click('data-wpw-bw-load', '');
assert.deepEqual(loaded, ['anteroseptal']);
click('data-wpw-bw-option', 'v1:pos');
assert.deepEqual(guide.getState().sel, { v1: 'pos', inferior: 'pos' }, 'changing V1 clears only the wall step');
assert.equal(by('data-wpw-bw-step', 'lateral').hidden, false);
assert.equal(by('data-wpw-bw-step', 'transition').hidden, true);
// Map click loads that site's example.
by('data-wpw-bw-site', 'rightPosterior').listeners.click();
assert.equal(result().attributes['data-site'], 'rightPosterior');
// Quiz.
guide.startQuiz('midseptal');
assert.equal(guide.element.attributes['data-quiz'], 'true');
assert.equal(by('data-wpw-bw-lead', 'iii').attributes['data-known'], 'true', 'quiz ECG drawn');
assert.ok(!nodes().some((n) => n.attributes['data-wpw-bw-focus']), 'no hint before the answer');
by('data-wpw-bw-site', 'posteroseptalMitral').listeners.click();
assert.equal(guide.getState().quiz.verdict, 'acceptable');
assert.deepEqual(guide.getState().score, { right: 1, total: 1 });
assert.equal(by('data-wpw-bw-site', 'midseptal').attributes['data-status'], 'answer');
click('data-wpw-bw-reset', '');
assert.equal(guide.getState().quiz, null);

// Panel wiring: the guide sits on the localization page and loads Arruda.
const panel = createWpwLocPanel(doc, { getLang: () => 'en' });
panel.setActive(true);
const pn = () => walk(panel.element);
assert.ok(pn().some((n) => 'data-wpw-bw' in n.attributes), 'guide inside the WPW panel');
assert.match(pn().find((n) => 'data-wpw-bw' in n.attributes).children[0].textContent, /Simple algorithm/);
pn().find((n) => n.attributes['data-wpw-bw-option'] === 'v1:pos').listeners.click();
pn().find((n) => n.attributes['data-wpw-bw-option'] === 'lateral:negIso').listeners.click();
pn().find((n) => n.attributes['data-wpw-bw-option'] === 'inferior:neg').listeners.click();
pn().find((n) => 'data-wpw-bw-load' in n.attributes).listeners.click();
assert.equal(pn().find((n) => 'data-wpw-verdict' in n.attributes).attributes['data-site'], 'leftPosterior', 'Arruda shows the same site');

console.log('PASS wpw braunwald: 3 steps, caveats, preview, quiz, panel');
