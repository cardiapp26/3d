// Phonocardiogram model of the physical examination module: heart sound events
// and murmur envelopes on the shared cardiac clock (physiologic phase u), for a
// finding in a physiologic state. Pure, no DOM access; the sound engine and
// every phonocardiogram strip sample these functions.

import { CYCLE_SYNC as S } from './cardiac-cycle.js';
import { FINDINGS, gradeFor, responseScore } from './exam-findings.js';

const MID_SYSTOLE = (S.ejectionStart + S.ivrStart) / 2;
const FIXED_SPLIT = 0.055;      // ASD: wide, the same in both phases of breathing
const KNOCK_PHASE = 0.05;       // pericardial knock: after the opening snap time (0.03), before an S3 (0.08)
const MUFFLED = 0.35;           // heart sounds through a large effusion

/** MVP click phase: mid-systole at rest, earlier as the LV gets smaller. */
export function mvpClickPhase(physio) {
  const click = MID_SYSTOLE + 0.09 * physio.lvSize;
  return Math.min(S.ivrStart - 0.06, Math.max(S.ivcStart + 0.05, click));
}

/**
 * Heart sounds (u, relative loudness 0..1, label) for a finding in a state.
 * S2 splitting widens with inspiration (P2 later), except the fixed split of
 * an atrial septal defect. A pericardial effusion muffles every sound.
 */
export function heartSoundEvents(findingId, physio, { rhythm = 'sinus' } = {}) {
  const finding = FINDINGS[findingId];
  const sounds = new Set(finding?.sounds || []);
  const split = sounds.has('fixed_split') ? FIXED_SPLIT
    : sounds.has('wide_split') ? 0.05 + 0.02 * Math.max(0, physio.rightReturn) : 0.012 + 0.03 * Math.max(0, physio.rightReturn);
  const events = [
    { u: S.avClosed, amp: sounds.has('loud_S1') ? 1 : sounds.has('soft_S1') ? 0.22 : 0.8, label: 'S1', width: 0.012 },
    { u: S.ivrStart, amp: sounds.has('soft_A2') ? 0.35 : 0.75, label: 'A2', width: 0.01 },
    { u: S.ivrStart + split, amp: sounds.has('loud_P2') ? 0.85 : 0.45, label: 'P2', width: 0.009 }
  ];
  if (sounds.has('S3')) events.push({ u: 0.08, amp: 0.35 + 0.2 * Math.max(0, physio.proximity), label: 'S3', width: 0.012 });
  if (sounds.has('S4') && rhythm !== 'afib') events.push({ u: 0.41, amp: 0.35 + 0.2 * Math.max(0, physio.proximity), label: 'S4', width: 0.01 });
  if (sounds.has('opening_snap')) events.push({ u: 0.03, amp: 0.6, label: 'OS', width: 0.006 });
  if (sounds.has('click')) events.push({ u: mvpClickPhase(physio), amp: 0.55, label: 'C', width: 0.006 });
  if (sounds.has('ejection_click')) events.push({ u: S.ejectionStart + 0.012, amp: 0.5 - 0.3 * Math.max(0, physio.rightReturn), label: 'EC', width: 0.006 });
  if (sounds.has('knock')) events.push({ u: KNOCK_PHASE, amp: 0.6, label: 'K', width: 0.007 });
  return sounds.has('muffled') ? events.map(event => ({ ...event, amp: event.amp * MUFFLED })) : events;
}

const bell = (u, center, width) => Math.exp(-(((u - center) / width) ** 2));
const EJECTION_START = S.ejectionStart + 0.01;
const SYSTOLE_END = S.ivrStart - 0.005;

/** Crescendo-decrescendo ejection shape (0..1) peaking at `peak`. */
function ejectionShape(uu, peak) {
  if (uu < EJECTION_START || uu > SYSTOLE_END) return 0;
  const width = uu < peak ? peak - EJECTION_START : SYSTOLE_END - peak;
  return (1 - Math.abs(uu - peak) / width) ** 1.3;
}

