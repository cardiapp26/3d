// Heart Valves & TAVI 3D Procedure Simulator · bilingual clinical data, valve platforms & 8-step workflow.
// Plain ES module (no DOM / Three.js) so Node tests can verify every step, S-curve view, and risk calculation.

const w = (tr, en) => Object.freeze({ tr, en });

export const TAVI_CUSP_AZIMUTHS_DEG = Object.freeze({ NCC: 110, RCC: -10, LCC: 230 });

export const SHELL_TEXT = Object.freeze({
  tr: {
    title: 'Cardia · Kalp Kapakları & TAVI 3B İşlem Simülatörü',
    disclaimer: 'Eğitim amaçlı 3B kalp kapakları ve TAVI simülatörüdür; BT planlaması, cihaz kullanım kılavuzu (IFU) veya klinik kararın yerine geçmez.'
  },
  en: {
    title: 'Cardia · Heart Valves & TAVI 3D Procedure Simulator',
    disclaimer: 'Educational 3D heart valves and TAVI simulator; does not replace pre-procedural CT planning, device IFU, or clinical judgment.'
  }
});

export const VALVE_PLATFORMS = Object.freeze([
  {
    id: 'bev',
    name: w('Balonla Genişleyen (BEV · SAPIEN tipi)', 'Balloon-Expandable (BEV · SAPIEN type)'),
    short: w('BEV (Balon)', 'BEV (Balloon)'),
    frameHeightMm: 18,
    leafletLevel: 'intra-annular',
    recapturable: false,
    recommendedDepthMm: [2.0, 4.0],
    summary: w(
      'Kısa kobalt-krom kafes (18 mm), intra-annüler yaprakçık, 180/dk hızlı pacing altında balonla açılma; koroner erişimi kolay, yüksek radyal kuvvet.',
      'Short cobalt-chromium frame (18 mm), intra-annular leaflets, balloon-deployed under 180 bpm rapid pacing; easy coronary re-access and high radial force.'
    )
  },
  {
    id: 'sev',
    name: w('Kendiliğinden Genişleyen (SEV · Evolut tipi)', 'Self-Expanding (SEV · Evolut type)'),
    short: w('SEV (Nitinol)', 'SEV (Nitinol)'),
    frameHeightMm: 45,
    leafletLevel: 'supra-annular',
    recapturable: true,
    recommendedDepthMm: [3.0, 5.0],
    summary: w(
      'Uzun kum saati nitinol kafes (45 mm), supra-annüler yaprakçık (düşük gradiyent), %80\'e kadar geri toplanabilir; Cusp-Overlap görünümde komissüral hizalama kritik.',
      'Tall hourglass nitinol frame (45 mm), supra-annular leaflets (low gradient), recapturable up to 80% release; Cusp-Overlap depth & commissural alignment are key.'
    )
  }
]);

export const NATIVE_MORPHOLOGIES = Object.freeze([
  {
    id: 'tricuspid-as',
    name: w('Triküspit Kalsifik Aort Darlığı', 'Calcific Tricuspid Aortic Stenosis'),
    note: w('Üç kasp (LCC/RCC/NCC) kalsifik ve kalınlaşmış; simetrik anülüs, standart TAVI endikasyonu.', 'Three heavily calcified cusps (LCC/RCC/NCC); symmetric annulus, classic TAVI anatomy.')
  },
  {
    id: 'bicuspid-1',
    name: w('Biküspit Aort Kapağı (Sievers Tip 1 · L-R Rafe)', 'Bicuspid Aortic Valve (Sievers Type 1 · L-R Raphe)'),
    note: w('Kalsifik L-R rafesi asimetrik ekspansiyona ve paravalvüler kaçak (PVL) riskine yol açabilir; anülüs üstü ölçüm ve dikkatli boyutlandırma gerekir.', 'Calcified L-R raphe can induce asymmetric frame expansion and higher PVL risk; supra-annular sizing is critical.')
  },
  {
    id: 'bicuspid-0',
    name: w('Biküspit Aort Kapağı (Sievers Tip 0 · Rafesiz)', 'Bicuspid Aortic Valve (Sievers Type 0 · No Raphe)'),
    note: w('İki simetrik komissür ve eliptik orifis; koroner ostium yüksekliği ve komissüral hizalama özellikle önemlidir.', 'Two symmetric commissures with an elliptical orifice; coronary heights and commissural alignment require close attention.')
  }
]);

