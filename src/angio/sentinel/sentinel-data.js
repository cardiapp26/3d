// Sentinel Cerebral Embolic Protection Simulator · bilingual data, arch variants & 15-step workflow.
// Plain ES module (no DOM / Three.js) so Node tests verify every phase, lock state and step.

const w = (tr, en) => Object.freeze({ tr, en });

export const SHELL_TEXT = Object.freeze({
  tr: {
    title: 'Cardia · Sentinel Serebral Emboli Koruma Simülatörü (3B Ark & Elcik)',
    disclaimer: 'Eğitim amaçlı 3B Sentinel serebral koruma simülatörüdür; cihaz kullanım kılavuzu (IFU) veya klinik eğitimin yerine geçmez.'
  },
  en: {
    title: 'Cardia · Sentinel Cerebral Embolic Protection Simulator (3D Arch & Handle)',
    disclaimer: 'Educational 3D Sentinel cerebral protection simulator; does not replace official device IFU or clinical proctoring.'
  }
});

export const ARCH_VARIANTS = Object.freeze([
  {
    id: 'type1',
    name: w('Tip I Aort Arkı (Standart)', 'Type I Aortic Arch (Standard)'),
    note: w('Büyük damar çıkışları dış eğrilik hizasında; standart artikülasyon ile LCCA kanülasyonu öngörülebilir.', 'Great vessels originate at the outer arch plane; predictable LCCA engagement with standard sheath articulation.')
  },
  {
    id: 'type2',
    name: w('Tip II Aort Arkı', 'Type II Aortic Arch'),
    note: w('İnnominat arter dış ve iç eğrilik arasında çıkar; Knob 2 ile daha belirgin artikülasyon ve dikkatli tork gerekir.', 'Innominate originates between outer and inner arch planes; requires deeper Knob 2 articulation and controlled torque.')
  },
  {
    id: 'type3',
    name: w('Tip III Aort Arkı (Dik / Zorlu)', 'Type III Aortic Arch (Steep)'),
    note: w('Damar çıkışları iç eğriliğin altında; karinaya oturmak için tam artikülasyon ve stabil 0.014" tel desteği kritik.', 'Great vessels originate below the inner curve; full sheath articulation and stable 0.014" wire support are essential.')
  },
  {
    id: 'bovine',
    name: w('Bovin Ark (Ortak Kök)', 'Bovine Arch (Common Origin)'),
    note: w('Sol ana karotis innominat kökten çıkar; karina çok kısadır, proksimal filtrenin LCCA ağzını kapatmamasına dikkat edilir.', 'LCCA arises from the innominate trunk; very short carina: avoid covering the LCCA ostium with the proximal filter.')
  }
]);

export const PHASES = Object.freeze([
  { id: 'position', label: w('Konumlandır', 'Position') },
  { id: 'deployment', label: w('Açma (Deploy)', 'Deployment') },
  { id: 'tavr', label: w('TAVI & Emboli', 'During TAVI') },
  { id: 'retrieval', label: w('Geri Toplama', 'Retrieval') },
  { id: 'table', label: w('Masa Üstü', 'On the Table') }
]);

export const COMPONENTS_LEGEND = Object.freeze([
  { id: 'wire', color: '#cbd5e1', label: w('0.014" Tel', '0.014" Wire') },
  { id: 'catheter', color: '#64748b', label: w('6F Kateter', '6F Catheter') },
  { id: 'proxFilter', color: '#f59e0b', label: w('Proksimal Filtre (15 mm)', 'Proximal Filter (15 mm)') },
  { id: 'sheath', color: '#38bdf8', label: w('Artiküle Kılıf', 'Articulating Sheath') },
  { id: 'distFilter', color: '#fbbf24', label: w('Distal Filtre (10 mm)', 'Distal Filter (10 mm)') },
  { id: 'pigtail', color: '#22d3ee', label: w('Pigtail (NCC)', 'Pigtail (NCC)') },
  { id: 'tavrCatheter', color: '#f8fafc', label: w('TAVI Taşıyıcı', 'TAVI Delivery') },
  { id: 'debris', color: '#fb7185', label: w('Emboli / Debris (5×)', 'Embolic Debris (5×)') }
]);

