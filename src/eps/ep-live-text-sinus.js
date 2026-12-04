// Texts of the sinus region cases of the live EP laboratory (ep-live-substrates.js 'sinus-tachycardia',
// 'sinus-node-reentry', 'sinus-node-disease') and of the readouts that meet a sinus tachycardia: the atrial or
// ventricular overdrive (ep-live-maneuvers.js analyzeOverdrive: sinus), the adenosine bolus (ep-live-bolus.js
// readBolus: kind 'sinus') and pacing stopped with a fast sinus rhythm. Handbook 3.1A-C (pp. 55-56, Tracing 3.1).
// ep-live-text.js merges them into LIVE_TEXT and LIVE_CASE_TEXT. Teaching wording on designed model values.

export const SINUS_TEXT = Object.freeze({
  tr: Object.freeze({
    verdict: Object.freeze({
      sinusSuppressed: 'Pacing öncesi ritim sinüs ritmiydi (sinüs taşikardisi): overdrive sinüs düğümünü baskıladı ama sonlandırmadı. Pacing bitince ilk sinüs atımı geç geldi, sonra aynı P dalgası ve atriyal diziyle önceki siklus döndü. Fizyolojik sinüs taşikardisi pacing ile başlamaz; overdrive onu yalnız baskılar (el kitabı 3.1A). Reentri olmadığı için PPI−TCL, SA−VA ve ΔVA yorumlanmaz.'
    }),
    coach: Object.freeze({
      bolusSinus: (n) => `Adenozin AV düğümde geçici blok yaptı (blokta ${n.aBlock} A, ${n.vBlock} V): sinüs P dalgaları aynı siklus ve atriyal diziyle sürdü, yalnız QRS'ler düştü. Ritim AV düğüme bağımlı değil; sinüs taşikardisi (TCL ${n.tcl} ms) AV blokla durmaz (el kitabı 3.1A). Adenozinin sinüs düğümüne etkisi bu modelde yoktur.`
    }),
    stoppedSinus: (bpm) => `Uyarı durduruldu; sinüs taşikardisi sürüyor (~${bpm}/dk). Pacing onu başlatmaz ve durdurmaz, overdrive yalnız baskılar (el kitabı 3.1A).`
  }),
  en: Object.freeze({
    verdict: Object.freeze({
      sinusSuppressed: 'The rhythm before pacing was sinus (sinus tachycardia): overdrive suppressed the sinus node and did not end it. After pacing the first sinus beat came late, then the previous cycle returned with the same P wave and atrial sequence. Physiological sinus tachycardia is not initiated by pacing; overdrive only suppresses it (Handbook 3.1A). It is not reentry, so PPI−TCL, SA−VA and delta VA are not read.'
    }),
    coach: Object.freeze({
      bolusSinus: (n) => `Adenosine caused transient AV nodal block (${n.aBlock} A, ${n.vBlock} V in the block): the sinus P waves went on with the same cycle and atrial sequence, only the QRS complexes dropped. The rhythm does not depend on the AV node; a sinus tachycardia (TCL ${n.tcl} ms) does not stop with AV block (Handbook 3.1A). The effect of adenosine on the sinus node is not modelled.`
    }),
    stoppedSinus: (bpm) => `Pacing stopped; the sinus tachycardia goes on (~${bpm}/min). Pacing neither starts nor stops it; overdrive only suppresses it (Handbook 3.1A).`
  })
});

