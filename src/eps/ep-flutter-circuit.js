/*
 * Typical (counterclockwise, cavotricuspid isthmus dependent) flutter circuit of the live EP
 * laboratory, seen in LAO en face on the tricuspid annulus: where the wavefront is at a given
 * time, which limb of the circuit it is in, and lead II split into those limbs. Pure functions
 * on the live model's events (ep-live-model.js). The phase is read from the His A of each
 * flutter cycle, so the drawing stays in step with the electrograms.
 *
 * Teaching geometry: the front ascends the septum from beyond the CS ostium, crosses anterior to
 * the SVC, descends the lateral wall and returns through the isthmus, where conduction is
 * slowest (Shah 1997). The lead II F wave follows: the descending limb with the septum and the
 * proximal-to-distal CS (Lesh 2000), the nadir as the free wall starts its craniocaudal
 * activation, the positive part with the lateral wall (Sasaki 2013) and the plateau with the
 * isthmus.
 *
 * Angles are LAO clock degrees: 0 at 12 o'clock, clockwise positive (septum on the right,
 * lateral wall on the left). A counterclockwise front runs through decreasing angles.
 */
import { ORIGINS } from './ep-live-substrates.js';
import { SITE_CHANNEL } from './ep-live-model.js';
import { channelEvents, waveValue } from './ep-waveform.js';
import { egmSample } from './ep-egm.js';

/** Limbs of the circuit in the order the front runs them (from: entry angle, to: exit; slow: time weight per degree). */
export const CIRCUIT_SEGMENTS = Object.freeze([
  Object.freeze({ id: 'septum', from: 165, to: 45, slow: 1 }),
  Object.freeze({ id: 'roof', from: 45, to: -30, slow: 1 }),
  Object.freeze({ id: 'lateral', from: -30, to: -150, slow: 1 }),
  Object.freeze({ id: 'cti', from: -150, to: -195, slow: 2 })
]);
const HIS_ANGLE = 45;                       // the His bundle region, where the septal limb ends
const DEFAULT_TCL = 240;
const ATRIAL = ['hra', 'his-p', 'his-d', 'cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12', 'abl-d'];
const CLUSTER_MS = 120;                     // A electrograms of one activation lie within this span
const RECENT_MS = 600;                      // an activation older than this is not reported

export const normAngle = (deg) => ((deg % 360) + 360) % 360;

const knotCache = new Map();
/** Time course of one cycle from the His A (tau 0): each limb's start and end time and angle. */
function knots(tcl) {
  if (knotCache.has(tcl)) return knotCache.get(tcl);
  const order = ['roof', 'lateral', 'cti', 'septum'].map((id) => CIRCUIT_SEGMENTS.find((s) => s.id === id));
  const weight = order.reduce((sum, s) => sum + (s.from - s.to) * s.slow, 0);
  let t = 0, a = HIS_ANGLE;
  const list = order.map((s) => {
    const arc = s.from - s.to, dur = ((arc * s.slow) / weight) * tcl;
    const k = Object.freeze({ id: s.id, t0: t, t1: t + dur, a0: a, a1: a - arc });
    t += dur; a -= arc;
    return k;
  });
  knotCache.set(tcl, list);
  return list;
}

/**
 * Front position tau ms after the His A of its cycle: { angle (0-360), segment }. A clockwise
 * (reverse typical) circuit runs the same path backwards: its front is where the
 * counterclockwise one was tau ms before the His.
 */
export function circuitAngle(tau, tcl = DEFAULT_TCL, dir = 'ccw') {
  if (dir === 'cw') return ccwAngle(-tau, tcl);
  return ccwAngle(tau, tcl);
}
function ccwAngle(tau, tcl) {
  const list = knots(tcl);
  const ph = ((tau % tcl) + tcl) % tcl;
  const k = list.find((x) => ph < x.t1) || list[list.length - 1];
  return { angle: normAngle(k.a0 + ((k.a1 - k.a0) * (ph - k.t0)) / (k.t1 - k.t0)), segment: k.id };
}

// Schematic lead II F wave of the teaching animation (mV-free, -1..1), at each limb boundary in
// time order from the His: the descending limb with the septum, the nadir as the lateral wall
// starts, the positive part with the lateral wall and the plateau with the isthmus.
const F_KNOTS = Object.freeze({ roof: [-0.85, -1], lateral: [-1, 0.35], cti: [0.35, 0.1], septum: [0.1, -0.85] });
/**
 * Schematic lead II F wave tau ms after the His A: counterclockwise gives the negative sawtooth of
 * typical flutter; clockwise runs the circuit backwards and gives broad positive F waves.
 */
export function schematicFWave(tau, tcl = DEFAULT_TCL, dir = 'ccw') {
  if (dir === 'cw') return -0.8 * schematicFWave(-tau, tcl, 'ccw');
  const ph = ((tau % tcl) + tcl) % tcl;
  const k = knots(tcl).find((x) => ph < x.t1) || knots(tcl).at(-1);
  const [v0, v1] = F_KNOTS[k.id];
  const f = (ph - k.t0) / (k.t1 - k.t0);
  return v0 + (v1 - v0) * (1 - Math.cos(Math.PI * f)) / 2;
}

