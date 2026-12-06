/**
 * Schematic action-potential model for teaching. All numbers are qualitative textbook
 * approximations chosen to show direction of change, not fitted ionic models.
 * Use dependence follows the guarded/modulated receptor idea (Hondeghem and Katzung 1984):
 * drug binds during each action potential and unbinds during diastole with time constant tau.
 */
export const WINDOW_MS = 2400;
export const STEP_MS = 2;

export const CELLS = {
  ventricular: { kind: 'fast', rest: -85, peak: 30, dome: 12, notch: 6, drift: 0.04, apd: 300, up: 1.5, width: 0.07 },
  atrial: { kind: 'fast', rest: -80, peak: 25, dome: 0, notch: 3, drift: 0.06, apd: 200, up: 1.5, width: 0.16 },
  purkinje: { kind: 'fast', rest: -90, peak: 35, dome: 5, notch: 14, drift: 0.03, apd: 360, up: 1.2, width: 0.07 },
  nodal: { kind: 'slow', mdp: -60, threshold: -40, peak: 10, slope: 0.029, up: 14, apd: 170 },
};

export const DEFAULT_PARAMS = { rate: 60, naScale: 1, apdScale: 1, restShift: 0, slopeScale: 1, threshold: -40, mdpShift: 0 };

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));

/** Merge drug and substrate effect records into one multiplier/shift set. */
export function combineEffects(records) {
  const out = { apd: 1, ca: 1, nodalCa: 1, phase4: 1, mdpShift: 0, restShift: 0, erpExtra: 0, ead: 0, dad: 0, eadGuard: false, notch: 1, domeShift: 0, tauMult: 1, blockers: [], reverseApd: 1 };
  for (const r of records) {
    if (!r) continue;
    if (r.reverse) out.reverseApd *= r.apd ?? 1; else out.apd *= r.apd ?? 1;
    for (const key of ['ca', 'nodalCa', 'phase4', 'notch', 'tauMult']) out[key] *= r[key] ?? 1;
    for (const key of ['mdpShift', 'restShift', 'erpExtra', 'ead', 'dad', 'domeShift']) out[key] += r[key] ?? 0;
    if (r.eadGuard) out.eadGuard = true;
    if (r.k || r.tonic) out.blockers.push({ tonic: r.tonic ?? 0, k: r.k ?? 0, tau: r.tau ?? 1 });
  }
  return out;
}

/** Fraction of Na channels available at rest potential v (steady-state inactivation, normalized to -85 mV). */
export function restAvailability(v) {
  const h = mv => 1 / (1 + Math.exp((mv + 72) / 7));
  return clamp(h(v) / h(-85), 0, 1);
}

/** Na channel availability at the upstroke for one blocker at a steady pacing rate. */
export function blockerAvailability(blocker, rate, apdMs, tauMult = 1) {
  const rr = 60 / rate, di = Math.max(0.05, rr - apdMs / 1000);
  const r = Math.exp(-di / (blocker.tau * tauMult));
  const bound = blocker.k > 0 ? blocker.k / (1 - r + blocker.k * r) : 0;
  return (1 - blocker.tonic) * (1 - bound * r);
}

/** APD at a pacing rate: shorter at fast rates; pure IKr block prolongs most at slow rates (reverse use dependence). */
export function apdAtRate(baseApd, rate, apdMult = 1, reverseMult = 1) {
  const rr = 60 / rate;
  const reverse = 1 + (reverseMult - 1) * Math.sqrt(rr);
  return baseApd * Math.pow(rr, 0.3) * apdMult * reverse;
}

