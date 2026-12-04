// Drugs and substrate variants of the live EP laboratory (ep-live-model.js, ep-live-substrates.js)
// and the coach (ep-live-coach.js): isoproterenol and atropine rescale the case timings, a jump-only
// and an echo-only AVNRT become inducible on drugs, VA block opens on isoproterenol, a sinus
// tachycardia is not read as an induced one, and the coach names the finding and the next step.
// An adenosine bolus (Handbook 5.1B, 5.2C, 6.2) opens and closes a window of AV nodal block that
// spares the pathway: more pre-excitation, an eccentric retrograde origin, node-dependent
// tachycardias ending on an A, AT and flutter going on through the block.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLiveHeart, LIVE_CASES, DRUGS, BOLUS, planTrain, readBolus } from '../../src/eps/ep-live-model.js';
import { planProgrammed, placeDrive, driveStart, analyzeDrive, driveEnds, markJumps, summarizeProgrammed } from '../../src/eps/ep-live-stim.js';
import { notesAfterRun, noteForDrug, addNotes, COACH_MAX } from '../../src/eps/ep-live-coach.js';
import { LIVE_TEXT, LIVE_CASE_TEXT } from '../../src/eps/ep-live-text.js';

function run(caseId, settings, drugs = []) {
  const heart = createLiveHeart(caseId);
  for (const d of drugs) heart.setDrug(d, true);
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
  return { rows: markJumps(rows), sum: summarizeProgrammed(rows), heart };
}
const atrial = (s1) => ({ site: 'hra', s1, n: 8, extras: [400], step: 10, limit: 200 });
const rvRun = (s1) => ({ site: 'rv', s1, n: 8, extras: [s1 - 20], step: 20, limit: 200 });

// ---- Drug factors: on and off, combined, ablated elements stay gone ----
const h = createLiveHeart('avnrt-typical');
assert.equal(h.param('sinusCl'), 800);
assert.equal(h.setDrug('digoxin', true), false, 'unknown drug refused');
h.setDrug('iso', true);
assert.equal(h.param('sinusCl'), Math.round(800 * DRUGS.iso.sinusCl));
assert.equal(h.param('fp.retroErp'), Math.round(250 * DRUGS.iso['fp.retroErp']));
h.setDrug('atropine', true);
assert.equal(h.param('sinusCl'), Math.round(800 * DRUGS.iso.sinusCl * DRUGS.atropine.sinusCl), 'factors multiply');
assert.equal(h.param('vErp'), Math.round(240 * DRUGS.iso.vErp), 'atropine leaves the ventricle alone');
h.setDrug('iso', false); h.setDrug('atropine', false);
assert.equal(h.param('sinusCl'), 800, 'back to the case value');
assert.deepEqual(h.drugs(), { iso: false, atropine: false, verapamil: false, betaBlocker: false });
const abl = createLiveHeart('avnrt-typical');
abl.rfStart('slow-pathway', 0); abl.advanceTo(5000);
abl.setDrug('iso', true);
assert.equal(abl.param('sp.erp'), null, 'an ablated slow pathway stays gone on the drug');
const sinus = createLiveHeart('normal');
sinus.setDrug('iso', true); sinus.advanceTo(9000);
const pp = sinus.events(4000, 9000).hra.filter((e) => e.type === 'A').map((e) => e.t);
assert.ok(pp.slice(1).every((t, i) => Math.round(t - pp[i]) === 560), 'sinus cycle 560 ms on isoproterenol');
assert.equal(LIVE_CASES.normal.sinusCl, 800, 'case table not changed by a drug');

// ---- Sinus tachycardia on isoproterenol is not an induced tachycardia ----
const normalIso = run('normal', atrial(500), ['iso']);
assert.equal(normalIso.sum.induced, null, 'normal heart on isoproterenol: nothing induced');
assert.ok(normalIso.sum.nodeErp != null);

// ---- Jump only: dual physiology, no echo; echoes on isoproterenol; AVNRT on both drugs ----
const jump = run('avnrt-jump', atrial(600));
assert.equal(jump.sum.jump, 370);
assert.equal(jump.sum.echo, null);
assert.equal(jump.sum.induced, null);
const jumpIso = run('avnrt-jump', atrial(500), ['iso']);
assert.ok(jumpIso.sum.echo != null && jumpIso.sum.induced == null, `echo only on isoproterenol ${JSON.stringify(jumpIso.sum)}`);
const jumpBoth = run('avnrt-jump', atrial(400), ['iso', 'atropine']);
assert.ok(jumpBoth.sum.induced != null, 'AVNRT on isoproterenol and atropine');

