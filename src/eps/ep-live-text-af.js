// Text of the live AF case 'af-incidental' (ep-live-substrates.js; model in ep-live-af.js): AF as a complication of an
// SVT study (Handbook 1.2A iii, p. 4) and AF on the standard catheters (3.6, Tracing 3.6, pp. 67-68). ep-live-text.js
// merges it into LIVE_CASE_TEXT. Teaching wording on designed model values; the handbook's own numbers are the 10% and
// the distal CS cycle of about 150 ms.

const AF_HINTS = {
  tr: [
    'Bazalde normal iletim (AH ~75, HV 45 ms); minimum protokolün hiçbir adımı taşikardi başlatmaz. Atriyal ERP kısadır (~180 ms, öğretim değeri): kısa refrakter periyot AF\'yi kolaylaştırır (el kitabı 3.6A).',
    'AF, SVT için yapılan EP çalışmalarının %10\'una kadarını komplike edebilir (el kitabı 1.2A). Bu olguda yalnız agresif atriyal stimülasyon AF başlatabilir: bir öncekine 200 ms\'den kısa kuplajlı her yakalanan atriyal uyarının küçük bir AF olasılığı vardır (stimülatörde S1 200 ms\'nin altına inmez: örneğin HRA S1 200 × 10 ardından S2 180, S3 170 ms). Daha uzun kuplajlar hiçbir zaman AF başlatmaz (olasılık ve eşik öğretim değeridir).',
    'Epizotların çoğu birkaç saniyede kendiliğinden sonlanır ve sinüs ritmi döner. Süren bir epizot işlemin tamamlanmasını engelleyebilir; kardiyoversiyon gerekir (DC şok, el kitabı 1.2A).',
    'Olgu tohumludur (seed): yeni bir kalpte aynı uyarılar aynı sonucu verir, bu yüzden bir epizot tekrar gösterilebilir. Aynı dizinin her tekrarı yeni bir çekiliştir: AF başlamayabilir, kendiliğinden sonlanabilir ya da sürebilir. Bu olgunun tohumunda yukarıdaki dizi (her biri sinüs ritminde) ilk iki denemede AF başlatmaz, üçüncüde birkaç saniyede kendiliğinden sonlanan, beşincide süren bir AF başlatır.',
    'AF\'yi kateterlerde okuyun (Trase 3.6): yüzeyde organize atriyal aktivite yok, QRS\'ler düzensiz düzensiz. Aktivite bazı yerlerde kaotiktir, örneğin HRA\'da (lokal siklus çok değişken); başka yerlerde oldukça organizedir: distal CS (CS 1-2) amplitüdü değişse de oldukça düzenlidir, siklus ~150 ms. Kaliperle CS 1-2 ve HRA\'da ardışık A-A aralıklarını ölçüp karşılaştırın; CS bipolleri distalden proksimale doğru düzenini kaybeder (öğretim gradyanı).',
    'Düzenli distal CS aktivitesi AF\'yi "süren" bir odak ya da reentri devresinin kanıtı sayılabilir; ama AF kendi kendini sürdürüyor da olabilir (çoklu dalgacık modeli) ve organizasyon derecesini yerel anatomik ve fonksiyonel özellikler belirler (el kitabı 3.6A-B). Kayıt iki yorumu ayırmaz.',
    'His kateteri AF sırasında çok küçük atriyal defleksiyonlar ve her ventrikül elektrogramından önce küçük bir His defleksiyonu kaydeder (HV sinüstekiyle aynı): AF sırasında bile His elektrogramı çoğu zaman bulunabilir (Trase 3.6).',
    'Çoklu dalgacık modelinin belirleyicileri (dalga boyu = iletim hızı × ERP, kritik dalgacık sayısı, atriyum boyutu) AF haritalama sekmesindedir.'
  ],
  en: [
    'Normal conduction at baseline (AH ~75, HV 45 ms); no step of the minimum protocol induces a tachycardia. The atrial ERP is short (~180 ms, a teaching value): a short refractory period favours AF (Handbook 3.6A).',
    'AF may complicate up to 10% of EP studies for SVT (Handbook 1.2A). In this case only aggressive atrial stimulation can start it: every captured atrial stimulus coupled less than 200 ms to the one before carries a small chance of AF (the stimulator\'s S1 does not go below 200 ms: for example HRA S1 200 × 10 followed by S2 180, S3 170 ms). Longer couplings never start it (the chance and the threshold are teaching values).',
    'Most episodes self-terminate within seconds and sinus rhythm returns. A sustained episode may prevent completion of the procedure; cardioversion is then necessary (DC shock, Handbook 1.2A).',
    'The case is seeded: on a new heart the same stimuli give the same result, so an episode can be shown again. Each repeat of the train draws again: AF may not start, may self-terminate or may be sustained. On this case\'s seed the train above (each from sinus rhythm) starts nothing on the first two attempts, a self-terminating episode of a few seconds on the third and a sustained one on the fifth.',
    'Read AF on the catheters (Tracing 3.6): no organized atrial activity on the surface, irregularly irregular QRS complexes. The activity appears chaotic in some places, such as the HRA (a very variable local cycle), and quite organized elsewhere: although the amplitude varies, the distal CS (CS 1-2) is quite regular, with a cycle of about 150 ms. Measure successive A-A intervals on CS 1-2 and on the HRA with the calipers and compare them; the CS bipoles lose organization from distal to proximal (a teaching gradient).',
    'Regular distal CS activity could be taken as possible evidence of a focus or reentrant circuit "driving" the AF; conversely the AF could be self-sustained (the multiple wavelet hypothesis), with a variable degree of organization dictated by local anatomical and functional features (Handbook 3.6A-B). The recording does not separate the two.',
    'During AF the His catheter records very small atrial deflections and a small His deflection before each ventricular electrogram (HV as in sinus rhythm): even during AF a His bundle electrogram can very often be located (Tracing 3.6).',
    'The determinants of the multiple wavelet model (wavelength = conduction velocity × ERP, the critical number of wavelets, atrial size) are in the AF mapping tab.'
  ]
};

/** The incidental AF case of the live laboratory. */
export const AF_CASE_TEXT = Object.freeze({
  'af-incidental': {
    tr: { name: 'SVT çalışmasında AF (komplikasyon, Trase 3.6)', hints: AF_HINTS.tr },
    en: { name: 'AF during an SVT study (complication, Tracing 3.6)', hints: AF_HINTS.en }
  }
});
