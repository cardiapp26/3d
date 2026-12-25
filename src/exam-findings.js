import { lvotGradient, physiologyOf } from './exam-physiology.js';
import { mvpClickPhase } from './exam-phono.js';

// Kept for existing importers; new code imports these from exam-phono.js. The
// two modules import each other, so neither may use the other while loading.
export { heartSoundEvents, murmurEnvelope, mvpClickPhase } from './exam-phono.js';

// Auscultation findings for the physical examination module. Each finding is
// one table entry: where it is heard, its timing and shape on the cardiac
// clock (physiologic phase u, the same clock as the ECG, Wiggers and 3D
// motion), its Levine grade at rest, and how strongly its intensity depends on
// each determinant in exam-physiology.js. `expected` is the textbook response
// table the model is tested against; `lembo` holds bedside accuracy from
// Lembo et al., N Engl J Med 1988;318:1572-8 (50 patients with systolic
// murmurs), where the study reports it.

const RESPONSE_THRESHOLD = 0.12;   // |score| below this reads as unchanged

export const AUSCULTATION_AREAS = Object.freeze({
  aortic: { label: { en: 'Aortic area (2nd right intercostal space)', tr: 'Aort odağı (sağ 2. interkostal aralık)' }, short: 'A' },
  pulmonic: { label: { en: 'Pulmonic area (2nd left intercostal space)', tr: 'Pulmoner odak (sol 2. interkostal aralık)' }, short: 'P' },
  erb: { label: { en: "Erb's point (3rd left intercostal space)", tr: 'Erb noktası (sol 3. interkostal aralık)' }, short: 'E' },
  tricuspid: { label: { en: 'Tricuspid area (lower left sternal border)', tr: 'Triküspit odağı (sol alt sternal kenar)' }, short: 'T' },
  mitral: { label: { en: 'Mitral area (apex, 5th intercostal space, midclavicular line)', tr: 'Mitral odak (apeks, 5. interkostal aralık, midklaviküler hat)' }, short: 'M' }
});

// Sites outside the precordium that some murmurs radiate to. Kept apart from
// the five areas because those also drive the 3D markers on the chest plane.
const RADIATION_SITES = Object.freeze({
  axilla: { label: { en: 'Left axilla (5th intercostal space, midaxillary line)', tr: 'Sol aksilla (5. interkostal aralık, orta aksiller hat)' }, short: 'Ax' },
  carotid: { label: { en: 'Carotid arteries (neck)', tr: 'Karotis arterler (boyun)' }, short: 'C' }
});

/** Every place the stethoscope can be put. */
export const LISTENING_SITES = Object.freeze({ ...AUSCULTATION_AREAS, ...RADIATION_SITES });

const f = (id, def) => Object.freeze({ id, sounds: [], expected: {}, ...def });

