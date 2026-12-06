/**
 * Schematic vasoactive-drug model for teaching, enriched with ACC 2025 cardiogenic shock
 * invasive hemodynamic indices (Sinha et al., JACC 2025;85:1618-1641):
 * CI, CPO = (MAP x CO) / 451, estimated PCWP, RAP/PCWP ratio, PAPi, pulse pressure ratio,
 * and dynamic SCAI shock stage estimate.
 * Circulation stays strictly anchored to SVR = 80 x (MAP - CVP) / CO.
 * Numbers show direction and rough magnitude only, never a predicted patient response.
 */
export const BASELINE = { hr: 80, contractility: 1, svr: 1300, cvp: 8, sv: 60, map: 0 };
export const RECEPTORS = ['alpha1', 'beta1', 'beta2', 'd1', 'v1', 'at1', 'pde3', 'ca', 'no', 'veno'];

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));

/** Saturating activation: half-maximal at half the label range, capped at 1.2 * weight. */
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
 * Circulation response. Contractility and rate come from beta1, PDE3, and Ca2+ sensitization;
 * tone from alpha1, V1, AT1 (vasoconstriction) vs beta2, D1, PDE3, KATP/Ca-sensitizer, NO (vasodilation).
 */
export function hemodynamics(
  profile,
  {
    baroreflex = true,
    venousReturn = 1,
    svrScale = 1,
    contractScale = 1,
    pcwpBase = 10,
    rvImpaired = false,
    drugCount = 0,
  } = {}
) {
  const base = { ...BASELINE, svr: BASELINE.svr * svrScale };
  const caSens = profile.ca ?? 0;
  // Inotropes act on the muscle that is left, so their effect scales with starting contractility.
  const inotropy = contractScale * (1 + 0.65 * profile.beta1 + 0.55 * profile.pde3 + 0.45 * caSens);
  const chrono = 1 + 0.45 * profile.beta1 + 0.12 * profile.beta2 + 0.1 * profile.pde3 + 0.04 * caSens;
  const tone =
    1 +
    1.15 * profile.alpha1 +
    0.75 * profile.v1 +
    0.95 * profile.at1 -
    0.45 * profile.beta2 -
    0.25 * profile.d1 -
    0.35 * profile.pde3 -
    0.28 * caSens -
    0.5 * profile.no;
  const svr = clamp(base.svr * tone, 250, 3000);
  const preload =
    base.cvp *
    venousReturn *
    (1 + 0.35 * profile.alpha1 + 0.2 * profile.v1 - 0.2 * profile.pde3 - 0.12 * caSens - 0.45 * profile.veno);
  const afterloadPenalty = 1 - 0.45 * clamp(svr / BASELINE.svr - 1, 0, 1.6);
  const sv = clamp(base.sv * inotropy * afterloadPenalty * Math.sqrt(clamp(preload / base.cvp, 0.3, 1.8)), 12, 140);
  let hr = clamp(base.hr * chrono, 40, 190);
  let co = (hr * sv) / 1000;
  let map = preload + (co * svr) / 80;
  let finalSvr = svr;

  if (baroreflex) {
    // Baroreflex: a rising pressure withdraws sympathetic drive from both the rate and the vessels.
    const reflex = clamp((map - 75) / 75, -0.5, 1.5);
    const floor = chrono > 1 ? base.hr : 38;
    hr = clamp(hr * (1 - 0.3 * reflex), floor, 190);
    finalSvr = clamp(svr * (1 - 0.22 * Math.max(0, reflex)), 250, 3000);
    co = (hr * sv) / 1000;
    map = preload + (co * finalSvr) / 80;
  }

  return finish({
    hr,
    sv,
    co,
    svr: finalSvr,
    map,
    preload,
    inotropy,
    pcwpBase,
    rvImpaired,
    profile,
    drugCount,
  });
}

