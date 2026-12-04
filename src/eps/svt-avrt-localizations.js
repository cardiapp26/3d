import { svtBeat, pacedBeat, merge, ev } from './ep-beats.js';
import { ref, cal, measure } from './ep-caliper.js';

// Designed activation delays after His-d V, not patient measurements.
// All locations use the same TCL to isolate differences in atrial sequence.
// HRA is not a local right annular electrode; Halo and ABL supply that detail.
export const AVRT_LOCALIZATIONS = Object.freeze([
  {
    id: 'avrt-left-anterolateral', names: ['Sol anterolateral', 'Left anterolateral'], earliest: 'cs-12',
    offsets: { 'abl-d': 85, 'cs-12': 90, 'cs-34': 104, 'cs-56': 119, 'cs-78': 133, 'cs-910': 148, 'his-p': 145, 'his-d': 147, hra: 160 },
    notes: ['Boston sunumu slayt 7–8 ile karşılaştırma: distal CS erken, proksimale doğru gecikiyor. Bu tasarlanmış CS dizilimi anterolateral ile lateral girişi tek başına ayıramaz; annüler haritalama gerekir.', 'Comparison with Boston slides 7–8: distal CS is early, with delays toward proximal CS. This designed sequence alone cannot separate anterolateral from lateral insertion; annular mapping is required.']
  },
  {
    id: 'avrt-left-posterolateral', names: ['Sol posterolateral', 'Left posterolateral'], earliest: 'cs-34',
    offsets: { 'abl-d': 85, 'cs-34': 90, 'cs-12': 102, 'cs-56': 105, 'cs-78': 121, 'cs-910': 137, 'his-p': 145, 'his-d': 147, hra: 160 },
    notes: ['Boston sunumu slayt 6 ile karşılaştırma: bu kurguda CS 3-4 erken, iki yöne yayılım var. Posterior CS 5-6 ve anterolateral distal CS örnekleriyle karşılaştırın. Elektrot yerleşimi ve oblik girişler nedeniyle çift numarası evrensel lokalizasyon ölçütü değildir.', 'Comparison with Boston slide 6: CS 3-4 is early in this design, with spread in both directions. Compare with posterior CS 5-6 and anterolateral distal CS examples. Electrode placement and oblique insertions prevent pair numbers from being universal localization criteria.']
  },
  {
    id: 'avrt-left-posterior', names: ['Sol posterior', 'Left posterior'], earliest: 'cs-56',
    offsets: { 'abl-d': 85, 'cs-56': 90, 'cs-34': 100, 'cs-78': 105, 'cs-12': 115, 'cs-910': 125, 'his-p': 138, 'his-d': 140, hra: 155 },
    notes: ['CS 5-6 erken; aktivasyon CS boyunca iki yöne yayılıyor. Sol lateral örnekteki distal CS başlangıcıyla karşılaştırın.', 'CS 5-6 is early; activation spreads in both directions along CS. Compare with the distal CS onset in the left lateral example.']
  },
  {
    id: 'avrt-right-lateral', names: ['Sağ lateral', 'Right lateral'], earliest: 'halo-56',
    offsets: { 'abl-d': 85, 'halo-56': 90, 'halo-78': 102, 'halo-34': 104, 'halo-910': 115, 'halo-12': 120, hra: 124, 'his-p': 128, 'his-d': 130, 'cs-910': 138, 'cs-78': 148, 'cs-56': 158, 'cs-34': 170, 'cs-12': 180 },
    notes: ['Sağ lateral annülüste lokal ABL ve Halo 5-6 erken. HRA lokal annüler elektrot değildir. CS proksimalden distale aktive oluyor.', 'Local ABL and Halo 5-6 are early on the right lateral annulus. HRA is not a local annular electrode. CS activates from proximal to distal.']
  },
  {
    id: 'avrt-right-posterolateral', names: ['Sağ posterolateral', 'Right posterolateral'], earliest: 'halo-12',
    offsets: { 'abl-d': 85, 'halo-12': 90, 'halo-34': 103, 'cs-910': 108, 'halo-56': 117, 'his-p': 128, 'his-d': 130, 'cs-78': 120, 'cs-56': 134, 'halo-78': 135, 'cs-34': 148, 'halo-910': 153, 'cs-12': 162, hra: 165 },
    notes: ['Alt lateral triküspit annülüste lokal ABL ve Halo 1-2 erken; proksimal CS de erken görünebilir. Inferior paraseptal örnekten ayrım için annüler haritalamayı karşılaştırın.', 'Local ABL and Halo 1-2 are early on the low lateral tricuspid annulus; proximal CS can also appear early. Compare annular mapping with the inferior paraseptal example.']
  },
  {
    id: 'avrt-midseptal', names: ['Midseptal', 'Midseptal'], earliest: 'his-p',
    offsets: { 'abl-d': 85, 'his-p': 100, 'his-d': 102, 'cs-910': 112, 'cs-78': 124, hra: 130, 'cs-56': 136, 'cs-34': 148, 'cs-12': 160 },
    notes: ['Lokal septal ABL, His atriyal sinyalinden önce geliyor. His/proksimal CS dizilimi para-Hisian yol ve AVNRT ile örtüşebilir; tek dizilim kesin yer tayini yapmaz.', 'Local septal ABL precedes the His atrial signal. His/proximal CS sequence can overlap with para-Hisian pathways and AVNRT; one sequence cannot establish the exact site.']
  }
].map((s) => Object.freeze({ ...s, offsets: Object.freeze(s.offsets), names: Object.freeze(s.names), notes: Object.freeze(s.notes) })));

