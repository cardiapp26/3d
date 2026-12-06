// PV Loop & MCS Hemodynamics Studio · Bilingual Clinical Data (TR/EN)
// Covers: 6 sliders with clinical tooltips, 15 stackable drugs (5 groups), 18 disease states (6 groups),
// 5 MCS devices (4 groups), 3 worked examples, and 5 interactive board-style clinical vignettes.

const w = (tr, en) => Object.freeze({ tr, en });

export const PVLOOP_SHELL_TEXT = Object.freeze({
  tr: {
    pageTitle: 'Cardia · PV Loop & MCS Hemodinami Simülatörü',
    title: 'PV Loop & MCS Simülatörü',
    subtitle: 'Kapalı devre basınç-hacim döngüsü, ilaçlar, kapak/kalp yetmezliği patolojileri ve mekanik dolaşım desteği (IABP, Impella, VA-ECMO, ECPELLA)',
    exampleBtn: 'Örnek',
    resetBtn: 'Sıfırla',
    themeLight: 'Açık Tema',
    themeDark: 'Koyu Tema',
    secParams: 'Hemodinamik Parametreler',
    secDrugs: 'İlaçlar ve Müdahaleler',
    secDiseases: 'Hastalık Durumları',
    secMcs: 'Mekanik Dolaşım Desteği (MCS)',
    secDisplay: 'Görünüm ve Katmanlar',
    secCompare: 'Karşılaştırma (Hayalet Döngü)',
    clear: 'Temizle',
    snapshot: 'Mevcut Döngüyü Sabitle',
    updateSnapshot: 'Referansı Güncelle',
    clearGhost: 'Hayaleti Temizle',
    resetBaseline: 'Normale Dön',
    togEspvr: 'ESPVR doğrusu (Ees)',
    togEdpvr: 'EDPVR eğrisi (B)',
    togEa: 'Arteriyel elastans (Ea)',
    togPva: 'PVA / SW + PE enerji gölgesi',
    togPhase: 'Faz ve kapak etiketleri',
    togAnimate: 'Canlı kalp döngüsü animasyonu',
    togWiggers: 'Eşzamanlı Wiggers basınç-hacim şeridi',
    avClosedWarning: 'Bu durumda aort kapağı açılmıyor: ileri akım tamamen cihaz kaynaklıdır; EF, ESP ve Ea nativ ejeksiyon olmayan döngüyü tanımlar.',
    quizKicker: 'KENDİNİ TEST ET · KLİNİK VİNYET',
    quizNext: 'Sonraki Soru',
    quizPrev: 'Önceki',
    quizCorrect: 'Doğru!',
    quizWrong: 'Tekrar incele:',
    aboutTitle: 'Kapalı Devre PV Döngüsü ve Fizyoloji Modeli Hakkında',
    disclaimer: 'Eğitim amaçlı kapalı devre kardiyovasküler hemodinami simülatörüdür; gerçek hasta verisi veya klinik karar desteği yerine geçmez.'
  },
  en: {
    pageTitle: 'Cardia · PV Loop & MCS Hemodynamics Simulator',
    title: 'PV Loop & MCS Simulator',
    subtitle: 'Closed-loop pressure-volume loops, vasoactive drugs, valvular & heart failure diseases, and mechanical circulatory support (IABP, Impella, VA-ECMO, ECPELLA)',
    exampleBtn: 'Example',
    resetBtn: 'Reset',
    themeLight: 'Light Mode',
    themeDark: 'Dark Mode',
    secParams: 'Hemodynamic Parameters',
    secDrugs: 'Drugs & Interventions',
    secDiseases: 'Disease States',
    secMcs: 'MCS Devices',
    secDisplay: 'Display & Overlays',
    secCompare: 'Compare (Ghost Loop)',
    clear: 'Clear',
    snapshot: 'Snapshot Current Loop',
    updateSnapshot: 'Update Snapshot',
    clearGhost: 'Clear Ghost',
    resetBaseline: 'Reset Baseline',
    togEspvr: 'ESPVR line (Ees)',
    togEdpvr: 'EDPVR curve (B)',
    togEa: 'Arterial elastance (Ea)',
    togPva: 'PVA / SW + PE energetics shading',
    togPhase: 'Phase & valve labels',
    togAnimate: 'Animate tracing',
    togWiggers: 'Synchronized Wiggers pressure-volume strip',
    avClosedWarning: 'The aortic valve does not open in this state: forward flow is device-driven, and EF, ESP and Ea describe a loop with no native ejection.',
    quizKicker: 'TEST YOURSELF · CLINICAL VIGNETTE',
    quizNext: 'Next Question',
    quizPrev: 'Previous',
    quizCorrect: 'Correct!',
    quizWrong: 'Review:',
    aboutTitle: 'About the Closed-Loop PV Loop Simulator',
    disclaimer: 'Educational closed-loop cardiovascular hemodynamics simulator; not patient data or a substitute for clinical decision making.'
  }
});

