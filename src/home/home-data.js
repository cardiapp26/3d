// Cardia welcome page content: module cards grouped by domain, principles and questions.
// Plain data (no DOM) so Node tests can check links, thumbnails and wording.

const w = (tr, en) => Object.freeze({ tr, en });

/** Card tones (CSS classes in home.css). */
export const TONES = Object.freeze(['sand', 'moss', 'slate', 'rose', 'amber']);

/** Domains in display order; each card names its domain. */
export const DOMAINS = Object.freeze([
  { id: 'anatomy', tone: 'sand', label: w('Anatomi ve muayene', 'Anatomy and examination') },
  { id: 'cath', tone: 'moss', label: w('Kateter laboratuvarı ve hemodinami', 'Cath lab and hemodynamics') },
  { id: 'imaging', tone: 'slate', label: w('Görüntüleme ve damar içi', 'Imaging and intravascular') },
  { id: 'rhythm', tone: 'rose', label: w('Ritim ve elektrofizyoloji', 'Rhythm and electrophysiology') },
  { id: 'drugs', tone: 'amber', label: w('Farmakoloji', 'Pharmacology') }
]);

/**
 * Module cards. `path` is root-relative (the welcome page is the site root); `thumb` is the
 * file name in src/home/thumbs; `badge` is optional ('new' or '3d').
 */