const ST_HINTS = {
  tr: [
    'Dinlenmede sinüs siklusu 500 ms (120/dk, öğretim değeri). P dalgası ve atriyal dizi sinüs ritminin aynısı: HRA en erken, sonra His, CS proksimalden distale. Sinüs bölgesi aritmileri P morfolojisi ve aktivasyon dizisiyle fizyolojik sinüs taşikardisinden ayrılamaz; ayrım yalnız davranıştan gelir (el kitabı 3.1).',
    'Paroksismal değildir, kademeli başlar ve biter: izoproterenol verince siklus atım atım kısalır (~350 ms), kesince yine kademeli uzar; beta bloker yavaşlatır (~575 ms). Hız otonom tonusa ve ilaçlara duyarlıdır (öğretim değerleri).',
    'Pacing başlatmaz: hiçbir ekstrastimulus ya da burst yeni bir ritim başlatmaz. Atriyal overdrive (manevra) sinüs düğümünü baskılar ama sonlandırmaz: pacing bitince ilk sinüs atımı geç gelir, sonra aynı siklus döner (el kitabı 3.1A). Reentri olmadığı için PPI−TCL ve VA bağlantısı okunmaz.',
    'V overdrive sırasında atriyumlar retrograd yakalanır; pacing bitince sinüs ritmi aynı siklusla geri gelir. Adenozin bolusu AV düğümde geçici blok yapar: P dalgaları sürer, yalnız QRS\'ler düşer.',
    'Uygunsuz (kronik) sinüs taşikardisi: hız (>100/dk) sürekli ve görünür bir nedeni yok; en çok genç kadınlarda. Bir başka biçimi efor ya da strese abartılı yanıttır (dinlenmede normal hız, merdiven çıkarken hızla ~140/dk). Bunun dışında fizyolojik sinüs taşikardisinden ayrılamaz. Tedavi gerekiyorsa genelde beta bloker; ilaca dirençli inatçı semptomlarda nadiren sinüs düğümünün kateterle modifikasyonu (el kitabı 3.1B).',
    'Fizyolojik sinüs taşikardisi EP laboratuvarında bile sinüs bölgesinden kaynaklanan patolojik aritmilerden çok daha sık görülür (el kitabı 3.1A). Ani başlayıp biten, ekstrastimulusla başlayan sinüs P\'li taşikardi için Sinüs nodu reentrisi olgusuyla karşılaştırın.'
  ],
  en: [
    'Resting sinus cycle 500 ms (120/min, a teaching value). The P wave and the atrial sequence are those of sinus rhythm: HRA earliest, then the His, CS proximal to distal. Arrhythmias of the sinus node region cannot be told from physiological sinus tachycardia by the P-wave morphology or the activation sequence; only their behaviour separates them (Handbook 3.1).',
    'It is not paroxysmal; onset and offset are gradual: with isoproterenol the cycle shortens beat by beat (~350 ms) and lengthens gradually again when it is stopped; a beta-blocker slows it (~575 ms). The rate is sensitive to autonomic tone and drugs (teaching values).',
    'Pacing does not initiate it: no extrastimulus or burst starts a new rhythm. Atrial overdrive (maneuver) suppresses the sinus node but does not end it: after pacing the first sinus beat comes late, then the same cycle returns (Handbook 3.1A). It is not reentry, so PPI−TCL and VA linking are not read.',
    'During V overdrive the atria are captured retrogradely; after pacing sinus rhythm returns at the same cycle. An adenosine bolus causes transient AV nodal block: the P waves go on, only the QRS complexes drop.',
    'Inappropriate (chronic) sinus tachycardia: the rate (>100/min) is continuous with no apparent cause; young women are most often affected. Another form is an exaggerated response to exercise or stress (a normal rate at rest that rises quickly to ~140/min on climbing stairs). Otherwise it cannot be told from physiological sinus tachycardia. Treatment, if needed at all, is generally a beta-blocker; catheter modification of the sinus node is occasionally performed for intractable, drug-refractory symptoms (Handbook 3.1B).',
    'Physiological sinus tachycardia is far more common, even in the EP laboratory, than any pathological arrhythmia of the sinus node region (Handbook 3.1A). For a tachycardia with a sinus P wave, abrupt onset and offset and induction by an extrastimulus, compare the Sinus node reentry case.'
  ]
};

