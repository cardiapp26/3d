import { WINDOW_MS, CELLS, DEFAULT_PARAMS, resolveCell } from './ap-lab-model.js';
import { AP_CURRENTS } from './ap-lab-data.js';

export const CHART = { w: 720, h: 300, left: 54, right: 704, top: 18, bottom: 270, vHi: 50, vLo: -100 };
export const xOf = t => CHART.left + (t / WINDOW_MS) * (CHART.right - CHART.left);
export const yOf = v => CHART.top + ((CHART.vHi - v) / (CHART.vHi - CHART.vLo)) * (CHART.bottom - CHART.top);
const clamp01 = value => Math.min(1, Math.max(0, value));
const inside = (tt, a, b) => tt >= a && tt < b;

export function tracePath(samples) {
  return samples.map((p, i) => `${i ? 'L' : 'M'}${xOf(p.t).toFixed(1)} ${yOf(Math.max(CHART.vLo, Math.min(CHART.vHi, p.v))).toFixed(1)}`).join('');
}

/** Qualitative activity (0..1) of one current at sweep time t, driven by the beat's phase marks. */
export function currentActivity(id, shape, beats, fx, t) {
  if (shape.kind === 'fast') {
    const b = beats.filter(beat => beat.t0 <= t).pop();
    if (!b) return id === 'ik1' ? 0.7 : 0;
    const tt = t - b.t0, p = { up: b.p1 - b.t0, p2: b.p2 - b.t0, p3: b.p3 - b.t0, p4: b.p4 - b.t0 };
    switch (id) {
      case 'ina': return inside(tt, 0, 12) ? clamp01(shape.na) : 0;
      case 'ito': return inside(tt, p.up, p.up + 30) ? clamp01(shape.notch / 8) : 0;
      case 'ical': return inside(tt, p.up + 4, p.p3) ? clamp01(0.85 * fx.ca) : 0;
      case 'iks': return inside(tt, p.p2 + (p.p3 - p.p2) * 0.4, p.p4) ? 0.6 : 0;
      case 'ikr': return inside(tt, p.p3 - 30, p.p4 + 10) ? clamp01(0.95 / (fx.apd * fx.reverseApd)) : 0;
      case 'ik1': return tt >= p.p4 - 40 ? 0.7 : 0.05;
      default: return 0;
    }
  }
  const b = beats.find(beat => t >= beat.start && t < beat.p4);
  const hyper = fx.mdpShift < 0 ? 0.85 : 0.05;
  if (!b) return id === 'ikach' ? hyper : 0;
  const diastole = t < b.p0, frac = diastole ? (t - b.start) / (b.p0 - b.start) : 0;
  switch (id) {
    case 'if': return diastole ? clamp01((0.35 + 0.5 * (1 - frac)) * fx.phase4 * 1.2) : 0;
    case 'icat': return diastole && frac > 0.65 ? 0.7 : 0;
    case 'ical': return inside(t, b.p0, b.p3 + 40) ? clamp01(shape.ca) : 0;
    case 'ikr': return inside(t, b.p3, b.p4) ? 0.8 : 0;
    case 'ikach': return hyper;
    default: return 0;
  }
}

export function currentsMarkup(shape, beats, fx, lang) {
  const rows = AP_CURRENTS.filter(c => c.kind === 'both' || c.kind === shape.kind);
  const cols = 160, cw = (CHART.right - CHART.left) / cols, rh = 18;
  const body = rows.map((row, r) => {
    const y = 6 + r * rh;
    let cells = '';
    for (let i = 0; i < cols; i += 1) {
      const a = currentActivity(row.id, shape, beats, fx, ((i + 0.5) / cols) * WINDOW_MS);
      if (a > 0.02) cells += `<rect x="${(CHART.left + i * cw).toFixed(1)}" y="${y}" width="${(cw + 0.6).toFixed(1)}" height="${rh - 4}" fill-opacity="${a.toFixed(2)}" class="aplab-cur-${row.id}"/>`;
    }
    return `<g><title>${row[lang]}</title><text x="${CHART.left - 6}" y="${y + 11}" text-anchor="end">${row.label}</text>${cells}</g>`;
  }).join('');
  return { height: 10 + rows.length * rh, body };
}

/** Na availability and APD across pacing rates for the current cell, baseline vs drugs. */
export function rateCurves(cellId, params, fxDrug, fxBase) {
  const rates = [];
  for (let rate = 40; rate <= 200; rate += 8) rates.push(rate);
  const at = (fx, rate) => resolveCell(cellId, { ...params, rate }, fx);
  return rates.map(rate => {
    const drug = at(fxDrug, rate), base = at(fxBase, rate);
    return { rate, na: drug.na, naBase: base.na, apd: drug.apd, apdBase: base.apd };
  });
}

export function miniChart(points, key, baseKey, current, { max, unit }) {
  const W = 340, H = 150, L = 40, R = 330, T = 12, B = 122;
  const x = rate => L + ((rate - 40) / 160) * (R - L), y = v => B - (Math.min(v, max) / max) * (B - T);
  const line = k => points.map((p, i) => `${i ? 'L' : 'M'}${x(p.rate).toFixed(1)} ${y(p[k]).toFixed(1)}`).join('');
  const now = points.reduce((best, p) => Math.abs(p.rate - current) < Math.abs(best.rate - current) ? p : best, points[0]);
  return `<svg viewBox="0 0 ${W} ${H}" class="aplab-mini-svg" role="img">
    <path d="M${L} ${T}V${B}H${R}" class="aplab-axis"/>
    <text x="${L - 6}" y="${T + 8}" text-anchor="end">${max}${unit}</text><text x="${L - 6}" y="${B}" text-anchor="end">0</text>
    <text x="${L}" y="${B + 18}">40</text><text x="${R}" y="${B + 18}" text-anchor="end">200 /min</text>
    <path d="${line(baseKey)}" class="aplab-ghost"/><path d="${line(key)}" class="aplab-trace"/>
    <line x1="${x(current)}" x2="${x(current)}" y1="${T}" y2="${B}" class="aplab-now"/>
    <circle cx="${x(now.rate)}" cy="${y(now[key])}" r="5" class="aplab-dot"/></svg>`;
}

export const baseParams = () => ({ ...DEFAULT_PARAMS });
export const isFast = cellId => CELLS[cellId].kind === 'fast';
