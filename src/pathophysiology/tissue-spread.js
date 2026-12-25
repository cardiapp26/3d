// Spread of activation along muscle in three dimensions. A wave cannot cross a blood-filled cavity,
// so its arrival time follows the shortest way through the walls, not the straight line from the focus.
// The wall surfaces are cut into small cells and the wave steps from cell to cell. Pure functions, no DOM.

const SIZE = 0.08;  // cell edge in atlas units
const REACH = 0.25; // longest step: it joins the two faces of a wall but is shorter than a cavity is wide
const RING = Math.ceil(REACH / SIZE);

/** Neighbour steps within REACH, for a grid with the given strides. */
function stepsWithin([, row, layer]) {
  const range = Array.from({ length: 2 * RING + 1 }, (_, i) => i - RING);
  return range.flatMap(x => range.flatMap(y => range.map(z => ({ x, y, z, slot: x + y * row + z * layer, length: SIZE * Math.hypot(x, y, z) }))))
    .filter(step => step.length <= REACH);
}

const point = (position, i) => [position[3 * i], position[3 * i + 1], position[3 * i + 2]];
const slotOf = ({ origin, strides }, p) => p.reduce((slot, v, k) => slot + strides[k] * Math.floor((v - origin[k]) / SIZE), 0);

/** Points over a triangle, corners included, no farther apart than a cell. */
function trianglePoints([a, b, c]) {
  const side = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const n = Math.max(1, Math.ceil(Math.max(side(a, b), side(b, c), side(c, a)) / (0.7 * SIZE))), out = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) out.push(a.map((v, k) => v + ((b[k] - v) * i + (c[k] - v) * j) / n));
  return out;
}

/**
 * Cells of the muscle surfaces.
 * @param {{ position: ArrayLike<number>, index: ArrayLike<number> }[]} parts triangle meshes in one coordinate system
 */
export function tissueCells(parts) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const { position } of parts) for (let i = 0; i < position.length; i++) {
    low[i % 3] = Math.min(low[i % 3], position[i]);
    high[i % 3] = Math.max(high[i % 3], position[i]);
  }
  // An empty margin of RING cells on every side, so that a step never leaves the grid.
  const origin = low.map(v => v - RING * SIZE), size = high.map((v, k) => Math.floor((v - origin[k]) / SIZE) + RING + 1);
  const strides = [1, size[0], size[0] * size[1]], cellAt = new Int32Array(size[0] * size[1] * size[2]).fill(-1), slots = [];
  const tissue = { origin, strides, cellAt, slots, steps: stepsWithin(strides) };
  for (const { position, index } of parts) for (let f = 0; f < index.length; f += 3) {
    for (const p of trianglePoints([index[f], index[f + 1], index[f + 2]].map(i => point(position, i)))) {
      const slot = slotOf(tissue, p);
      if (cellAt[slot] < 0) cellAt[slot] = slots.push(slot) - 1;
    }
  }
  return tissue;
}

/** Calls visit(cell, distance) for every cell whose centre lies about REACH or less from a point on the tissue. */
function around({ origin, strides, cellAt, steps }, p, visit) {
  const home = slotOf({ origin, strides }, p), [x, y, z] = p.map((v, k) => { const g = (v - origin[k]) / SIZE; return g - Math.floor(g) - 0.5; });
  for (const step of steps) {
    const cell = cellAt[home + step.slot];
    if (cell >= 0) visit(cell, SIZE * Math.hypot(step.x - x, step.y - y, step.z - z));
  }
}

/** Length of the shortest way through the tissue from the nearest focus to every cell. */
function travel(tissue, foci) {
  const { cellAt, slots, steps } = tissue, way = new Float64Array(slots.length).fill(Infinity);
  const width = SIZE / 4, queue = []; // buckets of cells, nearest first
  const reach = (cell, length) => {
    if (length >= way[cell]) return;
    way[cell] = length;
    (queue[Math.floor(length / width)] ??= []).push(cell);
  };
  foci.forEach(focus => around(tissue, focus, reach));
  for (let b = 0; b < queue.length; b++) for (const cell of queue[b] ?? []) {
    if (Math.floor(way[cell] / width) !== b) continue; // reached earlier by a shorter way
    for (const step of steps) {
      const next = cellAt[slots[cell] + step.slot];
      if (next >= 0) reach(next, way[cell] + step.length);
    }
  }
  return way;
}

/**
 * Way of the wave to every vertex of the parts, in atlas units; Infinity where no muscle leads to it.
 * @param {ReturnType<typeof tissueCells>} tissue
 * @param {{ position: ArrayLike<number> }[]} parts the meshes the cells were made from
 * @param {number[][]} foci points where the activation starts
 * @returns {Float32Array[]} one array for each part
 */
export function arrivals(tissue, parts, foci) {
  const way = travel(tissue, foci);
  return parts.map(({ position }) => Float32Array.from({ length: position.length / 3 }, (_, i) => {
    let best = Infinity;
    around(tissue, point(position, i), (cell, distance) => { best = Math.min(best, way[cell] + distance); });
    return best;
  }));
}