/** Resolve one cell's effective shape from cell type, sliders, substrate and drugs. */
export function resolveCell(cellId, params, fx) {
  const cell = CELLS[cellId];
  if (cell.kind === 'slow') {
    const mdp = cell.mdp + params.mdpShift + fx.mdpShift;
    const slope = Math.max(0.004, cell.slope * params.slopeScale * fx.phase4);
    const ca = clamp(fx.nodalCa, 0.2, 1.5);
    const apd = cell.apd * params.apdScale * fx.apd * Math.sqrt(fx.reverseApd);
    const threshold = Math.max(params.threshold, mdp + 4);
    return { cellId, kind: 'slow', mdp, threshold, slope, ca, apd, up: cell.up / ca, peak: threshold + (cell.peak - threshold) * (0.5 + 0.5 * ca) };
  }
  const brugadaFree = cellId === 'ventricular' ? 1 : 0;
  const rest = cell.rest + params.restShift + fx.restShift;
  const apdRaw = apdAtRate(cell.apd * params.apdScale, params.rate, fx.apd, fx.reverseApd);
  let na = params.naScale * restAvailability(rest);
  for (const b of fx.blockers) na *= blockerAvailability(b, params.rate, apdRaw, fx.tauMult * (rest > -75 ? 3 : 1));
  na = clamp(na, 0.05, 1.5);
  const notch = cell.notch * (brugadaFree ? fx.notch : 1);
  const dome = cell.dome + (brugadaFree ? fx.domeShift : 0) + (fx.ca - 1) * 20;
  return {
    cellId, kind: 'fast', rest, na, apd: apdRaw, notch, dome, drift: cell.drift, width: cell.width,
    up: cell.up / na, peak: rest + (cell.peak - rest) * (0.55 + 0.45 * Math.min(na, 1)), rate: params.rate,
  };
}

function fastBeat(s, tt) {
  if (tt < 0) return s.rest;
  if (tt < s.up) return s.rest + (s.peak - s.rest) * Math.sin((tt / s.up) * Math.PI / 2);
  const t = tt - s.up, w = s.width * s.apd, t50 = s.apd - s.up - w * Math.log(9);
  const top = s.dome + (s.peak - s.dome) * Math.exp(-t / 3) - s.notch * Math.exp(-(((t - 9) / 6) ** 2)) - s.drift * t;
  return s.rest + (top - s.rest) / (1 + Math.exp((t - t50) / w));
}

/** Phase boundaries (ms from stimulus) for one fast-response beat. */
export function fastPhases(s) {
  const w = s.width * s.apd, t50 = s.apd - s.up - w * Math.log(9);
  return { p0: 0, p1: s.up, p2: s.up + 16, p3: s.up + Math.max(20, t50 - w * Math.log(4)), p4: s.apd };
}

/** Build the sweep: samples, beats with phase marks, and refractory windows. */
export function buildTrace(shape, fx, { ead = false, dad = false } = {}) {
  const beats = shape.kind === 'fast' ? fastBeats(shape) : nodalBeats(shape);
  const samples = [];
  for (let t = 0; t <= WINDOW_MS; t += STEP_MS) samples.push({ t, v: voltageAt(shape, beats, t) });
  const triggers = applyTriggers(shape, fx, beats, samples, { ead, dad });
  const erp = beats.map(beat => refractory(shape, fx, beat, samples));
  return { samples, beats, erp, triggers };
}

function fastBeats(s) {
  const rr = 60000 / s.rate, phases = fastPhases(s), out = [];
  for (let t0 = 150; t0 < WINDOW_MS; t0 += rr) out.push({ t0, ...Object.fromEntries(Object.entries(phases).map(([k, v]) => [k, t0 + v])) });
  return out;
}

function nodalBeats(s) {
  const t4 = (s.threshold - s.mdp) / s.slope, out = [];
  // Start partway through diastole so the first upstroke falls early in the sweep.
  let start = -t4 * 0.6;
  while (start < WINDOW_MS) {
    const up = start + t4;
    out.push({ start, p0: up, p3: up + s.up, p4: up + s.apd, t0: up });
    start = up + s.apd;
  }
  return out;
}

function voltageAt(s, beats, t) {
  if (s.kind === 'fast') {
    let v = s.rest;
    for (const b of beats) if (t >= b.t0 && t < b.t0 + 60000 / s.rate) v = fastBeat(s, t - b.t0);
    return v;
  }
  for (const b of beats) {
    if (t < b.start) continue;
    if (t < b.p0) return s.mdp + s.slope * (t - b.start);
    if (t < b.p3) return s.threshold + (s.peak - s.threshold) * Math.sin(((t - b.p0) / s.up) * Math.PI / 2);
    if (t < b.p4) return s.mdp + (s.peak - s.mdp) * (1 - Math.pow((t - b.p3) / (b.p4 - b.p3), 1.6));
  }
  return s.mdp;
}

