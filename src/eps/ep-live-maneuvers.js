/*
 * Maneuvers and protocols of the live EP laboratory: stimulus plans and
 * their readouts, all computed from the recorded events (ms). His-refractory
 * PVC, overdrive pacing (entrainment: PPI - TCL, SA - VA, V-A-V versus
 * V-A-A-V; a ventricle dissociated from an atrium that keeps its cycle, atria dissociated from a tachycardia that
 * keeps its V-V), incremental atrial pacing (AV block cycle length
 * and its level, AH or HV), incremental ventricular pacing (VA block cycle length, VH and HA), programmed
 * atrial extrastimuli (ERPs, AH jump, echo), sinus node recovery time over a series of drive cycles (SNRT, CSNRT,
 * TRT, not measurable when the first return is not sinus), sino-atrial conduction time from single atrial extrastimuli
 * in sinus rhythm (SACT, the four responses) and the staged programmed ventricular stimulation of VT induction with the specificity of its result.
 * Thresholds are the classic teaching cut-offs, not a diagnostic algorithm.
 */

import { SITE_CHANNEL as PACE_CHANNEL, LATENCY } from './ep-live-model.js';

const RETRO = new Set(['avn-fast', 'avn-slow', 'ap-left', 'ap-ps']);
export const PPI_CUTOFF = 115;     // PPI - TCL from the RV: > 115 AVNRT, otherwise AVRT
export const CPPI_CUTOFF = 110;    // Gonzalez-Torrecilla 2006, PMID 16731468: <110 supports ORT
export const SA_VA_CUTOFF = 85;    // SA - VA: > 85 AVNRT, otherwise AVRT
export const DELTA_HA_CUTOFF = 0;  // Ho 2019 ch 5: Delta HA = HA(entrainment) - HA(SVT); > 0 AVNRT, < 0 ORT
export const VA_LINK_MS = 10;      // Ho 2019 ch 5: first VA after atrial overdrive within 10 ms of the SVT VA: linked (AVNRT / ORT); more: AT
// Handbook ch. 9 p. 236, normal values during EP testing: a literature survey, read as expected values
// rather than absolute cut-offs; laboratories differ slightly, and cycle length, autonomic tone and
// anti-arrhythmic or anaesthetic drugs shift them. AV nodal ERP is the antegrade one; FRP is the shortest H1H2.
export const REFRACTORY_RANGE = Object.freeze({
  aerp: Object.freeze([180, 330]), avnErp: Object.freeze([250, 400]), avnFrp: Object.freeze([330, 550]), verp: Object.freeze([180, 290])
});
// Handbook ch. 2.2A and ch. 9 p. 236: maximum SNRT < 1.5 s, maximum CSNRT < 550 ms, maximum TRT < 5 s, SACT 50-115 ms.
export const SINUS_NODE_RANGE = Object.freeze({ snrt: 1500, csnrt: 550, trt: 5000, sact: Object.freeze([50, 115]) });
export const CSNRT_LIMIT = SINUS_NODE_RANGE.csnrt;   // corrected SNRT upper limit
// Handbook 2.2A (pp. 20-21) and the minimum protocol (p. 51): SNRT after pacing at 800, 600, 500, 400 and 350 ms, the
// longest SNRT, CSNRT and TRT used. The handbook paces about 30 s and repeats each cycle twice; here 30 beats once each,
// read for readMs after the last stimulus (long enough for a TRT beyond 5 s in sinus node disease).
export const SNRT_PLAN = Object.freeze({ drives: Object.freeze([800, 600, 500, 400, 350]), beats: 30, readMs: 10000 });
// TRT ends at the sinus beat closing the first A-A within this share of the basic sinus cycle (teaching tolerance).
export const TRT_TOLERANCE = 0.05;
// Handbook 2.2B (pp. 22-24): single HRA extrastimuli during sinus rhythm (no drive train), from start x SCL down by step,
// with `rest` sinus cycles between tests so automaticity is not suppressed (teaching values; the handbook gives none).
export const SACT_PLAN = Object.freeze({ start: 0.9, step: 40, limit: 200, rest: 4 });
// A1A2 + A2A3 within this of 2 x A1A1 (no reset) or of A1A1 (interpolation); reset rows whose A2A3 stay within it are a
// flat zone of reset (teaching tolerance).
export const SACT_TOLERANCE = 20;
// Handbook ch. 2 (refractory periods): ERP and FRP depend on cycle length; they are measured at two
// drive cycles at least (e.g. 600 and 400 ms) and annotated with S1S1 and S1S2.
export const ERP_DRIVES = Object.freeze([600, 400]);
export const ERP_PROTOCOL_S1 = ERP_DRIVES[0];        // the programmed-extrastimulus protocol drives at 600 ms by default
// A paced activation within this long of its stimulus, and its A at the His catheter within JUNCTION_MS: capture
// latency just above the ERP (Handbook 2.4B) delays both by up to LATENCY.l0.
const CAPTURE_MS = 40 + LATENCY.l0, JUNCTION_MS = 120 + LATENCY.l0;
// Handbook ch. 6: a His-refractory PVC is read only on a stable TCL; a wobble of this size
// or more before the PVC cannot be told apart from the PVC's own effect.
export const PVC_TCL_WOBBLE = 10;
// Handbook 6.4D: during V overdrive an atrium whose A-A stays within this of its own cycle (and
// differs from the pacing cycle by more) runs on dissociated from the paced ventricle.
export const AA_DISSOCIATION_MS = 15;
// Sinus A-A within this of the tachycardia cycle before an overdrive train: a sinus tachycardia (teaching tolerance; a drug
// ramp moves the sinus cycle up to about 30 ms a beat).
export const SINUS_TCL_MS = 60;

const of = (events, ch, type) => (events[ch] || []).filter((e) => e.type === type);
const tOf = (events, ch, type) => of(events, ch, type).map((e) => e.t);
const after = (list, t) => list.find((x) => x > t);
const before = (list, t) => [...list].reverse().find((x) => x < t);
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : null; };
const cycles = (list) => list.slice(1).map((x, i) => x - list[i]);
// Handbook 3.1A: conducted sinus beats after t (a sinus tachycardia, as on isoproterenol) are not a run a step induced. The
// run's A's are those from 300 ms before its first conducted QRS (the paced beat's own retrograde A comes before them),
// sinus or paced.
function sinusRun(events, from, to) {
  const vs = of(events, 'rv', 'V').filter((e) => e.t > from && e.t < to && e.origin !== 'rv');
  return vs.length > 0 && vs.every((e) => e.origin === 'his') && of(events, 'his-d', 'A').filter((e) => e.t > vs[0].t - 300 && e.t < to).every((e) => e.origin === 'sinus' || PACE_CHANNEL[e.origin]);
}

