// Tissue as a mesh of small cells, and the spread of activation through it. The rhythm stations
// (atrial rhythms, AV junction and accessory pathways, PVC sites) share this file: the drawing
// lights each cell at the time the wavefront reaches it, so fusion, collision and passive
// activation follow from the geometry and are not drawn by hand. Pure functions, no DOM.

const TAU = Math.PI * 2;
const fraction = x => x - Math.floor(x);
/** Fixed pseudo-random value in 0..1 for a pair of whole numbers. */
const noise = (a, b) => fraction(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);

const NUMBERS = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 };
const mixPoint = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];

function bezier(points, f) {
  let row = points;
  while (row.length > 1) row = row.slice(1).map((q, i) => mixPoint(row[i], q, f));
  return row[0];
}

/** Points along an SVG path with absolute M, L, H, V, C, Q and Z commands. */
export function pathPoints(d, steps = 14) {
  const out = [];
  let at = [0, 0], start = [0, 0];
  for (const [, command, body] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const size = NUMBERS[command];
    if (size === undefined) throw new Error(`pathPoints: unsupported command ${command}`);
    const values = (body.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (command === 'Z') { out.push(start); at = start; continue; }
    for (let i = 0; i < values.length; i += size) {
      const v = values.slice(i, i + size);
      if (command === 'H') v.push(at[1]);
      if (command === 'V') v.unshift(at[0]);
      const controls = Array.from({ length: v.length / 2 }, (_, k) => [v[2 * k], v[2 * k + 1]]);
      const end = controls.at(-1);
      if (command === 'M') start = end;
      if (controls.length === 1) out.push(end);
      else for (let k = 1; k <= steps; k++) out.push(bezier([at, ...controls], k / steps));
      at = end;
    }
  }
  return out;
}

export const ellipsePoints = ({ cx, cy, rx, ry }, n = 48) =>
  Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((TAU * i) / n), cy + ry * Math.sin((TAU * i) / n)]);

function insidePolygon(polygon, x, y) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i], [xj, yj] = polygon[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Point at fraction f (0..1) of the length of a list of points. */
export function pointAlong(points, f) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  let left = Math.max(0, Math.min(1, f)) * lengths.reduce((sum, l) => sum + l, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) return mixPoint(points[i], points[i + 1], lengths[i] ? left / lengths[i] : 0);
    left -= lengths[i];
  }
  return points.at(-1);
}

