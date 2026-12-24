// Rhythm stations of the pathophysiology page: the drawn activation, the ECG and the text must agree.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { circuitAngle } from '../src/eps/ep-flutter-circuit.js';
import { VES_REGIONS, vesFeatures } from '../src/eps/ves-loc-model.js';
import { buildMesh, cellAge, loopBeats, nearestCell, pathPoints, spread } from '../src/pathophysiology/activation-mesh.js';
import { WINDOW_MS } from '../src/pathophysiology/rhythm-ecg.js';
import { ATRIAL_IDS, CIRCUITS, LEADS, MESH, atrialLead, atrialRhythm, frontAngle } from '../src/pathophysiology/atrial-rhythms-model.js';
import { atrialMapArt, atrialStrip, focusNumbers } from '../src/pathophysiology/atrial-rhythms-art.js';
import { ATRIAL_TEXT } from '../src/pathophysiology/atrial-rhythms-text.js';
import { REENTRY_IDS, REENTRY_LEADS, WALLS, reentryLead, reentryRhythm } from '../src/pathophysiology/av-reentry-model.js';
import { reentryMapArt, reentryStrip } from '../src/pathophysiology/av-reentry-art.js';
import { REENTRY_TEXT } from '../src/pathophysiology/av-reentry-text.js';
import { FRONT, PVC_IDS, TIMELINE, pvcAxis, pvcBeats, pvcLead, rhythmLead, spreadAngle } from '../src/pathophysiology/pvc-sites-model.js';
import { pvcMapArt, pvcStrip } from '../src/pathophysiology/pvc-sites-art.js';
import { PVC_TEXT, pvcRow } from '../src/pathophysiology/pvc-sites-text.js';

const range = (from, to, step = 2) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
/** Dominant deflection of a lead between two times: the extreme value with the larger size. */
const dominant = (lead, from, to) => range(from, to).map(lead).reduce((best, v) => (Math.abs(v) > Math.abs(best) ? v : best), 0);
const shape = value => (Array.isArray(value) ? value.map(shape)
  : value && typeof value === 'object' ? Object.entries(value).map(([k, v]) => [k, shape(v)]) : typeof value);

test('Activation mesh: a wave spreads at the set speed, respects holes and names its source', () => {
  const square = pathPoints('M0 0H100V40H0Z');
  const mesh = buildMesh({ radius: 4, regions: [{ id: 'a', outline: square, holes: [] }] });
  const left = nearestCell(mesh, 2, 20), right = nearestCell(mesh, 98, 20);
  const map = spread(mesh, [{ cell: left, t: 0, source: null }], { speed: 1 });
  const distance = Math.hypot(mesh.cells[right].x - mesh.cells[left].x, mesh.cells[right].y - mesh.cells[left].y);
  assert.ok(map.times[right] >= distance - 1e-9 && map.times[right] < distance * 1.2, 'arrival is close to distance / speed');
  const wall = buildMesh({ radius: 4, regions: [{ id: 'a', outline: square, holes: [pathPoints('M40 -5H60V34H40Z')] }] });
  const detour = spread(wall, [{ cell: nearestCell(wall, 2, 8), t: 0, source: null }], { speed: 1 }).times[nearestCell(wall, 98, 8)];
  assert.ok(detour > 105, `the wave goes round a hole, got ${detour}`);
  const fused = spread(mesh, [{ cell: left, t: 0, source: 'x' }, { cell: right, t: 0, source: 'y' }], { speed: 1 });
  assert.deepEqual([fused.sources[left], fused.sources[right]], ['x', 'y']);
  const beats = loopBeats([{ t: WINDOW_MS - 20, map }], WINDOW_MS);
  assert.ok(Math.abs(cellAge(beats, left, 10).age - 30) < 1e-9, 'a beat carries over the end of the window');
});

test('Atrial rhythms: every map is complete and flutter turns the named way round', () => {
  for (const id of ATRIAL_IDS) for (const { map } of atrialRhythm(id).beats) assert.ok(map.times.every(Number.isFinite), `${id} reaches all cells`);
  for (const direction of ['ccw', 'cw']) for (const t of [0, 40, 100, 150, 200]) {
    const ours = frontAngle(CIRCUITS.tricuspid, t, 240, direction).angle, eps = circuitAngle(t, 240, direction).angle;
    assert.ok(Math.abs(((ours - eps + 540) % 360) - 180) < 0.2, `${direction} ${t} ms agrees with the EPS flutter circuit`);
  }
  const at = (id, x, y, region) => atrialRhythm(id).beats[0].map.times[nearestCell(MESH, x, y, region)] % 240;
  const ahead = (a, b) => ((b - a + 240) % 240) < 120; // a is activated before b within the turn
  const cs = id => [at(id, 290, 300, 'la'), at(id, 430, 270, 'la')];
  assert.ok(ahead(at('typical-ccw', 222, 250, 'ra'), at('typical-ccw', 222, 160, 'ra')), 'ccw climbs the septum');
  assert.ok(ahead(at('typical-cw', 222, 160, 'ra'), at('typical-cw', 222, 250, 'ra')), 'cw descends the septum');
  assert.ok(ahead(...cs('mitral-ccw')), 'perimitral ccw: coronary sinus proximal to distal');
  assert.ok(ahead(...cs('mitral-cw').reverse()), 'perimitral cw: coronary sinus distal to proximal');
});

