// Electrophysiological anatomy case catalog
// (research/ELEKTROFIZYOLOJIK_ANATOMI_GELISTIRME_RAPORU.md): mechanism, zone
// and conduction as separate axes, calipers measured from the events, the
// corrected VA block wording, maneuver validity states, the CS ostium
// comparison, and the neutral diagnosis texts that hide their own mechanism.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  EP_CHANNELS, EP_SECTIONS, EP_CASES, EP_RECORDING_IDS, CS_OSTIUM_COMPARISON, AVNRT_VARIANTS,
  MANEUVER_RESULTS, epRecording, epClips, measure, resolveRef
} from '../../src/eps/ep-cases.js';
import { activationSequence, earliestChannels } from '../../src/eps/ep-activation-map.js';
import { EP_TEXT, EP_CASE_TEXT, EP_CLIP_TEXT, EP_MANEUVERS, EP_ZONE_TEXT, EP_COMPARE } from '../../src/eps/ep-case-text.js';
import { DX_DEFS } from '../../src/eps/ep-cases-dx.js';
import { DX_CLIP_TEXT, DX_MANEUVERS } from '../../src/eps/ep-case-text-dx.js';
import { buildLadder, inferLadderEvents } from '../../src/eps/ep-ladder.js';

const channelIds = new Set(EP_CHANNELS.map((c) => c.id));

// No channel carries two events of the same type within 3 ms: egmSample sums
// spikes, so a duplicate doubles the deflection (or splits a P into two humps).
for (const id of EP_RECORDING_IDS) {
  const r = epRecording(id);
  for (const [ch, list] of Object.entries(r.events)) {
    const sorted = [...list].sort((a, b) => a.t - b.t);
    for (let i = 1; i < sorted.length; i++) {
      const close = sorted.slice(0, i).find((e) => e.type === sorted[i].type && sorted[i].t - e.t <= 3);
      assert.ok(!close, `${id} ${ch}: duplicate ${sorted[i].type} at ${Math.round(sorted[i].t)} ms`);
    }
  }
}
const first = (r, ch, type, occ = 0) => resolveRef(r, { ch, type, occ });

// The AVNRT diagnostic workup includes a controlled S2 comparison and a
// separate single-echo example, both available without changing tabs.
assert.deepEqual(epClips('avnrt-typical', 'diagnosis'), ['avnrt-typ-svt', 'avnrt-ah-jump', 'avnrt-jump-echo', 'avnrt-term-a', 'avnrt-2to1']);
for (const id of ['avnrt-ah-jump', 'avnrt-jump-echo']) {
  const r = epRecording(id);
  const intervals = Object.fromEntries(r.calipers.map((c) => [c.label, measure(r, c)]));
  assert.equal(intervals['S1-S2 (1)'] - intervals['S1-S2 (2)'], 10, `${id}: S2 decremented by 10 ms`);
  assert.equal(intervals['AH (S2-1)'], 100);
  assert.equal(intervals['AH (S2-2)'], 180);
  const atrial = r.events['his-d'].filter((e) => e.type === 'A');
  const his = r.events['his-d'].filter((e) => e.type === 'H');
  assert.equal(atrial.length, id === 'avnrt-ah-jump' ? 6 : 7, `${id}: only the echo clip has a returned A`);
  assert.equal(his.length, 6, `${id}: no sustained tachycardia`);
  if (id !== 'avnrt-ah-jump') {
    assert.equal(intervals['VA (echo)'], 30);
    assert.ok(atrial[6].t > first(r, 'his-d', 'V', 5).t, `${id}: echo follows conducted S2`);
  }
}

// Every recording: known channels, events inside the window (no clipped
// maneuver clip, acceptance item 14), calipers measured from the events equal
// the declared teaching numbers, and complete TR/EN text.
for (const id of EP_RECORDING_IDS) {
  const r = epRecording(id);
  assert.ok(r && Object.isFrozen(r), `${id} resolves frozen`);
  assert.ok(EP_SECTIONS.includes(r.section), `${id} section`);
  assert.ok(EP_CASES.some((c) => c.id === r.caseId), `${id} case exists`);
  assert.ok(r.channels.length >= 6 && r.channels.every((ch) => channelIds.has(ch)), `${id} channels known`);
  for (const [ch, list] of Object.entries(r.events)) {
    assert.ok(channelIds.has(ch), `${id} event channel ${ch}`);
    for (const e of list) assert.ok(e.t >= 0 && e.t <= r.windowMs, `${id} ${ch} ${e.type}@${e.t} inside ${r.windowMs} ms`);
  }
  assert.ok(r.calipers.length >= 1, `${id} has calipers`);
  for (const c of r.calipers) {
    const value = measure(r, c);
    assert.ok(Number.isFinite(value), `${id} ${c.label} measured`);
    const want = r.teachingNumbers[c.label];
    if (want !== undefined) assert.equal(value, want, `${id} ${c.label}: measured ${value} = declared ${want}`);
  }
  const text = EP_CLIP_TEXT[id];
  assert.ok(text, `${id} text`);
  for (const lang of ['tr', 'en']) {
    const t = text[lang];
    assert.ok(t.title.length > 3, `${id} ${lang} title`);
    const bodies = t.text ? [t.text] : [t.neutral, t.evidence];
    assert.ok(bodies.every(Boolean), `${id} ${lang} body`);
    // The teaching-data notice sits once at the foot of the site, not in every clip.
    assert.ok(bodies.every((b) => !/^\s|Sentetik kayıt|Synthetic strip/.test(b)), `${id} ${lang}: no per-clip disclaimer`);
  }
}
assert.equal(EP_RECORDING_IDS.length, 95, '95 recordings including the AVNRT extrastimulus clips, the posterior-exit and slow-slow variants, the twenty-two handbook strips (ep-cases-dx.js, with the Tracing 3.4 progressive fusion strip of F32, the criterion 3 strip of F33, the crista double-potential and Tracing 3.5 atypical flutter strips of F34, the two slow pathway RF warning strips of F36; the two-pathway RF strips of F39 and the RSPV AT, bystander and pathway-to-pathway strips of F47 and the antidromic PAC strip of F48 and the Tracing 3.6 AF strip of F55 and the Tracing 8.2a-ii AV node ablation strip of F57 and the corrected PPI strip moved from the SVT list in ep-cases-dx2.js), the five handbook 7.4C/7.4D strips of the advanced cases the Tracing 3.2 burst acceleration strip (F31) and the Tracing 8.4b-iii RF acceleration and termination strip (F38)');

// Cases: separate axes and citations; text and clips in every section they claim.
for (const c of EP_CASES) {
  assert.ok(c.mechanism && c.pathwayZone && c.conduction.length, `${c.id} axes`);
  assert.ok(c.citations.length >= 1 && c.citations.every((r) => /^R\d+$/.test(r)), `${c.id} citations`);
  for (const lang of ['tr', 'en']) assert.ok(EP_CASE_TEXT[c.id][lang].name && EP_CASE_TEXT[c.id][lang].endpoint, `${c.id} ${lang} name/endpoint`);
  assert.ok(EP_SECTIONS.some((s) => epClips(c.id, s).length), `${c.id} has clips`);
}
// WPW is not a zone and concealed is not a side: the same zone appears with
// different conduction, and the same mechanism with different zones.
const zone = (id) => EP_CASES.find((c) => c.id === id).pathwayZone;
assert.equal(zone('ap-left-lateral'), zone('ap-left-manifest'), 'left free wall: concealed and manifest share the zone');
assert.equal(zone('ap-inf-paraseptal'), zone('pjrt'), 'inferior paraseptal: AVRT and PJRT share the zone');
assert.notEqual(EP_CASES.find((c) => c.id === 'pjrt').conduction.join(), EP_CASES.find((c) => c.id === 'ap-inf-paraseptal').conduction.join(), 'conduction axis differs');

// Diagnosis clips hide their own mechanism in the neutral text.
const BANNED = {
  'avnrt-typ-svt': /AVNRT/i, 'avnrt-atyp-svt': /AVNRT/i, 'avnrt-ah-jump': /AVNRT|çift AV nodal|dual AV nodal/i,
  'avnrt-jump-echo': /AVNRT|çift AV nodal|dual AV nodal/i, 'ap-ll-svt': /AVRT|serbest duvar|free wall/i,
  'ap-ips-svt': /paraseptal/i, 'pjrt-svt': /PJRT/i, 'ap-lm-sinus': /WPW/i,
  'ap-lm-avrt': /AVRT|WPW/i, 'af-preexcited': /preeksit|preexcit|WPW/i,
  'ap-lm-antidromic': /antidromi|AVRT|WPW/i, 'at-svt': /fokal|focal/i,
  'flutter-svt': /flutter|\bCTI\b|istmus|isthmus/i, 'ph-svt': /para-His|paraseptal|\bAP\b|pathway/i,
  'avnrt-atyp-post': /AVNRT|posterior|slow|fast|yavaş|hızlı/i, 'avnrt-atyp-slowslow': /AVNRT|slow|fast|yavaş|hızlı/i,
  'wct-rspv-at': /atriyal taşikardi|atrial tachycardia|pulmon|\bAT\b|aberan|aberr/i, 'ap-lm-byst-avnrt': /AVNRT|seyirci|bystander|antidrom/i,
  'ap-p2p': /yoldan yola|pathway-to-pathway|antidrom|ortodrom|orthodrom/i,
  'ap-lm-anti-pac': /antidrom|AVRT|WPW|aksesuar|accessory|yol üzerinden|over the pathway/i
};
for (const [id, banned] of Object.entries(BANNED)) {
  for (const lang of ['tr', 'en']) {
    const t = EP_CLIP_TEXT[id][lang];
    assert.ok(!banned.test(t.neutral), `${id} ${lang}: neutral text hides its mechanism`);
    assert.ok(t.evidence.length > 80, `${id} ${lang}: evidence text explains`);
  }
}

