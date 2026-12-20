/**
 * Live sweep of the follow-up console (cied/#/followup): ring buffers of the surface ECG and the
 * EGM channels with an erase bar, and the marker channel (AS / AP / VS / VP with intervals).
 * The sweep object is mutable on purpose (typed ring buffers filled every frame); the model and
 * the session stay pure. One drawing function; the caller owns the canvas and the frame loop.
 */
import { CHANNELS, TAIL_MS, sampleChannel } from './fu-waves.mjs';

export const WINDOW_MS = 6000;
export const SAMPLE_MS = 2;
const SLOTS = WINDOW_MS / SAMPLE_MS;
const ERASE_MS = 120;
const LABEL_PX = 58;
const MARKER_COLORS = Object.freeze({ AS: '#7fd8aa', VS: '#7fd8aa', AP: '#f4cb75', VP: '#f4cb75', AR: '#8d99a8', MS: '#e2675a', 'MS-': '#e2675a' });
const CHANNEL_COLORS = Object.freeze({ ecg: '#d3dae3', aegm: '#9fd7ff', vegm: '#65c9bb' });
const ATRIAL_MARKERS = Object.freeze(['AS', 'AP', 'AR']);

/** New empty sweep. */
export function createSweep() {
  return { time: 0, buffers: Object.fromEntries(CHANNELS.map((id) => [id, new Float32Array(SLOTS)])), recent: [], markers: [] };
}

/**
 * Add model events and fill the buffers up to `until` (ms).
 * @param {object} sweep
 * @param {object[]} events new model events (time order)
 * @param {number} until model time
 * @param {object} leads lead data for EGM scaling
 */
export function fillSweep(sweep, events, until, leads) {
  for (const event of events) {
    if (event.kind === 'marker') sweep.markers.push(event); else sweep.recent.push(event);
  }
  for (let t = sweep.time + SAMPLE_MS; t <= until; t += SAMPLE_MS) {
    const slot = Math.floor(t / SAMPLE_MS) % SLOTS;
    for (const id of CHANNELS) sweep.buffers[id][slot] = sampleChannel(id, t, sweep.recent, leads);
    sweep.time = t;
  }
  sweep.recent = sweep.recent.filter((e) => e.t > sweep.time - TAIL_MS);
  sweep.markers = sweep.markers.filter((m) => m.t > sweep.time - WINDOW_MS);
  return sweep;
}

/** Frozen copy of a sweep (for the freeze button). */
export function snapshotSweep(sweep) {
  return { time: sweep.time, buffers: Object.fromEntries(CHANNELS.map((id) => [id, sweep.buffers[id].slice()])), recent: [], markers: sweep.markers.slice() };
}

const xOf = (t, left, span) => left + ((t % WINDOW_MS) / WINDOW_MS) * span;
const inErase = (t, time) => { const ahead = (t - time + WINDOW_MS) % WINDOW_MS; return ahead > 0 && ahead < ERASE_MS; };

function drawGrid(ctx, left, right, top, bottom) {
  for (let ms = 0; ms <= WINDOW_MS; ms += 200) {
    const x = left + (ms / WINDOW_MS) * (right - left);
    ctx.strokeStyle = ms % 1000 === 0 ? '#1f2833' : '#131920';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
  }
}

function drawTrace(ctx, sweep, id, box) {
  const { left, span, mid, scale, top, height } = box;
  const buffer = sweep.buffers[id];
  const head = Math.floor(sweep.time / SAMPLE_MS) % SLOTS;
  const perPx = SLOTS / span;
  ctx.save();
  ctx.beginPath(); ctx.rect(left, top, span, height); ctx.clip();
  ctx.strokeStyle = CHANNEL_COLORS[id]; ctx.lineWidth = 1.2; ctx.beginPath();
  let drawing = false;
  for (let px = 0; px < span; px++) {
    const from = Math.floor(px * perPx), to = Math.max(from + 1, Math.floor((px + 1) * perPx));
    const ahead = (from - head + SLOTS) % SLOTS;
    if (ahead > 0 && ahead < ERASE_MS / SAMPLE_MS) { drawing = false; continue; }
    let v = buffer[from];
    for (let k = from + 1; k < to; k++) if (Math.abs(buffer[k]) > Math.abs(v)) v = buffer[k];
    const y = mid - v * scale;
    if (drawing) ctx.lineTo(left + px, y); else { ctx.moveTo(left + px, y); drawing = true; }
  }
  ctx.stroke();
  ctx.restore();
}

function drawMarkers(ctx, sweep, box) {
  const { left, span, mid, height } = box;
  ctx.strokeStyle = '#2a323d'; ctx.beginPath(); ctx.moveTo(left, mid); ctx.lineTo(left + span, mid); ctx.stroke();
  ctx.font = '600 10px ui-monospace, monospace';
  for (const m of sweep.markers) {
    if (inErase(m.t, sweep.time)) continue;
    const x = xOf(m.t, left, span), up = ATRIAL_MARKERS.includes(m.label), color = MARKER_COLORS[m.label] || '#d3dae3';
    const tip = up ? mid - height * 0.38 : mid + height * 0.38;
    ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, mid); ctx.lineTo(x, tip); ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(m.label, x + 3, up ? tip + 9 : tip - 2);
    if (m.interval !== null && m.label !== 'AR') { ctx.fillStyle = '#8d99a8'; ctx.fillText(String(m.interval), x + 3, up ? tip + 19 : tip - 12); }
  }
}

/**
 * Draw the sweep: rows of channels (ids from CHANNELS or 'markers').
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {object} sweep
 * @param {{ rows: string[], labels: object, gains?: object, speed?: number }} opts
 */
export function drawSweep(ctx, w, h, sweep, { rows, labels, gains = {}, speed = 1 }) {
  const left = LABEL_PX, right = w - 6, top = 6, bottom = h - 16, span = right - left;
  const rowH = (bottom - top) / rows.length;
  ctx.fillStyle = '#07090c'; ctx.fillRect(0, 0, w, h);
  drawGrid(ctx, left, right, top, bottom);
  rows.forEach((id, r) => {
    const box = { left, span, top: top + r * rowH, height: rowH, mid: top + (r + 0.5) * rowH, scale: rowH * 0.4 * (gains[id] || 1) };
    ctx.fillStyle = id === 'markers' ? '#c3ccd7' : CHANNEL_COLORS[id];
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillText(labels[id] || id, 6, box.mid + 3);
    if (id === 'markers') drawMarkers(ctx, sweep, box); else drawTrace(ctx, sweep, id, box);
  });
  const head = xOf(sweep.time, left, span);
  ctx.fillStyle = 'rgba(90, 169, 230, .18)';
  ctx.fillRect(head, top, Math.max(2, (ERASE_MS / WINDOW_MS) * span), bottom - top);
  ctx.fillStyle = '#6b7787'; ctx.font = '10px ui-monospace, monospace';
  ctx.fillText(`${WINDOW_MS / 1000} s · x${speed}`, right - 60, h - 4);
}
