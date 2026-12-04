// Atrial pacing laboratory (research/EASY_ECG_EP_OZGUN_GELISTIRME_RAPORU.md, phase A;
// storyboard: research/EP_ATRIYAL_PACING_KAYNAK_STORYBOARD.md section 4). Every
// storyboard row is checked from the events: the learner's input changes the
// signal, a stimulus that does not capture gives no route answer, the same
// input gives the same recording, measurements come from the events.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PACING_CASES, VARIANT_SUBSTRATES, PACE_SITES, PACE_MODES, PACE_COUNTS, PACE_ANSWERS, ATRIAL_ERP,
  pacingVariants, deliverPacing, pacingMeasures, gradePacingAnswer, compareExtrastimuli, pacingScene, pacingKey, normalizePacing
} from '../../src/eps/ep-pacing-lab.js';
import { PACE_TEXT } from '../../src/eps/ep-pacing-text.js';
import { EP_MANEUVERS } from '../../src/eps/ep-case-text.js';
import { EP_CASES, resolveRef } from '../../src/eps/ep-cases.js';

const inWindow = (r) => Object.values(r.events).every((list) => list.every((e) => e.t >= 0 && e.t <= r.windowMs));
const m = (r) => pacingMeasures(r);
const first = (r, ch, type) => (r.events[ch] || []).filter((e) => e.type === type);

// Grid: every case, protocol, site, drive and interval gives a frozen, measurable recording inside its window.
let count = 0;
for (const [caseId, variant] of Object.keys(PACING_CASES).flatMap((id) => pacingVariants(id).map((v) => [id, v]))) {
  assert.ok(EP_CASES.some((c) => c.id === caseId), `${caseId}: a catalog case`);
  assert.ok(variant === caseId || VARIANT_SUBSTRATES[variant], `${variant}: a substrate`);
  for (const site of PACE_SITES) for (const s1 of [300, 400, 500, 600, 700]) {
    for (const n of PACE_COUNTS) {
      const choices = [{ caseId, variant, mode: 'incremental', site, s1, count: n }];
      for (let s2 = 180; s2 <= Math.min(500, s1); s2 += 20) choices.push({ caseId, variant, mode: 'extra', site, s1, count: n, s2 });
      for (const c of choices) {
        const r = deliverPacing(c);
        count++;
        assert.ok(inWindow(r), `${pacingKey(c)}: events inside the window`);
        for (const [label, value] of Object.entries(m(r))) assert.ok(Number.isFinite(value), `${pacingKey(c)}: ${label} measured`);
        for (const cal of r.calipers) assert.ok(resolveRef(r, cal.a) && resolveRef(r, cal.b), `${pacingKey(c)}: ${cal.label} resolves`);
        assert.ok(Object.isFrozen(r) && Object.isFrozen(r.events), 'frozen recording');
        assert.ok(EP_MANEUVERS[r.maneuver], `${r.maneuver}: maneuver card`);
        assert.ok(Object.keys(r.events).every((ch) => r.channels.includes(ch)), `${pacingKey(c)}: events only on shown channels`);
        for (const lang of ['tr', 'en']) assert.ok(PACE_TEXT[lang].reasons[r.reason], `${r.reason}: ${lang} reason`);
        assert.ok(r.test.answer === null || PACE_ANSWERS.includes(r.test.answer));
        // No capture: never a route answer and never a diagnostic result.
        if (!r.test.captured) assert.equal(r.result, 'invalidCapture');
        if (r.result === 'invalidCapture') assert.equal(r.test.answer, null);
      }
    }
  }
}
assert.ok(count > 1000, `${count} protocols exercised`);

// Reproducible state: the same input gives the same recording; a different input changes it.
assert.equal(JSON.stringify(deliverPacing({ caseId: 'avnrt-typical', s2: 300 })), JSON.stringify(deliverPacing({ caseId: 'avnrt-typical', s2: 300 })));
assert.notEqual(JSON.stringify(deliverPacing({ caseId: 'avnrt-typical', s2: 300 }).events), JSON.stringify(deliverPacing({ caseId: 'avnrt-typical', s2: 310 }).events));
assert.equal(normalizePacing({ caseId: 'nope', s1: 999, s2: 999, count: 5, site: 'x', mode: 'y' }).s2, 500, 'inputs are clamped');

