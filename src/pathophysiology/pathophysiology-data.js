// Cardiovascular Pathophysiology Studio: stations, didactic models, and bilingual content.
// High-yield clinical pathophysiology and mechanics integrated with interactive simulations.

const t = (tr, en) => ({ tr, en });

export const PATHOPHYS_GROUPS = [
  {
    id: 'electrophysiology',
    label: t('I. Kardiyak Elektrofizyoloji', 'I. Cardiac Electrophysiology')
  },
  {
    id: 'mechanics',
    label: t('II. Ventrikül Mekaniği, Döngü ve Oskültasyon', 'II. Ventricular Mechanics, Cycle & Auscultation')
  },
  {
    id: 'coronary',
    label: t('III. Koroner Dolaşım, Aterom ve İskemi', 'III. Coronary Circulation, Atheroma & Ischemia')
  },
  {
    id: 'myocardial-pericardial',
    label: t('IV. Kalp Yetersizliği, Miyokard ve Perikard', 'IV. Heart Failure, Myocardium & Pericardium')
  },
  {
    id: 'valvular-vascular-congenital',
    label: t('V. Kapak, Damar Basıncı ve Doğuştan Şantlar', 'V. Valvular, Vascular & Congenital')
  }
];

export const PATHOPHYS_STATIONS = [
  {
    id: 'electrophys',
    group: 'electrophysiology',
    title: t('Aritmi Mekanizmaları: Otomatisite, Tetiklenen Aktivite ve Reentri', 'Arrhythmia Mechanisms: Automaticity, Triggered Activity & Reentry'),
    shortTitle: t('Aritmi Mekanizmaları', 'Arrhythmia Mechanisms'),
    intro: t(
      'Ventriküler ve nodal aksiyon potansiyelleri, erken ve gecikmiş artı-depolarizasyonlar (EAD/DAD), tek yönlü blok ve reentri üçlüsü; modern fizyolojik Sol Dal Alanı Uyarımı (LBBAP/CSP).',
      'Ventricular vs nodal action potentials, early and delayed afterdepolarizations (EAD/DAD), unidirectional block and the reentry triad; modern Conduction System Pacing (LBBAP/CSP).'
    )
  },
  {
    id: 'flutter-af',
    group: 'electrophysiology',
    title: t('Flutter AF’ye dönünce ventrikül hızı neden yavaşlar?', 'Why does the ventricular rate slow when flutter becomes AF?'),
    shortTitle: t('Flutter → AF: Hız Neden Düşer?', 'Flutter → AF: Why the Rate Falls'),
    intro: t(
      'Atriyum hızlanır, ama ventrikül çoğu zaman yavaşlar. AV düğüme daha sık ve düzensiz gelen uyarıların bir kısmı düğüme girip içinde söner. Sönen uyarı ventriküle ulaşmaz, fakat düğümü yeniden refrakter bırakır.',
      'The atria speed up, yet the ventricles usually slow down. Impulses now reach the AV node more often and irregularly, and some of them enter it and die inside. They never reach the ventricles, but they leave the node refractory again.'
    )
  },
  {
    id: 'atrial-rhythms',
    group: 'electrophysiology',
    title: t('Atriyal Flutter Yönleri, Perimitral Flutter, Fokal AT ve MAT', 'Atrial Flutter Directions, Perimitral Flutter, Focal AT and MAT'),
    shortTitle: t('Atriyal Flutter, Fokal AT ve MAT', 'Atrial Flutter, Focal AT & MAT'),
    intro: t(
      'Uyarı cephesini iki atriyumun haritasında izleyin ve aynı anda EKG’de okuyun. Devrenin yönü veya odağın yeri değişince F ve P dalgasının yönü de değişir.',
      'Follow the wavefront on a map of both atria and read it on the ECG at the same moment. When the direction of the circuit or the site of the focus changes, the F or P wave changes with it.'
    )
  },
  {
    id: 'av-reentry',
    group: 'electrophysiology',
    title: t('WPW (Kent), Mahaim, Ortodromik ve Antidromik AVRT, AVNRT', 'WPW (Kent), Mahaim, Orthodromic and Antidromic AVRT, AVNRT'),
    shortTitle: t('WPW, Mahaim, AVRT ve AVNRT', 'WPW, Mahaim, AVRT & AVNRT'),
    intro: t(
      'Uyarının hangi yoldan indiğini ve hangi yoldan geri çıktığını kalp kesitinde, EKG’de ve merdiven diyagramında birlikte izleyin. İnen yol QRS’in genişliğini, çıkan yol P dalgasının yerini belirler.',
      'Follow which way the impulse goes down and which way it returns, on the heart section, the ECG and the ladder diagram together. The descending limb sets the QRS width; the ascending limb sets the place of the P wave.'
    )
  },
  {
    id: 'pvc-sites',
    group: 'electrophysiology',
    title: t('Ventriküler Ekstrasistoller: Lokalizasyona Göre EKG', 'Premature Ventricular Complexes: the ECG by Site of Origin'),
    shortTitle: t('VES Lokalizasyonu', 'PVC Localization'),
    intro: t(
      'Bir çıkış bölgesi seçin; uyarının ventriküllerde yayılımını, frontal vektörü ve 12 derivasyonu birlikte izleyin. Dalga bir derivasyona yaklaşıyorsa o derivasyonda R, uzaklaşıyorsa S büyür.',
      'Choose a site of origin and follow the spread through the ventricles, the frontal vector and the 12 leads together. A wave that moves towards a lead gives it a taller R; a wave that moves away gives it a deeper S.'
    )
  },
  {
    id: 'pv-loop',
    group: 'mechanics',
    title: t('Basınç-Hacim (PV) Döngüsü ve Ventrikül Mekaniği', 'Pressure-Volume (PV) Loop and Ventricular Mechanics'),
    shortTitle: t('PV Döngüsü', 'PV Loop'),
    intro: t(
      'Suga ve Sagawa zamanla değişen elastans çerçevesi: Ön-yük, ard-yük, kontraktilite (Ees) ve diyastolik sertlik (EDPVR) arasındaki etkileşimi canlı inceleyin.',
      'Time-varying elastance framework of Suga and Sagawa: interactively explore preload, afterload, inotropy (Ees) and diastolic stiffness (EDPVR).'
    )
  },
  {
    id: 'loads',
    group: 'mechanics',
    title: t('Ön Yük ve Ard Yük', 'Preload and Afterload'),
    shortTitle: t('Ön Yük / Ard Yük', 'Preload / Afterload'),
    intro: t(
      'Atan sol ventrikül kesiti ve kas şeridi benzetmesiyle ön yük ile ard yükü ayırın; basınç, boşluk yarıçapı ve duvar kalınlığının duvar stresine etkisini canlı izleyin.',
      'Separate preload from afterload with a beating LV section and a muscle-strip analogy; watch how pressure, cavity radius and wall thickness change wall stress.'
    )
  },
  {
    id: 'starling-laplace',
    group: 'mechanics',
    title: t('Frank-Starling Yasası ve Laplace Duvar Stresi', 'Frank-Starling Law and Laplace Wall Stress'),
    shortTitle: t('Starling ve Laplace', 'Starling & Laplace'),
    intro: t(
      'Miyofilament sarkomer gerim-uzunluk ilişkisi ile intrakaviter basınç, lümen yarıçapı ve duvar kalınlığının (Laplace yasası: σ = P·r / 2h) belirlediği duvar stresini ve ventriküler yeniden yapılanmayı simüle edin.',
      'Simulate sarcomere length-tension relations and myocardial wall stress determined by cavity pressure, radius and wall thickness (Laplace law: σ = P·r / 2h).'
    )
  },
  {
    id: 'physiology',
    group: 'mechanics',
    title: t('Görsel Fizyoloji Rehberi ve Pompa Eğrileri', 'Visual Physiology Guide & Pump Curves'),
    shortTitle: t('Fizyoloji Rehberi', 'Physiology Guide'),
    intro: t(
      'Pompa eğrileri (sağ ve sol doluş, otonom tonus, arter basıncı), basınç-hacim döngüsünün evreleri ve işi, Wiggers olayları.',
      'Pump curves (right and left filling, autonomic tone, arterial pressure), the phases and work of the pressure-volume loop, and Wiggers events.'
    )
  },
  {
    id: 'wiggers',
    group: 'mechanics',
    title: t('Canlı Wiggers Diyagramı ve Kalp Sesleri', 'Live Wiggers Diagram and Heart Sounds'),
    shortTitle: t('Canlı Wiggers', 'Live Wiggers'),
    intro: t(
      'Sol ve sağ kalp basınçları, LV hacmi, kalp sesleri (S1, S2, S3, S4) ve EKG aynı döngü saatinde: oynatın, dondurun, kalp hızını değiştirin ya da döngüde gezinin.',
      'Left and right heart pressures, LV volume, heart sounds (S1, S2, S3, S4) and the ECG on one cardiac clock: play, freeze, change the heart rate or scrub through the cycle.'
    )
  },

  {
    id: 'atherogenesis',
    group: 'coronary',
    title: t('Aterogenez Biyolojisi, Plak Evrimi ve Kümülatif Maruziyet', 'Atherogenesis Biology, Plaque Evolution & Cumulative Exposure'),
    shortTitle: t('Aterom ve Plak Evrimi', 'Atheroma & Plaque Evolution'),
    intro: t(
      'Normal endotelden subendotelyal ApoB tutulumuna, köpük hücrelerinden fibröz kılıf ve ince kılıflı plak (TCFA) rüptürüne çok aşamalı biyolojik tuval (Borén, Averna ve Ference katkılarıyla).',
      'Multi-stage biological canvas spanning healthy intima, subendothelial apoB retention, foam cells, fibrous cap, and thin-cap fibroatheroma (TCFA) rupture.'
    )
  },
  {
    id: 'ischemic-cascade',
    group: 'coronary',
    title: t('İskemik Kalp Hastalığı, MVO2 ve İskemik Kaskad', 'Ischemic Heart Disease, MVO2 and the Ischemic Cascade'),
    shortTitle: t('İskemik Kaskad & MVO2 · STEMI', 'Ischemic Cascade & MVO2 · STEMI'),
    intro: t(
      'Miyokard oksijen arz-talep terazisi (MVO2) ile zamansal iskemik kaskad simülatörü (perfüzyon uyuşmazlığı -> diyastolik gevşeme kusuru -> sistolik duvar kusuru -> EKG ST-T kaymaları -> angina pektoris).',
      'Myocardial oxygen supply-demand balance (MVO2) and the temporal ischemic cascade simulator (perfusion deficit -> diastolic relaxation failure -> systolic dyskinesia -> ECG ST-T shifts -> clinical angina).'
    )
  },

  {
    id: 'mi-ecg', group: 'coronary',
    title: t('Miyokart enfarktüsünde EKG ve hasar vektörü','ECG and injury vector in myocardial infarction'),
    shortTitle: t('MI ve EKG değişiklikleri','MI and ECG changes'),
    intro: t('Koroner bölgeyi seçin. Hasar vektörüne bakan derivasyonlarda ST yükselir, karşı yönde çökebilir.','Choose a territory. ST rises in leads facing the injury vector and may fall in opposing leads.')
  },
  {
    id: 'heart-failure',
    group: 'myocardial-pericardial',
    title: t('Kalp Yetersizliği: HFrEF vs HFpEF, Nörohormonlar ve Kardiyomiyopatiler', 'Heart Failure: HFrEF vs HFpEF, Neurohormones & Cardiomyopathies'),
    shortTitle: t('Kalp Yetersizliği & KMP', 'Heart Failure & CMP'),
    intro: t(
      'Sistolik (HFrEF) ve diyastolik (HFpEF) yetersizlik, Frank-Starling kompansasyon sınırı, SNS/RAAS kısır döngüsü ve kardiyomiyopati fenotipleri (DCM, HCM dinamik LVOT/SAM obstrüksiyonu, RCM karekök trasesi).',
      'Systolic (HFrEF) vs diastolic (HFpEF) failure, Frank-Starling compensation limits, SNS/RAAS vicious cycle, and cardiomyopathy phenotypes (DCM, HCM with dynamic LVOT/SAM, RCM square-root sign).'
    )
  },
  {
    id: 'pericardial',
    group: 'myocardial-pericardial',
    title: t('Perikard Patofizyolojisi: Kardiyak Tamponad ve Konstriksiyon', 'Pericardial Pathophysiology: Cardiac Tamponade & Constriction'),
    shortTitle: t('Perikard: Tamponad & Konstriksiyon', 'Pericardium: Tamponade & Constriction'),
    intro: t(
      'Perikardiyal kompliyans eğrisi, tamponadda biventriküler etkileşim ve Pulsus Paradoxus (>10 mmHg düşüş, silinmiş y-inişi); konstriktif perikarditte karekök (dip-and-plateau) basınç dalgası ve Kussmaul belirtisi.',
      'Pericardial compliance curve, ventricular interdependence in cardiac tamponade with Pulsus Paradoxus (>10 mmHg drop, blunted y-descent), and constrictive pericarditis square-root wave with Kussmaul’s sign.'
    )
  },
  {
    id: 'myocardial-ckm',
    group: 'myocardial-pericardial',
    title: t('Özelleşmiş Miyokard Stresi: Takotsubo, CKM Enerjetikleri ve Lenfatikler', 'Specialized Myocardial Stress: Takotsubo, CKM Energetics & Lymphatics'),
    shortTitle: t('Takotsubo & CKM', 'Takotsubo & CKM'),
    intro: t(
      'Omerovic (2026) Takotsubo katekolamin fırtınası ve β2-AR Gs→Gi sinyal anahtarı; Zelniker ve Braunwald (2026) SGLT2i miyokardiyal NHE-1/keton kardiyoproteksiyonu; Brakenhielm (2026) kardiyak lenfatik ödem drenajı.',
      'Interactive simulation of Takotsubo apical ballooning (beta-2 Gs-to-Gi switch), SGLT2i cardio-kidney-metabolic (CKM) energetics, and cardiac lymphatic VEGFC/VEGFR3 edema clearance.'
    )
  },
  {
    id: 'forrester',
    group: 'myocardial-pericardial',
    title: t('Akut Kardiyojenik Şok ve Forrester Hemodinamiği', 'Acute Cardiogenic Shock and Forrester Hemodynamics'),
    shortTitle: t('Forrester Şok Matrisi', 'Forrester Shock Matrix'),
    intro: t(
      'Kardiyak İndeks (Perfüzyon: Sıcak/Soğuk) ve Pulmoner Kapiller Uç Basıncı (Konjesyon: Kuru/Islak) 2×2 matrisi: Klinik hemodinamik hedefler ve acil tedavi yanıtları.',
      'Cardiac Index (Perfusion: Warm/Cold) vs Pulmonary Capillary Wedge Pressure (Congestion: Dry/Wet) 2×2 matrix: Clinical subsets, targets and emergency interventions.'
    )
  },

  {
    id: 'valvular',
    group: 'valvular-vascular-congenital',
    title: t('Kapak Hastalıkları, Basınç Gradyanları ve Dinamik Oskültasyon', 'Valvular Disease, Pressure Gradients & Dynamic Auscultation'),
    shortTitle: t('Kapak Gradyanları & Oskültasyon', 'Valvular Gradients & Auscultation'),
    intro: t(
      'Aort darlığı, aort yetersizliği, mitral darlığı ve mitral yetersizliğinde eşzamanlı basınç dalgaları, Gorlin alanları, yatak başı oskültasyon sesleri ve dinamik manevralar (Valsalva, çömelme, el sıkma).',
      'Simultaneous LV, LA and aortic pressure waveforms in AS, AR, MS and MR with transvalvular gradients, bedside murmurs, and dynamic maneuvers (Valsalva, squatting, handgrip).'
    )
  },
  {
    id: 'blood-pressure',
    group: 'valvular-vascular-congenital',
    title: t('Kan basıncı ve Korotkoff sesleri', 'Blood pressure and Korotkoff sounds'),
    shortTitle: t('Kan basıncı & Korotkoff', 'Blood pressure & Korotkoff'),
    intro: t('Manşeti indirirken brakiyal arteri izleyin. İlk ses ve sesin kaybolduğu basınç arasındaki farkı dinleyin. Ardından kalp, damar ve böbreğin basıncı nasıl değiştirdiğini inceleyin.',
      'Watch the brachial artery as the cuff deflates. Listen for the first sound and its disappearance, then explore how the heart, vessels and kidneys regulate pressure.')
  },
  {
    id: 'hypertension-vascular',
    group: 'valvular-vascular-congenital',
    title: t('Hipertansiyon Patofizyolojisi, Guyton Basınç-Natriürezi ve Arteriyel Sertlik', 'Hypertension Pathophysiology, Guyton Pressure-Natriuresis & Arterial Stiffness'),
    shortTitle: t('Hipertansiyon & PWV', 'Hypertension & PWV'),
    intro: t(
      'BP = CO x SVR hemodinamiği, Guyton renal basınç-natriürezi eğrisi, direnç arteriyolü yeniden yapılanması ve aortik nabız dalgası hızı (PWV) dalga yansıması augmentasyonu.',
      'BP = CO x SVR hemodynamics, Guyton renal pressure-natriuresis shifting, resistance arteriole remodeling, and aortic pulse wave velocity (PWV) reflection augmentation.'
    )
  },
  {
    id: 'pah-rv',
    group: 'valvular-vascular-congenital',
    title: t('Pulmoner Arteriyel Hipertansiyon (PAH) ve Sağ Kalp Eşleşmesi', 'Pulmonary Arterial Hypertension (PAH) and Right Ventricular Coupling'),
    shortTitle: t('Pulmoner HT & Sağ Kalp', 'PAH & Right Heart'),
    intro: t(
      'Ghofrani 4-yolak pulmoner vasküler yeniden yapılanma modeli (BMPR2/Aktivin, endotelin, NO-sGC ve prostasiklin), pleksiform arteriyopati, interventriküler septumun sola kayması (D-şekilli LV) ve RV-PA eşleşmesi.',
      'Four-pathway pulmonary vascular remodeling (BMPR2/Activin signaling, Endothelin-1, NO-sGC-cGMP, Prostacyclin), plexiform arteriopathy, biventricular D-shape interdependence, and RV-PA coupling.'
    )
  },
  {
    id: 'achd-shunts',
    group: 'valvular-vascular-congenital',
    title: t('Erişkin Doğuştan Kalp Hastalıkları (ACHD), Şant Dinamiği ve Eisenmenger', 'Adult Congenital Heart Disease (ACHD), Shunt Dynamics & Eisenmenger'),
    shortTitle: t('Doğuştan Şantlar (ACHD)', 'Congenital Shunts (ACHD)'),
    intro: t(
      'ASD, VSD ve PDA kusurlarında sol-sağ şant hacmi, Qp/Qs oranı, odacık aşırı yükü, pulmoner vasküler direnç artışıyla Eisenmenger sendromu (sağ-sol ters şant, siyanoz) ve perkütan kapama kriterleri.',
      'Left-to-right shunt mechanics in ASD, VSD and PDA: Qp/Qs calculation, volume/pressure chamber overload, progression to Eisenmenger reversal with cyanosis, and transcatheter closure.'
    )
  },
  {
    id: 'pulse',
    group: 'valvular-vascular-congenital',
    title: t('Nabız', 'Pulse'),
    shortTitle: t('Nabız', 'Pulse'),
    intro: t('Bir nabız tipi seçin. Bilekteki atımı arter dalgasıyla birlikte izleyin. Yükseliş hızını, tepe sayısını ve atımlar arasındaki süreyi karşılaştırın.',
      'Choose a pulse pattern. Follow the wrist pulse alongside the arterial wave and compare the upstroke, number of peaks and spacing between beats.')
  },
  {
    id: 'valvular-heart-disease',
    group: 'valvular-vascular-congenital',
    title: t('Kalp kapak hastalıkları', 'Valvular Heart Disease'),
    shortTitle: t('Kalp kapak hastalıkları', 'Valvular Heart Disease'),
    intro: t('Kapak lezyonunu seçin. Akım değişikliğinin muayene bulgusuna nasıl yol açtığını ve hastalığın nasıl ilerleyebileceğini izleyin.',
      'Choose a valve lesion. Connect changes in flow to examination findings and follow the possible clinical course.')
  }
].map((station, index) => ({ ...station, num: String(index + 1).padStart(2, '0') }));

