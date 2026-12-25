// The spread drawn on the 3D ventricles must point the way the frontal QRS vector of the same PVC points.
// Reads the real atlas. The direction of a spread is the integral of the activation-time gradient over
// the muscle volume (the QRS-area vector of a uniform conductor), so a thick wall weighs more than a thin one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VES_REGIONS, vesFrontalAxis } from '../src/eps/ves-loc-model.js';
import { buildVentricles } from '../src/pathophysiology/pvc-heart.js';
import { arrivals, tissueCells } from '../src/pathophysiology/tissue-spread.js';

const file = path => new URL(`../${path}`, import.meta.url);
const arrayBuffer = bytes => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

/** Draco decoder without a worker, with the one method GLTFLoader calls. */
async function dracoLoader() {
  const sandbox = { module: { exports: {} }, exports: {}, require: createRequire(import.meta.url), process, console, __dirname: file('public/draco').pathname, TextDecoder, setTimeout, clearTimeout };
  vm.runInNewContext(readFileSync(file('public/draco/draco_decoder.js'), 'utf8'), sandbox);
  const draco = await sandbox.module.exports(), decoder = new draco.Decoder();
  const geometryOf = (data, attributeId) => {
    const buffer = new draco.DecoderBuffer(), mesh = new draco.Mesh(), values = new draco.DracoFloat32Array(), face = new draco.DracoInt32Array();
    buffer.Init(new Int8Array(data), data.byteLength);
    assert.ok(decoder.DecodeBufferToMesh(buffer, mesh).ok());
    decoder.GetAttributeFloatForAllPoints(mesh, decoder.GetAttributeByUniqueId(mesh, attributeId), values);
    const position = Float32Array.from({ length: values.size() }, (_, i) => values.GetValue(i)), index = [];
    for (let f = 0; f < mesh.num_faces(); f++) { decoder.GetFaceFromMesh(mesh, f, face); index.push(face.GetValue(0), face.GetValue(1), face.GetValue(2)); }
    [buffer, mesh, values, face].forEach(item => draco.destroy(item));
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(position, 3)).setIndex(index);
  };
  return { preload() { return this; }, decodeDracoFile(data, done, ids) { done(geometryOf(data, ids.position)); } };
}

const STEP = 0.06;
/** Solid muscle on a grid: a point is inside when rays along two of the three axes cross the surface an odd number of times before it. */
function solidMuscle(groups) {
  const all = groups.flat(), low = [0, 1, 2].map(a => Math.min(...all.map(m => m.box.min.getComponent(a))) - 2 * STEP);
  const size = [0, 1, 2].map(a => Math.ceil((Math.max(...all.map(m => m.box.max.getComponent(a))) - low[a]) / STEP) + 2);
  const stride = [1, size[0], size[0] * size[1]], inside = new Uint8Array(size[0] * size[1] * size[2]);
  for (const group of groups) {
    const votes = new Uint8Array(inside.length);
    for (let axis = 0; axis < 3; axis++) for (const [column, hits] of crossings(group, axis, { low, size, stride })) {
      if (hits.length % 2) continue; // the ray left through a valve opening
      hits.sort((a, b) => a - b);
      for (let h = 0; h < hits.length; h += 2) for (let k = Math.ceil((hits[h] - low[axis]) / STEP - 0.5); low[axis] + (k + 0.5) * STEP < hits[h + 1]; k++) votes[column + k * stride[axis]]++;
    }
    votes.forEach((v, i) => { if (v >= 2) inside[i] = 1; });
  }
  return { inside, low, size, stride };
}
function crossings(group, axis, { low, size, stride }) {
  const u = (axis + 1) % 3, w = (axis + 2) % 3, columns = new Map();
  for (const { position, index } of group) for (let f = 0; f < index.length; f += 3) {
    const [a, b, c] = [0, 1, 2].map(k => position.subarray(3 * index[f + k], 3 * index[f + k] + 3));
    const area = (b[u] - a[u]) * (c[w] - a[w]) - (c[u] - a[u]) * (b[w] - a[w]);
    if (Math.abs(area) < 1e-13) continue;
    const range = d => [Math.max(0, Math.floor((Math.min(a[d], b[d], c[d]) - low[d]) / STEP)), Math.min(size[d] - 1, Math.floor((Math.max(a[d], b[d], c[d]) - low[d]) / STEP))];
    const [[i0, i1], [j0, j1]] = [range(u), range(w)];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = low[u] + (i + 0.5003) * STEP - a[u], y = low[w] + (j + 0.5007) * STEP - a[w]; // off the vertices
      const p = (x * (c[w] - a[w]) - (c[u] - a[u]) * y) / area, q = ((b[u] - a[u]) * y - x * (b[w] - a[w])) / area;
      if (p < 0 || q < 0 || p + q > 1) continue;
      const column = i * stride[u] + j * stride[w];
      if (!columns.has(column)) columns.set(column, []);
      columns.get(column).push(a[axis] + p * (b[axis] - a[axis]) + q * (c[axis] - a[axis]));
    }
  }
  return columns;
}

/** Frontal angle of a spread in degrees, 0 = lead I, +90 = aVF, and its share along lead I. */
function direction({ inside, stride }, time) {
  const sum = [0, 0, 0];
  inside.forEach((filled, i) => {
    if (filled) stride.forEach((s, axis) => {
      const steps = [[i + s, i], [i, i - s]].filter(([a, b]) => inside[a] && inside[b]).map(([a, b]) => time[a] - time[b]);
      if (steps.length) sum[axis] += steps.reduce((x, y) => x + y, 0) / steps.length;
    });
  });
  return { angle: (Math.atan2(-sum[1], sum[0]) * 180) / Math.PI, leadI: sum[0] / Math.hypot(sum[0], sum[1]) };
}
const between = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

