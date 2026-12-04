// Live EP laboratory maneuvers and protocols (src/ep-live-maneuvers.js) on the
// conduction model: His-refractory PVC, ventricular overdrive paced until the
// atrium is entrained (V-A-V / V-A-A-V, PPI - TCL, SA - VA), atrial
// entrainment of flutter by site, VT entrainment and antitachycardia pacing,
// AV block cycle length and level, VA block cycle length, programmed extrastimuli and SNRT. Read from events.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLiveHeart, planTrain, PVT, RETRO_DRIVE, retroDriveErp } from '../../src/eps/ep-live-model.js';
import { LIVE_CASES } from '../../src/eps/ep-live-substrates.js';
import { PROTOCOL_KINDS, protocolSite, protocolSummaryText, createProtocolBox } from '../../src/eps/ep-live-protocols.js';
import {
  tclBefore, tclWobble, hisPvcTime, analyzeHisPvc, overdriveStart, planOverdrive, atriumEntrained, analyzeOverdrive, interpretOverdrive,
  interpretSite, planProtocol, analyzeStep, summarizeProtocol, atrialCycle, AVBCL_PLAN, analyzeVaLinking,
  REFRACTORY_RANGE, SINUS_NODE_RANGE, CSNRT_LIMIT, ERP_DRIVES, gradeRange, gradeRefractory, autonomicState,
  VT_STAGES, VT_PROTOCOL, nextVtStep, vtSpecificity, VABCL_PLAN, HV_WINDOW, VA_DECREMENT_MS
} from '../../src/eps/ep-live-maneuvers.js';
import { planProgrammed, placeDrive, driveStart, analyzeDrive, driveEnds, summarizeProgrammed } from '../../src/eps/ep-live-stim.js';
import { LIVE_TEXT, LIVE_CASE_TEXT } from '../../src/eps/ep-live-text.js';
import { SINUS_NODE, suppressionWeight } from '../../src/eps/ep-live-model.js';
import { SNRT_PLAN, TRT_TOLERANCE, SACT_PLAN, SACT_TOLERANCE, placeSact, sactResponse } from '../../src/eps/ep-live-maneuvers.js';
import { GUIDE_STEPS, GUIDE_ORDERS, GUIDE_STEM, STEM_ORDER, EXTRA, INTERVAL_RANGE, stemOf, orderFeedback, guidePhases, createGuideRun, guideSheet, guideAddOns, createGuideBox } from '../../src/eps/ep-live-protocol-guide.js';
import { standardEpsRecording, standardEpsMeasurements, STANDARD_EPS_TEXT, STANDARD_EPS_EXAMPLES } from '../../src/eps/eps-standard-recordings.js';
import { simulate, simMeasures, defaultChoices, SIM_CASES, SIM_SITES, SIM_VOD_VARIANTS, VOD_VARIANT_CASES } from '../../src/eps/ep-maneuver-sim.js';
import { EP_SIM_TEXT, EP_COMPARE, EP_MANEUVERS, EP_CLIP_TEXT } from '../../src/eps/ep-case-text.js';

const tr = (site, extras, s1 = 600, n = 8) => planTrain({ site, start: 1000, s1, n, extras });
const INDUCE = {
  'avnrt-typical': tr('hra', [370]), 'ort-left': tr('rv', [250]), 'at-focal': tr('hra', [], 300), 'avnrt-atypical': tr('rv', [330]),
  pjrt: tr('hra', [280]), 'flutter-cti': tr('hra', [], 250), 'vt-scar': tr('rv', [280, 260])
};
const running = (c) => { const h = createLiveHeart(c); h.stimulate(INDUCE[c]); h.advanceTo(9000); return h; };

// His-refractory PVC: advances the atrium over a pathway, not in AVNRT or AT.
const pvc = (c) => { const h = running(c); const s = hisPvcTime(h.events(0, 9000), 9000); h.stimulate([{ t: s, site: 'rv' }]); h.advanceTo(12500); return analyzeHisPvc(h.events(0, 12500), s); };
assert.equal(pvc('avnrt-typical').result, 'unchanged');
assert.equal(pvc('at-focal').result, 'unchanged');
assert.equal(pvc('ort-left').result, 'advanced');
assert.ok(pvc('ort-left').delta <= -30, 'ORT: atrium clearly advanced');
// Handbook ch. 6: no reading on a wobbling TCL (beat-to-beat spread >= PVC_TCL_WOBBLE before the PVC).
{
  const beats = (cls) => { let t = 1000; return [t, ...cls.map((c) => (t += c))]; };
  const mk = (cls) => {
    const vs = beats(cls), stim = vs.at(-1) + 330;
    return { stim, events: { rv: vs.map((t) => ({ type: 'V', t })), hra: vs.map((t) => ({ type: 'A', t: t + 60 })).concat([{ type: 'A', t: vs.at(-1) + 360 + 60 }]) } };
  };
  const wob = mk([360, 340, 372, 350]);
  const r = analyzeHisPvc(wob.events, wob.stim);
  assert.equal(r.result, 'unstable', 'wobbling TCL: uninterpretable');
  assert.equal(r.wobble, 32);
  assert.equal(tclWobble(mk([360, 362, 358, 361]).events, Infinity), 4, 'stable TCL spread');
  assert.notEqual(analyzeHisPvc(mk([360, 362, 358, 361]).events, mk([360, 362, 358, 361]).stim).result, 'unstable');
  for (const lang of ['tr', 'en']) assert.match(LIVE_TEXT[lang].pvc.unstable(null, r), /32 ms/);
}

// Ventricular overdrive paced until atrial entrainment, then two beats.
function overdrive(c) {
  const h = running(c);
  const tcl = tclBefore(h.events(0, 9000), 9000);
  const st = planOverdrive({ site: 'rv', start: overdriveStart(h.events(0, 9000), 9000, 'rv', tcl), tcl, n: 30 });
  h.stimulate(st);
  let t = 9000, cut = null;
  while (t < st[st.length - 1].t + 3000) {
    t += 100; h.advanceTo(t);
    if (cut == null && atriumEntrained(h.events(0, t), st, t)) { cut = t + 2 * (st[1].t - st[0].t) - 10; h.stopPacing(cut); }
  }
  return analyzeOverdrive(h.events(0, t), st.filter((s) => s.t <= (cut ?? Infinity)));
}
const expected = { 'avnrt-typical': ['VAV', 'avnrt'], 'ort-left': ['VAV', 'avrt'], 'at-focal': ['VAAV', 'at'], 'avnrt-atypical': ['VAV', 'avnrt'], pjrt: ['VAV', 'avrt'] };
for (const [c, [response, verdict]] of Object.entries(expected)) {
  const r = overdrive(c);
  assert.ok(r.captured && r.entrained && !r.terminated, `${c}: entrained ${JSON.stringify(r)}`);
  assert.equal(r.response, response, `${c}: response`);
  assert.equal(interpretOverdrive(r), verdict, `${c}: verdict ${JSON.stringify(r)}`);
  assert.equal(r.dissociated, false, `${c}: an entrained atrium is not dissociated`);
}
// Atypical AVNRT: a VA longer than the pacing cycle does not read as V-A-A-V (pseudo-V-A-A-V avoided).
assert.ok(overdrive('avnrt-atypical').saVa > 85);

// Septal ORT: AV nodal delay raises raw PPI-TCL to 150 ms;
// first-return AH prolongation of 80 ms reduces corrected value to 70 ms.
{
  const stims = [1300, 1660, 2020, 2380].map((t) => ({ t, site: 'rv' }));
  const vs = [100, 500, 900, ...stims.map((s) => s.t + 10), 2930, 3330, 3730, 4130];
  const as = [230, 630, 1030, ...stims.map((s) => s.t + 200), 3060, 3460, 3860, 4260];
  const events = {
    rv: vs.map((t) => ({ type: 'V', t, origin: stims.some((s) => s.t + 10 === t) ? 'rv' : 'his' })),
    hra: as.map((t) => ({ type: 'A', t })),
    'his-d': [...vs.map((t) => ({ type: 'V', t })), ...as.map((t) => ({ type: 'A', t })),
      ...[[455, 230], [855, 630], [1255, 1030], [2885, 2580]].map(([t, aj]) => ({ type: 'H', t, aj }))].sort((a, b) => a.t - b.t)
  };
  const r = analyzeOverdrive(events, stims);
  assert.deepEqual([r.ppiTcl, r.ahTachy, r.ahReturn, r.ahProlongation, r.cppiTcl], [150, 225, 305, 80, 70]);
  assert.equal(interpretOverdrive(r), 'avrt');
  // Ho 2019 ch 5 Delta HA = HA(entrainment) - HA(SVT): < 0 in ORT (parallel during V pacing, sequential in SVT).
  const ortWithRetroH = { ...events, 'his-d': [...events['his-d'], { type: 'H', t: 2450 }].sort((a, b) => a.t - b.t) };
  assert.ok(analyzeOverdrive(ortWithRetroH, stims).deltaHa < 0, 'ORT: Delta HA < 0');
  assert.equal(analyzeOverdrive(events, stims, { correctAh: false }).cppiTcl, null);
  const missing = { ...events, 'his-d': events['his-d'].map(({ aj, ...e }) => e) };
  assert.equal(analyzeOverdrive(missing, stims).cppiTcl, null, 'no guessed A-H association');
  assert.equal(interpretOverdrive({ ...r, captured: false }), null);
  assert.equal(interpretOverdrive({ ...r, cppiTcl: 110 }), 'indeterminate');
  assert.equal(interpretOverdrive({ ...r, cppiTcl: 109 }), 'avrt');
}

// VA linking after atrial overdrive (Ho 2019 ch 5): AVNRT and ORT return with the SVT VA (delta VA < 10 ms) from
// any atrial site; in AT the first VA differs by site and from the SVT VA; a terminated tachycardia is not read.
const vaLink = (c, site, offset = 20) => {
  const h = running(c);
  const acl = atrialCycle(h.events(0, 9000), site, 9000);
  const st = planOverdrive({ site, start: overdriveStart(h.events(0, 9000), 9000, site, acl, offset), tcl: acl, offset, n: 12 });
  h.stimulate(st); const end = st[st.length - 1].t + 2500; h.advanceTo(end);
  return analyzeVaLinking(h.events(0, end), st);
};
for (const c of ['avnrt-typical', 'avnrt-atypical', 'ort-left']) for (const site of ['hra', 'cs-prox']) assert.equal(vaLink(c, site).verdict, 'linked', `${c} ${site}: VA linked`);
for (const site of ['hra', 'cs-prox']) assert.ok(vaLink('at-focal', site).deltaVa > 10, `AT ${site}: VA not linked`);
assert.notEqual(vaLink('at-focal', 'hra').vaReturn, vaLink('at-focal', 'cs-prox').vaReturn, 'AT: the first VA depends on the pacing site');
assert.equal(vaLink('pjrt', 'hra').verdict, 'terminated', 'PJRT terminated by atrial overdrive: not read');

