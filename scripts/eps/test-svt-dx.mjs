// SVT algorithm tab (src/eps/svt-dx-model.js, svt-dx-panel.js): each finding
// of the lecture series closes the doors it should and no others.
import assert from 'node:assert/strict';
import { MECHANISMS, LISTED, OUTSIDE, GROUPS, evaluate, groupEnabled, optionIds } from '../../src/eps/svt-dx-model.js';
import { EP_CLIP_TEXT } from '../../src/eps/ep-case-text.js';
import { SVT_DX_TEXT } from '../../src/eps/svt-dx-text.js';
import { createSvtDxPanel } from '../../src/eps/svt-dx-panel.js';
import { SVT_EXAMPLES as SVT_ONLY_EXAMPLES, STD_EPS_EXAMPLES, svtExampleRecording } from '../../src/eps/svt-dx-recordings.js';
// Every worked strip: the SVT list and the Temel EPS tab share one recording catalog.
const SVT_EXAMPLES = [...SVT_ONLY_EXAMPLES, ...STD_EPS_EXAMPLES];
import { AVRT_LOCALIZATIONS } from '../../src/eps/svt-avrt-localizations.js';
import { EP_CASES, measure, resolveRef, epRecording, epClips } from '../../src/eps/ep-cases.js';
import { DX_DEFS, LAST_EVENT_CALIPER } from '../../src/eps/ep-cases-dx.js';
import { selectableChannels } from '../../src/eps/ep-egm.js';
import { buildLadder, inferLadderEvents } from '../../src/eps/ep-ladder.js';
import { stripLinks } from '../../src/eps/ep-strip-links.js';
import { createLiveHeart, planTrain, LIVE_CASES } from '../../src/eps/ep-live-model.js';
import { LIVE_CASE_TEXT } from '../../src/eps/ep-live-text.js';

for (const [id, tr, en] of SVT_EXAMPLES) {
  const recording = svtExampleRecording(id);
  assert.ok(recording && tr && en, `example ${id} exists and is bilingual`);
  const channels = selectableChannels(recording);
  for (const [ch, events] of Object.entries(recording.events)) {
    if (events.length) assert.ok(channels.includes(ch), `${id} displays ${ch}`);
  }
  const mechanism = recording.mechanism || EP_CASES.find((c) => c.id === recording.caseId)?.mechanism;
  const ladder = buildLadder(inferLadderEvents(recording.events, { mechanism }), { until: recording.windowMs });
  assert.ok(ladder.atria.length && ladder.ventricles.length && ladder.links.length, `${id} has a conduction ladder`);
  const links = stripLinks(recording.events, ladder);
  assert.ok(links.groups.length && links.conduction.length, `${id} links ladder to signals`);
}
for (const site of AVRT_LOCALIZATIONS) {
  const r = svtExampleRecording(site.id);
  const atria = Object.entries(r.events).flatMap(([ch, events]) => events.filter((e) => e.type === 'A').map((e) => ({ ch, t: e.t })));
  const earliest = [...atria].sort((a, b) => a.t - b.t)[0];
  assert.equal(earliest.ch, 'abl-d', `${site.id} local mapping A is earliest`);
  const diagnostic = atria.filter((e) => e.ch !== 'abl-d').sort((a, b) => a.t - b.t)[0];
  assert.equal(diagnostic.ch, site.earliest, `${site.id} diagnostic catheter sequence`);
  assert.equal(measure(r, r.calipers[0]), 400);
  assert.equal(measure(r, r.calipers[2]), 85);
  for (const events of Object.values(r.events)) for (const e of events) assert.ok(e.t >= 0 && e.t <= r.windowMs);
  const ladder = buildLadder(inferLadderEvents(r.events, { mechanism: r.mechanism }), { until: r.windowMs });
  assert.equal(ladder.atria.length, 4, `${site.id} one atrial activation per cycle`);
  assert.ok(ladder.links.some((l) => l.kind === 'ap-retro'), `${site.id} accessory pathway return`);
}

const left = (selection) => evaluate(selection).remaining.sort();
const status = (selection, id) => evaluate(selection).mechanisms.find((m) => m.id === id).status;

// Nothing picked: everything is open.
assert.deepEqual(left({}), [...LISTED].sort());
assert.equal(evaluate({}).conflict, false);

