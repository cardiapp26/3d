// Canvas drawing of the synchronized strip (exam-strip-model.js): the heard
// phonocardiogram with its sound labels, the carotid pulse, the jugular
// venous pulse and the ECG, stacked on one time axis with the systole band
// through every lane. No DOM access at import time; the panel adds the cursor.

import { CYCLE_SYNC as S, phaseToTime } from './cardiac-cycle.js';
import { TEXT, fmtNum, normLang } from './exam-panel-parts.js';
import { STRIP_BEATS } from './exam-strip-model.js';

const NORMAL_SOUNDS = new Set(['S1', 'A2', 'P2']);
const JVP_LETTERS = Object.freeze({ xp: "x'", cannon: 'a' });

export const COLORS = {
  bg: '#fcfdfb', boundary: 'rgba(63, 94, 82, 0.28)', baseline: 'rgba(93, 138, 120, 0.3)', cursor: '#e0524d',
  murmur: 'rgba(36, 79, 67, 0.58)', sound: '#263e3b', soundAbnormal: '#8e4a58', label: '#31573f',
  systole: 'rgba(224, 82, 77, 0.055)', diastole: 'rgba(47, 111, 179, 0.03)', span: '#96a28e', ecg: '#3f7d5f',
  carotid: '#b3413a', jvp: '#2f6fb3', plate: 'rgba(252, 253, 251, 0.85)', caption: '#748276'
};
const FONT = '9px "DM Sans", sans-serif';
const SMALL_FONT = '8px "DM Sans", sans-serif';