/** Linear decrescendo (0..1) starting at `start` and lasting `span` (phase units). */
function decrescendo(uu, start, span) {
  const t = uu >= start ? uu - start : uu + 1 - start;
  return t <= span ? 1 - t / span : 0;
}

/** Early systolic decrescendo (acute MR): starts with S1, stops after `span`, a short attack. */
function earlySystolicShape(uu, span) {
  const start = S.avClosed + 0.004;
  if (uu < start || uu > start + span) return 0;
  const t = (uu - start) / span;
  return Math.min(1, t / 0.04) * (1 - t) ** 1.2;
}

/** Diastolic rumble (0..1): decrescendo after valve opening, presystolic accentuation in sinus rhythm. */
function rumbleShape(uu, rhythm) {
  if (uu < 0.035 || uu >= S.avClosed) return 0;
  const early = uu < 0.32 ? 1 - 0.6 * (uu - 0.035) / 0.285 : 0.4;
  const presystolic = rhythm === 'afib' ? 0 : 0.8 * bell(uu, 0.425, 0.03);
  return Math.min(1, early + presystolic);
}

/**
 * Pericardial friction rub (0..1): atrial systole, ventricular systole (the
 * loudest) and rapid early filling. The atrial component is lost in AF.
 */
function rubShape(uu, rhythm) {
  const part = (center, width, height) => (Math.abs(uu - center) < 2.2 * width ? height * bell(uu, center, width) : 0);
  return (rhythm === 'afib' ? 0 : part(0.40, 0.022, 0.6)) + part(0.68, 0.06, 1) + part(0.06, 0.028, 0.7);
}

/**
 * Murmur envelope (0..1) at phase u for a finding in a physiologic state,
 * scaled by its current Levine grade (grade 6 = 1).
 */
export function murmurEnvelope(findingId, u, physio, { rhythm = 'sinus' } = {}) {
  const finding = FINDINGS[findingId];
  if (!finding) return 0;
  const uu = ((u % 1) + 1) % 1;
  const score = responseScore(findingId, physio);
  const grade = gradeFor(finding, score);
  const level = grade / 6;
  // A soft systolic flow murmur rides along (acute AR), scaled with the main murmur.
  const flow = finding.flowGrade ? (finding.flowGrade / 6) * (grade / finding.grade) * ejectionShape(uu, 0.64) : 0;
  // A diastolic flow rumble across the tricuspid valve rides along (large left-to-right atrial shunt).
  const inflow = finding.diastolicFlowGrade ? (finding.diastolicFlowGrade / 6) * (grade / finding.grade) * rumbleShape(uu, rhythm) : 0;
  return flow + inflow + mainEnvelope(finding, uu, physio, { score, level, rhythm });
}

function mainEnvelope(finding, uu, physio, { score, level, rhythm }) {
  switch (finding.shape) {
    case 'ejection': {
      // Dynamic obstruction and severe stenosis peak later as they worsen.
      const peak = Math.min(SYSTOLE_END - 0.04, finding.peak + (finding.lvot ? 0.03 * Math.max(0, score) : 0));
      return level * ejectionShape(uu, peak);
    }
    case 'early-systolic':
      return level * earlySystolicShape(uu, finding.span);
    case 'holosystolic':
      return uu >= S.avClosed + 0.004 && uu <= S.ivrStart ? level * 0.9 : 0;
    case 'late-systolic': {
      const click = mvpClickPhase(physio);
      return uu >= click && uu <= S.ivrStart ? level * (0.6 + 0.4 * (uu - click) / (S.ivrStart - click)) : 0;
    }
    case 'early-diastolic':
    case 'short-early-diastolic':
      return level * decrescendo(uu, S.ivrStart, finding.span || 0.42);
    case 'rumble':
      return level * rumbleShape(uu, rhythm);
    case 'rub':
      return level * rubShape(uu, rhythm);
    default:
      return 0;
  }
}
