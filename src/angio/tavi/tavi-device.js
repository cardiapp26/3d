import * as THREE from 'three';
import { TAVI_CUSP_AZIMUTHS_DEG } from './tavi-data.js';
import { getTaviFrame } from './tavi-frame.js';

const TAU = 2 * Math.PI;
const Y_AXIS = new THREE.Vector3(0, 1, 0);

function lathe(profile, material) {
  const points = profile.map(([radius, y]) => new THREE.Vector2(radius, y));
  return new THREE.Mesh(new THREE.LatheGeometry(points, 64), material);
}

function tube(points, radius, material, segments = 48) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 8, false), material);
}

function addFrame(group, segments, isSev) {
  const thickness = isSev ? 0.15 : 0.23;
  const geometry = new THREE.CylinderGeometry(thickness, thickness, 1, 8);
  const material = new THREE.MeshStandardMaterial({
    color: isSev ? '#b8d9de' : '#dce6ec', metalness: 0.55, roughness: 0.26
  });
  const mesh = new THREE.InstancedMesh(geometry, material, segments.length);
  const transform = new THREE.Object3D();
  const start = new THREE.Vector3();
  const end = new THREE.Vector3();
  const delta = new THREE.Vector3();
  segments.forEach(([a, b], index) => {
    start.fromArray(a);
    end.fromArray(b);
    delta.subVectors(end, start);
    const length = delta.length();
    transform.position.addVectors(start, end).multiplyScalar(0.5);
    transform.quaternion.setFromUnitVectors(Y_AXIS, delta.divideScalar(length));
    transform.scale.y = length + thickness * 0.5;
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);
}

function addCuff(group, frame, isSev) {
  const { radiusAt, yBot, height } = frame;
  const cuffHeight = isSev ? 12.4 : 7.2;
  const fabric = new THREE.MeshStandardMaterial({
    color: isSev ? '#c9ad80' : '#a5b7ca', roughness: 0.93,
    transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false
  });
  const seam = new THREE.MeshStandardMaterial({ color: '#e7d9bf', roughness: 0.82 });
  const edges = [0.28, cuffHeight - 0.3];
  const profile = Array.from({ length: 13 }, (_, i) => {
    const y = i * cuffHeight / 12;
    return [radiusAt(y / height) + 0.2, yBot + y];
  });
  group.add(lathe(profile, fabric));
  for (const y of edges) {
    const stitchRadius = radiusAt(y / height) + 0.26;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(stitchRadius, 0.12, 6, 64), seam);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = yBot + y;
    group.add(rim);
  }
  const stitchCount = isSev ? 48 : 36;
  const stitches = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.075, 0.22, 2, 6), seam, stitchCount * 2);
  const stitch = new THREE.Object3D();
  edges.forEach((heightOffset, row) => {
    for (let i = 0; i < stitchCount; i++) {
      const angle = TAU * (i + row * 0.5) / stitchCount;
      const y = heightOffset + (row ? -0.38 : 0.38);
      const radius = radiusAt(y / height) + 0.26;
      stitch.position.set(Math.cos(angle) * radius, yBot + y, Math.sin(angle) * radius);
      stitch.rotation.set(0, angle, 0.48);
      stitch.updateMatrix();
      stitches.setMatrixAt(row * stitchCount + i, stitch.matrix);
    }
  });
  stitches.instanceMatrix.needsUpdate = true;
  group.add(stitches);
}

function addCommissures(group, frame, isSev, aligned, angle, base) {
  const material = new THREE.MeshStandardMaterial({
    color: aligned ? '#d9c5a1' : '#e58a65', metalness: 0.32, roughness: 0.46
  });
  const y = base + 6;
  const r = frame.radiusAt(y / frame.height) - 0.09;
  const geometry = new THREE.BoxGeometry(isSev ? 1.0 : 0.66, isSev ? 3.5 : 2.2, 0.44);
  for (let i = 0; i < 3; i++) {
    const a = angle + (i + 0.5) * TAU / 3;
    const tab = new THREE.Mesh(geometry, material);
    tab.position.set(Math.cos(a) * r, frame.yBot + y, Math.sin(a) * r);
    tab.lookAt(0, tab.position.y, 0);
    group.add(tab);
  }
}

