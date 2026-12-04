// Live AF (phase F55, WP51b): AF per catheter on the standard catheters (Handbook 3.6, Tracing 3.6: chaotic HRA,
// distal CS regular at about 150 ms, a small His before every conducted QRS), seeded AF as a complication of an SVT
// study that only aggressive atrial stimulation starts (Handbook 1.2A iii), and the Tracing 3.6 strip.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLiveHeart, planTrain, LIVE_CASES } from '../../src/eps/ep-live-model.js';
import { AF_SITES, cycleStats, afEpisode, defaultSeed, prng } from '../../src/eps/ep-live-af.js';
import { LIVE_CASE_TEXT } from '../../src/eps/ep-live-text.js';
import { epRecording, epClips, measure } from '../../src/eps/ep-cases.js';
import { EP_CLIP_TEXT } from '../../src/eps/ep-case-text.js';

const ID = 'af-incidental';
const aTimes = (e, ch) => (e[ch] || []).filter((x) => x.type === 'A').map((x) => x.t);
const burst = (start, s1, n = 10) => planTrain({ site: 'hra', start, s1, n });
// The aggressive train of the case text: the stimulator's S1 stops at 200 ms, so S2 180 and S3 170 (S4 160 meets the ERP).
const aggressive = (start) => planTrain({ site: 'hra', start, s1: 200, n: 10, extras: [180, 170, 160] });
/** A heart of `id` (seed) given `trains`, advanced to `until`. */
const run = (id, seed, trains, until) => { const h = createLiveHeart(id, { seed }); h.advanceTo(1500); for (const tr of trains) h.stimulate(tr); h.advanceTo(until); return h; };
const afSd = (h, from, to) => Object.fromEntries(['cs-12', 'cs-34', 'cs-56', 'cs-78', 'cs-910', 'abl-d', 'hra'].map((ch) => [ch, cycleStats(aTimes(h.events(from, to), ch))]));

// The model stays small: AF lives in ep-live-af.js, its text in ep-live-text-af.js.
for (const f of ['ep-live-model.js', 'ep-live-text.js']) assert.ok(readFileSync(new URL(`../../src/eps/${f}`, import.meta.url), 'utf8').split('\n').length <= 801, `${f} at most 800 lines`);
for (const f of ['ep-live-af.js', 'ep-live-text-af.js']) assert.ok(!readFileSync(new URL(`../../src/eps/${f}`, import.meta.url), 'utf8').includes(String.fromCharCode(0x2014)), `no em dash in ${f}`);

// Acceptance 1 (CH3-17, Tracing 3.6): during AF the distal CS cycle is regular (~150 ms) and the HRA chaotic: CS 1-2 SD
// far below the HRA SD, on the incidental AF case (several seeds with a sustained episode) and on pre-excited AF.
const sustainedSeeds = [];
for (let seed = 1; sustainedSeeds.length < 3 && seed < 200; seed++) {
  const h = run(ID, seed, [aggressive(2000)], 9000);
  if (h.status().afSustained) sustainedSeeds.push(seed);
}
assert.equal(sustainedSeeds.length, 3, 'some seeds give a sustained episode');
const wpw = createLiveHeart('wpw-left'); wpw.stimulate(burst(1000, 240)); wpw.advanceTo(14000);
assert.ok(wpw.status().afActive, 'pre-excited AF induced as before');
for (const [label, h, from] of [...sustainedSeeds.map((s) => [`seed ${s}`, run(ID, s, [aggressive(2000)], 14000), 5000]), ['wpw-left', wpw, 6000]]) {
  const sd = afSd(h, from, from + 8000);
  assert.ok(sd['cs-12'].n >= 40 && sd.hra.n >= 40, `${label}: enough cycles`);
  assert.ok(Math.abs(sd['cs-12'].mean - 150) <= 5, `${label}: distal CS cycle about 150 ms (${sd['cs-12'].mean})`);
  assert.ok(sd['cs-12'].sd < sd.hra.sd / 3, `${label}: CS 1-2 SD ${sd['cs-12'].sd} < HRA SD ${sd.hra.sd}`);
  assert.ok(sd['cs-12'].sd <= 6 && sd.hra.sd >= 25, `${label}: regular distal CS, chaotic HRA`);
  assert.ok(sd['cs-12'].sd < sd['cs-56'].sd && sd['cs-56'].sd < sd['cs-910'].sd && sd['cs-910'].sd < sd.hra.sd, `${label}: organization lost from distal CS to HRA`);
  // Distal CS amplitude varies (Tracing 3.6).
  const amps = new Set(h.events(from, from + 8000)['cs-12'].filter((x) => x.type === 'A').map((x) => x.amp));
  assert.ok(amps.size >= 10, `${label}: distal CS amplitude varies`);
}
// The site generators follow AF_SITES: the distal CS the most regular, the HRA the least.
assert.ok(AF_SITES['cs-12'].cl === 150 && AF_SITES['cs-12'].jitter < AF_SITES.hra.jitter);