export const AVRT_LOCALIZATION_SOURCE = 'https://pubmed.ncbi.nlm.nih.gov/3584720/';
const recordings = new Map(AVRT_LOCALIZATIONS.map((s) => {
  const events = merge(...[180, 580, 980, 1380].map((v) => svtBeat(v, s.offsets, { ablV: 0 })));
  const channels = ['ecg-ii', 'ecg-v1', 'hra', 'his-p', 'his-d', 'cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12',
    ...Object.keys(s.offsets).filter((ch) => ch.startsWith('halo-')), 'rv', 'abl-d'];
  const calipers = [cal('TCL', ref('his-d', 'V', 1), ref('his-d', 'V', 2)),
    cal('VA septal', ref('his-d', 'V', 1), ref('his-d', 'A', 1)),
    cal('VA local', ref('abl-d', 'V', 1), ref('abl-d', 'A', 1)),
    cal('VA earliest', ref('his-d', 'V', 1), ref('abl-d', 'A', 1), 'abl-d')];
  return [s.id, Object.freeze({ id: s.id, mechanism: 'avrt-orthodromic', windowMs: 1700, channels, events, calipers, markers: [] })];
}));
export const avrtLocalizationRecording = (id) => recordings.get(id) || null;

/*
 * Retrograde V extrastimulus by pathway location (Handbook 5.3, Tracings 5.3a-d): the last
 * beat of an RV drive train (S1) against a V extrastimulus (S2) that the node delays or blocks.
 * Drive and coupling intervals follow the tracings (inferior paraseptal S1S2 400 and the node-only
 * comparison are teaching choices); stimulus-to-A times are designed teaching values. A
 * non-decremental pathway keeps the S-A to its earliest A unchanged after S2 (delta 0); the node
 * lengthens it. Ladder origins are declared: the strips state known physiology.
 */
