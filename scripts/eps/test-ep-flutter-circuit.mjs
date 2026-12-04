// Flutter circuit of the live EP laboratory in LAO (ep-flutter-circuit.js): the counterclockwise
// front is timed from the His A of each cycle, passes the His and HRA catheters when their A is
// recorded, is slowest in the isthmus, and lead II splits into the limbs as the literature maps
// it (descending limb: septum and roof; nadir: the free wall starts its craniocaudal activation;
// positive part: lateral wall; plateau: isthmus).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLiveHeart, planTrain, LIVE_SITES, SITE_CHANNEL, LIVE_CHANNELS, LIVE_CASES } from '../../src/eps/ep-live-model.js';
import { planOverdrive, overdriveStart, analyzeOverdrive, interpretSite, atrialCycle } from '../../src/eps/ep-live-maneuvers.js';
import { ORIGINS } from '../../src/eps/ep-live-substrates.js';
import { CIRCUIT_SEGMENTS, CIRCUIT_SITES, circuitAngle, segmentSpeeds, circuitAt, circuitClock, flutterAnchors, lastActivation, originSpot, leadIiTrace, normAngle, entrainmentAt, blockCheck, pacedSpread, LESION_ANGLE, schematicFWave, resetResponse, resetCurve, fusionFraction, CIRCUIT_ERP, RESET_OUTCOMES, ppiExtraAt, pacingOutcome, pclSteps, localBlockCriterion, entrainmentCriteria, isRingCircuit } from '../../src/eps/ep-flutter-circuit.js';
import { blockDirections, CTI_LINE, ablEgmAt, HALO_BIPOLES, haloCsPacing, haloOrder, LRA_TO_PCS, ctiLineStart, ctiLineStep, ctiLineGaps, ctiLineVerdict } from '../../src/eps/ep-flutter-circuit.js';
import { EP_COMPARE } from '../../src/eps/ep-case-text.js';
import { epRecording, measure } from '../../src/eps/ep-cases.js';
import { FLUTTER_FUSION_STRIP, FLUTTER_BLOCK_STRIP, FLUTTER_CRISTA_STRIP, ATYPICAL_FLUTTER_STRIP } from '../../src/eps/ep-cases-dx.js';
import { EP_CLIP_TEXT, EP_MANEUVERS } from '../../src/eps/ep-case-text.js';
import { LIVE_TEXT, LIVE_CASE_TEXT } from '../../src/eps/ep-live-text.js';

// ---- Geometry and time course of one cycle ----
assert.deepEqual(CIRCUIT_SEGMENTS.map((s) => s.id), ['septum', 'roof', 'lateral', 'cti']);
const loop = CIRCUIT_SEGMENTS.reduce((sum, s) => sum + (s.from - s.to), 0);
assert.equal(loop, 360, 'the limbs close the ring');
CIRCUIT_SEGMENTS.forEach((s, i) => assert.equal(normAngle(s.to), normAngle(CIRCUIT_SEGMENTS[(i + 1) % 4].from), `${s.id} joins the next limb`));
assert.deepEqual(circuitAngle(0), { angle: CIRCUIT_SITES.his, segment: 'roof' }, 'at the His A the front is at the His region');
const speeds = segmentSpeeds(240);
assert.ok(speeds.cti < Math.min(speeds.septum, speeds.roof, speeds.lateral), `isthmus slowest ${JSON.stringify(speeds)}`);
// Counterclockwise in LAO: up the septum (right side), across the top, down the lateral wall (left side).
let prev = null, unwrapped = 0;
for (let tau = 0; tau < 240; tau += 5) {
  const a = circuitAngle(tau).angle;
  if (prev != null) { const d = ((a - prev + 540) % 360) - 180; assert.ok(d < 0, `angle decreases at ${tau} ms`); unwrapped += d; }
  prev = a;
}
assert.ok(unwrapped < -340 && unwrapped > -360, 'one turn per cycle');
assert.deepEqual(circuitAngle(240 + 37), circuitAngle(37), 'periodic');
assert.deepEqual(circuitAngle(-10), circuitAngle(230), 'before the His: still climbing the septum');
assert.equal(circuitAngle(-10).segment, 'septum');
assert.ok(CIRCUIT_SITES.hra > 240 && CIRCUIT_SITES.hra < 300, `HRA on the high lateral wall (${CIRCUIT_SITES.hra})`);
assert.equal(circuitAngle(ORIGINS.flutter.hra - ORIGINS.flutter['his-d']).segment, 'lateral');

// ---- Origins of a non-flutter activation ----
assert.deepEqual(['flutter', 'sinus', 'hra', 'cs-prox', 'cs-dist', 'cti', 'avn-fast', 'ap-ps', 'ap-left', 'la-focus', 'af', 'vt'].map(originSpot),
  ['circuit', 'sinus', 'hra', 'cs', 'cs', 'cti', 'septal', 'septal', 'left', 'left', 'af', 'other']);

// ---- On the live heart ----
const sinus = createLiveHeart('normal');
sinus.advanceTo(3000);
const sEv = sinus.events(0, 3000);
assert.equal(circuitAt(sEv, 2900), null, 'no circuit in sinus rhythm');
assert.equal(lastActivation(sEv, 3000).origin, 'sinus');
assert.equal(lastActivation(sEv, 3000).spot, 'sinus');

const heart = createLiveHeart('flutter-cti');
heart.advanceTo(1000);
heart.stimulate(planTrain({ site: 'hra', start: 1000, s1: 250, n: 8 }));
heart.advanceTo(9000);
assert.ok(heart.status().flutterActive, 'flutter induced');
const ev = heart.events(6000, 9000);
const anchors = flutterAnchors(ev);
assert.ok(anchors.length >= 10);
assert.ok(anchors.slice(1).every((t, i) => t - anchors[i] === 240), 'one His A per 240 ms cycle');
const his = anchors[anchors.length - 3];
const clock = circuitClock(ev);
assert.equal(clock(his).angle, CIRCUIT_SITES.his, 'front at the His when the His A is recorded');
const hraA = ev.hra.find((e) => e.type === 'A' && e.origin === 'flutter' && e.t > his).t;
assert.equal(Math.round(clock(hraA).angle), CIRCUIT_SITES.hra, 'front at the HRA tip when the HRA A is recorded');
assert.equal(clock(his + 30).tcl, 240);
assert.equal(circuitAt(ev, anchors[0] - 50), null, 'not before the first cycle in the window');
assert.equal(circuitAt(ev, anchors.at(-1) + 240), null, 'not past the last cycle');

// Lead II limb by limb over one cycle.
const trace = leadIiTrace(ev, his - 90, his + 150, 240);
const nadir = trace.reduce((m, p) => (p.f < m.f ? p : m));
assert.equal(Math.round(nadir.t - his), 60, 'F nadir 60 ms after the His A');
assert.equal(nadir.segment, 'lateral', 'nadir as the free wall starts its craniocaudal activation');
assert.ok(clock(nadir.t).angle > 270, 'nadir with the front high on the lateral wall');
const range = (seg) => trace.filter((p) => p.segment === seg).reduce((r, p) => ({ min: Math.min(r.min, p.f), max: Math.max(r.max, p.f) }), { min: Infinity, max: -Infinity });
const depth = -nadir.f;
const roof = range('roof'), sept = range('septum'), lat = range('lateral'), cti = range('cti');
assert.ok(roof.max < -0.4 * depth, 'roof: steep descending limb');
assert.ok(sept.min < -0.3 * depth && sept.max <= 0.01, 'septum: the slow descending limb');
assert.ok(lat.max > 0, 'lateral wall: back up to the positive part');
assert.ok(Math.max(Math.abs(cti.min), Math.abs(cti.max)) < 0.15 * depth, 'isthmus: plateau');
const t0 = trace[0], tEnd = trace[trace.length - 1];
assert.ok(Number.isFinite(t0.full) && Number.isFinite(tEnd.full), 'full lead sampled');

