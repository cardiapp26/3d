/*
 * Text of the electrophysiological anatomy cases, Turkish and English
 * (research/ELEKTROFIZYOLOJIK_ANATOMI_GELISTIRME_RAPORU.md). Diagnosis clips
 * carry a neutral description and a separate evidence text so the first
 * screen does not give the diagnosis away (report section 4). Every number in
 * these texts is a designed synthetic timing, not a measured interval.
 */

export { EP_ZONE_TEXT } from './ep-zone-text.js';
import { DX_CLIP_TEXT, DX_MANEUVERS, DX_CASE_TEXT, DX_COMPARE, DX_SIM_TEXT } from './ep-case-text-dx.js';

export const EP_CITATION_NOTE = Object.freeze({
  tr: 'Her numara bir yayına gider; bağlantı yayının DOI sayfasını açar. Kayıtlardaki süreler kurgusal öğretim değerleridir.',
  en: 'Each number points to a publication; the link opens its DOI page. Timings in the recordings are designed teaching values.'
});

export const EP_TEXT = Object.freeze({
  tr: {
    sections: { diagnosis: 'Tanı', maneuver: 'Manevralar', treatment: 'Tedavi' },
    caseLabel: 'Olgu', clipLabel: 'Kayıt',
    evidenceShow: 'Kanıtı göster', evidenceHide: 'Kanıtı gizle',
    neutralTitle: 'Taşikardi kaydı (mekanizma gizli)',
    extrastimulusTitle: 'Atriyal ekstrastimulus kaydı (yorum gizli)',
    extrastimulusPrompt: 'İki S2 uygulamasında S1–S2 ve A2–H2 sürelerini karşılaştırın. Son iletilen atımdan sonra uyarısız bir A dönüyor mu? Kanıtı göster ile yorumu açın.',
    neutralPrompt: 'Önce kendiniz değerlendirin: en erken atriyal aktivasyon hangi kanalda? VA kısa mı, uzun mu? Dizilim konsantrik mi, eksantrik mi? Tek kayıt kesin tanı vermez; "Kanıtı göster" mekanizma yorumunu açar.',
    csCompare: 'CS ağzı karşılaştırması, beş mekanizma: slow-fast AVNRT (tipik form; posterior çıkışlı olanı), fast-slow AVNRT, inferior paraseptal yol, PJRT ve alçak sağ atriyum (CS ağzı) AT\'si benzer erken proksimal CS A\'sı verebilir. Erken proksimal A tek başına yetmez: VA ile birlikte His kanalında AH ve HA\'yı ve siklus değişkenliğini okuyun (HH sonraki AA\'yı öngörüyor mu, yoksa önce AA değişip HA mı oynuyor?). Mekanizmaları manevralar ayırır: çok kısa septal VA (AVNRT), A\'yı ilerleten (yol) veya geciktiren (PJRT) His-refrakter PVC, ventriküler overdrive sonrası A-A-V yanıtı (AT).',
    results: { valid: 'Geçerli manevra', invalidCapture: 'Yorumlanamaz: yakalama yok', insufficientEvidence: 'Yetersiz kanıt' },
    maneuverFields: { goal: 'Amaç', precondition: 'Ön koşul', expected: 'Beklenen yanıt', inference: 'Çıkarım', pitfall: 'Tuzak' },
    endpointLabel: 'Elektriksel sonlanım',
    measures: 'Ölçümler (olaylardan)', sources: 'Kaynaklar'
  },
  en: {
    sections: { diagnosis: 'Diagnosis', maneuver: 'Maneuvers', treatment: 'Treatment' },
    caseLabel: 'Case', clipLabel: 'Recording',
    evidenceShow: 'Show evidence', evidenceHide: 'Hide evidence',
    neutralTitle: 'Tachycardia recording (mechanism hidden)',
    extrastimulusTitle: 'Atrial extrastimulus recording (interpretation hidden)',
    extrastimulusPrompt: 'Compare S1–S2 and A2–H2 in the two S2 trials. Does an unstimulated A return after the last conducted beat? Show evidence opens the interpretation.',
    neutralPrompt: 'Assess it yourself first: which channel has the earliest atrial activation? Is VA short or long? Is the sequence concentric or eccentric? One recording never gives a definite diagnosis; "Show evidence" opens the mechanism reading.',
    csCompare: 'CS ostium comparison, five mechanisms: slow-fast AVNRT (the typical form; the one with a posterior exit), fast-slow AVNRT, an inferior paraseptal pathway, PJRT and a low right atrial (CS ostium) AT can all show a similar early proximal CS A. Early proximal A alone is not enough: read the AH and HA on the His channel with the VA and the cycle length variation (does the HH predict the subsequent AA, or does the AA change first with a varying HA?). The maneuvers separate the mechanisms: a very short septal VA (AVNRT), a His-refractory PVC that advances the A (pathway) or delays it (PJRT), and an A-A-V response after ventricular overdrive (AT).',
    results: { valid: 'Valid maneuver', invalidCapture: 'Uninterpretable: no capture', insufficientEvidence: 'Insufficient evidence' },
    maneuverFields: { goal: 'Goal', precondition: 'Precondition', expected: 'Expected response', inference: 'Inference', pitfall: 'Pitfall' },
    endpointLabel: 'Electrical endpoint',
    measures: 'Measurements (from the events)', sources: 'Sources'
  }
});