export const SLIDER_DEFS = Object.freeze([
  {
    key: 'ees', symbol: 'Eₑₛ', unit: 'mmHg/mL', min: 0.3, max: 5.0, step: 0.1, decimals: 1,
    name: w('Sistol sonu elastans (Kontraktilite)', 'End-Systolic Elastance (Contractility)'),
    tip: w('ESPVR eğimi (Ees). Ön yük ve ard yükten bağımsız intrinsik miyokard kontraktilite indeksidir. İnoptroplarla artar, HFrEF ve kardiyojenik şokta düşer.', 'Slope of the ESPVR. Load-independent index of intrinsic myocardial contractility. Increases with inotropes; falls in HFrEF and cardiogenic shock.')
  },
  {
    key: 'rs', symbol: 'Rₛ', unit: 'mmHg·s/mL', min: 0.3, max: 3.0, step: 0.01, decimals: 2,
    name: w('Sistemik vasküler direnç (SVR)', 'Systemic Vascular Resistance'),
    tip: w('Arteriyel dolaşım direnci (ard yük). Kapalı devrede arteriyel elastans (Ea) sabit bir kaydırıcı değildir; Rs ve kalp hızından kendiliğinden ortaya çıkar.', 'Systemic arterial resistance (afterload). In a closed-loop model, arterial elastance (Ea) is not an independent slider; it emerges from Rs and HR.')
  },
  {
    key: 'vs', symbol: 'Vₛ', unit: 'mL', min: 250, max: 2600, step: 5, decimals: 0,
    name: w('Stresli kan hacmi (Ön yük)', 'Stressed Blood Volume (Preload)'),
    tip: w('Damarlarda basınç oluşturan efektif dolaşımdaki kan hacmi. EDV, PCWP ve RAP kapalı devre içinde Vs, kontraktilite ve kompliyanstan hesaplanır.', 'Effective circulating volume generating vascular distending pressure. EDV, PCWP, and RAP emerge dynamically from Vs, contractility, and compliance.')
  },
  {
    key: 'b', symbol: 'B', unit: 'mL⁻¹', min: 0.005, max: 0.10, step: 0.001, decimals: 3,
    name: w('Diyastolik sertlik (EDPVR üssü)', 'Chamber Stiffness (EDPVR Exponent)'),
    tip: w('Pasif diyastolik doluş eğrisinin (EDPVR) dikliği. HFpEF, konsantrik LVH, konstriksiyon ve tamponadda yükselerek aynı hacimde yüksek doluş basıncı oluşturur.', 'Steepness of the exponential EDPVR curve. Elevated in HFpEF, concentric LVH, constriction, and tamponade, driving steep rises in filling pressure.')
  },
  {
    key: 'hr', symbol: 'HR', unit: 'bpm', min: 40, max: 150, step: 1, decimals: 0,
    name: w('Kalp hızı', 'Heart Rate'),
    tip: w('Dakikadaki atım sayısı. Kalp debisini (CO = SV × HR) ve efektif arteriyel elastansı (Ea ≈ Rs × HR/60) doğrudan etkiler.', 'Beats per minute. Directly governs cardiac output (CO = SV × HR) and effective arterial elastance (Ea ≈ Rs × HR/60).')
  },
  {
    key: 'v0', symbol: 'V₀', unit: 'mL', min: 0, max: 50, step: 1, decimals: 0,
    name: w('Streslenmemiş LV hacmi', 'Unstressed LV Volume'),
    tip: w('ESPVR doğrusunun hacim eksenini kestiği nokta (sıfır basınç hacmi). DCM ve eksantrik yeniden şekillenmede sağa kayar.', 'Volume-axis intercept of the ESPVR (theoretical LV volume at zero pressure). Shifts rightward in DCM and eccentric remodeling.')
  }
]);

