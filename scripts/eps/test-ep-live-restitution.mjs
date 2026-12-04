// Live EP laboratory, F40 (WP42a): restitution and capture latency. Atrial and ventricular ERP shorten at
// S1 400 against 600 with every S1 600 value unchanged; the step just above the ERP captures late. All values
// are read back from the generated events.
import assert from 'node:assert/strict';
import { createLiveHeart } from '../../src/eps/ep-live-model.js';
// F40: restitution and capture latency (Handbook ch. 2, 2.4B and 2.5A, Tracing 2.4b, pp. 35-39). Atrial and
// ventricular ERP shorten at a faster steady drive (S1 400 against 600) while every S1 600 value stays as it
// was; just above the ERP the capture is late (S2V2 > S1V1, V1V2 > S1S2) and the later wave is what reaches the
// conduction system.
{
  const { RESTITUTION, LATENCY, restitutionErp, captureLatency } = await import('../../src/eps/ep-live-model.js');
  const { planProgrammed, placeDrive, driveStart, analyzeDrive, driveEnds, markJumps, summarizeProgrammed } = await import('../../src/eps/ep-live-stim.js');
  const { planProtocol, analyzeStep, summarizeProtocol, gradeRefractory } = await import('../../src/eps/ep-live-maneuvers.js');
  const { LIVE_TEXT } = await import('../../src/eps/ep-live-text.js');
  assert.ok(Object.isFrozen(RESTITUTION) && Object.isFrozen(LATENCY));
  assert.deepEqual([restitutionErp(220, 600), restitutionErp(220, 800), restitutionErp(220, null), restitutionErp(220, 400), restitutionErp(240, 400)], [220, 220, 220, 209, 228], 'only a drive under 600 shortens the ERP');
  assert.deepEqual([captureLatency(-1), captureLatency(0), captureLatency(9), captureLatency(LATENCY.window)], [0, 80, 44, 0]);
  const prog = (caseId, site, s1, s2 = 300) => {
    const heart = createLiveHeart(caseId);
    heart.advanceTo(2500);
    const rows = [];
    for (const p of planProgrammed({ site, s1, n: 8, extras: [s2], step: 10, limit: 150 })) {
      const now = heart.now();
      const d = placeDrive(p, driveStart(heart.events(now - 3000, now), now, p.site, p.s1));
      heart.stimulate(d.stims); heart.advanceTo(d.end);
      const r = analyzeDrive(heart.events(d.stims[0].t - 100, d.end), d);
      rows.push(r);
      if (driveEnds(r)) break;
    }
    return { rows: markJumps(rows), sum: summarizeProgrammed(rows), heart };
  };
  // AERP(400) < AERP(600), VERP likewise; the S1 600 values are the earlier ones (AERP 210, VERP 230).
  const a600 = prog('normal', 'hra', 600), a400 = prog('normal', 'hra', 400);
  const v600 = prog('normal', 'rv', 600), v400 = prog('normal', 'rv', 400);
  assert.equal(a600.sum.erp, 210); assert.equal(v600.sum.erp, 230);
  assert.ok(a400.sum.erp < a600.sum.erp, `AERP(400) ${a400.sum.erp} < AERP(600) ${a600.sum.erp}`);
  assert.ok(v400.sum.erp < v600.sum.erp, `VERP(400) ${v400.sum.erp} < VERP(600) ${v600.sum.erp}`);
  assert.equal(a600.sum.nodeErp, a400.sum.nodeErp, 'AV nodal refractoriness is drive independent here');
  // The ERP protocol at the two standard drives (ERP_DRIVES): the same ordering, S1S1 named in the step.
  const protocol = (drive) => {
    const heart = createLiveHeart('normal'); heart.advanceTo(2500);
    const steps = planProtocol('erp', { start: 3000, site: 'hra', drive });
    const rows = [];
    for (const st of steps) { heart.stimulate(st.stims); heart.advanceTo(st.end); rows.push(analyzeStep('erp', heart.events(st.stims[0].t - 100, st.end), st)); }
    return { steps, sum: summarizeProtocol('erp', rows) };
  };
  const p600 = protocol(600), p400 = protocol(400);
  assert.equal(p600.steps[0].s1, 600); assert.equal(p400.steps[0].s1, 400);
  assert.ok(p400.sum.aerp < p600.sum.aerp, `ERP protocol: AERP(400) ${p400.sum.aerp} < AERP(600) ${p600.sum.aerp}`);
  // The drive is the steady cycle of the stimulator train: S1 400 sets it, sinus rhythm afterwards ends it.
  assert.deepEqual(createLiveHeart('normal').refractory(), { aErp: 220, vErp: 240, aDrive: null, vDrive: null });
  const { planTrain } = await import('../../src/eps/ep-live-model.js');
  const paced = createLiveHeart('normal'); paced.advanceTo(2000);
  const s1Train = planTrain({ site: 'hra', start: 2100, s1: 400, n: 8 });
  paced.stimulate(s1Train); paced.advanceTo(s1Train.at(-1).t + 50);
  assert.deepEqual([paced.refractory().aDrive, paced.refractory().aErp, paced.refractory().vErp], [400, 209, 240], 'atrial drive 400 after the train; the ventricle was not paced');
  paced.advanceTo(s1Train.at(-1).t + 3000);
  assert.deepEqual([paced.refractory().aDrive, paced.refractory().aErp], [null, 220], 'sinus rhythm ends the paced drive');
  // Latency at RV S2 = VERP + 10: S2-V2 at least 40 ms longer than S1-V1, V1V2 longer than S1S2.
  for (const run of [v600, v400]) {
    const r = run.rows.find((x) => x.coupling === run.sum.erp + 10);
    assert.ok(r.capture && r.latency >= 40 && r.s2Local - r.s1Local === r.latency, `S2 ${r.coupling}: S2-V2 ${r.s2Local} vs S1-V1 ${r.s1Local}`);
    assert.ok(r.localCoupling > r.coupling && r.localCoupling - r.coupling === r.latency, `V1V2 ${r.localCoupling} > S1S2 ${r.coupling}`);
    assert.equal(run.rows.filter((x) => x.latency > 0).length, 1, 'only the step just above the ERP is late');
    assert.equal(run.sum.rrp, run.sum.erp + 10, 'VRRP: the longest coupling with latency');
    assert.equal(run.sum.frp, Math.min(...run.rows.filter((x) => x.capture).map((x) => x.localCoupling)), 'VFRP: the shortest V1V2');
  }
  assert.ok(v600.rows.filter((x) => x.capture && !x.latency).every((x) => x.latency === 0 && x.localCoupling === x.coupling), 'no latency higher up: V1V2 = S1S2');
  // The late wave reaches the VA system later: VA blocked in the node at RV S2 260 conducts again at 240 (Tracing 2.4b).
  const at = (run, c) => run.rows.find((x) => x.coupling === c);
  assert.ok(at(v600, 260).va == null && at(v600, 240).va != null, `VA ${at(v600, 260).va} at 260, ${at(v600, 240).va} at 240`);
  // Atrial latency lengthens the His-catheter A1A2 (Handbook p. 39 footnote).
  const aLate = at(a600, a600.sum.erp + 10);
  assert.ok(aLate.latency >= 40 && aLate.a1a2 === aLate.coupling + aLate.latency, `A1A2 ${aLate.a1a2} = S1S2 ${aLate.coupling} + latency ${aLate.latency}`);
  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang];
    const row = t.progRow(at(v600, 240));
    assert.match(row, lang === 'tr' ? /latans: S2-V2 90 ms \(S1-V1 10\), V1V2 320 > S1S2 240/ : /latency: S2-V2 90 ms \(S1-V1 10\), V1V2 320 > S1S2 240/);
    assert.doesNotMatch(t.progRow(at(v600, 260)), /latans|latency/, 'no latency higher up');
    assert.match(t.progRow(aLate), /S2-A2 \d+ ms \(S1-A1 \d+\), A1A2 \d+ > S1S2 220/);
    const sum = t.progSum(gradeRefractory(v400.sum, { drive: 400 }));
    assert.match(sum, lang === 'tr' ? /VRRP S2 230 \(latans başlar\) · VFRP \d+ \(en kısa V1V2\)\. Latans:.*2\.4B, 2\.5A/ : /VRRP S2 230 \(latency begins\) · VFRP \d+ \(shortest V1V2\)\. Latency:.*2\.4B, 2\.5A/);
    assert.match(sum, lang === 'tr' ? /600 ms'den kısa sürüşte kısalır \(400 ms'de yaklaşık %5\)/ : /shorten at a drive faster than 600 ms \(about 5% at 400 ms\)/);
    assert.doesNotMatch(sum, /yalnız ilaçla|drugs only/, 'the old drive-independent wording is gone');
  }
  console.log(`PASS ep-live F40: restitution (AERP ${a600.sum.erp} -> ${a400.sum.erp}, VERP ${v600.sum.erp} -> ${v400.sum.erp} at S1 600 -> 400; S1 600 values unchanged, AV node drive independent; ERP protocol at both drives) and capture latency (RV S2 = VERP + 10: S2-V2 +${at(v600, 240).latency} ms, V1V2 > S1S2, VRRP and VFRP, the later wave conducts back; atrial latency lengthens A1A2), rows and summary in both languages (Handbook 2.4B, 2.5A)`);
}
