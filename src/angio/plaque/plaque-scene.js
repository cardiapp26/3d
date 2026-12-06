// 3D PBR Plaque Modification Scene (Three.js + RoomEnvironment + CSS2D Callouts)
// Models: Thick-walled coronary artery cutaway, sculpted calcific/fibrotic/ISR plaque with real 3D fracture grooves,
// Cutting Balloon stainless-steel micro-blades, Helical AngioSculpt nitinol spiral cage, Triangular NC Scoring rails,
// Plain NC dog-boning & uncontrolled edge dissection flap, Final DES stent, End View & Intraluminal Fly-Through!

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createStudioLighting } from '../../heart-materials.js';
import {
  createAngioTissue,
  createLabelOverlay,
  createMetalMat,
  createPolymerMat,
  disposeThreeGroup,
  make3dCallout
} from '../angio-pbr.js';
import { computePlaqueFlyPose } from './plaque-sim.js';

const TAU = Math.PI * 2;
const VESSEL_HALF_LEN = 12.6;
const PLAQUE_HALF_LEN = 6.6;
const WALL_THICK = 0.42;

/**
 * Build a thick solid-walled coronary vessel along X in [-halfLen, +halfLen].
 * Cut open longitudinally across the front (+Z) when `cutOpen = true`; full 360° cylinder in End View / Fly-Through.
 */