export const DRUG_GROUPS = Object.freeze([
  {
    id: 'inotropes', label: w('İnotroplar', 'Inotropes'),
    items: [
      { id: 'dobutamine', label: w('Dobutamin', 'Dobutamine'), eesMul: 1.55, rvMul: 1.25, rsAdd: -0.18, hrAdd: 14, chips: w('↑Kontraktilite · ↓SVR · ↑KH', '↑Contractility · ↓SVR · ↑HR') },
      { id: 'milrinone', label: w('Milrinon', 'Milrinone'), eesMul: 1.40, rvMul: 1.35, rsAdd: -0.28, vsAdd: -80, hrAdd: 8, chips: w('↑Kontraktilite · ↓↓SVR · ↑RV', '↑Contractility · ↓↓SVR · ↑RV') },
      { id: 'isoproterenol', label: w('İzoproterenol', 'Isoproterenol'), eesMul: 1.65, rvMul: 1.30, rsAdd: -0.32, hrAdd: 30, chips: w('↑↑Kontraktilite · ↓↓SVR · ↑↑KH', '↑↑Contractility · ↓↓SVR · ↑↑HR') },
      { id: 'dopamine-low', label: w('Dopamin (düşük)', 'Dopamine (low)'), eesMul: 1.30, rvMul: 1.15, rsAdd: -0.05, hrAdd: 10, chips: w('↑Kontraktilite · ↑KH', '↑Contractility · ↑HR') },
      { id: 'dopamine-high', label: w('Dopamin (yüksek)', 'Dopamine (high)'), eesMul: 1.35, rvMul: 1.15, rsAdd: 0.45, vsAdd: 110, hrAdd: 18, chips: w('↑Kontraktilite · ↑↑SVR · ↑KH', '↑Contractility · ↑↑SVR · ↑HR') }
    ]
  },
  {
    id: 'vasopressors', label: w('Vazopresörler', 'Vasopressors'),
    items: [
      { id: 'phenylephrine', label: w('Fenilefrin', 'Phenylephrine'), rsAdd: 0.65, vsAdd: 130, hrAdd: -8, chips: w('↑↑SVR · ↑Ön yük · ↓Refleks KH', '↑↑SVR · ↑Preload · ↓Reflex HR') },
      { id: 'norepinephrine', label: w('Norepinefrin', 'Norepinephrine'), eesMul: 1.18, rvMul: 1.12, rsAdd: 0.50, vsAdd: 145, hrAdd: 4, chips: w('↑↑SVR · ↑Ön yük · ↑Ees', '↑↑SVR · ↑Preload · ↑Ees') }
    ]
  },
  {
    id: 'vasodilators', label: w('Vazodilatörler', 'Vasodilators'),
    items: [
      { id: 'nitroprusside', label: w('Nitroprusid', 'Nitroprusside'), rsAdd: -0.40, vsAdd: -160, hrAdd: 8, chips: w('↓↓SVR · ↓Ön yük', '↓↓SVR · ↓Preload') },
      { id: 'nitroglycerin', label: w('Nitrogliserin', 'Nitroglycerin'), rsAdd: -0.14, vsAdd: -220, hrAdd: 6, chips: w('↓↓Ön yük · ↓SVR', '↓↓Preload · ↓SVR') },
      { id: 'phentolamine', label: w('Fentolamin', 'Phentolamine'), rsAdd: -0.36, vsAdd: -90, hrAdd: 10, chips: w('↓↓SVR · ↓Ön yük · ↑KH', '↓↓SVR · ↓Preload · ↑HR') },
      { id: 'acei', label: w('ACE İnhibitörü', 'ACE Inhibitor'), rsAdd: -0.28, vsAdd: -95, chips: w('↓SVR · ↓Ön yük', '↓SVR · ↓Preload') },
      { id: 'ccb', label: w('KKB (DHP)', 'CCB (DHP)'), rsAdd: -0.32, hrAdd: 7, chips: w('↓↓SVR · ↑Refleks KH', '↓↓SVR · ↑Reflex HR') }
    ]
  },
  {
    id: 'neg-inotrope', label: w('Negatif İnotrop', 'Negative Inotrope'),
    items: [
      { id: 'metoprolol', label: w('Metoprolol', 'Metoprolol'), eesMul: 0.72, rvMul: 0.90, hrAdd: -16, rsAdd: 0.08, chips: w('↓Kontraktilite · ↓↓KH', '↓Contractility · ↓↓HR') }
    ]
  },
  {
    id: 'volume', label: w('Hacim Yönetimi', 'Volume'),
    items: [
      { id: 'fluids', label: w('IV Sıvı Bolusu', 'IV Fluids'), vsAdd: 300, chips: w('↑↑Stresli hacim (Vs)', '↑↑Stressed volume (Vs)') },
      { id: 'diuretics', label: w('Diüretik (Furosemid)', 'Diuretics'), vsAdd: -250, chips: w('↓↓Stresli hacim (Vs)', '↓↓Stressed volume (Vs)') }
    ]
  }
]);