// ---- Echo only: single echoes at baseline, AVNRT on isoproterenol or atropine ----
const echo = run('avnrt-echo', atrial(600));
assert.equal(echo.sum.echo, 370);
assert.equal(echo.sum.induced, null);
assert.equal(echo.sum.reason, 'erp');
const echoIso = run('avnrt-echo', atrial(500), ['iso']);
assert.equal(echoIso.sum.induced, 300);
assert.equal(echoIso.sum.jump, 300);
assert.ok(run('avnrt-echo', atrial(600), ['atropine']).sum.induced != null, 'atropine is enough here');

// ---- VA block: none at baseline or on atropine; 1:1 concentric VA on isoproterenol ----
const va = run('va-block', rvRun(400));
assert.ok(va.rows.every((r) => r.va == null), 'no VA at baseline');
assert.ok(run('va-block', rvRun(500), ['atropine']).rows.every((r) => r.va == null), 'atropine alone does not open it');
const vaIso = run('va-block', rvRun(500), ['iso']);
assert.equal(vaIso.rows[0].va, 191, 'retrograde fast pathway near its ERP: long VA');
assert.equal(vaIso.rows[0].retro, 'avn-fast');
assert.ok(vaIso.sum.vaBlock != null && vaIso.sum.vaBlock < 480);

// ---- Coach ----
const keys = (notes) => notes.map((n) => n.key);
assert.deepEqual(keys(notesAfterRun(jump.rows, jump.sum, { drugs: {} })), ['jumpOnly']);
assert.equal(notesAfterRun(jump.rows, jump.sum, { drugs: {} })[0].drug, 'iso', 'suggests isoproterenol first');
assert.equal(notesAfterRun(jumpIso.rows, jumpIso.sum, { drugs: { iso: true } })[0].key, 'echoOnly');
assert.equal(notesAfterRun(jumpIso.rows, jumpIso.sum, { drugs: { iso: true } })[0].drug, 'atropine', 'then atropine');
assert.equal(notesAfterRun(echo.rows, echo.sum, { drugs: { iso: true, atropine: true } })[0].drug, null, 'no drug left');
assert.deepEqual(keys(notesAfterRun(echoIso.rows, echoIso.sum, { drugs: { iso: true } })), ['inducedOnDrug']);
assert.deepEqual(keys(notesAfterRun(run('avnrt-typical', atrial(600)).rows, run('avnrt-typical', atrial(600)).sum)), ['induced']);
assert.deepEqual(keys(notesAfterRun(run('normal', atrial(600)).rows, run('normal', atrial(600)).sum)), ['noDual']);
assert.deepEqual(keys(notesAfterRun(va.rows, va.sum, { drugs: {} })), ['noVa']);
assert.deepEqual(keys(notesAfterRun(vaIso.rows, vaIso.sum, { drugs: { iso: true } })), ['vaNodal']);
const ort = run('ort-left', rvRun(600));
assert.deepEqual(keys(notesAfterRun(ort.rows.filter((r) => !r.sustained), summarizeProgrammed(ort.rows.filter((r) => !r.sustained)))), ['vaEccentric']);
// A train slower than the sinus node: the first drive does not capture.
const slow = { capture: false, sustained: false, ventricular: false, ah: null, coupling: 400, label: 'S2' };
assert.equal(notesAfterRun([slow], summarizeProgrammed([slow]), { s1: 600, sinusCl: 560 })[0].key, 'syncS1');
assert.deepEqual(notesAfterRun([], null), []);
// Log: newest first, an older copy of the same note dropped, capped.
let log = addNotes([], [noteForDrug('iso', true, 560)]);
log = addNotes(log, [{ key: 'noDual' }]);
log = addNotes(log, [noteForDrug('iso', true, 560)]);
assert.deepEqual(keys(log), ['drugOn', 'noDual']);
assert.equal(addNotes(log, []), log, 'nothing new, same log');
for (let i = 0; i < 8; i++) log = addNotes(log, [{ key: 'noDual', drug: i }]);
assert.equal(log.length, COACH_MAX);

