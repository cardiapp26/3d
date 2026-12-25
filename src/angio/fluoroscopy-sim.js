// Schematic coronary fluoroscopy: C-arm projection of the teaching coronary tree over a
// procedural thorax, with catheter, contrast injection, stenoses, labels and the cine HUD.
// A procedural teaching image, not a patient radiograph and not an attenuation simulation.
//
// Module map: fluoro-projection.js (C-arm math), fluoro-thorax-geometry.js (bones and soft
// tissue), fluoro-background.js (cached layers, noise, collimation), fluoro-vessels.js (vessel
// drawing), fluoro-stenosis.js (lumen math), fluoro-contrast.js (injection timing),
// fluoro-catheter.js (catheter route).

import { CORONARY_VESSEL_TREES, distance3D } from './angio-data.js';
import { projectPoint } from './fluoro-projection.js';
import { getThoraxLayer, drawNoise, drawCollimator, COLLIMATOR_RADIUS } from './fluoro-background.js';
import { drawVessel } from './fluoro-vessels.js';
import { expandLesions } from './fluoro-stenosis.js';
import { buildFlowMap, opacityAt, injectionDuration } from './fluoro-contrast.js';
import { projectCatheter, drawCatheter } from './fluoro-catheter.js';

export { projectPoint } from './fluoro-projection.js';

/** Fraction of the shorter canvas side the resting tree's radius fills. */
const FIT_FRACTION = 0.38;
const CENTRE_Y_OFFSET = 10;
/** Cine frames per cardiac cycle used to step the noise pattern. */
const NOISE_FRAMES_PER_BEAT = 24;

/** Identity of each vessel tree object passed in state.vesselTrees, for the memo keys. */
const treeIds = new WeakMap();
let nextTreeId = 1;
function treeKey(trees) {
  if (trees === CORONARY_VESSEL_TREES) return 'ref';
  if (!treeIds.has(trees)) treeIds.set(trees, `t${nextTreeId++}`);
  return treeIds.get(trees);
}

/** Vessel trees of a render state: state.vesselTrees (same structure) or the reference tree. */
const treesOf = s => (s.vesselTrees && typeof s.vesselTrees === 'object' ? s.vesselTrees : CORONARY_VESSEL_TREES);

/**
 * Real-time foreshortening and elongation index of each vessel of a system.
 * @param {string} system 'left' | 'right' | 'both' | 'lima' | 'svg-om' | 'svg-pda'
 * @param {number} alpha
 * @param {number} beta
 * @param {object} [trees] vessel trees keyed by system (default: CORONARY_VESSEL_TREES)
 * @returns {Record<string, {id:string, nameTr:string, nameEn:string, elongation:number, foreshorteningPct:number, rating:string}>}
 */
export function computeVesselForeshortening(system, alpha, beta, trees = CORONARY_VESSEL_TREES) {
  const vessels = (trees || CORONARY_VESSEL_TREES)[system] || [];
  const metrics = {};
  for (const v of vessels) {
    if (!v.points || v.points.length < 2) continue;
    let total3D = 0;
    let total2D = 0;
    for (let i = 0; i < v.points.length - 1; i++) {
      const a = projectPoint(v.points[i], alpha, beta);
      const b = projectPoint(v.points[i + 1], alpha, beta);
      total3D += distance3D(v.points[i], v.points[i + 1]);
      total2D += Math.hypot(b.u - a.u, b.v - a.v);
    }
    // Elongation index: projected 2D length over true 3D length (normalized).
    const elongation = total3D > 0 ? Math.min(1.0, Math.max(0.1, total2D / (total3D * 0.95))) : 1.0;
    metrics[v.id] = {
      id: v.id,
      nameTr: v.nameTr,
      nameEn: v.nameEn,
      elongation: Number(elongation.toFixed(2)),
      foreshorteningPct: Math.round((1.0 - elongation) * 100),
      rating: elongation >= 0.82 ? 'excellent' : elongation >= 0.62 ? 'moderate' : 'severe'
    };
  }
  return metrics;
}

/** Results kept per memo slot: one per canvas or angle in use (two cine panes at different angles must not evict each other). */
const MEMO_LIMIT = 8;
const memo = { fit: new Map(), flow: new Map(), metrics: new Map() };

function remember(slot, key, build) {
  const entries = memo[slot];
  if (entries.has(key)) {
    const value = entries.get(key);
    entries.delete(key);
    entries.set(key, value);
    return value;
  }
  const value = build();
  entries.set(key, value);
  if (entries.size > MEMO_LIMIT) entries.delete(entries.keys().next().value);
  return value;
}