// P-V exploration scenarios, one list. params: elastance-model values (edp is the filling pressure the
// EDPVR passes through at that EDV; valve shapes AS/AR/MR loops). cath: the catheterization module
// scenario whose loop is overlaid dashed (null when that module has none). look: what to see on the loop.
export const PV_GROUPS = [
  { id: 'base', name: t('Referans ve yük', 'Reference and loading') },
  { id: 'myo', name: t('Miyokard', 'Myocardium') },
  { id: 'valve', name: t('Kapak', 'Valve') },
  { id: 'peri', name: t('Perikard', 'Pericardium') },
  { id: 'right', name: t('Sağ kalp ve şant', 'Right heart and shunts') }
];

export const PV_SCENARIOS = [
  {
    id: 'normal', group: 'base', cath: 'normal',
    name: t('Normal Referans', 'Normal Reference'),
    desc: t('Normal ventrikül kontraktilitesi, normal arteriyel kompliyans ve fizyolojik dolum.', 'Normal inotropy, arterial elastance, and physiological diastolic filling.'),
    look: t('Referans döngü: EDV yaklaşık 130 mL, ESV yaklaşık 50 mL, sistol sonu basıncı yaklaşık 90 mmHg. Diğer senaryoları bu şekille karşılaştırın.', 'Reference loop: EDV about 130 mL, ESV about 50 mL, end-systolic pressure about 90 mmHg. Compare every other scenario with this shape.'),
    params: { edv: 130, ees: 2.34, ea: 1.11, stiffness: 0.025, edp: 10 }
  },
  {
    id: 'inotrope', group: 'base', cath: null,
    name: t('Pozitif İnotrop / Egzersiz', 'Positive Inotrope / Exercise'),
    desc: t('Artmış kontraktilite (dikleşmiş Ees), sola kaymış sistol sonu hacmi ve yüksek ejeksiyon fraksiyonu.', 'Enhanced contractility (steeper Ees), reduced end-systolic volume, and high EF.'),
    look: t('ESPVR dikleşir; sistol sonu noktası sola kayar ve döngü sola doğru genişler (ESV düşer, vuru hacmi ve EF artar). EDPVR değişmez.', 'The ESPVR steepens; the end-systolic point moves left and the loop widens leftward (lower ESV, larger stroke volume and EF). The EDPVR is unchanged.'),
    params: { edv: 135, ees: 4.4, ea: 1.35, stiffness: 0.025, edp: 11 }
  },
  {
    id: 'hypovolemia', group: 'base', cath: null,
    name: t('Hipovolemik Şok (Ön-yük Kaybı)', 'Hypovolemic Shock (Preload Depletion)'),
    desc: t('Yetersiz venöz dönüş (düşük EDV), çökmüş vuru hacmi ve kompanse edici taşikardi/vazokonstriksiyon.', 'Depleted venous return (low EDV), small stroke volume, and high systemic vascular resistance.'),
    look: t('Döngü normal EDPVR üzerinde sola, küçük hacimlere kayar ve daralır: düşük EDV ve EDP, küçük vuru hacmi. Vazokonstriksiyon Ea eğimini dikleştirir.', 'The loop slides left along the normal EDPVR to small volumes and narrows: low EDV and EDP, small stroke volume. Vasoconstriction steepens the Ea line.'),
    params: { edv: 78, ees: 2.34, ea: 1.6, stiffness: 0.025, edp: 3 }
  },
  {
    id: 'hfref', group: 'myo', cath: 'acute_lv_failure',
    name: t('HFrEF (Sistolik Kalp Yetersizliği)', 'HFrEF (Systolic Heart Failure)'),
    desc: t('Çökmüş kontraktilite (düşük Ees), kompanse edici dilatasyon (yüksek EDV) ve düşmüş vuru hacmi / EF.', 'Depressed inotropy (low Ees), compensatory chamber dilation, and low EF.'),
    look: t('ESPVR yatıklaşır; döngü sağa (büyük hacimlere) kayar, daralır ve yüksek EDP ile biter. Ea/Ees oranı 2 üstünde: verimsiz eşleşme.', 'The ESPVR flattens; the loop shifts right to large volumes, narrows and ends at a high EDP. Ea/Ees is above 2: inefficient coupling.'),
    params: { edv: 220, ees: 0.65, ea: 1.85, stiffness: 0.02, edp: 28 }
  },
  {
    id: 'hfpef', group: 'myo', cath: null,
    name: t('HFpEF (Diyastolik Kalp Yetersizliği)', 'HFpEF (Diastolic Heart Failure)'),
    desc: t('Belirgin artmış miyokardiyal sertlik (dik EDPVR), normal EDV ancak yüksek dolum basıncı ve konjesyon.', 'Steep diastolic EDPVR curve, elevated filling pressures despite normal cavity volume.'),
    look: t('EDPVR dikleşir; EDV normal kalırken diyastol sonu noktası yukarı çıkar (yüksek EDP). ESPVR korunmuş ya da dik, EF normal.', 'The EDPVR steepens; EDV stays normal while the end-diastolic point rises (high EDP). The ESPVR is preserved or steep, EF normal.'),
    params: { edv: 115, ees: 3.4, ea: 2.1, stiffness: 0.046, edp: 26 }
  },
  {
    id: 'hocm', group: 'myo', cath: 'hocm',
    name: t('HOKM (Obstrüktif Hipertrofik KMP)', 'HOCM (Obstructive Hypertrophic CM)'),
    desc: t('Hipertrofik, sert ve hiperdinamik LV; sistolde dinamik sol ventrikül çıkış yolu darlığı.', 'Hypertrophied, stiff and hyperdynamic LV with dynamic systolic LV outflow obstruction.'),
    look: t('Küçük, dik ESPVR’lı hiperdinamik döngü: küçük ESV, yüksek EF. Dinamik çıkış yolu gradyanı tepe sistolik basıncı yükseltir; dik EDPVR yüksek EDP verir.', 'A small hyperdynamic loop on a steep ESPVR: small ESV, high EF. The dynamic outflow gradient lifts peak systolic pressure; the steep EDPVR gives a high EDP.'),
    params: { edv: 100, ees: 5.0, ea: 2.3, stiffness: 0.045, edp: 22, valve: 'as' }
  },
  {
    id: 'restrictive', group: 'myo', cath: 'restrictive_cardiomyopathy',
    name: t('Restriktif Kardiyomiyopati', 'Restrictive Cardiomyopathy'),
    desc: t('Sert miyokard (amiloid vb.): dolum erken diyastolde durur, EF korunmuş olabilir.', 'Stiff myocardium (amyloid and others): filling stops early in diastole, EF may be preserved.'),
    look: t('Çok dik EDPVR: küçük hacimde yüksek EDP, dar döngü ve düşük vuru hacmi. PV düzleminde konstriksiyona çok benzer; ayrım kateterde solunumla ventriküler diskordans ve RV/LV diyastolik basınç farkıyla yapılır.', 'A very steep EDPVR: high EDP at a small volume, a narrow loop and a low stroke volume. On the P-V plane it looks much like constriction; the catheter separates them by respiratory ventricular discordance and the RV/LV diastolic pressure gap.'),
    params: { edv: 90, ees: 2.2, ea: 2.3, stiffness: 0.055, edp: 26 }
  },
  {
    id: 'as', group: 'valve', cath: 'aortic_stenosis_severe',
    name: t('Aort Darlığı (Basınç Yükü)', 'Aortic Stenosis (Pressure Overload)'),
    desc: t('Transvalvüler direnç nedeniyle çok yüksek tepe ventrikül basıncı, artmış ard-yük ve sekonder hipertrofi.', 'Elevated intraventricular systolic pressure, high afterload, and concentric remodeling.'),
    look: t('Döngü yukarı uzar: tepe sistolik basınç ESP’nin çok üstünde (transvalvüler gradyan). Hipertrofi ESPVR ve EDPVR’yi dikleştirir; EDV yaklaşık normal.', 'The loop grows tall: peak systolic pressure sits far above the ESP (the transvalvular gradient). Hypertrophy steepens both the ESPVR and the EDPVR; EDV is about normal.'),
    params: { edv: 125, ees: 3.5, ea: 2.7, stiffness: 0.032, edp: 20, valve: 'as' }
  },
  {
    id: 'ar', group: 'valve', cath: 'aortic_regurgitation_severe',
    name: t('Aort Yetersizliği (Hacim + Basınç Yükü)', 'Aortic Regurgitation (Combined Load)'),
    desc: t('Diyastolde aorttan ventriküle geri kaçış: Devasa EDV, geniş nabız basıncı ve izovolümetrik gevşeme kaybı.', 'Diastolic aortic regurgitant volume: marked LV dilation, wide pulse pressure, no true isovolumic relaxation.'),
    look: t('Döngü sağa çok genişler (büyük EDV ve toplam vuru hacmi). Gerçek izovolümetrik gevşeme yoktur: ventrikül aorttan geri dolarken hacim daha basınç düşerken artar.', 'The loop widens far to the right (large EDV and total stroke volume). There is no true isovolumic relaxation: the aorta refills the ventricle, so volume rises while pressure is still falling.'),
    params: { edv: 235, ees: 1.85, ea: 1.05, stiffness: 0.018, edp: 16, valve: 'ar' }
  },
  {
    id: 'mr', group: 'valve', cath: 'mitral_regurgitation_severe',
    name: t('Mitral Yetersizliği (Düşük Dirençli Kaçış)', 'Mitral Regurgitation (Low-Impedance Leak)'),
    desc: t('Sistol başında sol atriyuma kaçış (izovolümetrik kasılma fazı silinir), yüksek toplam debi ama azalmış ileri debi.', 'Early systolic regurgitation into the low-pressure left atrium, abolishing isovolumic contraction.'),
    look: t('İzovolümetrik kasılma kaybolur: ventrikül, aort kapağı açılmadan sol atriyuma boşalmaya başlar ve döngünün sağ kenarı eğilir. Toplam vuru hacmi büyük, ileri vuru hacmi küçük; düşük empedanslı kaçış etkin Ea’yı düşürür.', 'Isovolumic contraction disappears: the ventricle empties into the left atrium before the aortic valve opens, so the right edge of the loop leans. Total stroke volume is large, forward stroke volume small; the low-impedance leak lowers the effective Ea.'),
    params: { edv: 165, ees: 2.4, ea: 0.95, stiffness: 0.028, edp: 24, valve: 'mr' }
  },
  {
    id: 'ms', group: 'valve', cath: 'mitral_stenosis_severe',
    name: t('Mitral Darlığı (Dolum Engeli)', 'Mitral Stenosis (Inflow Obstruction)'),
    desc: t('Mitral darlığı LV dolumunu kısıtlar: sol atriyum basıncı yüksek, LV ön-yükü düşük.', 'The narrowed mitral valve limits LV filling: high left atrial pressure, low LV preload.'),
    look: t('Döngü küçük ve sola kaymış: LV az dolar (düşük EDV ve EDP), vuru hacmi düşer. LV kasılması normaldir; yüksek basınç sol atriyumdadır ve LV döngüsünde görülmez.', 'A small, left-shifted loop: the LV underfills (low EDV and EDP) and stroke volume falls. LV contraction is normal; the high pressure is in the left atrium and does not show on the LV loop.'),
    params: { edv: 95, ees: 2.8, ea: 1.5, stiffness: 0.025, edp: 6 }
  },
  {
    id: 'constriction', group: 'peri', cath: 'constrictive_pericarditis',
    name: t('Konstriktif Perikardit', 'Constrictive Pericarditis'),
    desc: t('Kalınlaşmış perikard toplam kalp hacmini sınırlar; ventriküller arası etkileşim artar.', 'A thickened pericardium caps total heart volume; ventricular interdependence rises.'),
    look: t('Sert perikard dolumu sınırlar: dik EDPVR, küçük EDV, yüksek EDP ve dar döngü. Miyokard normal olduğu için ESPVR korunur.', 'The rigid pericardium limits filling: steep EDPVR, small EDV, high EDP and a narrow loop. The myocardium is normal, so the ESPVR is preserved.'),
    params: { edv: 95, ees: 2.34, ea: 2.2, stiffness: 0.055, edp: 22 }
  },
  {
    id: 'tamponade', group: 'peri', cath: 'tamponade',
    name: t('Kardiyak Tamponad', 'Cardiac Tamponade'),
    desc: t('Perikard sıvısının basıncı odacıkları dıştan sıkıştırır; dolum ve vuru hacmi düşer.', 'Pericardial fluid pressure squeezes the chambers from outside; filling and stroke volume fall.'),
    look: t('Perikard basıncı tüm diyastolik basınçları yükseltir: döngü küçük, sola kaymış ve diyastolik kenarı yukarı kalkmış. Vuru hacmi çok düşer; taşikardi ve vazokonstriksiyon Ea’yı dikleştirir. Model bu dış basıncı dik bir EDPVR ile yaklaşık gösterir.', 'Pericardial pressure lifts every diastolic pressure: a small, left-shifted loop with a raised diastolic limb. Stroke volume falls steeply; tachycardia and vasoconstriction steepen Ea. The model approximates this external pressure with a steep EDPVR.'),
    params: { edv: 80, ees: 2.34, ea: 2.8, stiffness: 0.055, edp: 16 }
  },
  {
    id: 'ph-pre', group: 'right', cath: 'precapillary_ph',
    name: t('Prekapiller PH (PAH)', 'Pre-capillary PH (PAH)'),
    desc: t('Pulmoner arteriyel hipertansiyon: yüksek PVR, RV basınç yükü; PCWP normal.', 'Pulmonary arterial hypertension: high PVR, RV pressure overload; normal PCWP.'),
    look: t('Sorun sağ kalpte: LV az dolar (septum sola itilir), döngü küçük ve sola kayar; LV EDP normal ya da düşük, ESPVR normal.', 'The problem is on the right: the LV underfills (the septum bows left), so the loop is small and shifted left; LV EDP is normal or low, the ESPVR normal.'),
    params: { edv: 100, ees: 2.34, ea: 2.0, stiffness: 0.03, edp: 9 }
  },
  {
    id: 'ph-post', group: 'right', cath: 'postcapillary_ph',
    name: t('Postkapiller PH (Sol Kalp)', 'Post-capillary PH (Left Heart)'),
    desc: t('Sol kalp hastalığına bağlı PH: yüksek PCWP geriye pulmoner dolaşıma yansır.', 'PH from left heart disease: the high PCWP is transmitted back to the pulmonary circulation.'),
    look: t('Sol kalp hastalığı döngüsü: büyük EDV, yatık ESPVR ve yüksek EDP. Pulmoner basınç bu yüksek dolum basıncını yansıtır.', 'A left heart disease loop: large EDV, flat ESPVR and high EDP. The pulmonary pressure mirrors this high filling pressure.'),
    params: { edv: 145, ees: 1.1, ea: 2.0, stiffness: 0.03, edp: 26 }
  },
  {
    id: 'rv-infarct', group: 'right', cath: 'rv_infarct',
    name: t('Sağ Ventrikül Enfarktı', 'Right Ventricular Infarction'),
    desc: t('RV pompa yetersizliği, düşük LV ön-yükü ve hipotansiyon.', 'RV pump failure, low LV preload and hypotension.'),
    look: t('RV debisi düştüğü için LV az dolar: döngü küçük ve sola kaymış. Dilate RV ve perikard kısıtlaması LV diyastolik basıncını görece yüksek tutar.', 'Low RV output underfills the LV: a small, left-shifted loop. The dilated RV and pericardial constraint keep LV diastolic pressure relatively high.'),
    params: { edv: 95, ees: 2.34, ea: 1.5, stiffness: 0.03, edp: 15 }
  },
  {
    id: 'asd', group: 'right', cath: 'asd_left_to_right',
    name: t('ASD (Soldan Sağa Şant)', 'ASD (Left-to-Right Shunt)'),
    desc: t('Atriyal septal defekt: sağ kalp hacim yükü, Qp/Qs > 1.', 'Atrial septal defect: right heart volume load, Qp/Qs > 1.'),
    look: t('Şant atriyum düzeyinde; fazla kan sağ kalbe gider. LV normal ya da az dolar: döngü normale yakın ya da hafif küçük.', 'The shunt is atrial, so the extra blood goes to the right heart. The LV fills normally or a little less: a near-normal or slightly small loop.'),
    params: { edv: 110, ees: 2.34, ea: 1.65, stiffness: 0.025, edp: 9 }
  },
  {
    id: 'vsd', group: 'right', cath: 'vsd_left_to_right',
    name: t('VSD (Soldan Sağa Şant)', 'VSD (Left-to-Right Shunt)'),
    desc: t('Ventriküler septal defekt: şant kanı akciğerden sol kalbe döner, sol kalp hacim yükü.', 'Ventricular septal defect: shunted blood returns through the lungs to the left heart, a left heart volume load.'),
    look: t('LV hacim yükü: büyük EDV ve vuru hacmi. Kanın bir kısmı sistolde düşük dirençli RV’ye kaçtığı için etkin Ea düşük; ileri vuru hacmi toplamdan azdır.', 'An LV volume load: large EDV and stroke volume. Part of each beat escapes into the low-resistance RV in systole, so the effective Ea is low and forward stroke volume is smaller than the total.'),
    params: { edv: 200, ees: 1.6, ea: 0.75, stiffness: 0.02, edp: 12 }
  }
];

