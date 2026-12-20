/**
 * Beat-by-beat pacemaker timing model for the device follow-up console (cied/#/followup).
 *
 * A small event model, not a manufacturer algorithm: the heart produces atrial and ventricular
 * depolarizations (sinus node, AV conduction, ventricular escape, atrial tachycardia bursts),
 * the device senses them through its leads with a programmed sensitivity and paces with a
 * programmed output. Capture is decided by output against the lead threshold at the programmed
 * pulse width (strength-duration curve). All numbers below are designed teaching values.
 *
 * Pure: `runModel(state, until, ctx)` returns a new state and the events up to `until` (ms).
 */
import { nextRandom } from './fu-random.mjs';

/** Device and tissue timing (ms). Designed teaching values, typical of generic devices. */
export const TIMING = Object.freeze({
  vrp: 250,                 // ventricular refractory period after a V event
  pvarp: 280,               // post-ventricular atrial refractory period
  arp: 300,                 // atrial refractory period in AAI
  postVAtrialBlank: 100,    // atrial channel ignores everything right after a V event
  upperRate: 130,           // upper tracking rate (bpm)
  vTissueRefractory: 250,   // myocardium cannot depolarize again within this time
  aTissueRefractory: 250,
  avNodeRefractory: 400,    // AV node passes at most one atrial beat per this time
  modeSwitchInterval: 333,  // atrial sensed intervals shorter than this (180 bpm) are fast
  modeSwitchCount: 5,       // sensed atrial intervals averaged to enter (or leave) mode switch
  tWaveDelay: 300,          // T wave peak after an intrinsic QRS
  tWaveDelayPaced: 340      // T wave peak after a paced QRS
});

/** Chronaxie of the strength-duration curve (ms). Designed teaching value. */
export const CHRONAXIE_MS = 0.4;
/** Reference pulse width at which lead thresholds are stated (ms). */
export const REFERENCE_PW = 0.4;

/** Pacing modes. O.. modes pace nothing (used by the sensing test to expose the rhythm). */
export const MODES = Object.freeze(['DDD', 'DDI', 'VVI', 'AAI', 'VOO', 'ODO']);
const SENSES_A = Object.freeze(['DDD', 'DDI', 'AAI', 'ODO']);
const SENSES_V = Object.freeze(['DDD', 'DDI', 'VVI', 'ODO']);

const NOISE_GAP = Object.freeze({ inBurst: [30, 110], betweenBursts: [1800, 5200], spikes: [6, 14] });
const SINUS_JITTER = 0.03;

/**
 * Voltage threshold at a pulse width (Lapicque strength-duration curve). The lead threshold is
 * stated at REFERENCE_PW; the rheobase follows from it.
 * @param {number} threshold04 voltage threshold (V) at 0.4 ms
 * @param {number} pw pulse width (ms)
 * @returns {number} voltage threshold (V) at `pw`
 */
export function thresholdAt(threshold04, pw) {
  const rheobase = threshold04 / (1 + CHRONAXIE_MS / REFERENCE_PW);
  return rheobase * (1 + CHRONAXIE_MS / Math.max(pw, 0.05));
}

/**
 * Does a pulse capture the chamber?
 * @param {{ output: number, pw: number }} chamberSettings
 * @param {{ threshold: number } | null} lead
 */
export function captures(chamberSettings, lead) {
  if (!lead || !chamberSettings) return false;
  return chamberSettings.output + 1e-9 >= thresholdAt(lead.threshold, chamberSettings.pw);
}

/**
 * Is a signal of `amplitude` mV sensed with a sensitivity of `sensitivity` mV? A lower
 * sensitivity number makes the channel more sensitive.
 */
export const senses = (amplitude, sensitivity) => amplitude + 1e-9 >= sensitivity;

/** Mode actually running: DDD falls back to DDI during a mode switch. */
export const effectiveMode = (settings, device) => (settings.mode === 'DDD' && device.modeSwitched ? 'DDI' : settings.mode);

const intervalOf = (rate) => 60000 / rate;

