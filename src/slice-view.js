import * as THREE from 'three';
import { sectionMeshes } from './echo-section.js';

/**
 * General 3-plane cross-section (Axial / Coronal / Sagittal) with inward
 * schematic wall-thickness bands for single-surface atlas meshes.
 *
 * Unlike rvot-cap.js (which offsets points toward a single global centroid and
 * assumes an axial plane), this module handles all three orthogonal axes and
 * offsets each cut contour along its local in-plane surface normal (from
 * echo-section.js `sides`), oriented inward via signed radial voting so concave
 * chambers (RV crescent, atria) stay clean without self-intersection.
 */
export const SLICE_AXES = ['axial', 'coronal', 'sagittal'];

// Schematic visual wall thicknesses in normalized heart units (~3.3 units ~ 110 mm).
// Illustrative teaching wall bands, not measured myocardial thickness.
export const SLICE_WALL_WIDTH = {
  lv: 0.082,
  rv: 0.044,
  la: 0.032,
  ra: 0.030,
  aorta: 0.030,
  pa: 0.026,
  svc: 0.022,
  ivc: 0.022,
  lspv: 0.020,
  lipv: 0.020,
  rspv: 0.020,
  ripv: 0.020
};

export const SLICE_WALL_COLORS = {
  lv: '#8f1918',
  rv: '#9c201e',
  la: '#a62927',
  ra: '#9d2523',
  aorta: '#b33b33',
  pa: '#52809b',
  svc: '#436e88',
  ivc: '#436e88',
  lspv: '#a0423d',
  lipv: '#a0423d',
  rspv: '#a0423d',
  ripv: '#a0423d'
};

export const SLICE_CAP_IDS = Object.keys(SLICE_WALL_WIDTH);

const SCHEMATIC_HEART_MM = 110;
const CAP_LIFT = 0.004;

/**
 * Orthonormal basis for each anatomical slice axis.
 * `normal` points toward the KEPT side of Three.js's clipping plane
 * (`plane.distanceToPoint(p) >= 0` is kept; `< 0` is clipped away).
 */
export function axisBasis(axis = 'axial', flip = false) {
  const s = flip ? -1 : 1;
  if (axis === 'coronal') {
    // Default (flip=false): keep posterior (-Z), cut away anterior (+Z) so the
    // viewer looks from the front straight into the 4 chambers.
    return {
      coord: 'z',
      normal: new THREE.Vector3(0, 0, -s),
      u: new THREE.Vector3(1, 0, 0),
      v: new THREE.Vector3(0, 1, 0)
    };
  }
  if (axis === 'sagittal') {
    // Default (flip=false): keep patient's right (-X), cut away left (+X) so
    // looking from patient's left (+X) opens the left chambers and septum.
    return {
      coord: 'x',
      normal: new THREE.Vector3(-s, 0, 0),
      u: new THREE.Vector3(0, 0, 1),
      v: new THREE.Vector3(0, 1, 0)
    };
  }
  // Axial default (flip=false): keep inferior (-Y), cut away superior (+Y) so
  // looking from above reveals the chambers and papillary muscles.
  return {
    coord: 'y',
    normal: new THREE.Vector3(0, -s, 0),
    u: new THREE.Vector3(1, 0, 0),
    v: new THREE.Vector3(0, 0, 1)
  };
}

/**
 * Compute world-space clipping bounds across the supplied chamber/vessel meshes.
 */
export function computeSliceBounds(meshes) {
  const box = new THREE.Box3();
  for (const m of meshes || []) {
    if (!m?.geometry?.attributes?.position) continue;
    box.expandByObject(m);
  }
  if (box.isEmpty()) {
    return {
      min: { x: -1.4, y: -1.6, z: -1.3 },
      max: { x: 1.4, y: 1.8, z: 1.3 },
      center: new THREE.Vector3(0, 0.1, 0),
      spanY: 3.4
    };
  }
  const center = box.getCenter(new THREE.Vector3());
  const pad = 0.04;
  return {
    min: { x: box.min.x - pad, y: box.min.y - pad, z: box.min.z - pad },
    max: { x: box.max.x + pad, y: box.max.y + pad, z: box.max.z + pad },
    center,
    spanY: Math.max(0.5, box.max.y - box.min.y)
  };
}

/**
 * Build the Three.js clipping plane and schematic mm offset for an axis,
 * normalized position in [0, 1] (0 = bottom/posterior/right, 1 = top/anterior/left),
 * and keep-side flip flag.
 */
