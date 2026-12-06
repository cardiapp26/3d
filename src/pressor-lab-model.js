/**
 * Schematic vasoactive-drug model for teaching. Receptor activation is a saturating function of
 * the fraction of the label dose range; the circulation is the textbook identity
 * SVR = 80 x (MAP - CVP) / CO, solved for MAP. Numbers show direction and rough magnitude only,
 * never a predicted patient response or a dosing recommendation.
 */
export const BASELINE = { hr: 80, contractility: 1, svr: 1300, cvp: 8, sv: 60, map: 0 };
export const RECEPTORS = ['alpha1', 'beta1', 'beta2', 'd1', 'v1', 'at1', 'pde3', 'no', 'veno'];

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));

/** Saturating activation: half-maximal at half the label range, capped at 1. */
export function activation(fraction, weight) {
  if (weight <= 0) return 0;
  const f = clamp(fraction, 0, 1);
  return clamp(weight * (1.6 * f) / (0.6 + f), 0, 1.2 * weight);
}

/** Dose fraction (0..1) of one entry inside its drug's label range. */
export function doseFraction(drug, dose) {
  const span = drug.dose.max - drug.dose.min;
  return span > 0 ? clamp((dose - drug.dose.min) / span, 0, 1) : 0;
}

/** The lowest label dose is still a working dose, so it keeps a floor of the receptor effect. */
export const DOSE_FLOOR = 0.15;

/** Receptor activation summed over the running infusions (same receptor adds, then saturates). */
export function receptorProfile(entries) {
  const out = Object.fromEntries(RECEPTORS.map(id => [id, 0]));
  for (const { drug, dose } of entries) {
    const f = DOSE_FLOOR + (1 - DOSE_FLOOR) * doseFraction(drug, dose);
    for (const id of RECEPTORS) {
      const weight = typeof drug.receptors[id] === 'function' ? drug.receptors[id](f) : drug.receptors[id] ?? 0;
      out[id] += activation(f, weight);
    }
  }
  for (const id of RECEPTORS) out[id] = clamp(out[id], 0, 1.4);
  return out;
}

/**
 * Circulation response. Contractility and rate come from beta1 and PDE3; tone from alpha1, V1
 * (vasoconstriction), beta2, D1 and PDE3 (vasodilation). Stroke volume falls as afterload rises
 * and rises with contractility and preload (venoconstriction raises stressed volume).
 */
export function hemodynamics(profile, { baroreflex = true, venousReturn = 1, svrScale = 1, contractScale = 1 } = {}) {
  const base = { ...BASELINE, svr: BASELINE.svr * svrScale };
  // Inotropes act on the muscle that is left, so their effect scales with the starting contractility.
  const inotropy = contractScale * (1 + 0.65 * profile.beta1 + 0.55 * profile.pde3);
  const chrono = 1 + 0.45 * profile.beta1 + 0.12 * profile.beta2 + 0.1 * profile.pde3;
  const tone = 1 + 1.15 * profile.alpha1 + 0.75 * profile.v1 + 0.95 * profile.at1 - 0.45 * profile.beta2 - 0.25 * profile.d1 - 0.35 * profile.pde3 - 0.5 * profile.no;
  const svr = clamp(base.svr * tone, 250, 3000);
  const preload = base.cvp * venousReturn * (1 + 0.35 * profile.alpha1 + 0.2 * profile.v1 - 0.2 * profile.pde3 - 0.45 * profile.veno);
  const afterloadPenalty = 1 - 0.45 * clamp(svr / BASELINE.svr - 1, 0, 1.6);
  const sv = clamp(base.sv * inotropy * afterloadPenalty * Math.sqrt(clamp(preload / base.cvp, 0.3, 1.8)), 12, 140);
  let hr = clamp(base.hr * chrono, 40, 190);
  let co = (hr * sv) / 1000;
  let map = preload + (co * svr) / 80;
  if (baroreflex) {
    // Baroreflex: a rising pressure withdraws sympathetic drive from both the rate and the vessels.
    const reflex = clamp((map - 75) / 75, -0.5, 1.5);
    // Reflex withdrawal cannot pull the rate below the drug's own direct chronotropic effect.
    const floor = chrono > 1 ? base.hr : 38;
    hr = clamp(hr * (1 - 0.3 * reflex), floor, 190);
    const relaxed = clamp(svr * (1 - 0.22 * Math.max(0, reflex)), 250, 3000);
    co = (hr * sv) / 1000;
    map = preload + (co * relaxed) / 80;
    return finish({ hr, sv, co, svr: relaxed, map, preload, inotropy });
  }
  return finish({ hr, sv, co, svr, map, preload, inotropy });
}

function finish({ hr, sv, co, svr, map, preload, inotropy }) {
  const pp = clamp(sv * 1.1 * (svr / BASELINE.svr) ** 0.35, 14, 110);
  return {
    hr, sv, co, svr, map, cvp: preload, inotropy,
    systolic: map + pp * 0.45, diastolic: map - pp * 0.3,
    mvo2: inotropy * (hr / BASELINE.hr) * (svr / BASELINE.svr) ** 0.4,
  };
}

/** Shock presets shift the starting circulation before any drug is given. */
export const SHOCK_STATES = {
  normal: { svr: 1, contract: 1, venous: 1 },
  septic: { svr: 0.45, contract: 0.9, venous: 0.75 },
  cardiogenic: { svr: 1.35, contract: 0.45, venous: 1.1 },
  hypovolemic: { svr: 1.3, contract: 1, venous: 0.45 },
};

/** Apply a shock state by scaling the baseline terms, then run the drug profile on top. */
export function runCase(entries, { shock = 'normal', baroreflex = true } = {}) {
  const state = SHOCK_STATES[shock];
  if (!state) throw new RangeError(`Unknown shock state: ${shock}`);
  const options = { baroreflex, venousReturn: state.venous, svrScale: state.svr, contractScale: state.contract };
  const profile = receptorProfile(entries);
  return { profile, before: hemodynamics(receptorProfile([]), options), after: hemodynamics(profile, options) };
}

/** One arterial pressure beat, t in 0..1 of the cardiac cycle. */
export function arterialWave(t, { systolic, diastolic }) {
  const pp = systolic - diastolic;
  if (t < 0.12) return diastolic + pp * Math.sin((t / 0.12) * Math.PI / 2);
  if (t < 0.32) return diastolic + pp * (0.72 + 0.28 * Math.cos(((t - 0.12) / 0.2) * Math.PI));
  if (t < 0.38) return diastolic + pp * (0.36 + 0.1 * Math.sin(((t - 0.32) / 0.06) * Math.PI));
  return diastolic + pp * 0.36 * Math.exp(-(t - 0.38) * 3.4);
}