export const DISEASE_GROUPS = Object.freeze([
  {
    id: 'hf', label: w('Kalp Yetmezliği', 'Heart Failure'), tone: 'hf',
    items: [
      { id: 'hfref', label: w('HFrEF', 'HFrEF'), params: { ees: 1.0, rs: 1.40, vs: 1125, b: 0.022, hr: 85, v0: 30, rvGain: 0.85 }, chips: w('↓↓Kontraktilite · ↑SVR · ↑Hacim · ↑V₀', '↓↓Contractility · ↑SVR · ↑Volume · ↑V₀') },
      { id: 'hfpef', label: w('HFpEF', 'HFpEF'), params: { ees: 3.2, rs: 1.40, vs: 960, b: 0.036, hr: 75, v0: 10, edpA: 0.56 }, chips: w('↑↑Diyastolik sertlik · ↑SVR · ↑EDP', '↑↑Stiffness · ↑SVR · ↑EDP') },
      { id: 'dcm', label: w('Dilate KMP (DCM)', 'DCM'), params: { ees: 0.75, rs: 1.35, vs: 1280, b: 0.017, hr: 92, v0: 42, rvGain: 0.78 }, chips: w('↓↓Ees · ↑↑V₀ · Dilate LV · ↑Hacim', '↓↓Ees · ↑↑V₀ · Dilated LV · ↑Volume') }
    ]
  },
  {
    id: 'shock', label: w('Şok Sendromları', 'Shock'), tone: 'shock',
    items: [
      { id: 'cardiogenic', label: w('Kardiyojenik Şok', 'Cardiogenic'), params: { ees: 0.6, rs: 1.20, vs: 1460, b: 0.024, hr: 110, v0: 35, rvGain: 0.68 }, chips: w('↓↓↓Kontraktilite · ↑Hacim · ↑↑KH · ↓RV', '↓↓↓Contractility · ↑Volume · ↑↑HR · ↓RV') },
      { id: 'septic', label: w('Septik Şok (Sıcak)', 'Septic (warm)'), params: { ees: 2.2, rs: 0.48, vs: 660, b: 0.023, hr: 118, v0: 12, rvGain: 1.12 }, chips: w('↓↓↓SVR · ↓Ön yük · ↑↑KH · Hiperdinamik', '↓↓↓SVR · ↓Preload · ↑↑HR · Hyperdynamic') },
      { id: 'hypovolemic', label: w('Hipovolemik Şok', 'Hypovolemic'), params: { ees: 3.0, rs: 1.85, vs: 420, b: 0.025, hr: 122, v0: 8, rvGain: 0.95 }, chips: w('↓↓↓Stresli hacim · ↑↑SVR · ↑↑KH', '↓↓↓Stressed volume · ↑↑SVR · ↑↑HR') }
    ]
  },
  {
    id: 'valve', label: w('Kapak Hastalıkları', 'Valve Disease'), tone: 'valve',
    items: [
      { id: 'as', label: w('Aort Darlığı (AD)', 'Aortic Stenosis'), params: { ees: 4.0, rs: 1.07, vs: 920, b: 0.031, hr: 72, v0: 5, ava: 0.72 }, chips: w('AVA 0.72 cm² · ↑↑LV zirve basınç · ↑Sertlik', 'AVA 0.72 cm² · ↑↑LV peak P · ↑Stiffness') },
      { id: 'ms', label: w('Mitral Darlık (MD)', 'Mitral Stenosis'), params: { ees: 2.4, rs: 1.25, vs: 980, b: 0.026, hr: 82, v0: 10, mva: 1.05 }, chips: w('MVA 1.05 cm² · ↓LV doluş · ↑PCWP', 'MVA 1.05 cm² · ↓LV filling · ↑PCWP') },
      { id: 'ar', label: w('Aort Yetmezliği (AY)', 'Aortic Regurg'), params: { ees: 2.0, rs: 0.85, vs: 1060, b: 0.015, hr: 78, v0: 18, arEroa: 0.28 }, chips: w('AY EROA 0.28 cm² · İVG kaybı · Geniş nabız basıncı', 'AR EROA 0.28 cm² · Loss of IVR · Wide pulse P') },
      { id: 'mr', label: w('Mitral Yetmezlik (MY)', 'Mitral Regurg'), params: { ees: 2.3, rs: 0.98, vs: 1040, b: 0.020, hr: 85, v0: 15, mrEroa: 0.45 }, chips: w('MY EROA 0.45 cm² · İVK kaybı · Yüksek total EF', 'MR EROA 0.45 cm² · Loss of IVC · High total EF') }
    ]
  },
  {
    id: 'mixed', label: w('Mikst Kapak', 'Mixed Valve'), tone: 'mixed',
    items: [
      { id: 'as-ar', label: w('AD + AY', 'AS + AR'), params: { ees: 3.4, rs: 0.95, vs: 1120, b: 0.026, hr: 78, v0: 14, ava: 0.95, arEroa: 0.28 }, chips: w('Basınç + hacim yükü · İVG kaybı', 'Pressure + volume load · Loss of IVR') },
      { id: 'as-mr', label: w('AD + MY', 'AS + MR'), params: { ees: 3.2, rs: 1.08, vs: 1060, b: 0.028, hr: 84, v0: 12, ava: 0.95, mrEroa: 0.34 }, chips: w('Yüksek LV basıncı MY akımını artırır', 'High LV pressure drives severe MR') },
      { id: 'ms-mr', label: w('MD + MY', 'MS + MR'), params: { ees: 2.3, rs: 1.15, vs: 1040, b: 0.024, hr: 88, v0: 14, mva: 1.25, mrEroa: 0.34 }, chips: w('↑↑PCWP · İVK kaybı · Kısıtlı doluş', '↑↑PCWP · Loss of IVC · Impaired filling') },
      { id: 'ms-as', label: w('MD + AD', 'MS + AS'), params: { ees: 3.4, rs: 1.22, vs: 980, b: 0.030, hr: 78, v0: 8, mva: 1.20, ava: 0.95 }, chips: w('Düşük akımlı AD maskelenebilir · ↑↑PCWP', 'Low-flow AS masking · ↑↑PCWP') }
    ]
  },
  {
    id: 'remodel', label: w('Yeniden Şekillenme', 'Remodeling'), tone: 'remodel',
    items: [
      { id: 'concentric', label: w('Konsantrik LVH', 'Concentric LVH'), params: { ees: 3.8, rs: 1.48, vs: 860, b: 0.038, hr: 70, v0: 5, edpA: 0.55 }, chips: w('↑Duvar kalınlığı · Dik EDPVR · ↑Ees', '↑Wall thickness · Steep EDPVR · ↑Ees') },
      { id: 'eccentric', label: w('Eksantrik LVH', 'Eccentric LVH'), params: { ees: 1.7, rs: 0.95, vs: 1120, b: 0.017, hr: 74, v0: 28 }, chips: w('Dilate boşluk · Düz EDPVR · ↑V₀', 'Dilated cavity · Flat EDPVR · ↑V₀') }
    ]
  },
  {
    id: 'pericardial', label: w('Perikardiyal', 'Pericardial'), tone: 'pericardial',
    items: [
      { id: 'constriction', label: w('Konstriksiyon', 'Constriction'), params: { ees: 2.8, rs: 1.32, vs: 1240, b: 0.046, hr: 88, v0: 5, periOffset: 6.5, rvGain: 0.88 }, chips: w('Rijit perikard · Eşitlenen EDP/RAP/PCWP', 'Rigid pericardium · Equalized EDP/RAP/PCWP') },
      { id: 'tamponade', label: w('Kardiyak Tamponad', 'Tamponade'), params: { ees: 3.6, rs: 1.55, vs: 1450, b: 0.070, hr: 112, v0: 2, periOffset: 9.5, rvGain: 0.62 }, chips: w('↑↑Perikard basıncı · Küçük LV · ↑↑RAP/PCWP', '↑↑Pericardial P · Small LV · ↑↑RAP/PCWP') }
    ]
  }
]);

