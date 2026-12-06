import { SIM_CASES, simMeasures } from './ep-maneuver-sim.js';
import { svtRun } from './ep-beats.js';
import { ref, cal, measure } from './ep-cases.js';

/*
 * Narrow QRS tachycardia task (research/EASY_ECG_EP_OZGUN_GELISTIRME_RAPORU.md,
 * phase B; rules and sources: research/EP_FAZ_BCD_KAYNAK_STORYBOARD.md). The
 * case is hidden; the learner reads the tachycardia recording and delivers
 * maneuvers (ep-maneuver-sim.js). Every piece of evidence is classified
 * against each candidate mechanism from its measured events: supports,
 * against (argues against, does not exclude), neutral (does not exclude) or
 * uninterpretable. Nothing turns one observation into a diagnosis; an invalid
 * precondition (no capture, His not refractory, pacing not faster than the
 * tachycardia, termination, direct atrial capture) classifies as
 * uninterpretable for every mechanism. Pure and deterministic.
 */

// focal-at-csos is a hidden case with no catalog entry: the CS ostium AT that the csOstiumTrap note names
// (Handbook 6.7A); only the A-A-V response after ventricular overdrive separates it in this task.
export const TASK_CASES = Object.freeze(['avnrt-typical', 'avnrt-atypical', 'ap-left-lateral', 'ap-inf-paraseptal', 'ap-parahisian', 'pjrt', 'focal-at', 'focal-at-csos']);
// Junctional (focal, automatic) tachycardia is the fourth narrow QRS mechanism with a concentric sequence
// (Handbook 6.4E, 9.2): offered as an answer and classified in the ledger like the others.
export const MECHANISMS = Object.freeze(['avnrt-typical', 'avnrt-atypical', 'avrt', 'pjrt', 'focal-at', 'jet']);
export const EVIDENCE_STATES = Object.freeze(['supports', 'against', 'neutral', 'uninterpretable']);
/** Mechanism of each task case (PJRT is an orthodromic AVRT over a decremental pathway). */
export const TASK_ANSWER = Object.freeze({
  'avnrt-typical': 'avnrt-typical', 'avnrt-atypical': 'avnrt-atypical', 'ap-left-lateral': 'avrt',
  'ap-inf-paraseptal': 'avrt', 'ap-parahisian': 'avrt', pjrt: 'pjrt', 'focal-at': 'focal-at', 'focal-at-csos': 'focal-at'
});
/** Septal VA below this argues against an orthodromic AVRT (source B1). */
export const SEPTAL_VA = 70;
/** Classic ventricular overdrive values from the septal pathway comparison (source R12); not strict cutoffs. */
export const PPI_TCL = 115;
export const SA_VA = 85;

const ECCENTRIC = Object.freeze(['cs-12', 'cs-34', 'cs-56']);
const CS_OSTIUM = Object.freeze(['cs-910', 'abl-d']);
const HIS = Object.freeze(['his-p', 'his-d']);

const all = (state) => Object.fromEntries(MECHANISMS.map((m) => [m, state]));

/** Deterministic order of the task cases for a seed (mulberry32 shuffle). */
export function taskOrder(seed = 1) {
  let a = seed >>> 0;
  const random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...TASK_CASES];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// The roving ablation catheter is not placed yet: its position at the target would give the answer away.
const channelsOf = (model) => model.channels.filter((ch) => ch !== 'abl-d');

/** Earliest atrial channel of a case's retrograde (or focal) sequence among the recorded channels. */
function earliestChannel(model) {
  const channels = channelsOf(model);
  return Object.entries(model.a).filter(([ch]) => channels.includes(ch)).reduce((best, e) => (e[1] < best[1] ? e : best))[0];
}

/**
 * The tachycardia recording of a hidden case: four beats, with TCL, septal
 * VA (His channel) and VA to the earliest A measured from the events.
 */
