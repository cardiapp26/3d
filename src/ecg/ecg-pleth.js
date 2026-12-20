// SpO2 pleth strip for the single-lead live monitor. Pure model functions plus one canvas
// drawing function. The pleth is derived from the ventricular events of the ladder model:
// each ventricular event ejects a pulse whose size follows the filling time before it, so
// pulse deficit (ectopic beats), irregular filling (AF) and dropped beats show on the strip.
// A rhythm without a pulse (VF, asystole, PEA) draws a flat line.
import { buildSimLadder } from './ecg-sim-ladder-model.js';
import { HEAD_GAP_PX, timeAtX } from './ecg-caliper.js';

export const PLETH_W = 760, PLETH_H = 72;
export const PULSE_TRANSIT_SEC = 0.20;       // ventricular event to pulse at the finger
export const FILL_MIN_SEC = 0.05;            // filling time that gives amplitude 0; low enough that SVT at 210/min still counts
export const FILL_FULL_SEC = 0.75;           // filling time that gives amplitude 1
export const ECTOPIC_FACTOR = 0.25, VT_FACTOR = 0.6;
export const COUNT_AMP_MIN = 0.3;            // smallest pulse a probe counts; above the ectopic pulse so PVCs show a pulse deficit
const AMP_EPS = 1e-6;                        // a beat exactly at the threshold counts every time
export const RATE_WINDOW_FROM_SEC = 10, RATE_WINDOW_SEC = 60;
export const SPO2_NOMINAL = 97, SPO2_PULMONARY_EMBOLISM = 89, SPO2_ALARM_BELOW = 90;
const LOOKBACK_SEC = 3;                      // events before the window: true preceding R-R and pulse tails
const SYSTOLE_CENTRE_SEC = 0.14, SYSTOLE_HALF_SEC = 0.14;
const DICROTIC_CENTRE_SEC = 0.36, DICROTIC_HALF_SEC = 0.09, DICROTIC_GAIN = 0.3;
const SEC_PER_MIN = 60;

const X0 = 44, X_RIGHT = 748;
const Y_BASE = 62, Y_TOP = 22, AMP_PX = 36, V_MAX = 1.1;
const TITLE_X = 6, TITLE_Y = 13, READOUT_X = 752;
const COL = Object.freeze({ bg: '#fff9f5', border: '#cbd5e1', trace: '#0369a1', title: '#475569', alarm: '#dc2626', ok: '#0f172a' });
const FONT = '700 10.5px ui-sans-serif, system-ui, sans-serif';

export const PLETH_TEXT = Object.freeze({
  tr: Object.freeze({
    title: 'SpO₂ pleth (parmak nabız dalgası)',
    reading: (spo2, pulse) => `SpO₂ %${spo2} · nabız ${pulse}/dk`,
    noSignal: 'Pleth sinyali yok · nabzı kontrol et',
    weak: 'SpO₂ güvenilmez · nabız çok zayıf',
    buttonOn: '💓 Pleth Gizle', buttonOff: '💓 Pleth Göster',
    aria: 'SpO₂ pleth parmak nabız dalgası',
  }),
  en: Object.freeze({
    title: 'SpO₂ pleth (finger pulse wave)',
    reading: (spo2, pulse) => `SpO₂ ${spo2}% · pulse ${pulse}/min`,
    noSignal: 'No pleth signal · check the pulse',
    weak: 'SpO₂ unreliable · very weak pulse',
    buttonOn: '💓 Hide pleth', buttonOff: '💓 Show pleth',
    aria: 'SpO₂ pleth finger pulse wave',
  }),
});

const morphOf = (cond) => (cond && cond.morph) || {};
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/** False for rhythms with no discrete beats (VF, asystole): no rate, R-R, QT, axis or QRS beep. */
export function hasBeats(cond) {
  const m = morphOf(cond);
  return !(m.vfib || m.asystole);
}

/** 'pulseless' (no cardiac output), 'lost' (probe finds no usable signal) or 'pulsatile'. */
export function perfusionState(cond) {
  const m = morphOf(cond);
  if (m.vfib || m.asystole || m.pea) return 'pulseless';
  if (m.torsades) return 'lost';
  return 'pulsatile';
}

function pulseAmp(intervalSec, origin, isVt) {
  const filling = clamp01((intervalSec - FILL_MIN_SEC) / (FILL_FULL_SEC - FILL_MIN_SEC));
  if (isVt) return filling * VT_FACTOR;
  return origin === 'ectopic' ? filling * ECTOPIC_FACTOR : filling;
}

/** Frozen list of { onset, amp } for ventricular events up to toSec (plus lookback before fromSec). */
export function buildPulses(cond, { rrSec, fromSec, toSec }) {
  if (perfusionState(cond) !== 'pulsatile') return Object.freeze([]);
  const isVt = Boolean(morphOf(cond).vt);
  const start = Math.max(0, fromSec - LOOKBACK_SEC);
  const events = buildSimLadder(cond, { rrSec, fromSec: start, toSec }).ventricular;
  return Object.freeze(events.map((e, i) => {
    const interval = i === 0 ? rrSec : e.t - events[i - 1].t;
    return Object.freeze({ onset: e.t + PULSE_TRANSIT_SEC, amp: pulseAmp(interval, e.origin, isVt) });
  }));
}

const bump = (s, centre, half) => {
  const d = Math.abs(s - centre);
  return d >= half ? 0 : 0.5 * (1 + Math.cos((Math.PI * d) / half));
};