/** Maneuver cards: goal / precondition / expected / inference / pitfall (report section 7). */
export const EP_MANEUVERS = Object.freeze({
  'his-pvc': {
    tr: {
      name: 'His-refrakter PVC',
      goal: 'Aksesuar yolun taşikardi devresine katılıp katılmadığını sınamak.',
      precondition: 'Uyarı His refrakterken verilmeli (H yerinde kalmalı) ve ventrikül yakalaması doğrulanmalı. PVC öncesinde TCL kararlı olmalı: vurudan vuruya oynama beklenen A ilerlemesinden belirgin küçük (yaklaşık 10 ms altı) olmazsa A değişimi PVC\'ye bağlanamaz.',
      expected: 'A ilerler veya gecikir, devre resetlenir ya da araya yeni A girmeden taşikardi sonlanır.',
      inference: 'A ilerlemesi retrograd bağlantı lehinedir; reset veya uygun terminasyon katılım için daha güçlü kanıttır.',
      pitfall: 'Negatif yanıt AP\'yi dışlamaz. Öne gelen A\'dan sonra AV düğüm bir sonraki AH\'yi uzatır; bu yüzden sonraki V, A\'dan daha az ilerler. Devrenin kısmen ilerlemesi beklenen bir durumdur ve tek başına bystander göstermez. A ilerleyip sonraki siklus hiç değişmiyorsa bystander bağlantı düşünülür; nadiren nodofasiküler bağlantı benzer yanıt verir.'
    },
    en: {
      name: 'His-refractory PVC',
      goal: 'Test whether an accessory pathway participates in the tachycardia circuit.',
      precondition: 'The stimulus must fall while the His is refractory (the H stays in place), with confirmed ventricular capture. The TCL must be stable before the PVC: unless the beat-to-beat wobble is clearly smaller than the expected A advance (below about 10 ms), an A change cannot be attributed to the PVC.',
      expected: 'A advances or delays, the circuit resets, or the tachycardia terminates without an intervening A.',
      inference: 'Advancing the A favors a retrograde connection; reset or appropriate termination is stronger evidence of participation.',
      pitfall: 'A negative response does not exclude a pathway. After an advanced A the AV node lengthens the next AH, so the next V advances less than the A did. Partial advancement of the circuit is expected and is not by itself a sign of a bystander. If the A advances and the next cycle does not change at all, consider a bystander; rarely a nodofascicular connection mimics the response.'
    }
  },
  'a-extra': {
    tr: {
      name: 'Atriyal ekstrastimulus',
      goal: 'AV düğüm iletim eğrisini taramak: AH\'de ani uzama (sıçrama), echo ve AVNRT indüksiyonunu aramak; AP antegrad iletimini değerlendirmek.',
      precondition: 'Sabit sürüş dizisi (S1) yakalanmalı; S2 atriyumu yakalamalı ve zamanlaması doğrulanmalı.',
      expected: 'Kritik erkenlikte AH\'nin ani uzaması (yavaş yola geçiş); bazen tek atriyal echo veya taşikardi indüksiyonu.',
      inference: 'AH sıçraması ve echo çift AV nodal fizyolojiyi gösterir.',
      pitfall: 'AH sıçraması tek başına klinik AVNRT kanıtı değildir; çift fizyoloji taşikardisiz de bulunabilir.'
    },
    en: {
      name: 'Atrial extrastimulus',
      goal: 'Scan the AV nodal conduction curve: look for a sudden AH prolongation (jump), an echo and AVNRT induction; assess antegrade pathway conduction.',
      precondition: 'The drive train (S1) must capture; S2 must capture the atrium with verified timing.',
      expected: 'A sudden AH prolongation at the critical coupling interval (shift to the slow pathway); sometimes a single atrial echo or induction.',
      inference: 'An AH jump with an echo shows dual AV nodal physiology.',
      pitfall: 'An AH jump alone is not proof of clinical AVNRT; dual physiology exists without tachycardia.'
    }
  },
  'a-incremental': {
    tr: {
      name: 'Artan hızda atriyal pacing',
      goal: 'AV düğümün hıza bağlı iletimini izlemek: AH\'nin atımdan atıma uzaması, Wenckebach siklusu; AP varsa preeksitasyonun hızla değişimi.',
      precondition: 'Her uyarı atriyumu yakalamalı; siklus her adımda sabit tutulmalı.',
      expected: 'Siklus kısaldıkça AH uzar; düğümün 1:1 sınırının altında AH ilerleyici uzayıp bir atım bloke olur. Decremental olmayan yolda uyarı-delta sabit kalır.',
      inference: 'Wenckebach siklusu düğümün hıza bağlı iletimini gösterir; preeksitasyonun artması düğüm gecikmesinin yolu öne çıkardığını gösterir.',
      pitfall: 'Tek bir Wenckebach siklusu tanı değildir; otonom tonus ve ilaçlar siklusu değiştirir. Dizi içinde yavaş yola geçiş de olabilir (çift yol Wenckebach\'ı).'
    },
    en: {
      name: 'Incremental atrial pacing',
      goal: 'Follow rate-dependent AV nodal conduction: beat-to-beat AH prolongation and the Wenckebach cycle length; with a pathway, how preexcitation changes with rate.',
      precondition: 'Every stimulus must capture the atrium; hold each cycle length steady.',
      expected: 'The AH lengthens as the cycle shortens; below the node\'s 1:1 limit the AH lengthens progressively until a beat blocks. Over a non-decremental pathway the stimulus-to-delta stays constant.',
      inference: 'The Wenckebach cycle length reflects rate-dependent nodal conduction; rising preexcitation shows nodal delay unmasking the pathway.',
      pitfall: 'One Wenckebach cycle length is not a diagnosis; autonomic tone and drugs shift it. A shift to the slow pathway can occur within the train (dual pathway Wenckebach).'
    }
  },
  'v-overdrive': {
    tr: {
      name: 'Ventriküler overdrive pacing',
      goal: 'Taşikardiyi entrain edip V-A-V / A-A-V yanıtını, PPI ve SA-VA farkını değerlendirmek.',
      precondition: 'Taşikardi entrain edilmeli ve pacing atımları yakalanmalı; yakalama yoksa hesap yapılmaz.',
      expected: 'Entrainment sonrası V-A-V yanıtı; PPI-TCL ve SA-VA ölçülür.',
      inference: 'Klasik çalışmada PPI-TCL > 115 ms ve SA-VA > 85 ms atipik AVNRT lehineydi; karşılaştırma septal AP-ORT iledir, bütün zonlara kesin eşik değildir.',
      pitfall: 'Pseudo-A-A-V, decremental yollar ve pacing sonrası AH uzaması hesabı bozar; düzeltilmiş/düzeltilmemiş PPI ayrı adlandırılmalıdır. Ventrikül pacing siklusunda yakalanır ama atriyum kendi siklusunda sürerse (pacing sırasında A-A = TCL, PCL değil) ve taşikardi değişmeden devam ederse entrainment yoktur ama sonuç atılmaz: ventrikül devrede değildir, AVRT dışlanır; AVNRT (alt ortak yolda çarpışma) veya AT kalır (el kitabı 6.4D).'
    },
    en: {
      name: 'Ventricular overdrive pacing',
      goal: 'Entrain the tachycardia and read the V-A-V / A-A-V response, PPI and SA-VA difference.',
      precondition: 'The tachycardia must be entrained with captured paced beats; without capture nothing is computed.',
      expected: 'A V-A-V response after entrainment; PPI-TCL and SA-VA are measured.',
      inference: 'In the classic study PPI-TCL > 115 ms and SA-VA > 85 ms favored atypical AVNRT; the comparison was against septal AP-ORT and the numbers are not universal cutoffs.',
      pitfall: 'Pseudo-A-A-V, decremental pathways and post-pacing AH prolongation break the numbers; corrected and uncorrected PPI must be named separately. If the ventricle is captured at the pacing cycle but the atrium keeps its own cycle (during pacing A-A = TCL, not PCL) and the tachycardia runs on unchanged, there is no entrainment, yet the result is not discarded: the ventricle is not in the circuit, so AVRT is excluded; AVNRT (collision in the lower common pathway) or AT remain (Handbook 6.4D).'
    }
  },
  'para-his': {
    tr: {
      name: 'Para-Hisian pacing (sinüste; entrainment değil)',
      goal: 'Retrograd iletimin AV düğüm üzerinden mi, septal aksesuar yol üzerinden mi olduğunu ayırmak.',
      precondition: 'Her iki atımda da ventrikül yakalaması sürmeli; doğrudan atriyal capture dışlanmalı; saf His capture ve dal hastalığı ayrıca kontrol edilmelidir. "VA" yerine doğru S-A ölçümü kullanılır.',
      expected: 'His/RB capture kaybolurken S-A en az 50 ms uzuyor ve dizi korunuyorsa nodal yanıt; S-A ve dizi değişmiyorsa (yalnız birkaç ms) extranodal (yol) yanıt. His capture ile QRS dar ve RV apeksi erken; capture kaybında QRS geniş ve uyarı-RV apeks aralığı uzun.',
      inference: 'Extranodal yanıt septal AP lehinedir; dizinin değişmesi birleşik iletimi düşündürür.',
      pitfall: '"Nodal yanıt = AP yok" kuralı kullanılmaz: uzak sol yol veya yavaş retrograd AP nodal iletim tarafından maskelenebilir. Sinüsteki para-Hisian pacing, taşikardi sırasındaki para-Hisian entrainment ile aynı test değildir.'
    },
    en: {
      name: 'Para-Hisian pacing (in sinus; not entrainment)',
      goal: 'Separate retrograde conduction over the AV node from conduction over a septal accessory pathway.',
      precondition: 'Ventricular capture must persist on both beats; direct atrial capture must be excluded; pure His capture and bundle branch disease are checked separately. The correct S-A measurement is used, not a loose "VA".',
      expected: 'If losing His/RB capture lengthens the S-A by 50 ms or more with a preserved sequence, the response is nodal; an unchanged S-A (a few ms at most) and sequence is extranodal. With His capture the QRS is narrow and the RV apex early; without it the QRS is wide and the stimulus to RV apex interval long.',
      inference: 'An extranodal response favors a septal pathway; a changing sequence suggests combined conduction.',
      pitfall: 'The rule "nodal response = no pathway" is not used: a far left-sided or slowly conducting pathway can be masked by nodal conduction. Para-Hisian pacing in sinus is not the same test as para-Hisian entrainment during tachycardia.'
    }
  },
  'diff-v-pace': {
    tr: {
      name: 'Diferansiyel ventriküler pacing (sinüste; entrainment değil)',
      goal: 'Pacing yerini değiştirip S-A aralığını karşılaştırarak retrograd iletimin AV düğümden mi yoldan mı geçtiğini ayırmak. En çok, RV pacing sırasında en erken retrograd A CS ostiumunda olduğunda AV düğümün posterior çıkışını posteroseptal (inferior paraseptal) yoldan ayırmak için kullanılır.',
      precondition: 'Her yerden ventrikül yakalaması doğrulanmalı ve retrograd atriyal dizi her yerde aynı kalmalı; dizi değişirse aynı yol karşılaştırılmıyordur. S-A aynı kanaldaki en erken A\'ya ölçülür ve sürüş siklusu yerler arasında aynı tutulur.',
      expected: 'Yol yoksa RV bazal uyarı His-Purkinje sistemine girmeden önce apekse ulaşmak zorundadır: S-A apeksten uzun. Sağ taraflı veya posteroseptal yolda bazal uyarı atriyuma daha doğrudan ulaşır: S-A eşit ya da (uyarı yola yakınsa) daha kısa; el kitabı örneğinde proksimal CS en erken, S-A apeksten 140, bazalden 100 ms. LV pacing sol taraflı yolun atriyal "preeksitasyonunu" vurgular.',
      inference: 'Bazal S-A apeksten uzunsa nodal iletim, eşit veya kısaysa bazale yakın bir yol lehinedir. LV pacing ile S-A belirgin kısalırsa sol taraflı yol lehinedir; CS kanüle edilemediğinde sol yolu doğrulamakta yararlıdır.',
      pitfall: 'Sol serbest duvar yolu iki RV yerine de uzaktır: RV bazal ile apeks arasında fark küçük kalır ve LV pacing gerekir. Nodal yanıt tek başına yolu dışlamaz. Taşikardi sırasında iki yerden entrainment (PPI-TCL farkı) aynı test değildir.'
    },
    en: {
      name: 'Differential ventricular pacing (in sinus; not entrainment)',
      goal: 'Separate retrograde conduction over the AV node from conduction over a pathway by comparing the S-A interval from different pacing sites. It is most useful when the earliest retrograde A during RV pacing is at the CS os, to separate a posterior exit of the AV node from a posteroseptal (inferior paraseptal) pathway.',
      precondition: 'Ventricular capture must be confirmed from every site and the retrograde atrial sequence must stay the same; if the sequence changes, the same route is not being compared. The S-A is measured to the earliest A on the same channel, with the same drive cycle at each site.',
      expected: 'Without a pathway an RV base stimulus has to reach the apex before it enters the His-Purkinje system: the S-A is longer than from the apex. With a right-sided or posteroseptal pathway the base stimulus reaches the atrium more directly: the S-A is the same or shorter (if the stimulus is near the pathway); in the handbook example the proximal CS is earliest, S-A 140 ms from the apex and 100 ms from the base. LV pacing accentuates atrial "pre-excitation" over a left-sided pathway.',
      inference: 'A base S-A longer than the apex S-A favors nodal conduction; the same or shorter favors a pathway near the base. A clearly shorter S-A with LV pacing favors a left-sided pathway; it helps confirm one when the CS cannot be cannulated.',
      pitfall: 'A left free wall pathway is far from both RV sites: the base and apex differ little and LV pacing is needed. A nodal response alone does not exclude a pathway. Entrainment from two sites during tachycardia (the PPI-TCL difference) is not the same test.'
    }
  },
  'entrain-cti': {
    tr: {
      name: 'CTI\'den entrainment (flutter sırasında)',
      goal: 'Kavotriküspit istmusun flutter devresinin parçası olup olmadığını göstermek.',
      precondition: 'Siklus uzunluğu kararlı olmalı; pacing TCL\'den biraz kısa (10-20 ms) seçilir; her uyarı atriyumu yakalamalı ve bütün kanallar pacing siklusuna uymalı (entrainment). PPI pacing yapılan noktada ölçülür.',
      expected: 'Pacing sırasında aktivasyon dizisi flutter dizisiyle aynıdır; son uyarıdan sonra pacing yerindeki ilk dönüş (PPI) TCL\'ye yakındır.',
      inference: 'PPI TCL\'ye yakınsa pacing noktası devrenin içindedir ve flutter isthmusa bağımlı sayılır. Burada PPI-TCL 10 ms.',
      pitfall: 'PPI-TCL farkı için sık kullanılan değer 20 ms civarıdır ama kesin eşik değildir: pacing gücü ve hızı PPI\'yi değiştirebilir, antiaritmik ilaç altında dönüş uzayabilir. Yakalama yoksa ya da pacing flutteri sonlandırırsa PPI ölçülmez. Flutterin pacing ile sonlanması tanısal değildir.'
    },
    en: {
      name: 'Entrainment from the CTI (during flutter)',
      goal: 'Show whether the cavotricuspid isthmus is part of the flutter circuit.',
      precondition: 'A stable cycle length; pacing a little faster than the TCL (10-20 ms); every stimulus captures the atrium and every channel follows the paced cycle (entrainment). The PPI is measured at the pacing site.',
      expected: 'During pacing the activation sequence matches the flutter sequence; after the last stimulus the first return at the pacing site (PPI) is close to the TCL.',
      inference: 'A PPI close to the TCL places the pacing site in the circuit: the flutter is isthmus dependent. Here PPI-TCL is 10 ms.',
      pitfall: 'The PPI-TCL difference is often taught around 20 ms but it is not a strict threshold: pacing output and rate can change the PPI, and antiarrhythmic drugs can prolong the return. Without capture, or if pacing terminates the flutter, no PPI is measured. Termination by pacing is not diagnostic.'
    }
  },
  'v-decrement': {
    tr: {
      name: 'Farklı hızlarda ventriküler pacing',
      goal: 'Retrograd iletimin decremental olup olmadığını görmek.',
      precondition: 'Her iki pacing hızında da ventrikül yakalaması ve retrograd iletim olmalı.',
      expected: 'Hız arttıkça S-A uzuyorsa retrograd iletim decrementaldir.',
      inference: 'Decremental retrograd iletim PJRT/decremental AP ile uyumludur: "bütün AP\'ler nondecremental" kuralına karşı örnektir.',
      pitfall: 'Geç ve konsantrik A tek başına nodal mekanizma kanıtı değildir; decremental AP nodal iletimi taklit edebilir.'
    },
    en: {
      name: 'Ventricular pacing at two rates',
      goal: 'See whether retrograde conduction is decremental.',
      precondition: 'Both pacing rates need ventricular capture and retrograde conduction.',
      expected: 'S-A lengthening at the faster rate means decremental retrograde conduction.',
      inference: 'Decremental retrograde conduction fits PJRT / a decremental pathway: the counterexample to "all pathways are nondecremental".',
      pitfall: 'A late, concentric A alone does not prove a nodal mechanism; a decremental pathway can mimic nodal conduction.'
    }
  }
,
  'entrain-rv': {
    tr: {
      name: 'RV\'den entrainment (VT sırasında)',
      goal: 'Taşikardinin eksitabl aralıklı reentri olduğunu ve devrenin pacing yerine uzaklığını göstermek.',
      precondition: 'Siklus uzunluğu kararlı olmalı; pacing TCL\'den 20-40 ms kısa seçilir; her uyarı ventrikülü yakalamalı ve devrenin potansiyel dizisi (burada P1) pacing siklusuna uymalı.',
      expected: 'P1 dizisi pacing hızına uyar ve yönü değişmez (ortodromik yakalama); son uyarıdan sonra VT kendi siklusuyla sürer.',
      inference: 'Devre eksitabl aralıklı reentridir. PPI-TCL pacing yerinin devreye uzaklığını yansıtır; RV apeksinde uzun kalması devrenin LV septumunda olduğuyla uyumludur (R21).',
      pitfall: 'Füzyon okunmadan "devrede" sonucu çıkarılamaz; sonlanan veya resetlenmeyen tren tanısal değildir. Değerler öğretim örneğidir, eşik değildir.'
    },
    en: {
      name: 'Entrainment from the RV (during VT)',
      goal: 'Show that the tachycardia is reentry with an excitable gap and how far the circuit sits from the pacing site.',
      precondition: 'The cycle length must be stable; pace 20-40 ms below the TCL; every stimulus must capture the ventricle and the circuit potential sequence (P1 here) must follow the paced cycle.',
      expected: 'The P1 sequence follows the paced rate without changing direction (orthodromic capture); after the last stimulus the VT resumes at its own cycle length.',
      inference: 'The circuit is reentry with an excitable gap. PPI-TCL reflects the distance from the pacing site to the circuit; a long value at the RV apex fits a circuit on the LV septum (R21).',
      pitfall: 'Without reading fusion no "in the circuit" conclusion is drawn; a terminated or non-reset train is not diagnostic. The values are teaching examples, not thresholds.'
    }
  },
  // Cards of the handbook strips (ep-case-text-dx.js).
  ...DX_MANEUVERS
});


