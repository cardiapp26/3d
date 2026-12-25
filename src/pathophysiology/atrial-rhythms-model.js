// Atrial rhythms on one map: both atria seen from the ventricles in LAO, the tricuspid and mitral
// annuli en face (septum between them). Circuits run round an annulus; foci spread from one point.
// Angles are LAO clock degrees: 0 at 12 o'clock, clockwise positive, as in src/eps/ep-flutter-circuit.js
// (the unit test compares the tricuspid ring with that file, so the two sections cannot drift apart).
import { buildMesh, ellipsePoints, nearestCell, pathPoints, spread } from './activation-mesh.js';
import { WINDOW_MS, waves } from './rhythm-ecg.js';

export const ATRIAL_VIEW = Object.freeze({ width: 520, height: 400 });
export const RA_PATH = 'M236 96C214 76 188 70 160 72C104 74 62 120 52 180C44 240 56 300 96 330C130 352 190 352 222 330C242 314 246 284 246 250C246 200 248 150 236 96Z';
export const LA_PATH = 'M262 100C300 68 380 64 426 94C470 128 480 200 466 256C454 308 410 336 356 336C308 336 270 320 262 280C256 230 256 160 262 100Z';
export const TRICUSPID = Object.freeze({ cx: 150, cy: 236, rx: 58, ry: 62 });
export const MITRAL = Object.freeze({ cx: 362, cy: 236, rx: 50, ry: 52 });
export const VEINS = Object.freeze([
  { id: 'rspv', cx: 294, cy: 122, rx: 13, ry: 12 }, { id: 'ripv', cx: 283, cy: 172, rx: 11, ry: 12 },
  { id: 'lspv', cx: 428, cy: 122, rx: 14, ry: 12 }, { id: 'lipv', cx: 448, cy: 178, rx: 11, ry: 13 }
]);
/** Connections between the atria: [right atrial end, left atrial end, delay in ms]. */
const BRIDGES = Object.freeze({ bachmann: [[222, 92], [272, 98], 12], fossa: [[240, 206], [264, 206], 22], cs: [[216, 304], [272, 300], 14] });
const SPEED = 3.4; // units per ms: about 110 ms from the sinus node to the lateral left atrium

export const MESH = buildMesh({
  radius: 6.4,
  regions: [
    { id: 'ra', outline: pathPoints(RA_PATH), holes: [ellipsePoints(TRICUSPID)] },
    { id: 'la', outline: pathPoints(LA_PATH), holes: [ellipsePoints(MITRAL), ...VEINS.map(v => ellipsePoints(v))] }
  ],
  links: Object.values(BRIDGES).map(([a, b, ms]) => ({ from: [...a, 'ra'], to: [...b, 'la'], ms }))
});

