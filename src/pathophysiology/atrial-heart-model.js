// Activation of the atria on the 3D atlas. The circuits and foci are the ones of atrial-rhythms-model.js;
// here they run over the real walls. A circuit turns round the axis of an annulus: the time at a point
// of the wall is the time of the front at its clock angle, plus the way from the annulus through the
// muscle. A focus spreads through its own atrium and enters the other one over the interatrial connections.
// Coordinates are the frame of heart.js (+x patient left, +y up, +z anterior). Pure functions, no DOM.
import { ATLAS_CONDUCTION } from '../ecg/ecg-atlas-conduction.js';
import { CIRCUITS, angleTime, atrialRhythm } from './atrial-rhythms-model.js';
import { spreadFrom, tissueCells } from './tissue-spread.js';

/**
 * Annuli of the atlas: centre, normal toward the ventricle and mean radius of the open rim of each
 * atrium (the rim the ventricle shares). Measured on the meshes; the unit test checks them.
 */
export const RINGS = Object.freeze({
  tricuspid: { centre: [-0.96, -0.19, 0.15], normal: [0.81, -0.34, 0.48], radius: 0.5 },
  mitral: { centre: [0, -0.16, -0.79], normal: [0.65, -0.35, 0.68], radius: 0.43 }
});
/** Interatrial connections: [right atrial end, left atrial end, delay in ms]. Delays as in the 2D map. */
const BRIDGES = Object.freeze({
  bachmann: [[-0.69, 1.1, -0.47], [-0.63, 1.07, -0.58], 12],
  fossa: [[-0.8, 0.2, -0.6], [-0.74, 0.2, -0.7], 22],
  cs: [[-0.73, -0.39, -0.29], [-0.21, -0.76, -0.7], 14]
});
/** Foci: [atrium, point]. Each is moved to the nearest vertex of its atrium. */
export const FOCI = Object.freeze({
  sinus: ['ra', ATLAS_CONDUCTION.sa],
  crista: ['ra', [-1.62, 0.45, -0.15]],
  csos: ['ra', [-0.73, -0.39, -0.29]],
  rspv: ['la', [-1.03, 0.54, -0.99]],
  lspv: ['la', [0.49, 0.72, -1]]
});
const MS_PER_UNIT = 27; // about 110 ms from the sinus node to the last left atrial muscle
export const NEVER = 1e9;      // time of a vertex no wave reaches
const SEEDS = 72;              // points along an annulus

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => a.map(x => x / Math.hypot(...a));
const wrap = (x, size) => ((x % size) + size) % size;
const vertex = (position, i) => [position[3 * i], position[3 * i + 1], position[3 * i + 2]];

/**
 * Point of an annulus at an LAO clock angle: 0 at 12 o'clock (up), clockwise for a viewer in the
 * ventricle, as in atrial-rhythms-model.js. Three o'clock is the septum on the tricuspid ring.
 */
export function ringPoint3d({ centre, normal, radius }, degrees, r = radius) {
  const { up, right } = ringFrame(normal), a = (degrees * Math.PI) / 180;
  return centre.map((c, k) => c + r * (Math.sin(a) * right[k] + Math.cos(a) * up[k]));
}
function ringFrame(normal) {
  const n = unit(normal), up = unit([0, 1, 0].map((y, k) => y - n[1] * n[k]));
  return { up, right: cross(n.map(x => -x), up) };
}
/** Clock angles (degrees, 0..360) of the vertices of a mesh about the axis of an annulus. */
function clockAngles({ centre, normal }, position) {
  const { up, right } = ringFrame(normal), along = (axis, i) => axis.reduce((sum, a, k) => sum + a * (position[3 * i + k] - centre[k]), 0);
  return Float32Array.from({ length: position.length / 3 }, (_, i) => wrap((Math.atan2(along(right, i), along(up, i)) * 180) / Math.PI, 360));
}

/** Index of the vertex nearest to a point, among `list` (default: all). */
function nearestVertex(position, p, list) {
  let best = Infinity, at = -1;
  const test = i => {
    const d = (position[3 * i] - p[0]) ** 2 + (position[3 * i + 1] - p[1]) ** 2 + (position[3 * i + 2] - p[2]) ** 2;
    if (d < best) { best = d; at = i; }
  };
  if (list) list.forEach(test); else for (let i = 0; i < position.length / 3; i++) test(i);
  return at;
}

/** Points of the wall along an annulus, with their clock angle. */
function ringSeeds({ position }, ring) {
  const near = [], reach = (ring.radius + 0.35) ** 2;
  for (let i = 0; i < position.length / 3; i++) if (vertex(position, i).reduce((s, x, k) => s + (x - ring.centre[k]) ** 2, 0) < reach) near.push(i);
  return Array.from({ length: SEEDS }, (_, j) => {
    const angle = (360 * j) / SEEDS;
    return { angle, at: vertex(position, nearestVertex(position, ringPoint3d(ring, angle), near)) };
  });
}

/**
 * Prepares the atria for activation maps. Each atrium is its own sheet of muscle: the septal walls
 * touch, but a wave crosses only over the connections.
 * @param {{ ra: { position: ArrayLike<number>, index: ArrayLike<number> }, la: { position: ArrayLike<number>, index: ArrayLike<number> } }} meshes
 */
