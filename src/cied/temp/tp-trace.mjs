/**
 * Trace store and monitor drawing of the temporary pacing simulator: lead II with the pacing
 * artefacts, arterial pressure and pleth on one sweep with an erase bar. The store keeps the last
 * HISTORY_MS, so a stopped monitor can be stepped back. The buffers are mutable on purpose (typed
 * arrays filled every frame); the model and the session stay pure.
 */
import { SAMPLE_MS } from './tp-monitor.mjs';

export const HISTORY_MS = 48000;
export const WINDOW_MS = 8000;
const NARROW_WINDOW_MS = 5000;
const NARROW_PX = 560;
const SLOTS = HISTORY_MS / SAMPLE_MS;
const ERASE_MS = 160;
const CHANNELS = Object.freeze(['ecg', 'art', 'pleth']);
/** Value range of each row (bottom, top). */
const RANGE = Object.freeze({ ecg: [-1.15, 1.35], art: [20, 140], pleth: [-0.15, 1.7] });
const ROW_SHARE = Object.freeze({ ecg: 0.42, art: 0.34, pleth: 0.24 });
const ART_TICKS = Object.freeze([40, 80, 120]);
export const COLORS = Object.freeze({ ecg: '#7fd8aa', art: '#f0857a', pleth: '#8fc7ee', stim: '#f4cb75' });

/** New empty store. */
export function createTrace() {
  return { time: 0, buffers: Object.fromEntries(CHANNELS.map((id) => [id, new Float32Array(SLOTS)])), events: [], frames: [] };
}

const slotOf = (t) => Math.floor(t / SAMPLE_MS) % SLOTS;

/** Sample writer for runMonitor. */
export const writer = (trace) => (t, sample) => {
  for (const id of CHANNELS) trace.buffers[id][slotOf(t)] = sample[id];
  trace.time = t;
};

/** Keep the box events and one monitor state per step for the review. */
export function keep(trace, events, monitor) {
  trace.events.push(...events.filter((e) => e.kind === 'stim' || e.kind === 'sense'));
  trace.frames.push(monitor);
  const from = trace.time - HISTORY_MS + WINDOW_MS;
  while (trace.events.length && trace.events[0].t < from) trace.events.shift();
  while (trace.frames.length > 1 && trace.frames[0].t < from) trace.frames.shift();
}

/** Oldest time that can be reviewed. */
export const oldest = (trace) => Math.max(0, trace.frames[0]?.t ?? 0);
/** Monitor state at a reviewed time. */
export const frameAt = (trace, t) => trace.frames.findLast((f) => f.t <= t) ?? trace.frames[0];
/** Box events of one lamp within `ms` before time t. */
export const lampOn = (trace, t, kind, ch, ms) => trace.events.some((e) => e.kind === kind && e.ch === ch && e.t <= t && e.t > t - ms);

function rowsOf(top, height) {
  let y = top;
  return CHANNELS.map((id) => { const row = { id, top: y, height: height * ROW_SHARE[id] }; y += row.height; return row; });
}
const yOf = (row, v) => { const [lo, hi] = RANGE[row.id]; return row.top + row.height * (1 - (v - lo) / (hi - lo)); };

function drawScale(ctx, box, rows, windowMs) {
  ctx.lineWidth = 1;
  for (let ms = 0; ms <= windowMs; ms += 1000) {
    const x = box.left + (ms / windowMs) * box.span;
    ctx.strokeStyle = '#17202a'; ctx.beginPath(); ctx.moveTo(x, box.top); ctx.lineTo(x, box.top + box.height); ctx.stroke();
  }
  const art = rows.find((r) => r.id === 'art');
  ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#7d8896';
  for (const v of ART_TICKS) {
    const y = yOf(art, v);
    ctx.strokeStyle = '#1c2530'; ctx.beginPath(); ctx.moveTo(box.left, y); ctx.lineTo(box.left + box.span, y); ctx.stroke();
    ctx.fillText(String(v), box.left - 24, y + 3);
  }
}

function drawRow(ctx, trace, row, box, view, windowMs) {
  const buffer = trace.buffers[row.id], start = Math.floor(view / windowMs) * windowMs;
  ctx.strokeStyle = COLORS[row.id]; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.beginPath();
  let pen = false;
  const step = Math.max(SAMPLE_MS, windowMs / box.span / 2);
  for (let ms = 0; ms < windowMs; ms += step) {
    const t = start + ms <= view ? start + ms : start + ms - windowMs;
    if (t <= 0 || t - (view - windowMs) < ERASE_MS) { pen = false; continue; }
    const x = box.left + (ms / windowMs) * box.span, y = yOf(row, buffer[slotOf(t)]);
    if (pen) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    pen = true;
  }
  ctx.stroke();
}

function drawStimuli(ctx, trace, row, box, view, windowMs) {
  ctx.strokeStyle = COLORS.stim; ctx.fillStyle = COLORS.stim; ctx.lineWidth = 1.4; ctx.font = '700 9px ui-monospace, monospace';
  for (const e of trace.events) {
    if (e.kind !== 'stim' || e.t > view || e.t < view - windowMs + ERASE_MS) continue;
    const x = box.left + ((e.t % windowMs) / windowMs) * box.span;
    ctx.beginPath(); ctx.moveTo(x, yOf(row, 0) + 3); ctx.lineTo(x, yOf(row, e.ch === 'A' ? 0.6 : 1)); ctx.stroke();
    ctx.fillText(e.ch, x - 3, yOf(row, e.ch === 'A' ? 0.6 : 1) - 3);
  }
}

/**
 * Draw the monitor as seen at time `view`.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ ecg: string, art: string, pleth: string }} labels
 */
export function drawTrace(ctx, w, h, trace, view, labels) {
  const windowMs = w < NARROW_PX ? NARROW_WINDOW_MS : WINDOW_MS;
  const box = { left: 32, top: 8, span: w - 40, height: h - 16 };
  const rows = rowsOf(box.top, box.height);
  ctx.fillStyle = '#07090c'; ctx.fillRect(0, 0, w, h);
  drawScale(ctx, box, rows, windowMs);
  for (const row of rows) {
    drawRow(ctx, trace, row, box, view, windowMs);
    ctx.fillStyle = COLORS[row.id]; ctx.font = '600 11px system-ui, sans-serif'; ctx.fillText(labels[row.id], box.left + 4, row.top + 11);
  }
  drawStimuli(ctx, trace, rows[0], box, view, windowMs);
}
