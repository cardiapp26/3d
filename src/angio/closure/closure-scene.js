// Vascular Closure Devices · Medical-Grade Dual Three.js 3D Engines:
// 1) createClosureGroinScene: Layered organic-tissue groin cutaway (epidermis, dermis, lobulated adipose,
//    thick-walled CFA with adventitia/intima/media cut edges + SFA/Profunda bifurcation), true 360°
//    intraluminal End View, Figure-of-8 overhead drape view, all 5 devices + 18 fault states & 3D callouts.
// 2) createClosureHandsScene: Ergonomic lathe-contoured ProGlide, Angio-Seal, MANTA & Figure-of-8 handpieces
//    under RoomEnvironment IBL with floating 3D control callouts and animated yellow motion cues.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildErgonomicLatheX,
  buildThickCutawayTube,
  createAngioTissue,
  createLabelOverlay,
  createMetalMat,
  createPolymerMat,
  createStudioLighting,
  disposeThreeGroup,
  make3dCallout
} from '../angio-pbr.js';

const HI_COLOR = '#fbbf24';

function matOrHi(baseFactory, highlighted) {
  if (highlighted) {
    return createPolymerMat(HI_COLOR, { roughness: 0.25, clearcoat: 0.7, emissive: '#b45309', emissiveIntensity: 0.5 });
  }
  return baseFactory();
}

function addTube(parent, pts, r, mat, segs = 32) {
  if (pts.length < 2) return null;
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, r, 12, false), mat);
  parent.add(mesh);
  return mesh;
}

/**
 * Build layered anatomical groin cutaway: epidermis, dermis, organic subcutaneous fat + fascia,
 * and thick-walled Common Femoral Artery (adventitia + wet intima + cut media) + bifurcation.
 */
