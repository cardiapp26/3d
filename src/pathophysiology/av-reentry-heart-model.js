// The AV junction rhythms on the 3D atlas: the cycles of av-reentry-model.js, closed with the wall
// times of the real atria and ventricles. The atria conduct over their interatrial connections
// (atrial-heart-model.js); the ventricles are one mass of muscle, entered at the Purkinje exits or at
// the ventricular end of an accessory pathway. Coordinates are the frame of heart.js. Pure functions, no DOM.
import { ATLAS_CONDUCTION as C } from '../ecg/ecg-atlas-conduction.js';
import { ATLAS_CONDUCTION_EXTRAS } from '../eps/conduction-atlas-extras.js';
import { NEVER, RINGS, atrialSpread, atrialTissue, ringPoint3d } from './atrial-heart-model.js';
import { cycleStarts, reentryCycles } from './av-reentry-model.js';
import { spreadFrom, tissueCells } from './tissue-spread.js';

const VENTRICLE_MS_PER_UNIT = 45; // a beat over the His-Purkinje system fills the ventricles in about 80 ms
/** Atlas parts that make the ventricular muscle. */
export const VENTRICLES = Object.freeze(['lv', 'rv', 'lv-papillary', 'rv-papillary']);
const LEAD_MS = 2; // a wave takes over the clock of its wall this long before its first vertex
/**
 * Glow of a wall as its wave passes, for waveMaterial: ages in ms at which the front starts and ends
 * its turn from yellow to red, and at which the red starts and ends its fade. A wave repeats every
 * cycle, so the fade must end before the clock of its wall goes back: the shortest cycle is 288 ms
 * and its ventricular wave takes about 150 ms.
 */
export const GLOW = Object.freeze({ atria: [2, 12, 18, 66], ventricles: [5, 29, 46, 130] });
/**
 * Clock of a wave that repeats every cycle: the time to compare with the arrival times of its map.
 * @param {number} phase ms into the cycle
 * @param {number} first earliest arrival of the map
 */
export const beatClock = (phase, first, cycle) => first - LEAD_MS + ((((phase - first + LEAD_MS) % cycle) + cycle) % cycle);

/** Point beside an annulus: at a clock angle, `down` toward the ventricle (negative: toward the atrium). */
const beside = (ring, degrees, down) => ringPoint3d(ring, degrees).map((x, k) => x + down * ring.normal[k]);
/**
 * Where a pathway or the conduction system meets the muscle: [wall, point]. The Kent bundle crosses
 * the lateral mitral annulus, the Mahaim fibre leaves the lateral tricuspid annulus; the Purkinje
 * exits are the ends of the measured bundle branches. Each point is moved to the nearest vertex of its wall.
 */
export const SITES = Object.freeze({
  sinus: ['ra', C.sa], septalA: ['ra', C.avn], mahaimA: ['ra', beside(RINGS.tricuspid, 270, -0.1)],
  kentA: ['la', beside(RINGS.mitral, 90, -0.12)], kentV: ['lv', beside(RINGS.mitral, 90, 0.16)],
  septumLeft: ['lv', C.lbb.at(-1)], lvApex: ['lv', C.laf.at(-1)], lvLateral: ['lv', C.lpf.at(-1)],
  septumRight: ['rv', C.rbb[2]], rvApex: ['rv', C.rbb.at(-1)], rvFree: ['rv', [-0.4, -0.56, 1.32]]
});
/** Atrial ends of the two inputs of the AV node: the fast pathway comes from above, the slow one from the coronary sinus ostium. */
const NODE_INPUTS = { fast: [[-0.8, 0.62, 0.02]], slow: [[-0.73, -0.39, -0.29], [-0.72, -0.05, -0.12]] };

const vertex = (position, i) => [position[3 * i], position[3 * i + 1], position[3 * i + 2]];
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function nearestVertex(position, p) {
  let best = Infinity, at = -1;
  for (let i = 0; i < position.length / 3; i++) {
    const d = (position[3 * i] - p[0]) ** 2 + (position[3 * i + 1] - p[1]) ** 2 + (position[3 * i + 2] - p[2]) ** 2;
    if (d < best) { best = d; at = i; }
  }
  return at;
}

