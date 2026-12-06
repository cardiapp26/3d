// Heart Valves & TAVI 3D Engine (Three.js)
// Models: Aortic Root + 3 Sinuses of Valsalva + LCA/RCA ostia + LVOT + Membranous Septum & His/LBB tract +
// Calcific Native Valve (Tricuspid / Bicuspid Type 1 & 0) + BEV & SEV TAVI Stent Frames with beating leaflets +
// Optional 4-Valve Fibrous Skeleton Layer (Mitral + Aortic-Mitral Curtain, Tricuspid, Pulmonary) +
// Inside-Prosthesis (End View) and LVOT cameras!

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

function disposeGroup(group) {
  while (group.children.length) {
    const child = group.children.pop();
    child.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}

/**
 * Radius of the aortic root at height y (mm), y = 0 is the virtual basal ring (aortic annulus),
 * with 3-lobe Sinuses of Valsalva modulation around angle theta.
 */
function rootRadiusAt(y, theta) {
  let baseR = 12.2;
  if (y < 0) {
    // LVOT below annulus
    baseR = 12.0 + Math.min(1, -y / 18) * 1.4;
  } else if (y <= 20) {
    // Sinuses of Valsalva bulge peaking around y = 9 mm
    const sinusEnv = Math.sin((y / 20) * Math.PI);
    const lobe = 0.5 + 0.5 * Math.cos(3 * theta);
    baseR = 12.2 + sinusEnv * (2.6 + lobe * 2.2);
  } else {
    // Sinotubular junction -> Ascending aorta
    const t = Math.min(1, (y - 20) / 22);
    baseR = 13.0 + t * 1.4;
  }
  return baseR;
}

/**
 * Build the Aortic Root + LVOT shell (cutaway or closed 360° for inside-prosthesis view).
 */
function buildAorticRootShell(cutOpen) {
  const g = new THREE.Group();
  const yMin = -18;
  const yMax = 40;
  const rings = 56;
  const segs = 56;
  // Front (+Z) is theta = PI/2; cutaway leaves theta in [PI*0.72, PI*2.28]
  const th0 = cutOpen ? Math.PI * 0.72 : 0;
  const th1 = cutOpen ? Math.PI * 2.28 : Math.PI * 2;

  const buildLayer = (offsetR, color, roughness, opacity = 1) => {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= rings; i++) {
      const y = yMin + ((yMax - yMin) * i) / rings;
      for (let j = 0; j <= segs; j++) {
        const th = th0 + ((th1 - th0) * j) / segs;
        const r = rootRadiusAt(y, th) + offsetR;
        pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      }
    }
    const stride = segs + 1;
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < segs; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness: 0.04,
        transparent: opacity < 0.99,
        opacity,
        side: THREE.DoubleSide
      })
    );
  };

  g.add(buildLayer(0, '#9d3844', 0.56, 1));
  g.add(buildLayer(1.4, '#c4636e', 0.68, 0.92));

  // Virtual basal ring (aortic annulus) subtle reference ring at y = 0
  const ringPts = [];
  for (let k = 0; k <= 48; k++) {
    const th = th0 + ((th1 - th0) * k) / 48;
    ringPts.push(new THREE.Vector3(Math.cos(th) * 12.15, 0, Math.sin(th) * 12.15));
  }
  const annGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringPts), 48, 0.22, 8, false);
  g.add(new THREE.Mesh(annGeo, new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.45, roughness: 0.3 })));

  return g;
}

/**
 * Build LCA (Left Main from LCC sinus at lcaHeightMm) and RCA (from RCC sinus at 14.2 mm).
 */
