// Arterial pulse of the physical examination: heart rate, blood pressure and
// the carotid tracing of a lesion in a physiologic state. Resting pressures
// and the waveform flags come from the lesion's catheterization scenario
// (exam-lesion-links.js), and the tracing from the same arterial generator as
// the catheterization laboratory, so the two modules show one patient.
// Pure, no DOM access.
//
// The maneuver coefficients are teaching weights without a source; expert
// review is pending. The tracing is the central aortic shape: the short
// transit delay to the carotid is not modelled.

import { FINDINGS } from './exam-findings.js';
import { linksFor } from './exam-lesion-links.js';
import { lvotGradient } from './exam-physiology.js';
import { arterialWave } from './hemodynamics.js';
import { SCENARIOS } from './hemo-scenarios.js';

const DEFAULT_BPM = 72;
const HR_GAIN = 0.5;                 // relative rate change per unit of the hr determinant
const MEAN_PER_AFTERLOAD = 25;       // mmHg of mean pressure per unit of afterload
const PULSE_PER_PRELOAD = 0.5;       // relative pulse pressure change per unit of preload (stroke volume)
const PULSE_PER_CONTRACTILITY = 0.2;
const PULSE_FACTOR_RANGE = [0.3, 2];
const OBSTRUCTION_RANGE = [0.5, 1.1]; // pulse pressure factor of a changing LVOT gradient
const MIN_DIASTOLIC = 20;            // mmHg floor that keeps extreme combinations plausible

// Carotid character, read from the scenario's waveform flags in this order.
const CHARACTER_FLAGS = Object.freeze([
  ['parvus_tardus', 'parvus_tardus'],
  ['spike_and_dome', 'spike_and_dome'],
  ['wide_pulse_pressure', 'wide_pulse_pressure']
]);
export const CAROTID_CHARACTERS = Object.freeze(['normal', ...CHARACTER_FLAGS.map(([, character]) => character)]);

const clamp = (value, [low, high]) => Math.max(low, Math.min(high, value));

/** Pulse pressure falls as a dynamic outflow gradient grows, and recovers as it shrinks. */
function obstructionFactor(lesionId, p) {
  const lvot = Object.hasOwn(FINDINGS, lesionId) ? FINDINGS[lesionId].lvot : null;
  if (!lvot) return 1;
  const atRest = lvotGradient(lvot.restGradient, { lvSize: 0, afterload: 0, contractility: 0 });
  return clamp(atRest / lvotGradient(lvot.restGradient, p), OBSTRUCTION_RANGE);
}

/**
 * @param {string} lesionId finding id; unknown ids use the normal scenario
 * @param {object} physio determinants relative to rest (exam-physiology.js); missing ones count as 0
 * @param {{ bpm?: number }} [options] resting rate, the rate of the cardiac clock
 * @returns {{ vitals: { hr: number, sbp: number, dbp: number, pulsePressure: number },
 *   carotid: { character: string, pressure: (u: number) => number } }} frozen; pressures in mmHg
 */
export function pulseState(lesionId, physio = {}, { bpm } = {}) {
  const p = Object.fromEntries(['preload', 'afterload', 'contractility', 'hr', 'lvSize'].map(key => [key, physio[key] || 0]));
  const scenario = SCENARIOS[linksFor(lesionId).hemoScenario];
  const flags = new Set(scenario.flags);
  const { systolic, diastolic } = scenario.stations.ao;
  const restPulse = systolic - diastolic;
  const pulsePressure = restPulse
    * clamp(1 + PULSE_PER_PRELOAD * p.preload + PULSE_PER_CONTRACTILITY * p.contractility, PULSE_FACTOR_RANGE)
    * obstructionFactor(lesionId, p);
  const mean = diastolic + restPulse / 3 + MEAN_PER_AFTERLOAD * p.afterload;
  const dbp = Math.max(MIN_DIASTOLIC, mean - pulsePressure / 3);
  const sbp = dbp + pulsePressure;
  const restRate = Number.isFinite(bpm) && bpm > 0 ? bpm : DEFAULT_BPM;
  const target = { systolic: sbp, diastolic: dbp };
  return Object.freeze({
    vitals: Object.freeze({ hr: restRate * (1 + HR_GAIN * p.hr), sbp, dbp, pulsePressure }),
    carotid: Object.freeze({
      character: CHARACTER_FLAGS.find(([flag]) => flags.has(flag))?.[1] || 'normal',
      pressure: u => arterialWave(u, target, flags, 'ao')
    })
  });
}