// Concentric vs eccentric retrograde sequences.
const typ = epRecording('avnrt-typ-svt');
assert.ok(first(typ, 'cs-910', 'A').t < first(typ, 'cs-12', 'A').t, 'typical AVNRT: concentric (proximal before distal CS)');
assert.ok(first(typ, 'his-d', 'A').t - first(typ, 'his-d', 'V').t <= 40, 'typical AVNRT: short septal VA');
const ll = epRecording('ap-ll-svt');
assert.ok(first(ll, 'cs-12', 'A').t < first(ll, 'cs-910', 'A').t, 'left lateral pathway: eccentric (distal earliest)');
assert.ok(first(ll, 'abl-d', 'A').t < first(ll, 'cs-12', 'A').t, 'annular ABL local A earlier than distal CS');
const atyp = epRecording('avnrt-atyp-svt');
assert.ok(measure(atyp, atyp.calipers[1]) > 150, 'atypical AVNRT: long VA');
const ips = epRecording('ap-ips-svt');
assert.ok(first(ips, 'abl-d', 'A').t < first(ips, 'cs-910', 'A').t, 'inferior paraseptal: earliest A at the CS ostium ABL');

// CS ostium comparison (report section 5): five diagnosis clips from four cases (slow-fast AVNRT with posterior exit joins, Handbook 4.5B).
assert.equal(CS_OSTIUM_COMPARISON.length, 6);
assert.equal(new Set(CS_OSTIUM_COMPARISON.map((id) => epRecording(id).caseId)).size, 5, 'five different cases (the CS ostium AT added, phase F22)');
assert.ok(CS_OSTIUM_COMPARISON.includes('avnrt-atyp-post'));
for (const lang of ['tr', 'en']) assert.match(EP_TEXT[lang].csCompare, /posterior/, `${lang}: comparison names the posterior exit`);
assert.ok(CS_OSTIUM_COMPARISON.every((id) => epRecording(id).section === 'diagnosis'));

// AVNRT variant panel (Handbook 4.5A-D, WP19): AH and HA calipers sit on the His channel
// events of one beat (HA: its H to its retrograde A; AH: that A to the next H, so AH + HA = TCL),
// and the four forms are told apart by AH against HA, not by VA alone.
assert.deepEqual(epClips('avnrt-atypical', 'diagnosis'), ['avnrt-atyp-svt', 'avnrt-atyp-post', 'avnrt-atyp-slowslow']);
const variant = {};
for (const id of AVNRT_VARIANTS) {
  const r = epRecording(id);
  const cals = Object.fromEntries(r.calipers.map((c) => [c.label, c]));
  for (const [label, from, to] of [['AH', 'A', 'H'], ['HA', 'H', 'A']]) {
    const c = cals[label];
    assert.ok(c && c.row === 'his-d' && c.a.ch === 'his-d' && c.b.ch === 'his-d' && c.a.type === from && c.b.type === to, `${id} ${label}: His channel ${from} to ${to}`);
    const a = resolveRef(r, c.a), b = resolveRef(r, c.b);
    assert.ok(a && b && r.events['his-d'].includes(a) && r.events['his-d'].includes(b), `${id} ${label}: snaps to recorded His channel events`);
  }
  // Same beat: the HA's A is the AH's A, and no His event falls inside either interval.
  assert.deepEqual(cals.HA.b, cals.AH.a, `${id}: HA and AH share the retrograde A`);
  const [h0, a, h1] = [resolveRef(r, cals.HA.a), resolveRef(r, cals.AH.a), resolveRef(r, cals.AH.b)];
  assert.ok(!r.events['his-d'].some((e) => e.type === 'H' && e.t > h0.t && e.t < h1.t), `${id}: consecutive His deflections`);
  assert.ok(h0.t < a.t && a.t < h1.t);
  const m = Object.fromEntries(r.calipers.map((c) => [c.label, measure(r, c)]));
  assert.equal(m.AH + m.HA, m.TCL, `${id}: AH + HA = TCL`);
  variant[id] = m;
}
const typV = variant['avnrt-typ-svt'], postV = variant['avnrt-atyp-post'], fsV = variant['avnrt-atyp-svt'], ssV = variant['avnrt-atyp-slowslow'];
assert.ok(typV.AH > typV.HA && postV.AH > postV.HA && typV.HA < 100 && postV.HA < 100, 'slow-fast forms: long AH, very short HA');
assert.ok(fsV.AH < fsV.HA, 'fast-slow: short AH, long HA');
assert.ok(ssV.AH >= 200 && ssV.HA >= 120 && ssV.HA > typV.HA + 40 && ssV.AH > fsV.AH + 80, 'slow-slow: both long');
// VA alone does not classify: the two slow-fast forms share it, and the slow-slow VA sits between.
assert.equal(typV.VA, postV.VA, 'anterior and posterior exit: same very short VA');
assert.ok(ssV.VA > postV.VA && ssV.VA < fsV.VA, 'slow-slow: intermediate VA');
// Exit sites: anterior septum (His) versus posterior septum (proximal CS, about 10 ms ahead of the His A).
const post = epRecording('avnrt-atyp-post');
assert.deepEqual(earliestChannels(activationSequence(post, 1)), ['cs-910'], 'posterior exit: proximal CS earliest');
assert.equal(first(post, 'his-d', 'A', 1).t - first(post, 'cs-910', 'A', 1).t, 10, 'CS 9-10 leads the His A by 10 ms');
assert.ok(earliestChannels(activationSequence(typ, 1)).every((ch) => ch.startsWith('his')), 'anterior exit: His earliest');
assert.ok(first(post, 'cs-910', 'A').t < first(post, 'cs-12', 'A').t, 'posterior exit: still concentric');
// The variant card: the same four columns on each strip, its AH/HA rows quote the measured values.
for (const lang of ['tr', 'en']) {
  const card = EP_COMPARE['avnrt-typ-svt'][lang];
  assert.equal(card.head.length, 5);
  AVNRT_VARIANTS.forEach((id, i) => {
    assert.equal(EP_COMPARE[id], EP_COMPARE['avnrt-typ-svt'], `${id}: shares the variant card`);
    assert.ok(card.rows[0][i + 1].startsWith(`${variant[id].AH} ms`) && card.rows[1][i + 1].startsWith(`${variant[id].HA} ms`), `${lang} ${id}: card AH/HA match the calipers`);
  });
  assert.match(card.rows.at(-1)[1], /%90|90 %/, `${lang}: typical is about 90 %`);
  assert.match(card.rows.at(-1)[2], /common AVNRT/, `${lang}: "common AVNRT" naming note`);
  for (const id of AVNRT_VARIANTS) assert.match(EP_CLIP_TEXT[id][lang].evidence, /AH.*HA|HA.*AH/, `${lang} ${id}: evidence reads AH and HA`);
  assert.match(EP_CLIP_TEXT['avnrt-atyp-svt'][lang].evidence, lang === 'tr' ? /AH kısa.*HA uzun/ : /AH is short.*HA long/, `${lang}: fast-slow short AH long HA`);
}

