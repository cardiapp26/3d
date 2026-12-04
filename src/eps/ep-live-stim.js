/*
 * Programmed stimulation of the live EP laboratory: drive trains (S1 x N)
 * followed by up to three extrastimuli, the last one shortened by a fixed
 * step on every drive until it reaches a lower limit, fails to capture
 * (refractory) or induces a tachycardia. Each drive is read from the
 * recorded events: capture, A-H (atrial site) or V-A (ventricular site),
 * an AH jump, an echo beat, a sustained tachycardia and the capture latency
 * just above the ERP (Handbook 2.4B, 2.5A); a burst ladder and the
 * readout of a train delivered during VT (pace-termination, Handbook 7.3D). Stimulator modes of
 * Handbook 1.4A and 2.7C: S1 count 0 couples the extrastimuli to a sensed beat (sensed S2), a step-up run
 * lengthens the extrastimulus from a very short coupling until capture, continuous pacing is fixed or
 * inhibited, and a threshold test steps the output down at a fixed cycle (ep-live-output.js). Pure functions on
 * designed model timings (ms); not a clinical stimulator.
 */
import { SITE_CHANNEL, LATENCY } from './ep-live-model.js';
import { thresholdLadder } from './ep-live-output.js';

export const STIM_DEFAULTS = Object.freeze({ s1: 600, n: 8, extras: [400, 0, 0], step: 10, limit: 200, rest: 2, dir: 'down' });
// n 0: no drive train, the extrastimuli follow a sensed beat. limit: the lower limit of a decrement and the
// first coupling of a step-up run (the handbook's example starts at 100 ms).
export const STIM_RANGE = Object.freeze({ s1: [200, 1500], n: [0, 20], extra: [0, 1000], step: [1, 50], limit: [100, 600], rest: [1, 10] });
export const JUMP_MS = 50;           // AH (or VA) prolongation for one step that reads as a jump
const CAPTURE_MS = 40 + LATENCY.l0;  // paced activation within this time after the stimulus (latency included)
const JUNCTION_MS = 120 + LATENCY.l0; // the extrastimulus A at the His catheter and its junctional entry, latency included
const RETRO = new Set(['avn-fast', 'avn-slow', 'ap-left', 'ap-ps']);
const NODAL = new Set(['avn-fast', 'avn-slow']);
const SEQUENCE_CHANNELS = ['his-d', 'cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12', 'hra'];   // his-d first: it wins a tie
const SUSTAINED_CL = 500;            // at least four beats faster than this after the drive
const DRIVE_GAP_MS = 1000;           // shortest pause between drives (the readout window)
const ECHO_AJ_MS = 70;               // a retrograde A reaches the His channel at most this long after its activation
const DELTA_MS = 200;                // a pre-excited QRS starts at most this long after an atrial stimulus
const HV_MAX_MS = 150;               // the RV electrogram of a conducted beat at most this long after its His

const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v));
const of = (events, ch, type) => (events[ch] || []).filter((e) => e.type === type);

/** Settings clamped to the stimulator ranges; extrastimuli after a 0 are dropped. */
export function normalizeStim(input = {}) {
  const num = (v, fallback) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : fallback);
  const extras = [];
  for (const x of input.extras ?? STIM_DEFAULTS.extras) {
    const v = clamp(Math.round(num(x, 0)), STIM_RANGE.extra);
    if (!(v > 0)) break;
    extras.push(v);
  }
  return {
    site: SITE_CHANNEL[input.site] ? input.site : 'hra',
    s1: clamp(Math.round(num(input.s1, STIM_DEFAULTS.s1)), STIM_RANGE.s1),
    n: clamp(Math.round(num(input.n, STIM_DEFAULTS.n)), STIM_RANGE.n),
    extras,
    step: clamp(Math.round(num(input.step, STIM_DEFAULTS.step)), STIM_RANGE.step),
    limit: clamp(Math.round(num(input.limit, STIM_DEFAULTS.limit)), STIM_RANGE.limit),
    rest: clamp(num(input.rest, STIM_DEFAULTS.rest), STIM_RANGE.rest),
    dir: input.dir === 'up' ? 'up' : 'down'
  };
}

