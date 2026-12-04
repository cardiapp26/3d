// Programmed stimulation (ep-live-stim.js) on the live heart: drive trains synced to the last
// spontaneous beat, the last extrastimulus decremented each drive, and the readouts (atrial and
// AV nodal ERP, AH jump with echo and AVNRT induction, VERP and VA block, CS bipole pacing).
import assert from 'node:assert/strict';
import { createLiveHeart, LIVE_SITES, SITE_CHANNEL, originOf } from '../../src/eps/ep-live-model.js';
import { normalizeStim, planProgrammed, placeDrive, driveStart, planStart, analyzeDrive, driveEnds, markJumps, summarizeProgrammed, STIM_RANGE,
  continuousStep, planThresholdTest, analyzeThreshold, longShortPreset } from '../../src/eps/ep-live-stim.js';
import { THRESHOLD_2MS, USUAL_LIMIT_MA, thresholdAt, capturesAt, withOutput, thresholdLadder, outputAdvice, twiceThreshold, stimFate, normalizeOutput } from '../../src/eps/ep-live-output.js';

// Settings are clamped; extrastimuli stop at the first 0.
const n = normalizeStim({ site: 'nowhere', s1: 50, n: 99, extras: [380, 0, 300], step: 0, limit: 1000, rest: 0 });
assert.deepEqual(n, { site: 'hra', s1: STIM_RANGE.s1[0], n: STIM_RANGE.n[1], extras: [380], step: STIM_RANGE.step[0], limit: STIM_RANGE.limit[1], rest: STIM_RANGE.rest[0], dir: 'down' });
assert.equal(normalizeStim({ n: -3 }).n, 0, 'S1 count 0 is allowed (sensed S2)');
assert.equal(normalizeStim({ dir: 'up', limit: 50 }).limit, 100, 'step-up can start at 100 ms (Handbook 2.7C example)');

// Plan: one drive per step, only the last extrastimulus shortens, readout until the next drive.
const plan = planProgrammed({ site: 'hra', s1: 600, n: 8, extras: [400, 300], step: 20, limit: 200, rest: 2 });
assert.equal(plan.length, 6);
assert.deepEqual(plan.map((d) => d.couplings), [[400, 300], [400, 280], [400, 260], [400, 240], [400, 220], [400, 200]]);
assert.equal(plan[0].stims.length, 10);
assert.equal(plan[0].stims[9].t - plan[0].stims[8].t, 300);
assert.equal(plan[0].end, plan[0].stims[9].t + 2000 - 50);
assert.deepEqual(planProgrammed({ extras: [0] }), [], 'no extrastimulus, no run');
const placed = placeDrive(plan[1], 5000);
assert.equal(placed.stims[0].t, 5000);
assert.equal(placed.end, plan[1].end + 5000);
assert.equal(plan[1].stims[0].t, 0, 'placing does not change the plan');

// The first S1 comes one drive cycle after the last spontaneous atrial beat.
const sync = driveStart({ hra: [{ type: 'A', t: 900 }, { type: 'A', t: 1700 }] }, 2000, 'hra', 600);
assert.equal(sync, 2300);
assert.equal(driveStart({}, 2000, 'rv', 600), 2100);

// Every CS bipole is a pacing site and activates first itself, its neighbours 10 ms per bipole later.
for (const site of ['cs-78', 'cs-56', 'cs-34']) {
  const o = originOf(site), ch = SITE_CHANNEL[site];
  assert.ok(LIVE_SITES.includes(site));
  assert.equal(Math.min(...['cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12'].map((c) => o[c])), o[ch], `${site} earliest`);
}
assert.ok(originOf('cs-56').hra > originOf('cs-prox').hra && originOf('cs-56').hra < originOf('cs-dist').hra);

