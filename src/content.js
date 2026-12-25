import { DEFECT_TYPES } from './septal-defects-data.js';
import { initialLanguage } from './entry-language.js';

const atlas = 'Kardiyak anatomi atlası';
const av = 'Ho et al., 2003, PDF pp. 3–4';
const koch2022 = 'Tretter et al., Europace 2022;24:455–463 (doi:10.1093/europace/euab285)';
const la = 'Ho et al., 2012, PDF pp. 2–3';
const rv = 'Anatomy for right ventricular lead implantation, PDF p. 2';

let currentLang = initialLanguage();

export function setContentLanguage(lang, options = {}) {
  currentLang = lang === 'en' ? 'en' : 'tr';
  if (typeof document !== 'undefined') document.documentElement.lang = currentLang;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem('cardia_lang', currentLang);
      if (options.explicit) localStorage.setItem('cardia_lang_explicit', '1');
    } catch (_) {}
  }
}

export function hasExplicitLanguageChoice() {
  try {
    return localStorage.getItem('cardia_lang_explicit') === '1';
  } catch {
    return false;
  }
}

export function getContentLanguage() {
  return currentLang;
}

export const rawStructures = {
  ...Object.fromEntries(DEFECT_TYPES.map(d => [d.id, {
    tr: { title: d.title.tr, description: d.location.tr, clinical: d.detail.tr },
    en: { title: d.title.en, description: d.location.en, clinical: d.detail.en },
    source: `${d.source.title}: ${d.source.url}`
  }])),
  ra: {
    tr: {
      title: 'Sağ atriyum • RA',
      description: 'Sistemik venöz kanı toplar. Düz venöz bileşeni terminal krestte (sulcus terminalis) pektinat kas bölgesiyle birleşir.',
      clinical: 'Koroner sinüs ostiyumu, triküspit septal anulusu ve Todaro tendonu Koch üçgenini sınırlar. Bunlar anatomik nirengi noktalarıdır, ileti dokusunun doğrudan gözle görünen sınırları değildir.'
    },
    en: {
      title: 'Right atrium • RA',
      description: 'Receives systemic venous blood. Its smooth venous component meets the pectinate muscle region at the terminal crest.',
      clinical: 'The coronary sinus ostium, tricuspid hinge and tendon of Todaro frame Koch’s triangle. These are landmarks, not visible outlines of conduction tissue.'
    },
    source: `${atlas}, PDF pp. 12–16; ${av}`
  },
  'crista-terminalis': {
    tr: {
      title: 'Krista terminalis (terminal krest)',
      description: 'Sağ atriyum iç yüzünde, düz duvarlı venöz sinüsü (arkada) pektinat kaslı bölgeden ve apendiksten (önde) ayıran kas sırtı. SVC ağzının önünde septum tarafında başlar, ağzın ön-lateralinden kıvrılır, lateral duvar boyunca iner ve IVC ağzının önünde Östaki sırtına doğru incelir. Dış yüzdeki karşılığı sulcus terminalistir; sinüs düğümü üst ucunda, bu olukta epikarda yakın yerleşir. Sırt, atlas RA ağının iç yüzüne ölçülen işaretlerden (SVC ağzı, lateral duvar, IVC ağzı) oturtulmuş şematik bir çizimdir; atlasta ayrı krista düğümü yoktur.',
      clinical: 'Fokal atriyal taşikardilerin en sık kaynağıdır (kristal taşikardi). Tipik atriyal flutterda krista boyunca ileti bloğu, halkanın arka sınırını oluşturur; CTI ablasyonu kristanın alt ucu ile triküspit anulusu arasındaki isthmusa yapılır. Sinüs düğümü modifikasyonunda ve uygunsuz sinüs taşikardisinde üst uç hedeflenir; frenik sinir lateral duvarda yakındır.'
    },
    en: {
      title: 'Crista terminalis (terminal crest)',
      description: 'The muscular ridge on the right atrial endocardium separating the smooth-walled venous sinus (posterior) from the pectinate region and the appendage (anterior). It starts in front of the superior caval orifice on the septal side, arches anterolaterally around it, descends along the lateral wall and tapers in front of the inferior caval orifice toward the Eustachian ridge. Its external counterpart is the sulcus terminalis; the sinus node lies near the epicardium in that groove at the upper end. The ridge is a schematic drawing fitted to the inner face of the atlas RA mesh from measured landmarks (SVC orifice, lateral wall, IVC orifice); the atlas has no separate crista node.',
      clinical: 'The commonest source of focal atrial tachycardia (cristal tachycardia). In typical atrial flutter, conduction block along the crista forms the posterior boundary of the circuit; CTI ablation targets the isthmus between the lower crista and the tricuspid annulus. The upper end is targeted in sinus node modification for inappropriate sinus tachycardia; the phrenic nerve runs close to the lateral wall.'
    },
    source: 'Ho and Sánchez-Quintana, Anatomical basis for the cardiac interventional electrophysiologist (PMC4668306); schematic ridge on the measured atlas RA'
  },
  'eustachian-valve': {
    tr: {
      title: 'Östaki kapağı (Eustachian valve) · şematik',
      description: 'İnferior vena kava ağzının ön kenarındaki hilal biçimli kıvrım. Krista terminalisin alt ucundan başlayıp kava ağzının önünden koroner sinüs ağzına doğru uzanır; orada Thebesian kapağıyla birleşir ve bu birleşimden Todaro tendonu devam eder. Fetal dönemde IVC kanını fossa ovalise yönlendirir; erişkinde boyutu çok değişkendir, ince bir sırttan geniş, perfore bir zara kadar uzanabilir.',
      clinical: 'Belirgin Östaki kapağı ve sırtı kavotriküspit istmus ablasyonunu zorlaştırabilir (subeustachian cep, kateter teması). Ekoda trombüs, vejetasyon veya kitle ile karışabilir; IVC yolundan ilerleyen kateter ve kılıfları takabilir. Atlasta ayrı düğüm yoktur: ölçülmüş IVC ve CS ağızları ile krista ucundan çizilmiş öğretim geometrisidir.'
    },
    en: {
      title: 'Eustachian valve · schematic',
      description: 'The crescentic fold on the anterior rim of the inferior caval orifice. It starts at the lower end of the crista terminalis and runs in front of the caval mouth toward the coronary sinus orifice, where it meets the Thebesian valve; the tendon of Todaro continues from this commissure. In the fetus it directs IVC blood toward the oval fossa; in adults its size varies widely, from a thin ridge to a broad, fenestrated membrane.',
      clinical: 'A prominent Eustachian valve and ridge can make cavotricuspid isthmus ablation difficult (sub-Eustachian pouch, catheter contact). On echo it can be mistaken for thrombus, vegetation or a mass; it can catch catheters and sheaths advanced from the IVC. The atlas has no separate node: teaching geometry drawn from the measured IVC and CS ostia and the end of the crista.'
    },
    source: 'Ho and Sánchez-Quintana, Anatomical basis for the cardiac interventional electrophysiologist (PMC4668306)'
  },
  'chiari-network': {
    tr: {
      title: 'Chiari ağı · şematik varyant',
      description: 'Östaki ve Thebesian kapakları bölgesinden krista terminalise ve sağ atriyum duvarına uzanan, ince liflerden oluşan pencereli ağ. Sağ sinüs venozus kapağının embriyonik kalıntısıdır; otopsilerde yaklaşık %2–3 oranında bildirilmiştir. Burada birkaç lif ile şematik çizilmiştir.',
      clinical: 'Çoğunlukla zararsızdır. Ekoda RA içinde hareketli, ipliksi yapı olarak görülür; trombüs, vejetasyon veya kopmuş kateter parçası ile karışabilir. PFO ve atriyal septal anevrizma ile birlikteliği, paradoks emboli tartışmasında anılır. Femoral yoldan ilerletilen kateter, tel ve kılıflar ağa takılabilir.'
    },
    en: {
      title: 'Chiari network · schematic variant',
      description: 'A fenestrated net of fine strands from the region of the Eustachian and Thebesian valves to the crista terminalis and the right atrial wall. It is an embryonic remnant of the right valve of the sinus venosus, reported in about 2–3% of autopsies. Drawn here as a few schematic strands.',
      clinical: 'Usually harmless. On echo it appears as a mobile, thread-like structure in the RA and can be mistaken for thrombus, vegetation or a retained catheter fragment. Its association with PFO and atrial septal aneurysm is cited in discussions of paradoxical embolism. Catheters, wires and sheaths advanced from the femoral route can become entangled.'
    },
    source: 'Ho and Sánchez-Quintana, Anatomical basis for the cardiac interventional electrophysiologist (PMC4668306)'
  },
  la: {
    tr: {
      title: 'Sol atriyum • LA',
      description: 'En posterior kardiyak odacıktır; pulmoner venlerden oksijenlenmiş kanı alır. Atriyal miyokardiyal kılıflar venlerin üzerine değişken biçimde uzanır. Sol atriyal apendiks anterolateral duvardan öne ve sola uzanır (halka işareti).',
      clinical: 'Pulmoner ven anatomisi değişkenlik gösterir. Posterior duvar, bu şematik modelde gösterilmeyen özofagus ile çok yakın komşuluktadır.'
    },
    en: {
      title: 'Left atrium • LA',
      description: 'The most posterior chamber receives pulmonary veins. Atrial muscle sleeves extend over the veins, with variable length and arrangement. The left atrial appendage projects anteriorly and to the left from the anterolateral wall (ring marker).',
      clinical: 'Pulmonary vein anatomy varies. The posterior wall lies near the esophagus, which is omitted from this schematic.'
    },
    source: `${la}; Ho et al., 2012, PDF p. 8`
  },
  'coumadin-ridge': {
    tr: {
      title: 'Coumadin ridge (sol lateral ridge)',
      description: 'Sol atriyum iç yüzünde, apendiks ağzı (önde) ile sol süperior ve inferior pulmoner ven ağızları (arkada) arasındaki kıvrım. Dış yüzde sol atriyal duvarın katlanmasına ve içinden geçen Marshall ligamanı/veni kalıntısına karşılık gelir. Ridge, atlas LA ağının iç yüzüne, apendiks boynu ile sol ven ağız kenarlarının ortasından geçecek biçimde oturtulmuş şematik bir çizimdir; atlasta ayrı ridge düğümü yoktur.',
      clinical: 'Adını ekokardiyografide trombüs sanılıp antikoagülan başlatılmasına yol açabilmesinden alır (Coumadin, varfarin). Pulmoner ven izolasyonunda sol WACA halkasının ön kenarı bu dar ridge üzerinden geçer; kateter stabilitesi zordur ve yeniden bağlantı (reconnection) sık görülür. LAA kapama cihazı seçiminde apendiks ağzının arka sınırını oluşturur.'
    },
    en: {
      title: 'Coumadin ridge (left lateral ridge)',
      description: 'The fold on the left atrial endocardium between the appendage orifice (anterior) and the left superior and inferior pulmonary vein ostia (posterior). Externally it corresponds to an infolding of the left atrial wall that carries the remnant of the ligament/vein of Marshall. The ridge is a schematic drawing fitted to the inner face of the atlas LA mesh, midway between the appendage neck and the left vein rims; the atlas has no separate ridge node.',
      clinical: 'Named because on echocardiography it can be mistaken for thrombus and prompt anticoagulation (Coumadin, warfarin). In pulmonary vein isolation the anterior edge of the left WACA ring runs over this narrow ridge; catheter stability is difficult and reconnection is common. It forms the posterior border of the appendage orifice when sizing an occluder.'
    },
    source: 'Ho et al., 2012 (left atrial anatomy); Cabrera et al., 2008 (left lateral ridge); schematic ridge on the measured atlas LA'
  },
  laa: {
    tr: {
      title: 'Sol atriyal apendiks ağzı • LAA',
      description: 'Sol atriyumun anterolateral duvarından öne ve sola uzanan, çok loblu, pektinat kaslı trabeküle çıkıntı. Boynu sol süperior pulmoner ven ağzının önünde yer alır; ikisini Coumadin ridge (sol lateral ridge) ayırır. Gövdesi pulmoner trunkusun solunda, sol AV olukta seyreden sirkumfleks arter ve büyük kardiyak venin üzerinde durur. Halka, atlas LA ağının ön lobunun ölçülen boynuna oturtulmuş şematik ağız işaretidir; atlasta ayrı apendiks düğümü yoktur.',
      clinical: 'Atriyal fibrilasyonda trombüsün en sık yeridir; perkütan LAA kapama cihazı ağız çapına (tipik 1,5–3 cm) ve derinliğe göre seçilir. Sol frenik sinir apendiks üzerinden geçer. Sol WACA halkasının ön kenarı Coumadin ridge üzerinde, LSPV ile apendiks arasındaki dar alanda çizilir; burada kateter stabilitesi zordur.'
    },
    en: {
      title: 'Left atrial appendage orifice • LAA',
      description: 'A multilobed, trabeculated (pectinate) pouch projecting anteriorly and to the left from the anterolateral LA wall. Its neck lies in front of the left superior pulmonary vein ostium, separated from it by the left lateral ridge (Coumadin ridge); the body sits to the left of the pulmonary trunk, over the circumflex artery and great cardiac vein in the left AV groove. The ring is a schematic orifice marker fitted to the measured neck of the atlas LA anterior lobe; the atlas has no separate appendage node.',
      clinical: 'The commonest site of thrombus in atrial fibrillation; percutaneous LAA occluders are sized to the orifice diameter (typically 1.5–3 cm) and depth. The left phrenic nerve courses over the appendage. The anterior edge of the left WACA ring runs on the ridge, in the narrow zone between the LSPV and the appendage, where catheter stability is difficult.'
    },
    source: 'Ho et al., 2012 (left atrial anatomy); schematic ring on the measured atlas lobe'
  },
  'ausc-aortic': {
    tr: { title: 'Aort odağı • Sağ 2. interkostal aralık', description: 'Sternumun sağ kenarında 2. interkostal aralık. Aort darlığının ejeksiyon üfürümü burada en iyi duyulur ve karotislere yayılır; A2 bu odakta belirgindir.', clinical: 'Şematik odak: ölçülen pulmoner kapak seviyesi ve sternal orta hattan türetilmiştir, yüzey anatomisi ölçümü değildir.' },
    en: { title: 'Aortic area • 2nd right intercostal space', description: 'Right sternal border, 2nd intercostal space. The ejection murmur of aortic stenosis is loudest here and radiates to the carotids; A2 is prominent.', clinical: 'Schematic area derived from the measured pulmonary valve level and the sternal midline, not a surface anatomy measurement.' },
    source: 'Physical examination teaching; schematic projection'
  },
  'ausc-pulmonic': {
    tr: { title: 'Pulmoner odak • Sol 2. interkostal aralık', description: 'Sternumun sol kenarında 2. interkostal aralık. Pulmoner darlık, akım üfürümleri ve S2 ayrılması (A2-P2) burada değerlendirilir; P2 en iyi burada duyulur.', clinical: 'S2 ayrılması inspiryumda genişler; sabit geniş ayrılma ASD, paradoks ayrılma sol dal bloğu veya ciddi aort darlığı düşündürür. Şematik odak.' },
    en: { title: 'Pulmonic area • 2nd left intercostal space', description: 'Left sternal border, 2nd intercostal space. Pulmonic stenosis, flow murmurs and S2 splitting (A2-P2) are assessed here; P2 is heard best.', clinical: 'S2 splitting widens on inspiration; fixed wide splitting suggests ASD, paradoxical splitting LBBB or severe aortic stenosis. Schematic area.' },
    source: 'Physical examination teaching; schematic projection'
  },
  'ausc-erb': {
    tr: { title: 'Erb noktası • Sol 3. interkostal aralık', description: 'Sol parasternal 3. interkostal aralık. Aort yetersizliğinin dekreşendo diyastolik üfürümü (hasta öne eğilmiş, ekspiryumda) ve HOKM üfürümü burada iyi duyulur.', clinical: 'HOKM üfürümü karotise az yayılır, Valsalva ve ayağa kalkmakla artar; aort darlığı üfürümü ise karotise yayılır ve bu manevralarla azalır. Şematik odak.' },
    en: { title: "Erb's point • 3rd left intercostal space", description: 'Left parasternal 3rd intercostal space. The decrescendo diastolic murmur of aortic regurgitation (sitting forward, held expiration) and the HOCM murmur are well heard here.', clinical: 'The HOCM murmur radiates little to the carotids and becomes louder with Valsalva and standing; the aortic stenosis murmur radiates to the carotids and becomes softer with them. Schematic area.' },
    source: 'Physical examination teaching; schematic projection'
  },
  'ausc-tricuspid': {
    tr: { title: 'Triküspit odağı • Sol alt sternal kenar', description: 'Sol alt sternal kenar, 4.-5. interkostal aralık. Triküspit yetersizliği ve VSD üfürümleri burada duyulur; sağ kalp kaynaklı üfürümler inspiryumda artar (Carvallo).', clinical: 'Lembo 1988: inspiryumda artış, sağ kalp üfürümlerini diğerlerinden %100 duyarlılık ve %88 özgüllükle ayırdı. Şematik odak: ölçülen triküspit anulus seviyesinden türetilmiştir.' },
    en: { title: 'Tricuspid area • Lower left sternal border', description: 'Lower left sternal border, 4th-5th intercostal space. Tricuspid regurgitation and VSD murmurs are heard here; right-sided murmurs grow with inspiration (Carvallo).', clinical: 'Lembo 1988: augmentation with inspiration separated right-sided murmurs from all others with 100% sensitivity and 88% specificity. Schematic area derived from the measured tricuspid annulus level.' },
    source: 'Lembo et al., N Engl J Med 1988;318:1572-8; schematic projection'
  },
  'ausc-mitral': {
    tr: { title: 'Mitral odak • Apeks', description: 'Apeks, 5. interkostal aralık, midklaviküler hat. Mitral yetersizliği (aksillaya yayılır), mitral darlığı rulmanı, S3 ve S4 burada duyulur; düşük frekanslı sesler için sol lateral dekübitte çan kullanılır.', clinical: 'Mitral darlığında açılma sesi ve presistolik belirginleşme aranır; MVP\'de klik ayağa kalkınca S1\'e yaklaşır. Şematik odak: ölçülen LV apeksinden göğüs düzlemine yansıtılmıştır.' },
    en: { title: 'Mitral area • Apex', description: 'Apex, 5th intercostal space, midclavicular line. Mitral regurgitation (radiating to the axilla), the mitral stenosis rumble, S3 and S4 are heard here; use the bell in left lateral decubitus for low-pitched sounds.', clinical: 'In mitral stenosis look for an opening snap and presystolic accentuation; in MVP the click moves toward S1 on standing. Schematic area projected from the measured LV apex.' },
    source: 'Physical examination teaching; schematic projection'
  },
  rv: {
    tr: {
      title: 'Sağ ventrikül • RV',
      description: 'Giriş (inlet), trabeküle apikal kısım ve infundibulum/çıkış (outlet) bölümlerinden oluşan anterior odacıktır. Moderator band septomarijinal trabekülden anterior papiller kasa uzanır.',
      clinical: 'İzlenen bir lead pozisyonu gerçek septal fiksasyonu kanıtlamaz. Trabekülasyonlar, kapak aygıtı ve serbest duvar kalınlığı dikkate alınmalıdır.'
    },
    en: {
      title: 'Right ventricle • RV',
      description: 'An anterior chamber with inlet, trabeculated apical component and outlet. The moderator band crosses from the septomarginal trabeculation toward the anterior papillary muscle.',
      clinical: 'A projected lead position does not establish septal contact. Trabeculations, valve apparatus and a thin apical wall matter.'
    },
    source: rv
  },
  lv: {
    tr: {
      title: 'Sol ventrikül • LV',
      description: 'Sistemik pompalama odacığıdır; sağ ventrikülün arkasında ve solunda yer alır. Girişi mitral kapak, çıkışı ise aort kapağıdır.',
      clinical: 'Mitral-aortik fibröz devamlılık, santral fibröz gövde ve membranöz septum ile bitişiktir.'
    },
    en: {
      title: 'Left ventricle • LV',
      description: 'The systemic pumping chamber lies behind and to the left of the right ventricle. Its inlet is the mitral valve and its outlet leads to the aorta.',
      clinical: 'Mitral–aortic fibrous continuity adjoins the central fibrous body and membranous septum.'
    },
    source: `${atlas}, PDF pp. 38–39; ${rv}`
  },
  aorta: {
    tr: {
      title: 'Aort ve aort kökü',
      description: 'Sistemik arteriyel çıkış damarı. Aort kökü sol atriyumun önünde yer alır ve atriyal septal bölge ile yakın ilişkilidir.',
      clinical: 'Bu model uzaysal anatomik oryantasyonu gösterir; kateter angajmanı veya girişimsel güvenlik hedefi teşkil etmez.'
    },
    en: {
      title: 'Aorta & aortic root',
      description: 'The systemic arterial outlet. The aortic root is anterior to the left atrium and closely related to the atrial septal region.',
      clinical: 'This schematic shows spatial orientation, not a catheter engagement target.'
    },
    source: la
  },
  pa: {
    tr: {
      title: 'Pulmoner trunkus • PA',
      description: 'Sağ ventrikül çıkış yolu pulmoner dolaşıma devam eder. Pulmoner arter bifurkasyonu sol atriyum çatısına yakındır.',
      clinical: 'Sağ ventrikül çıkış yolu (RVOT) belirgin musküler mimariye ve kendine özgü elektrofizyolojik özelliklere sahiptir.'
    },
    en: {
      title: 'Pulmonary trunk • PA',
      description: 'The right ventricular outlet continues toward the pulmonary circulation. The pulmonary trunk bifurcation is near the left atrial roof.',
      clinical: 'The right ventricular outflow tract has a distinct muscular architecture.'
    },
    source: `${rv}; ${la}`
  },
  svc: {
    tr: {
      title: 'Vena kava süperior • SVC',
      description: 'Üst sistemik venöz kanı sağ atriyuma taşır. Miyokardiyal kılıflar ven duvarı üzerine uzanabilir.',
      clinical: 'Sinüs düğümü bölgesi ve terminal sulkus yakın anatomik komşulardır.'
    },
    en: {
      title: 'Superior vena cava • SVC',
      description: 'The superior caval vein enters the upper right atrium. Myocardial sleeves may extend onto its wall.',
      clinical: 'The sinus nodal region and terminal crest are nearby landmarks.'
    },
    source: `${atlas}, PDF pp. 15–17`
  },
  ivc: {
    tr: {
      title: 'Vena kava inferior • IVC',
      description: 'Alt sistemik venöz kanı sağ atriyum tabanına boşaltır. Östaki kapağı ve kresti komşu anatomik yapılardır.',
      clinical: 'Kavotriküspit istmus (CTI), IVC orifisi ile triküspit anulusu arasında uzanır; tipik atriyal flatter ablasyonunun hedefidir.'
    },
    en: {
      title: 'Inferior vena cava • IVC',
      description: 'The inferior caval opening lies at the lower right atrium. The Eustachian valve and ridge are neighboring structures.',
      clinical: 'The cavotricuspid isthmus spans the region between the inferior caval opening and tricuspid hinge; its contour and thickness vary.'
    },
    source: 'İnferior sağ atriyal istmus anatomisi, PDF pp. 2–3'
  },
  'ts-sheath': {
    tr: {
      title: 'Transseptal kılıf + kılavuz tel',
      description: 'Femoral venden IVC yoluyla sağ atriyuma ilerletilen transseptal kılıf/dilatatör sistemi. Standart teknikte kılavuz tel önce SVC\'ye kadar ilerletilir; iğneli sistem sonra SVC\'den geriye çekilerek fossa ovalise oturtulur (pull-down).',
      clinical: 'IVC\'den SVC\'ye uzanan mavi hat bu hazırlık pozisyonudur; ponksiyon SVC\'de değil, geri çekilme sırasında fossa ovaliste yapılır. Şematik model.'
    },
    en: {
      title: 'Transseptal sheath + guidewire',
      description: 'The transseptal sheath/dilator system advanced from the femoral vein through the IVC into the right atrium. In the standard technique the guidewire is first parked in the SVC; the needle system is then withdrawn from the SVC onto the fossa ovalis (pull-down).',
      clinical: 'The blue line running from the IVC to the SVC is this staging position; the puncture happens at the fossa during pull-down, never in the SVC. Schematic model.'
    },
    source: 'Standard transseptal technique references; schematic'
  },
  'ts-site-pvi': {
    tr: { title: 'PVI / sol atriyal ablasyon bölgesi', description: 'Merkezi ve biraz alçak ponksiyon bölgesi.', clinical: 'Geniş yönlendirilebilir kılıflarla sağ alt pulmoner vene koaksiyel hizalanma sağlar; RIPV arkada ve aşağıdadır. Şematik konum.' },
    en: { title: 'PVI / left atrial ablation site', description: 'A central, slightly low puncture site.', clinical: 'With large steerable sheaths it gives coaxial alignment with the right inferior pulmonary vein, which lies posterior and inferior. Schematic position.' },
    source: 'Deisenhofer et al., Europace 2026;28:euag021, Fig. 2'
  },
  'ts-site-lv': {
    tr: { title: 'Sol ventrikül ablasyonu bölgesi', description: 'Anterior ve alçak-orta ponksiyon bölgesi.', clinical: 'Anteriordaki mitral anulusa erişimi kolaylaştırır; antegrad transseptal yol büyük kateterlere ve iki kateterle eşzamanlı LV erişimine izin verir. Şematik konum.' },
    en: { title: 'Left ventricular ablation site', description: 'An anterior, low-to-mid puncture site.', clinical: 'It eases access to the anteriorly placed mitral annulus; the antegrade transseptal route takes bulky catheters and allows two catheters in the LV at once. Schematic position.' },
    source: 'Deisenhofer et al., Europace 2026;28:euag021, Fig. 2'
  },
  'ts-site-laac': {
    tr: { title: 'LAA kapatma bölgesi', description: 'Posterior ve inferior ponksiyon bölgesi.', clinical: 'Konvansiyonel anatomide teslim kılıfı LAA uzun eksenine koaksiyel gelir; ters tavuk kanadı anatomisinde biraz daha anterior seçilir. Şematik konum.' },
    en: { title: 'LAA closure site', description: 'A posterior, inferior puncture site.', clinical: 'In conventional anatomy the delivery sheath lines up coaxially with the LAA long axis; in reverse chicken-wing anatomy a slightly more anterior site is chosen. Schematic position.' },
    source: 'Deisenhofer et al., Europace 2026;28:euag021, Fig. 2'
  },
  'ts-site-mitral': {
    tr: { title: 'Mitral girişim bölgesi (TEER, paravalvüler)', description: 'Posterior ve yüksek veya orta yükseklikte ponksiyon bölgesi.', clinical: 'Mitral anulustan yeterli çalışma mesafesi bırakır; TEER’de dört boşlukta çadır ucu ile anulus arası mesafe ölçülür. Şematik konum.' },
    en: { title: 'Mitral intervention site (TEER, paravalvular leak)', description: 'A posterior puncture at high or mid-height.', clinical: 'It leaves enough working distance above the mitral annulus; for TEER measure the tenting-to-annulus distance on the four-chamber view. Schematic position.' },
    source: 'Deisenhofer et al., Europace 2026;28:euag021, Fig. 2'
  },
  'ts-site-pfo': {
    tr: { title: 'PFO / septal kapama bölgesi', description: 'Süperior ve hafif anterior bölge.', clinical: 'PFO tipik olarak üst-önde yer alır ve kapatma da burada yapılır; yalnız çok anterior girişe izin verir ve LA’nın alt kısımlarında kateter manevrasını kısıtlar. Şematik konum.' },
    en: { title: 'PFO / septal closure site', description: 'A superior, slightly anterior region.', clinical: 'A PFO typically lies superior-anterior and is also closed there; it allows only a very anterior entry and limits catheter manoeuvrability in the caudal LA. Schematic position.' },
    source: 'Deisenhofer et al., Europace 2026;28:euag021, Fig. 2'
  },
  'pigtail-cath': {
    tr: {
      title: 'Pigtail kateter • Aort kökü işareti',
      description: 'Femoral arterden retrograd ilerletilen, ucu kıvrık (pigtail) tanısal kateter. Transseptal ponksiyon sırasında nonkoroner kuspa (NCC) oturtulur ve floroskopide aort kökünü işaretler.',
      clinical: 'NCC interatriyal septuma komşudur: transseptal iğne her zaman pigtailin posteroinferiorunda kalmalıdır. Kusp halkaları: yeşil = LCC, turuncu = RCC, camgöbeği = NCC. Şematik model.'
    },
    en: {
      title: 'Pigtail catheter • Aortic root marker',
      description: 'A diagnostic catheter with a curled tip advanced retrogradely from the femoral artery. During transseptal puncture it is seated in the non-coronary cusp (NCC), marking the aortic root on fluoroscopy.',
      clinical: 'The NCC abuts the interatrial septum: the transseptal needle must stay posteroinferior to the pigtail. Cusp rings: green = LCC, orange = RCC, cyan = NCC. Schematic model.'
    },
    source: 'Standard transseptal technique references; schematic'
  },
  'cs-cath': {
    tr: {
      title: 'CS dekapolar kateter • AV oluk işareti',
      description: 'Femoral venden koroner sinüs ostiyumuna yerleştirilen 10 elektrotlu (dekapolar) tanısal EP kateteri. Koroner sinüs boyunca uzanarak floroskopide sol AV oluğu ve septumun inferior sınırını çizer.',
      clinical: 'Transseptal ponksiyonda fossa hedefi pigtail (anterosuperior sınır) ile CS kateteri (inferior sınır) arasında kalır. Elektrogramları AVNRT/AVRT tanısında da kullanılır. Şematik model.'
    },
    en: {
      title: 'CS decapolar catheter • AV groove marker',
      description: 'A 10-electrode (decapolar) diagnostic EP catheter placed from the femoral vein into the coronary sinus ostium. Lying along the CS, it outlines the left AV groove and the inferior septal border on fluoroscopy.',
      clinical: 'During transseptal puncture the fossa target sits between the pigtail (anterosuperior limit) and the CS catheter (inferior limit). Its electrograms also serve AVNRT/AVRT diagnosis. Schematic model.'
    },
    source: 'Standard EP catheter placement references; schematic'
  },
  'cath-ra': {
    tr: { title: 'RA istasyonu • ort < 5 mmHg', description: 'Sağ atriyum basıncı: a, c, v dalgaları, x ve y inişleri. O₂ satürasyonu %75.', clinical: 'Yüksek RA basıncı: sağ kalp yetersizliği, triküspit yetersizliği, tamponad veya konstriksiyon.' },
    en: { title: 'RA station • mean < 5 mmHg', description: 'Right atrial pressure: a, c and v waves with x and y descents. O₂ saturation 75%.', clinical: 'Raised RA pressure: right heart failure, tricuspid regurgitation, tamponade or constriction.' },
    source: 'Standard hemodynamic normals (adult, supine); schematic'
  },
  'cath-rv': {
    tr: { title: 'RV istasyonu • 25/5 mmHg', description: 'Sağ ventrikül sistolik < 25, diyastolik < 5 mmHg. O₂ %75.', clinical: 'RV sistolik basınç, pulmoner kapak darlığı yoksa PA sistolik basıncına eşittir.' },
    en: { title: 'RV station • 25/5 mmHg', description: 'Right ventricular systolic < 25, diastolic < 5 mmHg. O₂ 75%.', clinical: 'Without pulmonary stenosis, RV systolic pressure equals PA systolic pressure.' },
    source: 'Standard hemodynamic normals (adult, supine); schematic'
  },
  'cath-pa': {
    tr: { title: 'PA istasyonu • 25/10, ort < 15', description: 'Pulmoner arter sistolik < 25, diyastolik < 10, ortalama < 15 mmHg. O₂ %75.', clinical: 'Ortalama PA basıncı > 20 mmHg pulmoner hipertansiyon tanımıdır.' },
    en: { title: 'PA station • 25/10, mean < 15', description: 'Pulmonary artery systolic < 25, diastolic < 10, mean < 15 mmHg. O₂ 75%.', clinical: 'Mean PA pressure > 20 mmHg defines pulmonary hypertension.' },
    source: 'Standard hemodynamic normals (adult, supine); schematic'
  },
  'cath-wedge': {
    tr: { title: 'Wedge (PCWP) • ort < 12', description: 'Balon hedefi sol PA dalı üzerinde şematiktir; atlas küçük oklüzyon dalını içermez. Gerçek PCWP distal küçük dal oklüzyonunda LA basıncını gecikmeli ve sönümlü yansıtır. O₂ %97.', clinical: 'PCWP > 15 mmHg postkapiller (sol kalp kaynaklı) pulmoner hipertansiyonu düşündürür.' },
    en: { title: 'Wedge (PCWP) • mean < 12', description: 'Balloon target on the left PA branch is schematic; the atlas lacks the small occluded vessel. Actual PCWP reflects LA pressure through distal small-branch occlusion. O₂ 97%.', clinical: 'PCWP > 15 mmHg suggests post-capillary (left-heart) pulmonary hypertension.' },
    source: 'Standard hemodynamic normals (adult, supine); schematic'
  },
  'cath-svc': {
    tr: { title: 'SVC örnekleme noktası • O₂ ≈ %70', description: 'Kateter sağ atriyumdan yukarı, süperiyor vena kavaya çevrilir. Şant taramasının kaval örneklerinden biridir; baş ve kolların venöz kanını taşır.', clinical: 'Atriyal düzeyde şantta RA kanı sol atriyumdan gelen kanla karışmıştır; karışık venöz satürasyon bu yüzden kaval örneklerden hesaplanır: (3 × SVC + IVC) / 4 (Flamm). Beklenenden yüksek SVC satürasyonu SVC\'ye açılan anormal pulmoner venöz dönüşü düşündürür.' },
    en: { title: 'SVC sampling site • O₂ ≈ 70%', description: 'The catheter is turned up from the right atrium into the superior vena cava. One of the caval samples of the shunt run; it carries venous blood from the head and arms.', clinical: 'With an atrial-level shunt the RA blood is already mixed with left atrial blood, so mixed venous saturation is calculated from the caval samples: (3 × SVC + IVC) / 4 (Flamm). An unexpectedly high SVC saturation suggests anomalous pulmonary venous return to the SVC.' },
    source: 'Oximetry run technique (Flamm formula); UpToDate, Pulmonary artery catheterization: interpretation of hemodynamic values and waveforms in adults; schematic'
  },
  'cath-ivc': {
    tr: { title: 'IVC örnekleme noktası • O₂ ≈ %75-80', description: 'Kateter ucu sağ atriyum tabanının altında, inferiyor vena kavadadır. Satürasyonu çoğunlukla SVC\'den yüksektir.', clinical: 'IVC satürasyonu örnek düzeyine göre değişir: renal ven kanı yüksek, hepatik ven kanı düşük satürasyonludur. Karışık venöz hesap bu yüzden ampirik Flamm formülüyle yapılır: istirahatte (3 × SVC + IVC) / 4.' },
    en: { title: 'IVC sampling site • O₂ ≈ 75-80%', description: 'The catheter tip sits below the right atrial floor in the inferior vena cava. Its saturation is usually higher than in the SVC.', clinical: 'IVC saturation depends on the sampling level: renal venous blood is high and hepatic venous blood low in saturation. Mixed venous saturation is therefore taken from the empirical Flamm formula: at rest (3 × SVC + IVC) / 4.' },
    source: 'Oximetry run technique (Flamm formula); UpToDate, Pulmonary artery catheterization: interpretation of hemodynamic values and waveforms in adults; schematic'
  },
  'cath-pv': {
    tr: { title: 'Pulmoner ven / LA örnekleme noktası • O₂ ≈ %97-98', description: 'Kateter atriyal septal defektten sol atriyuma, oradan sağ üst pulmoner vene geçer. Rota ölçülen fossa ovalis noktasından geçen şematik bir çizimdir; model defektin kendisini göstermez.', clinical: 'Yalnızca atriyal bir geçiş varsa ulaşılır; defektten geçilince LA basıncı da doğrudan ölçülür. Örnek alınamazsa arter satürasyonu ≥ %95 ise pulmoner ven yerine kullanılır; < %95 ise sağdan sola şant aranır ve %98 varsayılır.' },
    en: { title: 'Pulmonary vein / LA sampling site • O₂ ≈ 97-98%', description: 'The catheter crosses the atrial septal defect into the left atrium and on into the right upper pulmonary vein. The route is a schematic drawn through the measured fossa ovalis site; the model does not show the defect itself.', clinical: 'Reached only across an atrial communication; once across, LA pressure is also measured directly. Without a sample, an arterial saturation ≥ 95% stands in for the pulmonary vein; below 95% a right-to-left shunt is sought and 98% is assumed.' },
    source: 'UpToDate, Clinical manifestations and diagnosis of atrial septal defects in adults (cardiac catheterization); schematic'
  },
  'cath-lv': {
    tr: { title: 'LV istasyonu • 120/8 mmHg', description: 'Sol ventrikül sistolik < 120, diyastolik (LVEDP) < 8-12 mmHg. O₂ %95.', clinical: 'LVEDP yüksekliği diyastolik disfonksiyon veya volüm yükünü gösterir.' },
    en: { title: 'LV station • 120/8 mmHg', description: 'Left ventricular systolic < 120, diastolic (LVEDP) < 8-12 mmHg. O₂ 95%.', clinical: 'Raised LVEDP reflects diastolic dysfunction or volume load.' },
    source: 'Standard hemodynamic normals (adult, supine); schematic'
  },
  'cath-ao': {
    tr: { title: 'Aort istasyonu • 120/80 mmHg', description: 'Aort sistolik < 120, diyastolik < 80 mmHg; dikrotik çentik aort kapanışını gösterir. O₂ %95.', clinical: 'Geri çekmede LV-aort sistolik farkı aort darlığı gradyanıdır.' },
    en: { title: 'Aortic station • 120/80 mmHg', description: 'Aortic systolic < 120, diastolic < 80 mmHg; the dicrotic notch marks aortic closure. O₂ 95%.', clinical: 'On pull-back, the LV-aortic systolic difference is the aortic stenosis gradient.' },
    source: 'Standard hemodynamic normals (adult, supine); schematic'
  },
  'koch-triangle': {
    tr: { title: 'Koch üçgeni', description: 'İnferior piramidal boşluğun sağ atriyal yüzü; atitüdinal konumda apeksi süperiora bakar. Kenarlar: Todaro tendonu ve triküspit septal yaprakçık menteşesi (membranöz septum düzeyinde birleşir). Taban: CS ostiyumu hizasındaki inferior (kavotriküspit) istmus. Apeks: kompakt AV düğüm.', clinical: 'Gerçek bir septum değil, paraseptal bir "AV kas sandviçi"dir: sağ atriyal duvar ile müsküler septum krestini fibro-adipöz doku ayırır. Hem kaçınılacak bölgeyi (AV düğüm, hızlı yol) hem hedefi (septal istmus / yavaş yol) içerir.' },
    en: { title: 'Triangle of Koch', description: 'The right atrial face of the inferior pyramidal space; in attitudinal orientation its apex points superiorly. Sides: tendon of Todaro and the septal tricuspid hinge (converging at the membranous septum). Base: the inferior (cavotricuspid) isthmus at the CS ostium. Apex: compact AV node.', clinical: 'Not a true septum but a paraseptal "AV muscular sandwich": fibro-adipose tissue separates the RA wall from the crest of the muscular septum. Holds both the zone to avoid (AV node, fast pathway) and the target (septal isthmus / slow pathway).' },
    source: `${koch2022}; ${av}; schematic`
  },
  'koch-todaro': {
    tr: { title: 'Todaro tendonu', description: 'Östaki (IVC) ve Thebesian (CS) valflerinin komissüründen doğan fibröz kordon; süperiora uzanıp triküspit septal menteşesiyle membranöz septum düzeyinde birleşerek Koch üçgeninin posterosüperior kenarını yapar.', clinical: 'Hızlı yolun septal girdisi bu kenarın septal (atriyal buttress) tarafından apekse ulaşır; apekse yakın ablasyon PR uzaması veya AV blok riski taşır.' },
    en: { title: 'Tendon of Todaro', description: 'Fibrous cord arising at the commissure of the Eustachian (IVC) and Thebesian (CS) valves; it runs superiorly and meets the septal tricuspid hinge at the membranous septum, forming the posterosuperior side of Koch\'s triangle.', clinical: 'The septal input of the fast pathway reaches the apex from the septal (atrial buttress) side of this border; ablating near the apex risks PR prolongation or AV block.' },
    source: `${koch2022}; schematic`
  },
  'koch-base': {
    tr: { title: 'CS ostiyumu / inferior istmus (Koch tabanı)', description: 'Koch üçgeninin tabanı inferior (kavotriküspit) istmustur; CS ostiyumu bu tabanda yer alır. CS, sol AV bileşkenin parçasıdır. IVC ile CS ağzı arasındaki "sinüs septumu" fibro-adipöz dokulu bir kıvrımdır. Floroskopide proksimal CS elektrotları tabanı işaretler. Modeldeki CS ağzı halkası bir kestirimdir: atlasın koroner sinüsü AV olukta biter ve atriyuma açılan bir ağzı yoktur; ağız, triküspit menteşesinden bir septal istmus uzaklıkta sağ atriyal duvarda hesaplanır. Ölçülmüş bir ostiyum değildir.', clinical: 'CS ağzı ile triküspit septal menteşesi arasındaki septal istmus, yavaş yol ablasyonunun olağan yeridir.' },
    en: { title: 'CS ostium / inferior isthmus (Koch base)', description: 'The base of Koch\'s triangle is the inferior (cavotricuspid) isthmus, where the CS ostium sits. The CS belongs to the left AV junction. The "sinus septum" between the IVC and CS mouths is a fold filled with fibro-adipose tissue. On fluoroscopy the proximal CS electrodes mark the base. The CS mouth ring in the model is an estimate: the atlas sinus ends in the AV groove with no mouth into the atrium, so the mouth is computed on the RA wall one septal isthmus from the tricuspid hinge. It is not a measured ostium.', clinical: 'The septal isthmus, between the CS mouth and the septal tricuspid hinge, is the usual site for slow-pathway ablation.' },
    source: `${koch2022}; schematic`
  },
  'koch-avnode': {
    tr: { title: 'Kompakt AV düğüm (Koch apeksi)', description: 'Apekste, inferior uzantıların (yavaş yol) atriyal septum buttress\'ından gelen septal girdilerle (hızlı yol) birleşmesiyle oluşur; çoğu kez inferior piramidal boşluğun çatısını yapan fibröz plak üzerinde durur. Mitral-triküspit fibröz devamlılığını delerek dallanmayan His demetine dönüşür. Floroskopide His kateteri apeksi gösterir.', clinical: 'Normal ritimde uyarı düğüme çoğunlukla süperior (septal) girdiden girer; sağ ve sol inferior girdilerden gelen dalga düğüm içinde çarpışıp söner. Dual AV düğüm fizyolojisi (iletim hızı ve refrakterliği farklı birden fazla girdi) AVNRT\'nin altyapısıdır ama tek başına tanı koydurmaz: AVNRT\'si olmayan kişilerde de görülür (klasik veride yaklaşık %10, sedasyon altındaki EPS\'lerde daha sık) ve AVNRT\'li bazı hastalarda gösterilemez. Düğümün Koch apeksine göre yeri bireyler arasında belirgin değişkendir; anatomik nirengi kesin konum vermez. Bu bölgede ablasyon kalıcı tam AV blok riski taşır.' },
    en: { title: 'Compact AV node (Koch apex)', description: 'Formed at the apex by union of the inferior extensions (slow pathway) with septal inputs from the buttress of the atrial septum (fast pathway); often carried on a fibrous plate roofing the inferior pyramidal space. It penetrates the mitral-tricuspid fibrous continuity to become the non-branching His bundle. On fluoroscopy the His catheter marks the apex.', clinical: 'In normal rhythm the impulse mostly enters the node through the superior (septal) input; the wavefronts arriving over the right and left inferior inputs collide and die out within the node. Dual AV nodal physiology (more than one input with different conduction and refractoriness) is the substrate of AVNRT but is not a diagnosis by itself: it is found in people without AVNRT (about 10% in classic data, more often in EP studies under sedation) and cannot be shown in some patients with AVNRT. The node\'s position relative to the Koch apex varies markedly between individuals, so landmarks do not give its exact site. Ablation here risks permanent complete AV block.' },
    source: `${koch2022}; ${av}; schematic`
  },
  'koch-fast': {
    tr: { title: 'Hızlı yol (septal girdi, kaçınılacak bölge)', description: 'Atriyal septumun buttress\'ından (fossa ovalisin antero-inferior kenarı, gerçek ikincil septum) gelen septal girdiler; düğüme son atriyal bağlantı fibromiyokardiyal AV septum içinde, apekste gerçekleşir. Hızlı iletir, refrakter periyodu uzundur. Tipik (slow-fast) AVNRT\'de retrograd, atipik fast-slow AVNRT\'de antegrad kol.', clinical: 'Hızlı yol modifikasyonu yüksek AV blok riski nedeniyle günümüzde tercih edilmez.' },
    en: { title: 'Fast pathway (septal input, zone to avoid)', description: 'Septal inputs from the buttress of the atrial septum (the antero-inferior rim of the oval fossa, the true second septum); the last atrial connection to the node is made within the fibromyocardial AV septum at the apex. It conducts fast and has a long refractory period. The retrograde limb in typical (slow-fast) AVNRT, the antegrade limb in atypical fast-slow AVNRT.', clinical: 'Fast-pathway modification is avoided today because of the high AV block risk.' },
    source: `${koch2022}; schematic`
  },
  'koch-catheter': {
    tr: { title: 'Yavaş yol ablasyon kateteri (şematik)', description: 'Açık mavi kateter femoral yoldan IVC içinde yükselir (atlasta IVC mesh\'i yoktur; sağ atriyum tabanının altındaki bölüm şematiktir), ölçülen kaval ağızdan sağ atriyal boşluğa girer ve boşluğun ortasından ilerler; beyaz uç Koch üçgeninin inferior bölümünde, CS ağzı ile triküspit septal menteşesi arasındaki öğretim hedefine uzanır.', clinical: 'Gerçek yerleşim intrakardiyak elektrogram ve anatomik görüntüleme ile değerlendirilir. His kaydı üst referans, CS kateteri ostiyum referansıdır. Çizim doku teması, güvenli mesafe veya başarılı ablasyon kanıtı değildir.' },
    en: { title: 'Slow pathway ablation catheter (schematic)', description: 'The light blue catheter rises in the IVC from the femoral route (the atlas has no IVC mesh; the part below the RA floor is schematic), enters the RA cavity at the measured caval orifice and runs through the middle of the cavity; its white tip reaches the teaching target in the inferior triangle of Koch, between the CS mouth and septal tricuspid hinge.', clinical: 'Actual placement is assessed with intracardiac electrograms and anatomical imaging. His recordings provide the superior reference and the CS catheter the ostial reference. This drawing does not establish tissue contact, safe clearance, or successful ablation.' },
    source: 'https://doi.org/10.1056/NEJM199207303270504; schematic'
  },
  'koch-slow': {
    tr: { title: 'Yavaş yol / septal istmus (ablasyon hedefi)', description: 'AV düğümün sağa uzanan inferior uzantısının septal istmustan (CS ağzı ile triküspit septal menteşesi arası) geçtiği bölge. Yavaş iletir, refrakter periyodu kısadır: erken bir atriyal vuru refrakter hızlı yolda bloke olur, yavaş yoldan iner ve bu sürede toparlanan hızlı yoldan geri dönerek tipik (slow-fast, en sık, yaklaşık %90) AVNRT\'yi başlatır. Atipik formlarda retrograd kol (fast-slow) ya da iki yavaş yol arasında dönen halkanın bir kolu (slow-slow) olur.', clinical: 'Olağan hedef inferior paraseptal bölgedir. Apekse otomatik ilerleme öğretilmemelidir. Junctional ritim tek başına başarı kanıtı değildir; temel sonlanım AVNRT’nin yeniden indüklenememesi ve AV iletimin korunmasıdır. Küçük bir hasta grubunda mitral vestibüldeki sol uzantıyı hedefleyen sol taraflı yaklaşım gerekir. Örnek RF lezyonları varsayılan olarak gizlidir; sayıları ve dağılımları bir tedavi protokolü değildir.' },
    en: { title: 'Slow pathway / septal isthmus (ablation target)', description: 'Where the rightward inferior extension of the AV node crosses the septal isthmus (between the CS mouth and the septal tricuspid hinge). It conducts slowly and has a short refractory period: a premature atrial beat blocks in the refractory fast pathway, goes down the slow pathway and returns over the fast pathway, which has recovered meanwhile, starting typical (slow-fast, the commonest, about 90%) AVNRT. In atypical forms it is the retrograde limb (fast-slow) or one limb of a circuit between two slow pathways (slow-slow).', clinical: 'The usual target is the inferior paraseptal region. Automatic progression toward the apex must not be taught. Junctional rhythm alone does not establish success; the key endpoint is noninducibility of AVNRT with preserved AV conduction. A small minority needs a left-sided approach to the leftward extension in the mitral vestibule. The example RF lesions are hidden by default; their number and spread are not a treatment protocol.' },
    source: `${koch2022}; schematic`
  },
  'ep-his-cath': {
    tr: { title: 'His referans kateteri (şematik)', description: 'Fuşya dört kutuplu kateter femoral yoldan sağ atriyuma girer ve triküspit septal menteşesini His demeti hizasında geçer; distal çift sağ ventrikülün hemen içindedir. Distal elektrotlarda A, keskin H ve V birlikte görülür.', clinical: 'His kaydı Koch üçgeninin üst (apeks) referansıdır: ablasyon kateteri His potansiyelinin görüldüğü bölgeden uzak, inferior tutulur. Floroskopide His kateteri ucu apeksi işaretler; tek başına projeksiyon konumu doğrulamaz. Çizim temas veya kayıt kalitesi modellemez.' },
    en: { title: 'His reference catheter (schematic)', description: 'The magenta quadripolar catheter enters the RA from the femoral route and crosses the septal tricuspid hinge at the level of the His bundle; its distal pair lies just inside the right ventricle. The distal electrodes record A, a sharp H and V together.', clinical: 'The His recording is the superior (apex) reference of Koch\'s triangle: the ablation catheter is kept inferior, away from where a His potential is seen. On fluoroscopy the His catheter tip marks the apex; a projection alone does not confirm position. The drawing models neither contact nor signal quality.' },
    source: `${koch2022}; https://doi.org/10.1056/NEJM199207303270504; schematic`
  },
  'ep-cs-cath': {
    tr: { title: 'CS referans kateteri (dekapolar, şematik)', description: 'Mavi on kutuplu kateter SVC yoluyla sağ atriyumun arka bölümünden iner, kestirilen CS ağzından girer ve sinüs boyunca ilerler. Proksimal çift (CS 9-10) ağızda, distal çift (CS 1-2) sinüsün en uzak noktasındadır.', clinical: 'Proksimal CS elektrotları Koch üçgeninin tabanını (CS ağzı) floroskopide işaretler ve atriyal aktivasyon sırasını gösterir. Model CS ağzını kestirir; kateter yolu lümen içi mesafe veya temas hesaplamaz.' },
    en: { title: 'CS reference catheter (decapolar, schematic)', description: 'The blue ten-pole catheter comes down the SVC through the posterior RA, enters the estimated CS mouth and runs along the sinus. The proximal pair (CS 9-10) sits at the mouth, the distal pair (CS 1-2) farthest along the sinus.', clinical: 'The proximal CS electrodes mark the base of Koch\'s triangle (CS mouth) on fluoroscopy and show the atrial activation sequence. The model estimates the CS mouth; the catheter path computes neither lumen clearance nor contact.' },
    source: `${koch2022}; https://pubmed.ncbi.nlm.nih.gov/32782644/; schematic`
  },
  'koch-ext-right': {
    tr: { title: 'Sağ inferior uzantı (triküspit vestibülü)', description: 'Triküspit vestibülünde uzanan özelleşmiş miyokard; sol uzantıdan belirgin uzundur ve septal istmustan geçerek apekste kompakt düğüme katılır.', clinical: 'Yavaş yolun anatomik substratı; septal istmustaki lezyonlar bu uzantıyı hedefler. Şematik çizim.' },
    en: { title: 'Rightward inferior extension (tricuspid vestibule)', description: 'Specialized myocardium running in the tricuspid vestibule; much longer than the leftward extension, it crosses the septal isthmus and joins the compact node at the apex.', clinical: 'Anatomical substrate of the slow pathway; lesions in the septal isthmus target this extension. Schematic.' },
    source: `${koch2022}; schematic`
  },
  'koch-ext-left': {
    tr: { title: 'Sol inferior uzantı (mitral vestibülü)', description: 'Mitral vestibülünde uzanan, sağ uzantıdan kısa özelleşmiş miyokard; apekste kompakt düğüme katılır.', clinical: 'Sol taraflı AVNRT\'de antegrad kol olabilir: uyarı sol inferior uzantıdan iner, hızlı yoldan döner. Sağ taraflı ablasyona dirençli az sayıda AVNRT\'de sol taraflı (mitral vestibül) yavaş yol ablasyonu gerekir. Şematik çizim; septumun sol tarafındadır.' },
    en: { title: 'Leftward inferior extension (mitral vestibule)', description: 'Specialized myocardium in the mitral vestibule, shorter than the rightward extension; it joins the compact node at the apex.', clinical: 'It can be the antegrade limb of left-sided AVNRT: the impulse goes down the leftward inferior extension and returns over the fast pathway. A small minority of AVNRT needs left-sided (mitral vestibular) slow-pathway ablation. Schematic; lies on the left side of the septum.' },
    source: `${koch2022}; schematic`
  },
  'koch-pyramid': {
    tr: { title: 'İnferior piramidal boşluk (Koch piramidi)', description: 'Koch üçgeninin arkasındaki, inferior AV oluğun devamı olan fibro-adipöz boşluk. Duvarları: sağ atriyal duvar (Koch üçgeni), sol atriyal (mitral) vestibül ve müsküler ventrikül septumu krestidir; tabanı inferior AV oluğa açılır. Süperior apeksi çoğu kalpte subaortik çıkışın infero-septal girintisiyle örtüşür; His demeti buradan doğrudan septum krestine geçer.', clinical: 'Bölge septal değil paraseptaldir. Parahisian aritmilerin substratı, AVNRT varyantları ve infero-bazal LV odakları (sağ atriyumdan veya infero-septal girintiden ablasyon) buradan anlaşılır. Şematik kama.' },
    en: { title: 'Inferior pyramidal space (pyramid of Koch)', description: 'The fibro-adipose space behind Koch\'s triangle, continuous with the inferior AV groove. Walls: the RA wall (Koch\'s triangle), the left atrial (mitral) vestibule and the crest of the muscular ventricular septum; its base opens onto the inferior AV groove. Its superior apex overlaps the infero-septal recess of the subaortic outflow in most hearts, letting the His bundle pass directly to the septal crest.', clinical: 'The region is paraseptal, not septal. It explains para-Hisian substrates, AVNRT variants and infero-basal LV foci (ablated from the RA or via the infero-septal recess). Schematic wedge.' },
    source: `${koch2022}; schematic`
  },
  'cti-line': {
    tr: { title: 'CTI ablasyon hattı', description: 'Triküspit anulusunun inferior kenarından (LAO saat 6) IVC ağzına uzanan lineer RF hattı; CS ostiyumunun lateralinde, santral istmusta.', clinical: 'Tipik flatterde hedef çift yönlü istmus blokudur; kalın Östaki sırtı ve subeustachian cep başarıyı zorlaştırabilir.' },
    en: { title: 'CTI ablation line', description: 'Linear RF line from the inferior tricuspid annulus (6 o\'clock in LAO) to the IVC orifice, across the central isthmus lateral to the CS ostium.', clinical: 'In typical flutter the goal is bidirectional isthmus block; a thick Eustachian ridge or a sub-Eustachian pouch can make it harder.' },
    source: 'Standard EP ablation anatomy; schematic'
  },
  'pvi-waca': {
    tr: { title: 'WACA / PVI halkası', description: 'Aynı taraftaki pulmoner ven çiftinin çevresinde, ostiyumların dışında antrumda çizilen çevresel RF halkası.', clinical: 'Hedef giriş ve çıkış bloku; posterior duvarda özofagus, sağ venlerde frenik sinir riski.' },
    en: { title: 'WACA / PVI ring', description: 'Circumferential RF ring around an ipsilateral pulmonary vein pair, placed on the antrum outside the ostia.', clinical: 'Goal: entrance and exit block; esophageal risk on the posterior wall, phrenic nerve risk at the right veins.' },
    source: 'Standard EP ablation anatomy; schematic'
  },
  'la-roof-line': {
    tr: { title: 'LA çatı hattı', description: 'Sol ve sağ süperior pulmoner venleri LA tavanında birleştiren lineer lezyon.', clinical: 'Çatıya bağlı makro-reentran atriyal flatterde kullanılır; blok, posterior duvarın kaudo-kraniyal aktivasyonuyla doğrulanır.' },
    en: { title: 'LA roof line', description: 'Linear lesion joining the left and right superior pulmonary veins across the LA roof.', clinical: 'Used for roof-dependent macro-reentrant flutter; block is confirmed by caudocranial activation of the posterior wall.' },
    source: 'Standard EP ablation anatomy; schematic'
  },
  'mitral-isthmus-line': {
    tr: { title: 'Mitral istmus hattı', description: 'LIPV ostiyumundan lateral mitral anulusa uzanan lineer lezyon.', clinical: 'Perimitral flatterde kullanılır; blok için sıklıkla koroner sinüs içinden uygulama gerekir, sirkumfleks artere yakındır.' },
    en: { title: 'Mitral isthmus line', description: 'Linear lesion from the LIPV ostium to the lateral mitral annulus.', clinical: 'Used for perimitral flutter; block often needs ablation from inside the coronary sinus, close to the circumflex artery.' },
    source: 'Standard EP ablation anatomy; schematic'
  },
  amc: {
    tr: {
      title: 'Aorto-mitral devamlılık • AMC',
      description: 'AMC, mitral anulusun anteromedial yüzünün aort kapağına doğru devamı olarak tanımlanır. Mitral ön yaprakçık ile sol ve nonkoroner aortik yaprakçıklar arasındaki fibröz perdedir (aorto-mitral perde).',
      clinical: 'Aktif atlas AMC için kayıtlı bir mesh içermez. Bu öğe yalnız referans notudur; sarı veya yüzeysel bir 3B perde gösterilmez.'
    },
    en: {
      title: 'Aorto-mitral continuity • AMC',
      description: 'The AMC is defined as the continuation of the anteromedial aspect of the mitral annulus to the aortic valve: the fibrous curtain between the anterior mitral leaflet and the left and non-coronary aortic leaflets.',
      clinical: 'The active atlas has no registered AMC mesh. This entry is a reference note only; no invented 3D curtain is displayed.'
    },
    source: 'Ho et al., valve anatomy reviews; reference note, no registered mesh'
  },
  diaphragm: {
    tr: {
      title: 'Diyafram',
      description: 'Kalbin üzerine oturduğu ana solunum kası. Sağ hemidiyafram karaciğer nedeniyle daha yüksektir. Şematik kubbe gösterimi.',
      clinical: 'İnferior duvar (diyafragmatik yüz) enfarktları ve frenik sinir hasarı sonrası diyafram paralizisi klinik ilişkileridir.'
    },
    en: {
      title: 'Diaphragm',
      description: 'The main respiratory muscle on which the heart rests. The right hemidiaphragm sits higher because of the liver. Schematic dome.',
      clinical: 'Relevant to inferior (diaphragmatic) wall infarcts and to diaphragmatic paralysis after phrenic nerve injury.'
    },
    source: 'Schematic context'
  },
  phrenic: {
    tr: {
      title: 'Frenik sinirler',
      description: 'Sağ frenik sinir SVC lateralinden sağ atriyum yan duvarı boyunca (sağ pulmoner venlerin önünden) diyaframa iner; sol frenik sinir aort arkusu ve sol atriyal apendiks/LV lateral duvarı üzerinden seyreder.',
      clinical: 'Sağ frenik: RSPV izolasyonu ve SVC ablasyonunda hasar riski (kryobalonda frenik pacing ile izlenir). Sol frenik: LAA kapatma ve LV lateral epikardiyal lead yerleşiminde önemlidir. Şematik seyir.'
    },
    en: {
      title: 'Phrenic nerves',
      description: 'The right phrenic nerve descends lateral to the SVC along the right atrial wall (in front of the right pulmonary veins) to the diaphragm; the left phrenic courses over the aortic arch and the LAA / lateral LV wall.',
      clinical: 'Right phrenic: at risk in RSPV isolation and SVC ablation (monitored with phrenic pacing during cryoballoon). Left phrenic: relevant to LAA closure and lateral epicardial LV leads. Schematic course.'
    },
    source: 'Sánchez-Quintana et al., phrenic nerve anatomy; schematic'
  },
  vertebrae: {
    tr: {
      title: 'Vertebra kolonu',
      description: 'Kalbin arkasındaki torasik omurga; floroskopide temel derinlik ve orta hat referansıdır. Silik şematik gösterim.',
      clinical: 'AP projeksiyonda omurga orta hattı, kateter pozisyonlarının sağ/sol değerlendirmesinde referans alınır.'
    },
    en: {
      title: 'Vertebral column',
      description: 'The thoracic spine behind the heart; a basic depth and midline reference in fluoroscopy. Faint schematic.',
      clinical: 'In the AP projection the spine marks the midline used to judge right/left catheter positions.'
    },
    source: 'Schematic context'
  },
  'mitral-annulus': {
    tr: {
      title: 'Mitral anulus',
      description: 'Sol atriyum ile sol ventrikül arasındaki D-şekilli, eyer (saddle) geometrili fibröz halka. Anterior segmenti aorto-mitral devamlılığa (AMC) katılır.',
      clinical: 'Anuloplasti halkaları ve perkütan mitral tamir (TEER) anulus geometrisine göre planlanır. Şematik halka.'
    },
    en: {
      title: 'Mitral annulus',
      description: 'The D-shaped, saddle-form fibrous ring between the left atrium and ventricle. Its anterior segment joins the aorto-mitral continuity.',
      clinical: 'Annuloplasty rings and transcatheter mitral repair (TEER) are planned around annular geometry. Schematic ring.'
    },
    source: 'Ho et al., mitral annulus anatomy; schematic'
  },
  'tricuspid-annulus': {
    tr: {
      title: 'Triküspit anulus',
      description: 'Sağ atriyum ile sağ ventrikül arasındaki non-planar, oval fibröz halka; septal yaprakçık menteşesi Koch üçgeninin anterior kenarını yapar (taban inferior istmustur).',
      clinical: 'Fonksiyonel triküspit yetersizliğinde anulus dilatasyonu tipiktir; CTI hattı anulusun inferior kenarına komşudur. Şematik halka.'
    },
    en: {
      title: 'Tricuspid annulus',
      description: 'The non-planar oval fibrous ring between the right atrium and ventricle; the septal leaflet hinge forms the anterior side of Koch\'s triangle (the base is the inferior isthmus).',
      clinical: 'Annular dilation drives functional tricuspid regurgitation; the CTI line abuts the inferior annulus. Schematic ring.'
    },
    source: 'Ho et al., tricuspid annulus anatomy; schematic'
  },
  lm: {
    tr: {
      title: 'Sol ana koroner arter • LM',
      description: 'Aort kökünün sol koroner sinüs duvarındaki ostiyumdan çıkar; LAD ve LCX dallarına ayrılır.',
      clinical: 'Ostiyum yaprakçık üzerinde değildir. Gösterilen damar başlangıcının kaynak modelle anatomik eşleşmesi bağımsız doğrulanmamıştır.'
    },
    en: {
      title: 'Left main coronary artery • LM',
      description: 'Arises from the left aortic sinus ostium and bifurcates into the LAD and LCX arteries.',
      clinical: 'The coronary ostium is located in the sinus wall, not on the leaflet. Preserves uniform coordinate registration with the atlas.'
    },
    source: 'Joshi et al., 2010, PMC2815286; mini atlas, PDF p. 7'
  },
  lad: {
    tr: {
      title: 'Sol ön inen arter • LAD',
      description: 'LM bifurkasyonundan sonra ön interventriküler olukta RV ile LV arasında apekse doğru ilerler.',
      clinical: 'Ön interventriküler oluk, atriyoventriküler oluktan farklıdır. Damar geometrisinin kaynak atlasla uyumu korunmuştur.'
    },
    en: {
      title: 'Left anterior descending artery • LAD',
      description: 'Travels down the anterior interventricular groove from the LM bifurcation toward the cardiac apex.',
      clinical: 'Supplies the anterior ventricular septum and anterior LV wall via septal and diagonal branches.'
    },
    source: 'Kardiyak anatomi atlası, PDF p. 7'
  },
  lcx: {
    tr: {
      title: 'Sol sirkumfleks arter • LCX',
      description: 'LM bifurkasyonundan ayrılır; sol atriyum ile sol ventrikül arasındaki sol atriyoventriküler olukta arkaya döner.',
      clinical: 'Sol ventrikül yan duvarına marjinal dallar verir. Modelin dal dağılımı bireysel anatominin doğrulanmış karşılığı değildir.'
    },
    en: {
      title: 'Left circumflex artery • LCX',
      description: 'Originates from the LM bifurcation and courses along the left atrioventricular groove toward the posterior base.',
      clinical: 'Gives off obtuse marginal branches supplying the LV lateral free wall.'
    },
    source: 'Kardiyak anatomi atlası, PDF p. 7'
  },
  rca: {
    tr: {
      title: 'Sağ koroner arter • RCA',
      description: 'Sağ koroner sinüs duvarından çıkar; sağ atriyum ile sağ ventrikül arasındaki sağ atriyoventriküler oluk boyunca ilerler.',
      clinical: 'Ostiyum sağ koroner yaprakçık üzerinde değildir. Ana RCA ile RV yüzeyine inen akut marjinal dalları ayırt edin.'
    },
    en: {
      title: 'Right coronary artery • RCA',
      description: 'Arises from the right aortic sinus and travels along the right atrioventricular sulcus toward the cardiac crux.',
      clinical: 'Supplies the right ventricle, inferior LV wall, and in most patients gives rise to the posterior descending artery (PDA).'
    },
    source: 'Joshi et al., 2010, PMC2815286; mini atlas, PDF p. 7'
  },
  cs: {
    tr: {
      title: 'Koroner sinüs ana gövdesi • CS Trunk',
      description: 'İnferior atriyoventriküler olukta yer alan, miyokardiyal venöz kanın %75\'ini toplayıp Thebesian kapağı yoluyla sağ atriyuma boşaltan ana toplayıcı venöz kanaldır.',
      clinical: 'Ostiyumu Koch üçgeninin tabanında (inferior istmus) yer alır; CS sol AV bileşkenin parçasıdır. Biventriküler pacing (CRT) sol ventrikül lead yerleşimi ve elektrofizyolojik haritalama kateterleri için birincil vasküler giriş yoludur.'
    },
    en: {
      title: 'Coronary sinus main trunk • CS Trunk',
      description: 'The primary venous collector in the posterior atrioventricular groove that drains ~75% of cardiac venous blood into the right atrium via the Thebesian valve.',
      clinical: 'Its ostium sits at the base of Koch’s triangle (the inferior isthmus); the CS belongs to the left AV junction. Crucial vascular gateway for cardiac resynchronization therapy (CRT) lead delivery and EP mapping.'
    },
    source: 'Coronary sinus and cardiac venous anatomy, PDF p. 3; Ho et al., 2012, PDF pp. 2–3'
  },
  sa: {
    tr: {
      title: 'Sinoatriyal düğüm (SA) • Şematik',
      description: 'Sağ atriyum üst posterolateral duvarında, SVC giriş bileşkesinde (sulcus terminalis) yer alan birincil doğal pacemaker merkezidir.',
      clinical: 'Elektriksel uyarılar atriyal miyokard boyunca anatomik tercihli hatlarla (krista terminalis, fossa ovalis kenarları ve sol atriyuma Bachmann bandı) AV düğüme iletilir; histolojik olarak yalıtılmış özelleşmiş internodal traktlar yoktur. Not: Bu geometri atlas mesh\'i değil, şematik bir 3D çizimdir.'
    },
    en: {
      title: 'Sinoatrial node (SA) • Schematic',
      description: 'The primary cardiac pacemaker, located subepicardially at the junction of the superior vena cava and right atrium.',
      clinical: 'Impulses propagate across ordinary atrial myocardium along preferential anatomical routes (terminal crest, oval fossa rims, and Bachmann bundle to the left atrium); histologically specialized insulated internodal tracts do not exist. Note: This geometry is a schematic 3D illustration, not an atlas mesh.'
    },
    source: `${atlas}, PDF pp. 15–17; Ho et al., 2003, PDF p. 1`
  },
  bachmann: {
    modelType: 'schematic',
    tr: {
      title: 'Bachmann demeti • Şematik',
      description: 'Sağ ve sol atriyumun ön-üst çatısını birbirine bağlayan geniş subepikardiyal kas bandıdır. Çevre atriyal miyokardla devamlılık gösterir; yalıtılmış bir kablo değildir.',
      clinical: 'Bachmann bölgesi pacing lead’i sağ atriyumun üst anteroseptal bölgesine endokardiyal olarak yerleşir; epikardiyal bandın içine ilerletilmez. Floroskopik konum doğrudan demet yakalanmasını kanıtlamaz; yüzey EKG’si ve intrakardiyak elektrogramlarla değerlendirme gerekir.'
    },
    en: {
      title: 'Bachmann bundle • Schematic',
      description: 'A broad subepicardial muscular band connects the anterior-superior roofs of the right and left atria. It is continuous with surrounding atrial myocardium, not an insulated cable.',
      clinical: 'Bachmann bundle area pacing places an endocardial lead in the high right atrial anteroseptal region, not through the epicardial band. Fluoroscopic position does not prove direct bundle capture; surface ECG and intracardiac electrograms are needed for assessment.'
    },
    source: 'Fontenla et al., 2026, doi:10.1016/j.jaccas.2026.108795; PMC10637835'
  },
  av: {
    tr: {
      title: 'Atriyoventriküler düğüm (AV) • Şematik',
      description: 'Sağ atriyum septal duvarında, Koch üçgeninin apeksinde (Todaro tendonu, triküspit septal anulusu ve koroner sinüs ostiyumu arasında) yer alır.',
      clinical: 'Atriyumlardan ventriküllere geçişte fizyolojik gecikmeyi sağlar. İnferior uzantıların (yavaş yol) ve atriyal septum buttress\'ından gelen girdilerin (hızlı yol) apekste birleşmesiyle oluşur; Koch apeksine göre yeri bireyler arasında değişkendir. Yavaş yol ablasyonu septal istmusta, düğümün inferiorunda yapılır. Şematik çizimdir.'
    },
    en: {
      title: 'Atrioventricular node (AV) • Schematic',
      description: 'Located at the apex of the triangle of Koch, on the atrial face of the inferior pyramidal space, often on a fibrous plate roofing that space.',
      clinical: 'Provides physiological delay for ventricular filling. Formed by union of the inferior extensions (slow pathway) with septal inputs from the atrial buttress (fast pathway); its position relative to the Koch apex varies between individuals. Slow-pathway ablation is made in the septal isthmus, inferior to the node. Note: Schematic illustration.'
    },
    source: `${av}; ${koch2022}`
  },
  his: {
    tr: {
      title: 'His demeti & İleti dalları • Şematik',
      description: 'AV düğüm, mitral ve triküspit yaprakçıkları arasındaki fibröz devamlılığı (membranöz septum düzeyi) delerek dallanmayan His demetine dönüşür; infero-septal girinti sayesinde doğrudan müsküler septum krestine geçer ve aort kökünün inferior ucunda Sağ (RBB) ve Sol Demet Dalı (LBB) olarak ayrılır.',
      clinical: 'RBB moderator band ile RV apekse uzanır; LBB sol ventrikülde fasiküllere ayrılarak Purkinje ağı ile ventriküler senkron kasılmayı yönetir. Dallanmayan demetin uzunluğu ve septum krestine göre yeri değişkendir: His/LBB pacing ve TAVI sonrası AV blok riski için önemlidir. Şematik 3D modeldir.'
    },
    en: {
      title: 'Bundle of His & Purkinje system • Schematic',
      description: 'The AV node penetrates the fibrous continuity between the mitral and tricuspid leaflets (at the membranous septum) to become the non-branching His bundle; via the infero-septal recess it reaches the crest of the muscular septum and branches into RBB and LBB at the inferior extent of the aortic root.',
      clinical: 'RBB courses toward the moderator band; LBB arborizes into fascicles over the LV septum. The length of the non-branching bundle and its position relative to the septal crest vary, which matters for His/LBB pacing and post-TAVI AV block. Note: Schematic 3D illustration.'
    },
    source: `${av}; ${koch2022}`
  },
  fossa: {
    tr: {
      title: 'Fossa ovalis',
      description: 'İnteratriyal septumun ince, çökük membranıdır. Transseptal iğne buradan sol atriyuma geçer.',
      clinical: 'Non-koroner küspisin inferior ve posteriorundadır. Üst kenar vena kava süperiora, alt kenar vena kava inferiora bakar; anterosüperior (aortik) kenar aort köküne ve nonkoroner sinüse, anteroinferior kenar septal triküspit menteşesine ve koroner sinüs ostiyumuna, posterior kenar ise limbus ve sol atriyum serbest duvarına komşudur. Şematik membran.'
    },
    en: {
      title: 'Fossa ovalis',
      description: 'The thin depressed membrane of the interatrial septum. The transseptal needle crosses here into the left atrium.',
      clinical: 'It lies inferior and posterior to the non-coronary cusp. The superior rim faces the SVC, the inferior rim the IVC; the anterosuperior (aortic) rim abuts the aortic root and non-coronary sinus, the anteroinferior rim the septal tricuspid hinge and CS ostium, and the posterior rim the limbus and LA free wall. Schematic membrane.'
    },
    source: 'Fossa ovalis relations to the non-coronary cusp and tricuspid annulus'
  },
  mitral: {
    tr: {
      title: 'Mitral kapak • Sol AV kapak',
      description: 'Sol atriyumu sol ventriküle bağlayan iki yaprakçıklı (anterior ve posterior) atriyoventriküler kapaktır.',
      clinical: 'Atlas düğümü yalnız posterior yaprakçığı içerir. Ön yaprakçık, ölçülmüş anulusun boş yayına oturan şematik bir yelkendir. Korda yoktur.'
    },
    en: {
      title: 'Mitral valve • Left AV valve',
      description: 'Marks the left atrioventricular junction, connecting the left atrial vestibule to the ventricular inlet.',
      clinical: 'The atlas node contains only the posterior leaflet. The anterior leaflet is a schematic sail on the uncovered arc of the measured annulus. Chordae are not included.'
    },
    source: 'Ho et al., 2012, PDF p. 7; mini atlas, PDF pp. 38–39'
  },
  'mitral-posterior': {
    tr: {
      title: 'Posterior mitral yaprakçık • PML',
      description: 'Mitral kapağın mural yaprakçığıdır. Anulus çevresinin büyük bölümünü tutar. Serbest kenar klinikte P1, P2 ve P3 taraklarına ayrılır.',
      clinical: 'Atlas parçası tek posterior yaprakçıktır. Mitral görünümünde P1–P3 renkli, şematik bölgelerle gösterilir; sınırlar atlas segmentasyonu değildir.'
    },
    en: {
      title: 'Posterior mitral leaflet • PML',
      description: 'The mural leaflet of the mitral valve. It occupies most of the annular circumference. Its free edge is divided clinically into P1, P2 and P3 scallops.',
      clinical: 'The atlas contains one posterior leaflet. The Mitral view shows P1–P3 as colored schematic regions; boundaries are not atlas segmentations.'
    },
    source: 'Ho et al., 2012, PDF p. 7; mini atlas, PDF pp. 38–39'
  },
  'mitral-anterior': {
    tr: {
      title: 'Anterior mitral yaprakçık • AML · şematik',
      description: 'Aort kapağı ile fibröz devamlılığı olan ön yaprakçıktır. Anulus çevresinin kısa bir yayını, kapak alanının büyük bölümünü tutar.',
      clinical: 'Atlas düğümü yoktur. Parça, ölçülmüş anulusun posterior yaprakçığın karşı yayına oturan şematik bir yelkendir. Korda yoktur.'
    },
    en: {
      title: 'Anterior mitral leaflet • AML · schematic',
      description: 'The anterior leaflet is in fibrous continuity with the aortic valve. It takes a short arc of the annulus and most of the leaflet area.',
      clinical: 'The atlas has no anterior leaflet node. This part is a schematic sail on the annular arc opposite the posterior leaflet. Chordae are not included.'
    },
    source: 'Ho et al., 2012, PDF p. 7; mini atlas, PDF pp. 38–39'
  },
  tricuspid: {
    tr: {
      title: 'Triküspit kapak • Sağ AV kapak',
      description: 'Sağ atriyum ile sağ ventrikül arasındaki üç yaprakçıklı (anterior, posterior, septal) kapak aygıtıdır.',
      clinical: 'Atlas septal ve posterior yaprakçıkları içerir. Anterior yaprakçık, ölçülmüş anulusun boş yayına oturan şematik bir yelkendir. Septal menteşe Koch üçgeninin sınırıdır.'
    },
    en: {
      title: 'Tricuspid valve • Right AV valve',
      description: 'The right atrioventricular valve has septal, anterior and posterior leaflets with chordal attachments to the ventricular apparatus.',
      clinical: 'The atlas contains the septal and posterior leaflets. The anterior leaflet is a schematic sail on the uncovered arc of the measured annulus. The septal hinge is a landmark for Koch’s triangle.'
    },
    source: `${rv}; ${av}`
  },
  'tricuspid-septal': {
    tr: {
      title: 'Septal triküspit yaprakçık',
      description: 'Triküspit kapağın septal yaprakçığıdır. Menteşesi septum üzerindedir ve Koch üçgeninin bir kenarını oluşturur.',
      clinical: 'Atlas parçasıdır. Septal menteşe, AV düğüm ve His demetine en yakın yaprakçık kenarıdır. Korda yoktur.'
    },
    en: {
      title: 'Septal tricuspid leaflet',
      description: 'The septal leaflet of the tricuspid valve. Its hinge lies on the septum and forms one side of the triangle of Koch.',
      clinical: 'Atlas part. The septal hinge is the leaflet edge closest to the AV node and the bundle of His. Chordae are not included.'
    },
    source: `${rv}; ${av}`
  },
  'tricuspid-inferior': {
    tr: {
      title: 'Posterior triküspit yaprakçık',
      description: 'Triküspit kapağın diyafragmatik (inferior) yüzdeki yaprakçığıdır. Klinik ve cerrahi kullanımda posterior yaprakçık adıyla anılır.',
      clinical: 'Atlas düğümünün adı inferior yaprakçıktır; posterior yaprakçıkla aynı parçadır, dördüncü bir yaprakçık yoktur. Korda yoktur.'
    },
    en: {
      title: 'Posterior tricuspid leaflet',
      description: 'The tricuspid leaflet on the diaphragmatic (inferior) aspect. Clinical and surgical usage calls it the posterior leaflet.',
      clinical: 'The atlas node is named the inferior leaflet; it is the same leaflet as the posterior leaflet, not a fourth cusp. Chordae are not included.'
    },
    source: `${rv}; ${av}`
  },
  'tricuspid-anterior': {
    tr: {
      title: 'Anterior triküspit yaprakçık · şematik',
      description: 'Triküspit kapağın en geniş yaprakçığıdır. Anterosüperior anulus boyunca sağ ventrikül serbest duvarına uzanır.',
      clinical: 'Atlas yalnız septal ve posterior yaprakçıkları içerir. Bu parça, ölçülmüş anulusun boş yayına oturan şematik bir yelkendir. Korda yoktur.'
    },
    en: {
      title: 'Anterior tricuspid leaflet · schematic',
      description: 'The largest tricuspid leaflet. It runs along the anterosuperior annulus toward the right ventricular free wall.',
      clinical: 'The atlas contains only the septal and posterior leaflets. This part is a schematic sail on the uncovered arc of the measured annulus. Chordae are not included.'
    },
    source: `${rv}; ${av}`
  },
  lcc: {
    tr: {
      title: 'Sol koroner yaprakçık • LCC',
      description: 'Aort kapağının sol koroner yaprakçığıdır; sol koroner sinüs, komşu aort kökü duvarındaki genişlemedir.',
      clinical: 'Kaynak parça yaprakçıktır, sinüs duvarı değildir. LM ostiyumu sinüs duvarında yer alır.'
    },
    en: {
      title: 'Left coronary leaflet • LCC',
      description: 'The left coronary cusp of the aortic valve; the left coronary sinus is the adjacent aortic root dilation.',
      clinical: 'The source mesh is the valve cusp, not the sinus wall or coronary ostium.'
    },
    source: 'Joshi et al., 2010, PMC2815286'
  },
  rcc: {
    tr: {
      title: 'Sağ koroner yaprakçık • RCC',
      description: 'Aort kapağının sağ koroner yaprakçığıdır. RCA komşu sağ koroner sinüs duvarından doğar.',
      clinical: 'Yaprakçık ile sinüs aynı yapı değildir. Kaynak parça yaprakçık geometrisidir.'
    },
    en: {
      title: 'Right coronary leaflet • RCC',
      description: 'The right coronary cusp of the aortic valve. The RCA ostium arises from the adjacent right sinus wall.',
      clinical: 'The source part represents the valve leaflet, distinct from the aortic wall.'
    },
    source: 'Nasr & El Tahlawi, 2018, PMC6172585'
  },
  ncc: {
    tr: {
      title: 'Nonkoroner yaprakçık • NCC',
      description: 'Aort kapağının nonkoroner yaprakçığıdır. Komşu sinüsten olağan anatomide koroner arter çıkmaz.',
      clinical: 'İnteratrial septum ve membranöz septum ile yakın komşuluktadır.'
    },
    en: {
      title: 'Non-coronary leaflet • NCC',
      description: 'The non-coronary cusp of the aortic valve. In typical anatomy, no coronary artery arises from its sinus.',
      clinical: 'Closely related to the membranous septum and interatrial septum.'
    },
    source: 'Joshi et al., 2010, PMC2815286'
  },
  gcv: {
    tr: {
      title: 'Büyük kardiyak ven • GCV (Anterior & Sol AV dalı)',
      description: 'Apeks ve anterior interventriküler olukta LAD komşuluğunda başlar; sol AV oluğa (LCx komşuluğuna) kıvrılarak Vieussens kapağı seviyesinde koroner sinüse devam eder.',
      clinical: 'Sol anterior ve lateral ventrikül duvarının venöz drenajını sağlar. CRT lead implantasyonunda anterolateral/lateral venöz hedef sunar.'
    },
    en: {
      title: 'Great cardiac vein • GCV (Anterior & circumflex branch)',
      description: 'Originates at the cardiac apex in the anterior interventricular groove alongside the LAD, then curves into the left AV groove to continue as the coronary sinus at the valve of Vieussens.',
      clinical: 'Drains the anterior and lateral LV myocardium; provides critical anterolateral venous access for CRT pacing leads.'
    },
    source: 'Ho et al., 2012, PDF p. 3'
  },
  mcv: {
    tr: {
      title: 'Orta kardiyak ven • MCV (Posterior interventriküler dal)',
      description: 'Apeksten başlayarak inferior (posterior) interventriküler olukta PDA ile birlikte bazale doğru uzanır ve koroner sinüs ostiyumu yakınına dökülür.',
      clinical: 'İnferior sol ventrikül duvarı ve posterior interventriküler septumun venöz drenajını sağlar; posteroseptal elektrofizyolojik ablasyonda anatomik kılavuzdur.'
    },
    en: {
      title: 'Middle cardiac vein • MCV (Posterior interventricular branch)',
      description: 'Ascends in the posterior interventricular sulcus alongside the posterior descending artery to drain into the terminal coronary sinus near its ostium.',
      clinical: 'Drains the diaphragmatic LV wall and posterior septum; serves as an anatomical landmark in posteroseptal arrhythmia ablation.'
    },
    source: 'Coronary sinus and cardiac venous anatomy, PDF pp. 4–5'
  },
  piv: {
    tr: {
      title: 'Sol ventrikül posterior veni • PVLV / PIV',
      description: 'Sol ventrikülün serbest diyafragmatik/inferolateral duvarı üzerinden yükselerek koroner sinüse dökülen geniş venöz daldır (Vena posterior ventriculi sinistri).',
      clinical: 'Kardiyak resenkronizasyon tedavisinde (CRT) sol ventrikül epikardiyal pacing lead’i için en sık tercih edilen primer venöz kanaldır.'
    },
    en: {
      title: 'Posterior vein of left ventricle • PVLV / PIV',
      description: 'Ascends across the inferolateral/posterior wall of the left ventricle to drain directly into the coronary sinus.',
      clinical: 'Primary anatomical conduit frequently targeted for left ventricular lead placement in cardiac resynchronization therapy (CRT).'
    },
    source: 'Coronary sinus and cardiac venous anatomy, PDF pp. 3–5; Ho et al., 2012'
  },
  'cardiac-veins': {
    tr: {
      title: 'Kardiyak venler ağı (Koroner venöz sistem)',
      description: 'Kalbin venöz drenaj ağı; koroner sinüs ana gövdesi (CS), büyük kardiyak ven (GCV), orta kardiyak ven (MCV) ve ventriküler posterior venlerden (PVLV) oluşur.',
      clinical: 'Venöz dalların sayısı, çapı ve dallanma açıları kişiden kişiye yüksek varyasyon gösterir; CRT öncesi venografi ile haritalanır.'
    },
    en: {
      title: 'Cardiac venous system (Coronary venous network)',
      description: 'The cardiac venous network comprising the coronary sinus trunk (CS), great cardiac vein (GCV), middle cardiac vein (MCV), and posterior ventricular tributaries (PVLV).',
      clinical: 'Branch topology, caliber, and take-off angles show high individual variation; evaluated pre-procedurally by occlusive venography.'
    },
    source: 'Coronary sinus and cardiac venous anatomy, PDF pp. 3–5'
  },
  pv: {
    tr: {
      title: 'Pulmoner venler (4 ana pulmoner ven ostiyumu)',
      description: 'Akciğerlerden oksijenlenmiş kanı sol atriyumun posterior duvarına ileten dört ana vendir: LSPV, LIPV, RSPV, RIPV.',
      clinical: 'Ven ostiyumları etrafındaki miyokardiyal kılıflar atriyal fibrilasyon tetikleyicilerinin ana kaynağıdır; geniş antral izolasyon (PVI/WACA) uygulanır.'
    },
    en: {
      title: 'Pulmonary veins (Four pulmonary vein ostia)',
      description: 'Four pulmonary veins (LSPV, LIPV, RSPV, RIPV) delivering oxygenated blood from the pulmonary capillary beds to the posterior left atrium.',
      clinical: 'Myocardial sleeves extending onto the veno-atrial junctions are the primary source of ectopic triggers for atrial fibrillation.'
    },
    source: 'Ho et al., 2012, PDF pp. 2–3'
  },
  lspv: {
    tr: {
      title: 'Sol süperior pulmoner ven • LSPV',
      description: 'Sol akciğerin üst lobundan oksijenlenmiş kanı sol atriyumun posterosüperior duvarına iletir. Ağzının hemen önünde Coumadin ridge (sol lateral ridge) ve sol atriyal apendiks ağzı bulunur.',
      clinical: 'Atriyal fibrilasyon (AF) kateter ablasyonunda aritmojenik tetikleyici odakların en sık izlendiği ostiyumdur; geniş antral dairesel ablasyon (WACA) ile izole edilir.'
    },
    en: {
      title: 'Left superior pulmonary vein • LSPV',
      description: 'Drains oxygenated blood from the left upper lung lobe into the posterosuperior left atrium. The left lateral ridge (Coumadin ridge) and the appendage orifice lie just anterior to its ostium.',
      clinical: 'Most common site of arrhythmogenic triggers in atrial fibrillation; targeted by wide antral circumferential ablation (WACA).'
    },
    source: 'Ho et al., 2012, PDF pp. 2–3'
  },
  lipv: {
    tr: {
      title: 'Sol inferior pulmoner ven • LIPV',
      description: 'Sol akciğerin alt lobundan gelen venöz kanı sol atriyumun arka-alt duvarına boşaltır.',
      clinical: 'Arkasında özofagus ve inen torasik aort bulunur; izolasyonda özofagus ısı takibi ve enerji titrasyonu gerekir.'
    },
    en: {
      title: 'Left inferior pulmonary vein • LIPV',
      description: 'Drains the left lower lung lobe into the posteroinferior aspect of the left atrium.',
      clinical: 'The esophagus and the descending thoracic aorta lie behind it; esophageal temperature monitoring and energy titration are needed during isolation.'
    },
    source: 'Ho et al., 2012, PDF pp. 2–3'
  },
  rspv: {
    tr: {
      title: 'Sağ süperior pulmoner ven • RSPV',
      description: 'Sağ akciğer üst ve orta lobundan gelen kanı sol atriyum arka çatısının sağ sınırına iletir.',
      clinical: 'Süperior vena kava ve sağ frenik sinir ile çok yakın anterior komşuluk gösterir. Balon kriyoablasyon sırasında sağ frenik sinir hasarını önlemek için sürekli diyafram uyarımı (pacing) ile monitörizasyon zorunludur.'
    },
    en: {
      title: 'Right superior pulmonary vein • RSPV',
      description: 'Drains the right upper and middle lobes into the right-superior aspect of the posterior left atrium.',
      clinical: 'Intimately related anteriorly to the superior vena cava and right phrenic nerve; diaphragmatic pacing is mandatory during cryoballoon ablation to avoid phrenic palsy.'
    },
    source: 'Ho et al., 2012, PDF pp. 2–3; ACC/HRS guidelines'
  },
  ripv: {
    tr: {
      title: 'Sağ inferior pulmoner ven • RIPV',
      description: 'Sağ akciğer alt lobundan sol atriyumun tabanına dökülen en inferomedial pulmoner vendir.',
      clinical: 'Fossa ovalis ve interatriyal septumun hemen posteriorunda seyreder; transseptal ponksiyon iğnesinin posteriora fazla yönelmesi durumunda potansiyel yaralanma riski taşır.'
    },
    en: {
      title: 'Right inferior pulmonary vein • RIPV',
      description: 'Enters the most inferior and medial aspect of the posterior left atrial wall from the right lower lung lobe.',
      clinical: 'Located directly posterior to the fossa ovalis and interatrial septum; caution is required during transseptal puncture to avoid posterior wall trajectory.'
    },
    source: 'Ho et al., 2012, PDF pp. 2–3'
  },
  septal: {
    tr: {
      title: 'Septal koroner dallar',
      description: 'LAD\'den dik açıyla ayrılarak interventriküler septumu perfore eden arteriyel dallardır.',
      clinical: 'İnterventriküler septumun anterior üçte ikisini ve iletim sisteminin bir bölümünü besler.'
    },
    en: {
      title: 'Septal perforating branches',
      description: 'Branches arising at right angles from the LAD penetrating the interventricular septum.',
      clinical: 'Supply the anterior two-thirds of the ventricular septum and proximal conduction bundles.'
    },
    source: 'ACC/AHA coronary definitions, 2014'
  },
  rpl: {
    tr: {
      title: 'Sağ posterolateral dal • RPL',
      description: 'Sağ koroner sistemin crux cordis sonrasında sol ventrikül diyafram yüzeyine verdiği daldır.',
      clinical: 'Sağ koroner dominansı gösteren anatomi durumlarında inferior LV duvarını besler.'
    },
    en: {
      title: 'Right posterolateral branch • RPL',
      description: 'Distal branch of the dominant RCA continuing past the crux over the posterior left ventricular surface.',
      clinical: 'Supplies the diaphragmatic surface of the left ventricle in right-dominant coronary systems.'
    },
    source: 'ACC/AHA coronary definitions, 2014'
  },
  pda: {
    tr: {
      title: 'Posterior inen arter • PDA',
      description: 'Sağ dominant dolaşımda RCA\'nın crux cordis düzeyinde verdiği dal; inferior interventriküler olukta orta kardiyak venle birlikte apekse doğru iner.',
      clinical: 'İnferior septal perforatörlerle septumun inferior üçte birini ve inferior LV duvarını besler. LAO kranial görüntüde crux ve PDA ayrışır; SVG-PDA greftinin distal anastomozu bu daldadır.'
    },
    en: {
      title: 'Posterior descending artery • PDA',
      description: 'Branch of the dominant RCA at the crux cordis, running in the inferior interventricular groove with the middle cardiac vein toward the apex.',
      clinical: 'Supplies the inferior third of the septum through inferior septal perforators and the inferior LV wall. LAO cranial opens the crux and the PDA; the distal anastomosis of the SVG-PDA graft lies on it.'
    },
    source: 'ACC/AHA coronary definitions, 2014'
  },
  brachiocephalic: {
    tr: {
      title: 'Brakiyosefalik trunkus (innominat arter) · şematik',
      description: 'Arkusun üst yüzünden çıkan ilk ve en kalın daldır (yaklaşık 12 mm). Yukarı, sağa ve hafif arkaya yaklaşık 4–5 cm seyreder; sağ sternoklaviküler eklemin arkasında sağ subklavyen ve sağ ana karotis artere ayrılır.',
      clinical: 'Sağ radiyal yoldan koroner anjiyografide kateter subklavyen ve brakiyosefalik trunkustan geçerek asendan aorta ulaşır; trunkus kıvrımı kateter yönlendirmesini zorlaştırabilir. Trunkus bifurkasyonunu RAO 20–30° açar. Atlasta düğüm yoktur: ölçülmüş arkus duvarına oturtulmuş öğretim geometrisidir.'
    },
    en: {
      title: 'Brachiocephalic trunk (innominate artery) · schematic',
      description: 'First and largest branch from the superior surface of the arch (about 12 mm). Runs up, to the right and slightly back for about 4–5 cm and divides behind the right sternoclavicular joint into the right subclavian and right common carotid arteries.',
      clinical: 'From the right radial approach the catheter passes the subclavian artery and the brachiocephalic trunk to reach the ascending aorta; tortuosity here makes catheter steering harder. RAO 20–30° opens the trunk bifurcation. The atlas has no node: teaching geometry seated on the measured arch wall.'
    },
    source: "Gray's Anatomy, 42nd ed. (aortic arch and its branches); şematik öğretim geometrisi / schematic teaching geometry"
  },
  rcca: {
    tr: {
      title: 'Sağ ana karotis arter · şematik',
      description: 'Brakiyosefalik trunkusun dalıdır; boyunda trakea ve tiroidin yanında yukarı çıkar ve genellikle C3–C4 düzeyinde iç ve dış karotise ayrılır.',
      clinical: 'Sağ karotis anjiyografi ve stentlemede brakiyosefalik trunkus üzerinden selektif kanülasyon gerekir. Şematik kök, boyun tabanında kesik uçla gösterilir.'
    },
    en: {
      title: 'Right common carotid artery · schematic',
      description: 'Branch of the brachiocephalic trunk; ascends in the neck beside the trachea and thyroid and usually divides at C3–C4 into the internal and external carotid arteries.',
      clinical: 'Right carotid angiography and stenting need selective cannulation through the brachiocephalic trunk. The schematic stump ends with a cut at the root of the neck.'
    },
    source: "Gray's Anatomy, 42nd ed. (aortic arch and its branches); şematik öğretim geometrisi / schematic teaching geometry"
  },
  rsca: {
    tr: {
      title: 'Sağ subklavyen arter · şematik',
      description: 'Brakiyosefalik trunkusun lateral dalıdır; plevra kubbesinin üzerinden laterale kıvrılarak birinci kaburganın dış kenarında aksiller artere devam eder. Vertebral, internal torasik (RIMA), tiroservikal ve kostoservikal dalları verir.',
      clinical: 'Sağ radiyal girişte kateterin ilk geçtiği büyük damardır. Aberran sağ subklavyen arter (arteria lusoria) arkusun son dalı olarak sol subklavyenin distalinden çıkar ve radiyal girişi zorlaştırır.'
    },
    en: {
      title: 'Right subclavian artery · schematic',
      description: 'Lateral branch of the brachiocephalic trunk; arches laterally over the pleural cupula and continues as the axillary artery at the outer border of the first rib. Gives the vertebral, internal thoracic (RIMA), thyrocervical and costocervical branches.',
      clinical: 'The first large vessel the catheter crosses from the right radial approach. An aberrant right subclavian artery (arteria lusoria) arises as the last arch branch distal to the left subclavian and complicates radial access.'
    },
    source: "Gray's Anatomy, 42nd ed. (aortic arch and its branches); şematik öğretim geometrisi / schematic teaching geometry"
  },
  lcca: {
    tr: {
      title: 'Sol ana karotis arter · şematik',
      description: 'Arkusun ikinci dalıdır; doğrudan arkusun üst yüzünden, brakiyosefalik trunkusun hemen solundan ve arkasından çıkar ve boyunda yukarı çıkar.',
      clinical: 'En sık arkus varyantında (yaklaşık %10–25) brakiyosefalik trunkus ile ortak kökten ya da trunkustan çıkar ("bovin arkus"; sığır arkusuna benzemediği için yanlış bir adlandırmadır); bu durum sol karotis kanülasyonunu zorlaştırır. Arkusu açmak için LAO 30–45° kullanılır.'
    },
    en: {
      title: 'Left common carotid artery · schematic',
      description: 'Second branch of the arch; arises directly from its superior surface just left of and behind the brachiocephalic trunk and ascends in the neck.',
      clinical: 'In the commonest arch variant (about 10–25%) it shares a common origin with, or arises from, the brachiocephalic trunk ("bovine arch", a misnomer: it does not resemble the bovine arch), which makes left carotid cannulation harder. LAO 30–45° opens the arch.'
    },
    source: "Gray's Anatomy, 42nd ed. (aortic arch and its branches); şematik öğretim geometrisi / schematic teaching geometry"
  },
  lsca: {
    tr: {
      title: 'Sol subklavyen arter · şematik',
      description: 'Arkusun üçüncü ve en distal dalıdır; arkusun sol arka kesiminden çıkar, yukarı ve laterale seyreder. Vertebral arter, internal torasik arter (LIMA), tiroservikal ve kostoservikal trunkusları verir.',
      clinical: 'LIMA greftinin kaynağıdır: proksimal sol subklavyen darlığı LIMA-LAD greftinde koroner-subklavyen çalma sendromuna yol açabilir. Sol radiyal girişte kateter bu daldan arkusa geçer.'
    },
    en: {
      title: 'Left subclavian artery · schematic',
      description: 'Third and most distal arch branch; arises from the left posterior part of the arch and runs up and laterally. Gives the vertebral artery, the internal thoracic artery (LIMA) and the thyrocervical and costocervical trunks.',
      clinical: 'Source of the LIMA graft: a proximal left subclavian stenosis can cause coronary-subclavian steal in a LIMA-LAD graft. From the left radial approach the catheter enters the arch through it.'
    },
    source: "Gray's Anatomy, 42nd ed. (aortic arch and its branches); şematik öğretim geometrisi / schematic teaching geometry"
  },
  'moderator-band': {
    tr: {
      title: 'Moderatör bant (septomarjinal bant) · şematik',
      description: 'Septumdaki septomarjinal trabekülasyondan ayrılıp RV boşluğunu geçerek serbest duvardaki anterior papiller kasın tabanına uzanan kas demeti. İçinde sağ dal (RBB) taşır; RV\'nin giriş bölümünü trabeküllü apikal bölümden ayıran işarettir. Sol ventrikülde karşılığı yoktur: ekoda sağ ventrikülü tanımada kullanılır.',
      clinical: 'A4C\'de RV apeksine yakın kalın bir bant olarak görülür; trombüs, tümör veya hipertrofi ile karışabilir. Sağ dal bu bantla anterior papiller kasa ulaştığı için bant çevresindeki hasar sağ dal bloğuna yol açabilir. RV apeks ve septum elektrot yerleşiminde ve RV kaynaklı (moderatör bant) ventriküler aritmilerde nirengi noktasıdır. Atlasta ayrı düğüm yoktur: ölçülmüş RBB yolu boyunca, septal girişten anterior papiller kas tabanına çizilmiş öğretim geometrisidir.'
    },
    en: {
      title: 'Moderator band (septomarginal band) · schematic',
      description: 'The muscle bundle that leaves the septomarginal trabeculation on the septum and crosses the RV cavity to the base of the anterior papillary muscle on the free wall. It carries the right bundle branch and marks the border between the RV inlet and the trabeculated apical part. The LV has no counterpart: on echo it helps identify the morphological right ventricle.',
      clinical: 'In the A4C it shows as a thick band near the RV apex and can be mistaken for thrombus, tumour or hypertrophy. Because the right bundle reaches the anterior papillary muscle through it, damage around the band can cause right bundle branch block. A landmark for RV apical and septal lead placement and for ventricular arrhythmias arising from the moderator band. The atlas has no separate node: teaching geometry drawn along the measured RBB path from the septal insertion to the anterior papillary base.'
    },
    source: 'Ho and Nihoyannopoulos, Anatomy, echocardiography, and normal right ventricular dimensions, Heart 2006;92(Suppl 1):i2-i13'
  },
  'rv-papillary': {
    tr: {
      title: 'RV papiller kasları',
      description: 'Triküspit kapak yaprakçıklarına korda tendinea ile bağlanan sağ ventrikül kas yapılarıdır (anterior, posterior, septal).',
      clinical: 'Anterior papiller kas moderator band ile ilişkilidir; ventrikül geometrisi ve kapak koaptasyonunda rol oynar.'
    },
    en: {
      title: 'RV papillary muscles',
      description: 'Muscular projections within the right ventricle supporting the tricuspid valve leaflets via chordae tendineae.',
      clinical: 'The anterior papillary muscle receives the moderator band carrying the right bundle branch.'
    },
    source: 'Anatomy for right ventricular lead implantation, PDF p. 2'
  },
  'lv-papillary': {
    tr: {
      title: 'LV papiller kasları',
      description: 'Mitral kapağı destekleyen anterolateral ve posteromedial sol ventrikül papiller kaslarıdır.',
      clinical: 'Ventriküler kontraksiyon sırasında mitral yaprakçıkların sol atriyuma prolabe olmasını engeller.'
    },
    en: {
      title: 'LV papillary muscles',
      description: 'Anterolateral and posteromedial muscular pillars inside the left ventricle supporting the mitral valve.',
      clinical: 'Prevent systolic prolapse of mitral leaflets into the left atrium during ventricular ejection.'
    },
    source: `${atlas}, PDF pp. 38–39`
  },
  'pulmonary-valve': {
    tr: {
      title: 'Pulmoner kapak • RV çıkışı',
      description: 'Sağ ventrikül çıkış yolu ile pulmoner trunkus arasındaki üç semilunar yaprakçıklı kapaktır.',
      clinical: 'Aort kapağının anteriorunda ve süperiorunda yer alır; aralarında musküler infundibulum bulunur.'
    },
    en: {
      title: 'Pulmonary valve • RV outlet',
      description: 'A trileaflet semilunar valve separating the right ventricular outflow tract from the pulmonary trunk.',
      clinical: 'Located anterior and superior to the aortic valve, separated by a complete muscular infundibulum.'
    },
    source: 'Anatomy for right ventricular lead implantation, PDF p. 2'
  },
  micro: {
    tr: {
      title: 'Miyokard • Kavramsal mikroyapı',
      description: 'Çalışan kardiyomiyositler ve özelleşmiş ileti hücreleri birbiriyle bağlantılı doku mimarisini oluşturur.',
      clinical: 'Bu şema bir doku kesiti veya histoloji örneği değildir; kavramsal hücresel organizasyonu göstermek amacıyla tasarlanmıştır.'
    },
    en: {
      title: 'Myocardium • Conceptual micro view',
      description: 'Working cardiac myocytes and specialized conduction myocytes form distinct, connected tissue systems.',
      clinical: 'This enlarged diagram is not histology or a measured fiber field. Designed as an educational conceptual visualization.'
    },
    source: 'Ho et al., 2003, PDF pp. 4–5; Ho et al., 2012, PDF p. 6'
  },
  icns: {
    tr: {
      title: 'İntrinsik kardiyak otonom sinir sistemi • ICNS',
      description: 'Kalbin epikardiyal yağ yastıkçıkları içine gömülü ganglionlu pleksuslar (GP) ve subpleksuslardan (sGP) oluşan lokal nöral ağdır. Sempatik ve parasempatik otonomik lifler kalbi regüle eder.',
      clinical: 'Pauza ve ark. insan kalbinde 7 epikardiyal ganglionlu subpleksus (sGP) tanımlamıştır. Elektrofizyolojide kardiyonöroablasyon (CNA) ile SA düğüm (RSGP / SVC-Ao) ve AV düğüm (P-IS GP / IVC-LA / crux cordis) seçici olarak vagal denervasyona uğratılarak vazovagal senkop ve fonksiyonel bradiaritmiler tedavi edilir.'
    },
    en: {
      title: 'Intrinsic cardiac autonomic nervous system • ICNS',
      description: 'A local neural network of ganglionated plexuses (GPs) and subplexuses (sGPs) embedded within epicardial fat pads. Both sympathetic and parasympathetic autonomic inputs regulate cardiac electrophysiology.',
      clinical: 'Pauza et al. delineated 7 human epicardiac ganglionated subplexuses (sGPs). In clinical electrophysiology, cardioneuroablation (CNA) selectively targets the SA node (RSGP / SVC-Ao fat pad) or AV node (P-IS GP / crux cordis fat pad) to treat vasovagal syncope and functional bradyarrhythmias without permanent pacemaker implantation.'
    },
    source: 'Aksu T, Gupta D, Pauza DH. Anatomy and Physiology of Intrinsic Cardiac Autonomic Nervous System. JACC: Case Reports 2021;3(4):625–629 (Da Vinci Anatomy Card #2); Pauza DH et al., Anat Rec 2000;259:353–382.'
  },
  vrasgp: {
    tr: {
      title: 'Ventral sağ atriyal subpleksus • VRAsGP',
      description: 'Sağ atriyumun ön (ventral) yüzünde yer alır; SVC-RA bileşkesinden sinüs düğümüne lifler verir ve ventral interatriyal krest üzerinden sol atriyuma uzanarak VLAsGP ile birleşir.',
      clinical: 'Sinüs düğümünün ön innervasyonunu sağlar. Ventral yağ yastıkçığı ablasyonunda sinüs hızı artışı (kronotropik yanıt) gözlenir.'
    },
    en: {
      title: 'Ventral right atrial subplexus • VRAsGP',
      description: 'Located on the ventral (anterior) surface of the right atrium; sends fibers to the SA node and extends across the ventral interatrial crest toward the left atrium to merge with VLAsGP.',
      clinical: 'Innervates the anterior aspect of the sinus node and ventral RA. Ablation or high-frequency stimulation triggers marked positive/negative chronotropic changes.'
    },
    source: 'Aksu T, Gupta D, Pauza DH. JACC: Case Reports 2021;3(4):625–629; Pauza DH et al., Anat Rec 2000;259:353–382.'
  },
  vlasgp: {
    tr: {
      title: 'Ventral sol atriyal subpleksus • VLAsGP',
      description: 'Sol atriyumun ön (ventral) yüzeyinde, süperior ve inferior kısımlarda yayılır; interatriyal oluk üzerinde VRAsGP ile anastomozlaşır.',
      clinical: 'Sol atriyum ön duvarı ve Bachmann demeti bölgesini innerve eder. Atriyal fibrilasyon ve organize atriyal aritmilerde otonomik modülasyon sağlar.'
    },
    en: {
      title: 'Ventral left atrial subplexus • VLAsGP',
      description: 'Distributed across the ventral (anterior) surface of the left atrium, communicating with the VRAsGP across the ventral interatrial crest.',
      clinical: 'Innervates the anterior left atrial wall and Bachmann bundle region, contributing to local autonomic modulation in atrial fibrillation.'
    },
    source: 'Aksu T, Gupta D, Pauza DH. JACC: Case Reports 2021;3(4):625–629; Pauza DH et al., Anat Rec 2000;259:353–382.'
  },
  ldsgp: {
    tr: {
      title: 'Sol dorsal subpleksus • LDsGP',
      description: 'Sol atriyumun arka (dorsal) yüzünde, sol pulmoner venler (LSPV/LIPV) ile sol atriyoventriküler oluk (koroner sulkus) arasında ve sol ventrikül arka yüzeyine doğru uzanır.',
      clinical: 'Marshall ligamenti / veni ve sol pulmoner ven antrumu ile yakın komşudur. Kardiyonöroablasyonda sol süperior GP (LSGP) hedefi ile çakışır; AF tetikleyicilerinde kritik rol oynar.'
    },
    en: {
      title: 'Left dorsal subplexus • LDsGP',
      description: 'Located on the dorsal (posterior) surface of the left atrium, coursing between the left pulmonary veins and the left AV groove toward the dorsal LV.',
      clinical: 'Closely associated with the ligament of Marshall and the LSPV antrum (superior left GP / LSGP). Key target during cardioneuroablation and AF trigger elimination.'
    },
    source: 'Aksu T, Gupta D, Pauza DH. JACC: Case Reports 2021;3(4):625–629; Pauza DH et al., Anat Rec 2000;259:353–382.'
  },
  mdsgp: {
    tr: {
      title: 'Orta dorsal subpleksus • MDsGP',
      description: 'Sol atriyumun arka-üst yüzeyinde başlar, interatriyal oluk (Waterston oluğu) boyunca crux cordise ve ventriküllerin arka yüzüne uzanır.',
      clinical: 'Crux cordis bölgesinde AV düğüm innervasyonunun ana ileticisidir. İnferior interatriyal GP (P-IS GP) ile birlikte AV düğüm iletiminin (dromotropi) kontrolünde birincil role sahiptir.'
    },
    en: {
      title: 'Middle dorsal subplexus • MDsGP',
      description: 'Extends from the posterosuperior left atrium along the dorsal interatrial groove (Waterston groove) to the crux cordis and the dorsal ventricular surface.',
      clinical: 'Major conduit to the crux cordis and AV nodal region. Together with the inferior interatrial septal GP (P-IS GP), it exerts potent negative dromotropic control.'
    },
    source: 'Aksu T, Gupta D, Pauza DH. JACC: Case Reports 2021;3(4):625–629; Pauza DH et al., Anat Rec 2000;259:353–382.'
  },
  drasgp: {
    tr: {
      title: 'Dorsal sağ atriyal subpleksus • DRAsGP',
      description: 'SVC arka kökü, sağ atriyum arka-üst yüzeyi ve interatriyal septum üzerinde yer alır; sinüs düğümü bölgesinin arka tarafına ve sağ aurikulaya dallar verir.',
      clinical: 'Klinik elektrofizyolojideki RSGP (SVC-Ao yağ yastıkçığı / süperior sağ atriyal GP) ile doğrudan ilişkilidir; sinüs düğümünün en güçlü parasempatik kontrol noktasıdır.'
    },
    en: {
      title: 'Dorsal right atrial subplexus • DRAsGP',
      description: 'Situated at the dorsal root of the SVC, dorsal posterosuperior RA, and interatrial septum; sends branches to the posterior SA node region and RAA.',
      clinical: 'Directly corresponds to the clinical RSGP (SVC-Ao fat pad / superior right atrial GP); serves as the primary gateway for vagal cardioinhibitory input to the sinus node.'
    },
    source: 'Aksu T, Gupta D, Pauza DH. JACC: Case Reports 2021;3(4):625–629; Pauza DH et al., Anat Rec 2000;259:353–382.'
  },
  rcsgp: {
    tr: {
      title: 'Sağ koroner subpleksus • RCsGP',
      description: 'Sağ atriyoventriküler olukta, sağ koroner arter (RCA) boyunca seyreder; sağ atriyum alt duvarı, triküspit anülüsü ve RV inferior miyokardını innerve eder.',
      clinical: 'İnferior duvar miyokard enfarktüslerinde vagal hiperaktivite (Bezold–Jarisch refleksi) ve bradikardi/hipotansiyona aracılık eden lifleri taşır.'
    },
    en: {
      title: 'Right coronary subplexus • RCsGP',
      description: 'Courses along the right atrioventricular sulcus alongside the right coronary artery (RCA); innervates the right AV junction and inferior RV myocardium.',
      clinical: 'Carries afferent and efferent vagal fibers involved in the Bezold–Jarisch reflex during inferior myocardial infarction.'
    },
    source: 'Aksu T, Gupta D, Pauza DH. JACC: Case Reports 2021;3(4):625–629; Pauza DH et al., Anat Rec 2000;259:353–382.'
  },
  lcsgp: {
    tr: {
      title: 'Sol koroner subpleksus • LCsGP',
      description: 'Sol atriyoventriküler olukta, sirkumfleks arter (LCx) ve koroner sinüs boyunca uzanır; sol atriyum lateral duvarı ve mitral anülüsü çevreler.',
      clinical: 'Koroner sinüs ve mitral istmus içinden yapılan ablasyonlarda etkilenir; pulmoner venler ve sol atriyal miyokardın otonom tonusunu modüle eder.'
    },
    en: {
      title: 'Left coronary subplexus • LCsGP',
      description: 'Courses along the left atrioventricular sulcus alongside the circumflex branch (LCx) and coronary sinus; encircles the lateral LA and mitral annulus.',
      clinical: 'Crossed during coronary sinus and mitral isthmus catheter ablation; modulates autonomic tone to the pulmonary veins and lateral left atrium.'
    },
    source: 'Aksu T, Gupta D, Pauza DH. JACC: Case Reports 2021;3(4):625–629; Pauza DH et al., Anat Rec 2000;259:353–382.'
  },
  rsgp: {
    tr: {
      title: 'Süperior sağ atriyal GP • RSGP (SVC-Ao yağ yastıkçığı)',
      description: 'SVC medial yüzü ile aort kökü arasında, sağ atriyum tavanındaki epikardiyal yağ yastıkçığı içinde yer alan ganglion kümesidir.',
      clinical: 'Kardiyonöroablasyon (CNA) için sinüs düğümünün primer vagal frenidir. HFS ile uyarılması sinüs arresti veya derin bradikardi yapar; ablasyonu sinüs hızını seçici olarak artırır (AV iletimi etkilenmez).'
    },
    en: {
      title: 'Superior right atrial GP • RSGP (SVC-Ao fat pad)',
      description: 'Ganglionated cluster embedded in the epicardial fat pad situated between the medial SVC and aortic root on the right atrial roof.',
      clinical: 'Primary vagal target for sinus node regulation during cardioneuroablation (CNA). HFS causes profound sinus arrest; ablation selectively increases sinus rate without affecting AV nodal conduction.'
    },
    source: 'Aksu T, Gupta D, Pauza DH. JACC: Case Reports 2021;3(4):625–629 (Da Vinci Anatomy Card #2).'
  },
  pisgp: {
    tr: {
      title: 'İnferior sağ atriyal / Crux cordis GP • P-IS GP (IVC-LA yağ yastıkçığı)',
      description: 'IVC, koroner sinüs (CS) ostiyumu ve sol atriyum arka-alt duvarının crux cordiste birleştiği bölgedeki yağ yastıkçığı içinde yer alır.',
      clinical: 'AV düğümün primer vagal frenidir. HFS uyarısı yüksek dereceli AV blok oluşturur; ablasyonu fonksiyonel AV blokları ve kardiyoinhibituvar vazovagal senkopu önler.'
    },
    en: {
      title: 'Posterior interatrial septal / Crux cordis GP • P-IS GP (IVC-LA fat pad)',
      description: 'Ganglionated cluster located in the epicardial fat pad at the crux cordis, near the junction of the IVC, CS ostium, and inferoposterior interatrial groove.',
      clinical: 'Primary vagal brake on the AV node. HFS triggers high-grade AV block; catheter ablation abolishes vagally mediated AV block and shortens Wenckebach cycle length.'
    },
    source: 'Aksu T, Gupta D, Pauza DH. JACC: Case Reports 2021;3(4):625–629 (Da Vinci Anatomy Card #2).'
  }
};