/** Couplings of the last extrastimulus: down from it to `limit`, or (step-up) up from `limit` to it. */
const lastCouplings = (first, { step, limit, dir }) => {
  const out = [];
  if (dir === 'up') for (let c = limit; c <= first; c += step) out.push(c);
  else for (let c = first; c >= limit; c -= step) out.push(c);
  return out;
};

/**
 * Drives of a decremental extrastimulus run, timed from their own start
 * (place each with placeDrive): every drive repeats the S1 train and the
 * extrastimuli, the last extrastimulus `step` ms shorter than on the drive
 * before, down to `limit`. dir 'up' (step-up, Handbook 2.7C): from `limit` the last extrastimulus
 * lengthens by `step` up to its set value, and the run stops at the first capture. n 0 (sensed S2,
 * Handbook 1.4A): no S1 train, time 0 is the sensed beat the extrastimuli are coupled to (sensed: true;
 * place with planStart). A drive's readout lasts `rest` seconds after its last stimulus.
 */
export function planProgrammed(input) {
  const s = normalizeStim(input);
  if (!s.extras.length) return [];
  const fixed = s.extras.slice(0, -1), first = s.extras[s.extras.length - 1];
  const gap = Math.max(DRIVE_GAP_MS, s.rest * 1000);
  return lastCouplings(first, s).map((last, index) => {
    const couplings = [...fixed, last];
    const stims = Array.from({ length: s.n }, (_, i) => ({ t: i * s.s1, site: s.site }));
    let at = s.n ? stims[stims.length - 1].t : 0;
    for (const c of couplings) { at += c; stims.push({ t: at, site: s.site }); }
    return { index, site: s.site, s1: s.s1, couplings, stims, end: at + gap - 50, sensed: s.n === 0, up: s.dir === 'up' };
  });
}

/** A planned drive moved to start at `start` (absolute ms). */
export const placeDrive = (drive, start) => ({ ...drive, start, stims: drive.stims.map((x) => ({ ...x, t: x.t + start })), end: drive.end + start });

/**
 * Start of the next drive: not before `now`, and the first S1 one drive
 * cycle after the last spontaneous activation at the paced chamber, so the
 * train does not begin with a premature beat of its own.
 */
export function driveStart(events, now, site, s1) {
  const list = site === 'rv' ? of(events, 'rv', 'V') : of(events, SITE_CHANNEL[site], 'A');
  const lastT = list.filter((e) => e.t <= now).map((e) => e.t).pop();
  return Math.round(Math.max(now + 100, lastT == null ? now + 100 : lastT + s1));
}

const chamberType = (site) => (site === 'rv' ? 'V' : 'A');
/** What the stimulator senses: local activations of the paced chamber at its channel not produced by that site. */
const sensedEvents = (events, site) => of(events, SITE_CHANNEL[site], chamberType(site)).filter((e) => e.origin !== site);

/** Time of the last sensed beat at the pacing site up to `upTo` (null without one). */
export const lastSensed = (events, site, upTo = Infinity) => sensedEvents(events, site).filter((e) => e.t <= upTo).map((e) => e.t).sort((a, b) => a - b).pop() ?? null;

/**
 * Sensed beat a sensed S2 is coupled to (Handbook 1.4A): the next one the rhythm brings, from the cycle of the
 * last two sensed beats at the site (the fallback cycle when a paced beat lies between them), early enough
 * that the first extrastimulus comes after `now`. Null without a sensed beat.
 */
export function sensedStart(events, now, site, fallbackCl, firstCoupling) {
  const own = of(events, SITE_CHANNEL[site], chamberType(site)).filter((e) => e.t <= now).sort((a, b) => a.t - b.t);
  const sensed = own.filter((e) => e.origin !== site), last = sensed.at(-1), prev = sensed.at(-2);
  if (!last) return null;
  const pacedBetween = prev && own.some((e) => e.origin === site && e.t > prev.t && e.t < last.t);
  const cl = prev && !pacedBetween && last.t - prev.t >= 200 ? last.t - prev.t : fallbackCl;
  let at = last.t + cl;
  while (at + firstCoupling < now + 20) at += cl;
  return Math.round(at);
}

