import assert from 'node:assert/strict';
import { WCT_EXAMPLES, WCT_TEXT, WCT_SOURCE, wctRecording, wctMeasurements } from '../../src/eps/wct-entrain-recordings.js';
import { resolveRef } from '../../src/eps/ep-caliper.js';
import { buildLadder, inferLadderEvents } from '../../src/eps/ep-ladder.js';
import { epRecording, measure } from '../../src/eps/ep-cases.js';
import { EP_CLIP_TEXT } from '../../src/eps/ep-case-text.js';

for (const [id] of WCT_EXAMPLES) {
  const recording = wctRecording(id);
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
  for (const lang of ['tr', 'en']) assert.ok(WCT_TEXT[id][lang].length > 100, `${id} ${lang} text`);
}

// 1. WCT: sinus HV as reference, VT with retrograde His, AV dissociation and an early narrow capture beat (Ho figs 17-10, 17-17).
const wct = wctRecording('wct-vt-vs-svt');
const wctM = wctMeasurements(wct);
assert.equal(wct.mechanism, 'vt-scar');
assert.equal(wctM['HV (sinüs)'], 50, 'conducted sinus beat: HV 50 ms');
assert.equal(wctM['TCL (VT)'], 380, 'VT cycle length 380 ms');
assert.equal(wctM['V-H (VT retrograd)'], 40, 'VT: His after the V onset');
assert.equal(wctM['P-P (sinüs)'], 640, 'sinus P waves at their own rate');
assert.equal(wctM['HV (capture)'], 50, 'capture beat: normal HV');
const qrs = wct.events['ecg-ii'].filter((e) => e.type === 'V');
const capture = qrs.at(-1), lastVt = qrs.at(-2);
assert.ok(capture.t - lastVt.t < wctM['TCL (VT)'], 'capture beat comes early');
assert.ok(capture.sigma < lastVt.sigma, 'capture beat is narrower than the VT');
const sinusA = wct.events.hra.filter((e) => e.type === 'A').map((e) => e.t);
assert.ok(sinusA.every((t, i) => i === 0 || t - sinusA[i - 1] === wctM['P-P (sinüs)']), 'sinus A at a constant rate (the capture A included)');

// 2. Scar VT: a central isthmus site (Ho fig 20-11; Stevenson 1993).
const scar = wctRecording('scar-vt-entrain');
const scarM = wctMeasurements(scar);
assert.equal(scar.mechanism, 'vt-scar');
assert.equal(scarM.TCL, 400);
assert.equal(scarM.PCL, 370);
assert.equal(scarM['PPI−TCL'], 10, 'PPI - TCL <= 30 ms: in the circuit');
assert.ok(Math.abs(scarM['S-QRS − MDP-QRS']) <= 20, 'S-QRS matches EGM-QRS: not a bystander');
const ratio = scarM['S-QRS'] / scarM.TCL;
assert.ok(ratio >= 0.3 && ratio <= 0.5, `S-QRS / TCL ${ratio}: central isthmus`);
// Handbook ch. 7: the HV rule is for myocardial VT; bundle branch reentry is the named exception.
assert.match(WCT_TEXT['wct-vt-vs-svt'].tr, /miyokardiyal VT için/);
assert.match(WCT_TEXT['wct-vt-vs-svt'].tr, /[Dd]al bloğu reentrisi/);
assert.match(WCT_TEXT['wct-vt-vs-svt'].en, /applies to myocardial VT/);
assert.match(WCT_TEXT['wct-vt-vs-svt'].en, /bundle branch reentry/);
// The bbr-vt text agrees with its own recording: VT HV 95 against sinus 85, no "shorter" claim.
{
  const val = (r, label) => measure(r, r.calipers.find((c) => c.label === label));
  const hvVt = val(epRecording('bbr-vt'), 'HV (VT)'), hvSinus = val(epRecording('bbr-sinus'), 'HV');
  assert.ok(hvVt > hvSinus, 'BBR: VT HV longer than sinus here');
  for (const lang of ['tr', 'en']) {
    const text = EP_CLIP_TEXT['bbr-vt'][lang].evidence;
    assert.ok(text.includes(`${hvVt} ms`) && text.includes(`${hvSinus} ms`), `bbr-vt ${lang}: numbers match the strip`);
    assert.ok(!/kısadır veya benzerdir|similar to or shorter/.test(text), `bbr-vt ${lang}: no "shorter" claim`);
  }
}
for (const id of ['wct-vt-vs-svt', 'scar-vt-entrain', 'wct-vt-va-overdrive']) for (const lang of ['tr', 'en']) assert.ok(!/gizli/i.test(WCT_TEXT[id][lang]), `${id} ${lang}: "concealed", not "gizli"`);

