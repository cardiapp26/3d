/*
 * Atypical accessory pathways and unusual electrophysiologic phenomena,
 * after Ho RT, Electrophysiology of Arrhythmias, 2nd ed. 2019 (fig 11-20
 * antidromic atriofascicular reentry, fig 12-22 Mahaim potential and
 * ablation, figs 22-1 and 22-2 supernormality in the right bundle) and
 * Sternick EB et al. (Mahaim fibres); the rate-dependent atrioventricular
 * pathway strip and the nomenclature follow the Handbook of Cardiac
 * Electrophysiology ch. 5 (5.8A-B, Tracing 5.8).
 * Synthetic teaching timelines on a millisecond scale; fiducial events stand
 * for measured onsets and electrograms.
 */
import { surfaceBeat, svtBeat, merge, onlyChannels, ev, far, mono, A_TYPICAL, CH_SVT } from './ep-beats.js';
import { cal, ref, measure } from './ep-caliper.js';

export const ATYPICAL_PHENOMENA_SOURCE = 'https://doi.org/10.15420/aer.2022.12'; // Sternick, Mahaim revisited 2022; Ho 2019 (book, ISBN 9781975101107)

export const ATYPICAL_PHENOMENA_EXAMPLES = Object.freeze([
  ['ap-mahaim', 'Atipik AP: Mahaim (atriyofasiküler) yol ve M potansiyeli', 'Atypical AP: Mahaim (atriofascicular) pathway and M potential'],
  ['ap-decremental-av', 'Atipik AP: hıza bağımlı atriyoventriküler yol (el kitabı Trase 5.8)', 'Atypical AP: rate-dependent atrioventricular pathway (Handbook Tracing 5.8)'],
  ['avnrt-bystander-cnvp', 'AVNRT + seyirci cNVP: His-refrakter PVC (A → H reset)', 'AVNRT with bystander cNVP: His-refractory PVC (A → H reset)'],
  ['ep-supernormality', 'Sıradışı fenomen: süpernormal iletim', 'Unusual phenomenon: supernormal conduction']
].map(Object.freeze));

const CH_MAHAIM = ['ecg-ii', 'ecg-v1', 'hra', 'his-d', 'abl-d', 'cs-910', 'cs-12', 'rv'];

// ---------------------------------------------------------------------------
// 1. Mahaim Fiber (Atriofascicular pathway) during antidromic tachycardia (TCL = 340 ms)
// Antegrade over the Mahaim pathway to the distal right bundle branch (LBBB pattern).
// Retrograde up the right bundle, His and AV node (concentric retrograde atrial sequence):
// the His follows the V onset (V-H 15 ms).
// ABL at the lateral tricuspid annulus (the atrial insertion) records, in order, the local A of
// the retrograde atrial activation (the latest atrial site, 150 ms after the V), the Mahaim
// potential (M) and the local V (M-V 40 ms).
// ---------------------------------------------------------------------------
const MAHAIM_TCL = 340;
const mahaimBeat = (v) => {
  const m = v - 40;  // Mahaim potential on the lateral annulus, 40 ms before V
  const hRetro = v + 15; // His retrogradely activated
  const aRetro = hRetro + 105; // Concentric retrograde A (His catheter)
  return merge(surfaceBeat(v, { wide: true }), {
    'abl-d': [
      ev('A', v + 150 - MAHAIM_TCL, 0.4, 5),   // local lateral annulus A of the previous cycle's retrograde activation
      ev('M', m, 0.75, 3),                     // sharp Mahaim potential (ablation target)
      ev('V', v, 0.8, 6)                       // local ventricular potential (M-V = 40 ms)
    ],
    hra: [ev('A', aRetro + 25, 0.8), far('V', v + 25, 0.3)],
    'his-d': [ev('V', v, 0.85), ev('H', hRetro, 0.45, 4), ev('A', aRetro, 0.6)],
    'cs-910': [ev('A', aRetro + 15, 0.7), far('V', v + 20, 0.35)],
    'cs-12': [ev('A', aRetro + 45, 0.65), far('V', v + 25, 0.35)],
    rv: [ev('V', v - 10, 0.95)] // RV apex early due to right fascicular insertion
  });
};