// The five excluding and diagnosing EP findings.
assert.deepEqual(left({ activation: 'superiorInferior' }), ['at', 'flutter', 'sinusTach', 'snrt'].sort(), 'superior to inferior: excludes AVNRT and AVRT');
assert.ok(!left({ av: 'aMoreV' }).includes('avrt') && !left({ av: 'aMoreV' }).includes('avrtSlow'), 'A > V excludes AVRT');
assert.ok(left({ av: 'aMoreV' }).includes('avnrtTyp'), 'blocked AVNRT stays possible');
assert.deepEqual(left({ aaPr: 'aaConstRpVariable' }), ['at', 'flutter', 'jet', 'sinusTach', 'snrt'].sort(), 'AA constant with variable RP: excludes AVNRT and AVRT, a junctional focus survives dissociated atria');
assert.deepEqual(left({ bbb: 'vaPlus30' }), ['avrt', 'avrtSlow'], 'VA +30 ms with bundle branch block: accessory pathway');
assert.equal(status({ bbb: 'vaPlus30' }, 'avrt'), 'favored');
assert.deepEqual(left({ bbb: 'noChange' }), [...LISTED].sort(), 'no change excludes nothing');
// Handbook 6.5 (WP28): a slight VA rise (< 35 ms) still proves the bundle and a pathway in the circuit
// (septal classically, but the handbook's left lateral LBBB example rose by 20 ms only).
assert.deepEqual(optionIds('bbb'), ['vaPlus30', 'vaSlight', 'noChange']);
assert.deepEqual(left({ bbb: 'vaSlight' }), ['avrt', 'avrtSlow'], 'slight VA rise with bundle branch block: pathway in the circuit');
assert.equal(status({ bbb: 'vaSlight' }, 'avrt'), 'favored');
for (const lang of ['tr', 'en']) {
  const o = SVT_DX_TEXT[lang].groups.bbb.options;
  assert.match(o.vaSlight.why, /anteroseptal/);
  assert.match(o.vaSlight.why, /20 ms/, `${lang}: the handbook's 20 ms left lateral example`);
  assert.match(o.vaPlus30.why, /50 ms/, `${lang}: the handbook's 50 ms next to Kerr's 35 ms`);
  assert.match(o.vaPlus30.why, lang === 'tr' ? /QRS başlangıcından/ : /QRS onset/, `${lang}: measure from the QRS onset`);
  assert.match(o.vaPlus30.why, /AH/, `${lang}: AH compensation`);
  assert.match(SVT_DX_TEXT[lang].groups.av.options.aMoreV.why, /6\.4C/, `${lang}: 2:1 block below the node cites the handbook`);
}
assert.ok(!left({ ending: 'nonPrematureA' }).includes('at'), 'ending with a non-premature A excludes AT');
assert.ok(left({ ending: 'nonPrematureA' }).includes('avrt'));
assert.deepEqual(left({ ending: 'qrs' }), [...LISTED].sort(), 'ending with a QRS separates nothing');

// RP against PR.
const short = left({ rp: 'short' }), long = left({ rp: 'long' });
assert.deepEqual(short, ['at', 'avnrtTyp', 'avrt', 'flutter', 'jet', 'sinusTach', 'snrt'].sort());
assert.deepEqual(long, ['at', 'avnrtAtyp', 'avrtSlow', 'flutter', 'jet', 'sinusTach', 'snrt'].sort());
assert.ok(!short.includes('avnrtAtyp') && !long.includes('avnrtTyp'));

// VA interval.
assert.ok(!left({ va: 'lt70' }).includes('avrt') && !left({ va: 'lt70' }).includes('avnrtAtyp'));
assert.ok(left({ va: 'lt70' }).includes('avnrtTyp') && left({ va: 'lt70' }).includes('at'));
assert.ok(!left({ va: 'gt70' }).includes('avnrtTyp') && left({ va: 'gt70' }).includes('avrt'));

