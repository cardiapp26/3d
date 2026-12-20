// Contrast-filled coronary vessels for the schematic fluoroscopy: smoothed, distally tapered
// lumens, tapered stenoses, eccentric lumens, total occlusion cut-off, contrast front and
// washout, hover and selection halos, teaching markers, and the hit-test regions. Canvas
// drawing; the math lives in the pure modules fluoro-stenosis.js and fluoro-contrast.js.

import { projectPoint } from './fluoro-projection.js';
import { lumenFraction, shoulderWidth, eccentricLumen, LESION_ZONE_HALF_PX } from './fluoro-stenosis.js';
import { lesionArc, frontOn, opacityAt } from './fluoro-contrast.js';

const CONTRAST_RGB = '12, 12, 14';
const MARKER_RED = '#dc2626';
const HALO_PX = 8;
const EDGE_SOFT_PX = 1.3;
const EDGE_SOFT_ALPHA = 0.3;
/** Core opacity: small branches hold less contrast than large ones (designed display values). */
const CORE_ALPHA_MIN = 0.72;
const CORE_ALPHA_MAX = 0.95;
const CORE_ALPHA_FULL_MM = 4;
/** Ribbon sampling step: coarse along the vessel, fine through a lesion (canvas px). */
const STEP_PX = 1.6;
const LESION_STEP_PX = 0.6;
/** Catmull-Rom subdivisions per centreline segment (display smoothing only). */
const SUBDIV = 5;
const CALIBER_TO_PX = 1.3;
const MIN_VESSEL_PX = 1.6;
/** Distal end of a vessel is drawn this much narrower than its origin. */
const DISTAL_TAPER = 0.3;
const FORESHORTENING_COLORS = Object.freeze({ excellent: 'rgba(16, 185, 129, 0.92)', moderate: 'rgba(234, 179, 8, 0.92)', severe: 'rgba(239, 68, 68, 0.92)' });

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return { x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) };
}

/** Smoothed screen path through the projected vertices, with the arc of every vertex. */
function buildPath(vertices) {
  const n = vertices.length;
  const pts = [vertices[0]];
  for (let i = 0; i < n - 1; i++) {
    const p0 = vertices[Math.max(0, i - 1)];
    const p3 = vertices[Math.min(n - 1, i + 2)];
    for (let k = 1; k <= SUBDIV; k++) pts.push(k === SUBDIV ? vertices[i + 1] : catmull(p0, vertices[i], vertices[i + 1], p3, k / SUBDIV));
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const vertexArc = vertices.map((_, i) => cum[i * SUBDIV]);
  return { pts, cum, vertexArc, total: cum[cum.length - 1] };
}

/** Point and unit tangent at an arc position; `hint` is a starting index for monotonic walks. */
function pointAt(path, s, hint = 0) {
  const { pts, cum } = path;
  let i = Math.min(hint, pts.length - 2);
  while (i > 0 && cum[i] > s) i--;
  while (i < pts.length - 2 && cum[i + 1] < s) i++;
  const len = cum[i + 1] - cum[i] || 1;
  const t = Math.max(0, Math.min(1, (s - cum[i]) / len));
  const a = pts[i];
  const b = pts[i + 1];
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, tx: (b.x - a.x) / len, ty: (b.y - a.y) / len, i };
}

/** Maps an arc between two arc tables with the same vertices (linear inside each segment). */
function mapArc(from, to, s) {
  let i = 0;
  while (i < from.length - 2 && from[i + 1] < s) i++;
  const t = Math.max(0, Math.min(1, (s - from[i]) / ((from[i + 1] - from[i]) || 1)));
  return to[i] + (to[i + 1] - to[i]) * t;
}

/** Filled lumen between s0 and s1 with a half-width and centre-shift profile (px). */
function fillRibbon(ctx, path, s0, s1, profile, style, step) {
  if (s1 - s0 < 0.2) return;
  const left = [];
  const right = [];
  let hint = 0;
  for (let s = s0; ; s += step) {
    const at = Math.min(s, s1);
    const p = pointAt(path, at, hint);
    hint = p.i;
    const { half, shift } = profile(at);
    left.push(p.x - p.ty * (shift + half), p.y + p.tx * (shift + half));
    right.push(p.x - p.ty * (shift - half), p.y + p.tx * (shift - half));
    if (at >= s1) break;
  }
  ctx.beginPath();
  ctx.moveTo(left[0], left[1]);
  for (let k = 2; k < left.length; k += 2) ctx.lineTo(left[k], left[k + 1]);
  for (let k = right.length - 2; k >= 0; k -= 2) ctx.lineTo(right[k], right[k + 1]);
  ctx.closePath();
  ctx.fillStyle = style;
  ctx.fill();
}

