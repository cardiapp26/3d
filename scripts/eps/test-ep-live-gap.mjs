// Live EP laboratory, F41 (WP42b): bundle branch refractoriness, aberration and the gap phenomenon
// (Handbook 2.5C, 2.6A-B, Tracing 2.6a, pp. 42-46). Atrial S2 decrement at drive 500 in the gap case: LBBB,
// then a narrow QRS again, then AV nodal block, and the coach names it a gap. All values are read back from
// the generated events.
import assert from 'node:assert/strict';
import { createLiveHeart, planTrain, BUNDLES, bundleErp, LIVE_CASES, readBolus } from '../../src/eps/ep-live-model.js';
import { planProgrammed, placeDrive, driveStart, analyzeDrive, driveEnds, markJumps, summarizeProgrammed } from '../../src/eps/ep-live-stim.js';
import { notesAfterRun } from '../../src/eps/ep-live-coach.js';
import { LIVE_TEXT, LIVE_CASE_TEXT } from '../../src/eps/ep-live-text.js';
import { readBolus as bolusDirect } from '../../src/eps/ep-live-bolus.js';
import { standardEpsRecording, standardEpsMeasurements, STANDARD_EPS_TEXT, STANDARD_EPS_EXAMPLES } from '../../src/eps/eps-standard-recordings.js';

const prog = (caseId, { site = 'hra', s1 = 500, s2 = 400, step = 10 } = {}) => {
  const heart = createLiveHeart(caseId);
  heart.advanceTo(2500);
  const rows = [];
  for (const p of planProgrammed({ site, s1, n: 8, extras: [s2], step, limit: 150 })) {
    const now = heart.now();
    const d = placeDrive(p, driveStart(heart.events(now - 3000, now), now, p.site, p.s1));
    heart.stimulate(d.stims); heart.advanceTo(d.end);
    const r = analyzeDrive(heart.events(d.stims[0].t - 100, d.end), d);
    rows.push(r);
    if (driveEnds(r)) break;
  }
  const marked = markJumps(rows), sum = summarizeProgrammed(rows);
  return { rows: marked, sum, notes: notesAfterRun(marked, sum), at: (c) => marked.find((r) => r.coupling === c) };
};

// Bundle ERP follows the preceding cycle (Handbook 2.6B), the case value at 500 ms, clamped.
{
  assert.ok(Object.isFrozen(BUNDLES));
  assert.deepEqual([bundleErp(340, 500), bundleErp(340, 600), bundleErp(340, 400), bundleErp(340, 5000), bundleErp(340, 100)], [340, 350, 330, 391, 320]);
  assert.ok(LIVE_CASES['gap-lbb'].bundles && !LIVE_CASES.normal.bundles, 'only the gap case has bundle branch ERPs');
  assert.equal(readBolus, bolusDirect, 'readBolus moved to ep-live-bolus.js and is re-exported by the model');
}

// Acceptance: drive 500, LBBB, then narrow, then AV nodal block; the coach says "gap".
{
  const run = prog('gap-lbb');
  const kinds = run.rows.filter((r) => r.capture).map((r) => (r.ah == null ? 'block' : r.aberr ?? 'narrow'));
  const firstL = kinds.indexOf('lbbb'), back = kinds.indexOf('narrow', firstL), block = kinds.indexOf('block', back);
  assert.ok(firstL > 0 && back > firstL && block > back, `LBBB, then narrow, then nodal block: ${kinds.join(' ')}`);
  assert.deepEqual([run.sum.aberr.bundle, run.sum.aberr.coupling, run.sum.nodeErp], ['lbbb', 330, 240]);
  const hps = run.sum.gaps.find((g) => g.kind === 'his-purkinje');
  assert.deepEqual([hps.block, hps.lastBlock, hps.back, hps.backH1H2], [330, 270, 260, 351]);
  assert.ok(hps.blockH1H2 < hps.aboveH1H2, 'the left bundle ERP lies between the first aberrant H1H2 and the narrow one before it');
  assert.equal(run.at(260).aberrLost, true);
  // The narrow return comes with a longer H1H2 at a shorter S1S2: the proximal delay protects the bundle.
  assert.ok(run.at(260).h1h2 > run.at(270).h1h2 && run.at(260).ah - run.at(270).ah > 10);
  // Atrial gap after the nodal block: capture latency at S2 220 brings conduction back (Figure 2.6a-iii/iv).
  const atrial = run.sum.gaps.find((g) => g.kind === 'atrial');
  assert.deepEqual([atrial.block, atrial.back], [240, 220]);
  assert.ok(atrial.latency > 40 && atrial.a1a2 > atrial.block, `latency ${atrial.latency}, A1A2 ${atrial.a1a2}`);
  assert.deepEqual(run.notes.map((n) => n.key), ['noDual', 'gap']);
  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang];
    const note = t.coach.gap(run.notes[1]);
    assert.match(note, /^Gap/);
    assert.match(note, lang === 'tr' ? /S2 330–270 ms'de LBBB.*S2 260 ms'de dar QRS \(H1H2 351\).*sol dal ERP'si ilk blokta okunur.*Atriyal gap: S2 240 ms'de AV nodal blok, S2 220 ms'de iletim yeniden.*ilk blokta.*AV nodal ERP S2 240.*2\.5C, 2\.6A/
      : /LBBB at S2 330–270 ms.*narrow QRS at S2 260 \(H1H2 351\).*left bundle ERP is read at the first block.*Atrial gap: AV nodal block at S2 240, conduction again at S2 220.*first block.*AV nodal ERP S2 240.*2\.5C, 2\.6A/);
    assert.match(t.progRow(run.at(300)), /LBBB/);
    assert.match(t.progRow(run.at(260)), /H1H2 351: gap/);
    assert.match(t.progRow(run.at(220)), lang === 'tr' ? /iletim yeniden \(A1A2 \d+, latans \d+ ms: gap\)/ : /conduction again \(A1A2 \d+, latency \d+ ms: gap\)/);
    assert.match(t.progSum(run.sum), /His-Purkinje gap/);
    assert.ok(LIVE_CASE_TEXT['gap-lbb'][lang].name && LIVE_CASE_TEXT['gap-lbb'][lang].hints.join(' ').includes('2.6a'));
  }
  // The handbook's pair with a 20 ms decrement: S2 280 LBBB with H1H2 325, S2 260 narrow with H1H2 351.
  const book = prog('gap-lbb', { step: 20 });
  assert.deepEqual([book.at(280).aberr, book.at(280).h1h2, book.at(260).aberr, book.at(260).h1h2], ['lbbb', 325, null, 351]);
  // A slower drive lengthens the bundle ERP: aberration starts at a longer S2 (still a gap).
  const d600 = prog('gap-lbb', { s1: 600 });
  assert.ok(d600.sum.aberr.coupling > 330 && d600.sum.gaps.some((g) => g.kind === 'his-purkinje'));
}