function buildLeaflet(frame, base, angle, material) {
  const span = 24;
  const rows = 12;
  const attachRise = 6;
  const geometry = new THREE.BufferGeometry();
  const points = new THREE.BufferAttribute(new Float32Array((span + 1) * (rows + 1) * 3), 3);
  points.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', points);
  const indices = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < span; col++) {
      const a = row * (span + 1) + col;
      const b = a + span + 1;
      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry, material);
  // The tips travel outside the bounds of their closed pose.
  mesh.frustumCulled = false;
  let current = -1;
  function setOpening(opening) {
    if (opening === current) return;
    current = opening;
    const commR = frame.radiusAt((base + attachRise) / frame.height) - 0.31;
    for (let col = 0; col <= span; col++) {
      const s = col * 2 / span - 1;
      const edge = Math.abs(s);
      const theta = angle + s * Math.PI / 3;
      const attachY = base + attachRise * s * s;
      const attachR = frame.radiusAt(attachY / frame.height) - 0.31;
      const ax = Math.cos(theta) * attachR;
      const az = Math.sin(theta) * attachR;

      const commAngle = angle + (s < 0 ? -Math.PI / 3 : Math.PI / 3);
      const closedX = Math.cos(commAngle) * commR * edge;
      const closedZ = Math.sin(commAngle) * commR * edge;
      const openTipR = attachR - 1.55 * (1 - s * s);
      const openX = Math.cos(theta) * openTipR;
      const openZ = Math.sin(theta) * openTipR;
      const tipX = THREE.MathUtils.lerp(closedX, openX, opening);
      const tipZ = THREE.MathUtils.lerp(closedZ, openZ, opening);
      const tipY = base + attachRise + 3.8 * opening * (1 - s * s);

      for (let row = 0; row <= rows; row++) {
        const t = row / rows;
        const dome = Math.sin(Math.PI * t) * (1 - s * s);
        const px = THREE.MathUtils.lerp(ax, tipX, t) + Math.cos(theta) * 0.55 * dome * (1 - opening);
        const pz = THREE.MathUtils.lerp(az, tipZ, t) + Math.sin(theta) * 0.55 * dome * (1 - opening);
        const py = THREE.MathUtils.lerp(attachY, tipY, t) - 1.1 * dome * (1 - opening);
        points.setXYZ(row * (span + 1) + col, px, frame.yBot + py, pz);
      }
    }
    points.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  setOpening(0);
  return { mesh, setOpening };
}

function addBalloon(group, center, radius, workingHalf, totalHalf, color, opacity) {
  const points = [
    [0, -totalHalf], [0.85, -totalHalf], [0.97, -totalHalf + 0.45],
    [radius * 0.78, -workingHalf - 0.8], [radius, -workingHalf],
    [radius, workingHalf], [radius * 0.78, workingHalf + 0.8],
    [0.97, totalHalf - 0.45], [0.85, totalHalf], [0, totalHalf]
  ];
  const balloon = lathe(points, new THREE.MeshPhysicalMaterial({
    color, roughness: 0.25, clearcoat: 0.75, transparent: true,
    opacity, side: THREE.DoubleSide, depthWrite: false
  }));
  balloon.position.y = center;
  group.add(balloon);
}

function cylinder(group, radius, bottom, top, material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, top - bottom, 18), material);
  mesh.position.y = (top + bottom) / 2;
  group.add(mesh);
}

export function buildTaviProsthesis(state) {
  const group = new THREE.Group();
  const leaflets = [];
  if (!state.devices.prosthesisVisible) return { group, leaflets };

  const { platform, devices, params } = state;
  const isSev = platform.id === 'sev';
  const frame = getTaviFrame(state);
  addFrame(group, frame.segments, isSev);
  addCuff(group, frame, isSev);
  const angle = params.commissuralAligned ? 0 : Math.PI / 3;
  const base = isSev ? 12.5 : 4.1;
  addCommissures(group, frame, isSev, params.commissuralAligned, angle, base);

  if (devices.expansion > 0.65) {
    const material = new THREE.MeshPhysicalMaterial({
      color: '#efd7a6', roughness: 0.46, side: THREE.DoubleSide
    });
    for (let i = 0; i < 3; i++) {
      const leaflet = buildLeaflet(frame, base, angle + i * TAU / 3, material);
      group.add(leaflet.mesh);
      leaflets.push(leaflet);
    }
  }
  return { group, leaflets };
}