function buildCoronaryOstia(lcaHeightMm, coroRiskLevel) {
  const g = new THREE.Group();
  const lcaAngle = -Math.PI * 0.68; // LCC posterior-left
  const rcaAngle = -Math.PI * 0.05; // RCC right-anterior

  const makeBranch = (ang, yH, radius, color) => {
    const r0 = rootRadiusAt(yH, ang) - 0.3;
    const p0 = new THREE.Vector3(Math.cos(ang) * r0, yH, Math.sin(ang) * r0);
    const p1 = new THREE.Vector3(Math.cos(ang) * (r0 + 8.5), yH - 1.2, Math.sin(ang) * (r0 + 8.5));
    const p2 = new THREE.Vector3(Math.cos(ang) * (r0 + 15.0), yH - 4.8, Math.sin(ang) * (r0 + 15.0));
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p1, p2]), 20, radius, 14, false),
      new THREE.MeshStandardMaterial({ color, roughness: 0.48 })
    );
    // Ostial dark lumen rim inside sinus
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.95, 0.28, 8, 20),
      new THREE.MeshStandardMaterial({
        color: coroRiskLevel === 'high' ? '#fb7185' : '#fde047',
        emissive: coroRiskLevel === 'high' ? '#be123c' : '#854d0e',
        emissiveIntensity: 0.45
      })
    );
    rim.position.copy(p0);
    rim.lookAt(p1);
    const wrap = new THREE.Group();
    wrap.add(tube, rim);
    return wrap;
  };

  g.add(makeBranch(lcaAngle, lcaHeightMm, 2.3, '#d95360'));
  g.add(makeBranch(rcaAngle, 14.2, 1.95, '#d95360'));
  return g;
}

/**
 * Build Membranous Septum + AV Node -> His Bundle -> Left Bundle Branch below RCC-NCC commissure.
 */
function buildConductionLandmark(memSeptumMm, ppiLevel) {
  const g = new THREE.Group();
  const ang = Math.PI * 0.32; // Below RCC-NCC commissure on right-posterior septum
  const r = 11.75;

  // Translucent Membranous Septum patch from y = 0 down to y = -memSeptumMm
  const msGeo = new THREE.PlaneGeometry(7.2, memSeptumMm);
  const msMat = new THREE.MeshStandardMaterial({
    color: '#bae6fd',
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide
  });
  const ms = new THREE.Mesh(msGeo, msMat);
  ms.position.set(Math.cos(ang) * r, -memSeptumMm * 0.5, Math.sin(ang) * r);
  ms.lookAt(0, -memSeptumMm * 0.5, 0);
  g.add(ms);

  // Glowing His Bundle -> Left Bundle Branch fibers emerging right at y = -memSeptumMm!
  const stressColor = ppiLevel === 'high' ? '#f43f5e' : (ppiLevel === 'moderate' ? '#f59e0b' : '#facc15');
  const fiberMat = new THREE.MeshStandardMaterial({
    color: stressColor,
    emissive: stressColor,
    emissiveIntensity: ppiLevel === 'high' ? 0.75 : 0.42,
    roughness: 0.3
  });

  const hisPts = [
    new THREE.Vector3(Math.cos(ang + 0.38) * (r + 1.2), -memSeptumMm * 0.65, Math.sin(ang + 0.38) * (r + 1.2)),
    new THREE.Vector3(Math.cos(ang) * (r - 0.15), -memSeptumMm - 0.3, Math.sin(ang) * (r - 0.15)),
    new THREE.Vector3(Math.cos(ang - 0.28) * (r - 0.1), -memSeptumMm - 4.8, Math.sin(ang - 0.28) * (r - 0.1)),
    new THREE.Vector3(Math.cos(ang - 0.45) * (r + 0.1), -memSeptumMm - 10.5, Math.sin(ang - 0.45) * (r + 0.1))
  ];
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hisPts), 28, 0.48, 10, false), fiberMat));

  // Anterior & posterior LBB fascicle fan
  const lbbPost = [
    new THREE.Vector3(Math.cos(ang) * (r - 0.15), -memSeptumMm - 0.4, Math.sin(ang) * (r - 0.15)),
    new THREE.Vector3(Math.cos(ang + 0.25) * (r - 0.1), -memSeptumMm - 5.2, Math.sin(ang + 0.25) * (r - 0.1)),
    new THREE.Vector3(Math.cos(ang + 0.48) * (r + 0.1), -memSeptumMm - 10.8, Math.sin(ang + 0.48) * (r + 0.1))
  ];
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lbbPost), 20, 0.36, 8, false), fiberMat));

  return g;
}

