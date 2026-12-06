// Vascular Closure Devices Studio · bilingual data for 5 closure systems & 17 interactive failure modes.
// Plain ES module (no DOM / Three.js) so Node tests verify every device, step, and complication.

const w = (tr, en) => Object.freeze({ tr, en });

export const SHELL_TEXT = Object.freeze({
  tr: {
    title: 'Cardia · Vasküler Kapama Cihazları Simülatörü (ProGlide, Pre-close, Angio-Seal, MANTA, Figure-of-8)',
    disclaimer: 'Eğitim amaçlı 3B vasküler kapama simülatörüdür; cihaz kullanım kılavuzu (IFU) veya klinik eğitimin yerine geçmez.'
  },
  en: {
    title: 'Cardia · Vascular Closure Devices Simulator (ProGlide, Pre-close, Angio-Seal, MANTA, Figure-of-8)',
    disclaimer: 'Educational 3D vascular closure simulator; does not replace official device IFU or supervised clinical training.'
  }
});

export const HIGHLIGHT_PARTS = Object.freeze({
  proglide: [
    { id: 'foot', label: w('Ayak (Foot)', 'Foot') },
    { id: 'cuffs', label: w('Kaflar & İğneler', 'Cuffs & Needles') },
    { id: 'blueStrand', label: w('Mavi İp (Ray)', 'Blue Strand (Rail)') },
    { id: 'whiteStrand', label: w('Beyaz İp (Kilit)', 'White Strand (Lock)') },
    { id: 'knot', label: w('Düğüm', 'Knot') },
    { id: 'trimmer', label: w('Trimmer', 'Trimmer') }
  ],
  preclose: [
    { id: 'foot', label: w('Ayak (Foot)', 'Foot') },
    { id: 'blueStrand', label: w('Çapraz X Sütürler', 'Crossed X-Sutures') },
    { id: 'largeSheath', label: w('Büyük Kılıf (16F)', 'Large Sheath (16F)') },
    { id: 'knot', label: w('Düğüm 1 & 2', 'Knots 1 & 2') },
    { id: 'trimmer', label: w('Trimmer', 'Trimmer') }
  ],
  angioseal: [
    { id: 'anchor', label: w('Ankor (10 mm)', 'Anchor (10 mm)') },
    { id: 'collagen', label: w('Kolajen Sünger', 'Collagen Sponge') },
    { id: 'tamper', label: w('Tamper Tüpü', 'Tamper Tube') },
    { id: 'suture', label: w('Sütür & Siyah İşaret', 'Suture & Black Mark') }
  ],
  manta: [
    { id: 'toggle', label: w('İntraluminal Toggle', 'Intraluminal Toggle') },
    { id: 'collagen', label: w('Bovin Kolajen Ped', 'Bovine Collagen Pad') },
    { id: 'steelLock', label: w('Çelik Radyoopak Kilit', 'Stainless Steel Lock') },
    { id: 'tamper', label: w('Tamper Tüpü & Gerginlik', 'Tamper & Tension') }
  ],
  fig8: [
    { id: 'silk', label: w('İpek Sütür', 'Silk Suture') },
    { id: 'needle', label: w('Eğri İğne', 'Curved Needle') },
    { id: 'ooze', label: w('Yüzey Sızıntısı', 'Surface Ooze') },
    { id: 'precloseParked', label: w('Park Edilmiş Pre-close', 'Parked Pre-close') }
  ]
});

