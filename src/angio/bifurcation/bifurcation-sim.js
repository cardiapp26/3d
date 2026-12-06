// Coronary Bifurcation PCI Simulator · pure-JS mechanical state solver.
// Computes stent expansion, POT flare, crush deformation, balloon inflation,
// wire jailing/rewiring, plaque compression, and dissection state for every step.

import {
  DEFAULT_ANATOMY,
  MEDINA_PRESETS,
  TECHNIQUE_BY_ID,
  TECHNIQUE_METRICS,
  finetProximalDiameterMm
} from './bifurcation-data.js';

const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

export function resolveAnatomy(overrides = {}) {
  const dmvDiamMm = Number(overrides.dmvDiamMm) || DEFAULT_ANATOMY.dmvDiamMm;
  const sbDiamMm = Number(overrides.sbDiamMm) || DEFAULT_ANATOMY.sbDiamMm;
  const angleDeg = Math.max(35, Math.min(75, Number(overrides.angleDeg) || DEFAULT_ANATOMY.angleDeg));
  const medina = MEDINA_PRESETS.find((m) => m.id === overrides.medina)?.id || DEFAULT_ANATOMY.medina;
  const preset = MEDINA_PRESETS.find((m) => m.id === medina) || MEDINA_PRESETS[0];
  const pmvDiamMm = finetProximalDiameterMm(dmvDiamMm, sbDiamMm);
  return {
    pmvDiamMm,
    dmvDiamMm,
    sbDiamMm,
    angleDeg,
    medina,
    plaque: { pmv: preset.pmv, dmv: preset.dmv, sb: preset.sb }
  };
}

function emptyState(techniqueId, stepIndex, stepCount, anatomy) {
  return {
    techniqueId,
    stepIndex,
    stepCount,
    anatomy,
    plaqueCompression: { mv: 0, sb: 0 },
    dissectionFlap: false,
    wires: {
      lad: { visible: true, jailed: false, rewired: false },
      d1: { visible: true, jailed: false, rewired: false, cell: 'none' }
    },
    mvStent: {
      visible: false,
      deployed: false,
      proxDiamMm: anatomy.dmvDiamMm,
      distDiamMm: anatomy.dmvDiamMm,
      potFlare: 0,
      ostiumOpen: 0,
      overlapLayers: 1
    },
    sbStent: {
      visible: false,
      deployed: false,
      diamMm: anatomy.sbDiamMm,
      protrusionMm: 0,
      crush: 0,
      ostiumOpen: 0,
      neocarinaMm: 0,
      bareHeelMm: 0,
      culotteProxDiamMm: anatomy.sbDiamMm,
      culotteOverlapMm: 0,
      culotteLadOpen: 0
    },
    balloons: {
      mv: { visible: false, kind: 'none', posMm: 0, lenMm: 12, diamMm: 3.0, inflation: 0 },
      sb: { visible: false, kind: 'none', posMm: 4, lenMm: 10, diamMm: 2.5, inflation: 0 }
    },
    metrics: TECHNIQUE_METRICS[techniqueId] || TECHNIQUE_METRICS.provisional
  };
}

/**
 * Compute exact 3D/fluoro mechanical state for (techniqueId, stepIndex).
 * If stepIndex is omitted or 'final', returns the completed final architecture (used in Compare).
 */
