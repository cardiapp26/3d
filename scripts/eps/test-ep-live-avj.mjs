// F57 (WP53 live, Handbook 8.2A-B, Tracing 8.2a-ii): permanent AF with a rapid ventricular response and AV junction
// ablation. The compact node blocks only with sustained RF (15 s here, the handbook's 10-20 s); junctional tachycardia
// that slows, then Wenckebach, then complete block; an earlier stop recovers; other targets and other cases unchanged.
import assert from 'node:assert/strict';
import { createLiveHeart, LIVE_CASES, RF_LESION_MS, AVJ_RF } from '../../src/eps/ep-live-model.js';
import { rfPlan, rfJunctionalCl, avjNodeFactor, avjStage, stopAvj } from '../../src/eps/ep-live-rf.js';
import { LIVE_TEXT, LIVE_CASE_TEXT } from '../../src/eps/ep-live-text.js';
import { epRecording, epClips, measure } from '../../src/eps/ep-cases.js';
import { EP_CLIP_TEXT } from '../../src/eps/ep-case-text.js';

const ID = 'af-avj';
const vs = (h, from, to) => h.beats().map((b) => b.v).filter((t) => t >= from && t < to);
function rr(h, from, to) {
  const v = vs(h, from, to), d = v.slice(1).map((x, i) => x - v[i]);
  const mean = d.reduce((a, b) => a + b, 0) / d.length;
  return { n: d.length, mean, sd: Math.sqrt(d.reduce((a, b) => a + (b - mean) ** 2, 0) / d.length), min: Math.min(...d), max: Math.max(...d) };
}
const junctionalHs = (h, from, to) => h.events(from, to)['his-d'].filter((e) => e.type === 'H' && e.path == null && !e.retro).map((e) => e.t);

// ---- The case: permanent AF from the start, rapid irregular response, a His before each conducted QRS. ----
const base = createLiveHeart(ID); base.advanceTo(30000);
const r0 = rr(base, 2000, 30000);
{
  assert.ok(LIVE_CASES[ID].af.permanent && LIVE_CASES[ID].avjRf, 'permanent AF case with the staged AV junction response');
  assert.ok(base.status().afActive && base.status().afSustained, 'AF runs from the start, sustained');
  assert.ok(r0.mean < 450 && r0.sd > 20, `rapid (${Math.round(r0.mean)} ms) and irregular (SD ${Math.round(r0.sd)} ms)`);
  assert.ok(!base.events(0, 30000)['ecg-ii'].some((e) => e.type === 'P'), 'no sinus P wave');
  const hs = base.events(2000, 30000)['his-d'].filter((e) => e.type === 'H').map((e) => e.t);
  for (const v of vs(base, 2000, 30000)) assert.ok(hs.some((t) => Math.abs(v - t - LIVE_CASES[ID].hv) < 1), `His before the QRS at ${Math.round(v)}`);
}

// ---- Sustained RF at the compact node: junctional tachycardia, Wenckebach, complete block at AVJ_RF.blockAt. ----
const T0 = 20000;
{
  assert.equal(AVJ_RF.blockAt, 15000, 'within the handbook 10-20 s');
  const h = createLiveHeart(ID); h.advanceTo(T0);
  h.rfStart('compact-node', T0);
  assert.equal(h.rf().staged, true, 'the panel reads the staged flag');
  const stages = [];
  for (let t = T0; t < T0 + AVJ_RF.blockAt - 1; t += 500) { h.advanceTo(t); stages.push(h.avjStage()); }
  assert.deepEqual([...new Set(stages)], ['heating', 'junctional', 'wenckebach'], 'stage order');
  assert.equal(h.status().avBlock, false, 'no block before blockAt');
  assert.ok(h.rf().effect === undefined && h.lesions().length === 0, 'no lesion yet');
  // Junctional tachycardia within seconds, gradually slowing, ending at wenckAt.
  const jh = junctionalHs(h, T0 + AVJ_RF.junctionalAt, T0 + AVJ_RF.wenckAt);
  assert.ok(jh.length >= 6, `junctional rhythm takes over (${jh.length} junctional His beats)`);
  assert.ok(jh[0] - T0 < 3000, 'within seconds of current onset');
  const hh = jh.slice(1).map((t, i) => t - jh[i]);
  assert.ok(hh[0] < 450 && hh.at(-1) > hh[0] + 100, `junctional cycle slows (${hh[0]} to ${hh.at(-1)} ms)`);
  assert.equal(junctionalHs(h, T0 + AVJ_RF.wenckAt, T0 + AVJ_RF.blockAt).length, 0, 'junctional beats give way to Wenckebach');
  const rw = rr(h, T0 + AVJ_RF.wenckAt, T0 + AVJ_RF.blockAt - 1);
  assert.ok(rw.mean > 1.5 * r0.mean, `Wenckebach stage: slower conducted AF (${Math.round(rw.mean)} vs ${Math.round(r0.mean)} ms)`);
  h.advanceTo(T0 + AVJ_RF.blockAt + 1);
  assert.equal(h.status().avBlock, true, 'complete AV block after 15 s of continuous RF');
  assert.deepEqual(h.lesions().map((l) => [l.target, l.effect]), [['compact-node', 'av-block']]);
  assert.equal(h.rf().effect, 'av-block', 'the panel ends RF on the effect');
  h.rfStop(); h.advanceTo(T0 + 40000);
  assert.equal(h.avjStage(), 'block');
  const re = rr(h, T0 + AVJ_RF.blockAt + 3000, T0 + 40000);
  assert.ok(Math.abs(re.mean - LIVE_CASES[ID].junctionalCl) < 1 && re.sd < 1, 'junctional escape about 40/min below the nodal block');
  assert.ok(h.status().afActive, 'the atria stay in AF');
}