// ---------------------------------------------------------------------------
// 2. Rate-dependent (decremental) right atrioventricular pathway, after Handbook Tracing 5.8.
// HRA drive S1S1 600 ms (AH 63, S-delta 142: subtle preexcitation), S2 300 ms (AH 93, S-delta 155:
// the pathway slows less than the node, so preexcitation grows), a His extrasystole (narrow, no delta:
// the non-preexcited reference), then an ectopic beat from the pathway itself: fully preexcited,
// horizontal axis, RV apical EGM 20 ms after the QRS onset (atrioventricular rather than
// atriofascicular insertion), conducted up the node to the atria after a retrograde His.
// Handbook numbers; the other timings are teaching values.
// ---------------------------------------------------------------------------
const CH_DECREMENTAL = ['ecg-ii', 'ecg-v1', 'hra', 'his-p', 'his-d', 'rv'];
const decrementalPaced = (s, ah, sDelta) => {
  const h = s + 40 + ah;
  const vN = h + 45;
  const d = s + sDelta;                     // delta onset: the pathway's ventricular activation
  const pre = Math.max(0, Math.min(1, (vN - d) / 120));
  const peak = Math.min(vN, d + 45);
  return {
    'ecg-ii': [mono('P', s + 15, 0.22, 10), mono('delta', d, 0.1 + 0.2 * pre, 7), ev('V', peak, 0.9 - 0.4 * pre, pre >= 0.5 ? 14 : 9)],
    'ecg-v1': [mono('delta', d, -(0.1 + 0.15 * pre), 7), ev('V', peak, -0.5 - 0.3 * pre, pre >= 0.5 ? 14 : 9)],
    hra: [ev('S', s, 0.5, 2), ev('A', s + 5, 0.8), far('V', d + 10, 0.22)],
    'his-p': [ev('A', s + 38, 0.6), ev('H', h, 0.35, 4), ev('V', Math.min(vN, d + 30), 0.7, 6)],
    'his-d': [ev('A', s + 40, 0.35), ev('H', h, 0.75, 4), ev('V', Math.min(vN, d + 30), 0.9)],
    rv: [ev('V', Math.min(vN - 5, d + 20), 0.9)]
  };
};
const hisExtrasystole = (h) => merge(surfaceBeat(h + 45), {
  hra: [far('V', h + 55, 0.22)],
  'his-p': [ev('H', h, 0.35, 4), ev('V', h + 45, 0.7, 6)],
  'his-d': [ev('H', h, 0.75, 4), ev('V', h + 45, 0.9)],
  rv: [ev('V', h + 40, 0.9)]
});
const pathwayEctopic = (q) => ({
  // Fully preexcited, horizontal axis: low positive II, deep negative V1.
  'ecg-ii': [mono('delta', q, 0.25, 7), ev('V', q + 45, 0.35, 14)],
  'ecg-v1': [mono('delta', q, -0.25, 7), ev('V', q + 45, -0.85, 14)],
  rv: [ev('V', q + 20, 0.9)],
  'his-d': [ev('V', q + 30, 0.9), ev('H', q + 60, 0.45, 4), ev('A', q + 120, 0.35)],
  'his-p': [ev('V', q + 30, 0.7, 6), ev('H', q + 60, 0.3, 4), ev('A', q + 118, 0.6)],
  hra: [far('V', q + 15, 0.22), ev('A', q + 145, 0.8)]
});

// ---------------------------------------------------------------------------
// 3. Supernormal conduction (Ho 2019 figs 22-1 and 22-2)
// Baseline rhythm: sinus with Right Bundle Branch Block (RBBB, wide QRS = 140 ms).
// P-P = 800 ms.
// At t = 1180 ms, a critically timed PAC (coupling interval = 380 ms) arrives
// exactly during the supernormal period of the right bundle branch.
// The right bundle, blocked at the sinus rate, conducts this one impulse: the QRS
// narrows, with the same HV (no equal bilateral bundle delay).
// ---------------------------------------------------------------------------
const supernormalSinusRbbb = (t) => {
  const aHis = t + 35;
  const h = aHis + 80;
  const v = h + 45;
  return merge(surfaceBeat(v, { p: t, wide: true }), {
    hra: [ev('A', t, 0.9), far('V', v + 15, 0.25)],
    'his-p': [ev('A', aHis - 3, 0.6), ev('H', h, 0.35, 4), ev('V', v, 0.7)],
    'his-d': [ev('A', aHis, 0.35), ev('H', h, 0.75, 4), ev('V', v, 0.9)],
    'cs-910': [ev('A', t + 45, 0.8), far('V', v + 20, 0.35)],
    'cs-56': [ev('A', t + 60, 0.7), far('V', v + 22, 0.35)],
    'cs-12': [ev('A', t + 75, 0.7), far('V', v + 25, 0.35)],
    rv: [ev('V', v + 35, 0.9)] // Delayed RV activation in RBBB
  });
};

