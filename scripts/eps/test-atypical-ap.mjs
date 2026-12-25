import assert from 'node:assert/strict';
import { ATYPICAL_PHENOMENA_EXAMPLES, ATYPICAL_PHENOMENA_TEXT, SUPERNORMAL_CAVEAT, atypicalPhenomenaRecording, atypicalPhenomenaMeasurements } from '../../src/eps/atypical-ap-phenomena.js';
import { resolveRef } from '../../src/eps/ep-caliper.js';
import { buildLadder, inferLadderEvents } from '../../src/eps/ep-ladder.js';

for (const [id] of ATYPICAL_PHENOMENA_EXAMPLES) {
  const recording = atypicalPhenomenaRecording(id);
  assert.equal(recording.id, id);
  assert.ok(Array.isArray(recording.markers), `${id}: marker list`);
  for (const channel of recording.channels) assert.ok(recording.events[channel]?.length, `${id} channel ${channel}`);
  for (const events of Object.values(recording.events)) {
    for (const event of events) assert.ok(event.t >= 0 && event.t <= recording.windowMs, `${id}: ${event.t} in window`);
  }
  for (const c of recording.calipers) {
    assert.ok(resolveRef(recording, c.a), `${id}: ${c.label} start`);
    assert.ok(resolveRef(recording, c.b), `${id}: ${c.label} end`);
  }
  assert.ok(buildLadder(inferLadderEvents(recording.events, { mechanism: recording.mechanism }),
    { until: recording.windowMs }).links.length > 0, `${id}: conduction ladder`);
  for (const lang of ['tr', 'en']) assert.ok(ATYPICAL_PHENOMENA_TEXT[id][lang].length > 100, `${id} ${lang} text`);
}

// 1. Mahaim (atriofascicular) antidromic tachycardia (Ho figs 11-20, 12-22).
const mahaim = atypicalPhenomenaRecording('ap-mahaim');
const mM = atypicalPhenomenaMeasurements(mahaim);
assert.equal(mahaim.mechanism, 'mahaim-antidromic');
assert.equal(mM.TCL, 340);
assert.equal(mM['M-V'], 40, 'M potential 40 ms before the local V');
assert.equal(mM['V-A (retrograd)'], 120, 'retrograde nodal V-A 120 ms');
// The local A on the annulus belongs to the retrograde atrial activation (not between the HRA A and the M at random).
const abl = mahaim.events['abl-d'], hraA = mahaim.events.hra.filter((e) => e.type === 'A').map((e) => e.t);
for (const m of abl.filter((e) => e.type === 'M')) {
  const a = abl.filter((e) => e.type === 'A' && e.t < m.t).at(-1);
  if (a && a.t >= hraA[0] - 30) assert.ok(hraA.some((t) => Math.abs(t - a.t) <= 30), `annulus A at ${a.t} is part of an atrial activation`);
}
const ladder = buildLadder(inferLadderEvents(mahaim.events, { mechanism: mahaim.mechanism }), { until: mahaim.windowMs });
assert.ok(ladder.links.some((l) => (l.kind || l.type) === 'ap'), 'ladder: down the pathway');
assert.ok(!ladder.links.some((l) => (l.kind || l.type) === 'ap-retro'), 'ladder: not up a pathway (antegrade only)');

// 2. Rate-dependent atrioventricular pathway (Handbook 5.8B, Tracing 5.8): S2 lengthens the AH by 30 ms and the
// S-delta by 13 ms, so the QRS is more preexcited; the His extrasystole has no delta; the pathway ectopic has its
// RV apical EGM 20 ms after the QRS onset. The text names the five connection types and the Mahaim eponym critique.
const dec = atypicalPhenomenaRecording('ap-decremental-av');
const dM = atypicalPhenomenaMeasurements(dec);
assert.deepEqual([dM.S1S1, dM.S1S2, dM.A1H1, dM.A2H2, dM['S1-delta'], dM['S2-delta']], [600, 300, 63, 93, 142, 155], 'Tracing 5.8 numbers');
assert.equal(dM['ΔAH'], 30);
assert.equal(dM['ΔS-delta'], 13);
assert.ok(dM['ΔS-delta'] < dM['ΔAH'], 'the pathway slows less than the node');
assert.equal(dM['QRS-RV (ektopik)'], 20, 'RV apex 20 ms after the QRS onset: atrioventricular insertion');
const deltas = dec.events['ecg-ii'].filter((e) => e.type === 'delta');
assert.equal(deltas.length, 4, 'delta on the two S1, the S2 and the pathway ectopic; none on the His extrasystole');
assert.ok(deltas[2].amp > deltas[1].amp && deltas[3].amp > deltas[2].amp, 'preexcitation grows from S1 to S2 to the ectopic');
const hisExtra = dec.events['his-d'].filter((e) => e.type === 'H')[3];
assert.ok(!deltas.some((d) => d.t > hisExtra.t && d.t < hisExtra.t + 80), 'His extrasystole: not preexcited');
const decLadder = buildLadder(inferLadderEvents(dec.events, { mechanism: dec.mechanism }), { until: dec.windowMs });
assert.ok(decLadder.links.some((l) => (l.kind || l.type) === 'ap'), 'ladder: down the pathway');
const decText = ATYPICAL_PHENOMENA_TEXT['ap-decremental-av'];
for (const [lang, terms] of [['en', [/atriofascicular/, /atrio-His/, /nodoventricular/, /fasciculoventricular/, /Mahaim/, /anatomical/]], ['tr', [/atriyofasiküler/, /atriyo-His/, /nodoventriküler/, /fasikülo-ventriküler/, /Mahaim/, /anatomik/]]]) {
  for (const term of terms) assert.match(decText[lang], term, `${lang}: ${term}`);
}