export function taskBaseline(caseId) {
  const model = SIM_CASES[caseId];
  if (!model) return null;
  const vs = [150, 150 + model.tcl, 150 + 2 * model.tcl, 150 + 3 * model.tcl];
  const channels = channelsOf(model);
  const offsets = Object.fromEntries(Object.entries(model.a).filter(([ch]) => channels.includes(ch)));
  const events = svtRun(vs, offsets);
  const first = earliestChannel(model);
  const calipers = [
    cal('TCL', ref('his-d', 'V', 1), ref('his-d', 'V', 2)),
    cal('VA (His)', ref('his-d', 'V', 1), ref('his-d', 'A', 1), 'his-d'),
    ...(first !== 'his-d' ? [cal('VA (min)', ref('his-d', 'V', 1), ref(first, 'A', 1), first)] : [])
  ];
  return deepFreeze({
    id: `task:${caseId}:baseline`, caseId, section: 'diagnosis', lab: 'task', maneuver: null,
    channels, markers: [], calipers, windowMs: vs[3] + Math.max(...Object.values(offsets)) + 120,
    events, result: null, reason: 'baseline', earliest: first, teachingNumbers: {}, simulated: true,
    ...(model.mechanism ? { mechanism: model.mechanism } : {})
  });
}

/**
 * A recording as the task shows it: the roving ablation catheter removed from
 * the channels, the events and the calipers (its presence or position would
 * give the case away), tagged lab 'task'.
 */
export function taskView(recording) {
  if (!recording) return null;
  const events = Object.fromEntries(Object.entries(recording.events).filter(([ch]) => ch !== 'abl-d'));
  const calipers = recording.calipers.filter((c) => c.a.ch !== 'abl-d' && c.b.ch !== 'abl-d');
  return deepFreeze({ ...recording, lab: 'task', channels: recording.channels.filter((ch) => ch !== 'abl-d'), events, calipers });
}

function baselineEvidence(recording) {
  const m = Object.fromEntries(recording.calipers.map((c) => [c.label, measure(recording, c)]));
  const va = m['VA (His)'];
  const first = recording.earliest;
  const states = all('neutral');
  const notes = [];
  if (va < SEPTAL_VA) {
    Object.assign(states, { 'avnrt-typical': 'supports', 'avnrt-atypical': 'against', avrt: 'against', pjrt: 'against' });
    notes.push('shortSeptalVa');
  } else {
    states['avnrt-typical'] = 'against';
    notes.push('septalVaLong');
  }
  // A junctional focus activates the atria retrogradely (concentric): an eccentric or a high-to-low
  // sequence argues against it (Handbook 9.2, 9.1 p. 230).
  if (ECCENTRIC.includes(first)) {
    Object.assign(states, { avrt: 'supports', jet: 'against' });
    notes.push('eccentric');
  } else if (first === 'hra') {
    Object.assign(states, { 'focal-at': 'supports', 'avnrt-atypical': 'against', pjrt: 'against', jet: 'against' });
    notes.push('hraEarliest');
  } else if (va >= SEPTAL_VA && CS_OSTIUM.includes(first)) {
    notes.push('csOstiumTrap');
  } else if (va >= SEPTAL_VA && HIS.includes(first)) {
    notes.push('septalEarliest');
  }
  return { kind: 'baseline', measures: m, first, states, notes };
}

// A His-refractory PVC that moves the A: retrograde conduction outside the node (Handbook 6.6A-B).
const PVC_ADVANCED = Object.freeze({ avrt: 'supports', 'avnrt-typical': 'against', 'avnrt-atypical': 'against', jet: 'against' });
const PVC_DELAYED = Object.freeze({ pjrt: 'supports', 'avnrt-typical': 'against', 'avnrt-atypical': 'against', jet: 'against' });

/*
 * Differential ventricular pacing in sinus rhythm (Handbook 5.6A-C): a nodal response (longer S-A from the
 * base, no LV accentuation) argues against a pathway but does not exclude one; a shorter or equal base S-A
 * favors a right-sided or septal pathway, an accentuated LV S-A a left-sided one. A pathway found this way
 * may still be a bystander, so the nodal and atrial mechanisms stay neutral.
 */
