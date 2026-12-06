// Vascular Closure Devices · Dual Synchronized Three.js 3D Engines:
// 1) createClosureGroinScene: Cutaway groin (skin, 30 mm fat, 7 mm CFA + bifurcation), true 360° intraluminal
//    End View inside the CFA, Figure-of-8 overhead drape view, all 5 devices + 17 fault deformations & golden highlight.
// 2) createClosureHandsScene: Synchronized 3D handpiece (ProGlide lever/plunger/trimmer, Angio-Seal sheath/lock/tamper,
//    MANTA toggle lever & green tension gauge, Figure-of-8 needle/fisherman's knot) + animated yellow motion cues.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const HI_COLOR = '#fbbf24';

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

function makeMat(color, opts = {}, highlighted = false) {
  return new THREE.MeshStandardMaterial({
    color: highlighted ? HI_COLOR : color,
    emissive: highlighted ? '#b45309' : (opts.emissive || '#000000'),
    emissiveIntensity: highlighted ? 0.55 : (opts.emissiveIntensity || 0),
    roughness: opts.roughness ?? 0.45,
    metalness: opts.metalness ?? 0.1,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide
  });
}

function addTube(parent, pts, r, mat, segs = 28) {
  if (pts.length < 2) return null;
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, r, 10, false), mat);
  parent.add(mesh);
  return mesh;
}

/**
 * Build anatomical groin cutaway: Skin, 24 mm adipose block, 7 mm Common Femoral Artery (cutaway or 360° closed),
 * and distal femoral bifurcation (SFA + Profunda).
 */
