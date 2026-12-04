import { HV, ev, far, merge, mono, onlyChannels, sinusBeat, pacedBeat, surfaceBeat, svtBeat } from './ep-beats.js';
import { cal, ref } from './ep-caliper.js';

export const AP_ABLATION_SOURCE = 'https://doi.org/10.1016/j.hrthm.2025.02.023';
export const AP_ABLATION_EXAMPLES = [
  ['ap-map-antegrade', 'AP ablasyonu: erken lokal V ve delta kaybı', 'AP ablation: early local V and loss of delta'],
  ['ap-map-potential', 'AP haritalama: ayrı yol potansiyeli', 'AP mapping: discrete pathway potential'],
  ['ap-map-retrograde', 'AP ablasyonu: concealed yol, lokal VA ve RV pacing', 'AP ablation: concealed pathway, local VA and RV pacing']
];
export const AP_ABLATION_TEXT = {
  'ap-map-antegrade': {
    tr: 'Şekil 1 ilkelerine göre sağ posteroseptal antegrad yol örneği. İlk üç atımda ABL lokal V, delta başlangıcından 40 ms erken; birbirine yakın lokal A ve V, arada aktivite oluşturuyor. Ayrı AP potansiyeli gösterilmedi. Son üç atımda delta kayboluyor, nodal AH/HV iletimi sürüyor. Geçiş sentetik; makaledeki RF başlangıcından yaklaşık 2,5 saniye sonra kayıp süresi burada yeniden üretilmedi. Yazarın 25–30 ms erken lokal V tercihi evrensel başarı eşiği değildir.',
    en: 'Right posteroseptal antegrade pathway example based on Figure 1 principles. On the first three beats, local ABL V precedes delta onset by 40 ms; closely spaced local A and V produce intervening activity. No discrete AP potential is identified. On the last three beats, delta disappears and nodal AH/HV conduction persists. The transition is synthetic; the reported loss about 2.5 seconds after RF onset is not reproduced. The author’s preference for local V 25–30 ms early is not a universal success threshold.'
  },
  'ap-map-potential': {
    tr: 'Şekil 2 ilkelerine göre lokal A ile V arasına ayrı AP potansiyeli yerleştirildi; AP, delta başlangıcından 40 ms erken. AP etiketi bu öğretim örneğinin bilinen varsayımıdır, klinikte ayrı bir defleksiyon görmek kanıt değildir: pacing manevralarıyla doğrulama gerekir. Şekil 1’deki kesintisiz A–V aktivitesiyle karşılaştırın; her hedefte ayrı yol potansiyeli bulunmaz.',
    en: 'A discrete AP potential is placed between local A and V, following Figure 2 principles; AP precedes delta onset by 40 ms. The AP label is a known assumption of this teaching example, not proof from a clinical deflection: pacing maneuvers must validate it. Compare with continuous A–V activity in Figure 1; a discrete pathway potential is not present at every target.'
  },
  'ap-map-retrograde': {
    tr: 'Şekil 4 ilkelerine göre sol lateral concealed yol: ilk üç RV paced atımında lokal ABL VA 65 ms, RV S–ABL A 145 ms. Aradaki 80 ms, RV uyarımından sol annüler lokal V’ye geçişi içerir; S–A ile lokal VA aynı ölçüm değildir. Ablasyon sonrası üç atımda erken distal A kaybolur, daha geç His komşuluğu A öne geçer. Kalan nodal VA iletimi başarısızlık değildir; bu kısa kayıt kalıcı başarıyı kanıtlamaz. 60–70 ms lokal VA, makaledeki yavaş olmayan yollar için hedef tercihi; evrensel eşik değildir.',
    en: 'Left lateral concealed pathway following Figure 4 principles: on the first three RV paced beats, local ABL VA is 65 ms and RV S–ABL A is 145 ms. The intervening 80 ms includes transit from the RV stimulus to local left annular V; S–A and local VA are different measurements. After ablation, early distal A disappears and a later His-region A becomes earliest. Residual nodal VA conduction is not failure; this short strip does not prove durable success. Local VA 60–70 ms is a target preference for nonslow pathways in the paper, not a universal threshold.'
  }
};
const channels = ['ecg-ii', 'ecg-v1', 'hra', 'his-p', 'his-d', 'cs-910', 'cs-56', 'cs-12', 'rv', 'abl-d'];
function antegrade(t, potential = false, post = false) {
  const delta = post ? null : t + (potential ? 120 : 100);
  const beat = sinusBeat(t, { delta, ablA: 48, ablV: post ? 165 : (potential ? 100 : 60) });
  beat.rv = [ev('V', post ? t + 160 : delta + 20, 0.9)];
  beat['cs-56'] = [ev('A', t + 60, 0.7), far('V', post ? t + 180 : delta + 40, 0.4)];
  if (potential) beat['abl-d'].push(ev('AP', t + 80, 0.22, 3));
  return beat;
}
// All times designed, not digitized patient data. No RF dosing or catheter coordinates.
const recordings = new Map();
recordings.set('ap-map-antegrade', {
  id: 'ap-map-antegrade', mechanism: 'wpw-pattern', windowMs: 3700, channels,
  events: merge(...[150, 750, 1350, 1950, 2550, 3150].map((t, i) => antegrade(t, false, i >= 3))),
  markers: [{ t: 1850, label: { tr: 'Yol iletimi kaybı (şematik)', en: 'Pathway conduction loss (schematic)' } }],
  calipers: [cal('V local→delta', ref('abl-d', 'V'), ref('ecg-ii', 'delta')),
    cal('AH post', ref('his-d', 'A', 3), ref('his-d', 'H', 3)), cal('HV post', ref('his-d', 'H', 3), ref('his-d', 'V', 3))]
});
recordings.set('ap-map-potential', {
  id: 'ap-map-potential', mechanism: 'wpw-pattern', windowMs: 2100, channels,
  events: merge(...[150, 750, 1350].map((t) => antegrade(t, true))), markers: [],
  calipers: [cal('AP→delta', ref('abl-d', 'AP'), ref('ecg-ii', 'delta')), cal('A→AP local', ref('abl-d', 'A'), ref('abl-d', 'AP'))]
});
recordings.set('ap-map-retrograde', {
  id: 'ap-map-retrograde', mechanism: 'avrt-orthodromic', windowMs: 3400, channels,
  events: merge(...[150, 650, 1150, 1850, 2350, 2850].map((s, i) => {
    const post = i >= 3;
    const b = pacedBeat(s, post
      ? { 'his-p': 200, 'his-d': 202, 'cs-910': 215, 'cs-56': 235, 'cs-12': 250, 'abl-d': 245, hra: 240 }
      : { 'abl-d': 145, 'cs-12': 155, 'cs-56': 175, 'cs-910': 195, 'his-p': 205, 'his-d': 207, hra: 225 });
    b['abl-d'].push(ev('V', s + 80, 0.8));
    if (post) for (const list of Object.values(b)) for (const e of list) {
      if (e.type === 'A') e.ladderOrigin = 'avn-fast';
    }
    return b;
  })),
  markers: [{ t: 1700, label: { tr: 'Ablasyon sonrası (şematik)', en: 'After ablation (schematic)' } }],
  calipers: [cal('VA local pre', ref('abl-d', 'V'), ref('abl-d', 'A')),
    cal('S–A pre', ref('rv', 'S'), ref('abl-d', 'A')), cal('S–V local', ref('rv', 'S'), ref('abl-d', 'V')),
    cal('S–A His post', ref('rv', 'S', 3), ref('his-p', 'A', 3))]
});

