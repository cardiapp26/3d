/*
 * Text of the handbook strips in ep-cases-dx.js, Turkish and English, keyed
 * by the same recording ids, plus the maneuver cards those strips introduce.
 * ep-case-text.js merges DX_CLIP_TEXT into EP_CLIP_TEXT and DX_MANEUVERS into
 * EP_MANEUVERS. Same rules as ep-case-text.js: diagnosis strips carry a
 * neutral text and a separate evidence text; numbers quote the strip's
 * calipers and are teaching values unless the handbook gives them.
 */

/** Maneuver cards of the handbook strips: goal / precondition / expected / inference / pitfall. */
export const DX_MANEUVERS = Object.freeze({
  'v-extra': {
    tr: {
      name: 'Ventriküler ekstrastimulus (retrograd eğri)',
      goal: 'Retrograd VA iletim eğrisini taramak: S2 erkenleştikçe düzgün dekremanı, VA sıçramasını ve atipik echoyu aramak; sıçramanın yerini retrograd His ile bulmak.',
      precondition: 'Sürüş (S1) ve S2 ventrikülü yakalamalı ve retrograd VA iletimi olmalı. VA\'yı bölmek için retrograd His görülmeli; uzun kuplajda çoğu zaman V içinde gömülüdür.',
      expected: 'Uzun kuplajda uyarı His-Purkinje sisteminden yukarı çıkar ve AV düğümün hızlı yolundan atriyuma ulaşır; S2 erkenleştikçe VA genellikle düzgün uzar. Ani VA artışının (sıçrama) iki yeri vardır: HA (hızlı yol bloğu, yavaş yoldan iletim, en erken A proksimal CS\'ye kayar, bazen hızlı yoldan atipik echo V\') veya VH (retrograd sağ dal bloğu, uyarı septumu geçip sol daldan His\'e çıkar, retrograd His V\'den ayrılır).',
      inference: 'Sıçrama VH\'deyse His-Purkinje gecikmesidir, çift nodal yol kanıtı değildir; HA\'daysa ve en erken A proksimal CS\'ye kaymışsa çift retrograd AV nodal yol lehinedir. El kitabı yazarlarının deneyiminde VA sıçraması daha sık infra-His gecikmeye bağlıdır (el kitabı 4.3).',
      pitfall: 'Retrograd His görülmeden VA sıçraması bölünemez; VA sıçraması tek başına çift nodal yol demek değildir. Eksantrik retrograd dizi aksesuar yolu düşündürür ve ayrıca değerlendirilir.'
    },
    en: {
      name: 'Ventricular extrastimulus (retrograde curve)',
      goal: 'Scan the retrograde VA conduction curve: look for smooth decrement, a VA jump and an atypical echo as S2 shortens; locate a jump with the retrograde His.',
      precondition: 'Drive (S1) and S2 must capture the ventricle, with retrograde VA conduction. Splitting the VA needs a visible retrograde His; at long coupling it is often buried in the V.',
      expected: 'At long coupling the impulse climbs the His-Purkinje system and reaches the atrium over the fast pathway of the AV node; as S2 shortens the VA usually lengthens smoothly. A sudden VA increase (jump) has two sites: the HA (fast pathway block, conduction up the slow pathway, earliest A shifts to the proximal CS, sometimes an atypical echo V\' down the fast pathway) or the VH (retrograde right bundle block, the impulse crosses the septum and climbs the left bundle, the retrograde His moves out of the V).',
      inference: 'A jump in the VH is His-Purkinje delay, not proof of dual nodal pathways; a jump in the HA with the earliest A shifted to the proximal CS favors dual retrograde AV nodal pathways. In the handbook authors\' experience a VA jump is more often due to infra-His delay (Handbook 4.3).',
      pitfall: 'Without a retrograde His the VA jump cannot be split; a VA jump alone does not mean dual nodal pathways. An eccentric retrograde sequence suggests an accessory pathway and is assessed separately.'
    }
  }
});

