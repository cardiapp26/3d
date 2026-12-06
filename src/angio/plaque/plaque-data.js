// Scoring & Cutting Balloon Plaque Modification Simulator · bilingual clinical data, devices, lesions & metrics.
// Plain ES module (no DOM / Three.js) so Node unit tests verify every device, lesion, and step directly.

const w = (tr, en) => Object.freeze({ tr, en });

export const SHELL_TEXT = Object.freeze({
  tr: {
    title: 'Cardia · Scoring & Cutting Balon Plak Modifikasyonu (3B & OCT/Floroskopi)',
    disclaimer: 'Eğitim amaçlı 3B koroner plak modifikasyonu simülatörüdür; klinik karar veya cihaz kullanım kılavuzunun (IFU) yerine geçmez.'
  },
  en: {
    title: 'Cardia · Scoring & Cutting Balloon Plaque Modification (3D & OCT/Fluoro)',
    disclaimer: 'Educational 3D coronary plaque modification simulator; does not replace clinical judgment or device instructions for use (IFU).'
  }
});

export const LESION_PRESETS = Object.freeze([
  {
    id: 'fibrocalcific',
    label: w('Fibrokalsifik Plak (220° kalsiyum)', 'Fibrocalcific Plaque (220° calcium)'),
    calciumArcDeg: 220,
    calciumThicknessMm: 0.72,
    stenosisPct: 74,
    isIsr: false,
    recoilFactor: 0.35,
    note: w(
      'Eksantrik-ağır fibrokalsifik plak: düz balon sağlıklı duvarı gererken kalsifik segment açılmadan kalabilir; fokal kuvvetli balonlar plağı kontrollü kırar.',
      'Eccentric-heavy fibrocalcific plaque: plain balloons stretch the healthy wall while leaving calcium unexpanded; focal-force elements incise the plaque cleanly.'
    )
  },
  {
    id: 'concentric-calcium',
    label: w('Konsantrik Ağır Kalsiyum (360° halka)', 'Concentric Severe Calcium (360° ring)'),
    calciumArcDeg: 360,
    calciumThicknessMm: 0.95,
    stenosisPct: 78,
    isIsr: false,
    recoilFactor: 0.42,
    note: w(
      '360° kalsifik halka: düz NC balonda belirgin "dog-boning" (kemikleşme) görülür. Cutting veya Scoring balon ile 3 eksende fraktür oluşturmadan stentleme malapozisyona yol açar.',
      '360° calcified napkin ring: plain NC balloons dog-bone sharply. Creating 3-point calcium fractures with Cutting or Scoring balloons before stenting prevents under-expansion.'
    )
  },
  {
    id: 'isr',
    label: w('Stent İçi Restenoz (ISR · Kaygan neointima)', 'In-Stent Restenosis (ISR · Slippery neointima)'),
    calciumArcDeg: 140,
    calciumThicknessMm: 0.45,
    stenosisPct: 76,
    isIsr: true,
    recoilFactor: 0.50,
    note: w(
      'Eski stent içi kaygan fibrotik neointima: standart balon şişirilirken ileri-geri kayar ("watermelon-seeding"). Scoring telleri ve Cutting bıçakları dokuya kilitlenip kaymayı engeller.',
      'Slippery neointimal hyperplasia inside an old stent: standard balloons slip axially ("watermelon-seeding"). Scoring wires and Cutting blades anchor into tissue to stop slippage.'
    )
  },
  {
    id: 'ostial-fibrotic',
    label: w('Fibrotik / Ostiyal Rijit Plak (Elastik recoil)', 'Fibrotic / Ostial Rigid Plaque (Elastic recoil)'),
    calciumArcDeg: 120,
    calciumThicknessMm: 0.55,
    stenosisPct: 72,
    isIsr: false,
    recoilFactor: 0.58,
    note: w(
      'Yoğun kollajen ve elastin içeren rijit fibrotik lezyon: yüksek basınçlı düz balon sonrası belirgin elastik geri çekilme (recoil) olur; mikro-insizyonlar gerilimi boşaltır.',
      'Dense collagen-rich rigid fibrotic lesion: exhibits strong elastic recoil after plain ballooning; controlled micro-incisions release circumferential hoop tension.'
    )
  }
]);