export const HOME_MODULES = Object.freeze([
  {
    id: 'anatomy', domain: 'anatomy', path: './#/mode/anatomy', thumb: 'anatomy', badge: '3d',
    kicker: w('3B kalp atlası', '3D heart atlas'),
    name: w('3B Anatomi', '3D Anatomy'),
    points: [w('Odacıklar, kapaklar, koroner ağaç', 'Chambers, valves, coronary tree'), w('Kalp atımı, akım ve Wiggers', 'Heartbeat, flow and Wiggers'), w('Septal defektler ve kesitler', 'Septal defects and sections')]
  },
  {
    id: 'pathophysiology', domain: 'anatomy', path: './pathophysiology/', thumb: 'pathophysiology-cover', badge: 'new',
    kicker: w('Etkileşimli fizyopatoloji', 'Interactive pathophysiology'),
    name: w('Patofizyoloji', 'Pathophysiology'),
    points: [w('Basınç-hacim (PV) döngüsü ve Frank-Starling', 'Pressure-volume (PV) loops and Frank-Starling'), w('Aterogenez, plak biyolojisi ve Laplace gerimi', 'Atherogenesis, plaque biology and Laplace stress'), w('Forrester hemodinamisi ve aritmik iyon akımları', 'Forrester hemodynamics and arrhythmogenic ion currents')]
  },
  {
    id: 'exam', domain: 'anatomy', path: './exam/', thumb: 'exam', badge: '3d',
    kicker: w('Yatak başı muayene', 'Bedside examination'),
    name: w('Fizik Muayene', 'Physical Exam'),
    points: [w('Oskültasyon odakları ve üfürümler', 'Auscultation points and murmurs'), w('JVP, nabızlar ve manevralar', 'JVP, pulses and maneuvers')]
  },
  {
    id: 'hemo', domain: 'cath', path: './hemo/', thumb: 'hemo', badge: '3d',
    kicker: w('Sağ ve sol kalp kateterizasyonu', 'Right and left heart catheterization'),
    name: w('Hemodinami', 'Hemodynamics'),
    points: [w('Basınç eğrileri ve oksimetri', 'Pressure waveforms and oximetry'), w('Fick, Gorlin ve direnç hesaplayıcıları', 'Fick, Gorlin and resistance calculators')]
  },
  {
    id: 'hemo-pvloop', domain: 'cath', path: './hemo/pvloop/', thumb: 'hemo-pvloop', badge: 'new',
    kicker: w('Kapalı devre PV döngüsü ve MCS', 'Closed-loop PV loop and MCS'),
    name: w('PV Loop & MCS Simülatörü', 'PV Loop & MCS Simulator'),
    points: [w('18 hastalık, 15 ilaç ve 5 MCS cihazı (IABP, Impella, VA-ECMO, ECPELLA)', '18 diseases, 15 drugs and 5 MCS devices (IABP, Impella, VA-ECMO, ECPELLA)'), w('Canlı hayalet döngü karşılaştırması, ESPVR/EDPVR/Ea ve PVA enerjisi', 'Live ghost loop comparison, ESPVR/EDPVR/Ea and PVA energetics'), w('Eşzamanlı Wiggers şeridi ve etkileşimli klinik vinyet soruları', 'Synchronized Wiggers trace and interactive clinical vignette quiz')]
  },
  {
    id: 'angio', domain: 'cath', path: './angio/', thumb: 'angio',
    kicker: w('Koroner anjiyografi', 'Coronary angiography'),
    name: w('Koroner Anjiyografi', 'Coronary Angiography'),
    points: [w('LAO/RAO, kraniyal ve kaudal projeksiyonlar', 'LAO/RAO, cranial and caudal projections'), w('Kontrast enjeksiyonu ve skopi', 'Contrast injection and fluoroscopy'), w('Gizli lezyon vakaları ve kontrastlı sine görünümü', 'Hidden-lesion cases and the cine view with contrast')]
  },
  {
    id: 'angio-quick', domain: 'cath', path: './angio/quick/', thumb: 'angio-quick', badge: 'new',
    kicker: w('İki projeksiyonda lezyonu bul', 'Find the lesion in two views'),
    name: w('Hızlı Anjiyo', 'Quick Angio'),
    points: [w('10 turluk oturum, üç seviye ve günün oturumu', 'Ten-round sessions, three levels and a daily session'), w('Segment ve darlık derecesini seç, anında geri bildirim', 'Pick the segment and stenosis grade, instant feedback'), w('Hangi projeksiyon neden daha iyi gösterir', 'Which projection shows it better, and why')]
  },
  {
    id: 'angio-3d', domain: 'cath', path: './angio/3d/', thumb: 'angio-3d', badge: '3d',
    kicker: w('Koroner ağaç', 'Coronary tree'),
    name: w('3B Koroner Anatomi', '3D Coronary Anatomy'),
    points: [w('Segmentler ve dominans', 'Segments and dominance'), w('Projeksiyonla örtüşme ve kısalma', 'Overlap and foreshortening by projection')]
  },
  {
    id: 'angio-virtual', domain: 'cath', path: './angio/virtual/', thumb: 'angio-virtual', badge: 'new',
    kicker: w('Prosedürel koroner anatomi', 'Procedural coronary anatomy'),
    name: w('Sanal Koroner', 'Virtual Coronary'),
    points: [w('3B koroner ağaç ve aynı açıda sine yan yana', '3D coronary tree beside the cine at the same angles'), w('Her seyirde dominans, sol ana koroner ve dallar değişir', 'Each course changes dominance, the left main and the branches'), w('Lezyon yerleştir; kısalma ve üst üste binmeyi oku', 'Place lesions and read foreshortening and overlap')]
  },
  {
    id: 'angio-physiology', domain: 'cath', path: './angio/physiology/', thumb: 'angio-physiology', badge: 'new',
    kicker: w('Basınç teli laboratuvarı', 'Pressure-wire lab'),
    name: w('Koroner Fizyoloji', 'Coronary Physiology'),
    points: [w('FFR, iFR ve geri çekme (PPG)', 'FFR, iFR and pullback (PPG)'), w('Termodilüsyon: CFR, IMR, Rμ', 'Thermodilution: CFR, IMR, Rμ'), w('Anjiyografik sensör görünümü', 'Angiographic sensor view')]
  },
  {
    id: 'angio-bifurcation', domain: 'cath', path: './angio/bifurcation/', thumb: 'angio-bifurcation', badge: 'new',
    kicker: w('3B koroner bifurkasyon PCI', '3D coronary bifurcation PCI'),
    name: w('Bifurkasyon Stentleme', 'Bifurcation Stenting'),
    points: [w('Provisional, DK crush, Mini-crush, Culotte ve TAP', 'Provisional, DK crush, Mini-crush, Culotte and TAP'), w('Stent içi End View ve lümen içi uçuş kamerası', 'Inside-stent End View and intraluminal fly-through'), w('Stent Boost ve yan yana katman karşılaştırması', 'Stent Boost and side-by-side layer comparison')]
  },
  {
    id: 'angio-plaque', domain: 'cath', path: './angio/plaque/', thumb: 'angio-plaque', badge: 'new',
    kicker: w('3B kalsifik plak modifikasyonu', '3D calcified plaque modification'),
    name: w('Scoring & Cutting Balon', 'Scoring & Cutting Balloons'),
    points: [w('Cutting mikro-bıçak, Helikal AngioSculpt, NC Scoring ve Standart NC', 'Cutting micro-blades, Helical AngioSculpt, NC Scoring and Plain NC'), w('3B lümen içi görünüm, uçuş kamerası ve stres-kırık haritası', '3D inside-lumen End View, fly-through and stress-fracture map'), w('Canlı OCT kesit, floroskopi dog-boning ve yan yana karşılaştırma', 'Live OCT cross-section, fluoroscopy dog-boning and side-by-side compare')]
  },
  {
    id: 'angio-sentinel', domain: 'cath', path: './angio/sentinel/', thumb: 'angio-sentinel', badge: 'new',
    kicker: w('Serebral emboli koruması', 'Cerebral embolic protection'),
    name: w('Sentinel Koruma', 'Sentinel Protection'),
    points: [w('Tip I-III ve Bovin arkta çift filtre yerleştirme', 'Dual filter deployment in Type I-III and Bovine arches'), w('Senkronize 3B elcik (Slider 1, Knob 2, Slider 3)', 'Synchronized 3D handle (Slider 1, Knob 2, Slider 3)'), w('TAVI debris yakalanması ve steril masa incelemesi', 'TAVI debris capture and back-table filter inspection')]
  },
  {
    id: 'angio-tavi', domain: 'cath', path: './angio/tavi/', thumb: 'angio-tavi', badge: 'new',
    kicker: w('Yapısal kalp ve 4 kapak', 'Structural heart and 4 valves'),
    name: w('Kapaklar ve TAVI', 'Valves and TAVI'),
    points: [w('BEV ve SEV protez, 3-Kasp Koplanar ve Kasp Örtüşme S-eğrisi', 'BEV and SEV valves, 3-Cusp Coplanar and Cusp-Overlap S-curve'), w('Membranöz septum, His/LBB ileti ve koroner risk hesabı', 'Membranous septum, His/LBB conduction and coronary risk'), w('Protez içi kamera, 4 kapak ve aortik-mitral perde', 'Inside-prosthesis camera, 4 valves and aortic-mitral curtain')]
  },
  {
    id: 'angio-closure', domain: 'cath', path: './angio/closure/', thumb: 'angio-closure', badge: 'new',
    kicker: w('Femoral erişim ve hemostaz', 'Femoral access and hemostasis'),
    name: w('Vasküler Kapama', 'Vascular Closure'),
    points: [w('ProGlide, TAVI Pre-close, Angio-Seal, MANTA ve Figure-of-8', 'ProGlide, TAVI Pre-close, Angio-Seal, MANTA and Figure-of-8'), w('Senkronize 3B kasık içi, damar içi kamera ve elcik kontrolü', 'Synchronized 3D groin, inside-artery camera and handpiece'), w('17 etkileşimli hata senaryosu ve kurtarma rehberi', '17 interactive complication scenarios and bailout guide')]
  },
  {
    id: 'angio-carotid', domain: 'cath', path: './angio/carotid/', thumb: 'angio-carotid',
    kicker: w('Ark, boyun ve Willis', 'Arch, neck and Willis'),
    name: w('Karotis Anjiyografi', 'Carotid Angiography'),
    points: [w('Ark tipleri ve İKA segmentleri', 'Arch types and ICA segments'), w('DSA ve darlık ölçümü', 'DSA and stenosis grading')]
  },
  {
    id: 'angio-peripheral', domain: 'cath', path: './angio/peripheral/', thumb: 'angio-peripheral',
    kicker: w('Alt ve üst ekstremite', 'Lower and upper limb'),
    name: w('Periferik Anjiyografi', 'Peripheral Angiography'),
    points: [w('Aortoiliyak, femoropopliteal, diz altı', 'Aortoiliac, femoropopliteal, below the knee'), w('Viseral arterler ve yol haritası', 'Visceral arteries and roadmap')]
  },
  {
    id: 'echo', domain: 'imaging', path: './echo/', thumb: 'echo',
    kicker: w('TTE, TEE ve ICE', 'TTE, TEE and ICE'),
    name: w('Ekokardiyografi', 'Echocardiography'),
    points: [w('Standart pencereler ve kesitler', 'Standard windows and views'), w('Prob açısı ile canlı görüntü', 'Live image from the probe angle')]
  },
  {
    id: 'cardiac-mr', domain: 'imaging', path: './cardiac-mr/', thumb: 'cardiac-mr', badge: 'new',
    kicker: w('Kardiyovasküler manyetik rezonans', 'Cardiovascular magnetic resonance'),
    name: w('Kardiyak MR', 'Cardiac MR'),
    points: [w('Gerçek hasta sinema MR\'ı: 5 ACDC vakası, EF ve kütle', 'Real patient cine MR: 5 ACDC cases, EF and mass'), w('Düzlem planlama, LGE, haritalama, akım ve perfüzyon', 'Plane planning, LGE, mapping, flow and perfusion')]
  },
  {
    id: 'ct', domain: 'imaging', path: './ct/', thumb: 'ct', badge: 'new',
    kicker: w('Koroner BTA, CAD-RADS 2.0 ve TAVI', 'Coronary CTA, CAD-RADS 2.0 and TAVI'),
    name: w('Kardiyak BT', 'Cardiac CT'),
    points: [w('Aksiyel MPR, CPR ve CT-FFR', 'Axial MPR, CPR and CT-FFR'), w('CAD-RADS 2.0, Agatston CAC ve yüksek riskli plak', 'CAD-RADS 2.0, Agatston CAC and high-risk plaque'), w('TAVI anülüs planimetrisi ve koplanar S-eğrisi', 'TAVI annulus planimetry and coplanar S-curve')]
  },
  {
    id: 'angio-ivus', domain: 'imaging', path: './angio/ivus/', thumb: 'angio-ivus', badge: 'new',
    kicker: w('İntravasküler ultrason', 'Intravascular ultrasound'),
    name: w('Koroner IVUS', 'Coronary IVUS'),
    points: [w('3B damar ve stent modeli', '3D vessel and stent model'), w('Küçük stent, POT ve apozisyon', 'Undersized stent, POT and apposition'), w('Segment bazlı normal MLA', 'Normal MLA by segment')]
  },
  {
    id: 'ecg', domain: 'rhythm', path: './ecg/', thumb: 'ecg',
    kicker: w('On iki derivasyon', 'Twelve leads'),
    name: w('EKG', 'ECG'),
    points: [w('Vektörden derivasyona', 'From vector to lead'), w('Ritim ve iletim bozuklukları', 'Rhythm and conduction disorders')]
  },
  {
    id: 'eps', domain: 'rhythm', path: './eps/', thumb: 'eps',
    kicker: w('Elektrofizyoloji laboratuvarı', 'Electrophysiology lab'),
    name: w('EPS Laboratuvarı', 'EPS Laboratory'),
    points: [w('Canlı intrakardiyak kayıt', 'Live intracardiac recording'), w('Programlı uyarı ve manevralar', 'Programmed stimulation and maneuvers'), w('Haritalama, ablasyon ve lokalizasyon', 'Mapping, ablation and localization')]
  },
  {
    id: 'ep-anatomy', domain: 'rhythm', path: './eps/anatomy/', thumb: 'ep-anatomy', badge: '3d',
    kicker: w('Girişimsel EP anatomisi', 'Interventional EP anatomy'),
    name: w('3B EP Anatomisi', '3D EP Anatomy'),
    points: [w('Koch üçgeni ve ablasyon anatomisi', 'Koch triangle and ablation anatomy'), w('CTI, yavaş yol ve PVI ablasyon hatları', 'CTI, slow pathway and PVI ablation lines')]
  },
  {
    id: 'cied', domain: 'rhythm', path: './cied/', thumb: 'cied', badge: 'new',
    kicker: w('Kardiyak implante edilebilir elektronik cihazlar', 'Cardiac implantable electronic devices'),
    name: w('CIED: Kalp Pili ve Cihazlar', 'CIED: Pacemakers and Devices'),
    points: [w('CSP / LBBAP implantasyon konsolu', 'CSP / LBBAP implant console'), w('Cihaz kontrol konsolu: eşik, algılama, pil ve 10 gizli vaka', 'Device follow-up console: threshold, sensing, battery and 10 hidden cases'), w('Geçici pacemaker simülatörü, 3B elektrotlar ve pacing EKG’si', 'Temporary pacemaker simulator, 3D leads and paced ECG')]
  },
  {
    id: 'pharmacology', domain: 'drugs', path: './pharmacology/', thumb: 'pharmacology',
    kicker: w('Kardiyovasküler ilaçlar', 'Cardiovascular drugs'),
    name: w('Farmakoloji', 'Pharmacology'),
    points: [w('Hedef haritası ve aksiyon potansiyeli', 'Target map and action potential'), w('Sınıf karşılaştırma ve etkileşimler', 'Class comparison and interactions')]
  }
]);