// Carotid massage or adenosine.
assert.deepEqual(left({ adeno: 'terminatesP' }), ['avnrtAtyp', 'avnrtTyp', 'avrt', 'avrtSlow', 'jet'].sort(), 'ending with a P excludes atrial rhythms');
assert.deepEqual(left({ adeno: 'terminatesQRS' }), [...LISTED].sort());
assert.ok(!left({ adeno: 'blockPersists' }).includes('avrt'));
const waves = GROUPS.find((g) => g.id === 'waves');
assert.equal(groupEnabled(waves, {}), false, 'waves wait for a persisting block');
assert.deepEqual(left({ waves: 'sawtooth' }), [...LISTED].sort(), 'a locked group is ignored');
assert.deepEqual(left({ adeno: 'blockPersists', waves: 'sawtooth' }), ['flutter'], 'saw-tooth: flutter');
// Handbook ch. 3: an isoelectric baseline does not exclude a macroreentrant AT (atypical flutter).
assert.ok(left({ adeno: 'blockPersists', waves: 'isoelectric' }).includes('flutter'), 'isoelectric baseline: flutter not excluded');
assert.ok(!left({ adeno: 'blockPersists', waves: 'isoelectric' }).includes('avrt'), 'isoelectric P waves with persisting block: AVRT excluded');
assert.equal(status({ adeno: 'blockPersists', waves: 'isoelectric' }, 'at'), 'favored');
assert.equal(status({ adeno: 'blockPersists', waves: 'isoelectric' }, 'flutter'), 'possible');
for (const lang of ['tr', 'en']) assert.match(JSON.stringify(SVT_DX_TEXT[lang].groups.waves), /makroreentran AT|macroreentrant AT/i, `${lang}: isoelectric note keeps macroreentry open`);
// Handbook ch. 6: V > A carries the dissociation rule; no "usual" upper common pathway block.
for (const lang of ['tr', 'en']) {
  const text = JSON.stringify(SVT_DX_TEXT[lang]);
  assert.ok(!/olağan|typical AVNRT mechanism is block/.test(text), `${lang}: no "usual" upper common pathway block`);
  assert.match(text, /ne AVNRT ne AVRT|neither AVNRT nor AVRT/, `${lang}: dissociation rule`);
}

// Handbook ch. 9 (Fig 9c): eccentric narrow leaves only AT and AVRT; concentric keeps AVNRT and septal AVRT;
// sinus tachycardia is a candidate (HRA first, high to low).
assert.deepEqual(left({ activation: 'eccentric' }), ['at', 'avrt', 'avrtSlow'], 'eccentric: only AT and AVRT');
assert.deepEqual(left({ activation: 'concentric' }), ['at', 'avnrtAtyp', 'avnrtTyp', 'avrt', 'avrtSlow', 'jet'], 'concentric: AT, AVNRT, septal AVRT, junctional tachycardia');
assert.ok(left({ activation: 'superiorInferior' }).includes('sinusTach'), 'sinus tachycardia stays with high-to-low activation');
assert.ok(LISTED.includes('sinusTach') && !LISTED.includes('fascVt'));
// Handbook ch. 9 (p. 234-235): fascicular VT is outside the list until the His finding brings it in.
assert.equal(status({}, 'fascVt'), 'outside');
assert.ok(!left({}).includes('fascVt'));
assert.deepEqual(left({ his: 'hvShort' }), ['fascVt'], 'His absent / short HV: fascicular VT, the SVT list closes');
assert.equal(status({ his: 'hvShort' }, 'fascVt'), 'favored');
assert.equal(evaluate({ his: 'hvShort' }).single, 'fascVt');
assert.deepEqual(left({ his: 'hvSinus' }), [...LISTED].sort());
// Handbook ch. 6: A > V keeps AVNRT with block below the node (H without V).
for (const lang of ['tr', 'en']) {
  assert.match(SVT_DX_TEXT[lang].groups.av.options.aMoreV.why, lang === 'tr' ? /V yoktur/ : /has no V/);
  assert.match(SVT_DX_TEXT[lang].nomenclature, /250-500 ms/);
  assert.match(SVT_DX_TEXT[lang].nomenclature, /220 ms/);
  assert.match(JSON.stringify(EP_CLIP_TEXT), lang === 'tr' ? /dar QRS ayırıcı tanısına/ : /narrow QRS differential/);
}