// ---- Block only with sustained RF: an earlier stop recovers, repeated short applications never block. ----
{
  for (const ms of [AVJ_RF.wenckAt + 1000, AVJ_RF.blockAt - 200]) {
    const h = createLiveHeart(ID); h.advanceTo(T0);
    h.rfStart('compact-node', T0); h.advanceTo(T0 + ms); h.rfStop();
    h.advanceTo(T0 + ms + 100);
    assert.equal(h.avjStage(), 'recovering', `${ms} ms: recovering`);
    h.advanceTo(T0 + AVJ_RF.blockAt + 5000);
    assert.equal(h.status().avBlock, false, `${ms} ms of RF: no block`);
    assert.equal(h.lesions().length, 0, `${ms} ms of RF: no lesion`);
    h.advanceTo(T0 + ms + AVJ_RF.recoverMs + 20000);
    assert.equal(h.avjStage(), 'recovered');
    const rec = rr(h, T0 + ms + AVJ_RF.recoverMs, T0 + ms + AVJ_RF.recoverMs + 20000);
    assert.ok(Math.abs(rec.mean - r0.mean) < 0.15 * r0.mean, `${ms} ms: the rapid response returns (${Math.round(rec.mean)} vs ${Math.round(r0.mean)} ms)`);
  }
  // Three 12 s applications (36 s of RF in all) with 3 s gaps: never 15 s in a row, never block.
  const h = createLiveHeart(ID); let t = T0; h.advanceTo(t);
  for (let k = 0; k < 3; k++) { h.rfStart('compact-node', t); t += 12000; h.advanceTo(t); h.rfStop(); t += 3000; h.advanceTo(t); }
  h.advanceTo(t + 20000);
  assert.ok(!h.status().avBlock && h.lesions().length === 0, 'interrupted RF: no block');
  // The early stop helper keeps the value it was given (immutable).
  const on = Object.freeze({ start: 0, stop: null }), off = stopAvj(on, 9000);
  assert.ok(on.stop === null && off.stop === 9000 && stopAvj(off, 12000) === off && stopAvj(null, 1) === null);
}

// ---- Only at the compact node; other cases keep the single 4 s lesion. ----
{
  for (const target of ['slow-pathway', 'left-lateral', 'posteroseptal', 'cti', 'la-focus', 'vt-isthmus']) {
    const h = createLiveHeart(ID); h.advanceTo(T0); h.rfStart(target, T0); h.advanceTo(T0 + 25000);
    assert.ok(!h.status().avBlock && h.avjStage() === null && h.rf().staged === false, `${target}: no AV block`);
    assert.equal(rfPlan(target, LIVE_CASES[ID]).lesionMs, RF_LESION_MS);
  }
  assert.deepEqual(rfPlan('compact-node', LIVE_CASES.normal), { kind: 'lesion', lesionMs: RF_LESION_MS, effectAt: null, junctionalAt: null, staged: false });
  assert.deepEqual(rfPlan('slow-pathway', LIVE_CASES['avnrt-typical']), { kind: 'lesion', lesionMs: RF_LESION_MS, effectAt: null, junctionalAt: 900, staged: false });
  const n = createLiveHeart('normal'); n.advanceTo(2000); n.rfStart('compact-node', 2000); n.advanceTo(2000 + RF_LESION_MS + 1);
  assert.ok(n.status().avBlock && n.avjStage() === null, 'normal case: block after RF_LESION_MS, unstaged');
  assert.equal(rfJunctionalCl({ staged: false, token: 0 }, 99999), 620, 'slow pathway junctional cycle unchanged');
}