/**
 * Other apps on the DRTR platform (the user's own sites), shown above the footer. `thumb` is
 * the file name in src/home/apps (a 640x400 screenshot of the site). `name` is the app's own
 * name: a string, or bilingual when the site carries both.
 */
export const DRTR_APPS = Object.freeze([
  { id: 'drtr', url: 'https://drtr.uk/', thumb: 'drtr', name: 'DrTR Tools',
    description: w('Klinik, akademik ve verimlilik araçlarını bir araya getiren ana sayfa', 'Home page that brings the clinical, academic and productivity tools together') },
  { id: 'ustat', url: 'https://ustat.drtr.uk/', thumb: 'ustat', name: 'uSTAT',
    description: w('Tarayıcıda ücretsiz istatistik analizi; klinik araştırma için SPSS alternatifi', 'Free statistical analysis in the browser; an SPSS alternative for clinical research') },
  { id: 'pdf', url: 'https://pdf.drtr.uk/', thumb: 'pdf', name: 'PDF Annotator',
    description: w('Tarayıcıda PDF düzenleme: not, çizim, vurgulama, imza ve sayfa düzeni', 'PDF editing in the browser: notes, drawing, highlights, signatures and pages') },
  { id: 'flow', url: 'https://flow.drtr.uk/', thumb: 'flow', name: 'AcademicFlow',
    description: w('PRISMA ve CONSORT akış şemaları, dergi boyutunda grafiksel özetler', 'PRISMA and CONSORT flowcharts and journal-sized graphical abstracts') },
  { id: 'arted', url: 'https://arted.drtr.uk/', thumb: 'arted', name: 'ARTED',
    description: w('Akademik makale editörü; düz metin atıfları EndNote alan kodlarına çevirir', 'Academic article editor; turns plain citations into EndNote field codes') },
  { id: 'not', url: 'https://not.drtr.uk/', thumb: 'not', name: 'Not',
    description: w('Tarayıcıda not ve metin düzenleyici; isteğe bağlı Google Drive senkronu', 'Note and text editor in the browser with optional Google Drive sync') },
  { id: 'cardi', url: 'https://cardi.drtr.uk/', thumb: 'cardi', name: 'Cardi',
    description: w('Kişisel kardiyoloji öğrenme ve not arşivi', 'Personal cardiology learning and note archive') },
  { id: 'neodw', url: 'https://neodw.drtr.uk/', thumb: 'neodw', name: 'NeoDW',
    description: w('Tarayıcıda DICOM iş istasyonu: aç, ölç, paylaş; görüntüler cihazda kalır', 'DICOM workstation in the browser: open, measure, share; images stay local') },
  { id: 'ecgcal', url: 'https://ecgcal.drtr.uk/', thumb: 'ecgcal', name: 'ECG Digital Caliper',
    description: w('Taranmış ya da fotoğraflanmış EKG üzerinde dijital kaliperle ölçüm', 'Digital caliper measurements on a scanned or photographed ECG') },
  { id: 'nobet', url: 'https://nobet.drtr.uk/', thumb: 'nobet', name: w('Nöbet Çizelgesi', 'Duty Schedule'),
    description: w('Personel, çalışma yeri ve vardiya kurallarından nöbet çizelgesi hazırlar', 'Builds duty rosters from staff, work sites and shift rules') },
  { id: 'read', url: 'https://read.drtr.uk/', thumb: 'read', name: 'Vocab',
    description: w('WebRead eklentisi için kişisel İngilizce kelime ve cümle defteri', 'Personal English word and sentence notebook for the WebRead extension') },
  { id: 'recap', url: 'https://recap.drtr.uk/', thumb: 'recap', name: 'Recap Studio',
    description: w('Kamera, mikrofon ve ekran kaydı; tarayıcıda video kırpma', 'Camera, microphone and screen recording with video trimming in the browser') },
  { id: 'img', url: 'https://img.drtr.uk/', thumb: 'img', name: 'Frameflow',
    description: w('Tarayıcıda görsel düzenleyici: işaretleme, kırpma, OCR ve arka plan silme', 'Image editor in the browser: annotate, crop, OCR and background removal') },
  { id: 'arc', url: 'https://arc.drtr.uk/', thumb: 'arc', name: w('Çalışma Verisi Kayıt Sistemi', 'Study Data Registry'),
    description: w('Araştırma hasta kayıtları cihazda saklanır, Google Drive ile senkronlanır', 'Research case records kept on the device and synced with Google Drive') }
]);