export const TAVI_STEPS = Object.freeze([
  {
    id: 'access-pigtail',
    phase: 'setup',
    title: w('Transfemoral Erişim & NCC Pigtail Kök Aortogramı', 'Transfemoral Access & NCC Pigtail Root Aortogram'),
    action: w('Pigtail\'i NCC\'ye oturt & koplanar bul', 'Seat pigtail in NCC & verify coplanar'),
    note: w('14–16F transfemoral kılıf yerleştirilir. Pigtail kateter non-koroner kasp (NCC) tabanına oturtulur ve BT S-eğrisinden hesaplanan 3-Kasp Koplanar / Kasp Örtüşme açıları doğrulanır.', 'Insert the 14–16F transfemoral sheath, seat a pigtail in the non-coronary cusp (NCC) nadir, and confirm the CT-derived 3-Cusp Coplanar and Cusp-Overlap projections.')
  },
  {
    id: 'cross-valve',
    phase: 'prep',
    title: w('Kalsifik Kapağı Geç & Stiff LV Teli Yerleştir', 'Cross Stenotic Valve & Place Stiff LV Wire'),
    action: w('AL1 ile kapağı geç & stiff tel koy', 'Cross valve & park stiff LV wire'),
    note: w('AL1 kateter ve düz tel ile daralmış aort kapağından sol ventriküle geçilir; ardından apeksi koruyan önceden şekillendirilmiş stiff tel (Safari/Confida) LV apeksine oturtulur.', 'Cross the stenotic orifice into the LV with an AL1 catheter and straight wire, then exchange for a preshaped stiff LV guidewire (Safari/Confida) resting smoothly in the LV apex.')
  },
  {
    id: 'bav',
    phase: 'prep',
    title: w('Balon Aort Valvüloplasti (BAV · Opsiyonel)', 'Balloon Aortic Valvuloplasty (BAV · Optional)'),
    action: w('Hızlı pacing ile BAV predilatasyon yap', 'Predilate valve under rapid pacing'),
    note: w('Ağır kalsifik veya biküspit kapaklarda 180/dk hızlı pacing altında BAV ile kalsifik komissürler aralanır ve taşıyıcı sistemin geçişi kolaylaştırılır.', 'In heavily calcified or bicuspid valves, brief BAV under 180 bpm rapid pacing cracks fused commissures and facilitates smooth delivery-system crossing.')
  },
  {
    id: 'position',
    phase: 'deploy',
    title: w('Protezi Anüler Düzleme Hizala', 'Align Prosthesis at the Annular Plane'),
    action: w('İmplantasyon derinliğini hizala', 'Align target implantation depth'),
    note: w('BEV için 3-Kasp Koplanar (LAO 12° CAU 10°), SEV için membranöz septumu açığa çıkaran Kasp Örtüşme (RAO 16° CAU 24°) görünümünde hedef derinlik (3 mm) ayarlanır.', 'Position to target depth (~3 mm) using 3-Cusp Coplanar (LAO 12° CAU 10°) for BEV or Cusp-Overlap (RAO 16° CAU 24°) to elongate the LVOT and membranous septum for SEV.')
  },
  {
    id: 'partial-deploy',
    phase: 'deploy',
    title: w('Kısmi Açma & Hızlı Pacing (180/dk)', 'Partial Release & Rapid Pacing (180 bpm)'),
    action: w('Hızlı pacing başlat / %80 aç', 'Start rapid pacing / 80% release'),
    note: w('SEV %80 açıldığında geri toplanabilirlik sınırındadır (depth & hemodinami kontrol edilir, gerekirse yeniden konumlandırılır). BEV\'de 180/dk pacing ile nabız basıncı düşürülerek balon şişirmeye geçilir.', 'SEV at 80% release is at the point of no recapture (verify depth & hemodynamics, recapture if needed). For BEV, 180 bpm rapid pacing drops pulse pressure to stabilize balloon inflation.')
  },
  {
    id: 'full-deploy',
    phase: 'deploy',
    title: w('Tam İmplantasyon: Kalsifik Yaprakçıklar Sinüslere İtilir', 'Full Deployment: Native Cusps Pushed Aside'),
    action: w('Kapağı tam aç', 'Fully deploy the prosthesis'),
    note: w('Protez tam genişler; doğal kalsifik yaprakçıklar Valsalva sinüslerine doğru itilirken yeni perikardiyal yaprakçıklar anında çalışmaya başlar. Koroner ostium açıklığı ve LVOT derinliği kontrol edilir.', 'The frame expands fully, pinning calcified native leaflets toward the sinuses of Valsalva while the new pericardial leaflets immediately take over. Verify coronary clearance and LVOT depth.')
  },
  {
    id: 'post-eval',
    phase: 'finish',
    title: w('Kontrol Aortogram, PVL & İleti Sistemi Değerlendirmesi', 'Completion Aortogram, PVL & Conduction Check'),
    action: w('Sonuç aortogram & hemodinami kontrolü', 'Run completion aortogram & hemodynamics'),
    note: w('Ortalama gradiyent 52 → 8 mmHg düşer. Kök enjeksiyonuyla paravalvüler kaçak (PVL), koroner akım ve membranöz septumdaki His/LBB basısı (EKG PR/QRS uzaması) değerlendirilir.', 'Mean gradient drops from ~52 to ~8 mmHg. Root aortography checks paravalvular leak (PVL) and coronary flow, while ECG monitors PR/QRS widening from His/LBB compression.')
  },
  {
    id: 'complete',
    phase: 'finish',
    title: w('İşlem Tamamlandı · Protez İçi & 4 Kapak İncelemesi', 'Procedure Complete · Inside-Valve & 4-Valve Inspection'),
    action: w('Taşıyıcıyı çek & kapağın içine gir', 'Withdraw delivery & inspect inside valve'),
    note: w('Taşıyıcı sistem çıkarıldı. Şimdi "Protez İçi" kamerayla yeni perikardiyal yaprakçıkların açılıp kapanmasını veya "4 Kapak" görünümüyle aortik-mitral perde ve diğer kapaklarla ilişkisini inceleyebilirsiniz.', 'Delivery system withdrawn. Use "Inside Prosthesis" to inspect beating pericardial leaflets and coronary clearance, or "All 4 Valves" to explore the aortic-mitral curtain and fibrous skeleton.')
  }
]);

