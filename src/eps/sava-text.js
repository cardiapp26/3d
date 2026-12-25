// Text of the SA-VA workbench (sava-tool.js).
export const SAVA_TEXT = {
  tr: {
    title: 'SA-VA ve PPI-TCL: RV apeks entrainment',
    intro: 'Taşikardi sırasında RV apeksten TCL’den 10–40 ms kısa bir siklusla uyarı verin. Atriyumun uyarı siklusuna hızlandığını doğrulayın. Uyarı durunca üç aralık ölçülür: taşikardideki VA, son uyarıdan son entrained A’ya SA ve son uyarıdan ilk dönen V’ye PPI.',
    howTitle: 'Nasıl çalışır?',
    how: [
      'AVNRT’de ventrikül ile atriyum seri aktive olur: uyarı önce ventrikülü, sonra His ve AV düğümü üzerinden atriyumu uyarır. SA aralığı, taşikardideki VA’dan çok uzundur.',
      'Aksesuar yollu ORT’de atriyum yol üzerinden doğrudan aktive olur. SA, VA’ya yakındır; fark yalnız uyarı yerinden yola kadar geçen süredir.',
      'PPI-TCL, uyarı yerinin devreye uzaklığını gösterir. RV apeks ORT devresine (ventrikül devrenin parçasıdır) AVNRT devresinden daha yakındır.'
    ],
    caseLabel: 'Vaka',
    cases: {
      avnrtTypical: 'Tipik AVNRT (VA ≈ 0)', avnrtAtypical: 'Atipik AVNRT (uzun VA)', ortSeptal: 'ORT, septal yol',
      ortLeftLateral: 'ORT, sol lateral yol', pjrt: 'PJRT (dekremental yol)', at: 'Atriyal taşikardi'
    },
    diagnoses: { avnrt: 'AVNRT', ort: 'ORT (AVRT)', at: 'AT', indeterminate: 'Belirsiz' },
    pclLabel: 'Uyarı siklusu (PCL)',
    faster: 'TCL’den kısa',
    window: { ok: 'Uygun pencere (10–40 ms)', tooSlow: 'Çok yavaş: entrainment olmayabilir', tooFast: 'Çok hızlı: AV düğüm ve dekremental gecikme artar' },
    channels: { surf: 'Yüzey', hra: 'HRA', his: 'His', rva: 'RVA' },
    recording: 'Şematik kayıt: taşikardi, RVA uyarı dizisi ve dönüş siklusu. Gerçek hasta kaydı değildir.',
    time: 'zaman (ms)',
    calipers: { va: 'VA', sa: 'SA', ppi: 'PPI', tcl: 'TCL' },
    steps: { va: 'Taşikardide VA', sa: 'Son uyarı → son entrained A', ppi: 'Son uyarı → ilk dönen V (RVA)', tcl: 'Taşikardi siklusu' },
    showAll: 'Tüm kaliperleri göster', measureMode: 'Kendin ölç', reveal: 'Değerleri göster',
    readout: { va: 'VA', sa: 'SA', saVa: 'SA-VA', ppiTcl: 'PPI-TCL', deltaAh: 'ΔAH (AV düğüm gecikmesi artışı)', cppiTcl: 'Düzeltilmiş PPI-TCL', response: 'Uyarı sonrası yanıt' },
    responses: { VAV: 'V-A-V', VAAV: 'V-A-A-V' },
    criteria: {
      michaudSaVa: 'SA-VA > 85 ms → AVNRT (Michaud 2001)',
      michaudPpi: 'PPI-TCL > 115 ms → AVNRT (Michaud 2001)',
      correctedPpi: 'Düzeltilmiş PPI-TCL < 110 ms → ORT (González-Torrecilla 2006)',
      longVa: 'VA > 100 ms iken SA-VA > 110 ms AVNRT, < 50 ms septal yol, arası serbest duvar yolu (González-Torrecilla 2011)'
    },
    says: { avnrt: 'AVNRT', ort: 'ORT', septal: 'Septal yol', freeWall: 'Serbest duvar yolu', grey: 'Gri bölge' },
    criteriaTitle: 'Ölçütler',
    verdict: 'Ölçütlerin kararı', truth: 'Gerçek tanı', agree: 'Ölçütler doğru tanıyı verdi.', disagree: 'Ölçütler yanıldı. Aşağıdaki tuzağa bakın.',
    notApplicable: 'V-A-A-V yanıtı: atriyal taşikardi. SA-VA ve PPI-TCL burada yorumlanmaz.',
    pitfallsTitle: 'Bu vakadaki tuzaklar',
    pitfalls: {
      tooSlow: 'Uyarı TCL’ye çok yakın. Atriyum uyarı siklusuna hızlanmadıysa entrainment olmamıştır; ölçümler geçersizdir.',
      tooFast: 'Uyarı çok hızlı. AV düğümde ve dekremental yolda ek gecikme olur; SA ve PPI uzar. Michaud 10–40 ms aralığını kullandı.',
      vaav: 'Son entrained A’dan sonra V gelmeden yeni bir A gelir (V-A-A-V). Bu yanıt atriyal taşikardiyi gösterir. Yalancı V-A-A-V için A’nın gerçekten entrained olduğunu ve 1:1 VA iletimini doğrulayın.',
      avDelay: 'Hızlı uyarı AV düğümde gecikme yarattı ve PPI-TCL eşiği aştı. AV düğüm gecikmesi artışını çıkarın: düzeltilmiş PPI-TCL doğru sonucu verir.',
      freeWall: 'Michaud eşikleri septal yollar için türetildi. Sol serbest duvar yolu RV apeksten uzaktır; SA-VA 85 ms’yi geçebilir. Uzun VA ölçütü (50–110 ms) serbest duvar yolunu doğru gösterir. Gerekirse sol ventrikül veya bazal uyarı kullanın.',
      decremental: 'Retrograd iletimi dekremental olan yolda (PJRT) hızlı uyarı SA’yı uzatır. SA-VA ve PPI-TCL AVNRT’ye kayabilir. Uyarı siklusunu TCL’ye yakın tutun ve His-refrakter PVC gibi başka bir manevra ile doğrulayın.',
      typicalVa: 'Tipik AVNRT’de VA çok kısadır (A, QRS içindedir). VA’yı yüzey QRS başlangıcından, SA ve VA’yı aynı atriyal elektrottan ölçün.'
    },
    quiz: {
      title: 'Kendini sına: gizli vaka', start: 'Yeni gizli vaka', ask: 'Ölçümleri okuyun ve tanıyı seçin.',
      right: 'Doğru.', wrong: 'Yanlış. Gerçek tanı:', score: 'Puan'
    },
    source: 'Kaynaklar: Michaud GF ve ark. J Am Coll Cardiol 2001;38:1163-7; González-Torrecilla E ve ark. Heart Rhythm 2006;3:674-9; González-Torrecilla E ve ark. J Cardiovasc Electrophysiol 2011;22:915-21. Vaka zamanlamaları bu sonuçlara göre tasarlanmış öğretim değerleridir.'
  },
  en: {
    title: 'SA-VA and PPI-TCL: RV apex entrainment',
    intro: 'During the tachycardia, pace the RV apex at a cycle 10–40 ms shorter than the TCL. Make sure that the atrium accelerates to the pacing cycle. When pacing stops, measure three intervals: the VA in tachycardia, SA from the last stimulus to the last entrained A, and PPI from the last stimulus to the first returning V.',
    howTitle: 'How does it work?',
    how: [
      'In AVNRT the ventricle and the atrium are activated in series: the stimulus activates the ventricle, then the atrium through the His bundle and the AV node. SA is much longer than the tachycardia VA.',
      'In ORT the atrium is activated directly through the pathway. SA is close to VA; the difference is only the time from the pacing site to the pathway.',
      'PPI-TCL shows how far the pacing site is from the circuit. The RV apex is nearer to an ORT circuit (the ventricle is part of it) than to an AVNRT circuit.'
    ],
    caseLabel: 'Case',
    cases: {
      avnrtTypical: 'Typical AVNRT (VA ≈ 0)', avnrtAtypical: 'Atypical AVNRT (long VA)', ortSeptal: 'ORT, septal pathway',
      ortLeftLateral: 'ORT, left lateral pathway', pjrt: 'PJRT (decremental pathway)', at: 'Atrial tachycardia'
    },
    diagnoses: { avnrt: 'AVNRT', ort: 'ORT (AVRT)', at: 'AT', indeterminate: 'Indeterminate' },
    pclLabel: 'Pacing cycle length (PCL)',
    faster: 'shorter than the TCL',
    window: { ok: 'Correct window (10–40 ms)', tooSlow: 'Too slow: entrainment can fail', tooFast: 'Too fast: AV nodal and decremental delay increase' },
    channels: { surf: 'Surface', hra: 'HRA', his: 'His', rva: 'RVA' },
    recording: 'Schematic recording: tachycardia, RVA pacing train and return cycle. Not a patient recording.',
    time: 'time (ms)',
    calipers: { va: 'VA', sa: 'SA', ppi: 'PPI', tcl: 'TCL' },
    steps: { va: 'VA in tachycardia', sa: 'Last stimulus → last entrained A', ppi: 'Last stimulus → first returning V (RVA)', tcl: 'Tachycardia cycle length' },
    showAll: 'Show all calipers', measureMode: 'Measure yourself', reveal: 'Show the values',
    readout: { va: 'VA', sa: 'SA', saVa: 'SA-VA', ppiTcl: 'PPI-TCL', deltaAh: 'ΔAH (increase of AV nodal delay)', cppiTcl: 'Corrected PPI-TCL', response: 'Response after pacing' },
    responses: { VAV: 'V-A-V', VAAV: 'V-A-A-V' },
    criteria: {
      michaudSaVa: 'SA-VA > 85 ms → AVNRT (Michaud 2001)',
      michaudPpi: 'PPI-TCL > 115 ms → AVNRT (Michaud 2001)',
      correctedPpi: 'Corrected PPI-TCL < 110 ms → ORT (González-Torrecilla 2006)',
      longVa: 'With VA > 100 ms: SA-VA > 110 ms AVNRT, < 50 ms septal pathway, between them free wall pathway (González-Torrecilla 2011)'
    },
    says: { avnrt: 'AVNRT', ort: 'ORT', septal: 'Septal pathway', freeWall: 'Free wall pathway', grey: 'Grey zone' },
    criteriaTitle: 'Criteria',
    verdict: 'Decision of the criteria', truth: 'True diagnosis', agree: 'The criteria gave the correct diagnosis.', disagree: 'The criteria were wrong. See the pitfall below.',
    notApplicable: 'V-A-A-V response: atrial tachycardia. SA-VA and PPI-TCL are not interpreted here.',
    pitfallsTitle: 'Pitfalls in this case',
    pitfalls: {
      tooSlow: 'The pacing is too near the TCL. If the atrium did not accelerate to the pacing cycle, there was no entrainment and the measurements are not valid.',
      tooFast: 'The pacing is too fast. The AV node and a decremental pathway add delay; SA and PPI become longer. Michaud used 10–40 ms.',
      vaav: 'After the last entrained A, a new A comes before any V (V-A-A-V). This response shows an atrial tachycardia. For a pseudo V-A-A-V, make sure that the A was really entrained and that VA conduction was 1:1.',
      avDelay: 'Fast pacing added AV nodal delay and PPI-TCL crossed its cut-off. Subtract the increase of AV nodal delay: the corrected PPI-TCL gives the correct result.',
      freeWall: 'The Michaud cut-offs were derived for septal pathways. A left free wall pathway is far from the RV apex; SA-VA can be more than 85 ms. The long-VA criterion (50–110 ms) correctly shows a free wall pathway. If necessary, pace the left ventricle or the base.',
      decremental: 'With a decremental retrograde pathway (PJRT), fast pacing makes SA longer. SA-VA and PPI-TCL can move toward AVNRT. Keep the pacing cycle near the TCL and confirm with another maneuver, for example a His-refractory PVC.',
      typicalVa: 'In typical AVNRT the VA is very short (the A is inside the QRS). Measure VA from the surface QRS onset, and measure SA and VA on the same atrial electrode.'
    },
    quiz: {
      title: 'Test yourself: hidden case', start: 'New hidden case', ask: 'Read the measurements and choose the diagnosis.',
      right: 'Correct.', wrong: 'Wrong. True diagnosis:', score: 'Score'
    },
    source: 'Sources: Michaud GF et al. J Am Coll Cardiol 2001;38:1163-7; González-Torrecilla E et al. Heart Rhythm 2006;3:674-9; González-Torrecilla E et al. J Cardiovasc Electrophysiol 2011;22:915-21. Case timings are teaching values designed to match these results.'
  }
};

export const SAVA_LINKS = Object.freeze([
  Object.freeze(['Michaud 2001', 'https://doi.org/10.1016/s0735-1097(01)01480-2']),
  Object.freeze(['González-Torrecilla 2006', 'https://doi.org/10.1016/j.hrthm.2006.02.019']),
  Object.freeze(['González-Torrecilla 2011', 'https://doi.org/10.1111/j.1540-8167.2011.02020.x'])
]);