function buildGroinAnatomy({ cutOpen, isFig8 }) {
  const g = new THREE.Group();

  if (isFig8) {
    // Overhead surgical blue drape + exposed tan groin skin window + underlying semi-translucent femoral vein/artery
    const drape = new THREE.Mesh(
      new THREE.BoxGeometry(52, 1.2, 38),
      makeMat('#1d4ed8', { roughness: 0.88 })
    );
    drape.position.set(0, 22, 0);
    g.add(drape);

    const skinWin = new THREE.Mesh(
      new THREE.CylinderGeometry(13.5, 13.5, 1.5, 36),
      makeMat('#d8a888', { roughness: 0.72, transparent: true, opacity: 0.72 })
    );
    skinWin.position.set(0, 22.15, 0);
    g.add(skinWin);

    // Underlying subcutaneous fat bed
    const fatBed = new THREE.Mesh(
      new THREE.CylinderGeometry(13.2, 13.2, 8.5, 32),
      makeMat('#e8c36e', { roughness: 0.8, transparent: true, opacity: 0.34 })
    );
    fatBed.position.set(0, 17.0, 0);
    g.add(fatBed);

    // Deep femoral vein (blue, medial) & femoral artery (red, lateral) visible beneath the subcutaneous plane
    const vein = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.2, 42, 24),
      makeMat('#2563eb', { roughness: 0.5, transparent: true, opacity: 0.65 })
    );
    vein.rotation.z = Math.PI / 2;
    vein.position.set(0, 7.5, -2.2);
    g.add(vein);

    const artery = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.6, 42, 24),
      makeMat('#dc2626', { roughness: 0.5, transparent: true, opacity: 0.65 })
    );
    artery.rotation.z = Math.PI / 2;
    artery.position.set(0, 7.5, 6.2);
    g.add(artery);

    // Venotomy puncture mark on skin
    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 1.7, 18),
      makeMat('#7f1d1d', { roughness: 0.4 })
    );
    hole.position.set(0, 22.2, -1.8);
    g.add(hole);
    return g;
  }

  // Standard Groin Cutaway (Skin + Subcutaneous Fat behind z <= 0, leaving front +Z open for clear view)
  if (cutOpen) {
    const skin = new THREE.Mesh(
      new THREE.BoxGeometry(46, 2.2, 16),
      makeMat('#d8a888', { roughness: 0.74 })
    );
    skin.position.set(-2, 22.6, -8.2);
    g.add(skin);

    const fat = new THREE.Mesh(
      new THREE.BoxGeometry(46, 17.5, 15.6),
      makeMat('#e7c36a', { roughness: 0.82 })
    );
    fat.position.set(-2, 12.8, -8.2);
    g.add(fat);

    // Subtle adipose lobules on cut face
    const lobMat = makeMat('#f0d484', { roughness: 0.78 });
    for (let i = 0; i < 14; i++) {
      const lx = -19 + (i * 3.1);
      const ly = 7.5 + ((i * 5.7) % 12);
      if (Math.abs(lx + (ly - 3.5)) < 3.2) continue; // keep puncture tract clean
      const lob = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), lobMat);
      lob.scale.set(1.2, 0.85, 0.4);
      lob.position.set(lx, ly, -0.4);
      g.add(lob);
    }
  }

  // Common Femoral Artery (CFA): 7 mm inner diameter (r = 3.5), 1 mm wall (outer r = 4.5)
  const th0 = cutOpen ? Math.PI * 0.66 : 0;
  const th1 = cutOpen ? Math.PI * 2.34 : Math.PI * 2;
  const rings = 48;
  const segs = 36;

  const makeVesselTube = (r, color) => {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= rings; i++) {
      const x = -22 + (44 * i) / rings;
      for (let j = 0; j <= segs; j++) {
        const th = th0 + ((th1 - th0) * j) / segs;
        pos.push(x, Math.cos(th) * r, Math.sin(th) * r);
      }
    }
    const stride = segs + 1;
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < segs; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        // Carve small arteriotomy hole on top anterior wall near (0, +r, 0)
        const mx = (pos[a * 3] + pos[d * 3]) * 0.5;
        const my = (pos[a * 3 + 1] + pos[d * 3 + 1]) * 0.5;
        const mz = (pos[a * 3 + 2] + pos[d * 3 + 2]) * 0.5;
        if (my > 2.2 && Math.hypot(mx, mz) < 1.55) continue;
        idx.push(a, c, b, b, c, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, makeMat(color, { roughness: 0.56, side: THREE.DoubleSide }));
  };

  g.add(makeVesselTube(4.5, '#c45b67'));
  g.add(makeVesselTube(3.5, '#8f2532'));

  // Distal Femoral Bifurcation landmark (SFA + Profunda branching at x = +16 mm)
  const profCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(14, -1.2, -0.6),
    new THREE.Vector3(19, -4.5, -2.5),
    new THREE.Vector3(24, -8.5, -4.5)
  ]);
  g.add(new THREE.Mesh(
    new THREE.TubeGeometry(profCurve, 18, 2.5, 16, false),
    makeMat('#b24e5b', { roughness: 0.6 })
  ));

  return g;
}

/**
 * Create the 3D Inside-the-Groin Viewport (supports Cutaway, Intraluminal End View, & Overhead Figure-of-8).
 */