/** Angular speed of each limb (degrees per ms) at a cycle length. */
export function segmentSpeeds(tcl = DEFAULT_TCL) {
  return Object.fromEntries(knots(tcl).map((k) => [k.id, (k.a0 - k.a1) / (k.t1 - k.t0)]));
}

/** Circuit phase of a channel: its flutter A time from the His A. */
const FL = ORIGINS.flutter;
const phaseOf = (ch) => FL[ch] - FL['his-d'];
/** Where the catheters sit on the drawing: where the front is when their flutter A is recorded. */
export const CIRCUIT_SITES = Object.freeze({
  his: HIS_ANGLE,
  hra: Math.round(circuitAngle(phaseOf('hra')).angle),
  csOs: Math.round(circuitAngle(phaseOf('cs-910')).angle),
  cti: Math.round(circuitAngle(phaseOf('abl-d')).angle)
});

// Per event table (the live panel builds a new one per frame; the trace samples it many times).
const memo = new WeakMap();
const cached = (events, key, fn) => {
  if (!events || typeof events !== 'object') return fn();
  let m = memo.get(events);
  if (!m) { m = {}; memo.set(events, m); }
  if (!(key in m)) m[key] = fn();
  return m[key];
};

/** His A times of the flutter cycles in the events, in order. */
export function flutterAnchors(events) {
  return cached(events, 'anchors', () => (events?.['his-d'] || []).filter((e) => e.type === 'A' && e.origin === 'flutter').map((e) => e.t).sort((a, b) => a - b));
}

/** Cycle length from the latest His anchors (null with fewer than two in the flutter range). */
function cycleOf(anchors) {
  const diffs = anchors.slice(1).map((t, i) => t - anchors[i]).filter((d) => d >= 150 && d <= 400);
  return diffs.length ? diffs[diffs.length - 1] : null;
}

/** Times of atrial activations that did not come from the circuit (paced capture, sinus, any other origin). */
function foreignTimes(events) {
  return ATRIAL.flatMap((ch) => (events?.[ch] || []).filter((e) => e.type === 'A' && e.origin && e.origin !== 'flutter').map((e) => e.t));
}

/** The flutter runs round the tricuspid annulus (typical or reverse typical), not a left atrial circuit (flutter.dir 'perimitral'). */
export const isRingCircuit = (dir) => (dir ?? 'ccw') === 'ccw' || dir === 'cw';

/**
 * Clock of the circuit over an event table: a function of time giving the front ({ angle,
 * segment, tau, tcl, his }), or null when no flutter cycle holds that time (before the first
 * cycle, after the last one, or once another activation took over the atrium).
 * @param {Record<string, object[]>} events live model events (absolute times)
 * @param {{ tcl?: number|null }} [opts] cycle length when the events hold a single cycle
 */
export function circuitClock(events, { tcl = null, dir = 'ccw' } = {}) {
  if (!isRingCircuit(dir)) return () => null;   // a left atrial flutter does not run round this ring
  const anchors = flutterAnchors(events);
  const cl = cycleOf(anchors) ?? tcl;
  const foreign = foreignTimes(events);
  return (t) => {
    if (!cl || !anchors.length) return null;
    let his = null;
    for (const a of anchors) { if (a <= t) his = a; else break; }
    if (his == null || t - his >= cl) return null;
    if (foreign.some((f) => f > his && f <= t)) return null;
    const tau = t - his;
    return { ...circuitAngle(tau, cl, dir), tau, tcl: cl, his, dir };
  };
}

/** The circuit at one time (see circuitClock). */
export const circuitAt = (events, t, opts) => circuitClock(events, opts)(t);

/** Drawing spot of an activation origin: circuit, sinus, hra, cs, cti, septal, left, af or other. */
export function originSpot(origin) {
  if (origin === 'flutter') return 'circuit';
  if (origin === 'cti') return 'cti';
  if (origin === 'sinus' || origin === 'hra' || origin === 'af') return origin;
  if (String(origin).startsWith('cs')) return 'cs';
  if (['avn-fast', 'avn-slow', 'ap-ps', 'his'].includes(origin)) return 'septal';
  if (origin === 'ap-left' || origin === 'la-focus') return 'left';
  return 'other';
}

/** The latest atrial activation at or before t: { origin, spot, t (its earliest A) }, or null. */
export function lastActivation(events, t) {
  const all = ATRIAL.flatMap((ch) => (events?.[ch] || []).filter((e) => e.type === 'A' && e.origin && e.t <= t));
  if (!all.length) return null;
  const latest = all.reduce((m, e) => (e.t > m.t ? e : m));
  if (t - latest.t > RECENT_MS) return null;
  const start = Math.min(...all.filter((e) => e.origin === latest.origin && latest.t - e.t <= CLUSTER_MS).map((e) => e.t));
  return { origin: latest.origin, spot: originSpot(latest.origin), t: start };
}