// 3. VT with 1:1 retrograde VA, dissociated by HRA pacing faster than the VT (Handbook 7.3A, Figure 9c).
{
  const r = wctRecording('wct-vt-va-overdrive'), m = wctMeasurements(r);
  assert.equal(r.mechanism, 'vt-scar');
  assert.deepEqual([m['TCL (VT)'], m['VA (VT)'], m.PCL, m['A-A (pacing)'], m['V-V (pacing)'], m['VA (dönüş)'], m['ΔVA']], [380, 110, 340, 340, 380, 110, 0]);
  assert.ok(m['V-V − A-A'] > 15, 'atria faster than the ventricles: dissociated');
  const t = (ch, type) => r.events[ch].filter((e) => e.type === type).map((e) => e.t);
  const stims = t('hra', 'S'), vs = t('his-d', 'V'), hs = t('his-d', 'H');
  const hisA = t('his-d', 'A').filter((a) => !stims.some((s) => a - s === 40));   // not a paced capture
  // V-V constant through the pacing: the VT continues unaffected.
  assert.ok(vs.every((v, i) => i === 0 || v - vs[i - 1] === m['TCL (VT)']), 'V-V 380 throughout');
  // Every His is retrograde (after its V): the paced A block in the node, no H before any V.
  assert.ok(hs.every((h) => vs.some((v) => h - v > 0 && h - v <= 60)), 'His only after the V');
  // 1:1 VA outside pacing, concentric (His A before distal CS); during pacing every A is a paced capture.
  const retro = vs.filter((v) => hisA.some((a) => a - v === m['VA (VT)']));
  assert.ok(retro.length === 5 && retro.every((v) => v < stims[0] || v > stims.at(-1)), 'retrograde A before and after pacing only');
  for (const v of retro) assert.ok(t('cs-12', 'A').some((a) => a - (v + m['VA (VT)']) === 46), 'concentric retrograde A');
  assert.ok(stims.every((s) => t('hra', 'A').some((a) => a - s === 5)), 'every stimulus captures the HRA');
  assert.ok(t('hra', 'A').filter((a) => a > stims[0] && a < stims.at(-1) + 10).length === stims.length, 'no retrograde A during pacing');
  // The ladder reads the paced A as blocked in the node and the VT A as retrograde over the fast pathway.
  const ladder = buildLadder(inferLadderEvents(r.events, { mechanism: r.mechanism }), { until: r.windowMs });
  assert.equal(ladder.links.filter((l) => l.kind === 'block').length, stims.length, 'paced A blocked in the node');
  assert.equal(ladder.links.filter((l) => l.kind === 'retro-fast').length, retro.length, 'retrograde A over the node');
  for (const lang of ['tr', 'en']) {
    const text = WCT_TEXT['wct-vt-va-overdrive'][lang];
    assert.match(text, lang === 'tr' ? /1:1 VA ise VT'yi dışlamaz/ : /1:1 VA does not exclude VT/);
    assert.match(text, /7\.3A/); assert.match(text, /9c/);
    assert.ok(text.includes('340') && text.includes('380') && text.includes('110'), `${lang}: numbers match the strip`);
    assert.match(WCT_TEXT['wct-vt-va-overdrive'].label[lang], /Handbook of cardiac electrophysiology/);
  }
  assert.equal(WCT_TEXT['wct-vt-va-overdrive'].source, null, 'drawn after the handbook: no external link');
}

console.log(`PASS wct-entrain: ${WCT_EXAMPLES.length} recordings verified with event-derived calipers and ladder; VT with 1:1 VA dissociated by HRA pacing (A-A 340, V-V 380, VA 110 before and after, Handbook 7.3A)`);