/** Tachycardia cycle length before t: median V-V of the last four beats (RV channel). */
export function tclBefore(events, t) {
  const vs = tOf(events, 'rv', 'V').filter((x) => x < t).slice(-5);
  return vs.length >= 3 ? Math.round(median(cycles(vs))) : null;
}

/** Beat-to-beat spread (max - min) of the last four V-V cycles before t. */
export function tclWobble(events, t) {
  const cl = cycles(tOf(events, 'rv', 'V').filter((x) => x < t).slice(-5));
  return cl.length >= 2 ? Math.round(Math.max(...cl) - Math.min(...cl)) : null;
}

/** RV stimulus time for a His-refractory PVC: the V lands just after the next expected His. */
export function hisPvcTime(events, now) {
  const hs = tOf(events, 'his-d', 'H').filter((x) => x <= now).slice(-3);
  if (hs.length < 2) return null;
  const cl = hs[hs.length - 1] - hs[hs.length - 2];
  let h = hs[hs.length - 1] + cl;
  while (h - 15 < now + 80) h += cl;
  return Math.round(h - 15);   // V at stimulus + 10, i.e. 5 ms before the expected His: His already refractory
}

/**
 * His-refractory PVC readout: the next atrial activation advanced, delayed,
 * unchanged, or the tachycardia ended without an atrial activation.
 */
export function analyzeHisPvc(events, stim) {
  const as = tOf(events, 'hra', 'A');
  const tcl = tclBefore(events, stim);
  const aBefore = before(as, stim + 10);
  if (tcl == null || aBefore == null) return null;
  const wobble = tclWobble(events, stim);
  if (wobble != null && wobble >= PVC_TCL_WOBBLE) return { tcl, wobble, result: 'unstable', delta: null };
  const expected = aBefore + tcl;
  const next = as.find((a) => a > stim + 10);
  const vAfter = tOf(events, 'rv', 'V').filter((v) => v > stim + 20);
  const terminated = !vAfter.length || vAfter[0] - stim > tcl + 250;
  if (next == null || next > expected + 150) return { tcl, result: terminated ? 'terminated-no-a' : 'unchanged', delta: null };
  const delta = Math.round(next - expected);
  return { tcl, delta, result: delta <= -10 ? 'advanced' : delta >= 10 ? 'delayed' : 'unchanged', terminated };
}

/**
 * Start of an overdrive train: the first stimulus coupled at the pacing cycle
 * to a tachycardia activation on the pacing channel (a train started at a
 * random phase would fall into the refractory period and drift earlier).
 */
export function overdriveStart(events, now, site, tcl, offset = 30) {
  const ch = PACE_CHANNEL[site];
  const own = tOf(events, ch, site === 'rv' ? 'V' : 'A').filter((x) => x <= now);
  const lastX = own[own.length - 1];
  const cl = Math.max(200, Math.round(tcl - offset));
  if (lastX == null || tcl == null) return null;
  let t = lastX + cl;
  while (t < now + 100) t += tcl;
  return Math.round(t);
}

/**
 * During ventricular overdrive: the atrium follows the pacing cycle (the last
 * three HRA cycles equal it). The train then continues for two more beats.
 */
export function atriumEntrained(events, stims, now) {
  const delivered = stims.filter((s) => s.t <= now);
  if (delivered.length < 4) return false;
  const cl = stims[1].t - stims[0].t;
  const as = tOf(events, 'hra', 'A').filter((a) => a > delivered[0].t && a <= now).slice(-4);
  return as.length >= 4 && cycles(as).every((c) => Math.abs(c - cl) <= 15);
}

/** Overdrive train at TCL - offset from a site; returns the stimuli. */
export function planOverdrive({ site, start, tcl, offset = 30, n = 10 }) {
  const cl = Math.max(200, Math.round(tcl - offset));
  return Array.from({ length: n }, (_, i) => ({ t: start + i * cl, site }));
}

/**
 * Overdrive readout after the last stimulus: PPI (stimulus to the return
 * activation on the pacing channel), PPI - TCL, atrial entrainment, the
 * V-A-V / V-A-A-V response (ventricular pacing), SA - VA and termination.
 */