function strokeDashed(ctx, path, s0, s1, width, style) {
  if (s1 - s0 < 0.25) return;
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = width;
  ctx.strokeStyle = style;
  ctx.beginPath();
  const a = pointAt(path, s0);
  ctx.moveTo(a.x, a.y);
  path.cum.forEach((c, i) => { if (c > s0 && c < s1) ctx.lineTo(path.pts[i].x, path.pts[i].y); });
  const b = pointAt(path, s1);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function vesselStyle(op, opts) {
  if (opts.selected) return '#2563eb';
  if (opts.hovered) return '#0284c7';
  if (opts.metric && opts.showForeshortening) return FORESHORTENING_COLORS[opts.metric.rating];
  const k = Math.min(1, (opts.caliberMm || 3) / CORE_ALPHA_FULL_MM);
  return `rgba(${CONTRAST_RGB}, ${Math.min(1, op * (CORE_ALPHA_MIN + (CORE_ALPHA_MAX - CORE_ALPHA_MIN) * k)).toFixed(3)})`;
}

function softStyle(op, opts) {
  if (opts.selected || opts.hovered || opts.showForeshortening) return null;
  return `rgba(${CONTRAST_RGB}, ${(op * EDGE_SOFT_ALPHA).toFixed(3)})`;
}

/** One span of lumen: a soft edge ribbon, then the core ribbon. */
function drawSpan(ctx, path, s0, s1, lumen, op, opts, step = STEP_PX) {
  if (op <= 0.003 && !opts.selected && !opts.hovered) return;
  if (opts.dashed) { strokeDashed(ctx, path, s0, s1, lumen.width(s0), vesselStyle(op, opts)); return; }
  const soft = softStyle(op, opts);
  if (soft) fillRibbon(ctx, path, s0, s1, s => ({ half: lumen.half(s) + EDGE_SOFT_PX / 2, shift: lumen.shift(s) }), soft, step);
  fillRibbon(ctx, path, s0, s1, s => ({ half: lumen.half(s), shift: lumen.shift(s) }), vesselStyle(op, opts), step);
}

function lesionGeometry(v, path, lesion, frame) {
  const sL = lesionArc(path.vertexArc, lesion.posFraction ?? 0.5);
  const occluded = lesion.pct >= 100;
  let residual = lumenFraction(lesion.pct);
  let shift = 0;
  if (lesion.eccentric && !occluded) {
    const seg = Math.min(v.points.length - 2, Math.floor((lesion.posFraction ?? 0.5) * (v.points.length - 1)));
    const a = v.points[seg];
    const b = v.points[seg + 1];
    const ecc = eccentricLumen(lesion, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], frame.alpha, frame.beta);
    residual = lumenFraction(100 - ecc.residual * 100);
    shift = ecc.shift;
  }
  return { sL, occluded, residual, shift, zone: LESION_ZONE_HALF_PX };
}

/** Width profile of a vessel: distal taper (to endRatio of the origin), then the lesion narrowing if any. */
function lumenProfile(path, base, geo, endRatio = 1 - DISTAL_TAPER) {
  const width = s => base * (1 - (1 - endRatio) * Math.min(1, s / (path.total || 1)));
  if (!geo) return { width, half: s => width(s) / 2, shift: () => 0 };
  const factor = s => (geo.occluded
    ? (s < geo.sL - geo.zone ? 1 : shoulderWidth(Math.max(0, geo.sL - s - 1.5), 0))
    : shoulderWidth(s - geo.sL, geo.residual));
  const half = s => width(s) * factor(s) / 2;
  const shift = s => {
    if (geo.occluded || !geo.shift) return 0;
    const f = factor(s);
    return geo.shift * (width(s) / 2) * (1 - f) / Math.max(1e-6, 1 - geo.residual);
  };
  return { width, half, shift };
}

