import { RVOT_SEGMENT_TEXT } from './rvot-segments.js';
const site = (name, anatomy, ecg, recording, caution) => ({ name, anatomy, ecg, recording, caution });
export const VES_TEXT = {
  tr: {
    tab: 'PAC / VES lokalizasyonu', practice: 'Alıştırma: PAC / VES kaynağı →', heading: 'VES · EKG’den anatomiye',
    intro: 'Ventriküler ekstrasistolün olası kaynak bölgesini oku; anatomik haritayı ve aynı bölgenin lokal kayıtlarını birlikte incele.',
    pages: { loc: 'Görsel lokalizasyon', recordings: 'Anatomi ve kayıtlar' },
    nav: 'VES çalışma sayfaları', map: 'Bölge atlası', base: 'BAZAL / KAPAK DÜZLEMİ', root: 'AORT KÖKÜ (AÇIK)', rvot: 'RVOT (AÇIK)', segments: RVOT_SEGMENT_TEXT.tr.view, rvotSeg: RVOT_SEGMENT_TEXT.tr, chambers: 'VENTRİKÜLER KESİT',
    rvotColumns: ['ant. serbest', 'post. serbest', 'post. septum', 'ant. septum'], rvotPa: 'PA · kapak üstü', rvotFree: 'SERBEST DUVAR', rvotSeptum: 'SEPTUM',
    rvotFreeCue: 'QRS ≥ 140 ms, inferiorda çentik,', rvotFreeCue2: 'V3 R/S ≤ 1 (Dixit 2003)', rvotHisCue: 'His bölgesine doğru:', rvotHisCue2: 'V1 QS, III negatif (Park 2012)',
    v1Gradient: 'Önden arkaya: V1’de R büyür, prekordiyal geçiş erkene kayar', v1Stations: ['RVOT ön', 'RVOT arka', 'His', 'RCC', 'R-L', 'LCC', 'AMC', 'summit · MA'], v1Ant: 'ANT', v1Post: 'POST',
    frontalQuadrants: ['inf · DI +', 'inf · DI −', 'sup · LBBB', 'sup · RBBB'],
    frontal: 'Frontal vektör', frontalNote: 'Vektörün izdüşümü; ekstremite derivasyonlarındaki işaretler EKG ile aynıdır.',
    v1Principle: 'V1 ilkesi', v1PrincipleSites: ['TA lateral', 'bazal septum (RV)', 'MA lateral'], v1PrincipleLegend: 'V1’e yaklaşan aktivasyon R, uzaklaşan QS yazar',
    rootRing: 'sanal bazal halka', rootMembranous: 'membranöz septum', rootFascicle: 'aort altı LAF dalı', rootMitral: 'aorto-mitral perde',
    mapNote: 'Dört şematik görünüm; RVOT pulmoner kapağın altından açılmıştır (kolonlar duvara, satırlar kapaktan uzaklığa göre). Açık aort kökü L-N komissüründen açılmış ve lümenden bakılmıştır: kaynak yaprakçıklar değil, interleaflet üçgenler (ILT) ve sinüs tabanındaki kastır. Bazal şemada hasta sağı soldadır; 3D görünüm cerrah bakışıdır (atriyumlar kaldırılmış, hasta sağı sağda). Numarayı seçmek sentetik örneği yükler. Sarı: seçilen örnek; mavi: EKG ile uyumlu aday bölgeler. Koordinatlar 3D atlasa kayıtlı değildir.',
    example: 'Öğretim örneği', manual: 'Elle EKG okuma', reset: 'Ölçütleri temizle', next: 'Sıradaki ölçüt', result: 'Olası bölgeler',
    pending: 'II ve III polaritesiyle başla; basamaklar aks, DI, aVL, V1, geçiş ve V6 sırasıyla ilerler.', unresolved: 'Bu örüntü burada güvenilir biçimde daraltılamıyor. Daha geniş anatomik değerlendirme gerekir.',
    conflict: 'V1 morfolojisi ile prekordiyal konkordans çelişiyor. Seçimleri düzelt; anatomik sonuç verilmez.',
    scrollHint: 'Şeridi yatay kaydırarak diğer derivasyonları ve zaman çizgisini incele.',
    overlap: 'EKG bölgeyi düşündürür; odağı veya ablasyon hedefini kanıtlamaz. Yakın yapılar aynı örüntüyü verebilir.',
    manualEcg: 'Elle girilen ölçütler için kayıt üretilmez. Haritadan bölge seçerek etiketli öğretim örneğini aç.',
    synthetic: 'Sentetik öğretim verisi. EKG genlikleri göreli; süre ms. Hasta kaydı veya tanı aracı değildir.',
    decision: 'Okuma izi', scar: 'Yapısal kalp hastalığı / skar', scarNote: 'Skarda yüzey QRS’si çıkışı gösterir; kritik istmus veya odağı tek başına belirlemez. Bu daraltma idiopatik VES için tasarlanmıştır.',
    selected: 'Seçilen anatomik örnek', noSelected: 'Kayıt için anatomik örnek seç.', openRecord: 'Bu bölgenin kayıtlarını aç',
    anatomy: 'Anatomik komşuluk', ecg: 'EKG ipucu', record: 'Lokal kayıt okuması', caution: 'Sınır / komşu yapı',
    inputNames: { axis: '01 · II ve III polaritesi', leadI: '02 · I polaritesi', avl: '03 · aVL', v1: '04 · V1 QRS morfolojisi', transition: '05 · Prekordiyal R/S geçişi', v6: '06 · V6 R/S', width: '07 · QRS süresi' },
    stepSites: { posteriorRvot: 'Posterior RVOT', rcc: 'Sağ koroner sinüs (RCC)', tvFree: 'Trikuspit serbest duvar', tvSeptum: 'Trikuspit septum', parahis: 'Para-Hisian', anteriorRvot: 'Anterior RVOT', lcc: 'Sol koroner sinüs (LCC, V1 çentikli)', summit: 'LV summit (psödo-delta)', amc: 'Aorto-mitral devamlılık (V1 qR)', topMv: 'Mitral anülüs üstü (V1 R veya Rsr′)', apm: 'Anterolateral papiller kas (V1 R, Rsr′ veya qR)', laf: 'LAF (V1 rsR′, dar QRS)', mb: 'Moderatör bant', crux: 'Kardiyak crux (inferiorda QS, psödo-delta)', inferiorMv: 'İnferior mitral anülüs (V1 R veya Rsr′)', ppm: 'Posteromedial papiller kas (V1 R, Rsr′ veya qR)', lpf: 'LPF (V1 rsR′, dar QRS)', lateralTv: 'Lateral trikuspit (V1 rS, V4-V5 geçiş)', lateralMv: 'Lateral mitral anülüs (V6 R/S > 1)' },
    options: { lbbb: 'QS · LBBB benzeri', rs: 'rS · S baskın', rbbb: 'R baskın · RBBB benzeri', qr: 'qR · başlangıç Q', inferior: 'II + / III +', superior: 'II − / III −', 'disc-ii': 'II + / III −', 'disc-iii': 'II − / III +', r: 'R veya r', gt: 'R/S > 1', lt: 'R/S < 1', early: 'V2', v3: 'V3', late: '≥ V4', positive: 'Pozitif', negative: 'Negatif', biphasic: 'Bifazik', narrow: '< 130 ms', wide: '≥ 130 ms' },
    transitionOptions: { positive: 'V1 · RBBB benzeri', negative: 'Negatif konkordans' },
    hints: {
      v1: 'Morfoloji, kaynak tarafına ilk ipucu. R dalgası önden arkaya büyür: anterior RVOT QS, posterior RVOT ve RCC küçük r, LCC/AMC belirgin R, mitral anülüs RBBB benzeri. qR veya rS tek başına kesin odağı göstermez.',
      axis: 'İnferior aks çıkış yolları ve üst anüler bölgeleri; superior aks RV/crux (LBBB) veya LV inferior yapıları (RBBB); II ile III uyumsuzluğu lateral trikuspit, moderatör bant, para-His (II+) veya lateral mitral, APM (III+) düşündürür (Enriquez 2019).',
      avl: 'Yalnız inferior aks ve pozitif DI dalında: negatif aVL RVOT/RCC, aVL’de herhangi bir R veya r trikuspit veya para-His lehine.',
      v6: 'RBBB benzeri superior akslı VES’te: V6 R/S > 1 inferior mitral anülüs, < 1 posteromedial papiller kas veya LPF lehine.',
      transition: 'V1’de R baskınsa algoritma V1 grubunu kullanır. Sonraki R→S değişimi ayrıca değerlendirilir. Diğer örneklerde ilk kalıcı R ≥ S geçişini bul; sinüs ritmiyle karşılaştır. V3’ten önce sol çıkış yolu veya septal yapılar, V4 ve sonrası RVOT veya trikuspit anülüs olasılığı artar; V3’te RVOT ve LVOT örtüşür (V2 oranı).',
      leadI: 'İnferior aksta DI kaynağın orta hattın sağında (pozitif) mı solunda (negatif) mı olduğunu ayırır (Enriquez 2019). RVOT’ta DI posteriorda pozitif, anteriorda negatif; aort sinüslerinde DI R sağ, S sol sinüs lehine.',
      width: 'Dar RBBB benzeri QRS fasiküler kaynağı destekleyebilir. 130 ms burada öğretim ayrımıdır; bağımsız tanı eşiği değildir.'
    },
    ratio: 'V3 geçişinde V2 oranı', formula: '[R / (R + |S|)]VES ÷ [R / (R + |S|)]sinüs',
    ratioNote: 'LBBB benzeri morfoloji, inferior aks ve V3 geçişi için yardımcı ölçüt. Aynı derivasyon yerleşiminde VES ve sinüs QRS’sini ölç. Eşik anatomik hedef göstermez.',
    amplitude: { pvcR: 'VES V2 R (mV)', pvcS: 'VES V2 |S| (mV)', sinusR: 'Sinüs V2 R (mV)', sinusS: 'Sinüs V2 |S| (mV)' },
    ratioStatus: { outside: 'Bu örüntüde uygulanmaz.', missing: 'Dört genliği gir.', invalid: 'Geçersiz oran. VES R + |S| ve sinüs R pozitif, hesaplanan oran sonlu olmalı.', rvot: '< 0,60: RVOT lehine yardımcı bulgu.', lvot: '≥ 0,60: LVOT lehine yardımcı bulgu.' },
    position: 'Örnekleme konumu', positions: { near: 'Bölge yakınında', adjacent: 'Komşu nokta', remote: 'Uzak nokta' },
    monitor: 'VES aktivasyon kaydı', ref: 'QRS başlangıcı = 0 ms', local: 'Lokal V − QRS', purkinje: 'Purkinje − QRS',
    uni: 'Unipolar morfoloji', time: 'QRS başlangıcına göre zaman (ms)',
    recordNote: 'Bipolar lokal V başlangıcını yüzey QRS başlangıcıyla karşılaştır. Unipolarda QS merkezden uzaklaşan dalgayı destekler; −dV/dt aktivasyon zamanını okumaya yardım eder. QS tek başına odağı kanıtlamaz. Sayılar tasarlanmıştır; bir ablasyon başarı eşiği değildir.',
    catheterNote: 'ABL, seçilen bölgedeki hareketli örnekleme elektrodudur. His, RVOT, LVOT ve distal CS şematik referans kanallarıdır. P işareti yalnız Purkinje örneklerinde çizilir; fasiküler reentry tanısı koydurmaz.',
    channel: { his: 'His ref.', rvot: 'RVOT ref.', lvot: 'LVOT ref.', cs: 'CS distal', abl: 'ABL bipolar', uni: 'ABL unipolar' },
    sources: 'Kaynaklar ve yöntem', sourceNote: 'Easy PVC’den okuma sırası esinlenmiştir. Bölge daraltması Enriquez ve ark. (Heart Rhythm 2019, Şekil 3) basamaklı EKG yaklaşımının bu sayfadaki bulgulara indirgenmiş uygulamasıdır; EASY-PVC’nin doğrulanmış algoritması veya performansı olarak sunulmaz. EASY-PVC yayını ESC kongre özetidir. Haritalar ve kayıtlar özgün sentetik çizimlerdir. Aort kökü, ILT, sinüs komşulukları ve ventrikülo-infundibular kıvrım John ve ark. (Heart Rhythm 2026) derlemesine göre çizildi. Kesitteki V1 ilkesi bir Kagawa ECG, frontal vektör çizimi bir M. Didenko eğitim slaytından uyarlanmıştır. RVOT alt bölgeleri, DI ve V1 R dalgası gradyanı kullanıcının sağladığı “Outflow VT” sunumunda (On YK, Samsung Medical Center, 2017) özetlenen Dixit 2003, Asirvatham 2009 ve Park 2012 çalışmalarına dayanır. Kaynak şekilleri kopyalanmadı. RVOT segment görünümü Miyazaki ve ark. (JACC Case Rep 2026, RVOT bölüm 1) ve Aronis (aynı sayı, editoryal) çalışmalarından özetlenmiştir.',
    sites: {
      'rvot-septal': site('RVOT septal', 'Pulmoner kapak altında posterior septal RVOT; ventrikülo-infundibular kıvrımla sağ aort sinüsünden ayrılır, aradaki doku fibröz ve kas uzantıları içerebilir.', 'LBBB benzeri QRS, inferior aks, geç geçiş; posterior septumda DI pozitif ve V1’de küçük r. EKG özellikleri sağ sinüs kaynağından güvenilir ayırmaz.', 'Lokal RV V’si QRS’den önce. Sağ sinüs kaynaklarında posterior RVOT neredeyse eş zamanlı aktive olur; ablasyon geçici baskılıyorsa sağ sinüsü haritala.', 'Posterior septal RVOT en erken görünse bile kaynak sağ sinüs çevresindeki kas olabilir; aktivasyon zamanlaması ve pace map ayırmada sınırlıdır.'),
      'rvot-free': site('RVOT serbest duvar', 'Anterior RV çıkış yolunun serbest duvar tarafı, pulmoner kapak altı; RVOT’un sola ve öne bakan kısmı.', 'İnferior aks, V1 QS ve geç geçiş; anteriorda DI negatif veya izoelektrik, III > II. Serbest duvar: QRS ≥ 140 ms, inferiorda çentik, V3 R/S ≤ 1.', 'Yakın ABL’de erken lokal V; uzak noktada daha geç aktivasyon ve rS örneği.', 'Kriterler RVOT serilerinden; çentik ve QRS genişliği tek tek kesin değildir. Pulmoner kapak üstü odaklarda da III > II görülebilir.'),
      'lvot-cusp': site('Aort sinüsleri / ILT', 'Sağ ve sol sinüs arasındaki interleaflet üçgen (ILT) ile sinüs tabanını destekleyen LV kası. Yaprakçıklar fibröz ve endotelle kaplıdır, aritmi kaynağı değildir; “aortic cusp” terimi yanlış kullanımdır.', 'R/L ILT: LBBB benzeri QRS, inferior aks, R/S geçişi V3 veya öncesi (sinüs ritmiyle karşılaştır). V2’den V3’e ani geçiş ve V1 negatif dalgasında çentik R/L ILT ile LV summit çıkışını düşündürebilir; aynı qrS veya çentikli QS paterni RVOT, LCC ve RCC kaynaklarında da görülebilir. LCC’de V1 çoğu kez çok fazlı (M/W), RCC’de geniş küçük r.', 'ILT potansiyelleri VES’te ventrikül aktivasyonundan 30-40 ms önce gelebilir; sinüs ritminde izoelektrik aralıkla geç potansiyel görülebilir. Kateter stabilitesi ve temas bu kaydı zorlaştırır.', 'Koroner ostiumlar ortalama 15-17 mm yukarıdadır ve ILT ile ilişkili değildir; anomali olasılığı için ICE veya kök anjiyografisi düşünülür. Çıkış ILT’den uzakta, subaortik endokardda veya epikardda olabilir.'),
      'lv-summit': site('LV summit', 'LAD ve LCx arasında superior LV epikardiyal bölgesi; GCV/AIV komşuluğu. ILT kas uzantıları summit’e girebilir.', 'İnferior aks, RBBB veya LBBB benzeri morfoloji ve erken geçiş görülebilir; V2-V3 ani geçiş ILT kaynaklı summit çıkışında da görülür.', 'GCV veya proksimal AIV erken aktivasyon kaydedebilir, ama ven bir kateter kanalıdır. Epikardiyal erken çıkış ILT ve çevre sinüslerin dikkatli haritalanmasını gerektirir.', 'GCV’den ablasyon diagonal dalı zedeleyebilir; ILT’den ablasyon çoğu zaman etkili ve daha düşük risklidir. Distal CS kanalı GCV/AIV kaydı değildir.'),
      'para-his': site('Para-Hisian septum', 'Membranöz septum ve His demeti komşuluğundaki ventriküler doku. Non-koroner sinüs interatriyal septum ve membranöz septumun üstündedir; posterior bazal RV’nin küçük bir kısmı bu sinüsün önüne tutunabilir.', 'QRS 125 ms, V1 QS (aktivasyon V1’den uzaklaşır), inferior aks, III düşük amplitüdlü; negatif III His bölgesini düşündürür (Park 2012). RV His bölgesinde erken aktivasyon; EKG tek başına His yakınlığını kanıtlamaz.', 'His referansındaki erken V ile lokal ABL V’sini ayır; işaretli V, His H potansiyeli değildir. NC veya sağ sinüs, His bölgesi erken olan VES’lerde aktivasyon az geç olsa bile hedef olabilir.', 'His/AV ileti sistemi komşuluğu; bölge seçimi güvenli ablasyon hedefi anlamına gelmez. Sinüs içi ablasyonda AV blok nadirdir ama bildirilmiştir.'),
      tricuspid: site('Trikuspit anülüs', 'Trikuspit halkanın ventriküler tarafı; bu örnek inferior serbest duvarı temsil eder.', 'V1’de küçük r ve derin S, V5’te geçiş ve superior aks görülür.', 'ABL inferior anülüs örneklemesini temsil eder; lokal V − QRS okunur.', 'Septal ve superior anüler odaklar farklı örüntüler verebilir; tek örnek tüm anülüsü kapsamaz.'),
      mitral: site('Mitral anülüs', 'Mitral halkanın ventriküler tarafı; örnek superior/lateral komşuluğu temsil eder.', 'V1–V6 boyunca R baskın kalır (pozitif konkordans). I ve aVL negatif, II ve III pozitiftir.', 'CS komşuluk kaydı ile lokal ventriküler ABL kaydını karşılaştır.', 'İnferior mitral anülüs superior aks verebilir; papiller kas ve summit ile örtüşür.'),
      'papillary-pm': site('Posteromedial papiller kas', 'LV kavitesinde posteromedial papiller kas ve kasın taban bağlantıları.', 'V1’de R baskın, V5’ten itibaren S baskındır. QRS geniştir. Aks superiordur: tipik olarak sol superior bildirilir, bu örnek sağ superior varyanttır (DI negatif).', 'Kas yakınındaki lokal ABL kaydı; komşu septal kayıttan farklı zamanlama.', 'Çoklu çıkış ve temas değişimi morfolojiyi değiştirir; ICE/anatomik doğrulama gerekir.'),
      'papillary-al': site('Anterolateral papiller kas', 'LV kavitesinin anterolateral papiller kası, lateral duvar bağlantısı.', 'V1’de R baskınken V4’ten itibaren S baskındır. Bu örnekte II negatif, III pozitiftir. Mitral anülüsle örtüşme olabilir.', 'Papiller kas yakınındaki ABL örneği; erken V tek başına kas kökenini kanıtlamaz.', 'Pace map eşleşmesi geniş alanı kapsayabilir; temas ve çoklu çıkışlar sınırlayıcıdır.'),
      fascicle: site('Sol posterior fasikül', 'LV inferior septumu boyunca posterior Purkinje/fasiküler ağ.', 'V1’de rsR′, I’de başlangıç q dalgası, superior aks ve dar QRS (115 ms).', 'P potansiyeli lokal V’den önce; P − QRS ve V − QRS ayrı okunur.', 'Fokal Purkinje VES, reentry fasiküler VT ile aynı mekanizma değildir.'),
      moderator: site('Moderatör bant', 'RV septumundan anterior papiller kasa uzanan bant; sağ dal/Purkinje bağlantısı.', 'LBBB benzeri QRS, superior aks ve geç geçiş örneği.', 'Bant yakınında P ve V ayrı potansiyeller; çoklu çıkışlar tek şeritte temsil edilmez.', 'Anatomik teyit ve temas gerekir; trikuspit/inferior RV kaynaklarıyla örtüşebilir.'),
      crux: site('Bazal kardiyak crux', 'İnferior AV oluk ve posterior interventriküler oluğun birleşimi; orta kardiyak ven komşuluğu.', 'Superior aks, negatif V1 ve V2’de erken geçiş görülür. Bu bazal örnekte V6’da R baskındır.', 'ABL öğretim kaydı crux yakınında; distal CS kaydı orta kardiyak ven kaydı değildir.', 'Yüzey morfolojisi epikardiyal odağı kanıtlamaz; komşu venler ve koroner arterler önemlidir.')
    }
  },
  en: {
    tab: 'PAC / PVC localization', practice: 'Practice: PAC / PVC source →', heading: 'PVC · From ECG to anatomy',
    intro: 'Read likely ventricular ectopic source regions; explore their anatomy and local recordings together.',
    pages: { loc: 'Visual localization', recordings: 'Anatomy and recordings' },
    nav: 'PVC workbook pages', map: 'Region atlas', base: 'BASAL / VALVE PLANE', root: 'AORTIC ROOT (OPENED)', rvot: 'RVOT (OPENED)', segments: RVOT_SEGMENT_TEXT.en.view, rvotSeg: RVOT_SEGMENT_TEXT.en, chambers: 'VENTRICULAR CUTAWAY',
    rvotColumns: ['ant. free wall', 'post. free wall', 'post. septum', 'ant. septum'], rvotPa: 'PA · supravalvular', rvotFree: 'FREE WALL', rvotSeptum: 'SEPTUM',
    rvotFreeCue: 'QRS ≥ 140 ms, inferior notching,', rvotFreeCue2: 'V3 R/S ≤ 1 (Dixit 2003)', rvotHisCue: 'Towards the His region:', rvotHisCue2: 'V1 QS, negative III (Park 2012)',
    v1Gradient: 'Anterior to posterior: the V1 R wave grows, the transition moves earlier', v1Stations: ['RVOT ant.', 'RVOT post.', 'His', 'RCC', 'R-L', 'LCC', 'AMC', 'summit · MA'], v1Ant: 'ANT', v1Post: 'POST',
    frontalQuadrants: ['inf · I +', 'inf · I −', 'sup · LBBB', 'sup · RBBB'],
    frontal: 'Frontal vector', frontalNote: 'Projection of the vector; the limb-lead signs match the ECG strip.',
    v1Principle: 'V1 principle', v1PrincipleSites: ['lateral TA', 'basal septum (RV)', 'lateral MA'], v1PrincipleLegend: 'Activation towards V1 writes an R, away from it a QS',
    rootRing: 'virtual basal ring', rootMembranous: 'membranous septum', rootFascicle: 'infra-aortic LAF branch', rootMitral: 'aorto-mitral curtain',
    mapNote: 'Four schematic views; the RVOT is opened below the pulmonary valve (columns by wall, rows by depth below the valve). The aortic root is opened at the L-N commissure and seen from the lumen: the sources are the interleaflet triangles (ILT) and the muscle at the sinus bases, not the leaflets. In the basal schematic the patient\'s right is on the left; the 3D view is the surgeon\'s view (atria removed, patient right on the right). Select a number to load a synthetic example. Gold: selected example; blue: compatible ECG candidates. Coordinates are not registered to the 3D atlas.',
    example: 'Teaching example', manual: 'Manual ECG reading', reset: 'Clear findings', next: 'Next finding', result: 'Likely regions',
    pending: 'Start with II and III; the steps go axis, lead I, aVL, V1, transition and V6.', unresolved: 'This pattern cannot be narrowed reliably here. Broader anatomical assessment is needed.',
    conflict: 'V1 morphology contradicts precordial concordance. Correct the findings; no anatomical result is given.',
    scrollHint: 'Scroll the strip horizontally to inspect the other leads and the timeline.',
    overlap: 'ECG suggests a region; it does not prove a focus or ablation target. Adjacent structures can share patterns.',
    manualEcg: 'Manual inputs do not generate a recording. Select an anatomical region to open its labelled teaching example.',
    synthetic: 'Synthetic teaching data. ECG amplitude is relative; time in ms. Not a patient recording or diagnostic tool.',
    decision: 'Reading trail', scar: 'Structural heart disease / scar', scarNote: 'In scar, surface QRS reflects an exit; it cannot identify the critical isthmus or focus alone. This narrowing model is designed for idiopathic PVCs.',
    selected: 'Selected anatomical example', noSelected: 'Select an anatomical example for recordings.', openRecord: 'Open recordings of this region',
    anatomy: 'Anatomical neighborhood', ecg: 'ECG clue', record: 'Local recording reading', caution: 'Limit / adjacent structure',
    inputNames: { axis: '01 · II and III polarity', leadI: '02 · Lead I polarity', avl: '03 · aVL', v1: '04 · V1 QRS morphology', transition: '05 · Precordial R/S transition', v6: '06 · V6 R/S', width: '07 · QRS duration' },
    stepSites: { posteriorRvot: 'Posterior RVOT', rcc: 'Right coronary sinus (RCC)', tvFree: 'Tricuspid free wall', tvSeptum: 'Tricuspid septum', parahis: 'Para-Hisian', anteriorRvot: 'Anterior RVOT', lcc: 'Left coronary sinus (LCC, notched V1)', summit: 'LV summit (pseudo-delta)', amc: 'Aorto-mitral continuity (V1 qR)', topMv: 'Superior mitral annulus (V1 R or Rsr′)', apm: 'Anterolateral papillary muscle (V1 R, Rsr′ or qR)', laf: 'LAF (V1 rsR′, narrow QRS)', mb: 'Moderator band', crux: 'Cardiac crux (inferior QS, pseudo-delta)', inferiorMv: 'Inferior mitral annulus (V1 R or Rsr′)', ppm: 'Posteromedial papillary muscle (V1 R, Rsr′ or qR)', lpf: 'LPF (V1 rsR′, narrow QRS)', lateralTv: 'Lateral tricuspid (V1 rS, V4-V5 transition)', lateralMv: 'Lateral mitral annulus (V6 R/S > 1)' },
    options: { lbbb: 'QS · LBBB-like', rs: 'rS · S dominant', rbbb: 'R dominant · RBBB-like', qr: 'qR · initial Q', inferior: 'II + / III +', superior: 'II − / III −', 'disc-ii': 'II + / III −', 'disc-iii': 'II − / III +', r: 'R or r', gt: 'R/S > 1', lt: 'R/S < 1', early: 'V2', v3: 'V3', late: '≥ V4', positive: 'Positive', negative: 'Negative', biphasic: 'Biphasic', narrow: '< 130 ms', wide: '≥ 130 ms' },
    transitionOptions: { positive: 'V1 · RBBB-like', negative: 'Negative concordance' },
    hints: {
      v1: 'First clue to source side. The R wave grows from anterior to posterior: anterior RVOT QS, posterior RVOT and RCC a small r, LCC/AMC a distinct R, mitral annulus RBBB-like. qR or rS alone cannot establish a focus.',
      axis: 'Inferior axis: outflow tracts and superior annular sites; superior axis: RV/crux (LBBB) or inferior LV structures (RBBB); II/III discordance suggests lateral tricuspid, moderator band or para-His (II+) or lateral mitral and APM (III+) (Enriquez 2019).',
      avl: 'Only on the inferior-axis, positive lead I branch: a negative aVL favors RVOT/RCC, any R or r in aVL the tricuspid annulus or para-His region.',
      v6: 'For RBBB-like superior-axis PVCs: V6 R/S > 1 favors the inferior mitral annulus, < 1 the posteromedial papillary muscle or LPF.',
      transition: 'Dominant R in V1 enters the V1 branch. Check separately for a later R→S crossover. Otherwise find the first sustained R ≥ S; compare with sinus rhythm. Before V3 favors left outflow or septal sites, V4 or later favors RVOT or the tricuspid annulus; RVOT and LVOT overlap at V3 (V2 ratio).',
      leadI: 'With an inferior axis, lead I separates sources right of the midline (positive) from left of it (negative) (Enriquez 2019). In the RVOT lead I is positive posteriorly and negative anteriorly; at the aortic sinuses an R in lead I favors the right and an S the left sinus.',
      width: 'A relatively narrow RBBB-like QRS may support a fascicular source. 130 ms is a teaching split here, not an independent diagnostic threshold.'
    },
    ratio: 'V2 ratio with V3 transition', formula: '[R / (R + |S|)]PVC ÷ [R / (R + |S|)]sinus',
    ratioNote: 'Adjunct for LBBB-like, inferior-axis PVCs with V3 transition. Measure PVC and sinus QRS with identical lead placement. The cutoff does not identify an anatomical target.',
    amplitude: { pvcR: 'PVC V2 R (mV)', pvcS: 'PVC V2 |S| (mV)', sinusR: 'Sinus V2 R (mV)', sinusS: 'Sinus V2 |S| (mV)' },
    ratioStatus: { outside: 'Not applicable to this pattern.', missing: 'Enter all four amplitudes.', invalid: 'Invalid ratio. PVC R + |S| and sinus R must be positive; the computed ratio must be finite.', rvot: '< 0.60: adjunct favoring RVOT.', lvot: '≥ 0.60: adjunct favoring LVOT.' },
    position: 'Sampling position', positions: { near: 'Near the region', adjacent: 'Adjacent point', remote: 'Remote point' },
    monitor: 'PVC activation recording', ref: 'QRS onset = 0 ms', local: 'Local V − QRS', purkinje: 'Purkinje − QRS',
    uni: 'Unipolar morphology', time: 'Time relative to QRS onset (ms)',
    recordNote: 'Compare bipolar local V onset with surface QRS onset. Unipolar QS supports a departing wavefront; −dV/dt helps read activation time. QS alone does not prove the focus. Values are designed, not an ablation success cutoff.',
    catheterNote: 'ABL is the movable sampling electrode in the selected region. His, RVOT, LVOT and distal CS are schematic reference channels. P is shown only in Purkinje examples; it does not diagnose fascicular reentry.',
    channel: { his: 'His ref.', rvot: 'RVOT ref.', lvot: 'LVOT ref.', cs: 'CS distal', abl: 'ABL bipolar', uni: 'ABL unipolar' },
    sources: 'Sources and method', sourceNote: 'Reading order is inspired by Easy PVC. Region narrowing applies the stepwise ECG approach of Enriquez et al. (Heart Rhythm 2019, Figure 3), reduced to the findings on this page; it is not the validated EASY-PVC algorithm or its performance. The EASY-PVC publication is an ESC congress abstract. Maps and recordings are original synthetic drawings. The aortic root, ILTs, sinus relations and the ventriculo-infundibular fold follow the review by John et al. (Heart Rhythm 2026). The V1 principle on the cutaway is adapted from a Kagawa ECG teaching slide, the frontal vector from an M. Didenko teaching slide. RVOT subregions, lead I and the V1 R-wave gradient follow Dixit 2003, Asirvatham 2009 and Park 2012 as summarised in the user-supplied “Outflow VT” slides (On YK, Samsung Medical Center, 2017). Source figures are not reproduced. The RVOT segment view summarizes Miyazaki et al. (JACC Case Rep 2026, RVOT part 1) and the Aronis editorial in the same issue.',
    sites: {
      'rvot-septal': site('Septal RVOT', 'Posterior septal RVOT below the pulmonary valve; the ventriculo-infundibular fold separates it from the right aortic sinus and may hold fibrous tissue and muscular extensions.', 'LBBB-like QRS, inferior axis, late transition; on the posterior septum lead I is positive with a small V1 r. ECG features do not reliably separate it from a right-sinus source.', 'Local RV V precedes QRS. With right-sinus sources the posterior RVOT activates almost simultaneously; if ablation only suppresses transiently, map the right sinus.', 'Even when the posterior septal RVOT is earliest, the source may be muscle around the right sinus; timing and pace mapping discriminate poorly.'),
      'rvot-free': site('RVOT free wall', 'Anterior free-wall side of the RV outflow below the pulmonary valve; the leftward, anterior part of the RVOT.', 'Inferior axis, V1 QS and late transition; anteriorly lead I is negative or isoelectric and III > II. Free wall: QRS ≥ 140 ms, inferior notching, V3 R/S ≤ 1.', 'Early local V at near ABL; later activation and rS at the remote example.', 'Criteria come from RVOT series; notching and width are not individually definitive. Supravalvular pulmonary foci can also show III > II.'),
      'lvot-cusp': site('Aortic sinuses / ILT', 'Interleaflet triangle (ILT) between the right and left sinuses and the LV muscle supporting the sinus bases. Leaflets are fibrous with an endothelial lining and are not arrhythmogenic; “aortic cusp” is a misnomer.', 'R/L ILT: LBBB-like QRS, inferior axis, R/S transition at V3 or earlier (compare with sinus rhythm). An abrupt V2 to V3 transition and a notch in the V1 downstroke may suggest an R/L ILT origin exiting to the LV summit; the same qrS or notched QS pattern also arises from the RVOT, LCC and RCC. The LCC often gives a multiphasic (M/W) V1, the RCC a wide small r.', 'ILT potentials can precede ventricular activation by 30-40 ms during PVCs; in sinus rhythm a late potential after an isoelectric gap may be seen. Catheter stability and contact limit this recording.', 'Coronary ostia average 15-17 mm above and are unrelated to the ILTs; consider ICE or root angiography for anomalies. The exit may lie away from the ILT, in sub-aortic endocardium or epicardium.'),
      'lv-summit': site('LV summit', 'Superior LV epicardium between LAD and LCx, near GCV/AIV. ILT muscle extensions can insert into the summit.', 'Inferior axis, RBBB-like or LBBB-like pattern and early transition can occur; an abrupt V2-V3 transition is also seen with ILT sources exiting at the summit.', 'The GCV or proximal AIV can record early activation, but the vein is a catheter conduit. An early epicardial exit should prompt careful mapping of the ILT and adjacent sinuses.', 'Ablation in the GCV can injure the diagonal branch; ablation at the ILT is often effective at lower risk. The distal CS channel is not a GCV/AIV recording.'),
      'para-his': site('Para-Hisian septum', 'Ventricular tissue near the membranous septum and His bundle. The non-coronary sinus overlies the interatrial and membranous septum; a small segment of posterior basal RV may attach to this sinus.', 'QRS 125 ms, V1 QS (activation moves away from V1), inferior axis, low-amplitude III; a negative III suggests the His region (Park 2012). Early activation at the RV His region; ECG alone does not prove His proximity.', 'Separate early V at the His reference from local ABL V; the marked V is not a His H potential. The NC or right sinus can be a target for PVCs early at the His region even when activation there is marginally late.', 'His/AV conduction system nearby; region selection is not a safe ablation target. AV block during sinus ablation is uncommon but reported.'),
      tricuspid: site('Tricuspid annulus', 'Ventricular side of the tricuspid ring; this example is inferior free wall.', 'Small r and deep S in V1, transition at V5 and a superior axis.', 'ABL represents inferior annular sampling; read local V − QRS.', 'Septal and superior annular foci can differ; one example does not represent the entire annulus.'),
      mitral: site('Mitral annulus', 'Ventricular side of the mitral ring, represented by a superior/lateral example.', 'R dominates throughout V1–V6 (positive concordance). I and aVL are negative, II and III positive.', 'Compare CS proximity recording with the local ventricular ABL signal.', 'Inferior mitral sites can have superior axis; overlap with papillary muscle and summit.'),
      'papillary-pm': site('Posteromedial papillary muscle', 'Posteromedial LV papillary muscle and its basal attachments.', 'Dominant R in V1, dominant S from V5 and a broad QRS. The axis is superior: typically reported as left superior, here the right superior variant (negative lead I).', 'Local ABL near the muscle; different timing from neighboring septal sampling.', 'Multiple exits and changing contact alter morphology; ICE/anatomical confirmation required.'),
      'papillary-al': site('Anterolateral papillary muscle', 'Anterolateral LV papillary muscle with lateral wall attachment.', 'R dominates in V1 and S from V4. This example has negative II and positive III. Overlap with mitral annular patterns is possible.', 'Papillary ABL example; early V alone does not prove muscle origin.', 'Pace matches can cover a large area; contact and multiple exits limit interpretation.'),
      fascicle: site('Left posterior fascicle', 'Posterior Purkinje/fascicular network along the inferior LV septum.', 'V1 rsR′, initial q in lead I, superior axis and narrow QRS (115 ms).', 'P precedes local V; read P − QRS and V − QRS separately.', 'Focal Purkinje PVCs do not establish the mechanism of reentrant fascicular VT.'),
      moderator: site('Moderator band', 'Band from RV septum to anterior papillary muscle, with right bundle/Purkinje connections.', 'LBBB-like QRS, superior axis and late-transition example.', 'Separate P and V near the band; multiple exits are not represented in this single strip.', 'Anatomical confirmation and contact needed; overlap with tricuspid/inferior RV sources.'),
      crux: site('Basal cardiac crux', 'Junction of inferior AV and posterior interventricular grooves, near middle cardiac vein.', 'Superior axis, negative V1 and early transition in V2. R dominates in V6 in this basal example.', 'ABL is a crux-proximity teaching example; distal CS is not middle cardiac vein recording.', 'Surface morphology does not prove epicardial origin; nearby veins and coronaries matter.')
    }
  }
};

