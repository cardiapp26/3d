// Pure parameter composer for the PV Loop & MCS studio (no DOM), shared by the panel and Node tests.
// Layering order: engine defaults -> disease preset -> hemodynamic example scenario -> stackable drugs -> MCS -> manual sliders.

import { DEFAULT_PARAMS, PARAM_LIMITS } from './pvloop-engine.js';
import { DRUG_GROUPS, DISEASE_GROUPS } from './pvloop-data.js';
import { ALL_SCENARIOS } from './pvloop-scenarios.js';

export const ALL_DRUGS = Object.fromEntries(DRUG_GROUPS.flatMap((g) => g.items).map((d) => [d.id, d]));
export const ALL_DISEASES = Object.fromEntries(DISEASE_GROUPS.flatMap((g) => g.items).map((d) => [d.id, d]));

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Compute combined parameter object from disease + scenario + stackable drugs + MCS + manual slider overrides. */
export function composePvParams({ diseaseId = null, scenarioId = null, drugIds = [], mcsId = null, manualOverrides = {} } = {}) {
  const base = {
    ...DEFAULT_PARAMS,
    ...(diseaseId && ALL_DISEASES[diseaseId] ? ALL_DISEASES[diseaseId].params : {}),
    ...(scenarioId && ALL_SCENARIOS[scenarioId] ? ALL_SCENARIOS[scenarioId].params : {})
  };
  let eesMul = 1;
  let rvMul = 1;
  let rsAdd = 0;
  let vsAdd = 0;
  let bAdd = 0;
  let hrAdd = 0;

  for (const id of drugIds) {
    const d = ALL_DRUGS[id];
    if (!d) continue;
    if (d.eesMul) eesMul *= d.eesMul;
    if (d.rvMul) rvMul *= d.rvMul;
    if (d.rsAdd) rsAdd += d.rsAdd;
    if (d.vsAdd) vsAdd += d.vsAdd;
    if (d.bAdd) bAdd += d.bAdd;
    if (d.hrAdd) hrAdd += d.hrAdd;
  }

  const composed = {
    ...base,
    ees: clamp(base.ees * eesMul, PARAM_LIMITS.ees[0], PARAM_LIMITS.ees[1]),
    rvGain: clamp((base.rvGain ?? 1) * rvMul, 0.35, 1.8),
    rs: clamp(base.rs + rsAdd, PARAM_LIMITS.rs[0], PARAM_LIMITS.rs[1]),
    vs: clamp(base.vs + vsAdd, PARAM_LIMITS.vs[0], PARAM_LIMITS.vs[1]),
    b: clamp(base.b + bAdd, PARAM_LIMITS.b[0], PARAM_LIMITS.b[1]),
    hr: clamp(Math.round(base.hr + hrAdd), PARAM_LIMITS.hr[0], PARAM_LIMITS.hr[1]),
    mcs: mcsId || null
  };

  for (const [k, v] of Object.entries(manualOverrides)) {
    if (k in PARAM_LIMITS && Number.isFinite(v)) {
      composed[k] = clamp(v, PARAM_LIMITS[k][0], PARAM_LIMITS[k][1]);
    }
  }
  return composed;
}

/** Full composer state for a scenario (disease pill, drugs, MCS) exactly as the studio applies it. */
export function scenarioState(scenarioId) {
  const sc = ALL_SCENARIOS[scenarioId];
  if (!sc) return null;
  return {
    scenarioId: sc.id,
    diseaseId: sc.disease || null,
    drugIds: [...(sc.drugs || [])],
    mcsId: sc.mcs || null,
    manualOverrides: {}
  };
}

/** Composer state for the comparison ghost loop: 'normal' baseline or the same patient before drugs/MCS. */
export function scenarioGhostState(scenarioId) {
  const sc = ALL_SCENARIOS[scenarioId];
  if (!sc || !sc.ghost) return null;
  if (sc.ghost === 'normal') return {};
  // 'untreated' = same patient without drugs/MCS; an object picks a specific earlier step, e.g. { mcs: 'va-ecmo' }
  const step = typeof sc.ghost === 'object' ? sc.ghost : {};
  return { scenarioId: sc.id, diseaseId: sc.disease || null, drugIds: [...(step.drugs || [])], mcsId: step.mcs || null, manualOverrides: {} };
}
