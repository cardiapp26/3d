// Interval caliper for the single-lead live monitor. Pure and DOM-free: the
// simulator owns the state and the canvas. Times are strip seconds (the same
// axis the trace is sampled on), so a reading is the time between the two
// samples that are drawn at the two clicked positions.

export const STRIP_X0 = 44;             // left edge of the trace in canvas px
export const HEAD_GAP_PX = 24;          // blank gap drawn after the sweep head while running
export const MS_PER_SEC = 1000;
export const MS_PER_MIN = 60000;
export const MM_PER_SEC_BY_SPEED = { 25: 25, 50: 50 };
const MM_DECIMALS = 10;                 // mm shown to 0.1

/** Empty caliper. */
export const noCaliper = () => ({ a: null, b: null });

/** Next caliper after a click: first point, then second; a third click starts over. */
export function placeCaliper(caliper, tSec) {
  if (!Number.isFinite(tSec)) return caliper;
  return caliper.a == null || caliper.b != null ? { a: tSec, b: null } : { a: caliper.a, b: tSec };
}

/** Interval between the two points in whole ms, or null while a point is missing. */
export function caliperSpanMs(caliper) {
  if (caliper.a == null || caliper.b == null) return null;
  return Math.round(Math.abs(caliper.b - caliper.a) * MS_PER_SEC);
}

function headX({ sweepSec, spanSec, x0, usableW }) {
  return x0 + ((sweepSec % spanSec) / spanSec) * usableW;
}

/**
 * Strip time drawn at canvas x. Mirrors the trace loop: time runs on from the
 * left edge to the sweep head, then restarts one span earlier. Null inside the
 * blank gap that follows the head while the trace is running.
 */
export function timeAtX(x, geom) {
  const { sweepSec, spanSec, x0, usableW, running } = geom;
  const head = headX(geom);
  if (running && x > head && x < head + HEAD_GAP_PX) return null;
  const relSec = ((x - x0) / usableW) * spanSec;
  const sampleSec = Math.floor(sweepSec / spanSec) * spanSec + relSec - (x > head ? spanSec : 0);
  return Math.max(0, sampleSec);
}

/** Canvas x where strip time t is drawn, or null when t is not on screen. */
export function xForTime(tSec, geom) {
  const { sweepSec, spanSec, x0, usableW } = geom;
  if (!Number.isFinite(tSec) || tSec > sweepSec || tSec <= sweepSec - spanSec) return null;
  const baseSec = Math.floor(sweepSec / spanSec) * spanSec;
  const relSec = tSec >= baseSec ? tSec - baseSec : tSec - baseSec + spanSec;
  return x0 + (relSec / spanSec) * usableW;
}

/** True when the two points lie on opposite sides of the sweep head. */
export function caliperStraddles(caliper, geom) {
  if (caliper.a == null || caliper.b == null) return false;
  const xa = xForTime(caliper.a, geom), xb = xForTime(caliper.b, geom);
  if (xa == null || xb == null) return false;
  const head = headX(geom);
  return (xa > head) !== (xb > head);
}

const TEXT = {
  tr: {
    hint: 'Ölçmek için iki noktaya dokunun',
    second: 'İkinci noktaya dokunun',
    rate: '/dk',
    straddle: 'noktalar tarama çizgisinin iki yanında',
  },
  en: {
    hint: 'Tap two points to measure',
    second: 'Tap the second point',
    rate: '/min',
    straddle: 'points straddle the sweep head',
  },
};

/** Numbers and text for the readout under the strip. */
export function caliperReadout(caliper, { paperSpeed = 25, lang = 'tr', straddles = false } = {}) {
  const t = TEXT[lang === 'en' ? 'en' : 'tr'];
  const ms = caliperSpanMs(caliper);
  if (ms == null) {
    return { ms: null, perMin: null, mm: null, straddles: false, text: caliper.a == null ? t.hint : t.second };
  }
  const perMin = ms > 0 ? Math.round(MS_PER_MIN / ms) : null;
  const mmPerSec = MM_PER_SEC_BY_SPEED[paperSpeed] ?? paperSpeed;
  const mm = Math.round((ms / MS_PER_SEC) * mmPerSec * MM_DECIMALS) / MM_DECIMALS;
  const parts = [`${ms} ms`];
  if (perMin != null) parts.push(`${perMin}${t.rate}`);
  parts.push(`${lang === 'en' ? mm : String(mm).replace('.', ',')} mm`);   // Turkish decimal comma
  const base = parts.join(' · ');
  return { ms, perMin, mm, straddles, text: straddles ? `${base} (${t.straddle})` : base };
}

const MARK_COLOR = '#2563eb';
const MARK_WIDTH = 1.5;
const MARK_DASH = [5, 3];
const BRACKET_OFFSET_PX = 8;
const BRACKET_TICK_PX = 5;

/** Draw the two vertical markers and the connecting bracket on a 2D context. */
export function drawCaliperMarks(ctx, caliper, geom, yTop, yBottom) {
  const xs = [caliper.a, caliper.b].map((t) => (t == null ? null : xForTime(t, geom)));
  ctx.save();
  ctx.strokeStyle = MARK_COLOR;
  ctx.lineWidth = MARK_WIDTH;
  ctx.setLineDash(MARK_DASH);
  for (const x of xs) {
    if (x == null) continue;
    ctx.beginPath();
    ctx.moveTo(x, yTop);
    ctx.lineTo(x, yBottom);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  if (xs[0] != null && xs[1] != null) {
    const y = yTop + BRACKET_OFFSET_PX;
    ctx.beginPath();
    ctx.moveTo(xs[0], y - BRACKET_TICK_PX);
    ctx.lineTo(xs[0], y + BRACKET_TICK_PX);
    ctx.moveTo(xs[0], y);
    ctx.lineTo(xs[1], y);
    ctx.moveTo(xs[1], y - BRACKET_TICK_PX);
    ctx.lineTo(xs[1], y + BRACKET_TICK_PX);
    ctx.stroke();
  }
  ctx.restore();
}
