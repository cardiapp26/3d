// Advanced EP cases (EasyECG report phase D; sources and storyboard:
// research/EP_FAZ_BCD_KAYNAK_STORYBOARD.md section 3). Every teaching claim
// is read back from the events, not from stored numbers; the generic catalog
// invariants run in test-ep-cases.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EP_CASES, EP_CHANNELS, epRecording, epClips, measure, resolveRef } from '../../src/eps/ep-cases.js';
import { ADVANCED_CASES } from '../../src/eps/ep-cases-advanced.js';
import { EP_CASE_TEXT, EP_CLIP_TEXT, EP_ZONE_TEXT, EP_MANEUVERS, EP_COMPARE } from '../../src/eps/ep-case-text.js';
import { HV } from '../../src/eps/ep-beats.js';
import { activationSequence } from '../../src/eps/ep-activation-map.js';

const first = (r, ch, type, occ = 0) => resolveRef(r, { ch, type, occ });
const val = (r, label) => measure(r, r.calipers.find((c) => c.label === label));

// The three cases exist with separate axes, zone text and TR/EN names.
for (const c of ADVANCED_CASES) {
  assert.ok(EP_CASES.some((e) => e.id === c.id), `${c.id} in the catalog`);
  assert.ok(EP_ZONE_TEXT[c.pathwayZone], `${c.id} zone text`);
  for (const lang of ['tr', 'en']) assert.ok(EP_CASE_TEXT[c.id][lang].name && EP_CASE_TEXT[c.id][lang].endpoint);
}

// --- Para-Hisian focal AT -------------------------------------------------
{
  const svt = epRecording('pat-svt');
  // Long RP with the earliest A at the His; the surface P exists for the AT A.
  assert.ok(val(svt, 'VA') > 150, 'long RP');
  const seq = activationSequence(svt, 1);
  assert.equal(seq.find((r) => r.rel === 0).ch, 'his-p', 'earliest A at the His');
  assert.ok((svt.events['ecg-ii'] || []).some((e) => e.type === 'P'), 'surface P drawn');

  // His-refractory PVC leaves the A unchanged.
  const pvc = epRecording('pat-hispvc');
  assert.equal(val(pvc, 'A-A'), val(pvc, 'TCL'), 'A unchanged');

  // Overdrive: the atrial rate is unchanged during and after pacing (VA dissociation).
  const vop = epRecording('pat-vop-dissoc');
  assert.equal(val(vop, 'A-A (pacing)'), 420);
  assert.equal(val(vop, 'A-A (sonra)'), 420);

  // NCC mapping: the ABL A precedes the surface P onset by 15 ms (R20) and
  // matches the right para-Hisian A; the case text forbids a prescription.
  const map = epRecording('pat-ncc-map');
  assert.equal(val(map, 'ABL A → P'), 15);
  assert.ok(Math.abs(val(map, 'ABL A → His p A')) <= 5);
  assert.match(EP_CLIP_TEXT['pat-ncc-map'].tr.text, /reçete/);
  assert.equal(epRecording('pat-post').teachingNumbers.HV, 45, 'conduction preserved after the procedure');
}

