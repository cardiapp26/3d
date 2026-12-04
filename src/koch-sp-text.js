// Texts of the slow pathway mapping panel (koch-sp-panel.js). {r} = A:V ratio, {s} = seconds of RF.
// Local potentials: Handbook 4.4B; RF responses: Handbook 8.3B (slow pathway) and 8.2A (AV junction).

/** Height band 0..4 (base, low, mid, high, apex) of a site height u (0 = CS ostium level, 1 = apex). */
export const heightLevel = u => Math.min(4, Math.max(0, Math.floor(u * 5)));

// AV block risk by height band (risk.levels). Handbook 8.3B gives a number only for
// ablation at or posterior to the CS ostium level (about 0.5-1.0 % permanent pacing)
// and says the risk rises progressively with anterior (superior) movement; the upper
// bands are therefore qualitative. Handbook 1.2A: slow pathway ablation around 1 %.
export const KOCH_SP_TEXT = Object.freeze({
  tr: {
    title: 'Yavaş yol haritalama',
    kicker: 'KOCH ÜÇGENİ · SİNÜS RİTMİ',
    intro: 'Şemaya tıklayın, ucu sürükleyin ya da ok tuşlarını kullanın. 3B kateter, floroskopi ve ablasyon sinyali birlikte değişir.',
    schematic: 'Koch üçgeni şeması (RAO bakış); kateter ucunu yerleştirmek için tıklayın',
    tipLabel: 'Ablasyon kateteri ucu',
    labels: { todaro: 'Todaro tendonu', annulus: 'Triküspit anulus', cs: 'CS', avn: 'AVN', his: 'His', fo: 'FO', ivc: 'IVC', fast: 'Hızlı yol', slow: 'Yavaş yol', tcv: 'TV', rb: 'RB' },
    legend: [['slow', 'Yavaş yol (hedef)'], ['fast', 'Hızlı yol girişi'], ['avn', 'Kompakt AVN'], ['his', 'His'], ['rb', 'His ötesi (RB)']],
    modes: { label: 'İşlem', sp: 'Yavaş yol ablasyonu', avj: 'AV kavşak ablasyonu' },
    egm: 'Ablasyon kateteri kaydı',
    egmAria: 'Sentetik intrakardiyak kayıt: II, HRA, His, CS 9-10, CS 1-2, ablasyon distal ve proksimal',
    ratio: 'A:V (ABL d)',
    hisPotential: 'His potansiyeli',
    slowPotential: 'Yavaş yol potansiyeli',
    rbPotential: 'RB potansiyeli',
    spKinds: { broad: 'geniş, düşük frekanslı', discrete: 'ayrık, keskin', none: 'yok' },
    potentials: {
      spBroad: 'CS ağzına yakın (X): A keskin; yavaş yol (SP) potansiyeli düşük frekanslı ve küçük.',
      spDiscrete: 'Biraz daha önde (Y): SP potansiyeli daha küçük olsa da daha ayrık (keskin), A daha az belirgin. SP His\'ten önce gelir.',
      node: 'Daha önde (Z): ne SP ne His potansiyeli; yaklaşık kompakt AV düğüm yeri.',
      rb: 'His\'in ötesinde: His\'ten sonra sağ dal (RB) potansiyeli.'
    },
    present: 'var',
    absent: 'yok',
    height: 'Yükseklik',
    heightValue: ['taban', 'alt', 'orta', 'üst', 'apeks'],
    risk: {
      label: 'AV blok riski (kalıcı pacing)',
      levels: [
        'Yaklaşık %0,5-1: CS ağzı düzeyinde ya da daha arkada (aşağıda) ablasyon. Haritalama ve ablasyon buradan başlar (el kitabı 8.3B).',
        'CS ağzının biraz önü ve üstü: tipik başarılı yavaş yol yeri; risk %0,5-1\'in üzerine çıkmaya başlar. Kitap bu düzey için ayrı sayı vermez.',
        'Orta yükseklik: kompakt AV düğüme yaklaşılıyor; risk her yukarı adımda artar. Alt düzeyde başarı yoksa kademeli çıkılır.',
        'Üst: kompakt AV düğüm ve hızlı yol girişi komşuluğu; risk belirgin yüksektir.',
        'Apeks: en yüksek düzey; ablasyon yeri değildir (kompakt AV düğüm ve His).'
      ],
      counsel: 'Riski işlemden önce hastayla konuşun: agresif yaklaşım başarıyı artırır ama düğüm hasarı riskini de artırır. %0,5\'lik pacing riski bile birçok genç hasta için kabul edilemez; ağır semptomlu yaşlı bir hasta için küçük bir sorun olabilir. Oranlar el kitabının (Bl. 1.2A ve 8.3B) tarihsel tahminleridir; güncel seriler ve teknikle değişebilir.'
    },
    zones: {
      target: 'Uygun bölge',
      atrial: 'Fazla atriyal',
      ventricular: 'Fazla ventriküler',
      cs: 'CS ağzı',
      mid: 'Orta septum',
      fast: 'Hızlı yol',
      his: 'His / AV düğüm',
      rb: 'His ötesi (RB)'
    },
    advice: {
      target: 'Küçük, parçalı A ve büyük V (A:V {r}), His potansiyeli yok. Yavaş yol ablasyonu burada, tabandan başlar.',
      atrial: 'A büyük (A:V {r}): uç atriyal tarafta, Todaro ya da CS ağzına yakın. Ucu triküspit anulusa doğru ilerletin.',
      ventricular: 'A neredeyse yok (A:V {r}): uç anulusu geçmiş, ventrikül tarafında. Ucu biraz atriyuma geri çekin.',
      cs: 'Uç CS ağzında: A büyük, kateter sinüse kayabilir. Biraz öne, anulusa doğru gelin.',
      mid: 'Orta septum: AV düğüme yaklaşılıyor, AV blok riski artar. Önce tabandan deneyin; gerekirse kademeli yükselin.',
      fast: 'Hızlı yol girişi (Todaro üstü, fossa tarafı): RF burada hızlı yolu ve AV iletimini bozabilir. Kaçının.',
      his: 'His potansiyeli kayıtta: kompakt AV düğüm ve His bölgesi. RF tam AV blok yapabilir. Kaçının.',
      rb: 'Uç His\'in ötesine ilerlemiş: His\'ten sonra sağ dal (RB) potansiyeli kaydediliyor. Ablasyon yeri değildir; ucu geri çekin.'
    },
    avj: {
      title: 'AV kavşak ablasyonu',
      legend: [['avj', 'AV kavşak hedefi'], ['his', 'En iyi His'], ['rb', 'His ötesi (RB)']],
      zones: { avjTarget: 'AV kavşak hedefi', hisBest: 'En iyi His', avjOff: 'Hedef dışı', rb: 'His ötesi (RB)' },
      advice: {
        avjTarget: 'A ve V benzer büyüklükte (A:V {r}), His potansiyeli ancak seçiliyor: kompakt AV düğüm. En iyi His kaydından anulusa aşağı yukarı paralel yaklaşık 1 cm geri çekilerek bulunur.',
        hisBest: 'En iyi His kaydı: buradan anulusa paralel yaklaşık 1 cm geri çekin. Amaç His-Purkinje sisteminde değil AV düğümde blok; His-Purkinje genellikle dakikada 40 civarında kavşak kaçış ritmi verir. İlk yer başarısız olursa His\'e daha yakın hedeflenir.',
        avjOff: 'His yok ya da A ile V benzer değil (A:V {r}): AV kavşak yeri değil. Önce en iyi His kaydını bulun, sonra yaklaşık 1 cm geri çekin.',
        rb: 'Uç His\'in ötesinde (RB potansiyeli): AV düğüm değil. Ucu geri çekin.'
      },
      counsel: 'Kalıcı AF ve kontrol edilemeyen ventrikül hızında yaşam kalitesi için yapılır; ömür boyu pacemaker bağımlılığı yaratır, bu yüzden en çok yaşlı hastalara uygundur, gençlerde son çaredir. Blok olunca ikinci bir kateter sağ ventrikülü uyarır. AF sırasında His seçilemeyebilir ve A daha küçüktür; o zaman anatomik işaretler kullanılır. Gerekirse His soldan (retrograd aortik yol) ablate edilir (el kitabı 8.2A).'
    },
    rf: {
      label: 'RF yanıtı',
      deliver: 'RF +5 s',
      stop: 'RF durdur',
      stages: {
        idle: 'RF verilmedi. Ucu yerleştirip RF +5 s ile enerji verin; uç yer değiştirince sayaç sıfırlanır.',
        junctional: '{s} s: 1:1 kavşak ritmi (örneğin döngü 500 ms); ileti ve geri ileti korunuyor. Başarılı yavaş yol yerinin işaretidir (el kitabı 8.3B).',
        noJunctional: '{s} s: kavşak ritmi yok. Başarılı yerde kavşak ritmi genellikle ilk birkaç saniyede görülür; ucu yeniden konumlandırın.',
        intermittent: '{s} s: kavşak ritmi sırasında iletilmeyen A (A var, H ve V yok): RF çok yüksekte, düğümün kendisi hasar görüyor. Hemen durdurun; RF sürerse blok kalıcı olabilir (el kitabı 8.3B).',
        permanent: '{s} s: RF sürdü ve AV blok kalıcı oldu. İletilmeyen ilk A\'da durmak gerekirdi; kalıcı pacing gerekebilir.',
        recovered: 'RF iletilmeyen ilk A\'da durduruldu: AV ileti geri döndü. Daha aşağıda, CS ağzı düzeyinde devam edin.',
        vaBlock: '{s} s: kavşak ritminde V\'den sonra A yok (VA blok): hızlı yol hasarı. RF hemen durdurulur (el kitabı 8.3B).',
        complete: '{s} s: tam AV blok. His potansiyeli görülen yerde yavaş yol için RF verilmez.',
        avjJunctional: '{s} s: saniyeler içinde kavşak taşikardisi. RF sürdürülür.',
        wenckebach: '{s} s: kavşak ritmi yavaşladı, ardından Wenckebach AV blok. Blok henüz tam değil; RF sürdürülür.',
        avjComplete: '{s} s: tam AV blok, kaçış ritmi olmayabilir: ikinci kateterle sağ ventrikül pacing açılır (el kitabı 8.2A, Trase 8.2a-ii).',
        avjRecovered: 'RF tam bloktan önce durduruldu: AV ileti geri dönebilir. Doğru yerde bile tam blok 10-20 s ya da daha uzun RF gerektirebilir.',
        noBlock: '{s} s: AV blok yok. Bu yerde başarı yoksa His\'e daha yakın hedeflenir; nadiren His soldan (retrograd aortik) ablate edilir.',
        notTarget: 'RF verilmedi: uç His\'in ötesinde (RB potansiyeli). Önce geri çekin.'
      },
      note: 'RF evreleri öğretim amaçlı sadeleştirilmiştir; saniyeler öğretim değeridir.'
    },
    target: 'Hedefe git',
    views: 'Floroskopide göster',
    rao: 'RAO 30 floro',
    lao: 'LAO 45 floro',
    view3d: '3B görünüm',
    viewHint: 'RAO kateterin yüksekliğini (His ile CS arası), LAO septal mi lateral mi durduğunu gösterir.',
    func: {
      title: 'Fonksiyonel haritalar (Sakamoto 2026)',
      hint: 'Bir katman seçin; (a) – (e) noktalarına tıklayın, ucu oraya götürür.',
      layers: { zones: 'Bölgeler', pf: 'Tepe frekansı', vectors: 'Aktivasyon vektörü', speed: 'Dalga hızı', landmarks: 'Kayıt noktaları a–e' },
      scale: ['düşük', 'yüksek'],
      takeaway: {
        zones: 'Ablasyon kararı için temel görünüm: yeşil yavaş yol hedefi, mavi hızlı yol girişi, kırmızı His ve kompakt AV düğüm.',
        pf: 'Neye bakıyoruz: tepe frekansı arka septumda, c noktası çevresinde en yüksek; başarılı ablasyon yerleri burada toplandı. Parçalı (fraksiyone) sinyallerin frekansı daha düşüktür.',
        vectors: 'Neye bakıyoruz: sinüs ritminde vektörler c noktasında birleşir (yavaş yol girişi). Üstte His\'e doğru çıkar, e çevresinde aşağı iner (bystander). Elmas: pivot noktası.',
        speed: 'Neye bakıyoruz: dalga hızı yavaş yol girişinde (c) en yüksek, buradan uzaklaştıkça azalır.',
        landmarks: 'a–e noktalarına tıklayın: uç oraya gider; sinyal, okuma ve nokta açıklaması değişir.'
      },
      read: { pf: 'Tepe frekansı (göreli)', speed: 'Dalga hızı (göreli)', vector: 'Vektör' },
      vectorKinds: { convergence: 'yakınsama noktası', converging: 'girişe yakınsıyor', ascending: 'yukarı (His yönü)', descending: 'aşağı', bystander: 'aşağı, bystander atriyal' },
      pivot: 'Pivot noktası: sinüs ritminde hastaların %60\'ında, başarılı ablasyon yerinden yaklaşık 10 mm uzakta; RIE\'nin derinliğine ve seyrine bağlı.',
      points: {
        a: ['a · His potansiyeli', 'Kompakt AV düğüm ve His bölgesi.'],
        b: ['b · Azalmış His potansiyeli', 'Düğüm–His geçiş bölgesi. RIE bu düzeyin altında kabul edilir.'],
        c: ['c · Giriş: yüksek tepe frekansı', 'Vektörler burada birleşir, dalga hızı en yüksek. Jackman potansiyelleri hep burada görüldü; başarılı ablasyon yeri.'],
        d: ['d · Düşük voltajlı köprünün dışı', 'Aynı yükseklik ama daha keskin elektrogram; RIE girişi değil.'],
        e: ['e · Bystander atriyal aktivasyon', 'Keskin atriyal potansiyel ve aşağı inen vektör. Pivot noktası olmayan olgularda daha sık.']
      },
      note: 'Sakamoto ve ark. (15 hasta, tipik slow-fast AVNRT, EnSite X): yüksek tepe frekanslı bölgeler arka septumdaydı ve başarılı yavaş yol ablasyon yerlerine denk geldi; parçalı (fraksiyone) elektrogramlarda tepe frekansı daha düşüktü. Katmanlar öğretim için sadeleştirilmiştir, hasta verisi değildir.',
      source: 'Sakamoto Y ve ark. Heart Rhythm O2 2026;7:1398-1399, doi:10.1016/j.hroo.2026.03.030.'
    },
    note: 'Öğretim modeli: sinyaller konuma göre kurgulanmıştır, hasta kaydı değildir. Tek başına konum kuralı değildir; gerçek ablasyonda floroskopi, sinyaller ve RF sırasında kavşak ritmi birlikte değerlendirilir. Bu kadar net SP potansiyelleri son derece nadirdir ve nedenleri tam bilinmez (el kitabı 4.4B).',
    source: 'Kaynak: Kardiyopedi AVNRT ablasyonu dersi; Jackman ve ark. N Engl J Med 1992; Haïssaguerre ve ark. Circulation 1992; Koch üçgeni şeması Mayo 2009 çiziminden uyarlanarak yeniden çizildi. AV blok oranları: Handbook of cardiac electrophysiology, Bl. 1.2A ve 8.3B; SP ve RB potansiyelleri Bl. 4.4B; AV kavşak ablasyonu Bl. 8.2A.'
  },
  en: {
    title: 'Slow pathway mapping',
    kicker: 'TRIANGLE OF KOCH · SINUS RHYTHM',
    intro: 'Click the schematic, drag the tip or use the arrow keys. The 3D catheter, fluoroscopy and the ablation signal change together.',
    schematic: 'Triangle of Koch schematic (RAO view); click to place the catheter tip',
    tipLabel: 'Ablation catheter tip',
    labels: { todaro: 'Tendon of Todaro', annulus: 'Tricuspid annulus', cs: 'CS', avn: 'AVN', his: 'His', fo: 'FO', ivc: 'IVC', fast: 'Fast pathway', slow: 'Slow pathway', tcv: 'TV', rb: 'RB' },
    legend: [['slow', 'Slow pathway (target)'], ['fast', 'Fast pathway input'], ['avn', 'Compact AVN'], ['his', 'His'], ['rb', 'Beyond the His (RB)']],
    modes: { label: 'Procedure', sp: 'Slow pathway ablation', avj: 'AV junction ablation' },
    egm: 'Ablation catheter recording',
    egmAria: 'Synthetic intracardiac recording: II, HRA, His, CS 9-10, CS 1-2, ablation distal and proximal',
    ratio: 'A:V (ABL d)',
    hisPotential: 'His potential',
    slowPotential: 'Slow pathway potential',
    rbPotential: 'RB potential',
    spKinds: { broad: 'broad, low frequency', discrete: 'discrete, sharp', none: 'absent' },
    potentials: {
      spBroad: 'Near the CS ostium (X): sharp A; the slow pathway (SP) potential is of low frequency and amplitude.',
      spDiscrete: 'Slightly more anterior (Y): the SP potential is more discrete, even if smaller, and the A less well defined. The SP comes before the His.',
      node: 'Further anterior (Z): neither SP nor His potential; the approximate site of the compact AV node.',
      rb: 'Beyond the His: a right bundle branch (RB) potential after the His.'
    },
    present: 'present',
    absent: 'absent',
    height: 'Height',
    heightValue: ['base', 'low', 'mid', 'high', 'apex'],
    risk: {
      label: 'AV block risk (permanent pacing)',
      levels: [
        'About 0.5-1 %: ablation at or posterior (inferior) to the level of the CS ostium. Mapping and ablation start here (Handbook 8.3B).',
        'Slightly anterior and superior to the CS ostium: the typical successful slow pathway site; the risk starts to rise above 0.5-1 %. The book gives no separate number for this level.',
        'Mid height: approaching the compact AV node; the risk rises with every step up. Move up step by step only if the lower level fails.',
        'High: next to the compact AV node and the fast pathway input; the risk is clearly high.',
        'Apex: the highest level; not an ablation site (compact AV node and His).'
      ],
      counsel: 'Discuss the risk with the patient before the procedure: a more aggressive approach raises the chance of success but also the risk of damage to the node. Even a 0.5 % pacing risk is unacceptable to many young patients, while an older patient with severe symptoms may find it a minor issue. The rates are historical estimates from the Handbook (ch. 1.2A and 8.3B); current series and technique may differ.'
    },
    zones: {
      target: 'Suitable site',
      atrial: 'Too atrial',
      ventricular: 'Too ventricular',
      cs: 'CS ostium',
      mid: 'Midseptum',
      fast: 'Fast pathway',
      his: 'His / AV node',
      rb: 'Beyond the His (RB)'
    },
    advice: {
      target: 'Small, fractionated A and a large V (A:V {r}), no His potential. Slow pathway ablation starts here, at the base.',
      atrial: 'Large A (A:V {r}): the tip is on the atrial side, near Todaro or the CS ostium. Advance it toward the tricuspid annulus.',
      ventricular: 'Almost no A (A:V {r}): the tip is past the annulus, on the ventricular side. Pull it back slightly toward the atrium.',
      cs: 'The tip is at the CS ostium: large A, and the catheter may slip into the sinus. Move a little forward, toward the annulus.',
      mid: 'Midseptum: approaching the AV node, the risk of AV block rises. Start at the base; move up step by step only if needed.',
      fast: 'Fast pathway input (above Todaro, on the fossa side): RF here can damage the fast pathway and AV conduction. Avoid.',
      his: 'A His potential is recorded: compact AV node and His region. RF can cause complete AV block. Avoid.',
      rb: 'The tip has been advanced beyond the His: a right bundle branch (RB) potential follows the His. Not an ablation site; pull the tip back.'
    },
    avj: {
      title: 'AV junction ablation',
      legend: [['avj', 'AV junction target'], ['his', 'Best His'], ['rb', 'Beyond the His (RB)']],
      zones: { avjTarget: 'AV junction target', hisBest: 'Best His site', avjOff: 'Off target', rb: 'Beyond the His (RB)' },
      advice: {
        avjTarget: 'A and V of comparable amplitude (A:V {r}) and a His potential that is just visible: the compact AV node. Found by withdrawing about 1 cm from the best His recording, roughly parallel to the annulus.',
        hisBest: 'Best His recording: withdraw about 1 cm from here, roughly parallel to the annulus. The goal is block in the AV node rather than the His-Purkinje system, which then usually gives a junctional escape rhythm around 40/min. If the first site fails, ablation aims nearer the His.',
        avjOff: 'No His, or A and V not comparable (A:V {r}): not the AV junction site. Find the best His recording first, then withdraw about 1 cm.',
        rb: 'The tip is beyond the His (RB potential): not the AV node. Pull the tip back.'
      },
      counsel: 'Used for permanent AF with poorly controlled ventricular rates, to improve quality of life; it creates lifelong pacemaker dependence, so it suits older patients best and is a last resort in the young. Once block occurs a second catheter paces the right ventricle. In AF the His may not be identifiable and the A is smaller, so anatomical landmarks are used. Occasionally the His is ablated from the left side (retrograde aortic approach) (Handbook 8.2A).'
    },
    rf: {
      label: 'RF response',
      deliver: 'RF +5 s',
      stop: 'Stop RF',
      stages: {
        idle: 'No RF yet. Place the tip and deliver energy with RF +5 s; moving the tip resets the counter.',
        junctional: '{s} s: 1:1 junctional rhythm (for example cycle length 500 ms) with antegrade and retrograde conduction preserved: the marker of a successful slow pathway site (Handbook 8.3B).',
        noJunctional: '{s} s: no junctional rhythm. At a successful site it is usually seen within a few seconds; reposition the tip.',
        intermittent: '{s} s: a non-conducted atrial complex during junctional rhythm (A without H or V): RF is too high and the node itself is being injured. Stop at once; if RF goes on the block may become permanent (Handbook 8.3B).',
        permanent: '{s} s: RF went on and the AV block became permanent. RF should have stopped at the first non-conducted A; permanent pacing may be needed.',
        recovered: 'RF stopped at the first non-conducted A: AV conduction recovered. Continue lower, at the level of the CS ostium.',
        vaBlock: '{s} s: junctional beats without a following A (VA block): fast pathway injury. Stop RF at once (Handbook 8.3B).',
        complete: '{s} s: complete AV block. No slow pathway RF where a His potential is seen.',
        avjJunctional: '{s} s: junctional tachycardia within seconds. Keep delivering RF.',
        wenckebach: '{s} s: the junctional rhythm slows, then Wenckebach AV block. Block is not yet complete; keep delivering RF.',
        avjComplete: '{s} s: complete AV block, possibly without an escape rhythm: switch on right ventricular pacing through the second catheter (Handbook 8.2A, Tracing 8.2a-ii).',
        avjRecovered: 'RF stopped before complete block: AV conduction may recover. Even at the right site, complete block may take 10-20 s or more of RF.',
        noBlock: '{s} s: no AV block. If energy here is unsuccessful, aim nearer the His; occasionally the His is ablated from the left (retrograde aortic).',
        notTarget: 'No RF: the tip is beyond the His (RB potential). Pull it back first.'
      },
      note: 'The RF stages are simplified for teaching; the seconds are teaching values.'
    },
    target: 'Go to target',
    views: 'Show on fluoroscopy',
    rao: 'RAO 30 fluoro',
    lao: 'LAO 45 fluoro',
    view3d: '3D view',
    viewHint: 'RAO shows the height of the catheter (between His and CS), LAO whether it sits septal or lateral.',
    func: {
      title: 'Functional maps (Sakamoto 2026)',
      hint: 'Pick a layer; click points (a) to (e) to move the tip there.',
      layers: { zones: 'Zones', pf: 'Peak frequency', vectors: 'Activation vectors', speed: 'Wave speed', landmarks: 'Recording points a-e' },
      scale: ['low', 'high'],
      takeaway: {
        zones: 'The basic view for the ablation decision: green slow pathway target, blue fast pathway input, red His and compact AV node.',
        pf: 'What to look for: peak frequency is highest in the posterior septum around point c, where the successful ablation sites were. Fractionated signals have a lower frequency.',
        vectors: 'What to look for: in sinus rhythm the vectors converge at point c (the slow pathway entrance); above it they rise toward the His, around e they descend (bystander). Diamond: pivot point.',
        speed: 'What to look for: wave speed is highest at the slow pathway entrance (c) and falls with distance from it.',
        landmarks: 'Click points a to e: the tip moves there and the signal, reading and point note change.'
      },
      read: { pf: 'Peak frequency (relative)', speed: 'Wave speed (relative)', vector: 'Vector' },
      vectorKinds: { convergence: 'convergence point', converging: 'converging on the entrance', ascending: 'ascending (toward the His)', descending: 'descending', bystander: 'descending, bystander atrial' },
      pivot: 'Pivot point: seen in sinus rhythm in 60 % of patients, about 10 mm from the successful ablation site; it depends on the depth and course of the RIE.',
      points: {
        a: ['a · His bundle potential', 'Compact AV node and His region.'],
        b: ['b · Reduced His potential', 'The nodal-His transition zone. The RIE is presumed to lie below this level.'],
        c: ['c · Entrance: high peak frequency', 'Vectors converge here and wave speed is highest. Jackman potentials were seen here in every case; the successful ablation site.'],
        d: ['d · Outside the low-voltage bridge', 'The same height but a sharper electrogram; not the RIE entrance.'],
        e: ['e · Bystander atrial activation', 'Sharp atrial potentials and a descending vector. More frequent in cases without a pivot point.']
      },
      note: 'Sakamoto et al. (15 patients, typical slow-fast AVNRT, EnSite X): high peak frequency regions lay in the posterior septum and matched successful slow pathway ablation sites; fractionated electrograms had lower peak frequency. The layers are simplified for teaching and are not patient data.',
      source: 'Sakamoto Y et al. Heart Rhythm O2 2026;7:1398-1399, doi:10.1016/j.hroo.2026.03.030.'
    },
    note: 'Teaching model: signals are constructed from the position, not a patient recording. Not a localization rule on its own; real ablation weighs fluoroscopy, signals and junctional rhythm during RF together. SP potentials as clear as these are extremely unusual and their exact cause is unclear (Handbook 4.4B).',
    source: 'Source: Kardiyopedi AVNRT ablation lecture; Jackman et al. N Engl J Med 1992; Haïssaguerre et al. Circulation 1992; the Koch triangle schematic is redrawn after the Mayo 2009 illustration. AV block rates: Handbook of cardiac electrophysiology, ch. 1.2A and 8.3B; SP and RB potentials ch. 4.4B; AV junction ablation ch. 8.2A.'
  }
});
