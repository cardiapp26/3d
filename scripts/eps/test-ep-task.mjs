// Narrow QRS tachycardia task (research/EASY_ECG_EP_OZGUN_GELISTIRME_RAPORU.md, phase B;
// rules: research/EP_FAZ_BCD_KAYNAK_STORYBOARD.md). Every classification is traced to
// measured events; an invalid precondition is uninterpretable for every mechanism; the
// true mechanism is never argued against by valid evidence; the existing cases are unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  TASK_CASES, MECHANISMS, TASK_ANSWER, EVIDENCE_STATES, SEPTAL_VA,
  taskOrder, taskBaseline, taskView, classifyEvidence, gradeTask,
  READING_STEPS, READING_OPTIONS, HV_NORMAL, readingOrder, readingStart, readingDone, readingAnswer
} from '../../src/eps/ep-task.js';
import { SIM_CASES, SIM_SITES, SIM_PARAHIS_OUTPUTS, HIS_PVC_RANGE, PVC_SCAN, PVC_SCAN_SITES, VOD_VARIANT_CASES, simulate } from '../../src/eps/ep-maneuver-sim.js';
import { TASK_TEXT, READING_TEXT } from '../../src/eps/ep-task-text.js';
import { SVT_EXAMPLES as SVT_ONLY_EXAMPLES, STD_EPS_EXAMPLES, svtExampleRecording } from '../../src/eps/svt-dx-recordings.js';
// Every worked strip: the SVT list and the Temel EPS tab share one recording catalog.
const SVT_EXAMPLES = [...SVT_ONLY_EXAMPLES, ...STD_EPS_EXAMPLES];
import { EP_SIM_TEXT, EP_TEXT, EP_CASE_TEXT, EP_CLIP_TEXT, EP_COMPARE } from '../../src/eps/ep-case-text.js';
import { resolveRef, measure, epRecording, epClips, EP_CASES, CS_OSTIUM_COMPARISON } from '../../src/eps/ep-cases.js';
import { CL_VARIATION_PAIR, cycleLengthVariation } from '../../src/eps/ep-cases-dx.js';
import { activationSequence, earliestChannels } from '../../src/eps/ep-activation-map.js';

const noteText = (lang, key) => TASK_TEXT[lang].notes[key] || EP_SIM_TEXT[lang].reasons[key];

// Baseline: measured from the events, the roving catheter off the strip, rules per storyboard.
const expected = {
  'avnrt-typical': { first: 'his-p', notes: ['shortSeptalVa'], supports: ['avnrt-typical'] },
  'avnrt-atypical': { first: 'cs-910', notes: ['septalVaLong', 'csOstiumTrap'], supports: [] },
  'ap-left-lateral': { first: 'cs-12', notes: ['septalVaLong', 'eccentric'], supports: ['avrt'] },
  'ap-inf-paraseptal': { first: 'cs-910', notes: ['septalVaLong', 'csOstiumTrap'], supports: [] },
  'ap-parahisian': { first: 'his-p', notes: ['septalVaLong', 'septalEarliest'], supports: [] },
  pjrt: { first: 'cs-910', notes: ['septalVaLong', 'csOstiumTrap'], supports: [] },
  'focal-at': { first: 'hra', notes: ['septalVaLong', 'hraEarliest'], supports: ['focal-at'] },
  // The CS ostium AT meets the csOstiumTrap note it is named in (Handbook 6.7A).
  'focal-at-csos': { first: 'cs-910', notes: ['septalVaLong', 'csOstiumTrap'], supports: [] }
};
for (const caseId of TASK_CASES) {
  const r = taskBaseline(caseId);
  assert.ok(!r.channels.includes('abl-d') && !r.events['abl-d'], `${caseId}: no ablation catheter on the task strip`);
  for (const c of r.calipers) assert.ok(resolveRef(r, c.a) && resolveRef(r, c.b), `${caseId}: ${c.label} resolves`);
  const e = classifyEvidence(r);
  assert.equal(e.first, expected[caseId].first, `${caseId}: earliest A`);
  assert.deepEqual(e.notes, expected[caseId].notes, `${caseId}: rules applied`);
  assert.deepEqual(MECHANISMS.filter((m) => e.states[m] === 'supports'), expected[caseId].supports, `${caseId}: supported mechanisms`);
  assert.equal(e.measures['VA (His)'] < SEPTAL_VA, caseId === 'avnrt-typical', `${caseId}: septal VA read from the events`);
  for (const lang of ['tr', 'en']) for (const key of e.notes) assert.ok(noteText(lang, key), `${key} ${lang}`);
}
// The corrected para-Hisian pathway case: its septal VA is no longer below 70 ms (source B1).
const ph = epRecording('ph-svt');
assert.equal(measure(ph, ph.calipers[1]), 75);