// Maneuvers: validity states, cards, and the physiology of each response.
for (const id of EP_RECORDING_IDS) {
  const r = epRecording(id);
  if (r.section !== 'maneuver') continue;
  assert.ok(MANEUVER_RESULTS.includes(r.result), `${id} result state`);
  assert.ok(EP_MANEUVERS[r.maneuver], `${id} card exists`);
  for (const lang of ['tr', 'en']) {
    const card = EP_MANEUVERS[r.maneuver][lang];
    for (const key of ['name', 'goal', 'precondition', 'expected', 'inference', 'pitfall']) assert.ok(card[key], `${r.maneuver} ${lang} ${key}`);
  }
}
// His-refractory PVC: participation advances the A (A-A < TCL); the negative response leaves it unchanged.
const aa = (id) => { const r = epRecording(id); return { tcl: measure(r, r.calipers[0]), aa: measure(r, r.calipers[1]) }; };
assert.ok(aa('ap-ll-hispvc').aa < aa('ap-ll-hispvc').tcl, 'left lateral: A advanced');
assert.ok(aa('ap-ips-hispvc').aa < aa('ap-ips-hispvc').tcl, 'inferior paraseptal: A advanced');
assert.equal(aa('avnrt-typ-hispvc').aa, aa('avnrt-typ-hispvc').tcl, 'typical AVNRT: A unchanged');
assert.ok(EP_CLIP_TEXT['avnrt-typ-hispvc'].tr.text.includes('dışlamaz'), 'negative response does not exclude a pathway');
// The stimulus lands after the committed His of that beat (His refractory).
for (const id of ['ap-ll-hispvc', 'ap-ips-hispvc', 'avnrt-typ-hispvc']) {
  const r = epRecording(id);
  const s = first(r, 'rv', 'S');
  const priorH = r.events['his-d'].filter((e) => e.type === 'H' && e.t <= s.t).pop();
  assert.ok(priorH && s.t - priorH.t < 30, `${id}: stimulus just after the committed H`);
}
// Overdrive: PPI from the events; no capture computes nothing and continues at TCL.
const vop = epRecording('avnrt-typ-vop');
assert.equal(measure(vop, vop.calipers[0]), vop.teachingNumbers.PPI);
const non = epRecording('avnrt-typ-vop-noncapture');
assert.equal(non.result, 'invalidCapture');
assert.ok(!non.calipers.some((c) => c.label === 'PPI'), 'no PPI without entrainment');
for (const s of non.events.rv.filter((e) => e.type === 'S')) {
  assert.ok(!non.events.rv.some((e) => e.type === 'V' && Math.abs(e.t - s.t) < 12), 'stimulus without a paced V');
}
// Decremental retrograde conduction: S-A lengthens at the faster rate.
const pjrt = epRecording('pjrt-vpace');
const sa = Object.fromEntries(pjrt.calipers.map((c) => [c.label, measure(pjrt, c)]));
assert.ok(sa['S-A (380 ms)'] > sa['S-A (500 ms)'], 'PJRT: decremental retrograde');

// Corrected VA block teaching (report section 2): typical and atypical clips
// are separate, antegrade AV conduction is shown on a recorded sinus beat,
// and the cycle length is contextual, not an automatic danger threshold.
const jvb = epRecording('junctional-va-block');
const blockedBeat = jvb.events['his-d'].filter((e) => e.type === 'V').some((v) =>
  !jvb.events['his-d'].some((e) => e.type === 'A' && e.t > v.t && e.t < v.t + 150));
assert.ok(blockedBeat, 'typical clip: a V without retrograde A');
assert.equal(measure(jvb, jvb.calipers[0]), 80, 'antegrade AH shown on the recorded sinus beat');
for (const lang of ['tr', 'en']) {
  const t = EP_CLIP_TEXT['junctional-va-block'][lang].text;
  assert.match(t, lang === 'tr' ? /durdurma uyarısıdır/ : /warning to stop energy delivery/);
  assert.match(t, lang === 'tr' ? /kesin AV blok kanıtı değildir/ : /not proof of AV block/);
  assert.match(t, lang === 'tr' ? /[Aa]tipik/ : /atypical/, 'names the atypical distinction');
  assert.ok(!/hızlı junctional/.test(t) && !/[Ff]ast junctional rhythm appears/.test(t), 'cycle count is not framed as automatic danger');
}
const avb = epRecording('avnrt-atyp-vablock');
assert.equal(measure(avb, avb.calipers[0]), 80, 'atypical clip also records antegrade AH');
assert.notEqual(EP_CLIP_TEXT['avnrt-atyp-vablock'].tr.text, EP_CLIP_TEXT['junctional-va-block'].tr.text, 'separate clips, separate texts');
assert.ok(EP_CLIP_TEXT['junctional-rf'].tr.text.includes('tek başına'), 'junctional alone is not success');

// Manifest pathway (storyboard 3): fusion, not an early V glued on a sinus beat.
const lm = epRecording('ap-lm-sinus');
const delta = first(lm, 'ecg-ii', 'delta');
assert.ok(delta && first(lm, 'abl-d', 'V').t < delta.t, 'local annular V precedes the surface delta');
assert.ok(first(lm, 'his-d', 'H').t < delta.t, 'His fires before the delta: fusion of two wavefronts');
assert.ok(first(lm, 'ecg-ii', 'V'), 'the late (normal system) component is its own event');
const lmPost = epRecording('ap-lm-post');
assert.ok(!(lmPost.events['ecg-ii'] || []).some((e) => e.type === 'delta'), 'post-ablation: no delta');
assert.equal(measure(lmPost, lmPost.calipers[1]), 45, 'post-ablation HV normal');
assert.ok(EP_CLIP_TEXT['ap-lm-post'].tr.text.includes('retrograd'), 'delta loss alone does not assess retrograde conduction');
// Post-ablation retrograde tests: concentric nodal, labelled as normal, not failure.
for (const id of ['ap-ll-post-retro', 'ap-lm-post-retro']) {
  const r = epRecording(id);
  assert.ok(first(r, 'his-d', 'A').t < first(r, 'cs-12', 'A').t, `${id}: concentric retrograde`);
}
assert.match(EP_CLIP_TEXT['ap-ll-post-retro'].tr.text, /başarısız AP ablasyonu diye etiketlenmez/);

// Dual AV nodal physiology (case 02): the AH jump and the single echo are a
// finding, included in the diagnostic workup without claiming AVNRT induction.
const dual = epRecording('avnrt-jump-echo');
const jump = measure(dual, dual.calipers[1]) - measure(dual, dual.calipers[0]);
assert.ok(jump >= 50, `AH jump ${jump} ms`);
assert.ok(first(dual, 'his-d', 'A', 6), 'a single atrial echo returns after the jump beat');
assert.ok(!first(dual, 'his-d', 'H', 6), 'the echo does not start a tachycardia in this clip');
assert.match(EP_CLIP_TEXT['avnrt-jump-echo'].tr.text, /tek başına klinik AVNRT kanıtı değildir/);

// Orthodromic AVRT over the manifest pathway: narrow QRS (no delta), eccentric A.
const avrt = epRecording('ap-lm-avrt');
assert.ok(!(avrt.events['ecg-ii'] || []).some((e) => e.type === 'delta'), 'no delta during orthodromic AVRT');
assert.equal(measure(avrt, avrt.calipers[2]), 45, 'normal HV: antegrade limb is the node');
assert.ok(first(avrt, 'cs-12', 'A').t < first(avrt, 'cs-910', 'A').t, 'eccentric retrograde A');

// Preexcited AF (report section 8): irregular RR, varying preexcitation, SPERRI
// measured between preexcited beats, safety wording without doses.
const af = epRecording('af-preexcited');
const vTimes = af.events['ecg-ii'].filter((e) => e.type === 'V').map((e) => e.t);
const rrs = vTimes.slice(1).map((t, i) => t - vTimes[i]);
assert.ok(new Set(rrs).size >= 5, 'irregular RR intervals');
assert.equal(measure(af, af.calipers[0]), 220, 'SPERRI from the events');
const deltas = af.events['ecg-ii'].filter((e) => e.type === 'delta');
assert.ok(deltas.length === vTimes.length - 1, 'one beat is narrow (fusion), the rest preexcited');
assert.ok((af.events.hra || []).length > 10, 'fibrillatory atrial activity on the atrial channels');
for (const lang of ['tr', 'en']) {
  const t = EP_CLIP_TEXT['af-preexcited'][lang];
  assert.match(t.evidence, /amiodaron|amiodarone/);
  assert.match(t.evidence, /kardiyoversiyon|cardioversion/);
  assert.match(t.evidence, /SPERRI/);
  assert.ok(!/\d+\s*(mg|joule|J\b)/i.test(t.evidence), 'no doses or energies');
  assert.match(t.neutral, lang === 'tr' ? /dar QRS taşikardi algoritması bu kayda uygulanmaz/i : /narrow QRS algorithm does not apply/i);
}

// Para-Hisian pacing (report section 7): the nodal response lengthens the S-A
// when His capture is lost, the extranodal response does not; the card keeps
// the capture preconditions and the masking pitfall.
const saOf = (id) => { const r = epRecording(id); return r.calipers.map((c) => measure(r, c)); };
const nodal = saOf('avnrt-typ-parahis');
assert.ok(nodal[1] - nodal[0] >= 50, `nodal: S-A lengthens by at least 50 ms, handbook ch. 5 (${nodal})`);
// RV apex catheter: early with His capture, late without.
assert.ok(nodal[3] > nodal[2], `nodal: S-RVA lengthens without His capture (${nodal})`);
for (const lang of ['tr', 'en']) assert.match(EP_MANEUVERS['para-his'][lang].expected, /50 ms/, `${lang}: card states the 50 ms criterion`);
const extranodal = saOf('ap-ips-parahis');
assert.equal(extranodal[0], extranodal[1], 'extranodal: S-A unchanged');
for (const lang of ['tr', 'en']) {
  const card = EP_MANEUVERS['para-his'][lang];
  assert.match(card.precondition, lang === 'tr' ? /yakalama|capture/i : /capture/i);
  assert.match(card.pitfall, lang === 'tr' ? /maskelenebilir/ : /masked/);
  assert.match(card.pitfall, lang === 'tr' ? /entrainment ile aynı test değildir/ : /not the same test/);
}

