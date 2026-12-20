// Text of the simple three-step algorithm (wpw-braunwald-guide.js).
// Site names come from WPW_LOC_TEXT so all algorithms use one vocabulary.
export const BW_TEXT = {
  tr: {
    title: 'Basit algoritma (Braunwald): 3 soruda aksesuar yol yeri',
    intro: 'Üç soru sırayla taraf, duvar ve yüksekliği belirler. V1 tarafı, prekordiyal geçiş septum ile serbest duvarı, inferior delta dalgaları ön ile arka bölümü ayırır. Her seçim aşağıdaki şematik EKG’yi ve kapak düzlemi haritasını değiştirir.',
    stepLabel: 'Adım',
    steps: {
      v1: { name: 'V1 delta dalgası', question: 'V1’de delta dalgası hangi yöndedir?', options: { pos: 'Pozitif', negIso: 'Negatif / izoelektrik' } },
      transition: { name: 'Prekordiyal geçiş', question: 'QRS hangi derivasyonda ilk kez pozitif olur (R ≥ S)?', options: { v2: 'V2 (erken)', v3: 'V3', v4plus: 'V4 veya sonrası' } },
      lateral: { name: 'D1 / aVL delta dalgası', question: 'Sol tarafta geçiş zaten V1’dedir. D1 ve aVL delta dalgası hangi yöndedir?', options: { negIso: 'Negatif / izoelektrik', pos: 'Pozitif' } },
      inferior: { name: 'İnferior delta dalgaları', question: 'D2, D3 ve aVF’de delta dalgası nasıldır?', options: { neg: 'Derin negatif', iso: 'İzoelektrik', pos: 'Dik pozitif' } }
    },
    means: {
      left: 'Sol taraf (mitral annülüs)', right: 'Sağ taraf veya septum',
      septal: 'Septal / paraseptal yol', free: 'Serbest duvar yolu',
      posterior: 'Posterior (inferior) yol', anterior: 'Anterior (superior) yol', mid: 'Orta bölge yolu'
    },
    lateralNote: 'Bu adım Braunwald şemasında yoktur. Sol yolda V1 zaten pozitif olduğundan geçiş bilgi vermez; D1/aVL kuralı Arruda adım 1’den alınmıştır.',
    next: 'Sonraki soru:',
    result: 'Olası bölge',
    alternatives: 'Diğer aday',
    none: 'Uygun aday yok',
    loadArruda: 'Bu bölgeyi Arruda algoritmasında aç',
    reset: 'Sıfırla',
    preview: 'Şematik 12 derivasyonlu EKG (seçimlere göre çizilir, gerçek kayıt değildir)',
    previewHint: 'Gri derivasyonlar henüz bilinmeyen bulguları gösterir. Turuncu çizgi delta dalgasıdır.',
    mapTitle: 'Kapak düzlemi (LAO görünüm)',
    mapZones: { right: 'SAĞ', left: 'SOL', septal: 'SEPTUM', anterior: 'ANTERİOR', mid: 'ORTA', posterior: 'POSTERİOR' },
    flags: {
      greyZone: 'V3 gri bölgedir. Fitzpatrick 1994’te V2–V3 geçişi sağ septal, V4 sonrası sağ lateral yol gösterir; V3–V4 arasında ek ölçüt gerekir. Braunwald şeması V3’ü serbest duvar sayar.',
      epicardial: 'D2’de delta dalgası belirgin negatifse subepikardiyal posteroseptal yol (koroner sinüs, orta kardiyak ven) olasıdır (Arruda adım 2).',
      midOrMitral: 'İzoelektrik inferior delta midseptal yolu düşündürür. Arruda algoritmasında aVF izoelektrik ise mitral posteroseptal yol da adaydır.',
      fibrous: 'Mitral annülüsün anterior bölümü (saat 10–12–2, aorto-mitral devamlılık) fibröz dokudur ve klasik Kent demeti içermez. Bulguları yeniden değerlendirin: sol anterolateral veya anteroseptal (para-Hisian) yol olabilir.',
      leftSeptalV1: 'Sol posteroseptal yollarda V1 delta dalgası negatif veya izoelektrik olabilir, QRS ise V1’de pozitiftir. Arruda bu yolu septal dalda arar.'
    },
    verify: {
      title: 'Doğrulama: algoritma kaynaklarla karşılaştırıldı',
      ok: [
        'V1 delta yönü taraf ayrımında geçerlidir. Fitzpatrick 1994’te geçiş V1’de veya öncesinde ise yol soldadır, V2 sonrasında ise sağdadır.',
        'Erken geçiş septal, geç geçiş serbest duvar yolunu gösterir. Fitzpatrick: V2–V3 sağ septal, V4 sonrası sağ lateral.',
        'İnferior delta toplamı yüksekliği ayırır. Fitzpatrick: toplam +2 veya üstü anteroseptal, −1 ile +1 arası midseptal, −2 veya altı posteroseptal.'
      ],
      caveats: [
        '“Negatif V1 = sağ taraf” ifadesi septal yolları da kapsar. Bu nedenle ikinci adım gereklidir.',
        'V3 geçişi gri bölgedir; Braunwald V3’ü serbest duvar sayar, Fitzpatrick V3–V4 için ek ölçüt kullanır.',
        'Sol yolda V1 zaten pozitif olduğundan geçiş adımı bilgi vermez. Bu modül sol tarafta D1/aVL deltasını kullanır.',
        'Güncel anatomik adlandırmada “posterior” inferior, “anterior” superior bölgeye karşılık gelir.',
        'Delta dalgasını ilk 20–40 ms’de, tam preeksitasyonda değerlendirin. Füzyon ve az preeksitasyon tüm algoritmaları yanıltır.'
      ],
      sourceNote: 'Braunwald kitabındaki şekil sayfası doğrudan karşılaştırılmadı; kural kökeni ve sayısal eşikler PubMed üzerinden Fitzpatrick 1994 ve Arruda 1998 ile denetlendi.'
    },
    quiz: {
      title: 'Kendini sına',
      intro: 'Yeni vaka şematik EKG’yi çizer. Haritada yolun yerine tıklayın.',
      start: 'Yeni vaka', reveal: 'Cevabı göster',
      ask: 'Bu EKG’de aksesuar yol nerededir? Haritada bir bölgeye tıklayın.',
      exact: 'Doğru.', acceptable: 'Kabul edilebilir: algoritma bu bölgeyi de aday gösterir. En olası yanıt:', wrong: 'Yanlış. Doğru yanıt:',
      score: 'Puan'
    },
    source: 'Kaynak: Braunwald’s Heart Disease, preeksitasyon bölümü (basit algoritma). Doğrulama: Fitzpatrick AP ve ark. J Am Coll Cardiol 1994;23:107-16; Arruda MS ve ark. J Cardiovasc Electrophysiol 1998;9:2-12. Öğretim amaçlı şemadır; kesin yer intrakardiyak haritalamayla belirlenir.'
  },
  en: {
    title: 'Simple algorithm (Braunwald): the pathway site in 3 questions',
    intro: 'Three questions find the side, the wall and the level in sequence. V1 gives the side, the precordial transition separates septum from free wall, and the inferior delta waves separate anterior from posterior. Each choice changes the schematic ECG and the valve-plane map below.',
    stepLabel: 'Step',
    steps: {
      v1: { name: 'V1 delta wave', question: 'Which direction has the delta wave in V1?', options: { pos: 'Positive', negIso: 'Negative / isoelectric' } },
      transition: { name: 'Precordial transition', question: 'In which lead does the QRS first become upright (R ≥ S)?', options: { v2: 'V2 (early)', v3: 'V3', v4plus: 'V4 or later' } },
      lateral: { name: 'Lead I / aVL delta wave', question: 'On the left side the transition is already at V1. Which direction has the delta wave in I and aVL?', options: { negIso: 'Negative / isoelectric', pos: 'Positive' } },
      inferior: { name: 'Inferior delta waves', question: 'How are the delta waves in II, III and aVF?', options: { neg: 'Deeply negative', iso: 'Isoelectric', pos: 'Steeply positive' } }
    },
    means: {
      left: 'Left side (mitral annulus)', right: 'Right side or septum',
      septal: 'Septal / paraseptal pathway', free: 'Free wall pathway',
      posterior: 'Posterior (inferior) pathway', anterior: 'Anterior (superior) pathway', mid: 'Mid pathway'
    },
    lateralNote: 'This step is not in the Braunwald scheme. With a left pathway V1 is already positive, so the transition gives no information; the lead I / aVL rule comes from Arruda step 1.',
    next: 'Next question:',
    result: 'Probable region',
    alternatives: 'Other candidate',
    none: 'No suitable candidate',
    loadArruda: 'Open this region in the Arruda algorithm',
    reset: 'Reset',
    preview: 'Schematic 12-lead ECG (drawn from your choices, not a recording)',
    previewHint: 'Grey leads show findings that are not known yet. The orange stroke is the delta wave.',
    mapTitle: 'Valve plane (LAO view)',
    mapZones: { right: 'RIGHT', left: 'LEFT', septal: 'SEPTUM', anterior: 'ANTERIOR', mid: 'MID', posterior: 'POSTERIOR' },
    flags: {
      greyZone: 'V3 is a grey zone. In Fitzpatrick 1994 a V2–V3 transition shows a right septal and a transition after V4 a right lateral pathway; between V3 and V4 an additional criterion is necessary. The Braunwald scheme counts V3 as free wall.',
      epicardial: 'If the delta wave in II is clearly negative, a subepicardial posteroseptal pathway (coronary sinus, middle cardiac vein) is probable (Arruda step 2).',
      midOrMitral: 'An isoelectric inferior delta suggests a midseptal pathway. In the Arruda algorithm an isoelectric aVF also makes a mitral posteroseptal pathway a candidate.',
      fibrous: 'The anterior mitral annulus (10–12–2 o’clock, aortomitral continuity) is fibrous tissue with no classic Kent bundle. Check the findings again: a left anterolateral or an anteroseptal (para-Hisian) pathway is possible.',
      leftSeptalV1: 'With left posteroseptal pathways the V1 delta wave can be negative or isoelectric while the QRS in V1 is positive. Arruda looks for this pathway in the septal branch.'
    },
    verify: {
      title: 'Verification: the algorithm compared with its sources',
      ok: [
        'The V1 delta direction is valid for the side. In Fitzpatrick 1994 a transition at or before V1 means a left pathway and a transition after V2 a right pathway.',
        'An early transition shows a septal pathway and a late transition a free wall pathway. Fitzpatrick: V2–V3 right septal, after V4 right lateral.',
        'The sum of the inferior delta waves separates the level. Fitzpatrick: +2 or more anteroseptal, −1 to +1 midseptal, −2 or less posteroseptal.'
      ],
      caveats: [
        '“Negative V1 = right side” includes the septal pathways. That is why the second step is necessary.',
        'A V3 transition is a grey zone; Braunwald counts V3 as free wall, Fitzpatrick uses an additional criterion for V3–V4.',
        'With a left pathway V1 is already positive, so the transition step gives no information. This module uses the lead I / aVL delta on the left side.',
        'In current anatomical names “posterior” is the inferior region and “anterior” the superior region.',
        'Read the delta wave in its first 20–40 ms with full pre-excitation. Fusion and minimal pre-excitation mislead every algorithm.'
      ],
      sourceNote: 'The figure page of the Braunwald textbook was not compared directly; the origin of the rules and the numerical cut-offs were checked through PubMed against Fitzpatrick 1994 and Arruda 1998.'
    },
    quiz: {
      title: 'Test yourself',
      intro: 'A new case draws the schematic ECG. Click the pathway site on the map.',
      start: 'New case', reveal: 'Show the answer',
      ask: 'Where is the accessory pathway on this ECG? Click a region on the map.',
      exact: 'Correct.', acceptable: 'Acceptable: the algorithm also gives this region as a candidate. Most probable answer:', wrong: 'Wrong. Correct answer:',
      score: 'Score'
    },
    source: 'Source: Braunwald’s Heart Disease, pre-excitation chapter (simple algorithm). Verification: Fitzpatrick AP et al. J Am Coll Cardiol 1994;23:107-16; Arruda MS et al. J Cardiovasc Electrophysiol 1998;9:2-12. Teaching schematic; intracardiac mapping finds the exact site.'
  }
};

export const BW_LINKS = Object.freeze([
  Object.freeze(['Fitzpatrick 1994', 'https://doi.org/10.1016/0735-1097(94)90508-8']),
  Object.freeze(['Arruda 1998', 'https://doi.org/10.1111/j.1540-8167.1998.tb00861.x'])
]);