export const FORRESTER_PROFILES = [
  {
    id: 'profile-1',
    name: t('Profil I: Sıcak ve Kuru (Normal / Kompanse)', 'Profile I: Warm & Dry (Normal / Compensated)'),
    ci: 2.8, pcwp: 12,
    quadrant: 'I',
    status: t('Perfüzyon Yeterli · Pulmoner Konjesyon Yok', 'Adequate Perfusion · No Congestion'),
    clinical: t('Ekstremiteler sıcak, bilinç açık, akciğerler temiz, ortopne/ödem yok.', 'Warm extremities, clear lungs, no orthopnea or peripheral edema.'),
    management: t('Tıbbi tedavi optimizasyonu (GDMT titrasyonu), elektif izlem.', 'Optimize guideline-directed medical therapy (GDMT), outpatient follow-up.')
  },
  {
    id: 'profile-2',
    name: t('Profil II: Sıcak ve Islak (Pulmoner Konjestif KY)', 'Profile II: Warm & Wet (Pulmonary Congestion)'),
    ci: 2.5, pcwp: 24,
    quadrant: 'II',
    status: t('Perfüzyon Yeterli · Akut Pulmoner Konjesyon', 'Adequate Perfusion · Pulmonary Congestion'),
    clinical: t('Akut dispne, iki taraflı bazal raller, juguler venöz dolgunluk (JVD), S3 gallop, periferik ödem.', 'Dyspnea, bilateral pulmonary crackles, elevated JVP, S3 gallop, peripheral edema.'),
    management: t('İntravenöz loop diüretik (furosemid), vazodilatatör (nitrogliserin), sistolik KB > 110 mmHg ise ACEi/ARNI.', 'IV loop diuretics, intravenous vasodilators (nitroglycerin), titrate decongestion.')
  },
  {
    id: 'profile-3',
    name: t('Profil III: Soğuk ve Kuru (Hipovolemik / Düşük Debi)', 'Profile III: Cold & Dry (Hypoperfusion without Congestion)'),
    ci: 1.7, pcwp: 11,
    quadrant: 'III',
    status: t('Doku Hipoperfüzyonu · Konjesyon Yok (Düşük Dolum)', 'Hypoperfusion · No Congestion (Low Filling)'),
    clinical: t('Soğuk soluk ekstremiteler, zayıf nabızlar, oligüri, prerenal azotemi, akciğerler temiz.', 'Cool pale extremities, weak pulses, oliguria, prerenal azotemia, clear lungs.'),
    management: t('Dikkatli sıvı yükleme (250-500 mL kristalloid), aşırı diürezden kaçınma, gerekirse inotrop desteği.', 'Careful fluid challenge, reduce over-diuresis, evaluate inotropic support if unresponsive.')
  },
  {
    id: 'profile-4',
    name: t('Profil IV: Soğuk ve Islak (Kardiyojenik Şok)', 'Profile IV: Cold & Wet (Cardiogenic Shock)'),
    ci: 1.5, pcwp: 26,
    quadrant: 'IV',
    status: t('Doku Hipoperfüzyonu + Ağır Pulmoner Konjesyon', 'Severe Hypoperfusion + Severe Congestion'),
    clinical: t('Hipotansiyon, soğuk terli ekstremiteler, laktik asidoz, bilinç bulanıklığı, yoğun raller, oligüri.', 'Hypotension, cold clammy extremities, lactic acidosis, altered mentation, dense crackles, anuria.'),
    management: t('İnotropik destek (dobutamin / milrinon), vazopressör (noradrenalin), mekanik dolaşım desteği (Impella / IABP / ECMO).', 'Inotropes, norepinephrine for MAP maintenance, early mechanical circulatory support (MCS).')
  }
];