function hash(i) {
  let x = Math.imul((i | 0) ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** Deterministic texture (0.35..1) of column i; coarse grain for low-pitched murmurs. */
export function murmurTexture(i, pitch) {
  if (pitch === 'musical') return 0.72 + 0.28 * Math.sin(i * 1.3);
  const grain = pitch === 'low' || pitch === 'rumble' ? 4 : pitch === 'high' || pitch === 'blowing' ? 1 : 2;
  const cell = Math.floor(i / grain), f = (i % grain) / grain;
  const noise = hash(cell) * (1 - f) + hash(cell + 1) * f;
  return 0.35 + 0.65 * noise;
}

/**
 * Layout of the strip canvas in CSS pixels: the sound labels on top, then the
 * phonocardiogram, carotid, JVP and ECG lanes. `x` maps a column to a pixel.
 */
export function stripGeometry(w, h) {
  const left = 8, right = w - 8, top = 24, gap = 6;
  const ecgH = Math.max(16, Math.round(h * 0.11));
  const laneH = Math.max(18, Math.round(h * 0.15));
  const ecg = { top: h - 4 - ecgH, h: ecgH };
  const jvp = { top: ecg.top - gap - laneH, h: laneH };
  const carotid = { top: jvp.top - gap - laneH, h: laneH };
  const bottom = carotid.top - 12;            // room for the systole and diastole words
  const n = Math.max(2, Math.round(right - left));
  return {
    w, h, left, right, top, bottom, n, carotid, jvp, ecg,
    phono: { top, h: bottom - top }, laneBottom: ecg.top + ecg.h,
    baseline: (top + bottom) / 2, half: (bottom - top) / 2 - 2,
    beatW: (right - left) / STRIP_BEATS, x: i => left + (i * (right - left)) / (n - 1)
  };
}

function drawSpans(ctx, g, bpm, T) {
  const sysStart = phaseToTime(S.avClosed, bpm), sysEnd = phaseToTime(S.ivrStart, bpm);
  ctx.font = SMALL_FONT;
  ctx.textAlign = 'center';
  for (let k = 0; k < STRIP_BEATS; k++) {
    const b = g.left + k * g.beatW;
    const x0 = b + sysStart * g.beatW, x1 = b + sysEnd * g.beatW;
    // One band through every lane, so the channels read against the same phases.
    ctx.fillStyle = COLORS.diastole;
    ctx.fillRect(b, g.top, x0 - b, g.laneBottom - g.top);
    ctx.fillStyle = COLORS.systole;
    ctx.fillRect(x0, g.top, x1 - x0, g.laneBottom - g.top);
    ctx.fillStyle = COLORS.span;
    if (x1 - x0 > 34) ctx.fillText(T.systole, (x0 + x1) / 2, g.bottom + 9);
    if (x0 - b > 40) ctx.fillText(T.diastole, (b + x0) / 2, g.bottom + 9);
  }
  ctx.strokeStyle = COLORS.boundary;
  ctx.setLineDash([3, 3]);
  for (let k = 1; k < STRIP_BEATS; k++) {
    ctx.beginPath();
    ctx.moveTo(g.left + k * g.beatW, g.top - 4);
    ctx.lineTo(g.left + k * g.beatW, g.h - 3);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawMurmur(ctx, g, strip, pitch) {
  ctx.fillStyle = COLORS.murmur;
  for (let i = 0; i < g.n; i++) {
    const a = strip.murmur[i];
    if (a <= 0.002) continue;
    const amp = a * murmurTexture(i, pitch) * g.half;
    ctx.fillRect(g.x(i) - 0.5, g.baseline - amp, 1, 2 * amp);
  }
  ctx.strokeStyle = COLORS.baseline;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(g.left, g.baseline); ctx.lineTo(g.right, g.baseline); ctx.stroke();
}

function drawSounds(ctx, g, strip, labels) {
  const rowEnd = [-Infinity, -Infinity];
  ctx.font = FONT;
  ctx.textAlign = 'left';
  for (const s of strip.sounds) {
    const x = g.x(Math.min(g.n - 1, Math.max(0, s.x)));
    const height = Math.min(1, s.amp) * g.half * 0.95;
    const color = NORMAL_SOUNDS.has(s.label) ? COLORS.sound : COLORS.soundAbnormal;
    const spread = Math.max(1.5, s.width * g.beatW * 0.5);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, g.baseline - height); ctx.lineTo(x, g.baseline + height); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - spread, g.baseline - height * 0.5); ctx.lineTo(x - spread, g.baseline + height * 0.5);
    ctx.moveTo(x + spread, g.baseline - height * 0.45); ctx.lineTo(x + spread, g.baseline + height * 0.45);
    ctx.stroke();
    if (!labels) continue;
    const tw = ctx.measureText(s.label).width;
    const x0 = x - tw / 2;
    const row = x0 > rowEnd[0] + 2 ? 0 : 1;
    rowEnd[row] = x0 + tw;
    ctx.fillStyle = color;
    ctx.fillText(s.label, x0, row === 0 ? 20 : 10);
  }
}

/** Right-aligned lane caption. */
function laneCaption(ctx, g, lane, text) {
  ctx.font = SMALL_FONT;
  ctx.textAlign = 'right';
  // A backing plate keeps the caption readable where the trace runs under it.
  ctx.fillStyle = COLORS.plate;
  ctx.fillRect(g.right - ctx.measureText(text).width - 3, lane.top, ctx.measureText(text).width + 3, 10);
  ctx.fillStyle = COLORS.caption;
  ctx.fillText(text, g.right, lane.top + 7);
}

/** One trace scaled to its own range inside a lane (the shape is the lesson; the caption carries the numbers). */
function drawLane(ctx, g, lane, values, color) {
  let min = Infinity, max = -Infinity;
  for (let i = 0; i < g.n; i++) { min = Math.min(min, values[i]); max = Math.max(max, values[i]); }
  const span = Math.max(1e-6, max - min), inner = lane.h - 4;
  const y = v => lane.top + 2 + inner - ((v - min) / span) * inner;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < g.n; i++) {
    if (i === 0) ctx.moveTo(g.x(i), y(values[i])); else ctx.lineTo(g.x(i), y(values[i]));
  }
  ctx.stroke();
  return y;
}

function drawJvp(ctx, g, strip, T, lang, labels) {
  const y = drawLane(ctx, g, g.jvp, strip.jvp, COLORS.jvp);
  laneCaption(ctx, g, g.jvp, `${T.jvp} ${T.jvpMean} ${fmtNum(Math.round(strip.jvpMean), lang)} mmHg`);
  if (!labels) return;
  ctx.font = SMALL_FONT;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.jvp;
  for (const label of strip.jvpLabels) {
    const i = Math.min(g.n - 1, Math.max(0, label.x));
    const above = strip.jvp[i] >= strip.jvpMean;
    const yy = Math.max(g.jvp.top + 7, Math.min(g.jvp.top + g.jvp.h, y(strip.jvp[i]) + (above ? -2 : 8)));
    ctx.fillText(JVP_LETTERS[label.id] || label.id, g.x(i), yy);
  }
}

function drawEcg(ctx, g, strip, T) {
  const { top, h } = g.ecg;
  ctx.strokeStyle = COLORS.ecg;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < g.n; i++) {
    const y = top + h - ((strip.ecg[i] + 0.3) / 1.35) * h;
    if (i === 0) ctx.moveTo(g.x(i), y); else ctx.lineTo(g.x(i), y);
  }
  ctx.stroke();
  laneCaption(ctx, g, g.ecg, T.ecg);
}

