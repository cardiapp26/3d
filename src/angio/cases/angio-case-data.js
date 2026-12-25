// Hidden-lesion case catalog for the coronary angiography studio (/angio/?case=ca-001).
// Plain data, no DOM: Node tests and other pages import it.
//
// Segment numbers are the AHA numbers already stored as `ahaSegment` on CORONARY_VESSEL_TREES
// in ../angio-data.js (1-4 RCA, 5 left main, 6-10 LAD and diagonals, 11-14 circumflex and
// marginals). 16 (RCA posterolateral branch) and 17 (ramus intermedius) are the extension
// numbers the project already uses. CASE_SEGMENTS keeps that mapping explicit.
//
// All case lesions are designed teaching values (position, percent, best view), not patient data.

import { CLINICAL_LESIONS } from '../angio-data.js';

/** Stenosis grade buckets offered in the findings form (percent diameter stenosis). */
export const GRADE_BUCKETS = Object.freeze([25, 50, 75, 90, 99, 100]);

/** Percent stenosis at or above which a lesion counts as significant (designed teaching threshold). */
export const SIGNIFICANT_PCT = 70;

/** Systems a case can use; each case is examined in both native systems. */
export const CASE_SYSTEMS = Object.freeze(['left', 'right']);

export const DIFFICULTIES = Object.freeze(['beginner', 'intermediate', 'advanced']);

/** Segments the learner can report: AHA number to existing vessel id. */
export const CASE_SEGMENTS = Object.freeze([
  { aha: 1, vesselId: 'pRCA', system: 'right', nameTr: 'Proksimal RCA', nameEn: 'Proximal RCA' },
  { aha: 2, vesselId: 'mRCA', system: 'right', nameTr: 'Orta RCA', nameEn: 'Mid RCA' },
  { aha: 3, vesselId: 'dRCA', system: 'right', nameTr: 'Distal RCA', nameEn: 'Distal RCA' },
  { aha: 4, vesselId: 'PDA', system: 'right', nameTr: 'Posterior desendan arter (PDA)', nameEn: 'Posterior descending artery (PDA)' },
  { aha: 16, vesselId: 'PLB', system: 'right', nameTr: 'Posterolateral dal (RCA)', nameEn: 'Posterolateral branch (RCA)' },
  { aha: 5, vesselId: 'LMCA', system: 'left', nameTr: 'Sol ana koroner', nameEn: 'Left main' },
  { aha: 6, vesselId: 'pLAD', system: 'left', nameTr: 'Proksimal LAD', nameEn: 'Proximal LAD' },
  { aha: 7, vesselId: 'mLAD', system: 'left', nameTr: 'Orta LAD', nameEn: 'Mid LAD' },
  { aha: 8, vesselId: 'dLAD', system: 'left', nameTr: 'Distal LAD', nameEn: 'Distal LAD' },
  { aha: 9, vesselId: 'D1', system: 'left', nameTr: 'Birinci diagonal (D1)', nameEn: 'First diagonal (D1)' },
  { aha: 10, vesselId: 'D2', system: 'left', nameTr: 'İkinci diagonal (D2)', nameEn: 'Second diagonal (D2)' },
  { aha: 11, vesselId: 'pLCx', system: 'left', nameTr: 'Proksimal sirkumfleks', nameEn: 'Proximal circumflex' },
  { aha: 12, vesselId: 'OM1', system: 'left', nameTr: 'Birinci obtüz marjinal (OM1)', nameEn: 'First obtuse marginal (OM1)' },
  { aha: 13, vesselId: 'dLCx', system: 'left', nameTr: 'Distal sirkumfleks', nameEn: 'Distal circumflex' },
  { aha: 14, vesselId: 'OM2', system: 'left', nameTr: 'İkinci obtüz marjinal (OM2)', nameEn: 'Second obtuse marginal (OM2)' },
  { aha: 17, vesselId: 'RI', system: 'left', nameTr: 'Ramus intermedius', nameEn: 'Ramus intermedius' }
].map(Object.freeze));

