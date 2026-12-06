// Sentinel Cerebral Embolic Protection · Medical-Grade Dual Three.js 3D Engines:
// 1) createSentinelArchScene: Solid thick-walled organic-tissue aortic arch (adventitia + intima + cut media),
//    sculpted semilunar aortic valve cusps, ostial flares, fine nitinol-mesh filters, animated debris,
//    fluoroscopy LAO 30° toggle, floating 3D anatomical callouts, and realistic sterile back-table scene.
// 2) createSentinelHandleScene: Ergonomic lathe-contoured Boston Scientific SENTINEL delivery handle with
//    strain-relief nosecone, sculpted Slider 1, 24-rib knurled Knob 2, chamfered Front/Rear locks,
//    Luer-lock purple flush ports, Slider 3, RoomEnvironment speculars, and 3D callouts + motion arrows.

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

/**
 * Build realistic sculpted semilunar aortic valve cusps nestled inside the 3 Sinuses of Valsalva.
 */
function buildSculptedAorticCusps(rootCenter, valveMat) {
  const g = new THREE.Group();
  for (let c = 0; c < 3; c++) {
    const az = (c * Math.PI * 2) / 3 + 0.35;
    const rows = 10;
    const cols = 18;
    const pos = [];
    const idx = [];
    for (let i = 0; i <= rows; i++) {
      const v = i / rows; // 0 = attached hinge on sinus wall, 1 = free coaptation margin
      for (let j = 0; j <= cols; j++) {
        const u = -1 + (2 * j) / cols; // -1..+1 across commissures
        const a = az + u * (Math.PI / 3.15);
        // Semilunar hinge arc dips deepest at center (u=0) and rises toward commissures (|u|=1)
        const hingeY = -0.52 + 0.85 * (u * u);
        const freeY = 0.28 + 0.08 * (1 - u * u); // nodulus of Arantius at center
        const y = THREE.MathUtils.lerp(hingeY, freeY, v);
        // Pocket curves gently outward in middle belly, meets center at free edge
        const rWall = 1.62;
        const rFree = 0.14 + 0.85 * (u * u);
        const belly = Math.sin(v * Math.PI) * 0.24 * (1 - u * u);
        const r = THREE.MathUtils.lerp(rWall, rFree, Math.pow(v, 0.85)) + belly;
        pos.push(rootCenter.x + Math.cos(a) * r, rootCenter.y + y, rootCenter.z + Math.sin(a) * r);
      }
    }
    const stride = cols + 1;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = i * stride + j;
        const b = a + 1;
        const d = a + stride;
        const e = d + 1;
        idx.push(a, d, b, b, d, e);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, valveMat));
  }
  return g;
}

/**
 * Build a fine medical-grade conical nitinol/polyurethane Sentinel filter basket with braided mesh struts,
 * radiopaque gold mouth ring, distal olive tip, and realistic multi-toned captured debris.
 */