export const ATHEROMA_STAGES = [
  {
    stage: 1,
    id: 'endothelial',
    title: t('Evre 1: Endotelyal Disfonksiyon ve ApoB Transsitozu', 'Stage 1: Endothelial Dysfunction & ApoB Transcytosis'),
    desc: t(
      'Bifürkasyon ve eğriliklerde bozulmuş laminar shear stress, endotel geçirgenliğini artırır. SR-BI ve ALK1 aracılı transsitoz ile dolaşımdaki apoB-100 taşıyan partiküller (LDL, VLDL kalıntıları, Lp(a)) subendotelyal intimaya geçer (Borén et al., Nat Rev Cardiol 2025).',
      'Disturbed shear stress at arterial bifurcations impairs endothelial NO and promotes SR-BI/ALK1-mediated transcytosis of circulating apoB-100 lipoproteins (LDL, remnants, Lp(a)) into the intima (Borén et al., Nat Rev Cardiol 2025).'
    ),
    features: [
      t('ApoB partikül akısı (<70 nm çaplı LDL, remnant ve Lp(a) girişi)', 'ApoB particle influx (<70 nm LDL, remnants, and Lp(a) entry)'),
      t('Endotelyal eNOS / nitrik oksit (NO) biyoyararlanım kaybı', 'Loss of endothelial eNOS / nitric oxide (NO) bioavailability'),
      t('VCAM-1, ICAM-1 ve E-selektin adezyon ekspresyonu', 'VCAM-1, ICAM-1 and E-selectin leukocyte adhesion upregulation')
    ]
  },
  {
    stage: 2,
    id: 'retention',
    title: t('Evre 2: Subendotelyal Retansiyon ve Oksidatif Modifikasyon', 'Stage 2: Subendothelial Retention & Oxidative Modification'),
    desc: t(
      'İntimaya giren apoB partiküllerindeki pozitif yüklü lizin/arjinin rezidüleri, arter matriksindeki proteoglikanların (biglikan, versikan) negatif yüklü kondroitin sülfat yan zincirlerine elektrostatik olarak bağlanıp hapsolur. Küçük yoğun LDL (sdLDL) ve Lp(a) en yüksek retansiyon afinitesine sahiptir.',
      'Positively charged apoB residues bind electrostatically to negatively charged glycosaminoglycan chains of intimal proteoglycans (biglycan, versican). Small dense LDL (sdLDL) and Lp(a) exhibit the strongest retention.'
    ),
    features: [
      t('Proteoglikan-ApoB elektrostatik tuzağı (Retansiyon hipotezi)', 'Proteoglycan-apoB electrostatic trapping (Response-to-retention)'),
      t('ROS ve 12/15-lipooksijenaz ile oxLDL ve okside fosfolipid (OxPL) oluşumu', 'ROS and lipoxygenase-driven oxLDL and oxidized phospholipid (OxPL) generation'),
      t('Endotelden MCP-1 (CCL2) kemokin salınımı', 'Endothelial MCP-1 (CCL2) chemokine gradient secretion')
    ]
  },
  {
    stage: 3,
    id: 'foamcell',
    title: t('Evre 3: Makrofaj Göçü, Köpük Hücresi ve NLRP3 İnflamazomu', 'Stage 3: Macrophage Recruitment, Foam Cells & NLRP3 Inflammasome'),
    desc: t(
      'İntimaya geçen monositler makrofajlara dönüşür; CD36 ve SR-A çöpçü reseptörleri negatif geri-bildirim olmaksızın oxLDL yutarak köpük hücrelerini oluşturur. Hücre içi serbest kolesterol kristalleşmesi lizozomal hasar yaparak NLRP3 inflamazomunu ve IL-1β / IL-18 kaskadını ateşler.',
      'Recruited monocytes differentiate into macrophages that engulf oxLDL via scavenger receptors (CD36, SR-A) without feedback inhibition. Intracellular cholesterol crystals trigger lysosomal damage and NLRP3 inflammasome IL-1β/IL-18 activation.'
    ),
    features: [
      t('CD36 / SR-A aracılı doyumsuz oxLDL fagositozu', 'Unregulated CD36 / SR-A scavenger receptor oxLDL uptake'),
      t('Kolesterol kristalleri ve NLRP3 -> IL-1β / IL-6 / CRP aksı', 'Cholesterol crystals activating NLRP3 -> IL-1β / IL-6 / CRP axis'),
      t('Otoimmün T-hücresi (Th1 / IFN-γ) çapraz aktivasyonu (Porsch 2024)', 'Adaptive Th1 / IFN-gamma pro-inflammatory amplification (Porsch 2024)')
    ]
  },
  {
    stage: 4,
    id: 'fibrous',
    title: t('Evre 4: Fibroaterom, Nekrotik Çekirdek ve Kusurlu Efferositoz', 'Stage 4: Fibroatheroma, Necrotic Core & Defective Efferocytosis'),
    desc: t(
      'Medyadan göç eden düz kas hücreleri (VSMC) koruyucu kollajenöz fibröz kılıfı örer. Ancak aşırı yüklenen köpük hücrelerinin sekonder nekrozu ve ölü hücrelerin temizlenememesi (kusurlu efferositoz) lipidden zengin, hücresiz ve yüksek trombojenik nekrotik çekirdeği büyütür.',
      'Phenotype-switched VSMCs synthesize a protective collagenous fibrous cap, while macrophage apoptosis and defective efferocytosis expand the lipid-rich, tissue-factor-laden acellular necrotic core.'
    ),
    features: [
      t('VSMC göçü ve Tip I/III kollajen fibröz kılıf sentezi', 'VSMC migration and Type I/III collagen fibrous cap synthesis'),
      t('Kusurlu efferositoz (MerTK kaybı) ve büyüyen nekrotik çekirdek', 'Defective efferocytosis (MerTK cleavage) expanding the necrotic core'),
      t('Mikrokalsifikasyonlar ve kırılgan vasa vasorum neovaskülarizasyonu', 'Spotty microcalcifications and leaky intraplaque vasa vasorum')
    ]
  },
  {
    stage: 5,
    id: 'rupture',
    title: t('Evre 5: İnce Kılıflı Fibroaterom (TCFA) Rüptürü ve Tromboz', 'Stage 5: Thin-Cap Fibroatheroma (TCFA) Rupture & Thrombosis'),
    desc: t(
      'Makrofajlardan salınan MMP-1/8/13 kollajenazları fibröz kılıfı eritir ve IFN-γ VSMC kollajen sentezini baskılar. Kılıf <65 µm (TCFA) altına indiğinde mekanik duvar stresiyle yırtılır; doku faktörü (TF) kanla temas ederek trombosit agregasyonu ve akut tıkayıcı fibrin trombüsünü başlatır.',
      'Macrophage MMPs degrade cap collagen while IFN-gamma halts VSMC synthesis. Once cap thickness drops below 65 µm (TCFA), biomechanic shoulder stress causes rupture, exposing tissue factor to trigger occlusive arterial thrombosis.'
    ),
    features: [
      t('MMP-1/8/13 kollajenolizi ve kritik ince kılıf (<65 µm TCFA)', 'MMP-1/8/13 collagenolysis producing thin-cap fibroatheroma (<65 µm)'),
      t('Doku faktörü (TF) + Antifosfolipid/β2GPI trombojenik amplifikasyonu (Rashedi 2026)', 'Tissue factor exposure + antiphospholipid/beta2-GPI thrombotic amplification (Rashedi 2026)'),
      t('Akut lümen tıkanması ve Miyokard İnfarktüsü (STEMI / NSTEMI)', 'Acute luminal thrombosis causing Myocardial Infarction (ACS)')
    ]
  }
];