// 3. Supernormal conduction (Ho figs 22-1, 22-2): the premature beat conducts narrow, HV unchanged.
const sn = atypicalPhenomenaRecording('ep-supernormality');
const snM = atypicalPhenomenaMeasurements(sn);
assert.equal(snM['P-P (Sinüs)'], 800);
assert.equal(snM['P1-P2 (PAC)'], 380);
assert.equal(snM.HV, 45, 'HV unchanged in the narrow beat');
const widths = sn.events['ecg-ii'].filter((e) => e.type === 'V').map((e) => e.sigma);
assert.ok(widths[2] < widths[1] && widths[2] < widths[3], 'only the premature beat is narrow');
assert.ok(!/daha negatif/.test(ATYPICAL_PHENOMENA_TEXT['ep-supernormality'].tr), 'supernormal period: closer to threshold, not a threshold below rest');

// Before calling it supernormal (Handbook 2.6A-B, pp. 43-46, phase F61): gap, preceding cycle, peeling back, and
// true supernormality as hard to prove; the same four items in both languages, each read on this strip.
assert.equal(snM.H1H2, 410, 'H1H2 410 ms: the coupling that reaches the right bundle');
assert.ok(snM.H1H2 < snM['P-P (Sinüs)'], 'the bundle blocks at the longer sinus H-H, so a gap does not explain the conduction');
assert.equal(SUPERNORMAL_CAVEAT.tr.items.length, 4);
assert.equal(SUPERNORMAL_CAVEAT.en.items.length, SUPERNORMAL_CAVEAT.tr.items.length, 'same number of items in both languages');
assert.match(SUPERNORMAL_CAVEAT.tr.title, /el kitabı 2\.6A-B/);
assert.match(SUPERNORMAL_CAVEAT.en.title, /Handbook 2\.6A-B/);
for (const [lang, terms] of [
  ['tr', [/gap.*en sık.*H1H2 410 ms/s, /Önceki siklus.*Trase 2\.4a.*P-P 800/s, /peeling back.*Trase 6\.5b/s, /temel laboratuvarda.*kanıtlanması çok zor.*faz III/s]],
  ['en', [/gap phenomenon.*most common.*H1H2 is 410 ms/s, /preceding cycle length.*Tracings 2\.4a.*P-P 800/s, /Peeling back.*Tracing 6\.5b/s, /basic laboratory.*very difficult to prove.*phase III/s]]
]) {
  terms.forEach((term, i) => assert.match(SUPERNORMAL_CAVEAT[lang].items[i], term, `${lang} caveat ${i}: ${term}`));
  const text = ATYPICAL_PHENOMENA_TEXT['ep-supernormality'][lang];
  assert.ok(text.includes(SUPERNORMAL_CAVEAT[lang].title) && SUPERNORMAL_CAVEAT[lang].items.every((item) => text.includes(item)), `${lang}: the caveat is part of the recording text`);
  assert.ok(!text.includes(String.fromCharCode(0x2014)), `${lang}: no em dash`);
}

// 4. Slow-fast AVNRT with a bystander concealed nodoventricular pathway (cNVP):
// V-on-His tachycardia (TCL 360 ms), 280 ms His-refractory RV PVC, Reset Sequence A -> H
// (A advances first 360 -> 350 ms while committed H stays 360 ms and RV V-V is 440 ms;
// then next H advances 360 -> 340 ms and RV V-V is 350 ms).
const cnvp = atypicalPhenomenaRecording('avnrt-bystander-cnvp');
const cM = atypicalPhenomenaMeasurements(cnvp);
assert.equal(cnvp.mechanism, 'avnrt-bystander-cnvp');
assert.deepEqual([cM.TCL, cM['PVC (V-V)'], cM['A-A (reset)'], cM['H-H (PVC)'], cM['H-H (reset)'], cM['V-V (komp.)'], cM['V-V (reset)']], [360, 280, 350, 360, 340, 440, 350], 'bystander cNVP Reset Sequence A->H timings');
assert.deepEqual([cM['ΔA'], cM['ΔH']], [-10, -20], 'A advances 10 ms first, then H advances 20 ms');
const cnvpLadder = buildLadder(inferLadderEvents(cnvp.events, { mechanism: cnvp.mechanism }), { until: cnvp.windowMs });
assert.ok(cnvpLadder.links.some((l) => l.kind === 'slow'), 'ladder: antegrade slow pathway');
assert.ok(cnvpLadder.links.some((l) => l.kind === 'retro-fast'), 'ladder: retrograde fast pathway');
assert.ok(cnvpLadder.links.some((l) => l.kind === 'ap-retro'), 'ladder: retrograde cNVP link bypassing His');
assert.ok(cnvpLadder.links.some((l) => l.kind === 'block'), 'ladder: collision inside AVN');
for (const lang of ['tr', 'en']) {
  const txt = ATYPICAL_PHENOMENA_TEXT['avnrt-bystander-cnvp'][lang];
  assert.match(txt, /cNVP.*A → H.*350.*340/s, `${lang}: cNVP A->H explanation`);
  assert.ok(!txt.includes(String.fromCharCode(0x2014)), `${lang}: no em dash`);
}

console.log(`PASS atypical-ap: ${ATYPICAL_PHENOMENA_EXAMPLES.length} recordings verified with event-derived calipers and ladder`);