export const DEFAULT_ANATOMY = Object.freeze({
  vesselDiamMm: 3.0,
  lesionId: 'concentric-calcium'
});

function buildSteps(deviceId, labelTr, labelEn, mechanismTr, mechanismEn, isPlain = false) {
  return [
    {
      id: 'wire-image',
      phase: 'prepare',
      title: w('0.014" tel & OCT/IVUS değerlendirmesi', '0.014" wire & OCT/IVUS assessment'),
      action: w('Lezyonu telle ve haritala', 'Wire & map calcified lesion'),
      note: w(
        'Distal damar 0.014" tel ile geçilir. İntravasküler görüntüleme ile kalsiyum arkı (>180°), kalınlık (>0.5 mm) ve referans damar çapı belirlenerek plak modifikasyon stratejisi seçilir.',
        'Cross with a 0.014" wire. Intravascular imaging quantifies calcium arc (>180°), thickness (>0.5 mm), and reference vessel diameter to guide plaque modification.'
      )
    },
    {
      id: 'deliver',
      phase: 'deliver',
      title: w(`${labelTr} lezyon içine ilerletilir`, `Deliver ${labelEn} across lesion`),
      action: w('Balonu lezyona konumlandır', 'Position balloon across lesion'),
      note: isPlain
        ? w(
            'Düşük profilli NC balon lezyonun ortasına hizalanır. Yüzeyinde sabitleyici bıçak veya tel olmadığı için kaygan ISR veya kalsifik omuzlarda kayma riski taşır.',
            'Low-profile NC balloon is centered across the lesion. Without anchoring blades or scoring wires, it remains prone to axial slippage on slippery ISR or rigid shoulders.'
          )
        : w(
            `${labelTr} (1:1 veya 0.9:1 çap oranında) lezyon ortasına ilerletilir. Şişirilmeden önce kesici/skorlayıcı elemanlar balon katları içinde korunarak damar duvarına zarar vermez.`,
            `Advance the ${labelEn} (0.9:1–1:1 sizing) across the lesion. While deflated, blades/wires remain tucked safely within balloon folds to protect proximal endothelium.`
          )
    },
    {
      id: 'anchor',
      phase: 'modify',
      title: isPlain
        ? w('Düşük basınç şişirme (4 atm · Kayma eğilimi)', 'Low-pressure inflation (4 atm · Slippage risk)')
        : w('Düşük basınçla dokuya kilitlenme (3–4 atm)', 'Low-pressure anchoring (3–4 atm)'),
      action: w('4 atm ile lezyona temas et', 'Inflate to 4 atm for engagement'),
      note: isPlain
        ? w(
            '4 atm basınçta düz NC balon sert plak omuzlarında temas eder; ISR veya eksantrik plakta balon proksimal/distale doğru kayabilir ("watermelon-seeding").',
            'At 4 atm, a plain balloon touches the rigid plaque shoulders and can slip proximally or distally ("watermelon-seeding") in ISR or eccentric lesions.'
          )
        : w(
            `3–4 atm'de ${mechanismTr} plak yüzeyine gömülerek mekanik çapa oluşturur. Balonun kayması ("watermelon-seeding") tamamen önlenir.`,
            `At 3–4 atm, ${mechanismEn} engage the plaque surface as mechanical anchors, completely eliminating watermelon-seeding slippage.`
          )
    },
    {
      id: 'step-inflate',
      phase: 'modify',
      title: isPlain
        ? w('Yüksek basınç (14 atm · Dog-boning başlar)', 'High pressure (14 atm · Dog-boning begins)')
        : w('Kademeli şişirme (8–10 atm · Fokal stres)', 'Stepwise inflation (8–10 atm · Focal stress)'),
      action: w('Kademeli olarak şişir', 'Inflate stepwise'),
      note: isPlain
        ? w(
            '14 atm\'de dirençli kalsiyum halkası ortada balonu sıkar; balon enerjisi sağlıklı proksimal ve distal kenarlara kaçarak tipik "dog-boning" deformasyonu yaratır.',
            'At 14 atm, the unyielding calcium ring pinches the balloon waist while pressure escapes to the compliant proximal and distal edges, creating classic dog-boning.'
          )
        : w(
            'Basınç yavaşça (5 saniyede 1 atm) artırılır. Çevresel gerilim ince temas hattında 15–25 kat yoğunlaşarak düşük basınçta kontrollü plak insizyonu / kalsiyum kırığı başlatır.',
            'Pressure rises slowly (1 atm per 5 s). Hoop stress concentrates 15–25× along the narrow contact elements, initiating controlled plaque incision and calcium fracture at lower pressure.'
          )
    },
    {
      id: 'peak-fracture',
      phase: 'modify',
      title: isPlain
        ? w('Aşırı basınç (20 atm · Kontrolsüz kenar diseksiyonu)', 'Extreme pressure (20 atm · Uncontrolled dissection)')
        : w('Kontrollü plak insizyonu & kalsiyum fraktürü', 'Controlled plaque incision & calcium fracture'),
      action: w('Tam modifikasyon basıncına çık', 'Reach full modification pressure'),
      note: isPlain
        ? w(
            '20 atm\'de plak nihayet zayıf kalsiyum-sağlıklı duvar bileşkesinden kontrolsüz şekilde yırtılır; kenar diseksiyonu ve düzensiz lümen kazancı oluşur.',
            'At 20 atm, the plaque ruptures unpredictably at the calcium-healthy wall hinge, producing an uncontrolled edge dissection flap and asymmetric lumen gain.'
          )
        : w(
            'Plak 3 simetrik eksende (120°) derin, kontrollü uzunlamasına oluklarla yarılır; kalsiyum halkası kırılarak damar kompliyansı geri kazanılır ve kontrolsüz diseksiyon önlenir.',
            'The plaque splits cleanly along 3 symmetric longitudinal channels (120°), fracturing the calcified ring, restoring vessel compliance, and preventing uncontrolled spiral dissection.'
          )
    },
    {
      id: 'deflate-check',
      phase: 'finish',
      title: w('Balon indirme & modifiye lümen kontrolü', 'Deflate & inspect modified lumen'),
      action: w('Balonu indir ve geri çek', 'Deflate & withdraw balloon'),
      note: isPlain
        ? w(
            'Düz NC balon indirildiğinde elastik recoil nedeniyle lümen yeniden daralır ve kenar diseksiyon flebi lümen içine sarkabilir.',
            'Upon deflation of the plain NC balloon, elastic recoil narrows the lumen again while an uncontrolled dissection flap protrudes into flow.'
          )
        : w(
            'Yavaş negatif basınçla balon indirilir (bıçaklar/teller katların içine geri çekilir). OCT/Lümen içi görünümde düzgün 3 eksenli insizyon kanalları ve genişlemiş lümen izlenir.',
            'Deflate slowly under negative suction so blades/wires fold safely back inside the profile. Inside-lumen and OCT views reveal crisp 3-axis modification grooves and durable lumen gain.'
          )
    },
    {
      id: 'final-stent',
      phase: 'finish',
      title: w('Final DES stentleme & simetrik ekspansiyon', 'Final DES deployment & symmetric expansion'),
      action: w('İlaç salınımlı stenti (DES) aç', 'Deploy final DES stent'),
      note: isPlain
        ? w(
            'Yetersiz plak modifikasyonu nedeniyle DES kalsifik segmentte eliptik ve eksik açılır (düşük MSA < %75), bu da stent trombozu ve restenoz riskini artırır.',
            'Because calcium was not cleanly fractured, the DES remains under-expanded and eccentric (MSA < 75%), elevating risks of stent thrombosis and restenosis.'
          )
        : w(
            'Kırılmış kalsiyum halkası ve gevşemiş fibrotik plak sayesinde DES dairesel, simetrik ve tam apozisyonla açılır (MSA > %90).',
            'With the calcified ring fractured and hoop tension relieved, the DES expands circularly with full wall apposition and optimal minimal stent area (MSA > 90%).'
          )
    }
  ];
}

