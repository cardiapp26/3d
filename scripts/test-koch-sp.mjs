import assert from 'node:assert/strict';
import { DEFAULT_SITE, ZONES, assessSite, clampSite, ratioLabel, sitePoint, siteSignals, siteZone } from '../src/koch-sp-model.js';
import { EGM_BEATS, EGM_CHANNELS, EGM_TIMES, channelTrace, peakBetween } from '../src/koch-sp-egm.js';
import { KOCH_SP_TEXT, heightLevel } from '../src/koch-sp-text.js';
import { ENTRANCE, LANDMARKS, LAYERS, PIVOT, functionalAt, landmarkNear, vectorAt } from '../src/koch-sp-functional.js';

// The default site is the slow pathway target: small A, large V, no His.
const target = assessSite(DEFAULT_SITE);
assert.equal(target.zone, 'target');
assert.ok(target.ratio > 0.15 && target.ratio < 0.5, `target A:V ${target.ratioText}`);
assert.ok(target.his < 0.01 && target.slowPotential > 0.99 && !target.danger);

// Direction rules: toward the annulus the A shrinks, toward Todaro it grows; up the triangle a His appears.
assert.ok(siteSignals({ u: 0.18, v: 0.95 }).ratio < target.ratio, 'annulus side: smaller A:V');
assert.ok(siteSignals({ u: 0.18, v: 0.55 }).ratio > target.ratio, 'Todaro side: larger A:V');
for (let u = 0; u < 0.5; u += 0.05) assert.equal(siteSignals({ u, v: 0.8 }).his, 0, `no His potential low in the triangle (u ${u})`);
assert.ok(siteSignals({ u: 0.9, v: 0.8 }).his > siteSignals({ u: 0.7, v: 0.8 }).his, 'His grows toward the apex');

// Zones.
assert.equal(siteZone({ u: 0.9, v: 0.6 }), 'his');
assert.equal(siteZone({ u: 0.55, v: 0.2 }), 'fast');
assert.equal(siteZone({ u: 0.5, v: 0.8 }), 'mid');
assert.equal(siteZone({ u: 0.04, v: 0.5 }), 'cs');
assert.equal(siteZone({ u: 0.1, v: 0.35 }), 'atrial');
assert.equal(siteZone({ u: 0.1, v: 1 }), 'ventricular');
assert.ok(assessSite({ u: 0.9, v: 0.6 }).danger && assessSite({ u: 0.55, v: 0.2 }).danger);
const seen = new Set();
for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) seen.add(siteZone({ u: i / 20, v: j / 20 }));
assert.deepEqual([...seen].sort(), [...ZONES].sort(), 'every zone is reachable on the triangle');

// Inputs and labels.
assert.deepEqual(clampSite({ u: -1, v: 2 }), { u: 0, v: 1 });
assert.throws(() => clampSite({ u: NaN, v: 0 }), RangeError);
assert.equal(ratioLabel(0.25), '1:4.0');
assert.equal(ratioLabel(2), '2.0:1');

// Triangle map: corners and the CS ostium at the middle of the base.
const lerp = (a, b, f) => a + (b - a) * f;
const frame = { todaro: 0, csOs: 10, hinge: 20, apex: 100 };
assert.equal(sitePoint({ u: 0, v: 0 }, frame, lerp), 0);
assert.equal(sitePoint({ u: 0, v: 0.5 }, frame, lerp), 10);
assert.equal(sitePoint({ u: 0, v: 1 }, frame, lerp), 20);
assert.equal(sitePoint({ u: 1, v: 0.3 }, frame, lerp), 100);

// Recording: the ablation channel follows the model; reference channels do not move.
const T = EGM_TIMES;
const abl = site => channelTrace('abld', assessSite(site));
const aPeak = trace => peakBetween(trace, T.ablA - 10, T.ablA + 10);
const vPeak = trace => peakBetween(trace, T.ablV - 15, T.ablV + 15);
const atAnnulus = abl({ u: 0.18, v: 0.98 }), atTodaro = abl({ u: 0.18, v: 0.3 });
assert.ok(aPeak(atAnnulus) < aPeak(atTodaro) && vPeak(atAnnulus) > vPeak(atTodaro), 'A falls and V rises toward the annulus');
const hisWindow = trace => peakBetween(trace, T.hisH - 4, T.hisH + 4);
assert.ok(hisWindow(abl({ u: 0.9, v: 0.7 })) > 3 * hisWindow(abl(DEFAULT_SITE)) + 0.05, 'His deflection on the ablation channel near the apex');
assert.deepEqual(channelTrace('csp', assessSite({ u: 0.9, v: 0.1 })), channelTrace('csp', target), 'CS reference independent of the tip');
assert.ok(EGM_BEATS.length === 2 && EGM_CHANNELS.length === 7);
assert.ok(T.csp < T.csd && T.hra < T.csp, 'sinus: HRA first, then proximal before distal CS (concentric)');
assert.ok(T.hisH - T.hisA >= 60 && T.hisV - T.hisH >= 35, 'AH and HV in a normal range');