// ---- Adenosine bolus: a window of AV nodal block that opens and closes ----
assert.equal(h.giveBolus('verapamil', 0), null, 'unknown bolus refused');
const B = BOLUS.adenosine;
const seen = (hh, ch, type, from, to) => hh.events(from, to)[ch].filter((e) => e.type === type).map((e) => e.t);
const plain = createLiveHeart('normal');
plain.advanceTo(5000);
const win = plain.giveBolus('adenosine', 5000);
assert.deepEqual([win.start, win.from, win.to, win.end], [5000 + B.onset, 5000 + B.onset + B.ramp, 5000 + B.onset + B.ramp + B.block, 5000 + B.onset + 2 * B.ramp + B.block]);
assert.deepEqual(plain.drugs(), { iso: false, atropine: false, verapamil: false, betaBlocker: false }, 'a bolus is not a switch');
plain.advanceTo(win.end + 3000);
assert.ok(seen(plain, 'his-d', 'H', 0, win.start).length >= 6, 'conducted beats before');
assert.equal(seen(plain, 'his-d', 'H', win.from + 200, win.to).length, 0, 'no conducted His in the window: AV nodal block');
assert.ok(seen(plain, 'hra', 'A', win.from, win.to).length >= 7, 'the sinus P waves go on');
assert.ok(seen(plain, 'his-d', 'H', win.end, win.end + 3000).length >= 3, 'conduction returns after the window');
assert.equal(plain.param('fp.erp'), 300, 'case parameters untouched');
const readOf = (hh, w) => readBolus(hh.events(w.start - 3000, w.end + 1500), w);
assert.equal(readOf(plain, win).kind, 'av-block');

// WPW in sinus rhythm: the pathway conducts on, maximal pre-excitation and no H in the window; back after.
const wpw = createLiveHeart('wpw-left');
wpw.advanceTo(5000);
const ww = wpw.giveBolus('adenosine', 5000);
wpw.advanceTo(ww.end + 4000);
const deltas = wpw.events(0, ww.end + 4000)['ecg-ii'].filter((e) => e.type === 'delta');
const preIn = (from, to) => deltas.filter((e) => e.t >= from && e.t < to).map((e) => e.pre);
assert.ok(preIn(0, ww.start).every((x) => x > 0.5 && x < 0.8), `partial pre-excitation before ${preIn(0, ww.start)}`);
assert.ok(preIn(ww.from + 200, ww.to).length >= 7 && preIn(ww.from + 200, ww.to).every((x) => x === 1), 'every beat maximally pre-excited in the window');
assert.ok(preIn(ww.end, ww.end + 4000).every((x) => x < 0.8), 'pre-excitation reverts');
const amp = (from, to) => Math.max(...deltas.filter((e) => e.t >= from && e.t < to).map((e) => e.amp));
assert.ok(amp(ww.from, ww.to) > amp(0, ww.start) + 0.05, 'larger delta in the window');
const wpwRead = readOf(wpw, ww);
assert.equal(wpwRead.kind, 'preexcitation');
assert.ok(wpwRead.preDuring > wpwRead.preBefore);
assert.ok(wpwRead.hdBefore != null && wpwRead.hdDuring == null, `H-delta before ${wpwRead.hdBefore}, no H in the block`);
assert.equal(readOf(wpw, { ...ww, start: ww.end + 1000, from: ww.end + 1500, to: ww.end + 3500, end: ww.end + 4000 }).hdDuring, wpwRead.hdBefore, 'H-delta back after the window');