function drawLesionVessel(ctx, path, geo, lumen, end, op, opts) {
  const { sL, zone } = geo;
  drawSpan(ctx, path, 0, Math.min(end, sL - zone), lumen, op.prox, opts);
  if (end <= sL - zone) return;
  const zoneEnd = Math.min(end, geo.occluded ? sL : sL + zone);
  const zoneOpts = opts.marker ? { ...opts, selected: false, hovered: false, showForeshortening: false } : opts;
  if (opts.marker) {
    fillRibbon(ctx, path, sL - zone, zoneEnd, s => ({ half: lumen.half(s), shift: lumen.shift(s) }), MARKER_RED, LESION_STEP_PX);
  } else {
    drawSpan(ctx, path, sL - zone, zoneEnd, lumen, geo.occluded ? op.prox : op.dist, zoneOpts, LESION_STEP_PX);
  }
  if (!geo.occluded && end > sL + zone) drawSpan(ctx, path, sL + zone, end, lumen, op.dist, opts);
}

function drawMarker(ctx, path, geo, pct) {
  const p = pointAt(path, geo.sL);
  ctx.fillStyle = MARKER_RED;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 1;
  ctx.font = 'bold 10px ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.strokeText(`-%${pct}`, p.x + 8, p.y - 4);
  ctx.fillText(`-%${pct}`, p.x + 8, p.y - 4);
}

function drawHalo(ctx, pts, width, selected) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = selected ? 'rgba(59, 130, 246, 0.45)' : 'rgba(14, 165, 233, 0.35)';
  ctx.lineWidth = width + HALO_PX;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
}

function spanOpacity(entry, path, s0, s1, inj) {
  if (s1 <= s0) return 0;
  return opacityAt(entry, mapArc(path.vertexArc, entry.cum, (s0 + s1) / 2), inj.t, inj.hold) * inj.scale;
}

/** Hit-test points: the projected vertices, cut at a total occlusion. */
function visiblePoints(vertices, path, geo) {
  if (!geo || !geo.occluded) return vertices;
  const kept = vertices.filter((_, i) => path.vertexArc[i] < geo.sL);
  const p = pointAt(path, geo.sL);
  return [...kept, { x: p.x, y: p.y, raw: null }];
}

/**
 * Draws one vessel and returns its hit-test region.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} v vessel from CORONARY_VESSEL_TREES (or a tree of the same structure; caliberEndMm optional)
 * @param {object} frame { alpha, beta, beatPhase, originX, originY, scale }
 * @param {object} env { lesion, entry, inj:{t, hold, scale}, opts:{hovered, selected, metric, showForeshortening, hideLesionMarkers} }
 * @returns {{id:string, points:object[], midPoint:object, vessel:object}}
 */
export function drawVessel(ctx, v, frame, env) {
  const vertices = v.points.map(pt => {
    const pr = projectPoint(pt, frame.alpha, frame.beta, frame.beatPhase);
    return { x: frame.originX + pr.u * frame.scale, y: frame.originY + pr.v * frame.scale, raw: pr };
  });
  const path = buildPath(vertices);
  const { lesion, entry, inj } = env;
  const opts = { ...env.opts, dashed: Boolean(v.dashed), caliberMm: v.caliberMm };
  const geo = lesion ? lesionGeometry(v, path, lesion, frame) : null;
  const base = Math.max(MIN_VESSEL_PX, (v.caliberMm || 3.0) * CALIBER_TO_PX);
  // Optional v.caliberEndMm (generated trees) sets the distal calibre; otherwise the fixed taper.
  const endPx = v.caliberEndMm > 0 ? Math.max(MIN_VESSEL_PX, v.caliberEndMm * CALIBER_TO_PX) : null;
  const lumen = lumenProfile(path, base, geo, endPx ? Math.min(1, endPx / base) : undefined);
  const visible = visiblePoints(vertices, path, geo);
  const end = mapArc(entry.cum, path.vertexArc, frontOn(entry, inj.t, inj.hold));
  ctx.save();
  if (opts.hovered || opts.selected) drawHalo(ctx, visible, base, opts.selected);
  if (!geo) {
    drawSpan(ctx, path, 0, end, lumen, spanOpacity(entry, path, 0, end, inj), opts);
  } else {
    const op = {
      prox: spanOpacity(entry, path, 0, Math.min(end, geo.sL), inj),
      dist: spanOpacity(entry, path, geo.sL + geo.zone, Math.max(end, geo.sL + geo.zone + 1), inj)
    };
    const marker = !opts.hideLesionMarkers;
    drawLesionVessel(ctx, path, geo, lumen, end, op, { ...opts, marker });
    if (marker) drawMarker(ctx, path, geo, lesion.pct);
  }
  ctx.restore();
  return { id: v.id, points: visible, midPoint: visible[Math.floor(visible.length / 2)], vessel: v };
}
