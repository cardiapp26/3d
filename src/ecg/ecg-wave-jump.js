// Wave finder for the live ECG strip: locates P, PR, QRS, ST-T and R-R on the strip that is on screen so
// the simulator can shade one. Pure and DOM-free except drawWaveMark (a 2D context) and one HTML builder.
// Every position comes from the ladder events and the trace's own beat mapping, so nothing is hardcoded
// about where a beat lies. The sampler is injected: sampler(cond, lead, phase, beatIndex, hr) => mV.
import { buildSimLadder, ladderSupport, beatPhaseAt, timeAtBeatPhase, QRS_PHASE } from './ecg-sim-ladder-model.js';
import { xForTime, HEAD_GAP_PX } from './ecg-caliper.js';

const T = (tr, en) => Object.freeze({ tr, en });
export const WAVES = Object.freeze([
  Object.freeze({ id: 'p', tr: 'P', en: 'P' }),
  Object.freeze({ id: 'pr', tr: 'PR', en: 'PR' }),
  Object.freeze({ id: 'qrs', tr: 'QRS', en: 'QRS' }),
  Object.freeze({ id: 'stt', tr: 'ST-T', en: 'ST-T' }),
  Object.freeze({ id: 'rr', tr: 'R-R', en: 'R-R' }),
]);

const P_HALF = 0.05, RETRO_HALF = 0.03;
const QRS_ONSET_BEFORE_PEAK = 0.04, WPW_ONSET_BEFORE_PEAK = 0.075;
const QRS_HALF_MIN = 0.04, QRS_REF_MS = 90, ECTOPIC_QRS_HALF = 0.09, ECTOPIC_T_END = 0.42;
const SCAN_MAX_PHASE = 0.95, SCAN_STEP = 0.002, T_THRESHOLD_MV = 0.02, SCAN_LEADS = Object.freeze(['II', 'V2', 'V5']);
const FALLBACK_T_END_MAX = 0.78, FALLBACK_T_END_MIN = 0.5, FALLBACK_QT_SCALE = 0.28, FALLBACK_QT_REF = 400;
const LADDER_MARGIN_SEC = 1.5, MS_PER_SEC = 1000, SEC_PER_MIN = 60, DEFAULT_QT = 400;
const MARK_FILL = 'rgba(37, 99, 235, 0.16)', MARK_EDGE = '#2563eb', MARK_EDGE_WIDTH = 1;
const MARK_FONT = '700 10.5px ui-sans-serif, system-ui, sans-serif', MARK_LABEL_DY = 12;
const EMPTY = Object.freeze([]);
const SILENCED = Object.freeze({ afib: false, flutter: false, chb: false, bigeminy: false, couplet: false, mobitz1: false, mobitz2: false, highGrade: false, shiver: false, avnrt: true });

const morphOf = (cond) => (cond && cond.morph) || {};
const langOf = (lang) => (lang === 'en' ? 'en' : 'tr');
const isPvcRhythm = (m) => Boolean(m.bigeminy || m.couplet);

const REASONS = Object.freeze({
  chaotic: T('Kaotik ritimde ayrı dalga yok', 'No separate waves in a chaotic rhythm'),
  flutterUnmatched: T('Bu flutter ritminde F dalgaları QRS ile eşleştirilemiyor', 'F waves cannot be matched to the QRS in this flutter'),
  afib: T('Atriyal fibrilasyonda ayırt edilen P dalgası yok', 'No distinct P wave in atrial fibrillation'),
  vt: T('VT sırasında P dalgası bu izde ayırt edilmez', 'The P wave is not distinguishable in VT on this trace'),
  chbPr: T('P dalgaları QRS’e iletilmez, PR ölçülemez', 'P waves are not conducted, so PR cannot be measured'),
  avnrtPr: T('P dalgası retrograddır, PR ölçülemez', 'The P wave is retrograde, so PR cannot be measured'),
  flutterPr: T('Flutter’da PR aralığı yoktur', 'There is no PR interval in flutter'),
});
const YES = Object.freeze({ ok: true });
const unavailable = (reason) => Object.freeze({ ok: false, reason });

