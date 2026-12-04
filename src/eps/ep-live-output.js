/*
 * Stimulator output and sensing of the live EP laboratory (Handbook 1.4A, p. 10). The stimulator delivers
 * constant-current pulses: a pulse captures only at or above the diastolic threshold of its pacing site
 * (lower at a longer pulse width), and the output is conventionally set at twice the threshold measured at
 * each site. Simple pacing is inhibited (a stimulus is withheld when the paced chamber was sensed within the
 * pacing cycle) or fixed (it is not, and competes with the intrinsic rhythm). Pure functions without
 * imports, so that ep-live-model.js can call stimFate when a stimulus is due.
 */

// Diastolic thresholds at a 2 ms pulse width (mA): teaching values. The handbook gives only the usual limits
// at 2 ms (USUAL_LIMIT_MA: atrium under 3 mA, ventricle under 2 mA) and that unusual sites such as the
// coronary sinus, diseased myocardium and antiarrhythmic drugs may need more (the CS here is above 2 mA).
export const THRESHOLD_2MS = Object.freeze({ hra: 0.8, cti: 1.0, 'cs-prox': 2.5, 'cs-78': 2.5, 'cs-56': 2.5, 'cs-34': 2.5, 'cs-dist': 2.5, rv: 0.6 });
export const USUAL_LIMIT_MA = Object.freeze({ atrium: 3, ventricle: 2 });
// Strength-duration curve (Lapicque: I = rheobase x (1 + chronaxie / pulse width)); the chronaxie is a
// teaching value, the handbook quotes thresholds at 2 ms only.
export const CHRONAXIE_MS = 0.5;
export const PULSE_WIDTHS = Object.freeze([0.5, 1, 2]);
export const OUTPUT_DEFAULTS = Object.freeze({ ma: 10, pw: 2 });
export const OUTPUT_RANGE = Object.freeze({ ma: Object.freeze([0.1, 20]) });
// Outputs of a threshold test, highest first (the run starts at the set output and steps down through these).
export const THRESHOLD_LADDER = Object.freeze([10, 8, 6, 5, 4, 3.5, 3, 2.5, 2, 1.8, 1.6, 1.4, 1.2, 1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1]);
export const PACING_MODES = Object.freeze(['fixed', 'inhibited']);
export const STEP_DIRECTIONS = Object.freeze(['down', 'up']);

const round1 = (x) => Math.round(x * 10) / 10;

/** Output (mA, rounded to 0.1 and clamped) and pulse width (one of PULSE_WIDTHS, else 2 ms). */
export function normalizeOutput({ ma, pw } = {}) {
  const [lo, hi] = OUTPUT_RANGE.ma, n = Number(ma);
  return { ma: Number.isFinite(n) && ma !== '' && ma != null ? round1(Math.min(hi, Math.max(lo, n))) : OUTPUT_DEFAULTS.ma, pw: PULSE_WIDTHS.includes(Number(pw)) ? Number(pw) : OUTPUT_DEFAULTS.pw };
}

/** Diastolic threshold (mA) of a pacing site at a pulse width (ms), null for an unknown site. */
export function thresholdAt(site, pw = OUTPUT_DEFAULTS.pw) {
  const at2 = THRESHOLD_2MS[site];
  if (at2 == null) return null;
  return round1(at2 * (1 + CHRONAXIE_MS / pw) / (1 + CHRONAXIE_MS / OUTPUT_DEFAULTS.pw));
}

/** True when a pulse of `ma` at `pw` ms reaches the site's threshold. */
export const capturesAt = (ma, site, pw = OUTPUT_DEFAULTS.pw) => round1(ma) >= (thresholdAt(site, pw) ?? 0);

/**
 * Stimuli with their output: each keeps its own `ma` (a threshold test) or takes the set one; sub marks a
 * pulse below the site's threshold (an artifact without capture in the model).
 */
export function withOutput(stims, output = OUTPUT_DEFAULTS) {
  const { ma, pw } = normalizeOutput(output);
  return stims.map((s) => { const own = s.ma ?? ma; return { ...s, ma: own, pw, sub: !capturesAt(own, s.site, pw) }; });
}

/** Outputs of a threshold test from `from` mA: the set output, then every ladder step below it. */
export function thresholdLadder(from) {
  const top = normalizeOutput({ ma: from }).ma;
  return [top, ...THRESHOLD_LADDER.filter((x) => x < top)];
}

/** The output the handbook recommends: twice the measured diastolic threshold. */
export const twiceThreshold = (threshold) => (threshold == null ? null : round1(2 * threshold));

/** The set output against a measured threshold: 'below' (no capture), 'under2x', 'ok', or null when not measured. */
export function outputAdvice(ma, threshold) {
  if (threshold == null) return null;
  return ma < threshold ? 'below' : ma < twiceThreshold(threshold) ? 'under2x' : 'ok';
}

/**
 * What happens to a stimulus due at t (the model calls this; `list` is the event log of the paced channel):
 * 'sub' below threshold (artifact, no capture), 'inhibit' when `demand` (the pacing cycle of inhibited
 * pacing) is set and the chamber was sensed within it (no stimulus), else 'pace'. Sensed: a local activation
 * of the chamber not from this site.
 */
export function stimFate(list, t, d = {}) {
  if (d.sub) return 'sub';
  if (!(d.demand > 0)) return 'pace';
  const type = d.site === 'rv' ? 'V' : 'A';
  return (list || []).some((e) => e.type === type && e.origin !== d.site && e.t <= t && e.t > t - d.demand) ? 'inhibit' : 'pace';
}
