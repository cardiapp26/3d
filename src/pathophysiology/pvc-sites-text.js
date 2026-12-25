// Text of the PVC station. Names, anatomy, ECG notes and cautions come from the EPS workbook
// (src/eps/ves-loc-text.js), so the two pages cannot drift apart.
import { VES_REGIONS, reverseTransition, vesEcg, vesFeatures, vesRegion } from '../eps/ves-loc-model.js';
import { VES_TEXT } from '../eps/ves-loc-text.js';

/** Sentence about a recording channel that only the EPS workbook shows. */
const EPS_ONLY = { tr: ' Distal CS kanalı GCV/AIV kaydı değildir.', en: ' The distal CS channel is not a GCV/AIV recording.' };
const cases = lang => Object.fromEntries(VES_REGIONS.map(({ id, number }) => {
  const { name, anatomy, ecg, caution } = VES_TEXT[lang].sites[id];
  return [id, [`${number} · ${name}`, [anatomy, ecg, caution.replace(EPS_ONLY[lang], '')].join(' '), `${number} · ${name}`]];
}));
export const PVC_TEXT = {
  tr: {
    clock: 'VES yayılımı', figure: '3B kalp · çıkış bölgesi ve frontal vektör', strip: 'VES’in 12 derivasyonu ve ritim şeridi · 25 mm/sn · 5 mm/mV',
    groups: { outflow: 'Çıkış yolu', base: 'Bazal, septal ve inferior', cavity: 'Papiller kas, bant ve fasikül' },
    map: { view: 'Önden görünüm', deep: 'Kesik çizgi: ön duvarın arkasında', pvc: 'VES', sinus: 'sinüs', blocked: 'iletilmeyen P' },
    legend: [['#ffe08a', 'Uyarı cephesi'], ['#dd5148', 'Yeni uyarılmış kas'], ['#7fe3b4', 'Vektör derivasyona yaklaşıyor'], ['#ffa294', 'Vektör derivasyondan uzaklaşıyor']],
    columns: ['Çıkış bölgesi', 'Eksen (II / III)', 'DI', 'V1', 'Prekordiyal geçiş', 'V6 R/S', 'QRS süresi'],
    cases: cases('tr'), options: VES_TEXT.tr.options, v1First: 'V1', concordant: 'Yok (negatif konkordans)',
    points: [
      ['1. V1: hangi taraf?', 'LBBB benzeri V1 sağ ventrikülü, septumu veya aort kökünü düşündürür. RBBB benzeri V1 sol ventrikülü düşündürür.'],
      ['2. Eksen: yukarı mı, aşağı mı?', 'II ve III pozitifse dalga aşağı iner; odak yukarıdadır (çıkış yolu, summit). II ve III negatifse dalga yukarı çıkar; odak aşağıdadır (inferior duvar, crux, posteromedial papiller kas).'],
      ['3. Geçiş ve genişlik', 'LBBB benzeri ve inferior akslı VES’te geçiş V4 veya sonrasıysa RVOT, V2 veya öncesiyse LVOT olasıdır. V3 geçişi ayırt ettirmez; sinüs ritmindeki geçişle karşılaştırın. Dar QRS, Purkinje ağına yakın odağı destekler.'],
      ['EKG yalnız yaklaşık yer gösterir', '7’de V1–V6 boyunca R baskın. 9’da V4’ten itibaren S baskın, II negatif ve III pozitif. Bu fark her hastada görülmez. Göğüs yapısı, elektrot yeri ve skar da QRS’i değiştirir. Kesin yer aktivasyon haritası ve pace map ile bulunur.']
    ],
    scope: 'Numaralar yaklaşık odaklardır. Kesik çerçeve, merkezin kameraya uzak tarafını gösterir. Odak seçildiğinde kamera döner ve iç odaklarda ilgili ventrikül duvarı saydamlaşır. ↺ ile odak görünümüne dönün. Frontal eksen modelle dönmez. Uyarı kasın içinden en kısa yolla ilerler ve kan dolu boşlukları atlamaz. Hız her yerde aynıdır; süre QRS süresine ölçeklenir. İzler sentetiktir. Bu bir klinik aktivasyon haritası değildir.',
    sources: 'Kaynaklar'
  },
  en: {
    clock: 'PVC spread', figure: '3D heart · site of origin and frontal vector', strip: '12 leads of the PVC and rhythm strip · 25 mm/s · 5 mm/mV',
    groups: { outflow: 'Outflow tract', base: 'Basal, septal and inferior', cavity: 'Papillary muscle, band and fascicle' },
    map: { view: 'Frontal view', deep: 'Dashed: behind the front wall', pvc: 'PVC', sinus: 'sinus', blocked: 'blocked P' },
    legend: [['#ffe08a', 'Wavefront'], ['#dd5148', 'Muscle just activated'], ['#7fe3b4', 'Vector moves towards the lead'], ['#ffa294', 'Vector moves away from the lead']],
    columns: ['Site of origin', 'Axis (II / III)', 'I', 'V1', 'Precordial transition', 'V6 R/S', 'QRS duration'],
    cases: cases('en'), options: VES_TEXT.en.options, v1First: 'V1', concordant: 'None (negative concordance)',
    points: [
      ['1. V1: which side?', 'An LBBB-like V1 suggests the right ventricle, the septum or the aortic root. An RBBB-like V1 suggests the left ventricle.'],
      ['2. Axis: up or down?', 'With II and III positive the wave travels down; the focus is high (outflow tract, summit). With II and III negative it travels up; the focus is low (inferior wall, crux, posteromedial papillary muscle).'],
      ['3. Transition and width', 'In an LBBB-like PVC with an inferior axis, a transition at V4 or later favours the RVOT, at V2 or earlier the LVOT. A V3 transition does not separate them; compare it with the transition in sinus rhythm. A narrow QRS supports a focus close to the Purkinje network.'],
      ['The ECG gives only an approximate site', 'In 7, R dominates throughout V1–V6. In 9, S dominates from V4, with negative II and positive III. These patterns can overlap in patients. Chest shape, electrode position and scar also change the QRS. Activation mapping and pace mapping find the exact site.']
    ],
    scope: 'Sites are approximate. Dashed markers lie beyond the model centre from this view. Selecting a site rotates the heart and makes the corresponding wall transparent for internal sites. Use ↺ to restore the site view. The frontal axis stays fixed. The wave takes the shortest way through the muscle and does not cross the blood-filled cavities. Its speed is the same everywhere, scaled to the QRS duration. Traces are synthetic. This is not a clinical activation map.',
    sources: 'Sources'
  }
};

/** Table cells read from the drawn ECG, so the table and the traces always agree. */
export function pvcRow(id, t) {
  const f = vesFeatures(id), reverse = reverseTransition(vesEcg(id));
  const transition = { positive: reverse ? `${reverse} (R→S)` : 'V1–V6 R>S', negative: t.concordant }[f.transition] ?? t.options[f.transition];
  return [t.options[f.axis].replaceAll(' ', '\u00a0'), t.options[f.leadI], id === 'fascicle' ? 'rsR′' : t.options[f.v1], transition, t.options[f.v6], `${vesRegion(id).width} ms`];
}
