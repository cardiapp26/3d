// Bilingual teaching data for the action potential lab. Effect sizes are qualitative directions
// from the sources below, scaled for a schematic model; they are not measured drug responses.

export const AP_SOURCES = [
  { id: 'lei2018', label: 'Lei M, et al. Modernized classification of cardiac antiarrhythmic drugs. Circulation 2018;138:1879-96 (PMID 30354657)' },
  { id: 'grant2009', label: 'Grant AO. Cardiac ion channels. Circ Arrhythm Electrophysiol 2009;2:185-94 (PMID 19808464)' },
  { id: 'nerbonne2005', label: 'Nerbonne JM, Kass RS. Molecular physiology of cardiac repolarization. Physiol Rev 2005;85:1205-53 (PMID 16183911)' },
  { id: 'hondeghem1984', label: 'Hondeghem LM, Katzung BG. Antiarrhythmic agents: the modulated receptor mechanism. Annu Rev Pharmacol Toxicol 1984;24:387-423 (PMID 6203481)' },
  { id: 'roden2004', label: 'Roden DM. Drug-induced prolongation of the QT interval. N Engl J Med 2004;350:1013-22 (PMID 14999113)' },
  { id: 'cast1991', label: 'Echt DS, et al. Mortality and morbidity in patients receiving encainide, flecainide, or placebo (CAST). N Engl J Med 1991;324:781-8 (PMID 1900101)' },
];

export const AP_CELLS = {
  ventricular: { tr: 'Ventrikül', en: 'Ventricle' },
  atrial: { tr: 'Atriyum', en: 'Atrium' },
  purkinje: { tr: 'Purkinje', en: 'Purkinje' },
  nodal: { tr: 'SA düğüm', en: 'SA node' },
};

export const AP_CLASSES = [
  { id: 'IA', tr: 'IA · Na⁺ orta + K⁺', en: 'IA · Na⁺ intermediate + K⁺' },
  { id: 'IB', tr: 'IB · Na⁺ hızlı', en: 'IB · Na⁺ fast' },
  { id: 'IC', tr: 'IC · Na⁺ yavaş', en: 'IC · Na⁺ slow' },
  { id: 'II', tr: 'II · β blokaj', en: 'II · β blockade' },
  { id: 'III', tr: 'III · K⁺ blokaj', en: 'III · K⁺ blockade' },
  { id: 'IV', tr: 'IV · Ca²⁺ blokaj', en: 'IV · Ca²⁺ blockade' },
  { id: 'other', tr: 'Diğer', en: 'Other' },
];