function buildGroinAnatomy({ cutOpen, isFig8 }) {
  const g = new THREE.Group();

  if (isFig8) {
    const drape = new THREE.Mesh(
      new THREE.BoxGeometry(52, 1.4, 38),
      createPolymerMat('#1e40af', { roughness: 0.88, clearcoat: 0.05 })
    );
    drape.position.set(0, 22, 0);
    g.add(drape);

    const skinWin = new THREE.Mesh(
      new THREE.CylinderGeometry(13.8, 13.8, 1.6, 44),
      createAngioTissue('#d9aa8a', 'valve', { scale: 0.35, bump: 0.08, colorVar: 0.16, opacity: 0.74 })
    );
    skinWin.position.set(0, 22.15, 0);
    g.add(skinWin);

    const fatBed = new THREE.Mesh(
      new THREE.CylinderGeometry(13.2, 13.2, 8.6, 36),
      createAngioTissue('#e4bd63', 'valve', { scale: 0.4, bump: 0.14, colorVar: 0.22, opacity: 0.36 })
    );
    fatBed.position.set(0, 17.0, 0);
    g.add(fatBed);

    const veinMat = createAngioTissue('#2e5c9a', 'vein', { scale: 0.3, bump: 0.10, opacity: 0.72 });
    const artMat = createAngioTissue('#b83b49', 'artery', { scale: 0.3, bump: 0.10, opacity: 0.72 });

    const vein = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 42, 28), veinMat);
    vein.rotation.z = Math.PI / 2;
    vein.position.set(0, 7.5, -2.2);
    g.add(vein);

    const artery = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 42, 28), artMat);
    artery.rotation.z = Math.PI / 2;
    artery.position.set(0, 7.5, 6.2);
    g.add(artery);

    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 1.75, 22),
      createAngioTissue('#6e1920', 'artery', { scale: 0.6, bump: 0.12 })
    );
    hole.position.set(0, 22.2, -1.8);
    g.add(hole);

    g.add(make3dCallout('Femoral Vein (Medial)', [-12, 9.5, -2.2], '#60a5fa'));
    g.add(make3dCallout('Femoral Artery (Lateral)', [-12, 9.5, 6.2], '#fb7185'));
    return g;
  }

  // Organic layered groin tissue block behind z <= 0
  if (cutOpen) {
    const epiMat = createAngioTissue('#d8a787', 'valve', { scale: 0.28, bump: 0.08, colorVar: 0.14, roughness: 0.68, clearcoat: 0.08 });
    const dermisMat = createAngioTissue('#d99b88', 'artery', { scale: 0.34, bump: 0.10, colorVar: 0.18, roughness: 0.56, clearcoat: 0.15 });
    const fatMat = createAngioTissue('#e2ba5f', 'valve', { scale: 0.26, bump: 0.18, colorVar: 0.28, roughness: 0.52, clearcoat: 0.22 });
    const fasciaMat = createAngioTissue('#eadbc4', 'valve', { scale: 0.4, bump: 0.06, colorVar: 0.12, roughness: 0.45, clearcoat: 0.3 });

    const epi = new THREE.Mesh(new THREE.BoxGeometry(48, 1.1, 16), epiMat);
    epi.position.set(-2, 23.2, -8.3);
    g.add(epi);

    const dermis = new THREE.Mesh(new THREE.BoxGeometry(48, 1.4, 15.9), dermisMat);
    dermis.position.set(-2, 21.95, -8.3);
    g.add(dermis);

    const fat = new THREE.Mesh(new THREE.BoxGeometry(48, 16.6, 15.6), fatMat);
    fat.position.set(-2, 12.95, -8.3);
    g.add(fat);

    // Subtle Scarpa's fascia fibrous sheet & vessel sheath
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(48, 0.35, 15.7), fasciaMat);
    fascia.position.set(-2, 13.8, -8.25);
    g.add(fascia);

    // Recessed darker 45° puncture tract groove along cut face
    const tractGroove = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 27, 16),
      createAngioTissue('#9a5f3b', 'artery', { scale: 0.45, bump: 0.14, roughness: 0.6 })
    );
    tractGroove.position.set(-9.5, 13.1, -0.55);
    tractGroove.rotation.z = Math.PI / 4;
    g.add(tractGroove);
  }

  // Solid Thick-Walled Common Femoral Artery (7 mm lumen, 1 mm wall)
  const outerMat = createAngioTissue('#c85a66', 'artery', { scale: 0.28, bump: 0.13, colorVar: 0.22 });
  const innerMat = createAngioTissue('#7e2130', 'artery', { scale: 0.36, bump: 0.11, colorVar: 0.18, roughness: 0.28, clearcoat: 0.72 });
  const cutMat = createAngioTissue('#e2999e', 'artery', { scale: 0.42, bump: 0.08, colorVar: 0.14, roughness: 0.46, clearcoat: 0.22 });

  const cfaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-23, 0, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(23, 0, 0)
  ]);

  g.add(buildThickCutawayTube(cfaCurve, 3.5, 1.0, {
    rings: 56,
    segs: 36,
    cutOpen,
    thetaStart: Math.PI * 0.64,
    thetaEnd: Math.PI * 2.36,
    outerMat,
    innerMat,
    cutMat,
    skipQuadFn: (mx, my, mz) => my > 2.2 && Math.hypot(mx, mz) < 1.55
  }));

  // Distal Profunda Femoris takeoff (showing safe CFA landing zone above bifurcation)
  const profCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(14, -1.2, -0.5),
    new THREE.Vector3(18.5, -4.6, -2.2),
    new THREE.Vector3(23.5, -8.5, -4.0)
  ]);
  g.add(buildThickCutawayTube(profCurve, (u) => 2.4 - u * 0.35, 0.75, {
    rings: 20, segs: 20, cutOpen: false, outerMat, innerMat, cutMat
  }));

  if (cutOpen) {
    g.add(make3dCallout('Common Femoral Artery (7 mm)', [-12, -6.5, 0.5], '#fb7185'));
    g.add(make3dCallout('Bifurcation (SFA / Profunda)', [18, -9.8, -2.0], '#94a3b8'));
    g.add(make3dCallout('Skin & 30 mm Tract (45°)', [-17.5, 24.8, -1.5], '#fbbf24'));
  }

  return g;
}

/**
 * Create the 3D Inside-the-Groin Viewport (Cutaway, Intraluminal End View, or Overhead Figure-of-8).
 */
