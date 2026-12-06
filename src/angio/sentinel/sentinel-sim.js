// Sentinel Cerebral Protection · pure-JS step-to-mechanics solver (Arch + Handle).

import { ARCH_VARIANTS, SENTINEL_STEPS } from './sentinel-data.js';

/**
 * Compute arch branch takeoff parameters for Type I, II, III, and Bovine arches.
 */
export function resolveArchGeometry(archType = 'type1') {
  const valid = ARCH_VARIANTS.find((a) => a.id === archType)?.id || 'type1';
  if (valid === 'type2') {
    return { id: valid, archApexY: 5.8, bctX: -1.7, bctY: 4.5, lccaX: 0.45, lccaY: 5.1, lscaX: 2.5, lscaY: 4.9, bovine: false, steepness: 0.45 };
  }
  if (valid === 'type3') {
    return { id: valid, archApexY: 6.4, bctX: -2.0, bctY: 3.7, lccaX: 0.25, lccaY: 4.3, lscaX: 2.4, lscaY: 4.5, bovine: false, steepness: 0.85 };
  }
  if (valid === 'bovine') {
    return { id: valid, archApexY: 5.4, bctX: -1.4, bctY: 4.9, lccaX: -0.65, lccaY: 6.1, lscaX: 2.4, lscaY: 5.0, bovine: true, steepness: 0.2 };
  }
  return { id: 'type1', archApexY: 5.4, bctX: -1.5, bctY: 4.95, lccaX: 0.55, lccaY: 5.25, lscaX: 2.55, lscaY: 5.0, bovine: false, steepness: 0.1 };
}

/**
 * Compute synchronized Arch + Handle mechanical state for stepIndex (0..14).
 */
export function computeSentinelState(stepIndex = 0, archType = 'type1') {
  const n = SENTINEL_STEPS.length;
  const idx = Math.max(0, Math.min(n - 1, Math.floor(Number(stepIndex) || 0)));
  const step = SENTINEL_STEPS[idx];
  const arch = resolveArchGeometry(archType);

  // Mechanical actuator states (0..1)
  const slider1Pulled = idx >= 1 && idx <= 11 ? 1 : 0; // Proximal filter unsheathed during steps 1..11
  const rearRetract =
    idx <= 1 ? 0
      : idx === 2 ? 0.45
        : idx === 3 ? 0.45
          : idx === 4 ? 0.55
            : idx >= 5 && idx <= 9 ? 1.0
              : 0;
  const knob2Curl = idx >= 3 && idx <= 10 ? 1 : 0;
  const rearTurn = idx >= 4 && idx <= 9 ? 1 : 0;
  const slider3Advanced = idx >= 6 && idx <= 8 ? 1 : 0; // Distal filter open during steps 6..8

  // Arch device kinematics
  const catheterIn = idx <= 12 ? 1 : (idx === 13 ? 0.18 : 0);
  const proxFilterOpen = idx === 14 ? 1 : slider1Pulled;
  const distFilterOpen = idx === 14 ? 1 : slider3Advanced;
  const wireInLcca = idx >= 4 && idx <= 8;
  const wireLeading = idx === 0 || idx >= 11 && idx <= 13;
  const sheathCurl = knob2Curl;
  const sheathSeated = idx >= 5 && idx <= 9 ? 1 : (idx === 4 ? 0.55 : 0);

  // TAVR & Debris
  const pigtailVisible = idx <= 7;
  const tavrCatheterVisible = idx === 7 || idx === 8;
  const debrisFlowActive = idx === 8;
  const debrisCaptured = idx >= 8 ? 1 : 0;
  const tableMode = idx === 14;

  return {
    stepIndex: idx,
    stepCount: n,
    step,
    arch,
    handle: {
      slider1: slider1Pulled,
      knob2: knob2Curl,
      rearRetract,
      rearTurn,
      slider3: slider3Advanced,
      frontLock: step.frontLock,
      rearLock: step.rearLock,
      cue: step.cue
    },
    devices: {
      catheterIn,
      proxFilterOpen,
      distFilterOpen,
      wireInLcca,
      wireLeading,
      sheathCurl,
      sheathSeated,
      pigtailVisible,
      tavrCatheterVisible,
      debrisFlowActive,
      debrisCaptured,
      tableMode
    }
  };
}