const d = (id, cls, name, fx, tr, en) => ({ id, cls, name, fx, note: { tr, en } });
export const AP_DRUGS = [
  d('quinidine', 'IA', { tr: 'Kinidin', en: 'Quinidine' }, { tonic: 0.05, k: 0.05, tau: 4, apd: 1.25, reverse: true, erpExtra: 30, ead: 0.6 },
    'Faz 0 eğimini azaltır ve IKr blokajıyla APD’yi uzatır; QT uzaması ve torsades riski.', 'Lowers phase 0 slope and prolongs APD through IKr block; QT prolongation and torsades risk.'),
  d('procainamide', 'IA', { tr: 'Prokainamid', en: 'Procainamide' }, { tonic: 0.05, k: 0.05, tau: 3, apd: 1.15, erpExtra: 25, ead: 0.4 },
    'Na⁺ blokajı; aktif metaboliti NAPA K⁺ akımını bloke eder ve QT’yi uzatır.', 'Na⁺ block; its active metabolite NAPA blocks K⁺ current and prolongs QT.'),
  d('lidocaine', 'IB', { tr: 'Lidokain', en: 'Lidocaine' }, { tonic: 0.03, k: 0.3, tau: 0.15, apd: 0.93 },
    'Hızlı bağlanıp hızlı ayrılır: normal hızda etkisi azdır, hızlı ritimde ve depolarize (iskemik) dokuda belirginleşir.', 'Binds and unbinds fast: little effect at normal rates, marked at fast rates and in depolarized (ischemic) tissue.'),
  d('mexiletine', 'IB', { tr: 'Meksiletin', en: 'Mexiletine' }, { tonic: 0.03, k: 0.3, tau: 0.2, apd: 0.93 },
    'Oral IB ajanı; geç Na⁺ akımını azaltarak APD’yi hafif kısaltır.', 'Oral class IB agent; trims late Na⁺ current and slightly shortens APD.'),
  d('flecainide', 'IC', { tr: 'Flekainid', en: 'Flecainide' }, { tonic: 0.05, k: 0.025, tau: 12, erpExtra: 40 },
    'Çok yavaş ayrılır: blok her hızda birikir, hız arttıkça QRS genişler. Miyokart enfarktüsü sonrası mortaliteyi artırdı (CAST).', 'Unbinds very slowly: block accumulates at every rate and QRS widens as rate rises. Increased mortality after myocardial infarction (CAST).'),
  d('propafenone', 'IC', { tr: 'Propafenon', en: 'Propafenone' }, { tonic: 0.05, k: 0.025, tau: 10, erpExtra: 35, phase4: 0.85, nodalCa: 0.95 },
    'IC Na⁺ blokajına ek hafif β blokaj etkisi.', 'Class IC Na⁺ block with mild β-blocking effect.'),
  d('metoprolol', 'II', { tr: 'Metoprolol', en: 'Metoprolol' }, { phase4: 0.6, nodalCa: 0.85 },
    'β₁ blokajı cAMP’yi azaltır: faz 4 (If) eğimi düşer, hız yavaşlar, AV iletim (PR) uzar.', 'β₁ blockade lowers cAMP: phase 4 (If) slope falls, rate slows and AV conduction (PR) lengthens.'),
  d('esmolol', 'II', { tr: 'Esmolol', en: 'Esmolol' }, { phase4: 0.6, nodalCa: 0.85 },
    'Çok kısa etkili IV β₁ bloker; etkisi infüzyon kesilince dakikalar içinde geçer.', 'Ultra-short-acting IV β₁ blocker; effect fades within minutes of stopping.'),
  d('amiodarone', 'III', { tr: 'Amiodaron', en: 'Amiodarone' }, { apd: 1.3, tonic: 0.05, k: 0.1, tau: 1.5, ca: 0.92, phase4: 0.75, nodalCa: 0.85, ead: 0.1 },
    'Çok kanallı: K⁺, Na⁺, Ca²⁺ ve β etkisi. QT uzar ama ters kullanım bağımlılığı az ve torsades nadirdir.', 'Multichannel: K⁺, Na⁺, Ca²⁺ and β effects. QT prolongs but reverse use dependence is small and torsades is rare.'),
  d('sotalol', 'III', { tr: 'Sotalol', en: 'Sotalol' }, { apd: 1.3, reverse: true, phase4: 0.7, nodalCa: 0.85, ead: 0.7 },
    'IKr blokajı + β blokaj. Yavaş hızda APD en çok uzar (ters kullanım bağımlılığı); başlangıçta QT ve böbrek işlevi izlenir.', 'IKr block plus β blockade. APD prolongs most at slow rates (reverse use dependence); QT and renal function are monitored at initiation.'),
  d('dofetilide', 'III', { tr: 'Dofetilid', en: 'Dofetilide' }, { apd: 1.3, reverse: true, ead: 0.8 },
    'Saf IKr blokeri; doz QT ve kreatinin klirensine göre ayarlanır.', 'Pure IKr blocker; dose is adjusted to QT and creatinine clearance.'),
  d('verapamil', 'IV', { tr: 'Verapamil', en: 'Verapamil' }, { nodalCa: 0.6, phase4: 0.75, ca: 0.9 },
    'L tipi Ca²⁺ blokajı: düğüm yükselişi yavaşlar, AV iletim uzar; ventrikül platosu hafif düşer.', 'L-type Ca²⁺ block: nodal upstroke slows and AV conduction lengthens; ventricular plateau dips slightly.'),
  d('diltiazem', 'IV', { tr: 'Diltiazem', en: 'Diltiazem' }, { nodalCa: 0.65, phase4: 0.78, ca: 0.92 },
    'Non-dihidropiridin Ca²⁺ blokeri; AV düğüm üzerinden hız kontrolü.', 'Non-dihydropyridine Ca²⁺ blocker; rate control through the AV node.'),
  d('adenosine', 'other', { tr: 'Adenozin', en: 'Adenosine' }, { phase4: 0.3, mdpShift: -12, nodalCa: 0.7 },
    'A1 reseptörü IKACh’yi açar: düğüm hücresi hiperpolarize olur, faz 4 yavaşlar; kısa süreli duraklama ve AV blok.', 'A1 receptor opens IKACh: nodal cell hyperpolarizes and phase 4 slows; brief pause and AV block.'),
  d('digoxin', 'other', { tr: 'Digoksin', en: 'Digoxin' }, { phase4: 0.8, nodalCa: 0.85, dad: 22, apd: 0.95 },
    'Na⁺/K⁺-ATPaz inhibisyonu hücre içi Ca²⁺’u artırır (DAD eğilimi); vagal etkiyle AV iletim yavaşlar.', 'Na⁺/K⁺-ATPase inhibition raises intracellular Ca²⁺ (DAD tendency); vagal effect slows AV conduction.'),
  d('magnesium', 'other', { tr: 'Magnezyum', en: 'Magnesium' }, { eadGuard: true },
    'QT’yi belirgin kısaltmadan EAD’yi bastırır; torsades tedavisinde ilk basamak.', 'Suppresses EADs without much QT change; first-line for torsades.'),
];