const supernormalNarrowBeat = (t) => {
  const aHis = t + 40;
  const h = aHis + 105; // Decremental AH on premature beat
  const v = h + 45;     // Normal HV
  return merge(surfaceBeat(v, { p: t, wide: false }), { // narrow QRS: the right bundle conducts
    hra: [ev('A', t, 0.9), far('V', v + 10, 0.25)],
    'his-p': [ev('A', aHis - 3, 0.6), ev('H', h, 0.35, 4), ev('V', v, 0.7)],
    'his-d': [ev('A', aHis, 0.35), ev('H', h, 0.75, 4), ev('V', v, 0.9)],
    'cs-910': [ev('A', t + 45, 0.8), far('V', v + 15, 0.35)],
    'cs-56': [ev('A', t + 60, 0.7), far('V', v + 18, 0.35)],
    'cs-12': [ev('A', t + 75, 0.7), far('V', v + 20, 0.35)],
    rv: [ev('V', v - 5, 0.9)] // Normal simultaneous RV activation
  });
};

const recordings = {};

recordings['ap-mahaim'] = {
  id: 'ap-mahaim', mechanism: 'mahaim-antidromic', windowMs: 2200, channels: CH_MAHAIM,
  events: merge(
    mahaimBeat(200),
    mahaimBeat(540),
    mahaimBeat(880),
    mahaimBeat(1220),
    mahaimBeat(1560),
    mahaimBeat(1900)
  ),
  markers: [
    { t: 540, label: { tr: 'Antidromik taşikardi (LBBB morfolojisi, TCL 340 ms)', en: 'Antidromic tachycardia (LBBB morphology, TCL 340 ms)' } },
    { t: 840, label: { tr: 'ABL: Triküspit anulusunda keskin M potansiyeli (M-V 40 ms)', en: 'ABL: Sharp M potential on tricuspid annulus (M-V 40 ms)' } }
  ],
  calipers: [
    cal('TCL', ref('rv', 'V', 0), ref('rv', 'V', 1), 'rv'),
    cal('M-V', ref('abl-d', 'M', 2), ref('abl-d', 'V', 2), 'abl-d'),
    cal('V-A (retrograd)', ref('his-d', 'V', 2), ref('his-d', 'A', 2), 'his-d')
  ],
  derivedMeasurements: []
};

recordings['ap-decremental-av'] = {
  id: 'ap-decremental-av', mechanism: 'ap-decremental-av', windowMs: 2400, channels: CH_DECREMENTAL,
  events: merge(
    decrementalPaced(150, 63, 142),
    decrementalPaced(750, 63, 142),
    decrementalPaced(1050, 93, 155),
    hisExtrasystole(1550),
    pathwayEctopic(2000)
  ),
  markers: [
    { t: 150, label: { tr: 'HRA S1S1 600 ms: hafif preeksitasyon', en: 'HRA S1S1 600 ms: subtle preexcitation' } },
    { t: 1050, label: { tr: 'S2 300 ms: AH ve S-delta uzar, preeksitasyon artar', en: 'S2 300 ms: AH and S-delta lengthen, more preexcitation' } },
    { t: 1550, label: { tr: 'His ekstrasistolü: preeksite olmayan referans', en: 'His extrasystole: non-preexcited reference' } },
    { t: 2000, label: { tr: 'Yol ektopisi: tam preeksite, RV apeks QRS\'ten 20 ms sonra', en: 'Pathway ectopic: fully preexcited, RV apex 20 ms after the QRS' } }
  ],
  calipers: [
    cal('S1S1', ref('hra', 'S', 0), ref('hra', 'S', 1), 'hra'),
    cal('S1S2', ref('hra', 'S', 1), ref('hra', 'S', 2), 'hra'),
    cal('A1H1', ref('his-d', 'A', 1), ref('his-d', 'H', 1), 'his-d'),
    cal('A2H2', ref('his-d', 'A', 2), ref('his-d', 'H', 2), 'his-d'),
    cal('S1-delta', ref('hra', 'S', 1), ref('ecg-ii', 'delta', 1), 'ecg-ii'),
    cal('S2-delta', ref('hra', 'S', 2), ref('ecg-ii', 'delta', 2), 'ecg-ii'),
    cal('QRS-RV (ektopik)', ref('ecg-ii', 'delta', 3), ref('rv', 'V', 4), 'rv')
  ],
  derivedMeasurements: [
    { label: 'ΔAH', subtract: ['A2H2', 'A1H1'] },
    { label: 'ΔS-delta', subtract: ['S2-delta', 'S1-delta'] }
  ]
};