export function createClosureGroinScene({ container }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090e17');

  const camera = new THREE.PerspectiveCamera(38, 1, 0.2, 260);
  camera.position.set(-2, 14, 46);
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  const labels = createLabelOverlay(container);
  const lighting = createStudioLighting({ scene, camera, renderer });
  lighting.setDark(true);

  const headlamp = new THREE.PointLight('#fff4e8', 2.4, 52, 1.3);
  scene.add(headlamp);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(-2, 8.5, 0);
  controls.minDistance = 2.5;
  controls.maxDistance = 110;

  const root = new THREE.Group();
  const bleedGroup = new THREE.Group();
  scene.add(root);
  scene.add(bleedGroup);

  let currentState = null;
  let cameraMode = 'cutaway';
  let highlightId = null;
  let bleedDrops = [];
  let rafId = 0;
  let destroyed = false;

  function resize() {
    const w = Math.max(120, container.clientWidth || 440);
    const h = Math.max(120, container.clientHeight || 410);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    labels.resize(w, h);
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  resize();

  function applyCameraMode(mode) {
    if (mode === 'intraluminal') {
      camera.fov = 60;
      camera.position.set(-14.5, -0.2, 0.25);
      controls.target.set(0.5, 2.2, 0);
      controls.minDistance = 1.5;
    } else if (mode === 'top') {
      camera.fov = 38;
      camera.position.set(0, 50, 16);
      controls.target.set(0, 21, 0);
      controls.minDistance = 8;
    } else {
      camera.fov = 38;
      camera.position.set(-2, 14, 46);
      controls.target.set(-2, 8.5, 0);
      controls.minDistance = 6;
    }
    camera.updateProjectionMatrix();
    controls.update();
  }

  function rebuild() {
    disposeThreeGroup(root);
    disposeThreeGroup(bleedGroup);
    bleedDrops = [];
    if (!currentState) return;

    const st = currentState;
    const isFig8 = st.deviceId === 'fig8';
    const cutOpen = cameraMode !== 'intraluminal';
    root.add(buildGroinAnatomy({ cutOpen, isFig8 }));

    const hi = (id) => highlightId === id;
    const rad = (st.angleDeg * Math.PI) / 180;
    const tractDir = new THREE.Vector3(-Math.cos(rad), Math.sin(rad), 0).normalize();
    const arteriotomy = new THREE.Vector3(0, 3.6, 0);
    const skinEntry = arteriotomy.clone().addScaledVector(tractDir, 26);

    // --- FIGURE-OF-8 ---
    if (isFig8) {
      const fault = st.mistake?.id;
      const biteY = fault === 'biteDeep' ? 7.2 : (fault === 'biteShallow' ? 22.8 : 16.5);
      const silkMat = matOrHi(() => createPolymerMat('#111827', { roughness: 0.45, clearcoat: 0.25 }), hi('silk'));
      const parkedMat = matOrHi(() => createPolymerMat('#0ea5e9', { roughness: 0.3, clearcoat: 0.6 }), hi('precloseParked'));

      addTube(root, [new THREE.Vector3(0, 22.2, -1.8), new THREE.Vector3(5, 23.2, -5), new THREE.Vector3(10, 22.9, -7)], 0.18, parkedMat);
      addTube(root, [new THREE.Vector3(0, 22.2, -1.8), new THREE.Vector3(5, 23.2, 2.5), new THREE.Vector3(10, 22.9, 5)], 0.18, parkedMat);

      if (st.oozeLevel > 0.2) {
        const ooze = new THREE.Mesh(
          new THREE.CylinderGeometry(2.8 * st.oozeLevel, 2.8 * st.oozeLevel, 0.28, 28),
          matOrHi(() => createPolymerMat('#991b1b', { roughness: 0.12, clearcoat: 0.95, opacity: 0.85 }), hi('ooze'))
        );
        ooze.position.set(0, 22.95, -1.8);
        root.add(ooze);
      }

      if (st.caudalBite) addTube(root, [new THREE.Vector3(-5.2, 23.0, -6.2), new THREE.Vector3(-5.2, biteY, -1.8), new THREE.Vector3(-5.2, 23.0, 2.8)], 0.24, silkMat);
      if (st.acrossBite) addTube(root, [new THREE.Vector3(-5.2, 23.15, 2.8), new THREE.Vector3(0, 23.35, -1.8), new THREE.Vector3(5.2, 23.15, -6.2)], 0.24, silkMat);
      if (st.cranialBite) addTube(root, [new THREE.Vector3(5.2, 23.0, -6.2), new THREE.Vector3(5.2, biteY, -1.8), new THREE.Vector3(5.2, 23.0, 2.8)], 0.24, silkMat);

      if (!st.strandsTrimmed) {
        const needle = new THREE.Mesh(
          new THREE.TorusGeometry(3.2, 0.16, 12, 32, Math.PI * 0.95),
          matOrHi(() => createMetalMat('#f1f5f9', { roughness: 0.14 }), hi('needle'))
        );
        needle.position.set(st.cranialBite ? 5.2 : -5.2, 23.8, 3.6);
        needle.rotation.y = Math.PI / 2;
        root.add(needle);
      }
      if (st.knotFormed) {
        const knotY = 23.4 + (1 - st.knotCinched) * 5.2;
        const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.95, 0.26, 48, 10, 2, 3), silkMat);
        knot.position.set(0, knotY, -1.8);
        root.add(knot);
      }
      return;
    }

    // --- 0.038" GUIDEWIRE ---
    if (st.wireVisible) {
      addTube(root, [
        skinEntry.clone().addScaledVector(tractDir, 6),
        arteriotomy.clone().add(new THREE.Vector3(-1, 0.5, 0)),
        new THREE.Vector3(4, -0.4, 0),
        new THREE.Vector3(19, -0.3, 0)
      ], 0.19, createMetalMat('#cbd5e1', { roughness: 0.16 }));
    }

    // --- PROGLIDE & PRE-CLOSE ---
    if (st.deviceId === 'proglide' || st.deviceId === 'preclose') {
      const fault = st.mistake?.id;
      const rotRad = (st.rotateDeg * Math.PI) / 180;

      if (st.deviceInserted > 0.05) {
        const shaftGroup = new THREE.Group();
        const pullShift = (1 - st.deviceInserted) * 14 + st.pulledToWall * 1.1;
        const tipPos = arteriotomy.clone().addScaledVector(tractDir, pullShift - 3.2);
        shaftGroup.position.copy(tipPos);
        shaftGroup.rotation.z = +(Math.PI / 2 - rad);
        shaftGroup.rotation.y = rotRad;

        // Tapered 8F ProGlide catheter sheath with chamfered needle barrel
        const shaftGeo = new THREE.LatheGeometry([
          new THREE.Vector2(0.01, 0),
          new THREE.Vector2(0.62, 0.9),
          new THREE.Vector2(1.08, 2.2),
          new THREE.Vector2(1.14, 30)
        ], 28);
        shaftGroup.add(new THREE.Mesh(shaftGeo, createPolymerMat('#334155', { roughness: 0.28, clearcoat: 0.65 })));

        // Sculpted beveled Intravascular Foot inside 7 mm CFA lumen
        const footPivot = new THREE.Group();
        footPivot.position.y = 1.6;
        const footShape = new THREE.Shape();
        footShape.moveTo(-4.1, -0.32);
        footShape.quadraticCurveTo(0, -0.45, 4.1, -0.32);
        footShape.quadraticCurveTo(4.4, 0, 4.1, 0.32);
        footShape.quadraticCurveTo(0, 0.42, -4.1, 0.32);
        footShape.quadraticCurveTo(-4.4, 0, -4.1, -0.32);
        const footGeo = new THREE.ExtrudeGeometry(footShape, { depth: 1.25, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 3 });
        footGeo.translate(0, 0, -0.62);
        const footMesh = new THREE.Mesh(
          footGeo,
          matOrHi(() => createMetalMat('#e2e8f0', { roughness: 0.22 }), hi('foot'))
        );
        const footTilt = st.footOpen ? -(Math.PI / 2 - rad) + (fault === 'angle30' ? 0.34 : 0) : 0;
        footMesh.rotation.z = footTilt;
        footMesh.scale.x = 0.24 + 0.76 * st.footOpen;
        footPivot.add(footMesh);

        // Two Gold Cuffs on foot ends
        if (st.footOpen > 0.5) {
          [-3.4, 3.4].forEach((cx) => {
            const cuff = new THREE.Mesh(
              new THREE.CylinderGeometry(0.42, 0.42, 0.95, 16),
              matOrHi(() => createMetalMat('#f59e0b', { roughness: 0.18 }), hi('cuffs'))
            );
            cuff.position.set(cx * Math.cos(footTilt), cx * Math.sin(footTilt) + 0.35, 0);
            footPivot.add(cuff);
          });
        }
        shaftGroup.add(footPivot);

        // Two surgical stainless needles piercing anterior arterial wall into cuffs
        if (st.plungerFired > 0.1 || st.plungerPulled > 0.1) {
          const needleMat = matOrHi(
            () => (fault ? createPolymerMat('#f43f5e', { emissive: '#9f1239', emissiveIntensity: 0.45 }) : createMetalMat('#38bdf8', { roughness: 0.16 })),
            hi('cuffs')
          );
          [-2.2, 2.2].forEach((nx, nIdx) => {
            const missShift = (fault === 'angle30' && nIdx === 0) ? -1.8 : ((fault === 'twist' && nIdx === 1) ? 1.6 : 0);
            const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.08, 10.5, 12), needleMat);
            needle.position.set(nx + missShift, st.plungerFired ? 6.0 : 11.8, fault === 'twist' ? 1.2 : 0);
            shaftGroup.add(needle);
          });
        }
        root.add(shaftGroup);
      }

      if (st.largeSheathIn) {
        const sheath = new THREE.Mesh(
          new THREE.CylinderGeometry(2.6, 2.5, 30, 32),
          matOrHi(() => createPolymerMat('#0284c7', { roughness: 0.22, clearcoat: 0.8, opacity: 0.78 }), hi('largeSheath'))
        );
        sheath.position.copy(arteriotomy.clone().addScaledVector(tractDir, 11));
        sheath.rotation.z = +(Math.PI / 2 - rad);
        root.add(sheath);
      }

      const showStrands = st.sutureLoopVisible || st.stitch1Parked || st.stitch2Parked;
      if (showStrands) {
        const blueMat = matOrHi(() => createPolymerMat('#2563eb', { roughness: 0.3, clearcoat: 0.55 }), hi('blueStrand'));
        const whiteMat = matOrHi(() => createPolymerMat('#f8fafc', { roughness: 0.3, clearcoat: 0.55 }), hi('whiteStrand'));
        const knotMat = matOrHi(() => createPolymerMat(st.mistake ? '#f43f5e' : '#38bdf8', { roughness: 0.25, clearcoat: 0.65 }), hi('knot'));

        const loops = st.deviceId === 'preclose' && st.stitch2Parked ? [-0.45, 0.45] : [0];
        loops.forEach((zOff, lIdx) => {
          addTube(root, [
            new THREE.Vector3(-2.6, 3.3, zOff),
            new THREE.Vector3(0, 2.9, zOff),
            new THREE.Vector3(2.6, 3.3, zOff),
            new THREE.Vector3(0, 4.3, zOff)
          ], 0.16, blueMat, 18);

          const seated = st.deviceId === 'preclose'
            ? (lIdx === 0 ? st.knot1Seated : st.knot2Seated)
            : st.knotSeated;
          const knotPos = arteriotomy.clone().addScaledVector(tractDir, (1 - seated) * 16 + 0.8);
          knotPos.z += zOff;

          const knotMesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.45, 0.16, 32, 8), knotMat);
          knotMesh.position.copy(knotPos);
          root.add(knotMesh);

          if (!st.strandsTrimmed) {
            addTube(root, [knotPos, skinEntry.clone().add(new THREE.Vector3(0, 4, zOff - 1.2))], 0.15, blueMat, 14);
            addTube(root, [knotPos, skinEntry.clone().add(new THREE.Vector3(-1.5, 2.2, zOff + 1.2))], 0.14, whiteMat, 14);
          }
        });
      }

      if (st.trimmerVisible) {
        const trimPos = arteriotomy.clone().addScaledVector(tractDir, 13);
        const trimmer = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.35, 22, 18),
          matOrHi(() => createMetalMat('#cbd5e1', { roughness: 0.2 }), hi('trimmer'))
        );
        trimmer.position.copy(trimPos);
        trimmer.rotation.z = +(Math.PI / 2 - rad);
        root.add(trimmer);
      }
    }

    // --- ANGIO-SEAL VIP & MANTA ---
    if (st.deviceId === 'angioseal' || st.deviceId === 'manta') {
      const isManta = st.deviceId === 'manta';
      const fault = st.mistake?.id;

      if (st.sheathDepth > 0.05) {
        const depthOffset = (1 - st.sheathDepth) * 14;
        const sheathR = isManta ? 2.45 : 1.35;
        const sheath = new THREE.Mesh(
          new THREE.CylinderGeometry(sheathR, sheathR * 0.94, 28, 28),
          createPolymerMat(isManta ? '#0284c7' : '#475569', { roughness: 0.24, clearcoat: 0.72, opacity: 0.8 })
        );
        sheath.position.copy(arteriotomy.clone().addScaledVector(tractDir, 10 + depthOffset));
        sheath.rotation.z = +(Math.PI / 2 - rad);
        root.add(sheath);
      }

      if (st.anchorDeployed > 0.1) {
        const aShape = new THREE.Shape();
        const hw = isManta ? 5.6 : 4.8;
        aShape.moveTo(-hw, -0.35);
        aShape.quadraticCurveTo(0, -0.55, hw, -0.35);
        aShape.quadraticCurveTo(hw + 0.4, 0, hw, 0.35);
        aShape.quadraticCurveTo(0, 0.50, -hw, 0.35);
        aShape.quadraticCurveTo(-hw - 0.4, 0, -hw, -0.35);
        const aGeo = new THREE.ExtrudeGeometry(aShape, { depth: isManta ? 2.2 : 1.5, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.14, bevelSegments: 3 });
        aGeo.translate(0, 0, isManta ? -1.1 : -0.75);
        const anchor = new THREE.Mesh(
          aGeo,
          matOrHi(
            () => createPolymerMat(fault ? '#f43f5e' : (isManta ? '#38bdf8' : '#f5ebd6'), { roughness: 0.28, clearcoat: 0.55 }),
            hi(isManta ? 'toggle' : 'anchor')
          )
        );
        let ay = st.anchorAgainstWall > 0.5 ? 2.75 : 0.2;
        if (fault === 'sheathSlide' || fault === 'mantaShallow') ay = 7.8;
        if (fault === 'forcePosterior') ay = -2.8;
        if (fault === 'tampNoTension') ay = -1.6;
        anchor.position.set(0, ay, 0);
        if (fault === 'fastCap') anchor.rotation.z = 0.72;
        root.add(anchor);
      }

      if (st.collagenDeployed > 0.1) {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(isManta ? 3.1 : 2.25, isManta ? 3.35 : 2.45, isManta ? 5.0 : 4.0, 28),
          matOrHi(
            () => createAngioTissue(fault === 'tampNoTension' ? '#e11d48' : '#e6a23c', 'valve', { scale: 0.55, bump: 0.22, colorVar: 0.24, roughness: 0.78 }),
            hi('collagen')
          )
        );
        const colDist = fault === 'tampNoTension' ? -3.2 : (st.tamperDepth > 0.5 ? 2.4 : 5.8);
        col.position.copy(arteriotomy.clone().addScaledVector(tractDir, colDist));
        col.rotation.z = +(Math.PI / 2 - rad);
        root.add(col);
      }

      if (isManta && st.steelLockSeated > 0.1) {
        const lockDist = 5.2 + (1 - st.steelLockSeated) * 8.5;
        const lockMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.15, 1.4, 24),
          matOrHi(() => createMetalMat('#f1f5f9', { roughness: 0.14 }), hi('steelLock'))
        );
        lockMesh.position.copy(arteriotomy.clone().addScaledVector(tractDir, lockDist));
        lockMesh.rotation.z = +(Math.PI / 2 - rad);
        root.add(lockMesh);
      }

      if (st.tamperDepth > 0.1) {
        const tDist = 14 - Math.min(1.2, st.tamperDepth) * 6.5;
        const tamper = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 18, 22),
          matOrHi(() => createPolymerMat(isManta ? '#0284c7' : '#059669', { roughness: 0.24, clearcoat: 0.72 }), hi('tamper'))
        );
        tamper.position.copy(arteriotomy.clone().addScaledVector(tractDir, tDist));
        tamper.rotation.z = +(Math.PI / 2 - rad);
        root.add(tamper);
      }

      if (st.anchorDeployed > 0.1 && !st.strandsTrimmed) {
        addTube(root, [new THREE.Vector3(0, 2.7, 0), skinEntry.clone().addScaledVector(tractDir, 4)], 0.16, matOrHi(() => createPolymerMat('#f8fafc', { roughness: 0.3 }), hi('suture')));
      }
    }

    // Animated Pulsatile Bleed-Back Drops
    if (st.bleedBack === 'brisk' || st.bleedBack === 'drip') {
      const count = st.bleedBack === 'brisk' ? 7 : 3;
      const dropMat = createPolymerMat('#dc2626', { roughness: 0.1, clearcoat: 0.95, emissive: '#7f1d1d', emissiveIntensity: 0.35 });
      for (let i = 0; i < count; i++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), dropMat);
        bleedGroup.add(drop);
        bleedDrops.push({
          mesh: drop,
          origin: skinEntry.clone().add(new THREE.Vector3(-2.5, 2.5, 0.5)),
          phase: i / count,
          speed: st.bleedBack === 'brisk' ? 0.032 : 0.014
        });
      }
    }
  }

  function setState(next) {
    const prevDev = currentState?.deviceId;
    currentState = next;
    if (next.deviceId === 'fig8' && cameraMode !== 'top') {
      cameraMode = 'top';
      applyCameraMode('top');
    } else if (prevDev === 'fig8' && next.deviceId !== 'fig8' && cameraMode === 'top') {
      cameraMode = 'cutaway';
      applyCameraMode('cutaway');
    }
    rebuild();
  }

  function setCameraMode(mode) {
    cameraMode = mode;
    rebuild();
    applyCameraMode(mode);
  }

  function setHighlight(partId) {
    highlightId = highlightId === partId ? null : partId;
    rebuild();
    return highlightId;
  }

  function zoom(factor) {
    const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }

  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    controls.update();
    headlamp.position.copy(camera.position);
    headlamp.intensity = cameraMode === 'intraluminal' ? 3.8 : 0.9;

    for (const d of bleedDrops) {
      d.phase = (d.phase + d.speed) % 1;
      const u = d.phase;
      d.mesh.position.set(d.origin.x - u * 5.5, d.origin.y + u * 3.2 - u * u * 6.5, d.origin.z);
    }
    renderer.render(scene, camera);
    labels.render(scene, camera);
  }
  animate();

  return {
    setState,
    setCameraMode,
    setHighlight,
    zoom,
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      controls.dispose();
      disposeThreeGroup(root);
      disposeThreeGroup(bleedGroup);
      lighting.dispose();
      labels.destroy();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    }
  };
}

