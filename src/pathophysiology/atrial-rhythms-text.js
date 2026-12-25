// Text of the atrial rhythm station. Both languages have the same shape (checked by the unit test).
// cases: [name, reading, short name on the button]; rows: [circuit or focus, II III aVF, V1, target].
export const ATRIAL_TEXT = {
  tr: {
    clock: 'Atriyal aktivasyon', figure: 'Atriyum haritası (devreler LAO görünümünde, kapaklar karşıdan)', strip: 'Yüzey EKG · 25 mm/sn · 10 mm/mV',
    groups: { reference: 'Karşılaştırma', macro: 'Makroreentran flutter', focal: 'Fokal atriyal taşikardi', multi: 'Multifokal' },
    map: { view: 'LAO · ventriküllerden bakış', cs: 'Koroner sinüs', crista: 'Krista terminalis', septum: 'Septum', lateral: 'Lateral', pp: 'P-P (ms)' },
    legend: [['#ffe08a', 'Uyarı cephesi'], ['#dd5148', 'Yeni uyarılmış doku'], ['#a05a69', 'Uyarılabilir doku']],
    columns: ['Ritim', 'Devre veya odak', 'II, III, aVF', 'V1', 'Ablasyon hedefi veya yaklaşım'],
    cases: {
      sinus: ['Sinüs ritmi', 'Uyarı sinüs düğümünden başlar. Sol atriyuma başlıca Bachmann demeti ile geçer. Diğer haritaları bu yayılımla karşılaştırın.', 'Sinüs ritmi'],
      'typical-ccw': ['Tipik flutter, saat yönünün tersine', 'Cephe septumdan yukarı çıkar, lateral duvardan aşağı iner ve kavotriküspit istmustan (CTI) septuma döner. İstmusta ileti yavaştır; F dalgasının platosu bu bölüme denk gelir. Sol atriyum pasif uyarılır.', 'Tipik · saat yönünün tersi'],
      'typical-cw': ['Tipik flutter, saat yönünde (ters tipik)', 'Devre, engeller ve siklus süresi aynıdır; yalnız yön terstir. Cephe septumdan aşağı iner, istmustan laterale geçer ve lateral duvardan yukarı çıkar. F dalgası çentiklidir: ilk tepe septum, ikinci tepe sol atriyumdur.', 'Ters tipik · saat yönünde'],
      'mitral-ccw': ['Perimitral flutter, saat yönünün tersine', 'Cephe mitral anulusun çevresinde döner. Koroner sinüs proksimalden distale uyarılır; ardından lateral duvar yukarı, septum aşağı yönde uyarılır. Sağ atriyum pasiftir. En sık atriyal fibrilasyon ablasyonundan sonra görülür.', 'Perimitral · saat yönünün tersi'],
      'mitral-cw': ['Perimitral flutter, saat yönünde', 'Koroner sinüs distalden proksimale uyarılır, septum yukarı çıkar. İnferior F dalgası negatiftir ve tipik fluttera benzeyebilir. DI\'de pozitif F dalgası perimitral flutter lehinedir.', 'Perimitral · saat yönünde'],
      'at-crista': ['Fokal AT, krista terminalis', 'Uyarı tek noktadan merkezkaç yayılır. P dalgaları arasında izoelektrik hat vardır. V1\'de negatif veya pozitif-negatif P dalgası sağ atriyal odağı gösterir.', 'Krista terminalis'],
      'at-csos': ['Fokal AT, koroner sinüs ostiyumu', 'Uyarı aşağıdan yukarı yayılır: inferior derivasyonlarda derin negatif P, aVL\'de pozitif P. V1\'de P negatif veya izoelektrik başlar, pozitif biter.', 'Koroner sinüs ostiyumu'],
      'at-rspv': ['Fokal AT, sağ üst pulmoner ven', 'Odak sol atriyumun septuma yakın arka duvarındadır. V1\'de P dalgası pozitiftir. İnferior derivasyonlarda P pozitiftir.', 'Sağ üst pulmoner ven'],
      'at-lspv': ['Fokal AT, sol üst pulmoner ven', 'Uyarı soldan sağa yayılır: aVL\'de P negatif, V1\'de geniş ve pozitiftir. İnferior derivasyonlarda P pozitif ve çentiklidir.', 'Sol üst pulmoner ven'],
      mat: ['Multifokal atriyal taşikardi (MAT)', 'En az üç farklı P dalgası vardır; P-P, PR ve R-R aralıkları değişkendir. P dalgaları arasında izoelektrik hat görülür, bu bulgu atriyal fibrilasyondan ayırır. Haritadaki numaralar EKG\'deki P dalgalarıyla aynıdır.', 'MAT']
    },
    rows: {
      sinus: ['Sinüs düğümü', 'Pozitif', 'Pozitif veya bifazik', 'Yok'],
      'typical-ccw': ['Triküspit anulus, CTI bağımlı', 'Negatif testere dişi', 'Pozitif', 'CTI hattı'],
      'typical-cw': ['Triküspit anulus, CTI bağımlı', 'Pozitif, çentikli', 'Negatif', 'CTI hattı'],
      'mitral-ccw': ['Mitral anulus', 'Pozitif; DI ve aVL negatif', 'Pozitif', 'Mitral istmus veya ön hat'],
      'mitral-cw': ['Mitral anulus', 'Negatif; DI ve aVL pozitif', 'Değişken', 'Mitral istmus veya ön hat'],
      'at-crista': ['Sağ atriyum, tek odak', 'Çoğunlukla pozitif', 'Pozitif-negatif veya negatif', 'Odak'],
      'at-csos': ['Sağ atriyum, tek odak', 'Derin negatif', 'Negatif veya izoelektrik, sonra pozitif', 'Odak'],
      'at-rspv': ['Sol atriyum, tek odak', 'Pozitif', 'Pozitif', 'Odak veya ven izolasyonu'],
      'at-lspv': ['Sol atriyum, tek odak', 'Pozitif, çentikli', 'Pozitif, geniş', 'Odak veya ven izolasyonu'],
      mat: ['Birden çok odak', 'Değişken', 'Değişken', 'Altta yatan hastalık (sıklıkla KOAH), elektrolitler']
    },
    points: [
      ['Yön nasıl okunur?', 'Yön, LAO görünümünde kapağa ventrikülden bakılarak tanımlanır. Tipik flutterda saat yönünün tersi septumda yukarı demektir. Aynı hasta iki yönde de flutter yapabilir; hedef istmus değişmez.'],
      ['Yüzey EKG\'nin sınırı', 'Ablasyon veya cerrahi sonrası F dalgası yanıltıcı olabilir. Perimitral flutter tipik flutterı taklit edebilir. Kesin tanı aktivasyon haritası ve entrainment ile konur.'],
      ['Devre mi, odak mı?', 'Makroreentride aktivasyon siklusun tamamını kaplar. Fokal taşikardide yayılım merkezkaçtır ve siklusun yalnız bir bölümünü kaplar; haritada dalgalar arasında sessiz bir süre görülür.']
    ],
    scope: 'Öğretim modelidir; hasta kaydı içermez. Kalp gerçek atlas anatomisidir; üzerindeki yayılım şematiktir: dalga kasın içinden ilerler ve ileti hızı istmuslar dışında her yerde aynıdır. Flutter siklusu 240 ms seçildi. F dalgaları görünsün diye AV ileti 4:1 çizildi; klinikte 2:1 daha sıktır.',
    sources: 'Kaynaklar'
  },
  en: {
    clock: 'Atrial activation', figure: 'Atrial map (circuits in LAO, valves en face)', strip: 'Surface ECG · 25 mm/s · 10 mm/mV',
    groups: { reference: 'Reference', macro: 'Macroreentrant flutter', focal: 'Focal atrial tachycardia', multi: 'Multifocal' },
    map: { view: 'LAO · seen from the ventricles', cs: 'Coronary sinus', crista: 'Crista terminalis', septum: 'Septum', lateral: 'Lateral', pp: 'P-P (ms)' },
    legend: [['#ffe08a', 'Wavefront'], ['#dd5148', 'Tissue just activated'], ['#a05a69', 'Excitable tissue']],
    columns: ['Rhythm', 'Circuit or focus', 'II, III, aVF', 'V1', 'Ablation target or approach'],
    cases: {
      sinus: ['Sinus rhythm', 'The impulse starts in the sinus node. It reaches the left atrium mainly over Bachmann\'s bundle. Compare the other maps with this spread.', 'Sinus rhythm'],
      'typical-ccw': ['Typical flutter, counterclockwise', 'The front climbs the septum, descends the lateral wall and returns to the septum through the cavotricuspid isthmus (CTI). Conduction is slow in the isthmus; the plateau of the F wave falls there. The left atrium is activated passively.', 'Typical · counterclockwise'],
      'typical-cw': ['Typical flutter, clockwise (reverse typical)', 'Circuit, barriers and cycle length are the same; only the direction is reversed. The front descends the septum, crosses the isthmus to the lateral side and climbs the lateral wall. The F wave is notched: the first peak is the septum, the second the left atrium.', 'Reverse typical · clockwise'],
      'mitral-ccw': ['Perimitral flutter, counterclockwise', 'The front turns round the mitral annulus. The coronary sinus is activated from proximal to distal; then the lateral wall is activated upwards and the septum downwards. The right atrium is passive. It is seen mostly after atrial fibrillation ablation.', 'Perimitral · counterclockwise'],
      'mitral-cw': ['Perimitral flutter, clockwise', 'The coronary sinus is activated from distal to proximal and the septum upwards. The inferior F wave is negative and can look like typical flutter. A positive F wave in lead I favours perimitral flutter.', 'Perimitral · clockwise'],
      'at-crista': ['Focal AT, crista terminalis', 'The impulse spreads out from one point. There is an isoelectric line between the P waves. A negative or positive-negative P wave in V1 points to a right atrial focus.', 'Crista terminalis'],
      'at-csos': ['Focal AT, coronary sinus ostium', 'The impulse spreads upwards: deeply negative P waves in the inferior leads, a positive P wave in aVL. In V1 the P wave starts negative or isoelectric and ends positive.', 'Coronary sinus ostium'],
      'at-rspv': ['Focal AT, right superior pulmonary vein', 'The focus is on the posterior left atrial wall near the septum. The P wave is positive in V1. It is positive in the inferior leads.', 'Right superior pulmonary vein'],
      'at-lspv': ['Focal AT, left superior pulmonary vein', 'The impulse spreads from left to right: the P wave is negative in aVL, broad and positive in V1. It is positive and notched in the inferior leads.', 'Left superior pulmonary vein'],
      mat: ['Multifocal atrial tachycardia (MAT)', 'There are at least three different P waves; the P-P, PR and R-R intervals vary. An isoelectric line between the P waves separates it from atrial fibrillation. The numbers on the map match the P waves on the ECG.', 'MAT']
    },
    rows: {
      sinus: ['Sinus node', 'Positive', 'Positive or biphasic', 'None'],
      'typical-ccw': ['Tricuspid annulus, CTI dependent', 'Negative sawtooth', 'Positive', 'CTI line'],
      'typical-cw': ['Tricuspid annulus, CTI dependent', 'Positive, notched', 'Negative', 'CTI line'],
      'mitral-ccw': ['Mitral annulus', 'Positive; I and aVL negative', 'Positive', 'Mitral isthmus or anterior line'],
      'mitral-cw': ['Mitral annulus', 'Negative; I and aVL positive', 'Variable', 'Mitral isthmus or anterior line'],
      'at-crista': ['Right atrium, single focus', 'Mostly positive', 'Positive-negative or negative', 'Focus'],
      'at-csos': ['Right atrium, single focus', 'Deeply negative', 'Negative or isoelectric, then positive', 'Focus'],
      'at-rspv': ['Left atrium, single focus', 'Positive', 'Positive', 'Focus or vein isolation'],
      'at-lspv': ['Left atrium, single focus', 'Positive, notched', 'Positive, broad', 'Focus or vein isolation'],
      mat: ['Several foci', 'Variable', 'Variable', 'Underlying disease (often COPD), electrolytes']
    },
    points: [
      ['How is the direction read?', 'The direction is defined in the LAO view, looking at the valve from the ventricle. In typical flutter, counterclockwise means upwards on the septum. One patient can have flutter in both directions; the target isthmus stays the same.'],
      ['The limit of the surface ECG', 'After ablation or surgery the F wave can mislead. Perimitral flutter can mimic typical flutter. Activation mapping and entrainment make the diagnosis.'],
      ['Circuit or focus?', 'In macroreentry the activation covers the whole cycle. In a focal tachycardia it spreads out from a point and covers only part of the cycle; the map is silent between the waves.']
    ],
    scope: 'A teaching model without patient recordings. The heart is real atlas anatomy; the spread on it is schematic: the wave travels through the muscle at the same speed everywhere except the isthmuses. The flutter cycle was set to 240 ms. AV conduction is drawn 4:1 to keep the F waves visible; 2:1 is more common in practice.',
    sources: 'Sources'
  }
};