const DIFF_PACE_STATES = Object.freeze({
  diffNodal: { avrt: 'against', pjrt: 'against' },
  diffPathway: { avrt: 'supports', pjrt: 'supports' },
  diffLeftPathway: { avrt: 'supports' }
});

function pvcScanStates(recording) {
  if (recording.reason === 'scanDelayed') return PVC_DELAYED;
  // Advancement counts only while the His is refractory; a more premature PVC can reach the circuit over
  // the His (PEI above 120 ms even in AVNRT, Handbook 6.6C).
  return recording.feedback?.aAdvanced && recording.feedback?.hisRefractory ? PVC_ADVANCED : {};
}

function overdriveStates(reason) {
  if (reason === 'AAV') return { 'focal-at': 'supports', 'avnrt-typical': 'against', 'avnrt-atypical': 'against', avrt: 'against', pjrt: 'against', jet: 'against' };
  // Ventricle paced faster while the tachycardia goes on (Handbook 6.4D): the ventricle is not in the circuit.
  if (reason === 'vDissociated') return { avrt: 'against', pjrt: 'against' };
  return {};
}

function maneuverEvidence(recording) {
  const m = simMeasures(recording);
  const reason = recording.reason;
  const states = all('neutral');
  const notes = [reason];
  if (recording.result !== 'valid') return { kind: recording.maneuver, measures: m, states: all('uninterpretable'), notes };
  if (recording.maneuver === 'his-pvc') {
    if (reason === 'aAdvanced') Object.assign(states, PVC_ADVANCED);
    if (reason === 'aDelayed') Object.assign(states, PVC_DELAYED);
  } else if (recording.maneuver === 'pvc-scan') {
    Object.assign(states, pvcScanStates(recording));
  } else if (recording.maneuver === 'diff-v-pace') {
    Object.assign(states, DIFF_PACE_STATES[reason] || {});
  } else if (recording.maneuver === 'v-overdrive') {
    Object.assign(states, overdriveStates(reason));
    if (reason === 'VAV') {
      states['focal-at'] = 'against';
      const ppi = m.PPI - m.TCL, sava = m.SA - m.VA;
      if (ppi > PPI_TCL && sava > SA_VA) {
        Object.assign(states, { 'avnrt-typical': 'supports', 'avnrt-atypical': 'supports', avrt: 'against', pjrt: 'against' });
        notes.push('overdriveNodal');
      } else if (ppi <= PPI_TCL && sava <= SA_VA) {
        Object.assign(states, { avrt: 'supports', pjrt: 'supports', 'avnrt-typical': 'against', 'avnrt-atypical': 'against' });
        notes.push('overdrivePathway');
      } else {
        notes.push('overdriveMixed');
      }
    }
  } else if (recording.maneuver === 'para-his') {
    if (reason === 'extranodal') states.avrt = 'supports';
  }
  return { kind: recording.maneuver, measures: m, states, notes };
}

/** Classify one task recording (the baseline or a delivered maneuver). */
export function classifyEvidence(recording) {
  if (!recording) return null;
  return recording.reason === 'baseline' ? baselineEvidence(recording) : maneuverEvidence(recording);
}

/**
 * Grade the learner's mechanism: 'correct', 'partial' (orthodromic AVRT for
 * PJRT: right family, the decremental pathway not named) or 'incorrect';
 * support: how many pieces of evidence supported the true mechanism.
 */
export function gradeTask(caseId, answer, evidence = []) {
  const key = TASK_ANSWER[caseId];
  const grade = answer === key ? 'correct' : key === 'pjrt' && answer === 'avrt' ? 'partial' : 'incorrect';
  const support = evidence.filter((e) => e?.states?.[key] === 'supports').length;
  const against = evidence.filter((e) => e?.states?.[key] === 'against').length;
  return { key, grade, support, against };
}