export function slicePlaneFor({ axis = 'axial', position = 0.5, flip = false, bounds }) {
  const b = bounds || computeSliceBounds([]);
  const basis = axisBasis(axis, flip);
  const t = THREE.MathUtils.clamp(Number(position) || 0, 0.02, 0.98);
  const lo = b.min[basis.coord];
  const hi = b.max[basis.coord];
  const value = lo + (hi - lo) * t;
  const planePoint = b.center.clone();
  planePoint[basis.coord] = value;
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(basis.normal, planePoint);
  const mmPerUnit = SCHEMATIC_HEART_MM / Math.max(0.5, b.spanY);
  const offsetMm = Math.round((value - b.center[basis.coord]) * mmPerUnit);
  return { plane, planePoint, basis, value, t, offsetMm };
}

/**
 * Recommended camera offset direction and distance to inspect a slice en-face.
 */
export function sliceCameraPose({ axis = 'axial', flip = false, center }) {
  const target = (center || new THREE.Vector3(0, 0.2, 0)).clone();
  const s = flip ? -1 : 1;
  let offset;
  if (axis === 'coronal') {
    offset = new THREE.Vector3(0, 0.25, 6.8 * s);
  } else if (axis === 'sagittal') {
    offset = new THREE.Vector3(6.6 * s, 0.35, 1.3);
  } else {
    // Axial: elevated oblique view looking into the open cross-section.
    offset = new THREE.Vector3(0, 5.1 * s, 3.9);
  }
  return { target, position: target.clone().add(offset) };
}

/**
 * Determine inward offset direction per vertex of a 2D cut contour using its
 * per-segment normals (`sides` from echo-section.js). Falls back cleanly to
 * segment tangents if `sides` is absent.
 */
export function inwardNormals2D(points, sides = null, closed = false) {
  const n = points.length;
  if (n < 2) return [];
  const segNormals = [];
  for (let i = 0; i + 1 < n; i++) {
    if (sides && sides[i]) {
      segNormals.push([sides[i][0], sides[i][1]]);
    } else {
      const dx = points[i + 1][0] - points[i][0];
      const dy = points[i + 1][1] - points[i][1];
      const len = Math.hypot(dx, dy) || 1;
      segNormals.push([-dy / len, dx / len]);
    }
  }
  // Vote on whether `segNormals` points outward (away from contour centroid)
  // or inward, so we always extrude inward into the chamber lumen regardless
  // of mesh triangle winding.
  let cx = 0, cy = 0;
  for (let i = 0; i < n; i++) { cx += points[i][0]; cy += points[i][1]; }
  cx /= n; cy /= n;
  let vote = 0;
  for (let i = 0; i < segNormals.length; i++) {
    const mx = 0.5 * (points[i][0] + points[i + 1][0]) - cx;
    const my = 0.5 * (points[i][1] + points[i + 1][1]) - cy;
    vote += mx * segNormals[i][0] + my * segNormals[i][1];
  }
  // If vote >= 0, segNormals point outward -> negate to step inward.
  const inwardSign = vote >= 0 ? -1 : 1;

  const out = [];
  for (let i = 0; i < n; i++) {
    let nx = 0, ny = 0;
    const prevIdx = i > 0 ? i - 1 : (closed ? segNormals.length - 1 : -1);
    const nextIdx = i < segNormals.length ? i : (closed ? 0 : -1);
    if (prevIdx >= 0) { nx += segNormals[prevIdx][0]; ny += segNormals[prevIdx][1]; }
    if (nextIdx >= 0) { nx += segNormals[nextIdx][0]; ny += segNormals[nextIdx][1]; }
    const len = Math.hypot(nx, ny);
    if (len > 1e-5) {
      out.push([(nx / len) * inwardSign, (ny / len) * inwardSign]);
    } else {
      const rx = cx - points[i][0], ry = cy - points[i][1];
      const rlen = Math.hypot(rx, ry) || 1;
      out.push([rx / rlen, ry / rlen]);
    }
  }
  return out;
}

