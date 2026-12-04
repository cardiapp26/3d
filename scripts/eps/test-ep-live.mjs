// Live EP laboratory model (src/ep-live-model.js): sinus intervals, the
// stimulator train, AV nodal jump and AVNRT induction from refractoriness,
// atypical AVNRT, orthodromic AVRT and PJRT, pre-excitation and pre-excited
// AF, focal AT, CTI flutter, scar VT, RF lesions, cardioversion and determinism. All values are read back
// from the generated events.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLiveHeart, planTrain, liveIntervals, LIVE_CASES } from '../../src/eps/ep-live-model.js';

const times = (e, ch, type) => (e[ch] || []).filter((x) => x.type === type).map((x) => x.t);
const run = (caseId, train, until) => { const h = createLiveHeart(caseId); h.stimulate(train); h.advanceTo(until); return h; };
const train = (site, s2, s1 = 600) => planTrain({ site, start: 1000, s1, n: 8, extras: [s2] });
const lastCl = (h, until) => { const v = times(h.events(until - 2000, until), 'rv', 'V'); return Math.round(v[v.length - 1] - v[v.length - 2]); };

// Stimulator: S1 × n then the coupled extrastimuli; 0 stops the list.
assert.deepEqual(planTrain({ site: 'hra', start: 100, s1: 500, n: 3, extras: [300, 0, 250] }).map((s) => s.t), [100, 600, 1100, 1400]);
assert.deepEqual(planTrain({ site: 'nope', start: 0, s1: 500, n: 3 }), []);

// Sinus: PP = RR 800, AH ~75, HV 45, no VA.
const sinus = run('normal', [], 6000);
const iv = liveIntervals(sinus.events(4000, 6000));
assert.equal(iv.pp, 800); assert.equal(iv.rr, 800); assert.equal(iv.hv, 45); assert.ok(iv.ah >= 70 && iv.ah <= 85, `AH ${iv.ah}`); assert.equal(iv.va, null);

// AVNRT substrate: S2 at 390 conducts over the fast pathway (no jump, no tachycardia);
// S2 at 370 meets a refractory fast pathway: slow-pathway AH jump and sustained typical AVNRT.
const ahOf = (h, k) => { const b = h.beats().filter((x) => x.origin === 'his' && x.v > 1000); return Math.round(b[k].h - b[k].aJunction); };
const noJump = run('avnrt-typical', train('hra', 390), 9000);
assert.ok(ahOf(noJump, 8) < 200, `S2 390: fast pathway AH ${ahOf(noJump, 8)}`);
assert.equal(lastCl(noJump, 9000), 800, 'S2 390: sinus resumes');
const induced = run('avnrt-typical', train('hra', 370), 9000);
assert.ok(ahOf(induced, 8) - ahOf(induced, 7) >= 50, `S2 370: AH jump ${ahOf(induced, 7)} -> ${ahOf(induced, 8)}`);
assert.ok(Math.abs(lastCl(induced, 9000) - 357) <= 5, `AVNRT CL ${lastCl(induced, 9000)}`);
const avnrt = liveIntervals(induced.events(7000, 9000));
assert.ok(avnrt.va != null && avnrt.va <= 50, `AVNRT VA ${avnrt.va} (septal VA well under 70 ms)`);
const lastA = (h, ch) => times(h.events(8200, 9000), ch, 'A').pop();
assert.ok(lastA(induced, 'his-d') < lastA(induced, 'cs-12'), 'AVNRT: concentric (His before distal CS)');

// Atrial ERP: an S2 inside it does not capture (no A follows the stimulus).
const refractory = run('avnrt-typical', train('hra', 200), 6000);
const s2 = times(refractory.events(0, 6000), 'hra', 'S').pop();
assert.ok(!times(refractory.events(s2, s2 + 60), 'hra', 'A').length, 'S2 inside the atrial ERP: no capture');

// Normal conduction: no extrastimulus induces a tachycardia.
for (const c of [450, 350, 300, 250]) assert.equal(lastCl(run('normal', train('hra', c), 9000), 9000), 800, `normal: S2 ${c} induces nothing`);

// Concealed left lateral pathway: ventricular S2 250 induces orthodromic AVRT, eccentric and with a long VA.
const ort = run('ort-left', train('rv', 250), 9000);
const ortIv = liveIntervals(ort.events(7000, 9000));
assert.ok(lastCl(ort, 9000) > 280 && lastCl(ort, 9000) < 380, `ORT CL ${lastCl(ort, 9000)}`);
assert.ok(ortIv.va >= 100, `ORT VA ${ortIv.va}`);
assert.ok(lastA(ort, 'cs-12') < lastA(ort, 'his-d'), 'ORT: eccentric (distal CS first)');
// In sinus rhythm the pathway is concealed: no retrograde A after the V.
assert.equal(liveIntervals(run('ort-left', [], 6000).events(4000, 6000)).va, null);

// Manifest pathway: pre-excited sinus beats (short HV, delta on II).
const wpw = run('wpw-left', [], 6000);
assert.ok(liveIntervals(wpw.events(4000, 6000)).hv < 25, 'WPW: short HV');
assert.ok(times(wpw.events(0, 6000), 'ecg-ii', 'delta').length >= 5, 'WPW: delta wave every beat');

// Cardioversion ends the tachycardia; sinus resumes.
const shocked = run('avnrt-typical', train('hra', 370), 7000);
shocked.cardiovert(7000); shocked.advanceTo(12000);
assert.equal(lastCl(shocked, 12000), 800, 'cardioversion: sinus rhythm');

// ---- Phase 2 substrates ----
const rrs = (h, a, b) => { const v = times(h.events(a, b), 'rv', 'V'); return v.slice(1).map((x, i) => Math.round(x - v[i])); };
const aSeqEarliest = (h, from, to) => { const chs = ['hra', 'his-d', 'cs-910', 'cs-56', 'cs-12']; const last = Object.fromEntries(chs.map((c) => [c, times(h.events(from, to), c, 'A').pop()])); return chs.reduce((a, b) => (last[a] <= last[b] ? a : b)); };

// Atypical AVNRT: ventricular pacing, retrograde over the slow pathway; long VA, CS ostium earliest.
const atyp = run('avnrt-atypical', train('rv', 330), 9000);
const atypIv = liveIntervals(atyp.events(7000, 9000));
assert.ok(lastCl(atyp, 9000) > 380 && lastCl(atyp, 9000) < 450 && atypIv.va > 200, `atypical AVNRT ${lastCl(atyp, 9000)} VA ${atypIv.va}`);
assert.equal(aSeqEarliest(atyp, 8400, 9000), 'cs-910', 'atypical AVNRT: CS ostium earliest');
// In sinus rhythm the antegrade wave collides in the slow pathway: no echo.
assert.equal(liveIntervals(run('avnrt-atypical', [], 6000).events(4000, 6000)).va, null);

// Slow-slow AVNRT (Handbook 4.5D, WP19): an atrial S2 inside the fast-pathway ERP goes down the
// slow pathway and back up a second slow limb; on the His channel both AH and HA are long, unlike
// typical (HA very short) and atypical fast-slow (AH short). Classified by AH/HA, not VA alone.
const haOf = (iv) => iv.hv + iv.va;   // His-channel H to the retrograde A of the same beat
assert.equal(lastCl(run('avnrt-slow-slow', train('hra', 390), 9000), 9000), 800, 'slow-slow: S2 390 over the fast pathway, nothing induced');
const ss = run('avnrt-slow-slow', train('hra', 370), 9000);
const ssIv = liveIntervals(ss.events(7000, 9000));
assert.ok(Math.abs(lastCl(ss, 9000) - 350) <= 5, `slow-slow CL ${lastCl(ss, 9000)}`);
assert.ok(Math.abs(ssIv.ah - 220) <= 10 && Math.abs(haOf(ssIv) - 130) <= 10, `slow-slow AH ${ssIv.ah} HA ${haOf(ssIv)}`);
assert.ok(ss.beats().filter((b) => b.v > 7000 && b.origin === 'his').every((b) => b.h - b.aJunction > 200), 'slow-slow: every beat down the slow pathway');
assert.equal(aSeqEarliest(ss, 8400, 9000), 'cs-910', 'slow-slow: CS ostium earliest');
const typIv = liveIntervals(run('avnrt-typical', train('hra', 370), 9000).events(7000, 9000));
assert.ok(typIv.ah > haOf(typIv) && haOf(typIv) < 100, `typical: long AH ${typIv.ah}, short HA ${haOf(typIv)}`);
assert.ok(atypIv.ah < haOf(atypIv), `atypical fast-slow: short AH ${atypIv.ah}, long HA ${haOf(atypIv)}`);
assert.ok(ssIv.va > typIv.va && ssIv.va < atypIv.va && haOf(ssIv) > haOf(typIv) + 40 && ssIv.ah > atypIv.ah + 80, 'slow-slow: intermediate VA, long AH and HA');
assert.equal(liveIntervals(run('avnrt-slow-slow', [], 6000).events(4000, 6000)).va, null, 'slow-slow: no echo in sinus rhythm');
// Slow-pathway ablation removes both slow limbs: not inducible afterwards.
const ssRf = run('avnrt-slow-slow', train('hra', 370), 8000);
ssRf.rfStart('slow-pathway', 8000); ssRf.advanceTo(14000);
assert.equal(ssRf.status().sp, false, 'slow pathway ablated');
ssRf.stimulate(planTrain({ site: 'hra', start: 14500, s1: 600, n: 8, extras: [370] })); ssRf.advanceTo(22000);
assert.ok(!rrs(ssRf, 19500, 22000).some((x) => Math.abs(x - 350) <= 20), 'slow-slow: not inducible after slow-pathway ablation');

// PJRT: long VA over a decremental posteroseptal pathway.
const pj = run('pjrt', train('hra', 280), 9000);
assert.ok(liveIntervals(pj.events(7000, 9000)).va > 180, 'PJRT: long VA');
assert.equal(aSeqEarliest(pj, 8400, 9000), 'cs-910', 'PJRT: posteroseptal earliest');

// Focal AT: a burst at 400 does not trigger, at 300 the focus runs at 380 with eccentric activation.
assert.equal(lastCl(run('at-focal', planTrain({ site: 'hra', start: 1000, s1: 400, n: 8 }), 9000), 9000), 800);
const at = run('at-focal', planTrain({ site: 'hra', start: 1000, s1: 300, n: 8 }), 9000);
assert.ok(at.status().atActive && rrs(at, 7000, 9000).every((x) => Math.abs(x - 380) <= 2), 'AT at 380');
assert.equal(aSeqEarliest(at, 8400, 9000), 'cs-12', 'AT: distal CS earliest');
// Focus ablation ends it (cardioversion by mechanism: the F31 block below).
at.rfStart('la-focus', 9000); at.advanceTo(17000);
assert.ok(!at.status().atActive && rrs(at, 14500, 17000).every((x) => x === 800), 'focus ablation: sinus');

