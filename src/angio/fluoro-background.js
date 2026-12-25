// Cached image layers of the schematic coronary fluoroscopy: thorax (soft tissue and bones),
// quantum-noise tiles and the circular collimation. Browser only (canvas). The thorax layer is
// redrawn only when the angles, canvas size or framing change; it is cached under that key in a
// small least-recently-used set, so several canvases at different angles (two cine panes) each
// keep their own layer instead of rebuilding it every frame. Noise tiles are built once and
// the collimation is two cheap path fills per frame. Grey levels are designed display values, not an attenuation simulation.

import { buildThoraxScene } from './fluoro-thorax-geometry.js';

/** Thorax layer resolution relative to device pixels: the upscale softens bone edges. */
const LAYER_SCALE = 0.62;
const TISSUE_GREY = 156;
const BONE_INK = '24, 22, 20';
const NOISE_TILE_PX = 192;
const NOISE_TILES = 4;
const NOISE_AMPLITUDE = 34;
const NOISE_ALPHA = 0.16;
/** Radius of the circular collimation as a fraction of the shorter canvas side. */
export const COLLIMATOR_RADIUS = 0.47;
const VIGNETTE_INNER = 0.55;
const VIGNETTE_ALPHA = 0.32;
const SHUTTER_RGB = 'rgb(9, 10, 12)';

const makeCanvas = (w, h) => {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

/** Thorax layers kept at once (one per canvas or angle in use); the oldest is evicted and its canvas reused. */
const THORAX_CACHE_MAX = 6;
/** @type {Map<string, OffscreenCanvas|HTMLCanvasElement>} insertion order is recency order */
const thoraxLayers = new Map();
let noiseCache = null;
const layerStats = { builds: 0, hits: 0 };

/**
 * Counters of the thorax layer cache (diagnostics and tests).
 * @returns {{builds:number, hits:number}}
 */
export function getThoraxLayerStats() {
  return { ...layerStats };
}

function softEllipse(ctx, e, tf, rgba, alphaPeak) {
  const rx = Math.max(1, e.rx * tf.scale);
  const ry = Math.max(1, e.ry * tf.scale);
  ctx.save();
  ctx.translate(tf.ox + e.u * tf.scale, tf.oy + e.v * tf.scale);
  ctx.rotate(e.angle);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgba}, ${alphaPeak})`);
  g.addColorStop(0.55, `rgba(${rgba}, ${alphaPeak * 0.85})`);
  g.addColorStop(0.85, `rgba(${rgba}, ${alphaPeak * 0.35})`);
  g.addColorStop(1, `rgba(${rgba}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const toXY = (p, tf) => [tf.ox + p.u * tf.scale, tf.oy + p.v * tf.scale];

function polyline(ctx, pts, tf) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(...toXY(p, tf)) : ctx.moveTo(...toXY(p, tf))));
}

/** Offset edges of a projected tube (screen space) for cortical outlines. */
function tubeEdges(pts, tf, halfWidthUnits) {
  const xy = pts.map(p => toXY(p, tf));
  const edge = sign => xy.map(([x, y], i) => {
    const [ax, ay] = xy[Math.max(0, i - 1)];
    const [bx, by] = xy[Math.min(xy.length - 1, i + 1)];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const hw = halfWidthUnits * tf.scale * (pts[i].s || 1);
    return [x - sign * (by - ay) / len * hw, y + sign * (bx - ax) / len * hw];
  });
  return [edge(1), edge(-1)];
}

