// Rhythm summary card for the ECG simulator: seven short facts (rate, regularity, P wave, PR, QRS,
// P:QRS ratio, pulse) derived from the condition's morph flags and fields, the ladder model and the
// pleth model. Pure and DOM-free (one HTML string builder). Every output is frozen.
import { CHB_ATRIAL_RATIO, drawnPrMs } from './ecg-sim-ladder-model.js';
import { droppedVentricularRate, spo2Reading } from './ecg-pleth.js';

const DEFAULT_HR = 72, DEFAULT_PR_MS = 160, DEFAULT_FLUTTER_WAVES = 4, SEC_PER_MIN = 60;
const PR_SHORT_BELOW = 120, PR_LONG_ABOVE = 200;
const QRS_BORDER_FROM = 110, QRS_WIDE_FROM = 120;
const PULSE_DEFICIT_RATIO = 0.85, PULSE_DEFICIT_MIN = 5;
const FIELD_IDS = Object.freeze(['rate', 'regularity', 'p', 'pr', 'qrs', 'ratio', 'pulse']);
const PRIORITY = Object.freeze(['asystole', 'vfib', 'torsades', 'afib', 'flutter', 'avnrt', 'vt', 'chb',
  'mobitz1', 'mobitz2', 'highGrade', 'bigeminy', 'couplet', 'focalAt', 'mat']);
const DROPPED = Object.freeze(['mobitz1', 'mobitz2', 'highGrade']);
const PVC_KINDS = Object.freeze(['bigeminy', 'couplet']);
const PR_VALUE_KINDS = Object.freeze(['sinus', 'mobitz2', 'highGrade', 'bigeminy', 'couplet', 'focalAt']);
const PR_DRAWN_TOLERANCE_MS = 5;

const T = (tr, en) => Object.freeze({ tr, en });
const LABELS = Object.freeze({
  rate: T('Hız', 'Rate'), regularity: T('Düzen', 'Regularity'), p: T('P dalgası', 'P wave'),
  pr: T('PR', 'PR'), qrs: T('QRS', 'QRS'), ratio: T('P:QRS', 'P:QRS'), pulse: T('Nabız', 'Pulse'),
});

const UNIT = T('/dk', '/min');
const WORDS = Object.freeze({
  tr: Object.freeze({
    ventricle: 'Ventrikül', atrium: 'atriyum', uncountable: 'Sayılamaz (düzensiz dalgalar)',
    normal: 'normal', long: 'uzun', short: 'kısa', narrow: 'dar', borderline: 'sınırda', wide: 'geniş',
    none: 'Yok', unmeasurable: 'Ölçülemez', undetermined: 'Belirlenemez', deficit: 'nabız açığı',
    weak: 'Çok zayıf', polymorphic: 'Geniş, vurudan vuruya değişir', pvcQrs: (ms) => `PVC ${ms} ms (geniş), sinüs vurusu dar`,
  }),
  en: Object.freeze({
    ventricle: 'Ventricular', atrium: 'atrial', uncountable: 'Cannot be counted (irregular waves)',
    normal: 'normal', long: 'prolonged', short: 'short', narrow: 'narrow', borderline: 'borderline', wide: 'wide',
    none: 'Absent', unmeasurable: 'Not measurable', undetermined: 'Cannot be determined', deficit: 'pulse deficit',
    weak: 'Very weak', polymorphic: 'Wide, changes from beat to beat', pvcQrs: (ms) => `PVC ${ms} ms (wide), sinus beat narrow`,
  }),
});

const REGULARITY = Object.freeze({
  tr: Object.freeze({
    default: 'Düzenli', afibIrregular: 'Tam düzensiz', irregular: 'Düzensiz', group: 'Tekrarlayan grup düzeni',
    chaotic: 'Kaotik', asystole: 'Ritim yok',
  }),
  en: Object.freeze({
    default: 'Regular', afibIrregular: 'Irregularly irregular', irregular: 'Irregular', group: 'Repeating group pattern',
    chaotic: 'Chaotic', asystole: 'No rhythm',
  }),
});

