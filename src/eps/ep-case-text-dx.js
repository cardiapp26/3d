/*
 * Text of the handbook strips in ep-cases-dx.js (and of the handbook strips
 * added in ep-cases-advanced.js, phases F30-F31), Turkish and
 * English, keyed by the same recording ids, plus the maneuver cards those strips introduce.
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
  },
  'pvc-scan': {
    tr: {
      name: 'PVC taraması: preeksitasyon indeksi (PEI)',
      goal: 'Taşikardi sırasında giderek erkenleşen tek PVC\'lerle atriyumun öne alınıp alınmadığını ve bunun için ne kadar erkenlik gerektiğini bulmak; yolun yerini kestirmek ve AVNRT\'yi AVRT\'den ayırmaya yardım etmek.',
      precondition: 'TCL kararlı olmalı ve her PVC ventrikülü yakalamalı. Kuplaj (son taşikardi V\'sinden uyarıya) TCL\'nin 10 ms altından başlar ve 10 ms adımlarla kısaltılır. A ilerlemesi A-A aralığı TCL ile karşılaştırılarak okunur ve vurudan vuruya oynamadan büyük olmalıdır. PEI bantları RV apeksten verilen PVC için tanımlıdır.',
      expected: 'PEI = TCL - atriyumu hâlâ öne alan en geç (en uzun kuplajlı) RV apeks PVC\'sinin kuplajı. Devre uyarı yerinden ne kadar uzaksa o kadar çok erkenlik gerekir: RV apeksten verilen PVC\'nin septumu geçip sol taraflı bir devreye ulaşması yaklaşık 50 ms sürebilir; bu yüzden ya daha erken ya da LV\'den verilmesi gerekir. El kitabı örneğinde (sağ anterior yol) TCL 400 ms, kuplaj 330 ms, PEI 70 ms\'dir; PVC His\'in hemen önünde verilmiş ve His zamanlamasını değiştirmemiştir.',
      inference: 'RV pacing ile PEI 75 ms\'nin üstündeyse sol serbest duvar yolu, 45 ms\'nin altındaysa septal yol, aradaki değerlerde sağ serbest duvar yolu düşünülür (R36). LV\'den verilen PVC sol taraflı yolda gereken erkenliği belirgin azaltır.',
      pitfall: 'Çok erken PVC\'ler (PEI 120 ms\'nin üstü) AVNRT\'de de atriyumu öne alabilir, çünkü bu erkenlikte His ve retrograd hızlı yol çoğu zaman tamamen uyarılabilir; böyle bir ilerleme tek başına yol kanıtı değildir. RV apeksten ilerleme olmaması uzak bir sol yolu dışlamaz. Decremental yol (PJRT) A\'yı öne almak yerine geciktirebilir.'
    },
    en: {
      name: 'PVC scan: pre-excitation index (PEI)',
      goal: 'Find whether progressively premature single PVCs during tachycardia advance the atrium and how much prematurity that needs; estimate the pathway site and help separate AVNRT from AVRT.',
      precondition: 'The TCL must be stable and every PVC must capture the ventricle. The coupling (last tachycardia V to stimulus) starts 10 ms below the TCL and is shortened in 10 ms steps. Atrial advancement is read by comparing the A-A interval with the TCL and must exceed the beat-to-beat variation. The PEI bands are defined for PVCs delivered at the RV apex.',
      expected: 'PEI = TCL minus the coupling of the latest (longest coupled) RV apical PVC that still advances the atrium. The farther the circuit from the stimulation site, the more prematurity is needed: an RV apical PVC may take about 50 ms to cross the septum and reach a left-sided circuit, so it must be earlier or delivered in the LV. In the handbook example (right anterior pathway) the TCL is 400 ms, the coupling 330 ms and the PEI 70 ms; the PVC came just before the His deflection and did not change its timing.',
      inference: 'With RV pacing a PEI above 75 ms suggests a left free wall pathway, below 45 ms a septal pathway, and values in between a right free wall pathway (R36). A PVC from the LV clearly lowers the prematurity a left-sided pathway needs.',
      pitfall: 'Very early PVCs (PEI above 120 ms) can advance the atrium even in AVNRT, because at that prematurity the His and the retrograde fast pathway are often fully excitable; such an advance alone is no proof of a pathway. No advancement from the RV apex does not exclude a far left-sided pathway. A decremental pathway (PJRT) can delay the A instead of advancing it.'
    }
  },
  'entrain-criteria': {
    tr: {
      name: 'Entrainment ölçütleri (klasik: sabit füzyon, progresif füzyon, lokal blokla kesilme)',
      goal: 'Bir aritminin uyarılabilir aralığı olan bir reentri devresine bağlı olduğunu kanıtlamak: TCL\'den biraz hızlı pacing devreyi her vuruda resetler (entrainment). Üç ölçütten herhangi biri entrainment kanıtıdır.',
      precondition: 'Sabit bir taşikardi siklusu; TCL\'den biraz kısa siklusla pacing ve her uyarının atriyumu yakalaması. Füzyonu okumak için yüzey dalgası ve iç aktivasyon sırası pacing öncesiyle karşılaştırılır.',
      expected: '1. ölçüt: sabit pacing hızında sabit füzyon; aktivasyon ne yalnız pacing ne yalnız taşikardi örüntüsüdür, ikisinin füzyonudur. Pacing durunca son paced vuru erkendir (entrain edilmiştir) ama devreyi dolaşır ve taşikardi gibi bir aktivasyon örüntüsü verir (füzyonsuz). 2. ölçüt: pacing hızı arttıkça progresif füzyon; PCL TCL\'den yalnız biraz kısaysa devreye girilen bölge azdır ve füzyon minimaldir, PCL kısaldıkça devre daha çok işgal edilir ve aktivasyon giderek saf pacing örüntüsüne benzer. 3. ölçüt: taşikardinin kesilmesine bir kayıt yerine blok eşlik eder ve o yer ardından başka bir yönden aktive olur.',
      inference: 'Entrainment gösterilmesi, aritminin bir dalganın kuyruğu ile sonrakinin başı arasında uyarılabilir aralığı olan bir reentri devresine bağlı olduğunun kanıtıdır (el kitabı 3.4).',
      pitfall: 'Son entrain edilen vurunun yüzey dalgası QRS içinde kalabilir (el kitabının trasesinde olduğu gibi); o zaman iç aktivasyon sırası okunur. Pacing\'in taşikardiyi yalnızca sonlandırması 3. ölçüt değildir: bir yere blok ve o yerin başka yönden aktivasyonu birlikte görülmelidir. Korunan istmustan pacing\'de füzyon gizlidir; 1. ve 2. ölçüt yüzeyde görülmez.'
    },
    en: {
      name: 'Entrainment criteria (classic: constant fusion, progressive fusion, interruption with localized block)',
      goal: 'Prove that an arrhythmia is due to a reentrant circuit with an excitable gap: pacing slightly faster than the TCL resets the circuit on every beat (entrainment). Any one of the three criteria proves entrainment.',
      precondition: 'A stable tachycardia cycle; pacing at a cycle slightly shorter than the TCL with every stimulus capturing the atrium. To read fusion, compare the surface wave and the intracardiac sequence with those before pacing.',
      expected: 'Criterion 1: constant fusion at a constant pacing rate; activation is neither the paced nor the tachycardia pattern but a fusion of the two. When pacing stops, the last paced beat is early (entrained) but propagates round the circuit, giving an activation pattern like the spontaneous arrhythmia (not fused). Criterion 2: progressive fusion as the pacing rate increases; with a pacing cycle only slightly shorter than the TCL the circuit is invaded little and fusion is minimal, and as the cycle shortens the circuit is invaded more and activation comes to resemble pacing alone. Criterion 3: interruption of the tachycardia is accompanied by block to a recording site, followed by activation of that site from a different direction.',
      inference: 'Demonstration of entrainment proves that the arrhythmia is due to a reentrant circuit with an excitable gap between the tail of one wavefront and the head of the next (Handbook 3.4).',
      pitfall: 'The surface wave of the last entrained beat can be hidden in a QRS (as in the handbook tracing); then read the intracardiac sequence. Pacing that merely terminates the tachycardia is not criterion 3: block to a site and its activation from another direction must both be seen. Pacing from a protected isthmus gives concealed fusion; criteria 1 and 2 cannot be seen on the surface.'
    }
  }
});

/**
 * Simulator text of the PVC scan (ep-maneuver-sim.js pvc-scan) and of the AVNRT overdrive variant with
 * lower common pathway block (v-overdrive, variant 'lcp-block'): ep-case-text.js merges each group into
 * EP_SIM_TEXT. Readings follow Handbook 6.6C (PEI measured from the strip, TCL - V-S) and 6.4D.
 */