// Flutter entrainment by site: CS proximal and HRA in the circuit, CS distal outside.
const flutterPpi = (site) => {
  const h = running('flutter-cti');
  const acl = atrialCycle(h.events(0, 9000), site, 9000);
  const st = planOverdrive({ site, start: overdriveStart(h.events(0, 9000), 9000, site, acl, 20), tcl: acl, offset: 20, n: 12 });
  h.stimulate(st); h.advanceTo(st[st.length - 1].t + 2500);
  return analyzeOverdrive(h.events(0, st[st.length - 1].t + 2500), st);
};
const prox = flutterPpi('cs-prox'), dist = flutterPpi('cs-dist');
assert.equal(prox.tcl, 240); assert.ok(prox.entrained && !prox.terminated);
assert.equal(interpretSite(prox), 'inCircuit'); assert.equal(interpretSite(flutterPpi('hra')), 'inCircuit', 'lateral RA is part of the CTI circuit');
assert.equal(interpretSite(dist), 'outside'); assert.ok(dist.ppiTcl > 100);

// VT: entrainment from the RV apex (outside the circuit) and termination by fast pacing (ATP).
{
  const h = running('vt-scar');
  let st = planOverdrive({ site: 'rv', start: overdriveStart(h.events(0, 9000), 9000, 'rv', 380), tcl: 380, offset: 30, n: 5 });
  h.stimulate(st); h.advanceTo(13000);
  const r = analyzeOverdrive(h.events(0, 13000), st);
  assert.ok(r.captured && !r.terminated && r.ppiTcl > 30, `VT entrainment ${JSON.stringify(r)}`);
  st = planOverdrive({ site: 'rv', start: overdriveStart(h.events(0, 13000), 13000, 'rv', 380, 80), tcl: 380, offset: 80, n: 8 });
  h.stimulate(st); h.advanceTo(18000);
  assert.ok(!h.status().vtActive && analyzeOverdrive(h.events(0, 18000), st).terminated, 'ATP ends the VT');
}

// Protocols.
const protocol = (kind, c, drugs = [], opts = {}) => {
  const h = createLiveHeart(c); for (const d of drugs) h.setDrug(d, true);
  const steps = planProtocol(kind, { start: 2000, sinusCl: h.param('sinusCl'), ...opts });
  for (const s of steps) h.stimulate(s.stims);
  h.advanceTo(steps[steps.length - 1].end + 100);
  const ev = h.events(0, 1e9);
  return summarizeProtocol(kind, steps.map((s) => analyzeStep(kind, ev, s)), { sinusCl: h.param('sinusCl') });
};
// Incremental pacing: one train from 560 ms, 10 ms shorter about every 3 s, no pause between steps.
const inc = planProtocol('avbcl', { start: 2000 });
assert.deepEqual([inc[0].cl, inc[1].cl, AVBCL_PLAN.step], [560, 550, 10]);
assert.ok(inc.every((s) => s.continuous && Math.abs(s.stims.length * s.cl - AVBCL_PLAN.stepMs) <= s.cl), 'about 3 s per step');
assert.equal(inc[1].stims[0].t - inc[0].stims.at(-1).t, 550, 'the next step follows at its own cycle, without a pause');
// Normal node: AH lengthens smoothly, PR never exceeds PP; 1:1 down to the 300 ms floor (Handbook 2.8), Wenckebach
// in the node (AH block) at 290 ms when the protocol goes on below it (floor 250).
const below = { floor: 250 };
assert.deepEqual(protocol('avbcl', 'normal'), { avbcl: null, level: null, jump: null, prOverPp: null, prAh: null, maxAh: 185, hv: 45, floor: 300 });
assert.deepEqual(protocol('avbcl', 'normal', [], below), { avbcl: 290, level: 'AH', jump: null, prOverPp: null, prAh: null, maxAh: 185, hv: 45, floor: 250 });
// Dual AV nodal physiology (typical AVNRT substrate): AH jump, then PR > PP with 1:1 conduction.
const incAvnrt = protocol('avbcl', 'avnrt-typical', [], below);
assert.equal(incAvnrt.jump, 370, 'AH jump during incremental pacing');
assert.equal(incAvnrt.prOverPp, 350, 'PR exceeds the pacing cycle');
assert.ok(incAvnrt.prAh > 180 && incAvnrt.avbcl < incAvnrt.prOverPp, `slow pathway AH > 180 ms, block later ${JSON.stringify(incAvnrt)}`);
// PR > PP without a jump (decremental fast pathway only) is reported without the dual pathway reading.
const incOrt = protocol('avbcl', 'ort-left', [], below);
assert.equal(incOrt.jump, null); assert.ok(incOrt.prOverPp != null, 'PR > PP can occur without a jump');
// Handbook ch. 2: AV nodal ERP read as the His-catheter A1A2; atrial capture latency only touches the step just above
// the AERP, so at the nodal ERP it equals S2.
// AV nodal FRP: the shortest H1H2 (here at the last conducted S2, 300 ms).
assert.deepEqual(protocol('erp', 'normal'), { aerp: 210, avnErp: 290, avnErpS2: 290, avnFrp: 403, jump: null, echo: null, echoSequence: null, induced: null });
const erpAvnrt = protocol('erp', 'avnrt-typical');
assert.equal(erpAvnrt.jump, 370); assert.equal(erpAvnrt.induced, 370, 'AH jump, echo and AVNRT at S2 370; protocol stops there');
assert.equal(erpAvnrt.echoSequence, 'concentric', 'echo A: CS proximal before distal');
const snrt = protocol('snrt', 'normal'), snd = protocol('snrt', 'sinus-node-disease');
assert.ok(!snrt.abnormal && snrt.csnrt < 550, `normal SNRT ${JSON.stringify(snrt)}`);
assert.ok(snd.abnormal && snd.csnrt > 550, `sinus node disease ${JSON.stringify(snd)}`);

// ---- Handbook ch. 9 p. 236: expected values and grading of the live summaries ----
assert.deepEqual(REFRACTORY_RANGE, { aerp: [180, 330], avnErp: [250, 400], avnFrp: [330, 550], verp: [180, 290] });
assert.deepEqual(SINUS_NODE_RANGE, { snrt: 1500, csnrt: 550, trt: 5000, sact: [50, 115] });
assert.equal(CSNRT_LIMIT, 550); assert.deepEqual(ERP_DRIVES, [600, 400], 'Handbook ch. 2: two drive cycles');
assert.ok(Object.isFrozen(REFRACTORY_RANGE) && Object.isFrozen(REFRACTORY_RANGE.aerp));
assert.deepEqual([179, 180, 330, 331, null].map((v) => gradeRange(v, REFRACTORY_RANGE.aerp)), ['short', 'normal', 'normal', 'long', null]);
assert.deepEqual([{}, { iso: true }, { atropine: true }, { iso: true, atropine: true }].map(autonomicState), ['baseline', 'iso', 'atropine', 'both']);
// Programmed S2 run (ep-live-stim.js), as the panel delivers it.
const programmed = (c, settings, drugs = []) => {
  const heart = createLiveHeart(c); for (const d of drugs) heart.setDrug(d, true);
  heart.advanceTo(2500);
  const rows = [];
  for (const p of planProgrammed(settings)) {
    const now = heart.now();
    const d = placeDrive(p, driveStart(heart.events(now - 3000, now), now, p.site, p.s1));
    heart.stimulate(d.stims); heart.advanceTo(d.end);
    const r = analyzeDrive(heart.events(d.stims[0].t - 100, d.end), d);
    rows.push(r); if (driveEnds(r)) break;
  }
  return summarizeProgrammed(rows);
};
const s2Run = (site, s1) => ({ site, s1, n: 8, extras: [site === 'rv' ? 360 : 380], step: 10, limit: 150 });
// Normal substrate: all four refractory periods inside the expected ranges.
const normErp = gradeRefractory(protocol('erp', 'normal'), { drive: 600 });
const normV = gradeRefractory(programmed('normal', s2Run('rv', 600)), { drive: 600 });
const grades = { ...normErp.grades, ...normV.grades };
assert.deepEqual(Object.keys(grades).sort(), ['aerp', 'avnErp', 'avnFrp', 'verp']);
for (const [k, g] of Object.entries(grades)) assert.equal(g.grade, 'normal', `normal substrate ${k} ${g.value} within ${REFRACTORY_RANGE[k]}`);
assert.deepEqual([normErp.drive, normErp.autonomic, normErp.repeatAt], [600, 'baseline', [400]]);
// A programmed atrial S2 run grades AERP and the AV nodal ERP (His A1A2); an S3 run is not a standard ERP.
assert.deepEqual(Object.keys(gradeRefractory(programmed('normal', s2Run('hra', 600)), { drive: 600 }).grades), ['aerp', 'avnErp']);
assert.deepEqual(gradeRefractory({ label: 'S3', erp: 200, ventricular: false }, { drive: 600 }).grades, {});
// S1 600 versus 400: the readout names the drive cycle and asks for the other one (ERP depends on drive CL).
const at400 = gradeRefractory(programmed('normal', s2Run('hra', 400)), { drive: 400 });
assert.deepEqual([at400.drive, at400.repeatAt], [400, [600]]);
assert.deepEqual(gradeRefractory({ label: 'S2', erp: 220 }, { drive: 500 }).repeatAt, [600, 400], 'another drive: both standard cycles');
for (const lang of ['tr', 'en']) {
  const t = LIVE_TEXT[lang];
  const s600 = t.progSum(gradeRefractory(programmed('normal', s2Run('hra', 600)), { drive: 600 })), s400 = t.progSum(at400);
  assert.match(s600, /S1S1 600 ms/); assert.match(s600, lang === 'tr' ? /400 ms sürüşte de ölçün/ : /measure at 400 ms drive/);
  assert.match(s400, /S1S1 400 ms/); assert.match(s400, lang === 'tr' ? /600 ms sürüşte de ölçün/ : /measure at 600 ms drive/);
  assert.match(s600, lang === 'tr' ? /AERP 210 ms normal \(beklenen 180-330\)/ : /AERP 210 ms normal \(expected 180-330\)/);
  assert.match(s600, lang === 'tr' ? /kesim değil, beklentidir/ : /an expectation, not a cutoff/);
  assert.match(s600, /AV nodal ERP: S2 290 \/ A1A2 \(His\) 290\. /, 'the measured values keep their place before the grading');
  const erpText = t.sumErp(normErp);
  for (const k of ['aerp', 'avnErp', 'avnFrp']) assert.ok(erpText.includes(`${REFRACTORY_RANGE[k].join('-')})`), `${lang} sumErp grades ${k}`);
  assert.match(t.progSum(normV), /VERP 230 ms normal/);
  // A stopped run with nothing measured carries no grading.
  assert.ok(!/S1S1/.test(t.progSum(gradeRefractory(summarizeProgrammed([]), { drive: 600 }))));
}
// Autonomic state: on isoproterenol the AV nodal ERP shortens below the range; the readout says so and asks for the baseline.
const isoErp = gradeRefractory(protocol('erp', 'normal', ['iso']), { drive: 600, drugs: { iso: true } });
assert.ok(isoErp.avnErp < normErp.avnErp && isoErp.grades.avnErp.grade === 'short', `iso AV nodal ERP ${isoErp.avnErp}`);
assert.match(LIVE_TEXT.tr.sumErp(isoErp), /izoproterenol altında\. İlaç altında kayma beklenir/);
assert.match(LIVE_TEXT.en.sumErp(isoErp), /on isoproterenol\. A shift is expected on a drug/);
// Sinus node: SNRT against 1.5 s and CSNRT against 550 ms; TRT 5 s and SACT 50-115 ms as text.
assert.ok(!snrt.snrtLong && !snrt.csnrtLong);
assert.ok(snd.snrtLong && snd.snrt > SINUS_NODE_RANGE.snrt, 'sinus node disease exceeds the maximum SNRT too');
assert.ok(snd.csnrt === snd.snrt - 1000, 'CSNRT subtracts the case sinus cycle');
for (const [lang, re] of [['tr', /SNRT \d+ ms \(uzun; beklenen en uzun SNRT < 1,5 s; S1 500\)/], ['en', /SNRT \d+ ms \(long; expected maximum SNRT < 1.5 s; S1 500\)/]]) {
  const t = LIVE_TEXT[lang];
  assert.match(t.sumSnrt(snd), re);
  for (const s of ['< 5 s', '50-115 ms', '800-350 ms']) assert.ok(t.sumSnrt(snrt).includes(s), `${lang} SNRT text ${s}`);
  assert.match(t.sumSnrt(snd), lang === 'tr' ? /disfonksiyonu ile uyumlu/ : /Consistent with sinus node dysfunction/);
  assert.ok(!/disfonksiyon|dysfunction/.test(t.sumSnrt(snrt)), `${lang}: normal SNRT not called dysfunction`);
}

