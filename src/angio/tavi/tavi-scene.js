// Heart Valves & TAVI 3D Engine (Three.js)
// Models: Aortic Root + 3 Sinuses of Valsalva + LCA/RCA ostia + LVOT + Membranous Septum & His/LBB tract +
// Calcific Native Valve (Tricuspid / Bicuspid Type 1 & 0) + BEV & SEV TAVI Stent Frames with beating leaflets +
// Optional 4-Valve Fibrous Skeleton Layer (Mitral + Aortic-Mitral Curtain, Tricuspid, Pulmonary) +
// Inside-Prosthesis (End View) and LVOT cameras!

import * as THREE from 'three';
import { createStudioLighting } from '../../heart-materials.js';
import { buildOtherThreeValves } from './tavi-adjacent-valves.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildAorticRootShell, buildNativeLeaflets } from './tavi-anatomy.js';
import { buildProcedureHardware, buildTaviProsthesis } from './tavi-device.js';
import {
  taviCraCauFromViewElevationDeg, taviLaoRaoFromViewAzimuthDeg, taviViewAzimuthDeg, taviViewElevationDeg
} from './tavi-fluoro.js';

function disposeGroup(group) {
  while (group.children.length) {
    const child = group.children.pop();
    child.traverse((obj) => {
      if (obj.isInstancedMesh) obj.dispose();
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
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
 * Create the interactive 3D Heart Valves & TAVI Viewport.
 */
export function createTaviScene({ container, onOrbitAngles } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090e17');

  const camera = new THREE.PerspectiveCamera(40, 1, 0.2, 320);
  camera.position.set(0, 10, 68);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.localClippingEnabled = true;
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

  const DEG = Math.PI / 180;
  // The cutaway camera shares the fluoroscopy detector geometry (tavi-fluoro.js): same root-local viewing
  // azimuth and the same elevation relative to the annular plane, so both panes show one projection.
  const viewPosition = (laoRaoDeg, craCauDeg, dist) => {
    const lao = Math.max(-75, Math.min(75, Number(laoRaoDeg) || 0));
    const az = taviViewAzimuthDeg(lao) * DEG;
    const el = Math.max(-35, Math.min(68, taviViewElevationDeg(lao, Number(craCauDeg) || 0))) * DEG;
    return new THREE.Vector3(dist * Math.cos(el) * Math.sin(az), dist * Math.sin(el), dist * Math.cos(el) * Math.cos(az));
  };
  // Cutaway: clip the near half of the root wall (coronary trunks stay) so the window always faces the viewer.
  const cutPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const cutNormal = new THREE.Vector3();
  let suppressEmit = false;
  let userDragging = false;
  let lastEmittedLao = null;
  let lastEmittedCra = null;

  controls.addEventListener('start', () => { userDragging = true; });
  controls.addEventListener('end', () => { userDragging = false; });
  controls.addEventListener('change', () => {
    if (suppressEmit || !onOrbitAngles || cameraMode !== 'cutaway') return;
    if (!userDragging) return;
    const dx = camera.position.x - controls.target.x;
    const dy = camera.position.y - controls.target.y;
    const dz = camera.position.z - controls.target.z;
    const horiz = Math.hypot(dx, dz);
    if (horiz < 1) return;
    const azDeg = Math.atan2(dx, dz) / DEG;
    const elDeg = Math.atan2(dy, horiz) / DEG;
    const laoRaoDeg = Math.max(-75, Math.min(75, Math.round(taviLaoRaoFromViewAzimuthDeg(azDeg))));
    const craCauDeg = Math.max(-45, Math.min(45, Math.round(taviCraCauFromViewElevationDeg(laoRaoDeg, elDeg))));
    if (laoRaoDeg !== lastEmittedLao || craCauDeg !== lastEmittedCra) {
      lastEmittedLao = laoRaoDeg;
      lastEmittedCra = craCauDeg;
      onOrbitAngles({ laoRaoDeg, craCauDeg });
    }
  });

  const lighting = createStudioLighting({ scene, camera, renderer });
  scene.environmentIntensity = 0.42;
  scene.add(camera);

  const root = new THREE.Group();
  scene.add(root);

  let currentState = null;
  let cameraMode = 'cutaway'; // 'cutaway' | 'inside-valve' | 'lvot-view' | 'all-valves'
  let showAllValves = true;
  let showConduction = true;
  let beatRunning = true;
  let animRefs = { nativeMovers: [], taviLeaflets: [], avLeaves: [], pvLeaves: [] };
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

  function setProjectionAngles(laoRaoDeg, craCauDeg) {
    if (cameraMode !== 'cutaway' || userDragging) return;
    const dx = camera.position.x - controls.target.x;
    const dy = camera.position.y - controls.target.y;
    const dz = camera.position.z - controls.target.z;
    const dist = Math.max(42, Math.min(130, Math.hypot(dx, dy, dz) || 96));
    suppressEmit = true;
    camera.position.copy(controls.target).add(viewPosition(laoRaoDeg, craCauDeg, dist));
    controls.update();
    lastEmittedLao = Math.round(laoRaoDeg);
    lastEmittedCra = Math.round(craCauDeg);
    suppressEmit = false;
  }

  function applyCameraMode(mode) {
    suppressEmit = true;
    if (mode === 'inside-valve') {
      // Directly inside ascending aorta looking axially DOWN into the beating aortic valve & coronary ostia!
      camera.fov = 56;
      camera.position.set(0, 38, 0.6);
      controls.target.set(0, 4, 0);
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
      camera.position.set(-4, 86, 20);
      controls.target.set(-2, -4, -6);
      controls.minDistance = 12;
    } else {
      // Aortic Root Cutaway (co-aligned with current LAO/RAO & CRA/CAU C-arm angles)
      camera.fov = 40;
      controls.target.set(0, 9, 0);
      controls.minDistance = 8;
      const lao = currentState?.params?.laoRaoDeg ?? 12;
      const cra = currentState?.params?.craCauDeg ?? -10;
      camera.position.copy(controls.target).add(viewPosition(lao, cra, 98));
    }
    camera.updateProjectionMatrix();
    controls.update();
    suppressEmit = false;
  }

  function rebuild() {
    disposeGroup(root);
    animRefs = { nativeMovers: [], taviLeaflets: [], avLeaves: [], pvLeaves: [] };
    if (!currentState) return;

    // All-valves keeps its fixed surgical window; the cutaway clips a view-facing window instead.
    const shell = buildAorticRootShell(cameraMode === 'all-valves', currentState.params.lcaHeightMm,
      currentState.risks.coroLevel, { yMax: cameraMode === 'all-valves' ? 15 : 46 });
    if (cameraMode === 'cutaway') {
      shell.traverse((obj) => {
        if (obj.material?.userData?.rootWall) obj.material.clippingPlanes = [cutPlane];
      });
    }
    root.add(shell);

    if (showConduction) {
      root.add(buildConductionLandmark(currentState.params.memSeptumMm, currentState.risks.ppiLevel));
    }

    const nat = buildNativeLeaflets(currentState.morphology.id, currentState.devices.nativeCuspPinning);
    root.add(nat.group);
    animRefs.nativeMovers = nat.movers;

    const tavi = buildTaviProsthesis(currentState);
    root.add(tavi.group);
    animRefs.taviLeaflets = tavi.leaflets;

    root.add(buildProcedureHardware(currentState));

    if (showAllValves) {
      const others = buildOtherThreeValves();
      root.add(others.group);
      animRefs.avLeaves = others.avLeaves;
      animRefs.pvLeaves = others.pvLeaves;
    }
  }

  function setState(next) {
    const previous = currentState;
    currentState = next;
    // A C-arm sweep changes only the detector projection.
    if (previous && previous.stepIndex === next.stepIndex &&
        previous.platform.id === next.platform.id && previous.morphology.id === next.morphology.id &&
        ['depthMm', 'memSeptumMm', 'lcaHeightMm', 'commissuralAligned'].every(
          field => previous.params[field] === next.params[field])) return;
    rebuild();
  }

  function setCameraMode(mode) {
    const interior = view => view === 'lvot-view' || view === 'inside-valve';
    const shellChanged = mode !== cameraMode && !(interior(mode) && interior(cameraMode));
    cameraMode = mode;
    if (mode === 'all-valves') showAllValves = true;
    if (shellChanged || mode === 'all-valves') rebuild();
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
    cutNormal.subVectors(controls.target, camera.position).setY(0);
    if (cutNormal.lengthSq() > 1e-6) cutPlane.setFromNormalAndCoplanarPoint(cutNormal.normalize(), controls.target);

    if (beatRunning) {
      const rapid = currentState?.devices?.rapidPacing;
      cyclePhase = (cyclePhase + (rapid ? 0.085 : 0.018)) % 1;
    }
    // Systole = [0, 0.36], Diastole = [0.36, 1.0]
    const sysOpen = cyclePhase < 0.36 ? Math.sin((cyclePhase / 0.36) * Math.PI) : 0;
    const diaOpen = cyclePhase >= 0.40 ? Math.sin(((cyclePhase - 0.40) / 0.60) * Math.PI) : 0;
    const rapidDamp = currentState?.devices?.rapidPacing ? 0.35 : 1.0;

    for (const move of animRefs.nativeMovers) move(sysOpen, rapidDamp);
    for (const leaflet of animRefs.taviLeaflets) {
      leaflet.setOpening(sysOpen * rapidDamp);
    }
    // Pulmonary semilunar cusps open in systole
    for (const pv of animRefs.pvLeaves) {
      pv.morphTargetInfluences[0] = sysOpen * rapidDamp;
    }
    // Mitral & Tricuspid AV leaflets open downward into ventricles in diastole!
    for (const pv of animRefs.avLeaves) {
      pv.morphTargetInfluences[0] = diaOpen * rapidDamp;
    }

    renderer.render(scene, camera);
  }
  applyCameraMode(cameraMode);
  animate();

  return {
    setState,
    setCameraMode,
    setProjectionAngles,
    setOptions,
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      controls.dispose();
      disposeGroup(root);
      lighting.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    }
  };
}
