import assert from 'node:assert/strict';
import { AP_ABLATION_EXAMPLES, AP_RF_ORT, AP_SITE_SETS, AP_SITE_TEXT, apAblationNote, apAblationRecording, apAblationTitle, checkSiteRanking } from '../../src/eps/ap-ablation-recordings.js';
import { createApAblationPanel } from '../../src/eps/ap-ablation-panel.js';
import { epRecording, epClips } from '../../src/eps/ep-cases.js';
import { EP_CLIP_TEXT } from '../../src/eps/ep-case-text.js';
import { TWO_AP_STRIPS } from '../../src/eps/ep-cases-dx2.js';
import { standardEpsMeasurements } from '../../src/eps/eps-standard-recordings.js';
import { waveLabel } from '../../src/eps/ep-egm.js';
import { buildLadder, inferLadderEvents } from '../../src/eps/ep-ladder.js';
for (const [id] of AP_ABLATION_EXAMPLES) {
  const r = apAblationRecording(id);
  for (const [ch, events] of Object.entries(r.events)) {
    assert.ok(r.channels.includes(ch));
    for (const e of events) assert.ok(e.t >= 0 && e.t < r.windowMs && Number.isFinite(e.t));
  }
}
const ante = apAblationRecording('ap-map-antegrade');
assert.deepEqual(standardEpsMeasurements(ante), { 'V local→delta': 40, 'AH post': 80, 'HV post': 45 });
assert.equal(ante.events['ecg-ii'].filter((e) => e.type === 'delta').length, 3);
assert.equal(ante.events['ecg-ii'].filter((e) => e.type === 'V').length, 6);
assert.ok(!ante.events['abl-d'].some((e) => e.type === 'AP'));
const potential = apAblationRecording('ap-map-potential');
assert.deepEqual(standardEpsMeasurements(potential), { 'AP→delta': 40, 'A→AP local': 32 });
assert.equal(waveLabel({ type: 'AP' }, false), 'AP');
assert.deepEqual(standardEpsMeasurements(apAblationRecording('ap-map-retrograde')), {
  'VA local pre': 65, 'S–A pre': 145, 'S–V local': 80, 'S–A His post': 200
});
const retro = apAblationRecording('ap-map-retrograde');
const firstA = (occ) => Object.entries(retro.events).flatMap(([ch, list]) => list.filter((e) => e.type === 'A').slice(occ, occ + 1).map((e) => ({ ch, t: e.t }))).sort((a, b) => a.t - b.t)[0].ch;
assert.equal(firstA(0), 'abl-d');
assert.equal(firstA(3), 'his-p');
const ladder = buildLadder(inferLadderEvents(retro.events, { mechanism: retro.mechanism }), { until: retro.windowMs });
assert.equal(ladder.links.filter((l) => l.kind === 'ap-retro').length, 3);
assert.ok(!ladder.links.some((l) => l.kind === 'ap-retro' && l.to[1] > 1700));
assert.equal(ladder.links.filter((l) => l.kind === 'retro-fast' && l.to[1] > 1700).length, 3);

