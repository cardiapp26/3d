// AV junction and accessory pathways on the heart section of av-concealment-art.js: the walls as an
// activation mesh, the pathways as timed runs. Each cycle closes on itself: the wave times in the
// walls come from the mesh, and the AV node (or the accessory node) takes the time that is left.
import { HEART_SECTION } from './av-concealment-art.js';
import { buildMesh, nearestCell, pathPoints, spread } from './activation-mesh.js';
import { WINDOW_MS, waves } from './rhythm-ecg.js';

const { ATRIA, VENTRICLES, RA, LA, RV, LV, OPENINGS } = HEART_SECTION;
export const WALLS = buildMesh({
  radius: 3.5,
  regions: [
    { id: 'atria', outline: pathPoints(ATRIA), holes: [RA, LA].map(d => pathPoints(d)) },
    { id: 'ventricles', outline: pathPoints(VENTRICLES), holes: [RV, LV, ...OPENINGS].map(d => pathPoints(d)) }
  ]
});
const ATRIAL_SPEED = 2.4, MUSCLE_SPEED = 0.95; // units per ms; the Purkinje system is a set of early seeds
const HV = 35, KENT_MS = 18, FIBRE_MS = 34;

/** Points of the walls where a pathway or the conduction system meets the muscle. */
const SITES = Object.freeze({
  sinus: [100, 88, 'atria'], septalA: [168, 132, 'atria'], kentA: [268, 137, 'atria'], mahaimA: [84, 136, 'atria'],
  kentV: [270, 160, 'ventricles'], rvApex: [188, 236, 'ventricles'], rvFree: [103, 176, 'ventricles'],
  septumLeft: [194, 182, 'ventricles'], septumRight: [170, 180, 'ventricles'], lvApex: [226, 246, 'ventricles'], lvLateral: [258, 184, 'ventricles']
});
/** Endocardial breakthrough of the Purkinje system, ms after the start of the QRS. */
const PURKINJE = Object.freeze({ septumLeft: 0, septumRight: 8, rvApex: 10, lvApex: 12, lvLateral: 16, rvFree: 20 });

/** A seed starts a wave at a site, `t` ms into the cycle; source 'pathway' marks muscle fired over an accessory pathway. */
const seed = (site, t, source = null) => ({ site, t, source });
const purkinje = (t, sites = Object.keys(PURKINJE)) => sites.map(site => seed(site, t + PURKINJE[site]));
const run = (path, t0, t1, reverse = false) => ({ path, t0, t1, reverse });
/** His-Purkinje runs of a normal ventricular beat that leaves the His bundle at t. */
const downHis = t => [run('his', t - 6, t + 6), run('rbb', t + 6, t + HV + 10), run('lbb', t + 6, t + HV + 10)];

/**
 * The rhythms on a set of walls. The walls spread a wave from seeds and tell when it reaches a site:
 * the heart section below and the 3D atlas (av-reentry-heart-model.js) each give their own, so each
 * closes its cycles with its own wall times.
 * @param {{ atria: (seeds: object[]) => object, ventricles: (seeds: object[]) => object, arrival: (map: object, site: string) => number }} walls
 * @returns {Readonly<Record<string, () => object>>} one builder for each rhythm
 */