/** Per-case names, evidence and endpoints; per-clip titles and texts. */
export const EP_CASE_TEXT = Object.freeze({
  'avnrt-typical': {
    tr: {
      name: 'Tipik AVNRT (slow-fast)',
      endpoint: 'Klinik AVNRT\'nin yeniden indüklenememesi ve AV iletimin korunması. Junctional ritim tek başına başarı sonlanımı değildir (R2).'
    },
    en: {
      name: 'Typical AVNRT (slow-fast)',
      endpoint: 'Noninducibility of the clinical AVNRT with preserved AV conduction. Junctional rhythm alone is not a success endpoint (R2).'
    }
  },
  'avnrt-atypical': {
    tr: { name: 'Atipik AVNRT', endpoint: 'Retrograd yavaş yol iletiminin kaybı ve antegrad AV iletimin kayıtla gösterilmesi; yeniden indüklenememe (R1, R2). Tedavi klipleri fast-slow formu izler; posterior çıkışlı slow-fast formda retrograd kol hızlı yoldur, ölçüt tipik AVNRT\'deki gibi indüklenememedir.' },
    en: { name: 'Atypical AVNRT', endpoint: 'Loss of retrograde slow pathway conduction with antegrade AV conduction shown on a recording; noninducibility (R1, R2). The treatment clips follow the fast-slow form; in slow-fast AVNRT with posterior exit the retrograde limb is the fast pathway and the endpoint is noninducibility, as in typical AVNRT.' }
  },
  'ap-left-lateral': {
    tr: { name: 'Sol lateral concealed AP', endpoint: 'AP üzerinden retrograd iletimin kaybı; kalan konsantrik nodal VA iletimi başarısız ablasyon değildir (R4).' },
    en: { name: 'Left lateral concealed pathway', endpoint: 'Loss of retrograde conduction over the pathway; remaining concentric nodal VA conduction is not a failed ablation (R4).' }
  },
  'ap-inf-paraseptal': {
    tr: { name: 'Inferior paraseptal concealed AP', endpoint: 'AP iletiminin kaybı. CS ağzı, Koch yavaş yol hedefi ve AP aynı yapı değildir; venöz/koroner komşuluk ayrı risk katmanıdır (R6, R7).' },
    en: { name: 'Inferior paraseptal concealed pathway', endpoint: 'Loss of pathway conduction. The CS ostium, the Koch slow pathway target and the pathway are not the same structure; venous and coronary neighborhood is a separate risk layer (R6, R7).' }
  },
  pjrt: {
    tr: { name: 'PJRT (decremental retrograd AP)', endpoint: 'Decremental retrograd yol iletiminin kaybı; uzun RP ayırıcı tanısı (atipik AVNRT, AT) manevralarla yapılır (R4).' },
    en: { name: 'PJRT (decremental retrograde pathway)', endpoint: 'Loss of the decremental retrograde pathway; the long RP differential (atypical AVNRT, AT) rests on maneuvers (R4).' }
  },
  'focal-at': {
    tr: { name: 'Fokal atriyal taşikardi (krista)', endpoint: 'Odak aktivitesinin kaybı. Tanı ve manevra ayrımı krista odağı üzerinden yapılır; tedavi şeridi el kitabının sol atriyal AT örneğidir (8.4B): distal CS referansına göre aktivasyon haritalaması ve RF\'de önce hızlanma, sonra sonlanma (R9, R10).' },
    en: { name: 'Focal atrial tachycardia (cristal)', endpoint: 'Loss of the focus. The diagnostic and maneuver contrast uses the cristal focus; the treatment strip is the handbook\'s left atrial AT example (8.4B): activation mapping against the distal CS reference and, on RF, acceleration then termination (R9, R10).' }
  },
  'ap-parahisian': {
    tr: { name: 'Superior paraseptal (para-Hisian) concealed AP', endpoint: 'AP retrograd iletiminin kaybı ile normal ileti sisteminin ayrı değerlendirilmesi: işlem sonrası AH/HV korunmuştur. İleti sistemine komşuluk AV blok riski taşır; RF/kriyo seçimi burada kavramsaldır (R5).' },
    en: { name: 'Superior paraseptal (para-Hisian) concealed pathway', endpoint: 'Loss of retrograde pathway conduction assessed separately from the normal conduction system: AH/HV are preserved after the procedure. The conduction system neighbourhood carries AV block risk; RF versus cryo is conceptual here (R5).' }
  },
  'flutter-cti': {
    tr: { name: 'Tipik (saat yönü tersi) CTI bağımlı flutter', endpoint: 'Çift yönlü CTI bloğu: proksimal CS pacing\'inde lateral duvar yukarıdan aşağı aktive olur ve Halo 1-2\'ye ulaşma süresi uzar; düşük lateral RA pacing\'inde CS ağzı geç aktive olur; hat üzerinde geniş ayrık çift potansiyel. Flutterin sonlanması tek başına sonlanım değildir. Tai 2002 (32 hasta) çift potansiyel aralığı ≥ 100 ms ve istmus geçiş süresinde ≥ %50 artışı kullandı; küçük bir çalışmadır, otomatik eşik olarak kullanılmaz (R15).' },
    en: { name: 'Typical (counterclockwise) CTI-dependent flutter', endpoint: 'Bidirectional CTI block: with proximal CS pacing the lateral wall activates from the top down and the time to Halo 1-2 lengthens; with low lateral RA pacing the CS ostium activates late; widely split double potentials along the line. Termination of the flutter alone is not an endpoint. Tai 2002 (32 patients) used a double potential interval of 100 ms or more and a transisthmus time increase of 50% or more; it is a small study and not an automatic threshold (R15).' }
  },
  'ap-left-manifest': {
    tr: { name: 'Manifest sol lateral AP (WPW paterni)', endpoint: 'Mevcut AP iletim yönlerinin ortadan kalkması. Yalnız delta kaybı retrograd iletimi değerlendirmez; ayrı retrograd test gerekir (R3).' },
    en: { name: 'Manifest left lateral pathway (WPW pattern)', endpoint: 'Loss of the pathway\'s existing conduction directions. Delta loss alone does not assess retrograde conduction; a separate retrograde test is needed (R3).' }
  }
,
  'at-parahisian': {
    tr: { name: 'Para-Hisian fokal AT', endpoint: 'AT odağının kaybı. En erken A His bölgesindedir; sağ taraftan RF AV blok riski taşır ve nonkoroner kusp haritalaması alternatif penceredir. Bu katalog ablasyon reçetesi vermez; harita klibi karşılaştırma içindir (R18, R19, R20).' },
    en: { name: 'Para-Hisian focal AT', endpoint: 'Loss of the focus. The earliest A sits in the His region; right-sided RF carries AV block risk and noncoronary cusp mapping is the alternative window. This catalog gives no ablation prescription; the mapping clip is a comparison (R18, R19, R20).' }
  },
  'fascicular-vt': {
    tr: { name: 'Sol posterior fasiküler VT (verapamil duyarlı)', endpoint: 'VT\'nin yeniden indüklenememesi. Hedef P1/P2 potansiyel dizisiyle bulunur; sinüste antegrad Purkinje potansiyeli korunur ve HV değişmez. Sonlanım ölçütleri uzman incelemesi bekler (R21, R25).' },
    en: { name: 'Left posterior fascicular VT (verapamil sensitive)', endpoint: 'Noninducibility of the VT. The target is found with the P1/P2 potential sequence; the antegrade Purkinje potential and the HV are preserved in sinus. The endpoint criteria await expert review (R21, R25).' }
  },
  'bbr-vt': {
    tr: { name: 'Dal bloğu reentrisi (BBR) VT', endpoint: 'Sağ dal ablasyonuyla devrenin kesilmesi: sinüste RB potansiyeli kaybolur, QRS RBBB tipine döner ve HV uzar. Tuzak: ardından interfasiküler reentri gelişebilir; kalıcı pacing gereksinimi ayrı risktir (R26, R28).' },
    en: { name: 'Bundle branch reentry (BBR) VT', endpoint: 'Interruption of the circuit by right bundle ablation: the sinus RB potential disappears, the QRS turns RBBB and the HV lengthens. Pitfall: interfascicular reentry can follow; permanent pacing need is a separate risk (R26, R28).' }
  }
  ,'af-pvi': {
    tr: { name: 'AF: pulmoner ven izolasyonu', endpoint: 'Her venin giriş bloğu: Lasso kanalında ven potansiyellerinin kaybı (R30, R31). Bu egzersizde dört halkanın tamamlanması sinüse döner; klinikte AF sonlanımı garanti değildir ve geç rekonneksiyon nüksün başlıca nedenidir (R30).' },
    en: { name: 'AF: pulmonary vein isolation', endpoint: 'Entrance block of each vein: loss of the vein potentials on the Lasso channel (R30, R31). In this exercise completing all four rings returns sinus; clinically AF termination is not guaranteed and late reconnection is the main cause of recurrence (R30).' }
  },
  ...DX_CASE_TEXT
});

const JUMP_ECHO_EVIDENCE = {
  tr: 'Aynı 600 ms sürüşte S1–S2 350 ms iken AH 100 ms; S1–S2 340 ms iken AH 180 ms. S2 yalnız 10 ms erkene alınırken AH 80 ms artar: AH jump (sıçrama), çift AV nodal fizyoloji lehine. Uzun AH ile yavaş yoldan antegrad iletimden sonra hızlı yoldan retrograd dönüşle uyumlu tek atriyal echo görülür; His bölgesinde V–A 30 ms. Echo sonrası yeni H/V veya sürekli taşikardi yoktur. AH sıçraması tek başına klinik AVNRT kanıtı değildir; tek echo da AVNRT tanısını kesinleştirmez (R9, R10).',
  en: 'With the same 600 ms drive, AH is 100 ms at S1–S2 350 ms and 180 ms at S1–S2 340 ms. Advancing S2 by only 10 ms increases AH by 80 ms: an AH jump, supporting dual AV nodal physiology. After long-AH antegrade conduction over the slow pathway, one atrial echo returns, consistent with retrograde conduction over the fast pathway; His-region V–A is 30 ms. No new H/V or sustained tachycardia follows the echo. An AH jump alone is not proof of clinical AVNRT; a single echo also does not establish AVNRT (R9, R10).'
};
const JUMP_ECHO_TEXT = Object.freeze(Object.fromEntries(['tr', 'en'].map((lang) => [lang, {
  title: lang === 'tr' ? 'AH jump ve tek AV nodal echo' : 'AH jump and single AV nodal echo',
  neutral: `${lang === 'tr' ? 'İki kısaltılmış 600 ms sürüş dizisi sonrası S2: 350 ve 340 ms. A2–H2 sürelerini ve son V sonrası uyarısız A’yı inceleyin.' : 'S2 follows two abbreviated 600 ms drive trains at 350 and 340 ms. Inspect both A2–H2 intervals and the unstimulated A after the final V.'}`,
  evidence: JUMP_ECHO_EVIDENCE[lang],
  text: `${JUMP_ECHO_EVIDENCE[lang]}`
}])));