export const SENTINEL_STEPS = Object.freeze([
  {
    id: 'position-device',
    phase: 'position',
    title: w('Cihazı İnnominat Artere Konumlandır', 'Position the device in the innominate'),
    action: w('Kateteri sağ radiyalden ilerlet', 'Advance catheter via right radial'),
    effect: w('6F Sentinel kateteri 0.014" kılavuz tel (~10 cm önde) üzerinden sağ radiyal yolla çıkıcı aortaya ilerletilir; ACT > 250 sn doğrulanır, pigtail NCC\'dedir.', 'Advance the 6F Sentinel catheter over a 0.014" wire (~10 cm ahead) from right radial access until the sheathed proximal filter sits in the innominate; confirm ACT > 250 s with pigtail in NCC.'),
    frontLock: 'closed',
    rearLock: 'closed',
    cue: 'advance'
  },
  {
    id: 'pull-slider-1',
    phase: 'deployment',
    title: w('Slider 1\'i Geri Çek (Proksimal Filtre)', 'Pull back Slider 1 (Proximal Filter)'),
    action: w('Slider 1\'i geri çek', 'Pull back Slider 1'),
    effect: w('15 mm proksimal filtre innominat arter ostiumundan 1.5–2 cm içeride açılır; kılavuz tel kateter içine geri alınır (en fazla 2 yeniden konumlandırma).', 'Uncovers the 15 mm proximal filter 1.5–2 cm past the innominate origin; withdraw the 0.014" wire back inside the catheter (max 2 repositions).'),
    frontLock: 'closed',
    rearLock: 'closed',
    cue: 'slider1-back'
  },
  {
    id: 'retract-rear-slight',
    phase: 'deployment',
    title: w('Arka Elciği Hafifçe Geri Çek', 'Retract the rear handle slightly'),
    action: w('Front Lock aç & arka elciği çek', 'Open Front Lock & retract rear handle'),
    effect: w('Front Lock açılır; arka elcik hafifçe geri çekilerek mavi artiküle kılıf çıkıcı aortadan ark tepesine doğru yükseltilir.', 'Open the Front Lock and gently retract the rear handle to lift the blue articulating sheath out of the ascending aorta toward the arch.'),
    frontLock: 'open',
    rearLock: 'closed',
    cue: 'rear-retract'
  },
  {
    id: 'rotate-knob-2',
    phase: 'deployment',
    title: w('Knob 2\'yi Çevir (Kılıfı Kıvır)', 'Rotate Knob 2 (Articulate sheath)'),
    action: w('Knob 2 ile kılıf ucunu kıvır', 'Rotate Knob 2 to curl sheath'),
    effect: w('Knob 2 çevrilerek 4.0 cm\'lik mavi artiküle kılıfın ucu sol ana karotis yönüne doğru kıvrılır.', 'Rotating Knob 2 curls the 4.0 cm blue articulating sheath tip toward the left common carotid ostium.'),
    frontLock: 'open',
    rearLock: 'closed',
    cue: 'knob2-curl'
  },
  {
    id: 'turn-and-wire-lcca',
    phase: 'deployment',
    title: w('Arka Elciği Döndür ve Sol Karotisi Telle', 'Turn rear handle & wire the left carotid'),
    action: w('Kılıfı yönlendir & LCCA\'yı telle', 'Torque handle & wire LCCA'),
    effect: w('LAO 30° floroskopide arka elcik çevrilerek kıvrık uç sol ana karotise hizalanır; 0.014" tel LCCA içine ≤5 cm ilerletilir.', 'Under LAO 30° fluoroscopy, torque the rear handle to align the curved tip with the LCCA ostium and advance the 0.014" wire ≤5 cm into the LCCA.'),
    frontLock: 'open',
    rearLock: 'closed',
    cue: 'rear-turn'
  },
  {
    id: 'retract-rear-full',
    phase: 'deployment',
    title: w('Arka Elciği Tam Çek (Karinaya Oturt)', 'Retract rear handle fully onto carina'),
    action: w('Artiküle kılıfı karinaya oturt', 'Seat articulating sheath on carina'),
    effect: w('Arka elcik nazikçe tam geri çekilir; artiküle kılıfın U-kıvrımı innominat–LCCA karinasına oturur ve ucu LCCA ağzından içeri girer.', 'Retract the rear handle fully so the articulating sheath U-bend seats gently on the innominate–LCCA carina with the tip inside the LCCA.'),
    frontLock: 'open',
    rearLock: 'closed',
    cue: 'rear-retract'
  },
  {
    id: 'advance-slider-3',
    phase: 'deployment',
    title: w('Slider 3\'ü İlerlet (Distal Filtre)', 'Advance Slider 3 (Distal Filter)'),
    action: w('Slider 3 ile distal filtreyi aç', 'Advance Slider 3 to deploy distal filter'),
    effect: w('Front Lock kapatılır, Rear Lock açılır ve Slider 3 ilerletilerek 10 mm distal filtre LCCA içine 1.5–2 cm yerleştirilir; ardından Rear Lock kilitlenir.', 'Close Front Lock, open Rear Lock, and advance Slider 3 to deploy the 10 mm distal filter 1.5–2 cm inside the LCCA; then close Rear Lock.'),
    frontLock: 'closed',
    rearLock: 'open',
    cue: 'slider3-adv'
  },
  {
    id: 'tavr-catheter-in',
    phase: 'tavr',
    title: w('TAVI Taşıyıcı Kateteri Arkı Geçer', 'TAVI delivery catheter crosses the arch'),
    action: w('TAVI kateterini ilerlet', 'Advance TAVI delivery catheter'),
    effect: w('Büyük çaplı TAVI taşıyıcı sistemi her iki filtre ağzının altından geçerek aort köküne iner; filtrelerin yerinden oynamadığı skopide doğrulanır.', 'The large-bore TAVI delivery catheter tracks across the aortic arch below both filter mouths while fluoroscopy confirms stable filter apposition.'),
    frontLock: 'closed',
    rearLock: 'closed',
    cue: 'none'
  },
  {
    id: 'tavr-valve-deployed',
    phase: 'tavr',
    title: w('Kapak İmplantasyonu & Emboli Yakalama', 'Valve deployed & embolic debris capture'),
    action: w('Kapağı aç & debris akışını izle', 'Deploy valve & observe debris capture'),
    effect: w('Kalsifik yaprakçık ve aort duvarından kopan emboli partikülleri kan akımıyla her iki filtrede yakalanır. Sol subklavyen (ve sol vertebral) korunmasız olduğu için bir miktar debris oraya kaçabilir.', 'Calcific, thrombotic, and tissue debris dislodged during TAVI rides the blood stream into both filters. Because the left subclavian (and left vertebral) is uncovered, some debris can still enter it.'),
    frontLock: 'closed',
    rearLock: 'closed',
    cue: 'none'
  },
  {
    id: 'retract-slider-3',
    phase: 'retrieval',
    title: w('Slider 3\'ü Geri Çek (Distal Filtreyi Kapat)', 'Retract Slider 3 (Recapture distal filter)'),
    action: w('Rear Lock aç & Slider 3\'ü çek', 'Open Rear Lock & retract Slider 3'),
    effect: w('Rear Lock açılır, kılavuz tel kateter içine alınır ve Slider 3 geri çekilerek distal filtre yakaladığı debrisle birlikte artiküle kılıfa çekilir.', 'Open Rear Lock, keep the wire inside the catheter, and retract Slider 3 to draw the distal filter and captured debris cleanly into the articulating sheath.'),
    frontLock: 'closed',
    rearLock: 'open',
    cue: 'slider3-back'
  },
  {
    id: 'advance-rear-handle',
    phase: 'retrieval',
    title: w('Arka Elciği İlerlet (Karinadan Ayrıl)', 'Advance rear handle off carina'),
    action: w('Front Lock aç & arka elciği it', 'Open Front Lock & advance rear handle'),
    effect: w('Rear Lock kapatılır, Front Lock açılır ve arka elcik ilerletilerek artiküle kılıf karinadan nazikçe kaldırılır.', 'Close Rear Lock, open Front Lock, and advance the rear handle to lift the articulating sheath cleanly off the carina.'),
    frontLock: 'open',
    rearLock: 'closed',
    cue: 'rear-adv'
  },
  {
    id: 'straighten-knob-2',
    phase: 'retrieval',
    title: w('Knob 2\'yi Geri Çevir (Kılıfı Düzleştir)', 'Rotate Knob 2 back (Straighten sheath)'),
    action: w('Knob 2 ile kılıfı düzleştir', 'Rotate Knob 2 back to straighten'),
    effect: w('0.014" tel öne doğru ilerletilirken Knob 2 ters yönde çevrilerek artiküle kılıf tamamen düzleştirilir.', 'Advance the 0.014" wire forward while unwinding Knob 2 to completely straighten the articulating sheath.'),
    frontLock: 'open',
    rearLock: 'closed',
    cue: 'knob2-straight'
  },
  {
    id: 'advance-slider-1',
    phase: 'retrieval',
    title: w('Slider 1\'i İlerlet (Proksimal Filtreyi Kapat)', 'Advance Slider 1 (Resheath proximal filter)'),
    action: w('Slider 1 ile proksimal filtreyi kapat', 'Advance Slider 1 to resheath proximal filter'),
    effect: w('Her iki kilit kapalıyken Slider 1 ileri itilerek 15 mm proksimal filtre yakaladığı debrisle birlikte 6F kılıf içine toplanır.', 'With both locks closed, advance Slider 1 to resheath the 15 mm proximal filter along with its captured debris into the 6F catheter.'),
    frontLock: 'closed',
    rearLock: 'closed',
    cue: 'slider1-adv'
  },
  {
    id: 'withdraw-device',
    phase: 'retrieval',
    title: w('Sistemi Geri Çek', 'Withdraw the entire device'),
    action: w('Kateteri sağ radiyalden çıkar', 'Withdraw via right radial'),
    effect: w('0.014" tel ~10 cm önde kalacak şekilde tüm 6F Sentinel sistemi floroskopi altında sağ subklavyen ve radiyal arterden çıkarılır.', 'Withdraw the entire 6F Sentinel system under fluoroscopy through the right subclavian and radial artery with the wire leading ~10 cm ahead.'),
    frontLock: 'closed',
    rearLock: 'closed',
    cue: 'withdraw'
  },
  {
    id: 'on-the-table',
    phase: 'table',
    title: w('Masa Üstü İnceleme: Filtreler Ne Yakaladı?', 'On the table: What the filters caught'),
    action: w('Her iki filtreyi steril masada aç', 'Open both filters on the sterile table'),
    effect: w('ALSTER ve SENTINEL histoloji serilerinde vakaların >%98\'inde makro/mikroskopik debris (arter duvarı, kalsiyum, kapak dokusu, trombüs) yakalanır; PROTECTED TAVR ve BHF PROTECT-TAVI randomize verileri klinik inme sonlanımlarını tartışmaya açmıştır.', 'In ALSTER and SENTINEL histology series, debris (arterial wall, calcium, valve tissue, thrombus) is captured in >98% of cases; PROTECTED TAVR and BHF PROTECT-TAVI randomized trials frame the clinical stroke-reduction debate.'),
    frontLock: 'closed',
    rearLock: 'closed',
    cue: 'none'
  }
]);