export function reentryCycles({ atria, ventricles, arrival }) {
  const sinusAtria = atria([seed('sinus', 0)]);

  function sinusRhythm({ nodeMs, extraSeeds = () => [], extraRuns = [], id, qrs }) {
    const nodeIn = arrival(sinusAtria, 'septalA'), his = nodeIn + nodeMs, down = his + HV;
    const extra = extraSeeds(), start = Math.min(down, ...extra.map(s => s.t));
    const ventricular = ventricles([...purkinje(down), ...extra]);
    return {
      id, cycle: 960, atrial: { t: 0, map: sinusAtria, wave: 'sinus' }, ventricular: { t: 0, map: ventricular, start, wave: qrs },
      runs: [run('fast', nodeIn, his), ...downHis(his), ...extraRuns], ladder: [['node', nodeIn, down, 'down']], intervals: { nodeMs, his }
    };
  }

  function wpw() {
    const at = arrival(sinusAtria, 'kentA'), delta = at + KENT_MS;
    const rhythm = sinusRhythm({ id: 'wpw', nodeMs: 78, qrs: 'fusion', extraSeeds: () => [seed('kentV', delta, 'pathway')], extraRuns: [run('kent', at, delta)] });
    return { ...rhythm, ladder: [...rhythm.ladder, ['pathway', at, delta, 'down']], delta: [delta, rhythm.intervals.his + HV] };
  }

  function mahaimSinus() {
    const at = arrival(sinusAtria, 'mahaimA'), nodeMs = 112, apex = at + nodeMs + FIBRE_MS;
    const rhythm = sinusRhythm({ id: 'mahaim-sinus', nodeMs: 78, qrs: 'mahaimSinus', extraSeeds: () => [seed('rvApex', apex, 'pathway')], extraRuns: [run('mahaim', at, apex)] });
    return { ...rhythm, ladder: [...rhythm.ladder, ['pathway', at, apex, 'down']] };
  }

  function orthodromic() {
    const cycle = 320, map = ventricles(purkinje(0)), up = arrival(map, 'kentV'), back = up + 44;
    const retro = atria([seed('kentA', back)]), nodeIn = arrival(retro, 'septalA'), his = cycle - HV;
    return {
      id: 'orthodromic', cycle, atrial: { t: 0, map: retro, start: back, wave: 'leftLateral' }, ventricular: { t: 0, map, start: 0, wave: 'narrow' },
      runs: [run('kent', up, back, true), run('fast', nodeIn, his), ...downHis(his)],
      ladder: [['node', nodeIn, cycle, 'down'], ['pathway', up, back, 'up']], intervals: { nodeMs: his - nodeIn, rp: back }
    };
  }

  /** Ventricles activated from a pathway; the other side follows over the bundle branches, entered at `entry`. */
  function preexcited(first, entry, far) {
    const muscle = ventricles([seed(first, 0, 'pathway')]), into = arrival(muscle, entry);
    return { into, map: ventricles([seed(first, 0, 'pathway'), ...far.map(([site, ms]) => seed(site, into + ms, 'pathway'))]) };
  }
  function antidromic() {
    const cycle = 288, { into, map } = preexcited('kentV', 'lvLateral', [['lvApex', 14], ['septumLeft', 18], ['rvApex', 52], ['rvFree', 62]]);
    const his = into + 80, fromSeptum = atria([seed('septalA', 0)]), across = arrival(fromSeptum, 'kentA');
    const nodeOut = cycle - KENT_MS - across, retro = atria([seed('septalA', nodeOut)]);
    return {
      id: 'antidromic', cycle, atrial: { t: 0, map: retro, start: nodeOut, wave: 'septal' }, ventricular: { t: 0, map, start: 0, wave: 'kentFull' },
      runs: [run('kent', cycle - KENT_MS, cycle), run('lbb', into + 10, his - 6, true), run('his', his - 6, his + 6, true), run('fast', his, nodeOut, true)],
      ladder: [['pathway', cycle - KENT_MS, cycle, 'down'], ['node', his - 10, nodeOut, 'up']], intervals: { nodeMs: nodeOut - his, rp: nodeOut }
    };
  }
  function mahaimTachycardia() {
    const cycle = 360, { into, map } = preexcited('rvApex', 'rvApex', [['rvFree', 24], ['septumRight', 28]]);
    const his = into + 44, nodeOut = his + 80, retro = atria([seed('septalA', nodeOut)]), at = arrival(retro, 'mahaimA');
    return {
      id: 'mahaim', cycle, atrial: { t: 0, map: retro, start: nodeOut, wave: 'septal' }, ventricular: { t: 0, map, start: 0, wave: 'mahaimFull' },
      runs: [run('mahaim', at, cycle), run('rbb', into, his - 6, true), run('his', his - 6, his + 6, true), run('fast', his, nodeOut, true)],
      ladder: [['pathway', at, cycle, 'down'], ['node', his - 10, nodeOut, 'up']], intervals: { nodeMs: cycle - FIBRE_MS - at, rp: nodeOut }
    };
  }
  function avnrt({ id, up, upMs, down, wave }) {
    const cycle = 360, map = ventricles(purkinje(0)), his = -HV, out = his + upMs, retro = atria([seed('septalA', out)]);
    return {
      id, cycle, atrial: { t: 0, map: retro, start: out, wave }, ventricular: { t: 0, map, start: 0, wave: 'narrow' },
      runs: [run(up, his, out, true), run(down, out + 6, his + cycle), ...downHis(his)],
      ladder: [[up, his, out, 'up'], [down, out + 6, cycle, 'down']], intervals: { nodeMs: cycle - upMs, rp: out }
    };
  }

  return Object.freeze({
    normal: () => sinusRhythm({ id: 'normal', nodeMs: 78, qrs: 'narrow' }),
    wpw, 'mahaim-sinus': mahaimSinus, orthodromic, antidromic, mahaim: mahaimTachycardia,
    avnrt: () => avnrt({ id: 'avnrt', up: 'fast', upMs: 48, down: 'slow', wave: 'septal' }),
    'avnrt-atypical': () => avnrt({ id: 'avnrt-atypical', up: 'slow', upMs: 245, down: 'fast', wave: 'septal' })
  });
}

// ---- The heart section ----
const cellOf = Object.fromEntries(Object.entries(SITES).map(([id, at]) => [id, nearestCell(WALLS, ...at)]));
const onSection = seeds => seeds.map(s => ({ ...s, cell: cellOf[s.site] }));
const BUILD = reentryCycles({
  atria: seeds => spread(WALLS, onSection(seeds), { speed: ATRIAL_SPEED, region: 'atria' }),
  ventricles: seeds => spread(WALLS, onSection(seeds), { speed: MUSCLE_SPEED, region: 'ventricles' }),
  arrival: (map, site) => map.times[cellOf[site]]
});
const lastTime = map => Math.max(...map.times.filter(Number.isFinite));

