/**
 * Scoring of a follow-up check (cied/#/followup). Pure: the case and what the learner did in,
 * the score items out. Weights and margins are designed teaching rules:
 * - output at least twice the voltage threshold at the programmed pulse width;
 * - sensitivity at most half the measured P or R wave, and above any oversensed T wave.
 */
import { chambersOf } from './fu-cases.mjs';
import { thresholdAt } from './fu-model.mjs';
import { OPTIONS, MAX_OUTPUT, sensOptions } from './fu-options.mjs';

export const WEIGHTS = Object.freeze({ findings: 25, thresholds: 15, sensing: 10, asystole: 10, outputMargin: 15, sensingMargin: 10, handling: 15 });
export const SAFETY_FACTOR = 2;
export const SENSING_FACTOR = 2;
/** Asystole during tests: full marks up to the first value, none from the second (ms). */
export const ASYSTOLE_LIMITS = Object.freeze({ free: 3000, zero: 8000 });
const HANDLING_PICK_SHARE = 10;
const PACES = Object.freeze({ a: ['DDD', 'DDI', 'AAI'], v: ['DDD', 'DDI', 'VVI', 'VOO'] });
const SENSES = Object.freeze({ a: ['DDD', 'DDI', 'AAI'], v: ['DDD', 'DDI', 'VVI'] });

const round = (x) => Math.round(x);
const share = (ok, n, weight) => (n === 0 ? weight : round((weight * ok) / n));
const intrinsic = (c, ch) => (ch === 'a' ? Boolean(c.patient.rhythm.sinusRate) : c.patient.rhythm.pr !== null || Boolean(c.patient.rhythm.escapeRate));
const usable = (c) => chambersOf(c).filter((ch) => !c.unusable.includes(ch));

/** Picks against required and acceptable ids: share of the weight (wrong picks subtract). */
export function pickScore(picks, { required, acceptable }, weight) {
  const set = new Set(picks);
  const hits = required.filter((id) => set.has(id)).length;
  const wrong = [...set].filter((id) => !required.includes(id) && !acceptable.includes(id)).length;
  return round((weight * Math.max(0, hits - wrong)) / required.length);
}

/** Output margin of one chamber: { ok, need } (need in V at the programmed pulse width). */
export function outputMargin(c, settings, ch) {
  const need = SAFETY_FACTOR * thresholdAt(c.patient.leads[ch].threshold, settings[ch].pw);
  return { ok: settings[ch].output + 1e-9 >= need, need };
}

/** Sensing margin of one chamber: { ok, maxSens, minSens }. */
export function sensingMargin(c, settings, ch) {
  const lead = c.patient.leads[ch];
  const maxSens = intrinsic(c, ch) ? lead.amplitude / SENSING_FACTOR : Infinity;
  const minSens = ch === 'v' && lead.tAmp ? lead.tAmp : 0;
  const sens = settings[ch].sens;
  return { ok: sens <= maxSens + 1e-9 && sens > minSens, maxSens, minSens };
}

const measuredOk = (result, statuses) => Boolean(result && statuses.includes(result.status));

function asystolePoints(ms) {
  if (ms <= ASYSTOLE_LIMITS.free) return WEIGHTS.asystole;
  if (ms >= ASYSTOLE_LIMITS.zero) return 0;
  return round(WEIGHTS.asystole * (ASYSTOLE_LIMITS.zero - ms) / (ASYSTOLE_LIMITS.zero - ASYSTOLE_LIMITS.free));
}

function requirementMet(c, settings) {
  const r = c.require;
  if (!r) return true;
  if (r.modeIn && !r.modeIn.includes(settings.mode)) return false;
  return !(r.avDelayMin && settings.avDelay < r.avDelayMin);
}

/**
 * Score a finished check.
 * @param {object} c case (fu-cases.mjs)
 * @param {{ findings: string[], handling: string[], measured: object, asystoleMs: number, settings: object }} session
 *   measured: { a: { threshold, sensing }, v: { threshold, sensing } } with test results (fu-tests.mjs)
 * @returns {{ total: number, max: number, items: { id: string, points: number, max: number, ok: boolean }[] }}
 */
