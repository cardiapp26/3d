// Texts of the EGM basics tab (egm-basics-panel.js): short captions beside
// diagrams. Content follows an introductory lecture on intracardiac
// electrograms and the EP laboratory (J. Cooper, arrhythmia education video
// series), with the caveats a learner needs; numbers are the tab's own
// teaching values.

export const BASICS_TEXT = {
  tr: {
    tab: 'EGM temelleri',
    heading: 'İntrakardiyak elektrogram temelleri',
    intro: 'Her kartta bir şemayı oynatın: dalga cephesi, filtre, kateter, aralık, blok seviyesi, dekremental iletim.',
    play: 'Oynat', pause: 'Duraklat',
    poles: {
      title: 'Bir dalga, iki kayıt',
      source: 'Dalga', origin: 'Elektrodun altında başlıyor (odak)', passing: 'Elektrodun yanından geçiyor',
      angle: 'Yön (çift eksenine göre)', spacing: 'Kutup aralığı', far: 'Uzak alan (uzak odacık)',
      unipolar: 'Unipolar', bipolar: 'Bipolar', farName: 'uzak alan', local: 'yerel',
      chips: { morphology: 'Unipolar şekil', amp: 'Bipolar yerel sinyal (unipolar = 100)', ratio: 'Bipolar uzak alan / unipolar uzak alan' },
      note: 'Bipolar ortak uzak alanı azaltır, tümünü silmez. İdeal düzlemsel dalga çift eksenine dik ilerlerse yerel sinyal de iptal olabilir. Aralık-genlik ilişkisi geometri, temas ve dalga biçimine bağlıdır; bu şema tek örnektir.',
      qsHint: 'Bu şemada odaktan uzaklaşan dalga QS üretir. QS, breakthrough bölgesinde de görülebilir; temas ve filtre doğrulanmadan tek başına odağı veya ablasyon hedefini belirlemez.'
    },
    filters: {
      title: 'Filtre bandı sinyali nasıl bozar',
      hp: 'Alt sınır (Hz)', lp: 'Üst sınır (Hz)', raw: 'ham', filtered: 'filtreli',
      presets: 'Standart', bipolarPreset: 'Bipolar 30-500', unipolarPreset: 'Unipolar geniş bant',
      chips: { qs: 'QS korunuyor', overshoot: 'Dönüş sapması', slope: 'En dik iniş', wander: 'Taban oynaması' },
      yes: 'evet', no: 'hayır',
      note: '30-500 Hz, bu şemanın bipolar ön ayarıdır; evrensel standart değildir. Unipolarda alt sınır düşük tutulur (genellikle ≤1-2 Hz). Yüksek alt sınır QS\'i bozabilir veya yalancı QS oluşturabilir; üst sınır keskin potansiyelleri ve gürültüyü birlikte etkiler.'
    },
    catheters: {
      title: 'Dört kateter, ne kaydeder',
      pick: 'Bir katetere dokunun',
      items: {
        hra: { name: 'HRA', where: 'Yüksek sağ atriyum', lines: ['Erken atriyal potansiyel (A).', 'Sinüs nodunun kendisini değil, yakın bölgesini kaydeder.', 'Atriyal pacing.', 'Tasarım: 5-6 F kuadripolar, 5-5-5 mm; distal çift temas halinde pace eder, proksimal çift kaydeder.', 'Retrograd nodal iletimde HRA A\'sı His A\'sından genellikle en az 30 ms sonra gelir.'] },
        his: { name: 'HIS', where: 'Koch üçgeni tepesi, triküspit septal anulus', lines: ['A, H, V sırası. His proksimal çiftte A büyük; His distal çift H\'yi ve komşu ventrikülü daha iyi görür.', 'His elektrogram süresi (HBE, ilk bileşenden sonuncuya) 30 ms\'nin altındadır (10 mm bipol, toplam His iletimi). Hafif His içi gecikme çentikli veya fragmente His verir, PR pek değişmez; belirgin gecikmede His ikiye ayrılır (split His).', 'His kanalındaki V, His\'e komşu dokudandır; en erken ventrikül aktivasyonu RV apeksindedir.', 'Anlamlı His için A ve V\'nin birlikte görünmesi gerekir. AH ve HV, blok seviyesi.', 'Tasarım: 5-6 F kuadripolar 2-2-2 mm (His ve sağ dal ayrıntısı için 2 mm aralıklı dekapolar).'] },
        cs: { name: 'CS', where: 'Koroner sinüs, AV oluk', lines: ['Sol atriyum (A) ve sol ventrikül (V) birlikte: her bipolde keskin A ve ardından daha küçük V.', 'Sinüste proksimalden (9-10) distale (1-2) aktivasyon.', 'Sol atriyal sıra, sol aksesuar yol.', 'Tasarım: dekapolar 2-8-2 mm, yaklaşık 1 cm arayla beş yakın bipol.'] },
        rv: { name: 'RVA', where: 'Sağ ventrikül apeksi', lines: ['Ventriküler potansiyel (V): en erken ventrikül aktivasyonu.', 'Ventriküler pacing: standart yer RV apeksidir, uyarı distal sağ dal yoluyla His-Purkinje sistemine hızla girer; başka yerden ölçülen VA\'da düğüme ek yol süresi hesaba katılır.', 'VA iletimi.', 'Tasarım: 5-6 F kuadripolar, 5 veya 10 mm aralık. Haritalama/ablasyon kateteri 7-8 F, yönlendirilebilir, 4 mm uç ve üç halka.'] }
      },
      koch: {
        title: 'Koch üçgeni: yavaş yol girişi', toggle: 'Tepe frekansı ve vektörler',
        his: 'His', transition: 'düğüm-His geçişi', entrance: 'RIE girişi',
        note: 'His kateteri üçgenin tepesini işaretler. Yüksek çözünürlüklü haritalamada (Sakamoto 2026) tepe frekansı arka septumda, yavaş yol girişinde yüksektir; vektörler orada birleşir. Azalmış His potansiyeli (b) düğüm-His geçişidir ve yavaş yol bunun altındadır. Öğretim şemasıdır, hasta verisi değildir.'
      }
    },
    intervals: {
      title: 'PA, AH, HV: normal aralıklar',
      pa: 'PA', ah: 'AH', hv: 'HV',
      what: { pa: 'sağ atriyal iletim', ah: 'AV düğüm, dekremental ve otonom duyarlı', hv: 'His-Purkinje, sabit' },
      states: { short: 'kısa', normal: 'normal', long: 'uzun', borderline: 'sınırda', high: 'çok uzun' },
      hvLimits: 'HV: 55 ms üstü sınırda, 70 ms üstü anormal, 100 ms ve üstü yüksek risk.',
      // Handbook ch. 9 p. 236 (normal values during EP testing); ranges pinned against ep-live-maneuvers.js by test-egm-basics.
      reference: 'Diğer beklenen değerler (el kitabı Bl. 9): HBE süresi < 30 ms, QRS < 100 ms. Sinüs düğümü: en uzun SNRT < 1,5 s, CSNRT < 550 ms, en uzun TRT < 5 s, SACT 50-115 ms. Refrakter periyotlar: atriyal ERP 180-330 ms, AV nodal ERP 250-400 ms (antegrad), AV nodal FRP 330-550 ms, ventriküler ERP 180-290 ms.',
      caveat: 'Bu değerler literatür derlemesidir: kesim değil, beklentidir. Laboratuvarlar arasında biraz farklıdır; siklus uzunluğu, otonom tonus, antiaritmik ve anestezik ilaçlar değerleri belirgin değiştirir. ERP ve FRP en az iki sürüş siklusunda (ör. 600 ve 400 ms) ölçülür ve S1S1/S1S2 ile yazılır.'
    },
    block: {
      title: 'Blok hangi seviyede?',
      cases: {
        normal: 'Normal iletim',
        'nodal-first-degree': 'Birinci derece (uzun AH)',
        'wenckebach-nodal': 'Wenckebach, dar QRS',
        'intra-his': 'His içi blok (H bölünmüş)',
        'mobitz2-infra': 'Mobitz 2, geniş QRS',
        'mobitz1-infra': 'Mobitz 1 şekli, geniş QRS'
      },
      flow: { a: 'A', h: 'H', hh: 'H\'', v: 'V' },
      flowTitle: 'Bloke atımda: yeşil görülen, kırmızı görülmeyen sinyal',
      levels: {
        normal: ['Blok yok', 'A, H, V sırayla; aralıklar normal.'],
        delay: ['AV düğümde gecikme', 'Blok yok; AH uzun. Seviye düğüm.'],
        nodal: ['AV düğüm', 'A var, H yok. AH vuru vuru uzar; HV sabittir. Nodal Wenckebach genelde iyi seyirlidir; semptom ve klinik bağlam yine değerlendirilir.'],
        intraHis: ['His içi', 'H var, H\' ve V yok. Bölünmüş His seviyeyi belirler. His-Purkinje hastalığıdır; nodal Wenckebach gibi selim kabul edilmez.'],
        infraHis: ['His altı: klinik uyarı', 'A ve H var, V yok. Mobitz I örneğinde AH sabitken HV uzar, ardından H sonrası V düşer. İnfranodal Wenckebach tam blok, senkop ve ani ölüm riski taşır. Geri döndürülebilir nedenler dışlandığında, doğrulanmış infranodal blok semptom olmasa da kalıcı pacing gerektirir (ESC 2021, 5.2.1.2).']
      },
      caveat: 'Mobitz I yüzey şekli tek başına selim demek değildir. Geniş QRS His-Purkinje hastalığını düşündürür, seviye A-H-V kaydıyla doğrulanır. Pil kararı geri döndürülebilir nedenler, belgelenmiş blok seviyesi ve klinik değerlendirmeye dayanır.',
      guideline: 'ESC 2021 pacing kılavuzu, 5.2.1.2'
    },
    decremental: {
      title: 'Dekremental AV düğüm ve AH sıçraması',
      a1a2: 'A1-A2 (ms)', play: 'A2\'yi öne çek',
      variants: { single: 'Tek yol', dual: 'Klasik sıçrama', 'small-gap': 'Küçük süreksizlik (35 ms)', triple: 'Üç yol', nondecremental: 'Dekremansız yapı' },
      chips: { ah: 'AH', path: 'Yol', jump: 'En büyük adım', discontinuities: 'Süreksizlik', fastErp: 'Hızlı yol ERP', erp: 'ERP', frp: 'FRP (en kısa H1H2)', rrp: 'RRP' },
      paths: { fast: 'hızlı', mid: 'ara', slow: 'yavaş' },
      block: 'İletim yok (düğüm ERP)',
      jumpNote: '10 ms\'lik adımda AH 50 ms ve üstü uzarsa sıçrama: yavaş yola geçiş. Ölçüt karşılanmasa da eğri iki ayrı koldan oluşuyorsa çift nodal fizyoloji düşünülür; birden fazla süreksizlik birden çok nodal yolu düşündürür. Sıçramanın olduğu A1-A2 hızlı yolun ERP\'si, iletimin bittiği nokta yavaş yolun daha kısa ERP\'sidir.',
      refractoryNote: 'Açık çizgi H1H2 = A1A2 + A2H2 - A1H1, kesikli köşegen özdeşlik çizgisidir. ERP: iletilmeyen en uzun A1-A2 (His kateterinde). FRP: düğümün üretebildiği en kısa H1H2 (V1V2 değil). RRP: A2H2\'nin A1H1\'den farklılaştığı en uzun A1-A2 (burada 10 ms ve üstü). Yavaşlamadan ileten yapıda (His-Purkinje, çoğu aksesuar yol) ERP = FRP olur ve RRP yoktur.',
      ionNote: 'Dekremanın temeli: AV düğüm dokusu yavaş içe kalsiyum akımıyla depolarize olur ve erken uyarıda yavaşlar; His-Purkinje lifleri hızlı sodyum kanallarıyla geniş bir aralıkta neredeyse sabit hızla iletir. Atriyum kası kısa aralıklarda biraz yavaşlar, normal ventrikül kası hemen hiç. Klinisyen "dekrement" derken hıza bağlı iletim yavaşlamasını, temel bilimci ise aksiyon potansiyelinin yapı boyunca giderek zayıflamasını kasteder.'
    },
    source: 'Kavramlar: intrakardiyak elektrogram ve EP laboratuvarına giriş (J. Cooper, aritmi eğitim video dizisi). Normal değerler: Handbook of cardiac electrophysiology, Bl. 2 ve 9. Kayıt sınırlamaları: Haq ve ark., Electrogram recording (2026), doi:10.1016/j.ipej.2026.09.004, §2.4, §4.3, §5.3-5.5. Sinyaller ve sayılar öğretim için tasarlanmıştır.'
  },
  en: {
    tab: 'EGM basics',
    heading: 'Intracardiac electrogram basics',
    intro: 'Play one diagram per card: wavefront, filter, catheter, interval, block level, decremental conduction.',
    play: 'Play', pause: 'Pause',
    poles: {
      title: 'One wave, two recordings',
      source: 'Wave', origin: 'Starts under the electrode (focus)', passing: 'Passes the electrode',
      angle: 'Direction (to the pair axis)', spacing: 'Pole spacing', far: 'Far field (distant chamber)',
      unipolar: 'Unipolar', bipolar: 'Bipolar', farName: 'far field', local: 'local',
      chips: { morphology: 'Unipolar shape', amp: 'Bipolar local signal (unipolar = 100)', ratio: 'Bipolar far field / unipolar far field' },
      note: 'Bipolar reduces shared far field; it does not erase all of it. An ideal planar wave propagating perpendicular to the pair axis can cancel the local signal too. Spacing-amplitude behavior depends on geometry, contact and waveform; this schematic shows one example.',
      qsHint: 'In this schematic, a wave leaving the focus produces QS. QS can also mark breakthrough; without checking contact and filtering, it cannot alone identify the origin or an ablation target.'
    },
    filters: {
      title: 'How the filter band changes the signal',
      hp: 'High-pass (Hz)', lp: 'Low-pass (Hz)', raw: 'raw', filtered: 'filtered',
      presets: 'Standard', bipolarPreset: 'Bipolar 30-500', unipolarPreset: 'Unipolar wide band',
      chips: { qs: 'QS preserved', overshoot: 'Rebound', slope: 'Steepest downstroke', wander: 'Baseline wander' },
      yes: 'yes', no: 'no',
      note: '30-500 Hz is this schematic\'s bipolar preset, not a universal standard. Unipolar keeps the high-pass low (typically ≤1-2 Hz). A high cut-off can distort QS or create pseudo-QS; the low-pass setting affects sharp potentials as well as noise.'
    },
    catheters: {
      title: 'Four catheters, what each records',
      pick: 'Touch a catheter',
      items: {
        hra: { name: 'HRA', where: 'High right atrium', lines: ['Early atrial potential (A).', 'Near the sinus node region, not the node itself.', 'Atrial pacing.', 'Design: 5-6 F quadripolar, 5-5-5 mm; the distal pair paces in contact, the proximal pair records.', 'With retrograde nodal conduction the HRA A usually comes at least 30 ms after the His A.'] },
        his: { name: 'HIS', where: 'Apex of the triangle of Koch, tricuspid septal annulus', lines: ['A, H, V in order. The proximal His pair shows a large A; the distal pair favors the H and the adjacent ventricle.', 'His electrogram duration (HBE, first to last component) is under 30 ms (10 mm bipole, total His conduction). Minor intra-His delay gives a notched or fragmented His with little PR change; marked delay splits the His.', 'The V on the His channel comes from tissue next to the His; the earliest ventricular activation is at the RV apex.', 'A meaningful His needs A and V together. AH and HV, block level.', 'Design: 5-6 F quadripolar 2-2-2 mm (a 2 mm spaced decapolar for His and right bundle detail).'] },
        cs: { name: 'CS', where: 'Coronary sinus, AV groove', lines: ['Left atrium (A) and left ventricle (V) together: a sharp A then a smaller V on each bipole.', 'Proximal (9-10) to distal (1-2) activation in sinus.', 'Left atrial sequence, left accessory pathway.', 'Design: decapolar 2-8-2 mm, five close bipoles about 1 cm apart.'] },
        rv: { name: 'RVA', where: 'Right ventricular apex', lines: ['Ventricular potential (V): the earliest ventricular activation.', 'Ventricular pacing: the RV apex is the standard site, where the impulse enters the His-Purkinje system quickly through the distal right bundle; VA measured from other sites must allow for extra travel to the node.', 'VA conduction.', 'Design: 5-6 F quadripolar, 5 or 10 mm spacing. Mapping/ablation catheters are 7-8 F, deflectable, with a 4 mm tip and three rings.'] }
      },
      koch: {
        title: 'Triangle of Koch: slow pathway entrance', toggle: 'Peak frequency and vectors',
        his: 'His', transition: 'nodal-His transition', entrance: 'RIE entrance',
        note: 'The His catheter marks the apex of the triangle. In high-resolution mapping (Sakamoto 2026) peak frequency is high in the posterior septum at the slow pathway entrance, and the vectors converge there. A reduced His potential (b) is the nodal-His transition; the slow pathway lies below it. A teaching schematic, not patient data.'
      }
    },
    intervals: {
      title: 'PA, AH, HV: normal ranges',
      pa: 'PA', ah: 'AH', hv: 'HV',
      what: { pa: 'right atrial conduction', ah: 'AV node, decremental and autonomic', hv: 'His-Purkinje, fixed' },
      states: { short: 'short', normal: 'normal', long: 'long', borderline: 'borderline', high: 'very long' },
      hvLimits: 'HV: above 55 ms borderline, above 70 ms abnormal, 100 ms or more high risk.',
      reference: 'Other expected values (handbook ch. 9): HBE duration < 30 ms, QRS < 100 ms. Sinus node: maximum SNRT < 1.5 s, CSNRT < 550 ms, maximum TRT < 5 s, SACT 50-115 ms. Refractory periods: atrial ERP 180-330 ms, AV nodal ERP 250-400 ms (antegrade), AV nodal FRP 330-550 ms, ventricular ERP 180-290 ms.',
      caveat: 'These values come from a literature survey: an expectation, not a cutoff. Laboratories differ slightly, and cycle length, autonomic tone, anti-arrhythmic and anaesthetic drugs shift them markedly. ERP and FRP are measured at two drive cycles at least (e.g. 600 and 400 ms) and written with S1S1 and S1S2.'
    },
    block: {
      title: 'At what level is the block?',
      cases: {
        normal: 'Normal conduction',
        'nodal-first-degree': 'First degree (long AH)',
        'wenckebach-nodal': 'Wenckebach, narrow QRS',
        'intra-his': 'Intra-His block (split H)',
        'mobitz2-infra': 'Mobitz 2, wide QRS',
        'mobitz1-infra': 'Mobitz 1 pattern, wide QRS'
      },
      flow: { a: 'A', h: 'H', hh: 'H\'', v: 'V' },
      flowTitle: 'In the blocked beat: green seen, red absent',
      levels: {
        normal: ['No block', 'A, H, V in order; intervals normal.'],
        delay: ['Delay in the AV node', 'No block; long AH. The level is the node.'],
        nodal: ['AV node', 'A with no H. AH lengthens beat by beat; HV stays fixed. Nodal Wenckebach is usually benign; symptoms and clinical context still matter.'],
        intraHis: ['Intra-His', 'H seen, H\' and V absent. A split His sets the level. This is His-Purkinje disease and must not be considered benign like nodal Wenckebach.'],
        infraHis: ['Infra-His: clinical warning', 'A and H seen, V absent. In the Mobitz I example, AH stays fixed while HV lengthens, then V drops after H. Infranodal Wenckebach carries risk of complete block, syncope and sudden death. Once reversible causes are excluded, confirmed infranodal block warrants permanent pacing even without symptoms (ESC 2021, 5.2.1.2).']
      },
      caveat: 'A surface Mobitz I pattern alone does not establish a benign prognosis. A wide QRS suggests His-Purkinje disease; confirm the level with the A-H-V recording. Pacing decisions require assessment of reversible causes, documented block level and clinical context.',
      guideline: 'ESC 2021 pacing guideline, 5.2.1.2'
    },
    decremental: {
      title: 'The decremental AV node and the AH jump',
      a1a2: 'A1-A2 (ms)', play: 'Bring A2 earlier',
      variants: { single: 'One pathway', dual: 'Classic jump', 'small-gap': 'Small discontinuity (35 ms)', triple: 'Three pathways', nondecremental: 'Non-decremental tissue' },
      chips: { ah: 'AH', path: 'Pathway', jump: 'Largest step', discontinuities: 'Discontinuities', fastErp: 'Fast pathway ERP', erp: 'ERP', frp: 'FRP (shortest H1H2)', rrp: 'RRP' },
      paths: { fast: 'fast', mid: 'intermediate', slow: 'slow' },
      block: 'No conduction (node ERP)',
      jumpNote: 'AH lengthening by 50 ms or more in a 10 ms step is a jump: conduction moved to the slow pathway. A curve made of two separate limbs suggests dual nodal physiology even when that criterion is not met; more than one discontinuity suggests multiple nodal pathways. The A1-A2 of the jump is the fast pathway ERP; the end of conduction is the shorter slow pathway ERP.',
      refractoryNote: 'The light trace is H1H2 = A1A2 + A2H2 - A1H1; the dashed diagonal is the line of identity. ERP: the longest A1-A2 (His catheter) that is not conducted. FRP: the shortest H1H2 the node can produce (not V1V2). RRP: the longest A1-A2 at which A2H2 differs from A1H1 (here by 10 ms or more). In tissue that conducts without slowing (His-Purkinje, most accessory pathways) ERP equals FRP and there is no RRP.',
      ionNote: 'The basis of decrement: AV nodal tissue depolarizes through the slow inward calcium current and slows with early stimuli; His-Purkinje fibres use fast sodium channels and conduct at a nearly constant velocity over a wide range of coupling intervals. Atrial muscle slows a little at short coupling intervals, normal ventricular muscle hardly at all. Clinicians mean rate-dependent conduction slowing by "decrement"; basic scientists mean progressive loss of action potential strength along a structure.'
    },
    source: 'Concepts: introduction to intracardiac electrograms and the EP laboratory (J. Cooper, arrhythmia education video series). Normal values: Handbook of cardiac electrophysiology, ch. 2 and 9. Recording limitations: Haq et al., Electrogram recording (2026), doi:10.1016/j.ipej.2026.09.004, §2.4, §4.3, §5.3-5.5. Signals and numbers are designed for teaching.'
  }
};
