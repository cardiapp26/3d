// The atrial rhythms on the 3D atlas: the rings must lie on the real annuli, a circuit must turn the way
// its name says, and a focus must reach the other atrium over the interatrial connections. Reads the real atlas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAtlas } from './lib/atlas-node.mjs';
import { MAPS, atlasParts, turnPhase } from '../src/pathophysiology/heart-atlas.js';
import { ATRIAL_IDS, atrialRhythm } from '../src/pathophysiology/atrial-rhythms-model.js';
import { FOCI, NEVER, RINGS, atrialMaps, atrialTissue, ringPoint3d } from '../src/pathophysiology/atrial-heart-model.js';
import { spreadFrom, tissueCells } from '../src/pathophysiology/tissue-spread.js';

const parts = atlasParts(await loadAtlas());
const mesh = id => {
  const geo = parts.find(part => part.id === id).geometry();
  return { position: geo.attributes.position.array, index: geo.index.array };
};
const meshes = { ra: mesh('ra'), la: mesh('la'), rv: mesh('rv'), lv: mesh('lv') };
const tissue = atrialTissue(meshes);

/** Nearest vertex of a mesh to a point: { i, d }. */
function nearest({ position }, p) {
  let best = { i: -1, d: Infinity };
  for (let i = 0; i < position.length / 3; i++) {
    const d = Math.hypot(position[3 * i] - p[0], position[3 * i + 1] - p[1], position[3 * i + 2] - p[2]);
    if (d < best.d) best = { i, d };
  }
  return best;
}
const wrap = (x, size) => ((x % size) + size) % size;
const span = times => times.reduce(([low, high], t) => [Math.min(low, t), Math.max(high, t)], [Infinity, -Infinity]);
const CIRCUITS = { 'typical-ccw': ['tricuspid', 'ra'], 'typical-cw': ['tricuspid', 'ra'], 'mitral-ccw': ['mitral', 'la'], 'mitral-cw': ['mitral', 'la'] };
/** Time of the front at a clock angle of its annulus. */
function ringTime(id, angle) {
  const [ring, chamber] = CIRCUITS[id];
  return atrialMaps(tissue, id).maps[0][chamber][nearest(meshes[chamber], ringPoint3d(RINGS[ring], angle)).i];
}
/** Asserts that the front passes the clock angles in the given order within one turn. */
function assertOrder(id, angles) {
  const { cycle } = atrialRhythm(id), times = angles.map(angle => ringTime(id, angle));
  const steps = times.slice(1).map((t, i) => wrap(t - times[i], cycle));
  assert.ok(steps.every(step => step > 20 && step < cycle / 2), `${id}: ${angles.join(' > ')} o'clock degrees, steps ${steps.map(s => s.toFixed(0))}`);
  assert.ok(steps.reduce((a, b) => a + b) < cycle, `${id}: one turn`);
}

test('Tissue spread: a late seed loses ground, and each vertex knows its seed', () => {
  // A strip 4 long with a vertex every 0.1.
  const position = [], index = [];
  for (let i = 0; i <= 40; i++) position.push(i / 10, 0, 0, i / 10, 0.2, 0);
  for (let i = 0; i < 40; i++) index.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
  const strip = { position: new Float32Array(position), index };
  const [{ way, from }] = spreadFrom(tissueCells([strip]), [strip], [{ at: [0, 0.1, 0] }, { at: [4, 0.1, 0], lead: 1 }]);
  const at = x => 2 * Math.round(10 * x);
  assert.equal(from[at(2)], 0, 'the middle belongs to the early seed');
  assert.equal(from[at(3)], 1, 'the late seed keeps its end');
  assert.ok(Math.abs(way[at(3)] - 2) < 0.15, `the way from the late seed includes its lead: ${way[at(3)]}`);
  assert.ok(Math.abs(way[at(1)] - 1) < 0.15, `way from the early seed: ${way[at(1)]}`);
});

test('The rings lie on the annuli of the atlas', () => {
  for (const [name, atrium, ventricle] of [['tricuspid', 'ra', 'rv'], ['mitral', 'la', 'lv']]) {
    for (let angle = 0; angle < 360; angle += 10) {
      const p = ringPoint3d(RINGS[name], angle);
      assert.ok(nearest(meshes[atrium], p).d < 0.12, `${name} ${angle}: on the atrial wall`);
      assert.ok(nearest(meshes[ventricle], p).d < 0.15, `${name} ${angle}: on the rim of the ventricle`);
    }
  }
});

test('The clock of a ring is the LAO clock: septum at three on the tricuspid ring, at nine on the mitral ring', () => {
  const tricuspid = angle => ringPoint3d(RINGS.tricuspid, angle), mitral = angle => ringPoint3d(RINGS.mitral, angle);
  assert.ok(nearest(meshes.la, tricuspid(90)).d < nearest(meshes.la, tricuspid(270)).d, 'tricuspid: three o\'clock is the septal side');
  assert.ok(nearest(meshes.ra, mitral(270)).d < nearest(meshes.ra, mitral(90)).d, 'mitral: nine o\'clock is the septal side');
  assert.ok(tricuspid(180)[1] < tricuspid(0)[1] - 0.8 && mitral(180)[1] < mitral(0)[1] - 0.7, 'six o\'clock is the lowest point');
});