// Antidromic AVRT: fully preexcited every beat, concentric retrograde A over the node.
const anti = epRecording('ap-lm-antidromic');
const antiV = anti.events['ecg-ii'].filter((e) => e.type === 'V').length;
assert.equal(anti.events['ecg-ii'].filter((e) => e.type === 'delta').length, antiV, 'every beat preexcited');
assert.ok(first(anti, 'his-d', 'A').t < first(anti, 'cs-12', 'A').t, 'retrograde A concentric (nodal limb)');
assert.ok(first(anti, 'abl-d', 'V').t < first(anti, 'ecg-ii', 'delta').t + 15, 'annular V leads the wide QRS');
// Left lateral insertion: CS ventricular activation runs distal to proximal from the delta onset;
// the His is reached retrogradely after the QRS onset and before the nodal A (an object spread once dropped these).
assert.ok(first(anti, 'cs-12', 'V').t < first(anti, 'cs-56', 'V').t && first(anti, 'cs-56', 'V').t < first(anti, 'cs-910', 'V').t, 'CS V distal to proximal');
assert.ok(first(anti, 'his-d', 'H').t > first(anti, 'ecg-ii', 'delta').t && first(anti, 'his-d', 'H').t < first(anti, 'his-d', 'A').t, 'retrograde H after the QRS onset, before the A');

// Focal AT: earliest A on HRA; overdrive gives A-A-V (two A events before the next V).
const at = epRecording('at-svt');
assert.ok(first(at, 'hra', 'A').t < first(at, 'cs-910', 'A').t && first(at, 'hra', 'A').t < first(at, 'his-d', 'A').t, 'cristal AT: HRA earliest');
const atVop = epRecording('at-vop');
const lastS = atVop.events.rv.filter((e) => e.type === 'S').pop();
const lastPacedV = atVop.events.rv.filter((e) => e.type === 'V' && Math.abs(e.t - lastS.t) < 15).pop();
const nextAs = atVop.events.hra.filter((e) => e.type === 'A' && e.t > lastPacedV.t).map((e) => e.t);
// Skip the far-field V of the last paced beat itself: the next conducted V comes later.
const nextV = atVop.events['his-d'].filter((e) => e.type === 'V').map((e) => e.t).find((t) => t > lastPacedV.t + 100);
assert.ok(nextAs.length >= 2 && nextAs[0] < nextV && nextAs[1] < nextV, 'A-A-V: two atrial events before the first V');
assert.match(EP_CLIP_TEXT['at-vop'].tr.text, /V-A-V/, 'contrasts the V-A-V response');
assert.ok(epClips('focal-at', 'treatment').join() === 'at-rf-accel-term' && EP_CASE_TEXT['focal-at'].tr.endpoint.includes('8.4B') && EP_CASE_TEXT['focal-at'].en.endpoint.includes('8.4B'), 'the one treatment strip (Handbook 8.4B, F38) is named by the endpoint');

// Zones: every case's pathwayZone has zone text, and the risk notes exist in both languages.
for (const c of EP_CASES) {
  assert.ok(EP_ZONE_TEXT[c.pathwayZone] || ['koch-slow-pathway', 'koch-inferior-extensions'].includes(c.pathwayZone), `${c.id} zone text`);
  const z = EP_ZONE_TEXT[c.pathwayZone];
  if (z) for (const lang of ['tr', 'en']) assert.ok(z[lang].name && z[lang].risk, `${c.pathwayZone} ${lang}`);
}
assert.ok(Object.keys(EP_ZONE_TEXT).length >= 13, 'zone matrix covered (report section 5)');
assert.match(EP_ZONE_TEXT['cs-mcv'].tr.risk, /Koroner/, 'CS/MCV carries the coronary risk note');
assert.match(EP_ZONE_TEXT['superior-paraseptal'].tr.risk, /AV blok/, 'para-Hisian carries the AV block risk');
// Consent rates (Handbook 1.2A, 8.3B): septal annulus 2-3 %, slow pathway about 1 % (0.5-1 % at the CS ostium level), sourced and dated.
for (const [zone, tr, en] of [['superior-paraseptal', '%2-3', '2-3 %'], ['mid-paraseptal', '%2-3', '2-3 %'], ['inferior-paraseptal', '%2-3', '2-3 %'], ['koch-slow-pathway', '%0,5-1', '0.5-1 %']]) {
  const z = EP_ZONE_TEXT[zone];
  assert.ok(z.tr.risk.includes(tr) && /el kitabı 1\.2A/.test(z.tr.risk) && /tarihsel tahmin/.test(z.tr.risk), `${zone} tr: rate, source, dated`);
  assert.ok(z.en.risk.includes(en) && /Handbook 1\.2A/.test(z.en.risk) && /historical estimate/.test(z.en.risk), `${zone} en: rate, source, dated`);
}

// Section 15, focal AT: full channel sequences, the activation map finds the
// focus, a non-diagnostic overdrive, and the annotated comparison card.
const atSeq = activationSequence(epRecording('at-svt'), 1);
assert.deepEqual(earliestChannels(atSeq), ['hra'], 'activation map: earliest at the crista (HRA)');
assert.ok(atSeq.length >= 5 && atSeq.every((r) => r.rel >= 0));
for (const ch of epRecording('at-svt').channels) assert.ok((epRecording('at-svt').events[ch] || []).length, `at-svt ${ch}: events on every shown channel`);
assert.equal(epRecording('at-vop-terminated').result, 'insufficientEvidence', 'terminated overdrive is not diagnostic');
// Six rows: the last one is V pacing that dissociates the ventricle (Handbook 6.4D, WP30).
for (const lang of ['tr', 'en']) assert.equal(EP_COMPARE['at-svt'][lang].rows.length, 6, `${lang}: AT vs AVNRT/AVRT card`);
assert.deepEqual(earliestChannels(activationSequence(epRecording('ap-ll-svt'), 1)), ['abl-d'], 'left lateral AP: earliest at the annular ABL');

// Section 15, CTI entrainment (case 24): pacing faster than TCL, the paced
// sequence matches the flutter sequence, PPI from the events, invalid and
// terminated attempts, and the separate bidirectional block assessment.
const fl = epRecording('flutter-entrain-cti');
const flStims = fl.events['abl-d'].filter((e) => e.type === 'S').map((e) => e.t);
const pclFl = flStims[1] - flStims[0];
assert.ok(pclFl < 240 && 240 - pclFl <= 20, `pacing ${pclFl} ms, 10-20 ms below the TCL`);
const flSeq = activationSequence(epRecording('flutter-svt'), 1).map((r) => r.ch);
const pacedSeq = activationSequence({ events: Object.fromEntries(Object.entries(fl.events).map(([ch, l]) => [ch, l.filter((e) => e.t > flStims[1] && e.t < flStims[2] + 30)])) }, 0)
  .sort((x, y) => x.rel - y.rel).map((r) => r.ch).filter((ch) => ch !== 'abl-d');
const flutterOrder = activationSequence(epRecording('flutter-svt'), 1).sort((x, y) => x.rel - y.rel).map((r) => r.ch).filter((ch) => ch !== 'abl-d');
assert.deepEqual(pacedSeq, flutterOrder, 'entrainment: the paced activation sequence equals the flutter sequence');
assert.ok(flSeq.includes('halo-910'));
const ppiFl = measure(fl, fl.calipers[0]), tclFl = measure(fl, fl.calipers[1]);
assert.ok(ppiFl - tclFl <= 20 && ppiFl - tclFl >= 0, `PPI-TCL ${ppiFl - tclFl} ms`);
assert.equal(epRecording('flutter-entrain-noncapture').result, 'invalidCapture');
assert.ok(!epRecording('flutter-entrain-noncapture').calipers.some((c) => c.label === 'PPI'), 'no PPI without capture');
assert.equal(epRecording('flutter-entrain-terminated').result, 'insufficientEvidence');
assert.ok(!epRecording('flutter-entrain-terminated').calipers.some((c) => c.label === 'PPI'), 'no PPI after termination');
const haloOrder = (id) => ['halo-910', 'halo-78', 'halo-56', 'halo-34', 'halo-12'].map((ch) => first(epRecording(id), ch, 'A').t);
const descending = (ts) => ts.every((t, i) => i === 0 || t > ts[i - 1]);
assert.ok(descending(haloOrder('flutter-svt')), 'flutter: lateral wall activates top down');
assert.ok(!descending(haloOrder('cti-cs-pacing-before')), 'before ablation, CS pacing: collision on the lateral wall');
assert.ok(descending(haloOrder('cti-cs-pacing-after')), 'after ablation, CS pacing: top down (no isthmus crossing)');
const before = epRecording('cti-cs-pacing-before'), after = epRecording('cti-cs-pacing-after');
const tict = (r) => measure(r, r.calipers[0]);
assert.equal(tict(after) - tict(before), 52, 'Halo 1-2 delayed by 52 ms (Tracing 8.6a-iv)');
assert.equal(haloOrder('cti-cs-pacing-before').indexOf(Math.max(...haloOrder('cti-cs-pacing-before'))), 0, 'before ablation, CS pacing: lateral RA (Halo 9-10) last (Tracing 8.6a-iv)');
assert.ok(measure(after, after.calipers[1]) >= 100, 'double potentials 100 ms or more (R15 teaching value)');
const low = epRecording('cti-lowlat-pacing-after');
assert.ok(first(low, 'cs-910', 'A').t > first(low, 'halo-910', 'A').t, 'low lateral pacing: CS ostium after the high lateral wall (other direction blocked)');
assert.equal(measure(low, low.calipers[0]), 172, 'LRA-PCS 172 ms after the line (Tracing 8.6a-ii)');
assert.deepEqual(epClips('flutter-cti', 'treatment'), ['cti-cs-pacing-before', 'cti-cs-pacing-after', 'cti-lowlat-pacing-after'], 'block assessed separately, both directions');
for (const lang of ['tr', 'en']) assert.match(EP_CASE_TEXT['flutter-cti'][lang].endpoint, lang === 'tr' ? /tek başına sonlanım değildir/ : /not an endpoint/);

