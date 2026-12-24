// Drawing of an activation mesh: cell markup, the colours of a passing wave and the frame painter.
import { cellAge } from './activation-mesh.js';

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** Wave colours by the time since activation (ms). `muscle` is the usual wave, `pathway` one that came over an accessory pathway. */
const WAVES = Object.freeze({
  muscle: [[0, '#fffbe6'], [16, '#ffe08a'], [40, '#ff9f45'], [80, '#dd5148'], [125, '#93385f'], [165, null]],
  pathway: [[0, '#f3fff9'], [16, '#a6f7d4'], [40, '#38d0a4'], [80, '#17918a'], [125, '#235a6e'], [165, null]]
});
const STEP_MS = 5, TONES = 4;

/** Colour table of one wave over tissue whose resting colours lie between two hex values. */
function ramp(stops, [dark, light]) {
  const last = stops.at(-1)[0], levels = Math.ceil(last / STEP_MS);
  return Array.from({ length: levels + 1 }, (_, level) => Array.from({ length: TONES }, (_, tone) => {
    const rest = blend(rgb(dark), rgb(light), tone / (TONES - 1));
    const age = Math.min(last, level * STEP_MS), k = Math.max(1, stops.findIndex(([t]) => t >= age));
    const color = i => (stops[i][1] ? rgb(stops[i][1]) : rest);
    const f = (age - stops[k - 1][0]) / (stops[k][0] - stops[k - 1][0]);
    return `rgb(${blend(color(k - 1), color(k), f).map(Math.round).join(' ')})`;
  }));
}

export const meshMarkup = (mesh, only = () => true) =>
  mesh.cells.map((c, i) => (only(c) ? `<path data-rl-cell="${i}" d="${c.d}"/>` : '')).join('');

/**
 * Painter for the cells inside `root`: (beats, now) => void. `rest` maps a region to its two resting
 * colours. Only cells whose colour step changed are touched, so a frame stays cheap.
 */
export function createCellPainter(root, mesh, rest) {
  const nodes = [...root.querySelectorAll('[data-rl-cell]')].map(node => ({ node, i: Number(node.dataset.rlCell), shown: '' }));
  const tables = Object.fromEntries(Object.entries(rest).map(([region, pair]) =>
    [region, Object.fromEntries(Object.entries(WAVES).map(([wave, stops]) => [wave, ramp(stops, pair)]))]));
  return (beats, now) => {
    for (const entry of nodes) {
      const cell = mesh.cells[entry.i], { age, source } = cellAge(beats, entry.i, now);
      const table = tables[cell.region][source === 'pathway' ? 'pathway' : 'muscle'];
      const color = table[Math.min(table.length - 1, Math.floor(age / STEP_MS))][Math.floor(cell.tone * TONES)];
      if (color === entry.shown) continue;
      entry.shown = color;
      entry.node.setAttribute('fill', color);
      entry.node.setAttribute('stroke', color);
    }
  };
}