// His recording during AF (Tracing 3.6): a small His deflection HV before every conducted QRS; no sinus P wave.
{
  const h = run(ID, sustainedSeeds[0], [aggressive(2000)], 14000), e = h.events(5000, 14000);
  const conducted = h.beats().filter((b) => b.v > 5000 && b.origin === 'his');
  const hs = e['his-d'].filter((x) => x.type === 'H').map((x) => x.t);
  assert.ok(conducted.length >= 12, 'conducted beats in AF');
  for (const b of conducted) assert.ok(hs.some((t) => Math.abs(b.v - t - LIVE_CASES[ID].hv) < 1), `His ${LIVE_CASES[ID].hv} ms before the QRS at ${Math.round(b.v)}`);
  const rr = conducted.slice(1).map((b, i) => Math.round(b.v - conducted[i].v));
  assert.ok(new Set(rr).size >= 6 && cycleStats(conducted.map((b) => b.v)).sd > 20, `irregularly irregular RR ${rr.join(',')}`);
  assert.ok(!e['ecg-ii'].some((x) => x.type === 'P') && e['ecg-ii'].some((x) => x.type === 'f'), 'no organized P wave, f waves');
  assert.ok(aTimes(e, 'his-d').length >= 30, 'small atrial deflections on the His channel');
  h.cardiovert(14000); h.advanceTo(19000);
  assert.ok(!h.status().afActive && h.events(16000, 19000)['ecg-ii'].some((x) => x.type === 'P'), 'a sustained episode ends with cardioversion');
}

// Acceptance 2 (ch1-incidental-af-induction): seeded AF. The same seed and stimuli give the same events; another seed
// another AF. The default seed is the one the heart always used, so the other cases do not change.
{
  const a = run(ID, 3, [aggressive(2000)], 12000), b = run(ID, 3, [aggressive(2000)], 12000), c = run(ID, 4, [aggressive(2000)], 12000);
  assert.equal(JSON.stringify(a.events(0, 12000)), JSON.stringify(b.events(0, 12000)), 'same seed: same run');
  assert.notEqual(JSON.stringify(a.events(0, 12000)), JSON.stringify(c.events(0, 12000)), 'another seed: another run');
  assert.equal(createLiveHeart(ID).seed, defaultSeed(ID));
  const x = createLiveHeart('wpw-left'), y = createLiveHeart('wpw-left', { seed: defaultSeed('wpw-left') });
  for (const h of [x, y]) { h.stimulate(burst(1000, 240)); h.advanceTo(9000); }
  assert.equal(JSON.stringify(x.events(0, 9000)), JSON.stringify(y.events(0, 9000)), 'default seed unchanged');
}
// Only aggressive atrial stimulation starts it: couplings of 200 ms or more never do (bursts, the S2 decrement at
// drives 600 and 400 down to 200 ms, the minimum protocol's range), whatever the seed.
for (let seed = 1; seed <= 25; seed++) {
  const trains = [burst(2000, 200), burst(6000, 250), burst(10000, 300, 20)];
  let t = 18000;
  for (const s1 of [600, 400]) for (let s2 = s1 === 600 ? 400 : 380; s2 >= 200; s2 -= 10) { trains.push(planTrain({ site: 'hra', start: t, s1, n: 8, extras: [s2] })); t += 8 * s1 + 2500; }
  const h = createLiveHeart(ID, { seed });
  h.advanceTo(1500); for (const tr of trains) h.stimulate(tr);
  for (let k = 2000; k <= t; k += 250) { h.advanceTo(k); assert.ok(!h.status().afActive, `seed ${seed}: no AF at couplings of 200 ms or more (t ${k})`); }
}
// Aggressive trains start AF on some seeds: most episodes end by themselves within seconds and sinus rhythm
// returns, some are sustained until cardioversion, some bursts start nothing.
{
  const out = { none: 0, self: 0, sustained: 0 };
  for (let seed = 1; seed <= 40; seed++) {
    const h = run(ID, seed, [aggressive(2000)], 4500);
    const started = h.status().afActive || h.events(2000, 4500)['cs-12'].some((x) => x.origin === 'af');
    if (!started) { out.none++; continue; }
    h.advanceTo(15000);
    if (h.status().afActive) { assert.ok(h.status().afSustained, `seed ${seed}: still running only when sustained`); out.sustained++; continue; }
    out.self++;
    const last = Math.max(...h.events(2000, 15000)['cs-12'].filter((x) => x.origin === 'af').map((x) => x.t));
    assert.ok(h.events(last, 15000).hra.some((x) => x.type === 'A' && x.origin === 'sinus'), `seed ${seed}: sinus rhythm after the episode`);
  }
  assert.ok(out.self > out.sustained && out.sustained >= 3 && out.none >= 3, `episodes ${JSON.stringify(out)}`);
}
// The case's default seed (the case text): the train from sinus rhythm starts nothing twice, then a self-terminating
// episode, nothing, then a sustained one; each repeat draws again.
{
  const h = createLiveHeart(ID); h.advanceTo(1500);
  const seen = [];
  for (let k = 0, t = 2000; k < 5; k++, t += 14000) {
    h.stimulate(aggressive(t));
    const states = [];
    for (let x = t + 500; x <= t + 14000; x += 500) { h.advanceTo(x); states.push(h.status().afActive ? (h.status().afSustained ? 'sustained' : 'self') : 'none'); }
    seen.push(states.includes('sustained') ? 'sustained' : states.includes('self') ? (states.at(-1) === 'none' ? 'self' : 'running') : 'none');
  }
  assert.deepEqual(seen, ['none', 'none', 'self', 'none', 'sustained']);
}
// afEpisode: nothing and no draw at a coupling of cl or more; a draw below it.
{
  const risk = LIVE_CASES[ID].af.risk, r1 = prng(5), r2 = prng(5);
  assert.equal(afEpisode(risk, risk.cl, r1), null);
  assert.equal(r1(), r2(), 'no random number used at a long coupling');
  assert.equal(afEpisode(null, 100, r1), null);
  const eps = Array.from({ length: 400 }, (_, i) => afEpisode(risk, 180, prng(i + 1))).filter(Boolean);
  assert.ok(eps.length > 60 && eps.length < 140, `about ${risk.p} of draws start AF (${eps.length}/400)`);
  assert.ok(eps.every((x) => x.sustained ? x.ms == null : x.ms >= risk.selfEnd[0] && x.ms <= risk.selfEnd[1]));
}