function finish({ hr, sv, co, svr, map, preload, inotropy, pcwpBase, rvImpaired, profile, drugCount }) {
  const pp = clamp(sv * 1.1 * (svr / BASELINE.svr) ** 0.35, 14, 110);
  const systolic = map + pp * 0.45;
  const diastolic = map - pp * 0.3;

  // ACC 2025 derived invasive hemodynamic metrics (Sinha et al., JACC 2025)
  const ci = co / 1.9; // assuming standard 1.9 m2 BSA
  const cpo = (map * co) / 451; // Cardiac Power Output (W), <0.6 W marks severe CS
  const afterloadCongestion = clamp((svr / BASELINE.svr - 1) * 4.5, -3, 7);
  const unload = 7.5 * (profile.veno ?? 0) + 4.5 * (profile.pde3 ?? 0) + 3.0 * (profile.no ?? 0) + 2.5 * (profile.ca ?? 0);
  const pcwp = clamp(pcwpBase + afterloadCongestion - unload - (inotropy - 1) * 2.5, 4, 34);
  const rapPcwpRatio = preload / Math.max(4, pcwp);

  // Pulmonary artery pulsatility index: PAPi = (PASP - PADP) / RAP
  const paPulse = rvImpaired
    ? clamp(10 * (0.75 + 0.45 * inotropy) * (1 - 0.18 * (profile.alpha1 ?? 0)), 6, 26)
    : clamp(16 * (0.85 + 0.25 * inotropy), 10, 32);
  const papi = paPulse / Math.max(3, preload);
  const ppRatio = (systolic - diastolic) / Math.max(40, systolic);

  // Dynamic SCAI Shock Stage indicator (A = At risk/normal, B = Beginning, C = Classic, D = Deteriorating, E = Extremis)
  let scaiStage = 'A';
  if (map < 50 || cpo < 0.45 || co < 2.2) {
    scaiStage = 'E';
  } else if ((cpo < 0.6 || map < 60) && drugCount >= 2) {
    scaiStage = 'D';
  } else if (cpo < 0.65 || map < 65 || ci < 2.2) {
    scaiStage = 'C';
  } else if (drugCount >= 1 || hr > 105 || ppRatio < 0.25 || pcwp > 18 || preload > 15) {
    scaiStage = 'B';
  }

  // ACC 2025 congestion phenotype classification (Section 4.4)
  let congestion = 'euvolemic';
  if (pcwp > 15 && preload > 15) congestion = 'biventricular';
  else if (pcwp > 15) congestion = 'lv';
  else if (preload > 15) congestion = 'rv';

  return {
    hr,
    sv,
    co,
    svr,
    map,
    cvp: preload,
    inotropy,
    systolic,
    diastolic,
    mvo2: inotropy * (hr / BASELINE.hr) * (svr / BASELINE.svr) ** 0.4,
    ci,
    cpo,
    pcwp,
    rapPcwpRatio,
    papi,
    ppRatio,
    scaiStage,
    congestion,
  };
}

/** Shock presets shift the starting circulation before any drug is given. */
export const SHOCK_STATES = {
  normal: { svr: 1, contract: 1, venous: 1, pcwpBase: 10, rvImpaired: false },
  septic: { svr: 0.45, contract: 0.9, venous: 0.75, pcwpBase: 9, rvImpaired: false },
  cardiogenic: { svr: 1.35, contract: 0.45, venous: 1.1, pcwpBase: 23, rvImpaired: false },
  cs_normotensive: { svr: 1.65, contract: 0.52, venous: 1.25, pcwpBase: 22, rvImpaired: false },
  cs_rv: { svr: 1.3, contract: 0.55, venous: 2.1, pcwpBase: 12, rvImpaired: true },
  hypovolemic: { svr: 1.3, contract: 1, venous: 0.45, pcwpBase: 5, rvImpaired: false },
};

/** Apply a shock state by scaling the baseline terms, then run the drug profile on top. */
export function runCase(entries, { shock = 'normal', baroreflex = true } = {}) {
  const state = SHOCK_STATES[shock];
  if (!state) throw new RangeError(`Unknown shock state: ${shock}`);
  const baseOptions = {
    baroreflex,
    venousReturn: state.venous,
    svrScale: state.svr,
    contractScale: state.contract,
    pcwpBase: state.pcwpBase,
    rvImpaired: state.rvImpaired,
  };
  const profile = receptorProfile(entries);
  return {
    profile,
    before: hemodynamics(receptorProfile([]), { ...baseOptions, drugCount: 0 }),
    after: hemodynamics(profile, { ...baseOptions, drugCount: entries.length }),
  };
}

/** One arterial pressure beat, t in 0..1 of the cardiac cycle. */
export function arterialWave(t, { systolic, diastolic }) {
  const pp = systolic - diastolic;
  if (t < 0.12) return diastolic + pp * Math.sin((t / 0.12) * Math.PI / 2);
  if (t < 0.32) return diastolic + pp * (0.72 + 0.28 * Math.cos(((t - 0.12) / 0.2) * Math.PI));
  if (t < 0.38) return diastolic + pp * (0.36 + 0.1 * Math.sin(((t - 0.32) / 0.06) * Math.PI));
  return diastolic + pp * 0.36 * Math.exp(-(t - 0.38) * 3.4);
}
