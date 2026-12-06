// Heart Valves & TAVI Simulator · pure-JS clinical risk engine, step kinematics & S-curve math.
// Reuses the canonical TAVI annulus perpendicularity math from Cardiac CT (`taviCoplanarCraCauDeg`).

import { taviCoplanarCraCauDeg } from '../../ct/cardiac-ct-sim.js';
import { NATIVE_MORPHOLOGIES, TAVI_STEPS, VALVE_PLATFORMS } from './tavi-data.js';

export const COPLANAR_PRESETS = Object.freeze({
  coplanar: { id: 'coplanar', laoRaoDeg: 12, craCauDeg: taviCoplanarCraCauDeg(12) },
  overlap: { id: 'overlap', laoRaoDeg: -16, craCauDeg: taviCoplanarCraCauDeg(-16) }
});

/** Return the full annular coplanar S-curve from RAO 50° to LAO 50°. */
export function buildTaviSCurve() {
  const pts = [];
  for (let alpha = -50; alpha <= 50; alpha += 5) {
    pts.push({ laoRaoDeg: alpha, craCauDeg: taviCoplanarCraCauDeg(alpha) });
  }
  return pts;
}

/**
 * Evaluate clinical TAVI risk metrics based on implantation depth, membranous septum length,
 * coronary ostial height, valve platform (BEV/SEV), morphology, and commissural alignment.
 */
export function evaluateTaviRisks({
  valveType = 'bev',
  morphology = 'tricuspid-as',
  depthMm = 3.0,
  memSeptumMm = 4.5,
  lcaHeightMm = 11.5,
  commissuralAligned = true,
  deployed = false
} = {}) {
  const depth = Math.max(0, Math.min(8, Number(depthMm) || 0));
  const ms = Math.max(2, Math.min(8, Number(memSeptumMm) || 4.5));
  const lca = Math.max(6, Math.min(18, Number(lcaHeightMm) || 11.5));

  // 1. Conduction / Pacemaker (PPI) Risk: depth exceeding membranous septum compresses His/LBB!
  const msDelta = depth - ms;
  let ppiLevel = 'low';
  let ppiPct = valveType === 'sev' ? 11 : 6;
  if (msDelta >= 1.2 || depth >= 6.5) {
    ppiLevel = 'high';
    ppiPct = valveType === 'sev' ? 32 : 21;
  } else if (msDelta >= -0.5 || depth >= 4.8) {
    ppiLevel = 'moderate';
    ppiPct = valveType === 'sev' ? 19 : 12;
  }

  // 2. Coronary Obstruction / Re-Access Risk
  let coroLevel = 'low';
  if (lca < 9.5 || (lca < 11.0 && depth < 1.8)) {
    coroLevel = 'high';
  } else if (lca < 11.2 || (valveType === 'sev' && !commissuralAligned)) {
    coroLevel = 'moderate';
  }

  // 3. Paravalvular Leak (PVL) Risk
  let pvlLevel = 'none';
  if (depth < 1.2 || (morphology === 'bicuspid-1' && depth < 2.2)) {
    pvlLevel = 'moderate';
  } else if (morphology === 'bicuspid-1' || depth < 2.0 || (valveType === 'sev' && depth > 6.5)) {
    pvlLevel = 'mild';
  }

  // 4. Hemodynamics (pre-TAVI severe AS vs post-TAVI bioprosthesis)
  const preGrad = morphology === 'bicuspid-1' ? 56 : 52;
  const postGrad = valveType === 'sev' ? 7 : 10;
  const postAva = valveType === 'sev' ? 2.15 : 1.95;

  return {
    ppiLevel,
    ppiPct,
    msDelta: Math.round(msDelta * 10) / 10,
    coroLevel,
    pvlLevel,
    meanGradientMmHg: deployed ? postGrad : preGrad,
    avaCm2: deployed ? postAva : 0.72
  };
}

/**
 * Compute synchronized 3D & Fluoroscopy mechanical state for a TAVI step (0..7).
 */
export function computeTaviState({
  stepIndex = 0,
  valveType = 'bev',
  morphology = 'tricuspid-as',
  depthMm = 3.0,
  memSeptumMm = 4.5,
  lcaHeightMm = 11.5,
  commissuralAligned = true,
  laoRaoDeg = 12,
  craCauDeg = null
} = {}) {
  const n = TAVI_STEPS.length;
  const idx = Math.max(0, Math.min(n - 1, Math.floor(Number(stepIndex) || 0)));
  const step = TAVI_STEPS[idx];
  const platform = VALVE_PLATFORMS.find((v) => v.id === valveType) || VALVE_PLATFORMS[0];
  const morph = NATIVE_MORPHOLOGIES.find((m) => m.id === morphology) || NATIVE_MORPHOLOGIES[0];
  const clampedLao = Math.max(-75, Math.min(75, Number(laoRaoDeg) || 0));
  const coplanarCraCauDeg = taviCoplanarCraCauDeg(Math.max(-50, Math.min(50, clampedLao)));
  const resolvedCraCau = Number.isFinite(craCauDeg)
    ? Math.max(-45, Math.min(45, Number(craCauDeg)))
    : coplanarCraCauDeg;

  const deployed = idx >= 5;
  const rapidPacing = idx === 2 || idx === 4 || (idx === 5 && platform.id === 'bev');

  // Prosthesis expansion fraction (0 = absent/crimped, 0.75 = partial SEV / mid-balloon, 1.0 = full)
  let prosthesisVisible = idx >= 3;
  let expansion = 0;
  if (idx === 3) expansion = 0.08;
  else if (idx === 4) expansion = platform.id === 'sev' ? 0.76 : 0.55;
  else if (idx >= 5) expansion = 1.0;

  const risks = evaluateTaviRisks({
    valveType: platform.id,
    morphology: morph.id,
    depthMm,
    memSeptumMm,
    lcaHeightMm,
    commissuralAligned,
    deployed
  });

  return {
    stepIndex: idx,
    stepCount: n,
    step,
    platform,
    morphology: morph,
    params: {
      depthMm: Number(depthMm),
      memSeptumMm: Number(memSeptumMm),
      lcaHeightMm: Number(lcaHeightMm),
      commissuralAligned: Boolean(commissuralAligned),
      laoRaoDeg: clampedLao,
      craCauDeg: resolvedCraCau,
      coplanarCraCauDeg
    },
    devices: {
      pigtailVisible: idx <= 6,
      stiffWireVisible: idx >= 1 && idx <= 6,
      bavBalloonVisible: idx === 2,
      deliveryCatheterVisible: idx >= 3 && idx <= 6,
      prosthesisVisible,
      expansion,
      nativeCuspPinning: idx >= 5 ? 1 : (idx === 4 ? 0.55 : (idx === 2 ? 0.35 : 0)),
      aortogramFlash: idx === 0 || idx === 6,
      rapidPacing
    },
    risks
  };
}
