import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tubeComponents, arteryTree, diagonalSpecs, trunkPoint } from './coronary-branches.js';
import { taperedTube } from './coronary-pda.js';
import { createTissueMaterial } from './heart-materials.js';

/*
 * Schematic diagonal branches (D1, D2) of the LAD. The atlas LAD gives off
 * its LV-side branches as short stubs that stay in the interventricular
 * groove, so the anterolateral LV wall shows no diagonal. Here each diagonal
 * starts on the LAD trunk (takeoffs and names: diagonalSpecs; D1 continues
 * the first atlas diagonal in the proximal-to-mid LAD, D2 leaves the mid
 * LAD), leaves it at an acute angle and runs over the anterolateral LV wall
 * toward the lateral wall. The course is marched along the epicardium: at
 * each step the heading lies an angle from apexward (the LV long axis, LV
 * centre to the LAD tip) toward circumferential (around the LV, away from
 * the septum), in the local tangent plane of the LV surface, and each point
 * is lifted by the vessel radius. The angle opens along the vessel (acute
 * takeoff, then bending toward the lateral wall) and meanders gently, so the
 * course curves like an epicardial artery instead of running straight. Each
 * diagonal gives a few small side twigs to the LV wall, alternating sides,
 * marched on the surface the same way. D1 is the longer.
 * Teaching geometry, not segmented anatomy (provenance 'schematic'). The mesh
 * is registered as part of the LAD (id 'lad'), so it beats, fills, hides and
 * is named with it; userData.branches names each tube (hover / click).
 * Geometry: the atlas's baked frame (heart-local coordinates).
 */
const deg = THREE.MathUtils.degToRad;
const HEADING_ANGLE = deg(50);             // default heading of diagonalHeading
const TAKEOFF_ANGLE = deg(36);             // heading at the takeoff...
const BEND = deg(24);                      // ...opening by this much toward the tip (curving laterally)
const MEANDER = deg(14);                   // gentle tortuosity amplitude of the heading
const MEANDER_WAVES = [0.5, 0.21];         // its two wavelengths (heart units)
const REACH = [0.42, 0.34];                // length as a fraction of the LAD (D1, D2)
const RADIUS = [[0.012, 0.005], [0.0105, 0.0045]];
// Side twigs per diagonal: where they leave (fraction of the parent), which side (+1 lateral/basal,
// -1 apical), their angle to the parent and length (fraction of the LAD).
const TWIGS = [
  [{ at: 0.28, side: -1, angle: deg(42), reach: 0.08 }, { at: 0.5, side: 1, angle: deg(38), reach: 0.1 }, { at: 0.74, side: -1, angle: deg(40), reach: 0.07 }],
  [{ at: 0.35, side: 1, angle: deg(40), reach: 0.08 }, { at: 0.66, side: -1, angle: deg(42), reach: 0.06 }]
];
const TWIG_RADIUS = [0.0058, 0.003];
const TWIG_MEANDER = deg(18);
const STEP = 0.04;
const PATCH = 0.08;                        // surface patch radius for the local tangent plane
const TURN = 0.5;                          // per-step blend toward the local heading (smooth course)
const LIFT = 0.9;                          // centreline height above the surface, in radii

const centreOf = (m) => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.getCenter(new THREE.Vector3()); };

/** LV epicardial samples with outward normals (normals oriented away from the LV centre). */
export function lvSurface(lv) {
  const g = lv.geometry;
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, centre = centreOf(lv);
  const points = [], normals = [];
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const nv = new THREE.Vector3().fromBufferAttribute(n, i).normalize();
    if (nv.dot(v.clone().sub(centre)) < 0) nv.negate();
    points.push(v); normals.push(nv);
  }
  return { points, normals, centre };
}