// Every maneuver choice of every hidden case: valid evidence never argues against the true
// mechanism; an invalid precondition classifies as uninterpretable for all five.
let n = 0;
for (const caseId of TASK_CASES) {
  const tcl = SIM_CASES[caseId].tcl;
  const grid = [];
  for (let timing = HIS_PVC_RANGE.min; timing <= HIS_PVC_RANGE.max; timing += 5) grid.push({ maneuver: 'his-pvc', timing });
  for (const site of SIM_SITES) for (let pcl = tcl - 120; pcl <= tcl + 40; pcl += 10) grid.push({ maneuver: 'v-overdrive', site, pcl });
  for (const output of SIM_PARAHIS_OUTPUTS) grid.push({ maneuver: 'para-his', output });
  // Phase F35: the maneuvers the ledger used to record as neutral are classified too.
  grid.push({ maneuver: 'diff-v-pace' });
  for (const site of PVC_SCAN_SITES) for (let prem = PVC_SCAN.minPrem; prem <= PVC_SCAN.maxPrem; prem += PVC_SCAN.step) grid.push({ maneuver: 'pvc-scan', site, coupling: tcl - prem });
  if (VOD_VARIANT_CASES.includes(caseId)) for (const pcl of [tcl - 60, tcl - 40, tcl - 20]) grid.push({ maneuver: 'v-overdrive', variant: 'lcp-block', pcl });
  for (const choice of grid) {
    const r = simulate({ caseId, ...choice });
    const e = classifyEvidence(r);
    n++;
    for (const m of MECHANISMS) assert.ok(EVIDENCE_STATES.includes(e.states[m]));
    if (r.result !== 'valid') {
      assert.deepEqual(new Set(Object.values(e.states)), new Set(['uninterpretable']), `${caseId} ${r.reason}: uninterpretable`);
    } else {
      assert.notEqual(e.states[TASK_ANSWER[caseId]], 'against', `${caseId} ${choice.maneuver} ${r.reason}: true mechanism not argued against`);
      assert.ok(!Object.values(e.states).includes('uninterpretable'), 'valid evidence is interpretable');
    }
    for (const lang of ['tr', 'en']) for (const key of e.notes) assert.ok(noteText(lang, key), `${key} ${lang}`);
    // The task view never carries the roving ablation catheter: not a channel, not an event, not a caliper.
    const view = taskView(r);
    assert.ok(!view.channels.includes('abl-d') && !view.events['abl-d'], `${caseId} ${r.id}: no ablation catheter`);
    assert.ok(view.calipers.every((c) => c.a.ch !== 'abl-d' && c.b.ch !== 'abl-d'));
    assert.equal(view.lab, 'task');
  }
}
assert.ok(n > 300, `${n} maneuver deliveries classified`);

// Key discriminations from maneuvers, as the storyboard lists them.
const ev = (caseId, choice) => classifyEvidence(simulate({ caseId, ...choice }));
assert.equal(ev('pjrt', { maneuver: 'his-pvc', timing: 15 }).states.pjrt, 'supports', 'His-refractory PVC delays the A over a decremental pathway');
assert.equal(ev('ap-left-lateral', { maneuver: 'his-pvc', timing: 15 }).states.avrt, 'supports');
assert.equal(ev('avnrt-typical', { maneuver: 'his-pvc', timing: 15 }).states.avrt, 'neutral', 'a negative His-refractory PVC does not exclude a pathway');
assert.equal(ev('focal-at', { maneuver: 'v-overdrive', pcl: 370 }).states['focal-at'], 'supports', 'A-A-V');
assert.equal(ev('avnrt-atypical', { maneuver: 'v-overdrive', pcl: 350 }).states['avnrt-atypical'], 'supports', 'long PPI-TCL and SA-VA');
assert.equal(ev('ap-inf-paraseptal', { maneuver: 'para-his', output: 'standard' }).states.avrt, 'supports', 'extranodal para-Hisian response');
assert.equal(ev('pjrt', { maneuver: 'para-his', output: 'standard' }).states.avrt, 'neutral', 'a nodal response does not exclude a pathway');
assert.deepEqual(new Set(Object.values(ev('ap-parahisian', { maneuver: 'para-his', output: 'direct-a' }).states)), new Set(['uninterpretable']));