export function computeBifurcationState(techniqueId, stepIndex = 'final', anatomyOverrides = {}) {
  const tech = TECHNIQUE_BY_ID[techniqueId] || TECHNIQUE_BY_ID.provisional;
  const anatomy = resolveAnatomy(anatomyOverrides);
  const steps = tech.steps;
  const n = steps.length;
  const idx = stepIndex === 'final'
    ? Math.max(0, n - 1)
    : Math.max(0, Math.min(Math.max(0, n - 1), Math.floor(Number(stepIndex) || 0)));
  const s = emptyState(tech.id, idx, n, anatomy);
  const pmv = anatomy.pmvDiamMm;
  const dmv = anatomy.dmvDiamMm;
  const sb = anatomy.sbDiamMm;

  // Plain T is Compare-only final result
  if (tech.id === 'plain-t') {
    s.plaqueCompression = { mv: 0.9, sb: 0.85 };
    s.wires.lad.visible = false;
    s.wires.d1.visible = false;
    s.mvStent = { visible: true, deployed: true, proxDiamMm: pmv, distDiamMm: dmv, potFlare: 1, ostiumOpen: 0.88, overlapLayers: 1 };
    s.sbStent = {
      visible: true, deployed: true, diamMm: sb, protrusionMm: 0, crush: 0,
      ostiumOpen: 0.9, neocarinaMm: 0, bareHeelMm: 1.8, culotteProxDiamMm: sb, culotteOverlapMm: 0, culotteLadOpen: 0
    };
    return s;
  }

  if (tech.id === 'provisional') {
    // 0: wire-both, 1: predilate, 2: stent-lad, 3: pot, 4: rewire-sb, 5: kiss, 6: repot
    if (idx >= 1) s.plaqueCompression = { mv: 0.48, sb: 0.32 };
    if (idx === 1) {
      s.balloons.mv = { visible: true, kind: 'predilate', posMm: 0, lenMm: 14, diamMm: dmv, inflation: 1 };
    }
    if (idx >= 2) {
      s.plaqueCompression = { mv: 0.82, sb: 0.35 };
      s.mvStent = { visible: true, deployed: true, proxDiamMm: dmv, distDiamMm: dmv, potFlare: 0, ostiumOpen: 0.08, overlapLayers: 1 };
      s.wires.d1.jailed = idx < 4;
    }
    if (idx >= 3) {
      s.mvStent.proxDiamMm = pmv;
      s.mvStent.potFlare = 1;
      s.mvStent.ostiumOpen = 0.32;
      s.plaqueCompression.mv = 0.92;
    }
    if (idx === 3) {
      s.balloons.mv = { visible: true, kind: 'pot', posMm: -4.8, lenMm: 8, diamMm: pmv, inflation: 1 };
    }
    if (idx >= 4) {
      s.wires.d1.jailed = false;
      s.wires.d1.rewired = true;
      s.wires.d1.cell = 'distal';
    }
    if (idx >= 5) {
      s.mvStent.ostiumOpen = 0.88;
      s.plaqueCompression.sb = 0.72;
    }
    if (idx === 5) {
      s.balloons.mv = { visible: true, kind: 'kiss', posMm: -0.5, lenMm: 12, diamMm: dmv, inflation: 1 };
      s.balloons.sb = { visible: true, kind: 'kiss', posMm: 3.5, lenMm: 10, diamMm: sb, inflation: 1 };
    }
    if (idx === 6) {
      s.balloons.mv = { visible: stepIndex !== 'final', kind: 'repot', posMm: -5.0, lenMm: 8, diamMm: pmv, inflation: 1 };
      if (stepIndex === 'final') {
        s.wires.lad.visible = false;
        s.wires.d1.visible = false;
      }
    }
    return s;
  }

  if (tech.id === 'dk-crush') {
    // 0:prep, 1:pos-sb, 2:deploy-sb, 3:crush-sb, 4:pot-crush, 5:rewire-1,
    // 6:kiss-1, 7:stent-lad, 8:pot-mv, 9:rewire-2, 10:kiss-2, 11:final-pot
    s.plaqueCompression = { mv: 0.45, sb: 0.45 };
    if (idx === 0) {
      s.balloons.mv = { visible: true, kind: 'predilate', posMm: 0, lenMm: 12, diamMm: dmv, inflation: 0.85 };
      s.balloons.sb = { visible: true, kind: 'predilate', posMm: 4.5, lenMm: 10, diamMm: sb, inflation: 0.85 };
    }
    if (idx >= 1) {
      s.sbStent.visible = true;
      s.sbStent.protrusionMm = 3.0;
      s.sbStent.diamMm = idx === 1 ? 1.15 : sb;
      s.sbStent.deployed = idx >= 2;
    }
    if (idx === 1) {
      s.balloons.mv = { visible: true, kind: 'crush', posMm: -2.0, lenMm: 12, diamMm: 1.2, inflation: 0.1 };
      s.balloons.sb = { visible: true, kind: 'deploy', posMm: 4.2, lenMm: 12, diamMm: 1.15, inflation: 0.15 };
    }
    if (idx === 2) {
      s.plaqueCompression.sb = 0.86;
      s.balloons.sb = { visible: true, kind: 'deploy', posMm: 4.2, lenMm: 12, diamMm: sb, inflation: 1 };
    }
    if (idx >= 3) {
      s.plaqueCompression.sb = 0.88;
      s.sbStent.crush = 0.88;
      s.wires.d1.visible = idx >= 5;
    }
    if (idx === 3) {
      s.balloons.mv = { visible: true, kind: 'crush', posMm: -2.2, lenMm: 12, diamMm: 3.5, inflation: 1 };
    }
    if (idx >= 4) {
      s.sbStent.crush = 1.0;
      s.plaqueCompression.mv = 0.72;
    }
    if (idx === 4) {
      s.balloons.mv = { visible: true, kind: 'pot', posMm: -4.8, lenMm: 8, diamMm: pmv, inflation: 1 };
    }
    if (idx >= 5) {
      s.wires.d1.visible = idx !== 7 && idx !== 8;
      s.wires.d1.rewired = true;
      s.wires.d1.cell = idx >= 9 ? 'central' : 'proximal';
    }
    if (idx >= 6) {
      s.sbStent.ostiumOpen = 0.88;
      s.sbStent.neocarinaMm = 0.9;
    }
    if (idx === 6) {
      s.balloons.mv = { visible: true, kind: 'kiss', posMm: -0.5, lenMm: 12, diamMm: dmv, inflation: 1 };
      s.balloons.sb = { visible: true, kind: 'kiss', posMm: 3.8, lenMm: 10, diamMm: sb, inflation: 1 };
    }
    if (idx >= 7) {
      s.plaqueCompression.mv = 0.88;
      s.mvStent = { visible: true, deployed: true, proxDiamMm: dmv, distDiamMm: dmv, potFlare: 0, ostiumOpen: 0.12, overlapLayers: 3 };
    }
    if (idx >= 8) {
      s.mvStent.proxDiamMm = pmv;
      s.mvStent.potFlare = 1;
      s.mvStent.ostiumOpen = 0.35;
      s.plaqueCompression.mv = 0.94;
    }
    if (idx === 8) {
      s.balloons.mv = { visible: true, kind: 'pot', posMm: -4.8, lenMm: 8, diamMm: pmv, inflation: 1 };
    }
    if (idx >= 10) {
      s.mvStent.ostiumOpen = 0.96;
      s.sbStent.ostiumOpen = 0.96;
      s.sbStent.neocarinaMm = 1.1;
    }
    if (idx === 10) {
      s.balloons.mv = { visible: true, kind: 'kiss', posMm: -0.5, lenMm: 12, diamMm: dmv, inflation: 1 };
      s.balloons.sb = { visible: true, kind: 'kiss', posMm: 3.8, lenMm: 10, diamMm: sb, inflation: 1 };
    }
    if (idx === 11) {
      s.balloons.mv = { visible: stepIndex !== 'final', kind: 'repot', posMm: -5.4, lenMm: 8, diamMm: pmv, inflation: 1 };
      if (stepIndex === 'final') {
        s.wires.lad.visible = false;
        s.wires.d1.visible = false;
      }
    }
    return s;
  }

  if (tech.id === 'mini-crush') {
    // 0:prep, 1:pos-both, 2:deploy-sb, 3:remove-sb, 4:deploy-lad-crush, 5:pot, 6:rewire-2layer, 7:kiss, 8:final-pot
    s.plaqueCompression = { mv: 0.45, sb: 0.45 };
    if (idx === 0) {
      s.balloons.mv = { visible: true, kind: 'predilate', posMm: 0, lenMm: 12, diamMm: dmv, inflation: 0.85 };
      s.balloons.sb = { visible: true, kind: 'predilate', posMm: 4.5, lenMm: 10, diamMm: sb, inflation: 0.85 };
    }
    if (idx >= 1) {
      s.sbStent.visible = true;
      s.sbStent.protrusionMm = 2.3;
      s.sbStent.diamMm = idx === 1 ? 1.15 : sb;
      s.sbStent.deployed = idx >= 2;
      s.mvStent.visible = true;
      s.mvStent.deployed = idx >= 4;
      s.mvStent.proxDiamMm = idx >= 4 ? dmv : 1.25;
      s.mvStent.distDiamMm = idx >= 4 ? dmv : 1.25;
      s.mvStent.overlapLayers = 3;
    }
    if (idx === 2) {
      s.plaqueCompression.sb = 0.85;
      s.balloons.sb = { visible: true, kind: 'deploy', posMm: 4.0, lenMm: 12, diamMm: sb, inflation: 1 };
    }
    if (idx >= 3) {
      s.plaqueCompression.sb = 0.86;
      s.wires.d1.visible = idx >= 6;
    }
    if (idx >= 4) {
      s.plaqueCompression.mv = 0.86;
      s.sbStent.crush = 0.96;
      s.mvStent.ostiumOpen = 0.1;
    }
    if (idx >= 5) {
      s.mvStent.proxDiamMm = pmv;
      s.mvStent.potFlare = 1;
      s.mvStent.ostiumOpen = 0.28;
      s.plaqueCompression.mv = 0.92;
    }
    if (idx === 5) {
      s.balloons.mv = { visible: true, kind: 'pot', posMm: -4.8, lenMm: 8, diamMm: pmv, inflation: 1 };
    }
    if (idx >= 6) {
      s.wires.d1.rewired = true;
      s.wires.d1.cell = 'central';
    }
    if (idx >= 7) {
      s.mvStent.ostiumOpen = 0.90;
      s.sbStent.ostiumOpen = 0.86;
      s.sbStent.neocarinaMm = 1.3;
    }
    if (idx === 7) {
      s.balloons.mv = { visible: true, kind: 'kiss', posMm: -0.5, lenMm: 12, diamMm: dmv, inflation: 1 };
      s.balloons.sb = { visible: true, kind: 'kiss', posMm: 3.8, lenMm: 10, diamMm: sb, inflation: 1 };
    }
    if (idx === 8) {
      s.balloons.mv = { visible: stepIndex !== 'final', kind: 'repot', posMm: -5.4, lenMm: 8, diamMm: pmv, inflation: 1 };
      if (stepIndex === 'final') {
        s.wires.lad.visible = false;
        s.wires.d1.visible = false;
      }
    }
    return s;
  }

  if (tech.id === 'culotte') {
    // 0:prep, 1:stent-sb, 2:pot-1, 3:rewire-lad, 4:open-lad, 5:stent-lad, 6:pot-2, 7:rewire-d1, 8:final-kiss, 9:final-pot
    s.plaqueCompression = { mv: 0.45, sb: 0.45 };
    if (idx === 0) {
      s.balloons.mv = { visible: true, kind: 'predilate', posMm: 0, lenMm: 12, diamMm: dmv, inflation: 0.85 };
      s.balloons.sb = { visible: true, kind: 'predilate', posMm: 4.5, lenMm: 10, diamMm: sb, inflation: 0.85 };
    }
    if (idx >= 1) {
      s.plaqueCompression.sb = 0.88;
      s.sbStent.visible = true;
      s.sbStent.deployed = true;
      s.sbStent.protrusionMm = 6.0;
      s.sbStent.culotteOverlapMm = 6.0;
      s.sbStent.culotteProxDiamMm = idx >= 2 ? pmv : Math.min(pmv, sb + 0.45);
      s.wires.lad.jailed = idx < 3;
    }
    if (idx === 2) {
      s.plaqueCompression.mv = 0.78;
      s.balloons.mv = { visible: true, kind: 'pot', posMm: -4.8, lenMm: 8, diamMm: pmv, inflation: 1 };
    }
    if (idx >= 3) {
      s.wires.lad.jailed = false;
      s.wires.lad.rewired = true;
    }
    if (idx >= 4) {
      s.sbStent.culotteLadOpen = 0.92;
      s.plaqueCompression.mv = 0.85;
    }
    if (idx === 4) {
      s.balloons.mv = { visible: true, kind: 'predilate', posMm: 0.5, lenMm: 12, diamMm: dmv, inflation: 1 };
    }
    if (idx >= 5) {
      s.plaqueCompression.mv = 0.90;
      s.mvStent = { visible: true, deployed: true, proxDiamMm: dmv, distDiamMm: dmv, potFlare: 0, ostiumOpen: 0.14, overlapLayers: 2 };
      s.wires.d1.jailed = idx < 7;
    }
    if (idx >= 6) {
      s.mvStent.proxDiamMm = pmv;
      s.mvStent.potFlare = 1;
      s.mvStent.ostiumOpen = 0.34;
      s.plaqueCompression.mv = 0.95;
    }
    if (idx === 6) {
      s.balloons.mv = { visible: true, kind: 'pot', posMm: -4.8, lenMm: 8, diamMm: pmv, inflation: 1 };
    }
    if (idx >= 7) {
      s.wires.d1.jailed = false;
      s.wires.d1.rewired = true;
      s.wires.d1.cell = 'distal';
    }
    if (idx >= 8) {
      s.mvStent.ostiumOpen = 0.88;
      s.sbStent.ostiumOpen = 0.88;
      s.sbStent.neocarinaMm = 1.9;
    }
    if (idx === 8) {
      s.balloons.mv = { visible: true, kind: 'kiss', posMm: -0.5, lenMm: 12, diamMm: dmv, inflation: 1 };
      s.balloons.sb = { visible: true, kind: 'kiss', posMm: 3.8, lenMm: 10, diamMm: sb, inflation: 1 };
    }
    if (idx === 9) {
      s.balloons.mv = { visible: stepIndex !== 'final', kind: 'repot', posMm: -5.4, lenMm: 8, diamMm: pmv, inflation: 1 };
      if (stepIndex === 'final') {
        s.wires.lad.visible = false;
        s.wires.d1.visible = false;
      }
    }
    return s;
  }

  // T / TAP (11 steps: 0..10)
  // 0:wire, 1:prep, 2:stent-lad, 3:pot, 4:rewire, 5:kiss-1, 6:dissection, 7:pos-tap, 8:deploy-tap, 9:kiss-tap, 10:repot-tap
  if (idx >= 1) s.plaqueCompression = { mv: 0.45, sb: 0.35 };
  if (idx === 1) {
    s.balloons.mv = { visible: true, kind: 'predilate', posMm: 0, lenMm: 12, diamMm: dmv, inflation: 0.9 };
  }
  if (idx >= 2) {
    s.plaqueCompression.mv = 0.85;
    s.mvStent = { visible: true, deployed: true, proxDiamMm: dmv, distDiamMm: dmv, potFlare: 0, ostiumOpen: 0.08, overlapLayers: 2 };
    s.wires.d1.jailed = idx < 4;
  }
  if (idx >= 3) {
    s.mvStent.proxDiamMm = pmv;
    s.mvStent.potFlare = 1;
    s.mvStent.ostiumOpen = 0.32;
    s.plaqueCompression.mv = 0.92;
  }
  if (idx === 3) {
    s.balloons.mv = { visible: true, kind: 'pot', posMm: -4.8, lenMm: 8, diamMm: pmv, inflation: 1 };
  }
  if (idx >= 4) {
    s.wires.d1.jailed = false;
    s.wires.d1.rewired = true;
    s.wires.d1.cell = 'distal';
  }
  if (idx >= 5) {
    s.mvStent.ostiumOpen = 0.86;
    s.plaqueCompression.sb = 0.72;
  }
  if (idx === 5) {
    s.balloons.mv = { visible: true, kind: 'kiss', posMm: -0.5, lenMm: 12, diamMm: dmv, inflation: 1 };
    s.balloons.sb = { visible: true, kind: 'kiss', posMm: 3.5, lenMm: 10, diamMm: sb, inflation: 1 };
  }
  if (idx === 6 || idx === 7) {
    s.dissectionFlap = true;
  }
  if (idx >= 7) {
    s.sbStent.visible = true;
    s.sbStent.protrusionMm = 2.3;
    s.sbStent.diamMm = idx === 7 ? 1.15 : sb;
    s.sbStent.deployed = idx >= 8;
    s.sbStent.neocarinaMm = idx >= 8 ? 2.0 : 0;
  }
  if (idx === 7) {
    s.balloons.mv = { visible: true, kind: 'kiss', posMm: -0.5, lenMm: 12, diamMm: 1.25, inflation: 0.1 };
    s.balloons.sb = { visible: true, kind: 'deploy', posMm: 3.8, lenMm: 12, diamMm: 1.15, inflation: 0.15 };
  }
  if (idx === 8) {
    s.plaqueCompression.sb = 0.92;
    s.balloons.mv = { visible: true, kind: 'kiss', posMm: -0.5, lenMm: 12, diamMm: 1.25, inflation: 0.1 };
    s.balloons.sb = { visible: true, kind: 'deploy', posMm: 3.8, lenMm: 12, diamMm: sb, inflation: 1 };
  }
  if (idx >= 9) {
    s.plaqueCompression.sb = 0.94;
    s.mvStent.ostiumOpen = 0.92;
    s.sbStent.ostiumOpen = 0.92;
  }
  if (idx === 9) {
    s.balloons.mv = { visible: true, kind: 'kiss', posMm: -0.5, lenMm: 12, diamMm: dmv, inflation: 1 };
    s.balloons.sb = { visible: true, kind: 'kiss', posMm: 3.8, lenMm: 10, diamMm: sb, inflation: 1 };
  }
  if (idx === 10) {
    s.balloons.mv = { visible: stepIndex !== 'final', kind: 'repot', posMm: -5.6, lenMm: 8, diamMm: pmv, inflation: 1 };
    if (stepIndex === 'final') {
      s.wires.lad.visible = false;
      s.wires.d1.visible = false;
    }
  }
  return s;
}