// ---- Circuits ----
/** Limbs in the order a counterclockwise front runs them; `slow` weights the time per degree. */
export const CIRCUITS = Object.freeze({
  tricuspid: { ring: TRICUSPID, chamber: 'ra', passive: 'la', limbs: [['roof', 45, -30, 1], ['lateral', -30, -150, 1], ['cti', -150, -195, 2], ['septum', -195, -315, 1]] },
  mitral: { ring: MITRAL, chamber: 'la', passive: 'ra', limbs: [['inferior', 225, 140, 1], ['isthmus', 140, 100, 1.7], ['lateral', 100, 20, 1], ['anterior', 20, -45, 1], ['septum', -45, -135, 1]] }
});
const wrap = (x, size) => ((x % size) + size) % size;
/** Limb boundaries as { id, t0, t1, a0, a1 } for one counterclockwise turn. */
function limbTimes({ limbs }, cycle) {
  const weight = limbs.reduce((sum, [, from, to, slow]) => sum + (from - to) * slow, 0);
  let t = 0;
  return limbs.map(([id, a0, a1, slow]) => {
    const t0 = t;
    t += ((a0 - a1) * slow * cycle) / weight;
    return { id, t0, t1: t, a0, a1 };
  });
}
/** Clock angle of the front `tau` ms after the start of its turn; a clockwise front runs the same path backwards. */
export function frontAngle(circuit, tau, cycle, direction) {
  const phase = wrap(direction === 'cw' ? -tau : tau, cycle), list = limbTimes(circuit, cycle);
  const limb = list.find(l => phase < l.t1) || list.at(-1);
  return { angle: wrap(limb.a0 + ((limb.a1 - limb.a0) * (phase - limb.t0)) / (limb.t1 - limb.t0), 360), limb: limb.id };
}
/** Time of the front at a clock angle, in 0..cycle. */
export function angleTime(circuit, angle, cycle, direction) {
  const start = circuit.limbs[0][1], turned = wrap(start - angle, 360), at = start - turned;
  const limb = limbTimes(circuit, cycle).find(l => at >= l.a1) || limbTimes(circuit, cycle).at(-1);
  const t = limb.t0 + ((limb.a0 - at) / (limb.a0 - limb.a1)) * (limb.t1 - limb.t0);
  return wrap(direction === 'cw' ? -t : t, cycle);
}
const clockAngle = (ring, x, y) => wrap((Math.atan2((x - ring.cx) / ring.rx, -(y - ring.cy) / ring.ry) * 180) / Math.PI, 360);
export const ringPoint = (ring, angle, away = 0) => {
  const a = (angle * Math.PI) / 180;
  return [ring.cx + (ring.rx + away) * Math.sin(a), ring.cy - (ring.ry + away) * Math.cos(a)];
};

/** Activation map of a circuit: its own atrium by the angle round the ring, the other atrium over the bridges. */
function circuitMap({ circuit: name, direction, cycle, delays }) {
  const circuit = CIRCUITS[name], { ring, chamber, passive } = circuit;
  const times = MESH.cells.map(c => {
    if (c.region !== chamber) return Infinity;
    const away = Math.max(0, Math.hypot((c.x - ring.cx) / ring.rx, (c.y - ring.cy) / ring.ry) - 1);
    return angleTime(circuit, clockAngle(ring, c.x, c.y), cycle, direction) + 14 * away; // the outer wall follows a little later
  });
  const side = chamber === 'ra' ? 0 : 1;
  const crossing = Object.keys(delays).map(id => {
    const ends = BRIDGES[id];
    return { cell: nearestCell(MESH, ...ends[1 - side], passive), t: times[nearestCell(MESH, ...ends[side], chamber)] + ends[2] + delays[id] };
  });
  // The bridges fire within one half cycle of each other; unwrap their times so the earlier one leads.
  const first = crossing[0].t;
  const seeds = crossing.map(s => ({ ...s, t: first + wrap(s.t - first + cycle / 2, cycle) - cycle / 2 }));
  const shift = Math.min(...seeds.map(s => s.t)) < 0 ? cycle : 0;
  const other = spread(MESH, seeds.map(s => ({ ...s, t: s.t + shift })), { speed: SPEED, region: passive });
  return { times: times.map((t, i) => (Number.isFinite(t) ? t : other.times[i])), sources: MESH.cells.map(() => null) };
}

// ---- Foci ----
export const FOCI = Object.freeze({
  sinus: { at: [112, 96, 'ra'] },
  crista: { at: [74, 170, 'ra'] },
  csos: { at: [214, 306, 'ra'] },
  rspv: { at: [302, 138, 'la'] },
  lspv: { at: [420, 138, 'la'] }
});
const focusMaps = new Map();
function focusMap(id) {
  if (!focusMaps.has(id)) focusMaps.set(id, spread(MESH, [{ cell: nearestCell(MESH, ...FOCI[id].at), t: 0 }], { speed: SPEED }));
  return focusMaps.get(id);
}

