/**
 * Beat-by-beat model of an external (temporary) dual chamber pacing box and the heart it is wired
 * to (cied/#/temp). The heart makes sinus beats, AV conduction, atrial fibrillation or a slow
 * escape; the box senses in mV, paces in mA and runs V-based timing: lower rate, AV interval,
 * PVARP, upper tracking rate, ventricular blanking and refractory periods. A generic teaching
 * model, not a manufacturer algorithm; every number is a designed teaching value. Times in ms.
 *
 * Pure: `runModel(state, until, ctx)` returns a new state and the events up to `until`.
 */
import { nextRandom } from '../followup/fu-random.mjs';

export const TIMING = Object.freeze({
  vrp: 230,              // the ventricular channel ignores signals after a V event
  arp: 250,              // atrial refractory period in AAI
  vBlank: 30,            // ventricular blanking after an atrial stimulus
  crosstalkDelay: 42,    // the atrial stimulus reaches the ventricular amplifier just after blanking
  upperRate: 120,        // upper tracking rate (bpm)
  tissueRefractory: 260, // myocardium cannot depolarize again within this time
  avNodeRefractory: 380,
  pacedAtrialDelay: 35,  // extra AV conduction time after a paced P wave
  fusionWindow: 60,      // a stimulus this close before the conducted QRS gives a fusion beat
  minVaMs: 80            // shortest V to A-stimulus time when the rate is high
});
/** Atrial stimulus as seen on the ventricular channel (mV per mA of atrial output). */
export const CROSSTALK_MV_PER_MA = 0.08;
const F_WAVE = Object.freeze({ gap: [130, 210], amplitude: [0.1, 0.38] });
const AF_SPREAD = 0.36;
const AF_CONCEALED = 1.12;  // a paced beat penetrates the AV node and delays the next conducted beat
const NEVER = Infinity;

export const MODES = Object.freeze(['DDD', 'DDI', 'VVI', 'AAI', 'DOO', 'VOO', 'AOO', 'ODO']);
const has = (list) => (mode) => list.includes(mode);
export const pacesA = has(['DDD', 'DDI', 'AAI', 'DOO', 'AOO']);
export const pacesV = has(['DDD', 'DDI', 'VVI', 'DOO', 'VOO']);
export const sensesA = has(['DDD', 'DDI', 'AAI', 'ODO']);
export const sensesV = has(['DDD', 'DDI', 'VVI', 'ODO']);

const interval = (rate) => 60000 / rate;
const between = ([lo, hi], r) => lo + (hi - lo) * r;

/** V to A-stimulus time (atrial escape interval). */
export const vaInterval = (settings) => Math.max(TIMING.minVaMs, interval(settings.rate) - settings.av);

/**
 * Fresh state at time 0.
 * @param {{ rhythm: object }} patient
 */
export function createModelState(patient, seed = 1) {
  const { rhythm } = patient;
  const af = rhythm.kind === 'af';
  return Object.freeze({
    t: 0, seed: seed >>> 0 || 1, pausedUntil: 0,
    heart: Object.freeze({ nextA: af ? 100 : 300, lastA: -NEVER, lastV: -400, nextV: af ? 350 : NEVER, qrs: NEVER, lastConducted: -NEVER }),
    device: Object.freeze({ lastA: -300, lastV: -400, aSinceV: false, vp: NEVER, blankUntil: -NEVER, crosstalk: null }),
    noiseAt: patient.noise ? patient.noise.startMs : NEVER
  });
}

/** Pacing times due in the programmed mode: { a, v } (Infinity when none). */
export function dueTimes(state, settings) {
  if (state.t < state.pausedUntil) return { a: NEVER, v: NEVER };
  const { mode } = settings, d = state.device, lri = interval(settings.rate);
  if (mode === 'VVI' || mode === 'VOO') return { a: NEVER, v: d.lastV + lri };
  if (mode === 'AAI' || mode === 'AOO') return { a: d.lastA + lri, v: NEVER };
  if (mode === 'ODO') return { a: NEVER, v: NEVER };
  return { a: d.aSinceV ? NEVER : d.lastV + vaInterval(settings), v: d.vp };
}