// area: where the murmur is loudest; radiatesTo: other listening sites it
// reaches (the `radiation` text in structured form, plus the aortic area for
// chronic AR); localized: heard nowhere but at `area`.
// expected: '+' louder (or longer for MVP), '-' softer (or shorter), '0' unchanged;
// an array lists acceptable textbook answers; missing = not a standard test.
export const FINDINGS = Object.freeze({
  normal: f('normal', {
    label: { en: 'Normal heart sounds (reference)', tr: 'Normal kalp sesleri (referans)' },
    kind: 'reference', side: 'left', area: 'pulmonic', radiation: { en: 'None', tr: 'Yayılmaz' },
    shape: 'none', grade: 0, sensitivity: {},
    teaching: {
      en: 'S1 is mitral and tricuspid closure at the start of systole; S2 is aortic (A2) then pulmonic (P2) closure. A2 comes slightly before P2, and the split widens with inspiration as more blood returns to the right heart. No murmur, no S3 or S4 in an adult at rest.',
      tr: 'S1 sistol başında mitral ve triküspit kapanmasıdır; S2 önce aort (A2), sonra pulmoner (P2) kapanmasıdır. A2, P2\'den biraz önce gelir; inspiryumda sağ kalbe dönen kan arttıkça ayrılma genişler. Erişkinde istirahatte üfürüm, S3 veya S4 yoktur.'
    }
  }),
  hocm: f('hocm', {
    label: { en: 'Hypertrophic obstructive cardiomyopathy (dynamic LVOT obstruction)', tr: 'Hipertrofik obstrüktif kardiyomiyopati (dinamik LVOT obstrüksiyonu)' },
    kind: 'systolic', side: 'left', area: 'erb', radiatesTo: ['tricuspid', 'mitral'], radiation: { en: 'Lower left sternal border and apex; little radiation to the carotids', tr: 'Sol alt sternal kenar ve apeks; karotislere az yayılır' },
    shape: 'ejection', peak: 0.72, grade: 3, pitch: 'medium', sounds: ['S4'],
    lvot: { restGradient: 40 },
    sensitivity: { lvSize: -1.1, afterload: -0.6, contractility: 0.6, rightReturn: -0.4 },
    expected: { valsalva_strain: '+', stand: '+', squat: '-', leg_raise: '-', handgrip: '-', arterial_occlusion: ['-', '0'], amyl_nitrite: '+', post_pvc: '+', phenylephrine: '-', inspiration: '-', exercise: '+' },
    lembo: {
      valsalva_strain: { sens: 65, spec: 96, direction: '+' },
      stand: { sens: 95, spec: 84, direction: '+' },
      squat: { sens: 95, spec: 85, direction: '-' },
      leg_raise: { sens: 85, spec: 91, direction: '-' },
      handgrip: { sens: 85, spec: 75, direction: '-' }
    },
    teaching: {
      en: 'The murmur tracks the LVOT gradient: anything that makes the LV smaller (less preload), lowers aortic pressure or raises contractility brings the septum and the anterior mitral leaflet (SAM) together and makes it louder. Carotid upstroke is brisk and bifid, unlike aortic stenosis.',
      tr: 'Üfürüm LVOT gradyanını izler: LV\'yi küçülten (ön yükü azaltan), aort basıncını düşüren veya kontraktiliteyi artıran her şey septum ile anterior mitral yaprakçığı (SAM) yaklaştırır ve üfürümü artırır. Karotis nabzı hızlı yükselir ve çift tepelidir; aort darlığının tersidir.'
    }
  }),
  aortic_stenosis: f('aortic_stenosis', {
    label: { en: 'Aortic stenosis', tr: 'Aort darlığı' },
    kind: 'systolic', side: 'left', area: 'aortic', radiatesTo: ['carotid', 'mitral'], radiation: { en: 'Both carotids; often to the apex (Gallavardin)', tr: 'Her iki karotise; sıklıkla apekse (Gallavardin)' },
    shape: 'ejection', peak: 0.74, grade: 3, pitch: 'harsh', sounds: ['S4', 'soft_A2'],
    sensitivity: { preload: 0.9, contractility: 0.5, afterload: -0.3, rightReturn: -0.25 },
    expected: { valsalva_strain: '-', stand: '-', squat: '+', leg_raise: ['+', '0'], handgrip: ['-', '0'], arterial_occlusion: ['-', '0'], amyl_nitrite: ['+', '0'], post_pvc: '+', inspiration: '-' },
    teaching: {
      en: 'A flow murmur across a fixed orifice: louder when more blood crosses the valve (squatting, leg raise, the beat after a PVC, amyl nitrite) and softer with Valsalva or standing. In Lembo\'s study no single maneuver identified it; it was diagnosed by exclusion. Unlike right-sided murmurs, it falls with inspiration (75% of observations) and rises with expiration. Late peaking, a soft A2 and a slow carotid upstroke mean severe stenosis.',
      tr: 'Sabit bir açıklıktan geçen akım üfürümüdür: kapaktan daha çok kan geçtiğinde artar (çömelme, bacak kaldırma, ekstrasistol sonrası atım, amil nitrit), Valsalva veya ayağa kalkmakla azalır. Lembo çalışmasında hiçbir manevra tek başına tanı koydurmadı, dışlama ile tanındı. Geç tepe, zayıf A2 ve yavaş karotis yükselişi ciddi darlığı düşündürür.'
    }
  }),
  mitral_regurgitation: f('mitral_regurgitation', {
    label: { en: 'Mitral regurgitation (primary)', tr: 'Mitral yetersizliği (primer)' },
    kind: 'systolic', side: 'left', area: 'mitral', radiatesTo: ['axilla'], radiation: { en: 'Left axilla', tr: 'Sol aksilla' },
    shape: 'holosystolic', grade: 3, pitch: 'blowing', sounds: ['S3'],
    sensitivity: { afterload: 0.9, preload: 0.3, rightReturn: -0.3 },
    // Lembo Table 1: stand and squat responses of MR were varied (40/30/30%).
    expected: { valsalva_strain: '-', stand: ['-', '0'], squat: ['+', '0'], leg_raise: ['+', '0'], handgrip: '+', arterial_occlusion: '+', amyl_nitrite: '-', post_pvc: '0', inspiration: '-' },
    lembo: {
      handgrip: { sens: 68, spec: 92, direction: '+', note: 'MR or VSD' },
      arterial_occlusion: { sens: 78, spec: 100, direction: '+', note: 'MR or VSD' },
      amyl_nitrite: { sens: 80, spec: 90, direction: '-', note: 'MR or VSD' }
    },
    teaching: {
      en: 'Regurgitant flow rises with afterload: handgrip and transient arterial occlusion make it louder, amyl nitrite softer. It is not louder in the beat after a PVC, which separates it from aortic stenosis. MR and VSD respond in parallel to every maneuver.',
      tr: 'Geri kaçış akımı art yükle artar: el sıkma ve geçici arteriyel oklüzyon üfürümü artırır, amil nitrit azaltır. Ekstrasistol sonrası atımda artmaz; bu, aort darlığından ayırır. MY ve VSD tüm manevralara paralel yanıt verir.'
    }
  }),
  vsd: f('vsd', {
    label: { en: 'Ventricular septal defect (restrictive)', tr: 'Ventriküler septal defekt (restriktif)' },
    kind: 'systolic', side: 'left', area: 'tricuspid', radiatesTo: ['aortic', 'pulmonic', 'erb', 'mitral'], radiation: { en: 'Across the precordium; often a thrill', tr: 'Prekordiyum boyunca; sıklıkla tril' },
    shape: 'holosystolic', grade: 4, pitch: 'harsh',
    sensitivity: { afterload: 0.9, preload: 0.6, rightReturn: -0.3 },
    expected: { handgrip: '+', arterial_occlusion: '+', amyl_nitrite: '-', squat: '+', valsalva_strain: '-', inspiration: '-' },
    lembo: {
      handgrip: { sens: 68, spec: 92, direction: '+', note: 'MR or VSD' },
      arterial_occlusion: { sens: 78, spec: 100, direction: '+', note: 'MR or VSD' },
      amyl_nitrite: { sens: 80, spec: 90, direction: '-', note: 'MR or VSD' }
    },
    teaching: {
      en: 'Left-to-right flow driven by the LV-RV systolic pressure difference: louder with higher systemic pressure. The smaller the defect, the louder and harsher the murmur can be.',
      tr: 'LV-RV sistolik basınç farkıyla oluşan soldan sağa akım: sistemik basınç arttıkça artar. Defekt küçüldükçe üfürüm daha sert ve yüksek olabilir.'
    }
  }),
  mvp: f('mvp', {
    label: { en: 'Mitral valve prolapse (click and late systolic murmur)', tr: 'Mitral kapak prolapsusu (klik ve geç sistolik üfürüm)' },
    kind: 'systolic', side: 'left', area: 'mitral', radiatesTo: ['axilla'], radiation: { en: 'Apex, sometimes axilla', tr: 'Apeks, bazen aksilla' },
    shape: 'late-systolic', grade: 2, pitch: 'medium', sounds: ['click'],
    metric: 'duration',
    sensitivity: { lvSize: -1.0 },
    expected: { valsalva_strain: '+', stand: '+', squat: '-', leg_raise: '-', amyl_nitrite: '+' },
    teaching: {
      en: 'Timing, not loudness, is the sign: a smaller LV lets the leaflets prolapse earlier, so the click moves toward S1 and the murmur lengthens (Valsalva, standing, amyl nitrite). A larger LV delays the click and shortens the murmur (squatting, leg raise). Handgrip is not listed: Lembo 1988 groups it with the maneuvers that make the murmur earlier, while other teaching sources say it delays the click.',
      tr: 'Bulgu şiddet değil zamanlamadır: küçülen LV\'de yaprakçıklar daha erken prolabe olur, klik S1\'e yaklaşır ve üfürüm uzar (Valsalva, ayağa kalkma, amil nitrit). Büyüyen LV kliki geciktirir ve üfürümü kısaltır (çömelme, bacak kaldırma). El sıkma listede yok: Lembo 1988 onu üfürümü erkene alan manevralarla birlikte sayar, başka kaynaklar ise kliki geciktirdiğini söyler.'
    }
  }),
  aortic_regurgitation: f('aortic_regurgitation', {
    label: { en: 'Aortic regurgitation', tr: 'Aort yetersizliği' },
    kind: 'diastolic', side: 'left', area: 'erb', radiatesTo: ['aortic', 'tricuspid'], radiation: { en: 'Left sternal border; sitting up, leaning forward, held expiration', tr: 'Sol sternal kenar; oturur, öne eğilmiş, ekspiryumda nefes tutarak' },
    shape: 'early-diastolic', grade: 2, pitch: 'high', sounds: [],
    sensitivity: { afterload: 0.9, preload: 0.2, hr: -0.3, baseProximity: 0.5 },
    expected: { handgrip: '+', squat: '+', arterial_occlusion: '+', amyl_nitrite: '-', valsalva_strain: '-', stand: '-', phenylephrine: '+', inspiration: '0' },
    teaching: {
      en: 'A high-pitched decrescendo diastolic murmur that grows with the aorta-to-LV diastolic gradient: handgrip, squatting and arterial occlusion raise it, amyl nitrite lowers it. Best heard with the diaphragm, patient sitting forward in held expiration.',
      tr: 'Aort-LV diyastolik gradyanıyla artan yüksek frekanslı dekreşendo diyastolik üfürüm: el sıkma, çömelme ve arteriyel oklüzyon artırır, amil nitrit azaltır. Diyafram ile, hasta öne eğilmiş, ekspiryumda nefes tutarken en iyi duyulur.'
    }
  }),
  mitral_stenosis: f('mitral_stenosis', {
    label: { en: 'Mitral stenosis', tr: 'Mitral darlığı' },
    kind: 'diastolic', side: 'left', area: 'mitral', localized: true, radiation: { en: 'Localized to the apex', tr: 'Apekste lokalize' },
    shape: 'rumble', grade: 2, pitch: 'low', sounds: ['loud_S1', 'opening_snap', 'loud_P2'],
    sensitivity: { hr: 0.3, preload: 0.4, contractility: 0.5, proximity: 1.0 },
    expected: { left_lateral: '+', exercise: '+', amyl_nitrite: '+', valsalva_strain: '-', stand: '-', squat: '+', leg_raise: '+', inspiration: '0' },
    teaching: {
      en: 'A low-pitched rumble after an opening snap, with presystolic accentuation in sinus rhythm. Heard with the bell at the apex in left lateral decubitus; brief exercise or amyl nitrite (more flow, faster rate) bring it out. A shorter A2-to-opening-snap interval means a higher LA pressure; a loud P2 signals pulmonary hypertension.',
      tr: 'Açılma sesinden sonra başlayan düşük frekanslı rulman, sinüs ritminde presistolik belirginleşme ile. Apekste, sol lateral dekübitte çan ile duyulur; kısa egzersiz veya amil nitrit (daha çok akım, daha hızlı kalp) belirginleştirir. A2-açılma sesi aralığının kısalması daha yüksek LA basıncını gösterir; sert P2 pulmoner hipertansiyonu düşündürür.'
    }
  }),
  acute_mitral_regurgitation: f('acute_mitral_regurgitation', {
    label: { en: 'Acute severe mitral regurgitation (e.g. papillary muscle or chordal rupture)', tr: 'Akut ciddi mitral yetersizliği (ör. papiller kas veya korda rüptürü)' },
    kind: 'systolic', side: 'left', area: 'mitral', radiation: { en: 'Variable and often limited; may be soft or absent despite severe regurgitation', tr: 'Değişken ve çoğu zaman sınırlı; ciddi yetersizliğe karşın hafif olabilir veya duyulmayabilir' },
    shape: 'early-systolic', span: 0.25, grade: 2, pitch: 'medium', sounds: ['S3'],
    sensitivity: { afterload: 0.9, preload: 0.3 },
    teaching: {
      en: 'The left atrium is small and non-compliant, so the regurgitant volume raises LA pressure steeply (giant v wave). The LV-LA systolic gradient collapses by mid-systole and the murmur is a soft, early decrescendo that stops well before A2. An S3 reflects the large early diastolic inflow. Pulmonary edema and hypotension with a quiet murmur are typical; do not let a soft murmur reassure you.',
      tr: 'Sol atriyum küçük ve kompliyansı düşüktür; geri kaçan hacim LA basıncını hızla yükseltir (dev v dalgası). LV-LA sistolik gradyanı sistol ortasında kaybolur, bu yüzden üfürüm hafif, erken dekreşendodur ve A2\'den belirgin önce biter. S3, erken diyastoldeki büyük doluşu yansıtır. Sessiz bir üfürümle birlikte akciğer ödemi ve hipotansiyon tipiktir; hafif üfürüm yanıltmamalıdır.'
    }
  }),
  acute_aortic_regurgitation: f('acute_aortic_regurgitation', {
    label: { en: 'Acute severe aortic regurgitation (e.g. endocarditis, aortic dissection)', tr: 'Akut ciddi aort yetersizliği (ör. endokardit, aort diseksiyonu)' },
    kind: 'diastolic', side: 'left', area: 'erb', radiatesTo: ['tricuspid'], radiation: { en: 'Left sternal border; often faint, peripheral signs of chronic AR are absent', tr: 'Sol sternal kenar; çoğu zaman hafif, kronik AY\'nin periferik bulguları yoktur' },
    shape: 'short-early-diastolic', span: 0.18, grade: 2, pitch: 'medium', flowGrade: 1.5, sounds: ['soft_S1', 'soft_A2', 'loud_P2', 'S3'],
    sensitivity: { afterload: 0.6, preload: 0.2 },
    teaching: {
      en: 'The normal-sized, non-compliant LV cannot accommodate the sudden regurgitant volume: LV diastolic pressure rises fast and equalizes with aortic pressure early in diastole, so the diastolic murmur is short, soft and lower pitched than in chronic AR. The high LV pressure closes the mitral valve before systole (premature mitral closure), making S1 soft or absent. Forward flow is small, so the systolic flow murmur is soft or absent. Raised LV filling pressure causes pulmonary hypertension, a loud P2 and an S3.',
      tr: 'Normal boyutlu ve kompliyansı düşük LV ani geri kaçış hacmini karşılayamaz: LV diyastolik basıncı hızla yükselir ve diyastolün erken döneminde aort basıncıyla eşitlenir; bu yüzden diyastolik üfürüm kısa, hafif ve kronik AY\'ye göre daha düşük frekanslıdır. Yüksek LV basıncı mitral kapağı sistolden önce kapatır (erken mitral kapanma), S1 hafifler veya kaybolur. İleri akım azdır, sistolik akım üfürümü hafiftir veya yoktur. Yükselen LV dolum basıncı pulmoner hipertansiyona, sert P2\'ye ve S3\'e yol açar.'
    }
  }),
  tricuspid_regurgitation: f('tricuspid_regurgitation', {
    label: { en: 'Tricuspid regurgitation', tr: 'Triküspit yetersizliği' },
    kind: 'systolic', side: 'right', area: 'tricuspid', radiation: { en: 'Right sternal border, epigastrium; large v waves in the neck', tr: 'Sağ sternal kenar, epigastrium; boyunda büyük v dalgaları' },
    shape: 'holosystolic', grade: 2, pitch: 'blowing',
    sensitivity: { rightReturn: 1.0, contractility: 0.2 },
    expected: { inspiration: '+', expiration: '-', valsalva_strain: '-', valsalva_release: '+', leg_raise: '+', handgrip: '0', arterial_occlusion: '0', amyl_nitrite: '+' },
    lembo: {
      inspiration: { sens: 100, spec: 88, direction: '+', note: 'any right-sided murmur' },
      expiration: { sens: 100, spec: 88, direction: '-', note: 'any right-sided murmur' }
    },
    teaching: {
      en: 'Carvallo sign: louder with inspiration as venous return to the right heart rises. After Valsalva release right-sided murmurs recover within 1-2 beats, before left-sided ones.',
      tr: 'Carvallo işareti: sağ kalbe venöz dönüş arttıkça inspiryumda artar. Valsalva bırakıldığında sağ kalp üfürümleri 1-2 atımda, sol kalptekilerden önce geri gelir.'
    }
  }),
  pulmonic_stenosis: f('pulmonic_stenosis', {
    label: { en: 'Pulmonic stenosis', tr: 'Pulmoner darlık' },
    kind: 'systolic', side: 'right', area: 'pulmonic', radiation: { en: 'Left shoulder and back', tr: 'Sol omuz ve sırt' },
    shape: 'ejection', peak: 0.72, grade: 3, pitch: 'harsh', sounds: ['ejection_click', 'wide_split'],
    sensitivity: { rightReturn: 0.8, contractility: 0.4 },
    expected: { inspiration: '+', expiration: '-', valsalva_strain: '-', amyl_nitrite: '+', post_pvc: '+' },
    lembo: {
      inspiration: { sens: 100, spec: 88, direction: '+', note: 'any right-sided murmur' },
      expiration: { sens: 100, spec: 88, direction: '-', note: 'any right-sided murmur' }
    },
    teaching: {
      en: 'An ejection murmur that grows with inspiration. The pulmonary ejection click is the only right-sided sound that softens with inspiration; S2 splits widely with a soft, late P2.',
      tr: 'İnspiryumla artan ejeksiyon üfürümü. Pulmoner ejeksiyon kliki inspiryumla azalan tek sağ kalp sesidir; S2 geniş ayrılır, P2 zayıf ve gecikmiştir.'
    }
  }),
  innocent: f('innocent', {
    label: { en: 'Innocent (flow) murmur', tr: 'Masum (akım) üfürümü' },
    kind: 'systolic', side: 'left', area: 'erb', radiation: { en: 'None', tr: 'Yayılmaz' },
    shape: 'ejection', peak: 0.62, grade: 2, pitch: 'musical',
    sensitivity: { preload: 0.5, rightReturn: 0.3, contractility: 0.4 },
    expected: { stand: '-', valsalva_strain: '-', leg_raise: '+', exercise: '+' },
    teaching: {
      en: 'Short, soft (grade 1-2), early-peaking, with normal S2 splitting and no other abnormal sounds. It softens on standing or with Valsalva and grows with fever, anemia, exercise or pregnancy.',
      tr: 'Kısa, hafif (derece 1-2), erken tepeli; S2 ayrılması normal ve başka anormal ses yok. Ayağa kalkınca veya Valsalva ile azalır; ateş, anemi, egzersiz veya gebelikte artar.'
    }
  }),
  asd: f('asd', {
    label: { en: 'Atrial septal defect (secundum, left-to-right shunt)', tr: 'Atriyal septal defekt (sekundum, soldan sağa şant)' },
    kind: 'systolic', side: 'right', area: 'pulmonic', radiatesTo: ['erb'], radiation: { en: 'Left upper sternal border; toward the lung fields', tr: 'Sol üst sternal kenar; akciğer alanlarına doğru' },
    shape: 'ejection', peak: 0.64, grade: 2, pitch: 'medium', sounds: ['fixed_split'], diastolicFlowGrade: 1, source: 'exam-asd',
    sensitivity: { contractility: 0.3 },
    expected: { inspiration: '0', expiration: '0' },
    teaching: {
      en: 'The defect itself is silent. The shunt overloads the right heart: a soft pulmonary flow murmur, and an S2 split that is wide and does not change with breathing, because the two atria share the change in venous return. A large shunt adds a soft diastolic flow rumble at the tricuspid area. The split timing here is a teaching value.',
      tr: 'Defektin kendisi ses vermez. Şant sağ kalbi hacimle yükler: hafif bir pulmoner akım üfürümü ve solunumla değişmeyen, geniş bir S2 ayrılması duyulur; çünkü venöz dönüşteki değişimi iki atriyum paylaşır. Büyük şantta triküspit odağında hafif bir diyastolik akım rulmanı eklenir. Buradaki ayrılma süresi öğretim değeridir.'
    }
  }),
  acute_pericarditis: f('acute_pericarditis', {
    label: { en: 'Acute pericarditis (pericardial friction rub)', tr: 'Akut perikardit (perikardiyal frotman)' },
    kind: 'pericardial', side: 'left', area: 'tricuspid', radiatesTo: ['erb', 'mitral'], radiation: { en: 'Lower left sternal border; often localized and changing from hour to hour', tr: 'Sol alt sternal kenar; çoğu kez lokalize ve saatler içinde değişken' },
    shape: 'rub', grade: 2, pitch: 'high', source: 'exam-pericarditis',
    sensitivity: { baseProximity: 0.8 },
    teaching: {
      en: 'A scratchy, superficial sound with up to three components: atrial systole, ventricular systole and early diastolic filling. It is heard best with the diaphragm pressed firmly at the lower left sternal border, with the patient sitting, leaning forward, in held expiration. It can come and go; in atrial fibrillation the atrial component is absent.',
      tr: 'Yüzeyel, kazıyıcı bir sestir ve üç bileşeni olabilir: atriyal sistol, ventriküler sistol ve erken diyastolik doluş. Hasta oturup öne eğilmiş ve ekspiryumda nefesini tutmuşken, sol alt sternal kenarda sıkıca bastırılan diyaframla en iyi duyulur. Kaybolup yeniden ortaya çıkabilir; atriyal fibrilasyonda atriyal bileşen yoktur.'
    }
  }),
  tamponade_exam: f('tamponade_exam', {
    label: { en: 'Cardiac tamponade', tr: 'Kalp tamponadı' },
    kind: 'pericardial', side: 'left', area: 'mitral', radiation: { en: 'No murmur', tr: 'Üfürüm yok' },
    shape: 'none', grade: 0, sounds: ['muffled'], sensitivity: {}, source: 'exam-tamponade',
    teaching: {
      en: 'Beck triad: low arterial pressure, raised venous pressure and quiet heart sounds. The pulse is fast and the pulse pressure narrow; systolic pressure falls by more than 10 mmHg in inspiration (pulsus paradoxus). The venous pressure is high with a blunted y descent; the Kussmaul sign is not expected in pure tamponade. The triad is often incomplete.',
      tr: 'Beck triadı: düşük arter basıncı, yükselmiş venöz basınç ve derinden gelen kalp sesleri. Nabız hızlı, nabız basıncı dardır; sistolik basınç inspiryumda 10 mmHg\'den fazla düşer (pulsus paradoksus). Venöz basınç yüksektir ve y inişi silinmiştir; saf tamponadda Kussmaul bulgusu beklenmez. Triad çoğu kez eksiktir.'
    }
  }),
  constriction_exam: f('constriction_exam', {
    label: { en: 'Constrictive pericarditis', tr: 'Konstriktif perikardit' },
    kind: 'pericardial', side: 'left', area: 'tricuspid', radiation: { en: 'No murmur', tr: 'Üfürüm yok' },
    shape: 'none', grade: 0, sounds: ['knock'], sensitivity: {}, source: 'exam-constriction',
    teaching: {
      en: 'A pericardial knock: a sharp early diastolic sound when the rigid pericardium stops ventricular filling; it comes earlier and is higher pitched than an S3. The venous pressure is high with deep x and y descents and rises in inspiration (Kussmaul sign). Signs of right heart failure dominate: hepatomegaly, ascites and edema.',
      tr: 'Perikardiyal knock: sert perikard ventrikül doluşunu aniden durdurduğunda duyulan keskin bir erken diyastolik sestir; S3\'ten daha erken gelir ve daha tizdir. Venöz basınç yüksektir, x ve y inişleri derindir ve basınç inspiryumda yükselir (Kussmaul bulgusu). Sağ kalp yetersizliği bulguları öndedir: hepatomegali, asit ve ödem.'
    }
  })
});