/*
 * Reading order of an unknown tracing (Handbook 9.1, G. J. Klein): from the general to the specific, the
 * surface ECG before the intracardiac records, then the A to V relationship, the atrial and the ventricular
 * activation sequence, the His and the apparent HV and VA, a hypothesis (the differential list of 9.2),
 * and whether it explains every beat, with special attention to transitions (onset, termination, a change
 * of cycle length or QRS). Every answer is read from the strip's events; a step opens only when the one
 * before it is answered correctly, so the diagnosis cannot be reached by skipping.
 */
export const READING_STEPS = Object.freeze(['surface', 'av', 'atrial', 'ventricular', 'his', 'hypothesis', 'beats']);
export const READING_OPTIONS = Object.freeze({
  surface: Object.freeze(['narrow', 'wide', 'preexcited']),
  av: Object.freeze(['equal', 'aMore', 'vMore']),
  atrial: Object.freeze(['high', 'concentric', 'eccentric', 'none']),
  ventricular: Object.freeze(['apex', 'septal', 'lvBase']),
  his: Object.freeze(['normal', 'long', 'short', 'none']),
  hypothesis: Object.freeze(['paced', 'wide', 'aMore', 'vMore', 'highToLow', 'concentric', 'eccentric'])
});
/** Normal HV (Handbook 9.3). */
export const HV_NORMAL = Object.freeze({ min: 35, max: 55 });
/** A beat-to-beat cycle change of at least this much is a transition (teaching value; the handbook gives none). */
export const CL_TRANSITION_MS = 20;
// Surface QRS width of the beat builders: sigma 8 narrow, 16 wide (ep-beats.js surfaceBeat).
const WIDE_SIGMA = 10;
const SURFACE_CH = Object.freeze(['ecg-ii', 'ecg-v1', 'ecg-i']);
const BEAT_CH = Object.freeze([...SURFACE_CH, 'rv', 'his-d', 'his-p']);
const ATRIAL_CLASS = Object.freeze({
  hra: 'high', 'his-p': 'concentric', 'his-3': 'concentric', 'his-2': 'concentric', 'his-d': 'concentric', 'cs-910': 'concentric',
  'cs-78': 'eccentric', 'cs-56': 'eccentric', 'cs-34': 'eccentric', 'cs-12': 'eccentric',
  // Halo bipoles lie on the tricuspid ring away from the AV node region.
  'halo-910': 'eccentric', 'halo-78': 'eccentric', 'halo-56': 'eccentric', 'halo-34': 'eccentric', 'halo-12': 'eccentric'
});
const V_PACE_CH = Object.freeze(['rv', 'rva', 'lv-sep-b', 'lv-sep-a']);
/**
 * An HRA-first A that follows its V within this share of the cycle (1:1, or every V paced) reads as
 * retrograde: a right-sided pathway, eccentric (Handbook 5.3, Tracing 5.3b); later it reads as high to low
 * (sinus or a high focus). Teaching value that separates the strips here, not a published cutoff.
 */
export const RETRO_SHARE = 0.4;
const V_REGION = Object.freeze({
  rv: 'apex', rva: 'apex', 'his-p': 'septal', 'his-3': 'septal', 'his-2': 'septal', 'his-d': 'septal', 'lv-sep-b': 'septal', 'lv-sep-a': 'septal',
  'cs-910': 'lvBase', 'cs-78': 'lvBase', 'cs-56': 'lvBase', 'cs-34': 'lvBase', 'cs-12': 'lvBase'
});
const A_WINDOW = 100;   // the same atrial activation on other channels lies within this of the anchor A

const typed = (recording, ch, type) => (recording.events[ch] || []).filter((e) => e.type === type && !e.retro);
const between = (list, from, to) => list.filter((e) => e.t > from && e.t <= to);
// Most frequent value; a tie goes to the value seen last (the established rhythm after an onset).
function mode(values) {
  const count = new Map();
  values.forEach((v) => count.set(v, (count.get(v) || 0) + 1));
  const best = Math.max(0, ...count.values());
  return values.filter((v) => count.get(v) === best).at(-1) ?? null;
}