export const UI_TEXT = Object.freeze({
  tr: {
    kicker: 'YAPISAL KALP · SEREBRAL EMBOLİ KORUMA SİMÜLATÖRÜ',
    heading: 'Sentinel Serebral Koruma Sistemi',
    lead: 'Sağ radiyal 6F Sentinel kateterinin aort arkında adım adım yerleştirilmesi, elcik (Slider 1 / Knob 2 / Slider 3) senkronizasyonu, TAVI sırasında debris yakalanması ve masa üstü filtre incelemesi.',
    archLabel: 'Aort Arkı Tipi',
    panelArch: '3B AORT ARKI & FİLTRELER',
    panelTable: 'STERİL MASA · YAKALANAN DEBRİS',
    panelHandle: '3B SENTINEL ELCİĞİ (SENKRONİZE)',
    expand: 'Genişlet',
    collapse: 'Daralt',
    fluoroToggle: 'Floroskopi (LAO 30°)',
    frontLockLabel: 'Ön Kilit (Front)',
    rearLockLabel: 'Arka Kilit (Rear)',
    lockOpen: 'AÇIK',
    lockClosed: 'KİLİTLİ',
    whatsInside: 'İçindeki Bileşenler',
    stepOf: (i, n) => `ADIM ${i} / ${n}`,
    undo: 'Geri',
    play: 'Tümünü Oynat',
    pause: 'Duraklat',
    restart: 'Baştan',
    allSteps: 'Tüm Adımlar (15)',
    unprotectedNote: 'Sol subklavyen / sol vertebral arter korunmasızdır (~%10–15 arka dolaşım akımı).'
  },
  en: {
    kicker: 'STRUCTURAL HEART · CEREBRAL EMBOLIC PROTECTION SIMULATOR',
    heading: 'Sentinel Cerebral Protection System',
    lead: 'Step-by-step right-radial 6F Sentinel deployment in the aortic arch synchronized with the 3D delivery handle (Slider 1 / Knob 2 / Slider 3), embolic debris capture during TAVI, and back-table filter inspection.',
    archLabel: 'Aortic Arch Type',
    panelArch: '3D AORTIC ARCH & FILTERS',
    panelTable: 'BACK TABLE · CAPTURED DEBRIS',
    panelHandle: '3D SENTINEL HANDLE (SYNCHRONIZED)',
    expand: 'Expand',
    collapse: 'Collapse',
    fluoroToggle: 'Fluoroscopy (LAO 30°)',
    frontLockLabel: 'Front Lock',
    rearLockLabel: 'Rear Lock',
    lockOpen: 'OPEN',
    lockClosed: 'CLOSED',
    whatsInside: "What's inside",
    stepOf: (i, n) => `STEP ${i} OF ${n}`,
    undo: 'Undo',
    play: 'Play all',
    pause: 'Pause',
    restart: 'Restart',
    allSteps: 'All Steps (15)',
    unprotectedNote: 'Left subclavian / left vertebral artery remains unprotected (~10–15% posterior circulation).'
  }
});