function buildFilterCone({ radius, length, openFrac, capturedDebris, fluoroscopy }) {
  const g = new THREE.Group();
  const r = Math.max(0.14, radius * (0.2 + 0.8 * openFrac));
  const len = length;

  // Ultra-thin translucent polyurethane filter membrane
  const coneGeo = new THREE.ConeGeometry(r, len, 28, 8, true);
  coneGeo.translate(0, len * 0.5, 0);
  const coneMat = fluoroscopy
    ? new THREE.MeshBasicMaterial({ color: '#1e293b', transparent: true, opacity: 0.2, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({
        color: '#fef3c7',
        roughness: 0.25,
        metalness: 0.05,
        transmission: 0.45,
        transparent: true,
        opacity: 0.34,
        clearcoat: 0.5,
        side: THREE.DoubleSide
      });
  g.add(new THREE.Mesh(coneGeo, coneMat));

  // Fine braided nitinol strut frame (helical diamond lines)
  const wireGeo = new THREE.WireframeGeometry(new THREE.ConeGeometry(r * 1.012, len, 16, 6, true));
  wireGeo.translate(0, len * 0.5, 0);
  const wireMat = new THREE.LineBasicMaterial({
    color: fluoroscopy ? '#0f172a' : '#f59e0b',
    transparent: true,
    opacity: fluoroscopy ? 0.65 : 0.78
  });
  g.add(new THREE.LineSegments(wireGeo, wireMat));

  // Gold radiopaque nitinol hoop at filter mouth
  const ringGeo = new THREE.TorusGeometry(r, fluoroscopy ? 0.085 : 0.068, 12, 36);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = fluoroscopy
    ? new THREE.MeshBasicMaterial({ color: '#090d14' })
    : createMetalMat('#facc15', { roughness: 0.18, metalness: 0.94 });
  g.add(new THREE.Mesh(ringGeo, ringMat));

  // Distal atraumatic gold marker olive at filter apex
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    fluoroscopy ? new THREE.MeshBasicMaterial({ color: '#090d14' }) : createMetalMat('#facc15')
  );
  tip.scale.set(0.9, 1.5, 0.9);
  tip.position.y = len;
  g.add(tip);

  // Realistic organic thrombus + ivory calcium debris trapped in apex
  if (capturedDebris > 0.1 && openFrac > 0.3) {
    const colors = ['#b91c1c', '#f5efe6', '#991b1b', '#e7d7be', '#dc2626'];
    for (let i = 0; i < 11; i++) {
      const ang = (i * 2.399) % (Math.PI * 2);
      const yPos = len * (0.48 + (i % 5) * 0.09);
      const radSpread = r * (1 - yPos / len) * 0.52;
      const dGeo = new THREE.IcosahedronGeometry(0.10 + (i % 3) * 0.038, 1);
      const dMat = createPolymerMat(colors[i % colors.length], { roughness: 0.55, clearcoat: 0.35 });
      const dMesh = new THREE.Mesh(dGeo, dMat);
      dMesh.scale.set(1.2, 0.85, 1.0);
      dMesh.position.set(Math.cos(ang) * radSpread, yPos, Math.sin(ang) * radSpread);
      g.add(dMesh);
    }
  }
  return g;
}

/**
 * Create the 3D Aortic Arch + Sentinel Filters + Debris + Back-Table Viewport.
 */
export function createSentinelArchScene({ container }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090e17');

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  camera.position.set(0.3, 3.8, 22.8);
  scene.add(camera);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);

  const labels = createLabelOverlay(container);
  const lighting = createStudioLighting({ scene, camera, renderer });
  lighting.setDark(true);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0.1, 3.3, 0);
  controls.minDistance = 6;
  controls.maxDistance = 42;

  const root = new THREE.Group();
  const debrisGroup = new THREE.Group();
  scene.add(root);
  scene.add(debrisGroup);

  let currentState = null;
  let fluoroscopy = false;
  let visibility = {
    wire: true, catheter: true, proxFilter: true, sheath: true,
    distFilter: true, pigtail: true, tavrCatheter: true, debris: true
  };
  let debrisParticles = [];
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

  function buildBackTableScene() {
    const g = new THREE.Group();
    scene.background = new THREE.Color('#0c1e30');

    // Sterile surgical drape with subtle woven cloth micro-relief
    const drapeMat = createPolymerMat('#1e40af', { roughness: 0.88, clearcoat: 0.05 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(26, 0.5, 16), drapeMat);
    table.position.y = -0.45;
    g.add(table);

    // Layered sterile white gauze pad (rounded bevels)
    const gauzeMat = createPolymerMat('#f1f5f9', { roughness: 0.92, clearcoat: 0.02 });
    const gauze = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, 5.4), gauzeMat);
    gauze.position.set(0.3, -0.09, 0.2);
    g.add(gauze);

    // Brushed stainless-steel surgical basin via LatheGeometry
    const basinGeo = new THREE.LatheGeometry([
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(1.65, 0),
      new THREE.Vector2(2.05, 0.85),
      new THREE.Vector2(2.22, 0.92),
      new THREE.Vector2(2.02, 0.92),
      new THREE.Vector2(1.58, 0.08),
      new THREE.Vector2(0.01, 0.08)
    ], 36);
    const basin = new THREE.Mesh(basinGeo, createMetalMat('#cbd5e1', { roughness: 0.22, metalness: 0.9 }));
    basin.position.set(-6.0, -0.2, -2.0);
    g.add(basin);

    // Saline liquid meniscus inside basin
    const saline = new THREE.Mesh(
      new THREE.CylinderGeometry(1.85, 1.7, 0.1, 32),
      new THREE.MeshPhysicalMaterial({ color: '#bae6fd', transmission: 0.7, roughness: 0.08, transparent: true, opacity: 0.55 })
    );
    saline.position.set(-6.0, 0.35, -2.0);
    g.add(saline);

    // Retrieved 6F Sentinel catheter lying on sterile gauze
    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.5, 0.22, 1.2),
      new THREE.Vector3(-2.5, 0.24, 0.4),
      new THREE.Vector3(1.5, 0.26, 0.15),
      new THREE.Vector3(5.8, 0.24, -0.2)
    ]);
    g.add(new THREE.Mesh(
      new THREE.TubeGeometry(shaftCurve, 44, 0.13, 14, false),
      createPolymerMat('#475569', { roughness: 0.32, clearcoat: 0.55 })
    ));

    // Blue articulating distal sheath segment
    const blueCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.4, 0.26, 0.22),
      new THREE.Vector3(2.8, 0.26, 0.04),
      new THREE.Vector3(4.6, 0.26, -0.15)
    ]);
    g.add(new THREE.Mesh(
      new THREE.TubeGeometry(blueCurve, 24, 0.155, 14, false),
      createPolymerMat('#0284c7', { roughness: 0.25, clearcoat: 0.7 })
    ));

    // Open Proximal Filter (15 mm) & Distal Filter (10 mm) with captured debris
    const pFilter = buildFilterCone({ radius: 1.05, length: 2.8, openFrac: 1, capturedDebris: 1, fluoroscopy: false });
    pFilter.rotation.z = -Math.PI / 2;
    pFilter.position.set(-2.3, 0.85, 0.3);
    g.add(pFilter);

    const dFilter = buildFilterCone({ radius: 0.78, length: 2.3, openFrac: 1, capturedDebris: 1, fluoroscopy: false });
    dFilter.rotation.z = -Math.PI / 2;
    dFilter.position.set(2.3, 0.72, -0.05);
    g.add(dFilter);

    g.add(make3dCallout('Proximal Filter (15 mm) · Debris', [-1.2, 2.0, 0.3], '#f59e0b'));
    g.add(make3dCallout('Distal Filter (10 mm) · Debris', [3.2, 1.8, -0.05], '#fbbf24'));

    camera.position.set(0, 9.5, 7.6);
    controls.target.set(0, 0.2, 0);
    controls.update();
    return g;
  }

  function rebuild() {
    disposeThreeGroup(root);
    disposeThreeGroup(debrisGroup);
    debrisParticles = [];
    if (!currentState) return;

    const { arch, devices } = currentState;
    if (devices.tableMode) {
      root.add(buildBackTableScene());
      return;
    }

    scene.background = new THREE.Color(fluoroscopy ? '#cfd8e3' : '#090e17');

    // Organic arterial tissue materials (adventitia, glistening intima, media cut-wall, valve leaflet)
    const outerMat = createAngioTissue('#c85c66', 'artery', { scale: 1.35, bump: 0.14, colorVar: 0.24 });
    const innerMat = createAngioTissue('#842433', 'artery', { scale: 1.9, bump: 0.11, colorVar: 0.20, roughness: 0.28, clearcoat: 0.72 });
    const cutMat = createAngioTissue('#e0989d', 'artery', { scale: 2.2, bump: 0.08, colorVar: 0.15, roughness: 0.46, clearcoat: 0.25 });
    const lscaOuter = createAngioTissue('#ad4b58', 'artery', { scale: 1.45, bump: 0.14, colorVar: 0.24 });
    const valveMat = createAngioTissue('#efe2c6', 'valve', { scale: 2.6, bump: 0.07, colorVar: 0.12 });

    // 1. Solid Thick-Walled Aortic Root, 3 Sinuses of Valsalva & Arch
    const aortaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.6, -2.6, 0),
      new THREE.Vector3(-3.05, 0.5, 0),
      new THREE.Vector3(-2.55, 3.6, 0),
      new THREE.Vector3(-0.25, arch.archApexY, 0),
      new THREE.Vector3(2.45, arch.archApexY - 0.35, 0),
      new THREE.Vector3(4.15, 2.2, -0.3),
      new THREE.Vector3(4.25, -2.6, -0.5)
    ]);

    root.add(buildThickCutawayTube(
      aortaCurve,
      (u) => {
        if (u < 0.14) return 1.62 + Math.sin((u / 0.14) * Math.PI) * 0.42; // Sinuses of Valsalva bulge
        return 1.50 - u * 0.24;
      },
      0.24,
      { rings: 72, segs: 36, cutOpen: !fluoroscopy, outerMat, innerMat, cutMat, fluoroscopy }
    ));

    // Sculpted Semilunar Aortic Valve Cusps (anatomical pockets inside root)
    if (!fluoroscopy) {
      root.add(buildSculptedAorticCusps(new THREE.Vector3(-2.65, -1.95, 0), valveMat));
    }

    // 2. Solid Thick-Walled Great Vessels with smooth ostial flares
    const bctOrigin = new THREE.Vector3(arch.bctX, arch.bctY, 0);
    const bctTop = new THREE.Vector3(arch.bctX - 1.15, arch.bctY + 3.05, 0);
    const bctCurve = new THREE.CatmullRomCurve3([
      bctOrigin,
      new THREE.Vector3(arch.bctX - 0.55, arch.bctY + 1.5, 0),
      bctTop
    ]);
    root.add(buildThickCutawayTube(
      bctCurve,
      (u) => 0.70 + (u < 0.25 ? (0.25 - u) * 0.65 : 0),
      0.16,
      { rings: 28, segs: 24, cutOpen: !fluoroscopy, outerMat, innerMat, cutMat, fluoroscopy }
    ));

    // Right subclavian (extending toward right radial access)
    const rscaCurve = new THREE.CatmullRomCurve3([
      bctTop,
      new THREE.Vector3(bctTop.x - 2.3, bctTop.y + 1.05, 0),
      new THREE.Vector3(bctTop.x - 5.2, bctTop.y + 0.55, 0.2)
    ]);
    root.add(buildThickCutawayTube(rscaCurve, 0.46, 0.13, { rings: 24, segs: 20, cutOpen: !fluoroscopy, outerMat, innerMat, cutMat, fluoroscopy }));

    // Right common carotid
    const rccaCurve = new THREE.CatmullRomCurve3([
      bctTop,
      new THREE.Vector3(bctTop.x - 0.3, bctTop.y + 3.2, 0)
    ]);
    root.add(buildThickCutawayTube(rccaCurve, 0.44, 0.13, { rings: 18, segs: 20, cutOpen: !fluoroscopy, outerMat, innerMat, cutMat, fluoroscopy }));

    // Left common carotid (LCCA — arises from arch or BCT in Bovine arch!)
    const lccaOrigin = arch.bovine
      ? new THREE.Vector3(arch.bctX - 0.35, arch.bctY + 1.25, 0)
      : new THREE.Vector3(arch.lccaX, arch.lccaY, 0);
    const lccaTop = new THREE.Vector3(arch.lccaX + 0.45, arch.lccaY + 4.9, 0);
    const lccaCurve = new THREE.CatmullRomCurve3([
      lccaOrigin,
      new THREE.Vector3((lccaOrigin.x + lccaTop.x) * 0.5, (lccaOrigin.y + lccaTop.y) * 0.5, 0),
      lccaTop
    ]);
    root.add(buildThickCutawayTube(
      lccaCurve,
      (u) => 0.50 + (u < 0.22 ? (0.22 - u) * 0.55 : 0),
      0.14,
      { rings: 30, segs: 22, cutOpen: !fluoroscopy, outerMat, innerMat, cutMat, fluoroscopy }
    ));

    // Left subclavian (LSCA) + Left Vertebral (unprotected!)
    const lscaOrigin = new THREE.Vector3(arch.lscaX, arch.lscaY, 0);
    const lscaCurve = new THREE.CatmullRomCurve3([
      lscaOrigin,
      new THREE.Vector3(arch.lscaX + 1.1, arch.lscaY + 2.4, -0.1),
      new THREE.Vector3(arch.lscaX + 3.4, arch.lscaY + 3.3, -0.15)
    ]);
    root.add(buildThickCutawayTube(lscaCurve, 0.50, 0.14, { rings: 26, segs: 22, cutOpen: !fluoroscopy, outerMat: lscaOuter, innerMat, cutMat, fluoroscopy }));

    const lVertCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(arch.lscaX + 1.2, arch.lscaY + 2.4, -0.1),
      new THREE.Vector3(arch.lscaX + 1.4, arch.lscaY + 4.8, -0.25)
    ]);
    root.add(buildThickCutawayTube(lVertCurve, 0.23, 0.08, { rings: 16, segs: 16, cutOpen: false, outerMat: lscaOuter, innerMat, cutMat, fluoroscopy }));

    // Floating 3D Anatomical Callouts
    if (!fluoroscopy) {
      root.add(make3dCallout('Innominate (BCT)', [bctTop.x - 1.5, bctTop.y + 2.4, 0], '#f59e0b'));
      root.add(make3dCallout('LCCA', [lccaTop.x + 0.1, lccaTop.y + 0.4, 0], '#fbbf24'));
      root.add(make3dCallout('LSCA (Unprotected)', [arch.lscaX + 3.5, arch.lscaY + 3.8, -0.1], '#fb7185'));
      root.add(make3dCallout('Ascending Aorta', [-5.3, 1.2, 0.2], '#94a3b8'));
    }

    // 3. Pigtail catheter in NCC
    if (devices.pigtailVisible && visibility.pigtail) {
      const pigPts = [
        new THREE.Vector3(4.0, -2.5, -0.35),
        new THREE.Vector3(3.85, 2.4, -0.2),
        new THREE.Vector3(1.8, arch.archApexY - 0.5, 0),
        new THREE.Vector3(-1.8, 4.0, 0.1),
        new THREE.Vector3(-2.75, 0.6, 0.1),
        new THREE.Vector3(-2.45, -1.85, 0.22),
        new THREE.Vector3(-2.05, -2.1, 0.30),
        new THREE.Vector3(-2.5, -2.25, 0.18)
      ];
      root.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pigPts), 68, 0.095, 12, false),
        fluoroscopy ? new THREE.MeshBasicMaterial({ color: '#1e293b' }) : createPolymerMat('#06b6d4', { roughness: 0.22, clearcoat: 0.8 })
      ));
    }

    // 4. 6F Sentinel Catheter, Articulating Sheath, Guidewire & Filters
    if (devices.catheterIn > 0.05) {
      const carinaPt = new THREE.Vector3((bctOrigin.x + lccaOrigin.x) * 0.5, Math.min(bctOrigin.y, lccaOrigin.y) - 0.35, 0.05);
      const bctMid = bctCurve.getPointAt(0.55);

      const shaftPts = [
        new THREE.Vector3(bctTop.x - 5.1, bctTop.y + 0.55, 0.2),
        new THREE.Vector3(bctTop.x - 2.3, bctTop.y + 1.0, 0.12),
        bctTop.clone().add(new THREE.Vector3(0.05, -0.1, 0.05)),
        bctMid.clone()
      ];
      if (devices.catheterIn > 0.5) {
        shaftPts.push(bctOrigin.clone().add(new THREE.Vector3(0.05, -0.3, 0.05)));
      }
      if (visibility.catheter) {
        root.add(new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shaftPts), 44, 0.135, 12, false),
          fluoroscopy ? new THREE.MeshBasicMaterial({ color: '#0f172a' }) : createPolymerMat('#64748b', { roughness: 0.28, clearcoat: 0.65 })
        ));
      }

      // Blue Articulating Sheath curling cleanly over carina into LCCA
      if (devices.catheterIn > 0.5 && visibility.sheath) {
        const seat = devices.sheathSeated;
        const curl = devices.sheathCurl;
        const tipUncurled = new THREE.Vector3(bctOrigin.x - 0.8, bctOrigin.y - 2.5, 0.1);
        const tipCurled = new THREE.Vector3(
          THREE.MathUtils.lerp(carinaPt.x + 0.2, lccaOrigin.x + 0.15, seat),
          THREE.MathUtils.lerp(carinaPt.y - 0.2, lccaOrigin.y + 0.95, seat),
          0.08
        );
        const midPt = new THREE.Vector3(
          THREE.MathUtils.lerp(bctOrigin.x - 0.4, carinaPt.x, curl),
          THREE.MathUtils.lerp(bctOrigin.y - 1.3, carinaPt.y - (0.7 - seat * 0.45), curl),
          0.08
        );
        const sheathPts = [
          bctOrigin.clone().add(new THREE.Vector3(0.05, -0.25, 0.05)),
          midPt,
          tipUncurled.clone().lerp(tipCurled, curl)
        ];
        root.add(new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sheathPts), 32, 0.15, 12, false),
          fluoroscopy ? new THREE.MeshBasicMaterial({ color: '#1e293b' }) : createPolymerMat('#0284c7', { roughness: 0.24, clearcoat: 0.78 })
        ));
      }

      // 0.014" Guidewire
      if (visibility.wire) {
        const wirePts = [...shaftPts];
        if (devices.wireInLcca) {
          wirePts.push(carinaPt.clone().add(new THREE.Vector3(0, -0.2, 0.06)));
          wirePts.push(lccaCurve.getPointAt(0.25));
          wirePts.push(lccaCurve.getPointAt(0.72));
        } else if (devices.wireLeading) {
          wirePts.push(new THREE.Vector3(-2.6, 1.4, 0.15));
          wirePts.push(new THREE.Vector3(-2.8, -0.5, 0.15));
        }
        root.add(new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 52, 0.052, 8, false),
          fluoroscopy ? new THREE.MeshBasicMaterial({ color: '#020617' }) : createMetalMat('#e2e8f0', { roughness: 0.15 })
        ));
      }

      // Proximal Filter (15 mm) in Innominate Artery
      if (devices.catheterIn > 0.5 && visibility.proxFilter && devices.proxFilterOpen > 0.05) {
        const pf = buildFilterCone({
          radius: 0.62,
          length: 1.95,
          openFrac: devices.proxFilterOpen,
          capturedDebris: devices.debrisCaptured,
          fluoroscopy
        });
        const pPos = bctCurve.getPointAt(0.24);
        const pTan = bctCurve.getTangentAt(0.35).normalize();
        pf.position.copy(pPos);
        pf.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pTan);
        root.add(pf);
      }

      // Distal Filter (10 mm) in Left Common Carotid Artery
      if (devices.catheterIn > 0.5 && visibility.distFilter && devices.distFilterOpen > 0.05) {
        const df = buildFilterCone({
          radius: 0.44,
          length: 1.65,
          openFrac: devices.distFilterOpen,
          capturedDebris: devices.debrisCaptured,
          fluoroscopy
        });
        const dPos = lccaCurve.getPointAt(0.28);
        const dTan = lccaCurve.getTangentAt(0.35).normalize();
        df.position.copy(dPos);
        df.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dTan);
        root.add(df);
      }
    }

    // 5. Large-Bore TAVI Delivery Catheter crossing the arch during TAVI
    if (devices.tavrCatheterVisible && visibility.tavrCatheter) {
      const tavrCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(4.35, -2.8, -0.2),
        new THREE.Vector3(3.95, 2.2, 0.05),
        new THREE.Vector3(2.1, arch.archApexY - 0.65, 0.1),
        new THREE.Vector3(-0.6, arch.archApexY - 0.55, 0.1),
        new THREE.Vector3(-2.55, 3.0, 0.1),
        new THREE.Vector3(-2.85, 0.2, 0.1),
        new THREE.Vector3(-2.55, -2.1, 0.15)
      ]);
      root.add(new THREE.Mesh(
        new THREE.TubeGeometry(tavrCurve, 68, 0.25, 16, false),
        fluoroscopy ? new THREE.MeshBasicMaterial({ color: '#0f172a' }) : createPolymerMat('#e2e8f0', { roughness: 0.24, clearcoat: 0.7, metalness: 0.12 })
      ));
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.30, 1.15, 20),
        fluoroscopy ? new THREE.MeshBasicMaterial({ color: '#0f172a' }) : createPolymerMat('#94a3b8', { roughness: 0.28, clearcoat: 0.6 })
      );
      nose.position.set(-2.5, -2.55, 0.15);
      nose.rotation.z = Math.PI + 0.12;
      root.add(nose);
    }

    // 6. Animated Embolic Debris Streamlines
    if (devices.debrisFlowActive && visibility.debris) {
      const pathBct = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.6, -1.8, 0.1),
        new THREE.Vector3(-2.9, 1.4, 0.1),
        new THREE.Vector3(-2.2, 4.1, 0.1),
        bctCurve.getPointAt(0.28),
        bctCurve.getPointAt(0.62)
      ]);
      const pathLcca = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.6, -1.8, 0.1),
        new THREE.Vector3(-2.8, 1.6, 0.1),
        new THREE.Vector3(-1.1, arch.archApexY - 0.2, 0.1),
        lccaCurve.getPointAt(0.26),
        lccaCurve.getPointAt(0.55)
      ]);
      const pathLsca = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.6, -1.8, 0.1),
        new THREE.Vector3(-2.6, 2.0, 0.05),
        new THREE.Vector3(0.4, arch.archApexY - 0.1, 0.05),
        lscaOrigin,
        new THREE.Vector3(arch.lscaX + 1.3, arch.lscaY + 3.1, -0.15),
        new THREE.Vector3(arch.lscaX + 1.5, arch.lscaY + 4.7, -0.25)
      ]);

      const routes = [
        { curve: pathBct, stopAt: 0.92, count: 9 },
        { curve: pathLcca, stopAt: 0.92, count: 7 },
        { curve: pathLsca, stopAt: 1.0, count: 5 }
      ];
      routes.forEach((rt, rIdx) => {
        for (let i = 0; i < rt.count; i++) {
          const mesh = new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.12 + (i % 3) * 0.032, 1),
            createPolymerMat((i + rIdx) % 2 === 0 ? '#e11d48' : '#f5efe6', {
              roughness: 0.45,
              clearcoat: 0.35,
              emissive: rIdx === 2 ? '#9f1239' : '#78350f',
              emissiveIntensity: 0.25
            })
          );
          debrisGroup.add(mesh);
          debrisParticles.push({
            mesh,
            curve: rt.curve,
            stopAt: rt.stopAt,
            u: (i / rt.count) * rt.stopAt,
            speed: 0.0042 + (i % 3) * 0.0012
          });
        }
      });
    }
  }

  function setState(next) {
    const prevTable = currentState?.devices?.tableMode;
    currentState = next;
    rebuild();
    if (prevTable && !next.devices.tableMode) {
      camera.position.set(0.3, 3.8, 22.8);
      controls.target.set(0.1, 3.3, 0);
      controls.update();
    }
  }

  function setFluoroscopy(enabled) {
    fluoroscopy = Boolean(enabled);
    rebuild();
  }

  function setVisibility(id, visible) {
    visibility[id] = Boolean(visible);
    rebuild();
  }

  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    controls.update();
    for (const p of debrisParticles) {
      p.u += p.speed;
      if (p.u >= p.stopAt) p.u = 0.02;
      p.mesh.position.copy(p.curve.getPointAt(p.u));
      p.mesh.rotation.x += 0.04;
      p.mesh.rotation.y += 0.05;
    }
    renderer.render(scene, camera);
    labels.render(scene, camera);
  }
  animate();

  return {
    setState,
    setFluoroscopy,
    setVisibility,
    resize,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      controls.dispose();
      disposeThreeGroup(root);
      disposeThreeGroup(debrisGroup);
      lighting.dispose();
      labels.destroy();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    }
  };
}