// Phase F39, Handbook 8.5C (Tracings 8.5c-i to iii): annular site ranking. Local V 30 ms late, 10 ms late with an
// initial unipolar r, 10 ms early with near A-V fusion and a QS; the best is the earliest with a QS.
const m = (id) => standardEpsMeasurements(apAblationRecording(id));
assert.deepEqual(m('ap-site-ante-a'), { 'delta → Map V': 10, 'Map A → V': 30 });
assert.deepEqual(m('ap-site-ante-b'), { 'delta → Map V': 30, 'Map A → V': 50 });
assert.deepEqual(m('ap-site-ante-c'), { 'delta → Map V': -10, 'Map A → V': 10 });
const uniV = (id) => apAblationRecording(id).events['abl-uni'].filter((e) => e.amp !== -0.2);
assert.ok(uniV('ap-site-ante-c').every((e) => e.amp < 0), 'best site: QS');
for (const id of ['ap-site-ante-a', 'ap-site-ante-b']) assert.ok(uniV(id)[0].amp > 0, `${id}: initial unipolar r`);
const [anteSet, psSet] = AP_SITE_SETS;
const byEarliestV = [...anteSet.sites].sort((a, b) => m(a)['delta → Map V'] - m(b)['delta → Map V']);
assert.deepEqual([...anteSet.best], byEarliestV, 'ranking = earliest local V first');
assert.notDeepEqual([...anteSet.sites], [...anteSet.best], 'display order is not the answer');
// Handbook 8.5D (Tracings 8.5d-ii/iii): during ORT the good site has its A before the PCS reference, a negative
// unipolar A and a larger V; the poor site an A after the reference, a positive unipolar A and a tiny V.
assert.deepEqual(m('ap-site-ps-a'), { 'PCS A → Map A': -15, 'Map V → A': 20, TCL: 340 });
assert.deepEqual(m('ap-site-ps-b'), { 'PCS A → Map A': 10, 'Map V → A': 40, TCL: 340 });
const uniA = (id) => { const r = apAblationRecording(id); const a = r.events['abl-d'].find((e) => e.type === 'A').t; return r.events['abl-uni'].find((e) => e.t === a).amp; };
assert.ok(uniA('ap-site-ps-a') < 0 && uniA('ap-site-ps-b') > 0, 'unipolar A negative at the good site, positive at the poor one');
const vAmp = (id) => apAblationRecording(id).events['abl-d'].find((e) => e.type === 'V').amp;
assert.ok(vAmp('ap-site-ps-a') > 4 * vAmp('ap-site-ps-b'), 'tiny V at the poor site');
assert.deepEqual([...psSet.best], ['ap-site-ps-a', 'ap-site-ps-b']);
// Ranking check: correct, wrong (with per-site expected rank) and incomplete.
const ranks = (set, order) => Object.fromEntries(order.map((id, i) => [id, i + 1]));
assert.deepEqual(checkSiteRanking('ante', ranks(anteSet, anteSet.best)), { complete: true, correct: true, sites: anteSet.sites.map((id) => ({ id, rank: anteSet.best.indexOf(id) + 1, expected: anteSet.best.indexOf(id) + 1, ok: true })) });
const wrong = checkSiteRanking('ante', ranks(anteSet, anteSet.sites));
assert.ok(wrong.complete && !wrong.correct && wrong.sites.find((x) => x.id === 'ap-site-ante-c').expected === 1);
assert.equal(checkSiteRanking('ante', { 'ap-site-ante-a': 1, 'ap-site-ante-b': 1, 'ap-site-ante-c': 2 }).complete, false, 'duplicate ranks');
assert.equal(checkSiteRanking('ps', { 'ap-site-ps-a': 1 }).complete, false, 'missing rank');
assert.equal(checkSiteRanking('nope', {}), null);
// RF during ORT at the good site (Tracing 8.5d-iii): block 700 ms after RF onset, the last event in tachycardia is a V.
const rfOrt = apAblationRecording('ap-ps-rf-ort');
assert.equal(AP_RF_ORT.block - AP_RF_ORT.rfOn, 700);
const lastV = rfOrt.events['his-d'].filter((e) => e.type === 'V' && e.t < AP_RF_ORT.sinus).at(-1).t;
const tachyA = Object.values(rfOrt.events).flat().filter((e) => e.type === 'A' && e.t < AP_RF_ORT.sinus);
assert.ok(tachyA.every((e) => e.t < lastV) && tachyA.some((e) => e.t > AP_RF_ORT.rfOn), 'last event V: no A after the last tachycardia V');
assert.equal(lastV, AP_RF_ORT.vs.at(-1));
assert.ok(rfOrt.rf && rfOrt.markers.some((x) => /V\*/.test(x.label.en)));
for (const lang of ['tr', 'en']) {
  assert.match(AP_SITE_TEXT['ap-ps-rf-ort'][lang], /700 ms/);
  assert.match(AP_SITE_TEXT.ante[lang].rule, lang === 'en' ? /at least as early as delta onset/ : /en az delta başlangıcı kadar erken/);
  for (const set of AP_SITE_SETS) for (const id of [...set.sites, ...(set.result ? [set.result] : [])]) {
    assert.ok(apAblationTitle(id, lang).includes('AP') && apAblationNote(id, lang).length > 50, `${id} ${lang} title and note`);
    if (set.sites.includes(id)) assert.ok(AP_SITE_TEXT[set.id][lang][id].length > 50, `${id} ${lang} feature`);
  }
}
assert.equal(apAblationTitle('ap-map-antegrade', 'en'), AP_ABLATION_EXAMPLES[0][2]);

