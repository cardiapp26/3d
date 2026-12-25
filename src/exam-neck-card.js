// Neck and pulse of the physical examination: a patient reclined at 45
// degrees whose internal jugular column rises and falls with the venous
// curve on the shared cardiac clock, a vertical ruler from the sternal angle,
// the carotid pulse beside it, and the bedside rows (venous height, carotid
// character, blood pressure, rate, apex beat, thrill). The model part is pure;
// the figure and the card are DOM and SVG only.
//
// Teaching values: the raised threshold and the apex table are bedside
// conventions, not measured data.

import { FINDINGS } from './exam-findings.js';
import { fmtNum, normLang } from './exam-panel-parts.js';
import { jvpScenarioOf } from './exam-strip-model.js';
import { heightAboveSternalAngle, jvpCurve } from './jvp-physiology.js';

export const NECK_RULER_MAX = 12;      // cm above the sternal angle
export const RAISED_ABOVE_CM = 3;      // above this the venous pressure is called raised
const THRILL_GRADE = 4;                // Levine: a thrill from grade 4
const RA_DEPTH_CM = 5;                 // the right atrium is taken 5 cm below the sternal angle

// Apex beat by lesion; a lesion that is not listed has a normal apex.
const APEX = Object.freeze({
  aortic_stenosis: 'sustained', hocm: 'double', aortic_regurgitation: 'displaced', mitral_regurgitation: 'displaced',
  mitral_stenosis: 'tapping', acute_mitral_regurgitation: 'hyperdynamic', vsd: 'hyperdynamic',
  tricuspid_regurgitation: 'rv_heave', pulmonic_stenosis: 'rv_heave', asd: 'rv_heave',
  tamponade_exam: 'faint', constriction_exam: 'faint'
});