// Concealed left lateral pathway hidden by a brisk node: RV pacing concentric (avn-fast), eccentric (ap-left) on adenosine, back after.
const nodal = createLiveHeart('ort-left-nodal');
nodal.advanceTo(2500);
nodal.stimulate(planTrain({ site: 'rv', start: 3000, s1: 600, n: 30 }));
nodal.advanceTo(5000);
const nw = nodal.giveBolus('adenosine', 5000);
nodal.advanceTo(21000);
const origins = (from, to) => [...new Set(nodal.events(from, to)['his-d'].filter((e) => e.type === 'A').map((e) => e.origin))];
assert.deepEqual(origins(3000, nw.start), ['avn-fast'], 'paced VA concentric over the node');
assert.deepEqual(origins(nw.from, nw.to), ['ap-left'], 'purely eccentric in the window');
assert.deepEqual(origins(nw.end + 200, 20500), ['avn-fast'], 'concentric again after the window');
assert.deepEqual(readOf(nodal, nw), { kind: 'retro', before: 'avn-fast', during: 'ap-left' });
const firstA = (hh, t) => hh.events(t, t + 400)['his-d'].find((e) => e.type === 'A');
const s2At = (s2) => { const x = createLiveHeart('ort-left-nodal'); const tr = planTrain({ site: 'rv', start: 1000, s1: 600, n: 8, extras: [s2] }); x.stimulate(tr); x.advanceTo(9000); return firstA(x, tr[tr.length - 1].t).origin; };
assert.equal(s2At(400), 'avn-fast');
assert.equal(s2At(380), 'ap-left', 'RV S2 380: nodal delay unmasks the pathway (Handbook Tracing 5.2a)');
// Normal heart: VA block on adenosine; a pathway that conducts retrogradely anyway keeps its sequence.
const normPaced = createLiveHeart('normal');
normPaced.advanceTo(2500); normPaced.stimulate(planTrain({ site: 'rv', start: 3000, s1: 600, n: 30 })); normPaced.advanceTo(5000);
const npw = normPaced.giveBolus('adenosine', 5000); normPaced.advanceTo(npw.end + 1500);
assert.deepEqual(readOf(normPaced, npw), { kind: 'retro', before: 'avn-fast', during: null });
const ortPaced = createLiveHeart('ort-left');
ortPaced.advanceTo(2500); ortPaced.stimulate(planTrain({ site: 'rv', start: 3000, s1: 600, n: 30 })); ortPaced.advanceTo(5000);
const opw = ortPaced.giveBolus('adenosine', 5000); ortPaced.advanceTo(opw.end + 1500);
assert.deepEqual(readOf(ortPaced, opw), { kind: 'retro', before: 'ap-left', during: 'ap-left' });

// Tachycardias (Handbook 6.2): node-dependent ones stop with an A as the last event; AT and flutter go on through the block.
const induce = (id, site, s2, s1 = 600) => { const x = createLiveHeart(id); x.stimulate(planTrain({ site, start: 1000, s1, n: 8, extras: s2 ? [s2] : [] })); x.advanceTo(9000); const w = x.giveBolus('adenosine', 9000); x.advanceTo(w.end + 2500); return { x, w, r: readOf(x, w) }; };
for (const [id, site, s2] of [['avnrt-typical', 'hra', 370], ['avnrt-slow-slow', 'hra', 370], ['avnrt-atypical', 'rv', 400], ['ort-left', 'rv', 250], ['pjrt', 'hra', 280], ['ort-left-nodal', 'hra', 260]]) {
  const { x, w, r } = induce(id, site, s2);
  assert.equal(r.kind, 'terminated', `${id}: ${JSON.stringify(r)}`);
  assert.equal(r.last, 'A', `${id}: the last visible event is an A`);
  assert.ok(r.at >= w.start - r.tcl && r.at < w.to, `${id}: stops once the bolus acts`);
  const rr = seen(x, 'rv', 'V', w.end, w.end + 2500);
  assert.ok(rr.length >= 2 && rr[1] - rr[0] > 700, `${id}: sinus rhythm afterwards`);
}
const at = induce('at-focal', 'hra', 0, 300);
assert.equal(at.r.kind, 'continues', JSON.stringify(at.r));
assert.ok(at.r.aBlock > 2 * at.r.vBlock, 'AT goes on with more A than V in the block');
const atA = seen(at.x, 'his-d', 'A', at.w.to, at.w.end), atH = seen(at.x, 'his-d', 'H', at.w.to, at.w.end);
assert.ok(atH.length >= 2 && Math.abs(2 * atH.length - atA.length) <= 1, `wearing off: 2:1 conduction (${atA.length} A, ${atH.length} H)`);
const atV = seen(at.x, 'rv', 'V', at.w.end + 800, at.w.end + 2500);
assert.ok(atV.length >= 3 && atV.slice(1).every((t, i) => Math.abs(t - atV[i] - 380) <= 5), `then 1:1 at the AT cycle ${atV}`);
const fl = induce('flutter-cti', 'hra', 0, 250);
assert.equal(fl.r.kind, 'continues');
assert.ok(seen(fl.x, 'ecg-ii', 'F', fl.w.from, fl.w.to).length >= 20, 'flutter F waves run on through the block');
assert.equal(createLiveHeart('wpw-left').bolus(), null);