// ---- Phase 2: the model behind entrainment ----
assert.ok(LIVE_SITES.includes('cti') && SITE_CHANNEL.cti === 'abl-d' && LIVE_CHANNELS.includes('abl-d'), 'CTI pacing on the ablation catheter');
const FLO = ORIGINS.flutter;
assert.ok(FLO['cs-910'] < FLO['his-d'] && FLO['his-d'] < FLO.hra && FLO.hra < FLO['abl-d'], 'CCW: CS ostium, His, high lateral RA, isthmus last');
assert.equal(FLO.f - FLO['his-d'], 60, 'F nadir 60 ms after the His A');
assert.equal(CIRCUIT_SITES.csOs, 150, 'CS ostium at 5 o\'clock');
assert.ok(CIRCUIT_SITES.cti > 165 && CIRCUIT_SITES.cti < 210, `ablation catheter on the isthmus (${CIRCUIT_SITES.cti})`);

/** Flutter, then atrial overdrive 20 ms below the TCL from a site (as the maneuver does). */
function overdrive(site, n = 8) {
  const h = createLiveHeart('flutter-cti');
  h.advanceTo(1000);
  h.stimulate(planTrain({ site: 'hra', start: 1000, s1: 250, n: 8 }));
  h.advanceTo(9000);
  const st = planOverdrive({ site, start: overdriveStart(h.events(0, 9000), 9000, site, 240, 20), tcl: 240, offset: 20, n });
  h.stimulate(st);
  const end = st[st.length - 1].t + 2500;
  h.advanceTo(end);
  const events = h.events(0, end);
  return { h, st, end, events, r: analyzeOverdrive(events, st), opts: { tcl: 240, ppiExtra: h.param('flutter.ppiExtra') } };
}
const doubles = (events, ch, from, to) => {
  const a = events[ch].filter((e) => e.type === 'A' && e.t >= from && e.t <= to).map((e) => e.t).sort((x, y) => x - y);
  return a.slice(1).filter((t, i) => t - a[i] < 150).length;
};
// Outside the circuit the fusion is manifest too (Handbook 3.4), not absent.
const expected = { hra: ['inCircuit', 'manifest'], 'cs-prox': ['inCircuit', 'manifest'], cti: ['inCircuit', 'concealed'], 'cs-56': ['outside', 'manifest'], 'cs-dist': ['outside', 'manifest'] };
const shares = {};
for (const [site, [verdict, fusion]] of Object.entries(expected)) {
  const { st, end, events, r, opts } = overdrive(site);
  assert.ok(r.captured && r.entrained && !r.terminated, `${site}: entrained ${JSON.stringify(r)}`);
  assert.equal(interpretSite(r), verdict, `${site}: maneuver verdict`);
  const last = st[st.length - 1].t;
  const ring = entrainmentAt(events, end, opts);
  assert.equal(ring.site, site);
  assert.equal(ring.ppiTcl, r.ppiTcl, `${site}: ring PPI matches the maneuver`);
  assert.equal(ring.verdict, verdict);
  assert.equal(ring.fusion, fusion);
  assert.equal(ring.outside, verdict === 'outside');
  // Fused share at the train's PCL; criterion 1: the cycle after the last capture has the flutter sequence.
  assert.equal(ring.pcl, 220);
  assert.equal(ring.fusionShare, fusionFraction({ tcl: 240, pcl: 220, ppiExtra: ppiExtraAt(opts.ppiExtra, site), concealed: site === 'cti' }), `${site}: fused share`);
  shares[site] = ring.fusionShare;
  assert.ok(ring.lastBeat && ring.lastBeat.flutterSequence, `${site}: last entrained beat not fused ${JSON.stringify(ring.lastBeat)}`);
  if (site !== 'cti') assert.notEqual(ring.lastBeat.pacedSequence.join(), ring.lastBeat.sequence.join(), `${site}: the paced beats had another sequence`);
  // During the train: an orthodromic front on the ring, antidromic fronts that meet the wave ahead.
  let anti = 0, hits = 0, path = 0;
  for (let t = st[0].t; t < last + 240; t += 5) {
    const e = entrainmentAt(events, t, opts);
    if (!e) continue;
    if (e.fronts.some((f) => f.kind === 'anti')) anti++;
    if (e.collisions.length) hits++;
    if (e.path != null) path++;
  }
  assert.ok(anti > 0 && hits > 0, `${site}: antidromic fronts collide`);
  assert.equal(path > 0, verdict === 'outside', `${site}: the left atrial route to the CS ostium only from outside`);
  // The last orthodromic front hands over to the circuit clock without a jump.
  const hr = flutterAnchors(events).find((a) => a > last);
  const before = entrainmentAt(events, hr - 1, opts).fronts.find((f) => f.kind === 'ortho');
  const after = circuitAt(events, hr + 1);
  const gap = Math.abs(((before.angle - after.angle + 540) % 360) - 180);
  assert.ok(gap < 10, `${site}: seamless return (${before.angle} to ${after.angle})`);
  assert.equal(circuitAt(events, st[2].t + 30), null, `${site}: no free-running circuit drawn over the paced beats`);
  if (site === 'cti') {
    // Concealed entrainment: F waves go on at the paced cycle, the sequence stays the flutter's, no double activation.
    const fs = events['ecg-ii'].filter((e) => e.type === 'F' && e.t > st[2].t && e.t < last).map((e) => e.t);
    assert.ok(fs.length >= 4 && fs.slice(1).every((t, i) => Math.round(t - fs[i]) === 220), 'F waves at the pacing cycle');
    for (const ch of ['his-d', 'cs-910', 'hra', 'abl-d']) assert.equal(doubles(events, ch, st[0].t - 300, end), 0, `no double activation on ${ch}`);
    const paced = events['cs-910'].find((e) => e.type === 'A' && e.origin === 'cti');
    const his = events['his-d'].find((e) => e.type === 'A' && e.origin === 'cti' && e.t > paced.t);
    assert.equal(his.t - paced.t, FLO['his-d'] - FLO['cs-910'], 'CS ostium to His as in flutter');
  } else {
    assert.equal(events['ecg-ii'].filter((e) => e.type === 'F' && e.t > st[3].t + 50 && e.t < last).length, 0, `${site}: paced P waves replace the F waves (manifest)`);
  }
}
assert.equal(shares.cti, 0, 'concealed: no fused share');
assert.ok(shares['cs-prox'] < shares.hra && shares.hra < shares['cs-56'] && shares['cs-56'] < shares['cs-dist'], `the farther from the circuit, the more fusion at the same PCL ${JSON.stringify(shares)}`);
// Pacing in sinus rhythm is not entrainment.
const sinusPaced = createLiveHeart('normal');
sinusPaced.advanceTo(2000);
sinusPaced.stimulate(planTrain({ site: 'cti', start: 2100, s1: 500, n: 4 }));
sinusPaced.advanceTo(5000);
const spEv = sinusPaced.events(0, 5000);
assert.equal(entrainmentAt(spEv, 3200, { tcl: 240, ppiExtra: { hra: 20, 'cs-prox': 10, 'cs-dist': 120, cti: 5 } }), null);
assert.equal(lastActivation(spEv, 3200).spot, 'cti', 'paced from the isthmus');
assert.equal(entrainmentAt(spEv, 3200, { tcl: 240 }), null, 'no case return cycles, no entrainment');

// CTI ablation: the circuit stops.
const abl = createLiveHeart('flutter-cti');
abl.advanceTo(1000);
abl.stimulate(planTrain({ site: 'hra', start: 1000, s1: 250, n: 8 }));
abl.advanceTo(6000);
abl.rfStart('cti', 6000);
abl.advanceTo(20000);
assert.equal(circuitAt(abl.events(16000, 20000), 19900), null, 'no circuit after CTI ablation');