/** Start of a planned drive: the sensed beat for a sensed S2, else the S1 train synced to the rhythm (driveStart). */
export const planStart = (plan, events, now, sinusCl) =>
  (plan.sensed ? sensedStart(events, now, plan.site, sinusCl, plan.couplings[0]) : driveStart(events, now, plan.site, plan.s1));

/**
 * Four or more ventricular beats after t, the last three cycles shorter than SUSTAINED_CL,
 * that are not a sinus tachycardia (every atrial beat sinus and every QRS conducted, as on isoproterenol).
 */
function sustainedAfter(events, t, end) {
  const inRun = (e) => e.t > t + 60 && e.t < end;
  // A repetitive ventricular response (one or two beats) or a non-sustained polymorphic run (Handbook 7.2B) is never an induced run.
  const vEvents = of(events, 'rv', 'V').filter((e) => inRun(e) && e.origin !== 'rvr' && e.origin !== 'pvt'), vs = vEvents.map((e) => e.t);
  if (vs.length < 4) return false;
  const cl = vs.slice(1).map((v, i) => v - vs[i]);
  if (!cl.slice(-3).every((c) => c < SUSTAINED_CL)) return false;
  // The extrastimulus' own paced V (late by its latency) and the retrograde A it sends up the node come before the run:
  // the run's A's are those from 300 ms before its first conducted QRS (a sinus A precedes its QRS by far less), sinus or paced.
  const run = vEvents.filter((e) => e.origin !== 'rv');
  const sinusOnly = run.length > 0 && run.every((e) => e.origin === 'his') && of(events, 'his-d', 'A').filter((e) => inRun(e) && e.t > run[0].t - 300).every((e) => e.origin === 'sinus' || SITE_CHANNEL[e.origin]);
  return !sinusOnly;
}

/**
 * RV extrastimulus readout (Handbook ch. 2, 4.3): VA from the paced V to the retrograde His A; over
 * the AV node it is split at the retrograde His into VH (His-Purkinje) and HA (node), an H without
 * an A is block in the node and no H block below it; the channel with the earliest retrograde A
 * (CS 9-10 before the His: slow-pathway exit); a ventricular echo V' (a His brought down by the
 * retrograde A: the 'atypical' echo over the fast pathway).
 */
function ventricularReadout(events, last) {
  const v = of(events, 'rv', 'V').find((e) => e.origin === 'rv' && e.t >= last.t && e.t <= last.t + CAPTURE_MS);
  if (!v) return { ventricular: true, capture: false, va: null, vh: null, ha: null, retro: null, earliest: null, echo: false, rvr: 0, pvt: 0 };
  const retroA = (ch) => of(events, ch, 'A').find((e) => RETRO.has(e.origin) && e.t > v.t && e.t < v.t + 450) ?? null;
  const a = retroA('his-d');
  const firstA = SEQUENCE_CHANNELS.map((ch) => ({ ch, e: retroA(ch) })).filter((x) => x.e).sort((x, y) => x.e.t - y.e.t)[0];
  const h = of(events, 'his-d', 'H').find((e) => e.retro && Math.abs(e.v - v.t) < 1) ?? null;
  // An A over an accessory pathway is not conducted through the His: VA is not split there.
  const split = h && (!a || NODAL.has(a.origin));
  // A His whose junctional A is this beat's retrograde activation (aj up to ECHO_AJ_MS before its His-channel A).
  const echo = a ? of(events, 'his-d', 'H').some((e) => e.aj != null && e.aj > v.t && a.t - e.aj >= 0 && a.t - e.aj <= ECHO_AJ_MS) : false;
  const rvr = of(events, 'rv', 'V').filter((e) => e.origin === 'rvr' && e.t > v.t && e.t < v.t + 700).length;
  const pvt = of(events, 'rv', 'V').filter((e) => e.origin === 'pvt' && e.t > v.t).length;   // beats of a polymorphic run
  return {
    ventricular: true, capture: true, va: a ? Math.round(a.t - v.t) : null,
    vh: split ? Math.round(h.t - v.t) : null, ha: split && a ? Math.round(a.t - h.t) : null,
    retro: a?.origin ?? null, earliest: a && firstA ? firstA.ch : null, echo, rvr, pvt
  };
}