/**
 * Build Native Calcific Aortic Leaflets (Tricuspid, Bicuspid Type 1 L-R raphe, or Bicuspid Type 0).
 * Returns { group, pivots } so systolic/diastolic animation can drive them live!
 */
function buildNativeLeaflets(morphologyId, pinning) {
  const group = new THREE.Group();
  const pivots = [];
  const count = morphologyId === 'tricuspid-as' ? 3 : 2;
  const leafMat = new THREE.MeshStandardMaterial({ color: '#e8d3b0', roughness: 0.52, side: THREE.DoubleSide });
  const calcMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.72, metalness: 0.05 });

  for (let i = 0; i < count; i++) {
    const ang = count === 3 ? (i * Math.PI * 2) / 3 : (i * Math.PI) + 0.25;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(ang) * 11.4, 0.5, Math.sin(ang) * 11.4);
    pivot.rotation.y = -ang + Math.PI / 2;

    // Semilunar cusp flap curving inward toward the center
    const shape = new THREE.Shape();
    const halfW = count === 3 ? 6.6 : 9.4;
    shape.moveTo(-halfW, 0);
    shape.quadraticCurveTo(0, 12.2, halfW, 0);
    shape.quadraticCurveTo(0, 2.2, -halfW, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.75, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.22, bevelSegments: 2 });
    geo.rotateX(-Math.PI / 2); // Lies flat toward -Z (center of root) when closed
    const mesh = new THREE.Mesh(geo, leafMat);
    pivot.add(mesh);

    // Calcific nodules on aortic face of cusp
    for (let k = 0; k < 4; k++) {
      const nod = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 + (k % 2) * 0.45, 0), calcMat);
      nod.position.set(-2.8 + k * 1.9, 0.9, -3.5 - (k % 2) * 2.2);
      pivot.add(nod);
    }

    // Sievers Type 1 L-R calcified raphe ridge on cusp 0
    if (morphologyId === 'bicuspid-1' && i === 0) {
      const raphe = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 8.2), calcMat);
      raphe.position.set(0, 1.3, -4.4);
      pivot.add(raphe);
    }

    group.add(pivot);
    pivots.push({ pivot, baseOpen: pinning * 1.28 });
  }
  return { group, pivots };
}

/**
 * Build TAVI Prosthesis (BEV short cobalt-chromium OR SEV tall hourglass nitinol) + animated pericardial cusps!
 */