// Every case can be solved: the evidence set of the baseline and the three default maneuvers
// supports its true mechanism at least once.
for (const caseId of TASK_CASES) {
  const evidence = [classifyEvidence(taskBaseline(caseId)),
    ev(caseId, { maneuver: 'his-pvc', timing: 15 }), ev(caseId, { maneuver: 'v-overdrive', pcl: SIM_CASES[caseId].tcl - 30 }), ev(caseId, { maneuver: 'para-his', output: 'standard' })];
  const g = gradeTask(caseId, TASK_ANSWER[caseId], evidence);
  assert.equal(g.grade, 'correct');
  assert.ok(g.support >= 1 && g.against === 0, `${caseId}: supported ${g.support}, against ${g.against}`);
}
assert.equal(gradeTask('pjrt', 'avrt').grade, 'partial');
assert.equal(gradeTask('focal-at', 'avrt').grade, 'incorrect');

// Phase F22 (WP27, Handbook 6.3 and 6.7A): the CS ostium AT is a hidden case whose baseline cannot be told
// from atypical AVNRT, the inferior paraseptal pathway or PJRT; only the A-A-V response after ventricular
// overdrive supports it, the other maneuvers leave it neutral. Its recordings name their mechanism.
{
  assert.equal(TASK_ANSWER['focal-at-csos'], 'focal-at');
  const base = classifyEvidence(taskBaseline('focal-at-csos'));
  for (const other of ['avnrt-atypical', 'ap-inf-paraseptal', 'pjrt']) {
    const o = classifyEvidence(taskBaseline(other));
    assert.deepEqual([base.first, base.notes], [o.first, o.notes], `CS ostium AT baseline reads like ${other}`);
  }
  assert.ok(base.measures['VA (His)'] > SIM_CASES['focal-at-csos'].tcl / 2, 'long RP: the A sits past half the cycle');
  assert.equal(ev('focal-at-csos', { maneuver: 'v-overdrive', pcl: 390 }).notes[0], 'AAV');
  assert.equal(ev('focal-at-csos', { maneuver: 'v-overdrive', pcl: 390 }).states['focal-at'], 'supports', 'A-A-V separates it');
  for (const choice of [{ maneuver: 'his-pvc', timing: 15 }, { maneuver: 'para-his', output: 'standard' }]) {
    assert.equal(ev('focal-at-csos', choice).states['focal-at'], 'neutral', `${choice.maneuver}: does not separate it`);
  }
  // A-A-V after overdrive: the focus's own first A starts at the proximal CS, before the next V.
  const aav = simulate({ caseId: 'focal-at-csos', maneuver: 'v-overdrive', pcl: 390 });
  const lastS = aav.events.rv.filter((e) => e.type === 'S').at(-1).t;
  const firstOwn = (ch) => aav.events[ch].filter((e) => e.type === 'A' && e.t > lastS).at(-1).t;
  assert.ok(firstOwn('cs-910') < firstOwn('his-d') && firstOwn('cs-910') < firstOwn('hra'), 'own A earliest at the proximal CS');
  assert.equal(aav.mechanism, 'focal-at');
  assert.equal(taskBaseline('focal-at-csos').mechanism, 'focal-at');
  assert.equal(taskBaseline('focal-at').mechanism, undefined, 'catalog cases take the mechanism from the catalog');
  for (const lang of ['tr', 'en']) assert.match(EP_CASE_TEXT['focal-at-csos'][lang].name, /CS/, `${lang}: the reveal names the CS ostium case`);
  assert.ok(!EP_CASES.some((c) => c.id === 'focal-at-csos'), 'task-only case, no catalog entry');
}

