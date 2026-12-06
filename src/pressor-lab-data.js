// Vasoactive drugs for the pressor lab. Dose ranges are the adult IV figures printed on the
// current US prescribing information (DailyMed, checked 6 December 2026); receptor weights are
// qualitative teaching values, not binding or potency measurements.

export const PRESSOR_SOURCES = [
  { id: 'levophed', label: 'DailyMed: Levophed (norepinephrine bitartrate) prescribing information', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=2c7dd2b0-cc10-4db6-bf56-6eb154ebeb10' },
  { id: 'epi', label: 'DailyMed: Adrenalin (epinephrine) in sodium chloride injection', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=61b0e2a2-71ed-43d6-b1a7-36d2dae651b5' },
  { id: 'dopamine', label: 'DailyMed: Dopamine hydrochloride in 5% dextrose injection', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=cb97d4a0-89ed-407c-a763-209386b6f75c' },
  { id: 'dobutamine', label: 'DailyMed: Dobutamine in 5% dextrose injection', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6b17b98b-e06d-42ed-925f-69aa2699dead' },
  { id: 'vasopressin', label: 'DailyMed: Vasostrict (vasopressin) injection', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b1147beb-743e-4c62-8927-91192447f8b8' },
  { id: 'phenylephrine', label: 'DailyMed: Phenylephrine hydrochloride injection 10 mg/mL', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7a23ed28-3912-4398-b660-bf9ec3ee3926' },
  { id: 'milrinone', label: 'DailyMed: Milrinone lactate injection', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6c6b69f9-e229-4a93-a108-9eafdab614f0' },
  { id: 'giapreza', label: 'DailyMed: GIAPREZA (angiotensin II) injection', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c265d69a-3efe-4107-9a9e-e6fd3d531c48' },
  { id: 'isoproterenol', label: 'DailyMed: Isoproterenol hydrochloride injection', url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=86b2455a-0489-405e-bd0b-9f79d3c5350d' },
  { id: 'nitroglycerin', label: 'DailyMed: Nitroglycerin in 5% dextrose injection', url: 'https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=nitroglycerin+injection' },
  { id: 'nitroprusside', label: 'DailyMed: Sodium nitroprusside injection', url: 'https://dailymed.nlm.nih.gov/dailymed/search.cfm?query=sodium+nitroprusside' },
  { id: 'acc2025', label: 'Sinha SS, et al. 2025 ACC Expert Consensus: evaluation and management of cardiogenic shock. J Am Coll Cardiol 2025;85:1618-41, Table 2 (PMID 40100174)', url: 'https://doi.org/10.1016/j.jacc.2025.02.018' },
];

/**
 * dose: label range with its own unit and step; receptors: qualitative weights 0..1, or a
 * function of the dose fraction where the label itself describes a dose-dependent shift.
 */
export const PRESSOR_DRUGS = [
  {
    id: 'norepinephrine', source: 'levophed', accent: '#b5452f',
    name: { tr: 'Noradrenalin', en: 'Norepinephrine' },
    dose: { min: 0.01, max: 1, step: 0.01, unit: 'µg/kg/dk', unitEn: 'µg/kg/min', start: 0.05 },
    receptors: { alpha1: 1, beta1: 0.6, beta2: 0.2 },
    label: { tr: 'Levophed ürün bilgisi: 8–12 µg/dk ile başlanır, idame genellikle 2–4 µg/dk. Yoğun bakımda kg başına titrasyon yaygındır.', en: 'Levophed label: start 8 to 12 µg/min, maintenance usually 2 to 4 µg/min. Weight-based titration is common in critical care.' },
    note: { tr: 'Güçlü α₁ ile SVR’yi yükseltir, orta β₁ ile debiyi korur. Septik şokta ilk seçenek vazopressör.', en: 'Strong α₁ raises SVR while moderate β₁ supports output. First-line vasopressor in septic shock.' },
  },
  {
    id: 'epinephrine', source: 'epi', accent: '#a23b57',
    name: { tr: 'Adrenalin', en: 'Epinephrine' },
    dose: { min: 0.05, max: 2, step: 0.05, unit: 'µg/kg/dk', unitEn: 'µg/kg/min', start: 0.05 },
    receptors: { alpha1: f => 0.3 + 0.7 * f, beta1: 1, beta2: f => 0.6 * (1 - 0.5 * f) },
    label: { tr: 'Ürün bilgisi: 0,05–2 µg/kg/dk; 10–15 dakikada bir 0,05–0,2 µg/kg/dk basamaklarıyla titre edilir.', en: 'Label: 0.05 to 2 µg/kg/min, titrated in 0.05 to 0.2 µg/kg/min steps every 10 to 15 minutes.' },
    note: { tr: 'Düşük dozda β baskın (debi ve β₂ vazodilatasyonu), doz arttıkça α₁ öne geçer. Taşiaritmi ve laktat artışı beklenir.', en: 'β effects dominate at low dose (output and β₂ vasodilation); α₁ takes over as dose rises. Tachyarrhythmia and a lactate rise are expected.' },
  },
  {
    id: 'dopamine', source: 'dopamine', accent: '#8a6b2f',
    name: { tr: 'Dopamin', en: 'Dopamine' },
    dose: { min: 2, max: 20, step: 1, unit: 'µg/kg/dk', unitEn: 'µg/kg/min', start: 5 },
    receptors: { d1: f => 0.8 * (1 - f), beta1: f => 0.3 + 0.7 * Math.min(1, f * 1.6), alpha1: f => Math.max(0, (f - 0.35) * 1.4) },
    label: { tr: 'Ürün bilgisi: 2–5 µg/kg/dk ile başlanır, 5–10 µg/kg/dk basamaklarıyla 20–50 µg/kg/dk’ya çıkılabilir. Reseptör etkileri doza bağlıdır ve örtüşür.', en: 'Label: start 2 to 5 µg/kg/min, increase in 5 to 10 µg/kg/min steps toward 20 to 50 µg/kg/min. Receptor effects are dose-dependent and overlap.' },
    note: { tr: 'Düşük hızda dopaminerjik, orta hızda β₁, yüksek hızda α etkisi. Basamaklar keskin sınır değildir; düşük doz böbrek koruması sağlamaz.', en: 'Dopaminergic at low rates, β₁ at intermediate, α at high rates. The steps are not sharp boundaries and low dose gives no renal protection.' },
  },
  {
    id: 'dobutamine', source: 'dobutamine', accent: '#2f6b5a',
    name: { tr: 'Dobutamin', en: 'Dobutamine' },
    dose: { min: 0.5, max: 20, step: 0.5, unit: 'µg/kg/dk', unitEn: 'µg/kg/min', start: 5 },
    receptors: { beta1: 1, beta2: 0.6 },
    label: { tr: 'Ürün bilgisi: 0,5–1 µg/kg/dk ile başlanır, olağan etkili aralık 2–20 µg/kg/dk.', en: 'Label: start 0.5 to 1 µg/kg/min; usual effective range 2 to 20 µg/kg/min.' },
    note: { tr: 'İnodilatör: kontraktilite artar, β₂ ile SVR düşer. Hipotansiyonda tek başına basınç desteği sağlamaz.', en: 'Inodilator: contractility rises while β₂ lowers SVR. Alone it does not support pressure in hypotension.' },
  },
  {
    id: 'milrinone', source: 'milrinone', accent: '#3f6b8a',
    name: { tr: 'Milrinon', en: 'Milrinone' },
    dose: { min: 0.125, max: 0.75, step: 0.025, unit: 'µg/kg/dk', unitEn: 'µg/kg/min', start: 0.375 },
    receptors: { pde3: 1 },
    label: { tr: 'Ürün bilgisi idame: 0,375–0,75 µg/kg/dk (standart 0,50); böbrek yetersizliğinde azaltılır.', en: 'Label maintenance: 0.375 to 0.75 µg/kg/min (standard 0.50); reduced in renal impairment.' },
    note: { tr: 'PDE-3 inhibisyonu: β reseptöründen bağımsız inodilatör. Hipotansiyon ve böbrek yetersizliğinde birikim riski.', en: 'PDE-3 inhibition: an inodilator that bypasses the β receptor. Hypotension and renal accumulation are the risks.' },
  },
  {
    id: 'vasopressin', source: 'vasopressin', accent: '#6a4f8a',
    name: { tr: 'Vazopressin', en: 'Vasopressin' },
    dose: { min: 0.01, max: 0.07, step: 0.005, unit: 'Ü/dk', unitEn: 'units/min', start: 0.03 },
    receptors: { v1: 1 },
    label: { tr: 'Vasostrict: septik şokta 0,01 Ü/dk, kardiyotomi sonrası 0,03 Ü/dk ile başlanır; 0,07 Ü/dk üstünde veri sınırlıdır. Kg başına değildir.', en: 'Vasostrict: start 0.01 units/min in septic shock, 0.03 units/min after cardiotomy; data above 0.07 units/min are limited. Not weight-based.' },
    note: { tr: 'Katekolamin dışı V₁a yolu: doğrudan inotrop etkisi yok, kalp hızını artırmaz. Dijital ve mezenterik iskemi riski.', en: 'Non-catecholamine V₁a pathway: no direct inotropy and no rate increase. Digital and mesenteric ischemia are the risks.' },
  },
  {
    id: 'phenylephrine', source: 'phenylephrine', accent: '#9a5430',
    name: { tr: 'Fenilefrin', en: 'Phenylephrine' },
    dose: { min: 0.5, max: 6, step: 0.25, unit: 'µg/kg/dk', unitEn: 'µg/kg/min', start: 0.5 },
    receptors: { alpha1: 1 },
    label: { tr: 'Ürün bilgisi, vazodilatör şok: 0,5–6 µg/kg/dk infüzyon, bolus yok; 6 µg/kg/dk üstünde ek basınç kazancı gösterilmemiştir. Perioperatif aralık farklıdır (0,5–1,4 µg/kg/dk).', en: 'Label, vasodilatory shock: 0.5 to 6 µg/kg/min infusion, no bolus; above 6 µg/kg/min no further pressure gain is shown. The perioperative range differs (0.5 to 1.4 µg/kg/min).' },
    note: { tr: 'Saf α₁: SVR yükselir, refleks bradikardi ve ard yük artışıyla debi düşebilir.', en: 'Pure α₁: SVR rises, and output can fall through reflex bradycardia and higher afterload.' },
  },
  {
    id: 'angiotensin', source: 'giapreza', accent: '#7a5a2f',
    name: { tr: 'Anjiyotensin II', en: 'Angiotensin II' },
    dose: { min: 1.25, max: 80, step: 1.25, unit: 'ng/kg/dk', unitEn: 'ng/kg/min', start: 20 },
    receptors: { at1: 1 },
    label: { tr: 'GIAPREZA: 20 ng/kg/dk ile başlanır, 5 dakikada bir en çok 15 ng/kg/dk artırılır; ilk 3 saatte en çok 80, idamede 40 ng/kg/dk. ng, µg değildir.', en: 'GIAPREZA: start 20 ng/kg/min, increase by up to 15 ng/kg/min every 5 minutes; maximum 80 ng/kg/min in the first 3 hours and 40 ng/kg/min for maintenance. ng is not µg.' },
    note: { tr: 'AT₁ yolu üzerinden vazokonstriksiyon; refrakter vazodilatör şokta ek ajan. Ürün bilgisi eşzamanlı VTE profilaksisi ister.', en: 'Vasoconstriction through the AT₁ pathway; an adjunct in refractory vasodilatory shock. The label calls for concurrent VTE prophylaxis.' },
  },
  {
    id: 'nitroglycerin', source: 'nitroglycerin', accent: '#4f7a4a',
    name: { tr: 'Nitrogliserin', en: 'Nitroglycerin' },
    dose: { min: 5, max: 200, step: 5, unit: 'µg/dk', unitEn: 'µg/min', start: 20 },
    receptors: { veno: 1, no: f => 0.45 * f },
    label: { tr: 'Ürün bilgisi: 5 µg/dk ile başlanır, yanıta göre titre edilir. ACC şok tablosu 25–200 µg/dk aralığını verir. Kg başına değildir.', en: 'Label: start at 5 µg/min and titrate to response. The ACC shock table gives 25 to 200 µg/min. Not weight-based.' },
    note: { tr: 'Önce venodilatasyon: önyük ve konjesyon azalır; yüksek dozda arteriyel dilatasyon eklenir. Basıncı düşürür, vazopressör değildir.', en: 'Venodilation first: preload and congestion fall, with arterial dilation added at higher doses. It lowers pressure and is not a pressor.' },
  },
  {
    id: 'nitroprusside', source: 'nitroprusside', accent: '#4a6f7a',
    name: { tr: 'Nitroprussid', en: 'Nitroprusside' },
    dose: { min: 0.3, max: 10, step: 0.1, unit: 'µg/kg/dk', unitEn: 'µg/kg/min', start: 0.3 },
    receptors: { no: 1, veno: 0.6 },
    label: { tr: 'Ürün bilgisi: 0,3 µg/kg/dk ile başlanır; 10 µg/kg/dk üstünde siyanür riski nedeniyle önerilmez.', en: 'Label: start at 0.3 µg/kg/min; above 10 µg/kg/min it is not advised because of cyanide risk.' },
    note: { tr: 'Dengeli arter ve ven dilatasyonu: ard yük düşer, seçilmiş yüksek SVR profilinde debi artabilir. Siyanür/tiyosiyanat birikimi izlenir.', en: 'Balanced arterial and venous dilation: afterload falls and output can rise in selected high-SVR profiles. Watch for cyanide and thiocyanate accumulation.' },
  },
  {
    id: 'isoproterenol', source: 'isoproterenol', accent: '#2f6b8a',
    name: { tr: 'İzoproterenol', en: 'Isoproterenol' },
    dose: { min: 0.5, max: 10, step: 0.5, unit: 'µg/dk', unitEn: 'µg/min', start: 2 },
    receptors: { beta1: 1, beta2: 1 },
    label: { tr: 'Ürün bilgisi, şok: 0,5–5 µg/dk IV, kademeli artırılır. Kg başına değildir.', en: 'Label, shock: 0.5 to 5 µg/min IV, increased gradually. Not weight-based.' },
    note: { tr: 'Saf β agonisti: hız ve kontraktilite artar, β₂ ile SVR düşer. Basınç desteği değil, kronotropik destektir.', en: 'Pure β agonist: rate and contractility rise while β₂ lowers SVR. Chronotropic support, not pressure support.' },
  },
];

export const PRESSOR_RECEPTORS = [
  { id: 'alpha1', label: 'α₁', tr: 'Damar düz kası: vazokonstriksiyon', en: 'Vascular smooth muscle: vasoconstriction' },
  { id: 'beta1', label: 'β₁', tr: 'Kalp: kontraktilite ve hız', en: 'Heart: contractility and rate' },
  { id: 'beta2', label: 'β₂', tr: 'Damar: vazodilatasyon', en: 'Vessels: vasodilation' },
  { id: 'd1', label: 'D₁', tr: 'Renal/splanknik vazodilatasyon', en: 'Renal and splanchnic vasodilation' },
  { id: 'v1', label: 'V₁a', tr: 'Katekolamin dışı vazokonstriksiyon', en: 'Non-catecholamine vasoconstriction' },
  { id: 'at1', label: 'AT₁', tr: 'Anjiyotensin yolu: vazokonstriksiyon', en: 'Angiotensin pathway: vasoconstriction' },
  { id: 'pde3', label: 'PDE-3', tr: 'Hücre içi cAMP: inodilatasyon', en: 'Intracellular cAMP: inodilation' },
  { id: 'no', label: 'NO (arter)', tr: 'Nitrik oksit: arteriyel vazodilatasyon', en: 'Nitric oxide: arterial vasodilation' },
  { id: 'veno', label: 'NO (ven)', tr: 'Nitrik oksit: venodilatasyon, önyük düşer', en: 'Nitric oxide: venodilation, preload falls' },
];

export const PRESSOR_SHOCKS = [
  { id: 'normal', name: { tr: 'Normal dolaşım', en: 'Normal circulation' }, detail: { tr: 'Başlangıç değerleri; ilacın saf etkisini görmek için.', en: 'Baseline values, to see the drug effect on its own.' } },
  { id: 'septic', name: { tr: 'Septik (distributif)', en: 'Septic (distributive)' }, detail: { tr: 'Düşük SVR, göreli hipovolemi; sıvı ve kaynak kontrolü ilaçtan önce gelir.', en: 'Low SVR with relative hypovolemia; fluids and source control come before drugs.' } },
  { id: 'cardiogenic', name: { tr: 'Kardiyojenik', en: 'Cardiogenic' }, detail: { tr: 'Düşük kontraktilite, yüksek SVR; ard yükü artırmak debiyi daha da düşürebilir.', en: 'Low contractility with high SVR; raising afterload can lower output further.' } },
  { id: 'hypovolemic', name: { tr: 'Hipovolemik', en: 'Hypovolemic' }, detail: { tr: 'Düşük venöz dönüş; vazopressör hacim replasmanının yerine geçmez.', en: 'Low venous return; a pressor does not replace volume replacement.' } },
];

export const PRESSOR_TEXT = {
  eyebrow: { tr: 'VAZOAKTİF İLAÇ LABORATUVARI', en: 'VASOACTIVE DRUG LAB' },
  title: { tr: 'Doz → reseptör → dolaşım', en: 'Dose → receptor → circulation' },
  intro: { tr: 'Bir ilaç seçin ve dozu kaydırın: reseptör çubukları, arter basıncı dalgası ve kalp/damar animasyonu birlikte değişir.', en: 'Pick a drug and move the dose: receptor bars, the arterial pressure wave and the heart/vessel animation move together.' },
  shock: { tr: 'Başlangıç durumu', en: 'Starting state' },
  drugs: { tr: 'İnfüzyonlar', en: 'Infusions' },
  clear: { tr: 'Hepsini durdur', en: 'Stop all' },
  baroreflex: { tr: 'Barorefleks', en: 'Baroreflex' },
  receptors: { tr: 'Reseptör etkinliği', en: 'Receptor activity' },
  wave: { tr: 'Arter basıncı', en: 'Arterial pressure' },
  before: { tr: 'İlaçsız', en: 'No drug' },
  map: { tr: 'OAB', en: 'MAP' }, hr: { tr: 'Kalp hızı', en: 'Heart rate' }, co: { tr: 'Kardiyak debi', en: 'Cardiac output' },
  svr: { tr: 'SVR', en: 'SVR' }, sv: { tr: 'Atım hacmi', en: 'Stroke volume' }, mvo2: { tr: 'Miyokart O₂ talebi', en: 'Myocardial O₂ demand' },
  dose: { tr: 'Doz', en: 'Dose' }, labelRange: { tr: 'Ürün bilgisi aralığı', en: 'Label range' },
  noDrug: { tr: 'İnfüzyon yok. Bir ilaç ekleyin.', en: 'No infusion running. Add a drug.' },
  tachy: { tr: 'Kalp hızı >120/dk: taşiaritmi ve O₂ talebi riski', en: 'Heart rate >120/min: tachyarrhythmia and O₂ demand risk' },
  lowMap: { tr: 'OAB <65 mmHg: perfüzyon hedefinin altında', en: 'MAP <65 mmHg: below the perfusion target' },
  highSvr: { tr: 'SVR yüksek: artan ard yük debiyi düşürüyor', en: 'High SVR: rising afterload is lowering output' },
  lowCo: { tr: 'Kardiyak debi <3 L/dk: basınç tek başına perfüzyonu kanıtlamaz', en: 'Cardiac output <3 L/min: pressure alone does not prove perfusion' },
  sources: { tr: 'Kaynaklar', en: 'Sources' },
  caveat: { tr: 'Şematik öğretim modeli. Doz aralıkları güncel ABD ürün bilgisinden alınmıştır; hemodinamik yanıt eğrileri nitel modeldir, hasta yanıtı tahmini veya doz önerisi değildir. Hasta bakımında güncel kılavuz ve ürün bilgisi gerekir.', en: 'Schematic teaching model. Dose ranges come from current US prescribing information; the hemodynamic responses are a qualitative model, not a predicted patient response or dosing advice. Patient care requires current guidelines and product information.' },
};