// ---- Phase 3: clockwise flutter, the isthmus line and the bidirectional block check ----
assert.deepEqual(circuitAngle(0, 240, 'cw'), circuitAngle(0), 'clockwise: same His position');
assert.equal(circuitAngle(ORIGINS['flutter-cw'].hra, 240, 'cw').angle, circuitAngle(ORIGINS.flutter.hra - ORIGINS.flutter['his-d']).angle, 'clockwise HRA at the same catheter');
assert.equal(Math.round(circuitAngle(ORIGINS['flutter-cw']['cs-910'], 240, 'cw').angle), CIRCUIT_SITES.csOs, 'clockwise CS ostium at the same catheter');
{
  let prevA = null;
  for (let tau = 0; tau < 240; tau += 5) {
    const a = circuitAngle(tau, 240, 'cw').angle;
    if (prevA != null) assert.ok(((a - prevA + 540) % 360) - 180 > 0, `clockwise angle increases at ${tau}`);
    prevA = a;
  }
}
const cw = createLiveHeart('flutter-cw');
cw.advanceTo(1000);
cw.stimulate(planTrain({ site: 'hra', start: 1000, s1: 250, n: 8 }));
cw.advanceTo(9000);
assert.ok(cw.status().flutterActive && cw.param('flutter.dir') === 'cw', 'clockwise flutter induced');
const cwEv = cw.events(6000, 9000);
assert.ok(cwEv['ecg-ii'].filter((e) => e.type === 'F').every((f) => f.amp > 0), 'positive F waves in II');
const cwClock = circuitClock(cwEv, { dir: 'cw' });
const cwHis = flutterAnchors(cwEv).at(-3);
assert.equal(cwClock(cwHis).angle, CIRCUIT_SITES.his);
const cwHra = cwEv.hra.find((e) => e.type === 'A' && e.origin === 'flutter' && e.t > cwHis).t;
assert.equal(Math.round(cwClock(cwHra).angle), CIRCUIT_SITES.hra, 'front at the HRA tip when its A is recorded (clockwise)');
const cwTrace = leadIiTrace(cwEv, cwHis, cwHis + 240, 240, { dir: 'cw' });
const peak = cwTrace.reduce((m, p) => (p.f > m.f ? p : m));
assert.ok(['lateral', 'roof'].includes(peak.segment), `positive F peak as the lateral wall climbs (${peak.segment})`);
for (const [site, verdict] of [['hra', 'inCircuit'], ['cs-prox', 'inCircuit'], ['cti', 'inCircuit'], ['cs-dist', 'outside']]) {
  const h = createLiveHeart('flutter-cw');
  h.advanceTo(1000); h.stimulate(planTrain({ site: 'hra', start: 1000, s1: 250, n: 8 })); h.advanceTo(9000);
  const st = planOverdrive({ site, start: overdriveStart(h.events(0, 9000), 9000, site, 240, 20), tcl: 240, offset: 20, n: 8 });
  h.stimulate(st); h.advanceTo(st[st.length - 1].t + 2500);
  assert.equal(interpretSite(analyzeOverdrive(h.events(0, st[st.length - 1].t + 2500), st)), verdict, `clockwise entrainment from ${site}`);
}
assert.equal(entrainmentAt(cwEv, 8000, { tcl: 240, ppiExtra: cw.param('flutter.ppiExtra'), dir: 'cw' }), null, 'ring entrainment drawn for the typical circuit only');

// The line: CTI lesion blocks the isthmus; paced from either side the wave goes the long way round.
const pace = (heart, site, at) => {
  heart.stimulate(planTrain({ site, start: at, s1: 600, n: 1 }));
  heart.advanceTo(at + 900);
  return blockCheck(heart.events(at - 2000, at + 900), at + 900);
};
const before = createLiveHeart('flutter-cti');
before.advanceTo(2000);
const open = pace(before, 'cs-prox', 2100);
assert.equal(open.block, false, `isthmus conducts before the line ${JSON.stringify(open)}`);
assert.ok(open.interval < 40);
const line = createLiveHeart('flutter-cti');
line.advanceTo(1000);
line.stimulate(planTrain({ site: 'hra', start: 1000, s1: 250, n: 8 }));
line.advanceTo(6000);
line.rfStart('cti', 6000);
line.advanceTo(12000);
assert.ok(line.status().ctiBlock && !line.status().flutterActive, 'line made, flutter over');
const fromCs = pace(line, 'cs-prox', 12100);
assert.ok(fromCs.block && fromCs.hraFirst && fromCs.interval >= 100, `CS ostium pacing: lateral isthmus late, high RA first ${JSON.stringify(fromCs)}`);
const fromLat = pace(line, 'cti', 13600);
assert.ok(fromLat.block && fromLat.hraFirst && fromLat.interval >= 100, `lateral pacing: CS ostium late ${JSON.stringify(fromLat)}`);
const latEv = line.events(13500, 14500);
const latHis = latEv['his-d'].find((e) => e.origin === 'cti').t, latOs = latEv['cs-910'].find((e) => e.origin === 'cti').t;
assert.ok(latHis < latOs, 'down the septum: His before the CS ostium');
assert.equal(blockCheck(cwEv, 9000), null, 'no block check during flutter');
// Drawing: a blocked front stops at the line, an open isthmus lets the fronts meet.
assert.ok(pacedSpread('cs-prox', 40, { block: true }).some((f) => f.blocked && f.angle === LESION_ANGLE), 'stopped at the line');
assert.equal(pacedSpread('cs-prox', 40).some((f) => f.blocked), false);
assert.deepEqual(pacedSpread('cs-prox', 200), [], 'open: the fronts met');
assert.ok(pacedSpread('cs-prox', 200, { block: true }).length === 2, 'blocked: still going the long way');
assert.ok(LESION_ANGLE > CIRCUIT_SITES.csOs && LESION_ANGLE < CIRCUIT_SITES.cti, 'line between the CS ostium and ABL d');

// ---- Texts ----
for (const lang of ['tr', 'en']) {
  const c = LIVE_TEXT[lang].circuit;
  for (const s of CIRCUIT_SEGMENTS) assert.equal(typeof c.segments[s.id], 'string', `${lang} ${s.id}`);
  for (const k of ['circuit', 'sinus', 'hra', 'cti', 'cs', 'septal', 'left', 'af', 'other']) assert.equal(typeof c.origins[k], 'string', `${lang} origin ${k}`);
  assert.match(c.front('x'), /x/);
  assert.equal(typeof c.noReentry(null), 'string');
  assert.equal(typeof LIVE_TEXT[lang].circuitBtn, 'string');
  assert.equal(typeof LIVE_TEXT[lang].sites.cti, 'string');
  for (const fusion of ['concealed', 'manifest']) assert.match(c.entrainResult({ siteName: 'X', ppi: 245, ppiTcl: 5, verdict: 'inCircuit', fusion }), /PPI−TCL 5 ms/);
  const out = c.entrainResult({ siteName: 'X', ppi: 360, ppiTcl: 120, verdict: 'outside', fusion: 'manifest', fusionShare: 0.7, pcl: 220, lastBeat: { flutterSequence: true } });
  assert.match(out, lang === 'tr' ? /manifest füzyon: dalga devreye CS ağzından.*%70 \(PCL 220 ms\).*flutter dizisinde/ : /manifest fusion: the wave joins the circuit at the CS ostium.*70 % \(PCL 220 ms\).*flutter sequence/, `${lang} outside: manifest, share, last beat`);
  assert.doesNotMatch(c.entrainResult({ siteName: 'X', ppi: 245, ppiTcl: 5, verdict: 'inCircuit', fusion: 'concealed', fusionShare: 0, pcl: 220 }), /%|share/, `${lang}: no share line for concealed`);
  for (const k of ['resetBtn', 'resetNote']) assert.ok(c[k].length > 3, `${lang} ${k}`);
  assert.match(c.resetNote, lang === 'tr' ? /antidromik.*ortodromik.*entrainment/ : /antidromic.*orthodromic.*entrainment/);
  assert.match(c.resetNote, lang === 'tr' ? /yavaş iletim/ : /slow conduction/);
  assert.match(c.resetTitle('X'), /X/);
  assert.deepEqual(Object.keys(c.resetZones), RESET_OUTCOMES);
  assert.match(c.resetSummary({ siteName: 'X', from: 160, to: 230, returnCycle: 245 }), /160–230.*245/);
  assert.match(c.resetSummary({ siteName: 'X', from: null }), /X/);
  assert.match(c.entraining('X', 220), /220/);
  for (const id of CIRCUIT_SEGMENTS.map((x) => x.id)) assert.equal(typeof c.segmentsCw[id], 'string');
  assert.match(c.blockCheck({ siteName: 'X', site: 'cs-prox', interval: 127, hraFirst: true, block: true }), /127 ms/);
  assert.equal(typeof c.labels.lesion, 'string');
}
// Schematic F wave of the teaching animation: typical is a negative sawtooth (deep, sharp upstroke,
// slow descent), reverse typical is broadly positive; continuous over the cycle.
{
  const tcl = 240, ccw = [], cw = [];
  for (let t = 0; t < tcl; t += 2) { ccw.push(schematicFWave(t, tcl, 'ccw')); cw.push(schematicFWave(t, tcl, 'cw')); }
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  assert.ok(mean(ccw) < -0.2, `typical F wave mostly negative (${mean(ccw).toFixed(2)})`);
  assert.ok(mean(cw) > 0.15, `reverse typical F wave mostly positive (${mean(cw).toFixed(2)})`);
  assert.ok(Math.min(...ccw) <= -0.99 && Math.max(...ccw) >= 0.34, 'typical: nadir -1, peak 0.35');
  const rise = ccw.findIndex((v, i) => i && v - ccw[i - 1] > 0.02), steps = ccw.slice(1).map((v, i) => v - ccw[i]);
  assert.ok(rise > 0 && Math.max(...steps) > -Math.min(...steps), 'typical: the upstroke is steeper than the descent');
  assert.ok(Math.abs(schematicFWave(0, tcl) - schematicFWave(tcl - 0.01, tcl)) < 0.01, 'continuous over the cycle');
}