// HH to AA correlation (Handbook 6.3, Tracings 6.3a-b): the same paired calipers on both strips. In AVRT
// the HA is fixed (165-175 ms) and each HH predicts the subsequent AA; in the CS ostium AT the HA varies by
// 38 ms, the HH does not predict the subsequent AA and the AA approximately predicts the subsequent HH.
{
  const [avrtId, atId] = CL_VARIATION_PAIR;
  const avrt = epRecording(avrtId), at = epRecording(atId);
  assert.deepEqual([avrt.caseId, avrt.section, at.caseId, at.section], ['ap-left-lateral', 'diagnosis', 'focal-at', 'diagnosis']);
  for (const r of [avrt, at]) assert.ok(epClips(r.caseId, 'diagnosis').includes(r.id), `${r.id} in its case diagnosis`);
  const cv = cycleLengthVariation(avrt), ca = cycleLengthVariation(at);
  const m = (r) => Object.fromEntries(r.calipers.map((c) => [c.label, measure(r, c)]));
  const labels = (r) => r.calipers.map((c) => c.label);
  assert.deepEqual(labels(avrt), labels(at), 'the same paired calipers on both strips');
  // The calipers are the pairs the correlation is computed from.
  for (const [r, v] of [[avrt, cv], [at, ca]]) {
    const mm = m(r);
    assert.deepEqual(v.hhAa, v.hhAa.map((_, k) => [mm[`HH ${k + 1}`], mm[`AA ${k + 1}`]]), `${r.id}: HH k / AA k calipers = HH with the subsequent AA`);
    assert.deepEqual(v.ha, v.ha.map((_, k) => mm[`HA ${k + 1}`]), `${r.id}: HA calipers`);
    assert.equal(v.hhAa.length, 6);
  }
  assert.equal(cv.ha[0], 170, 'AVRT HA 170 ms as Tracing 6.3a');
  assert.ok(cv.haRange <= 10, `AVRT: HA fixed (range ${cv.haRange} ms)`);
  assert.ok(cv.hhToAa >= 0.95, `AVRT: HH predicts the subsequent AA (r ${cv.hhToAa})`);
  assert.ok(Math.max(...cv.hhAa.map(([hh]) => hh)) - Math.min(...cv.hhAa.map(([hh]) => hh)) >= 100, 'AVRT: obvious cycle length variation');
  assert.equal(ca.haRange, 38, 'CS ostium AT: HA varies by 38 ms as Tracing 6.3b');
  assert.ok(Math.abs(ca.hhToAa) < 0.5, `AT: HH does not predict the subsequent AA (r ${ca.hhToAa})`);
  assert.ok(ca.aaToHh >= 0.9, `AT: AA approximately predicts the subsequent HH (r ${ca.aaToHh})`);
  assert.ok(cv.aaToHh < 0.5, `AVRT: the reverse pairing does not hold (r ${cv.aaToHh})`);
  // The AV node only follows in AT: the AH changes much less than the HA.
  const ah = at.events['his-d'].filter((e) => e.type === 'H').map((h) => h.t - at.events['his-d'].filter((e) => e.type === 'A' && e.t < h.t).at(-1).t);
  assert.ok(Math.max(...ah) - Math.min(...ah) <= 10, `AT: small AH changes (${ah})`);
  // CS ostium AT: proximal CS earliest, inverted P in II, long RP.
  assert.deepEqual(earliestChannels(activationSequence(at, 1)), ['cs-910']);
  assert.ok(at.events['ecg-ii'].filter((e) => e.type === 'P').every((p) => p.amp < 0), 'P negative in II');
  const v1 = at.events['his-d'].filter((e) => e.type === 'V')[1].t;
  const nextA = at.events['cs-910'].filter((e) => e.type === 'A' && e.t > v1)[0].t;
  const nextV = at.events['his-d'].filter((e) => e.type === 'V')[2].t;
  assert.ok(nextA - v1 > nextV - nextA, 'long RP: RP longer than PR');
  assert.ok(earliestChannels(activationSequence(avrt, 1)).includes('abl-d') || earliestChannels(activationSequence(avrt, 1)).includes('cs-12'), 'AVRT strip: eccentric');
  // Text: the rule, the measured r values, and both exceptions named, in both languages.
  const fmt = (x, lang) => (lang === 'tr' ? x.toFixed(2).replace('.', ',') : x.toFixed(2));
  for (const lang of ['tr', 'en']) {
    const a = EP_CLIP_TEXT[avrtId][lang].evidence, t = EP_CLIP_TEXT[atId][lang].evidence;
    assert.ok(a.includes(`r = ${fmt(cv.hhToAa, lang)}`) && a.includes(`r = ${fmt(cv.aaToHh, lang)}`), `${lang}: AVRT text quotes the measured r`);
    assert.ok(t.includes(`r = ${fmt(ca.hhToAa, lang)}`) && t.includes(`r = ${fmt(ca.aaToHh, lang)}`), `${lang}: AT text quotes the measured r`);
    assert.ok(t.includes('38 ms') && a.includes('170 ms'));
    for (const text of [a, t]) {
      assert.match(text, /His-Purkinje/, `${lang}: exception 1, His-Purkinje disease`);
      assert.match(text, lang === 'tr' ? /dekremental/ : /decremental/, `${lang}: exception 2, decremental retrograde pathway`);
    }
    assert.match(a, /6\.3A/);
    assert.match(t, /6\.3B/);
    assert.match(t, /6\.7A/);
    for (const id of CL_VARIATION_PAIR) {
      const neutral = EP_CLIP_TEXT[id][lang].neutral;
      assert.ok(!/AVNRT|AVRT|atriyal taşikardi|atrial tachycardia|pathway|\byol\b|fokal|focal|\bAT\b|CS/i.test(neutral), `${id} ${lang}: neutral text hides the mechanism`);
    }
  }
}