/** { ok: true } or { ok: false, reason: { tr, en } } for one wave button. */
export function waveAvailability(waveId, cond) {
  const support = ladderSupport(cond), m = morphOf(cond);
  if (!support.ok) return unavailable(support.reason === 'chaotic' ? REASONS.chaotic : REASONS.flutterUnmatched);
  const atrialWave = waveId === 'p' || waveId === 'pr';
  if (m.afib && atrialWave) return unavailable(REASONS.afib);
  if (m.vt && atrialWave) return unavailable(REASONS.vt);
  if (waveId !== 'pr') return YES;
  if (m.chb) return unavailable(REASONS.chbPr);
  if (m.avnrt) return unavailable(REASONS.avnrtPr);
  return m.flutter ? unavailable(REASONS.flutterPr) : YES;
}

// ---------------------------------------------------------------- geometry

function headX({ sweepSec, spanSec, x0, usableW }) {
  return x0 + ((sweepSec % spanSec) / spanSec) * usableW;
}

/** True when both ends are drawn, on one side of the sweep head, in left-to-right order. */
function isVisible(span, geom) {
  const xa = xForTime(span.from, geom), xb = xForTime(span.to, geom);
  if (xa === null || xb === null) return false;
  const head = headX(geom);
  if ((xa > head) !== (xb > head) || !(xa < xb)) return false;
  const inGap = (x) => geom.running && x > head && x < head + HEAD_GAP_PX;
  return !inGap(xa) && !inGap(xb);
}

/** Time of the beat position that lies `offPhase` after the event at tSec; null when it is off the mapping. */
function shifted(tSec, offPhase, ctx) {
  const { beatIdx, phase } = beatPhaseAt(tSec, ctx.rrSec, ctx.irregular);
  return timeAtBeatPhase(beatIdx + phase + offPhase, ctx.rrSec, ctx.irregular);
}

const makeSpan = (tSec, fromOff, toOff, ctx) => {
  const from = shifted(tSec, fromOff, ctx), to = shifted(tSec, toOff, ctx);
  return from === null || to === null ? null : { from, to };
};

// ---------------------------------------------------------------- QRS and repolarisation

/** Half width (beat phase) of the drawn QRS of one ventricular event. */
function qrsHalf(ev, cond) {
  const m = morphOf(cond);
  if (ev.origin === 'ectopic' && !m.vt) return ECTOPIC_QRS_HALF;
  if (isPvcRhythm(m)) return QRS_HALF_MIN;
  return Math.max(QRS_HALF_MIN, (QRS_HALF_MIN * (cond.qrs || QRS_REF_MS)) / QRS_REF_MS);
}

function fallbackTEnd(cond) {
  const qt = cond.qt || DEFAULT_QT;
  return Math.min(FALLBACK_T_END_MAX, Math.max(FALLBACK_T_END_MIN, QRS_PHASE + (FALLBACK_QT_SCALE * qt) / FALLBACK_QT_REF));
}

/** Phase offset after the QRS peak where repolarisation ends, found by sampling one clean beat. */
function repolarisationEnd(cond, rrSec, sampler, lead) {
  const quiet = { ...cond, morph: { ...morphOf(cond), ...SILENCED } };
  const leads = lead && !SCAN_LEADS.includes(lead) ? [...SCAN_LEADS, lead] : SCAN_LEADS;
  const hr = SEC_PER_MIN / rrSec;
  const qrsEnd = QRS_PHASE + (isPvcRhythm(morphOf(cond)) ? QRS_HALF_MIN : qrsHalf({ origin: 'conducted' }, cond));
  let last = null;
  for (let phase = qrsEnd; phase <= SCAN_MAX_PHASE; phase += SCAN_STEP) {
    if (leads.some((l) => Math.abs(sampler(quiet, l, phase, 0, hr)) > T_THRESHOLD_MV)) last = phase;
  }
  return (last === null ? fallbackTEnd(cond) : last) - QRS_PHASE;
}

// ---------------------------------------------------------------- span builders

const pHalfOf = (a) => (a.kind === 'retro' ? RETRO_HALF : P_HALF);

function pSpans(ladder, ctx) {
  const n = ctx.flutterWaves;
  return ladder.atrial.map((a) => (a.kind === 'F' ? makeSpan(a.t, 0, 1 / n, ctx) : makeSpan(a.t, -pHalfOf(a), pHalfOf(a), ctx)));
}