function drawTube(ctx, pts, tf, widthUnits, fillAlpha, edgeAlpha) {
  const [left, right] = tubeEdges(pts, tf, widthUnits / 2);
  ctx.beginPath();
  left.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  [...right].reverse().forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.fillStyle = `rgba(${BONE_INK}, ${fillAlpha})`;
  ctx.fill();
  ctx.lineWidth = Math.max(0.8, widthUnits * tf.scale * 0.14);
  ctx.strokeStyle = `rgba(${BONE_INK}, ${edgeAlpha})`;
  for (const side of [left, right]) {
    ctx.beginPath();
    side.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
}

function fillEllipse(ctx, e, tf, fill, stroke) {
  ctx.beginPath();
  ctx.ellipse(tf.ox + e.u * tf.scale, tf.oy + e.v * tf.scale, Math.max(0.5, e.rx * tf.scale), Math.max(0.5, e.ry * tf.scale), e.angle, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}

function drawVertebra(ctx, vt, tf) {
  ctx.beginPath();
  vt.body.forEach((p, i) => (i ? ctx.lineTo(...toXY(p, tf)) : ctx.moveTo(...toXY(p, tf))));
  ctx.closePath();
  ctx.fillStyle = `rgba(${BONE_INK}, 0.19)`;
  ctx.fill();
  ctx.lineWidth = Math.max(0.8, tf.scale * 0.035);
  ctx.strokeStyle = `rgba(${BONE_INK}, 0.13)`;
  ctx.stroke();
  for (const plate of vt.plates) {
    polyline(ctx, [...plate, plate[0]], tf);
    ctx.strokeStyle = `rgba(${BONE_INK}, 0.04)`;
    ctx.stroke();
  }
  ctx.lineWidth = Math.max(1, tf.scale * 0.04);
  vt.pedicles.forEach(p => fillEllipse(ctx, p, tf, `rgba(${BONE_INK}, 0.06)`, `rgba(${BONE_INK}, 0.14)`));
  vt.transverse.forEach(p => fillEllipse(ctx, p, tf, `rgba(${BONE_INK}, 0.055)`, null));
  fillEllipse(ctx, vt.spinous, tf, `rgba(${BONE_INK}, 0.11)`, null);
}

function drawSoftTissue(ctx, scene, tf, w, h, showDiaphragm) {
  ctx.fillStyle = `rgb(${TISSUE_GREY}, ${TISSUE_GREY}, ${TISSUE_GREY})`;
  ctx.fillRect(0, 0, w, h);
  softEllipse(ctx, scene.soft.rightLung, tf, '255, 255, 255', 0.34);
  softEllipse(ctx, scene.soft.leftLung, tf, '255, 255, 255', 0.3);
  softEllipse(ctx, scene.soft.mediastinum, tf, '30, 30, 30', 0.16);
  softEllipse(ctx, scene.soft.heart, tf, '30, 30, 30', 0.27);
  polyline(ctx, scene.aorta, tf);
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.75 * tf.scale;
  ctx.strokeStyle = 'rgba(30, 30, 30, 0.07)';
  ctx.stroke();
  if (showDiaphragm) {
    // Upper abdomen below the dome silhouette; the outline is extended off-canvas at both ends.
    const env = scene.diaphragm;
    const [x0, y0] = toXY(env[0], tf);
    const [x1, y1] = toXY(env[env.length - 1], tf);
    const reach = (w + h) * 2;
    const dir = Math.sign(x1 - x0) || 1;
    polyline(ctx, env, tf);
    ctx.lineTo(x1 + dir * reach, y1 + reach * 0.15);
    ctx.lineTo(x1 + dir * reach, h + reach);
    ctx.lineTo(x0 - dir * reach, h + reach);
    ctx.lineTo(x0 - dir * reach, y0 + reach * 0.15);
    ctx.closePath();
    ctx.fillStyle = 'rgba(28, 28, 28, 0.3)';
    ctx.fill();
  }
}

function drawBones(ctx, scene, tf, showSpine) {
  const ribHeight = scene.ribHeight;
  scene.ribs.forEach(r => drawTube(ctx, r.pts, tf, ribHeight, 0.08, 0.12));
  scene.clavicles.forEach(c => drawTube(ctx, c, tf, 0.42, 0.1, 0.12));
  drawTube(ctx, scene.sternum, tf, 0.85, 0.05, 0.05);
  if (showSpine) scene.vertebrae.forEach(vt => drawVertebra(ctx, vt, tf));
}

/**
 * Thorax layer for one frame setting, cached; draw it with drawImage over the full canvas.
 * @param {{alpha:number, beta:number, W:number, H:number, dpr:number, originX:number,
 *   originY:number, scale:number, showSpine:boolean, showDiaphragm:boolean}} f
 * @returns {OffscreenCanvas|HTMLCanvasElement}
 */
export function getThoraxLayer(f) {
  const key = [f.alpha, f.beta, f.W, f.H, f.dpr, f.originX.toFixed(1), f.originY.toFixed(1), f.scale.toFixed(2), f.showSpine, f.showDiaphragm].join('|');
  const cached = thoraxLayers.get(key);
  if (cached) {
    thoraxLayers.delete(key);
    thoraxLayers.set(key, cached);
    layerStats.hits++;
    return cached;
  }
  layerStats.builds++;
  const k = f.dpr * LAYER_SCALE;
  const w = Math.max(1, Math.round(f.W * k));
  const h = Math.max(1, Math.round(f.H * k));
  const canvas = takeLayerCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const tf = { ox: f.originX * k, oy: f.originY * k, scale: f.scale * k };
  const scene = buildThoraxScene(f.alpha, f.beta);
  drawSoftTissue(ctx, scene, tf, w, h, f.showDiaphragm);
  drawBones(ctx, scene, tf, f.showSpine);
  thoraxLayers.set(key, canvas);
  return canvas;
}

/** A canvas for a new layer: the evicted oldest one when the cache is full and the size matches, else a new one. */
function takeLayerCanvas(w, h) {
  if (thoraxLayers.size < THORAX_CACHE_MAX) return makeCanvas(w, h);
  const [oldKey, old] = thoraxLayers.entries().next().value;
  thoraxLayers.delete(oldKey);
  return old.width === w && old.height === h ? old : makeCanvas(w, h);
}

function buildNoiseTiles() {
  return Array.from({ length: NOISE_TILES }, () => {
    const tile = makeCanvas(NOISE_TILE_PX, NOISE_TILE_PX);
    const tctx = tile.getContext('2d');
    const img = tctx.createImageData(NOISE_TILE_PX, NOISE_TILE_PX);
    // Signed noise baked as black or white with alpha |n|: plain source-over per frame, which is
    // much cheaper to composite than an 'overlay' blend over the whole image.
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() + Math.random() - 1) * NOISE_AMPLITUDE * 2;
      const v = n > 0 ? 255 : 0;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
      img.data[i + 3] = Math.min(255, Math.abs(n) * NOISE_ALPHA * 4);
    }
    tctx.putImageData(img, 0, 0);
    return tile;
  });
}