export const structures = new Proxy({}, {
  get(target, prop) {
    const raw = rawStructures[prop];
    if (!raw) return undefined;
    const loc = raw[currentLang] || raw.tr || raw.en || {};
    return {
      title: loc.title || raw.title || '',
      description: loc.description || raw.description || '',
      clinical: loc.clinical || raw.clinical || '',
      source: raw.source || '',
      modelType: raw.modelType
    };
  },
  has(target, prop) {
    return prop in rawStructures;
  },
  ownKeys() {
    return Reflect.ownKeys(rawStructures);
  },
  getOwnPropertyDescriptor(target, prop) {
    if (prop in rawStructures) {
      return { configurable: true, enumerable: true, value: this.get(target, prop) };
    }
    return undefined;
  }
});

export const rawLessons = {
  cath: {
    tr: {
      title: 'Kardiyak kateterizasyon ve hemodinami',
      intro: 'Sağ kalp (Swan-Ganz) ve sol kalp kateterizasyonu: 3B kateter rotası, istasyonlar ve basınç eğrileri aynı döngü saatinde, EKG ve 3B kapak hareketiyle senkron. Önce kateter istasyon istasyon ilerletilir ve normal eğriler okunur; sonra senaryolarla patolojik eğriler, gradyanlar, kapak alanı, dirençler ve şant hesapları incelenir. Kanalları üst üste bindirin, solunumu açın, ekstrasistol tetikleyin. Eğriler ders kitabı tipinde şematik şekillerdir, hasta kaydı değildir.',
      steps: [
        { title: 'Ölçüm tekniği ve normal değerler', menuLabel: 'Ölçüm ve sağ kalp (RHC)', text: 'Sağ kalp (Swan-Ganz) kateteri femoral venden IVC ve RA yoluyla RV, PA ve kama pozisyonuna, sol kalp kateteri femoral arterden aort yoluyla LV\'ye ilerletilir; ilerleme çubuğu kateteri ilerletir, 3B istasyonlara tıklayınca o kanal eğriye eklenir. Sıfırlama ve seviyeleme flebostatik eksende (orta göğüs) yapılır; değerler ekspiryum sonunda okunur. Aşırı sönümleme dalgayı yuvarlar, yetersiz sönümleme ve kateter kırbacı sahte tepeler üretir. Normal: RA ort < 5, RV 25/5, PA 25/10 ort < 15, PCWP ort < 12, LV 120/8, aort 120/80 mmHg.', scenario: 'normal', channels: ['ra', 'ao'], beats: 2, respiration: true, landmark: 'cath-ra', view: 'anterior' },
        { title: 'Sağ kalp kateterizasyonu (RHC)', text: 'Balon uçlu (Swan-Ganz) kateter femoral, juguler veya brakiyal venden RA → RV → PA → kama sırasıyla ilerletilir; her istasyonda basınç ve satürasyon kaydedilir. Endikasyonlar: dispnenin ve pulmoner ödemin kardiyak mı kardiyak dışı mı olduğunu ayırmak, volüm yüklemesine yanıtsız şokta kardiyojenik şoku ayırt etmek, hipotansiyon, oligüri veya böbrek yetersizliğiyle seyreden sol kalp yetersizliğinde tedaviyi yönlendirmek, klinik ve eko yetersizken tamponadı göstermek, pulmoner hipertansiyonda reversibilite ve transplant adaylığını değerlendirmek. Rutin pulmoner ödem yönetimi ve tamponadın klinik ya da ekoyla kesin olduğu instabil hasta RHC gerektirmez; tedaviyi geciktirebilir. Kayıt doğruluğu: kısa sert hat, kabarcıksız sıvı, flebostatik eksende sıfırlama; yetersiz sönümleme sahte tepe yapar. Kamayı doğrulayın: EKG ile zamanlanmış net a ve v dalgaları, PA\'dan düşük ortalama ve uç-delikten alınan kanda satürasyon > %95. Yüksek veya şüpheli kama, sönümlü PA, eksik kama, pulmoner ven darlığı ya da akciğer hastalığından kaynaklanabilir; şüphede transseptal LA ölçümü yapılır. Satürasyon taramasında PA\'da RA\'ya göre > %7 basamak artışı atriyal düzeyde soldan sağa şantı düşündürür (Kern, PCR-EAPCI).', scenario: 'normal', channels: ['ra', 'rv', 'pa', 'pcwp'], beats: 2, respiration: false, landmark: 'cath-pa', view: 'anterior' },
        { title: 'Sağ atriyum (RA)', text: 'Femoral ven → IVC → RA. Normal ortalama < 5 mmHg, O₂ %75. a dalgası P dalgasını izleyen atriyal kasılmadır, c dalgası triküspit kapanışında kapağın RA\'ya bombelenmesi, x inişi atriyal gevşeme ve anulusun aşağı çekilmesi, v dalgası sistolde venöz doluş, y inişi triküspit açılmasıyla boşalmadır. Solunumu açın: inspiryumda basınçlar birkaç mmHg düşer. Yüksek RA: sağ kalp yetersizliği, triküspit yetersizliği (büyük v), tamponad (silik y) veya konstriksiyon (belirgin y).', scenario: 'normal', channels: ['ra'], beats: 2, respiration: true, landmark: 'cath-ra', view: 'rao' },
        { title: 'Sağ ventrikül (RV)', text: 'Kateter triküspitten RV\'ye geçer. Normal sistolik < 25, diyastolik < 5 mmHg, O₂ %75. Diyastolik basınç erken diyastolde en düşüktür, yavaş yükselir ve atriyal kasılma ile RVEDP\'ye ulaşır (QRS başlangıcı). RV\'den RA\'ya geri çekmede diyastolik basınçların yakın olması normaldir. Kateter temasına bağlı ventriküler ektopi sık görülür.', scenario: 'normal', channels: ['rv', 'ra'], beats: 2, respiration: false, landmark: 'cath-rv', view: 'rao' },
        { title: 'Pulmoner arter ve kama (PCWP)', text: 'RV çıkış yolu ve pulmoner kapaktan PA\'ya. Normal sistolik < 25, diyastolik < 10, ortalama < 15 mmHg; dikrotik çentik pulmoner kapak kapanışıdır ve PA diyastolik basıncı normalde PCWP\'nin birkaç mmHg üstündedir. Balon distal dalda şişirilince sol atriyum basıncı gecikmeli (kaynaklara göre 50–150 ms) ve sönümlü yansır: ortalama < 12 mmHg, a ve v dalgaları. Gerçek kama için dalga şekli, PA\'dan düşük ortalama ve arteriyel düzeyde satürasyon (> %95) birlikte aranır.', scenario: 'normal', channels: ['pa', 'pcwp'], beats: 2, respiration: false, landmark: 'cath-wedge', view: 'anterior' },
        { title: 'Sol kalp kateterizasyonu (LHC) • LV ve aort', menuLabel: 'Sol kalp (LHC) ve oksimetri', text: 'Femoral (veya radyal) arter → aort → aort kapağı → LV; pigtail kateter kapaktan retrograd geçirilir. Normal LV sistolik < 120, LVEDP < 8-12 mmHg; aort 120/80 mmHg, O₂ %95-97. LVEDP a dalgasının sonunda, EKG\'de R dalgasının LV eğrisini kestiği noktada okunur. QRS\'ten 15-30 ms sonra LV basıncı izovolümetrik kasılmada dik yükselir; aortu geçince aort kapağı açılır ve iki eğri üst üste biner, T dalgasından sonra gevşemeyle düşer ve S2\'de dikrotik çentikle ayrılır. Gradyan doğruluğu: femoral kılıf yan kolundan alınan basınç santral aorttan gecikmeli ve amplifiye (yüksek sistolik) olduğundan ortalama LV-Ao gradyanını yapay olarak büyütür; aortoiliyak hastalıkta hiç güvenilmez. En doğrusu çift lümenli kateter veya iki ayrı kateterle eşzamanlı LV ve santral aort kaydıdır; geri çekme sırasındaki LV-Ao sistolik farkı tepe-tepe gradyandır (Kern, PCR-EAPCI).', scenario: 'normal', channels: ['lv', 'ao'], beats: 2, respiration: false, landmark: 'cath-lv', view: 'lao' },
        { title: 'Oksimetri, debi, dirençler ve şant taraması', text: 'Sağ kalp satürasyonları %75 civarında, sol kalp %95-97. Karışık venöz = (3 SVC + IVC) / 4; RA\'da ≥ %7, RV veya PA\'da ≥ %5 basamak artışı soldan sağa şantı gösterir (ASD, VSD, PDA). Qp/Qs = (SaO₂ − SvO₂) / (SpvO₂ − SpaO₂). Fick: CO = VO₂ / (Hb × 1,36 × 10 × (SaO₂ − SvO₂)); VO₂ ölçülmezse 125 mL/dk/m² varsayılır. PVR = (mPAP − PCWP) / CO (Wood), SVR = (MAP − RA) / CO × 80 (dyn). Şantta PVR\'nin paydası Qp, SVR\'nin paydası Qs\'dir. Bu ASD senaryosunda Qp/Qs yaklaşık 2\'dir. Şant taraması bölümünde sırayla örnek alın (SVC, IVC, RA, RV, PA, kama, defektten geçerek pulmoner ven, aort) ya da 3B modelde istasyonlara tıklayın; hesap ve kapatma kararı örnekler tamamlandıkça açılır.', scenario: 'asd_left_to_right', channels: ['ra', 'pa'], beats: 2, respiration: false, calculators: true, landmark: 'cath-ra', view: 'anterior' },
        { title: 'Aort darlığı', menuLabel: 'Kapak hastalıkları ve HOKM', text: 'Ejeksiyon boyunca LV aortun üzerindedir; boyalı alan ortalama gradyandır. Aort eğrisi geç ve yavaş tepe yapar (parvus et tardus). Gorlin: alan = akım / (44,3 × √ortalama gradyan), akım = CO / (KH × SEP). PVC düğmesine basın: sabit darlıkta ekstrasistol sonrası atımda gradyan da aort nabız basıncı da artar.', scenario: 'aortic_stenosis_severe', channels: ['lv', 'ao'], beats: 3, respiration: false, landmark: 'cath-ao', view: 'lao' },
        { title: 'Hipertrofik obstrüktif kardiyomiyopati', text: 'Dinamik obstrüksiyonda aort eğrisi erken tepe (spike), sistol ortasında çöküş ve ikinci kubbe (dome) gösterir; gradyan ejeksiyonun ortasında ve sonunda oluşur. PVC düğmesine basın: ekstrasistol sonrası atımda gradyan artarken aort nabız basıncı düşer (Brockenbrough-Braunwald-Morrow işareti), sabit aort darlığının tersi.', scenario: 'hocm', channels: ['lv', 'ao'], beats: 3, respiration: false, landmark: 'cath-lv', view: 'lao' },
        { title: 'Mitral darlığı', text: 'Diyastol boyunca PCWP LV\'nin üstünde kalır; boyalı alan ortalama diyastolik gradyandır. Gorlin sabiti 37,7, akım penceresi diyastolik doluş süresidir (DFP); taşikardi ve atriyal fibrilasyon DFP\'yi kısaltıp gradyanı büyütür. Kama gecikmesi düzeltilmezse gradyan abartılır.', scenario: 'mitral_stenosis_severe', channels: ['lv', 'pcwp'], beats: 2, respiration: false, landmark: 'cath-wedge', view: 'rao' },
        { title: 'Mitral yetersizliği', text: 'Sistolde sol atriyuma kaçan kan kama eğrisinde dev v dalgası yapar; v dalgası ortalama PCWP\'nin iki katını aşarsa anlamlıdır. Kompliyan, kronik genişlemiş atriyumda v dalgası küçük kalabilir; akut yetersizlikte belirgindir. Aynı dev v dalgası akut LV yetersizliğinde de görülür.', scenario: 'mitral_regurgitation_severe', channels: ['lv', 'pcwp'], beats: 2, respiration: false, landmark: 'cath-wedge', view: 'rao' },
        { title: 'Aort yetersizliği', text: 'Kronik ciddi AY\'de nabız basıncı genişler, aort diyastolik basıncı düşer, LVEDP yükselir; diyastol sonunda LV ve aort basınçları birbirine yaklaşır. Akut ciddi AY\'de LVEDP aort diyastoliğine eşitlenir, mitral erken kapanır ve nabız basıncı beklendiği kadar geniş olmayabilir.', scenario: 'aortic_regurgitation_severe', channels: ['lv', 'ao'], beats: 2, respiration: false, landmark: 'cath-ao', view: 'lao' },
        { title: 'Konstriktif perikardit', menuLabel: 'Diğer tablolar ve PV döngüsü', text: 'Diyastolik basınçlar yüksek ve 5 mmHg içinde eşitlenmiştir; ventrikül eğrisinde erken dip ve plato (kare kök işareti), RA\'da belirgin y inişi. Solunumu açın: inspiryumda LV sistolik düşer, RV sistolik yükselir (ventriküler bağımlılık, uyumsuz değişim); RA basıncı düşmez, hatta artar (Kussmaul).', scenario: 'constrictive_pericarditis', channels: ['lv', 'rv'], beats: 4, respiration: true, landmark: 'cath-rv', view: 'anterior' },
        { title: 'Restriktif kardiyomiyopati', text: 'Dip-plato benzer görünür ama diyastolik basınçlar eşit değildir: LVEDP, RVEDP\'yi 5 mmHg\'den fazla aşar, PA sistolik sık sık 50 mmHg\'yi geçer. Solunumla LV ve RV sistolik basınçları aynı yönde değişir (uyumlu). Konstriksiyondan ayrımda bu iki bulgu esastır.', scenario: 'restrictive_cardiomyopathy', channels: ['lv', 'rv'], beats: 4, respiration: true, landmark: 'cath-lv', view: 'anterior' },
        { title: 'Kardiyak tamponad', text: 'Perikard basıncı diyastolik basınçları eşitler; RA\'da y inişi silinir (ventriküler doluş sınırlıdır), x inişi korunur. Debi düşük, kalp hızı yüksektir. Solunumu açın: inspiryumda aort sistolik basıncı 10 mmHg\'den fazla düşer (pulsus paradoksus). Perikardiyosentez sonrası y inişi geri döner.', scenario: 'tamponade', channels: ['ra', 'ao'], beats: 4, respiration: true, landmark: 'cath-ra', view: 'anterior' },
        { title: 'Pulmoner hipertansiyon', text: 'mPAP > 20 mmHg pulmoner hipertansiyondur (2022 ESC/ERS; eski kaynaklar ≥ 25 mmHg ve PVR > 3 WU kullanır); PCWP ≤ 15 ve PVR > 2 WU ise prekapiller, PCWP > 15 ise postkapiller. TPG = mPAP − PCWP, DPG = PA diyastolik − PCWP; DPG ≥ 7 ve PVR > 2 WU kombine pre- ve postkapiller hastalığı gösterir. Senaryoyu izole postkapiller PH ile karşılaştırın.', scenario: 'precapillary_ph', channels: ['pa', 'pcwp'], beats: 2, respiration: false, landmark: 'cath-pa', view: 'anterior' },
        { title: 'Sağ ventrikül infarktı ve akut sol kalp yetersizliği', text: 'RV infarktında RA basıncı yükselir, y inişi küner, RA/PCWP oranı 0,8\'i aşar ve Kussmaul görülebilir; PA ve PCWP görece düşüktür. Akut LV yetersizliği senaryosunda ise PCWP dev v dalgasıyla yüksek, debi düşük ve karışık venöz satürasyon azalmıştır.', scenario: 'rv_infarct', channels: ['ra', 'pcwp'], beats: 3, respiration: true, landmark: 'cath-ra', view: 'rao' },
        { title: 'Basınç-hacim döngüsü', text: 'LV basıncı LV hacmine karşı çizildiğinde döngü saat yönünün tersine dolaşır: doluş (alt kenar: mitral açılışında gevşeme nedeniyle EDPVR\'nin üzerinden başlar, orta ve geç diyastolde ona yakındır ve onu kesebilir, çünkü çizgi yalnız diyastol sonu köşesinden geçirilmiştir), izovolümetrik kasılma (sağ dikey kenar, mitral ve aort kapalı), ejeksiyon (üst kenar, aort açık) ve izovolümetrik gevşeme (sol dikey kenar). Genişlik atım hacmi, alan atım işidir; EF = SV / EDV. ESPVR eğimi (Ees) kontraktiliteyi, Ea = ESP / SV arteriyel yükü gösterir; Ea/Ees ventrikül-arter eşleşmesidir. Senaryoyu değiştirin: aort darlığında döngü yukarı uzar, akut LV yetersizliğinde sağa kayar ve EF düşer. Referans çizgileri döngünün köşelerinden geçirilen öğretim doğrularıdır, ölçülmüş eğri değildir. Kapak yetersizliklerinde senaryo döngüsü yalnız ileri hacmi çizer ve başlıkta "ileri" yazar; VSD\'de sol ventrikül toplam atım hacmi sistemik hacim × Qp/Qs\'dir; ritim atriyal fibrilasyona geçince atriyal katkısız doluş çizilir (geç diyastolde hacim ve basınç düz kalır, EDP birkaç mmHg düşer). Döngünün kendisini, senaryoları ve ön yük, kontraktilite, ard yük ile diyastolik sertlik kaydırıcılarını Patofizyoloji modülünün P-V döngüsü istasyonunda açın; burada LV ve aort basınç eğrilerini birlikte izleyin.', scenario: 'normal', channels: ['lv', 'ao'], beats: 2, respiration: false, landmark: 'cath-lv', view: 'lao' }
      ]
    },
    en: {
      title: 'Cardiac catheterization and hemodynamics',
      intro: 'Right-heart (Swan-Ganz) and left-heart catheterization: the 3D catheter route, the stations and the pressure tracings share one cardiac clock with the ECG and the 3D valve motion. First the catheter is advanced station by station and the normal tracings are read; then scenarios show pathological tracings, gradients, valve areas, resistances and shunt calculations. Overlay channels, switch respiration on, trigger a PVC. The curves are textbook-style schematic shapes, not patient recordings.',
      steps: [
        { title: 'Measurement technique and normal values', menuLabel: 'Measurement and right heart (RHC)', text: 'The right-heart (Swan-Ganz) catheter travels from the femoral vein through the IVC and RA to the RV, PA and wedge position; the left-heart catheter goes from the femoral artery through the aorta into the LV. The progress slider advances the catheter; clicking a 3D station adds its channel to the tracing. Zero and level at the phlebostatic axis (mid-chest) and read values at end-expiration. Overdamping rounds the waveform, underdamping and catheter whip create false peaks. Normal: RA mean < 5, RV 25/5, PA 25/10 mean < 15, PCWP mean < 12, LV 120/8, aorta 120/80 mmHg.', scenario: 'normal', channels: ['ra', 'ao'], beats: 2, respiration: true, landmark: 'cath-ra', view: 'anterior' },
        { title: 'Right heart catheterisation (RHC)', text: 'A balloon-tipped (Swan-Ganz) catheter is advanced from the femoral, jugular or brachial vein through RA → RV → PA → wedge; pressure and saturation are recorded at every station. Indications: separating cardiac from non-cardiac causes of dyspnoea and pulmonary oedema, distinguishing cardiogenic shock when volume expansion has failed, guiding therapy in left heart failure with hypotension, oliguria or renal failure, establishing tamponade when clinical and echo assessment are inconclusive, and gauging reversibility and transplant candidacy in pulmonary hypertension. Routine management of pulmonary oedema and the unstable patient with certain tamponade do not need RHC; it may delay treatment. Recording fidelity: short stiff tubing, bubble-free fluid, zero at the phlebostatic axis; an underdamped system rings with false peaks. Confirm the wedge: clear a and v waves timed to the ECG, a mean below the PA and an end-hole sample saturation > 95%. A high or doubtful wedge may come from a damped PA, incomplete wedging, pulmonary vein stenosis or lung disease; if in doubt, measure the LA transseptally. On a saturation run a PA step-up of more than 7% over the RA suggests a left-to-right shunt at atrial level (Kern, PCR-EAPCI).', scenario: 'normal', channels: ['ra', 'rv', 'pa', 'pcwp'], beats: 2, respiration: false, landmark: 'cath-pa', view: 'anterior' },
        { title: 'Right atrium (RA)', text: 'Femoral vein → IVC → RA. Normal mean < 5 mmHg, O₂ 75%. The a wave is atrial contraction following the P wave, the c wave the tricuspid bulging into the RA at closure, the x descent atrial relaxation with annular descent, the v wave venous filling during systole, the y descent emptying as the tricuspid opens. Switch respiration on: pressures fall a few mmHg with inspiration. Raised RA: right heart failure, tricuspid regurgitation (large v), tamponade (blunted y) or constriction (prominent y).', scenario: 'normal', channels: ['ra'], beats: 2, respiration: true, landmark: 'cath-ra', view: 'rao' },
        { title: 'Right ventricle (RV)', text: 'The catheter crosses the tricuspid valve. Normal systolic < 25, diastolic < 5 mmHg, O₂ 75%. Diastolic pressure is lowest in early diastole, rises slowly and reaches the RVEDP with atrial contraction (QRS onset). On pullback from RV to RA, close diastolic pressures are normal. Catheter-induced ventricular ectopy is common.', scenario: 'normal', channels: ['rv', 'ra'], beats: 2, respiration: false, landmark: 'cath-rv', view: 'rao' },
        { title: 'Pulmonary artery and wedge (PCWP)', text: 'Through the RV outflow tract and pulmonary valve into the PA. Normal systolic < 25, diastolic < 10, mean < 15 mmHg; the dicrotic notch marks pulmonary valve closure and PA diastolic pressure normally sits a few mmHg above the PCWP. With the balloon inflated in a distal branch, left atrial pressure is transmitted delayed (50–150 ms depending on the source) and damped: mean < 12 mmHg, a and v waves. A true wedge is confirmed by the waveform, a mean below PA pressure and an arterial-level saturation (> 95%).', scenario: 'normal', channels: ['pa', 'pcwp'], beats: 2, respiration: false, landmark: 'cath-wedge', view: 'anterior' },
        { title: 'Left heart catheterisation (LHC) • LV and aorta', menuLabel: 'Left heart (LHC) and oximetry', text: 'Femoral (or radial) artery → aorta → aortic valve → LV; a pigtail catheter crosses the valve retrogradely. Normal LV systolic < 120, LVEDP < 8-12 mmHg; aorta 120/80 mmHg, O₂ 95-97%. The LVEDP is read at the end of the a wave, where the ECG R wave intersects the LV curve. 15-30 ms after the QRS, LV pressure rises steeply in isovolumetric contraction; once it exceeds the aorta the aortic valve opens and the two curves superimpose, then fall with relaxation after the T wave and separate at S2 with the dicrotic notch. Gradient accuracy: femoral sheath side-arm pressure is delayed and amplified (higher systolic) relative to the central aorta, so it artificially increases the mean LV-Ao gradient, and it is unreliable with aortoiliac disease. The most accurate method is simultaneous LV and central aortic recording with a double-lumen catheter or two catheters; the LV-Ao systolic difference on pullback is the peak-to-peak gradient (Kern, PCR-EAPCI).', scenario: 'normal', channels: ['lv', 'ao'], beats: 2, respiration: false, landmark: 'cath-lv', view: 'lao' },
        { title: 'Oximetry, output, resistances and shunt run', text: 'Right-heart saturations run near 75%, left-heart 95-97%. Mixed venous = (3 SVC + IVC) / 4; a step-up of ≥ 7% at the RA or ≥ 5% at the RV or PA indicates a left-to-right shunt (ASD, VSD, PDA). Qp/Qs = (SaO₂ − SvO₂) / (SpvO₂ − SpaO₂). Fick: CO = VO₂ / (Hb × 1.36 × 10 × (SaO₂ − SvO₂)); when VO₂ is not measured, 125 mL/min/m² is assumed. PVR = (mPAP − PCWP) / CO (Wood units), SVR = (MAP − RA) / CO × 80 (dyn). With a shunt, PVR is divided by Qp and SVR by Qs. In this ASD scenario Qp/Qs is about 2. In the shunt run section draw the samples in order (SVC, IVC, RA, RV, PA, wedge, pulmonary vein across the defect, aorta) or click the stations in the 3D model; the calculation and the closure decision unlock as the samples arrive.', scenario: 'asd_left_to_right', channels: ['ra', 'pa'], beats: 2, respiration: false, calculators: true, landmark: 'cath-ra', view: 'anterior' },
        { title: 'Aortic stenosis', menuLabel: 'Valve disease and HOCM', text: 'LV stays above the aorta throughout ejection; the shaded area is the mean gradient. The aortic upstroke is slow and late-peaking (parvus et tardus). Gorlin: area = flow / (44.3 × √mean gradient), flow = CO / (HR × SEP). Press PVC: in fixed stenosis the post-extrasystolic beat raises both the gradient and the aortic pulse pressure.', scenario: 'aortic_stenosis_severe', channels: ['lv', 'ao'], beats: 3, respiration: false, landmark: 'cath-ao', view: 'lao' },
        { title: 'Hypertrophic obstructive cardiomyopathy', text: 'In dynamic obstruction the aortic tracing shows an early spike, a mid-systolic dip and a second dome; the gradient develops in mid and late ejection. Press PVC: on the post-extrasystolic beat the gradient increases while the aortic pulse pressure falls (Brockenbrough-Braunwald-Morrow sign), the opposite of fixed aortic stenosis.', scenario: 'hocm', channels: ['lv', 'ao'], beats: 3, respiration: false, landmark: 'cath-lv', view: 'lao' },
        { title: 'Mitral stenosis', text: 'PCWP stays above the LV throughout diastole; the shaded area is the mean diastolic gradient. The Gorlin constant is 37.7 and the flow window is the diastolic filling period (DFP); tachycardia and atrial fibrillation shorten the DFP and raise the gradient. An uncorrected wedge delay overestimates the gradient.', scenario: 'mitral_stenosis_severe', channels: ['lv', 'pcwp'], beats: 2, respiration: false, landmark: 'cath-wedge', view: 'rao' },
        { title: 'Mitral regurgitation', text: 'Blood regurgitating into the left atrium in systole produces a giant v wave on the wedge tracing; a v wave exceeding twice the mean PCWP is significant. A compliant, chronically dilated atrium may show only a small v wave; acute regurgitation shows a prominent one. The same giant v wave appears in acute LV failure.', scenario: 'mitral_regurgitation_severe', channels: ['lv', 'pcwp'], beats: 2, respiration: false, landmark: 'cath-wedge', view: 'rao' },
        { title: 'Aortic regurgitation', text: 'In chronic severe AR the pulse pressure widens, aortic diastolic pressure falls and the LVEDP rises; LV and aortic pressures approach each other at end-diastole. In acute severe AR the LVEDP equilibrates with aortic diastolic pressure, the mitral valve closes prematurely and the pulse pressure may not be as wide as expected.', scenario: 'aortic_regurgitation_severe', channels: ['lv', 'ao'], beats: 2, respiration: false, landmark: 'cath-ao', view: 'lao' },
        { title: 'Constrictive pericarditis', menuLabel: 'Other conditions and PV loop', text: 'Diastolic pressures are elevated and equalized within 5 mmHg; the ventricular tracing shows an early dip and plateau (square-root sign), the RA a prominent y descent. Switch respiration on: with inspiration LV systolic pressure falls while RV systolic rises (ventricular interdependence, discordant change); RA pressure fails to fall or even rises (Kussmaul).', scenario: 'constrictive_pericarditis', channels: ['lv', 'rv'], beats: 4, respiration: true, landmark: 'cath-rv', view: 'anterior' },
        { title: 'Restrictive cardiomyopathy', text: 'The dip-and-plateau looks similar, but diastolic pressures are not equal: LVEDP exceeds RVEDP by more than 5 mmHg and PA systolic pressure often exceeds 50 mmHg. With respiration LV and RV systolic pressures change in the same direction (concordant). These two findings separate it from constriction.', scenario: 'restrictive_cardiomyopathy', channels: ['lv', 'rv'], beats: 4, respiration: true, landmark: 'cath-lv', view: 'anterior' },
        { title: 'Cardiac tamponade', text: 'Pericardial pressure equalizes the diastolic pressures; the RA y descent is lost (ventricular filling is restricted) while the x descent is preserved. Output is low and heart rate high. Switch respiration on: aortic systolic pressure falls by more than 10 mmHg with inspiration (pulsus paradoxus). After pericardiocentesis the y descent returns.', scenario: 'tamponade', channels: ['ra', 'ao'], beats: 4, respiration: true, landmark: 'cath-ra', view: 'anterior' },
        { title: 'Pulmonary hypertension', text: 'mPAP > 20 mmHg defines pulmonary hypertension (2022 ESC/ERS; older sources use ≥ 25 mmHg and PVR > 3 WU); with PCWP ≤ 15 and PVR > 2 WU it is pre-capillary, with PCWP > 15 post-capillary. TPG = mPAP − PCWP, DPG = PA diastolic − PCWP; DPG ≥ 7 with PVR > 2 WU indicates combined pre- and post-capillary disease. Compare with the isolated post-capillary PH scenario.', scenario: 'precapillary_ph', channels: ['pa', 'pcwp'], beats: 2, respiration: false, landmark: 'cath-pa', view: 'anterior' },
        { title: 'Right ventricular infarction and acute left heart failure', text: 'In RV infarction RA pressure rises, the y descent is blunted, the RA/PCWP ratio exceeds 0.8 and Kussmaul may appear; PA and PCWP are relatively low. In the acute LV failure scenario the PCWP is high with a giant v wave, output is low and mixed venous saturation falls.', scenario: 'rv_infarct', channels: ['ra', 'pcwp'], beats: 3, respiration: true, landmark: 'cath-ra', view: 'rao' },
        { title: 'Pressure-volume loop', text: 'Plotting LV pressure against LV volume traces a counterclockwise loop: filling (lower edge: it starts above the EDPVR at mitral opening because the ventricle is still relaxing, then runs close to it in mid and late diastole and can cross it, because the line is fitted through the end-diastolic corner only), isovolumetric contraction (right vertical edge, mitral and aortic valves closed), ejection (upper edge, aortic valve open) and isovolumetric relaxation (left vertical edge). The width is the stroke volume and the area the stroke work; EF = SV / EDV. The ESPVR slope (Ees) reflects contractility and Ea = ESP / SV the arterial load; Ea/Ees is ventricular-arterial coupling. Change the scenario: in aortic stenosis the loop grows taller, in acute LV failure it shifts right and the EF falls. The reference lines are teaching lines drawn through the loop corners, not measured curves. In regurgitant lesions the scenario loop draws the forward volume only and the header says "forward"; in a VSD the total left ventricular stroke volume is the systemic volume × Qp/Qs; in atrial fibrillation the filling is drawn without the atrial contribution (volume and pressure stay flat in late diastole and the EDP falls a few mmHg). Open the loop itself, its conditions and the preload, contractility, afterload and diastolic stiffness sliders in the P-V loop station of the Pathophysiology module; here, follow the LV and aortic pressure tracings together.', scenario: 'normal', channels: ['lv', 'ao'], beats: 2, respiration: false, landmark: 'cath-lv', view: 'lao' }
      ]
    }
  },
  angiography: {
    tr: {
      title: 'Floroskopik koroner anatomi',
      intro: 'Klinik floroskopi ve anjiyografi projeksiyonları altında koroner arterlerin uzaysal oryantasyonu ve dallanma modelleri.',
      steps: [
        {
          title: 'Aort Kökü ve Sol Ana Koroner (LM)',
          text: 'Sol koroner ostiyum, Valsalva sol sinüsünün üst 1/3 duvarından köken alır (yaprakçık üzerinde değildir). LAO Cranial projeksiyonda aort kökü ve LM gövdesi kranial açılanmayla netleşir. LAO kranial (dört odacık) görüntüde RCA AV eksenini, LAD interventriküler ekseni apekse doğru izler (Pighi, Piazza ve ark., PCR-EAPCI floroskopik anatomi).',
          landmark: 'lm',
          view: 'lao_cranial'
        },
        {
          title: 'LM Bifurkasyonu ("Spider" Görünümü)',
          text: 'LAO 45° · CAU 30° ("Spider" veya örümcek projeksiyonu), sol ana koroner bifurkasyonunu, LAD (ön inen) ve LCx (sirkumfleks) ostiyumlarını üst üste binmeden (foreshortening olmadan) açığa çıkarır. Bu LAO kaudal (tek odacık) görüntüde RCA ve Cx AV oluğu boyunca uzun görünür, LAD ve PDA kısalır (Pighi, Piazza ve ark., PCR-EAPCI floroskopik anatomi).',
          landmark: 'lad',
          view: 'spider'
        },
        {
          title: 'LAD ve Septal Perforatörler (RAO Cranial)',
          text: 'RAO 30° · CRA 30° görünümü, LAD gövdesini ve interventriküler septuma dik inen septal perforatör dalları uzatarak anterior miyokardiyumun perfüzyon yatağını sergiler. RAO kranial (iki odacık) LAD\'yi ön duvar boyunca tam uzunlukta gösterir, Cx kısalır; RAO kaudal (üç odacık) ise LAD ile Cx\'i ayırır ve mitral ile aort kapağı aynı düzleme getirir (Pighi, Piazza ve ark., PCR-EAPCI floroskopik anatomi).',
          landmark: 'lad',
          view: 'rao_cranial'
        },
        {
          title: 'Sağ Koroner Arter (RCA) ve Crux (LAO)',
          text: 'LAO 45° görünümünde RCA sağ atriyoventriküler olukta tipik "C" kavisini çizer; distalinde PDA (posterior inen dal) ve posterolateral (RPL) dallarına ayrılarak crux cordis bölgesine ulaşır.',
          landmark: 'rca',
          view: 'lao'
        }
      ]
    },
    en: {
      title: 'Fluoroscopic coronary anatomy',
      intro: 'Spatial orientation and arborization of the coronary tree under standard clinical fluoroscopic projections.',
      steps: [
        {
          title: 'Aortic root & Left Main (LM)',
          text: 'The left coronary ostium arises from the upper third of the left aortic sinus wall. The LAO Cranial view elongates the aortic root and the left main coronary trunk. In LAO cranial (4-chamber) the RCA follows the AV axis and the LAD follows the interventricular axis toward the apex (Pighi, Piazza et al., PCR-EAPCI fluoroscopic anatomy).',
          landmark: 'lm',
          view: 'lao_cranial'
        },
        {
          title: 'LM bifurcation ("Spider" view)',
          text: 'LAO 45° · CAU 30° (the "Spider" projection) displays the LM bifurcation into the LAD and LCx without foreshortening, critical for bifurcation stenting and ostial evaluation. In this LAO caudal (1-chamber) view the RCA and LCx are elongated along the AV groove while the LAD and PDA are foreshortened (Pighi, Piazza et al., PCR-EAPCI fluoroscopic anatomy).',
          landmark: 'lad',
          view: 'spider'
        },
        {
          title: 'LAD & septal perforators (RAO Cranial)',
          text: 'RAO 30° · CRA 30° projects the anterior interventricular groove along its long axis, clearly displaying diagonal branches and septal perforators supplying the bundle branches. RAO cranial (2-chamber) lays out the whole LAD along the anterior wall with the LCx foreshortened; RAO caudal (3-chamber) separates the LAD from the LCx and brings the mitral and aortic valves into plane (Pighi, Piazza et al., PCR-EAPCI fluoroscopic anatomy).',
          landmark: 'lad',
          view: 'rao_cranial'
        },
        {
          title: 'Right Coronary (RCA) & Crux (LAO)',
          text: 'LAO 45° reveals the classic "C-curve" of the RCA coursing down the right AV groove to the crux cordis, dividing into posterior descending (PDA) and posterolateral (RPL) branches.',
          landmark: 'rca',
          view: 'lao'
        }
      ]
    }
  },
  ablation: {
    tr: {
      title: 'Elektrofizyolojik anatomi • Tanı, manevralar, tedavi',
      intro: 'Aritmi substratlarının anatomik temeli: CTI, Koch üçgeni, PVI. Her adımın başlangıç kaydı EPS laboratuvarında açılır; orada Tanı / Manevralar / Tedavi sekmelerinde ve canlı kayıtta inceleyin.',
      steps: [
        {
          title: 'Kavotriküspit İstmus (CTI) • Atriyal Flatter',
          text: 'Kavotriküspit istmus (CTI), triküspit anulusunun inferior kenarı ile IVC ağzı arasındaki sağ atriyum tabanıdır; tipik saat yönü tersi atriyal flatter devresinin zorunlu geçididir. Standart lezyon hattı LAO projeksiyonunda saat 6 hizasında (santral istmus), CS ostiyumunun lateralinden anulustan IVC\'ye çekilir; hedef çift yönlü istmus blokudur. Mavi halka ölçülen IVC ağzını gösterir (atlasta IVC mesh\'i yoktur).',
          landmark: 'cti-line',
          view: 'lao',
          egm: 'flutter-svt'
        },
        {
          title: 'Koch Üçgeni ve Yavaş Yol • AVNRT',
          text: 'Koch üçgeni, sağ atriyumun alt paraseptal bölgesinde inferior piramidal boşluğun sağ atriyal yüzüdür; atitüdinal konumda apeksi süperiora bakar. Taban: CS ostiyumu hizasındaki inferior istmus (yeşil). Posterosüperior kenar: Östaki ve Thebesian valflerinin komissüründen doğan Todaro tendonu (beyaz). Anterior kenar: triküspit septal yaprakçık menteşesi (turkuaz). İki kenar membranöz septumda birleşir. Apeks: kompakt AV düğüm (kırmızı; ablasyon kalıcı AV blok riski taşır, yeri bireyler arasında değişkendir). Düğüm, inferior uzantıların (açık yeşil: uzun sağ uzantı triküspit vestibülünde, kısa sol uzantı mitral vestibülünde) atriyal septum buttress\'ından gelen septal girdilerle (turuncu, hızlı yol) birleşmesiyle oluşur. Açık mavi şematik kateter IVC ağzından sağ atriyuma girer; beyaz ucu inferior yavaş yol hedefine uzanır. Doku teması ve güvenli mesafe modellenmez. Junctional ritim tek başına başarı değildir; AVNRT indüklenebilirliği ve AV iletim değerlendirilir. Yavaş yol hedefi septal istmustur: CS ağzı ile septal menteşe arası (yeşil küre). Sarı kama inferior piramidal boşluktur: sağ atriyal duvar ile müsküler septum arasındaki fibro-adipöz "AV kas sandviçi"; apeksi infero-septal girintiyle örtüşür ve His buradan septum krestine geçer. Floroskopide RAO projeksiyonu üçgeni en iyi gösterir: taban proksimal CS elektrotlarından çizilen yatay hat, apeks His kateteri, anterior kenar His\'ten tabana inen dikey hat (TV septal yaprakçığı). Yakın plan: fuşya His kateteri üst (apeks) referansı, mavi CS kateteri taban (ostiyum) referansıdır; Araçlar sekmesindeki Koch · RAO 30 ve Koch · LAO 45 düğmeleriyle karşılaştırın. RAO septumu önden, LAO septumu yandan gösterir: hedefin apeksten uzaklığı RAO\'da, septuma göre konumu LAO\'da okunur. Projeksiyon tek başına kateter konumunu doğrulamaz. Etiketler kaynağı söyler: CS ağzı kestirimdir, septal menteşe atlas halkasından ölçülür, AV düğüm ve yavaş yol hedefi şematiktir. Örnek RF lezyonları varsayılan olarak gizlidir; sayı ve dağılım tedavi protokolü değildir.',
          landmark: 'av',
          view: 'koch_rao',
          egm: 'avnrt-typ-svt'
        },
        {
          title: 'Pulmoner Ven İzolasyonu (WACA / PVI) • AF',
          text: 'AF tetikleyicilerinin çoğu pulmoner ven miyokard kılıflarından kaynaklanır. WACA\'da aynı taraftaki ven çiftleri (LSPV+LIPV, RSPV+RIPV) ostiyumların birkaç mm dışında, antrumdan geniş çevresel halkayla izole edilir; hedef giriş ve çıkış blokudur. Posterior duvarda özofagus (termal hasar, atriyo-özofageal fistül), sağ venlerde sağ frenik sinir (kryobalonda frenik pacing ile izlenir) risklidir.',
          landmark: 'la',
          view: 'posterior',
          egm: 'af-pvi-baseline'
        },
        {
          title: 'Kombine EP Haritası & Lineer Hatlar',
          text: 'Tüm hedefler bir arada. Çatı hattı iki süperior veni LA tavanında birleştirir (çatıya bağlı flatter). Mitral istmus hattı LIPV\'den lateral mitral anulusa uzanır (perimitral flatter); blok için çoğu zaman koroner sinüs içinden de uygulama gerekir, sirkumfleks arter yakındır. Sağda CTI hattı ve Koch üçgeni. Doğal iletim bariyerleri (crista terminalis, fossa ovalis, venöz ostiyumlar) makro-reentry devrelerini yönlendirir. LV summit: LAD ile Cx\'in sınırladığı, LV\'nin en üst epikardiyal üçgenidir (LM bifurkasyonunun altı). Büyük kardiyak ven ile ön interventriküler ven geçişi onu ablasyonla ulaşılabilir alt bölge ve koroner arterlere yakınlık nedeniyle çoğunlukla ulaşılamaz üst bölgeye ayırır; ablasyon ven içinden, epikardiyal yüzden veya komşu sol kusp ve LVOT\'tan denenir, öncesinde koroner anjiyografi veya BT önerilir. EKG\'de inferior eksen, DI negatif ve aVL\'de aVR\'den derin Q görülür; QRS morfolojisi değişkendir: erişilebilir lateral odaklarda RBBB paterni görülebilirken, erişilemeyen ve apeks/septum tarafına bakan odaklarda erken prekordiyal geçişli LBBB paterni sık veya daha yaygındır; süperior mitral anulus ve sol kusp desenleriyle örtüşebilir (Yamada 2010; Kuniewicz 2021). Tanı sekmesindeki kaynak bölgesi alıştırmasında LV summit örneği vardır.',
          landmark: 'la',
          view: 'posterior',
          egm: 'sinus'
        },
        {
          title: 'EPS laboratuvarı • Tanı, manevralar, tedavi',
          text: 'EPS laboratuvarının Tanı / Manevralar / Tedavi sekmeleri olgu kayıtlarını açar: mekanizması gizli taşikardi kayıtları, His-refrakter PVC ve overdrive manevraları, ablasyon sonlanım klipleri; Canlı kayıt sekmesinde stimülatörle taşikardi başlatılıp sonlandırılır. Sinüs ritminde His kateterinde A, keskin H ve V görülür (AH ve HV aralıkları). Yavaş yol hedefinde ablasyon kateteri küçük (bazen bölünmüş) A ve büyük V kaydeder, His potansiyeli yoktur; hedef seçimi anatomi ile elektrogramın birlikte değerlendirilmesidir, sabit bir oran değildir. RF sırasında junctional ritim görülebilir, fakat tek başına başarı göstergesi değildir: temel sonlanım AV iletim korunarak AVNRT\'nin yeniden indüklenememesidir. Junctional atımlarda VA blok veya hızlı junctional ritim enerjiyi durdurma uyarısıdır. Bu adımın kaydını karttaki bağlantıyla EPS laboratuvarında açın; orada senaryolar şeridin üstündeki düğmelerle değişir, şeritte seçtiğiniz noktadaki zaman ve olaylar imleçle okunur.',
          landmark: 'koch-slow',
          view: 'koch_rao',
          egm: 'sinus'
        }
      ]
    },
    en: {
      title: 'Electrophysiological anatomy • Diagnosis, maneuvers, treatment',
      intro: 'Anatomical basis of arrhythmia substrates: CTI, triangle of Koch, PVI. The baseline recording of each step opens in the EPS laboratory; inspect it there in the Diagnosis / Maneuvers / Treatment tabs and the live recording.',
      steps: [
        {
          title: 'Cavotricuspid Isthmus (CTI) • Atrial Flutter',
          text: 'The cavotricuspid isthmus (CTI) is the right atrial floor between the inferior tricuspid annulus and the IVC orifice, the obligatory corridor of typical counterclockwise flutter. The standard lesion line runs at 6 o\'clock in LAO (central isthmus), lateral to the CS ostium, from the annulus to the IVC; the goal is bidirectional isthmus block. The blue ring marks the measured IVC orifice (the atlas has no IVC mesh).',
          landmark: 'cti-line',
          view: 'lao',
          egm: 'flutter-svt'
        },
        {
          title: 'Triangle of Koch & Slow Pathway • AVNRT',
          text: 'The triangle of Koch is the right atrial face of the inferior pyramidal space in the lower paraseptal right atrium; in attitudinal orientation its apex points superiorly. Base: the inferior isthmus at the CS ostium (green). Posterosuperior side: the tendon of Todaro, arising at the commissure of the Eustachian and Thebesian valves (white). Anterior side: the septal tricuspid hinge (cyan). The two sides converge at the membranous septum. Apex: the compact AV node (red; ablation risks permanent AV block, and its position varies between individuals). The node forms where the inferior extensions (light green: the long rightward one in the tricuspid vestibule, the short leftward one in the mitral vestibule) join septal inputs from the atrial buttress (orange, fast pathway). The light blue schematic catheter enters the RA from the IVC mouth; its white tip reaches the inferior slow-pathway target. Tissue contact and safe clearance are not modeled. Junctional rhythm alone does not establish success; AVNRT inducibility and AV conduction are assessed. The slow-pathway target is the septal isthmus, between the CS mouth and the septal hinge (green sphere). The amber wedge is the inferior pyramidal space: the fibro-adipose "AV muscular sandwich" between the RA wall and the muscular septum; its apex overlaps the infero-septal recess, where the His bundle passes to the septal crest. On fluoroscopy the RAO view shows the triangle best: base = a horizontal line through the proximal CS electrodes, apex = the His catheter, anterior side = the vertical drop from His to the base (septal tricuspid leaflet). Close-up: the magenta His catheter is the superior (apex) reference and the blue CS catheter the base (ostial) reference; compare with the Koch · RAO 30 and Koch · LAO 45 buttons in the Tools tab. RAO shows the septum en face, LAO along its edge: the target\'s distance from the apex reads in RAO, its position relative to the septum in LAO. A projection alone does not confirm catheter position. Labels state their source: the CS mouth is estimated, the septal hinge is measured from the atlas rim, the AV node and slow-pathway target are schematic. The example RF lesions are hidden by default; their number and spread are not a treatment protocol.',
          landmark: 'av',
          view: 'koch_rao',
          egm: 'avnrt-typ-svt'
        },
        {
          title: 'Wide Area Circumferential Ablation (WACA) • AF',
          text: 'Most AF triggers arise in the pulmonary vein myocardial sleeves. WACA isolates each ipsilateral pair (LSPV+LIPV, RSPV+RIPV) with a wide antral ring a few mm outside the ostia; the goal is entrance and exit block. Watch the esophagus behind the posterior wall (thermal injury, atrio-esophageal fistula) and the right phrenic nerve near the right veins (monitored with phrenic pacing during cryoballoon).',
          landmark: 'la',
          view: 'posterior',
          egm: 'af-pvi-baseline'
        },
        {
          title: 'Comprehensive EP Substrate & Linear Sets',
          text: 'All targets together. The roof line joins the two superior veins across the LA roof (roof-dependent flutter). The mitral isthmus line runs from the LIPV to the lateral mitral annulus (perimitral flutter); block often needs lesions from inside the coronary sinus, and the circumflex artery lies close. On the right: the CTI line and Koch\'s triangle. Natural barriers (crista terminalis, oval fossa, venous orifices) channel macro-reentrant circuits. LV summit: the most superior epicardial triangle of the LV, bounded by the LAD and LCx (below the left main bifurcation). The transition of the great cardiac vein into the anterior interventricular vein splits it into an inferior area accessible to ablation and a superior area usually inaccessible because of the nearby coronary arteries; ablation is tried from within the vein, from the epicardial surface, or from the adjacent left cusp and LVOT, with coronary angiography or CT beforehand. The ECG shows an inferior axis, a negative lead I and a deeper Q in aVL than in aVR; QRS morphology varies: accessible lateral sites may display an RBBB pattern, but early precordial transition LBBB patterns are common or more frequent overall (especially for inaccessible sites); it can overlap the superior mitral annulus and left cusp patterns (Yamada 2010; Kuniewicz 2021). The source-region exercise in the Diagnosis tab has an LV summit example.',
          landmark: 'la',
          view: 'posterior',
          egm: 'sinus'
        },
        {
          title: 'EPS laboratory • Diagnosis, maneuvers, treatment',
          text: 'The Diagnosis / Maneuvers / Treatment tabs of the EPS laboratory open the case recordings: mechanism-hidden tachycardias, His-refractory PVC and overdrive maneuvers, and the ablation endpoint clips; the Live recording tab starts and ends tachycardias with the stimulator. In sinus rhythm the His catheter records A, a sharp H and V (AH and HV intervals). At the slow-pathway target the ablation catheter records a small (sometimes fragmented) A and a large V with no His potential; target choice weighs anatomy and electrograms together, not a fixed ratio. Junctional rhythm may appear during RF, but it alone does not indicate success: the key endpoint is noninducibility of AVNRT with preserved AV conduction. VA block in junctional beats, or a fast junctional rhythm, is a warning to stop energy delivery. Open the recording of this step in the EPS laboratory with the link on the card; there the buttons above the strip switch scenarios and the cursor reads the time and events at the point you select.',
          landmark: 'koch-slow',
          view: 'koch_rao',
          egm: 'sinus'
        }
      ]
    }
  },
  pacemaker: {
    tr: {
      title: 'Kardiyak implante edilebilir elektronik cihazlar (CIED)',
      intro: 'Transvenöz pacing leadleri ve fizyolojik ileti sistemi uyarımı (CSP/LBBAP ve CRT). İlerleme çubuğunu kaydırarak lead ilerletilmesini gözlemleyin.',
      steps: [
        {
          title: 'Sağ Atriyal (RA) Lead • Apendiks Fiksasyonu',
          text: 'Subklavyan/sefalik venöz girişten SVC yoluyla sağ atriyuma ulaşır. Aktif fiksasyonlu vida ucu (helix) pektinat kasların zengin olduğu sağ atriyal apendikse (RAA) veya lateral duvara tutturulur.',
          landmark: 'ra',
          view: 'anterior'
        },
        {
          title: 'Sağ Ventrikül (RV) Septal Lead',
          text: 'Triküspit kapağı geçerek sağ ventriküle ilerler. İnce apeks yerine uç interventriküler septumun orta bölümünün RV yüzüne aktif fiksasyonla tutturulur: perforasyon riski azalır ve pacing kaynaklı dissenkroni sınırlanır. LAO projeksiyonunda uç septuma (omurgaya doğru) bakmalıdır; RAO\'da apeks ile His arasında durur.',
          landmark: 'rv',
          view: 'lao'
        },
        {
          title: 'Fizyolojik İleti Sistemi Pacing (CSP / LBBAP)',
          text: 'Lead, His\'in yaklaşık 1-1,5 cm distalinde, RAO 30\'da His ile RV apeksi arasındaki hat üzerinde septumun RV yüzüne girer ve septumdan transseptal olarak vidalanır; uç LV subendokardında, sol dal (LBB) bölgesinde durur. Doğal ileti sistemini yakaladığı için dar QRS ve fizyolojik senkronizasyon sağlar. Yakalama işaretleri: V1\'de qR/Qr (sağ dal bloku paterni), kısa ve sabit stimulus-LV aktivasyon zamanı. Lead ucunun septumun içine gömüldüğüne dikkat edin.',
          landmark: 'his',
          view: 'rao'
        },
        {
          title: 'Sol Ventrikül CRT Lead • Koroner Sinüs',
          text: 'Koroner sinüs ostiyumundan girilir, sinüs gövdesinde sola ilerler ve sol ventrikülün posterior venine döner. Kuadripolar uç posterolateral serbest duvarda kalır. Büyük kardiyak venin anterior oluğa giden devamı bu hedef değildir.',
          landmark: 'cs',
          view: 'posterior'
        }
      ]
    },
    en: {
      title: 'Cardiac implantable electronic devices (CIED)',
      intro: 'Transvenous pacing leads and physiological conduction system pacing (CSP/LBBAP and CRT). Use the progress slider to trace lead advancement.',
      steps: [
        {
          title: 'Right Atrial (RA) Lead • Appendage Fixation',
          text: 'Introduced via subclavian/cephalic venous access down the SVC into the right atrium. The active-fixation helical screw tip is fixed in the pectinate-rich right atrial appendage (RAA) or on the lateral wall.',
          landmark: 'ra',
          view: 'anterior'
        },
        {
          title: 'Right Ventricular (RV) Septal Lead',
          text: 'Crosses the tricuspid valve into the RV. Instead of the thin apex, the tip is actively fixed to the RV side of the mid interventricular septum: lower perforation risk and less pacing-induced dyssynchrony. In LAO the tip should point toward the septum (the spine); in RAO it sits between the apex and the His bundle.',
          landmark: 'rv',
          view: 'lao'
        },
        {
          title: 'Conduction System Pacing (CSP / LBBAP)',
          text: 'The lead enters the RV side of the septum about 1-1.5 cm distal to the His bundle, on the His-to-RV-apex line in RAO 30, and is screwed transseptally until the tip rests in the LV subendocardium at the left bundle branch (LBB) area. Recruiting the native conduction system gives a narrow QRS and physiological synchrony. Capture markers: qR/Qr in V1 (RBBB pattern) and a short, stable stimulus-to-LV activation time. Note the lead tip buried inside the septum.',
          landmark: 'his',
          view: 'rao'
        },
        {
          title: 'Left Ventricular CRT Lead • Coronary Sinus',
          text: 'The CRT lead enters the coronary sinus ostium, runs along the sinus, and turns into the posterior vein of the left ventricle. The quadripolar tip rests on the posterolateral free wall. It does not follow the great cardiac vein into the anterior interventricular groove.',
          landmark: 'cs',
          view: 'posterior'
        }
      ]
    }
  },
  bachmann: {
    tr: {
      title: 'Bachmann demeti anatomisi ve bölgesinin uyarımı',
      intro: 'Atriyumlar arası kas bandını ve sağ atriyumdan endokardiyal bölge pacing yaklaşımını karşılaştırın. Geometri şematiktir; floroskopik yerleşim elektriksel yakalanmayı kanıtlamaz.',
      steps: [
        {
          title: 'Anatomi • Ön-üst atriyal kas bandı',
          text: 'Bachmann demeti sağ atriyumdan sol atriyum çatısına uzanan geniş subepikardiyal miyokard bandıdır. Renkli bant anatomik ilişkiyi gösterir; gerçek floroskopide ayrı bir yapı olarak görülmez. Bu adımda pacing lead’i gösterilmez.',
          landmark: 'bachmann',
          view: 'bachmann_roof'
        },
        {
          title: 'Karşılaştırma • RAA lead’i, LAO 40°',
          text: 'Sağ atriyal apendiks (RAA) lead’i anterior yerleşimi temsil eder. Referans LAO 40° görünümünde uç sternum yönüne, görüntünün soluna bakar. Bunu sonraki adımlardaki üst septal bölge lead’i ile karşılaştırın; kişiye özgü anatomi projeksiyonu değiştirir.',
          landmark: 'ra',
          view: 'lao40'
        },
        {
          title: 'Bachmann bölgesi • AP projeksiyonu',
          text: 'Lead SVC üzerinden sağ atriyuma ulaşır ve üst anteroseptal bölgenin endokardiyal yüzeyinde sonlanır. AP görünümünde distal yönelim RAA örneğine göre daha medialdir. Bu model epikardiyal bandın içine vida ilerlemesini veya doğrudan demet yakalanmasını simüle etmez.',
          landmark: 'bachmann',
          view: 'ap'
        },
        {
          title: 'Bachmann bölgesi • LAO 40° ve elektriksel değerlendirme',
          text: 'Referans LAO 40° görünümünde üst septal bölge lead’i RAA lead’ine göre daha posteriora, omurga yönüne bakar. Projeksiyon tek başına demet yakalanmasını kanıtlamaz. P dalgası morfolojisi ve süresi ile intrakardiyak elektrogramlar birlikte değerlendirilmelidir; model elektriksel yakalanma ölçümü yapmaz.',
          landmark: 'bachmann',
          view: 'lao40'
        }
      ]
    },
    en: {
      title: 'Bachmann bundle anatomy and area pacing',
      intro: 'Compare the interatrial muscular band with right atrial endocardial area pacing. Geometry is schematic; fluoroscopic placement does not establish electrical capture.',
      steps: [
        {
          title: 'Anatomy • Anterior-superior atrial band',
          text: 'Bachmann bundle is a broad subepicardial myocardial band extending from the right atrium to the left atrial roof. The colored band shows anatomical relationships; it is not separately visible on clinical fluoroscopy. No pacing lead is shown in this step.',
          landmark: 'bachmann',
          view: 'bachmann_roof'
        },
        {
          title: 'Comparison • RAA lead, LAO 40°',
          text: 'The right atrial appendage (RAA) lead represents an anterior position. In the reference LAO 40° projection, its tip points toward the sternum, on the left of the image. Compare this with the high septal region lead in the following steps; individual anatomy affects the projection.',
          landmark: 'ra',
          view: 'lao40'
        },
        {
          title: 'Bachmann bundle area • AP projection',
          text: 'The lead reaches the right atrium through the SVC and terminates on the endocardial surface of the high anteroseptal region. In AP, its distal orientation is more medial than the RAA example. This model does not simulate screw advancement into the epicardial band or direct bundle capture.',
          landmark: 'bachmann',
          view: 'ap'
        },
        {
          title: 'Bachmann bundle area • LAO 40° and electrical assessment',
          text: 'In the reference LAO 40° projection, the high septal region lead points more posteriorly, toward the spine, than the RAA lead. Projection alone does not prove bundle capture. P-wave morphology and duration must be assessed alongside intracardiac electrograms; this model does not measure electrical capture.',
          landmark: 'bachmann',
          view: 'lao40'
        }
      ]
    }
  },
  transseptal: {
    tr: {
      title: 'Transseptal ponksiyon & balon atriyal septostomi',
      intro: 'İnteratriyal septum (fossa ovalis) üzerinden perkütan sol atriyum erişimi: femoral venöz giriş, floroskopik konumlandırma açıları, septal geçiş ve balon septostomi. C-Arm panelinden LAO/RAO açılarını ayarlayın; kaydırıcıyla kateterin ve iğnenin ilerleyişini izleyin.',
      steps: [
        {
          title: 'Perkütan giriş • Femoral ven → IVC → RA',
          text: 'Giriş yeri: sağ femoral ven (perkütan Seldinger tekniği). Kılavuz tel ve kılıf IVC üzerinden sağ atriyuma, oradan SVC seviyesine ilerletilir. Floroskopi: AP 0° projeksiyonda tel omurga sağında IVC-RA hattını izler. İlerleme çubuğu ile rotayı takip edin. Sistem: Mullins veya Swartz kılıf içinde Brockenbrough iğnesi (uçtaki 1,5 cm 18 G\'den 21 G\'ye incelir; göbekteki ok kıvrımın yönünü gösterir). İğne göbeği basınç hattına bağlanır, böylece RA\'dan LA\'ya geçiş eğride hemen görülür. Kesin kontrendikasyonlar yalnız septal trombüs ve septal miksoma/tümördür (Ducrocq ve ark., PCR-EAPCI). Uzlaşı (EHRA 2026): venöz giriş ultrason eşliğinde, iğne cilde 30–45° ve damarla eş eksenli; 7–11 F kısa kılıf. Ponksiyondan önce en az TTE gerekir. Yeni gelişen LA/LAA trombüsünde ve antikoagülasyonun imkânsız olduğu durumda (ör. akut intrakraniyal kanama) kaçının. Standart BRK iğne ucu 19°, BRK-1 53° kıvrımlıdır; 71 cm iğne 63 cm kılıfla, 98/89 cm iğneler 71/61 cm yönlendirilebilir kılıfla kullanılır; kılıf yan portu ve iğne oku saat 4–5:30 yönündedir. Kalın veya anevrizmatik septumda RF iğne (NRG, yaklaşık 10 W 2 sn), SafeSept teli veya VersaCross düşünülür. Varyantlar: PFO erişkinlerin %20–34’ünde, anevrizma çıkıntısı > 10 mm, lipomatöz hipertrofide dar merkez hedeflenir, IVC kesintisinde jugüler veya transhepatik yol kullanılır.',
          landmark: 'ra',
          view: 'anterior'
        },
        {
          title: 'Fossa ovalis konumlandırma • Tenting (LAO 45°)',
          text: 'SVC hazırlık konumundan geri çekilen transseptal sistemin son konumu gösterilir: kılıf IVC ve sağ atriyumdan fossaya uzanır; SVC\'deki önceki konum aynı anda çizilmez. Sistem SVC\'den saat 4 yönünde (büyük LA\'da saat 6\'ya kadar) yavaşça aşağı çekilirken iki "sıçrama" izlenir: SVC\'den RA\'ya, sonra limbusun üzerinden fossa ovalise (yapısal olarak normal kalplerin %90\'ından fazlasında hissedilir). Fossa ovalis yaklaşık 1,5–2,4 cm² ince fibröz bir zondur ve en güvenli giriş yeridir; büyük LA\'da aşağı kayar. İğne ucu fossaya oturur ve membranı çadırlaştırır (tenting). Floroskopik işaret kateterleri: aort köküne retrograd yerleştirilen mavi pigtail kateter nonkoroner cuspa (NCC) oturur ve aort kökünü işaretler; iğne her zaman pigtailin posteroinferiorunda kalmalıdır. Koyu mavi dekapolar CS kateteri koroner sinüs boyunca uzanır ve AV oluğu (septumun alt sınırını) gösterir. Kusp halkaları: yeşil = LCC, turuncu = RCC, camgöbeği = NCC (pigtail yuvası). Açılar: atriyal septum oblik bir düzlemdedir; düz frontal (AP) görüntüde doğrudan profillenemez, bu nedenle LAO, RAO ve lateral projeksiyonlar birlikte değerlendirilir. LAO 45° septumu kenardan (tanjansiyel) gösterir: iğne ucunun septuma dik ve arkaya, omurgaya doğru yönelip yönelmediği burada izlenir. RAO 30° septumu karşıdan görür ve ön-arka konumu (aort ile arka duvar arası) gösterir (Netter Collection, Kardiyovasküler Sistem, 2. baskı, Levha 3-6). Kaynakta RAO 40–50°\'de fossa, aort kökündeki pigtail ucunun 1–3 cm altında; lateral görünümde aort kökü ile omurga arasındaki yatay çizginin 3–5 mm altındadır. EP laboratuvarında His kateteri NCC\'nin alt kenarını, CS kateteri septumun alt ucunu işaretler. Ekoyla hedef: TEE bikaval (90–110°) üst-alt, kısa eksen (30–45°) ön-arka, dört boşluk (0°) mitral düzleme yüksekliği belirler. MitraClip için üst-arka fossa (koaptasyonun 3,5–4 cm üzeri), LAA kapatma için alt-arka, balon mitral komissürotomi için merkez veya hafif alçak nokta seçilir. Kırmızı işaretler tehlike bölgeleri: aort kökü ve posterior LA duvarı (Ducrocq ve ark., PCR-EAPCI). Floroskopik anatomi kaynağına göre bikaval LAO-kaudal görüntü septumun yönünü gösterir, septum RAO-kaudalda karşıdan görülür; mitral işlemde aorta göre posterior ve SVC\'ye yakın ponksiyon mitral düzlemin daha yükseğinde kalır; LAA septumun önünde olduğundan posterior ponksiyon LAA ağzına daha eş eksenli yaklaşım verir (Pighi, Piazza ve ark., PCR-EAPCI floroskopik anatomi). Fossa sınırları (EHRA 2026): üstte ve altta kava ağızları, ön-altta CS ostiumu, ön-üstte aortun nonkoroner sinüsü, önde triküspit septal yaprak bağlantısı, arkada limbus. İşleme göre bölge (Şekil 2; sol panelde Hedef bölgeler anahtarı): PVI ve sol atriyal ablasyonda merkezi ve biraz alçak; sol ventrikül ablasyonunda anterior ve alçak-orta; LAA kapatmada posterior-inferior (ters tavuk kanadı anatomisinde biraz daha anterior); mitral girişimde posterior ve yüksek veya orta yükseklik; PFO üst-ön tarafta. Floroskopide en az iki projeksiyon kullanılır: LAO yüksekliği, RAO ön-arka hizayı gösterir; RAO’da ponksiyon yeri CS ekseni ile omurga arasının ortasındadır. TEER öncesi dört boşlukta çadır ucu ile mitral anulus arası mesafe ölçülür.',
          landmark: 'la',
          view: 'lao'
        },
        {
          title: 'Septal geçiş • İğne + tel LA\'ya (RAO 30°)',
          text: 'Basınç eğrisi ve kontrast ile LA doğrulandıktan sonra iğne fossa ovalisi geçer; kılavuz tel sol üst pulmoner vene (LSPV) yönlendirilir. RAO 30° projeksiyonda iğnenin posterior duvara değil LA ortasına yöneldiği doğrulanır. LA\'ya giriş üç bulgudan en az ikisiyle doğrulanmadan kılıf ilerletilmez: LA basınç eğrisi, parlak kırmızı oksijenli kan, LA\'da dönen kontrast. Kılıf geçince hemen saat 3\'e çevrilir (posterior duvardan uzak). Ekoda çadırın birden kaybolması geçişi gösterir. Heparin ponksiyondan önce vermek uygun olabilir; işlem boyunca ACT > 300 sn hedeflenir (Deisenhofer ve ark., EHRA 2026). Dirençli septumda biriken itme kuvveti tüm sistemi LA\'nın karşı duvarına fırlatabilir: önce yalnız iğne ilerletilir; RF iğne yalnız TEE/ICE çadırı net gösterdiğinde kullanılır. Atriyum dışı ponksiyonda 0,1–0,3 mL kontrastla iğne mi kılıf mı dışarıda ayırt edilir; kılıf perforasyonu çoğunlukla cerrahi gerektirir. Ponksiyon sonrası tansiyon düşüşü ve kalp kenarı hareketinin azalması tamponadı düşündürür (eski seride %1,2): ekoyla perikardiyosentez. Atriyumlar arası yarıktan kalp dışına geçilmişse kılıf geri çekilmez, hasta cerrahiye gider. Aksesuar: TEE/ICE eşliği güvenliği artırır (Ducrocq ve ark., PCR-EAPCI). Doğrulama: aspirasyon, basınç, kontrast, tel veya bunların birleşimi (EHRA 2026). Tel LSPV’ye hafif saat yönü çevirmeyle konur; TEE dört boşlukta telin apendikse girmediği doğrulanır. Aort ponksiyonu (<%0,1): üç düzey vardır (nonkoroner sinüs en sık, sinotübüler bileşke, yükselen aort); yalnız iğne girdiyse geri çekmek yeterlidir, kılıf ilerlediyse tel aortta bırakılır ve hasta yakından izlenir. Tamponad %0,5–2: acil perkütan drenaj, aspirasyon belirgin azalınca protamin. Çok posterior ponksiyon interatriyal reçesse girebilir: salin LA’da görülmezse kontrast verin. Hava embolisinde sağ koroner ST yükselmesi görülür; kılıfı yıkama ve aspirasyon, ağır olguda yüksek hızlı pacing veya noradrenalin.',
          landmark: 'la',
          view: 'rao'
        },
        {
          title: 'Balon atriyal septostomi (statik balon)',
          text: 'İnteratriyal geçişi genişletmek için (ör. kalın/restriktif septum veya şiddetli pulmoner hipertansiyonda sağ kalp dekompresyonu için statik balon dilatasyonu; duktus bağımlı yenidoğan lezyonlarında LA\'dan RA\'ya çekilerek yırtılan Rashkind tekniğinden farklıdır) balon septum hizasında şişirilir; septumun oluşturduğu bel (waist) kaybolana dek dilatasyon yapılır. İlerleme çubuğu balon şişirmeyi simüle eder. Floroskopi: AP 0° veya hafif LAO ile balon beli izlenir. Not: Transseptal ponksiyondan sonra TEE/ICE hemen her olguda küçük bir soldan sağa şant gösterir; 6. ayda yalnız %15\'i kalıcıdır ve kalıcılık kılıf çapıyla ilişkilidir; kapatma büyük defekt, hipoksiyle sağdan sola şant veya hacim yükünde düşünülür (Ducrocq ve ark., PCR-EAPCI). Uzlaşıya göre iatrojenik ASD: 24 F M-TEER sonrası 19 ayda %42 (hepsi soldan sağa, klinik etkisi yok); AF ablasyonunda 8–8,5 F kılıfla tek ponksiyon ve iki kateter sonrası %30. Kapatma: iki yönlü veya sağdan sola şant ve hipoksemi, > 8 mm defekt, paradoksal emboli kaygısı; rutin kapatmanın yararı gösterilmedi (EHRA 2026).',
          landmark: 'ra',
          view: 'anterior'
        }
      ]
    },
    en: {
      title: 'Transseptal puncture & balloon atrial septostomy',
      intro: 'Percutaneous left atrial access across the interatrial septum (fossa ovalis): femoral venous entry, fluoroscopic positioning angles, septal crossing, and balloon septostomy. Set LAO/RAO angles in the C-Arm panel; use the slider to follow catheter and needle advancement.',
      steps: [
        {
          title: 'Percutaneous access • Femoral vein → IVC → RA',
          text: 'Access site: right femoral vein (percutaneous Seldinger technique). The guidewire and sheath are advanced via the IVC into the right atrium and up to the SVC. Fluoroscopy: in AP 0° the wire tracks the IVC-RA line to the right of the spine. Use the progress slider to trace the route. System: a Brockenbrough needle inside a Mullins or Swartz sheath (the distal 1.5 cm narrows from 18 G to 21 G; the hub arrow shows the curve direction). The needle hub is connected to a pressure line so the RA-to-LA change shows at once on the trace. The only absolute contraindications are septal thrombus and a septal myxoma or tumour (Ducrocq et al., PCR-EAPCI). Consensus (EHRA 2026): venous access under ultrasound, the needle at 30–45° to the skin and coaxial with the vein; a 7–11 F short sheath. At least a TTE is needed before the puncture. Avoid it with new left atrial or LAA thrombus and when anticoagulation is impossible (e.g. acute intracranial haemorrhage). The standard BRK needle curves 19°, the BRK-1 53°; a 71 cm needle goes with a 63 cm sheath, 98/89 cm needles with 71/61 cm steerable sheaths; the sheath side port and the needle arrow point to 4–5:30 o\'clock. For a thick or aneurysmal septum consider an RF needle (NRG, about 10 W for 2 s), the SafeSept wire or VersaCross. Variants: PFO in 20–34% of adults, septal aneurysm protrusion > 10 mm, in lipomatous hypertrophy aim at the narrow centre, with an interrupted IVC use a jugular or transhepatic route.',
          landmark: 'ra',
          view: 'anterior'
        },
        {
          title: 'Fossa ovalis positioning • Tenting (LAO 45°)',
          text: 'The final position after withdrawal from the SVC is shown: the sheath runs from the IVC through the right atrium to the fossa; its earlier SVC position is not drawn at the same time. Pulling the system down slowly from the SVC with the curve at about 4 o\'clock (up to 6 o\'clock for a large LA), two jumps are seen: SVC into RA, then over the limbus into the fossa ovalis (felt in over 90% of structurally normal hearts). The fossa ovalis is a thin fibrous zone of about 1.5–2.4 cm² and the safest entry point; it moves down in a large LA. The needle tip settles onto the fossa and tents the membrane. Fluoroscopic landmark catheters: a blue retrograde pigtail seats in the non-coronary cusp (NCC), marking the aortic root; the needle must always stay posteroinferior to the pigtail. The dark-blue decapolar CS catheter lines the coronary sinus, outlining the AV groove (inferior septal border). Cusp rings: green = LCC, orange = RCC, cyan = NCC (pigtail seat). Angles: the atrial septum lies in an oblique plane and cannot be profiled directly in the frontal (AP) view; standard fluoroscopic evaluation uses LAO, RAO and lateral projections together. LAO 45° profiles it tangentially: here the needle tip should point perpendicular to the septum, posteriorly toward the spine. RAO 30° sees the septum en face and shows the anterior-posterior position (between the aorta and the posterior wall) (Netter Collection, Cardiovascular System, 2nd ed., Plate 3-6). In the source, at RAO 40–50° the fossa lies 1–3 cm below the tip of the aortic pigtail; in the lateral view it lies 3–5 mm below a horizontal line from the aortic root to the spine. In the EP lab the His catheter marks the lower edge of the NCC and the CS catheter the bottom of the septum. Echo targeting: on TEE the bicaval view (90–110°) sets superior-inferior, the short axis (30–45°) anterior-posterior and the four-chamber view (0°) the height above the mitral plane. MitraClip uses the superior-posterior fossa (3.5–4 cm above coaptation), LAA occlusion the inferior-posterior fossa, balloon mitral commissurotomy the centre or slightly low. Red markers flag danger zones: the aortic root and the posterior LA wall (Ducrocq et al., PCR-EAPCI). Per the fluoroscopic anatomy source, the bicaval LAO-caudal view shows the septal orientation and the septum is seen en face in RAO-caudal; for mitral work a puncture posterior to the aorta and toward the SVC sits higher above the mitral plane; the LAA lies in front of the septum, so a posterior puncture gives a more coaxial approach to its ostium (Pighi, Piazza et al., PCR-EAPCI fluoroscopic anatomy). Fossa borders (EHRA 2026): the caval orifices above and below, the CS ostium anteroinferiorly, the aortic non-coronary sinus anterosuperiorly, the septal tricuspid leaflet hinge in front and the limbus behind. Site by procedure (Figure 2; Target sites switch in the left panel): central and slightly low for PVI and left atrial ablation; anterior and low-to-mid for left ventricular ablation; posterior-inferior for LAA closure (slightly more anterior in reverse chicken-wing anatomy); posterior and high or mid-height for mitral interventions; the PFO sits superior-anterior. Use at least two fluoroscopic views: LAO shows height, RAO the anterior-posterior alignment, where the puncture should lie midway between the CS axis and the spine. Before TEER measure the distance from the tenting to the mitral annulus on the four-chamber view.',
          landmark: 'la',
          view: 'lao'
        },
        {
          title: 'Septal crossing • Needle + wire into the LA (RAO 30°)',
          text: 'After LA confirmation by pressure waveform and contrast, the needle crosses the fossa ovalis and the guidewire is directed into the left superior pulmonary vein (LSPV). RAO 30° confirms the needle points into the LA body rather than the posterior wall. Do not advance the sheath until at least two of three signs confirm LA entry: LA pressure trace, bright red oxygenated blood, contrast swirling in the LA. Once across, turn the sheath to 3 o\'clock at once (away from the posterior wall). On echo, a sudden loss of tenting confirms the crossing. Giving heparin before the puncture may be appropriate; keep the ACT above 300 s throughout (Deisenhofer et al., EHRA 2026). Stored force on a resistant septum can lunge the whole system across the LA: advance the needle alone first; use an RF needle only when TEE/ICE clearly shows the tent. After a puncture outside the atria, 0.1–0.3 mL of contrast tells needle from sheath perforation; sheath perforation usually needs surgery. A falling blood pressure and reduced heart-border motion after the puncture suggest tamponade (1.2% in an early series): echo-guided pericardiocentesis. If the crossing went outside the heart through the interatrial cleft, do not pull the sheath back; send the patient to surgery. Adjunct TEE/ICE guidance improves safety (Ducrocq et al., PCR-EAPCI). Confirmation: aspiration, pressure, contrast, a wire, or a combination (EHRA 2026). The wire goes into the LSPV with a slight clockwise turn; on the TEE four-chamber view confirm it is not in the appendage. Aortic puncture (<0.1%) occurs at three levels (the non-coronary sinus most often, the sinotubular junction, the ascending aorta); if only the needle entered, withdrawal is enough; if the sheath advanced, keep a wire in the aorta and watch closely. Tamponade 0.5–2%: immediate percutaneous drainage, protamine once aspiration falls markedly. A too-posterior puncture can enter the interatrial recess: if saline is not seen in the LA, inject contrast. Air embolism shows as right coronary ST elevation; flush and aspirate the sheath, in severe cases high-rate pacing or noradrenaline.',
          landmark: 'la',
          view: 'rao'
        },
        {
          title: 'Balloon atrial septostomy (static balloon)',
          text: 'To enlarge an interatrial communication (e.g. static balloon dilation for a thick/restrictive septum or right-heart decompression in severe pulmonary hypertension; distinct from Rashkind tear septostomy pulled from LA to RA in neonatal duct-dependent circulations), the balloon is inflated across the septum and dilated until the septal waist resolves. The progress slider simulates balloon inflation. Fluoroscopy: watch the balloon waist in AP 0° or shallow LAO. Note: after transseptal puncture TEE/ICE shows a small left-to-right shunt in almost every case; only 15% persist at 6 months, persistence tracks sheath size, and closure is considered for a large defect, right-to-left shunting with hypoxia, or volume overload (Ducrocq et al., PCR-EAPCI). Per the consensus, iatrogenic ASD persisted in 42% at 19 months after 24 F M-TEER (all left-to-right, no clinical impact) and in 30% after a single puncture with 8–8.5 F sheaths and two catheters in AF ablation. Closure: bidirectional or right-to-left shunt with hypoxaemia, a defect > 8 mm, concern about paradoxical embolism; routine closure showed no benefit (EHRA 2026).',
          landmark: 'ra',
          view: 'anterior'
        }
      ]
    }
  },
  exam: {
    tr: {
      title: 'Fizik muayene • Oskültasyon, manevralar ve venöz nabız',
      intro: 'Üfürümü seçin, manevrayı uygulayın: model, manevranın ön yük, art yük, kontraktilite, kalp hızı ve sağ kalbe dönüş üzerindeki etkisinden üfürümün artıp azaldığını hesaplar ve ders kitabı tablosu ile karşılaştırır. Fonokardiyogram EKG ve 3B kalp ile aynı döngü saatindedir.',
      steps: [
        { title: 'Oskültasyon odakları ve S2 ayrılması', menuLabel: 'Oskültasyon', examView: 'auscultation', text: 'Göğüs duvarındaki beş odak (A, P, E, T, M) şematik olarak işaretlidir. İnspiryumda sağ kalbe dönüş artar, P2 gecikir ve S2 ayrılması genişler; ekspiryumda daralır. Normal ayrılma pulmoner odakta duyulur.', finding: 'innocent', maneuver: 'inspiration', area: 'pulmonic', view: 'anterior' },
        { title: 'Aort darlığı', text: 'Kapaktan geçen akım arttıkça (çömelme, bacak kaldırma, ekstrasistol sonrası, amil nitrit) üfürüm artar; Valsalva ve ayağa kalkmakla azalır. Karotise yayılır. Lembo 1988: hiçbir manevra tek başına tanı koydurmadı, tanı dışlamayla kondu.', finding: 'aortic_stenosis', maneuver: 'squat', area: 'aortic', view: 'anterior' },
        { title: 'Aort yetersizliği', text: 'Yüksek frekanslı dekreşendo diyastolik üfürüm; hasta öne eğilmiş, ekspiryumda nefes tutarken diyafram ile Erb noktasında dinlenir. El sıkma, çömelme ve arteriyel oklüzyon artırır, amil nitrit azaltır.', finding: 'aortic_regurgitation', maneuver: 'handgrip', area: 'erb', view: 'anterior' },
        { title: 'Mitral darlığı', text: 'Açılma sesinden sonra düşük frekanslı rulman ve sinüs ritminde presistolik belirginleşme. Sol lateral dekübitte apekste çan ile dinlenir; kısa egzersiz veya amil nitrit belirginleştirir. Atriyal fibrilasyonda presistolik belirginleşme kaybolur.', finding: 'mitral_stenosis', maneuver: 'left_lateral', area: 'mitral', view: 'anterior' },
        { title: 'Mitral kapak prolapsusu', text: 'Şiddetten çok zamanlama değişir: LV küçüldükçe (Valsalva, ayağa kalkma) klik S1\'e yaklaşır ve üfürüm uzar; LV büyüdükçe (çömelme, bacak kaldırma) klik gecikir ve üfürüm kısalır. El sıkma için kaynaklar çelişir (Lembo: üfürümü erkene alır).', finding: 'mvp', maneuver: 'valsalva_strain', area: 'mitral', view: 'anterior' },
        { title: 'Masum üfürüm', text: 'Kısa, hafif, erken tepeli ejeksiyon üfürümü; S2 ayrılması normal, başka anormal ses yok. Ayağa kalkınca ve Valsalva ile azalır. Yüksek dereceli (≥ 3/6), diyastolik, holosistolik veya yayılan üfürüm masum sayılmaz.', finding: 'innocent', maneuver: 'stand', area: 'erb', view: 'anterior' },
        { title: 'Atriyal septal defekt: sabit S2 ayrılması', text: 'Pulmoner odakta dinleyin ve solunum seçeneklerini değiştirin. Normalde S2 ayrılması inspiryumda genişler, ekspiryumda kapanır. Atriyal septal defektte ayrılma geniştir ve solunumla değişmez; çünkü venöz dönüşteki değişimi iki atriyum paylaşır. Hafif bir pulmoner akım üfürümü eşlik eder; defektin kendisi ses vermez. Ayrılma süresi öğretim değeridir.', finding: 'asd', maneuver: 'rest', area: 'pulmonic', view: 'anterior' },
        { title: 'Perikard: frotman, tamponad ve konstriksiyon', text: 'Akut perikarditte frotmanın üç bileşeni olabilir: atriyal sistol, ventriküler sistol ve erken diyastol. Pozisyonu "Oturur, öne eğilmiş" yapın: frotman belirginleşir. Bulgu listesinden tamponadı seçin: kalp sesleri derinden gelir, kan basıncı düşük ve nabız basıncı dardır, venöz basınç yüksektir (Beck triadı). Konstriksiyonda erken diyastolde perikardiyal knock duyulur ve venöz basınç inspiryumda yükselir (Kussmaul). Boyun ve nabız kartı her lezyonun venöz paternini gösterir.', finding: 'acute_pericarditis', maneuver: 'rest', area: 'tricuspid', view: 'anterior' },
        { title: 'Solunum: sağ mı sol mu?', menuLabel: 'Manevralar', examView: 'maneuvers', text: 'Sağ kalp üfürümleri inspiryumda artar (Carvallo), ekspiryumda azalır. Lembo 1988: bu yanıt sağ kalp üfürümlerini %100 duyarlılık, %88 özgüllükle ayırır. Sol kalp üfürümlerinin çoğu inspiryumda azalır, ekspiryumda artar (Lembo: AS %75, HOKM %90, MY %67, VSD %70 azalma).', finding: 'tricuspid_regurgitation', maneuver: 'inspiration', area: 'tricuspid', view: 'anterior' },
        { title: 'HOKM: dinamik LVOT obstrüksiyonu', text: 'Hipertrofik septum ile sistolde öne hareket eden anterior mitral yaprakçık (SAM) çıkış yolunu daraltır. Gradyan sabit değildir: LV küçüldükçe, aort basıncı düştükçe ve kontraktilite arttıkça büyür. İstirahatte ≥ 30 mmHg obstrüktif, provokasyonla ≥ 50 mmHg semptomatik hastada septal redüksiyon eşiğidir.', finding: 'hocm', maneuver: 'rest', area: 'erb', view: 'anterior' },
        { title: 'HOKM: Valsalva ve ayağa kalkma', text: 'Valsalva ıkınma fazında venöz dönüş ve LV boyutu düşer; ayağa kalkınca kan bacaklarda göllenir. İkisi de gradyanı ve üfürümü artırır. Lembo 1988: Valsalva ile artış Se %65, Sp %96; çömelmeden ayağa kalkışta artış Se %95, Sp %84.', finding: 'hocm', maneuver: 'valsalva_strain', area: 'erb', view: 'anterior' },
        { title: 'HOKM: çömelme, bacak kaldırma, el sıkma', text: 'Çömelme venöz dönüşü ve sistemik direnci birlikte artırır, bacak kaldırma LV\'yi doldurur, el sıkma art yükü artırır: üçü de obstrüksiyonu ve üfürümü azaltır. Lembo 1988: çömelmede azalma Se %95, Sp %85; pasif bacak kaldırmada Se %85, Sp %91; el sıkmada Se %85, Sp %75.', finding: 'hocm', maneuver: 'squat', area: 'erb', view: 'anterior' },
        { title: 'Ekstrasistol sonrası atım: HOKM mi aort darlığı mı?', text: 'Kompansatuvar duraklamadan sonraki atımda doluş ve kontraktilite artar. Sabit aort darlığında üfürüm ve nabız basıncı artar; HOKM\'de gradyan artarken aort nabız basıncı düşer (Brockenbrough-Braunwald-Morrow). Mitral yetersizliği bu atımda değişmez.', finding: 'hocm', maneuver: 'post_pvc', area: 'erb', view: 'anterior' },
        { title: 'Mitral yetersizliği ve VSD: art yük manevraları', text: 'El sıkma ve geçici arteriyel oklüzyon art yükü artırıp geri kaçışı büyütür; amil nitrit azaltır. Lembo 1988: el sıkmada artış Se %68, Sp %92; arteriyel oklüzyonda Se %78, Sp %100; amil nitritle azalma Se %80, Sp %90 (MY veya VSD).', finding: 'mitral_regurgitation', maneuver: 'handgrip', area: 'mitral', view: 'anterior' },
        { title: 'Yatak başı: baştan ayağa periferik bulgular', menuLabel: 'Yatak başı', examView: 'bedside', text: 'Yatak başı sekmesine geçildi. Figürdeki yedi istasyon baştan ayağa sıralıdır; bir istasyona basın. Her istasyonda bu lezyonda beklenen bulgular ve aranıp bulunmaması gerekenler ayrı listelenir. Kronik ciddi aort yetersizliğinde geniş nabız basıncının periferik bulguları görülür: çöken nabız, Quincke, de Musset, Traube, Duroziez ve Hill. Bu bulguların duyarlılığı düşüktür ve bir bölümü tartışmalıdır. Sayısal örnekler modelin kan basıncından hesaplanır; lezyonu değiştirip karşılaştırın.', finding: 'aortic_regurgitation', station: 'hands', view: 'anterior' },
        { title: 'Juguler venöz nabız: dalgalar ve kalp döngüsü', menuLabel: 'Venöz basınç (JVP)', examView: 'jvp', text: 'Venöz basınç sekmesine geçildi. Şematik sağ atriyum basıncı EKG, S1/S2 ve triküspit açık bandıyla aynı saatte. a: atriyal kasılma (P dalgasından sonra); x: atriyal gevşeme; c: kapanan triküspitin kabarması (QRS/S1); x′: sistolde anulusun inişi; v: kapalı kapağa karşı atriyal doluş; y: kapak açılınca boşalma. Bir dalgaya tıklayın: imleç ve 3B kalp o faza gider. Ortalama basınç (mmHg) ile boyundaki yükseklik (sternal açının üstünde cm) ayrı büyüklüklerdir.', jvp: { scenario: 'normal', respiration: 'exp', wave: 'a' }, landmark: 'ra', view: 'anterior' },
        { title: 'Triküspit yetersizliği ve darlığı', text: 'Triküspit yetersizliğinde sistolik geri akım c ve v dalgalarını birleştirir, x′ inişi kaybolur ve y hızlı ve derindir. Triküspit darlığında (sinüs ritmi) boşalmaya direnç büyük a dalgası ve yavaş y verir. Örüntü menüsünden ikisini karşılaştırın; kesikli çizgi aynı eksende normaldir.', jvp: { scenario: 'tr', respiration: 'exp', wave: 'cv' }, landmark: 'tricuspid', view: 'anterior' },
        { title: 'Konstriksiyon ve tamponad: y inişi', text: 'İkisinde de basınç yüksektir ama y inişi zıt davranır. Konstriksiyonda erken doluş hızlıdır, sonra perikard doluşu aniden durdurur: derin, hızlı y. Tamponadda erken diyastolik doluş baştan kısıtlıdır: y baskılanır, sistolik x′ belirgindir. Ortalama basınçlar kateterizasyon modülündeki senaryolarla aynıdır. Örüntü bir tanı değildir.', jvp: { scenario: 'constriction', respiration: 'exp', wave: 'y' }, landmark: 'ra', view: 'anterior' },
        { title: 'Solunum ve Kussmaul bulgusu', text: 'İnspiryum düğmesine basın. Normalde spontan inspiryumda venöz basınç düşer, sağ kalbe dönüş artar. Konstriksiyonda artan dönüşü sağ kalp kabul edemez; basınç düşmez, yükselir (Kussmaul). Saf tamponadda bu şema Kussmaul vermez: dolgun boyun venleri ile Kussmaul aynı şey değildir.', jvp: { scenario: 'constriction', respiration: 'insp' }, landmark: 'ra', view: 'anterior' },
        { title: 'Ritim şeritleri: AF ve cannon a', text: 'Görünüm menüsünden ritim şeridi seçildi; şerit kendi saniye saatinde oynar ve 3B kalp ventrikül fazını izler. AV dissosiyasyonunda atriyum ve ventrikül ayrı saatlerde kasılır: atriyal kasılma kapalı triküspite denk gelirse cannon a, açık kapağa denk gelirse sıradan a oluşur. Atriyal hızı değiştirip örüntüyü izleyin. Atriyal fibrilasyon şeridinde RR düzensizdir (sabit tohum) ve a dalgası yoktur.', jvp: { view: 'avd' }, landmark: 'ra', view: 'anterior' },
        { title: 'Abdominojuguler test ve ventilatör', text: 'Protokol zamanlamasıyla değerlendirme: 10 s karın basısı boyunca yükselişin son 5 saniyede ≥ 4 cm sürmesi ve bırakınca ≥ 4 cm düşmesi gerekir. Normal yanıtta geçici yükseliş eşiği kısa süre geçse de pozitif sayılmaz. Yanıt menüsünden ikisini karşılaştırın. Pozitif basınçlı ventilasyon ayrı bir moddur: ventilatör inspiryumunda basınç yükselir, PEEP ekspiryum sonu düzeyini artırır; değer ekspiryum sonunda okunur.', jvp: { view: 'ajr', response: 'sustained' }, landmark: 'ra', view: 'anterior' }
      ]
    },
    en: {
      title: 'Physical examination • Auscultation, maneuvers and venous pulse',
      intro: 'Pick a murmur and apply a maneuver: from the maneuver\'s effect on preload, afterload, contractility, heart rate and right-heart return, the model computes whether the murmur becomes louder or softer and compares it with the textbook table. The phonocardiogram shares the cycle clock with the ECG and the 3D heart.',
      steps: [
        { title: 'Auscultation areas and S2 splitting', menuLabel: 'Auscultation', examView: 'auscultation', text: 'The five chest-wall areas (A, P, E, T, M) are marked schematically. With inspiration right-heart return rises, P2 is delayed and S2 splitting widens; it narrows on expiration. Normal splitting is heard at the pulmonic area.', finding: 'innocent', maneuver: 'inspiration', area: 'pulmonic', view: 'anterior' },
        { title: 'Aortic stenosis', text: 'The murmur becomes louder with flow across the valve (squatting, leg raise, the beat after a PVC, amyl nitrite) and softer with Valsalva and standing. It radiates to the carotids. Lembo 1988: no single maneuver identified it; the diagnosis was made by exclusion.', finding: 'aortic_stenosis', maneuver: 'squat', area: 'aortic', view: 'anterior' },
        { title: 'Aortic regurgitation', text: 'A high-pitched decrescendo diastolic murmur; listen at Erb\'s point with the diaphragm, patient sitting forward in held expiration. Handgrip, squatting and arterial occlusion increase it, amyl nitrite decreases it.', finding: 'aortic_regurgitation', maneuver: 'handgrip', area: 'erb', view: 'anterior' },
        { title: 'Mitral stenosis', text: 'A low-pitched rumble after an opening snap with presystolic accentuation in sinus rhythm. Listen with the bell at the apex in left lateral decubitus; brief exercise or amyl nitrite bring it out. Presystolic accentuation disappears in atrial fibrillation.', finding: 'mitral_stenosis', maneuver: 'left_lateral', area: 'mitral', view: 'anterior' },
        { title: 'Mitral valve prolapse', text: 'Timing changes more than loudness: as the LV gets smaller (Valsalva, standing) the click moves toward S1 and the murmur lengthens; as it enlarges (squatting, leg raise) the click is delayed and the murmur shortens. Sources disagree on handgrip (Lembo: makes the murmur earlier).', finding: 'mvp', maneuver: 'valsalva_strain', area: 'mitral', view: 'anterior' },
        { title: 'Innocent murmur', text: 'A short, soft, early-peaking ejection murmur with normal S2 splitting and no other abnormal sounds. It becomes softer on standing and with Valsalva. A murmur that is loud (≥ 3/6), diastolic, holosystolic or radiating is not innocent.', finding: 'innocent', maneuver: 'stand', area: 'erb', view: 'anterior' },
        { title: 'Atrial septal defect: fixed S2 splitting', text: 'Listen at the pulmonic area and change the breathing options. Normally the S2 split widens in inspiration and closes in expiration. In an atrial septal defect the split is wide and does not change with breathing, because the two atria share the change in venous return. A soft pulmonary flow murmur comes with it; the defect itself is silent. The split timing is a teaching value.', finding: 'asd', maneuver: 'rest', area: 'pulmonic', view: 'anterior' },
        { title: 'Pericardium: rub, tamponade and constriction', text: 'The rub of acute pericarditis can have three components: atrial systole, ventricular systole and early diastole. Set the position to "Sitting, leaning forward": the rub becomes louder. Choose tamponade in the finding list: the heart sounds are distant, the blood pressure is low with a narrow pulse pressure, and the venous pressure is high (Beck triad). In constriction a pericardial knock is heard in early diastole and the venous pressure rises in inspiration (Kussmaul sign). The neck and pulse card shows the venous pattern of each lesion.', finding: 'acute_pericarditis', maneuver: 'rest', area: 'tricuspid', view: 'anterior' },
        { title: 'Respiration: right or left?', menuLabel: 'Maneuvers', examView: 'maneuvers', text: 'Right-sided murmurs grow with inspiration (Carvallo) and soften with expiration. Lembo 1988: this response identified right-sided murmurs with 100% sensitivity and 88% specificity. Most left-sided murmurs fall with inspiration and rise with expiration (Lembo: AS 75%, HCM 90%, MR 67%, VSD 70% decrease).', finding: 'tricuspid_regurgitation', maneuver: 'inspiration', area: 'tricuspid', view: 'anterior' },
        { title: 'HOCM: dynamic LVOT obstruction', text: 'The hypertrophied septum and the anterior mitral leaflet moving forward in systole (SAM) narrow the outflow tract. The gradient is not fixed: it increases as the LV gets smaller, aortic pressure falls and contractility rises. At rest ≥ 30 mmHg is obstructive; ≥ 50 mmHg with provocation is the septal reduction threshold in symptomatic patients.', finding: 'hocm', maneuver: 'rest', area: 'erb', view: 'anterior' },
        { title: 'HOCM: Valsalva and standing', text: 'The Valsalva strain phase lowers venous return and LV size; on standing blood pools in the legs. Both raise the gradient and the murmur. Lembo 1988: louder with Valsalva Se 65%, Sp 96%; louder on squat-to-stand Se 95%, Sp 84%.', finding: 'hocm', maneuver: 'valsalva_strain', area: 'erb', view: 'anterior' },
        { title: 'HOCM: squatting, leg raise, handgrip', text: 'Squatting raises venous return and systemic resistance together, leg raise fills the LV, handgrip raises afterload: all three relieve the obstruction and soften the murmur. Lembo 1988: softer on squatting Se 95%, Sp 85%; passive leg raise Se 85%, Sp 91%; handgrip Se 85%, Sp 75%.', finding: 'hocm', maneuver: 'squat', area: 'erb', view: 'anterior' },
        { title: 'The beat after a PVC: HOCM or aortic stenosis?', text: 'After the compensatory pause filling and contractility rise. In fixed aortic stenosis the murmur and the pulse pressure increase; in HOCM the gradient rises while the aortic pulse pressure falls (Brockenbrough-Braunwald-Morrow). Mitral regurgitation does not change on that beat.', finding: 'hocm', maneuver: 'post_pvc', area: 'erb', view: 'anterior' },
        { title: 'Mitral regurgitation and VSD: afterload maneuvers', text: 'Handgrip and transient arterial occlusion raise afterload and the regurgitant flow; amyl nitrite lowers it. Lembo 1988: louder with handgrip Se 68%, Sp 92%; with arterial occlusion Se 78%, Sp 100%; softer with amyl nitrite Se 80%, Sp 90% (MR or VSD).', finding: 'mitral_regurgitation', maneuver: 'handgrip', area: 'mitral', view: 'anterior' },
        { title: 'Bedside: peripheral signs from head to feet', menuLabel: 'Bedside', examView: 'bedside', text: 'The bedside tab is open. The seven stations on the figure run from head to feet; press one. Each station lists the signs expected with this lesion and, apart from them, the signs to look for that should not be there. Chronic severe aortic regurgitation shows the peripheral signs of a wide pulse pressure: collapsing pulse, Quincke, de Musset, Traube, Duroziez and Hill. Their sensitivity is low and several are disputed. Numeric examples are computed from the model blood pressure; change the lesion and compare.', finding: 'aortic_regurgitation', station: 'hands', view: 'anterior' },
        { title: 'Jugular venous pulse: waves and the cardiac cycle', menuLabel: 'Venous pressure (JVP)', examView: 'jvp', text: 'The venous pressure tab is open. The schematic right atrial pressure runs on the same clock as the ECG, S1/S2 and the tricuspid-open band. a: atrial contraction (after the P wave); x: atrial relaxation; c: bulging of the closing tricuspid valve (QRS/S1); x′: annular descent in systole; v: atrial filling against the closed valve; y: emptying when the valve opens. Click a wave: the cursor and the 3D heart go to its phase. Mean pressure (mmHg) and the height at the neck (cm above the sternal angle) are different quantities.', jvp: { scenario: 'normal', respiration: 'exp', wave: 'a' }, landmark: 'ra', view: 'anterior' },
        { title: 'Tricuspid regurgitation and stenosis', text: 'In tricuspid regurgitation systolic backflow merges the c and v waves, the x′ descent is lost and the y is rapid and deep. In tricuspid stenosis (sinus rhythm) resistance to emptying gives a large a wave and a slow y. Compare the two from the pattern menu; the dashed line is normal on the same axis.', jvp: { scenario: 'tr', respiration: 'exp', wave: 'cv' }, landmark: 'tricuspid', view: 'anterior' },
        { title: 'Constriction and tamponade: the y descent', text: 'Both have high pressure, but the y descent behaves oppositely. In constriction early filling is rapid, then the pericardium stops it abruptly: a deep, rapid y. In tamponade early diastolic filling is restricted from the start: the y is blunted and the systolic x′ is prominent. The mean pressures match the catheterization scenarios. A pattern is not a diagnosis.', jvp: { scenario: 'constriction', respiration: 'exp', wave: 'y' }, landmark: 'ra', view: 'anterior' },
        { title: 'Breathing and Kussmaul’s sign', text: 'Press Inspiration. Normally the venous pressure falls on spontaneous inspiration while return to the right heart increases. In constriction the right heart cannot accept the extra return; the pressure does not fall but rises (Kussmaul). In pure tamponade this schematic gives no Kussmaul response: full neck veins are not the same as Kussmaul.', jvp: { scenario: 'constriction', respiration: 'insp' }, landmark: 'ra', view: 'anterior' },
        { title: 'Rhythm strips: AF and cannon a', text: 'A rhythm strip is selected in the View menu; it runs on its own clock in seconds and the 3D heart follows its ventricular phase. In AV dissociation atria and ventricles contract on separate clocks: an atrial contraction that meets the closed tricuspid valve gives a cannon a, one with the valve open an ordinary a. Change the atrial rate and watch the pattern. The atrial fibrillation strip has irregular RR (fixed seed) and no a wave.', jvp: { view: 'avd' }, landmark: 'ra', view: 'anterior' },
        { title: 'Abdominojugular test and the ventilator', text: 'Judged by protocol timing: during 10 s of abdominal compression the rise must hold ≥ 4 cm through the last 5 s and fall ≥ 4 cm on release. A normal transient rise may cross the threshold briefly and is still not positive. Compare both in the Response menu. Positive pressure ventilation is a separate mode: pressure rises in ventilator inspiration and PEEP raises the end-expiratory level; read the value at end expiration.', jvp: { view: 'ajr', response: 'sustained' }, landmark: 'ra', view: 'anterior' }
      ]
    }
  },
  echo: {
    tr: {
      title: 'Transtorasik eko (TTE) • anatomik kesit eğitimi',
      intro: 'Prob, ultrason düzlemi ve 3B anatomi solda; aynı düzlemden hesaplanan 2B sektör kesiti sağda. Kesit, atımın o anki fazındaki geometriden hesaplanır; dondurmak iki görüntüyü birlikte durdurur. Bu bir prob-kesit-anatomi eğitimidir: gerçek ultrason, Doppler veya ölçüm değildir.',
      steps: [
        {
          title: 'TTE: pencereler ve 8 temel görünüm',
          text: 'Parasternal pencere: PLAX (LV, mitral kapak, LVOT ve aort kökü ilişkisi) ve üç kısa eksen düzeyi (aort kapağı, mitral kapak, papiller kaslar). Apikal pencere: dört, iki ve üç boşluk; prob LV ekseni etrafında döndürülerek elde edilir. Subkostal dört boşluk. İşaret (yeşil nokta) ekranın sağ tarafına karşılık gelir. Rotasyon işaretin yönünü, tilt düzlemi dik yönde, rock düzlem içinde açıyı değiştirir. Apikal görünümlerde geri bildirim, LV\'nin kısalıp kısalmadığını (foreshortening) da değerlendirir.',
          landmark: 'lv', view: 'anterior', echo: { modality: 'tte', view: 'plax' }
        },
        {
          title: 'Görev: görünümü bulun',
          text: 'Prob, hedef görünümün penceresinde rastgele rotasyon, tilt ve rock ile başlar. Kontrollerle hedefi bulun. Geri bildirim yalnız açıya bakmaz: gerekli yapıların kesitte olması, olmaması gereken yapıların (ör. apikal dört boşlukta aort çıkış yolu) ve apeksin kısalmaması birlikte değerlendirilir. Eşikler uzman kalibrasyonu yapılmamış öğretim değerleridir. Etiketleri kapatarak kendinizi sınayın.',
          landmark: 'lv', view: 'anterior', echo: { modality: 'tte', task: true }
        },
        {
          title: 'Sınırlar: bu görüntü neyi göstermez?',
          text: 'Kesit, atlas yüzeylerinin düzlemle kesişimidir; miyokard kalınlığı, doku dokusu (speckle) ve artefaktlar yoktur. Şematik gri görünüm gerçek B-mod değildir; renkli akış Doppler, spektral Doppler, M-mode ve ölçümler yoktur. Akustik pencere ve kaburga gölgesi yoktur. TTE probu kalbi saran şematik bir göğüs yüzeyine (elipsoit) oturur; pencereler bu yüzeydeki başlangıç noktalarıdır ve kaydırma yüzeyde kalır. Kaburgalar ve gerçek göğüs duvarı modellenmez. Hazır pozlar bu atlasta otomatik aranmıştır ve ekokardiyografi uzmanı onayından geçmemiştir. Atlas, proje sahibinin özgün tasarımıdır. Modülün klinik eğitim geçerliliği bağımsız uzman incelemesi gerektirir.',
          landmark: 'lv', view: 'anterior', echo: { modality: 'tte', view: 'a4c' }
        }
      ]
    },
    en: {
      title: 'Transthoracic echo (TTE) • anatomical section training',
      intro: 'Probe, ultrasound plane and 3D anatomy on the left; the 2D sector section of the same plane on the right. The section is computed from the geometry at the current phase of the beat; freezing stops both images together. This is probe-section-anatomy training: not real ultrasound, Doppler or measurement.',
      steps: [
        {
          title: 'TTE: windows and 8 basic views',
          text: 'Parasternal window: PLAX (relation of the LV, mitral valve, LVOT and aortic root) and three short-axis levels (aortic valve, mitral valve, papillary muscles). Apical window: four, two and three chambers, obtained by rotating the probe about the LV axis. Subcostal four-chamber. The index marker (green dot) corresponds to the right side of the screen. Rotation turns the marker, tilt moves the plane across itself, rock changes the angle within the plane. In apical views the feedback also checks whether the LV is foreshortened.',
          landmark: 'lv', view: 'anterior', echo: { modality: 'tte', view: 'plax' }
        },
        {
          title: 'Task: find the view',
          text: 'The probe starts in the target view\'s window with a random rotation, tilt and rock. Find the target with the controls. The feedback does not rely on the angle alone: it checks that the required structures are in the section, that structures that should not be there are absent (for example the outflow tract in the apical four-chamber view), and that the apex is not foreshortened. Thresholds are teaching values without expert calibration. Turn the labels off to test yourself.',
          landmark: 'lv', view: 'anterior', echo: { modality: 'tte', task: true }
        },
        {
          title: 'Limits: what this image does not show',
          text: 'The section is where the plane cuts the atlas surfaces; there is no myocardial thickness, tissue texture (speckle) or artefact. The schematic grey look is not real B-mode; there is no colour or spectral Doppler, M-mode or measurement. There is no acoustic window or rib shadow. The TTE probe sits on a schematic chest surface (an ellipsoid) around the heart; the windows are starting points on it and sliding stays on it. Ribs and the real chest wall are not modelled. Presets were searched automatically on this atlas and have not been reviewed by an echocardiographer. The atlas is an original design by the project owner. Clinical training validity requires independent expert review.',
          landmark: 'lv', view: 'anterior', echo: { modality: 'tte', view: 'a4c' }
        }
      ]
    }
  },
  ice: {
    tr: {
      title: 'İntrakardiyak eko (ICE) • sağ ve sol kalp boşluklarından anatomik kesit',
      intro: 'Phased-array ICE kateteri femoral venden IVC yoluyla sağ atriyumun ortasına yerleşir; yandan bakan sektör kateterin uzun eksenini içerir. Saat yönünde rotasyon home görünümünden başlayarak sırasıyla daha posterior yapıları getirir. Kesit, atımın o anki fazındaki geometriden hesaplanır; prob ayarları ve görünümler atlasta otomatik kalibre edilmiştir, uzman onayı yoktur. Gerçek B-mod veya Doppler değildir.',
      steps: [
        {
          title: 'ICE kateteri ve home görünümü',
          text: 'Kateter (ör. 8-10 Fr, 5-10 MHz, dört yönlü uç büküm) femoral venden IVC üzerinden orta RA\'ya nötr konumda ilerletilir; sol femoral ven kullanılırsa sağ taraf cihazlara kalır. Üç hareket ayrıdır: ilerletme ve geri çekme kateteri RA ekseni boyunca kaydırır, sap rotasyonu transdüser yüzünü şaft çevresinde döndürür, iki büküm düğmesi distal segmenti eğer (ön düğme ucu transdüser yüzüne doğru, sol düğme düzlem dışına; adlar home pozisyonuna göredir). Home görünümünde (nötr, saat yönü 15–30°) yakın alanda RA, sonra triküspit kapak ve RV görülür; aort kapağı görüntünün sağında yardımcı yapı olarak belirebilir. Mekanik (rotasyonel) ICE ise kateteri çevreleyen 360° kesit verir ve Doppler içermez (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020).',
          landmark: 'ra', view: 'anterior', echo: { modality: 'ice', view: 'ice-home' }
        },
        {
          title: 'Çıkış yolları: RVOT ve pulmoner kapak, ardından LVOT',
          text: 'Home\'dan saat yönünde yaklaşık 15° çevirin: 30–40°\'de aort kapağı yakın alanda, RVOT ve pulmoner kapak uzak alanda görülür. Birkaç derece daha (~45°) aort kapağı uzun eksen ve LVOT gelir; TAVI\'de kapak düzlemini gölgelemez (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020). "Sonraki görünüme geç" düğmesi kateteri adım adım götürür; yapıların sektöre girip çıkışını izleyin.',
          landmark: 'ra', view: 'anterior', echo: { modality: 'ice', view: 'ice-rvot' }
        },
        {
          title: 'Mitral kapak ve LAA',
          text: 'Saat yönünde 60–80°: septum, LA, mitral kapak ve LV; LAA görüntünün sağında tanınabilir bir lob olarak görülmelidir (mitral renkli Doppler ve LA trombüsü taraması için). Sağ atriyumdan LAA uzak alandadır; çözünürlük sınırlıdır (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020).',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-mitral-laa' }
        },
        {
          title: 'Sol pulmoner venler',
          text: 'Kateter yüksek RA\'da, saat yönünde 90–100°: sol üst ve sol alt pulmoner ven ("pantolon paçaları"), ağızları LA\'ya açılır; PVİ\'de ostiyumların izlendiği görünüm (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020). Model, iki sol venin ve ağızlarının birlikte görünmesini arar; sağ venler bu görünümün hedefi değildir.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-left-pv' }
        },
        {
          title: 'Septal kısa eksen: transseptal çalışma görünümü',
          text: 'Posterior ve sağa büküm ile ek saat yönü rotasyon (100–150°) septal kısa ekseni verir: yakında RA, ortada interatriyal septum ve fossa ovalis, uzakta LA, septumun önünde aort kökü. Transseptal ponksiyon ve ASD/PFO kapatmanın çalışma görünümüdür. Aort kökü septumun önünde görülür; ponksiyon için ondan uzak, aortu içermeyen daha posterior bir nokta seçilir; Panelin altındaki fossa haritası septumu RA\'dan gösterir (üst yukarıda, ön sağda) ve kesitin geçtiği sektörleri (S, AS, AI, I, PI, PS) parlatır: bu görünüm ön–arka yönü, TEE bikaval üst–alt yönü verir; ikisi birlikte ponksiyon yerini sektöre yerleştirir. ASD kapatmada süperior, inferior, posterior ve atriyoventriküler kenarlarda en az 5 mm aranır; anterosüperior (aortik) kenarın kısa olması sıktır ve diğer kenarlar yeterli tutuş sağlıyorsa tek başına kontrendikasyon oluşturmaz (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020).',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-septal-sax' }
        },
        {
          title: 'Transseptal ponksiyon: şematik aşamalar',
          text: 'Septal kısa eksende dört aşamayı izleyin: hedef septum ve fossa, iğnenin RA tarafından yaklaşımı, temas ve LA\'ya doğru çadırlanma, geçiş. Ponksiyondan önce en belirgin çadırlanma noktasını net görün; LA\'daki kılıfı serum, kontrast veya renkli akımla doğrulayın (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020). Aşamalar 3B sahnede ve kesitte aynı şematik geometriden çizilir; gerçek temas, doku direnci veya güvenli ponksiyon kanıtı değildir.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-septal-sax', transseptal: 'tenting' }
        },
        {
          title: 'Sağ pulmoner venler',
          text: 'Posterior bükümü koruyup saat yönünde 150–180° devam edin: sağ üst ve sağ alt pulmoner ven, ağızları LA\'ya açılır; sağ PA görülebilir (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020). Model sağ PA\'yı yardımcı yapı sayar; sol venler bu görünümün hedefi değildir.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-right-pv' }
        },
        {
          title: 'SVC ve RA bileşkesi',
          text: 'Saat yönünde 210–240° ve hafif ilerletme: RA\'nın SVC\'ye açıldığı bileşke, arkada LA. SVC\'den aortik ark dalları bile görülebilir (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020). Bu atlasta kateter ekseni doğrudan SVC\'ye baktığından hazır poz kaynaktan farklı olarak güçlü posterior büküm kullanır; fark görünümün yanında belirtilir.',
          landmark: 'ra', view: 'anterior', echo: { modality: 'ice', view: 'ice-svc' }
        },
        {
          title: 'Sol atriyuma geçiş ve LA home görünümü',
          text: 'ICE kateteri septumu iki yolla geçer: ayrı bir transseptal ponksiyonla 8,5 F SL1 kılıf içinden 8 F kateterle (9 F ViewFlex standart 8,5 F kılıfa girmez, Agilis kılıf ICE kateterinden uzundur) ya da kılıfsız olarak: ponksiyondan sonra kılavuz tel sol pulmoner vende bırakılır, kılıf ve dilatatör RA\'ya çekilir, ICE kateteri teli izleyerek LA\'ya ilerletilir. Floroskopisiz geçişte transseptal görünümde tel fossadayken kateter hafif ilerletilip anteriora bükülerek ucu telin uzun eksenine hizalanır ve nazikçe itilir. LA ortasında transdüser LAA\'ya bakınca LA home görünümü gelir: LAA ve mitral anulus panoramik görülür; transseptal yere göre hafif posterior büküm gerekebilir. LAA trombüsü sağdan dışlanmış olsa da burada yeniden dışlanır; skarlı veya önceden ablasyon yapılmış LA\'da sağdan görülmeyen küçük duvar trombüsleri de LA\'dan görülebilir. LAA kapatmada home görünümü TEE 90° görünümüne, LSPV görünümü 45°\'ye, supramitral görünüm 135°\'ye ve RAO kaudal floroskopiye karşılık gelir; ostium ve iniş bölgesi üç görünümde de ölçülür (Enriquez ve ark., Heart Rhythm 2026). Modeldeki LA yolu fossadan LA merkezine uzanan şematik bir eksendir; kılıf ve tel çizilmez.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-home' }
        },
        {
          title: 'LA turu: sol pulmoner venler',
          text: 'Home\'dan saat yönünde çevirince sol venler gelir: sağa bükümle sol üst pulmoner ven, LAA\'dan Coumadin (sol lateral) sırtıyla ayrılır; sola bükümle sol alt ven (LIPV düğmesi). Sağdan ICE venleri çoğunlukla kısa eksende gösterir; LA\'dan venler uzun eksende görülür, ablasyon için daha elverişlidir (Enriquez ve ark., Heart Rhythm 2026). Coumadin sırtı modelde ayrı bir yapı olarak puanlanmaz; LSPV ile LAA arasındaki dar alan olarak görülür.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-lspv' }
        },
        {
          title: 'LA turu: mitral istmus',
          text: 'Posterior bükümle mitral istmus görünür ve sağa-sola bükümle taranır: LIPV ağzından lateral mitral anulusa uzanır; anulus tarafında büyük kardiyak ven (CS) ve daha küçük sirkumfleks arter seçilir. Bu görünüm istmusun kalınlığını ve damar ilişkisini gösterir: koroner ven içinden ablasyonu yönlendirir ve pulsed field ile doğrudan sirkumfleks üzerine uygulamadan kaçınmaya yardım eder; bazen özofagus da lateral LA boyunca görülür (Enriquez ve ark., Heart Rhythm 2026). Modelde sirkumfleks arter kesite girmez; koroner sinüs görülebilir. Bu atlasta mitral kapak kesitte kalır ama atımla kesit değişir: geri bildirim diyastol sonu geometrisindedir.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-mitral-isthmus' }
        },
        {
          title: 'Posterior duvar ve özofagus',
          text: 'Kateteri hafif geri çekip saat yönünde devam edin: LA posterior duvarı ve arkasında, omurga ile inen aort arasında özofagus görülür; çoğu hastada sol venlerin antrumuna daha yakındır. Duvar kalınlığı RF dozunu ayarlamaya yardım eder; duvarın arkasındaki karanlık boşluk oblik sinüstür, perikardiyal sıvıda belirginleşir (Enriquez ve ark., Heart Rhythm 2026). Özofagus modelde LA seviyesinde şematik bir noktadır.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-posterior' }
        },
        {
          title: 'Sağ venler ve LA çatısı',
          text: 'Saat yönünde devam: sağ alt ven (RIPV düğmesi; gerekirse anterior büküm), sonra sağ üst ven ve LA çatısı; Bachmann demetinin septal tarafı burada tanınır. Sağ frenik sinir çoğu hastada RSPV antrumu boyunca parlak (hiperekojen), ortası bazen koyu bir bant olarak görülür; ablasyon kateterinin yakınında yüksek çıkışlı pacing frenik yakalama verir. Daha saat yönü SVC ve PA\'yı getirir (Enriquez ve ark., Heart Rhythm 2026). Bachmann demeti ve frenik sinir modelde puanlanmaz; bu atlasta RSPV, RIPV\'den önce ve anterior bükümle gelir (atlas notu).',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-rspv' }
        },
        {
          title: 'Aort kapağı kısa ekseni ve LA ICE\'nin yeri',
          text: 'Çıkan aort ve aort kapağının kısa ekseni: NCC anterior LA\'nın karşısında, RCC RV çıkış yoluna, LCC ve sol ana koroner LAA\'ya komşu; LAA kapatmada home\'dan biraz saat yönü tersine TEE 0° benzeri görüntü verir. LA\'dan ICE ayrıca kateter-doku temasını (kontakt kuvveti ölçmeyen pulsed field ve kriyobalon için önemli) ve lezyon oluşumunu (ekojenite artışı, şişlik) izler. Sınırlamalar: mevcut ponksiyondan geçiş daha büyük rezidüel ASD bırakabilir, ikinci ponksiyon ek risk getirir; septuma yakın panoramik görüntü kaybolur; öğrenme eğrisi vardır. Mitral kapaktan LV\'ye geçerek inferior duvar ve posteromedial papiller kas, septum uzun ekseni ve lateral duvar skarı da görüntülenir; bu LV görünümleri sonraki adımlardadır (Enriquez ve ark., Heart Rhythm 2026). Kapakçıklar modelde tek aort kapağı olarak puanlanır.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-aov' }
        },
        {
          title: 'LV\'ye geçiş: inferior duvar ve papiller kas',
          text: 'LA home\'dan kateter saat yönü tersine mitral kapağa çevrilir; kapak açıklığı net görülünce anterior büküm verilip kateter nazikçe bazal LV\'ye ilerletilir, sonra büküm bırakılır: inferior LV duvarı ve posteromedial papiller kas. LV içinden papiller kaslar, trabekülasyonlar ve yalancı kordonlar yakın alanda yüksek çözünürlükle görülür; kateter navigasyonu kolaylaşır, substrat (ekojenite artışı, incelme, duvar hareket bozukluğu) ve skar sınırı daha iyi ayırt edilir (Enriquez ve ark., Heart Rhythm 2026). Atlasta tek LV papiller kası (inferior) vardır; anterolateral papiller kas ayrı bir görünüm olarak yoktur. Modelin LV yolu mitral anulus merkezinden apekse uzanan şematik bir eksendir.',
          landmark: 'lv', view: 'lateral', echo: { modality: 'ice', view: 'ice-lv-inferior' }
        },
        {
          title: 'LV septumu, lateral duvar ve LVOT',
          text: 'İnferior görünümden saat yönü tersine çevirince interventriküler septum uzun ekseninde bazalden apekse görülür, RV serbest duvarı uzak alanda: duvar hareket bozukluğu, anevrizma ve septal ablasyon lezyonları (RF ile ekojenite artışı) buradan izlenir. Posterior ve sola bükümle lateral duvar ve lateral mitral anulusun altı gelir; buradaki skar sağdan ICE ile görülemez. LV\'ye girdikten sonra hafif manevrayla IVS ve LV çıkış yolu, ucunda aort kapağı görülür. LV içinden ICE kateter-doku temasını, lezyon oluşumunu ve buhar patlamasından önce görülebilen mikrokabarcıkları izler; büyük kardiyak ven içinden epikardiyal ablasyonda sirkumfleks arterin kateter ucuna uzaklığı LA\'dan gösterilip koroner anjiyografiyle doğrulanır (Enriquez ve ark., Heart Rhythm 2026). Lateral ve LVOT görünümleri düğmelerle açılır.',
          landmark: 'lv', view: 'lateral', echo: { modality: 'ice', view: 'ice-lv-septum' }
        },
        {
          title: 'Görev: ICE görünümünü bulun',
          text: 'Kateter hedeften bağımsız olarak home pozunun yakınında başlar: ilerletme, rotasyon ve bükümler rastgele kaydırılmıştır. İlerletme, saat yönü rotasyon ve iki büküm ile hedefi bulun; geri bildirim kesitte görünmesi gereken ve görünmemesi gereken yapılara bakar.',
          landmark: 'ra', view: 'anterior', echo: { modality: 'ice', task: true }
        },
        {
          title: 'ICE ve TEE: ne zaman hangisi?',
          text: 'ICE sedasyon veya genel anestezi ve özofagus entübasyonu gerektirmez; girişimci tek başına kullanabilir, floroskopi süresini azaltır ve TAVI\'de kapak düzlemini gölgelemez; SVC\'den aortik ark dalları bile görülebilir. Sınırlamalar: ek venöz giriş, tek kullanımlık kateterin maliyeti, sağ atriyumdan LAA gibi uzak alanların zayıf çözünürlüğü ve tek düzlem; 3B TEE mitralin en-face görünümünde ve kateter ucunu bütünüyle göstermede üstündür (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020).',
          landmark: 'ra', view: 'anterior', echo: { modality: 'ice', view: 'ice-lvot' }
        }
      ]
    },
    en: {
      title: 'Intracardiac echo (ICE) • anatomical section from the right and left heart chambers',
      intro: 'The phased-array ICE catheter reaches the mid right atrium from the femoral vein through the IVC; its side-looking sector contains the catheter long axis. Clockwise rotation from the home view brings progressively more posterior structures into view. The section is computed from the geometry at the current phase of the beat; probe settings and views were calibrated automatically on this atlas without expert review. It is not real B-mode or Doppler.',
      steps: [
        {
          title: 'The ICE catheter and the home view',
          text: 'The catheter (for example 8-10 Fr, 5-10 MHz, four-way tip deflection) is advanced in neutral from the femoral vein through the IVC to the mid RA; using the left femoral vein leaves the right side free for devices. The three motions are separate: advance and withdraw slide the catheter along the RA axis, handle rotation turns the transducer face about the shaft, and the two knobs bend the distal segment (the anterior knob bends the tip toward the transducer face, the left knob out of the plane; the names refer to the home position). In the home view (neutral, clockwise 15–30°) the RA is in the near field, then the tricuspid valve and the RV; the aortic valve may appear at the image right as a supporting structure. Mechanical (rotational) ICE instead gives a 360° section around the catheter and has no Doppler (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020).',
          landmark: 'ra', view: 'anterior', echo: { modality: 'ice', view: 'ice-home' }
        },
        {
          title: 'Outflow tracts: RVOT and pulmonary valve, then the LVOT',
          text: 'From home rotate about 15° clockwise: at 30–40° the aortic valve is in the near field, the RVOT and pulmonary valve in the far field. A few degrees more (~45°) bring the aortic valve long axis and LVOT; it does not shadow the valve plane during TAVI (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020). The "Move to the next view" button moves the catheter step by step; watch the structures enter and leave the sector.',
          landmark: 'ra', view: 'anterior', echo: { modality: 'ice', view: 'ice-rvot' }
        },
        {
          title: 'Mitral valve and LAA',
          text: 'Clockwise 60–80°: the septum, LA, mitral valve and LV; the LAA should appear at the image right as a recognisable lobe (for mitral colour Doppler and LA thrombus). From the right atrium the LAA is far field; resolution is limited (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020).',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-mitral-laa' }
        },
        {
          title: 'Left pulmonary veins',
          text: 'Catheter in the high RA, clockwise 90–100°: the left superior and left inferior pulmonary veins ("trouser legs"), their ostia opening into the LA; the view for following the ostia during PVI (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020). The model looks for both left veins and their ostia; the right veins are not this view\'s target.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-left-pv' }
        },
        {
          title: 'Septal short axis: the transseptal working view',
          text: 'Posterior and rightward deflection with extra clockwise rotation (100–150°) gives the septal short axis: the RA near, the interatrial septum and fossa ovalis in the middle, the LA far, the aortic root in front of the septum. It is the working view for transseptal puncture and ASD/PFO closure. The aortic root shows in front of the septum; the puncture site is chosen away from it, posterior to the plane that contains the aorta; The fossa map below the panel shows the septum from the RA (superior up, anterior right) and highlights the sectors the cut crosses (S, AS, AI, I, PI, PS): this view gives the anterior-posterior direction, the TEE bicaval the superior-inferior; together they place the puncture in its sector. for ASD closure, rims of at least 5 mm are sought in the superior, inferior, posterior, and atrioventricular sectors; deficiency of the anterosuperior (aortic) rim is common and does not preclude device closure if other rims provide adequate support (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020).',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-septal-sax' }
        },
        {
          title: 'Transseptal puncture: schematic stages',
          text: 'Follow four stages on the septal short axis: the target septum and fossa, the needle approaching from the RA, contact and tenting toward the LA, crossing. See the point of maximal tenting clearly before the puncture; confirm the sheath in the LA with saline, contrast or colour flow (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020). The stages are drawn from one schematic geometry in the 3D scene and the section; they are not real contact, tissue resistance or evidence of a safe puncture.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-septal-sax', transseptal: 'tenting' }
        },
        {
          title: 'Right pulmonary veins',
          text: 'Keep the posterior deflection and continue clockwise to 150–180°: the right superior and right inferior pulmonary veins, their ostia opening into the LA; the right PA may show (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020). The model counts the right PA as a supporting structure; the left veins are not this view\'s target.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-right-pv' }
        },
        {
          title: 'SVC and the RA junction',
          text: 'Clockwise 210–240° with a slight advance: the RA opening into the SVC, the LA behind. From the SVC even the aortic arch branches can be seen (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020). On this atlas the catheter axis points straight at the SVC, so the preset uses a strong posterior deflection unlike the source; the view states the difference.',
          landmark: 'ra', view: 'anterior', echo: { modality: 'ice', view: 'ice-svc' }
        },
        {
          title: 'Into the left atrium and the LA home view',
          text: 'The ICE catheter crosses the septum in two ways: through a separate transseptal puncture with an 8F catheter in an 8.5F SL1 sheath (the 9F ViewFlex does not fit a standard 8.5F sheath, and an Agilis sheath is longer than the ICE catheter), or sheath-less: after the puncture the guidewire is left in a left pulmonary vein, the sheath and dilator are pulled back to the RA, and the ICE catheter follows the wire into the LA. Without fluoroscopy, with the wire across the fossa on the transseptal view, the catheter is advanced slightly and deflected anteriorly to align its tip with the wire\'s long axis, then pushed gently across. In the mid LA with the transducer facing the LAA comes the LA home view: a panoramic view of the LAA and the mitral annulus; some posterior tilt may be needed depending on the puncture site. Exclude LAA thrombus here again even if it was ruled out from the right; small wall-adherent thrombi in a scarred or previously ablated LA, not seen from the right, can also show from the LA. For LAA closure the home view corresponds to the 90° TEE view, the LSPV view to 45° and the supramitral view to 135° and the RAO caudal fluoroscopic view; measure the ostium and landing zone in all three (Enriquez et al., Heart Rhythm 2026). The model\'s LA path is a schematic axis from the fossa through the LA centre; the sheath and wire are not drawn.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-home' }
        },
        {
          title: 'LA tour: left pulmonary veins',
          text: 'Clockwise from home the left veins come in: with right tilt the left superior vein, separated from the LAA by the Coumadin (left lateral) ridge; with left tilt the left inferior vein (LIPV button). ICE from the right mostly shows the veins in short axis; from the LA they show in long axis, which suits ablation better (Enriquez et al., Heart Rhythm 2026). The Coumadin ridge is not scored as a separate structure; it shows as the narrow strip between the LSPV and the LAA.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-lspv' }
        },
        {
          title: 'LA tour: mitral isthmus',
          text: 'With posterior flexion the mitral isthmus appears and is scanned with right and left tilt: from the LIPV ostium to the lateral mitral annulus, with the great cardiac vein (CS) and the smaller circumflex artery on the annular side. The view shows the isthmus thickness and its vessel relations: it guides ablation from within the coronary vein and helps avoid applying pulsed field energy right on the circumflex; sometimes the oesophagus also shows along the lateral LA (Enriquez et al., Heart Rhythm 2026). The circumflex artery is not part of the model\'s section; the coronary sinus can be. On this atlas the mitral valve stays in the cut, but the beat changes the section: the feedback uses end-diastolic geometry.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-mitral-isthmus' }
        },
        {
          title: 'Posterior wall and oesophagus',
          text: 'Withdraw slightly and continue clockwise: the LA posterior wall and, behind it between the spine and the descending aorta, the oesophagus, closer to the left venous antrum in most patients. The wall thickness helps titrate RF energy; the dark space behind the wall is the oblique sinus, clearer with pericardial fluid (Enriquez et al., Heart Rhythm 2026). The oesophagus is a schematic point at the LA level in the model.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-posterior' }
        },
        {
          title: 'Right veins and the LA roof',
          text: 'Continue clockwise: the right inferior vein (RIPV button; anterior flexion if needed), then the right superior vein and the LA roof, where the septal aspect of Bachmann\'s bundle shows. In most patients the right phrenic nerve is a bright (hyperechoic) band, sometimes with a dark centre, along the RSPV antrum; high-output pacing near the ablation catheter captures it. More clockwise brings the SVC and PA (Enriquez et al., Heart Rhythm 2026). Bachmann\'s bundle and the phrenic nerve are not scored; on this atlas the RSPV comes before the RIPV, with anterior tilt (atlas note).',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-rspv' }
        },
        {
          title: 'Aortic valve short axis and the place of LA ICE',
          text: 'The ascending aorta and the aortic valve in short axis: the NCC opposite the anterior LA, the RCC next to the RV outflow tract, the LCC and left main next to the LAA; in LAA closure a little counterclockwise from home gives a TEE 0°-like image. ICE from the LA also shows catheter-tissue contact (important for pulsed field and cryoballoon, which do not measure contact force) and lesion formation (increased echogenicity, swelling). Limitations: crossing through the existing puncture may leave a larger residual ASD, a second puncture adds risk; the panoramic view near the septum is lost; there is a learning curve. Crossing the mitral valve into the LV shows the inferior wall and the posteromedial papillary muscle, the septum in long axis and lateral wall scar; these LV views follow in the next steps (Enriquez et al., Heart Rhythm 2026). The cusps are scored as one aortic valve in the model.',
          landmark: 'la', view: 'lateral', echo: { modality: 'ice', view: 'ice-la-aov' }
        },
        {
          title: 'Into the LV: inferior wall and papillary muscle',
          text: 'From LA home the catheter is turned counterclockwise toward the mitral valve; with the valve opening clearly in view, anterior flexion is added, the catheter is advanced gently into the basal LV and the flexion is released: the inferior LV wall and the posteromedial papillary muscle. From inside the LV the papillary muscles, trabeculations and false tendons are near field at high resolution; catheter navigation is easier and the substrate (increased echogenicity, thinning, wall motion abnormality) and scar border are better delineated (Enriquez et al., Heart Rhythm 2026). The atlas has one LV papillary muscle (the inferior one); the anterolateral papillary muscle is not a separate view. The model\'s LV path is a schematic axis from the mitral annulus centre toward the apex.',
          landmark: 'lv', view: 'lateral', echo: { modality: 'ice', view: 'ice-lv-inferior' }
        },
        {
          title: 'LV septum, lateral wall and LVOT',
          text: 'Counterclockwise from the inferior view the interventricular septum shows in long axis from base to apex, the RV free wall in the far field: wall motion abnormalities, aneurysms and septal ablation lesions (increased echogenicity with RF) are watched from here. Posterior and left tilt bring the lateral wall and the region beneath the lateral mitral annulus; scar there cannot be seen with right-sided ICE. After entering the LV, slight manoeuvring shows the IVS and the LV outflow tract with the aortic valve at its end. From inside the LV, ICE shows catheter-tissue contact, lesion formation and the microbubbles that may precede steam pops; during epicardial ablation from the great cardiac vein the distance of the circumflex artery from the catheter tip is shown from the LA and confirmed by coronary angiography (Enriquez et al., Heart Rhythm 2026). The lateral and LVOT views open from the buttons.',
          landmark: 'lv', view: 'lateral', echo: { modality: 'ice', view: 'ice-lv-septum' }
        },
        {
          title: 'Task: find the ICE view',
          text: 'The catheter starts near the home pose, independent of the target: advance, rotation and deflections are offset at random. Find the target with advance, clockwise rotation and the two deflections; the feedback checks the structures that should and should not be in the cut.',
          landmark: 'ra', view: 'anterior', echo: { modality: 'ice', task: true }
        },
        {
          title: 'ICE and TEE: when which?',
          text: 'ICE needs no sedation or general anaesthesia and no oesophageal intubation; the interventionist can run it alone, it reduces fluoroscopy time and does not shadow the valve plane during TAVI; from the SVC even the aortic arch branches can be seen. Limitations: an extra venous access, the cost of a single-use catheter, poor far-field resolution of structures such as the LAA from the right atrium, and a single plane; 3D TEE is better for the en-face mitral view and for showing the whole catheter tip (Bortnick, Halaby, Silvestry, Herrmann; PCR-EAPCI, 2020).',
          landmark: 'ra', view: 'anterior', echo: { modality: 'ice', view: 'ice-lvot' }
        }
      ]
    }
  },
  tee: {
    tr: {
      title: 'Transözofageal eko (TEE) • anatomik kesit eğitimi',
      intro: 'Prob, ultrason düzlemi ve 3B anatomi solda; aynı düzlemden hesaplanan 2B sektör kesiti sağda. Kesit, atımın o anki fazındaki geometriden hesaplanır; dondurmak iki görüntüyü birlikte durdurur. Bu bir prob-kesit-anatomi eğitimidir: gerçek ultrason, Doppler veya ölçüm değildir.',
      steps: [
        {
          title: 'TEE: özofagus-mide yolu ve 12 görünüm',
          text: 'Prob, sol atriyumun arkasındaki şematik özofagustan mideye uzanan yolda hareket eder. İlerletme/geri çekme, şaft rotasyonu, ante/retrofleksiyon, sağ/sol fleksiyon ve elektronik multiplan açısı ayrı hareketlerdir. Orta özofagus (ME): dört boşluk, mitral komissüral, iki boşluk, uzun eksen, aort kapağı kısa eksen, RV giriş-çıkış, bikaval, LAA ve LAA ile sol üst pulmoner ven komşuluğu. Transgastrik (TG): orta papiller kısa eksen. 0°\'de hastanın solu ekranın sağında, 90°\'de kranial taraf ekranın sağındadır. Bir açı tek başına görünümü garanti etmez: seviye ve şaft hareketi birlikte gerekir.',
          landmark: 'la', view: 'lateral', echo: { modality: 'tee', view: 'me4c' }
        },
        {
          title: 'Mitral skalopları: 0° tarama',
          text: 'Mitral kapak sol atriyumdan bakıldığında (cerrah görünümü) aort kapağı üstte, ön yaprakçık A1–A3, arkadaki hilal yaprakçık P1–P3; anterolateral komissür (ALC) solda A1/P1 tarafında, posteromedial komissür (PMC) sağda A3/P3 tarafındadır. 0°\'de prob düzeyi değiştirilerek skaloplar sırayla taranır: 4 boşluk düzeyinden hafif geri çekince (aort kapağına doğru, 5 boşluk düzeyi) A1–P1, 4 boşlukta A2–P2, ilerletince (PMC\'ye doğru) A3–P3. Panelin altındaki harita kapağı LA\'dan gösterir ve o anki kesit çizgisini üstüne çizer; kesitteki skaloplar parlak yazılır. Bu görünümde A1–P1 açılır; \'MV A3-P3\' düğmesi derindeki kesiti gösterir. Skaloplar kapak kapalıyken (sistol) değerlendirilir; diyastolde yaprakçıklar kesitten çıkar. Bu atlasta A1–P1 için 20° şaft rotasyonu gerekti.',
          landmark: 'la', view: 'lateral', echo: { modality: 'tee', view: 'mea1p1' }
        },
        {
          title: 'Mitral skalopları: bikomissüral ve uzun eksen',
          text: 'Multiplan açıyı ~60°\'ye getirince kesit iki komissürü birleştirir (bikomissüral, ME mitral komissüral): medialden laterale P3 – A2 – P1; ortadaki A2\'nin iki yanında posterior skaloplar görülür. Buna dik, 120–140°\'de uzun eksen (ME LAX) LVOT ile birlikte A2 – P2\'yi keser. Böylece iki dik kesit ve 0° taraması birleştirilerek prolapsus veya yırtığın hangi skalopta olduğu yerelleştirilir. Haritada kesit çizgisinin ALC–PMC hattında uzandığını, uzun eksende ise bu hatta dik olduğunu izleyin. Bu atlasta bikomissüral kesit 60°\'de, sola fleksiyon ve şaft rotasyonuyla elde edildi.',
          landmark: 'la', view: 'lateral', echo: { modality: 'tee', view: 'memc' }
        },
        {
          title: 'Görev: görünümü bulun',
          text: 'Prob hedeften bağımsız olarak orta özofagus dört boşluk seviyesinde, nötr bükümle başlar: ilerletme, multiplan açısı ve şaft rotasyonu rastgele kaydırılmıştır. Kontrollerle hedefi bulun. Geri bildirim yalnız açıya bakmaz: gerekli yapıların kesitte olması ve olmaması gereken yapıların bulunmaması birlikte değerlendirilir. Eşikler uzman kalibrasyonu yapılmamış öğretim değerleridir. Etiketleri kapatarak kendinizi sınayın.',
          landmark: 'la', view: 'lateral', echo: { modality: 'tee', task: true }
        },
        {
          title: 'Sınırlar: bu görüntü neyi göstermez?',
          text: 'Kesit, atlas yüzeylerinin düzlemle kesişimidir; miyokard kalınlığı, doku dokusu (speckle) ve artefaktlar yoktur. Şematik gri görünüm gerçek B-mod değildir; renkli akış Doppler, spektral Doppler, M-mode ve ölçümler yoktur. TEE yolu ölçülmüş bir özofagus değildir; derinlik santimetre olarak sunulmaz. Hazır pozlar bu atlasta otomatik aranmıştır ve ekokardiyografi uzmanı onayından geçmemiştir. Atlas, proje sahibinin özgün tasarımıdır. Modülün klinik eğitim geçerliliği bağımsız uzman incelemesi gerektirir.',
          landmark: 'la', view: 'lateral', echo: { modality: 'tee', view: 'me4c' }
        }
      ]
    },
    en: {
      title: 'Transoesophageal echo (TEE) • anatomical section training',
      intro: 'Probe, ultrasound plane and 3D anatomy on the left; the 2D sector section of the same plane on the right. The section is computed from the geometry at the current phase of the beat; freezing stops both images together. This is probe-section-anatomy training: not real ultrasound, Doppler or measurement.',
      steps: [
        {
          title: 'TEE: oesophagus-stomach path and 12 views',
          text: 'The probe moves along a schematic path from the oesophagus behind the left atrium into the stomach. Advance/withdraw, shaft rotation, ante/retroflexion, right/left flexion and the electronic multiplane angle are separate motions. Mid-oesophageal (ME): four-chamber, mitral commissural, two-chamber, long axis, aortic valve short axis, RV inflow-outflow, bicaval, LAA and the LAA with the left upper pulmonary vein. Transgastric (TG): mid-papillary short axis. At 0 degrees the patient\'s left is on the right of the screen, at 90 degrees the cephalad side is. An angle alone does not guarantee a view: level and shaft motion are needed too.',
          landmark: 'la', view: 'lateral', echo: { modality: 'tee', view: 'me4c' }
        },
        {
          title: 'Mitral scallops: the 0° scan',
          text: 'Seen from the left atrium (surgeon\'s view) the mitral valve has the aortic valve on top, the anterior leaflet A1–A3 and the crescent-shaped posterior leaflet P1–P3; the anterolateral commissure (ALC) is on the left at A1/P1, the posteromedial commissure (PMC) on the right at A3/P3. At 0° the scallops are scanned by changing the probe level: withdrawn slightly from the four-chamber level (toward the aortic valve, five-chamber level) A1–P1, at the four-chamber level A2–P2, advanced (toward the PMC) A3–P3. The map below the sector shows the valve from the LA with the current cut line across it; scallops in the cut are written bright. This step opens A1–P1; the \'MV A3-P3\' button shows the deep cut. Scallops are judged with the valve closed (systole); in diastole the leaflets leave the cut. On this atlas A1–P1 needed 20° of shaft rotation.',
          landmark: 'la', view: 'lateral', echo: { modality: 'tee', view: 'mea1p1' }
        },
        {
          title: 'Mitral scallops: bicommissural and long axis',
          text: 'At about 60° the cut joins the two commissures (bicommissural, ME mitral commissural): P3 – A2 – P1 from medial to lateral, the posterior scallops on either side of A2 in the middle. Perpendicular to it, the long axis at 120–140° (ME LAX) cuts A2 – P2 with the LVOT. Combining the two perpendicular cuts and the 0° scan localises a prolapse or flail to its scallop. On the map, watch the cut line run along the ALC–PMC line, and across it in the long axis. On this atlas the bicommissural cut was obtained at 60° with left flexion and shaft rotation.',
          landmark: 'la', view: 'lateral', echo: { modality: 'tee', view: 'memc' }
        },
        {
          title: 'Task: find the view',
          text: 'The probe starts at the mid-oesophageal four-chamber level with neutral flexion, independent of the target: advance, multiplane angle and shaft rotation are offset at random. Find the target with the controls. The feedback does not rely on the angle alone: it checks that the required structures are in the section and that structures that should not be there are absent. Thresholds are teaching values without expert calibration. Turn the labels off to test yourself.',
          landmark: 'la', view: 'lateral', echo: { modality: 'tee', task: true }
        },
        {
          title: 'Limits: what this image does not show',
          text: 'The section is where the plane cuts the atlas surfaces; there is no myocardial thickness, tissue texture (speckle) or artefact. The schematic grey look is not real B-mode; there is no colour or spectral Doppler, M-mode or measurement. The TEE path is not a measured oesophagus; depth is not given in centimetres. Presets were searched automatically on this atlas and have not been reviewed by an echocardiographer. The atlas is an original design by the project owner. Clinical training validity requires independent expert review.',
          landmark: 'la', view: 'lateral', echo: { modality: 'tee', view: 'me4c' }
        }
      ]
    }
  }

};