function run(caseId, settings) {
  const heart = createLiveHeart(caseId);
  heart.advanceTo(2500);
  const rows = [];
  for (const p of planProgrammed(settings)) {
    const now = heart.now();
    const d = placeDrive(p, driveStart(heart.events(now - 3000, now), now, p.site, p.s1));
    heart.stimulate(d.stims);
    heart.advanceTo(d.end);
    const r = analyzeDrive(heart.events(d.stims[0].t - 100, d.end), d);
    rows.push(r);
    if (driveEnds(r)) break;
  }
  heart.stopPacing();
  return { rows: markJumps(rows), sum: summarizeProgrammed(rows), heart };
}

// Typical AVNRT: AH lengthens, jumps (fast to slow pathway), echoes and the tachycardia starts; the run stops.
const avnrt = run('avnrt-typical', { site: 'hra', s1: 600, n: 8, extras: [400], step: 10, limit: 200 });
const jumpRow = avnrt.rows.find((r) => r.jump);
assert.ok(jumpRow && jumpRow.path === 'slow' && jumpRow.echo && jumpRow.sustained, JSON.stringify(avnrt.rows));
assert.equal(avnrt.sum.reason, 'induced');
assert.equal(avnrt.sum.jump, avnrt.sum.induced);
assert.ok(avnrt.rows.slice(0, -1).every((r) => r.path === 'fast' && !r.echo));
assert.ok(avnrt.heart.status().sp, 'slow pathway still present');
// The same from the proximal CS.
assert.equal(run('avnrt-typical', { site: 'cs-prox', extras: [400] }).sum.reason, 'induced');

// Normal heart: AV nodal ERP (atrial capture without His) before the atrial ERP; no jump or echo.
const normal = run('normal', { site: 'hra', extras: [400] });
assert.equal(normal.sum.reason, 'erp');
assert.ok(normal.sum.nodeErp > normal.sum.erp, JSON.stringify(normal.sum));
assert.equal(normal.sum.jump, null);
assert.equal(normal.sum.echo, null);
for (let i = 1; i < normal.rows.length; i++) if (normal.rows[i].ah != null && normal.rows[i - 1].ah != null) assert.ok(normal.rows[i].ah >= normal.rows[i - 1].ah, 'decremental AV node');
// A mid CS bipole measures the same AV nodal ERP.
assert.equal(run('normal', { site: 'cs-56', extras: [400] }).sum.nodeErp, normal.sum.nodeErp);
// Handbook ch. 2: the AV nodal ERP is also reported as the His-catheter A1A2. Latency of atrial capture
// (Handbook 2.4B, p. 39 footnote) lengthens A1A2 beyond S1S2 on the one step just above the AERP; elsewhere they match.
assert.equal(normal.sum.nodeErpA1A2, normal.sum.nodeErp, 'A1A2 at the His catheter beside S2 (no latency at the nodal ERP)');
const capturedRows = normal.rows.filter((r) => r.capture);
assert.ok(capturedRows.every((r) => r.a1a2 === r.coupling + r.latency), 'A1A2 = S1S2 + latency on every captured drive');
assert.deepEqual(capturedRows.filter((r) => r.latency > 0).map((r) => r.coupling), [normal.sum.erp + 10], 'latency only just above the AERP');
// S3 decremented after a fixed S2.
const s3 = run('normal', { site: 'hra', extras: [400, 300] });
assert.equal(s3.sum.label, 'S3');
assert.ok(s3.rows.every((r) => r.label === 'S3'));

// RV extrastimuli: VA conduction, then retrograde block, then the ventricular ERP.
const rv = run('normal', { site: 'rv', extras: [400] });
assert.equal(rv.sum.ventricular, true);
assert.ok(rv.rows[0].va > 0 && rv.rows[0].retro === 'avn-fast');
assert.ok(rv.sum.vaBlock > rv.sum.erp, JSON.stringify(rv.sum));
// Orthodromic AVRT: VA over the pathway at every coupling until the tachycardia starts.
const ort = run('ort-left', { site: 'rv', extras: [400] });
assert.equal(ort.sum.reason, 'induced');
assert.ok(ort.rows.every((r) => r.retro === 'ap-left'));
assert.equal(ort.sum.erp, null, 'loss of capture during the tachycardia is not an ERP');

// ---- F50: stimulator output, threshold, sensed S2, step-up, fixed and inhibited pacing (Handbook 1.4A, 2.7C) ----