export function analyzeOverdrive(events, stims, { correctAh = true } = {}) {
  if (!stims.length) return null;
  const site = stims[0].site, ch = PACE_CHANNEL[site];
  const first = stims[0].t, lastStim = stims[stims.length - 1].t;
  const pacedCl = stims.length > 1 ? stims[1].t - stims[0].t : null;
  const ventricular = site === 'rv';
  const tcl = ventricular ? tclBefore(events, first) : (() => { const a = tOf(events, ch, 'A').filter((x) => x < first).slice(-5); return a.length >= 3 ? Math.round(median(cycles(a))) : null; })();
  // Return activation on the pacing channel: the first one of the tachycardia's own origin.
  const ownEvents = of(events, ch, ventricular ? 'V' : 'A');
  const tachOrigin = [...ownEvents].reverse().find((e) => e.t < first)?.origin;
  const ret = ownEvents.find((e) => e.t > lastStim + 60 && e.origin !== site && (tachOrigin == null || e.origin === tachOrigin))?.t;
  const ppi = ret != null ? Math.round(ret - lastStim) : null;
  // Atrial activations of the last paced cycles follow the pacing cycle: atrium entrained.
  const hraA = tOf(events, 'hra', 'A');
  const during = hraA.filter((a) => a > lastStim - 3.2 * (pacedCl || 0) && a <= lastStim + (pacedCl || 0) * 0.9);
  const entrained = during.length >= 3 && cycles(during).every((c) => Math.abs(c - pacedCl) <= 15);
  // Every one of the last three stimuli captured its own chamber.
  const capt = of(events, ch, ventricular ? 'V' : 'A');
  const captured = stims.slice(-3).every((s) => capt.some((e) => e.t >= s.t && e.t <= s.t + 40));
  const vs = tOf(events, 'rv', 'V');
  const vAfter = vs.filter((v) => v > lastStim + 30);
  // The tachycardia resumed when the beats after the first return beat run at about its cycle.
  // (judged on the pacing chamber: atrial cycles for an atrial site).
  const track = ventricular ? vAfter : tOf(events, ch, 'A').filter((x) => x > lastStim + 30);
  const resumed = tcl != null && cycles(track.slice(0, 5)).slice(1).filter((c) => Math.abs(c - tcl) <= 40).length >= 2;
  // Handbook 3.1A: overdrive pacing suppresses a sinus tachycardia but does not terminate it. Sinus: the last three HRA
  // activations before the train were sinus beats at about the tachycardia cycle (not those of a dissociated rhythm).
  const preA = of(events, 'hra', 'A').filter((e) => e.t < first).slice(-3);
  const sinus = tcl != null && preA.length === 3 && preA.every((e) => e.origin === 'sinus') && cycles(preA.map((e) => e.t)).every((c) => Math.abs(c - tcl) <= SINUS_TCL_MS);
  const terminated = tcl != null && !resumed && !sinus;
  const out = { site, tcl, pacedCl, ppi, ppiTcl: ppi != null && tcl != null ? ppi - tcl : null, captured, entrained, terminated, sinus, response: null, saVa: null,
    ahTachy: null, ahReturn: null, ahProlongation: null, cppiTcl: null,
    ...(ventricular ? atrialDissociation(hraA, first, lastStim, pacedCl, { captured, entrained, terminated }) : { aaTachy: null, aaPaced: null, dissociated: false }),
    ...(ventricular ? { vvTachy: null, vvPaced: null, atriaDissociated: false } : ventricularDissociation(vs, first, lastStim, pacedCl, tcl, { captured, entrained, terminated })) };
  if (ventricular && entrained && !terminated) {
    // Last entrained A: the last one still at the pacing cycle (with a VA longer than
    // the pacing cycle it falls after the next stimulus time; pseudo-V-A-A-V otherwise).
    let lastA = null;
    for (let i = 1; i < hraA.length; i++) {
      if (hraA[i] > lastStim - pacedCl && Math.abs(hraA[i] - hraA[i - 1] - pacedCl) <= 15) lastA = hraA[i];
    }
    if (lastA != null) {
      const nextA = after(hraA, lastA), nextV = vAfter.find((v) => v > lastA);
      out.response = nextA != null && (nextV == null || nextA < nextV - 20) ? 'VAAV' : 'VAV';
    }
    // SA during pacing (his-d A after the last stimulus) versus VA in tachycardia.
    const hisA = tOf(events, 'his-d', 'A'), hisV = tOf(events, 'his-d', 'V');
    const hisLast = lastA != null ? hisA.find((a) => Math.abs(a - lastA) < 120 && a < lastA + 80) : null;
    const sa = hisLast != null ? hisLast - lastStim : NaN;
    const vBefore = hisV.filter((v) => v < first).slice(-2)[0];
    const va = vBefore != null ? (after(hisA, vBefore) ?? NaN) - vBefore : NaN;
    if (Number.isFinite(sa) && Number.isFinite(va)) out.saVa = Math.round(sa - va);
    // Ho 2019 criterion: Delta HA = HA(entrainment) - HA(tachycardia); > 0 AVNRT (His and A in sequence
    // when paced, in parallel in AVNRT), < 0 ORT (in parallel when paced, in sequence in ORT).
    const hisH = of(events, 'his-d', 'H').map((e) => e.t);
    const hTachy = before(hisH, first);
    const aTachy = hTachy != null ? after(hisA, hTachy) : null;
    const hPaced = hisH.find((h) => h > lastStim - (pacedCl || 0) && h <= lastStim + (pacedCl || 0) * 0.6);
    const aPaced = hPaced != null ? after(hisA, hPaced) : hisLast;
    // Only for a V-A-V response: after V-A-A-V (AT) the A is not linked to the His and ΔHA means nothing.
    out.deltaHa = (out.response === 'VAV' && hTachy != null && aTachy != null && hPaced != null && aPaced != null)
      ? Math.round((aPaced - hPaced) - (aTachy - hTachy)) : null;
    if (correctAh && captured && out.response === 'VAV' && ret != null && out.ppiTcl != null) {
      // aj explicitly ties a His to its own junctional A; do not guess from
      // neighbouring retrograde A or use sinus AH as the reference.
      const paired = of(events, 'his-d', 'H').filter((h) => Number.isFinite(h.aj) && h.aj < h.t
        && of(events, 'his-d', 'A').some((a) => Math.abs(a.t - h.aj) < 2));
      const baseline = paired.filter((h) => h.t < first).at(-1);
      const returned = paired.find((h) => h.t > lastStim && h.t < ret && h.aj > lastStim);
      if (baseline && returned) {
        out.ahTachy = Math.round(baseline.t - baseline.aj);
        out.ahReturn = Math.round(returned.t - returned.aj);
        out.ahProlongation = out.ahReturn - out.ahTachy;
        out.cppiTcl = out.ppiTcl - out.ahProlongation;
      }
    }
  }
  return out;
}

/**
 * Atrium during ventricular overdrive (Handbook 6.4D, Tracing 6.4d): its cycle before pacing (aaTachy,
 * median HRA A-A) and during the burst (aaPaced, HRA A's after the second stimulus). The ventricle is
 * dissociated when the stimuli captured, the atrium neither followed the pacing cycle nor changed its
 * own (every A-A within AA_DISSOCIATION_MS of aaTachy, A-A = TCL rather than PCL) and the tachycardia
 * ran on after pacing.
 */
function atrialDissociation(hraA, first, lastStim, pacedCl, { captured, entrained, terminated }) {
  const pre = hraA.filter((a) => a < first).slice(-5);
  const aaTachy = pre.length >= 3 ? Math.round(median(cycles(pre))) : null;
  const paced = cycles(hraA.filter((a) => a > first + (pacedCl || 0) && a <= lastStim));
  const aaPaced = paced.length >= 2 ? Math.round(median(paced)) : null;
  const steady = aaTachy != null && aaPaced != null && paced.every((c) => Math.abs(c - aaTachy) <= AA_DISSOCIATION_MS);
  const dissociated = Boolean(captured && !entrained && !terminated && steady && Math.abs(aaTachy - pacedCl) > AA_DISSOCIATION_MS);
  return { aaTachy, aaPaced, dissociated };
}

/**
 * Ventricle during atrial overdrive (Handbook 7.3A): a 1:1 tachycardia (V-V before pacing within AA_DISSOCIATION_MS
 * of the atrial TCL) whose V-V stays at its own cycle while the atria follow the pacing cycle, and which runs on
 * after pacing: the atria were dissociated from the tachycardia, so they are not part of its mechanism (VT when the
 * QRS is wide, with rare exceptions). vvTachy: median V-V before pacing; vvPaced: median V-V after the second stimulus.
 */
function ventricularDissociation(vs, first, lastStim, pacedCl, tcl, { captured, entrained, terminated }) {
  const pre = vs.filter((v) => v < first).slice(-5);
  const vvTachy = pre.length >= 3 ? Math.round(median(cycles(pre))) : null;
  const paced = cycles(vs.filter((v) => v > first + (pacedCl || 0) && v <= lastStim));
  const vvPaced = paced.length >= 2 ? Math.round(median(paced)) : null;
  const oneToOne = vvTachy != null && tcl != null && Math.abs(vvTachy - tcl) <= AA_DISSOCIATION_MS;
  const steady = oneToOne && vvPaced != null && paced.every((c) => Math.abs(c - vvTachy) <= AA_DISSOCIATION_MS);
  const atriaDissociated = Boolean(captured && entrained && !terminated && steady && Math.abs(vvTachy - pacedCl) > AA_DISSOCIATION_MS);
  return { vvTachy, vvPaced, atriaDissociated };
}