const PWAVE = Object.freeze({
  tr: Object.freeze({
    default: 'Var, her QRS öncesinde', dropped: 'Var, bazılarını QRS izlemez', afib: 'Yok, fibrilasyon dalgaları var',
    flutter: 'Yok, flutter (F) dalgaları var', avnrt: 'QRS sonunda retrograd', vt: 'Bu izde ayırt edilmez',
    chb: 'Var, QRS ile ilişkisiz', focalAt: 'Ektopik: II, III ve aVF’de negatif', mat: 'En az üç farklı biçim',
    pvc: 'Sinüs vurusunda var, PVC öncesinde yok', absent: 'Yok',
  }),
  en: Object.freeze({
    default: 'Present, before every QRS', dropped: 'Present, some are not followed by a QRS', afib: 'Absent, fibrillation waves present',
    flutter: 'Absent, flutter (F) waves present', avnrt: 'Retrograde, at the end of the QRS', vt: 'Not distinguishable on this trace',
    chb: 'Present, unrelated to the QRS', focalAt: 'Ectopic: negative in II, III and aVF', mat: 'At least three different shapes',
    pvc: 'Present on sinus beats, absent before the PVC', absent: 'Absent',
  }),
});

const PR_TEXT = Object.freeze({
  tr: Object.freeze({ mobitz1: 'Giderek uzar, sonra bir QRS düşer', mat: 'Vurudan vuruya değişir', drawn: (ms) => `bu hızda çizim ${ms} ms` }),
  en: Object.freeze({ mobitz1: 'Progressively lengthens, then one QRS drops', mat: 'Varies from beat to beat', drawn: (ms) => `drawn as ${ms} ms at this rate` }),
});

const RATIO = Object.freeze({
  tr: Object.freeze({
    chb: 'AV disosiyasyon', avnrt: '1:1 (retrograd)', pvc: 'Sinüs vurularında 1:1', flutter: (n) => `${n}:1 (F:QRS)`,
  }),
  en: Object.freeze({
    chb: 'AV dissociation', avnrt: '1:1 (retrograde)', pvc: '1:1 on sinus beats', flutter: (n) => `${n}:1 (F:QRS)`,
  }),
});

const morphOf = (cond) => (cond && cond.morph) || {};
const wordsOf = (lang) => WORDS[lang === 'en' ? 'en' : 'tr'];
const langOf = (lang) => (lang === 'en' ? 'en' : 'tr');
const flutterWaves = (m) => m.flutterWaves || DEFAULT_FLUTTER_WAVES;

/** Single rhythm kind used to pick every text; 'sinus' is the default conducted rhythm. */
function kindOf(cond) {
  const m = morphOf(cond);
  return PRIORITY.find((k) => m[k]) || 'sinus';
}

const perMin = (n, lang) => `${n}${UNIT[langOf(lang)]}`;
const rateOf = (rrSec) => Math.round(SEC_PER_MIN / rrSec);

function rateText(cond, kind, rrSec, lang) {
  const w = wordsOf(lang), hr = rateOf(rrSec), m = morphOf(cond);
  if (kind === 'asystole') return perMin(0, lang);
  if (kind === 'vfib' || kind === 'torsades') return w.uncountable;
  const atrial = kind === 'chb' ? Math.round(CHB_ATRIAL_RATIO * hr) : kind === 'flutter' ? flutterWaves(m) * hr : null;
  if (DROPPED.includes(kind)) return `${w.ventricle} ${perMin(droppedVentricularRate(cond, rrSec), lang)} · ${w.atrium} ${perMin(hr, lang)}`;
  if (atrial !== null) return `${w.ventricle} ${perMin(hr, lang)} · ${w.atrium} ${perMin(atrial, lang)}`;
  return perMin(hr, lang);
}

function regularityText(cond, kind, lang) {
  const r = REGULARITY[langOf(lang)], m = morphOf(cond);
  if (kind === 'asystole') return r.asystole;
  if (kind === 'vfib' || kind === 'torsades') return r.chaotic;
  if (kind === 'afib') return m.irregular ? r.afibIrregular : r.default;
  if (m.irregular) return r.irregular;
  if (kind === 'mobitz1' || kind === 'mobitz2' || PVC_KINDS.includes(kind)) return r.group;
  return r.default;
}

function pWaveText(kind, lang) {
  const p = PWAVE[langOf(lang)];
  if (DROPPED.includes(kind)) return p.dropped;
  if (PVC_KINDS.includes(kind)) return p.pvc;
  if (kind === 'vfib' || kind === 'torsades' || kind === 'asystole') return p.absent;
  return p[kind] || p.default;
}