export const MCS_GROUPS = Object.freeze([
  {
    id: 'counterpulsation', label: w('Kontrpulsasyon', 'Counterpulsation'),
    items: [
      { id: 'iabp', label: w('IABP (40 mL)', 'IABP'), chips: w('Diyastolik augmentasyon · Sistolik ard yük azalması', 'Diastolic augmentation · Systolic afterload reduction') }
    ]
  },
  {
    id: 'transvalvular', label: w('Transvalvüler Pompa', 'Transvalvular Pump'),
    items: [
      { id: 'impella-cp', label: w('Impella CP (3.5 L/dk)', 'Impella CP'), chips: w('LV→Ao sürekli akım · Üçgenleşme · ↓EDP/PVA', 'LV→Ao continuous flow · Triangularization · ↓EDP/PVA') },
      { id: 'impella-5', label: w('Impella 5.0 (5.0 L/dk)', 'Impella 5.0'), chips: w('Derin LV boşaltma · ↓↓PCWP & MVO₂ · ↑MAP', 'Deep LV unloading · ↓↓PCWP & MVO₂ · ↑MAP') }
    ]
  },
  {
    id: 'ecmo', label: w('Ekstrakorporeal', 'Extracorporeal'),
    items: [
      { id: 'va-ecmo', label: w('VA-ECMO (4 L/dk)', 'VA-ECMO'), chips: w('ECMO paradoksu: ↑MAP ama ↑↑Ard yük & ↑↑EDP/PCWP', 'ECMO paradox: ↑MAP but ↑↑Afterload & ↑↑EDP/PCWP') }
    ]
  },
  {
    id: 'combo', label: w('Kombinasyon (Venting)', 'Combination'),
    items: [
      { id: 'ecpella', label: w('ECPELLA (ECMO + Impella)', 'ECPELLA'), chips: w('VA-ECMO perfüzyonu + Impella LV venting · ↓↓PCWP', 'VA-ECMO perfusion + Impella LV venting · ↓↓PCWP') }
    ]
  }
]);