recordings['ep-supernormality'] = {
  id: 'ep-supernormality', mechanism: 'sinus', windowMs: 2600, channels: CH_SVT,
  events: merge(
    supernormalSinusRbbb(100),
    supernormalSinusRbbb(900),
    supernormalNarrowBeat(1280), // Critically timed PAC at supernormal period
    supernormalSinusRbbb(2000)
  ),
  markers: [
    { t: 900, label: { tr: 'Temel ritim: Sinüs + Sağ Dal Bloğu (Geniş QRS)', en: 'Baseline: Sinus + Right Bundle Branch Block (Wide QRS)' } },
    { t: 1280, label: { tr: 'Erken atriyal atım süpernormal pencerede: QRS daralır, HV aynı', en: 'Premature atrial beat in the supernormal window: narrow QRS, same HV' } }
  ],
  calipers: [
    cal('P-P (Sinüs)', ref('ecg-ii', 'P', 0), ref('ecg-ii', 'P', 1), 'ecg-ii'),
    cal('P1-P2 (PAC)', ref('ecg-ii', 'P', 1), ref('ecg-ii', 'P', 2), 'ecg-ii'),
    cal('H1H2', ref('his-d', 'H', 1), ref('his-d', 'H', 2), 'his-d'),   // the coupling that reaches the bundle (gap check, Handbook 2.6A)
    cal('HV', ref('his-d', 'H', 2), ref('his-d', 'V', 2), 'his-d')
  ],
  derivedMeasurements: []
};