// Rows 1-3: normal node. AH rises with prematurity without a 50 ms step; block below the nodal refractory period; no capture below the atrial one.
let prev = null;
for (let s2 = 500; s2 >= 230; s2 -= 10) {
  const r = deliverPacing({ caseId: 'focal-at', s2 });
  assert.equal(r.test.answer, 'avn');
  const ah = m(r)['AH (S2)'];
  if (prev != null) assert.ok(ah >= prev && ah - prev < 50, `S2 ${s2}: continuous curve (${prev} -> ${ah})`);
  prev = ah;
}
const block = deliverPacing({ caseId: 'focal-at', s2: 220 });
assert.equal(block.reason, 'block');
assert.equal(block.test.answer, 'none');
assert.equal(first(block, 'his-d', 'A').length, 3, 'the blocked S2 still has its A');
assert.equal(first(block, 'his-d', 'H').length, 2, '... but no H');
const noCapture = deliverPacing({ caseId: 'focal-at', s2: ATRIAL_ERP - 10 });
assert.equal(noCapture.reason, 'noCapture');
assert.equal(first(noCapture, 'hra', 'S').length, 3, 'the stimulus is drawn');
assert.equal(first(noCapture, 'hra', 'A').length, 2, 'no atrial capture');
assert.equal(gradePacingAnswer(noCapture, 'avn'), 'unavailable');

// Row 4: incremental pacing. 1:1 at 400 with a rising AH; Wenckebach at 350 (progressive AH, then an A without H).
const oneToOne = deliverPacing({ caseId: 'focal-at', mode: 'incremental', s1: 400, count: 8 });
assert.equal(first(oneToOne, 'his-d', 'H').length, 8);
assert.ok(m(oneToOne)['AH (max)'] > m(oneToOne)['AH (1)']);
const wb = deliverPacing({ caseId: 'focal-at', mode: 'incremental', s1: 350, count: 8 });
assert.equal(wb.reason, 'wenckebach');
const ahs = first(wb, 'his-d', 'H').map((h, i) => h.t - first(wb, 'his-d', 'A')[i].t);
assert.ok(ahs[1] > ahs[0] && ahs[2] > ahs[1], `progressive AH ${ahs.join(', ')}`);
assert.ok(first(wb, 'his-d', 'H').length < first(wb, 'his-d', 'A').length, 'a blocked beat');
assert.equal(m(wb).PCL, 350);

// Nodal Wenckebach is found from the His channel even when a manifest pathway keeps conducting the V;
// AH (max) is the longest AH of the train, measured from the events.
for (const [caseId, s1] of [['ap-left-manifest', 300], ['ap-left-manifest', 330], ['avnrt-typical', 300], ['focal-at', 350]]) {
  const r = deliverPacing({ caseId, mode: 'incremental', site: 'hra', s1, count: 8 });
  const hs = first(r, 'his-d', 'H');
  const as = first(r, 'his-d', 'A');
  assert.equal(r.reason, 'wenckebach', `${caseId} ${s1}: nodal block found`);
  assert.ok(hs.length < as.length, `${caseId} ${s1}: an A without H`);
  const longest = Math.max(...hs.map((h) => {
    const a = as.filter((x) => x.t < h.t).pop();
    return Math.round(h.t - a.t);
  }));
  assert.equal(m(r)['AH (max)'], longest, `${caseId} ${s1}: AH (max) ${m(r)['AH (max)']} = ${longest}`);
}
// The drive beat before the window still ends inside it: its late V is drawn, its stimulus and A are not.
const shortDrive = deliverPacing({ caseId: 'focal-at', site: 'hra', s1: 350, count: 6, s2: 300 });
assert.ok(first(shortDrive, 'his-d', 'V')[0].t < first(shortDrive, 'hra', 'S')[0].t, 'late V of the earlier drive beat kept');
assert.equal(first(shortDrive, 'hra', 'S').length, 3);
// The window ends after the last H and V.
const lateH = deliverPacing({ caseId: 'ap-left-manifest', site: 'cs-dist', s1: 350, count: 4, s2: 310 });
assert.ok(Math.max(...Object.values(lateH.events).flat().map((e) => e.t)) <= lateH.windowMs - 40, 'no event clipped at the right edge');

