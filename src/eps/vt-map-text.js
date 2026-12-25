// Text of the VT functional mapping workbenches (vt-map-tools.js).
export const VT_MAP_TEXT = {
  tr: {
    lab: { title: 'Skar VT: fonksiyonel haritalama laboratuvarı', intro: 'Sabit voltaj haritası kritik bölgeyi her zaman göstermez. Uyarı ile dokunun davranışını sınayın.' },
    tabs: { deep: 'DeEP', twgp: 'Global yakalamasız sonlanma', hidden: 'Gizli substrat', voltage: 'Voltaj haritası güvenilirliği' },
    channels: { surf: 'Yüzey', map: 'Harita kat.', rva: 'RVA' },
    time: 'zaman (ms)',
    caution: 'Dikkat',
    deep: {
      title: 'DeEP: azalan aralıkla geciken potansiyel',
      intro: 'RV’den S1 (600 ms) dizisi verin, ardından tek S2 ekleyin. Geç potansiyel S2 sonrası belirgin gecikiyorsa veya bloke oluyorsa DeEP’tir.',
      how: [
        'Geç potansiyellerin (LP) hepsi kritik değildir; çoğu seyirci kanaldır.',
        'DeEP, iletim hızı restitüsyonu ve skar kanalındaki zikzak iletimle ortaya çıkar. Bu davranış istmusta belirgindir (Jackson 2015).',
        'Çok merkezli çalışmada DeEP’in istmus için özgüllüğü 0,97, LP’nin 0,82 idi; duyarlılık ikisinde de yaklaşık 0,6 idi (Porta-Sánchez 2018).'
      ],
      sites: { isthmus: 'Bölge 1', isthmusQuiet: 'Bölge 2', bystander: 'Bölge 3', border: 'Bölge 4' },
      coupling: 'S2 kuplaj aralığı',
      couplingOut: (c) => `${c} ms`,
      readout: { s1: 'S1 → potansiyel', s2: 'S2 → potansiyel', delay: 'Gecikme', late: 'Geç potansiyel mi?' },
      blocked: 'blok',
      yes: 'evet', no: 'hayır',
      readings: {
        tp: 'DeEP var ve bölge istmus. Hedef alınabilir.',
        fn: 'Belirgin gecikme yok. Bu bölge istmus olabilir; DeEP’in duyarlılığı sınırlıdır. Kuplajı kısaltın ve haritalamanın diğer verilerine bakın.',
        fp: 'DeEP var ama bölge istmus değil.',
        tn: 'Geç potansiyel var ama gecikmiyor: büyük olasılıkla seyirci kanal.',
        notLate: 'Potansiyel geç değil. DeEP testi bu bölgede anlamlı değildir.',
        deepSeen: 'DeEP var: potansiyel S2 sonrası belirgin gecikti veya bloke oldu. İstmus için özgüllüğü yüksektir (0,97).',
        lpStatic: 'Geç potansiyel var ama belirgin gecikmiyor. Seyirci kanal olabilir; DeEP yokluğu istmusu dışlamaz.'
      },
      threshold: 'Bu modelde ≥ 10 ms gecikme veya blok DeEP olarak çizilir.',
      truthBtn: 'Bölgenin gerçek rolünü göster',
      roles: { isthmus: 'Gerçek rol: istmus', bystander: 'Gerçek rol: seyirci kanal', border: 'Gerçek rol: sınır bölge, geç potansiyel yok' },
      pitfalls: ['S2 kuplajı çok uzunsa istmustaki potansiyel de gecikmez. Kuplajı ventrikül refrakter süresine yaklaştırın.', 'Uyarı yeri devreye uzaksa dalga kanala farklı yönden girer; yanıt değişebilir.']
    },
    twgp: {
      title: 'Global yayılım olmadan sonlanma',
      intro: 'VT sırasında harita kateterinden tek uyarı verin. Uyarı QRS oluşturmadan VT’yi sonlandırıyorsa bölge istmus olabilir.',
      how: [
        'Katsume 2024: sonlandıran uyarı her olguda QRS’ten hemen önce veya QRS ile eş zamanlı düştü. Bazı olgularda yerel yakalama görüldü, ama QRS oluşmadı.',
        'Bu yanıt, elektrogram veya pace haritasının kaçırdığı bir istmusu gösterebilir.',
        'Bogun 2006: gizli entrainment bölgelerinde, uyarı-QRS = EGM-QRS eşleşmesi global yakalamasız sonlanmadan daha iyi ayırt etti. Sonlanmayı tek ölçüt olarak kullanmayın.'
      ],
      sites: { isthmus: 'Bölge A', bystander: 'Bölge B', outerLoop: 'Bölge C', remote: 'Bölge D' },
      timing: 'Uyarı zamanı, VT QRS başlangıcına göre',
      timingOut: (t) => `${t > 0 ? '+' : ''}${t} ms`,
      window: 'Katsume penceresi (QRS’ten hemen önce veya eş zamanlı)',
      readout: { egmQrs: 'EGM-QRS', stimQrs: 'Uyarı-QRS', outcome: 'Sonuç' },
      outcomes: {
        twgp: 'VT sonlandı, uyarı QRS oluşturmadı',
        concealed: 'Aynı QRS erken geldi (gizli yakalama), VT sürüyor',
        localOnly: 'Yerel yakalama, QRS ve VT değişmedi',
        globalReset: 'Uyarı farklı bir QRS oluşturdu, VT sıfırlandı',
        globalOnly: 'Uyarı farklı bir QRS oluşturdu, VT etkilenmedi',
        noCapture: 'Yakalama yok (doku refrakter)'
      },
      readings: {
        twgp: 'Global yayılım olmadan sonlanma: istmus için güçlü bir işarettir. Sinüs ritminde bu bölgeyi pace map ve substrat işaretleriyle doğrulayın.',
        concealed: 'Uyarı-QRS, EGM-QRS ile eşit: korunan istmus için en iyi ölçüt (Bogun 2006).',
        localOnly: 'Uyarı yerel dokuyu yakaladı ama devreye girmedi: seyirci kanal.',
        globalReset: 'QRS değişti: devrenin dış döngüsü veya istmus dışı bölge.',
        globalOnly: 'Uyarı devreden bağımsız bir QRS oluşturdu: devreden uzak bölge.',
        noCapture: 'Uyarı refrakter dokuya düştü. Zamanı değiştirin.'
      },
      pitfalls: ['Sonlanma kendiliğinden de olabilir. Tekrarlanabilirliği gösterin.', 'Sonlanma sonrası ilk sinüs atımını VT QRS’i ile karıştırmayın.']
    },
    hidden: {
      title: 'Gizli substrat: RV ekstra uyarı ve unipolar voltaj',
      intro: 'Küçük veya transmural olmayan skarda kritik potansiyel normal voltajlı bir bölgede uzak alan sinyalinin içinde gizlenebilir.',
      how: [
        'Sinüs ritminde ve RV pacing’de yakın alan potansiyeli uzak alan sinyalinin içinde kalabilir.',
        'Kısa kuplajlı RV ekstra uyarı (RVE) yakın alan potansiyelini geciktirir ve ayırır. de Riva 2018: bu gizli substratın hedeflenmesi sonuçları iyileştirdi.',
        'Endokardiyal unipolar voltaj daha geniş bir alanı görür. LV için normal sınır > 8,27 mV’dir; düşük unipolar bölge karşı taraftaki epikardiyal substratı gösterebilir (Hutchinson 2011).'
      ],
      sites: { healthy: 'Bölge 1', hidden: 'Bölge 2', epicardial: 'Bölge 3', overt: 'Bölge 4' },
      rhythms: { sinus: 'Sinüs ritmi', rv: 'RV pacing 500 ms', rve: 'RV ekstra uyarı' },
      readout: { bip: 'Bipolar', uni: 'Unipolar', bipClass: 'Bipolar sınıf', near: 'Ayrık yakın alan potansiyeli' },
      classes: { scar: 'yoğun skar', border: 'sınır bölge', normal: 'normal' },
      yes: 'görünüyor', no: 'görünmüyor',
      readings: {
        normal: 'Bipolar ve unipolar voltaj normal, ayrık potansiyel yok.',
        masked: 'Voltaj normal görünüyor. Yakın alan potansiyeli uzak alan sinyalinin içinde olabilir. RV ekstra uyarıyı deneyin.',
        nearVisible: 'Ayrık yakın alan potansiyeli görülüyor.',
        unmasked: 'RV ekstra uyarı gecikmeli bir yakın alan potansiyelini ortaya çıkardı: gizli substrat. Hedef olabilir.',
        uniLow: 'Bipolar normal, endokardiyal unipolar düşük: karşı taraftaki epikardiyal veya intramural substratı düşünün.',
        lowVoltage: 'Düşük bipolar voltaj, ayrık potansiyel yok.',
        overtLp: 'Düşük voltaj ve geç potansiyel: açık substrat.'
      },
      pitfalls: ['Unipolar eşik bölgeye ve kateter temasına bağlıdır. Tek bir noktaya göre karar vermeyin.', 'Ekstra uyarı kuplajı yeterince kısa değilse gecikme ortaya çıkmaz.']
    },
    voltage: {
      title: 'Voltaj haritası ne kadar güvenilir?',
      intro: 'Bipolar voltaj yalnız dokuya bağlı değildir. Elektrot aralığı, uç boyutu ve dalga cephesinin açısı amplitüdü değiştirir.',
      how: [
        'Sağlıklı dokuda amplitüd elektrot aralığıyla artar ve yaklaşık 4 mm’de plato yapar.',
        'Hastalıklı dokuda amplitüd platosuz artar ve dalga cephesinin açısına daha duyarlıdır.',
        'İntramural skar, küçük aralıklı bipollerde sağlıklı dokudan daha zor ayrılır (Beheshti 2018). Dar kanal, geniş görüş alanlı kateterde skar gibi görünebilir.'
      ],
      tissue: 'Doku',
      tissues: { healthy: 'Sağlıklı miyokard', thinScar: 'İnce, yamalı skar', intramural: 'İntramural skar', channel: 'Skar içinde dar kanal' },
      spacing: 'Elektrot aralığı',
      angle: 'Dalga cephesi açısı (bipol eksenine göre)',
      tip: 'Uç boyutu',
      tips: { micro: 'Mikro elektrot (1 mm)', standard: 'Standart uç (3,5 mm)' },
      readout: { v: 'Bipolar amplitüd', cls: 'Harita sınıfı (0,5 / 1,5 mV)', truth: 'Gerçek doku' },
      classes: { scar: 'yoğun skar', border: 'sınır bölge', normal: 'normal' },
      truths: { normal: 'normal', border: 'hastalıklı', abnormal: 'hastalıklı (intramural)', channel: 'korunan kanal' },
      readings: {
        ok: 'Harita sınıfı gerçek dokuyla uyumlu.',
        falseLow: 'Sağlıklı doku düşük voltajlı göründü. Kateter teması ve aralık ayarını kontrol edin.',
        angleOrSpacingLow: 'Hastalıklı doku yoğun skar gibi göründü. Dalga cephesi bipole dik geliyor veya aralık küçük. Başka bir yönden aktivasyonla haritayı tekrarlayın.',
        intramuralMissed: 'İntramural skar bipolar haritada normal görünüyor. Unipolar voltaja ve görüntülemeye bakın.',
        channelHidden: 'Korunan kanal yoğun skar gibi göründü. Küçük elektrotlu ve dar aralıklı bir kateterle haritalayın.'
      },
      chart: 'Amplitüd ve elektrot aralığı (seçili doku, açı ve uç)',
      chartAxis: 'Elektrot aralığı (mm)',
      pitfalls: ['Farklı kateterlerin haritalarını aynı eşiklerle karşılaştırmayın.', 'Voltaj eşikleri 0,5 ve 1,5 mV, standart kateter ve sinüs ritmi için kabul edilen değerlerdir.']
    },
    source: 'Kaynaklar: Jackson 2015; Porta-Sánchez 2018; Katsume 2024; Bogun 2006; de Riva 2018; Hutchinson 2011; Beheshti 2018. Değerler bu sonuçlara göre tasarlanmış öğretim değerleridir.'
  },
  en: {
    lab: { title: 'Scar VT: functional mapping laboratory', intro: 'A static voltage map does not always show the critical site. Test the behaviour of the tissue with pacing.' },
    tabs: { deep: 'DeEP', twgp: 'Termination without global capture', hidden: 'Hidden substrate', voltage: 'Voltage map fidelity' },
    channels: { surf: 'Surface', map: 'Map cath.', rva: 'RVA' },
    time: 'time (ms)',
    caution: 'Caution',
    deep: {
      title: 'DeEP: the potential that delays with a shorter interval',
      intro: 'Give an S1 drive (600 ms) from the RV, then add one S2. If the late potential delays clearly or blocks after S2, it is a DeEP.',
      how: [
        'Not all late potentials (LP) are critical; most are bystander channels.',
        'A DeEP comes from conduction velocity restitution and zigzag conduction in a scar channel. This behaviour is clear at the isthmus (Jackson 2015).',
        'In a multicentre study, DeEP specificity for the isthmus was 0.97 vs 0.82 for LP; sensitivity was about 0.6 for both (Porta-Sánchez 2018).'
      ],
      sites: { isthmus: 'Site 1', isthmusQuiet: 'Site 2', bystander: 'Site 3', border: 'Site 4' },
      coupling: 'S2 coupling interval',
      couplingOut: (c) => `${c} ms`,
      readout: { s1: 'S1 → potential', s2: 'S2 → potential', delay: 'Delay', late: 'Late potential?' },
      blocked: 'block',
      yes: 'yes', no: 'no',
      readings: {
        tp: 'DeEP present and the site is the isthmus. It can be a target.',
        fn: 'No clear delay. This site can still be the isthmus; DeEP sensitivity is limited. Shorten the coupling and look at the other mapping data.',
        fp: 'DeEP present, but the site is not the isthmus.',
        tn: 'Late potential present, but it does not delay: most likely a bystander channel.',
        notLate: 'The potential is not late. The DeEP test has no meaning at this site.',
        deepSeen: 'DeEP present: the potential delayed clearly or blocked after S2. Its specificity for the isthmus is high (0.97).',
        lpStatic: 'Late potential present, but it does not delay clearly. It can be a bystander channel; no DeEP does not exclude the isthmus.'
      },
      threshold: 'In this model a delay of ≥ 10 ms or block is drawn as a DeEP.',
      truthBtn: 'Show the true role of the site',
      roles: { isthmus: 'True role: isthmus', bystander: 'True role: bystander channel', border: 'True role: border zone, no late potential' },
      pitfalls: ['If the S2 coupling is too long, the isthmus potential does not delay either. Bring the coupling close to the ventricular refractory period.', 'If the pacing site is far from the circuit, the wave enters the channel from another direction; the response can change.']
    },
    twgp: {
      title: 'Termination without global propagation',
      intro: 'Give one stimulus from the mapping catheter during VT. If the stimulus stops the VT without a QRS, the site can be the isthmus.',
      how: [
        'Katsume 2024: the terminating stimulus fell immediately before or with the QRS in every case. Some cases showed local capture but no QRS.',
        'This response can show an isthmus that electrogram or pace mapping missed.',
        'Bogun 2006: at concealed entrainment sites, a stimulus-QRS that matches the EGM-QRS discriminated better than termination without global capture. Do not use termination as the only criterion.'
      ],
      sites: { isthmus: 'Site A', bystander: 'Site B', outerLoop: 'Site C', remote: 'Site D' },
      timing: 'Stimulus time relative to the VT QRS onset',
      timingOut: (t) => `${t > 0 ? '+' : ''}${t} ms`,
      window: 'Katsume window (immediately before or with the QRS)',
      readout: { egmQrs: 'EGM-QRS', stimQrs: 'Stimulus-QRS', outcome: 'Result' },
      outcomes: {
        twgp: 'VT stopped, the stimulus made no QRS',
        concealed: 'The same QRS came early (concealed capture), VT continues',
        localOnly: 'Local capture, QRS and VT unchanged',
        globalReset: 'The stimulus made a different QRS, VT reset',
        globalOnly: 'The stimulus made a different QRS, VT not affected',
        noCapture: 'No capture (tissue refractory)'
      },
      readings: {
        twgp: 'Termination without global propagation: a strong marker of the isthmus. Confirm this site in sinus rhythm with pace mapping and substrate markers.',
        concealed: 'Stimulus-QRS equals EGM-QRS: the best criterion for a protected isthmus (Bogun 2006).',
        localOnly: 'The stimulus captured local tissue but did not enter the circuit: bystander channel.',
        globalReset: 'The QRS changed: outer loop of the circuit or a site outside the isthmus.',
        globalOnly: 'The stimulus made a QRS independent of the circuit: a site far from the circuit.',
        noCapture: 'The stimulus fell on refractory tissue. Change the timing.'
      },
      pitfalls: ['VT can also stop by itself. Show that the response repeats.', 'Do not take the first sinus beat after termination for a VT QRS.']
    },
    hidden: {
      title: 'Hidden substrate: RV extrastimulus and unipolar voltage',
      intro: 'In a small or non-transmural scar, the critical potential can hide inside the far-field signal at a site with normal voltage.',
      how: [
        'In sinus rhythm and RV pacing, the near-field potential can stay inside the far-field signal.',
        'A short-coupled RV extrastimulus (RVE) delays the near-field potential and separates it. de Riva 2018: targeting this hidden substrate improved outcomes.',
        'Endocardial unipolar voltage sees a larger area. The normal LV limit is > 8.27 mV; a low unipolar area can show epicardial substrate on the other side (Hutchinson 2011).'
      ],
      sites: { healthy: 'Site 1', hidden: 'Site 2', epicardial: 'Site 3', overt: 'Site 4' },
      rhythms: { sinus: 'Sinus rhythm', rv: 'RV pacing 500 ms', rve: 'RV extrastimulus' },
      readout: { bip: 'Bipolar', uni: 'Unipolar', bipClass: 'Bipolar class', near: 'Separate near-field potential' },
      classes: { scar: 'dense scar', border: 'border zone', normal: 'normal' },
      yes: 'visible', no: 'not visible',
      readings: {
        normal: 'Bipolar and unipolar voltage normal, no separate potential.',
        masked: 'The voltage looks normal. A near-field potential can be inside the far-field signal. Try an RV extrastimulus.',
        nearVisible: 'A separate near-field potential is visible.',
        unmasked: 'The RV extrastimulus showed a delayed near-field potential: hidden substrate. It can be a target.',
        uniLow: 'Bipolar normal, endocardial unipolar low: think of epicardial or intramural substrate on the other side.',
        lowVoltage: 'Low bipolar voltage, no separate potential.',
        overtLp: 'Low voltage and a late potential: overt substrate.'
      },
      pitfalls: ['The unipolar limit depends on the region and catheter contact. Do not decide from one point.', 'If the extrastimulus coupling is not short enough, no delay appears.']
    },
    voltage: {
      title: 'How reliable is the voltage map?',
      intro: 'Bipolar voltage does not depend on the tissue alone. Electrode spacing, tip size and the wavefront angle change the amplitude.',
      how: [
        'In healthy tissue the amplitude rises with electrode spacing and plateaus near 4 mm.',
        'In diseased tissue the amplitude rises without a plateau and depends more on the wavefront angle.',
        'Intramural scar is harder to separate from healthy tissue with small-spaced bipoles (Beheshti 2018). A narrow channel can look like scar on a catheter with a wide field of view.'
      ],
      tissue: 'Tissue',
      tissues: { healthy: 'Healthy myocardium', thinScar: 'Thin, patchy scar', intramural: 'Intramural scar', channel: 'Narrow channel in scar' },
      spacing: 'Electrode spacing',
      angle: 'Wavefront angle (to the bipole axis)',
      tip: 'Tip size',
      tips: { micro: 'Micro electrode (1 mm)', standard: 'Standard tip (3.5 mm)' },
      readout: { v: 'Bipolar amplitude', cls: 'Map class (0.5 / 1.5 mV)', truth: 'True tissue' },
      classes: { scar: 'dense scar', border: 'border zone', normal: 'normal' },
      truths: { normal: 'normal', border: 'diseased', abnormal: 'diseased (intramural)', channel: 'protected channel' },
      readings: {
        ok: 'The map class agrees with the true tissue.',
        falseLow: 'Healthy tissue looked low-voltage. Check catheter contact and spacing.',
        angleOrSpacingLow: 'Diseased tissue looked like dense scar. The wavefront comes perpendicular to the bipole or the spacing is small. Map again with activation from another direction.',
        intramuralMissed: 'Intramural scar looks normal on the bipolar map. Look at unipolar voltage and imaging.',
        channelHidden: 'The protected channel looked like dense scar. Map with a small-electrode, narrow-spaced catheter.'
      },
      chart: 'Amplitude against electrode spacing (selected tissue, angle and tip)',
      chartAxis: 'Electrode spacing (mm)',
      pitfalls: ['Do not compare maps from different catheters with the same cut-offs.', 'The 0.5 and 1.5 mV cut-offs are accepted for a standard catheter in sinus rhythm.']
    },
    source: 'Sources: Jackson 2015; Porta-Sánchez 2018; Katsume 2024; Bogun 2006; de Riva 2018; Hutchinson 2011; Beheshti 2018. Values are teaching values designed to match these results.'
  }
};

export const VT_MAP_LINKS = Object.freeze({
  deep: Object.freeze([['Jackson 2015', 'https://doi.org/10.1161/CIRCEP.115.003083'], ['Porta-Sánchez 2018', 'https://doi.org/10.1016/j.jacep.2017.12.005']]),
  twgp: Object.freeze([['Katsume 2024', 'https://doi.org/10.1016/j.jacep.2024.08.004'], ['Bogun 2006', 'https://doi.org/10.1016/j.hrthm.2005.09.014']]),
  hidden: Object.freeze([['de Riva 2018', 'https://doi.org/10.1016/j.jacep.2018.01.013'], ['Hutchinson 2011', 'https://doi.org/10.1161/CIRCEP.110.959957']]),
  voltage: Object.freeze([['Beheshti 2018', 'https://doi.org/10.1016/j.compbiomed.2018.07.011']])
});
