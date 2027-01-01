// Module menu and page badges of the shared Cardia header (site-header.js).
// Plain data, so Node tests can read it.

const word = (tr, en) => ({ tr, en });

/**
 * Module menu, in display order. A module with `pages` lists them in its left
 * drawer (site-header.js); a page entry with `mode` opens that 3D lesson on the
 * page `page` hosts, with `query` a view of that lesson with its own address;
 * `badge` replaces the page badge while it is open. `aliases` are pages that belong to a module without being
 * listed (they light the module up in the menu).
 */
export const SITE_MODULES = Object.freeze([
  { id: 'anatomy', path: './#/mode/anatomy', label: word('3D Anatomi', '3D Anatomy') },
  {
    id: 'pathophysiology', path: './pathophysiology/', label: word('Patofizyoloji ve muayene', 'Pathophysiology & Exam'),
    keepLessons: true,
    pages: [
      { id: 'pathophysiology', path: './pathophysiology/', label: word('Mekanizmalar ve muayene bulguları', 'Mechanisms & physical findings') },
      { id: 'exam', path: './exam/', label: word('3B fizik muayene', '3D physical examination') }
    ]
  },
  {
    id: 'hemo', path: './hemo/', label: word('Hemodinami', 'Hemodynamics'),
    pages: [
      { id: 'hemo', path: './hemo/', label: word('Kateterizasyon ve basınçlar', 'Catheterization & pressures') },
      { id: 'hemo-pvloop', path: './hemo/pvloop/', label: word('PV Loop ve MCS simülatörü', 'PV Loop & MCS simulator') }
    ]
  },
  { id: 'echo', path: './echo/', label: word('Eko', 'Echo') },
  { id: 'cardiac-mr', path: './cardiac-mr/', label: word('Kardiyak MR', 'Cardiac MR') },
  { id: 'ct', path: './ct/', label: word('Kardiyak BT', 'Cardiac CT') },
  {
    id: 'angio', path: './angio/', label: word('Anjiyografi', 'Angiography'),
    pages: [
      { id: 'angio', path: './angio/', label: word('Koroner anjiyografi', 'Coronary angiography') },
      { id: 'angio-3d', path: './angio/3d/', label: word('3D koroner anatomi', '3D coronary anatomy') },
      { id: 'angio-virtual', path: './angio/virtual/', label: word('Sanal koroner', 'Virtual coronary') },
      { id: 'angio-quick', path: './angio/quick/', label: word('Hızlı anjiyo', 'Quick angio') },
      { id: 'angio-transseptal', page: 'angio-3d', path: './angio/3d/', mode: 'transseptal', label: word('Transseptal geçiş ve septostomi', 'Transseptal access and septostomy'), badge: word('TRANSSEPTAL GEÇİŞ', 'TRANSSEPTAL ACCESS') },
      { id: 'angio-transseptal-simulator', page: 'angio-3d', path: './angio/3d/', mode: 'transseptal', query: 'panel=simulator', label: word('Transseptal simülatör', 'Transseptal simulator'), badge: word('TRANSSEPTAL SİMÜLATÖR', 'TRANSSEPTAL SIMULATOR') },
      { id: 'angio-physiology', path: './angio/physiology/', label: word('Koroner fizyoloji', 'Coronary physiology') },
      { id: 'angio-ivus', path: './angio/ivus/', label: word('Koroner IVUS', 'Coronary IVUS') },
      { id: 'angio-bifurcation', path: './angio/bifurcation/', label: word('Bifurkasyon PCI', 'Bifurcation PCI') },
      { id: 'angio-plaque', path: './angio/plaque/', label: word('Scoring ve Cutting balon', 'Scoring & Cutting balloons') },
      { id: 'angio-sentinel', path: './angio/sentinel/', label: word('Sentinel koruma', 'Sentinel protection') },
      { id: 'angio-tavi', path: './angio/tavi/', label: word('Kapaklar ve TAVI', 'Valves and TAVI') },
      { id: 'angio-closure', path: './angio/closure/', label: word('Vasküler kapama', 'Vascular closure') },
      { id: 'angio-carotid', path: './angio/carotid/', label: word('Karotis', 'Carotid') },
      { id: 'angio-peripheral', path: './angio/peripheral/', label: word('Periferik', 'Peripheral') }
    ]
  },
  { id: 'ecg', path: './ecg/', label: word('EKG', 'ECG') },
  {
    id: 'eps', path: './eps/', label: word('EPS', 'EPS'),
    title: word('EPS laboratuvarı: canlı kayıt, vakalar, haritalama, lokalizasyon ve 3D EP anatomisi', 'EPS laboratory: live recording, cases, mapping, localization and 3D EP anatomy'),
    // The 3D EP anatomy lessons open from the laboratory's section menu (src/eps/ep-section-nav.js).
    aliases: ['ep-anatomy']
  },
  {
    id: 'cied', path: './cied/', label: word('CIED', 'CIED'),
    title: word('Kardiyak implante edilebilir elektronik cihazlar: kalp pili, CSP / LBBAP implantasyonu ve 3D elektrot anatomisi', 'Cardiac implantable electronic devices: pacemakers, CSP / LBBAP implantation and 3D lead anatomy'),
    // The 3D device lessons open from the page's section menu (src/cied/cied-nav.js).
    aliases: ['cied-anatomy']
  },
  { id: 'pharmacology', path: './pharmacology/', label: word('Farmakoloji', 'Pharmacology') }
]);