// ---- F32 (WP36a, Handbook 3.4): resetting by a single premature impulse ----
{
  // In-circuit isthmus site (ppiExtra 5): refractory, then a flat reset zone, then late.
  const curve = resetCurve({ tcl: 240, ppiExtra: 5 });
  assert.deepEqual([...new Set(curve.map((r) => r.outcome))], ['refractory', 'reset', 'late'], 'three zones in coupling order');
  assert.ok(curve.filter((r) => r.outcome === 'refractory').every((r) => r.coupling < CIRCUIT_ERP && r.returnCycle == null), 'refractory: no capture, nothing to plot');
  const reset = curve.filter((r) => r.outcome === 'reset');
  assert.equal(reset[0].coupling, CIRCUIT_ERP, 'reset from the circuit refractory period');
  assert.ok(reset.every((r) => r.returnCycle === 245), 'flat reset curve: TCL + ppiExtra at every coupling');
  assert.ok(reset.every((r, i) => !i || r.advance < reset[i - 1].advance), 'the later the impulse, the less it advances the circuit');
  assert.ok(reset.every((r) => r.advance === 240 - r.coupling - 5));
  const late = curve.filter((r) => r.outcome === 'late');
  assert.ok(late.length && late.every((r) => r.coupling >= 235 && r.returnCycle === 480 - r.coupling), 'late: the next front passes first');
  assert.equal(resetResponse({ coupling: 235, ppiExtra: 5 }).returnCycle, resetResponse({ coupling: 230, ppiExtra: 5 }).returnCycle, 'the zones join without a step');
  // The farther the site, the narrower the window; from the distal CS no single impulse resets.
  const width = (extra) => resetCurve({ tcl: 240, ppiExtra: extra }).filter((r) => r.outcome === 'reset').length;
  assert.ok(width(5) > width(20) && width(20) > width(60) && width(120) === 0, 'reset window narrows with distance');
  // The live model agrees where both capture: a single capture returns TCL + ppiExtra after its stimulus.
  for (const [site, coupling] of [['cti', 225], ['cti', 230], ['hra', 218]]) {
    const h = createLiveHeart('flutter-cti');
    h.advanceTo(1000); h.stimulate(planTrain({ site: 'hra', start: 1000, s1: 250, n: 8 })); h.advanceTo(9000);
    const ch = SITE_CHANNEL[site];
    let s = h.events(0, 9000)[ch].filter((e) => e.type === 'A' && e.origin === 'flutter').at(-1).t + coupling;
    while (s < 9000) s += 240;
    h.stimulate([{ t: s, site }]); h.advanceTo(s + 1500);
    const back = h.events(0, s + 1500)[ch].find((e) => e.type === 'A' && e.origin === 'flutter' && e.t > s).t - s;
    const r = resetResponse({ coupling, tcl: 240, ppiExtra: h.param('flutter.ppiExtra')[site] });
    assert.equal(r.outcome, 'reset', `${site} ${coupling}: in the reset zone`);
    assert.equal(back, r.returnCycle, `${site} ${coupling}: live return ${back} = reset curve ${r.returnCycle}`);
  }
}
// ---- F32: fusion grows as the PCL shortens (criterion 2), constant at a constant PCL (criterion 1) ----
{
  for (const extra of [5, 10, 20, 120]) {
    const f = [230, 220, 210, 200, 190, 180, 170, 160].map((pcl) => fusionFraction({ tcl: 240, pcl, ppiExtra: extra }));
    assert.ok(f.every((v, i) => !i || v > f[i - 1]), `ppiExtra ${extra}: each 10 ms shorter PCL fuses more ${f}`);
    assert.ok(f[0] > 0 && f.at(-1) === 1, 'some fusion just below the TCL, purely paced at the refractory period');
    if (extra <= 20) assert.ok(f[0] <= 0.3, `in the circuit: minimal fusion 10 ms below the TCL (${f[0]})`);
  }
  assert.equal(fusionFraction({ pcl: 240 }), null, 'no entrainment at the TCL');
  assert.equal(fusionFraction({ pcl: 150 }), null, 'inside the refractory period: no 1:1 capture');
  assert.equal(fusionFraction({ pcl: 200, ppiExtra: 5, concealed: true }), 0, 'protected isthmus: concealed');
  assert.ok(fusionFraction({ pcl: 220, ppiExtra: 120 }) > fusionFraction({ pcl: 220, ppiExtra: 20 }), 'outside the circuit: more fusion at the same PCL');
}
// ---- F32: Tracing 3.4 strip (LLRA incremental entrainment 210-170, then OFF) ----
{
  const S = FLUTTER_FUSION_STRIP, r = epRecording(S.id);
  assert.deepEqual([r.caseId, r.section, r.maneuver, r.result], ['flutter-cti', 'maneuver', 'entrain-criteria', 'valid']);
  assert.deepEqual([...S.steps], [210, 200, 190, 180, 170]);
  for (const c of r.calipers) assert.equal(measure(r, c), r.teachingNumbers[c.label], `${c.label} measured`);
  assert.equal(r.teachingNumbers.PPI - r.teachingNumbers.TCL, S.ppiExtra);
  // The surface: the flutter wave's share falls and the paced P's grows by step; constant within a step.
  const ii = r.events['ecg-ii'];
  const near = (type, t, span) => ii.find((e) => e.type === type && e.t > t && e.t <= t + span);
  const stepShares = S.steps.map((pcl, i) => {
    // Beat k's flutter component comes from the previous capture's orthodromic wave: about 190 ms after it.
    const beats = S.stims.slice(S.perStep * i + 1, S.perStep * i + 1 + S.perStep);
    const share = beats.map((s) => 1 - near('F', s - pcl + 150, 80).amp / -0.16);
    const paced = beats.map((s) => near('P', s, 40).amp / -0.14);
    assert.ok(paced.every((v, k) => Math.abs(v - share[k]) < 1e-9), `PCL ${pcl}: paced P share equals the lost F share`);
    assert.ok(share.every((v) => Math.abs(v - share[0]) < 1e-9), `PCL ${pcl}: constant fusion ${share}`);
    const want = fusionFraction({ tcl: S.tcl, pcl, ppiExtra: S.ppiExtra, erp: S.erp });
    assert.ok(Math.abs(share[0] - want) < 1e-9, `PCL ${pcl}: share ${share[0]} = ring fusionFraction ${want}`);
    return share[0];
  });
  assert.ok(stepShares.every((v, i) => !i || v > stepShares[i - 1]), `progressive fusion ${stepShares}`);
  assert.equal(S.erp, CIRCUIT_ERP, 'strip and ring share the circuit refractory period');
  // Last entrained cycle: a full flutter wave and the flutter sequence; the paced cycles' sequence differs.
  const last = S.stims.at(-1);
  const order = (from, to) => ['hra', 'halo-910', 'halo-78', 'halo-56', 'halo-34', 'halo-12', 'abl-d'].map((ch) => [ch, r.events[ch].find((e) => e.type === 'A' && e.t > from && e.t <= to)?.t]).sort((a, b) => a[1] - b[1]).map(([ch]) => ch).join();
  assert.equal(near('F', last + 100, 140).amp, -0.16, 'unfused flutter wave after the last stimulus');
  assert.ok(!ii.some((e) => e.type === 'P' && e.t > last + 40), 'no paced P after pacing stops');
  assert.equal(order(last + 50, last + 300), 'hra,halo-910,halo-78,halo-56,halo-34,halo-12,abl-d', 'last entrained cycle: flutter sequence down the lateral wall');
  const halo = (ch, s) => r.events[ch].find((e) => e.type === 'A' && e.t > s - 60 && e.t < s + 60).t;
  const s170 = S.stims[S.perStep * 4 + 2], s210 = S.stims[2];
  // Halo 5-6 lies 25 ms of circuit time above the site: the antidromic front reaches it once (TCL - PCL) / 2 exceeds 25 ms.
  const d = S.ppiExtra / 2, up = 25, ortho = (pcl) => d - pcl + (S.tcl - up), anti = d + up;
  assert.equal(halo('halo-56', s210) - s210, ortho(210), 'PCL 210: Halo 5-6 from the previous orthodromic wave (from above)');
  assert.ok(ortho(210) < anti);
  assert.equal(halo('halo-56', s170) - s170, anti, 'PCL 170: Halo 5-6 from the antidromic paced wave (from below)');
  assert.ok(anti < ortho(170));
  for (const lang of ['tr', 'en']) {
    assert.match(EP_CLIP_TEXT[S.id][lang].text, /210.*170/);
    assert.match(EP_CLIP_TEXT[S.id][lang].text, lang === 'tr' ? /%44.*%89/ : /44 %.*89 %/);
    for (const k of ['name', 'goal', 'precondition', 'expected', 'inference', 'pitfall']) assert.ok(EP_MANEUVERS['entrain-criteria'][lang][k], `card ${lang} ${k}`);
    assert.match(EP_MANEUVERS['entrain-criteria'][lang].expected, lang === 'tr' ? /1\. ölçüt.*2\. ölçüt.*3\. ölçüt/ : /Criterion 1.*Criterion 2.*Criterion 3/);
  }
  assert.equal(Math.round(fusionFraction({ tcl: 240, pcl: 210, ppiExtra: 10 }) * 100), 44);
  assert.equal(Math.round(fusionFraction({ tcl: 240, pcl: 170, ppiExtra: 10 }) * 100), 89);
}

