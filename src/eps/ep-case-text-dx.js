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
    tr: {
      title: 'His ekstrasistolü: QRS normalleşmesi preeksitasyonu kanıtlar',
      neutral: 'Sinüs ritmi; aralarda bir dar QRS var. Her vuruda His kanalında H\'den önce A olup olmadığını, HV\'yi ve yüzeyde deltayı kendiniz işaretleyin; sonraki sinüs vurusuyla karşılaştırın.',
      evidence: 'Üçüncü vuru bir His ekstrasistolüdür: H önünde atriyal aktivasyon olmadan gelir, HV 45 ms, QRS dar ve deltasızdır. Uyarı AV kavşakta, yoldan uzakta doğar ve ventriküllere yalnız His-Purkinje sistemiyle iner; atriyumlar aynı anda retrograd depolarize olur (His A, V\'den 10 ms sonra; H-A 55 ms). Sinüs vurularında delta vardır ve H-delta 25 ms\'dir; His vurusundan sonraki sinüs vurusu yine preeksitedir. QRS\'nin His ekstrasistolüyle normalleşmesi, anormal QRS\'nin preeksitasyondan kaynaklandığının kanıtı sayılır (el kitabı 5.1C, Trase 5.1c; o hastada sol serbest duvar yolu vardı). Sol lateral ABL\'de lokal V sinüste deltadan önce gelir, His vurusunda ise QRS içinde geç kalır.'
    },
    en: {
      title: 'His extrasystole: a normalized QRS proves pre-excitation',
      neutral: 'Sinus rhythm with one narrow QRS among the beats. On each beat mark whether an A precedes the H on the His channel, the HV and the surface delta yourself; compare the next sinus beat.',
      evidence: 'The third beat is a His extrasystole: the H comes with no atrial activation before it, HV is 45 ms and the QRS is narrow without a delta. The impulse arises at the AV junction, far from the pathway, and reaches the ventricles over the His-Purkinje system only; the atria depolarize retrogradely at the same time (His A 10 ms after the V; H-A 55 ms). The sinus beats carry a delta with an H-delta of 25 ms, and the sinus beat after the His beat is pre-excited again. Normalization of the QRS with a His extrasystole is regarded as proof that the abnormal QRS is due to pre-excitation (Handbook 5.1C, Tracing 5.1c; that patient had a left free wall pathway). At the left lateral ABL the local V precedes the delta in sinus but falls late inside the QRS on the His beat.'
    }
  },
  'ph-parahis-rva': {
    tr: { title: 'Para-Hisian pacing: RV apeks kanalı, proksimal CS en erken (el kitabı örneği)', text: 'Pacing 500 ms siklusla (el kitabı Trase 5.7). 2. ve 3. vurularda His capture vardır: QRS dar ve RV apeks erken (uyarı-RVA 40 ms). 1. ve 4. vurularda His capture kaybolur: QRS geniş ve uyarı-RVA 85 ms\'ye uzar. RVA kanalı His\'in hangi vuruda yakalandığını gösterir. Buna karşın S-A neredeyse değişmez (120 ve 125 ms, 5 ms fark) ve en erken A her vuruda proksimal CS\'tedir: retrograd iletim yalnız AV düğümden değildir, septuma yakın bir aksesuar yol olasıdır. Yol olmasaydı His capture kaybı S-A\'yı en az 50 ms uzatırdı. El kitabı örneğinde (S-A yaklaşık 125 ms) yol midseptal bölgede ablate edilmiştir. 5 ms fark ve RVA süreleri öğretim değeridir.' },
    en: { title: 'Para-Hisian pacing: RV apex channel, proximal CS earliest (handbook example)', text: 'Pacing at a 500 ms cycle (Handbook Tracing 5.7). Beats 2 and 3 capture the His: the QRS is narrow and the RV apex early (stimulus to RVA 40 ms). Beats 1 and 4 lose His capture: the QRS is wide and the stimulus to RVA lengthens to 85 ms. The RVA channel shows on which beats the His was captured. Yet the S-A barely changes (120 and 125 ms, a 5 ms difference) and the earliest A is on the proximal CS throughout: retrograde conduction is not solely over the node, and a pathway near the septum is probably present. Without a pathway, loss of His capture would lengthen the S-A by at least 50 ms. In the handbook example (S-A about 125 ms) the pathway was ablated in the midseptal region. The 5 ms difference and the RVA times are teaching values.' }
  },
  'v-extra-infrahis': {
    tr: { title: 'RV ekstrastimulus: infra-His gecikmeye bağlı VA sıçraması', text: 'RV\'den S1 600 ms sürüş ve S2 320 ms (el kitabı Trase 4.3b). Sürüş vurularında küçük retrograd His (H1) paced V\'nin hemen arkasındadır: VH 70 ms, HA 55 ms, VA 125 ms. S2\'de VA 220 ms\'ye çıkar (95 ms sıçrama). VA His\'e göre bölününce artışın neredeyse tamamı VH\'dedir (70\'ten 160 ms\'ye); HA yalnız 55\'ten 60 ms\'ye uzar. Gecikme AV düğümde değil His-Purkinje sistemindedir: sağ dalda retrograd blok olur, uyarı septumu geçip sol daldan His\'e ulaşır ve normalde V içinde gömülü retrograd His dışarı çıkar. Retrograd dizi konsantrik kalır. Çift retrograd nodal yolda ise sıçrama HA\'dadır ve en erken A proksimal CS\'ye kayar (el kitabı 4.3A). El kitabı yazarlarının deneyiminde VA sıçraması daha sık infra-His gecikmeye bağlıdır (4.3B). Süreler öğretim değeridir.' },
    en: { title: 'RV extrastimulus: VA jump from infra-His delay', text: 'RV drive S1 600 ms and S2 320 ms (Handbook Tracing 4.3b). On the drive beats a small retrograde His (H1) sits just after the paced V: VH 70 ms, HA 55 ms, VA 125 ms. After S2 the VA rises to 220 ms (a 95 ms jump). Split at the His, almost all of the increase is in the VH (70 to 160 ms); the HA lengthens only from 55 to 60 ms. The delay is in the His-Purkinje system, not the AV node: retrograde block in the right bundle sends the impulse across the septum and up the left bundle, and the retrograde His, normally buried in the V, moves out. The retrograde sequence stays concentric. With dual retrograde nodal pathways the jump is in the HA and the earliest A shifts to the proximal CS (Handbook 4.3A). In the handbook authors\' experience a VA jump is more often due to infra-His delay (4.3B). The intervals are teaching values.' }
  },
  'two-for-one': {
    tr: { title: '"İki-için-bir" yanıt: tek atriyal uyarıya iki ventrikül yanıtı', text: 'S1 500 ms, S2 410 ms (el kitabı Trase 4.1d). S2 tek bir atriyal aktivasyon (A2) yapar ama onu iki His-ventrikül yanıtı izler: önce hızlı yoldan H2 V2 (A2H2 120 ms), sonra yavaş yoldan H2\' V2\' (A2H2\' 320 ms, V2-V2\' 200 ms). Alt AV nodal doku iki iletim arasında toparlanabildiği için olur ve çift AV nodal yol fizyolojisini gösterir. İkinci yanıt hızlı yoldan geri dönüp tek bir atriyal echo yapar (His bölgesinde VA 30 ms); sürekli taşikardi başlamaz. Bu yanıt oldukça nadirdir (el kitabı 4.1D). AH değerleri öğretim değeridir.' },
    en: { title: '"Two-for-one" response: two ventricular responses to one atrial impulse', text: 'S1 500 ms, S2 410 ms (Handbook Tracing 4.1d). S2 makes a single atrial activation (A2), yet two His-ventricular responses follow: first down the fast pathway, H2 V2 (A2H2 120 ms), then down the slow pathway, H2\' V2\' (A2H2\' 320 ms, V2-V2\' 200 ms). It happens because the lower AV nodal tissue recovers between the two conductions, and it shows dual AV nodal pathway physiology. The second response returns up the fast pathway as a single atrial echo (His-region VA 30 ms); no sustained tachycardia follows. The response is quite rare (Handbook 4.1D). The AH values are teaching values.' }
  }
});