export const lessons = new Proxy({}, {
  get(target, prop) {
    const raw = rawLessons[prop];
    if (!raw) return undefined;
    return raw[currentLang] || raw.tr || raw.en;
  },
  has(target, prop) {
    return prop in rawLessons;
  },
  ownKeys() {
    return Reflect.ownKeys(rawLessons);
  },
  getOwnPropertyDescriptor(target, prop) {
    if (prop in rawLessons) {
      return { configurable: true, enumerable: true, value: this.get(target, prop) };
    }
    return undefined;
  }
});

export const uiTranslations = {
  tr: {
    brandSubtitle: 'ANATOMİ STÜDYOSU',
    headerTitle: 'İnteraktif 3D Kardiyak Atlas',
    shortcutsBtn: 'Kısayollar',
    referencesBtn: 'Hakkında ve kaynaklar',
    referencesTitle: 'Hakkında ve kaynaklar',
    thanksEcho: 'Ekokardiyografi alanında duayen hocamız Prof. Dr. Cihan Örem\'e katkılarından dolayı teşekkür ederiz.',
    madeBy: 'Yapım: Dr. Yusuf Hoşoğlu',
    siteDisclaimer: 'Bilgilendirme ve eğitim amaçlıdır. Kayıtlar, eğriler ve sayısal değerler öğretim için tasarlanmış sentetik verilerdir; tanı veya tedavi kararında kullanılmaz. Klinik bilgi için uzman hekime ve doğrulanmış kaynaklara başvurun.',
    contactLead: 'İletişim:',
    referencesIntro: 'Metinler seçilmiş kaynaklara dayanır. Sayfa numaraları, belirtildiyse PDF sayfasıdır. Denetim ve sınırlar: SOURCES.md.',
    referencesLimits: 'Model sınırları: Kalp ve damar örgüleri aynı yerel cardiovascular.glb dosyasındadır. Model, proje sahibinin özgün tasarımıdır (2026-10-01 beyanı). Hücre çizimleri ve atım şematiktir. Kaynak incelemesi, simülatörün klinik geçerliliğini doğrulamaz.',
    closeDialog: 'Kapat ×',
    workspaceEyebrow: 'ÇALIŞMA ALANI',
    workspaceTitle: 'Kalbin anatomisi.',
    workspaceMuted: 'Yapıyı keşfedin. İlişkileri anlayın.',
    modes: [
      ['anatomy', '01', 'Genel anatomi'],
      ['atria', '02', 'Sol atriyum & LAA'],
      ['ra', '03', 'Sağ atriyum'],
      ['rv', '04', 'Sağ ventrikül'],
      ['lv', '05', 'Sol ventrikül'],
      ['defects', '06', 'ASD & VSD'],
      ['exam', '07', 'Fizik muayene'],
      ['angiography', '08', 'Koroner anjiyografi'],
      ['cath', '09', 'Kateterizasyon ve hemodinami'],
      ['transseptal', '10', 'Transseptal & septostomi'],
      ['ablation', '11', 'Elektrofizyolojik anatomi'],
      ['pacemaker', '12', 'Kalp pili elektrotları'],
      ['bachmann', '13', 'Bachmann demeti & pacing']
    ],
    atriaNote: 'Yalnız sol atriyum (LA) ve LAA. LAA, sol atriyumun parçasıdır; turkuaz halka ostiyumu işaretler (Bachmann demeti değildir, bu modda gizlidir).',
    atriaFocusLa: 'Sol atriyum', atriaFocusLaa: 'LAA ostiyumu',
    raNote: 'Sağ atriyumun düz duvarlı venöz bölümünü, pektinat kaslarını ve triküspit kapakla ilişkisini inceleyin. Östaki kapağı ve Chiari ağı şematiktir; Chiari ağı bir varyanttır.',
    raFocusRa: 'Sağ atriyum',
    raFocusEustachian: 'Östaki kapağı',
    raFocusChiari: 'Chiari ağı',
    raChiariOptional: 'Chiari ağını göster (varyant, seçmeli)',
    rvNote: 'Yalnız sağ ventrikül: giriş (triküspit kapak ve papiller kaslar), trabeküllü apeks ve çıkış yolu (RVOT/infundibulum, pulmoner kapak). Renkli bölgeler: giriş, RVOT, apeks, septal, inferior ve anterior serbest duvar; ölçülmüş işaretlerden çizilmiş öğretim bölgeleridir. Kapakları görmek için duvar kesitini açın.',
    ventricleRegions: 'Duvar bölgeleri ve çıkış yolu',
    rvFocusRv: 'Sağ ventrikül',
    rvFocusTv: 'Triküspit kapak',
    rvFocusPv: 'Pulmoner kapak',
    rvFocusMb: 'Moderatör bant',
    lvNote: 'Yalnız sol ventrikül: mitral kapak, papiller kaslar ve çıkış yolunda aort kapakçıkları. Renkler ASE/AHA 16 segmentini (bazal 1–6, orta 7–12, apikal 13–16) ve LVOT\'yi gösterir; Segment çemberi standart eko düzlemlerine göre yerleştirilmiş öğretim bölgeleridir: aort kapağı yönü anteroseptal, triküspit anulus yönü inferoseptal segmentlerin ortasıdır. Kapakları görmek için duvar kesitini açın.',
    lvFocusLv: 'Sol ventrikül',
    lvFocusMv: 'Mitral kapak',
    lvFocusPm: 'Papiller kaslar',
    epToolsHeading: 'KOCH YAKIN PLANI',
    epHisCath: 'His kateteri (referans)',
    epCsCath: 'CS kateteri (referans)',
    epLesions: 'Örnek RF lezyonları',
    epNote: 'Katetrler ve hedef şematiktir. CS ağzı kestirimdir. Lezyon sayısı ve dağılımı protokol değildir; projeksiyon tek başına konumu doğrulamaz.',
    layersHeading: 'ANATOMİK KATMANLAR',
    chambers: 'Kalp boşlukları',
    vessels: 'Büyük damarlar',
    coronaries: 'Koroner arterler',
    valves: 'Kapak yapıları',
    veins: 'Venler',
    conduction: 'İleti sistemi',
    icns: 'İntrinsik otonom sistem',
    wallClosed: 'Kapalı',
    wallSection: 'kesit',
    wallToolsSummary: 'Duvar kesitleri',
    wallToolsNote: 'Atlas duvarları ayrı segmentlemiyor. Bu kontroller bölgesel geometrik kesitlerdir; endokard / miyokard / epikard katmanları değildir.',
    wallRv: 'RV ön / serbest duvar yönü',
    wallLv: 'LV lateral duvar yönü',
    wallLa: 'LA posterior duvar yönü',
    wallRa: 'RA lateral duvar yönü',
    restoreWalls: 'Kesitleri kapat',
    rootWindowNote: 'Kesit üst aort duvarını gizler. Kusp, sinüs duvarı ve ostium farklı yapılardır.',
    explorerPrefix: 'İNCELEME',
    viewerHint: 'Sürükle: döndür · Kaydır: yakınlaştır · Tıkla: incele',
    modeShortcut: 'Öğrenme modu kısayolları: 1–9 (01–09 numaralı modlar)',
    sceneSelected: 'Seçili',
    flowShortcut: 'Kan akışını aç veya kapat',
    carmTitle: 'C-ARM',
    carmPill: 'ANJİYOGRAFİ',
    carmPresetsTitle: 'STANDART PROJEKSİYONLAR',
    carmQuickTogglesTitle: 'HIZLI KATMAN KONTROLLERİ',
    fluoroDockBtn: 'Floroskopi',
    fluoroContours: 'Konturlar',
    fluoroContoursTitle: 'Floroskopide kalp yapılarının konturları (şematik çizim; LA ve aort kesik çizgi)',
    fluoroDockTitle: 'Şematik floroskopi görünümü',
    fluoroShortcut: 'Floroskopi modunu aç veya kapat',
    fibreBtn: 'Kas lifleri',
    fibreBtnTitle: 'Sol ventrikülün atan kas lifleri: sarmal yapı, burulma ve çözülme',
    fibreShortcut: 'Sol ventrikül kas lifi görünümünü aç veya kapat',
    fibreTitle: 'LV kas lifleri',
    fibreClose: 'Kas lifi görünümünü kapat',
    fibreAll: 'Tümü',
    fibreEndo: 'İç',
    fibreMid: 'Orta',
    fibreEpi: 'Dış',
    fibreAllHint: 'Lif yönü duvar boyunca döner: içte sağ elli, dışta sol elli sarmal.',
    fibreEndoHint: 'Subendokard: sağ elli sarmal. Uzun eksen kısalmasına katkı verir.',
    fibreMidHint: 'Orta duvar: halka biçimli lifler. Boşluğu çepeçevre daraltır.',
    fibreEpiHint: 'Subepikard: sol elli sarmal. Yarıçapı büyük olduğu için burulma yönünü belirler.',
    fibreApex: 'Apeks',
    fibreBase: 'Baz',
    fibreNet: 'Burulma',
    fibreInside: 'LV içinden bak',
    fibreSlow: 'Yavaş çekim',
    fibreNote: 'Yönler apeksten bakışa göredir. Öğretim modeli, hasta ölçümü değil. Genlik: Helle-Valle 2005.',
    segmentationBtn: 'Segmentasyon',
    segmentationTitle: 'Segmentasyon tarzı görünüm: her atlas yapısı tek etiket renginde (hasta görüntüsünden segmentasyon değildir)',
    segmentationShortcut: 'Segmentasyon tarzı görünümü aç veya kapat',
    studioDarkBtn: 'Koyu stüdyo',
    studioDarkTitle: 'Koyu stüdyo sahnesini aç veya kapat',
    sliceBtn: 'Kesit',
    sliceTitle: '3 düzlemli kesit görünümü (Aksiyel / Koronal / Sagital)',
    sliceAxial: 'Aksiyel',
    sliceCoronal: 'Koronal',
    sliceSagittal: 'Sagital',
    sliceFlipTitle: 'Kesit yönünü ters çevir',
    sliceFrameTitle: 'Kamerayı kesit düzlemine hizala',
    sliceStepDownTitle: 'Kesiti geriye al (↓)',
    sliceStepUpTitle: 'Kesiti ileri al (↑)',
    sliceCloseTitle: 'Kesit görünümünü kapat (Esc)',
    sliceSliderLabel: 'Kesit konumu (şematik atlas aralığı)',
    sliceShortcut: '3 düzlemli kesit görünümünü aç veya kapat',
    segmentationLegendTitle: 'Etiket haritası',
    segmentationNote: 'Atlas ağlarının etiket renkleri; görüntüden segmentasyon değil',
    segLv: 'Sol ventrikül',
    segRv: 'Sağ ventrikül',
    segLa: 'Sol atriyum',
    segRa: 'Sağ atriyum',
    segAorta: 'Aort',
    segPa: 'Pulmoner arter',
    segCaval: 'Vena kavalar',
    segPv: 'Pulmoner venler',
    segLad: 'Sol ana koroner ve LAD',
    segLcx: 'Sirkumfleks (LCx)',
    segRca: 'Sağ koroner (RCA)',
    segCardiacVeins: 'Koroner sinüs ve kalp venleri',
    segLeaflets: 'Kapak yaprakçıkları',
    segPapillary: 'Papiller kaslar',
    resetBtn: 'Sıfırla',
    beatAnimate: '♡ Kalp atımı',
    beatPause: '♡ Atımı durdur',
    opacityLabel: 'Doku opaklığı',
    modeGroupAnatomy: 'Anatomi',
    modeGroupIntervention: 'Girişimsel',
    modeGroupEp: 'Elektrofizyoloji',
    modeGroupCied: 'Kalp pili ve cihazlar (CIED)',
    modeGroupExam: 'Fizik muayene',
    modeGroupHemodynamics: 'Hemodinami',
    modeGroupImaging: 'Görüntüleme',
    groupToggle: 'Alt yapıları göster veya gizle',
    advancedLayers: 'Çevre yapılar ve görünüm',
    contextNoteTitle: 'Bu görünüm hakkında',
    whyItMatters: 'Neden önemli?',
    inspectStructure: 'Yapı seçin',
    guidedLearning: 'Rehberli öğrenme',
    asideDisclaimer: 'Atlas anatomisi ve kavramsal dersler',
    asideDisclaimerSmall: 'Klinik karar için değildir',
    coronaryAll: 'Tüm anatomi', coronaryBoth: 'İki koroner sistem', coronaryLeft: 'Sol sistem · LM / LAD / LCx', coronaryRight: 'Sağ sistem · RCA',
    layerLv: 'Sol ventrikül (LV)', layerRv: 'Sağ ventrikül (RV)', layerLa: 'Sol atriyum (LA)', layerRa: 'Sağ atriyum (RA)', layerLaa: 'LAA ostiyumu (sol atriyal apendiks)',
    layerCs: 'Koroner sinüs (CS)', layerGcv: 'Büyük kardiyak ven (GCV)', layerMcv: 'Orta kardiyak ven (MCV)', layerPiv: 'Sol ventrikül posterior veni (PVLV)',
    layerPv: 'Pulmoner venler (LSPV/LIPV/RSPV/RIPV)', layerSvc: 'Vena kava süperior (SVC)', layerIvc: 'Vena kava inferior (IVC)',
    layerBachmann: 'Bachmann demeti', layerPaFaint: 'Pulmoner arteri silikleştir', layerDiaphragm: 'Diyafram', layerPhrenic: 'Frenik sinirler',
    layerIcns: 'İntrinsik kardiyak otonom sistem (ICNS)',
    layerVrasgp: 'VRAsGP · Ventral sağ atriyal sGP',
    layerVlasgp: 'VLAsGP · Ventral sol atriyal sGP',
    layerLdsgp: 'LDsGP · Sol dorsal sGP (LSGP)',
    layerMdsgp: 'MDsGP · Orta dorsal sGP (Crux cordis)',
    layerDrasgp: 'DRAsGP · Dorsal sağ atriyal sGP (RSGP)',
    layerRcsgp: 'RCsGP · Sağ koroner sGP (RCA)',
    layerLcsgp: 'LCsGP · Sol koroner sGP (LCx)',
    layerRsgp: 'RSGP · Süperior sağ atriyal GP (SVC-Ao)',
    layerPisgp: 'P-IS GP · Crux cordis GP (IVC-LA)',
    layerVertebrae: 'Vertebra kolonu (silik)', layerFlow: 'Kan akışı (yollar ve partiküller)', flowLegend: 'Akış hızı (göreli): yavaştan hızlıya',
    layerAorticValve: 'Aort kapağı (LCC, RCC, NCC)', layerMitral: 'Mitral kapak', layerMitralPost: 'PML · atlas yaprakçığı', layerMitralAnt: 'AML · şematik',
    layerTricuspid: 'Triküspit kapak', layerTvSeptal: 'TV septal yaprakçık', layerTvInferior: 'TV posterior yaprakçık', layerTvAnterior: 'TV anterior · şematik',
    layerMitralAnnulus: 'Mitral anülüs', layerTricuspidAnnulus: 'Triküspit anülüs', layerPulmonaryValve: 'Pulmoner kapak', layerPapillary: 'Papiller kaslar (RV / LV)',
    coronaryToolsHeading: 'KORONER İNCELEME',
    coronarySystemLabel: 'Koroner filtre',
    rootWindowLabel: 'Aort kökü penceresi',
    provenanceAtlas: 'ANATOMİK ATLAS / SEÇİLİ YAPI',
    provenanceSchematic: 'ŞEMATİK KAVRAM / 3D İLLÜSTRASYON',
    provenanceReference: 'BİLGİ NOTU / ANATOMİK MODELE HİZALANMIŞ 3D YAPI YOK',
    nextLandmark: 'Sonraki nirengi →',
    restartExploration: 'Yeniden başlat ↺',
    keyboardHelpTitle: 'Klavye kısayolları',
    carmDragHint: 'Paneli serbestçe taşımak için sürükleyin',
    leadProgressLabel: 'Elektrot ilerletme',
    leadProgressNote: '3D transvenöz lead modelleri ve fizyolojik ileti sistemi (CSP/LBBAP) hedefleri modellenmiştir.',
    flowToggleBtn: '🩸 Akış',
    flowToggleTitle: 'Kan akışı partiküllerini aç/kapat (F)',
    flowLegendTitle: 'Oksijenlenme: Kırmızı (Sol kalp / Pulmoner venler / Aort / Koroner arter) · Mavi (Sağ kalp / Pulmoner arter / Sistemik venler)',
    cycleDisclaimer: 'Wiggers döngüsü · Şematik akış · Eğitim modeli (CFD / Tanısal simülasyon değildir)',
    ecgCaption: 'Şematik DII EKG',
    ecgScrubHint: 'Döngüde gezinmek için sarı imleci sürükleyin (ok tuşları da çalışır)',
    cycleCollapse: 'Ritim panelini küçült', cycleExpand: 'Ritim panelini aç (hız, ritim, EKG şeridi)',
    tsCathHeading: 'TRANSSEPTAL KATETERLERİ',
    tsCathPigtail: 'Pigtail (Aort Kökü)',
    tsCathCs: 'CS Kateteri (AV Oluk)',
    tsCathSheath: 'Kılıf & İğne (Sheath)',
    tsCathWire: 'Kılavuz Tel (Guidewire)',
    tsCathBalloon: 'Septostomi Balonu',
    tsCathIas: 'Fossa Ovalis & Septum',
    tsCathSites: 'Hedef bölgeler (işleme göre)',
    tsCathReset: 'Kateterleri Sıfırla',
    updateBtn: 'Güncelleme denetle',
    upTitle: 'Yeni sürüm hazır',
    upDesc: 'Cardia güncellendi. Yeni özellikleri ve düzeltmeleri almak için yenileyin.',
    upVersionLabel: 'Sürüm',
    upLater: 'Sonra',
    upReload: 'Güncellemek için yenile',
    upChecking: 'Denetleniyor…',
    upUpToDate: 'Cardia güncel (En son sürüm) ✓',
    upFound: 'Yeni sürüm mevcut!',
    upReloading: 'Yenileniyor…',
    upOfflineReady: 'Çevrimdışı kullanıma hazır ✓',
    resizerTitle: 'Sağ paneli genişletmek için sürükleyin · Sıfırlamak için çift tıklayın',
    resizerAria: 'Sağ paneli genişlet veya daralt',
    fullscreenBtn: 'Tam Ekran',
    fullscreenExitBtn: 'Tam Ekrandan Çık',
    zoomInBtn: 'Yakınlaştır (+)',
    zoomOutBtn: 'Uzaklaştır (−)',
    viewportControlsLabel: 'Görünüm ve yakınlaştırma kontrolleri'
  },
  en: {
    brandSubtitle: 'ANATOMY STUDIO',
    headerTitle: 'Interactive 3D Cardiac Atlas',
    shortcutsBtn: 'Shortcuts',
    referencesBtn: 'About and sources',
    referencesTitle: 'About and sources',
    thanksEcho: 'We thank our esteemed professor in the field of echocardiography, Prof. Dr. Cihan Örem, for the contributions.',
    madeBy: 'Made by: Dr. Yusuf Hoşoğlu',
    siteDisclaimer: 'For information and teaching only. Recordings, curves and values are synthetic teaching data designed for learning; do not use them for diagnosis or treatment decisions. For clinical information, consult a specialist and verified sources.',
    contactLead: 'Contact:',
    referencesIntro: 'Descriptions are grounded in selected sources. Page numbers refer to PDF pages where specified. Audit and limitations: SOURCES.md.',
    referencesLimits: 'Model limitations: Heart and vascular meshes come from the same local cardiovascular.glb. The model is an original design by the project owner (declaration on 2026-10-01). Cell diagrams and beating are schematic. Source review does not validate the simulator for clinical use.',
    closeDialog: 'Close ×',
    workspaceEyebrow: 'YOUR WORKSPACE',
    workspaceTitle: 'Inside the heart.',
    workspaceMuted: 'Explore structure. Understand relationships.',
    modes: [
      ['anatomy', '01', 'Gross anatomy'],
      ['atria', '02', 'Left atrium & LAA'],
      ['ra', '03', 'Right atrium'],
      ['rv', '04', 'Right ventricle'],
      ['lv', '05', 'Left ventricle'],
      ['defects', '06', 'ASD & VSD'],
      ['exam', '07', 'Physical examination'],
      ['angiography', '08', 'Coronary angiography'],
      ['cath', '09', 'Catheterization and hemodynamics'],
      ['transseptal', '10', 'Transseptal & septostomy'],
      ['ablation', '11', 'Electrophysiological anatomy'],
      ['pacemaker', '12', 'Pacemaker leads'],
      ['bachmann', '13', 'Bachmann bundle & pacing']
    ],
    atriaNote: 'Only left atrium (LA) and LAA. The LAA is part of the left atrium; the teal ring marks its orifice (it is not Bachmann\'s bundle, which is hidden in this mode).',
    atriaFocusLa: 'Left atrium', atriaFocusLaa: 'LAA orifice',
    raNote: 'Explore the right atrium’s smooth-walled venous component, pectinate muscles, and relationship to the tricuspid valve. The Eustachian valve and the Chiari network are schematic; the Chiari network is a variant.',
    raFocusRa: 'Right atrium',
    raFocusEustachian: 'Eustachian valve',
    raFocusChiari: 'Chiari network',
    raChiariOptional: 'Show the Chiari network (variant, optional)',
    rvNote: 'The right ventricle alone: inlet (tricuspid valve and papillary muscles), trabeculated apex and outflow tract (RVOT/infundibulum, pulmonary valve). Coloured regions: inlet, RVOT, apex, septal, inferior and anterior free wall; teaching regions drawn from measured landmarks. Open the wall section to see the valves.',
    ventricleRegions: 'Wall regions and outflow tract',
    rvFocusRv: 'Right ventricle',
    rvFocusTv: 'Tricuspid valve',
    rvFocusPv: 'Pulmonary valve',
    rvFocusMb: 'Moderator band',
    lvNote: 'The left ventricle alone: mitral valve, papillary muscles and the aortic cusps in the outflow tract. Colours show the ASE/AHA 16 segments (basal 1–6, mid 7–12, apical 13–16) and the LVOT; The segment ring is a teaching layout placed on the standard echo planes: the aortic valve direction is the middle of the anteroseptal segments, the tricuspid annulus direction the middle of the inferoseptal segments. Open the wall section to see the valves.',
    lvFocusLv: 'Left ventricle',
    lvFocusMv: 'Mitral valve',
    lvFocusPm: 'Papillary muscles',
    epToolsHeading: 'KOCH CLOSE-UP',
    epHisCath: 'His catheter (reference)',
    epCsCath: 'CS catheter (reference)',
    epLesions: 'Example RF lesions',
    epNote: 'Catheters and target are schematic. The CS mouth is estimated. Lesion number and spread are not a protocol; a projection alone does not confirm position.',
    layersHeading: 'ANATOMICAL LAYERS',
    chambers: 'Heart chambers',
    vessels: 'Great vessels',
    coronaries: 'Coronary arteries',
    valves: 'Valves and leaflets',
    veins: 'Veins',
    conduction: 'Conduction system',
    icns: 'Intrinsic autonomic system',
    wallClosed: 'Closed',
    wallSection: 'cut',
    wallToolsSummary: 'Wall cutaways',
    wallToolsNote: 'The atlas does not segment wall layers. These controls are regional geometric sections, not endocardium, myocardium, or epicardium.',
    wallRv: 'RV anterior / free-wall direction',
    wallLv: 'LV lateral wall direction',
    wallLa: 'LA posterior wall direction',
    wallRa: 'RA lateral wall direction',
    restoreWalls: 'Close all cutaways',
    rootWindowNote: 'The section hides the superior aortic wall. Cusp, sinus wall, and ostium are different structures.',
    explorerPrefix: 'EXPLORER',
    viewerHint: 'Drag to rotate · Scroll to zoom · Click to inspect',
    modeShortcut: 'Learning mode shortcuts: 1–9 (modes 01–09)',
    sceneSelected: 'Selected',
    flowShortcut: 'Toggle blood flow',
    carmTitle: 'C-ARM',
    carmPill: 'ANGIOGRAPHY',
    carmPresetsTitle: 'STANDARD PROJECTIONS',
    carmQuickTogglesTitle: 'QUICK LAYER TOGGLES',
    fluoroDockBtn: 'Fluoroscopy',
    fluoroContours: 'Contours',
    fluoroContoursTitle: 'Outlines of the cardiac structures on fluoroscopy (schematic drawing; LA and aorta dashed)',
    fluoroDockTitle: 'Schematic fluoroscopic view',
    fluoroShortcut: 'Toggle fluoroscopy mode',
    fibreBtn: 'Muscle fibres',
    fibreBtnTitle: 'Beating muscle fibres of the left ventricle: helix, twist and untwist',
    fibreShortcut: 'Toggle the left ventricular muscle fibre view',
    fibreTitle: 'LV muscle fibres',
    fibreClose: 'Close the muscle fibre view',
    fibreAll: 'All',
    fibreEndo: 'Inner',
    fibreMid: 'Middle',
    fibreEpi: 'Outer',
    fibreAllHint: 'Fibre direction turns through the wall: right-handed helix inside, left-handed outside.',
    fibreEndoHint: 'Subendocardium: right-handed helix. Contributes to long-axis shortening.',
    fibreMidHint: 'Mid-wall: circular fibres. They narrow the cavity all around.',
    fibreEpiHint: 'Subepicardium: left-handed helix. Its larger radius sets the direction of twist.',
    fibreApex: 'Apex',
    fibreBase: 'Base',
    fibreNet: 'Twist',
    fibreInside: 'Inside the LV',
    fibreSlow: 'Slow motion',
    fibreNote: 'Seen from the apex. Teaching model, not patient data. Rotation size: Helle-Valle 2005.',
    segmentationBtn: 'Segmentation',
    segmentationTitle: 'Segmentation-style view: each atlas structure in one label colour (not a segmentation of patient imaging)',
    segmentationShortcut: 'Toggle the segmentation-style view',
    studioDarkBtn: 'Dark studio',
    studioDarkTitle: 'Toggle dark studio stage',
    sliceBtn: 'Slice',
    sliceTitle: '3-plane slice view (Axial / Coronal / Sagittal)',
    sliceAxial: 'Axial',
    sliceCoronal: 'Coronal',
    sliceSagittal: 'Sagittal',
    sliceFlipTitle: 'Flip kept side of slice',
    sliceFrameTitle: 'Align camera to slice plane',
    sliceStepDownTitle: 'Step slice backward (↓)',
    sliceStepUpTitle: 'Step slice forward (↑)',
    sliceCloseTitle: 'Close slice view (Esc)',
    sliceSliderLabel: 'Slice position (schematic atlas span)',
    sliceShortcut: 'Toggle 3-plane slice view',
    segmentationLegendTitle: 'Label map',
    segmentationNote: 'Label colours of the atlas meshes; not segmented from imaging',
    segLv: 'Left ventricle',
    segRv: 'Right ventricle',
    segLa: 'Left atrium',
    segRa: 'Right atrium',
    segAorta: 'Aorta',
    segPa: 'Pulmonary artery',
    segCaval: 'Venae cavae',
    segPv: 'Pulmonary veins',
    segLad: 'Left main and LAD',
    segLcx: 'Circumflex (LCx)',
    segRca: 'Right coronary (RCA)',
    segCardiacVeins: 'Coronary sinus and cardiac veins',
    segLeaflets: 'Valve leaflets',
    segPapillary: 'Papillary muscles',
    resetBtn: 'Reset view',
    beatAnimate: '♡ Animate beat',
    beatPause: '♡ Pause beat',
    opacityLabel: 'Tissue opacity',
    modeGroupAnatomy: 'Anatomy',
    modeGroupIntervention: 'Interventional',
    modeGroupEp: 'Electrophysiology',
    modeGroupCied: 'Pacemakers and devices (CIED)',
    modeGroupExam: 'Physical examination',
    modeGroupHemodynamics: 'Hemodynamics',
    modeGroupImaging: 'Imaging',
    groupToggle: 'Show or hide substructures',
    advancedLayers: 'Surrounding structures and display',
    contextNoteTitle: 'About this view',
    whyItMatters: 'Why it matters',
    inspectStructure: 'Select a structure',
    guidedLearning: 'Guided learning',
    asideDisclaimer: 'Atlas anatomy and conceptual lessons',
    asideDisclaimerSmall: 'Not for clinical decision-making',
    coronaryAll: 'All anatomy', coronaryBoth: 'Both coronary systems', coronaryLeft: 'Left system · LM / LAD / LCx', coronaryRight: 'Right system · RCA',
    layerLv: 'Left ventricle (LV)', layerRv: 'Right ventricle (RV)', layerLa: 'Left atrium (LA)', layerRa: 'Right atrium (RA)', layerLaa: 'LAA orifice (left atrial appendage)',
    layerCs: 'Coronary sinus (CS)', layerGcv: 'Great cardiac vein (GCV)', layerMcv: 'Middle cardiac vein (MCV)', layerPiv: 'Posterior vein of the LV (PVLV)',
    layerPv: 'Pulmonary veins (LSPV/LIPV/RSPV/RIPV)', layerSvc: 'Superior vena cava (SVC)', layerIvc: 'Inferior vena cava (IVC)',
    layerBachmann: 'Bachmann bundle', layerPaFaint: 'Fade pulmonary artery', layerDiaphragm: 'Diaphragm', layerPhrenic: 'Phrenic nerves',
    layerIcns: 'Intrinsic cardiac autonomic system (ICNS)',
    layerVrasgp: 'VRAsGP · Ventral right atrial sGP',
    layerVlasgp: 'VLAsGP · Ventral left atrial sGP',
    layerLdsgp: 'LDsGP · Left dorsal sGP (LSGP)',
    layerMdsgp: 'MDsGP · Middle dorsal sGP (Crux cordis)',
    layerDrasgp: 'DRAsGP · Dorsal right atrial sGP (RSGP)',
    layerRcsgp: 'RCsGP · Right coronary sGP (RCA)',
    layerLcsgp: 'LCsGP · Left coronary sGP (LCx)',
    layerRsgp: 'RSGP · Superior right atrial GP (SVC-Ao)',
    layerPisgp: 'P-IS GP · Crux cordis GP (IVC-LA)',
    layerVertebrae: 'Vertebral column (faint)', layerFlow: 'Blood flow (routes and particles)', flowLegend: 'Flow speed (relative): slow to fast',
    layerAorticValve: 'Aortic valve (LCC, RCC, NCC)', layerMitral: 'Mitral valve', layerMitralPost: 'PML · atlas leaflet', layerMitralAnt: 'AML · schematic',
    layerTricuspid: 'Tricuspid valve', layerTvSeptal: 'TV septal leaflet', layerTvInferior: 'TV posterior leaflet', layerTvAnterior: 'TV anterior · schematic',
    layerMitralAnnulus: 'Mitral annulus', layerTricuspidAnnulus: 'Tricuspid annulus', layerPulmonaryValve: 'Pulmonary valve', layerPapillary: 'Papillary muscles (RV / LV)',
    coronaryToolsHeading: 'CORONARY REVIEW',
    coronarySystemLabel: 'Coronary system',
    rootWindowLabel: 'Aortic root viewing cut',
    provenanceAtlas: 'ATLAS / SELECTED STRUCTURE',
    provenanceSchematic: 'SCHEMATIC CONCEPT / 3D ILLUSTRATION',
    provenanceReference: 'REFERENCE NOTE / NO 3D STRUCTURE REGISTERED TO THE MODEL',
    nextLandmark: 'Next landmark →',
    restartExploration: 'Restart exploration ↺',
    keyboardHelpTitle: 'Keyboard shortcuts',
    carmDragHint: 'Drag to freely reposition panel',
    leadProgressLabel: 'Lead advancement',
    leadProgressNote: '3D transvenous lead models and physiological conduction system pacing (CSP/LBBAP) targets are modeled for clinical education.',
    flowToggleBtn: '🩸 Flow',
    flowToggleTitle: 'Toggle blood flow particles (F)',
    flowLegendTitle: 'Oxygenation: Red (Left heart / Pulmonary veins / Aorta / Coronaries) · Blue (Right heart / Pulmonary artery / Systemic veins)',
    cycleDisclaimer: 'Wiggers cycle · Schematic flow · Educational model (Not CFD / diagnostic simulation)',
    ecgCaption: 'Schematic lead II ECG',
    ecgScrubHint: 'Drag the yellow cursor to move through the cycle (arrow keys work too)',
    cycleCollapse: 'Collapse the rhythm panel', cycleExpand: 'Expand the rhythm panel (rate, rhythm, ECG strip)',
    tsCathHeading: 'TRANSSEPTAL CATHETERS',
    tsCathPigtail: 'Pigtail (Aortic Root)',
    tsCathCs: 'CS Catheter (AV Groove)',
    tsCathSheath: 'Sheath & Needle',
    tsCathWire: 'Guidewire',
    tsCathBalloon: 'Septostomy Balloon',
    tsCathIas: 'Fossa Ovalis & Septum',
    tsCathSites: 'Target sites (by procedure)',
    tsCathReset: 'Reset Catheters',
    updateBtn: 'Check for updates',
    upTitle: 'New version ready',
    upDesc: 'Cardia has been updated. Reload to pick up new features and fixes.',
    upVersionLabel: 'Version',
    upLater: 'Later',
    upReload: 'Reload to update',
    upChecking: 'Checking…',
    upUpToDate: 'Cardia is up to date ✓',
    upFound: 'New version available!',
    upReloading: 'Reloading…',
    upOfflineReady: 'Ready for offline use ✓',
    resizerTitle: 'Drag to resize right panel · Double-click to reset',
    resizerAria: 'Resize right panel',
    fullscreenBtn: 'Fullscreen',
    fullscreenExitBtn: 'Exit Fullscreen',
    zoomInBtn: 'Zoom in (+)',
    zoomOutBtn: 'Zoom out (−)',
    viewportControlsLabel: 'View and zoom controls'
  }
};

