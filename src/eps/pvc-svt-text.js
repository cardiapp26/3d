// Text of the PVC-during-SVT workbench (pvc-svt-tool.js).
export const PVC_TEXT = {
  tr: {
    title: 'SVT sırasında tek PVC: zamanlama ve yanıt',
    intro: 'RV apeksten tek bir erken uyarı verin. Uyarının beklenen His’e göre zamanını kaydırın. Sonraki atriyal aktivasyonun öne geldiğini, geciktiğini veya taşikardinin sonlandığını kayıtta ve tarama grafiğinde izleyin.',
    howTitle: 'Nasıl çalışır?',
    how: [
      'His-refrakter PVC: uyarı beklenen His’ten en çok 35 ms önce veya sonra verilir. His bu sırada anterograd dalgayla depolarizedir; PVC AV düğüme ulaşamaz. Atriyum yine de etkileniyorsa dalga başka bir yoldan, yani aksesuar yoldan gitmiştir.',
      'Erken PVC (His’ten 35 ms’den fazla önce) His ve AV düğüm üzerinden de atriyuma ulaşabilir. Tek başına öne alma tanı koydurmaz. Shah 2022 ölçütü: A1A2 ≤ H1S2 + 35 ms ise yol vardır.',
      'Preeksitasyon indeksi (PI) = TCL − atriyumu öne alan en uzun V1V2 aralığı. Septal yolda küçük, sol serbest duvar yolunda büyüktür. Atriyumu öne alan nadir AVNRT’de PI, serbest duvar aralığının üst bölümündedir (Miles 1986).'
    ],
    cases: { avnrt: 'Tipik AVNRT', ortSeptal: 'ORT, septal yol', ortLeftLateral: 'ORT, sol lateral yol', pjrt: 'PJRT (dekremental yol)', at: 'Atriyal taşikardi', avnrtNv: 'AVNRT + seyirci NV yol' },
    sLabel: 'Uyarının beklenen His’e göre zamanı',
    sOut: (s, coupling) => `${s > 0 ? '+' : ''}${s} ms (V1V2 ${coupling} ms)`,
    zone: { hr: 'His-refrakter pencere (His − 35 ms ve sonrası)', early: 'Erken PVC (His’ten 35 ms’den fazla önce)' },
    presets: { late: 'His’ten sonra', hr: 'His-refrakter', early: 'Erken' },
    channels: { surf: 'Yüzey', atr: 'A (CS ağzı)', his: 'His', rva: 'RVA' },
    recording: 'Şematik kayıt: iki taşikardi atımı, PVC ve sonrası. Sarı A öne gelen, kırmızı A geciken atriyal aktivasyondur.',
    time: 'zaman (ms, beklenen His = 0)',
    hisBand: 'His-refrakter',
    readout: { coupling: 'V1V2', h1s2: 'H1S2', change: 'Sonraki A’daki değişiklik', a1a2: 'A1A2', outcome: 'Sonuç', pi: 'Preeksitasyon indeksi' },
    change: (adv, del) => (adv > 0 ? `${adv} ms öne` : del > 0 ? `${del} ms gecikme` : 'değişiklik yok'),
    outcomes: { none: 'Etki yok', advance: 'Atriyum öne geldi, taşikardi sürüyor', delay: 'Atriyum gecikti', terminateNoA: 'Atriyum aktive olmadan sonlandı', terminateAfterA: 'Öne gelen A’dan sonra sonlandı' },
    noPi: 'hesaplanamaz (atriyum öne alınamadı)',
    readings: {
      hrAdvance: 'His-refrakter PVC atriyumu öne aldı: aksesuar yol vardır. Yolun taşikardiye katıldığını göstermez; seyirci yol olabilir.',
      hrDelay: 'His-refrakter PVC atriyumu geciktirdi: dekremental aksesuar yol vardır ve taşikardiye katılır.',
      hrTerminate: 'His-refrakter PVC atriyumu aktive etmeden taşikardiyi sonlandırdı: genellikle yolun devreye katıldığını gösterir. Seyirci nodoventriküler yol istisnasını unutmayın.',
      hrNone: 'His-refrakter PVC etki etmedi: aksesuar yolu dışlamaz. Uyarı yeri yola uzak olabilir (sol serbest duvar).',
      earlyApResponse: 'Erken PVC, A1A2 ≤ H1S2 + 35 ms: AV düğüm bu kadar öne alma sağlayamaz; aksesuar yol vardır (Shah 2022).',
      earlyAdvance: 'Erken PVC atriyumu öne aldı ama A1A2 > H1S2 + 35 ms: dalga His ve AV düğümden geçmiş olabilir. Tanı koydurmaz.',
      earlyDelay: 'Erken PVC atriyumu geciktirdi: dekremental yol taşikardiye katılır.',
      earlyTerminate: 'Erken PVC atriyumu aktive etmeden sonlandırdı: yol bloğu olası, ancak erken PVC His’e de ulaşır; His-refrakter PVC ile doğrulayın.',
      earlyNone: 'Erken PVC etki etmedi.'
    },
    proves: { pathway: 'Kanıtladığı: aksesuar yol var', participates: 'Kanıtladığı: yol taşikardiye katılıyor', nothing: 'Kanıtladığı: tanı koydurmaz' },
    truth: 'Gerçek tanı',
    truths: { avnrt: 'AVNRT', ort: 'ORT (AVRT)', at: 'AT' },
    scanTitle: 'Tarama: PVC zamanına göre sonraki A',
    scanNote: 'Yukarı çubuk öne alma, aşağı çubuk gecikmedir. Gölgeli alan His-refrakter penceredir; dikey çizgi seçili PVC’dir.',
    scanAxis: 'PVC zamanı, beklenen His’e göre (ms)',
    pitfallsTitle: 'Dikkat',
    pitfalls: {
      sequence: 'Öne gelen atriyal aktivasyonun dizilimi taşikardidekiyle aynı olmalıdır. Farklı dizilim başka bir retrograd yolu gösterir.',
      farPathway: 'Sol serbest duvar yolu RV apeksten uzaktır. His-refrakter PVC çoğu zaman yola zamanında ulaşmaz. Yolu dışlamak için sol ventrikül veya CS yakınından uyarı verin.',
      bystanderNv: 'AVNRT ile seyirci nodoventriküler yolda His-refrakter PVC taşikardiyi atriyumu aktive etmeden sonlandırabilir (Onuki 2024). Bu yanıt tek başına AVRT tanısı koydurmaz.',
      bystanderAp: 'Öne alma yolun varlığını gösterir, katılımını göstermez. Katılım için PVC’nin sonraki His ve V’yi de sıfırlaması, A’yı geciktirmesi veya A olmadan sonlandırması gerekir.',
      atNone: 'Atriyal taşikardide PVC atriyal odağı genellikle etkilemez. Erken PVC’de VA iletimi olsa bile odak siklusu korunur.'
    },
    source: 'Kaynaklar: Miles WM ve ark. Circulation 1986;74:493-500; Shah AN ve ark. Heart Rhythm 2022;19:1836-40; Onuki K ve ark. J Cardiovasc Electrophysiol 2024;35:2254-7. Zamanlamalar bu sonuçlara göre tasarlanmış öğretim değerleridir.'
  },
  en: {
    title: 'One PVC during SVT: timing and response',
    intro: 'Give one premature stimulus from the RV apex. Move its time relative to the expected His. Watch on the recording and the scan chart whether the next atrial activation comes early or late, or whether the tachycardia stops.',
    howTitle: 'How does it work?',
    how: [
      'His-refractory PVC: the stimulus comes no more than 35 ms before the expected His, or after it. The His is then depolarized by the anterograde wave; the PVC cannot reach the AV node. If the atrium is still affected, the wave went another way: over an accessory pathway.',
      'An early PVC (more than 35 ms before the His) can also reach the atrium through the His and the AV node. Advancement alone does not give a diagnosis. Shah 2022: A1A2 ≤ H1S2 + 35 ms shows a pathway.',
      'Pre-excitation index (PI) = TCL − the longest V1V2 that advances the atrium. It is small with septal and larger with left free wall pathways. In the rare AVNRT that advances the atrium, the PI is in the upper free wall range (Miles 1986).'
    ],
    cases: { avnrt: 'Typical AVNRT', ortSeptal: 'ORT, septal pathway', ortLeftLateral: 'ORT, left lateral pathway', pjrt: 'PJRT (decremental pathway)', at: 'Atrial tachycardia', avnrtNv: 'AVNRT + bystander NV pathway' },
    sLabel: 'Stimulus time relative to the expected His',
    sOut: (s, coupling) => `${s > 0 ? '+' : ''}${s} ms (V1V2 ${coupling} ms)`,
    zone: { hr: 'His-refractory window (His − 35 ms and later)', early: 'Early PVC (more than 35 ms before the His)' },
    presets: { late: 'After the His', hr: 'His-refractory', early: 'Early' },
    channels: { surf: 'Surface', atr: 'A (CS os)', his: 'His', rva: 'RVA' },
    recording: 'Schematic recording: two tachycardia beats, the PVC and after. A yellow A is advanced, a red A is delayed.',
    time: 'time (ms, expected His = 0)',
    hisBand: 'His-refractory',
    readout: { coupling: 'V1V2', h1s2: 'H1S2', change: 'Change of the next A', a1a2: 'A1A2', outcome: 'Result', pi: 'Pre-excitation index' },
    change: (adv, del) => (adv > 0 ? `${adv} ms early` : del > 0 ? `${del} ms late` : 'no change'),
    outcomes: { none: 'No effect', advance: 'Atrium advanced, tachycardia continues', delay: 'Atrium delayed', terminateNoA: 'Stopped without atrial activation', terminateAfterA: 'Stopped after the advanced A' },
    noPi: 'not available (the atrium was not advanced)',
    readings: {
      hrAdvance: 'The His-refractory PVC advanced the atrium: an accessory pathway is present. This does not show that it takes part in the tachycardia; it can be a bystander.',
      hrDelay: 'The His-refractory PVC delayed the atrium: a decremental accessory pathway is present and takes part in the tachycardia.',
      hrTerminate: 'The His-refractory PVC stopped the tachycardia without atrial activation: usually the pathway takes part in the circuit. Remember the bystander nodoventricular pathway exception.',
      hrNone: 'The His-refractory PVC had no effect: this does not exclude a pathway. The pacing site can be far from it (left free wall).',
      earlyApResponse: 'Early PVC with A1A2 ≤ H1S2 + 35 ms: the AV node cannot give this much advancement; a pathway is present (Shah 2022).',
      earlyAdvance: 'The early PVC advanced the atrium, but A1A2 > H1S2 + 35 ms: the wave can have gone through the His and the AV node. No diagnosis.',
      earlyDelay: 'The early PVC delayed the atrium: a decremental pathway takes part in the tachycardia.',
      earlyTerminate: 'The early PVC stopped the tachycardia without atrial activation: block in the pathway is possible, but an early PVC also reaches the His; confirm with a His-refractory PVC.',
      earlyNone: 'The early PVC had no effect.'
    },
    proves: { pathway: 'Proves: a pathway is present', participates: 'Proves: the pathway takes part', nothing: 'Proves: no diagnosis' },
    truth: 'True diagnosis',
    truths: { avnrt: 'AVNRT', ort: 'ORT (AVRT)', at: 'AT' },
    scanTitle: 'Scan: next A against PVC timing',
    scanNote: 'An upward bar is advancement, a downward bar is delay. The shaded area is the His-refractory window; the vertical line is the selected PVC.',
    scanAxis: 'PVC time relative to the expected His (ms)',
    pitfallsTitle: 'Caution',
    pitfalls: {
      sequence: 'The advanced atrial activation must have the same sequence as in tachycardia. A different sequence shows another retrograde route.',
      farPathway: 'A left free wall pathway is far from the RV apex. A His-refractory PVC often does not reach it in time. To exclude a pathway, pace the left ventricle or near the CS.',
      bystanderNv: 'In AVNRT with a bystander nodoventricular pathway, a His-refractory PVC can stop the tachycardia without atrial activation (Onuki 2024). This response alone does not diagnose AVRT.',
      bystanderAp: 'Advancement shows that a pathway is present, not that it takes part. For participation, the PVC must also reset the next His and V, delay the A, or stop the tachycardia without an A.',
      atNone: 'In atrial tachycardia a PVC usually does not affect the atrial focus. Even with VA conduction after an early PVC, the focus keeps its cycle.'
    },
    source: 'Sources: Miles WM et al. Circulation 1986;74:493-500; Shah AN et al. Heart Rhythm 2022;19:1836-40; Onuki K et al. J Cardiovasc Electrophysiol 2024;35:2254-7. Timings are teaching values designed to match these results.'
  }
};

export const PVC_LINKS = Object.freeze([
  Object.freeze(['Miles 1986', 'https://doi.org/10.1161/01.cir.74.3.493']),
  Object.freeze(['Shah 2022', 'https://doi.org/10.1016/j.hrthm.2022.06.029']),
  Object.freeze(['Onuki 2024', 'https://doi.org/10.1111/jce.16430'])
]);