test('Atrial rhythms: F and P wave polarity as in the table', () => {
  const mean = f => range(0, 238).reduce((s, t) => s + f(t), 0);
  const swing = (id, lead) => { const r = atrialRhythm(id), f = t => r.wave(lead, 480 + t); return Math.max(...range(0, 238).map(f)) + Math.min(...range(0, 238).map(f)) || mean(f); };
  const expected = { 'typical-ccw': { II: -1, V1: 1 }, 'typical-cw': { II: 1, V1: -1 }, 'mitral-ccw': { II: 1, V1: 1, I: -1, aVL: -1 }, 'mitral-cw': { II: -1, I: 1, aVL: 1 } };
  for (const [id, leads] of Object.entries(expected)) for (const [lead, sign] of Object.entries(leads)) assert.ok(swing(id, lead) * sign > 0, `${id} ${lead}`);
  const p = (id, lead, from = 0, to = 140) => { const r = atrialRhythm(id), t0 = r.beats[1].t; return dominant(t => r.wave(lead, t0 + t), from, to); };
  assert.ok(p('at-csos', 'II') < -0.1 && p('at-csos', 'aVL') > 0.05, 'coronary sinus ostium: inferior negative, aVL positive');
  assert.ok(p('at-rspv', 'V1') > 0 && p('at-lspv', 'V1') > 0, 'pulmonary veins: V1 positive');
  assert.ok(p('at-lspv', 'aVL') < 0 && p('at-lspv', 'II') > 0, 'left superior vein: aVL negative, inferior positive');
  assert.ok(p('at-crista', 'V1', 60, 140) < 0, 'crista: V1 ends negative');
});

test('Atrial rhythms: MAT has at least three P waves, irregular intervals and an isoelectric line', () => {
  const mat = atrialRhythm('mat'), pp = mat.beats.slice(1).map((b, i) => b.t - mat.beats[i].t);
  assert.ok(Object.keys(focusNumbers(mat)).length >= 3);
  assert.ok(new Set(pp).size >= 4 && Math.max(...pp) - Math.min(...pp) >= 100, `P-P ${pp}`);
  assert.ok(new Set(mat.beats.map(b => b.pr)).size >= 3, 'PR varies');
  for (const b of mat.beats) assert.ok(Math.abs(mat.wave('II', b.t - 40)) < 0.01, 'flat line before each P wave');
  for (const id of ATRIAL_IDS) for (const lead of LEADS) {
    const f = atrialLead(atrialRhythm(id), lead);
    assert.ok(Math.abs(f(0) - f(WINDOW_MS)) < 0.02, `${id} ${lead} joins at the end of the strip`);
  }
});

test('AV reentry: intervals, circuits and QRS width', () => {
  const r = Object.fromEntries(REENTRY_IDS.map(id => [id, reentryRhythm(id)]));
  assert.ok(WALLS.cells.length > 500);
  for (const id of REENTRY_IDS) {
    assert.equal(WINDOW_MS % r[id].cycle, 0, `${id} repeats in the window`);
    for (const run of r[id].runs) assert.ok(run.t1 > run.t0, `${id} ${run.path} runs forward in time`);
    for (const lead of REENTRY_LEADS) { const f = reentryLead(r[id], lead); assert.ok(Math.abs(f(0) - f(WINDOW_MS)) < 0.01, `${id} ${lead} joins`); }
  }
  const pr = x => x.ventricular.start, rp = x => x.intervals.rp;
  assert.ok(pr(r.normal) >= 120 && pr(r.normal) <= 200, 'normal PR');
  assert.ok(pr(r.wpw) < 120 && r.wpw.qrsMs >= 110 && r.normal.qrsMs < 110, 'WPW: short PR and wide QRS');
  assert.ok(r.wpw.pathwayShare > 0.1 && r.wpw.pathwayShare < 0.6, 'WPW is a fusion beat');
  assert.ok(pr(r['mahaim-sinus']) === pr(r.normal) && r['mahaim-sinus'].pathwayShare < 0.05, 'Mahaim adds almost nothing in sinus rhythm');
  assert.ok(r.orthodromic.qrsMs < 110 && rp(r.orthodromic) >= 70 && rp(r.orthodromic) < r.orthodromic.cycle / 2, 'orthodromic: narrow QRS, short RP of 70 ms or more');
  for (const id of ['antidromic', 'mahaim']) assert.ok(r[id].qrsMs >= 120 && r[id].pathwayShare === 1, `${id}: wide, all from the pathway`);
  for (const id of ['antidromic', 'mahaim']) { const node = r[id].runs.find(run => run.path === 'fast'); assert.ok(node.t1 - node.t0 <= 130, `${id}: retrograde AV node ${node.t1 - node.t0} ms`); }
  assert.ok(rp(r.avnrt) < 70, 'typical AVNRT: P at the QRS');
  assert.ok(rp(r['avnrt-atypical']) > r['avnrt-atypical'].cycle / 2, 'atypical AVNRT: long RP');
  // Each tachycardia closes: down one limb, up the other.
  for (const id of ['orthodromic', 'antidromic', 'mahaim', 'avnrt', 'avnrt-atypical']) assert.deepEqual(r[id].ladder.map(l => l[3]).sort(), ['down', 'up'], id);
});

