// Three.js meshes of the virtual coronary page: vessel tubes with tapering calibre and lesion
// narrowing, lesion marker rings, the translucent epicardial shell and the aortic root.
// Geometry is built from the same model points the cine uses (mirrored by toScene).

import * as THREE from 'three';
import { toScene } from './virtual-camera.js';
import { surfacePoint, shellTop } from './virtual-surface.js';
import { UNITS_PER_MM } from './virtual-build.js';
import { AORTA_PATH } from '../fluoro-thorax-geometry.js';

/** Tubes are drawn this much thicker than true calibre so small branches stay visible (designed). */
export const DISPLAY_RADIUS_SCALE = 1.5;
const MIN_RADIUS = 0.012;
/** Half length of a drawn lesion throat and of each shoulder (model units). */
const LESION_THROAT = 0.035;
const LESION_SHOULDER = 0.08;
/** Narrowest drawn lumen fraction (a 99 % lesion stays a visible thread; occlusion closes). */
const MIN_RESIDUAL = 0.14;
const OCCLUSION_RESIDUAL = 0.02;
const SHELL_THETA_STEPS = 72;
const SHELL_T_STEPS = 56;
const AORTIC_RADIUS = 0.42;
const AORTIC_POINTS = 2;

const v3 = p => new THREE.Vector3(...toScene(p));

function lesionFactor(s, sL, residual) {
  const d = Math.abs(s - sL);
  if (d <= LESION_THROAT) return residual;
  if (d >= LESION_THROAT + LESION_SHOULDER) return 1;
  const k = (d - LESION_THROAT) / LESION_SHOULDER;
  return residual + (1 - residual) * (1 - Math.cos(Math.PI * k)) / 2;
}

function residualOf(pct) {
  if (pct >= 100) return OCCLUSION_RESIDUAL;
  return Math.max(MIN_RESIDUAL, 1 - pct / 100);
}

/**
 * Tube of one vessel: radius tapers from caliberMm to caliberEndMm and narrows at a lesion.
 * @param {object} vessel
 * @param {{posFraction:number, pct:number}|null} lesion
 * @param {THREE.Material} material
 * @returns {THREE.Mesh}
 */
export function buildVesselTube(vessel, lesion, material) {
  const curve = new THREE.CatmullRomCurve3(vessel.points.map(v3), false, 'centripetal');
  const length = curve.getLength();
  const tubular = Math.max(12, Math.min(260, vessel.points.length * 3));
  const radial = vessel.caliberMm >= 2 ? 10 : 7;
  const geo = new THREE.TubeGeometry(curve, tubular, 1, radial, false);
  const r0 = Math.max(MIN_RADIUS, (vessel.caliberMm / 2) * UNITS_PER_MM * DISPLAY_RADIUS_SCALE);
  const endMm = vessel.caliberEndMm ?? vessel.caliberMm * 0.7;
  const r1 = Math.max(MIN_RADIUS, (endMm / 2) * UNITS_PER_MM * DISPLAY_RADIUS_SCALE);
  const pos = geo.attributes.position;
  const centre = new THREE.Vector3();
  const p = new THREE.Vector3();
  const residual = lesion ? residualOf(lesion.pct) : 1;
  for (let i = 0; i <= tubular; i++) {
    const u = i / tubular;
    curve.getPointAt(u, centre);
    const k = (r0 + (r1 - r0) * u) * (lesion ? lesionFactor(u * length, lesion.posFraction * length, residual) : 1);
    for (let j = 0; j <= radial; j++) {
      const idx = i * (radial + 1) + j;
      p.fromBufferAttribute(pos, idx).sub(centre).multiplyScalar(k).add(centre);
      pos.setXYZ(idx, p.x, p.y, p.z);
    }
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  mesh.userData = { vesselId: vessel.id, curveLength: length };
  return mesh;
}

/**
 * Red marker ring around a lesion.
 * @param {object} vessel
 * @param {number} posFraction
 * @param {THREE.Material} material
 * @returns {THREE.Mesh}
 */
export function buildLesionRing(vessel, posFraction, material) {
  const curve = new THREE.CatmullRomCurve3(vessel.points.map(v3), false, 'centripetal');
  const at = curve.getPointAt(posFraction);
  const tangent = curve.getTangentAt(posFraction);
  const radius = Math.max(0.05, (vessel.caliberMm / 2) * UNITS_PER_MM * DISPLAY_RADIUS_SCALE * 1.9);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.16, 8, 28), material);
  ring.position.copy(at);
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
  ring.userData = { vesselId: vessel.id, marker: true };
  return ring;
}

/**
 * Translucent epicardial shell of the parametric surface (virtual-surface.js).
 * @param {THREE.Material} material
 * @returns {THREE.Mesh}
 */
export function buildShell(material) {
  const positions = [];
  const index = [];
  for (let i = 0; i <= SHELL_THETA_STEPS; i++) {
    const theta = (i / SHELL_THETA_STEPS) * Math.PI * 2 - Math.PI;
    const top = shellTop(theta);
    for (let j = 0; j <= SHELL_T_STEPS; j++) {
      const t = top + (0.999 - top) * (j / SHELL_T_STEPS);
      positions.push(...toScene(surfacePoint(theta, t, -0.01)));
    }
  }
  const row = SHELL_T_STEPS + 1;
  for (let i = 0; i < SHELL_THETA_STEPS; i++) {
    for (let j = 0; j < SHELL_T_STEPS; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

/**
 * Short stump of the ascending aorta (the thorax layer's aortic path) to show the ostia.
 * @param {THREE.Material} material
 * @returns {THREE.Mesh}
 */
export function buildAorticRoot(material) {
  const curve = new THREE.CatmullRomCurve3(AORTA_PATH.slice(0, AORTIC_POINTS).map(v3));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 24, AORTIC_RADIUS, 24, false), material);
}

/**
 * Disposes every geometry under a group and empties it (materials are shared and kept).
 * @param {THREE.Group} group
 */
export function clearGroup(group) {
  for (const child of [...group.children]) {
    child.traverse(o => o.geometry?.dispose());
    group.remove(child);
  }
}