/**
 * Lead II from `from` to `to` in n samples: the full lead, its F wave component alone and the
 * circuit limb at each sample (null outside a flutter cycle).
 */
export function leadIiTrace(events, from, to, n = 160, opts = {}) {
  const clock = circuitClock(events, opts);
  const paced = opts.ppiExtra ? (t) => entrainmentAt(events, t, opts)?.fronts.filter((f) => f.kind !== 'anti').at(-1)?.segment ?? null : () => null;
  const fOnly = channelEvents({ events: { 'ecg-ii': (events?.['ecg-ii'] || []).filter((e) => e.type === 'F') } }, 'ecg-ii');
  const rec = { events: events || {}, t0: 0 };
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = from + ((to - from) * i) / n;
    const f = fOnly.reduce((v, e) => v + waveValue(t, e, 'ecg-ii'), 0);
    out.push({ t, full: egmSample(rec, 'ecg-ii', t), f, segment: clock(t)?.segment ?? paced(t) });
  }
  return out;
}

// ---- Entrainment on the ring ----
const IN_CIRCUIT = new Set(['hra', 'cs-prox', 'cti']);   // the other CS bipoles lie on the left atrium
const CS_SITES = ['cs-prox', 'cs-78', 'cs-56', 'cs-34', 'cs-dist'];
const CAPTURE_MS = 30;                                    // a paced A this soon after its stimulus
const TRAIN_GAP_MS = 120;                                 // beyond the TCL: a new train
const RESULT_MS = 6000;                                   // the readout stays this long after the return
const COLLISION_MS = 70;                                  // a collision is marked this long
/** Where the paced front joins the circuit: the site itself, or the CS ostium from the left atrium. */
export const entryChannel = (site) => (IN_CIRCUIT.has(site) ? SITE_CHANNEL[site] : 'cs-910');
export const isInCircuitSite = (site) => IN_CIRCUIT.has(site);

/** Return cycle beyond the TCL at a pacing site (mid CS bipoles between the proximal and distal values). */
export function ppiExtraAt(ppiExtra, site) {
  if (!ppiExtra) return null;
  if (ppiExtra[site] != null) return ppiExtra[site];
  const k = CS_SITES.indexOf(site);
  if (k < 0 || ppiExtra['cs-prox'] == null || ppiExtra['cs-dist'] == null) return null;
  return Math.round(ppiExtra['cs-prox'] + ((ppiExtra['cs-dist'] - ppiExtra['cs-prox']) * k) / (CS_SITES.length - 1));
}

// ---- Resetting and fusion (Handbook 3.4, Fig 3.4b-c) ----
/**
 * Refractory period of the circuit tissue behind the front. Teaching value (the handbook gives
 * none): an excitable gap of a third of the 240 ms cycle, short enough for the 170 ms pacing of
 * Tracing 3.4 to capture every beat. The live laboratory's capture rule uses the case's atrial
 * ERP (ep-live-model.js), so its window is narrower than the ring's.
 */
export const CIRCUIT_ERP = 160;
/** Outcomes of a single premature impulse during flutter. */
export const RESET_OUTCOMES = Object.freeze(['refractory', 'reset', 'late']);

/**
 * One premature atrial impulse during flutter, `coupling` ms after the local flutter A at the
 * pacing site; it needs ppiExtra / 2 ms to reach the circuit (and as long to come back).
 * - refractory: the tissue behind the circulating front has not recovered; nothing changes.
 * - reset: it enters the excitable gap; its antidromic limb collides with the circulating front,
 *   the orthodromic one runs the circuit early (Fig 3.4b). The circuit is advanced by
 *   TCL - coupling - ppiExtra and the return cycle at the pacing site is TCL + ppiExtra at every
 *   coupling (a flat curve: the gap is fully excitable in this model).
 * - late: the next circulating front passes the entry first; the two collide outside the circuit,
 *   the circuit goes on, and the front after next is the first to reach the captured site again
 *   (return 2 TCL - coupling; it meets the reset line where the zones join).
 * @returns {{ coupling: number, outcome: string, returnCycle: number|null, advance: number }}
 */
export function resetResponse({ coupling, tcl = DEFAULT_TCL, ppiExtra = 0, erp = CIRCUIT_ERP }) {
  if (coupling < erp) return { coupling, outcome: 'refractory', returnCycle: null, advance: 0 };
  const advance = Math.round(tcl - coupling - ppiExtra);
  if (advance <= 0) return { coupling, outcome: 'late', returnCycle: Math.round(2 * tcl - coupling), advance: 0 };
  return { coupling, outcome: 'reset', returnCycle: Math.round(tcl + ppiExtra), advance };
}

/** Reset curve of a site: resetResponse over couplings from 20 ms inside the refractory period up to the TCL, every `step` ms. */
export function resetCurve({ tcl = DEFAULT_TCL, ppiExtra = 0, erp = CIRCUIT_ERP, step = 5 } = {}) {
  const from = Math.max(step, Math.floor((erp - 20) / step) * step);
  return Array.from({ length: Math.floor((tcl - 1 - from) / step) + 1 }, (_, i) => resetResponse({ coupling: from + i * step, tcl, ppiExtra, erp }));
}