// ---- WP22 (Handbook 4.3, ch. 2): RV extrastimulus rows with VH and HA columns; the site of a VA jump ----
{
  const { markJumps } = await import('../../src/eps/ep-live-stim.js');
  const { notesAfterRun } = await import('../../src/eps/ep-live-coach.js');
  const rvRun = (c) => {
    const heart = createLiveHeart(c); heart.advanceTo(2500);
    const rows = [];
    for (const p of planProgrammed({ site: 'rv', s1: 600, n: 8, extras: [400], step: 10, limit: 200 })) {
      const now = heart.now();
      const d = placeDrive(p, driveStart(heart.events(now - 3000, now), now, p.site, p.s1));
      heart.stimulate(d.stims); heart.advanceTo(d.end);
      const r = analyzeDrive(heart.events(d.stims[0].t - 100, d.end), d);
      rows.push(r); if (driveEnds(r)) break;
    }
    const marked = markJumps(rows), sum = summarizeProgrammed(rows);
    return { rows: marked, sum, notes: notesAfterRun(marked, sum), at: (s2) => marked.find((r) => r.coupling === s2) };
  };
  // Normal node: VA = VH + HA on every conducted drive, the H stays at 70, the decrement is in the HA.
  const norm = rvRun('normal');
  assert.ok(norm.rows.filter((r) => r.va != null).every((r) => r.vh === 70 && r.va === r.vh + r.ha), 'VA split into VH and HA');
  assert.ok(norm.at(300).ha > norm.at(400).ha, 'decremental HA');
  assert.ok(norm.at(290).va == null && norm.at(290).vh === 70, 'S2 290: an H without an A');
  assert.equal(norm.sum.jump, null); assert.equal(norm.notes[0].key, 'vaNodal');
  // Dual retrograde AV nodal pathways: jump >= 50 ms in the HA, CS 9-10 earliest, a V' echo; coach names it.
  const dual = rvRun('avnrt-retro-dual');
  const dj = dual.rows.find((r) => r.jump), dPrev = dual.rows[dual.rows.indexOf(dj) - 1];
  assert.ok(dj && dj.va - dPrev.va >= 50, `dual: VA jump ${dPrev.va} -> ${dj?.va}`);
  assert.deepEqual([dj.coupling, dj.jumpSite, dj.earliest, dj.echo, dj.vh - dPrev.vh], [330, 'nodal', 'cs-910', true, 0]);
  assert.equal(dPrev.earliest, 'his-d', 'before the jump the His A is earliest');
  assert.deepEqual([dual.sum.jump, dual.sum.jumpSite, dual.sum.jumpEarliest, dual.sum.echo, dual.sum.induced], [330, 'nodal', 'cs-910', 330, null]);
  assert.deepEqual(dual.notes.map((n) => n.key), ['vaJumpDual']);
  // Infra-His delay: the same size of VA jump sits in the VH; the HA does not grow.
  const ih = rvRun('retro-infrahis');
  const ij = ih.rows.find((r) => r.jump), iPrev = ih.rows[ih.rows.indexOf(ij) - 1];
  assert.ok(ij && ij.va - iPrev.va >= 50 && ij.vh - iPrev.vh >= 80 && ij.ha <= iPrev.ha, `infra-His: VH ${iPrev.vh} -> ${ij?.vh}, HA ${iPrev.ha} -> ${ij?.ha}`);
  assert.deepEqual([ij.coupling, ij.jumpSite, ij.earliest, ih.sum.jumpSite], [330, 'his-purkinje', 'his-d', 'his-purkinje']);
  assert.deepEqual(ih.notes.map((n) => n.key), ['vaJumpHps']);
  // Over an accessory pathway the VA is not split at the His (that A did not come through it).
  const ortRows = rvRun('ort-left').rows;
  assert.ok(ortRows.every((r) => r.retro !== 'ap-left' || (r.vh == null && r.ha == null)), 'pathway VA: no VH/HA split');
  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang];
    assert.match(t.progRow(dj), /^S2 330: VA \d+ = VH 70 \+ HA \d+ \(/, `${lang} dual row with VH and HA columns`);
    assert.match(t.progRow(dj), lang === 'tr' ? /HA'da: ikili retrograd AV nodal yol\), en erken A CS 9-10, V' eko$/ : /in the HA: dual retrograde AV nodal pathways\), earliest A at CS 9-10, V' echo$/);
    assert.match(t.progRow(ij), lang === 'tr' ? /= VH 160 \+ HA \d+ \(retrograd s\u0131\u00e7rama, VH'de: His-Purkinje gecikmesi\)$/ : /= VH 160 \+ HA \d+ \(retrograde jump, in the VH: His-Purkinje delay\)$/);
    assert.match(t.progRow(norm.at(290)), lang === 'tr' ? /VA blok \(VH 70; H var, A yok: blok AV d\u00fc\u011f\u00fcmde\)/ : /VA block \(VH 70; an H but no A: block in the AV node\)/);
    assert.match(t.progSum(dual.sum), lang === 'tr' ? /s\u0131\u00e7rama S2 330 \(HA'da: ikili retrograd AV nodal yol\) \u00b7 V' eko S2 330/ : /jump S2 330 \(in the HA: dual retrograde AV nodal pathways\) \u00b7 V' echo S2 330/);
    assert.match(t.coach.vaJumpDual(dual.notes[0]), /CS 9-10.*4\.3A/);
    assert.match(t.coach.vaJumpHps(ih.notes[0]), lang === 'tr' ? /His-Purkinje gecikmesi.*ikili retrograd AV nodal yol de\u011fil.*4\.3B/ : /His-Purkinje delay.*not dual retrograde AV nodal pathways.*4\.3B/);
  }
  // With the retrograde His recorded during RV entrainment, Ho's Delta HA reads > 0 in AVNRT; it is not
  // reported after a V-A-A-V response (AT), where the A is not linked to the His.
  assert.ok(overdrive('avnrt-typical').deltaHa > 0, 'AVNRT: Delta HA > 0');
  assert.equal(overdrive('at-focal').deltaHa, null, 'AT: no Delta HA');
}

// Handbook 6.4D (Tracing 6.4d): rapid V pacing in AVNRT can dissociate the ventricle without disturbing the
// tachycardia. Acceptance (WP30): during pacing the A-A equals the TCL, not the PCL; AVRT is excluded.
{
  // Live readout from events: TCL 360, A 60 ms after each V; six RV stimuli at 330 capture the ventricle
  // while the A keeps 360; the tachycardia conducts again after the burst.
  const tcl = 360, pcl = 330, s0 = 1500;
  const stims = Array.from({ length: 6 }, (_, i) => ({ t: s0 + i * pcl, site: 'rv' }));
  const tachyV = [60, 420, 780, 1140, 3780, 4140, 4500, 4860];
  const rv = [...tachyV.map((t) => ({ type: 'V', t, origin: 'his' })), ...stims.map((s) => ({ type: 'V', t: s.t + 10, origin: 'rv' }))].sort((a, b) => a.t - b.t);
  const hraAt = (shift) => Array.from({ length: 14 }, (_, k) => ({ type: 'A', t: 120 + k * tcl + shift(k) }));
  const dissoc = { rv, hra: hraAt(() => 0) };
  const r = analyzeOverdrive(dissoc, stims);
  assert.ok(r.captured && !r.entrained && !r.terminated, `burst captured, atrium not entrained, tachycardia on ${JSON.stringify(r)}`);
  assert.equal(r.aaPaced, tcl, 'A-A during pacing = TCL');
  assert.notEqual(r.aaPaced, r.pacedCl, 'A-A during pacing is not the PCL');
  assert.equal(r.aaTachy, tcl);
  assert.equal(r.dissociated, true);
  assert.equal(interpretOverdrive(r), 'dissociated', 'dissociation is a reading, not "not interpretable"');
  for (const lang of ['tr', 'en']) {
    assert.match(LIVE_TEXT[lang].verdict.dissociated, /AVRT.*AVNRT.*AT.*6\.4D/);
    assert.match(LIVE_TEXT[lang].overdrive(r), /A-A \([^)]*\) 360 · A-A \([^)]*\) 360 ms/);
  }
  // An atrium that wobbles (intermittent retrograde capture) is neither entrained nor dissociated.
  const wobbly = { rv, hra: hraAt((k) => (k >= 4 && k <= 9 ? (k % 2 ? 40 : -40) : 0)) };
  const w = analyzeOverdrive(wobbly, stims);
  assert.equal(w.dissociated, false);
  assert.equal(interpretOverdrive(w), null);
  // A tachycardia that stopped with the burst is not read as dissociation.
  const stopped = { rv: rv.filter((v) => v.t < 3700), hra: dissoc.hra.filter((a) => a.t < 3600) };
  assert.equal(analyzeOverdrive(stopped, stims).dissociated, false);
  // Atrial overdrive never reports a dissociated ventricle.
  assert.equal(analyzeOverdrive(dissoc, stims.map((x) => ({ ...x, site: 'hra' }))).dissociated, false);

  // Maneuver simulator: AVNRT with a lower common pathway block, every faster PCL and both RV sites.
  for (const caseId of VOD_VARIANT_CASES) for (const site of SIM_SITES) {
    const t = SIM_CASES[caseId].tcl;
    for (let p = t - 120; p <= t - 10; p += 10) {
      const rec = simulate({ caseId, maneuver: 'v-overdrive', site, pcl: p, variant: 'lcp-block' });
      const m = simMeasures(rec);
      assert.deepEqual([rec.result, rec.reason, rec.feedback.entrained, rec.feedback.persists], ['valid', 'vDissociated', false, true], `${caseId} ${p}`);
      assert.equal(m['A-A'], t, `${caseId} PCL ${p}: A-A = TCL`);
      assert.notEqual(m['A-A'], m.PCL, `${caseId} PCL ${p}: A-A is not the PCL`);
      assert.deepEqual([m.TCL, m.PCL], [t, p]);
      assert.ok(!('PPI' in m) && !('SA' in m), 'no PPI or SA-VA without entrainment');
      // The A-A caliper sits inside the burst; the tachycardia conducts again after it.
      const stimT = rec.events.rv.filter((e) => e.type === 'S').map((e) => e.t);
      const csA = rec.events['cs-910'].filter((e) => e.type === 'A');
      const cA = rec.calipers.find((c) => c.label === 'A-A');
      assert.ok(csA[cA.a.occ].t > stimT[0] && csA[cA.b.occ].t < stimT.at(-1), 'A-A read during pacing');
      assert.ok(rec.events['his-d'].some((e) => e.type === 'V' && !e.far && e.t > stimT.at(-1)), 'conducted V after the burst');
      assert.ok(Object.values(rec.events).every((l) => l.every((e) => e.t >= 0 && e.t <= rec.windowMs)), 'events inside the window');
      assert.equal(rec.choices.variant, 'lcp-block');
    }
    assert.equal(simulate({ caseId, maneuver: 'v-overdrive', pcl: t + 20, variant: 'lcp-block' }).reason, 'notFaster', 'not faster: still nothing to read');
    assert.equal(simulate(defaultChoices(caseId, 'v-overdrive')).reason, 'VAV', 'the standard model still entrains');
  }
  assert.notEqual(simulate({ caseId: 'avnrt-typical', maneuver: 'v-overdrive', variant: 'lcp-block' }).id, simulate({ caseId: 'avnrt-typical', maneuver: 'v-overdrive' }).id, 'variant in the reproducible state');
  const ap = simulate({ caseId: 'ap-left-lateral', maneuver: 'v-overdrive', variant: 'lcp-block' });
  assert.deepEqual([ap.reason, ap.choices.variant], ['VAV', 'standard'], 'the variant is for AVNRT only: AVRT cannot dissociate the ventricle');
  assert.equal(simulate({ caseId: 'avnrt-typical', maneuver: 'his-pvc', variant: 'lcp-block' }).choices.variant, 'standard');
  for (const lang of ['tr', 'en']) {
    const t = EP_SIM_TEXT[lang];
    assert.ok(t.variant && SIM_VOD_VARIANTS.every((v) => t.variants[v]) && t.feedback.persists);
    for (const word of [/A-A/, /TCL/, /PCL/, /AVRT/, /AVNRT/, /6\.4D/]) assert.match(t.reasons.vDissociated, word);
    // EP_COMPARE 'at-svt' row: possible in AT and AVNRT (AVRT excluded), impossible in AVRT.
    const row = EP_COMPARE['at-svt'][lang].rows.at(-1);
    assert.match(row[0], /A-A = TCL/);
    assert.match(row[1], /AVRT/);
    assert.match(row[2], /AVRT/);
    assert.match(EP_MANEUVERS['v-overdrive'][lang].pitfall, /6\.4D/);
    // The focal AT dissociation clip no longer reads as AT-specific: AVRT excluded, AVNRT not.
    assert.match(EP_CLIP_TEXT['pat-vop-dissoc'][lang].text, /AVRT.*AVNRT.*6\.4D/);
  }
}

// ---- Handbook 7.1-7.2B: staged programmed ventricular stimulation, polymorphic run, specificity ----
assert.deepEqual(VT_STAGES.map((s) => `${s.drive}x${s.extras}`), ['600x1', '600x2', '400x1', '400x2', '600x3', '400x3'], 'Figure 7.1 order');
// The adaptive protocol as the panel runs it: each next step from the readout, placed after the last one.
const vtProtocol = (c, drugs = []) => {
  const h = createLiveHeart(c); for (const d of drugs) h.setDrug(d, true);
  h.advanceTo(2500);
  let step = planProtocol('vt', { start: 3000 })[0];
  const rows = [], steps = [];
  while (step) {
    steps.push(step); h.stimulate(step.stims); h.advanceTo(step.end);
    const r = analyzeStep('vt', h.events(step.stims[0].t - 3000, step.end), step);
    rows.push(r);
    const next = nextVtStep(step, r), now = h.now();
    step = next ? placeDrive(next, driveStart(h.events(now - 3000, now), now, 'rv', next.drive)) : null;
  }
  return { h, rows, steps, sum: summarizeProtocol('vt', rows, { drugs: h.drugs() }) };
};
{
  // Scar VT: the protocol stops at the stage that induced a sustained monomorphic VT (S2S3 at 600 ms).
  const scar = vtProtocol('vt-scar');
  const last = scar.rows.at(-1);
  assert.ok(last.vt && last.stage === 1 && scar.h.status().vtActive, `stops at the inducing stage ${JSON.stringify(last)}`);
  assert.deepEqual(scar.sum.induced, { stage: 2, drive: 600, extras: 2, couplings: [240, 240], cl: 380 });
  assert.equal(scar.rows.filter((r) => r.stage > 1).length, 0, 'no stage after the inducing one');
  assert.equal(scar.sum.specificity.grade, 'specific');
  // The same VT with 1:1 retrograde VA (F46): the protocol stops at the same stage.
  {
    const { stage, drive, extras, cl } = vtProtocol('vt-scar-va').sum.induced;
    assert.deepEqual({ stage, drive, extras, cl }, { stage: 2, drive: 600, extras: 2, cl: 380 }, 'vt-scar-va: induced at S2S3, drive 600');
  }
  // Stage 1 ends at refractoriness; S1S2 is then held ERP + hold and S3 starts there.
  const erp = scar.rows.find((r) => r.stage === 0 && !r.capture).coupling;
  assert.deepEqual(scar.steps.find((s) => s.stage === 1).couplings, [erp + VT_PROTOCOL.hold, erp + VT_PROTOCOL.hold]);
  assert.equal(scar.steps[0].couplings[0], VT_PROTOCOL.s2Start[600]);
  // Normal heart: all six stages, no sustained VT; triple extrastimuli near the VERP give a non-sustained polymorphic run.
  const norm = vtProtocol('normal');
  assert.ok(norm.sum.notInducible && norm.sum.induced == null && norm.sum.stages === 6, `not inducible ${JSON.stringify(norm.sum)}`);
  assert.ok(!norm.rows.some((r) => r.vt) && !norm.h.status().vtActive, 'a polymorphic run is not VT');
  assert.deepEqual(new Set(norm.rows.map((r) => r.stage)).size, 6);
  assert.ok(norm.steps.filter((s) => s.drive === 400).every((s) => s.stims[1].t - s.stims[0].t === 400), '400 ms drives');
  const poly = norm.rows.filter((r) => r.pvt);
  assert.ok(poly.length && poly.every((r) => r.extras === 3 && r.pvt >= PVT.beats[0] && r.pvt <= PVT.beats[1]), `polymorphic runs only after three extrastimuli ${JSON.stringify(poly)}`);
  assert.deepEqual([norm.sum.polymorphic.stage, norm.sum.polymorphic.extras, norm.sum.specificity.grade], [5, 3, 'nonspecific']);
  // Polymorphic: the QRS axis turns from beat to beat (lead II changes sign within the run).
  const pvtV = norm.h.events(0, 1e9).rv.filter((e) => e.origin === 'pvt');
  assert.ok(pvtV.length >= PVT.beats[0], 'polymorphic beats recorded');
  // Free stimulator: the same triple extrastimuli; the run is reported, never read as an induced tachycardia.
  const heart = createLiveHeart('normal'); heart.advanceTo(2500);
  const [plan] = planProgrammed({ site: 'rv', s1: 600, n: 8, extras: [250, 250, 250], step: 10, limit: 250 });
  const now = heart.now(), d = placeDrive(plan, driveStart(heart.events(now - 3000, now), now, 'rv', 600));
  heart.stimulate(d.stims); heart.advanceTo(d.end);
  const row = analyzeDrive(heart.events(d.stims[0].t - 100, d.end), d);
  assert.ok(row.pvt >= PVT.beats[0] && !row.sustained && !driveEnds(row), `free run ${JSON.stringify(row)}`);
  assert.equal(summarizeProgrammed([row]).induced, null);
  const runV = heart.events(0, 1e9).rv.filter((e) => e.origin === 'pvt').map((e) => e.t);
  const ii = heart.events(0, 1e9)['ecg-ii'].filter((e) => e.type === 'V' && runV.some((v) => Math.abs(e.t - v) <= 15));
  assert.equal(ii.length, runV.length, 'one surface QRS per polymorphic beat');
  assert.ok(ii.some((e) => e.amp > 0.3) && ii.some((e) => e.amp < -0.3), 'lead II changes polarity within the run');
  // Two closely coupled extrastimuli give no polymorphic run (only the repetitive response).
  const two = createLiveHeart('normal'); two.advanceTo(2500);
  two.stimulate(planTrain({ site: 'rv', start: 3000, s1: 600, n: 8, extras: [250, 250] })); two.advanceTo(10000);
  assert.equal(two.events(0, 1e9).rv.filter((e) => e.origin === 'pvt').length, 0);
  // Isoproterenol: flagged as raising sensitivity at the cost of specificity.
  assert.deepEqual(vtProtocol('normal', ['iso']).sum.specificity.lowered, ['iso']);
  // Handbook 7.2B grades.
  assert.equal(vtSpecificity({ monomorphic: true, polymorphic: true, extras: 3 }).grade, 'specific', 'monomorphic VT is specific however induced');
  assert.deepEqual([1, 2, 3, 4].map((extras) => vtSpecificity({ polymorphic: true, extras }).grade), ['grey', 'grey', 'nonspecific', 'nonspecific']);
  assert.deepEqual(vtSpecificity(), { grade: null, lowered: [] });
  assert.deepEqual(vtSpecificity({ polymorphic: true, extras: 3, iso: true, secondSite: true }).lowered, ['iso', 'site']);
  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang];
    assert.ok(t.protocolKinds.vt && t.rowVt && t.sumVt);
    assert.match(t.sumVt(scar.sum), lang === 'tr' ? /aşama 2\/6, 600-240-240.*VT siklusu 380 ms.*indükleyen aşamada durdu.*özgül/ : /stage 2\/6, 600-240-240.*VT cycle 380 ms.*stopped at the inducing stage.*specific/);
    const ns = t.sumVt(norm.sum);
    assert.match(ns, lang === 'tr' ? /3 ekstrastimulus ve 2 sürüş siklusunda/ : /3 extrastimuli at 2 drive cycle lengths/);
    assert.match(ns, lang === 'tr' ? /polimorfik koşu.*VT indüksiyonu sayılmaz.*özgül olmayan/ : /polymorphic run.*not counted as VT induction.*nonspecific/);
    assert.match(ns, lang === 'tr' ? /RVOT veya LV/ : /RVOT or LV/);
    assert.match(t.rowVt(poly[0]), lang === 'tr' ? /^Aşama 5\/6 \(S4\) 600-250-250-250: yakaladı, .*polimorfik koşu ×\d \(VT değil\)/ : /^Stage 5\/6 \(S4\) 600-250-250-250: captured, .*polymorphic run ×\d \(not VT\)/);
    assert.match(t.progRow({ ...row, label: 'S4', coupling: 250 }), lang === 'tr' ? /polimorfik koşu ×\d \(VT indüksiyonu değil\)/ : /polymorphic run ×\d \(not VT induction\)/);
  }
}