/** Clip text of the handbook strips, keyed by recording id. */
export const DX_CLIP_TEXT = Object.freeze({
  'his-extrasystole': {
    tr: { btn: 'Dar vuru',
      title: 'His ekstrasistolü: QRS normalleşmesi preeksitasyonu kanıtlar',
      neutral: 'Sinüs ritmi; aralarda bir dar QRS var. Her vuruda His kanalında H\'den önce A olup olmadığını, HV\'yi ve yüzeyde deltayı kendiniz işaretleyin; sonraki sinüs vurusuyla karşılaştırın.',
      evidence: 'Üçüncü vuru bir His ekstrasistolüdür: H önünde atriyal aktivasyon olmadan gelir, HV 45 ms, QRS dar ve deltasızdır. Uyarı AV kavşakta, yoldan uzakta doğar ve ventriküllere yalnız His-Purkinje sistemiyle iner; atriyumlar aynı anda retrograd depolarize olur (His A, V\'den 10 ms sonra; H-A 55 ms). Sinüs vurularında delta vardır ve H-delta 25 ms\'dir; His vurusundan sonraki sinüs vurusu yine preeksitedir. QRS\'nin His ekstrasistolüyle normalleşmesi, anormal QRS\'nin preeksitasyondan kaynaklandığının kanıtı sayılır (el kitabı 5.1C, Trase 5.1c; o hastada sol serbest duvar yolu vardı). Sol lateral ABL\'de lokal V sinüste deltadan önce gelir, His vurusunda ise QRS içinde geç kalır.'
    },
    en: { btn: 'Narrow beat',
      title: 'His extrasystole: a normalized QRS proves pre-excitation',
      neutral: 'Sinus rhythm with one narrow QRS among the beats. On each beat mark whether an A precedes the H on the His channel, the HV and the surface delta yourself; compare the next sinus beat.',
      evidence: 'The third beat is a His extrasystole: the H comes with no atrial activation before it, HV is 45 ms and the QRS is narrow without a delta. The impulse arises at the AV junction, far from the pathway, and reaches the ventricles over the His-Purkinje system only; the atria depolarize retrogradely at the same time (His A 10 ms after the V; H-A 55 ms). The sinus beats carry a delta with an H-delta of 25 ms, and the sinus beat after the His beat is pre-excited again. Normalization of the QRS with a His extrasystole is regarded as proof that the abnormal QRS is due to pre-excitation (Handbook 5.1C, Tracing 5.1c; that patient had a left free wall pathway). At the left lateral ABL the local V precedes the delta in sinus but falls late inside the QRS on the His beat.'
    }
  },
  'ph-parahis-rva': {
    tr: { btn: 'Para-Hisian (RVA)', title: 'Para-Hisian pacing: RV apeks kanalı, proksimal CS en erken (el kitabı örneği)', text: 'Pacing 500 ms siklusla (el kitabı Trase 5.7). 2. ve 3. vurularda His capture vardır: QRS dar ve RV apeks erken (uyarı-RVA 40 ms). 1. ve 4. vurularda His capture kaybolur: QRS geniş ve uyarı-RVA 85 ms\'ye uzar. RVA kanalı His\'in hangi vuruda yakalandığını gösterir. Buna karşın S-A neredeyse değişmez (120 ve 125 ms, 5 ms fark) ve en erken A her vuruda proksimal CS\'tedir: retrograd iletim yalnız AV düğümden değildir, septuma yakın bir aksesuar yol olasıdır. Yol olmasaydı His capture kaybı S-A\'yı en az 50 ms uzatırdı. El kitabı örneğinde (S-A yaklaşık 125 ms) yol midseptal bölgede ablate edilmiştir. 5 ms fark ve RVA süreleri öğretim değeridir.' },
    en: { btn: 'Para-Hisian (RVA)', title: 'Para-Hisian pacing: RV apex channel, proximal CS earliest (handbook example)', text: 'Pacing at a 500 ms cycle (Handbook Tracing 5.7). Beats 2 and 3 capture the His: the QRS is narrow and the RV apex early (stimulus to RVA 40 ms). Beats 1 and 4 lose His capture: the QRS is wide and the stimulus to RVA lengthens to 85 ms. The RVA channel shows on which beats the His was captured. Yet the S-A barely changes (120 and 125 ms, a 5 ms difference) and the earliest A is on the proximal CS throughout: retrograde conduction is not solely over the node, and a pathway near the septum is probably present. Without a pathway, loss of His capture would lengthen the S-A by at least 50 ms. In the handbook example (S-A about 125 ms) the pathway was ablated in the midseptal region. The 5 ms difference and the RVA times are teaching values.' }
  },
  'v-extra-infrahis': {
    tr: { btn: 'V ekstrastimulus', title: 'RV ekstrastimulus: infra-His gecikmeye bağlı VA sıçraması', text: 'RV\'den S1 600 ms sürüş ve S2 320 ms (el kitabı Trase 4.3b). Sürüş vurularında küçük retrograd His (H1) paced V\'nin hemen arkasındadır: VH 70 ms, HA 55 ms, VA 125 ms. S2\'de VA 220 ms\'ye çıkar (95 ms sıçrama). VA His\'e göre bölününce artışın neredeyse tamamı VH\'dedir (70\'ten 160 ms\'ye); HA yalnız 55\'ten 60 ms\'ye uzar. Gecikme AV düğümde değil His-Purkinje sistemindedir: sağ dalda retrograd blok olur, uyarı septumu geçip sol daldan His\'e ulaşır ve normalde V içinde gömülü retrograd His dışarı çıkar. Retrograd dizi konsantrik kalır. Çift retrograd nodal yolda ise sıçrama HA\'dadır ve en erken A proksimal CS\'ye kayar (el kitabı 4.3A). El kitabı yazarlarının deneyiminde VA sıçraması daha sık infra-His gecikmeye bağlıdır (4.3B). Süreler öğretim değeridir.' },
    en: { btn: 'V extrastimulus', title: 'RV extrastimulus: VA jump from infra-His delay', text: 'RV drive S1 600 ms and S2 320 ms (Handbook Tracing 4.3b). On the drive beats a small retrograde His (H1) sits just after the paced V: VH 70 ms, HA 55 ms, VA 125 ms. After S2 the VA rises to 220 ms (a 95 ms jump). Split at the His, almost all of the increase is in the VH (70 to 160 ms); the HA lengthens only from 55 to 60 ms. The delay is in the His-Purkinje system, not the AV node: retrograde block in the right bundle sends the impulse across the septum and up the left bundle, and the retrograde His, normally buried in the V, moves out. The retrograde sequence stays concentric. With dual retrograde nodal pathways the jump is in the HA and the earliest A shifts to the proximal CS (Handbook 4.3A). In the handbook authors\' experience a VA jump is more often due to infra-His delay (4.3B). The intervals are teaching values.' }
  },
  'two-for-one': {
    tr: { btn: 'İki-için-bir', title: '"İki-için-bir" yanıt: tek atriyal uyarıya iki ventrikül yanıtı', text: 'S1 500 ms, S2 410 ms (el kitabı Trase 4.1d). S2 tek bir atriyal aktivasyon (A2) yapar ama onu iki His-ventrikül yanıtı izler: önce hızlı yoldan H2 V2 (A2H2 120 ms), sonra yavaş yoldan H2\' V2\' (A2H2\' 320 ms, V2-V2\' 200 ms). Alt AV nodal doku iki iletim arasında toparlanabildiği için olur ve çift AV nodal yol fizyolojisini gösterir. İkinci yanıt hızlı yoldan geri dönüp tek bir atriyal echo yapar (His bölgesinde VA 30 ms); sürekli taşikardi başlamaz. Bu yanıt oldukça nadirdir (el kitabı 4.1D). AH değerleri öğretim değeridir.' },
    en: { btn: 'Two-for-one', title: '"Two-for-one" response: two ventricular responses to one atrial impulse', text: 'S1 500 ms, S2 410 ms (Handbook Tracing 4.1d). S2 makes a single atrial activation (A2), yet two His-ventricular responses follow: first down the fast pathway, H2 V2 (A2H2 120 ms), then down the slow pathway, H2\' V2\' (A2H2\' 320 ms, V2-V2\' 200 ms). It happens because the lower AV nodal tissue recovers between the two conductions, and it shows dual AV nodal pathway physiology. The second response returns up the fast pathway as a single atrial echo (His-region VA 30 ms); no sustained tachycardia follows. The response is quite rare (Handbook 4.1D). The AH values are teaching values.' }
  },
  // Onset and termination strips (Handbook 6.1-6.2, phase F21): each evidence text quotes the
  // matching svt-dx finding label (svtDx on the recording) word for word.
  'at-onset': {
    tr: { btn: 'Başlangıç',
      title: 'Atriyal taşikardinin başlangıcı: önemsiz AH artışı, farklı ilk P\'',
      neutral: 'İki sinüs vurusundan sonra dar QRS\'li bir taşikardi başlar. Sinüs vurusunun AH\'sini taşikardiyi başlatan vurunun AH\'siyle karşılaştırın; ilk P\' dalgasını ve HRA, His ve CS\'deki atriyal diziyi sinüs vurusuyla kıyaslayın.',
      evidence: 'Başlangıç biçimi çoğu zaman mekanizmanın en önemli ipucudur (el kitabı 6.1). İlk P\' sinüs P\'sinden biraz farklıdır (daha küçük) ve intrakardiyak dizi de hafifçe değişir: HRA yine en erkendir ama HRA-CS 9-10 süresi 45 ms\'den 35 ms\'ye kısalır. Başlatan vurunun AH\'si 80 ms\'den yalnız 88 ms\'ye uzar; bu önemsiz artış artan atriyal hıza bağlı ikincil bir olaydır. AVNRT kritik bir AH uzaması (hızlı yol bloğu, yavaş yoldan iletim) ister ve AVRT de neredeyse her zaman belirgin AH uzamasıyla başlar; bu yüzden belirgin AH uzaması olmayan bir başlangıçta ikisi de çok olası değildir. Okuma atriyal taşikardidir (el kitabı 6.1C, Trase 6.1c). SVT algoritmasındaki karşılığı, Başlangıç biçimi: "Belirgin AH uzaması yok; ilk P\' ve atriyal dizi sinüsten farklı". El kitabı yalnız "önemsiz" artış der; 8 ms ve diziler öğretim değeridir.'
    },
    en: { btn: 'Onset',
      title: 'Onset of atrial tachycardia: trivial AH increase, a different first P\'',
      neutral: 'After two sinus beats a narrow QRS tachycardia starts. Compare the AH of the sinus beat with the AH of the beat that starts the tachycardia; compare the first P\' and the atrial sequence on the HRA, His and CS with the sinus beat.',
      evidence: 'The mode of onset is often the most important clue to the mechanism (Handbook 6.1). The first P\' differs slightly from the sinus P (smaller) and the intracardiac sequence changes slightly too: the HRA is still earliest but HRA to CS 9-10 shortens from 45 to 35 ms. The AH of the initiating beat rises only from 80 to 88 ms; this trivial increase is secondary to the faster atrial rate. AVNRT needs a critical AH prolongation (fast pathway block, slow pathway conduction) and AVRT almost always starts with an obvious AH prolongation too, so with no obvious AH prolongation at onset both are very unlikely. The reading is atrial tachycardia (Handbook 6.1C, Tracing 6.1c). Its svt-dx finding, Mode of onset: "No obvious AH prolongation; first P\' and atrial sequence differ from sinus". The handbook only says the increase is trivial; 8 ms and the sequences are teaching values.'
    }
  },
  'avnrt-term-a': {
    tr: { btn: 'Sonlanma',
      title: 'Tipik AVNRT\'nin sonlanması: son olay A (yavaş yol bloğu)',
      neutral: 'Dar QRS\'li bir taşikardi kendiliğinden sonlanır ve sinüs ritmi döner. His kanalında taşikardinin son görünen olayının A mı V mi olduğunu bulun (son olay kaliperi) ve son vurunun VA\'sını ölçün.',
      evidence: 'Son QRS\'yi kısa VA\'lı (30 ms) konsantrik bir retrograd A izler ve ondan sonra H ya da V gelmez: son görünen olay A\'dır; V-A (last) kaliperi bu A\'da biter. AV düğüme bağımlı taşikardiler (AVNRT ve AVRT) en sık AV düğümde blokla, kendiliğinden ya da ilaç veya vagal manevrayla sonlanır. Tipik AVNRT genellikle yavaş yoldaki blokla biter, bu yüzden son görünen olay çoğunlukla atriyal elektrogramdır (el kitabı 6.2A, Trase 6.2a). Daha seyrek olarak retrograd nodal yolda blokla biter ve son olay V olur (6.2C). Atriyal taşikardide son olayın A olması nadir bir rastlantıdır. SVT algoritmasındaki karşılığı, Sonlanma biçimi: "Erken gelmeyen A ile".'
    },
    en: { btn: 'Termination',
      title: 'Termination of typical AVNRT: A last (slow pathway block)',
      neutral: 'A narrow QRS tachycardia stops on its own and sinus rhythm returns. On the His channel find whether the last visible event of the tachycardia is an A or a V (last-event caliper) and measure the VA of the last beat.',
      evidence: 'The last QRS is followed by a concentric retrograde A with a short VA (30 ms), and no H or V comes after it: the last visible event is an A, where the V-A (last) caliper ends. AV node-dependent tachycardias (AVNRT and AVRT) most often stop with block in the AV node, spontaneously or with drugs or vagal maneuvers. Typical AVNRT usually ends with block in the slow pathway, so the atrial electrogram is usually the last visible event (Handbook 6.2A, Tracing 6.2a). Less often it ends with block in the retrograde nodal limb and the last event is a V (6.2C). In atrial tachycardia an A as the last event is a rare coincidence. Its svt-dx finding, How it ends: "With a non-premature A".'
    }
  },
  'ap-lm-term-a': {
    tr: { btn: 'Sonlanma',
      title: 'AVRT\'nin sonlanması: son olay A (AV düğümde blok), ardından preeksite sinüs',
      neutral: 'Dar QRS\'li bir taşikardi kendiliğinden sonlanır ve bir sinüs vurusu gelir. Son görünen olayın A mı V mi olduğunu bulun (son olay kaliperi); taşikardideki atriyal diziye ve sonraki sinüs vurusunun QRS başlangıcına bakın.',
      evidence: 'Taşikardide en erken A distal CS\'tedir (eksantrik) ve son QRS\'yi bir retrograd A izler; ardından H ve V gelmez: son görünen olay A\'dır (His kanalında V-A (last) 120 ms). Taşikardi AV düğümde blokla sonlanmıştır. Sonraki sinüs vurusu preeksitedir: delta vardır ve H-delta 25 ms\'dir (el kitabı 6.2B, Trase 6.2b). AV düğüme bağımlı bir taşikardide tipik sonlanma budur, atriyal taşikardi için ise olağandışıdır (6.2D). Daha seyrek olarak AVRT aksesuar yoldaki blokla biter ve son olay V olur (6.2C). SVT algoritmasındaki karşılığı, Sonlanma biçimi: "Erken gelmeyen A ile".'
    },
    en: { btn: 'Termination',
      title: 'Termination of AVRT: A last (AV nodal block), then a pre-excited sinus beat',
      neutral: 'A narrow QRS tachycardia stops on its own and a sinus beat follows. Find whether the last visible event is an A or a V (last-event caliper); look at the atrial sequence in tachycardia and at the QRS onset of the next sinus beat.',
      evidence: 'In tachycardia the earliest A is on the distal CS (eccentric), and the last QRS is followed by a retrograde A; no H or V follows: the last visible event is an A (V-A (last) 120 ms on the His channel). The tachycardia stopped with block in the AV node. The next sinus beat is pre-excited, with a delta and an H-delta of 25 ms (Handbook 6.2B, Tracing 6.2b). This is the typical termination of an AV node-dependent tachycardia and unusual for an atrial tachycardia (6.2D). Less often AVRT ends with block in the accessory pathway and the last event is a V (6.2C). Its svt-dx finding, How it ends: "With a non-premature A".'
    }
  },
  'at-term-v': {
    tr: { btn: 'Sonlanma',
      title: 'Atriyal taşikardinin sonlanması: son olay iletilmiş V',
      neutral: 'Dar QRS\'li bir taşikardi kendiliğinden sonlanır ve sinüs ritmi döner. Son görünen olayın A mı V mi olduğunu bulun (son olay kaliperi); taşikardinin son P\' dalgasını ve atriyal dizisini sinüs vurusuyla karşılaştırın.',
      evidence: 'Son P\' normal AH (88 ms) ile ventriküle iletilir ve taşikardi orada durur: son görünen olay V\'dir (His kanalında A-V (last) 133 ms). 1:1 iletili atriyal taşikardi durduğunda son vuru genellikle normal iletilir; AV bloğun tam taşikardinin bittiği vuruda olması nadir bir rastlantıdır. Bu yüzden son olay A ise atriyal taşikardi olası değildir; bu tutarlı bir bulguysa tanı neredeyse dışlanır (el kitabı 6.2D). Ardından gelen sinüs P\'si farklıdır ve atriyal dizi değişir (HRA-CS 9-10 35 ms\'den 45 ms\'ye). El kitabı örneği (Trase 6.2d) bir sol atriyal taşikardidir ve dizi tamamen değişir; buradaki krista odağında değişiklik hafiftir. Son olayın V olması tek başına ayırt ettirmez: AVRT (aksesuar yolda blok) ve AVNRT (retrograd nodal yolda blok) de seyrek olarak V ile biter (6.2C). SVT algoritmasındaki karşılığı, Sonlanma biçimi: "QRS ile".'
    },
    en: { btn: 'Termination',
      title: 'Termination of atrial tachycardia: a conducted V last',
      neutral: 'A narrow QRS tachycardia stops on its own and sinus rhythm returns. Find whether the last visible event is an A or a V (last-event caliper); compare the last P\' of the tachycardia and its atrial sequence with the sinus beat.',
      evidence: 'The last P\' conducts to the ventricle with a normal AH (88 ms) and the tachycardia stops there: the last visible event is a V (A-V (last) 133 ms on the His channel). When atrial tachycardia with 1:1 conduction stops, the last beat is usually conducted normally; AV block on exactly the beat on which the tachycardia ends is a rare coincidence. So if the last event is an A, atrial tachycardia is unlikely, and if that is a consistent finding the diagnosis is virtually ruled out (Handbook 6.2D). The sinus P that follows is different and the atrial sequence changes (HRA to CS 9-10 from 35 to 45 ms). The handbook example (Tracing 6.2d) is a left atrial tachycardia with a complete change in sequence; at this crista focus the change is slight. A V as the last event does not separate on its own: AVRT (block in the accessory pathway) and AVNRT (block in the retrograde nodal limb) also, less often, end with a V (6.2C). Its svt-dx finding, How it ends: "With a QRS".'
    }
  },
  'ap-ll-term-v': {
    tr: { btn: 'Sonlanma',
      title: 'AVRT\'nin seyrek sonlanması: son olay V (aksesuar yolda blok)',
      neutral: 'Dar QRS\'li bir taşikardi kendiliğinden sonlanır ve sinüs ritmi döner. Son görünen olayın A mı V mi olduğunu bulun (son olay kaliperi) ve son vurulardaki atriyal diziye bakın.',
      evidence: 'Taşikardi boyunca en erken A distal CS\'tedir (eksantrik; CS 1-2\'de VA 32 ms). Son QRS\'yi hiçbir A izlemez: son görünen olay V\'dir (His kanalında A-V (last) 240 ms, önceki A\'dan son V\'ye). Retrograd ileti aksesuar yolda bloke olmuştur. Bu, AVRT için seyrek bir sonlanma biçimidir (el kitabı 6.2C, Şekil 6.2c); AVNRT\'deki karşılığı retrograd nodal yolda bloktur. Son olay V olduğu için bu sonlanma atriyal taşikardiden ayırt ettirmez; AV düğüme bağımlı taşikardiler en sık AV düğümde blokla, son olay A olarak biter (6.2A ve 6.2B). SVT algoritmasındaki karşılığı, Sonlanma biçimi: "QRS ile".'
    },
    en: { btn: 'Termination',
      title: 'Uncommon termination of AVRT: V last (block in the accessory pathway)',
      neutral: 'A narrow QRS tachycardia stops on its own and sinus rhythm returns. Find whether the last visible event is an A or a V (last-event caliper) and look at the atrial sequence on the last beats.',
      evidence: 'Throughout the tachycardia the earliest A is on the distal CS (eccentric; VA 32 ms on CS 1-2). No A follows the last QRS: the last visible event is a V (A-V (last) 240 ms on the His channel, from the previous A to the last V). Retrograde conduction blocked in the accessory pathway. This is an uncommon mode of termination for AVRT (Handbook 6.2C, Figure 6.2c); its AVNRT counterpart is block in the retrograde nodal limb. With a V last this termination does not separate it from atrial tachycardia; AV node-dependent tachycardias most often end with block in the AV node and an A last (6.2A and 6.2B). Its svt-dx finding, How it ends: "With a QRS".'
    }
  },
  // Cycle length variation pair (Handbook 6.3 and 6.7A, phase F22): the same paired calipers on both
  // strips (HH k, the subsequent AA k, HA k on the His channel); r values as cycleLengthVariation.
  'avrt-cl-var': {
    tr: { btn: 'Siklus değişkenliği',
      title: `AVRT'de siklus uzunluğu değişkenliği: HA sabit, HH sonraki AA'yı öngörür`,
      neutral: `Dar QRS'li taşikardinin siklus uzunluğu gözle görülür biçimde değişiyor. His kanalında her vurunun HH aralığını, onu izleyen AA aralığını ve HA aralığını ölçün (kaliperler): HA sabit mi, önce HH mi değişiyor yoksa AA mı?`,
      evidence: `Siklus uzunluğu değişir (HH 315-430 ms) ama HA her vuruda yaklaşık 170 ms'dir (165-175 ms). Değişkenliğin tamamı AH'dedir; büyük olasılıkla AV düğümün hızlı ve yavaş yolları arasındaki geçişlerdir. Her HH sonraki AA'yı öngörür: HH 2 430 ms, AA 2 430 ms (bu şeritte HH ile sonraki AA arasında r = 1,00; ters eşleme, AA ile sonraki HH, r = -0,68). Kural: HH aralığındaki değişiklikler sonraki AA aralığındaki değişiklikten önce gelir ve onu öngörürse AV düğüm reentran devrenin parçasıdır; taşikardi AV düğüme bağımlıdır (AVRT veya tipik AVNRT), düzensiz bir atriyal taşikardi HA'yı değişken gösterirdi. HA sabittir çünkü His-Purkinje sisteminden ventriküle ve yoldan (ya da hızlı yoldan) atriyuma ileti çok kararlıdır; siklusa ve otonom tonusa bağımlı olan antegrad AV nodal koldur (el kitabı 6.3A, Trase 6.3a). İki istisnada AV düğüme bağımlı taşikardide de HA değişebilir: His-Purkinje hastalığı (genellikle belirgindir, örneğin dal bloğu) ve retrograd iletimi dekremental olan aksesuar yol (el kitabı 6.7C). Fokal AT olgusundaki CS ağzı kaydıyla karşılaştırın.`
    },
    en: { btn: 'CL variation',
      title: 'Cycle length variation in AVRT: fixed HA, the HH predicts the subsequent AA',
      neutral: 'The cycle length of a narrow QRS tachycardia visibly varies. On the His channel measure each HH, the AA that follows it and the HA (calipers): does the HA stay constant, and does the HH or the AA change first?',
      evidence: 'The cycle length varies (HH 315-430 ms) but the HA is about 170 ms on every beat (165-175 ms). All of the variation is in the AH, probably shifts between the fast and slow AV nodal pathways. Each HH predicts the subsequent AA: HH 2 430 ms, AA 2 430 ms (on this strip r = 1.00 between the HH and the subsequent AA; the reverse pairing, AA with the subsequent HH, r = -0.68). Rule: changes in the HH interval that precede and predict changes in the subsequent AA interval prove that the AV node participates in the reentrant circuit; the tachycardia is AV node-dependent (AVRT or typical AVNRT), and an irregular atrial tachycardia would show a varying HA. The HA is fixed because conduction over the His-Purkinje system to the ventricles and back over the pathway (or the fast pathway) is very stable; the antegrade AV nodal limb is what depends on cycle length and autonomic tone (Handbook 6.3A, Tracing 6.3a). Two exceptions can vary the HA in an AV node-dependent tachycardia too: His-Purkinje disease (usually obvious, for example bundle branch block) and an accessory pathway with decremental retrograde conduction (Handbook 6.7C). Compare with the CS ostium strip in the focal AT case.'
    }
  },
  'at-csos': {
    tr: { btn: 'Siklus değişkenliği',
      title: `Alçak sağ atriyum (CS ağzı) atriyal taşikardisi: önce AA değişir, HA 38 ms oynar`,
      neutral: `Uzun RP'li, siklusu düzensiz bir taşikardi. En erken A'yı bulun. His kanalında her vurunun HH aralığını, onu izleyen AA aralığını ve HA aralığını ölçün (kaliperler): HA sabit mi, önce HH mi değişiyor yoksa AA mı?`,
      evidence: `En erken A proksimal CS'tedir (CS 9-10), DII'de P negatiftir ve RP uzundur: odak CS ağzına yakın alçak sağ atriyumdadır, ektopik odak için sık bir yerdir (el kitabı 6.7A). Siklus değişir ama değişiklik önce AA'dadır: HA en fazla 38 ms oynar (306-344 ms), AH ise yalnız biraz değişir (96-102 ms); bu, AV düğümün siklus değişikliğine normal yanıtıdır. HH sonraki AA'yı öngörmez (r = -0,17); AA sonraki HH'yi yaklaşık olarak öngörür (r = 0,97). HA'daki bu değişkenlik en çok atriyal taşikardiyle uyumludur (el kitabı 6.3B, Trase 6.3b). Bu odak uzun RP taşikardinin başlıca taklitçisidir: geri dönen yavaş kolu CS ağzına yakın çıkan atipik (fast-slow) AVNRT ve dekremental posteroseptal yol (PJRT) aynı erken proksimal CS A'sını verir. HA değişkenliği iki durumda tek başına AT kanıtı değildir: His-Purkinje hastalığı ve retrograd iletimi dekremental yol. Ayıran manevra: ventriküler overdrive sonrası A-A-V yanıtı; His-refrakter PVC A'yı değiştirmez. Uzun RP taşikardiler sık sık "inatçıdır" (sonlanıp hemen yeniden başlar), tam EFÇ çoğu zaman yapılamaz; tanıyı başlangıç, sonlanma, siklus değişkenliği ve ventriküler pacing etkisi koyar (el kitabı 6.7).`
    },
    en: { btn: 'CL variation',
      title: 'Low right atrial (CS ostium) atrial tachycardia: the AA changes first, the HA varies by 38 ms',
      neutral: 'A long RP tachycardia with an irregular cycle. Find the earliest A. On the His channel measure each HH, the AA that follows it and the HA (calipers): does the HA stay constant, and does the HH or the AA change first?',
      evidence: 'The earliest A is on the proximal CS (CS 9-10), the P is negative in lead II and the RP is long: the focus is in the low right atrium near the CS ostium, a common site for an ectopic focus (Handbook 6.7A). The cycle length varies, but the change comes first in the AA: the HA varies by up to 38 ms (306-344 ms) while the AH changes only a little (96-102 ms), the normal response of the AV node to the change in cycle length. The HH does not predict the subsequent AA (r = -0.17); the AA approximately predicts the subsequent HH (r = 0.97). This HA variation is most compatible with an atrial tachycardia (Handbook 6.3B, Tracing 6.3b). This focus is the main long RP mimic: atypical (fast-slow) AVNRT, whose retrograde slow limb also exits near the CS ostium, and a decremental posteroseptal pathway (PJRT) give the same early proximal CS A. A varying HA alone is not proof of AT in two settings: His-Purkinje disease and a pathway with decremental retrograde conduction. Separating maneuver: an A-A-V response after ventricular overdrive; a His-refractory PVC does not change the A. Long RP tachycardias are often "incessant" (they stop and restart at once), so a full EP study is often not possible; onset, termination, cycle length variation and the effect of ventricular pacing make the diagnosis (Handbook 6.7).'
    }
  }
});