export const DEVICES = Object.freeze([
  {
    id: 'cutting',
    name: w('Cutting Balon (Wolverine · 3–4 Mikro-Bıçak)', 'Cutting Balloon (Wolverine · 3–4 Micro-Blades)'),
    short: w('Cutting Balon', 'Cutting Balloon'),
    elementKind: 'blades',
    bladeCount: 3,
    nominalAtm: 6,
    ratedBurstAtm: 12,
    stressMultiplier: 25,
    summary: w(
      'Balon üzerine monte 3–4 uzunlamasına paslanmaz çelik mikro-aterotom bıçağı (0.127 mm). Düşük basınçta (6–12 atm) en keskin kontrollü plak insizyonunu sağlar; ISR ve fibrokalsifik lezyonlarda kaymayı önler.',
      '3–4 longitudinal stainless-steel micro-atherotome blades (0.127 mm) bonded to the balloon. Delivers the sharpest controlled plaque incisions at low pressure (6–12 atm), ideal for ISR and focal fibrocalcific rings.'
    ),
    steps: buildSteps(
      'cutting',
      'Cutting Balon',
      'Cutting Balloon',
      '3 paslanmaz çelik mikro-bıçak',
      '3 stainless-steel micro-blades',
      false
    )
  },
  {
    id: 'scoring-helical',
    name: w('Helikal Scoring Balon (AngioSculpt · Nitinol Kafes)', 'Helical Scoring Balloon (AngioSculpt · Nitinol Cage)'),
    short: w('Helikal Scoring', 'Helical Scoring'),
    elementKind: 'helical',
    bladeCount: 3,
    nominalAtm: 8,
    ratedBurstAtm: 16,
    stressMultiplier: 18,
    summary: w(
      'Balonu spiral olarak saran 3 dikdörtgen nitinol skorlama teli. Cutting balona göre daha esnek ve geçilebilir (düşük profil); kıvrımlı kalsifik damarlarda spiral kuvvet konsantrasyonu ile kaymadan plak kırar.',
      '3 rectangular helical nitinol scoring struts wrapped around the balloon. More flexible and deliverable than rigid cutting blades in tortuous calcified anatomy while still locking against slippage.'
    ),
    steps: buildSteps(
      'scoring-helical',
      'Helikal Scoring Balon',
      'Helical Scoring Balloon',
      '3 spiral nitinol skorlama teli',
      '3 helical nitinol scoring struts',
      false
    )
  },
  {
    id: 'scoring-nc',
    name: w('Yüksek Basınçlı NC Scoring (NSE Alpha / Scoreflex)', 'High-Pressure NC Scoring (NSE Alpha / Scoreflex)'),
    short: w('NC Scoring (Yüksek Basınç)', 'NC Scoring (High-P)'),
    elementKind: 'rails',
    bladeCount: 3,
    nominalAtm: 12,
    ratedBurstAtm: 20,
    stressMultiplier: 16,
    summary: w(
      'Üçgen kesitli 3 uzunlamasına skorlama rayını yüksek basınçlı (20 atm) non-kompliyan (NC) balonla birleştirir. Ağır 360° kalsiyumda hem fokal kırık hem yüksek radyal kuvvet sağlar.',
      'Combines 3 triangular longitudinal scoring rails with a high-pressure (20 atm) non-compliant balloon. Delivers both focal-force scoring and high radial force for heavy 360° calcium.'
    ),
    steps: buildSteps(
      'scoring-nc',
      'NC Scoring Balon',
      'NC Scoring Balloon',
      '3 üçgen kesitli uzunlamasına ray',
      '3 triangular longitudinal rails',
      false
    )
  },
  {
    id: 'plain-nc',
    name: w('Standart NC Balon (Kontrol · Bıçaksız)', 'Plain NC Balloon (Control · No Elements)'),
    short: w('Standart NC (Kontrol)', 'Plain NC (Control)'),
    elementKind: 'none',
    bladeCount: 0,
    nominalAtm: 12,
    ratedBurstAtm: 22,
    stressMultiplier: 1,
    summary: w(
      'Skorlayıcı veya kesici elemanı olmayan standart yüksek basınçlı NC balon. Ağır kalsiyumda "dog-boning" (kemikleşme), ISR\'de kayma ve kalsiyum sınırında kontrolsüz diseksiyon riskini karşılaştırmalı gösterir.',
      'Standard high-pressure NC balloon without scoring wires or blades. Demonstrates dog-boning in heavy calcium, axial slippage in ISR, and unpredictable hinge dissection for direct comparison.'
    ),
    steps: buildSteps(
      'plain-nc',
      'Standart NC Balon',
      'Plain NC Balloon',
      'düz balon yüzeyi',
      'smooth balloon surface',
      true
    )
  }
]);