const SNRT_HINTS = {
  tr: [
    'Bazalde sinüs ritmi (800 ms). HRA S1 600 + S2: S2 280-340 ms taşikardiyi ani başlatır (siklus 450 ms); 340 ms\'den uzun ya da 280 ms\'den kısa S2 başlatmaz (öğretim değerleri).',
    'En erken atriyal aktivasyon sinüs düğümü bölgesindedir: P dalgası ve atriyal dizi (HRA, His, CS proksimalden distale) sinüs ritminin aynısı. Tanıyı davranış koydurur: paroksismal, ani başlangıç ve bitiş, atriyal ekstrastimuluslarla başlama ve sonlanma (el kitabı 3.1C).',
    'Burst atriyal pacing (ör. 240 ms) ya da son A\'ya en çok 340 ms kuplajlı bir ekstrastimulus taşikardiyi ani bitirir ve sinüs ritmi aynı P ve A dizisiyle döner (Trase 3.1: taşikardi siklusu 450 ms, sonraki sinüs 600 ms; bu olguda sinüs 800 ms).',
    'TCL\'den biraz hızlı atriyal overdrive (manevra) onu entrain eder: HRA\'dan PPI−TCL kısa (~10 ms), CS distalden daha uzun (öğretim değerleri).',
    'AV düğüme bağımlı değildir: adenozin AV blok yapar ve A\'lar sürer. El kitabı adenozin yanıtını vermez; bu model adenozinle yalnız AV düğümü etkiler. Kardiyoversiyon sonlandırır.',
    'Çoğu kez EP laboratuvarında rastlantısal bir bulgudur, semptomların nedeni değildir; klinik sorun olduğunda genelde antiaritmik ilaçla tedavi edilir (el kitabı 3.1C). Bu modelde ablasyon hedefi yoktur.',
    'Sinüs taşikardisinden farkı: sinüs taşikardisi kademeli başlar ve biter, pacing ile başlamaz ve overdrive onu yalnız baskılar.'
  ],
  en: [
    'Sinus rhythm at baseline (800 ms). HRA S1 600 + S2: an S2 of 280-340 ms starts the tachycardia abruptly (cycle 450 ms); an S2 longer than 340 or shorter than 280 ms does not (teaching values).',
    'The earliest atrial activation is in the sinus node region: the P wave and the atrial sequence (HRA, His, CS proximal to distal) are those of sinus rhythm. The behaviour makes the diagnosis: paroxysmal, with abrupt onset and offset, initiated and stopped by atrial extrastimuli (Handbook 3.1C).',
    'Burst atrial pacing (e.g. 240 ms) or an extrastimulus coupled at most 340 ms to the last A stops the tachycardia abruptly, and sinus rhythm resumes with the same P and A sequence (Tracing 3.1: tachycardia cycle 450 ms, the sinus that follows 600 ms; sinus 800 ms in this case).',
    'Atrial overdrive a little faster than the TCL (maneuver) entrains it: a short PPI−TCL from the HRA (~10 ms), longer from the distal CS (teaching values).',
    'It does not depend on the AV node: adenosine causes AV block and the A waves go on. The handbook gives no adenosine response; in this model adenosine acts on the AV node only. Cardioversion stops it.',
    'It is frequently an incidental finding in the EP laboratory rather than the cause of symptoms; when it is a clinical problem it is generally treated with antiarrhythmic drugs (Handbook 3.1C). There is no ablation target for it in this model.',
    'Unlike sinus tachycardia, which starts and stops gradually, is not initiated by pacing and is only suppressed by overdrive.'
  ]
};

/** Sinus region cases (the sinus node dysfunction entry moved here from ep-live-text.js). */
export const SINUS_CASE_TEXT = Object.freeze({
  'sinus-node-disease': {
    tr: { name: 'Sinüs düğümü disfonksiyonu', hints: ['Sinüs hızı yavaş (siklus 1000 ms); AV iletim normal.', 'SNRT protokolü (HRA 800-350 ms, 30\'ar atım): her siklustan sonra ilk sinüs atımı geç gelir; en uzun değerler 500 ms\'de, ardından gelen sikluslar da uzun kalır (TRT > 5 s).', 'Düzeltilmiş SNRT (SNRT − sinüs siklusu) > 550 ms anormaldir; burada belirgin uzun.', 'SACT protokolü normal (~75 ms): bu vakada bozulan sinüs düğümünün kendi toparlanmasıdır, düğümle atriyum arasındaki iletim değil.', 'Hiçbir protokol taşikardi başlatmaz.'] },
    en: { name: 'Sinus node dysfunction', hints: ['Slow sinus rate (cycle 1000 ms); normal AV conduction.', 'SNRT protocol (HRA 800-350 ms, 30 beats each): after each cycle the first sinus beat comes late; the longest values come at 500 ms and the cycles after it stay long too (TRT > 5 s).', 'A corrected SNRT (SNRT − sinus cycle) > 550 ms is abnormal; here clearly prolonged.', 'The SACT protocol is normal (~75 ms): what fails in this case is the sinus node\'s own recovery, not conduction between the node and the atrium.', 'No protocol induces a tachycardia.'] }
  },
  'sinus-tachycardia': {
    tr: { name: 'Sinüs taşikardisi (fizyolojik ya da uygunsuz)', hints: ST_HINTS.tr },
    en: { name: 'Sinus tachycardia (physiological or inappropriate)', hints: ST_HINTS.en }
  },
  'sinus-node-reentry': {
    tr: { name: 'Sinüs nodu reentrisi', hints: SNRT_HINTS.tr },
    en: { name: 'Sinus node reentry', hints: SNRT_HINTS.en }
  }
});