// Five-way CS ostium comparison: the set now holds five mechanisms (the CS ostium AT added to typical and
// atypical AVNRT, orthodromic AVRT and PJRT), and the card names the separating maneuver for each of the five
// mechanisms that share an early proximal CS A.
{
  assert.ok(CS_OSTIUM_COMPARISON.includes('at-csos'));
  const mechanisms = new Set(CS_OSTIUM_COMPARISON.map((id) => EP_CASES.find((c) => c.id === epRecording(id).caseId).mechanism));
  assert.deepEqual([...mechanisms].sort(), ['avnrt-atypical', 'avnrt-typical', 'avrt-orthodromic', 'focal-at', 'pjrt'], 'five mechanisms');
  for (const lang of ['tr', 'en']) {
    const card = EP_COMPARE['at-csos'][lang];
    assert.equal(card.head.length, 6, `${lang}: five columns`);
    const sep = card.rows.at(-1);
    assert.match(sep[0], lang === 'tr' ? /Ayıran manevra/ : /Separating maneuver/);
    assert.ok(sep.slice(1).every((cell) => /PVC|overdrive|VA/i.test(cell)), `${lang}: a maneuver for each of the five`);
    assert.ok(card.rows.every((row) => row.length === 6), `${lang}: complete rows`);
    assert.match(card.rows.find((row) => /overdrive/.test(row[0]))[5], /A-A-V/);
    assert.match(EP_TEXT[lang].csCompare, /AT/);
    assert.match(EP_TEXT[lang].csCompare, /A-A-V/);
    for (const id of ['ap-ips-svt', 'pjrt-svt']) assert.equal(EP_COMPARE[id], EP_COMPARE['at-csos'], `${id} shares the card`);
  }
}

