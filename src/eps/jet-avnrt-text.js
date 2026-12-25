// Text of the JT vs AVNRT workbench (jet-avnrt-tool.js).
export const JET_TEXT = {
  tr: {
    title: 'Junctional taşikardi mi, AVNRT mi?',
    intro: 'İkisinde de VA kısadır ve taşikardi AV düğüme bağlı görünür. Ablasyon stratejisi ve AV blok riski farklıdır. İki atriyal manevrayı deneyin: overdrive pacing ve tek erken atriyal uyarı (PAC).',
    maneuvers: { overdrive: 'Atriyal overdrive pacing', pac: 'Tek PAC' },
    cases: { avnrt: 'Vaka 1', jt: 'Vaka 2', avnrtDouble: 'Vaka 3' },
    howTitle: 'Nasıl çalışır?',
    how: {
      overdrive: [
        'Atriyumu taşikardi siklusundan 10–40 ms hızlı uyarın. Her H ve V uyarı hızına çıkmalıdır (1:1 yakalama).',
        'Uyarıyı kesin. Son uyarılmış A’dan sonraki diziyi okuyun: A-H-A ise AVNRT, A-H-H-A ise junctional taşikardi (Fan 2011).',
        'Sayısal ölçüt (Wang 2016): uyarı sonrası VA − taşikardi VA < 22,55 ms ise AVNRT, > 294,9 ms ise junctional taşikardi.'
      ],
      pac: [
        'His-refrakter PAC: PAC beklenen His sırasında veya hemen sonra gelir. Sonraki His değişirse (öne gelir veya gecikirse) anterograd yavaş yol devrededir: AVNRT.',
        'Erken PAC: hemen ardından gelen His’i öne alır ve taşikardi sürerse retrograd hızlı yol devre için gerekli değildir: junctional taşikardi.',
        'Padanilam 2008: iki yanıtın özgüllüğü %100’dür. AVNRT için duyarlılık %61’dir; değişiklik olmaması AVNRT’yi dışlamaz.'
      ]
    },
    pclLabel: 'Uyarı siklusu',
    pclOut: (pcl, faster, tcl) => `${pcl} ms (TCL ${tcl} ms, ${faster} ms hızlı)`,
    pLabel: 'PAC zamanı, beklenen His’e göre',
    pOut: (p) => `${p > 0 ? '+' : ''}${p} ms`,
    zones: { early: 'Erken PAC (His’i önce yakalayabilir)', middle: 'Ara bölge (PAC düğümde gizlenir)', hisRefractory: 'His-refrakter PAC' },
    channels: { surf: 'Yüzey', hra: 'HRA', his: 'His' },
    recording: 'Şematik kayıt. Sarı: PAC ve ondan doğan aktivasyon; kırmızı H: uyarı sonrası ikinci His veya geciken His.',
    time: 'zaman (ms)',
    readout: { response: 'Uyarı sonrası dizi', vaT: 'Taşikardi VA', vaP: 'Uyarı sonrası VA', diff: 'Fark (VA uyarı sonrası − VA taşikardi)', zone: 'PAC bölgesi', next: 'Sonraki His', outcome: 'Sonuç' },
    responses: { AHA: 'A-H-A', AHHA: 'A-H-H-A' },
    nextH: (shift) => (shift < 0 ? `${-shift} ms öne geldi` : shift > 0 ? `${shift} ms gecikti` : 'zamanında'),
    outcomes: { none: 'Etki yok', advanceContinue: 'His öne geldi, taşikardi sürüyor', terminate: 'His öne geldi, taşikardi sonlandı', advanceNext: 'Sonraki His öne geldi', delayNext: 'Sonraki His gecikti' },
    readings: {
      tooSlow: 'Uyarı siklusu taşikardiye çok yakın. 1:1 yakalama ve yanıt güvenilir değildir. 10–40 ms hızlı uyarın.',
      terminated: 'Hızlı uyarı taşikardiyi sonlandırdı. Yanıt okunamaz. Daha yavaş bir siklusla tekrar deneyin (Fan 2011: 2 AVNRT’de tekrarlayan sonlanma).',
      avBlock: 'Hızlı uyarıda AV iletim 1:1 değil. His’ler uyarıya bağlanmadığı için test geçersizdir.',
      aha: 'A-H-A yanıtı ve küçük VA farkı: AVNRT. Son uyarılmış A yavaş yoldan iner, hızlı yoldan atriyuma döner.',
      ahha: 'A-H-H-A yanıtı ve çok uzun VA farkı: junctional taşikardi. Son uyarılmış A bir His oluşturur; ardından odak kendi His’ini çıkarır.',
      grey: 'Fark gri bölgede. Manevrayı tekrarlayın veya PAC yanıtına bakın.',
      perturbNext: 'His-refrakter PAC sonraki His’i değiştirdi: anterograd yavaş yol devrededir, AVNRT.',
      advanceContinue: 'Erken PAC hemen ardından gelen His’i öne aldı ve taşikardi sürdü: retrograd hızlı yol gerekli değil, junctional taşikardi.',
      terminate: 'Erken PAC His’i öne aldı ve taşikardi sonlandı. Bu yanıt AVNRT ile uyumludur, ama tek başına tanı koydurmaz.',
      hrNone: 'His-refrakter PAC sonraki His’i değiştirmedi. Junctional taşikardi ile uyumludur, ama AVNRT’yi dışlamaz (duyarlılık %61).',
      middle: 'PAC ara bölgede: düğümde gizlendi. Tanı koydurmaz.',
      none: 'Etki yok.'
    },
    verdicts: { avnrt: 'Manevranın sonucu: AVNRT', jt: 'Manevranın sonucu: junctional taşikardi', none: 'Manevranın sonucu: tanı koydurmaz' },
    reveal: 'Gerçek tanıyı göster',
    truths: { avnrt: 'AVNRT', jt: 'Junctional taşikardi' },
    truthFor: { avnrt: 'Tipik AVNRT.', jt: 'Junctional (fokal) taşikardi, 1:1 retrograd iletim.', avnrtDouble: 'Tipik AVNRT; son uyarılmış A hem hızlı hem yavaş yoldan iletildi (çift ventrikül yanıtı).' },
    match: { yes: 'Manevra doğru tanıyı verdi.', no: 'Manevra yanlış tanıyı verdi. Tuzağı okuyun.', open: 'Manevra tanı koymadı.' },
    pitfallsTitle: 'Dikkat',
    pitfalls: {
      capture: 'Uyarı sırasında her His’in uyarıyla aynı hızda olduğunu doğrulayın. Yakalama yoksa yanıt değerlendirilemez.',
      lastCaptured: 'Diziyi son yakalanan atriyal uyarıdan başlatarak okuyun. Pseudo A-H-H-A tuzağı: son uyarılmış A’yı bir sonraki dönüş A’sıyla karıştırmayın.',
      double: 'Çift ventrikül yanıtı: son uyarılmış A hem hızlı hem yavaş yoldan iner ve iki His oluşturur. A-H-H-A görünür; VA farkı da uzar (Wang 2016’daki istisna). AH aralıklarına ve dual yol kanıtına bakın.',
      sensitivity: 'His-refrakter PAC çoğu AVNRT’de sonraki His’i değiştirmez. Değişiklik olmaması junctional taşikardi tanısı koydurmaz.',
      iso: 'Junctional taşikardi sıklıkla izoproterenol altında veya yavaş yol ablasyonundan sonra görülür. Bu bağlam tanıya yardım eder ama manevranın yerini tutmaz.'
    },
    source: 'Kaynaklar: Fan R ve ark. Heart Rhythm 2011;8:840-4; Wang L ve ark. J Interv Card Electrophysiol 2016;47:293-8; Padanilam BJ ve ark. JACC 2008;52:1711-7. Zamanlamalar öğretim değerleridir.'
  },
  en: {
    title: 'Junctional tachycardia or AVNRT?',
    intro: 'Both have a short VA and look dependent on the AV node. The ablation strategy and the AV block risk are different. Try two atrial maneuvers: overdrive pacing and one premature atrial complex (PAC).',
    maneuvers: { overdrive: 'Atrial overdrive pacing', pac: 'One PAC' },
    cases: { avnrt: 'Case 1', jt: 'Case 2', avnrtDouble: 'Case 3' },
    howTitle: 'How does it work?',
    how: {
      overdrive: [
        'Pace the atrium 10–40 ms faster than the tachycardia cycle. Every H and V must go to the paced rate (1:1 capture).',
        'Stop pacing. Read the sequence after the last paced A: A-H-A is AVNRT, A-H-H-A is junctional tachycardia (Fan 2011).',
        'Numeric criterion (Wang 2016): post-pacing VA − tachycardia VA < 22.55 ms is AVNRT, > 294.9 ms is junctional tachycardia.'
      ],
      pac: [
        'His-refractory PAC: the PAC comes at the expected His or just after. If the next His changes (earlier or later), the anterograde slow pathway takes part: AVNRT.',
        'Early PAC: if it advances the His right after it and the tachycardia continues, the retrograde fast pathway is not needed: junctional tachycardia.',
        'Padanilam 2008: both responses are 100% specific. Sensitivity for AVNRT is 61%; no change does not exclude AVNRT.'
      ]
    },
    pclLabel: 'Pacing cycle',
    pclOut: (pcl, faster, tcl) => `${pcl} ms (TCL ${tcl} ms, ${faster} ms faster)`,
    pLabel: 'PAC time relative to the expected His',
    pOut: (p) => `${p > 0 ? '+' : ''}${p} ms`,
    zones: { early: 'Early PAC (can capture the His first)', middle: 'Middle zone (the PAC conceals in the node)', hisRefractory: 'His-refractory PAC' },
    channels: { surf: 'Surface', hra: 'HRA', his: 'His' },
    recording: 'Schematic recording. Yellow: the PAC and the activation it causes; red H: the second His after pacing or a delayed His.',
    time: 'time (ms)',
    readout: { response: 'Post-pacing sequence', vaT: 'Tachycardia VA', vaP: 'Post-pacing VA', diff: 'Difference (post-pacing VA − tachycardia VA)', zone: 'PAC zone', next: 'Next His', outcome: 'Result' },
    responses: { AHA: 'A-H-A', AHHA: 'A-H-H-A' },
    nextH: (shift) => (shift < 0 ? `${-shift} ms early` : shift > 0 ? `${shift} ms late` : 'on time'),
    outcomes: { none: 'No effect', advanceContinue: 'His advanced, tachycardia continues', terminate: 'His advanced, tachycardia stopped', advanceNext: 'Next His advanced', delayNext: 'Next His delayed' },
    readings: {
      tooSlow: 'The pacing cycle is too close to the tachycardia. 1:1 capture and the response are not reliable. Pace 10–40 ms faster.',
      terminated: 'Fast pacing stopped the tachycardia. The response cannot be read. Try again with a slower cycle (Fan 2011: repeated termination in 2 AVNRT).',
      avBlock: 'AV conduction is not 1:1 during fast pacing. The His is not linked to pacing, so the test is not valid.',
      aha: 'A-H-A response and a small VA difference: AVNRT. The last paced A goes down the slow pathway and back up the fast pathway.',
      ahha: 'A-H-H-A response and a very long VA difference: junctional tachycardia. The last paced A makes one His; then the focus makes its own His.',
      grey: 'The difference is in the grey zone. Repeat the maneuver or look at the PAC response.',
      perturbNext: 'The His-refractory PAC changed the next His: the anterograde slow pathway takes part, AVNRT.',
      advanceContinue: 'The early PAC advanced the His right after it and the tachycardia continued: the retrograde fast pathway is not needed, junctional tachycardia.',
      terminate: 'The early PAC advanced the His and the tachycardia stopped. This fits AVNRT, but it does not give a diagnosis alone.',
      hrNone: 'The His-refractory PAC did not change the next His. This fits junctional tachycardia, but does not exclude AVNRT (sensitivity 61%).',
      middle: 'The PAC is in the middle zone: it concealed in the node. No diagnosis.',
      none: 'No effect.'
    },
    verdicts: { avnrt: 'Result of the maneuver: AVNRT', jt: 'Result of the maneuver: junctional tachycardia', none: 'Result of the maneuver: no diagnosis' },
    reveal: 'Show the true diagnosis',
    truths: { avnrt: 'AVNRT', jt: 'Junctional tachycardia' },
    truthFor: { avnrt: 'Typical AVNRT.', jt: 'Junctional (focal) tachycardia with 1:1 retrograde conduction.', avnrtDouble: 'Typical AVNRT; the last paced A went down both the fast and the slow pathway (double ventricular response).' },
    match: { yes: 'The maneuver gave the correct diagnosis.', no: 'The maneuver gave the wrong diagnosis. Read the pitfall.', open: 'The maneuver gave no diagnosis.' },
    pitfallsTitle: 'Caution',
    pitfalls: {
      capture: 'During pacing, make sure that every His follows the paced rate. Without capture the response cannot be read.',
      lastCaptured: 'Read the sequence from the last captured atrial stimulus. Pseudo A-H-H-A trap: do not take the last paced A for the next return A.',
      double: 'Double ventricular response: the last paced A goes down both the fast and the slow pathway and makes two His potentials. It looks like A-H-H-A and the VA difference is long (the exception in Wang 2016). Look at the AH intervals and for proof of dual pathways.',
      sensitivity: 'In most AVNRT a His-refractory PAC does not change the next His. No change does not diagnose junctional tachycardia.',
      iso: 'Junctional tachycardia is often seen on isoproterenol or after slow pathway ablation. This context helps, but it does not replace the maneuver.'
    },
    source: 'Sources: Fan R et al. Heart Rhythm 2011;8:840-4; Wang L et al. J Interv Card Electrophysiol 2016;47:293-8; Padanilam BJ et al. JACC 2008;52:1711-7. Timings are teaching values.'
  }
};

export const JET_LINKS = Object.freeze([
  Object.freeze(['Fan 2011', 'https://doi.org/10.1016/j.hrthm.2011.01.011']),
  Object.freeze(['Wang 2016', 'https://doi.org/10.1007/s10840-016-0178-6']),
  Object.freeze(['Padanilam 2008', 'https://doi.org/10.1016/j.jacc.2008.08.030'])
]);
