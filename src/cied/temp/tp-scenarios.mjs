/**
 * Cases of the temporary pacing simulator (cied/#/temp): the patient (rhythm, wire thresholds and
 * signal sizes, hemodynamics), the box as found, the dials the learner may turn, the tasks and one
 * question. Invented patients with designed teaching numbers. A task is done when its `done`
 * test holds for what was observed since the last dial change (tp-session.mjs).
 */
const w = (tr, en) => Object.freeze({ tr, en });
const frozen = (x) => { Object.values(x).forEach((v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) frozen(v); }); return Object.freeze(x); };

/** Time a pause must last before the underlying rhythm counts as seen (ms). */
export const PAUSE_LOOK_MS = 4000;
const looked = (o) => o.pauseMs >= PAUSE_LOOK_MS;
const lastV = (o, n) => (o.device.length >= n ? o.device.slice(-n) : []);
const allPaced = (o, n) => { const x = lastV(o, n); return x.length === n && x.every((e) => e.paced && e.captured); };
const allSensed = (o, n) => { const x = lastV(o, n); return x.length === n && x.every((e) => !e.paced && e.cause === 'V'); };
const tracked = (o, n) => { const x = lastV(o, n); return x.length === n && x.every((e) => e.paced && e.captured && e.after === 'sense'); };