// Typical flutter: rapid atrial pacing, atrial 240 with 2:1 conduction; F waves; CTI ablation ends it.
const fl = run('flutter-cti', planTrain({ site: 'hra', start: 1000, s1: 250, n: 8 }), 9000);
assert.ok(fl.status().flutterActive, 'flutter induced');
assert.deepEqual([...new Set(rrs(fl, 7000, 9000))], [480], '2:1 conduction');
assert.ok(times(fl.events(7000, 9000), 'ecg-ii', 'F').length >= 7, 'saw-tooth F waves');
fl.rfStart('cti', 9000); fl.advanceTo(15000);
assert.ok(!fl.status().flutterActive && !fl.status().flutter, 'CTI ablation');
fl.stimulate(planTrain({ site: 'hra', start: 15500, s1: 250, n: 8 })); fl.advanceTo(22000);
assert.ok(!fl.status().flutterActive, 'not inducible after CTI block');

// Scar VT: RV S2 + S3; wide beats at 380 with AV dissociation; cardioversion ends it.
const vt = run('vt-scar', planTrain({ site: 'rv', start: 1000, s1: 600, n: 8, extras: [280, 260] }), 12000);
assert.ok(vt.status().vtActive, 'VT induced');
const vtBeats = vt.beats().filter((b) => b.v > 7000);
assert.ok(vtBeats.filter((b) => b.origin === 'vt').length > vtBeats.length * 0.7, 'mostly VT beats');
assert.equal(liveIntervals(vt.events(10000, 12000)).pp, 800, 'sinus A continues: AV dissociation');
assert.equal(lastCl(run('vt-scar', train('rv', 300), 9000), 9000), 800, 'single S2 does not induce VT');
vt.cardiovert(12000); vt.advanceTo(16000);
assert.ok(!vt.status().vtActive && lastCl(vt, 16000) === 800, 'VT cardioverted');

// Pre-excited AF: rapid atrial pacing in WPW; irregular, mostly pre-excited RR.
const af = run('wpw-left', planTrain({ site: 'hra', start: 1000, s1: 240, n: 10 }), 12000);
assert.ok(af.status().afActive, 'AF induced');
const afRr = rrs(af, 7000, 12000);
assert.ok(new Set(afRr).size >= 4 && Math.max(...afRr) - Math.min(...afRr) > 40, `irregular RR ${afRr.join(',')}`);
assert.ok(af.beats().filter((b) => b.v > 7000 && b.origin === 'ap').length >= afRr.length * 0.5, 'mostly pre-excited');

// RF: slow pathway ablation ends AVNRT (junctional beat during RF) and makes it non-inducible.
const sp = run('avnrt-typical', train('hra', 370), 8000);
sp.rfStart('slow-pathway', 8000); sp.advanceTo(12500); sp.rfStop(); sp.advanceTo(14000);
assert.ok(sp.beats().some((b) => b.v > 8000 && b.v < 12100 && b.aJunction == null && b.origin === 'his'), 'junctional beat during RF');
assert.ok(!sp.status().sp && rrs(sp, 13000, 14000).every((x) => x > 700), 'AVNRT ended');
sp.stimulate(planTrain({ site: 'hra', start: 14500, s1: 600, n: 8, extras: [340] })); sp.advanceTo(23000);
assert.equal(lastCl(sp, 23000), 800, 'non-inducible after slow-pathway ablation');
// RF stopped early: no lesion. Wrong site: no effect. Compact node: complete AV block, escape rhythm.
const early = run('avnrt-typical', [], 3000); early.rfStart('slow-pathway', 3000); early.advanceTo(5000); early.rfStop(); early.advanceTo(9000);
assert.ok(early.status().sp && early.lesions().length === 0, 'RF stopped before 4 s: no lesion');
const wrong = run('ort-left', train('rv', 250), 8000); wrong.rfStart('posteroseptal', 8000); wrong.advanceTo(13000);
assert.equal(wrong.lesions()[0].effect, null); assert.ok(lastCl(wrong, 13000) < 400, 'ORT continues after RF at the wrong site');
const block = run('normal', [], 2000); block.rfStart('compact-node', 2000); block.advanceTo(12000);
// Block in the compact node: narrow junctional escape from the His at 1500 (40/min), HV as in sinus,
// no AH (no atrial wavefront brought it down) and no retrograde A (the block is above the His).
assert.ok(block.status().avBlock && rrs(block, 7000, 12000).every((x) => x === 1500), `complete AV block, junctional escape at 1500: ${rrs(block, 7000, 12000)}`);
const escapes = block.beats().filter((b) => b.v > 7000);
assert.ok(escapes.length >= 3 && escapes.every((b) => b.origin === 'his' && b.h != null && b.v - b.h === 45 && b.aJunction == null), 'narrow escapes, each preceded by a His (HV 45)');
const blockIv = liveIntervals(block.events(10000, 12000));
assert.equal(blockIv.pp, 800, 'atria continue at the sinus rate');
assert.equal(blockIv.hv, 45, 'escape HV equals the sinus HV');
assert.equal(blockIv.ah, null, 'no AH for a junctional escape');
assert.equal(blockIv.va, null, 'a dissociated sinus A after the escape is not read as VA');
assert.ok(times(block.events(7000, 12000), 'his-d', 'A').length > 0 && block.events(7000, 12000)['his-d'].filter((e) => e.type === 'A').every((e) => e.origin === 'sinus'), 'no retrograde A');

// Retrograde nodal VA is decremental: RV S1 600 + S2 from 400 down to the retrograde fast-pathway ERP,
// the VA lengthens smoothly (at least 40 ms, no step of a jump) with a concentric sequence, then blocks.
const s2Retro = (caseId, c) => {
  const h = run(caseId, train('rv', c), 6500);   // S1 x 8 from 1000 at 600, S2 at about 5600
  const e = h.events(0, 6500);
  const sT = times(e, 'rv', 'S').pop();
  const v = (e.rv || []).find((x) => x.type === 'V' && x.origin === 'rv' && x.t >= sT && x.t < sT + 30);
  const firstA = (ch) => (e[ch] || []).find((x) => x.type === 'A' && x.t > v.t && x.t < v.t + 350 && x.origin !== 'sinus');
  return { his: firstA('his-d'), cs12: firstA('cs-12'), v };
};
const curve = [];
for (let c = 400; c >= 250; c -= 10) {
  const r = s2Retro('normal', c);
  if (!r.his) break;
  assert.equal(r.his.origin, 'avn-fast', `S2 ${c}: retrograde over the fast pathway`);
  assert.ok(r.his.t < r.cs12.t, `S2 ${c}: concentric (His before distal CS)`);
  curve.push({ c, va: Math.round(r.his.t - r.v.t) });
}
assert.ok(curve.length >= 8 && curve[curve.length - 1].c <= 310, `VA conducts down to the retrograde ERP: ${JSON.stringify(curve)}`);
for (let i = 1; i < curve.length; i++) {
  const step = curve[i].va - curve[i - 1].va;
  assert.ok(step >= 0 && step < 50, `smooth decrement, no jump: ${JSON.stringify(curve)}`);
}
assert.ok(curve[curve.length - 1].va - curve[0].va >= 40, `nodal VA rises at least 40 ms: ${JSON.stringify(curve)}`);
assert.ok(!s2Retro('normal', curve[curve.length - 1].c - 10).his, 'VA block below the retrograde ERP');
// A concealed left lateral pathway keeps a flat VA (eccentric, distal CS first) over the same couplings.
const apVa = [400, 360, 330, 300].map((c) => { const r = s2Retro('ort-left', c); assert.ok(r.cs12.t < r.his.t, `ORT S2 ${c}: eccentric`); return Math.round(r.cs12.t - r.v.t); });
assert.ok(Math.max(...apVa) - Math.min(...apVa) <= 5, `pathway VA flat: ${apVa}`);

// ---- WP22 (Handbook 4.3, ch. 2): retrograde His on RV paced beats, VH and HA, two causes of a VA jump ----
{
  const retroH = (h, v) => h.events(0, 7000)['his-d'].find((e) => e.type === 'H' && e.retro && Math.abs(e.v - v.t) < 1);
  const split = (caseId, c) => {
    const r = s2Retro(caseId, c), h = run(caseId, train('rv', c), 6500), H = retroH(h, r.v);
    const e = h.events(0, 6500), csA = (e['cs-910'] || []).find((x) => x.type === 'A' && x.t > r.v.t && x.t < r.v.t + 350 && x.origin !== 'sinus');
    return { ...r, vh: H ? Math.round(H.t - r.v.t) : null, ha: H && r.his ? Math.round(r.his.t - H.t) : null, va: r.his ? Math.round(r.his.t - r.v.t) : null, cs910: csA, h, H };
  };
  // Every RV paced beat draws a small retrograde His on His d (VH 70 ms), after its V; VA = VH + HA.
  const n400 = split('normal', 400);
  assert.ok(n400.H && n400.H.amp < 0.5 && n400.vh === 70 && n400.va === n400.vh + n400.ha, `normal RV beat: VH ${n400.vh} HA ${n400.ha} VA ${n400.va}`);
  // Below the retrograde fast-pathway ERP the H is still there without an A: VA block in the node, not below it.
  const nBlock = split('normal', 290);
  assert.ok(nBlock.H && !nBlock.his, 'normal S2 290: retrograde H, no A (nodal VA block)');
  // A retrograde His is never read as the H of an HV interval.
  const hvOf = (retro) => liveIntervals({ 'his-d': [{ type: 'V', t: 800 }, { type: 'H', t: 900, retro }, { type: 'V', t: 1000 }] }).hv;
  assert.deepEqual([hvOf(undefined), hvOf(true)], [100, null], 'no HV from a retrograde His');

  // Infra-His VA jump (4.3B): inside the right bundle's retrograde ERP the His moves out of the V (VH +90),
  // the HA does not lengthen; the retrograde sequence stays nodal, His first.
  const ih340 = split('retro-infrahis', 340), ih330 = split('retro-infrahis', 330);
  assert.equal(ih340.vh, 70); assert.equal(ih330.vh, 160, 'VH jumps by the transseptal detour');
  assert.ok(ih330.va - ih340.va >= 50, `infra-His VA jump ${ih340.va} -> ${ih330.va}`);
  assert.ok(ih330.ha <= ih340.ha, `HA does not lengthen: ${ih340.ha} -> ${ih330.ha}`);
  assert.ok(ih330.his.origin === 'avn-fast' && ih330.his.t < ih330.cs12.t, 'infra-His: still His first, concentric');
  assert.ok(split('retro-infrahis', 250).his, 'infra-His: the delayed His protects the node, VA conducts down to the VERP');
  assert.deepEqual([350, 330].map((c) => split('normal', c).vh), [70, 70], 'normal substrate: no infra-His jump');

  // Dual retrograde AV nodal pathways (4.3A): at the retrograde fast-pathway ERP the VA jumps by at least
  // 50 ms in the HA (VH unchanged), CS 9-10 earliest; an 'atypical' echo V' comes back down the fast pathway.
  const d340 = split('avnrt-retro-dual', 340), d330 = split('avnrt-retro-dual', 330);
  assert.ok(d340.his.origin === 'avn-fast' && d340.his.t < d340.cs910.t, 'S2 340: fast pathway, His first');
  assert.ok(d330.va - d340.va >= 50, `dual pathway VA jump ${d340.va} -> ${d330.va}`);
  assert.equal(d330.his.origin, 'avn-slow'); assert.ok(d330.cs910.t < d330.his.t, 'after the jump CS 9-10 is earlier than the His A');
  assert.ok(d330.vh === d340.vh && d330.ha - d340.ha >= 50, `jump in the HA: VH ${d340.vh}/${d330.vh}, HA ${d340.ha}/${d330.ha}`);
  const after = (h, from, ch, type) => h.events(from, from + 1200)[ch].filter((e) => e.type === type);
  const echoH = after(d330.h, d330.v.t, 'his-d', 'H').filter((e) => !e.retro);
  assert.equal(echoH.length, 1, 'one V\' echo');
  assert.ok(echoH[0].path === 'fast' && Math.abs(echoH[0].aj + 15 - d330.his.t) < 1, 'the echo goes down the fast pathway from the slow-pathway A');
  assert.equal(after(d330.h, d330.v.t, 'his-d', 'A').filter((e) => e.origin !== 'sinus').length, 1, 'no second retrograde A: the echo stops at one beat');
  assert.ok(after(d330.h, d330.v.t, 'rv', 'V').some((e) => e.origin === 'his' && e.t - d330.v.t < 500), 'the V\' follows within 500 ms');
  assert.ok(!split('avnrt-retro-dual', 290).his && split('avnrt-retro-dual', 290).H, 'S2 290: both pathways block (H, no A)');
  // The retrograde-only slow pathway conducts nothing down: no AH jump, no echo in sinus rhythm.
  assert.equal(liveIntervals(run('avnrt-retro-dual', [], 6000).events(4000, 6000)).va, null, 'dual retro: no echo in sinus rhythm');
  for (const c of [380, 340, 310]) assert.ok(run('avnrt-retro-dual', train('hra', c), 7500).beats().filter((b) => b.v > 5000 && b.origin === 'his').every((b) => b.h - b.aJunction < 200), `dual retro: atrial S2 ${c} has no slow-pathway AH`);
}