// Section 15, para-Hisian case 16: His+RV and RV-only capture labels, S-A and
// H-A references, direct atrial capture uninterpretable, title separate from entrainment.
const phx = epRecording('ph-parahis-extranodal');
assert.equal(measure(phx, phx.calipers[0]), measure(phx, phx.calipers[1]), 'extranodal: S-A unchanged');
assert.ok(phx.markers.some((m) => /His\+RV/.test(m.label.en)) && phx.markers.some((m) => /RV-only/.test(m.label.en)), 'capture labels');
const nodalHa = epRecording('ph-parahis-nodal-ha');
const m4 = Object.fromEntries(nodalHa.calipers.map((c) => [c.label, measure(nodalHa, c)]));
assert.ok(m4['S-A (RV)'] - m4['S-A (His+RV)'] >= 50 && m4['H-A (RV)'] === m4['H-A (His+RV)'], 'nodal: S-A lengthens by at least 50 ms, H-A constant');
assert.equal(epRecording('ph-parahis-direct-a').result, 'invalidCapture');
assert.ok(measure(epRecording('ph-parahis-direct-a'), epRecording('ph-parahis-direct-a').calipers[0]) < 30, 'direct A capture: A with the stimulus');
for (const lang of ['tr', 'en']) assert.match(EP_MANEUVERS['para-his'][lang].name, lang === 'tr' ? /entrainment değil/ : /not entrainment/);
assert.equal(EP_CASES.find((c) => c.id === 'ap-parahisian').pathwayZone, 'superior-paraseptal');

// Section 15, antidromic AVRT: surface and intracardiac events agree, the circuit is declared for 3D.
const ad = epRecording('ap-lm-antidromic');
assert.equal(ad.circuit, 'antidromic');
assert.equal(epRecording('ap-lm-avrt').circuit, 'orthodromic');
for (let k = 0; k < 4; k++) {
  const delta = first(ad, 'ecg-ii', 'delta', k), qrs = first(ad, 'ecg-ii', 'V', k), abl = first(ad, 'abl-d', 'V', k), rv = first(ad, 'rv', 'V', k);
  assert.ok(abl.t < delta.t + 15 && delta.t < qrs.t && rv.t <= qrs.t, `beat ${k}: annular V, delta, QRS in order`);
}
for (const lang of ['tr', 'en']) assert.match(EP_COMPARE['ap-lm-antidromic'][lang].rows.at(-1)[1], lang === 'tr' ? /kesin tanı vermez/ : /no definite diagnosis/);

// Section 15, unipolar: QS vs rS.
const uni = (id) => epRecording(id).events['abl-uni'];
assert.ok(uni('ap-lm-uni-site2').every((e) => e.amp < 0), 'site 2: QS (negative only)');
assert.ok(uni('ap-lm-uni-site1').some((e) => e.amp > 0) && uni('ap-lm-uni-site1').some((e) => e.amp < 0), 'site 1: rS');
assert.ok(measure(epRecording('ap-lm-uni-site1'), epRecording('ap-lm-uni-site1').calipers[0]) < 0, 'site 1 bipolar still looks early (V before delta)');