function beatTimes(recording) {
  const ch = BEAT_CH.find((c) => typed(recording, c, 'V').length);
  return ch ? typed(recording, ch, 'V').map((e) => e.t).sort((a, b) => a - b) : [];
}

function beatQrs(recording, t) {
  const ch = SURFACE_CH.find((c) => typed(recording, c, 'V').length);
  if (!ch) return 'narrow';
  const v = typed(recording, ch, 'V').reduce((best, e) => (Math.abs(e.t - t) < Math.abs(best.t - t) ? e : best));
  if (SURFACE_CH.some((c) => typed(recording, c, 'delta').some((d) => d.t >= t - 80 && d.t <= t))) return 'preexcited';
  return v.sigma > WIDE_SIGMA ? 'wide' : 'narrow';
}

/** The atrial channel with the most A deflections: the A count and the anchors of the sequence. */
function atrialReference(recording) {
  const counts = Object.keys(ATRIAL_CLASS).map((ch) => [ch, typed(recording, ch, 'A').filter((e) => !e.far).length]);
  const [ch, n] = counts.reduce((best, c) => (c[1] > best[1] ? c : best), [null, 0]);
  return n ? ch : null;
}

// The beats with the stimulus, QRS and A count of each; the main rhythm is the longest run of unpaced beats.
function beatList(recording, aRef) {
  const times = beatTimes(recording);
  const stimuli = (channels) => Object.entries(recording.events).filter(([ch]) => channels.includes(ch)).flatMap(([, list]) => list).filter((e) => e.type === 'S' && !e.far && e.stim !== 'far').map((e) => e.t);
  const stims = stimuli(Object.keys(recording.events)), vStims = stimuli(V_PACE_CH);
  const aList = aRef ? typed(recording, aRef, 'A').filter((e) => !e.far) : [];
  return times.map((t, k) => {
    const prev = k ? times[k - 1] : t - 400;
    const paced = stims.some((s) => s > prev && s <= t);
    return { t, paced, vPaced: vStims.some((s) => s > prev && s <= t), qrs: beatQrs(recording, t), nA: between(aList, prev, t).length, cycle: k ? t - prev : null };
  });
}

function mainRun(beats) {
  let best = null;
  for (let i = 0; i < beats.length; i++) {
    if (beats[i].paced) continue;
    let j = i;
    while (j + 1 < beats.length && !beats[j + 1].paced) j++;
    if (j > i && (!best || j - i > best[1] - best[0])) best = [i, j];
    i = j;
  }
  return best || [0, Math.max(0, beats.length - 1)];
}

function avRelation(recording, aRef, beats, [i0, i1]) {
  if (!aRef) return { key: 'vMore', nA: 0, nInt: Math.max(1, i1 - i0) };
  const aList = typed(recording, aRef, 'A').filter((e) => !e.far);
  const from = i1 > i0 ? beats[i0].t : beats[i0].t - 400;
  const to = i1 > i0 ? beats[i1].t : beats[i0].t + 400;
  const nA = between(aList, from, to).length, nInt = Math.max(1, i1 - i0);
  const ratio = nA / nInt;
  return { key: ratio > 1.25 ? 'aMore' : ratio < 0.75 ? 'vMore' : 'equal', nA, nInt };
}

// Share of the cycle between each V of the run and the first HRA A after it (1:1 runs only).
function hraShare(recording, beats, [i0, i1]) {
  const hra = typed(recording, 'hra', 'A').filter((e) => !e.far);
  const shares = beats.slice(i0, i1).map((b, k) => {
    const next = beats[i0 + k + 1].t, a = hra.find((e) => e.t > b.t && e.t <= next);
    return a ? (a.t - b.t) / (next - b.t) : null;
  }).filter((x) => x != null).sort((a, b) => a - b);
  return shares.length ? shares[Math.floor(shares.length / 2)] : null;
}