/**
 * Stimulus to local electrogram on the pacing channel for the last two stimuli (Handbook 2.4B, 2.5A):
 * s2Local (S2V2 or S2A2), s1Local (S1V1 or S1A1, the stimulus before), latency (their difference) and
 * localCoupling (V1V2 or A1A2 at the pacing site, longer than S1S2 when there is latency). Null values
 * without both captures.
 */
// A sensed beat lies within this of the time it was predicted at.
const SENSE_TOL_MS = 20;

/**
 * The beat the last extrastimulus is coupled to, at the His catheter: the stimulus before it (paced, its A
 * from the pacing site) or, for a sensed S2, the sensed beat (its His-channel A from the rhythm, Handbook 1.4A).
 */
function referenceBeat(events, drive) {
  const prev = drive.stims[drive.stims.length - 2];
  if (prev) {
    const a1 = of(events, 'his-d', 'A').find((e) => e.origin === drive.site && e.t >= prev.t && e.t <= prev.t + JUNCTION_MS) ?? null;
    return { a1, h1: a1 ? of(events, 'his-d', 'H').find((e) => e.aj != null && e.aj >= prev.t && e.aj <= prev.t + JUNCTION_MS) ?? null : null };
  }
  if (!drive.sensed) return { a1: null, h1: null };
  const near = (list, key) => list.filter((e) => Math.abs(e[key] - drive.start) <= JUNCTION_MS).sort((x, y) => Math.abs(x[key] - drive.start) - Math.abs(y[key] - drive.start))[0] ?? null;
  const a1 = near(of(events, 'his-d', 'A').filter((e) => e.origin !== drive.site), 't');
  return { a1, h1: a1 ? near(of(events, 'his-d', 'H').filter((e) => e.aj != null), 'aj') : null };
}

function localCapture(events, drive) {
  const own = of(events, SITE_CHANNEL[drive.site], drive.site === 'rv' ? 'V' : 'A').filter((e) => e.origin === drive.site);
  const at = (s) => (s ? own.find((e) => e.t >= s.t && e.t <= s.t + CAPTURE_MS) ?? null : null);
  const n = drive.stims.length, s2 = drive.stims[n - 1], s1 = drive.stims[n - 2];
  const e2 = at(s2), e1 = at(s1);
  if (!e2 || !e1) return { s2Local: e2 ? Math.round(e2.t - s2.t) : null, s1Local: null, latency: null, localCoupling: null };
  const s2Local = Math.round(e2.t - s2.t), s1Local = Math.round(e1.t - s1.t);
  return { s2Local, s1Local, latency: s2Local - s1Local, localCoupling: Math.round(e2.t - e1.t) };
}