export const FOUR_VALVE_NOTES = Object.freeze([
  { id: 'aortic', color: '#f59e0b', name: w('Aort Kapağı (LCC/RCC/NCC)', 'Aortic Valve (LCC/RCC/NCC)'), detail: w('Fibröz iskeletin merkezinde; RCC–NCC altında membranöz septum & His demeti yer alır.', 'Centerpiece of the fibrous skeleton; membranous septum & His bundle lie right beneath RCC–NCC.') },
  { id: 'mitral', color: '#38bdf8', name: w('Mitral Kapak & Aortik-Mitral Perde', 'Mitral Valve & Aortic-Mitral Curtain'), detail: w('Anterior mitral yaprakçık (AML) LCC ve NCC tabanıyla fibröz devamlılık (aortik-mitral perde) oluşturur; derin TAVI AML hareketini etkileyebilir.', 'Anterior mitral leaflet (AML) shares fibrous continuity (aortic-mitral curtain) with LCC & NCC; overly deep TAVI can impinge on AML motion.') },
  { id: 'tricuspid', color: '#34d399', name: w('Triküspit Kapak (Septal/Anterior/Posterior)', 'Tricuspid Valve (Septal/Anterior/Posterior)'), detail: w('Septal yaprakçık membranöz septuma komşudur; Koch üçgeni ve AV düğüm hemen posteromedialdedir.', 'Septal leaflet borders the membranous septum; the triangle of Koch and AV node sit just posteromedially.') },
  { id: 'pulmonary', color: '#a78bfa', name: w('Pulmoner Kapak (RVOT)', 'Pulmonary Valve (RVOT)'), detail: w('Aort kökünün anterior-solunda ve ortogonal düzlemde konumlanır; LCC/RCA çıkışı ile yakın komşudur.', 'Positioned anterior-left and orthogonal to the aortic root, adjacent to the left/right coronary sinuses.') }
]);