export const FINDING_IDS = Object.freeze(Object.keys(FINDINGS));

/** Levine grade (1..6) for a score; findings without a murmur stay at 0, duration findings keep their grade. */
export function gradeFor(finding, score) {
  if (!finding.grade) return 0;
  if (finding.metric === 'duration') return finding.grade;
  return Math.max(1, Math.min(6, finding.grade + score * 2));
}

/** Linear response score of a finding to a physiologic state. */
export function responseScore(findingId, physio) {
  const finding = FINDINGS[findingId];
  if (!finding) return 0;
  return Object.entries(finding.sensitivity).reduce((sum, [key, weight]) => sum + weight * (physio[key] || 0), 0);
}

/**
 * Response of a finding to a physiologic state (a maneuver, or a composed bedside state).
 * @returns {{ score: number, direction: '+'|'-'|'0', grade: number, lvotGradient: number|null, clickPhase: number|null }}
 */
export function respondTo(findingId, physio) {
  const finding = FINDINGS[findingId];
  const score = responseScore(findingId, physio);
  const direction = score > RESPONSE_THRESHOLD ? '+' : score < -RESPONSE_THRESHOLD ? '-' : '0';
  // Levine grade moves about one step per 0.5 of score, within 1..6.
  const grade = Math.round(gradeFor(finding, score) * 2) / 2;
  return {
    score,
    direction,
    grade,
    lvotGradient: finding.lvot ? lvotGradient(finding.lvot.restGradient, physio) : null,
    clickPhase: finding.sounds.includes('click') ? mvpClickPhase(physio) : null,
    physio
  };
}

/** Response of a finding to a maneuver alone. */
export const respond = (findingId, maneuverId, level = 1) => respondTo(findingId, physiologyOf(maneuverId, level));

/** Whether a computed direction matches the textbook entry (null when untested). */
export function matchesExpected(findingId, maneuverId, direction) {
  const expected = FINDINGS[findingId]?.expected[maneuverId];
  if (expected === undefined) return null;
  return Array.isArray(expected) ? expected.includes(direction) : expected === direction;
}