// ---- F33 (WP36b, Handbook 3.4, Fig 3.4d): criterion 3 strip, the criteria named ----
{
  // Pacing outcome by cycle: entrain, interrupt (the slow zone cannot follow), no capture.
  assert.equal(pacingOutcome({ pcl: 220 }), 'entrain');
  assert.equal(pacingOutcome({ pcl: 170 }), 'entrain', 'uniform ring: no interruption window (Tracing 3.4 strip, live laboratory)');
  assert.equal(pacingOutcome({ pcl: 150 }), 'noCapture');
  assert.equal(pacingOutcome({ pcl: 240 }), 'none');
  assert.deepEqual(pclSteps([0, 220, 440, 640, 840, 1041]), [{ pcl: 220, beats: 2 }, { pcl: 200, beats: 3 }], 'steps of one PCL (1 ms jitter kept in the step)');
  // The criterion 3 strip.
  const S = FLUTTER_BLOCK_STRIP, r = epRecording(S.id);
  assert.deepEqual([r.caseId, r.section, r.maneuver, r.result], ['flutter-cti', 'maneuver', 'entrain-criteria', 'valid']);
  for (const c of r.calipers) assert.equal(measure(r, c), r.teachingNumbers[c.label], `${c.label} measured`);
  assert.equal(S.erp, CIRCUIT_ERP, 'the rest of the circuit recovers as on the ring');
  assert.equal(pacingOutcome({ pcl: S.entrainCl, tcl: S.tcl, erp: S.erp, slowErp: S.slowErp }), 'entrain', `${S.entrainCl} ms entrains`);
  assert.equal(pacingOutcome({ pcl: S.fastCl, tcl: S.tcl, erp: S.erp, slowErp: S.slowErp }), 'interrupt', `${S.fastCl} ms interrupts in the isthmus`);
  const crit = localBlockCriterion(r.events, { pace: S.site, site: S.record, ref: S.ref });
  assert.ok(crit && crit.met, `criterion 3 read from the strip ${JSON.stringify(crit)}`);
  assert.equal(crit.blockedStim, S.stims[S.blocked], 'block to CS 9-10 on the first 180 ms beat');
  assert.deepEqual([crit.tachyOrder, crit.before, crit.after, crit.terminated], ['siteFirst', 'siteFirst', 'refFirst', true], 'CS 9-10 before the His in flutter and entrainment, after it on the purely paced beat; flutter interrupted');
  assert.deepEqual(crit.conduction, { before: r.teachingNumbers['S-R'], after: r.teachingNumbers["S-R'"] });
  assert.deepEqual(entrainmentCriteria({ interruption: crit }).met, [3], 'the strip names criterion 3');
  // The blocked beat: its orthodromic limb stops at the isthmus entry (ABL d and CS 9-10 not reached), Halo reached.
  const between = (ch) => r.events[ch].filter((e) => e.type === 'A' && e.t > S.stims[S.blocked] + 2 && e.t < S.stims[S.pure]).length;
  assert.equal(between('abl-d'), 0, 'isthmus not reached by the blocked beat');
  assert.equal(between(S.record), 0, 'no CS 9-10 activation between the blocked and the purely paced stimulus');
  assert.ok(['halo-910', 'halo-78', 'halo-56', 'halo-34', 'halo-12'].every((ch) => between(ch) >= 1), 'lateral wall reached by the blocked beat');
  // No flutter after pacing: the next atrial activation after the purely paced cycle is the sinus beat (HRA first, positive P).
  const ii = r.events['ecg-ii'];
  assert.ok(!ii.some((e) => e.type === 'F' && e.t > S.stims[S.pure]), 'no F wave after the purely paced beat');
  assert.ok(ii.some((e) => e.type === 'P' && e.amp > 0.2 && e.t > S.stims.at(-1) + 400), 'sinus P after pacing stops');
  // Without interruption the Tracing 3.4 strip meets no criterion 3.
  const F = FLUTTER_FUSION_STRIP, fr = epRecording(F.id);
  const none = localBlockCriterion(fr.events, { pace: F.site, site: 'cs-910', ref: 'his-d' });
  assert.ok(!none || !none.met, `no criterion 3 in the Tracing 3.4 strip ${JSON.stringify(none)}`);
  // Criteria from readouts.
  const steady = [{ pcl: 220, beats: 7, share: 0.4 }];
  assert.deepEqual(entrainmentCriteria({ fusion: 'manifest', fusionShare: 0.4, steps: steady, lastBeat: { flutterSequence: true } }).met, [1]);
  assert.deepEqual(entrainmentCriteria({ fusion: 'manifest', fusionShare: 0.4, steps: steady, lastBeat: { flutterSequence: false } }).met, [], 'a fused last beat: no criterion 1');
  assert.deepEqual(entrainmentCriteria({ fusion: 'manifest', fusionShare: 0.55, steps: [...steady, { pcl: 205, beats: 5, share: 0.55 }], lastBeat: { flutterSequence: true } }).met, [1, 2]);
  assert.deepEqual(entrainmentCriteria({ fusion: 'concealed', fusionShare: 0, steps: [{ pcl: 220, beats: 7, share: 0 }, { pcl: 205, beats: 5, share: 0 }], lastBeat: { flutterSequence: true } }), { met: [], concealed: true }, 'concealed: neither 1 nor 2 on the surface');
  // On the live heart: atrial overdrive meets criterion 1 (manifest sites), none at the isthmus (concealed).
  for (const [site, want] of [['hra', [1]], ['cs-dist', [1]], ['cti', []]]) {
    const { events, end, opts } = overdrive(site);
    const ring = entrainmentAt(events, end, opts);
    assert.deepEqual(ring.criteria.met, want, `${site}: criteria ${JSON.stringify(ring.criteria)}`);
    assert.deepEqual(ring.steps.map((st) => st.pcl), [220]);
  }
  // Live criterion 2: under isoproterenol (atrial ERP 198 ms) a second HRA train at 205 ms fuses more than the first at 220.
  const h = createLiveHeart('flutter-cti');
  h.advanceTo(1000); h.stimulate(planTrain({ site: 'hra', start: 1000, s1: 250, n: 8 })); h.advanceTo(9000);
  h.setDrug('iso', true); h.advanceTo(10000);
  const lastA = (from, to) => h.events(from, to).hra.filter((e) => e.type === 'A').at(-1).t;
  const t1 = planTrain({ site: 'hra', start: lastA(9000, 10000) + 230, s1: 220, n: 6 });
  h.stimulate(t1); const e1 = t1.at(-1).t + 2000; h.advanceTo(e1);
  const t2 = planTrain({ site: 'hra', start: lastA(e1 - 1000, e1) + 215, s1: 205, n: 6 });
  h.stimulate(t2); const e2 = t2.at(-1).t + 2000; h.advanceTo(e2);
  const two = entrainmentAt(h.events(e2 - 10000, e2), e2, { tcl: 240, ppiExtra: h.param('flutter.ppiExtra') });
  assert.deepEqual(two.steps.map((st) => [st.pcl, Boolean(st.previous)]), [[220, true], [205, false]], 'previous train then this one');
  assert.ok(two.steps[1].share > two.steps[0].share, 'more fusion at the shorter PCL');
  assert.deepEqual(two.criteria.met, [1, 2], 'criteria 1 and 2 named');
  // Texts: the ring readout and the coach name the criteria met.
  for (const lang of ['tr', 'en']) {
    const c = LIVE_TEXT[lang].circuit;
    const base = { siteName: 'HRA', ppi: 260, ppiTcl: 20, verdict: 'inCircuit', fusion: 'manifest', fusionShare: 0.55, pcl: 205, lastBeat: { flutterSequence: true } };
    assert.match(c.entrainResult({ ...base, criteria: { met: [1, 2], concealed: false } }), lang === 'tr' ? /ölçütü karşılandı: 1\. ölçüt.*ve 2\. ölçüt/ : /criterion met: criterion 1.*and criterion 2/);
    assert.match(c.entrainResult({ ...base, fusion: 'concealed', fusionShare: 0, criteria: { met: [], concealed: true } }), lang === 'tr' ? /1\. ve 2\. ölçüt/ : /criteria 1 and 2/);
    const coach = LIVE_TEXT[lang].coach.entrainCriteria;
    const one = coach({ key: 'entrainCriteria', site: 'hra', pcl: 220, met: [1], concealed: false });
    assert.match(one, lang === 'tr' ? /HRA, PCL 220 ms: 1\. ölçüt.*karşılandı.*2\. ölçüt için/ : /HRA, PCL 220 ms: criterion 1.*met.*For criterion 2/);
    assert.doesNotMatch(coach({ key: 'entrainCriteria', site: 'hra', pcl: 205, met: [1, 2], concealed: false }), lang === 'tr' ? /2\. ölçüt için/ : /For criterion 2/, 'no hint once both are met');
    assert.match(coach({ key: 'entrainCriteria', site: 'cti', pcl: 220, met: [], concealed: true }), lang === 'tr' ? /CTI \(ABL d\).*gizli füzyon/ : /CTI \(ABL d\).*concealed fusion/);
    assert.match(EP_CLIP_TEXT[S.id][lang].text, lang === 'tr' ? /3\. entrainment ölçütü/ : /entrainment criterion 3/);
    assert.match(EP_CLIP_TEXT[S.id][lang].text, /175.*85/);
  }
}

