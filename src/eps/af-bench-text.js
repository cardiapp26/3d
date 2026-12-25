// Text of the AF/flutter endpoint workbenches (af-bench-tools.js).
export const AF_BENCH_TEXT = {
  tr: {
    lab: { title: 'AF ve flutter: ablasyon sonlanma noktaları laboratuvarı', intro: 'Hat veya izolasyon tamam mı? Kalan sinyalin kaynağını ve blokun gerçek olup olmadığını manevrayla gösterin.' },
    tabs: { pv: 'PV giriş bloku ve uzak alan', pw: 'Posterior duvar izolasyonu', ml: 'Perimitral hat bloku' },
    caution: 'Dikkat',
    time: 'zaman (ms, P başlangıcı = 0)',
    pv: {
      title: 'Ablasyon sonrası PV içinde kalan sinyal: ven mi, komşu yapı mı?',
      intro: 'Ven, gerçek durum ve uyarı yerini seçin. Kalan sinyal komşu yapının uyarısıyla birlikte hareket ediyorsa uzak alan sinyalidir.',
      how: [
        'LAA’nın arka duvarı tüm LSPV kayıtlarına, alt lateral LA LIPV kayıtlarının %80’ine, SVC ise RSPV kayıtlarının %23’üne uzak alan sinyali verir (Shah 2009).',
        'RSPV’de SVC kaynaklı sinyal P başlangıcından ortalama 17 ms sonra gelir; en erken RSPV potansiyeli 52 ms’dir. 30 ms’den erken sinyal SVC kaynaklıdır (Shah 2006).',
        'Komşu yapıyı uyarın: uzak alan sinyali uyarı artefaktına yaklaşır veya içinde kaybolur. PV potansiyeli geç kalır.'
      ],
      veins: { lspv: 'LSPV', lipv: 'LIPV', rspv: 'RSPV' },
      states: { isolated: 'Gerçek: izole', gap: 'Gerçek: boşluk var' },
      pacings: { sinus: 'Sinüs ritmi', neighbour: 'Komşu yapıdan uyarı' },
      neighbours: { laa: 'LAA', lowLat: 'Alt lateral LA', svc: 'SVC' },
      channels: { surf: 'Yüzey P', nb: 'Komşu', pv: 'PV (halka)' },
      readout: { far: 'Uzak alan sinyali', pv: 'PV potansiyeli', neighbour: 'Komşu yapı' },
      none: 'yok',
      readings: {
        twoComponents: 'İki bileşen var: geç ve keskin bileşen PV potansiyeli olabilir. Komşu yapıyı uyararak ayırın.',
        svcTiming: 'Tek sinyal P başlangıcından 30 ms’den erken: SVC kaynaklı uzak alan sinyali. Ek ablasyon gerekmez.',
        unclear: 'Tek, künt sinyal var. Kaynağı belirsiz; komşu yapıyı uyarın.',
        farOnly: 'Kalan sinyal uyarıyla birlikte hareket etti: uzak alan sinyali. Ven izole.',
        gap: 'Uyarıdan bağımsız geç ve keskin bir sinyal kaldı: PV potansiyeli. Giriş bloku yok; boşluğu arayın.'
      },
      pitfalls: ['Uzak alan sinyali için gereksiz ablasyon PV darlığı veya frenik sinir hasarı riskini artırır.', 'Giriş bloku yanında çıkış blokunu da gösterin.']
    },
    pw: {
      title: 'Posterior duvar izolasyonunu doğrulama',
      intro: 'Lezyon setini ve testi seçin. Giriş testinde sinüs veya KS uyarısında duvardaki sinyale, çıkış testinde duvar içinden yüksek çıkışlı uyarıya bakın.',
      how: [
        'İzolasyon kanıtı: duvarda bağımsız (disosiye) potansiyeller veya elektriksel sessizlik ile birden fazla noktadan 10 mA uyarıda yakalama olmaması (Davies 2015).',
        'Çıkış bloku: duvar içinde yerel yakalama var, ama LA’ya iletim yok.',
        'Box set üzerinden yavaş iletim izolasyon değildir. Davies 2015’te bir hastada KS’den duvara iletim yaklaşık 200 ms idi.'
      ],
      lesions: { isolated: 'İzole duvar', roofGap: 'Tavan hattında boşluk', silent: 'Tüm duvar ablate (sessiz)', slow: 'Hatta yavaş iletim' },
      tests: { entrance: 'Giriş testi', exit: 'Çıkış testi (10 mA)' },
      readout: { signal: 'Duvardaki sinyal', delay: 'KS → duvar', capture: 'Uyarı yanıtı' },
      signals: { dissociated: 'bağımsız potansiyeller', conducted: 'LA ile bağlı', none: 'sinyal yok', delayed: 'gecikmeli ama bağlı' },
      captures: { localOnly: 'yerel yakalama, LA’ya iletim yok', laCapture: 'LA yakalandı', noCapture: 'yakalama yok', laCaptureLate: 'LA geç yakalandı' },
      readings: {
        entranceDissociated: 'Bağımsız potansiyeller: giriş bloku. İzolasyonun güçlü kanıtı.',
        entranceGap: 'Duvar sinyali LA ile bağlı: giriş bloku yok. Boşluğu arayın.',
        entranceSilent: 'Sinyal yok. Bu tek başına blok kanıtı değildir; çıkış testini yapın.',
        entranceSlow: 'Gecikmeli ama bağlı sinyal: yavaş iletim. İzolasyon tamam değil.',
        exitBlock: 'Yerel yakalama var, LA’ya iletim yok: çıkış bloku.',
        exitGap: 'LA yakalandı: çıkış bloku yok.',
        exitNoCapture: 'Yakalama yok: duvar sessiz. Birden fazla noktadan 10 mA ile yakalama yoksa duvar etkin biçimde izoledir; tek noktada yakalamama yetmez.',
        exitSlow: 'LA geç yakalandı: hatta yavaş iletim. Çıkış bloku yok.'
      },
      pitfalls: ['Uyarı yerinin duvar içinde olduğunu ve katetere temasın iyi olduğunu doğrulayın.', 'Yüksek çıkışlı uyarı komşu LA’yı doğrudan yakalayabilir; yanıtı dikkatli okuyun.']
    },
    ml: {
      title: 'Ön mitral hat: blok ne zaman tamam?',
      intro: 'Hat durumunu değiştirin. KS ağzından LAA’ya iletim süresine, LAA aktivasyon sırasına ve diferansiyel uyarıya bakın.',
      how: [
        'Huemer 2015: hat üzerinden iletim süresi bloktan önce 59 ± 21 ms, bloktan sonra 163 ± 43 ms idi.',
        'Blok anında KS ağzı → LAA süresi en az 50 ms birden arttı ve LAA’daki aktivasyon sırası değişti.',
        'Diferansiyel uyarı: hatta yakın ve daha uzak noktadan uyarın. Blokta uzak nokta karşı tarafa daha kısa sürede ulaşır, çünkü dalga hattın ucundan dolaşır.'
      ],
      states: { open: 'Hat açık', slowGap: 'Hatta yavaş boşluk', block: 'Tam blok' },
      readout: { time: 'KS ağzı → LAA', jump: 'Başlangıca göre artış', sequence: 'LAA aktivasyon sırası', near: 'Yakın noktadan uyarı → KS ağzı', far: 'Uzak noktadan uyarı → KS ağzı' },
      sequences: { normal: 'olağan', reversed: 'değişti' },
      readings: {
        block: 'Süre ≥ 50 ms arttı, LAA sırası değişti ve uzak nokta daha kısa sürede ulaştı: çift yönlü blok kanıtı.',
        slowGap: 'Süre arttı ama artış 50 ms’nin altında ve uzak nokta daha geç ulaşıyor: hatta yavaş iletim. Boşluğu arayın.',
        open: 'Hat açık: iletim kısa ve sıra olağan.'
      },
      chart: 'KS ağzı → LAA süresi, hat durumuna göre (ms)',
      pitfalls: ['Yavaş boşluk süreyi uzatır ve bloku taklit eder. Tek ölçüte göre karar vermeyin.', 'Blok sonrası perimitral flutter yeniden başlayabilir; hattı tekrar doğrulayın.']
    },
    source: 'Kaynaklar: Shah 2009; Shah 2006; Davies 2015; Huemer 2015. Süreler öğretim değerleridir.'
  },
  en: {
    lab: { title: 'AF and flutter: ablation endpoint laboratory', intro: 'Is the line or the isolation complete? Show the source of the remaining signal and whether the block is real with a maneuver.' },
    tabs: { pv: 'PV entrance block and far-field', pw: 'Posterior wall isolation', ml: 'Perimitral line block' },
    caution: 'Caution',
    time: 'time (ms, P onset = 0)',
    pv: {
      title: 'A signal left in the PV after ablation: vein or neighbour?',
      intro: 'Choose the vein, the true state and the pacing site. If the remaining signal moves with pacing of the neighbouring structure, it is far-field.',
      how: [
        'The posterior LAA wall gives far-field signals in all LSPV recordings, the low lateral LA in 80% of LIPV, and the SVC in 23% of RSPV recordings (Shah 2009).',
        'In the RSPV, the SVC signal comes 17 ms after P onset on average; the earliest RSPV potential is at 52 ms. A signal earlier than 30 ms is of SVC origin (Shah 2006).',
        'Pace the neighbouring structure: the far-field signal moves near the stimulus artifact or hides in it. The PV potential stays late.'
      ],
      veins: { lspv: 'LSPV', lipv: 'LIPV', rspv: 'RSPV' },
      states: { isolated: 'Truth: isolated', gap: 'Truth: gap present' },
      pacings: { sinus: 'Sinus rhythm', neighbour: 'Pacing the neighbour' },
      neighbours: { laa: 'LAA', lowLat: 'Low lateral LA', svc: 'SVC' },
      channels: { surf: 'Surface P', nb: 'Neighbour', pv: 'PV (loop)' },
      readout: { far: 'Far-field signal', pv: 'PV potential', neighbour: 'Neighbouring structure' },
      none: 'none',
      readings: {
        twoComponents: 'Two components: the late, sharp one can be a PV potential. Separate them by pacing the neighbour.',
        svcTiming: 'One signal earlier than 30 ms from P onset: far-field of SVC origin. No more ablation is necessary.',
        unclear: 'One blunt signal. Its source is not clear; pace the neighbour.',
        farOnly: 'The remaining signal moved with pacing: far-field. The vein is isolated.',
        gap: 'A late, sharp signal stayed independent of pacing: PV potential. No entrance block; look for the gap.'
      },
      pitfalls: ['Unnecessary ablation of far-field signals increases the risk of PV stenosis or phrenic nerve injury.', 'Show exit block as well as entrance block.']
    },
    pw: {
      title: 'Confirming posterior wall isolation',
      intro: 'Choose the lesion set and the test. For entrance, look at the wall signal in sinus or CS pacing; for exit, pace inside the wall at high output.',
      how: [
        'Proof of isolation: dissociated potentials in the wall, or electrical silence with no capture at 10 mA from several sites (Davies 2015).',
        'Exit block: local capture inside the wall, but no conduction to the LA.',
        'Slow conduction across the box set is not isolation. In Davies 2015, one patient had CS to wall conduction of about 200 ms.'
      ],
      lesions: { isolated: 'Isolated wall', roofGap: 'Gap in the roof line', silent: 'Whole wall ablated (silent)', slow: 'Slow conduction in the line' },
      tests: { entrance: 'Entrance test', exit: 'Exit test (10 mA)' },
      readout: { signal: 'Wall signal', delay: 'CS → wall', capture: 'Pacing response' },
      signals: { dissociated: 'dissociated potentials', conducted: 'linked to the LA', none: 'no signal', delayed: 'delayed but linked' },
      captures: { localOnly: 'local capture, no LA conduction', laCapture: 'LA captured', noCapture: 'no capture', laCaptureLate: 'LA captured late' },
      readings: {
        entranceDissociated: 'Dissociated potentials: entrance block. Strong proof of isolation.',
        entranceGap: 'The wall signal is linked to the LA: no entrance block. Look for the gap.',
        entranceSilent: 'No signal. This alone is not proof of block; do the exit test.',
        entranceSlow: 'Delayed but linked signal: slow conduction. The isolation is not complete.',
        exitBlock: 'Local capture, no conduction to the LA: exit block.',
        exitGap: 'The LA was captured: no exit block.',
        exitNoCapture: 'No capture: the wall is silent. With no capture at 10 mA from several sites the wall is effectively isolated; no capture at one site is not enough.',
        exitSlow: 'The LA was captured late: slow conduction in the line. No exit block.'
      },
      pitfalls: ['Make sure that the pacing site is inside the wall and that contact is good.', 'High-output pacing can capture the adjacent LA directly; read the response with care.']
    },
    ml: {
      title: 'Anterior mitral line: when is block complete?',
      intro: 'Change the state of the line. Look at the CS ostium to LAA time, the LAA activation sequence and differential pacing.',
      how: [
        'Huemer 2015: conduction time across the line was 59 ± 21 ms before and 163 ± 43 ms after block.',
        'At the moment of block, the CS ostium → LAA time jumped by at least 50 ms and the LAA activation sequence changed.',
        'Differential pacing: pace near the line and farther from it. With block, the far site reaches the other side sooner, because the wave goes around the end of the line.'
      ],
      states: { open: 'Line open', slowGap: 'Slow gap in the line', block: 'Complete block' },
      readout: { time: 'CS ostium → LAA', jump: 'Increase from baseline', sequence: 'LAA activation sequence', near: 'Pacing near the line → CS ostium', far: 'Pacing farther → CS ostium' },
      sequences: { normal: 'usual', reversed: 'changed' },
      readings: {
        block: 'The time rose by ≥ 50 ms, the LAA sequence changed and the far site arrived sooner: proof of bidirectional block.',
        slowGap: 'The time rose, but by less than 50 ms, and the far site arrives later: slow conduction in the line. Look for the gap.',
        open: 'The line is open: short conduction and the usual sequence.'
      },
      chart: 'CS ostium → LAA time by line state (ms)',
      pitfalls: ['A slow gap prolongs the time and can imitate block. Do not decide by one criterion.', 'Perimitral flutter can return after block; check the line again.']
    },
    source: 'Sources: Shah 2009; Shah 2006; Davies 2015; Huemer 2015. Times are teaching values.'
  }
};

export const AF_BENCH_LINKS = Object.freeze({
  pv: Object.freeze([['Shah 2009', 'https://doi.org/10.1093/europace/eup289'], ['Shah 2006', 'https://doi.org/10.1016/j.hrthm.2006.04.022']]),
  pw: Object.freeze([['Davies 2015', 'https://doi.org/10.4022/jafib.1194']]),
  ml: Object.freeze([['Huemer 2015', 'https://doi.org/10.1111/jce.12670']])
});