// Row 5: dual physiology. 10 ms shorter S2 gives an AH jump of at least 50 ms; the comparison reads it from the events.
const fast = deliverPacing({ caseId: 'avnrt-typical', s2: 310 });
const slow = deliverPacing({ caseId: 'avnrt-typical', s2: 300 });
assert.equal(fast.test.route, 'fast');
assert.equal(slow.test.route, 'slow');
assert.equal(slow.test.answer, 'avn-slow');
const jump = compareExtrastimuli(fast, slow);
assert.ok(jump.jump && jump.dS2 === -10 && jump.dAH >= 50, `AH jump ${jump.dAH} ms`);
assert.equal(compareExtrastimuli(deliverPacing({ caseId: 'focal-at', s2: 310 }), deliverPacing({ caseId: 'focal-at', s2: 300 })).jump, false, 'no jump in a single pathway');
assert.equal(compareExtrastimuli(fast, deliverPacing({ caseId: 'avnrt-typical', s2: 300, site: 'cs-prox' })), null, 'different site: not comparable');
assert.equal(gradePacingAnswer(slow, 'avn'), 'partial');
assert.equal(gradePacingAnswer(slow, 'avn-slow'), 'correct');
assert.equal(gradePacingAnswer(fast, 'avn-slow'), 'incorrect');
assert.equal(slow.test.echo, null, 'jump without echo at 300');

// Row 6: echo at a critical AH, concentric (His earliest), a single atrial echo and no tachycardia.
const echo = deliverPacing({ caseId: 'avnrt-typical', s2: 290 });
assert.equal(echo.reason, 'echoAvn');
assert.equal(echo.test.echoFirst, 'his-p');
assert.equal(first(echo, 'his-d', 'A').length, 4, 'three paced A and one echo');
assert.equal(first(echo, 'his-d', 'H').length, 3, 'no ventricular beat after the echo');

// Rows 7-8: manifest pathway. Fusion from the HRA, full preexcitation and a shorter stimulus-to-delta from the distal CS.
const hra = deliverPacing({ caseId: 'ap-left-manifest', site: 'hra', s2: 500 });
const csProx = deliverPacing({ caseId: 'ap-left-manifest', site: 'cs-prox', s2: 500 });
const csDist = deliverPacing({ caseId: 'ap-left-manifest', site: 'cs-dist', s2: 500 });
assert.equal(hra.test.answer, 'fusion');
assert.equal(csDist.test.answer, 'ap');
assert.ok(hra.test.preexcitation < csProx.test.preexcitation && csProx.test.preexcitation <= csDist.test.preexcitation, 'preexcitation grows toward the pathway');
assert.ok(m(csDist)['S-delta (S2)'] < m(csProx)['S-delta (S2)'] && m(csProx)['S-delta (S2)'] < m(hra)['S-delta (S2)'], 'shorter stimulus-to-delta near the pathway');
assert.ok(m(csDist)['HV (S2)'] < 0, 'His V before the H with full preexcitation');
assert.equal(m(hra)['HV (S2)'] > 30, true, 'His-channel HV stays near normal with modest fusion');

// Row 9: non-decremental pathway. Earlier S2: AH longer, stimulus-to-delta unchanged, preexcitation larger.
const late = deliverPacing({ caseId: 'ap-left-manifest', s2: 400 });
const early = deliverPacing({ caseId: 'ap-left-manifest', s2: 280 });
assert.equal(m(late)['S-delta (S2)'], m(early)['S-delta (S2)']);
assert.ok(m(early)['AH (S2)'] > m(late)['AH (S2)']);
assert.ok(early.test.preexcitation > late.test.preexcitation);