/** Local tangent plane of the surface near `p`: { point, normal } (patch centroid and mean normal). */
export function tangentPlane(surface, p) {
  const { points, normals } = surface;
  let best = 0, bestD = Infinity;
  for (let i = 0; i < points.length; i++) { const d = points[i].distanceToSquared(p); if (d < bestD) { bestD = d; best = i; } }
  const anchor = points[best], r2 = PATCH * PATCH;
  const point = new THREE.Vector3(), normal = new THREE.Vector3();
  let count = 0;
  for (let i = 0; i < points.length; i++) {
    if (points[i].distanceToSquared(anchor) > r2 || normals[i].dot(normals[best]) < 0.5) continue;
    point.add(points[i]); normal.add(normals[i]); count++;
  }
  return { point: point.divideScalar(count), normal: normal.normalize() };
}

/** `p` moved onto the tangent plane near it, lifted `height` along the normal. */
function onSurface(surface, p, height) {
  const { point, normal } = tangentPlane(surface, p);
  return { position: p.clone().addScaledVector(normal, height - p.clone().sub(point).dot(normal)), normal };
}

/**
 * Diagonal heading at a surface point with normal `normal`: `angle` from
 * apexward (`axis` in the tangent plane) toward circumferential, on the side
 * `sign` (+1 or -1) of the axis.
 */
export function diagonalHeading(axis, normal, sign, angle = HEADING_ANGLE) {
  const down = axis.clone().addScaledVector(normal, -axis.dot(normal)).normalize();
  const around = new THREE.Vector3().crossVectors(normal, down).multiplyScalar(sign);
  return down.multiplyScalar(Math.cos(angle)).addScaledVector(around, Math.sin(angle)).normalize();
}

/** Gentle meander of a heading (radians) at arc length `s`: two sine waves, phase `phase`, eased in from the takeoff. */
export function meander(s, amplitude, phase) {
  const [a, b] = MEANDER_WAVES;
  const wave = (Math.sin((2 * Math.PI * s) / a + phase) + 0.5 * Math.sin((2 * Math.PI * s) / b + 2.3 * phase)) / 1.5;
  const ramp = Math.min(1, s / 0.15);
  return amplitude * wave * ramp;
}

/**
 * Course over the surface: from `start`, `length` long. `headingAt(normal, s)`
 * gives the wanted heading at arc length `s` (a unit vector); the course
 * turns smoothly toward it. Returns the centreline points.
 */
export function marchOnSurface(surface, start, headingAt, length, height) {
  const out = [start.clone()];
  let { position: p, normal: n } = onSurface(surface, start, height);
  const d = headingAt(n, 0).clone();
  for (let walked = 0; walked < length; walked += STEP) {
    ({ position: p, normal: n } = onSurface(surface, p.clone().addScaledVector(d, STEP), height));
    out.push(p.clone());
    d.lerp(headingAt(n, walked + STEP), TURN).addScaledVector(n, -d.dot(n)).normalize();
  }
  return out;
}

const smooth = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };

/** Heading function of a diagonal: acute at the takeoff, opening toward the lateral wall, meandering. */
function diagonalCourse(axis, sign, length, phase) {
  return (n, s) => diagonalHeading(axis, n, sign, TAKEOFF_ANGLE + BEND * smooth(s / length) + meander(s, MEANDER, phase));
}

/** Heading function of a twig: the parent direction turned `angle` about the normal, meandering. */
function twigCourse(direction, angle, phase) {
  return (n, s) => {
    const d = direction.clone().addScaledVector(n, -direction.dot(n)).normalize();
    return d.applyAxisAngle(n, angle + meander(s, TWIG_MEANDER, phase));
  };
}

/** Tube along points, tapering r0 to r1. */
function tubeAlong(path, [r0, r1], radial) {
  const curve = new THREE.CatmullRomCurve3(path, false, 'centripetal');
  return { curve, geometry: taperedTube(curve, Math.max(24, path.length * 3), (u) => THREE.MathUtils.lerp(r0, r1, u), radial) };
}