export function createClosureGroinScene({ container }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090e17');

  const camera = new THREE.PerspectiveCamera(40, 1, 0.2, 260);
  camera.position.set(-2, 14, 46);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(-2, 8, 0);
  controls.minDistance = 2.5;
  controls.maxDistance = 110;

  scene.add(new THREE.AmbientLight('#e2e8f0', 0.62));
  scene.add(new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.72));
  const key = new THREE.DirectionalLight('#ffffff', 1.32);
  key.position.set(16, 28, 32);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#7dd3fc', 0.55);
  rim.position.set(-18, -8, -18);
  scene.add(rim);
  const headlamp = new THREE.PointLight('#fff7ed', 2.6, 55, 1.3);
  scene.add(headlamp);

  const root = new THREE.Group();
  const bleedGroup = new THREE.Group();
  scene.add(root);
  scene.add(bleedGroup);

  let currentState = null;
  let cameraMode = 'cutaway'; // 'cutaway' | 'intraluminal' | 'top'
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
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  resize();

  function applyCameraMode(mode) {
    if (mode === 'intraluminal') {
      // Directly INSIDE the 7 mm Common Femoral Artery lumen looking axially at the foot/needles/anchor!
      camera.fov = 62;
      camera.position.set(-14.5, -0.2, 0.25);
      controls.target.set(0.5, 2.2, 0);
      controls.minDistance = 1.5;
    } else if (mode === 'top') {
      camera.fov = 40;
      camera.position.set(0, 52, 16);
      controls.target.set(0, 21, 0);
      controls.minDistance = 8;
    } else {
      camera.fov = 40;
      camera.position.set(-2, 14, 46);
      controls.target.set(-2, 8.5, 0);
      controls.minDistance = 6;
    }
    camera.updateProjectionMatrix();
    controls.update();
  }

  function rebuild() {
    disposeGroup(root);
    disposeGroup(bleedGroup);
    bleedDrops = [];
    if (!currentState) return;

    const st = currentState;
    const isFig8 = st.deviceId === 'fig8';
    const cutOpen = cameraMode !== 'intraluminal';
    root.add(buildGroinAnatomy({ cutOpen, isFig8 }));

    const hi = (id) => highlightId === id;
    const rad = (st.angleDeg * Math.PI) / 180;
    const tractDir = new THREE.Vector3(-Math.cos(rad), Math.sin(rad), 0).normalize(); // points from arteriotomy UP toward skin!
    const arteriotomy = new THREE.Vector3(0, 3.6, 0);
    const skinEntry = arteriotomy.clone().addScaledVector(tractDir, 26);

    // --- FIGURE-OF-8 OVERHEAD SUBCUTANEOUS STITCH ---
    if (isFig8) {
      const fault = st.mistake?.id;
      const biteY = fault === 'biteDeep' ? 7.2 : (fault === 'biteShallow' ? 22.8 : 16.5);
      const silkMat = makeMat('#0f172a', { roughness: 0.4 }, hi('silk'));
      const parkedMat = makeMat('#38bdf8', { roughness: 0.4 }, hi('precloseParked'));

      // Parked pre-close sutures on right & left
      addTube(root, [new THREE.Vector3(0, 22.2, -1.8), new THREE.Vector3(5, 23.2, -5), new THREE.Vector3(10, 22.9, -7)], 0.18, parkedMat);
      addTube(root, [new THREE.Vector3(0, 22.2, -1.8), new THREE.Vector3(5, 23.2, 2.5), new THREE.Vector3(10, 22.9, 5)], 0.18, parkedMat);

      // Surface ooze pool
      if (st.oozeLevel > 0.2) {
        const ooze = new THREE.Mesh(
          new THREE.CylinderGeometry(2.8 * st.oozeLevel, 2.8 * st.oozeLevel, 0.3, 24),
          makeMat('#b91c1c', { roughness: 0.25, transparent: true, opacity: 0.8 }, hi('ooze'))
        );
        ooze.position.set(0, 22.95, -1.8);
        root.add(ooze);
      }

      // Caudal bite (x = -5, medial z = -6 -> lateral z = +3)
      if (st.caudalBite) {
        addTube(root, [
          new THREE.Vector3(-5.2, 23.0, -6.2),
          new THREE.Vector3(-5.2, biteY, -1.8),
          new THREE.Vector3(-5.2, 23.0, 2.8)
        ], 0.24, silkMat);
      }
      // Diagonal cross over puncture
      if (st.acrossBite) {
        addTube(root, [
          new THREE.Vector3(-5.2, 23.15, 2.8),
          new THREE.Vector3(0, 23.35, -1.8),
          new THREE.Vector3(5.2, 23.15, -6.2)
        ], 0.24, silkMat);
      }
      // Cranial bite (x = +5, medial -> lateral)
      if (st.cranialBite) {
        addTube(root, [
          new THREE.Vector3(5.2, 23.0, -6.2),
          new THREE.Vector3(5.2, biteY, -1.8),
          new THREE.Vector3(5.2, 23.0, 2.8)
        ], 0.24, silkMat);
      }
      // Curved surgical needle
      if (!st.strandsTrimmed) {
        const needle = new THREE.Mesh(
          new THREE.TorusGeometry(3.2, 0.18, 10, 24, Math.PI * 0.95),
          makeMat('#e2e8f0', { metalness: 0.9, roughness: 0.18 }, hi('needle'))
        );
        needle.position.set(st.cranialBite ? 5.2 : -5.2, 23.8, 3.6);
        needle.rotation.y = Math.PI / 2;
        root.add(needle);
      }
      // Fisherman's knot cinching over puncture
      if (st.knotFormed) {
        const knotY = 23.4 + (1 - st.knotCinched) * 5.2;
        const knot = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.95, 0.28, 36, 8, 2, 3),
          makeMat('#1e293b', { roughness: 0.35 }, hi('silk'))
        );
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
      ], 0.20, makeMat('#cbd5e1', { metalness: 0.85, roughness: 0.2 }));
    }

    // --- PROGLIDE & PRE-CLOSE ---
    if (st.deviceId === 'proglide' || st.deviceId === 'preclose') {
      const fault = st.mistake?.id;
      const rotRad = (st.rotateDeg * Math.PI) / 180;

      // Device shaft + foot + needles along tract
      if (st.deviceInserted > 0.05) {
        const shaftGroup = new THREE.Group();
        const pullShift = (1 - st.deviceInserted) * 14 + st.pulledToWall * 1.1;
        const tipPos = arteriotomy.clone().addScaledVector(tractDir, pullShift - 3.2);
        shaftGroup.position.copy(tipPos);
        // Align local +Y exactly along tractDir = (-cos(rad), +sin(rad), 0)
        shaftGroup.rotation.z = +(Math.PI / 2 - rad);
        shaftGroup.rotation.y = rotRad;

        // 8F guide shaft
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.05, 32, 20),
          makeMat('#475569', { roughness: 0.38, metalness: 0.35 })
        );
        shaft.position.y = 16;
        shaftGroup.add(shaft);

        // Intravascular Foot (folds out horizontally inside the 7 mm CFA lumen right under the arteriotomy!)
        const footPivot = new THREE.Group();
        footPivot.position.y = 1.6;
        const footMesh = new THREE.Mesh(
          new THREE.BoxGeometry(8.5, 0.78, 1.55),
          makeMat('#e2e8f0', { metalness: 0.72, roughness: 0.25 }, hi('foot'))
        );
        // Counter-rotate by -(PI/2 - rad) so open foot sits perfectly horizontal inside CFA lumen!
        const footTilt = st.footOpen ? -(Math.PI / 2 - rad) + (fault === 'angle30' ? 0.34 : 0) : 0;
        footMesh.rotation.z = footTilt;
        footMesh.scale.x = 0.25 + 0.75 * st.footOpen;
        footPivot.add(footMesh);

        // Two Cuffs on foot ends
        if (st.footOpen > 0.5) {
          [-3.4, 3.4].forEach((cx) => {
            const cuff = new THREE.Mesh(
              new THREE.CylinderGeometry(0.45, 0.45, 0.95, 12),
              makeMat('#f59e0b', { metalness: 0.8, roughness: 0.22 }, hi('cuffs'))
            );
            cuff.position.set(cx * Math.cos(footTilt), cx * Math.sin(footTilt) + 0.35, 0);
            footPivot.add(cuff);
          });
        }
        shaftGroup.add(footPivot);

        // Two Needles firing down through anterior arterial wall straight into the foot cuffs!
        if (st.plungerFired > 0.1 || st.plungerPulled > 0.1) {
          const needleMat = makeMat(fault ? '#f43f5e' : '#38bdf8', { metalness: 0.88, roughness: 0.18 }, hi('cuffs'));
          [-2.2, 2.2].forEach((nx, nIdx) => {
            const missShift = (fault === 'angle30' && nIdx === 0) ? -1.8 : ((fault === 'twist' && nIdx === 1) ? 1.6 : 0);
            const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 10.5, 10), needleMat);
            needle.position.set(nx + missShift, st.plungerFired ? 6.0 : 11.8, fault === 'twist' ? 1.2 : 0);
            shaftGroup.add(needle);
          });
        }
        root.add(shaftGroup);
      }

      // Large-bore 16F TAVI sheath in Pre-close
      if (st.largeSheathIn) {
        const sheath = new THREE.Mesh(
          new THREE.CylinderGeometry(2.6, 2.6, 30, 24),
          makeMat('#0ea5e9', { roughness: 0.35, transparent: true, opacity: 0.72 }, hi('largeSheath'))
        );
        sheath.position.copy(arteriotomy.clone().addScaledVector(tractDir, 11));
        sheath.rotation.z = +(Math.PI / 2 - rad);
        root.add(sheath);
      }

      // Suture Strands (Blue Rail + White Lock) & Knot + Suture Trimmer
      const showStrands = st.sutureLoopVisible || st.stitch1Parked || st.stitch2Parked;
      if (showStrands) {
        const blueMat = makeMat('#2563eb', { roughness: 0.35 }, hi('blueStrand'));
        const whiteMat = makeMat('#f8fafc', { roughness: 0.35 }, hi('whiteStrand'));
        const knotMat = makeMat(st.mistake ? '#f43f5e' : '#38bdf8', { roughness: 0.3 }, hi('knot'));

        // Arterial wall loop (two crossed loops in Pre-close)
        const loops = st.deviceId === 'preclose' && st.stitch2Parked ? [-0.45, 0.45] : [0];
        loops.forEach((zOff, lIdx) => {
          addTube(root, [
            new THREE.Vector3(-2.6, 3.3, zOff),
            new THREE.Vector3(0, 2.9, zOff),
            new THREE.Vector3(2.6, 3.3, zOff),
            new THREE.Vector3(0, 4.3, zOff)
          ], 0.16, blueMat, 16);

          const seated = st.deviceId === 'preclose'
            ? (lIdx === 0 ? st.knot1Seated : st.knot2Seated)
            : st.knotSeated;
          const knotPos = arteriotomy.clone().addScaledVector(tractDir, (1 - seated) * 16 + 0.8);
          knotPos.z += zOff;

          const knotMesh = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 12), knotMat);
          knotMesh.position.copy(knotPos);
          root.add(knotMesh);

          if (!st.strandsTrimmed) {
            // Long blue rail strand extending out of skin
            addTube(root, [
              knotPos,
              skinEntry.clone().add(new THREE.Vector3(0, 4, zOff - 1.2))
            ], 0.15, blueMat, 12);
            // Short white-tipped lock strand
            addTube(root, [
              knotPos,
              skinEntry.clone().add(new THREE.Vector3(-1.5, 2.2, zOff + 1.2))
            ], 0.14, whiteMat, 12);
          }
        });
      }

      if (st.trimmerVisible) {
        const trimPos = arteriotomy.clone().addScaledVector(tractDir, 13);
        const trimmer = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.36, 22, 14),
          makeMat('#94a3b8', { metalness: 0.72, roughness: 0.25 }, hi('trimmer'))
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

      // Insertion sheath
      if (st.sheathDepth > 0.05) {
        const depthOffset = (1 - st.sheathDepth) * 14;
        const sheathR = isManta ? 2.45 : 1.35;
        const sheath = new THREE.Mesh(
          new THREE.CylinderGeometry(sheathR, sheathR * 0.94, 28, 22),
          makeMat(isManta ? '#0284c7' : '#64748b', { roughness: 0.35, transparent: true, opacity: 0.78 })
        );
        sheath.position.copy(arteriotomy.clone().addScaledVector(tractDir, 10 + depthOffset));
        sheath.rotation.z = +(Math.PI / 2 - rad);
        root.add(sheath);
      }

      // Intravascular Anchor (Angio-Seal 10 mm) or Toggle (MANTA)
      if (st.anchorDeployed > 0.1) {
        const anchorMat = makeMat(
          fault ? '#f43f5e' : (isManta ? '#38bdf8' : '#fef3c7'),
          { roughness: 0.35 },
          hi(isManta ? 'toggle' : 'anchor')
        );
        const anchor = new THREE.Mesh(
          new THREE.BoxGeometry(isManta ? 11.5 : 9.8, 0.95, isManta ? 2.6 : 1.8),
          anchorMat
        );
        // Position depends on step & mistakes!
        let ay = st.anchorAgainstWall > 0.5 ? 2.7 : 0.2;
        if (fault === 'sheathSlide' || fault === 'mantaShallow') ay = 7.8; // deployed extravascularly!
        if (fault === 'forcePosterior') ay = -2.8; // driven into posterior wall!
        if (fault === 'tampNoTension') ay = -1.6; // dropped inside lumen!
        anchor.position.set(0, ay, 0);
        if (fault === 'fastCap') anchor.rotation.z = 0.72; // crooked anchor!
        root.add(anchor);
      }

      // Extravascular Collagen Sponge / Bovine Collagen Pad
      if (st.collagenDeployed > 0.1) {
        const colMat = makeMat(
          fault === 'tampNoTension' ? '#f43f5e' : '#f59e0b',
          { roughness: 0.72 },
          hi('collagen')
        );
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(isManta ? 3.2 : 2.3, isManta ? 3.4 : 2.5, isManta ? 5.2 : 4.2, 20),
          colMat
        );
        // CRITICAL FAULT: tampNoTension pushes collagen straight INSIDE the CFA lumen!
        const colDist = fault === 'tampNoTension' ? -3.2 : (st.tamperDepth > 0.5 ? 2.4 : 5.8);
        col.position.copy(arteriotomy.clone().addScaledVector(tractDir, colDist));
        col.rotation.z = +(Math.PI / 2 - rad);
        root.add(col);
      }

      // MANTA Radiopaque Stainless Steel Lock
      if (isManta && st.steelLockSeated > 0.1) {
        const lockDist = 5.2 + (1 - st.steelLockSeated) * 8.5;
        const lockMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(1.15, 1.15, 1.4, 16),
          makeMat('#e2e8f0', { metalness: 0.92, roughness: 0.15 }, hi('steelLock'))
        );
        lockMesh.position.copy(arteriotomy.clone().addScaledVector(tractDir, lockDist));
        lockMesh.rotation.z = +(Math.PI / 2 - rad);
        root.add(lockMesh);
      }

      // Tamper Tube (Green-tipped for Angio-Seal, Blue for MANTA)
      if (st.tamperDepth > 0.1) {
        const tDist = 14 - Math.min(1.2, st.tamperDepth) * 6.5;
        const tamper = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 18, 16),
          makeMat(isManta ? '#0ea5e9' : '#10b981', { roughness: 0.35 }, hi('tamper'))
        );
        tamper.position.copy(arteriotomy.clone().addScaledVector(tractDir, tDist));
        tamper.rotation.z = +(Math.PI / 2 - rad);
        root.add(tamper);
      }

      // Suture + Black Marker
      if (st.anchorDeployed > 0.1 && !st.strandsTrimmed) {
        addTube(root, [
          new THREE.Vector3(0, 2.7, 0),
          skinEntry.clone().addScaledVector(tractDir, 4)
        ], 0.16, makeMat('#f8fafc', { roughness: 0.3 }, hi('suture')));
      }
    }

    // --- ANIMATED PULSATILE BLEED-BACK DROPS ---
    if (st.bleedBack === 'brisk' || st.bleedBack === 'drip') {
      const count = st.bleedBack === 'brisk' ? 7 : 3;
      const dropMat = makeMat('#ef4444', { emissive: '#991b1b', emissiveIntensity: 0.4, roughness: 0.2 });
      for (let i = 0; i < count; i++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 10), dropMat);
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
    headlamp.intensity = cameraMode === 'intraluminal' ? 3.6 : 1.0;

    for (const d of bleedDrops) {
      d.phase = (d.phase + d.speed) % 1;
      const u = d.phase;
      d.mesh.position.set(
        d.origin.x - u * 5.5,
        d.origin.y + u * 3.2 - u * u * 6.5,
        d.origin.z
      );
    }
    renderer.render(scene, camera);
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
      disposeGroup(root);
      disposeGroup(bleedGroup);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    }
  };
}

