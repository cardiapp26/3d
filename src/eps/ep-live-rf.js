/*
 * RF responses of the live EP laboratory (ep-live-model.js), kept apart so the model stays small. rfPlan tells
 * the model, for a target in a case, when the lesion completes and whether junctional beats run while it heats;
 * a staged response (avjNodeFactor, avjStage) changes AV nodal conduction with the time RF has been on.
 *
 * Handbook 8.3C: slow pathway ablation endpoints (SP_RF), with accelerated junctional beats during RF.
 *
 * Handbook 8.2A (pp. 179-181, Tracing 8.2a-ii): AV node ablation for permanent AF with a poorly controlled
 * ventricular rate. Within seconds of the onset of current a junctional tachycardia appears, gradually slows
 * and is followed by a period of Wenckebach AV block, then complete AV block; even at the successful site
 * complete heart block may take 10-20 s or more of RF. In a case with avjRf the compact node target follows
 * that sequence (AVJ_RF) and blocks only after blockAt ms of continuous RF; an earlier stop leaves AV nodal
 * conduction to recover over recoverMs and the next application starts again from zero. Other cases keep the
 * single RF_LESION_MS lesion at the compact node. Only the 10-20 s comes from the handbook; every number of
 * AVJ_RF is a teaching value. The staged state ({ start, stop }) is a plain value.
 *
 * Handbook 8.1B (pp. 177-178), 8.5D (pp. 201-204), 8.8A (p. 223): reversible effects (createRfHolds). RF at the
 * accessory pathway of the case (AP_RF) blocks it within a few seconds (the handbook's examples: 0.7 and 1.6 s), and
 * the application is continued for at least 30 s; stopped earlier the tissue is injured rather than necrotic and
 * conduction returns, seen here at the 30-minute observation (observe). During orthodromic AVRT the block falls in
 * the retrograde limb, so the tachycardia ends on a V (rfEnding; Tracing 8.5d-iii). Cryo (CRYO) at a septal or
 * pathway target: cryomapping (0 to -20 C) gives the effect reversibly, it fades on rewarming; cryoablation (below
 * -40 C) makes the lesion permanent after freezeMs of continuous freezing, an earlier stop also rewarms.
 */
import { RF_LESION_MS, LIVE_SITES } from './ep-live-substrates.js';

// Slow pathway ablation endpoints (Handbook 8.3C). The usual outcome: no jump in the AV nodal curve and a
// shorter fast pathway ERP, so AV block comes at a shorter A1A2 than the pre-ablation jump. A case with
// sp.residual keeps a modified slow pathway after its first lesion: it still conducts antegradely (the
// jump persists) but its wave no longer turns up the fast pathway, so neither echoes nor AVNRT, even on
// isoproterenol; a second lesion removes it. The handbook gives no numbers: fpErpShortening and
// residualErpRise are teaching values (the residual pathway recovers later than the native one).
export const SP_RF = Object.freeze({ fpErpShortening: 40, residualErpRise: 50 });
export const residualSp = (sp) => ({ ah: sp.ah, dec: sp.dec, tau: sp.tau, erp: sp.erp + SP_RF.residualErpRise, modified: true });
// Accelerated junctional beats while RF heats the slow pathway region: the first after `at` ms, then every `cl` ms.
const SP_JUNCTIONAL = Object.freeze({ at: 900, cl: 620 });

/**
 * AV junction ablation (Handbook 8.2A, Tracing 8.2a-ii), times from the RF onset (ms). junctionalAt: the first
 * junctional beat; junctionalCl: its cycle, slowing from the first to the second value until wenckAt, when the
 * junctional rhythm gives way to Wenckebach AV block. A His conducted from the AF resets the focus. From
 * junctionalAt the injured node conducts less: its antegrade ERP is nodeFactor[0] times the case's own, rising to
 * nodeFactor[1] at blockAt, when complete AV block forms (the handbook's 10-20 s), so the junctional rhythm takes
 * over first and the AF then conducts with Wenckebach-type delay and dropped beats. recoverMs: after an earlier
 * stop the nodal effect fades over this time. Teaching values except blockAt's range.
 */
export const AVJ_RF = Object.freeze({ junctionalAt: 2000, junctionalCl: Object.freeze([380, 700]), wenckAt: 7000, nodeFactor: Object.freeze([1.4, 3]), blockAt: 15000, recoverMs: 5000 });