export const ATHEROMA_MODIFIERS = [
  {
    id: 'physiological',
    name: t('Standart / İzole Hiperkolesterolemi', 'Standard / Isolated Hypercholesterolaemia'),
    source: 'Borén et al. 2025 · Ference et al. 2024',
    apoBMult: 1.0,
    inflamMult: 1.0,
    thrombMult: 1.0,
    summary: t(
      'Plak gelişimi doğrudan plazma ApoB konsantrasyonu ve maruziyet süresiyle (kümülatif LDL-yıl) orantılıdır.',
      'Plaque progression scales linearly with plasma apoB concentration and cumulative exposure duration (LDL-years).'
    )
  },
  {
    id: 'masld',
    name: t('MASLD / Hepatik Steatoz + İnsülin Direnci', 'MASLD / Hepatic Steatosis + Insulin Resistance'),
    source: 'Averna, Hussain & Norata (Nat Rev Cardiol 2026)',
    apoBMult: 1.45,
    inflamMult: 1.35,
    thrombMult: 1.15,
    summary: t(
      'Karaciğer yağlanması (MASLD) de novo lipogenezi ve büyük VLDL1 sekresyonunu artırır; CETP aracılı değişimle proteoglikanlara çok sıkı bağlanan aterojenik küçük-yoğun LDL (sdLDL) ve trigliseridden zengin kalıntı (remnant) akısı patlar.',
      'Hepatic steatosis (MASLD) drives VLDL1 overproduction and CETP-mediated remodeling into highly retentive small dense LDL (sdLDL) and cholesterol-enriched remnants.'
    )
  },
  {
    id: 'autoimmune',
    name: t('Otoimmünite / Psoriazis / Kardiyodermatoloji', 'Autoimmune / Psoriasis / Cardiodermatology'),
    source: 'Porsch & Binder (2024) · Gelfand et al. (2025)',
    apoBMult: 1.1,
    inflamMult: 2.1,
    thrombMult: 1.4,
    summary: t(
      'Sistemik otoimmün hastalıklar (SLE, Romatoid Artrit) ve şiddetli psoriazis (kardiyodermatoloji aksı); IL-17, TNF, IFN-γ ve NETozis yoluyla endotel bariyerini bozar, efferositozu felç eder ve normal LDL düzeylerinde bile hızlanmış TCFA rüptürüne yol açar.',
      'Systemic autoimmunity (SLE, RA) and psoriasis amplify IL-17/TNF/IFN-gamma signaling and neutrophil NETosis, accelerating fibrous cap thinning even at moderate LDL levels.'
    )
  },
  {
    id: 'aps',
    name: t('Antifosfolipid Sendromu (aPL / Anti-β2GPI)', 'Antiphospholipid Syndrome (aPL / Anti-β2GPI)'),
    source: 'Rashedi et al. (Nat Rev Cardiol 2026)',
    apoBMult: 1.05,
    inflamMult: 1.65,
    thrombMult: 2.4,
    summary: t(
      'Anti-β2-glikoprotein I ve antikardiyolipin antikorları endotel yüzeyindeki TLR4/ApoER2 reseptörlerine bağlanarak eNOS’u susturur, kompleman (C5a) ve Doku Faktörü (TF) ekspresyonunu tetikler; oxLDL-β2GPI kompleksleri makrofaj köpükleşmesini ve akut arteriyel trombozu katlar.',
      'Anti-beta2-GPI antibodies engage endothelial TLR4/ApoER2 to suppress eNOS, activate complement, upregulate Tissue Factor, and form immunogenic oxLDL-beta2GPI complexes.'
    )
  }
];

