// Bedside stations of the physical examination, head to feet, and the signs to
// look for at each. For a lesion every sign of a station is either present or
// absent ("look for it; it is not here"), so the learner also sees what to
// rule out. Signs that the models already decide are derived from the
// examination state (exam-state.js): the venous signs from the JVP curve, the
// pulse signs from the carotid character, the thrill from the murmur grade.
// Numeric examples are computed from the model blood pressure, never typed.
// Pure, no DOM access. Every sign points at a record in exam-parameters.js.

import { FINDINGS } from './exam-findings.js';
import { SCENARIOS } from './hemo-scenarios.js';
import { heightAboveSternalAngle, jvpCurve } from './jvp-physiology.js';
import { jvpScenarioOf } from './exam-strip-model.js';

const RAISED_ABOVE_CM = 3;
const THRILL_GRADE = 4;
const HILL = Object.freeze({ base: 10, perPulsePressure: 0.5, normalPulsePressure: 40, sign: 20 });
const PARADOXUS = Object.freeze({ normalFall: 5, fraction: 0.2, sign: 10 });

const text = (en, tr) => Object.freeze({ en, tr });
export const STATIONS = Object.freeze({
  head: { label: text('Head and face', 'Baş ve yüz') },
  neck: { label: text('Neck', 'Boyun') },
  hands: { label: text('Hands and arms', 'Eller ve kollar') },
  chest: { label: text('Chest', 'Göğüs') },
  abdomen: { label: text('Abdomen', 'Karın') },
  groin: { label: text('Groin', 'Kasık') },
  legs: { label: text('Legs', 'Bacaklar') }
});
export const STATION_IDS = Object.freeze(Object.keys(STATIONS));