function buildCoronaryWall(rInner, cutOpen, mats) {
  const g = new THREE.Group();
  const xSegs = 44;
  const rSegs = 48;
  // Front-facing cutaway opens theta in (-0.28π, +0.28π) around +Z (where y = r*sin, z = r*cos)
  const thetaStart = cutOpen ? 0.30 * Math.PI : 0;
  const thetaSpan = cutOpen ? TAU - 0.60 * Math.PI : TAU;
  const rOuter = rInner + WALL_THICK;

  const makeShell = (rFn, mat) => {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= xSegs; i++) {
      const u = i / xSegs;
      const x = -VESSEL_HALF_LEN + u * VESSEL_HALF_LEN * 2;
      for (let j = 0; j <= rSegs; j++) {
        const v = j / rSegs;
        const a = thetaStart + v * thetaSpan;
        const r = rFn(x, a);
        pos.push(x, Math.sin(a) * r, Math.cos(a) * r);
      }
    }
    const stride = rSegs + 1;
    for (let i = 0; i < xSegs; i++) {
      for (let j = 0; j < rSegs; j++) {
        const a = i * stride + j;
        idx.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  };

  g.add(makeShell(() => rInner, mats.intima));
  g.add(makeShell(() => rOuter, mats.adventitia));

  // Solid thick cut-edge ribbons so cutaway walls look genuinely muscular and solid
  if (cutOpen) {
    for (const edgeAngle of [thetaStart, thetaStart + thetaSpan]) {
      const pos = [];
      const idx = [];
      for (let i = 0; i <= xSegs; i++) {
        const x = -VESSEL_HALF_LEN + (i / xSegs) * VESSEL_HALF_LEN * 2;
        pos.push(
          x, Math.sin(edgeAngle) * rInner, Math.cos(edgeAngle) * rInner,
          x, Math.sin(edgeAngle) * rOuter, Math.cos(edgeAngle) * rOuter
        );
        if (i < xSegs) {
          const a = i * 2;
          idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, mats.media));
    }
  }

  return g;
}

/**
 * Compute plaque radial intrusion thickness at (x, angle) including real 3D fracture grooves along blades/wires!
 */
function plaqueThicknessAt(x, angle, state, rInner) {
  const ax = Math.abs(x);
  if (ax >= PLAQUE_HALF_LEN) return 0;
  const axialEnv = Math.pow(Math.cos((ax / PLAQUE_HALF_LEN) * Math.PI * 0.5), 1.35);

  const arcRad = THREE.MathUtils.degToRad(state.anatomy.calciumArcDeg);
  // Center calcium arc on upper/posterior wall (angle = Math.PI) so it's vividly visible in cutaway & end-view
  let dAng = Math.atan2(Math.sin(angle - Math.PI), Math.cos(angle - Math.PI));
  const inCalc = Math.abs(dAng) <= arcRad * 0.52;
  const calcWeight = inCalc ? 1.0 : Math.max(0.28, Math.exp(-Math.pow((Math.abs(dAng) - arcRad * 0.5) / 0.55, 2)));

  // Baseline stenosis thickness scaled by expansion progress
  const maxSten = rInner * (state.lesion.stenosisPct / 100) * 0.64;
  const retained = 1 - state.plaque.expansion * (state.deviceId === 'plain-nc' ? 0.52 : 0.78);
  let thick = maxSten * axialEnv * calcWeight * retained;

  // Carve crisp 3D longitudinal or helical fracture grooves directly along the 3 blade/scoring lines!
  if (state.plaque.fractureDepth > 0.04 && state.plaque.fractureCount > 0) {
    const twist = state.plaque.helicalFracture ? (x / PLAQUE_HALF_LEN) * 2.6 : 0;
    const n = state.plaque.fractureCount;
    let groove = 0;
    for (let k = 0; k < n; k++) {
      const bladeA = Math.PI * 0.55 + (k * TAU) / n + twist;
      const diff = Math.abs(Math.atan2(Math.sin(angle - bladeA), Math.cos(angle - bladeA)));
      // Razor-sharp narrow V-groove (Cutting) or slightly broader U-groove (Scoring)
      const width = state.deviceId === 'cutting' ? 0.085 : 0.115;
      if (diff < width * 2.2) {
        groove = Math.max(groove, Math.exp(-Math.pow(diff / width, 2)));
      }
    }
    thick *= 1 - groove * state.plaque.fractureDepth * 0.88;
  }

  return Math.max(0, thick);
}

/**
 * Build sculpted 3D calcific / fibro-lipid / ISR plaque shell with vertex-colored fracture grooves & stress heatmap.
 */
function buildPlaqueLayer(state, rInner, cutOpen, stressMode) {
  const g = new THREE.Group();
  const xSegs = 56;
  const rSegs = 72;
  const thetaStart = cutOpen ? 0.30 * Math.PI : 0;
  const thetaSpan = cutOpen ? TAU - 0.60 * Math.PI : TAU;
  const arcRad = THREE.MathUtils.degToRad(state.anatomy.calciumArcDeg);

  const pos = [];
  const col = [];
  const idx = [];

  const cCalc = new THREE.Color('#eae1c9');      // Chalky ivory calcium
  const cFibro = new THREE.Color('#d8be7a');     // Yellowish fibro-lipid plaque
  const cIsr = new THREE.Color('#c8a7ab');       // Pale pink-grey neointimal hyperplasia
  const cGroove = new THREE.Color('#7f1d1d');    // Deep incised fracture channel
  const cHot = new THREE.Color('#f97316');       // Stress concentration amber-orange
  const cCrit = new THREE.Color('#ef4444');      // Critical hoop stress red
  const tmp = new THREE.Color();

  for (let i = 0; i <= xSegs; i++) {
    const u = i / xSegs;
    const x = -PLAQUE_HALF_LEN + u * PLAQUE_HALF_LEN * 2;
    for (let j = 0; j <= rSegs; j++) {
      const v = j / rSegs;
      const a = thetaStart + v * thetaSpan;
      const thick = plaqueThicknessAt(x, a, state, rInner);
      const r = Math.max(0.28, rInner - 0.02 - thick);
      pos.push(x, Math.sin(a) * r, Math.cos(a) * r);

      // Determine calcium vs fibro vs ISR + groove/stress coloring
      const dAng = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)));
      const isCalc = dAng <= arcRad * 0.52;
      tmp.copy(state.anatomy.isIsr ? cIsr : (isCalc ? cCalc : cFibro));

      // Check proximity to scoring/cutting blade line
      let grooveHit = 0;
      if (state.plaque.fractureCount > 0 && Math.abs(x) < PLAQUE_HALF_LEN * 0.92) {
        const twist = state.plaque.helicalFracture ? (x / PLAQUE_HALF_LEN) * 2.6 : 0;
        for (let k = 0; k < state.plaque.fractureCount; k++) {
          const bladeA = Math.PI * 0.55 + (k * TAU) / state.plaque.fractureCount + twist;
          const diff = Math.abs(Math.atan2(Math.sin(a - bladeA), Math.cos(a - bladeA)));
          if (diff < 0.22) grooveHit = Math.max(grooveHit, Math.exp(-Math.pow(diff / 0.095, 2)));
        }
      }

      if (stressMode) {
        if (state.deviceId === 'plain-nc' && state.balloon.inflation > 0.35) {
          // Diffuse excessive wall stretch on healthy hinge!
          const hinge = Math.exp(-Math.pow((Math.abs(dAng - arcRad * 0.52)) / 0.35, 2));
          tmp.lerp(cCrit, hinge * state.balloon.inflation * 0.85);
        } else if (grooveHit > 0.1 && (state.balloon.inflation > 0.25 || state.plaque.fractureDepth > 0.2)) {
          tmp.lerp(cHot, grooveHit * 0.92);
        }
      } else if (grooveHit > 0.15 && state.plaque.fractureDepth > 0.1) {
        tmp.lerp(cGroove, grooveHit * state.plaque.fractureDepth * 0.85);
      }

      col.push(tmp.r, tmp.g, tmp.b);
    }
  }

  const stride = rSegs + 1;
  for (let i = 0; i < xSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * stride + j;
      idx.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.62,
    clearcoat: 0.18,
    side: THREE.DoubleSide
  });
  g.add(new THREE.Mesh(geo, mat));

  // If ISR phenotype, embed an old dark-titanium stent frame inside the neointimal tissue
  if (state.anatomy.isIsr) {
    g.add(buildStentLattice({
      rRadius: rInner - 0.06,
      halfLen: 6.2,
      eccentricity: 0.14,
      rings: 7,
      color: '#64748b',
      strutR: 0.036,
      cutOpen
    }));
  }

  // Uncontrolled jagged edge dissection flap for Plain NC at high pressure!
  if (state.plaque.dissectionFlap > 0.1) {
    const f = state.plaque.dissectionFlap;
    const flapShape = new THREE.Shape();
    flapShape.moveTo(0, 0);
    flapShape.lineTo(1.8 * f, 0.35 * f);
    flapShape.lineTo(2.4 * f, -0.22 * f);
    flapShape.lineTo(0.8 * f, -0.45 * f);
    flapShape.closePath();
    const flapGeo = new THREE.ExtrudeGeometry(flapShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02 });
    const flapMat = new THREE.MeshPhysicalMaterial({
      color: '#dc2626',
      emissive: '#7f1d1d',
      emissiveIntensity: 0.35,
      roughness: 0.42,
      clearcoat: 0.4,
      side: THREE.DoubleSide
    });
    const flap = new THREE.Mesh(flapGeo, flapMat);
    flap.position.set(3.2, rInner * 0.42, -rInner * 0.48);
    flap.rotation.set(0.5, 0.35, -0.42);
    g.add(flap);
  }

  return g;
}