/** Single pulse shape: systolic peak, dicrotic notch and wave; zero before onset and after the tail. */
const pulseShape = (s) => (s <= 0 ? 0
  : bump(s, SYSTOLE_CENTRE_SEC, SYSTOLE_HALF_SEC) + DICROTIC_GAIN * bump(s, DICROTIC_CENTRE_SEC, DICROTIC_HALF_SEC));

/** Pleth amplitude (0 = baseline, about 1 = full pulse) at strip time tSec. */
export function plethAt(tSec, pulses) {
  let sum = 0;
  for (const p of pulses) sum += p.amp * pulseShape(tSec - p.onset);
  return sum;
}

/** Pulses per minute with at least the given amplitude over a fixed long window; 0 without pulses. */
function rateOfPulses(cond, rrSec, ampMin) {
  const toSec = RATE_WINDOW_FROM_SEC + RATE_WINDOW_SEC;
  const pulses = buildPulses(cond, { rrSec, fromSec: RATE_WINDOW_FROM_SEC, toSec });
  const counted = pulses.filter((p) => p.amp >= ampMin && p.onset >= RATE_WINDOW_FROM_SEC && p.onset < toSec);
  return Math.round((counted.length * SEC_PER_MIN) / RATE_WINDOW_SEC);
}

/** Pulse rate that a finger probe counts. */
export const pulseRate = (cond, rrSec) => rateOfPulses(cond, rrSec, COUNT_AMP_MIN - AMP_EPS);

/** Ventricular rate when AV block drops beats (cond.hr is then the atrial rate), else null. */
export function droppedVentricularRate(cond, rrSec) {
  const m = morphOf(cond);
  return m.mobitz1 || m.mobitz2 || m.highGrade ? rateOfPulses(cond, rrSec, 0) : null;
}

/** { spo2, pulse, state }; state 'weak' means pulses are drawn but none is large enough to count (VT). */
export function spo2Reading(cond, rrSec) {
  const state = perfusionState(cond);
  if (state !== 'pulsatile') return Object.freeze({ spo2: null, pulse: 0, state });
  const pulse = pulseRate(cond, rrSec);
  if (pulse === 0) return Object.freeze({ spo2: null, pulse, state: 'weak' });
  const spo2 = cond.id === 'pulmonary_embolism' ? SPO2_PULMONARY_EMBOLISM : SPO2_NOMINAL;
  return Object.freeze({ spo2, pulse, state });
}

/** Readout text. A probe only reports a missing signal, so VF, asystole, PEA and torsades share one text. */
export function plethReadoutText(reading, lang) {
  const t = PLETH_TEXT[lang] || PLETH_TEXT.en;
  if (reading.state === 'pulseless' || reading.state === 'lost') return t.noSignal;
  if (reading.state === 'weak') return t.weak;
  return t.reading(reading.spo2, reading.pulse);
}

/** Same backing-store pattern as the ladder canvas; returns the 2d context. */
function prepareCanvas(canvas) {
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
  canvas.dataset.logicalW = String(PLETH_W);
  canvas.dataset.logicalH = String(PLETH_H);
  if (canvas.width !== Math.round(PLETH_W * dpr) || canvas.height !== Math.round(PLETH_H * dpr)) {
    canvas.width = Math.round(PLETH_W * dpr);
    canvas.height = Math.round(PLETH_H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineCap = 'round';
  return ctx;
}

function paintFrame(ctx, t, readout, alarm) {
  ctx.fillStyle = COL.bg;
  ctx.fillRect(0, 0, PLETH_W, PLETH_H);
  ctx.strokeStyle = COL.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, PLETH_W - 1, PLETH_H - 1);
  ctx.font = FONT;
  ctx.textAlign = 'left';
  ctx.fillStyle = COL.title;
  ctx.fillText(t.title, TITLE_X, TITLE_Y);
  ctx.textAlign = 'right';
  ctx.fillStyle = alarm ? COL.alarm : COL.ok;
  ctx.fillText(readout, READOUT_X, TITLE_Y);
  ctx.textAlign = 'left';
}

function paintTrace(ctx, geom, pulses) {
  ctx.strokeStyle = COL.trace;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  let prevT = null;
  for (let x = X0; x <= X_RIGHT; x++) {
    const tSec = timeAtX(x, geom);
    if (tSec === null) { prevT = null; continue; }
    const y = Y_BASE - Math.min(V_MAX, plethAt(tSec, pulses)) * AMP_PX;
    const py = Math.max(Y_TOP, y);
    if (prevT === null || tSec < prevT) ctx.moveTo(x, py); else ctx.lineTo(x, py);
    prevT = tSec;
  }
  ctx.stroke();
}

/** Draws the pleth strip on the caliper time axis; pass `reading` (constant per rhythm and rate) to skip recounting. */
export function drawPleth(canvas, { cond, rrSec, geom, lang, reading = spo2Reading(cond, rrSec) }) {
  const ctx = prepareCanvas(canvas);
  const t = PLETH_TEXT[lang] || PLETH_TEXT.en;
  const alarm = reading.spo2 === null || reading.spo2 < SPO2_ALARM_BELOW;
  paintFrame(ctx, t, plethReadoutText(reading, lang), alarm);
  const fromSec = Math.max(0, geom.sweepSec - geom.spanSec - 0.5);
  const pulses = buildPulses(cond, { rrSec, fromSec, toSec: geom.sweepSec });
  paintTrace(ctx, geom, pulses);
  if (geom.running) {
    const head = X0 + ((geom.sweepSec % geom.spanSec) / geom.spanSec) * geom.usableW;
    ctx.fillStyle = COL.bg;
    ctx.fillRect(head, TITLE_Y + 2, HEAD_GAP_PX, PLETH_H - TITLE_Y - 3);
  }
}