/**
 * Create the Ergonomic Medical-Grade 3D Device-in-Hands Viewport.
 */
export function createClosureHandsScene({ container }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a101d');

  const camera = new THREE.PerspectiveCamera(34, 1, 0.2, 160);
  camera.position.set(0.8, 4.6, 15.8);
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.appendChild(renderer.domElement);

  const labels = createLabelOverlay(container);
  const lighting = createStudioLighting({ scene, camera, renderer });
  lighting.setDark(true);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0.4, 0, 0);
  controls.minDistance = 6;
  controls.maxDistance = 32;

  const root = new THREE.Group();
  scene.add(root);

  let currentState = null;
  let cueMesh = null;
  let cueBase = new THREE.Vector3();
  let tPhase = 0;
  let rafId = 0;
  let destroyed = false;

  function resize() {
    const w = Math.max(120, container.clientWidth || 380);
    const h = Math.max(120, container.clientHeight || 410);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    labels.resize(w, h);
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  resize();

  function addCueArrow(x, y, dirX = 1) {
    const mat = createPolymerMat('#facc15', { roughness: 0.22, clearcoat: 0.7, emissive: '#ca8a04', emissiveIntensity: 0.5 });
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.45, 16), mat);
    shaft.rotation.z = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.58, 20), mat);
    head.rotation.z = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
    head.position.x = dirX * 0.92;
    g.add(shaft, head);
    g.position.set(x, y, 0);
    root.add(g);
    cueMesh = g;
    cueBase.set(x, y, 0);
  }

  function rebuild() {
    disposeThreeGroup(root);
    cueMesh = null;
    if (!currentState) return;
    const st = currentState;

    const whiteMat = createPolymerMat('#eef2f6', { roughness: 0.22, clearcoat: 0.78 });
    const darkMat = createPolymerMat('#1e293b', { roughness: 0.58, clearcoat: 0.2 });
    const blueMat = createPolymerMat('#0284c7', { roughness: 0.25, clearcoat: 0.74 });
    const greenMat = createPolymerMat('#059669', { roughness: 0.25, clearcoat: 0.74 });
    const redMat = createPolymerMat('#dc2626', { roughness: 0.25, clearcoat: 0.74 });
    const steelMat = createMetalMat('#cbd5e1', { roughness: 0.18 });

    if (st.deviceId === 'proglide' || st.deviceId === 'preclose') {
      const hGroup = new THREE.Group();
      hGroup.rotation.x = (st.rotateDeg * Math.PI) / 180;

      // Tapered 8F shaft + strain-relief cone
      hGroup.add(new THREE.Mesh(
        buildErgonomicLatheX([[-8.2, 0.16], [-4.5, 0.18], [-3.8, 0.42], [-3.4, 0.58]], 28),
        darkMat
      ));

      // Ergonomic sculpted ProGlide barrel with contoured palm waist & flanged rear collar
      hGroup.add(new THREE.Mesh(
        buildErgonomicLatheX([
          [-3.4, 0.58], [-2.8, 0.68], [-1.0, 0.62], [1.4, 0.64], [2.5, 0.74], [3.1, 0.76], [3.3, 0.52]
        ], 40),
        whiteMat
      ));

      // Beveled Lever 1 / 4
      const leverPivot = new THREE.Group();
      leverPivot.position.set(-1.6, 0.56, 0);
      leverPivot.rotation.z = st.footOpen ? 0.92 : 0.08;
      const levShape = new THREE.Shape();
      levShape.moveTo(0, -0.14);
      levShape.lineTo(2.35, -0.10);
      levShape.quadraticCurveTo(2.65, 0.08, 2.35, 0.26);
      levShape.lineTo(0, 0.18);
      levShape.closePath();
      const levGeo = new THREE.ExtrudeGeometry(levShape, { depth: 0.48, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3 });
      levGeo.translate(0, 0, -0.24);
      leverPivot.add(new THREE.Mesh(levGeo, blueMat));
      hGroup.add(leverPivot);

      // Plunger 2 / 3 (contoured stainless shaft + ergonomic flanged thumb cap)
      const plungerX = st.plungerFired ? 3.55 : (st.plungerPulled ? 6.35 : 4.85);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.4, 20), steelMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.x = plungerX - 1.15;
      const cap = new THREE.Mesh(
        buildErgonomicLatheX([[-0.35, 0.42], [-0.15, 0.78], [0.22, 0.80], [0.35, 0.66]], 32),
        blueMat
      );
      cap.position.x = plungerX + 0.45;
      hGroup.add(rod, cap);

      // Marker lumen side-port (glows red on brisk bleed-back!)
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 1.15, 16), st.bleedBack === 'brisk' ? redMat : darkMat);
      port.position.set(-2.35, -0.88, 0);
      hGroup.add(port);

      if (st.trimmerVisible) {
        const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 5.2, 18), steelMat);
        trim.rotation.z = Math.PI / 2;
        trim.position.set(0.5, -2.35, 0);
        const trig = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.62, 0.34), redMat);
        trig.position.set(1.85, -1.8, 0);
        hGroup.add(trim, trig);
      }

      root.add(hGroup);
      root.add(make3dCallout('Lever 1 / 4', [-0.4, 1.9, 0], '#38bdf8'));
      root.add(make3dCallout('Plunger 2 / 3', [plungerX + 0.4, -1.35, 0], '#38bdf8'));
      root.add(make3dCallout('Marker Port', [-2.35, -1.8, 0], st.bleedBack === 'brisk' ? '#f43f5e' : '#94a3b8'));

      if (st.cue === 'lever-up' || st.cue === 'lever-down') addCueArrow(-0.4, 2.55, st.cue === 'lever-up' ? -1 : 1);
      else if (st.cue === 'plunger-in' || st.cue === 'plunger-out') addCueArrow(4.5, 2.1, st.cue === 'plunger-in' ? -1 : 1);
      else if (st.cue === 'advance' || st.cue === 'push-trimmer') addCueArrow(-2.2, 2.2, -1);
      else if (st.cue === 'pull-back' || st.cue === 'pull-white') addCueArrow(1.6, 2.2, 1);
      return;
    }

    if (st.deviceId === 'angioseal') {
      root.add(new THREE.Mesh(
        buildErgonomicLatheX([[-6.6, 0.26], [-2.5, 0.34], [-0.4, 0.44], [0.2, 0.60], [0.6, 0.56]], 32),
        darkMat
      ));
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.72, 28), createPolymerMat('#f59e0b'));
      band.rotation.z = Math.PI / 2;
      band.position.x = 0.45;
      root.add(band);

      const capX = st.anchorAgainstWall ? 3.2 : (st.anchorDeployed ? 1.85 : 2.8);
      const cap = new THREE.Mesh(
        buildErgonomicLatheX([[-1.7, 0.56], [-1.3, 0.68], [1.4, 0.66], [1.85, 0.46]], 36),
        whiteMat
      );
      cap.position.x = capX;
      root.add(cap);

      if (st.tamperDepth > 0.05) {
        const tamper = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.4, 20), greenMat);
        tamper.rotation.z = Math.PI / 2;
        tamper.position.set(-0.6 - st.tamperDepth * 2.2, -1.65, 0);
        root.add(tamper);
        root.add(make3dCallout('Tamper Tube', [-2.2, -2.3, 0], '#34d399'));
      }
      root.add(make3dCallout('Insertion Sheath', [-3.4, -1.2, 0], '#94a3b8'));
      root.add(make3dCallout('Rear Lock Cap', [capX, 1.35, 0], '#fbbf24'));

      if (st.cue === 'advance' || st.cue === 'push-trimmer') addCueArrow(-0.5, 2.2, -1);
      else if (st.cue === 'pull-back') addCueArrow(2.0, 2.2, 1);
      return;
    }

    if (st.deviceId === 'manta') {
      root.add(new THREE.Mesh(
        buildErgonomicLatheX([[-6.8, 0.42], [-2.2, 0.48], [-1.4, 0.68]], 32),
        blueMat
      ));
      root.add(new THREE.Mesh(
        buildErgonomicLatheX([[-1.4, 0.68], [-0.4, 0.82], [2.4, 0.78], [3.9, 0.86], [4.5, 0.52]], 40),
        whiteMat
      ));
      const lev = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.32, 0.52), darkMat);
      lev.position.set(0.2, st.anchorDeployed ? 1.5 : 0.92, 0);
      lev.rotation.z = st.anchorDeployed ? Math.PI / 2.2 : 0.06;
      root.add(lev);

      const gauge = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.42, 1.48),
        st.tensionGreen ? createPolymerMat('#10b981', { emissive: '#059669', emissiveIntensity: 0.75 }) : createPolymerMat('#f59e0b')
      );
      gauge.position.set(2.4, 0.42, 0);
      root.add(gauge);

      root.add(make3dCallout('Toggle Lever', [0.2, 2.05, 0], '#38bdf8'));
      root.add(make3dCallout(st.tensionGreen ? 'Tension: GREEN' : 'Tension Gauge', [2.4, -1.35, 0], st.tensionGreen ? '#34d399' : '#fbbf24'));
      if (st.cue === 'lever-up') addCueArrow(0.2, 2.75, -1);
      else if (st.cue === 'pull-back') addCueArrow(2.4, 2.25, 1);
      else addCueArrow(-1.5, 2.25, -1);
      return;
    }

    // Figure-of-8: Surgical needle + braided 3-wrap fisherman's knot
    const needle = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.15, 14, 36, Math.PI * 0.92), steelMat);
    needle.position.set(-2.6, 0.5, 0);
    root.add(needle);

    const knotPts = [];
    for (let i = 0; i <= 56; i++) {
      const a = (i / 56) * Math.PI * 6;
      knotPts.push(new THREE.Vector3(0.5 + (i / 56) * 3.2, Math.cos(a) * 0.85, Math.sin(a) * 0.85));
    }
    addTube(root, knotPts, 0.17, blueMat, 56);
    addTube(root, [new THREE.Vector3(-0.6, 0, 0), new THREE.Vector3(5.2, 0, 0)], 0.17, whiteMat, 20);
    root.add(make3dCallout("3-Wrap Fisherman's Knot", [2.1, -1.45, 0], '#38bdf8'));
    addCueArrow(2.2, 2.2, st.cue === 'pull-back' ? 1 : -1);
  }

  function setState(next) {
    currentState = next;
    rebuild();
  }

  function zoom(factor) {
    const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }

  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    controls.update();
    tPhase += 0.06;
    if (cueMesh) cueMesh.position.x = cueBase.x + Math.sin(tPhase) * 0.26;
    renderer.render(scene, camera);
    labels.render(scene, camera);
  }
  animate();

  return {
    setState,
    zoom,
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      controls.dispose();
      lighting.dispose();
      labels.destroy();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    }
  };
}