export const NECK_TEXT = Object.freeze({
  tr: {
    title: 'Boyun ve nabız', figure: '45 derece yatan hasta: iç juguler ven sütunu, sternal açıdan dikey cetvel ve karotis nabzı',
    jvp: 'Venöz basınç (JVP)', carotidRow: 'Karotis nabzı', bp: 'Kan basıncı', rate: 'Nabız', apexRow: 'Apeks vurusu', thrillRow: 'Tril',
    sternal: 'sternal açı', vein: 'iç juguler ven', carotidWord: 'karotis', ra: 'RA', cm: 'cm', perMin: '/dk', angle: '45°',
    raised: 'yükselmiş', notRaised: 'normal', open: 'JVP sekmesinde aç', pulsePressure: 'nabız basıncı',
    height: (h, mean) => `sternal açının ${h} cm ${h.startsWith('-') ? 'altı' : 'üstü'} (ort. ${mean} mmHg)`,
    thrillYes: 'var (üfürüm derecesi ≥ 4)', thrillNo: 'yok',
    note: 'Sütun yüksekliği sağ atriyum basıncından hesaplanır (1 mmHg = 1,36 cm su; sternal açı sağ atriyumun 5 cm üstü). Eşik ve apeks satırı öğretim değeridir.',
    pattern: { normal: 'normal dalgalar', af: 'a dalgası yok', tr: 'büyük cv dalgası, hızlı y inişi', ts: 'dev a dalgası', constriction: 'derin x ve y inişi', tamponade: 'y inişi silik', cannon: 'top (cannon) a dalgaları' },
    carotid: { normal: 'normal', parvus_tardus: 'zayıf ve geç tepeli (parvus et tardus)', spike_and_dome: 'hızlı yükselen, çift tepeli (spike and dome)', wide_pulse_pressure: 'sıçrayıcı, geniş nabız basıncı' },
    apex: { normal: 'yerinde, kısa', sustained: 'yerinde, uzamış (basınç yükü)', double: 'uzamış, çift vuru', displaced: 'aşağı ve dışa kaymış, hiperdinamik (hacim yükü)', hyperdynamic: 'yerinde, hiperdinamik', tapping: 'yerinde, vurucu (palpe edilen S1)', rv_heave: 'sol parasternal kaldırma (sağ ventrikül)', faint: 'zor palpe edilir veya alınmaz' }
  },
  en: {
    title: 'Neck and pulse', figure: 'Patient reclined at 45 degrees: internal jugular column, vertical ruler from the sternal angle and the carotid pulse',
    jvp: 'Venous pressure (JVP)', carotidRow: 'Carotid pulse', bp: 'Blood pressure', rate: 'Pulse', apexRow: 'Apex beat', thrillRow: 'Thrill',
    sternal: 'sternal angle', vein: 'internal jugular vein', carotidWord: 'carotid', ra: 'RA', cm: 'cm', perMin: '/min', angle: '45°',
    raised: 'raised', notRaised: 'normal', open: 'Open in the JVP tab', pulsePressure: 'pulse pressure',
    height: (h, mean) => `${h.replace('-', '')} cm ${h.startsWith('-') ? 'below' : 'above'} the sternal angle (mean ${mean} mmHg)`,
    thrillYes: 'present (murmur grade ≥ 4)', thrillNo: 'absent',
    note: 'The column height comes from the right atrial pressure (1 mmHg = 1.36 cm of water; the sternal angle is taken 5 cm above the right atrium). The threshold and the apex row are teaching values.',
    pattern: { normal: 'normal waves', af: 'no a wave', tr: 'large cv wave, rapid y descent', ts: 'giant a wave', constriction: 'deep x and y descents', tamponade: 'blunted y descent', cannon: 'cannon a waves' },
    carotid: { normal: 'normal', parvus_tardus: 'weak and late peaking (parvus et tardus)', spike_and_dome: 'brisk upstroke, double peak (spike and dome)', wide_pulse_pressure: 'bounding, wide pulse pressure' },
    apex: { normal: 'in place, brief', sustained: 'in place, sustained (pressure load)', double: 'sustained, double impulse', displaced: 'displaced down and out, hyperdynamic (volume load)', hyperdynamic: 'in place, hyperdynamic', tapping: 'in place, tapping (palpable S1)', rv_heave: 'left parasternal heave (right ventricle)', faint: 'hard to feel or absent' }
  }
});

/**
 * Venous part of the neck model for a JVP scenario and breathing phase.
 * @param {{ scenario?: string, respiration?: 'exp'|'insp' }} [options]
 */
export function venousModel({ scenario = 'normal', respiration = 'exp' } = {}) {
  const curve = jvpCurve(scenario, { respiration: respiration === 'insp' ? 'insp' : 'exp' });
  const heightCm = heightAboveSternalAngle(curve.mean);
  return { jvpScenario: curve.id, meanMmHg: curve.mean, heightCm, raised: heightCm > RAISED_ABOVE_CM, venous: curve.pressure };
}

/**
 * What the neck, the pulse and the palm find in an examination state (exam-state.js).
 * @returns {{ jvpScenario: string, meanMmHg: number, heightCm: number, raised: boolean, venous: (u: number) => number,
 *   carotid: string, carotidPressure: (u: number) => number, vitals: object, apex: string, thrill: boolean }} frozen
 */
export function neckModel(st) {
  const lesionId = st.input.lesionId;
  return Object.freeze({
    ...venousModel({ scenario: jvpScenarioOf(st), respiration: st.input.respiration === 'insp-hold' ? 'insp' : 'exp' }),
    carotid: st.carotid.character, carotidPressure: st.carotid.pressure, vitals: st.vitals,
    apex: Object.hasOwn(APEX, lesionId) ? APEX[lesionId] : 'normal',
    thrill: Boolean(FINDINGS[lesionId]?.grade) && st.murmur.grade >= THRILL_GRADE
  });
}