// Determinism: same case and train, same events.
assert.deepEqual(run('avnrt-typical', train('hra', 340), 6000).events(0, 6000), run('avnrt-typical', train('hra', 340), 6000).events(0, 6000));
assert.ok(Object.keys(LIVE_CASES).length >= 4);

for (const f of ['../../src/eps/ep-live-model.js', '../../src/eps/ep-live-panel.js']) assert.ok(!readFileSync(new URL(f, import.meta.url), 'utf8').includes('\u2014'), `${f}: no em dash`);
console.log('PASS ep-live: stimulator, sinus, AH jump/AVNRT, atypical AVNRT, slow-slow AVNRT by AH/HA, ORT, PJRT, WPW and pre-excited AF, focal AT (survives DC), CTI flutter 2:1, scar VT with AV dissociation, RF lesions (slow pathway, CTI, focus, wrong site, compact node block with junctional escape), decremental retrograde nodal VA vs flat pathway VA, retrograde His on RV beats (VH/HA, infra-His and dual retrograde nodal VA jumps, atypical V\' echo), cardioversion, determinism');

// Handbook 7.2A: a closely coupled RV extrastimulus gives a repetitive ventricular response
// (paced shape, RV electrogram at QRS onset), never counted as VT induction.
{
  const { RVR_WINDOW } = await import('../../src/eps/ep-live-model.js');
  const vErp = 240;
  const rvrAt = (s2, caseId = 'normal') => {
    const h = run(caseId, planTrain({ site: 'rv', start: 3000, s1: 600, n: 8, extras: [s2] }), 9000);
    return h.events(3000, 9000).rv.filter((e) => e.type === 'V' && e.origin === 'rvr');
  };
  assert.equal(rvrAt(400).length, 0, 'a late extrastimulus gives no repetitive response');
  assert.equal(rvrAt(vErp + RVR_WINDOW - 10).length, 1, 'within the window: one beat');
  assert.equal(rvrAt(vErp + 5).length, 2, 'closer than half the window: two beats');
  const vt = rvrAt(vErp + 5, 'vt-scar');
  assert.ok(vt.length <= 2, 'never a run of three or more');
  const h = run('normal', planTrain({ site: 'rv', start: 3000, s1: 600, n: 8, extras: [vErp + 5] }), 9000);
  const ev = h.events(3000, 9000), rvr = ev.rv.find((e) => e.origin === 'rvr');
  const qrs = ev['ecg-ii'].filter((e) => e.type === 'V').find((e) => Math.abs(e.t - rvr.t) < 30);
  assert.equal(Math.round(qrs.t - rvr.t), 0, 'RV electrogram at QRS onset');
}

// Handbook 5.2A-C (Tracings 5.2a, 5.2c), F16: a concealed left lateral pathway with septal transit from the
// RV apex. An auto-decremented RV S2 from 400 goes concentric (node first), eccentric at S2 380 (nodal
// decrement lets the pathway win), late concentric at S2 300 (inside the pathway's retrograde ERP, the node
// conducts with decrement), then VA block in the node. Rows name the sequence; the coach sums it up.
// Handbook 6.1: after an atrial induction the coach reports the AH of the initiating beat.
{
  const { planProgrammed, placeDrive, driveStart, analyzeDrive, driveEnds, markJumps, summarizeProgrammed } = await import('../../src/eps/ep-live-stim.js');
  const { notesAfterRun } = await import('../../src/eps/ep-live-coach.js');
  const { LIVE_TEXT, LIVE_CASE_TEXT } = await import('../../src/eps/ep-live-text.js');
  const prog = (caseId, site, s2 = 400, s1 = 600) => {
    const heart = createLiveHeart(caseId);
    heart.advanceTo(2500);
    const rows = [];
    for (const p of planProgrammed({ site, s1, n: 8, extras: [s2], step: 10, limit: 200 })) {
      const now = heart.now();
      const d = placeDrive(p, driveStart(heart.events(now - 3000, now), now, p.site, p.s1));
      heart.stimulate(d.stims); heart.advanceTo(d.end);
      const r = analyzeDrive(heart.events(d.stims[0].t - 100, d.end), d);
      rows.push(r);
      if (driveEnds(r)) break;
    }
    return { rows: markJumps(rows), sum: summarizeProgrammed(rows) };
  };
  const p = LIVE_CASES['ort-left-shift'].ap;
  assert.equal(p.rvDelay, 50, 'septal transit about 50 ms (Handbook 5.2A)');
  assert.ok(p.erp > LIVE_CASES['ort-left-shift'].vErp && p.erp > LIVE_CASES['ort-left-shift'].fp.retroErp, 'pathway retrograde ERP above the VERP and the nodal one');

  const shift = prog('ort-left-shift', 'rv');
  const at = (c) => shift.rows.find((r) => r.coupling === c);
  assert.equal(at(400).retro, 'avn-fast'); assert.equal(at(400).seq, 'concentric'); assert.equal(at(400).earliest, 'his-d');
  assert.equal(at(380).retro, 'ap-left'); assert.equal(at(380).seq, 'eccentric'); assert.equal(at(380).earliest, 'cs-12', 'S2 380: eccentric, distal CS first (Tracing 5.2a)');
  assert.ok(at(380).seqShift && !at(380).jump, 'a route change is not read as a VA jump');
  assert.equal(at(300).retro, 'avn-fast', 'S2 300: concentric again (Tracing 5.2c)'); assert.ok(at(300).seqShift);
  assert.ok(at(300).va - at(400).va >= 50, `late concentric: VA ${at(400).va} -> ${at(300).va}`);
  assert.ok(at(300).vh === at(400).vh && at(300).ha > at(400).ha, 'the delay is in the node (HA), the VH unchanged');
  assert.deepEqual(shift.sum.sequence.map((s) => [s.seq, s.from]), [['concentric', 400], ['eccentric', 380], ['concentric', 300]], 'concentric -> eccentric -> late concentric');
  assert.ok(shift.sum.vaBlock != null && shift.sum.vaBlock < 300, `then VA block (${shift.sum.vaBlock})`);
  assert.ok(shift.rows.find((r) => r.coupling === shift.sum.vaBlock).vh != null, 'VA block in the node: an H but no A');
  assert.equal(shift.sum.jump, null, 'no VA jump reported');
  // Concentric beats are ordered His before distal CS; eccentric ones the other way.
  const order = shift.rows.filter((r) => r.retro).every((r) => (r.seq === 'eccentric') === (r.earliest === 'cs-12'));
  assert.ok(order, 'earliest channel matches the sequence on every row');

  const notes = notesAfterRun(shift.rows, shift.sum);
  assert.deepEqual(notes.map((n) => n.key), ['vaSequence']);
  assert.deepEqual(notes[0].segments.map((s) => s.late), [false, false, true], 'the concentric return is late');
  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang];
    const coach = t.coach.vaSequence(notes[0]);
    assert.match(coach, /5\.2A-C/);
    assert.match(coach, lang === 'tr' ? /S2 380 ms'de eksantrik, en erken A CS 1-2.*S2 300 ms'de yeniden konsantrik ama geç \(VA \d+ ms, başta \d+\).*VA blok S2 \d+ ms/ : /at S2 380 ms eccentric, earliest A CS 1-2.*at S2 300 ms concentric again but late \(VA \d+ ms, \d+ at first\).*VA block at S2 \d+ ms/);
    assert.match(t.progRow(at(380)), lang === 'tr' ? /eksantrik \(en erken A CS 1-2: aksesuar yol\)$/ : /eccentric \(earliest A CS 1-2: accessory pathway\)$/);
    assert.match(t.progRow(at(300)), lang === 'tr' ? /yeniden konsantrik \(His en erken: AV düğüm\)$/ : /concentric again \(His earliest: AV node\)$/);
    assert.doesNotMatch(t.progRow(at(400)), /konsantrik|concentric/, 'an unchanged nodal row stays as it was');
    assert.match(t.progSum(shift.sum), lang === 'tr' ? /dizilim: konsantrik → eksantrik \(S2 380\) → konsantrik \(S2 300\)/ : /sequence: concentric → eccentric \(S2 380\) → concentric \(S2 300\)/);
    assert.ok(LIVE_CASE_TEXT['ort-left-shift'][lang].hints.some((h) => /5\.2c/i.test(h)));
  }
  // Without a nodal route (ort-left) the sequence never changes and the note stays vaEccentric.
  const ecc = prog('ort-left', 'rv');
  assert.equal(ecc.sum.sequence.length, 1);
  assert.equal(notesAfterRun(ecc.rows.filter((r) => !r.sustained), summarizeProgrammed(ecc.rows.filter((r) => !r.sustained)))[0].key, 'vaEccentric');
  // ORT stays inducible from the atrium in the new case; the coach reports the initiating AH.
  const ort = prog('ort-left-shift', 'hra');
  assert.ok(ort.sum.induced != null, 'atrial S2 induces ORT');
  const onset = notesAfterRun(ort.rows, ort.sum)[0].onset;
  assert.ok(onset.ah > onset.ref && onset.obvious && onset.refCoupling === 400, `ORT onset AH ${JSON.stringify(onset)}`);
  const avnrtOnset = notesAfterRun(...Object.values(prog('avnrt-typical', 'hra')))[0].onset;
  assert.ok(avnrtOnset.obvious && avnrtOnset.rise >= 50, `AVNRT onset: critical AH prolongation ${JSON.stringify(avnrtOnset)}`);
  for (const lang of ['tr', 'en']) {
    const c = LIVE_TEXT[lang].coach;
    assert.match(c.induced({ label: 'S2', coupling: 370, onset: avnrtOnset }), lang === 'tr' ? /Başlatan vurunun AH'si \d+ ms \(S2 400 ms'de \d+ ms; \+\d+\): belirgin AH uzaması.*6\.1/ : /AH of the initiating beat \d+ ms \(\d+ ms at S2 400; \+\d+\): obvious AH prolongation.*6\.1/);
    // An onset without obvious AH prolongation (Handbook 6.1C) argues against AVNRT and AVRT.
    assert.match(c.induced({ label: 'S2', coupling: 300, onset: { ah: 120, ref: 114, refCoupling: 400, rise: 6, obvious: false } }), lang === 'tr' ? /\+6\): belirgin AH uzaması yok.*AT lehine.*6\.1C/ : /\+6\): no obvious AH prolongation.*Favours AT.*6\.1C/);
    assert.doesNotMatch(c.inducedOnDrug({ label: 'S2', coupling: 300, onset: null }), /AH/, 'no AH sentence without a reading');
  }
  // Induction on the first drive (the train itself, as focal AT from S1 300) has no initiating AH to report.
  assert.equal(notesAfterRun(...Object.values(prog('at-focal', 'hra', 400, 300)))[0].onset, null);
  console.log('PASS ep-live F16: concentric -> eccentric (S2 380) -> late concentric (S2 300) -> nodal VA block on ort-left-shift, rows name each sequence, coach sums it up; initiating AH after an atrial induction');
}