// ---------------------------------------------------------------------------
// Site ranking (Handbook 8.5C-D, phase F39). Antegrade: a left lateral pathway mapped during HRA pacing that delays
// the node and maximizes preexcitation (Tracings 8.5c-i to 8.5c-iii): local V 30 ms after the earliest ventricular
// activation, 10 ms after it with a small initial unipolar r, 10 ms before the delta with near A-V fusion and a QS.
// Those three offsets and the DCS stimulus-V of 203 ms (Tracing 8.5c-iv) are the handbook's; every other time is a
// teaching value. preexcitedPacedBeat is shared with the two-pathway strips (ep-cases-dx2.js).
// ---------------------------------------------------------------------------
/** Stimulus-relative atrial times of HRA pacing; abl-d is the lateral mitral annulus (teaching values). */
export const PRE_SEQ = Object.freeze({ hra: 5, 'his-d': 45, 'cs-910': 70, 'cs-56': 110, 'cs-12': 150, 'abl-d': 155 });
export const PRE_DELTA = 175, AH_PACED = 140;   // stimulus to delta onset; AH lengthened by atrial pacing (teaching)
export const AP_MAP_LABELS = Object.freeze({ 'abl-d': 'Map D', 'abl-p': 'Map P', 'abl-uni': 'Uni', 'cs-910': 'PCS', 'cs-12': 'DCS', 'his-d': 'HBE' });
const uniV = (mv, r, rAt) => (r > 0 ? [mono('U', rAt, r, 5), mono('U', mv + 6, -0.7, 8)] : [mono('U', mv, -0.85, 9)]);
/**
 * HRA paced beat over a left pathway (delta: stimulus to delta onset, null when the pathway is blocked).
 * mapA/mapV: local A and V on the ablation catheter; dcsV: stimulus to DCS V while preexcited; uniR: height
 * of an initial unipolar r (0 gives a QS); deltaAmp: initial delta deflection in II (negative once it is lost).
 */