const withHeart = (s, patch) => ({ ...s, heart: { ...s.heart, ...patch } });
const withDevice = (s, patch) => ({ ...s, device: { ...s.device, ...patch } });
const deviceV = (s, t) => withDevice(s, { lastV: t, aSinceV: false, vp: NEVER });
const paused = (s, t) => t < s.pausedUntil;

function depolarizeA(s, t, beat, ctx, out) {
  out.push({ kind: 'dep', ch: 'A', t, beat });
  const { rhythm } = ctx.patient;
  let next = withHeart(s, { lastA: t, nextA: t + interval(rhythm.rate) });
  const conducts = rhythm.pr && t - s.heart.lastConducted >= TIMING.avNodeRefractory && s.heart.qrs === NEVER;
  if (conducts) next = withHeart(next, { qrs: t + rhythm.pr + (beat === 'Pp' ? TIMING.pacedAtrialDelay : 0), lastConducted: t });
  return next;
}

function depolarizeV(s, t, beat, ctx, out) {
  const synced = t - s.heart.lastA >= 60 && t - s.heart.lastA <= 300;
  out.push({ kind: 'dep', ch: 'V', t, beat, rr: t - s.heart.lastV, synced });
  const { rhythm } = ctx.patient;
  let nextV = NEVER, seed = s.seed;
  if (rhythm.kind === 'af') {
    const [r1, s1] = nextRandom(seed); const [r2, s2] = nextRandom(s1); seed = s2;
    const spread = 1 + (r1 + r2 - 1) * AF_SPREAD;
    nextV = t + interval(rhythm.rate) * spread * (beat === 'paced' ? AF_CONCEALED : 1);
  }
  return withHeart({ ...s, seed }, { lastV: t, qrs: NEVER, nextV });
}

function senseV(s, t, amplitude, cause, ctx, out) {
  const { settings } = ctx;
  if (!sensesV(settings.mode) || amplitude < settings.vSens) return s;
  if (t - s.device.lastV < TIMING.vrp || t < s.device.blankUntil) return s;
  out.push({ kind: 'sense', ch: 'V', t, cause });
  return deviceV(s, t);
}

function senseA(s, t, amplitude, ctx, out) {
  const { settings } = ctx, d = s.device;
  if (!sensesA(settings.mode) || amplitude < settings.aSens) return s;
  if (settings.mode === 'AAI') {
    if (t - d.lastA < TIMING.arp) return s;
    out.push({ kind: 'sense', ch: 'A', t, cause: 'A' });
    return withDevice(s, { lastA: t });
  }
  if (d.aSinceV || t - d.lastV < settings.pvarp) return s;
  out.push({ kind: 'sense', ch: 'A', t, cause: 'A' });
  const tracked = Math.max(t + settings.av, d.lastV + interval(Math.max(TIMING.upperRate, settings.rate)));
  const vp = { DDD: tracked, DDI: Math.max(t, d.lastV + interval(settings.rate)) }[settings.mode] ?? NEVER;
  return withDevice(s, { lastA: t, aSinceV: true, vp });
}

/** Intrinsic atrial event: a sinus P wave or one fibrillation wave. */
function onAtrium(s, t, ctx, out) {
  const { rhythm, aAmp } = ctx.patient;
  if (rhythm.kind === 'af') {
    const [r1, s1] = nextRandom(s.seed); const [r2, s2] = nextRandom(s1);
    out.push({ kind: 'dep', ch: 'A', t, beat: 'f' });
    return senseA(withHeart({ ...s, seed: s2 }, { nextA: t + between(F_WAVE.gap, r1) }), t, between(F_WAVE.amplitude, r2), ctx, out);
  }
  if (t - s.heart.lastA < TIMING.tissueRefractory) return withHeart(s, { nextA: t + interval(rhythm.rate) });
  return senseA(depolarizeA(s, t, 'P', ctx, out), t, aAmp, ctx, out);
}

function onVentricle(s, t, beat, ctx, out) {
  if (t - s.heart.lastV < TIMING.tissueRefractory) return withHeart(s, { qrs: NEVER, nextV: s.heart.nextV <= t ? t + TIMING.tissueRefractory : s.heart.nextV });
  return senseV(depolarizeV(s, t, beat, ctx, out), t, ctx.patient.vAmp, 'V', ctx, out);
}

