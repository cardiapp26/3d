/*
 * Idiopathic VT mechanism helpers (ep-live-model.js hooks): RVOT VT (triggered
 * activity, Handbook 7.4B) and fascicular VT (verapamil-sensitive reentry,
 * Handbook 7.4C). Keeps the model file from growing; every function is a pure
 * predicate on the substrate, the drug state or the bolus window.
 */

/** Triggered VT (RVOT) is inducible only under isoproterenol (catecholamine-dependent). */
export const idioVtInducible = (mech, drugs) => mech !== 'triggered' || (drugs.iso && !drugs.betaBlocker);

/**
 * Whether a drug change should stop a running idiopathic VT:
 * - triggered (RVOT): iso turned off, or beta-blocker given (removes catecholamine drive);
 * - fascicular: verapamil given (calcium-channel-dependent reentry).
 * Scar VT (mech undefined) is unaffected by any drug here.
 */
export function idioVtDrugStop(mech, drugs) {
  if (mech === 'triggered' && (!drugs.iso || drugs.betaBlocker)) return true;
  if (mech === 'fascicular' && drugs.verapamil) return true;
  return false;
}

/**
 * Whether an adenosine bolus terminates a triggered VT focus at time t:
 * adenosine abolishes the cAMP-mediated triggered activity directly
 * (Handbook 7.4B), not via AV nodal block. Active during the full bolus
 * window (from onset through the block phase).
 */
export const triggeredVtTerminated = (bolus, t) => bolus != null && t >= bolus.start && t < bolus.end;