// Thresholds differ by site: under the handbook's usual limits at 2 ms for the HRA and the RV, above 2 mA at
// the CS (an unusual site); a shorter pulse needs more current.
assert.ok(thresholdAt('hra') < USUAL_LIMIT_MA.atrium && thresholdAt('rv') < USUAL_LIMIT_MA.ventricle);
assert.ok(thresholdAt('cs-prox') > thresholdAt('hra') && thresholdAt('cs-prox') > 2);
assert.equal(thresholdAt('hra', 2), THRESHOLD_2MS.hra);
assert.ok(thresholdAt('hra', 0.5) > thresholdAt('hra', 1) && thresholdAt('hra', 1) > thresholdAt('hra', 2), 'strength-duration');
assert.equal(thresholdAt('nowhere'), null);
assert.ok(capturesAt(0.8, 'hra') && !capturesAt(0.7, 'hra') && !capturesAt(2.4, 'cs-prox') && capturesAt(2.5, 'cs-prox'));
assert.deepEqual(normalizeOutput({ ma: 99, pw: 3 }), { ma: 20, pw: 2 });
assert.deepEqual(withOutput([{ t: 0, site: 'hra' }, { t: 600, site: 'cs-prox' }, { t: 1200, site: 'rv', ma: 0.5 }], { ma: 1.6, pw: 2 }).map((x) => [x.ma, x.sub]), [[1.6, false], [1.6, true], [0.5, true]]);
assert.deepEqual(thresholdLadder(10).slice(0, 3), [10, 8, 6]);
assert.deepEqual(thresholdLadder(2.2).slice(0, 2), [2.2, 2]);
assert.equal(twiceThreshold(0.8), 1.6);
assert.equal(outputAdvice(0.5, 0.8), 'below');
assert.equal(outputAdvice(1.2, 0.8), 'under2x');
assert.equal(outputAdvice(1.6, 0.8), 'ok');
assert.equal(outputAdvice(10, null), null);
// The model's hook: below threshold an artifact, inhibited when the chamber was sensed within the cycle.
assert.equal(stimFate([], 100, { site: 'hra', sub: true }), 'sub');
assert.equal(stimFate([{ type: 'A', t: 500, origin: 'sinus' }], 900, { site: 'hra', demand: 600 }), 'inhibit');
assert.equal(stimFate([{ type: 'A', t: 500, origin: 'hra' }], 900, { site: 'hra', demand: 600 }), 'pace', 'its own paced beat is not sensed');
assert.equal(stimFate([{ type: 'A', t: 200, origin: 'sinus' }], 900, { site: 'hra', demand: 600 }), 'pace');

// Below threshold there is no capture: a train at 0.5 mA from the HRA (threshold 0.8 mA) gives artifacts only; at
// twice threshold every stimulus captures. The same at the RV (0.6 mA).
const paceAt = (site, ma) => {
  const heart = createLiveHeart('normal');
  heart.advanceTo(2500);
  const stims = withOutput(Array.from({ length: 6 }, (_, i) => ({ t: 3000 + i * 600, site })), { ma, pw: 2 });
  heart.stimulate(stims);
  heart.advanceTo(8000);
  const ev = heart.events(2900, 8000), ch = SITE_CHANNEL[site], type = site === 'rv' ? 'V' : 'A';
  return { artifacts: ev[ch].filter((e) => e.type === 'S').length, captures: ev[ch].filter((e) => e.type === type && e.origin === site).length };
};
assert.deepEqual(paceAt('hra', 0.5), { artifacts: 6, captures: 0 }, 'below threshold: artifact without capture');
assert.deepEqual(paceAt('hra', twiceThreshold(thresholdAt('hra'))), { artifacts: 6, captures: 6 });
assert.deepEqual(paceAt('rv', 0.5), { artifacts: 6, captures: 0 });
assert.equal(paceAt('cs-prox', 2).captures, 0, 'an output that captures the HRA does not capture the CS');
assert.equal(paceAt('cs-prox', 5).captures, 6);

