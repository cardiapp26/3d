// F51 (WP48, CH3-01, CH3-02, CH3-03): tachycardias of the sinus node region in the live EP laboratory (Handbook 3.1A-C,
// pp. 55-56, Tracing 3.1). Sinus tachycardia: gradual onset and offset on isoproterenol, never started by pacing and
// never "terminated" by any maneuver, bolus, stimulator train, programmed run, protocol, shock or the guided study
// (overdrive only suppresses it). Sinus node reentry: induced by an atrial S2 of 280-340 ms, the sinus P and atrial
// sequence, ended abruptly by a burst or an extrastimulus. The SVT tab card of the three entities. Read from events.
import assert from 'node:assert/strict';
import { createLiveHeart, planTrain, readBolus, liveIntervals, LIVE_CASES, DRUGS } from '../../src/eps/ep-live-model.js';
import { liveIntervals as intervalsDirect } from '../../src/eps/ep-live-intervals.js';
import { ORIGINS } from '../../src/eps/ep-live-substrates.js';
import { tclBefore, atrialCycle, hisPvcTime, analyzeHisPvc, overdriveStart, planOverdrive, atriumEntrained, analyzeOverdrive, analyzeVaLinking, interpretSite } from '../../src/eps/ep-live-maneuvers.js';
import { planProgrammed, placeDrive, planStart, analyzeDrive, driveEnds, markJumps, summarizeProgrammed, analyzeVtPacing, continuousStep } from '../../src/eps/ep-live-stim.js';
import { notesAfterRun } from '../../src/eps/ep-live-coach.js';
import { PROTOCOL_KINDS, createProtocolBox } from '../../src/eps/ep-live-protocols.js';
import { createGuideRun, guideSheet, stemOf } from '../../src/eps/ep-live-protocol-guide.js';
import { LIVE_TEXT, LIVE_CASE_TEXT } from '../../src/eps/ep-live-text.js';
import { SVT_DX_TEXT } from '../../src/eps/svt-dx-text.js';

const ST = 'sinus-tachycardia', SNRT = 'sinus-node-reentry', LANGS = ['tr', 'en'];
const hraA = (h, a, b) => (h.events(a, b).hra || []).filter((e) => e.type === 'A');
const cyclesOf = (xs) => xs.slice(1).map((x, i) => Math.round(x - xs[i]));
// A tachycardia ending said in either language (the termination verdicts and coach notes of every readout).
const ENDED = { tr: /(?<!\p{L})(sonlandı|sonlandırdı|sonlandırıldı)(?!\p{L})/u, en: /\bterminated\b|ended the tachycardia|tachycardia ended|ended by a DC shock/i };
const TERMINATION_TEXTS = (lang) => { const t = LIVE_TEXT[lang]; return [t.verdict.terminated, t.pvc['terminated-no-a'](), t.coach.bolusEnded({ tcl: 500, last: 'A' }), t.coach.bolusEnded({ tcl: 500, last: 'V' })]; };
const shown = [];   // every text the console would show on the sinus tachycardia case, both languages
const say = (what, f) => { for (const lang of LANGS) { const txt = f(LIVE_TEXT[lang], lang); assert.equal(typeof txt, 'string', what); shown.push({ what, lang, txt }); } };
/** A sinus tachycardia heart at rest (500 ms) or after the isoproterenol ramp (350 ms). */
const stHeart = (drug = null) => { const h = createLiveHeart(ST); h.advanceTo(3000); if (drug) { h.setDrug(drug, true); h.advanceTo(15000); } else h.advanceTo(6000); return h; };
/** The rhythm is still sinus tachycardia: the last HRA A's sinus at the case's current cycle. */
const stillSinus = (h, what) => {
  const a = hraA(h, h.now() - 3000, h.now()).slice(-4), cl = h.param('sinusCl');
  assert.ok(a.length >= 4 && a.every((e) => e.origin === 'sinus'), `${what}: sinus P waves`);
  assert.ok(cyclesOf(a.map((e) => e.t)).slice(-2).every((c) => Math.abs(c - cl) <= 5), `${what}: back at the sinus cycle ${cl} (${cyclesOf(a.map((e) => e.t))})`);
};

