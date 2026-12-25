// Ladder (Lewis) diagram model for the live ECG monitor. Pure and DOM-free.
// It mirrors the beat-slot rules of sampleConditionLeadMv: slot b covers beat
// phase u from b to b+1, and every event is "slot b at phase p". The same
// beat-phase mapping as the trace turns those phases into strip seconds, so the
// ladder shows what the trace draws.

export const QRS_PHASE = 0.30, DELTA_PHASE = 0.268, AVNRT_RETRO_PHASE = 0.326;
export const CHB_ATRIAL_RATIO = 1.73, CHB_P_PHASE = 0.2, FLUTTER_MIN_FR_SEC = 0.10;

const DEFAULT_PR_MS = 160, MS_PER_SEC = 1000;
// P onset to QRS onset equals the rhythm's PR in ms: onsets lie half a wave before each peak.
const QRS_ONSET_PHASE = 0.26, WPW_ONSET_PHASE = 0.225, P_HALF_WIDTH = 0.05, P_CENTRE_MIN = -0.15;
// Wenckebach PR of each beat in the 4:3 cycle (ms): it lengthens by smaller steps; the last P is blocked.
const MOBITZ1_PR_MS = Object.freeze([180, 240, 280, 310]), MOBITZ1_CYCLE = MOBITZ1_PR_MS.length;
const MOBITZ2_CYCLE = 3;
// Phase of each PVC peak in its own slot. Negative: the beat is premature and starts in the previous slot.
// The coupling interval is 0.6 R-R (QRS_PHASE - 1 + 0.6); the second beat of a couplet follows 0.6 R-R later.
const PVC_EARLY_PHASE = -0.10, PVC_SECOND_PHASE = -0.50;
const COUPLET_CYCLE = 7, COUPLET_PHASES = Object.freeze({ 3: PVC_EARLY_PHASE, 4: PVC_SECOND_PHASE });
const DEFAULT_FLUTTER_WAVES = 4;
const BISECT_STEPS = 48, BISECT_MARGIN = 0.25;

/** Beat slot and phase at strip time t; the exact mapping the trace uses. */
export function beatPhaseAt(tSec, rrSec, irregular) {
  const safeT = Math.max(0, tSec);
  const baseU = safeT / rrSec;
  // Strictly positive derivative du/d(baseU) = 1 + 0.238*cos(1.7*baseU) - 0.261*sin(2.9*baseU - 0.5) > 0.50
  const u = irregular
    ? baseU + 0.14 * Math.sin(baseU * 1.7) + 0.09 * Math.cos(baseU * 2.9 - 0.5)
    : baseU;
  const beatIdx = Math.floor(u);
  return Object.freeze({ beatIdx, phase: u - beatIdx });
}

const uAtBase = (baseU) => beatPhaseAt(baseU, 1, true);
const uValue = (baseU) => { const { beatIdx, phase } = uAtBase(baseU); return beatIdx + phase; };

/** Strip time (s) at which beat position u (slot + phase) is drawn, or null before the mapping starts. */
export function timeAtBeatPhase(u, rrSec, irregular) {
  if (!irregular) return u * rrSec;
  let lo = Math.max(0, u - BISECT_MARGIN), hi = u + BISECT_MARGIN;
  if (uValue(lo) > u) return null;
  for (let i = 0; i < BISECT_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (uValue(mid) < u) lo = mid; else hi = mid;
  }
  return ((lo + hi) / 2) * rrSec;
}

/** { ok: true } or { ok: false, reason } for rhythms the ladder cannot show faithfully. */
export function ladderSupport(cond) {
  const m = cond.morph || {};
  if (m.vfib || m.torsades || m.asystole) return Object.freeze({ ok: false, reason: 'chaotic' });
  if (m.flutter && !m.flutterWaves) return Object.freeze({ ok: false, reason: 'flutterUnmatched' });
  return Object.freeze({ ok: true });
}

/**
 * Beat phase of the sinus P peak, shared by the trace, the conduction band and the ladder.
 * A negative phase means the P wave starts at the end of the previous beat slot (long PR or fast rate).
 */