// ---------------------------------------------------------------------------
// 4. Slow-Fast AVNRT with a bystander concealed nodoventricular pathway (cNVP).
// V-on-His tachycardia (TCL = 360 ms) induced after an AH jump.
// A His-refractory RV PVC at coupling 280 ms (S = 790, RV V = 795) leaves the
// committed H unchanged (H1-H2 = 360 ms) while conducting up the cNVP (TVA ->
// upper LIE/FP junction) to produce Reset Sequence A -> H:
//   - A advances first by 10 ms (A2-A3 = 350 ms) while H2-H3 stays 360 ms
//     (compensatory RV V2-V3 = 440 ms = 720 - 280 ms).
//   - After descending the slow pathway, the next H advances by 20 ms
//     (H3-H4 = 340 ms, RV V3-V4 = 350 ms), and A3-A4 returns to 360 ms.
// ---------------------------------------------------------------------------
const concentricA = (baseV, extra = {}) => Object.fromEntries(
  Object.entries(A_TYPICAL).map(([ch, dt]) => [ch, [ev('A', baseV + dt, 0.7, 5, extra)]])
);
recordings['avnrt-bystander-cnvp'] = {
  id: 'avnrt-bystander-cnvp',
  mechanism: 'avnrt-bystander-cnvp',
  windowMs: 1850,
  channels: CH_SVT,
  events: onlyChannels(merge(
    // Beat 0 & Beat 1: baseline V-on-His S-F AVNRT (TCL 360 ms)
    svtBeat(160, A_TYPICAL),
    svtBeat(520, A_TYPICAL),
    // Beat 2: His-refractory RV PVC at 280 ms coupling (RV V1 = 515 -> RV V2 = 795); H2 = 835 unmoved
    surfaceBeat(815, { wide: true }),
    {
      rv: [ev('S', 790, 0.5, 2), ev('V', 795, 0.9)],
      'his-p': [ev('H', 835, 0.3, 4, { antegrade: true }), far('V', 855, 0.5, 10)],
      'his-d': [ev('H', 835, 0.7, 4, { antegrade: true }), far('V', 855, 0.6, 10)],
      'cs-910': [far('V', 858, 0.4, 10)],
      'cs-56': [far('V', 862, 0.4, 10)],
      'cs-12': [far('V', 866, 0.4, 10)]
    },
    concentricA(880),
    // Beat 3: H3 = 1195 on time (H2-H3 = 360 ms, RV V2-V3 = 440 ms), while A3 advances 10 ms via cNVP (A2-A3 = 350 ms)
    svtBeat(1240, {}),
    concentricA(1230, { ladderOrigin: 'cnvp' }),
    // Beat 4: H4 = 1535 advances 20 ms via SP (H3-H4 = 340 ms, RV V3-V4 = 350 ms), A3-A4 returns to 360 ms
    surfaceBeat(1580),
    {
      'his-p': [ev('H', 1535, 0.3, 4), ev('V', 1580, 0.7, 6)],
      'his-d': [ev('H', 1535, 0.7, 4), ev('V', 1580, 0.9)],
      'cs-910': [far('V', 1595, 0.4, 8)],
      'cs-56': [far('V', 1599, 0.4, 8)],
      'cs-12': [far('V', 1603, 0.4, 8)],
      rv: [ev('V', 1585, 0.9)]
    },
    concentricA(1590)
  ), CH_SVT),
  markers: [
    { t: 790, label: { tr: 'S: His-refrakter PVC (280 ms)', en: 'S: His-refractory PVC (280 ms)' } },
    { t: 1285, label: { tr: 'Önce A reset (350 ms · −10 ms)', en: 'A resets first (350 ms · −10 ms)' } },
    { t: 1535, label: { tr: 'Sonra H reset (340 ms · −20 ms)', en: 'Then H resets (340 ms · −20 ms)' } }
  ],
  calipers: [
    cal('TCL', ref('hra', 'A', 0), ref('hra', 'A', 1), 'hra'),
    cal('PVC (V-V)', ref('rv', 'V', 1), ref('rv', 'V', 2), 'rv'),
    cal('A-A (reset)', ref('hra', 'A', 2), ref('hra', 'A', 3), 'hra'),
    cal('H-H (PVC)', ref('his-d', 'H', 2), ref('his-d', 'H', 3), 'his-d'),
    cal('H-H (reset)', ref('his-d', 'H', 3), ref('his-d', 'H', 4), 'his-d'),
    cal('V-V (komp.)', ref('rv', 'V', 2), ref('rv', 'V', 3), 'rv'),
    cal('V-V (reset)', ref('rv', 'V', 3), ref('rv', 'V', 4), 'rv')
  ],
  derivedMeasurements: [
    { label: 'ΔA', subtract: ['A-A (reset)', 'TCL'] },
    { label: 'ΔH', subtract: ['H-H (reset)', 'TCL'] }
  ]
};

/** Fresh copy so caliper/recorder callers cannot mutate other examples. */
export function atypicalPhenomenaRecording(id) {
  return recordings[id] ? structuredClone({ markers: [], ...recordings[id] }) : null;
}

export function atypicalPhenomenaMeasurements(recording) {
  if (!recording) return {};
  const values = Object.fromEntries(recording.calipers.map((c) => [c.label, measure(recording, c)]));
  for (const { label, subtract: [a, b] } of recording.derivedMeasurements || []) {
    values[label] = values[a] == null || values[b] == null ? null : values[a] - values[b];
  }
  return values;
}

/**
 * Before calling it supernormal (Handbook 2.6A-B, pp. 43-46): the gap phenomenon, a change in the preceding
 * cycle length and peeling back refractoriness explain most 'paradoxical' conduction; true supernormality is a
 * basic-laboratory finding, very hard to prove clinically. Each item ends with the reading on this strip
 * (H1H2 410 ms against the 800 ms sinus H-H, constant preceding P-P, no tachycardia or PVC).
 */