/** One drive's readout from the events recorded during it (absolute times). */
export function analyzeDrive(events, drive) {
  const last = drive.stims[drive.stims.length - 1];
  const coupling = drive.couplings[drive.couplings.length - 1];
  // sensed: the sensed beat came where it was predicted (sensedOk); stepUp: a step-up run (driveEnds, summarizeProgrammed).
  const sensedOk = drive.sensed ? sensedEvents(events, drive.site).some((e) => Math.abs(e.t - drive.start) <= SENSE_TOL_MS) : null;
  const base = { index: drive.index, site: drive.site, label: `S${drive.couplings.length + 1}`, coupling, sustained: sustainedAfter(events, last.t, drive.end), ...localCapture(events, drive),
    sensed: Boolean(drive.sensed), sensedOk, stepUp: Boolean(drive.up) };
  if (drive.site === 'rv') return { ...base, ...ventricularReadout(events, last) };
  const ch = SITE_CHANNEL[drive.site];
  const capture = of(events, ch, 'A').some((e) => e.origin === drive.site && e.t >= last.t && e.t <= last.t + CAPTURE_MS);
  // The His this extrastimulus produced: H events carry the time its wavefront entered the AV junction (aj).
  const aj = capture ? of(events, 'his-d', 'A').find((e) => e.origin === drive.site && e.t >= last.t && e.t <= last.t + JUNCTION_MS) : null;
  const h = aj ? of(events, 'his-d', 'H').find((e) => e.aj != null && e.aj >= last.t && e.aj <= last.t + JUNCTION_MS) : null;
  const echo = h ? of(events, 'his-d', 'A').find((e) => RETRO.has(e.origin) && e.t > h.t && e.t < h.t + 400) : null;
  // Handbook ch. 2: the AV node's input is A1A2 on the His catheter (last S1, or the sensed beat, to the extrastimulus), not S1S2.
  const { a1, h1 } = referenceBeat(events, drive);
  const a1a2 = a1 && aj ? Math.round(aj.t - a1.t) : null;
  // Handbook 5.4: a delta wave on this extrastimulus's QRS means it went down an accessory pathway.
  const delta = capture && of(events, 'ecg-ii', 'delta').some((e) => e.t > last.t && e.t <= last.t + DELTA_MS);
  // Handbook 2.5A, 2.6A: H1H2 is the coupling the AV node puts out to the His-Purkinje system; aberr, the bundle
  // branch block of this extrastimulus's QRS (ep-live-model.js bundles), null when narrow.
  const v = h ? of(events, 'rv', 'V').find((e) => e.origin === 'his' && e.t > h.t && e.t < h.t + HV_MAX_MS) : null;
  return { ...base, ventricular: false, capture, a1a2, ah: h ? Math.round(h.t - aj.t) : null, path: h?.path ?? null, echo: Boolean(echo), echoOrigin: echo?.origin ?? null, delta,
    h1h2: h && h1 ? Math.round(h.t - h1.t) : null, aberr: v?.bbb ?? null };
}

/**
 * Where a retrograde VA jump sits (Handbook 4.3): 'his-purkinje' when the VH grew at least as much as
 * the HA (infra-His delay, 4.3B), 'nodal' when the HA grew more (dual retrograde AV nodal pathways,
 * 4.3A), null without a retrograde His on both drives.
 */
const jumpSite = (r, prev) => {
  if (r.vh == null || prev.vh == null || r.ha == null || prev.ha == null) return null;
  return r.vh - prev.vh >= r.ha - prev.ha ? 'his-purkinje' : 'nodal';
};

/** Handbook 5.2: retrograde atrial activation over the AV node is concentric, over any other route eccentric. */
export const sequenceOf = (origin) => (origin == null ? null : NODAL.has(origin) ? 'concentric' : 'eccentric');

/**
 * Readouts with the jump (one step prolonging the conduction time by JUMP_MS or more) marked; a VA jump
 * also names its site, an atrial row the loss of the delta wave (deltaLost), the return of a narrow QRS after
 * aberration (aberrLost) and of conduction after AV nodal block (conductsAgain): the two faces of the gap
 * phenomenon (Handbook 2.6A). RV rows carry their retrograde
 * sequence (seq) and seqShift when it changed from the row before (Handbook 5.2A-C, node to pathway or
 * back): a route change, not a VA jump.
 */
export function markJumps(rows) {
  const key = (r) => (r.ventricular ? r.va : r.ah);
  return rows.map((r, i) => {
    const prev = rows[i - 1];
    // deltaLost: pre-excited on the drive before, not on this one (antegrade block in the pathway, Handbook 5.4B).
    if (!r.ventricular) {
      const conducted = r.capture && r.ah != null && !r.delta;
      return { ...r, jump: Boolean(prev && key(r) != null && key(prev) != null && key(r) - key(prev) >= JUMP_MS), deltaLost: Boolean(prev?.delta && r.capture && !r.delta),
        aberrLost: Boolean(prev?.aberr && conducted && !r.aberr), conductsAgain: Boolean(prev && nodalBlock(prev) && conducted) };
    }
    const seq = sequenceOf(r.retro), prevSeq = sequenceOf(prev?.retro);
    const seqShift = Boolean(seq && prevSeq && seq !== prevSeq);
    const jump = Boolean(!seqShift && prev && key(r) != null && key(prev) != null && key(r) - key(prev) >= JUMP_MS);
    return { ...r, jump, jumpSite: jump ? jumpSite(r, prev) : null, seq, seqShift };
  });
}

