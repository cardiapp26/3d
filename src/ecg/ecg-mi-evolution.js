// MI time evolution for the ECG simulator. Pure and DOM-free: given a supported STEMI condition and a
// stage, it returns a new condition whose morph shows that stage. The original is never mutated.
// The sampler reads two optional morph fields added here: miT (T wave override) and miQ (Q wave).

export const MI_DEFAULT_STAGE = 'acute';
const SIMULATOR_MODE = 'simulator', TWELVE_LEAD_MODE = '12lead';
const ST_KEYS = Object.freeze(['stV1V4', 'stInf', 'stLat', 'stAvr', 'rvV1']);
const REMOVED_ALWAYS = Object.freeze(['hyperT', 'qAnt']);
const NO_Q_STAGES = Object.freeze(['hyperacute']);

const LEADS = Object.freeze({
  anterior: Object.freeze(['V1', 'V2', 'V3', 'V4']),
  inferior: Object.freeze(['II', 'III', 'aVF']),
  lateral: Object.freeze(['I', 'aVL', 'V5', 'V6'])
});
const TERRITORY_BY_COND = Object.freeze({
  anterior_stemi: LEADS.anterior,
  inferior_stemi: LEADS.inferior,
  rv_mi: LEADS.inferior,
  lateral_stemi: LEADS.lateral
});

const T_HYPERACUTE = Object.freeze({ amp: 0.62, width: 0.052 });
const T_SUBACUTE = Object.freeze({ amp: -0.36, width: 0.045 });
const T_CHRONIC = Object.freeze({ amp: -0.10, width: 0.042 });
const Q_ESTABLISHED = Object.freeze({ depth: 0.55, r: 0.22 });

const STAGE_RULES = Object.freeze({
  hyperacute: Object.freeze({ stScale: 0.35, t: T_HYPERACUTE, q: null, keepRv: true }),
  subacute: Object.freeze({ stScale: 0.40, t: T_SUBACUTE, q: Q_ESTABLISHED, keepRv: false }),
  chronic: Object.freeze({ stScale: 0, t: T_CHRONIC, q: Q_ESTABLISHED, keepRv: false })
});

export const MI_STAGES = Object.freeze([
  Object.freeze({ id: 'hyperacute', tr: 'Hiperakut (dakikalar)', en: 'Hyperacute (minutes)' }),
  Object.freeze({ id: 'acute', tr: 'Akut (saatler)', en: 'Acute (hours)' }),
  Object.freeze({ id: 'subacute', tr: 'Subakut (günler)', en: 'Subacute (days)' }),
  Object.freeze({ id: 'chronic', tr: 'Kronik (haftalar)', en: 'Chronic (weeks)' })
]);

const NOTES = Object.freeze({
  hyperacute: Object.freeze({
    tr: 'Uzun ve geniş T dalgası, hafif J noktası yüksekliği; henüz Q dalgası yok.',
    en: 'Tall, broad T waves and slight J-point elevation; no Q waves yet.'
  }),
  acute: Object.freeze({
    tr: 'En belirgin konveks ST yükselmesi ve resiprokal ST çökmesi; Q dalgaları başlayabilir.',
    en: 'Maximal convex ST elevation with reciprocal depression; Q waves may begin.'
  }),
  subacute: Object.freeze({
    tr: 'ST geri iner, Q dalgası yerleşir, derin simetrik T negatifliği oluşur.',
    en: 'ST falls, Q waves are established, and deep symmetric T inversion appears.'
  }),
  chronic: Object.freeze({
    tr: 'ST bazale döner, Q kalıcıdır, T sığ negatif veya normaldir; haftalar sonra ST yüksekliği sürerse anevrizma düşün.',
    en: 'ST returns to baseline, Q persists, T is shallow inverted or normal; ST elevation persisting for weeks suggests aneurysm.'
  })
});