export const AP_SUBSTRATES = [
  { id: 'none', name: { tr: 'Normal', en: 'Normal' }, fx: null },
  { id: 'lqt', name: { tr: 'Uzun QT', en: 'Long QT' }, fx: { apd: 1.4, ead: 0.8 } },
  { id: 'sqt', name: { tr: 'Kısa QT', en: 'Short QT' }, fx: { apd: 0.7 } },
  { id: 'brugada', name: { tr: 'Brugada (epikard)', en: 'Brugada (epicardium)' }, fx: { notch: 4, domeShift: -15, apd: 0.85 } },
  { id: 'ischemia', name: { tr: 'İskemi', en: 'Ischemia' }, fx: { restShift: 20, apd: 0.8 } },
];

export const AP_SCENARIOS = [
  { id: 'lido-vt', cell: 'ventricular', substrate: 'ischemia', drugs: ['lidocaine'], rate: 160, name: { tr: 'İskemik VT + lidokain', en: 'Ischemic VT + lidocaine' } },
  { id: 'flec-rate', cell: 'ventricular', substrate: 'none', drugs: ['flecainide'], rate: 150, name: { tr: 'Flekainid: hızla QRS genişler', en: 'Flecainide: QRS widens with rate' } },
  { id: 'brugada-ic', cell: 'ventricular', substrate: 'brugada', drugs: ['flecainide'], rate: 70, name: { tr: 'Brugada + IC: çentik derinleşir', en: 'Brugada + IC: notch deepens' } },
  { id: 'sotalol-lqt', cell: 'ventricular', substrate: 'lqt', drugs: ['sotalol'], rate: 48, ead: true, name: { tr: 'Uzun QT + sotalol: EAD', en: 'Long QT + sotalol: EAD' } },
  { id: 'adenosine', cell: 'nodal', substrate: 'none', drugs: ['adenosine'], rate: 60, name: { tr: 'Adenozin: düğümde duraklama', en: 'Adenosine: nodal pause' } },
  { id: 'digoxin-dad', cell: 'ventricular', substrate: 'none', drugs: ['digoxin'], rate: 80, dad: true, name: { tr: 'Digoksin fazlalığı: DAD', en: 'Digoxin excess: DAD' } },
];

/** Currents shown in the activity band, with the cell kinds they belong to. */
export const AP_CURRENTS = [
  { id: 'ina', label: 'INa', kind: 'fast', tr: 'Hızlı Na⁺ girişi (faz 0)', en: 'Fast Na⁺ entry (phase 0)' },
  { id: 'ito', label: 'Ito', kind: 'fast', tr: 'Geçici dışa K⁺ (faz 1 çentiği)', en: 'Transient outward K⁺ (phase 1 notch)' },
  { id: 'ical', label: 'ICaL', kind: 'both', tr: 'L tipi Ca²⁺ (plato; düğümde faz 0)', en: 'L-type Ca²⁺ (plateau; nodal phase 0)' },
  { id: 'ikr', label: 'IKr', kind: 'both', tr: 'Hızlı gecikmiş K⁺ (faz 3)', en: 'Rapid delayed K⁺ (phase 3)' },
  { id: 'iks', label: 'IKs', kind: 'fast', tr: 'Yavaş gecikmiş K⁺ (geç plato)', en: 'Slow delayed K⁺ (late plateau)' },
  { id: 'ik1', label: 'IK1', kind: 'fast', tr: 'İçe doğrultucu K⁺ (dinlenim ve geç faz 3)', en: 'Inward rectifier K⁺ (rest and late phase 3)' },
  { id: 'if', label: 'If', kind: 'slow', tr: 'Funny akım (faz 4)', en: 'Funny current (phase 4)' },
  { id: 'icat', label: 'ICaT', kind: 'slow', tr: 'T tipi Ca²⁺ (geç faz 4)', en: 'T-type Ca²⁺ (late phase 4)' },
  { id: 'ikach', label: 'IKACh', kind: 'slow', tr: 'Asetilkolin/adenozin K⁺ (hiperpolarizasyon)', en: 'Acetylcholine/adenosine K⁺ (hyperpolarization)' },
];

