// PAC / PVC source-region exercise (research/EASY_ECG_EP_OZGUN_GELISTIRME_RAPORU.md, phase C;
// patterns: research/EP_FAZ_BCD_KAYNAK_STORYBOARD.md). The 12 leads come from one dipole and
// keep their time and polarity relations; each example's features are read back from its
// leads; overlapping patterns give low confidence; a scar example locates an exit only; the
// atrial catheter recording shows the sampling limit; no accuracy percentage is shown.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEADS, leadsOf, sampleLeads, polarity, transitionLead } from '../../src/eps/ecg12.js';
import {
  ORIGIN_KINDS, ORIGIN_EXAMPLES, REGIONS, REGION_PATTERNS,
  originFeatures, likelyRegions, gradeOrigin, originRecording, nextExample, catheterReading
} from '../../src/eps/ep-origin.js';
import { FOUR_CATHETER_PATTERNS, SIMULTANEOUS_MS, fourCatheterPattern, activationSequence } from '../../src/eps/ep-activation-map.js';
import { ORIGIN_TEXT } from '../../src/eps/ep-origin-text.js';
import { resolveRef, measure } from '../../src/eps/ep-cases.js';

// 1. One dipole: Einthoven and the augmented leads hold at every sample of every example.
for (const e of ORIGIN_EXAMPLES) {
  const s = sampleLeads(e.lobes, { from: 0, to: 230, step: 5 });
  s.t.forEach((_, i) => {
    const v = Object.fromEntries(LEADS.map((l) => [l, s.leads[l][i]]));
    assert.ok(Math.abs(v.III - (v.II - v.I)) < 1e-12, `${e.id}: III = II - I`);
    assert.ok(Math.abs(v.aVR + v.aVL + v.aVF) < 1e-12, `${e.id}: aVR + aVL + aVF = 0`);
  });
}
// A pure leftward vector is positive in I and V6, negative in aVR; a pure inferior one positive in II, III, aVF.
const left = leadsOf([1, 0, 0]);
assert.ok(left.I > 0 && left.V6 > 0 && left.aVR < 0);
const down = leadsOf([0, 1, 0]);
assert.ok(down.II > 0 && down.III > 0 && down.aVF > 0 && down.V1 < 0, 'an inferior vector is negative in the superiorly placed V1');
// A flat lead is never the transition: a pure inferior vector leaves V5-V6 flat and V1-V4 negative.
assert.equal(transitionLead(sampleLeads([{ dir: [0, 1, 0], t: 50, sigma: 20, amp: 1 }], { from: 0, to: 120 })), null);
assert.equal(transitionLead(sampleLeads([], { from: 0, to: 50 })), null, 'all-zero leads: no transition');
assert.equal(polarity([0, 0.5, -0.1]), '+');
assert.equal(polarity([0, 0.3, -0.3]), '±');
assert.equal(polarity([0, 0.001, -0.001]), '0');