export function scoreCheck(c, session) {
  const chambers = chambersOf(c);
  const s = session.settings;
  const measured = (ch) => session.measured?.[ch] || {};
  const paced = usable(c).filter((ch) => PACES[ch].includes(s.mode));
  const sensed = usable(c).filter((ch) => SENSES[ch].includes(s.mode));
  const thresholdsOk = chambers.filter((ch) => measuredOk(measured(ch).threshold, ['measured', 'noCapture'])).length;
  const sensingOk = chambers.filter((ch) => measuredOk(measured(ch).sensing, ['measured', 'notMeasurable'])).length;
  const marginOk = paced.filter((ch) => outputMargin(c, s, ch).ok).length;
  const sensMarginOk = sensed.filter((ch) => sensingMargin(c, s, ch).ok).length;
  const handling = pickScore(session.handling, c.handling, HANDLING_PICK_SHARE) + (requirementMet(c, s) ? WEIGHTS.handling - HANDLING_PICK_SHARE : 0);
  const items = [
    { id: 'findings', points: pickScore(session.findings, c.findings, WEIGHTS.findings) },
    { id: 'thresholds', points: share(thresholdsOk, chambers.length, WEIGHTS.thresholds) },
    { id: 'sensing', points: share(sensingOk, chambers.length, WEIGHTS.sensing) },
    { id: 'asystole', points: asystolePoints(session.asystoleMs || 0) },
    { id: 'outputMargin', points: share(marginOk, paced.length, WEIGHTS.outputMargin) },
    { id: 'sensingMargin', points: share(sensMarginOk, sensed.length, WEIGHTS.sensingMargin) },
    { id: 'handling', points: handling }
  ].map((item) => Object.freeze({ ...item, max: WEIGHTS[item.id], ok: item.points === WEIGHTS[item.id] }));
  return Object.freeze({ total: items.reduce((a, b) => a + b.points, 0), max: 100, items: Object.freeze(items) });
}

const smallestAtLeast = (list, x) => list.find((v) => v + 1e-9 >= x) ?? null;

function suggestedOutput(c, chamberSettings, ch) {
  const lead = c.patient.leads[ch];
  const keep = { ...chamberSettings, pw: chamberSettings.pw };
  for (const pw of [chamberSettings.pw, 0.4, 1.0]) {
    const need = SAFETY_FACTOR * thresholdAt(lead.threshold, pw);
    const output = smallestAtLeast(OPTIONS.output, Math.max(need, chamberSettings.output));
    if (output !== null && output <= MAX_OUTPUT) return { ...keep, pw, output: chamberSettings.output >= need ? chamberSettings.output : output };
  }
  return keep;
}

function suggestedSens(c, chamberSettings, ch) {
  const probe = { [ch]: chamberSettings };
  const m = sensingMargin(c, probe, ch);
  if (m.ok) return chamberSettings;
  const fits = sensOptions(ch).filter((v) => v <= m.maxSens + 1e-9 && v > m.minSens);
  return fits.length ? { ...chamberSettings, sens: fits[fits.length - 1] } : chamberSettings;
}

/**
 * A correct end state for the case (shown after the reveal): programmed settings with the
 * outputs and sensitivities brought to the teaching margins and the case requirement met.
 * @param {object} c case
 * @returns {object} settings
 */
export function suggestedSettings(c) {
  const base = c.programmed;
  const next = { ...base };
  for (const ch of usable(c)) next[ch] = suggestedSens(c, suggestedOutput(c, base[ch], ch), ch);
  if (c.require?.modeIn && !c.require.modeIn.includes(next.mode)) next.mode = c.require.modeIn[0];
  if (c.require?.avDelayMin) next.avDelay = Math.max(next.avDelay, c.require.avDelayMin);
  return Object.freeze(next);
}