const warnedKeys = new Set();
export function getTranslation(key) {
  const dict = uiTranslations[currentLang] || uiTranslations.tr;
  // A missing key silently falls back to Turkish in production; during
  // development say so once, so English gaps are visible.
  if (dict[key] === undefined && import.meta.env?.DEV && !warnedKeys.has(`${currentLang}:${key}`)) {
    warnedKeys.add(`${currentLang}:${key}`);
    console.warn(`[i18n] missing "${key}" for ${currentLang}`);
  }
  return dict[key] ?? uiTranslations.tr[key] ?? key;
}

export function getUiModes() {
  const dict = uiTranslations[currentLang] || uiTranslations.tr;
  return dict.modes || uiTranslations.tr.modes;
}

const viewerTitles = {
  tr: {
    anatomy: 'Yeni bir bakış.',
    micro: 'Kastan hücreye.',
    angiography: 'Projeksiyonu oku.',
    ablation: 'Nirengi noktalarını işaretle.',
    pacemaker: 'Leadi izle.',
    transseptal: 'Septumu geç.',
    bachmann: 'Bachmann: anatomi ve atriyal pacing.',
    cath: 'Basınç eğrisini oku.',
    exam: 'Dinle, manevrayı yap.',
    echo: 'Probu yönlendir, kesiti oku.',
    tee: 'Probu özofagusta ilerlet, kesiti oku.',
    atria: 'Sol atriyumu ve LAA’yı incele.',
    ra: 'Sağ atriyumu incele.'
  },
  en: {
    anatomy: 'A new perspective.',
    micro: 'From muscle to cell.',
    angiography: 'Read the projection.',
    ablation: 'Map the landmarks.',
    pacemaker: 'Trace the lead.',
    transseptal: 'Cross the septum.',
    bachmann: 'Bachmann: anatomy and atrial pacing.',
    cath: 'Read the pressure tracing.',
    exam: 'Listen, then maneuver.',
    echo: 'Aim the probe, read the section.',
    tee: 'Advance the probe in the oesophagus, read the section.',
    atria: 'Explore the left atrium and LAA.',
    ra: 'Explore the right atrium.'
  }
};