export function buildProcedureHardware(state) {
  const group = new THREE.Group();
  const { devices, platform, stepIndex, params } = state;
  const marker = new THREE.MeshStandardMaterial({ color: '#e1ded3', metalness: 0.58, roughness: 0.26 });

  if (devices.pigtailVisible) {
    const shaft = [
      [7.2, 44, 4.5], [7.6, 22, 4.8], [8.4, 6.1, 5.2],
      [8.5, 3.9, 5.5], [8.1, 1.3, 5.6], [6.1, 0.7, 5.1],
      [5.2, 2.3, 4.6], [6.5, 3.65, 4.7], [7.8, 2.9, 4.8]
    ];
    const pigtail = tube(shaft, 0.42, new THREE.MeshStandardMaterial({ color: '#73d1d6', roughness: 0.51 }));
    pigtail.rotation.y = Math.atan2(5.1, 6.1) - THREE.MathUtils.degToRad(TAVI_CUSP_AZIMUTHS_DEG.NCC);
    group.add(pigtail);
  }

  if (devices.stiffWireVisible) {
    group.add(tube([
      [0, 46, 0], [0, 22, 0], [0, 0, 0], [0, -13, 0], [1.7, -20.4, 0.9],
      [0.2, -23.2, 0.6], [-3.5, -22, -0.2], [-4.5, -18.6, -1]
    ], 0.23, new THREE.MeshStandardMaterial({ color: '#d6dce5', metalness: 0.65, roughness: 0.24 })));
  }

  if (devices.bavBalloonVisible) {
    cylinder(group, 0.77, -12, 45, new THREE.MeshStandardMaterial({ color: '#475c77' }));
    addBalloon(group, 2, 8.8, 10.8, 14, '#5bb4df', 0.43);
    cylinder(group, 0.9, -8.8, -7.6, marker);
    cylinder(group, 0.9, 11.5, 12.7, marker);
  }

  if (devices.deliveryCatheterVisible) {
    const isSev = platform.id === 'sev';
    const { height, radiusAt, yBot } = getTaviFrame(state);
    const distal = stepIndex === 6 ? 10 : -params.depthMm - 1.9;
    const shaft = new THREE.MeshStandardMaterial({ color: '#677d97', roughness: 0.43, metalness: 0.18 });
    cylinder(group, 1.04, distal, 47, shaft);
    const nose = lathe([[0, -3.45], [0.63, -2.75], [1.35, -0.65], [1.5, 0], [1.04, 0.65]], shaft);
    nose.position.y = distal + 0.4;
    group.add(nose);
    if (isSev && stepIndex <= 4) {
      const capsuleBottom = yBot + (stepIndex === 3 ? -0.6 : 0.71 * height);
      const capsuleTop = yBot + height + 1.5;
      const material = new THREE.MeshStandardMaterial({
        color: '#8ba2c1', roughness: 0.45, transparent: true, opacity: 0.55,
        side: THREE.DoubleSide, depthWrite: false
      });
      group.add(lathe([
        [2.83, capsuleBottom], [3.26, capsuleBottom + 0.4], [3.26, capsuleTop - 1.0],
        [2.9, capsuleTop], [1.04, capsuleTop + 1.1]
      ], material));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.26, 0.12, 8, 48), marker);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = capsuleBottom + 0.42;
      group.add(ring);
    }
    if (!isSev && stepIndex <= 5) {
      const center = yBot + height * 0.5;
      addBalloon(group, center, radiusAt(0.5) - 0.52, 9, 13, '#639fdd', 0.37);
      cylinder(group, 1.15, center - 9.05, center - 8.35, marker);
      cylinder(group, 1.15, center + 8.35, center + 9.05, marker);
    }
  }
  return group;
}
