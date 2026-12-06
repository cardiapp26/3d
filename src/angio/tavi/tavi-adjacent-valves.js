import * as THREE from 'three';

function surface(columns, rows, sample) {
  const positions = [];
  const indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      positions.push(...sample(i / columns, j / rows).toArray());
      if (!i || !j) continue;
      const d = j * (columns + 1) + i;
      const a = d - columns - 2;
      indices.push(a, d - 1, d, a, d, a + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeValve({ rx, rz, saddle, angles, tint, pulmonary = false }) {
  const group = new THREE.Group();
  const leaves = [];
  const annulus = a => new THREE.Vector3(rx * Math.cos(a), saddle * Math.cos(2 * a), rz * Math.sin(a));
  const ring = Array.from({ length: 72 }, (_, i) => annulus(i * Math.PI / 36));
  group.add(new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 80, 0.68, 8, true),
    new THREE.MeshStandardMaterial({ color: tint, roughness: 0.56 })
  ));
  const tissue = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ebcfbe').lerp(new THREE.Color(tint), 0.18),
    side: THREE.DoubleSide, roughness: 0.66
  });
  for (let k = 1; k < angles.length; k++) {
    const start = angles[k - 1];
    const end = angles[k];
    const left = annulus(start);
    const right = annulus(end);
    const sample = (u, v, open) => {
      const mid = Math.sin(Math.PI * u);
      const base = annulus(start + (end - start) * u);
      const tip = u < 0.5 ? left.clone() : right.clone();
      tip.multiplyScalar(Math.abs(2 * u - 1));
      tip.lerp(base, open ? 0.73 : 0.035);
      tip.y = base.y + mid * (open ? (pulmonary ? 6.8 : -8) : (pulmonary ? 3.8 : -1.9));
      const p = base.clone().lerp(tip, v);
      p.y -= 1.65 * mid * Math.sin(Math.PI * v);
      return p;
    };
    const geo = surface(28, 10, (u, v) => sample(u, v, false));
    const open = surface(28, 10, (u, v) => sample(u, v, true));
    geo.morphAttributes.position = [open.attributes.position];
    geo.morphAttributes.normal = [open.attributes.normal];
    const leaf = new THREE.Mesh(geo, tissue);
    group.add(leaf);
    leaves.push(leaf);
  }
  return { group, leaves };
}

// Root-local frame shared with tavi-anatomy.js and tavi-fluoro.js (cusps RCC -10°, NCC 110°, LCC 230°):
// azimuth 0° is anterior, 90° patient right, 180° posterior, 270° patient left; +y runs up the root axis.
const DEG = Math.PI / 180;
const horizontal = (deg) => new THREE.Vector3(Math.cos(deg * DEG), 0, Math.sin(deg * DEG));
const RIGHT = horizontal(90);
const POSTERIOR = horizontal(180);
const LEFT = horizontal(270);
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Place a valve at a root-local azimuth / radius / height. Its local +y (atrial or arterial side) points along
 * `axis`, and its local annulus direction `refAngle` (radians) faces `facing` (projected onto the annular plane).
 */
function placeValve(group, { azimuthDeg, radius, y, axis, refAngle, facing }) {
  group.position.copy(horizontal(azimuthDeg).multiplyScalar(radius)).setY(y);
  const yAxis = axis.clone().normalize();
  const u = facing.clone().projectOnPlane(yAxis).normalize();
  const w = u.clone().cross(yAxis);
  const xAxis = u.clone().multiplyScalar(Math.cos(refAngle)).addScaledVector(w, -Math.sin(refAngle));
  const zAxis = u.clone().multiplyScalar(Math.sin(refAngle)).addScaledVector(w, Math.cos(refAngle));
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
  group.updateMatrixWorld(true);
}

const towardRoot = (azimuthDeg) => horizontal(azimuthDeg + 180);
const axisOf = (...terms) => terms.reduce((sum, [v, k]) => sum.addScaledVector(v, k), new THREE.Vector3());

export function buildOtherThreeValves() {
  const tau = Math.PI * 2;
  // Mitral: posterior-left, below the root, in fibrous continuity with the LCC/NCC. Anterior leaflet faces the root,
  // inflow (local +y, left atrial side) tilts posterior-superior so the leaflets open toward the anterolateral apex.
  const mitralAngles = [-1.2, 1.75, tau - 1.2];
  const mitral = makeValve({ rx: 12.8, rz: 10.6, saddle: 1.8, angles: mitralAngles, tint: '#7baabe' });
  placeValve(mitral.group, {
    azimuthDeg: 195, radius: 25.5, y: -8,
    axis: axisOf([UP, 1], [POSTERIOR, 0.45], [RIGHT, 0.15]),
    refAngle: (mitralAngles[0] + mitralAngles[1]) / 2, facing: towardRoot(195)
  });
  // Tricuspid: right, anterior and inferior; the septal leaflet faces the membranous septum (RCC/NCC commissure).
  const tricuspidAngles = [-1.65, 0.72, 2.83, tau - 1.65];
  const tricuspid = makeValve({ rx: 14, rz: 12.5, saddle: 1.1, angles: tricuspidAngles, tint: '#79a898' });
  placeValve(tricuspid.group, {
    azimuthDeg: 80, radius: 29, y: -12,
    axis: axisOf([UP, 1], [RIGHT, 0.4], [POSTERIOR, 0.15]),
    refAngle: (tricuspidAngles[2] + tricuspidAngles[3]) / 2, facing: towardRoot(80)
  });
  // Pulmonary: anterior-left and ~1 cm higher; the trunk runs up, back and to the left.
  const pulmonary = makeValve({ rx: 10.2, rz: 10.6, saddle: 0.25, angles: [0, tau / 3, 2 * tau / 3, tau], tint: '#a59bb8', pulmonary: true });
  placeValve(pulmonary.group, {
    azimuthDeg: -40, radius: 30, y: 10,
    axis: axisOf([UP, 1], [POSTERIOR, 0.55], [LEFT, 0.35]),
    refAngle: 0, facing: towardRoot(-40)
  });

  // Aorto-mitral curtain: from the NCC/LCC sinuses (below their commissure at ~170°) to the anterior mitral hinge.
  const [hingeStart, hingeEnd] = [mitralAngles[0] + 0.35, mitralAngles[1] - 0.35];
  const hingeAt = (b) => mitral.group.localToWorld(new THREE.Vector3(12.8 * Math.cos(b), 1.8 * Math.cos(2 * b), 10.6 * Math.sin(b)));
  const rootAt = (a) => new THREE.Vector3(12.2 * Math.cos(a), 0, 12.2 * Math.sin(a));
  const [rootStart, rootEnd] = [140 * DEG, 205 * DEG];
  // Run the hinge in the same spatial direction as the root arc so the curtain never twists.
  const sameWay = hingeAt(hingeStart).distanceTo(rootAt(rootStart)) <= hingeAt(hingeEnd).distanceTo(rootAt(rootStart));
  const curtain = surface(24, 8, (u, v) => {
    const b = sameWay ? hingeStart + (hingeEnd - hingeStart) * u : hingeEnd + (hingeStart - hingeEnd) * u;
    return rootAt(rootStart + (rootEnd - rootStart) * u).lerp(hingeAt(b), v);
  });
  const group = new THREE.Group();
  group.add(mitral.group, tricuspid.group, pulmonary.group, new THREE.Mesh(curtain,
    new THREE.MeshStandardMaterial({ color: '#c9aea2', roughness: 0.68, side: THREE.DoubleSide })));
  return { group, avLeaves: [...mitral.leaves, ...tricuspid.leaves], pvLeaves: pulmonary.leaves };
}