// 2. Each example: the features read from its leads and the likely regions (storyboard C).
const expected = {
  'pvc-rvot': { bundle: 'LBBB', axis: 'inferior', transition: 'V4', likely: ['rvot'], confidence: 'moderate' },
  'pvc-rvot-v3': { bundle: 'LBBB', axis: 'inferior', transition: 'V3', likely: ['rvot', 'lvot-cusp'], confidence: 'low' },
  'pvc-lvot-cusp': { axis: 'inferior', transition: 'V2', leadI: '-', likely: ['lvot-cusp'], confidence: 'moderate' },
  // LV summit and the superior mitral annulus share the RBBB, inferior-axis, lead I negative pattern (C10, C11).
  'pvc-lv-summit': { bundle: 'RBBB', axis: 'inferior', leadI: '-', likely: ['lv-summit', 'mitral-superior'], confidence: 'low' },
  'pvc-mitral-superior': { bundle: 'RBBB', axis: 'inferior', likely: ['lv-summit', 'mitral-superior'], confidence: 'low' },
  'pvc-ta-free-wall': { bundle: 'LBBB', axis: 'superior', leadI: '+', aVL: '+', likely: ['ta-free-wall'], confidence: 'moderate' },
  'vt-lv-inferior-scar': { bundle: 'RBBB', axis: 'superior', likely: ['lv-inferior'], confidence: 'moderate', reasons: ['single', 'scarExit'] },
  'pac-crista-high': { v1: '±', axis: 'inferior', leadI: '+', aVR: '-', likely: ['crista-high'], confidence: 'moderate' },
  // Mid lateral RA and anteroseptal RA: the same surface P pattern; only the catheters separate them (Handbook 3.2).
  'pac-ra-mid': { v1: '±', axis: 'intermediate', leadI: '+', aVR: '-', likely: ['ra-mid', 'anteroseptal'], confidence: 'low' },
  'pac-anteroseptal': { v1: '±', axis: 'intermediate', leadI: '+', aVL: '+', likely: ['ra-mid', 'anteroseptal'], confidence: 'low' },
  'pac-cs-ostium': { axis: 'superior', aVL: '+', likely: ['cs-ostium'], confidence: 'moderate' },
  'pac-ta-superior': { v1: '-', likely: ['ta-superior'], confidence: 'moderate' },
  'pac-rspv': { v1: '+', axis: 'inferior', likely: ['crista-high', 'rspv'], confidence: 'low' },
  'pac-la-high': { v1: '+', axis: 'inferior', leadI: '0', likely: ['rspv', 'la-high'], confidence: 'low' },
  'pac-laa': { v1: '+', axis: 'inferior', leadI: '-', aVL: '-', likely: ['laa'], confidence: 'moderate' }
};
for (const e of ORIGIN_EXAMPLES) {
  const want = expected[e.id];
  assert.ok(want, `${e.id}: storyboard row`);
  const r = likelyRegions(e);
  for (const key of ['bundle', 'axis', 'transition', 'leadI', 'aVL', 'aVR', 'v1']) if (key in want) assert.equal(r.features[key], want[key], `${e.id}: ${key}`);
  assert.deepEqual(r.likely, want.likely, `${e.id}: likely regions`);
  assert.equal(r.confidence, want.confidence, `${e.id}: confidence`);
  if (want.reasons) assert.deepEqual(r.reasons, want.reasons);
  assert.ok(r.likely.includes(e.region), `${e.id}: the source region is among the likely ones`);
  assert.equal(gradeOrigin(e, e.region), 'match');
  for (const other of REGIONS[e.kind].filter((x) => x !== e.region)) {
    assert.equal(gradeOrigin(e, other), r.likely.includes(other) ? 'compatible' : 'mismatch', `${e.id} vs ${other}`);
  }
  assert.ok(REGIONS[e.kind].includes(e.region));
}
// LV summit: the aVL negative deflection is deeper than aVR's (the source's aVL/aVR Q ratio, read qualitatively);
// the left cusp example is not a summit pattern (no RBBB, aVL not deeper).
{
  const summit = likelyRegions(ORIGIN_EXAMPLES.find((e) => e.id === 'pvc-lv-summit')).features;
  assert.ok(summit.avlAvr > 1.1 && summit.aVR === '-', 'summit: aVL deeper than aVR, aVR negative');
  assert.ok(!likelyRegions(ORIGIN_EXAMPLES.find((e) => e.id === 'pvc-lvot-cusp')).likely.includes('lv-summit'), 'left cusp example is not a summit pattern');
}
for (const kind of ORIGIN_KINDS) for (const region of REGIONS[kind]) {
  assert.ok(REGION_PATTERNS[region], `${region}: pattern`);
  assert.ok(ORIGIN_EXAMPLES.some((e) => e.region === region), `${region}: an example`);
}
// The transition read from the leads is the first precordial lead with R at least S.
const rvot = sampleLeads(ORIGIN_EXAMPLES.find((e) => e.id === 'pvc-rvot').lobes, { from: 0, to: 230 });
assert.equal(transitionLead(rvot), 'V4');
assert.ok(Math.max(...rvot.leads.V3) < Math.max(...rvot.leads.V3.map((v) => -v)), 'V3 still S-dominant');