// ---- Texts: every note key and every case in both languages, no em dash ----
for (const lang of ['tr', 'en']) {
  const c = LIVE_TEXT[lang].coach;
  for (const k of ['syncS1', 'induced', 'inducedOnDrug', 'echoOnly', 'jumpOnly', 'noDual', 'noVa', 'vaNodal', 'vaEccentric', 'vaSeptalAp', 'drugOn', 'drugOff']) {
    assert.equal(typeof c[k]({ label: 'S2', coupling: 300, drug: 'iso', sinusCl: 560, s1: 600, vaBlock: 440 }), 'string', `${lang} ${k}`);
  }
  assert.match(c.vaNodal({}), /5\.2C/);
  assert.equal(typeof c.bolusGiven({}), 'string');
  assert.match(c.bolusEnded({ tcl: 357, last: 'A' }), lang === 'tr' ? /son görünen olay A.*AT olası değildir.*6\.2/ : /last visible event is an A.*AT unlikely.*6\.2/);
  assert.match(c.bolusEnded({ tcl: 380, last: 'V' }), /6\.2C-D/);
  assert.match(c.bolusGoesOn(at.r), lang === 'tr' ? /AV düğüme bağımlıdır/ : /depend on the AV node/);
  assert.match(c.bolusRetro({ before: 'avn-fast', during: 'ap-left' }), lang === 'tr' ? /konsantrik.*eksantrik.*5\.2C/ : /concentric.*eccentric.*5\.2C/);
  assert.match(c.bolusRetro({ before: 'avn-fast', during: null }), lang === 'tr' ? /VA blok/ : /VA block/);
  assert.match(c.bolusRetro({ before: 'ap-left', during: 'ap-left' }), lang === 'tr' ? /değişmedi/ : /did not change/);
  assert.match(c.bolusPre(wpwRead), lang === 'tr' ? /%70 iken blokta %100.*H-delta -11 ms.*H görülmedi.*5\.1B/ : /from 70% to 100%.*H-delta -11 ms.*no H was seen.*5\.1B/);
  assert.match(c.bolusAvBlock({ pause: 1700 }), /1700 ms/);
  assert.ok(LIVE_TEXT[lang].bolus && LIVE_TEXT[lang].bolusTitle);
  for (const id of Object.keys(LIVE_CASES)) assert.ok(LIVE_CASE_TEXT[id]?.[lang]?.name, `${lang} name of ${id}`);
}
// ---- RVOT VT: triggered activity, iso-dependent, adenosine-terminable (Handbook 7.4B) ----
{
  // Baseline PES: not inducible without isoproterenol.
  const h0 = createLiveHeart('vt-rvot');
  h0.advanceTo(2500);
  const burst0 = planTrain({ site: 'rv', start: 3000, s1: 300, n: 10 });
  for (const s of burst0) h0.stimulate([s]);
  h0.advanceTo(burst0[burst0.length - 1].t + 2000);
  assert.equal(h0.status().vtActive, false, 'RVOT VT not inducible at baseline');

  // On isoproterenol: burst pacing induces the VT.
  const h1 = createLiveHeart('vt-rvot');
  h1.setDrug('iso', true);
  h1.advanceTo(2500);
  const burst1 = planTrain({ site: 'rv', start: 3000, s1: 300, n: 10 });
  for (const s of burst1) h1.stimulate([s]);
  h1.advanceTo(burst1[burst1.length - 1].t + 2000);
  assert.equal(h1.status().vtActive, true, 'RVOT VT induced on iso + burst');

  // Adenosine bolus terminates the triggered VT.
  const bolusWindow = h1.giveBolus('adenosine', h1.now());
  assert.ok(bolusWindow, 'adenosine bolus accepted');
  h1.advanceTo(bolusWindow.from + 500);
  assert.equal(h1.status().vtActive, false, 'adenosine terminates RVOT VT');

  // Beta-blocker stops a running RVOT VT.
  const h2 = createLiveHeart('vt-rvot');
  h2.setDrug('iso', true);
  h2.advanceTo(2500);
  const burst2 = planTrain({ site: 'rv', start: 3000, s1: 300, n: 10 });
  for (const s of burst2) h2.stimulate([s]);
  h2.advanceTo(burst2[burst2.length - 1].t + 2000);
  assert.equal(h2.status().vtActive, true, 'RVOT VT running before beta-blocker');
  h2.setDrug('betaBlocker', true);
  assert.equal(h2.status().vtActive, false, 'beta-blocker stops RVOT VT');

  // Turning off iso stops a running RVOT VT.
  const h3 = createLiveHeart('vt-rvot');
  h3.setDrug('iso', true);
  h3.advanceTo(2500);
  const burst3 = planTrain({ site: 'rv', start: 3000, s1: 300, n: 10 });
  for (const s of burst3) h3.stimulate([s]);
  h3.advanceTo(burst3[burst3.length - 1].t + 2000);
  assert.equal(h3.status().vtActive, true, 'RVOT VT running before iso off');
  h3.setDrug('iso', false);
  assert.equal(h3.status().vtActive, false, 'iso off stops RVOT VT');
}