// Handbook ch. 7.4B: idiopathic RVOT VT against reentrant VT in arrhythmogenic RV cardiomyopathy.
export const RVOT_VT_TEXT = {
  tr: {
    title: 'RVOT VT: mekanizma ve ayırıcı tanı',
    intro: 'İdiyopatik VT’nin en sık biçimi RVOT kaynaklıdır: sık, tek odaklı VES’ler; LBBB morfolojisi ve inferior aks. Egzersiz ya da stresle salvolara veya sürekli VT’ye dönüşebilir. Başlıca ayırıcı tanı, aritmojenik RV kardiyomiyopatisinde (ARVC) skar ilişkili reentran VT’dir.',
    columns: ['Özellik', 'İdiyopatik RVOT VT', 'ARVC VT'],
    rows: [
      ['Mekanizma', 'Tetiklenmiş aktivite (cAMP aracılı geç ardıl depolarizasyon)', 'Skar ilişkili reentri'],
      ['Adenozin', 'Kural olarak sonlandırır', 'Genellikle sonlandırmaz'],
      ['Beta bloker', 'Bir ölçüde baskılar', 'Tek başına yetersiz kalabilir'],
      ['Programlı stimülasyon', 'Sıklıkla indüklenemez; izoproterenol veya epinefrin kolaylaştırır. Genel anestezi yerine nöroleptik sedasyon tercih edilir', 'Programlı ventrikül stimülasyonuyla indüklenebilir'],
      ['Entrainment', 'Beklenmez (odaksal mekanizma)', 'Reentriye uygun entrainment ve resetleme'],
      ['MR / yapı', 'Yapısal olarak normal kalp', 'RV dilatasyonu, bölgesel duvar hareket bozukluğu, geç gadolinyum tutulumu; en iyi MR ile saptanır'],
      ['Morfoloji', 'Tek morfoloji: LBBB + inferior aks', 'Çoğu kez birden fazla LBBB morfolojisi; superior aks olabilir'],
      ['Haritalama', 'Aktivasyon haritalaması pace mapping’den daha doğrudur; VT süreksizse pace mapping yararlıdır', 'Substrat (voltaj) haritalaması; epikardiyal yaklaşım gerekebilir'],
      ['Prognoz', 'Yapısal normal kalpte iyi huylu; semptomatikse ablasyon, başarı yüksek (sınırlayıcı: indüklenememe)', 'Ani ölüm riski; ICD değerlendirmesi gerekir']
    ],
    flagsTitle: 'ARVC uyarı işaretleri',
    flags: [
      'İstirahat EKG’sinde V1-V3’te T negatifliği (sağ dal bloğu yokken) veya epsilon dalgası',
      'Birden fazla VT morfolojisi ya da superior akslı LBBB morfolojisi',
      'Programlı stimülasyonla indüklenen, entrain edilebilen VT',
      'MR’de RV dilatasyonu, bölgesel hareket bozukluğu veya geç gadolinyum tutulumu',
      'Elektroanatomik haritada RV düşük voltaj alanları',
      'Ailede genç yaşta ani ölüm veya kardiyomiyopati öyküsü'
    ],
    lvot: 'Daha nadir bir sol ventrikül çıkış yolu (LVOT) biçimi de tanımlanmıştır.',
    source: 'Kaynak: el kitabı Bölüm 7.4B (s. 165-166). Tablo öğretim özetidir; tanı ölçütü yerine geçmez.'
  },
  en: {
    title: 'RVOT VT: mechanism and differential',
    intro: 'The commonest idiopathic VT arises from the RVOT: frequent unifocal PVCs with LBBB morphology and an inferior axis. Exercise or stress can turn them into salvos or sustained VT. The major differential is scar-related reentrant VT in arrhythmogenic RV cardiomyopathy (ARVC).',
    columns: ['Feature', 'Idiopathic RVOT VT', 'ARVC VT'],
    rows: [
      ['Mechanism', 'Triggered activity (cAMP-mediated delayed afterdepolarizations)', 'Scar-related reentry'],
      ['Adenosine', 'Terminates as a rule', 'Usually does not terminate'],
      ['Beta-blocker', 'Suppresses to a degree', 'Often insufficient alone'],
      ['Programmed stimulation', 'Often not inducible; isoproterenol or epinephrine facilitates induction. Neuroleptic sedation is preferred over general anesthesia', 'Inducible by programmed ventricular stimulation'],
      ['Entrainment', 'Not expected (focal mechanism)', 'Entrainment and resetting consistent with reentry'],
      ['MRI / structure', 'Structurally normal heart', 'RV dilatation, regional wall-motion abnormality, late gadolinium enhancement; best detected by MRI'],
      ['Morphology', 'Single morphology: LBBB with inferior axis', 'Often more than one LBBB morphology; superior axis possible'],
      ['Mapping', 'Activation mapping is more accurate than pace mapping; pace mapping helps when VT is non-sustained', 'Substrate (voltage) mapping; an epicardial approach may be needed'],
      ['Prognosis', 'Benign in a structurally normal heart; ablate if symptomatic, high success (limited by non-inducibility)', 'Risk of sudden death; ICD assessment needed']
    ],
    flagsTitle: 'ARVC red flags',
    flags: [
      'Resting ECG with T inversion in V1-V3 (without RBBB) or an epsilon wave',
      'More than one VT morphology, or LBBB morphology with a superior axis',
      'VT inducible by programmed stimulation and entrainable',
      'MRI with RV dilatation, regional wall-motion abnormality or late gadolinium enhancement',
      'Low-voltage RV areas on the electroanatomic map',
      'Family history of premature sudden death or cardiomyopathy'
    ],
    lvot: 'A much less common left ventricular outflow tract (LVOT) form has also been described.',
    source: 'Source: handbook Section 7.4B (pp. 165-166). The table is a teaching summary, not diagnostic criteria.'
  }
};