// Case text (TR/EN): the complication and its 10%, cardioversion, Tracing 3.6 reading, seed.
for (const lang of ['tr', 'en']) {
  const c = LIVE_CASE_TEXT[ID][lang], hints = c.hints.join(' ');
  assert.ok(c.name && c.hints.length >= 6);
  assert.match(hints, /(10%|%10).*1\.2A/);
  assert.match(hints, lang === 'tr' ? /kardiyoversiyon/ : /cardioversion/);
  assert.match(hints, lang === 'tr' ? /Trase 3\.6.*HRA.*CS 1-2.*150 ms/ : /Tracing 3\.6.*HRA.*CS 1-2.*150 ms/);
  assert.match(hints, lang === 'tr' ? /His defleksiyonu/ : /His deflection/);
  assert.match(hints, lang === 'tr' ? /tohum/ : /seeded/);
  assert.match(hints, /3\.6A-B/);
}

// Tracing 3.6 strip on the AF case: CS 1-2 regular at about 150 ms, HRA chaotic, His before every QRS.
{
  const r = epRecording('af-catheters');
  assert.ok(epClips('af-pvi', 'diagnosis').includes('af-catheters'), 'strip in the AF case diagnosis');
  const cs = cycleStats(aTimes(r.events, 'cs-12')), hra = cycleStats(aTimes(r.events, 'hra'));
  assert.ok(Math.abs(cs.mean - 150) <= 2 && cs.sd < 3 && hra.sd > 30 && cs.sd < hra.sd / 10, `strip: CS ${JSON.stringify(cs)}, HRA ${JSON.stringify(hra)}`);
  const m = Object.fromEntries(r.calipers.map((c) => [c.label, measure(r, c)]));
  assert.deepEqual(m, r.teachingNumbers);
  const hs = r.events['his-d'].filter((x) => x.type === 'H').map((x) => x.t);
  for (const v of r.events['ecg-ii'].filter((x) => x.type === 'V').map((x) => x.t)) assert.ok(hs.includes(v - 45), `H 45 ms before the QRS at ${v}`);
  assert.ok(!r.events['ecg-ii'].some((x) => x.type === 'P'), 'no organized P wave');
  for (const lang of ['tr', 'en']) {
    const t = EP_CLIP_TEXT['af-catheters'][lang];
    assert.ok(t.btn && t.title && t.neutral && t.evidence);
    assert.match(t.evidence, /150 ms.*3\.6A-B.*HV 45 ms/);
    assert.match(t.title, lang === 'tr' ? /Trase 3\.6/ : /Tracing 3\.6/);
  }
}

console.log(`PASS ep-live-af F55: AF on the catheters (Tracing 3.6): distal CS cycle ~150 ms with SD far below the HRA SD and organization lost towards the HRA (incidental and pre-excited AF), His before every conducted QRS, irregular RR, f waves; seeded incidental AF (Handbook 1.2A iii): same seed same run, default seeds unchanged, never at couplings of 200 ms or more, aggressive trains (S1 200, S2 180, S3 170) start self-terminating (most), sustained (cardioverted) or no episodes by seed, the default seed's sequence; case text TR/EN; Tracing 3.6 strip`);