// Row 10: below the pathway's refractory period the delta is lost, conduction is nodal (HV 45), then an eccentric echo.
const apErp = deliverPacing({ caseId: 'ap-left-manifest', s2: 260 });
assert.equal(apErp.reason, 'apRefractoryEcho');
assert.equal(apErp.test.answer, 'avn');
assert.equal(first(apErp, 'ecg-ii', 'delta').length, 2, 'delta on the two S1 beats, not on S2');
assert.equal(m(apErp)['HV (S2)'], 45);
assert.equal(apErp.test.echoFirst, 'cs-12', 'eccentric echo, CS 1-2 earliest');
assert.deepEqual(pacingScene(apErp), { paths: ['avn'], circuit: 'orthodromic', zone: 'left-free-wall' });
assert.deepEqual(pacingScene(csDist).paths, ['avn', 'ap']);

// Row 11: concealed pathway. Never a delta; a long AH brings an eccentric echo; the answer is the node.
for (let s2 = 500; s2 >= 240; s2 -= 20) assert.equal(first(deliverPacing({ caseId: 'ap-left-lateral', s2 }), 'ecg-ii', 'delta').length, 0);
const concealed = deliverPacing({ caseId: 'ap-left-lateral', s2: 300 });
assert.equal(concealed.test.echo, 'ap');
assert.equal(concealed.test.echoFirst, 'cs-12');
assert.equal(concealed.test.answer, 'avn');
assert.equal(deliverPacing({ caseId: 'ap-left-lateral', s2: 400 }).reason, 'concealed');
assert.equal(pacingScene(deliverPacing({ caseId: 'ap-inf-paraseptal', s2: 340 })).circuit, null, 'the left free wall circuit is not drawn for a septal pathway');

// Handbook 5.1A, 5.5 (F18 acceptance): latent left lateral pathway. Same substrate, S1 600: no delta from the HRA
// (drive and S2), a delta from CS 1-2; a premature S2 from the HRA unmasks it by nodal delay. Concealed never shows one.
const latent = (site, s2, extra = {}) => deliverPacing({ caseId: 'ap-left-manifest', variant: 'ap-left-latent', site, s1: 600, count: 6, s2, ...extra });
assert.deepEqual(pacingVariants('ap-left-lateral'), ['ap-left-lateral', 'ap-left-latent'], 'latent offered beside the concealed case');
assert.ok(pacingVariants('ap-left-manifest').includes('ap-left-latent'));
assert.deepEqual(pacingVariants('focal-at'), ['focal-at']);
assert.equal(normalizePacing({ caseId: 'focal-at', variant: 'ap-left-latent' }).variant, 'focal-at', 'a substrate not offered for the case falls back');
const latentHra = latent('hra', 500);
const latentCs = latent('cs-dist', 500);
assert.equal(first(latentHra, 'ecg-ii', 'delta').length, 0, 'latent: no delta from the HRA at S1 600');
assert.equal(first(deliverPacing({ caseId: 'ap-left-lateral', variant: 'ap-left-latent', mode: 'incremental', site: 'hra', s1: 600, count: 8 }), 'ecg-ii', 'delta').length, 0, 'latent: no delta through an HRA train at 600');
assert.equal(latentHra.reason, 'latent');
assert.equal(latentHra.test.answer, 'avn');
assert.equal(latentHra.feedback.preexcitation, false);
assert.equal(first(latentCs, 'ecg-ii', 'delta').length, 3, 'latent: a delta on every beat from CS 1-2');
assert.equal(latentCs.test.answer, 'fusion');
assert.ok(m(latentCs)['S-delta (S1)'] < m(latent('cs-prox', 500))['S-delta (S1)'], 'shorter stimulus-to-delta nearer the pathway');
const latentPremature = latent('hra', 350);
assert.ok(latentPremature.test.preexcitation > 0 && first(latentPremature, 'ecg-ii', 'delta').length === 1, 'nodal delay of a premature S2 unmasks the pathway');
for (const site of ['hra', 'cs-prox', 'cs-dist']) assert.equal(first(deliverPacing({ caseId: 'ap-left-lateral', site, s1: 600, s2: 500 }), 'ecg-ii', 'delta').length, 0, `concealed: no delta from ${site}`);

