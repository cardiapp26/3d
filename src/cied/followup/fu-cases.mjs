/**
 * Hidden cases of the device follow-up console (cied/#/followup). Plain frozen data: the
 * programmed settings, the patient (rhythm and leads, read by fu-model.mjs), earlier checks,
 * battery, counters, stored episodes and, hidden until the reveal, the expected findings and
 * handling. All numbers are designed teaching values (conventional textbook ranges), not data
 * of any manufacturer or real patient.
 *
 * Lead `threshold` is the voltage threshold (V) at 0.4 ms; `amplitude` the sensed P or R wave
 * (mV); `impedance` in ohm. History arrays run from the oldest check to today's automatic
 * measurement (null: no capture at the highest automatic output).
 */

const deepFreeze = (value) => {
  if (value && typeof value === 'object') { Object.values(value).forEach(deepFreeze); Object.freeze(value); }
  return value;
};

/** Findings the learner can pick before the reveal (labels in fu-text.mjs). */
export const FINDINGS = deepFreeze(['normal', 'thresholdRise', 'conductorFracture', 'insulationBreach', 'atrialUndersensing', 'ventricularUndersensing',
  'ventricularOversensing', 'atrialDislodgement', 'batteryEri', 'ahre', 'unnecessaryRvPacing', 'pacemakerTachycardia']);

/** Handling choices at the end of the check (labels in fu-text.mjs). */
export const HANDLING = deepFreeze(['noChange', 'raiseOutput', 'adjustSensitivity', 'leadRevision', 'generatorChange', 'reportAhre',
  'promoteConduction', 'programVvi', 'closerFollowup']);

// Shared building blocks (designed teaching values).
const DUAL = { mode: 'DDD', lowerRate: 60, avDelay: 180, a: { output: 2.5, pw: 0.4, sens: 0.5 }, v: { output: 2.5, pw: 0.4, sens: 2.5 } };
const SINGLE = { mode: 'VVI', lowerRate: 60, avDelay: 180, a: null, v: { output: 2.5, pw: 0.4, sens: 2.5 } };
const A_LEAD = { threshold: 0.75, amplitude: 2.8, impedance: 480 };
const V_LEAD = { threshold: 0.75, amplitude: 11, impedance: 620, tAmp: 0, noise: null };
const A_HISTORY = { threshold: [0.75, 0.75, 0.75, 0.75], amplitude: [2.6, 2.9, 2.7, 2.8], impedance: [470, 490, 480, 480] };
const V_HISTORY = { threshold: [0.75, 0.5, 0.75, 0.75], amplitude: [10.5, 11.2, 11, 11], impedance: [640, 630, 620, 620] };
const GOOD_BATTERY = { voltage: 2.95, monthsToEri: 84 };
/** Permanent atrial fibrillation drawn as continuous fibrillatory waves (no AV conduction modelled). */
const AF = { startMs: 0, periodMs: 1e9, durationMs: 1e9, cycleMs: 170, amplitudeFactor: 0.5 };

const dual = (patch) => ({ ...DUAL, ...patch, a: { ...DUAL.a, ...patch.a }, v: { ...DUAL.v, ...patch.v } });
const single = (patch) => ({ ...SINGLE, ...patch, v: { ...SINGLE.v, ...patch.v } });

