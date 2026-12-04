// Texts of the wide QRS tachycardia algorithm tab (wct-dx-panel.js). Content follows
// the handbook: Figure 9c and its footnotes (ch. 9, p. 234-235), the worked case of
// Figure 9b (p. 230-233), "Is it VT?" (7.3A, p. 159), bystander and obligatory
// pre-excitation (6.8B, 6.8C, 6.8E, p. 145-152) and AV dissociation (6.4C-E).

export const WCT_DX_TEXT = {
  tr: {
    tab: 'Geniş QRS algoritması',
    heading: 'Geniş QRS taşikardi: VT, aberan SVT ya da preeksite taşikardi',
    intro: 'Geniş QRS (>120 ms) taşikardinin ayırıcı tanısı üç daldır: VT, aberan iletimli SVT ve preeksite taşikardi (el kitabı Şekil 9c). Bir bulgu seçin: Şekil 9c dipnotları ve el kitabı kuralları adayları eler, öne çıkarır ya da kesinleştirir. Seçmediğiniz bulgu hiçbir şeyi değiştirmez. Çalışılmış geniş QRS kayıtları SVT algoritması sekmesindedir (Geniş QRS ve Skar VT).',
    reset: 'Sıfırla',
    candidates: 'Aday mekanizmalar',
    reasons: 'Neden elendi / öne çıktı / kesinleşti',
    noReasons: 'Henüz bulgu seçilmedi: on adayın hepsi açık.',
    status: { possible: 'olası', favored: 'öne çıktı', certain: 'kesin', excluded: 'elendi' },
    conflict: 'Seçilen bulgular her adayı eliyor: bulgular birbiriyle çelişiyor ya da ritim bu listenin dışında.',
    single: (name) => `Tek aday kaldı: ${name}.`,
    certain: (name, overridden) => `${name} kesin (Şekil 9c †: VA dissosiyasyonu, nadir istisnalarla); açık kalan diğer adaylar nadir istisnalardır.${overridden ? ' Bu kesinlik VT\'yi dışlayan bulgudan üstündür: dal-dal reentri VT\'sinde de her V\'den önce sabit ilişkili bir His vardır ve tanıyı dissosiye P dalgaları koyar (el kitabı 7.4D).' : ''}`,
    steps: { ecg: 'Yüzey EKG (önce kalbin dışına bak)', ep: 'İntrakardiyak kayıt', maneuver: 'Uyarım ve ilaç' },
    because: 'nedeni',
    families: {
      aberrant: 'SVT + aberan iletim (dar QRS listesi)',
      circuit: 'Preeksite: AY devrenin parçası',
      bystander: 'Preeksite: seyirci AY (devre dışı)',
      vt: 'VT'
    },
    mechanisms: {
      atAb: { name: 'Atriyal taşikardi + aberan iletim', note: 'eşmerkezli ise odak AV düğüme yakın; AV iletiden bağımsız' },
      avnrtAb: { name: 'AVNRT + aberan iletim', note: 'eşmerkezli A; dipnotu yok' },
      avrtAb: { name: 'Ortodromik AVRT + aberan iletim', note: 'septal yol eşmerkezli, serbest duvar yolu eksantrik A verir; ventrikül devrede' },
      jtAb: { name: 'Kavşak taşikardisi + aberan iletim', note: 'eşmerkezli A; atriyuma aralıklı iletir ya da hiç, pacing etkilemez (el kitabı 6.4E)' },
      antidromic: { name: 'Antidromik reentri (atriyofasiküler dahil)', note: 'AY aşağı, His-Purkinje ve AV düğüm yukarı; tam preeksite QRS, eşmerkezli A (el kitabı 6.8C)' },
      p2p: { name: 'Yoldan yola reentri', note: 'bir AY aşağı, diğeri yukarı; AV düğüm pasif; A ve V zorunlu, A eksantrik (el kitabı 6.8E)' },
      nvnf: { name: 'Nodoventriküler / nodofasiküler reentri', note: 'AV düğümden ventriküle ya da fasiküle giden lif devrede (el kitabı 5.8A)' },
      atByst: { name: 'Atriyal taşikardi + seyirci AY', note: 'preeksitasyon pasif; QRS sinüsteki preeksite QRS\'e benzer (el kitabı 6.8B)' },
      avnrtByst: { name: 'AVNRT + seyirci AY', note: 'preeksitasyon pasif; eşmerkezli A (el kitabı 6.8B)' },
      vt: { name: 'VT', note: '1:1 VA iletim olabilir: VA iletili VT eşmerkezli A verir' }
    },
    footnoteTitle: 'Şekil 9c dipnotları',
    footnotes: {
      '*': 'AV dissosiyasyonu varsa çok olası (atriyal taşikardi).',
      '**': 'AV dissosiyasyonu varsa imkânsız (AY ya da ventrikül devrenin zorunlu parçası).',
      '†': 'VA dissosiyasyonu varsa kesin (VT).'
    },
    footnoteNote: 'Bu sekmede AV dissosiyasyonu atriyumun ventrikülden fazla olması (A > V, AV blok), VA dissosiyasyonu ventrikülün atriyumdan fazla olması (V > A) olarak okunur. AVNRT ve kavşak taşikardisinin dipnotu yoktur.',
    supportive: {
      title: 'Destekler ama kanıtlamaz (el kitabı 7.3A)',
      items: [
        'Ventrikülden indüklenir, atriyumdan indüklenmez.',
        'QRS dal bloğu ya da preeksitasyon için çok atipik.',
        'Adenozine yanıt yok. Tersi de VT\'yi dışlamaz: RVOT VT\'sinin adenozinle sonlanması kuraldır (el kitabı 7.4B).'
      ],
      proof: 'Kanıt: atriyumun taşikardi mekanizmasında olmadığını göstermek. VT\'lerin en az üçte ikisinde AV düğümden retrograd iletim yoktur ve VA dissosiyasyonu görülür. 1:1 VA iletim VT\'yi dışlamaz: atriyal pacing atriyumu ayrıştırırken taşikardi değişmeden sürerse tanı VT\'dir (nadir istisnalarla).'
    },
    groups: {
      qrs: {
        title: 'Taşikardide QRS morfolojisi',
        hint: 'Önce yüzey EKG. Morfoloji yalnız destekler, hiçbir adayı elemez.',
        options: {
          typicalBbb: { label: 'Tipik dal bloğu', why: 'Aberan iletim genellikle tipik dal bloğu biçimindedir (el kitabı 7.3A); Şekil 9b\'deki oldukça tipik LBBB aberasyonu düşündürdü. Kanıt değildir: dal-dal reentri VT\'si sinüsteki LBBB ile neredeyse aynı QRS verir (el kitabı 7.4D).' },
          sinusPreexcited: { label: 'Sinüsteki preeksite QRS ile aynı', why: 'QRS\'in sinüs ritmindeki preeksite QRS\'e benzemesi, seyirci AY üzerinden iletilen AT veya AVNRT için ipucudur (el kitabı 6.8B). VT\'yi resmen dışlamak için ventrikülün taşikardiden ayrışabildiği gösterilmelidir.' },
          fullyPreexcited: { label: 'Tam preeksite QRS', why: 'Antidromik AVRT\'de ventrikülün tamamı AY üzerinden aktive olur; atriyofasiküler yolda QRS tipik olarak LBBB biçimli ve sol akslıdır (el kitabı 6.8C). Yoldan yola ve nodoventriküler reentride de antegrat kol AY\'dir (öğretim çıkarımı). VT benzer görünebilir: dışlanmaz.' },
          atypical: { label: 'Dal bloğu ve preeksitasyon için atipik', why: 'VT lehine destekleyici bulgu (el kitabı 7.3A); kanıt değildir.' }
        }
      },
      av: {
        title: 'A ile V ilişkisi',
        hint: '1:1 A:V VT\'yi dışlamaz: VT\'lerin en az üçte ikisinde VA dissosiyasyonu vardır, kalanında retrograd VA iletim 1:1 olabilir (el kitabı 7.3A).',
        options: {
          oneToOne: { label: '1:1', why: '1:1 VA iletim VT\'yi dışlamaz: VA iletili VT eşmerkezli atriyal aktivasyon verir (Şekil 9c). Kanıt için atriyal pacing ile atriyum ayrıştırılır (dissosiyasyon manevraları).' },
          aMoreV: { label: 'A > V (AV dissosiyasyonu, taşikardi sürüyor)', why: 'Şekil 9c **: AY\'nin ya da ventrikülün devrenin zorunlu parçası olduğu taşikardiler (ortodromik AVRT, antidromik, yoldan yola ve nodoventriküler/nodofasiküler reentri) AV dissosiyasyonuyla imkânsızdır. Şekil 9c *: atriyal taşikardi (aberan iletimle ya da seyirci AY ile) çok olasıdır. AVNRT ve kavşak taşikardisi dipnotsuzdur, açık kalır.' },
          vMoreA: { label: 'V > A (VA dissosiyasyonu)', why: 'Şekil 9c †: VA dissosiyasyonu varsa VT kesindir. ** taşikardiler imkânsızdır; atriyumun sürdüğü AT olamaz, seyirci AY de her V\'den önce bir A ister (öğretim çıkarımı). Aberan iletimle üst ortak yol bloklu AVNRT (el kitabı 6.4C) ve atriyuma iletmeyebilen kavşak taşikardisi (6.4E) nadir istisna olarak açık kalır.' }
        }
      },
      activation: {
        title: 'Taşikardide atriyal aktivasyon sırası',
        hint: 'Eşmerkezli: en erken A His kateterinde (AV düğüm bölgesi). Eksantrik: en erken A AV halkasında başka bir noktada (el kitabı s.232).',
        options: {
          concentric: { label: 'Eşmerkezli (konsantrik)', why: 'Şekil 9c eşmerkezli kutusu hiçbir adayı elemez: aberan SVT (AV düğüme yakın AT, AVNRT, septal AVRT, kavşak taşikardisi), antidromik, yoldan yola ve nodoventriküler/nodofasiküler reentri, seyirci AY ile AT ve AVNRT, ve VA iletili VT. Eşmerkezli 1:1 A VT\'yi dışlamaz.' },
          eccentric: { label: 'Eksantrik', why: 'Şekil 9c eksantrik kutusu ve s.234 geniş QRS listesi: aberan AT veya AVRT, yoldan yola reentri, seyirci AY ile AT, ve VT. AVNRT, kavşak taşikardisi, antidromik reentri, nodoventriküler/nodofasiküler reentri ve seyirci AY ile AVNRT eşmerkezlidir: elenir.' }
        }
      },
      his: {
        title: 'His ve HV aralığı',
        hint: 'Taşikardideki HV\'yi aynı bipolde sinüs ritmindeki HV ile karşılaştırın.',
        options: {
          hvSinus: { label: 'Her QRS\'den önce His, HV sinüsteki kadar (örneğin 50 ms)', why: 'El kitabı Şekil 9b: 1:1 A:V, her QRS\'den önce His ve normal HV (50 ms) pratikte VT\'yi dışlar; preeksite taşikardide V His\'ten önce ya da kısa HV ile başlar. Liste aberan SVT\'ye daralır. İstisna dal-dal reentri VT\'sidir: her V\'den önce sabit ilişkili His vardır (el kitabı 7.4D).' },
          hvShort: { label: 'His yok ya da HV kısa', why: 'El kitabı s.234: ayırıcı tanı VT, preeksite taşikardi ya da His\'i kaydetmeyen uygunsuz kateter konumudur. Kateter doğrulanmadan aberan SVT elenmez.' },
          hvShortVerified: { label: 'His yok ya da HV kısa; aynı bipol sinüste His\'i normal HV ile kaydediyor', why: 'Kateter konumu doğrulandı: aberan iletimde blok His\'in altındadır, HV sinüsteki kadar ya da daha uzundur, kısalmaz. Aberan SVT elenir; VT ve preeksite taşikardi kalır.' }
        }
      },
      induction: {
        title: 'İndüksiyon',
        hint: 'Destekler ama kanıtlamaz (el kitabı 7.3A).',
        options: {
          ventricleOnly: { label: 'Ventrikülden indüklenir, atriyumdan indüklenmez', why: 'VT lehine destekleyici bulgu (el kitabı 7.3A); kanıt değildir.' },
          atrium: { label: 'Atriyal uyarımla indüklenir', why: 'El kitabı bunu bir kapı kapatan bulgu olarak saymaz: liste değişmez.' }
        }
      },
      adeno: {
        title: 'Adenozin',
        hint: 'Yanıtsızlık destekler ama kanıtlamaz (el kitabı 7.3A).',
        options: {
          noResponse: { label: 'Yanıt yok', why: 'VT lehine destekleyici bulgu (el kitabı 7.3A); kanıt değildir.' },
          terminates: { label: 'Sonlandırır', why: 'Liste değişmez: RVOT VT\'sinin adenozinle sonlanması kuraldır (el kitabı 7.4B); AV düğüme bağımlı taşikardiler de sonlanır, AT sonlanabilir.' },
          avBlock: { label: 'AV blok, taşikardi atriyumda sürüyor', why: 'Ventriküller taşikardiden ayrıştı: VT ve ** taşikardiler elenir, AT çok olasıdır (Şekil 9c *). Adenozin AV düğüme bağımlı olmayan taşikardiyi (AT) kavşak reentrisinden ayırır; AT sonlanmadan önce sıklıkla AV blok gösterir (el kitabı s.233).' }
        }
      },
      dissoc: {
        title: 'Dissosiyasyon manevraları',
        hint: 'VT\'nin kanıtı atriyumun mekanizmada olmadığını göstermektir; seyirci preeksitasyonda VT\'yi dışlamanın yolu ventrikülün ayrışabildiğini göstermektir.',
        options: {
          atria: { label: 'Atriyal pacing atriyumu ayrıştırır, taşikardi değişmeden sürer', why: 'El kitabı 7.3A: 1:1 VA iletimde atriyal pacing atriyumu ayrıştırırken taşikardi etkilenmeden sürerse tanı VT\'dir (nadir istisnalarla). AY devreli taşikardiler, AT ve seyirci AY elenir; atriyal pacingden etkilenmeyen kavşak taşikardisi (6.4E) ve AVNRT nadir istisna olarak açık kalır.' },
          ventricles: { label: 'Ventrikül taşikardiden ayrışır (hızlı V pacing ya da AV blok), taşikardi sürer', why: 'El kitabı 6.8B ve 6.4D: ventrikülün taşikardiden ayrışabildiğini göstermek VT\'yi resmen dışlar ve ventrikülün devrede olduğu taşikardileri (** olanlar) eler. AT, AVNRT, kavşak taşikardisi ve seyirci AY ile iletilenler kalır.' }
        }
      }
    },
    source: 'Kaynak: el kitabı Bl.9 Şekil 9b-9c (s.230-235), Bl.7 7.3A, 7.4B, 7.4D (s.159-170), Bl.6 6.4C-E, 6.8B-E (s.129-152). Öğretim aracıdır, hasta karar aracı değildir.'
  },
  en: {
    tab: 'Wide QRS algorithm',
    heading: 'Wide QRS tachycardia: VT, aberrant SVT or pre-excited tachycardia',
    intro: 'A wide QRS (>120 ms) tachycardia has three branches: VT, SVT with aberrant conduction and pre-excited tachycardia (handbook Figure 9c). Pick a finding: the Figure 9c footnotes and the handbook rules exclude, favor or make certain a candidate. A finding you do not pick changes nothing. Worked wide QRS recordings are in the SVT algorithm tab (Wide QRS and Scar VT).',
    reset: 'Reset',
    candidates: 'Candidate mechanisms',
    reasons: 'Why excluded / favored / certain',
    noReasons: 'No finding picked yet: all ten candidates are open.',
    status: { possible: 'possible', favored: 'favored', certain: 'certain', excluded: 'excluded' },
    conflict: 'The findings picked exclude every candidate: they contradict each other or the rhythm is outside this list.',
    single: (name) => `One candidate left: ${name}.`,
    certain: (name, overridden) => `${name} is certain (Figure 9c †: VA dissociation, with rare exceptions); the other open candidates are rare exceptions.${overridden ? ' This outweighs the finding that ruled VT out: bundle branch reentrant VT also has a His before every V in a fixed relation, and dissociated P waves make the diagnosis (handbook 7.4D).' : ''}`,
    steps: { ecg: 'Surface ECG (look outside the heart first)', ep: 'Intracardiac records', maneuver: 'Stimulation and drugs' },
    because: 'because',
    families: {
      aberrant: 'SVT + aberrant conduction (the narrow QRS list)',
      circuit: 'Pre-excited: AP part of the circuit',
      bystander: 'Pre-excited: bystander AP (not in the circuit)',
      vt: 'VT'
    },
    mechanisms: {
      atAb: { name: 'Atrial tachycardia + aberrant conduction', note: 'concentric if the source is near the AV node; independent of AV conduction' },
      avnrtAb: { name: 'AVNRT + aberrant conduction', note: 'concentric A; no footnote' },
      avrtAb: { name: 'Orthodromic AVRT + aberrant conduction', note: 'a septal pathway gives concentric, a free wall pathway eccentric A; the ventricle is in the circuit' },
      jtAb: { name: 'Junctional tachycardia + aberrant conduction', note: 'concentric A; conducts to the atria intermittently or not at all, unaffected by pacing (handbook 6.4E)' },
      antidromic: { name: 'Antidromic reentry (including atriofascicular)', note: 'down the AP, up the His-Purkinje system and AV node; fully pre-excited QRS, concentric A (handbook 6.8C)' },
      p2p: { name: 'Pathway-to-pathway reentry', note: 'down one AP, up another; AV node passive; atrium and ventricle obligatory, eccentric A (handbook 6.8E)' },
      nvnf: { name: 'Nodoventricular / nodofascicular reentry', note: 'a fiber from the AV node to the ventricle or a fascicle is in the circuit (handbook 5.8A)' },
      atByst: { name: 'Atrial tachycardia + bystander AP', note: 'passive pre-excitation; the QRS resembles the pre-excited sinus QRS (handbook 6.8B)' },
      avnrtByst: { name: 'AVNRT + bystander AP', note: 'passive pre-excitation; concentric A (handbook 6.8B)' },
      vt: { name: 'VT', note: '1:1 VA conduction can occur: VT with VA conduction gives concentric A' }
    },
    footnoteTitle: 'Figure 9c footnotes',
    footnotes: {
      '*': 'Very likely if AV dissociation (atrial tachycardia).',
      '**': 'Impossible if AV dissociation (the AP or the ventricle is an obligatory part of the circuit).',
      '†': 'Certain if VA dissociation (VT).'
    },
    footnoteNote: 'This tab reads AV dissociation as more atrial than ventricular events (A > V, AV block) and VA dissociation as more ventricular than atrial events (V > A). AVNRT and junctional tachycardia carry no footnote.',
    supportive: {
      title: 'Supportive, not proof (handbook 7.3A)',
      items: [
        'Inducible from the ventricle but not from the atrium.',
        'QRS highly atypical for bundle branch block or pre-excitation.',
        'No response to adenosine. The reverse does not exclude VT either: RVOT VT terminating with adenosine is the rule (handbook 7.4B).'
      ],
      proof: 'Proof: show that the atria are not part of the tachycardia mechanism. In at least two thirds of VTs retrograde conduction over the AV node is absent and VA dissociation is seen. 1:1 VA conduction does not exclude VT: if atrial pacing dissociates the atria while the tachycardia continues unaffected, the diagnosis is VT (with rare exceptions).'
    },
    groups: {
      qrs: {
        title: 'QRS morphology during tachycardia',
        hint: 'The surface ECG first. Morphology only supports; it excludes no candidate.',
        options: {
          typicalBbb: { label: 'Typical bundle branch block', why: 'Aberrant conduction is usually a typical bundle branch block (handbook 7.3A); the fairly typical LBBB of Figure 9b suggested aberrancy. Not proof: bundle branch reentrant VT gives a QRS virtually identical to the sinus LBBB (handbook 7.4D).' },
          sinusPreexcited: { label: 'Same as the pre-excited sinus QRS', why: 'A QRS like the pre-excited sinus QRS is the clue to AT or AVNRT conducted over a bystander AP (handbook 6.8B). To exclude VT formally, show that the ventricles can be dissociated from the tachycardia.' },
          fullyPreexcited: { label: 'Fully pre-excited QRS', why: 'In antidromic AVRT the entire ventricle is activated over the AP; with an atriofascicular pathway the QRS typically has LBBB morphology and a leftward axis (handbook 6.8C). The antegrade limb is an AP in pathway-to-pathway and nodoventricular reentry too (teaching inference). VT can look alike: not excluded.' },
          atypical: { label: 'Atypical for bundle branch block and pre-excitation', why: 'Supportive evidence for VT (handbook 7.3A); not proof.' }
        }
      },
      av: {
        title: 'A to V relationship',
        hint: '1:1 A:V does not exclude VT: at least two thirds of VTs show VA dissociation, the rest can conduct 1:1 retrogradely (handbook 7.3A).',
        options: {
          oneToOne: { label: '1:1', why: '1:1 VA conduction does not exclude VT: VT with VA conduction gives concentric atrial activation (Figure 9c). For proof, dissociate the atria by atrial pacing (dissociation maneuvers).' },
          aMoreV: { label: 'A > V (AV dissociation, tachycardia continues)', why: 'Figure 9c **: tachycardias with the AP or the ventricle as an obligatory part (orthodromic AVRT, antidromic, pathway-to-pathway and nodoventricular/nodofascicular reentry) are impossible with AV dissociation. Figure 9c *: atrial tachycardia (aberrant or over a bystander AP) is very likely. AVNRT and junctional tachycardia carry no footnote and stay open.' },
          vMoreA: { label: 'V > A (VA dissociation)', why: 'Figure 9c †: VA dissociation makes VT certain. The ** tachycardias are impossible; an AT driving the atria cannot give V > A, and a bystander AP needs an A before every V (teaching inference). AVNRT with upper common pathway block (handbook 6.4C) and junctional tachycardia that may not conduct to the atria (6.4E), with aberrancy, stay open as rare exceptions.' }
        }
      },
      activation: {
        title: 'Atrial activation sequence during tachycardia',
        hint: 'Concentric: earliest A at the His catheter (AV node region). Eccentric: earliest A at another site on the AV ring (handbook p. 232).',
        options: {
          concentric: { label: 'Concentric', why: 'The Figure 9c concentric box excludes no candidate: aberrant SVT (AT near the AV node, AVNRT, septal AVRT, junctional tachycardia), antidromic, pathway-to-pathway and nodoventricular/nodofascicular reentry, AT and AVNRT with a bystander AP, and VT with VA conduction. Concentric 1:1 A does not exclude VT.' },
          eccentric: { label: 'Eccentric', why: 'The Figure 9c eccentric box and the wide QRS list of p. 234: aberrant AT or AVRT, pathway-to-pathway reentry, AT with a bystander AP, and VT. AVNRT, junctional tachycardia, antidromic reentry, nodoventricular/nodofascicular reentry and AVNRT with a bystander AP are concentric: excluded.' }
        }
      },
      his: {
        title: 'His and HV interval',
        hint: 'Compare the tachycardia HV with the sinus HV on the same bipole.',
        options: {
          hvSinus: { label: 'His before every QRS, HV as in sinus (e.g. 50 ms)', why: 'Handbook Figure 9b: 1:1 A:V, a His before each QRS and a normal HV (50 ms) rule out VT for all practical purposes; in a pre-excited tachycardia the V starts before the His or with a short HV. The list narrows to aberrant SVT. The exception is bundle branch reentrant VT: a His precedes every V in a fixed relation (handbook 7.4D).' },
          hvShort: { label: 'His absent or HV short', why: 'Handbook p. 234: the differential is VT, pre-excited tachycardia or an inappropriate His recording site. Until the catheter is checked, aberrant SVT is not excluded.' },
          hvShortVerified: { label: 'His absent or HV short; the same bipole records a sinus His with a normal HV', why: 'Catheter position checked: in aberrant conduction the block is below the His, so the HV equals or exceeds the sinus HV and never shortens. Aberrant SVT is excluded; VT and pre-excited tachycardia remain.' }
        }
      },
      induction: {
        title: 'Induction',
        hint: 'Supportive, not proof (handbook 7.3A).',
        options: {
          ventricleOnly: { label: 'Inducible from the ventricle, not from the atrium', why: 'Supportive evidence for VT (handbook 7.3A); not proof.' },
          atrium: { label: 'Induced by atrial stimulation', why: 'The handbook does not count this as a finding that closes a door: the list does not change.' }
        }
      },
      adeno: {
        title: 'Adenosine',
        hint: 'No response supports, but does not prove (handbook 7.3A).',
        options: {
          noResponse: { label: 'No response', why: 'Supportive evidence for VT (handbook 7.3A); not proof.' },
          terminates: { label: 'Terminates', why: 'The list does not change: RVOT VT terminating with adenosine is the rule (handbook 7.4B); AV node-dependent tachycardias terminate, and AT may.' },
          avBlock: { label: 'AV block, the tachycardia continues in the atria', why: 'The ventricles are dissociated from the tachycardia: VT and the ** tachycardias are excluded, AT is very likely (Figure 9c *). Adenosine separates a tachycardia that does not need the AV node (AT) from junctional reentry; AT frequently shows AV block before it terminates (handbook p. 233).' }
        }
      },
      dissoc: {
        title: 'Dissociation maneuvers',
        hint: 'Proof of VT is showing that the atria are not part of the mechanism; with bystander pre-excitation, VT is excluded by showing that the ventricles can be dissociated.',
        options: {
          atria: { label: 'Atrial pacing dissociates the atria, the tachycardia continues unchanged', why: 'Handbook 7.3A: with 1:1 VA conduction, if atrial pacing dissociates the atria while the tachycardia continues unaffected, the diagnosis is VT (with rare exceptions). AP-in-circuit tachycardias, AT and bystander pre-excitation are excluded; junctional tachycardia, which atrial pacing does not affect (6.4E), and AVNRT stay open as rare exceptions.' },
          ventricles: { label: 'Ventricles dissociated from the tachycardia (rapid V pacing or AV block), the tachycardia continues', why: 'Handbook 6.8B and 6.4D: showing that the ventricles can be dissociated excludes VT formally and removes the tachycardias that need the ventricle (the ** ones). AT, AVNRT, junctional tachycardia and the tachycardias conducted over a bystander AP remain.' }
        }
      }
    },
    source: 'Source: handbook ch. 9 Figures 9b-9c (p. 230-235), ch. 7 7.3A, 7.4B, 7.4D (p. 159-170), ch. 6 6.4C-E, 6.8B-E (p. 129-152). A teaching tool, not a patient decision aid.'
  }
};
