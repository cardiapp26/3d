// Scoring & Cutting Balloon Plaque Modification Mechanics Engine
// Pure ES module (no DOM / Three.js) computing synchronized 3D, OCT, and Fluoroscopy mechanical states.

import { DEFAULT_ANATOMY, DEVICE_BY_ID, DEVICES, LESION_PRESETS } from './plaque-data.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Compute synchronized mechanical state for a device, step index (0..6 or 'final'), and lesion anatomy.
 */
export function computePlaqueState(deviceId = 'cutting', stepIndex = 0, anatomy = {}) {
  const device = DEVICE_BY_ID[deviceId] || DEVICES[0];
  const lesion = LESION_PRESETS.find((l) => l.id === anatomy.lesionId) || LESION_PRESETS[1];
  const vesselDiamMm = clamp(Number(anatomy.vesselDiamMm) || DEFAULT_ANATOMY.vesselDiamMm, 2.5, 4.0);
  const stepCount = device.steps.length;
  const idx = stepIndex === 'final'
    ? stepCount - 1
    : clamp(Math.floor(Number(stepIndex) || 0), 0, stepCount - 1);
  const step = device.steps[idx];

  const isPlain = device.id === 'plain-nc';
  const refAreaMm2 = Math.PI * Math.pow(vesselDiamMm * 0.5, 2);
  const baseMlaMm2 = refAreaMm2 * Math.pow(1 - lesion.stenosisPct / 100, 1.55);

  // Balloon visibility, inflation [0..1], pressure (atm), blade/wire exposure [0..1]
  let balloonVisible = idx >= 1 && idx <= 5;
  let inflation = 0;
  let pressureAtm = 0;
  let elementsExposed = 0;
  let dogBoning = 0;      // [0..1] central waist pinching with edge over-expansion (plain NC in calcium)
  let axialSlipMm = 0;    // watermelon-seeding longitudinal slippage (plain NC in ISR/calcium)
  let fractureDepth = 0;  // [0..1] depth of controlled 3-axis plaque incision / calcium fracture
  let dissectionFlap = 0; // [0..1] uncontrolled jagged edge dissection (plain NC peak+)
  let plaqueExpand = 0;   // [0..1] durable lumen gain
  let finalStentVisible = idx === 6;
  let stentExpansionPct = 0;

  if (idx === 1) {
    inflation = 0.04;
    pressureAtm = 0;
    elementsExposed = 0.08;
  } else if (idx === 2) {
    // Low-pressure anchoring (3-4 atm)
    inflation = 0.42;
    pressureAtm = 4;
    elementsExposed = isPlain ? 0 : 0.72;
    axialSlipMm = isPlain ? (lesion.isIsr ? 1.7 : 0.85) : 0;
    plaqueExpand = 0.14;
  } else if (idx === 3) {
    // Stepwise inflation
    inflation = 0.76;
    pressureAtm = isPlain ? 14 : (device.id === 'cutting' ? 8 : (device.id === 'scoring-nc' ? 12 : 10));
    elementsExposed = isPlain ? 0 : 1.0;
    dogBoning = isPlain ? (lesion.calciumArcDeg >= 200 ? 0.85 : 0.48) : 0.06;
    axialSlipMm = isPlain ? (lesion.isIsr ? 2.1 : 1.0) : 0;
    fractureDepth = isPlain ? 0 : 0.55;
    plaqueExpand = isPlain ? 0.30 : 0.52;
  } else if (idx === 4) {
    // Peak modification / fracture
    inflation = 1.0;
    pressureAtm = device.ratedBurstAtm;
    elementsExposed = isPlain ? 0 : 1.0;
    dogBoning = isPlain ? (lesion.calciumArcDeg >= 200 ? 0.92 : 0.52) : 0.04;
    fractureDepth = isPlain ? 0 : 1.0;
    dissectionFlap = isPlain ? 0.92 : 0.0;
    plaqueExpand = isPlain ? 0.46 : 0.88;
  } else if (idx === 5) {
    // Deflated post-modification check
    balloonVisible = true;
    inflation = 0.05;
    pressureAtm = 0;
    elementsExposed = 0.08;
    fractureDepth = isPlain ? 0 : 0.95;
    dissectionFlap = isPlain ? 0.88 : 0;
    // Elastic recoil hits plain NC far harder than incised plaque
    plaqueExpand = isPlain ? Math.max(0.24, 0.48 * (1 - lesion.recoilFactor * 0.55)) : (0.82 - lesion.recoilFactor * 0.12);
  } else if (idx === 6) {
    // Final DES deployed
    balloonVisible = false;
    fractureDepth = isPlain ? 0 : 0.95;
    dissectionFlap = isPlain ? 0.25 : 0; // tacked partly by stent, but under-expanded
    plaqueExpand = isPlain ? 0.54 : 0.94;
    stentExpansionPct = isPlain ? (lesion.calciumArcDeg >= 240 ? 68 : 76) : (device.id === 'cutting' ? 94 : (device.id === 'scoring-nc' ? 92 : 90));
  }

  // Current minimal lumen area (mm²) & focal hoop stress amplification
  const maxTargetMla = refAreaMm2 * (isPlain ? 0.74 : 0.94);
  const currentMlaMm2 = baseMlaMm2 + (maxTargetMla - baseMlaMm2) * plaqueExpand;
  const focalStressX = isPlain ? 1 : Math.round(1 + (device.stressMultiplier - 1) * Math.max(0.15, inflation));

  return {
    deviceId: device.id,
    device,
    lesion,
    stepIndex: idx,
    stepCount,
    step,
    anatomy: {
      vesselDiamMm,
      vesselRadiusMm: vesselDiamMm * 0.5,
      refAreaMm2,
      baseMlaMm2,
      calciumArcDeg: lesion.calciumArcDeg,
      calciumThicknessMm: lesion.calciumThicknessMm,
      isIsr: lesion.isIsr
    },
    balloon: {
      visible: balloonVisible,
      inflation,
      pressureAtm,
      diamMm: vesselDiamMm * (device.id === 'cutting' ? 0.96 : 1.0),
      elementKind: device.elementKind,
      bladeCount: device.bladeCount,
      elementsExposed,
      dogBoning,
      axialSlipMm
    },
    plaque: {
      expansion: plaqueExpand,
      fractureDepth,
      fractureCount: isPlain ? 0 : device.bladeCount,
      helicalFracture: device.elementKind === 'helical',
      dissectionFlap
    },
    stent: {
      visible: finalStentVisible,
      expansionPct: stentExpansionPct,
      eccentricity: isPlain ? 0.34 : 0.05
    },
    metrics: {
      pressureAtm,
      currentMlaMm2,
      lumenGainMm2: Math.max(0, currentMlaMm2 - baseMlaMm2),
      focalStressX,
      msaPct: finalStentVisible ? stentExpansionPct : Math.round((currentMlaMm2 / refAreaMm2) * 100),
      slippageRisk: isPlain && (idx >= 2 && idx <= 4),
      dogBoningActive: dogBoning > 0.35
    }
  };
}

/**
 * Compute smooth intraluminal fly-through camera pose along the lesion axis (x in [-11, +11] mm).
 */
export function computePlaqueFlyPose(progress = 0.25) {
  const p = clamp(Number(progress) || 0, 0, 1);
  const x = -11.5 + p * 21.0;
  return {
    pos: [x, 0.08, 0.12],
    look: [x + 4.8, 0.0, 0.0]
  };
}