test('PVC sites: spread, axis, table and compensatory pause', () => {
  assert.deepEqual(PVC_IDS, VES_REGIONS.map(region => region.id));
  const towards = (angle, lead) => Math.cos(((angle - lead) * Math.PI) / 180);
  for (const { id, width } of VES_REGIONS) {
    const { map } = pvcBeats(id).at(-1);
    assert.ok(Math.abs(Math.max(...map.times) - width) < 1, `${id}: the spread lasts as long as the QRS`);
    for (const [name, lead] of [['I', 0], ['II', 60]]) assert.ok(towards(spreadAngle(id), lead) * towards(pvcAxis(id), lead) > 0, `${id}: the drawn spread fits lead ${name}`);
    const f = vesFeatures(id), sign = lead => dominant(pvcLead(id, lead), 0, width);
    if (f.axis === 'inferior') assert.ok(sign('II') > 0 && sign('aVF') > 0, id);
    if (f.axis === 'superior') assert.ok(sign('II') < 0 && sign('aVF') < 0, id);
    for (const lang of ['tr', 'en']) assert.ok(pvcRow(id, PVC_TEXT[lang]).every(cell => typeof cell === 'string' && cell && !cell.includes('undefined')), `${id} ${lang} row`);
    assert.ok(Math.abs(pvcLead(id, 'V3')(459)) < 0.02, `${id}: the T wave ends on the baseline`);
    assert.ok(Math.abs(rhythmLead(id)(0) - rhythmLead(id)(WINDOW_MS)) < 0.01);
  }
  const [, before, after] = TIMELINE.sinus;
  const beats = loopBeats(pvcBeats('crux'), WINDOW_MS), lit = now => FRONT.cells.filter((_, i) => cellAge(beats, i, now).age < 100).length;
  for (const t of [...TIMELINE.sinus, TIMELINE.pvc]) assert.ok(lit(t + 60) > 50 && lit(t - 20) === 0, `the map lights up at ${t} ms`);
  assert.ok(!/CS kanalı|CS channel/.test(JSON.stringify(PVC_TEXT)), 'no reference to the EPS recording channels');
  assert.equal(after - before, 2 * TIMELINE.cycle, 'full compensatory pause');
  assert.ok(TIMELINE.pvc < TIMELINE.blocked, 'the PVC is premature');
  assert.ok(FRONT.cells.length > 500);
});

test('Rhythm stations: markup is well formed and the copy matches in both languages', () => {
  const scenes = [
    [ATRIAL_IDS, ATRIAL_TEXT, atrialMapArt, atrialStrip], [REENTRY_IDS, REENTRY_TEXT, reentryMapArt, reentryStrip], [PVC_IDS, PVC_TEXT, pvcMapArt, pvcStrip]
  ];
  for (const [ids, text, map, strip] of scenes) {
    assert.deepEqual(shape(text.tr), shape(text.en));
    for (const id of ids) for (const lang of ['tr', 'en']) {
      assert.equal(text[lang].cases[id].length, 3, `${id} ${lang}`);
      const svg = map('m', id, text[lang]) + strip('s', id, text[lang]).markup;
      assert.ok(!/NaN|undefined|Infinity|\[object/.test(svg), `${id} ${lang} markup`);
    }
  }
  for (const id of ATRIAL_IDS) assert.equal(ATRIAL_TEXT.tr.rows[id].length, ATRIAL_TEXT.tr.columns.length - 1);
  for (const id of REENTRY_IDS) assert.equal(REENTRY_TEXT.tr.rows[id].length, REENTRY_TEXT.tr.columns.length - 1);
  assert.equal(pvcRow('crux', PVC_TEXT.tr).length, PVC_TEXT.tr.columns.length - 1);
  const folder = new URL('../src/pathophysiology/', import.meta.url);
  for (const file of readdirSync(folder).filter(f => /^(activation|atrial-rhythms|av-reentry|pvc-sites|rhythm)-/.test(f))) {
    assert.ok(!readFileSync(new URL(file, folder), 'utf8').includes('\u2014'), `${file} must not contain an em dash`);
  }
});