// ---- Surface ECG ----
export const LEADS = Object.freeze(['I', 'aVL', 'II', 'V1']);
/** P waves by site, [[centre ms, sigma ms, mV]] from the onset. Shapes after Kistler 2005, 2006 and 2021. */
const P_WAVES = Object.freeze({
  sinus: { I: [[50, 19, 0.11]], aVL: [[48, 18, 0.03]], II: [[50, 19, 0.2]], V1: [[32, 12, 0.1], [74, 14, -0.09]] },
  crista: { I: [[50, 19, 0.13]], aVL: [[50, 18, 0.06]], II: [[50, 19, 0.17]], V1: [[30, 11, 0.09], [72, 15, -0.13]] },
  csos: { I: [[54, 18, 0.03]], aVL: [[52, 20, 0.16]], II: [[50, 21, -0.25]], V1: [[24, 10, -0.06], [68, 17, 0.17]] },
  rspv: { I: [[50, 17, 0.1]], aVL: [[50, 17, 0.02]], II: [[50, 17, 0.17]], V1: [[52, 18, 0.2]] },
  lspv: { I: [[56, 20, -0.02]], aVL: [[54, 21, -0.13]], II: [[34, 13, 0.18], [78, 13, 0.18]], V1: [[36, 15, 0.17], [80, 15, 0.2]] }
});
/** Flutter waves over one turn: [[fraction of the turn, mV]]. */
const F_WAVES = Object.freeze({
  'typical-ccw': { I: [[0, -0.04], [0.19, -0.02], [0.36, 0.05], [0.7, 0.01], [0.86, -0.04]], aVL: [[0, 0.12], [0.19, 0.1], [0.42, -0.02], [0.7, 0], [0.86, 0.09]], II: [[0, -0.17], [0.185, -0.25], [0.44, 0.09], [0.52, 0.07], [0.7, 0.03]], V1: [[0, 0.12], [0.1, 0.16], [0.32, 0.05], [0.7, 0], [0.86, 0.06]] },
  'typical-cw': { I: [[0, 0], [0.17, 0.09], [0.295, 0.06], [0.42, 0.11], [0.68, -0.03]], aVL: [[0.17, -0.03], [0.42, 0.02], [0.7, 0.02]], II: [[0, 0.03], [0.17, 0.22], [0.295, 0.11], [0.42, 0.2], [0.68, -0.08], [0.88, -0.03]], V1: [[0, -0.02], [0.17, -0.18], [0.295, -0.09], [0.42, -0.17], [0.68, 0.05], [0.88, 0.02]] },
  'mitral-ccw': { I: [[0.1, 0], [0.55, -0.1], [0.85, -0.02]], aVL: [[0.1, 0], [0.55, -0.14], [0.85, -0.03]], II: [[0.1, 0], [0.6, 0.15], [0.85, 0.04]], V1: [[0.1, 0.01], [0.58, 0.17], [0.85, 0.05]] },
  'mitral-cw': { I: [[0.15, 0.02], [0.45, 0.1], [0.9, 0]], aVL: [[0.15, 0.03], [0.45, 0.14], [0.9, 0]], II: [[0.15, -0.04], [0.42, -0.15], [0.9, 0]], V1: [[0.15, 0.01], [0.5, 0.06], [0.9, 0]] }
});
/** Share of straight line between the knots: a sawtooth keeps its corners, the other waves are smooth. */
const SAWTOOTH = 0.6;
function flutterWave(knots, phase, corners = 0) {
  const u = wrap(phase, 1), after = knots.findIndex(([p]) => p > u), i = after < 0 ? knots.length : after;
  const [p0, v0] = knots[(i - 1 + knots.length) % knots.length], [p1, v1] = knots[i % knots.length];
  const span = wrap(p1 - p0, 1) || 1;
  const f = wrap(u - p0, 1) / span;
  return v0 + (v1 - v0) * (corners * f + (1 - corners) * (1 - Math.cos(Math.PI * f)) / 2);
}
const QRS = { I: [[12, 5, -0.05], [38, 9, 0.42], [250, 38, 0.06]], aVL: [[38, 9, 0.22], [250, 38, 0.03]], II: [[12, 5, -0.05], [40, 9, 0.5], [62, 6, -0.08], [250, 38, 0.08]], V1: [[24, 7, 0.12], [48, 10, -0.36], [250, 38, 0.03]] };