/**
 * Share of the atrium activated by the paced wave during entrainment (0: the flutter's own
 * activation, 1: the purely paced one), Handbook 3.4 criteria 1 and 2. Teaching model: in steady
 * entrainment the paced wave leaves the site (TCL - PCL) + ppiExtra ms before the circuit's wave
 * would come back to it; that lead is largest, TCL - ERP + ppiExtra, when pacing at the
 * refractory period takes the whole excitable gap. The share is the ratio: constant at a constant
 * PCL, growing as the PCL shortens, and larger at the same PCL from a site farther from the
 * circuit (manifest fusion outside the circuit too). From the protected isthmus the paced wave
 * leaves the way the circuit does: 0 (concealed). Null when the PCL cannot entrain.
 */
export function fusionFraction({ tcl = DEFAULT_TCL, pcl, ppiExtra = 0, erp = CIRCUIT_ERP, concealed = false }) {
  if (!Number.isFinite(pcl) || pcl >= tcl || pcl < erp) return null;
  if (concealed) return 0;
  return Math.round(((tcl - pcl + ppiExtra) / (tcl - erp + ppiExtra)) * 100) / 100;
}

/** Atrial channels of one activation in time order (the first A of each channel at or after t0, within the cycle). */
function sequenceAfter(events, t0, origin, tcl) {
  return ATRIAL.map((ch) => [ch, (events?.[ch] || []).find((e) => e.type === 'A' && e.origin === origin && e.t >= t0 && e.t < t0 + tcl)])
    .filter(([, e]) => e).sort((a, b) => a[1].t - b[1].t).map(([ch]) => ch);
}
const FLUTTER_ORDER = ATRIAL.filter((ch) => FL[ch] != null).sort((a, b) => FL[a] - FL[b]);
/** True when the channels follow the flutter's own activation order. */
const isFlutterOrder = (seq) => seq.length > 1 && seq.join() === FLUTTER_ORDER.filter((ch) => seq.includes(ch)).join();

// ---- Entrainment criteria 1-3 (Handbook 3.4, Fig 3.4b-d) ----
const STEP_TOL_MS = 3;            // pacing intervals this close belong to one PCL step
const PAIR_MS = 60;               // a neighbour's A this close tells the direction of a site's activation

/**
 * Pacing during flutter at a constant cycle `pcl` (Handbook 3.4): 'none' at or above the TCL,
 * 'noCapture' inside the refractory period of the circuit tissue, 'interrupt' when the slow zone
 * cannot follow the cycle (its refractory period `slowErp` is longer than the PCL: the paced
 * wave meets the refractory tail of its predecessor there, Fig 3.4d), otherwise 'entrain'.
 * The ring's slow zone recovers as fast as the rest by default (slowErp = erp: no interruption
 * window, as in the live laboratory and the Tracing 3.4 strip); a case gives its own slowErp.
 */
export function pacingOutcome({ pcl, tcl = DEFAULT_TCL, erp = CIRCUIT_ERP, slowErp = erp }) {
  if (!Number.isFinite(pcl) || pcl >= tcl) return 'none';
  if (pcl < erp) return 'noCapture';
  return pcl < slowErp ? 'interrupt' : 'entrain';
}

/** Pacing intervals of a train grouped into steps of one PCL: [{ pcl, beats }] (beats: intervals at that PCL). */
export function pclSteps(stims) {
  return stims.slice(1).reduce((out, s, i) => {
    const pcl = Math.round(s - stims[i]), last = out.at(-1);
    return last && Math.abs(last.pcl - pcl) <= STEP_TOL_MS ? [...out.slice(0, -1), { ...last, beats: last.beats + 1 }] : [...out, { pcl, beats: 1 }];
  }, []);
}

const aTimes = (events, ch) => (events?.[ch] || []).filter((e) => e.type === 'A').map((e) => e.t).sort((a, b) => a - b);
/** 'siteFirst' or 'refFirst': which of the two neighbouring channels fired first; null without a partner within PAIR_MS. */
function orderAt(t, refTimes) {
  const near = refTimes.filter((r) => Math.abs(r - t) <= PAIR_MS);
  if (!near.length) return null;
  const r = near.reduce((m, x) => (Math.abs(x - t) < Math.abs(m - t) ? x : m));
  return r > t ? 'siteFirst' : 'refFirst';
}

/**
 * Entrainment criterion 3 (Handbook 3.4, Fig 3.4d): tachycardia interruption accompanied by
 * block to a recording site, followed by activation of the same site from a different direction.
 * Read from the events: the direction of each activation of `site` is its order against a
 * neighbouring channel `ref`; during the tachycardia it has one order. Block for one beat: two
 * stimuli fall between two activations of the site (one paced cycle without it). The activation
 * after the block must come in the opposite order, and no activation in the tachycardia's order
 * may follow the last stimulus (interrupted). Null when no beat was blocked at the site.
 * @param {Record<string, object[]>} events
 * @param {{ pace: string, site: string, ref: string }} channels pacing, recording and neighbour channels
 * @returns {{ met: boolean, blockedStim: number, tachyOrder: string, before: string, after: string, terminated: boolean, conduction: { before: number, after: number } }|null}
 */
