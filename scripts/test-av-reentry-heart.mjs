// The AV junction rhythms on the 3D atlas: the pathways must lie on the real annuli, a pathway must
// excite the muscle at its own end first, and every circuit must close within its cycle. Reads the real atlas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAtlas } from './lib/atlas-node.mjs';
import { atlasParts } from '../src/pathophysiology/heart-atlas.js';
import { ATLAS_CONDUCTION } from '../src/ecg/ecg-atlas-conduction.js';
import { NEVER, RINGS } from '../src/pathophysiology/atrial-heart-model.js';
import { REENTRY_IDS, reentryRhythm, runHead } from '../src/pathophysiology/av-reentry-model.js';
import { reentryStrip } from '../src/pathophysiology/av-reentry-art.js';
import { REENTRY_TEXT } from '../src/pathophysiology/av-reentry-text.js';
import { GLOW, SITES, VENTRICLES, beatClock, reentryOnAtlas, reentryWalls } from '../src/pathophysiology/av-reentry-heart-model.js';

const parts = atlasParts(await loadAtlas());
const meshes = ids => parts.filter(part => ids.includes(part.id)).map(part => {
  const geo = part.geometry();
  return { id: part.id, position: geo.attributes.position.array, index: geo.index.array };
});
const [ra] = meshes(['ra']), [la] = meshes(['la']), ventricles = meshes(VENTRICLES);
const model = reentryWalls({ ra, la, ventricles });
const on = id => reentryOnAtlas(model, id);
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const NEAR = 0.25; // a wave starts in the tissue cells round its site: the reach of a cell of tissue-spread.js
const length = line => line.slice(1).reduce((sum, p, i) => sum + gap(p, line[i]), 0);
/** Earliest and latest time of a map, and the place of the earliest: { first, last, wall, at }. */
function span(times, walls) {
  const found = { first: Infinity, last: -Infinity, wall: null, at: null };
  Object.entries(times).forEach(([key, list]) => list.forEach((t, i) => {
    assert.ok(t < NEVER, 'the wave reaches every vertex');
    if (t > found.last) found.last = t;
    if (t < found.first) Object.assign(found, { first: t, wall: walls[key].id ?? key, at: [...walls[key].position.slice(3 * i, 3 * i + 3)] });
  }));
  return found;
}
const atrial = id => span(on(id).atrial.map.times, { ra, la });
const ventricular = id => span(on(id).ventricular.map.times, ventricles);
/** Share of the ventricular muscle that an accessory pathway excites. */
function pathwayShare(id) {
  const flags = on(id).ventricular.map.pathway;
  return flags.reduce((sum, list) => sum + list.reduce((a, b) => a + b, 0), 0) / flags.reduce((sum, list) => sum + list.length, 0);
}
const meanTime = (id, wall) => {
  const k = ventricles.findIndex(mesh => mesh.id === wall), times = on(id).ventricular.map.times[k];
  return times.reduce((a, b) => a + b, 0) / times.length;
};
const runOf = (id, path) => on(id).runs.find(run => run.path === path);

test('the sites lie on their walls and the pathways cross their annuli', () => {
  for (const [id, [wall, target]] of Object.entries(SITES)) {
    assert.equal(model.sites[id].wall, wall);
    assert.ok(gap(model.sites[id].at, target) < 0.15, `${id} is ${gap(model.sites[id].at, target).toFixed(2)} from its target`);
  }
  const { kentA, kentV, mahaimA, rvApex } = model.sites, side = (ring, p) => p.reduce((sum, x, k) => sum + (x - ring.centre[k]) * ring.normal[k], 0);
  assert.ok(side(RINGS.mitral, kentA.at) < 0 && side(RINGS.mitral, kentV.at) > 0, 'the Kent bundle joins the left atrium to the left ventricle');
  assert.ok(gap(kentA.at, kentV.at) < 0.45, 'the Kent bundle is short');
  assert.ok(side(RINGS.tricuspid, mahaimA.at) < NEAR && gap(mahaimA.at, RINGS.tricuspid.centre) < RINGS.tricuspid.radius + 0.2, 'the Mahaim fibre leaves the tricuspid annulus');
  assert.ok(gap(model.paths.mahaim[0].at(-1), rvApex.at) < 1e-6 && length(model.paths.mahaim[0]) > 1.5, 'the Mahaim fibre runs to the right ventricular apex');
});