const sign = (station, source, label, how) => Object.freeze({ station, source, label, how });
export const SIGNS = Object.freeze({
  malar_flush: sign('head', 'exam-ms-signs', text('Malar flush', 'Malar kızarıklık'), text('Dusky pink cheeks of long-standing mitral stenosis with low output.', 'Uzun süreli mitral darlığında, düşük debiyle birlikte yanaklarda morumsu pembelik.')),
  de_musset: sign('head', 'exam-ar-eponyms', text('Head nodding (de Musset)', 'Baş sallanması (de Musset)'), text('The head nods with each beat when the pulse pressure is very wide.', 'Nabız basıncı çok genişse baş her atımda sallanır.')),
  jvp_raised: sign('neck', 'exam-right-heart-signs', text('Raised venous pressure', 'Yükselmiş venöz basınç'), text('At 45 degrees the top of the venous column is more than 3 cm above the sternal angle.', '45 derecede venöz sütunun tepesi sternal açının 3 cm\'den fazla üstündedir.')),
  kussmaul: sign('neck', 'exam-pericardial-signs', text('Kussmaul sign', 'Kussmaul bulgusu'), text('The venous pressure rises in inspiration instead of falling.', 'Venöz basınç inspiryumda düşmek yerine yükselir.')),
  cv_waves: sign('neck', 'exam-right-heart-signs', text('Large cv waves', 'Büyük cv dalgaları'), text('A systolic venous wave from tricuspid regurgitation; the earlobe may move.', 'Triküspit yetersizliğinin sistolik venöz dalgası; kulak memesi oynayabilir.')),
  friedreich: sign('neck', 'exam-pericardial-signs', text('Rapid y descent (Friedreich)', 'Hızlı y inişi (Friedreich)'), text('A sudden diastolic collapse of the neck veins.', 'Boyun venlerinin diyastolde ani çöküşü.')),
  corrigan: sign('neck', 'exam-ar-eponyms', text('Visible carotid pulsation (Corrigan)', 'Görünür karotis pulsasyonu (Corrigan)'), text('A bounding carotid pulse that rises and collapses quickly.', 'Hızla yükselip çöken, sıçrayıcı karotis nabzı.')),
  carotid_shudder: sign('neck', 'exam-as-signs', text('Carotid shudder', 'Karotis titreşimi'), text('A palpable thrill on the slow carotid upstroke.', 'Yavaş yükselen karotis nabzı üzerinde ele gelen titreşim.')),
  water_hammer: sign('hands', 'exam-ar-eponyms', text('Collapsing pulse (water hammer)', 'Çöken nabız (su çekici)'), text('The radial pulse slaps the palm when the arm is raised.', 'Kol kaldırıldığında radiyal nabız avuca çarpar.')),
  quincke: sign('hands', 'exam-ar-eponyms', text('Nail bed pulsation (Quincke)', 'Tırnak yatağı pulsasyonu (Quincke)'), text('The nail bed flushes and blanches with each beat under light pressure.', 'Hafif bası altında tırnak yatağı her atımda kızarır ve solar.')),
  mayne: sign('hands', 'exam-ar-eponyms', text('Fall of diastolic pressure on arm raising (Mayne)', 'Kol kaldırınca diyastolik basınç düşüşü (Mayne)'), text('The diastolic pressure falls by more than 15 mmHg when the arm is raised.', 'Kol kaldırılınca diyastolik basınç 15 mmHg\'den fazla düşer.')),
  pulsus_parvus: sign('hands', 'exam-as-signs', text('Small, slow rising pulse', 'Zayıf, yavaş yükselen nabız'), text('Pulsus parvus et tardus: low volume and a late peak.', 'Pulsus parvus et tardus: düşük hacim ve geç tepe.')),
  pulsus_bisferiens: sign('hands', 'exam-hocm-signs', text('Double peaked pulse', 'Çift tepeli nabız'), text('A brisk upstroke, a mid-systolic dip and a second wave.', 'Hızlı yükseliş, orta sistolik çökme ve ikinci dalga.')),
  pulsus_paradoxus: sign('hands', 'exam-paradoxus', text('Pulsus paradoxus', 'Pulsus paradoksus'), text('The systolic pressure falls by more than 10 mmHg in inspiration; measure it with the cuff.', 'Sistolik basınç inspiryumda 10 mmHg\'den fazla düşer; manşonla ölçülür.')),
  cool_hands: sign('hands', 'exam-low-output', text('Cool hands', 'Soğuk eller'), text('Cool, pale hands of a low cardiac output.', 'Düşük kalp debisinin soğuk, soluk elleri.')),
  thrill: sign('chest', 'exam-thrill-grade', text('Thrill', 'Tril'), text('A murmur that is felt with the palm (grade 4 or louder).', 'Avuçla hissedilen üfürüm (derece 4 veya üstü).')),
  sustained_apex: sign('chest', 'exam-apex', text('Sustained apex beat', 'Uzamış apeks vurusu'), text('The apex is in place and lifts the finger through systole (pressure load).', 'Apeks yerindedir ve parmağı sistol boyunca kaldırır (basınç yükü).')),
  displaced_apex: sign('chest', 'exam-apex', text('Displaced apex beat', 'Yer değiştirmiş apeks vurusu'), text('The apex moves down and out and is hyperdynamic (volume load).', 'Apeks aşağı ve dışa kayar, hiperdinamiktir (hacim yükü).')),
  tapping_apex: sign('chest', 'exam-ms-signs', text('Tapping apex beat', 'Vurucu apeks'), text('A palpable loud S1 at an apex that is not displaced.', 'Yer değiştirmemiş apekste ele gelen sert S1.')),
  rv_heave: sign('chest', 'exam-right-heart-signs', text('Parasternal heave', 'Parasternal kaldırma'), text('The heel of the hand is lifted at the left sternal border (right ventricle).', 'Sol sternal kenarda el ayası kalkar (sağ ventrikül).')),
  muffled_sounds: sign('chest', 'exam-pericardial-signs', text('Distant heart sounds', 'Derinden gelen kalp sesleri'), text('Quiet S1 and S2 through a large effusion.', 'Büyük efüzyonun ardından hafif duyulan S1 ve S2.')),
  rub: sign('chest', 'exam-pericardial-signs', text('Pericardial friction rub', 'Perikardiyal frotman'), text('A scratchy sound with up to three components, best leaning forward.', 'Üç bileşeni olabilen kazıyıcı ses; öne eğilince en iyi duyulur.')),
  knock: sign('chest', 'exam-pericardial-signs', text('Pericardial knock', 'Perikardiyal knock'), text('A sharp early diastolic sound, earlier than an S3.', 'S3\'ten erken gelen keskin bir erken diyastolik ses.')),
  hepatomegaly: sign('abdomen', 'exam-right-heart-signs', text('Enlarged, tender liver', 'Büyümüş, hassas karaciğer'), text('Congestion of the liver from a high venous pressure.', 'Yüksek venöz basınca bağlı karaciğer konjesyonu.')),
  pulsatile_liver: sign('abdomen', 'exam-right-heart-signs', text('Pulsatile liver', 'Pulsatil karaciğer'), text('The liver expands in systole with severe tricuspid regurgitation.', 'Ciddi triküspit yetersizliğinde karaciğer sistolde genişler.')),
  ascites: sign('abdomen', 'exam-right-heart-signs', text('Ascites', 'Asit'), text('Shifting dullness; in constriction it is often out of proportion to the edema.', 'Yer değiştiren matite; konstriksiyonda çoğu kez ödemle orantısızdır.')),
  traube: sign('groin', 'exam-ar-eponyms', text('Pistol shot sounds (Traube)', 'Tabanca sesi (Traube)'), text('Sharp systolic and diastolic sounds over the femoral artery.', 'Femoral arter üzerinde keskin sistolik ve diyastolik sesler.')),
  duroziez: sign('groin', 'exam-ar-eponyms', text('To and fro femoral murmur (Duroziez)', 'Femoral gidiş geliş üfürümü (Duroziez)'), text('A systolic and a diastolic murmur when the femoral artery is lightly compressed.', 'Femoral artere hafif basılınca sistolik ve diyastolik üfürüm.')),
  hill: sign('groin', 'exam-hill', text('Hill sign', 'Hill bulgusu'), text('The popliteal systolic pressure exceeds the brachial by more than 20 mmHg.', 'Popliteal sistolik basınç brakiyal basıncı 20 mmHg\'den fazla aşar.')),
  edema: sign('legs', 'exam-right-heart-signs', text('Pitting edema', 'Gode bırakan ödem'), text('Press over the tibia for a few seconds; the pit stays.', 'Tibia üzerine birkaç saniye basılır; çukur kalır.'))
});