export const WORKED_EXAMPLES = Object.freeze([
  {
    id: 'ex-impella',
    label: w('1/3 · Kardiyojenik Şok + Impella CP + Dobutamin', '1/3 · Cardiogenic Shock + Impella CP + Dobutamine'),
    disease: 'cardiogenic',
    drugs: ['dobutamine'],
    mcs: 'impella-cp',
    note: w('Impella CP, LV içinden aortaya sürekli kan çekerek izovolümik fazları siler; döngü sola kayıp üçgenleşir, EDP/PCWP ve miyokard O₂ tüketimi (PVA) düşerken total CO ve MAP yükselir.', 'Impella CP continuously aspirates LV blood into the aorta, abolishing isovolumic limbs; the loop shifts left and triangularizes, lowering EDP/PCWP and PVA while restoring MAP and total CO.')
  },
  {
    id: 'ex-ecmo',
    label: w('2/3 · HFrEF + VA-ECMO (ECMO Paradoksu)', '2/3 · HFrEF + VA-ECMO (ECMO Paradox)'),
    disease: 'hfref',
    drugs: [],
    mcs: 'va-ecmo',
    note: w('VA-ECMO sistemik perfüzyonu (CO ve MAP) kurtarır ancak aortaya retrograd akım ard yükü artırır: LV PV döngüsü sağa-yukarı kayar, EDV/EDP/PCWP yükselir ve LV distansiyonu + pulmoner ödem riski doğar.', 'VA-ECMO restores systemic CO and MAP, but retrograde arterial inflow elevates LV afterload: the PV loop shifts rightward and upward, raising EDV/EDP/PCWP and risking LV distension and pulmonary edema.')
  },
  {
    id: 'ex-ecpella',
    label: w('3/3 · Kardiyojenik Şok + ECPELLA + Milrinon', '3/3 · Cardiogenic Shock + ECPELLA + Milrinone'),
    disease: 'cardiogenic',
    drugs: ['milrinone'],
    mcs: 'ecpella',
    note: w('VA-ECMO\'ya Impella eklenmesi (ECPELLA) yüksek sistemik akımı korurken LV\'yi vent eder: PCWP hızla düşer. Aort basıncı LV zirvesini aştığında aort kapağı açılmayabilir (tamamen cihaz kaynaklı ileri akım).', 'Adding Impella to VA-ECMO (ECPELLA) vents the distended LV while preserving high systemic flow: PCWP drops markedly. When aortic pressure exceeds peak LV pressure, the aortic valve stays closed (fully device-driven flow).')
  }
]);