export const SUPERNORMAL_CAVEAT = Object.freeze({
  tr: Object.freeze({
    title: 'Süpernormal demeden önce (el kitabı 2.6A-B, s. 43-46)',
    items: Object.freeze([
      'Boşluk (gap) fenomeni, beklenmedik iletimin açık ara en sık açıklamasıdır: proksimal yapıdaki (AV düğüm) gecikme, daha kısa bir kuplajın distal yapıya daha uzun bir kuplajla ulaşmasını sağlayabilir; bu yüzden P1-P2 değil H1H2 ölçülür. Burada erken atımın AH\'si 25 ms uzar ve H1H2 410 ms olur; ama sağ dal 800 ms\'lik sinüs H-H\'sinde bloke kaldığı için gap bu iletimi açıklamaz.',
      'Önceki siklus uzunluğundaki bir değişiklik refrakterliği kısaltır; bu son derece sık bir açıklamadır (Trase 2.4a). Burada erken atımdan önceki siklus sinüs siklusuyla aynıdır (P-P 800 ms).',
      'Refrakterliğin geri çekilmesi (peeling back): taşikardi sırasında kendini sürdüren dal bloğu bir ventriküler erken atımla sonlanabilir (Trase 6.5b). Burada taşikardi ve ventriküler erken atım yoktur.',
      'Gerçek süpernormal iletim temel laboratuvarda tanımlanmış, klinik pratikte kanıtlanması çok zor bir fenomendir: repolarizasyon sırasında (faz III) uyarılabilirliğin ve iletimin daha iyi olduğu kısa bir pencere. Ancak öteki açıklamalar dışlandıktan sonra düşünülür.'
    ])
  }),
  en: Object.freeze({
    title: 'Before calling it supernormal (Handbook 2.6A-B, pp. 43-46)',
    items: Object.freeze([
      'The gap phenomenon is by far the most common explanation of apparently paradoxical conduction: delay in a proximal structure (the AV node) can let a shorter coupling interval reach the distal structure with a longer one, so the H1H2 is measured, not the P1-P2. Here the premature beat\'s AH lengthens by 25 ms and the H1H2 is 410 ms; but the right bundle stays blocked at the 800 ms sinus H-H, so a gap does not explain this conduction.',
      'A change in the preceding cycle length shortens refractoriness; this is an extremely common explanation (Tracings 2.4a). Here the cycle before the premature beat equals the sinus cycle (P-P 800 ms).',
      'Peeling back refractoriness: a self-sustained bundle branch block during tachycardia can be terminated by a premature ventricular complex (Tracing 6.5b). Here there is no tachycardia and no premature ventricular complex.',
      'True supernormal conduction is a phenomenon described in the basic laboratory and very difficult to prove in clinical practice: a brief window during repolarization (phase III) in which excitability and conduction are improved. It is considered only after the other explanations are excluded.'
    ])
  })
});
const withCaveat = (text, lang) => `${text} ${SUPERNORMAL_CAVEAT[lang].title}: ${SUPERNORMAL_CAVEAT[lang].items.join(' ')}`;