// Phase F35 (WP31, ep-task part): junctional tachycardia joins the task's mechanisms (Handbook 6.4E, 9.2).
// It activates the atria retrogradely and concentrically, so an eccentric or a high-to-low baseline argues
// against it; a His-refractory PVC that moves the A or an A-A-V response argues against it as well. The
// task's hidden cases all conduct 1:1, so no valid evidence supports it.
{
  assert.equal(MECHANISMS.at(-1), 'jet');
  assert.equal(classifyEvidence(taskBaseline('ap-left-lateral')).states.jet, 'against', 'eccentric: not junctional');
  assert.equal(classifyEvidence(taskBaseline('focal-at')).states.jet, 'against', 'high to low: not junctional');
  for (const c of ['avnrt-typical', 'avnrt-atypical', 'pjrt', 'ap-parahisian']) assert.equal(classifyEvidence(taskBaseline(c)).states.jet, 'neutral', `${c}: concentric keeps JET`);
  assert.equal(ev('ap-left-lateral', { maneuver: 'his-pvc', timing: 15 }).states.jet, 'against');
  assert.equal(ev('focal-at', { maneuver: 'v-overdrive', pcl: 370 }).states.jet, 'against', 'A-A-V');
  assert.equal(ev('avnrt-typical', { maneuver: 'v-overdrive', pcl: 330 }).states.jet, 'neutral', 'V-A-V does not separate JET');
  assert.equal(gradeTask('avnrt-typical', 'jet').grade, 'incorrect');
  for (const lang of ['tr', 'en']) {
    assert.match(TASK_TEXT[lang].mechanisms.jet, /JET/);
    assert.match(TASK_TEXT[lang].intro, lang === 'tr' ? /altı/ : /six/);
    assert.match(TASK_TEXT[lang].notes.septalEarliest, lang === 'tr' ? /kavşak/ : /junctional/);
  }
  // Differential pacing (Handbook 5.6), the PVC scan (6.6C) and lower common pathway dissociation (6.4D).
  assert.deepEqual([ev('avnrt-typical', { maneuver: 'diff-v-pace' }).states.avrt, ev('avnrt-typical', { maneuver: 'diff-v-pace' }).states.pjrt], ['against', 'against'], 'nodal response argues against a pathway');
  assert.deepEqual([ev('ap-inf-paraseptal', { maneuver: 'diff-v-pace' }).states.avrt, ev('ap-inf-paraseptal', { maneuver: 'diff-v-pace' }).states['avnrt-typical']], ['supports', 'neutral'], 'base S-A shorter: septal pathway, bystander possible');
  assert.equal(ev('ap-left-lateral', { maneuver: 'diff-v-pace' }).states.avrt, 'supports', 'LV accentuation');
  assert.equal(ev('pjrt', { maneuver: 'diff-v-pace' }).states.pjrt, 'supports');
  const lcp = ev('avnrt-typical', { maneuver: 'v-overdrive', variant: 'lcp-block', pcl: 320 });
  assert.deepEqual([lcp.notes[0], lcp.states.avrt, lcp.states.pjrt, lcp.states['avnrt-typical'], lcp.states['focal-at'], lcp.states.jet], ['vDissociated', 'against', 'against', 'neutral', 'neutral', 'neutral'], 'ventricle dissociated: AVRT argued against, AVNRT or AT remain');
  assert.equal(ev('pjrt', { maneuver: 'pvc-scan', coupling: SIM_CASES.pjrt.tcl - 30 }).states.pjrt, 'supports', 'scan delays the A');
  const pei = ev('ap-left-lateral', { maneuver: 'pvc-scan', coupling: SIM_CASES['ap-left-lateral'].tcl - 80 });
  assert.deepEqual([pei.states.avrt, pei.states['avnrt-typical'], pei.states.jet], ['supports', 'against', 'against'], 'His-refractory scan PVC advances the A');
  const nodal = ev('avnrt-typical', { maneuver: 'pvc-scan', coupling: SIM_CASES['avnrt-typical'].tcl - 130 });
  assert.ok(Object.values(nodal.states).every((st) => st === 'neutral'), 'PEI above 120 ms reaches AVNRT over the His: neutral');
  for (const lang of ['tr', 'en']) for (const k of ['diff-v-pace', 'pvc-scan']) assert.ok(TASK_TEXT[lang].kinds[k], `${lang} ${k} ledger name`);
}