/**
 * Build a realistic Luer-lock medical side-arm flush port with ribbed purple cap.
 */
function buildFlushPort(purpleMat, tubeMat) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    buildErgonomicLatheX([
      [0, 0.14], [0.22, 0.14], [0.28, 0.19], [0.55, 0.19], [0.62, 0.24], [0.95, 0.22], [1.02, 0.16]
    ], 24),
    purpleMat
  );
  stem.rotation.z = -Math.PI / 2;
  g.add(stem);
  // Subtle Luer wings
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.12), purpleMat);
  wing.position.y = -0.82;
  g.add(wing);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.22, 16), tubeMat);
  collar.position.y = -0.12;
  g.add(collar);
  return g;
}

/**
 * Create the Ergonomic Lathe-Contoured 3D Sentinel Delivery Handle Scene.
 */
export function createSentinelHandleScene({ container }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a101d');

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 150);
  camera.position.set(1.0, 4.0, 17.2);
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
  controls.target.set(0.9, 0.1, 0);
  controls.minDistance = 6;
  controls.maxDistance = 30;

  const medicalWhite = createPolymerMat('#eef2f6', { roughness: 0.22, clearcoat: 0.78 });
  const rubberGrip = createPolymerMat('#1e293b', { roughness: 0.62, clearcoat: 0.18 });
  const accentBlue = createPolymerMat('#0284c7', { roughness: 0.26, clearcoat: 0.72 });
  const accentAmber = createPolymerMat('#d97706', { roughness: 0.28, clearcoat: 0.68 });
  const purpleLuer = createPolymerMat('#7e22ce', { roughness: 0.24, clearcoat: 0.75 });
  const brushedSteel = createMetalMat('#cbd5e1', { roughness: 0.20, metalness: 0.92 });
  const frontLockMat = createPolymerMat('#dc2626', { roughness: 0.26, clearcoat: 0.7 });
  const rearLockMat = createPolymerMat('#dc2626', { roughness: 0.26, clearcoat: 0.7 });
  const cueMat = createPolymerMat('#facc15', { roughness: 0.22, clearcoat: 0.7, emissive: '#ca8a04', emissiveIntensity: 0.5 });

  const handleRoot = new THREE.Group();
  scene.add(handleRoot);

  // Tapered strain-relief cone + distal 6F braided catheter exiting left (-X)
  const catheter = new THREE.Mesh(
    buildErgonomicLatheX([
      [-8.5, 0.11], [-5.4, 0.115], [-4.8, 0.19], [-4.3, 0.34], [-4.1, 0.46]
    ], 28),
    rubberGrip
  );
  handleRoot.add(catheter);

  // Contoured ergonomic Front Handle Body (smooth flared grip + recessed track for Slider 1)
  const frontBody = new THREE.Mesh(
    buildErgonomicLatheX([
      [-4.1, 0.46], [-3.85, 0.60], [-3.4, 0.56], [-1.3, 0.56], [-0.95, 0.64],
      [0.35, 0.64], [0.65, 0.56], [0.95, 0.50]
    ], 40),
    medicalWhite
  );
  handleRoot.add(frontBody);

  // Recessed dark rail groove along top of front handle
  const trackSlot = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 0.22), rubberGrip);
  trackSlot.position.set(-2.35, 0.56, 0);
  handleRoot.add(trackSlot);

  // Front Luer flush port
  const port1 = buildFlushPort(purpleLuer, rubberGrip);
  port1.position.set(-3.55, -0.52, 0);
  handleRoot.add(port1);

  // Sculpted Slider 1 (chamfered ring + ergonomic contoured thumb paddle with grip ribs)
  const slider1Group = new THREE.Group();
  const s1Ring = new THREE.Mesh(
    buildErgonomicLatheX([[-0.42, 0.60], [-0.32, 0.70], [0.32, 0.70], [0.42, 0.60]], 32),
    rubberGrip
  );
  const s1PaddleShape = new THREE.Shape();
  s1PaddleShape.moveTo(-0.34, 0);
  s1PaddleShape.quadraticCurveTo(-0.26, 0.62, 0, 0.66);
  s1PaddleShape.quadraticCurveTo(0.26, 0.62, 0.34, 0);
  s1PaddleShape.closePath();
  const s1Paddle = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s1PaddleShape, { depth: 0.46, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 3 }),
    accentBlue
  );
  s1Paddle.position.set(0, 0.62, -0.23);
  slider1Group.add(s1Ring, s1Paddle);
  slider1Group.add(make3dCallout('1 · Prox Filter', [0, 1.55, 0], '#38bdf8'));
  slider1Group.position.x = -3.1;
  handleRoot.add(slider1Group);

  // Machined 24-Rib Knurled Articulation Dial (Knob 2)
  const knob2Group = new THREE.Group();
  const k2Drum = new THREE.Mesh(
    buildErgonomicLatheX([[-0.48, 0.66], [-0.38, 0.80], [0.38, 0.80], [0.48, 0.66]], 36),
    accentBlue
  );
  knob2Group.add(k2Drum);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.74, 8), rubberGrip);
    rib.rotation.z = Math.PI / 2;
    rib.position.set(0, Math.cos(a) * 0.80, Math.sin(a) * 0.80);
    knob2Group.add(rib);
  }
  knob2Group.position.x = -0.3;
  handleRoot.add(knob2Group);
  handleRoot.add(make3dCallout('2 · Knob (Curl)', [-0.3, -1.25, 0], '#38bdf8'));

  // Chamfered Front Lock Collar with latch tab
  const frontLockGroup = new THREE.Group();
  const flCollar = new THREE.Mesh(
    buildErgonomicLatheX([[-0.22, 0.56], [-0.16, 0.68], [0.16, 0.68], [0.22, 0.56]], 32),
    frontLockMat
  );
  const flTab = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.26), frontLockMat);
  flTab.position.set(0, 0.74, 0);
  frontLockGroup.add(flCollar, flTab);
  frontLockGroup.position.x = 0.85;
  handleRoot.add(frontLockGroup);

  // Brushed stainless-steel telescopic inner rail
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.8, 24), brushedSteel);
  rail.rotation.z = Math.PI / 2;
  rail.position.x = 2.6;
  handleRoot.add(rail);

  // Contoured Rear Handle Assembly (retracts & rotates!)
  const rearAssembly = new THREE.Group();
  rearAssembly.position.x = 2.0;
  handleRoot.add(rearAssembly);

  const rearBody = new THREE.Mesh(
    buildErgonomicLatheX([
      [-0.25, 0.42], [0.0, 0.56], [0.4, 0.54], [2.7, 0.54], [3.1, 0.62], [3.55, 0.54], [3.85, 0.32], [4.1, 0.16]
    ], 40),
    medicalWhite
  );
  rearAssembly.add(rearBody);

  // Rear Lock Collar
  const rlCollar = new THREE.Mesh(
    buildErgonomicLatheX([[-0.20, 0.54], [-0.14, 0.66], [0.14, 0.66], [0.20, 0.54]], 32),
    rearLockMat
  );
  rlCollar.position.x = 0.15;
  rearAssembly.add(rlCollar);

  // Sculpted Slider 3 (Distal Filter)
  const slider3Group = new THREE.Group();
  const s3Ring = new THREE.Mesh(
    buildErgonomicLatheX([[-0.36, 0.58], [-0.26, 0.68], [0.26, 0.68], [0.36, 0.58]], 32),
    rubberGrip
  );
  const s3Paddle = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s1PaddleShape, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 3 }),
    accentAmber
  );
  s3Paddle.scale.setScalar(0.9);
  s3Paddle.position.set(0, 0.60, -0.19);
  slider3Group.add(s3Ring, s3Paddle);
  slider3Group.add(make3dCallout('3 · Dist Filter', [0, 1.50, 0], '#fbbf24'));
  slider3Group.position.x = 2.1;
  rearAssembly.add(slider3Group);

  // Rear Luer flush port
  const port2 = buildFlushPort(purpleLuer, rubberGrip);
  port2.position.set(3.25, -0.52, 0);
  rearAssembly.add(port2);

  // Yellow 3D Motion Cue Arrow Group
  const cueGroup = new THREE.Group();
  handleRoot.add(cueGroup);

  function buildLinearArrow(dirX) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 1.25, 16), cueMat);
    shaft.rotation.z = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.52, 20), cueMat);
    head.rotation.z = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
    head.position.x = dirX * 0.80;
    g.add(shaft, head);
    return g;
  }

  function buildCurvedArrow(cw = true) {
    const g = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.085, 12, 32, Math.PI * 1.15), cueMat);
    arc.rotation.y = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.46, 18), cueMat);
    head.position.set(0, cw ? -0.34 : 1.15, cw ? -1.14 : 0.26);
    head.rotation.x = cw ? Math.PI : 0;
    g.add(arc, head);
    return g;
  }

  let target = { slider1: 0, knob2: 0, rearRetract: 0, rearTurn: 0, slider3: 0, cue: 'none' };
  let smooth = { slider1: 0, knob2: 0, rearRetract: 0, rearTurn: 0, slider3: 0 };
  let cueBasePos = new THREE.Vector3(0, 2.0, 0);
  let cueMode = 'none';
  let tPhase = 0;
  let rafId = 0;
  let destroyed = false;

  function resize() {
    const w = Math.max(120, container.clientWidth || 360);
    const h = Math.max(120, container.clientHeight || 410);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    labels.resize(w, h);
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  resize();

  function setState(next) {
    const h = next.handle;
    target = {
      slider1: h.slider1,
      knob2: h.knob2,
      rearRetract: h.rearRetract,
      rearTurn: h.rearTurn,
      slider3: h.slider3,
      cue: h.cue
    };
    frontLockMat.color.set(h.frontLock === 'open' ? '#10b981' : '#dc2626');
    rearLockMat.color.set(h.rearLock === 'open' ? '#10b981' : '#dc2626');

    disposeThreeGroup(cueGroup);
    cueMode = h.cue;
    if (h.cue === 'advance') { cueBasePos.set(-3.0, 1.9, 0); cueGroup.add(buildLinearArrow(-1)); }
    else if (h.cue === 'withdraw') { cueBasePos.set(-1.5, 1.9, 0); cueGroup.add(buildLinearArrow(1)); }
    else if (h.cue === 'slider1-back') { cueBasePos.set(-2.4, 2.0, 0); cueGroup.add(buildLinearArrow(1)); }
    else if (h.cue === 'slider1-adv') { cueBasePos.set(-2.4, 2.0, 0); cueGroup.add(buildLinearArrow(-1)); }
    else if (h.cue === 'knob2-curl') { cueBasePos.set(-0.3, 0, 0); cueGroup.add(buildCurvedArrow(true)); }
    else if (h.cue === 'knob2-straight') { cueBasePos.set(-0.3, 0, 0); cueGroup.add(buildCurvedArrow(false)); }
    else if (h.cue === 'rear-retract') { cueBasePos.set(3.8, 1.9, 0); cueGroup.add(buildLinearArrow(1)); }
    else if (h.cue === 'rear-adv') { cueBasePos.set(3.8, 1.9, 0); cueGroup.add(buildLinearArrow(-1)); }
    else if (h.cue === 'rear-turn') { cueBasePos.set(3.8, 0, 0); cueGroup.add(buildCurvedArrow(true)); }
    else if (h.cue === 'slider3-adv') { cueBasePos.set(4.6, 2.0, 0); cueGroup.add(buildLinearArrow(-1)); }
    else if (h.cue === 'slider3-back') { cueBasePos.set(4.6, 2.0, 0); cueGroup.add(buildLinearArrow(1)); }
    cueGroup.position.copy(cueBasePos);
  }

  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    controls.update();
    tPhase += 0.06;

    const lerpK = 0.14;
    smooth.slider1 += (target.slider1 - smooth.slider1) * lerpK;
    smooth.knob2 += (target.knob2 - smooth.knob2) * lerpK;
    smooth.rearRetract += (target.rearRetract - smooth.rearRetract) * lerpK;
    smooth.rearTurn += (target.rearTurn - smooth.rearTurn) * lerpK;
    smooth.slider3 += (target.slider3 - smooth.slider3) * lerpK;

    slider1Group.position.x = -3.1 + smooth.slider1 * 1.45;
    knob2Group.rotation.x = smooth.knob2 * Math.PI * 1.4;
    rearAssembly.position.x = 1.65 + smooth.rearRetract * 1.65;
    rearAssembly.rotation.x = smooth.rearTurn * 0.85;
    slider3Group.position.x = 2.45 - smooth.slider3 * 1.25;

    if (cueMode === 'knob2-curl' || cueMode === 'knob2-straight' || cueMode === 'rear-turn') {
      cueGroup.rotation.x = Math.sin(tPhase) * 0.28;
    } else if (cueMode !== 'none') {
      cueGroup.rotation.x = 0;
      cueGroup.position.x = cueBasePos.x + Math.sin(tPhase) * 0.25;
    }

    renderer.render(scene, camera);
    labels.render(scene, camera);
  }
  animate();

  return {
    setState,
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