// Handbook 7.3, 7.3B (p. 159), 7.4A (p. 164) and 8.4A: the induced VT card of the live lab (ep-live-vt12.js).
// Asking for a resemblance in all 12 leads when comparing with the clinical VT borrows the pace-mapping rule of 8.4A.
export const VT_MORPH_TEXT = {
  tr: {
    title: 'İndüklenen VT: 12 kanal, V1 terminal adı ve klinik VT',
    points: [
      'Sürekli monomorfik geniş QRS’li taşikardi indüklenince hemen tam 12 kanal EKG kaydedilir; hemodinamik bozulmada bile kardiyoversiyona hazırlanırken genellikle buna zaman vardır. İntrakardiyak elektrogramlar da kaydedilir.',
      'Kayıt spontan (klinik) VT kayıtlarıyla karşılaştırılır: indüklenen taşikardi aynı mı? Pace mapping’de olduğu gibi benzerlik 12 derivasyonun hepsinde aranır; kayıt pace mapping için de kullanılabilir.',
      'Adlandırma V1’deki QRS’in son bölümüne göre yapılır: terminal kısım pozitifse “sağ dal bloğu (RBBB) morfolojisi”, negatifse “sol dal bloğu (LBBB) morfolojisi”. VT’de QRS kural olarak tipik dal bloğundan farklıdır; ad yalnız bir kısaltmadır.',
      'RBBB morfolojisi sol ventrikül ya da septum kaynağını, LBBB morfolojisi genellikle sağ ventrikül kaynağını düşündürür. İnferior aks bazal (özellikle çıkış yolları), superior aks ya da 90°’nin ötesindeki aks apekse yakın bir kaynağı düşündürür.',
      'Skar (infarktüs) ilişkili VT her morfoloji ve aksta olabilir; QRS tipik olarak çok geniştir (> 140 ms). Sol ventrikül kaynağı (RBBB) biraz daha sık, çıkış yollarını düşündüren “normal” aks daha seyrektir.',
      'Siklus, hemodinamik etki, morfoloji ve aks kaydedilir: yavaş ve iyi tolere edilen VT pace ile sonlandırma ve ablasyona daha uygundur.'
    ],
    source: 'Kaynak: el kitabı Bölüm 7.3, 7.3B (s. 159), 7.4A (s. 164) ve 8.4A. Öğretim şeması; çizimler hasta EKG’si değildir.'
  },
  en: {
    title: 'Induced VT: 12 leads, V1 terminal name and the clinical VT',
    points: [
      'Once a sustained monomorphic wide-complex tachycardia is induced, a full 12-lead ECG is recorded immediately; even with hemodynamic deterioration there is usually time for it while preparing for cardioversion. The intracardiac electrograms are recorded too.',
      'The recording is compared with recordings of the spontaneous (clinical) VT: is the induced tachycardia the same? As in pace mapping, the resemblance is sought in all 12 leads; the recording may also serve for pace mapping.',
      'The name follows the terminal portion of the QRS in V1: positive means “right bundle branch block (RBBB) morphology”, negative “left bundle branch block (LBBB) morphology”. As a rule the QRS in VT differs from a typical bundle branch block; the name is only shorthand.',
      'RBBB morphology suggests a left ventricular or septal origin, LBBB morphology usually a right ventricular one. An inferior axis suggests the base (especially the outflow tracts), a superior axis or one beyond 90° an origin near the apex.',
      'Scar (infarct) related VT can have any morphology or axis; the QRS is typically very wide (> 140 ms). A left ventricular origin (RBBB) is somewhat more common, and a “normal” axis, implying the outflow tracts, less common.',
      'Cycle length, hemodynamic effect, morphology and axis are recorded: a slow, well tolerated VT is more amenable to pace termination and ablation.'
    ],
    source: 'Source: handbook Sections 7.3, 7.3B (p. 159), 7.4A (p. 164) and 8.4A. Teaching schematic; the drawings are not patient ECGs.'
  }
};
