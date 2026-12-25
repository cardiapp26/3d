// Pure pieces of the physical examination panel (exam-panel.js): the text
// table, what is heard in a state, the notices, the maneuver response table
// and the schematic SAM geometry. The strip is sampled in exam-strip-model.js
// and drawn in exam-strip.js. No DOM access at import time, so the
// helpers are unit tested under Node. Everything is driven by the data
// modules; a new finding or maneuver needs no change here.

import { pieceGain } from './exam-audibility.js';
import { MANEUVERS, MANEUVER_IDS, maneuverSpans } from './exam-physiology.js';
import { FINDINGS, matchesExpected, respond } from './exam-findings.js';
import { examState } from './exam-state.js';

export const TEXT = {
  tr: {
    finding: 'Bulgu', reference: 'Referans', systolic: 'Sistolik üfürümler', diastolic: 'Diyastolik üfürümler', pericardial: 'Perikard hastalıkları', noMurmur: 'üfürüm yok',
    gradeTitle: 'Üfürüm şiddeti (Levine derecesi)', maneuvers: 'Manevralar',
    stages: { ramp: 'başlangıç', hold: 'sürdürme', recover: 'düzelme', done: 'tamamlandı', fixed: 'sürdürme (sabit)' },
    canvas: 'Şematik fonokardiyogram, karotis nabzı, juguler venöz nabız ve EKG; aynı zaman ekseninde iki atım',
    systole: 'sistol', diastole: 'diyastol', ecg: 'EKG', carotid: 'Karotis', jvp: 'JVP', jvpMean: 'ort.',
    lvotTitle: 'LVOT gradyanı (mmHg)', restMark: 'istirahat',
    lvotReading: (g, cls, ctx) => `LVOT gradyanı ${g} mmHg (${cls}, ${ctx})`,
    lvotClass: { severe: 'ciddi', obstructive: 'obstrüktif', 'non-obstructive': 'obstrüktif değil' },
    lvotCtx: { rest: 'istirahat', provoked: 'provoke', reduced: 'azalmış' },
    samSeptum: 'septum', samLeaflet: 'ön mitral yaprakçık',
    samCaption: 'Şematik: sistolik öne hareket (SAM); gradyan arttıkça septum ile ön mitral yaprakçık arası daralır.',
    table: 'Manevra yanıtları', colManeuver: 'Manevra', colModel: 'Model', colExpected: 'Beklenen (ders kitabı)',
    colMatch: 'Uyum', colLembo: 'Lembo', match: 'uyumlu', mismatch: 'uyumsuz',
    dir: { '+': 'artar', '-': 'azalır', '0': 'değişmez' },
    durDir: { '+': 'daha erken/uzun', '-': 'daha geç/kısa', '0': 'değişmez' },
    lembo: (se, sp) => `Se %${se}, Sp %${sp}`, lemboTitle: 'duyarlılık (Se), özgüllük (Sp)',
    citation: 'Lembo NJ et al. N Engl J Med 1988;318:1572-8',
    bestHeard: 'En iyi duyulduğu odak', radiation: 'Yayılım', timing: 'Zamanlama ve şekil', pitch: 'Frekans',
    areas: 'Dinleme yeri', card: 'Bulgu kartı', sound: 'Ses (şematik)', volume: 'Ses düzeyi', labelSounds: 'Sesleri etiketle',
    piece: 'Steteskop', position: 'Pozisyon', respiration: 'Solunum',
    pieceWord: { diaphragm: 'diyafram', bell: 'çan' }, axisObject: { respiration: 'solunumu', position: 'pozisyonu' },
    siteSilent: 'Bu yerde üfürüm duyulmuyor; başka bir yer deneyin.',
    pieceSilent: piece => `Bu parçayla burada üfürüm duyulmuyor; ${piece} ile dinleyin.`,
    pieceSoft: piece => `Üfürüm bu parçayla zayıf duyulur; ${piece} ile daha belirgindir.`,
    overridden: axes => `Bu manevra ${axes.join(' ve ')} kendisi belirler; seçiminiz manevra süresince uygulanmaz.`,
    s2Split: ms => `S2: A2, sonra P2; ayrılma ${ms} ms (öğretim değeri)`, s2Single: 'S2: tek ses (A2 ve P2 birlikte)',
    s2Only: label => `S2: bu yerde yalnız ${label} duyulur`,
    soundNote: 'Sentezlenmiş şematik ses; gerçek bir kayıt değildir.',
    kinds: { reference: 'referans', systolic: 'sistolik', diastolic: 'diyastolik', pericardial: 'perikardiyal' },
    fixedSplit: 'S2 ayrılması geniş ve sabit',
    hiddenCase: 'Gizli olgu', hiddenCard: 'Bulgu kartı ve yanıt tablosu, tanıyı seçince açılır.',
    shapes: {
      none: 'Üfürüm yok; S1, fizyolojik ayrılan S2 (A2 sonra P2)',
      muffled: 'Üfürüm yok; kalp sesleri derinden ve hafif',
      knock: 'Üfürüm yok; erken diyastolde perikardiyal knock (S3\'ten erken ve tiz)',
      rub: 'Frotman: atriyal sistol, ventriküler sistol ve erken diyastol bileşenleri',
      ejection: 'Sistolik ejeksiyon üfürümü, kreşendo-dekreşendo',
      'early-systolic': 'Erken sistolik, dekreşendo; A2\'den belirgin önce biter',
      'short-early-diastolic': 'Kısa erken diyastolik dekreşendo; hafif sistolik akım üfürümü',
      holosystolic: 'Holosistolik, düz (plato)',
      'late-systolic': 'Orta sistolik klik ve geç sistolik üfürüm',
      'early-diastolic': 'Erken diyastolik, dekreşendo',
      rumble: 'Orta-geç diyastolik rulman, açılma sesinden sonra; sinüs ritminde presistolik belirginleşme'
    },
    pitches: {
      low: 'düşük frekanslı (çan)', rumble: 'düşük frekanslı (çan)', medium: 'orta frekanslı',
      harsh: 'sert, orta-yüksek frekanslı', blowing: 'üfleyici, yüksek frekanslı (diyafram)',
      high: 'yüksek frekanslı (diyafram)', musical: 'müzikal, titreşimli'
    }
  },
  en: {
    finding: 'Finding', reference: 'Reference', systolic: 'Systolic murmurs', diastolic: 'Diastolic murmurs', pericardial: 'Pericardial disease', noMurmur: 'no murmur',
    gradeTitle: 'Murmur intensity (Levine grade)', maneuvers: 'Maneuvers',
    stages: { ramp: 'onset', hold: 'hold', recover: 'recovery', done: 'done', fixed: 'hold (fixed)' },
    canvas: 'Schematic phonocardiogram, carotid pulse, jugular venous pulse and ECG; two beats on one time axis',
    systole: 'systole', diastole: 'diastole', ecg: 'ECG', carotid: 'Carotid', jvp: 'JVP', jvpMean: 'mean',
    lvotTitle: 'LVOT gradient (mmHg)', restMark: 'rest',
    lvotReading: (g, cls, ctx) => `LVOT gradient ${g} mmHg (${cls}, ${ctx})`,
    lvotClass: { severe: 'severe', obstructive: 'obstructive', 'non-obstructive': 'non-obstructive' },
    lvotCtx: { rest: 'at rest', provoked: 'provoked', reduced: 'reduced' },
    samSeptum: 'septum', samLeaflet: 'anterior mitral leaflet',
    samCaption: 'Schematic: systolic anterior motion (SAM); the septum to leaflet gap narrows as the gradient rises.',
    table: 'Maneuver responses', colManeuver: 'Maneuver', colModel: 'Model', colExpected: 'Expected (textbook)',
    colMatch: 'Match', colLembo: 'Lembo', match: 'matches', mismatch: 'does not match',
    dir: { '+': 'louder', '-': 'softer', '0': 'unchanged' },
    durDir: { '+': 'earlier/longer', '-': 'later/shorter', '0': 'unchanged' },
    lembo: (se, sp) => `Se ${se}%, Sp ${sp}%`, lemboTitle: 'sensitivity (Se), specificity (Sp)',
    citation: 'Lembo NJ et al. N Engl J Med 1988;318:1572-8',
    bestHeard: 'Best heard at', radiation: 'Radiation', timing: 'Timing and shape', pitch: 'Pitch',
    areas: 'Listening site', card: 'Finding card', sound: 'Sound (schematic)', volume: 'Volume', labelSounds: 'Label the sounds',
    piece: 'Stethoscope', position: 'Position', respiration: 'Breathing',
    pieceWord: { diaphragm: 'diaphragm', bell: 'bell' }, axisObject: { respiration: 'the breathing', position: 'the position' },
    siteSilent: 'No murmur is heard at this site; try another one.',
    pieceSilent: piece => `No murmur is heard here with this chest piece; listen with the ${piece}.`,
    pieceSoft: piece => `The murmur is soft with this chest piece; it is clearer with the ${piece}.`,
    overridden: axes => `This maneuver sets ${axes.join(' and ')} itself; your choice is not applied during it.`,
    s2Split: ms => `S2: A2 then P2, split ${ms} ms (teaching value)`, s2Single: 'S2: single sound (A2 and P2 together)',
    s2Only: label => `S2: only ${label} is heard at this site`,
    soundNote: 'Synthesized schematic sound, not a recording.',
    kinds: { reference: 'reference', systolic: 'systolic', diastolic: 'diastolic', pericardial: 'pericardial' },
    fixedSplit: 'wide, fixed S2 split',
    hiddenCase: 'Hidden case', hiddenCard: 'The finding card and the response table open after you choose the diagnosis.',
    shapes: {
      none: 'No murmur; S1 and a physiologically split S2 (A2 then P2)',
      muffled: 'No murmur; distant, quiet heart sounds',
      knock: 'No murmur; a pericardial knock in early diastole (earlier and higher pitched than an S3)',
      rub: 'Friction rub: atrial systolic, ventricular systolic and early diastolic components',
      ejection: 'Systolic ejection murmur, crescendo-decrescendo',
      'early-systolic': 'Early systolic, decrescendo; ends well before A2',
      'short-early-diastolic': 'Short early diastolic decrescendo; soft systolic flow murmur',
      holosystolic: 'Holosystolic, plateau',
      'late-systolic': 'Mid-systolic click and late systolic murmur',
      'early-diastolic': 'Early diastolic, decrescendo',
      rumble: 'Mid-to-late diastolic rumble after the opening snap; presystolic accentuation in sinus rhythm'
    },
    pitches: {
      low: 'low-pitched (bell)', rumble: 'low-pitched (bell)', medium: 'medium-pitched',
      harsh: 'harsh, medium-high pitch', blowing: 'blowing, high-pitched (diaphragm)',
      high: 'high-pitched (diaphragm)', musical: 'musical, vibratory'
    }
  }
};