/**
 * Build sinusoidal crown-and-bridge DES stent lattice along X.
 */
function buildStentLattice({ rRadius, halfLen, eccentricity = 0, rings = 9, color = '#dce6f2', strutR = 0.044, cutOpen = false }) {
  const g = new THREE.Group();
  const mat = createMetalMat(color, { metalness: 0.88, roughness: 0.22 });
  const crowns = 8;

  for (let r = 0; r < rings; r++) {
    const xBase = -halfLen + ((r + 0.5) / rings) * halfLen * 2;
    const axialWaist = Math.cos((xBase / halfLen) * Math.PI * 0.5);
    const pts = [];
    const segs = crowns * 8;
    for (let k = 0; k <= segs; k++) {
      const a = (k / segs) * TAU;
      // Eccentric pinching in mid-lesion when calcium wasn't fractured (Plain NC!)
      const localR = rRadius * (1 - eccentricity * axialWaist * (0.55 + 0.45 * Math.cos(2 * a)));
      const zig = Math.sin(a * crowns) * 0.36;
      pts.push(new THREE.Vector3(xBase + zig, Math.sin(a) * localR, Math.cos(a) * localR));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, strutR, 6, true), mat));

    // Axial connector bridges to next ring
    if (r < rings - 1) {
      const xNext = -halfLen + ((r + 1.5) / rings) * halfLen * 2;
      for (let b = 0; b < 3; b++) {
        const ba = (b * TAU) / 3 + (r % 2) * 0.42;
        if (cutOpen && Math.abs(Math.atan2(Math.sin(ba), Math.cos(ba))) < 0.24 * Math.PI) continue;
        const rA = rRadius * (1 - eccentricity * axialWaist * (0.55 + 0.45 * Math.cos(2 * ba)));
        const bridge = new THREE.LineCurve3(
          new THREE.Vector3(xBase + 0.32, Math.sin(ba) * rA, Math.cos(ba) * rA),
          new THREE.Vector3(xNext - 0.32, Math.sin(ba) * rA, Math.cos(ba) * rA)
        );
        g.add(new THREE.Mesh(new THREE.TubeGeometry(bridge, 4, strutR * 0.85, 5, false), mat));
      }
    }
  }
  return g;
}