export function sinusPCentrePhase(cond, rrSec) {
  const m = cond.morph || {};
  return pCentreForPr(m, m.prMs || cond.pr || DEFAULT_PR_MS, rrSec);
}

const qrsOnsetPhase = (m) => (m.wpw ? WPW_ONSET_PHASE : QRS_ONSET_PHASE);

function pCentreForPr(m, prMs, rrSec) {
  return Math.max(P_CENTRE_MIN, qrsOnsetPhase(m) + P_HALF_WIDTH - prMs / MS_PER_SEC / rrSec);
}

/** P peak phase of beat slot b: the same for every beat, except in Mobitz I where the PR grows. */
export function atrialPCentrePhase(cond, b, rrSec) {
  const m = cond.morph || {};
  return m.mobitz1 ? pCentreForPr(m, MOBITZ1_PR_MS[b % MOBITZ1_CYCLE], rrSec) : sinusPCentrePhase(cond, rrSec);
}

/** PR (ms) that the trace draws. At fast rates the P cannot start earlier, so it is shorter than the rhythm's PR. */
export function drawnPrMs(cond, rrSec) {
  const onset = qrsOnsetPhase(cond.morph || {}) + P_HALF_WIDTH;
  return Math.round((onset - sinusPCentrePhase(cond, rrSec)) * rrSec * MS_PER_SEC);
}

/** Phase of the PVC peak of slot b, shared by the trace, the band and the ladder; null when the slot has no PVC. */
export function pvcCentrePhase(m, b) {
  if (m.bigeminy && b % 2 === 1) return PVC_EARLY_PHASE;
  return m.couplet ? COUPLET_PHASES[b % COUPLET_CYCLE] ?? null : null;
}
const isDroppedSlot = (m, b) => Boolean(
  (m.mobitz1 && b % MOBITZ1_CYCLE === MOBITZ1_CYCLE - 1)
  || (m.mobitz2 && b % MOBITZ2_CYCLE === MOBITZ2_CYCLE - 1)
  || (m.highGrade && b % m.highGrade !== 0));

const atrialEv = (u, kind, origin, fate, pair = null) => ({ u, kind, origin, fate, pair });
const ventricularEv = (u, origin, pair = null, deltaU) => ({ u, origin, pair, deltaU });
const slotOut = (atrial, ventricular) => ({ atrial, ventricular });

function chbSlot(b) {
  const first = Math.ceil(CHB_ATRIAL_RATIO * b - CHB_P_PHASE - 1e-9);
  const atrial = [];
  for (let k = first; (k + CHB_P_PHASE) / CHB_ATRIAL_RATIO < b + 1; k++) {
    atrial.push(atrialEv((k + CHB_P_PHASE) / CHB_ATRIAL_RATIO, 'p', 'sinus', 'dissociated'));
  }
  return slotOut(atrial, [ventricularEv(b + QRS_PHASE, 'escape')]);
}

const FLUTTER_EPS = 1e-9;                // absorbs float error at the FR threshold

// F waves run on across slots (b + j/n), so at fast rates the conducting F can lie in the previous slot.
function flutterSlot(m, b, rrSec) {
  const n = m.flutterWaves;
  const jc = Math.floor((QRS_PHASE - FLUTTER_MIN_FR_SEC / rrSec) * n + FLUTTER_EPS);
  const target = (j) => (j === jc ? b : jc < 0 && j === n + jc ? b + 1 : null);
  const atrial = Array.from({ length: n }, (_, j) => (target(j) === null
    ? atrialEv(b + j / n, 'F', 'flutter', 'blocked')
    : atrialEv(b + j / n, 'F', 'flutter', 'conducted', target(j))));
  return slotOut(atrial, [ventricularEv(b + QRS_PHASE, 'conducted', jc > -n ? b : null)]);
}