/** Atrial tachycardia burst active at time t? */
function atActive(at, t) {
  if (!at) return false;
  const phase = (t - at.startMs) % at.periodMs;
  return t >= at.startMs && phase < at.durationMs;
}
/** Start of the next AT burst after t (or Infinity). */
function nextAtStart(at, t) {
  if (!at) return Infinity;
  if (t < at.startMs) return at.startMs;
  const k = Math.floor((t - at.startMs) / at.periodMs) + 1;
  return at.startMs + k * at.periodMs;
}

/** Next intrinsic atrial depolarization after t: sinus beat or AT cycle. */
function scheduleP(t, rhythm, seed) {
  const [r, next] = nextRandom(seed);
  if (atActive(rhythm.at, t + 1)) return { t: t + rhythm.at.cycleMs, seed: next };
  const sinus = rhythm.sinusRate ? t + intervalOf(rhythm.sinusRate) * (1 + (r - 0.5) * 2 * SINUS_JITTER) : Infinity;
  return { t: Math.round(Math.min(sinus, nextAtStart(rhythm.at, t))), seed: next };
}

function between([lo, hi], r) { return Math.round(lo + (hi - lo) * r); }

/**
 * Fresh model state at time 0.
 * @param {{ rhythm: object, leads: object }} patient
 * @param {number} seed
 */
export function createModelState(patient, seed = 1) {
  const p = scheduleP(0, patient.rhythm, seed >>> 0 || 1);
  const noise = patient.leads.v?.noise ? 1200 : Infinity;
  return Object.freeze({
    t: 0, seed: p.seed,
    heart: { nextP: p.t, lastAdep: -10000, lastVdep: -400, pendingQrs: null, lastConductedA: -10000, tSense: null },
    device: { lastA: -10000, lastV: -400, aSinceV: null, aTime: null, pendingVp: null, modeSwitched: false, aIntervals: [], lastASense: null, lastAMarker: null, lastVMarker: null },
    noise: { next: noise, burstLeft: 0 }
  });
}

/** Device pacing times due now: { ap, vp } (null when not due in this mode). */
export function deviceDue(device, settings) {
  const mode = effectiveMode(settings, device);
  const lri = intervalOf(settings.lowerRate);
  if (mode === 'VVI' || mode === 'VOO') return { ap: null, vp: device.lastV + lri };
  if (mode === 'AAI') return { ap: device.lastA + lri, vp: null };
  if (mode === 'DDD' || mode === 'DDI') {
    const ap = device.aSinceV ? null : device.lastV + lri - settings.avDelay;
    const vp = device.pendingVp ?? (mode === 'DDI' && device.aSinceV === 'AS' ? device.lastV + lri : null);
    return { ap, vp };
  }
  return { ap: null, vp: null };
}

/** Earliest pending event: { t, type }. */
function nextEvent(s, ctx) {
  const { rhythm, leads } = ctx.patient;
  const due = deviceDue(s.device, ctx.settings);
  const escape = rhythm.escapeRate ? s.heart.lastVdep + intervalOf(rhythm.escapeRate) : Infinity;
  const candidates = [
    { t: s.heart.nextP, type: 'P' },
    { t: s.heart.pendingQrs ?? Infinity, type: 'QRS' },
    { t: escape, type: 'ESC' },
    { t: leads.a && due.ap !== null ? due.ap : Infinity, type: 'AP' },
    { t: leads.v && due.vp !== null ? due.vp : Infinity, type: 'VP' },
    { t: s.noise.next, type: 'NOISE' },
    { t: s.heart.tSense ?? Infinity, type: 'TS' }
  ];
  return candidates.reduce((a, b) => (b.t < a.t ? b : a));
}

// ---- Event handlers: each returns the next state and pushes events into `out`. ----

const marker = (out, t, label, interval) => out.push({ kind: 'marker', t, label, interval: interval === null ? null : Math.round(interval) });

function vMarker(s, out, t, label) {
  marker(out, t, label, s.device.lastVMarker === null ? null : t - s.device.lastVMarker);
  return { ...s, device: { ...s.device, lastVMarker: t } };
}
function aMarker(s, out, t, label) {
  marker(out, t, label, s.device.lastAMarker === null ? null : t - s.device.lastAMarker);
  return { ...s, device: { ...s.device, lastAMarker: t } };
}