// Handbook 6.4C-E and ch. 9 (p. 234-235), phase F26: junctional ectopic tachycardia is the fourth narrow QRS
// mechanism. V > A brings JET forward without a conflict; AVNRT with upper common pathway block stays
// possible (extremely rare), never favored; AVRT and the atrial rhythms go.
assert.ok(LISTED.includes('jet') && !OUTSIDE.includes('jet'));
{
  const v = evaluate({ av: 'vMoreA' });
  assert.equal(v.conflict, false, 'V > A: no conflict');
  assert.equal(status({ av: 'vMoreA' }, 'jet'), 'favored', 'V > A: JET favored');
  assert.deepEqual(v.mechanisms.filter((m) => m.status === 'favored').map((m) => m.id), ['jet'], 'JET is the only favored mechanism');
  assert.equal(status({ av: 'vMoreA' }, 'avnrtTyp'), 'possible', 'AVNRT with upper common pathway block: possible, not favored');
  assert.deepEqual(left({ av: 'vMoreA' }), ['avnrtAtyp', 'avnrtTyp', 'jet']);
  assert.equal(evaluate({ av: 'vMoreA', activation: 'concentric', his: 'hvSinus', aaPr: 'aaConstRpVariable' }).single, 'jet', 'V > A, concentric, normal HV, dissociated atria: JET alone');
}
assert.equal(status({ av: 'aMoreV' }, 'jet'), 'possible', 'A > V: JET stays open (Figure 9c gives it no AV dissociation footnote; needs block below the focus)');
for (const lang of ['tr', 'en']) assert.match(SVT_DX_TEXT[lang].groups.av.options.aMoreV.why, /9c/, `${lang}: A > V cites Figure 9c for JET`);
for (const sel of [{ activation: 'superiorInferior' }, { activation: 'eccentric' }, { bbb: 'vaPlus30' }, { bbb: 'vaSlight' }, { pwave: 'sinusLike' }, { onset: 'noAhJump' }, { his: 'hvShort' }]) {
  assert.ok(!left(sel).includes('jet'), `${JSON.stringify(sel)} excludes JET`);
}
for (const lang of ['tr', 'en']) {
  const t = SVT_DX_TEXT[lang];
  const why = t.groups.av.options.vMoreA.why;
  assert.match(why, /JET/);
  assert.match(why, /6\.4E/, `${lang}: V > A cites the JET section`);
  assert.match(why, /6\.4C/, `${lang}: V > A cites the dissociation rule`);
  assert.match(why, lang === 'tr' ? /çok nadirdir/ : /extremely rare/, `${lang}: AVNRT with dissociated atria is extremely rare`);
  assert.match(t.mechanisms.jet.note, lang === 'tr' ? /junctional ritim/ : /junctional rhythm/, `${lang}: JET note points to the RF junctional clip`);
  assert.ok(EP_CLIP_TEXT['junctional-rf'][lang].title.length && t.mechanisms.jet.note.includes(EP_CLIP_TEXT['junctional-rf'][lang].title), `${lang}: the pointer names the RF clip title`);
  assert.match(t.noReasons, lang === 'tr' ? /dokuz/ : /nine/);
}
assert.equal(LISTED.length, 9);

// Live JET substrate (ep-live-substrates.js 'jet'): an automatic His-region focus with a fixed H-H that
// neither atrial nor ventricular pacing resets; intermittent retrograde A with sinus beats between (V > A).
{
  const hisH = (h, a, b) => h.events(a, b)['his-d'].filter((e) => e.type === 'H' && !e.retro).map((e) => e.t);
  const run = (setup = () => {}, until = 9000) => { const h = createLiveHeart('jet'); setup(h); h.advanceTo(until); return h; };
  const base = run();
  const cl = LIVE_CASES.jet.jet.cl;
  const H = hisH(base, 2000, 9000);
  assert.ok(H.length >= 15 && H.every((t, i) => !i || Math.abs(t - H[i - 1] - cl) < 1e-6), 'H-H fixed at the focus cycle');
  const ev = base.events(2000, 9000);
  const atria = ev['his-d'].filter((e) => e.type === 'A');
  const vs = ev.rv.filter((e) => e.type === 'V');
  assert.ok(vs.length > atria.length + 3, 'V > A');
  assert.ok(atria.some((e) => e.origin === 'avn-fast') && atria.some((e) => e.origin === 'sinus'), 'intermittent retrograde A with sinus beats between: VA dissociation');
  const beats = base.beats().filter((b) => b.v > 2000);
  assert.ok(beats.every((b) => b.origin === 'his' && b.h != null && Math.round(b.v - b.h) === LIVE_CASES.jet.hv && b.aJunction == null), 'narrow QRS, H before every V with a normal HV, no AH');
  const aa = atria.map((e) => e.t).map((t, i, a) => (i ? Math.round(t - a[i - 1]) : null)).slice(1);
  assert.ok(new Set(aa).size > 1, 'A-A irregular while H-H is fixed: H independent of the A');
  // Atrial pacing captures the atria and leaves the H rhythm alone; ventricular pacing does not reset the focus.
  for (const site of ['hra', 'rv']) {
    const paced = run((h) => h.stimulate(planTrain({ site, start: 3010, s1: 300, n: 8 })));
    assert.deepEqual(hisH(paced, 6000, 9000), hisH(base, 6000, 9000), `${site} pacing: the focus keeps its phase`);
    if (site === 'hra') {
      assert.deepEqual(hisH(paced, 3000, 6000), hisH(base, 3000, 6000), 'HRA pacing: H-H unchanged during pacing');
      assert.ok(paced.events(3000, 5500).hra.filter((e) => e.type === 'A').length >= 8, 'HRA pacing captures the atria');
    }
  }
  // Catecholamine sensitive: isoproterenol speeds the focus.
  const iso = run((h) => h.setDrug('iso', true));
  const Hi = hisH(iso, 3000, 9000);
  assert.ok(Hi[1] - Hi[0] < cl - 30 && Hi.every((t, i) => !i || Math.abs(t - Hi[i - 1] - (Hi[1] - Hi[0])) < 1e-6), 'isoproterenol: faster, still fixed H-H');
  // Adenosine: nodal block removes the retrograde A only; the tachycardia goes on.
  const ad = run((h) => { h.advanceTo(3000); h.giveBolus('adenosine', 3000); }, 14000);
  const b = ad.bolus();
  const inBlock = ad.events(b.from, b.to);
  assert.ok(inBlock['his-d'].filter((e) => e.type === 'H').length >= 10 && !inBlock['his-d'].some((e) => e.type === 'A' && e.origin === 'avn-fast'), 'adenosine: VA block, JET continues');
  assert.equal(ad.status().jet, true);
  for (const lang of ['tr', 'en']) {
    const t = LIVE_CASE_TEXT.jet[lang];
    assert.ok(t.name.includes('JET') && t.hints.some((x) => /6\.4E/.test(x)) && t.hints.some((x) => /6\.4C/.test(x)), `${lang}: live JET text cites the handbook`);
  }
}