export function localBlockCriterion(events, { pace, site, ref }) {
  const stims = (events?.[pace] || []).filter((e) => e.type === 'S' && !e.far && e.stim !== 'far').map((e) => e.t).sort((a, b) => a - b);
  const R = aTimes(events, site), N = aTimes(events, ref);
  if (stims.length < 2) return null;
  const tachyOrder = orderAt(R.filter((t) => t < stims[0]).at(-1), N);
  if (!tachyOrder) return null;
  for (let i = 0; i + 1 < R.length; i++) {
    const inside = stims.filter((s) => s > R[i] && s <= R[i + 1]);
    if (inside.length !== 2) continue;
    const before = orderAt(R[i], N), after = orderAt(R[i + 1], N);
    const terminated = !R.some((t) => t > stims.at(-1) && orderAt(t, N) === tachyOrder);
    const sBefore = stims.filter((s) => s < R[i]).at(-1);
    return {
      met: before === tachyOrder && after != null && after !== tachyOrder && terminated, blockedStim: inside[0], tachyOrder, before, after, terminated,
      conduction: { before: sBefore == null ? null : Math.round(R[i] - sBefore), after: Math.round(R[i + 1] - inside[1]) }
    };
  }
  return null;
}

/**
 * Which classic entrainment criteria a readout meets (Handbook 3.4). 1: manifest fusion at a
 * constant PCL (at least two intervals of the last step) and the last entrained beat in the
 * tachycardia's sequence (not fused). 2: two PCL steps from the site with a larger fused share at
 * the shorter one (progressive fusion). 3: interruption with block to a site and its activation
 * from another direction (localBlockCriterion). From the protected isthmus the fusion is
 * concealed: criteria 1 and 2 cannot be seen on the surface.
 * @returns {{ met: number[], concealed: boolean }}
 */
export function entrainmentCriteria({ fusion = null, fusionShare = null, steps = [], lastBeat = null, interruption = null } = {}) {
  const manifest = fusion === 'manifest' && fusionShare > 0;
  const fused = steps.filter((s) => s.share > 0);
  const met = [
    manifest && steps.at(-1)?.beats >= 2 && lastBeat?.flutterSequence ? 1 : null,
    manifest && fused.some((a) => fused.some((b) => b.pcl < a.pcl && b.share > a.share)) ? 2 : null,
    interruption?.met ? 3 : null
  ].filter(Boolean);
  return { met, concealed: fusion === 'concealed' };
}

/** Captured atrial stimuli in time order: { site, s }. */
function atrialCaptures(events) {
  return cached(events, 'captures', () => findCaptures(events));
}
function findCaptures(events) {
  const out = [];
  for (const [site, ch] of Object.entries(SITE_CHANNEL)) {
    if (site === 'rv') continue;
    const list = events?.[ch] || [];
    for (const st of list.filter((e) => e.type === 'S' && !e.far && e.stim !== 'far')) {
      if (list.some((e) => e.type === 'A' && e.origin === site && e.t >= st.t && e.t - st.t <= CAPTURE_MS)) out.push({ site, s: st.t });
    }
  }
  return out.sort((a, b) => a.s - b.s);
}

const mod = (x, m) => ((x % m) + m) % m;

/**
 * Entrainment of the flutter circuit by atrial pacing, at time t: the paced fronts on the ring
 * (orthodromic: on round the circuit; antidromic: against it until it meets the wave ahead),
 * their collisions, the path from a left atrial site to the CS ostium, and after the return the
 * PPI read at the pacing site. Each capture joins the circuit at
 *   e = s + ppiExtra - (flutter A of the paced channel) + (flutter A of the entry point),
 * so the last orthodromic front comes back to the pacing site TCL + ppiExtra after the stimulus,
 * as the model returns it. Null without a train of captures during flutter.
 * @param {Record<string, object[]>} events live model events (absolute times)
 * @param {number} t
 * @param {{ tcl?: number, ppiExtra?: object|null }} opts ppiExtra: the case's return cycles per site
 */