/**
 * Overdrive interpretation: the teaching rules (AT by V-A-A-V; AVNRT versus AVRT by PPI - TCL and
 * SA - VA). A dissociated ventricle reads 'dissociated': AVRT excluded, AVNRT or AT remain. Atria dissociated
 * during atrial overdrive read 'atriaDissociated': the atria are not part of the mechanism (Handbook 7.3A).
 */
export function interpretOverdrive(r) {
  if (!r || !r.captured || r.terminated) return null;
  if (r.atriaDissociated) return 'atriaDissociated';
  if (r.dissociated) return 'dissociated';
  if (!r.entrained) return null;
  if (r.response === 'VAAV') return 'at';
  if (r.response === 'VAV') {
    if (r.cppiTcl != null && r.cppiTcl < CPPI_CUTOFF) return 'avrt';
    if (r.cppiTcl === CPPI_CUTOFF) return 'indeterminate';
    if (r.ppiTcl == null || r.saVa == null) return 'indeterminate';
    const long = (r.ppiTcl ?? 0) > PPI_CUTOFF, saLong = (r.saVa ?? 0) > SA_VA_CUTOFF;
    return long && saLong ? 'avnrt' : !long && !saLong ? 'avrt' : 'indeterminate';
  }
  return null;
}

/** Entrainment mapping rule: PPI - TCL at most 30 ms puts the pacing site in the circuit. */
export const interpretSite = (r) => (r && r.ppiTcl != null ? (r.ppiTcl <= 30 ? 'inCircuit' : 'outside') : null);

/** Atrial cycle length on a site's channel before t (median of the last four A-A). */
export function atrialCycle(events, site, t) {
  const a = tOf(events, PACE_CHANNEL[site], 'A').filter((x) => x <= t).slice(-5);
  return a.length >= 3 ? Math.round(median(cycles(a))) : null;
}

// Incremental pacing without pauses (Handbook 2.7A-B and 2.8, pp. 47-51): the cycle starts at 560 ms, a little
// faster than sinus rhythm, and shortens by 10 ms about every 3 s down to the Wenckebach point or the floor of 300 ms
// (pacing is usually not faster during basic testing); the panel stops the train at the first block. planProtocol
// takes a lower `floor` to go on below 300 ms. The same steps serve atrial (AV WCL) and ventricular (VA WCL) pacing.
export const AVBCL_PLAN = Object.freeze({ start: 560, step: 10, floor: 300, stepMs: 3000 });
export const VABCL_PLAN = AVBCL_PLAN;
// A QRS more than this after its His is not conducted from it (block below the His); teaching window.
export const HV_WINDOW = 150;
// VA of the last 1:1 step at least this much longer than at the first: decremental retrograde conduction
// (a node); less: fixed VA, as over an accessory pathway. Teaching threshold.
export const VA_DECREMENT_MS = 10;
// A paced V within this long after a non-retrograde atrial activation (or with one before its VA window ends) may meet
// a node and atrium already taken by that beat (teaching window, about an atrial ERP).
const SINUS_COLLISION_MS = 200;

/**
 * Protocol plans: every step's stimuli and the time its readout window ends.
 * A continuous plan (incremental pacing) is delivered as one train; the
 * other plans deliver one step at a time.
 */
export function planProtocol(kind, { start, site = 'hra', drive = ERP_PROTOCOL_S1, floor = AVBCL_PLAN.floor, sinusCl = 800 }) {
  const steps = [];
  let t = start;
  if (kind === 'avbcl' || kind === 'vabcl') {
    const { start: first, step, stepMs } = AVBCL_PLAN;
    const at = kind === 'vabcl' ? 'rv' : site;   // incremental ventricular pacing from the RV apex
    for (let cl = first; cl >= floor; cl -= step) {
      const n = Math.max(4, Math.round(stepMs / cl));
      const stims = Array.from({ length: n }, (_, i) => ({ t: t + i * cl, site: at }));
      // Read after the last beat of the step has reached the ventricle.
      steps.push({ cl, stims, end: stims[n - 1].t + 600, continuous: true });
      t = stims[n - 1].t + cl - step;   // the next step follows at its own, shorter cycle
    }
  } else if (kind === 'erp') {
    for (let s2 = 400; s2 >= 200; s2 -= 10) {
      // drive: S1S1 (ERP_DRIVES); refractoriness shortens at the faster one (ep-live-substrates.js RESTITUTION).
      const stims = Array.from({ length: 8 }, (_, i) => ({ t: t + i * drive, site }));
      stims.push({ t: stims[7].t + s2, site });
      steps.push({ s2, s1: drive, stims, end: stims[8].t + 1700 });
      t = stims[8].t + 1800;
    }
  } else if (kind === 'snrt') {
    const { drives, beats, readMs } = SNRT_PLAN;
    for (const cl of drives) {
      const stims = Array.from({ length: beats }, (_, i) => ({ t: t + i * cl, site }));
      steps.push({ cl, sinusCl, stims, end: stims[beats - 1].t + readMs });
      t = stims[beats - 1].t + readMs + 100;
    }
  } else if (kind === 'sact') {
    // Placed on the sinus rhythm with placeSact (stimulus times from the A1 here).
    const { start: k, step, limit, rest } = SACT_PLAN;
    for (let c = Math.round((k * sinusCl) / 10) * 10; c >= limit; c -= step) {
      steps.push({ coupling: c, sinusCl, stims: [{ t: c, site: 'hra' }], end: c + rest * sinusCl });
    }
  } else if (kind === 'vt') {
    // Adaptive: only the first step; nextVtStep gives each next one from the readout.
    const first = vtStep(0, VT_PROTOCOL.s2Start[VT_STAGES[0].drive], {});
    steps.push({ ...first, stims: first.stims.map((x) => ({ ...x, t: x.t + t })), end: first.end + t });
  }
  return steps;
}

// Handbook 7.1 (pp. 155-156, Figure 7.1): abbreviated programmed ventricular stimulation from the RV apex.
// Eight-beat drives; S2 at 600 ms, S2S3 at 600, S2 at 400, S2S3 at 400, then S2S3S4 at 600 and at 400.
// The newest extrastimulus is shortened until VT or refractoriness; the earlier ones are held just above
// their ERP (hold). For risk assessment the handbook stops at three extrastimuli, two drive cycle lengths
// and two sites (p. 158); only the RV apex is paced here.
export const VT_STAGES = Object.freeze([[600, 1], [600, 2], [400, 1], [400, 2], [600, 3], [400, 3]].map(([drive, extras]) => Object.freeze({ drive, extras })));
// S2 start per drive, step, lower limit, hold above ERP and readout after the last extrastimulus (teaching values;
// the handbook gives the sequence, not these numbers). A new S3 or S4 starts at the held coupling before it.
export const VT_PROTOCOL = Object.freeze({ n: 8, s2Start: Object.freeze({ 600: 350, 400: 300 }), step: 10, limit: 200, hold: 20, readMs: 2500 });