// ISCHEMIC CASCADE & MVO2 DETERMINANTS
export const ISCHEMIA_CASCADE_STAGES = [
  {
    stage: 1,
    id: 'perfusion',
    title: t('1. Perfüzyon Uyuşmazlığı ve Biyokimyasal Değişim', '1. Perfusion Mismatch & Biochemical Shift'),
    time: t('Saniyeler içinde (0 - 10 sn)', 'Within seconds (0 - 10 sec)'),
    desc: t(
      'Koroner kan akımı miyokard oksijen ihtiyacını karşılayamadığında (Arz < Talep), dakikalar içinde aerobik metabolizma durur; anaerobik glikoliz ile laktat üretimi artar, intraselüler pH hızla asidoza kayar ve kreatin fosfat / ATP havuzu tükenir.',
      'When coronary supply falls below myocardial demand, aerobic metabolism arrests within seconds; anaerobic glycolysis produces lactate, intracellular pH drops, and high-energy phosphagen stores are rapidly depleted.'
    ),
    findings: t('Hücresel ATP düşüşü, laktat artışı, mikrovasküler vazodilatasyon (adenozin salınımı).', 'Intracellular ATP depletion, lactate accumulation, endogenous adenosine release.')
  },
  {
    stage: 2,
    id: 'diastolic',
    title: t('2. Diyastolik Gevşeme Bozukluğu (Lüzitropi Kaybı)', '2. Diastolic Relaxation Impairment (Loss of Lusitropy)'),
    time: t('10 - 20 saniye', '10 - 20 seconds'),
    desc: t(
      'Miyokardiyal gevşeme (lüzitropi) ATP bağımlı aktif bir süreçtir! SERCA2a pompası kalsiyumu sarkoplazmik retikuluma geri çekmek için enerji bulamaz. Sitoplazmik kalsiyum yüksek kalır; gevşeme gecikir, sol ventrikül diyastol sonu basıncı (LVEDP) fırlar ve sol atriyuma geri yansıyarak dispneye neden olur.',
      'Myocardial relaxation is an active ATP-dependent process. Failure of SERCA2a to resequester Ca2+ into the sarcoplasmic reticulum delays relaxation, precipitously elevating LV end-diastolic pressure (LVEDP) and causing early dyspnea.'
    ),
    findings: t('LVEDP artışı (>18 mmHg), pulmoner venöz konjesyon, S4 galop sesi.', 'Elevated LVEDP (>18 mmHg), pulmonary venous congestion, S4 gallop.')
  },
  {
    stage: 3,
    id: 'systolic',
    title: t('3. Sistolik Kasılma Kusuru ve Duvar Hareketi Anomalisi', '3. Systolic Wall Motion Abnormality (Hypokinesia to Akinesia)'),
    time: t('20 - 30 saniye', '20 - 30 seconds'),
    desc: t(
      'ATP tükenmesi aktomiyozin çapraz köprü döngüsünü durdurur. İskemik miyokard segmenti aktif kasılmayı keser; önce hipokinezi (azalmış kasılma), ardından akinezi (sıfır kasılma) ve şiddetli iskemide çevre intrakaviter basıncın etkisiyle sistolde dışa bombeleşme (diskinezi) izlenir.',
      'Depleted ATP halts actomyosin cross-bridge cycling. The ischemic myocardial zone ceases active contraction, progressing from hypokinesia to akinesia and paradoxical systolic ballooning (dyskinesia).'
    ),
    findings: t('Bölgesel duvar hareket kusuru (Ekokardiyografi), fırlatma fraksiyonunda (EF) geçici düşüş.', 'Regional wall motion abnormality on echo, transient reduction in ejection fraction.')
  },
  {
    stage: 4,
    id: 'ecg',
    title: t('4. Elektrokardiyografik (EKG) Değişiklikler', '4. Electrocardiographic (ECG) Manifestations'),
    time: t('30 - 60 saniye', '30 - 60 seconds'),
    desc: t(
      'İntraselüler asidoz ve Na+/K+ ATPaz pompa yetersizliği istirahat membran potansiyelini depolarize eder, aksiyon potansiyel süresini kısaltır. İskemik ve normal doku arasında yaralanma akımı (current of injury) doğar: Subendokardiyal iskemide ST çökmesi ve T negatifliği; transmural iskemide ise ST elevasyonu görülür.',
      'Loss of Na+/K+ ATPase activity and acidosis depolarize the resting membrane potential, creating a diastolic current of injury: ST-segment depression in subendocardial ischemia versus ST-segment elevation in transmural ischemia.'
    ),
    findings: t('Subendokardiyal iskemi: ST çökmesi (≥1 mm), T negatifliği. Transmural STEMI: ST elevasyonu.', 'Subendocardial: ST depression (≥1 mm), T-wave inversion. Transmural: ST elevation (STEMI).')
  },
  {
    stage: 5,
    id: 'angina',
    title: t('5. Klinik Angina Pektoris (Göğüs Ağrısı)', '5. Clinical Angina Pectoris (Chest Discomfort)'),
    time: t('> 60 saniye (Kaskadın en son halkası)', '> 60 seconds (Final step of the cascade)'),
    desc: t(
      'İskemik dokuda biriken adenozin, bradikinin, laktat ve serotonin; kardiyak sempatik afferent C-liflerini ve T1-T4 spinal gangliyonlarını uyarır. Hasta retrosternal baskı, sıkışma, sol kola veya alt çeneye yayılan tipik angina pektoris ağrısını hisseder. (Önemli not: Ağrı iskemik hasar başladıktan dakikalar sonra ortaya çıkar; sessiz iskemi bu evre olmaksızın seyreder!).',
      'Locally generated adenosine, bradykinin, and serotonin excite cardiac sympathetic afferent C-fibres transmitting through T1-T4 spinal segments, perceived as retrosternal pressure radiating to the left arm or jaw. (Crucial: Pain is the final threshold of the cascade; silent ischemia occurs if this threshold is not reached).'
    ),
    findings: t('Retrosternal baskı/yanma, sol kola/çeneye yayılım, istirahatle veya nitrogliserinle rahatlama.', 'Retrosternal squeezing/pressure, radiation to arm/jaw, relief with rest or nitroglycerin.')
  }
];

