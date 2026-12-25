// Parameter record of the physical examination module, in the form of
// jvp-parameters.js. Every weight, threshold and bedside sign the module
// teaches is listed with its validation status. Nothing here is measured
// patient data and nothing is clinically validated: a value is either a chosen
// teaching value or a claim that waits for expert review against a source.

export const EXAM_PARAMETER_VERSION = 'exam-params-2026-12-25';

export const EXAM_STATUS = Object.freeze({
  teaching: 'synthetic-teaching',
  review: 'synthetic-expert-review-pending'
});

export const EXAM_DATA_LABEL = Object.freeze({
  tr: 'Sentetik öğretim verisi: hasta kaydı değil, klinik olarak doğrulanmadı. Sesler sentezdir.',
  en: 'Synthetic teaching data: not patient data, not clinically validated. The sounds are synthesized.'
});

const record = (id, status, value, en, tr) => Object.freeze({ id, status, value, note: Object.freeze({ en, tr }) });
const { teaching, review } = EXAM_STATUS;

export const EXAM_PARAMETERS = Object.freeze([
  record('exam-maneuver-weights', teaching, 'exam-physiology.js', 'Determinant weights of each maneuver; the directions are tested against Lembo 1988 Table 1, the magnitudes are chosen.', 'Her manevranın belirleyici ağırlıkları; yönler Lembo 1988 Tablo 1 ile sınanır, büyüklükler seçilmiştir.'),
  record('exam-audibility-gains', review, 'exam-audibility.js', 'Site and chest piece gains for murmurs and heart sounds.', 'Üfürüm ve kalp sesleri için odak ve steteskop başlığı kazançları.'),
  record('exam-s2-split', review, '0 to 46 ms at 72/min', 'S2 split durations (normal, wide, fixed).', 'S2 ayrılma süreleri (normal, geniş, sabit).'),
  record('exam-pulse-coefficients', review, 'exam-pulse.js', 'Heart rate and blood pressure change per unit of each determinant.', 'Her belirleyicinin birimi başına kalp hızı ve kan basıncı değişimi.'),
  record('exam-jvp-raised', teaching, '> 3 cm above the sternal angle', 'Bedside threshold for a raised venous pressure at 45 degrees.', '45 derecede yükselmiş venöz basınç için yatak başı eşiği.'),
  record('exam-thrill-grade', teaching, 'Levine grade >= 4', 'A thrill belongs to the definition of grade 4 and above.', 'Tril, derece 4 ve üstünün tanımına aittir.'),
  record('exam-apex', review, 'exam-neck-card.js', 'Apex beat character by lesion.', 'Lezyona göre apeks vurusu niteliği.'),
  record('exam-hill', review, '10 + 0.5 x (pulse pressure - 40) mmHg; sign above 20', 'Popliteal minus brachial systolic pressure derived from the pulse pressure of the model; the formula and the threshold are chosen. The sign is disputed.', 'Popliteal ile brakiyal sistolik basınç farkı modelin nabız basıncından türetilir; formül ve eşik seçilmiştir. Bulgu tartışmalıdır.'),
  record('exam-paradoxus', review, 'fall > 10 mmHg; example 20 % of systolic', 'Inspiratory fall of systolic pressure; the threshold is the usual definition, the size of the example is chosen.', 'Sistolik basıncın inspiryumda düşüşü; eşik alışılmış tanımdır, örneğin büyüklüğü seçilmiştir.'),
  record('exam-ar-eponyms', review, 'list', 'Peripheral signs of chronic severe aortic regurgitation (Corrigan, Quincke, de Musset, Traube, Duroziez, Mayne). Their sensitivity is low and several are disputed.', 'Kronik ciddi aort yetersizliğinin periferik bulguları (Corrigan, Quincke, de Musset, Traube, Duroziez, Mayne). Duyarlılıkları düşüktür ve bir bölümü tartışmalıdır.'),
  record('exam-as-signs', review, 'list', 'Aortic stenosis: slow rising small pulse, carotid shudder, sustained apex.', 'Aort darlığı: yavaş yükselen zayıf nabız, karotis titreşimi, uzamış apeks vurusu.'),
  record('exam-ms-signs', review, 'list', 'Mitral stenosis: malar flush, tapping apex.', 'Mitral darlığı: malar kızarıklık, vurucu apeks.'),
  record('exam-hocm-signs', review, 'list', 'HOCM: brisk bifid pulse, sustained or double apical impulse.', 'HOKM: hızlı yükselen çift tepeli nabız, uzamış veya çift apeks vurusu.'),
  record('exam-right-heart-signs', review, 'list', 'Right heart failure and volume load: raised venous pressure, cv waves, pulsatile liver, hepatomegaly, ascites, edema, parasternal heave.', 'Sağ kalp yetersizliği ve hacim yükü: yükselmiş venöz basınç, cv dalgaları, pulsatil karaciğer, hepatomegali, asit, ödem, parasternal kaldırma.'),
  record('exam-pericardial-signs', review, 'list', 'Pericardial disease: Kussmaul sign, Friedreich sign, pulsus paradoxus, muffled sounds, knock, rub.', 'Perikard hastalığı: Kussmaul bulgusu, Friedreich bulgusu, pulsus paradoksus, derinden gelen sesler, knock, frotman.'),
  record('exam-low-output', review, 'list', 'Cool hands as a sign of low output in acute lesions and tamponade.', 'Akut lezyonlarda ve tamponadda düşük debinin bulgusu olarak soğuk eller.'),
  record('exam-asd', review, 'exam-findings.js', 'Atrial septal defect: fixed split, flow murmur, tricuspid flow rumble.', 'Atriyal septal defekt: sabit ayrılma, akım üfürümü, triküspit akım rulmanı.'),
  record('exam-pericarditis', review, 'exam-findings.js', 'Acute pericarditis: three component rub, louder leaning forward.', 'Akut perikardit: üç bileşenli frotman, öne eğilince artar.'),
  record('exam-tamponade', review, 'exam-findings.js', 'Tamponade: Beck triad, pulsus paradoxus, blunted y descent.', 'Tamponad: Beck triadı, pulsus paradoksus, silik y inişi.'),
  record('exam-constriction', review, 'exam-findings.js', 'Constriction: pericardial knock, Kussmaul sign, deep y descent.', 'Konstriksiyon: perikardiyal knock, Kussmaul bulgusu, derin y inişi.')
]);

const BY_ID = new Map(EXAM_PARAMETERS.map(p => [p.id, p]));

/** The record of a parameter or source key, or null. */
export function parameterById(id) {
  return BY_ID.get(id) || null;
}