test('Tissue spread: a wave goes round a gap, not across it', () => {
  // A flat U: two arms 1 apart, joined at the bottom.
  const quad = (x0, y0, x1, y1) => ({ position: new Float32Array([x0, y0, 0, x1, y0, 0, x1, y1, 0, x0, y1, 0]), index: [0, 1, 2, 0, 2, 3] });
  const parts = [quad(0, 0, 0.2, 2), quad(1.2, 0, 1.4, 2), quad(0, -0.2, 1.4, 0)], tissue = tissueCells(parts);
  const [left, right] = arrivals(tissue, parts, [[0.1, 2, 0]]);
  assert.ok(left[2 * 1] < 0.35, 'the near corner is early');
  assert.ok(right[2] > 4, `the far arm is reached round the bottom: ${right[2]}`);
  assert.ok(right[2] < 6, `and by a short way: ${right[2]}`);
  const both = arrivals(tissue, parts, [[0.1, 2, 0], [1.3, 2, 0]]);
  assert.ok(both[1][2] < 0.35, 'a second focus is early at its own end');
  const apart = [quad(0, 0, 0.2, 1), quad(3, 0, 3.2, 1)];
  assert.ok(arrivals(tissueCells(apart), apart, [[0, 0, 0]])[1].every(t => t === Infinity), 'separate tissue is not reached');
});

test('3D PVC spread points the way of the frontal QRS vector at all twelve sites', async () => {
  const gltf = await new GLTFLoader().setDRACOLoader(await dracoLoader()).parseAsync(arrayBuffer(readFileSync(file('public/models/cardiovascular.glb'))), '');
  const { tissue, activate } = buildVentricles(gltf, new THREE.Scene(), { value: new THREE.Vector2() });
  const meshes = tissue.map(({ geo, id }) => ({ id, geo, position: geo.attributes.position.array, index: geo.index.array, box: new THREE.Box3().setFromBufferAttribute(geo.attributes.position) }));
  // The two ventricular meshes close each other along the grooves, so they are filled as one surface.
  const isWall = m => m.id === 'lv' || m.id === 'rv';
  const muscle = solidMuscle([meshes.filter(isWall), ...meshes.filter(m => !isWall(m)).map(m => [m])]);
  const cells = muscle.inside.reduce((n, v) => n + v, 0);
  assert.ok(cells > 12000 && cells < 20000, `muscle cells ${cells}`);
  const nearest = nearestVertices(muscle, meshes);
  for (const { id, width } of VES_REGIONS) {
    activate(id);
    const times = meshes.map(m => m.geo.attributes.arrival), last = Math.max(...times.flatMap(a => Array.from({ length: a.count }, (_, i) => a.getY(i))));
    assert.ok(Math.abs(last - width) < 0.5, `${id}: the spread lasts as long as the QRS`);
    const time = new Float32Array(muscle.inside.length);
    nearest.forEach(([cell, mesh, vertex]) => { time[cell] = times[mesh].getY(vertex); });
    const { angle, leadI } = direction(muscle, time), axis = vesFrontalAxis(id), projected = Math.cos((axis * Math.PI) / 180);
    if (process.env.SHOW) process.stdout.write(`${id.padEnd(14)} ECG ${String(axis).padStart(5)}  spread ${angle.toFixed(0).padStart(5)}  apart ${between(angle, axis).toFixed(0)}\n`);
    assert.ok(between(angle, axis) < 50, `${id}: spread ${angle.toFixed(0)}, ECG ${axis}`);
    if (Math.abs(leadI) > 0.35 && Math.abs(projected) > 0.2) assert.ok(leadI * projected > 0, `${id}: lead I`);
  }
});

/** The mesh vertex closest to each muscle cell: [cell, mesh, vertex]. */
function nearestVertices({ inside, low, size, stride }, meshes) {
  const bins = new Map(), key = q => q[0] + 64 * (q[1] + 64 * q[2]), bin = 4 * STEP, place = p => p.map((x, a) => Math.floor((x - low[a]) / bin) + 1);
  meshes.forEach(({ position }, m) => { for (let i = 0; i < position.length; i += 3) { const p = [...position.subarray(i, i + 3)], k = key(place(p)); if (!bins.has(k)) bins.set(k, []); bins.get(k).push([m, i / 3, p]); } });
  const out = [];
  inside.forEach((filled, cell) => {
    if (!filled) return;
    const k = Math.floor(cell / stride[2]), j = Math.floor((cell % stride[2]) / size[0]), centre = [cell % size[0], j, k].map((x, a) => low[a] + (x + 0.5) * STEP), q = place(centre);
    let best = null, distance = Infinity;
    for (let n = 0; n < 27; n++) for (const [m, i, p] of bins.get(key([q[0] + (n % 3) - 1, q[1] + (Math.floor(n / 3) % 3) - 1, q[2] + Math.floor(n / 9) - 1])) || []) {
      const d = (p[0] - centre[0]) ** 2 + (p[1] - centre[1]) ** 2 + (p[2] - centre[2]) ** 2;
      if (d < distance) { distance = d; best = [cell, m, i]; }
    }
    assert.ok(best, 'every muscle cell lies near a surface');
    out.push(best);
  });
  return out;
}