const ARROWS = Object.freeze({ '+': '↑', '-': '↓', '0': '↔' });
export const GAUGE_MAX = 120;            // mmHg, right end of the LVOT gauge
const LEVEL_STEP = 0.02;          // maneuver level quantum for resampling

export const normLang = lang => (lang === 'en' ? 'en' : 'tr');
export const labelOf = (label, lang) => (label ? label[normLang(lang)] || label.tr || label.en || '' : '');
/** Number with the language's decimal mark; integers print without decimals. */
export const fmtNum = (v, lang, digits = 1) => {
  const text = Number.isInteger(v) ? String(v) : v.toFixed(digits);
  return normLang(lang) === 'tr' ? text.replace('.', ',') : text;
};
export const quantizeLevel = level => Math.round(Math.max(0, Math.min(1, level)) / LEVEL_STEP) * LEVEL_STEP;

/** Direction code as display text: arrow, or timing words for duration findings (MVP). */
function directionText(code, duration, lang) {
  return duration ? TEXT[normLang(lang)].durDir[code] || code : ARROWS[code] || code;
}

/**
 * Maneuver time course: ramp, hold and recovery spans (seconds, from
 * maneuverSpans in exam-physiology.js) and the stage at time t.
 */
export function maneuverStage(maneuverId, t) {
  const m = MANEUVERS[maneuverId] || MANEUVERS.rest;
  if (m.id === 'rest') return { stage: 'rest', fraction: 0, spans: [0, 0, 0], total: 0 };
  const spans = maneuverSpans(maneuverId);
  const total = spans[0] + spans[1] + spans[2];
  const stage = t < spans[0] ? 'ramp' : t < spans[0] + spans[1] ? 'hold' : t < total ? 'recover' : 'done';
  return { stage, fraction: Math.max(0, Math.min(1, t / total)), spans, total };
}