export const BADGES = Object.freeze({ new: w('Yeni', 'New'), '3d': w('3B', '3D') });

export const HOME_TEXT = Object.freeze({
  title: w('Cardia · Etkileşimli kardiyoloji stüdyosu', 'Cardia · Interactive cardiology studio'),
  navModules: w('Modüller', 'Modules'),
  navHow: w('Nasıl çalışır', 'How it works'),
  navFaq: w('Sorular', 'Questions'),
  navDrtr: w('DRTR', 'DRTR'),
  navAbout: w('Hakkında', 'About'),
  navAboutTitle: w('Hakkında ve sorumluluk reddi', 'About and disclaimer'),
  navOpen: w('3B Anatomi\'yi aç', 'Open 3D Anatomy'),
  heroTitle: w('İnteraktif kardiyak\nöğrenme platformu', 'Interactive cardiac\nlearning platform'),
  heroLead: w(
    'Anatomiden kateter laboratuvarına, kardiyak MR\'dan elektrofizyolojiye ve farmakolojiye etkileşimli modüller. Hepsi tarayıcıda çalışır; projeksiyonları, basınçları, kesitleri ve kayıtları keşfedin.',
    'Interactive modules from anatomy to the cath lab, from cardiac MR to electrophysiology and pharmacology. Everything runs in the browser; explore projections, pressures, sections and recordings.'
  ),
  heroCta: w('3B anatomiyle başla', 'Start with 3D anatomy'),
  heroAll: w('Tüm modüller', 'All modules'),
  heroNote: w('Ücretsiz · Kurulum ve hesap yok · Türkçe / English', 'Free · No install or account · Türkçe / English'),
  modulesTitle: w('Tüm modüller', 'All modules'),
  open: w('Aç', 'Open'),
  howTitle: w('Bir parametreyi değiştir,\ngerisi onu izlesin.', 'Change one parameter,\nthe rest follows.'),
  principles: [
    { title: w('Resim değil, model', 'Models, not pictures'), text: w('EKG, basınç eğrileri, IVUS kesitleri ve elektrogramlar çalışan modellerden üretilir. Darlığı, basıncı ya da stent çapını değiştirdiğinizde ölçümler buna göre yanıt verir.', 'ECGs, pressure curves, IVUS frames and electrograms come from running models. Change a stenosis, a pressure or a stent diameter and the measurements answer.') },
    { title: w('Tek anatomi, her modülde', 'One anatomy in every module'), text: w('3B kalp atlası; anjiyografi, eko, EP anatomisi ve muayene modüllerinde aynı yapılarla kullanılır. Projeksiyon, örtüşme ve kısalma gerçek odadaki gibi davranır.', 'The 3D heart atlas is shared by angiography, echo, EP anatomy and examination. Projections, overlap and foreshortening behave like the room.') },
    { title: w('Kılavuza dayalı, açıklamalı', 'Guideline based, explained'), text: w('Eşikler ve hesaplar kaynağıyla birlikte gösterilir (ESC, ACC/AHA, EAPCI, ASE). Vakalar ve kısa notlar, sonucun neden öyle çıktığını anlatır.', 'Cut-offs and calculators show their source (ESC, ACC/AHA, EAPCI, ASE). Cases and short notes explain why the result came out that way.') }
  ],
  faqTitle: w('Sorular', 'Questions'),
  faq: [
    { q: w('Cardia ücretli mi?', 'Is Cardia paid?'), a: w('Hayır. Tüm modüller ücretsizdir ve hesap gerektirmez.', 'No. Every module is free and needs no account.') },
    { q: w('Hasta bakımında kullanılabilir mi?', 'Can it be used for patient care?'), a: w('Hayır. Cardia bir eğitim aracıdır, tıbbi cihaz değildir. Doz, eşik ve hesaplar güncel kılavuzlar ve kurum protokolleriyle doğrulanmalıdır.', 'No. Cardia is an education tool, not a medical device. Doses, cut-offs and calculators must be checked against current guidelines and local protocols.') },
    { q: w('Kimler için?', 'Who is it for?'), a: w('Tıp öğrencileri, asistan ve yan dal hekimleri, kateter ve EP laboratuvarı ekipleri ve onlara eğitim verenler.', 'Medical students, residents and fellows, cath and EP lab teams, and the people who teach them.') },
    { q: w('Telefonda çalışır mı?', 'Does it work on a phone?'), a: w('Evet; tüm sayfalar telefona uyum sağlar. 3B modüller ve laboratuvar konsolları geniş ekranda daha rahat kullanılır.', 'Yes; every page adapts to phones. The 3D modules and lab consoles are easier on a larger screen.') },
    { q: w('Verilerim nereye gidiyor?', 'Where does my data go?'), a: w('Dil tercihi, son açılan ders ve kişisel notlar yalnız tarayıcınızda saklanır. Hesap ya da reklam yoktur.', 'Language, the last lesson and personal notes stay in your browser. There is no account and no advertising.') },
    { q: w('Çevrimdışı kullanılabilir mi?', 'Does it work offline?'), a: w('Açtığınız sayfalar önbelleğe alınır; bağlantı kesildiğinde de yeniden açılabilir.', 'Pages you open are cached and reopen when the connection drops.') }
  ],
  drtrTitle: w('DRTR platformundaki diğer uygulamalar', 'Other apps on the DRTR platform'),
  drtrLead: w('Aynı geliştiriciden, tarayıcıda çalışan ücretsiz klinik, akademik ve verimlilik araçları.', 'Free clinical, academic and productivity tools from the same developer, all running in the browser.'),
  drtrNewTab: w('yeni sekmede açılır', 'opens in a new tab'),
  disclaimer: w('Şematik eğitim simülatörüdür; gerçek hasta kaydı veya tıbbi cihaz değildir. Klinik karar amacıyla kullanılamaz.', 'Schematic education simulator; not patient data or a medical device. Not for clinical decisions.'),
  about: Object.freeze({
    title: w('Hakkında ve sorumluluk reddi', 'About and disclaimer'),
    close: w('Kapat ×', 'Close ×'),
    disclaimerTitle: w('Sorumluluk reddi', 'Disclaimer'),
    disclaimer: w(
      'Bilgilendirme ve eğitim amaçlıdır. Kayıtlar, eğriler ve sayısal değerler öğretim için tasarlanmış sentetik verilerdir; tanı veya tedavi kararında kullanılmaz. Klinik bilgi için uzman hekime ve doğrulanmış kaynaklara başvurun.',
      'For information and teaching only. Recordings, curves and values are synthetic teaching data designed for learning; do not use them for diagnosis or treatment decisions. For clinical information, consult a specialist and verified sources.'
    ),
    madeBy: w('Yapım: Dr. Yusuf Hoşoğlu', 'Made by: Dr. Yusuf Hoşoğlu'),
    contactLead: w('İletişim:', 'Contact:'),
    email: 'adycovs@gmail.com',
    thanks: w(
      'Ekokardiyografi alanında duayen hocamız Prof. Dr. Cihan Örem\'e katkılarından dolayı teşekkür ederiz.',
      'We thank our esteemed professor in the field of echocardiography, Prof. Dr. Cihan Örem, for the contributions.'
    ),
    limitsTitle: w('Kaynaklar ve model sınırları', 'Sources and model limitations'),
    limits: w(
      'Metinler, eşikler ve hesaplar seçilmiş kılavuz ve ders kitaplarına dayanır (ESC, ACC/AHA, EAPCI, ASE, Guyton & Hall). 3B kalp ve damar örgüleri proje sahibinin özgün tasarımıdır; hücre çizimleri, atım ve fizyolojik eğriler şematiktir. Kaynak incelemesi, simülatörün klinik geçerliliğini doğrulamaz.',
      'Descriptions, cut-offs and calculators are grounded in selected guidelines and textbooks (ESC, ACC/AHA, EAPCI, ASE, Guyton & Hall). 3D heart and vascular meshes are an original design by the project owner; cell diagrams, beating and physiological curves are schematic. Source review does not validate the simulator for clinical use.'
    )
  })
});
