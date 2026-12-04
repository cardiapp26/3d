// F59 (Handbook 8.1B pp. 177-178, 8.5D pp. 201-204, 8.8A p. 223): reversible ablation responses of the live
// laboratory (src/eps/ep-live-rf.js). Accessory pathway RF blocks within seconds; a short application leaves
// injured tissue whose conduction returns at the 30-minute observation, 30 s of continuous RF is permanent; RF
// during orthodromic AVRT ends the tachycardia on a V (block in the retrograde limb); cryomapping blocks
// reversibly (AV block at the compact node resolves on stopping, RF there does not), cryoablation is permanent.
import assert from 'node:assert/strict';
import { createLiveHeart, planTrain, rfEnding, AP_RF, CRYO, ENERGIES, CRYO_TARGETS } from '../../src/eps/ep-live-model.js';
import { rfPlan, holdOf } from '../../src/eps/ep-live-rf.js';
import { RF_TEXT } from '../../src/eps/ep-live-text-rf.js';
import { LIVE_TEXT, LIVE_CASE_TEXT } from '../../src/eps/ep-live-text.js';

const vTimes = (h, a, b) => h.events(a, b).rv.filter((e) => e.type === 'V' && e.origin !== 'rv').map((e) => e.t);
const rrs = (h, a, b) => { const v = vTimes(h, a, b); return v.slice(1).map((x, i) => Math.round(x - v[i])); };
const tachy = (h, a, b) => { const r = rrs(h, a, b); return r.length >= 3 && r.every((x) => x < 400); };
const rvS2 = (h, start, s2 = 250) => h.stimulate(planTrain({ site: 'rv', start, s1: 600, n: 8, extras: [s2] }));
/** ORT on the concealed left lateral pathway, running at 8000 ms. */
const ort = (id = 'ort-left') => { const h = createLiveHeart(id); rvS2(h, 1000); h.advanceTo(8000); assert.ok(tachy(h, 6000, 8000), `${id}: ORT running`); return h; };

// The plans: AP RF only at the case's pathway; cryo only at the septal and pathway targets.
assert.ok(AP_RF.effectAt >= 700 && AP_RF.effectAt <= 1600, 'block within the handbook examples 0.7-1.6 s');
assert.equal(AP_RF.durableMs, 30000, 'at least 30 s of RF (Handbook 8.1B)');
assert.deepEqual([CRYO.mapC, CRYO.ablateC], [-20, -40], 'cryomapping 0 to -20 C, irreversible below -40 C (8.8A)');
const ortP = createLiveHeart('ort-left');
assert.equal(rfPlan('left-lateral', { ap: { insertion: 'ap' } }).kind, 'ap');
assert.equal(rfPlan('posteroseptal', { ap: { insertion: 'ap' } }).kind, 'lesion', 'wrong pathway site: an ordinary lesion');
assert.equal(rfPlan('compact-node', { avjRf: true }).kind, 'avj');
assert.equal(rfPlan('cti', {}, 'cryo-map'), null, 'no cryo at the CTI');
assert.equal(rfPlan('left-lateral', { ap: { insertion: 'ap' } }, 'laser'), null, 'unknown energy');
assert.equal(rfPlan('compact-node', {}, 'cryo-map').lesionMs, null, 'cryomapping never makes a lesion');
assert.equal(rfPlan('compact-node', {}, 'cryo').lesionMs, CRYO.freezeMs);
assert.equal(holdOf('cti', {}), null);
assert.equal(ortP.rfStart('cti', 3000, 'cryo-map'), null, 'the model refuses cryo at the CTI');