// Signs that are a fixed part of the textbook picture of a lesion.
const LESION_SIGNS = Object.freeze({
  aortic_regurgitation: ['de_musset', 'corrigan', 'quincke', 'mayne', 'displaced_apex', 'traube', 'duroziez'],
  acute_aortic_regurgitation: ['cool_hands'],
  mitral_stenosis: ['malar_flush', 'tapping_apex'],
  aortic_stenosis: ['carotid_shudder', 'sustained_apex'],
  hocm: ['sustained_apex'],
  mitral_regurgitation: ['displaced_apex'],
  acute_mitral_regurgitation: ['cool_hands'],
  tricuspid_regurgitation: ['rv_heave', 'hepatomegaly', 'pulsatile_liver', 'edema'],
  pulmonic_stenosis: ['rv_heave'],
  asd: ['rv_heave'],
  tamponade_exam: ['cool_hands'],
  constriction_exam: ['hepatomegaly', 'ascites', 'edema']
});

/** Popliteal and brachial systolic pressure (mmHg) for the Hill sign, from the model pulse pressure. */
export function hillExample(st) {
  const brachial = Math.round(st.vitals.sbp);
  const difference = Math.round(HILL.base + HILL.perPulsePressure * Math.max(0, st.vitals.pulsePressure - HILL.normalPulsePressure));
  return { brachial, popliteal: brachial + difference, difference };
}

/** Systolic pressure (mmHg) in expiration and inspiration, from the model pressure and the catheterization flags. */
export function paradoxusExample(st) {
  const expiration = Math.round(st.vitals.sbp);
  const paradoxus = (SCENARIOS[st.links.hemoScenario]?.flags || []).includes('pulsus_paradoxus');
  const fall = paradoxus ? Math.round(PARADOXUS.fraction * expiration) : PARADOXUS.normalFall;
  return { expiration, inspiration: expiration - fall, fall };
}

// Signs the models decide; each returns true when the state shows the sign.
const DERIVED = Object.freeze({
  jvp_raised: (st, venous) => heightAboveSternalAngle(venous.mean) > RAISED_ABOVE_CM,
  kussmaul: (st, venous) => venous.kussmaul,
  cv_waves: (st, venous) => venous.id === 'tr',
  friedreich: (st, venous) => venous.id === 'constriction',
  pulsus_parvus: st => st.carotid.character === 'parvus_tardus',
  pulsus_bisferiens: st => st.carotid.character === 'spike_and_dome',
  water_hammer: st => st.carotid.character === 'wide_pulse_pressure',
  pulsus_paradoxus: st => paradoxusExample(st).fall > PARADOXUS.sign,
  hill: st => hillExample(st).difference > HILL.sign,
  thrill: st => st.murmur.grade >= THRILL_GRADE,
  muffled_sounds: st => FINDINGS[st.input.lesionId].sounds.includes('muffled'),
  rub: st => FINDINGS[st.input.lesionId].shape === 'rub',
  knock: st => FINDINGS[st.input.lesionId].sounds.includes('knock')
});
const EXAMPLES = Object.freeze({ hill: hillExample, pulsus_paradoxus: paradoxusExample });

/**
 * Signs of one station for an examination state.
 * @returns {{ present: object[], absent: object[] }} frozen; each item is { id, station, source, label, how, example? }
 */
export function stationFindings(st, stationId) {
  if (!Object.hasOwn(STATIONS, stationId)) throw new RangeError(`Unknown station: ${stationId}`);
  const venous = jvpCurve(jvpScenarioOf(st));
  const fixed = LESION_SIGNS[st.input.lesionId] || [];
  const present = [], absent = [];
  for (const [id, entry] of Object.entries(SIGNS)) {
    if (entry.station !== stationId) continue;
    const item = Object.freeze({ id, ...entry, ...(EXAMPLES[id] ? { example: EXAMPLES[id](st) } : {}) });
    const shown = DERIVED[id] ? DERIVED[id](st, venous) : fixed.includes(id);
    (shown ? present : absent).push(item);
  }
  return Object.freeze({ present: Object.freeze(present), absent: Object.freeze(absent) });
}