const VEX_PATHWAY_NOTE = ['Kateter konumları ve süreler örnek amaçlıdır; kesin lokalizasyon haritalama ve manevra gerektirir.', 'Illustrative catheter positions and timings; exact localization requires mapping and maneuvers.'];
export const V_EXTRA_LOCALIZATIONS = Object.freeze([
  {
    id: 'vex-left-lateral', names: ['V ekstrastimulus: sol lateral yol', 'V extrastimulus: left lateral pathway'], earliest: 'cs-12', s1s1: 400, s1s2: 340, origin: 'ap-left',
    s1: { 'cs-12': 110, 'cs-34': 122, 'cs-56': 134, 'cs-78': 146, 'cs-910': 158, 'his-p': 166, 'his-d': 168, hra: 185 },
    notes: ['En erken A hem sürüş atımında hem ekstrastimulustan sonra distal CS\'de (A*). S2 düğümde gecikir veya bloke olur ve yoldan yukarı çıkar; yol decremental olmadığı için en erken A\'ya S-A değişmez (fark 0). El kitabı 5.3, Trase 5.3a (S1S1 400, S1S2 340).', 'The earliest A is on the distal CS (A*) both on the drive beat and after the extrastimulus. S2 is delayed or blocked in the node and conducts up the pathway; the pathway does not decrement, so the S-A to the earliest A is unchanged (delta 0). Handbook 5.3, Tracing 5.3a (S1S1 400, S1S2 340).']
  },
  {
    id: 'vex-right-lateral', names: ['V ekstrastimulus: sağ serbest duvar yolu', 'V extrastimulus: right free wall pathway'], earliest: 'hra', s1s1: 600, s1s2: 380, origin: 'ap-ps',
    s1: { hra: 100, 'his-p': 140, 'his-d': 142, 'cs-910': 150, 'cs-78': 160, 'cs-56': 170, 'cs-34': 180, 'cs-12': 190 },
    notes: ['Yolun yakınında triküspit annülüste elektrot yok, ama sağ atriyal aktivasyon HRA\'da His ve CS\'den çok daha erken: sağ taraflı yola bağlı eksantrik aktivasyon. HRA en erken göründüğünde önce kateterlerin yerinden oynamadığı kontrol edilmelidir. S-A, S1 ve S2\'den sonra aynı. El kitabı 5.3, Trase 5.3b (S1S1 600, S1S2 380).', 'There is no electrode on the tricuspid annulus near the pathway, yet right atrial activation is much earlier at the HRA than at the His or in the CS: eccentric activation from a right-sided pathway. When the HRA looks earliest, first check that the catheters have not moved. The S-A is the same after S1 and S2. Handbook 5.3, Tracing 5.3b (S1S1 600, S1S2 380).']
  },
  {
    id: 'vex-inferior-paraseptal', names: ['V ekstrastimulus: inferior paraseptal (posteroseptal) yol', 'V extrastimulus: inferior paraseptal (posteroseptal) pathway'], earliest: 'cs-910', s1s1: 600, s1s2: 400, origin: 'ap-ps',
    s1: { 'cs-910': 105, 'his-p': 110, 'his-d': 112, 'cs-78': 118, 'cs-56': 130, hra: 135, 'cs-34': 142, 'cs-12': 154 },
    s2: { 'cs-910': 105, 'cs-78': 118, 'cs-56': 130, 'his-p': 140, 'his-d': 142, 'cs-34': 142, 'cs-12': 154, hra: 160 },
    notes: ['S2\'den sonra en erken A proksimal CS\'de ve S-A değişmiyor. S1\'den sonra His kanalındaki A neredeyse proksimal CS kadar erken; S2\'den sonra düğümdeki gecikme nedeniyle gecikiyor ve aktivasyon daha eksantrik oluyor (His S-A farkı > 0, en erken A farkı 0). Bu genellikle yolu gösterir, ama AV düğümün posterior retrograd çıkışı da benzer görünebilir; diferansiyel ventriküler pacing ayırır. El kitabı 5.3, Trase 5.3c (S1S1 600; S1S2 400 burada öğretim değeri).', 'After S2 the earliest A is on the proximal CS and its S-A does not change. After S1 the A on the His channel is almost as early as the proximal CS; after S2 it is delayed by nodal delay, so activation becomes more eccentric (His S-A delta > 0, earliest A delta 0). This usually means a pathway, but a posterior retrograde exit of the AV node can look similar; differential ventricular pacing separates them. Handbook 5.3, Tracing 5.3c (S1S1 600; S1S2 400 is a teaching value here).']
  },
  {
    id: 'vex-superior-paraseptal', names: ['V ekstrastimulus: superior paraseptal (anteroseptal) yol', 'V extrastimulus: superior paraseptal (anteroseptal) pathway'], earliest: 'his-d', s1s1: 500, s1s2: 300, origin: 'ap-ps',
    s1: { 'his-d': 90, 'his-p': 92, hra: 110, 'cs-910': 120, 'cs-56': 135, 'cs-12': 150 }, retroH: [50, 86],
    notes: ['Yol AV düğüme komşu. His elektrodunda S-A, S1 500 ve S2 300\'den sonra aynı (fark 0): çok kısa V1V2 aralığında bile decrement olmaması yolu düşündürür, başka testlerle doğrulanır (para-Hisian pacing). S1\'den sonraki erken çentik büyük olasılıkla retrograd His\'tir; S2\'den sonra retrograd His-Purkinje gecikmesi nedeniyle atriyal elektrogramın içine kaybolur. El kitabı 5.3, Trase 5.3d.', 'The pathway lies next to the AV node. At the His electrode the S-A is the same after S1 500 and S2 300 (delta 0): no decrement even at a very short V1V2 suggests a pathway, to be confirmed by other tests (para-Hisian pacing). The early deflection after S1 is probably a retrograde His; after S2 it disappears into the atrial electrogram because of retrograde His-Purkinje delay. Handbook 5.3, Tracing 5.3d.']
  },
  {
    id: 'vex-nodal', names: ['V ekstrastimulus: yol yok (AV düğüm)', 'V extrastimulus: no pathway (AV node)'], earliest: 'his-p', s1s1: 600, s1s2: 400, origin: 'avn-fast',
    s1: { 'his-p': 138, 'his-d': 140, 'cs-910': 150, hra: 160, 'cs-56': 170, 'cs-12': 185 }, decrement: 60,
    notes: ['Karşılaştırma: yol yok, retrograd iletim yalnız AV düğümden. Dizi konsantrik (His A en erken) ve S2\'den sonra aynı kalıyor, ama düğüm decremental olduğu için S-A uzuyor (fark > 0). Öğretim değerleri; el kitabı bu karşılaştırma için sayı vermez.', 'Comparison: no pathway, retrograde conduction over the AV node only. The sequence is concentric (His A earliest) and stays the same after S2, but the node decrements, so the S-A lengthens (delta > 0). Teaching values; the handbook gives no numbers for this comparison.']
  }
].map((s) => Object.freeze({ ...s, s1: Object.freeze(s.s1), s2: Object.freeze(s.s2 || (s.decrement ? Object.fromEntries(Object.entries(s.s1).map(([ch, t]) => [ch, t + s.decrement])) : s.s1)), names: Object.freeze(s.names), notes: Object.freeze([`${s.notes[0]} ${VEX_PATHWAY_NOTE[0]}`, `${s.notes[1]} ${VEX_PATHWAY_NOTE[1]}`]) })));