function buildTaviProsthesis(state) {
  const group = new THREE.Group();
  const leafletPivots = [];
  const { platform, devices, params } = state;
  if (!devices.prosthesisVisible) return { group, leafletPivots };

  const isSev = platform.id === 'sev';
  const exp = devices.expansion; // 0.08..1.0
  const yBot = -params.depthMm;
  const height = isSev ? 42 : 18;
  const rings = isSev ? 7 : 4;
  const cols = isSev ? 15 : 12;
  const frameMat = new THREE.MeshStandardMaterial({
    color: isSev ? '#dbeafe' : '#e2e8f0',
    metalness: 0.86,
    roughness: 0.22
  });

  // Radius profile along frame height (0..1)
  const frameRadius = (u) => {
    const minR = 3.2;
    let targetR = 11.45;
    if (isSev) {
      // Classic Evolut hourglass: wide inflow (11.5), narrow STJ waist (10.1), flared aortic crown (13.2)
      if (u < 0.35) targetR = 11.5 - (u / 0.35) * 1.4;
      else if (u < 0.65) targetR = 10.1 + ((u - 0.35) / 0.30) * 1.2;
      else targetR = 11.3 + ((u - 0.65) / 0.35) * 2.1;
    }
    // Partial SEV release keeps outflow still constrained inside capsule
    const localExp = isSev && exp < 0.9 ? THREE.MathUtils.clamp(exp * 1.25 - u * 0.55, 0.1, 1) : exp;
    return THREE.MathUtils.lerp(minR, targetR, localExp);
  };

  // Diamond-cell stent lattice struts
  const commOffset = params.commissuralAligned ? 0 : Math.PI / 3;
  const strutPoints = [];
  for (let r = 0; r < rings; r++) {
    const u0 = r / rings;
    const u1 = (r + 1) / rings;
    const y0 = yBot + u0 * height;
    const y1 = yBot + u1 * height;
    const rad0 = frameRadius(u0);
    const rad1 = frameRadius(u1);
    const phase = (r % 2) * (Math.PI / cols);
    for (let c = 0; c < cols; c++) {
      const a0 = commOffset + phase + (c / cols) * Math.PI * 2;
      const aL = a0 - Math.PI / cols;
      const aR = a0 + Math.PI / cols;
      const pTop = new THREE.Vector3(Math.cos(a0) * rad1, y1, Math.sin(a0) * rad1);
      const pBotL = new THREE.Vector3(Math.cos(aL) * rad0, y0, Math.sin(aL) * rad0);
      const pBotR = new THREE.Vector3(Math.cos(aR) * rad0, y0, Math.sin(aR) * rad0);
      strutPoints.push([pBotL, pTop], [pBotR, pTop]);
    }
  }

  // Merge struts into cylinders for fast, gleaming WebGL rendering
  const strutGeo = new THREE.CylinderGeometry(0.18, 0.18, 1, 6);
  const inst = new THREE.InstancedMesh(strutGeo, frameMat, strutPoints.length);
  const up = new THREE.Vector3(0, 1, 0);
  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const mid = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const scale = new THREE.Vector3();

  strutPoints.forEach(([a, b], idx) => {
    dir.subVectors(b, a);
    const len = dir.length();
    mid.addVectors(a, b).multiplyScalar(0.5);
    quat.setFromUnitVectors(up, dir.normalize());
    scale.set(1, len, 1);
    mat4.compose(mid, quat, scale);
    inst.setMatrixAt(idx, mat4);
  });
  inst.instanceMatrix.needsUpdate = true;
  group.add(inst);

  // Outer PET Sealing Skirt (lower part of frame)
  const skirtH = isSev ? 13 : 8.5;
  const rBot = frameRadius(0) + 0.18;
  const rTop = frameRadius(skirtH / height) + 0.18;
  const skirtGeo = new THREE.CylinderGeometry(rTop, rBot, skirtH, 36, 1, true);
  skirtGeo.translate(0, yBot + skirtH * 0.5, 0);
  const skirtMat = new THREE.MeshStandardMaterial({
    color: isSev ? '#fde68a' : '#38bdf8',
    roughness: 0.65,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide
  });
  group.add(new THREE.Mesh(skirtGeo, skirtMat));

  // SEV Commissural alignment tabs (3 vertical marker posts: visible near coronary ostia!)
  if (isSev) {
    const tabMat = new THREE.MeshStandardMaterial({
      color: params.commissuralAligned ? '#10b981' : '#f43f5e',
      emissive: params.commissuralAligned ? '#065f46' : '#9f1239',
      emissiveIntensity: 0.45
    });
    const yTab = yBot + 16;
    const rTab = frameRadius(16 / height) + 0.35;
    for (let k = 0; k < 3; k++) {
      const a = commOffset + (k * Math.PI * 2) / 3 + Math.PI / 3;
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.6, 0.55), tabMat);
      tab.position.set(Math.cos(a) * rTab, yTab, Math.sin(a) * rTab);
      tab.lookAt(0, yTab, 0);
      group.add(tab);
    }
  }

  // 3 Animated Pericardial Prosthetic Leaflets (intra-annular in BEV, supra-annular in SEV!)
  if (exp > 0.65) {
    const yLeaf = isSev ? yBot + 12.5 : yBot + 4.5;
    const rLeaf = frameRadius((yLeaf - yBot) / height) - 0.35;
    const periMat = new THREE.MeshPhysicalMaterial({
      color: '#fef9c3',
      roughness: 0.34,
      metalness: 0.02,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide
    });

    for (let i = 0; i < 3; i++) {
      const ang = commOffset + (i * Math.PI * 2) / 3;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(ang) * rLeaf, yLeaf, Math.sin(ang) * rLeaf);
      pivot.rotation.y = -ang + Math.PI / 2;

      const s = new THREE.Shape();
      s.moveTo(-rLeaf * 0.58, 0);
      s.quadraticCurveTo(0, rLeaf * 1.05, rLeaf * 0.58, 0);
      s.quadraticCurveTo(0, 1.4, -rLeaf * 0.58, 0);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      pivot.add(new THREE.Mesh(geo, periMat));
      group.add(pivot);
      leafletPivots.push(pivot);
    }
  }

  // BEV Inflation Balloon (during partial/full deployment step)
  if (!isSev && devices.deliveryCatheterVisible && state.stepIndex >= 4 && state.stepIndex <= 5) {
    const bR = frameRadius(0.5) - 0.5;
    const balloon = new THREE.Mesh(
      new THREE.CylinderGeometry(bR, bR, 26, 28),
      new THREE.MeshPhysicalMaterial({ color: '#60a5fa', transparent: true, opacity: 0.38, roughness: 0.2 })
    );
    balloon.position.y = yBot + 9;
    group.add(balloon);
  }

  return { group, leafletPivots };
}