/** Retrograde sequence segments of an RV run: where each starts (coupling), its first VA and earliest channel. */
const sequenceSegments = (marked) => {
  const first = marked.find((r) => r.seq);
  return marked.filter((r) => r === first || r.seqShift).map((r) => ({ seq: r.seq, from: r.coupling, va: r.va, earliest: r.earliest }));
};

const nodalBlock = (r) => r.capture && r.ah == null && !r.delta;

/** Shortest local output coupling of the captured rows, only once a row met refractoriness (null otherwise). */
function localFrp(rows) {
  const out = rows.filter((r) => r.capture && r.localCoupling != null).map((r) => r.localCoupling);
  return rows.some((r) => !r.capture && !r.sustained) && out.length ? Math.min(...out) : null;
}

/**
 * Gap phenomenon of an atrial run (Handbook 2.5C, 2.6A): conduction lost at one S1S2 and back at a shorter one.
 * 'his-purkinje': aberration (bundle: 'lbbb' | 'rbbb') from `block`, the first (longest) aberrant S1S2, to
 * `lastBlock`, then a narrow QRS at `back` (H1H2 of each; aboveH1H2: the narrow beat just before the first
 * block, so the bundle's ERP lies between aboveH1H2 and blockH1H2). 'atrial': AV nodal block from `block`,
 * conduction again at `back` (latency and A1A2 of that beat: atrial latency and intra-atrial delay lengthen
 * the coupling that reaches the node). Measurements refer to the first block. Empty without a gap.
 */
function gapsOf(rows) {
  const out = [];
  const i = rows.findIndex((r) => r.aberr && r.capture && r.ah != null);
  const back = i >= 0 ? rows.slice(i + 1).find((r) => r.aberrLost) : null;
  if (back) {
    const k = rows.indexOf(back), above = rows[i - 1];
    out.push({ kind: 'his-purkinje', bundle: rows[i].aberr, block: rows[i].coupling, blockH1H2: rows[i].h1h2, aboveH1H2: above && !above.aberr ? above.h1h2 : null,
      lastBlock: rows[k - 1].coupling, lastH1H2: rows[k - 1].h1h2, back: back.coupling, backH1H2: back.h1h2 });
  }
  const j = rows.findIndex(nodalBlock);
  const again = j >= 0 ? rows.slice(j + 1).find((r) => r.conductsAgain) : null;
  if (again) out.push({ kind: 'atrial', block: rows[j].coupling, back: again.coupling, latency: again.latency, a1a2: again.a1a2 });
  return out;
}

/** True when the run should stop after this readout: refractory (a step-up run: the first capture), or a tachycardia started. */
export const driveEnds = (row) => (row.stepUp ? row.capture : !row.capture) || row.sustained;

/**
 * Summary of a step-up run (Handbook 2.7C): the ERP is the longest coupling that failed to capture before the
 * first capture (firstCapture). The run reads the tissue ERP only: the nodal, jump and echo readouts stay empty.
 */
function summarizeStepUp(rows, reason) {
  const lastRow = rows[rows.length - 1], ended = Boolean(lastRow?.capture && !lastRow.sustained);
  const failing = rows.filter((r) => !r.capture && !r.sustained);
  return {
    ventricular: Boolean(rows[0]?.ventricular), label: rows[0]?.label ?? 'S2', stepUp: true,
    erp: ended && failing.length ? failing[failing.length - 1].coupling : null, firstCapture: ended ? lastRow.coupling : null,
    nodeErp: null, nodeErpA1A2: null, vaBlock: null, jump: null, jumpSite: null, jumpEarliest: null, sequence: [], echo: null, rrp: null, frp: null,
    induced: rows.find((r) => r.sustained)?.coupling ?? null, aberr: null, gaps: [],
    reason: reason ?? (!lastRow ? null : lastRow.sustained ? 'induced' : lastRow.capture ? 'erp' : 'limit'), drives: rows.length
  };
}