export const DX_SIM_TEXT = Object.freeze({
  tr: {
    labels: { coupling: 'PVC kuplajı (V-S)', prematurity: 'Erkenlik (TCL - V-S)', variant: 'AVNRT modeli', variants: { standard: 'Standart (pacing devreye ulaşır)', 'lcp-block': 'Alt ortak yolda blok (ventrikül dissosiye edilebilir)' } },
    maneuvers: { 'pvc-scan': 'PVC taraması (preeksitasyon indeksi)' },
    sites: { lv: 'LV' },
    feedback: { aAdvanced: 'A öne geldi', persists: 'Taşikardi sürdü' },
    reasons: {
      scanNoAdvance: 'Bu erkenlikte A zamanlaması değişmedi (A-A = TCL). Kuplajı 10 ms kısaltıp yeniden verin. Uyarı yerinden uzak bir devre daha çok erkenlik ister; fokal AT\'de PVC atriyumu öne almaz, AVNRT\'de ancak çok erken bir PVC (PEI 120 ms\'nin üstü) öne alabilir.',
      scanAdvanced: 'A öne geldi. PEI, atriyumu hâlâ öne alan en geç (en uzun kuplajlı) PVC\'nin erkenliğidir: kuplajı 10 ms uzatıp A\'nın yine öne gelip gelmediğine bakın.',
      scanDelayed: 'PVC A\'yı geciktirdi ve siklus uzadı: decremental retrograd yolun (PJRT) katılımı lehine. PEI atriyumun öne alınmasına dayanır; gecikmede hesaplanmaz.',
      peiSeptal: 'Atriyumu öne alan en geç RV apeks PVC\'si bu: PEI (TCL - kuplaj) 45 ms\'nin altında, septal yol lehine. Yol uyarı yerine yakın olduğu için az erkenlik yetti; H yerinde kaldı.',
      peiRightFreeWall: 'Atriyumu öne alan en geç RV apeks PVC\'si bu: PEI 45-75 ms, sağ serbest duvar yoluna tipik (el kitabı örneği: sağ anterior yol, PEI 70 ms).',
      peiLeftFreeWall: 'Atriyumu öne alan en geç RV apeks PVC\'si bu: PEI 75 ms\'nin üstünde, sol serbest duvar yolu lehine. RV apeksten sol taraflı devreye ulaşmak için septumu geçmek gerekir (yaklaşık 50 ms); bu yüzden daha erken bir PVC gerekti. LV\'den tarayınca gereken erkenlik belirgin azalır.',
      peiAvnrtRange: 'A ancak çok erken bir PVC ile öne geldi: PEI 120 ms\'nin üstünde ve uyarı His\'e beklenen H\'den önce ulaştı (His refrakter değil). Bu erkenlikte His ve retrograd hızlı yol tamamen uyarılabilir olduğundan AVNRT\'de de görülür; yol kanıtı değildir.',
      peiLv: 'LV\'den atriyumu öne alan en geç PVC bu. PEI bantları RV apeks PVC\'si için tanımlıdır; LV\'den gereken erkenlik RV apekse göre belirgin azsa (sol yolda yaklaşık 50 ms) yol sol taraflıdır. 120 ms\'nin üstünde erkenlik isteyen ilerleme AVNRT\'de de görülür.',
      vDissociated: 'Ventrikül pacing siklusunda yakalandı (V*) ama HRA, His ve CS\'deki A kendi siklusunda sürdü: pacing sırasında A-A kaliperi PCL\'ye değil TCL\'ye eşit; en net CS kanallarında görülür. Taşikardi pacing sonrası değişmeden devam etti. Pacing dalga cepheleri taşikardininkilerle AV düğümün altında çarpıştı, reentri devresi etkilenmedi. Bu AV dissosiyasyonu ventrikülün taşikardiye katılımını, yani AVRT\'yi dışlar; AVNRT veya atriyal taşikardi ile uyumludur (el kitabı 6.4D). Entrainment olmadığı için PPI ve SA-VA ölçülmez.'
    }
  },
  en: {
    labels: { coupling: 'PVC coupling (V-S)', prematurity: 'Prematurity (TCL - V-S)', variant: 'AVNRT model', variants: { standard: 'Standard (pacing reaches the circuit)', 'lcp-block': 'Block in the lower common pathway (the ventricle can be dissociated)' } },
    maneuvers: { 'pvc-scan': 'PVC scan (pre-excitation index)' },
    sites: { lv: 'LV' },
    feedback: { aAdvanced: 'A advanced', persists: 'Tachycardia persisted' },
    reasons: {
      scanNoAdvance: 'At this prematurity the atrial timing did not change (A-A = TCL). Shorten the coupling by 10 ms and deliver again. A circuit far from the stimulation site needs more prematurity; in focal AT a PVC does not advance the atrium, and in AVNRT only a very early PVC (PEI above 120 ms) can.',
      scanAdvanced: 'The A advanced. The PEI is the prematurity of the latest (longest coupled) PVC that still advances the atrium: lengthen the coupling by 10 ms and check whether the A still advances.',
      scanDelayed: 'The PVC delayed the A and lengthened the cycle: favors participation of a decremental retrograde pathway (PJRT). The PEI rests on atrial advancement and is not computed for a delay.',
      peiSeptal: 'This is the latest RV apical PVC that advances the atrium: PEI (TCL - coupling) below 45 ms, favoring a septal pathway. Little prematurity was needed because the pathway is near the stimulation site; the H stayed in place.',
      peiRightFreeWall: 'This is the latest RV apical PVC that advances the atrium: PEI 45-75 ms, typical of a right free wall pathway (handbook example: right anterior pathway, PEI 70 ms).',
      peiLeftFreeWall: 'This is the latest RV apical PVC that advances the atrium: PEI above 75 ms, favoring a left free wall pathway. From the RV apex the impulse must cross the septum to reach a left-sided circuit (about 50 ms), so an earlier PVC was needed. Scanning from the LV clearly lowers the prematurity needed.',
      peiAvnrtRange: 'The A advanced only with a very early PVC: PEI above 120 ms, and the impulse reached the His before the expected H (His not refractory). At this prematurity the His and the retrograde fast pathway are fully excitable, so this is also seen in AVNRT; it is no proof of a pathway.',
      peiLv: 'This is the latest PVC from the LV that advances the atrium. The PEI bands are defined for RV apical PVCs; if the LV needs clearly less prematurity than the RV apex (about 50 ms for a left pathway) the pathway is left-sided. An advance that needs more than 120 ms of prematurity is also seen in AVNRT.',
      vDissociated: 'The ventricle was captured at the pacing cycle (V*) but the A on HRA, His and CS kept its own cycle: during pacing the A-A caliper equals the TCL, not the PCL; this is clearest in the CS leads. The tachycardia carried on unchanged after pacing. The paced wavefronts collided with those of the tachycardia below the AV node and the reentrant circuit was unaffected. This AV dissociation rules out ventricular participation in the tachycardia, that is AVRT, but is compatible with either AVNRT or an atrial tachycardia (Handbook 6.4D). With no entrainment no PPI or SA-VA is measured.'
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
  },
  // Bundle branch block pair (Handbook 6.5, phase F23): true VA from the QRS onset against the local
  // CS 1-2 VA; each evidence text quotes its svt-dx finding label word for word.
  'avrt-lbbb': {
    tr: { btn: 'Dal bloğu: sol',
      title: `Taşikardide sol dal bloğu: VA ve RR uzar; lokal CS VA'sı yanıltır`,
      neutral: `Taşikardi önce sol dal bloğu biçiminde geniş QRS ile sürüyor; bir ventriküler ekstrastimulustan (S) sonra QRS daralıyor. İki dönemde RR'yi, VA'yı hem QRS başlangıcından en erken A'ya hem de CS 1-2'deki lokal V'den A'ya ölçün (kaliperler) ve AH'yi karşılaştırın. Hangi VA ölçümü doğrudur, siklustaki değişiklik nereden gelir?`,
      evidence: `En erken A distal CS'tedir (eksantrik dizi). Sol dal bloğu (LBBB) sırasında VA, QRS başlangıcından en erken A'ya 120 ms ve RR 325 ms'dir; bir PVC (S) sonrasında LBBB kaybolur, VA 100 ms'ye ve RR 305 ms'ye kısalır (el kitabı 6.5B, Trase 6.5b). AH iki dönemde de 95 ms'dir: siklustaki 20 ms kısalmanın tamamı VA'dadır. Dal bloğu siklusu veya VA'yı uzatıyorsa o dal devrenin parçasıdır: LBBB'de uyarı yola ancak sağ daldan, septumu ve sol ventrikül miyokardını yavaşça geçerek dönebilir. Siklusun dal bloğuyla uzaması, o dalın ve dolayısıyla aynı taraftaki aksesuar yolun devrede olduğunun kanıtıdır: ortodromik AVRT, sol serbest duvar yolu. Lokal VA tuzağı: CS elektrogramındaki ventrikül sinyalleri LBBB sırasında global ventrikül aktivasyonuna göre geç gelir; gerçek VA uzunken lokal VA kısadır (CS 1-2'de 30 ms), LBBB kalkınca tersi olur (55 ms). VA her zaman en erken ventrikül aktivasyonundan, olağan olarak yüzey QRS başlangıcından ölçülür. Serbest duvar yolunda aynı taraf dal bloğu VA'yı 50 ms veya daha fazla uzatabilir (el kitabı 6.5C; yaygın eşik Kerr'in 35 ms'si), ama el kitabının bu sol lateral örneğinde uzama 20 ms'dir: eşik bir kılavuzdur, yeri eksantrik dizi gösterir. Siklus her zaman uzamaz, çünkü AV düğüm AH'yi kısaltarak dengeleyebilir. SVT algoritmasındaki karşılığı, Dal bloğunda VA süresi: "VA uzadı ama < 35 ms". Aynı olgudaki sağ dal bloğu şeridiyle karşılaştırın. AH ve CS V süreleri öğretim değeridir.`
    },
    en: { btn: 'BBB: left',
      title: 'Left bundle branch block in tachycardia: VA and RR lengthen; the local CS VA misleads',
      neutral: 'The tachycardia first runs with a wide QRS of left bundle branch block shape; after a ventricular extrastimulus (S) the QRS narrows. In both periods measure the RR, and the VA both from the QRS onset to the earliest A and from the local V to the A on CS 1-2 (calipers), and compare the AH. Which VA measurement is right, and where does the change in cycle length come from?',
      evidence: 'The earliest A is on the distal CS (eccentric sequence). During left bundle branch block (LBBB) the VA from the QRS onset to the earliest A is 120 ms and the RR 325 ms; after a PVC (S) the LBBB disappears, the VA shortens to 100 ms and the RR to 305 ms (Handbook 6.5B, Tracing 6.5b). The AH is 95 ms in both periods: all of the 20 ms change in cycle length is in the VA. If bundle branch block lengthens the cycle length or the VA, the affected bundle must be part of the circuit: with LBBB the impulse can only return to the pathway over the right bundle and slowly across the septum and the left ventricular myocardium. A longer cycle with bundle branch block proves that the bundle, and by inference an ipsilateral accessory pathway, is in the circuit: orthodromic AVRT over a left free wall pathway. The local VA pitfall: during LBBB the ventricular signals in the CS electrogram arrive late compared with global ventricular activation, so while the true VA is long the local VA is short (30 ms on CS 1-2); the converse occurs when the LBBB ceases (55 ms). Always measure the VA from the earliest ventricular activation, as usual the onset of the surface QRS. With a free wall pathway ipsilateral bundle branch block may lengthen the VA by 50 ms or more (Handbook 6.5C; the common threshold is Kerr\'s 35 ms), yet in this left lateral example of the handbook the rise is 20 ms: the threshold is a guide and the eccentric sequence locates the pathway. The cycle length is not always increased, as the AV node can compensate by shortening the AH. Its svt-dx finding, VA during bundle branch block: "VA lengthens, but by < 35 ms". Compare with the right bundle branch block strip in the same case. The AH and CS V times are teaching values.'
    }
  },
  'avrt-rbbb': {
    tr: { btn: 'Dal bloğu: sağ',
      title: 'Taşikardide sağ dal bloğu: VA ve RR değişmez',
      neutral: `Taşikardi önce sağ dal bloğu biçiminde geniş QRS ile sürüyor (en belirgin V1'de); tek bir ventriküler ekstrastimulustan (S) sonra QRS daralıyor. İki dönemde RR'yi, VA'yı QRS başlangıcından ve CS 1-2'deki lokal V'den ölçün (kaliperler) ve en erken A'yı bulun.`,
      evidence: `Sağ dal bloğu (RBBB) tek bir ventriküler ekstrastimulusla (S) kaybolur, ama VA (QRS başlangıcından en erken A'ya 100 ms) ve dolayısıyla siklus uzunluğu (RR 330 ms) değişmez: sağ dal devrenin parçası değildir (el kitabı 6.5C, Trase 6.5c). En erken A distal CS'tedir. RBBB sol serbest duvar yolunu kullanan taşikardiyi etkilemez; aynı mantıkla sağ taraflı yolu kullanan AVRT yalnız RBBB'den etkilenir. Sol ventrikül aktivasyonu RBBB'de normal kaldığı için CS 1-2'deki lokal VA da değişmez (55 ms). Değişmeyen VA tek başına hiçbir mekanizmayı elemez: AVNRT, septal ya da karşı taraf yolu olabilir; burada eksantrik dizi sol taraflı yolu gösterir ve aynı olgudaki sol dal bloğu şeridi (VA 100'den 120 ms'ye) yolun devrede olduğunu kanıtlar. SVT algoritmasındaki karşılığı, Dal bloğunda VA süresi: "VA değişmedi". VA ve AH değerleri öğretim değeridir.`
    },
    en: { btn: 'BBB: right',
      title: 'Right bundle branch block in tachycardia: VA and RR unchanged',
      neutral: 'The tachycardia first runs with a wide QRS of right bundle branch block shape (most obvious in V1); after a single ventricular extrastimulus (S) the QRS narrows. In both periods measure the RR and the VA, from the QRS onset and from the local V on CS 1-2 (calipers), and find the earliest A.',
      evidence: 'The right bundle branch block (RBBB) resolves with a single ventricular extrastimulus (S), yet the VA (100 ms from the QRS onset to the earliest A), and so the cycle length (RR 330 ms), does not change: the right bundle is not part of the circuit (Handbook 6.5C, Tracing 6.5c). The earliest A is on the distal CS. RBBB does not affect a tachycardia using a left free wall pathway; by the same token AVRT using a right-sided pathway is only affected by RBBB. Left ventricular activation stays normal with RBBB, so the local VA on CS 1-2 does not change either (55 ms). An unchanged VA excludes no mechanism on its own: AVNRT, a septal or a contralateral pathway are possible; here the eccentric sequence points to a left-sided pathway, and the left bundle branch block strip of the same case (VA 100 to 120 ms) proves that the pathway is in the circuit. Its svt-dx finding, VA during bundle branch block: "VA unchanged". The VA and AH values are teaching values.'
    }
  },
  // AVNRT with 2:1 block below the node (Handbook 6.4C, phase F23).
  'avnrt-2to1': {
    tr: { btn: '2:1',
      title: 'Düğümün altında 2:1 blokla süren tipik AVNRT: H-H = TCL, V-V = 2 x TCL',
      neutral: `Dar QRS'li düzenli bir taşikardi. His kanalında her H'den sonra ne geldiğini (A, V) işaretleyin; H-H, V-V ve A-A aralıklarını, HV'yi ve HA'yı ölçün (kaliperler). Yüzeyde P dalgalarını sayın ve QRS'lere göre yerlerini bulun.`,
      evidence: `Her H'yi bir A izler (HA her vuruda 75 ms; konsantrik retrograd dizi, en erken A His bölgesinde), ama her ikinci H'den sonra V yoktur: blok düğümün altında, His-Purkinje sistemindedir (el kitabı 6.4C, Trase 6.4c). H-H = A-A = taşikardi siklusu (360 ms), V-V bunun iki katıdır (720 ms); iletilen vurularda HV normaldir (45 ms). Ventriküller devrenin parçası olmadığı için taşikardi 2:1 blokla sürebilir: tipik AVNRT. AVRT ventrikülü zorunlu olarak kullanır ve ventriküle iletilmeyen bir vuruda durur. P dalgaları QRS'lerden fazladır: aşağıdan yukarı eksenli dar P dalgaları QRS'lerin ortasında görülür ve QRS içine gömülü P dalgalarıyla sıralanır. P biçimi bunun 2:1 iletili tipik flutter olmadığını gösterir: flutter'da aralarda izoelektrik hat olmayan testere dişi F dalgaları vardır, burada P dardır ve aralarda izoelektrik hat vardır. 2:1 iletili AT veya flutter'da blok genellikle AV düğümdedir ve iletilmeyen A'dan sonra H gelmez; burada iletilmeyen vuruda da H vardır. Kural olarak atriyumlar taşikardiden ayrışabiliyorsa tanı ne AVNRT ne AVRT'dir; AVNRT'de atriyal ayrışma bildirilmiştir ama çok nadirdir, düğümün altındaki 2:1 blok ise ara sıra görülür. SVT algoritmasındaki karşılığı, P ile QRS arasında birebir ilişki: "A > V (AV blok, taşikardi sürüyor)". TCL öğretim değeridir.`
    },
    en: { btn: '2:1',
      title: 'Typical AVNRT going on with 2:1 block below the node: H-H = TCL, V-V = 2 x TCL',
      neutral: 'A regular narrow QRS tachycardia. On the His channel mark what follows each H (A, V); measure the H-H, V-V and A-A intervals, the HV and the HA (calipers). On the surface count the P waves and find where they sit relative to the QRS complexes.',
      evidence: 'Every H is followed by an A (HA 75 ms on every beat; concentric retrograde sequence, earliest A in the His region), but every second H has no V: the block is below the node, in the His-Purkinje system (Handbook 6.4C, Tracing 6.4c). H-H = A-A = the tachycardia cycle length (360 ms), and the V-V is twice that (720 ms); on the conducted beats the HV is normal (45 ms). The ventricles are not part of the circuit, so the tachycardia can carry on with 2:1 block: typical AVNRT. AVRT uses the ventricle obligatorily and stops on a beat that fails to reach the ventricle. There are more P waves than QRS complexes: narrow P waves with a low-to-high axis sit midway between the QRS complexes, alternating with P waves buried in the QRS. The P morphology shows that this is not typical atrial flutter with 2:1 conduction: flutter has saw-tooth F waves with no isoelectric baseline between them, while here the P is narrow with an isoelectric baseline between the waves. In AT or flutter with 2:1 conduction the block is usually in the AV node and the blocked A is not followed by an H; here the blocked beat has its H too. As a rule, if the atria can be dissociated from the tachycardia the diagnosis is neither AVNRT nor AVRT; atrial dissociation has been reported in AVNRT but is extremely rare, whereas 2:1 block below the node is occasionally seen. Its svt-dx finding, One-to-one relation between P and QRS: "A > V (AV block, tachycardia goes on)". The TCL is a teaching value.'
    }
  },
  // Bundle branch reentry (Handbook 7.4D, phase F30): induction by critical His-Purkinje delay and an RV
  // apical extrastimulus during the VT (HV constant, VH variable), on the bbr-vt case.
  'bbr-induction': {
    tr: { btn: 'İndüksiyon',
      title: 'Dal bloğu reentrisinin indüksiyonu: S2 sonrası kritik VH gecikmesi',
      neutral: 'RV\'den S1 600 ms sürüş ve S2 300 ms; ardından geniş QRS\'li bir taşikardi başlar. Sürüş vurularında ve S2\'de His\'in V\'ye göre yerini (VH), sonraki vurularda H ile V arasındaki ilişkiyi (HV) ve TCL\'yi kendiniz ölçün.',
      evidence: 'Sürüş vurularında retrograd His paced V\'nin içinde gömülüdür (VH 40 ms). S2 sonrası VH 230 ms\'ye uzar ve His V\'den sonra görünür (el kitabı Trase 7.4d-ii, yıldızlı His): uyarı sağ dalda retrograd bloğa uğrar, septumu geçer ve sol daldan yavaşça His\'e çıkar. Bu kritik His-Purkinje gecikmesi sağ dalın toparlanmasına zaman tanır; uyarı sağ daldan yeniden iner ve sonraki her His bir sonraki V ile sabit ilişkidedir (HV 95 ms, TCL 320 ms): dal bloğu reentrisi başlamıştır. İndüksiyonun His-Purkinje sistemindeki kritik gecikmeye bağlı olması altı tanı ölçütünden biridir (el kitabı 7.4D). VH sıçraması tek başına reentri demek değildir: aynı retrograd sağ dal bloğu taşikardi olmadan da görülür (AVNRT olgusundaki V ekstrastimulus şeridi); tanıyı sonraki sabit H-V ilişkisi koyar. El kitabı trasesi aralık vermez; S1, S2 ve VH öğretim değeridir.'
    },
    en: { btn: 'Induction',
      title: 'Induction of bundle branch reentry: critical VH delay after S2',
      neutral: 'RV drive S1 600 ms and S2 300 ms; a wide QRS tachycardia then starts. Measure the position of the His relative to the V (VH) on the drive beats and after S2, the relation between H and V on the beats that follow (HV) and the TCL yourself.',
      evidence: 'On the drive beats the retrograde His is buried in the paced V (VH 40 ms). After S2 the VH lengthens to 230 ms and the His appears after the V (Handbook Tracing 7.4d-ii, the starred His): the impulse blocks retrogradely in the right bundle, crosses the septum and climbs the left bundle slowly to the His. This critical His-Purkinje delay gives the right bundle time to recover; the impulse comes down the right bundle again, and each His then has a fixed relationship to the following V (HV 95 ms, TCL 320 ms): bundle branch reentry has started. Induction that depends on a critical delay in the His-Purkinje system is one of the six diagnostic criteria (Handbook 7.4D). A VH jump alone is not reentry: the same retrograde right bundle block occurs without tachycardia (the V extrastimulus strip of the AVNRT case); the fixed H-V relationship that follows makes the diagnosis. The handbook tracing gives no intervals; S1, S2 and the VH are teaching values.'
    }
  },
  'bbr-perturb': {
    tr: { btn: 'RV ekstrastimulus',
      title: 'VT sırasında RV apeks ekstrastimulusu: HV sabit, VH değişken',
      neutral: 'Aynı geniş QRS taşikardi sürerken RV apeksten tek bir ekstrastimulus (S) verilir. Uyarıdan önce ve sonra HV ve VH aralıklarını, uyarının yakaladığı V\'den (V*) sonraki His\'e kadar olan aralığı (V*H) ve H-H aralığını kendiniz ölçün: hangisi sabit kalıyor, hangisi değişiyor?',
      evidence: 'Uyarı ventrikülü öne alır (V*) ve taşikardiyi hafifçe öne çeker (H-H 285 ms, TCL 320 ms). HV uyarıdan önce ve sonra 95 ms\'dir (sağ dal üzerinden ileti); değişkenlik VH\'dedir (ventrikül miyokardı ve sol dal): V*H 245 ms, diğer VH aralıkları 225 ms (el kitabı Trase 7.4d-iii; o trasede HV 130-140 ms, VH 220-225 ms). V*\'den önceki H iletilmez, çünkü sağ dal dalga cephesi paced V ile çarpışır; o H ile V* arası HV değildir. Her V\'yi sabit HV\'li bir His\'in önlemesi ve V-V değişimlerinin H-H değişimlerince öngörülmesi tanı ölçütleridir: His ventrikülü sürer. Miyokardiyal VT\'de ilişki terstir: görünen His V\'yi pasif olarak izler ve V-V değişimi H-H\'yi sürükler. V*H değeri öğretim değeridir.'
    },
    en: { btn: 'RV extrastimulus',
      title: 'RV apical extrastimulus during the VT: constant HV, variable VH',
      neutral: 'While the same wide QRS tachycardia runs, a single extrastimulus (S) is delivered at the RV apex. Measure the HV and VH before and after the stimulus, the interval from the captured V (V*) to the next His (V*H) and the H-H yourself: which stays constant and which changes?',
      evidence: 'The stimulus advances the ventricle (V*) and slightly advances the tachycardia (H-H 285 ms, TCL 320 ms). The HV is 95 ms before and after the stimulus (conduction over the right bundle); the variability is in the VH (ventricular myocardium and left bundle): V*H 245 ms against VH 225 ms elsewhere (Handbook Tracing 7.4d-iii; that tracing reads HV 130-140 ms and VH 220-225 ms). The H before V* does not conduct, because its right bundle wavefront collides with the paced V; the interval from that H to V* is not an HV. A His with a stable HV before every V and V-V changes predicted by H-H changes are diagnostic criteria: the His drives the ventricle. In myocardial VT the relation is reversed: a visible His follows the V passively and the V-V change drives the H-H. The V*H is a teaching value.'
    }
  },
  // Idiopathic left ventricular tachycardia (Handbook 7.4C, phase F30), on the fascicular-vt case.
  'fvt-va21': {
    tr: { btn: '2:1 VA',
      title: 'Fasiküler VT: 2:1 retrograd VA iletimi',
      neutral: 'Görece dar, geniş QRS taşikardi, TCL 340 ms. Atriyal ve ventriküler olayları sayın; A-A, V-V ve VA aralıklarını kendiniz ölçün ve yüzeyde her ikinci T dalgasına bakın.',
      evidence: 'Her ikinci V\'yi konsantrik bir retrograd A izler (His bölgesinde VA 160 ms, A-A 680 ms = 2 x TCL): 2:1 retrograd VA iletimi. Retrograd P dalgaları her ikinci T dalgasını bozar (el kitabı Trase 7.4c). V\'nin A\'dan fazla olması atriyumun taşikardiyi sürmediğini gösterir; AV dissosiyasyonu gibi VT lehinedir. Atriyum her vuruda aktive olmadığı için devrenin parçası değildir. QRS sağ dal bloğuna benzer ve aks süperiyordur; LV septumundaki P1 ve P2 taşikardi şeridindeki gibidir. VA süresi öğretim değeridir.'
    },
    en: { btn: '2:1 VA',
      title: 'Fascicular VT: 2:1 retrograde VA conduction',
      neutral: 'A relatively narrow wide QRS tachycardia, TCL 340 ms. Count the atrial and ventricular events; measure the A-A, V-V and VA yourself and look at every other T wave on the surface.',
      evidence: 'Every other V is followed by a concentric retrograde A (VA 160 ms in the His region, A-A 680 ms = 2 x TCL): 2:1 retrograde VA conduction. The retrograde P waves distort every other T wave (Handbook Tracing 7.4c). More V than A shows that the atrium does not drive the tachycardia; like AV dissociation, it favors VT. As the atrium is not activated on every beat, it is not part of the circuit. The QRS resembles RBBB with a superior axis; P1 and P2 on the LV septum are as on the tachycardia strip. The VA is a teaching value.'
    }
  },
  'fvt-verapamil': {
    tr: { btn: 'Verapamil',
      title: 'Verapamil: siklus ve P1 → QRS uzar, VT sonlanır',
      neutral: 'Aynı taşikardide işaretli anda damar içi verapamil verilir. Ardışık siklusları (TCL), LVS bazal kanalda P1 ile QRS arasını ve son V\'den sonra ne geldiğini kendiniz ölçün.',
      evidence: 'Verapamil sonrası siklus 340 ms\'den 385 ms\'ye uzar ve uzama diastolik P1 ile QRS arasındadır (P1 → QRS 95 ms\'den 140 ms\'ye); P2 ile QRS arası değişmez. Ardından VT sonlanır ve sinüs ritmi normal iletiyle döner (HV 45 ms, LVS kanallarında antegrad Purkinje potansiyeli). İdiyopatik sol ventrikül taşikardisini (eski adıyla fasiküler VT) verapamil duyarlılığı tanımlar; indüksiyonu izoproterenol, atropin veya damar içi kalsiyum klorür bolusu kolaylaştırabilir. Mekanizmanın eskiden tetiklenmiş aktivite olduğu düşünülürdü; bugün LV septumu boyunca yavaş iletili "diastolik" bir segmenti olan reentri olarak görülür (el kitabı 7.4C). El kitabı yalnız duyarlılığı belirtir: sonlanmadan önceki yavaşlama adımları ve yavaşlamanın diastolik segmentte gösterilmesi öğretim örneğidir.'
    },
    en: { btn: 'Verapamil',
      title: 'Verapamil: the cycle and P1 → QRS lengthen, the VT stops',
      neutral: 'Intravenous verapamil is given at the marked moment during the same tachycardia. Measure the successive cycles (TCL), the interval from P1 to the QRS on the basal LVS channel and what follows the last V yourself.',
      evidence: 'After verapamil the cycle lengthens from 340 to 385 ms and the lengthening lies between the diastolic P1 and the QRS (P1 → QRS from 95 to 140 ms); P2 to QRS does not change. The VT then stops and sinus rhythm returns with normal conduction (HV 45 ms, antegrade Purkinje potential on the LVS channels). Idiopathic left ventricular tachycardia (formerly "fascicular VT") is defined by its sensitivity to verapamil; induction may be facilitated by isoproterenol, atropine or an intravenous bolus of calcium chloride. The mechanism was once thought to be triggered activity; it now appears to be reentry with a slowly conducting "diastolic" segment along the LV septum (Handbook 7.4C). The handbook states only the sensitivity: the slowing steps before termination and their placement in the diastolic segment are a teaching illustration.'
    }
  },
  'fvt-targets': {
    tr: { btn: 'Çıkış / giriş',
      title: 'Ablasyon hedefi: çıkış (P2) mı, giriş tarafı (P1) mı?',
      text: 'VT sırasında iki hedef karşılaştırılır (el kitabı 7.4C). Çıkış noktası septumun posteroapikal kısmındadır: ventrikül buradan aktive olur ve erken lokal V\'yi keskin bir fasiküler potansiyel önceler (LVS apikal kanalda P2 → QRS 25 ms, P2 → lokal V 30 ms). Geleneksel ablasyon bu noktayı aktivasyon ve/veya pace haritalamasıyla bulur. Alternatif ve muhtemelen daha başarılı strateji, devrenin diastolik segmentinin girişine yakın, septumun yukarısındaki diastolik potansiyelleri hedeflemektir (LVS bazal kanalda P1 → QRS 95 ms). Bu olguda ablasyon P1 bölgesine yapılmıştır (RF sonrası sinüs şeridi). Ekokardiyografide sol ventrikül işlevi normaldir ve sıklıkla bir LV moderatör bant (yalancı tendon) görülür. Aralıklar öğretim değeridir.'
    },
    en: { btn: 'Exit / entrance',
      title: 'Ablation target: the exit (P2) or the entrance side (P1)?',
      text: 'Two targets are compared during the VT (Handbook 7.4C). The exit point lies in the posteroapical septum: the ventricle is activated from there, and the early local V is preceded by a sharp fascicular potential (P2 → QRS 25 ms, P2 → local V 30 ms on the apical LVS channel). Traditional ablation finds this point by activation and/or pace mapping. An alternative, and possibly more successful, strategy targets diastolic potentials nearer the entrance to the diastolic segment of the circuit, high in the septum (P1 → QRS 95 ms on the basal LVS channel). In this case the ablation was at the P1 site (post-RF sinus strip). Echocardiography shows normal LV function, and an LV moderator band (false tendon) is frequently seen. The intervals are teaching values.'
    }
  },
  // Acceleration of a left atrial tachycardia by burst pacing (Handbook 3.2B, Tracing 3.2, phase F31), on the
  // focal AT case in ep-cases-advanced.js.
  'at-burst-accel': {
    tr: { btn: 'Burst ile hızlanma',
      title: 'Sol atriyal taşikardi: distal CS burst\'ünden sonra daha hızlı, aynı dizili taşikardi',
      neutral: 'Dar QRS\'li bir atriyal taşikardi sürerken distal CS\'ten hızlı bir burst verilir. Burst\'ten önce ve sonra en erken A\'yı, atriyal aktivasyon dizisini, A-A aralığını, S1-S1 aralığını ve her A\'dan sonraki AH\'yi kendiniz ölçün: taşikardi değişti mi, AV iletim nasıl?',
      evidence: 'Burst\'ten önce taşikardi siklusu 560 ms\'dir ve en erken A distal CS\'tedir (sol atriyal taşikardi). Distal CS\'ten S1-S1 210 ms burst\'ten sonra daha hızlı bir taşikardi başlar: siklus 380 ms, atriyal aktivasyon dizisi ve P dalgası değişmez. AV iletim Wenckebach tipindedir: AH 120 ms, sonra 170 ms, ardından bir A iletilmez. Bu büyük olasılıkla hızlı pacing ile hızlanmış aynı taşikardidir ve mekanizmanın tetiklenmiş aktivite olabileceğini gösterir (el kitabı 3.2B, Trase 3.2). Kural: hızlı pacing ile başlatılabilen ama entrainment gibi başka bir reentri kanıtı göstermeyen AT tetiklenmiş aktiviteyi düşündürür; ekstrastimulusla tutarlı başlayıp sonlanan ya da entrain edilen AT mikro-reentriyi, pacing ile ne başlayıp ne sonlanan (çoğu kez izoproterenol gerektiren) AT anormal otomatisiteyi düşündürür (3.2A-B). Wenckebach bloğu AT\'nin AV düğüme ihtiyaç duymadığını da gösterir. Siklus uzunlukları ve S1-S1 trasedendir; AH değerleri ve burst sırasındaki iletim öğretim değeridir. Canlı laboratuvarda üç mekanizmanın substratı aynı protokolle denenebilir.'
    },
    en: { btn: 'Acceleration by burst',
      title: 'Left atrial tachycardia: a faster tachycardia with the same sequence after a distal CS burst',
      neutral: 'While a narrow QRS atrial tachycardia runs, a rapid burst is delivered from the distal CS. Before and after the burst measure the earliest A, the atrial activation sequence, the A-A, the S1-S1 and the AH after each A yourself: did the tachycardia change, and how is AV conduction?',
      evidence: 'Before the burst the tachycardia cycle length is 560 ms with the earliest A on the distal CS (a left atrial tachycardia). After a distal CS burst at S1-S1 210 ms a more rapid tachycardia follows: cycle length 380 ms, with an unaltered atrial activation sequence and P wave. AV conduction is Wenckebach: AH 120 ms, then 170 ms, then an A is not conducted. This is probably the same tachycardia, accelerated by the rapid pacing, indicating that triggered activity may be the mechanism (Handbook 3.2B, Tracing 3.2). Rule: an AT inducible by rapid pacing with no other evidence of reentry, such as entrainment, suggests triggered activity; an AT consistently initiated and terminated by extrastimuli, or entrainable, suggests micro-reentry, and one that cannot be induced or terminated by pacing (often needing isoproterenol) suggests abnormal automaticity (3.2A-B). The Wenckebach block also shows that the AT does not need the AV node. The cycle lengths and S1-S1 are the tracing\'s; the AH values and the conduction during the burst are teaching values. In the live laboratory the substrates of the three mechanisms can be tried with the same protocol.'
    }
  },
  // Entrainment criteria 1 and 2 (Handbook 3.4, Tracing 3.4; phase F32).
  'flutter-entrain-fusion': {
    tr: { btn: 'Progresif füzyon', title: 'Flutter entrainment\'ı: sabit ve progresif füzyon (el kitabı Trase 3.4)', text: 'Tipik flutter (TCL 240 ms) sürerken düşük lateral sağ atriyumdan (LLRA, Halo 3-4) artan hızla pacing: 210, 200, 190, 180 ve 170 ms, her siklusta üç vuru, sonra KAPALI (el kitabı Trase 3.4). Her siklusta yüzey dalgası sabittir: sabit hızda sabit füzyon. Siklus kısaldıkça dalga flutterın negatif F dalgasından daha dar paced P\'ye kayar: progresif füzyon. Bu öğretim modelinde paced dalganın payı 210 ms\'de %44, 170 ms\'de %89\'dur. Antidromik paced cephe her vuruda lateral duvarda (TCL−PCL)/2 ms yukarı çıkıp önceki ortodromik cepheyle çarpışır; 180 ms\'den itibaren Halo 5-6 aşağıdan, ters yönden aktive olur. Pacing durunca son yakalanan vurunun ortodromik dalgası devreyi engelsiz dolaşır: son entrain edilen döngünün aktivasyon sırası taşikardininkidir, önceki paced döngülerinkinden farklıdır (füzyonsuz). Pacing yerinde PPI 250 ms (PPI−TCL 10 ms). Böylece 1. ve 2. entrainment ölçütü karşılanır. El kitabı yalnız pacing sikluslarını verir; TCL, vuru sayısı, PPI ve füzyon payları öğretim değeridir.' },
    en: { btn: 'Progressive fusion', title: 'Entrainment of flutter: constant and progressive fusion (Handbook Tracing 3.4)', text: 'During typical flutter (TCL 240 ms), incremental pacing from the low lateral right atrium (LLRA, Halo 3-4): 210, 200, 190, 180 and 170 ms, three beats at each cycle, then OFF (Handbook Tracing 3.4). At each cycle the surface wave is stable: constant fusion at a constant rate. As the cycle shortens the wave shifts from the negative flutter wave towards the narrower paced P: progressive fusion. In this teaching model the paced share is 44 % at 210 ms and 89 % at 170 ms. On each beat the antidromic paced front climbs (TCL−PCL)/2 ms up the lateral wall and collides with the previous orthodromic front; from 180 ms on, Halo 5-6 is activated from below, the opposite direction. When pacing stops, the orthodromic wave of the last capture runs round the circuit unopposed: the last entrained cycle has the activation sequence of the tachycardia, not that of the previous paced cycles (not fused). At the pacing site the PPI is 250 ms (PPI−TCL 10 ms). Entrainment criteria 1 and 2 are both met. The handbook gives only the pacing cycles; the TCL, beat counts, PPI and fused shares are teaching values.' }
  },
  // Entrainment criterion 3 (Handbook 3.4, Fig 3.4d; phase F33).
  'flutter-entrain-block': {
    tr: { btn: 'Blokla kesilme', title: 'Flutter entrainment\'ı: kesilme, bir yere blok ve o yerin başka yönden aktivasyonu (el kitabı Şekil 3.4d)', text: 'Şematik şerit, Trase 3.4 ile aynı halka (TCL 240 ms). R kayıt yeri CS ağzıdır (CS 9-10): istmusun, yani yavaş iletim bölgesinin septal çıkışı. Flutterda ve entrainment sırasında R\'yi istmustan çıkan dalga aktive eder; R His\'ten önce gelir (septumda aşağıdan yukarı). HRA\'dan 220 ms pacing flutterı entrain eder (üç vuru, füzyonlu P). 180 ms\'lik ilk uyarı istmus için fazla erkendir: ortodromik kolu istmusta önceki dalganın refrakter kuyruğuna çarpar, antidromik kolu septumda o dalganın başıyla çarpışır. Devre durur ve bu döngüde R\'ye hiçbir dalga ulaşmaz: R\'ye blok (R-R 270 ms, iki uyarı). Sonraki vuru saf paced\'dir ve R\'yi ters yönden aktive eder: önce His, sonra CS 9-10 (septumda yukarıdan aşağı); uyarıdan R\'ye süre 175 ms\'den 85 ms\'ye iner, çünkü dalga artık devreyi dolaşmadan doğrudan gelir. Pacing durunca sinüs ritmi gelir. Bu, 3. entrainment ölçütüdür: kesilmeye bir kayıt yerine blok eşlik eder ve o yer ardından başka bir yönden aktive olur. Merkezi engel taşikardinin yarattığı fonksiyonel bir blok bölgesiyse saf paced uyarılar o bölgeyi de geçebilir ve R\'yi bambaşka bir yönden aktive eder (el kitabı 3.4). El kitabı bu şekil için sayı vermez; istmusun 190 ms refrakter süresi (devrenin geri kalanında 160 ms), 220 ve 180 ms siklusları ve süreler öğretim değeridir.' },
    en: { btn: 'Interruption with block', title: 'Entrainment of flutter: interruption, block to a site and its activation from another direction (Handbook Fig 3.4d)', text: 'Schematic strip on the same ring as Tracing 3.4 (TCL 240 ms). Recording site R is the CS ostium (CS 9-10): the septal exit of the isthmus, the zone of slow conduction. During flutter and entrainment R is activated by the wave emerging from the isthmus; R comes before the His (up the septum). Pacing from the HRA at 220 ms entrains the flutter (three beats, fused P). The first stimulus at 180 ms is too premature for the isthmus: its orthodromic limb meets the refractory tail of the previous wave in the isthmus, its antidromic limb collides with the head of that wave in the septum. The circuit stops and no wave reaches R on this cycle: block to R (R-R 270 ms, two stimuli). The next beat is purely paced and activates R from the opposite direction: the His first, then CS 9-10 (down the septum); the stimulus to R time falls from 175 to 85 ms because the wave now comes straight from the site instead of round the circuit. Pacing stops and sinus rhythm follows. This is entrainment criterion 3: interruption is accompanied by block to a recording site, followed by activation of that site from a different direction. If the central obstacle was a zone of functional block caused by the tachycardia, purely paced impulses may traverse it and activate R from a different direction altogether (Handbook 3.4). The handbook gives no numbers for this figure; the 190 ms isthmus refractory period (160 ms in the rest of the circuit), the 220 and 180 ms cycles and the intervals are teaching values.' }
  },
  // Crista terminalis double potentials in typical flutter (Handbook 3.3A-B, Tracing 3.3; phase F34).
  'flutter-crista-dp': {
    tr: { btn: 'Krista çift potansiyeli',
      title: 'Tipik flutterda krista terminalis boyunca çift potansiyel; sinüste tek potansiyel',
      neutral: 'Tipik flutter sürerken Halo kateterinin distal kutupları alçak sağ atriyumdadır. Her Halo kanalında kaç atriyal potansiyel olduğunu, distal iki kanaldaki potansiyellerin aralığını, alçak sağ atriyumdan (Halo 1-2) bir sonraki His A\'sına kadar geçen süreyi ve flutter sonlandıktan sonraki sinüs vurularında aynı kanalları kendiniz ölçün.',
      evidence: 'Flutterda Halo 3-4 ve Halo 1-2 çift atriyal potansiyel kaydeder: ana lateral potansiyelden önce daha küçük, erken bir bileşen (bu öğretim şeridinde 35 ve 55 ms önce). Bu kutuplar krista terminalisin iki yanındadır. Kristada yükselen ve inen cepheler çarpışır; bu bir fonksiyonel blok hattıdır. Küçük erken sinyal, posterior sağ atriyumu geçip kristaya ulaşan yükselen cepheden gelir; ana potansiyel ise lateral duvardan inen cephedir (el kitabı 3.3A, Trase 3.3). Alçak sağ atriyumdan His\'e kadar belirgin bir gecikme vardır (burada 70 ms): cephe bu sürede istmustaki yavaş iletim bölgesinden geçip septumdan yeniden yükselir. İstmus üzerinde RF flutterı sonlandırınca sinüs vuruları lateral duvardan yukarıdan aşağı iner ve her Halo kanalında tek potansiyel vardır (Halo 9-10 → 1-2 60 ms): çarpışma ve onun çift potansiyeli yalnız flutterda vardır. Çift potansiyelin aralıkları öğretim değeridir; el kitabı sayı vermez.' },
    en: { btn: 'Crista double potentials',
      title: 'Typical flutter: double potentials along the crista terminalis; single potentials in sinus rhythm',
      neutral: 'During typical flutter the distal poles of the Halo catheter lie in the low right atrium. Count the atrial potentials on each Halo channel, measure the gap between the potentials on the two distal channels, the time from the low right atrium (Halo 1-2) to the next His A, and the same channels on the sinus beats after the flutter ends, yourself.',
      evidence: 'During flutter Halo 3-4 and Halo 1-2 record double atrial potentials: a smaller, earlier component before the main lateral potential (35 and 55 ms before it in this teaching strip). These poles straddle the crista terminalis, where the ascending and descending fronts collide: a line of functional block. The small early signal comes from the ascending front spreading across the posterior right atrium to reach the crista; the main potential is the front descending the lateral wall (Handbook 3.3A, Tracing 3.3). The wave is markedly delayed between the low right atrium and the His (70 ms here): during this time it passes through the zone of slow conduction in the isthmus before ascending the septum again. Once RF on the isthmus ends the flutter, sinus beats descend the lateral wall from above with a single potential on every Halo channel (Halo 9-10 → 1-2 60 ms): the collision and its double potentials exist only during flutter. The double-potential gaps are teaching values; the handbook gives no numbers.' }
  },
  // True atypical flutter (Handbook 3.5C-D, Tracing 3.5; phase F34).
  'flutter-atypical-his': {
    tr: { btn: 'Atipik flutter',
      title: 'Gerçek atipik flutter: His A\'sı HRA\'dan sonra, tipik saat yönü tersi flutter değil (el kitabı Trase 3.5)',
      neutral: 'Düzenli bir atriyal taşikardi, değişken ventrikül yanıtı. DII\'deki dalgaları tipik flutterın testere dişiyle karşılaştırın. Siklusu, HRA ile His kanalındaki A arasındaki aralığı ve yönünü, CS boyunca aktivasyon sırasını ve ardışık RR aralıklarını kendiniz ölçün: bu tipik saat yönü tersi flutter olabilir mi?',
      evidence: 'Atriyal siklus 250 ms, ventrikül yanıtı değişken (RR 500 ve 750 ms: 2:1 ve 3:1). P dalgaları belirsizdir, inferior derivasyonlarda testere dişi yoktur. His A\'sı HRA\'dan 32 ms sonra gelir ve CS distalden proksimale aktive olur (CS 1-2 → 9-10 56 ms). Tipik saat yönü tersi flutterda CS proksimal ve His A\'sı önce, HRA sonra gelir; His aktivasyonu HRA\'yı izlediği için bu flutter tipik saat yönü tersi değildir. Devrenin yolu bu kayıttan belirlenemez (el kitabı Trase 3.5). Gerçek atipik flutterın EKG bulguları çeşitlidir; tipik flutterdan daha kısa siklusa sahip olma ve daha az kararlı olma eğilimindedir, AF\'ye ve AF\'den geçişler sıktır, pulmoner venler çevresinde dönen devre gibi farklı devreler mümkündür. Bu örnek oral amiodaronla belirgin yavaşlamıştır; atipik flutterların çoğunun siklusu 200 ms\'nin altındadır. Atipik ve skara bağlı flutterlar genellikle istmusa bağımlı değildir (el kitabı 3.5C-D): istmustan entrainment PPI−TCL\'yi 30 ms\'nin belirgin üstünde verir (canlı laboratuvarın atipik flutter olgusunda yaklaşık 100 ms). Aktivasyon zamanları ve AV iletim oranları öğretim değeridir.' },
    en: { btn: 'Atypical flutter',
      title: 'True atypical flutter: the His A follows the high RA, not typical counterclockwise flutter (Handbook Tracing 3.5)',
      neutral: 'A regular atrial tachycardia with a variable ventricular response. Compare the waves in II with the sawtooth of typical flutter. Measure the cycle, the interval and its direction between the A on the HRA and on the His channel, the order of activation along the CS and successive RR intervals yourself: could this be typical counterclockwise flutter?',
      evidence: 'Atrial cycle 250 ms with a variable ventricular response (RR 500 and 750 ms: 2:1 and 3:1). The P waves are ill defined and the sawtooth pattern is absent in the inferior leads. The His A comes 32 ms after the high RA and the CS is activated distal to proximal (CS 1-2 → 9-10 56 ms). In typical counterclockwise flutter the proximal CS and the His A come first and the high RA later; as His activation follows that of the high RA, this is not typical counterclockwise flutter. The path of the circuit cannot be determined from this recording (Handbook Tracing 3.5). True atypical flutter has a variety of ECG manifestations, tends to have a shorter cycle length and be less stable than typical flutter, with frequent transitions to and from AF, and a variety of circuits are possible, such as one around the pulmonary veins. This example was slowed considerably by oral amiodarone; the majority of atypical flutters have a cycle length under 200 ms. Atypical and scar-related flutters are not generally isthmus dependent (Handbook 3.5C-D): entrainment from the isthmus gives a PPI−TCL well over 30 ms (about 100 ms in the live laboratory\'s atypical flutter case). The activation times and AV conduction ratios are teaching values.' }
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

/** The six diagnostic criteria of bundle branch reentry (Handbook 7.4D) and the strip of the bbr-vt case that shows each. */
const BBR_CRITERIA_CARD = Object.freeze({
  tr: { title: 'Dal bloğu reentrisi: altı tanı ölçütü (el kitabı 7.4D)', head: ['Ölçüt', 'Bu olgudaki şerit'], rows: [
    ['Taşikardide tipik LBBB veya RBBB biçimi', 'Taşikardi: LBBB biçimi, sinüs LBBB QRS\'ine neredeyse özdeş; ters formda RBBB'],
    ['Her V\'yi sabit HV\'li bir His aktivasyonu önceler', 'Taşikardi (HV 95 ms); RV ekstrastimulus (HV sabit, VH değişken)'],
    ['V-V değişimlerini H-H değişimleri önceler ve öngörür', 'H-H / V-V salınımı'],
    ['İndüksiyon His-Purkinje sistemindeki kritik gecikmeye bağlıdır', 'İndüksiyon (S2 sonrası VH 230 ms)'],
    ['Taşikardi His-Purkinje sisteminde blokla sonlanır', 'Taşikardi şeridinin sonu (son V\'den sonra H yok)'],
    ['Sağ dal ablasyonu taşikardiyi ortadan kaldırır', 'RB ablasyonu sonrası (Tedavi sekmesi)']
  ] },
  en: { title: 'Bundle branch reentry: six diagnostic criteria (Handbook 7.4D)', head: ['Criterion', 'Strip in this case'], rows: [
    ['Typical LBBB or RBBB morphology during tachycardia', 'Tachycardia: LBBB shape, virtually identical to the sinus LBBB QRS; RBBB in the reverse form'],
    ['Each V is preceded by His activation with a stable HV', 'Tachycardia (HV 95 ms); RV extrastimulus (HV constant, VH variable)'],
    ['V-V variations are preceded and predicted by H-H variations', 'H-H / V-V wobble'],
    ['Induction depends on a critical delay in the His-Purkinje system', 'Induction (VH 230 ms after S2)'],
    ['The tachycardia is terminated by block in the His-Purkinje system', 'End of the tachycardia strip (no H after the last V)'],
    ['The tachycardia is abolished by right bundle ablation', 'After RB ablation (Treatment tab)']
  ] }
});

/** Comparison cards of the handbook strips, by recording id (ep-case-text.js merges them into EP_COMPARE). */
export const DX_COMPARE = Object.freeze({
  ...Object.fromEntries(['at-csos', 'ap-ips-svt', 'pjrt-svt'].map((id) => [id, CS_OSTIUM_CARD])),
  ...Object.fromEntries(['bbr-vt', 'bbr-hh-vv', 'bbr-induction', 'bbr-perturb'].map((id) => [id, BBR_CRITERIA_CARD]))
});