test('the lines of the conduction system are whole', () => {
  for (const [path, lines] of Object.entries(model.paths)) for (const line of lines) {
    assert.ok(line.length >= 2, path);
    line.slice(1).forEach((p, i) => assert.ok(gap(p, line[i]) > 0.02, `${path}: no point twice`));
  }
  for (const path of ['fast', 'slow']) assert.ok(gap(model.paths[path][0].at(-1), ATLAS_CONDUCTION.avn) < 1e-6, `${path} pathway ends in the AV node`);
  assert.ok(gap(model.paths.slow[0][0], [-0.73, -0.39, -0.29]) < 0.1, 'the slow pathway starts at the coronary sinus ostium');
  assert.ok(length(model.paths.slow[0]) > 1.5 * length(model.paths.fast[0]), 'the slow pathway is the longer one');
  assert.equal(model.paths.lbb.length, 2, 'the left bundle has two fascicles');
});

test('a normal beat: the atria, then the AV delay, then a narrow QRS over His-Purkinje', () => {
  const a = atrial('normal'), v = ventricular('normal');
  assert.ok(gap(a.at, ATLAS_CONDUCTION.sa) < 0.15 && a.last < 130, `atria ${a.first.toFixed(0)}..${a.last.toFixed(0)} ms`);
  assert.ok(v.first > a.last + 30, 'the ventricles wait for the AV node');
  assert.ok(v.last - v.first > 60 && v.last - v.first < 100, `QRS ${(v.last - v.first).toFixed(0)} ms`);
  assert.equal(pathwayShare('normal'), 0);
});

test('WPW: the delta wave starts at the Kent bundle, before His-Purkinje', () => {
  const v = ventricular('wpw'), normal = ventricular('normal');
  assert.ok(gap(v.at, model.sites.kentV.at) < NEAR && v.first < normal.first - 20, `delta at ${v.first.toFixed(0)} ms, His-Purkinje at ${normal.first.toFixed(0)} ms`);
  assert.ok(pathwayShare('wpw') > 0.15 && pathwayShare('wpw') < 0.6, `fusion: ${(100 * pathwayShare('wpw')).toFixed(0)}% over the pathway`);
  assert.ok(v.last - v.first > normal.last - normal.first + 15, 'the QRS is wider');
  assert.ok(runOf('wpw', 'kent').t1 <= v.first + 1 && !runOf('wpw', 'kent').reverse, 'the impulse runs down the Kent bundle');
});

test('orthodromic AVRT: down the node, up the Kent bundle, the left atrium first', () => {
  const r = on('orthodromic'), a = atrial('orthodromic'), kent = runOf('orthodromic', 'kent'), fast = runOf('orthodromic', 'fast');
  assert.equal(pathwayShare('orthodromic'), 0);
  assert.ok(kent.reverse && kent.t0 > 30 && kent.t1 <= a.first + 1, 'the Kent bundle conducts from the ventricle to the atrium');
  assert.ok(a.wall === 'la' && gap(a.at, model.sites.kentA.at) < NEAR, 'the atria start at the Kent bundle');
  assert.ok(fast.t0 > a.first + 20 && fast.t1 < r.cycle && !fast.reverse, 'the wave reaches the node and goes down');
});

test('antidromic AVRT and Mahaim tachycardia: the whole ventricle over the pathway, the atria from the node', () => {
  for (const [id, site, path] of [['antidromic', 'kentV', 'kent'], ['mahaim', 'rvApex', 'mahaim']]) {
    const v = ventricular(id), a = atrial(id), down = runOf(id, path);
    assert.equal(pathwayShare(id), 1, id);
    assert.ok(gap(v.at, model.sites[site].at) < NEAR && v.last - v.first > 115, `${id}: QRS ${(v.last - v.first).toFixed(0)} ms from ${site}`);
    assert.ok(a.wall === 'ra' && gap(a.at, model.sites.septalA.at) < NEAR, `${id}: the atria start at the AV node`);
    assert.ok(!down.reverse && Math.abs(down.t1 - on(id).cycle) < 1e-6 && runOf(id, 'fast').reverse, `${id}: down the pathway, up the node`);
  }
  assert.ok(meanTime('mahaim', 'rv') < meanTime('mahaim', 'lv') - 20, 'Mahaim: the right ventricle leads, as in left bundle branch block');
  assert.ok(meanTime('antidromic', 'lv') < meanTime('antidromic', 'rv') - 20, 'left lateral Kent: the left ventricle leads');
});