/** Chest piece that suits a finding's murmur; the diaphragm when both pass it equally. */
export const bestPiece = findingId => {
  const pitch = FINDINGS[findingId]?.pitch;
  return pieceGain(pitch, 'bell') > pieceGain(pitch, 'diaphragm') ? 'bell' : 'diaphragm';
};

/**
 * What reaches the ear in an examination state (exam-state.js): the murmur
 * envelope scaled by the site and chest piece gain, silent below Levine grade
 * 1, and only the audible heart sounds. The strip and the sound both use it.
 * @returns {{ murmur: (u: number) => number, sounds: Array<{ u: number, amp: number, label: string, width: number }> }}
 */
export function heardSound(st) {
  const { audible, gain, envelope } = st.murmur;
  return {
    murmur: audible ? u => gain * envelope(u) : () => 0,
    sounds: st.sounds.filter(sound => sound.audible).map(sound => ({ ...sound, amp: sound.amp * sound.gain }))
  };
}

/** Why the murmur is not heard, or is soft, at this site with this chest piece; '' when nothing to say. */
export function listenNotice(st, lang) {
  const T = TEXT[normLang(lang)];
  const { lesionId, areaId, piece } = st.input;
  if (!FINDINGS[lesionId].grade) return '';
  const best = bestPiece(lesionId);
  if (st.murmur.audible) return piece === best || st.murmur.gain >= st.areaGain[areaId] ? '' : T.pieceSoft(T.pieceWord[best]);
  const other = piece === 'bell' ? 'diaphragm' : 'bell';
  return examState({ ...st.input, piece: other }).murmur.audible ? T.pieceSilent(T.pieceWord[other]) : T.siteSilent;
}