export const EP_CLIP_TEXT = Object.freeze({
  'avnrt-typ-svt': {
    tr: {
      title: 'Dar QRS taşikardi, kısa septal VA',
      neutral: `TCL 360 ms. A ve V ilişkisini, en erken A kanalını ve VA süresini kendiniz ölçün; His kanalında AH ve HA'yı da okuyun.`,
      evidence: 'Retrograd A konsantriktir (en erken His/proksimal CS) ve septal VA çok kısadır (30 ms). His kanalında AH uzun (285 ms), HA çok kısa (75 ms): yavaş yoldan iniş, hızlı yoldan dönüş. Bu örüntü tipik slow-fast AVNRT\'yi destekler: en erken A anterior septumda (His kateteri), hastaların yaklaşık %90\'ındaki klasik form (el kitabı 4.5A). Septal AP dışlamak için His-refrakter PVC gerekir. Tek kayıt kesin tanı vermez.'
    },
    en: {
      title: 'Narrow QRS tachycardia, short septal VA',
      neutral: `TCL 360 ms. Measure the A-V relation, the earliest A channel and the VA time yourself; read the AH and HA on the His channel too.`,
      evidence: 'Retrograde A is concentric (earliest on His / proximal CS) with a very short septal VA (30 ms). On the His channel the AH is long (285 ms) and the HA very short (75 ms): down the slow pathway, back up the fast one. The pattern supports typical slow-fast AVNRT with the earliest A in the anterior septum (His catheter), the classical form seen in about 90 % of patients (Handbook 4.5A). A His-refractory PVC is needed against a septal pathway. One recording never proves the diagnosis.'
    }
  },
  'avnrt-typ-hispvc': {
    tr: { title: 'His-refrakter PVC: yanıt yok', text: `His refrakterken verilen PVC atriyal zamanlamayı değiştirmiyor (A-A = TCL = 360 ms). Negatif yanıt AP'yi dışlamaz; septal AP olasılığı düşer ama sıfırlanmaz.` },
    en: { title: 'His-refractory PVC: no response', text: `The PVC delivered while the His is refractory leaves atrial timing unchanged (A-A = TCL = 360 ms). A negative response does not exclude a pathway; it lowers, not removes, the septal AP likelihood.` }
  },
  'avnrt-typ-vop': {
    tr: { title: 'Ventriküler overdrive: V-A-V, PPI', text: `RV'den 320 ms ile entrainment sonrası yanıt V-A-V. PPI 510 ms, TCL 360 ms: PPI-TCL 150 ms. Eşikler septal AP-ORT karşılaştırmasından gelir (R12); burada AVNRT lehine yorumlanır, kesin kural değildir.` },
    en: { title: 'Ventricular overdrive: V-A-V, PPI', text: `After entrainment at 320 ms from the RV the response is V-A-V. PPI 510 ms, TCL 360 ms: PPI-TCL 150 ms. The thresholds come from the septal AP-ORT comparison (R12); here they favor AVNRT, they are not a strict rule.` }
  },
  'avnrt-typ-vop-noncapture': {
    tr: { title: 'Overdrive: yakalama yok', text: `Uyarılar ventrikülü yakalamıyor; taşikardi kendi TCL'siyle sürüyor. Entrainment yok: PPI ve SA-VA hesaplanmaz, manevra yorumlanamaz.` },
    en: { title: 'Overdrive: no capture', text: `The stimuli fail to capture the ventricle; the tachycardia continues at its own TCL. No entrainment: PPI and SA-VA are not computed and the maneuver is uninterpretable.` }
  },
  sinus: {
    tr: { title: 'Sinüs ritmi: AH ve HV', text: `Sinüs ritminde aktivasyon önce HRA'da görülür, sonra His kanallarına ve CS'de proksimalden distale yayılır. His d kanalında A, keskin H ve V: AH yaklaşık 80 ms, HV yaklaşık 45 ms. Değerler öğretim amaçlı yaklaşık değerlerdir.` },
    en: { title: 'Sinus rhythm: AH and HV', text: `In sinus rhythm activation appears first on HRA, then on the His channels and along the CS from proximal to distal. His d shows A, a sharp H and V: AH about 80 ms, HV about 45 ms. The numbers are teaching approximations.` }
  },
  'slow-target': {
    tr: { title: 'Yavaş yol hedefi (ABL d)', text: `Ablasyon kateteri Koch üçgeninin alt kısmında, CS ağzı ile triküspit halka arasındadır. ABL d kanalında küçük, bazen iki bileşenli (fragmante) A ve büyük V vardır; His potansiyeli görülmez. Hedef seçimi anatomi ile elektrogramın birlikte değerlendirilmesine dayanır; sabit bir A:V oranı karar kuralı değildir.` },
    en: { title: 'Slow pathway target (ABL d)', text: `The ablation catheter sits in the inferior Koch triangle between the CS ostium and the tricuspid annulus. ABL d shows a small, sometimes two-component (fragmented) A and a large V, with no His potential. Target choice relies on anatomy plus the electrogram together; a fixed A:V ratio is not a decision rule.` }
  },
  'junctional-rf': {
    tr: { title: 'RF sırasında junctional ritim', text: `Yavaş yol bölgesine RF uygulanırken junctional atımlar görülebilir: H'yi V izler, V'den kısa süre sonra retrograd A gelir (VA yaklaşık 70 ms, konsantrik). Junctional ritim tek başına başarı göstergesi değildir; temel sonlanım, AV iletim korunarak AVNRT'nin indüklenememesidir (R2).` },
    en: { title: 'Junctional rhythm during RF', text: `Junctional beats may appear while RF is delivered at the slow pathway: V follows H, and a retrograde A follows V (VA about 70 ms, concentric). Junctional rhythm alone does not establish success; the key endpoint is noninducibility of AVNRT with preserved AV conduction (R2).` }
  },
  'junctional-va-block': {
    tr: { title: 'Junctional ritim sırasında yeni VA blok (uyarı)', text: `Junctional ritim sırasında (siklus yaklaşık 470 ms) ikinci atımda V'den sonra retrograd A gelmiyor. Tipik slow-fast AVNRT'de önceden mevcut VA iletiminin RF sırasında yeni kaybı enerjiyi durdurma uyarısıdır; kesin AV blok kanıtı değildir. Atipik AVNRT'de aynı görünüm retrograd yavaş yolun kaybıyla da oluşabilir (R1). Siklus süresi ayrı, bağlamlı bir özelliktir; tek başına otomatik tehlike sınırı değildir. Antegrad AV iletim ayrıca gösterilmelidir: son atım sinüs atımıdır ve AH/HV korunmuştur. "VA blok güvenlidir" genellemesi de yapılmaz.` },
    en: { title: 'New VA block during junctional rhythm (warning)', text: `During junctional rhythm (cycle about 470 ms) the second beat has V with no retrograde A. In typical slow-fast AVNRT, new loss of previously present VA conduction during RF is a warning to stop energy delivery; it is not proof of AV block. In atypical AVNRT the same picture can come from loss of the retrograde slow pathway (R1). The cycle length is a separate, contextual feature, not an automatic danger threshold by itself. Antegrade AV conduction must be shown separately: the last beat is a sinus beat with preserved AH/HV. The reverse claim "VA block is safe" is not made either.` }
  },
  'avnrt-atyp-svt': {
    tr: {
      title: 'Uzun RP taşikardi, proksimal CS erken A',
      neutral: `TCL 380 ms, RP uzun. En erken A kanalını, VA süresini ve His kanalında AH ile HA'yı ölçün; bu görünümün kaç mekanizması olabilir?`,
      evidence: 'En erken retrograd A CS 9-10 komşuluğundadır ve VA uzundur (185 ms). His kanalında AH kısa (120 ms), HA uzun (260 ms): antegrad hızlı, retrograd yavaş yol. Atipik fast-slow AVNRT ile uyumludur (el kitabı 4.5C); ama inferior paraseptal AP ve PJRT benzer dizilim verebilir. Ayrım zaman dizisiyle değil manevrayla yapılır (CS ağzı karşılaştırması).'
    },
    en: {
      title: 'Long RP tachycardia, early proximal CS A',
      neutral: `TCL 380 ms, long RP. Measure the earliest A channel, the VA time and the AH and HA on the His channel; how many mechanisms could look like this?`,
      evidence: 'Earliest retrograde A sits near CS 9-10 with a long VA (185 ms). On the His channel the AH is short (120 ms) and the HA long (260 ms): antegrade over the fast pathway, retrograde over the slow one. Compatible with atypical fast-slow AVNRT (Handbook 4.5C); an inferior paraseptal pathway and PJRT can give a similar sequence. Maneuvers, not the time series, separate them (CS ostium comparison).'
    }
  },
  'avnrt-atyp-post': {
    tr: {
      title: 'Dar QRS taşikardi, çok kısa VA, proksimal CS erken A',
      neutral: `TCL 370 ms. En erken A kanalını ve VA süresini ölçün; His kanalında AH ile HA'yı karşılaştırın. En erken A'nın yeri tek başına RP'yi söyler mi?`,
      evidence: 'En erken retrograd A proksimal CS\'dedir (CS 9-10, His A\'sından 10 ms önce), ama VA çok kısadır (30 ms). His kanalında AH uzun (285 ms), HA kısa (85 ms): yavaş yoldan iniş, hızlı yoldan dönüş. Bu, atriyumun posterior septumdan aktive olduğu slow-fast AVNRT\'dir (el kitabı 4.5B). En erken A yeri fast-slow AVNRT ve PJRT ile aynı olabilir; kısa VA ve AH > HA onu bu uzun RP mekanizmalarından ayırır. El kitabı yalnız anterior çıkışlı klasik formu (yaklaşık %90) tipik, diğer tüm formları atipik sayar; iki slow-fast forma birlikte "common AVNRT" denmesini karıştırıcı bulur. Septal AP için yine manevra gerekir; tek kayıt kesin tanı vermez.'
    },
    en: {
      title: 'Narrow QRS tachycardia, very short VA, early proximal CS A',
      neutral: `TCL 370 ms. Measure the earliest A channel and the VA time; compare the AH and HA on the His channel. Does the earliest A site alone tell the RP?`,
      evidence: 'The earliest retrograde A is on the proximal CS (CS 9-10, 10 ms before the His A), yet the VA is very short (30 ms). On the His channel the AH is long (285 ms) and the HA short (85 ms): down the slow pathway, back up the fast one. This is slow-fast AVNRT activating the atria through the posterior septum (Handbook 4.5B). Fast-slow AVNRT and PJRT can share the earliest A site; the short VA and AH > HA separate it from these long RP mechanisms. The handbook calls only the classical anterior-exit form (about 90 %) typical and every other form atypical, and finds the label "common AVNRT" for both slow-fast forms confusing. A septal pathway still needs a maneuver; one recording never proves the diagnosis.'
    }
  },
  'avnrt-atyp-slowslow': {
    tr: {
      title: 'Dar QRS taşikardi, orta VA, proksimal CS erken A',
      neutral: `TCL 350 ms. His kanalında AH ve HA'yı ölçün: hangisi uzun, hangisi kısa? Yalnız VA ile sınıflamak yeter mi?`,
      evidence: 'His kanalında AH (220 ms) ve HA (130 ms) ikisi de uzundur: devrenin iki kolu da yavaş iletir. Bu, atipik slow-slow AVNRT\'dir (el kitabı 4.5D). Slow-fast formlarda AH uzun ve HA çok kısa, fast-slow formda AH kısa ve HA uzundur; VA (burada 70 ms) bu formları tek başına ayırmaz, sınıflama AH ve HA ile yapılır. İki yavaş kolun birbirinden ve hızlı yoldan anatomik olarak ayrı olup olmadığı belirsizdir. El kitabı bu formun çıkış yerini vermez; buradaki CS 9-10 erken A bir öğretim örneğidir. El kitabının örnek kaydında His potansiyeli net değildir, yeri çıkarımla belirlenmiştir: AH ve HA okumak için His\'in görülmesi gerekir. AT ve septal AP ayırımı manevrayla yapılır.'
    },
    en: {
      title: 'Narrow QRS tachycardia, intermediate VA, early proximal CS A',
      neutral: `TCL 350 ms. Measure the AH and HA on the His channel: which is long, which short? Is the VA alone enough to classify it?`,
      evidence: 'On the His channel both the AH (220 ms) and the HA (130 ms) are long: both limbs of the circuit conduct slowly. This is atypical slow-slow AVNRT (Handbook 4.5D). Slow-fast forms have a long AH and a very short HA, the fast-slow form a short AH and a long HA; the VA (here 70 ms) does not separate these forms by itself, the AH and HA do. Whether the two slow limbs are anatomically distinct from each other and from the fast pathway is not clear. The handbook gives no exit site for this form; the early CS 9-10 A here is a teaching example. In the handbook tracing the His recording is not clear and its position is inferred: reading the AH and HA needs a visible His. AT and a septal pathway are separated with maneuvers.'
    }
  },
  'avnrt-atyp-vablock': {
    tr: { title: 'Junctional VA blok', text: `Atipik AVNRT ablasyonunda junctional ritim sırasında retrograd A kayboluyor. Burada bu, retrograd yavaş yolun ortadan kalkmasıyla uyumludur ve tipik AVNRT'deki uyarıyla aynı anlamı taşımaz (R1). Antegrad AV iletim son sinüs atımında AH/HV ile ayrıca gösterilmiştir.` },
    en: { title: 'Junctional VA block', text: `During slow pathway ablation of atypical AVNRT the retrograde A disappears in junctional rhythm. Here that fits loss of the retrograde slow pathway and does not carry the same meaning as the warning in typical AVNRT (R1). Antegrade AV conduction is shown separately on the final sinus beat with its AH/HV.` }
  },
  'ap-ll-svt': {
    tr: {
      title: 'Dar QRS taşikardi, eksantrik A',
      neutral: `TCL 360 ms. CS dizilimini proksimalden distale izleyin: en erken A nerede? ABL kateteri mitral anulustadır.`,
      evidence: 'Retrograd A eksantriktir: en erken distal CS (55 ms) ve anulustaki ABL lokal A daha da erken (45 ms). Sol serbest duvar yolu üzerinden ortodromik AVRT\'yi destekler. Distal CS\'de erken A tek başına kesin hedef veya AP katılımı değildir; katılım His-refrakter PVC ile sınanır.'
    },
    en: {
      title: 'Narrow QRS tachycardia, eccentric A',
      neutral: `TCL 360 ms. Follow the CS sequence from proximal to distal: where is the earliest A? The ABL catheter sits on the mitral annulus.`,
      evidence: 'Retrograde A is eccentric: earliest on distal CS (55 ms), with the annular ABL local A earlier still (45 ms). It supports orthodromic AVRT over a left free wall pathway. An early distal CS A alone is neither the definite target nor proof of participation; participation is tested with a His-refractory PVC.'
    }
  },
  'ap-ll-hispvc': {
    tr: { title: 'His-refrakter PVC: eksantrik A ilerliyor', text: `His refrakterken verilen PVC bütün atriyal kanallarda A'yı 25 ms ilerletiyor (A-A 335 < TCL 360) ve sonraki siklus da ilerliyor. Retrograd AP katılımı için güçlü kanıt. A ilerleyip sonraki siklus değişmeseydi bystander bağlantı düşünülürdü.` },
    en: { title: 'His-refractory PVC: eccentric A advances', text: `The PVC delivered while the His is refractory advances the A on every atrial channel by 25 ms (A-A 335 < TCL 360) and the following cycle advances with it. Strong evidence of retrograde pathway participation. Had the A advanced without changing the next cycle, a bystander connection would be considered.` }
  },
  'ap-ll-post-retro': {
    tr: { title: 'Ablasyon sonrası retrograd test', text: `RV pacing ile retrograd aktivasyon artık konsantrik ve geç (S-A 140 ms, en erken His komşuluğu): AP üzerinden retrograd iletim kaybolmuş. Kalan nodal VA iletimi normal bir bulgudur; başarısız AP ablasyonu diye etiketlenmez.` },
    en: { title: 'Post-ablation retrograde test', text: `With RV pacing the retrograde activation is now concentric and late (S-A 140 ms, earliest near the His): retrograde conduction over the pathway is gone. Remaining nodal VA conduction is a normal finding, not a failed pathway ablation.` }
  },
  'ap-ips-svt': {
    tr: {
      title: 'Uzun VA taşikardi, CS ağzında erken A',
      neutral: `TCL 380 ms. ABL kateteri CS ağzı komşuluğundadır. En erken A'yı bulun ve atipik AVNRT kaydıyla karşılaştırın.`,
      evidence: 'En erken A CS ağzı komşuluğundaki ABL\'dedir (45 ms), proksimal CS onu izler. Inferior paraseptal concealed AP ile uyumludur; atipik AVNRT çok benzer dizilim verir. Zaman dizisiyle tanı seçilmez: His-refrakter PVC katılımı gösterir. CS ağzı, Koch yavaş yol hedefi ve AP aynı yapı değildir.'
    },
    en: {
      title: 'Long VA tachycardia, early A at the CS ostium',
      neutral: `TCL 380 ms. The ABL catheter sits next to the CS ostium. Find the earliest A and compare with the atypical AVNRT recording.`,
      evidence: 'Earliest A is on the ABL next to the CS ostium (45 ms), with proximal CS just behind. It fits an inferior paraseptal concealed pathway; atypical AVNRT gives a very similar sequence. The time series does not pick the diagnosis: the His-refractory PVC shows participation. The CS ostium, the Koch slow pathway target and the pathway are not the same structure.'
    }
  },
  'ap-ips-hispvc': {
    tr: { title: 'His-refrakter PVC: septal A ilerliyor', text: `PVC, A'yı 20 ms ilerletiyor (A-A 360 < TCL 380) ve sonraki siklusu da çekiyor: septal görünümlü taşikardide AP katılımı. Bu ayrım atipik AVNRT karşılaştırmasının çözüm adımıdır.` },
    en: { title: 'His-refractory PVC: septal A advances', text: `The PVC advances the A by 20 ms (A-A 360 < TCL 380) and pulls the next cycle with it: pathway participation in a septal-looking tachycardia. This is the resolving step of the atypical AVNRT comparison.` }
  },
  'pjrt-svt': {
    tr: {
      title: 'Kesintisiz uzun RP taşikardi',
      neutral: `TCL 420 ms, RP uzun, en erken A proksimal CS komşuluğunda. Atipik AVNRT kaydıyla yan yana değerlendirin.`,
      evidence: 'Uzun RP ve konsantrik-posteroseptal erken A: PJRT ile uyumludur ama atipik AVNRT ve fokal AT ile çakışır. Geç ve konsantrik A nodal mekanizma için tek başına yeterli değildir (R4); ayrım decremental retrograd iletimin gösterilmesiyle yapılır.'
    },
    en: {
      title: 'Incessant long RP tachycardia',
      neutral: `TCL 420 ms, long RP, earliest A near the proximal CS. Read it side by side with the atypical AVNRT recording.`,
      evidence: 'Long RP with a concentric posteroseptal early A: fits PJRT but overlaps atypical AVNRT and focal AT. A late concentric A alone is not enough for a nodal mechanism (R4); the separation comes from showing decremental retrograde conduction.'
    }
  },
  'pjrt-vpace': {
    tr: { title: 'İki hızda V pacing: decremental retrograd', text: `500 ms pacing'de S-A 160 ms; 380 ms'de S-A 210 ms'ye uzuyor: retrograd iletim decremental. "Bütün AP'ler nondecremental" kuralına karşı örnek (R4). Her iki hızda da yakalama doğrulanmıştır.` },
    en: { title: 'V pacing at two rates: decremental retrograde', text: `At 500 ms pacing the S-A is 160 ms; at 380 ms it lengthens to 210 ms: retrograde conduction is decremental. The counterexample to "all pathways are nondecremental" (R4). Capture is confirmed at both rates.` }
  },
  'avnrt-ah-jump': {
    tr: {
      title: 'AH jump: iki S2 karşılaştırması',
      neutral: `İki kısaltılmış 600 ms sürüş dizisi sonrası S2: 350 ve 340 ms. Her S2’nin A2–H2 süresini ölçüp farkı hesaplayın.`,
      evidence: 'S1–S2 350→340 ms kısalırken AH 100→180 ms uzar: 10 ms kısalmaya 80 ms artış. 10 ms erkenlik artışında AH’nin ≥50 ms uzaması AH jump (sıçrama) ölçütüdür; çift AV nodal fizyolojiyi destekler. Bu kayıtta echo ve sürekli taşikardi yoktur. Jump tek başına AVNRT tanısı koydurmaz; AVNRT’de jump her zaman gösterilemeyebilir (R9, R10).'
    },
    en: {
      title: 'AH jump: two S2 trials',
      neutral: `S2 follows two abbreviated 600 ms drive trains at 350 and 340 ms. Measure each A2–H2 interval and calculate the difference.`,
      evidence: 'As S1–S2 shortens from 350 to 340 ms, AH increases from 100 to 180 ms: an 80 ms increase for a 10 ms decrement. An AH increase of ≥50 ms with a 10 ms decrement defines an AH jump and supports dual AV nodal physiology. This recording has no echo or sustained tachycardia. A jump alone does not establish AVNRT; a jump may not be demonstrable in every AVNRT case (R9, R10).'
    }
  },
  'avnrt-jump-echo': JUMP_ECHO_TEXT,
  'ap-lm-avrt': {
    tr: {
      title: 'Aynı yol ile ortodromik AVRT',
      neutral: `Dar QRS taşikardi, TCL 340 ms. QRS'i sinüs kaydıyla karşılaştırın; CS dizilimini ve HV'yi ölçün.`,
      evidence: 'QRS dar ve delta yok: antegrad kol AV düğüm/His-Purkinje (HV 45 ms). Retrograd A eksantrik, en erken distal CS: retrograd kol sol lateral AP. Ortodromik AVRT ile uyumludur; sinüsteki WPW paterni taşikardinin zeminidir, kendisi değildir (R3).'
    },
    en: {
      title: 'Orthodromic AVRT over the same pathway',
      neutral: `Narrow QRS tachycardia, TCL 340 ms. Compare the QRS with the sinus recording; measure the CS sequence and the HV.`,
      evidence: 'The QRS is narrow with no delta: the antegrade limb is the AV node / His-Purkinje (HV 45 ms). Retrograde A is eccentric, earliest on distal CS: the retrograde limb is the left lateral pathway. Consistent with orthodromic AVRT; the sinus WPW pattern is the substrate, not the tachycardia itself (R3).'
    }
  },
  'af-preexcited': {
    tr: {
      title: 'Preeksitasyonlu AF (acil durum olgusu)',
      neutral: `Düzensiz taşikardi; QRS genişliği atımdan atıma değişiyor. RR aralıklarını ve en kısa RR'yi ölçün. Düzenli dar QRS taşikardi algoritması bu kayda uygulanmaz.`,
      evidence: 'Düzensiz düzensiz ritim, değişken preeksitasyon ve bir dar (füzyon) atım: preeksitasyonlu AF. AV düğümü bloke eden ilaçlar ve intravenöz amiodaron burada zarar verebilir; hemodinamik durum ve kardiyoversiyon birlikte değerlendirilir, bu model doz veya otomatik tedavi önerisi vermez (R3). En kısa preeksite RR (SPERRI) burada 220 ms; ESC metni SPERRI ve AP ERP için ≤ 250 ms özelliklerini ölçüm ve provokasyon koşullarıyla birlikte kullanır, tek eşik otomatik hükme çevrilmez (R14).'
    },
    en: {
      title: 'Preexcited AF (emergency case)',
      neutral: `Irregular tachycardia; the QRS width changes beat to beat. Measure the RR intervals and the shortest RR. The regular narrow QRS algorithm does not apply to this recording.`,
      evidence: 'Irregularly irregular rhythm, varying preexcitation and one narrow (fusion) beat: preexcited AF. AV node blocking drugs and intravenous amiodarone can harm here; hemodynamics and cardioversion are weighed together, and this model gives no dose or automatic treatment advice (R3). The shortest preexcited RR (SPERRI) is 220 ms here; the ESC text uses SPERRI and AP ERP features of 250 ms or less together with their measurement and provocation conditions, and a single threshold is never an automatic verdict (R14).'
    }
  },
  'avnrt-typ-parahis': {
    tr: { title: 'Para-Hisian pacing: nodal yanıt', text: `İlk uyarı His ve RV'yi birlikte yakalıyor (S-A 100 ms, uyarı-RV apeks 40 ms); ikincisinde His capture kayboluyor, QRS genişliyor, uyarı-RV apeks 85 ms'ye ve S-A 160 ms'ye uzuyor (60 ms, en az 50 ms ölçütünü karşılar) ve retrograd dizi değişmiyor: nodal yanıt desteklenir. "Nodal yanıt = AP yok" kuralı kullanılmaz; uzak veya yavaş retrograd yol maskelenebilir (R4). Her iki atımda ventrikül yakalaması doğrulanmıştır.` },
    en: { title: 'Para-Hisian pacing: nodal response', text: `The first stimulus captures His and RV together (S-A 100 ms, stimulus to RV apex 40 ms); on the second His capture is lost, the QRS widens, the stimulus to RV apex lengthens to 85 ms and the S-A to 160 ms (60 ms, meeting the 50 ms or more criterion) and the retrograde sequence is unchanged: a nodal response is supported. The rule "nodal response = no pathway" is not used; a far or slowly conducting pathway can be masked (R4). Ventricular capture is confirmed on both beats.` }
  },
  'ap-ips-parahis': {
    tr: { title: 'Para-Hisian pacing: extranodal yanıt, S-A 95 ms', text: `His capture kaybolduğunda S-A değişmiyor (95 ms) ve dizi korunuyor: retrograd iletim His-Purkinje'den bağımsız, septal aksesuar yol üzerinden. Doğrudan atriyal capture dışlanmıştır; S-A ölçümü stimulustan atriyal olaya yapılır (R4).` },
    en: { title: 'Para-Hisian pacing: extranodal response, S-A 95 ms', text: `When His capture is lost the S-A does not change (95 ms) and the sequence is preserved: retrograde conduction is independent of the His-Purkinje system, over the septal accessory pathway. Direct atrial capture is excluded; the S-A is measured from the stimulus to the atrial event (R4).` }
  },
  'ap-lm-antidromic': {
    tr: {
      title: 'Antidromik AVRT (geniş QRS)',
      neutral: `Geniş QRS taşikardi, TCL 320 ms. QRS morfolojisini sinüs kaydıyla karşılaştırın; retrograd A dizisini ölçün. VT ayırıcı tanıda durur.`,
      evidence: 'QRS tam preeksite ve sinüsteki delta ile aynı yöndedir: antegrad kol aksesuar yol. Ventrikül aktivasyonu mitral girişte başlar (ABL, ardından CS distalden proksimale). His retrograd aktive olur: H, QRS başlangıcından sonra gelir (HV negatif), ardından A (HA 108 ms). Retrograd A konsantrik (en erken His komşuluğu): retrograd kol AV düğüm. Antidromik AVRT ile uyumludur; VT ile ayrım tek kayıtla yapılmaz, katılım manevraları gerekir (R3).'
    },
    en: {
      title: 'Antidromic AVRT (wide QRS)',
      neutral: `Wide QRS tachycardia, TCL 320 ms. Compare the QRS morphology with the sinus recording; measure the retrograde A sequence. VT stays in the differential.`,
      evidence: 'The QRS is fully preexcited, in the same direction as the sinus delta: the antegrade limb is the accessory pathway. Ventricular activation starts at the mitral insertion (ABL, then CS distal to proximal). The His is activated retrogradely: H follows the QRS onset (negative HV), then the A (HA 108 ms). Retrograde A is concentric (earliest near the His): the retrograde limb is the AV node. Consistent with antidromic AVRT; VT is not separated on one recording, participation maneuvers are needed (R3).'
    }
  },
  'at-svt': {
    tr: {
      title: 'Fokal atriyal taşikardi (krista)',
      neutral: `Uzun RP taşikardi, TCL 400 ms. En erken A hangi kanalda? CS ağzı karşılaştırma setindeki kayıtlarla yan yana değerlendirin.`,
      evidence: 'En erken A HRA\'dadır (krista bölgesi) ve uzun RP verir: fokal AT ile uyumludur. Geç ve konsantrik A nodal mekanizma kanıtı olmadığı gibi, erken HRA da tek başına odak kanıtı değildir; VOP sonrası A-A-V yanıtı ayrımı destekler (R9, R10).'
    },
    en: {
      title: 'Focal atrial tachycardia (cristal)',
      neutral: `Long RP tachycardia, TCL 400 ms. Which channel has the earliest A? Read it next to the CS ostium comparison recordings.`,
      evidence: 'The earliest A is on HRA (the crista region) with a long RP: consistent with focal AT. Just as a late concentric A does not prove a nodal mechanism, an early HRA alone does not prove a focus; the A-A-V response after overdrive supports the separation (R9, R10).'
    }
  },
  'at-vop': {
    tr: { title: 'Ventriküler overdrive: A-A-V yanıtı', text: `Pacing kesildikten sonra dizi A-A-V: son paced atımın retrograd A'sını, V gelmeden odağın kendi A'sı izliyor. Fokal AT lehinedir; AVNRT/AVRT tipik olarak V-A-V verir. Pseudo-A-A-V tuzağı karttadır; yanıt ancak yakalama ve entrainment doğrulanmışsa yorumlanır (R9, R10).` },
    en: { title: 'Ventricular overdrive: A-A-V response', text: `After pacing stops the sequence is A-A-V: the focus fires its own A after the last paced beat's retrograde A, before any V. It favors focal AT; AVNRT/AVRT typically give V-A-V. The pseudo-A-A-V trap is on the card; the response is read only with confirmed capture and entrainment (R9, R10).` }
  },
  'at-vop-terminated': {
    tr: { title: 'Overdrive: taşikardi sonlandı (tanısal değil)', text: `Pacing sırasında taşikardi durdu; pacing sonrası sinüs ritmi geliyor. A-A-V veya V-A-V dizisi okunamaz: yanıt tanısal değildir. Yeniden indüklenip manevra tekrarlanmalıdır.` },
    en: { title: 'Overdrive: tachycardia terminated (not diagnostic)', text: `The tachycardia stopped during pacing; sinus rhythm follows. No A-A-V or V-A-V sequence can be read: the response is not diagnostic. The tachycardia must be reinduced and the maneuver repeated.` }
  },
  'flutter-svt': {
    tr: {
      title: 'Makroreentran atriyal taşikardi, 2:1 iletim',
      neutral: `TCL 240 ms, 2:1 AV iletim. Halo üzerindeki aktivasyon yönünü ve CS ağzının zamanlamasını okuyun.`,
      evidence: 'Aktivasyon septumdan yukarı çıkar (CS ağzı, sonra His), lateral duvardan aşağı iner (Halo 9-10\'dan 1-2\'ye 100 ms) ve istmustan CS ağzına döner: saat yönü tersi tipik flutter dizisi ile uyumludur. İstmus bağımlılığı dizi ile değil, CTI\'den entrainment ile gösterilir.'
    },
    en: {
      title: 'Macroreentrant atrial tachycardia, 2:1 conduction',
      neutral: `TCL 240 ms, 2:1 AV conduction. Read the activation direction along the Halo and the timing of the CS ostium.`,
      evidence: 'Activation climbs the septum (CS ostium, then His), descends the lateral wall (Halo 9-10 to 1-2 in 100 ms) and returns through the isthmus to the CS ostium: consistent with the counterclockwise typical flutter sequence. Isthmus dependence is shown by entrainment from the CTI, not by the sequence.'
    }
  },
  'flutter-entrain-cti': {
    tr: { title: 'CTI\'den entrainment: PPI ≈ TCL', text: `ABL CTI üzerinde, 225 ms ile pacing (TCL 240'tan 15 ms kısa). Her kanal pacing siklusuna uyuyor ve dizi flutterle aynı. Son uyarıdan sonra pacing yerindeki ilk dönüş PPI 250 ms: PPI-TCL 10 ms. İstmus devrededir. Değerler olaylardan ölçülür; eşik kesin değildir.` },
    en: { title: 'Entrainment from the CTI: PPI close to TCL', text: `ABL on the CTI, pacing at 225 ms (15 ms shorter than the 240 ms TCL). Every channel follows the paced cycle with the flutter sequence. After the last stimulus the first return at the pacing site, the PPI, is 250 ms: PPI-TCL 10 ms. The isthmus is in the circuit. The values are measured from the events; the threshold is not strict.` }
  },
  'flutter-entrain-noncapture': {
    tr: { title: 'Entrainment denemesi: yakalama yok', text: `Uyarılar atriyumu yakalamıyor; flutter kendi 240 ms siklusuyla sürüyor. Entrainment yok: PPI ölçülmez, manevra yorumlanamaz.` },
    en: { title: 'Entrainment attempt: no capture', text: `The stimuli fail to capture the atrium; the flutter continues at its own 240 ms cycle. No entrainment: no PPI is measured and the maneuver is uninterpretable.` }
  },
  'flutter-entrain-terminated': {
    tr: { title: 'Entrainment denemesi: flutter sonlandı', text: `Pacing treni flutteri sonlandırdı; ardından sinüs ritmi. Dönüş siklusu olmadığından PPI ölçülemez. Sonlanma istmus bağımlılığını kanıtlamaz.` },
    en: { title: 'Entrainment attempt: flutter terminated', text: `The pacing train terminated the flutter; sinus rhythm follows. With no return cycle there is no PPI. Termination does not prove isthmus dependence.` }
  },
  'cti-cs-pacing-before': {
    tr: { title: 'Ablasyon öncesi: proksimal CS pacing', text: `Proksimal CS'den pacing: dalga aynı anda istmustan saat yönünde ve septumdan saat yönü tersine ilerler: Halo 1-2 erken (80 ms) aktive olur, lateral RA (Halo 9-10) en son. İstmusta iletim vardır (el kitabı Trase 8.6a-iv).` },
    en: { title: 'Before ablation: proximal CS pacing', text: `Pacing from the proximal CS: the wavefront travels clockwise over the isthmus and counterclockwise over the septum at once: Halo 1-2 activates early (80 ms) and the lateral RA (Halo 9-10) last. The isthmus conducts (Handbook Tracing 8.6a-iv).` }
  },
  'cti-cs-pacing-after': {
    tr: { title: 'Ablasyon sonrası: proksimal CS pacing', text: `Aynı pacing'de 1-9 kutuplarının sırası tersine döner, lateral duvar yukarıdan aşağı aktive olur (Halo 9-10'dan 1-2'ye) ve Halo 1-2 52 ms gecikir (80'den 132 ms'ye, el kitabı Trase 8.6a-iv); hat üzerinde çift potansiyel aralığı 120 ms. Saat yönünde (CS'den laterale) blok ile uyumlu. Çift yönlü blok için düşük lateral RA pacing'i ayrıca gerekir.` },
    en: { title: 'After ablation: proximal CS pacing', text: `With the same pacing poles 1-9 reverse, the lateral wall activates from the top down (Halo 9-10 to 1-2) and Halo 1-2 is delayed by 52 ms (80 to 132 ms, Handbook Tracing 8.6a-iv); the double potential interval on the line is 120 ms. Consistent with block from the CS side to the lateral side. Bidirectional block also needs low lateral RA pacing.` }
  },
  'cti-lowlat-pacing-after': {
    tr: { title: 'Ablasyon sonrası: düşük lateral RA pacing', text: `Halo 1-2'den pacing: dalga lateral duvardan yukarı, tavandan ve septumdan aşağı iner; CS ağzı 172 ms'de geç aktive olur (hattan önce 108 ms, el kitabı Trase 8.6a-ii). Diğer yönde de blok ile uyumlu: iki kayıt birlikte çift yönlü bloğu gösterir. Diferansiyel pacing ayrıca kullanılabilir.` },
    en: { title: 'After ablation: low lateral RA pacing', text: `Pacing from Halo 1-2: the wave climbs the lateral wall, crosses the roof and descends the septum; the CS ostium activates late at 172 ms (108 ms before the line, Handbook Tracing 8.6a-ii). Consistent with block in the other direction too: the two recordings together show bidirectional block. Differential pacing can be added.` }
  },
  'ph-svt': {
    tr: {
      title: 'Dar QRS taşikardi, kısa septal VA',
      neutral: `TCL 330 ms. En erken A kanalını ve VA'yı ölçün; tipik AVNRT kaydıyla karşılaştırın.`,
      evidence: 'En erken A His kanalındadır, septal VA 75 ms: His komşuluğunda retrograd iletim. Septal VA 70 ms\'nin altında olsaydı ortodromik AVRT aleyhine olurdu (R9); 70 ms\'nin üstü yolu kanıtlamaz, yalnız olanaklı bırakır. Tipik AVNRT ile ayrım para-Hisian pacing ve His-refrakter PVC gibi manevralarla yapılır. His komşuluğu AV blok riski demektir.'
    },
    en: {
      title: 'Narrow QRS tachycardia, short septal VA',
      neutral: `TCL 330 ms. Measure the earliest A channel and the VA; compare with the typical AVNRT recording.`,
      evidence: 'The earliest A is on the His channel with a septal VA of 75 ms: retrograde conduction next to the His. A septal VA below 70 ms would argue against orthodromic AVRT (R9); above 70 ms does not prove a pathway, it only leaves one possible. Maneuvers such as para-Hisian pacing and a His-refractory PVC separate it from typical AVNRT. His proximity means AV block risk.'
    }
  },
  'ph-parahis-extranodal': {
    tr: { title: 'Para-Hisian pacing: extranodal yanıt, S-A 60 ms', text: `İlk uyarı His+RV'yi, ikincisi yalnız RV'yi yakalıyor (dar ve geniş QRS). S-A iki atımda da 60 ms ve dizi aynı: retrograd iletim His-Purkinje'den bağımsız, septal yol üzerinden. V yakalaması iki atımda da sürüyor ve doğrudan A yakalaması yok.` },
    en: { title: 'Para-Hisian pacing: extranodal response, S-A 60 ms', text: `The first stimulus captures His+RV, the second RV only (narrow versus wide QRS). The S-A is 60 ms on both beats with the same sequence: retrograde conduction is independent of the His-Purkinje system, over the septal pathway. Ventricular capture persists on both beats and there is no direct atrial capture.` }
  },
  'ph-parahis-nodal-ha': {
    tr: { title: 'Karşılaştırma: nodal yanıt, S-A ve H-A', text: `Ablasyon sonrası aynı test: His capture kaybolunca S-A 100'den 160 ms'ye uzuyor ama H-A 55 ms'de sabit ve dizi korunuyor. Nodal yanıt: retrograd iletim His üzerinden. S-A ile H-A ayrı ölçülür; uzayan S-A tek başına yolu kanıtlamaz. "Nodal yanıt = AP yok" kuralı yine kullanılmaz.` },
    en: { title: 'Comparison: nodal response, S-A and H-A', text: `The same test after ablation: when His capture is lost the S-A lengthens from 100 to 160 ms but the H-A stays at 55 ms with the same sequence. A nodal response: retrograde conduction runs through the His. S-A and H-A are measured separately; a longer S-A alone proves nothing about a pathway. The rule "nodal response = no pathway" is still not used.` }
  },
  'ph-parahis-direct-a': {
    tr: { title: 'Para-Hisian pacing: doğrudan A yakalaması', text: `Yüksek çıkışta uyarı atriyumu da doğrudan yakalıyor: A uyarıyla hemen birlikte (S-A 12 ms). Retrograd iletim ölçülemez; test yorumlanamaz. Çıkış azaltılıp kateter konumu düzeltilerek tekrarlanmalıdır.` },
    en: { title: 'Para-Hisian pacing: direct atrial capture', text: `At high output the stimulus also captures the atrium directly: the A comes with the stimulus (S-A 12 ms). Retrograde conduction cannot be measured; the test is uninterpretable. Repeat with lower output and a corrected catheter position.` }
  },
  'ph-post': {
    tr: { title: 'Ablasyon sonrası sinüs: ileti sistemi korunmuş', text: `AH 80 ms, HV 45 ms: normal ileti sistemi korunmuş. AP'nin retrograd iletimi ayrıca test edilir (para-Hisian karşılaştırma klibi).` },
    en: { title: 'Post-ablation sinus: conduction system preserved', text: `AH 80 ms, HV 45 ms: the normal conduction system is preserved. Retrograde pathway conduction is tested separately (the para-Hisian comparison clip).` }
  },
  'ap-lm-uni-site1': {
    tr: { title: 'Aday nokta 1: bipolar iyi, unipolar rS', text: `Bipolar kayıtta lokal V deltadan 12 ms önce ve A-V sürekli görünüyor. Aynı elektrottan unipolar kayıt ise rS: önce küçük pozitif, sonra negatif. Dalga cepheye bu noktaya başka yerden geliyor; insersiyon burada değil. İyi görünen bipolar kayıt unipolarla yeniden değerlendirilir (R8).` },
    en: { title: 'Candidate site 1: good bipolar, unipolar rS', text: `The bipolar recording shows the local V 12 ms before the delta with continuous A-V. The unipolar recording from the same electrode is rS: a small positive then a negative deflection. The wavefront arrives here from elsewhere; the insertion is not here. A good-looking bipolar recording is re-read with the unipolar one (R8).` }
  },
  'ap-lm-uni-site2': {
    tr: { title: 'Aday nokta 2: unipolar QS', text: `Lokal V deltadan 20 ms önce ve unipolar kayıt QS (yalnız negatif, keskin başlangıç): aktivasyon bu noktadan uzaklaşıyor. İnsersiyona daha yakın aday. QS ve A-V sürekliliği tek başına başarılı hedef garantisi değildir (R8).` },
    en: { title: 'Candidate site 2: unipolar QS', text: `The local V is 20 ms before the delta and the unipolar recording is QS (purely negative, sharp onset): activation moves away from this point. A closer candidate for the insertion. QS and A-V continuity alone do not guarantee a successful target (R8).` }
  },
  'ap-lm-sinus': {
    tr: {
      title: 'Sinüste preeksitasyon (delta)',
      neutral: `Sinüs ritmi. Yüzey QRS başlangıcını, His zamanını ve anulustaki ABL lokal V'yi ayrı ayrı işaretleyin.`,
      evidence: 'Yüzeyde delta ile QRS erken başlıyor; H-delta 25 ms (kısa görünür HV) ve ABL lokal V deltadan 15 ms önce (V-delta -15). Ventrikül, AP ile normal sistemin füzyonuyla aktive oluyor: delta erken bileşendir, His üzerinden gelen aktivasyon geç bileşendir. WPW paterni ile aritmili WPW sendromu ayrı kavramlardır (R3). Sinüste delta yokluğu tek başına concealed AP kanıtı değildir.'
    },
    en: {
      title: 'Preexcitation in sinus (delta)',
      neutral: `Sinus rhythm. Mark the surface QRS onset, the His time and the annular ABL local V separately.`,
      evidence: 'The surface QRS starts early with a delta; H-delta is 25 ms (short apparent HV) and the ABL local V precedes the delta by 15 ms (V-delta -15). The ventricle activates by fusion of the pathway and the normal system: the delta is the early component, His-mediated activation the late one. A WPW pattern and arrhythmic WPW syndrome are separate concepts (R3). Absent delta in sinus alone does not prove a concealed pathway.'
    }
  },
  'ap-lm-post': {
    tr: { title: 'Ablasyon sonrası sinüs', text: `Delta kaybolmuş, QRS dar, HV 45 ms'ye dönmüş. Yalnız delta kaybı retrograd iletimi değerlendirmez: retrograd test ayrı kayıtta yapılır (R3).` },
    en: { title: 'Post-ablation sinus', text: `The delta is gone, the QRS is narrow and HV is back to 45 ms. Delta loss alone does not assess retrograde conduction: the retrograde test is a separate recording (R3).` }
  },
  'ap-lm-post-retro': {
    tr: { title: 'Ablasyon sonrası retrograd test', text: `RV pacing'de retrograd A konsantrik ve geç: AP'nin retrograd bacağı da yok. İki yön ayrı ayrı değerlendirildi; sonlanım budur.` },
    en: { title: 'Post-ablation retrograde test', text: `With RV pacing the retrograde A is concentric and late: the retrograde limb of the pathway is gone too. Both directions were assessed separately; that is the endpoint.` }
  }
,
  'pat-svt': {
    tr: {
      title: 'Uzun RP taşikardi, en erken A His bölgesinde',
      neutral: `TCL 420 ms. En erken A kanalını, VA süresini ve P morfolojisinin dar olduğunu kendiniz okuyun.`,
      evidence: 'Uzun RP, en erken A His kanallarında, dar P: para-Hisian fokal AT ile septal yol ve atipik AVNRT bu kayıtla ayrılmaz; manevra gerekir (R16, R19). Tek kayıt kesin tanı vermez.'
    },
    en: {
      title: 'Long RP tachycardia, earliest A in the His region',
      neutral: `TCL 420 ms. Read the earliest A channel, the VA time and the narrow P morphology yourself.`,
      evidence: 'Long RP, earliest A on the His channels, narrow P: a para-Hisian focal AT, a septal pathway and atypical AVNRT are not separated by this recording; maneuvers are needed (R16, R19). One recording never proves the diagnosis.'
    }
  },
  'pat-hispvc': {
    tr: { title: 'His-refrakter PVC: A değişmedi', text: `His refrakterken verilen PVC atriyal zamanlamayı değiştirmiyor (A-A = TCL = 420 ms). Yanıtsızlık yol katılımını desteklemez; AT ve AVNRT bu kanıtla ayrılmaz (R9).` },
    en: { title: 'His-refractory PVC: A unchanged', text: `The PVC delivered while the His is refractory leaves atrial timing unchanged (A-A = TCL = 420 ms). The absent response does not support pathway participation; AT and AVNRT are not separated by it (R9).` }
  },
  'pat-vop-dissoc': {
    tr: { title: 'Ventriküler overdrive: VA dissosiyasyonu', text: `RV pacing sırasında atriyal hız değişmiyor (A-A 420 ms) ve pacing sonrası odak kendi siklusuyla sürüyor: V-A bağlantısı yok. Ventrikül taşikardinin parçası değildir: AVRT dışlanır. Bulgu fokal AT ile uyumludur (R18) ama AT\'yi AVNRT\'den ayırmaz: AVNRT\'de de pacing dalga cepheleri AV düğümün altında çarpışıp devreye dokunmadan aynı görünümü verebilir (el kitabı 6.4D). AT lehine okumayı pacing sonrası dönüş dizisi ve diğer manevralar destekler.` },
    en: { title: 'Ventricular overdrive: VA dissociation', text: `During RV pacing the atrial rate does not change (A-A 420 ms) and after pacing the focus continues at its own cycle: there is no V-A linking. The ventricle is not part of the tachycardia: AVRT is excluded. The finding fits focal AT (R18) but does not separate it from AVNRT: in AVNRT the paced wavefronts can also collide below the AV node and leave the circuit untouched, giving the same picture (Handbook 6.4D). The return sequence after pacing and other maneuvers support the AT reading.` }
  },
  'pat-ncc-map': {
    tr: { title: 'Haritalama: nonkoroner kusp penceresi', text: `ABL nonkoroner kuspta: lokal A yüzey P başlangıcından 15 ms önce ve sağ para-Hisian A kadar erken (R20). Kusp penceresi His komşuluğundaki AV blok riskine alternatif erişimdir; bu klip karşılaştırma içindir, ablasyon reçetesi vermez (R17, R19).` },
    en: { title: 'Mapping: the noncoronary cusp window', text: `The ABL sits in the noncoronary cusp: the local A precedes the surface P onset by 15 ms and is as early as the right para-Hisian A (R20). The cusp window is the alternative access to the AV block risk of the His neighbourhood; this clip is a comparison, not an ablation prescription (R17, R19).` }
  },
  'pat-post': {
    tr: { title: 'İşlem sonrası sinüs', text: `AT yok; AH 80 ms ve HV 45 ms korunmuş. İleti sisteminin korunması para-Hisian bölgede ayrı sonlanım katmanıdır (R19).` },
    en: { title: 'Post-procedure sinus', text: `No AT; AH 80 ms and HV 45 ms are preserved. Preserved conduction is a separate endpoint layer in the para-Hisian region (R19).` }
  },
  'fvt-vt': {
    tr: {
      title: 'Fasiküler VT: P1 diastolik, P2 presistolik',
      neutral: `Geniş ama görece dar QRS taşikardi, TCL 340 ms. LVS kanallarındaki diastolik ve presistolik potansiyellerin yönünü, His zamanını ve atriyal diziyi kendiniz okuyun.`,
      evidence: 'AV dissosiyasyonu var (sinüs A-A 880 ms, V\'den bağımsız). LV septumda P1 bazalden apekse diastolde, P2 apeksten bazale presistolde; His retrograd (H, V başlangıcından sonra). Verapamil duyarlı posterior fasiküler VT ile uyumludur; SVT + aberasyon bu kayıtla dışlanır çünkü atriyum bağımsızdır (R21, R22). QRS görece dar olduğu için dar QRS ayırıcı tanısına girebilir; 1:1 VA iletimde atriyum konsantrik bile aktive olabilir, bu yüzden His zamanlaması (V\'den sonra ya da kısa HV) belirleyicidir. Tek kayıt kesin tanı vermez.'
    },
    en: {
      title: 'Fascicular VT: diastolic P1, presystolic P2',
      neutral: `A relatively narrow wide QRS tachycardia, TCL 340 ms. Read the direction of the diastolic and presystolic potentials on the LVS channels, the His timing and the atrial sequence yourself.`,
      evidence: 'AV dissociation is present (sinus A-A 880 ms, independent of the V). On the LV septum P1 runs base to apex in diastole and P2 apex to base presystolic; the His is retrograde (H after QRS onset). The pattern fits verapamil-sensitive posterior fascicular VT; SVT with aberrancy is excluded by the independent atrium (R21, R22). Because the QRS is relatively narrow, it can enter the narrow QRS differential; with 1:1 VA conduction the atrium may even activate concentrically, so the His timing (after the V or a short HV) decides. One recording never proves the diagnosis.'
    }
  },
  'fvt-entrain': {
    tr: { title: 'RV\'den entrainment: eksitabl aralıklı reentri', text: `310 ms pacing P1 dizisini aynı yönde pacing hızına uyduruyor (ortodromik yakalama) ve tren sonrası VT 340 ms ile sürüyor. PPI-TCL yaklaşık 58 ms: RV apeksi devrenin dışında, devre LV septumunda (R21). Füzyon ve reset okunmadan sonuç çıkarılamaz; değerler öğretim örneğidir.` },
    en: { title: 'Entrainment from the RV: reentry with an excitable gap', text: `Pacing at 310 ms makes the P1 sequence follow the paced rate in the same direction (orthodromic capture) and the VT resumes at 340 ms after the train. PPI-TCL is about 58 ms: the RV apex is outside the circuit, which sits on the LV septum (R21). No conclusion without reading fusion and reset; the values are teaching examples.` }
  },
  'fvt-post': {
    tr: { title: 'Ablasyon sonrası sinüs: Purkinje korunmuş', text: `P1 bölgesine ablasyon sonrası sinüste HV 45 ms ve LVS kanallarında antegrad Purkinje potansiyeli lokal V\'den önce: normal ileti korunmuş. Kalıcı sonlanım yeniden indüklenememedir; aks değişimi ölçütü uzman incelemesi bekler (R25).` },
    en: { title: 'Post-ablation sinus: Purkinje preserved', text: `After ablation at the P1 site the sinus HV is 45 ms and the LVS channels show the antegrade Purkinje potential before the local V: normal conduction is preserved. The durable endpoint is noninducibility; the axis change criterion awaits expert review (R25).` }
  },
  'bbr-sinus': {
    tr: {
      title: 'Sinüs: sol dal bloğu, uzun PR ve uzun HV',
      neutral: `Sinüs ritmi. PR, AH, HV ve sağ dal (RB) potansiyelinin zamanını kendiniz ölçün; QRS biçimini not edin ve taşikardi şeridindeki QRS ile karşılaştırın.`,
      evidence: 'QRS sol dal bloğu (LBBB) biçimindedir, PR uzundur (220 ms) ve HV uzamıştır (85 ms): yaygın His-Purkinje hastalığı. Dal bloğu reentrisi en sık sol ventrikül dilatasyonu ve kısmi ya da tam LBBB ile uzun PR\'si olan hastalarda görülür; reentri için uzun devre yolunda yavaş ileti gerekir (el kitabı 7.4D, R26). Taşikardinin QRS\'i bu sinüs QRS\'ine neredeyse özdeştir (el kitabı Trase 7.4d-i). Tek kayıt tanı koymaz; PR süresi öğretim değeridir.'
    },
    en: {
      title: 'Sinus: left bundle branch block, a long PR and a long HV',
      neutral: `Sinus rhythm. Measure the PR, the AH, the HV and the right bundle (RB) potential timing yourself; note the QRS shape and compare it with the QRS on the tachycardia strip.`,
      evidence: 'The QRS has a left bundle branch block (LBBB) shape, the PR is long (220 ms) and the HV prolonged (85 ms): extensive His-Purkinje disease. Bundle branch reentry is most common in patients with LV dilatation and partial or complete LBBB with a long PR; slow conduction around a long circuit path is needed for reentry (Handbook 7.4D, R26). The tachycardia QRS is virtually identical to this sinus QRS (Handbook Tracing 7.4d-i). One recording never makes the diagnosis; the PR is a teaching value.'
    }
  },
  'bbr-vt': {
    tr: {
      title: 'Geniş QRS taşikardi: her V\'den önce H ve RB',
      neutral: `LBBB tipi geniş QRS taşikardi, TCL 320 ms. Her V\'den önce H ve RB potansiyeli var mı, atriyal dizi bağımsız mı, taşikardi nasıl sonlanıyor ve sonraki vurunun HV\'si ne: kendiniz okuyun.`,
      evidence: 'Her V\'yi H ve ardından RB potansiyeli önceler ve HV vurudan vuruya sabittir; atriyum dissosiyedir. VT sırasındaki HV sinüstekinden kısa, eşit veya uzun olabilir (sıklıkla uzun; burada VT\'de 95 ms\'ye karşı şeridin sonundaki sinüs vurusunda 85 ms, HV (sinüs) kaliperi): His kateterinin dal ayrımına göre yeri ve sağ dal iletim süresi belirler. Bu yüzden "HV sinüs HV\'sine eşit ya da uzunsa aberran SVT" kuralı dal bloğu reentrisinde geçerli değildir. QRS sol dal bloğu biçimindedir çünkü aktivasyon sağ dalın distalinden çıkar; sinüsteki LBBB QRS\'ine neredeyse özdeştir. Bu normalde aberan iletili SVT\'yi düşündürür; VT\'yi dissosiye P dalgaları kanıtlar (el kitabı Trase 7.4d-i). Son V\'yi H izlemez: taşikardi His-Purkinje sisteminde blokla (burada sol dalda retrograd) sonlanır ve ardından gelen sinüs vurusunun QRS\'i taşikardidekiyle aynıdır. Devre His-Purkinje makroreentrisidir: antegrad sağ dal, retrograd sol dal (R26, R27). Ters formda (antegrad sol dal, retrograd sağ dal) QRS RBBB biçimindedir; nadiren sol dal fasikülleri arasında reentri görülür (el kitabı 7.4D). Miyokardiyal VT\'de H genellikle V içinde kaybolur; tek kayıt kesinleştirmez.'
    },
    en: {
      title: 'Wide QRS tachycardia: H and RB before every V',
      neutral: `An LBBB-type wide QRS tachycardia, TCL 320 ms. Is every V preceded by an H and an RB potential, is the atrial sequence independent, how does the tachycardia stop and what is the HV of the next beat: read it yourself.`,
      evidence: 'Every V is preceded by an H and then an RB potential, with an HV that is stable beat to beat; the atrium is dissociated. The HV during VT may be shorter than, equal to or longer than sinus (often longer; here 95 ms in VT against 85 ms on the sinus beat at the end of the strip, HV (sinüs) caliper), depending on where the His catheter sits relative to the bundle branch split and on right bundle conduction time. So the rule "HV equal to or longer than the sinus HV means aberrant SVT" does not hold in bundle branch reentry. The QRS has an LBBB shape because activation arises from the distal right bundle, and it is virtually identical to the sinus LBBB QRS. This would normally suggest SVT with aberrant conduction; the dissociated P waves prove VT (Handbook Tracing 7.4d-i). No H follows the last V: the tachycardia stops with block in the His-Purkinje system (here retrograde, in the left bundle), and the sinus beat that follows has the same QRS as the tachycardia. The circuit is His-Purkinje macroreentry: antegrade right bundle, retrograde left bundle (R26, R27). The reverse form (antegrade left bundle, retrograde right bundle) has an RBBB shape, and occasionally reentry runs between the divisions of the left bundle (Handbook 7.4D). In myocardial VT the H is usually buried in the V; one recording is never final.'
    }
  },
  'bbr-hh-vv': {
    tr: {
      title: 'Siklus salınımı: H-H değişimi V-V\'yi öncüler',
      neutral: `Aynı VT, siklus uzunluğu salınıyor. H-H ve V-V aralıklarını sırayla ölçüp hangisinin öncülük ettiğini kendiniz okuyun.`,
      evidence: 'Siklus değişiminde H-H aralığındaki değişim aynı dönüşün V-V\'sinde yeniden görülür: His aktivasyonu ventrikülü öncüler, devre His-Purkinje sistemindedir (R26). Miyokardiyal VT\'de V-V değişimi H\'yi sürükler; ilişki terstir.'
    },
    en: {
      title: 'Cycle wobble: the H-H change precedes the V-V',
      neutral: `The same VT with an oscillating cycle length. Measure the successive H-H and V-V intervals and read which one leads.`,
      evidence: 'With cycle length change the H-H variation reappears in the V-V of the same return: His activation leads the ventricle, so the circuit lives in the His-Purkinje system (R26). In myocardial VT the V-V change drives the H; the relation is reversed.'
    }
  },
  'af-pvi-baseline': {
    tr: {
      title: 'AF ve pulmoner ven potansiyelleri',
      neutral: `Yüzeyde düzensiz RR ve f dalgaları. Lasso (PV) kanalındaki keskin, hızlı potansiyelleri ve uzak alan atriyal sinyali kendiniz ayırın.`,
      evidence: 'Düzensiz dar QRS ritmi ve atriyal kanallarda f dalgaları: AF. Lasso kanalındaki keskin, hızlı potansiyeller ven kası kaynaklı yakın alan PV potansiyelleridir; AF tetikleyicileri çoğunlukla pulmoner venlerden çıkar (R29). İzolasyonun okunuşu Tedavi sekmesindeki egzersizdedir (R30, R31).'
    },
    en: {
      title: 'AF and pulmonary vein potentials',
      neutral: `Irregular RR and f waves on the surface. Separate the sharp fast potentials on the Lasso (PV) channel from the far-field atrial signal yourself.`,
      evidence: 'An irregular narrow QRS rhythm with f waves on the atrial channels: AF. The sharp fast Lasso potentials are near-field PV potentials from the vein musculature; AF triggers mostly arise from the pulmonary veins (R29). Reading isolation lives in the Treatment tab exercise (R30, R31).'
    }
  },
  'bbr-post': {
    tr: { title: 'Sağ dal ablasyonu sonrası sinüs', text: `RB potansiyeli kayboldu, QRS RBBB tipine döndü ve HV 100 ms\'ye uzadı: devre kesildi. Tuzaklar ayrı izlenir: interfasiküler reentri gelişebilir ve ileti rezervi azaldıysa kalıcı pacing gerekebilir (R27, R28).` },
    en: { title: 'Sinus after right bundle ablation', text: `The RB potential is gone, the QRS turned RBBB and the HV lengthened to 100 ms: the circuit is interrupted. The pitfalls are followed separately: interfascicular reentry can develop and permanent pacing may be needed if conduction reserve is low (R27, R28).` }
  },
  // Handbook strips (ep-cases-dx.js), text in ep-case-text-dx.js.
  ...DX_CLIP_TEXT
});