// Handbook 5.4 (Tracing 5.4), F19: a manifest posteroseptal pathway whose antegrade ERP is longer than the
// AV node's. An auto-decremented HRA S2 from 400 stays pre-excited down to S2 300; at S2 290 (the book's
// S2) the delta is lost and orthodromic AVRT starts on that same beat: narrow QRS, CS ostium before the
// His, sustained. Below the nodal ERP nothing conducts. The rows mark the loss, the coach names it.
{
  const { planProgrammed, placeDrive, driveStart, analyzeDrive, driveEnds, markJumps, summarizeProgrammed } = await import('../../src/eps/ep-live-stim.js');
  const { notesAfterRun } = await import('../../src/eps/ep-live-coach.js');
  const { LIVE_TEXT, LIVE_CASE_TEXT } = await import('../../src/eps/ep-live-text.js');
  const c = LIVE_CASES['ort-manifest-ps'];
  assert.ok(c.ap.ante && c.ap.insertion === 'aps', 'manifest posteroseptal pathway');
  assert.ok(c.ap.erp > c.fp.erp, 'antegrade pathway ERP longer than the AV nodal ERP (the reverse of wpw-left)');
  assert.ok(LIVE_CASES['wpw-left'].ap.erp < LIVE_CASES['wpw-left'].fp.erp, 'wpw-left unchanged');

  // Sinus: every beat pre-excited, the His inside the QRS (after the delta onset), positive lead I.
  const sin = run('ort-manifest-ps', [], 6000).events(2000, 6000);
  const deltas = sin['ecg-ii'].filter((e) => e.type === 'delta');
  assert.equal(deltas.length, times(sin, 'rv', 'V').length, 'delta on every sinus beat');
  const hd = deltas.map((d) => times(sin, 'his-d', 'H').find((h) => Math.abs(h - d.t) < 80) - d.t);
  assert.ok(hd.every((x) => x > 10 && x < 40), `H after the delta onset ${hd}`);
  assert.ok(sin['ecg-i'].filter((e) => e.type === 'V').every((e) => e.amp > 0), 'septal pathway: positive lead I');

  // Single S2 per coupling: delta present at 300, lost with sustained ORT from 290 to the nodal ERP, nothing below.
  const s2Beat = (s2) => {
    const tr = train('hra', s2), h = run('ort-manifest-ps', tr, 9000), last = tr[tr.length - 1].t, e = h.events(last, 9000);
    const vs = times(e, 'rv', 'V');
    return { h, e, last, delta: e['ecg-ii'].some((d) => d.type === 'delta' && d.t < last + 200), vs, ort: vs.length >= 8 && lastCl(h, 9000) < 400 };
  };
  for (const s2 of [400, 350, 300]) { const b = s2Beat(s2); assert.ok(b.delta && !b.ort, `S2 ${s2}: pre-excited, no tachycardia`); }
  for (const s2 of [290, 270, 250]) {
    const b = s2Beat(s2);
    assert.ok(!b.delta && b.ort, `S2 ${s2}: delta lost and ORT started on the same beat`);
    assert.equal(b.e['ecg-ii'].filter((d) => d.type === 'delta').length, 0, `S2 ${s2}: narrow ORT, no delta`);
    const iv = liveIntervals(b.h.events(7000, 9000));
    assert.ok(iv.va >= 80 && iv.va <= 130 && iv.rr > 260 && iv.rr < 340, `S2 ${s2}: ORT VA ${iv.va}, CL ${iv.rr}`);
    const firstA = (ch) => b.e[ch].find((a) => a.type === 'A' && a.origin === 'ap-ps').t;
    assert.ok(firstA('cs-910') < firstA('his-d'), `S2 ${s2}: first retrograde A at the CS ostium before the His`);
  }
  const blocked = s2Beat(240);
  assert.ok(!blocked.ort && times(blocked.e, 'his-d', 'H').every((h) => h > blocked.last + 400), 'S2 240: below the nodal ERP, no conduction');

  // The tachycardia is node dependent (adenosine ends it) and pathway dependent (posteroseptal RF ends it and removes the delta).
  const ade = s2Beat(290).h; ade.giveBolus('adenosine', 9000); ade.advanceTo(18000);
  assert.equal(lastCl(ade, 18000), 800, 'adenosine bolus ends the ORT, sinus resumes');
  const rf = s2Beat(290).h; rf.rfStart('posteroseptal', 9000); rf.advanceTo(18000);
  assert.equal(lastCl(rf, 18000), 800, 'posteroseptal RF ends the ORT');
  assert.equal(rf.events(15000, 18000)['ecg-ii'].filter((d) => d.type === 'delta').length, 0, 'no delta after ablation');

  // Programmed run: rows read the delta, the inducing row marks its loss, the coach names it.
  const heart = createLiveHeart('ort-manifest-ps');
  heart.advanceTo(2500);
  const rows = [];
  for (const p of planProgrammed({ site: 'hra', s1: 600, n: 8, extras: [400], step: 10, limit: 200 })) {
    const now = heart.now();
    const d = placeDrive(p, driveStart(heart.events(now - 3000, now), now, p.site, p.s1));
    heart.stimulate(d.stims); heart.advanceTo(d.end);
    const r = analyzeDrive(heart.events(d.stims[0].t - 100, d.end), d);
    rows.push(r);
    if (driveEnds(r)) break;
  }
  const marked = markJumps(rows), sum = summarizeProgrammed(rows);
  assert.equal(sum.induced, 290, 'induced at S2 290 (Tracing 5.4)');
  assert.ok(marked.slice(0, -1).every((r) => r.delta && !r.deltaLost && !r.sustained), 'pre-excited and no tachycardia down to S2 300');
  const ind = marked[marked.length - 1];
  assert.ok(ind.sustained && !ind.delta && ind.deltaLost, 'the inducing row: delta lost and tachycardia started');
  const note = notesAfterRun(marked, sum)[0];
  assert.equal(note.key, 'induced');
  assert.deepEqual(note.delta, { lostAt: 290, lastAt: 300 });
  // Pre-excited S2 beats lose their H in the QRS: no AH there, and no AV nodal ERP is reported from them.
  assert.ok(marked.slice(0, -1).every((r) => r.ah == null) && ind.ah > 100, `AH only on the non-pre-excited beat (${ind.ah})`);
  assert.equal(sum.nodeErp, null, 'a pre-excited beat without an H is not AV nodal block');
  assert.equal(note.onset, null, 'no reference AH before it');
  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang];
    assert.match(t.coach.induced(note), lang === 'tr' ? /S2 290 ms'de delta kayboldu ve taşikardi aynı vuruda başladı \(S2 300'de hâlâ preeksite\).*5\.4/ : /At S2 290 ms the delta was lost and the tachycardia started on the same beat \(still pre-excited at S2 300\).*5\.4/);
    assert.match(t.progRow(marked[0]), lang === 'tr' ? /A-H ölçülemez \(H preeksite QRS içinde\), delta \(yoldan iletim\)$/ : /A-H not measurable \(H inside the pre-excited QRS\), delta \(over the pathway\)$/);
    assert.match(t.progRow(ind), lang === 'tr' ? /^S2 290: A-H \d+, delta kayboldu \(yolda antegrad blok\), echo, taşikardi başladı$/ : /^S2 290: A-H \d+, delta lost \(antegrade block in the pathway\), echo, tachycardia started$/);
    assert.ok(LIVE_CASE_TEXT['ort-manifest-ps'][lang].hints.some((h) => /5\.4/.test(h) && /290/.test(h)));
  }
  // A concealed pathway or a node-only case never reads a delta; its induced note carries none.
  const avnrt = notesAfterRun(...Object.values((() => { const h = createLiveHeart('ort-left-shift'); h.advanceTo(2500); const rs = []; for (const p of planProgrammed({ site: 'hra', s1: 600, n: 8, extras: [400], step: 10, limit: 200 })) { const now = h.now(); const d = placeDrive(p, driveStart(h.events(now - 3000, now), now, p.site, p.s1)); h.stimulate(d.stims); h.advanceTo(d.end); const r = analyzeDrive(h.events(d.stims[0].t - 100, d.end), d); rs.push(r); if (driveEnds(r)) break; } assert.ok(rs.every((r) => !r.delta)); return { rows: markJumps(rs), sum: summarizeProgrammed(rs) }; })()))[0];
  assert.equal(avnrt.delta, null, 'no delta reading without pre-excitation');
  console.log('PASS ep-live F19: manifest posteroseptal pathway (AP ERP > nodal ERP): S2 pre-excited to 300, delta lost with sustained ORT at 290 (Tracing 5.4), none below the nodal ERP; rows and coach name the loss of delta');
}