// ---- F34: true atypical flutter (Handbook 3.5C-D, Tracing 3.5) and the crista block (Handbook 3.3A-B, Tracing 3.3) ----
{
  const atyp = () => { const h = createLiveHeart('flutter-atypical'); h.stimulate(planTrain({ site: 'hra', start: 1000, s1: 230, n: 8 })); h.advanceTo(9000); return h; };
  const h = atyp();
  assert.ok(h.status().flutterActive, 'atypical flutter induced by rapid atrial pacing');
  const ev = h.events(6000, 9000);
  const aTimes = (ch) => ev[ch].filter((e) => e.type === 'A').map((e) => e.t);
  const hraA = aTimes('hra'), hisA = aTimes('his-d');
  assert.ok(hraA.slice(1).every((t, i) => t - hraA[i] === 220), 'TCL 220, shorter than typical flutter (240)');
  // His A after the HRA (Tracing 3.5): the opposite of typical counterclockwise flutter.
  const lag = (t) => hisA.find((x) => x > t) - t;
  assert.ok(hraA.slice(0, -1).every((t) => lag(t) > 0 && lag(t) < 60), `His A follows the HRA within the cycle (${lag(hraA[2])} ms)`);
  assert.ok(ORIGINS.flutter['his-d'] < ORIGINS.flutter.hra, 'typical counterclockwise: His A before the HRA');
  assert.ok(ORIGINS['flutter-atypical'].hra < ORIGINS['flutter-atypical']['his-d'], 'atypical: HRA before the His A');
  const cs = ['cs-12', 'cs-34', 'cs-56', 'cs-78', 'cs-910'].map((ch) => ORIGINS['flutter-atypical'][ch]);
  assert.ok(cs.slice(1).every((t, i) => t > cs[i]), 'CS distal to proximal');
  // Entrainment: CS in the circuit (mitral annulus), the right atrium outside; at the CTI PPI-TCL above 30 ms.
  const ppiAt = (site) => {
    const x = atyp(), acl = atrialCycle(x.events(0, 9000), site, 9000);
    const st = planOverdrive({ site, start: overdriveStart(x.events(0, 9000), 9000, site, acl, 20), tcl: acl, offset: 20, n: 12 });
    x.stimulate(st); x.advanceTo(st.at(-1).t + 2500);
    return analyzeOverdrive(x.events(0, st.at(-1).t + 2500), st);
  };
  const cti = ppiAt('cti');
  assert.ok(cti.captured && cti.entrained && !cti.terminated, 'entrained from the CTI');
  assert.equal(cti.tcl, 220);
  assert.ok(cti.ppiTcl > 30, `CTI'da PPI-TCL 30'un üstünde (${cti.ppiTcl} ms)`);
  assert.equal(interpretSite(cti), 'outside', 'the isthmus is outside the circuit: not isthmus dependent');
  assert.equal(interpretSite(ppiAt('hra')), 'outside', 'high RA outside');
  for (const site of ['cs-prox', 'cs-dist']) assert.equal(interpretSite(ppiAt(site)), 'inCircuit', `${site} on the mitral annulus, in the circuit`);
  // Typical flutter stays concealed and in the circuit at the CTI (PPI-TCL at most 30 ms).
  assert.ok(LIVE_CASES['flutter-cti'].flutter.ppiExtra.cti <= 30 && LIVE_CASES['flutter-atypical'].flutter.ppiExtra.cti > 30);
  // A CTI line does not end it (typical flutter ends: test-ep-live.mjs); cardioversion does.
  const rf = atyp();
  rf.rfStart('cti', 9000); rf.advanceTo(15000);
  assert.ok(rf.status().ctiBlock && rf.status().flutterActive, 'CTI line made, atypical flutter goes on');
  rf.cardiovert(); rf.advanceTo(18000);
  assert.ok(!rf.status().flutterActive, 'cardioversion ends it');
  // The LAO ring does not draw a left atrial circuit: no clock, no ring entrainment.
  const dir = h.param('flutter.dir');
  assert.equal(dir, 'perimitral');
  assert.ok(!isRingCircuit(dir) && isRingCircuit(undefined) && isRingCircuit('cw'));
  assert.equal(circuitClock(ev, { tcl: 220, dir })(8900), null, 'no front on the RA ring');
  assert.equal(entrainmentAt(ev, 8900, { tcl: 220, ppiExtra: h.param('flutter.ppiExtra'), dir }), null);
  for (const lang of ['tr', 'en']) {
    const t = LIVE_TEXT[lang];
    assert.match(LIVE_CASE_TEXT['flutter-atypical'][lang].hints.join(' '), lang === 'tr' ? /CTI'da ~100 ms.*istmusa bağımlı değildir/ : /~100 ms at the CTI.*not isthmus dependent/);
    assert.match(t.circuit.offRing, lang === 'tr' ? /His A'sı HRA'dan sonra/ : /His A follows the high RA/);
    assert.match(t.circuit.cristaBlock, lang === 'tr' ? /yalnız flutterda/ : /flutter only/);
  }
  // Tracing 3.5 strip: the live sequence, His A after the HRA, variable response.
  const A = ATYPICAL_FLUTTER_STRIP, ar = epRecording(A.id);
  const am = (label) => measure(ar, ar.calipers.find((c) => c.label === label));
  assert.equal(am('TCL'), 250, 'Tracing 3.5: cycle 250 ms (slowed by amiodarone)');
  assert.ok(am('HRA → His A') > 0, 'His A after the HRA');
  assert.ok(am('CS 1-2 → CS 9-10') > 0, 'CS distal to proximal');
  assert.notEqual(am('RR 1'), am('RR 2'), 'variable ventricular response');
  assert.ok(ar.events['ecg-ii'].filter((e) => e.type === 'F').every((e) => Math.abs(e.amp) < 0.1), 'ill-defined F waves, no sawtooth');
  // Crista strip: double potentials on the straddling bipoles only during flutter.
  const C = FLUTTER_CRISTA_STRIP, cr = epRecording(C.id);
  for (const ch of C.channels) {
    const a = cr.events[ch].filter((e) => e.type === 'A');
    const during = a.filter((e) => e.t < C.flutterEnd), after = a.filter((e) => e.t > C.flutterEnd);
    assert.equal(during.length, 2 * Math.round(C.flutterEnd / C.tcl), `${ch}: two potentials per flutter cycle (double potential)`);
    assert.ok(during.filter((_, i) => i % 2 === 0).every((e, i) => e.amp < during[2 * i + 1].amp), `${ch}: the earlier component is the smaller one`);
    assert.equal(after.length, C.sinus.length, `${ch}: a single potential per sinus beat`);
  }
  for (const ch of ['halo-910', 'halo-78', 'halo-56']) assert.equal(cr.events[ch].filter((e) => e.type === 'A' && e.t < C.flutterEnd).length, Math.round(C.flutterEnd / C.tcl), `${ch}: single potentials away from the crista`);
  assert.ok(measure(cr, cr.calipers.find((c) => c.label === 'Halo 1-2 → His')) >= 60, 'marked delay from the low RA to the His (isthmus transit)');
  for (const lang of ['tr', 'en']) {
    assert.match(EP_CLIP_TEXT[C.id][lang].evidence, lang === 'tr' ? /yalnız flutterda/ : /only during flutter/);
    assert.match(EP_CLIP_TEXT[A.id][lang].evidence, lang === 'tr' ? /tipik saat yönü tersi değildir/ : /not typical counterclockwise flutter/);
    assert.match(EP_CLIP_TEXT[A.id][lang].evidence, /PPI−TCL/);
  }
}

// ---- F60 (Handbook 8.6A): segmental CTI line during CS pacing, Halo flip, LRA pacing prompt ----
{
  // ABL d from the annulus to the IVC: V dominant, then A (V fading), then no electrogram at the IVC.
  const kinds = [...CTI_LINE.map((_, i) => ablEgmAt(i).kind), ablEgmAt(CTI_LINE.length).kind];
  assert.equal(kinds[0], 'v', 'line starts where the V is seen and the A just disappears');
  assert.ok(ablEgmAt(0).a < ablEgmAt(0).v && ablEgmAt(0).a > 0, 'a small A at the start');
  assert.equal(kinds.at(-1), 'none', 'no electrogram at the IVC');
  assert.deepEqual([...new Set(kinds)], ['v', 'a', 'none'], `V dominant, then A, then none (${kinds})`);
  assert.equal(CTI_LINE.length, 8, 'eight sites: the handbook line was completed by the 8th application');
  // Halo during proximal CS pacing (Tracing 8.6a-iv): before block Halo 9-10 last (collision on the lateral wall);
  // after block all counterclockwise, Halo 1-2 last and 52 ms later, poles 1-9 reversed.
  const haloOpen = haloCsPacing(false), haloBlk = haloCsPacing(true);
  assert.equal(haloOrder(haloOpen).at(-1), 'halo-910', 'lateral RA last before block');
  assert.equal(haloBlk['halo-12'] - haloOpen['halo-12'], 52, 'Halo 1-2 delayed by 52 ms');
  assert.deepEqual(haloOrder(haloBlk), [...HALO_BIPOLES].reverse(), 'entirely counterclockwise: roof of the septum to the low lateral RA');
  const lowPoles = ['halo-12', 'halo-56', 'halo-910'];
  assert.deepEqual(haloOrder(haloOpen).filter((id) => lowPoles.includes(id)), lowPoles, 'poles 1-9 ascend before block');
  assert.deepEqual(haloOrder(haloBlk).filter((id) => lowPoles.includes(id)), [...lowPoles].reverse(), 'poles 1-9 reversed after block');
  assert.deepEqual([LRA_TO_PCS.open, LRA_TO_PCS.block], [108, 172], 'LRA-PCS 108 to 172 ms (Tracing 8.6a-ii)');
  // Block only when every site has a lesion; the flip comes with the application that closes the last gap.
  let st = ctiLineStart();
  const go = (...acts) => { for (const a of acts) st = ctiLineStep(st, a); };
  for (let i = 0; i < CTI_LINE.length - 1; i++) {
    go('rf', 'withdraw');
    const v = ctiLineVerdict(st);
    assert.equal(v.block, false, `no block with ${v.gaps} gap(s)`);
    assert.equal(v.verdict, 'conducts');
    assert.deepEqual(v.halo, haloOpen, 'Halo sequence unchanged while a gap remains');
    assert.equal(st.flipAt, null);
  }
  assert.equal(ctiLineGaps(st).length, 1);
  go('lra');
  assert.deepEqual(st.lra, { interval: 108, before: 108, block: false }, 'LRA pacing before the line is complete: the isthmus conducts');
  go('rf');
  assert.equal(st.flipAt, 8, 'the Halo flips with the 8th application');
  assert.equal(st.last.flipped, true);
  let v = ctiLineVerdict(st);
  assert.equal(v.block, true);
  assert.deepEqual(v.halo, haloBlk, 'Halo sequence flipped');
  assert.equal(v.verdict, 'cwBlock', 'clockwise block from CS pacing only');
  assert.equal(v.needLra, true, 'LRA pacing still required (an earlier LRA result does not count)');
  go('withdraw', 'rf');
  assert.equal(st.last.kind, 'noTissue', 'no RF at the IVC');
  go('lra');
  v = ctiLineVerdict(st);
  assert.deepEqual(st.lra, { interval: 172, before: 108, block: true });
  assert.equal(v.verdict, 'bidirectional', 'bidirectional only after LRA pacing');
  assert.equal(v.needLra, false);
  // A skipped site leaves a gap: the line reaches the IVC without a flip.
  st = ctiLineStart();
  go('rf', 'withdraw', 'withdraw');
  for (let i = 2; i < CTI_LINE.length; i++) go('rf', 'withdraw');
  assert.deepEqual(ctiLineGaps(st), [1], 'the skipped site is the gap');
  assert.equal(ctiLineVerdict(st).verdict, 'conducts');
  go('lra');
  assert.equal(ctiLineVerdict(st).verdict, 'conducts', 'LRA pacing cannot replace the missing lesion');
  for (let i = 0; i < CTI_LINE.length - 1; i++) go('advance');
  assert.equal(st.pos, 1);
  go('rf');
  assert.equal(st.flipAt, st.apps, 'closing the gap flips the Halo');
  go('rf');
  assert.equal(st.last.kind, 'already');
  assert.equal(ctiLineVerdict(st).verdict, 'cwBlock', 'the LRA result before the gap closed is stale');
  assert.equal(ctiLineStep(st, 'nonsense'), st, 'unknown action: no change');
  // Live block check directions: clockwise block alone prompts LRA pacing.
  assert.equal(blockDirections({}).verdict, null);
  assert.equal(blockDirections({ 'cs-prox': { block: true } }).verdict, 'needLra');
  assert.equal(blockDirections({ cti: { block: true } }).verdict, 'needCs');
  assert.equal(blockDirections({ 'cs-prox': { block: true }, cti: { block: true } }).verdict, 'bidirectional');
  assert.equal(blockDirections({ 'cs-prox': { block: true }, cti: { block: false } }).verdict, 'conducts');
  assert.equal(blockDirections({ 'cs-prox': fromCs, cti: fromLat }).verdict, 'bidirectional', 'live heart after the CTI line: both sides blocked');
  assert.equal(blockDirections({ 'cs-prox': fromCs }).verdict, 'needLra');
  assert.equal(blockDirections({ 'cs-prox': open }).verdict, 'conducts', 'live heart before the line: the isthmus conducts');
  // Texts in both languages.
  for (const lang of ['tr', 'en']) {
    const L = LIVE_TEXT[lang].circuit.line, D = LIVE_TEXT[lang].circuit.dirs;
    for (const k of ['btn', 'title', 'lraPrompt', 'bidirectional', 'af', 'haloTitle', 'note']) assert.ok(L[k].length > 2, `${lang} line.${k}`);
    for (const k of ['advance', 'withdraw', 'rf', 'lra', 'restart']) assert.equal(typeof L.moves[k], 'string');
    for (const k of ['v', 'a', 'none']) assert.equal(typeof L.kinds[k], 'string');
    assert.match(L.flip(8), lang === 'tr' ? /8\. uygulamada.*Halo dizisi.*52 ms.*Saat yönünde/ : /application 8.*Halo sequence flipped.*52 ms.*Clockwise/);
    assert.match(L.lraPrompt, lang === 'tr' ? /düşük lateral sağ atriyumdan/ : /low lateral right atrium/);
    assert.match(L.lra({ interval: 172, before: 108, block: true }), lang === 'tr' ? /172 ms.*64 ms.*çift yönlü/ : /172 ms.*64 ms.*bidirectional/);
    assert.match(L.lra({ interval: 108, before: 108, block: false }), /108 ms/);
    assert.match(L.af, lang === 'tr' ? /AF/ : /AF/);
    assert.match(L.gaps(2), /2/);
    assert.match(L.egm({ pos: 0, n: 8, kindText: 'X', lesioned: true }), /1\/9.*X/);
    assert.equal(typeof L.last.lesion({ app: 1, seg: 0 }), 'string');
    assert.equal(typeof L.haloLegend(true), 'string');
    for (const k of ['needLra', 'needCs', 'bidirectional']) assert.ok(D[k].length > 10, `${lang} dirs.${k}`);
    assert.match(D.needLra, lang === 'tr' ? /düşük lateral RA/ : /low lateral RA/);
    // Technique card on the CTI strips: start, IVC end, flip during CS pacing, LRA, AF caveat.
    for (const id of ['cti-cs-pacing-before', 'cti-cs-pacing-after', 'cti-lowlat-pacing-after']) {
      const card = EP_COMPARE[id]?.[lang];
      assert.ok(card && card.rows.length === 7, `${lang} ${id}: technique card`);
      const all = card.rows.flat().join(' ');
      assert.match(all, /52 ms/);
      assert.match(all, /108 → 172/);
      assert.match(all, lang === 'tr' ? /AF'nin nüksünü önlemez/ : /does not prevent the often coexisting AF/);
    }
  }
}

for (const f of ['ep-flutter-circuit.js', 'ep-flutter-view.js', 'ep-live-text.js', 'ep-live-substrates.js', 'ep-cases-dx.js', 'ep-case-text-dx.js', 'ep-live-text-cti.js']) {
  assert.ok(!readFileSync(new URL(`../../src/eps/${f}`, import.meta.url), 'utf8').includes(String.fromCharCode(0x2014)), `no em dash in ${f}`);
}

console.log('PASS ep-flutter-circuit: counterclockwise LAO ring timed from the His A (His and HRA catheters in step), slowest isthmus, lead II limbs (septum and roof descending, nadir at the free wall, lateral positive, isthmus plateau), sinus and paced origins, entrainment from HRA, CS proximal, CTI (concealed fusion, no double activation), mid and distal CS (outside, via the CS ostium) with ring PPI equal to the maneuver and a seamless return, CTI ablation stops the drawn circuit; clockwise flutter (positive F, mirrored ring, entrainment by site); isthmus line and bidirectional block check (long way round from the CS ostium and from the lateral isthmus); schematic F wave of the teaching animation (negative sawtooth, positive reverse typical); F32 resetting (refractory, flat reset and late zones, window narrowing with distance, live return equal to the curve), fusion growing with each 10 ms shorter PCL and with distance (manifest outside the circuit, concealed at the isthmus), last entrained beat in the flutter sequence, Tracing 3.4 strip pinned to the ring fusion; F33 criterion 3 strip (HRA 220 entrains, 180 interrupts in the isthmus, one-beat block to CS 9-10, then CS 9-10 after the His) read by localBlockCriterion, criteria named from readouts and on the live heart (1 at manifest sites, none at the concealed isthmus, 1 and 2 with a second shorter train under isoproterenol), ring readout and coach texts; F34: true atypical (perimitral) flutter, TCL 220 with the His A after the HRA and CS distal to proximal, CS in the circuit, PPI-TCL above 30 ms at the CTI (outside, not isthmus dependent), a CTI line leaves it running, not drawn on the RA ring; Tracing 3.5 strip (250 ms, variable response, ill-defined F) and crista double potentials only during flutter (Tracing 3.3); F60: segmental CTI line (V dominant, A, none at the IVC), block only once every site has a lesion, Halo flip during CS pacing with the 8th application (Halo 1-2 +52 ms, poles 1-9 reversed), LRA pacing prompt and LRA-PCS 108 to 172 ms for bidirectional block, live block directions, technique card with the AF caveat');
