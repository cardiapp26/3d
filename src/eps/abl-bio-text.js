// Text of the ablation biophysics workbenches (abl-bio-tools.js).
export const ABL_TEXT = {
  tr: {
    lab: { title: 'Ablasyon biyofiziği laboratuvarı', intro: 'Enerji türü, doku, mesafe ve temas lezyonu değiştirir. Üç soruyu deneyin: lezyon ne kadar derin, AV düğüm ne kadar güvende, empedans düşüşü ne söylüyor?' },
    tabs: { depth: 'PFA ve RF lezyon derinliği', avn: 'AV düğüm ve PFA', imp: 'Empedans düşüşü' },
    caution: 'Dikkat',
    energies: { rf: 'RF', pfa: 'PFA' },
    depth: {
      title: 'Skarda ve sağlıklı dokuda lezyon derinliği',
      intro: 'Kesitte endokarddan derindeki yaşayan miyokard demetini hedefleyin. Enerji türünü ve dokuyu değiştirin.',
      how: [
        'RF ısı ile hasar yapar. Skar dokusu ısıyı iyi iletmez; skarda RF lezyonu sığ kalır.',
        'PFA elektroporasyonla hasar yapar ve skara girer. Domuz infarkt modelinde skarda PFA lezyonu 6,1 ± 1,7 mm, RF lezyonu 3,8 ± 1,7 mm idi (Im 2022).',
        'PFA derinliği infarkt sınırında ve sağlıklı dokuda benzerdi (5,9 ve 5,7 mm). QRS’e senkronize olmayan uygulamaların %2,1’inde sürekli ventrikül aritmisi oldu; senkronize uygulamalarda olmadı (Kawamura 2023).'
      ],
      tissues: { healthy: 'Sağlıklı miyokard', scar: 'İnfarkt skarı' },
      target: 'Hedef demetin derinliği',
      gated: 'QRS senkronizasyonu',
      gatedOn: 'Senkronize', gatedOff: 'Senkronize değil',
      readout: { depth: 'Ortalama lezyon derinliği', range: '± 1 SD', target: 'Hedef derinlik', reach: 'Hedefe ulaşma', vaRisk: 'Sürekli VA (uygulama başına)' },
      reaches: { likely: 'büyük olasılıkla', variable: 'değişken', unlikely: 'olası değil' },
      readings: {
        likely: 'Lezyon hedef demete büyük olasılıkla ulaşır.',
        variable: 'Hedef, lezyon derinliğinin dağılımı içinde. Sonuç değişkendir; ek uygulama veya farklı yaklaşım gerekebilir.',
        unlikely: 'Lezyon hedefe büyük olasılıkla ulaşmaz. Enerjiyi, yaklaşımı (epikardiyal, bipolar) veya hedefi yeniden düşünün.'
      },
      healthyRfNote: 'Sağlıklı dokuda RF derinliği karşılaştırma için verilen öğretim değeridir.',
      labels: { endo: 'Endokard', epi: 'Epikard', bundle: 'Yaşayan demet', scar: 'Skar' },
      pitfalls: ['Bu değerler domuz modelinden gelir. İnsanda doku kalınlığı, temas ve kateter tipi derinliği değiştirir.', 'PFA’da QRS senkronizasyonunu açık tutun.']
    },
    avn: {
      title: 'Koch üçgeninde PFA: mesafe ve temas',
      intro: 'Kateteri en büyük His sinyaline göre yaklaştırın veya uzaklaştırın. Temas kuvvetini değiştirin ve beklenen yanıtı okuyun.',
      how: [
        'Shen 2025: PFA ile yavaş yol modifikasyonunda geçici AV blok %17,5 olguda görüldü. Bu olgularda uygulama yeri en büyük His sinyaline daha yakındı (7,7 ve 11,3 mm).',
        'Bloktan önce AH aralığı uzadı; HV sabit kaldı. Normal PR 24 saat içinde döndü.',
        'Yavaş junctional ritim olguların %80’inde görüldü ve orta temas kuvvetine bağlıydı. Pilot çalışmada AV blok olmadı; en yakın yer ortalama 6,5 mm idi (Zeng 2024).'
      ],
      distance: 'En büyük His sinyaline uzaklık',
      force: 'Temas kuvveti',
      forces: { low: 'Düşük (yaklaşık 1–2 g)', moderate: 'Orta (yaklaşık 5–8 g)' },
      readout: { distance: 'Uzaklık', junctional: 'Beklenen junctional ritim', risk: 'Geçici AV blok riski', ah: 'AH uzaması' },
      junctional: { none: 'yok', slow: 'yavaş junctional ritim', accelerated: 'hızlı junctional ritim (RF ısınması)' },
      risks: { high: 'yüksek', intermediate: 'ara', low: 'düşük' },
      yes: 'beklenir', no: 'beklenmez',
      readings: {
        pfaNear: 'His’e çok yakın: geçici AV blok olgularının ortalama mesafesi bu bölgededir. Önce AH uzamasını izleyin; daha posteriora gidin.',
        pfaMid: 'Ara bölge. Her uygulamadan sonra AH ve PR aralığını kontrol edin.',
        pfaSjr: 'Uzak ve orta temas: yavaş junctional ritim beklenir; AV blok riski düşüktür.',
        pfaNoSjr: 'Düşük temas: yavaş junctional ritim çıkmayabilir. Temas kuvvetini artırınca ritim tekrar görülebilir.',
        rfNear: 'RF His’e yakın: hızlı junctional ritimde VA blok veya PR uzaması görülürse uygulamayı hemen durdurun.',
        rfLow: 'RF için güvenli uzaklık. Hızlı junctional ritim yavaş yol bölgesinde beklenen bir bulgudur.'
      },
      labels: { his: 'His', cs: 'KS ağzı', ta: 'Triküspit anulus', tt: 'Todaro tendonu', cath: 'Kateter' },
      pitfalls: ['PFA’nın doku seçiciliği AV düğümü tam korumaz. His’e yakın uygulamada geçici blok görülebilir.', 'Mesafe değerleri tek merkezli çalışmalardan gelir; eşik değil, yön gösterir.']
    },
    imp: {
      title: 'RF sırasında empedans düşüşü',
      intro: 'Bir RF uygulamasında lokal empedansı (LI) ve jeneratör empedansını (GI) izleyin. Bölgeyi, dokuyu ve temas kuvvetini değiştirin.',
      how: [
        'Doku ısındıkça empedans düşer. LI düşüşü GI düşüşünün yaklaşık 2,15 katıdır ve lezyon için daha iyi bir göstergedir (Gunawardene 2019).',
        'LI düşüşü kalıcı bloku GI düşüşünden daha iyi öngördü. En iyi eşikler ön/üst duvarda 16,9 Ω, arka/alt duvarda 14,2 Ω idi (García-Bolao 2022).',
        'Başlangıç LI düşükse (düşük voltaj, zayıf temas) düşüş de küçük kalır. Başlangıç LI ≥ 110 Ω olan uygulamaların çoğu hedef düşüşe ulaştı.'
      ],
      sites: { healthy: 'Sağlıklı doku, iyi temas', lowVoltage: 'Düşük voltajlı doku', poorContact: 'Kan havuzu, temas yok' },
      regions: { anterior: 'Ön/üst duvar', posterior: 'Arka/alt duvar' },
      force: 'Temas kuvveti',
      forces: { low: 'Düşük', good: 'İyi' },
      seconds: 'Uygulama süresi',
      readout: { base: 'Başlangıç LI', drop: 'LI düşüşü', gi: 'GI düşüşü', target: 'Hedef LI düşüşü' },
      readings: {
        reached: 'Hedef LI düşüşüne ulaşıldı: kalıcı blok olasılığı yüksek.',
        wait: 'Düşüş sürüyor. Uygulamaya devam edin ve platoyu bekleyin.',
        lowForce: 'Düşüş platoya ulaştı ama hedefin altında: temas kuvvetini artırın.',
        lowBase: 'Başlangıç LI düşük; düşüş küçük kalır. Bu düşük voltajlı dokuda beklenen bir bulgudur; yalnız düşüş eşiğine göre karar vermeyin.',
        noContact: 'Kateter kan havuzunda: başlangıç LI düşük ve düşüş yok. Teması düzeltin.'
      },
      chart: 'Lokal empedans (LI) ve jeneratör empedansı (GI), Ω',
      chartAxis: 'süre (s)',
      pitfalls: ['LI eşikleri sisteme ve katetere özeldir. Başka bir çalışmada eşikler ön duvarda > 21 Ω, arka duvarda > 18 Ω idi.', 'Hızlı LI değişikliği kateter hareketini gösterebilir.']
    },
    source: 'Kaynaklar: Im 2022; Kawamura 2023; Shen 2025; Zeng 2024; García-Bolao 2022; Gunawardene 2019. Değerler öğretim değerleridir.'
  },
  en: {
    lab: { title: 'Ablation biophysics laboratory', intro: 'Energy type, tissue, distance and contact change the lesion. Try three questions: how deep is the lesion, how safe is the AV node, what does the impedance drop say?' },
    tabs: { depth: 'PFA vs RF lesion depth', avn: 'AV node and PFA', imp: 'Impedance drop' },
    caution: 'Caution',
    energies: { rf: 'RF', pfa: 'PFA' },
    depth: {
      title: 'Lesion depth in scar and in healthy tissue',
      intro: 'In the cross-section, target the surviving myocardial bundle deep to the endocardium. Change the energy type and the tissue.',
      how: [
        'RF injures by heat. Scar does not conduct heat well; an RF lesion stays shallow in scar.',
        'PFA injures by electroporation and goes into scar. In a swine infarct model, PFA lesions in scar were 6.1 ± 1.7 mm and RF lesions 3.8 ± 1.7 mm deep (Im 2022).',
        'PFA depth was similar at the infarct border and in healthy tissue (5.9 and 5.7 mm). Sustained ventricular arrhythmia occurred in 2.1% of ungated applications and in none of the gated ones (Kawamura 2023).'
      ],
      tissues: { healthy: 'Healthy myocardium', scar: 'Infarct scar' },
      target: 'Depth of the target bundle',
      gated: 'QRS gating',
      gatedOn: 'Gated', gatedOff: 'Not gated',
      readout: { depth: 'Mean lesion depth', range: '± 1 SD', target: 'Target depth', reach: 'Reaches the target', vaRisk: 'Sustained VA (per application)' },
      reaches: { likely: 'likely', variable: 'variable', unlikely: 'unlikely' },
      readings: {
        likely: 'The lesion likely reaches the target bundle.',
        variable: 'The target is inside the spread of lesion depth. The result varies; more applications or another approach can be necessary.',
        unlikely: 'The lesion likely does not reach the target. Think again about the energy, the approach (epicardial, bipolar) or the target.'
      },
      healthyRfNote: 'RF depth in healthy tissue is a teaching value for comparison.',
      labels: { endo: 'Endocardium', epi: 'Epicardium', bundle: 'Surviving bundle', scar: 'Scar' },
      pitfalls: ['These values come from a swine model. In humans, wall thickness, contact and catheter type change the depth.', 'Keep QRS gating on with PFA.']
    },
    avn: {
      title: 'PFA in the triangle of Koch: distance and contact',
      intro: 'Move the catheter nearer to or farther from the largest His signal. Change the contact force and read the expected response.',
      how: [
        'Shen 2025: with PFA slow pathway modification, transient AV block occurred in 17.5% of patients. In them, the sites were nearer to the largest His signal (7.7 vs 11.3 mm).',
        'The AH interval lengthened before the block; the HV stayed constant. A normal PR came back within 24 hours.',
        'Slow junctional rhythm occurred in 80% and depended on moderate contact force. In a pilot study there was no AV block; the nearest site was 6.5 mm on average (Zeng 2024).'
      ],
      distance: 'Distance to the largest His signal',
      force: 'Contact force',
      forces: { low: 'Low (about 1–2 g)', moderate: 'Moderate (about 5–8 g)' },
      readout: { distance: 'Distance', junctional: 'Expected junctional rhythm', risk: 'Transient AV block risk', ah: 'AH lengthening' },
      junctional: { none: 'none', slow: 'slow junctional rhythm', accelerated: 'fast junctional rhythm (RF heating)' },
      risks: { high: 'high', intermediate: 'intermediate', low: 'low' },
      yes: 'expected', no: 'not expected',
      readings: {
        pfaNear: 'Very near the His: the mean distance of the transient AV block cases is in this zone. Watch first for AH lengthening; move more posterior.',
        pfaMid: 'Intermediate zone. Check the AH and PR after each application.',
        pfaSjr: 'Far and moderate contact: slow junctional rhythm is expected; the AV block risk is low.',
        pfaNoSjr: 'Low contact: slow junctional rhythm can be absent. With more contact force the rhythm can come back.',
        rfNear: 'RF near the His: stop the application at once if fast junctional rhythm shows VA block or the PR lengthens.',
        rfLow: 'A safe distance for RF. Fast junctional rhythm is an expected finding in the slow pathway region.'
      },
      labels: { his: 'His', cs: 'CS os', ta: 'Tricuspid annulus', tt: 'Tendon of Todaro', cath: 'Catheter' },
      pitfalls: ['The tissue selectivity of PFA does not fully protect the AV node. Transient block can occur near the His.', 'The distances come from single-centre studies; they give a direction, not a cut-off.']
    },
    imp: {
      title: 'Impedance drop during RF',
      intro: 'Watch local impedance (LI) and generator impedance (GI) during one RF application. Change the region, the tissue and the contact force.',
      how: [
        'Impedance falls as the tissue heats. The LI drop is about 2.15 times the GI drop and is a better lesion marker (Gunawardene 2019).',
        'The LI drop predicted durable block better than the GI drop. The best cut-offs were 16.9 Ω on the anterior/superior wall and 14.2 Ω on the posterior/inferior wall (García-Bolao 2022).',
        'If the starting LI is low (low voltage, poor contact), the drop also stays small. Most applications with a starting LI ≥ 110 Ω reached the target drop.'
      ],
      sites: { healthy: 'Healthy tissue, good contact', lowVoltage: 'Low-voltage tissue', poorContact: 'Blood pool, no contact' },
      regions: { anterior: 'Anterior/superior wall', posterior: 'Posterior/inferior wall' },
      force: 'Contact force',
      forces: { low: 'Low', good: 'Good' },
      seconds: 'Application time',
      readout: { base: 'Starting LI', drop: 'LI drop', gi: 'GI drop', target: 'Target LI drop' },
      readings: {
        reached: 'The target LI drop is reached: durable block is likely.',
        wait: 'The drop continues. Continue the application and wait for the plateau.',
        lowForce: 'The drop reached a plateau below the target: increase the contact force.',
        lowBase: 'The starting LI is low; the drop stays small. This is expected in low-voltage tissue; do not decide by the drop cut-off alone.',
        noContact: 'The catheter is in the blood pool: low starting LI and no drop. Correct the contact.'
      },
      chart: 'Local impedance (LI) and generator impedance (GI), Ω',
      chartAxis: 'time (s)',
      pitfalls: ['LI cut-offs are specific to the system and the catheter. In another study the cut-offs were > 21 Ω anterior and > 18 Ω posterior.', 'A rapid LI change can show catheter movement.']
    },
    source: 'Sources: Im 2022; Kawamura 2023; Shen 2025; Zeng 2024; García-Bolao 2022; Gunawardene 2019. Values are teaching values.'
  }
};

export const ABL_LINKS = Object.freeze({
  depth: Object.freeze([['Im 2022', 'https://doi.org/10.1016/j.jacep.2022.03.007'], ['Kawamura 2023', 'https://doi.org/10.1161/CIRCEP.122.011369']]),
  avn: Object.freeze([['Shen 2025', 'https://doi.org/10.1016/j.hrthm.2024.09.023'], ['Zeng 2024', 'https://doi.org/10.1016/j.jacep.2023.08.030']]),
  imp: Object.freeze([['García-Bolao 2022', 'https://doi.org/10.1016/j.jacep.2022.01.009'], ['Gunawardene 2019', 'https://doi.org/10.1093/europace/euy273'], ['Lepillier 2023', 'https://doi.org/10.3389/fcvm.2023.1169037']])
});