/** Side of the LV long axis away from the septum, for a surface normal `normal`: +1 or -1 for diagonalHeading. */
export function lateralSign(axis, normal, towardLv) {
  return new THREE.Vector3().crossVectors(normal, axis).dot(towardLv) >= 0 ? 1 : -1;
}

/**
 * Build the schematic D1 and D2. `diagonals`: diagonalSpecs of the LAD as
 * placed (computed here when omitted). Returns the mesh (not yet registered)
 * or null when the LAD, LV, RV or left main is missing.
 * userData.centerlines: per diagonal, its centreline points (takeoff to tip);
 * userData.twigs: [{ parent, points }] the side twig centrelines;
 * userData.takeoffs: takeoffs as fractions of the LAD.
 */
export function buildSchematicDiagonals({ lad, lv, rv, lm, diagonals = null }) {
  if (!lad || !lv || !rv || !lm) return null;
  const comps = tubeComponents(lad.geometry);
  if (!comps.length) return null;
  const tree = arteryTree(comps, centreOf(lm));
  const towardLv = centreOf(lv).sub(centreOf(rv)).normalize();
  const surface = lvSurface(lv);
  const axis = tree.trunk.rings.at(-1).clone().sub(surface.centre).normalize();
  const total = tree.arc.at(-1);
  const specs = (diagonals?.length ? diagonals : diagonalSpecs(tree, towardLv)).slice(0, RADIUS.length);
  // parts: { geometry, row } with row the index of its name in `rows` (diagonals first, then their twigs).
  const parts = [], centerlines = [], twigLines = [], rows = specs.map((d) => d.name);
  specs.forEach(({ fraction, name }, i) => {
    const start = trunkPoint(tree, fraction * total);
    const sign = lateralSign(axis, tangentPlane(surface, start).normal, towardLv);
    const length = REACH[i] * total;
    const path = marchOnSurface(surface, start, diagonalCourse(axis, sign, length, 1.1 + 2.4 * i), length, RADIUS[i][0] * LIFT);
    const { curve, geometry } = tubeAlong(path, RADIUS[i], 10);
    parts.push({ geometry, row: i });
    centerlines.push(curve.getSpacedPoints(48));
    const side = { tr: `${name.abbr} yan dalı`, en: `Side branch of ${name.abbr}`, abbr: name.abbr };
    const sideRow = rows.push(side) - 1;
    TWIGS[i]?.forEach((twig, k) => {
      const from = curve.getPointAt(twig.at);
      const course = twigCourse(curve.getTangentAt(twig.at), twig.side * sign * twig.angle, 0.7 + 1.9 * k + i);
      const twigPath = marchOnSurface(surface, from, course, twig.reach * total, TWIG_RADIUS[0] * LIFT);
      const tube = tubeAlong(twigPath, TWIG_RADIUS, 8);
      parts.push({ geometry: tube.geometry, row: sideRow });
      twigLines.push({ parent: i, points: tube.curve.getSpacedPoints(16) });
    });
  });
  const flat = parts.map((part) => part.geometry.toNonIndexed());
  const byVertex = new Int16Array(flat.reduce((n, g) => n + g.attributes.position.count, 0));
  let offset = 0;
  flat.forEach((g, i) => { byVertex.fill(parts[i].row, offset, offset + g.attributes.position.count); offset += g.attributes.position.count; });
  const geometry = mergeGeometries(flat, false);
  parts.forEach((part) => part.geometry.dispose());
  flat.forEach((g) => g.dispose());
  geometry.computeVertexNormals();
  const color = lad.userData?.color ?? 0xce7240;
  const mesh = new THREE.Mesh(geometry, createTissueMaterial(color, 'artery'));
  mesh.name = 'Diagonal branches of the LAD (schematic)';
  mesh.userData = {
    id: 'lad', layer: 'coronaries', system: 'left', color, provenance: 'schematic', nativeCoronary: true,
    branches: { names: rows, byVertex }, centerlines, twigs: twigLines, takeoffs: specs.map((d) => +d.fraction.toFixed(3))
  };
  return mesh;
}