/** Paint the static strip layer (everything but the cursor); returns its geometry. */
export function paintStrip(ctx, { w, h, strip, pitch, bpm, lang, labels = true }) {
  const g = stripGeometry(w, h);
  const T = TEXT[normLang(lang)];
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);
  drawSpans(ctx, g, bpm, T);
  drawMurmur(ctx, g, strip, pitch);
  drawSounds(ctx, g, strip, labels);
  drawLane(ctx, g, g.carotid, strip.carotid, COLORS.carotid);
  laneCaption(ctx, g, g.carotid, `${T.carotid} ${Math.round(strip.vitals.sbp)}/${Math.round(strip.vitals.dbp)} mmHg`);
  drawJvp(ctx, g, strip, T, lang, labels);
  drawEcg(ctx, g, strip, T);
  return g;
}


const SUMMARY = {
  tr: { none: 'üfürüm yok', systolic: 'sistolik üfürüm', diastolic: 'diyastolik üfürüm', both: 'sistolik ve diyastolik üfürüm', peak: v => `, şeritteki tepe genliği ${v}`,
    text: (rate, sounds, murmur, sbp, dbp, jvp) => `Hız ${rate}/dk. Sesler sırayla: ${sounds}; ${murmur}. Karotis ${sbp}/${dbp} mmHg, ortalama venöz basınç ${jvp} mmHg.` },
  en: { none: 'no murmur', systolic: 'systolic murmur', diastolic: 'diastolic murmur', both: 'systolic and diastolic murmur', peak: v => `, peak amplitude on the strip ${v}`,
    text: (rate, sounds, murmur, sbp, dbp, jvp) => `Rate ${rate}/min. Sounds in order: ${sounds}; ${murmur}. The carotid ${sbp}/${dbp} mmHg, mean venous pressure ${jvp} mmHg.` }
};
const MURMUR_FLOOR = 0.02;       // below this share of the full scale a lane counts as silent

/**
 * Text equivalent of the strip for the canvas label: what a reader of the picture gets, in one
 * sentence. It describes what is heard at the stethoscope and never names the lesion.
 * @param {object} strip sampleHeardStrip() result
 * @param {{ lang?: string, bpm?: number }} [options]
 */
export function stripSummary(strip, { lang, bpm } = {}) {
  const T = SUMMARY[normLang(lang)];
  const beat = strip.sounds.filter(sound => sound.beat === 0 && sound.amp > 0);
  const edge = label => beat.find(sound => sound.label === label)?.x;
  const s1 = edge('S1') ?? 0, s2 = edge('A2') ?? edge('P2') ?? s1;
  const end = strip.sounds.find(sound => sound.beat === 1 && sound.label === 'S1')?.x ?? strip.murmur.length;
  const peak = (from, to) => { let max = 0; for (let i = Math.max(0, from); i < to; i++) max = Math.max(max, strip.murmur[i]); return max; };
  const systole = peak(s1, s2) > MURMUR_FLOOR, diastole = Math.max(peak(s2, end), peak(0, s1)) > MURMUR_FLOOR;
  const kind = systole && diastole ? T.both : systole ? T.systolic : diastole ? T.diastolic : T.none;
  const murmur = systole || diastole ? kind + T.peak(peak(0, end).toFixed(2)) : kind;
  const n = Math.round;
  return T.text(n(bpm || 0), beat.map(sound => sound.label).join(', '), murmur, n(strip.vitals.sbp), n(strip.vitals.dbp), n(strip.jvpMean));
}