function prSpans(ladder, ctx) {
  const before = ctx.cond.morph && ctx.cond.morph.wpw ? WPW_ONSET_BEFORE_PEAK : QRS_ONSET_BEFORE_PEAK;
  return ladder.atrial.filter((a) => a.fate === 'conducted' && a.vIndex !== undefined).map((a) => {
    const v = ladder.ventricular[a.vIndex];
    const onset = shifted(v.t, -before, ctx), pOnset = shifted(a.t, -P_HALF, ctx);
    return onset === null || pOnset === null ? null : { from: pOnset, to: onset };
  });
}

const qrsSpans = (ladder, ctx) => ladder.ventricular.map((v) => {
  const half = qrsHalf(v, ctx.cond);
  const before = ctx.cond.morph.wpw && v.origin !== 'ectopic' ? Math.max(half, WPW_ONSET_BEFORE_PEAK) : half;   // include the delta wave
  return makeSpan(v.t, -before, half, ctx);
});

function sttSpans(ladder, ctx) {
  const endNormal = ctx.tEndOffset;
  return ladder.ventricular.map((v, i) => {
    const ectopic = v.origin === 'ectopic' && !ctx.cond.morph.vt;
    const span = makeSpan(v.t, qrsHalf(v, ctx.cond), ectopic ? ECTOPIC_T_END : endNormal, ctx);
    const next = ladder.ventricular[i + 1];
    const nextOnset = next ? shifted(next.t, -qrsHalf(next, ctx.cond), ctx) : null;
    return span && nextOnset !== null && nextOnset < span.to ? { from: span.from, to: nextOnset } : span;
  });
}

const rrSpans = (ladder) => ladder.ventricular.slice(1).map((v, i) => ({ from: ladder.ventricular[i].t, to: v.t }));

const BUILDERS = Object.freeze({ p: pSpans, pr: prSpans, qrs: qrsSpans, stt: sttSpans, rr: rrSpans });

/** Frozen { from, to } strip seconds of the requested wave, latest first, fully on screen. */
export function waveSpans(waveId, { cond, rrSec, geom, sampler, lead }) {
  const build = BUILDERS[waveId];
  if (!build || !waveAvailability(waveId, cond).ok) return EMPTY;
  const m = morphOf(cond);
  const ladder = buildSimLadder(cond, { rrSec, fromSec: Math.max(0, geom.sweepSec - geom.spanSec - LADDER_MARGIN_SEC), toSec: geom.sweepSec + LADDER_MARGIN_SEC });
  const ctx = {
    cond: { ...cond, morph: m }, rrSec, irregular: Boolean(m.irregular), flutterWaves: m.flutterWaves || 1,
    tEndOffset: waveId === 'stt' ? repolarisationEnd(cond, rrSec, sampler, lead) : 0,
  };
  const spans = build(ladder, ctx)
    .filter((s) => s !== null && Number.isFinite(s.from) && Number.isFinite(s.to) && s.from < s.to && isVisible(s, geom))
    .sort((a, b) => b.from - a.from)
    .map((s) => Object.freeze({ from: s.from, to: s.to }));
  return Object.freeze(spans);
}

// ---------------------------------------------------------------- notes

const NOTES = Object.freeze({
  p: T('P dalgası: atriyum depolarizasyonu. Şekline ve QRS ile ilişkisine bak.', 'P wave: atrial depolarisation. Look at its shape and its relation to the QRS.'),
  F: T('F dalgası: flutter döngüsü. Testere dişi desenine ve QRS’e oranına bak.', 'F wave: one flutter cycle. Look at the sawtooth pattern and its ratio to the QRS.'),
  stt: T('ST-T: ventrikül repolarizasyonu. ST seviyesine ve T dalgasının yönüne bak.', 'ST-T: ventricular repolarisation. Look at the ST level and the direction of the T wave.'),
  pvcQrs: Object.freeze({
    tr: (ms) => `QRS · PVC ${ms} ms, sinüs vurusu dar (çizim genişliği şematiktir)`,
    en: (ms) => `QRS · PVC ${ms} ms, sinus beat narrow (the drawn width is schematic)`,
  }),
  qrs: Object.freeze({
    tr: (ms) => `QRS · monitör değeri ${ms} ms (çizim genişliği şematiktir)`,
    en: (ms) => `QRS · monitor value ${ms} ms (the drawn width is schematic)`,
  }),
});
const NOT_ON_SCREEN = T('Bu dalga şu an ekranda tam görünmüyor. Akışı sürdür ve yeniden dene; 50 mm/sn seçiliyse 25 mm/sn’ye geç.', 'This wave is not fully on screen now. Resume the sweep and try again; at 50 mm/s, switch to 25 mm/s.');
const spanMs = (span) => Math.round((span.to - span.from) * MS_PER_SEC);