// Handbook 5.5: differential atrial pacing. Right-sided and septal pathways are overt from the HRA; the shortest
// S-delta is at the Halo bipole at the right free wall insertion, the proximal CS for the posteroseptal pathway,
// the distal CS for the left one. Halo channels are shown for annular pacing or a right-sided substrate only.
const sDeltaBySite = (variant) => Object.fromEntries(PACE_SITES.map((site) => [site, m(deliverPacing({ caseId: 'ap-left-manifest', variant, site, s1: 600, s2: 500 }))['S-delta (S1)']]));
const shortest = (bySite) => Object.entries(bySite).reduce((a, b) => (b[1] < a[1] ? b : a))[0];
for (const [variant, site] of [['ap-right-free-wall', 'halo-56'], ['ap-posteroseptal', 'cs-prox'], ['ap-left-manifest', 'cs-dist']]) {
  const bySite = sDeltaBySite(variant);
  assert.equal(shortest(bySite), site, `${variant}: shortest S-delta at ${site} ${JSON.stringify(bySite)}`);
  assert.equal(Object.values(bySite).filter((v) => v === bySite[site]).length, 1, `${variant}: a single shortest site`);
}
for (const variant of ['ap-right-free-wall', 'ap-posteroseptal']) {
  const r = deliverPacing({ caseId: 'ap-left-manifest', variant, site: 'hra', s1: 600, s2: 500 });
  assert.ok(r.test.preexcitation > 0.5 && first(r, 'ecg-ii', 'delta').length === 3, `${variant}: overt from the HRA`);
}
assert.ok(deliverPacing({ caseId: 'ap-left-manifest', site: 'hra', s2: 500 }).test.preexcitation < deliverPacing({ caseId: 'ap-left-manifest', variant: 'ap-right-free-wall', site: 'hra', s2: 500 }).test.preexcitation, 'a left pathway is less preexcited from the HRA');
const rfw = deliverPacing({ caseId: 'ap-left-manifest', variant: 'ap-right-free-wall', site: 'halo-56', s2: 500 });
assert.equal(rfw.test.answer, 'ap');
assert.ok(rfw.channels.includes('halo-56') && first(rfw, 'halo-56', 'S').length === 3, 'stimulus drawn on the Halo bipole');
assert.ok(first(rfw, 'ecg-v1', 'delta').every((e) => e.amp < 0), 'right free wall: negative delta in V1');
assert.ok(first(csDist, 'ecg-v1', 'delta').every((e) => e.amp > 0), 'left free wall: positive delta in V1');
assert.ok(!hra.channels.includes('halo-56'), 'no Halo channels for a left substrate paced from the HRA');
assert.deepEqual(pacingScene(rfw), { paths: ['avn', 'ap@right-lateral'], circuit: null, zone: 'right-lateral' }, 'pathway drawn on its own zone');
assert.equal(pacingScene(deliverPacing({ caseId: 'ap-left-manifest', variant: 'ap-posteroseptal', site: 'cs-prox', s2: 500 })).zone, 'inferior-paraseptal');