// Son olay V: RF at the left lateral pathway during ORT blocks it 1 s after the onset; the tachycardia ends on a V.
const rf = ort();
rf.rfStart('left-lateral', 8000);
rf.advanceTo(8000 + AP_RF.effectAt - 1);
assert.ok(rf.status().ap && rf.rf().blockAt == null, 'no block before effectAt');
rf.advanceTo(12000);
assert.equal(rf.rf().blockAt, 8000 + AP_RF.effectAt, 'pathway block at effectAt');
assert.ok(!rf.status().ap && rf.lesions().length === 0, 'blocked, no permanent lesion yet');
const end = rfEnding(rf.events(5000, 12000), rf.rf().blockAt, 12000);
assert.equal(end.kind, 'ended');
assert.equal(end.last, 'V', 'ORT ends with a V (retrograde limb block)');
assert.ok(end.at > rf.rf().blockAt && end.at < rf.rf().blockAt + 2 * end.tcl, `last V just after the block (${end.at})`);
const aAfter = rf.events(end.at, end.at + 600)['his-d'].filter((e) => e.type === 'A' && e.origin === 'ap-left');
assert.equal(aAfter.length, 0, 'no retrograde A after the last V');
assert.ok(rrs(rf, 10500, 12000).every((x) => x > 700), 'sinus rhythm after the block');

// Kısa RF sonrası nüks: stopped 4 s after the onset the pathway stays blocked (not inducible), but conduction returns
// at the 30-minute observation and ORT can be induced again.
rf.rfStop(12000);
rf.advanceTo(14000);
assert.deepEqual([rf.status().ap, rf.status().held, rf.lesions().length], [false, ['left-lateral'], 0], 'injured, not ablated');
rvS2(rf, 14500); rf.advanceTo(22000);
assert.ok(!tachy(rf, 20000, 22000), 'not inducible while the injury blocks it');
assert.deepEqual(rf.observe(), ['left-lateral'], 'conduction returns after the 30-minute wait');
assert.ok(rf.status().ap && rf.status().held.length === 0);
rvS2(rf, 23000); rf.advanceTo(31000);
assert.ok(tachy(rf, 29000, 31000), 'ORT inducible again: recurrence after a short application');

// 30 s of continuous RF: a permanent lesion that survives the observation.
const full = ort();
full.rfStart('left-lateral', 8000);
full.advanceTo(8000 + AP_RF.durableMs - 1);
assert.equal(full.rf().effect, undefined, 'not permanent before 30 s');
full.advanceTo(8000 + AP_RF.durableMs + 1);
assert.equal(full.rf().effect, 'ap', 'permanent after 30 s');
full.rfStop();
assert.deepEqual([full.observe(), full.status().ap], [[], false], 'no recurrence after the full application');
rvS2(full, 40000); full.advanceTo(48000);
assert.ok(!tachy(full, 46000, 48000), 'not inducible');
// An injured pathway treated again for 30 s is permanent too.
const again = ort();
again.rfStart('left-lateral', 8000); again.advanceTo(11000); again.rfStop();
again.rfStart('left-lateral', 12000); again.advanceTo(12000 + AP_RF.durableMs + 1);
assert.deepEqual([again.rf().effect, again.lesions().length, again.status().held], ['ap', 1, []]);

// Manifest pathway: the delta goes with the block and comes back at the observation after a short application.
const deltas = (h, a, b) => h.events(a, b)['ecg-ii'].filter((d) => d.type === 'delta').length;
const wpw = createLiveHeart('wpw-left'); wpw.advanceTo(3000);
assert.ok(deltas(wpw, 1000, 3000) > 0, 'pre-excited in sinus');
wpw.rfStart('left-lateral', 3000); wpw.advanceTo(6000); wpw.rfStop();
wpw.advanceTo(9000);
assert.equal(deltas(wpw, 5000, 9000), 0, 'delta lost with the block');
wpw.observe(); wpw.advanceTo(12000);
assert.ok(deltas(wpw, 10000, 12000) > 0, 'delta back after the observation');