/**
 * Create the Synchronized 3D Device-in-Hands Viewport:
 * Tactile 3D handpiece for ProGlide/Pre-close, Angio-Seal, MANTA, or Figure-of-8 with animated yellow cues.
 */
export function createClosureHandsScene({ container }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b111e');

  const camera = new THREE.PerspectiveCamera(36, 1, 0.2, 160);
  camera.position.set(1, 5.5, 16.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0, 0);
  controls.minDistance = 6;
  controls.maxDistance = 32;

  scene.add(new THREE.AmbientLight('#e2e8f0', 0.65));
  scene.add(new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.78));
  const key = new THREE.DirectionalLight('#ffffff', 1.35);
  key.position.set(10, 14, 16);
  scene.add(key);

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
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  resize();

  function addCueArrow(x, y, dirX = 1) {
    const mat = makeMat('#facc15', { emissive: '#ca8a04', emissiveIntensity: 0.5, roughness: 0.25 });
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 12), mat);
    shaft.rotation.z = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.65, 16), mat);
    head.rotation.z = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
    head.position.x = dirX * 1.0;
    g.add(shaft, head);
    g.position.set(x, y, 0);
    root.add(g);
    cueMesh = g;
    cueBase.set(x, y, 0);
  }

  function rebuild() {
    disposeGroup(root);
    cueMesh = null;
    if (!currentState) return;
    const st = currentState;

    const whiteMat = makeMat('#e2e8f0', { roughness: 0.32 });
    const darkMat = makeMat('#334155', { roughness: 0.52 });
    const blueMat = makeMat('#0ea5e9', { roughness: 0.35 });
    const greenMat = makeMat('#10b981', { roughness: 0.32 });
    const redMat = makeMat('#ef4444', { roughness: 0.35 });

    if (st.deviceId === 'proglide' || st.deviceId === 'preclose') {
      const hGroup = new THREE.Group();
      hGroup.rotation.x = (st.rotateDeg * Math.PI) / 180;

      // Guide shaft exiting left (-X)
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.8, 16), darkMat);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.x = -5.8;
      hGroup.add(shaft);

      // Ergonomic ProGlide handle body
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 6.8, 24), whiteMat);
      body.rotation.z = Math.PI / 2;
      body.position.x = -0.2;
      hGroup.add(body);

      // Lever 1 / 4 (pivots UP when foot is open!)
      const leverPivot = new THREE.Group();
      leverPivot.position.set(-1.6, 0.55, 0);
      leverPivot.rotation.z = st.footOpen ? 0.95 : 0.08;
      const lever = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.32, 0.65), blueMat);
      lever.position.x = 1.1;
      leverPivot.add(lever);
      hGroup.add(leverPivot);

      // Plunger 2 / 3 (slides IN on step 5, pulled OUT on step 6!)
      const plungerX = st.plungerFired ? 3.5 : (st.plungerPulled ? 6.4 : 4.8);
      const plungerRod = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 3.2, 16), darkMat);
      plungerRod.rotation.z = Math.PI / 2;
      plungerRod.position.x = plungerX - 1.1;
      const plungerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.65, 0.55, 20), blueMat);
      plungerCap.rotation.z = Math.PI / 2;
      plungerCap.position.x = plungerX + 0.5;
      hGroup.add(plungerRod, plungerCap);

      // Marker bleed-back port (glows bright red when brisk bleed-back!)
      const markerPort = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 1.2, 12),
        st.bleedBack === 'brisk' ? redMat : darkMat
      );
      markerPort.position.set(-2.4, -0.9, 0);
      hGroup.add(markerPort);

      // Suture Trimmer when sliding/trimming knot
      if (st.trimmerVisible) {
        const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 5.2, 14), makeMat('#94a3b8', { metalness: 0.75 }));
        trim.rotation.z = Math.PI / 2;
        trim.position.set(0.5, -2.3, 0);
        const redTrigger = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.65, 0.35), redMat);
        redTrigger.position.set(1.8, -1.75, 0);
        hGroup.add(trim, redTrigger);
      }

      root.add(hGroup);
      if (st.cue === 'lever-up' || st.cue === 'lever-down') addCueArrow(-0.6, 2.35, st.cue === 'lever-up' ? -1 : 1);
      else if (st.cue === 'plunger-in' || st.cue === 'plunger-out') addCueArrow(4.5, 2.0, st.cue === 'plunger-in' ? -1 : 1);
      else if (st.cue === 'advance' || st.cue === 'push-trimmer') addCueArrow(-2.2, 2.1, -1);
      else if (st.cue === 'pull-back' || st.cue === 'pull-white') addCueArrow(1.6, 2.1, 1);
      return;
    }

    if (st.deviceId === 'angioseal') {
      // Insertion Sheath (left) + Sliding Angio-Seal Device Cap (right) + Green Tamper Tube
      const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.38, 6.2, 20), darkMat);
      sheath.rotation.z = Math.PI / 2;
      sheath.position.x = -3.2;
      root.add(sheath);

      // Colored indicator bands + Rear Lock
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.8, 20), makeMat('#f59e0b'));
      band.rotation.z = Math.PI / 2;
      band.position.x = 0.2;
      root.add(band);

      const capX = st.anchorAgainstWall ? 3.2 : (st.anchorDeployed ? 1.8 : 2.8);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 3.6, 22), whiteMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = capX;
      root.add(cap);

      if (st.tamperDepth > 0.05) {
        const tamper = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 4.2, 16), greenMat);
        tamper.rotation.z = Math.PI / 2;
        tamper.position.set(-0.5 - st.tamperDepth * 2.2, -1.6, 0);
        root.add(tamper);
      }
      if (st.cue === 'advance' || st.cue === 'push-trimmer') addCueArrow(-0.5, 2.0, -1);
      else if (st.cue === 'pull-back') addCueArrow(2.0, 2.0, 1);
      return;
    }

    if (st.deviceId === 'manta') {
      // MANTA 18F Depth Sheath + Ergonomic Handle + Toggle Release Lever + Green Tension Gauge!
      const sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.46, 5.4, 22), blueMat);
      sheath.rotation.z = Math.PI / 2;
      sheath.position.x = -3.8;
      root.add(sheath);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.35, 1.25), whiteMat);
      handle.position.x = 1.4;
      root.add(handle);

      // Toggle Release Lever (rotates 90° up at step 2!)
      const lev = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 0.55), darkMat);
      lev.position.set(0.2, st.anchorDeployed ? 1.45 : 0.85, 0);
      lev.rotation.z = st.anchorDeployed ? Math.PI / 2.2 : 0.05;
      root.add(lev);

      // Tension Indicator Window (glows bright GREEN when tensionGreen === true!)
      const gauge = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.42, 1.32),
        st.tensionGreen ? makeMat('#10b981', { emissive: '#059669', emissiveIntensity: 0.7 }) : makeMat('#f59e0b')
      );
      gauge.position.set(2.6, 0.35, 0);
      root.add(gauge);

      if (st.cue === 'lever-up') addCueArrow(0.2, 2.5, -1);
      else if (st.cue === 'pull-back') addCueArrow(2.4, 2.1, 1);
      else addCueArrow(-1.5, 2.1, -1);
      return;
    }

    // Figure-of-8: 3D Fisherman's Knot & Needle Visualization
    const needle = new THREE.Mesh(
      new THREE.TorusGeometry(2.6, 0.16, 10, 28, Math.PI * 0.92),
      makeMat('#e2e8f0', { metalness: 0.88, roughness: 0.18 })
    );
    needle.position.set(-2.6, 0.5, 0);
    root.add(needle);

    // 3-wrap fisherman's knot helix
    const knotPts = [];
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 6;
      knotPts.push(new THREE.Vector3(0.5 + (i / 48) * 3.2, Math.cos(a) * 0.85, Math.sin(a) * 0.85));
    }
    addTube(root, knotPts, 0.18, makeMat('#38bdf8', { roughness: 0.35 }), 48);
    addTube(root, [new THREE.Vector3(-0.6, 0, 0), new THREE.Vector3(5.2, 0, 0)], 0.18, makeMat('#e2e8f0', { roughness: 0.35 }), 16);
    addCueArrow(2.2, 2.1, st.cue === 'pull-back' ? 1 : -1);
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
    if (cueMesh) {
      cueMesh.position.x = cueBase.x + Math.sin(tPhase) * 0.28;
    }
    renderer.render(scene, camera);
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
      disposeGroup(root);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    }
  };
}