/** One VT protocol step (stimuli from t = 0; place it with ep-live-stim.js placeDrive). */
function vtStep(stage, coupling, held) {
  const { drive, extras } = VT_STAGES[stage];
  const couplings = [...(held[drive] || []).slice(0, extras - 1), coupling];
  const stims = Array.from({ length: VT_PROTOCOL.n }, (_, i) => ({ t: i * drive, site: 'rv' }));
  let at = stims[stims.length - 1].t;
  for (const c of couplings) { at += c; stims.push({ t: at, site: 'rv' }); }
  return { stage, drive, extras, couplings, coupling, held, label: `S${extras + 1}`, stims, end: at + VT_PROTOCOL.readMs };
}

/**
 * Next step of the VT protocol after a step's readout, from t = 0, or null when it is over: a sustained
 * monomorphic VT stops it at the inducing stage; refractoriness (or the lower limit) ends a stage and
 * holds that extrastimulus ERP + hold for the stages after it; after the sixth stage it ends.
 */
export function nextVtStep(step, row) {
  if (row.vt) return null;
  const { step: dec, limit, hold, s2Start } = VT_PROTOCOL;
  if (row.capture && step.coupling - dec >= limit) return vtStep(step.stage, step.coupling - dec, step.held);
  const kept = (step.held[step.drive] || []).slice(0, step.extras - 1);
  const held = { ...step.held, [step.drive]: Object.freeze([...kept, row.capture ? limit : step.coupling + hold]) };
  const stage = step.stage + 1;
  if (stage >= VT_STAGES.length) return null;
  const { drive, extras } = VT_STAGES[stage];
  return vtStep(stage, extras === 1 ? s2Start[drive] : held[drive][extras - 2], held);
}

/** Retrograde A sequence on the CS after t: 'concentric' (proximal first) or 'eccentric', or null. */
function csSequence(events, t) {
  const first = (ch) => of(events, ch, 'A').find((a) => RETRO.has(a.origin) && a.t > t && a.t < t + 300)?.t;
  const prox = first('cs-910'), dist = first('cs-12');
  return prox == null || dist == null ? null : prox <= dist ? 'concentric' : 'eccentric';
}

/** One protocol step's readout. */
export function analyzeStep(kind, events, step) {
  const ch = PACE_CHANNEL[step.stims[0].site];
  const aOn = of(events, ch, 'A'), hisA = of(events, 'his-d', 'A'), hisH = of(events, 'his-d', 'H');
  const surfaceV = tOf(events, 'ecg-ii', 'V');
  const capture = (s) => aOn.find((a) => a.t >= s.t && a.t <= s.t + CAPTURE_MS);
  const junctionA = (s) => hisA.find((a) => a.t >= s.t && a.t <= s.t + JUNCTION_MS && !RETRO.has(a.origin));
  // The His this stimulus produced: H events name their junctional A (aj), so a
  // long AH that ends after the next stimulus is still read on its own beat.
  const hisOf = (s) => { const a = junctionA(s); return a ? hisH.find((h) => h.aj != null && Math.abs(h.aj - a.t) < 2) || null : null; };
  const conducted = (s) => { const a = junctionA(s), h = hisOf(s); return a && h ? Math.round(h.t - a.t) : null; };
  if (kind === 'avbcl') {
    // Handbook 2.8: the level of rate-dependent block, in the node (an A without an H: AH block) or below it
    // (an H without a QRS: HV block). A step is read in its steady state: its first beat is the change from the cycle
    // before (in the first step a long-short sequence from the spontaneous rhythm, which can meet a long bundle ERP).
    // A pre-excited beat without a visible His went down an accessory pathway (Handbook 5.4): conducted, not AH block.
    const deltas = tOf(events, 'ecg-ii', 'delta');
    const beats = step.stims.slice(1).filter((s) => capture(s)).map((s) => {
      const h = hisOf(s), pre = deltas.some((d) => d > s.t && d <= s.t + Math.min(step.cl, 250));
      if (!h) return pre ? { level: null, pre, ah: null } : { level: 'AH' };
      const v = surfaceV.find((x) => x >= h.t && x <= h.t + HV_WINDOW);
      if (v == null) return pre ? { level: null, pre, ah: conducted(s) } : { level: 'HV', ah: conducted(s) };
      return { level: null, pre, ah: conducted(s), hv: Math.round(v - h.t), pr: Math.round(v - s.t) };
    });
    const ok = beats.filter((b) => !b.level), last = ok[ok.length - 1], blocked = beats.filter((b) => b.level);
    return {
      cl: step.cl, captured: beats.length, block: blocked.length > 0, level: blocked[0]?.level ?? null, blocked: blocked.length, pre: beats.filter((b) => b.pre).length,
      ah: last?.ah ?? null, hv: last?.hv ?? null, pr: last?.pr ?? null, maxAh: Math.max(0, ...ok.map((b) => b.ah)),
      // Stimulus to QRS longer than the pacing cycle with 1:1 conduction.
      prOverPp: ok.some((b) => b.pr != null && b.pr > step.cl)
    };
  }
  if (kind === 'vabcl') return analyzeVaStep(events, step);
  if (kind === 'erp') {
    const s2 = step.stims[step.stims.length - 1], s1 = step.stims[step.stims.length - 2];
    const cap = Boolean(capture(s2));
    const ah = cap ? conducted(s2) : null;
    const h = ah != null ? hisOf(s2).t : null;
    const echo = h != null && hisA.some((a) => RETRO.has(a.origin) && a.t > h && a.t < h + 300);
    // Handbook ch. 2: the AV node's input is A1A2 on the His catheter, not S1S2.
    const a1 = junctionA(s1), a2 = cap ? junctionA(s2) : null;
    const a1a2 = a1 && a2 ? Math.round(a2.t - a1.t) : null;
    // H1H2: the AV node's output interval (Handbook ch. 2); its shortest value is the AV nodal FRP.
    const h1 = hisOf(s1), h1h2 = h != null && h1 ? Math.round(h - h1.t) : null;
    const vs = tOf(events, 'rv', 'V').filter((v) => v > s2.t && v < step.end);
    const sustained = vs.length >= 4 && cycles(vs).slice(-3).every((c) => c < 500) && !sinusRun(events, s2.t, step.end);
    return { s2: step.s2, a1a2, h1h2, capture: cap, ah, ahS1: conducted(s1), echo, echoSequence: echo ? csSequence(events, h) : null, sustained };
  }
  if (kind === 'vt') {
    // Monomorphic VT ('vt' beats) against a polymorphic run ('pvt' beats, Handbook 7.2B) and a repetitive response.
    const last = step.stims[step.stims.length - 1].t;
    const rv = of(events, 'rv', 'V').filter((e) => e.t > last && e.t <= step.end);
    const vt = rv.filter((e) => e.origin === 'vt').map((e) => e.t);
    const sustained = vt.length >= 4;
    return { stage: step.stage, drive: step.drive, extras: step.extras, couplings: step.couplings, coupling: step.coupling,
      capture: rv.some((e) => e.origin === 'rv' && e.t - last <= CAPTURE_MS), vt: sustained, vtCl: sustained ? Math.round(median(cycles(vt))) : null,
      pvt: rv.filter((e) => e.origin === 'pvt').length, rvr: rv.filter((e) => e.origin === 'rvr').length };
  }
  if (kind === 'snrt') return analyzeSnrtStep(events, step);
  if (kind === 'sact') return analyzeSactStep(events, step);
  return null;
}