// Kriyo geri dönüşlü: cryomapping at the compact node gives AV block that resolves on stopping; RF there is permanent.
const cryo = createLiveHeart('normal'); cryo.advanceTo(2000);
cryo.rfStart('compact-node', 2000, 'cryo-map');
cryo.advanceTo(2000 + CRYO.effectAt + 4000);
assert.ok(cryo.status().avBlock, 'AV block during cryomapping');
cryo.rfStop();
assert.ok(cryo.status().avBlock, 'still blocked at the stop');
cryo.advanceTo(cryo.now() + CRYO.rewarmMs + 3000);
assert.ok(!cryo.status().avBlock && cryo.lesions().length === 0, 'AV conduction back after rewarming, no lesion');
assert.ok(rrs(cryo, cryo.now() - 2400, cryo.now()).every((x) => x === 800), 'sinus conducts 1:1 again');
const node = createLiveHeart('normal'); node.advanceTo(2000);
node.rfStart('compact-node', 2000); node.advanceTo(7000); node.rfStop(); node.advanceTo(12000); node.observe();
assert.ok(node.status().avBlock && node.lesions()[0].effect === 'av-block', 'RF at the compact node: permanent AV block');
// Cryomapping held for long never becomes a lesion; cryoablation does after freezeMs.
const map = createLiveHeart('normal'); map.advanceTo(2000); map.rfStart('compact-node', 2000, 'cryo-map'); map.advanceTo(2000 + 2 * CRYO.freezeMs);
assert.deepEqual([map.rf().effect, map.lesions().length], [undefined, 0]);
const abl = ort(); abl.rfStart('left-lateral', 8000, 'cryo'); abl.advanceTo(8000 + CRYO.freezeMs + 1);
assert.equal(abl.rf().effect, 'ap', 'cryoablation: permanent after freezeMs'); abl.rfStop(); abl.advanceTo(abl.now() + 5000);
assert.equal(abl.status().ap, false, 'stays ablated after rewarming');
const short = ort(); short.rfStart('left-lateral', 8000, 'cryo'); short.advanceTo(8000 + CRYO.effectAt + 2000); short.rfStop(); short.advanceTo(short.now() + CRYO.rewarmMs + 100);
assert.deepEqual([short.status().ap, short.lesions().length], [true, 0], 'cryoablation stopped early rewarms');

// Cryomapping the pathway during ORT: ends on a V; after rewarming the pathway conducts and ORT is inducible again.
const cmap = ort();
cmap.rfStart('left-lateral', 8000, 'cryo-map'); cmap.advanceTo(13000);
const cEnd = rfEnding(cmap.events(5000, 13000), cmap.rf().blockAt, 13000);
assert.deepEqual([cEnd.kind, cEnd.last], ['ended', 'V']);
cmap.rfStop(); cmap.advanceTo(13000 + CRYO.rewarmMs + 100);
assert.ok(cmap.status().ap, 'pathway back after rewarming');
rvS2(cmap, 16000); cmap.advanceTo(24000);
assert.ok(tachy(cmap, 22000, 24000), 'ORT inducible after cryomapping');
// Cryomapping the compact node during ORT: block in the antegrade limb, the last event is an A.
const cnode = ort(); cnode.rfStart('compact-node', 8000, 'cryo-map'); cnode.advanceTo(14000);
const nEnd = rfEnding(cnode.events(5000, 14000), cnode.rf().blockAt, 14000);
assert.deepEqual([nEnd.kind, nEnd.last], ['ended', 'A'], 'AV nodal block ends ORT on an A');
// Cryomapping the slow pathway in typical AVNRT: ends on an A; the wrong target leaves ORT running.
const avnrt = createLiveHeart('avnrt-typical'); avnrt.stimulate(planTrain({ site: 'hra', start: 1000, s1: 600, n: 8, extras: [370] })); avnrt.advanceTo(8000);
avnrt.rfStart('slow-pathway', 8000, 'cryo-map'); avnrt.advanceTo(14000);
assert.equal(rfEnding(avnrt.events(5000, 14000), avnrt.rf().blockAt, 14000).last, 'A', 'slow pathway block: AVNRT ends on an A');
const wrongSp = ort(); wrongSp.rfStart('slow-pathway', 8000, 'cryo-map'); wrongSp.advanceTo(14000);
assert.equal(wrongSp.rf().blockAt, null, 'no slow pathway in this case: no effect');
assert.deepEqual(rfEnding(wrongSp.events(5000, 14000), 11000, 14000).kind, 'continues');
// RV pacing during RF hides the end; no tachycardia before the block: nothing to read.
const paced = ort(); paced.stimulate(planTrain({ site: 'rv', start: 8100, s1: 280, n: 10 })); paced.rfStart('left-lateral', 8000); paced.advanceTo(12000);
assert.equal(rfEnding(paced.events(5000, 12000), paced.rf().blockAt, 12000).kind, 'paced');
const calm = createLiveHeart('ort-left'); calm.advanceTo(3000); calm.rfStart('left-lateral', 3000); calm.advanceTo(6000);
assert.equal(rfEnding(calm.events(0, 6000), calm.rf().blockAt, 6000), null);
// A shock during cryo rewarms too.
const shock = ort(); shock.rfStart('left-lateral', 8000, 'cryo-map'); shock.advanceTo(12000); shock.cardiovert(12000); shock.advanceTo(12000 + CRYO.rewarmMs + 100);
assert.ok(shock.status().ap, 'cardioversion during cryomapping: the pathway rewarms');