// Handbook strips (phase F20, ep-cases-dx.js): registered in the catalog on existing cases, their
// text and cards merged from ep-case-text-dx.js, the ladder reads each beat the way the book draws it.
const ladderOf = (r) => buildLadder(inferLadderEvents(r.events, { mechanism: EP_CASES.find((c) => c.id === r.caseId).mechanism }), { until: r.windowMs });
const dxIds = DX_DEFS.map((d) => d.id);
assert.deepEqual(dxIds, ['his-extrasystole', 'ph-parahis-rva', 'v-extra-infrahis', 'two-for-one', 'at-onset', 'avnrt-term-a', 'ap-lm-term-a', 'at-term-v', 'ap-ll-term-v', 'avrt-cl-var', 'at-csos', 'avrt-lbbb', 'avrt-rbbb', 'avnrt-2to1', 'flutter-entrain-fusion', 'flutter-entrain-block', 'flutter-crista-dp', 'flutter-atypical-his', 'junctional-av-block', 'rf-pac-mimic', 'ap-two-path-rf1', 'ap-two-path-rf2', 'wct-rspv-at', 'ap-lm-byst-avnrt', 'ap-p2p', 'ap-lm-anti-pac', 'af-catheters', 'avj-ablation', 'ap-ips-cppi']);
for (const id of dxIds) {
  assert.ok(EP_RECORDING_IDS.includes(id) && epClips(epRecording(id).caseId, epRecording(id).section).includes(id), `${id} registered in its case and section`);
  assert.equal(EP_CLIP_TEXT[id], DX_CLIP_TEXT[id], `${id}: text merged from ep-case-text-dx.js`);
}
assert.equal(EP_MANEUVERS['v-extra'], DX_MANEUVERS['v-extra'], 'v-extra card merged');
const mOf = (r) => Object.fromEntries(r.calipers.map((c) => [c.label, measure(r, c)]));
// WP24, Handbook 5.1C: the His extrasystole has no delta and no A before its H, conducts with a normal HV,
// fires the atria with the QRS, and the next sinus beat is pre-excited again.
{
  const r = epRecording('his-extrasystole');
  assert.deepEqual([r.caseId, r.section], ['ap-left-manifest', 'diagnosis']);
  const h = first(r, 'his-d', 'H', 2), v = first(r, 'his-d', 'V', 2);
  const deltas = r.events['ecg-ii'].filter((e) => e.type === 'delta');
  const qrs = r.events['ecg-ii'].filter((e) => e.type === 'V');
  assert.equal(qrs.length, 4, 'three sinus beats and one His beat');
  assert.ok(!deltas.some((d) => Math.abs(d.t - v.t) < 80), 'His beat: no delta (narrow QRS)');
  assert.equal(deltas.length, 3, 'every sinus beat pre-excited');
  assert.ok(deltas.some((d) => d.t > v.t && d.t - v.t < 1000), 'the next sinus beat is pre-excited again');
  assert.ok(!r.events['his-d'].some((e) => e.type === 'A' && e.t < h.t && h.t - e.t < 400), 'no A precedes the His extrasystole H');
  assert.ok(!Object.values(r.events).flat().some((e) => e.type === 'A' && !e.mono && e.t < h.t && h.t - e.t < 400), 'no atrial activation on any channel before it');
  const retroA = first(r, 'his-d', 'A', 2);
  assert.ok(retroA.t > h.t && Math.abs(retroA.t - v.t) <= 15, 'atria depolarize at about the same time as the ventricles');
  const m = mOf(r);
  assert.equal(m['HV (His ES)'], 45);
  assert.ok(m['H-delta'] < m['HV (His ES)'], 'sinus H-delta shorter than the His beat HV (pre-excitation)');
  // Ladder: nodal-only conduction for that beat (His to V, retrograde up the node), no pathway link.
  const lad = ladderOf(r);
  assert.ok(lad.links.some((l) => l.kind === 'hps' && l.from[1] === h.t), 'ladder: His to V over the His-Purkinje system');
  assert.ok(lad.links.some((l) => l.kind === 'retro-fast' && l.from[0] === 'AV' && l.from[1] === h.t), 'ladder: retrograde atrial activation up the node');
  assert.ok(!lad.links.some((l) => l.to[0] === 'AV' && l.to[1] === h.t), 'ladder: no atrial impulse brings this His down');
  assert.ok(!lad.links.some((l) => ['ap', 'ap-retro'].includes(l.kind) && Math.abs(l.to[1] - v.t) < 120), 'ladder: no pathway conduction on the His beat');
  for (const lang of ['tr', 'en']) {
    assert.match(EP_CLIP_TEXT['his-extrasystole'][lang].evidence, lang === 'tr' ? /kanıtı sayılır/ : /regarded as proof/, `${lang}: proof rule`);
    assert.match(EP_CLIP_TEXT['his-extrasystole'][lang].evidence, /5\.1C/);
    assert.ok(!/ekstrasistol|extrasystole|preeksit|pre-excit/i.test(EP_CLIP_TEXT['his-extrasystole'][lang].neutral), `${lang}: neutral text hides the reading`);
  }
}
// WP8, Handbook 5.7 (Tracing 5.7): the RV apex channel marks His capture (narrow QRS, early apex) beat by
// beat while the S-A to the earliest A (proximal CS) barely changes: well under the 50 ms nodal criterion.
{
  const r = epRecording('ph-parahis-rva');
  assert.deepEqual([r.caseId, r.maneuver, r.result], ['ap-parahisian', 'para-his', 'valid']);
  assert.ok(r.channels.includes('rva') && r.channels.indexOf('rva') === r.channels.indexOf('rv') + 1, 'RVA channel right after the pacing channel');
  const stims = r.events.rv.filter((e) => e.type === 'S').map((e) => e.t);
  assert.deepEqual(stims.slice(1).map((t, i) => t - stims[i]), [500, 500, 500], 'S1S1 500 as the tracing');
  const sRva = stims.map((s, i) => first(r, 'rva', 'V', i).t - s);
  const sA = stims.map((s, i) => first(r, 'cs-910', 'A', i).t - s);
  const wide = stims.map((s, i) => first(r, 'ecg-ii', 'V', i).sigma > 10);
  assert.deepEqual(wide, [true, false, false, true], 'beats 1 and 4 lose His capture (wide), 2 and 3 capture it');
  assert.ok(wide.every((w, i) => (w ? sRva[i] > sRva[1] + 30 : sRva[i] === sRva[1])), `stimulus to RV apex long only without His capture (${sRva})`);
  assert.ok(Math.max(...sA) - Math.min(...sA) < 50 && sA[0] - sA[1] > 0, `S-A barely changes (${sA})`);
  assert.equal(sA[0], 125, 'S-A 125 ms as the tracing');
  for (let i = 0; i < 4; i++) assert.deepEqual(earliestChannels(activationSequence(r, i)), ['cs-910'], `beat ${i + 1}: proximal CS earliest`);
  for (const lang of ['tr', 'en']) assert.match(EP_CLIP_TEXT['ph-parahis-rva'][lang].text, /50 ms/);
}
// WP22, Handbook 4.3B (Tracing 4.3b): after S2 320 the retrograde His moves out; the VA jump sits in the VH
// (His-Purkinje), the HA barely changes, the sequence stays concentric, and the retrograde His is no antegrade His.
{
  const r = epRecording('v-extra-infrahis');
  assert.deepEqual([r.caseId, r.maneuver, r.result], ['avnrt-typical', 'v-extra', 'valid']);
  const stims = r.events.rv.filter((e) => e.type === 'S').map((e) => e.t);
  assert.deepEqual(stims.slice(1).map((t, i) => t - stims[i]), [600, 600, 320], 'S1S1 600, S1S2 320 as the tracing');
  const m = mOf(r);
  const vaJump = m['VA (S2)'] - m['VA (S1)'], vhJump = m['VH (S2)'] - m['VH (S1)'], haJump = m['HA (S2)'] - m['HA (S1)'];
  assert.ok(vaJump >= 50, `VA jump ${vaJump} ms`);
  assert.equal(vhJump + haJump, vaJump, 'VA = VH + HA');
  assert.ok(vhJump >= 80 && haJump <= 10, `the jump is in the VH (${vhJump}), not the HA (${haJump})`);
  assert.ok(r.events['his-d'].filter((e) => e.type === 'H').every((e) => e.retro), 'every His on the strip is retrograde');
  for (let k = 0; k < 4; k++) assert.ok(first(r, 'his-d', 'A', k).t < first(r, 'cs-12', 'A', k).t && first(r, 'his-d', 'A', k).t < first(r, 'cs-910', 'A', k).t, `beat ${k + 1}: concentric, His A earliest`);
  const lad = ladderOf(r);
  assert.ok(!lad.links.some((l) => ['fast', 'slow'].includes(l.kind)), 'ladder: no antegrade link to a retrograde His');
  assert.equal(lad.links.filter((l) => l.kind === 'retro-fast').length, 4, 'ladder: every A up the fast pathway, none read as slow');
  for (const lang of ['tr', 'en']) {
    const card = EP_MANEUVERS['v-extra'][lang];
    for (const key of ['name', 'goal', 'precondition', 'expected', 'inference', 'pitfall']) assert.ok(card[key].length > 20, `v-extra ${lang} ${key}`);
    assert.match(EP_CLIP_TEXT['v-extra-infrahis'][lang].text, /4\.3A/);
    assert.match(EP_CLIP_TEXT['v-extra-infrahis'][lang].text, lang === 'tr' ? /His-Purkinje/ : /His-Purkinje/);
  }
}
// WP39, Handbook 4.1D (Tracing 4.1d): one atrial extrastimulus, two His-ventricular responses (fast then
// slow pathway), the second returning as a single echo; the ladder draws both limbs from the same A.
{
  const r = epRecording('two-for-one');
  assert.deepEqual([r.caseId, r.maneuver, r.result], ['avnrt-typical', 'a-extra', 'valid']);
  const stims = r.events.hra.filter((e) => e.type === 'S').map((e) => e.t);
  assert.deepEqual(stims.slice(1).map((t, i) => t - stims[i]), [500, 500, 410], 'S1S1 500, S1S2 410 as the tracing');
  const s2 = stims[3];
  const after = (ch, type) => r.events[ch].filter((e) => e.type === type && e.t > s2);
  assert.equal(after('his-d', 'H').length, 2, 'two His deflections after S2');
  assert.equal(after('ecg-ii', 'V').length, 2, 'two QRS after S2');
  assert.equal(after('his-d', 'A').length, 2, 'A2 and one echo A, no sustained tachycardia');
  const m = mOf(r);
  assert.ok(m["A2H2'"] - m.A2H2 >= 50 && m["A2H2'"] > 200, 'second response over the slow pathway');
  const lad = ladderOf(r);
  const a2 = lad.atria.find((b) => b.t > s2 && b.t - s2 < 30);
  assert.ok(lad.links.some((l) => l.kind === 'fast' && l.from[1] === a2.t) && lad.links.some((l) => l.kind === 'slow' && l.from[1] === a2.t), 'ladder: fast and slow limbs from the same A2');
  assert.ok(lad.links.some((l) => l.kind === 'retro-fast' && l.from[0] === 'AV' && l.from[1] === first(r, 'his-d', 'H', 4).t), 'ladder: echo up the fast pathway from H2\'');
  for (const lang of ['tr', 'en']) assert.match(EP_CLIP_TEXT['two-for-one'][lang].text, lang === 'tr' ? /nadir/ : /rare/);
}