/** Summary of a run: refractory periods, jump, echo, induction and why it ended. */
export function summarizeProgrammed(rows, { reason = null } = {}) {
  if (rows[0]?.stepUp) return summarizeStepUp(rows, reason);
  const marked = markJumps(rows);
  const first = (test) => marked.find(test)?.coupling ?? null;
  const ventricular = Boolean(marked[0]?.ventricular);
  const lastRow = marked[marked.length - 1];
  return {
    ventricular,
    label: marked[0]?.label ?? 'S2',
    erp: first((r) => !r.capture && !r.sustained),   // a running tachycardia, not refractoriness, explains that loss of capture
    // A pre-excited beat (delta) loses its H in the QRS (retrograde His collision): no AH, but no nodal block either.
    nodeErp: ventricular ? null : first(nodalBlock),
    nodeErpA1A2: ventricular ? null : marked.find(nodalBlock)?.a1a2 ?? null,
    vaBlock: ventricular ? first((r) => r.capture && r.va == null) : null,
    jump: first((r) => r.jump),
    jumpSite: ventricular ? marked.find((r) => r.jump)?.jumpSite ?? null : null,
    jumpEarliest: ventricular ? marked.find((r) => r.jump)?.earliest ?? null : null,
    sequence: ventricular ? sequenceSegments(marked) : [],
    echo: first((r) => r.echo),
    // Handbook 2.5A: relative refractory period, the longest coupling with latency (S2V2 > S1V1); functional
    // refractory period, the shortest local output coupling (V1V2 or A1A2 at the pacing site) once the ERP is reached.
    rrp: first((r) => r.capture && r.latency > 0),
    frp: localFrp(marked),
    induced: first((r) => r.sustained),
    // The first aberrant extrastimulus (bundle, S1S2, H1H2) and the gaps of the run (gapsOf).
    aberr: ventricular ? null : (({ aberr, coupling, h1h2 } = {}) => (aberr ? { bundle: aberr, coupling, h1h2 } : null))(marked.find((r) => r.aberr && r.capture)),
    gaps: ventricular ? [] : gapsOf(marked),
    reason: reason ?? (!lastRow ? null : lastRow.sustained ? 'induced' : !lastRow.capture ? 'erp' : 'limit'),
    drives: marked.length
  };
}

// Pace-termination of VT (Handbook 7.3D). Teaching values: a burst ladder starts LADDER.first ms under the
// tachycardia cycle and shortens by LADDER.step ms on each attempt (the handbook: "a little faster than the
// tachycardia, then repeated at progressively shorter cycle lengths"); a cycle this much shorter after the
// train reads as acceleration.
export const LADDER = Object.freeze({ first: 20, step: 10, beats: 8, floor: 200 });
const ACCEL_MS = 30;
const VT_READ_BEATS = 3;   // tachycardia beats after the train that show it resumed

/** Burst cycle lengths of a ladder for a tachycardia cycle `tcl`: TCL - first, then `step` ms shorter each, down to `floor`. */
export function planBurstLadder(tcl, { first = LADDER.first, step = LADDER.step, floor = LADDER.floor } = {}) {
  if (!(tcl > 0) || !(step > 0)) return [];
  const out = [];
  for (let cl = Math.round(tcl - first); cl >= floor; cl -= step) out.push(cl);
  return out;
}

/**
 * Readout of a train delivered during VT, from the events (absolute times): the VT cycle before it
 * (tcl), the first and shortest paced intervals (a ramp when they differ), the shortest one as a share of
 * the TCL, and the outcome: 'terminated' (no VT beats after it), 'accelerated' (the VT back at a cycle
 * ACCEL_MS or more shorter: cl) or 'continues' (the same VT resumed). Null without a VT before the train.
 * The events must reach at least 2 s past the last stimulus.
 */
export function analyzeVtPacing(events, stims) {
  if (stims.length < 2) return null;
  const vt = of(events, 'rv', 'V').filter((e) => e.origin === 'vt').map((e) => e.t);
  const first = stims[0].t, last = stims[stims.length - 1].t;
  const before = vt.filter((t) => t < first).slice(-4);
  if (before.length < 3) return null;
  const cycles = (ts) => ts.slice(1).map((t, i) => t - ts[i]);
  const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  const tcl = Math.round(median(cycles(before)));
  const intervals = cycles(stims.map((s) => s.t));
  const minCl = Math.min(...intervals);
  const after = vt.filter((t) => t > last).slice(0, VT_READ_BEATS + 1);
  const cl = after.length > VT_READ_BEATS ? Math.round(median(cycles(after))) : null;
  const outcome = after.length <= VT_READ_BEATS ? 'terminated' : cl <= tcl - ACCEL_MS ? 'accelerated' : 'continues';
  return { tcl, pacedCl: intervals[0], minCl, ramp: minCl < intervals[0], beats: stims.length, ratio: Math.round((minCl / tcl) * 100), outcome, cl };
}