function buildWallBandGeometry(contours, frame, width, colorHex) {
  const pos = [];
  const col = [];
  const idx = [];
  const outerCol = new THREE.Color(colorHex);
  const innerCol = outerCol.clone().multiplyScalar(0.74);
  const to3 = (x, y) => [
    frame.origin.x + frame.u.x * x + frame.v.x * y,
    frame.origin.y + frame.u.y * x + frame.v.y * y,
    frame.origin.z + frame.u.z * x + frame.v.z * y
  ];

  for (const contour of contours) {
    const pts = contour.points;
    const n = pts.length;
    if (n < 3) continue;
    const normals = inwardNormals2D(pts, contour.sides, contour.closed);
    // Clamp miter width so tiny contours (e.g. vessel tips) never invert.
    let cx = 0, cy = 0;
    for (let i = 0; i < n; i++) { cx += pts[i][0]; cy += pts[i][1]; }
    cx /= n; cy /= n;
    let meanR = 0;
    for (let i = 0; i < n; i++) meanR += Math.hypot(pts[i][0] - cx, pts[i][1] - cy);
    meanR /= n;
    const w = Math.min(width, Math.max(0.012, meanR * 0.42));

    const base = pos.length / 3;
    for (let i = 0; i < n; i++) {
      const [px, py] = pts[i];
      const [nx, ny] = normals[i];
      const qx = px + nx * w;
      const qy = py + ny * w;
      pos.push(...to3(px, py), ...to3(qx, qy));
      col.push(outerCol.r, outerCol.g, outerCol.b, innerCol.r, innerCol.g, innerCol.b);
    }
    for (let i = 0; i + 1 < n; i++) {
      const a = base + 2 * i;
      const b = a + 2;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildRimLinesGeometry(contours, frame) {
  const pos = [];
  const to3 = (x, y) => [
    frame.origin.x + frame.u.x * x + frame.v.x * y,
    frame.origin.y + frame.u.y * x + frame.v.y * y,
    frame.origin.z + frame.u.z * x + frame.v.z * y
  ];
  for (const contour of contours) {
    const pts = contour.points;
    for (let i = 0; i + 1 < pts.length; i++) {
      pos.push(...to3(pts[i][0], pts[i][1]), ...to3(pts[i + 1][0], pts[i + 1][1]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

function meshSectionItem(mesh) {
  const g = mesh.geometry;
  mesh.updateWorldMatrix(true, false);
  return {
    id: mesh.userData.id,
    positions: g.attributes.position.array,
    index: g.index?.array || null,
    matrix: mesh.matrixWorld.elements,
    key: g
  };
}

/**
 * Manages the 3D cross-section wall-band caps and crisp rim contours for the
 * general Axial / Coronal / Sagittal Slice View.
 */
export function createSliceCaps({ parent }) {
  const group = new THREE.Group();
  group.name = '3-plane slice caps';
  group.visible = false;
  parent.add(group);

  const bandMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  });
  const rimMaterial = new THREE.LineBasicMaterial({
    color: 0xd8463e,
    transparent: true,
    opacity: 0.72
  });

  let summary = { structures: 0, contours: 0, points: 0 };

  function clearChildren() {
    for (const child of [...group.children]) {
      child.geometry?.dispose();
      group.remove(child);
    }
  }

  function update({ plane, planePoint, basis, items }) {
    clearChildren();
    // Place the cap fractionally inside the kept half so the clipping plane never culls it.
    const origin = plane.projectPoint(planePoint, new THREE.Vector3()).addScaledVector(basis.normal, CAP_LIFT);
    const frame = {
      origin,
      u: basis.u,
      v: basis.v,
      image: {
        origin: origin.toArray(),
        lateral: basis.u.toArray(),
        beam: basis.v.toArray(),
        normal: basis.normal.toArray()
      }
    };

    let structures = 0;
    let totalContours = 0;
    let totalPoints = 0;
    const allContours = [];

    for (const { mesh, id, width, color, clipPlanes = [] } of items) {
      const cut = sectionMeshes([meshSectionItem(mesh)], frame.image, { minLength: 0.04 });
      const activeContours = clipPlanes.length
        ? cut.contours.filter(contour => {
            const pts = contour.points;
            if (!pts.length) return false;
            let cx = 0, cy = 0;
            for (const p of pts) { cx += p[0]; cy += p[1]; }
            cx /= pts.length; cy /= pts.length;
            const worldPt = new THREE.Vector3(
              frame.origin.x + frame.u.x * cx + frame.v.x * cy,
              frame.origin.y + frame.u.y * cx + frame.v.y * cy,
              frame.origin.z + frame.u.z * cx + frame.v.z * cy
            );
            return clipPlanes.every(cp => cp.distanceToPoint(worldPt) >= -0.02);
          })
        : cut.contours;
      if (!activeContours.length) continue;
      structures++;
      totalContours += activeContours.length;
      totalPoints += activeContours.reduce((s, c) => s + c.points.length, 0);
      allContours.push(...activeContours);

      const geom = buildWallBandGeometry(activeContours, frame, width ?? SLICE_WALL_WIDTH[id] ?? 0.036, color ?? SLICE_WALL_COLORS[id] ?? '#8f1918');
      const bandMesh = new THREE.Mesh(geom, bandMaterial);
      bandMesh.name = `Slice cap (${id})`;
      bandMesh.renderOrder = 3;
      group.add(bandMesh);
    }

    if (allContours.length) {
      const rim = new THREE.LineSegments(buildRimLinesGeometry(allContours, frame), rimMaterial);
      rim.name = 'Slice rim highlight';
      rim.renderOrder = 4;
      group.add(rim);
    }

    summary = { structures, contours: totalContours, points: totalPoints };
    return { ...summary };
  }

  function setVisible(on) {
    group.visible = Boolean(on);
  }

  function dispose() {
    clearChildren();
    bandMaterial.dispose();
    rimMaterial.dispose();
    group.removeFromParent();
  }

  return {
    group,
    update,
    setVisible,
    getSummary: () => ({ ...summary, visible: group.visible }),
    dispose
  };
}