// ---- F42, incremental pacing (Handbook 2.7A-B, 2.8 and 2.4A, pp. 35-36, 47-51; gaps CH2-10, CH2-15): the 300 ms floor,
// the level of rate-dependent AV block (AH in the node, HV below the His in His-Purkinje disease), incremental ventricular
// pacing with the VA WCL, VH and HA, the site of retrograde block, fixed eccentric VA over a pathway, no VA at any cycle,
// the drive-dependent retrograde fast pathway ERP behind the VA WCL, bilingual rows and summaries, the protocol box. ----
{
const run = (kind, c, opts = {}) => {
  const h = createLiveHeart(c);
  const steps = planProtocol(kind, { start: 2000, sinusCl: h.param('sinusCl'), ...opts });
  for (const s of steps) h.stimulate(s.stims);
  h.advanceTo(steps[steps.length - 1].end + 100);
  const ev = h.events(0, 1e9), rows = steps.map((s) => analyzeStep(kind, ev, s));
  return { rows, sum: summarizeProtocol(kind, rows, { sinusCl: h.param('sinusCl') }) };
};
// Rows up to the first block, as the panel reads them (it cuts the train there).
const upToBlock = (rows) => { const i = rows.findIndex((r) => r.block); return i >= 0 ? rows.slice(0, i + 1) : rows; };

// ---- Plans: from 560 ms in 10 ms steps down to 300 ms (Handbook 2.8: pacing usually not faster), a lower floor on request ----
assert.deepEqual({ ...AVBCL_PLAN }, { start: 560, step: 10, floor: 300, stepMs: 3000 });
assert.equal(VABCL_PLAN, AVBCL_PLAN, 'the same steps from the RV apex');
const va = planProtocol('vabcl', { start: 2000, site: 'hra' }), av = planProtocol('avbcl', { start: 2000 });
assert.deepEqual([va[0].cl, va.at(-1).cl, av.at(-1).cl, planProtocol('avbcl', { start: 0, floor: 250 }).at(-1).cl], [560, 300, 300, 250]);
assert.ok(va.every((s) => s.continuous && s.stims.every((x) => x.site === 'rv')), 'incremental ventricular pacing from the RV apex');
assert.ok(av.every((s) => s.stims.every((x) => x.site === 'hra')));
assert.deepEqual([protocolSite('vabcl', 'hra'), protocolSite('vt', 'cs-prox'), protocolSite('avbcl', 'rv'), protocolSite('erp', 'cs-dist')], ['rv', 'rv', 'hra', 'cs-dist']);
assert.deepEqual(PROTOCOL_KINDS, ['avbcl', 'vabcl', 'erp', 'snrt', 'sact', 'vt']);
assert.deepEqual([protocolSite('sact', 'cs-prox'), protocolSite('snrt', 'cs-prox')], ['hra', 'cs-prox'], 'SACT from the HRA');
assert.ok(HV_WINDOW > LIVE_CASES['hps-disease'].hv && VA_DECREMENT_MS > 0);

// ---- Drive-dependent retrograde fast pathway ERP (Handbook 2.4A, Tracing 2.4a-iv): longer only under a drive below 600 ----
assert.ok(Object.isFrozen(RETRO_DRIVE));
assert.deepEqual([retroDriveErp(300, 600), retroDriveErp(300, 800), retroDriveErp(300, null), retroDriveErp(300, 400), retroDriveErp(300, 340)], [300, 300, 300, 327, 335]);
// RV S2 at drive 600 still conducts back at 310 (retrograde ERP 300 unchanged); at drive 400 the same S2 blocks.
const rvS2 = (s1, s2) => {
  const h = createLiveHeart('normal'); h.advanceTo(2500);
  const tr = planTrain({ site: 'rv', start: 2700, s1, n: 8, extras: [s2] }); h.stimulate(tr); h.advanceTo(tr.at(-1).t + 1200);
  return h.events(0, 1e9)['his-d'].some((e) => e.type === 'A' && e.origin === 'avn-fast' && e.t > tr.at(-1).t && e.t < tr.at(-1).t + 400);
};
assert.deepEqual([rvS2(600, 320), rvS2(400, 320)], [true, false], 'retrograde refractoriness lengthens at the faster drive');

// ---- Incremental ventricular pacing (Handbook 2.7B) ----
// Normal: VA WCL 330 ms (the plan's 300-350), block in the node (retrograde His without A), HA lengthens, VH does not.
const normal = run('vabcl', 'normal');
assert.ok(normal.sum.vabcl >= 300 && normal.sum.vabcl <= 350, `VA WCL ${normal.sum.vabcl} within 300-350`);
assert.equal(normal.sum.vabcl, 330);
assert.equal(normal.sum.level, 'node');
assert.equal(normal.sum.decremental, true);
assert.ok(normal.sum.haLast - normal.sum.haFirst >= 30 && normal.sum.vhLast === normal.sum.vhFirst, `delay in the HA ${JSON.stringify(normal.sum)}`);
assert.equal(normal.sum.sequence, 'concentric');
const blockRow = upToBlock(normal.rows).at(-1);
assert.ok(blockRow.block && blockRow.conducted > 0 && blockRow.conducted < blockRow.captured, 'intermittent VA block at the VA WCL');
assert.ok(upToBlock(normal.rows).slice(0, -1).every((r) => !r.block && r.conducted === r.captured), '1:1 above it');
// No retrograde conduction: no VA at any cycle, the protocol stops at the first step.
const vaBlock = run('vabcl', 'va-block');
assert.equal(vaBlock.sum.noVa, true); assert.equal(vaBlock.sum.vabcl, null);
assert.equal(upToBlock(vaBlock.rows).length, 1, 'block from the first step');
// Left lateral pathway: fixed eccentric VA down to the floor.
const ortLeft = run('vabcl', 'ort-left');
assert.deepEqual([ortLeft.sum.vabcl, ortLeft.sum.decremental, ortLeft.sum.vaDelta, ortLeft.sum.sequence], [null, false, 0, 'eccentric']);
// Concealed pathway with brisk nodal VA: concentric at slow rates, eccentric once the node decrements (Handbook 5.2C).
const nodal = run('vabcl', 'ort-left-nodal');
assert.deepEqual([nodal.sum.sequenceFirst, nodal.sum.sequence], ['concentric', 'eccentric']);

// ---- Incremental atrial pacing: the level of rate-dependent block (Handbook 2.8) ----
const hps = run('avbcl', 'hps-disease');
assert.deepEqual([hps.sum.avbcl, hps.sum.level, hps.sum.hv], [440, 'HV', 70], `HV block ${JSON.stringify(hps.sum)}`);
const hvRow = upToBlock(hps.rows).at(-1);
assert.ok(hvRow.blocked >= 2 && hvRow.blocked < hvRow.captured, 'infra-His block 2:1, not every beat');
assert.ok(hps.sum.maxAh < 150, 'long before the AV node is near its Wenckebach point');
const nodalBlock = run('avbcl', 'normal', { floor: 250 });
assert.deepEqual([nodalBlock.sum.avbcl, nodalBlock.sum.level], [290, 'AH'], 'the normal node blocks in the node (AH block) below 300 ms');
// Sinus rhythm in the His-Purkinje disease case: 1:1 with a long HV.
{
  const h = createLiveHeart('hps-disease'); h.advanceTo(6000);
  const ev = h.events(0, 6000);
  assert.equal(ev['his-d'].filter((e) => e.type === 'H').length, ev['ecg-ii'].filter((e) => e.type === 'V').length, '1:1 in sinus rhythm');
}

// ---- Bilingual rows and summaries ----
for (const lang of ['tr', 'en']) {
  const t = LIVE_TEXT[lang];
  assert.ok(t.protocolKinds.vabcl && /300/.test(t.protocolKinds.avbcl));
  assert.ok(LIVE_CASE_TEXT['hps-disease'][lang].name && /HV/.test(LIVE_CASE_TEXT['hps-disease'][lang].hints.join(' ')));
  const vaText = protocolSummaryText(t, 'vabcl', normal.sum, {});
  assert.match(vaText, lang === 'tr' ? /VA blok siklusu \(VA WCL\): 330 ms; retrograd His var, A yok: blok düğümde.*Trase 2\.7b.*gecikme HA'da.*konsantrik/ : /VA block cycle length \(VA WCL\): 330 ms; a retrograde His but no A: block in the node.*Tracing 2\.7b.*the delay is in the HA.*concentric/);
  assert.match(t.sumVabcl(vaBlock.sum), lang === 'tr' ? /Hiçbir siklusta VA iletim yok.*normal kabul edilir/ : /No VA conduction at any cycle.*considered normal/);
  assert.match(t.sumVabcl(ortLeft.sum), lang === 'tr' ? /300 ms'ye kadar 1:1 VA.*VA sabit.*aksesuar yol.*eksantrik/i : /1:1 VA conduction down to 300 ms.*Fixed VA.*accessory pathway.*eccentric/i);
  assert.match(t.sumVabcl(nodal.sum), /konsantrik → eksantrik|concentric → eccentric/);
  assert.match(t.sumVabcl({ ...normal.sum, level: 'hps' }), lang === 'tr' ? /retrograd His de yok: blok His-Purkinje/ : /no retrograde His either: block in the His-Purkinje system/);
  assert.match(t.sumAvbcl(hps.sum), lang === 'tr' ? /440 ms'de HV blok.*His'in altında.*anormaldir.*HV 70 ms: uzun/ : /HV block at 440 ms.*below the His.*abnormal.*HV 70 ms: long/);
  assert.match(t.sumAvbcl(nodalBlock.sum), lang === 'tr' ? /AV blok siklusu \(AV WCL\): 290 ms; AH blok/ : /AV block cycle length \(AV WCL\): 290 ms; AH block/);
  assert.match(t.sumAvbcl(run('avbcl', 'normal').sum), lang === 'tr' ? /300 ms'ye kadar 1:1 AV iletim/ : /1:1 AV conduction down to 300 ms/);
  assert.match(t.rowAvbcl(hvRow), lang === 'tr' ? /^S1 440: HV blok \(H var, QRS yok: His altında\), \d\/\d atım$/ : /^S1 440: HV block \(an H without a QRS: below the His\), \d\/\d beats$/);
  assert.match(t.rowVabcl(upToBlock(normal.rows)[3]), /^RV 530: 1:1 VA \d+ \(VH 70 \+ HA \d+\), (konsantrik|concentric)$/);
  assert.match(t.rowVabcl(blockRow), lang === 'tr' ? /^RV 330: VA blok, \d\/9 atım \(retrograd His var, A yok/ : /^RV 330: VA block, \d\/9 beats \(a retrograde His but no A/);
}

// ---- Protocol box: incremental ventricular pacing runs from the RV apex and stops at the first VA block ----
{
  const nodes = [];
  const node = (tag) => {
    const n = { tag, children: [], attributes: {}, listeners: {}, textContent: '', hidden: false, disabled: false, value: '' };
    n.setAttribute = (k, v) => { n.attributes[k] = v; }; n.append = (...c) => n.children.push(...c); n.replaceChildren = (...c) => { n.children = c; };
    n.addEventListener = (k, f) => { n.listeners[k] = f; }; nodes.push(n); return n;
  };
  const doc = { createElement: node };
  const el = (tag, cls, attrs = {}) => { const n = node(tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const heart = createLiveHeart('normal'); let now = 2500; heart.advanceTo(now);
  const box = createProtocolBox(doc, { el, option: (v, txt) => { const o = node('option'); o.value = v; o.textContent = txt; return o; }, text: () => LIVE_TEXT.en,
    heart: () => heart, now: () => now, site: () => 'hra', drugs: () => ({}), wake: () => {} });
  box.render();
  const sel = nodes.find((n) => n.attributes['data-ep-live-protocol'] === '');
  assert.deepEqual(sel.children.map((o) => o.value), PROTOCOL_KINDS);
  sel.value = 'vabcl'; sel.listeners.change();
  nodes.find((n) => n.attributes['data-ep-live-protocol-run'] === '').listeners.click();
  while (box.state().running && now < 200000) { now += 100; heart.advanceTo(now); box.tick(); }
  const st = box.state();
  assert.equal(st.running, false);
  assert.match(st.summary, /VA WCL\): 330 ms/);
  assert.equal(st.rows.at(-1).cl, 330, 'stopped at the first VA block');
  now += 3000; heart.advanceTo(now);
  const vAfter = heart.events(now - 2000, now).rv.filter((e) => e.type === 'V' && e.origin === 'rv');
  assert.equal(vAfter.length, 0, 'train cut at the block');
}

}

// ---- F43 (WP43b): SNRT series 800-350 with TRT and the "not measurable" rule; SACT (Handbook 2.2A-B, p. 51, p. 236) ----
{
  assert.deepEqual([...SNRT_PLAN.drives], [800, 600, 500, 400, 350], 'Handbook minimum protocol cycles');
  assert.deepEqual([SNRT_PLAN.beats, SNRT_PLAN.readMs, TRT_TOLERANCE], [30, 10000, 0.05]);
  assert.equal(SINUS_NODE.sact, 75, 'Tracing 2.2b worked example');
  assert.deepEqual([800, 600, 500, 400, 350, 1000, 300, null].map((d) => +suppressionWeight(d).toFixed(2)), [0.7, 1, 1.1, 0.95, 0.85, 0.7, 0.85, 1]);
  const series = planProtocol('snrt', { start: 2000, sinusCl: 800 });
  assert.deepEqual(series.map((x) => [x.cl, x.stims.length]), [[800, 30], [600, 30], [500, 30], [400, 30], [350, 30]]);
  assert.ok(series.every((x, i) => i === 0 || x.stims[0].t > series[i - 1].end), 'one drive after the other');
  const snrtRows = (c, drugs = []) => {
    const h = createLiveHeart(c); for (const d of drugs) h.setDrug(d, true); h.advanceTo(2500);
    const steps = planProtocol('snrt', { start: 3000, sinusCl: h.param('sinusCl') });
    for (const x of steps) h.stimulate(x.stims);
    h.advanceTo(steps.at(-1).end + 100);
    const ev = h.events(0, 1e9), rows = steps.map((x) => analyzeStep('snrt', ev, x));
    return { rows, sum: summarizeProtocol('snrt', rows, { sinusCl: h.param('sinusCl') }) };
  };
  // Normal: within all limits; the 800 ms drive does not overdrive an 800 ms sinus cycle: not measurable.
  const nrm = snrtRows('normal');
  assert.deepEqual(nrm.rows.map((r) => r.measurable), [false, true, true, true, true]);
  assert.equal(nrm.rows[0].reason, 'noOverdrive');
  assert.deepEqual([nrm.sum.snrt, nrm.sum.snrtAt, nrm.sum.csnrt, nrm.sum.csnrtAt], [1229, 500, 429, 500], 'longest at a mid-range drive');
  assert.ok(nrm.sum.trt > 0 && nrm.sum.trt < SINUS_NODE_RANGE.trt && !nrm.sum.trtLong && !nrm.sum.abnormal, `normal TRT ${nrm.sum.trt}`);
  const r600 = nrm.rows[1], k = r600.returnCycles.findIndex((c) => c <= 800 * (1 + TRT_TOLERANCE));
  assert.equal(r600.csnrt, r600.snrt - 800);
  assert.ok(k > 0 && r600.returnCycles[0] > 800 * (1 + TRT_TOLERANCE), `first cycles after recovery stay long ${r600.returnCycles}`);
  assert.equal(r600.trt, r600.snrt + r600.returnCycles.slice(0, k + 1).reduce((a, b) => a + b, 0), 'TRT ends at the beat closing the first basic cycle');
  // Sinus node disease: every limit exceeded, the longest CSNRT at 500 ms is flagged, TRT beyond 5 s.
  const sd = snrtRows('sinus-node-disease');
  assert.ok(sd.rows.every((r) => r.measurable));
  assert.deepEqual([sd.sum.csnrtAt, sd.sum.snrtLong, sd.sum.csnrtLong, sd.sum.trtLong, sd.sum.abnormal], [500, true, true, true, true]);
  assert.ok(sd.sum.trt > SINUS_NODE_RANGE.trt && sd.sum.csnrt > CSNRT_LIMIT, `SND ${JSON.stringify(sd.sum)}`);
  // First atrial activity after pacing not sinus (an automatic atrial focus returns first): not measurable, no later sinus beat read.
  const auto = snrtRows('at-automatic', ['iso']);
  // (On isoproterenol the sinus cycle is 560 ms: the 800 and 600 ms drives do not overdrive it.)
  assert.deepEqual(auto.rows.map((r) => r.reason), ['noOverdrive', 'noOverdrive', 'notSinus', 'notSinus', 'notSinus']);
  assert.ok(auto.rows.every((r) => r.measurable === false && r.snrt == null) && auto.rows[2].firstOrigin === 'la-focus', 'automatic AT returns first');
  assert.equal(auto.sum.snrt, null); assert.equal(auto.sum.notMeasurable.length, 5);
  // Synthetic: a junctional (retrograde) A before the sinus beat.
  const last = 10000, step = { cl: 600, sinusCl: 800, stims: [{ t: last - 600, site: 'hra' }, { t: last, site: 'hra' }], end: last + 10000 };
  const synth = analyzeStep('snrt', { hra: [{ type: 'A', t: last + 2, origin: 'hra' }, { type: 'A', t: last + 900, origin: 'avn-fast' }, { type: 'A', t: last + 1300, origin: 'sinus' }, { type: 'A', t: last + 2100, origin: 'sinus' }] }, step);
  assert.deepEqual([synth.measurable, synth.reason, synth.snrt, synth.firstOrigin], [false, 'notSinus', null, 'avn-fast']);
  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang];
    assert.match(t.rowSnrt(synth), lang === 'tr' ? /^S1 600: ölçülemez \(pacing sonrası ilk atriyal aktivite sinüs değil: retrograd iletim/ : /^S1 600: not measurable \(the first atrial activity after pacing is not sinus: retrograde conduction/);
    assert.match(t.rowSnrt(nrm.rows[0]), lang === 'tr' ? /^S1 800: ölçülemez \(.*overdrive yok\)$/ : /^S1 800: not measurable \(.*no overdrive\)$/);
    assert.match(t.rowSnrt(r600), /^S1 600: SNRT \d+, CSNRT \d+ ms, TRT \d+ ms/);
    const sNrm = protocolSummaryText(t, 'snrt', nrm.sum, {}), sAuto = t.sumSnrt(auto.sum), sSd = t.sumSnrt(sd.sum);
    assert.match(sNrm, lang === 'tr' ? /Ölçülemez: S1 800 \(overdrive yok\)/ : /Not measurable: S1 800 \(no overdrive\)/);
    assert.match(sNrm, lang === 'tr' ? /en uzun TRT \d+ ms \(normal; beklenen < 5 s; S1 500\)/ : /maximum TRT \d+ ms \(normal; expected < 5 s; S1 500\)/);
    assert.match(sNrm, lang === 'tr' ? /olduğundan uzun gösterir/ : /overestimates true recovery/);
    assert.match(sAuto, lang === 'tr' ? /hiçbir siklusta ölçülemedi.*sinüs düğümünden gelmiyorsa/ : /could not be measured at any cycle.*arises elsewhere than the sinus node/);
    assert.match(sSd, lang === 'tr' ? /en uzun CSNRT \d+ ms \(uzun; beklenen < 550 ms; S1 500\).*en uzun TRT \d+ ms \(uzun/ : /maximum CSNRT \d+ ms \(long; expected < 550 ms; S1 500\).*maximum TRT \d+ ms \(long/);
    assert.match(LIVE_CASE_TEXT['sinus-node-disease'][lang].hints.join(' '), /800-350.*TRT > 5 s.*SACT/);
  }

  // SACT: single HRA S2 in sinus rhythm, placed on the next sinus A, several cycles apart; four responses by the sums.
  assert.deepEqual({ ...SACT_PLAN }, { start: 0.9, step: 40, limit: 200, rest: 4 });
  assert.deepEqual([sactResponse(800, 1600), sactResponse(800, 1594), sactResponse(800, 1554), sactResponse(800, 810), sactResponse(800, 700), sactResponse(null, 900)],
    ['compensatory', 'compensatory', 'reset', 'interpolated', 'echo', null], 'Figure 2.2b i-iv');
  assert.equal(SACT_TOLERANCE, 20);
  const plan = planProtocol('sact', { start: 0, sinusCl: 800 });
  assert.deepEqual([plan[0].coupling, plan[1].coupling, plan.at(-1).coupling, plan[0].stims.length, plan[0].stims[0].site], [720, 680, 200, 1, 'hra'], 'n = 0 (no drive), S2 only');
  const placedStep = placeSact(plan[0], { hra: [{ type: 'A', t: 1000, origin: 'sinus' }, { type: 'A', t: 1800, origin: 'sinus' }] }, 2000);
  assert.deepEqual([placedStep.stims[0].t, placedStep.end], [2520, 2520 + 4 * 800], 'coupled to the last sinus A, then four sinus cycles');
  const sactRun = (c) => {
    const h = createLiveHeart(c); h.advanceTo(2500);
    const rows = [];
    for (const x of planProtocol('sact', { start: 0, sinusCl: h.param('sinusCl') })) {
      const at = h.now(), p = placeSact(x, h.events(at - 4000, at), at);
      h.stimulate(p.stims); h.advanceTo(p.end);
      const r = analyzeStep('sact', h.events(p.stims[0].t - 3000, p.end), p); rows.push(r);
      if (!r.capture) break;
    }
    return { rows, sum: summarizeProtocol('sact', rows) };
  };
  const sa = sactRun('normal');
  assert.deepEqual([sa.sum.sact, sa.sum.grade, sa.sum.a1a1, sa.sum.plateau, sa.sum.flat], [75, 'normal', 800, 950, true], 'SACT about 75 ms in the normal case');
  assert.ok(sa.sum.sact >= SINUS_NODE_RANGE.sact[0] && sa.sum.sact <= SINUS_NODE_RANGE.sact[1]);
  assert.ok(sa.sum.counts.compensatory >= 2 && sa.sum.counts.reset >= 5, `late S2 no reset, earlier S2 reset ${JSON.stringify(sa.sum.counts)}`);
  const late = sa.rows[0], early = sa.rows.find((r) => r.response === 'reset');
  assert.deepEqual([late.response, late.sum], ['compensatory', 2 * late.a1a1], 'full compensatory pause: collision outside the node');
  assert.ok(early.sum < 2 * early.a1a1 && early.a2a3 === early.a1a1 + 2 * SINUS_NODE.sact, 'zone of reset: A2A3 = A1A1 + 2 x SACT');
  assert.equal(sa.rows.at(-1).capture, false, 'ends at the atrial ERP');
  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang];
    assert.ok(t.protocolKinds.sact && /800-350/.test(t.protocolKinds.snrt));
    const txt = protocolSummaryText(t, 'sact', sa.sum, {});
    assert.match(txt, /SACT = \(A2A3 − A1A1\) \/ 2 = \(950 − 800\) \/ 2 = 75 ms/);
    assert.match(txt, lang === 'tr' ? /normal; beklenen 50-115 ms.*Sıfırlama bölgesi A1A2 \d+-\d+ ms: A2A3 sabit/ : /normal; expected 50-115 ms.*Zone of reset A1A2 \d+-\d+ ms: A2A3 constant/);
    assert.match(txt, lang === 'tr' ? /ambulatuvar monitorizasyona ektir/ : /adjunct to ambulatory monitoring/);
    assert.match(t.rowSact(late), lang === 'tr' ? /^A1A2 724: A2A3 876, toplam 1600 \(2 × A1A1 = 1600\): sıfırlama yok/ : /^A1A2 724: A2A3 876, sum 1600 \(2 × A1A1 = 1600\): no reset/);
    assert.match(t.rowSact(early), lang === 'tr' ? /sinüs düğümü sıfırlandı$/ : /sinus node reset$/);
    assert.match(t.rowSact({ coupling: 200, capture: false }), lang === 'tr' ? /atriyal yakalama yok/ : /no atrial capture/);
    assert.match(t.sumSact(summarizeProtocol('sact', [])), lang === 'tr' ? /SACT hesaplanamadı/ : /SACT not calculated/);
  }
  // Sinus node card (Tracing 2.2b): no reset at 756, reset at 592 with A2A3 1040, SACT 75; the SNRT card names the overestimation.
  assert.ok(STANDARD_EPS_EXAMPLES.some(([id]) => id === 'eps-sact'));
  assert.deepEqual(standardEpsMeasurements(standardEpsRecording('eps-sact')), { A1A1: 890, 'A1A2 (i)': 756, 'A2A3 (i)': 1024, 'A1A2 (ii)': 592, 'A2A3 (ii)': 1040,
    'A1A3 (i)': 1780, 'A1A3 (ii)': 1632, '2 × SACT': 150 });
  assert.match(STANDARD_EPS_TEXT['eps-sact'].en, /SACT = \(A2A3 − A1A1\) \/ 2 = \(1040 − 890\) \/ 2 = 75 ms/);
  assert.match(STANDARD_EPS_TEXT['eps-snrt'].tr, /olduğundan uzun gösterir/);
  assert.match(STANDARD_EPS_TEXT['eps-snrt'].en, /overestimates true recovery/);

  // Protocol box: SACT runs on the sinus rhythm from the HRA (even with a CS site chosen) and stops at the atrial ERP.
  const nodes = [];
  const node = (tag) => {
    const n = { tag, children: [], attributes: {}, listeners: {}, textContent: '', hidden: false, disabled: false, value: '' };
    n.setAttribute = (key, v) => { n.attributes[key] = v; }; n.append = (...c) => n.children.push(...c); n.replaceChildren = (...c) => { n.children = c; };
    n.addEventListener = (key, f) => { n.listeners[key] = f; }; nodes.push(n); return n;
  };
  const el = (tag, cls, attrs = {}) => { const n = node(tag); for (const [key, v] of Object.entries(attrs)) n.setAttribute(key, v); return n; };
  const heart = createLiveHeart('normal'); let now = 2500; heart.advanceTo(now);
  const box = createProtocolBox({ createElement: node }, { el, option: (v, txt) => { const o = node('option'); o.value = v; o.textContent = txt; return o; }, text: () => LIVE_TEXT.tr,
    heart: () => heart, now: () => now, site: () => 'cs-prox', drugs: () => ({}), wake: () => {} });
  box.render();
  const sel = nodes.find((n) => n.attributes['data-ep-live-protocol'] === '');
  sel.value = 'sact'; sel.listeners.change();
  nodes.find((n) => n.attributes['data-ep-live-protocol-run'] === '').listeners.click();
  while (box.state().running && now < 200000) { now += 100; heart.advanceTo(now); box.tick(); }
  const st = box.state();
  assert.equal(st.running, false);
  assert.match(st.summary, /= 75 ms \(normal; beklenen 50-115 ms\)/);
  assert.deepEqual([st.rows[0].a1a2, st.rows[0].response, st.rows.at(-1).capture], [724, 'compensatory', false]);
}

// ---- F44 (WP44, CH2-11): guided minimum diagnostic EP study (Handbook pp. 51-52): six steps in the handbook's order,
// ventricular first in suspected SVT and atrial first in suspected VT with the rationale as feedback, a results sheet that
// fills on every live substrate, "VA absent: AVRT/AVNRT unlikely" after step 3 in the VA block case, add-on maneuvers. ----
{
  assert.deepEqual([...GUIDE_STEPS], ['intervals', 'snrt', 'vext', 'vabcl', 'aext', 'avbcl'], 'the handbook list, ventricular studies first');
  assert.deepEqual([...GUIDE_ORDERS.a], ['intervals', 'snrt', 'aext', 'avbcl', 'vext', 'vabcl']);
  assert.deepEqual(guidePhases('v').map((p) => `${p.step}${p.s1 ?? ''}`), ['intervals', 'snrt', 'vext600', 'vext400', 'vabcl', 'aext600', 'aext400', 'avbcl'], 'extrastimuli at 600 and 400 ms');
  assert.deepEqual({ ...INTERVAL_RANGE.ah }, { 0: 55, 1: 125 }); assert.deepEqual([...INTERVAL_RANGE.pa, ...INTERVAL_RANGE.hv], [25, 55, 35, 55], 'Handbook p. 236');
  assert.deepEqual([EXTRA.s2[600], EXTRA.s2[400], EXTRA.limit], [400, 380, 200]);
  assert.ok(Object.keys(GUIDE_STEM).every((id) => LIVE_CASES[id]), 'stems name live cases');
  assert.deepEqual(['normal', 'avnrt-typical', 'flutter-cti', 'wpw-left', 'vt-scar', 'sinus-node-disease'].map(stemOf), ['svt', 'svt', 'atrial', 'ap', 'vt', 'brady']);
  assert.deepEqual([orderFeedback('svt', 'v').verdict, orderFeedback('svt', 'a').verdict, orderFeedback('atrial', 'a').verdict, orderFeedback('vt', 'a').verdict, orderFeedback('vt', 'v').verdict, orderFeedback('brady', 'a').verdict],
    ['right', 'wrong', 'wrong', 'right', 'wrong', 'either']);
  for (const lang of ['tr', 'en']) {
    const g = LIVE_TEXT[lang].guide;
    assert.ok(Object.keys(STEM_ORDER).every((k) => g.stems[k]) && GUIDE_STEPS.every((k) => g.steps[k].name && g.steps[k].measures));
    // Choosing atrial first in a suspected-SVT stem gives the handbook's rationale.
    assert.match(g.feedback(orderFeedback('svt', 'a')), lang === 'tr' ? /ventrikül uyarımıyla başlar: Atriyal uyarım SVT'yi.*AF riski.*VA iletimi tamamen yoksa AV reentri ve AVNRT çok olası değildir/ : /ventricular stimulation: Atrial stimulation induces SVT.*atrial fibrillation.*VA conduction is completely absent, AV reentry and AVNRT are very unlikely/);
    assert.match(g.feedback(orderFeedback('vt', 'a')), lang === 'tr' ? /^Doğru: VT şüphesinde önce atriyal/ : /^Right: atrial studies first in suspected VT/);
    assert.match(g.feedback(orderFeedback('brady', 'v')), lang === 'tr' ? /iki sıra da kabul edilebilir/ : /either order is acceptable/);
    assert.match(g.steps.snrt.measures, /800, 600, 500, 400.*350.*CSNRT/); assert.match(g.steps.avbcl.measures, /300.*AH.*HV/);
  }

  // The study on a live heart, in 100 ms slices as the panel runs it; `watch` sees the state after every slice.
  const study = (c, order = STEM_ORDER[stemOf(c)] ?? 'v', watch = null) => {
    const h = createLiveHeart(c); let t = 3000; h.advanceTo(t);
    const run = createGuideRun({ heart: h, order, jet: Boolean(h.param('jet')) });
    while (run.state().status === 'running' && t < 3e6) { t += 100; h.advanceTo(t); if (run.tick(t) && watch) watch(run.state()); if (t % 5000 === 0) h.trim(t - 45000); }
    return run.state();
  };
  const bad = /undefined|null|NaN|\[object/;
  const studies = {};
  for (const c of Object.keys(LIVE_CASES)) {
    const st = studies[c] = study(c);
    assert.equal(st.status, 'done', `${c}: the study ends`);
    assert.deepEqual(st.done, [...GUIDE_STEPS], `${c}: every step done`);
    for (const lang of ['tr', 'en']) {
      const page = guideSheet(LIVE_TEXT[lang].guide, stemOf(c), st);
      assert.equal(page.lines.length, 6);
      for (const l of page.lines) assert.ok(l.done && l.text.length > 20 && !bad.test(l.text), `${c} ${lang} ${l.step}: filled "${l.text}"`);
      assert.ok(page.addOns.length >= 1 && page.addOns.every((a) => !bad.test(a)), `${c} ${lang}: add-ons`);
      assert.ok(page.lines.every((l) => !l.text.includes(String.fromCharCode(0x2014))));
    }
  }
  // Normal heart: the values of the separate protocols, graded against Handbook p. 236.
  const n = studies.normal.results;
  assert.deepEqual([n.intervals.rhythm, n.intervals.cl, n.intervals.ah.grade, n.intervals.hv.value, n.intervals.pa.grade, n.intervals.qrs], ['sinus', 800, 'normal', 45, 'normal', 'narrow']);
  assert.ok(!n.snrt.summary.abnormal && n.snrt.summary.csnrt < 550);
  assert.deepEqual([n.vext[600].summary.erp, n.vext[400].summary.erp, n.vext[600].summary.vaBlock, n.vabcl.summary.vabcl], [230, 220, 290, 330], 'VERP, retrograde ERP, VA WCL');
  assert.deepEqual([n.aext[600].summary.aerp, n.aext[600].summary.avnErp, n.aext[600].summary.avnFrp, n.aext[400].summary.aerp, n.avbcl.summary.avbcl], [210, 290, 403, 200, null], 'AERP, AV nodal ERP and FRP, AV WCL < 300');
  assert.match(LIVE_TEXT.tr.guide.sheet.vabcl(n), /^VA WCL 330 ms \(blok düğümde\)/);
  assert.match(LIVE_TEXT.en.guide.sheet.avbcl(n), /^1:1 AV down to 300 ms \(AV WCL < 300 ms\)/);
  // VA block, ventricle first: no VA at both RV drives and the note right after step 3, before incremental V pacing.
  let early = null;
  const vb = study('va-block', 'v', (st) => { if (!early && st.notes.length) early = st; });
  assert.deepEqual(early.notes, [{ key: 'noVa', after: 'vext', stepIndex: 3 }]);
  assert.ok(early.done.includes('vext') && !early.done.includes('vabcl'), 'the note comes after step 3');
  assert.ok(vb.results.vext[600].summary.noVa && vb.results.vext[400].summary.noVa && vb.results.vabcl.summary.noVa);
  assert.match(guideSheet(LIVE_TEXT.tr.guide, 'svt', vb).notes[0], /^VA yok: AVRT\/AVNRT olası değil \(3\. adımdan sonra\)/);
  assert.match(guideSheet(LIVE_TEXT.en.guide, 'svt', vb).notes[0], /^VA absent: AVRT\/AVNRT unlikely \(after step 3\)/);
  assert.ok(guideAddOns('svt', vb.results).keys.includes('iso'), 'isoproterenol or atropine when VA is absent at baseline');
  assert.deepEqual(studies.normal.notes, [], 'VA present: no note');
  assert.deepEqual(studies['avnrt-echo'].notes, [], 'VA at the RV extrastimuli: no note even if incremental pacing shows none');
  // Atrial first (suspected VT): the order of the steps and the add-ons.
  const vt = studies['vt-scar'];
  assert.equal(vt.order, 'a'); assert.ok(guideAddOns('vt', vt.results).keys.includes('vt'));
  assert.deepEqual(guideAddOns('brady', studies['sinus-node-disease'].results).keys, ['sact']);
  assert.ok(studies['sinus-node-disease'].results.snrt.summary.csnrtLong, 'sinus node disease: long CSNRT');
  assert.deepEqual([studies['hps-disease'].results.avbcl.summary.avbcl, studies['hps-disease'].results.avbcl.summary.level], [440, 'HV']);
  // Dual AV nodal physiology induced at every S2 of the echo zone, shocked each time and the run goes on to the AERP.
  const av = studies['avnrt-typical'].results.aext[600].summary;
  assert.deepEqual([av.jump, av.inducedAt[0].at, av.aerp], [370, 370, 210]);
  assert.ok(studies['avnrt-typical'].results.vext[600].summary.driveInduced, 'an RV drive that itself starts AVNRT is reported, not read');
  // JET: a resting rhythm faster than the drives: not run, with the reason.
  assert.equal(studies.jet.results.vext[600].summary.skipped, 'noOverdrive');
  assert.match(LIVE_TEXT.en.guide.sheet.avbcl(studies.jet.results), /not run; the resting rhythm \(cycle 400 ms\) is faster than the first cycle of the train \(560 ms\)/);
  // Manifest pathway: incremental atrial pacing conducts over the pathway (pre-excited beats are not AH block).
  assert.deepEqual([studies['wpw-left'].results.avbcl.summary.avbcl, studies['wpw-left'].results.avbcl.summary.preexcited], [null, true]);
  assert.match(LIVE_TEXT.tr.guide.sheet.intervals(studies['ort-manifest-ps'].results), /AH ölçülemedi \(preeksitasyon: His QRS içinde\)/);

  // Console box: the order first, then the six steps, the sheet and the add-ons.
  const nodes = [];
  const node = (tag) => {
    const x = { tag, children: [], attributes: {}, listeners: {}, textContent: '', hidden: false, disabled: false };
    x.setAttribute = (k, v) => { x.attributes[k] = v; }; x.getAttribute = (k) => x.attributes[k]; x.append = (...c) => x.children.push(...c); x.replaceChildren = (...c) => { x.children = c; };
    x.addEventListener = (k, f) => { x.listeners[k] = f; }; nodes.push(x); return x;
  };
  const el = (tag, cls, attrs = {}) => { const x = node(tag); for (const [k, v] of Object.entries(attrs)) x.setAttribute(k, v); return x; };
  const heart = createLiveHeart('va-block'); let now = 3000; heart.advanceTo(now);
  const box = createGuideBox({ createElement: node }, { el, text: () => LIVE_TEXT.en, heart: () => heart, now: () => now, caseId: () => 'va-block', wake: () => {} });
  box.render();
  const find = (k, v = '') => nodes.find((x) => x.attributes[k] === v);
  find('data-ep-live-guide-run').listeners.click();
  assert.equal(box.state().status, 'idle', 'no start before the order is chosen');
  assert.match(find('data-ep-live-guide-feedback').textContent, /Choose the order first/);
  find('data-ep-live-guide-order', 'a').listeners.click();
  assert.match(find('data-ep-live-guide-feedback').textContent, /^In this setting the handbook starts with ventricular stimulation/);
  find('data-ep-live-guide-order', 'v').listeners.click();
  assert.match(find('data-ep-live-guide-feedback').textContent, /^Right: in suspected SVT/);
  find('data-ep-live-guide-run').listeners.click();
  while (box.state().status === 'running' && now < 3e6) { now += 100; heart.advanceTo(now); box.tick(); }
  assert.equal(box.state().status, 'done');
  const sheet = find('data-ep-live-guide-sheet');
  assert.equal(sheet.children.length, 6);
  assert.ok(sheet.children.every((li) => li.attributes['data-done'] === 'true'));
  assert.match(sheet.children[2].textContent, /^3\. Ventricular extrastimuli: S1 600: VERP \d+ ms .*no VA conduction \| S1 400/);
  assert.match(find('data-ep-live-guide-notes').textContent, /^VA absent: AVRT\/AVNRT unlikely/);
  assert.ok(find('data-ep-live-guide-steps').children.every((li) => li.attributes['data-state'] === 'done'));
  assert.ok(find('data-ep-live-guide-addons').children.length >= 1);
}
// Incremental atrial pacing over a manifest pathway (ep-live-maneuvers.js): pre-excited beats are conducted, not AH block.
{
  const h = createLiveHeart('wpw-left');
  const steps = planProtocol('avbcl', { start: 2000 });
  for (const x of steps) h.stimulate(x.stims);
  h.advanceTo(steps.at(-1).end + 100);
  const rows = steps.map((x) => analyzeStep('avbcl', h.events(0, 1e9), x));
  assert.ok(rows.every((r) => !r.block && r.pre > 0), 'pre-excited 1:1 down to 300 ms');
  assert.equal(LIVE_TEXT.en.rowAvbcl(rows.find((r) => r.ah == null)).replace(/^S1 \d+/, 'S1'), 'S1: 1:1 pre-excited (over the accessory pathway, His within the QRS)');
}

assert.ok(!readFileSync(new URL('../../src/eps/ep-live-maneuvers.js', import.meta.url), 'utf8').includes('\u2014'), 'no em dash');
for (const f of ['ep-live-protocols.js', 'ep-live-text.js', 'ep-live-text-sn.js', 'ep-live-substrates.js', 'ep-live-protocol-guide.js', 'ep-live-text-guide.js']) {
  assert.ok(!readFileSync(new URL(`../../src/eps/${f}`, import.meta.url), 'utf8').includes(String.fromCharCode(0x2014)), `no em dash in ${f}`);
}
console.log('PASS ep-live-maneuvers: His-refractory PVC, V overdrive until entrainment (AVNRT, ORT, AT V-A-A-V, atypical without pseudo-V-A-A-V, PJRT), flutter entrainment by site, VT entrainment and ATP, AVBCL, ERP with AH jump/induction stop and AV nodal FRP, SNRT normal vs sinus node disease, expected-value grading (four ERPs normal, S1 600 vs 400 drive note, isoproterenol shift, SNRT/TRT/SACT text), RV rows with VH and HA columns and the VA jump site (dual pathway vs His-Purkinje), Delta HA only after V-A-V, V overdrive dissociation (A-A = TCL during pacing, AVRT excluded; AVNRT lower common pathway variant), VT induction protocol (6 stages, stops at the inducing stage in scar VT, not inducible in a normal heart; polymorphic run after triple extrastimuli is not VT; specificity grades); F42 incremental pacing: 300 ms floor, VA WCL 330 (300-350) with HA delay and nodal block, retrograde ERP longer at a faster drive, no VA / fixed eccentric VA / concentric to eccentric, HV block 2:1 at 440 ms in His-Purkinje disease, AH block in the normal node, protocol box; F43 sinus node: SNRT series 800-350 (longest CSNRT at 500 ms, TRT, normal within all limits, sinus node disease beyond all; not measurable without overdrive or when the first return is not sinus), SACT 75 ms from single HRA S2 in sinus rhythm (no reset, zone of reset, interpolation and echo by the sums), Tracing 2.2b card, protocol box; F44 guided minimum protocol: six steps in the handbook order, V-first / A-first feedback with the rationale, results sheet filled on every live substrate (TR/EN), VA absent after step 3 in the VA block case, inductions shocked and the run goes on, no overdrive skipped, add-ons, box; pre-excited incremental pacing');