/**
 * Case names of hidden task cases that have no catalog entry (ep-task.js): ep-case-text.js merges
 * them into EP_CASE_TEXT so the task can name the case after the answer.
 */
export const DX_CASE_TEXT = Object.freeze({
  'focal-at-csos': {
    tr: { name: 'Fokal atriyal taşikardi (alçak sağ atriyum, CS ağzı)', endpoint: 'Yalnız gizli görev olgusudur; tanı şeridi (CS ağzı, siklus değişkenliği) fokal AT olgusundadır, tedavi klibi yoktur.' },
    en: { name: 'Focal atrial tachycardia (low right atrium, CS ostium)', endpoint: 'A hidden task case only; its diagnosis strip (CS ostium, cycle length variation) is in the focal AT case, with no treatment clip.' }
  }
});

/** Five mechanisms with an early proximal CS A and the maneuver that separates each (Handbook 6.3, 6.7). */
const CS_OSTIUM_CARD = Object.freeze({
  tr: { title: 'CS ağzı karşılaştırması: erken proksimal CS A veren beş mekanizma', head: ['', 'Slow-fast AVNRT (posterior çıkış)', 'Fast-slow AVNRT', 'Ortodromik AVRT, inferior paraseptal yol', 'PJRT', 'CS ağzı AT'], rows: [
    ['VA / RP', 'Septal VA çok kısa (70 ms altı)', 'Uzun RP', 'Septal VA 70 ms veya üzeri, kısa RP', 'Uzun RP', 'Uzun RP'],
    ['Siklus değişkenliği', 'HH sonraki AA\'yı öngörür, HA sabit', 'HH sonraki AA\'yı öngörür, HA sabit', 'HH sonraki AA\'yı öngörür, HA sabit', 'HA değişebilir (dekremental retrograd yol)', 'Önce AA değişir, HA oynar (el kitabı örneğinde 38 ms)'],
    ['His-refrakter PVC', 'Etkisiz', 'Etkisiz', 'A ilerler', 'A gecikir', 'Etkisiz'],
    ['V overdrive sonrası', 'V-A-V', 'V-A-V', 'V-A-V', 'V-A-V', 'A-A-V'],
    ['Ayıran manevra', 'Septal VA 70 ms altı AVRT aleyhine; overdrive PPI-TCL ve SA-VA uzun', 'Etkisiz His-refrakter PVC, overdrive PPI-TCL > 115 ms ve SA-VA > 85 ms; diferansiyel pacing nodal', 'His-refrakter PVC A\'yı ilerletir; para-Hisian ekstranodal yanıt', 'His-refrakter PVC A\'yı geciktirir', 'Overdrive sonrası A-A-V; HA değişken, AA HH\'den önce gelir']
  ] },
  en: { title: 'CS ostium comparison: five mechanisms with an early proximal CS A', head: ['', 'Slow-fast AVNRT (posterior exit)', 'Fast-slow AVNRT', 'Orthodromic AVRT, inferior paraseptal pathway', 'PJRT', 'CS ostium AT'], rows: [
    ['VA / RP', 'Very short septal VA (below 70 ms)', 'Long RP', 'Septal VA of 70 ms or more, short RP', 'Long RP', 'Long RP'],
    ['Cycle length variation', 'HH predicts the subsequent AA, fixed HA', 'HH predicts the subsequent AA, fixed HA', 'HH predicts the subsequent AA, fixed HA', 'HA can vary (decremental retrograde pathway)', 'The AA changes first, the HA varies (38 ms in the handbook example)'],
    ['His-refractory PVC', 'No effect', 'No effect', 'A advances', 'A delayed', 'No effect'],
    ['After V overdrive', 'V-A-V', 'V-A-V', 'V-A-V', 'V-A-V', 'A-A-V'],
    ['Separating maneuver', 'Septal VA below 70 ms argues against AVRT; overdrive PPI-TCL and SA-VA long', 'His-refractory PVC without effect, overdrive PPI-TCL > 115 ms and SA-VA > 85 ms; differential pacing nodal', 'His-refractory PVC advances the A; extranodal para-Hisian response', 'His-refractory PVC delays the A', 'A-A-V after overdrive; varying HA, the AA leads the HH']
  ] }
});

/** Comparison cards of the handbook strips, by recording id (ep-case-text.js merges them into EP_COMPARE). */
export const DX_COMPARE = Object.freeze(Object.fromEntries(['at-csos', 'ap-ips-svt', 'pjrt-svt'].map((id) => [id, CS_OSTIUM_CARD])));