// Case-only lesions, same shape as CLINICAL_LESIONS. avoidViewId is null where the project's
// views give no clear "worst" projection for that segment. Designed teaching values.
const CASE_ONLY_LESIONS = [
  {
    id: 'case_mlad_mild', system: 'left', vesselId: 'mLAD', pct: 30, posFraction: 0.5,
    bestViewId: 'rao-cranial', avoidViewId: 'lao-caudal',
    nameTr: 'Orta LAD hafif lümen düzensizliği (%30)', nameEn: 'Mild mid LAD luminal irregularity (30%)',
    descTr: 'Hemodinamik olarak anlamlı olmayan hafif daralma. Kranial projeksiyonda LAD uzar ve hafif daralma diğer segmentlerle karşılaştırılabilir; kaudal LAO görünümünde LAD kısalır.',
    descEn: 'Mild, non-significant narrowing. Cranial views elongate the LAD so the mild narrowing can be compared with neighbouring segments; LAO caudal foreshortens the LAD.'
  },
  {
    id: 'case_d1_75', system: 'left', vesselId: 'D1', pct: 75, posFraction: 0.3,
    bestViewId: 'lao-cranial', avoidViewId: 'lao-caudal',
    nameTr: 'Birinci diagonal proksimal darlığı (%75)', nameEn: 'Proximal first diagonal stenosis (75%)',
    descTr: 'D1 proksimalinde ciddi darlık. LAO kranial diagonali LAD gövdesinden sağa doğru ayırır ve uzatır; LAO kaudalde D1 kısalır.',
    descEn: 'Severe proximal D1 stenosis. LAO cranial separates the diagonal to the right of the LAD trunk and elongates it; LAO caudal foreshortens D1.'
  },
  {
    id: 'case_om1_90', system: 'left', vesselId: 'OM1', pct: 90, posFraction: 0.35,
    bestViewId: 'rao-caudal', avoidViewId: 'ap-cranial',
    nameTr: 'Birinci obtüz marjinal darlığı (%90)', nameEn: 'First obtuse marginal stenosis (90%)',
    descTr: 'OM1 proksimal-orta kesiminde ciddi darlık. RAO kaudal sirkumfleks ve marjinalleri uzatır; kranial görünümlerde marjinaller kısalır ve üst üste biner.',
    descEn: 'Severe stenosis in the proximal to mid OM1. RAO caudal elongates the circumflex and marginals; cranial views foreshorten and overlap them.'
  },
  {
    id: 'case_dlcx_75', system: 'left', vesselId: 'dLCx', pct: 75, posFraction: 0.4,
    bestViewId: 'rao-caudal', avoidViewId: 'ap-cranial',
    nameTr: 'Distal sirkumfleks darlığı (%75)', nameEn: 'Distal circumflex stenosis (75%)',
    descTr: 'AV oluktaki distal sirkumflekste ciddi darlık. RAO kaudal en iyi profili verir; AP kranialde distal LCx belirgin kısalır.',
    descEn: 'Severe stenosis of the distal circumflex in the AV groove. RAO caudal gives the best profile; AP cranial strongly foreshortens the distal LCx.'
  },
  {
    id: 'case_om2_99', system: 'left', vesselId: 'OM2', pct: 99, posFraction: 0.3,
    bestViewId: 'rao-caudal', avoidViewId: 'ap-cranial',
    nameTr: 'İkinci obtüz marjinal subtotal darlığı (%99)', nameEn: 'Subtotal second obtuse marginal stenosis (99%)',
    descTr: 'OM2 proksimalinde subtotal darlık; distal dal ince bir lümenle dolar. RAO kaudalde net seçilir.',
    descEn: 'Subtotal proximal OM2 stenosis; the distal branch fills through a thread-like lumen. Seen clearly in RAO caudal.'
  },
  {
    id: 'case_ri_80', system: 'left', vesselId: 'RI', pct: 80, posFraction: 0.25,
    bestViewId: 'rao-caudal', avoidViewId: 'lao-caudal',
    nameTr: 'Ramus intermedius proksimal darlığı (%80)', nameEn: 'Proximal ramus intermedius stenosis (80%)',
    descTr: 'LMCA trifurkasyonundan çıkan ramus intermediusta ciddi darlık. RAO kaudal ramusu LAD ile LCx arasında uzatır; bu modelde LAO kaudalde ramus dedektöre doğru uzanır ve kısalır.',
    descEn: 'Severe stenosis of a ramus intermedius arising from an LMCA trifurcation. RAO caudal elongates the ramus between the LAD and the circumflex; in this model LAO caudal points the ramus towards the detector and foreshortens it.'
  },
  {
    id: 'case_dlad_cto', system: 'left', vesselId: 'dLAD', pct: 100, posFraction: 0.35,
    bestViewId: 'left-lateral', avoidViewId: null,
    nameTr: 'Distal LAD total oklüzyonu (%100)', nameEn: 'Distal LAD total occlusion (100%)',
    descTr: 'Distal LAD kontrastla dolmuyor: oklüzyon noktasında ani kesilme. Bu şematik görüntüde kollateral dolum çizilmez.',
    descEn: 'The distal LAD does not fill with contrast: abrupt cut-off at the occlusion. This schematic image does not draw collateral filling.'
  },
  {
    id: 'case_prca_80', system: 'right', vesselId: 'pRCA', pct: 80, posFraction: 0.55,
    bestViewId: 'rca-lao', avoidViewId: null,
    nameTr: 'Proksimal RCA darlığı (%80)', nameEn: 'Proximal RCA stenosis (80%)',
    descTr: 'Proksimal RCA’da ciddi darlık. LAO görünümü RCA’nın "C" seyrini açar ve proksimal segmenti gösterir.',
    descEn: 'Severe proximal RCA stenosis. The LAO view opens the "C" course of the RCA and shows the proximal segment.'
  },
  {
    id: 'case_prca_mild', system: 'right', vesselId: 'pRCA', pct: 25, posFraction: 0.5,
    bestViewId: 'rca-lao', avoidViewId: null,
    nameTr: 'Proksimal RCA hafif plak (%25)', nameEn: 'Mild proximal RCA plaque (25%)',
    descTr: 'Anlamlı olmayan hafif daralma; tedavi kararı gerektiren lezyon değildir.',
    descEn: 'Mild, non-significant narrowing; not a lesion that by itself calls for revascularisation.'
  },
  {
    id: 'case_pda_90', system: 'right', vesselId: 'PDA', pct: 90, posFraction: 0.3,
    bestViewId: 'rca-lao-cranial', avoidViewId: null,
    nameTr: 'PDA proksimal darlığı (%90)', nameEn: 'Proximal PDA stenosis (90%)',
    descTr: 'Crux sonrası PDA’da ciddi darlık. LAO kranial crux bölgesini ve PDA/PLB ayrımını açar.',
    descEn: 'Severe PDA stenosis just beyond the crux. LAO cranial opens the crux and the PDA / PLB split.'
  },
  {
    id: 'case_plb_75', system: 'right', vesselId: 'PLB', pct: 75, posFraction: 0.35,
    bestViewId: 'rca-lao-cranial', avoidViewId: null,
    nameTr: 'Posterolateral dal darlığı (%75)', nameEn: 'Posterolateral branch stenosis (75%)',
    descTr: 'RCA’nın posterolateral dalında ciddi darlık. LAO kranial crux sonrası dalları birbirinden ayırır.',
    descEn: 'Severe stenosis of the RCA posterolateral branch. LAO cranial separates the branches beyond the crux.'
  }
];