/**
 * Compute camera pose along the intraluminal fly-through spline (inside the stent!).
 * @param {number} progress 0..1 (0 = prox LAD entrance, ~0.5 = carina/ostium, 1 = distal LAD or inside D1)
 * @param {'lad'|'d1'} branch target tunnel
 * @param {number} angleDeg bifurcation angle in degrees
 */
export function computeIntraluminalPose(progress, branch = 'lad', angleDeg = 50) {
  const t = clamp01(progress);
  const rad = (angleDeg * Math.PI) / 180;
  const pointAt = (u) => {
    if (branch === 'd1') {
      // Smooth Bezier from proximal LAD (-12, 0) through carina (0, 0) into D1 (cos(rad)*12, sin(rad)*12)
      const p0 = [-11.5, 0, 0];
      const p1 = [-1.5, 0.2, 0];
      const p2 = [1.5 * Math.cos(rad), 1.5 * Math.sin(rad), 0];
      const p3 = [10.5 * Math.cos(rad), 10.5 * Math.sin(rad), 0];
      const m = 1 - u;
      return [
        m * m * m * p0[0] + 3 * m * m * u * p1[0] + 3 * m * u * u * p2[0] + u * u * u * p3[0],
        m * m * m * p0[1] + 3 * m * m * u * p1[1] + 3 * m * u * u * p2[1] + u * u * u * p3[1],
        0
      ];
    }
    return [-11.5 + u * 21.5, 0, 0];
  };
  const pos = pointAt(t);
  const look = pointAt(Math.min(1, t + 0.14));
  // Slight offset so at t=1 we still look forward along the vessel
  if (t > 0.94) {
    const dir = branch === 'd1' ? [Math.cos(rad), Math.sin(rad), 0] : [1, 0, 0];
    look[0] = pos[0] + dir[0] * 3;
    look[1] = pos[1] + dir[1] * 3;
  }
  return { pos, look };
}