// ---- Substrates ----
assert.equal(ORIGINS['sn-reentry'], ORIGINS.sinus, 'sinus node reentry: the sinus P and atrial sequence');
assert.ok(LIVE_CASES[ST].sinusCl === 500 && LIVE_CASES[ST].sinusRamp > 0 && !LIVE_CASES[ST].at, 'sinus tachycardia: no trigger');
assert.deepEqual([LIVE_CASES[SNRT].at.cl, LIVE_CASES[SNRT].at.minCl, LIVE_CASES[SNRT].at.triggerCl], [450, 280, 340], 'Tracing 3.1 cycle, teaching window');
assert.equal(liveIntervals, intervalsDirect, 'liveIntervals moved to ep-live-intervals.js and re-exported by the model');
assert.ok(!LIVE_CASES.normal.sinusRamp, 'other cases follow a drug at once');

// ---- CH3-02: gradual onset and offset (Handbook 3.1A). Isoproterenol shortens the sinus cycle beat by beat to 350 ms,
// stopping it lengthens it beat by beat back to 500; a beta-blocker slows it. Other cases switch at once. ----
{
  const h = createLiveHeart(ST); h.advanceTo(5000);
  assert.deepEqual([...new Set(cyclesOf(hraA(h, 1000, 5000).map((e) => e.t)))], [500], 'resting sinus tachycardia 500 ms (120/min)');
  h.setDrug('iso', true); h.advanceTo(16000);
  const on = cyclesOf(hraA(h, 4500, 16000).map((e) => e.t));
  assert.ok(on.every((c, i) => i === 0 || c <= on[i - 1]) && on.at(-1) === Math.round(500 * DRUGS.iso.sinusCl), `iso: shortens step by step to 350 (${on})`);
  assert.ok(on.slice(1).every((c, i) => on[i] - c <= 35) && on.filter((c) => c > 360).length >= 8, 'gradual: at most 35 ms a beat, eight beats or more on the way');
  h.setDrug('iso', false); h.advanceTo(27000);
  const off = cyclesOf(hraA(h, 15800, 27000).map((e) => e.t));
  assert.ok(off.every((c, i) => i === 0 || c >= off[i - 1]) && off.at(-1) === 500 && off.filter((c) => c < 490).length >= 8, `offset gradual too (${off})`);
  const bb = stHeart('betaBlocker');
  assert.equal(liveIntervals(bb.events(bb.now() - 2000, bb.now())).pp, 575, 'beta-blocker slows it');
  const n = createLiveHeart('normal'); n.advanceTo(4000); n.setDrug('iso', true); n.advanceTo(7000);
  assert.equal(liveIntervals(n.events(5500, 7000)).pp, 560, 'normal case: the drug cycle at once, unchanged');
}