// --- Left posterior fascicular VT ----------------------------------------
{
  const vt = epRecording('fvt-vt');
  // P1 base before apex in diastole; P2 apex before base presystolic; both precede the QRS.
  const p1b = first(vt, 'lv-sep-b', 'P1', 1), p1a = first(vt, 'lv-sep-a', 'P1', 1);
  const p2b = first(vt, 'lv-sep-b', 'P2', 1), p2a = first(vt, 'lv-sep-a', 'P2', 1);
  const qrs = first(vt, 'ecg-ii', 'V', 1);
  assert.ok(p1b.t < p1a.t && p1a.t < qrs.t, 'P1 base to apex, diastolic');
  assert.ok(p2a.t < p2b.t && p2b.t < qrs.t + 20, 'P2 apex to base, presystolic');
  // Retrograde His: the H comes after the QRS onset (negative HV).
  assert.equal(val(vt, 'QRS → H (VT)'), 22, 'retrograde His after the QRS onset');
  // AV dissociation: the sinus A rate is independent of the V rate.
  assert.equal(val(vt, 'A-A (sinüs)'), 880);
  assert.notEqual(val(vt, 'A-A (sinüs)') % val(vt, 'TCL'), 0);

  // Entrainment: P1 follows the paced cycle in the same direction, the VT
  // resumes at its own cycle, and the RV PPI exceeds the TCL.
  const en = epRecording('fvt-entrain');
  assert.equal(val(en, 'P1-P1 (pacing)'), 310);
  assert.equal(val(en, 'P1-P1 (sonra)'), 340);
  assert.equal(val(en, 'TCL'), 340);
  assert.ok(val(en, 'PPI') - val(en, 'TCL') > 40, 'RV outside the circuit');
  const eb = first(en, 'lv-sep-b', 'P1', 3), ea = first(en, 'lv-sep-a', 'P1', 3);
  assert.ok(eb.t < ea.t, 'orthodromic capture keeps the P1 direction');

  // Handbook 7.4C (phase F30): 2:1 retrograde VA (Tracing 7.4c), A-A twice the V-V.
  const va21 = epRecording('fvt-va21');
  const vCount = va21.events['lv-sep-a'].filter((e) => e.type === 'V').length;
  const aCount = va21.events.hra.filter((e) => e.type === 'A').length;
  assert.equal(aCount, Math.ceil(vCount / 2), '2:1 VA: one A per two V');
  assert.equal(val(va21, 'A-A'), 2 * val(va21, 'TCL'), 'A-A = 2 x TCL');
  // Verapamil: the cycle and the P1 → QRS lengthen by the same amount, then the VT stops and sinus conducts.
  const vera = epRecording('fvt-verapamil');
  assert.ok(val(vera, 'TCL (3)') > val(vera, 'TCL (1)'), 'cycle lengthens after verapamil');
  assert.equal(val(vera, 'P1 → QRS (4)') - val(vera, 'P1 → QRS (1)'), 45, 'the delay sits in the diastolic segment');
  assert.equal(val(vera, 'HV (sinüs)'), HV, 'sinus with normal conduction after termination');
  const lastVt = first(vera, 'ecg-ii', 'V', 3).t;
  assert.ok(!vera.events['lv-sep-b'].some((e) => e.type === 'P1' && e.t > lastVt), 'no P1 after the last VT beat');
  // Exit against entrance: P2 just before the QRS at the apical (exit) site, P1 in diastole at the basal site.
  const tgt = epRecording('fvt-targets');
  assert.ok(val(tgt, 'P2 → QRS (çıkış)') < 40 && val(tgt, 'P1 → QRS (giriş)') > 80, 'presystolic P2 at the exit, diastolic P1 near the entrance');
  for (const lang of ['tr', 'en']) {
    assert.match(EP_CLIP_TEXT['fvt-targets'][lang].text, /7\.4C/);
    assert.match(EP_CLIP_TEXT['fvt-targets'][lang].text, lang === 'tr' ? /moderatör bant/ : /moderator band/);
    assert.match(EP_CLIP_TEXT['fvt-verapamil'][lang].evidence, lang === 'tr' ? /öğretim örneğidir/ : /teaching illustration/);
    assert.ok(!/\d+\s*(mg|mL)\b/i.test(EP_CLIP_TEXT['fvt-verapamil'][lang].evidence), 'no doses');
  }

  // After ablation: normal HV and the antegrade Purkinje potential before the local V.
  const post = epRecording('fvt-post');
  assert.equal(val(post, 'HV'), 45);
  assert.ok(first(post, 'lv-sep-b', 'Pk', 0).t < first(post, 'lv-sep-b', 'V', 0).t);
}