function atrialSequence(recording, aRef, beats, run, av) {
  const [i0, i1] = run;
  if (!aRef) return { key: 'none', ch: null };
  const from = i1 > i0 ? beats[i0].t : beats[i0].t - 400;
  const to = i1 > i0 ? beats[i1].t : beats[i0].t + 400;
  const anchors = between(typed(recording, aRef, 'A').filter((e) => !e.far), from, to);
  const firsts = anchors.map((anchor) => Object.keys(ATRIAL_CLASS)
    .map((ch) => [ch, typed(recording, ch, 'A').filter((e) => !e.far && Math.abs(e.t - anchor.t) <= A_WINDOW)
      .reduce((best, e) => (best == null || Math.abs(e.t - anchor.t) < Math.abs(best - anchor.t) ? e.t : best), null)])
    .filter(([, t]) => t != null).reduce((best, c) => (c[1] < best[1] ? c : best))[0]);
  const ch = mode(firsts);
  if (ch !== 'hra') return { key: ch ? ATRIAL_CLASS[ch] : 'none', ch, retro: false };
  const share = av === 'equal' ? hraShare(recording, beats, run) : null;
  const retro = beats.slice(i0, i1 + 1).every((b) => b.vPaced) || (share != null && share < RETRO_SHARE);
  return { key: retro ? 'eccentric' : 'high', ch, retro };
}

function ventricularSequence(recording, beats, [i0, i1]) {
  const firsts = beats.slice(i0, i1 + 1).map(({ t }) => Object.keys(V_REGION)
    .flatMap((ch) => typed(recording, ch, 'V').filter((e) => e.t >= t - 100 && e.t <= t + 60).map((e) => [ch, e.t]))
    .reduce((best, c) => (!best || c[1] < best[1] ? c : best), null)?.[0]).filter(Boolean);
  const ch = mode(firsts);
  return { key: ch ? V_REGION[ch] : 'apex', ch };
}

const median = (xs) => { const v = xs.filter((x) => x != null).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };

// His and the apparent HV and VA on the His channel, beat by beat over the main run. The VA is given only
// for a 1:1 run that is not high to low (an A after the V there belongs to the next beat's PR).
function hisRelation(recording, beats, [i0, i1], withVa) {
  const ch = ['his-d', 'his-p'].find((c) => recording.events[c]);
  if (!ch) return { key: 'none', hv: null, va: null, ch: null };
  const vs = typed(recording, ch, 'V'), hs = typed(recording, ch, 'H'), as = typed(recording, ch, 'A');
  const read = beats.slice(i0, i1 + 1).map(({ t }, k, run) => {
    const v = vs.filter((e) => Math.abs(e.t - t) <= 80).sort((a, b) => Math.abs(a.t - t) - Math.abs(b.t - t))[0];
    if (!v) return { key: 'none', hv: null, va: null };
    const h = hs.filter((e) => e.t < v.t - 5 && e.t >= v.t - 150).at(-1);
    const next = run[k + 1]?.t ?? v.t + 600;
    const a = as.find((e) => e.t > v.t && e.t < next);
    const hv = h ? Math.round(v.t - h.t) : null;
    const key = hv == null ? 'none' : hv < HV_NORMAL.min ? 'short' : hv > HV_NORMAL.max ? 'long' : 'normal';
    return { key, hv, va: a ? Math.round(a.t - v.t) : null };
  });
  const key = mode(read.map((r) => r.key)) || 'none';
  return { key, hv: median(read.filter((r) => r.key === key).map((r) => r.hv)), va: withVa ? median(read.map((r) => r.va)) : null, ch };
}