export const DEVICE_BY_ID = Object.freeze(Object.fromEntries(DEVICES.map((d) => [d.id, d])));

export const DEVICE_METRICS = Object.freeze({
  cutting: {
    stressX: '25×',
    maxAtm: '12 atm',
    profileF: '3.6–4.0F',
    slippage: w('Çok düşük (kilitli)', 'Very low (locked)'),
    dissection: w('Kontrollü mikro-insizyon', 'Controlled micro-incision'),
    msaPct: 92,
    crossability: w('Orta (rijit bıçaklar)', 'Moderate (rigid blades)')
  },
  'scoring-helical': {
    stressX: '18×',
    maxAtm: '16 atm',
    profileF: '3.2–3.5F',
    slippage: w('Çok düşük (spiral çapa)', 'Very low (spiral anchor)'),
    dissection: w('Kontrollü spiral skorlama', 'Controlled helical scoring'),
    msaPct: 89,
    crossability: w('Yüksek (esnek nitinol)', 'High (flexible nitinol)')
  },
  'scoring-nc': {
    stressX: '16×',
    maxAtm: '20 atm',
    profileF: '3.2–3.4F',
    slippage: w('Düşük (üçgen ray)', 'Low (triangular rails)'),
    dissection: w('Kontrollü + yüksek radyal', 'Controlled + high radial'),
    msaPct: 91,
    crossability: w('Yüksek', 'High')
  },
  'plain-nc': {
    stressX: '1×',
    maxAtm: '22 atm',
    profileF: '2.7–3.0F',
    slippage: w('Yüksek (watermelon-seeding)', 'High (watermelon-seeding)'),
    dissection: w('Yüksek (kenar/spiral yırtık)', 'High (hinge/spiral tear)'),
    msaPct: 71,
    crossability: w('En yüksek', 'Highest')
  }
});

