// Activation mapping model (src/eps/amap-model.js): each teaching claim of
// the Mapping tab, read from the grid. Focal maps do not depend on the
// reference; a right-atrium-only map of a left atrial focus looks septal; a
// macroreentry shows early meets late and its colours move with the
// reference; an old CTI line gives a focal tachycardia a false early meets
// late; one wrong point becomes the red spot; when the chamber activation
// time exceeds the cycle no window works and adjacent beats are mixed in,
// while the right atrium alone maps correctly.
import assert from 'node:assert/strict';
import {
  SCENARIOS, REFERENCES, GRID, RA_COLS, activationTimes, windowPreset, localTimes, readMap, colourIndex, cellOf, cellKey,
  ROVING, P_ONSET_MS, rovingSite, judgeSite
} from '../../src/eps/amap-model.js';
import { epRecording, epClips } from '../../src/eps/ep-cases.js';
import { EP_CLIP_TEXT } from '../../src/eps/ep-case-text.js';
import { AMAP_TEXT } from '../../src/eps/amap-text.js';

const map = (id, { reference = SCENARIOS[id].reference, kind = 'symmetric', region = SCENARIOS[id].region || 'both', artifact = null } = {}) => {
  const at = activationTimes(id);
  const r = at.time[cellKey(...REFERENCES[reference].at)];
  const win = windowPreset(kind, at, r);
  const out = localTimes(at, { reference, ...win, region, artifact });
  const reading = readMap(out.lat);
  const red = [...out.lat].filter(([, v]) => v != null && colourIndex(v, reading.min, reading.max) === 0).map(([k]) => cellOf(k));
  const centre = red.length ? red.reduce(([sx, sy], [x, y]) => [sx + x / red.length, sy + y / red.length], [0, 0]) : null;
  const wrong = [...out.beat.values()].filter((b) => b === -1 || b === 1).length;
  return { at, win, reading, centre, wrong, colours: [...out.lat].map(([k, v]) => [k, v == null ? null : colourIndex(v, reading.min, reading.max)]) };
};
const near = (c, [x, y], d = 2.5) => c && Math.hypot(c[0] - x, c[1] - y) <= d;

// Basic focal map: one red region at the focus, diastole between beats, same colours with any reference.
const focal = map('focal-ra');
assert.ok(focal.at.tcl - focal.at.activation > 100, 'X well above Y');
assert.equal(focal.reading.redRegions, 1);
assert.ok(near(focal.centre, SCENARIOS['focal-ra'].origin), `red at the focus ${focal.centre}`);
assert.equal(focal.reading.earlyMeetsLate, 0);
assert.deepEqual(map('focal-ra', { reference: 'crista' }).colours, focal.colours, 'focal: the reference does not change the colour map');

// Incomplete mapping: the right atrium alone puts red on the septum; both atria find the left atrial focus.
const raOnly = map('focal-la', { region: 'ra' }), both = map('focal-la');
assert.ok(raOnly.centre[0] >= RA_COLS - 3, `right atrium only: earliest on the septal side ${raOnly.centre}`);
assert.ok(near(both.centre, SCENARIOS['focal-la'].origin), 'both atria: the left atrial focus');

// Macroreentry: early meets late; changing the reference moves the red.
const fl = map('flutter'), flCrista = map('flutter', { reference: 'crista' });
assert.ok(fl.reading.earlyMeetsLate > 0 && flCrista.reading.earlyMeetsLate > 0, 'early meets late with either reference');
assert.ok(Math.hypot(fl.centre[0] - flCrista.centre[0], fl.centre[1] - flCrista.centre[1]) > 3, 'red moves with the reference');
assert.ok(fl.at.tcl >= 220 && fl.at.tcl <= 300, `flutter cycle ${fl.at.tcl}`);

// Line of block: a focal tachycardia with a false early meets late, red still at the focus.
const line = map('focal-cti-line');
assert.ok(line.reading.earlyMeetsLate > 0, 'false early meets late across the old CTI line');
assert.ok(near(line.centre, SCENARIOS['focal-cti-line'].origin), 'red at the focus');
assert.equal(map('focal-cti-line', { kind: 'dePonti' }).reading.redRegions, 1);