/**
 * Build the active Balloon + Cutting Micro-Blades / Helical Scoring Nitinol Cage / Triangular NC Rails!
 */
function buildBalloonDevice(state) {
  const g = new THREE.Group();
  const { balloon } = state;
  if (!balloon.visible) return g;

  const slipX = balloon.axialSlipMm || 0;
  const workHalf = 5.4;
  const totalHalf = 7.2;
  const rNom = (balloon.diamMm * 0.5) * (0.26 + 0.72 * balloon.inflation);

  // Balloon radius profile along X (showing genuine central dog-boning pinch for Plain NC!)
  const radiusAtX = (x) => {
    const ax = Math.abs(x);
    if (ax >= totalHalf) return 0.22;
    if (ax > workHalf) {
      const f = (ax - workHalf) / (totalHalf - workHalf);
      return THREE.MathUtils.lerp(rNom * (1 + balloon.dogBoning * 0.18), 0.22, f * f);
    }
    // Central waist constriction in calcified ring if dog-boning is active!
    const center = Math.cos((ax / workHalf) * Math.PI * 0.5);
    const pinch = balloon.dogBoning * 0.42 * center * center;
    const edgeBulge = balloon.dogBoning * 0.16 * (1 - center);
    return Math.max(0.32, rNom * (1 - pinch + edgeBulge));
  };

  // Translucent glossy polymer balloon body (Lathe rotated onto X-axis)
  const lathePts = [];
  const samples = 44;
  for (let i = 0; i <= samples; i++) {
    const x = -totalHalf + (i / samples) * totalHalf * 2;
    lathePts.push(new THREE.Vector2(radiusAtX(x), x));
  }
  const balloonGeo = new THREE.LatheGeometry(lathePts, 48);
  balloonGeo.rotateZ(-Math.PI / 2);
  const balloonColor = balloon.elementKind === 'blades'
    ? '#7dd3fc'
    : (balloon.elementKind === 'helical' ? '#67e8f9' : (balloon.elementKind === 'rails' ? '#93c5fd' : '#cbd5e1'));
  const balloonMat = new THREE.MeshPhysicalMaterial({
    color: balloonColor,
    roughness: 0.18,
    clearcoat: 0.85,
    transparent: true,
    opacity: 0.48 + 0.22 * balloon.inflation,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  g.add(new THREE.Mesh(balloonGeo, balloonMat));

  // Inner delivery catheter shaft + platinum radiopaque marker bands
  const shaftMat = createPolymerMat('#334155', { roughness: 0.4 });
  const shaftGeo = new THREE.CylinderGeometry(0.18, 0.18, 26, 12);
  shaftGeo.rotateZ(Math.PI / 2);
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.x = -6.0;
  g.add(shaft);

  const markerMat = createMetalMat('#f8fafc', { metalness: 0.94, roughness: 0.15 });
  for (const mx of [-workHalf, workHalf]) {
    const mGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.48, 16);
    mGeo.rotateZ(Math.PI / 2);
    const m = new THREE.Mesh(mGeo, markerMat);
    m.position.x = mx;
    g.add(m);
  }

  // --- FOCAL-FORCE MODIFICATION ELEMENTS ---
  const bladeExposure = balloon.elementsExposed;
  const n = balloon.bladeCount;

  if (balloon.elementKind === 'blades' && n > 0) {
    // CUTTING BALLOON: 3 gleaming stainless-steel micro-atherotome blades with sharp gold-bevel cutting edge!
    const steelMat = createMetalMat('#cbd5e1', { metalness: 0.96, roughness: 0.14 });
    const edgeMat = createMetalMat('#f59e0b', { metalness: 0.85, roughness: 0.16 });
    const bladeLen = workHalf * 1.84;
    const bladeH = 0.08 + 0.24 * bladeExposure;

    for (let k = 0; k < n; k++) {
      const a = Math.PI * 0.55 + (k * TAU) / n;
      const bladeGrp = new THREE.Group();
      // Base metallic mounting rail
      const pad = new THREE.Mesh(new THREE.BoxGeometry(bladeLen, 0.065, 0.12), steelMat);
      pad.position.set(0, rNom - 0.02, 0);
      bladeGrp.add(pad);
      // Tapered micro-surgical cutting blade fin
      const fin = new THREE.Mesh(new THREE.BoxGeometry(bladeLen * 0.96, bladeH, 0.042), steelMat);
      fin.position.set(0, rNom + bladeH * 0.50, 0);
      bladeGrp.add(fin);
      // Razor beveled cutting edge
      const tip = new THREE.Mesh(new THREE.BoxGeometry(bladeLen * 0.94, 0.036, 0.024), edgeMat);
      tip.position.set(0, rNom + bladeH * 1.0, 0);
      bladeGrp.add(tip);

      // Rotate blade around X-axis to angle `a` (where y = sin(a), z = cos(a))
      bladeGrp.rotation.x = Math.PI * 0.5 - a;
      g.add(bladeGrp);
    }
  } else if (balloon.elementKind === 'helical' && n > 0) {
    // HELICAL SCORING BALLOON (AngioSculpt): 3 spiral nitinol wires wrapping around the balloon + locking collars!
    const nitinolMat = createMetalMat('#38bdf8', { metalness: 0.82, roughness: 0.20 });
    const collarMat = createMetalMat('#cbd5e1', { metalness: 0.90, roughness: 0.22 });
    for (const cx of [-workHalf - 0.45, workHalf + 0.45]) {
      const cGeo = new THREE.TorusGeometry(radiusAtX(cx) + 0.05, 0.065, 8, 32);
      cGeo.rotateY(Math.PI / 2);
      const collar = new THREE.Mesh(cGeo, collarMat);
      collar.position.x = cx;
      g.add(collar);
    }
    const wireR = 0.042 + 0.034 * bladeExposure;
    for (let k = 0; k < n; k++) {
      const baseA = Math.PI * 0.55 + (k * TAU) / n;
      const pts = [];
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = -workHalf - 0.42 + u * (workHalf * 2 + 0.84);
        const twist = (x / PLAQUE_HALF_LEN) * 2.6;
        const a = baseA + twist;
        const rr = radiusAtX(x) + wireR * 0.9;
        pts.push(new THREE.Vector3(x, Math.sin(a) * rr, Math.cos(a) * rr));
      }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, wireR, 8, false), nitinolMat));
    }
  } else if (balloon.elementKind === 'rails' && n > 0) {
    // HIGH-PRESSURE NC SCORING: 3 triangular-prism longitudinal scoring rails!
    const railMat = createMetalMat('#e0f2fe', { metalness: 0.82, roughness: 0.24 });
    const railR = 0.05 + 0.06 * bladeExposure;
    for (let k = 0; k < n; k++) {
      const a = Math.PI * 0.55 + (k * TAU) / n;
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const x = -workHalf + (i / 24) * workHalf * 2;
        const rr = radiusAtX(x) + railR * 0.85;
        pts.push(new THREE.Vector3(x, Math.sin(a) * rr, Math.cos(a) * rr));
      }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, railR, 3, false), railMat));
    }
  }

  g.position.x = slipX;
  return g;
}