/**
 * Build the 4-Valve Fibrous Skeleton Layer:
 * Mitral Valve + Aortic-Mitral Curtain, Tricuspid Valve, and Pulmonary Valve (RVOT).
 */
function buildOtherThreeValves() {
  const group = new THREE.Group();
  const avPivots = []; // Mitral & Tricuspid (open in DIASTOLE)
  const pvPivots = []; // Pulmonary (opens in SYSTOLE)

  // 1. Aortic-Mitral Curtain (Fibrous continuity directly connecting LCC/NCC nadir to Anterior Mitral Leaflet!)
  const curtainGeo = new THREE.PlaneGeometry(14, 9.5);
  const curtainMat = new THREE.MeshStandardMaterial({
    color: '#7dd3fc',
    emissive: '#0369a1',
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide
  });
  const curtain = new THREE.Mesh(curtainGeo, curtainMat);
  curtain.position.set(-7.5, -5.2, -11.5);
  curtain.rotation.y = 0.58;
  curtain.rotation.x = 0.32;
  group.add(curtain);

  // 2. Mitral Valve (Posterior-left of Aortic Root)
  const mitral = new THREE.Group();
  mitral.position.set(-14.5, -9.5, -20.5);
  mitral.rotation.x = 0.25;
  mitral.rotation.z = -0.18;
  mitral.add(new THREE.Mesh(
    new THREE.TorusGeometry(13.5, 0.85, 12, 36),
    new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.45 })
  ).rotateX(Math.PI / 2));

  const mvMat = new THREE.MeshStandardMaterial({ color: '#bae6fd', roughness: 0.48, side: THREE.DoubleSide });
  // Anterior & Posterior Mitral Leaflets
  [0, Math.PI].forEach((ang, idx) => {
    const pv = new THREE.Group();
    pv.position.set(Math.cos(ang) * 12.6, 0, Math.sin(ang) * 12.6);
    pv.rotation.y = -ang + Math.PI / 2;
    const sh = new THREE.Shape();
    const len = idx === 0 ? 14.5 : 10.5;
    sh.moveTo(-10.5, 0);
    sh.quadraticCurveTo(0, len, 10.5, 0);
    sh.lineTo(-10.5, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    pv.add(new THREE.Mesh(geo, mvMat));
    mitral.add(pv);
    avPivots.push(pv);
  });
  group.add(mitral);

  // 3. Tricuspid Valve (Right-anterior of Aortic Root, bordering Membranous Septum)
  const tricuspid = new THREE.Group();
  tricuspid.position.set(16.5, -10.5, -15.5);
  tricuspid.rotation.x = 0.22;
  tricuspid.rotation.z = 0.22;
  tricuspid.add(new THREE.Mesh(
    new THREE.TorusGeometry(14.5, 0.82, 12, 36),
    new THREE.MeshStandardMaterial({ color: '#34d399', roughness: 0.45 })
  ).rotateX(Math.PI / 2));

  const tvMat = new THREE.MeshStandardMaterial({ color: '#a7f3d0', roughness: 0.5, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const pv = new THREE.Group();
    pv.position.set(Math.cos(ang) * 13.6, 0, Math.sin(ang) * 13.6);
    pv.rotation.y = -ang + Math.PI / 2;
    const sh = new THREE.Shape();
    sh.moveTo(-8.2, 0);
    sh.quadraticCurveTo(0, 12.2, 8.2, 0);
    sh.lineTo(-8.2, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    pv.add(new THREE.Mesh(geo, tvMat));
    tricuspid.add(pv);
    avPivots.push(pv);
  }
  group.add(tricuspid);

  // 4. Pulmonary Valve (Anterior-left in RVOT, orthogonal to aortic plane!)
  const pulmonary = new THREE.Group();
  pulmonary.position.set(-18.8, 5.2, 17.5);
  pulmonary.rotation.x = 0.55;
  pulmonary.rotation.z = 0.35;
  pulmonary.add(new THREE.Mesh(
    new THREE.TorusGeometry(10.8, 0.78, 12, 32),
    new THREE.MeshStandardMaterial({ color: '#a78bfa', roughness: 0.45 })
  ).rotateX(Math.PI / 2));

  const pvMat = new THREE.MeshStandardMaterial({ color: '#ddd6fe', roughness: 0.48, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const pv = new THREE.Group();
    pv.position.set(Math.cos(ang) * 10.2, 0, Math.sin(ang) * 10.2);
    pv.rotation.y = -ang + Math.PI / 2;
    const sh = new THREE.Shape();
    sh.moveTo(-6.2, 0);
    sh.quadraticCurveTo(0, 10.2, 6.2, 0);
    sh.lineTo(-6.2, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    pv.add(new THREE.Mesh(geo, pvMat));
    pulmonary.add(pv);
    pvPivots.push(pv);
  }
  group.add(pulmonary);

  return { group, avPivots, pvPivots };
}

/**
 * Build Pigtail (in NCC), Stiff LV Wire, BAV Balloon, and Delivery Catheter.
 */
function buildProcedureHardware(state) {
  const g = new THREE.Group();
  const { devices } = state;

  if (devices.pigtailVisible) {
    const pigPts = [
      new THREE.Vector3(7.2, 42, 4.5),
      new THREE.Vector3(7.6, 22, 4.8),
      new THREE.Vector3(8.5, 5.5, 5.2),
      new THREE.Vector3(7.5, 0.8, 6.2),
      new THREE.Vector3(5.2, 0.6, 5.0),
      new THREE.Vector3(6.8, 2.2, 4.2)
    ];
    g.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pigPts), 44, 0.52, 8, false),
      new THREE.MeshStandardMaterial({ color: '#22d3ee', roughness: 0.35 })
    ));
  }

  if (devices.stiffWireVisible) {
    const wirePts = [
      new THREE.Vector3(-1.5, 44, -0.5),
      new THREE.Vector3(-0.5, 22, 0),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.5, -14, 0.5),
      new THREE.Vector3(3.5, -21, 1.5),
      new THREE.Vector3(-2.5, -22, 0.5),
      new THREE.Vector3(-4.0, -17.5, -1.0)
    ];
    g.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 52, 0.28, 8, false),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.88, roughness: 0.2 })
    ));
  }

  if (devices.bavBalloonVisible) {
    const bav = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 8.8, 28, 28),
      new THREE.MeshPhysicalMaterial({ color: '#38bdf8', transparent: true, opacity: 0.42, roughness: 0.2 })
    );
    bav.position.y = 2;
    g.add(bav);
  }

  if (devices.deliveryCatheterVisible) {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 36, 16),
      new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.35, roughness: 0.4 })
    );
    shaft.position.y = 26;
    g.add(shaft);
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(1.75, 5.5, 18),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.35 })
    );
    nose.rotation.x = Math.PI;
    nose.position.y = -state.params.depthMm - 4.2;
    g.add(nose);
  }

  return g;
}