// Handbook 5.8B, Tracing 5.8: rate-dependent pathways. From the HRA, S1S1 600 and S2 300 give AH 63 -> 93 ms
// (about +30) and S-delta 142 -> 155 ms (about +13): preexcitation grows. The RV apex against the delta onset
// separates the atrioventricular (about +20 ms) from the atriofascicular insertion (RV apex earliest).
for (const variant of ['ap-av-decremental', 'ap-atriofascicular']) {
  const r = deliverPacing({ caseId: 'ap-left-manifest', variant, site: 'hra', s1: 600, count: 6, s2: 300 });
  const v = m(r);
  assert.equal(v['AH (S2)'] - v['AH (S1)'], 30, `${variant}: delta AH ${v['AH (S1)']} -> ${v['AH (S2)']}`);
  assert.equal(v['S-delta (S2)'] - v['S-delta (S1)'], 13, `${variant}: delta S-delta ${v['S-delta (S1)']} -> ${v['S-delta (S2)']}`);
  assert.equal(r.reason, 'decremental');
  const drive = deliverPacing({ caseId: 'ap-left-manifest', variant, site: 'hra', s1: 600, count: 6, s2: 600 });
  assert.ok(r.test.preexcitation > drive.test.preexcitation, `${variant}: more preexcitation after S2`);
  assert.equal(r.test.echo, null, `${variant}: antegrade only, no echo over the pathway`);
}
const avd = m(deliverPacing({ caseId: 'ap-left-manifest', variant: 'ap-av-decremental', site: 'hra', s1: 600, count: 6, s2: 300 }));
assert.deepEqual([avd['AH (S1)'], avd['AH (S2)'], avd['S-delta (S1)'], avd['S-delta (S2)']], [63, 93, 142, 155], 'Tracing 5.8 numbers from the HRA');
const rvAt = (variant, site) => m(deliverPacing({ caseId: 'ap-left-manifest', variant, site, s1: 600, s2: 300 }))['delta-RV (S2)'];
assert.equal(rvAt('ap-av-decremental', 'halo-56'), 20, 'atrioventricular insertion: RV apex about 20 ms after the delta');
for (const site of ['hra', 'halo-910', 'halo-56']) assert.ok(rvAt('ap-atriofascicular', site) <= 0, `atriofascicular: RV apex at or before the delta (${site})`);
assert.equal(m(csDist)['delta-RV (S2)'], undefined, 'RV criterion only for the rate-dependent substrates');
// A non-decremental pathway keeps its S-delta at S2 300; the comparison reports the S-delta change between deliveries.
const flatS = m(deliverPacing({ caseId: 'ap-left-manifest', variant: 'ap-right-free-wall', site: 'hra', s2: 300 }));
assert.equal(flatS['S-delta (S2)'], flatS['S-delta (S1)']);
const dec = (s2) => deliverPacing({ caseId: 'ap-left-manifest', variant: 'ap-av-decremental', site: 'hra', s1: 600, s2 });
assert.ok(compareExtrastimuli(dec(320), dec(310)).dSdelta > 0, 'decremental: S-delta rises between deliveries');
assert.equal(compareExtrastimuli(dec(320), deliverPacing({ caseId: 'ap-left-manifest', site: 'hra', s1: 600, s2: 310 })), null, 'different substrate: not comparable');
assert.equal(compareExtrastimuli(fast, slow).dSdelta, null, 'no S-delta without preexcitation');

// TR/EN text for every substrate, site and reason added here.
for (const lang of ['tr', 'en']) {
  for (const site of PACE_SITES) assert.ok(PACE_TEXT[lang].sites[site], `${site} ${lang}`);
  for (const id of new Set(Object.keys(PACING_CASES).flatMap(pacingVariants))) {
    if (pacingVariants(id).length > 1 || VARIANT_SUBSTRATES[id]) assert.ok(PACE_TEXT[lang].variants[id] && PACE_TEXT[lang].variantNotes[id], `${id} ${lang}`);
  }
  assert.match(PACE_TEXT[lang].variantNotes['ap-left-latent'], /latent/i);
  assert.match(PACE_TEXT[lang].cannot.noDelta, /concealed/);
  assert.match(PACE_TEXT[lang].cannot.noDelta, /latent/);
}

// Every answer has TR/EN labels and "cannot tell" notes; text and code carry no em dash.
for (const lang of ['tr', 'en']) for (const a of PACE_ANSWERS) {
  assert.ok(PACE_TEXT[lang].answers[a] && PACE_TEXT[lang].cannot[a], `${a} ${lang}`);
}
for (const lang of ['tr', 'en']) for (const mode of PACE_MODES) assert.ok(PACE_TEXT[lang].modes[mode]);
for (const file of ['../../src/eps/ep-pacing-lab.js', '../../src/eps/ep-pacing-text.js', '../../src/eps/ep-pacing-panel.js', '../../research/EP_ATRIYAL_PACING_KAYNAK_STORYBOARD.md']) {
  assert.ok(!readFileSync(new URL(file, import.meta.url), 'utf8').includes('\u2014'), `${file}: no em dash`);
}
console.log(`PASS ep-pacing: ${count} protocols, storyboard rows 1-11 from events, latent vs concealed, differential atrial and annular pacing, rate-dependent pathways (Tracing 5.8), AH jump comparison, capture/no-capture, Wenckebach, preexcitation by site and prematurity, pathway refractoriness, concentric/eccentric echo, schematic routes`);