export function preexcitedPacedBeat(s, { delta = PRE_DELTA, deltaAmp = 0.3, mapA = PRE_SEQ['abl-d'], mapV, dcsV = 203, uniR = 0 }) {
  const h = s + PRE_SEQ['his-d'] + AH_PACED;
  const v = delta != null ? s + delta + 20 : h + HV;
  const surf = surfaceBeat(v, { p: s + 10, delta: delta != null ? s + delta : null });
  const cs = delta != null ? { 'cs-12': s + dcsV, 'cs-56': s + dcsV + 12, 'cs-910': s + dcsV + 25 } : { 'cs-910': v + 15, 'cs-56': v + 19, 'cs-12': v + 25 };
  const mv = s + mapV;
  return merge({ ...surf, 'ecg-ii': surf['ecg-ii'].map((e) => (e.type === 'delta' ? { ...e, amp: deltaAmp } : e)) },
    Object.fromEntries(Object.entries(cs).map(([ch, t]) => [ch, [ev('A', s + PRE_SEQ[ch], 0.75), far('V', t, 0.45, 6)]])), {
      hra: [ev('S', s, 0.5, 2), ev('A', s + PRE_SEQ.hra, 0.9), far('V', v + 10, 0.2)],
      'his-d': [ev('A', s + PRE_SEQ['his-d'], 0.35), ev('H', h, 0.6, 4), ev('V', delta != null ? s + delta + 40 : v, 0.8)],
      'abl-d': [ev('A', s + mapA, 0.6), ev('V', mv, 0.9)],
      'abl-p': [ev('A', s + mapA - 4, 0.4), ev('V', mv + 10, 0.6)],
      'abl-uni': [mono('U', s + mapA, -0.2, 5), ...uniV(mv, uniR, Math.min(mv - 8, s + (delta ?? mapV) + 5))]
    });
}
const CH_RANK_ANTE = ['ecg-ii', 'ecg-v1', 'hra', 'cs-910', 'cs-56', 'cs-12', 'abl-p', 'abl-d', 'abl-uni'];
const ANTE_SITES = Object.freeze({ near: { mapV: PRE_DELTA + 10, uniR: 0.15 }, far: { mapV: PRE_DELTA + 30, uniR: 0.4 }, good: { mapV: PRE_DELTA - 10, uniR: 0 } });
const anteSite = (site) => ({
  mechanism: 'wpw-pattern', windowMs: 1600, channels: CH_RANK_ANTE, channelLabels: AP_MAP_LABELS, markers: [],
  events: onlyChannels(merge(...[100, 600, 1100].map((s) => preexcitedPacedBeat(s, ANTE_SITES[site]))), CH_RANK_ANTE),
  calipers: [cal('delta → Map V', ref('ecg-ii', 'delta'), ref('abl-d', 'V')), cal('Map A → V', ref('abl-d', 'A'), ref('abl-d', 'V'))]
});
// Retrograde (Tracings 8.5d-ii/iii): a concealed posteroseptal pathway mapped during orthodromic AVRT, reference the
// proximal CS A. Poor site: A after the reference, small positive unipolar A, tiny V. Good site: larger V, continuous
// activity, A before the reference, negative unipolar A. Times are teaching values; 700 ms is the handbook's.
const ORT_TCL = 340, ORT_A = Object.freeze({ 'cs-910': 60, 'his-d': 75, hra: 110, 'cs-12': 125 });
const CH_RANK_PS = ['ecg-ii', 'ecg-v1', 'hra', 'his-d', 'cs-910', 'cs-12', 'rv', 'abl-d', 'abl-uni'];
const PS_SITES = Object.freeze({ good: { v: 25, vAmp: 0.8, a: 45, uniA: -0.5 }, poor: { v: 30, vAmp: 0.15, a: 70, uniA: 0.2 } });
const ortBeat = (v, site, retro = true) => {
  const m = PS_SITES[site];
  return merge(svtBeat(v, retro ? ORT_A : {}), {
    'abl-d': [ev('V', v + m.v, m.vAmp), ...(retro ? [ev('A', v + m.a, 0.6)] : [])],
    'abl-uni': [mono('U', v + m.v, -0.35, 8), ...(retro ? [mono('U', v + m.a, m.uniA, 5)] : [])]
  });
};
const psCalipers = [cal('PCS A → Map A', ref('cs-910', 'A'), ref('abl-d', 'A')), cal('Map V → A', ref('abl-d', 'V'), ref('abl-d', 'A')),
  cal('TCL', ref('rv', 'V', 0), ref('rv', 'V', 1))];
