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

export function buildOtherThreeValves() {
  const tau = Math.PI * 2;
  const mitral = makeValve({ rx: 12.8, rz: 10.6, saddle: 1.8, angles: [-1.2, 1.75, tau - 1.2], tint: '#7baabe' });
  mitral.group.position.set(-14.5, -9.5, -20.5);
  mitral.group.rotation.set(0.25, 0, -0.18);
  const tricuspid = makeValve({ rx: 14, rz: 12.5, saddle: 1.1, angles: [-1.65, 0.72, 2.83, tau - 1.65], tint: '#79a898' });
  tricuspid.group.position.set(16.5, -10.5, -15.5);
  tricuspid.group.rotation.set(0.22, 0, 0.22);
  const pulmonary = makeValve({ rx: 10.2, rz: 10.6, saddle: 0.25, angles: [0, tau / 3, 2 * tau / 3, tau], tint: '#a59bb8', pulmonary: true });
  pulmonary.group.position.set(-18.8, 5.2, 17.5);
  pulmonary.group.rotation.set(0.55, 0, 0.35);

  const curtain = surface(24, 8, (u, v) => {
    const a = Math.PI * (1.12 + u * 0.41);
    const b = 0.35 + u * 1.35;
    const root = new THREE.Vector3(12.2 * Math.cos(a), 0, 12.2 * Math.sin(a));
    const hinge = mitral.group.localToWorld(new THREE.Vector3(12.8 * Math.cos(b), 1.8 * Math.cos(2 * b), 10.6 * Math.sin(b)));
    return root.lerp(hinge, v);
  });
  const group = new THREE.Group();
  group.add(mitral.group, tricuspid.group, pulmonary.group, new THREE.Mesh(curtain,
    new THREE.MeshStandardMaterial({ color: '#c9aea2', roughness: 0.68, side: THREE.DoubleSide })));
  return { group, avLeaves: [...mitral.leaves, ...tricuspid.leaves], pvLeaves: pulmonary.leaves };
}
