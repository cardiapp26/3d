/**
 * Wall map of the left ventricle: cavity radius and outer radius around the
 * long axis, per level and sector, measured once from the rest meshes. It
 * gives the deformation field its depth in the wall, so the wall thickens in
 * systole, and it is the frame in which the muscle fibres are laid out.
 *
 * Pure numeric code (no Three.js). Radii are taken from a centre line that
 * runs through the cavity; the line meets the measured axis at the valve
 * orifice and at the apex, so both stay where the chamber frame put them.
 */
export const WALL_LEVELS = 33;
export const WALL_SECTORS = 48;
const TAU = Math.PI * 2;
const MIN_CAVITY_RATIO = 0.5;   // the cavity never closes completely
const APEX_CAVITY = 0.03;       // radius given to levels that have no cavity
const BASE_STILL = 0.08;         // levels next to the valve ring keep their size
const BASE_FADE = 0.25;          // below them the squeeze builds up over this share of the length

const smooth01 = t => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Right-handed (u, v, axis): sector angles grow counterclockwise when the ventricle is seen from the apex. */
export function axisBasis(axis) {
  const pick = Math.abs(axis[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
  const d = pick[0] * axis[0] + pick[1] * axis[1] + pick[2] * axis[2];
  let u = pick.map((p, i) => p - d * axis[i]);
  const l = Math.hypot(...u);
  u = u.map(p => p / l);
  return { u, v: cross(axis, u) };
}

/** Every crossing of the horizontal rays (level k, sector j) with a mesh, as sorted radii. */
function crossings(rest, index, frame, basis, centre) {
  const { base, axis, length } = frame, { u, v } = basis;
  const n = rest.length / 3, T = WALL_LEVELS - 1;
  const a = new Float64Array(n), b = new Float64Array(n), t = new Float64Array(n);
  for (let i = 0, k = 0; k < n; k++, i += 3) {
    const x = rest[i] - base[0], y = rest[i + 1] - base[1], z = rest[i + 2] - base[2];
    a[k] = x * u[0] + y * u[1] + z * u[2]; b[k] = x * v[0] + y * v[1] + z * v[2];
    t[k] = (x * axis[0] + y * axis[1] + z * axis[2]) / length * T;
  }
  const hits = Array.from({ length: WALL_LEVELS * WALL_SECTORS }, () => []);
  const count = index ? index.length : n;
  const tri = [0, 0, 0];
  for (let f = 0; f < count; f += 3) {
    for (let c = 0; c < 3; c++) tri[c] = index ? index[f + c] : f + c;
    const lo = Math.max(0, Math.ceil(Math.min(t[tri[0]], t[tri[1]], t[tri[2]])));
    const hi = Math.min(T, Math.floor(Math.max(t[tri[0]], t[tri[1]], t[tri[2]])));
    for (let level = lo; level <= hi; level++) {
      // The triangle cuts the level in one segment (p, q).
      const cut = [];
      for (let c = 0; c < 3 && cut.length < 2; c++) {
        const i = tri[c], j = tri[(c + 1) % 3];
        if ((t[i] <= level) === (t[j] <= level)) continue;
        const s = (level - t[i]) / (t[j] - t[i]);
        cut.push([a[i] + (a[j] - a[i]) * s - centre[level * 2], b[i] + (b[j] - b[i]) * s - centre[level * 2 + 1]]);
      }
      if (cut.length < 2) continue;
      const [p, q] = cut;
      let from = Math.atan2(p[1], p[0]), sweep = Math.atan2(q[1], q[0]) - from;
      if (sweep > Math.PI) sweep -= TAU; else if (sweep < -Math.PI) sweep += TAU;
      if (sweep < 0) { from += sweep; sweep = -sweep; }
      const step = TAU / WALL_SECTORS;
      for (let j = Math.ceil(from / step); j * step <= from + sweep; j++) {
        const cs = Math.cos(j * step), sn = Math.sin(j * step);
        const ex = q[0] - p[0], ey = q[1] - p[1], den = cs * ey - sn * ex;
        if (Math.abs(den) < 1e-12) continue;
        const r = (p[0] * ey - p[1] * ex) / den;
        if (r > 0) hits[level * WALL_SECTORS + ((j % WALL_SECTORS) + WALL_SECTORS) % WALL_SECTORS].push(r);
      }
    }
  }
  for (const h of hits) h.sort((p, q) => p - q);
  return hits;
}

/** Fill gaps (NaN) from neighbours, then smooth over levels and sectors. */
function fillAndSmooth(table, passes) {
  let cur = Float64Array.from(table);
  const at = (arr, k, j) => k < 0 || k >= WALL_LEVELS ? NaN : arr[k * WALL_SECTORS + ((j % WALL_SECTORS) + WALL_SECTORS) % WALL_SECTORS];
  const sweep = onlyGaps => {
    const next = Float64Array.from(cur);
    for (let k = 0; k < WALL_LEVELS; k++) for (let j = 0; j < WALL_SECTORS; j++) {
      const own = at(cur, k, j);
      if (onlyGaps && !Number.isNaN(own)) continue;
      let sum = Number.isNaN(own) ? 0 : own * 4, weight = Number.isNaN(own) ? 0 : 4;
      for (const [dk, dj, w] of [[0, 1, 2], [0, -1, 2], [1, 0, 1], [-1, 0, 1]]) { const x = at(cur, k + dk, j + dj); if (!Number.isNaN(x)) { sum += x * w; weight += w; } }
      if (weight) next[k * WALL_SECTORS + j] = sum / weight;
    }
    cur = next;
  };
  for (let guard = 0; guard < WALL_LEVELS + WALL_SECTORS && cur.some(Number.isNaN); guard++) sweep(true);
  for (let i = 0; i < passes; i++) sweep(false);
  return cur;
}

/** Centre of each level's cavity outline, pinned to the axis at both ends. */
function cavityCentres(inner) {
  const centre = new Float64Array(WALL_LEVELS * 2);
  for (let k = 0; k < WALL_LEVELS; k++) {
    let area = 0, cx = 0, cy = 0;
    for (let j = 0; j < WALL_SECTORS; j++) {
      const r = inner[k * WALL_SECTORS + j], th = j / WALL_SECTORS * TAU;
      area += r * r / 2; cx += r ** 3 / 3 * Math.cos(th); cy += r ** 3 / 3 * Math.sin(th);
    }
    const t = k / (WALL_LEVELS - 1), pin = smooth01(t / 0.25) * smooth01((1 - t) / 0.2);
    centre[k * 2] = cx / area * pin; centre[k * 2 + 1] = cy / area * pin;
  }
  for (let pass = 0; pass < 3; pass++) for (let c = 0; c < 2; c++) {
    const prev = centre.slice();
    for (let k = 1; k < WALL_LEVELS - 1; k++) centre[k * 2 + c] = (prev[k * 2 - 2 + c] + 2 * prev[k * 2 + c] + prev[k * 2 + 2 + c]) / 4;
  }
  return centre;
}

/**
 * Split the crossings into cavity and outer radii. The atlas ventricle has two
 * surfaces on its free wall and one on the septum, whose far side belongs to
 * the right ventricle; there the outer radius comes from the RV mesh, held
 * near the median free-wall thickness.
 */
function splitWall(own, outerHits) {
  const inner = new Float64Array(own.length).fill(NaN), outer = new Float64Array(own.length).fill(NaN);
  const thickness = own.filter(h => h.length >= 2).map(h => h[h.length - 1] - h[0]).sort((a, b) => a - b);
  const median = thickness.length ? thickness[thickness.length >> 1] : 0.25;
  let cavityEnd = 0;
  own.forEach((h, i) => { if (h.length >= 2) cavityEnd = Math.max(cavityEnd, Math.floor(i / WALL_SECTORS)); });
  own.forEach((h, i) => {
    if (!h.length) return;
    const level = Math.floor(i / WALL_SECTORS);
    if (level > cavityEnd) { inner[i] = APEX_CAVITY; outer[i] = h[h.length - 1]; return; }
    inner[i] = h[0];
    if (h.length >= 2) { outer[i] = h[h.length - 1]; return; }
    const far = outerHits?.[i]?.find(r => r > h[0] + median * 0.4);
    outer[i] = h[0] + Math.max(median * 0.7, Math.min(median * 1.3, far === undefined ? median : far - h[0]));
  });
  return { inner, outer, median };
}

/**
 * @param {{rest: Float32Array, index: ArrayLike<number>|null, frame: {base:number[],axis:number[],length:number}, law: {radial:number,axial:number}, neighbour?: {rest: Float32Array, index: ArrayLike<number>|null}|null}} input
 */
export function buildWallMap({ rest, index = null, frame, law, neighbour = null }) {
  const basis = axisBasis(frame.axis);
  const straight = new Float64Array(WALL_LEVELS * 2);
  const measure = centre => splitWall(crossings(rest, index, frame, basis, centre), neighbour ? crossings(neighbour.rest, neighbour.index, frame, basis, centre) : null);
  const centre = cavityCentres(fillAndSmooth(measure(straight).inner, 2));
  const split = measure(centre);
  const inner = fillAndSmooth(split.inner, 3), outer = fillAndSmooth(split.outer, 3);
  for (let i = 0; i < inner.length; i++) outer[i] = Math.max(outer[i], inner[i] + split.median * 0.5);
  // The apex closes to a tip.
  inner.fill(APEX_CAVITY * 0.3, inner.length - WALL_SECTORS);
  outer.fill(APEX_CAVITY, outer.length - WALL_SECTORS);
  return { ...basis, frame, law, centre, inner, outer, thickness: split.median };
}

/** Bilinear lookup; writes centre offset (a, b), cavity radius and outer radius into `out`. */
export function sampleLevel(map, t, out) {
  const f = Math.max(0, Math.min(1, t)) * (WALL_LEVELS - 1), k = Math.min(WALL_LEVELS - 2, Math.floor(f)), w = f - k;
  out.k = k; out.w = w;
  out.ca = map.centre[k * 2] * (1 - w) + map.centre[k * 2 + 2] * w;
  out.cb = map.centre[k * 2 + 1] * (1 - w) + map.centre[k * 2 + 3] * w;
  return out;
}
export function sampleRadii(map, level, theta, out) {
  const f = ((theta / TAU) % 1 + 1) % 1 * WALL_SECTORS, j = Math.floor(f) % WALL_SECTORS, s = f - Math.floor(f), j1 = (j + 1) % WALL_SECTORS;
  const a = level.k * WALL_SECTORS, b = a + WALL_SECTORS, w = level.w;
  const mix = table => (table[a + j] * (1 - s) + table[a + j1] * s) * (1 - w) + (table[b + j] * (1 - s) + table[b + j1] * s) * w;
  out.ri = mix(map.inner); out.re = mix(map.outer);
  return out;
}

/**
 * Share of its radius that a point loses at end-systole. The outer surface
 * moves in by `radial`; the wall keeps its volume while it shortens by
 * `axial`, so depth by depth r'^2 = Re'^2 - (Re^2 - r^2) / (1 - axial). The
 * cavity moves with the endocardium, and structures outside with the outer
 * surface.
 */
export function squeezeAt(law, t, r, ri, re) {
  const build = smooth01((t - BASE_STILL) / BASE_FADE);
  const outerLoss = law.radial * build;
  if (r >= re) return re * outerLoss / r;
  const re2 = re * re, ri2 = ri * ri, moved = (re * (1 - outerLoss)) ** 2;
  const cavity2 = Math.max(moved - (re2 - ri2) / (1 - law.axial * build), ri2 * MIN_CAVITY_RATIO ** 2);
  if (r <= ri) return 1 - Math.sqrt(cavity2 / ri2);
  return 1 - Math.sqrt(cavity2 + (r * r - ri2) / (re2 - ri2) * (moved - cavity2)) / r;
}

/** Cavity volume (atlas units) at rest and at end-systole, from the same map and law. */
export function cavityVolumes(map) {
  const { law, frame } = map, dz = frame.length / (WALL_LEVELS - 1), dth = TAU / WALL_SECTORS;
  let rest = 0, systole = 0;
  for (let k = 0; k < WALL_LEVELS; k++) for (let j = 0; j < WALL_SECTORS; j++) {
    const i = k * WALL_SECTORS + j, ri = map.inner[i], q = squeezeAt(law, k / (WALL_LEVELS - 1), ri, ri, map.outer[i]);
    const slice = ri * ri / 2 * dth * dz * (k === 0 || k === WALL_LEVELS - 1 ? 0.5 : 1);
    rest += slice; systole += slice * (1 - q) ** 2 * (1 - law.axial);
  }
  return { rest, systole, ejectionFraction: 1 - systole / rest };
}
