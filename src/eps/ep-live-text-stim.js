// Texts of the stimulator output and sensing controls of the live EP laboratory (ep-live-output-ui.js,
// ep-live-output.js, ep-live-stim.js): output and pulse width, the threshold test and the twice-threshold rule
// (Handbook 1.4A, p. 10), sensed S2 and fixed or inhibited pacing (1.4A), step-up and long-short sequences
// (2.7C, p. 49; p. 52). ep-live-text.js merges them into LIVE_TEXT as `out`. Teaching wording on model values.

const ERP_NAME = (x) => (x.ventricular ? 'VERP' : 'AERP');

export const STIM_OUT_TEXT = Object.freeze({
  tr: Object.freeze({
    title: 'Çıkış ve algılama',
    ma: 'Çıkış (mA)', pw: 'Darbe genişliği (ms)', mode: 'Sürekli pacing modu', dir: 'Otomatik ekstrastimulus yönü',
    modes: Object.freeze({ fixed: 'Sabit (asenkron)', inhibited: 'İnhibe (algılayınca uyarmaz)' }),
    dirs: Object.freeze({ down: 'Dekrement (uzundan kısaya)', up: 'Step-up (kısadan uzuna)' }),
    measure: 'Eşik ölç', twice: 'Çıkış = 2 × eşik', longShort: 'Uzun-kısa ön ayarı',
    running: (x) => `Eşik ölçümü: ${x.site}, sabit siklus ${x.s1} ms, çıkış ${x.from} mA'den basamaklarla iniyor. Yakalamanın kaybolduğu yere bakın.`,
    read: (x) => `Diyastolik eşik ${x.site}: ${x.threshold} mA (${x.pw} ms)${x.lost != null ? `; ${x.lost} mA'de yakalama yok, uyarı yalnız artefakt` : ''}. Çıkışı bu yerin eşiğinin iki katına ayarlayın: ${x.twice} mA (el kitabı 1.4A).`,
    inconsistent: 'Eşiğin üstünde de yakalama kaybı oldu: uyarı spontan atımın refrakterine düştü. Sabit siklusu (S1) ritimden kısa seçip tekrarlayın.',
    none: (x) => `${x.site}: en yüksek çıkışta (${x.from} mA) bile yakalama yok. Çıkışı ya da darbe genişliğini artırın.`,
    advice: Object.freeze({
      below: (x) => `Çıkış ${x.ma} mA, ${x.site} eşiğinin (${x.threshold} mA) altında: uyarılar yalnız artefakt verir, yakalama yok.`,
      under2x: (x) => `Çıkış ${x.ma} mA, eşiğin iki katından (${x.twice} mA) düşük: güvenlik payı yok. Çıkış her uyarı yeri için ölçülen diyastolik eşiğin iki katına ayarlanır.`,
      ok: (x) => `Çıkış ${x.ma} mA, ${x.site} eşiğinin iki katı (${x.twice} mA) ya da üstü.`,
      unmeasured: (x) => `${x.site} için eşik ölçülmedi: eşik her uyarı yerinde ayrı ölçülür ("Eşik ölç").`
    }),
    note: 'Sabit akım stimülatörü: uygun kateter pozisyonunda 2 ms darbe genişliğinde atriyumda 3 mA, ventrikülde 2 mA altında eşik genellikle elde edilir; hastalıklı miyokardda, koroner sinüs gibi alışılmadık yerlerde ve antiaritmik ilaç altında daha yüksek eşik kabul edilebilir. Çıkış her yer için ölçülen diyastolik eşiğin iki katına ayarlanır (el kitabı 1.4A). Yer eşikleri ve kısa darbede eşiğin artışı (kronaksi 0,5 ms) öğretim değeridir. Çıkış stimülatör düğmelerine uygulanır; protokoller ve manevralar yeterli çıkış varsayar. S1 sayısı 0: ekstrastimuluslar algılanan son atıma kuplajlanır (algılanan S2, sinüs ritminde ya da taşikardide). Step-up: ilk kuplaj çok kısa (alt sınır, ör. 100 ms) ve yakalama olana dek uzatılır; ERP\'nin hemen üstünde tekrarlanan uyarıları önler ve indüksiyon riskini azaltabilir (el kitabı 2.7C). Uzun-kısa: uzun S2, kısa S3; dal bloğu desenlerini ortaya çıkarabilir, kısa-uzun-kısa diziler dal demeti reentrisinin indüksiyonunu kolaylaştırabilir.',
    sensedTag: 'Algılanan ', sensedMissed: ' (algılanan atım beklenen yerde değildi)', noSensed: 'Algılanan S2 için algılanacak bir atım yok.',
    sensedLabel: (site, extras) => `${site} algılanan atım + ${extras}`,
    subDelivered: ' Çıkış eşiğin altında: yalnız artefakt, yakalama yok.',
    contMode: Object.freeze({
      fixed: ' Sabit mod: uyarılar ritmi dinlemez ve spontan atımlarla yarışır (refrakterde yakalamaz ya da erken atım yapar).',
      inhibited: ' İnhibe mod: siklus içinde algılanan atımda uyarı verilmez; zamanlama algılanan atımdan yeniden başlar.'
    }),
    stepUpSum: (x) => `Step-up ${x.label}: ${x.erp != null ? `${ERP_NAME(x)} ${x.erp} ms (yakalamayan en uzun kuplaj), ilk yakalama ${x.firstCapture} ms`
      : x.firstCapture != null ? `ilk kuplaj ${x.firstCapture} ms yakaladı: ERP daha kısa, alt sınırı düşürün`
        : x.reason === 'induced' ? `taşikardi başladı (${x.induced} ms)` : x.reason === 'stopped' ? 'durduruldu' : 'üst sınıra kadar yakalama yok'}. ${x.drives} dizi; ERP'nin hemen üstünde tekrarlanan uyarı yok (el kitabı 2.7C). Step-up doku ERP'sini okur; AV nodal ERP, sıçrama ve echo için dekrement kullanın.`
  }),
  en: Object.freeze({
    title: 'Output and sensing',
    ma: 'Output (mA)', pw: 'Pulse width (ms)', mode: 'Continuous pacing mode', dir: 'Auto extrastimulus direction',
    modes: Object.freeze({ fixed: 'Fixed (asynchronous)', inhibited: 'Inhibited (withheld when sensed)' }),
    dirs: Object.freeze({ down: 'Decrement (long to short)', up: 'Step-up (short to long)' }),
    measure: 'Measure threshold', twice: 'Output = 2 × threshold', longShort: 'Long-short preset',
    running: (x) => `Threshold test: ${x.site}, fixed cycle ${x.s1} ms, output stepping down from ${x.from} mA. Watch where capture is lost.`,
    read: (x) => `Diastolic threshold ${x.site}: ${x.threshold} mA (${x.pw} ms)${x.lost != null ? `; no capture at ${x.lost} mA, the stimulus gives an artifact only` : ''}. Set the output at twice this site's threshold: ${x.twice} mA (Handbook 1.4A).`,
    inconsistent: 'Capture was also lost above the threshold: the stimulus met the refractory period of a spontaneous beat. Choose a fixed cycle (S1) shorter than the rhythm and repeat.',
    none: (x) => `${x.site}: no capture even at the top output (${x.from} mA). Raise the output or the pulse width.`,
    advice: Object.freeze({
      below: (x) => `Output ${x.ma} mA is below the ${x.site} threshold (${x.threshold} mA): the stimuli give artifacts only, no capture.`,
      under2x: (x) => `Output ${x.ma} mA is under twice the threshold (${x.twice} mA): no safety margin. The output is set at twice the diastolic threshold measured at each site.`,
      ok: (x) => `Output ${x.ma} mA is at or above twice the ${x.site} threshold (${x.twice} mA).`,
      unmeasured: (x) => `No threshold measured at ${x.site}: the threshold is measured at each pacing site ("Measure threshold").`
    }),
    note: 'Constant-current stimulator: with satisfactory catheter positions thresholds under 3 mA for the atrium and 2 mA for the ventricle at a 2 ms pulse width can usually be achieved; higher thresholds may have to be accepted in diseased myocardium, at unusual sites such as the coronary sinus and with antiarrhythmic drugs. The output is set at twice the diastolic threshold measured at each location (Handbook 1.4A). The site thresholds and the rise at shorter pulse widths (chronaxie 0.5 ms) are teaching values. The output applies to the stimulator buttons; protocols and maneuvers assume an adequate output. S1 count 0: the extrastimuli are coupled to the last sensed beat (sensed S2, in sinus rhythm or tachycardia). Step-up: the first coupling is very short (the lower limit, e.g. 100 ms) and lengthens until capture; it avoids repeated extrastimuli just above the ERP and may reduce the risk of induction (Handbook 2.7C). Long-short: a long S2, a short S3; it may provoke bundle branch block patterns, and short-long-short sequences may facilitate induction of bundle branch reentry.',
    sensedTag: 'Sensed ', sensedMissed: ' (the sensed beat was not where expected)', noSensed: 'No beat to sense for a sensed S2.',
    sensedLabel: (site, extras) => `${site} sensed beat + ${extras}`,
    subDelivered: ' Output below threshold: artifact only, no capture.',
    contMode: Object.freeze({
      fixed: ' Fixed mode: the stimuli ignore the rhythm and compete with spontaneous beats (no capture in their refractory period, or a premature beat).',
      inhibited: ' Inhibited mode: no stimulus when a beat is sensed within the cycle; timing restarts from the sensed beat.'
    }),
    stepUpSum: (x) => `Step-up ${x.label}: ${x.erp != null ? `${ERP_NAME(x)} ${x.erp} ms (the longest coupling that failed to capture), first capture ${x.firstCapture} ms`
      : x.firstCapture != null ? `the first coupling ${x.firstCapture} ms captured: the ERP is shorter, lower the lower limit`
        : x.reason === 'induced' ? `a tachycardia started (${x.induced} ms)` : x.reason === 'stopped' ? 'stopped' : 'no capture up to the upper limit'}. ${x.drives} drives; no repeated extrastimuli just above the ERP (Handbook 2.7C). Step-up reads the tissue ERP; use a decrement for the AV nodal ERP, jumps and echoes.`
  })
});