export function atrialTissue(meshes) {
  const chamber = id => ({ id, mesh: meshes[id], cells: tissueCells([meshes[id]]) });
  const tissue = { ra: chamber('ra'), la: chamber('la'), maps: new Map() };
  const snap = (id, p) => { const i = nearestVertex(meshes[id].position, p); return { vertex: i, at: vertex(meshes[id].position, i) }; };
  return {
    ...tissue,
    rings: Object.fromEntries(Object.keys(RINGS).map(name => [name, ringSeeds(meshes[CIRCUITS[name].chamber], RINGS[name])])),
    bridges: Object.fromEntries(Object.entries(BRIDGES).map(([id, [right, left, ms]]) => [id, { ms, ra: snap('ra', right), la: snap('la', left) }])),
    foci: Object.fromEntries(Object.entries(FOCI).map(([id, [home, p]]) => [id, { chamber: home, ...snap(home, p) }]))
  };
}

const inMs = ({ way }) => Float32Array.from(way, d => (Number.isFinite(d) ? d * MS_PER_UNIT : NEVER));
const otherOf = id => (id === 'ra' ? 'la' : 'ra');

/** Times in the atrium a wave enters over the connections: seeds are { at, t } with t in ms. */
function entered({ cells, mesh }, seeds) {
  return inMs(spreadFrom(cells, [mesh], seeds.map(({ at, t }) => ({ at, lead: t / MS_PER_UNIT })))[0]);
}

/** Map of a circuit: its own atrium by the clock angle, the other atrium over the connections named in `delays`. */
function circuitMap(tissue, { circuit: name, direction, cycle, delays }) {
  const circuit = CIRCUITS[name], own = tissue[circuit.chamber], passive = otherOf(own.id);
  const angles = clockAngles(RINGS[name], own.mesh.position), [{ way }] = spreadFrom(own.cells, [own.mesh], tissue.rings[name]);
  // The wall away from the annulus follows a little later.
  const times = Float32Array.from(way, (d, i) => (Number.isFinite(d) ? angleTime(circuit, angles[i], cycle, direction) + MS_PER_UNIT * d : NEVER));
  const crossing = Object.keys(delays).map(id => {
    const bridge = tissue.bridges[id];
    return { at: bridge[passive].at, t: times[bridge[own.id].vertex] + bridge.ms + delays[id] };
  });
  // The connections fire within one half cycle of each other; unwrap their times so the earlier one leads.
  const first = crossing[0].t, seedsIn = crossing.map(s => ({ ...s, t: first + wrap(s.t - first + cycle / 2, cycle) - cycle / 2 }));
  const shift = Math.min(...seedsIn.map(s => s.t)) < 0 ? cycle : 0;
  return { [own.id]: times, [passive]: entered(tissue[passive], seedsIn.map(s => ({ ...s, t: s.t + shift }))) };
}

/**
 * Times in both atria of a wave that starts at a point of one of them, in ms from its onset.
 * @param {ReturnType<typeof atrialTissue>} tissue
 * @param {'ra' | 'la'} chamber atrium of the point
 * @param {number[]} at point on its wall
 * @returns {{ ra: Float32Array, la: Float32Array }}
 */
export function atrialSpread(tissue, chamber, at) {
  const own = tissue[chamber], passive = otherOf(chamber);
  const [first] = spreadFrom(own.cells, [own.mesh], [{ at }]);
  const crossing = Object.values(tissue.bridges).map(bridge => ({ at: bridge[passive].at, t: first.way[bridge[chamber].vertex] * MS_PER_UNIT + bridge.ms }));
  return { [chamber]: inMs(first), [passive]: entered(tissue[passive], crossing) };
}

function build(tissue, rhythm) {
  if (rhythm.kind === 'circuit') return { period: rhythm.cycle, sites: [], maps: [circuitMap(tissue, rhythm)], beats: [{ t: 0, map: 0 }] };
  const sites = [...new Set(rhythm.beats.map(beat => beat.site))];
  const maps = sites.map(site => {
    if (!tissue.maps.has(`focus ${site}`)) tissue.maps.set(`focus ${site}`, atrialSpread(tissue, tissue.foci[site].chamber, tissue.foci[site].at));
    return tissue.maps.get(`focus ${site}`);
  });
  return { period: 0, sites, maps, beats: rhythm.beats.map(beat => ({ t: beat.t, map: sites.indexOf(beat.site) })) };
}

/**
 * Activation maps of an atrial rhythm on the atlas.
 * @param {ReturnType<typeof atrialTissue>} tissue
 * @param {string} id rhythm of atrial-rhythms-model.js
 * @returns {{ period: number, sites: string[], maps: { ra: Float32Array, la: Float32Array }[], beats: { t: number, map: number }[] }}
 *   times in ms for every vertex. period > 0: map 0 repeats with that period (a circuit). Else each
 *   beat starts its map at `t`, and `sites` names the focus of each map.
 */
export function atrialMaps(tissue, id) {
  if (!tissue.maps.has(id)) tissue.maps.set(id, build(tissue, atrialRhythm(id)));
  return tissue.maps.get(id);
}