function hypothesisKey({ paced, qrs, av, atrial }) {
  if (paced) return 'paced';
  if (qrs !== 'narrow') return 'wide';
  if (av !== 'equal') return av;
  return atrial === 'high' ? 'highToLow' : atrial === 'eccentric' ? 'eccentric' : 'concentric';
}

// Beat k is a transition when its pacing or QRS differs from the beat before, or its cycle or A count
// differs from the previous cycle (Handbook 9.1: onset, termination, cycle length or QRS change).
function transitions(beats) {
  const out = [];
  for (let k = 1; k < beats.length; k++) {
    const b = beats[k], p = beats[k - 1], kinds = [];
    if (b.paced !== p.paced) kinds.push(b.paced ? 'pacingStarts' : 'pacingEnds');
    if (b.qrs !== p.qrs) kinds.push('qrs');
    if (k >= 2 && Math.abs(b.cycle - p.cycle) >= CL_TRANSITION_MS) kinds.push('cycle');
    if (k >= 2 && b.nA !== p.nA) kinds.push('av');
    if (kinds.length) out.push({ beat: k + 1, t: Math.round(b.t), kinds, from: p.cycle, to: b.cycle, qrs: [p.qrs, b.qrs] });
  }
  return out;
}

/**
 * The reading order of a recording: the facts read from its events and, per step, the options and the
 * accepted answers. Beats are numbered from 1 on the surface (or first available) V channel.
 */
export function readingOrder(recording) {
  if (!recording?.events) return null;
  const aRef = atrialReference(recording);
  const beats = beatList(recording, aRef);
  if (!beats.length) return null;
  const run = mainRun(beats);
  const paced = beats.slice(run[0], run[1] + 1).every((b) => b.paced);
  const qrs = mode(beats.slice(run[0], run[1] + 1).map((b) => b.qrs));
  const av = avRelation(recording, aRef, beats, run);
  const atrial = atrialSequence(recording, aRef, beats, run, av.key);
  const ventricular = ventricularSequence(recording, beats, run);
  const his = hisRelation(recording, beats, run, av.key === 'equal' && atrial.key !== 'high');
  const changes = transitions(beats);
  const hypothesis = hypothesisKey({ paced, qrs, av: av.key, atrial: atrial.key });
  const facts = {
    beats: beats.map((b) => Math.round(b.t)), run: { from: run[0] + 1, to: run[1] + 1, paced }, aRef, qrs, av, atrial, ventricular, his, hypothesis, transitions: changes
  };
  const beatOptions = [...beats.map((_, k) => `beat:${k + 1}`), 'none'];
  const accepted = {
    surface: [qrs], av: [av.key], atrial: [atrial.key], ventricular: [ventricular.key], his: [his.key], hypothesis: [hypothesis],
    beats: changes.length ? changes.map((c) => `beat:${c.beat}`) : ['none']
  };
  const steps = READING_STEPS.map((id) => ({ id, options: id === 'beats' ? beatOptions : [...READING_OPTIONS[id]], accepted: accepted[id] }));
  return deepFreeze({ facts, steps });
}

/** A fresh reading: the first step open, nothing answered. */
export const readingStart = () => Object.freeze({ index: 0, answers: Object.freeze([]), last: null });
export const readingDone = (order, progress) => Boolean(order && progress && progress.index >= order.steps.length);

/**
 * Answer one step. Only the open step can be answered (a later step is 'locked'); a wrong answer leaves
 * the step open; a correct one opens the next. Returns the new progress (the old one is not changed).
 */
export function readingAnswer(order, progress, stepId, answer) {
  const step = order?.steps[progress.index];
  if (!step || step.id !== stepId) return Object.freeze({ ...progress, last: Object.freeze({ stepId, answer, ok: false, locked: true }) });
  const ok = step.accepted.includes(answer);
  return Object.freeze({
    index: progress.index + (ok ? 1 : 0),
    answers: Object.freeze(ok ? [...progress.answers, answer] : progress.answers),
    last: Object.freeze({ stepId, answer, ok, locked: false })
  });
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}