export const SCENARIOS = frozen([
  {
    id: 'af', seed: 11,
    title: w('Hız, uyarı ve algılama', 'Rate, pacing and sensing'),
    vignette: w('72 yaş, biyoprotez AVR sonrası 2. gün. Epikardiyal atriyal ve ventriküler teller DDD 90/dk ile bağlı. Tansiyon düşük seyrediyor ve pil aralıklı uyarıyor.', '72 years old, day 2 after a bioprosthetic AVR. Epicardial atrial and ventricular wires, DDD 90/min. The pressure runs low and the box paces on and off.'),
    patient: { rhythm: { kind: 'af', rate: 82 }, aAmp: 0.3, vAmp: 8, aThreshold: 3, vThreshold: 3,
      hemo: { pp: 56, tau: 700, refRr: 730, paced: 0.7, kick: 0, startMap: 68, spo2: 96 } },
    settings: { mode: 'DDD', rate: 90, aOut: 10, vOut: 10, aSens: 0.5, vSens: 2, av: 160, pvarp: 300 },
    unlocked: ['rate'],
    tasks: [
      { id: 'underlying', text: w('PAUSE ile uyarıyı 4 saniye durdur ve alttaki ritmi gör.', 'Hold pacing with PAUSE for 4 seconds and look at the underlying rhythm.'), done: looked },
      { id: 'overdrive', text: w('Hızı artır: art arda 6 ventrikül atımının hepsi uyarılmış olsun.', 'Raise the rate until 6 ventricular beats in a row are paced.'), done: (o) => allPaced(o, 6) },
      { id: 'inhibit', text: w('Hızı 60/dk veya altına indir: 6 atımın hepsi algılansın, V uyarısı inhibe olsun.', 'Lower the rate to 60/min or less: 6 beats in a row are sensed and V pacing is inhibited.'), done: (o) => o.settings.rate <= 60 && allSensed(o, 6) }
    ],
    question: {
      text: w('Hız düşünce tansiyon neden yükseldi?', 'Why did the pressure rise at the lower rate?'),
      options: [w('Atriyal katkı geri geldi', 'The atrial kick returned'), w('Ventrikül normal ileti yolundan uyarıldı ve doluş süresi uzadı', 'The ventricles were activated through the normal conduction system and had more time to fill'), w('Ventrikül çıkış akımı azaldı', 'The ventricular output current fell')],
      answer: 1,
      why: w('Alttaki ritim AF: atriyal katkı iki durumda da yok. Epikardiyal RV uyarısı senkroniyi bozar, yüksek hız doluşu kısaltır. Hızı kontrollü AF varken yedek VVI genellikle yeterlidir; DDD, f dalgalarını algılarsa ventrikülü hızlı izleyebilir.', 'The underlying rhythm is AF, so there is no atrial kick either way. Epicardial RV pacing causes dyssynchrony and a high rate shortens filling. With rate-controlled AF, backup VVI is usually enough; DDD can track f waves fast if it senses them.')
    }
  },
  {
    id: 'sync', seed: 5,
    title: w('AV senkronisi: VVI ve DDD', 'AV synchrony: VVI and DDD'),
    vignette: w('64 yaş, mitral kapak cerrahisi sonrası 1. gün. İki tel de çalışıyor, pil VVI 90/dk. Tansiyon sınırda, arter trasesi atımdan atıma değişiyor.', '64 years old, day 1 after mitral valve surgery. Both wires work, the box runs VVI 90/min. The pressure is borderline and the arterial trace changes from beat to beat.'),
    patient: { rhythm: { kind: 'sinus', rate: 84, pr: null, escape: 34 }, aAmp: 2.5, vAmp: 7, aThreshold: 2, vThreshold: 3,
      hemo: { pp: 62, tau: 760, refRr: 714, paced: 0.85, kick: 0.3, startMap: 70, spo2: 97 } },
    settings: { mode: 'VVI', rate: 90, aOut: 8, vOut: 10, aSens: 0.5, vSens: 2, av: 160, pvarp: 300 },
    unlocked: ['mode', 'rate', 'av', 'pvarp'],
    tasks: [
      { id: 'underlying', text: w('PAUSE ile 4 saniye bekle: P dalgaları ile QRS ilişkisine bak.', 'Hold pacing for 4 seconds: look at how the P waves relate to the QRS.'), done: looked },
      { id: 'track', text: w('AV senkronisini geri getir: 6 atımda da V uyarısı algılanan P dalgasını izlesin.', 'Restore AV synchrony: 6 V paces in a row each follow a sensed P wave.'), done: (o) => tracked(o, 6) }
    ],
    question: {
      text: w('Sinüs hızı 84/dk. DDD 90/dk’da neden her P dalgası izlenmez?', 'The sinus rate is 84/min. Why does DDD at 90/min not track every P wave?'),
      options: [w('PVARP çok kısa', 'PVARP is too short'), w('Alt hız sinüs hızından yüksek; pil atriyumu önce uyarır', 'The lower rate is above the sinus rate, so the box paces the atrium first'), w('Atriyal eşik çok yüksek', 'The atrial threshold is too high')],
      answer: 1,
      why: w('Alt hız sinüs hızının üstündeyse DDD, atriyumu ve ventrikülü sırayla uyarır; senkroni yine vardır ama P dalgası uyarılmıştır. Alt hız sinüs hızının altına inince pil P dalgasını algılar ve AV aralığı sonunda ventrikülü uyarır.', 'With a lower rate above the sinus rate, DDD paces the atrium and then the ventricle: still synchronous, but the P wave is paced. Below the sinus rate, the box senses the P wave and paces the ventricle at the end of the AV interval.')
    }
  },
  {
    id: 'capture', seed: 7,
    title: w('Yakalama kaybı ve eşik', 'Loss of capture and threshold'),
    vignette: w('58 yaş, aort kökü cerrahisi sonrası 5. gün, tam AV blok. Ventriküler tel VVI 80/dk. Uyarı ışığı yanıyor ama nabız yavaş.', '58 years old, day 5 after aortic root surgery, complete AV block. Ventricular wire, VVI 80/min. The PACE light flashes but the pulse is slow.'),
    patient: { rhythm: { kind: 'sinus', rate: 88, pr: null, escape: 36 }, aAmp: 2, vAmp: 7, aThreshold: 3, vThreshold: 7,
      hemo: { pp: 60, tau: 760, refRr: 750, paced: 0.88, kick: 0.15, startMap: 58, spo2: 95 } },
    settings: { mode: 'VVI', rate: 80, aOut: 0, vOut: 5, aSens: 0.5, vSens: 2, av: 160, pvarp: 300 },
    unlocked: ['vOut'],
    tasks: [
      { id: 'recapture', text: w('V çıkışını artır: 6 uyarının hepsi QRS oluştursun.', 'Raise the V output until 6 stimuli in a row each give a QRS.'), done: (o) => allPaced(o, 6) },
      { id: 'threshold', text: w('Çıkışı 1 mA adımlarla azalt ve yakalamanın kaybolduğu değeri bul.', 'Lower the output in 1 mA steps and find where capture is lost.'), done: (o) => o.device.some((e) => e.paced && !e.captured) },
      { id: 'margin', text: w('Çıkışı eşiğin en az 2 katına ayarla; 6 uyarı da yakalasın.', 'Set the output to at least twice the threshold, with 6 captured stimuli.'), done: (o) => o.settings.vOut >= 14 && allPaced(o, 6) }
    ],
    question: {
      text: w('Epikardiyal telde eşik günler içinde yükseldi. Kalan güvenlik payı yetmezse sıradaki adım nedir?', 'The threshold of an epicardial wire rose over days. What is next if the safety margin runs out?'),
      options: [w('Duyarlılık sayısını düşürmek', 'Lower the sensitivity number'), w('Bağlantı ve polariteyi denetleyip transvenöz uyarıyı hazırlamak', 'Check connections and polarity, and prepare transvenous pacing'), w('PVARP’yi uzatmak', 'Lengthen PVARP')],
      answer: 1,
      why: w('Eşik telin ucundaki ödem ve fibrozla yükselir. Önce hasta ve bağlantılar denetlenir; polarite değişimi veya cilt elektrodu ile tek kutuplu kurulum eşiği düşürebilir. Pile bağımlı hastada transvenöz ve transkutan yedek hazır tutulur.', 'Edema and fibrosis at the wire tip raise the threshold. Check the patient and the connections first; reversed polarity or a unipolar setup with a skin electrode can lower it. Keep transvenous and transcutaneous backup ready in a pacing-dependent patient.')
    }
  },
  {
    id: 'undersensing', seed: 9,
    title: w('Az algılama', 'Undersensing'),
    vignette: w('69 yaş, CABG sonrası 3. gün, kendi sinüs ritmi 82/dk. Pil VVI 70/dk yedek olarak bağlı, ama monitörde QRS ile ilgisiz uyarı çizgileri var.', '69 years old, day 3 after CABG, own sinus rhythm 82/min. The box is on backup VVI 70/min, but the monitor shows stimuli unrelated to the QRS.'),
    patient: { rhythm: { kind: 'sinus', rate: 82, pr: 160, escape: 40 }, aAmp: 2, vAmp: 3.2, aThreshold: 3, vThreshold: 3,
      hemo: { pp: 58, tau: 780, refRr: 730, paced: 0.78, kick: 0.2, startMap: 82, spo2: 97 } },
    settings: { mode: 'VVI', rate: 70, aOut: 0, vOut: 10, aSens: 0.5, vSens: 8, av: 160, pvarp: 300 },
    unlocked: ['vSens'],
    tasks: [
      { id: 'sense', text: w('V duyarlılığını ayarla: 6 QRS art arda algılansın.', 'Set the V sensitivity so that 6 QRS complexes in a row are sensed.'), done: (o) => allSensed(o, 6) },
      { id: 'margin', text: w('R dalgası 3,2 mV. En az 2 kat algılama payı bırak (1,5 mV veya altı).', 'The R wave is 3.2 mV. Leave at least a twofold sensing margin (1.5 mV or less).'), done: (o) => o.settings.vSens <= 1.6 && allSensed(o, 6) }
    ],
    question: {
      text: w('Bu tablonun en önemli tehlikesi nedir?', 'What is the main danger here?'),
      options: [w('T dalgasına düşen uyarı ile ventriküler aritmi', 'A stimulus on the T wave can start a ventricular arrhythmia'), w('Pil bataryasının erken bitmesi', 'The battery runs down early'), w('Atriyal fibrilasyonun gizlenmesi', 'Atrial fibrillation is hidden')],
      answer: 0,
      why: w('Algılanmayan QRS pili durdurmaz; uyarı duyarlı döneme (T dalgası) düşebilir. Az algılamada mV sayısı düşürülür: küçük sayı daha duyarlı demektir. Bu simülatör VF oluşturmaz.', 'An unsensed QRS does not inhibit the box, so a stimulus can fall in the vulnerable period (T wave). For undersensing, lower the mV number: a smaller number is more sensitive. This simulator does not produce VF.')
    }
  },
  {
    id: 'oversensing', seed: 13,
    title: w('Aşırı algılama ve acil DOO', 'Oversensing and emergency DOO'),
    vignette: w('61 yaş, kapak cerrahisi sonrası tam AV blok, pile bağımlı. VVI 80/dk. Kablo oynadıkça parazit oluşuyor ve uyarı saniyelerce duruyor.', '61 years old, complete AV block after valve surgery, pacing-dependent. VVI 80/min. Noise appears when the cable moves and pacing stops for seconds.'),
    patient: { rhythm: { kind: 'sinus', rate: 86, pr: null, escape: 26 }, aAmp: 2, vAmp: 8, aThreshold: 3, vThreshold: 4,
      noise: { startMs: 3000, periodMs: 7000, burstMs: 4200, gapMs: 90, amplitude: 1.2 },
      hemo: { pp: 60, tau: 760, refRr: 750, paced: 0.88, kick: 0.15, startMap: 72, spo2: 96 } },
    settings: { mode: 'VVI', rate: 80, aOut: 0, vOut: 10, aSens: 0.5, vSens: 0.5, av: 160, pvarp: 300 },
    unlocked: ['mode', 'vSens'],
    tasks: [
      { id: 'emergency', text: w('Önce hastayı güvene al: acil DOO tuşuna bas, 5 uyarı yakalasın.', 'Make the patient safe first: press the emergency DOO key and see 5 captured stimuli.'), done: (o) => o.emergency && allPaced(o, 5) },
      { id: 'demand', text: w('DOO’dan çık. V duyarlılığını 1,5 ile 4 mV arasına getir; parazite rağmen 10 uyarı kesintisiz sürsün.', 'Leave DOO. Set the V sensitivity between 1.5 and 4 mV, so that 10 paces run on through the noise.'), done: (o) => !o.emergency && o.settings.mode === 'VVI' && o.settings.vSens >= 1.5 && o.settings.vSens <= 4 && allPaced(o, 10) }
    ],
    question: {
      text: w('Neden kalıcı olarak DOO’da bırakılmaz?', 'Why not stay in DOO?'),
      options: [w('DOO ventrikülü uyarmaz', 'DOO does not pace the ventricle'), w('Algılama yoktur; kendi atımı dönerse uyarı T dalgasına düşebilir', 'There is no sensing; if own beats return, a stimulus can fall on the T wave'), w('DOO yalnız AF’de çalışır', 'DOO works only in AF')],
      answer: 1,
      why: w('Asenkron mod paraziti görmez, bu yüzden acilde güvenlidir. Ama hastanın kendi atımlarını da görmez. Neden giderilince (kablo, bağlantı, koter) talep moduna dönülür.', 'An asynchronous mode cannot see noise, which makes it safe in an emergency. It cannot see the patient’s own beats either. Return to a demand mode once the cause (cable, connection, diathermy) is fixed.')
    }
  },
  {
    id: 'crosstalk', seed: 17,
    title: w('Çapraz algılama (crosstalk)', 'Crosstalk'),
    vignette: w('74 yaş, AVR sonrası tam AV blok ve yavaş sinüs ritmi. DDD 80/dk, A çıkışı en yüksek değerde. Atriyal uyarıyı P dalgası izliyor, ardından QRS gelmiyor.', '74 years old, complete AV block and slow sinus rhythm after AVR. DDD 80/min with the A output at maximum. A P wave follows each atrial stimulus, but no QRS comes after it.'),
    patient: { rhythm: { kind: 'sinus', rate: 50, pr: null, escape: 28 }, aAmp: 2, vAmp: 6, aThreshold: 3, vThreshold: 3,
      hemo: { pp: 60, tau: 780, refRr: 750, paced: 0.86, kick: 0.25, startMap: 60, spo2: 95 } },
    settings: { mode: 'DDD', rate: 80, aOut: 20, vOut: 10, aSens: 0.5, vSens: 0.8, av: 160, pvarp: 300 },
    unlocked: ['aOut', 'vSens'],
    tasks: [
      { id: 'restore', text: w('V uyarısını geri getir: DDD’de 6 V uyarısı art arda yakalasın.', 'Bring V pacing back: 6 captured V paces in a row in DDD.'), done: (o) => o.settings.mode === 'DDD' && allPaced(o, 6) },
      { id: 'margins', text: w('Payları koru: A çıkışı 6–12 mA (eşik 3), V duyarlılığı 1,5–3 mV (R dalgası 6 mV).', 'Keep the margins: A output 6–12 mA (threshold 3), V sensitivity 1.5–3 mV (R wave 6 mV).'), done: (o) => o.settings.aOut >= 6 && o.settings.aOut <= 12 && o.settings.vSens >= 1.5 && o.settings.vSens <= 3 && allPaced(o, 6) }
    ],
    question: {
      text: w('V kanalında ne oldu?', 'What happened on the V channel?'),
      options: [w('Atriyal uyarı artefaktı QRS sanıldı ve V uyarısı inhibe oldu', 'The atrial stimulus was taken for a QRS and V pacing was inhibited'), w('Ventriküler tel yerinden çıktı', 'The ventricular wire came off'), w('PVARP P dalgasını gizledi', 'PVARP hid the P wave')],
      answer: 0,
      why: w('Yüksek A çıkışı ve çok duyarlı V kanalı birlikte crosstalk oluşturur. AV blokta sonuç asistolidir. A çıkışı azaltılır veya V mV sayısı artırılır; çoğu cihaz kısa bir ventriküler körleme de kullanır. Bu modelde güvenlik uyarısı (safety pacing) yoktur.', 'A high A output with a very sensitive V channel causes crosstalk. In AV block the result is asystole. Lower the A output or raise the V mV number; most devices also use a short ventricular blanking period. This model has no safety pacing.')
    }
  }
]);

export const scenarioById = (id) => SCENARIOS.find((s) => s.id === id) || null;