function prText(cond, kind, rrSec, lang) {
  const w = wordsOf(lang), t = PR_TEXT[langOf(lang)];
  if (kind === 'mobitz1' || kind === 'mat') return t[kind];
  if (!PR_VALUE_KINDS.includes(kind)) return w.unmeasurable;
  const ms = Math.round(morphOf(cond).prMs || cond.pr || DEFAULT_PR_MS);
  const grade = ms > PR_LONG_ABOVE ? w.long : ms < PR_SHORT_BELOW ? w.short : w.normal;
  const drawn = drawnPrMs(cond, rrSec);   // the trace cannot show a long PR at a fast rate
  return `${ms} ms (${grade})${ms - drawn > PR_DRAWN_TOLERANCE_MS ? `; ${t.drawn(drawn)}` : ''}`;
}

function qrsText(cond, kind, lang) {
  const w = wordsOf(lang), ms = Math.round(cond.qrs || 0);
  if (kind === 'vfib' || kind === 'asystole' || ms <= 0) return w.none;
  if (kind === 'torsades') return w.polymorphic;
  if (PVC_KINDS.includes(kind)) return w.pvcQrs(ms);
  const grade = ms >= QRS_WIDE_FROM ? w.wide : ms >= QRS_BORDER_FROM ? w.borderline : w.narrow;
  return `${ms} ms (${grade})`;
}

function ratioText(cond, kind, lang) {
  const w = wordsOf(lang), r = RATIO[langOf(lang)], m = morphOf(cond);
  if (kind === 'mobitz1') return '4:3';
  if (kind === 'mobitz2') return '3:2';
  if (kind === 'highGrade') return `${m.highGrade}:1`;
  if (kind === 'flutter') return r.flutter(flutterWaves(m));
  if (kind === 'chb' || kind === 'avnrt') return r[kind];
  if (PVC_KINDS.includes(kind)) return r.pvc;
  const undetermined = ['afib', 'vt', 'vfib', 'torsades', 'asystole'].includes(kind);
  return undetermined ? w.undetermined : '1:1';
}

/** Ventricular events per minute that the ECG shows (dropped beats removed). */
function ventricularRate(cond, kind, rrSec) {
  return DROPPED.includes(kind) ? droppedVentricularRate(cond, rrSec) : rateOf(rrSec);
}

function pulseText(cond, kind, rrSec, lang) {
  const w = wordsOf(lang), reading = spo2Reading(cond, rrSec);
  if (reading.state === 'pulseless' || reading.state === 'lost') return w.none;
  if (reading.state === 'weak') return w.weak;
  const base = perMin(reading.pulse, lang);
  const vent = ventricularRate(cond, kind, rrSec);
  const deficit = reading.pulse < vent * PULSE_DEFICIT_RATIO && vent - reading.pulse >= PULSE_DEFICIT_MIN;
  return deficit ? `${base} (${w.deficit})` : base;
}

/** Frozen array of 7 { id, label, value }; rrSec defaults to the condition's own rate. */
export function rhythmCard(cond, { rrSec = SEC_PER_MIN / (cond.hr || DEFAULT_HR), lang = 'tr' } = {}) {
  const kind = kindOf(cond), l = langOf(lang);
  const values = {
    rate: rateText(cond, kind, rrSec, l),
    regularity: regularityText(cond, kind, l),
    p: pWaveText(kind, l),
    pr: prText(cond, kind, rrSec, l),
    qrs: qrsText(cond, kind, l),
    ratio: ratioText(cond, kind, l),
    pulse: pulseText(cond, kind, rrSec, l),
  };
  return Object.freeze(FIELD_IDS.map((id) => Object.freeze({ id, label: LABELS[id][l], value: values[id] })));
}

const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The card as the criteria grid used elsewhere in the simulator. */
export function rhythmCardHtml(cond, opts = {}) {
  const items = rhythmCard(cond, opts)
    .map((f) => `<div class="clin-crit-item"><strong>${escapeHtml(f.label)}</strong><span>${escapeHtml(f.value)}</span></div>`)
    .join('');
  return `<div class="clin-criteria-grid" data-rhythm-card>${items}</div>`;
}