/** The device registers a ventricular event (sensed or paced): timers restart. */
const deviceVEvent = (s, t) => ({ ...s, device: { ...s.device, lastV: t, aSinceV: null, aTime: null, pendingVp: null } });

function ventricularDepol(s, t, kind, ctx, out) {
  out.push({ kind: 'heart', t, beat: kind });
  const tAmp = ctx.patient.leads.v?.tAmp || 0;
  const tSense = tAmp > 0 ? t + (kind === 'paced' ? TIMING.tWaveDelayPaced : TIMING.tWaveDelay) : null;
  return { ...s, heart: { ...s.heart, lastVdep: t, pendingQrs: null, tSense } };
}

function atrialDepol(s, t, kind, ctx, out) {
  out.push({ kind: 'heart', t, beat: kind });
  const { pr } = ctx.patient.rhythm;
  const conducts = pr !== null && t - s.heart.lastConductedA >= TIMING.avNodeRefractory && s.heart.pendingQrs === null;
  const heart = { ...s.heart, lastAdep: t };
  return { ...s, heart: conducts ? { ...heart, pendingQrs: t + pr, lastConductedA: t } : heart };
}

function modeSwitchCount(device, t, out) {
  if (device.lastASense === null) return { ...device, lastASense: t };
  // Mean of the last sensed atrial intervals (blanked waves are missing, so single intervals vary).
  const aIntervals = [...device.aIntervals, t - device.lastASense].slice(-TIMING.modeSwitchCount);
  const mean = aIntervals.reduce((a, b) => a + b, 0) / aIntervals.length;
  const full = aIntervals.length >= TIMING.modeSwitchCount;
  let modeSwitched = device.modeSwitched;
  if (!modeSwitched && full && mean < TIMING.modeSwitchInterval) { modeSwitched = true; marker(out, t, 'MS', null); }
  if (modeSwitched && full && mean >= TIMING.modeSwitchInterval) { modeSwitched = false; marker(out, t, 'MS-', null); }
  return { ...device, lastASense: t, aIntervals, modeSwitched };
}

function atrialSense(s, t, amplitude, ctx, out) {
  const { settings } = ctx;
  if (!ctx.patient.leads.a || !SENSES_A.includes(settings.mode) || !senses(amplitude, settings.a.sens)) return s;
  const d = s.device;
  if (t - d.lastV < TIMING.postVAtrialBlank) return s;
  const mode = effectiveMode(settings, d);
  if (mode === 'AAI') {
    if (t - d.lastA < TIMING.arp) return s;
    return aMarker({ ...s, device: { ...d, lastA: t } }, out, t, 'AS');
  }
  const counted = { ...s, device: modeSwitchCount(d, t, out) };
  if (t - d.lastV < TIMING.pvarp || d.aSinceV) return aMarker(counted, out, t, 'AR');
  const tracking = effectiveMode(settings, counted.device) === 'DDD';
  const pendingVp = tracking ? Math.max(t + settings.avDelay, d.lastV + intervalOf(TIMING.upperRate)) : null;
  return aMarker({ ...counted, device: { ...counted.device, lastA: t, aSinceV: 'AS', aTime: t, pendingVp } }, out, t, 'AS');
}

function ventricularSense(s, t, amplitude, ctx, out) {
  const { settings } = ctx;
  if (!ctx.patient.leads.v || !SENSES_V.includes(settings.mode) || !senses(amplitude, settings.v.sens)) return s;
  if (t - s.device.lastV < TIMING.vrp) return s;
  return vMarker(deviceVEvent(s, t), out, t, 'VS');
}

function onP(s, t, ctx, out) {
  const { rhythm, leads } = ctx.patient;
  const at = atActive(rhythm.at, t);
  const p = scheduleP(t, rhythm, s.seed);
  let next = { ...s, seed: p.seed, heart: { ...s.heart, nextP: p.t } };
  // Atrial tachycardia waves are drawn and sensed at their own rate (the reentry owns the tissue).
  if (!at && t - s.heart.lastAdep < TIMING.aTissueRefractory) return next;
  next = atrialDepol(next, t, at ? 'F' : 'P', ctx, out);
  const amplitude = leads.a ? leads.a.amplitude * (at ? rhythm.at.amplitudeFactor : 1) : 0;
  return atrialSense(next, t, amplitude, ctx, out);
}