/**
 * One SNRT drive (Handbook 2.2A): last stimulus to the first atrial activity after it on the HRA. Not measurable when that
 * activity is not sinus (P axis and activation sequence; here its origin; reason 'notSinus'), and a later sinus beat is
 * not read instead; nor when the drive is not faster than the basic sinus cycle (no overdrive pacing: 'noOverdrive').
 * TRT runs from the last stimulus to the sinus beat closing the first cycle back at the basic sinus cycle (TRT_TOLERANCE).
 */
function analyzeSnrtStep(events, step) {
  const last = step.stims[step.stims.length - 1].t, scl = step.sinusCl ?? null;
  const hra = of(events, 'hra', 'A').filter((a) => a.t > last + CAPTURE_MS && a.t <= step.end);
  const first = hra[0];
  const out = { cl: step.cl, lastStim: last, firstOrigin: first?.origin ?? null, reason: null, snrt: null, csnrt: null, trt: null, returnCycles: [] };
  if (scl != null && step.cl >= scl) return { ...out, measurable: false, reason: 'noOverdrive' };
  if (!first || first.origin !== 'sinus') return { ...out, measurable: first ? false : null, reason: first ? 'notSinus' : null };
  const snrt = Math.round(first.t - last);
  const sinus = hra.filter((a) => a.origin === 'sinus').map((a) => a.t), back = cycles(sinus);
  const at = scl != null ? back.findIndex((c) => c <= scl * (1 + TRT_TOLERANCE)) : -1;
  return { ...out, measurable: true, snrt, csnrt: scl != null ? snrt - scl : null, trt: at >= 0 ? Math.round(sinus[at + 1] - last) : null,
    returnCycles: back.slice(0, 4).map(Math.round) };
}

/** SACT step (Handbook 2.2B) on the sinus rhythm: S2 coupled to the next sinus A (A1) after `now`, then the rest. */
export function placeSact(step, events, now) {
  const scl = step.sinusCl, last = of(events, 'hra', 'A').filter((a) => a.origin === 'sinus' && a.t <= now).at(-1)?.t ?? now;
  let a1 = last;
  while (a1 + step.coupling < now + 20) a1 += scl;
  const s2 = Math.round(a1 + step.coupling);
  return { ...step, stims: [{ t: s2, site: step.stims[0].site }], end: s2 + SACT_PLAN.rest * scl };
}

/** Response to an atrial extrastimulus in sinus rhythm from A1A1 and A1A2 + A2A3 (Handbook 2.2B, Figure 2.2b i-iv). */
export function sactResponse(a1a1, sum, tol = SACT_TOLERANCE) {
  if (a1a1 == null || sum == null) return null;
  if (sum >= 2 * a1a1 - tol) return 'compensatory';   // collision outside the node, no reset
  if (Math.abs(sum - a1a1) <= tol) return 'interpolated';   // entrance into the node blocked
  return sum < a1a1 - tol ? 'echo' : 'reset';        // a very early A3 (sinus node echo); else the node reset
}

/** One SACT step: A1A1 (the sinus cycle before), A1A2, A2A3 on the HRA and the response. */
function analyzeSactStep(events, step) {
  const s2 = step.stims[0].t, hra = of(events, 'hra', 'A');
  const sinus = hra.filter((a) => a.origin === 'sinus' && a.t < s2).map((a) => a.t), [a0, a1] = sinus.slice(-2);
  const a2 = hra.find((a) => a.t >= s2 && a.t <= s2 + CAPTURE_MS);
  const out = { coupling: step.coupling, capture: Boolean(a2), a1a1: null, a1a2: null, a2a3: null, sum: null, response: null };
  if (!a2 || a1 == null) return out;
  const a3 = hra.find((a) => a.t > a2.t + CAPTURE_MS);
  const a1a1 = a0 != null ? Math.round(a1 - a0) : step.sinusCl, a1a2 = Math.round(a2.t - a1), a2a3 = a3 ? Math.round(a3.t - a2.t) : null;
  const sum = a2a3 != null ? a1a2 + a2a3 : null;
  return { ...out, a1a1, a1a2, a2a3, sum, response: sactResponse(a1a1, sum) };
}

/**
 * SACT summary (Handbook 2.2B): the zone of reset is the A1A2 range over which A2A3 does not vary; there
 * SACT = (A2A3 - A1A1) / 2, graded against 50-115 ms (p. 236). Counts of the four responses; the coupling that
 * no longer captured the atrium ends the protocol.
 */
function summarizeSact(rows) {
  const read = rows.filter((r) => r.capture && r.response), reset = read.filter((r) => r.response === 'reset');
  const a2a3 = reset.map((r) => r.a2a3), a1a2 = reset.map((r) => r.a1a2);
  const a1a1 = read.length ? median(read.map((r) => r.a1a1)) : null, plateau = reset.length ? median(a2a3) : null;
  const sact = plateau != null && a1a1 != null ? Math.round((plateau - a1a1) / 2) : null;
  const counts = Object.fromEntries(['compensatory', 'reset', 'interpolated', 'echo'].map((k) => [k, read.filter((r) => r.response === k).length]));
  return {
    sact, grade: gradeRange(sact, SINUS_NODE_RANGE.sact), a1a1, plateau, zone: reset.length ? [Math.min(...a1a2), Math.max(...a1a2)] : null,
    flat: reset.length ? Math.max(...a2a3) - Math.min(...a2a3) <= SACT_TOLERANCE : null, counts, noCapture: rows.find((r) => !r.capture)?.coupling ?? null
  };
}

/**
 * SNRT series summary (Handbook 2.2A, p. 236): the longest SNRT, CSNRT and TRT over the measurable drives, each with
 * its drive cycle, against < 1.5 s, < 550 ms and < 5 s; a drive without a return to the basic cycle in the window
 * counts as TRT beyond it. Drives not measurable (no overdrive, first return not sinus) are listed with the reason.
 */