/** EAD (phase 3) and DAD (diastole) overlays on the second beat; triggered when they reach threshold. */
function applyTriggers(s, fx, beats, samples, flags) {
  const out = { eadRisk: 0, dadRisk: 0, ead: null, dad: null };
  const base = s.kind === 'fast' ? CELLS[s.cellId].apd * Math.pow(60 / s.rate, 0.3) : CELLS.nodal.apd;
  // Magnesium suppresses EADs largely independent of APD, so it scales the risk down rather than shortening the curve.
  const eadRaw = clamp((s.apd / base - 1) * 1.6 + fx.ead * 0.5 + (s.kind === 'fast' && s.rate < 60 ? 0.15 : 0), 0, 1);
  out.eadRisk = fx.eadGuard ? eadRaw * 0.35 : eadRaw;
  out.dadRisk = clamp((fx.dad + 4) / 20, 0, 1);
  const beat = beats[1];
  if (!beat || s.kind !== 'fast') return out;
  const threshold = s.rest + 25;
  if (flags.ead) {
    const at = beat.p3 + (beat.p4 - beat.p3) * 0.45, amp = 6 + 26 * out.eadRisk;
    bump(samples, at, 22, amp);
    out.ead = { at, amp, triggered: out.eadRisk >= 0.55 };
  }
  if (flags.dad) {
    const at = beat.p4 + 140, amp = 6 + fx.dad;
    if (at < WINDOW_MS) { bump(samples, at, 30, amp); out.dad = { at, amp, triggered: s.rest + amp >= threshold }; }
  }
  return out;
}

function bump(samples, at, width, amp) {
  for (const p of samples) p.v += amp * Math.exp(-(((p.t - at) / width) ** 2));
}

/** ERP: until the membrane is back below about -60 mV, plus post-repolarization refractoriness. */
function refractory(s, fx, beat, samples) {
  if (s.kind === 'slow') return { from: beat.p0, to: beat.p4 + 60 + fx.erpExtra };
  const after = samples.find(p => p.t > beat.p2 && p.v < -60);
  const repol = after ? after.t : beat.p4;
  const extra = fx.erpExtra + (s.rest > -75 ? 40 : 0);
  return { from: beat.t0, to: repol + extra };
}

/** Readouts for the measurement strip. */
export function measure(shape, trace, ventricle) {
  const beat = trace.beats.find(b => b.t0 > 0) || trace.beats[0];
  const erp = trace.erp[trace.beats.indexOf(beat)];
  if (shape.kind === 'slow') {
    const cycle = (shape.threshold - shape.mdp) / shape.slope + shape.apd;
    return { kind: 'slow', mdp: shape.mdp, threshold: shape.threshold, rate: 60000 / cycle, upstroke: shape.ca, erp: erp.to - erp.from, apd: shape.apd };
  }
  return { kind: 'fast', rest: shape.rest, vmax: shape.na, apd: shape.apd, erp: erp.to - erp.from, erpRatio: (erp.to - erp.from) / shape.apd, ...surfaceEcg(ventricle) };
}

/** Surface ECG estimate from the ventricular model: conduction velocity roughly scales with sqrt(Vmax). */
export function surfaceEcg(v) {
  const qrs = 90 / Math.sqrt(Math.max(v.na, 0.05));
  const qt = v.apd + 0.4 * qrs + 60;
  const rr = 60 / v.rate;
  return { qrs, qt, qtc: qt / Math.sqrt(rr), qrsWide: qrs > 90 * 1.25, qtLong: qt / Math.sqrt(rr) > 500 };
}

/** PR estimate from AV nodal Ca²⁺ and autonomic effect (qualitative). */
export function prEstimate(fx) {
  return 160 / clamp(fx.nodalCa * Math.sqrt(fx.phase4), 0.3, 1.5);
}
