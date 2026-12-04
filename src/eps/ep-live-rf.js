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
 * AVJ_RF is a teaching value. The staged state ({ start, stop }) is a plain value, so a later response (a short
 * application whose effect returns, cryomapping) can be added as another plan beside this one.
 */
import { RF_LESION_MS } from './ep-live-substrates.js';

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

/** RF at a target in a case p: lesionMs of continuous RF completes the lesion; junctionalAt: first junctional beat (null: none); staged: AVJ_RF. */
export function rfPlan(target, p) {
  if (target === 'compact-node' && p.avjRf) return { lesionMs: AVJ_RF.blockAt, junctionalAt: AVJ_RF.junctionalAt, staged: true };
  return { lesionMs: RF_LESION_MS, junctionalAt: target === 'slow-pathway' && p.sp ? SP_JUNCTIONAL.at : null, staged: false };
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
