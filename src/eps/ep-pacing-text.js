/*
 * TR/EN text of the atrial pacing laboratory (ep-pacing-lab.js). Source ids
 * P1-P14 refer to research/EP_ATRIYAL_PACING_KAYNAK_STORYBOARD.md; "el
 * kitabı"/"Handbook" is the Handbook of Cardiac Electrophysiology, ch. 5
 * (5.1A latent preexcitation, 5.5 differential atrial pacing, 5.8B
 * rate-dependent pathways). Numbers are designed teaching values of the
 * model unless the text names them as handbook numbers.
 */
export const PACE_TEXT = Object.freeze({
  tr: {
    heading: 'Atriyal pacing laboratuvarı',
    intro: 'Sürüşü (S1 × N), isteğe bağlı erken uyarıyı (S2) ve pacing yerini seç. Kayıt her atımda olaylardan üretilir; ölçümler olaylardan okunur.',
    mode: 'Protokol',
    modes: { extra: 'S1 × N + S2 (ekstrastimulus)', incremental: 'Artan hızda pacing (yalnız S1)' },
    site: 'Pacing yeri',
    sites: {
      hra: 'Yüksek sağ atriyum (HRA)', 'cs-prox': 'CS proksimal (9-10)', 'cs-dist': 'CS distal (1-2)',
      'halo-910': 'Halo 9-10 (yüksek anterolateral triküspit anulus)', 'halo-78': 'Halo 7-8 (anterolateral anulus)', 'halo-56': 'Halo 5-6 (lateral anulus)',
      'halo-34': 'Halo 3-4 (posterolateral anulus)', 'halo-12': 'Halo 1-2 (alçak lateral, CTI yanında)'
    },
    variant: 'Substrat',
    variants: {
      'ap-left-lateral': 'Bu olgu: concealed sol lateral yol', 'ap-left-manifest': 'Bu olgu: manifest sol lateral yol',
      'ap-left-latent': 'Latent sol lateral yol', 'ap-right-free-wall': 'Manifest sağ serbest duvar yolu', 'ap-posteroseptal': 'Manifest posteroseptal (inferior paraseptal) yol',
      'ap-av-decremental': 'Hıza bağımlı (dekremental) sağ atriyoventriküler yol', 'ap-atriofascicular': 'Atriyofasiküler yol'
    },
    variantNotes: {
      'ap-left-lateral': 'Concealed yol antegrad iletmez: hiçbir atriyal pacing yerinden ya da erkenlikte delta çıkmaz; varlığını ventrikül pacing ya da ortodromik echo gösterir (el kitabı 5.1A).',
      'ap-left-manifest': 'Sol yolda HRA pacing ile preeksitasyon az olabilir; yola yakın CS pacing preeksitasyonu artırır ve S-delta kısalır (el kitabı 5.5; örnekte 500 ms\'de HRA\'dan 150 ms, CS\'den 60 ms). Halo yerleri sağ anulustadır, sol yola uzaktır.',
      'ap-left-latent': 'Latent preeksitasyon: yol antegrad iletir ama sağ atriyumdan çıkan uyarı sol atriyal uca geç ulaşır; ventrikül önce His-Purkinje ile aktive olur ve delta görülmez. Ortaya çıkaran iki manevra: AV düğümde gecikme (erken S2; adenozin ya da verapamil yolu etkilemez) ve yola yakın pacing (CS distal) (el kitabı 5.1A-B, 5.5). Modelde yolun atriyal ucu CS 1-2\'nin 55 ms ötesindedir.',
      'ap-right-free-wall': 'Sağ ve septal yollar HRA pacing ile çoğunlukla belirgin preeksite olur. Yeri bulmak için triküspit anulus boyunca (Halo bipolleri) pace edip en kısa S-delta\'yı ara; S-delta yüzey EKG\'den ölçülür (el kitabı 5.5). Modelde yol Halo 5-6 hizasındadır.',
      'ap-posteroseptal': 'Septal yol da HRA\'dan preeksite olur. Modelde yolun atriyal ucu CS ostiumundadır: en kısa S-delta CS proksimalden (9-10) gelir.',
      'ap-av-decremental': 'Antegrad ileten hıza bağımlı atriyoventriküler yollar nadirdir, genellikle sağdadır. Erken S2 hem AH\'yi hem S-delta\'yı uzatır ama S-delta daha az uzar, bu yüzden preeksitasyon artar (el kitabı Trase 5.8: S1S1 600, S2 300 ms; AH 63\'ten 93 ms\'ye, S-delta 142\'den 155 ms\'ye; HRA\'dan model bu değerleri verir). Ventriküler ucu anulusta olduğundan QRS LBBB\'ye daha az benzer, aks yolun yerine bağlıdır (burada yatay) ve RV apeks görece geç aktive olur.',
      'ap-atriofascicular': 'Atriyofasiküler yol en sık antegrad ileten hıza bağımlı yoldur: genellikle anterolateral triküspit anulustan çıkar, RV apeksi yakınında sağ dala girer. Yavaş iletimi yüzünden sinüste preeksitasyon az ya da yoktur; erken atriyal uyarı, özellikle yolun başlangıcına yakın verilirse, ortaya çıkarır. Preeksite QRS sol akslı LBBB\'ye benzer, en erken aktivasyon RV apekstedir (el kitabı 5.8B). Model antidromik taşikardiyi çizmez.'
    },
    s1: 'S1 siklusu', count: 'S1 sayısı', s2: 'S1-S2 aralığı',
    deliver: 'Uyar', reset: 'Başa dön',
    feedback: { capture: 'Test uyarısı atriyumu yakaladı', avConduction: 'Ventriküle iletim', preexcitation: 'Preeksitasyon (delta)', echo: 'Echo', yes: 'var', no: 'yok' },
    results: { valid: 'Yorumlanabilir test atımı', invalidCapture: 'Yorumlanamaz: yakalama yok' },
    reasons: {
      noCapture: 'Uyarı atriyal refrakter periyoda düştü ve yakalamadı (bu modelde 200 ms). Yol sorusu bu atım için yanıtlanamaz; aralığı uzat.',
      block: 'A yakalandı, H ve V yok: iletim AV düğüm düzeyinde bloke oldu (düğümün refrakter periyodu). Yol varsa o da refrakterdi.',
      wenckebach: 'AH atımdan atıma uzadı ve bir A\'dan sonra H gelmedi: AV düğüm Wenckebach periyodisitesi. Bu siklus modeldeki 1:1 iletim sınırının altında (P1, P2).',
      conducted: 'A, H ve V sırayla geldi; AH uyarının erkenliğiyle uzadı (decremental düğüm iletimi, P1).',
      concealed: 'Delta yok: antegrad yol iletimi görülmedi. Bu, yalnız retrograd ileten (concealed) bir yolu dışlamaz.',
      slowPathway: 'AH belirgin uzun. Yavaş yola geçişin kanıtı, 10 ms daha uzun S2 ile karşılaştırmada ≥50 ms AH artışıdır (P7).',
      echoAvn: 'Uzun AH\'li atımdan sonra tek atriyal echo, His kanalında en erken (konsantrik): yavaş yoldan inip hızlı yoldan dönüşle uyumlu (P5, P6). Model yalnız tek echo çizer; taşikardi sürdürülmez.',
      echoAp: 'Uzun AH\'li atımdan sonra tek atriyal echo, en erken A yolun atriyal ucunda: retrograd yol iletimiyle uyumlu (ortodromik echo). Model tek echo çizer.',
      apRefractory: 'S1\'de delta vardı, test atımında yok: aralık yolun antegrad refrakter periyodunun altında (bu modelde 270 ms). İletim yalnız düğümden (P11).',
      apRefractoryEcho: 'S1\'de delta vardı, S2\'de yok: S2 yolun antegrad refrakter periyodunun altında (bu modelde 270 ms). İletim yalnız düğümden (AH uzun, HV 45 ms), ardından yoldan retrograd tek echo (P11).',
      fusion: 'Delta var ama QRS\'in bir kısmı His-Purkinje ile: füzyon. Yol sabit sürede iletir; düğüm geciktikçe preeksitasyon artar (P9, P10).',
      maximal: 'Ventrikül önce yoldan aktive oldu; His kanalında V, H\'den önce ya da onunla: tam preeksitasyon. Uyarı yolun atriyal ucuna yaklaştıkça S-delta kısalır (P13).',
      latent: 'Yol iletti ama yoldan gelen ventrikül aktivasyonu düğümünkünden sonra kaldı: delta yok (latent preeksitasyon, el kitabı 5.1A). Yolu ortaya çıkarmak için yola yakın pace et (sol yolda CS distal) ya da düğümü geciktir (daha erken S2).',
      decremental: 'Delta var ve yol hıza bağımlı (dekremental): S2\'de S-delta da uzadı ama AH\'den az, bu yüzden preeksitasyon arttı (el kitabı 5.8B, Trase 5.8). Bağlantı tipini RV apeks ayırır: delta-RV negatif ya da sıfırsa (RV apeks en erken) atriyofasiküler, yaklaşık 20 ms pozitifse atriyoventriküler bağlantı düşün.'
    },
    compareSdelta: (d) => ` ΔS-delta ${d >= 0 ? '+' : ''}${d} ms.`,
    compare: (p, n, d) => `Önceki kayıt S2 ${p.s2} ms · AH ${p.ah} ms → şimdi S2 ${n.s2} ms · AH ${n.ah} ms: ΔAH ${d.dAH >= 0 ? '+' : ''}${d.dAH} ms.`,
    jump: ' 10 ms kısalmada ≥50 ms artış: AH sıçraması (P7). Sıçrama çift AV nodal fizyolojiyi gösterir; AVNRT tanısı değildir ve AVNRT\'de her zaman görülmez (P4, P8).',
    noJump: ' Sıçrama ölçütü (10 ms kısalmada ≥50 ms) karşılanmadı.',
    compareHint: 'Karşılaştırma için aynı sürüş ve yerle S2\'yi 10 ms kısaltıp yeniden uyar.',
    question: 'Test atımı ventriküle hangi yoldan iletildi?',
    questionNote: 'Test atımı: ekstrastimulusta S2, artan hızda son S1.',
    answers: { avn: 'AV düğüm', 'avn-slow': 'AV düğüm, yavaş yol', ap: 'Yalnız aksesuar yol (tam preeksitasyon)', fusion: 'İkisi birlikte (füzyon)', none: 'İletim yok' },
    unavailable: 'Test uyarısı yakalamadı; bu atım için yol sorusu yok.',
    grades: { correct: 'Doğru.', partial: 'Doğru, ama daha özgül bir yanıt var: bu atım yavaş yoldan iletildi.', incorrect: 'Bu kayıtla uyuşmuyor.' },
    keyLabel: 'Kayıttaki yanıt',
    evidenceTitle: 'Gözlenen kanıt',
    cannotTitle: 'Bu kayıttan ayırt edilemeyen',
    delta: { yes: 'Delta dalgası var', no: 'Delta dalgası yok' },
    echoLine: (first) => `Echo: en erken A ${first}`,
    cannot: {
      avn: 'Tek atımdan hızlı ve yavaş yol ayrılmaz; sıçrama için S2\'yi 10 ms kısaltıp iki kaydı karşılaştır.',
      'avn-slow': 'Uzun AH tek başına yavaş yol demek değildir; kanıt karşılaştırmadaki sıçramadır. Sıçrama AVNRT tanısı değildir (P4, P8).',
      ap: 'Tam preeksitasyonda düğümün iletip iletmediği yüzey EKG\'den görülmez; His kanalında H\'nin varlığına bak.',
      fusion: 'Füzyon derecesi düğüm gecikmesine ve uyarı yerinin yola uzaklığına bağlıdır; tek atımdan yolun refrakter periyodu çıkmaz.',
      none: 'Blokun düğümde mi His altında mı olduğu His kanalıyla ayrılır: burada A var, H yok (düğüm düzeyi).',
      noDelta: 'Delta yokluğu yolu dışlamaz: yol yalnız retrograd iletebilir (concealed) ya da antegrad iletir ama atriyal uyarı ona geç ulaşır (latent).',
      echo: 'Tek echo sürekli taşikardi değildir; bu model taşikardiyi sürdürmez ve dizi içindeki echo\'ları çizmez.'
    },
    scene: 'Şemada: yeşil çizgi AV düğüm yolu, pembe çizgi aksesuar yol; ortodromik echo\'da mavi devre.',
    limits: 'Model sınırları: atriyal refrakter periyot sabit, dizi ortasında echo ve sürekli taşikardi yok. Dekremental yollar yalnız antegrad iletir; yol ektopisi, His ekstrasistolü ve antidromik taşikardi çizilmez. Yüzey derivasyonları şematiktir (yalnız II ve V1). Kaynaklar P1-P14: research/EP_ATRIYAL_PACING_KAYNAK_STORYBOARD.md; el kitabı bölüm 5.'
  },
  en: {
    heading: 'Atrial pacing laboratory',
    intro: 'Choose the drive (S1 × N), an optional premature stimulus (S2) and the pacing site. The recording is built from events beat by beat; measurements are read from the events.',
    mode: 'Protocol',
    modes: { extra: 'S1 × N + S2 (extrastimulus)', incremental: 'Incremental pacing (S1 only)' },
    site: 'Pacing site',
    sites: {
      hra: 'High right atrium (HRA)', 'cs-prox': 'Proximal CS (9-10)', 'cs-dist': 'Distal CS (1-2)',
      'halo-910': 'Halo 9-10 (high anterolateral tricuspid annulus)', 'halo-78': 'Halo 7-8 (anterolateral annulus)', 'halo-56': 'Halo 5-6 (lateral annulus)',
      'halo-34': 'Halo 3-4 (posterolateral annulus)', 'halo-12': 'Halo 1-2 (low lateral, next to the CTI)'
    },
    variant: 'Substrate',
    variants: {
      'ap-left-lateral': 'This case: concealed left lateral pathway', 'ap-left-manifest': 'This case: manifest left lateral pathway',
      'ap-left-latent': 'Latent left lateral pathway', 'ap-right-free-wall': 'Manifest right free wall pathway', 'ap-posteroseptal': 'Manifest posteroseptal (inferior paraseptal) pathway',
      'ap-av-decremental': 'Rate-dependent (decremental) right atrioventricular pathway', 'ap-atriofascicular': 'Atriofascicular pathway'
    },
    variantNotes: {
      'ap-left-lateral': 'A concealed pathway does not conduct antegradely: no atrial pacing site or prematurity brings out a delta; ventricular pacing or an orthodromic echo shows it (Handbook 5.1A).',
      'ap-left-manifest': 'With a left pathway, HRA pacing may give little preexcitation; CS pacing near the pathway increases it and shortens the S-delta (Handbook 5.5; in its example at 500 ms, 150 ms from the HRA and 60 ms from the CS). The Halo sites lie on the right annulus, far from a left pathway.',
      'ap-left-latent': 'Latent preexcitation: the pathway conducts antegradely, but the impulse from the right atrium reaches its left atrial end late; the ventricle is activated over the His-Purkinje system first and no delta is seen. Two maneuvers bring it out: delay in the AV node (a premature S2; adenosine or verapamil do not affect the pathway) and pacing near the pathway (distal CS) (Handbook 5.1A-B, 5.5). In the model the pathway\'s atrial end lies 55 ms beyond CS 1-2.',
      'ap-right-free-wall': 'Right-sided and septal pathways are usually overtly preexcited with HRA pacing. To locate one, pace along the tricuspid annulus (the Halo bipoles) and look for the shortest S-delta, measured on the surface ECG (Handbook 5.5). In the model the pathway lies at Halo 5-6.',
      'ap-posteroseptal': 'A septal pathway is also preexcited from the HRA. In the model its atrial end is at the CS ostium: the shortest S-delta comes from the proximal CS (9-10).',
      'ap-av-decremental': 'Antegradely conducting rate-dependent atrioventricular pathways are rare and usually right-sided. A premature S2 lengthens both the AH and the S-delta, but the S-delta less, so preexcitation increases (Handbook Tracing 5.8: S1S1 600, S2 300 ms; AH 63 to 93 ms, S-delta 142 to 155 ms; from the HRA the model gives these values). With the ventricular end at the annulus the QRS is less LBBB-like, the axis depends on the site (horizontal here) and the RV apex is activated relatively late.',
      'ap-atriofascicular': 'Atriofascicular pathways are the most frequent antegradely conducting rate-dependent pathways: they usually arise at the anterolateral tricuspid annulus and insert into the right bundle near the RV apex. Their slow conduction gives little or no preexcitation in sinus rhythm; a premature atrial stimulus, especially near the pathway origin, brings it out. The preexcited QRS resembles LBBB with a left axis and the earliest activation is at the RV apex (Handbook 5.8B). The model does not draw antidromic tachycardia.'
    },
    s1: 'S1 cycle length', count: 'Number of S1', s2: 'S1-S2 interval',
    deliver: 'Deliver', reset: 'Start over',
    feedback: { capture: 'Test stimulus captured the atrium', avConduction: 'Conduction to the ventricle', preexcitation: 'Preexcitation (delta)', echo: 'Echo', yes: 'yes', no: 'no' },
    results: { valid: 'Interpretable test beat', invalidCapture: 'Uninterpretable: no capture' },
    reasons: {
      noCapture: 'The stimulus fell in the atrial refractory period and did not capture (200 ms in this model). The route question cannot be answered for this beat; lengthen the interval.',
      block: 'The A captured with no H and no V: conduction blocked at the AV node (its refractory period). A pathway, if present, was refractory too.',
      wenckebach: 'The AH lengthened beat to beat and one A was not followed by an H: AV nodal Wenckebach periodicity. This cycle length is below the model\'s 1:1 conduction limit (P1, P2).',
      conducted: 'A, H and V follow in order; the AH lengthened with prematurity (decremental nodal conduction, P1).',
      concealed: 'No delta: no antegrade pathway conduction is seen. This does not exclude a pathway that conducts only retrogradely (concealed).',
      slowPathway: 'The AH is clearly long. Evidence of a shift to the slow pathway is an AH increase of at least 50 ms against an S2 10 ms longer (P7).',
      echoAvn: 'After a long-AH beat, a single atrial echo, earliest on the His channel (concentric): consistent with conduction down the slow pathway and back up the fast one (P5, P6). The model draws one echo only; no tachycardia is sustained.',
      echoAp: 'After a long-AH beat, a single atrial echo, earliest at the pathway\'s atrial end: consistent with retrograde pathway conduction (orthodromic echo). The model draws one echo.',
      apRefractory: 'The S1 beats had a delta, the test beat has none: the interval is below the pathway\'s antegrade refractory period (270 ms in this model). Conduction is nodal only (P11).',
      apRefractoryEcho: 'The S1 beats had a delta, S2 has none: S2 is below the pathway\'s antegrade refractory period (270 ms in this model). Conduction is nodal only (long AH, HV 45 ms), followed by a single retrograde echo over the pathway (P11).',
      fusion: 'A delta is present but part of the QRS comes over the His-Purkinje system: fusion. The pathway conducts in a fixed time; preexcitation grows as the node delays (P9, P10).',
      maximal: 'The ventricle was activated over the pathway first; on the His channel the V comes before or with the H: full preexcitation. Pacing closer to the pathway\'s atrial end shortens the stimulus-to-delta (P13).',
      latent: 'The pathway conducted, but its ventricular activation came after the nodal one: no delta (latent preexcitation, Handbook 5.1A). To bring it out, pace near the pathway (distal CS for a left pathway) or delay the node (an earlier S2).',
      decremental: 'A delta is present and the pathway is rate dependent (decremental): with S2 the S-delta also lengthened, but less than the AH, so preexcitation increased (Handbook 5.8B, Tracing 5.8). The RV apex tells the connection type: a negative or zero delta-RV (RV apex earliest) suggests an atriofascicular, a delta-RV of about +20 ms an atrioventricular connection.'
    },
    compareSdelta: (d) => ` ΔS-delta ${d >= 0 ? '+' : ''}${d} ms.`,
    compare: (p, n, d) => `Previous recording S2 ${p.s2} ms · AH ${p.ah} ms → now S2 ${n.s2} ms · AH ${n.ah} ms: ΔAH ${d.dAH >= 0 ? '+' : ''}${d.dAH} ms.`,
    jump: ' An increase of at least 50 ms for a 10 ms decrement: an AH jump (P7). A jump shows dual AV nodal physiology; it is not a diagnosis of AVNRT and is not always seen in AVNRT (P4, P8).',
    noJump: ' The jump criterion (at least 50 ms for a 10 ms decrement) is not met.',
    compareHint: 'To compare, keep the drive and site, shorten S2 by 10 ms and deliver again.',
    question: 'Over which route did the test beat reach the ventricle?',
    questionNote: 'Test beat: S2 in the extrastimulus protocol, the last S1 in incremental pacing.',
    answers: { avn: 'AV node', 'avn-slow': 'AV node, slow pathway', ap: 'Accessory pathway only (full preexcitation)', fusion: 'Both (fusion)', none: 'No conduction' },
    unavailable: 'The test stimulus did not capture; there is no route question for this beat.',
    grades: { correct: 'Correct.', partial: 'Correct, but a more specific answer exists: this beat conducted over the slow pathway.', incorrect: 'This does not match the recording.' },
    keyLabel: 'Answer in the recording',
    evidenceTitle: 'Observed evidence',
    cannotTitle: 'Not distinguishable from this recording',
    delta: { yes: 'Delta wave present', no: 'No delta wave' },
    echoLine: (first) => `Echo: earliest A on ${first}`,
    cannot: {
      avn: 'One beat does not separate the fast from the slow pathway; for a jump, shorten S2 by 10 ms and compare the two recordings.',
      'avn-slow': 'A long AH alone does not mean the slow pathway; the evidence is the jump in the comparison. A jump is not a diagnosis of AVNRT (P4, P8).',
      ap: 'With full preexcitation the surface ECG does not show whether the node also conducted; look for an H on the His channel.',
      fusion: 'The degree of fusion depends on nodal delay and on the distance of the pacing site from the pathway; one beat does not give the pathway\'s refractory period.',
      none: 'Whether the block is in the node or below the His is told by the His channel: here there is an A and no H (nodal level).',
      noDelta: 'No delta does not exclude a pathway: it may conduct only retrogradely (concealed), or conduct antegradely with the atrial impulse reaching it late (latent).',
      echo: 'A single echo is not a sustained tachycardia; this model does not sustain tachycardia and does not draw echoes within the train.'
    },
    scene: 'On the schematic: green line the AV nodal route, pink line the accessory pathway; blue circuit for an orthodromic echo.',
    limits: 'Model limits: the atrial refractory period is fixed, there are no echoes within the train and no sustained tachycardia. Decremental pathways conduct antegradely only; pathway ectopy, His extrasystoles and antidromic tachycardia are not drawn. Surface leads are schematic (II and V1 only). Sources P1-P14: research/EP_ATRIYAL_PACING_KAYNAK_STORYBOARD.md; Handbook ch. 5.'
  }
});
