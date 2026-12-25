// The synchronized strip of the physical examination: ECG, what is heard
// (phonocardiogram), the carotid pulse and the jugular venous pulse of one
// examination state (exam-state.js), sampled on one real-time axis. Pure, no
// DOM access; exam-strip.js draws it.

import { phaseToTime, timeToPhase } from './cardiac-cycle.js';
import { ecgSample } from './ecg-trace.js';
import { FINDINGS } from './exam-findings.js';
import { bestPiece, heardSound } from './exam-panel-parts.js';
import { examState } from './exam-state.js';
import { jvpCurve } from './jvp-physiology.js';

export const STRIP_BEATS = 2;      // the strip always shows two beats

/**
 * Venous pattern drawn for a state: the lesion's own (exam-lesion-links.js);
 * atrial fibrillation removes the a wave of an otherwise normal pattern.
 */
export function jvpScenarioOf(st) {
  const linked = st.links.jvpScenario;
  return linked === 'normal' && st.input.rhythm === 'afib' ? 'af' : linked;
}

/**
 * Sample every channel of an examination state over `beats` beats on real time. No DOM.
 * @returns {{ times: Float32Array, phases: Float32Array, murmur: Float32Array, ecg: Float32Array,
 *   carotid: Float32Array, jvp: Float32Array,
 *   sounds: Array<{ x: number, amp: number, label: string, width: number, beat: number }>,
 *   jvpLabels: Array<{ id: string, x: number, beat: number }>, jvpScenario: string, jvpMean: number,
 *   vitals: object, physio: object, total: number }} carotid and jvp in mmHg; x is a column index
 */
export function sampleHeardStrip(st, { beats = STRIP_BEATS, columns = 300 } = {}) {
  const n = Math.max(2, Math.round(columns) || 2);
  const nb = Math.max(1, Math.round(beats) || STRIP_BEATS);
  const { bpm: rate, rhythm } = st.input;
  const rr = 60 / rate;
  const total = rr * nb;
  const heard = heardSound(st);
  const jvpScenario = jvpScenarioOf(st);
  const venous = jvpCurve(jvpScenario, { respiration: st.input.respiration === 'insp-hold' ? 'insp' : 'exp' });
  const [times, phases, murmur, ecg, carotid, jvp] = Array.from({ length: 6 }, () => new Float32Array(n));
  const column = t => Math.round((t / total) * (n - 1));
  for (let i = 0; i < n; i++) {
    const t = (i * total) / (n - 1);
    const k = Math.min(nb - 1, Math.floor(t / rr));
    const u = timeToPhase(Math.min((t - k * rr) / rr, 0.99999), rate);
    times[i] = t; phases[i] = u;
    murmur[i] = Math.max(0, heard.murmur(u));
    ecg[i] = ecgSample(u, rhythm);
    carotid[i] = st.carotid.pressure(u);
    jvp[i] = venous.pressure(u);
  }
  const sounds = [];
  for (let k = 0; k < nb; k++) {
    for (const ev of heard.sounds) {
      const t = (k + phaseToTime(ev.u, rate)) * rr;
      sounds.push({ x: column(t), amp: Math.max(0, ev.amp), label: ev.label, width: ev.width, beat: k });
    }
  }
  sounds.sort((a, b) => a.x - b.x);
  const jvpLabels = Array.from({ length: nb }, (_, k) => venous.labels.map(label => (
    { id: label.id, x: column((k + phaseToTime(label.u, rate)) * rr), beat: k }
  ))).flat();
  return {
    times, phases, murmur, sounds, ecg, carotid, jvp, jvpLabels, jvpScenario, jvpMean: venous.mean,
    vitals: st.vitals, physio: st.physio, total
  };
}

/**
 * The strip from plain options. By default the stethoscope is at the finding's
 * own area with the chest piece that suits it; an unknown finding gives a silent strip.
 */
export function sampleExamStrip({ findingId, maneuverId = 'rest', level = 1, beats, bpm = 72, rhythm = 'sinus', columns, areaId, piece, respiration, position }) {
  const known = Boolean(FINDINGS[findingId]);
  const st = examState({
    lesionId: known ? findingId : undefined, areaId, piece: piece ?? bestPiece(findingId), respiration, position,
    maneuverId, level, bpm: bpm > 0 ? bpm : undefined, rhythm
  });
  const strip = sampleHeardStrip(st, { beats, columns });
  return known ? strip : { ...strip, sounds: [] };
}