const vexBeat = (s, offsets, origin) => {
  const beat = pacedBeat(s, offsets);
  return Object.fromEntries(Object.entries(beat).map(([ch, list]) => [ch, list.map((e) => (e.type === 'A' ? { ...e, ladderOrigin: origin } : e))]));
};
const VEX_CHANNELS = Object.freeze(['ecg-ii', 'ecg-v1', 'hra', 'his-p', 'his-d', 'cs-910', 'cs-78', 'cs-56', 'cs-34', 'cs-12', 'rv']);
const vexRecordings = new Map(V_EXTRA_LOCALIZATIONS.map((s) => {
  const t1 = 150, t2 = t1 + s.s1s1, t3 = t2 + s.s1s2;
  const retroH = s.retroH ? { 'his-d': [ev('H', t2 + s.retroH[0], 0.35, 4), ev('H', t3 + s.retroH[1], 0.3, 4)] } : {};
  const events = merge(vexBeat(t1, s.s1, s.origin), vexBeat(t2, s.s1, s.origin), vexBeat(t3, s.s2, s.origin), retroH);
  const calipers = [cal('S1S2', ref('rv', 'S', 1), ref('rv', 'S', 2), 'rv'),
    cal('S-A His S1', ref('rv', 'S', 1), ref('his-d', 'A', 1), 'his-d'), cal('S-A His S2', ref('rv', 'S', 2), ref('his-d', 'A', 2), 'his-d'),
    cal('S-A earliest S1', ref('rv', 'S', 1), ref(s.earliest, 'A', 1), s.earliest), cal('S-A earliest S2', ref('rv', 'S', 2), ref(s.earliest, 'A', 2), s.earliest)];
  const markers = [{ t: t1, label: { tr: `S1 (${s.s1s1} ms)`, en: `S1 (${s.s1s1} ms)` } }, { t: t2, label: { tr: 'S1', en: 'S1' } }, { t: t3, label: { tr: `S2 (${s.s1s2} ms)`, en: `S2 (${s.s1s2} ms)` } }];
  const derivedMeasurements = [{ label: 'Delta S-A His', subtract: ['S-A His S2', 'S-A His S1'] }, { label: 'Delta S-A earliest', subtract: ['S-A earliest S2', 'S-A earliest S1'] }];
  const windowMs = t3 + Math.max(...Object.values(s.s2)) + 200;
  return [s.id, Object.freeze({ id: s.id, mechanism: s.origin === 'avn-fast' ? null : 'avrt-orthodromic', vExtra: true, windowMs, channels: [...VEX_CHANNELS], events, calipers, markers, derivedMeasurements })];
}));
export const vExtraRecording = (id) => vexRecordings.get(id) || null;

/** Caliper values of a V extrastimulus strip with the S2 minus S1 differences; {} for other recordings. */
export function vExtraMeasurements(recording) {
  if (!recording?.vExtra) return {};
  const values = Object.fromEntries(recording.calipers.map((c) => [c.label, measure(recording, c)]));
  for (const { label, subtract: [a, b] } of recording.derivedMeasurements) values[label] = values[a] == null || values[b] == null ? null : values[a] - values[b];
  return values;
}
