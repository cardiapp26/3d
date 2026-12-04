/*
 * TR/EN text of the narrow QRS tachycardia task (ep-task.js). Source ids
 * refer to research/EP_FAZ_BCD_KAYNAK_STORYBOARD.md (B1-B4) and the EP
 * report list (R4, R9, R10, R12).
 */
export const TASK_TEXT = Object.freeze({
  tr: {
    heading: 'Görev: dar QRS taşikardi',
    intro: 'Olgu gizli. Taşikardi kaydını okuma sırasıyla oku, manevra uygula; her kanıt altı mekanizmaya karşı sınıflanır. Mekanizma yanıtı okuma sırası bitince açılır.',
    start: 'Yeni görev', baseline: 'Taşikardi kaydı', task: (n) => `Görev ${n}`,
    mechanisms: { 'avnrt-typical': 'Tipik AVNRT', 'avnrt-atypical': 'Atipik AVNRT', avrt: 'Ortodromik AVRT', pjrt: 'PJRT', 'focal-at': 'Fokal AT', jet: 'Kavşak taşikardisi (JET)' },
    short: { 'avnrt-typical': 'T-AVNRT', 'avnrt-atypical': 'A-AVNRT', avrt: 'AVRT', pjrt: 'PJRT', 'focal-at': 'AT', jet: 'JET' },
    states: { supports: 'destekler', against: 'aleyhine, dışlamaz', neutral: 'dışlamaz', uninterpretable: 'yorumlanamaz' },
    legend: '↑ destekler · ↓ aleyhine, dışlamaz · – dışlamaz · ? yorumlanamaz',
    kinds: { baseline: 'Taşikardi kaydı', 'his-pvc': 'His-refrakter PVC', 'v-overdrive': 'Ventriküler overdrive', 'para-his': 'Para-Hisian pacing', 'diff-v-pace': 'Diferansiyel V pacing', 'pvc-scan': 'PVC taraması' },
    evidenceHead: 'Kanıt',
    earliest: 'en erken A',
    notes: {
      shortSeptalVa: 'Septal VA 70 ms\'nin altında: ortodromik AVRT aleyhine, tipik AVNRT lehine. Sol yollu AVRT\'de ≤70 ms bildirilmiştir; AT ve nodoventriküler yollar da kısa VA verebilir (B1-B3).',
      septalVaLong: 'Septal VA 70 ms veya daha uzun: tipik AVNRT için alışılmadık (aleyhine, dışlamaz).',
      eccentric: 'En erken A distal veya orta CS\'de (eksantrik): sol serbest duvar yolu lehine. Sol AT ve atipik AVNRT\'nin sol uzantısı da eksantrik olabilir. Kavşak taşikardisi atriyumu retrograd ve konsantrik aktive eder (aleyhine).',
      hraEarliest: 'En erken A HRA\'da: septum ve anulus dışındaki bir odak (fokal AT) lehine; AVNRT, kavşak taşikardisi ve septal yolun retrograd çıkışıyla uyuşmaz.',
      csOstiumTrap: 'En erken A CS ağzında, VA uzun: PJRT, atipik AVNRT, inferior paraseptal yol ve CS ağzı AT\'si aynı en erken A\'yı verebilir. Bu kayıt ayırmaz; manevra gerekir.',
      septalEarliest: 'En erken A His bölgesinde, septal VA ≥ 70 ms: septal yol, AVNRT, para-Hisian AT ve kavşak taşikardisi bu kayıtla ayrılmaz; manevra gerekir.',
      overdriveNodal: 'PPI-TCL > 115 ms ve SA-VA > 85 ms: AVNRT lehine. Değerler septal yol karşılaştırmasından gelir; her bölge için kesin eşik değildir (R12).',
      overdrivePathway: 'PPI-TCL ≤ 115 ms ve SA-VA ≤ 85 ms: devre ventriküle yakın, yol aracılı taşikardi (AVRT, PJRT) lehine (R12).',
      overdriveMixed: 'PPI-TCL ve SA-VA farklı yönde: bu manevra iki grubu ayırmadı.'
    },
    answer: 'Mekanizma', submit: 'Yanıtla', choose: 'Seçin',
    grades: {
      correct: 'Doğru.',
      partial: 'Kısmen: PJRT de ortodromik AVRT\'dir; decremental retrograd yol (His-refrakter PVC\'de A\'nın gecikmesi) onu ayırır.',
      incorrect: 'Kayıttaki mekanizma farklı.'
    },
    reveal: (name, mechanism) => `Olgu: ${name} (${mechanism}).`,
    support: (n, m, total) => `Toplanan ${total} kanıttan ${n} tanesi doğru mekanizmayı destekledi, ${m} tanesi aleyhineydi.`,
    noSupport: 'Toplanan kanıt doğru mekanizmayı desteklemedi; ayırmak için başka manevra gerekirdi.',
    title: (n, kind) => `Görev ${n}: ${kind}`,
    limits: 'Sınıflama kaynaklardaki ölçütlerin öğretim uyarlamasıdır, tanı algoritması değildir; tek bir gözlem tanıya çevrilmez. Kaynaklar: research/EP_FAZ_BCD_KAYNAK_STORYBOARD.md.'
  },
  en: {
    heading: 'Task: narrow QRS tachycardia',
    intro: 'The case is hidden. Read the tachycardia recording in the reading order and deliver maneuvers; each piece of evidence is classified against six mechanisms. The mechanism answer opens when the reading order is complete.',
    start: 'New task', baseline: 'Tachycardia recording', task: (n) => `Task ${n}`,
    mechanisms: { 'avnrt-typical': 'Typical AVNRT', 'avnrt-atypical': 'Atypical AVNRT', avrt: 'Orthodromic AVRT', pjrt: 'PJRT', 'focal-at': 'Focal AT', jet: 'Junctional tachycardia (JET)' },
    short: { 'avnrt-typical': 'T-AVNRT', 'avnrt-atypical': 'A-AVNRT', avrt: 'AVRT', pjrt: 'PJRT', 'focal-at': 'AT', jet: 'JET' },
    states: { supports: 'supports', against: 'argues against, does not exclude', neutral: 'does not exclude', uninterpretable: 'uninterpretable' },
    legend: '↑ supports · ↓ argues against, does not exclude · – does not exclude · ? uninterpretable',
    kinds: { baseline: 'Tachycardia recording', 'his-pvc': 'His-refractory PVC', 'v-overdrive': 'Ventricular overdrive', 'para-his': 'Para-Hisian pacing', 'diff-v-pace': 'Differential V pacing', 'pvc-scan': 'PVC scan' },
    evidenceHead: 'Evidence',
    earliest: 'earliest A',
    notes: {
      shortSeptalVa: 'Septal VA below 70 ms: argues against orthodromic AVRT, favors typical AVNRT. VA of 70 ms or less has been reported in AVRT over a left-sided pathway; AT and nodoventricular pathways can also give a short VA (B1-B3).',
      septalVaLong: 'Septal VA of 70 ms or more: unusual for typical AVNRT (argues against, does not exclude).',
      eccentric: 'Earliest A on the distal or mid CS (eccentric): favors a left free wall pathway. A left AT and the leftward extension of atypical AVNRT can also be eccentric. Junctional tachycardia activates the atria retrogradely and concentrically (argues against).',
      hraEarliest: 'Earliest A on the HRA: favors a focus away from the septum and annuli (focal AT); it does not fit AVNRT, junctional tachycardia or the retrograde exit of a septal pathway.',
      csOstiumTrap: 'Earliest A at the CS ostium with a long VA: PJRT, atypical AVNRT, an inferior paraseptal pathway and a CS ostium AT can give the same earliest A. This recording does not separate them; a maneuver is needed.',
      septalEarliest: 'Earliest A in the His region with a septal VA of 70 ms or more: a septal pathway, AVNRT, a para-Hisian AT and junctional tachycardia are not separated by this recording; a maneuver is needed.',
      overdriveNodal: 'PPI-TCL above 115 ms and SA-VA above 85 ms: favors AVNRT. The values come from the septal pathway comparison and are not strict cutoffs for every zone (R12).',
      overdrivePathway: 'PPI-TCL of 115 ms or less and SA-VA of 85 ms or less: the circuit is close to the ventricle, favoring a pathway-mediated tachycardia (AVRT, PJRT) (R12).',
      overdriveMixed: 'PPI-TCL and SA-VA point in different directions: this maneuver did not separate the two groups.'
    },
    answer: 'Mechanism', submit: 'Answer', choose: 'Choose',
    grades: {
      correct: 'Correct.',
      partial: 'Partly: PJRT is also an orthodromic AVRT; the decremental retrograde pathway (the A delayed by a His-refractory PVC) sets it apart.',
      incorrect: 'The recorded mechanism is different.'
    },
    reveal: (name, mechanism) => `Case: ${name} (${mechanism}).`,
    support: (n, m, total) => `Of ${total} pieces of evidence, ${n} supported the correct mechanism and ${m} argued against it.`,
    noSupport: 'The evidence gathered did not support the correct mechanism; another maneuver was needed to separate it.',
    title: (n, kind) => `Task ${n}: ${kind}`,
    limits: 'The classification is a teaching adaptation of published criteria, not a diagnostic algorithm; no single observation becomes a diagnosis. Sources: research/EP_FAZ_BCD_KAYNAK_STORYBOARD.md.'
  }
});