/** One line about the shaded wave; tells the user to resume the sweep when no such wave is on screen. */
export function waveNote(waveId, span, { cond, lang } = {}) {
  const l = langOf(lang);
  if (!span) return NOT_ON_SCREEN[l];
  const ms = spanMs(span);
  if (waveId === 'pr') return `PR · ${ms} ms`;
  if (waveId === 'rr') return `R-R · ${ms} ms · ${Math.round((SEC_PER_MIN * MS_PER_SEC) / ms)}${l === 'en' ? '/min' : '/dk'}`;
  if (waveId === 'qrs' && isPvcRhythm(morphOf(cond))) return NOTES.pvcQrs[l](Math.round(cond.qrs));
  if (waveId === 'qrs') return NOTES.qrs[l](Math.round((cond && cond.qrs) || 0));
  if (waveId === 'p') return (morphOf(cond).flutter ? NOTES.F : NOTES.p)[l];
  return NOTES.stt[l];
}

// ---------------------------------------------------------------- drawing and html

/** Translucent band with thin edges and a centred label; does nothing for a null span or off-screen ends. */
export function drawWaveMark(ctx, span, geom, { yTop, yBottom, label }) {
  if (!span) return;
  const xa = xForTime(span.from, geom), xb = xForTime(span.to, geom);
  if (xa === null || xb === null) return;
  ctx.save();
  ctx.fillStyle = MARK_FILL;
  ctx.fillRect(xa, yTop, xb - xa, yBottom - yTop);
  ctx.strokeStyle = MARK_EDGE;
  ctx.lineWidth = MARK_EDGE_WIDTH;
  ctx.beginPath();
  for (const x of [xa, xb]) { ctx.moveTo(x, yTop); ctx.lineTo(x, yBottom); }
  ctx.stroke();
  if (label) {
    ctx.font = MARK_FONT;
    ctx.fillStyle = MARK_EDGE;
    ctx.textAlign = 'center';
    ctx.fillText(label, (xa + xb) / 2, yTop + MARK_LABEL_DY);
  }
  ctx.restore();
}

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const GROUP_LABEL = T('Dalgaya git', 'Jump to wave');

function buttonHtml(wave, avail, active, l) {
  const cls = `clin-lead-pill${active ? ' active' : ''}`;
  const off = avail.ok ? '' : ` disabled title="${escapeHtml(avail.reason[l])}"`;
  return `<button type="button" class="${cls}" data-wave-jump="${wave.id}" aria-pressed="${active ? 'true' : 'false'}"${off}>${wave[l]}</button>`;
}

/** Toolbar group plus note line; empty in blind mode and outside the live monitor. */
export function waveButtonsHtml({ cond, lang, blind, mode, activeId, note }) {
  if (blind || mode !== 'simulator') return '';
  const l = langOf(lang);
  const avail = WAVES.map((w) => waveAvailability(w.id, cond));
  const reasons = [...new Set(avail.filter((a) => !a.ok).map((a) => a.reason[l]))];   // titles are out of reach on touch
  const text = note || reasons.join('. ');
  const buttons = WAVES.map((w, i) => buttonHtml(w, avail[i], w.id === activeId, l)).join('');
  return `<div class="clin-toolbar-group" role="group" aria-label="${GROUP_LABEL[l]}">${buttons}</div>`
    + `<p id="clin-wave-note" class="clin-mi-note" aria-live="polite">${escapeHtml(text)}</p>`;
}