export function getViewerTitle(mode) {
  const table = viewerTitles[currentLang] || viewerTitles.tr;
  return table[mode] || table.anatomy;
}

const angioCopy = {
  tr: {
    spider: 'SPIDER VIEW · Sol ana koroner (LMCA) bifurkasyonu, ostial LAD ve LCx',
    rao_cranial: 'RAO CRANIAL · LAD orta-distal gövdesi ve diagonal (D1, D2) dallar',
    lao_cranial: 'LAO CRANIAL · LAD septal dallar ve distal RCA / crux / PDA',
    rao_caudal: 'RAO CAUDAL · LCx gövdesi ve obtüz marjinal (OM) dallar',
    ap_cranial: 'AP CRANIAL · LAD gövdesinin uzatılmış projeksiyonu',
    ap_caudal: 'AP CAUDAL · Sol ana koroner ve sirkumfleks ostiyumu',
    lao: 'LAO 45 · Sağ koroner arter (RCA) C kıvrımı ve orta segment',
    rao: 'RAO 30 · RCA düz profil, akut marjinal dallar',
    lateral: 'LATERAL 90° · Sol lateral görünüm, LIMA grefti ve mid-LAD',
    anterior: 'ANTERIOR (AP) · Anteroposterior temel kardiyak referans',
    posterior: 'POSTERIOR · Kalbin arka yüzeyi ve sol atriyum venöz girişi',
    custom: angles => `Özel açı · ${angles.laoRaoStr} · ${angles.craCauStr}`
  },
  en: {
    spider: 'SPIDER VIEW · Left main bifurcation and ostial LAD / LCx',
    rao_cranial: 'RAO CRANIAL · Mid-distal LAD and diagonal branches',
    lao_cranial: 'LAO CRANIAL · LAD septals and distal RCA / crux / PDA',
    rao_caudal: 'RAO CAUDAL · LCx body and obtuse marginal branches',
    ap_cranial: 'AP CRANIAL · Elongated LAD body',
    ap_caudal: 'AP CAUDAL · Left main and circumflex ostium',
    lao: 'LAO 45 · RCA C-curve and mid segment',
    rao: 'RAO 30 · Straight RCA profile and acute marginal branches',
    lateral: 'LATERAL 90° · Left lateral view, LIMA graft and mid-LAD',
    anterior: 'ANTERIOR (AP) · Anteroposterior reference',
    posterior: 'POSTERIOR · Posterior surface and left atrial venous inflow',
    custom: angles => `Custom angle · ${angles.laoRaoStr} · ${angles.craCauStr}`
  }
};

export function getAngioDescription(key, angles) {
  const table = angioCopy[currentLang] || angioCopy.tr;
  const value = table[key];
  if (typeof value === 'function') {
    return value(angles || { laoRaoStr: '', craCauStr: '' });
  }
  return value || '';
}