export const UI_TEXT = Object.freeze({
  tr: {
    kicker: 'YAPISAL KALP · 4 KAPAK ANATOMİSİ & TAVI 3B SİMÜLATÖRÜ',
    heading: 'Kalp Kapakları & TAVI İşlem Stüdyosu',
    lead: 'Kalsifik triküspit/biküspit aort darlığında BEV ve SEV TAVI prosedürünü adım adım uygulayın; 3-Kasp Koplanar ve Kasp Örtüşme S-eğrisini yönetin, protez içine girin ve 4 kapak fibröz iskelet ilişkisini inceleyin.',
    morphLabel: 'Doğal Kapak Morfolojisi',
    depthLabel: 'İmplantasyon Derinliği',
    msLabel: 'Membranöz Septum (MS)',
    lcaLabel: 'LCA Ostium Yüksekliği',
    commAlign: 'Komissüral Hizalama',
    panel3d: '3B AORT KÖKÜ, KAPAKLAR & PROTEZ',
    panelFluoro: 'TAVI FLOROSKOPİ & KOPLANAR S-EĞRİSİ',
    camCut: 'Aort Kökü Kesit',
    camInside: 'Protez İçi (End View)',
    camLvot: 'LVOT / İleti Bakışı',
    camAllValves: '4 Kapak & Perde',
    toggleAllValves: '4 Kapak Katmanı',
    toggleConduction: 'His / LBB İleti',
    beatToggle: 'Kalp Atımı',
    viewCoplanar: '3-Kasp Koplanar',
    viewOverlap: 'Kasp Örtüşme (LCC/RCC)',
    sCurveSlider: 'S-Eğrisi C-Arm Açısı',
    expand: 'Genişlet',
    collapse: 'Daralt',
    stepOf: (i, n) => `ADIM ${i} / ${n}`,
    undo: 'Geri',
    play: 'Oynat',
    pause: 'Duraklat',
    restart: 'Baştan',
    allSteps: 'Tüm Adımlar (8)',
    riskPpi: 'Kalıcı Pil / LBB Riski',
    riskCoro: 'Koroner Obstrüksiyon / Erişim',
    riskPvl: 'Paravalvüler Kaçak (PVL)',
    hemoGrad: 'Ort. Gradiyent / AVA',
    pacingBadge: 'HIZLI PACING · 180/dk',
    valvesSectionTitle: '4 Kalp Kapağı & Fibröz İskelet İlişkisi',
    riskLow: 'Düşük',
    riskMod: 'Orta',
    riskHigh: 'Yüksek',
    pvlNone: 'Yok / Eser',
    pvlMild: 'Hafif',
    pvlMod: 'Orta (Dikkat)'
  },
  en: {
    kicker: 'STRUCTURAL HEART · 4-VALVE ANATOMY & 3D TAVI SIMULATOR',
    heading: 'Heart Valves & TAVI Procedure Studio',
    lead: 'Simulate BEV and SEV transfemoral TAVI step by step in calcific tricuspid or bicuspid aortic stenosis, drive the live 3-Cusp Coplanar & Cusp-Overlap S-curve, fly inside the prosthesis, and inspect all 4 heart valves.',
    morphLabel: 'Native Valve Morphology',
    depthLabel: 'Implantation Depth',
    msLabel: 'Membranous Septum (MS)',
    lcaLabel: 'LCA Ostial Height',
    commAlign: 'Commissural Alignment',
    panel3d: '3D AORTIC ROOT, VALVES & PROSTHESIS',
    panelFluoro: 'TAVI FLUOROSCOPY & COPLANAR S-CURVE',
    camCut: 'Aortic Root Cutaway',
    camInside: 'Inside Prosthesis',
    camLvot: 'LVOT / Conduction View',
    camAllValves: 'All 4 Valves & Curtain',
    toggleAllValves: '4-Valve Layer',
    toggleConduction: 'His / LBB Tract',
    beatToggle: 'Cardiac Cycle',
    viewCoplanar: '3-Cusp Coplanar',
    viewOverlap: 'Cusp Overlap (LCC/RCC)',
    sCurveSlider: 'S-Curve C-Arm Angle',
    expand: 'Expand',
    collapse: 'Collapse',
    stepOf: (i, n) => `STEP ${i} OF ${n}`,
    undo: 'Undo',
    play: 'Play',
    pause: 'Pause',
    restart: 'Restart',
    allSteps: 'All Steps (8)',
    riskPpi: 'Pacemaker / LBB Risk',
    riskCoro: 'Coronary Obstruction / Access',
    riskPvl: 'Paravalvular Leak (PVL)',
    hemoGrad: 'Mean Gradient / AVA',
    pacingBadge: 'RAPID PACING · 180 bpm',
    valvesSectionTitle: '4 Cardiac Valves & Fibrous Skeleton Relationship',
    riskLow: 'Low',
    riskMod: 'Moderate',
    riskHigh: 'High',
    pvlNone: 'None / Trace',
    pvlMild: 'Mild',
    pvlMod: 'Moderate (Caution)'
  }
});