export const AP_TEXT = {
  eyebrow: { tr: 'AKSİYON POTANSİYELİ LABORATUVARI', en: 'ACTION POTENTIAL LAB' },
  title: { tr: 'İlaçlar eğriyi nasıl değiştirir?', en: 'How do drugs reshape the curve?' },
  intro: { tr: 'Hücre ve ilaç seçin: kesik gri çizgi başlangıç, renkli çizgi ilaçlı eğridir. Hız sürgüsü kullanıma bağımlılığı gösterir.', en: 'Pick a cell and drugs: the dashed grey line is baseline, the coloured line is the drug curve. The rate slider shows use dependence.' },
  cell: { tr: 'Hücre', en: 'Cell' }, substrate: { tr: 'Zemin', en: 'Substrate' }, scenario: { tr: 'Senaryo', en: 'Scenario' },
  scenarioPick: { tr: 'Senaryo seçin…', en: 'Pick a scenario…' }, drugs: { tr: 'İlaçlar', en: 'Drugs' },
  clear: { tr: 'Temizle', en: 'Clear' }, rate: { tr: 'Uyarı hızı', en: 'Pacing rate' },
  play: { tr: '▶ Oynat', en: '▶ Play' }, pause: { tr: '❚❚ Duraklat', en: '❚❚ Pause' },
  ead: { tr: 'EAD tetikle', en: 'Trigger EAD' }, dad: { tr: 'DAD tetikle', en: 'Trigger DAD' },
  erp: { tr: 'ERP', en: 'ERP' }, currents: { tr: 'İyon akımları (koyu = aktif)', en: 'Ion currents (dark = active)' },
  useTitle: { tr: 'Na⁺ kanal erişilebilirliği ve hız', en: 'Na⁺ channel availability vs rate' },
  apdTitle: { tr: 'APD ve hız', en: 'APD vs rate' },
  rest: { tr: 'Dinlenim', en: 'Rest' }, mdp: { tr: 'MDP', en: 'MDP' }, vmax: { tr: 'Faz 0 eğimi', en: 'Phase 0 slope' },
  apd: { tr: 'APD90', en: 'APD90' }, qrs: { tr: 'QRS (tahmini)', en: 'QRS (est.)' }, qtc: { tr: 'QTc (tahmini)', en: 'QTc (est.)' },
  hr: { tr: 'Düğüm hızı', en: 'Nodal rate' }, pr: { tr: 'PR (tahmini)', en: 'PR (est.)' }, upstroke: { tr: 'Ca²⁺ yükselişi', en: 'Ca²⁺ upstroke' },
  qrsFlag: { tr: 'QRS >%25 genişledi', en: 'QRS widened >25%' }, qtFlag: { tr: 'QTc >500 ms: torsades riski', en: 'QTc >500 ms: torsades risk' },
  eadOn: { tr: 'EAD eşiğe ulaştı: tetiklenmiş atım', en: 'EAD reached threshold: triggered beat' },
  eadSub: { tr: 'EAD eşik altında kaldı', en: 'EAD stayed below threshold' },
  dadOn: { tr: 'DAD eşiğe ulaştı: tetiklenmiş atım', en: 'DAD reached threshold: triggered beat' },
  dadSub: { tr: 'DAD eşik altında kaldı', en: 'DAD stayed below threshold' },
  baseline: { tr: 'Başlangıç', en: 'Baseline' }, withDrug: { tr: 'İlaçlı / zeminli', en: 'With drug / substrate' },
  noDrug: { tr: 'İlaç seçilmedi. Bir ilaç seçin veya senaryo yükleyin.', en: 'No drug selected. Pick a drug or load a scenario.' },
  sources: { tr: 'Kaynaklar', en: 'Sources' },
  caveat: { tr: 'Şematik öğretim modeli: eğriler, akım bantları ve QRS/QT tahminleri yön gösterir, ölçüm veya doz önerisi değildir. QRS ve QTc her zaman ventrikül modelinden hesaplanır.', en: 'Schematic teaching model: curves, current bands and QRS/QT estimates show direction, not measurements or dosing advice. QRS and QTc always come from the ventricular model.' },
};