// F28 (WP32b, Handbook 7.3, 7.3B, 7.4A, 8.4A): the induced scar VT gets a 12-lead snapshot that agrees with the
// live strip (I and II negative, V1 positive), is named by the terminal QRS in V1 and is classified against the
// patient's clinical VT: clinical only when all 12 leads resemble it.
{
  const { INDUCED_VT, CLINICAL_VTS, CLINICAL_IDS, LEAD_MATCH_R, characterize, vtEcg, compareVt, gradeVtAnswer, pickClinical, v1Terminal } = await import('../../src/eps/ep-live-vt12.js');
  const { LEADS, polarity } = await import('../../src/eps/ecg12.js');
  const { LIVE_TEXT, LIVE_CASE_TEXT } = await import('../../src/eps/ep-live-text.js');
  const { VT_MORPH_TEXT } = await import('../../src/eps/ves-loc-text.js');
  const ind = characterize(INDUCED_VT);
  assert.equal(LEADS.length, 12);
  for (const l of LEADS) assert.equal(ind.ecg.sampled.leads[l].length, ind.ecg.sampled.t.length, `lead ${l} sampled`);
  assert.deepEqual(['I', 'II', 'V1'].map((l) => polarity(ind.ecg.sampled.leads[l])), ['-', '-', '+'], 'the 12-lead matches the live strip of the scar VT');
  assert.ok(ind.qrs > 140 && ind.qrs < 200, `scar VT QRS ${ind.qrs} ms (> 140, Handbook 7.4A)`);
  assert.equal(ind.bundle, 'rbbb', 'V1 terminal positive: RBBB morphology');
  assert.ok(!ind.axis.inferior && ind.axis.deg < -90, `superior axis ${ind.axis.deg}`);
  // A negative V1 terminal portion is LBBB morphology.
  assert.equal(v1Terminal(vtEcg(CLINICAL_VTS['lbbb-superior'].lobes)), 'lbbb');
  assert.equal(LEAD_MATCH_R, 0.9);
  // Clinical against nonclinical: the same VT resembles in all 12 leads; the other RBBB exit shares the V1 name but not
  // the inferior leads; the LBBB record differs in V1 itself.
  const cmp = Object.fromEntries(CLINICAL_IDS.map((id) => [id, compareVt(ind.ecg, vtEcg(CLINICAL_VTS[id].lobes))]));
  assert.ok(cmp.same.same && cmp.same.matched === 12 && cmp.same.score >= 95, `same: ${cmp.same.matched}/12, ${cmp.same.score} %`);
  assert.equal(characterize(CLINICAL_VTS['rbbb-inferior'].lobes).bundle, 'rbbb');
  assert.ok(characterize(CLINICAL_VTS['rbbb-inferior'].lobes).axis.inferior);
  assert.ok(!cmp['rbbb-inferior'].same && ['II', 'III', 'aVF'].every((l) => cmp['rbbb-inferior'].mismatched.includes(l)), `rbbb-inferior mismatched ${cmp['rbbb-inferior'].mismatched}`);
  assert.ok(!cmp['lbbb-superior'].same && cmp['lbbb-superior'].mismatched.includes('V1'));
  for (const id of CLINICAL_IDS) {
    assert.equal(cmp[id].same, CLINICAL_VTS[id].clinical, `${id}: 12/12 exactly when clinical`);
    const truth = CLINICAL_VTS[id].clinical ? 'clinical' : 'nonclinical', other = truth === 'clinical' ? 'nonclinical' : 'clinical';
    assert.deepEqual(gradeVtAnswer(truth, id), { choice: truth, truth, correct: true });
    assert.equal(gradeVtAnswer(other, id).correct, false);
  }
  assert.equal(pickClinical(() => 0.2), 'same');
  assert.equal(pickClinical(() => 0.7), 'lbbb-superior');
  assert.ok(CLINICAL_IDS.includes(pickClinical()));
  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang].vt12, card = VT_MORPH_TEXT[lang];
    for (const k of ['title', 'snap', 'compare', 'idle', 'needVt', 'question', 'clinical', 'nonclinical', 'correct', 'wrong']) assert.ok(typeof t[k] === 'string' && t[k], `${lang} vt12.${k}`);
    for (const id of CLINICAL_IDS) assert.ok(t.verdict[id], `${lang} verdict ${id}`);
    assert.match(t.readout({ ...ind, cl: 380 }), lang === 'tr' ? /QRS \d+ ms \(> 140 ms.*V1 terminali pozitif: RBBB morfolojisi.*superior.*siklus 380 ms/ : /QRS \d+ ms \(> 140 ms.*V1 terminal positive: RBBB morphology.*superior.*cycle 380 ms/);
    assert.match(t.compared(cmp['rbbb-inferior']), lang === 'tr' ? /^\d\/12 derivasyon benzer .*benzemeyen: .*II, III/ : /^\d\/12 leads resemble .*unlike: .*II, III/);
    assert.match(t.compared(cmp.same), /^12\/12/);
    assert.match(t.needVt, /7\.2B/);
    assert.match(t.verdict['rbbb-inferior'], lang === 'tr' ? /RBBB.*klinik dışı/ : /RBBB.*nonclinical/);
    assert.equal(card.points.length, 6);
    assert.match(card.points.join(' '), lang === 'tr' ? /V1.*son bölüm.*pozitifse.*RBBB.*negatifse.*LBBB/ : /terminal portion of the QRS in V1: positive.*RBBB.*negative.*LBBB/);
    assert.match(card.points.join(' '), /> 140 ms/);
    assert.match(card.source, /7\.3B.*159.*7\.4A.*164.*8\.4A/);
    assert.ok(LIVE_CASE_TEXT['vt-scar'][lang].hints.some((h) => /12/.test(h) && /7\.3B/.test(h)));
  }
  console.log('PASS ep-live F28: induced scar VT 12-lead (I, II negative, V1 positive; QRS > 140 ms, RBBB by the V1 terminal, superior axis), compared lead by lead with the clinical VT: 12/12 only for the same VT, the other RBBB exit fails the inferior leads, the LBBB record fails V1; graded clinical vs nonclinical; bilingual box and V1 naming card (Handbook 7.3B, 7.4A, 8.4A)');
}

// F29, Handbook 7.3D (pp. 161-162): pace-termination of scar VT. A burst ladder from TCL - 20 shortened by 10 ms
// per attempt entrains at 360-330 ms and ends the VT at 320 ms; two timed extrastimuli end it; a ramp ends it;
// aggressive pacing (captures under 70% of the TCL) accelerates it instead (Agresif burst hızlandırır), and the
// accelerated VT needs cardioversion. Tracing 7.3d: an eight-beat 280 ms burst (78% of the TCL) terminates.
{
  const { planBurstLadder, analyzeVtPacing, LADDER } = await import('../../src/eps/ep-live-stim.js');
  const { RAMP_FLOOR } = await import('../../src/eps/ep-live-model.js');
  const { LIVE_TEXT, LIVE_CASE_TEXT } = await import('../../src/eps/ep-live-text.js');
  const vtRunning = () => run('vt-scar', planTrain({ site: 'rv', start: 1000, s1: 600, n: 8, extras: [280, 260] }), 9000);
  const deliverVt = (h, stims, span = 4000) => { h.stimulate(stims); const until = stims[stims.length - 1].t + span; h.advanceTo(until); return analyzeVtPacing(h.events(stims[0].t - 3000, until), stims); };
  const burst = (start, cl, n = LADDER.beats) => planTrain({ site: 'rv', start, s1: cl, n });

  // Ramp trains: each interval `ramp` ms shorter, never below the floor; ramp 0 is the plain S1 train.
  assert.deepEqual(planTrain({ site: 'rv', start: 0, s1: 340, n: 4, ramp: 10 }).map((s) => s.t), [0, 340, 670, 990]);
  const steep = planTrain({ site: 'rv', start: 0, s1: 230, n: 5, ramp: 20 }).map((s) => s.t);
  assert.deepEqual(steep.slice(1).map((t, i) => t - steep[i]), [230, 210, RAMP_FLOOR, RAMP_FLOOR]);
  assert.deepEqual(planTrain({ site: 'rv', start: 0, s1: 300, n: 3, ramp: 0 }).map((s) => s.t), [0, 300, 600]);
  assert.deepEqual(planBurstLadder(380).slice(0, 5), [360, 350, 340, 330, 320]);
  assert.equal(planBurstLadder(380).at(-1), 200);
  assert.deepEqual(planBurstLadder(0), []);

  // The ladder on one running VT: continues until the first cycle that ends it.
  const h = vtRunning();
  const ladder = [];
  let at = 9100;
  for (const cl of planBurstLadder(380)) {
    const r = deliverVt(h, burst(at, cl));
    ladder.push([cl, r.outcome]);
    at = h.now() + 137;
    if (r.outcome !== 'continues') break;
  }
  assert.deepEqual(ladder, [[360, 'continues'], [350, 'continues'], [340, 'continues'], [330, 'continues'], [320, 'terminated']], `ladder ${JSON.stringify(ladder)}`);
  assert.ok(!h.status().vtActive && lastCl(h, h.now()) === 800, 'sinus after the terminating burst');

  // Every phase: 300-270 ms bursts and the book's 280 ms burst end it; 265 ms and shorter accelerate it.
  for (const offset of [13, 97, 211, 333]) {
    for (const cl of [300, 280, 270]) {
      const r = deliverVt(vtRunning(), burst(9000 + offset, cl));
      assert.equal(r.outcome, 'terminated', `burst ${cl} @${offset}`);
    }
    for (const cl of [265, 260, 250]) {
      const hv = vtRunning(), r = deliverVt(hv, burst(9000 + offset, cl));
      assert.equal(r.outcome, 'accelerated', `aggressive burst ${cl} @${offset}: ${JSON.stringify(r)}`);
      assert.ok(r.cl === 280 && r.tcl === 380 && r.minCl < 0.7 * r.tcl && hv.status().vtAccelerated, `accelerated VT ${JSON.stringify(r)}`);
    }
  }
  const book = deliverVt(vtRunning(), burst(9050, 280));
  assert.deepEqual({ outcome: book.outcome, pacedCl: book.pacedCl, beats: book.beats, ramp: book.ramp, ratio: book.ratio }, { outcome: 'terminated', pacedCl: 280, beats: 8, ramp: false, ratio: 74 });

  // Two timed extrastimuli (each within 320 ms of the V before) end it: a large excitable gap.
  {
    const hx = vtRunning();
    const lastVt = hx.events(8000, 9000).rv.filter((e) => e.type === 'V' && e.origin === 'vt').pop().t - 40;
    const es = [{ t: lastVt + 300, site: 'rv' }, { t: lastVt + 600, site: 'rv' }];
    assert.equal(deliverVt(hx, es).outcome, 'terminated', 'double extrastimuli');
    const one = vtRunning(), lv = one.events(8000, 9000).rv.filter((e) => e.type === 'V' && e.origin === 'vt').pop().t - 40;
    one.stimulate([{ t: lv + 300, site: 'rv' }]); one.advanceTo(14000);
    assert.ok(one.status().vtActive, 'a single extrastimulus resets but does not end it');
  }

  // Ramp: gentle (340 → 280) ends it; aggressive (300, -20) runs under 70% of the TCL and accelerates it.
  const gentle = deliverVt(vtRunning(), planTrain({ site: 'rv', start: 9100, s1: 340, n: 8, ramp: 10 }));
  assert.deepEqual([gentle.outcome, gentle.ramp, gentle.pacedCl, gentle.minCl], ['terminated', true, 340, 280]);
  assert.equal(deliverVt(vtRunning(), planTrain({ site: 'rv', start: 9100, s1: 300, n: 8, ramp: 20 })).outcome, 'accelerated');

  // The accelerated VT: pacing no longer ends it; cardioversion does, and the VT re-induced runs at 380 again.
  const acc = vtRunning();
  deliverVt(acc, burst(9100, 260));
  const tries = deliverVt(acc, burst(acc.now() + 50, 250));
  assert.ok(acc.status().vtAccelerated && tries.outcome !== 'terminated', 'pacing does not end the accelerated VT');
  acc.cardiovert(acc.now()); acc.advanceTo(acc.now() + 3000);
  assert.ok(!acc.status().vtActive && !acc.status().vtAccelerated, 'cardioversion');
  acc.stimulate(planTrain({ site: 'rv', start: acc.now() + 200, s1: 600, n: 8, extras: [280, 260] })); acc.advanceTo(acc.now() + 9000);
  assert.ok(acc.status().vtActive && !acc.status().vtAccelerated && lastCl(acc, acc.now()) === 380, 're-induced at 380');

  // No VT before the train: no readout.
  assert.equal(analyzeVtPacing(run('normal', [], 4000).events(0, 4000), burst(3000, 300)), null);

  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang], hints = LIVE_CASE_TEXT['vt-scar'][lang].hints.join(' ');
    assert.ok(typeof t.ramp === 'string' && t.ramp && /10/.test(t.rampTag(10)));
    for (const outcome of ['terminated', 'accelerated', 'continues']) assert.match(t.vtPace({ ...book, outcome, cl: 280 }), /7\.3D/);
    assert.match(t.vtPace({ ...book, outcome: 'accelerated', cl: 280 }), lang === 'tr' ? /hızlandı \(siklus 280 ms\).*kardiyoversiyon/ : /accelerated \(cycle 280 ms\).*cardioversion/);
    assert.match(t.vtPace({ ...book, outcome: 'terminated' }), /ICD/);
    assert.match(hints, lang === 'tr' ? /burst merdiveni.*≤ 320 ms.*iki ekstrauyarı.*Rampa.*hızlandır.*ICD.*7\.3d/ : /burst ladder.*≤ 320 ms.*Two well-timed extrastimuli.*Ramp.*accelerate.*ICD.*7\.3d/);
    assert.doesNotMatch(hints, /TCL − 80/);
  }
  console.log('PASS ep-live F29: VT pace-termination (Handbook 7.3D): burst ladder 360-330 entrains and 320 ms terminates, the 280 ms burst of Tracing 7.3d terminates, double extrastimuli and a gentle ramp terminate, aggressive bursts and ramps under 70% of the TCL accelerate the VT to 280 ms (agresif burst hızlandırır), which only cardioversion ends; bilingual readout, ramp button and hints');
}