function pSlot(cond, m, b, rrSec) {
  const centre = atrialPCentrePhase(cond, b, rrSec);
  const origin = m.focalAt || m.mat ? 'ectopic' : 'sinus';
  if (isDroppedSlot(m, b)) return slotOut([atrialEv(b + centre, 'p', origin, 'blocked')], []);
  const deltaU = m.wpw ? b + DELTA_PHASE : undefined;
  return slotOut([atrialEv(b + centre, 'p', origin, 'conducted', b)], [ventricularEv(b + QRS_PHASE, 'conducted', b, deltaU)]);
}

/** Raw events of beat slot b (phases, not seconds), in the sampler's rule order. */
function slotEvents(cond, b, rrSec) {
  const m = cond.morph || {};
  const pvcPhase = pvcCentrePhase(m, b);
  if (pvcPhase !== null) return slotOut([], [ventricularEv(b + pvcPhase, 'ectopic')]);
  if (m.afib) return slotOut([], [ventricularEv(b + QRS_PHASE, m.regularEscape ? 'escape' : 'af')]);
  if (m.flutter) return flutterSlot(m, b, rrSec);
  if (m.chb) return chbSlot(b);
  if (m.vt) return slotOut([], [ventricularEv(b + QRS_PHASE, 'ectopic')]);
  if (m.avnrt) return slotOut([atrialEv(b + AVNRT_RETRO_PHASE, 'retro', 'reentry', 'retrograde', b)], [ventricularEv(b + QRS_PHASE, 'reentry', b)]);
  return pSlot(cond, m, b, rrSec);
}

const atrialModeOf = (m) => (m.afib ? 'fibrillation' : m.vt ? 'none' : 'discrete');

function timed(events, rrSec, irregular, fromSec, toSec) {
  return events
    .map((e) => ({ ...e, t: timeAtBeatPhase(e.u, rrSec, irregular) }))
    .filter((e) => e.t !== null && e.t >= fromSec && e.t <= toSec)
    .sort((x, y) => x.t - y.t);
}

function finalize(sortedA, sortedV, rrSec, irregular) {
  const vByPair = new Map(sortedV.flatMap((e, i) => (e.pair === null ? [] : [[e.pair, i]])));
  const aByPair = new Map(sortedA.flatMap((e, i) => (e.pair === null ? [] : [[e.pair, i]])));
  const atrial = sortedA.map(({ u, pair, ...rest }) => {
    const vIndex = pair === null ? undefined : vByPair.get(pair);
    return Object.freeze(vIndex === undefined ? rest : { ...rest, vIndex });
  });
  const ventricular = sortedV.map(({ u, pair, deltaU, ...rest }) => {
    const aIndex = pair === null ? undefined : aByPair.get(pair);
    const deltaT = deltaU === undefined ? null : timeAtBeatPhase(deltaU, rrSec, irregular);
    return Object.freeze({ ...rest, ...(aIndex === undefined ? {} : { aIndex }), ...(deltaT === null ? {} : { deltaT }) });
  });
  return { atrial: Object.freeze(atrial), ventricular: Object.freeze(ventricular) };
}

/** Atrial and ventricular events whose time falls in [fromSec, toSec]. */
export function buildSimLadder(cond, { rrSec, fromSec, toSec }) {
  const support = ladderSupport(cond);
  if (!support.ok) {
    return Object.freeze({ supported: false, reason: support.reason, atrialMode: 'none', atrial: Object.freeze([]), ventricular: Object.freeze([]) });
  }
  const m = cond.morph || {};
  const irregular = Boolean(m.irregular);
  const first = Math.max(0, beatPhaseAt(fromSec, rrSec, irregular).beatIdx - 1);
  const last = beatPhaseAt(toSec, rrSec, irregular).beatIdx + 1;
  const slots = Array.from({ length: last - first + 1 }, (_, i) => slotEvents(cond, first + i, rrSec));
  const sortedA = timed(slots.flatMap((s) => s.atrial), rrSec, irregular, fromSec, toSec);
  const sortedV = timed(slots.flatMap((s) => s.ventricular), rrSec, irregular, fromSec, toSec);
  return Object.freeze({ supported: true, atrialMode: atrialModeOf(m), ...finalize(sortedA, sortedV, rrSec, irregular) });
}