// The aberrant QRS and the cases without bundle branch ERPs.
{
  const heart = createLiveHeart('gap-lbb');
  heart.advanceTo(2000);
  const train = planTrain({ site: 'hra', start: 2100, s1: 500, n: 8, extras: [300] });
  heart.stimulate(train); heart.advanceTo(train.at(-1).t + 600);
  const ev = heart.events(train.at(-1).t, train.at(-1).t + 600);
  const rvV = ev.rv.find((e) => e.type === 'V' && e.origin === 'his');
  const qrs = (ch) => ev[ch].find((e) => e.type === 'V' && Math.abs(e.t - rvV.t) < 20);
  const h = ev['his-d'].find((e) => e.type === 'H' && e.t < rvV.t);
  assert.equal(rvV.bbb, 'lbbb');
  assert.ok(qrs('ecg-v1').amp < -0.6 && qrs('ecg-i').amp > 0.6 && qrs('ecg-ii').sigma >= 16, 'broad QRS, QS in V1, positive lead I');
  assert.equal(Math.round(rvV.t - 5 - h.t), LIVE_CASES['gap-lbb'].hv, 'the HV is unchanged');
  // The normal case never aberrates; its atrial gap (latency just above the AERP) is named in the summary only.
  const normal = prog('normal', { s1: 600 });
  assert.ok(normal.rows.every((r) => !r.aberr) && normal.sum.aberr == null);
  assert.deepEqual(normal.sum.gaps.map((g) => [g.kind, g.block, g.back]), [['atrial', 290, 220]]);
  assert.deepEqual(normal.notes.map((n) => n.key), ['noDual'], 'no coach note for an atrial gap alone');
  assert.match(LIVE_TEXT.en.progSum(normal.sum), /Atrial gap: AV nodal block at S2 290, conduction again at S2 220/);
}

// Gap strip pair (Handbook Tracing 2.6a) in the standard EPS recordings, read from the events.
{
  assert.ok(STANDARD_EPS_EXAMPLES.some(([id]) => id === 'eps-gap-lbb'));
  const r = standardEpsRecording('eps-gap-lbb');
  assert.deepEqual(standardEpsMeasurements(r), { 'S1S2 (i)': 280, 'A2H2 (i)': 125, 'H1H2 (i)': 325, 'S1S2 (ii)': 260, 'A2H2 (ii)': 171, 'H1H2 (ii)': 351, 'ΔS1S2': -20, 'ΔH1H2': 26 });
  const qrsAfter = (t) => r.events['ecg-v1'].find((e) => e.type === 'V' && e.t > t);
  assert.ok(qrsAfter(880).sigma > qrsAfter(2660).sigma, '(i) broad LBBB, (ii) narrow');
  for (const lang of ['tr', 'en']) assert.match(STANDARD_EPS_TEXT['eps-gap-lbb'][lang], lang === 'tr' ? /Trase 2\.6a.*280.*325.*260.*351.*ilk blokta/ : /Tracing 2\.6a.*280.*325.*260.*351.*first block/);
}

console.log('PASS ep-live F41: bundle branch ERPs follow the preceding cycle; atrial S2 at drive 500 in the gap case gives LBBB (S2 330–270), a narrow QRS again at S2 260 (H1H2 351) and AV nodal block at S2 240, the coach names the His-Purkinje gap and the first-block rule; latency brings conduction back at S2 220 (atrial gap, named in the rows and summary); S2 280 / 260 at a 20 ms step give the handbook pair (H1H2 325 / 351); the gap strip pair reads the same from its events; readBolus lives in ep-live-bolus.js');