// 3. Atrial catheter recordings: the earliest recorded A relative to P onset, measured from the events.
for (const e of ORIGIN_EXAMPLES.filter((x) => x.kind === 'atrial')) {
  const rec = originRecording(e);
  for (const c of rec.calipers) assert.ok(resolveRef(rec, c.a) && resolveRef(rec, c.b));
  assert.equal(measure(rec, rec.calipers[0]), rec.earliestLead, `${e.id}: P-A measured from the events`);
  assert.ok(Object.values(rec.events).flat().every((ev) => ev.t >= 0 && ev.t <= rec.windowMs));
}
// The strip's surface P comes from the same dipole: its dominant sign in II and V1 matches the 12-lead.
for (const e of ORIGIN_EXAMPLES.filter((x) => x.kind === 'atrial')) {
  const rec = originRecording(e);
  const f = originFeatures(e);
  for (const [ch, pol] of [['ecg-ii', polarity(sampleLeads(e.lobes, { from: 0, to: 130 }).leads.II, 0.01)], ['ecg-v1', f.v1]]) {
    const ps = rec.events[ch].filter((x) => x.type === 'P');
    const pos = Math.max(0, ...ps.map((x) => x.amp)), neg = Math.max(0, ...ps.map((x) => -x.amp));
    const strip = pos > neg * 1.25 ? '+' : neg > pos * 1.25 ? '-' : '±';
    assert.equal(strip, pol, `${e.id} ${ch}: strip P ${strip} = 12-lead ${pol}`);
  }
}
assert.ok(originRecording(ORIGIN_EXAMPLES.find((e) => e.id === 'pac-crista-high')).earliestLead < 0, 'catheter near the focus: A before P');
assert.ok(originRecording(ORIGIN_EXAMPLES.find((e) => e.id === 'pac-rspv')).earliestLead > 0, 'unsampled focus: earliest A after P');
assert.equal(originRecording(ORIGIN_EXAMPLES.find((e) => e.id === 'pvc-rvot')), null, 'PVC examples have no catheter strip');

// 4. Four-catheter localization (Handbook 3.2, p. 57): the six patterns, each reproduced by the catheter bar
// chart (activationSequence of the example's recording) and read back by fourCatheterPattern.
{
  const atrial = ORIGIN_EXAMPLES.filter((x) => x.kind === 'atrial');
  const rel = (seq, ch) => seq.find((r) => r.ch === ch).rel;
  const CS = ['cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12'];
  for (const e of atrial) {
    const { sequence, pattern } = catheterReading(e);
    assert.ok(FOUR_CATHETER_PATTERNS.includes(e.catheterPattern), `${e.id}: book pattern`);
    assert.equal(pattern, e.catheterPattern, `${e.id}: bar chart reads as ${e.catheterPattern}`);
    assert.deepEqual(sequence.map((r) => r.ch), ['hra', 'lra', 'his-d', ...CS], `${e.id}: HRA, LRA, His and all five CS bipoles in recorder order`);
    assert.deepEqual(sequence, activationSequence(originRecording(e), 0), `${e.id}: the bars come from the recording events`);
    assert.ok(Math.min(...sequence.map((r) => r.rel)) === 0);
  }
  const reading = (id) => catheterReading(ORIGIN_EXAMPLES.find((x) => x.id === id)).sequence;
  // 1. His earliest: anteroseptal RA; the His catheter sits near the focus (A before P onset).
  const as = reading('pac-anteroseptal');
  assert.ok(onlyEarliest(as, 'his-d'), 'anteroseptal: His A first');
  assert.ok(originRecording(ORIGIN_EXAMPLES.find((x) => x.id === 'pac-anteroseptal')).earliestLead < 0, 'anteroseptal: His A before P onset');
  // 2. Proximal CS earliest: posteroseptal; CS activates proximal to distal.
  const cso = reading('pac-cs-ostium');
  assert.ok(onlyEarliest(cso, 'cs-910') && CS.every((c, i) => i === 0 || rel(cso, c) > rel(cso, CS[i - 1])), 'CS ostium: proximal CS first, proximal to distal');
  // 3. High and low RA equally early, both before His and CS: elsewhere in the RA; no catheter at the focus.
  const mid = reading('pac-ra-mid');
  assert.ok(Math.abs(rel(mid, 'hra') - rel(mid, 'lra')) <= SIMULTANEOUS_MS && Math.max(rel(mid, 'hra'), rel(mid, 'lra')) < Math.min(rel(mid, 'his-d'), ...CS.map((c) => rel(mid, c))), 'mid RA: HRA = LRA, before His and CS');
  assert.ok(originRecording(ORIGIN_EXAMPLES.find((x) => x.id === 'pac-ra-mid')).earliestLead > 0, 'mid RA: unsampled focus');
  // 4. Distal CS earliest: lateral LA; CS activates distal to proximal.
  const laa = reading('pac-laa');
  assert.ok(onlyEarliest(laa, 'cs-12') && CS.every((c, i) => i === 0 || rel(laa, c) < rel(laa, CS[i - 1])), 'LAA: distal CS first, distal to proximal');
  // 5. High LA: all five CS bipoles within about 5 ms, before the RA and His.
  const roof = reading('pac-la-high');
  const csT = CS.map((c) => rel(roof, c));
  assert.ok(Math.max(...csT) - Math.min(...csT) <= SIMULTANEOUS_MS, 'high LA: CS bipoles virtually simultaneous');
  assert.ok(Math.max(...csT) < Math.min(rel(roof, 'hra'), rel(roof, 'lra'), rel(roof, 'his-d')), 'high LA: CS before HRA, LRA and His');
  // 6. RSPV: HRA before every CS bipole (an RA-looking sequence from a left atrial focus), earliest A after P onset.
  const rspv = reading('pac-rspv');
  assert.ok(CS.every((c) => rel(rspv, 'hra') < rel(rspv, c)) && onlyEarliest(rspv, 'hra'), 'RSPV: HRA before the CS');
  // Every one of the six patterns has an example, and each region's example keeps one book pattern.
  for (const id of FOUR_CATHETER_PATTERNS) assert.ok(atrial.some((e) => e.catheterPattern === id), `${id}: an example`);
  // Classifier edges: ties and missing catheters.
  const seq = (o) => Object.entries(o).map(([ch, r]) => ({ ch, label: ch, t: r, rel: r }));
  assert.equal(fourCatheterPattern(seq({ hra: 0, 'his-d': 0, 'cs-910': 10, 'cs-12': 20 })), null, 'His tied with HRA: no single earliest, no reading');
  assert.equal(fourCatheterPattern(seq({ hra: 20, 'his-d': 30, 'cs-910': 0, 'cs-12': 4 })), 'cs-simultaneous', 'CS within the tolerance: simultaneous before proximal-first');
  assert.equal(fourCatheterPattern(seq({ hra: 20, 'his-d': 30, 'cs-910': 0, 'cs-12': 6 })), 'cs-proximal-first');
  assert.equal(fourCatheterPattern(seq({ hra: 0, lra: 5, 'his-d': 30, 'cs-910': 40, 'cs-12': 50 })), 'hra-equals-lra');
  assert.equal(fourCatheterPattern(seq({ hra: 0, lra: 6, 'his-d': 30, 'cs-910': 40, 'cs-12': 50 })), 'hra-before-cs');
  assert.equal(fourCatheterPattern(seq({ 'his-d': 0, 'cs-910': 10, 'cs-12': 20 })), null, 'no HRA: no reading');
  assert.equal(fourCatheterPattern([]), null);
  assert.equal(catheterReading(ORIGIN_EXAMPLES.find((x) => x.id === 'pvc-rvot')), null, 'PVC examples: no catheter reading');
  for (const lang of ['tr', 'en']) {
    const t = ORIGIN_TEXT[lang];
    assert.deepEqual(Object.keys(t.catheterRules), [...FOUR_CATHETER_PATTERNS], `${lang}: six-rule card in the book's order`);
    for (const key of ['catheterTitle', 'catheterThis', 'catheterCaution', 'mapTitle']) assert.ok(t[key], `${lang} ${key}`);
  }
  assert.match(ORIGIN_TEXT.tr.catheterRules['hra-before-cs'], /pulmoner ven/);
  assert.match(ORIGIN_TEXT.en.catheterCaution, /not the focus/);
}
function onlyEarliest(seq, ch) {
  const first = seq.find((r) => r.ch === ch).rel;
  return seq.every((r) => r.ch === ch || r.rel > first);
}

