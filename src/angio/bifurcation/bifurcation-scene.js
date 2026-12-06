// Coronary Bifurcation PCI · Three.js 3D Vessel, Open-Cell Stent & Intraluminal Engine.
// Supports longitudinal cutaway, true 360° inside-stent End View, interactive Fly-Through,
// D1 Ostium retrograde view, metal-layer color coding (1/2/3 layers), and synchronized compare cameras.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { computeIntraluminalPose } from './bifurcation-sim.js';
import {
  createAngioTissue,
  createLabelOverlay,
  createMetalMat,
  createStudioLighting,
  disposeThreeGroup,
  make3dCallout
} from '../angio-pbr.js';

const LAYER_COLORS = {
  1: new THREE.Color('#cbd5e1'), // 1 layer: brushed cobalt-chrome / cool silver
  2: new THREE.Color('#f59e0b'), // 2 layers: amber
  3: new THREE.Color('#ef4444')  // 3 layers: crimson
};
const NORMAL_MV_STENT_COLOR = new THREE.Color('#e2e8f0');
const NORMAL_SB_STENT_COLOR = new THREE.Color('#93c5fd');

/**
 * Smooth radius of the main vessel (LAD) along x in [-14, 14] mm.
 * Transitions from proximal Finet radius (pmv/2) to distal radius (dmv/2) across [-1.5, 1.8].
 */
function mvRadiusAt(x, anatomy) {
  const rProx = anatomy.pmvDiamMm * 0.5;
  const rDist = anatomy.dmvDiamMm * 0.5;
  const t = THREE.MathUtils.smoothstep(x, -1.5, 1.8);
  return THREE.MathUtils.lerp(rProx, rDist, t);
}

/**
 * Check if a point (x, y, z) lies inside the D1 side-branch lumen cylinder (used to carve a real ostium!).
 */
function insideSbCylinder(x, y, z, rSb, cosA, sinA, margin = 0) {
  // s along D1 axis, d perpendicular in XY plane
  const s = x * cosA + y * sinA;
  if (s < -0.6) return false;
  const perpXY = -x * sinA + y * cosA;
  return (perpXY * perpXY + z * z) < (rSb + margin) * (rSb + margin) && y > 0.15;
}

/**
 * Check if a point lies inside the MV lumen cylinder (used to trim the SB wall cleanly at the ostium).
 */
function insideMvCylinder(x, y, z, anatomy, margin = 0) {
  const r = mvRadiusAt(x, anatomy) + margin;
  return (y * y + z * z) < r * r;
}

/**
 * Build a carved arterial wall (outer + inner surface) for either MV or SB,
 * automatically carving a clean true ostium where the two vessels meet.
 */