/** Time into the running cycle (ms) at a time of the window. */
export const cyclePhase = ({ starts, cycle }, now) => (((now - starts[0]) % cycle) + cycle) % cycle;
/**
 * Where the impulse is on a path, `phase` ms into a cycle. A run can start before its cycle does
 * (the AV node before the QRS), so the neighbouring cycles count too.
 * @param {{ t0: number, t1: number, reverse: boolean }[]} runs the runs of one path
 * @returns {{ at: number, reverse: boolean } | null} at: 0 to 1 along the path
 */
export function runHead(runs, phase, cycle) {
  for (const { t0, t1, reverse } of runs) for (const turn of [1, 0, -1]) {
    const f = (phase + turn * cycle - t0) / (t1 - t0);
    if (f >= 0 && f <= 1) return { at: reverse ? 1 - f : f, reverse };
  }
  return null;
}
export const REENTRY_IDS = Object.freeze(Object.keys(BUILD));
const OFFSET = 60; // the first QRS or P wave starts a little after the edge of the paper
/** Starts of the cycles of a rhythm over the window of the strip (ms). */
export const cycleStarts = cycle => Array.from({ length: WINDOW_MS / cycle }, (_, i) => OFFSET + i * cycle);
const built = new Map();
/** A rhythm with its beats laid out over the window (t of each cycle start in `starts`). */
export function reentryRhythm(id) {
  if (!BUILD[id]) throw new Error(`Unknown rhythm: ${id}`);
  if (!built.has(id)) {
    const rhythm = BUILD[id]();
    const starts = cycleStarts(rhythm.cycle);
    const cells = rhythm.ventricular.map.sources.filter((_, i) => WALLS.cells[i].region === 'ventricles');
    built.set(id, {
      ...rhythm, starts,
      beats: starts.flatMap(t => [{ t, map: rhythm.atrial.map }, { t, map: rhythm.ventricular.map }]),
      qrsMs: lastTime(rhythm.ventricular.map) - rhythm.ventricular.start,
      pathwayShare: cells.filter(source => source === 'pathway').length / cells.length
    });
  }
  return built.get(id);
}

// ---- Surface ECG: waves from the start of the P wave or of the QRS, [[centre ms, sigma ms, mV]] ----
export const REENTRY_LEADS = Object.freeze(['I', 'II', 'V1']);
const P = {
  sinus: { I: [[50, 19, 0.1]], II: [[50, 19, 0.16]], V1: [[32, 12, 0.08], [74, 14, -0.07]] },
  // Retrograde: from the septum (AVNRT, antidromic) and from a left lateral pathway (orthodromic AVRT).
  septal: { I: [[52, 14, 0.01]], II: [[60, 13, -0.17]], V1: [[62, 12, 0.14]] },
  leftLateral: { I: [[48, 16, -0.11]], II: [[50, 16, -0.07]], V1: [[52, 16, 0.13]] }
};
const QRS = {
  narrow: { I: [[12, 5, -0.05], [38, 9, 0.42], [225, 34, 0.07]], II: [[12, 5, -0.05], [40, 9, 0.48], [60, 6, -0.05], [225, 34, 0.09]], V1: [[24, 7, 0.12], [48, 10, -0.36], [225, 34, 0.03]] },
  fusion: { I: [[30, 13, -0.07], [54, 9, -0.03], [84, 12, 0.38], [262, 40, 0.04]], II: [[24, 13, 0.09], [50, 15, 0.17], [82, 12, 0.46], [262, 40, -0.05]], V1: [[24, 13, 0.09], [50, 15, 0.16], [80, 13, 0.36], [262, 40, -0.07]] },
  mahaimSinus: { I: [[36, 10, 0.44], [225, 34, 0.07]], II: [[36, 10, 0.4], [58, 7, -0.1], [225, 34, 0.08]], V1: [[22, 6, 0.06], [48, 12, -0.38], [225, 34, 0.04]] },
  kentFull: { I: [[70, 25, -0.38], [215, 32, 0.12]], II: [[28, 14, 0.12], [74, 24, 0.42], [215, 32, -0.13]], V1: [[24, 14, 0.12], [72, 26, 0.44], [215, 32, -0.13]] },
  mahaimFull: { I: [[44, 17, 0.3], [90, 20, 0.36], [235, 34, -0.12]], II: [[26, 11, 0.14], [84, 23, -0.24], [235, 34, 0.08]], V1: [[18, 7, 0.06], [82, 25, -0.36], [235, 34, 0.12]] }
};
export function reentryLead(rhythm, lead) {
  const pStart = rhythm.atrial.start ?? 0, starts = [-WINDOW_MS, 0, WINDOW_MS].flatMap(w => rhythm.starts.map(t => t + w));
  return t => starts.reduce((sum, s) => sum + waves(t - s - pStart, P[rhythm.atrial.wave][lead]) + waves(t - s - rhythm.ventricular.start, QRS[rhythm.ventricular.wave][lead]), 0);
}