const lerp = (a, b, x) => a + (b - a) * Math.min(1, Math.max(0, x));

/**
 * Accessory pathway RF (Handbook 8.1B, 8.5D): block effectAt ms after the onset (the handbook's examples 0.7 and
 * 1.6 s; 1 s here), a permanent lesion after durableMs of continuous RF (the handbook's "at least 30 s").
 */
export const AP_RF = Object.freeze({ effectAt: 1000, durableMs: 30000 });
/**
 * Cryo (Handbook 8.8A, p. 223): mapC, cryomapping temperature (the handbook's reversible range 0 to -20 C); ablateC,
 * the irreversible threshold (below -40 C). effectAt (cooling to the effect), freezeMs (continuous freezing for a
 * permanent lesion) and rewarmMs (the effect fades after a stop) are teaching values: the handbook gives no times.
 */
export const CRYO = Object.freeze({ mapC: -20, ablateC: -40, effectAt: 3000, freezeMs: 30000, rewarmMs: 2000 });
export const ENERGIES = Object.freeze(['rf', 'cryo-map', 'cryo']);
export const CRYO_TARGETS = Object.freeze(['slow-pathway', 'compact-node', 'left-lateral', 'posteroseptal']);

/** What a reversible effect at target takes from case p while it lasts (set) and gives back (restore); null: nothing there. */
export function holdOf(target, p) {
  if ((target === 'left-lateral' && p.ap?.insertion === 'ap') || (target === 'posteroseptal' && p.ap?.insertion === 'aps')) return { set: { ap: null }, restore: { ap: p.ap } };
  if (target === 'slow-pathway' && p.sp) return { set: { sp: null }, restore: { sp: p.sp } };
  if (target === 'compact-node' && !p.avBlock) return { set: { avBlock: true, blockLevel: 'node' }, restore: { avBlock: false, blockLevel: p.blockLevel } };
  return null;
}

/**
 * An application (energy of ENERGIES) at a target in a case p; hold: a reversible effect already there (createRfHolds).
 * kind: 'lesion' (RF_LESION_MS), 'avj' (AVJ_RF), 'ap' (AP_RF), 'cryo-map' or 'cryo'. lesionMs: continuous time to a
 * permanent lesion (null: never); effectAt: the reversible effect (null: none); junctionalAt: first junctional beat
 * (null: none); staged: AVJ_RF. null: no such application (cryo away from CRYO_TARGETS).
 */
export function rfPlan(target, p, energy = 'rf', hold = null) {
  const plan = (kind, lesionMs, effectAt = null, junctionalAt = null) => ({ kind, lesionMs, effectAt, junctionalAt, staged: kind === 'avj' });
  if (energy !== 'rf') return ENERGIES.includes(energy) && CRYO_TARGETS.includes(target) ? plan(energy, energy === 'cryo' ? CRYO.freezeMs : null, CRYO.effectAt) : null;
  if ('ap' in ((hold ?? holdOf(target, p))?.set ?? {})) return plan('ap', AP_RF.durableMs, AP_RF.effectAt);
  if (target === 'compact-node' && p.avjRf) return plan('avj', AVJ_RF.blockAt, null, AVJ_RF.junctionalAt);
  return plan('lesion', RF_LESION_MS, null, target === 'slow-pathway' && p.sp ? SP_JUNCTIONAL.at : null);
}

/**
 * Reversible effects by target on the model's live parameters p (mutated in place, as the model does): take(target,
 * token, energy) applies the hold (false: nothing there), release(target) gives it back and calls onRelease (the
 * model reapplies its drugs). The record of each hold is frozen and replaced, never edited.
 */
export function createRfHolds(p, onRelease) {
  let held = Object.freeze({});
  return {
    entry: (target) => held[target] ?? null,
    take(target, token, energy) {
      const h = held[target] ?? holdOf(target, p);
      if (!h) return false;
      Object.assign(p, h.set);
      held = Object.freeze({ ...held, [target]: Object.freeze({ set: h.set, restore: h.restore, token, energy }) });
      return true;
    },
    release(target) {
      const h = held[target];
      if (!h) return false;
      Object.assign(p, h.restore);
      held = Object.freeze(Object.fromEntries(Object.entries(held).filter(([k]) => k !== target)));
      onRelease();
      return true;
    },
    targets: () => Object.keys(held)
  };
}

