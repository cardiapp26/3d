// Texts of the WPW localization tab (wpw-loc-panel.js). Content follows the
// Kardiyopedi WPW lectures (accessory pathway localization, WPW ablation,
// left lateral manifest and concealed pathway videos); the grouping and the
// wording are this tab's own teaching summary. Times of the coronary sinus
// card are teaching values.

export const WPW_LOC_TEXT = {
  tr: {
    tab: 'WPW lokalizasyon',
    heading: 'WPW: delta dalgasından aksesuar yola, ablasyondan önce ve sonra',
    intro: 'Delta dalgası, aksesuar yolun ventriküle girdiği yerden uzaklaşan bir vektördür: o yöne bakan derivasyonda negatif, karşı derivasyonlarda pozitif. Klasik üçlü: kısa PR, delta dalgası, geniş QRS.',
    source: 'Derleme: Kardiyopedi WPW dersleri; lokalizasyon: Arruda algoritması (J Cardiovasc Electrophysiol 1998;9:2-12); yüzey ve ablasyon ölçütleri: Josephson\'s Clinical Cardiac Electrophysiology, 2025, bölüm 8 ve 11; risk: ESC 2019 SVT kılavuzu. Öğretim aracıdır, hasta karar aracı değildir.',
    page: {
      navigation: 'WPW öğrenme bölümleri', loc: 'Lokalizasyon', cs: 'CS ve ablasyon', risk: 'Refrakter dönem',
      mapTitle: 'Aksesuar yol atlası', mapNote: 'LAO benzeri kapak düzlemi, yaklaşık öğretim bölgeleri. Haritada veya listede bölge seçin: ilgili EKG örneği yüklenir. Dalga şekilleri seçenekleri anlatan şemalardır; hasta EKG’si değildir. Numara sırası karar sırası değildir.',
      allLeads: 'Tüm derivasyonları göster', guided: 'Adım adım okumaya dön', read: 'Şimdi okuyun', decisions: 'karar tamamlandı', complete: 'Algoritma tamamlandı; önerilen bölge haritada işaretli.'
    },
    loc: {
      title: 'Yüzey EKG ile lokalizasyon',
      hint: 'Derivasyonlardaki delta dalgasını seçin; algoritma bir sonraki bakılacak derivasyonu söyler.',
      reset: 'Sıfırla',
      unset: 'bakılmadı',
      leads: {
        d1: { name: 'D1', hint: 'İlk bakılacak derivasyon. İlk 20 ms\'deki delta negatif veya izoelektrikse vektör sol serbest duvardan uzaklaşıyor.', options: { negIso: 'Negatif veya izoelektrik', pos: 'Pozitif' } },
        v1: { name: 'V1', hint: 'D1 pozitifse: R > S sol serbest duvar; ilk 20 ms\'de izoelektrik veya negatif delta septal; pozitif delta ama R < S sağ serbest duvar. Sağ serbest duvarda QRS yine ağırlıkla negatiftir (rS, sol dal bloğu benzeri): delta kısa bir başlangıç r\'si olarak pozitif görünür. Josephson bazı sağ serbest duvar yollarında V1 deltasının bifazik ya da negatif olabileceğini yazar; o zaman septal ile karışır, prekordiyal geçiş (V3\'ten sonra) sağ serbest duvarı destekler.', options: { rGtS: 'Pozitif delta, R > S', sGtR: 'Pozitif delta, R < S (rS)', isoNeg: 'İzoelektrik veya negatif' } },
        d2: { name: 'D2', hint: 'Negatif delta subepikardiyal posteroseptal yolu (CS, orta kardiyak ven) düşündürür; istisnaları vardır.', options: { pos: 'Pozitif', iso: 'İzoelektrik veya bifazik', neg: 'Negatif' } },
        avf: { name: 'aVF', hint: 'İnferior derivasyon (+90°). Algoritmada anülüs üzerindeki ön-arka yerleşim için vekil olarak kullanılır; tek başına kesin konum vermez.', options: { pos: 'Pozitif', iso: 'İzoelektrik (artı eksi)', neg: 'Negatif' } },
        d3: { name: 'D3', hint: 'aVF pozitif septal yolda anteroseptal ile midseptali ayırır.', options: { rGtS: 'R > S', rLtS: 'R ≤ S' } }
      },
      means: {
        leftFreeWall: 'D1 negatif veya izoelektrik: sol serbest duvar.',
        notLeftByI: 'D1 pozitif: V1\'e bakın.',
        leftFreeWallV1: 'V1\'de R > S: sol serbest duvar.',
        leftAnterior: 'aVF pozitif: sol lateral veya anterolateral.',
        leftPosterior: 'aVF negatif veya izoelektrik: sol posterior veya posterolateral.',
        septalCandidate: 'V1 izoelektrik veya negatif: septal aday; D2\'ye bakın.',
        rightCandidate: 'V1 pozitif ama R < S: sağ serbest duvar adayı; D2\'ye bakın.',
        epicardial: 'D2 negatif: subepikardiyal posteroseptal (CS veya orta kardiyak ven).',
        notEpicardial: 'D2 negatif değil: aVF\'ye bakın.',
        posteroseptalTricuspid: 'aVF negatif: posteroseptal, triküspit anülüs tarafı.',
        posteroseptalMitral: 'aVF izoelektrik: posteroseptal, triküspit ya da mitral anülüs olabilir; çoğu kez mitral taraf.',
        superiorSeptum: 'aVF pozitif: anteroseptal veya midseptal; D3\'e bakın.',
        anteroseptal: 'D3\'te R > S: anteroseptal veya sağ anterior paraseptal (His komşuluğu).',
        midseptal: 'D3\'te R ≤ S: midseptal.',
        rightAnterior: 'aVF pozitif: sağ anterior veya anterolateral.',
        rightNotAnterior: 'aVF izoelektrik veya negatif: D2 belirler.',
        rightLateral: 'D2 pozitif: sağ lateral.',
        rightPosterior: 'D2 izoelektrik veya bifazik: sağ posterior veya posterolateral.'
      },
      next: 'Sıradaki derivasyon:',
      stalled: 'Bu bulgu birleşimi derste sınıflandırılmıyor; aynı derivasyonları yeniden değerlendirin.',
      result: 'Aksesuar yol yeri',
      sites: {
        leftLateral: { name: 'Sol lateral veya anterolateral', note: 'D1 (ya da V1 R > S) sol serbest duvar, aVF pozitif. D1 ve aVL\'de negatif delta beklenir.' },
        leftPosterior: { name: 'Sol posterior veya posterolateral', note: 'Sol serbest duvar, aVF negatif veya izoelektrik. D1 çoğu kez izoelektrik, aVL izoelektrik veya hafif pozitif.' },
        posteroseptalEpi: { name: 'Posteroseptal, subepikardiyal (CS / orta kardiyak ven)', note: 'D1 pozitif, V1 sağ serbest duvar ya da septal biçimde, D2 negatif. Ablasyon CS içinden gerekebilir.' },
        posteroseptalTricuspid: { name: 'Posteroseptal, triküspit anülüs', note: 'V1 izoelektrik veya negatif, D2 negatif değil, aVF negatif.' },
        posteroseptalMitral: { name: 'Posteroseptal, mitral anülüs', note: 'V1 izoelektrik veya negatif, D2 negatif değil, aVF izoelektrik. Arruda bu bulguda triküspit tarafı da açık bırakır.' },
        midseptal: { name: 'Midseptal', note: 'Septal, aVF pozitif, D3\'te R ≤ S.' },
        anteroseptal: { name: 'Anteroseptal', note: 'Septal, aVF pozitif, D3\'te R > S. D1, D2 ve aVF\'de pozitif delta; His komşuluğu.' },
        rightAnterior: { name: 'Sağ anterior veya anterolateral', note: 'V1 pozitif delta ama R < S, aVF pozitif.' },
        rightLateral: { name: 'Sağ lateral', note: 'V1 pozitif delta ama R < S, aVF pozitif değil, D2 pozitif.' },
        rightPosterior: { name: 'Sağ posterior veya posterolateral', note: 'V1 pozitif delta ama R < S, aVF pozitif değil, D2 izoelektrik veya bifazik.' }
      }
    },
    easy: {
      title: 'EASY-WPW ile karşılaştır',
      intro: 'El Hamriti ve ark. 2023: 7 anüler bölge. V1\'de QRS polaritesi, sağ yollarda prekordiyal geçiş, sonra D2, D3, aVR ve aVL arasında en pozitif delta (ilk 20–40 ms). Tek yollu 211 hastada doğruluk Arruda\'dan yüksekti (%94 ve %75).',
      inputs: {
        v1: { name: 'V1 QRS polaritesi', options: { pos: 'Pozitif: sol yol', negIso: 'Negatif veya izoelektrik: sağ yol' } },
        transition: { name: 'Prekordiyal QRS geçişi', options: { early: 'V3 veya öncesi', late: 'V3\'ten sonra' } },
        lead: { name: 'En pozitif delta', options: { ii: 'D2', iii: 'D3', avr: 'aVR', avl: 'aVL' } }
      },
      result: 'EASY-WPW sonucu', next: 'Sıradaki:', reset: 'Sıfırla',
      agree: 'Arruda ile aynı bölge.', differ: 'Arruda farklı bölge veriyor:', noArruda: 'Arruda sonucu için yukarıdaki derivasyonları tamamlayın.',
      mapNote: 'EASY-WPW\'nin 7 bölgesi bu atlasın en yakın bölgelerine eşlenir (triküspit posterolateral sağ posterior, triküspit anterolateral sağ anterior olarak gösterilir).',
      source: 'El Hamriti M ve ark. EASY-WPW. Europace 2023;25:600-609. doi:10.1093/europace/euac216'
    },
    cs: {
      title: 'CS aktivasyonu ve ablasyon (sinüs ritmi)',
      hint: 'Septum önce uyarılırsa proksimal erken olur; sol lateral yol varsa en erken ventrikül distalde görülür.',
      phases: { normal: 'Aksesuar yol yok', before: 'Seçili yol, ablasyondan önce', after: 'Ablasyondan sonra' },
      normalTitle: 'Normal iletim (aksesuar yol yok)',
      channels: { cs910: 'CS 9-10 (proksimal)', cs78: 'CS 7-8', cs56: 'CS 5-6', cs34: 'CS 3-4', cs12: 'CS 1-2 (distal)' },
      earliest: 'En erken ventrikül',
      order: { proximal: 'proksimalden distale', distal: 'distalden proksimale', middle: 'ortadan iki yöne' },
      mapNote: 'Bölge seçin; yanındaki CS grafiği birlikte güncellenir. Zamanlar şematik eğitim değerleridir, ölçülmüş kayıt değildir.',
      profiles: {
        normal: 'Yol yokken veya başarılı ablasyondan sonra proksimalden distale örnek aktivasyon gösterilir.',
        lateral: 'Sol lateral örnekte CS 1-2 erken, yayılım distalden proksimale. Zamanlar şematiktir.',
        posterior: 'Sol posterior örnekte orta CS erken ve yayılım iki yönlü çizilmiştir. Erken çift kateter konumuna ve yol girişine göre değişir.',
        proximal: 'Bu bölge için proksimal erken örnek gösterilir. CS tek başına septal ve sağ serbest duvar bölgelerini ayıramaz; His ve triküspit anülüs kayıtları gerekir.'
      },
      note: 'Distalde A ile V iç içe: atriyal elektrogramın hemen arkasından gelen erken V, yolun sol lateralde olduğunu gösterir.'
    },
    abl: {
      chips: { delta: 'Delta dalgası', pr: 'PR', hv: 'HV', ablLead: 'ABL d yerel V, deltaya göre', lbbb: 'Sol dal bloğu görünümü', csFirst: 'CS\'te en erken V' },
      channels: { d1: 'D1', avl: 'aVL', his: 'His (HBE)', abl: 'ABL d' },
      monitor: 'Şematik EP kaydı (eğitim zamanlamaları, ölçülmüş kayıt değil). Kesik çizgi: delta veya QRS başlangıcı. Etiketler: P, δ delta, QRS, T; intrakardiyak A atriyum, H His, V ventrikül.',
      hvShort: 'kısa (<35 ms); delta His ile birlikte başlar', hvNormal: 'normal (35–55 ms)', earlier: 'önce', fused: 'A ve V iç içe', notApplicable: 'yol yok',
      present: 'var', absent: 'yok', shortPr: 'kısa', normalPr: 'normal',
      hidden: 'gizli (preeksitasyon maskeliyor)', shown: 'belirgin',
      steps: {
        left: [
          'Hedef: mitral anülüste en erken yerel V, deltadan önce (çizimde 25 ms); kısa yerel AV ve yol potansiyeli güçlü hedef bulgularıdır.',
          'Erişim: retrograd aortik yolla sol ventrikülden ya da transseptal yolla sol atriyumdan. Retrograd yolda koroner arter, aort kapağı ve mitral altı yapı hasarı, transseptal yolda perforasyon ve tamponad riski vardır; heparin, sol kalpte LA ve LV elektrogramları görüldükten sonra verilir (el kitabı 8.5B).',
          'RF verildikten birkaç saniye içinde delta kaybolur; sol lateral yolda D1 ve aVL\'deki negatif delta gider, sol posteriorda inferior derivasyonlardaki negatif ya da izoelektrik delta.',
          'CS sırası normale döner: önce proksimal, sonra distal; HV normal aralığa (35–55 ms) çıkar.'
        ],
        posteroseptal: [
          'Hedef: CS ağzı çevresi ve triküspit ya da mitral anülüsün posteroseptal kısmı; deltadan önce gelen yerel V.',
          'D2\'de negatif delta varsa yol subepikardiyal olabilir: hedef CS içi veya orta kardiyak ven; koroner artere yakınlık nedeniyle koroner anjiyografi düşünülür.',
          'Başarıda delta kaybolur: triküspit tarafında inferior derivasyonlardaki negatif delta, mitral tarafında izoelektrik aVF deltası.',
          'His kaydında HV normale döner (35–55 ms); CS proksimalden başlar.'
        ],
        superiorSeptal: [
          'Hedef: His komşuluğunda deltadan önce gelen yerel V; His kateteri de aynı erken V\'yi görür, iki kayıt yan yana.',
          'Karar (tanısal çalışma bitti, yol septalde): RF mi, kriyo mu, yoksa durmak mı? Kompakt AV düğüm ve His yakın; triküspit anulusun septal kesimindeki yollarda AV düğüm hasarı riski %2-3 (el kitabı 1.2A, tarihsel tahmin). Yanıtı işlem öncesi onamda konuşulan risk verir: hasta kabul ettiyse enerji kontrollü verilir ya da kriyo seçilir (orta soğutmanın etkisi geri dönüşlüdür, el kitabı 8.8A); kabul etmediyse düşük riskli bölgedeki bir yol denenir ama AV düğüme yakın olan bırakılır. Onamın genel kısmı: SVT çalışmalarının %10\'una kadarında AF; ölüm, MI ya da inme toplamda %0,5\'e kadar.',
          'Başarıda D2 ve aVF\'deki pozitif delta kaybolur, QRS daralır.',
          'HV normale döner (35–55 ms); AV iletim ablasyon sırasında ve sonrasında izlenir.'
        ],
        right: [
          'Hedef: triküspit anülüste deltadan önce gelen yerel V; Josephson triküspit anülüs yolları için en az 25 ms önerir (çizimde 25 ms). Kısa yerel AV ve yol potansiyeli de hedefi destekler.',
          'Erişim femoral venden; anülüs atriyal yüzden haritalanır. Sağ serbest duvarda temas için uzun ya da yönlendirilebilir kılıf ya da superior vena kava yolu yardımcı olur (el kitabı 8.5B).',
          'Başarıda V1\'deki derin S ve delta kaybolur, dar QRS döner.',
          'CS proksimalden başlar: CS sağ serbest duvar yollarını ayırmaz, anülüs haritası gerekir.'
        ]
      },
      masked: 'Ders hastası (sol lateral yol): hastada baştan sol dal bloğu vardı; sol lateral yol sol ventrikülü erken uyardığı için görünmüyordu. Yol ablasyonla kapanınca ortaya çıktı: komplikasyon değil, maskenin düşmesi.'
    },
    risk: {
      title: 'Antegrad refrakter periyot',
      label: 'Aksesuar yolun antegrad efektif refrakter periyodu',
      short: '250 ms ve altı: yüksek risk özelliği. Yol kısa aralıkla yeniden uyarılabilir; AF sırasında hızlı ventrikül yanıtı olasıdır. Asemptomatik hastada ablasyon lehine bir ölçüttür; semptomatik WPW ise ERP\'den bağımsız ablasyon endikasyonudur.',
      long: '250 ms üstü tek başına düşük risk demek değildir: SPERRI, birden fazla yol ve uyarılabilen AVRT de bakılır; değerlendirme izoproterenol ile yapılır.',
      note: 'ESC 2019 SVT kılavuzunda yüksek risk ölçütleri: AF\'de en kısa preeksite RR (SPERRI) ≤250 ms, yolun ERP\'si ≤250 ms, birden fazla yol ve uyarılabilen yol aracılı taşikardi. Refrakter süre iletim hızı değildir. Derste hastanın yolunun ERP\'si 210 ms idi ve ablasyon yapıldı.'
    },
    basics: {
      title: 'Temelleri gözden geçirme: Kent demetinin kökeni ve V1 morfolojisi (Tip A · B · C)',
      intro: 'Dört temel ventriküler aktivasyon şeması V1 derivasyonundaki delta dalgasını ve QRS biçimini açıklar. Bir şema seçerek uyarım vektörünü inceleyin veya ilgili Arruda örneğini yükleyin.',
      bullets: [
        'WPW Tip C\'de Kent demeti interventriküler septumda yerleşir.',
        'Mitral anülüsün saat 10–12–2 bölgesi (aortomitral fibröz süreklilik) sert fibröz dokudan oluşur; bu aralıkta Kent demeti bulunmaz.',
        'Septal Kent demeti septumun sağ ventrikül tarafındadır ve uyarım septum boyunca sağdan sola doğru iletilir.',
        'Uyarım başlangıçtan itibaren V1 elektrodundan uzaklaştığı için V1\'de negatif delta dalgası = QS paterni görülür.'
      ],
      clockTitle: 'Mitral saat 10–12–2 fibröz perdesi',
      clockCaption: '10–12–2: sert fibröz doku (Kent yok)',
      clockSeptal: 'Sağ septum: sağdan sola vektör',
      clockNote: 'Mitral anülüsün ön-üst 10–12–2 kadranı aort kapakla fibröz süreklilik gösterir. Klasik kas yapılı Kent demetleri bu bölgede oluşamaz; üst-orta septal yollar sağ ventrikül septal yüzünden kaynaklanır, posteroseptal yollar ise fibröz gövdenin altındaki kruks ve CS komşuluğunda yer alır.',
      loadExample: 'Bu tipin Arruda EKG örneğini yükle',
      clearExample: 'Normal iletim (Arruda seçimini sıfırla)',
      matchedPrefix: 'Seçili Arruda bölgesi bu sınıfa girer:',
      source: 'Temel şema: Riku Arai, Kent demeti kökeni dersi (Japon EKG sınıflamasında Tip A sol, Tip B sağ serbest duvar, Tip C septal V1 QS; ablasyon öncesi kesin segment için Arruda ve EASY-WPW adımları kullanılır).',
      // Handbook 8.5A (Figure 8.5a, left AV groove) and 8.5B (catheter technique, access risks, heparin).
      groove: {
        title: 'Sol AV oluk kesiti: yol nerede seyreder? (el kitabı 8.5A)',
        intro: 'Yolların anatomisi değişkendir. Çoğu, AV kapak anülüsünü endokarda yakın geçen ince miyokard demetleridir; bazıları AV oluktaki damarlarla, özellikle CS ağzı çevresindeki venöz yapılarla yakın ilişkilidir; epikardiyal doku bantları ara sıra görülür. Hastaların en az %10\'unda birden çok yol vardır. Kesitte bir yol tipi seçin.',
        svgTitle: 'Sol AV oluk kesiti: LA ve LV miyokardı, mitral kapak, yağ yastığı, koroner sinüs ve sirkumfleks arter',
        labels: { la: 'LA miyokardı', lv: 'LV miyokardı', mv: 'Mitral kapak', fat: 'Yağ yastığı', cs: 'CS', cx: 'Sirkumfleks', cavity: 'Boşluk', epi: 'Epikard' },
        variants: {
          endo: { name: 'Endokardiyal demet', note: 'En sık tip: anülüsü endokarda yakın geçen ince miyokard demeti. Anülüs boyunca aktivasyon haritasıyla tam yeri bulunur ve endokardiyal yüzden ablasyon edilir: transseptal yolla mitral anülüsün üstünden (atriyal yüz), retrograd aortik yolla altından (ventrikül yüzü).' },
          venous: { name: 'AV oluk venleriyle ilişkili', note: 'Yol AV oluktaki damarlarla, özellikle CS ağzı çevresindeki venöz yapılarla iç içedir. Anülüste deltadan önce gelen belirgin bir nokta bulunamayabilir: CS ve dallarından kayıt alınır, ablasyon ven içinden gerekebilir ve komşu koroner arter dikkat ister (subepikardiyal posteroseptal yol, D2\'de negatif delta).' },
          epi: { name: 'Epikardiyal bant', note: 'Ara sıra görülen epikardiyal doku bandı: kesitte yağ yastığı ve sirkumfleks arter bu bant ile endokard arasında kalır. Endokardiyal lezyon banda ulaşmayabilir ve en erken sinyal anülüste zayıf kalabilir.' }
        },
        accessTitle: 'Sol tarafa erişim, riskler ve heparin (el kitabı 8.5B)',
        access: [
          'Retrograd yol: femoral arterden aort kapağını geçerek sol ventriküle; mitral anülüs alttan ya da kapaktan geçerek üstten haritalanır. Risk: proksimal koroner arterler, aort kapağı ve mitral altı yapılar (subvalvüler aparat).',
          'Transseptal yol: transseptal ponksiyonla (varsa PFO\'dan) sol atriyuma ilerletilen kılıf; mitral anülüsün çoğu üstten kolayca gezilir, bazı yerlerde stabilite zordur ve önceden şekillendirilmiş kılıflar yardımcı olur. Risk: kardiyak perforasyon ve tamponad.',
          'İki yolda da hasta, sol kalbe erişildikten ve kateterin boşluk içinde olduğu LA ve LV elektrogramlarıyla doğrulandıktan sonra heparinize edilir. Riskler eğitim, dikkatli teknik ve yanlış kateter konumunun hemen fark edilmesiyle azalır.',
          'Sağ ve septal yollar: triküspit anülüs femoral venden, hemen her zaman kapağın atriyal yüzünden haritalanır (ventrikül yüzünden erişim çok zordur). Sağ serbest duvarda kateter kararsızdır; superior vena kava yolu ya da önceden şekillendirilmiş kılıflar stabiliteyi artırır.'
        ],
        source: 'Kaynak: el kitabı 8.5A (yol anatomisi ve sol AV oluk şekli) ve 8.5B (kateter tekniği). Her yol tipinin ablasyon sonucu, el kitabının anatomisinden çıkarılmış öğretim özetidir; kesit şematiktir.'
      },
      svg: {
        sa: 'SA', av: 'AV', v1: 'V1', rv: 'RV', lv: 'LV', ivs: 'Septum', kent: 'Kent',
        noKent: '10–12–2 fibröz', tv: 'Triküspit', mv: 'Mitral', rToL: 'Sağ → Sol'
      },
      types: {
        normal: {
          name: 'Normal',
          origin: 'Kent yok',
          v1: 'V1: dar rS',
          summary: 'AV düğüm ve His-Purkinje iletimi: septum soldan sağa uyarılır (V1\'e doğru küçük r), ardından kalın sol ventrikül serbest duvarı V1\'den uzağa derin S oluşturur.'
        },
        typeA: {
          name: 'Tip A',
          origin: 'Sol (mitral kas halkası)',
          v1: 'V1: pozitif δ, R > S',
          summary: 'Kent demeti saat 10–12–2 fibröz alanının dışındaki sol serbest duvara girer; preeksitasyon arkadan öne ve sağa, V1\'e doğru yayılır ve baskın R dalgası üretir.'
        },
        typeB: {
          name: 'Tip B',
          origin: 'Sağ serbest duvar',
          v1: 'V1: rS (R < S)',
          summary: 'Kent demeti sağ ventrikül serbest duvarına tutunur; sağ duvar erken uyarılırken ana sol ventrikül kitlesi V1\'den uzağa aktive olur ve kısa başlangıç r sonrası derin S (rS) izlenir.'
        },
        typeC: {
          name: 'Tip C',
          origin: 'Sağ septum',
          v1: 'V1: negatif δ = QS',
          summary: 'Mitral 10–12–2 fibröz olduğu için septal Kent demeti sağ ventrikül tarafındadır; uyarım septumu sağdan sola geçerek V1\'den uzaklaşır, normal r dalgası silinir ve QS oluşur.'
        }
      }
    }
  },
  en: {
    tab: 'WPW localization',
    heading: 'WPW: from the delta wave to the pathway, before and after ablation',
    intro: 'The delta wave is a vector moving away from where the accessory pathway enters the ventricle: negative in the lead looking at that site, positive in the leads opposite. The classic triad: short PR, delta wave, wide QRS.',
    source: 'Compiled from the Kardiyopedi WPW lectures; localization: the Arruda algorithm (J Cardiovasc Electrophysiol 1998;9:2-12); surface and ablation criteria: Josephson\'s Clinical Cardiac Electrophysiology, 2025, chapters 8 and 11; risk: ESC 2019 SVT guideline. A teaching tool, not a patient decision aid.',
    page: {
      navigation: 'WPW learning sections', loc: 'Localization', cs: 'CS and ablation', risk: 'Refractory period',
      mapTitle: 'Accessory pathway atlas', mapNote: 'LAO-like valve plane, approximate teaching regions. Select a region on the map or list to load its ECG example. Waveforms illustrate the options, not patient ECGs. Numbers are not decision order.',
      allLeads: 'Show all leads', guided: 'Back to guided reading', read: 'Read now', decisions: 'decisions completed', complete: 'Algorithm complete; suggested region highlighted on the map.'
    },
    loc: {
      title: 'Localization on the surface ECG',
      hint: 'Pick the delta wave in each lead; the algorithm names the next lead to read.',
      reset: 'Reset',
      unset: 'not read',
      leads: {
        d1: { name: 'Lead I', hint: 'Read first. A negative or isoelectric delta in the first 20 ms points away from the left free wall.', options: { negIso: 'Negative or isoelectric', pos: 'Positive' } },
        v1: { name: 'V1', hint: 'With a positive lead I: R > S left free wall; an isoelectric or negative delta in the first 20 ms septal; a positive delta with R < S right free wall. Over a right free wall pathway the QRS is still mostly negative (rS, LBBB-like): the delta shows as a short initial r. Josephson notes the V1 delta can be biphasic or negative with some right free wall pathways; it then overlaps the septal pattern, and a precordial transition after V3 favours the free wall.', options: { rGtS: 'Positive delta, R > S', sGtR: 'Positive delta, R < S (rS)', isoNeg: 'Isoelectric or negative' } },
        d2: { name: 'Lead II', hint: 'A negative delta suggests a subepicardial posteroseptal pathway (CS, middle cardiac vein); there are exceptions.', options: { pos: 'Positive', iso: 'Isoelectric or biphasic', neg: 'Negative' } },
        avf: { name: 'aVF', hint: 'Inferior lead (+90°). The algorithm uses it as a proxy for anterior versus posterior position on the annulus; alone it does not fix the site.', options: { pos: 'Positive', iso: 'Isoelectric (plus minus)', neg: 'Negative' } },
        d3: { name: 'Lead III', hint: 'Separates anteroseptal from midseptal when aVF is positive.', options: { rGtS: 'R > S', rLtS: 'R ≤ S' } }
      },
      means: {
        leftFreeWall: 'Lead I negative or isoelectric: left free wall.',
        notLeftByI: 'Lead I positive: read V1.',
        leftFreeWallV1: 'R > S in V1: left free wall.',
        leftAnterior: 'aVF positive: left lateral or anterolateral.',
        leftPosterior: 'aVF negative or isoelectric: left posterior or posterolateral.',
        septalCandidate: 'V1 isoelectric or negative: septal candidate; read lead II.',
        rightCandidate: 'V1 positive with R < S: right free wall candidate; read lead II.',
        epicardial: 'Lead II negative: subepicardial posteroseptal (CS or middle cardiac vein).',
        notEpicardial: 'Lead II not negative: read aVF.',
        posteroseptalTricuspid: 'aVF negative: posteroseptal, tricuspid annulus side.',
        posteroseptalMitral: 'aVF isoelectric: posteroseptal, tricuspid or mitral annulus; often the mitral side.',
        superiorSeptum: 'aVF positive: anteroseptal or midseptal; read lead III.',
        anteroseptal: 'R > S in lead III: anteroseptal or right anterior paraseptal (next to the His).',
        midseptal: 'R ≤ S in lead III: midseptal.',
        rightAnterior: 'aVF positive: right anterior or anterolateral.',
        rightNotAnterior: 'aVF isoelectric or negative: lead II decides.',
        rightLateral: 'Lead II positive: right lateral.',
        rightPosterior: 'Lead II isoelectric or biphasic: right posterior or posterolateral.'
      },
      next: 'Next lead to read:',
      stalled: 'This combination is not classified in the lecture; read the same leads again.',
      result: 'Pathway site',
      sites: {
        leftLateral: { name: 'Left lateral or anterolateral', note: 'Lead I (or V1 R > S) left free wall, aVF positive. A negative delta in I and aVL is expected.' },
        leftPosterior: { name: 'Left posterior or posterolateral', note: 'Left free wall, aVF negative or isoelectric. Lead I often isoelectric, aVL isoelectric or slightly positive.' },
        posteroseptalEpi: { name: 'Posteroseptal, subepicardial (CS / middle cardiac vein)', note: 'Lead I positive, V1 septal or right free wall pattern, lead II negative. Ablation may need the CS.' },
        posteroseptalTricuspid: { name: 'Posteroseptal, tricuspid annulus', note: 'V1 isoelectric or negative, lead II not negative, aVF negative.' },
        posteroseptalMitral: { name: 'Posteroseptal, mitral annulus', note: 'V1 isoelectric or negative, lead II not negative, aVF isoelectric. Arruda leaves the tricuspid side open for this finding.' },
        midseptal: { name: 'Midseptal', note: 'Septal, aVF positive, R ≤ S in lead III.' },
        anteroseptal: { name: 'Anteroseptal', note: 'Septal, aVF positive, R > S in lead III. Positive delta in I, II and aVF; next to the His.' },
        rightAnterior: { name: 'Right anterior or anterolateral', note: 'V1 positive delta with R < S, aVF positive.' },
        rightLateral: { name: 'Right lateral', note: 'V1 positive delta with R < S, aVF not positive, lead II positive.' },
        rightPosterior: { name: 'Right posterior or posterolateral', note: 'V1 positive delta with R < S, aVF not positive, lead II isoelectric or biphasic.' }
      }
    },
    easy: {
      title: 'Compare with EASY-WPW',
      intro: 'El Hamriti et al. 2023: seven annular sites. QRS polarity in V1, the precordial transition for right-sided pathways, then the most positive delta wave (first 20–40 ms) among II, III, aVR and aVL. In 211 patients with a single pathway it was more accurate than Arruda (94% versus 75%).',
      inputs: {
        v1: { name: 'V1 QRS polarity', options: { pos: 'Positive: left-sided', negIso: 'Negative or isoelectric: right-sided' } },
        transition: { name: 'Precordial QRS transition', options: { early: 'At or before V3', late: 'After V3' } },
        lead: { name: 'Most positive delta', options: { ii: 'II', iii: 'III', avr: 'aVR', avl: 'aVL' } }
      },
      result: 'EASY-WPW result', next: 'Next:', reset: 'Reset',
      agree: 'Same site as Arruda.', differ: 'Arruda gives another site:', noArruda: 'Complete the leads above for the Arruda result.',
      mapNote: 'The seven EASY-WPW sites map onto the nearest sites of this atlas (tricuspid posterolateral shows as right posterior, tricuspid anterolateral as right anterior).',
      source: 'El Hamriti M et al. EASY-WPW. Europace 2023;25:600-609. doi:10.1093/europace/euac216'
    },
    cs: {
      title: 'CS activation and ablation (sinus rhythm)',
      hint: 'If the septum is activated first the proximal channel is early; with a left lateral pathway the earliest ventricle is distal.',
      phases: { normal: 'No accessory pathway', before: 'Selected pathway, before ablation', after: 'After ablation' },
      normalTitle: 'Normal conduction (no accessory pathway)',
      channels: { cs910: 'CS 9-10 (proximal)', cs78: 'CS 7-8', cs56: 'CS 5-6', cs34: 'CS 3-4', cs12: 'CS 1-2 (distal)' },
      earliest: 'Earliest ventricle',
      order: { proximal: 'proximal to distal', distal: 'distal to proximal', middle: 'middle to both ends' },
      mapNote: 'Select a region to update the adjacent CS tracing. Timings are schematic teaching values, not measured recordings.',
      profiles: {
        normal: 'Without a pathway or after successful ablation, an illustrative proximal-to-distal sequence is shown.',
        lateral: 'In this left lateral example CS 1-2 is early, spreading distal to proximal. Timings are schematic.',
        posterior: 'This left posterior example illustrates early middle CS with spread in both directions. The earliest pair depends on catheter position and pathway insertion.',
        proximal: 'An illustrative proximal-first sequence is shown for this region. CS alone cannot distinguish septal and right free wall regions; His and tricuspid annular recordings are needed.'
      },
      note: 'A and V run together distally: an early V right behind the atrial electrogram places the pathway on the left lateral wall.'
    },
    abl: {
      chips: { delta: 'Delta wave', pr: 'PR', hv: 'HV', ablLead: 'ABL d local V versus delta', lbbb: 'Left bundle branch block pattern', csFirst: 'Earliest V on the CS' },
      channels: { d1: 'Lead I', avl: 'aVL', his: 'His (HBE)', abl: 'ABL d' },
      monitor: 'Schematic EP recording (teaching timings, not a measured recording). Dashed line: delta or QRS onset. Labels: P, δ delta, QRS, T; intracardiac A atrium, H His, V ventricle.',
      hvShort: 'short (<35 ms); the delta starts with His activation', hvNormal: 'normal (35–55 ms)', earlier: 'earlier', fused: 'A and V merged', notApplicable: 'no pathway',
      present: 'present', absent: 'absent', shortPr: 'short', normalPr: 'normal',
      hidden: 'hidden (masked by pre-excitation)', shown: 'visible',
      steps: {
        left: [
          'Target: the earliest local V on the mitral annulus, ahead of the delta (25 ms here); a short local AV and a pathway potential are strong target findings.',
          'Access: into the left ventricle by the retrograde aortic route, or into the left atrium transseptally. The retrograde route risks the coronary arteries, the aortic valve and the submitral apparatus, the trans-septal route perforation and tamponade; heparin follows once LA and LV electrograms confirm the left heart (Handbook 8.5B).',
          'Within seconds of RF the delta vanishes: the negative delta in I and aVL with a left lateral pathway, the negative or isoelectric inferior delta with a left posterior one.',
          'The CS sequence returns to normal, proximal then distal; HV returns to the normal range (35–55 ms).'
        ],
        posteroseptal: [
          'Target: around the CS ostium and the posteroseptal tricuspid or mitral annulus; a local V ahead of the delta.',
          'A negative delta in lead II suggests a subepicardial pathway: the target may be inside the CS or the middle cardiac vein, and coronary angiography is considered for the nearby artery.',
          'Success removes the delta: the negative inferior delta on the tricuspid side, the isoelectric aVF delta on the mitral side.',
          'On the His recording HV returns to normal (35–55 ms); the CS starts proximally.'
        ],
        superiorSeptal: [
          'Target: a local V ahead of the delta next to the His bundle; the His catheter records the same early V, the two side by side.',
          'Decision (diagnostic study done, the pathway is septal): RF, cryo, or stop? The compact AV node and His are close; pathways along the septal tricuspid annulus carry a 2-3 % risk of AV nodal damage (Handbook 1.2A, historical estimate). The answer comes from the risk discussed at consent before the procedure: if the patient accepted it, energy is given with care or cryo is chosen (moderate cooling has reversible effects, Handbook 8.8A); if not, a pathway in a low risk area may be attempted but one near the AV node is left alone. The general part of consent: AF in up to 10 % of SVT studies; death, MI or stroke up to 0.5 % overall.',
          'Success removes the positive delta in II and aVF and narrows the QRS.',
          'HV returns to normal (35–55 ms); AV conduction is watched during and after ablation.'
        ],
        right: [
          'Target: a local V ahead of the delta on the tricuspid annulus; Josephson advises at least 25 ms for tricuspid annular pathways (25 ms here). A short local AV and a pathway potential also support the target.',
          'Access from the femoral vein; the annulus is mapped from its atrial aspect. On the right free wall a long or steerable sheath or a superior vena cava approach helps contact (Handbook 8.5B).',
          'Success removes the deep S and delta in V1 and the narrow QRS returns.',
          'The CS starts proximally: the CS does not separate right free wall pathways, an annular map is needed.'
        ]
      },
      masked: 'Lecture patient (left lateral pathway): the patient had a left bundle branch block all along; the left lateral pathway, exciting the left ventricle early, hid it. It appeared when the pathway was closed: not a complication, the mask falling.'
    },
    risk: {
      title: 'Anterograde refractory period',
      label: 'Anterograde effective refractory period of the pathway',
      short: '250 ms or less: a high-risk feature. The pathway can be re-excited at short intervals; a fast ventricular response during AF is possible. In an asymptomatic patient it favours ablation; symptomatic WPW is an indication for ablation whatever the ERP.',
      long: 'Over 250 ms is not low risk on its own: SPERRI, multiple pathways and inducible AVRT are checked too, with isoproterenol.',
      note: 'High-risk criteria in the ESC 2019 SVT guideline: shortest pre-excited RR in AF (SPERRI) ≤250 ms, pathway ERP ≤250 ms, multiple pathways and inducible pathway-mediated tachycardia. Refractoriness is not conduction speed. In the lecture the patient\'s pathway ERP was 210 ms and it was ablated.'
    },
    basics: {
      title: 'Reviewing the basics: origin of the Kent bundle and V1 morphology (Types A · B · C)',
      intro: 'Four ventricular activation patterns explain the delta wave and QRS morphology in lead V1. Select a pattern to inspect its excitation vector or load a matching Arruda example.',
      bullets: [
        'In WPW type C, the Kent bundle is located in the ventricular septum.',
        'The 10–12–2 o\'clock region of the mitral annulus (aortomitral fibrous continuity) consists of rigid fibrous tissue, so no Kent bundle is present.',
        'The septal Kent bundle is on the right ventricular side, and excitation conducts through the septum from right to left.',
        'Therefore, excitation moves away from V1 from onset and V1 shows a negative delta wave = a QS pattern.'
      ],
      clockTitle: 'Mitral 10–12–2 o\'clock fibrous curtain',
      clockCaption: '10–12–2: rigid fibrous tissue (no Kent)',
      clockSeptal: 'RV septum: right-to-left vector',
      clockNote: 'The anteromedial 10–12–2 arc of the mitral annulus is continuous with the aortic root fibrous skeleton. Classic muscular Kent bundles do not cross here; superior and midseptal pathways sit on the right ventricular septal face, while posteroseptal pathways lie inferiorly near the crux and CS.',
      loadExample: 'Load Arruda ECG example for this type',
      clearExample: 'Normal conduction (clear Arruda leads)',
      matchedPrefix: 'Selected Arruda region maps to this class:',
      source: 'Schematic basis: Riku Arai, Mastering the origin of the Kent bundle (Japanese ECG convention grouping Type A left, Type B right free wall, and Type C septal V1 QS; use Arruda and EASY-WPW below for segment-level localization).',
      // Handbook 8.5A (Figure 8.5a, left AV groove) and 8.5B (catheter technique, access risks, heparin).
      groove: {
        title: 'Left AV groove cross-section: where does the pathway run? (Handbook 8.5A)',
        intro: 'Pathway anatomy varies. Most are fine strands of myocardium bridging the AV valve annulus near the endocardium; some are intimately related to the vessels in the AV groove, especially the venous structures near the CS os; epicardial bands of tissue are occasionally seen. At least 10% of patients have multiple pathways. Pick a pathway type on the section.',
        svgTitle: 'Left AV groove cross-section: LA and LV myocardium, mitral valve, fat pad, coronary sinus and circumflex artery',
        labels: { la: 'LA myocardium', lv: 'LV myocardium', mv: 'Mitral valve', fat: 'Fat pad', cs: 'CS', cx: 'Circumflex', cavity: 'Cavity', epi: 'Epicardium' },
        variants: {
          endo: { name: 'Endocardial strand', note: 'The commonest type: a fine strand of myocardium bridging the annulus near the endocardium. Activation mapping along the annulus finds it and it is ablated from the endocardial side: from above the mitral annulus (atrial aspect) by the trans-septal route, from below (ventricular aspect) by the retrograde aortic route.' },
          venous: { name: 'Related to AV groove veins', note: 'The pathway is intertwined with the vessels in the AV groove, especially the venous structures near the CS os. No clear annular site ahead of the delta may be found: record from the CS and its branches; ablation may be needed from inside the vein and the nearby coronary artery needs care (subepicardial posteroseptal pathway, negative delta in lead II).' },
          epi: { name: 'Epicardial band', note: 'An occasional epicardial band of tissue: on the section the fat pad and the circumflex artery lie between the band and the endocardium. An endocardial lesion may not reach it and the earliest annular signal may be weak.' }
        },
        accessTitle: 'Left-sided access, its risks and heparin (Handbook 8.5B)',
        access: [
          'Retrograde route: from the femoral artery across the aortic valve into the left ventricle; the mitral annulus is mapped from below or, through the valve, from above. Risk: the proximal coronary arteries, the aortic valve and the submitral apparatus.',
          'Trans-septal route: a sheath advanced into the left atrium through a trans-septal puncture (or a patent foramen ovale); most of the mitral annulus is easily explored from above, stability can be difficult at some sites and preshaped sheaths help. Risk: cardiac perforation and tamponade.',
          'With either route the patient is heparinized once the left heart is reached and an endocavitary position is confirmed by left atrial and ventricular electrograms. Training, careful technique and instant recognition of a wrong catheter position reduce the risks.',
          'Right-sided and septal pathways: the tricuspid annulus is mapped from the femoral vein, almost always from the atrial aspect of the valve (access from the ventricular aspect is extremely difficult). The catheter is unstable on the right free wall; a superior vena cava approach or preshaped sheaths improve stability.'
        ],
        source: 'Source: Handbook 8.5A (pathway anatomy and the left AV groove figure) and 8.5B (catheter technique). The ablation implication of each pathway type is a teaching summary drawn from the Handbook anatomy; the section is schematic.'
      },
      svg: {
        sa: 'SA', av: 'AV', v1: 'V1', rv: 'RV', lv: 'LV', ivs: 'Septum', kent: 'Kent',
        noKent: '10–12–2 fibrous', tv: 'Tricuspid', mv: 'Mitral', rToL: 'Right → Left'
      },
      types: {
        normal: {
          name: 'Normal',
          origin: 'No Kent',
          v1: 'V1: narrow rS',
          summary: 'AV node and His-Purkinje conduction: the septum depolarizes left to right (small r toward V1), followed by the thick LV free wall away from V1 (deep S).'
        },
        typeA: {
          name: 'Type A',
          origin: 'Left (muscular mitral ring)',
          v1: 'V1: positive δ, R > S',
          summary: 'The Kent bundle inserts on the LV free wall outside the 10–12–2 fibrous zone; pre-excitation spreads anteriorly and rightward toward V1, producing a tall R wave.'
        },
        typeB: {
          name: 'Type B',
          origin: 'Right free wall',
          v1: 'V1: rS (R < S)',
          summary: 'The Kent bundle inserts on the RV free wall; local RV pre-excitation fuses with dominant leftward LV activation, yielding a small initial r or slurred onset and deep S (rS) in V1.'
        },
        typeC: {
          name: 'Type C',
          origin: 'RV septum',
          v1: 'V1: negative δ = QS',
          summary: 'Because 10–12–2 of the mitral ring is fibrous, the septal Kent bundle sits on the RV side; excitation crosses the septum right to left away from V1, erasing the r wave into a QS pattern.'
        }
      }
    }
  }
};