// Phase F35 (WP38, Handbook 9.1): the reading order. Seven steps in the book's order, each answer read from
// the strip's events; a step opens only after the one before it is right ("Adımlar kilitli"); a wrong answer
// keeps the step open and gets a reason; every worked strip and every task baseline can be walked through.
{
  assert.deepEqual(READING_STEPS, ['surface', 'av', 'atrial', 'ventricular', 'his', 'hypothesis', 'beats']);
  assert.deepEqual(HV_NORMAL, { min: 35, max: 55 }, 'normal HV of Handbook 9.3');
  const label = (ch) => ch;
  const strips = [...SVT_EXAMPLES.map(([id]) => [id, svtExampleRecording(id)]), ...TASK_CASES.map((c) => [`task:${c}`, taskBaseline(c)])];
  for (const [id, r] of strips) {
    const order = readingOrder(r);
    assert.ok(order, `${id}: reading order`);
    assert.deepEqual(order.steps.map((st) => st.id), READING_STEPS);
    for (const st of order.steps) {
      assert.ok(st.accepted.length && st.accepted.every((a) => st.options.includes(a)), `${id} ${st.id}: accepted answers among the options`);
      for (const lang of ['tr', 'en']) {
        const t = READING_TEXT[lang];
        assert.ok(t.steps[st.id] && t.questions[st.id], `${lang} ${st.id}`);
        assert.ok(t.fact[st.id](order.facts, label, t.options), `${id} ${lang} ${st.id}: fact`);
        if (st.id !== 'beats') for (const o of st.options) assert.ok(t.options[st.id][o] && t.needs[st.id][o], `${lang} ${st.id} ${o}: label and reason`);
      }
    }
    // Skipping ahead is refused: the hypothesis (or any later step) cannot be answered first.
    let p = readingStart();
    for (const later of READING_STEPS.slice(1)) {
      const q = readingAnswer(order, p, later, order.steps.find((st) => st.id === later).accepted[0]);
      assert.deepEqual([q.index, q.last.locked, q.last.ok], [0, true, false], `${id}: ${later} locked at the start`);
    }
    // Walk: a wrong answer (when the step has one) keeps the step open; the right one opens the next.
    for (const st of order.steps) {
      const wrong = st.options.find((o) => !st.accepted.includes(o));
      if (wrong) {
        const before = JSON.stringify(p);
        const q = readingAnswer(order, p, st.id, wrong);
        assert.deepEqual([q.index, q.last.ok, q.last.locked], [p.index, false, false], `${id} ${st.id}: wrong answer keeps the step`);
        assert.equal(JSON.stringify(p), before, 'the old progress is not changed');
      }
      assert.equal(readingDone(order, p), false, `${id}: not done before ${st.id}`);
      p = readingAnswer(order, p, st.id, st.accepted[0]);
      assert.equal(p.last.ok, true);
    }
    assert.ok(readingDone(order, p), `${id}: walked through`);
    assert.equal(Object.isFrozen(p) && Object.isFrozen(order), true);
  }
  const facts = (id) => readingOrder(svtExampleRecording(id)).facts;
  const tf = (c) => readingOrder(taskBaseline(c)).facts;
  // Task baselines: narrow, 1:1, His before every V with a normal HV; the differential follows the sequence;
  // the apparent VA is the ledger's septal VA caliper.
  for (const c of TASK_CASES) {
    const f = tf(c);
    assert.deepEqual([f.qrs, f.av.key, f.his.key, f.his.hv, f.transitions.length], ['narrow', 'equal', 'normal', 45, 0], `${c}: narrow 1:1 monotonous`);
    assert.equal(f.his.va === null || f.his.va === classifyEvidence(taskBaseline(c)).measures['VA (His)'], true, `${c}: VA as the caliper`);
  }
  assert.deepEqual(['avnrt-typical', 'ap-left-lateral', 'focal-at', 'pjrt'].map((c) => tf(c).hypothesis), ['concentric', 'eccentric', 'highToLow', 'concentric']);
  // Book cases: the right lateral pathway (Halo earliest) and the right free wall V extrastimulus (HRA earliest
  // just after the V) are eccentric, not high to low (Handbook 5.3); sinus and AT read high to low.
  assert.deepEqual([facts('avrt-right-lateral').atrial.key, facts('vex-right-lateral').atrial.key, facts('vex-right-lateral').atrial.retro], ['eccentric', 'eccentric', true]);
  assert.deepEqual([facts('eps-baseline').hypothesis, facts('at-svt').hypothesis], ['highToLow', 'highToLow']);
  assert.deepEqual([facts('flutter-svt').av.key, facts('flutter-svt').hypothesis], ['aMore', 'aMore'], 'flutter: A > V');
  assert.deepEqual([facts('eps-block-infrahis').his.key, facts('eps-block-infrahis').his.hv], ['long', 85], 'infra-His block: long HV');
  assert.deepEqual([facts('ap-lm-antidromic').qrs, facts('ap-lm-antidromic').hypothesis, facts('ap-lm-antidromic').his.key], ['preexcited', 'wide', 'none']);
  assert.deepEqual([facts('avnrt-ah-jump').run.paced, facts('avnrt-ah-jump').hypothesis], [true, 'paced']);
  assert.deepEqual([facts('ap-ll-svt').atrial.key, facts('ap-ll-svt').hypothesis], ['eccentric', 'eccentric']);
  // Transitions: the onset and end of pacing and the cycle changes are named; a monotonous strip has none.
  assert.deepEqual(facts('avnrt-typ-svt').transitions, []);
  assert.deepEqual(readingOrder(svtExampleRecording('avnrt-typ-svt')).steps.at(-1).accepted, ['none']);
  const snrt = facts('eps-snrt').transitions;
  assert.ok(snrt.some((c) => c.kinds.includes('pacingStarts')) && snrt.some((c) => c.kinds.includes('pacingEnds')), 'pacing train start and end');
  const hispvc = facts('avnrt-typ-hispvc').transitions;
  assert.deepEqual(hispvc.map((c) => c.beat), [3, 4], 'the PVC beat and the beat after it');
  // Reasons in both languages for a wrong answer, and the locked notice.
  for (const lang of ['tr', 'en']) {
    const t = READING_TEXT[lang];
    assert.match(t.intro, /9\.1/);
    assert.ok(t.lockedStep && t.answerLocked && t.done && t.needs.beat(3) && t.needs.beatNone && t.beat(2, 510));
    assert.match(t.fact.av(tf('avnrt-typical')), /3/);
    assert.match(t.fact.beats(facts('avnrt-typ-hispvc')), lang === 'tr' ? /vuru 3/ : /beat 3/);
    assert.match(t.options.hypothesis.concentric, lang === 'tr' ? /kavşak/ : /junctional/, 'junctional tachycardia in the concentric list (Handbook 9.2)');
    assert.match(t.options.hypothesis.vMore, lang === 'tr' ? /AVRT olamaz/ : /not AVRT/);
  }
}