/** Framing of the resting tree, stable through the cardiac cycle so cine motion survives. */
function frameFit(system, alpha, beta, W, H, trees) {
  return remember('fit', [treeKey(trees), system, alpha, beta, W, H].join('|'), () => {
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    const pts = (trees[system] || []).flatMap(v => v.points.map(pt => projectPoint(pt, alpha, beta)));
    for (const p of pts) { minU = Math.min(minU, p.u); maxU = Math.max(maxU, p.u); minV = Math.min(minV, p.v); maxV = Math.max(maxV, p.v); }
    const centerU = pts.length ? (minU + maxU) / 2 : 0;
    const centerV = pts.length ? (minV + maxV) / 2 : 0;
    const radius = Math.max(0.1, ...pts.map(p => Math.hypot(p.u - centerU, p.v - centerV)));
    const scale = Math.min(W, H) * FIT_FRACTION / radius;
    const cx = W / 2;
    const cy = H / 2 + CENTRE_Y_OFFSET;
    return { cx, cy, scale, originX: cx - centerU * scale, originY: cy - centerV * scale };
  });
}

function setupCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  const W = Number(canvas.dataset.logicalW || canvas.getAttribute('width') || 560);
  const H = Number(canvas.dataset.logicalH || canvas.getAttribute('height') || 520);
  if (!canvas.dataset.logicalW) {
    canvas.dataset.logicalW = String(W);
    canvas.dataset.logicalH = String(H);
  }
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, dpr, W, H };
}

const DEFAULTS = Object.freeze({
  alpha: 0, beta: 0, system: 'left', activeLesion: null, activeLesions: null, hideLesionMarkers: false,
  beatPhase: 0, contrastOpacity: 1.0, showLabels: true, showSpine: true, showDiaphragm: true,
  showCatheter: true, showForeshortening: false, hoveredVesselId: null, selectedVesselId: null,
  isTr: true, injectionTime: null, holdContrast: true, catheterRoute: 'femoral', frameIndex: null
});

function lesionsOf(s) {
  const list = Array.isArray(s.activeLesions) ? s.activeLesions : (s.activeLesion ? [s.activeLesion] : []);
  return expandLesions(list);
}

function drawVessels(ctx, s, frame, lesions, flowMap) {
  const trees = treesOf(s);
  const vessels = trees[s.system] || [];
  const metrics = s.showForeshortening
    ? remember('metrics', [treeKey(trees), s.system, s.alpha, s.beta].join('|'), () => computeVesselForeshortening(s.system, s.alpha, s.beta, trees))
    : {};
  const inj = { t: s.injectionTime, hold: s.holdContrast, scale: s.contrastOpacity };
  // Deeper vessels first.
  const depthOf = v => projectPoint(v.points[0], s.alpha, s.beta, s.beatPhase).depth;
  const sorted = vessels.filter(v => v.points && v.points.length >= 2).map(v => [depthOf(v), v]).sort((a, b) => a[0] - b[0]);
  return sorted.map(([, v]) => drawVessel(ctx, v, frame, {
    lesion: lesions.find(l => l.vesselId === v.id) || null,
    entry: flowMap.get(v.id),
    inj,
    opts: {
      hovered: s.hoveredVesselId === v.id, selected: s.selectedVesselId === v.id, metric: metrics[v.id],
      showForeshortening: s.showForeshortening, hideLesionMarkers: s.hideLesionMarkers
    }
  }));
}

function drawCatheterLayer(ctx, s, frame, flowMap) {
  const root = (treesOf(s)[s.system] || [])[0];
  if (!s.showCatheter || !root) return;
  const pts = projectCatheter(s.system, s.catheterRoute, root.points[0], frame);
  const lumen = s.injectionTime === null ? 0 : opacityAt(flowMap.get(root.id), 0, s.injectionTime, false);
  drawCatheter(ctx, pts, frame.scale, lumen);
}

function drawLabels(ctx, regions, s) {
  ctx.save();
  ctx.font = 'bold 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const region of regions) {
    const pt = region.midPoint;
    const active = region.id === s.selectedVesselId || region.id === s.hoveredVesselId;
    const pw = ctx.measureText(region.id).width + 8;
    const rx = pt.x + 10;
    const ry = pt.y - 10;
    ctx.fillStyle = active ? 'rgba(30, 58, 138, 0.88)' : 'rgba(15, 23, 42, 0.75)';
    ctx.strokeStyle = active ? '#60a5fa' : 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(rx - pw / 2, ry - 8, pw, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#93c5fd' : '#ffffff';
    ctx.fillText(region.id, rx, ry);
  }
  ctx.restore();
}

function hudBox(ctx, x, w) {
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, 14, w, 42, 6);
  ctx.fill();
  ctx.stroke();
}

function drawHud(ctx, s, W, cx, cy, r) {
  ctx.save();
  ctx.strokeStyle = 'rgba(200, 200, 200, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy); ctx.lineTo(cx + 15, cy); ctx.moveTo(cx, cy - 15); ctx.lineTo(cx, cy + 15);
  ctx.stroke();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  const rot = Math.abs(s.alpha) < 0.5 ? 'AP' : `${s.alpha > 0 ? 'LAO' : 'RAO'} ${Math.abs(Math.round(s.alpha))}°`;
  const ang = Math.abs(s.beta) < 0.5 ? '0°' : `${s.beta > 0 ? 'CRA' : 'CAU'} ${Math.abs(Math.round(s.beta))}°`;
  hudBox(ctx, 14, 150);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 13px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`${rot} · ${ang}`, 24, 32);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText(s.isTr ? 'C-ARM FLOROSKOPİ' : 'C-ARM FLUOROSCOPY', 24, 46);
  hudBox(ctx, W - 120, 106);
  ctx.fillStyle = '#10b981';
  ctx.font = 'bold 12px ui-monospace, monospace';
  ctx.fillText(s.cinePlaying === false ? (s.isTr ? 'DONDURULDU' : 'FROZEN') : 'CINE · 72 BPM', W - 110, 32);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText('SID 100 cm', W - 110, 46);
  ctx.restore();
}