/** Height of the venous column above the sternal angle (cm) at cardiac phase u. */
export function venousHeightAt(model, u) {
  return heightAboveSternalAngle(model.venous(u));
}

// ---------------------------------------------------------------------------
// Figure geometry (SVG user units).
// ---------------------------------------------------------------------------
export const NECK_VIEWBOX = '0 0 320 240';
const PX_PER_CM = 6.5;
const SA = Object.freeze({ x: 120, y: 150 });         // the sternal angle
const RULER_X = 272;
const CAROTID = Object.freeze({ x: 182, y: 106 });

/**
 * Top of the venous column for a height above the sternal angle. The neck
 * lies at 45 degrees, so one cm of height is one cm of run; below the sternal
 * angle the column is inside the chest, on its way down to the right atrium.
 */
export function columnPoint(heightCm) {
  const h = Math.max(-RA_DEPTH_CM, Math.min(NECK_RULER_MAX, Number.isFinite(heightCm) ? heightCm : 0));
  if (h >= 0) return { x: SA.x + h * PX_PER_CM, y: SA.y - h * PX_PER_CM };
  return { x: SA.x + h * PX_PER_CM * 0.4, y: SA.y - h * PX_PER_CM };
}

const NS = 'http://www.w3.org/2000/svg';
function svg(tag, attrs = {}, text) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text != null) node.textContent = text;
  return node;
}
function html(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
const reducedMotion = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
const round1 = value => Math.round(value * 10) / 10;

function buildBody() {
  const g = svg('g', { class: 'neck-body' });
  g.append(svg('line', { x1: 14, y1: 236, x2: 306, y2: 236, class: 'neck-bed' }),
    svg('line', { x1: 92, y1: 236, x2: 262, y2: 66, class: 'neck-bed' }),
    svg('path', { d: 'M96 212 L40 214 L20 226', class: 'neck-leg' }));
  // The trunk, the neck and the head lie along the 45 degree backrest; local x points to the head.
  const lying = svg('g', { transform: `translate(${SA.x} ${SA.y}) rotate(-45)` });
  lying.append(
    svg('rect', { x: 112, y: 22, width: 62, height: 16, rx: 8, class: 'neck-pillow' }),
    svg('rect', { x: -72, y: -5, width: 102, height: 50, rx: 16, class: 'neck-skin' }),
    svg('rect', { x: 20, y: -4, width: 104, height: 23, rx: 9, class: 'neck-skin' }),
    // Head in profile: skull, jaw, nose, eye and ear; the hair sits on the pillow side.
    svg('path', { d: 'M117 -3 C120 -16 150 -20 163 -6 C172 4 170 26 156 32 C140 38 122 30 118 18 Z', class: 'neck-skin' }),
    svg('path', { d: 'M150 -13 L153 -20 L158 -11', class: 'neck-skin' }),
    svg('path', { d: 'M163 -6 C174 4 172 28 156 32 C166 22 166 6 158 -4 Z', class: 'neck-hair' }),
    svg('circle', { cx: 146, cy: -5, r: 1.4, class: 'neck-eye' }),
    svg('path', { d: 'M134 -9 q4 3 0 6', class: 'neck-line' }),
    svg('ellipse', { cx: 143, cy: 12, rx: 4, ry: 6, class: 'neck-ear' }),
    // The arm rests along the trunk; the gown covers the lower chest.
    svg('rect', { x: -66, y: 16, width: 88, height: 34, rx: 14, class: 'neck-gown' }),
    svg('rect', { x: -58, y: 28, width: 74, height: 15, rx: 7.5, class: 'neck-skin' }));
  g.append(lying);
  return g;
}

function buildRuler(T) {
  const g = svg('g', { class: 'neck-ruler' });
  const top = columnPoint(NECK_RULER_MAX).y;
  g.append(svg('line', { x1: RULER_X, y1: SA.y, x2: RULER_X, y2: top }), svg('line', { x1: SA.x, y1: SA.y, x2: RULER_X, y2: SA.y, class: 'neck-zero' }));
  for (let cm = 0; cm <= NECK_RULER_MAX; cm += 2) {
    const y = columnPoint(cm).y, major = cm % 4 === 0;
    g.append(svg('line', { x1: RULER_X, y1: y, x2: RULER_X + (major ? 7 : 4), y2: y }));
    if (major) g.append(svg('text', { x: RULER_X + 10, y: y + 3 }, String(cm)));
  }
  g.append(svg('text', { x: RULER_X + 10, y: top - 8, class: 'neck-unit' }, T.cm));
  return g;
}

/**
 * The animated figure. `set(model)` takes a neckModel or a venousModel;
 * `draw(cycleState, { pressure })` moves the column (pressure in mmHg overrides the curve).
 * @param {HTMLElement} mount
 * @param {{ lang?: 'tr'|'en' }} [options]
 */
export function createNeckFigure(mount, options = {}) {
  let lang = normLang(options.lang), model = venousModel(), still = reducedMotion();
  const root = svg('svg', { viewBox: NECK_VIEWBOX, class: 'neck-figure', role: 'img' });
  const ra = columnPoint(-RA_DEPTH_CM);
  const track = svg('polyline', { class: 'neck-vein-track' });
  const column = svg('polyline', { class: 'neck-vein' });
  const meniscus = svg('circle', { r: 3.2, class: 'neck-meniscus' });
  const level = svg('line', { class: 'neck-level' });
  const mean = svg('line', { class: 'neck-mean' });
  const readout = svg('text', { class: 'neck-readout', 'text-anchor': 'end' });
  const carotid = svg('circle', { cx: CAROTID.x, cy: CAROTID.y, r: 3, class: 'neck-carotid' });
  const labels = svg('g', { class: 'neck-labels' });
  const points = top => `${ra.x},${ra.y} ${SA.x},${SA.y} ${top.x},${top.y}`;
  track.setAttribute('points', points(columnPoint(NECK_RULER_MAX)));
  let ruler = null;

  function renderStatic() {
    const T = NECK_TEXT[lang];
    root.setAttribute('aria-label', T.figure);
    ruler?.remove();
    ruler = buildRuler(T);
    root.insertBefore(ruler, track);
    labels.replaceChildren(
      svg('circle', { cx: ra.x, cy: ra.y, r: 8, class: 'neck-ra' }), svg('text', { x: ra.x, y: ra.y + 3, 'text-anchor': 'middle', class: 'neck-ra-text' }, T.ra),
      svg('circle', { cx: SA.x, cy: SA.y, r: 2.4, class: 'neck-sa' }), svg('text', { x: SA.x - 6, y: SA.y - 6, 'text-anchor': 'end' }, T.sternal),
      svg('text', { x: CAROTID.x + 9, y: CAROTID.y + 12 }, T.carotidWord), svg('text', { x: 112, y: 232, class: 'neck-angle' }, T.angle));
    const y = columnPoint(model.heightCm).y;
    for (const [k, v] of Object.entries({ x1: RULER_X - 5, y1: y, x2: RULER_X + 5, y2: y })) mean.setAttribute(k, v);
    root.classList.toggle('is-raised', model.raised);
    carotid.toggleAttribute('hidden', !model.carotidPressure);
  }

  function draw(cycleState, { pressure } = {}) {
    const u = Number.isFinite(cycleState?.phase) ? ((cycleState.phase % 1) + 1) % 1 : 0;
    const height = still ? model.heightCm : Number.isFinite(pressure) ? heightAboveSternalAngle(pressure) : venousHeightAt(model, u);
    const top = columnPoint(height);
    column.setAttribute('points', points(top));
    for (const [k, v] of Object.entries({ cx: top.x, cy: top.y })) meniscus.setAttribute(k, round1(v));
    for (const [k, v] of Object.entries({ x1: top.x, y1: top.y, x2: RULER_X, y2: top.y })) level.setAttribute(k, round1(v));
    readout.setAttribute('x', RULER_X - 6);
    readout.setAttribute('y', round1(Math.max(14, top.y - 4)));
    readout.textContent = `${height > NECK_RULER_MAX ? `> ${NECK_RULER_MAX}` : fmtNum(round1(height), lang)} ${NECK_TEXT[lang].cm}`;
    if (model.carotidPressure) {
      const { sbp, dbp } = model.vitals, p = still ? dbp : model.carotidPressure(u);
      carotid.setAttribute('r', round1(2.5 + 3.5 * Math.max(0, Math.min(1, (p - dbp) / Math.max(1, sbp - dbp)))));
    }
  }

  root.append(buildBody(), track, column, level, mean, meniscus, carotid, labels, readout);
  mount.append(root);
  renderStatic();
  draw();
  return {
    element: root,
    draw,
    set(next) { if (next && next !== model) { model = next; renderStatic(); } },
    setLanguage(next) { lang = normLang(next); renderStatic(); },
    setReducedMotion(value) { still = Boolean(value); }
  };
}

/**
 * The card under the auscultation tab: the figure and the bedside rows.
 * @param {HTMLElement} mount
 * @param {{ lang?: 'tr'|'en', onOpenJvp?: (scenario: string) => void }} [options]
 */
export function createNeckCard(mount, options = {}) {
  let lang = normLang(options.lang), model = null, shown = {};
  const root = html('section', 'exam-neck');
  const title = html('h4', 'exam-section-title');
  const body = html('div', 'exam-neck-body');
  const figureBox = html('div', 'exam-neck-figure');
  const figure = createNeckFigure(figureBox, { lang });
  const rows = html('dl', 'exam-neck-rows');
  const open = html('button', 'exam-neck-open');
  open.type = 'button';
  open.addEventListener('click', () => options.onOpenJvp?.(model?.jvpScenario || 'normal'));
  const note = html('p', 'exam-neck-note');
  body.append(figureBox, rows);
  root.append(title, body, open, note);
  mount.append(root);

  function render() {
    const T = NECK_TEXT[lang], m = model, n = v => fmtNum(Math.round(v), lang);
    title.textContent = T.title;
    open.textContent = T.open;
    open.hidden = !options.onOpenJvp;
    note.textContent = T.note;
    const entries = [
      [T.jvp, `${T.height(fmtNum(round1(m.heightCm), lang), n(m.meanMmHg))}; ${m.raised ? T.raised : T.notRaised}; ${T.pattern[m.jvpScenario]}`, 'jvp'],
      [T.carotidRow, T.carotid[m.carotid], 'carotid'],
      [T.bp, `${n(m.vitals.sbp)}/${n(m.vitals.dbp)} mmHg (${T.pulsePressure} ${n(m.vitals.pulsePressure)})`, 'bp'],
      [T.rate, `${n(m.vitals.hr)} ${T.perMin}`, 'rate'],
      [T.apexRow, T.apex[m.apex], 'apex'],
      [T.thrillRow, m.thrill ? T.thrillYes : T.thrillNo, 'thrill']
    ];
    rows.replaceChildren(...entries.flatMap(([label, value, key]) => {
      const dd = html('dd', '', value);
      dd.dataset.neck = key;
      return [html('dt', '', label), dd];
    }));
  }

  return {
    element: root,
    /** Show an examination state; redraws the rows only when the state or the language changes. */
    update(st, nextLang = lang) {
      const key = normLang(nextLang);
      if (st === shown.st && key === shown.lang) return;
      shown = { st, lang: key };
      if (key !== lang) { lang = key; figure.setLanguage(lang); }
      model = neckModel(st);
      figure.set(model);
      render();
    },
    draw: cycleState => figure.draw(cycleState),
    getModel: () => model
  };
}