test('Typical flutter runs down the free wall and up the septum; reverse typical flutter the other way', () => {
  assertOrder('typical-ccw', [0, 270, 180, 90]);
  assertOrder('typical-cw', [0, 90, 180, 270]);
  // The isthmus conducts slowly: the same 45 degrees take about twice the time of the free wall.
  const { cycle } = atrialRhythm('typical-ccw'), took = (from, to) => wrap(ringTime('typical-ccw', to) - ringTime('typical-ccw', from), cycle);
  const ratio = took(210, 165) / took(300, 255);
  assert.ok(ratio > 1.5 && ratio < 2.6, `isthmus to free wall ${ratio.toFixed(2)}`);
});

test('Perimitral flutter: counterclockwise it runs the inferior annulus from the septum to the free wall', () => {
  assertOrder('mitral-ccw', [180, 90, 0, 270]);
  assertOrder('mitral-cw', [180, 270, 0, 90]);
});

test('A circuit fills its cycle on its own atrium; the other atrium follows passively', () => {
  for (const [id, [, chamber]] of Object.entries(CIRCUITS)) {
    const { period, maps: [map] } = atrialMaps(tissue, id), passive = chamber === 'ra' ? 'la' : 'ra';
    assert.equal(period, atrialRhythm(id).cycle);
    assert.ok(map[chamber].every(t => t < NEVER) && map[passive].every(t => t < NEVER), `${id}: every vertex is reached`);
    const slices = new Set(Array.from(map[chamber], t => Math.floor(wrap(t, period) / 20)));
    assert.equal(slices.size, period / 20, `${id}: the front is somewhere on the wall at every moment`);
    const [first, last] = span(map[passive]);
    assert.ok(last - first < 120, `${id}: the passive atrium takes ${(last - first).toFixed(0)} ms`);
  }
});

test('A focus fires its own atrium first and enters the other one over the connections', () => {
  const firstBeat = site => atrialMaps(tissue, site === 'sinus' ? 'sinus' : `at-${site}`).maps[0];
  for (const [site, [home]] of Object.entries(FOCI)) {
    const map = firstBeat(site), other = home === 'ra' ? 'la' : 'ra';
    assert.ok(map[home][tissue.foci[site].vertex] < 3, `${site}: the focus is the earliest point`);
    assert.ok(span(map[other])[0] >= 12, `${site}: the other atrium waits for a connection`);
    assert.ok(map.ra.every(t => t < NEVER) && map.la.every(t => t < NEVER), `${site}: every vertex is reached`);
  }
  const sinus = firstBeat('sinus'), end = Math.max(span(sinus.ra)[1], span(sinus.la)[1]);
  assert.ok(end > 85 && end < 125, `sinus activation of the atria lasts ${end.toFixed(0)} ms`);
  assert.ok(span(sinus.ra)[1] < span(sinus.la)[1], 'the left atrium ends the sinus P wave');
  assert.ok(span(firstBeat('csos').la)[0] < 25, 'a coronary sinus ostium focus enters the left atrium early, over the coronary sinus');
  assert.ok(span(firstBeat('lspv').ra)[0] > 30, 'a left pulmonary vein focus is far from the right atrium');
});

test('Every rhythm has a map for each vertex; multifocal tachycardia keeps one map for each focus', () => {
  for (const id of ATRIAL_IDS) {
    const { maps, beats } = atrialMaps(tissue, id);
    assert.ok(maps.length >= 1 && maps.length <= MAPS, `${id}: the wave material holds ${MAPS} maps`);
    for (const map of maps) for (const chamber of ['ra', 'la']) assert.equal(map[chamber].length, meshes[chamber].position.length / 3, `${id} ${chamber}`);
    assert.ok(beats.every(beat => maps[beat.map]), `${id}: every beat has its map`);
  }
  const mat = atrialMaps(tissue, 'mat'), rhythm = atrialRhythm('mat');
  assert.equal(mat.sites.length, 4);
  rhythm.beats.forEach((beat, i) => assert.equal(mat.sites[mat.beats[i].map], beat.site, `beat ${i}`));
});

test('A turning wave is continuous where the turn closes', () => {
  const period = 240, time = ([x, y]) => wrap((Math.atan2(y, x) / (2 * Math.PI)) * period, period);
  assert.ok(Math.abs(time(turnPhase(37, period)) - 37) < 1e-6);
  const [a, b] = [turnPhase(239.5, period), turnPhase(0.5, period)];
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.03, 'the end of a turn lies next to its start');
});
