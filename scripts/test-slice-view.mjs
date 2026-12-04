import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  SLICE_AXES,
  axisBasis,
  computeSliceBounds,
  slicePlaneFor,
  sliceCameraPose,
  inwardNormals2D,
  createSliceCaps
} from '../src/slice-view.js';

// 1. All 3 axes produce orthonormal bases, and flip negates the clipping normal.
for (const axis of SLICE_AXES) {
  const a = axisBasis(axis, false);
  const b = axisBasis(axis, true);
  assert.ok(Math.abs(a.normal.length() - 1) < 1e-6, `${axis} normal unit length`);
  assert.ok(Math.abs(a.u.dot(a.v)) < 1e-6, `${axis} u perp v`);
  assert.ok(Math.abs(a.u.dot(a.normal)) < 1e-6, `${axis} u perp normal`);
  assert.ok(Math.abs(a.v.dot(a.normal)) < 1e-6, `${axis} v perp normal`);
  assert.ok(a.normal.clone().add(b.normal).length() < 1e-6, `${axis} flip reverses normal`);
}

// 2. Plane position sweeps monotonically across bounds and clamps safely.
const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.5, 24, 16), new THREE.MeshBasicMaterial());
sphere.userData.id = 'lv';
const bounds = computeSliceBounds([sphere]);
const low = slicePlaneFor({ axis: 'axial', position: 0.2, flip: false, bounds });
const mid = slicePlaneFor({ axis: 'axial', position: 0.5, flip: false, bounds });
const high = slicePlaneFor({ axis: 'axial', position: 0.8, flip: false, bounds });
assert.ok(low.value < mid.value && mid.value < high.value, 'axial sweep increases Y');
assert.ok(low.offsetMm < 0 && Math.abs(mid.offsetMm) <= 2 && high.offsetMm > 0, 'schematic mm offset centered at 0');
assert.ok(mid.plane.distanceToPoint(new THREE.Vector3(0, -1, 0)) > 0, 'axial default keeps inferior');
assert.ok(mid.plane.distanceToPoint(new THREE.Vector3(0, 1, 0)) < 0, 'axial default clips superior');

const flipped = slicePlaneFor({ axis: 'axial', position: 0.5, flip: true, bounds });
assert.ok(flipped.plane.distanceToPoint(new THREE.Vector3(0, 1, 0)) > 0, 'axial flipped keeps superior');

// 3. Inward normal orientation stays inward regardless of outward/inward triangle winding.
const ring = [];
const outwardSides = [];
const inwardSides = [];
for (let i = 0; i <= 16; i++) {
  const th = (i / 16) * Math.PI * 2;
  ring.push([Math.cos(th), Math.sin(th)]);
  if (i < 16) {
    const midTh = ((i + 0.5) / 16) * Math.PI * 2;
    outwardSides.push([Math.cos(midTh), Math.sin(midTh), 0]);
    inwardSides.push([-Math.cos(midTh), -Math.sin(midTh), 0]);
  }
}
const nFromOut = inwardNormals2D(ring, outwardSides, true);
const nFromIn = inwardNormals2D(ring, inwardSides, true);
for (let i = 0; i < 16; i++) {
  const dotOut = ring[i][0] * nFromOut[i][0] + ring[i][1] * nFromOut[i][1];
  const dotIn = ring[i][0] * nFromIn[i][0] + ring[i][1] * nFromIn[i][1];
  assert.ok(dotOut < -0.9, `outward-wound contour extrudes inward (${dotOut})`);
  assert.ok(dotIn < -0.9, `inward-wound contour also extrudes inward (${dotIn})`);
}

// 4. Slice caps build wall bands across all 3 orthogonal axes on a real 3D mesh.
const root = new THREE.Group();
const caps = createSliceCaps({ parent: root });
for (const axis of SLICE_AXES) {
  const info = slicePlaneFor({ axis, position: 0.5, flip: false, bounds });
  const summary = caps.update({
    plane: info.plane,
    planePoint: info.planePoint,
    basis: info.basis,
    items: [{ mesh: sphere, id: 'lv' }]
  });
  assert.equal(summary.structures, 1, `${axis}: 1 structure cut`);
  assert.ok(summary.contours >= 1, `${axis}: >= 1 contour`);
  assert.ok(summary.points >= 12, `${axis}: >= 12 contour points`);
  const pose = sliceCameraPose({ axis, flip: false, center: bounds.center });
  assert.ok(pose.position.distanceTo(pose.target) > 4, `${axis}: valid camera framing`);
}
caps.dispose();
assert.equal(root.children.length, 0, 'dispose cleans up cap group');

console.log('PASS slice-view: 3 orthogonal axes, inward normal voting, wall cap generation and cleanup');
