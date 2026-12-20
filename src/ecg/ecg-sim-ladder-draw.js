// Ladder (Lewis) diagram under the live ECG monitor strip: three rows (A, AV, V)
// on a second canvas, time-aligned with the trace through the caliper geometry.
import { xForTime, HEAD_GAP_PX } from './ecg-caliper.js';
import { buildSimLadder } from './ecg-sim-ladder-model.js';

export const LADDER_W = 760, LADDER_H = 104;
export const LADDER_TEXT = Object.freeze({
  tr: Object.freeze({
    title: 'Merdiven diyagramı (Lewis)',
    legend: 'çizgi: iletim · çubuk: blok · nokta: ektopik/kaçış odağı',
    blind: 'Kendin Oku modunda gizli: önce ritmi kendin çöz.',
    atrialNone: 'izde atriyal aktivite çizilmiyor',
    chaotic: 'Ayrık atriyal ve ventriküler olay yok: bu ritimde merdiven çizilmez.',
    flutterUnmatched: 'Bu izdeki flutter dalga sayısı etiketle uyuşmuyor; merdiven gösterilmiyor.',
  }),
  en: Object.freeze({
    title: 'Ladder diagram (Lewis)',
    legend: 'line: conduction · bar: block · dot: ectopic/escape focus',
    blind: 'Hidden in Read It Yourself mode: work out the rhythm first.',
    atrialNone: 'atrial activity not drawn on this trace',
    chaotic: 'No discrete atrial or ventricular events: no ladder for this rhythm.',
    flutterUnmatched: 'Flutter wave count on this trace does not match its label; ladder not shown.',
  }),
});

const X0 = 44, X_RIGHT = 748, LABEL_X = 36;
const ROW_H = 28, A_TOP = 16, AV_TOP = 44, V_TOP = 72, V_BOTTOM = 100;
const ROW_INSET = 3, BLOCK_REACH_SEC = 0.07, BLOCK_DROP = 0.55, BLOCK_BAR_PX = 10;
const ECTOPIC_DOT_Y = 0.45, EXIT_DOT_Y = 0.55, DOT_R = 3;
const AF_STUB_SEC = 0.08, FIB_STEP_SEC = 0.04, FIB_AMP_PX = 8;
const COL = Object.freeze({
  bg: '#fff9f5', border: '#cbd5e1', band: 'rgba(15,23,42,0.035)', label: '#475569', muted: '#64748b',
  sinus: '#b45309', conduct: '#be123c', ventricle: '#047857', block: '#dc2626', focus: '#7c3aed', fib: '#b4530999',
});
const DASH_DISSOCIATED = [3, 3];

const pxPerSec = (geom) => geom.usableW / geom.spanSec;
const headX = ({ sweepSec, spanSec, x0, usableW }) => x0 + ((sweepSec % spanSec) / spanSec) * usableW;
const crossesHead = (x1, x2, head) => (x1 - head) * (x2 - head) < 0;

/** Same backing-store pattern as the main canvas; returns the 2d context. */
function prepareCanvas(canvas) {
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  canvas.dataset.logicalW = String(LADDER_W);
  canvas.dataset.logicalH = String(LADDER_H);
  if (canvas.width !== Math.round(LADDER_W * dpr) || canvas.height !== Math.round(LADDER_H * dpr)) {
    canvas.width = Math.round(LADDER_W * dpr);
    canvas.height = Math.round(LADDER_H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  return ctx;
}

function line(ctx, x1, y1, x2, y2, color, width = 1.6, dash = []) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function dot(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, DOT_R, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
  ctx.textAlign = 'left';
}

function paintFrame(ctx, t) {
  ctx.fillStyle = COL.bg;
  ctx.fillRect(0, 0, LADDER_W, LADDER_H);
  line(ctx, 0, 0.5, LADDER_W, 0.5, COL.border, 1);
  [[A_TOP, 'A', false], [AV_TOP, 'AV', true], [V_TOP, 'V', false]].forEach(([top, label, shaded]) => {
    if (shaded) { ctx.fillStyle = COL.band; ctx.fillRect(X0, top, X_RIGHT - X0, ROW_H); }
    text(ctx, label, LABEL_X, top + ROW_H / 2 + 4, '700 11px ui-monospace, SFMono-Regular, monospace', COL.label, 'right');
  });
  text(ctx, t.title, X0, 11, '700 10.5px ui-sans-serif, system-ui, sans-serif', COL.label);
  text(ctx, t.legend, X_RIGHT, 11, '600 9.5px ui-sans-serif, system-ui, sans-serif', COL.muted, 'right');
}

function paintNote(ctx, message) {
  text(ctx, message, (X0 + X_RIGHT) / 2, (A_TOP + V_BOTTOM) / 2 + 3, '600 10.5px ui-sans-serif, system-ui, sans-serif', COL.muted, 'center');
}

/** True when a segment may be drawn: both ends on screen, one side of the sweep head, in time order. */
function segmentOk(xa, ta, xb, tb, head) {
  if (xa === null || xb === null || crossesHead(xa, xb, head)) return false;
  return (xb - xa) * (tb - ta) >= 0;
}

function drawFibrillation(ctx, geom, head) {
  const step = FIB_STEP_SEC * pxPerSec(geom);
  const mid = A_TOP + ROW_H / 2;
  ctx.strokeStyle = COL.fib;
  ctx.lineWidth = 1;
  ctx.beginPath();
  let down = false;
  for (let i = 0, x = geom.x0; x <= geom.x0 + geom.usableW; i++, x += step) {
    const y = mid + (i % 2 ? 1 : -1) * FIB_AMP_PX * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.3)));
    const gap = down && crossesHead(x - step, x, head);
    if (!down || gap) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    down = true;
  }
  ctx.stroke();
}