// Texts: both languages carry every zone and advice ({r} placeholder where the ratio matters).
for (const lang of ['tr', 'en']) {
  const t = KOCH_SP_TEXT[lang];
  for (const zone of ZONES) assert.ok(t.zones[zone] && t.advice[zone], `${lang} ${zone}`);
  for (const zone of ['target', 'atrial', 'ventricular']) assert.ok(t.advice[zone].includes('{r}'));
  assert.ok(!JSON.stringify(t).includes(String.fromCharCode(0x2014)), `${lang}: no em dash`);
}
// Functional layers (Sakamoto 2026): PF and wave speed peak at the slow pathway entrance, fall with distance and
// where the RIE runs deep or is fractionated; vectors converge on the entrance, ascend toward the His above it and
// a bystander vector descends near landmark (e); the pivot point is about 10 mm (0.12 of the frame) from the entrance.
const atEntrance = functionalAt(ENTRANCE);
for (const far of [{ u: 0.9, v: 0.2 }, { u: 0.05, v: 0.1 }, { u: 0.6, v: 0.65 }, { u: 0.3, v: 0.55 }]) {
  const f = functionalAt(far);
  assert.ok(f.pf < atEntrance.pf && f.speed < atEntrance.speed, `PF and speed lower away from the entrance ${JSON.stringify(far)}`);
}
assert.ok(atEntrance.pf > 0.9 && atEntrance.speed > 0.95);
assert.ok(functionalAt({ u: 0.3, v: 0.55 }).pf < functionalAt({ u: 0.3, v: 0.9 }).pf || functionalAt({ u: 0.3, v: 0.55 }).fractionation > 0.5, 'fractionated tail has lower PF');
for (const s of [{ u: 0.1, v: 0.5 }, { u: 0.3, v: 0.95 }, { u: 0.25, v: 0.6 }]) {
  const v = vectorAt(s), toward = { du: ENTRANCE.u - s.u, dv: ENTRANCE.v - s.v };
  assert.ok(v.du * toward.du + v.dv * toward.dv > 0, `vector points to the entrance ${JSON.stringify(s)}`);
}
assert.equal(vectorAt({ u: 0.7, v: 0.2 }).kind, 'ascending');
assert.equal(vectorAt({ u: 0.58, v: 0.4 }).kind, 'bystander');
assert.ok(vectorAt({ u: 0.58, v: 0.4 }).du < 0, 'bystander vector descends');
const pivotDist = Math.hypot(PIVOT.u - ENTRANCE.u, PIVOT.v - ENTRANCE.v);
assert.ok(pivotDist > 0.08 && pivotDist < 0.2, `pivot about 10 mm from the entrance (${pivotDist.toFixed(2)})`);
assert.deepEqual(LANDMARKS.map((l) => l.id), ['a', 'b', 'c', 'd', 'e']);
assert.ok(LANDMARKS.find((l) => l.id === 'a').u > LANDMARKS.find((l) => l.id === 'b').u && LANDMARKS.find((l) => l.id === 'b').u > ENTRANCE.u, 'His above the nodal-His transition above the entrance');
assert.equal(landmarkNear(ENTRANCE).id, 'c');
assert.equal(landmarkNear({ u: 0.4, v: 0.9 }, 0.05), null);
assert.deepEqual([...LAYERS], ['pf', 'vectors', 'speed', 'landmarks']);
for (const lang of ['tr', 'en']) {
  const f = KOCH_SP_TEXT[lang].func;
  for (const k of LAYERS) assert.ok(f.layers[k], `${lang} layer ${k}`);
  for (const l of LANDMARKS) assert.equal(f.points[l.id].length, 2, `${lang} point ${l.id}`);
  for (const k of ['convergence', 'converging', 'ascending', 'descending', 'bystander']) assert.ok(f.vectorKinds[k], `${lang} vector ${k}`);
  assert.ok(f.source.includes('1398'), `${lang} cites the study`);
}
// AV block risk reading (Handbook 1.2A, 8.3B): one reading per height band, it changes with the
// catheter height; only the CS ostium level carries the 0.5-1 % figure and the default target reads it.
assert.deepEqual([0, 0.1, 0.19, 0.2, 0.39, 0.5, 0.7, 0.9, 1].map(heightLevel), [0, 0, 0, 1, 1, 2, 3, 4, 4]);
assert.equal(heightLevel(DEFAULT_SITE.u), 0, 'default target at the CS ostium level band');
for (const lang of ['tr', 'en']) {
  const r = KOCH_SP_TEXT[lang].risk, pct = lang === 'tr' ? '%0,5-1' : '0.5-1 %';
  assert.equal(r.levels.length, KOCH_SP_TEXT[lang].heightValue.length, `${lang}: a risk reading per height band`);
  const reads = [0.05, 0.3, 0.5, 0.7, 0.9].map(u => r.levels[heightLevel(u)]);
  assert.equal(new Set(reads).size, 5, `${lang}: the risk reading changes with height`);
  assert.ok(reads[0].includes(pct) && reads[0].includes('8.3B'), `${lang}: base reading cites 0.5-1 % at the CS ostium level`);
  assert.ok(reads.slice(2).every(s => !/\d+(?:[.,]\d+)?\s?%|%\d/.test(s)), `${lang}: no invented numbers above the low band`);
  assert.ok(/AV/.test(reads[4]) && r.label && /1\.2A/.test(r.counsel) && /8\.3B/.test(r.counsel), `${lang}: label, apex warning, sourced counselling`);
  assert.ok(/1\.2A/.test(KOCH_SP_TEXT[lang].source), `${lang}: source line cites the Handbook rates`);
}
assert.match(KOCH_SP_TEXT.tr.risk.counsel, /tarihsel/);
assert.match(KOCH_SP_TEXT.en.risk.counsel, /historical/);
console.log('PASS koch-sp: target site, A:V and His direction rules, all zones, triangle map, recording, functional layers (PF, wave speed, vectors, pivot, landmarks a-e), texts, height-based AV block risk reading');
