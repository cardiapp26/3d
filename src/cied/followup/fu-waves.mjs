/**
 * Schematic waveforms of the follow-up console (cied/#/followup): the surface ECG, the atrial and
 * ventricular EGM, built as sums of Gaussian bumps placed after each model event. Shapes are
 * schematic teaching drawings (no recorded signal, no manufacturer filter).
 */
import { TIMING } from './fu-model.mjs';

/** Channels drawn by the sweep. */
export const CHANNELS = Object.freeze(['ecg', 'aegm', 'vegm']);
/** How long after an event its waveform can still be seen (ms). */
export const TAIL_MS = 700;

// [offset ms, width ms, amplitude] per beat kind. Designed teaching shapes.
const ECG = Object.freeze({
  P: [[50, 22, 0.14]],
  Pp: [[48, 22, 0.12]],
  F: [[45, 28, 0.07], [110, 22, -0.05]],
  conducted: [[8, 5, -0.08], [28, 8, 1.0], [46, 7, -0.22], [TIMING.tWaveDelay, 48, 0.28]],
  escape: [[30, 16, 0.55], [78, 20, -0.35], [TIMING.tWaveDelay + 20, 55, -0.2]],
  paced: [[38, 18, 0.35], [92, 26, -0.85], [TIMING.tWaveDelayPaced, 58, 0.32]]
});
const A_EGM = Object.freeze({ near: [[18, 3, 1], [25, 4, -0.7]], far: [[32, 8, 0.07]] });
const V_EGM = Object.freeze({
  conducted: [[22, 4, 1], [32, 5, -0.75]],
  escape: [[24, 6, 0.9], [38, 7, -0.7]],
  paced: [[22, 6, 0.9], [38, 8, -0.8]],
  far: [[28, 8, 0.05]]
});
const T_ON_EGM = Object.freeze({ width: 40, baseline: 0.08 });
const STIM = Object.freeze({ width: 1.2, ecg: { A: 0.5, V: 0.9 }, aegm: { A: 1.6, V: 0.35 }, vegm: { A: 0.3, V: 1.6 } });
/** Reference amplitudes (mV) that fill one EGM row. */
const EGM_FULL = Object.freeze({ a: 3, v: 10 });
const NOISE_WIDTH = 1.5;

const bump = (dt, [offset, width, amp]) => {
  const x = (dt - offset) / width;
  return x > -5 && x < 5 ? amp * Math.exp(-0.5 * x * x) : 0;
};
const sum = (dt, shapes, scale = 1) => shapes.reduce((acc, s) => acc + bump(dt, s), 0) * scale;
const isAtrial = (beat) => beat === 'P' || beat === 'Pp' || beat === 'F';

function ecgOf(event, dt) {
  if (event.kind === 'heart') return sum(dt, ECG[event.beat] || []);
  if (event.kind === 'stim') return bump(dt, [0, STIM.width, STIM.ecg[event.chamber]]);
  return 0;
}

function aegmOf(event, dt, leads) {
  const gain = (leads.a?.amplitude || 0) / EGM_FULL.a;
  if (event.kind === 'heart') return isAtrial(event.beat) ? sum(dt, A_EGM.near, gain * (event.beat === 'F' ? 0.6 : 1)) : sum(dt, A_EGM.far);
  if (event.kind === 'stim') return bump(dt, [0, STIM.width, STIM.aegm[event.chamber]]);
  return 0;
}

function vegmOf(event, dt, leads) {
  const lead = leads.v;
  const gain = Math.min(1.2, (lead?.amplitude || 0) / EGM_FULL.v);
  if (event.kind === 'heart') {
    if (isAtrial(event.beat)) return sum(dt, V_EGM.far);
    const tDelay = event.beat === 'paced' ? TIMING.tWaveDelayPaced : TIMING.tWaveDelay;
    const tAmp = lead?.tAmp ? lead.tAmp / EGM_FULL.v : T_ON_EGM.baseline * gain;
    return sum(dt, V_EGM[event.beat] || [], gain) + bump(dt, [tDelay, T_ON_EGM.width, tAmp]);
  }
  if (event.kind === 'stim') return bump(dt, [0, STIM.width, STIM.vegm[event.chamber]]);
  if (event.kind === 'noise') return bump(dt, [0, NOISE_WIDTH, (event.sign * event.amplitude) / EGM_FULL.v]);
  return 0;
}

const CHANNEL_FN = Object.freeze({ ecg: ecgOf, aegm: aegmOf, vegm: vegmOf });

/**
 * Value of one channel at time t from the recent events (each event draws after its time).
 * @param {'ecg'|'aegm'|'vegm'} channel
 * @param {number} t ms
 * @param {object[]} recent events with t <= time, newest last
 * @param {{ a: object|null, v: object|null }} leads lead data (amplitudes scale the EGM)
 * @returns {number} value in row units (about -1..1)
 */
export function sampleChannel(channel, t, recent, leads) {
  const fn = CHANNEL_FN[channel];
  let value = 0;
  for (let i = recent.length - 1; i >= 0; i--) {
    const dt = t - recent[i].t;
    if (dt > TAIL_MS) break;
    if (dt >= -2) value += fn(recent[i], dt, leads);
  }
  return value;
}
