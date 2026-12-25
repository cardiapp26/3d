/**
 * Programmable values offered by the generic follow-up programmer (cied/#/followup). Designed
 * teaching lists in the usual ranges of pacemakers; not the steps of any manufacturer.
 */
export const OPTIONS = Object.freeze({
  output: Object.freeze([0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 7.0, 7.5]),
  pw: Object.freeze([0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.0, 1.5]),
  sensA: Object.freeze([0.25, 0.3, 0.5, 0.75, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0]),
  sensV: Object.freeze([0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0, 6.0, 8.0]),
  lowerRate: Object.freeze(Array.from({ length: 19 }, (_, i) => 30 + i * 5)),
  avDelay: Object.freeze(Array.from({ length: 21 }, (_, i) => 100 + i * 10))
});

/** Modes offered per device type. */
export const DEVICE_MODES = Object.freeze({
  dual: Object.freeze(['DDD', 'DDI', 'VVI', 'AAI', 'VOO']),
  single: Object.freeze(['VVI', 'VOO'])
});

/** Highest programmable output (V). */
export const MAX_OUTPUT = OPTIONS.output[OPTIONS.output.length - 1];

/**
 * Emergency VVI: high output ventricular pacing that works at any time. Designed teaching values.
 * @param {object} settings current settings (sensitivities kept)
 */
export function emergencySettings(settings) {
  return Object.freeze({ ...settings, mode: 'VVI', lowerRate: 70, v: Object.freeze({ ...settings.v, output: MAX_OUTPUT, pw: 1.0 }) });
}

/** Sensitivity options of a chamber. */
export const sensOptions = (chamber) => (chamber === 'a' ? OPTIONS.sensA : OPTIONS.sensV);