// Seeded order: a permutation of the cases, reproducible.
assert.deepEqual([...taskOrder(7)].sort(), [...TASK_CASES].sort());
assert.deepEqual(taskOrder(7), taskOrder(7));
assert.notDeepEqual(taskOrder(7), taskOrder(8));

for (const lang of ['tr', 'en']) for (const m of MECHANISMS) assert.ok(TASK_TEXT[lang].mechanisms[m] && TASK_TEXT[lang].short[m]);
for (const file of ['../../src/eps/ep-task.js', '../../src/eps/ep-task-text.js', '../../src/eps/ep-task-panel.js', '../../src/eps/svt-dx-recordings.js', '../../src/eps/ep-maneuver-sim.js', '../../src/eps/ep-cases-dx.js', '../../src/eps/ep-case-text-dx.js']) {
  assert.ok(!readFileSync(new URL(file, import.meta.url), 'utf8').includes('\u2014'), `${file}: no em dash`);
}
console.log(`PASS ep-task: ${TASK_CASES.length} hidden cases (CS ostium AT separated by A-A-V), baseline rules from events, ${n} maneuver deliveries classified (invalid = uninterpretable, true mechanism never argued against), every case solvable, seeded order, HH to AA correlation (AVRT fixed HA vs CS ostium AT 38 ms), five-way CS ostium comparison, JET and the diff pacing / PVC scan / LCP dissociation rows classified, reading order locked and walkable on ${SVT_EXAMPLES.length + TASK_CASES.length} strips`);