// ---- CH3-02, acceptance: on sinus tachycardia (at rest and on isoproterenol) no readout ever says terminated. ----
for (const drug of [null, 'iso']) {
  const tag = drug ?? 'rest';
  // Atrial overdrive from every atrial site (as ep-live-panel.js: TCL - 20, 12 stimuli): suppressed, not terminated.
  for (const site of ['hra', 'cs-prox', 'cs-56', 'cs-dist', 'cti']) {
    const h = stHeart(drug), now = h.now(), ev = h.events(now - 12000, now), acl = atrialCycle(ev, site, now);
    const stims = planOverdrive({ site, start: overdriveStart(ev, now, site, acl, 20), tcl: acl, offset: 20, n: 12 });
    h.stimulate(stims); h.advanceTo(stims.at(-1).t + 5 * acl + 600);
    const e = h.events(now - 6000, h.now()), r = analyzeOverdrive(e, stims);
    assert.ok(r.captured && r.sinus && !r.terminated, `${tag} a-od ${site}: sinus, captured, not terminated ${JSON.stringify(r)}`);
    assert.ok(r.ppi > r.tcl + 150, `${tag} a-od ${site}: the first sinus return late (suppressed): PPI ${r.ppi}, TCL ${r.tcl}`);
    assert.equal(analyzeVaLinking(e, stims), null, `${tag} a-od ${site}: no VA linking test on sinus beats`);
    stillSinus(h, `${tag} a-od ${site}`);
    say(`a-od ${site}`, (t) => `${t.overdrive(r)}. ${t.verdict.sinusSuppressed}`);
  }
  // Ventricular overdrive, paced until the atrium follows (the panel's rule), then two more beats.
  {
    const h = stHeart(drug); let now = h.now(); const ev = h.events(now - 12000, now), tcl = tclBefore(ev, now);
    const stims = planOverdrive({ site: 'rv', start: overdriveStart(ev, now, 'rv', tcl, 30), tcl, offset: 30, n: 30 }), cl = stims[1].t - stims[0].t, from = now - 6000;
    h.stimulate(stims);
    let cut = null, readyAt = Infinity;
    while (now < readyAt) {
      now += 50; h.advanceTo(now);
      if (cut != null) continue;
      if (atriumEntrained(h.events(from, now), stims, now)) cut = now + 2 * cl - 10; else if (now > stims.at(-1).t) cut = Infinity;
      if (cut != null) { h.stopPacing(cut); readyAt = Math.min(cut, stims.at(-1).t) + 4 * tcl + 600; }
    }
    const r = analyzeOverdrive(h.events(from, now), stims.filter((x) => x.t <= cut));
    assert.ok(r.captured && r.entrained && r.sinus && !r.terminated, `${tag} v-od: atria captured retrogradely, sinus back, not terminated ${JSON.stringify(r)}`);
    stillSinus(h, `${tag} v-od`);
    say('v-od', (t) => `${t.overdrive(r)}. ${t.verdict.sinusSuppressed}`);
  }
  // His-refractory PVC: the sinus P waves go on unchanged.
  {
    const h = stHeart(drug), now = h.now(), ev = h.events(now - 12000, now), at = hisPvcTime(ev, now), tcl = tclBefore(ev, now);
    h.stimulate([{ t: at, site: 'rv' }]); h.advanceTo(at + 3 * tcl + 300);
    const r = analyzeHisPvc(h.events(now - 6000, h.now()), at);
    assert.ok(r && r.result === 'unchanged' && !r.terminated, `${tag} His PVC ${JSON.stringify(r)}`);
    say('his-pvc', (t) => t.pvc[r.result](r.delta, r));
  }
  // Adenosine bolus: transient AV block, the sinus P waves go on (kind 'sinus', never 'terminated').
  {
    const h = stHeart(drug), w = h.giveBolus('adenosine', h.now()); h.advanceTo(w.end + 1500);
    const r = readBolus(h.events(w.start - 3000, h.now()), w);
    assert.equal(r.kind, 'sinus', `${tag} adenosine ${JSON.stringify(r)}`);
    assert.ok(r.aBlock >= 10 && r.aBlock > 2 * r.vBlock && r.tcl === h.param('sinusCl'), `${tag} adenosine: P waves through the block`);
    stillSinus(h, `${tag} adenosine`);
    say('bolus', (t) => t.coach.bolusSinus(r));
  }
  // Stimulator trains from every site: S1 x 8 + S2/S3, bursts, a ramp, continuous pacing. Nothing starts; when pacing
  // stops the rhythm is the same sinus tachycardia (the console says so, not "a tachycardia started by pacing").
  const trains = [
    ...['hra', 'cs-prox', 'cs-dist', 'rv'].flatMap((site) => [300, 250, 220].map((s2) => ({ site, s1: 400, n: 8, extras: [s2, s2 - 20] }))),
    ...['hra', 'cs-dist', 'rv'].flatMap((site) => [300, 240, 200].map((s1) => ({ site, s1, n: 12 }))),
    { site: 'hra', s1: 340, n: 15, ramp: 10 }
  ];
  for (const x of trains) {
    const h = stHeart(drug), start = h.now() + 300, train = planTrain({ ...x, start });
    h.stimulate(train); h.advanceTo(train.at(-1).t + 3000);
    stillSinus(h, `${tag} ${JSON.stringify(x)}`);
    assert.equal(analyzeVtPacing(h.events(start - 3000, h.now()), train), null, 'no VT to read');
    assert.ok(!h.status().atActive && !h.status().flutterActive && !h.status().afActive && !h.status().vtActive);
  }
  {
    const h = stHeart(drug); let cont = { site: 'hra', cl: 300, next: h.now() + 300, mode: 'fixed', sensed: -Infinity };
    for (let i = 0; i < 3; i++) { const s = continuousStep(cont, h.events(h.now() - 1500, h.now()), h.now()); cont = s.cont; h.stimulate(s.stims); h.advanceTo(h.now() + 2000); }
    h.stopPacing(); h.advanceTo(h.now() + 3000); stillSinus(h, `${tag} continuous pacing`);
    const rr = liveIntervals(h.events(h.now() - 2500, h.now())).rr;
    say('pacing stopped', (t) => t.stoppedSinus(Math.round(60000 / rr)));
  }
  // Programmed extrastimuli with automatic decrement (atrium and ventricle): no row is a sustained run, nothing induced.
  for (const site of ['hra', 'rv']) {
    const h = stHeart(drug), plans = planProgrammed({ site, s1: 300, n: 8, extras: [280], step: 10, limit: 200, rest: 2 }), rows = [];
    for (const plan of plans) {
      const d = placeDrive(plan, planStart(plan, h.events(h.now() - 4000, h.now()), h.now(), h.param('sinusCl')));
      h.stimulate(d.stims); h.advanceTo(d.end);
      const row = analyzeDrive(h.events(d.stims[0].t - 100, d.end), d); rows.push(row);
      if (driveEnds(row)) break;
    }
    const sum = summarizeProgrammed(rows), notes = notesAfterRun(markJumps(rows), sum, { drugs: h.drugs(), s1: 300, sinusCl: h.param('sinusCl') });
    assert.ok(!rows.some((r) => r.sustained) && sum.induced == null && sum.reason !== 'induced', `${tag} programmed ${site}: nothing induced`);
    assert.ok(!notes.some((n) => /induced/.test(n.key)), `${tag} programmed ${site}: no induction note`);
    h.advanceTo(h.now() + 3000); stillSinus(h, `${tag} programmed ${site}`);
    say(`programmed ${site}`, (t) => `${t.progSum(sum)} ${notes.map((n) => t.coach[n.key](n)).join(' ')}`);
  }
  // Every automated protocol of the console, run to its end in 100 ms slices.
  for (const kind of PROTOCOL_KINDS) {
    const h = stHeart(drug); let now = h.now();
    const node = () => { const n = { attributes: {}, listeners: {}, textContent: '', value: '' }; n.setAttribute = (k, v) => { n.attributes[k] = v; }; n.append = () => {}; n.replaceChildren = () => {}; n.addEventListener = (k, f) => { n.listeners[k] = f; }; return n; };
    const made = [], el = (tag, cls, attrs = {}) => { const n = node(); Object.assign(n.attributes, attrs); made.push(n); return n; };
    const box = createProtocolBox({ createElement: node }, { el, option: () => node(), text: () => LIVE_TEXT.tr, heart: () => h, now: () => now, site: () => 'hra', drugs: () => h.drugs(), wake: () => {} });
    const sel = made.find((n) => 'data-ep-live-protocol' in n.attributes), go = made.find((n) => 'data-ep-live-protocol-run' in n.attributes);
    sel.value = kind; sel.listeners.change(); go.listeners.click();
    while (box.state().running && now < 900000) { now += 100; h.advanceTo(now); box.tick(); if (now % 5000 === 0) h.trim(now - 45000); }
    const st = box.state();
    assert.ok(!st.running && !st.rows.some((r) => r.sustained || r.induced), `${tag} protocol ${kind}: ends, nothing induced`);
    assert.ok(!h.status().atActive && !h.status().vtActive, `${tag} protocol ${kind}: no tachycardia`);
    shown.push({ what: `protocol ${kind}`, lang: 'tr', txt: st.summary });
  }
  // Cardioversion does not end a sinus tachycardia: sinus rhythm at the same cycle afterwards.
  { const h = stHeart(drug); h.cardiovert(h.now()); h.advanceTo(h.now() + 4000); stillSinus(h, `${tag} DC shock`); }
}
// The guided minimum study (Handbook pp. 51-52), both orders: the fast resting rhythm is never read as an induced
// tachycardia, so nothing is "ended by a DC shock".
for (const order of ['v', 'a']) {
  const h = createLiveHeart(ST); let t = 3000; h.advanceTo(t);
  const run = createGuideRun({ heart: h, order });
  while (run.state().status === 'running' && t < 3e6) { t += 100; h.advanceTo(t); run.tick(t); if (t % 5000 === 0) h.trim(t - 45000); }
  const st = run.state();
  assert.equal(st.status, 'done', `guide ${order}: done`);
  assert.equal(st.results.intervals.rhythm, 'sinus');
  for (const lang of LANGS) {
    const page = guideSheet(LIVE_TEXT[lang].guide, stemOf(ST), st);
    for (const l of page.lines) shown.push({ what: `guide ${order} ${l.step}`, lang, txt: l.text });
  }
  assert.ok(!Object.values(st.results).some((x) => x && (x.induced || Object.values(x).some((y) => y?.induced))), `guide ${order}: nothing induced`);
}
// Acceptance: none of these texts says a tachycardia ended, none is a termination verdict, every one is filled.
for (const { what, lang, txt } of shown) {
  assert.ok(txt.length > 10 && !/undefined|NaN|\[object/.test(txt), `${what} ${lang}: filled "${txt}"`);
  assert.doesNotMatch(txt, ENDED[lang], `${what} ${lang}: no "terminated" on sinus tachycardia`);
  for (const end of TERMINATION_TEXTS(lang)) assert.ok(!txt.includes(end), `${what} ${lang}: not the termination verdict`);
}
assert.ok(shown.length > 60, `${shown.length} readouts checked`);
// The termination texts themselves still match ENDED (the guard is not vacuous).
for (const lang of LANGS) assert.ok(TERMINATION_TEXTS(lang).every((x) => ENDED[lang].test(x)), `${lang}: ENDED recognises the termination texts`);

// ---- CH3-01: sinus node reentry (Handbook 3.1C, Tracing 3.1). ----
{
  const induce = (s2) => { const h = createLiveHeart(SNRT); h.stimulate(planTrain({ site: 'hra', start: 1000, s1: 600, n: 8, extras: [s2] })); h.advanceTo(10000); return h; };
  for (const s2 of [350, 270, 250]) assert.ok(!induce(s2).status().atActive, `S2 ${s2}: outside the window, nothing`);
  for (const s2 of [340, 310, 280]) {
    const h = induce(s2), a = hraA(h, 6500, 10000);
    assert.ok(h.status().atActive && a.every((e) => e.origin === 'sn-reentry'), `S2 ${s2}: induced`);
    assert.deepEqual([...new Set(cyclesOf(a.map((e) => e.t)))], [450], `S2 ${s2}: TCL 450 at once (abrupt onset)`);
  }
  // The same atrial sequence and P wave as sinus rhythm: HRA earliest, then His, CS proximal to distal.
  const h = induce(300), seq = (from, origin) => ['hra', 'his-d', 'cs-910', 'cs-12'].map((ch) => { const ev = h.events(from, from + 1500)[ch].find((e) => e.type === 'A' && e.origin === origin); return Math.round(ev.t); });
  const tach = seq(8000, 'sn-reentry'), sinus = seq(0, 'sinus');
  assert.deepEqual(tach.map((x) => x - tach[0]), sinus.map((x) => x - sinus[0]), 'sequence identical to sinus');
  assert.ok(tach[0] < tach[1] && tach[1] < tach[2] && tach[2] < tach[3], 'HRA earliest, CS proximal to distal');
  const pAt = (from, to) => h.events(from, to)['ecg-ii'].filter((e) => e.type === 'P').map((e) => e.amp);
  assert.deepEqual([...new Set([...pAt(0, 1000), ...pAt(8000, 10000)])], [ORIGINS.sinus.pAmp], 'one P wave in sinus and in tachycardia');
  // Tracing 3.1: a burst at 240 ms ends it abruptly; sinus resumes with the same P and sequence. So does one extrastimulus.
  const burst = induce(300); burst.stimulate(planTrain({ site: 'hra', start: 10100, s1: 240, n: 6 })); burst.advanceTo(16000);
  assert.ok(!burst.status().atActive && hraA(burst, 12500, 16000).every((e) => e.origin === 'sinus'), 'burst 240: ended, sinus back');
  const x = induce(300), lastA = hraA(x, 9000, 10000).at(-1).t; x.stimulate([{ t: Math.round(lastA + 450 + 330 - 2 - 450), site: 'hra' }]); x.advanceTo(14000);
  assert.ok(!x.status().atActive, 'an extrastimulus coupled ~330 to the last A ends it');
  // Overdrive at TCL - 20 entrains it (reentry): short PPI - TCL at the HRA, longer distally; not read as sinus.
  const od = (site) => { const k = induce(300), now = k.now(), ev = k.events(now - 12000, now), acl = atrialCycle(ev, site, now); const st = planOverdrive({ site, start: overdriveStart(ev, now, site, acl, 20), tcl: acl, offset: 20, n: 12 }); k.stimulate(st); k.advanceTo(st.at(-1).t + 5 * acl + 600); return { k, r: analyzeOverdrive(k.events(now - 6000, k.now()), st) }; };
  const hra = od('hra'), dist = od('cs-dist');
  assert.ok(hra.r.entrained && !hra.r.terminated && !hra.r.sinus && hra.k.status().atActive && hra.r.ppiTcl <= 20 && dist.r.ppiTcl > hra.r.ppiTcl, `entrained, PPI-TCL ${hra.r.ppiTcl} / ${dist.r.ppiTcl}`);
  assert.equal(interpretSite(hra.r), 'inCircuit');
  // Not AV node dependent (adenosine: A without V) and no RF target removes it; a shock ends it.
  const ad = induce(300), w = ad.giveBolus('adenosine', 10000); ad.advanceTo(w.end + 1500);
  assert.equal(readBolus(ad.events(w.start - 3000, ad.now()), w).kind, 'continues');
  const rf = induce(300); rf.rfStart('la-focus', 10000); rf.advanceTo(15000);
  assert.ok(rf.status().atActive && rf.lesions()[0].effect === null, 'a left atrial lesion leaves it');
  const at = createLiveHeart('at-focal'); at.rfStart('la-focus', 1000); at.advanceTo(6000); assert.equal(at.lesions()[0].effect, 'focus', 'la-focus still removes the focal AT');
  const dc = induce(300); dc.cardiovert(10000); dc.advanceTo(14000); assert.ok(!dc.status().atActive, 'cardioversion ends it');
  // The programmed run reports the induction (coach note 'induced').
  const k = createLiveHeart(SNRT); k.advanceTo(2500); const rows = [];
  for (const plan of planProgrammed({ site: 'hra', s1: 600, n: 8, extras: [400], step: 10, limit: 200, rest: 2 })) {
    const d = placeDrive(plan, planStart(plan, k.events(k.now() - 4000, k.now()), k.now(), 800)); k.stimulate(d.stims); k.advanceTo(d.end);
    const row = analyzeDrive(k.events(d.stims[0].t - 100, d.end), d); rows.push(row); if (driveEnds(row)) break;
  }
  const sum = summarizeProgrammed(rows);
  assert.deepEqual([sum.induced, sum.reason], [340, 'induced'], 'S2 340: induced, the run stops');
  assert.ok(notesAfterRun(markJumps(rows), sum, { s1: 600, sinusCl: 800 }).some((n) => n.key === 'induced'));
}

// ---- Texts: both cases in both languages, the SVT tab card (CH3-03), no em dash. ----
for (const lang of LANGS) {
  const st = LIVE_CASE_TEXT[ST][lang], sn = LIVE_CASE_TEXT[SNRT][lang], hints = (c) => c.hints.join(' ');
  assert.match(st.name, lang === 'tr' ? /Sinüs taşikardisi/ : /Sinus tachycardia/);
  assert.match(sn.name, lang === 'tr' ? /Sinüs nodu reentrisi/ : /Sinus node reentry/);
  assert.match(hints(st), /3\.1A/); assert.match(hints(st), /3\.1B/); assert.match(hints(st), />100/);
  assert.match(hints(st), lang === 'tr' ? /kademeli.*baskılar ama sonlandırmaz.*beta bloker/s : /gradual.*suppresses the sinus node but does not end it.*beta-blocker/s);
  assert.match(hints(sn), lang === 'tr' ? /280-340.*450.*Trase 3\.1.*600.*rastlantısal.*antiaritmik/s : /280-340.*450.*Tracing 3\.1.*600.*incidental.*antiarrhythmic/s);
  assert.match(LIVE_TEXT[lang].verdict.sinusSuppressed, /3\.1A/);
  assert.match(LIVE_TEXT[lang].coach.bolusSinus({ tcl: 500, aBlock: 12, vBlock: 3 }), /12 A, 3 V.*TCL 500/s);
  const card = SVT_DX_TEXT[lang].sinusRegion;
  assert.equal(card.items.length, 4); assert.match(card.title, /3\.1/);
  assert.match(card.items.join(' '), lang === 'tr' ? /yalnız davranıştan.*kademeli.*>100\/dk.*genç kadın.*beta bloker.*modifikasyon.*ani başlar.*ekstrastimulus/s : /only their behaviour.*gradual.*>100\/min.*young women.*beta-blocker.*modification.*abrupt.*extrastimuli/s);
  const all = JSON.stringify([st, sn, card, LIVE_TEXT[lang].verdict.sinusSuppressed, LIVE_TEXT[lang].stoppedSinus(120)]);
  assert.ok(!all.includes(String.fromCharCode(0x2014)), `${lang}: no em dash`);
  assert.ok(!/olağan/.test(all));
}

console.log(`PASS ep-live F51: sinus tachycardia (500 ms, isoproterenol 350 ms reached beat by beat, offset gradual, beta-blocker 575) never terminated: atrial overdrive from 5 sites and V overdrive suppress it (late first return, sinus back), His PVC unchanged, adenosine AV block with P waves on, ${PROTOCOL_KINDS.length} protocols, programmed runs, bursts, a ramp, continuous pacing, a DC shock and the guided study in both orders induce and end nothing (${shown.length} readouts, no "terminated"); sinus node reentry induced by S2 280-340 at TCL 450 with the sinus P and sequence, ended by a 240 ms burst or an extrastimulus, entrained (PPI-TCL short at the HRA), AV node independent, no RF target; SVT tab card of the three sinus region tachycardias (Handbook 3.1A-C)`);