// ---- Pure staging: the nodal factor rises with RF time and fades after an early stop. ----
{
  const live = { start: 0, stop: null };
  assert.equal(avjNodeFactor(null, 5000), 1);
  assert.equal(avjNodeFactor(live, AVJ_RF.junctionalAt - 1), 1, 'unchanged while heating');
  assert.ok(avjNodeFactor(live, AVJ_RF.wenckAt) > avjNodeFactor(live, AVJ_RF.junctionalAt) && avjNodeFactor(live, AVJ_RF.blockAt) === AVJ_RF.nodeFactor[1], 'rises to blockAt');
  const stopped = { start: 0, stop: 10000 }, f = avjNodeFactor(live, 10000);
  assert.equal(avjNodeFactor(stopped, 10000), f);
  assert.ok(avjNodeFactor(stopped, 10000 + AVJ_RF.recoverMs / 2) < f && avjNodeFactor(stopped, 10000 + AVJ_RF.recoverMs) === 1, 'fades over recoverMs');
  assert.deepEqual([0, 2500, 8000].map((t) => avjStage(live, t)), ['heating', 'junctional', 'wenckebach']);
  assert.equal(avjStage({ start: 0, stop: 1000 }, 1500), 'recovered', 'stopped while heating: nothing to recover');
  assert.equal(rfJunctionalCl({ staged: true, token: 0 }, AVJ_RF.junctionalAt), AVJ_RF.junctionalCl[0]);
  assert.equal(rfJunctionalCl({ staged: true, token: 0 }, AVJ_RF.wenckAt), null);
}

// ---- Cardioversion: brief sinus rhythm, AF returns; a shock also ends a staged application. ----
{
  const h = createLiveHeart(ID); h.advanceTo(T0);
  h.rfStart('compact-node', T0); h.advanceTo(T0 + 8000);
  h.cardiovert(T0 + 8000); h.advanceTo(T0 + 8000 + 1500);
  assert.ok(!h.status().afActive && h.events(T0 + 8000, T0 + 9500)['ecg-ii'].some((e) => e.type === 'P'), 'sinus after the shock');
  h.advanceTo(T0 + 8000 + LIVE_CASES[ID].af.recurMs + 500);
  assert.ok(h.status().afActive, 'permanent AF returns');
  h.advanceTo(T0 + 40000);
  assert.ok(!h.status().avBlock && h.avjStage() === 'recovered', 'the shock stopped the RF');
}

// ---- Text: name, hints from the handbook (indication, site, timeline, pacing strategy), RF status line. ----
{
  const no = (s) => !s.includes(String.fromCharCode(0x2014));
  for (const lang of ['tr', 'en']) {
    const c = LIVE_CASE_TEXT[ID][lang], all = c.hints.join(' ');
    assert.match(c.name, lang === 'tr' ? /Kalıcı AF/ : /Permanent AF/);
    assert.match(all, /10-20 s/); assert.match(all, /VVIR/); assert.match(all, /DDD/); assert.match(all, /80/);
    assert.match(all, lang === 'tr' ? /Wenckebach.*tam AV blok/ : /Wenckebach.*complete AV block/);
    assert.match(all, lang === 'tr' ? /edinsel uzun QT/ : /acquired long QT/);
    assert.match(all, /15 s/);
    assert.ok(c.hints.every((x) => no(x) && !/undefined|NaN/.test(x)));
    const t = LIVE_TEXT[lang];
    assert.match(t.rfRunning(t.targets['compact-node'], true), /15 s/);
    assert.match(t.rfRunning(t.targets['compact-node']), /4 s/, 'other cases keep the 4 s line');
  }
}

// ---- Strip: Tracing 8.2a-ii on the AVNRT treatment tab. ----
{
  const r = epRecording('avj-ablation');
  assert.deepEqual([r.caseId, r.section], ['avnrt-typical', 'treatment']);
  assert.ok(epClips('avnrt-typical', 'treatment').includes('avj-ablation'));
  for (const c of r.calipers) assert.equal(measure(r, c), r.teachingNumbers[c.label], c.label);
  assert.deepEqual(r.markers.map((m) => m.label.en[0]), ['A', 'B', 'C', 'D', 'E'], 'stages A-E');
  const qrs = r.events['ecg-ii'].filter((e) => e.type === 'V').map((e) => e.t), d = r.markers[3].t, e = r.markers[4].t;
  assert.ok(!qrs.some((t) => t > d && t < e), 'complete block without an escape rhythm');
  assert.ok(r.events.rv.some((x) => x.type === 'S' && x.t === e), 'pacing on at E');
  assert.ok(r.events['ecg-v1'].filter((x) => x.type === 'V' && x.t < d).every((x) => x.amp > 0), 'RBBB: positive V1 before pacing');
  for (const lang of ['tr', 'en']) assert.match(EP_CLIP_TEXT['avj-ablation'][lang].evidence, /10-20 s/);
}

console.log(`PASS ep-live-avj: permanent AF (RR ${Math.round(r0.mean)} ms), junctional tachycardia then Wenckebach, complete block only after ${AVJ_RF.blockAt / 1000} s of continuous RF, recovery after an early stop, other targets and cases unchanged, Tracing 8.2a-ii strip`);
