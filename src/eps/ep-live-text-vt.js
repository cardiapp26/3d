// Texts of the scar VT with 1:1 retrograde VA conduction (ep-live-substrates.js 'vt-scar-va') and of the atrial
// overdrive readout that dissociates the atria from a tachycardia (ep-live-maneuvers.js analyzeOverdrive:
// atriaDissociated). Handbook 7.3A (p. 159) and Figure 9c (pp. 234-235). ep-live-text.js merges the verdict and
// the readout into LIVE_TEXT and the case into LIVE_CASE_TEXT. Teaching wording on designed model values.

export const VT_VA_TEXT = Object.freeze({
  tr: Object.freeze({
    vv: (r) => (r.atriaDissociated ? ` · V-V (pacing sırasında) ${r.vvPaced} · V-V (taşikardi) ${r.vvTachy} ms` : ''),
    verdict: Object.freeze({
      atriaDissociated: 'Atriyumlar dissosiye: uyarılar atriyumu yakaladı (A-A = PCL) ama V-V taşikardi siklusunda kaldı ve taşikardi pacing bitince aynı VA ile değişmeden sürdü. Atriyumlar mekanizmanın parçası değil: geniş QRS taşikardide bu VT tanısını koydurur, nadir istisnalarla (el kitabı 7.3A). Dar QRS\'te AVRT dışlanır, kural olarak AVNRT de (6.4C). 1:1 AV iletimli bir SVT\'de V\'ler pacing siklusunu izlerdi. Atriyum devrede olmadığı için PPI ve ΔVA okunmaz.'
    })
  }),
  en: Object.freeze({
    vv: (r) => (r.atriaDissociated ? ` · V-V (during pacing) ${r.vvPaced} · V-V (tachycardia) ${r.vvTachy} ms` : ''),
    verdict: Object.freeze({
      atriaDissociated: 'Atria dissociated: the stimuli captured the atria (A-A = PCL) but the V-V stayed at the tachycardia cycle and the tachycardia ran on unchanged after pacing, with the same VA. The atria are not part of the mechanism: in a wide QRS tachycardia this makes the diagnosis of VT, with rare exceptions (Handbook 7.3A). With a narrow QRS, AVRT is excluded and, as a rule, AVNRT (6.4C). In an SVT with 1:1 AV conduction the V would follow the pacing cycle. With the atria outside the mechanism, PPI and delta VA are not read.'
    })
  })
});

export const VT_VA_CASE_TEXT = Object.freeze({
  'vt-scar-va': Object.freeze({
    tr: { name: 'Skar VT, 1:1 retrograd VA iletimli', hints: [
      'RV S1 600 + S2 280 + S3 260 ile başlar (skar VT ile aynı devre): geniş QRS, siklus ~380 ms. VT indüksiyon protokolü 2. aşamada sürekli monomorfik VT ile durur.',
      'Her QRS\'ten sonra konsantrik bir A gelir: retrograd His V\'den sonra, ardından His A en erken, CS 9-10\'dan 1-2\'ye, HRA en son; VA ~100 ms, 1:1. VT AV düğüm üzerinden atriyuma geri iletiyor; sinüs P\'leri baskılanmış, AV dissosiyasyon görülmez.',
      '1:1 VA VT\'yi dışlamaz: VT\'lerin en az üçte ikisinde retrograd iletim yoktur ve VA dissosiyasyon görülür, ama bu vakada vardır. Geniş QRS ve konsantrik atriyal aktivasyonda ayırıcı tanı: aberan SVT, antidromik taşikardi ve VA iletimli VT (el kitabı Şekil 9c). His her V\'den önce ve HV sinüstekine eşit ya da uzun değil: V\'den sonra (retrograd).',
      'Kanıt atriyal pacing ile gelir (el kitabı 7.3A): Manevralar, Atriyal overdrive (HRA, TCL − 20 = 360 ms). Atriyum 360 ms\'de yakalanır, V-V 380 ms\'de kalır, uyarılar düğümde bloke olur (retrograd VT dalgaları düğümü gizli olarak refrakter tutar) ve pacing bitince VT aynı VA ile sürer: atriyumlar taşikardiden dissosiye edildi, mekanizmanın parçası değil. Tanı VT, nadir istisnalarla. 1:1 AV iletimli SVT\'de V\'ler 360 ms\'yi izlerdi.',
      'Destekler ama kanıtlamaz (el kitabı 7.3A): atriyumdan değil ventrikülden indüklenmesi, QRS\'in dal bloğu ya da preeksitasyon için çok atipik olması ve adenozine yanıt vermemesi. Adenozin bolusu burada birkaç saniye retrograd VA blok yapar (sinüs P\'leri dissosiye olarak görünür) ve VT değişmeden sürer; adenozinle sonlanmak RVOT VT\'de kuraldır (el kitabı 7.4B).',
      'Pace ile sonlandırma, RV apeksten entrainment (PPI−TCL > 30 ms) ve kardiyoversiyon skar VT\'deki gibidir. Retrograd hızlı yol ERP\'si (250 ms) ve VA öğretim değeridir; el kitabı sayı vermez.'
    ] },
    en: { name: 'Scar VT with 1:1 retrograde VA conduction', hints: [
      'RV S1 600 + S2 280 + S3 260 induces it (the same circuit as the scar VT): wide QRS, cycle ~380 ms. The VT induction protocol stops at stage 2 with a sustained monomorphic VT.',
      'A concentric A follows every QRS: a retrograde His after the V, then the His A earliest, CS 9-10 to 1-2, the HRA last; VA ~100 ms, 1:1. The VT conducts back to the atria over the AV node; the sinus P waves are suppressed and there is no AV dissociation.',
      '1:1 VA does not exclude VT: in at least two thirds of VTs retrograde conduction is absent and VA dissociation is seen, but not in this case. With a wide QRS and concentric atrial activation the differential is aberrant SVT, antidromic tachycardia and VT with VA conduction (Handbook Figure 9c). The His is not before every V with an HV equal to or longer than the sinus HV: it follows the V (retrograde).',
      'Proof comes from atrial pacing (Handbook 7.3A): Maneuvers, Atrial overdrive (HRA, TCL − 20 = 360 ms). The atrium is captured at 360 ms, the V-V stays at 380 ms, the stimuli block in the node (the retrograde VT waves keep it refractory, concealed) and after pacing the VT runs on with the same VA: the atria were dissociated from the tachycardia and are not part of its mechanism. The diagnosis is VT, with rare exceptions. In an SVT with 1:1 AV conduction the V would follow the 360 ms.',
      'Supportive but not proof (Handbook 7.3A): induction from the ventricle but not the atrium, a QRS highly atypical for bundle branch block or pre-excitation, and no response to adenosine. An adenosine bolus here blocks the retrograde VA for a few seconds (sinus P waves appear, dissociated) while the VT runs on unchanged; termination by adenosine is the rule in RVOT VT (Handbook 7.4B).',
      'Pace-termination, entrainment from the RV apex (PPI−TCL > 30 ms) and cardioversion are as in the scar VT. The retrograde fast pathway ERP (250 ms) and the VA are teaching values; the handbook gives no numbers.'
    ] }
  })
});