// One wrong point takes the red.
const art = map('focal-ra', { artifact: SCENARIOS['focal-ra'].artifact });
assert.ok(near(art.centre, SCENARIOS['focal-ra'].artifact, 1), 'the wrong point becomes the red spot');

// Windowing: Y > X across both atria; every window mixes beats; the right atrium alone maps correctly.
const slow = map('slow-scar');
assert.ok(slow.at.activation > slow.at.tcl, `Y ${slow.at.activation} > X ${slow.at.tcl}`);
assert.ok(slow.reading.redRegions > 1 && slow.wrong > 10 && !near(slow.centre, SCENARIOS['slow-scar'].origin, 4), 'symmetric window: misleading map');
assert.equal(windowPreset('dePonti', slow.at, 0), null, 'no diastole: no De Ponti window');
assert.ok(map('slow-scar', { kind: 'mgh' }).wrong > 0, 'MGH window cannot fix overlapping beats either');
const slowRa = map('slow-scar', { region: 'ra' });
assert.equal(slowRa.reading.redRegions, 1); assert.equal(slowRa.wrong, 0);
assert.ok(near(slowRa.centre, SCENARIOS['slow-scar'].origin), 'right atrium alone: red at the focus');

// LAT rule: inside the window, at most one cycle wide; a narrower window leaves points unannotated.
const at = activationTimes('focal-ra');
const narrow = localTimes(at, { reference: 'cs-56', left: -50, right: 20 });
assert.ok([...narrow.lat.values()].some((v) => v == null) && [...narrow.lat.values()].every((v) => v == null || (v >= -50 && v <= 20)));

// Texts for every scenario in both languages.
for (const lang of ['tr', 'en']) for (const id of Object.keys(SCENARIOS)) {
  const s = AMAP_TEXT[lang].scenarios[id];
  assert.ok(s.name && s.lesson.length > 80 && s.truth.length > 30, `${lang} ${id}`);
}
assert.equal(GRID.w * GRID.h, at.time.length);

// Roving catheter site selection rule (Handbook 8.4B, Fig 8.4b; phase F38): only the site that is earliest
// (before the P onset, later on any movement), distal before proximal, sharp QS and a tachycardia beat is correct.
const judged = Object.fromEntries(ROVING.sites.map((s) => [s.id, judgeSite(s.id)]));
assert.deepEqual(ROVING.sites.filter((s) => judged[s.id].correct).map((s) => s.id), ['3'], 'one correct site');
const best = judged['3'];
assert.deepEqual(best.checks, { earliest: true, distalFirst: true, sharpQS: true, tachycardia: true });
assert.ok(best.beat.mapD < 0 && best.beat.mapD < best.beat.mapP && best.beat.uni === 'QS', `best site: Map D ${best.beat.mapD}, Map P ${best.beat.mapP}`);
assert.deepEqual(ROVING.sites.find((s) => s.id === '3').tip, SCENARIOS[ROVING.scenario].origin, 'the correct site is on the focus');
// Any movement makes it later: every other tissue pixel of the focal map activates after the tip.
const focalTimes = activationTimes(ROVING.scenario).time, tipK = cellKey(...ROVING.sites[2].tip);
assert.ok(focalTimes.every((t, k) => k === tipK || !Number.isFinite(t) || t > focalTimes[tipK]), 'earliest pixel');
// Closer site (book site B): both bipoles before the reference and distal first, but an rS unipolar and an earlier neighbour.
const closer = judged['4'];
assert.ok(closer.beat.mapD < 0 && closer.beat.mapP < 0 && closer.checks.distalFirst && !closer.checks.sharpQS && !closer.checks.earliest && !closer.correct, 'closer site: rS, improvable');
assert.equal(closer.beat.uni, 'rS');
// Far site (book site C): equal to the reference, proximal equal to distal, cavity potential from poor contact.
const far = judged['1'];
assert.deepEqual([far.beat.mapD, far.beat.mapP, far.beat.uni], [0, 0, 'cavity']);
assert.ok(!far.checks.earliest && !far.checks.distalFirst && !far.checks.sharpQS);
// Catheter-induced ectopy meets the three criteria on its own (premature) beat, but it is not the tachycardia;
// the next tachycardia beat at the same site is late with an rS unipolar.
const bump = rovingSite('2'), bumpJ = judged['2'];
assert.ok(bumpJ.checks.earliest && bumpJ.checks.distalFirst && bumpJ.checks.sharpQS && !bumpJ.checks.tachycardia && !bumpJ.correct, 'catheter bump pitfall');
assert.ok(bump.beats[0].kind === 'catheter' && bump.beats[0].coupling < SCENARIOS[ROVING.scenario].tcl, 'premature catheter beat');
assert.ok(bump.beats[1].kind === 'tachycardia' && bump.beats[1].mapD > 0 && bump.beats[1].uni === 'rS', 'next tachycardia beat late at the bump site');
assert.equal(P_ONSET_MS, 20);
for (const lang of ['tr', 'en']) {
  const r = AMAP_TEXT[lang].roving;
  assert.ok(r.title && r.intro.length > 200 && r.rf && r.source && ROVING.sites.every((s) => r.sites[s.id].length > 100), `${lang} roving texts`);
  assert.deepEqual(Object.keys(r.checks), Object.keys(best.checks), `${lang} one label per check`);
  assert.match(r.sites[1], lang === 'tr' ? /kavite potansiyeli/ : /cavity potential/);
  assert.match(r.sites[2], lang === 'tr' ? /ektopi/ : /ectopy/);
}