/** Interactive maneuver text (ep-maneuver-sim.js): controls, feedback and one explanation per result reason. */
export const EP_SIM_TEXT = Object.freeze({
  tr: {
    heading: 'Manevrayı sen uygula', maneuver: 'Manevra', site: 'Pacing yeri', timing: 'Uyarı zamanı (H\'ye göre)', pcl: 'Pacing siklusu', output: 'Çıkış / yakalama', ...DX_SIM_TEXT.tr.labels,
    deliver: 'Uyar', retry: 'Yeniden dene', tcl: 'TCL',
    maneuvers: { 'his-pvc': 'His-refrakter PVC', 'v-overdrive': 'Ventriküler overdrive', 'para-his': 'Para-Hisian pacing (sinüste)', 'diff-v-pace': 'Diferansiyel ventriküler pacing (sinüste)', ...DX_SIM_TEXT.tr.maneuvers },
    sites: { 'rv-apex': 'RV apeks', 'rv-base': 'RV bazal', ...DX_SIM_TEXT.tr.sites },
    outputs: { standard: 'Yüksek sonra düşük çıkış (His+RV, yalnız RV)', 'direct-a': 'Çok yüksek çıkış / atriyuma yakın', 'pure-his': 'Yalnız His yakalama' },
    feedback: { capture: 'Ventrikül yakalama', hisRefractory: 'His refrakter', entrained: 'Entrainment', directA: 'Doğrudan A yakalama', rvCapture: 'RV yakalama', sameSequence: 'Her yerde aynı retrograd dizi', yes: 'var', no: 'yok', ...DX_SIM_TEXT.tr.feedback },
    results: { valid: 'Tanısal sonuç', invalidCapture: 'Yorumlanamaz: yakalama koşulu', insufficientEvidence: 'Tanısal değil' },
    reasons: {
      aUnchanged: 'His refrakterken verilen PVC A zamanlamasını değiştirmedi: bu siklusta yol katılımı gösterilmedi. Negatif yanıt AP\'yi dışlamaz.',
      aAdvanced: 'His refrakterken A ilerledi ve sonraki siklus da ilerledi: retrograd yol katılımı lehine güçlü kanıt. Sonraki V, A\'dan daha az ilerler (V-V ile TCL\'yi karşılaştırın): AV düğüm bir sonraki AH\'yi uzatır.',
      aDelayed: 'His refrakterken A gecikti ve siklus uzadı: decremental retrograd yolun katılımı lehine.',
      hisNotRefractory: 'Uyarı beklenen H\'den 50 ms\'den daha erken geldi: impuls His\'e ulaşıp onu öne aldı (H yeri değişti), yanıt His üzerinden gelmiş olabilir. A değişse de tanısal değil. RV apeksinden verilen PVC, H ile eş zamanlı ya da en çok yaklaşık 50 ms önce gelirse His\'e zamanında ulaşamaz ve His-refrakter sayılır; koşul H\'nin yerinden oynamamasıdır.',
      pvcNoCapture: 'Uyarı ventrikül refrakterken geldi ve yakalamadı. Tanısal değil; uyarıyı öne alın.',
      VAV: 'Son pacing atımından sonra V-A-V dizisi. PPI-TCL ve SA-VA olaylardan ölçüldü; klasik değerler (PPI-TCL > 115 ms, SA-VA > 85 ms atipik AVNRT lehine) septal AP-ORT karşılaştırmasından gelir, bütün zonlara kesin eşik değildir (R12). İki pacing yerini karşılaştırmak diferansiyel RV pacing\'dir.',
      AAV: 'Pacing sonrası A-A-V dizisi: fokal AT lehine. Pseudo-A-A-V (uzun VA ile son retrograd A\'nın yanlış sayılması) tuzağına dikkat.',
      notFaster: 'Pacing siklusu TCL\'den kısa değil: entrainment olamaz, PPI hesaplanmaz. Siklusu TCL\'nin 10-40 ms altına alın.',
      terminated: 'Pacing taşikardiyi sonlandırdı: dönüş dizisi yok, sonuç tanısal değil. Daha uzun siklusla tekrar deneyin.',
      nodal: 'His yakalaması kaybolunca S-A en az 50 ms uzadı, dizi aynı: nodal yanıt. RV apeks de geç aktive oldu (S-RVA). Uzak sol yol veya yavaş (decremental) retrograd yol nodal iletimle maskelenebilir; "AP yok" sonucu çıkarılmaz.',
      extranodal: 'His yakalaması kaybolunca S-A değişmedi ve dizi aynı: extranodal yanıt, septal yol lehine.',
      directA: 'Uyarı atriyumu doğrudan yakaladı: A uyarıyla birlikte. Retrograd iletim ölçülemez; yorumlanamaz.',
      pureHis: 'Yalnız His yakalandı, lokal RV miyokardı yakalanmadı: karşılaştırmanın V yakalama koşulu yok; yorumlanamaz.',
      diffNodal: 'RV bazal uyarıda en erken A\'ya S-A apekse göre uzadı, dizi aynı: nodal iletim lehine. Yol yokken bazal uyarı His-Purkinje sistemine girmeden önce apekse ulaşmak zorundadır. En erken A CS ostiumundaysa bu, posteroseptal yoldan çok AV düğümün posterior çıkışını düşündürür. LV pacing de S-A\'yı kısaltmadı. Nodal yanıt tek başına yolu dışlamaz.',
      diffPathway: 'RV bazal uyarıda S-A apeksle aynı ya da daha kısa, dizi aynı: atriyuma bazale yakın bir yoldan daha doğrudan ulaşılıyor; sağ taraflı veya septal yol lehine (el kitabı örneği: apeks 140, bazal 100 ms). En erken A CS ostiumundaysa posteroseptal yolu AV düğümün posterior çıkışından ayırır.',
      diffLeftPathway: 'LV pacing S-A\'yı RV apekse göre belirgin kısalttı ve en erken A distal CS\'de: sol taraflı yolun atriyal "preeksitasyonu" vurgulandı. RV bazal ile apeks arasındaki fark küçük, çünkü yol iki RV yerine de uzak.',
      ...DX_SIM_TEXT.tr.reasons
    }
  },
  en: {
    heading: 'Run the maneuver yourself', maneuver: 'Maneuver', site: 'Pacing site', timing: 'Stimulus time (relative to H)', pcl: 'Pacing cycle length', output: 'Output / capture', ...DX_SIM_TEXT.en.labels,
    deliver: 'Deliver', retry: 'Try again', tcl: 'TCL',
    maneuvers: { 'his-pvc': 'His-refractory PVC', 'v-overdrive': 'Ventricular overdrive', 'para-his': 'Para-Hisian pacing (in sinus)', 'diff-v-pace': 'Differential ventricular pacing (in sinus)', ...DX_SIM_TEXT.en.maneuvers },
    sites: { 'rv-apex': 'RV apex', 'rv-base': 'RV base', ...DX_SIM_TEXT.en.sites },
    outputs: { standard: 'High then low output (His+RV, RV only)', 'direct-a': 'Very high output / near the atrium', 'pure-his': 'His-only capture' },
    feedback: { capture: 'Ventricular capture', hisRefractory: 'His refractory', entrained: 'Entrainment', directA: 'Direct atrial capture', rvCapture: 'RV capture', sameSequence: 'Same retrograde sequence from every site', yes: 'yes', no: 'no', ...DX_SIM_TEXT.en.feedback },
    results: { valid: 'Diagnostic result', invalidCapture: 'Uninterpretable: capture condition', insufficientEvidence: 'Not diagnostic' },
    reasons: {
      aUnchanged: 'The PVC delivered while the His is refractory left the atrial timing unchanged: no pathway participation shown in this cycle. A negative response does not exclude a pathway.',
      aAdvanced: 'With the His refractory the A advanced and the next cycle advanced with it: strong evidence of retrograde pathway participation. The next V advances less than the A did (compare V-V with the TCL): the AV node lengthens the next AH.',
      aDelayed: 'With the His refractory the A was delayed and the cycle lengthened: favors participation of a decremental retrograde pathway.',
      hisNotRefractory: 'The stimulus came more than 50 ms before the expected H: the impulse reached and advanced the His (the H moved), so the response may have used the His. Even if the A changes it is not diagnostic. An RV apical PVC delivered with the H or up to about 50 ms before it cannot reach the His in time and counts as His-refractory; the condition is that the H does not move.',
      pvcNoCapture: 'The stimulus fell in refractory ventricle and did not capture. Not diagnostic; deliver it earlier.',
      VAV: 'A V-A-V sequence after the last paced beat. PPI-TCL and SA-VA are measured from the events; the classic values (PPI-TCL > 115 ms, SA-VA > 85 ms favoring atypical AVNRT) come from the septal AP-ORT comparison and are not strict cutoffs for every zone (R12). Comparing two pacing sites is differential RV pacing.',
      AAV: 'An A-A-V sequence after pacing: favors focal AT. Beware the pseudo-A-A-V trap (a long VA making the last retrograde A look like a second A).',
      notFaster: 'The pacing cycle length is not shorter than the TCL: no entrainment is possible and no PPI is computed. Pace 10-40 ms below the TCL.',
      terminated: 'Pacing terminated the tachycardia: there is no return sequence and the result is not diagnostic. Try again with a longer cycle length.',
      nodal: 'When His capture was lost the S-A lengthened by 50 ms or more with the same sequence: a nodal response. The RV apex also activated late (S-RVA). A far left-sided or slowly conducting (decremental) retrograde pathway can be masked by nodal conduction; no "no pathway" conclusion is drawn.',
      extranodal: 'When His capture was lost the S-A stayed the same with the same sequence: an extranodal response, favoring a septal pathway.',
      directA: 'The stimulus captured the atrium directly: the A comes with the stimulus. Retrograde conduction cannot be measured; uninterpretable.',
      pureHis: 'Only the His was captured, not the local RV myocardium: the ventricular capture condition of the comparison is missing; uninterpretable.',
      diffNodal: 'From the RV base the S-A to the earliest A was longer than from the apex, with the same sequence: favors nodal conduction. Without a pathway a base stimulus has to reach the apex before it enters the His-Purkinje system. With the earliest A at the CS os this points to a posterior exit of the AV node rather than a posteroseptal pathway. LV pacing did not shorten the S-A either. A nodal response alone does not exclude a pathway.',
      diffPathway: 'From the RV base the S-A was the same as or shorter than from the apex, with the same sequence: the atrium is reached more directly over a pathway near the base; favors a right-sided or septal pathway (handbook example: apex 140, base 100 ms). With the earliest A at the CS os this separates a posteroseptal pathway from a posterior exit of the AV node.',
      diffLeftPathway: 'LV pacing clearly shortened the S-A against the RV apex and the earliest A is on the distal CS: atrial "pre-excitation" over a left-sided pathway is accentuated. The RV base and apex differ little because the pathway is far from both RV sites.',
      ...DX_SIM_TEXT.en.reasons
    }
  }
});