// ---- Fascicular VT: verapamil-sensitive reentry (Handbook 7.4C) ----
{
  // Standard PES induces it (2 captures, like scar VT).
  const h0 = createLiveHeart('vt-fascicular');
  h0.advanceTo(2500);
  const stims = planTrain({ site: 'rv', start: 3000, s1: 280, n: 4 });
  for (const s of stims) h0.stimulate([s]);
  h0.advanceTo(stims[stims.length - 1].t + 3000);
  assert.equal(h0.status().vtActive, true, 'fascicular VT induced by PES');

  // Verapamil terminates it.
  h0.setDrug('verapamil', true);
  assert.equal(h0.status().vtActive, false, 'verapamil terminates fascicular VT');

  // Beta-blocker does NOT terminate fascicular VT.
  const h1 = createLiveHeart('vt-fascicular');
  h1.advanceTo(2500);
  const stims1 = planTrain({ site: 'rv', start: 3000, s1: 280, n: 4 });
  for (const s of stims1) h1.stimulate([s]);
  h1.advanceTo(stims1[stims1.length - 1].t + 3000);
  assert.equal(h1.status().vtActive, true, 'fascicular VT running before beta-blocker');
  h1.setDrug('betaBlocker', true);
  assert.equal(h1.status().vtActive, true, 'beta-blocker does not stop fascicular VT');
}

// ---- New drugs: verapamil and beta-blocker are recognized ----
assert.ok('verapamil' in DRUGS, 'verapamil in DRUGS');
assert.ok('betaBlocker' in DRUGS, 'betaBlocker in DRUGS');
{
  const h = createLiveHeart('normal');
  assert.equal(h.setDrug('verapamil', true), true, 'verapamil accepted');
  assert.equal(h.setDrug('betaBlocker', true), true, 'betaBlocker accepted');
  assert.equal(h.drugs().verapamil, true);
  assert.equal(h.drugs().betaBlocker, true);
}

for (const f of ['ep-live-coach.js', 'ep-live-text.js', 'ep-live-substrates.js', 'ep-live-model.js', 'ep-live-vt-idiopathic.js', 'ep-live-text-idiopathic.js']) {
  assert.ok(!readFileSync(new URL(`../../src/eps/${f}`, import.meta.url), 'utf8').includes(String.fromCharCode(0x2014)), `no em dash in ${f}`);
}

console.log('PASS ep-live-drugs: isoproterenol and atropine factors (on, off, combined, ablated element), no sinus tachycardia read as induced, jump-only / echo-only AVNRT inducible on drugs, VA block opened by isoproterenol, coach notes and log, adenosine bolus window (opens and closes; maximal pre-excitation and H-delta change in WPW; retrograde origin avn-fast to ap-left and back; AVNRT/AVRT/PJRT end on an A; AT and flutter go on through the block), RVOT VT iso-dependent induction and adenosine termination, fascicular VT verapamil termination, verapamil and beta-blocker drugs');