function summarizeSnrt(rows, sinusCl) {
  const ok = rows.filter((r) => r.measurable).map((r) => ({ ...r, csnrt: r.csnrt ?? r.snrt - sinusCl }));
  const top = (k) => ok.reduce((b, r) => (r[k] != null && (b == null || r[k] > b[k]) ? r : b), null);
  const s = top('snrt'), c = top('csnrt'), tr = top('trt');
  const trtOver = ok.some((r) => r.trt == null);
  const snrtLong = s != null && s.snrt > SINUS_NODE_RANGE.snrt, csnrtLong = c != null && c.csnrt > CSNRT_LIMIT;
  const trtLong = trtOver || (tr != null && tr.trt > SINUS_NODE_RANGE.trt);
  return {
    snrt: s?.snrt ?? null, snrtAt: s?.cl ?? null, csnrt: c?.csnrt ?? null, csnrtAt: c?.cl ?? null, trt: tr?.trt ?? null, trtAt: tr?.cl ?? null,
    trtOver, snrtLong, csnrtLong, trtLong, abnormal: snrtLong || csnrtLong || trtLong, drives: rows.map((r) => r.cl),
    notMeasurable: rows.filter((r) => r.measurable === false).map((r) => ({ cl: r.cl, reason: r.reason, origin: r.firstOrigin }))
  };
}

/**
 * Incremental ventricular pacing step (Handbook 2.7B, p. 36): each captured RV beat conducts back to the atria
 * (a retrograde A on the His catheter before the next beat) or blocks. With the retrograde His the VA splits into
 * VH (His-Purkinje) and HA (node); a block with a retrograde His and no A is in the node, one without even the His
 * below it, in the His-Purkinje system (Tracing 2.7b). A VA longer than the cycle is not read here.
 */
function analyzeVaStep(events, step) {
  const rvV = of(events, 'rv', 'V'), hisA = of(events, 'his-d', 'A'), retroH = of(events, 'his-d', 'H').filter((h) => h.retro);
  const own = hisA.filter((a) => !RETRO.has(a.origin)).map((a) => a.t);
  const collides = (v) => own.some((t) => t > v.t - SINUS_COLLISION_MS && t <= v.t + step.cl + 20);
  const read = step.stims.map((s) => rvV.find((v) => v.origin === 'rv' && v.t >= s.t && v.t <= s.t + CAPTURE_MS)).filter(Boolean).map((v) => {
    const h = retroH.find((x) => Math.abs(x.v - v.t) < 2) || null;
    const a = hisA.find((x) => RETRO.has(x.origin) && x.t > v.t + 20 && x.t <= v.t + step.cl + 20);
    if (!a) return { level: h ? 'node' : 'hps', collides: collides(v) };
    return { level: null, va: Math.round(a.t - v.t), vh: h ? Math.round(h.t - v.t) : null, ha: h && a.t > h.t ? Math.round(a.t - h.t) : null, v: v.t };
  });
  // A blocked beat met by a sinus (non-retrograde) atrial activation before the retrograde capture of the atria took
  // over in this step is a collision, not VA block: skipped. With no conduction at all it is VA block (dissociation).
  const firstOk = read.findIndex((b) => !b.level);
  const beats = read.filter((b, i) => !(b.collides && firstOk >= 0 && i < firstOk));
  const ok = beats.filter((b) => !b.level), last = ok[ok.length - 1], blocked = beats.filter((b) => b.level);
  return { cl: step.cl, captured: beats.length, conducted: ok.length, block: blocked.length > 0, level: blocked[0]?.level ?? null,
    va: last?.va ?? null, vh: last?.vh ?? null, ha: last?.ha ?? null, sequence: last ? csSequence(events, last.v) : null };
}

/** Incremental ventricular pacing summary: VA WCL and its level, VA, VH and HA from the first to the last 1:1 step, the sequence. */
function summarizeVabcl(rows) {
  const stop = rows.findIndex((r) => r.block);
  const read = stop >= 0 ? rows.slice(0, stop) : rows;
  const first = read[0], last = read[read.length - 1];
  const noVa = rows.length > 0 && rows.every((r) => !r.conducted);
  const vaDelta = first && last && first.va != null && last.va != null ? last.va - first.va : null;
  return {
    vabcl: stop >= 0 && !noVa ? rows[stop].cl : null, level: stop >= 0 && !noVa ? rows[stop].level : null, noVa,
    floor: rows.length ? rows[rows.length - 1].cl : null, vaFirst: first?.va ?? null, vaLast: last?.va ?? null, vaDelta,
    decremental: vaDelta != null ? vaDelta >= VA_DECREMENT_MS : null,
    haFirst: first?.ha ?? null, haLast: last?.ha ?? null, vhFirst: first?.vh ?? null, vhLast: last?.vh ?? null,
    sequenceFirst: first?.sequence ?? null, sequence: last?.sequence ?? null
  };
}

/** Protocol summary from the step readouts. */
export function summarizeProtocol(kind, rows, { sinusCl = 800, drugs = {} } = {}) {
  if (kind === 'avbcl') {
    // Rows after the first block are not read (the panel stops the train there).
    const stop = rows.findIndex((r) => r.block);
    const read = stop >= 0 ? rows.slice(0, stop) : rows;
    const pr = read.find((r) => r.prOverPp);
    // AH jump between consecutive steps: >= 50 ms for the 10 ms shorter cycle.
    const jumpAt = read.findIndex((r, i) => i > 0 && r.ah != null && read[i - 1].ah != null && r.ah - read[i - 1].ah >= 50);
    return {
      avbcl: stop >= 0 ? rows[stop].cl : null, level: stop >= 0 ? rows[stop].level ?? 'AH' : null, jump: jumpAt > 0 ? read[jumpAt].cl : null,
      prOverPp: pr?.cl ?? null, prAh: pr?.ah ?? null, maxAh: Math.max(0, ...read.map((r) => r.maxAh)),
      hv: read.length ? read[read.length - 1].hv ?? null : null, floor: rows.length ? rows[rows.length - 1].cl : null
    };
  }
  if (kind === 'vabcl') return summarizeVabcl(rows);
  if (kind === 'erp') {
    // Steps after an induced tachycardia are not baseline measurements.
    const stop = rows.findIndex((r) => r.sustained);
    if (stop >= 0) rows = rows.slice(0, stop + 1);
    const aerp = rows.find((r) => !r.capture)?.s2 ?? null;
    // The AV nodal ERP is read as the His-catheter A1A2 of the first blocked step; S2 stays alongside.
    const blocked = rows.find((r) => r.capture && r.ah == null);
    const avnErp = blocked ? blocked.a1a2 ?? blocked.s2 : null, avnErpS2 = blocked?.s2 ?? null;
    let jump = null;
    for (let i = 1; i < rows.length; i++) if (rows[i].ah != null && rows[i - 1].ah != null && rows[i].ah - rows[i - 1].ah >= 50) { jump = rows[i].s2; break; }
    const echoRow = rows.find((r) => r.echo);
    // AV nodal FRP: the shortest H1H2 of a baseline (not tachycardia) step, read only once the node has blocked.
    const outputs = rows.filter((r) => !r.sustained && r.h1h2 != null).map((r) => r.h1h2);
    const avnFrp = blocked && outputs.length ? Math.min(...outputs) : null;
    return { aerp, avnErp, avnErpS2, avnFrp, jump, echo: echoRow?.s2 ?? null, echoSequence: echoRow?.echoSequence ?? null, induced: rows.find((r) => r.sustained)?.s2 ?? null };
  }
  if (kind === 'vt') return summarizeVt(rows, drugs);
  if (kind === 'snrt') return summarizeSnrt(rows, sinusCl);
  if (kind === 'sact') return summarizeSact(rows);
  return {};
}

