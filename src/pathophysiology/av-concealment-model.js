// Didactic AV node model: why the ventricular rate falls when atrial flutter turns into AF.
// One refractory clock with a partial-penetration window. An impulse that reaches the node
//  - after recovery is conducted and starts a new refractory period,
//  - late in the refractory period enters the node, dies there and re-extends refractoriness
//    (concealed conduction),
//  - earlier than that stops at the entrance and leaves the clock alone.
// Values are chosen for teaching, not fitted to patient data.

export const AV_NODE = Object.freeze({ erp: 280, window: 75, extension: 220, delay: 150 });
export const STRIP_MS = 8000;
export const SWITCH_MS = 4000;
const FLUTTER_CYCLE = 200, SLOWED_FLUTTER_CYCLE = 300;
const AF_CYCLES = [90, 170];

function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/** Regular atrial activations in [from, to). */
export function regularTimes(from, to, cycle) {
  const out = [];
  for (let t = from; t < to; t += cycle) out.push(t);
  return out;
}

/** Irregular AF activations in [from, to): cycle lengths drawn evenly from a range. */
export function fibrillationTimes(from, to, { cycles = AF_CYCLES, seed = 1 } = {}) {
  const random = rng(seed), out = [];
  for (let t = from; t < to; t += cycles[0] + random() * (cycles[1] - cycles[0])) out.push(Math.round(t));
  return out;
}

/** Pass atrial activations through the node; outcome is conducted | concealed | blocked. */
export function conductThroughNode(times, { concealment = true, node = AV_NODE } = {}) {
  let readyAt = -Infinity;
  return times.map(t => {
    const early = readyAt - t;
    let outcome = 'blocked', depth = 0.08;
    if (early <= 0) {
      outcome = 'conducted';
      depth = 1;
      readyAt = t + node.erp;
    } else if (concealment && early <= node.window) {
      outcome = 'concealed';
      depth = 0.35 + 0.4 * (1 - early / node.window);
      readyAt = Math.max(readyAt, t + node.extension);
    }
    return { t, outcome, depth, readyAt };
  });
}

/** Mean ventricular rate (beats/min) between the first and last conducted impulse of a window. */
export function ventricularRate(impulses, from = -Infinity, to = Infinity) {
  const beats = impulses.filter(x => x.outcome === 'conducted' && x.t >= from && x.t < to);
  if (beats.length < 2) return 0;
  return 60000 * (beats.length - 1) / (beats.at(-1).t - beats[0].t);
}

export const atrialRate = times => 60000 * (times.length - 1) / (times.at(-1) - times[0]);

const SCENARIOS = {
  af: { after: 'af', concealment: true },
  noConcealment: { after: 'af', concealment: false },
  slowFlutter: { after: 'flutter', concealment: true }
};
export const SCENARIO_IDS = Object.keys(SCENARIOS);
const DISPLAY_SEED = 53; // a strip whose AF half sits near the long-run mean of the model

/** Eight-second strip: flutter for four seconds, then the scenario's second rhythm. */
export function buildStrip(id) {
  const { after, concealment } = SCENARIOS[id];
  const first = regularTimes(0, SWITCH_MS, FLUTTER_CYCLE);
  const second = after === 'af'
    ? fibrillationTimes(SWITCH_MS, STRIP_MS, { seed: DISPLAY_SEED })
    : regularTimes(SWITCH_MS, STRIP_MS, SLOWED_FLUTTER_CYCLE);
  const impulses = conductThroughNode([...first, ...second], { concealment });
  const measure = (times, from, to) => ({
    atrial: atrialRate(times),
    ventricular: ventricularRate(impulses, from, to),
    concealed: impulses.filter(x => x.outcome === 'concealed' && x.t >= from && x.t < to).length
  });
  return {
    id, after, impulses,
    beats: impulses.filter(x => x.outcome === 'conducted').map(x => x.t + AV_NODE.delay),
    before: measure(first, 0, SWITCH_MS),
    later: measure(second, SWITCH_MS, STRIP_MS)
  };
}