export const CLOSURE_DEVICES = Object.freeze([
  {
    id: 'proglide',
    name: w('ProGlide / ProStyle', 'ProGlide / ProStyle'),
    badge: w('5–8F · Sütür', '5–8F · Suture'),
    summary: w(
      'Abbott Perclose ProGlide/ProStyle: 45° açıda marker kan gelişi ile konumlanan, ön duvara 2 mm\'lik iğne-kaf sütürü atan intraluminal ayak mekanizması.',
      'Abbott Perclose ProGlide/ProStyle: 45° marker bleed-back positioning, intravascular foot deployment, and anterior-wall 2 mm cuff-needle suture closure.'
    ),
    phases: [
      { id: 'exchange', label: w('Değişim', 'Exchange') },
      { id: 'foot', label: w('Ayak', 'Foot') },
      { id: 'needles', label: w('İğneler', 'Needles') },
      { id: 'strands', label: w('İpler', 'Strands') },
      { id: 'knot', label: w('Düğüm', 'Knot') }
    ],
    steps: [
      {
        id: 'flush', phase: 'exchange',
        title: w('Marker lümenini yıka (Flush)', 'Flush the marker lumen'),
        action: w('Marker lümenini salinle yıka', 'Flush marker lumen with saline'),
        note: w('Cihazı damara sokmadan önce marker portu salinle yıkanır; ayak yanındaki giriş deliğinden sıvı çıktığı doğrulanır.', 'Flush saline through the marker port before insertion to confirm patency right beside the foot.')
      },
      {
        id: 'swap', phase: 'exchange',
        title: w('Kılıfı cihazla değiştir', 'Swap the sheath for the device'),
        action: w('0.038" tel üzerinden cihazı ilerlet', 'Backload ProGlide over 0.038" wire'),
        note: w('0.038" tel geçirilir, kılıf kasık basısıyla çıkarılır; ProGlide tel çıkış portu cildin hemen üstüne gelene dek ilerletilir ve tel çıkarılır.', 'Advance a 0.038" wire, remove the sheath with groin pressure, backload ProGlide until the wire exit port sits just above skin, then remove the wire.')
      },
      {
        id: 'advance-mark', phase: 'foot',
        title: w('45° açıda marker kan gelişine kadar ilerlet', 'Advance at 45° to pulsatile bleed-back'),
        action: w('45° ile canlı kan gelişini yakala', 'Advance at 45° until brisk bleed-back'),
        note: w('Kol/logo saat 12 yönünde ve 45° açıda tutulur; marker portundan canlı pulsatil arteriyel kan çıkana kadar cihaz damar içine ilerletilir.', 'Keep the lever at 12 o\'clock and 45°; advance smoothly until brisk pulsatile arterial blood exits the marker port.')
      },
      {
        id: 'lever-up', phase: 'foot',
        title: w('Kolu kaldır (1): Ayağı aç', 'Lever up (1): Open the foot'),
        action: w('Kol 1\'i kaldır (ayağı aç)', 'Lift lever 1 to open foot'),
        note: w('1 numaralı kol kaldırılarak damar lümeni içindeki ayak (foot) yatay konuma açılır; iki kaf (cuff) ön duvarın altına hizalanır.', 'Lift lever 1 to open the intravascular foot inside the 7 mm CFA lumen, aligning the two cuffs beneath the anterior wall.')
      },
      {
        id: 'pull-wall', phase: 'foot',
        title: w('Ayağı ön duvara nazikçe çek', 'Pull the foot up against the front wall'),
        action: w('Direnç hissedene kadar geri çek', 'Pull back gently to wall resistance'),
        note: w('Açık avuçla nazikçe geri çekilir; ayak ön duvara oturduğunda belirgin direnç hissedilir ve marker portundaki kan gelişi durur/yavaşlar.', 'Pull back gently until tactile resistance confirms the foot sits flush against the anterior wall and marker bleed-back slows/stops.')
      },
      {
        id: 'plunger-in', phase: 'needles',
        title: w('Pistonu it (2): İğneleri ateşle', 'Plunger in (2): Fire the needles'),
        action: w('45° sabit tut & piston 2\'yi tam it', 'Hold steady at 45° & push plunger 2'),
        note: w('Cihazı 45° açıda kımıldatmadan piston 2 yaka gövdeye oturana dek tam itilir. İki iğne ön duvarın 2 mm proksimal/distalinden geçip ayak kaflarına kilitlenir.', 'Hold steady at 45° and push plunger 2 fully until collar meets body. Both needles pierce 2 mm of anterior arterial wall and lock into the foot cuffs.'),
        mistakes: [
          {
            id: 'angle30',
            label: w('Hata: 30° yatık ateşle', 'Mistake: Fire at shallow 30°'),
            title: w('Yatık Açı (30°): Arka İğne Kafı Iskaladı', 'Shallow Angle (30°): Posterior Needle Missed Cuff'),
            whatHappened: w('Cihaz 30° yatırılınca ayağın arka ucu ön duvardan kalkar; posterior iğne kafı ıskalar ve sütür halkası kapanmaz.', 'Dropping to 30° lifts the heel of the foot off the wall; the posterior needle misses its cuff, leaving an incomplete suture loop.'),
            bailout: w('Kurtarma: Ayağı kapat (4), tel çıkış portundan 0.038" tel geçir, cihazı çıkar ve yeni ProGlide ile tekrarla.', 'Bailout: Close foot (4), re-wire through the exit port with 0.038" wire, withdraw, and deploy a fresh device.')
          },
          {
            id: 'twist',
            label: w('Hata: Çevirerek ateşle', 'Mistake: Fire while twisting'),
            title: w('Tork / Döndürme: Ön İğne Kafı Iskaladı', 'Twisting During Firing: Anterior Needle Missed Cuff'),
            whatHappened: w('Ateşleme sırasında gövdeyi çevirmek iğne eksenini ayaktan saptırır; ön iğne kafı tutamaz ve dikiş boşa düşer.', 'Twisting the handle rotates the needle path off the foot; the anterior needle misses its cuff and fails to capture the suture.'),
            bailout: w('Kurtarma: Pistonu çek, ayağı kapat (4), telden yeniden erişim alıp yeni cihaz yerleştir.', 'Bailout: Retract plunger, fold foot (4), re-wire via exit port, and exchange for a new device.')
          }
        ]
      },
      {
        id: 'plunger-out', phase: 'needles',
        title: w('Pistonu çek (3): Sütürü dışarı al', 'Plunger out (3): Bring suture through'),
        action: w('Piston 3\'ü düz geri çek', 'Pull plunger 3 straight back'),
        note: w('Piston 3 düz geri çekilir; ön iğne kaf + beyaz bağlantı + sütür halkasını dışarı taşır, arka iğne boş çıkar.', 'Pull plunger 3 straight back until taut: the anterior needle retrieves the cuff, white link, and suture loop while the posterior needle exits bare.')
      },
      {
        id: 'quickcut', phase: 'needles',
        title: w('QuickCut ile sütürü serbest bırak', 'Cut suture free (QuickCut)'),
        action: w('QuickCut yuvasında sütürü kes', 'Cut suture in QuickCut slot'),
        note: w('Sütür gövdedeki QuickCut yuvasına oturtulup iğneden ayrılır; böylece ön düğümlü halka serbest kalır.', 'Seat the taut suture into the QuickCut slot to release it cleanly from the needle assembly.')
      },
      {
        id: 'lever-down', phase: 'foot',
        title: w('Kolu indir (4): Ayağı kapat', 'Lever down (4): Close the foot'),
        action: w('Kol 4\'ü aşağı indir', 'Push lever 4 down to fold foot'),
        note: w('4 numaralı kol indirilerek ayak gövde içine geri katlanır; artık cihaz damar duvarına zarar vermeden geri çekilebilir.', 'Return lever 4 to close the foot flush into the shaft before withdrawing.')
      },
      {
        id: 'take-strands', phase: 'strands',
        title: w('Geri çek, yeniden telle ve ipleri al', 'Pull back, re-wire & retrieve strands'),
        action: w('Tel çıkış portuna çek & ipleri çıkar', 'Pull to exit port, re-wire & take strands'),
        note: w('Tel çıkış portu cilt üstüne gelene dek geri çekilir; güvenlik için 0.038" tel geçirilir ve mavi (uzun ray) ile beyaz uçlu (kısa kilit) ipler alınır.', 'Withdraw until the wire exit port clears skin, pass a safety 0.038" wire if desired, and retrieve the long blue rail and short white-tipped lock strands.')
      },
      {
        id: 'device-out', phase: 'strands',
        title: w('Cihazı çıkar (Mavi ipten hafif gerginlik)', 'Withdraw device with gentle blue-rail tension'),
        action: w('Mavi ipi sar & cihazı çıkar', 'Wrap blue rail & withdraw device'),
        note: w('Mavi ray ipi cilt hizasında parmağa dolanır ve cihaz tel üzerinden nazikçe dışarı alınır.', 'Wrap the blue rail strand around a finger near the skin and withdraw the device smoothly over the wire.'),
        mistakes: [
          {
            id: 'tightEarly',
            label: w('Hata: İpleri şimdi sık', 'Mistake: Pull strands tight now'),
            title: w('Erken Sıkma: Düğüm Kateter Ucuna Kilitlendi', 'Premature Cinched Knot: Caught on Shaft'),
            whatHappened: w('Cihaz damardan çıkmadan ipleri germek ön düğümü kateter gövdesi etrafında sıkar ve sütür kopabilir veya cihaz takılır.', 'Tightening the strands before the shaft exits cinches the slip knot around the catheter body, risking suture snap or entrapment.'),
            bailout: w('Kurtarma: Gerginliği bırak, cihazı nazikçe tamamen dışarı çıkar ve düğümü ardından indir.', 'Bailout: Release tension immediately, extract the device completely, then advance the knot.')
          },
          {
            id: 'lockWhiteEarly',
            label: w('Hata: Beyaz ipi çek', 'Mistake: Pull white lock strand'),
            title: w('Erken Kilitleme: Düğüm Cilt Altında Kilitlendi!', 'Premature Lock: Knot Locked High in Tract!'),
            whatHappened: w('Beyaz uçlu kilit ipini düğüm arter duvarına inmeden çekmek kayar düğümü subkutan yağ dokusunda kilitler; arteriyotomi açık kalır!', 'Pulling the white-tipped lock strand before sliding the knot down permanently locks it in subcutaneous fat, leaving the arteriotomy open!'),
            bailout: w('Kurtarma: Düğüm artık inmez! Tel içerideyse yeni bir ProGlide veya Angio-Seal yerleştirin; tel yoksa manuel kompresyon uygulayın.', 'Bailout: A locked knot cannot advance. Use the safety wire for a second closure device or apply manual compression.')
          }
        ]
      },
      {
        id: 'slide-knot', phase: 'knot',
        title: w('Trimmer ile düğümü arter duvarına indir', 'Slide the knot down with the Suture Trimmer'),
        action: w('Mavi ray üzerinden düğümü indir', 'Advance knot down blue rail'),
        note: w('Mavi ray ipi Suture Trimmer\'a yüklenir, ipi burmadan trakt boyunca arteriyotomiye kadar itilir; beyaz kilit ipi mutlaka GEVŞEK bırakılır.', 'Load the blue rail into the Suture Trimmer and push straight down to the arteriotomy without twisting; keep the white lock strand completely slack.'),
        mistakes: [
          {
            id: 'lockWhiteEarly',
            label: w('Hata: Beyaz ipi çek', 'Mistake: Pull white strand early'),
            title: w('Düğüm İnmeden Kilitlendi', 'Knot Locked Before Seating on Artery'),
            whatHappened: w('Beyaz kilit ipi erkenden çekildiği için düğüm damar duvarına ulaşamadan havada kilitlendi ve kanama sürer.', 'Pulling the white strand prematurely locked the knot mid-tract before reaching the arterial wall, causing persistent bleeding.'),
            bailout: w('Kurtarma: Tel üzerinden 2. kapama cihazı veya manuel kompresyon gerekir.', 'Bailout: Deploy a rescue closure device over the wire or hold manual compression.')
          }
        ]
      },
      {
        id: 'wire-out-lock', phase: 'knot',
        title: w('Teli çıkar, ardından beyaz iple kilitle', 'Remove wire, then lock with white strand'),
        action: w('Teli al & beyaz ipi nazikçe çek', 'Pull wire & gently pull white lock strand'),
        note: w('Kanama kontrolü doğrulandıktan sonra 0.038" tel çıkarılır, mavi ray son kez oturtulur ve beyaz uçlu kilit ipi trakt ekseninde nazikçe çekilerek düğüm kilitlenir.', 'Once bleeding stops, pull the 0.038" wire, re-seat the knot on the blue rail, then pull the white-tipped strand gently in line with the tract to lock.'),
        mistakes: [
          {
            id: 'lockWithWire',
            label: w('Hata: Tel içerdeyken beyazı çek', 'Mistake: Lock while wire is still in'),
            title: w('Tel İçerdeyken Kilitleme: Düğüm Telin Etrafına Kilitlendi', 'Locked Around Wire: Persistent Pinhole Leak'),
            whatHappened: w('0.038" tel damar içindeyken beyaz kilit ipi çekilirse düğüm tel çapı kadar açık kilitlenir; tel çekildiğinde kanama yeniden başlar.', 'Locking while the 0.038" wire crosses the arteriotomy freezes the knot open around the wire; withdrawing the wire reopens bleeding.'),
            bailout: w('Kurtarma: Manuel kompresyon veya kurtarma Angio-Seal / ek ProGlide gerekebilir.', 'Bailout: Apply manual compression or deploy a rescue device if wire access remains.')
          }
        ]
      },
      {
        id: 'trim', phase: 'knot',
        title: w('Her iki ipi cilt altında kes (Trim)', 'Trim both strands below the skin'),
        action: w('Kırmızı tetikle ipleri kes', 'Pull red trimming lever'),
        note: w('Her iki ip Trimmer\'a yüklenir, damar duvarına indirilir ve kırmızı kesme kolu çekilerek cilt altında temizce kesilir. Hemostaz tamamlandı.', 'Load both strands into the Suture Trimmer, advance down to the vessel wall, and pull the red lever to cut cleanly beneath the skin.')
      }
    ]
  },
  {
    id: 'preclose',
    name: w('Pre-close (Çift ProGlide · TAVI)', 'Pre-close (Dual ProGlide · TAVI)'),
    badge: w('>8F Art / >14F Ven', '>8F Art / >14F Vein'),
    summary: w(
      'Büyük çaplı TAVI/EVAR kılıfları (14–20F) için işlem başında iki ProGlide\'ın ±30° açıyla çapraz (X) yerleştirilip işlem sonunda sırayla kilitlenmesi.',
      'Large-bore TAVI/EVAR (14–20F) pre-closure: two ProGlide stitches placed at ±30° (11 & 1 o\'clock) before upsizing, then cinched and locked in order at case end.'
    ),
    phases: [
      { id: 'dev1', label: w('Cihaz 1 (11:00)', 'Device 1 (11:00)') },
      { id: 'dev2', label: w('Cihaz 2 (13:00)', 'Device 2 (1:00)') },
      { id: 'sheath', label: w('16F Kılıf', '16F Sheath') },
      { id: 'close', label: w('Sıralı Kapama', 'Close in Order') }
    ],
    steps: [
      { id: 'pc-flush', phase: 'dev1', title: w('Her iki cihazı yıka (Flush)', 'Flush both ProGlide devices'), action: w('2 cihazı hazırla & salinle yıka', 'Prepare & flush both devices'), note: w('8F üstü arteriyel (örn. TAVI) veya 14F üstü venöz işlemlerde 2 ProGlide işlem başında hazırlanır.', 'Prepare and flush two ProGlide/ProStyle devices at the start of >8F arterial (TAVI) or >14F venous procedures.') },
      { id: 'pc-swap1', phase: 'dev1', title: w('Cihaz 1\'i tel üzerinden yerleştir', 'Exchange sheath for Device 1'), action: w('Cihaz 1\'i ilerlet & teli al', 'Advance Device 1 & pull wire'), note: w('0.038" tel üzerinden ilk ProGlide tel çıkış portuna kadar alınır ve tel çıkarılır.', 'Backload Device 1 over a 0.038" wire to the exit port and remove the wire.') },
      { id: 'pc-mark1', phase: 'dev1', title: w('Cihaz 1: 45° canlı kan gelişi', 'Device 1: Advance to pulsatile bleed-back'), action: w('Marker kan gelişini gör', 'Confirm pulsatile marker bleed-back'), note: w('Saat 12 konumunda 45° açıyla canlı arteriyel kan gelişi doğrulanır.', 'Advance at 45° (12 o\'clock) until brisk pulsatile arterial bleed-back appears.') },
      {
        id: 'pc-turn1', phase: 'dev1',
        title: w('Cihaz 1\'i 30° döndür (Saat 11)', 'Turn Device 1 30° (11 o\'clock)'),
        action: w('30° sağa döndür (saat 11)', 'Rotate 30° laterally (11 o\'clock)'),
        note: w('İlk cihaz ~30° döndürülerek arteriyotominin ilk eksenine (saat 11) hizalanır.', 'Rotate Device 1 ~30° toward 11 o\'clock to set the first arm of the crossed X-closure.'),
        mistakes: [
          {
            id: 'overRotate60',
            label: w('Hata: 60° aşırı döndür', 'Mistake: Over-rotate to 60°'),
            title: w('60° Aşırı Rotasyon: Cihaz Gövdesi Zorlandı / Sıkıştı', '60° Over-Rotation: Shaft Torque & Separation Risk'),
            whatHappened: w('Cihazı 60° çevirmek ayak-iğne düzlemini damar duvarına dik bindirir; iğne bükülmesi, kaf ıskalaması veya cihaz sıkışması riski doğar.', 'Rotating to 60° torques the foot awkwardly across the arterial wall, causing needle deflection, cuff miss, or device entrapment.'),
            bailout: w('Kurtarma: Ateşlemeden önce açıyı 30°\'ye geri alın.', 'Bailout: Rotate back to 30° before lifting the foot or firing needles.')
          }
        ]
      },
      { id: 'pc-deploy1', phase: 'dev1', title: w('Cihaz 1\'i ateşle (1 → 2 → 3 → QuickCut → 4)', 'Deploy Device 1 (1 → 2 → 3 → QuickCut → 4)'), action: w('1. dikişi at & ayağı kapat', 'Deploy Stitch 1 & close foot'), note: w('30° açı bozulmadan kol 1 kaldırılır, duvara çekilir, piston 2-3 ateşlenir, QuickCut kesilir ve kol 4 indirilir.', 'Hold the 30° angle through Lever 1, wall contact, Plunger 2 & 3, QuickCut, and Lever 4.') },
      { id: 'pc-park1', phase: 'dev1', title: w('Sütür 1\'i klample ve hastanın sağına park et', 'Clamp & park Suture 1 on the right'), action: w('Sütür 1\'i kılıflı klemp ile park et', 'Park Suture 1 with shodded hemostat'), note: w('İki ip birlikte kılıflı (shodded) hemostatla tutulur, boşluğu alınır ve hastanın sağına (Sütür 1) park edilir: DÜĞÜM İNDİRİLMEZ.', 'Clamp both strands together with a shodded hemostat, take up slack, and park on the patient\'s right: DO NOT tighten yet.') },
      { id: 'pc-rewire1', phase: 'dev2', title: w('Cihaz 1\'i tel üzerinden çıkar', 'Re-wire & withdraw Device 1'), action: w('0.038" tel geçir & Cihaz 1\'i çıkar', 'Re-wire & remove Device 1'), note: w('Tel çıkış portundan 0.038" tel tekrar ilerletilir ve Cihaz 1 çıkarılır.', 'Re-wire through the exit port and withdraw Device 1 while keeping wire access.') },
      { id: 'pc-dev2', phase: 'dev2', title: w('Cihaz 2: Karşı yönde 30° döndür (Saat 13)', 'Device 2: Advance & rotate opposite 30° (1 o\'clock)'), action: w('Cihaz 2\'yi saat 13\'e çevir', 'Position Device 2 at opposite 30° (1 o\'clock)'), note: w('İkinci ProGlide aynı telden ilerletilir, canlı kan gelişi görülür ve karşı tarafa 30° (saat 13) çevrilir; böylece iki dikiş tam X oluşturur.', 'Backload Device 2, confirm bleed-back, and rotate 30° the opposite way (1 o\'clock) so the two stitches cross in an X.') },
      { id: 'pc-deploy2', phase: 'dev2', title: w('Cihaz 2\'yi ateşle & Sütür 2\'yi sola park et', 'Deploy Device 2 & park Suture 2 on the left'), action: w('2. dikişi at & sola park et', 'Deploy Stitch 2 & park on left'), note: w('İkinci dikiş atılır, ipler ikinci kılıflı klemp ile hastanın soluna (Sütür 2) park edilir.', 'Deploy Stitch 2 at 1 o\'clock and park its strands with a second shodded hemostat on the patient\'s left.') },
      { id: 'pc-sheath', phase: 'sheath', title: w('16F Büyük TAVI Kılıfını İlerlet', 'Advance the 16F Large-Bore Sheath'), action: w('16F kılıfı X-dikişlerin içinden geçir', 'Insert 16F sheath through open X-loops'), note: w('0.038" / stiff tel üzerinden 16F büyük kılıf, gevşek bırakılmış iki çapraz sütür halkasının ortasından geçirilerek TAVI işlemi yapılır.', 'Advance the 16F TAVI sheath smoothly through the center of both untightened crossed suture loops to perform the procedure.') },
      {
        id: 'pc-cinch', phase: 'close',
        title: w('İşlem Sonu: Kılıfı Çek & Düğüm 1 + 2\'yi İndir (KİLİTLEME!)', 'Case End: Remove Sheath & Advance Knots 1 & 2 (DO NOT LOCK!)'),
        action: w('Kılıfı çıkar, Düğüm 1 ve 2\'yi indir', 'Pull sheath, slide Knots 1 & 2 down'),
        note: w('Tel içeride bırakılır! Büyük kılıf çıkarılırken önce Düğüm 1\'in mavi rayı, hemen ardından Düğüm 2\'nin mavi rayı indirilir; kilit ipleri henüz çekilmez.', 'Keep the wire in! While withdrawing the 16F sheath, advance Knot 1 (blue rail) then Knot 2 (blue rail) without locking: confirming hemostasis while preserving wire bailout.'),
        mistakes: [
          {
            id: 'lockWithWire',
            label: w('Hata: Şimdi Düğüm 1\'i kilitle', 'Mistake: Lock Knot 1 while wire is in'),
            title: w('Tel Çıkmadan Kilitleme: Hemostaz Başarısız', 'Locked With Wire Inside: Rescue Access Compromised'),
            whatHappened: w('Tel içerideyken Düğüm 1 kilitlendi; kılıf çekildikten sonra kanama devam ederse tel çıkarıldığında arteriyotomi açık kalır.', 'Locking Knot 1 around the wire leaves a residual channel and prevents proper cinching after wire withdrawal.'),
            bailout: w('Kurtarma: Düğüm 2\'yi henüz kilitlemeden teli çıkarıp Düğüm 2\'yi sıkın; kanama sürerse 3. ProGlide / Angio-Seal ekleyin.', 'Bailout: Pull wire and firmly cinch Knot 2; if bleeding persists, place a 3rd suture or plug over the wire first.')
          }
        ]
      },
      {
        id: 'pc-lock', phase: 'close',
        title: w('Teli Çıkar → Önce Düğüm 1, Sonra Düğüm 2\'yi Kilitle & Kes', 'Pull Wire → Lock Knot 1 First, Then Knot 2 & Trim'),
        action: w('Teli al, Düğüm 1 → Düğüm 2 kilitle & kes', 'Pull wire, lock Knot 1 then Knot 2 & trim'),
        note: w('Kanama kontrolü sonrası tel çıkarılır; Düğüm 1 (ilk atılan) beyaz iple kilitlenir, ardından Düğüm 2 kilitlenir ve dört ip cilt altında kesilir.', 'Once bleeding is controlled, remove the wire, lock Knot 1 first (white strand), then lock Knot 2, and trim all four strands below the skin.'),
        mistakes: [
          {
            id: 'lockKnot2First',
            label: w('Hata: Önce Düğüm 2\'yi kilitle', 'Mistake: Lock Knot 2 first'),
            title: w('Ters Sıra: Düğüm 2 Önce Kilitlendi, Düğüm 1 Gevşek Kaldı', 'Wrong Order: Knot 2 Locked First, Tangling Knot 1'),
            whatHappened: w('İkinci atılan dikişi önce kilitlemek altta kalan Düğüm 1\'in sütür yolunu sıkıştırır ve Düğüm 1 tam oturamaz; kısmi kapama ve sızıntı oluşur.', 'Locking the later stitch first traps and tangles the deeper Knot 1 rail, preventing full apposition and causing persistent ooze.'),
            bailout: w('Kurtarma: Düğüm 1\'in mavi rayını nazikçe yeniden oturtmayı deneyin; sızıntı sürerse manuel bası veya ek kapama uygulayın.', 'Bailout: Gently re-cinch Knot 1 blue rail or apply sustained manual compression / supplemental closure.')
          }
        ]
      }
    ]
  },
  {
    id: 'angioseal',
    name: w('Angio-Seal VIP', 'Angio-Seal VIP'),
    badge: w('6–8F · Ankor + Kolajen', '6–8F · Anchor + Collagen'),
    summary: w(
      'Terumo Angio-Seal VIP: Damar içinde ~10 mm emilebilir polimer ankor + damar dışında ~6×4 mm sıkıştırılmış kolajen sünger ile sandviç kapatma (60–90 günde emilir).',
      'Terumo Angio-Seal VIP: Intravascular ~10 mm bioabsorbable anchor sandwiched against an extravascular ~6×4 mm compacted collagen sponge (absorbed in 60–90 days).'
    ),
    phases: [
      { id: 'locate', label: w('Derinlik Bul', 'Locate') },
      { id: 'anchor', label: w('Ankor Oturt', 'Anchor') },
      { id: 'seal', label: w('Kolajen & Kes', 'Seal') }
    ],
    steps: [
      { id: 'as-angio', phase: 'locate', title: w('Femoral anjiyogramı doğrula', 'Check the femoral angiogram'), action: w('CFA ponksiyon yerini onayla', 'Confirm safe CFA puncture'), note: w('Ponksiyonun femoral bifurkasyonun üstünde, inguinal ligamentin altında ve damar çapının ≥4 mm olduğu doğrulanır.', 'Confirm common femoral artery (CFA) puncture above the bifurcation, below the inguinal ligament, with lumen ≥4 mm.') },
      { id: 'as-snap', phase: 'locate', title: w('Lokatörü yerleştirme kılıfına kilitle', 'Snap the locator into the insertion sheath'), action: w('Referans işaretlerini hizala & kilitle', 'Align indicators & snap locator'), note: w('Lokatör ve yerleştirme kılıfı referans işaretleri hizalanarak kilitlenir (uçtan 1.5 cm geride kan giriş deliği bulunur).', 'Align the reference indicators and snap the arteriotomy locator into the insertion sheath (blood inlet hole sits 1.5 cm behind tip).') },
      { id: 'as-swap', phase: 'locate', title: w('Tel üzerinden kılıf değişimi', 'Swap over the Angio-Seal wire'), action: w('İşlem kılıfını çıkar & lokatörü tak', 'Swap procedure sheath for locator'), note: w('0.038" Angio-Seal teli ilerletilir, işlem kılıfı çıkarılır ve lokatör-kılıf tertibatı takılır.', 'Pass the 0.038" Angio-Seal wire, withdraw the procedure sheath, and insert the locator-sheath assembly.') },
      { id: 'as-depth', phase: 'locate', title: w('1.5 cm çalışma derinliğini bul', 'Find the 1.5 cm working depth'), action: w('Kan damlamasını bul → dur → tekrar başlat', 'Find drip → pull to stop → advance to restart'), note: w('İşaret yukarı, damla deliği aşağı: kan damlayana kadar ilerlet, durana kadar çek, tam yeniden başladığında (~1.5 cm içeride) dur ve cilt işaretini oku.', 'Indicator up, drip hole down: advance until blood drips, pull back until it stops, advance until it just restarts (~1.5 cm inside), and note the skin mark.') },
      { id: 'as-remove-loc', phase: 'locate', title: w('Kılıfı sabit tut, lokatör ve teli çıkar', 'Hold sheath still; remove locator & wire'), action: w('Lokatör ve teli birlikte çıkar', 'Withdraw locator and wire together'), note: w('Kılıf ciltteki derinlik işaretinde milim oynatılmadan tutulurken lokatör ve tel birlikte dışarı alınır.', 'Hold the insertion sheath strictly motionless at the skin mark while removing the locator and guidewire together.') },
      {
        id: 'as-insert', phase: 'anchor',
        title: w('Angio-Seal cihazını kılıfa tak (Klik sesi)', 'Insert the device until it snaps'),
        action: w('Kısa adımlarla ilerlet & kılıfa kilitle', 'Advance in short steps until snap'),
        note: w('Cihaz kısa hamlelerle kılıf içine itilir; kapak ile kılıf birbirine klik sesiyle kilitlenirken 10 mm ankor damar lümeninde açılır.', 'Advance the carrier tube in short strokes until the device sleeve snaps into the sheath cap, releasing the 10 mm anchor inside the CFA.'),
        mistakes: [
          {
            id: 'sheathSlide',
            label: w('Hata: Kılıf geri kaysın', 'Mistake: Let sheath slide back'),
            title: w('Kılıf Geri Kaydı: Ankor Damar Dışında Açıldı!', 'Sheath Slid Back: Anchor Deployed Extravascularly!'),
            whatHappened: w('Kılıf 1.5 cm derinlikten dışarı kaydığı için ankor lümen yerine damar duvarı / yağ dokusu içinde açıldı; tutunma sağlanamaz.', 'Because the sheath backed out of the lumen, the anchor deployed inside the tract/wall instead of the artery and cannot seal.'),
            bailout: w('Kurtarma: Sistemi çıkarın ve derhal manuel kompresyon uygulayın; ankor damar dışındadır.', 'Bailout: Remove the assembly and apply immediate manual compression.')
          },
          {
            id: 'forcePosterior',
            label: w('Hata: Dirence karşı zorla', 'Mistake: Force against resistance'),
            title: w('Zorlayıcı İtme: Ankor Arka Duvara Saplandı', 'Forced Advancement: Posterior Wall Impingement'),
            whatHappened: w('Kalsifik plak veya arka duvara dayanan kılıfı zorlamak ankoru arka intima içine gömer; diseksiyon veya tromboz riski oluşur.', 'Forcing the device against resistance drives the anchor into posterior plaque/wall, risking dissection or luminal thrombosis.'),
            bailout: w('Kurtarma: Zorlamayı durdurun, kılıfı hafifçe geri çekip açıyı düzeltin; ilerlemiyorsa cihazı bırakıp manuel bası yapın.', 'Bailout: Stop immediately, check angle/depth; abort closure and hold manual compression if resistance persists.')
          }
        ]
      },
      {
        id: 'as-set-anchor', phase: 'anchor',
        title: w('Ankoru kılıf ucuna oturt (Arka kilit)', 'Set the anchor to full rear lock'),
        action: w('Kapağı yavaşça arka kilide çek', 'Slowly pull cap back to rear lock'),
        note: w('Cihaz kapağı yavaşça geri çekilir; renkli bantlar göründükten sonra tam arka kilide (rear lock) oturur ve ankor yatay kilitlenir.', 'Pull the device cap back slowly until the colored indicator bands pass and it clicks into full rear lock, orienting the anchor flat.'),
        mistakes: [
          {
            id: 'fastCap',
            label: w('Hata: Hızla geri çek', 'Mistake: Yank cap back quickly'),
            title: w('Hızlı Çekme: Ankor Eğri Takıldı', 'Pulled Too Fast: Anchor Caught Crooked on Sheath Tip'),
            whatHappened: w('Kapağı hızla çekmek ankorun yatay dönmesine fırsat vermeden kılıf ucuna eğri sıkışmasına yol açar.', 'Yanking the cap back catches the anchor obliquely on the sheath tip instead of seating it flat.'),
            bailout: w('Kurtarma: Yavaşça tekrar ileri itip nazik geri çekmeyle düzeltin; düzelmiyorsa geri çekip manuel bası uygulayın.', 'Bailout: Gently re-advance slightly and pull back slowly; abort to manual compression if misaligned.')
          }
        ]
      },
      { id: 'as-pull-wall', phase: 'anchor', title: w('Ankoru ön damar duvarına çek', 'Pull the anchor flush against the front wall'), action: w('Kilitli sistemi dirence kadar çek', 'Withdraw locked unit to wall resistance'), note: w('Kilitli kılıf + cihaz trakt ekseninde yavaşça geri çekilir; ankor arterin ön iç duvarına yaslandığında net direnç hissedilir.', 'Withdraw the locked sheath and device slowly along the 45° tract until firm resistance shows the anchor is flush inside the front wall.') },
      { id: 'as-collagen', phase: 'seal', title: w('Kolajen süngeri açığa çıkar', 'Deploy the extravascular collagen'), action: w('Kılıfı ciltten çıkar (Clear stop görünsün)', 'Withdraw sheath clear of skin to expose clear stop'), note: w('Kılıf cilt dışına tamamen çekilince sıkıştırılmış kolajen arter dış yüzeyine bırakılır ve şeffaf durdurucu (clear stop) ortaya çıkar.', 'Continue withdrawing until the sheath clears skin, releasing the collagen sponge outside the arteriotomy and revealing the clear stop.') },
      {
        id: 'as-tamp', phase: 'seal',
        title: w('Sütürü gergin tut & kolajeni tamponla (Tamp)', 'Hold suture taut & tamp the collagen'),
        action: w('Sütürü ger & tamper tüpünü siyah işarete it', 'Hold suture taut & advance tamper to black mark'),
        note: w('Bir el sütürü sürekli gergin tutarken diğer el yeşil uçlu tamper tüpünü trakt boyunca aşağı iter; siyah sütür işareti görünür ve kanama durur.', 'Maintain steady tension on the suture while advancing the green-tipped tamper tube down the tract until firm resistance and the black suture marker appears.'),
        mistakes: [
          {
            id: 'tampNoTension',
            label: w('Hata: Sütürü tutmadan tamp yap', 'Mistake: Tamp without suture tension'),
            title: w('TEHLİKELİ HATA: Kolajen Arter Lümenine İtildi!', 'CRITICAL FAILURE: Collagen Pushed Intra-Arterially!'),
            whatHappened: w('Sütür gergin tutulmadığı için ankor ön duvardan ayrıldı ve tamper tüpü kolajen süngeri doğrudan femoral arter içine itti → akut arteriyel tromboz / oklüzyon riski!', 'Without counter-tension on the suture, the anchor dropped away from the wall and the tamper pushed collagen directly into the CFA lumen → high risk of acute occlusion!'),
            bailout: w('Kurtarma: Acil distal nabız/Doppler kontrolü ve gerekirse kontralateral anjiyografi / vasküler cerrahi konsültasyonu!', 'Bailout: Immediate distal pulse/Doppler check and urgent contralateral angiography / vascular surgery evaluation!')
          }
        ]
      },
      {
        id: 'as-cut', phase: 'seal',
        title: w('Sütürü siyah işaretin altından kes', 'Cut the suture below the black marker'),
        action: w('Clear stop kes, tamper al & cilt altında kes', 'Cut below clear stop, remove tamper & trim below black mark'),
        note: w('Önce clear stop altından kesilip tamper tüpü çıkarılır; ardından cilt bastırılıp emilmeyen siyah işaretin ALTINDAN kesilir. Ankor + kolajen 60–90 günde tamamen emilir.', 'Cut below the clear stop, twirl off the tamper tube, depress skin, and cut BELOW the non-absorbable black marker. Anchor and collagen bioabsorb in 60–90 days.'),
        mistakes: [
          {
            id: 'tampPastBlack',
            label: w('Hata: Siyah işareti geçerek tamp yap', 'Mistake: Keep tamping past black mark'),
            title: w('Aşırı Tamping: Ankor Deforme Oldu / Kolajen Parçalandı', 'Over-Tamping Past Black Mark: Anchor Deformed'),
            whatHappened: w('Siyah işareti geçecek kadar kuvvetli tamping yapmak ankoru büker, kolajeni ezer veya sütürü kopararak ani kanamaya yol açar.', 'Forceful tamping beyond the black marker deforms the anchor, splits the collagen plug, or snaps the suture.'),
            bailout: w('Kurtarma: Kanama gelişirse derhal manuel kompresyon uygulayın.', 'Bailout: Apply immediate manual compression if hemostasis fails.')
          }
        ]
      }
    ]
  },
  {
    id: 'manta',
    name: w('MANTA (14–18F · TAVI Plug)', 'MANTA (14–18F · TAVI Plug)'),
    badge: w('14–18F · Büyük Kılıf', '14–18F · Large-Bore'),
    summary: w(
      'Teleflex MANTA (14F/18F): TAVI sonrası tek aşamalı büyük kılıf kapatma: derinlik ölçümü (+1 cm), intraluminal toggle, ekstravasküler bovin kolajen ped ve radyoopak paslanmaz çelik kilit.',
      'Teleflex MANTA (14F/18F): Single-step large-bore TAVI closure using measured vessel depth (+1 cm), an intraluminal toggle, extravascular bovine collagen pad, and radiopaque stainless steel lock.'
    ),
    phases: [
      { id: 'depth', label: w('Derinlik Ölç', 'Depth') },
      { id: 'toggle', label: w('Toggle Aç', 'Toggle') },
      { id: 'lock', label: w('Yeşil Gerginlik & Kilit', 'Lock') }
    ],
    steps: [
      { id: 'm-depth', phase: 'depth', title: w('İşlem başında damar derinliğini ölç', 'Measure arteriotomy depth at case start'), action: w('8F derinlik lokatörü ile cm oku', 'Read skin-to-artery depth (e.g. 4.0 cm)'), note: w('TAVI öncesinde 8F MANTA derinlik lokatörü ile kan gelişi görülen santimetre okunur (ör. 4.0 cm). İmplantasyon hedefi ölçülen derinlik + 1.0 cm (5.0 cm) olacaktır.', 'Measure skin-to-artery depth with the 8F MANTA depth locator before upsizing (e.g., 4.0 cm). Target deployment depth is measured depth + 1.0 cm (5.0 cm).') },
      { id: 'm-exchange', phase: 'depth', title: w('TAVI kılıfını MANTA 18F kılıfıyla değiştir', 'Exchange TAVI sheath for MANTA 18F sheath'), action: w('Stiff telden MANTA kılıfını tak', 'Exchange over stiff wire for MANTA sheath'), note: w('TAVI sonunda stiff tel üzerinden MANTA kapatma kılıfı yerleştirilir, dilatatör çıkarılır ve kapatma ünitesi kılıfa klik sesiyle takılır.', 'At TAVI completion, exchange over the stiff wire for the MANTA sheath, remove the dilator, and snap the closure unit into the sheath.') },
      {
        id: 'm-pull-depth', phase: 'toggle',
        title: w('Ölçülen Derinlik + 1 cm\'e Çek & Toggle\'ı Aç', 'Withdraw to Depth + 1 cm & Release Toggle'),
        action: w('5.0 cm\'e çek & kolu 90° kaldır', 'Withdraw to 5.0 cm & lift lever 90°'),
        note: w('Kılıf-cihaz grubu 45° açıda hedef çizgiye (derinlik + 1 cm) çekilir ve elcikteki kol kaldırılarak intraluminal toggle damar içinde serbest bırakılır.', 'Withdraw the assembly at 45° to the predetermined depth + 1 cm mark, then lift the handle lever to release the intraluminal toggle inside the CFA.'),
        mistakes: [
          {
            id: 'mantaShallow',
            label: w('Hata: Çok yüzeye çekip aç', 'Mistake: Release toggle too shallow'),
            title: w('Yüzeysel Açma: Toggle Damar Dışında Açıldı!', 'Too Shallow: Toggle Deployed Outside Artery!'),
            whatHappened: w('Hedef derinlik + 1 cm yerine daha yüzeysel konumda toggle açıldığı için ayak damar dışında kaldı ve büyük 18F arteriyotomi kanar!', 'Releasing the toggle shallower than measured depth leaves the anchor outside the vessel, resulting in brisk large-bore hemorrhage!'),
            bailout: w('Kurtarma: Acil manuel/balon tamponadı (kontralateral crossover balon) ve gerekirse kaplı stent (covered stent)!', 'Bailout: Immediate manual/crossover balloon tamponade and covered-stent bailout if needed!')
          }
        ]
      },
      {
        id: 'm-pull-green', phase: 'lock',
        title: w('Yeşil Gerginlik Göstergesine Kadar Çek & Mavi Tamperi İt', 'Pull to Green Tension Indicator & Advance Blue Tamper'),
        action: w('Yeşil bölgeyi gör & çelik kilidi oturt', 'Pull to green indicator & seat steel lock'),
        note: w('Cihaz 45° açıda yeşil gerginlik göstergesi görünene dek geri çekilir; aynı anda mavi tamper tüpü aşağı itilerek bovin kolajen ped ve paslanmaz çelik radyoopak kilit arter duvarına sıkıştırılır.', 'Withdraw at 45° until the green tension gauge appears while advancing the blue tamper tube to lock the bovine collagen pad and radiopaque stainless steel lock flush onto the arteriotomy.'),
        mistakes: [
          {
            id: 'mantaDeep',
            label: w('Hata: Yeşil gösterge olmadan kilitle', 'Mistake: Lock without green tension'),
            title: w('Yetersiz Gerginlik: Gevşek Kilit / Pseudoanevrizma Riski', 'Insufficient Tension: Loose Lock & Pseudoaneurysm Risk'),
            whatHappened: w('Yeşil gerginlik bandına ulaşmadan çelik kilidi indirmek kolajen ped ile toggle arasında boşluk bırakır → kalıcı kanama veya psödoanevrizma.', 'Seating the steel lock without reaching the green tension zone leaves a gap between toggle and collagen pad → persistent bleeding or pseudoaneurysm.'),
            bailout: w('Kurtarma: Ek manuel kompresyon ve USG/anjiyografi ile hemostaz kontrolü.', 'Bailout: Apply sustained manual compression and confirm hemostasis via ultrasound/angiography.')
          }
        ]
      },
      { id: 'm-cut', phase: 'lock', title: w('Sütürü Cilt Altında Kes & Kontrol Et', 'Cut Suture Below Skin & Verify Flow'), action: w('Sütürü kes & hemostazı doğrula', 'Cut suture & verify hemostasis'), note: w('Hemostaz doğrulandıktan sonra tamper çıkarılır, sütür cilt altında kesilir. Küçük paslanmaz çelik kilit floroskopide gelecekteki ponksiyonlar için kalıcı radyoopak işaretçi olarak kalır (aynı noktaya tekrar girilmez).', 'Once dry, remove the tamper tube and cut the suture below skin. The tiny stainless steel lock remains as a permanent fluoroscopic landmark so future punctures avoid the exact site.') }
    ]
  },
  {
    id: 'fig8',
    name: w('Figure-of-8 (Sekiz Dikişi)', 'Figure-of-8 (Fellow\'s Stitch)'),
    badge: w('Venöz · Subkutan', 'Venous · Subcutaneous'),
    summary: w(
      'Büyük venöz kılıf (Mitraclip/LAAO/EPS) veya venöz pre-close sonrası yüzey sızıntısı için subkutan sekiz dikişi ve 3 sarımlı balıkçı düğümü.',
      'Supplemental subcutaneous figure-of-8 stitch with a 3-wrap fisherman\'s knot for large venous sheaths (TEER/LAAO/EPS) or persistent tract ooze.'
    ),
    phases: [
      { id: 'bites', label: w('Subkutan Geçişler', 'Bites') },
      { id: 'knot', label: w('Balıkçı Düğümü', 'Knot') },
      { id: 'down', label: w('Sık & Kes', 'Down') }
    ],
    steps: [
      {
        id: 'f8-caudal', phase: 'bites',
        title: w('Kaudal geçiş (Medialden laterale)', 'Caudal bite (medial to lateral)'),
        action: w('Ponksiyonun 5–10 mm altından geç', 'Take deep subcutaneous bite caudal to puncture'),
        note: w('Sızan venotominin 5–10 mm kaudalinden, 1–1.5 cm subkutan derinlikte (damarların yüzeyelinde!) medialden laterale ilk geçiş alınır.', 'Pass the curved needle 5–10 mm caudal to the puncture at 1–1.5 cm subcutaneous depth (strictly superficial to the femoral vessels), medial to lateral.'),
        mistakes: [
          {
            id: 'biteDeep',
            label: w('Hata: Daha derinden geç', 'Mistake: Take the bite deeper'),
            title: w('Çok Derin Geçiş: Femoral Ven / Arter Duvarı Delindi!', 'Too Deep: Vessel Wall Pierced!'),
            whatHappened: w('1.5 cm\'den derine inmek iğneyi doğrudan femoral ven veya arter duvarından geçirir → hematom, AV fistül veya daralma riski.', 'Diving deeper than 1.5 cm passes the needle through the femoral vein or artery wall, risking hematoma, AV fistula, or vessel constriction.'),
            bailout: w('Kurtarma: İğneyi geri çekip sütürü çıkarın, bası uygulayın ve daha yüzeysel subkutan plandan yeniden alın.', 'Bailout: Withdraw and remove the suture, hold pressure, and re-pass strictly in the subcutaneous plane.')
          },
          {
            id: 'biteShallow',
            label: w('Hata: Yüzeysel (sadece cilt) geç', 'Mistake: Take a shallow skin-only bite'),
            title: w('Çok Yüzeysel: Trakt Kapanmaz, Derin Hematom Birikir', 'Too Shallow: Skin-Only Pinch Fails to Compress Tract'),
            whatHappened: w('Yalnızca epidermisi yakalamak alttaki venöz traktı sıkıştırmaz; cilt yüzeyi kuru görünse de derin hematom büyür.', 'Catching only superficial skin fails to gather subcutaneous tissue over the venous tract, hiding an expanding deep hematoma.'),
            bailout: w('Kurtarma: Dikişi sökün ve 1–1.5 cm derinliğinde gerçek subkutan geçiş alın.', 'Bailout: Remove and re-place with a true 1–1.5 cm subcutaneous bite.')
          }
        ]
      },
      { id: 'f8-across', phase: 'bites', title: w('Ponksiyonun üstünden çapraz geç', 'Carry suture diagonally across puncture'), action: w('İpi kraniyal tarafa çapraz taşı', 'Cross diagonally to cranial side'), note: w('Sütür cilt üzerinden diyagonal olarak ponksiyonun kraniyal tarafına geçirilir.', 'Bring the suture diagonally across the skin over the puncture toward the cranial medial entry point.') },
      { id: 'f8-cranial', phase: 'bites', title: w('Kraniyal geçiş (Medialden laterale)', 'Cranial bite (medial to lateral)'), action: w('Ponksiyonun 5–10 mm üstünden geç', 'Take cranial subcutaneous bite'), note: w('Ponksiyonun 5–10 mm kraniyalinden, traktın yüzeyelinden medialden laterale ikinci subkutan geçiş alınır.', 'Take the second deep subcutaneous bite 5–10 mm cranial to the puncture, medial to lateral, creating the figure-of-8 cross.') },
      { id: 'f8-knot', phase: 'knot', title: w('3 Sarımlı Balıkçı Düğümü (Fisherman\'s Knot)', 'Tie the 3-wrap fisherman\'s knot'), action: w('3 kez sar & halkadan geçir', 'Wrap 3× & pass through loop'), note: w('İğnesiz uç, iğneli ucun etrafına 3 kez sarılır (üstten-alttan), ilk halkadan ve büyük halkadan geri geçirilerek kayan balıkçı düğümü hazırlanır.', 'Wrap the free tail 3× around the needle strand, pass it back under through the first loop and big loop, and snug the sliding fisherman\'s knot.') },
      { id: 'f8-down', phase: 'down', title: w('Düğümü ponksiyonun üstüne kaydır & sık', 'Slide knot down onto puncture & cinch'), action: w('Düğümü indir & traktı kapat', 'Slide knot down & compress tract'), note: w('Düğüm iğneli ip boyunca cilde kadar kaydırılır; sekiz şeklindeki çapraz gerginlik subkutan dokuyu venotomi üzerine toplayarak sızıntıyı keser.', 'Slide the knot down the needle strand onto the skin; the figure-of-8 cross gathers subcutaneous fat tightly over the tract, stopping ooze.') },
      { id: 'f8-trim', phase: 'down', title: w('İğneyi kes, pansuman yap (4–6 saat sonra alınır)', 'Cut needle off & dress (remove in 4–6 h)'), action: w('İğneyi kes & işlemi tamamla', 'Trim needle & dress site'), note: w('İğne kesilir, uçlar bırakılarak steril pansuman yapılır. Emilmeyen ipek/polyester dikiş birkaç saat (4–6 saat) sonra kolayca sökülür.', 'Cut off the needle, leave accessible tails, and dress. This temporary non-absorbable stitch is removed after 4–6 hours.') }
    ]
  }
]);