const GROUP_LABEL = Object.freeze({ tr: 'MI evresi', en: 'MI stage' });
const PEARL_CAVEAT = Object.freeze({
  tr: 'Yukarıdaki metin akut evreyi anlatır. Seçili evre:',
  en: 'The text above describes the acute stage. Selected stage:'
});

const stageModeOk = (mode) => mode === SIMULATOR_MODE || mode === TWELVE_LEAD_MODE;

/** Stage that the trace must show: the chosen one only where the pills are visible, else the default. */
export const miStageFor = ({ mode, blind, stageId }) => (!blind && stageModeOk(mode) ? stageId : MI_DEFAULT_STAGE);

export const miEvolutionSupport = (cond) => Boolean(cond && Object.hasOwn(TERRITORY_BY_COND, cond.id));

const scaleSt = (morph, scale) => Object.fromEntries(
  Object.entries(morph).map(([key, val]) => [key, ST_KEYS.includes(key) ? val * scale : val])
);

const withoutKeys = (morph, keys) => Object.fromEntries(Object.entries(morph).filter(([key]) => !keys.includes(key)));

/**
 * Condition as it looks at the given MI stage.
 * @param {object} cond supported STEMI condition
 * @param {string} stageId hyperacute | acute | subacute | chronic
 * @returns {object} the same reference for acute, unsupported cond or unknown stage; else a new condition
 */
export function applyMiStage(cond, stageId) {
  const rule = STAGE_RULES[stageId];
  if (!rule || !miEvolutionSupport(cond)) return cond;
  const leads = TERRITORY_BY_COND[cond.id];
  const removed = rule.keepRv ? REMOVED_ALWAYS : [...REMOVED_ALWAYS, 'rvMi'];
  const base = withoutKeys(scaleSt(cond.morph || {}, rule.stScale), removed);
  const morph = { ...base, miT: { leads, amp: rule.t.amp, width: rule.t.width } };
  if (rule.q) morph.miQ = { leads, depth: rule.q.depth, r: rule.q.r };
  return { ...cond, morph };
}

/** One short teaching sentence for the stage. */
export function miStageNote(stageId, lang) {
  const note = NOTES[stageId] || NOTES[MI_DEFAULT_STAGE];
  return lang === 'tr' ? note.tr : note.en;
}

const stagePillHtml = (stage, activeId, isTr) => {
  const on = stage.id === activeId;
  return `<button type="button" class="clin-tool-btn ${on ? 'active' : ''}" data-sim-mi-stage="${stage.id}" aria-pressed="${on}">${isTr ? stage.tr : stage.en}</button>`;
};

/**
 * Stage pills for the toolbar. Empty in blind mode, for unsupported conditions and outside simulator/12lead.
 * @returns {string} HTML
 */
export function miStagePillsHtml({ cond, stageId, lang, blind, mode }) {
  if (blind || !stageModeOk(mode) || !miEvolutionSupport(cond)) return '';
  const isTr = lang === 'tr';
  const pills = MI_STAGES.map((stage) => stagePillHtml(stage, stageId, isTr)).join('');
  const label = isTr ? GROUP_LABEL.tr : GROUP_LABEL.en;
  return `<div class="clin-toolbar-group" role="group" aria-label="${label}">${pills}<span class="clin-mi-note">${miStageNote(stageId, lang)}</span></div>`;
}

/**
 * Info-card line for a non-default stage: the pearl text and lead lists describe the acute picture only.
 * @returns {string} HTML, empty for the default stage or an unsupported condition
 */
export function miStagePearlHtml({ cond, stageId, lang }) {
  if (stageId === MI_DEFAULT_STAGE || !miEvolutionSupport(cond)) return '';
  const stage = MI_STAGES.find((item) => item.id === stageId);
  if (!stage) return '';
  const isTr = lang === 'tr';
  const caveat = isTr ? PEARL_CAVEAT.tr : PEARL_CAVEAT.en;
  return `<p class="clin-mi-note">${caveat} <strong>${isTr ? stage.tr : stage.en}</strong>. ${miStageNote(stageId, lang)}</p>`;
}