/**
 * Renders the schematic coronary angiogram onto a canvas and returns the hit-test regions.
 * state.activeLesions (array) overrides state.activeLesion; state.hideLesionMarkers draws the
 * narrowing in the contrast colour with no red marker or percentage label (hidden-lesion cases).
 * state.injectionTime (s since an injection began, or null), state.holdContrast (default true:
 * the tree stays filled outside injections), state.catheterRoute ('femoral' | 'radial') and
 * state.frameIndex (noise frame; derived from beatPhase when absent) drive the cine look.
 * state.vesselTrees (optional, same structure as CORONARY_VESSEL_TREES: { left, right, both, ... })
 * draws another tree, for example a generated one; the default is the hand-made reference tree.
 * @param {HTMLCanvasElement} canvas
 * @param {object} state
 * @returns {{id:string, points:{x:number, y:number}[], midPoint:{x:number, y:number}, vessel:object}[]}
 */
export function renderFluoroscopyCanvas(canvas, state) {
  if (!canvas) return [];
  const { ctx, dpr, W, H } = setupCanvas(canvas);
  const s = { ...DEFAULTS, ...state };
  if (s.injectionTime === undefined) s.injectionTime = null;
  const trees = treesOf(s);
  const fit = frameFit(s.system, s.alpha, s.beta, W, H, trees);
  const frame = { alpha: s.alpha, beta: s.beta, beatPhase: s.beatPhase, originX: fit.originX, originY: fit.originY, scale: fit.scale };
  const lesions = lesionsOf(s);
  const flowMap = remember('flow', [treeKey(trees), s.system, ...lesions.map(l => `${l.vesselId}:${l.pct}:${l.posFraction}`)].join('|'),
    () => buildFlowMap(trees[s.system] || [], lesions));
  ctx.drawImage(getThoraxLayer({ ...fit, alpha: s.alpha, beta: s.beta, W, H, dpr, showSpine: s.showSpine, showDiaphragm: s.showDiaphragm }), 0, 0, W, H);
  drawCatheterLayer(ctx, s, frame, flowMap);
  const regions = drawVessels(ctx, s, frame, lesions, flowMap);
  const frameIndex = s.frameIndex ?? Math.floor(s.beatPhase * NOISE_FRAMES_PER_BEAT);
  const r = Math.min(W, H) * COLLIMATOR_RADIUS;
  const box = { x: Math.max(0, Math.floor((fit.cx - r) * dpr)), y: Math.max(0, Math.floor((fit.cy - r) * dpr)), w: Math.ceil(2 * r * dpr), h: Math.ceil(2 * r * dpr) };
  drawNoise(ctx, frameIndex, canvas.width, canvas.height, box);
  drawCollimator(ctx, W, H, fit.cx, fit.cy);
  if (s.showLabels) drawLabels(ctx, regions, s);
  drawHud(ctx, s, W, fit.cx, fit.cy, Math.min(W, H) * COLLIMATOR_RADIUS);
  return regions;
}

/**
 * Length of one injection (fill and washout) for a system and its lesions, in seconds.
 * @param {string} system
 * @param {ReadonlyArray<object>} lesions active lesions (as passed in state.activeLesions)
 * @param {object} [trees] vessel trees keyed by system (default: CORONARY_VESSEL_TREES)
 * @returns {number}
 */
export function injectionSeconds(system, lesions = [], trees = CORONARY_VESSEL_TREES) {
  return injectionDuration(buildFlowMap((trees || CORONARY_VESSEL_TREES)[system] || [], expandLesions(lesions.filter(Boolean))));
}

/**
 * Nearest vessel to canvas coordinates (x, y), or null beyond maxDist.
 * @param {ReadonlyArray<{id:string, points:{x:number, y:number}[]}>} clickRegions
 * @param {number} x
 * @param {number} y
 * @param {number} [maxDist]
 * @returns {string|null}
 */
export function hitTestVessel(clickRegions, x, y, maxDist = 20) {
  let nearest = null;
  let minDist = maxDist;
  for (const region of clickRegions) {
    for (let i = 0; i < region.points.length - 1; i++) {
      const p1 = region.points[i];
      const p2 = region.points[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const l2 = dx * dx + dy * dy;
      if (l2 === 0) continue;
      const t = Math.max(0, Math.min(1, ((x - p1.x) * dx + (y - p1.y) * dy) / l2));
      const dist = Math.hypot(x - (p1.x + t * dx), y - (p1.y + t * dy));
      if (dist < minDist) {
        minDist = dist;
        nearest = region.id;
      }
    }
  }
  return nearest;
}