export const QUIZ_ITEMS = Object.freeze([
  {
    id: 'q-espvr',
    stem: w('Sol ventrikül basınç-hacim (PV) döngüsünde ön yük ve ard yük değişikliklerinden bağımsız olarak intrinsik miyokard kontraktilitesini en iyi yansıtan parametre hangisidir?', 'Which index on the left ventricular pressure-volume (PV) loop best reflects intrinsic myocardial contractility independent of preload and afterload?'),
    choices: [
      w('A) Arteriyel elastans (Ea) doğrusunun eğimi', 'A) Slope of the arterial elastance (Ea) line'),
      w('B) Sistol sonu basınç-hacim ilişkisinin (ESPVR) eğimi (Ees)', 'B) Slope of the end-systolic pressure-volume relationship (ESPVR, Ees)'),
      w('C) Diyastol sonu hacim (EDV)', 'C) End-diastolic volume (EDV)'),
      w('D) Atım işi (Stroke Work, döngü içi alan)', 'D) Stroke work (area inside the loop)'),
      w('E) Sol ventrikül ejeksiyon fraksiyonu (EF)', 'E) Left ventricular ejection fraction (EF)')
    ],
    answer: 1,
    explain: w('ESPVR eğimi (Ees), ön yük ve ard yük değişimlerine karşı dirençli temel kontraktilite ölçütüdür. EF ve atım işi ard yüke duyarlıdır; Ea ise vasküler ard yükü yansıtır.', 'The slope of the ESPVR (end-systolic elastance, Ees) is the classic load-independent index of intrinsic contractility. EF and stroke work depend heavily on loading conditions, while Ea reflects arterial afterload.')
  },
  {
    id: 'q-ecmo',
    stem: w('Ağır kardiyojenik şoktaki hastaya periferik VA-ECMO (4 L/dk) başlandıktan sonra LV PV döngüsünde beklenen klasik değişiklik ("ECMO paradoksu") hangisidir?', 'After initiating peripheral VA-ECMO (4 L/min) in severe cardiogenic shock, what is the classic expected shift on the LV PV loop ("ECMO paradox")?'),
    choices: [
      w('A) Döngü sola kayar, üçgenleşir ve PCWP belirgin düşer', 'A) Loop shifts leftward, triangularizes, and PCWP drops sharply'),
      w('B) Döngü sağa ve yukarı kayar; EDV, EDP ve PCWP artarken nativ SV azalır', 'B) Loop shifts rightward and upward; EDV, EDP, and PCWP rise while native SV falls'),
      w('C) ESPVR eğimi (Ees) iki katına çıkar', 'C) ESPVR slope (Ees) doubles acutely'),
      w('D) İzovolümik gevşeme fazı tamamen kaybolur', 'D) Isovolumic relaxation disappears completely'),
      w('E) Sistemik MAP düşer, nabız basıncı genişler', 'E) Systemic MAP falls and pulse pressure widens')
    ],
    answer: 1,
    explain: w('VA-ECMO aortaya sürekli retrograd akım vererek LV ard yükünü (Ea) artırır. Zayıf LV bu yüksek basınca karşı yeterince boşalamaz; EDV, LVEDP ve PCWP yükselir. Impella veya IABP ile LV venting (ECPELLA) bu yükü boşaltır.', 'VA-ECMO pumps retrograde flow into the aorta, increasing LV afterload (Ea). A failing LV cannot eject well against high afterload, causing EDV, LVEDP, and PCWP to rise. Adding LV venting (e.g., ECPELLA) unloads the ventricle.')
  },
  {
    id: 'q-impella',
    stem: w('Kardiyojenik şokta Impella (transvalvüler LV→Ao sürekli akım pompası) yerleştirildiğinde PV döngüsünün tipik olarak "üçgen" şekil almasının mekanizması nedir?', 'Why does the LV PV loop characteristically "triangularize" during transvalvular Impella (LV-to-aorta continuous flow) support?'),
    choices: [
      w('A) Mitral kapağın sürekli kapalı kalması', 'A) The mitral valve remains permanently closed'),
      w('B) Pompanın tüm kalp döngüsü boyunca LV\'den kan çekerek gerçek izovolümik kasılma ve gevşeme fazlarını ortadan kaldırması', 'B) Continuous LV-to-aorta aspiration throughout the cycle eliminates true isovolumic contraction and relaxation phases'),
      w('C) Diyastolik sertliğin (B) sıfıra inmesi', 'C) Diastolic stiffness (B) drops to zero'),
      w('D) Kalp hızının 40/dk altına düşmesi', 'D) Heart rate falls below 40 bpm'),
      w('E) Sağ ventrikülün tamamen durması', 'E) Right ventricular output drops to zero')
    ],
    answer: 1,
    explain: w('Impella sistol ve diyastol boyunca sürekli olarak LV\'den kan boşalttığı için kapaklar kapalıyken bile LV hacmi sabit kalamaz; dikey İVK/İVG kenarları eğikleşir, döngü sola kayıp üçgenleşir ve PVA (MVO₂) azalır.', 'Because Impella continuously drains the LV throughout both systole and diastole, LV volume changes even while native valves are closed. Vertical IVC/IVR limbs slant inward, triangularizing the loop and reducing PVA (MVO₂).')
  },
  {
    id: 'q-mr',
    stem: w('Ciddi mitral yetmezlikte (MY) sol ventrikül PV döngüsünde hangi faz karakteristik olarak kaybolur ve neden?', 'In severe mitral regurgitation (MR), which phase of the LV PV loop is characteristically lost and why?'),
    choices: [
      w('A) İzovolümik kasılma (İVK); LV sistol başlar başlamaz düşük basınçlı sol atriyuma kan kaçırır', 'A) Isovolumic contraction (IVC); the LV begins ejecting immediately into the low-pressure left atrium'),
      w('B) İzovolümik gevşeme (İVG); aort kapağı hiç kapanmaz', 'B) Isovolumic relaxation (IVR); the aortic valve never closes'),
      w('C) Hızlı doluş fazı; sol atriyum basıncı sıfırdır', 'C) Rapid filling; left atrial pressure is zero'),
      w('D) Ejeksiyon fazı; aort basıncı 250 mmHg\'ye çıkar', 'D) Ejection; aortic pressure exceeds 250 mmHg'),
      w('E) Hiçbir faz değişmez, yalnız döngü daralır', 'E) No phase changes; the loop only narrows')
    ],
    answer: 0,
    explain: w('Yetersiz mitral kapak nedeniyle LV basıncı LA basıncını aştığı anda geri akım başlar; bu yüzden aort kapağı açılmadan önce hacim düşmeye başlar ve dikey İVK kenarı sola eğilir. Total EF yüksek görünse de ileri SV düşüktür.', 'Because the incompetent mitral valve leaks into the low-pressure LA as soon as LV pressure rises, LV volume drops before the aortic valve opens, abolishing the vertical IVC limb. Total EF can appear preserved despite low forward SV.')
  },
  {
    id: 'q-hfpef',
    stem: w('HFpEF ve konsantrik LVH\'de normal EF\'ye rağmen egzersizle hızla akciğer konjesyonu ve yüksek PCWP gelişmesinin PV döngüsündeki temel karşılığı nedir?', 'What is the hallmark PV-loop mechanism explaining rapid pulmonary congestion and elevated PCWP in HFpEF / concentric LVH despite a preserved EF?'),
    choices: [
      w('A) ESPVR doğrusunun belirgin yatıklaşması (düşük Ees)', 'A) Marked flattening of the ESPVR slope (low Ees)'),
      w('B) Dikleşmiş ve sola-yukarı kaymış EDPVR eğrisi (yüksek B sertliği)', 'B) Steepened, upward-leftward shifted EDPVR curve (high stiffness B)'),
      w('C) Streslenmemiş hacmin (V₀) 50 mL üzerine çıkması', 'C) Unstressed volume (V₀) shifting above 50 mL'),
      w('D) Aort kapağında 60 mmHg sistolik gradyan', 'D) A 60 mmHg systolic aortic valve gradient'),
      w('E) Çok düşük sistemik vasküler direnç (Rs < 0.5)', 'E) Markedly reduced systemic vascular resistance (Rs < 0.5)')
    ],
    answer: 1,
    explain: w('HFpEF\'te artmış miyokard sertliği (yüksek B) EDPVR eğrisini dikleştirir; normal hatta küçük bir EDV değerinde bile LVEDP ve PCWP belirgin yükselir, küçük hacim artışları bile pulmoner ödemi tetikler.', 'In HFpEF, elevated diastolic chamber stiffness (high B) steepens the EDPVR curve: even normal or small LV end-diastolic volumes generate high LVEDP and PCWP, making the patient highly sensitive to small preload increases.')
  }
]);