// Handbook 8.5C, Tracings 8.5c-iv/v: two left pathways on the manifest case's treatment tab (ep-cases-dx2.js).
const rf1 = epRecording(TWO_AP_STRIPS.first.id), rf2 = epRecording(TWO_AP_STRIPS.second.id);
const mm = (r) => standardEpsMeasurements(r);
assert.equal(mm(rf1)['S–V DCS (after)'] - mm(rf1)['S–V DCS (before)'], 19, 'DCS stimulus-V +19 ms (handbook)');
assert.ok(mm(rf1)['Map A → V (after)'] > mm(rf1)['Map A → V (before)'], 'local AV lengthens');
const deltas = (r) => r.events['ecg-ii'].filter((e) => e.type === 'delta');
assert.equal(deltas(rf1).length, 6, 'preexcitation persists after the first block');
assert.ok(deltas(rf1).slice(0, 2).every((e) => e.amp > 0) && deltas(rf1).slice(2).every((e) => e.amp < 0), 'initial positive delta deflection lost');
assert.equal(mm(rf2)['delta → Map V'], -20, 'second pathway site: V 20 ms before the delta (handbook)');
assert.equal(deltas(rf2).length, TWO_AP_STRIPS.second.blockFrom, 'delta abruptly gone after the third beat');
assert.ok(mm(rf2)['Map A → V (after block)'] > mm(rf2)['Map A → V (before block)'] && mm(rf2)['S–V DCS (after block)'] > mm(rf1)['S–V DCS (after)']);
for (const r of [rf1, rf2]) {
  assert.ok(epClips('ap-left-manifest', 'treatment').includes(r.id) && r.rf);
  for (const lang of ['tr', 'en']) assert.match(EP_CLIP_TEXT[r.id][lang].text, lang === 'en' ? /second (left )?pathway/ : /ikinci (sol )?yol/);
}
assert.match(EP_CLIP_TEXT[rf1.id].en.text, /203 → 222/);

// The panel against a minimal fake DOM: rank, check, feedback, the RF result button.
function fakeElement(tagName) {
  const node = { tagName, children: [], attributes: {}, listeners: {}, textContent: '', hidden: false, value: '', className: '',
    append(...kids) { node.children.push(...kids); }, replaceChildren(...kids) { node.children = kids; },
    setAttribute(k, v) { node.attributes[k] = String(v); }, getAttribute(k) { return node.attributes[k] ?? null; },
    addEventListener(type, fn) { node.listeners[type] = fn; } };
  return node;
}
const walk = (n) => [n, ...n.children.flatMap(walk)];
let lang = 'en'; const opened = [];
const panel = createApAblationPanel({ createElement: fakeElement }, { getLang: () => lang, onRecording: (r) => opened.push(r) });
const find = (attr, val) => walk(panel.element).find((n) => n.attributes[attr] === val);
const textOf = (n) => walk(n).map((x) => x.textContent).join(' ');
find('data-ap-site', 'ap-site-ante-b').listeners.click();
assert.equal(opened.at(-1).id, 'ap-site-ante-b'); assert.equal(opened.at(-1).lab, 'ap-ablation');
assert.match(textOf(panel.element), /rank the sites from best/);
find('data-ap-rank-check', 'ante').listeners.click();
assert.match(textOf(find('data-ap-rank-feedback', 'ante')), /different rank/);
[['ap-site-ante-a', '1'], ['ap-site-ante-b', '2'], ['ap-site-ante-c', '3']].forEach(([id, v]) => { find('data-ap-rank', id).value = v; });
find('data-ap-rank-check', 'ante').listeners.click();
assert.match(textOf(find('data-ap-rank-feedback', 'ante')), /not correct.*Site C: your rank 3, correct rank 1/);
assert.match(textOf(find('data-ap-rank-feedback', 'ante')), /1\. Site C: local V 10 ms before delta onset/);
const result = find('data-ap-recording', 'ap-ps-rf-ort');
assert.ok(result.hidden, 'RF result hidden before the check');
find('data-ap-rank', 'ap-site-ps-a').value = '1'; find('data-ap-rank', 'ap-site-ps-b').value = '2';
find('data-ap-rank-check', 'ps').listeners.click();
assert.match(textOf(find('data-ap-rank-feedback', 'ps')), /^\s*The ranking is correct/);
assert.ok(!result.hidden); result.listeners.click();
assert.equal(opened.at(-1).id, 'ap-ps-rf-ort');
lang = 'tr'; panel.render();
assert.match(textOf(find('data-ap-rank-feedback', 'ps')), /Sıralama doğru/);
console.log('PASS AP ablation: early V/delta, preserved AH/HV, AP label, local VA vs S–A, post-ablation sequence; site ranking (annular sites 30/10 ms late and 10 ms early with QS, posteroseptal ORT poor vs good site, check and feedback in the panel), RF during ORT ends on a V, two left pathways (DCS stimulus-V +19 ms with persistent delta, then abrupt loss)');