/** Badge text of each page. */
export const SITE_BADGES = Object.freeze({
  anatomy: word('ANATOMİ STÜDYOSU', 'ANATOMY STUDIO'),
  pathophysiology: word('KARDİYOVASKÜLER PATOFİZYOLOJİ', 'CARDIOVASCULAR PATHOPHYSIOLOGY'),
  exam: word('FİZİK MUAYENE', 'PHYSICAL EXAMINATION'),
  hemo: word('KATETERİZASYON VE HEMODİNAMİ', 'CATHETERIZATION & HEMODYNAMICS'),
  'hemo-pvloop': word('PV LOOP VE MCS HEMODİNAMİ', 'PV LOOP & MCS HEMODYNAMICS'),
  echo: word('EKOKARDİYOGRAFİ', 'ECHOCARDIOGRAPHY'),
  'cardiac-mr': word('KARDİYAK MR', 'CARDIAC MR'),
  ct: word('KARDİYAK BT', 'CARDIAC CT'),
  angio: word('KORONER ANJİYOGRAFİ', 'CORONARY ANGIOGRAPHY'),
  'angio-3d': word('KORONER ANJİYOGRAFİ', 'CORONARY ANGIOGRAPHY'),
  'angio-virtual': word('SANAL KORONER', 'VIRTUAL CORONARY'),
  'angio-quick': word('HIZLI ANJİYO', 'QUICK ANGIO'),
  'angio-physiology': word('KORONER FİZYOLOJİ', 'CORONARY PHYSIOLOGY'),
  'angio-ivus': word('KORONER IVUS', 'CORONARY IVUS'),
  'angio-bifurcation': word('BIFURKASYON PCI', 'BIFURCATION PCI'),
  'angio-plaque': word('SCORING & CUTTING BALON', 'SCORING & CUTTING BALLOONS'),
  'angio-sentinel': word('SENTINEL KORUMA', 'SENTINEL PROTECTION'),
  'angio-tavi': word('KAPAKLAR VE TAVI', 'VALVES & TAVI'),
  'angio-closure': word('VASKÜLER KAPAMA', 'VASCULAR CLOSURE'),
  'angio-carotid': word('KAROTİS ANJİYOGRAFİ', 'CAROTID ANGIOGRAPHY'),
  'angio-peripheral': word('PERİFERİK ANJİYOGRAFİ', 'PERIPHERAL ANGIOGRAPHY'),
  ecg: word('EKG FİZYOLOJİSİ', 'ECG PHYSIOLOGY'),
  eps: word('ELEKTROFİZYOLOJİ', 'ELECTROPHYSIOLOGY'),
  'ep-anatomy': word('ELEKTROFİZYOLOJİ', 'ELECTROPHYSIOLOGY'),
  cied: word('KARDİYAK İMPLANTE EDİLEBİLİR ELEKTRONİK CİHAZLAR', 'CARDIAC IMPLANTABLE ELECTRONIC DEVICES'),
  'cied-anatomy': word('KARDİYAK İMPLANTE EDİLEBİLİR ELEKTRONİK CİHAZLAR', 'CARDIAC IMPLANTABLE ELECTRONIC DEVICES'),
  pharmacology: word('KARDİYOVASKÜLER FARMAKOLOJİ', 'CARDIOVASCULAR PHARMACOLOGY')
});