/**
 * Handbook 7.2B (pp. 157-158): specificity of an induced ventricular arrhythmia. A sustained monomorphic VT
 * is specific however it was induced; a polymorphic run (or VF) from three or more extrastimuli may be
 * nonspecific, from one or two it is a grey zone. Isoproterenol or a second site raise sensitivity at the
 * cost of specificity (flagged in `lowered`). null: nothing induced.
 */
export function vtSpecificity({ monomorphic = false, polymorphic = false, extras = 0, iso = false, secondSite = false } = {}) {
  const grade = monomorphic ? 'specific' : polymorphic ? (extras >= 3 ? 'nonspecific' : 'grey') : null;
  return { grade, lowered: [iso && 'iso', secondSite && 'site'].filter(Boolean) };
}

/** VT protocol summary: the inducing stage, the first polymorphic run, and whether all six stages were run. */
function summarizeVt(rows, drugs) {
  const at = (r) => (r ? { stage: r.stage + 1, drive: r.drive, extras: r.extras, couplings: r.couplings } : null);
  const vt = rows.find((r) => r.vt), pvt = rows.find((r) => r.pvt > 0);
  const last = rows[rows.length - 1];
  const done = Boolean(last && !vt && last.stage === VT_STAGES.length - 1 && (!last.capture || last.coupling - VT_PROTOCOL.step < VT_PROTOCOL.limit));
  return {
    induced: vt ? { ...at(vt), cl: vt.vtCl } : null, polymorphic: pvt ? { ...at(pvt), beats: pvt.pvt } : null,
    stages: last ? last.stage + 1 : 0, notInducible: done,
    specificity: vtSpecificity({ monomorphic: Boolean(vt), polymorphic: Boolean(pvt), extras: pvt?.extras ?? 0, iso: Boolean(drugs.iso) })
  };
}

/** A value against an expected [low, high] range: 'short', 'normal' or 'long' (null without a value). */
export const gradeRange = (value, [lo, hi]) => (value == null ? null : value < lo ? 'short' : value > hi ? 'long' : 'normal');

/** Autonomic state of a run from the drugs given: 'baseline', 'iso', 'atropine' or 'both'. */
export function autonomicState(drugs = {}) {
  const iso = Boolean(drugs.iso), atropine = Boolean(drugs.atropine);
  return iso && atropine ? 'both' : iso ? 'iso' : atropine ? 'atropine' : 'baseline';
}

// Refractory readings of a summary: the extrastimulus protocol (aerp, avnErp, avnFrp) or a programmed
// run (ep-live-stim.js summarizeProgrammed). Only a single extrastimulus (S2) run gives a standard ERP.
function refractoryValues(sum) {
  if ('aerp' in sum) return { aerp: sum.aerp, avnErp: sum.avnErp, avnFrp: sum.avnFrp };
  if (sum.label !== 'S2') return {};
  return sum.ventricular ? { verp: sum.erp } : { aerp: sum.erp, avnErp: sum.nodeErpA1A2 ?? sum.nodeErp };
}

/**
 * A refractory summary graded against REFRACTORY_RANGE (Handbook ch. 9 p. 236), with the drive cycle
 * it was measured at, the autonomic state, and the other drive cycle to repeat it at (ERP_DRIVES).
 */
export function gradeRefractory(sum, { drive = null, drugs = {} } = {}) {
  const values = refractoryValues(sum);
  const grades = Object.fromEntries(Object.entries(values).filter(([, v]) => v != null)
    .map(([k, v]) => [k, { value: v, grade: gradeRange(v, REFRACTORY_RANGE[k]) }]));
  const otherDrives = ERP_DRIVES.filter((d) => d !== drive);
  return { ...sum, drive, autonomic: autonomicState(drugs), grades, repeatAt: otherDrives.length < ERP_DRIVES.length ? otherDrives : [...ERP_DRIVES] };
}

/**
 * VA linking after atrial overdrive pacing (Ho 2019 ch 5, figs 5-26 and
 * 5-27). AVNRT and ORT return through a fixed retrograde structure (the AV
 * node or the pathway), so the VA interval of the first beat after pacing
 * matches the VA during the tachycardia: delta VA < 10 ms (linked). In AT
 * the VA is not a conduction interval but follows the atrial return at the
 * pacing site: delta VA > 10 ms (not linked).
 * VA is read from the RV ventricular electrogram to the HRA atrial one; the
 * first returned A is the first HRA A not captured by a stimulus. A return
 * later than one tachycardia cycle after its V means pacing ended the
 * tachycardia: verdict 'terminated'.
 */
export function analyzeVaLinking(events, stims, { tolerance = VA_LINK_MS } = {}) {
  if (!stims || !stims.length) return null;
  const firstStim = stims[0].t, lastStim = stims[stims.length - 1].t;
  const as = tOf(events, 'hra', 'A'), vs = tOf(events, 'rv', 'V');
  const aTachy = before(as, firstStim);
  // A sinus A is not a tachycardia return through a fixed retrograde route: no linking test (Handbook 3.1A).
  if ((events.hra || []).find((e) => e.type === 'A' && e.t === aTachy)?.origin === 'sinus') return null;
  const vTachy = aTachy != null ? before(vs, aTachy) : null;
  const captured = (a) => stims.some((s) => a - s.t >= 0 && a - s.t <= 60);
  const aReturn = as.find((a) => a > lastStim && !captured(a));
  const vReturn = aReturn != null ? before(vs, aReturn) : null;
  if (vTachy == null || vReturn == null || vReturn < lastStim) return null;
  // Whole ms, as the console reads them (decremental conduction gives fractional event times).
  const vaTachy = Math.round(aTachy - vTachy), vaReturn = Math.round(aReturn - vReturn);
  // A return later than one tachycardia cycle after its V is not the tachycardia: pacing ended it.
  const aaTachy = aTachy - (before(as, aTachy) ?? -Infinity);
  if (vaReturn >= aaTachy) return { vaTachy, vaReturn, deltaVa: null, linked: null, verdict: 'terminated' };
  const deltaVa = Math.abs(vaReturn - vaTachy);
  const linked = deltaVa < tolerance;
  return { vaTachy, vaReturn, deltaVa, linked, verdict: linked ? 'linked' : 'unlinked' };
}