// ---- Continuous pacing (fixed or inhibited), threshold test and the long-short preset (Handbook 1.4A, 2.7C) ----

const CONT_AHEAD_MS = 2000;   // continuous pacing: stimuli scheduled this far ahead

/**
 * One step of continuous pacing: `cont` { site, cl, next, mode, sensed } and the stimuli to schedule up to
 * `ahead` ms past now. Fixed: a stimulus every cl whatever the rhythm does (it competes with it). Inhibited
 * (demand): each stimulus carries demand = cl, so the model withholds it when the chamber was sensed within the
 * cycle, and a new sensed beat restarts the timing one cycle after it (cancelAfter: drop the stimuli still to
 * come after that time). Returns a new cont; the input is not changed.
 */
export function continuousStep(cont, events, now, { ahead = CONT_AHEAD_MS } = {}) {
  let c = { ...cont }, cancelAfter = null;
  if (c.mode === 'inhibited') {
    const ts = lastSensed(events, c.site, now);
    if (ts != null && ts > (c.sensed ?? -Infinity)) {
      c = { ...c, sensed: ts, next: Math.max(ts + c.cl, now + 1) };
      cancelAfter = now;
    }
  }
  const stims = [];
  let next = c.next;
  for (; next <= now + ahead; next += c.cl) stims.push(c.mode === 'inhibited' ? { t: next, site: c.site, demand: c.cl } : { t: next, site: c.site });
  return { cont: { ...c, next }, stims, cancelAfter };
}

/**
 * Threshold test (Handbook 1.4A): pacing at a fixed cycle `s1`, one stimulus at each output of the ladder from
 * the set output down (thresholdLadder), each stimulus carrying its own ma. The first stimulus comes one s1
 * after the next sensed beat (sensedStart), so it does not meet a refractory chamber; without a sensed beat
 * 100 ms from now.
 */
export function planThresholdTest({ site, s1, from, events = {}, now = 0, sinusCl = 1000 }) {
  const anchor = sensedStart(events, now, site, sinusCl, s1), start = anchor == null ? now + 100 : anchor + s1;
  return thresholdLadder(from).map((ma, i) => ({ t: start + i * s1, site, ma }));
}

/**
 * Readout of a threshold test: capture of each stimulus at the pacing site, the diastolic threshold (the lowest
 * output that captured), the highest output that failed, and consistent: false when an output at or above the
 * threshold failed (refractory: a beat of the rhythm came first, pace faster than it).
 */
export function analyzeThreshold(events, stims) {
  if (!stims.length) return null;
  const site = stims[0].site, own = of(events, SITE_CHANNEL[site], chamberType(site)).filter((e) => e.origin === site);
  const rows = stims.map((s) => ({ ma: s.ma, capture: own.some((e) => e.t >= s.t && e.t <= s.t + CAPTURE_MS) }));
  const caught = rows.filter((r) => r.capture).map((r) => r.ma), failed = rows.filter((r) => !r.capture).map((r) => r.ma);
  const threshold = caught.length ? Math.min(...caught) : null;
  return { site, rows, threshold, lost: failed.length ? Math.max(...failed) : null, consistent: threshold != null && rows.every((r) => r.capture || r.ma < threshold) };
}

// Long-short preset (Handbook 2.7C: long-short sequences provoke bundle branch block patterns; p. 52, variations on the minimum protocol:
// short-long-short sequences facilitate bundle branch reentry). Teaching values: a long S2 of twice the drive
// cycle (at most the extrastimulus range), then a short S3 starting at the drive cycle, decremented.
export function longShortPreset(s1) {
  const s = normalizeStim({ s1 });
  return { s2: Math.min(STIM_RANGE.extra[1], 2 * s.s1), s3: s.s1 };
}