// ---- Rhythms ----
const steady = (cycle, map) => Array.from({ length: WINDOW_MS / cycle }, (_, i) => ({ t: i * cycle, map }));
function flutter(circuit, direction, cycle, delays) {
  const id = `${circuit === 'tricuspid' ? 'typical' : 'mitral'}-${direction}`;
  const beats = steady(cycle, circuitMap({ circuit, direction, cycle, delays }));
  // One in four flutter waves reaches the ventricles here, so the waves stay visible between the QRS complexes.
  const ventricular = [0, 1, 2].map(i => 130 + i * 4 * cycle);
  return { id, kind: 'circuit', circuit, direction, cycle, delays, beats, ventricular, wave: (lead, t) => flutterWave(F_WAVES[id][lead], t / cycle, id === 'typical-ccw' && lead === 'II' ? SAWTOOTH : 0) };
}
function focal(id, atrial) {
  const beats = atrial.map(({ t, site, pr }) => ({ t, site, pr, map: focusMap(site) }));
  const wave = (lead, t) => [-WINDOW_MS, 0].reduce((sum, w) => sum + beats.reduce((s, b) => s + waves(t - w - b.t, P_WAVES[b.site][lead]), 0), 0);
  return { id, kind: 'focus', cycle: WINDOW_MS / beats.length, beats, ventricular: beats.map(b => b.t + b.pr), wave };
}
const regular = (site, cycle, pr) => Array.from({ length: WINDOW_MS / cycle }, (_, i) => ({ t: 40 + i * cycle, site, pr }));
// Three or more P waves, no fixed P-P, P-R or R-R interval; the intervals add up to the window.
const MULTIFOCAL = [[40, 'crista', 150], [500, 'csos', 120], [1090, 'lspv', 190], [1530, 'crista', 160], [2030, 'rspv', 170], [2430, 'csos', 125]]
  .map(([t, site, pr]) => ({ t, site, pr }));

const BUILD = Object.freeze({
  sinus: () => focal('sinus', regular('sinus', 960, 160)),
  'typical-ccw': () => flutter('tricuspid', 'ccw', 240, { cs: 0, bachmann: 20 }),
  'typical-cw': () => flutter('tricuspid', 'cw', 240, { cs: 0, bachmann: 45 }),
  'mitral-ccw': () => flutter('mitral', 'ccw', 240, { bachmann: 0, cs: 60 }),
  'mitral-cw': () => flutter('mitral', 'cw', 240, { bachmann: 0, cs: 90 }),
  'at-crista': () => focal('at-crista', regular('crista', 480, 150)),
  'at-csos': () => focal('at-csos', regular('csos', 480, 130)),
  'at-rspv': () => focal('at-rspv', regular('rspv', 480, 160)),
  'at-lspv': () => focal('at-lspv', regular('lspv', 480, 170)),
  mat: () => focal('mat', MULTIFOCAL)
});
export const ATRIAL_IDS = Object.freeze(Object.keys(BUILD));
const built = new Map();
export function atrialRhythm(id) {
  if (!BUILD[id]) throw new Error(`Unknown atrial rhythm: ${id}`);
  if (!built.has(id)) built.set(id, BUILD[id]());
  return built.get(id);
}
/** Surface ECG of a rhythm: lead name to mV at a time in the window. */
export function atrialLead(rhythm, lead) {
  const beats = [-WINDOW_MS, 0].flatMap(w => rhythm.ventricular.map(t => t + w));
  return t => rhythm.wave(lead, t) + beats.reduce((sum, v) => sum + waves(t - v, QRS[lead]), 0);
}