function onPaceA(s, t, ctx, out) {
  const { settings, patient } = ctx;
  const captured = patient.rhythm.kind !== 'af' && settings.aOut >= patient.aThreshold && t - s.heart.lastA >= TIMING.tissueRefractory;
  out.push({ kind: 'stim', ch: 'A', t, captured });
  const crosstalk = settings.aOut > 0 ? { t: t + TIMING.crosstalkDelay, amplitude: settings.aOut * CROSSTALK_MV_PER_MA } : null;
  const next = withDevice(s, { lastA: t, aSinceV: true, vp: pacesV(settings.mode) ? t + settings.av : NEVER, blankUntil: t + TIMING.vBlank, crosstalk });
  return captured ? depolarizeA(next, t, 'Pp', ctx, out) : next;
}

function onPaceV(s, t, ctx, out) {
  const { settings, patient } = ctx;
  const captured = settings.vOut >= patient.vThreshold && t - s.heart.lastV >= TIMING.tissueRefractory;
  out.push({ kind: 'stim', ch: 'V', t, captured });
  const next = deviceV(s, t);
  if (!captured) return next;
  const fused = Math.min(s.heart.qrs, s.heart.nextV) - t < TIMING.fusionWindow;
  return depolarizeV(next, t, fused ? 'fusion' : 'paced', ctx, out);
}

function onCrosstalk(s, t, ctx, out) {
  const { amplitude } = s.device.crosstalk;
  return senseV(withDevice(s, { crosstalk: null }), t, amplitude, 'crosstalk', ctx, out);
}

function onNoise(s, t, ctx, out) {
  const { startMs, periodMs, burstMs, gapMs, amplitude } = ctx.patient.noise;
  const phase = (t - startMs) % periodMs;
  out.push({ kind: 'noise', t });
  const noiseAt = phase + gapMs < burstMs ? t + gapMs : t - phase + periodMs;
  return senseV({ ...s, noiseAt }, t, amplitude, 'noise', ctx, out);
}

function nextEvent(s, ctx) {
  const { rhythm } = ctx.patient, due = dueTimes(s, ctx.settings);
  const list = [
    [s.heart.nextA, onAtrium],
    [s.heart.qrs, (...a) => onVentricle(a[0], a[1], 'conducted', a[2], a[3])],
    [s.heart.nextV, (...a) => onVentricle(a[0], a[1], 'conducted', a[2], a[3])],
    [rhythm.escape ? s.heart.lastV + interval(rhythm.escape) : NEVER, (...a) => onVentricle(a[0], a[1], 'escape', a[2], a[3])],
    [due.a, onPaceA], [due.v, onPaceV],
    [s.device.crosstalk?.t ?? NEVER, onCrosstalk],
    [s.noiseAt, onNoise],
    // Pacing due during a pause waits for its end.
    [paused(s, s.t) ? s.pausedUntil : NEVER, (state) => state]
  ];
  return list.reduce((a, b) => (b[0] < a[0] ? b : a));
}

/**
 * Run up to time `until`.
 * @param {object} state
 * @param {number} until ms
 * @param {{ patient: object, settings: object }} ctx
 * @returns {{ state: object, events: object[] }} events: dep (heart), stim, sense (box), noise
 */
export function runModel(state, until, ctx) {
  const out = [];
  let s = state;
  while (true) {
    const [due, handler] = nextEvent(s, ctx);
    if (!(due <= until)) break;
    // A time already passed (settings changed to a shorter interval): act now.
    const t = Math.max(due, s.t);
    s = { ...handler(s, t, ctx, out), t };
  }
  return { state: Object.freeze({ ...s, t: until }), events: out };
}

/** A new mode starts its own timing cycle (no AV or atrial timer is carried over). */
export const restartTiming = (state) => Object.freeze({ ...state, device: Object.freeze({ lastA: state.t, lastV: state.t, aSinceV: false, vp: NEVER, blankUntil: -NEVER, crosstalk: null }) });
/** Hold pacing (the PAUSE key): no stimulus until `ms` from now; 0 resumes at once. */
export const pausePacing = (state, ms) => Object.freeze({ ...state, pausedUntil: state.t + ms });
/** Is the PAUSE key holding the output? */
export const isPaused = (state) => state.t < state.pausedUntil;