export const ATYPICAL_PHENOMENA_TEXT = Object.freeze({
  'ap-mahaim': {
    tr: 'Mahaim (atriyofasiküler) yol ve M potansiyeli (Ho 2019, Şekil 11-20 ve 12-22; Sternick): Atriyofasiküler yol çoğunlukla lateral triküspit anulustan çıkar, sağ dalın distaline ya da yakınına girer; yalnız antegrad ve dekremental iletir. Sinüs ritminde preeksitasyon çok az ya da hiç olmayabilir, atriyal pacing ile ortaya çıkar. Antidromik taşikardide uyarı yoldan sağ dala iner (LBBB morfolojisi), sağ dal, His ve AV düğümden geri çıkar: His V başlangıcından sonra gelir (burada V-H 15 ms), atriyal aktivasyon konsantriktir. Ablasyon kateteri lateral triküspit anulusta, atriyal giriş yerinde, A ile V arasında keskin bir Mahaim potansiyeli (M, His benzeri potansiyel) kaydeder (burada M-V 40 ms). Ablasyon genellikle bu atriyal giriş yerinde yapılır.',
    en: 'Mahaim (atriofascicular) pathway and M potential (Ho 2019, figs 11-20 and 12-22; Sternick): an atriofascicular pathway usually arises from the lateral tricuspid annulus and inserts into or near the distal right bundle; it conducts only antegradely and decrementally. Pre-excitation in sinus rhythm may be minimal or absent and appears with atrial pacing. In antidromic tachycardia the impulse descends the pathway into the right bundle (LBBB morphology) and returns up the right bundle, His and AV node: the His follows the V onset (here V-H 15 ms) and atrial activation is concentric. At the lateral tricuspid annulus, the atrial insertion, the ablation catheter records a sharp Mahaim potential (M, a His-like potential) between the A and the V (here M-V 40 ms). Ablation usually targets this atrial insertion.',
    source: ATYPICAL_PHENOMENA_SOURCE
  },
  'ap-decremental-av': {
    tr: 'Hıza bağımlı atriyoventriküler yol (el kitabı 5.8A-B, Trase 5.8): HRA sürüşünde (S1S1 600 ms) QRS hafif preeksitedir; His ekstrasistolü preeksite olmayan referanstır. S2 300 ms ile AH 63\'ten 93 ms\'ye uzar (düğüm gecikmesi); S-delta da yoldaki hafif gecikmeyle 142\'den 155 ms\'ye uzar, ama düğümden az, bu yüzden QRS daha preeksite olur. Son atım yolun kendisinden çıkan bir ektopidir: tam preeksitedir, aksı sol değil yataydır, RV apeks EGM QRS başlangıcından yaklaşık 20 ms sonradır ve atriyumlara düğümden geri iletilir (öncesinde olası retrograd His). Bu bulgular atriyofasiküler değil atriyoventriküler bağlantıyı düşündürür: atriyofasiküler yol RV apeksi yakınında sağ dala girer, preeksite QRS sol akslı LBBB\'ye benzer ve en erken aktivasyon RV apekstedir; hıza bağımlı atriyoventriküler yol anulusa girer, QRS yola göre değişir ve RV apeks görece geç aktive olur. Adlandırma: yolların çok büyük kısmı atriyoventrikülerdir; nadir tipler atriyofasiküler (bunların en sık görüleni), atriyo-His (AV düğüm ve His\'i atlar), nodoventriküler (AV düğümden ventrikül miyokardına) ve son derece nadir fasikülo-ventrikülerdir (dal sisteminden miyokardın bir bölümünü erken aktive eder). Hıza bağımlı preeksitasyon yapan bağlantılara sık "Mahaim lifi" denir, ama eponim yerine anatomik ad tercih edilir: Mahaim bu fizyolojiyi nodoventriküler bağlantıya bağlamıştı; ablasyon döneminde nedenin genellikle düğümden uzakta atriyumdan çıkan bir yol (atriyofasiküler ya da atriyoventriküler) olduğu anlaşıldı.',
    en: 'Rate-dependent atrioventricular pathway (Handbook 5.8A-B, Tracing 5.8): during the HRA drive (S1S1 600 ms) the QRS is subtly preexcited; the His extrasystole is the non-preexcited reference. With S2 at 300 ms the AH lengthens from 63 to 93 ms (nodal delay); the S-delta also lengthens, from 142 to 155 ms, with slight delay in the pathway, but less than in the node, so the QRS becomes more preexcited. The last beat is an ectopic arising from the pathway itself: fully preexcited, with a horizontal rather than left axis, the RV apical EGM about 20 ms after the QRS onset, conducted up the node to the atria (possibly preceded by a retrograde His). These features suggest an atrioventricular rather than atriofascicular connection: an atriofascicular pathway inserts into the right bundle near the RV apex, its preexcited QRS resembles LBBB with a left axis and the earliest activation is at the RV apex; a rate-dependent atrioventricular pathway inserts at the annulus, the QRS depends on its location and the RV apex is activated relatively late. Nomenclature: the overwhelming majority of pathways are atrioventricular; the unusual variants are atriofascicular (the most frequent of them), atrio-His (bypassing the AV node and the His bundle), nodoventricular (from the AV node to the ventricular myocardium) and the exceptionally rare fasciculoventricular (from the bundle branches, activating part of the ventricle early). Connections with rate-dependent preexcitation are often called "Mahaim fibers", but an anatomical description is preferred to the eponym: Mahaim ascribed the physiology to a nodoventricular connection, and catheter ablation showed the cause is usually a pathway arising in the atrium well away from the node (atriofascicular or atrioventricular).',
    source: ATYPICAL_PHENOMENA_SOURCE
  },
  'avnrt-bystander-cnvp': {
    tr: 'Seyirci gizli nodoventriküler yollu (cNVP) yavaş–hızlı AVNRT (Reset dizilimi: A → H): AH jump sonrası indüklenen V-on-His (kısa VA, TCL 360 ms) taşikardide 280 ms kuplajla verilen His-refrakter RV PVC (H–H 360 ms, değişmemiş), konsentrik atriyal sırayı bozmadan önce bir sonraki A\'yı 10 ms erkene çeker (A–A 350 ms). His refrakterken reset gelişmesi, aksesuar yolsuz saf S–F AVNRT\'yi dışlar ve His\'i atlayan retrograd bir nodoventriküler yol (cNVP) varlığını kanıtlar. Kritik ayırt edici nokta reset sırasıdır (A → H): A hemen 350 ms\'ye kısalırken o vurudaki H zamanında kalır (H–H 360 ms, RV V–V 440 ms); erken uyarı ancak yavaş yoldan (SP: LIE → RIE → CN → H) indikten sonra bir sonraki H\'yi 20 ms erkene çeker (H–H 340 ms, RV V–V 350 ms). Bazal devre S–F AVNRT\'dir (SP antegrad, FP retrograd); TVA\'dan üst LIE/FP kavşağına uzanan cNVP seyircidir (bystander). Daha sıkı kuplajlı His-refrakter PVC (ör. 230 ms) nodoventriküler ORT\'den ayırımda ek kanıt sağlar; kür için TVA\'daki cNVP ablasyonu yerine RIE\'de yavaş yol (SP) ablasyonu gerekir.',
    en: 'Slow–fast AVNRT with a bystander concealed nodoventricular pathway (cNVP; Reset sequence: A → H): during V-on-His tachycardia (short VA, TCL 360 ms) induced after an AH jump, a His-refractory RV PVC at 280 ms coupling leaves the committed His unmoved (H–H 360 ms) yet advances the next concentric A by 10 ms (A–A 350 ms). Resetting while the His is refractory excludes pure S–F AVNRT without an accessory pathway and proves a retrograde nodoventricular connection (cNVP) bypassing the His. The key pattern is the A → H reset sequence: A advances first (350 ms) while the concurrent committed H stays on time (H–H 360 ms, compensatory RV V–V 440 ms); only after descending the slow pathway (SP: LIE → RIE → CN → H) does the subsequent H advance by 20 ms (H–H 340 ms, RV V–V 350 ms). The baseline circuit is S–F AVNRT (antegrade SP, retrograde FP) with the cNVP from TVA to the upper LIE/FP junction acting as a bystander. Tighter His-refractory PVCs (e.g. 230 ms) further separate bystander cNVP from nodoventricular ORT; curative ablation targets the SP at RIE rather than the cNVP at TVA.',
    source: ATYPICAL_PHENOMENA_SOURCE
  },
  'ep-supernormality': {
    tr: withCaveat('Süpernormal iletim (Ho 2019, Şekil 22-1 ve 22-2): Süpernormalite, toparlanmanın sonundaki kısa bir pencerede, normalde eşik altında kalacak bir uyarının beklenmedik biçimde iletilmesi ya da uyarım yapmasıdır. Bu pencerede membran potansiyeli dinlenim düzeyine henüz tam inmemiştir, eşiğe daha yakındır; bu yüzden daha zayıf bir uyarı yeter. Temel ritim sağ dal bloklu sinüs ritmidir (P-P 800 ms). Repolarizasyonun sonuna denk gelen erken bir atriyal atım (P1-P2 380 ms) sağ dalın süpernormal penceresine düşer ve sağ dal bu atımı iletir: QRS daralır. HV uzamaz (45 ms); bu, daralmanın sol dalda eşit gecikmeden kaynaklanmadığını gösterir. Daha erken ya da daha geç gelen atımlar sağ dal bloğuyla iletilir.', 'tr'),
    en: withCaveat('Supernormal conduction (Ho 2019, figs 22-1 and 22-2): supernormality is a brief period at the end of recovery during which an otherwise subthreshold impulse unexpectedly conducts or excites. In that window the membrane has not yet returned fully to its resting level and lies closer to threshold, so a weaker stimulus suffices. The underlying rhythm is sinus with right bundle branch block (P-P 800 ms). A premature atrial beat at the end of repolarization (P1-P2 380 ms) falls into the supernormal window of the right bundle and the right bundle conducts it: the QRS narrows. The HV does not lengthen (45 ms), which shows the narrowing is not due to an equal delay in the left bundle. Earlier or later beats conduct with right bundle branch block.', 'en'),
    source: ATYPICAL_PHENOMENA_SOURCE
  }
});