// P wave morphology.
assert.ok(!left({ pwave: 'negInferior' }).includes('snrt'), 'negative inferior P excludes SNRT');
assert.equal(status({ pwave: 'differs' }, 'at'), 'favored');
assert.equal(status({ pwave: 'sinusLike' }, 'snrt'), 'favored');
assert.ok(!left({ pwave: 'sinusLike' }).includes('avnrtTyp'));

// Conflicting findings leave nothing, and say so.
const conflict = evaluate({ activation: 'superiorInferior', bbb: 'vaPlus30' });
assert.equal(conflict.conflict, true);
assert.deepEqual(conflict.remaining, []);
assert.deepEqual(evaluate({ activation: 'superiorInferior', pwave: 'differs', adeno: 'blockPersists', waves: 'isoelectric' }).remaining.sort(), ['at', 'flutter'], 'AT favored, macroreentry still open');

// Handbook 6.1 (WP26): the onset group. A critical AH jump favors typical AVNRT and a beat blocking in the
// pathway favors AVRT, neither excluding anything; onset without obvious AH prolongation and with a first P'
// unlike the sinus P makes AVNRT and AVRT very unlikely and brings AT forward.
assert.deepEqual(optionIds('onset'), ['ahJump', 'apBlock', 'noAhJump']);
assert.equal(GROUPS.find((g) => g.id === 'onset').step, 'ep');
assert.deepEqual(left({ onset: 'ahJump' }), [...LISTED].sort(), 'AH jump excludes nothing');
assert.equal(status({ onset: 'ahJump' }, 'avnrtTyp'), 'favored');
assert.deepEqual(left({ onset: 'apBlock' }), [...LISTED].sort(), 'block in the pathway excludes nothing');
assert.equal(status({ onset: 'apBlock' }, 'avrt'), 'favored');
assert.deepEqual(left({ onset: 'noAhJump' }), ['at', 'flutter'], 'no AH prolongation, different first P\': AVNRT, AVRT and sinus mechanisms go');
assert.equal(status({ onset: 'noAhJump' }, 'at'), 'favored');
assert.equal(evaluate({ onset: 'noAhJump', ending: 'nonPrematureA' }).conflict, true, 'AT onset and an A-last ending contradict');
for (const lang of ['tr', 'en']) {
  const g = SVT_DX_TEXT[lang].groups;
  assert.match(g.onset.options.noAhJump.why, /6\.1C/);
  assert.match(g.onset.options.ahJump.why, /6\.1A/);
  // Handbook 6.2: the consistency nuance and the uncommon V-last modes.
  assert.match(g.ending.options.nonPrematureA.why, lang === 'tr' ? /neredeyse dışlar/ : /virtually rules it out/);
  assert.match(g.ending.options.qrs.why, /6\.2C/);
}