const patternCache = new WeakMap();

/**
 * Quantum noise: one of a few pre-rendered tiles, chosen and offset by the frame number, drawn
 * as a pattern in device pixels (no per-pixel work per frame). `box` (device px) limits the
 * fill to the collimated field.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} frameIndex integer that changes each cine frame
 * @param {number} widthPx device width
 * @param {number} heightPx device height
 * @param {{x:number, y:number, w:number, h:number}|null} [box]
 */
export function drawNoise(ctx, frameIndex, widthPx, heightPx, box = null) {
  if (!noiseCache) noiseCache = buildNoiseTiles();
  let patterns = patternCache.get(ctx);
  if (!patterns) { patterns = noiseCache.map(t => ctx.createPattern(t, 'repeat')); patternCache.set(ctx, patterns); }
  const i = ((frameIndex % NOISE_TILES) + NOISE_TILES) % NOISE_TILES;
  const ox = (frameIndex * 73) % NOISE_TILE_PX;
  const oy = (frameIndex * 151) % NOISE_TILE_PX;
  const b = box || { x: 0, y: 0, w: widthPx, h: heightPx };
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, -ox, -oy);
  ctx.fillStyle = patterns[i];
  ctx.fillRect(b.x + ox, b.y + oy, b.w, b.h);
  ctx.restore();
}

/**
 * Circular collimation drawn directly (no full-size layer): a vignette ring inside the field and
 * the dark shutter outside it. Logical coordinates.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} W
 * @param {number} H
 * @param {number} cx
 * @param {number} cy
 */
export function drawCollimator(ctx, W, H, cx, cy) {
  const r = Math.min(W, H) * COLLIMATOR_RADIUS;
  const g = ctx.createRadialGradient(cx, cy, r * VIGNETTE_INNER, cx, cy, r);
  g.addColorStop(0, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, `rgba(0, 0, 0, ${VIGNETTE_ALPHA})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.arc(cx, cy, r * VIGNETTE_INNER, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  ctx.fillStyle = SHUTTER_RGB;
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  ctx.restore();
}