/** Lines the impulses run along, each a list of polylines; the ends that touch muscle are the snapped sites. */
function conductionPaths(sites, onWall) {
  const kentOut = ringPoint3d(RINGS.mitral, 90, RINGS.mitral.radius + 0.2), apex = sites.rvApex.at, from = sites.mahaimA.at, centre = ATLAS_CONDUCTION_EXTRAS.rvCentre;
  // The Mahaim fibre runs on the right ventricular free wall: points of the chord, pushed away from the cavity.
  const onFreeWall = Array.from({ length: 7 }, (_, k) => {
    const s = (k + 1) / 8, chord = from.map((x, a) => x + (apex[a] - x) * s), out = chord.map((x, a) => x - centre[a]), size = Math.hypot(...out);
    return onWall('rv', chord.map((x, a) => x + (0.6 * out[a]) / size));
  });
  const fibre = onFreeWall.reduce((line, p) => (gap(p, line.at(-1)) > 0.05 && gap(p, apex) > 0.05 ? [...line, p] : line), [from]);
  return {
    his: [C.his], rbb: [C.rbb.slice(1)], lbb: [[...C.lbb.slice(1), ...C.laf.slice(2)], [C.lbb.at(-1), ...C.lpf.slice(2)]],
    fast: [[...NODE_INPUTS.fast.map(p => onWall('ra', p)), C.avn]], slow: [[...NODE_INPUTS.slow.map(p => onWall('ra', p)), C.avn]],
    kent: [[sites.kentA.at, kentOut, sites.kentV.at]], mahaim: [[...fibre, apex]]
  };
}

/**
 * The walls of the atlas for reentryCycles, with the snapped sites and the lines of the conduction system.
 * @param {{ ra: Mesh, la: Mesh, ventricles: (Mesh & { id: string })[] }} meshes Mesh = { position, index }; the ventricles are the parts in VENTRICLES
 */
export function reentryWalls({ ra, la, ventricles }) {
  const atria = atrialTissue({ ra, la }), cells = tissueCells(ventricles);
  // A site of the atria is kept by the name of its atrium, a site of the ventricles by the place of its mesh in the list.
  const partOf = wall => (wall === 'ra' || wall === 'la' ? wall : ventricles.findIndex(mesh => mesh.id === wall));
  const meshOf = wall => ({ ra, la })[wall] ?? ventricles[partOf(wall)];
  const snapped = (wall, p) => {
    const mesh = meshOf(wall);
    if (!mesh) throw new Error(`The atlas has no wall named ${wall}`);
    const i = nearestVertex(mesh.position, p);
    return { vertex: i, at: vertex(mesh.position, i) };
  };
  const onWall = (wall, p) => snapped(wall, p).at;
  const sites = Object.fromEntries(Object.entries(SITES).map(([id, [wall, p]]) => [id, { wall, part: partOf(wall), ...snapped(wall, p) }]));
  const fromSite = new Map();
  const atrialWave = site => {
    if (!fromSite.has(site)) fromSite.set(site, atrialSpread(atria, sites[site].wall, sites[site].at));
    return fromSite.get(site);
  };
  const walls = {
    atria(seeds) {
      const times = { ra: new Float32Array(ra.position.length / 3).fill(NEVER), la: new Float32Array(la.position.length / 3).fill(NEVER) };
      for (const { site, t } of seeds) for (const id of ['ra', 'la']) atrialWave(site)[id].forEach((ms, i) => { times[id][i] = Math.min(times[id][i], t + ms); });
      return { times };
    },
    ventricles(seeds) {
      const first = Math.min(...seeds.map(s => s.t));
      const waves = spreadFrom(cells, ventricles, seeds.map(s => ({ at: sites[s.site].at, lead: (s.t - first) / VENTRICLE_MS_PER_UNIT })));
      return {
        times: waves.map(({ way }) => Float32Array.from(way, d => (Number.isFinite(d) ? first + d * VENTRICLE_MS_PER_UNIT : NEVER))),
        pathway: waves.map(({ from }) => Uint8Array.from(from, k => (k >= 0 && seeds[k].source === 'pathway' ? 1 : 0)))
      };
    },
    arrival: (map, site) => map.times[sites[site].part][sites[site].vertex]
  };
  return { sites, paths: conductionPaths(sites, onWall), cycles: reentryCycles(walls), built: new Map() };
}

/**
 * A rhythm on the atlas: one cycle, times in ms from its start, and the starts of its cycles over the
 * window. It has the waves, the ladder and the intervals of reentryRhythm, so the ECG strip can be
 * drawn from it (reentryStrip): the strip then starts its P wave and its QRS as the muscle lights.
 * @returns {{ cycle: number, starts: number[], atrial: { start?: number, wave: string, map: { times: { ra: Float32Array, la: Float32Array } } },
 *   ventricular: { start: number, wave: string, map: { times: Float32Array[], pathway: Uint8Array[] } },
 *   runs: { path: string, t0: number, t1: number, reverse: boolean }[], ladder: unknown[][], intervals: object }}
 */
export function reentryOnAtlas(model, id) {
  if (!model.cycles[id]) throw new Error(`Unknown rhythm: ${id}`);
  if (!model.built.has(id)) {
    const rhythm = model.cycles[id]();
    model.built.set(id, { ...rhythm, starts: cycleStarts(rhythm.cycle) });
  }
  return model.built.get(id);
}