export const DEVICE_BY_ID = Object.freeze(
  Object.fromEntries(CLOSURE_DEVICES.map((d) => [d.id, d]))
);

export const UI_TEXT = Object.freeze({
  tr: {
    kicker: 'GİRİŞİMSEL KARDİYOLOJİ · 3B VASKÜLER KAPAMA & HATA SİMÜLATÖRÜ',
    heading: 'Vasküler Kapama Cihazları Stüdyosu',
    lead: 'ProGlide, TAVI Pre-close, Angio-Seal, MANTA ve Figure-of-8 tekniklerini kasık içi ve elcik senkronizasyonuyla adım adım uygulayın; damar içine girin ve 17 farklı hata senaryosunu deneyimleyin.',
    panelInside: '3B KASIK & DAMAR İÇİ',
    panelHands: '3B ELDEKİ CİHAZ (SENKRONİZE)',
    camCutaway: 'Kasık Kesiti',
    camIntraluminal: 'Damar İçi (End View)',
    camTop: 'Üstten (Cilt)',
    whatsInside: 'Vurgula (İçindekiler)',
    stepOf: (i, n) => `ADIM ${i} / ${n}`,
    undo: 'Geri',
    play: 'Oynat',
    pause: 'Duraklat',
    restart: 'Baştan',
    allSteps: 'Tüm Adımlar',
    expand: 'Genişlet',
    collapse: 'Daralt',
    mistakeHeader: 'NE YANLIŞ GİTTİ? (KOMPLİKASYON SİMÜLASYONU)',
    mistakeUndo: 'Hatayı Geri Al & Doğru Adıma Dön',
    bleedActive: 'Marker Portu: Pulsatil Kan Akışı',
    bleedStopped: 'Marker Portu: Akış Durdu (Duvar Teması)',
    safeZoneNote: 'Güvenli CFA Ponksiyonu: Femoral bifurkasyon üstü · İnguinal ligament altı · Lümen ≥4 mm · 45° giriş'
  },
  en: {
    kicker: 'INTERVENTIONAL CARDIOLOGY · 3D VASCULAR CLOSURE & FAILURE SIMULATOR',
    heading: 'Vascular Closure Devices Studio',
    lead: 'Master ProGlide, TAVI Pre-close, Angio-Seal, MANTA, and Figure-of-8 step by step with synchronized groin and handpiece 3D views, intraluminal End View camera, and 17 interactive mistake simulations.',
    panelInside: '3D INSIDE THE GROIN',
    panelHands: '3D DEVICE IN YOUR HANDS',
    camCutaway: 'Groin Cutaway',
    camIntraluminal: 'Inside Artery (End View)',
    camTop: 'Top View (Skin)',
    whatsInside: "What's inside (Highlight)",
    stepOf: (i, n) => `STEP ${i} OF ${n}`,
    undo: 'Undo',
    play: 'Play all',
    pause: 'Pause',
    restart: 'Restart',
    allSteps: 'All Steps',
    expand: 'Expand',
    collapse: 'Collapse',
    mistakeHeader: 'WHAT WENT WRONG? (COMPLICATION SIMULATION)',
    mistakeUndo: 'Undo Mistake & Return to Correct Step',
    bleedActive: 'Marker Port: Pulsatile Bleed-Back',
    bleedStopped: 'Marker Port: Stopped (Wall Contact)',
    safeZoneNote: 'Safe CFA Puncture: Above femoral bifurcation · Below inguinal ligament · Lumen ≥4 mm · 45° tract'
  }
});