function buildVesselShell(anatomy, { cutOpen, plaqueCompression }) {
  const group = new THREE.Group();
  const radA = (anatomy.angleDeg * Math.PI) / 180;
  const cosA = Math.cos(radA);
  const sinA = Math.sin(radA);
  const rSb = anatomy.sbDiamMm * 0.5;
  const wallT = 0.52;

  const innerMat = createAngioTissue('#822534', 'artery', { scale: 0.72, bump: 0.11, colorVar: 0.20, roughness: 0.28, clearcoat: 0.74 });
  const outerMat = createAngioTissue('#c95e68', 'artery', { scale: 0.58, bump: 0.14, colorVar: 0.24 });
  const cutMat = createAngioTissue('#e39ca1', 'artery', { scale: 0.85, bump: 0.08, colorVar: 0.14, roughness: 0.46, clearcoat: 0.25 });
  const plaqueMat = createAngioTissue('#e2c16b', 'valve', { scale: 0.95, bump: 0.18, colorVar: 0.28, roughness: 0.52, clearcoat: 0.28 });

  // Cutaway omits front wall (+Z): angle theta around vessel where y = r*cos(theta), z = r*sin(theta)
  // Front (+Z) is theta around +PI/2; we keep theta in [PI*0.72, PI*2.28] when cutOpen is true.
  const thetaStart = cutOpen ? Math.PI * 0.68 : 0;
  const thetaEnd = cutOpen ? Math.PI * 2.32 : Math.PI * 2;

  // --- 1. MAIN VESSEL (LAD) ---
  const mvRings = 64;
  const mvSegs = 44;
  const buildTube = (isOuter, isPlaque) => {
    const pos = [];
    const idx = [];
    const compMv = plaqueCompression?.mv || 0;
    for (let i = 0; i <= mvRings; i++) {
      const x = -14 + (28 * i) / mvRings;
      const baseR = mvRadiusAt(x, anatomy);
      // Medina plaque profile along MV
      const proxW = Math.exp(-Math.pow((x + 3.2) / 4.2, 2)) * anatomy.plaque.pmv;
      const distW = Math.exp(-Math.pow((x - 3.6) / 4.2, 2)) * anatomy.plaque.dmv;
      const plaqueH = Math.max(proxW, distW) * (1 - compMv * 0.88) * 0.55;

      for (let j = 0; j <= mvSegs; j++) {
        const u = j / mvSegs;
        const th = thetaStart + (thetaEnd - thetaStart) * u;
        let r = baseR;
        if (isOuter) r = baseR + wallT;
        else if (isPlaque) {
          // Eccentric plaque thicker on opposite wall (-Y) and shoulders
          const ecc = 0.55 + 0.45 * Math.cos(th - Math.PI);
          r = baseR - Math.max(0.02, plaqueH * ecc);
        }
        const y = Math.cos(th) * r;
        const z = Math.sin(th) * r;
        pos.push(x, y, z);
      }
    }
    const stride = mvSegs + 1;
    for (let i = 0; i < mvRings; i++) {
      for (let j = 0; j < mvSegs; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        // Skip quads inside the D1 ostium hole
        const mx = (pos[a * 3] + pos[d * 3]) * 0.5;
        const my = (pos[a * 3 + 1] + pos[d * 3 + 1]) * 0.5;
        const mz = (pos[a * 3 + 2] + pos[d * 3 + 2]) * 0.5;
        if (insideSbCylinder(mx, my, mz, rSb, cosA, sinA, isOuter ? wallT * 0.35 : -0.02)) continue;
        if (isPlaque) {
          const proxW = Math.exp(-Math.pow((mx + 3.2) / 4.2, 2)) * anatomy.plaque.pmv;
          const distW = Math.exp(-Math.pow((mx - 3.6) / 4.2, 2)) * anatomy.plaque.dmv;
          if (Math.max(proxW, distW) * (1 - compMv * 0.88) < 0.08) continue;
        }
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  group.add(new THREE.Mesh(buildTube(true, false), outerMat));
  group.add(new THREE.Mesh(buildTube(false, false), innerMat));
  const mvPlaqueGeo = buildTube(false, true);
  if (mvPlaqueGeo.index && mvPlaqueGeo.index.count > 0) {
    group.add(new THREE.Mesh(mvPlaqueGeo, plaqueMat));
  } else {
    mvPlaqueGeo.dispose();
  }

  // --- 2. SIDE BRANCH (D1) ---
  const sbRings = 44;
  const sbSegs = 36;
  const compSb = plaqueCompression?.sb || 0;
  const buildSbTube = (isOuter, isPlaque) => {
    const pos = [];
    const idx = [];
    // Local D1 basis: T = (cosA, sinA, 0), N = (-sinA, cosA, 0), B = (0, 0, 1)
    for (let i = 0; i <= sbRings; i++) {
      const s = 0.2 + (13.0 * i) / sbRings;
      const plaqueH = Math.exp(-Math.pow((s - 3.8) / 3.4, 2)) * anatomy.plaque.sb * (1 - compSb * 0.88) * 0.48;
      for (let j = 0; j <= sbSegs; j++) {
        const u = j / sbSegs;
        const th = thetaStart + (thetaEnd - thetaStart) * u;
        let r = rSb;
        if (isOuter) r = rSb + wallT * 0.92;
        else if (isPlaque) r = rSb - Math.max(0.02, plaqueH * (0.6 + 0.4 * Math.cos(th)));
        const nComp = Math.cos(th) * r;
        const z = Math.sin(th) * r;
        const x = s * cosA - nComp * sinA;
        const y = s * sinA + nComp * cosA;
        pos.push(x, y, z);
      }
    }
    const stride = sbSegs + 1;
    for (let i = 0; i < sbRings; i++) {
      for (let j = 0; j < sbSegs; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        const mx = (pos[a * 3] + pos[d * 3]) * 0.5;
        const my = (pos[a * 3 + 1] + pos[d * 3 + 1]) * 0.5;
        const mz = (pos[a * 3 + 2] + pos[d * 3 + 2]) * 0.5;
        if (insideMvCylinder(mx, my, mz, anatomy, isOuter ? wallT * 0.25 : -0.04)) continue;
        if (isPlaque) {
          const sMid = mx * cosA + my * sinA;
          const pVal = Math.exp(-Math.pow((sMid - 3.8) / 3.4, 2)) * anatomy.plaque.sb * (1 - compSb * 0.88);
          if (pVal < 0.08) continue;
        }
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  group.add(new THREE.Mesh(buildSbTube(true, false), outerMat));
  group.add(new THREE.Mesh(buildSbTube(false, false), innerMat));
  const sbPlaqueGeo = buildSbTube(false, true);
  if (sbPlaqueGeo.index && sbPlaqueGeo.index.count > 0) {
    group.add(new THREE.Mesh(sbPlaqueGeo, plaqueMat));
  } else {
    sbPlaqueGeo.dispose();
  }

  // Solid cut-edge media wall ribbons along thetaStart & thetaEnd for both MV & SB
  if (cutOpen) {
    const cutPos = [];
    const cutIdx = [];
    let vBase = 0;
    for (const th of [thetaStart, thetaEnd]) {
      // Main Vessel cut edge
      const mvStart = vBase;
      for (let i = 0; i <= mvRings; i++) {
        const x = -14 + (28 * i) / mvRings;
        const r = mvRadiusAt(x, anatomy);
        cutPos.push(x, Math.cos(th) * r, Math.sin(th) * r);
        cutPos.push(x, Math.cos(th) * (r + wallT), Math.sin(th) * (r + wallT));
        vBase += 2;
      }
      for (let i = 0; i < mvRings; i++) {
        const a = mvStart + i * 2;
        const mx = (cutPos[a * 3] + cutPos[(a + 3) * 3]) * 0.5;
        const my = (cutPos[a * 3 + 1] + cutPos[(a + 3) * 3 + 1]) * 0.5;
        const mz = (cutPos[a * 3 + 2] + cutPos[(a + 3) * 3 + 2]) * 0.5;
        if (insideSbCylinder(mx, my, mz, rSb, cosA, sinA, 0.1)) continue;
        cutIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
      // Side Branch cut edge
      const sbStart = vBase;
      for (let i = 0; i <= sbRings; i++) {
        const s = 0.2 + (13.0 * i) / sbRings;
        const nIn = Math.cos(th) * rSb;
        const zIn = Math.sin(th) * rSb;
        const nOut = Math.cos(th) * (rSb + wallT * 0.92);
        const zOut = Math.sin(th) * (rSb + wallT * 0.92);
        cutPos.push(s * cosA - nIn * sinA, s * sinA + nIn * cosA, zIn);
        cutPos.push(s * cosA - nOut * sinA, s * sinA + nOut * cosA, zOut);
        vBase += 2;
      }
      for (let i = 0; i < sbRings; i++) {
        const a = sbStart + i * 2;
        const mx = (cutPos[a * 3] + cutPos[(a + 3) * 3]) * 0.5;
        const my = (cutPos[a * 3 + 1] + cutPos[(a + 3) * 3 + 1]) * 0.5;
        const mz = (cutPos[a * 3 + 2] + cutPos[(a + 3) * 3 + 2]) * 0.5;
        if (insideMvCylinder(mx, my, mz, anatomy, 0.05)) continue;
        cutIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const cutGeo = new THREE.BufferGeometry();
    cutGeo.setAttribute('position', new THREE.Float32BufferAttribute(cutPos, 3));
    cutGeo.setIndex(cutIdx);
    cutGeo.computeVertexNormals();
    group.add(new THREE.Mesh(cutGeo, cutMat));
  }

  return group;
}

/**
 * Helper to create a smooth open-cell stent (sinusoidal 8-crown rings + 3 axial connectors)
 * using merged TubeGeometry segments for crisp metallic reflections inside the stent!
 */
function buildCrownRingPoints(ringFn, crowns = 8, samples = 96, amp = 0.52) {
  const pts = [];
  for (let k = 0; k <= samples; k++) {
    const phi = (k / samples) * Math.PI * 2;
    const wave = Math.sin(phi * crowns) * amp;
    pts.push(ringFn(phi, wave));
  }
  return pts;
}

function addStrutTube(parent, pts, radius, color, metalness = 0.90, roughness = 0.18) {
  if (pts.length < 2) return;
  const curve = new THREE.CatmullRomCurve3(pts, false);
  const geo = new THREE.TubeGeometry(curve, Math.max(12, Math.floor(pts.length * 0.8)), radius, 7, false);
  const mat = createMetalMat(color, { metalness, roughness });
  parent.add(new THREE.Mesh(geo, mat));
}

/**
 * Build Main Vessel (LAD) Open-Cell Stent with POT flare, ostial cell opening, and layer colors.
 */
function buildMvStent(state, layersMode) {
  const group = new THREE.Group();
  const { mvStent, sbStent, anatomy, techniqueId } = state;
  if (!mvStent.visible) return group;

  const radA = (anatomy.angleDeg * Math.PI) / 180;
  const cosA = Math.cos(radA);
  const sinA = Math.sin(radA);
  const rSb = anatomy.sbDiamMm * 0.5;
  const strutR = 0.068;

  const ringCount = 13;
  const xStart = -9.6;
  const xEnd = 9.6;

  for (let i = 0; i < ringCount; i++) {
    const xBase = xStart + ((xEnd - xStart) * i) / (ringCount - 1);
    const tProx = 1 - THREE.MathUtils.smoothstep(xBase, -1.6, 1.4);
    const rNominal = THREE.MathUtils.lerp(mvStent.distDiamMm * 0.5, mvStent.proxDiamMm * 0.5, tProx) - 0.06;

    // Determine layer color for this ring in Layers mode
    let ringColor = NORMAL_MV_STENT_COLOR;
    if (layersMode) {
      let layer = 1;
      if (techniqueId === 'culotte' && sbStent.visible && xBase < 0.2 && xBase > -6.2) layer = 2;
      else if ((techniqueId === 'dk-crush' || techniqueId === 'mini-crush') && sbStent.visible && xBase < 0.4 && xBase > -sbStent.protrusionMm - 0.9) layer = 3;
      else if (techniqueId === 't-tap' && sbStent.visible && xBase < 0.4 && xBase > -2.3) layer = 2;
      ringColor = LAYER_COLORS[layer] || LAYER_COLORS[1];
    }

    const pts = buildCrownRingPoints((phi, wave) => {
      let x = xBase + wave;
      let r = rNominal;
      let y = Math.cos(phi) * r;
      let z = Math.sin(phi) * r;

      // Side-branch ostium deflection (kissing balloon opens struts outward toward D1!)
      if (mvStent.ostiumOpen > 0.05 && y > 0.2) {
        const s = x * cosA + y * sinA;
        const perp = -x * sinA + y * cosA;
        const distOst = Math.hypot(perp, z);
        if (s > -0.5 && distOst < rSb * 1.15) {
          const push = mvStent.ostiumOpen * (1 - distOst / (rSb * 1.15));
          // Push strut radially toward the D1 ostial rim & slightly into D1
          const outDir = Math.hypot(perp, z) > 0.05 ? [perp / distOst, z / distOst] : [0, 1];
          const shift = push * rSb * 0.82;
          const newPerp = perp + outDir[0] * shift;
          const newZ = z + outDir[1] * shift;
          const newS = s + push * 0.55;
          x = newS * cosA - newPerp * sinA;
          y = newS * sinA + newPerp * cosA;
          z = newZ;
        }
      }
      return new THREE.Vector3(x, y, z);
    }, 8, 76, 0.50);

    addStrutTube(group, pts, strutR, ringColor);

    // 3 axial connectors to next ring
    if (i < ringCount - 1) {
      const xNext = xStart + ((xEnd - xStart) * (i + 1)) / (ringCount - 1);
      const tProxN = 1 - THREE.MathUtils.smoothstep(xNext, -1.6, 1.4);
      const rNext = THREE.MathUtils.lerp(mvStent.distDiamMm * 0.5, mvStent.proxDiamMm * 0.5, tProxN) - 0.06;
      for (let c = 0; c < 3; c++) {
        const phi = ((c * 2 + (i % 2)) * Math.PI) / 3;
        const p1 = new THREE.Vector3(xBase + 0.46, Math.cos(phi) * rNominal, Math.sin(phi) * rNominal);
        const p2 = new THREE.Vector3(xNext - 0.46, Math.cos(phi) * rNext, Math.sin(phi) * rNext);
        // Skip connector crossing right through an opened D1 ostium
        if (mvStent.ostiumOpen > 0.5 && p1.y > 0.6 && p1.x > -1.2 && p1.x < 2.2 && Math.abs(p1.z) < rSb * 0.7) continue;
        addStrutTube(group, [p1, p2], strutR * 0.88, ringColor);
      }
    }
  }

  return group;
}

/**
 * Build Side Branch (D1) Open-Cell Stent:
 * Handles DK-Crush / Mini-Crush crushed protrusion, Culotte 360° proximal overlap,
 * TAP single-layer neocarina septum, and Plain T bare heel gap.
 */
function buildSbStent(state, layersMode) {
  const group = new THREE.Group();
  const { sbStent, anatomy, techniqueId } = state;
  if (!sbStent.visible) return group;

  const radA = (anatomy.angleDeg * Math.PI) / 180;
  const cosA = Math.cos(radA);
  const sinA = Math.sin(radA);
  const rSb = sbStent.diamMm * 0.5 - 0.06;
  const rPmv = anatomy.pmvDiamMm * 0.5 - 0.14;
  const strutR = 0.064;

  // Distal D1 rings (inside side branch)
  const sStart = sbStent.bareHeelMm > 0 ? 1.85 : 0.75;
  const sEnd = 10.6;
  const sbRings = 8;

  for (let i = 0; i < sbRings; i++) {
    const sBase = sStart + ((sEnd - sStart) * i) / (sbRings - 1);
    const color = layersMode ? LAYER_COLORS[1] : NORMAL_SB_STENT_COLOR;
    const pts = buildCrownRingPoints((phi, wave) => {
      const s = sBase + wave * 0.85;
      const nComp = Math.cos(phi) * rSb;
      const z = Math.sin(phi) * rSb;
      return new THREE.Vector3(s * cosA - nComp * sinA, s * sinA + nComp * cosA, z);
    }, 8, 64, 0.44);
    addStrutTube(group, pts, strutR, color);
  }

  // Helper: clamp any point in the proximal MV region strictly inside the arterial lumen!
  const clampInsideMvLumen = (x, y, z, pad = 0.12) => {
    if (x > 1.2 && y > mvRadiusAt(x, anatomy) * 0.75) return new THREE.Vector3(x, y, z); // inside D1 branch
    const maxR = Math.max(0.4, mvRadiusAt(x, anatomy) - pad);
    const radYZ = Math.hypot(y, z);
    if (radYZ > maxR) {
      const k = maxR / radYZ;
      return new THREE.Vector3(x, y * k, z * k);
    }
    return new THREE.Vector3(x, y, z);
  };

  // Protruding proximal segment into MV (curves smoothly inside proximal LAD lumen — NEVER pierces bottom wall!)
  if (sbStent.protrusionMm > 0.2) {
    if (techniqueId === 'culotte') {
      // Full 360° tubular extension curving back into proximal LAD!
      const proxRings = 5;
      const rProx = Math.min(sbStent.culotteProxDiamMm * 0.5, rPmv) - 0.10;
      for (let i = 0; i < proxRings; i++) {
        const xBase = -0.6 - (i * 1.35);
        const color = layersMode ? (state.mvStent.visible ? LAYER_COLORS[2] : LAYER_COLORS[1]) : NORMAL_SB_STENT_COLOR;
        const pts = buildCrownRingPoints((phi, wave) => {
          const x = xBase + wave * 0.85;
          const y = Math.cos(phi) * rProx;
          const z = Math.sin(phi) * rProx;
          return clampInsideMvLumen(x, y, z, 0.10);
        }, 8, 64, 0.45);
        addStrutTube(group, pts, strutR, color);
      }
    } else if (techniqueId === 'dk-crush' || techniqueId === 'mini-crush') {
      // Smoothly curves from D1 ostium into proximal LAD lumen before crush; flattens cleanly onto upper (+Y) wall after crush!
      const crush = sbStent.crush;
      const proxRings = 4;
      const color = layersMode
        ? (state.mvStent.visible ? LAYER_COLORS[3] : (crush > 0.5 ? LAYER_COLORS[2] : LAYER_COLORS[1]))
        : NORMAL_SB_STENT_COLOR;

      for (let i = 0; i < proxRings; i++) {
        const frac = (i + 0.35) / proxRings; // 0..1 along protrusion into proximal LAD
        const xCenter = 0.5 - frac * sbStent.protrusionMm;
        // Centerline bends gently from D1 takeoff (+Y) down into upper half of proximal LAD (stays strictly inside lumen!)
        const localAng = radA * (1 - Math.min(1, frac * 1.15));
        const cL = Math.cos(localAng);
        const sL = Math.sin(localAng);
        const yCenter = Math.max(0.15, (1 - frac) * 0.95 + 0.32);
        const ringR = Math.min(rSb, rPmv - 0.22);

        const pts = buildCrownRingPoints((phi, wave) => {
          // Uncrushed: smooth curved proximal overhang staying 100% inside proximal LAD lumen
          const nComp = Math.cos(phi) * ringR;
          const zComp = Math.sin(phi) * ringR;
          const ux = xCenter + wave * 0.48 * cL - nComp * sL;
          const uy = yCenter + wave * 0.48 * sL + nComp * cL;
          const uPt = clampInsideMvLumen(ux, uy, zComp, 0.14);

          // Crushed: flattened crescent pressed flush against upper (+Y, D1-side) proximal LAD wall
          const arcPhi = Math.sin(phi) * 0.82;
          const thickness = (Math.cos(phi) * 0.5 + 0.5) * 0.24;
          const cx = xCenter + wave * 0.48;
          const cy = Math.cos(arcPhi) * (rPmv - thickness);
          const cz = Math.sin(arcPhi) * (rPmv - thickness);
          const cPt = clampInsideMvLumen(cx, cy, cz, 0.12);

          return uPt.lerp(cPt, crush);
        }, 8, 56, 0.35);
        addStrutTube(group, pts, strutR, color);
      }
    } else if (techniqueId === 't-tap') {
      // TAP minimal protrusion: forms a crisp single-layer neocarina septum staying strictly inside lumen!
      const color = layersMode ? LAYER_COLORS[2] : NORMAL_SB_STENT_COLOR;
      const rings = 3;
      for (let i = 0; i < rings; i++) {
        const frac = (i + 0.5) / rings;
        const xCenter = 0.55 - frac * 1.85;
        const yCenter = Math.max(0.25, 1.05 - frac * 0.65);
        const localAng = radA * (1 - frac * 0.75);
        const cL = Math.cos(localAng);
        const sL = Math.sin(localAng);
        const pts = buildCrownRingPoints((phi, wave) => {
          const nComp = Math.cos(phi) * rSb * (1 - 0.08 * i);
          const z = Math.sin(phi) * rSb * (1 - 0.10 * i);
          const x = xCenter + wave * 0.42 * cL - nComp * sL;
          const y = Math.max(0.08, yCenter + wave * 0.42 * sL + nComp * cL);
          return clampInsideMvLumen(x, y, z, 0.14);
        }, 8, 56, 0.32);
        addStrutTube(group, pts, strutR, color);
      }
    }
  }

  // Plain T bare-heel highlight ring (subtle warning indicator at the uncovered 1.8 mm heel)
  if (sbStent.bareHeelMm > 0) {
    const warnPts = [];
    for (let k = 0; k <= 24; k++) {
      const a = -0.8 + (1.6 * k) / 24;
      const nComp = rSb * 0.96 * Math.cos(a);
      const z = rSb * 0.96 * Math.sin(a);
      const s = 0.7;
      warnPts.push(new THREE.Vector3(s * cosA - nComp * sinA, s * sinA + nComp * cosA, z));
    }
    addStrutTube(group, warnPts, 0.05, new THREE.Color('#f43f5e'), 0.2, 0.6);
  }

  return group;
}

/**
 * Build color-coded 0.014" guidewires (Gold = LAD, Teal = D1), balloons, and T/TAP dissection flap.
 */
function buildHardware(state) {
  const group = new THREE.Group();
  const { wires, balloons, dissectionFlap, anatomy } = state;
  const radA = (anatomy.angleDeg * Math.PI) / 180;
  const cosA = Math.cos(radA);
  const sinA = Math.sin(radA);

  // Gold LAD guidewire
  if (wires.lad.visible) {
    const yOff = wires.lad.jailed ? -anatomy.dmvDiamMm * 0.44 : -0.25;
    const zOff = wires.lad.jailed ? -0.35 : -0.18;
    const pts = [
      new THREE.Vector3(-13.8, yOff, zOff),
      new THREE.Vector3(-5.0, yOff, zOff),
      new THREE.Vector3(0.0, yOff, zOff),
      new THREE.Vector3(7.0, yOff, zOff),
      new THREE.Vector3(13.2, yOff + 0.15, zOff + 0.15)
    ];
    addStrutTube(group, pts, 0.095, new THREE.Color('#fbbf24'), 0.65, 0.28);
  }

  // Teal D1 guidewire
  if (wires.d1.visible) {
    const rPmv = anatomy.pmvDiamMm * 0.5;
    const yStart = wires.d1.jailed ? rPmv * 0.88 : 0.35;
    const pivotX = wires.d1.cell === 'proximal' ? -1.4 : (wires.d1.cell === 'central' ? -0.4 : 0.45);
    const pts = [
      new THREE.Vector3(-13.8, yStart * 0.65, 0.22),
      new THREE.Vector3(-5.5, yStart * 0.82, 0.18),
      new THREE.Vector3(pivotX, wires.d1.jailed ? rPmv * 0.86 : 0.55, 0.08),
      new THREE.Vector3(4.5 * cosA, 4.5 * sinA, 0.05),
      new THREE.Vector3(12.2 * cosA, 12.2 * sinA, 0.05)
    ];
    addStrutTube(group, pts, 0.095, new THREE.Color('#2dd4bf'), 0.65, 0.28);
  }

  // Balloons (semi-translucent cyan/blue NC balloons with radiopaque gold markers)
  const addBalloon = (b, isSb) => {
    if (!b.visible) return;
    const r = Math.max(0.35, b.diamMm * 0.5 * (0.35 + 0.65 * b.inflation) - 0.12);
    const len = b.lenMm;
    const bGroup = new THREE.Group();

    const bodyGeo = new THREE.CylinderGeometry(r, r, len, 28, 1, false);
    bodyGeo.rotateZ(-Math.PI / 2);
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: b.kind === 'pot' || b.kind === 'repot' ? '#38bdf8' : '#60a5fa',
      roughness: 0.2,
      metalness: 0.05,
      transparent: true,
      opacity: 0.42,
      transmission: 0.25
    });
    bGroup.add(new THREE.Mesh(bodyGeo, bodyMat));

    // Tapered balloon shoulders + catheter shaft + gold radiopaque markers
    const coneGeo = new THREE.ConeGeometry(r, 1.3, 24);
    const c1 = new THREE.Mesh(coneGeo, bodyMat);
    c1.rotation.z = Math.PI / 2;
    c1.position.x = -len * 0.5 - 0.65;
    bGroup.add(c1);
    const c2 = new THREE.Mesh(coneGeo, bodyMat);
    c2.rotation.z = -Math.PI / 2;
    c2.position.x = len * 0.5 + 0.65;
    bGroup.add(c2);

    const markerMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.2 });
    const markerGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.45, 16);
    markerGeo.rotateZ(Math.PI / 2);
    [-len * 0.44, len * 0.44].forEach((mx) => {
      const m = new THREE.Mesh(markerGeo, markerMat);
      m.position.x = mx;
      bGroup.add(m);
    });

    if (isSb) {
      bGroup.rotation.z = radA;
      bGroup.position.set(b.posMm * cosA, b.posMm * sinA, 0);
    } else {
      bGroup.position.set(b.posMm, 0, 0);
    }
    group.add(bGroup);
  };

  addBalloon(balloons.mv, false);
  addBalloon(balloons.sb, true);

  // T/TAP Dissection Flap (intimal tear protruding into D1 ostium)
  if (dissectionFlap) {
    const flapShape = new THREE.Shape();
    flapShape.moveTo(0, 0);
    flapShape.quadraticCurveTo(1.2, 0.65, 2.3, 0.15);
    flapShape.quadraticCurveTo(1.1, -0.35, 0, -0.15);
    const flapGeo = new THREE.ExtrudeGeometry(flapShape, { depth: 0.14, bevelEnabled: false });
    const flapMat = new THREE.MeshStandardMaterial({
      color: '#fb7185',
      emissive: '#9f1239',
      emissiveIntensity: 0.35,
      roughness: 0.45,
      side: THREE.DoubleSide
    });
    const flap = new THREE.Mesh(flapGeo, flapMat);
    flap.position.set(2.4 * cosA - 0.6 * sinA, 2.4 * sinA + 0.6 * cosA, -0.1);
    flap.rotation.z = radA - 0.35;
    flap.rotation.y = 0.25;
    group.add(flap);
  }

  return group;
}

/**
 * Create a self-contained Three.js Bifurcation viewport.
 * Supports `cutaway`, `end-view`, `fly-through`, and `ostium` camera modes + linked sync.
 */
export function createBifurcationScene({ container, compact = false, onCameraChange = null }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090e17');

  const camera = new THREE.PerspectiveCamera(42, 1, 0.12, 220);
  camera.position.set(0, -1.5, 24);
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  const labels = compact ? null : createLabelOverlay(container);
  const lighting = createStudioLighting({ scene, camera, renderer });
  lighting.setDark(true);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.35;
  controls.maxDistance = 48;

  const headlamp = new THREE.PointLight('#fff7ed', 2.4, 24, 1.4);
  scene.add(headlamp);

  const root = new THREE.Group();
  scene.add(root);

  let currentState = null;
  let cameraMode = 'cutaway';
  let layersMode = false;
  let flyProgress = 0.18;
  let flyBranch = 'lad';
  let syncingExternal = false;
  let rafId = 0;
  let destroyed = false;

  controls.addEventListener('change', () => {
    if (!syncingExternal && onCameraChange) {
      onCameraChange(camera.position.clone(), controls.target.clone(), camera.fov);
    }
  });

  function resize() {
    const w = Math.max(120, container.clientWidth || 400);
    const h = Math.max(120, container.clientHeight || (compact ? 260 : 380));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    labels?.resize(w, h);
  }

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  resize();

  function applyModeCamera(mode, angleDeg = 50) {
    const rad = (angleDeg * Math.PI) / 180;
    syncingExternal = true;
    if (mode === 'end-view') {
      // Inside proximal LAD barrel looking axially straight down the stent at carina & D1 ostium!
      camera.fov = 62;
      camera.position.set(-10.8, -0.05, 0.08);
      controls.target.set(1.8, 0.45, 0);
      controls.minDistance = 0.3;
    } else if (mode === 'fly-through') {
      camera.fov = 66;
      const pose = computeIntraluminalPose(flyProgress, flyBranch, angleDeg);
      camera.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
      controls.target.set(pose.look[0], pose.look[1], pose.look[2]);
      controls.minDistance = 0.25;
    } else if (mode === 'ostium') {
      // Inside D1 lumen looking back through side-branch ostium at carina & heel coverage!
      camera.fov = 62;
      const s = 9.4;
      camera.position.set(s * Math.cos(rad), s * Math.sin(rad), 0.05);
      controls.target.set(-0.6, 0.25, 0);
      controls.minDistance = 0.3;
    } else {
      // Classic Cut Open oblique overview
      camera.fov = 40;
      camera.position.set(0.6, 1.4, compact ? 24.5 : 23.5);
      controls.target.set(0.6, 1.5, 0);
      controls.minDistance = 2.5;
    }
    camera.updateProjectionMatrix();
    controls.update();
    syncingExternal = false;
  }

  function rebuild() {
    if (!currentState) return;
    disposeThreeGroup(root);
    const cutOpen = cameraMode === 'cutaway';
    root.add(buildVesselShell(currentState.anatomy, { cutOpen, plaqueCompression: currentState.plaqueCompression }));
    root.add(buildMvStent(currentState, layersMode));
    root.add(buildSbStent(currentState, layersMode));
    root.add(buildHardware(currentState));
    if (labels && cutOpen) {
      const rad = (currentState.anatomy.angleDeg * Math.PI) / 180;
      root.add(make3dCallout(`Prox LAD (${currentState.anatomy.pmvDiamMm.toFixed(2)} mm)`, [-9.5, -3.4, 0], '#fbbf24'));
      root.add(make3dCallout(`Dist LAD (${currentState.anatomy.dmvDiamMm.toFixed(1)} mm)`, [9.2, -3.0, 0], '#fbbf24'));
      root.add(make3dCallout(`D1 (${currentState.anatomy.sbDiamMm.toFixed(1)} mm)`, [9.5 * Math.cos(rad) - 1.5, 9.5 * Math.sin(rad) + 1.4, 0], '#2dd4bf'));
    }
  }

  function setState(nextState, { resetCamera = false } = {}) {
    const prevAngle = currentState?.anatomy?.angleDeg;
    currentState = nextState;
    rebuild();
    if (resetCamera || (prevAngle && prevAngle !== nextState.anatomy.angleDeg && cameraMode !== 'cutaway')) {
      applyModeCamera(cameraMode, nextState.anatomy.angleDeg);
    }
  }

  function setCameraMode(mode) {
    const changedCut = (mode === 'cutaway') !== (cameraMode === 'cutaway');
    cameraMode = mode;
    if (changedCut && currentState) rebuild();
    applyModeCamera(mode, currentState?.anatomy?.angleDeg || 50);
  }

  function setFlyState(progress, branch) {
    flyProgress = progress;
    if (branch) flyBranch = branch;
    if (cameraMode === 'fly-through') {
      applyModeCamera('fly-through', currentState?.anatomy?.angleDeg || 50);
    }
  }

  function setLayersMode(enabled) {
    if (layersMode === Boolean(enabled)) return;
    layersMode = Boolean(enabled);
    rebuild();
  }

  function syncCameraFrom(pos, target, fov) {
    syncingExternal = true;
    camera.position.copy(pos);
    controls.target.copy(target);
    if (fov && Math.abs(camera.fov - fov) > 0.1) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    controls.update();
    syncingExternal = false;
  }

  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    controls.update();
    // Headlamp follows camera tightly for vivid interior metallic reflection inside the stent
    headlamp.position.copy(camera.position);
    headlamp.intensity = cameraMode === 'cutaway' ? 0.85 : 3.4;
    renderer.render(scene, camera);
    labels?.render(scene, camera);
  }
  animate();

  return {
    setState,
    setCameraMode,
    setFlyState,
    setLayersMode,
    syncCameraFrom,
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      controls.dispose();
      disposeThreeGroup(root);
      lighting.dispose();
      labels?.destroy();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    }
  };
}