// RF strip of a left atrial tachycardia (Handbook Tracings 8.4b-ii/iii): ABL earliest with distal before proximal
// and a negative unipolar on every AT beat, acceleration after RF on, then termination and a sinus beat.
const rf = epRecording('at-rf-accel-term');
assert.deepEqual(epClips('focal-at', 'treatment'), ['at-rf-accel-term']);
const As = (ch) => rf.events[ch].filter((e) => e.type === 'A').map((e) => e.t);
const atBeats = As('cs-12').slice(0, 8);
atBeats.forEach((t, i) => {
  assert.ok(As('abl-d')[i] < As('abl-p')[i] && As('abl-p')[i] < t && t < As('hra')[i], `beat ${i}: ABL d, ABL p, then A* and the HRA`);
  assert.ok(rf.events['abl-uni'].some((u) => u.amp < 0 && Math.abs(u.t - As('abl-d')[i]) < 1), `beat ${i}: negative unipolar at the ABL A`);
});
assert.ok(rf.events['abl-d'].some((e) => e.type === 'V' && e.far), 'far-field V on the ABL');
const rfOn = rf.markers[0].t, cl = atBeats.slice(1).map((t, i) => t - atBeats[i]);
assert.ok(cl.filter((_, i) => atBeats[i + 1] < rfOn).every((c) => c === 400) && cl.filter((_, i) => atBeats[i] > rfOn).every((c) => c < 400), 'acceleration after RF on');
assert.ok(new Set(cl.filter((_, i) => atBeats[i] > rfOn)).size > 1, 'irregular acceleration');
const sinusA = As('hra').at(-1);
assert.ok(As('hra').length === 9 && sinusA - atBeats.at(-1) > 600 && As('hra').at(-1) < As('cs-12').at(-1), 'termination, then a sinus beat with the HRA earliest');
for (const lang of ['tr', 'en']) assert.match(EP_CLIP_TEXT['at-rf-accel-term'][lang].text, lang === 'tr' ? /1 cm üstü.*18 ms.*keskin negatif.*hızlanır.*sonlanır.*8\.4b-ii/ : /1 cm above.*18 ms.*sharp negative.*accelerates.*terminates.*8\.4b-ii/);
console.log('PASS amap: focal map independent of the reference, incomplete mapping, macroreentry early meets late moving with the reference, CTI line false early meets late, one wrong point, windowing with Y > X (beats mixed, no De Ponti, right atrium alone correct), LAT rule, TR/EN texts; roving catheter site selection rule (Handbook 8.4B: earliest, distal before proximal, sharp QS, not catheter ectopy; cavity potential, rS closer site) and the RF acceleration then termination strip (Tracing 8.4b-iii)');