/**
 * Create the interactive 3D Scoring & Cutting Balloon Viewport.
 */
export function createPlaqueScene({ container, compact = false }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090e17');

  const camera = new THREE.PerspectiveCamera(compact ? 42 : 38, 1, 0.1, 180);
  camera.position.set(0.5, 4.2, 16.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const labelOverlay = compact ? null : createLabelOverlay(container);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0, 0);
  controls.minDistance = 2.0;
  controls.maxDistance = 42;

  const lighting = createStudioLighting({ scene, camera, renderer });
  scene.environmentIntensity = 0.55;
  scene.add(camera);

  const root = new THREE.Group();
  scene.add(root);

  const wallMats = {
    intima: createAngioTissue('#7e2a35', 'artery', { roughness: 0.52, clearcoat: 0.30, bump: 0.12 }),
    adventitia: createAngioTissue('#b55962', 'artery', { roughness: 0.62, clearcoat: 0.14, bump: 0.22 }),
    media: createAngioTissue('#d28987', 'artery', { roughness: 0.56, clearcoat: 0.16, bump: 0.14 })
  };

  let currentState = null;
  let cameraMode = 'cutaway'; // 'cutaway' | 'end-view' | 'fly-through'
  let stressMode = false;
  let flyProgress = 0.25;
  let rafId = 0;
  let destroyed = false;

  function resize() {
    const w = Math.max(120, container.clientWidth || 420);
    const h = Math.max(120, container.clientHeight || 340);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    labelOverlay?.resize(w, h);
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  resize();

  function applyCamera() {
    if (cameraMode === 'end-view') {
      // Dead-center coaxial view from the unobstructed distal side (+X) looking back into the lumen
      camera.fov = 44;
      camera.position.set(12.2, 0.02, 0.02);
      controls.target.set(0, 0, 0);
    } else if (cameraMode === 'fly-through') {
      camera.fov = 62;
      const pose = computePlaqueFlyPose(flyProgress);
      camera.position.set(...pose.pos);
      controls.target.set(...pose.look);
    } else {
      camera.fov = compact ? 42 : 38;
      camera.position.set(0.4, 3.8, compact ? 15.8 : 17.6);
      controls.target.set(0, -0.1, 0);
    }
    camera.updateProjectionMatrix();
    controls.update();
  }

  function rebuild() {
    disposeThreeGroup(root);
    if (!currentState) return;

    const rInner = currentState.anatomy.vesselRadiusMm;
    const cutOpen = cameraMode === 'cutaway';

    // 1. Thick solid-walled coronary vessel
    root.add(buildCoronaryWall(rInner, cutOpen, wallMats));

    // 2. Sculpted calcific / fibrotic / ISR plaque + real 3D fracture grooves + dissection flap
    root.add(buildPlaqueLayer(currentState, rInner, cutOpen, stressMode));

    // 3. 0.014" gold coronary guidewire
    const wireGeo = new THREE.CylinderGeometry(0.055, 0.055, VESSEL_HALF_LEN * 2.1, 10);
    wireGeo.rotateZ(Math.PI / 2);
    const wire = new THREE.Mesh(wireGeo, createMetalMat('#facc15', { metalness: 0.72, roughness: 0.25 }));
    wire.position.set(0, -0.12, -0.05);
    root.add(wire);

    // 4. Active Cutting / Scoring / Plain NC balloon
    root.add(buildBalloonDevice(currentState));

    // 5. Final DES stent (Step 7)
    if (currentState.stent.visible) {
      root.add(buildStentLattice({
        rRadius: rInner - 0.08,
        halfLen: 6.4,
        eccentricity: currentState.stent.eccentricity,
        rings: 9,
        color: '#e2e8f0',
        strutR: 0.044,
        cutOpen
      }));
    }

    // 6. Floating 3D callouts in cutaway mode (desktop)
    if (!compact && cutOpen) {
      root.add(make3dCallout(
        `${currentState.anatomy.vesselDiamMm.toFixed(1)} mm · ${currentState.anatomy.calciumArcDeg}° Ca²⁺`,
        [-5.2, rInner + 1.25, 0],
        '#facc15'
      ));
      if (currentState.balloon.visible && currentState.balloon.pressureAtm > 0) {
        const elemTag = currentState.balloon.elementKind === 'blades'
          ? `Micro-Blades · ${currentState.balloon.pressureAtm} atm`
          : (currentState.balloon.elementKind === 'helical'
            ? `Nitinol Spiral · ${currentState.balloon.pressureAtm} atm`
            : (currentState.balloon.elementKind === 'rails'
              ? `NC Scoring · ${currentState.balloon.pressureAtm} atm`
              : `${currentState.balloon.pressureAtm} atm${currentState.metrics.dogBoningActive ? ' · Dog-Boning!' : ''}`));
        root.add(make3dCallout(
          elemTag,
          [currentState.balloon.axialSlipMm, -(rInner + 1.45), 0],
          currentState.metrics.dogBoningActive ? '#f87171' : '#38bdf8'
        ));
      } else if (currentState.stent.visible) {
        root.add(make3dCallout(
          `DES · MSA ${currentState.stent.expansionPct}%`,
          [0, -(rInner + 1.45), 0],
          currentState.stent.expansionPct >= 85 ? '#34d399' : '#f87171'
        ));
      }
    }
  }

  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
    labelOverlay?.render(scene, camera);
  }
  applyCamera();
  animate();

  return {
    setState(next) {
      currentState = next;
      rebuild();
    },
    setCameraMode(mode) {
      const changed = mode !== cameraMode;
      cameraMode = mode;
      if (changed) rebuild();
      applyCamera();
    },
    setStressMode(enabled) {
      stressMode = Boolean(enabled);
      rebuild();
    },
    setFlyProgress(p) {
      flyProgress = p;
      if (cameraMode === 'fly-through') applyCamera();
    },
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      controls.dispose();
      disposeThreeGroup(root);
      Object.values(wallMats).forEach((m) => m.dispose());
      lighting.dispose();
      renderer.dispose();
      labelOverlay?.destroy();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    }
  };
}