export const MVO2_DETERMINANTS = {
  demand: [
    { id: 'hr', name: t('Kalp Hızı (Kronotropi)', 'Heart Rate (Chronotropy)'), effect: t('Dakikadaki kasılma sayısı arttıkça ATP ve oksijen sarfiyatı doğrusal artar.', 'Linear increase in ATP and O2 consumption per unit time.') },
    { id: 'wall_stress', name: t('Sistolik Duvar Gerilimi (Laplace: σ = P·r / 2h)', 'Systolic Wall Stress (Laplace: σ = P·r / 2h)'), effect: t('Yüksek sistolik arter basıncı (P) veya dilate ventrikül (r) duvar gerilimini patlatır.', 'Elevated intraventricular pressure (P) or dilated radius (r) escalates wall stress.') },
    { id: 'contractility', name: t('Miyokardiyal Kontraktilite (İnotropi)', 'Myocardial Contractility (Inotropy)'), effect: t('Miyofilament çapraz köprü dönüş hızı ve kalsiyum döngüsü enerji tüketir.', 'Cross-bridge turnover velocity and cycling consume high energy.') }
  ],
  supply: [
    { id: 'diastole_time', name: t('Diyastol Süresi', 'Diastolic Perfusion Time'), effect: t('Sol ventrikül subendokardiyumu yalnızca diyastolde beslenir; taşikardi diyastolü kısaltır.', 'LV subendocardium is perfused almost exclusively in diastole; tachycardia shortens diastole.') },
    { id: 'coronary_cpp', name: t('Koroner Perfüzyon Basıncı (CPP = Ao_diyastolik - LVEDP)', 'Coronary Perfusion Pressure (CPP = Ao_diastolic - LVEDP)'), effect: t('Diyastolik aort basıncı ile sol ventrikül dolum basıncı arasındaki farktır.', 'Driving pressure gradient between diastolic aortic pressure and LVEDP.') },
    { id: 'coronary_resistance', name: t('Koroner Vasküler Direnç (Otoregülasyon)', 'Coronary Vascular Resistance (Autoregulation)'), effect: t('Metabolik vazodilatasyon (adenozin, NO); aterosklerozda darlık ve endotel disfonksiyonu.', 'Metabolic vasodilators (adenosine, NO); blunted by atherosclerotic stenosis.') }
  ]
};

// PERICARDIAL DISORDERS (TAMPONADE VS CONSTRICTION)
export const PERICARDIAL_DISORDERS = [
  {
    id: 'normal',
    name: t('Normal Perikard', 'Normal Pericardium'),
    desc: t('Normal esnek fibroseröz perikard (15-50 mL seröz sıvı). Biyomekanik rezerv dolmadan intrakardiyak basınca direnç göstermez.', 'Compliant fibroserous sac containing 15-50 mL fluid, accommodating physiologic volume swings without compressive constraint.'),
    fluid: 25,
    pressure: 0,
    pulsus: 4,
    jvp: { x: 'normal', y: 'normal', kussmaul: false }
  },
  {
    id: 'tamponade_acute',
    name: t('Akut Kardiyak Tamponad (Hemoperikardiyum)', 'Acute Cardiac Tamponade (Hemopericardium)'),
    desc: t('Aort diseksiyonu veya miyokard rüptürü sonrası dakikalar içinde 150-250 mL kan birikir. Perikard esneyemez; basınç hızla 15-25 mmHg seviyesine fırlar, sağ ventrikül diyastolik kollapsa uğrar.', 'Rapid accumulation of 150-250 mL blood (aortic dissection, rupture) exhausts reserve volume, spiking intrapericardial pressure to 15-25 mmHg and collapsing thin-walled right chambers.'),
    fluid: 200,
    pressure: 20,
    pulsus: 22,
    jvp: { x: 'prominent', y: 'absent_blunted', kussmaul: false }
  },
  {
    id: 'tamponade_chronic',
    name: t('Kronik Kardiyak Tamponad (Malignite / Tüberküloz)', 'Chronic Cardiac Tamponade (Malignant / TB)'),
    desc: t('Haftalar/aylar içinde perikard yavaşça esner ve yeniden şekillenir; 1000-1500 mL sıvı tolere edilebilir. Ancak kritik gerilme sınırına ulaşıldığında ani dekompansasyon ve tamponad gelişir.', 'Slow fluid accumulation over weeks allows pericardial remodeling, tolerating up to 1500 mL before reaching the steep portion of the compliance curve where tamponade ensues.'),
    fluid: 850,
    pressure: 16,
    pulsus: 18,
    jvp: { x: 'prominent', y: 'absent_blunted', kussmaul: false }
  },
  {
    id: 'constriction',
    name: t('Konstriktif Perikardit (Kalsifiye Rijit Zırh)', 'Constrictive Pericarditis (Rigid Calcified Armor)'),
    desc: t('Kronik enflamasyon sonrası perikard fibrotik, kalsifiye bir zırha dönüşür. Sıvı azdır ancak kalp sert bir kutu içine hapsolmuştur. Erken diyastolde dolum çok hızlı başlar fakat orta diyastolde aniden durur (karekök trasesi).', 'Fibrotic, calcified, inelastic pericardial shell encasing the heart. Diastolic filling is rapid in early diastole but abruptly halted in mid-diastole (dip-and-plateau / square-root sign).'),
    fluid: 40,
    pressure: 18,
    pulsus: 6,
    jvp: { x: 'prominent', y: 'sharp_deep', kussmaul: true }
  }
];