// --- Bundle branch reentry VT ---------------------------------------------
{
  // Substrate: prolonged HV in sinus with an RB potential after the H.
  const sinus = epRecording('bbr-sinus');
  assert.ok(val(sinus, 'HV') > 55, 'prolonged sinus HV');
  assert.equal(val(sinus, 'H → RB'), 25);

  // VT: every V preceded by H then RB; atrium dissociated.
  const vt = epRecording('bbr-vt');
  for (let k = 0; k < 4; k++) {
    const h = first(vt, 'his-d', 'H', k), rb = first(vt, 'rb', 'RB', k), v = first(vt, 'ecg-ii', 'V', k);
    assert.ok(h.t < rb.t && rb.t < v.t, `beat ${k}: H then RB then V`);
  }
  assert.equal(val(vt, 'A-A (sinüs)'), 900, 'dissociated atrium');

  // The H-H change of one cycle reappears in the V-V of the same cycle.
  const wob = epRecording('bbr-hh-vv');
  assert.equal(val(wob, 'H-H (1)'), val(wob, 'V-V (1)'));
  assert.equal(val(wob, 'H-H (2)'), val(wob, 'V-V (2)'));
  assert.notEqual(val(wob, 'H-H (1)'), val(wob, 'H-H (2)'), 'the cycle length wobbles');

  // After right bundle ablation: no RB potential, longer HV, RBBB-type V1.
  const post = epRecording('bbr-post');
  assert.ok(!(post.events.rb || []).some((e) => e.type === 'RB'), 'RB potential gone');
  assert.ok(val(post, 'HV') > val(sinus, 'HV'), 'HV longer after ablation');
  assert.ok(first(post, 'ecg-v1', 'V', 0).amp > 0, 'RBBB-type V1');
  assert.match(EP_CLIP_TEXT['bbr-post'].tr.text, /interfasiküler/, 'interfascicular reentry pitfall');

  // WP3: the bbr-vt strip carries both HVs (VT 95 against sinus 85) once the VT stops with HPS block.
  assert.equal(val(vt, 'HV (VT)'), 95);
  assert.equal(val(vt, 'HV (sinüs)'), val(sinus, 'HV'), 'HV (sinus) on the VT strip equals the sinus strip');
  const lastV = first(vt, 'ecg-ii', 'V', 4), sinusH = first(vt, 'his-d', 'H', 5);
  assert.ok(sinusH.t - lastV.t > val(vt, 'TCL'), 'no H after the last VT V: termination by His-Purkinje block');
  assert.ok(first(vt, 'his-d', 'A', 2).t < sinusH.t, 'the H after termination is conducted from a sinus A');
  // Sinus LBBB with a long PR, drawn like the VT QRS (Tracing 7.4d-i).
  assert.ok(val(sinus, 'PR') > 200, 'long PR');
  const shape = (r, occ) => { const e = first(r, 'ecg-v1', 'V', occ); return [e.amp, e.sigma]; };
  assert.deepEqual(shape(sinus, 0), shape(vt, 1), 'sinus LBBB QRS identical to the VT QRS');

  // Induction (Tracing 7.4d-ii): the VH jumps after S2 and every later His has a fixed HV.
  const ind = epRecording('bbr-induction');
  assert.ok(val(ind, 'VH (S2)') - val(ind, 'VH (S1)') > 150, 'critical His-Purkinje delay after S2');
  assert.ok(first(ind, 'his-d', 'H', 3).t > first(ind, 'his-d', 'V', 3).t, 'the His appears after the V');
  assert.equal(val(ind, 'HV (1)'), val(ind, 'HV (2)'), 'fixed H-V relation once reentry runs');

  // Acceptance F30 (Tracing 7.4d-iii): "HV sabit, VH değişken". Every conducted beat keeps one HV; the
  // VH after the captured V* differs from every other VH; the tachycardia is slightly advanced.
  const per = epRecording('bbr-perturb');
  const hs = per.events['his-d'].filter((e) => e.type === 'H').map((e) => e.t);
  const vs = per.events['ecg-ii'].filter((e) => e.type === 'V').map((e) => e.t);
  const vStar = first(per, 'ecg-ii', 'V', 3).t;
  const conducted = vs.filter((t) => t !== vStar).map((v) => v - Math.max(...hs.filter((h) => h < v)));
  assert.equal(new Set(conducted).size, 1, `HV constant on every conducted beat: ${conducted}`);
  const vh = vs.slice(0, -1).map((v) => ({ v, vh: Math.min(...hs.filter((h) => h > v)) - v }));
  const others = vh.filter((x) => x.v !== vStar).map((x) => x.vh);
  assert.equal(new Set(others).size, 1, 'VH equal on the unperturbed beats');
  assert.notEqual(vh.find((x) => x.v === vStar).vh, others[0], 'V*H differs from the other VH');
  assert.equal(val(per, 'HV (önce)'), val(per, 'HV (sonra)'));
  assert.notEqual(val(per, 'V*H'), val(per, 'VH (önce)'));
  assert.ok(val(per, 'H-H (V*)') < val(vt, 'TCL'), 'the extrastimulus slightly advances the tachycardia');
  assert.ok(first(per, 'rv', 'S', 0).t < vStar, 'V* is the captured V');

  // Six-row criteria card on the BBR strips, reverse BBR named, book sections cited.
  for (const id of ['bbr-vt', 'bbr-hh-vv', 'bbr-induction', 'bbr-perturb']) for (const lang of ['tr', 'en']) assert.equal(EP_COMPARE[id][lang].rows.length, 6, `${id} ${lang}: six criteria`);
  for (const lang of ['tr', 'en']) {
    assert.match(EP_CLIP_TEXT['bbr-vt'][lang].evidence, lang === 'tr' ? /Ters formda.*RBBB/ : /reverse form.*RBBB/);
    assert.match(EP_CLIP_TEXT['bbr-perturb'][lang].evidence, /7\.4d-iii/);
    assert.match(EP_CLIP_TEXT['bbr-perturb'][lang].evidence, /130-140/);
    assert.match(EP_CLIP_TEXT['bbr-induction'][lang].evidence, /7\.4d-ii\b/);
    assert.match(EP_CLIP_TEXT['bbr-sinus'][lang].evidence, /220 ms/);
  }
}