// 5. Deterministic order, text and wording: no accuracy percentage, no definite-target claim.
assert.equal(nextExample('atrial').id, 'pac-crista-high');
assert.equal(nextExample('atrial', 'pac-laa').id, 'pac-crista-high', 'wraps around');
for (const lang of ['tr', 'en']) {
  const t = ORIGIN_TEXT[lang];
  for (const kind of ORIGIN_KINDS) for (const region of REGIONS[kind]) assert.ok(t.regions[region], `${region} ${lang}`);
  for (const key of ['single', 'overlap', 'partial', 'scarExit']) assert.ok(t.reasons[key]);
  const all = JSON.stringify(t, (k, v) => (typeof v === 'function' ? v.toString() : v));
  assert.ok(!all.includes('%'), `${lang}: no accuracy percentage`);
}
for (const file of ['../../src/eps/ecg12.js', '../../src/eps/ep-origin.js', '../../src/eps/ep-origin-text.js', '../../src/eps/ep-origin-panel.js', '../../src/eps/ep-activation-map.js']) {
  assert.ok(!readFileSync(new URL(file, import.meta.url), 'utf8').includes('\u2014'), `${file}: no em dash`);
}
console.log(`PASS ep-origin: one-dipole 12 leads (Einthoven), ${ORIGIN_EXAMPLES.length} examples read back from their leads, overlap gives low confidence, scar example locates an exit, atrial sampling limit from events, six four-catheter patterns (Handbook 3.2) from the bar chart`);