/**
 * Annotated comparison cards shown with the evidence of a diagnosis clip:
 * focal AT against AVNRT/AVRT, antidromic AVRT against VT. Rows are teaching
 * contrasts, not a scoring rule.
 */
/**
 * AVNRT variant panel (Handbook 4.5A-D): the four forms classified by the AH and HA
 * measured on the His channel of each strip, not by the VA alone. Numbers are the strips'
 * teaching values; the handbook gives none.
 */
const AVNRT_VARIANT_CARD = Object.freeze({
  tr: { title: 'AVNRT varyantları: His kanalında AH ve HA ile sınıflama (el kitabı 4.5)', head: ['', 'Slow-fast, anterior çıkış', 'Slow-fast, posterior çıkış', 'Fast-slow', 'Slow-slow'], rows: [
    ['AH (bu kayıt)', '285 ms, uzun', '285 ms, uzun', '120 ms, kısa', '220 ms, uzun'],
    ['HA (bu kayıt)', '75 ms, çok kısa', '85 ms, çok kısa', '260 ms, uzun', '130 ms, uzun'],
    ['Okuma', 'AH > HA', 'AH > HA', 'AH < HA', 'İkisi de uzun'],
    ['VA', 'Çok kısa (30 ms)', 'Çok kısa (30 ms)', 'Uzun, uzun RP (CS 9-10\'da 185 ms)', 'Arada (70 ms)'],
    ['En erken A', 'Anterior septum (His kateteri)', 'Posterior septum (proksimal CS)', 'Bu kayıtta CS ağzı', 'Bu kayıtta CS ağzı (el kitabı belirtmez)'],
    ['Adlandırma', 'Tipik, hastaların yaklaşık %90\'ı', 'Atipik; iki slow-fast forma "common AVNRT" denmesi karıştırıcıdır', 'Atipik; uzun RP nedenlerinden biri', 'Atipik; iki yavaş kolun anatomik temeli belirsiz']
  ] },
  en: { title: 'AVNRT variants: classified by the AH and HA on the His channel (Handbook 4.5)', head: ['', 'Slow-fast, anterior exit', 'Slow-fast, posterior exit', 'Fast-slow', 'Slow-slow'], rows: [
    ['AH (this strip)', '285 ms, long', '285 ms, long', '120 ms, short', '220 ms, long'],
    ['HA (this strip)', '75 ms, very short', '85 ms, very short', '260 ms, long', '130 ms, long'],
    ['Reading', 'AH > HA', 'AH > HA', 'AH < HA', 'Both long'],
    ['VA', 'Very short (30 ms)', 'Very short (30 ms)', 'Long, long RP (185 ms at CS 9-10)', 'Intermediate (70 ms)'],
    ['Earliest A', 'Anterior septum (His catheter)', 'Posterior septum (proximal CS)', 'CS ostium in this strip', 'CS ostium in this strip (not given in the handbook)'],
    ['Naming', 'Typical, about 90 % of patients', 'Atypical; calling both slow-fast forms "common AVNRT" is confusing', 'Atypical; one cause of long RP tachycardia', 'Atypical; the anatomy of the two slow limbs is unclear']
  ] }
});
/** Clip ids of the variant panel (ep-cases.js AVNRT_VARIANTS), in handbook order. */
const AVNRT_VARIANT_IDS = ['avnrt-typ-svt', 'avnrt-atyp-post', 'avnrt-atyp-svt', 'avnrt-atyp-slowslow'];

