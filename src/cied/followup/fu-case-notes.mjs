/**
 * Reveal texts of the follow-up cases (shown only after "End check"): the diagnosis and a short
 * teaching explanation per case, Turkish and English. Conventional teaching statements; the
 * numbers refer to this console's designed teaching values.
 */
const note = (tr, en) => Object.freeze({ tr: Object.freeze(tr), en: Object.freeze(en) });

export const CASE_NOTES = Object.freeze({
  'pm-001': note(
    { diagnosis: 'Normal kontrol', explanation: 'Eşikler düşük ve sabit, P ve R dalgaları duyarlılığın çok üstünde, empedanslar normal aralıkta ve önceki kontrollerle aynı. Pil BOL ile ERI arasında. Ayar değişikliği gerekmez; rutin kontrol yeterli.' },
    { diagnosis: 'Normal check', explanation: 'Thresholds are low and stable, P and R waves are well above the sensitivity, impedances are in the normal range and match earlier checks. The battery is between BOL and ERI. No change is needed; routine follow-up is enough.' }
  ),
  'pm-002': note(
    { diagnosis: 'Ventriküler eşik yükselmesi, güvenlik marjı yetersiz', explanation: 'Ventrikül eşiği kontrolden kontrole yükseliyor (0,75 → 2,25 V). 2,5 V çıkış eşiğe çok yakın; küçük bir artış kapture kaybına yol açar. Çıkışı eşiğin en az iki katına yükselt (ya da pulse width’i uzat) ve sonraki kontrolü öne al; yükselme sürerse lead sorununu araştır.' },
    { diagnosis: 'Rising ventricular threshold, safety margin too small', explanation: 'The ventricular threshold rises from check to check (0.75 → 2.25 V). An output of 2.5 V is very close to it; a small further rise causes loss of capture. Raise the output to at least twice the threshold (or lengthen the pulse width) and bring the next check forward; investigate the lead if the rise continues.' }
  ),
  'pm-003': note(
    { diagnosis: 'Ventriküler lead iletken kırığı', explanation: 'Empedans birden çok yükselmiş (yaklaşık 2400 Ω), V EGM’de düzensiz gürültü sinyalleri var ve bunlar VS olarak algılanıp pacing’i baskılıyor; pacemaker bağımlı hastada duraklamalar ve presenkop olur. Kırık lead olduğu gibi bırakılmaz: lead revizyonu için yönlendir. Revizyona kadar duyarlılık ve mod geçici olarak ayarlanabilir.' },
    { diagnosis: 'Ventricular lead conductor fracture', explanation: 'Impedance has jumped (about 2400 Ω), the V EGM shows irregular noise that is sensed as VS and inhibits pacing; in a pacing-dependent patient this gives pauses and near-syncope. A fractured lead is not left as is: refer for lead revision. Sensitivity and mode can be adjusted for the time until revision.' }
  ),
  'pm-004': note(
    { diagnosis: 'Ventriküler lead izolasyon hasarı', explanation: 'Empedans belirgin düşmüş (yaklaşık 210 Ω), algılanan R dalgası küçülmüş ve eşik yükselmiş. Düşük empedans akım kaçağını ve hızlı pil tüketimini düşündürür. Güvenli çıkış marjı ver ve lead revizyonu için yönlendir.' },
    { diagnosis: 'Ventricular lead insulation breach', explanation: 'Impedance has fallen markedly (about 210 Ω), the sensed R wave is smaller and the threshold has risen. Low impedance suggests current leak and faster battery drain. Give a safe output margin and refer for lead revision.' }
  ),
  'pm-005': note(
    { diagnosis: 'Atriyal az algılama', explanation: 'P dalgası 1,2 mV, atriyal duyarlılık 2,5 mV: cihaz P dalgalarını görmüyor ve atriyumu P dalgalarıyla yarışarak pace ediyor (AP sayacı yüksek). Duyarlılığı ölçülen P dalgasının yarısı veya altına (örneğin 0,5 mV) programla.' },
    { diagnosis: 'Atrial undersensing', explanation: 'The P wave is 1.2 mV and the atrial sensitivity 2.5 mV: the device does not see the P waves and paces the atrium in competition with them (high AP counters). Program the sensitivity to half the measured P wave or less (for example 0.5 mV).' }
  ),
  'pm-006': note(
    { diagnosis: 'Ventriküler aşırı algılama (T dalgası)', explanation: 'Ventrikül duyarlılığı 1,0 mV; V EGM’deki T dalgası (yaklaşık 2 mV) her atımdan sonra VS olarak algılanıyor ve alt hız zamanlayıcısı yeniden başlıyor, gerçek hız programlı hızdan yavaş. Duyarlılığı T dalgasının üstüne, R dalgasının yarısının altına (örneğin 2,5–3,0 mV) programla.' },
    { diagnosis: 'Ventricular oversensing (T wave)', explanation: 'The ventricular sensitivity is 1.0 mV; the T wave on the V EGM (about 2 mV) is sensed as VS after every beat and restarts the lower-rate timer, so the real rate is slower than programmed. Program the sensitivity above the T wave and below half the R wave (for example 2.5 to 3.0 mV).' }
  ),
  'pm-007': note(
    { diagnosis: 'Pil ERI’de', explanation: 'Pil voltajı ERI sınırının altında, ERI’ye kalan süre sıfır ve mıknatıs hızı düşmüş. ERI, pilin elektif değişim noktasıdır: jeneratör değişimini planla ve değişime kadar kontrolleri sıklaştır. Lead değerleri normal.' },
    { diagnosis: 'Battery at ERI', explanation: 'Battery voltage is below the ERI limit, the time to ERI is zero and the magnet rate has dropped. ERI is the elective replacement point: schedule a generator change and see the patient more often until then. Lead values are normal.' }
  ),
  'pm-008': note(
    { diagnosis: 'Atriyal lead yer değiştirmesi', explanation: 'İmplanttan dört hafta sonra atriyal eşik en yüksek çıkışta bile yakalamıyor ve P dalgası 3,5 mV’tan 0,3 mV’a düşmüş: atriyal kapture ve algılama birlikte kaybolmuş. Erken dönemde bu tablo lead yer değiştirmesini düşündürür. Lead revizyonu için yönlendir; o zamana kadar atriyal leadden bağımsız bir mod seçilebilir.' },
    { diagnosis: 'Atrial lead dislodgement', explanation: 'Four weeks after implant the atrial lead does not capture even at the highest output and the P wave has fallen from 3.5 mV to 0.3 mV: atrial capture and sensing are both lost. Early after implant this pattern suggests lead dislodgement. Refer for lead revision; until then a mode independent of the atrial lead can be chosen.' }
  ),
  'pm-009': note(
    { diagnosis: 'Atriyal yüksek hız epizodları (mod değişimi ile)', explanation: 'Kayıtlarda saatler süren atriyal yüksek hız epizodları ve mod değişimi var; canlı kayıtta da hızlı atriyal dalgalar sırasında cihaz takip etmeyen moda geçiyor. Uzun AHRE, klinik AF riskini ve inme riskini artırabilir: bulguyu hastanın hekimine bildir, inme riski ve antikoagülan gereği değerlendirilsin. Cihaz ayarı doğru çalışıyor.' },
    { diagnosis: 'Atrial high-rate episodes (with mode switch)', explanation: 'The memory holds atrial high-rate episodes lasting hours with mode switch; in the live recording too the device switches to a non-tracking mode during fast atrial waves. Long AHRE can mean a higher risk of clinical AF and stroke: report the finding to the treating physician for stroke risk and anticoagulation review. The device settings work as intended.' }
  ),
  'pm-010': note(
    { diagnosis: 'Gereksiz yüksek RV pacing yüzdesi', explanation: 'PR aralığı yaklaşık 200 ms, programlı AV gecikmesi 150 ms: cihaz kendi iletiden önce ventrikülü pace ediyor (AS-VP %88). Uzun süreli yüksek RV pacing, ventrikül işlevini bozabilir. AV gecikmesini PR’ın üstüne uzat (örneğin 230 ms ve üstü) ya da AV arama özelliği kullan; kendi iletisi öne çıksın.' },
    { diagnosis: 'Unnecessary high RV pacing percentage', explanation: 'The PR interval is about 200 ms and the programmed AV delay 150 ms: the device paces the ventricle before the own conduction arrives (AS-VP 88 %). A long-term high RV pacing burden can impair ventricular function. Lengthen the AV delay beyond the PR (for example 230 ms or more) or use an AV search feature, so that intrinsic conduction comes first.' }
  )
});
