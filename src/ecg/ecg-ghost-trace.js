// Ghost sinus comparison for the single-lead live monitor. Pure and DOM-free: the simulator
// injects the sampler and the beat-phase mapper, so this module never imports the simulator.
// The ghost is normal sinus rhythm drawn as a grey dashed trace under the active trace, on the
// same lead and the same time axis, at the active rhythm's rate so QRS complexes line up.

export const NSR_ID = 'normal_sinus';
export const NSR_RATE_PER_MIN = 72;
const SEC_PER_MIN = 60;
export const NSR_RR_SEC = SEC_PER_MIN / NSR_RATE_PER_MIN;
const SIMULATOR_MODE = 'simulator';
const LEGEND_LINE_PX = 18, LEGEND_GAP_PX = 6;

export const GHOST_STYLE = Object.freeze({
  color: 'rgba(51,65,85,0.85)',
  labelColor: '#64748b',
  dash: Object.freeze([5, 4]),
  lineWidth: 1.75,
  legendFont: '700 10.5px ui-sans-serif, system-ui, sans-serif',
  legendLineWidth: 1.5,
  legendBaseline: 'middle'
});

export const GHOST_LABELS = Object.freeze({
  tr: Object.freeze({
    on: '👻 NSR Gizle', off: '👻 NSR Karşılaştır', disabledTip: 'Aktif ritim zaten NSR',
    legend: 'NSR referansı', legendFixed: 'NSR referansı (72/dk sabit)'
  }),
  en: Object.freeze({
    on: '👻 Hide NSR', off: '👻 Compare to NSR', disabledTip: 'Active rhythm is already NSR',
    legend: 'NSR reference', legendFixed: 'NSR reference (fixed 72/min)'
  })
});

const labelsFor = (lang) => (lang === 'tr' ? GHOST_LABELS.tr : GHOST_LABELS.en);

/**
 * Button state for the ghost toggle.
 * @param {{mode: string, condId: string}} state
 * @returns {{visible: boolean, enabled: boolean}}
 */
export function ghostAvailable({ mode, condId }) {
  const visible = mode === SIMULATOR_MODE;
  return Object.freeze({ visible, enabled: visible && condId !== NSR_ID });
}

/**
 * Timing of the ghost for the active rhythm. Rhythms without beats (VF, torsades, asystole) have no beat grid,
 * so the ghost runs at a fixed regular rate instead.
 * @param {object} cond active rhythm
 * @param {number} rrSec active RR interval in seconds
 * @returns {{rrSec: number, irregular: boolean, fixedRate: boolean}}
 */
export function ghostTiming(cond, rrSec) {
  const morph = (cond && cond.morph) || {};
  if (morph.vfib || morph.torsades || morph.asystole) {
    return Object.freeze({ rrSec: NSR_RR_SEC, irregular: false, fixedRate: true });
  }
  return Object.freeze({ rrSec, irregular: Boolean(morph.irregular), fixedRate: false });
}

/**
 * Ghost amplitude in mV at strip time tSec, or null when tSec is null (sweep-head gap).
 * @param {number|null} tSec strip time in seconds
 * @param {{nsrCond: object, lead: string, timing: {rrSec: number, irregular: boolean},
 *   sampler: Function, phaseMapper: Function}} deps injected sampler and beat-phase mapper
 * @returns {number|null}
 */
export function ghostMvAt(tSec, { nsrCond, lead, timing, sampler, phaseMapper }) {
  if (tSec === null || tSec === undefined || !Number.isFinite(tSec)) return null;
  const { beatIdx, phase } = phaseMapper(tSec, timing.rrSec, timing.irregular);
  return sampler(nsrCond, lead, phase, beatIdx, SEC_PER_MIN / timing.rrSec);
}

/**
 * Legend text for the ghost.
 * @param {string} lang 'tr' or 'en'
 * @param {boolean} fixedRate true when the ghost runs at the fixed NSR rate
 * @returns {string}
 */
export function ghostLegendText(lang, fixedRate) {
  const labels = labelsFor(lang);
  return fixedRate ? labels.legendFixed : labels.legend;
}

function strokeGhostPath(ctx, { xFrom, xTo, step, yMid, pxPerMv, mvAt, timeAt }) {
  ctx.beginPath();
  let penDown = false;
  for (let x = xFrom; x < xTo; x += step) {
    const tSec = timeAt(x);
    const mv = tSec === null || tSec === undefined ? null : mvAt(tSec);
    if (mv === null || mv === undefined) { penDown = false; continue; }
    const y = yMid - mv * pxPerMv;
    if (penDown) ctx.lineTo(x, y); else { ctx.moveTo(x, y); penDown = true; }
  }
  ctx.stroke();
}

function drawLegend(ctx, { xRight, y, text }) {
  ctx.font = GHOST_STYLE.legendFont;
  ctx.textAlign = 'right';
  ctx.textBaseline = GHOST_STYLE.legendBaseline;
  ctx.fillStyle = GHOST_STYLE.labelColor;
  ctx.fillText(text, xRight, y);
  const lineEnd = xRight - ctx.measureText(text).width - LEGEND_GAP_PX;
  ctx.lineWidth = GHOST_STYLE.legendLineWidth;
  ctx.beginPath();
  ctx.moveTo(lineEnd - LEGEND_LINE_PX, y);
  ctx.lineTo(lineEnd, y);
  ctx.stroke();
}

/**
 * Draw the dashed ghost trace and its legend. The pen lifts wherever timeAt returns null.
 * All canvas state is saved and restored, so the dash never leaks to later drawing.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{xFrom: number, xTo: number, step: number, yMid: number, pxPerMv: number,
 *   mvAt: (t: number) => number|null, timeAt: (x: number) => number|null,
 *   legend: {xRight: number, y: number, text: string}}} opts
 */
export function drawGhostTrace(ctx, opts) {
  ctx.save();
  ctx.strokeStyle = GHOST_STYLE.color;
  ctx.lineWidth = GHOST_STYLE.lineWidth;
  ctx.setLineDash([...GHOST_STYLE.dash]);
  strokeGhostPath(ctx, opts);
  drawLegend(ctx, opts.legend);
  ctx.restore();
}