// Threshold test: fixed-cycle pacing with the output stepped down reads each site's threshold; capture is lost below it.
const thresholdRun = (site) => {
  const heart = createLiveHeart('normal');
  heart.advanceTo(2500);
  const stims = withOutput(planThresholdTest({ site, s1: 600, from: 10, events: heart.events(0, 2500), now: 2500, sinusCl: heart.param('sinusCl') }), { pw: 2 });
  heart.stimulate(stims);
  heart.advanceTo(stims[stims.length - 1].t + 1000);
  return analyzeThreshold(heart.events(stims[0].t - 100, heart.now()), stims);
};
for (const site of ['hra', 'cs-prox', 'rv']) {
  const r = thresholdRun(site);
  assert.equal(r.threshold, thresholdAt(site), `${site} threshold`);
  assert.ok(r.consistent && r.lost < r.threshold, JSON.stringify(r));
  assert.ok(r.rows.every((x) => x.capture === (x.ma >= r.threshold)), `${site}: capture exactly at or above threshold`);
}

// Sensed S2 (S1 count 0): no drive train; the extrastimulus is coupled to the sensed sinus beat.
const sensedPlan = planProgrammed({ site: 'hra', n: 0, extras: [500], step: 10, limit: 200 });
assert.ok(sensedPlan[0].sensed && sensedPlan[0].stims.length === 1 && sensedPlan[0].stims[0].t === 500);
function runPlanned(caseId, settings) {
  const heart = createLiveHeart(caseId);
  heart.advanceTo(2500);
  const rows = [];
  for (const p of planProgrammed(settings)) {
    const now = heart.now();
    const d = placeDrive(p, planStart(p, heart.events(now - 4000, now), now, heart.param('sinusCl')));
    heart.stimulate(d.stims);
    heart.advanceTo(d.end);
    const r = analyzeDrive(heart.events(d.stims[0].t - 1500, d.end), d);
    rows.push(r);
    if (driveEnds(r)) break;
  }
  heart.stopPacing();
  return { rows: markJumps(rows), sum: summarizeProgrammed(rows) };
}
const sensed = runPlanned('normal', { site: 'hra', n: 0, extras: [500], step: 10, limit: 200 });
assert.ok(sensed.rows.every((r) => r.sensed && r.sensedOk && r.label === 'S2'), 'each S2 follows a sensed sinus beat');
assert.equal(sensed.sum.reason, 'erp');
assert.ok(sensed.sum.erp > 0 && sensed.sum.nodeErp > sensed.sum.erp, JSON.stringify(sensed.sum));
assert.ok(sensed.rows.filter((r) => r.ah != null).every((r) => Math.abs(r.a1a2 - r.coupling) <= 10), 'A1A2 at the His catheter from the sensed sinus A');
for (let i = 1; i < sensed.rows.length; i++) if (sensed.rows[i].ah != null && sensed.rows[i - 1].ah != null) assert.ok(sensed.rows[i].ah >= sensed.rows[i - 1].ah, 'decremental AV node');
// Sensed S2 in typical AVNRT: AH jump, echo and induction read as with a drive.
const sensedAvnrt = runPlanned('avnrt-typical', { site: 'hra', n: 0, extras: [500], step: 10, limit: 200 });
assert.equal(sensedAvnrt.sum.reason, 'induced');
assert.ok(sensedAvnrt.sum.jump != null && sensedAvnrt.sum.echo === sensedAvnrt.sum.jump, JSON.stringify(sensedAvnrt.sum));
// Sensed RV S2 reaches the VERP.
assert.equal(runPlanned('normal', { site: 'rv', n: 0, extras: [500], step: 10, limit: 200 }).sum.reason, 'erp');