function onVentricularBeat(s, t, kind, ctx, out) {
  if (t - s.heart.lastVdep < TIMING.vTissueRefractory) return { ...s, heart: { ...s.heart, pendingQrs: null } };
  const next = ventricularDepol(s, t, kind, ctx, out);
  return ventricularSense(next, t, ctx.patient.leads.v?.amplitude || 0, ctx, out);
}

function onAP(s, t, ctx, out) {
  const { settings, patient } = ctx;
  const captured = captures(settings.a, patient.leads.a) && t - s.heart.lastAdep >= TIMING.aTissueRefractory;
  out.push({ kind: 'stim', t, chamber: 'A', captured, output: settings.a.output });
  let next = aMarker(s, out, t, 'AP');
  if (captured) {
    next = atrialDepol(next, t, 'Pp', ctx, out);
    if (!atActive(patient.rhythm.at, t)) {
      const p = scheduleP(t, patient.rhythm, next.seed);
      next = { ...next, seed: p.seed, heart: { ...next.heart, nextP: p.t } };
    }
  }
  const mode = effectiveMode(settings, next.device);
  const pendingVp = mode === 'DDD' || mode === 'DDI' ? t + settings.avDelay : null;
  return { ...next, device: { ...next.device, lastA: t, aSinceV: 'AP', aTime: t, pendingVp } };
}

function onVP(s, t, ctx, out) {
  const { settings, patient } = ctx;
  const captured = captures(settings.v, patient.leads.v) && t - s.heart.lastVdep >= TIMING.vTissueRefractory;
  out.push({ kind: 'stim', t, chamber: 'V', captured, output: settings.v.output });
  let next = vMarker(deviceVEvent(s, t), out, t, 'VP');
  if (captured) next = ventricularDepol(next, t, 'paced', ctx, out);
  return next;
}

function onNoise(s, t, ctx, out) {
  const [r1, seed1] = nextRandom(s.seed);
  const [r2, seed2] = nextRandom(seed1);
  const lead = ctx.patient.leads.v;
  const amplitude = lead.noise.amplitude * (0.6 + 0.8 * r1);
  out.push({ kind: 'noise', t, chamber: 'V', amplitude, sign: r2 < 0.5 ? -1 : 1 });
  const burstLeft = s.noise.burstLeft > 0 ? s.noise.burstLeft - 1 : between(NOISE_GAP.spikes, r2);
  const gap = burstLeft > 0 ? NOISE_GAP.inBurst : NOISE_GAP.betweenBursts;
  const next = { ...s, seed: seed2, noise: { next: t + between(gap, r1), burstLeft } };
  return ventricularSense(next, t, amplitude, ctx, out);
}

function onTSense(s, t, ctx, out) {
  const next = { ...s, heart: { ...s.heart, tSense: null } };
  return ventricularSense(next, t, ctx.patient.leads.v.tAmp, ctx, out);
}

const HANDLERS = Object.freeze({
  P: onP,
  QRS: (s, t, ctx, out) => onVentricularBeat(s, t, 'conducted', ctx, out),
  ESC: (s, t, ctx, out) => onVentricularBeat(s, t, 'escape', ctx, out),
  AP: onAP, VP: onVP, NOISE: onNoise, TS: onTSense
});

/**
 * Run the model up to time `until` (ms).
 * @param {object} state from createModelState or a previous run
 * @param {number} until
 * @param {{ patient: object, settings: object }} ctx patient (rhythm, leads) and the settings in force
 * @returns {{ state: object, events: object[] }} events in time order: heart, stim, marker, noise
 */
export function runModel(state, until, ctx) {
  const out = [];
  let s = state;
  for (let guard = 0; guard < 10000; guard++) {
    const next = nextEvent(s, ctx);
    if (!(next.t <= until)) break;
    // A pacing time already passed (settings changed to a shorter interval): pace now.
    const t = Math.max(next.t, s.t);
    s = { ...HANDLERS[next.type](s, t, ctx, out), t };
  }
  return { state: Object.freeze({ ...s, t: until }), events: out };
}