// Text: both languages, every energy, kind, effect and reading; no em dash; the handbook's numbers.
for (const lang of ['tr', 'en']) {
  const t = RF_TEXT[lang];
  for (const e of ENERGIES) assert.ok(t.energies[e], `${lang} energy ${e}`);
  for (const k of ['ap', 'cryo-map', 'cryo']) assert.ok(t.running[k]('X').length > 40, `${lang} running ${k}`);
  for (const id of CRYO_TARGETS) assert.ok(t.effectOf[id] && LIVE_TEXT[lang].targets[id], `${lang} effect ${id}`);
  const all = [t.cryoNotHere, t.wait, t.running.ap('X'), t.running['cryo-map']('X'), t.running.cryo('X'), t.blocked({ kind: 'ap', ms: 1000 }), t.blocked({ kind: 'cryo-map', ms: 3000, effect: 'Y' }), t.blocked({ kind: 'cryo', ms: 3000, effect: 'Y' }),
    t.stopped({ blockAt: null, cryo: false }), t.stopped({ blockAt: null, cryo: true }), t.stopped({ blockAt: 1, cryo: true }), t.stopped({ blockAt: 1, cryo: false, ms: 4000, since: 3000 }), t.durable.ap, t.durable.cryo,
    t.waited([]), t.waited(['X']), t.ending({ kind: 'paced' }), t.ending({ kind: 'continues', tcl: 320 }), t.ending({ kind: 'ended', tcl: 320, last: 'V' }), t.ending({ kind: 'ended', tcl: 320, last: 'A' })];
  for (const s of all) assert.ok(typeof s === 'string' && s.length > 5 && !/undefined|NaN|null/.test(s) && !s.includes(String.fromCharCode(0x2014)), `${lang}: "${s}"`);
  assert.match(t.running.ap('X'), lang === 'tr' ? /0,7 ve 1,6 s.*en az 30 s.*entrainment/ : /0\.7 and 1\.6 s.*at least 30 s.*entrainment/);
  assert.match(t.ending({ kind: 'ended', tcl: 320, last: 'V' }), lang === 'tr' ? /son olay V.*retrograd kol.*8\.5D/ : /last event a V.*retrograde limb.*8\.5D/);
  assert.match(t.running['cryo-map']('X'), /-20 °C/);
  assert.match(t.energies.cryo, /-40 °C/);
  assert.match(t.waited(['X']), lang === 'tr' ? /30 dk sonra iletim geri döndü/ : /After 30 min conduction returned/);
  assert.match(t.blocked({ kind: 'ap', ms: 1000 }), lang === 'tr' ? /1 s sonra/ : /1 s after/);
}
assert.match(LIVE_CASE_TEXT['ort-left'].tr.hints.join(' '), /ORT sırasında RF.*bir V ile biter.*30 dk bekle/);
assert.match(LIVE_CASE_TEXT['ort-left'].en.hints.join(' '), /RF during ORT.*ends on a V.*Wait 30 min/);

console.log('PASS ep-live F59: accessory pathway RF blocks 1 s after the onset (0.7-1.6 s) and ORT ends on a V; a short application leaves an injured pathway that conducts again at the 30-minute observation (ORT re-inducible), 30 s of continuous RF is permanent; manifest delta lost and back; cryomapping blocks reversibly (compact node AV block resolves on stopping, RF there stays; pathway and slow pathway rewarm, last event V or A), cryoablation permanent after freezeMs, cryo refused at the CTI; ending readout paced / continues; TR/EN text (Handbook 8.1B, 8.5D, 8.8A)');