// Clips exist per section; the entrain-rv card is complete; new channels are known.
assert.deepEqual(epClips('at-parahisian', 'diagnosis'), ['pat-svt']);
assert.equal(epClips('fascicular-vt', 'maneuver').length, 1);
assert.deepEqual(epClips('bbr-vt', 'diagnosis'), ['bbr-sinus', 'bbr-vt', 'bbr-hh-vv', 'bbr-induction', 'bbr-perturb']);
assert.deepEqual(epClips('fascicular-vt', 'diagnosis'), ['fvt-vt', 'fvt-va21', 'fvt-verapamil']);
assert.deepEqual(epClips('fascicular-vt', 'treatment'), ['fvt-targets', 'fvt-post']);
for (const lang of ['tr', 'en']) for (const key of ['name', 'goal', 'precondition', 'expected', 'inference', 'pitfall']) {
  assert.ok(EP_MANEUVERS['entrain-rv'][lang][key], `entrain-rv ${lang} ${key}`);
}
for (const id of ['rb', 'lv-sep-b', 'lv-sep-a']) assert.ok(EP_CHANNELS.some((c) => c.id === id && c.noElectrode), `${id} channel, no 3D electrode claimed`);

for (const file of ['../../src/eps/ep-cases-advanced.js']) {
  assert.ok(!readFileSync(new URL(file, import.meta.url), 'utf8').includes('\u2014'), `${file}: no em dash`);
}
console.log('PASS ep-advanced: para-Hisian AT (dissociation, NCC window), fascicular VT (P1/P2 directions, entrainment, 2:1 VA, verapamil, exit vs entrance, preserved conduction), BBR-VT (H before V, VT vs sinus HV, HPS-block termination, induction by VH delay, perturbation with HV constant and VH variable, six criteria, H-H leads V-V, post-ablation RBBB), all read from events');