/** Tells that the maneuver replaced the chosen breathing or position; '' otherwise. */
export function overriddenNotice(st, lang) {
  const T = TEXT[normLang(lang)];
  const axes = st.warnings.filter(w => w.code === 'overridden').map(w => T.axisObject[w.axis]);
  return axes.length ? T.overridden(axes) : '';
}

/** The second heart sound as heard at this site: split in ms, single, or one component only. */
export function s2Text(st, lang) {
  const T = TEXT[normLang(lang)];
  const heard = ['A2', 'P2'].filter(label => st.sounds.some(sound => sound.label === label && sound.audible));
  if (heard.length === 0) return '';
  if (heard.length === 1) return T.s2Only(heard[0]);
  return st.s2.order === 'single' ? T.s2Single : T.s2Split(Math.round(st.s2.splitMs));
}

/**
 * Model versus textbook response of one finding to every maneuver (level 1).
 * `model` is the raw code, `modelText` / `expected` are display strings.
 */
export function responseTable(findingId, lang = 'tr') {
  const finding = FINDINGS[findingId];
  if (!finding) return [];
  const T = TEXT[normLang(lang)];
  const duration = finding.metric === 'duration';
  return MANEUVER_IDS.map(maneuverId => {
    const r = respond(findingId, maneuverId, 1);
    const raw = finding.expected[maneuverId];
    const codes = raw === undefined ? null : [].concat(raw);
    const lembo = finding.lembo?.[maneuverId];
    return {
      maneuverId,
      label: labelOf(MANEUVERS[maneuverId].label, lang),
      model: r.direction,
      modelText: directionText(r.direction, duration, lang),
      modelTitle: duration ? T.durDir[r.direction] : T.dir[r.direction],
      expected: codes ? codes.map(c => directionText(c, duration, lang)).join(duration ? ' / ' : '/') : null,
      expectedCodes: codes,
      match: matchesExpected(findingId, maneuverId, r.direction),
      lembo: lembo ? T.lembo(lembo.sens, lembo.spec) : null,
      lemboNote: lembo?.note || null,
      gradeText: `${fmtNum(r.grade, lang)}/6`,
      lvot: r.lvotGradient == null ? null : Math.round(r.lvotGradient)
    };
  });
}

/** Words for the finding card; unknown shapes or pitches fall back to the raw value. */
export function findingWords(finding, lang) {
  const T = TEXT[normLang(lang)];
  // A lesion without a murmur is described by its heart sounds.
  const shape = finding.shape === 'none' ? ['muffled', 'knock'].find(sound => finding.sounds.includes(sound)) || 'none' : finding.shape;
  const words = T.shapes[shape] || `${T.kinds[finding.kind] || finding.kind} (${finding.shape})`;
  return {
    timing: finding.sounds.includes('fixed_split') ? `${words}; ${T.fixedSplit}` : words,
    pitch: T.pitches[finding.pitch] || finding.pitch || ''
  };
}

// ---------------------------------------------------------------------------
// Schematic SAM: the anterior mitral leaflet tip swings toward the septal
// bulge as the LVOT gradient rises. Coordinates in a 240 x 60 viewBox.
// ---------------------------------------------------------------------------

export const SAM_VIEWBOX = '0 0 240 60';
export const SAM_SEPTUM_PATH = 'M0,0 H240 V9 C176,9 152,23 120,23 C88,23 64,9 0,9 Z';
const SAM_BULGE = { x: 120, y: 23 };

/** Leaflet path, gap line and gap (viewBox units) for a gradient in mmHg. */
export function samGeometry(gradient) {
  const s = Math.max(0, Math.min(1, (gradient - 5) / (GAUGE_MAX - 5)));
  const gap = 24 - 22 * Math.sqrt(s);
  const tip = { x: 126 - 4 * s, y: SAM_BULGE.y + gap };
  return {
    gap,
    leaflet: `M204,58 Q${(162 - 8 * s).toFixed(1)},${(54 - 6 * s).toFixed(1)} ${tip.x.toFixed(1)},${tip.y.toFixed(1)}`,
    gapLine: { x1: SAM_BULGE.x, y1: SAM_BULGE.y, x2: tip.x, y2: tip.y }
  };
}