/*
 * TR/EN text of the reading order (ep-task.js readingOrder; Handbook 9.1 by G. J. Klein, 9.2 differential
 * lists, 9.3 normal values). fact(f, label): what the strip shows for a step, from the measured facts;
 * needs: what a chosen option would require (the reason given for a wrong answer).
 */
const kindsTr = { pacingStarts: 'uyarı başlıyor', pacingEnds: 'uyarı bitiyor', qrs: 'QRS değişiyor', av: 'A:V değişiyor' };
const kindsEn = { pacingStarts: 'pacing starts', pacingEnds: 'pacing ends', qrs: 'QRS changes', av: 'A:V changes' };
const changeTr = (c) => c.kinds.map((k) => (k === 'cycle' ? `siklus ${c.from} → ${c.to} ms` : kindsTr[k])).join(', ');
const changeEn = (c) => c.kinds.map((k) => (k === 'cycle' ? `cycle ${c.from} → ${c.to} ms` : kindsEn[k])).join(', ');

export const READING_TEXT = Object.freeze({
  tr: {
    heading: 'Okuma sırası',
    toggle: 'Okuma sırası',
    intro: 'El kitabı 9.1 (Klein): genelden özele. Önce yüzey EKG ("kalbin dışı"), sonra intrakardiyak kayıt: A ile V ilişkisi, atriyal ve ventriküler aktivasyon sekansı, His ve görünen HV ile VA; sonra hipotez ve her gözlemin, özellikle geçişlerin (başlangıç, sonlanma, siklus veya QRS değişimi) açıklanması. Her adım, öncekine doğru yanıt verilince açılır; tanıya atlanamaz.',
    steps: { surface: 'Yüzey EKG', av: 'A:V ilişkisi', atrial: 'Atriyal aktivasyon sekansı', ventricular: 'Ventriküler aktivasyon sekansı', his: 'His, HV ve VA', hypothesis: 'Hipotez', beats: 'Her vuru açıklanıyor mu?' },
    questions: {
      surface: 'Yüzey derivasyonlarında QRS nasıl?',
      av: 'Ana ritimde A ile V sayıca nasıl ilişkili?',
      atrial: 'En erken A nerede, sekans ne?',
      ventricular: 'Kaydedilen yerlerden hangisinde V en erken?',
      his: 'His V\'den önce görünüyor mu, HV ne?',
      hypothesis: 'Bulgular hangi ayırıcı tanı listesine uyuyor (el kitabı 9.2)?',
      beats: 'Hipotezin ayrıca açıklaması gereken geçiş hangi vuruda?'
    },
    options: {
      surface: { narrow: 'Dar QRS', wide: 'Geniş QRS', preexcited: 'Delta dalgalı (preeksite) QRS' },
      av: { equal: 'A = V (1:1)', aMore: 'A > V', vMore: 'V > A' },
      atrial: { high: 'Yukarıdan aşağı: en erken HRA, A V\'den önce', concentric: 'Konsantrik: en erken His bölgesi veya CS ağzı', eccentric: 'Eksantrik: en erken AV düğüm bölgesi dışında (CS orta/distal, lateral sağ atriyum)', none: 'Atriyal aktivite kaydedilmemiş' },
      ventricular: { apex: 'RV apeks', septal: 'Septum (His bölgesi veya LV septumu)', lvBase: 'LV bazali (CS)' },
      his: { normal: 'Her V\'den önce His, HV normal (35–55 ms)', long: 'His V\'den önce, HV uzun (55 ms üstü)', short: 'His V\'den önce, HV kısa (35 ms altı)', none: 'V\'den önce His yok' },
      hypothesis: {
        paced: 'Uyarılmış ritim: QRS\'i uyarı açıklar; yanıt (yakalama, VA iletimi) okunur',
        wide: 'Geniş QRS: VT, aberan iletili SVT veya preeksite taşikardi',
        aMore: 'A > V: atriyum ventriküle gerek duymuyor (atriyal ritim veya AT/flutter ile AV blok; AVNRT\'de düğüm altı blok nadir); AVRT olamaz',
        vMore: 'V > A: ventrikül atriyuma gerek duymuyor (kavşak taşikardisi, VT, nodoventriküler yol; AVNRT\'de üst ortak yol bloğu çok nadir); AVRT olamaz',
        highToLow: 'Yukarıdan aşağı: sinüs ritmi veya yüksek odaklı AT; kavşak kaynaklı reentri değil',
        concentric: 'Dar QRS, konsantrik: AV düğüme yakın AT, AVNRT, septal yollu AVRT, kavşak taşikardisi',
        eccentric: 'Dar QRS, eksantrik: AT veya AVRT'
      }
    },
    beat: (k, t) => `Vuru ${k} (${t} ms)`,
    beatNone: 'Geçiş yok, ritim tekdüze',
    check: 'Kontrol et', answer: 'Yanıt', choose: 'Seçin', locked: 'kilitli',
    right: 'Doğru.', wrong: 'Bu adım için uygun değil.',
    lockedStep: 'Önce açık adımı yanıtlayın: adımlar sırayla açılır.',
    done: 'Okuma tamam. Hipotezi manevralarla sınayın; her gözlemi açıklamayan hipotez bırakılır (el kitabı 9.1).',
    answerLocked: 'Mekanizma yanıtı okuma sırası tamamlanınca açılır.',
    transition: 'Geçiş',
    fact: {
      surface: (f) => ({ narrow: 'Ana ritimde QRS dar ve delta yok.', wide: 'Ana ritimde QRS geniş.', preexcited: 'Ana ritimde QRS\'den önce delta dalgası var.' })[f.qrs],
      av: (f) => `Ana ritimde (vuru ${f.run.from}–${f.run.to}) ${f.av.nInt} V-V aralığında ${f.av.nA} A var.`,
      atrial: (f, label) => (f.atrial.ch ? `En erken A ${label(f.atrial.ch)} kanalında${f.atrial.retro ? ', V\'den hemen sonra (retrograd görünüm): sağ taraflı eksantrik aktivasyon' : ''}.` : 'Kayıtta A yok.'),
      ventricular: (f, label) => (f.ventricular.ch ? `Kaydedilen yerler arasında en erken V ${label(f.ventricular.ch)} kanalında.` : 'İntrakardiyak V kaydı yok.'),
      his: (f, label) => (f.his.ch
        ? `${label(f.his.ch)}: ${f.his.hv != null ? `His V'den önce, HV ${f.his.hv} ms` : 'V\'den önce His yok'}${f.his.va != null ? `; görünen VA ${f.his.va} ms` : ''}.`
        : 'His kateteri yok: V\'den önce His okunamaz.'),
      hypothesis: (f, _label, o) => `Bulgular: ${o.surface[f.qrs]}, ${o.av[f.av.key]}, ${o.atrial[f.atrial.key].split(':')[0].toLowerCase()}${f.run.paced ? ', ana ritim uyarılmış' : ''}.`,
      beats: (f) => (f.transitions.length ? `Geçişler: ${f.transitions.map((c) => `vuru ${c.beat} (${changeTr(c)})`).join('; ')}.` : 'Siklus, QRS, A:V ve uyarı vurudan vuruya değişmiyor.')
    },
    remark: {
      his: (f) => (f.his.key === 'normal' && f.qrs !== 'narrow' ? 'Her QRS\'ten önce His ve normal HV: VT pratikte dışlanır (el kitabı 9.1, Trase 9b).' : ''),
      hypothesis: () => 'Şimdi ayırıcı tanıları elemek için kanıt toplanır: hipotez her gözlemi açıklamalı.',
      beats: (f) => (f.transitions.length ? 'Hipotez bu geçişleri de açıklamalı.' : 'Tekdüze ritimde de hipotez her vurunun A:V ve sekansını açıklamalı.')
    },
    needs: {
      surface: { narrow: 'Dar QRS için QRS 100 ms\'nin altında ve deltasız olmalı (el kitabı 9.3).', wide: 'Geniş QRS için QRS 100 ms veya daha geniş olmalı.', preexcited: 'Preeksitasyon için QRS\'den önce delta dalgası olmalı.' },
      av: { equal: 'A = V için her V-V aralığında bir A olmalı.', aMore: 'A > V için A sayısı V-V aralıklarından fazla olmalı.', vMore: 'V > A için bazı V\'lerin A\'sı olmamalı.' },
      atrial: { high: 'Yukarıdan aşağı sekansta en erken A HRA\'dadır ve V\'den önce gelir.', concentric: 'Konsantrik sekansta en erken A His kateterinde veya CS ağzındadır.', eccentric: 'Eksantrik sekansta en erken A AV düğüm bölgesi dışında bir halka noktasındadır.', none: 'Bu seçenek kayıtta hiç A olmamasını gerektirir.' },
      ventricular: { apex: 'Bunun için en erken V RV kateterinde olmalı.', septal: 'Bunun için en erken V His veya LV septal kateterinde olmalı.', lvBase: 'Bunun için en erken V CS kateterinde olmalı.' },
      his: { normal: 'His her V\'den önce ve HV 35–55 ms olmalı.', long: 'His V\'den önce ve HV 55 ms\'den uzun olmalı.', short: 'His V\'den önce ve HV 35 ms\'den kısa olmalı.', none: 'Bu seçenek V\'den önce His olmamasını gerektirir.' },
      hypothesis: {
        paced: 'Bu liste ana ritimde her QRS\'ten önce uyarı gerektirir.', wide: 'Bu liste uyarısız ana ritim ve geniş veya preeksite QRS gerektirir.',
        aMore: 'Bu liste uyarısız ana ritim, dar QRS ve A > V gerektirir.', vMore: 'Bu liste uyarısız ana ritim, dar QRS ve V > A gerektirir.',
        highToLow: 'Bu liste uyarısız ana ritim, dar QRS, 1:1 ve yukarıdan aşağı sekans gerektirir.',
        concentric: 'Bu liste uyarısız ana ritim, dar QRS, 1:1 ve konsantrik sekans gerektirir.', eccentric: 'Bu liste uyarısız ana ritim, dar QRS, 1:1 ve eksantrik sekans gerektirir.'
      },
      beat: (k) => `Vuru ${k} önceki vurunun siklusunu, QRS'ini, A:V'sini ve uyarı durumunu koruyor.`,
      beatNone: 'Ritim tekdüze değil: bir vuruda siklus, QRS, A:V veya uyarı değişiyor.'
    }
  },
  en: {
    heading: 'Reading order',
    toggle: 'Reading order',
    intro: 'Handbook 9.1 (Klein): from the general to the specific. The surface ECG first (the "outside of the heart"), then the intracardiac records: the A to V relationship, the atrial and ventricular activation sequence, the His and the apparent HV and VA; then a hypothesis that has to explain every observation, especially the transitions (onset, termination, a cycle length or QRS change). Each step opens when the one before is answered correctly; the diagnosis cannot be skipped to.',
    steps: { surface: 'Surface ECG', av: 'A:V relationship', atrial: 'Atrial activation sequence', ventricular: 'Ventricular activation sequence', his: 'His, HV and VA', hypothesis: 'Hypothesis', beats: 'Is every beat explained?' },
    questions: {
      surface: 'What is the QRS like on the surface leads?',
      av: 'How do the A and V counts relate in the main rhythm?',
      atrial: 'Where is the earliest A, what is the sequence?',
      ventricular: 'At which recorded site is the V earliest?',
      his: 'Is a His seen before the V, and what is the HV?',
      hypothesis: 'Which differential list fits the findings (Handbook 9.2)?',
      beats: 'At which beat is the transition the hypothesis must also explain?'
    },
    options: {
      surface: { narrow: 'Narrow QRS', wide: 'Wide QRS', preexcited: 'QRS with a delta wave (pre-excited)' },
      av: { equal: 'A = V (1:1)', aMore: 'A > V', vMore: 'V > A' },
      atrial: { high: 'High to low: HRA earliest, A before the V', concentric: 'Concentric: His region or CS ostium earliest', eccentric: 'Eccentric: earliest away from the AV node region (mid/distal CS, lateral right atrium)', none: 'No atrial activity recorded' },
      ventricular: { apex: 'RV apex', septal: 'Septum (His region or LV septum)', lvBase: 'LV base (CS)' },
      his: { normal: 'His before every V, HV normal (35–55 ms)', long: 'His before the V, HV long (above 55 ms)', short: 'His before the V, HV short (below 35 ms)', none: 'No His before the V' },
      hypothesis: {
        paced: 'Paced rhythm: the stimulus explains the QRS; read the response (capture, VA conduction)',
        wide: 'Wide QRS: VT, SVT with aberrancy or pre-excited tachycardia',
        aMore: 'A > V: the atrium does not need the ventricle (atrial rhythm or AT/flutter with AV block; AVNRT with block below the node is rare); not AVRT',
        vMore: 'V > A: the ventricle does not need the atrium (junctional tachycardia, VT, nodoventricular pathway; AVNRT with upper common pathway block is extremely rare); not AVRT',
        highToLow: 'High to low: sinus rhythm or an AT from a high focus; not a junctional reentrant tachycardia',
        concentric: 'Narrow QRS, concentric: AT near the AV node, AVNRT, AVRT over a septal pathway, junctional tachycardia',
        eccentric: 'Narrow QRS, eccentric: AT or AVRT'
      }
    },
    beat: (k, t) => `Beat ${k} (${t} ms)`,
    beatNone: 'No transition, monotonous rhythm',
    check: 'Check', answer: 'Answer', choose: 'Choose', locked: 'locked',
    right: 'Correct.', wrong: 'Not right for this step.',
    lockedStep: 'Answer the open step first: the steps open in order.',
    done: 'Reading complete. Test the hypothesis with maneuvers; a hypothesis that does not explain every observation is dropped (Handbook 9.1).',
    answerLocked: 'The mechanism answer opens when the reading order is complete.',
    transition: 'Transition',
    fact: {
      surface: (f) => ({ narrow: 'In the main rhythm the QRS is narrow, without a delta wave.', wide: 'In the main rhythm the QRS is wide.', preexcited: 'In the main rhythm a delta wave precedes the QRS.' })[f.qrs],
      av: (f) => `In the main rhythm (beats ${f.run.from}–${f.run.to}) there are ${f.av.nA} A in ${f.av.nInt} V-V intervals.`,
      atrial: (f, label) => (f.atrial.ch ? `The earliest A is on ${label(f.atrial.ch)}${f.atrial.retro ? ', just after the V (retrograde timing): eccentric right-sided activation' : ''}.` : 'No A on the recording.'),
      ventricular: (f, label) => (f.ventricular.ch ? `Among the recorded sites the earliest V is on ${label(f.ventricular.ch)}.` : 'No intracardiac V recorded.'),
      his: (f, label) => (f.his.ch
        ? `${label(f.his.ch)}: ${f.his.hv != null ? `His before the V, HV ${f.his.hv} ms` : 'no His before the V'}${f.his.va != null ? `; apparent VA ${f.his.va} ms` : ''}.`
        : 'No His catheter: a His before the V cannot be read.'),
      hypothesis: (f, _label, o) => `Findings: ${o.surface[f.qrs]}, ${o.av[f.av.key]}, ${o.atrial[f.atrial.key].split(':')[0].toLowerCase()}${f.run.paced ? ', paced main rhythm' : ''}.`,
      beats: (f) => (f.transitions.length ? `Transitions: ${f.transitions.map((c) => `beat ${c.beat} (${changeEn(c)})`).join('; ')}.` : 'Cycle, QRS, A:V and pacing do not change from beat to beat.')
    },
    remark: {
      his: (f) => (f.his.key === 'normal' && f.qrs !== 'narrow' ? 'A His before every QRS with a normal HV: for all practical purposes VT is ruled out (Handbook 9.1, Tracing 9b).' : ''),
      hypothesis: () => 'Now gather the evidence that eliminates the other diagnoses: the hypothesis has to explain every observation.',
      beats: (f) => (f.transitions.length ? 'The hypothesis has to explain these transitions as well.' : 'In a monotonous rhythm the hypothesis still has to explain the A:V and sequence of every beat.')
    },
    needs: {
      surface: { narrow: 'A narrow QRS is below 100 ms without a delta wave (Handbook 9.3).', wide: 'A wide QRS is 100 ms or more.', preexcited: 'Pre-excitation needs a delta wave before the QRS.' },
      av: { equal: 'A = V needs one A in every V-V interval.', aMore: 'A > V needs more A than V-V intervals.', vMore: 'V > A needs some V without an A.' },
      atrial: { high: 'In a high-to-low sequence the HRA is earliest and the A comes before the V.', concentric: 'In a concentric sequence the earliest A is on the His catheter or at the CS ostium.', eccentric: 'In an eccentric sequence the earliest A is at a ring site away from the AV node region.', none: 'This option needs a recording without any A.' },
      ventricular: { apex: 'This needs the earliest V on the RV catheter.', septal: 'This needs the earliest V on the His or LV septal catheter.', lvBase: 'This needs the earliest V on the CS catheter.' },
      his: { normal: 'This needs a His before every V and an HV of 35–55 ms.', long: 'This needs a His before the V and an HV above 55 ms.', short: 'This needs a His before the V and an HV below 35 ms.', none: 'This option needs no His before the V.' },
      hypothesis: {
        paced: 'This list needs a stimulus before every QRS of the main rhythm.', wide: 'This list needs an unpaced main rhythm with a wide or pre-excited QRS.',
        aMore: 'This list needs an unpaced main rhythm, a narrow QRS and A > V.', vMore: 'This list needs an unpaced main rhythm, a narrow QRS and V > A.',
        highToLow: 'This list needs an unpaced main rhythm, a narrow QRS, 1:1 and a high-to-low sequence.',
        concentric: 'This list needs an unpaced main rhythm, a narrow QRS, 1:1 and a concentric sequence.', eccentric: 'This list needs an unpaced main rhythm, a narrow QRS, 1:1 and an eccentric sequence.'
      },
      beat: (k) => `Beat ${k} keeps the cycle, QRS, A:V and pacing of the beat before.`,
      beatNone: 'The rhythm is not monotonous: at some beat the cycle, QRS, A:V or pacing changes.'
    }
  }
});