// Onset and termination strips (ep-cases-dx.js): each names its svt-dx finding, the evidence quotes that
// finding's label word for word, the finding keeps the case's mechanism, and the last-event caliper ends on
// the last visible His-channel event before sinus rhythm resumes.
const CASE_MECHANISM = { 'focal-at': 'at', 'avnrt-typical': 'avnrtTyp', 'ap-left-manifest': 'avrt', 'ap-left-lateral': 'avrt' };
const STRIP_BANNED = /AVNRT|AVRT|atriyal taşikardi|atrial tachycardia|aksesuar|accessory|pathway|yavaş yol|hızlı yol|preeksit|pre-excit|WPW|fokal|focal/i;
const F21 = ['at-onset', 'avnrt-term-a', 'ap-lm-term-a', 'at-term-v', 'ap-ll-term-v'];
// Bundle branch block pair and AVNRT with 2:1 block below the node (Handbook 6.4C-6.5, phase F23).
const F23 = ['avrt-lbbb', 'avrt-rbbb', 'avnrt-2to1'];
assert.deepEqual(DX_DEFS.filter((d) => d.svtDx).map((d) => d.id), [...F21, ...F23]);
// Every handbook strip carries a short clip-row label (ep-panel.js) that keeps diagnosis strips neutral.
for (const { id } of DX_DEFS) for (const lang of ['tr', 'en']) assert.ok(EP_CLIP_TEXT[id][lang].btn && !STRIP_BANNED.test(EP_CLIP_TEXT[id][lang].btn) && !/ekstrasistol|extrasystole/i.test(EP_CLIP_TEXT[id][lang].btn), `${id} ${lang}: neutral button label`);
for (const id of [...F21, ...F23]) {
  const r = epRecording(id);
  assert.ok(r && r.section === 'diagnosis' && epClips(r.caseId, 'diagnosis').includes(id), `${id} in its case diagnosis`);
  const [[group, option]] = Object.entries(r.svtDx);
  const verdict = evaluate(r.svtDx);
  assert.ok(verdict.remaining.includes(CASE_MECHANISM[r.caseId]), `${id}: ${group}:${option} keeps ${CASE_MECHANISM[r.caseId]}`);
  for (const lang of ['tr', 'en']) {
    const text = EP_CLIP_TEXT[id][lang];
    assert.ok(text.evidence.includes(`"${SVT_DX_TEXT[lang].groups[group].options[option].label}"`), `${id} ${lang}: evidence quotes the svt-dx label`);
    assert.ok(text.evidence.includes(SVT_DX_TEXT[lang].groups[group].title.replace(/ \((EFÇ|EP study)\)$/, '')), `${id} ${lang}: evidence names the svt-dx group`);
    assert.ok(!STRIP_BANNED.test(text.neutral) && !/\bAT\b/.test(text.neutral), `${id} ${lang}: neutral text hides the mechanism`);
    assert.match(text.evidence, F23.includes(id) ? /6\.[45][A-C]/ : /6\.[12][A-D]/, `${id} ${lang}: cites the handbook section`);
  }
  const ladder = buildLadder(inferLadderEvents(r.events, { mechanism: EP_CASES.find((c) => c.id === r.caseId).mechanism }), { until: r.windowMs });
  assert.equal(ladder.ventricles.length, r.events['his-d'].filter((e) => e.type === 'V').length, `${id}: ladder draws every ventricle`);
  if (!r.lastEvent) continue;
  // Last-event caliper: the last A or V on the His channel before the sinus P is the declared event.
  const sinusAt = r.markers.find((m) => m.label.en === 'sinus').t;
  const his = r.events['his-d'].filter((e) => ['A', 'V'].includes(e.type) && e.t < sinusAt);
  const last = his.at(-1);
  assert.equal(last.type, r.lastEvent, `${id}: last visible event ${last.type}`);
  const caliper = r.calipers.find((c) => c.label === LAST_EVENT_CALIPER[r.lastEvent]);
  assert.ok(caliper && caliper.b.ch === 'his-d', `${id}: last-event caliper on the His channel`);
  assert.equal(resolveRef(r, caliper.b), last, `${id}: caliper ends on the last event`);
  assert.ok(measure(r, caliper) > 0, `${id}: caliper runs forward to the last event`);
  // Nothing of the tachycardia after it on any channel: no near-field A or V between it and the sinus P.
  const after = Object.values(r.events).flat().filter((e) => ['A', 'V', 'H'].includes(e.type) && !e.far && e.t > last.t + 50 && e.t < sinusAt);
  assert.deepEqual(after, [], `${id}: the tachycardia stops at the last event`);
  assert.equal(r.svtDx.ending, r.lastEvent === 'A' ? 'nonPrematureA' : 'qrs', `${id}: ending finding matches the last event`);
  for (const lang of ['tr', 'en']) assert.ok(EP_CLIP_TEXT[id][lang].evidence.includes(LAST_EVENT_CALIPER[r.lastEvent]), `${id} ${lang}: evidence names the caliper`);
}
// Handbook 6.1C: the AT onset AH increase is trivial and the first P' sequence differs from sinus.
{
  const r = epRecording('at-onset');
  const m = Object.fromEntries(r.calipers.map((c) => [c.label, measure(r, c)]));
  assert.ok(m["AH (P')"] - m['AH (P)'] > 0 && m["AH (P')"] - m['AH (P)'] <= 10, 'AH rises by 10 ms at most');
  assert.notEqual(m["HRA-CS 9-10 (P')"], m['HRA-CS 9-10 (P)'], 'atrial sequence changes with the first P\'');
  const p = r.events['ecg-ii'].filter((e) => e.type === 'P');
  assert.notEqual(p[1].amp, p[2].amp, 'first P\' differs from the sinus P');
}
// Every A-last and V-last mode of the handbook: AVNRT and AVRT with A last, AT and AVRT with V last.
assert.deepEqual(F21.slice(1).map((id) => [epRecording(id).caseId, epRecording(id).lastEvent]),
  [['avnrt-typical', 'A'], ['ap-left-manifest', 'A'], ['focal-at', 'V'], ['ap-left-lateral', 'V']]);
{
  const r = epRecording('ap-lm-term-a');
  const sinusAt = r.markers[0].t;
  assert.ok(r.events['ecg-ii'].some((e) => e.type === 'delta' && e.t > sinusAt), 'the sinus beat after AVRT is pre-excited');
}