export const UI_TEXT = Object.freeze({
  tr: {
    kicker: 'GİRİŞİMSEL KARDİYOLOJİ · PLAK MODİFİKASYONU STÜDYOSU',
    heading: 'Scoring & Cutting Balon PCI Simülatörü',
    lead: 'Kalsifik plak, fibrotik darlık ve stent içi restenozda (ISR) Cutting balon mikro-bıçakları ile Helikal/NC Scoring balonların plak kırılma mekaniğini 3B damar kesiti, lümen içi görünüm, floroskopi ve canlı OCT kesitinde adım adım inceleyin.',
    lesionLabel: 'Plak / Lezyon Fenotipi',
    diamLabel: 'Referans Damar Çapı',
    panel3d: '3B DAMAR, BIÇAKLAR & LÜMEN İÇİ',
    panelRight: 'FLOROSKOPİ & CANLI OCT KESİT',
    camCutaway: 'Kesit',
    camEndView: 'Lümen İçi (End View)',
    camFlyThrough: 'Lümen İçi Uçuş',
    stressToggle: 'Stres & Kırık Haritası',
    modeOct: 'OCT Kesit',
    modeFluoro: 'Floroskopi',
    expand: 'Genişlet',
    collapse: 'Küçült',
    flyDepth: 'Uçuş konumu:',
    autoFly: 'Otomatik Uçuş',
    stopFly: 'Durdur',
    stepOf: (i, n) => `ADIM ${i} / ${n}`,
    undo: 'Geri',
    play: 'Oynat',
    pause: 'Duraklat',
    restart: 'Başa Al',
    allSteps: 'Tüm Adımlar',
    compareTitle: 'Cihazları Yan Yana Karşılaştır (Modifiye Plak & Final Stent)',
    compareLead: 'Standart NC balonun dog-boning / diseksiyon davranışını Cutting veya Scoring balonların 3 eksenli kontrollü plak kırığı ile aynı anda karşılaştırın.',
    compareLeft: 'Sol Görünüm',
    compareRight: 'Sağ Görünüm',
    compareCut: 'Kesit',
    compareEnd: 'Lümen İçi',
    compareStress: 'Stres Haritası',
    colDevice: 'Cihaz',
    colStress: 'Fokal Stres',
    colMaxAtm: 'Maks. Basınç',
    colSlip: 'Kayma Riski',
    colDiss: 'Damar Yanıtı',
    colCross: 'Geçilebilirlik',
    colMsa: 'Final MSA',
    legendWire: '0.014" tel',
    legendCalcium: 'Kalsifik plak',
    legendBlade: 'Bıçak / Scoring teli',
    legendFracture: 'Kontrollü kırık oluğu',
    legendDissect: 'Kontrolsüz diseksiyon',
    legendStent: 'Final DES stenti'
  },
  en: {
    kicker: 'INTERVENTIONAL CARDIOLOGY · PLAQUE MODIFICATION STUDIO',
    heading: 'Scoring & Cutting Balloon PCI Simulator',
    lead: 'Explore focal-force plaque modification in calcified lesions, rigid fibrotic stenosis, and slippery ISR with 3D vessel cutaway, inside-lumen End View, fly-through, fluoroscopy, and live OCT cross-section.',
    lesionLabel: 'Plaque / Lesion Phenotype',
    diamLabel: 'Reference Vessel Diameter',
    panel3d: '3D VESSEL, BLADES & INSIDE LUMEN',
    panelRight: 'FLUOROSCOPY & LIVE OCT CROSS-SECTION',
    camCutaway: 'Cut Open',
    camEndView: 'Inside Lumen (End View)',
    camFlyThrough: 'Intraluminal Fly-Through',
    stressToggle: 'Stress & Fracture Map',
    modeOct: 'OCT Cross-Section',
    modeFluoro: 'Fluoroscopy',
    expand: 'Expand',
    collapse: 'Exit Expand',
    flyDepth: 'Fly depth:',
    autoFly: 'Auto Fly',
    stopFly: 'Stop',
    stepOf: (i, n) => `STEP ${i} / ${n}`,
    undo: 'Back',
    play: 'Play',
    pause: 'Pause',
    restart: 'Restart',
    allSteps: 'All Steps',
    compareTitle: 'Compare Devices Side-by-Side (Modified Plaque & Final Stent)',
    compareLead: 'Contrast plain NC dog-boning and edge dissection directly against 3-axis controlled incision and calcium fracture from Cutting or Scoring balloons.',
    compareLeft: 'Left View',
    compareRight: 'Right View',
    compareCut: 'Cut Open',
    compareEnd: 'Inside Lumen',
    compareStress: 'Stress Map',
    colDevice: 'Device',
    colStress: 'Focal Stress',
    colMaxAtm: 'Max Pressure',
    colSlip: 'Slippage Risk',
    colDiss: 'Vessel Response',
    colCross: 'Crossability',
    colMsa: 'Final MSA',
    legendWire: '0.014" wire',
    legendCalcium: 'Calcified plaque',
    legendBlade: 'Blade / Scoring wire',
    legendFracture: 'Controlled fracture groove',
    legendDissect: 'Uncontrolled dissection',
    legendStent: 'Final DES stent'
  }
});
