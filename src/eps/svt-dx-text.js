// Texts of the SVT algorithm tab (svt-dx-panel.js). Content follows the
// Kardiyopedi SVT lecture series (basic electrophysiology of SVT, the
// excluding and diagnosing EP findings, the diagnostic algorithm); the
// wording and the grouping are this tab's own teaching summary.

export const SVT_DX_TEXT = {
  tr: {
    tab: 'SVT algoritması',
    practice: 'Alıştırma: gizli olguda tanı koy (manevralarla) →',
    heading: 'Dar QRS taşikardi: bulgu aday listesini daraltır',
    intro: 'Bir bulgu seçin: kapıyı kapattığı mekanizmalar elenir, destekledikleri öne çıkar. Seçmediğiniz bulgu hiçbir şeyi değiştirmez.',
    reset: 'Sıfırla',
    candidates: 'Aday mekanizmalar',
    reasons: 'Neden elendi / öne çıktı',
    noReasons: 'Henüz bulgu seçilmedi: listedeki dokuz mekanizmanın hepsi açık.',
    status: { possible: 'olası', favored: 'öne çıktı', excluded: 'elendi', outside: 'liste dışı' },
    nomenclature: 'Adlandırma (kitap Bl.3): yatak başında atriyal siklus yaklaşık 250-500 ms (120-240/dk) ise AT, 220 ms\'nin altındaysa (270/dk üstü) flutter denir. Bu bir hız geleneğidir, mekanizma değil: antiaritmik ilaç tipik flutter\'ı aynı devreyle 250 ms\'nin üstüne yavaşlatabilir. Mekanizmaya göre dört grup vardır: sinüs bölgesi kaynaklı, fokal AT (otomatik, tetiklenmiş, mikro-reentran), makroreentri ("flutter") ve AF. SVT ventrikül dışı her taşikardidir; "paroksismal atriyal taşikardi" terimi kullanılmaz. Dar QRS\'te önce VT dışlanır: nadiren fasiküler veya septal VT SVT gibi görünebilir.',
    conflict: 'Seçilen bulgular listedeki her mekanizmayı eliyor: bulgular birbiriyle çelişiyor ya da ritim bu listenin dışında (örneğin nodoventriküler taşikardi).',
    single: (name) => `Tek aday kaldı: ${name}.`,
    steps: { ecg: 'Yüzey EKG', drug: 'Karotis masajı / adenozin', ep: 'EFÇ' },
    because: 'nedeni',
    mechanisms: {
      avnrtTyp: { name: 'Tipik AVNRT', note: 'yavaş-hızlı; kısa RP, VA kısa' },
      avnrtAtyp: { name: 'Atipik AVNRT', note: 'hızlı-yavaş; uzun RP' },
      avrt: { name: 'Ortodromik AVRT', note: 'hızlı retrograd yol; kısa RP, VA uzun' },
      avrtSlow: { name: 'Yavaş retrograd yollu AVRT (PJRT benzeri)', note: 'uzun RP' },
      at: { name: 'Atriyal taşikardi', note: 'odak atriyumda; AV iletiden bağımsız' },
      sinusTach: { name: 'Sinüs taşikardisi', note: 'aktivasyon HRA\'da başlar, yukarıdan aşağı; kademeli başlar ve biter' },
      snrt: { name: 'Sinüs nodu reentran taşikardisi', note: 'P sinüs P\'siyle aynı; ani başlar ve biter, hız genelde ~180' },
      flutter: { name: 'Atriyal flutter', note: 'testere dişi dalgalar' },
      jet: { name: 'Kavşak ektopik taşikardisi (JET)', note: 'AV düğümde otomatik odak; pacing etkilemez, atriyuma aralıklı iletir ya da hiç (genellikle V ≥ A); erişkinde nadir, yavaş yol RF\'sindeki junctional ritimle neredeyse aynı (tipik AVNRT olgusu, Tedavi: RF sırasında junctional ritim)' },
      fascVt: { name: 'Fasiküler VT (liste dışı)', note: 'nispeten dar QRS (yaklaşık 110-140 ms), RBBB ve sol aks; His V\'den sonra veya HV kısa; 1:1 VA olabilir' }
    },
    groups: {
      av: {
        title: 'P ile QRS arasında birebir ilişki',
        hint: 'AVRT için her atriyal vurunun ventrikülü izlemesi gerekir.',
        options: {
          oneToOne: { label: 'Birebir (1:1)', why: 'Hepsine izin verir.' },
          aMoreV: { label: 'A > V (AV blok, taşikardi sürüyor)', why: 'AVRT olamaz: ventrikül devrenin zorunlu parçasıdır, ventriküle iletilemeyen atriyal vuru devreyi kırar. AVNRT düğümün altında (His-Purkinje) 2:1 blokla sürebilir: her H\'yi bir A izler, ama her ikinci H\'den sonra V yoktur. Yüzeyde dar, aşağıdan yukarı P dalgaları QRS\'lerin tam ortasındadır; P şekli 2:1 flutter\'dan ayırır (el kitabı 6.4C). 2:1 iletili AT veya flutter\'da blok genellikle AV düğümdedir: iletilmeyen A\'dan sonra H gelmez. Kavşak ektopik taşikardisi (JET) atriyuma aralıklı iletir ya da hiç iletmez, yani genellikle V ≥ A olur (el kitabı 6.4E); A > V ancak odağın altında blokla (AVNRT\'deki 2:1 His altı blok gibi) olur. Şekil 9c JET\'e AV dissosiyasyonu dipnotu koymaz: nadir olarak açık kalır.' },
          vMoreA: { label: 'V > A', why: 'AVRT ve atriyal ritimler olamaz. Kural olarak atriyum taşikardiden ayrışabiliyorsa (dissosiye) tanı ne AVNRT ne AVRT\'dir; üst ortak yol bloğuyla süren AVNRT bildirilmiştir ama çok nadirdir (el kitabı 6.4C), olası kalır. Kavşak ektopik taşikardisi (JET, His demeti taşikardisi) öne çıkar: AV düğümdeki otomatik odak His-Purkinje sistemini yukarıdan uyarır, atriyal ve ventriküler pacing onu etkilemez, atriyuma aralıklı iletir ya da hiç iletmez. Klasik olarak doğumsal kalp cerrahisinden hemen sonra görülür ve katekolaminlerle artar; erişkinde nadirdir, ama yavaş yol ablasyonu sırasındaki kavşak ritmi neredeyse aynı görünür (el kitabı 6.4E). Nodoventriküler devreler ve seyrek olarak çift antegrat yol ile 1:2 iletim de düşünülür.' }
        }
      },
      pseudo: {
        title: 'Taşikardide pseudo r\' (V1) veya pseudo s (inferior)',
        hint: 'Taşikardi bitince kaybolan, QRS\'in hemen arkasındaki retrograd P.',
        options: {
          present: { label: 'Var', why: 'Retrograd P QRS\'e gömülü: tipik AVNRT lehine.' },
          absent: { label: 'Yok', why: 'Ayırt ettirmez; RP mesafesine bakılır.' }
        }
      },
      rp: {
        title: 'RP ile PR karşılaştırması',
        hint: 'RP > PR uzun RP, RP < PR kısa RP taşikardi.',
        options: {
          short: { label: 'Kısa RP', why: 'Atipik AVNRT ve yavaş retrograd yollu AVRT uzun RP verir, elenir. Kalanlar: tipik AVNRT, AVRT, uzun PR\'li AT, SNRT.' },
          long: { label: 'Uzun RP', why: 'Tipik AVNRT ve hızlı retrograd yollu AVRT kısa RP verir, elenir. Kalanlar: atipik AVNRT, yavaş yollu AVRT, AT, SNRT.' }
        }
      },
      va: {
        title: 'VA aralığı (EFÇ)',
        hint: 'Ventrikülden en erken retrograd atriyal aktivasyona süre; sınır 70 ms.',
        options: {
          lt70: { label: 'VA < 70 ms', why: 'Ventrikül miyokardı ve aksesuar yol üzerinden bu kadar kısa sürede dönüş olmaz: AVRT elenir; uzun VA veren atipik AVNRT de elenir.' },
          gt70: { label: 'VA > 70 ms', why: 'Tipik AVNRT\'nin retrograd hızlı yolu bu kadar yavaş değildir: elenir.' }
        }
      },
      adeno: {
        title: 'Karotis masajı veya adenozin yanıtı',
        hint: 'Geçici AV blok oluşturur; taşikardinin AV noda bağımlı olup olmadığını gösterir.',
        options: {
          terminatesP: { label: 'P dalgasıyla sonlandı', why: 'Atriyal ritimler AV iletinin kesilmesiyle durmaz: AT, SNRT ve flutter elenir.' },
          terminatesQRS: { label: 'QRS ile sonlandı', why: 'Ayrım yaptırmaz: hepsi olabilir.' },
          blockPersists: { label: 'Blok oldu, taşikardi sürdü', why: 'AVRT olamaz. Aradaki dalgalara bakın.' }
        }
      },
      waves: {
        title: 'Blok sırasında görünen atriyal dalgalar',
        hint: 'Yalnızca blok olup taşikardi sürdüğünde sorulur.',
        options: {
          sawtooth: { label: 'Testere dişi dalgalar', why: 'Atriyal flutter tanısı.' },
          isoelectric: { label: 'İzoelektrik hatlı P dalgaları', why: 'Tipik testere dişi flutter olası değil; AT veya SNRT lehine. Makroreentran AT (atipik flutter, özellikle skar veya cerrahi sonrası) izoelektrik hatla görülebilir, dışlanmaz: ayrım için aktivasyon haritası ve entrainment gerekir. AVNRT\'nin 2:1 blokla sürmesi çok seyrektir; blok düğümün altındadır ve her H\'yi bir A izler (el kitabı 6.4C).' }
        }
      },
      pwave: {
        title: 'P dalgası biçimi (taşikardi yavaşlayınca)',
        hint: 'Hastanın sinüs P\'si bilinmeli.',
        options: {
          negInferior: { label: 'İnferiorda (II, III, aVF) negatif, retrograd', why: 'SNRT elenir. AVNRT, AVRT ya da alt atriyum kökenli AT kalır.' },
          differs: { label: 'Sinüs P\'sinden farklı', why: 'SNRT elenir; retrograd P (AVNRT/AVRT) veya ektopik atriyal odak (AT) kalır.' },
          sinusLike: { label: 'Sinüs P\'siyle aynı, hız genelde ~180', why: 'SNRT düşündürür; retrograd P (AVNRT, AVRT, JET) olsaydı inferiorda negatif olurdu.' }
        }
      },
      activation: {
        title: 'Atriyal aktivasyon yönü (EFÇ)',
        hint: 'AVNRT ve AVRT atriyumu aşağıdan yukarı, retrograd aktive eder.',
        options: {
          superiorInferior: { label: 'Yukarıdan aşağıya', why: 'AVNRT, AVRT ve kavşak taşikardisinde aktivasyon retrograttır (aşağıdan yukarı); bunlar elenir. AT, sinüs taşikardisi veya SNRT kalır.' },
          concentric: { label: 'Konsantrik (His veya CS ağzı en erken)', why: 'Düğüme yakın AT, AVNRT, septal AVRT ve kavşak taşikardisi ile uyumlu. HRA\'da başlayan sinüs mekanizmaları ve flutter elenir.' },
          eccentric: { label: 'Eksantrik (CS distal veya orta en erken)', why: 'Dar QRS\'te yalnız AT veya serbest duvar yolu üzerinden AVRT kalır; AVNRT, kavşak taşikardisi ve sinüs mekanizmaları elenir.' }
        }
      },
      his: {
        title: 'His ve V ilişkisi (EFÇ)',
        hint: 'SVT\'de her V\'den önce H vardır ve HV sinüstekine eşit ya da uzundur.',
        options: {
          hvSinus: { label: 'Her V\'den önce H, HV sinüse eşit veya uzun', why: 'Supraventriküler mekanizma ile uyumlu; liste dışı VT öne çıkmaz.' },
          hvShort: { label: 'His yok, V\'den sonra ya da HV sinüsten kısa', why: 'Dar görünse de ritim SVT değildir: SVT listesi elenir. Fasiküler (veya septal) VT düşünülür; 1:1 VA ile konsantrik atriyal aktivasyon bile olabilir.' }
        }
      },
      aaPr: {
        title: 'AA sabit, RP/PR değişken (EFÇ)',
        hint: 'Atriyal siklus uzunluğu sabit kalırken sürelerin döngüden döngüye değişmesi.',
        options: {
          aaConstRpVariable: { label: 'AA sabit, RP değişken', why: 'Zorunlu VA ilişkisi kalkar: AVNRT ve AVRT elenir. Değişken bloklu AT, flutter veya SNRT kalabilir; atriyum kendi hızında ayrışmış (dissosiye) sürüyorsa kavşak taşikardisi (JET) de kalır.' }
        }
      },
      bbb: {
        title: 'Dal bloğunda VA süresi (EFÇ)',
        hint: 'Taşikardi sırasında gelişen dal bloğunda VA ve siklus uzunluğuna bakın.',
        options: {
          vaPlus30: { label: 'VA ≥ 35 ms uzadı', why: 'Dal bloğu VA\'yı veya siklus uzunluğunu uzatıyorsa o dal devrenin parçasıdır: blok olan tarafta serbest duvar aksesuar yol vardır (Coumel; Kerr eşiği ≥ 35 ms). El kitabına göre sol veya sağ serbest duvar yolunda aynı taraf dal bloğu VA\'yı 50 ms veya daha fazla uzatabilir (el kitabı 6.5C). AVNRT, kavşak taşikardisi ve atriyal ritimler elenir. VA en erken ventrikül aktivasyonundan, yani QRS başlangıcından ölçülür; LBBB\'de CS\'deki lokal V geç geldiği için lokal VA yanıltır (6.5B). Siklus her zaman uzamaz: AV düğüm AH\'yi kısaltarak dengeleyebilir.' },
          vaSlight: { label: 'VA uzadı ama < 35 ms', why: 'QRS başlangıcından ölçülen ve tekrarlanan bir VA uzaması küçük de olsa o dalı ve aynı taraftaki yolu devreye koyar (el kitabı 6.5): AVNRT, kavşak taşikardisi ve atriyal ritimler elenir. Hafif uzama klasik olarak septal yolu düşündürür: anteroseptal yolda RBBB ile, posteroseptal yolda LBBB ile görülür (el kitabı 6.5C). Eşik bir kılavuzdur, kural değildir: el kitabının sol lateral örneğinde LBBB VA\'yı yalnız 20 ms uzatmıştır (100\'den 120 ms\'ye, Trase 6.5b); yeri eksantrik atriyal dizi gösterir. Siklus uzamayabilir, çünkü AH kısalarak dengeleyebilir.' },
          noChange: { label: 'VA değişmedi', why: 'Elemez: AVNRT, septal ya da karşı taraf yolu olabilir. Sol serbest duvar yolunda RBBB VA\'yı ve siklusu değiştirmez; sağ taraflı yolu kullanan AVRT ise yalnız RBBB\'den etkilenir (el kitabı 6.5C).' }
        }
      },
      onset: {
        title: 'Başlangıç biçimi (EFÇ)',
        hint: 'Başlangıç çoğu zaman mekanizmanın en önemli ipucudur: başlatan vurunun AH\'sini sinüs AH\'siyle, ilk P\' dalgasını ve atriyal diziyi sinüs vurusuyla karşılaştırın.',
        options: {
          ahJump: { label: 'Kritik AH uzamasıyla (sıçrama)', why: 'Tipik AVNRT başlamak için kritik bir AH uzaması ister: hızlı yol bloke olur, ileti yavaş yoldan iner (el kitabı 6.1A). AVNRT lehine; tek başına eleme yapmaz, çünkü AVRT de çoğu zaman belirgin AH uzamasıyla başlar.' },
          apBlock: { label: 'Bir vuru aksesuar yolda bloke olur (delta kaybolur), taşikardi başlar', why: 'AVRT tipik olarak bir vuru (sinüs, ektopik veya atriyal ekstrastimulus) aksesuar yolda bloke olup AV düğümden ventriküle inince ve yoldan atriyuma geri dönünce başlar; manifest yolda o vuruda preeksitasyon kaybolur (el kitabı 6.1B). AVRT lehine.' },
          noAhJump: { label: 'Belirgin AH uzaması yok; ilk P\' ve atriyal dizi sinüsten farklı', why: 'AT başlangıcında AH biraz uzayabilir, ama bu yalnız artan atriyal hıza bağlı ikincil bir olaydır; ilk P\' sinüs P\'sinden farklıdır ve intrakardiyak atriyal dizi de buna uygun değişir (el kitabı 6.1C). AVNRT ve AVRT neredeyse her zaman belirgin AH uzamasıyla başladığından çok olası değildir: elenir. P\' sinüs P\'sinden farklı olduğu için sinüs mekanizmaları da elenir; AT öne çıkar. AH ile iletilen ilk P\' atriyal bir başlangıçtır; kavşak odağının vurularında atriyumdan gelen AH yoktur (A varsa V\'den sonra gelir): JET de elenir.' }
        }
      },
      ending: {
        title: 'Sonlanma biçimi (EFÇ)',
        hint: 'Son görünen olay A mı, V mi? Taşikardi tekrar tekrar nasıl bitiyor?',
        options: {
          nonPrematureA: { label: 'Erken gelmeyen A ile', why: 'AV düğüme bağımlı taşikardiler en sık AV düğümde blokla biter ve son görünen olay A\'dır: tipik AVNRT\'de yavaş yol bloğu, AVRT\'de AV nodal blok (el kitabı 6.2A ve 6.2B). Atriyal odak ventriküle iletilememeyle durmaz; 1:1 iletili AT\'de AV bloğun tam bitiş vurusunda olması nadir bir rastlantıdır. Tek bir A ile bitiş AT\'yi olası olmaktan çıkarır, tutarlı bir bulguysa neredeyse dışlar: AT (ve diğer atriyal ritimler) elenir.' },
          qrs: { label: 'QRS ile', why: 'Ayrım yaptırmaz. 1:1 iletili AT durduğunda son vuru genellikle iletilir ve son olay V\'dir (el kitabı 6.2D); ama AVRT aksesuar yolda blokla, AVNRT retrograd nodal yolda blokla da seyrek olarak V ile biter (6.2C).' }
        }
      }
    },
    sinusRegion: {
      title: 'Sinüs bölgesi taşikardileri (el kitabı 3.1, s. 55-56)',
      items: [
        'P dalgası ve atriyal aktivasyon dizisi üçünde de sinüs ritmininkiyle aynıdır (HRA en erken, yukarıdan aşağı): ayrım yalnız davranıştan gelir.',
        'Fizyolojik sinüs taşikardisi: EP laboratuvarında bile patolojik sinüs bölgesi aritmilerinden çok daha sık. Paroksismal değil, kademeli başlar ve biter; otonom tonus (hipovolemi, hipoksi, ağrı, anksiyete) ve ilaçlarla değişir. Pacing ile başlamaz; overdrive pacing baskılar ama sonlandırmaz.',
        'Uygunsuz (kronik) sinüs taşikardisi: hız (>100/dk) sürekli ve görünür nedeni yok, en çok genç kadınlarda; ya da efor ve strese abartılı yanıt (dinlenmede normal, merdiven çıkarken hızla ~140/dk). Bunun dışında fizyolojik sinüs taşikardisinden ayrılamaz. Tedavi gerekiyorsa genelde beta bloker; ilaca dirençli inatçı semptomlarda nadiren sinüs düğümünün kateterle modifikasyonu.',
        'Sinüs nodu reentrisi: paroksismal, ani başlar ve biter. EFÇ\'de atriyal ekstrastimuluslarla başlar ve sonlanır, en erken atriyal aktivasyon sinüs düğümü bölgesindedir (Trase 3.1: burst pacing 450 ms\'lik taşikardiyi bitirir, aynı P ve A dizisiyle sinüs döner). Çoğu kez laboratuvarda rastlantısal bulgu; klinik sorunsa antiaritmik ilaç.'
      ]
    },
    source: 'Derleme: Kardiyopedi SVT ders serisi. Öğretim aracıdır, hasta karar aracı değildir.'
  },
  en: {
    tab: 'SVT algorithm',
    practice: 'Practice: diagnose a hidden case (with maneuvers) →',
    heading: 'Narrow QRS tachycardia: each finding narrows the candidate list',
    intro: 'Pick a finding: the mechanisms it rules out are crossed off and the ones it supports come forward. A finding you do not pick changes nothing.',
    reset: 'Reset',
    candidates: 'Candidate mechanisms',
    reasons: 'Why excluded / favored',
    noReasons: 'No finding picked yet: all nine listed mechanisms are open.',
    status: { possible: 'possible', favored: 'favored', excluded: 'excluded', outside: 'outside the list' },
    nomenclature: 'Naming (handbook ch. 3): at the bedside an atrial cycle length of about 250-500 ms (120-240/min) is called AT and one under 220 ms (over 270/min) flutter. This is a rate convention, not a mechanism: an antiarrhythmic drug can slow typical flutter beyond 250 ms with the same circuit. By mechanism there are four groups: sinus region, focal AT (automatic, triggered, micro-reentrant), macroreentry ("flutter") and AF. SVT means any tachycardia that is not ventricular; "paroxysmal atrial tachycardia" is avoided. In a narrow QRS tachycardia VT is excluded first: rarely a fascicular or septal VT looks like SVT.',
    conflict: 'The findings picked exclude every mechanism in the list: they contradict each other, or the rhythm is outside this list (for example nodoventricular tachycardia).',
    single: (name) => `One candidate left: ${name}.`,
    steps: { ecg: 'Surface ECG', drug: 'Carotid massage / adenosine', ep: 'EP study' },
    because: 'because',
    mechanisms: {
      avnrtTyp: { name: 'Typical AVNRT', note: 'slow-fast; short RP, short VA' },
      avnrtAtyp: { name: 'Atypical AVNRT', note: 'fast-slow; long RP' },
      avrt: { name: 'Orthodromic AVRT', note: 'fast retrograde pathway; short RP, long VA' },
      avrtSlow: { name: 'AVRT with a slow retrograde pathway (PJRT-like)', note: 'long RP' },
      at: { name: 'Atrial tachycardia', note: 'focus in the atrium; independent of AV conduction' },
      sinusTach: { name: 'Sinus tachycardia', note: 'activation starts in the HRA, high to low; gradual onset and offset' },
      snrt: { name: 'Sinus node reentrant tachycardia', note: 'P wave as the sinus P; abrupt onset and offset, rate usually ~180' },
      flutter: { name: 'Atrial flutter', note: 'saw-tooth waves' },
      jet: { name: 'Junctional ectopic tachycardia (JET)', note: 'automatic focus in the AV node; unaffected by pacing, conducts to the atria intermittently or not at all (usually V ≥ A); rare in adults, virtually identical to the junctional rhythm of slow pathway RF (typical AVNRT case, Treatment: Junctional rhythm during RF)' },
      fascVt: { name: 'Fascicular VT (outside the list)', note: 'relatively narrow QRS (about 110-140 ms), RBBB with left axis; His after the V or a short HV; 1:1 VA possible' }
    },
    groups: {
      av: {
        title: 'One-to-one relation between P and QRS',
        hint: 'AVRT needs every atrial beat to be followed by a ventricular one.',
        options: {
          oneToOne: { label: 'One to one (1:1)', why: 'Allows all of them.' },
          aMoreV: { label: 'A > V (AV block, tachycardia goes on)', why: 'Not AVRT: the ventricle is an obligatory part of the circuit; an atrial beat failing to reach the ventricle breaks the circuit. AVNRT can go on with 2:1 block below the node (His-Purkinje): every H is followed by an A, but every second H has no V. On the surface narrow low-to-high P waves sit midway between the QRS complexes; the P shape separates it from 2:1 flutter (Handbook 6.4C). In AT or flutter with 2:1 conduction the block is usually in the AV node: the blocked A is not followed by an H. Junctional ectopic tachycardia (JET) conducts to the atria intermittently or not at all, so usually V ≥ A (Handbook 6.4E); A > V needs block below the focus (like the 2:1 infra-His block of AVNRT). Figure 9c gives JET no AV dissociation footnote: it stays open as a rare case.' },
          vMoreA: { label: 'V > A', why: 'Not AVRT and not an atrial rhythm. As a rule, if the atria can be dissociated from the tachycardia the diagnosis is neither AVNRT nor AVRT; AVNRT continuing with upper common pathway block has been reported but is extremely rare (Handbook 6.4C), so it stays possible. Junctional ectopic tachycardia (JET, His bundle tachycardia) comes forward: an automatic focus in the AV node excites the His-Purkinje system from above, atrial and ventricular pacing leave it unaffected, and it conducts to the atria intermittently or not at all. It is classically seen early after surgery for congenital heart disease and is potentiated by catecholamines; rare in adults, but the junctional rhythm during slow pathway ablation looks virtually identical (Handbook 6.4E). Also consider nodoventricular circuits and, rarely, dual antegrade pathways with 1:2 conduction.' }
        }
      },
      pseudo: {
        title: 'Pseudo r\' (V1) or pseudo s (inferior) in tachycardia',
        hint: 'A retrograde P just behind the QRS that disappears when the tachycardia ends.',
        options: {
          present: { label: 'Present', why: 'Retrograde P buried in the QRS: favors typical AVNRT.' },
          absent: { label: 'Absent', why: 'Does not separate; look at the RP interval.' }
        }
      },
      rp: {
        title: 'RP against PR',
        hint: 'RP > PR is long RP, RP < PR is short RP tachycardia.',
        options: {
          short: { label: 'Short RP', why: 'Atypical AVNRT and AVRT with a slow retrograde pathway give a long RP, so they go. Left: typical AVNRT, AVRT, AT with a long PR, SNRT.' },
          long: { label: 'Long RP', why: 'Typical AVNRT and AVRT with a fast retrograde pathway give a short RP, so they go. Left: atypical AVNRT, slow-pathway AVRT, AT, SNRT.' }
        }
      },
      va: {
        title: 'VA interval (EP study)',
        hint: 'From the ventricle to the earliest retrograde atrial activation; cut-off 70 ms.',
        options: {
          lt70: { label: 'VA < 70 ms', why: 'Ventricular muscle plus an accessory pathway cannot return that fast: AVRT goes; atypical AVNRT, with its long VA, goes too.' },
          gt70: { label: 'VA > 70 ms', why: 'The fast retrograde limb of typical AVNRT is not that slow: it goes.' }
        }
      },
      adeno: {
        title: 'Response to carotid massage or adenosine',
        hint: 'A transient AV block shows whether the tachycardia depends on the AV node.',
        options: {
          terminatesP: { label: 'Ended with a P wave', why: 'Atrial rhythms do not stop when AV conduction fails: AT, SNRT and flutter go.' },
          terminatesQRS: { label: 'Ended with a QRS', why: 'Does not separate: any of them.' },
          blockPersists: { label: 'Block, tachycardia continues', why: 'Not AVRT. Look at the waves in between.' }
        }
      },
      waves: {
        title: 'Atrial waves seen during the block',
        hint: 'Asked only when the block occurred and the tachycardia continued.',
        options: {
          sawtooth: { label: 'Saw-tooth waves', why: 'Atrial flutter.' },
          isoelectric: { label: 'P waves with an isoelectric baseline', why: 'Typical saw-tooth flutter is unlikely; favors AT or SNRT. A macroreentrant AT (atypical flutter, especially after scar or surgery) can show an isoelectric baseline and is not excluded: activation mapping and entrainment separate them. AVNRT carrying on with 2:1 block is very rare; the block is below the node and every H is followed by an A (Handbook 6.4C).' }
        }
      },
      pwave: {
        title: 'P wave shape (once the tachycardia is slowed)',
        hint: 'The sinus P of the patient has to be known.',
        options: {
          negInferior: { label: 'Negative in the inferior leads (II, III, aVF), retrograde', why: 'SNRT goes. AVNRT, AVRT or low atrial AT remain.' },
          differs: { label: 'Different from the sinus P', why: 'SNRT goes; could be retrograde P (AVNRT/AVRT) or an ectopic atrial focus (AT).' },
          sinusLike: { label: 'Same as the sinus P, rate usually ~180', why: 'Suggests SNRT; a retrograde P (AVNRT, AVRT, JET) would be negative inferiorly.' }
        }
      },
      activation: {
        title: 'Direction of atrial activation (EP study)',
        hint: 'AVNRT and AVRT activate the atrium retrogradely, from below upward.',
        options: {
          superiorInferior: { label: 'From above downward', why: 'Atrial activation is retrograde in AVNRT, AVRT and junctional tachycardia, so they are excluded; AT, sinus tachycardia or SNRT remain.' },
          concentric: { label: 'Concentric (His or CS ostium earliest)', why: 'Fits AT near the node, AVNRT, septal AVRT and junctional tachycardia. Sinus mechanisms starting in the HRA and flutter are excluded.' },
          eccentric: { label: 'Eccentric (distal or mid CS earliest)', why: 'In a narrow QRS tachycardia only AT or AVRT over a free wall pathway remain; AVNRT, junctional tachycardia and sinus mechanisms are excluded.' }
        }
      },
      his: {
        title: 'His and V relation (EP study)',
        hint: 'In SVT an H precedes every V with an HV equal to or longer than in sinus.',
        options: {
          hvSinus: { label: 'H before every V, HV equal to or longer than sinus', why: 'Fits a supraventricular mechanism; no VT from outside the list comes forward.' },
          hvShort: { label: 'No His, His after the V, or HV shorter than sinus', why: 'Narrow as it looks, the rhythm is not SVT: the SVT list is excluded. Consider fascicular (or septal) VT; it can even show 1:1 VA with concentric atrial activation.' }
        }
      },
      aaPr: {
        title: 'AA constant, RP/PR variable (EP study)',
        hint: 'The atrial cycle length holds while the intervals change from cycle to cycle.',
        options: {
          aaConstRpVariable: { label: 'AA constant, RP variable', why: 'Fixed VA relationship is absent: AVNRT and AVRT are excluded. AT, flutter with variable block, or SNRT remain; if the atria run dissociated at their own rate, junctional tachycardia (JET) remains too.' }
        }
      },
      bbb: {
        title: 'VA during bundle branch block (EP study)',
        hint: 'Watch VA and the cycle length when a bundle branch block appears in tachycardia.',
        options: {
          vaPlus30: { label: 'VA lengthens by ≥ 35 ms with BBB', why: 'If bundle branch block lengthens the VA or the cycle length, that bundle is part of the circuit: a free-wall accessory pathway on the blocked side (Coumel; Kerr threshold ≥ 35 ms). The handbook says ipsilateral bundle branch block may lengthen the VA by 50 ms or more with a left or right free wall pathway (Handbook 6.5C). AVNRT, junctional tachycardia and atrial rhythms go. Measure the VA from the earliest ventricular activation, the QRS onset; during LBBB the local CS V comes late and the local VA misleads (6.5B). The cycle length does not always rise: the AV node can compensate by shortening the AH.' },
          vaSlight: { label: 'VA lengthens, but by < 35 ms', why: 'A reproducible VA increase measured from the QRS onset, small as it is, still puts that bundle and an ipsilateral pathway in the circuit (Handbook 6.5): AVNRT, junctional tachycardia and atrial rhythms go. A slight increase classically points to a septal pathway: anteroseptal with RBBB, posteroseptal with LBBB (Handbook 6.5C). The threshold is a guide, not a rule: in the handbook\'s left lateral example LBBB lengthened the VA by only 20 ms (100 to 120 ms, Tracing 6.5b); the eccentric atrial sequence locates the pathway. The cycle length may not rise, as the AH can shorten in compensation.' },
          noChange: { label: 'VA unchanged', why: 'Excludes nothing: AVNRT, a septal or a contralateral pathway. RBBB does not change the VA or the cycle length with a left free wall pathway; AVRT over a right-sided pathway is affected only by RBBB (Handbook 6.5C).' }
        }
      },
      onset: {
        title: 'Mode of onset (EP study)',
        hint: 'The onset is often the most important clue to the mechanism: compare the AH of the initiating beat with the sinus AH, and the first P\' and the atrial sequence with the sinus beat.',
        options: {
          ahJump: { label: 'With a critical AH prolongation (jump)', why: 'Typical AVNRT needs a critical AH prolongation to start: the fast pathway blocks and conduction proceeds over the slow pathway (Handbook 6.1A). Favors AVNRT; it excludes nothing on its own, because AVRT also usually starts with an obvious AH prolongation.' },
          apBlock: { label: 'A beat blocks in the accessory pathway (delta lost), tachycardia starts', why: 'AVRT typically starts when a beat (sinus, ectopic or atrial extrastimulus) blocks in the accessory pathway, conducts to the ventricle over the AV node and returns to the atria over the pathway; with a manifest pathway that beat loses its pre-excitation (Handbook 6.1B). Favors AVRT.' },
          noAhJump: { label: 'No obvious AH prolongation; first P\' and atrial sequence differ from sinus', why: 'At the onset of AT the AH may lengthen a little, but only as a secondary effect of the faster atrial rate; the first P\' differs from the sinus P, with a matching change in the intracardiac atrial sequence (Handbook 6.1C). AVNRT and AVRT almost always start with an obvious AH prolongation, so they are very unlikely: they go. A P\' unlike the sinus P also removes the sinus mechanisms; AT comes forward. A first P\' conducted with an AH is an atrial onset; junctional focus beats have no AH from the atrium (any A follows the V): JET goes too.' }
        }
      },
      ending: {
        title: 'How it ends (EP study)',
        hint: 'Is the last visible event an A or a V? How does the tachycardia end again and again?',
        options: {
          nonPrematureA: { label: 'With a non-premature A', why: 'AV node-dependent tachycardias most often end with block in the AV node, so the last visible event is an A: slow pathway block in typical AVNRT, AV nodal block in AVRT (Handbook 6.2A and 6.2B). An atrial focus does not stop when conduction to the ventricle fails; in AT with 1:1 conduction, AV block on exactly the beat on which the tachycardia ends is a rare coincidence. A single A-last ending makes AT unlikely and a consistent one virtually rules it out: AT (and other atrial rhythms) go.' },
          qrs: { label: 'With a QRS', why: 'Does not separate. When AT with 1:1 conduction stops, the last beat is usually conducted, so the last event is a V (Handbook 6.2D); but AVRT with block in the accessory pathway and AVNRT with block in the retrograde nodal limb also, less often, end with a V (6.2C).' }
        }
      }
    },
    sinusRegion: {
      title: 'Tachycardias of the sinus node region (Handbook 3.1, pp. 55-56)',
      items: [
        'The P wave and the atrial activation sequence are those of sinus rhythm in all three (HRA earliest, high to low): only their behaviour separates them.',
        'Physiological sinus tachycardia: far more common, even in the EP laboratory, than any pathological sinus region arrhythmia. Not paroxysmal: onset and offset are gradual; the rate follows autonomic tone (hypovolemia, hypoxia, pain, anxiety) and drugs. Not initiated by pacing; overdrive pacing suppresses but does not end it.',
        'Inappropriate (chronic) sinus tachycardia: the rate (>100/min) is continuous with no apparent cause, young women most often; or an exaggerated response to exercise or stress (normal at rest, rising quickly to ~140/min on climbing stairs). Otherwise indistinguishable from physiological sinus tachycardia. Treatment, if needed at all, is generally a beta-blocker; catheter modification of the sinus node is occasionally performed for intractable, drug-refractory symptoms.',
        'Sinus node reentry: paroxysmal, with abrupt onset and offset. At EP study atrial extrastimuli initiate and stop it, and the earliest atrial activation is in the sinus node region (Tracing 3.1: burst pacing stops a 450 ms tachycardia and sinus rhythm resumes with the same P and A sequence). Frequently an incidental finding in the laboratory; antiarrhythmic drugs when it is a clinical problem.'
      ]
    },
    source: 'Compiled from the Kardiyopedi SVT lecture series. A teaching tool, not a patient decision aid.'
  }
};