// Handbook 3.2A-B (pp. 57-58, Tracing 3.2), F31: one left atrial focus, three mechanisms, the same protocols,
// three different answers. Micro-reentry starts with one atrial extrastimulus, ends with one and is entrained
// (PPI fixed whatever the pacing cycle, short near the circuit); triggered activity needs a burst, is not
// entrained (the return follows the paced cycle) and a second burst accelerates it with AV block and the same
// sequence; an automatic focus is started by neither, only by isoproterenol, overdrive suppresses it (late
// return, warm-up) and it survives cardioversion, which ends the other two. Adenosine: AV block in all three.
{
  const { analyzeOverdrive } = await import('../../src/eps/ep-live-maneuvers.js');
  const { readBolus } = await import('../../src/eps/ep-live-model.js');
  const { LIVE_TEXT, LIVE_CASE_TEXT } = await import('../../src/eps/ep-live-text.js');
  const AT_IDS = ['at-microreentry', 'at-focal', 'at-automatic'];
  const aCycles = (h, a, b, ch = 'cs-12') => { const x = times(h.events(a, b), ch, 'A'); return x.slice(1).map((t, i) => Math.round(t - x[i])); };
  const s2 = (id) => run(id, train('hra', 290), 9000);
  const burst = (id) => run(id, planTrain({ site: 'hra', start: 1000, s1: 300, n: 8 }), 9000);
  const running = (id) => { const h = id === 'at-micro' ? s2('at-microreentry') : id === 'at-automatic' ? createLiveHeart(id) : burst(id); if (id === 'at-automatic') { h.setDrug('iso', true); h.advanceTo(9000); } return h; };
  const heartOf = (id) => running(id === 'at-microreentry' ? 'at-micro' : id);
  // Focus activation times (the focus fires 10 ms before its distal CS A).
  const focusTimes = (h, a, b) => times(h.events(a, b), 'cs-12', 'A').map((t) => t - 10);
  // One atrial extrastimulus coupled 250 ms to the next focus discharge.
  const extra = (h) => { const f = focusTimes(h, h.now() - 1500, h.now()).pop(); let t = f; while (t + 248 < h.now() + 50) t += aCycles(h, h.now() - 1500, h.now())[0]; h.stimulate([{ t: t + 248, site: 'hra' }]); h.advanceTo(h.now() + 4000); return h; };
  // Atrial overdrive from a site at TCL - offset, 12 captures, read with the maneuver analyser.
  const overdrive = (h, site, offset) => {
    const ch = site === 'hra' ? 'hra' : 'cs-12', tcl = aCycles(h, h.now() - 2000, h.now()).pop(), last = times(h.events(h.now() - 1000, h.now()), ch, 'A').pop();
    const cl = tcl - offset, stims = Array.from({ length: 12 }, (_, i) => ({ t: last + tcl + cl * (i + 1), site }));
    h.stimulate(stims); h.advanceTo(stims.at(-1).t + 3500);
    return analyzeOverdrive(h.events(stims[0].t - 3000, h.now()), stims);
  };

  // Induction: a single extrastimulus starts only micro-reentry; a burst starts micro-reentry and the triggered
  // focus; nothing paced starts the automatic one, isoproterenol does.
  assert.deepEqual(AT_IDS.map((id) => s2(id).status().atActive), [true, false, false], 'S1 600 + S2 290');
  assert.deepEqual(AT_IDS.map((id) => burst(id).status().atActive), [true, true, false], 'burst 300 x 8');
  const iso = createLiveHeart('at-automatic'); iso.setDrug('iso', true); iso.advanceTo(9000);
  assert.ok(iso.status().atActive && aCycles(iso, 7000, 9000).every((c) => c === 374), `automatic AT on isoproterenol, cycle 374 ${aCycles(iso, 7000, 9000)}`);
  assert.equal(aSeqEarliest(iso, 8400, 9000), 'cs-12', 'same left atrial sequence');
  iso.setDrug('iso', false); iso.advanceTo(13000);
  assert.ok(!iso.status().atActive && rrs(iso, 11000, 13000).every((x) => x === 800), 'stops off isoproterenol');
  for (const id of ['at-microreentry', 'at-focal']) { const h = createLiveHeart(id); h.setDrug('iso', true); h.advanceTo(6000); assert.ok(!h.status().atActive, `${id}: isoproterenol alone does not start it`); }

  // A single extrastimulus during the AT ends only micro-reentry.
  assert.deepEqual(AT_IDS.map((id) => extra(heartOf(id)).status().atActive), [false, true, true], 'extrastimulus 250 ms');
  const ended = extra(heartOf('at-microreentry'));
  assert.ok(rrs(ended, ended.now() - 2500, ended.now()).every((x) => x === 800), 'micro-reentry: sinus after the extrastimulus');

  // Overdrive at two pacing cycles (TCL - 20, TCL - 40). Micro-reentry: entrained, the same PPI at both cycles,
  // PPI - TCL 10 ms at the distal CS (near the circuit) and 60 ms at the HRA. Triggered: no fixed PPI (it follows
  // the paced cycle). Automatic: suppressed, a return far beyond the TCL, then a warm-up back to the TCL.
  const mr = heartOf('at-microreentry');
  const mrA = overdrive(mr, 'hra', 20), mrB = overdrive(mr, 'hra', 40), mrCs = overdrive(mr, 'cs-dist', 20);
  assert.ok(!mrA.terminated && !mrB.terminated && mrA.entrained, 'micro-reentry entrained and running');
  assert.deepEqual([mrA.ppiTcl, mrB.ppiTcl, mrCs.ppiTcl], [60, 60, 10], 'micro-reentry: fixed PPI, distance to the circuit');
  const tr = heartOf('at-focal');
  const trA = overdrive(tr, 'hra', 20), trB = overdrive(tr, 'hra', 40);
  assert.ok(!trA.terminated && !trB.terminated && trA.ppiTcl - trB.ppiTcl === 20, `triggered: PPI follows the paced cycle (${trA.ppiTcl}, ${trB.ppiTcl})`);
  assert.ok(!tr.status().atAccelerated, 'overdrive slower than the burst threshold does not accelerate it');
  const au = heartOf('at-automatic');
  const auA = overdrive(au, 'hra', 20);
  assert.ok(!auA.terminated && auA.ppiTcl > 300, `automatic: overdrive suppression, PPI - TCL ${auA.ppiTcl}`);
  const warm = aCycles(au, au.now() - 3500, au.now(), 'hra');
  assert.ok(warm[0] > warm[1] && warm[1] > warm[2] && warm.at(-1) === 374, `automatic: warm-up ${warm}`);

  // A second burst: the triggered AT accelerates to 260 ms (Tracing 3.2 ratio) with the same sequence and AV
  // block; micro-reentry is entrained and keeps its cycle; the automatic focus is suppressed and returns to 374.
  const second = (id) => { const h = heartOf(id); const t0 = h.now() + 100; h.stimulate(planTrain({ site: 'cs-dist', start: t0, s1: 300, n: 8 })); h.advanceTo(t0 + 7000); return h; };
  const [m2, t2, a2] = AT_IDS.map(second);
  assert.ok(t2.status().atAccelerated && aCycles(t2, t2.now() - 2500, t2.now()).every((c) => c === 260), 'triggered: accelerated to 260 ms');
  assert.equal(aSeqEarliest(t2, t2.now() - 600, t2.now()), 'cs-12', 'triggered: sequence unchanged');
  assert.ok(rrs(t2, t2.now() - 2500, t2.now()).every((x) => x === 520), 'triggered: AV block (2:1 here; Wenckebach in Tracing 3.2)');
  assert.ok(!m2.status().atAccelerated && aCycles(m2, m2.now() - 2500, m2.now()).every((c) => c === 350), 'micro-reentry: cycle unchanged');
  assert.ok(aCycles(a2, a2.now() - 1500, a2.now()).every((c) => c === 374), `automatic: back to its cycle ${aCycles(a2, a2.now() - 4000, a2.now())}`);

  // Cardioversion ends micro-reentry and triggered activity; the automatic focus fires again.
  const dc = AT_IDS.map((id) => { const h = heartOf(id); h.cardiovert(9000); h.advanceTo(13000); return h.status().atActive; });
  assert.deepEqual(dc, [false, false, true], 'cardioversion by mechanism');

  // Adenosine: AV nodal block, the AT goes on in all three (Handbook 6.4A).
  for (const id of AT_IDS) {
    const h = heartOf(id), w = h.giveBolus('adenosine', 9000); h.advanceTo(w.end + 1000);
    assert.equal(readBolus(h.events(w.start - 3000, w.end), w).kind, 'continues', `${id}: adenosine`);
  }

  // Texts: the three names and the decision card in both languages; no live case is both pace-induced and
  // called automatic (WP5), and the triggered AT no longer re-fires after a shock as a simplification.
  for (const lang of ['tr', 'en']) {
    const name = (id) => LIVE_CASE_TEXT[id][lang].name, hints = (id) => LIVE_CASE_TEXT[id][lang].hints.join(' ');
    assert.match(name('at-microreentry'), lang === 'tr' ? /mikro-reentri/ : /micro-reentry/);
    assert.match(name('at-focal'), lang === 'tr' ? /tetiklenmiş/ : /triggered/);
    assert.match(name('at-automatic'), lang === 'tr' ? /otomatisite/ : /automaticity/);
    for (const id of AT_IDS) assert.match(hints(id), lang === 'tr' ? /Karar kartı.*3\.2A-B.*Mikro-reentri.*Tetiklenmiş.*otomatisite/ : /Decision card.*3\.2A-B.*Micro-reentry.*Triggered.*automaticity/);
    assert.match(hints('at-focal'), lang === 'tr' ? /Trase 3\.2.*560.*Wenckebach.*380/ : /Tracing 3\.2.*560.*380.*Wenckebach/);
    assert.doesNotMatch(hints('at-focal'), lang === 'tr' ? /basitleştirme/ : /simplification/);
    assert.match(hints('at-automatic'), lang === 'tr' ? /izoproterenol/ : /isoproterenol/);
    for (const id of Object.keys(LIVE_CASES)) {
      const c = LIVE_CASES[id].at, n = name(id);
      if (c?.triggerCl) assert.doesNotMatch(n, lang === 'tr' ? /otomati/i : /automati/i, `${id}: pace-induced, not called automatic`);
    }
    assert.match(LIVE_TEXT[lang].verdict.outside, lang === 'tr' ? /reentran/ : /reentrant/);
  }
  // Tracing 3.2 strip on the focal AT case: 560 ms, distal CS burst at 210 ms, 380 ms with the same sequence
  // (distal CS earliest on every AT beat) and Wenckebach AV block (AH lengthens, then an A without a His).
  const { epRecording, epClips } = await import('../../src/eps/ep-cases.js');
  const { EP_CLIP_TEXT } = await import('../../src/eps/ep-case-text.js');
  const strip = epRecording('at-burst-accel');
  assert.ok(epClips('focal-at', 'diagnosis').includes('at-burst-accel'), 'strip on the focal AT case');
  const stA = (ch) => strip.events[ch].filter((e) => e.type === 'A').map((e) => e.t);
  const stim = strip.events['cs-12'].filter((e) => e.type === 'S').map((e) => e.t);
  assert.ok(stA('cs-12').every((t, i) => t < stA('hra')[i] && t < stA('his-d')[i]), 'distal CS earliest before, during and after the burst');
  assert.deepEqual(stim.slice(1).map((t, i) => t - stim[i]), [210, 210, 210, 210], 'S1-S1 210 ms');
  const hs = strip.events['his-d'].filter((e) => e.type === 'H').map((e) => e.t), postA = stA('his-d').filter((t) => t > stim.at(-1) + 100);
  const conducted = postA.map((a) => hs.some((h) => h > a && h - a < 250));
  assert.deepEqual(conducted, [true, true, false, true, true, false], 'Wenckebach 3:2 after the burst');
  for (const lang of ['tr', 'en']) assert.match(EP_CLIP_TEXT['at-burst-accel'][lang].evidence, lang === 'tr' ? /560 ms.*210 ms.*380 ms.*Wenckebach.*tetiklenmiş aktivite.*Trase 3\.2/ : /560 ms.*210 ms.*380 ms.*Wenckebach.*triggered activity.*Tracing 3\.2/);
  console.log('PASS ep-live F31: focal AT by mechanism (Handbook 3.2A-B, Tracing 3.2): S2 starts and ends micro-reentry, which entrains with a fixed PPI (10 ms distal CS, 60 ms HRA); a burst starts triggered activity, whose return follows the paced cycle and which a second burst accelerates to 260 ms with AV block and the same sequence; the automatic focus fires only on isoproterenol, overdrive suppresses it with a warm-up and it survives cardioversion, which ends the other two; adenosine leaves all three running');
}