// Every group and option is described in both languages, and no em dash.
for (const lang of ['tr', 'en']) {
  const t = SVT_DX_TEXT[lang];
  for (const id of MECHANISMS) assert.ok(t.mechanisms[id]?.name && t.mechanisms[id]?.note, `${lang} mechanism ${id}`);
  for (const group of GROUPS) {
    const g = t.groups[group.id];
    assert.ok(g?.title && g?.hint, `${lang} group ${group.id}`);
    for (const option of optionIds(group.id)) assert.ok(g.options[option]?.label && g.options[option]?.why, `${lang} ${group.id}:${option}`);
    assert.ok(t.steps[group.step], `${lang} step ${group.step}`);
  }
  assert.ok(!JSON.stringify(t).includes(String.fromCharCode(0x2014)), 'no em dash');
}

// Panel on a minimal DOM.
class Node {
  constructor(tag) { this.tag = tag; this.children = []; this.attributes = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.hidden = false; }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  append(...kids) { this.children.push(...kids); }
  appendChild(k) { this.children.push(k); return k; }
  replaceChildren(...kids) { this.children = [...kids]; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
}
const doc = { createElement: (tag) => new Node(tag), createElementNS: (ns, tag) => new Node(tag) };
const walk = (n, out = []) => { out.push(n); n.children.forEach((c) => walk(c, out)); return out; };
const panel = createSvtDxPanel(doc, { getLang: () => 'tr' });
panel.setActive(true);
const nodes = () => walk(panel.element);
const button = (key) => nodes().find((n) => n.attributes['data-svt-option'] === key);
assert.equal(panel.element.hidden, false);
assert.equal(nodes().filter((n) => n.attributes['data-svt-mechanism']).length, MECHANISMS.length, 'one row per mechanism');
button('av:aMoreV').listeners.click();
assert.equal(nodes().find((n) => n.attributes['data-svt-mechanism'] === 'avrt').attributes['data-status'], 'excluded');
assert.equal(button('av:aMoreV').attributes['aria-pressed'], 'true');
button('av:aMoreV').listeners.click();
assert.equal(nodes().find((n) => n.attributes['data-svt-mechanism'] === 'avrt').attributes['data-status'], 'possible', 'a second click clears the finding');
button('adeno:blockPersists').listeners.click();
button('waves:sawtooth').listeners.click();
assert.match(nodes().find((n) => n.attributes['data-svt-verdict'] !== undefined).textContent, /Atriyal flutter/, 'single candidate named');
nodes().find((n) => n.attributes['data-svt-reset'] !== undefined).listeners.click();
assert.deepEqual(panel.getState().selection, {});
const calBtn = nodes().find((n) => n.attributes['data-svt-caliper'] !== undefined);
const inspectNode = nodes().find((n) => n.attributes['data-svt-inspect'] !== undefined);
assert.equal(calBtn.attributes['aria-pressed'], 'false');
assert.match(inspectNode.textContent, /şeride tıklayın/);
calBtn.listeners.click();
assert.equal(calBtn.attributes['aria-pressed'], 'true');
assert.match(inspectNode.textContent, /Kaliper: ilk çizgi/);
calBtn.listeners.click();
assert.equal(calBtn.attributes['aria-pressed'], 'false');
panel.setActive(false);
assert.equal(panel.element.hidden, true);
console.log('PASS svt-dx: model rules, JET with V > A and the live JET substrate, onset group, slight VA rise with bundle branch block, onset and termination strips with last-event calipers, bundle branch block and 2:1 strips, text coverage, panel, worked-recording calipers and inspect');

// Temel EPS strips live in their own tab (#/stdeps); the maneuvers are links to the Maneuvers tab, the wide QRS
// strips sit in the wide QRS tab and the AP ablation strips in the Treatment tab's AP panel.
{
  const { STD_EPS_EXAMPLE_GROUPS, SVT_EXAMPLE_GROUPS, WCT_EXAMPLE_GROUPS } = await import('../../src/eps/svt-dx-recordings.js');
  const { epRecording } = await import('../../src/eps/ep-cases.js');
  const { AP_ABLATION_EXAMPLES } = await import('../../src/eps/ap-ablation-recordings.js');
  const svtIds = SVT_ONLY_EXAMPLES.map(([id]) => id);
  assert.ok(!SVT_EXAMPLE_GROUPS.some((g) => g.en === 'Standard EPS and Conduction Blocks'), 'no standard EPS group in the SVT list');
  assert.deepEqual(STD_EPS_EXAMPLE_GROUPS.flatMap((g) => g.items.map(([id]) => id)),
    ['eps-baseline', 'eps-snrt', 'eps-sact', 'eps-block-intranodal', 'eps-block-intrahis', 'eps-block-infrahis', 'eps-gap-lbb']);
  assert.ok(STD_EPS_EXAMPLES.every(([id]) => !svtIds.includes(id)), 'no strip in both lists');
  // One Maneuvers heading (the menu section); the SVT list files maneuver strips under the mechanism they test.
  assert.ok(!SVT_EXAMPLE_GROUPS.some((g) => g.en === 'Maneuvers'), 'no second Maneuvers heading in the SVT list');
  const svtItems = SVT_EXAMPLE_GROUPS.flatMap((g) => g.items.map(([id]) => id));
  assert.ok(svtItems.every((id) => epRecording(id)?.section !== 'maneuver'), 'no Maneuvers clip repeated in the SVT list');
  for (const id of ['eps-ppi', 'eps-cppi']) assert.ok(!svtItems.includes(id), `${id} not in the SVT list`);
  const linkOf = (id) => SVT_EXAMPLE_GROUPS.find((g) => g.links.some(([x]) => x === id))?.en;
  assert.deepEqual(['avnrt-typ-hispvc', 'avnrt-typ-vop', 'ap-ll-hispvc', 'ap-ips-cppi', 'at-vop', 'ap-lm-uni-site1'].map(linkOf),
    ['AVNRT', 'AVNRT', 'AVRT', 'AVRT', 'Atrial tachycardia and flutter', 'Accessory pathway ablation']);
  for (const g of [...SVT_EXAMPLE_GROUPS, ...WCT_EXAMPLE_GROUPS]) for (const [id] of g.links) assert.ok(epRecording(id), `${id}: link to a lesson clip`);
  assert.ok(!SVT_EXAMPLE_GROUPS.some((g) => g.en === 'Wide QRS and Scar VT'), 'wide QRS strips in their own tab');
  assert.deepEqual(WCT_EXAMPLE_GROUPS.map((g) => g.en), ['Wide QRS and Scar VT']);
  assert.ok(AP_ABLATION_EXAMPLES.every(([id]) => !svtItems.includes(id)), 'AP ablation strips only in the Treatment tab');
}