// HEART FAILURE & CARDIOMYOPATHY PHENOTYPES
export const HF_PHENOTYPES = [
  {
    id: 'normal',
    name: t('Normal Ventrikül Referansı', 'Normal Reference Ventricle'),
    ef: '60%',
    edv: 120,
    esv: 48,
    wallThickness: 'Normal (10 mm)',
    lvedp: '8-10 mmHg',
    pcwp: '10 mmHg',
    gallop: t('Yok', 'None'),
    mechanism: t('Normal sistolik kasılma, normal diyastolik lüzitropi, fizyolojik duvar gerilimi.', 'Normal systolic elastance, normal diastolic compliance, balanced wall stress.')
  },
  {
    id: 'hfref',
    name: t('HFrEF (Sistolik Kalp Yetersizliği / Eksantrik Dilatasyon)', 'HFrEF (Systolic HF / Eccentric Remodeling)'),
    ef: '28%',
    edv: 240,
    esv: 172,
    wallThickness: 'İncelmiş / Orantısız (8-9 mm)',
    lvedp: '26 mmHg',
    pcwp: '25 mmHg',
    gallop: t('S3 Galopu (Hızlı doluşta aşırı hacim çalkantısı)', 'S3 Gallop (Volume overload sloshing into dilated LV)'),
    mechanism: t('Miyosit kaybı veya iskemi -> primer kontraktilite çöküşü (düşük Ees). Kompansatuar eksantrik dilatasyon Laplace duvar stresini patlatır (σ = P·r / 2h). Frank-Starling iniş koluna geçilir.', 'Primary loss of inotropy. Cavity dilation dramatically increases wall stress (Laplace). Ventricle operates on the flat, descending limb of the Frank-Starling curve.')
  },
  {
    id: 'hfpef',
    name: t('HFpEF (Diyastolik Kalp Yetersizliği / Konsantrik Hipertrofi)', 'HFpEF (Diastolic HF / Concentric Remodeling)'),
    ef: '58%',
    edv: 105,
    esv: 44,
    wallThickness: 'Belirgin Kalınlaşmış (14-16 mm)',
    lvedp: '24 mmHg',
    pcwp: '22 mmHg',
    gallop: t('S4 Galopu (Sert duvara atriyal vuru)', 'S4 Gallop (Atrial kick against stiff noncompliant wall)'),
    mechanism: t('Kronik hipertansiyon/yaşlanma -> konsantrik miyosit hipertrofisi ve interstisyel fibrozis. EDV normaldir ancak pasif diyastolik eğri (EDPVR) aşırı dikleşmiştir; küçük hacim artışı bile devasa basınç yaratır.', 'Concentric remodeling and titin hypophosphorylation stiffen the myocardium. EDPVR is steep; small volume increments cause dramatic pressure surges into lungs.')
  },
  {
    id: 'hcm',
    name: t('Hipertrofik Kardiyomiyopati (HCM / Dinamik LVOT & SAM)', 'Hypertrophic Cardiomyopathy (HCM / Dynamic LVOT & SAM)'),
    ef: '72%',
    edv: 95,
    esv: 26,
    wallThickness: 'Asimetrik Septal Hipertrofi (22 mm)',
    lvedp: '22 mmHg',
    pcwp: '18 mmHg',
    gallop: t('S4 Galopu + Kreşendo-Dekreşendo Üfürüm', 'S4 Gallop + Dynamic Ejection Murmur'),
    mechanism: t('Sarkomer mutasyonları (MYH7, MYBPC3) -> kaotik miyosit dizilimi (disarray), asimetrik septal kalınlaşma. Sistolde fırlayan kanın yarattığı Venturi etkisi mitral ön yaprakçığı septuma çeker (SAM), dinamik LVOT obstrüksiyonu doğar!', 'Sarcomere mutations cause asymmetric septal hypertrophy. High-velocity systolic ejection creates a Venturi drag that pulls the anterior mitral leaflet toward the septum (SAM), obstructing LVOT.')
  },
  {
    id: 'dcm',
    name: t('Dilate Kardiyomiyopati (DCM / 4-Odacık Genişlemesi)', 'Dilated Cardiomyopathy (DCM / 4-Chamber Dilation)'),
    ef: '22%',
    edv: 270,
    esv: 210,
    wallThickness: 'İncelmiş Globüler Duvar',
    lvedp: '28 mmHg',
    pcwp: '26 mmHg',
    gallop: t('S3 Galopu + Fonksiyonel Mitral/Triküspit Yetersizliği', 'S3 Gallop + Functional MR/TR'),
    mechanism: t('Toksik (alkol/kemoterapi), viral miyokardit veya genetik (titin mutasyonu). Ventrikül elipsoid formdan küre formuna döner. Papiller kas ayrışması fonksiyonel mitral kaçak yaratır.', 'Spherical chamber remodeling with diffuse hypokinesia. Papillary muscle displacement causes tethering and functional mitral regurgitation, worsening forward output.')
  },
  {
    id: 'rcm',
    name: t('Restriktif Kardiyomiyopati (RCM / Amiloidoz & Karekök Trasesi)', 'Restrictive Cardiomyopathy (RCM / Amyloid & Square-Root)'),
    ef: '52%',
    edv: 98,
    esv: 47,
    wallThickness: 'Rijit Homojen Kalınlaşma (15 mm)',
    lvedp: '26 mmHg',
    pcwp: '25 mmHg',
    gallop: t('S4 veya S3 + İki Taraflı Devasa Atriyal Büyüme', 'S4 or S3 + Biatrial Dilatation'),
    mechanism: t('Amiloid fibrilleri, sarkoid granülomları veya hemokromatozis demiri miyositler arasına çöker. Ventrikül boyutları küçüktür ancak duvarlar tahta gibi serttir. Erken dolum sonrası basınç birden plato çizer (karekök işareti).', 'Amyloid or fibrotic infiltration turns myocardium rigid. Normal LV dimensions but massive biatrial enlargement. Diastolic pressure exhibits abrupt mid-diastolic arrest (dip-and-plateau).')
  }
];

// DYNAMIC AUSCULTATION MANEUVERS
export const VALVULAR_MANEUVERS = [
  {
    id: 'valsalva',
    name: t('Valsalva Manevrası (Faza 2: Gerilme / Strain)', 'Valsalva Maneuver (Phase 2 Strain)'),
    effect: t('İntratorasik basınç artar -> Venöz dönüş ve Ön Yük (Preload) azalır; LV hacmi küçülür.', 'Increased intrathoracic pressure decreases venous return and preload; reduces LV volume.'),
    murmurs: t('Çoğu organik üfürüm (AS, MR, AR) AZALIR; HCM ve MVP üfürümleri ARTAR ve öne kayar!', 'Most murmurs (AS, MR, AR) DECREASE; HCM and MVP murmurs INCREASE and become more prolonged!')
  },
  {
    id: 'squatting',
    name: t('Çömelme (Squatting)', 'Squatting Maneuver'),
    effect: t('Femoral venler sıkışır -> Venöz dönüş ve Ön Yük (Preload) ARTAR; sistemik direnç (Ard Yük) ARTAR.', 'Compression of femoral vessels increases preload and systemic vascular resistance (afterload).'),
    murmurs: t('AS, AR ve MR üfürümleri ARTAR; HCM üfürümü belirgin AZALIR; MVP klik/üfürümü gecikir!', 'Murmurs of AS, AR, and MR INCREASE; HCM murmur DECREASES markedly; MVP click delays!')
  },
  {
    id: 'handgrip',
    name: t('El Sıkma (İzometrik Handgrip)', 'Isometric Handgrip Maneuver'),
    effect: t('Periferik arteriyel direnç ve Ard Yük (Afterload) belirgin ARTAR.', 'Substantial increase in systemic vascular resistance (afterload) and arterial pressure.'),
    murmurs: t('Geri kaçış üfürümleri (MR, AR, VSD) belirgin ARTAR; AS üfürümü hafif azalır; HCM üfürümü AZALIR!', 'Regurgitant murmurs (MR, AR, VSD) INCREASE; AS murmur decreases slightly; HCM murmur DECREASES!')
  }
];