// F36 (Handbook 8.3B-C): slow pathway ablation endpoints. The usual outcome: no jump afterwards and AV nodal
// block at a shorter S2 than the pre-ablation jump (the fast pathway ERP shortens). The echo-only case keeps a
// modified slow pathway after its first lesion: a residual jump with no echo and no AVNRT, even on drugs; the
// coach calls that acceptable once non-inducible on isoproterenol. Two RF warning strips: a non-conducted A
// (node injury) and catheter-induced atrial ectopy (A before V) against junctional beats (V before A).
{
  const { planProgrammed, placeDrive, driveStart, analyzeDrive, driveEnds, markJumps, summarizeProgrammed } = await import('../../src/eps/ep-live-stim.js');
  const { notesAfterRun } = await import('../../src/eps/ep-live-coach.js');
  const { LIVE_TEXT, LIVE_CASE_TEXT } = await import('../../src/eps/ep-live-text.js');
  const { SP_RF } = await import('../../src/eps/ep-live-model.js');
  const decrement = (heart, s1 = 600, drugs = []) => {
    for (const d of drugs) heart.setDrug(d, true);
    heart.advanceTo(heart.now() + 2500);
    const rows = [];
    for (const p of planProgrammed({ site: 'hra', s1, n: 8, extras: [400], step: 10, limit: 200 })) {
      const now = heart.now();
      const d = placeDrive(p, driveStart(heart.events(now - 3000, now), now, p.site, p.s1));
      heart.stimulate(d.stims); heart.advanceTo(d.end);
      const r = analyzeDrive(heart.events(d.stims[0].t - 100, d.end), d);
      rows.push(r);
      if (driveEnds(r)) break;
    }
    const ctx = { drugs: heart.drugs(), lesions: heart.lesions() };
    return { rows: markJumps(rows), sum: summarizeProgrammed(rows), notes: notesAfterRun(markJumps(rows), summarizeProgrammed(rows), ctx) };
  };
  const ablated = (caseId, times = 1) => {
    const h = createLiveHeart(caseId); h.advanceTo(2000);
    for (let k = 0; k < times; k++) { h.rfStart('slow-pathway', h.now()); h.advanceTo(h.now() + 4500); h.rfStop(); h.advanceTo(h.now() + 1500); }
    return h;
  };
  // Typical AVNRT: jump (and induction) at S2 370 before; after the lesion no jump, block at a shorter S2.
  const pre = decrement(createLiveHeart('avnrt-typical'));
  assert.equal(pre.sum.jump, 370, 'pre-ablation jump at S2 370');
  const typ = ablated('avnrt-typical');
  assert.equal(typ.param('fp.erp'), LIVE_CASES['avnrt-typical'].fp.erp - SP_RF.fpErpShortening, 'fast pathway ERP shortened');
  const post = decrement(typ);
  assert.ok(post.sum.jump == null && post.sum.echo == null && post.sum.induced == null, `no jump, echo or AVNRT after ablation ${JSON.stringify(post.sum)}`);
  assert.ok(post.sum.nodeErp != null && post.sum.nodeErp < pre.sum.jump, `Ablasyondan sonra blok daha kısa S2'de: block ${post.sum.nodeErp} < jump ${pre.sum.jump}`);
  assert.deepEqual(post.notes.map((n) => n.key), ['postAblationSmooth']);
  assert.equal(post.notes[0].block, post.sum.nodeErp);
  assert.equal(typ.lesions()[0].effect, 'sp');
  assert.equal(typ.param('fp.erp'), ablated('avnrt-typical', 2).param('fp.erp'), 'the ERP shortens once');
  assert.equal(decrement(createLiveHeart('normal')).notes[0].key, 'noDual', 'no lesion, no post-ablation note');
  // Echo-only AVNRT: a residual jump without echo after the first lesion, non-inducible on isoproterenol and atropine.
  const preEcho = decrement(createLiveHeart('avnrt-echo'));
  assert.ok(preEcho.sum.jump === 370 && preEcho.sum.echo === 370, 'echo case: jump and echo before');
  const res = ablated('avnrt-echo');
  assert.ok(res.status().sp && res.status().spModified && res.lesions()[0].effect === 'sp-modified', 'modified slow pathway');
  const resRun = decrement(res);
  assert.ok(resRun.sum.jump != null && resRun.sum.jump < preEcho.sum.jump && resRun.sum.echo == null && resRun.sum.induced == null, `residual jump, no echo ${JSON.stringify(resRun.sum)}`);
  assert.ok(resRun.sum.nodeErp < preEcho.sum.jump, 'block still at a shorter S2 than the pre-ablation jump');
  assert.deepEqual(resRun.notes.map((n) => [n.key, n.onIso]), [['postAblationResidual', false]]);
  const resIso = decrement(ablated('avnrt-echo'), 500, ['iso']);
  assert.ok(resIso.sum.jump != null && resIso.sum.echo == null && resIso.sum.induced == null, 'residual jump, non-inducible on isoproterenol');
  assert.deepEqual(resIso.notes.map((n) => [n.key, n.onIso]), [['postAblationResidual', true]]);
  const resBoth = decrement(ablated('avnrt-echo'), 400, ['iso', 'atropine']);
  assert.ok(resBoth.sum.echo == null && resBoth.sum.induced == null, 'non-inducible on isoproterenol and atropine');
  const twice = ablated('avnrt-echo', 2);
  assert.deepEqual(twice.lesions().map((l) => l.effect), ['sp-modified', 'sp'], 'a second lesion removes the residual pathway');
  assert.ok(!twice.status().sp && decrement(twice).sum.jump == null, 'no jump after the second lesion');
  twice.setDrug('iso', true);
  assert.equal(twice.param('sp.erp'), null, 'and it stays gone on the drug');
  for (const lang of ['tr', 'en']) {
    const c = LIVE_TEXT[lang].coach;
    assert.match(c.postAblationSmooth({ label: 'S2', block: 330 }), lang === 'tr' ? /330 ms.*daha kısa A1A2.*8\.3C/ : /330 ms.*shorter A1A2.*8\.3C/);
    assert.match(c.postAblationResidual({ label: 'S2', coupling: 330, onIso: false }), lang === 'tr' ? /330 ms.*İzoproterenol altında tekrarlayın.*kabul edilebilir/ : /330 ms.*Repeat on isoproterenol.*acceptable/);
    assert.match(c.postAblationResidual({ label: 'S2', coupling: 260, onIso: true }), lang === 'tr' ? /indüklenmiyor.*izlemek/ : /Non-inducible on isoproterenol.*observe/);
    assert.match(LIVE_TEXT[lang].effects['sp-modified'], /8\.3C/);
    assert.match(LIVE_TEXT[lang].effects.sp, lang === 'tr' ? /daha kısa S2/ : /shorter S2/);
    assert.match(LIVE_CASE_TEXT['avnrt-echo'][lang].hints.join(' '), /8\.3C/);
  }
  // Strips: the A without H or V, and the ectopic A before V against the junctional V before A.
  const { epRecording, epClips } = await import('../../src/eps/ep-cases.js');
  const { EP_CLIP_TEXT } = await import('../../src/eps/ep-case-text.js');
  assert.ok(['junctional-av-block', 'rf-pac-mimic'].every((id) => epClips('avnrt-typical', 'treatment').includes(id)), 'strips on the AVNRT treatment tab');
  const nab = epRecording('junctional-av-block').events;
  const of = (e, ch, type) => e[ch].filter((x) => x.type === type).map((x) => x.t);
  const blockedA = of(nab, 'his-d', 'A').filter((a) => !of(nab, 'his-d', 'H').some((h) => h > a && h - a < 300) && !of(nab, 'his-d', 'V').some((v) => v > a - 150 && v < a));
  assert.equal(blockedA.length, 1, 'one atrial complex with no H or V');
  const mim = epRecording('rf-pac-mimic').events;
  const aT = of(mim, 'his-d', 'A'), vT = of(mim, 'his-d', 'V');
  assert.ok(aT[0] < vT[0] && aT[1] < vT[1], 'ectopy: A before V');
  assert.ok(of(mim, 'cs-910', 'A')[0] < Math.min(of(mim, 'his-d', 'A')[0], of(mim, 'hra', 'A')[0]), 'ectopy: proximal CS earliest');
  assert.ok(vT[2] < aT[2] && aT.filter((a) => a > vT[3] && a < vT[3] + 200).length === 0, 'junctional: V before A, then VA block');
  for (const lang of ['tr', 'en']) {
    assert.match(EP_CLIP_TEXT['junctional-av-block'][lang].text, lang === 'tr' ? /iletilmeyen atriyal vurular ise düğümün.*kalıcı.*8\.3B/ : /non-conducted atrial complexes suggest injury to the node itself.*permanent.*8\.3B/);
    assert.match(EP_CLIP_TEXT['rf-pac-mimic'][lang].text, lang === 'tr' ? /proksimal CS.*A, V'den önce.*VA blok.*8\.3B/ : /proximal CS.*A precedes the V.*VA block.*8\.3B/);
  }
  console.log('PASS ep-live F36: slow pathway ablation endpoints (Handbook 8.3C): after the lesion no jump and AV nodal block at a shorter S2 than the pre-ablation jump (fast pathway ERP shortened once); the echo-only case keeps a residual jump without echo or AVNRT on isoproterenol and atropine, a second lesion removes it; the coach reads both and calls the residual jump acceptable once non-inducible on isoproterenol; RF warning strips (8.3B, Tracings 8.3b-ii/iii): non-conducted A, catheter ectopy A before V versus junctional V before A');
}

// ---- F46: scar VT with 1:1 retrograde VA, dissociated by atrial overdrive (Handbook 7.3A, Figure 9c) ----
{
  const { analyzeOverdrive, interpretOverdrive, overdriveStart, planOverdrive, atrialCycle } = await import('../../src/eps/ep-live-maneuvers.js');
  const { LIVE_TEXT, LIVE_CASE_TEXT } = await import('../../src/eps/ep-live-text.js');
  const { stemOf } = await import('../../src/eps/ep-live-protocol-guide.js');
  const vtTrain = planTrain({ site: 'rv', start: 1000, s1: 600, n: 8, extras: [280, 260] });
  const induce = { 'vt-scar-va': vtTrain, 'vt-scar': vtTrain, 'avnrt-typical': train('hra', 370), 'ort-left': train('rv', 250), 'at-focal': planTrain({ site: 'hra', start: 1000, s1: 300, n: 8 }), 'flutter-cti': planTrain({ site: 'hra', start: 1000, s1: 250, n: 8 }) };
  // The console's atrial overdrive: TCL - 20 from the pacing site, 12 stimuli coupled to a tachycardia A, read 5 cycles later.
  const atrialOverdrive = (c, site = 'hra') => {
    const h = run(c, induce[c], 9000), ev = h.events(0, 9000), acl = atrialCycle(ev, site, 9000);
    const stims = planOverdrive({ site, start: overdriveStart(ev, 9000, site, acl, 20), tcl: acl, offset: 20, n: 12 });
    h.stimulate(stims); const end = stims.at(-1).t + 5 * acl + 600; h.advanceTo(end);
    return { h, stims, end, r: analyzeOverdrive(h.events(3000, end), stims) };
  };
  // Same circuit as the scar VT, with retrograde AV nodal conduction: 1:1 concentric VA, sinus overdriven.
  assert.deepEqual(LIVE_CASES['vt-scar-va'].vt, LIVE_CASES['vt-scar'].vt, 'the same VT');
  assert.ok(LIVE_CASES['vt-scar-va'].fp.retroErp < LIVE_CASES['vt-scar-va'].vt.cl && LIVE_CASES['vt-scar'].fp.retroErp > LIVE_CASES['vt-scar'].vt.cl);
  const va = run('vt-scar-va', vtTrain, 12000);
  assert.ok(va.status().vtActive, 'VT induced by the same RV S2 + S3');
  const e = va.events(8000, 12000), vtV = va.beats().filter((b) => b.v > 8000 && b.v < 11600);
  assert.ok(vtV.length >= 9 && vtV.every((b) => b.origin === 'vt'), 'every beat a VT beat');
  const hisA = (e['his-d'] || []).filter((x) => x.type === 'A');
  for (const b of vtV) {
    const a = hisA.find((x) => x.t > b.v && x.t - b.v < 150);
    assert.ok(a && a.origin === 'avn-fast', `VT beat at ${Math.round(b.v)}: its own retrograde A`);
    const cs12 = times(e, 'cs-12', 'A').find((t) => t > a.t - 5 && t - a.t < 100);
    assert.ok(cs12 > a.t, 'concentric: His A before distal CS');
  }
  const vaIv = liveIntervals(e);
  assert.equal(vaIv.pp, vaIv.rr, '1:1: A-A = V-V');
  assert.ok(vaIv.va >= 80 && vaIv.va <= 130, `VA ${vaIv.va}`);
  assert.ok(!times(e, 'hra', 'A').some((t) => !hisA.some((a) => Math.abs(a.t + 35 - t) < 5)), 'no sinus A: every HRA A is retrograde');
  const vh = (e['his-d'] || []).filter((x) => x.type === 'H');
  assert.ok(vh.length && vh.every((x) => x.retro), 'His after the V (retrograde) only');
  // HRA (and proximal CS) overdrive at TCL - 20: atria at the pacing cycle, V-V at the VT cycle, VT on after pacing.
  for (const site of ['hra', 'cs-prox']) {
    const { h, stims, end, r } = atrialOverdrive('vt-scar-va', site);
    assert.deepEqual([r.tcl, r.pacedCl, r.vvTachy, r.vvPaced], [380, 360, 380, 380], `${site}: A-A 360, V-V 380`);
    assert.ok(r.captured && r.entrained && !r.terminated && r.atriaDissociated, `${site}: atria dissociated ${JSON.stringify(r)}`);
    assert.equal(interpretOverdrive(r), 'atriaDissociated');
    const ev = h.events(stims[0].t, end);
    assert.ok(!ev['his-d'].some((x) => x.type === 'H' && !x.retro), `${site}: no antegrade His during pacing (block in the node)`);
    assert.ok(h.status().vtActive && h.beats().filter((b) => b.v > stims[0].t).every((b) => b.origin === 'vt'), `${site}: the VT ran on unchanged`);
    const after = liveIntervals(h.events(end - 2000, end));
    assert.ok(Math.abs(after.va - vaIv.va) <= 2 && after.pp === 380, `${site}: 1:1 VA back with the same VA (${after.va})`);
  }
  // Controls: 1:1 SVTs follow the pacing cycle (V-V = PCL), flutter with 2:1 is not 1:1, the VT without VA has no atrial cycle to pace.
  for (const c of ['avnrt-typical', 'ort-left', 'at-focal', 'flutter-cti']) {
    const { r } = atrialOverdrive(c);
    assert.ok(r.captured && !r.atriaDissociated && interpretOverdrive(r) !== 'atriaDissociated', `${c}: atria not dissociated (V-V ${r.vvPaced}, PCL ${r.pacedCl})`);
  }
  assert.ok(atrialCycle(run('vt-scar', vtTrain, 9000).events(0, 9000), 'hra', 9000) > 600, 'scar VT without VA: the atrial cycle is sinus');
  assert.equal(stemOf('vt-scar-va'), 'vt', 'guided protocol: suspected VT, atrium first');
  // Texts: the case, the verdict and the V-V readout, in both languages.
  const r = atrialOverdrive('vt-scar-va').r;
  for (const lang of ['tr', 'en']) {
    const c = LIVE_CASE_TEXT['vt-scar-va'][lang], hints = c.hints.join(' ');
    assert.ok(c.name.includes('1:1') && c.hints.length >= 5);
    assert.match(hints, lang === 'tr' ? /1:1 VA VT'yi dışlamaz/ : /1:1 VA does not exclude VT/);
    assert.match(hints, lang === 'tr' ? /üçte ikisinde/ : /two thirds/);
    assert.match(hints, /7\.3A/); assert.match(hints, /9c/); assert.match(hints, /TCL − 20 = 360/);
    assert.match(LIVE_TEXT[lang].verdict.atriaDissociated, /7\.3A/);
    assert.match(LIVE_TEXT[lang].overdrive(r), lang === 'tr' ? /V-V \(pacing sırasında\) 380 · V-V \(taşikardi\) 380 ms/ : /V-V \(during pacing\) 380 · V-V \(tachycardia\) 380 ms/);
    assert.ok(!LIVE_TEXT[lang].overdrive({ ...r, atriaDissociated: false }).includes('V-V'), 'no V-V readout otherwise');
  }
  console.log('PASS ep-live F46: scar VT with 1:1 concentric retrograde VA (VA ~100 ms, His A first, sinus overdriven, retrograde His only); atrial overdrive at TCL - 20 from HRA or proximal CS: A-A 360 with V-V 380, no antegrade His, VT unchanged and 1:1 VA back with the same VA (atria dissociated: VT, Handbook 7.3A); 1:1 SVTs and 2:1 flutter not read as dissociated; hints: 1:1 VA does not exclude VT');
}