// WP28, Handbook 6.5 (Tracings 6.5b-c): bundle branch block during AVRT over a left lateral pathway. The true
// VA runs from the QRS onset (earliest ventricular activation) to the earliest A; with LBBB it and the RR rise
// by the same 20 ms (AH unchanged) while the local CS 1-2 VA moves the other way (the local VA pitfall).
// RBBB changes neither. A late-coupled PVC (S) removes the block in both strips.
{
  const bbbStrip = (id) => {
    const r = epRecording(id);
    const onsets = r.events['ecg-ii'].filter((e) => e.type === 'onset');
    const qrs = r.events['ecg-ii'].filter((e) => e.type === 'V');
    const stims = r.events.rv.filter((e) => e.type === 'S');
    return { r, m: mOf(r), onsets, qrs, stims, v1: r.events['ecg-v1'].filter((e) => e.type === 'V') };
  };
  for (const id of ['avrt-lbbb', 'avrt-rbbb']) {
    const { r, onsets, qrs, stims } = bbbStrip(id);
    assert.deepEqual([r.caseId, r.section], ['ap-left-lateral', 'diagnosis']);
    assert.equal(onsets.length, qrs.length, `${id}: one QRS onset marker per QRS`);
    assert.ok(onsets.every((o) => o.amp === 0), `${id}: the onset marker draws nothing`);
    assert.deepEqual(qrs.map((e) => e.sigma > 10), [true, true, true, true, true, false, false, false], `${id}: wide QRS until the PVC, narrow after`);
    assert.equal(stims.length, 1, `${id}: a single ventricular extrastimulus`);
    assert.ok(stims[0].t > first(r, 'his-d', 'H', 4).t && stims[0].t < onsets[4].t, `${id}: PVC after the H (His refractory), before the QRS onset`);
    for (let k = 0; k < qrs.length; k++) {
      const a = first(r, 'cs-12', 'A', k);
      assert.ok(['cs-34', 'cs-910', 'his-d', 'hra'].every((ch) => first(r, ch, 'A', k).t > a.t), `${id} beat ${k + 1}: distal CS earliest (eccentric)`);
    }
  }
  const lbbb = bbbStrip('avrt-lbbb'), rbbb = bbbStrip('avrt-rbbb');
  // Handbook values: VA 120 / RR 325 with LBBB, VA 100 / RR 305 without; RBBB RR 330 on both sides.
  assert.deepEqual([lbbb.m['VA QRS (LBBB)'], lbbb.m['RR (LBBB)'], lbbb.m['VA QRS'], lbbb.m.RR], [120, 325, 100, 305], 'LBBB: Tracing 6.5b values');
  assert.equal(lbbb.m['AH (LBBB)'], lbbb.m.AH, 'LBBB: AH unchanged');
  assert.equal(lbbb.m['RR (LBBB)'] - lbbb.m.RR, lbbb.m['VA QRS (LBBB)'] - lbbb.m['VA QRS'], 'LBBB: the RR change is the VA change');
  // Acceptance (WP28): the local VA pitfall is measurable: true VA longer with LBBB, local CS VA shorter.
  assert.ok(lbbb.m['VA QRS (LBBB)'] > lbbb.m['VA QRS'] && lbbb.m['VA CS 1-2 (LBBB)'] < lbbb.m['VA CS 1-2'], 'local VA pitfall: the CS VA moves against the true VA');
  assert.ok(lbbb.m['VA CS 1-2 (LBBB)'] < lbbb.m['VA QRS (LBBB)'] - 50, 'during LBBB the local CS VA is much shorter than the true VA');
  assert.ok(lbbb.v1.slice(0, 5).every((e) => e.amp < 0), 'LBBB: negative QRS in V1');
  assert.deepEqual([rbbb.m['RR (RBBB)'], rbbb.m.RR], [330, 330], 'RBBB: RR 330 before and after (Tracing 6.5c)');
  assert.deepEqual([rbbb.m['VA QRS (RBBB)'], rbbb.m['VA CS 1-2 (RBBB)']], [rbbb.m['VA QRS'], rbbb.m['VA CS 1-2']], 'RBBB: true and local VA unchanged');
  assert.ok(rbbb.v1.slice(0, 5).every((e) => e.amp > 0) && rbbb.v1.slice(5).every((e) => e.amp < 0), 'RBBB: upright V1 until the block resolves');
  for (const lang of ['tr', 'en']) {
    const ev = EP_CLIP_TEXT['avrt-lbbb'][lang].evidence;
    assert.match(ev, /6\.5B/);
    assert.match(ev, /50 ms/, `${lang}: the handbook's 50 ms`);
    assert.match(ev, /35 ms/, `${lang}: Kerr's 35 ms`);
    assert.match(ev, lang === 'tr' ? /QRS başlangıcından/ : /onset of the surface QRS/, `${lang}: measure from the QRS onset`);
    assert.match(ev, lang === 'tr' ? /AH'yi kısaltarak/ : /shortening the AH/, `${lang}: AH compensation`);
    assert.match(EP_CLIP_TEXT['avrt-rbbb'][lang].evidence, /6\.5C/);
  }
}
// WP28, Handbook 6.4C (Tracing 6.4c): typical AVNRT with 2:1 block below the node. Every H has its A (HA
// constant), alternate H have no V on any channel: H-H = A-A = TCL, V-V = 2 x TCL. The text sets it against 2:1 flutter.
{
  const r = epRecording('avnrt-2to1');
  assert.deepEqual([r.caseId, r.section], ['avnrt-typical', 'diagnosis']);
  const hs = r.events['his-d'].filter((e) => e.type === 'H'), vs = r.events['his-d'].filter((e) => e.type === 'V');
  assert.deepEqual([hs.length, vs.length], [7, 4], 'seven H, four V');
  const m = mOf(r);
  assert.equal(m['H-H'], m['A-A'], 'H-H = A-A');
  assert.equal(m['V-V'], 2 * m['H-H'], 'V-V = 2 x TCL');
  assert.equal(m['HA (V)'], m['HA (no V)'], 'HA constant on conducted and blocked beats');
  hs.forEach((h, k) => {
    const next = hs[k + 1]?.t ?? r.windowMs;
    assert.ok(r.events['his-d'].some((e) => e.type === 'A' && e.t > h.t && e.t < next), `H ${k + 1} followed by an A`);
    const anyV = Object.values(r.events).flat().some((e) => e.type === 'V' && e.t > h.t && e.t < h.t + 120);
    assert.equal(anyV, k % 2 === 0, `H ${k + 1}: ${k % 2 ? 'no V on any channel' : 'conducted'}`);
  });
  assert.equal(m.HV, 45, 'normal HV on the conducted beats');
  for (const lang of ['tr', 'en']) {
    const ev = EP_CLIP_TEXT['avnrt-2to1'][lang].evidence;
    assert.match(ev, /6\.4C/);
    assert.match(ev, /flutter/, `${lang}: compared with 2:1 flutter`);
    assert.match(ev, lang === 'tr' ? /izoelektrik/ : /isoelectric/, `${lang}: isoelectric baseline`);
    assert.match(ev, lang === 'tr' ? /P biçimi/ : /P morphology/, `${lang}: P morphology`);
  }
}

// WP45c (phase F47): the three wide QRS strips of ep-cases-dx2.js.
{
  const vOf = (r, ch) => r.events[ch].filter((e) => e.type === 'V').map((e) => e.t);
  const aOf = (r, ch) => r.events[ch].filter((e) => e.type === 'A').map((e) => e.t);
  const hOf = (r) => r.events['his-d'].filter((e) => e.type === 'H');
  const CS = ['cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12'];
  // Aberrant left atrial tachycardia (Handbook Figures 9a-9b): His before every QRS with the sinus HV of 50 ms,
  // 1:1 A:V, earliest A on CS 5-6 with every CS bipole within 10 ms, RA late; the sinus beat spreads HRA to CS 1-2.
  const at = epRecording('wct-rspv-at');
  assert.deepEqual([at.caseId, at.section], ['focal-at', 'diagnosis']);
  const mAt = mOf(at);
  assert.equal(mAt['HV (tachycardia)'], 50, 'handbook HV 50 ms');
  assert.equal(mAt['HV (tachycardia)'], mAt['HV (sinus)'], 'tachycardia HV = sinus HV');
  const atH = hOf(at), atV = vOf(at, 'his-d'), atHisA = aOf(at, 'his-d');
  assert.equal(atH.length, atV.length, 'a His for every V');
  assert.equal(atHisA.length, atV.length, '1:1 A:V');
  const atOnset = at.events['ecg-ii'].filter((e) => e.type === 'onset').map((e) => e.t);
  atOnset.forEach((q, k) => assert.equal(q - atH[k].t, 50, `beat ${k + 1}: His 50 ms before the QRS onset`));
  assert.equal(atOnset.length, atV.length);
  const atCs = CS.filter((ch) => at.events[ch]);
  for (let k = 1; k < atV.length; k++) {
    const ts = atCs.map((ch) => aOf(at, ch)[k]);
    assert.ok(Math.max(...ts) - Math.min(...ts) < 10, `AT beat ${k}: CS bipoles within 10 ms`);
    assert.equal(Math.min(...ts), aOf(at, 'cs-56')[k], `AT beat ${k}: CS 5-6 earliest`);
    assert.ok(aOf(at, 'hra')[k] > Math.max(...ts) && atHisA[k] > Math.max(...ts), `AT beat ${k}: HRA and His A after the CS`);
  }
  assert.ok(mAt['HRA → CS 1-2 (sinus)'] > 5 * mAt['CS 5-6 → CS 1-2 (tachycardia)'], 'sinus spreads, the AT is flat on the CS');
  const pII = at.events['ecg-ii'].filter((e) => e.type === 'P');
  assert.ok(pII.length === 5 && pII.every((p) => p.amp > 0), 'a P upright in II before every beat (high to low)');
  // Surface: narrow sinus QRS, wide QRS on every AT beat.
  assert.deepEqual(at.events['ecg-ii'].filter((e) => e.type === 'V').map((e) => e.sigma > 8), [false, true, true, true, true]);
  for (const lang of ['tr', 'en']) {
    const ev = EP_CLIP_TEXT['wct-rspv-at'][lang].evidence;
    assert.match(ev, /9a-9b/);
    assert.match(ev, /HV[^.]*50 ms/);
    assert.match(ev, lang === 'tr' ? /sağ üst pulmoner ven/ : /right upper pulmonary vein/);
    assert.match(ev, lang === 'tr' ? /10 mm/ : /10 mm/);
    assert.match(ev, lang === 'tr' ? /kavşak reentrisini dışlar/ : /rules out junctional reentry/);
    assert.equal(EP_COMPARE['wct-rspv-at'][lang].rows.length, 5, `${lang}: five Figure 9b steps`);
  }
  // Bystander pre-excitation (Handbook 6.8B): the QRS of the sinus strip (same H-delta), concentric A, and a
  // pathway block that narrows the QRS while A-A, H-H and HA stay the same.
  const by = epRecording('ap-lm-byst-avnrt');
  assert.deepEqual([by.caseId, by.section], ['ap-left-manifest', 'diagnosis']);
  const mBy = mOf(by), sinusPre = mOf(epRecording('ap-lm-sinus'));
  assert.equal(mBy['H-delta'], sinusPre['H-delta'], 'pre-excited QRS as in sinus (same H-delta)');
  assert.equal(mBy['A-A (wide)'], mBy['A-A (narrow)'], 'A-A unchanged by the pathway block');
  assert.equal(mBy['HA (wide)'], mBy['HA (narrow)'], 'HA unchanged by the pathway block');
  const byH = hOf(by).map((h) => h.t);
  assert.ok(byH.slice(1).every((t, k) => t - byH[k] === mBy['A-A (wide)']), 'H-H constant');
  const deltas = by.events['ecg-ii'].filter((e) => e.type === 'delta').map((e) => e.t);
  assert.equal(deltas.length, 3, 'pre-excited first three beats, narrow after the pathway block');
  assert.ok(deltas.every((d, k) => d > byH[k]), 'the His comes before the delta (antegrade His, short HV)');
  assert.equal(mBy['HV (narrow)'], 45, 'normal HV once the QRS narrows');
  for (let k = 0; k < 5; k++) assert.ok(aOf(by, 'cs-910')[k] < aOf(by, 'his-d')[k] && aOf(by, 'his-d')[k] < aOf(by, 'cs-12')[k], `beat ${k + 1}: concentric`);
  // Pathway-to-pathway (Handbook 6.8E): fully pre-excited every beat, earliest V at the lateral tricuspid annulus,
  // eccentric A (CS 1-2 first), retrograde passive His after the QRS onset, 1:1 (atrium and ventricle obligatory).
  const pp = epRecording('ap-p2p');
  assert.deepEqual([pp.caseId, pp.section], ['ap-left-manifest', 'diagnosis']);
  const ppV = vOf(pp, 'rv'), ppDelta = pp.events['ecg-ii'].filter((e) => e.type === 'delta').map((e) => e.t);
  assert.equal(ppDelta.length, ppV.length, 'every QRS fully pre-excited');
  ppDelta.forEach((d, k) => assert.ok(vOf(pp, 'abl-d')[k] < d, `beat ${k + 1}: lateral tricuspid annulus V before the delta`));
  assert.ok(hOf(pp).every((h, k) => h.retro && h.t > ppDelta[k]), 'His retrograde, after the QRS onset');
  const atrialChannels = ['hra', 'his-d', ...CS, 'abl-d'];
  const clusters = aOf(pp, 'cs-12').length;
  assert.equal(clusters, ppV.length + 1, 'every V followed by one atrial activation (the strip opens on one)');
  for (let k = 0; k < clusters; k++) {
    const seq = atrialChannels.map((ch) => [ch, aOf(pp, ch)[k]]).sort((a, b) => a[1] - b[1]).map(([ch]) => ch);
    assert.equal(seq[0], 'cs-12', `cycle ${k}: eccentric, CS 1-2 first`);
    assert.deepEqual(seq.filter((ch) => ch.startsWith('cs-')), ['cs-12', 'cs-34', 'cs-56', 'cs-78', 'cs-910'], `cycle ${k}: CS distal to proximal`);
  }
  assert.ok(mOf(pp)['CS 1-2 → His A'] > 0, 'His A after the distal CS');
  // Text and the in-circuit versus bystander card.
  for (const lang of ['tr', 'en']) {
    assert.match(EP_CLIP_TEXT['ap-lm-byst-avnrt'][lang].evidence, /6\.8B/);
    assert.match(EP_CLIP_TEXT['ap-p2p'][lang].evidence, /6\.8E/);
    assert.match(EP_CLIP_TEXT['ap-p2p'][lang].evidence, lang === 'tr' ? /eksantrik/ : /eccentric/);
    assert.equal(EP_COMPARE['ap-lm-byst-avnrt'], EP_COMPARE['ap-p2p'], 'one card for both pre-excited strips');
    const card = EP_COMPARE['ap-p2p'][lang];
    assert.equal(card.head.length, 4);
    assert.ok(card.rows.some((row) => row.filter((c) => c.includes('**')).length === 2), `${lang}: AV dissociation impossible with the pathway in the circuit`);
  }
  // Proof of antidromic AVRT (Handbook 6.8D, phase F48): a PAC from the ABL at the lateral mitral annulus, timed
  // after the septal A is committed, leaves the His-channel A unchanged and advances the next V; the tachycardia
  // goes on at its cycle; RB and distal His before the proximal His; fully pre-excited, concentric A, RV apex late.
  const ap = epRecording('ap-lm-anti-pac'), mAp = mOf(ap);
  assert.deepEqual([ap.caseId, ap.section, ap.circuit], ['ap-left-manifest', 'diagnosis', 'antidromic']);
  assert.equal(mAp['A-A (His)'], mAp.TCL, 'septal A unchanged by the PAC');
  assert.equal(mAp.TCL - mAp['V-V'], 35, 'next V advanced by 35 ms');
  assert.equal(mAp.TCL, mOf(epRecording('ap-lm-antidromic')).TCL, 'the case\'s antidromic tachycardia (same TCL)');
  const apS = ap.events['abl-d'].find((e) => e.type === 'S').t, apHisA = aOf(ap, 'his-d');
  assert.ok(apS > apHisA[2], 'stimulus after the septal A of its cycle (committed)');
  assert.ok(aOf(ap, 'abl-d')[2] === apS, 'the PAC captures the local atrium at the pathway insertion');
  const apRv = vOf(ap, 'rv');
  assert.equal(apRv[4] - apRv[3], mAp.TCL, 'reset: the TCL again after the advanced V');
  const apRb = ap.events.rb.filter((e) => e.type === 'RB').map((e) => e.t), apHp = ap.events['his-p'].filter((e) => e.type === 'H').map((e) => e.t);
  hOf(ap).forEach((h, k) => assert.ok(apRb[k] < h.t && h.t < apHp[k] && h.retro, `beat ${k + 1}: RB, distal His, proximal His (retrograde)`));
  const apDelta = ap.events['ecg-ii'].filter((e) => e.type === 'delta').map((e) => e.t);
  assert.equal(apDelta.length, apRv.length, 'every QRS fully pre-excited');
  apDelta.forEach((d, k) => assert.ok(apRv[k] - d > 20, `beat ${k + 1}: RV apex late against the QRS onset`));
  for (const k of [0, 1, 3]) assert.ok(aOf(ap, 'his-d')[k] < aOf(ap, 'cs-12')[k] && aOf(ap, 'cs-910')[k] < aOf(ap, 'cs-12')[k], `cycle ${k}: concentric A`);
  for (const lang of ['tr', 'en']) {
    const text = EP_CLIP_TEXT['ap-lm-anti-pac'][lang];
    assert.match(text.evidence, /6\.8D/);
    assert.match(text.evidence, /35 ms/);
    assert.match(text.evidence, /A-A \(His\) 320 ms/);
    assert.match(text.evidence, /17 ms/);
    assert.match(EP_COMPARE['ap-lm-antidromic'][lang].rows[3][1], /6\.8D/, `${lang}: antidromic vs VT card names the PAC criterion`);
  }
  assert.equal(EP_MANEUVERS['pac-antidromic'], DX_MANEUVERS['pac-antidromic'], 'PAC card merged');
}

// Section labels and the neutral prompt exist in both languages; no em dash anywhere.
for (const lang of ['tr', 'en']) {
  assert.ok(EP_SECTIONS.every((s) => EP_TEXT[lang].sections[s]), `${lang} section labels`);
  assert.ok(EP_TEXT[lang].neutralPrompt.length > 40 && EP_TEXT[lang].csCompare.length > 40, `${lang} prompts`);
  assert.ok(MANEUVER_RESULTS.every((r) => EP_TEXT[lang].results[r]), `${lang} result labels`);
}
for (const file of ['../../src/eps/ep-cases.js', '../../src/eps/ep-case-text.js', '../../src/eps/ep-cases-dx.js', '../../src/eps/ep-cases-dx2.js', '../../src/eps/ep-antidromic-pac.js', '../../src/eps/ep-case-text-dx.js', '../../src/eps/ep-egm.js']) {
  assert.ok(!readFileSync(new URL(file, import.meta.url), 'utf8').includes('\u2014'), `${file}: no em dash`);
}
console.log('PASS ep-cases: 95 recordings with event-measured calipers, WCT strips (aberrant RSPV AT with CS within 10 ms and HV 50, bystander pre-excited AVNRT with the sinus H-delta and a pathway block that leaves the cycle, pathway-to-pathway with eccentric A, antidromic PAC that advances the V with the septal A unchanged), handbook strips (His extrasystole, para-Hisian RV apex, infra-His VA jump, two-for-one, LBBB/RBBB in AVRT with the local VA pitfall, AVNRT with 2:1 infra-His block), AVNRT diagnostic AH jump/echo, AVNRT variants by His-channel AH/HA, separate mechanism/zone/conduction axes, neutral diagnosis texts, maneuver validity and post-ablation endpoints');