export function entrainmentAt(events, t, { tcl = DEFAULT_TCL, ppiExtra = null, dir = 'ccw' } = {}) {
  if (!ppiExtra || (dir ?? 'ccw') !== 'ccw') return null;   // drawn for the typical circuit; the maneuver reads PPI for every flutter
  const all = atrialCaptures(events).filter((c) => c.s <= t);
  if (!all.length) return null;
  const site = all[all.length - 1].site;
  const train = [all[all.length - 1]];
  for (let i = all.length - 2; i >= 0 && all[i].site === site && train[0].s - all[i].s <= tcl + TRAIN_GAP_MS; i--) train.unshift(all[i]);
  const anchors = flutterAnchors(events);
  const h0 = anchors.filter((a) => a <= train[0].s).at(-1);
  if (h0 == null || train[0].s - h0 > tcl + TRAIN_GAP_MS) return null;   // not paced during flutter
  const extra = ppiExtraAt(ppiExtra, site);
  if (extra == null) return null;
  const ch = SITE_CHANNEL[site], entry = entryChannel(site);
  const delay = extra - FL[ch] + FL[entry];
  const tauE = phaseOf(entry);
  const caps = train.map((c) => ({ s: c.s, e: c.s + delay }));
  const last = caps[caps.length - 1];
  const hReturn = anchors.find((a) => a > last.s) ?? null;
  const ret = (events?.[ch] || []).find((e) => e.type === 'A' && e.origin === 'flutter' && e.t > last.s);
  if (ret && t - ret.t > RESULT_MS) return null;
  const ppi = ret ? Math.round(ret.t - last.s) : null;
  const ppiTcl = ppi != null ? ppi - tcl : null;
  const verdict = ppiTcl == null ? null : ppiTcl <= 30 ? 'inCircuit' : 'outside';
  // Manifest fusion from every site but the protected isthmus, outside the circuit too (Handbook 3.4).
  const fusion = verdict ? (site === 'cti' ? 'concealed' : 'manifest') : null;
  const pcls = caps.slice(1).map((c, i) => c.s - caps[i].s);
  const pcl = pcls.length ? Math.round(pcls[pcls.length - 1]) : null;
  const fusionShare = pcl == null ? null : fusionFraction({ tcl, pcl, ppiExtra: extra, concealed: site === 'cti' });
  // Criterion 1: the last entrained beat runs round the circuit unopposed; its cycle has the flutter sequence.
  const lastSeq = hReturn != null && t >= hReturn ? sequenceAfter(events, hReturn + phaseOf('cs-910') - 1, 'flutter', tcl) : null;
  const lastBeat = lastSeq ? { sequence: lastSeq, flutterSequence: isFlutterOrder(lastSeq), pacedSequence: sequenceAfter(events, last.s, site, tcl) } : null;
  // PCL steps of the train (a live S1 change) after those of the site's previous train during flutter: criterion 2.
  const share = (pcl) => fusionFraction({ tcl, pcl, ppiExtra: extra, concealed: site === 'cti' });
  const prior = previousTrain(all.slice(0, all.length - train.length), site, anchors, tcl);
  const steps = [...pclSteps(prior.map((c) => c.s)).map((st) => ({ ...st, previous: true })), ...pclSteps(train.map((c) => c.s))].map((st) => ({ ...st, share: share(st.pcl) }));
  const criteria = entrainmentCriteria({ fusion, fusionShare, steps, lastBeat });

  const fronts = [], collisions = [];
  const live = hReturn == null || t < hReturn;
  const front = (kind, phase, age) => fronts.push({ kind, phase, age, ...circuitAngle(phase, tcl) });
  // The wave ahead of the first capture is the flutter front; each later one is the previous orthodromic front.
  const firstMeet = mod(tauE - (caps[0].e - h0), tcl) / 2;
  if (live && t >= caps[0].s && t < caps[0].e + firstMeet) front('flutter', t - h0, Infinity);
  caps.forEach((c, k) => {
    const x = t - c.e;
    const meet = k === 0 ? firstMeet : Math.max(0, (tcl - (c.e - caps[k - 1].e)) / 2);
    const next = caps[k + 1];
    const orthoEnd = next ? next.e - c.e + Math.max(0, (tcl - (next.e - c.e)) / 2) : Infinity;
    if (live && x >= 0 && x < orthoEnd) front('ortho', tauE + x, x);
    if (live && x >= 0 && x < meet) front('anti', tauE - x, x);
    const tc = c.e + meet;
    if (t >= tc && t - tc < COLLISION_MS) collisions.push({ ...circuitAngle(tauE - meet, tcl), age: t - tc });
  });
  const pathCap = !IN_CIRCUIT.has(site) ? caps.find((c) => t >= c.s && t < c.e) : null;
  return {
    site, pcl, captures: caps.length, stimAge: t - caps.filter((c) => c.s <= t).at(-1).s, outside: !IN_CIRCUIT.has(site), entryAngle: circuitAngle(tauE, tcl).angle,
    fronts, collisions, path: pathCap ? (t - pathCap.s) / (pathCap.e - pathCap.s) : null,
    pacing: t - last.s < (pcl ?? tcl) + CAPTURE_MS, returned: hReturn != null && t >= hReturn,
    ppi, ppiTcl, verdict, fusion, fusionShare, lastBeat, steps, criteria
  };
}

/** The site's train just before `earlier` ends, when it was paced during flutter (else empty). */
function previousTrain(earlier, site, anchors, tcl) {
  if (earlier.at(-1)?.site !== site) return [];
  const train = [earlier.at(-1)];
  for (let i = earlier.length - 2; i >= 0 && earlier[i].site === site && train[0].s - earlier[i].s <= tcl + TRAIN_GAP_MS; i--) train.unshift(earlier[i]);
  const h0 = anchors.filter((a) => a <= train[0].s).at(-1);
  return h0 != null && train[0].s - h0 <= tcl + TRAIN_GAP_MS ? train : [];
}