const psSite = (site) => ({
  mechanism: 'avrt-orthodromic', windowMs: 1500, channels: CH_RANK_PS, channelLabels: AP_MAP_LABELS, markers: [], calipers: psCalipers,
  events: onlyChannels(merge(...[100, 100 + ORT_TCL, 100 + 2 * ORT_TCL, 100 + 3 * ORT_TCL].map((v) => ortBeat(v, site))), CH_RANK_PS)
});
/** RF during ORT at the good site: block in the pathway 700 ms after RF onset, the tachycardia ends on a V. */
export const AP_RF_ORT = Object.freeze({ rfOn: 1000, block: 1700, vs: Object.freeze([100, 440, 780, 1120, 1460, 1800]), sinus: 2450 });
const rfOrt = () => {
  const { rfOn, block, vs, sinus } = AP_RF_ORT;
  const sinusRv = { rv: [ev('V', sinus + 35 + 80 + HV - 5, 0.9)] };
  const conducted = vs.filter((v) => v + ORT_A['cs-910'] < block).length;   // beats with a retrograde A; the sinus A follows them
  return {
    mechanism: 'avrt-orthodromic', windowMs: 2950, channels: CH_RANK_PS, channelLabels: AP_MAP_LABELS, rf: true,
    events: onlyChannels(merge(...vs.map((v, i) => ortBeat(v, 'good', i < conducted)), sinusBeat(sinus, { ablA: 40 }), sinusRv), CH_RANK_PS),
    markers: [{ t: rfOn, label: { tr: 'RF başladı', en: 'RF on' } }, { t: vs.at(-1), label: { tr: 'V*: son olay V', en: 'V*: last event V' } }],
    calipers: [cal('TCL', ref('rv', 'V', 0), ref('rv', 'V', 1)), cal('PCS A → Map A', ref('cs-910', 'A'), ref('abl-d', 'A')),
      cal('last V → sinus A', ref('rv', 'V', vs.length - 1), ref('hra', 'A', conducted))]
  };
};
/** Ranking exercises: sites in display order, `best` from best to worst, `result` the strip opened after the check. */
export const AP_SITE_SETS = Object.freeze([
  Object.freeze({ id: 'ante', sites: Object.freeze(['ap-site-ante-a', 'ap-site-ante-b', 'ap-site-ante-c']), best: Object.freeze(['ap-site-ante-c', 'ap-site-ante-a', 'ap-site-ante-b']), result: null }),
  Object.freeze({ id: 'ps', sites: Object.freeze(['ap-site-ps-a', 'ap-site-ps-b']), best: Object.freeze(['ap-site-ps-a', 'ap-site-ps-b']), result: 'ap-ps-rf-ort' })
]);
for (const [id, def] of [['ap-site-ante-a', anteSite('near')], ['ap-site-ante-b', anteSite('far')], ['ap-site-ante-c', anteSite('good')],
  ['ap-site-ps-a', psSite('good')], ['ap-site-ps-b', psSite('poor')], ['ap-ps-rf-ort', rfOrt()]]) recordings.set(id, { id, ...def });