/**
 * Create the interactive 3D Heart Valves & TAVI Viewport.
 */
export function createTaviScene({ container }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090e17');

  const camera = new THREE.PerspectiveCamera(40, 1, 0.2, 320);
  camera.position.set(0, 10, 68);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 6, 0);
  controls.minDistance = 4;
  controls.maxDistance = 160;

  scene.add(new THREE.AmbientLight('#dbeafe', 0.58));
  scene.add(new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.72));
  const key = new THREE.DirectionalLight('#ffffff', 1.35);
  key.position.set(22, 36, 40);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#7dd3fc', 0.65);
  rim.position.set(-28, -14, -24);
  scene.add(rim);
  const headlamp = new THREE.PointLight('#fff7ed', 2.4, 90, 1.3);
  scene.add(headlamp);

  const root = new THREE.Group();
  scene.add(root);

  let currentState = null;
  let cameraMode = 'cutaway'; // 'cutaway' | 'inside-valve' | 'lvot-view' | 'all-valves'
  let showAllValves = true;
  let showConduction = true;
  let beatRunning = true;
  let animRefs = { nativePivots: [], taviPivots: [], avPivots: [], pvPivots: [] };
  let cyclePhase = 0;
  let rafId = 0;
  let destroyed = false;

  function resize() {
    const w = Math.max(120, container.clientWidth || 440);
    const h = Math.max(120, container.clientHeight || 430);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  resize();

  function applyCameraMode(mode) {
    if (mode === 'inside-valve') {
      // Directly inside ascending aorta looking axially DOWN into the beating TAVI prosthesis & coronary ostia!
      camera.fov = 58;
      camera.position.set(0, 32, 0.5);
      controls.target.set(0, 2, 0);
      controls.minDistance = 3;
    } else if (mode === 'lvot-view') {
      // Inside LVOT looking UPWARD at implantation depth, membranous septum, His/LBB & skirt apposition!
      camera.fov = 58;
      camera.position.set(0, -17, 1.2);
      controls.target.set(1.5, 2, 0.5);
      controls.minDistance = 3;
    } else if (mode === 'all-valves') {
      // Surgical base-of-heart view showing all 4 valves & Aortic-Mitral Curtain!
      camera.fov = 44;
      camera.position.set(-6, 62, 46);
      controls.target.set(-2, -4, -6);
      controls.minDistance = 12;
    } else {
      // Aortic Root Cutaway
      camera.fov = 40;
      camera.position.set(4, 12, 66);
      controls.target.set(0, 6, 0);
      controls.minDistance = 8;
    }
    camera.updateProjectionMatrix();
    controls.update();
  }

  function rebuild() {
    disposeGroup(root);
    animRefs = { nativePivots: [], taviPivots: [], avPivots: [], pvPivots: [] };
    if (!currentState) return;

    const cutOpen = cameraMode === 'cutaway' || cameraMode === 'all-valves';
    root.add(buildAorticRootShell(cutOpen));
    root.add(buildCoronaryOstia(currentState.params.lcaHeightMm, currentState.risks.coroLevel));

    if (showConduction) {
      root.add(buildConductionLandmark(currentState.params.memSeptumMm, currentState.risks.ppiLevel));
    }

    const nat = buildNativeLeaflets(currentState.morphology.id, currentState.devices.nativeCuspPinning);
    root.add(nat.group);
    animRefs.nativePivots = nat.pivots;

    const tavi = buildTaviProsthesis(currentState);
    root.add(tavi.group);
    animRefs.taviPivots = tavi.leafletPivots;

    root.add(buildProcedureHardware(currentState));

    if (showAllValves) {
      const others = buildOtherThreeValves();
      root.add(others.group);
      animRefs.avPivots = others.avPivots;
      animRefs.pvPivots = others.pvPivots;
    }
  }

  function setState(next) {
    currentState = next;
    rebuild();
  }

  function setCameraMode(mode) {
    const changedCut = (mode === 'cutaway' || mode === 'all-valves') !== (cameraMode === 'cutaway' || cameraMode === 'all-valves');
    cameraMode = mode;
    if (mode === 'all-valves') showAllValves = true;
    if (changedCut || mode === 'all-valves') rebuild();
    applyCameraMode(mode);
  }

  function setOptions({ allValves, conduction, beat } = {}) {
    let dirty = false;
    if (typeof allValves === 'boolean' && allValves !== showAllValves) {
      showAllValves = allValves;
      dirty = true;
    }
    if (typeof conduction === 'boolean' && conduction !== showConduction) {
      showConduction = conduction;
      dirty = true;
    }
    if (typeof beat === 'boolean') beatRunning = beat;
    if (dirty) rebuild();
  }

  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    controls.update();
    headlamp.position.copy(camera.position);
    headlamp.intensity = (cameraMode === 'inside-valve' || cameraMode === 'lvot-view') ? 3.5 : 1.0;

    if (beatRunning) {
      const rapid = currentState?.devices?.rapidPacing;
      cyclePhase = (cyclePhase + (rapid ? 0.085 : 0.018)) % 1;
    }
    // Systole = [0, 0.36], Diastole = [0.36, 1.0]
    const sysOpen = cyclePhase < 0.36 ? Math.sin((cyclePhase / 0.36) * Math.PI) : 0;
    const diaOpen = cyclePhase >= 0.40 ? Math.sin(((cyclePhase - 0.40) / 0.60) * Math.PI) : 0;
    const rapidDamp = currentState?.devices?.rapidPacing ? 0.35 : 1.0;

    // Native calcific leaflets: very stiff before TAVI (0.28 rad), pinned outward after TAVI!
    for (const item of animRefs.nativePivots) {
      const openAng = item.baseOpen > 0.2 ? item.baseOpen : sysOpen * 0.32 * rapidDamp;
      item.pivot.rotation.x = openAng;
    }
    // TAVI pericardial leaflets: crisp wide systolic opening (~1.22 rad)
    for (const pv of animRefs.taviPivots) {
      pv.rotation.x = sysOpen * 1.22 * rapidDamp;
    }
    // Pulmonary semilunar cusps open in systole
    for (const pv of animRefs.pvPivots) {
      pv.rotation.x = sysOpen * 1.15 * rapidDamp;
    }
    // Mitral & Tricuspid AV leaflets open downward into ventricles in diastole!
    for (const pv of animRefs.avPivots) {
      pv.rotation.x = -diaOpen * 1.05 * rapidDamp;
    }

    renderer.render(scene, camera);
  }
  animate();

  return {
    setState,
    setCameraMode,
    setOptions,
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      controls.dispose();
      disposeGroup(root);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    }
  };
}
