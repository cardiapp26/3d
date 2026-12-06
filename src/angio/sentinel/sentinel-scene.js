// Sentinel Cerebral Embolic Protection · Dual Three.js 3D Engines:
// 1) createSentinelArchScene: Cutaway Type I/II/III/Bovine aortic arch, 3 sinuses & aortic cusps,
//    6F right-radial catheter, 15 mm proximal & 10 mm distal filters, blue articulating sheath,
//    pigtail, TAVI delivery catheter, animated 5x debris streamlines, fluoro LAO 30° toggle, & sterile back-table view.
// 2) createSentinelHandleScene: Synchronized 3D delivery handle with Slider 1, Knob 2, Front/Rear locks,
//    telescopic rear handle, Slider 3, flush ports, and animated yellow 3D directional hand-motion cues.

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
 * Build an open cutaway tube along a CatmullRomCurve3 (removes anterior +Z wall so lumen & filters stay visible).
 */
function buildCutawayTube(curve, radiusFn, { rings = 48, segs = 28, cutOpen = true, color = '#b8505c', opacity = 0.92, fluoroscopy = false } = {}) {
  const pos = [];
  const idx = [];
  const frames = curve.computeFrenetFrames(rings, false);
  const thetaStart = cutOpen ? Math.PI * 0.65 : 0;
  const thetaEnd = cutOpen ? Math.PI * 2.35 : Math.PI * 2;
  const zAxis = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    const c = curve.getPointAt(u);
    const T = frames.tangents[i];
    // Stabilize frame in XY plane so cutaway always faces +Z toward the viewer!
    const N = new THREE.Vector3().crossVectors(zAxis, T);
    if (N.lengthSq() < 1e-4) N.set(1, 0, 0);
    N.normalize();
    const B = new THREE.Vector3().crossVectors(T, N).normalize();
    const r = typeof radiusFn === 'function' ? radiusFn(u) : radiusFn;
    for (let j = 0; j <= segs; j++) {
      const th = thetaStart + ((thetaEnd - thetaStart) * j) / segs;
      const vx = c.x + (N.x * Math.cos(th) + B.x * Math.sin(th)) * r;
      const vy = c.y + (N.y * Math.cos(th) + B.y * Math.sin(th)) * r;
      const vz = c.z + (N.z * Math.cos(th) + B.z * Math.sin(th)) * r;
      pos.push(vx, vy, vz);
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

  const mat = fluoroscopy
    ? new THREE.MeshBasicMaterial({ color: '#334155', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.04, transparent: opacity < 0.99, opacity, side: THREE.DoubleSide });
  return new THREE.Mesh(geo, mat);
}

/**
 * Build a conical nitinol/polyurethane Sentinel filter basket with a gold radiopaque mouth ring.
 */
function buildFilterCone({ radius, length, openFrac, capturedDebris, fluoroscopy }) {
  const g = new THREE.Group();
  const r = Math.max(0.16, radius * (0.22 + 0.78 * openFrac));
  const len = length;

  // Translucent porous mesh cone (open mouth at y = 0, closed apex at y = +len)
  const coneGeo = new THREE.ConeGeometry(r, len, 20, 6, true);
  coneGeo.translate(0, len * 0.5, 0);
  const coneMat = new THREE.MeshPhysicalMaterial({
    color: fluoroscopy ? '#1e293b' : '#fde68a',
    roughness: 0.35,
    metalness: 0.2,
    transparent: true,
    opacity: fluoroscopy ? 0.24 : 0.36,
    side: THREE.DoubleSide
  });
  g.add(new THREE.Mesh(coneGeo, coneMat));

  // Fine wireframe mesh ribs
  const wireGeo = new THREE.WireframeGeometry(new THREE.ConeGeometry(r * 1.01, len, 12, 4, true));
  wireGeo.translate(0, len * 0.5, 0);
  const wireMat = new THREE.LineBasicMaterial({
    color: fluoroscopy ? '#0f172a' : '#f59e0b',
    transparent: true,
    opacity: fluoroscopy ? 0.55 : 0.65
  });
  g.add(new THREE.LineSegments(wireGeo, wireMat));

  // Gold radiopaque nitinol mouth hoop
  const ringGeo = new THREE.TorusGeometry(r, fluoroscopy ? 0.09 : 0.075, 10, 28);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: fluoroscopy ? '#090d14' : '#facc15',
    metalness: 0.88,
    roughness: 0.2
  });
  g.add(new THREE.Mesh(ringGeo, ringMat));

  // Captured debris inside cone apex
  if (capturedDebris > 0.1 && openFrac > 0.3) {
    const count = 9;
    for (let i = 0; i < count; i++) {
      const ang = (i * 2.399) % (Math.PI * 2);
      const yPos = len * (0.52 + (i % 4) * 0.09);
      const radSpread = r * (1 - yPos / len) * 0.55;
      const dGeo = new THREE.DodecahedronGeometry(0.11 + (i % 3) * 0.04, 0);
      const dMat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? '#f43f5e' : '#f8fafc',
        roughness: 0.55
      });
      const dMesh = new THREE.Mesh(dGeo, dMat);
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

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  camera.position.set(0.4, 3.6, 22.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0.2, 3.4, 0);
  controls.minDistance = 6;
  controls.maxDistance = 42;

  scene.add(new THREE.AmbientLight('#e2e8f0', 0.62));
  scene.add(new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.72));
  const key = new THREE.DirectionalLight('#ffffff', 1.3);
  key.position.set(10, 16, 18);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#7dd3fc', 0.6);
  rim.position.set(-14, 4, -12);
  scene.add(rim);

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
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);
  resize();

  function buildBackTableScene() {
    const g = new THREE.Group();
    scene.background = new THREE.Color('#0c2135');

    // Sterile blue surgical drape
    const tableGeo = new THREE.PlaneGeometry(24, 15);
    tableGeo.rotateX(-Math.PI / 2);
    const tableMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.85, metalness: 0.02 });
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.position.y = -0.2;
    g.add(table);

    // Folded sterile white gauze pad
    const gauze = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.25, 5.2),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.92 })
    );
    gauze.position.set(0.2, -0.05, 0.2);
    g.add(gauze);

    // Stainless steel kidney basin
    const basin = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 1.7, 0.9, 24),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.22 })
    );
    basin.position.set(-5.8, 0.25, -2.1);
    g.add(basin);

    // Retrieved Sentinel catheter lying across gauze with BOTH filters opened showing debris!
    const shaftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.5, 0.25, 1.2),
      new THREE.Vector3(-2.5, 0.25, 0.4),
      new THREE.Vector3(1.5, 0.28, 0.2),
      new THREE.Vector3(5.6, 0.26, -0.2)
    ]);
    g.add(new THREE.Mesh(
      new THREE.TubeGeometry(shaftCurve, 36, 0.14, 10, false),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.3 })
    ));

    // Articulating blue distal sheath section
    const blueCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.4, 0.28, 0.25),
      new THREE.Vector3(2.8, 0.28, 0.05),
      new THREE.Vector3(4.6, 0.28, -0.15)
    ]);
    g.add(new THREE.Mesh(
      new THREE.TubeGeometry(blueCurve, 20, 0.16, 10, false),
      new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35 })
    ));

    // Open Proximal Filter (15 mm) with rich captured debris
    const pFilter = buildFilterCone({ radius: 1.05, length: 2.8, openFrac: 1, capturedDebris: 1, fluoroscopy: false });
    pFilter.rotation.z = -Math.PI / 2;
    pFilter.position.set(-2.2, 0.85, 0.3);
    g.add(pFilter);

    // Open Distal Filter (10 mm) with captured debris
    const dFilter = buildFilterCone({ radius: 0.78, length: 2.3, openFrac: 1, capturedDebris: 1, fluoroscopy: false });
    dFilter.rotation.z = -Math.PI / 2;
    dFilter.position.set(2.3, 0.72, -0.05);
    g.add(dFilter);

    camera.position.set(0, 9.8, 7.6);
    controls.target.set(0, 0.2, 0);
    controls.update();
    return g;
  }

  function rebuild() {
    disposeGroup(root);
    disposeGroup(debrisGroup);
    debrisParticles = [];
    if (!currentState) return;

    const { arch, devices } = currentState;
    if (devices.tableMode) {
      root.add(buildBackTableScene());
      return;
    }

    scene.background = new THREE.Color(fluoroscopy ? '#cfd8e3' : '#090e17');

    // 1. Aortic Root, Sinuses of Valsalva & Arch
    const aortaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.6, -2.5, 0),
      new THREE.Vector3(-3.1, 0.6, 0),
      new THREE.Vector3(-2.6, 3.6, 0),
      new THREE.Vector3(-0.3, arch.archApexY, 0),
      new THREE.Vector3(2.5, arch.archApexY - 0.35, 0),
      new THREE.Vector3(4.2, 2.2, -0.3),
      new THREE.Vector3(4.3, -2.6, -0.5)
    ]);

    root.add(buildCutawayTube(aortaCurve, (u) => (u < 0.14 ? 1.85 + Math.sin(u * Math.PI * 7) * 0.28 : 1.55 - u * 0.22), {
      rings: 64, segs: 32, cutOpen: !fluoroscopy, color: '#be4e5d', opacity: 0.92, fluoroscopy
    }));

    // 3 Aortic Valve Cusps inside the root
    if (!fluoroscopy) {
      const cuspMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.48, side: THREE.DoubleSide });
      for (let c = 0; c < 3; c++) {
        const ang = (c * Math.PI * 2) / 3 + 0.4;
        const cuspGeo = new THREE.SphereGeometry(0.92, 16, 12, 0, Math.PI, 0, Math.PI * 0.55);
        const cusp = new THREE.Mesh(cuspGeo, cuspMat);
        cusp.position.set(-2.65 + Math.cos(ang) * 0.52, -2.05, Math.sin(ang) * 0.52);
        cusp.rotation.z = Math.PI;
        cusp.rotation.y = ang;
        root.add(cusp);
      }
    }

    // 2. Great Vessels: Innominate (BCT) -> Right Subclavian & RCCA, LCCA, LSCA + Left Vertebral
    const bctOrigin = new THREE.Vector3(arch.bctX, arch.bctY, 0);
    const bctTop = new THREE.Vector3(arch.bctX - 1.15, arch.bctY + 3.0, 0);
    const bctCurve = new THREE.CatmullRomCurve3([
      bctOrigin,
      new THREE.Vector3(arch.bctX - 0.55, arch.bctY + 1.5, 0),
      bctTop
    ]);
    root.add(buildCutawayTube(bctCurve, 0.72, { rings: 26, segs: 22, cutOpen: !fluoroscopy, color: '#c45966', fluoroscopy }));

    // Right subclavian (extending left-upward from BCT top toward right radial access!)
    const rscaCurve = new THREE.CatmullRomCurve3([
      bctTop,
      new THREE.Vector3(bctTop.x - 2.3, bctTop.y + 1.1, 0),
      new THREE.Vector3(bctTop.x - 5.2, bctTop.y + 0.6, 0.2)
    ]);
    root.add(buildCutawayTube(rscaCurve, 0.46, { rings: 24, segs: 18, cutOpen: !fluoroscopy, color: '#c45966', fluoroscopy }));

    // Right common carotid (vertical up from BCT top)
    const rccaCurve = new THREE.CatmullRomCurve3([
      bctTop,
      new THREE.Vector3(bctTop.x - 0.3, bctTop.y + 3.2, 0)
    ]);
    root.add(buildCutawayTube(rccaCurve, 0.45, { rings: 18, segs: 18, cutOpen: !fluoroscopy, color: '#c45966', fluoroscopy }));

    // Left common carotid (LCCA: arises from arch or BCT in Bovine arch!)
    const lccaOrigin = arch.bovine
      ? new THREE.Vector3(arch.bctX - 0.35, arch.bctY + 1.25, 0)
      : new THREE.Vector3(arch.lccaX, arch.lccaY, 0);
    const lccaTop = new THREE.Vector3(arch.lccaX + 0.45, arch.lccaY + 4.9, 0);
    const lccaCurve = new THREE.CatmullRomCurve3([
      lccaOrigin,
      new THREE.Vector3((lccaOrigin.x + lccaTop.x) * 0.5, (lccaOrigin.y + lccaTop.y) * 0.5, 0),
      lccaTop
    ]);
    root.add(buildCutawayTube(lccaCurve, 0.52, { rings: 28, segs: 20, cutOpen: !fluoroscopy, color: '#c45966', fluoroscopy }));

    // Left subclavian (LSCA) + Left Vertebral (explicitly unprotected!)
    const lscaOrigin = new THREE.Vector3(arch.lscaX, arch.lscaY, 0);
    const lscaCurve = new THREE.CatmullRomCurve3([
      lscaOrigin,
      new THREE.Vector3(arch.lscaX + 1.1, arch.lscaY + 2.4, -0.1),
      new THREE.Vector3(arch.lscaX + 3.4, arch.lscaY + 3.3, -0.15)
    ]);
    root.add(buildCutawayTube(lscaCurve, 0.52, { rings: 26, segs: 20, cutOpen: !fluoroscopy, color: '#a84452', fluoroscopy }));

    const lVertCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(arch.lscaX + 1.2, arch.lscaY + 2.4, -0.1),
      new THREE.Vector3(arch.lscaX + 1.4, arch.lscaY + 4.8, -0.25)
    ]);
    root.add(buildCutawayTube(lVertCurve, 0.24, { rings: 16, segs: 14, cutOpen: false, color: '#a84452', fluoroscopy }));

    // 3. Pigtail catheter in NCC
    if (devices.pigtailVisible && visibility.pigtail) {
      const pigPts = [
        new THREE.Vector3(4.1, -2.5, -0.35),
        new THREE.Vector3(3.9, 2.5, -0.2),
        new THREE.Vector3(1.8, arch.archApexY - 0.5, 0),
        new THREE.Vector3(-1.8, 4.1, 0.1),
        new THREE.Vector3(-2.8, 0.6, 0.1),
        new THREE.Vector3(-2.5, -1.9, 0.25),
        new THREE.Vector3(-2.1, -2.2, 0.35),
        new THREE.Vector3(-2.55, -2.35, 0.2)
      ];
      root.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pigPts), 64, 0.10, 8, false),
        new THREE.MeshStandardMaterial({ color: fluoroscopy ? '#1e293b' : '#22d3ee', roughness: 0.35 })
      ));
    }

    // 4. 6F Sentinel Catheter, Articulating Sheath, Guidewire & Filters
    if (devices.catheterIn > 0.05) {
      const carinaPt = new THREE.Vector3((bctOrigin.x + lccaOrigin.x) * 0.5, Math.min(bctOrigin.y, lccaOrigin.y) - 0.35, 0.05);
      const bctMid = bctCurve.getPointAt(0.55);

      // Main 6F shaft from right subclavian -> BCT -> arch
      const shaftPts = [
        new THREE.Vector3(bctTop.x - 5.1, bctTop.y + 0.6, 0.2),
        new THREE.Vector3(bctTop.x - 2.3, bctTop.y + 1.05, 0.12),
        bctTop.clone().add(new THREE.Vector3(0.05, -0.1, 0.05)),
        bctMid.clone()
      ];
      if (devices.catheterIn > 0.5) {
        shaftPts.push(bctOrigin.clone().add(new THREE.Vector3(0.05, -0.3, 0.05)));
      }
      if (visibility.catheter) {
        root.add(new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shaftPts), 40, 0.14, 10, false),
          new THREE.MeshStandardMaterial({ color: fluoroscopy ? '#0f172a' : '#64748b', roughness: 0.4, metalness: 0.35 })
        ));
      }

      // Blue Articulating Sheath (curls from BCT origin over carina into LCCA!)
      if (devices.catheterIn > 0.5 && visibility.sheath) {
        const seat = devices.sheathSeated;
        const curl = devices.sheathCurl;
        const tipUncurled = new THREE.Vector3(bctOrigin.x - 0.8, bctOrigin.y - 2.6, 0.1);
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
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sheathPts), 28, 0.15, 10, false),
          new THREE.MeshStandardMaterial({ color: fluoroscopy ? '#1e293b' : '#0ea5e9', roughness: 0.3, metalness: 0.2 })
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
          wirePts.push(new THREE.Vector3(-2.8, -0.6, 0.15));
        }
        root.add(new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 48, 0.055, 8, false),
          new THREE.MeshStandardMaterial({ color: fluoroscopy ? '#020617' : '#e2e8f0', metalness: 0.85, roughness: 0.2 })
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
        new THREE.Vector3(4.4, -2.8, -0.2),
        new THREE.Vector3(4.0, 2.2, 0.05),
        new THREE.Vector3(2.1, arch.archApexY - 0.65, 0.1),
        new THREE.Vector3(-0.6, arch.archApexY - 0.55, 0.1),
        new THREE.Vector3(-2.55, 3.0, 0.1),
        new THREE.Vector3(-2.85, 0.2, 0.1),
        new THREE.Vector3(-2.55, -2.1, 0.15)
      ]);
      root.add(new THREE.Mesh(
        new THREE.TubeGeometry(tavrCurve, 64, 0.26, 12, false),
        new THREE.MeshStandardMaterial({ color: fluoroscopy ? '#0f172a' : '#f1f5f9', roughness: 0.3, metalness: 0.45 })
      ));
      // Distal nosecone crossing aortic valve
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 1.1, 16),
        new THREE.MeshStandardMaterial({ color: fluoroscopy ? '#0f172a' : '#94a3b8', roughness: 0.3 })
      );
      nose.position.set(-2.5, -2.55, 0.15);
      nose.rotation.z = Math.PI + 0.12;
      root.add(nose);
    }

    // 6. Animated Embolic Debris Streamlines (into BCT filter, LCCA filter, and UNPROTECTED LSCA!)
    if (devices.debrisFlowActive && visibility.debris) {
      const pathBct = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.6, -1.8, 0.1),
        new THREE.Vector3(-2.9, 1.4, 0.1),
        new THREE.Vector3(-2.2, 4.1, 0.1),
        bctCurve.getPointAt(0.28),
        bctCurve.getPointAt(0.62) // captured inside proximal filter!
      ]);
      const pathLcca = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.6, -1.8, 0.1),
        new THREE.Vector3(-2.8, 1.6, 0.1),
        new THREE.Vector3(-1.1, arch.archApexY - 0.2, 0.1),
        lccaCurve.getPointAt(0.26),
        lccaCurve.getPointAt(0.55) // captured inside distal filter!
      ]);
      const pathLsca = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.6, -1.8, 0.1),
        new THREE.Vector3(-2.6, 2.0, 0.05),
        new THREE.Vector3(0.4, arch.archApexY - 0.1, 0.05),
        lscaOrigin,
        new THREE.Vector3(arch.lscaX + 1.3, arch.lscaY + 3.1, -0.15),
        new THREE.Vector3(arch.lscaX + 1.5, arch.lscaY + 4.7, -0.25) // escapes up unprotected left vertebral!
      ]);

      const routes = [
        { curve: pathBct, stopAt: 0.92, count: 8 },
        { curve: pathLcca, stopAt: 0.92, count: 7 },
        { curve: pathLsca, stopAt: 1.0, count: 5 }
      ];
      routes.forEach((rt, rIdx) => {
        for (let i = 0; i < rt.count; i++) {
          const mesh = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.13 + (i % 3) * 0.035, 0),
            new THREE.MeshStandardMaterial({
              color: (i + rIdx) % 2 === 0 ? '#fb7185' : '#fef3c7',
              emissive: rIdx === 2 ? '#be123c' : '#78350f',
              emissiveIntensity: 0.28,
              roughness: 0.45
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
      camera.position.set(0.4, 3.6, 22.5);
      controls.target.set(0.2, 3.4, 0);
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
      disposeGroup(root);
      disposeGroup(debrisGroup);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    }
  };
}

/**
 * Create the Synchronized 3D Sentinel Delivery Handle Scene:
 * Front grip, Slider 1, Knob 2, Front Lock, Telescopic Rear Handle, Rear Lock, Slider 3,
 * purple flush ports, and animated yellow 3D directional cue arrows.
 */
export function createSentinelHandleScene({ container }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b111e');

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 150);
  camera.position.set(0.5, 4.2, 13.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0, 0, 0);
  controls.minDistance = 6;
  controls.maxDistance = 26;

  scene.add(new THREE.AmbientLight('#e2e8f0', 0.65));
  scene.add(new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.8));
  const key = new THREE.DirectionalLight('#ffffff', 1.35);
  key.position.set(8, 12, 14);
  scene.add(key);

  const bodyMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.32, metalness: 0.12 });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.18 });
  const accentBlueMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35, metalness: 0.25 });
  const purpleMat = new THREE.MeshStandardMaterial({ color: '#9333ea', roughness: 0.35 });
  const frontLockMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35, metalness: 0.25 });
  const rearLockMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35, metalness: 0.25 });
  const cueMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.45, roughness: 0.28 });

  const handleRoot = new THREE.Group();
  scene.add(handleRoot);

  // Distal 6F catheter exiting left (-X)
  const cathOut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 4.5, 16),
    gripMat
  );
  cathOut.rotation.z = Math.PI / 2;
  cathOut.position.x = -6.2;
  handleRoot.add(cathOut);

  // Front handle housing
  const frontBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 5.0, 24), bodyMat);
  frontBody.rotation.z = Math.PI / 2;
  frontBody.position.x = -1.6;
  handleRoot.add(frontBody);

  // Purple flush port #1 (front)
  const port1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.85, 16), purpleMat);
  port1.position.set(-3.2, -0.78, 0);
  handleRoot.add(port1);

  // Slider 1 (Proximal filter deployment slider)
  const slider1Group = new THREE.Group();
  const s1Collar = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.85, 24), gripMat);
  s1Collar.rotation.z = Math.PI / 2;
  const s1Fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.9), accentBlueMat);
  s1Fin.position.y = 0.78;
  slider1Group.add(s1Collar, s1Fin);
  slider1Group.position.x = -3.1;
  handleRoot.add(slider1Group);

  // Knob 2 (Articulation rotary dial)
  const knob2Group = new THREE.Group();
  const k2Core = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.9, 12), accentBlueMat);
  k2Core.rotation.z = Math.PI / 2;
  knob2Group.add(k2Core);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.16), gripMat);
    rib.position.set(0, Math.cos(a) * 0.78, Math.sin(a) * 0.78);
    knob2Group.add(rib);
  }
  knob2Group.position.x = -0.35;
  handleRoot.add(knob2Group);

  // Front Lock Collar
  const frontLockMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.42, 20), frontLockMat);
  frontLockMesh.rotation.z = Math.PI / 2;
  frontLockMesh.position.x = 0.95;
  handleRoot.add(frontLockMesh);

  // Inner telescopic rail
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.6, 16), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.75, roughness: 0.25 }));
  rail.rotation.z = Math.PI / 2;
  rail.position.x = 2.6;
  handleRoot.add(rail);

  // Rear Handle Assembly (retracts along +X and rotates around X!)
  const rearAssembly = new THREE.Group();
  rearAssembly.position.x = 2.6;
  handleRoot.add(rearAssembly);

  const rearBody = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.50, 3.8, 24), bodyMat);
  rearBody.rotation.z = Math.PI / 2;
  rearBody.position.x = 1.4;
  rearAssembly.add(rearBody);

  // Rear Lock Collar
  const rearLockMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.38, 20), rearLockMat);
  rearLockMesh.rotation.z = Math.PI / 2;
  rearLockMesh.position.x = 0.0;
  rearAssembly.add(rearLockMesh);

  // Slider 3 (Distal filter slider)
  const slider3Group = new THREE.Group();
  const s3Collar = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.75, 24), gripMat);
  s3Collar.rotation.z = Math.PI / 2;
  const s3Fin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.8), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35 }));
  s3Fin.position.y = 0.74;
  slider3Group.add(s3Collar, s3Fin);
  slider3Group.position.x = 2.1;
  rearAssembly.add(slider3Group);

  // Rear flush port #2
  const port2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.82, 16), purpleMat);
  port2.position.set(3.2, -0.72, 0);
  rearAssembly.add(port2);

  // Yellow 3D Motion Cue Arrow Group
  const cueGroup = new THREE.Group();
  handleRoot.add(cueGroup);

  function buildLinearArrow(dirX) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.3, 12), cueMat);
    shaft.rotation.z = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 16), cueMat);
    head.rotation.z = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
    head.position.x = dirX * 0.82;
    g.add(shaft, head);
    return g;
  }

  function buildCurvedArrow(cw = true) {
    const g = new THREE.Group();
    const arc = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.09, 10, 24, Math.PI * 1.15), cueMat);
    arc.rotation.y = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 14), cueMat);
    head.position.set(0, cw ? -0.32 : 1.1, cw ? -1.08 : 0.25);
    head.rotation.x = cw ? Math.PI : 0;
    g.add(arc, head);
    return g;
  }

  let target = { slider1: 0, knob2: 0, rearRetract: 0, rearTurn: 0, slider3: 0, cue: 'none' };
  let smooth = { slider1: 0, knob2: 0, rearRetract: 0, rearTurn: 0, slider3: 0 };
  let cueBasePos = new THREE.Vector3(0, 1.85, 0);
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
    frontLockMat.color.set(h.frontLock === 'open' ? '#10b981' : '#ef4444');
    rearLockMat.color.set(h.rearLock === 'open' ? '#10b981' : '#ef4444');

    disposeGroup(cueGroup);
    cueMode = h.cue;
    if (h.cue === 'advance') {
      cueBasePos.set(-3.2, 1.75, 0);
      cueGroup.add(buildLinearArrow(-1));
    } else if (h.cue === 'withdraw') {
      cueBasePos.set(-1.5, 1.75, 0);
      cueGroup.add(buildLinearArrow(1));
    } else if (h.cue === 'slider1-back') {
      cueBasePos.set(-2.5, 1.85, 0);
      cueGroup.add(buildLinearArrow(1));
    } else if (h.cue === 'slider1-adv') {
      cueBasePos.set(-2.5, 1.85, 0);
      cueGroup.add(buildLinearArrow(-1));
    } else if (h.cue === 'knob2-curl') {
      cueBasePos.set(-0.35, 0, 0);
      cueGroup.add(buildCurvedArrow(true));
    } else if (h.cue === 'knob2-straight') {
      cueBasePos.set(-0.35, 0, 0);
      cueGroup.add(buildCurvedArrow(false));
    } else if (h.cue === 'rear-retract') {
      cueBasePos.set(3.8, 1.75, 0);
      cueGroup.add(buildLinearArrow(1));
    } else if (h.cue === 'rear-adv') {
      cueBasePos.set(3.8, 1.75, 0);
      cueGroup.add(buildLinearArrow(-1));
    } else if (h.cue === 'rear-turn') {
      cueBasePos.set(3.8, 0, 0);
      cueGroup.add(buildCurvedArrow(true));
    } else if (h.cue === 'slider3-adv') {
      cueBasePos.set(4.5, 1.85, 0);
      cueGroup.add(buildLinearArrow(-1));
    } else if (h.cue === 'slider3-back') {
      cueBasePos.set(4.5, 1.85, 0);
      cueGroup.add(buildLinearArrow(1));
    }
    cueGroup.position.copy(cueBasePos);
  }

  function animate() {
    if (destroyed) return;
    rafId = requestAnimationFrame(animate);
    controls.update();
    tPhase += 0.06;

    // Smooth mechanical interpolation for tactile handle feel
    const lerpK = 0.14;
    smooth.slider1 += (target.slider1 - smooth.slider1) * lerpK;
    smooth.knob2 += (target.knob2 - smooth.knob2) * lerpK;
    smooth.rearRetract += (target.rearRetract - smooth.rearRetract) * lerpK;
    smooth.rearTurn += (target.rearTurn - smooth.rearTurn) * lerpK;
    smooth.slider3 += (target.slider3 - smooth.slider3) * lerpK;

    slider1Group.position.x = -3.2 + smooth.slider1 * 1.45;
    knob2Group.rotation.x = smooth.knob2 * Math.PI * 1.4;
    rearAssembly.position.x = 1.6 + smooth.rearRetract * 1.65;
    rearAssembly.rotation.x = smooth.rearTurn * 0.85;
    slider3Group.position.x = 2.45 - smooth.slider3 * 1.25;

    // Gentle oscillation of the active 3D yellow motion cue arrow
    if (cueMode === 'knob2-curl' || cueMode === 'knob2-straight' || cueMode === 'rear-turn') {
      cueGroup.rotation.x = Math.sin(tPhase) * 0.28;
    } else if (cueMode !== 'none') {
      cueGroup.rotation.x = 0;
      cueGroup.position.x = cueBasePos.x + Math.sin(tPhase) * 0.25;
    }

    renderer.render(scene, camera);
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
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    }
  };
}