export const EP_COMPARE = Object.freeze({
  ...Object.fromEntries(AVNRT_VARIANT_IDS.map((id) => [id, AVNRT_VARIANT_CARD])),
  'at-svt': {
    tr: { title: 'Fokal AT, AVNRT ve ortodromik AVRT', head: ['', 'Fokal AT', 'AVNRT', 'Ortodromik AVRT'], rows: [
      ['En erken A', 'Odak (burada HRA, krista)', 'Septal (His / CS ağzı)', 'Yolun atriyal ucu'],
      ['V overdrive sonrası', 'A-A-V', 'V-A-V', 'V-A-V'],
      ['VA linking (farklı pacing hızları)', 'Yok, VA değişken', 'Var', 'Var'],
      ['His-refrakter PVC', 'Etkisiz', 'Etkisiz', 'A ilerler / reset'],
      ['AV blok ile taşikardi', 'Sürebilir', 'Nadiren sürer', 'Süremez (V devrede)'],
      ['TCL\'den hızlı V pacing, A kendi siklusunda (A-A = TCL)', 'Olabilir: AVRT dışlanır', 'Olabilir (düğüm altında çarpışma): AVRT dışlanır', 'Olamaz: V devrede, ya entrain olur ya sonlanır']
    ] },
    en: { title: 'Focal AT, AVNRT and orthodromic AVRT', head: ['', 'Focal AT', 'AVNRT', 'Orthodromic AVRT'], rows: [
      ['Earliest A', 'The focus (here HRA, crista)', 'Septal (His / CS ostium)', 'Atrial end of the pathway'],
      ['After V overdrive', 'A-A-V', 'V-A-V', 'V-A-V'],
      ['VA linking (different pacing rates)', 'Absent, variable VA', 'Present', 'Present'],
      ['His-refractory PVC', 'No effect', 'No effect', 'A advances / reset'],
      ['Tachycardia with AV block', 'Can continue', 'Rarely continues', 'Cannot continue (V in the circuit)'],
      ['V pacing faster than the TCL, A keeps its cycle (A-A = TCL)', 'Possible: AVRT excluded', 'Possible (collision below the node): AVRT excluded', 'Impossible: V in the circuit, it entrains or terminates']
    ] }
  },
  'ap-lm-antidromic': {
    tr: { title: 'Geniş QRS taşikardi: antidromik AVRT mı, VT mi?', head: ['', 'Antidromik AVRT', 'VT'], rows: [
      ['QRS', 'Tam preeksite, sinüs deltasıyla uyumlu', 'Preeksitasyonla ilişkisiz morfoloji'],
      ['His', 'Retrograd, V\'den sonra', 'Ayrışık veya retrograd'],
      ['A:V ilişkisi', '1:1 zorunlu (atriyum devrede)', 'AV dissosiyasyon olabilir'],
      ['Atriyal uyarı', 'Yolun atriyal ucu yakınından PAC septal A sabitken V\'yi öne alır ve resetler (el kitabı 6.8D)', 'Genellikle etkilemez'],
      ['Sonuç', 'Tek morfoloji kesin tanı vermez; manevra ve öykü birlikte', 'Tek morfoloji kesin tanı vermez']
    ] },
    en: { title: 'Wide QRS tachycardia: antidromic AVRT or VT?', head: ['', 'Antidromic AVRT', 'VT'], rows: [
      ['QRS', 'Fully preexcited, matching the sinus delta', 'Morphology unrelated to preexcitation'],
      ['His', 'Retrograde, after the V', 'Dissociated or retrograde'],
      ['A:V relation', '1:1 required (atrium in the circuit)', 'AV dissociation possible'],
      ['Atrial stimulus', 'A PAC near the pathway\'s atrial insertion advances the V with the septal A unchanged and resets it (Handbook 6.8D)', 'Usually no effect'],
      ['Conclusion', 'One morphology gives no definite diagnosis; maneuvers and history together', 'One morphology gives no definite diagnosis']
    ] }
  },
  ...DX_COMPARE
});