/**
 * Checks a ranking ({ siteId: rank 1..n }). complete: every site has a different rank; correct: it matches `best`.
 * sites: per site in display order, the given and the expected rank.
 */
export function checkSiteRanking(setId, ranks) {
  const set = AP_SITE_SETS.find((x) => x.id === setId);
  if (!set) return null;
  const given = set.sites.map((id) => Number(ranks?.[id]) || 0);
  const complete = given.every((r) => r >= 1 && r <= set.sites.length) && new Set(given).size === given.length;
  const sites = set.sites.map((id, i) => ({ id, rank: given[i], expected: set.best.indexOf(id) + 1, ok: given[i] === set.best.indexOf(id) + 1 }));
  return { complete, correct: complete && sites.every((x) => x.ok), sites };
}
export const AP_SITE_TEXT = Object.freeze({
  ante: {
    tr: {
      title: 'Site sıralaması: antegrad haritalama (sol lateral yol)',
      neutral: 'Sol lateral yol; HRA pacing AV düğümü geciktirip preeksitasyonu artırır, ventrikül neredeyse yalnız yoldan aktive olur. Map D\'de keskin A ve V kateterin annülüs üzerinde olduğunu gösterir. Her sitede delta başlangıcından lokal V\'ye süreyi, lokal A-V aralığını ve unipolar sinyalin başlangıcını (pozitif r mi, keskin negatif QS mi) kendiniz ölçün; siteleri en iyiden (1) en kötüye sıralayın.',
      'ap-site-ante-a': 'Site A: lokal V delta başlangıcından 10 ms sonra (A-V 30 ms); unipolar küçük, keskin pozitif ilk defleksiyonla (r) başlar: kateter yola yakın ama henüz en erken ventrikül aktivasyonu yerinde değil (el kitabı Trase 8.5c-ii).',
      'ap-site-ante-b': 'Site B: A ve V keskin (annülüs üzerinde) ama lokal V en erken ventrikül aktivasyonundan 30 ms geç; en erken aktivasyon yüzey deltasında ve unipolar sinyalin düşük genlikli erken bileşenindedir. Yoldan uzak, başarılı ablasyon yeri olması olası değil (Trase 8.5c-i).',
      'ap-site-ante-c': 'Site C: lokal V delta başlangıcından 10 ms önce, bipolar A ve V neredeyse birleşmiş (A-V 10 ms), unipolar keskin negatif (QS): ventriküler girişe en yakın yer. Bu yerde RF birkaç saniye içinde yol bloğu yaptı (Trase 8.5c-iii, 8.5c-iv).',
      rule: 'Kural (el kitabı 8.5C): lokal V en az delta başlangıcı kadar erken olmalıdır, genellikle daha erkendir; annülüs boyunca her iki yöne gitmek V\'yi geciktirir; unipolar sinyal keskin negatif başlamalıdır. Yol yakınında A ve V ayırt edilemeyecek kadar birleşebilir. Başarı için 25-40 ms erken V gerekmez: başarılı yerde V yalnız 10 ms önceydi (ikinci yolda 20 ms). Bu yerde RF ilk yolu kesti ama preeksitasyon sürdü: ikinci bir sol yol (olgunun tedavi şeritleri "RF 1" ve "RF 2").'
    },
    en: {
      title: 'Site ranking: antegrade mapping (left lateral pathway)',
      neutral: 'Left lateral pathway; HRA pacing delays the AV node and maximizes preexcitation, so the ventricle is activated almost exclusively over the pathway. Sharp A and V on Map D show that the catheter is on the annulus. At each site measure the time from delta onset to local V, the local A-V interval and the onset of the unipolar signal (a positive r or a sharp negative QS) yourself; rank the sites from best (1) to worst.',
      'ap-site-ante-a': 'Site A: local V 10 ms after delta onset (A-V 30 ms); the unipolar signal starts with a small, sharp positive deflection (r): the catheter is close to the pathway but not yet at the site of earliest ventricular activation (Handbook Tracing 8.5c-ii).',
      'ap-site-ante-b': 'Site B: sharp A and V (on the annulus) but the local V is 30 ms later than the earliest ventricular activation, seen on the surface delta and on the low amplitude early component of the unipolar signal. Some distance from the pathway, unlikely to be a successful ablation site (Tracing 8.5c-i).',
      'ap-site-ante-c': 'Site C: local V 10 ms before delta onset, near fusion of the bipolar A and V (A-V 10 ms), a sharply negative unipolar signal (QS): closest to the ventricular insertion. RF here blocked the pathway within seconds (Tracings 8.5c-iii, 8.5c-iv).',
      rule: 'Rule (Handbook 8.5C): the local V should be at least as early as delta onset and is usually earlier; moving along the annulus in either direction makes it later; the unipolar signal should begin with a sharp negative deflection. Near the pathway the A and V can be so close that they are hard to distinguish. Success does not need a V 25-40 ms early: at the successful site it was only 10 ms early (20 ms for the second pathway). RF here blocked the first pathway but preexcitation persisted: a second left pathway (the case\'s treatment strips "RF 1" and "RF 2").'
    }
  },
  ps: {
    tr: {
      title: 'Site sıralaması: ORT sırasında retrograd haritalama (posteroseptal concealed yol)',
      neutral: 'Concealed posteroseptal yol, ortodromik AVRT sırasında haritalama: atriyal aktivasyon yalnız yoldan olur. Referans proksimal CS (PCS) A\'sıdır. Her sitede Map D A\'sının PCS A\'sına göre zamanını, lokal V\'nin genliğini, V-A aralığını ve unipolar sinyaldeki atriyal defleksiyonun yönünü kendiniz ölçün; siteleri sıralayın.',
      'ap-site-ps-a': 'Site A: daha büyük V, V ile A arasında kesintisiz aktivite (lokal V-A 20 ms), A PCS referansından 15 ms önce, unipolar atriyal defleksiyon negatif: iyi yer (el kitabı Trase 8.5d-iii).',
      'ap-site-ps-b': 'Site B: kısa V-A yola yakınlığı düşündürür, ama A PCS referansından 10 ms sonra, unipolar atriyal defleksiyon küçük ve pozitif, V çok düşük genlikli: burada ablasyonun başarılı olması olası değil (Trase 8.5d-ii).',
      rule: 'Kural (el kitabı 8.5D): retrograd haritalamada yolun atriyal girişi, en erken atriyal sinyal aranır; A ile V birlikte annülüsü gösterir. ORT sırasında haritalama atriyal aktivasyonun yalnız yoldan olmasını garanti eder; V pacingte iletim düğümden de olabilir, daha hızlı ya da yola yakın (sol yol için LV bazal) pacing yolu öne çıkarır. Birçok yol oblik olduğundan antegrad ve retrograd en iyi yer farklı olabilir.'
    },
    en: {
      title: 'Site ranking: retrograde mapping during ORT (concealed posteroseptal pathway)',
      neutral: 'Concealed posteroseptal pathway mapped during orthodromic AVRT: atrial activation is solely over the pathway. The reference is the proximal CS (PCS) A. At each site measure the timing of the Map D A against the PCS A, the local V amplitude, the V-A interval and the direction of the atrial deflection on the unipolar signal yourself; rank the sites.',
      'ap-site-ps-a': 'Site A: a larger V, continuous activity between V and A (local V-A 20 ms), the A 15 ms before the PCS reference and a negative unipolar atrial deflection: a good site (Handbook Tracing 8.5d-iii).',
      'ap-site-ps-b': 'Site B: the short V-A suggests proximity to the pathway, but the A is 10 ms after the PCS reference, the unipolar atrial deflection is small and positive and the V is of very low amplitude: ablation here is unlikely to succeed (Tracing 8.5d-ii).',
      rule: 'Rule (Handbook 8.5D): retrograde mapping seeks the atrial insertion, the earliest atrial signal; A and V together show the annulus. Mapping during ORT guarantees that atrial activation is solely over the pathway; during V pacing conduction may also be over the node, and faster pacing or pacing near the pathway (LV base for a left pathway) favors the pathway. Many pathways are oblique, so the best antegrade and retrograde sites may differ.'
    }
  },
  'ap-ps-rf-ort': {
    tr: 'RF, Site A\'da, ORT sırasında. RF başladıktan 700 ms sonra yolda blok olur: taşikardi bir V ile biter (V*), arkasından A gelmez. Son olay V, döngünün V\'den A\'ya kolu olan yolun bloğuyla uyumludur (el kitabı Trase 8.5d-iii). Ani ritim ve hız değişikliği kateteri başarılı yerden kaydırabilir; bunu azaltmak için RF sırasında AVRT\'den biraz hızlı V pacing ile entrainment yapılabilir (el kitabı 8.5D). Sonraki sinüs vurusu dardır, preeksitasyon yoktur (concealed yol). Siklus ve aktivasyon süreleri öğretim değeridir; 700 ms el kitabındandır.',
    en: 'RF at Site A during ORT. 700 ms after RF onset the pathway blocks: the tachycardia ends on a V (V*) with no A after it. A last event V fits block in the pathway, the V-to-A limb of the circuit (Handbook Tracing 8.5d-iii). The sudden change in rhythm and rate may displace the catheter from the successful site; ventricular pacing slightly faster than the AVRT (entrainment) during RF minimizes this (Handbook 8.5D). The next sinus beat is narrow, without preexcitation (concealed pathway). Cycle length and activation times are teaching values; the 700 ms is the handbook\'s.'
  }
});
const SITE_TITLES = Object.freeze({
  'ap-site-ante-a': ['AP haritalama sırası: Site A', 'AP mapping sequence: Site A'], 'ap-site-ante-b': ['AP haritalama sırası: Site B', 'AP mapping sequence: Site B'],
  'ap-site-ante-c': ['AP haritalama sırası: Site C', 'AP mapping sequence: Site C'], 'ap-site-ps-a': ['AP, ORT sırasında haritalama: Site A', 'AP mapping during ORT: Site A'],
  'ap-site-ps-b': ['AP, ORT sırasında haritalama: Site B', 'AP mapping during ORT: Site B'], 'ap-ps-rf-ort': ['AP ablasyonu: ORT sırasında RF, son olay V', 'AP ablation: RF during ORT, last event V']
});
/** Strip title of any AP ablation recording (worked examples, ranking sites, the RF result). */
export const apAblationTitle = (id, lang) => {
  const i = lang === 'en' ? 2 : 1;
  return AP_ABLATION_EXAMPLES.find(([x]) => x === id)?.[i] || SITE_TITLES[id]?.[i - 1] || '';
};
/** Note under the AP panel for a recording: the worked text, a site's measuring task or the RF result. */
export const apAblationNote = (id, lang) => {
  const k = lang === 'en' ? 'en' : 'tr';
  const set = AP_SITE_SETS.find((x) => x.sites.includes(id));
  return AP_ABLATION_TEXT[id]?.[k] || (set ? AP_SITE_TEXT[set.id][k].neutral : AP_SITE_TEXT[id]?.[k] || '');
};
export const apAblationRecording = (id) => recordings.has(id) ? structuredClone(recordings.get(id)) : null;