const freezeLesion = lesion => Object.freeze({ ...lesion, significant: lesion.pct >= SIGNIFICANT_PCT });

/** Every lesion a case can reference: the studio catalog (without 'none') plus case-only lesions. */
export const CASE_LESION_CATALOG = Object.freeze(
  [...CLINICAL_LESIONS.filter(l => l.id !== 'none'), ...CASE_ONLY_LESIONS].map(freezeLesion)
);

const c = (id, difficulty, lesionIds) => Object.freeze({ id, difficulty, lesionIds: Object.freeze(lesionIds) });

/** Cases: id, difficulty and lesion ids (empty list means a normal angiogram). */
export const ANGIO_CASES = Object.freeze([
  c('ca-001', 'beginner', ['lad_proximal']),
  c('ca-002', 'beginner', ['rca_mid_eccentric']),
  c('ca-003', 'beginner', []),
  c('ca-004', 'beginner', ['lcx_ostial']),
  c('ca-005', 'intermediate', ['case_om1_90']),
  c('ca-006', 'intermediate', ['case_mlad_mild']),
  c('ca-007', 'intermediate', ['rca_crux_bifurcation']),
  c('ca-008', 'intermediate', ['case_d1_75', 'case_prca_80']),
  c('ca-009', 'intermediate', ['case_dlad_cto']),
  c('ca-010', 'advanced', ['lm_bifurcation', 'case_pda_90']),
  c('ca-011', 'advanced', ['lad_diagonal_medina', 'case_om1_90', 'rca_mid_eccentric']),
  c('ca-012', 'advanced', ['case_ri_80', 'case_dlcx_75']),
  c('ca-013', 'advanced', ['case_plb_75', 'case_om2_99']),
  c('ca-014', 'advanced', ['case_prca_mild']),
  c('ca-015', 'advanced', ['lad_proximal', 'case_dlad_cto'])
]);

/** Public summary for links from other pages: id and difficulty only, never the lesion. */
export const ANGIO_CASE_SUMMARIES = Object.freeze(
  ANGIO_CASES.map(({ id, difficulty }) => Object.freeze({ id, difficulty }))
);

/**
 * @param {string} id case id such as 'ca-003'
 * @returns {object|null} the case, or null when the id is unknown
 */
export function getCaseById(id) {
  return ANGIO_CASES.find(item => item.id === id) || null;
}

/**
 * @param {string} id lesion id from CASE_LESION_CATALOG
 * @returns {object|null}
 */
export function getCaseLesion(id) {
  return CASE_LESION_CATALOG.find(l => l.id === id) || null;
}

/**
 * Full lesion records of a case, in case order.
 * @param {{ lesionIds: string[] }} caseDef
 * @returns {object[]}
 */
export function resolveCaseLesions(caseDef) {
  return (caseDef?.lesionIds || []).map(getCaseLesion).filter(Boolean);
}

/**
 * @param {string} vesselId
 * @returns {object|null} the CASE_SEGMENTS entry for a vessel
 */
export function segmentOfVessel(vesselId) {
  return CASE_SEGMENTS.find(s => s.vesselId === vesselId) || null;
}

/**
 * Picks a case id at random, preferring a different case from the current one.
 * @param {() => number} [random] returns [0, 1)
 * @param {string|null} [excludeId]
 * @returns {string}
 */
export function pickRandomCaseId(random = Math.random, excludeId = null) {
  const pool = ANGIO_CASES.filter(item => item.id !== excludeId);
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[index].id;
}
