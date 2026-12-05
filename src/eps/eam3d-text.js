/*
 * Bilingual (TR / EN) copy for the 3D EAM whole-heart simulation
 * and probabilistic circuit-finding workstation (eam3d-panel.js, eam3d-atlas.js).
 */
export const EAM3D_TEXT = Object.freeze({
  tr: {
    tab: '3B elektroanatomik harita',
    title: '3B Elektroanatomik Haritalama ve Devre Bulucu',
    intro: 'Atriyumlar, ventriküller ve His-Purkinje ileti ağı tek bir 3B modelde: intrakardiyak kateterler (DUO, CS, HRA, His, RV, HD Grid), canlı elektrogramlar, programlı stimülasyon, 3B ablasyon ve olasılıksal devre modelleme.',
    rails: {
      case: 'Vaka',
      map: 'Harita',
      ablate: 'Ablasyon',
      survey: 'Devre Bul'
    },
    status: {
      running: 'ÇALIŞIYOR',
      frozen: 'DONDURULDU',
      pacing: 'PACING AKTİF'
    },
    views: {
      ap: 'AP',
      rao30: 'RAO 30',
      lao30: 'LAO 30',
      pa: 'PA',
      xray: 'X-ray'
    },
    rhythmBox: {
      title: 'RİTİM VE SENARYO',
      scenario: 'Klinik senaryo',
      mapMode: '3B Harita modu',
      importMap: 'Harita İçe Aktar'
    },
    scenarios: {
      avnrt: 'AVNRT (Tipik yavaş-hızlı)',
      sinus: 'Sinüs ritmi (Normal iletim)',
      'flutter-typical': 'Tipik Atriyal Flutter (CTI saat yönü tersi)',
      'atrial-scar-flutter': 'Atriyal Skar Flutter (Sol/Biatriyal)',
      'ra-incisional-flutter': 'İnsizyonel Flutter (RA lateral atriyotomi skarı)',
      'avrt-left': 'Ortodromik AVRT (Sol lateral aksesuar yol)',
      'vt-ischemic': 'İskemik Skar VT (LV inferolateral istmus)',
      'pvc-rvot': 'RVOT Septal VES / PVC (Fokal çıkış)',
      af: 'Atriyal Fibrilasyon (Yüksek yoğunluklu biatriyal rotor/dalga)'
    },
    // Teaching notes under the scenario summary (Handbook 3.5C, 3.5D, 8.68).
    scenarioNotes: {
      // Handbook 8.3A (fast pathway ablation, Tracings 8.3a-i/ii) and 8.3B (slow pathway zone): history only, not simulated.
      avnrt: 'Tarihçe (el kitabı 8.3A): AVNRT\'de ilk hedef kompakt AV düğümdü ve kaçınılmaz olarak AV blok yapıyordu. Sonra hızlı yol ablasyonu kullanıldı: hızlı yol genellikle His elektrogramının anteroseptalinde (doğrusu superior) yer alır. Başarılı hızlı yol ablasyonunda iletim yalnız yavaş yoldan geçer: AH ve dolayısıyla PR uzar (kitaptaki örnekte AH 65 ms\'den 180 ms\'ye), AVNRT oluşamaz; retrograd nodal iletim genellikle hızlı yola bağlı olduğu için o da kaybolur. AV blok oldukça sık bir komplikasyon olduğu için bugün yavaş yol yaklaşımı tercih edilir: CS ağzı ile triküspit anülüs arasında, posteriordan başlayıp His potansiyeli görülen noktalardan kaçınarak (el kitabı 8.3B; bu konsoldaki yavaş yol hattı).',
      'atrial-scar-flutter': 'Siklus notu: el kitabına göre gerçek atipik flutter tipik flutterdan daha kısa sikluslu ve daha az kararlıdır; çoğunda siklus 200 ms\'nin altındadır, AF\'ye geçiş ve AF\'den dönüş sıktır. Buradaki devre PVI sonrası LA skarı çevresinde döner; skarda ileti yavaşladığı için modeldeki siklusu (265 ms) tipik flutterdan uzundur. Bu bir öğretim değeridir.',
      'ra-incisional-flutter': 'Atriyotomi, yama veya baffle skarı çevresinde dönen flutter; özellikle doğuştan kalp hastalığı ameliyatından sonra sıktır ve genellikle istmusa (CTI) bağımlı değildir. Skar elektrogram özelliklerinden tanınır: insizyon boyunca çift potansiyel (iki yandaki duvar ayrı zamanlarda uyarılır; HD Grid\'i skar çizgisinin yanına taşıyın). Tedavi: skardan IVC gibi sabit bir engele uzanan blok hattı (skar-IVC hattı). Yalnız CTI hattı bu devreyi sonlandırmaz. Aynı hastada CTI\'ya bağımlı ikinci bir halka (çift halka) bulunabilir; onu CTI\'dan entrainment ile ayrıca sınayın. HD Grid skar-IVC koridorundayken siklustan 20-30 ms kısa burst: PPI-TCL 30 ms veya altı.'
    },
    mapModes: {
      live: 'Canlı Dalga (Vm yayılımı)',
      lat: 'Aktivasyon Haritası (LAT izokronal)',
      voltage: 'Substrat Voltaj Haritası (Bipolar mV)',
      phase: 'Faz / Rotor Haritası (Hilbert fazı)'
    },
    mappingBox: {
      title: 'HARİTALAMA',
      catheter: 'Haritalama kateteri',
      catheters: {
        pentaray: 'PENTARAY NAV ECO (20 kutup, 2-6-2 mm · CARTO)',
        hdgrid: 'Advisor HD Grid X (16 kutup, 3 mm · EnSite)'
      },
      chamber: 'Haritalanacak boşluk',
      chambers: { ra: 'Sağ atriyum', la: 'Sol atriyum', rv: 'Sağ ventrikül', lv: 'Sol ventrikül' },
      systems: {
        carto: 'CARTO renk düzeni: kırmızı en erken / düşük voltaj, mor en geç / sağlıklı',
        ensite: 'EnSite renk düzeni: beyaz en erken, mor en geç; voltajda <0.5 mV gri (skar), mor sağlıklı'
      },
      start: 'Haritalamayı başlat',
      stop: 'Haritalamayı durdur',
      resume: 'Haritalamaya devam et',
      reset: 'Haritayı sil',
      idle: 'Henüz nokta alınmadı. Harita modları tüm yüzeyde ideal haritayı gösteriyor.',
      how: 'Kateter duvarda gezer; her kabul edilen atımda temas eden bipoller birer nokta verir. Yüzey yalnızca noktaların çevresinde renklenir, alınmamış bölge gri kalır.',
      // Handbook 8.8B: contact point-by-point, basket and non-contact array mapping.
      tech: {
        title: 'Haritalama teknolojileri: kaç atım, temas, sınır (el kitabı 8.8B)',
        cols: ['Yöntem', 'Gereken atım', 'Doku teması', 'Sınır'],
        rows: {
          point: ['Nokta nokta, elektromanyetik konum (X-ışınsız)', 'Çok atım: ritim en az birkaç dakika kararlı kalmalı', 'Gerekir (kateter ucu)', 'Seyrek tek ektopik atım ve kısa koşular yerelleştirilemeyebilir; uzun süre tolere edilemeyen VT haritalanamaz'],
          basket: ['Basket kateter (örnek: 8 kolda 64 elektrot)', 'Tek atım: tüm boşluğun aktivasyonu aynı atımda', 'Gerekir', 'Boşluğun karmaşık biçimi nedeniyle tüm elektrotlarda iyi temas zordur'],
          noncontact: ['Temassız balon dizi', 'Tek atım: endokardiyal potansiyeller boşluk içi alandan matematiksel olarak yeniden oluşturulur', 'Gerekmez', 'Balon kararlı tutulmalı; balon ile endokard arası yaklaşık 3 cm\'yi aşınca elektrogramlar güvenilmez']
        },
        note: 'Tek atım haritası, seyrek ektopik atımda ya da kötü tolere edilen taşikardide odağı veya VT çıkışını kuramsal olarak tek atımdan bulur; nokta nokta haritanın gerektirdiği kararlı, süregen ritmi beklemez. Bu konsoldaki PENTARAY ve HD Grid temaslı çok kutuplu kateterlerdir: her atımda birden çok nokta alınır, ama harita yine kararlı ritimde atım atım birikir.'
      },
      afNote: 'AF\'de siklus kararsız: aktivasyon (LAT) noktaları kabul edilmez, yalnızca voltaj toplanır.',
      done: 'Harita tamamlandı. Aktivasyon ve voltaj modları arasında geçebilir, yeni harita için silebilirsiniz.',
      stats: (s) =>
        `${s.pointsUsed} nokta kullanıldı (${s.pointsTaken} alındı, ${s.pointsTaken - s.pointsUsed} temassız) · LAT ${s.latPoints} · kaplama %${s.coveragePct} · ${s.beats} atım · ${s.seconds} sn` +
        (s.latRange ? ` · LAT ${s.latRange[0]} .. ${s.latRange[1]} ms (ref: KS)` : '') +
        ` · düşük voltaj (<0.5 mV) %${s.lowVoltagePct} · ${s.electrodes} elektrot, ${s.bipoles} bipol, dolgu eşiği ${s.fillMm} mm`
    },
    atriaBox: {
      title: 'ATRİYUMLAR',
      ra: 'Sağ atriyum (RA)',
      la: 'Sol atriyum (LA)',
      hd: 'Yüksek yoğunluklu atriyum',
      cv: 'İletim hızı (mm/ms)',
      restitution: 'Restitüsyon',
      rateAdaptation: 'Hız adaptasyonu',
      afRemodelling: 'AF yeniden şekillenme',
      reset: 'Atriyumları sıfırla'
    },
    ventriclesBox: {
      title: 'VENTRİKÜLLER',
      visible: 'Ventriküller',
      walls: {
        all: 'Tümü',
        endo: 'Endo',
        mid: 'Mid',
        epi: 'Epi',
        'hide-epi': 'Epi gizle'
      },
      hd: 'Yüksek yoğunluklu mesh',
      vtMesh: 'VT-çalışma mesh (skar + kanal)',
      cv: 'İletim hızı (mm/ms)',
      restitution: 'Restitüsyon',
      reset: 'Ventrikülleri sıfırla'
    },
    hisBox: {
      title: 'HİS-PURKİNJE AĞI',
      show: 'İleti sistemini göster',
      participates: 'Ağ ektopi ve aritmiye katılır'
    },
    ablationBox: {
      applied: 'Uygulandı (Blok)',
      lines: {
        'slow-pathway': 'Koch üçgeni yavaş yol ablasyonu (AVNRT)',
        'cti-line': 'Kavotriküspit istmus (CTI) hattı (Tipik Flutter)',
        'la-anterior-roof': 'LA anteriyor tavan (Roof) hattı (Atipik Flutter)',
        'mitral-isthmus': 'Lateral mitral istmus hattı (Perimitral / Sol AP)',
        'posterior-box': 'LA posteriyor duvar kutu izolasyonu (AF)',
        'vt-isthmus-dechannel': 'LV inferolateral skar istmus dechanneling (İskemik VT)',
        'scar-ivc-line': 'Atriyotomi skarı - IVC hattı (İnsizyonel Flutter)',
        'rvot-focus': 'RVOT anteroseptal fokal ablasyon (RVOT PVC)'
      }
    },
    surveyBox: {
      title: 'Vaka haritasından potansiyel devrelere (Find the Circuit)',
      intro: 'Voltaj haritasını içe aktarın, 10–1.000 koşuluk olasılık motoru ile potansiyel reentran devreleri tarayın ve minimal müdahale hatlarını karşılaştırın.',
      preset: 'Voltaj haritası kaynağı',
      presets: {
        'biatrial-scar': 'Biatriyal Post-PVI Skar Haritası (LA + RA)',
        'vt-scar': 'İskemik LV İnferolateral VT Skar Haritası',
        'ra-atriotomy': 'Cerrahi Sonrası RA Lateral Atriyotomi Skar Haritası',
        'custom-import': 'İçe Aktarılan Vaka Voltaj Görüntüsü'
      },
      runs: 'Tarama koşu sayısı',
      runBtn: 'Devre Taramasını Başlat (Survey)',
      showRibbons: '3B Devre Şeritlerini Göster',
      circuitsTitle: 'Saptanan Potansiyel Devreler',
      linesTitle: 'Önerilen Minimal Müdahale Hatları',
      applyLine: 'Hattı Uygula',
      map3d: {
        legendTitle: 'Haritadaki devreler',
        legendHint: 'Renkli halka = olası reentri yolu, ok = dönüş yönü. Bir devreye tıklayın: en iyi görünüm açılır, yolu ve kesen hat yazılır.',
        blocked: 'Bloklu',
        cutBy: 'Kesen hat',
        circuits: {
          'circuit-1-mitral': { short: 'Perimitral', how: 'Sol atriyumda mitral anülüsün çevresinde döner (LAO\'da anülüs karşıdan görülür).' },
          'circuit-2-roof': { short: 'LA tavan', how: 'Sol pulmoner venlerin çevresinde, LA tavanı ve arka duvar üzerinden döner.' },
          'circuit-3-posterior-fig8': { short: 'LA arka duvar, sekiz', how: 'LA arka duvarında, pulmoner venler arasında iki halkalı sekiz şekli.' },
          'circuit-4-anterior-scar': { short: 'LA ön skar', how: 'LA ön duvarındaki düşük voltajlı koridorun çevresinde döner.' },
          'circuit-5-cti': { short: 'CTI / triküspit', how: 'Sağ atriyumda triküspit anülüs çevresinde döner, CTI\'dan geçer (tipik flutter).' },
          'circuit-6-vt-isthmus': { short: 'LV skar istmusu', how: 'LV inferolateral skarın içindeki yavaş iletim kanalından geçip skar kenarından döner (VT).' },
          'circuit-7-ra-incisional': { short: 'RA atriyotomi skarı', how: 'RA lateral duvarındaki atriyotomi skarının çevresinde döner; skarın alt ucu ile IVC arasındaki koridordan geçer. CTI\'ya bağımlı değildir.' }
        },
        landmarks: {
          mv: 'Mitral anülüs',
          tv: 'Triküspit anülüs',
          cs: 'KS ağzı',
          cti: 'CTI',
          roof: 'LA tavanı',
          posterior: 'LA arka duvar',
          scar: 'LV skar',
          lspv: 'LSPV',
          lipv: 'LIPV',
          rspv: 'RSPV',
          ripv: 'RIPV'
        }
      },
      blocked: 'Bloklu',
      conducting: 'İletimde',
      isthmus: 'İstmus',
      circuitNames: {
        'circuit-1-mitral': '1 · Perimitral (Mitral anülüs çevresi)',
        'circuit-2-roof': '2 · LA Tavan bağımlı (PV üstü makroreentri)',
        'circuit-3-posterior-fig8': '3 · LA Posteriyor duvar sekiz-figürü',
        'circuit-4-anterior-scar': '4 · LA Anteriyor düşük voltaj koridoru',
        'circuit-5-cti': '5 · Sağ atriyal CTI / Triküspit halkası',
        'circuit-6-vt-isthmus': '6 · LV İnferolateral diyastolik skar istmusu',
        'circuit-7-ra-incisional': '7 · RA lateral atriyotomi skarı çevresi (skar-IVC koridoru)'
      },
      sustainedSummary: (count, runs, pct) => `${runs} koşuda ${count} sürdürülebilir reentri (%${pct})`
    },
    viewport: {
      myoOpacity: 'Miyokard opaklığı',
      condOpacity: 'İleti/Kateter opaklığı',
      pointReadout: 'Nokta okuması: yüzeye tıklayın; haritalama kateteri oraya taşınır',
      tissues: { normal: 'Normal doku', border: 'Sınır zon', scar: 'Skar', channel: 'İleti kanalı' },
      legendLive: 'Canlı Vm: Beyaz cephe -> Turuncu depolarize -> Kehribar dinlenme',
      legendLat: 'LAT (CARTO): Kırmızı (en erken) -> Sarı -> Yeşil -> Mavi -> Mor (en geç)',
      legendLat_ensite: 'LAT (EnSite): Beyaz (en erken) -> Kırmızı -> Sarı -> Yeşil -> Mavi -> Mor (en geç)',
      legendVoltage_ensite: 'Bipolar Voltaj (EnSite): Gri skar (<0.5 mV) -> Kırmızı -> Sarı -> Yeşil -> Mavi -> Mor (>1.5 mV)',
      legendVoltage: 'Bipolar Voltaj (CARTO): <0.5 mV Kırmızı (skar) · 0.5-1.5 mV Sınır · >1.5 mV Mor (sağlıklı) · Gri yoğun skar',
      legendPhase: 'Faz Haritası: -π .. +π rotor fazı ve faz tekillikleri'
    },
    polygraph: {
      cl: 'CL',
      bpm: 'atım/dk',
      atrial: 'A',
      ventricular: 'V',
      irregular: 'düzensiz',
      record: 'KAYIT',
      canvasLabel: 'Canlı çok kanallı intrakardiyak elektrogram ve yüzey EKG monitörü'
    },
    stim: {
      start: 'BAŞLAT',
      stop: 'DURDUR',
      modes: {
        pace: 'PACE',
        burst: 'BURST',
        s1s2: 'S1-S2'
      },
      bcl: 'S1 / BCL (ms)',
      s2: 'S2 (ms)',
      channel: 'Pacing kanalı',
      // Constant-current output at twice the site's diastolic threshold, 2 ms pulses (Handbook 1.4A).
      output: (o) => `Çıkış ${o.ma.toFixed(1)} mA = 2x eşik (${o.threshold.toFixed(1)} mA${o.diseased ? ', hasta miyokard' : ''}) · ${o.pw.toFixed(1)} ms · ${o.label}`,
      deliver: 'Stim Uygula',
      openRf: 'RF ablasyon paneli ▸',
      backToStim: '◂ Stimülatör',
      verdicts: {
        overdriveEntrained: (ppi, diff) => `Overdrive entrainment: PPI = ${ppi} ms, PPI - TCL = ${diff} ms (${diff <= 30 ? 'devre içi' : 'devreye uzak'}).`,
        overdriveTerminated: () => 'Overdrive burst pacing reentran devreyi kırdı -> Sinüs ritmi sağlandı.',
        underdrivePacing: () => 'Pacing hızı taşikardi döngüsünden yavaş (underdrive); devre yakalanmadı.',
        ahJumpInducedAvnrt: () => 'S2 hızlı yolda blok oldu, yavaş yoldan iletildi (AH sıçraması) -> Tipik AVNRT tetiklendi!',
        effectiveRefractory: () => 'S2 efektif refrakter periyoda (ERP) düştü -> Yakalama yok.',
        extrastimulusCaptured: () => 'Ekstrastimülüs dokuyu yakaladı ve döngüyü sıfırladı.',
        fixedPacing: () => 'Sabit hızda (S1) komuta pacing aktif.'
      }
    },
    // Four-wire placement exercise (eam3d-placement-card.js; Handbook 1.3A-B, Figures 1.3b-i and 1.3b-ii).
    placement: {
      title: 'Dört kateteri yerleştir (floroskopi)',
      intro: 'Standart SVT çalışması dört kateterle yapılır: HRA, His, KS ve RVA. Floroskopide bir kateterin ucunu sürükleyip bırakın (ya da Önceki / Sonraki konum); en yakın konuma oturur. Kateter hem anatomik kuralı hem de sinyal kuralını sağlayınca geçer.',
      access: 'Erişim: kateterler hemen her zaman lokal anestezi altında Seldinger tekniğiyle girilir. Bazı merkezler yalnız femoral venleri kullanır; subklavyen veya juguler yol özellikle KS kanülasyonunda yararlıdır; median bazilik ven ara sıra kullanılır.',
      views: { pa: 'PA', lao30: 'LAO 30' },
      catheters: { hra: 'HRA', his: 'His', cs: 'KS', rv: 'RVA' },
      routes: { femoral: 'femoral ven', superior: 'subklavyen veya juguler ven (SVC yoluyla)' },
      csRoute: 'KS erişim yolu',
      csRouteNote: { superior: 'Üstten (SVC yoluyla) giriş genellikle en kolayıdır.', femoral: 'Femoral yol, yönlendirilebilir kateter kullanılırsa genellikle başarılıdır.' },
      kit: {
        hra: 'Şekilli kuadripolar, 5-5-5 mm',
        his: 'Kıvrık uçlu veya yönlendirilebilir kuadripolar, 2-2-2 mm (distal ve proksimal His)',
        cs: 'Dekapolar, 2-8-2 mm: 1 cm aralıklı beş bipol; arter ponksiyonu olmadan LA ve LV elektrogramı',
        rv: 'Kuadripolar, 5 veya 10 mm'
      },
      rules: {
        hra: { anatomy: 'Uç lateral duvarda, SVC/RA birleşkesine yakın', signal: 'Keskin büyük A, V yok (algılama ve pacing yeterli)' },
        his: { anatomy: 'Triküspit anülüsün üst kısmının üzerinde (anülüsü aşar)', signal: 'A ile V arasında net His elektrogramı' },
        cs: { anatomy: 'PA görüntüde proksimal bipol (KS 9-10) vertebra gövdelerinin lateral kenarının üzerinde: yaklaşık KS ağzına denk gelir, asıl önemlisi tekrarlanabilir bir işarettir (el kitabı tarafı belirtmez; çizimde yaygın laboratuvar görünümü kullanıldı: hastanın sol kenarı, görüntünün sağı)', signal: 'Proksimal bipolde A ve V birlikte (mitral anülüs boyunca LA ve LV)' },
        rv: { anatomy: 'Uç RV apeksine olabildiğince yakın', signal: 'Büyük V, A yok' }
      },
      sites: {
        hra: { svc: 'SVC içinde, atriyumun üstünde', 'svc-ra-junction': 'Lateral duvar, SVC/RA birleşkesi', 'high-septal': 'Yüksek septum', 'low-lateral': 'Alt lateral RA' },
        his: { atrial: 'Atriyum tarafına çekilmiş', 'superior-ta': 'Triküspit anülüsün üst kısmı', ventricular: 'RV içine ilerlemiş', 'inferior-ta': 'Anülüsün alt kısmı (KS ağzına yakın)' },
        cs: { shallow: 'Sığ: proksimal bipol RA içinde', 'os-at-spine': 'Proksimal bipol KS ağzında', deep: 'Derin: proksimal bipol KS içinde, ağzın ötesinde' },
        rv: { inflow: 'RV giriş yolu, anülüse yakın', mid: 'RV orta kısmı', apex: 'RV apeksi', rvot: 'RV çıkış yolu' }
      },
      levels: { big: 'büyük', mid: 'orta', small: 'küçük', none: 'yok' },
      anatomy: 'Anatomi',
      signal: 'Sinyal',
      pass: 'Geçti',
      fail: 'Geçmedi',
      prev: '◂ Önceki konum',
      next: 'Sonraki konum ▸',
      reset: 'Baştan başla',
      spine: 'vertebra kenarı',
      laoNote: 'LAO 30: vertebra sağa kayar; KS vertebra kuralı PA görüntüsünde okunur.',
      summary: (n) => `${n}/4 kateter yerinde`,
      canvasLabel: 'Floroskopi: vertebra kolonu, kalp gölgesi, triküspit anülüs ve dört tanı kateteri'
    }
  },
  en: {
    tab: '3D electroanatomic map',
    title: '3D Electroanatomical Mapping & Circuit Finder',
    intro: 'Atria, ventricles, and the His-Purkinje conduction system in one 3D model: intracardiac catheters (DUO, CS, HRA, His, RV, HD Grid), live electrograms, programmed stimulation, 3D ablation, and probabilistic circuit modeling.',
    rails: {
      case: 'Case',
      map: 'Map',
      ablate: 'Ablate',
      survey: 'Find Circuit'
    },
    status: {
      running: 'RUNNING',
      frozen: 'FROZEN',
      pacing: 'PACING'
    },
    views: {
      ap: 'AP',
      rao30: 'RAO 30',
      lao30: 'LAO 30',
      pa: 'PA',
      xray: 'X-ray'
    },
    rhythmBox: {
      title: 'RHYTHM & SCENARIO',
      scenario: 'Clinical scenario',
      mapMode: '3D Map mode',
      importMap: 'Import map'
    },
    scenarios: {
      avnrt: 'AVNRT (Typical slow-fast)',
      sinus: 'Sinus rhythm (Normal conduction)',
      'flutter-typical': 'Typical Atrial Flutter (CCW CTI)',
      'atrial-scar-flutter': 'Atrial Scar Flutter (Left/Biatrial)',
      'ra-incisional-flutter': 'Incisional Flutter (RA lateral atriotomy scar)',
      'avrt-left': 'Orthodromic AVRT (Left lateral pathway)',
      'vt-ischemic': 'Ischemic Scar VT (LV inferolateral isthmus)',
      'pvc-rvot': 'RVOT Septal PVC (Focal outflow origin)',
      af: 'Atrial Fibrillation (High-density biatrial rotors/wavelets)'
    },
    // Teaching notes under the scenario summary (Handbook 3.5C, 3.5D, 8.68).
    scenarioNotes: {
      // Handbook 8.3A (fast pathway ablation, Tracings 8.3a-i/ii) and 8.3B (slow pathway zone): history only, not simulated.
      avnrt: 'History (Handbook 8.3A): the compact AV node was the original AVNRT target and necessarily produced AV block. Fast pathway ablation followed: the fast pathway is generally anteroseptal (properly, superior) to the His electrogram. A successful fast pathway ablation leaves conduction solely over the slow pathway: the AH and therefore the PR interval lengthen (AH 65 to 180 ms in the Handbook example) and AVNRT is impossible; retrograde nodal conduction is usually fast pathway dependent and is abolished too. AV block was a rather frequent complication, so the slow pathway approach is now preferred: between the CS os and the tricuspid annulus, starting posteriorly and avoiding sites with a visible His potential (Handbook 8.3B; the slow pathway line of this console).',
      'atrial-scar-flutter': 'Cycle length note: per the handbook, truly atypical flutter tends to have a shorter cycle than typical flutter and to be less stable; most have a cycle length under 200 ms, and transitions to and from AF are frequent. The circuit here turns around a post-PVI LA scar; slow conduction in the scar makes its modelled cycle (265 ms) longer than typical flutter. This is a teaching value.',
      'ra-incisional-flutter': 'Flutter turning around the scar of an atriotomy, an atrial patch or a baffle; common after surgery for congenital heart disease and generally not isthmus (CTI) dependent. The scar is recognised from its electrograms: double potentials along the incision, where the two sides fire at different times (move the HD Grid beside the scar line). Treatment: a line of block from the scar to another fixed obstacle such as the IVC (scar-IVC line). A CTI line alone does not end this circuit. A second, CTI-dependent loop can coexist (dual loop); test it separately by entrainment from the CTI. With the HD Grid in the scar-IVC corridor, burst 20-30 ms faster than the cycle: PPI-TCL is 30 ms or less.'
    },
    mapModes: {
      live: 'Live Wavefront (Vm spread)',
      lat: 'Activation Map (Isochronal LAT)',
      voltage: 'Substrate Voltage Map (Bipolar mV)',
      phase: 'Phase / Rotor Map (Hilbert phase)'
    },
    mappingBox: {
      title: 'MAPPING',
      catheter: 'Mapping catheter',
      catheters: {
        pentaray: 'PENTARAY NAV ECO (20 poles, 2-6-2 mm · CARTO)',
        hdgrid: 'Advisor HD Grid X (16 poles, 3 mm · EnSite)'
      },
      chamber: 'Chamber to map',
      chambers: { ra: 'Right atrium', la: 'Left atrium', rv: 'Right ventricle', lv: 'Left ventricle' },
      systems: {
        carto: 'CARTO colours: red earliest / low voltage, purple latest / healthy',
        ensite: 'EnSite colours: white earliest, purple latest; on voltage <0.5 mV is grey (scar), purple healthy'
      },
      start: 'Start mapping',
      stop: 'Stop mapping',
      resume: 'Resume mapping',
      reset: 'Clear map',
      idle: 'No points yet. The map modes show the ideal map over the whole surface.',
      how: 'The catheter roves over the wall; on every accepted beat each bipole in contact gives one point. The surface is coloured only around acquired points, the rest stays grey.',
      // Handbook 8.8B: contact point-by-point, basket and non-contact array mapping.
      tech: {
        title: 'Mapping technologies: beats needed, contact, limit (Handbook 8.8B)',
        cols: ['Method', 'Beats needed', 'Tissue contact', 'Limit'],
        rows: {
          point: ['Point-by-point, electromagnetic location (no X-rays)', 'Many beats: the rhythm must stay stable for a few minutes at least', 'Needed (catheter tip)', 'Sporadic single ectopic beats and short runs may not be localized; VT that is not tolerated for long cannot be mapped'],
          basket: ['Basket catheter (example: 64 electrodes on 8 splines)', 'One beat: the whole chamber is activated on the array in the same beat', 'Needed', 'The complex shape of the chamber makes good contact with every electrode difficult'],
          noncontact: ['Non-contact balloon array', 'One beat: endocardial potentials are reconstructed mathematically from the endocavitary field', 'Not needed', 'The balloon must stay stable; electrograms are unreliable when the balloon is more than about 3 cm from the endocardium']
        },
        note: 'Single-beat mapping can in theory find a focus or a VT exit from one beat in sporadic ectopy or poorly tolerated tachycardia, without the stable, sustained rhythm that point-by-point mapping needs. The PENTARAY and HD Grid of this console are multipolar contact catheters: each beat gives several points, but the map still builds up beat by beat in a stable rhythm.'
      },
      afNote: 'The cycle is unstable in AF: activation (LAT) points are refused, only voltage is collected.',
      done: 'Map complete. Switch between activation and voltage, or clear it to map again.',
      stats: (s) =>
        `${s.pointsUsed} points used (${s.pointsTaken} taken, ${s.pointsTaken - s.pointsUsed} no contact) · LAT ${s.latPoints} · coverage ${s.coveragePct}% · ${s.beats} beats · ${s.seconds} s` +
        (s.latRange ? ` · LAT ${s.latRange[0]} .. ${s.latRange[1]} ms (ref: CS)` : '') +
        ` · low voltage (<0.5 mV) ${s.lowVoltagePct}% · ${s.electrodes} electrodes, ${s.bipoles} bipoles, fill threshold ${s.fillMm} mm`
    },
    atriaBox: {
      title: 'ATRIA',
      ra: 'Right atrium',
      la: 'Left atrium',
      hd: 'High-density atria',
      cv: 'Conduction velocity (mm/ms)',
      restitution: 'Restitution',
      rateAdaptation: 'Rate adaptation',
      afRemodelling: 'AF remodelling',
      reset: 'Reset atria'
    },
    ventriclesBox: {
      title: 'VENTRICLES',
      visible: 'Ventricles',
      walls: {
        all: 'All',
        endo: 'Endo',
        mid: 'Mid',
        epi: 'Epi',
        'hide-epi': 'Hide epi'
      },
      hd: 'High-density mesh',
      vtMesh: 'VT-study mesh (fine, slow)',
      cv: 'Conduction velocity (mm/ms)',
      restitution: 'Restitution',
      reset: 'Reset ventricles'
    },
    hisBox: {
      title: 'HIS-PURKINJE',
      show: 'Show the conduction system',
      participates: 'Network takes part in ectopy and arrhythmia'
    },
    ablationBox: {
      applied: 'Applied (Blocked)',
      lines: {
        'slow-pathway': 'Triangle of Koch slow pathway ablation (AVNRT)',
        'cti-line': 'Cavotricuspid isthmus (CTI) line (Typical Flutter)',
        'la-anterior-roof': 'LA anterior roof line (Atypical Scar Flutter)',
        'mitral-isthmus': 'Lateral mitral isthmus line (Perimitral / Left AP)',
        'posterior-box': 'LA posterior wall box isolation (AF)',
        'vt-isthmus-dechannel': 'LV inferolateral scar isthmus dechanneling (Ischemic VT)',
        'scar-ivc-line': 'Atriotomy scar to IVC line (Incisional Flutter)',
        'rvot-focus': 'RVOT anteroseptal focal ablation (RVOT PVC)'
      }
    },
    surveyBox: {
      title: 'From a case map to potential circuits',
      intro: 'Import a case voltage map, use the probability engine across 10–1,000 runs to survey potential circuits, and compare minimal-intervention ablation lines.',
      preset: 'Voltage map source',
      presets: {
        'biatrial-scar': 'Biatrial Post-PVI Scar Map (LA + RA)',
        'vt-scar': 'Ischemic LV Inferolateral VT Scar Map',
        'ra-atriotomy': 'Post-surgical RA Lateral Atriotomy Scar Map',
        'custom-import': 'Imported Case Voltage Map Screenshot'
      },
      runs: 'Survey runs',
      runBtn: 'Run Circuit Survey',
      showRibbons: 'Show 3D Circuit Ribbons',
      circuitsTitle: 'Surveyed Potential Circuits',
      linesTitle: 'Proposed Minimal Intervention Lines',
      applyLine: 'Apply Line',
      map3d: {
        legendTitle: 'Circuits on the map',
        legendHint: 'Coloured loop = possible reentry path, arrow = direction of rotation. Click a circuit: the best view opens, with its path and the line that cuts it.',
        blocked: 'Blocked',
        cutBy: 'Cut by',
        circuits: {
          'circuit-1-mitral': { short: 'Perimitral', how: 'Turns around the mitral annulus in the left atrium (LAO shows the annulus en face).' },
          'circuit-2-roof': { short: 'LA roof', how: 'Turns around the left pulmonary veins, over the LA roof and down the posterior wall.' },
          'circuit-3-posterior-fig8': { short: 'LA posterior, figure of eight', how: 'Two loops on the LA posterior wall, between the pulmonary veins.' },
          'circuit-4-anterior-scar': { short: 'LA anterior scar', how: 'Turns around a low-voltage corridor on the LA anterior wall.' },
          'circuit-5-cti': { short: 'CTI / tricuspid', how: 'Turns around the tricuspid annulus in the right atrium, through the CTI (typical flutter).' },
          'circuit-6-vt-isthmus': { short: 'LV scar isthmus', how: 'Runs through the slow channel inside the LV inferolateral scar and returns around its border (VT).' },
          'circuit-7-ra-incisional': { short: 'RA atriotomy scar', how: 'Turns around the atriotomy scar on the RA lateral wall, through the corridor between the lower end of the scar and the IVC. Not CTI dependent.' }
        },
        landmarks: {
          mv: 'Mitral annulus',
          tv: 'Tricuspid annulus',
          cs: 'CS os',
          cti: 'CTI',
          roof: 'LA roof',
          posterior: 'LA posterior wall',
          scar: 'LV scar',
          lspv: 'LSPV',
          lipv: 'LIPV',
          rspv: 'RSPV',
          ripv: 'RIPV'
        }
      },
      blocked: 'Blocked',
      conducting: 'Conducting',
      isthmus: 'Isthmus',
      circuitNames: {
        'circuit-1-mitral': '1 · Perimitral (Mitral annulus macroreentry)',
        'circuit-2-roof': '2 · LA Roof-dependent macroreentry',
        'circuit-3-posterior-fig8': '3 · LA Posterior wall figure-of-eight',
        'circuit-4-anterior-scar': '4 · LA Anterior low-voltage corridor',
        'circuit-5-cti': '5 · Right atrial CTI / Tricuspid annulus',
        'circuit-6-vt-isthmus': '6 · LV Inferolateral diastolic scar isthmus',
        'circuit-7-ra-incisional': '7 · Around the RA lateral atriotomy scar (scar-IVC corridor)'
      },
      sustainedSummary: (count, runs, pct) => `${count} sustained circuits across ${runs} runs (${pct}%)`
    },
    viewport: {
      myoOpacity: 'Myocardium opacity',
      condOpacity: 'Conduction/Catheter opacity',
      pointReadout: 'Point readout: click the surface; the mapping catheter moves there',
      tissues: { normal: 'Normal tissue', border: 'Border zone', scar: 'Scar', channel: 'Conducting channel' },
      legendLive: 'Live Vm: White wavefront -> Orange depolarized -> Amber resting',
      legendLat: 'LAT (CARTO): Red (earliest) -> Yellow -> Green -> Blue -> Purple (latest)',
      legendLat_ensite: 'LAT (EnSite): White (earliest) -> Red -> Yellow -> Green -> Blue -> Purple (latest)',
      legendVoltage_ensite: 'Bipolar Voltage (EnSite): Grey scar (<0.5 mV) -> Red -> Yellow -> Green -> Blue -> Purple (>1.5 mV)',
      legendVoltage: 'Bipolar Voltage (CARTO): <0.5 mV Red (scar) · 0.5-1.5 mV Border · >1.5 mV Purple (healthy) · Grey dense scar',
      legendPhase: 'Phase Map: -π .. +π rotor phase & phase singularities'
    },
    polygraph: {
      cl: 'CL',
      bpm: 'bpm',
      atrial: 'A',
      ventricular: 'V',
      irregular: 'irregular',
      record: 'RECORD',
      canvasLabel: 'Live multichannel intracardiac electrogram and surface ECG monitor'
    },
    stim: {
      start: 'START',
      stop: 'STOP',
      modes: {
        pace: 'PACE',
        burst: 'BURST',
        s1s2: 'S1-S2'
      },
      bcl: 'S1 / BCL (ms)',
      s2: 'S2 (ms)',
      channel: 'Pacing channel',
      // Constant-current output at twice the site's diastolic threshold, 2 ms pulses (Handbook 1.4A).
      output: (o) => `Output ${o.ma.toFixed(1)} mA = 2x threshold (${o.threshold.toFixed(1)} mA${o.diseased ? ', diseased myocardium' : ''}) · ${o.pw.toFixed(1)} ms · ${o.label}`,
      deliver: 'Deliver Stim',
      openRf: 'RF ablation panel ▸',
      backToStim: '◂ Stimulator',
      verdicts: {
        overdriveEntrained: (ppi, diff) => `Overdrive entrainment: PPI = ${ppi} ms, PPI - TCL = ${diff} ms (${diff <= 30 ? 'in circuit' : 'out of circuit'}).`,
        overdriveTerminated: () => 'Overdrive burst pacing interrupted the reentrant circuit -> Sinus rhythm restored.',
        underdrivePacing: () => 'Pacing cycle slower than tachycardia cycle (underdrive); circuit not entrained.',
        ahJumpInducedAvnrt: () => 'S2 blocked in fast pathway and conducted via slow pathway (AH jump) -> Typical AVNRT induced!',
        effectiveRefractory: () => 'S2 fell inside the effective refractory period (ERP) -> Non-capture.',
        extrastimulusCaptured: () => 'Extrastimulus captured tissue and reset the cycle.',
        fixedPacing: () => 'Fixed-rate (S1) drive pacing active.'
      }
    },
    // Four-wire placement exercise (eam3d-placement-card.js; Handbook 1.3A-B, Figures 1.3b-i and 1.3b-ii).
    placement: {
      title: 'Place the four wires (fluoroscopy)',
      intro: 'A standard SVT study uses four catheters: HRA, His, CS and RVA. Drag a catheter tip on the fluoroscopy and drop it (or Previous / Next position); it settles at the nearest position. A catheter passes when both its anatomic rule and its signal rule hold.',
      access: 'Access: catheters are almost always inserted with the Seldinger technique under local anaesthesia. Some centres use the femoral veins only; the subclavian or jugular approach is useful, especially for CS cannulation; the median basilic vein is occasionally used.',
      views: { pa: 'PA', lao30: 'LAO 30' },
      catheters: { hra: 'HRA', his: 'His', cs: 'CS', rv: 'RVA' },
      routes: { femoral: 'femoral vein', superior: 'subclavian or jugular vein (via the SVC)' },
      csRoute: 'CS access',
      csRouteNote: { superior: 'Entering from above (via the SVC) is usually easiest.', femoral: 'The femoral approach is usually successful with a steerable catheter.' },
      kit: {
        hra: 'Shaped quadripolar, 5-5-5 mm',
        his: 'Curved-tip or steerable quadripolar, 2-2-2 mm (distal and proximal His)',
        cs: 'Decapolar, 2-8-2 mm: five bipoles 1 cm apart; LA and LV electrograms without arterial puncture',
        rv: 'Quadripolar, 5 or 10 mm'
      },
      rules: {
        hra: { anatomy: 'Tip on the lateral wall, near the SVC/RA junction', signal: 'Sharp large A, no V (satisfactory sensing and pacing)' },
        his: { anatomy: 'Straddling the superior tricuspid annulus', signal: 'A clear His electrogram between A and V' },
        cs: { anatomy: 'In the PA view the proximal bipole (CS 9-10) overlies the lateral border of the vertebral bodies: it approximates the CS os, and more importantly is a reproducible landmark (the handbook does not name the side; the drawing uses the usual lab picture: the patient\'s left border, the image right)', signal: 'A and V together on the proximal bipole (LA and LV along the mitral annulus)' },
        rv: { anatomy: 'Tip as close as possible to the RV apex', signal: 'Large V, no A' }
      },
      sites: {
        hra: { svc: 'In the SVC, above the atrium', 'svc-ra-junction': 'Lateral wall, SVC/RA junction', 'high-septal': 'High septum', 'low-lateral': 'Low lateral RA' },
        his: { atrial: 'Pulled back to the atrial side', 'superior-ta': 'Superior tricuspid annulus', ventricular: 'Advanced into the RV', 'inferior-ta': 'Inferior annulus (near the CS os)' },
        cs: { shallow: 'Shallow: proximal bipole in the RA', 'os-at-spine': 'Proximal bipole at the CS os', deep: 'Deep: proximal bipole inside the CS, beyond the os' },
        rv: { inflow: 'RV inflow, near the annulus', mid: 'Mid RV', apex: 'RV apex', rvot: 'RV outflow tract' }
      },
      levels: { big: 'large', mid: 'medium', small: 'small', none: 'none' },
      anatomy: 'Anatomy',
      signal: 'Signal',
      pass: 'Pass',
      fail: 'Not yet',
      prev: '◂ Previous position',
      next: 'Next position ▸',
      reset: 'Start again',
      spine: 'vertebral border',
      laoNote: 'LAO 30: the spine moves right; the CS vertebral rule is read on the PA view.',
      summary: (n) => `${n}/4 catheters in place`,
      canvasLabel: 'Fluoroscopy: vertebral column, cardiac shadow, tricuspid annulus and the four diagnostic catheters'
    }
  }
});