test('AVNRT: atria and ventricles together in the typical form, a long RP in the atypical form', () => {
  const typical = atrial('avnrt'), atypical = atrial('avnrt-atypical'), cycle = on('avnrt').cycle;
  assert.ok(typical.first - ventricular('avnrt').first < 30, 'typical: the P wave hides in the QRS');
  assert.ok(atypical.first - ventricular('avnrt-atypical').first > cycle / 2, 'atypical: RP is longer than PR');
  assert.ok(runOf('avnrt', 'fast').reverse && !runOf('avnrt', 'slow').reverse, 'typical: down the slow pathway, up the fast one');
  assert.ok(runOf('avnrt-atypical', 'slow').reverse && !runOf('avnrt-atypical', 'fast').reverse, 'atypical: down the fast pathway, up the slow one');
});

test('every rhythm fits its cycle and keeps the cycle length of the section model', () => {
  for (const id of REENTRY_IDS) {
    const r = on(id), a = atrial(id), v = ventricular(id);
    assert.equal(r.cycle, reentryRhythm(id).cycle, id);
    // The clock of a wall goes back when the next wave is 2 ms away: by then the last muscle must have lost its glow.
    for (const [wall, wave] of [['atria', a], ['ventricles', v]]) {
      const age = beatClock(wave.first - 2 - 1e-6, wave.first, r.cycle) - wave.last;
      assert.ok(age >= GLOW[wall].at(-1), `${id} ${wall}: the glow of the last muscle is cut at ${age.toFixed(0)} ms`);
    }
    for (const run of r.runs) assert.ok(run.t1 > run.t0 && run.t0 > -r.cycle && run.t1 < 2 * r.cycle, `${id} ${run.path}`);
    // The ECG strip of the 3D heart is drawn from this rhythm: the first muscle lights as its P wave and its QRS start.
    assert.deepEqual(r.starts, reentryRhythm(id).starts, `${id}: the cycles start where they do on the paper`);
    const late = [a.first - (r.atrial.start ?? 0), v.first - r.ventricular.start];
    assert.ok(late.every(ms => ms >= 0 && ms < 5), `${id}: the muscle lights ${late.map(ms => ms.toFixed(1))} ms after the P wave and the QRS of the strip`);
    assert.equal(on(id), r, 'a rhythm is built once');
  }
});

test('the ECG strip takes its times from the rhythm it is given, the section model by default', () => {
  const text = REENTRY_TEXT.tr, round5 = ms => 5 * Math.round(ms / 5);
  for (const id of REENTRY_IDS) {
    const strip = reentryStrip('strip', id, text, on(id));
    assert.ok(!/NaN|undefined|Infinity/.test(strip.markup), `${id}: the strip of the atlas is whole`);
    assert.equal(reentryStrip('strip', id, text).markup, reentryStrip('strip', id, text, reentryRhythm(id)).markup, `${id}: the section model is the default`);
  }
  // A left lateral Kent bundle lies far from the Purkinje exits of the atlas: its RP is longer than on the section.
  const atlas = on('orthodromic'), section = reentryRhythm('orthodromic');
  assert.ok(round5(atlas.atrial.start) > round5(section.atrial.start));
  assert.ok(reentryStrip('strip', 'orthodromic', text, atlas).markup.includes(`RP ${round5(atlas.atrial.start)} ms`), 'RP of the atlas on its strip');
  assert.ok(reentryStrip('strip', 'orthodromic', text).markup.includes(`RP ${round5(section.atrial.start)} ms`), 'RP of the section on its strip');
  assert.ok(reentryStrip('strip', 'normal', text, on('normal')).markup.includes(`PR ${round5(on('normal').ventricular.start)} ms`), 'PR of the atlas on its strip');
});

test('the clock of a beat and the head of a run repeat with the cycle', () => {
  assert.equal(beatClock(0, 212, 288), 288);                  // the wave of the last cycle is still on its way
  assert.equal(beatClock(210, 212, 288), 210);                // 2 ms before its first vertex the new wave takes over
  assert.ok(beatClock(209.9, 212, 288) > 497);
  assert.equal(beatClock(100, 3, 320), 100);
  const runs = [{ path: 'his', t0: -41, t1: -29, reverse: false }, { path: 'fast', t0: 330, t1: 350, reverse: true }];
  assert.deepEqual(runHead(runs, 325, 360), { at: 0.5, reverse: false });   // -35 ms of the next cycle
  assert.deepEqual(runHead(runs, 335, 360), { at: 0.75, reverse: true });
  assert.deepEqual(runHead(runs, -25, 360), { at: 0.75, reverse: true });  // 335 ms of the cycle before
  assert.equal(runHead(runs, 100, 360), null);
});