function drawAtrialEvent(ctx, a, x, L, geom, head) {
  const reach = BLOCK_REACH_SEC * pxPerSec(geom);
  const width = a.kind === 'F' ? 1.2 : 1.6;
  if (a.fate === 'dissociated') return line(ctx, x, A_TOP + ROW_INSET, x, AV_TOP, COL.muted, width, DASH_DISSOCIATED);
  if (a.origin === 'ectopic') {
    dot(ctx, x, A_TOP + ROW_H * ECTOPIC_DOT_Y, COL.sinus);
    line(ctx, x, A_TOP + ROW_H * ECTOPIC_DOT_Y, x, AV_TOP, COL.sinus, width);
  } else line(ctx, x, A_TOP + ROW_INSET, x, AV_TOP, COL.sinus, width);
  if (a.fate === 'blocked' && !crossesHead(x, x + reach, head)) {
    line(ctx, x, AV_TOP, x + reach, AV_TOP + ROW_H * BLOCK_DROP, COL.block);
    line(ctx, x + reach - BLOCK_BAR_PX / 2, AV_TOP + ROW_H * BLOCK_DROP, x + reach + BLOCK_BAR_PX / 2, AV_TOP + ROW_H * BLOCK_DROP, COL.block, 2.4);
  }
  if (a.fate === 'conducted' && a.vIndex !== undefined) {
    const v = L.ventricular[a.vIndex], xv = xForTime(v.t, geom);
    if (segmentOk(x, a.t, xv, v.t, head)) line(ctx, x, AV_TOP, xv, V_TOP, COL.conduct);
  }
}

function drawRetrograde(ctx, a, x, L, geom, head) {
  const v = a.vIndex === undefined ? null : L.ventricular[a.vIndex];
  const xv = v ? xForTime(v.t, geom) : null;
  if (xv === null || !segmentOk(xv, v.t, x, a.t, head)) return;
  line(ctx, xv, AV_TOP + ROW_H / 2, x, A_TOP + ROW_INSET, COL.sinus);
}

function drawVentricularEvent(ctx, v, x, xA, geom, head) {
  const stub = AF_STUB_SEC * pxPerSec(geom);
  if (v.origin === 'escape') dot(ctx, x, V_TOP, COL.focus);
  if (v.origin === 'ectopic') dot(ctx, x, V_TOP + ROW_H * EXIT_DOT_Y, COL.focus);
  if (v.origin === 'reentry') {
    dot(ctx, x, AV_TOP + ROW_H / 2, COL.conduct);
    line(ctx, x, AV_TOP + ROW_H / 2, x, V_TOP, COL.conduct);
  }
  if (v.origin === 'af' && !crossesHead(x - stub, x, head)) line(ctx, x - stub, AV_TOP + 2, x, V_TOP, COL.conduct);
  if (v.deltaT !== undefined) {
    const xd = xForTime(v.deltaT, geom);
    if (xA !== null && segmentOk(xA, 0, xd, 1, head)) line(ctx, xA, AV_TOP, xd, V_TOP, COL.focus, 1.4, DASH_DISSOCIATED);
  }
  line(ctx, x, V_TOP, x, V_BOTTOM - ROW_INSET, COL.ventricle);
}

function drawEvents(ctx, L, geom, lang) {
  const head = headX(geom);
  const xs = (list) => list.map((e) => xForTime(e.t, geom));
  const xa = xs(L.atrial), xv = xs(L.ventricular);
  if (L.atrialMode === 'fibrillation') drawFibrillation(ctx, geom, head);
  if (L.atrialMode === 'none') text(ctx, LADDER_TEXT[lang].atrialNone, (X0 + X_RIGHT) / 2, A_TOP + ROW_H / 2 + 3, 'italic 600 10px ui-sans-serif, system-ui, sans-serif', COL.muted, 'center');
  L.atrial.forEach((a, i) => {
    if (xa[i] === null) return;
    if (a.kind === 'retro') drawRetrograde(ctx, a, xa[i], L, geom, head);
    else drawAtrialEvent(ctx, a, xa[i], L, geom, head);
  });
  L.ventricular.forEach((v, i) => {
    if (xv[i] === null) return;
    drawVentricularEvent(ctx, v, xv[i], v.aIndex === undefined ? null : xa[v.aIndex], geom, head);
  });
}

/** Draws the three-row ladder for the condition under the live strip. */
export function drawSimLadder(canvas, { cond, rrSec, geom, lang, blind }) {
  const ctx = prepareCanvas(canvas);
  const t = LADDER_TEXT[lang] || LADDER_TEXT.en;
  paintFrame(ctx, t);
  if (blind) {
    paintNote(ctx, t.blind);
  } else {
    const fromSec = Math.max(0, geom.sweepSec - geom.spanSec - 0.5);
    const L = buildSimLadder(cond, { rrSec, fromSec, toSec: geom.sweepSec });
    if (L.supported) drawEvents(ctx, L, geom, lang in LADDER_TEXT ? lang : 'en');
    else paintNote(ctx, t[L.reason]);
  }
  if (geom.running) {
    const head = headX(geom);
    ctx.fillStyle = COL.bg;
    ctx.fillRect(head, A_TOP, HEAD_GAP_PX, LADDER_H - A_TOP);   // rows only: the title line stays readable
  }
}