// ---- Isthmus line and the bidirectional block check ----
/** The ablation line across the isthmus (clock degrees), septal to the ABL d catheter. */
export const LESION_ANGLE = 178;
const BLOCK_MS = 100;             // CS ostium to the lateral isthmus (or back) at least this long: block
const SPREAD_SPEED = 1.5;         // degrees per ms of a paced front outside flutter (drawing)
const CHECK_SITES = Object.freeze({ 'cs-prox': { from: 'cs-910', to: 'abl-d' }, cti: { from: 'abl-d', to: 'cs-910' } });

/**
 * Block check from the latest paced beat at the CS ostium or the lateral isthmus (ABL d): the
 * time to the other side of the line and whether the high RA comes first (the wave went the
 * long way round). Null for other pacing or during flutter.
 */
export function blockCheck(events, t) {
  const caps = atrialCaptures(events).filter((c) => c.s <= t);
  const last = caps[caps.length - 1];
  if (!last || !CHECK_SITES[last.site] || flutterAnchors(events).some((a) => a > last.s - DEFAULT_TCL && a <= t)) return null;
  const { to } = CHECK_SITES[last.site];
  const reach = (events?.[to] || []).find((e) => e.type === 'A' && e.origin === last.site && e.t > last.s);
  const hra = (events?.hra || []).find((e) => e.type === 'A' && e.origin === last.site && e.t > last.s);
  if (!reach || reach.t > t) return { site: last.site, s: last.s, interval: null, block: null };
  const interval = Math.round(reach.t - last.s);
  return { site: last.site, s: last.s, interval, hraFirst: Boolean(hra && hra.t < reach.t), block: interval >= BLOCK_MS };
}

/**
 * A paced front outside flutter spreading both ways round the annulus from its site, stopped
 * by a complete isthmus line: [{ angle, blocked }] ms after the activation (empty once both
 * fronts met or stopped).
 */
export function pacedSpread(site, ms, { block = false } = {}) {
  const start = site === 'cti' ? CIRCUIT_SITES.cti : site === 'hra' ? CIRCUIT_SITES.hra : CIRCUIT_SITES.csOs;
  const travel = ms * SPREAD_SPEED;
  // Distance to the line each way (counterclockwise: decreasing angle).
  const toLine = (dirSign) => { const d = dirSign < 0 ? start - LESION_ANGLE : LESION_ANGLE - start; return ((d % 360) + 360) % 360; };
  const out = [];
  let reach = { ccw: travel, cw: travel };
  if (block) for (const [k, sign] of [['ccw', -1], ['cw', 1]]) reach[k] = Math.min(travel, toLine(sign));
  if (!block && travel >= 180) return out;                   // the two fronts met opposite the site
  if (block && reach.ccw + reach.cw >= 360 - 1e-6 && travel > Math.max(toLine(-1), toLine(1))) return out;
  out.push({ angle: normAngle(start - reach.ccw), blocked: block && reach.ccw < travel });
  out.push({ angle: normAngle(start + reach.cw), blocked: block && reach.cw < travel });
  return out;
}


// ---- Live block check: which directions are shown (Handbook 8.6A) ----
/**
 * Directions of isthmus block shown by the latest checks from each side: proximal CS pacing tests
 * clockwise block (CS ostium to the lateral isthmus), pacing lateral to the line (low lateral RA,
 * here ABL d) tests counterclockwise block. verdict: 'bidirectional' with both, 'needLra' with
 * clockwise block alone (the low lateral RA must still be paced), 'needCs' with counterclockwise
 * block alone, 'conducts' once either side conducts, null without a check.
 * @param {{ 'cs-prox'?: { block: boolean|null }|null, cti?: { block: boolean|null }|null }} checks
 */
export function blockDirections(checks = {}) {
  const cw = checks['cs-prox']?.block ?? null, ccw = checks.cti?.block ?? null;
  const verdict = cw === false || ccw === false ? 'conducts' : cw && ccw ? 'bidirectional' : cw ? 'needLra' : ccw ? 'needCs' : null;
  return { cw, ccw, verdict };
}

// ---- Segmental isthmus line during proximal CS pacing (Handbook 8.6A, Tracings 8.6a-ii, iv, v) ----
/**
 * Stops of the ablation catheter from the ventricular side of the tricuspid annulus to the IVC,
 * with the ABL d electrogram (relative amplitudes): the line starts where a V is seen and the A
 * just disappears, the A grows as the catheter is withdrawn across the atrial isthmus, and the line
 * ends at the IVC where no electrogram is seen. Eight lesion sites: the handbook's line was
 * completed by the 8th application (Tracing 8.6a-v). Count and amplitudes are teaching values.
 */
