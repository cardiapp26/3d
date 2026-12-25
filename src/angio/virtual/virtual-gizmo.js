// Orientation gizmo of the 3D view: the patient's head / foot, right / left and front / back
// axes as the current camera sees them. Pure (returns SVG markup), no DOM.

import { sceneScreenPoint } from './virtual-camera.js';

const SIZE = 88;
const ARM = 30;
const AXES = Object.freeze([
  { key: 'head', dir: [0, 1, 0], color: '#f87171' },
  { key: 'foot', dir: [0, -1, 0], color: '#fca5a5' },
  { key: 'right', dir: [1, 0, 0], color: '#38bdf8' },
  { key: 'left', dir: [-1, 0, 0], color: '#7dd3fc' },
  { key: 'front', dir: [0, 0, 1], color: '#4ade80' },
  { key: 'back', dir: [0, 0, -1], color: '#86efac' }
]);

const escapeText = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * SVG of the orientation gizmo for a C-arm position (model axes through the 3D camera).
 * @param {number} alpha
 * @param {number} beta
 * @param {{head:string, foot:string, right:string, left:string, front:string, back:string}} words
 * @returns {string}
 */
export function gizmoSvg(alpha, beta, words) {
  const c = SIZE / 2;
  const arms = AXES.map(a => {
    const s = sceneScreenPoint(a.dir, alpha, beta);
    // Axes along the beam look short; they are drawn first and faint.
    return { ...a, x: c + s.x * ARM, y: c - s.y * ARM, len: Math.hypot(s.x, s.y) };
  }).sort((p, q) => p.len - q.len);
  // Two axes can project onto the same spot (LAO 45: right and front): stack their labels.
  const placed = [];
  const labelled = arms.map(a => {
    let ly = a.y;
    while (placed.some(p => Math.abs(p.x - a.x) < 16 && Math.abs(p.y - ly) < 10)) ly += 10;
    placed.push({ x: a.x, y: ly });
    return { ...a, ly };
  });
  const body = labelled.map(a => {
    const faint = a.len < 0.25 ? ' opacity="0.45"' : '';
    const label = escapeText(words[a.key]);
    return `<g${faint}><line x1="${c}" y1="${c}" x2="${a.x.toFixed(1)}" y2="${a.y.toFixed(1)}" stroke="${a.color}" stroke-width="2"/>`
      + `<text x="${a.x.toFixed(1)}" y="${a.ly.toFixed(1)}" fill="${a.color}" font-size="9" font-weight="700" text-anchor="middle" dominant-baseline="middle" paint-order="stroke" stroke="#0b1220" stroke-width="3">${label}</text></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}" role="img" aria-label="${escapeText(words.head)} / ${escapeText(words.foot)}"><circle cx="${c}" cy="${c}" r="${c - 2}" fill="rgba(15,23,42,0.72)" stroke="rgba(148,163,184,0.35)"/>${body}</svg>`;
}