export const CASES = deepFreeze([
  {
    id: 'pm-001', difficulty: 1, device: 'dual', implantMonths: 54, seed: 11,
    vignette: { tr: '71 yaşında kadın, hasta sinüs sendromu nedeniyle çift odacıklı kalp pili. Rutin yıllık kontrol, yakınması yok.', en: '71-year-old woman, dual-chamber pacemaker for sinus node disease. Routine yearly check, no symptoms.' },
    programmed: dual({ avDelay: 200 }),
    patient: { rhythm: { sinusRate: 62, pr: 170, escapeRate: 40, at: null }, leads: { a: A_LEAD, v: V_LEAD } },
    history: { a: A_HISTORY, v: V_HISTORY },
    battery: GOOD_BATTERY,
    counters: { asvs: 70, asvp: 4, apvs: 24, apvp: 2 },
    episodes: [],
    findings: { required: ['normal'], acceptable: [] },
    handling: { required: ['noChange'], acceptable: [] },
    require: null, unusable: []
  },
  {
    id: 'pm-002', difficulty: 2, device: 'single', implantMonths: 30, seed: 23,
    vignette: { tr: '79 yaşında erkek, kalıcı atriyal fibrilasyon ve yavaş ventrikül yanıtı nedeniyle tek odacıklı kalp pili. Planlı kontrol; son haftalarda halsizlik.', en: '79-year-old man, single-chamber pacemaker for permanent atrial fibrillation with slow ventricular response. Scheduled check; tired for some weeks.' },
    programmed: single({}),
    patient: { rhythm: { sinusRate: null, pr: null, escapeRate: 38, at: AF }, leads: { a: null, v: { ...V_LEAD, threshold: 2.25, amplitude: 9, impedance: 560 } } },
    history: { a: null, v: { threshold: [0.75, 1.0, 1.5, 2.25], amplitude: [9.5, 9.2, 9.0, 9.0], impedance: [600, 580, 570, 560] } },
    battery: { voltage: 2.9, monthsToEri: 70 },
    counters: { vs: 8, vp: 92 },
    episodes: [],
    findings: { required: ['thresholdRise'], acceptable: [] },
    handling: { required: ['raiseOutput'], acceptable: ['closerFollowup'] },
    require: null, unusable: []
  },
  {
    id: 'pm-003', difficulty: 3, device: 'dual', implantMonths: 96, seed: 37,
    vignette: { tr: '64 yaşında erkek, tam AV blok nedeniyle çift odacıklı kalp pili. Son iki haftada kısa baş dönmesi ve bir kez bayılma hissi.', en: '64-year-old man, dual-chamber pacemaker for complete heart block. Brief dizzy spells and one near-faint in the past two weeks.' },
    programmed: dual({}),
    patient: { rhythm: { sinusRate: 72, pr: null, escapeRate: null, at: null }, leads: { a: { ...A_LEAD, amplitude: 2.2, impedance: 450 }, v: { ...V_LEAD, threshold: 1.0, amplitude: 9, impedance: 2400, noise: { amplitude: 4 } } } },
    history: { a: { ...A_HISTORY, impedance: [460, 450, 455, 450] }, v: { threshold: [0.75, 0.75, 1.0, 1.0], amplitude: [9.5, 9.0, 9.2, 9.0], impedance: [620, 640, 900, 2400] } },
    battery: { voltage: 2.85, monthsToEri: 40 },
    counters: { asvs: 0, asvp: 96, apvs: 0, apvp: 4 },
    episodes: [
      { type: 'vhr', daysAgo: 2, durationS: 3, maxRate: 370, modeSwitch: false },
      { type: 'noise', daysAgo: 4, durationS: 6, maxRate: 0, modeSwitch: false },
      { type: 'vhr', daysAgo: 9, durationS: 2, maxRate: 390, modeSwitch: false }
    ],
    findings: { required: ['conductorFracture'], acceptable: ['ventricularOversensing'] },
    handling: { required: ['leadRevision'], acceptable: ['closerFollowup', 'adjustSensitivity'] },
    require: null, unusable: []
  },
  {
    id: 'pm-004', difficulty: 3, device: 'single', implantMonths: 120, seed: 41,
    vignette: { tr: '82 yaşında kadın, tam AV blok nedeniyle tek odacıklı kalp pili (eski lead, jeneratör iki yıl önce değişti). Planlı kontrol.', en: '82-year-old woman, single-chamber pacemaker for complete heart block (old lead, generator replaced two years ago). Scheduled check.' },
    programmed: single({}),
    patient: { rhythm: { sinusRate: 70, pr: null, escapeRate: 35, at: null }, leads: { a: null, v: { ...V_LEAD, threshold: 1.5, amplitude: 5.5, impedance: 210 } } },
    history: { a: null, v: { threshold: [0.75, 0.75, 1.0, 1.5], amplitude: [10, 9.5, 7.5, 5.5], impedance: [690, 650, 480, 210] } },
    battery: { voltage: 2.82, monthsToEri: 30 },
    counters: { vs: 3, vp: 97 },
    episodes: [],
    findings: { required: ['insulationBreach'], acceptable: ['thresholdRise'] },
    handling: { required: ['leadRevision'], acceptable: ['closerFollowup', 'raiseOutput'] },
    require: null, unusable: []
  },
  {
    id: 'pm-005', difficulty: 2, device: 'dual', implantMonths: 18, seed: 53,
    vignette: { tr: '58 yaşında kadın, hasta sinüs sendromu nedeniyle çift odacıklı kalp pili. Ara ara çarpıntı ve düzensiz kalp atımı hissi.', en: '58-year-old woman, dual-chamber pacemaker for sinus node disease. Occasional palpitations and a feeling of irregular beats.' },
    programmed: dual({ a: { sens: 2.5 } }),
    patient: { rhythm: { sinusRate: 74, pr: 160, escapeRate: 40, at: null }, leads: { a: { ...A_LEAD, amplitude: 1.2, impedance: 500 }, v: V_LEAD } },
    history: { a: { threshold: [0.75, 0.75, 0.75, 0.75], amplitude: [2.0, 1.6, 1.4, 1.2], impedance: [510, 500, 505, 500] }, v: V_HISTORY },
    battery: GOOD_BATTERY,
    counters: { asvs: 30, asvp: 4, apvs: 58, apvp: 8 },
    episodes: [],
    findings: { required: ['atrialUndersensing'], acceptable: [] },
    handling: { required: ['adjustSensitivity'], acceptable: ['closerFollowup'] },
    require: null, unusable: []
  },
  {
    id: 'pm-006', difficulty: 3, device: 'single', implantMonths: 8, seed: 67,
    vignette: { tr: '76 yaşında erkek, kalıcı atriyal fibrilasyon ve bradikardi nedeniyle tek odacıklı kalp pili. Nabzını beklenenden yavaş sayıyor.', en: '76-year-old man, single-chamber pacemaker for permanent atrial fibrillation with bradycardia. He counts a slower pulse than expected.' },
    programmed: single({ v: { sens: 1.0 } }),
    patient: { rhythm: { sinusRate: null, pr: null, escapeRate: 40, at: AF }, leads: { a: null, v: { ...V_LEAD, amplitude: 7, impedance: 540, tAmp: 2 } } },
    history: { a: null, v: { threshold: [0.75, 0.75, 0.75, 0.75], amplitude: [8.0, 7.5, 7.2, 7.0], impedance: [580, 560, 545, 540] } },
    battery: GOOD_BATTERY,
    counters: { vs: 20, vp: 80 },
    episodes: [],
    findings: { required: ['ventricularOversensing'], acceptable: [] },
    handling: { required: ['adjustSensitivity'], acceptable: ['closerFollowup'] },
    require: null, unusable: []
  },
  {
    id: 'pm-007', difficulty: 1, device: 'dual', implantMonths: 118, seed: 71,
    vignette: { tr: '84 yaşında kadın, tam AV blok nedeniyle çift odacıklı kalp pili. Kontrole geldi; yakınması yok.', en: '84-year-old woman, dual-chamber pacemaker for complete heart block. Attends for her check; no symptoms.' },
    programmed: dual({}),
    patient: { rhythm: { sinusRate: 68, pr: null, escapeRate: 40, at: null }, leads: { a: A_LEAD, v: V_LEAD } },
    history: { a: A_HISTORY, v: V_HISTORY },
    battery: { voltage: 2.58, monthsToEri: 0 },
    counters: { asvs: 0, asvp: 97, apvs: 0, apvp: 3 },
    episodes: [],
    findings: { required: ['batteryEri'], acceptable: [] },
    handling: { required: ['generatorChange'], acceptable: ['closerFollowup'] },
    require: null, unusable: []
  },
  {
    id: 'pm-008', difficulty: 2, device: 'dual', implantMonths: 1, seed: 83,
    vignette: { tr: '69 yaşında erkek, hasta sinüs sendromu nedeniyle dört hafta önce çift odacıklı kalp pili takıldı. İlk kontrol; halsizlik sürüyor.', en: '69-year-old man, dual-chamber pacemaker implanted four weeks ago for sinus node disease. First check; still tired.' },
    programmed: dual({}),
    patient: { rhythm: { sinusRate: 52, pr: 180, escapeRate: 40, at: null }, leads: { a: { threshold: 9, amplitude: 0.3, impedance: 380 }, v: V_LEAD } },
    history: { a: { threshold: [0.5, null], amplitude: [3.5, 0.3], impedance: [520, 380] }, v: { threshold: [0.5, 0.75], amplitude: [12, 11], impedance: [700, 620] } },
    battery: { voltage: 3.0, monthsToEri: 110 },
    counters: { asvs: 2, asvp: 1, apvs: 49, apvp: 48 },
    episodes: [],
    findings: { required: ['atrialDislodgement'], acceptable: ['atrialUndersensing'] },
    handling: { required: ['leadRevision'], acceptable: ['programVvi', 'closerFollowup'] },
    require: null, unusable: ['a']
  },
  {
    id: 'pm-009', difficulty: 2, device: 'dual', implantMonths: 40, seed: 97,
    vignette: { tr: '73 yaşında erkek, tam AV blok nedeniyle çift odacıklı kalp pili. Hipertansiyon ve diyabet var; antikoagülan kullanmıyor. Ara ara çarpıntı.', en: '73-year-old man, dual-chamber pacemaker for complete heart block. Hypertension and diabetes; no anticoagulant. Occasional palpitations.' },
    programmed: dual({}),
    patient: { rhythm: { sinusRate: 70, pr: null, escapeRate: 38, at: { startMs: 15000, periodMs: 50000, durationMs: 14000, cycleMs: 190, amplitudeFactor: 0.6 } }, leads: { a: { ...A_LEAD, amplitude: 2.5 }, v: V_LEAD } },
    history: { a: A_HISTORY, v: V_HISTORY },
    battery: { voltage: 2.9, monthsToEri: 62 },
    counters: { asvs: 0, asvp: 91, apvs: 0, apvp: 9 },
    episodes: [
      { type: 'ahr', daysAgo: 1, durationS: 33600, maxRate: 320, modeSwitch: true },
      { type: 'ahr', daysAgo: 6, durationS: 5400, maxRate: 300, modeSwitch: true },
      { type: 'ahr', daysAgo: 13, durationS: 1260, maxRate: 310, modeSwitch: true },
      { type: 'ahr', daysAgo: 27, durationS: 720, maxRate: 290, modeSwitch: true }
    ],
    findings: { required: ['ahre'], acceptable: [] },
    handling: { required: ['reportAhre'], acceptable: ['closerFollowup'] },
    require: null, unusable: []
  },
  {
    id: 'pm-010', difficulty: 2, device: 'dual', implantMonths: 26, seed: 101,
    vignette: { tr: '66 yaşında kadın, aralıklı ikinci derece AV blok nedeniyle çift odacıklı kalp pili. Son ekokardiyografide EF hafif düşmüş.', en: '66-year-old woman, dual-chamber pacemaker for intermittent second-degree AV block. Last echocardiogram shows a slightly lower ejection fraction.' },
    programmed: dual({ avDelay: 150 }),
    patient: { rhythm: { sinusRate: 72, pr: 200, escapeRate: 40, at: null }, leads: { a: A_LEAD, v: V_LEAD } },
    history: { a: A_HISTORY, v: V_HISTORY },
    battery: { voltage: 2.88, monthsToEri: 58 },
    counters: { asvs: 3, asvp: 88, apvs: 1, apvp: 8 },
    episodes: [],
    findings: { required: ['unnecessaryRvPacing'], acceptable: [] },
    handling: { required: ['promoteConduction'], acceptable: [] },
    require: { avDelayMin: 230, modeIn: ['DDD', 'DDI'] }, unusable: []
  }
]);

/** Small summary list for other pages: number and difficulty only, nothing that reveals a case. */
export const CASE_SUMMARY = deepFreeze(CASES.map(({ id, difficulty }) => ({ id, difficulty })));

/** Case by id, or null. */
export const caseById = (id) => CASES.find((c) => c.id === id) || null;

/** Chambers that have a lead in this case ('a', 'v'). */
export const chambersOf = (c) => ['a', 'v'].filter((ch) => c.patient.leads[ch]);

/** Pacing dependent: no ventricular rhythm of its own. */
export const pacingDependent = (c) => !c.patient.rhythm.escapeRate && c.patient.rhythm.pr === null;