export const CTI_LINE = Object.freeze([
  { a: 0.1, v: 1 }, { a: 0.35, v: 0.8 }, { a: 0.8, v: 0.2 }, { a: 0.9, v: 0.05 },
  { a: 1, v: 0 }, { a: 0.9, v: 0 }, { a: 0.8, v: 0 }, { a: 0.6, v: 0 }
].map((e) => Object.freeze(e)));
const IVC_STOP = CTI_LINE.length;   // last stop: the IVC, no electrogram, no tissue to ablate

/** ABL d electrogram at a stop: { a, v, kind } (kind 'v': V dominant, 'a': A dominant or A only, 'none': IVC). */
export function ablEgmAt(pos) {
  const e = CTI_LINE[pos];
  if (!e) return { a: 0, v: 0, kind: 'none' };
  return { ...e, kind: e.v >= e.a ? 'v' : 'a' };
}

/** Halo bipoles, distal (low lateral RA, next to the isthmus) to proximal (roof of the septum). */
export const HALO_BIPOLES = Object.freeze(['halo-12', 'halo-56', 'halo-910', 'halo-1314', 'halo-1718']);
// Halo activation (ms from the proximal CS stimulus). Before block the wave crosses the isthmus and
// climbs the lateral wall while another descends from the septal roof; they meet at Halo 9-10, the
// last. After block the activation is all counterclockwise: Halo 1-2 last, 52 ms later than before,
// and poles 1-9 in reverse order (Tracing 8.6a-iv). Only the 52 ms is from the handbook.
const HALO_CS = Object.freeze({
  open: Object.freeze({ 'halo-12': 80, 'halo-56': 95, 'halo-910': 108, 'halo-1314': 88, 'halo-1718': 70 }),
  block: Object.freeze({ 'halo-12': 132, 'halo-56': 119, 'halo-910': 106, 'halo-1314': 88, 'halo-1718': 70 })
});
/** Halo activation times during proximal CS pacing, with the isthmus open or blocked. */
export const haloCsPacing = (block) => HALO_CS[block ? 'block' : 'open'];
/** Bipoles in order of activation. */
export const haloOrder = (times) => [...HALO_BIPOLES].sort((x, y) => times[x] - times[y]);
/** Low lateral RA pacing to the proximal CS (Tracing 8.6a-ii, CS 5-6 later by 64 ms); the Halo sequence is unchanged. */
export const LRA_TO_PCS = Object.freeze({ open: 108, block: 172 });

/** A new line: catheter at the annulus, no lesion, proximal CS pacing running. */
export const ctiLineStart = () => Object.freeze({ pos: 0, lesions: Object.freeze([]), apps: 0, flipAt: null, lra: null, last: null });

/** Sites still conducting (gaps in the line). */
export const ctiLineGaps = (st) => CTI_LINE.map((_, i) => i).filter((i) => !st.lesions.includes(i));

function rfAt(st) {
  if (st.pos >= IVC_STOP) return { ...st, last: { kind: 'noTissue' } };
  const apps = st.apps + 1;
  if (st.lesions.includes(st.pos)) return { ...st, apps, last: { kind: 'already', seg: st.pos, app: apps } };
  const lesions = Object.freeze([...st.lesions, st.pos].sort((a, b) => a - b));
  const flipped = st.flipAt == null && lesions.length === CTI_LINE.length;
  return { ...st, apps, lesions, flipAt: flipped ? apps : st.flipAt, last: { kind: 'lesion', seg: st.pos, app: apps, flipped } };
}

/**
 * One step of the line: 'advance' (towards the annulus), 'withdraw' (towards the IVC), 'rf' (a
 * lesion at the stop; each conducting site closes with one application), 'lra' (pace the low
 * lateral RA: LRA to proximal CS time and whether the isthmus blocks counterclockwise). The block
 * appears only when every site has a lesion; during CS pacing the Halo sequence flips with the
 * application that closes the last gap.
 */
export function ctiLineStep(st, action) {
  const block = ctiLineGaps(st).length === 0;
  const next = {
    advance: () => ({ ...st, pos: Math.max(0, st.pos - 1), last: null }),
    withdraw: () => ({ ...st, pos: Math.min(IVC_STOP, st.pos + 1), last: null }),
    rf: () => rfAt(st),
    lra: () => { const lra = { interval: LRA_TO_PCS[block ? 'block' : 'open'], before: LRA_TO_PCS.open, block }; return { ...st, lra, last: { kind: 'lra', ...lra } }; }
  }[action];
  return next ? Object.freeze(next()) : st;
}

/**
 * Where the line stands: 'conducts' (gaps remain; CS pacing still crosses the isthmus), 'cwBlock'
 * (the Halo flipped during CS pacing: clockwise block; low lateral RA pacing is still needed) or
 * 'bidirectional' (LRA pacing done after the line was complete, CS reached late).
 */
export function ctiLineVerdict(st) {
  const gaps = ctiLineGaps(st).length;
  const verdict = gaps ? 'conducts' : st.lra?.block ? 'bidirectional' : 'cwBlock';
  return { gaps, block: gaps === 0, verdict, needLra: verdict === 'cwBlock', halo: haloCsPacing(gaps === 0) };
}