const TACHY_RR = 520;   // a ventricular cycle below this (about 115/min) is a tachycardia, as in the adenosine readout
const isTachyA = (e) => e.type === 'A' && e.origin !== 'sinus' && !LIVE_SITES.includes(e.origin);
/**
 * How a running tachycardia met a block at t (Handbook 8.5D, 6.2), read from the events of at least 3 s before t up
 * to end: null (no tachycardia before t), { kind: 'paced' } (RV pacing hides it: stop pacing and look),
 * { kind: 'continues', tcl } or { kind: 'ended', tcl, last: 'V' | 'A', at }: the last tachycardia event. A last V
 * (no A after it) is block in the retrograde limb; a last A, block in the antegrade limb.
 */
export function rfEnding(events, t, end) {
  const rv = (events.rv || []).filter((e) => e.type === 'V');
  if (rv.some((e) => e.origin === 'rv' && e.t >= t - 3000)) return { kind: 'paced' };
  const vs = rv.filter((e) => e.origin !== 'rv' && e.origin !== 'rvr').map((e) => e.t), pre = vs.filter((v) => v < t);
  const rr = pre.slice(1).map((v, i) => v - pre[i]).slice(-3);
  if (rr.length < 2 || !rr.every((x) => x < TACHY_RR)) return null;
  const tcl = rr[rr.length - 1];
  let i = pre.length - 1;
  while (i + 1 < vs.length && vs[i + 1] - vs[i] < 1.4 * tcl) i++;
  if (end - vs[i] < 1.4 * tcl) return { kind: 'continues', tcl: Math.round(tcl) };
  const lastA = (events['his-d'] || []).some((e) => isTachyA(e) && e.t > vs[i] && e.t - vs[i] < 0.9 * tcl);
  return { kind: 'ended', tcl: Math.round(tcl), last: lastA ? 'A' : 'V', at: Math.round(vs[i]) };
}

/** Cycle to the next junctional beat during RF (rf: { token, staged }) at t, or null when the junctional rhythm is over. */
export function rfJunctionalCl(rf, t) {
  if (!rf.staged) return SP_JUNCTIONAL.cl;
  const ms = t - rf.token, { junctionalAt, junctionalCl, wenckAt } = AVJ_RF;
  return ms >= wenckAt ? null : Math.round(lerp(junctionalCl[0], junctionalCl[1], (ms - junctionalAt) / (wenckAt - junctionalAt)));
}

/** Antegrade AV nodal ERP factor after ms of continuous RF (1 before the junctional stage). */
const factorAt = (ms) => (ms < AVJ_RF.junctionalAt ? 1 : lerp(AVJ_RF.nodeFactor[0], AVJ_RF.nodeFactor[1], (ms - AVJ_RF.junctionalAt) / (AVJ_RF.blockAt - AVJ_RF.junctionalAt)));

/** Factor on the antegrade AV nodal ERP at t from a staged application avj ({ start, stop: null while RF is on }); 1 without one. */
export function avjNodeFactor(avj, t) {
  if (!avj) return 1;
  const off = avj.stop != null && t > avj.stop, f = factorAt((off ? avj.stop : t) - avj.start);
  return off ? 1 + (f - 1) * Math.max(0, 1 - (t - avj.stop) / AVJ_RF.recoverMs) : f;
}

/** The staged application stopped at t (RF off or a shock); unchanged when there is none or it already stopped. */
export const stopAvj = (avj, t) => (avj && avj.stop == null ? Object.freeze({ ...avj, stop: t }) : avj);

/** Stage at t: 'heating', 'junctional', 'wenckebach' while RF is on, 'recovering' after an early stop, 'recovered', or null. */
export function avjStage(avj, t) {
  if (!avj) return null;
  if (avj.stop != null && t > avj.stop) return factorAt(avj.stop - avj.start) > 1 && t - avj.stop < AVJ_RF.recoverMs ? 'recovering' : 'recovered';
  const ms = t - avj.start;
  return ms < AVJ_RF.junctionalAt ? 'heating' : ms < AVJ_RF.wenckAt ? 'junctional' : 'wenckebach';
}