/** Rows and columns of the neighbours of a hexagon: the six that touch it, then the next ring. */
const TOUCHING = [[0, 2], [0, -2], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const NEXT_RING = [[0, 4], [0, -4], [1, 3], [1, -3], [-1, 3], [-1, -3], [2, 0], [-2, 0], [2, 2], [2, -2], [-2, 2], [-2, -2]];

/**
 * Mesh of hexagonal cells with uneven corners. regions: [{ id, outline: points, holes: [points] }].
 * Cells of different regions are not connected; `links` joins two points with a fixed delay:
 * [{ from: [x, y, region], to: [x, y, region], ms }].
 * Edge cells reach a little into a hole, so a hole must be wider than two cells to stop a wave.
 */
export function buildMesh({ regions, radius, links = [] }) {
  const halfWidth = (Math.sqrt(3) * radius) / 2, rowHeight = 1.5 * radius;
  const all = regions.flatMap(r => r.outline);
  const minX = Math.min(...all.map(p => p[0])) - radius, maxX = Math.max(...all.map(p => p[0])) + radius;
  const minY = Math.min(...all.map(p => p[1])) - radius, maxY = Math.max(...all.map(p => p[1])) + radius;
  const regionAt = (x, y) => regions.find(r => insidePolygon(r.outline, x, y) && !r.holes?.some(h => insidePolygon(h, x, y)));
  const corner = (col, half) => {
    const jx = (noise(col, half) - 0.5) * radius * 0.62, jy = (noise(half, col + 57) - 0.5) * radius * 0.62;
    return [minX + col * halfWidth + jx, minY + (half * radius) / 2 + jy];
  };
  const cells = [], byPlace = new Map();
  for (let row = 0; minY + row * rowHeight <= maxY; row++) {
    for (let col = row % 2; minX + col * halfWidth <= maxX; col += 2) {
      const half = row * 3;
      const corners = [[0, -2], [1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1]].map(([dc, dh]) => corner(col + dc, half + dh));
      const x = minX + col * halfWidth, y = minY + row * rowHeight;
      const region = regionAt(x, y) || corners.map(p => regionAt(...p)).find(Boolean);
      if (!region) continue;
      byPlace.set(`${row},${col}`, cells.length);
      cells.push({ x, y, row, col, region: region.id, tone: noise(col, row), d: `M${corners.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}Z` });
    }
  }
  const next = cells.map(cell => {
    const reach = (places, needsTissue) => places.flatMap(([dr, dc]) => {
      const j = byPlace.get(`${cell.row + dr},${cell.col + dc}`);
      if (j === undefined || cells[j].region !== cell.region) return [];
      const other = cells[j];
      if (needsTissue && regionAt((cell.x + other.x) / 2, (cell.y + other.y) / 2)?.id !== cell.region) return [];
      return [{ to: j, length: Math.hypot(cell.x - other.x, cell.y - other.y), ms: 0 }];
    });
    return [...reach(TOUCHING, false), ...reach(NEXT_RING, true)];
  });
  const mesh = { cells, next };
  for (const { from, to, ms } of links) {
    const a = nearestCell(mesh, ...from), b = nearestCell(mesh, ...to);
    next[a].push({ to: b, length: 0, ms });
    next[b].push({ to: a, length: 0, ms });
  }
  return mesh;
}

export function nearestCell(mesh, x, y, region = null) {
  let best = -1, distance = Infinity;
  mesh.cells.forEach((c, i) => {
    if (region && c.region !== region) return;
    const d = (c.x - x) ** 2 + (c.y - y) ** 2;
    if (d < distance) { distance = d; best = i; }
  });
  return best;
}

/**
 * Activation time of every cell (ms) for a wave that starts at the seeds [{ cell, t, source }] and
 * moves at `speed` units per ms. `source` tells which seed's wave arrived first (fusion).
 * `region` keeps the wave inside one region.
 */
export function spread(mesh, seeds, { speed, region = null }) {
  const n = mesh.cells.length, times = new Array(n).fill(Infinity), sources = new Array(n).fill(null), done = new Array(n).fill(false);
  const open = new Set();
  const reach = (i, t, source) => {
    if (t >= times[i] || (region && mesh.cells[i].region !== region)) return;
    times[i] = t; sources[i] = source; open.add(i);
  };
  seeds.forEach(s => reach(s.cell, s.t, s.source ?? null));
  while (open.size) {
    let i = -1;
    for (const k of open) if (i < 0 || times[k] < times[i]) i = k;
    open.delete(i);
    done[i] = true;
    for (const edge of mesh.next[i]) if (!done[edge.to]) reach(edge.to, times[i] + edge.length / speed + edge.ms, sources[i]);
  }
  return { times, sources };
}

/** Time since a cell last fired: beats [{ t, map: { times, sources } }] in time order. */
export function cellAge(beats, cell, now) {
  for (let k = beats.length - 1; k >= 0; k--) {
    const age = now - beats[k].t - beats[k].map.times[cell];
    if (age >= 0) return { age, source: beats[k].map.sources[cell] };
  }
  return { age: Infinity, source: null };
}

/** Beats of a looping window in time order, with the ones of the window before it, so the loop has no seam. */
export const loopBeats = (beats, windowMs) =>
  [...beats.map(b => ({ ...b, t: b.t - windowMs })), ...beats].sort((a, b) => a.t - b.t);