// Step-up (Handbook 2.7C): from 150 ms upwards in 10 ms steps the run stops at the first capture and reads the
// same VERP as the decrement, with a single extrastimulus above the ERP instead of a run of them.
const down = runPlanned('normal', { site: 'rv', s1: 600, n: 8, extras: [400], step: 10, limit: 150 });
const up = runPlanned('normal', { site: 'rv', s1: 600, n: 8, extras: [400], step: 10, limit: 150, dir: 'up' });
assert.deepEqual(planProgrammed({ site: 'rv', extras: [400], step: 10, limit: 150, dir: 'up' }).slice(0, 3).map((d) => d.couplings[0]), [150, 160, 170]);
assert.ok(up.sum.stepUp && up.sum.reason === 'erp' && up.sum.firstCapture === up.sum.erp + 10, JSON.stringify(up.sum));
assert.equal(up.sum.erp, down.sum.erp, 'step-up VERP equals the decremental VERP');
const nearErp = (rows, erp) => rows.filter((r) => r.capture && r.coupling > erp && r.coupling <= erp + 50).length;
assert.ok(nearErp(up.rows, up.sum.erp) === 1 && nearErp(down.rows, down.sum.erp) === 5, 'step-up avoids repeated extrastimuli just above the ERP');
const upA = runPlanned('normal', { site: 'hra', s1: 600, n: 8, extras: [400], step: 10, limit: 100, dir: 'up' });
assert.equal(upA.sum.erp, runPlanned('normal', { site: 'hra', s1: 600, n: 8, extras: [400], step: 10, limit: 100 }).sum.erp, 'step-up AERP from 100 ms');

// Continuous pacing slower than the sinus rhythm: fixed pacing competes (stimuli in the refractory period of
// sinus beats and premature paced beats among them), inhibited pacing withholds every stimulus.
function continuous(mode, cl) {
  const heart = createLiveHeart('normal');
  heart.advanceTo(2500);
  let cont = { site: 'hra', cl, next: 2800, mode, sensed: -Infinity };
  for (let t = 2500; t <= 20000; t += 100) {
    heart.advanceTo(t);
    const step = continuousStep(cont, heart.events(t - 3000, t), t);
    if (step.cancelAfter != null) heart.stopPacing(step.cancelAfter);
    cont = step.cont;
    heart.stimulate(withOutput(step.stims));
  }
  const hra = heart.events(2500, 20000).hra;
  return { stims: hra.filter((e) => e.type === 'S').length, paced: hra.filter((e) => e.type === 'A' && e.origin === 'hra').length, sinus: hra.filter((e) => e.type === 'A' && e.origin === 'sinus').length };
}
const fixed = continuous('fixed', 1000), inhibited = continuous('inhibited', 1000);
assert.ok(fixed.paced > 0 && fixed.sinus > 0 && fixed.stims > fixed.paced, `fixed pacing competes: ${JSON.stringify(fixed)}`);
assert.equal(inhibited.stims, 0, `inhibited pacing withholds every stimulus: ${JSON.stringify(inhibited)}`);
// Faster than the rhythm both modes capture every stimulus after the first (inhibited: no stimulus is lost).
const inhibitedFast = continuous('inhibited', 600);
assert.ok(inhibitedFast.stims > 20 && inhibitedFast.paced === inhibitedFast.stims, JSON.stringify(inhibitedFast));
// continuousStep does not change its input.
const c0 = Object.freeze({ site: 'hra', cl: 600, next: 1000, mode: 'fixed' });
assert.equal(continuousStep(c0, {}, 0).cont.next, 2200);
assert.equal(c0.next, 1000);

// Long-short preset: a long S2 (twice the drive, at most 1000 ms) then a short S3.
assert.deepEqual(longShortPreset(400), { s2: 800, s3: 400 });
assert.deepEqual(longShortPreset(600), { s2: 1000, s3: 600 });

console.log(`PASS ep-live-stim: clamped settings, decremental drive plans, sinus-synced trains, CS bipole sites, AVNRT jump/echo/induction (HRA, CS), AERP and AV nodal ERP, S3, VERP and VA block, ORT induction; F50 (Handbook 1.4A, 2.7C): no capture below threshold, site thresholds and the threshold test, 2x threshold advice, sensed S2 (refractory and AH jump readouts), step-up VERP equal to decrement, fixed pacing competes and inhibited does not, long-short preset`);
