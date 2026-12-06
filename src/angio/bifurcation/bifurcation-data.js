// Coronary Bifurcation PCI Simulator · bilingual data, EBC techniques, steps & benchtop metrics.
// Plain ES module (no DOM / Three.js) so Node tests can verify every technique and step directly.

const w = (tr, en) => Object.freeze({ tr, en });

export const SHELL_TEXT = Object.freeze({
  tr: {
    title: 'Cardia · Koroner Bifurkasyon Stentleme Simülatörü (3B & Stent İçi Görünüm)',
    disclaimer: 'Eğitim amaçlı 3B koroner bifurkasyon PCI simülatörüdür; geometrik stent modeli klinik tanı veya tedavi kararının yerine geçmez.'
  },
  en: {
    title: 'Cardia · Coronary Bifurcation Stenting Simulator (3D & Inside-Stent View)',
    disclaimer: 'Educational 3D coronary bifurcation PCI simulator; geometric stent modeling does not replace clinical judgment or formal training.'
  }
});

export const MEDINA_PRESETS = Object.freeze([
  { id: '1,1,1', label: w('Medina (1,1,1) · Gerçek bifurkasyon', 'Medina (1,1,1) · True bifurcation'), pmv: 0.52, dmv: 0.48, sb: 0.56 },
  { id: '1,1,0', label: w('Medina (1,1,0) · Ana dal baskın', 'Medina (1,1,0) · Main vessel predominant'), pmv: 0.50, dmv: 0.48, sb: 0.14 },
  { id: '0,1,1', label: w('Medina (0,1,1) · Distal & yan dal', 'Medina (0,1,1) · Distal MV & side branch'), pmv: 0.16, dmv: 0.50, sb: 0.54 },
  { id: '1,0,1', label: w('Medina (1,0,1) · Proksimal & yan dal', 'Medina (1,0,1) · Proximal MV & side branch'), pmv: 0.50, dmv: 0.14, sb: 0.52 }
]);

export const DEFAULT_ANATOMY = Object.freeze({
  dmvDiamMm: 3.0,
  sbDiamMm: 2.5,
  angleDeg: 50,
  medina: '1,1,1'
});

/** Finet's law: D_pmv = 0.678 * (D_dmv + D_sb). */
export function finetProximalDiameterMm(dmvMm = 3.0, sbMm = 2.5) {
  return Math.round(0.678 * (dmvMm + sbMm) * 100) / 100;
}

export const TECHNIQUES = Object.freeze([
  {
    id: 'provisional',
    interactive: true,
    name: w('Provisional (Geçici)', 'Provisional'),
    short: w('Provisional', 'Provisional'),
    summary: w(
      'EBC varsayılan stratejisi: ana dala tek stent, POT, distal hücreden yan dal rewire, kissing balon ve Re-POT.',
      'Default EBC strategy: single main-vessel stent across the side branch, POT, distal-cell rewiring, kissing balloons, and Re-POT.'
    ),
    protrusionMm: 0,
    steps: [
      {
        id: 'wire-both', phase: 'prepare',
        title: w('Her iki dalı telle', 'Wire both branches'),
        action: w('LAD ve D1 tellerini ilerlet', 'Advance LAD & D1 wires'),
        note: w('Altın 0.014" tel distal LAD\'ye, turkuaz koruyucu tel D1\'e yerleştirilir. Yan dal teli açıyı düzleştirir ve akım kaybında referans olur.', 'Place the gold 0.014" wire in distal LAD and the teal protection wire in D1. The side-branch wire straightens the takeoff and marks the ostium if jailed.')
      },
      {
        id: 'predilate', phase: 'prepare',
        title: w('Lezyonu hazırla (Predilatasyon)', 'Prepare the bifurcation'),
        action: w('Ana dalı predilate et', 'Predilate main vessel'),
        note: w('Ana dal (3.0 mm) ve seçilmiş vakalarda yan dal plağı nazikçe hazırlanarak stent geçişi ve tam açılma kolaylaştırılır.', 'Prepare the main vessel (3.0 mm) and selected side-branch plaque gently to ease stent delivery and full expansion.')
      },
      {
        id: 'stent-lad', phase: 'mv',
        title: w('LAD\'yi D1 üzerinden stentle', 'Stent LAD across D1'),
        action: w('LAD stentini aç (3.0 mm)', 'Deploy LAD stent (3.0 mm)'),
        note: w('Stent çapı distal ana dala (3.0 mm) göre seçilir; D1 teli stent ile damar duvarı arasında geçici olarak hapsolur (jailed wire). Proksimal LAD\'de malapozisyon beklenir.', 'Size the stent to the distal main vessel (3.0 mm); the D1 wire is temporarily jailed behind the struts. Proximal malapposition is expected before POT.')
      },
      {
        id: 'pot', phase: 'mv',
        title: w('Proksimal Optimizasyon (POT)', 'Proximal Optimization (POT)'),
        action: w('3.75 mm NC balon ile POT yap', 'Perform POT (3.75 mm NC)'),
        note: w('Kısa 3.75 mm NC balonun distal markeri tam karinaya hizalanır. POT proksimal stent halkalarını duvara yapıştırır ve distal yan dal hücresini genişleterek rewire\'ı kolaylaştırır.', 'Align the distal marker of a short 3.75 mm NC balloon right at the carina. POT apposes proximal struts and opens the distal side-branch cell for rewiring.')
      },
      {
        id: 'rewire-sb', phase: 'sb',
        title: w('D1\'i distal hücreden yeniden telle', 'Rewire D1 through a distal cell'),
        action: w('Distal hücreden D1\'e geç', 'Cross distal cell into D1'),
        note: w('Kılavuz tel karinaya en yakın distal hücreden D1\'e geçirilir; hapsolmuş koruyucu tel geri çekilir. Distal geçiş strutların karina yerine yan dal üst duvarına itilmesini sağlar.', 'Cross into D1 via the cell closest to the carina and withdraw the jailed wire. Distal recrossing scaffolds the side-branch ostium without creating a long metallic carina.')
      },
      {
        id: 'kiss', phase: 'sb',
        title: w('Kissing Balon Dilatasyonu (KBI)', 'Kissing Balloon Inflation (KBI)'),
        action: w('3.0 + 2.5 mm kissing yap', 'Inflate kissing balloons'),
        note: w('LAD\'de 3.0 mm ve D1\'de 2.5 mm NC balonlar eşzamanlı şişirilir. Yan dal ostiumundaki stent hücreleri açılır ve karina merkezi pozisyonuna geri getirilir.', 'Simultaneous 3.0 mm LAD and 2.5 mm D1 NC balloons clear overhanging struts from the D1 ostium while keeping the carina centered.')
      },
      {
        id: 'repot', phase: 'finish',
        title: w('Final Re-POT', 'Final Re-POT'),
        action: w('Final Re-POT uygula', 'Apply final Re-POT'),
        note: w('Kissing sonrası proksimal LAD\'de oluşan oval deformasyon, karina proksimalinde kısa 3.75 mm NC balon ile dairesel hale getirilir. Karina metal yükü sıfırdır.', 'Correct ovalization of the proximal LAD created by kissing balloons using a short 3.75 mm NC balloon just proximal to the carina. Zero double-layer carinal metal.')
      }
    ]
  },
  {
    id: 'dk-crush',
    interactive: true,
    name: w('DK Crush (Çift Öpüşmeli Ezme)', 'DK Crush (Double Kissing Crush)'),
    short: w('DK Crush', 'DK Crush'),
    summary: w(
      'Kompleks gerçek bifurkasyonlar (Medina 1,1,1, uzun yan dal hastalığı) için yüksek yan dal açıklığı sağlayan iki stentli teknik.',
      'Two-stent technique for complex true bifurcations (Medina 1,1,1 with long side-branch disease) delivering the widest clear ostial window.'
    ),
    protrusionMm: 3.0,
    steps: [
      {
        id: 'prep', phase: 'prepare',
        title: w('Her iki dalı telle ve hazırla', 'Wire & prepare both branches'),
        action: w('Telleri ve predilatasyonu tamamla', 'Wire & predilate branches'),
        note: w('LAD ve D1 tellenir; her iki dalda plak modifikasyonu yapılarak yan dal stentinin sorunsuz yerleşimi sağlanır.', 'Wire both LAD and D1 and predilate plaque so both stents track cleanly.')
      },
      {
        id: 'pos-sb', phase: 'sb',
        title: w('D1 stentini konumlandır (3.0 mm çıkıntı)', 'Position D1 stent (3.0 mm protrusion)'),
        action: w('D1 stentini karina proksimaline al', 'Position D1 stent with 3 mm overhang'),
        note: w('2.5 mm D1 stenti ana dala 2–3 mm taşacak şekilde konumlandırılır; LAD içinde hazırda bir ezme balonu bekletilir.', 'Position the 2.5 mm D1 stent protruding 2–3 mm into the proximal LAD while parking a crush balloon in the LAD.')
      },
      {
        id: 'deploy-sb', phase: 'sb',
        title: w('D1 stentini aç ve ostiumu optimize et', 'Deploy D1 stent & optimize ostium'),
        action: w('D1 stentini aç', 'Deploy D1 stent'),
        note: w('D1 stenti şişirilir, ardından stent balonu hafifçe geri çekilerek yüksek basınçla ostium şekillendirilir ve D1 teli/balonu çıkarılır.', 'Deploy the D1 stent, pull the balloon slightly back for ostial flaring, then remove the D1 balloon and wire before crushing.')
      },
      {
        id: 'crush-sb', phase: 'sb',
        title: w('Proksimal çıkıntıyı ez (Balon Crush)', 'Crush the protrusion (Balloon Crush)'),
        action: w('LAD balonu ile D1 çıkıntısını ez', 'Crush D1 overhang with LAD balloon'),
        note: w('LAD\'deki 3.5 mm NC balon şişirilerek ana dala taşan D1 stent segmenti D1 tarafındaki duvara yapıştırılır.', 'Inflate the parked LAD NC balloon to flatten the protruding D1 stent segment completely against the side-branch-facing wall.')
      },
      {
        id: 'pot-crush', phase: 'sb',
        title: w('POT-Crush (Proksimal ezme pekiştirme)', 'POT-Crush'),
        action: w('3.75 mm balonla POT-Crush yap', 'Perform POT-Crush (3.75 mm)'),
        note: w('3.75 mm NC balon ile ezilmiş strutlar proksimal duvara tam bastırılır; böylece telin ezilmiş tabakanın arkasından geçmesi (sub-strut) engellenir.', 'Use a 3.75 mm NC balloon to press crushed struts flush against the proximal wall, preventing inadvertent sub-strut rewiring.')
      },
      {
        id: 'rewire-1', phase: 'sb',
        title: w('D1\'i proksimal hücreden yeniden telle', 'Rewire D1 through a proximal cell'),
        action: w('Proksimal hücreden D1\'i telle', 'Rewire D1 via proximal cell'),
        note: w('DK Crush\'ta ilk geçiş proksimal/orta hücreden yapılır; distal geçiş ezilmiş taçları karinadan içeri bükebilir.', 'In DK crush, cross through a proximal/non-distal cell so the balloon does not fold crushed struts into the distal carina.')
      },
      {
        id: 'kiss-1', phase: 'sb',
        title: w('İlk Kissing Balon (1. KBI)', 'First Kissing Balloon (1st KBI)'),
        action: w('İlk kissing dilatasyonu uygula', 'Perform 1st kissing inflation'),
        note: w('İlk kissing, ezilmiş D1 katmanlarını ostiumdan tamamen temizler ve ikinci stent sonrası rewire başarısını dramatik biçimde artırır.', 'First kissing clears the crushed D1 layers from the ostium and dramatically improves final rewiring success after MV stenting.')
      },
      {
        id: 'stent-lad', phase: 'mv',
        title: w('LAD stentini yerleştir (3.0 mm)', 'Deploy LAD stent across D1'),
        action: w('LAD stentini aç', 'Deploy LAD stent'),
        note: w('D1 teli çıkarıldıktan sonra LAD stenti bifurkasyon boyunca açılır; ostiumda artık sadece tek katman taze LAD stenti vardır.', 'Remove the D1 wire and deploy the LAD stent across the bifurcation; only a single fresh LAD layer now spans the D1 ostium.')
      },
      {
        id: 'pot-mv', phase: 'mv',
        title: w('Ana dal POT (3.75 mm)', 'Main-Vessel POT (3.75 mm)'),
        action: w('LAD stentinde POT yap', 'Perform LAD POT'),
        note: w('3.75 mm NC balon ile proksimal LAD stenti damar duvarına oturtulur ve D1 ostiumundaki hücre açılır.', 'Appose the proximal LAD stent to the Finet-sized vessel wall and widen the ostial cell.')
      },
      {
        id: 'rewire-2', phase: 'finish',
        title: w('D1\'i orta/proksimal hücreden 2. kez telle', 'Rewire D1 through a central cell'),
        action: w('D1\'i 2. kez telle', 'Second D1 rewire'),
        note: w('İlk kissing sayesinde açık kalan ostiumdan D1\'e kolayca yeniden girilir.', 'Because the 1st kiss already opened the crushed layer, the second rewire into D1 tracks smoothly.')
      },
      {
        id: 'kiss-2', phase: 'finish',
        title: w('Final Kissing Balon (2. KBI)', 'Final Kissing Balloon (2nd KBI)'),
        action: w('Final kissing uygula', 'Perform final kissing'),
        note: w('Eşzamanlı 3.0 ve 2.5 mm yüksek basınçlı NC balonlar D1 ostiumunda %90\'a varan geniş açık pencere bırakır.', 'Simultaneous 3.0 and 2.5 mm high-pressure NC inflations yield an ~90% unobstructed D1 ostial window.')
      },
      {
        id: 'final-pot', phase: 'finish',
        title: w('Final POT (Karinadan geride)', 'Final POT (away from carina)'),
        action: w('Final POT ile tamamla', 'Finish with final POT'),
        note: w('Kısa 3.75 mm NC balon karina metaline dokunmadan proksimal LAD\'yi yeniden daireselleştirir. D1 topuğu tam kaplı, ana dal duvarında lokal 3 katman metal bulunur.', 'Re-circularize the proximal LAD without pushing the neocarina. D1 heel is fully scaffolded with a localized 3-layer crush zone on the D1-side wall.')
      }
    ]
  },
  {
    id: 'mini-crush',
    interactive: true,
    name: w('Mini-Crush', 'Mini-Crush'),
    short: w('Mini-Crush', 'Mini-Crush'),
    summary: w(
      'Minimal yan dal çıkıntısı (2.3 mm) ile tek seansta LAD stentiyle ezme; daha az adım ancak 2 katman üzerinden zor rewire.',
      'Minimal side-branch overhang (2.3 mm) crushed directly by the LAD stent; fewer steps, but rewiring must cross two metal layers at once.'
    ),
    protrusionMm: 2.3,
    steps: [
      { id: 'prep', phase: 'prepare', title: w('Her iki dalı telle ve hazırla', 'Wire & prepare both branches'), action: w('Telle ve predilate et', 'Wire & predilate'), note: w('Her iki dal tellenip predilate edilir.', 'Wire and predilate both LAD and D1.') },
      { id: 'pos-both', phase: 'sb', title: w('Her iki stenti konumlandır', 'Position both stents'), action: w('D1 ve LAD stentlerini yerleştir', 'Position D1 & LAD stents'), note: w('D1 stenti ana dala yalnızca ~2.3 mm taşacak şekilde konumlandırılır; LAD stenti aynı anda karşıda bekletilir.', 'Position the D1 stent with ~2.3 mm overhang into the LAD while parking the LAD stent across the bifurcation.') },
      { id: 'deploy-sb', phase: 'sb', title: w('D1 stentini aç', 'Deploy the D1 stent'), action: w('D1 stentini aç (2.5 mm)', 'Deploy D1 stent (2.5 mm)'), note: w('D1 stenti tam ostial kapsamayla şişirilir.', 'Inflate the D1 stent with full ostial heel coverage.') },
      { id: 'remove-sb', phase: 'sb', title: w('D1 balon ve telini çıkar', 'Remove D1 balloon & wire'), action: w('D1 donanımını geri çek', 'Withdraw D1 balloon & wire'), note: w('LAD stenti ezme sırasında teli hapsetmesin diye D1 balonu ve teli çıkarılır.', 'Withdraw the D1 balloon and wire so they are not trapped behind the crush.') },
      { id: 'deploy-lad-crush', phase: 'mv', title: w('LAD stentini aç: Ezme anı', 'Deploy LAD stent: the crush'), action: w('LAD stentiyle çıkıntıyı ez', 'Deploy LAD stent & crush'), note: w('LAD stentinin açılması D1 çıkıntısını doğrudan duvara ezer; D1 ostiumunda iki katman metal üst üste biner.', 'Deploying the LAD stent directly crushes the D1 overhang against the wall, leaving two overlapping metal layers across the D1 ostium.') },
      { id: 'pot', phase: 'mv', title: w('Proksimal Optimizasyon (POT)', 'Proximal Optimization (POT)'), action: w('3.75 mm POT uygula', 'Perform 3.75 mm POT'), note: w('Proksimal LAD stenti 3.75 mm NC balon ile duvara tam yapıştırılır.', 'Appose the proximal LAD stent to the 3.75 mm vessel wall.') },
      { id: 'rewire-2layer', phase: 'sb', title: w('D1\'i iki katman üzerinden telle', 'Rewire D1 through both layers'), action: w('2 metal katmandan D1\'e geç', 'Cross both layers into D1'), note: w('İlk kissing yapılmadığı için telin hem LAD hem ezilmiş D1 strutlarını aynı anda geçmesi gerekir: Mini-Crush\'ın en kritik basamağıdır.', 'Without a 1st kiss, the wire must traverse both LAD and crushed D1 struts simultaneously: the hardest step in mini-crush.') },
      { id: 'kiss', phase: 'finish', title: w('Küçük balon ardından Final Kiss', 'Small balloon, then Final Kiss'), action: w('Ostiumu aç & Final Kiss yap', 'Open ostium & Final Kiss'), note: w('Önce küçük (1.5 mm) balonla iki katman aralanır, ardından 3.0 + 2.5 mm NC balonlarla final kissing yapılır.', 'Open the double-layer ostium with a small balloon first, then perform simultaneous 3.0 + 2.5 mm NC final kissing.') },
      { id: 'final-pot', phase: 'finish', title: w('Final POT', 'Final POT'), action: w('Final POT ile tamamla', 'Finish with Final POT'), note: w('Proksimal geometri düzeltilir; 3 katmanlı ezme bölgesi DK Crush\'tan daha kısadır (~3.1 mm).', 'Restore proximal circularity; the 3-layer crush zone is shorter (~3.1 mm) than full DK crush.') }
    ]
  },
  {
    id: 'culotte',
    interactive: true,
    name: w('Culotte (Pantolon Tekniği)', 'Culotte'),
    short: w('Culotte', 'Culotte'),
    summary: w(
      'Benzer çaplı dallar ve dar açılarda tam ostial kaplama sağlar; proksimal ana dal boyunca 360° çift katman metal oluşturur.',
      'Provides full ostial scaffolding when branch diameters are similar and angles are narrow, at the cost of a 360° two-layer proximal overlap.'
    ),
    protrusionMm: 6.0,
    steps: [
      { id: 'prep', phase: 'prepare', title: w('Her iki dalı telle ve hazırla', 'Wire & prepare both branches'), action: w('Telle ve predilate et', 'Wire & predilate'), note: w('LAD ve D1 tellenir ve predilate edilir.', 'Wire and predilate both LAD and D1.') },
      { id: 'stent-sb', phase: 'sb', title: w('D1 stentini proksimal LAD\'ye uzat', 'Stent D1 back into proximal LAD'), action: w('D1 → proksimal LAD stenti aç', 'Deploy D1 → prox LAD stent'), note: w('İlk stent D1\'den başlayıp proksimal LAD\'ye ~6 mm uzanacak şekilde açılır; LAD teli geçici olarak hapsolur.', 'Deploy the first stent from D1 back ~6 mm into the proximal LAD, temporarily jailing the LAD wire.') },
      { id: 'pot-1', phase: 'sb', title: w('D1 stenti içinde ilk POT', 'POT inside the D1 stent'), action: w('İlk POT uygula (3.75 mm)', 'Perform 1st POT (3.75 mm)'), note: w('Proksimal LAD segmentindeki 2.5 mm stent 3.75 mm NC balon ile genişletilir (stentin maksimum genişleme limiti gözetilir).', 'Flare the proximal segment of the 2.5 mm stent to 3.75 mm within the stent platform expansion limit.') },
      { id: 'rewire-lad', phase: 'mv', title: w('LAD\'yi distal hücreden yeniden telle', 'Rewire LAD through a distal cell'), action: w('LAD\'yi yeniden telle', 'Rewire distal LAD'), note: w('Distal LAD, karinaya yakın hücreden yeniden tellenir ve hapsolmuş LAD teli çıkarılır.', 'Rewire distal LAD through a distal cell near the carina and remove the jailed wire.') },
      { id: 'open-lad', phase: 'mv', title: w('Stenti LAD\'ye doğru aç', 'Open stent toward LAD'), action: w('LAD ostiumunu balonla aç', 'Dilate cell toward LAD'), note: w('3.0 mm balon ile D1 stentinin yan hücresi distal LAD\'ye doğru genişletilir.', 'Dilate the side cell with a 3.0 mm balloon to create a clean passage for the LAD stent.') },
      { id: 'stent-lad', phase: 'mv', title: w('LAD stentini yerleştir', 'Stent the LAD'), action: w('LAD stentini aç (3.0 mm)', 'Deploy LAD stent (3.0 mm)'), note: w('İkinci stent proksimal LAD\'den distal LAD\'ye uzanarak ilk stentle 6.0 mm boyunca tam çevresel (360°) üst üste biner.', 'Deploy the second stent from proximal to distal LAD, overlapping the first stent circumferentially (360°) for ~6.0 mm.') },
      { id: 'pot-2', phase: 'mv', title: w('İkinci POT (3.75 mm)', 'Second POT (3.75 mm)'), action: w('LAD stenti sonrası POT yap', 'Perform 2nd POT'), note: w('Üst üste binen çift katmanlı proksimal LAD segmenti 3.75 mm NC balon ile duvara tam oturtulur.', 'Appose both overlapping proximal stent layers to the 3.75 mm proximal wall.') },
      { id: 'rewire-d1', phase: 'finish', title: w('D1\'i distal hücreden yeniden telle', 'Rewire D1 through a distal cell'), action: w('D1\'i yeniden telle', 'Rewire D1 via distal cell'), note: w('Karinaya en yakın distal hücreden D1 tekrar tellenir.', 'Recross into D1 through the cell closest to the carina.') },
      { id: 'final-kiss', phase: 'finish', title: w('Final Kissing Balon', 'Final Kissing Balloon'), action: w('Final kissing uygula', 'Perform final kissing'), note: w('3.0 ve 2.5 mm NC balonlar eşzamanlı şişirilerek her iki ostium da şekillendirilir.', 'Simultaneous 3.0 and 2.5 mm NC balloons sculpt both ostia cleanly.') },
      { id: 'final-pot', phase: 'finish', title: w('Final POT', 'Final POT'), action: w('Final POT ile tamamla', 'Finish with Final POT'), note: w('Proksimal LAD 360° iki katmanlı, D1 topuğu tam kaplı ve akım bölünmesi simetriktir.', 'Proximal LAD has 360° two-layer overlap with full D1 heel coverage and symmetric flow division.') }
    ]
  },
  {
    id: 't-tap',
    interactive: true,
    name: w('T / TAP (Kurtarma Stentleme)', 'T / TAP (Bailout Stenting)'),
    short: w('T / TAP', 'T / TAP'),
    summary: w(
      'Provisional sonrası D1 ostiumunda akım sınırlayan diseksiyon geliştiğinde kurtarma (bailout) olarak uygulanan minimal çıkıntılı TAP tekniği.',
      'Provisional-to-TAP bailout when a flow-limiting D1 ostial dissection occurs, adding a minimal-protrusion side-branch stent.'
    ),
    protrusionMm: 2.3,
    steps: [
      { id: 'wire', phase: 'prepare', title: w('Her iki dalı telle', 'Wire both branches'), action: w('LAD ve D1\'i telle', 'Wire LAD & D1'), note: w('Provisional başlangıç: altın tel LAD\'de, turkuaz tel D1\'de.', 'Standard provisional start: gold wire in LAD, teal wire in D1.') },
      { id: 'prep', phase: 'prepare', title: w('Lezyonu hazırla', 'Prepare both branches'), action: w('Predilatasyon yap', 'Predilate'), note: w('Ana dal ve yan dal hazırlanır.', 'Prepare main vessel and side branch plaque.') },
      { id: 'stent-lad', phase: 'mv', title: w('LAD\'yi D1 üzerinden stentle', 'Stent LAD across D1'), action: w('LAD stentini aç', 'Deploy LAD stent'), note: w('3.0 mm LAD stenti D1 ostiumu üzerinden açılır.', 'Deploy the 3.0 mm LAD stent across D1.') },
      { id: 'pot', phase: 'mv', title: w('POT (3.75 mm)', 'POT (3.75 mm)'), action: w('POT uygula', 'Perform POT'), note: w('Proksimal LAD 3.75 mm NC balon ile optimize edilir.', 'Optimize proximal LAD apposition with a 3.75 mm NC balloon.') },
      { id: 'rewire', phase: 'sb', title: w('D1\'i distal hücreden telle', 'Rewire D1 through distal cell'), action: w('D1\'i yeniden telle', 'Rewire D1'), note: w('Distal hücreden D1\'e geçilir ve hapsolmuş tel alınır.', 'Cross into D1 via distal cell and remove the jailed wire.') },
      { id: 'kiss-1', phase: 'sb', title: w('Kissing balon dilatasyonu', 'Kissing balloons'), action: w('Kissing balon yap', 'Inflate kissing balloons'), note: w('LAD ve D1 balonları şişirilerek yan dal ostiumu açılır.', 'Inflate LAD and D1 balloons simultaneously to open the ostium.') },
      { id: 'dissection', phase: 'sb', title: w('D1 diseksiyonu: Kurtarma stenti kararı', 'D1 dissected: bail out to a stent'), action: w('Diseksiyon flebini incele', 'Inspect dissection flap'), note: w('Kissing sonrası D1 ostiumunda intimal diseksiyon flebi ve TIMI akım azalması gelişti: T / TAP kurtarma stenti endikasyonu doğdu.', 'An intimal dissection flap with impaired TIMI flow appears at the D1 ostium: bailout T / TAP stenting is indicated.') },
      { id: 'pos-tap', phase: 'sb', title: w('D1 stentini konumlandır (2.3 mm çıkıntı)', 'Position D1 stent (2.3 mm protrusion)'), action: w('TAP stentini yerleştir', 'Position TAP stent'), note: w('2.5 mm D1 stenti ana dala minimal (~2.3 mm) taşacak biçimde yerleştirilir; LAD içinde park edilmiş 3.0 mm balon hazır bekler. Çıkıntı bırakılmazsa (Plain T) üst topuk 1.8 mm çıplak kalır.', 'Position the 2.5 mm D1 stent with ~2.3 mm protrusion while parking a 3.0 mm LAD balloon. Zero overhang (Plain T) leaves a 1.8 mm bare gap at the D1 heel.') },
      { id: 'deploy-tap', phase: 'finish', title: w('Stenti aç, hafif geri çek ve tekrar şişir', 'Deploy, pull back, re-inflate'), action: w('D1 stentini aç', 'Deploy D1 stent'), note: w('D1 stenti diseksiyonu kapatarak açılır; stent balonu birkaç mm geri çekilip yüksek basınçla tekrar şişirilir.', 'Deploy the D1 stent to tack down the dissection, pull the balloon slightly back, and re-inflate to flare the ostium.') },
      { id: 'kiss-tap', phase: 'finish', title: w('Final TAP Kissing', 'Final TAP Kissing'), action: w('TAP kissing uygula', 'Perform TAP kissing'), note: w('Park edilmiş LAD balonu ve D1 stent balonu eşzamanlı şişirilerek kısa, merkezi tek katmanlı bir neokarina (≤2.0 mm) oluşturulur.', 'Simultaneous inflation of the parked LAD balloon and D1 balloon shapes a short, single-layer central neocarina (≤2.0 mm).') },
      { id: 'repot-tap', phase: 'finish', title: w('Final POT (Yeni karinanın gerisinde)', 'Final POT (short of new carina)'), action: w('Final POT ile tamamla', 'Finish with Final POT'), note: w('3.75 mm NC balon mutlaka neokarinanın proksimalinde tutulur: neokarinaya dokunursa tek katmanlı metalik perde D1 ostiumuna doğru ezilir.', 'Keep the 3.75 mm NC balloon strictly proximal to the neocarina: touching it would bend the single-layer septum back over the D1 ostium.') }
    ]
  },
  {
    id: 'plain-t',
    interactive: false,
    name: w('Plain T (Sıfır Çıkıntı · Karşılaştırma)', 'Plain T (Zero Protrusion · Compare)'),
    short: w('Plain T', 'Plain T'),
    summary: w(
      'Yan dal stentinin karinada sıfır çıkıntıyla bırakıldığı klasik T tekniği; 50° açıda D1 üst topuğunda 1.8 mm çıplak duvar boşluğu bırakır.',
      'Classic T-stenting with zero main-vessel protrusion; at a 50° angle it leaves an un-scaffolded 1.8 mm bare wall gap at the D1 heel.'
    ),
    protrusionMm: 0,
    steps: []
  }
]);

export const TECHNIQUE_BY_ID = Object.freeze(
  Object.fromEntries(TECHNIQUES.map((t) => [t.id, t]))
);

export const INTERACTIVE_TECHNIQUES = Object.freeze(
  TECHNIQUES.filter((t) => t.interactive)
);

/** Benchtop-calibrated final architectural metrics for Compare panel. */
export const TECHNIQUE_METRICS = Object.freeze({
  provisional: {
    sbOstiumLayers: 1,
    clearWindowPct: 65,
    mvWallMaxLayers: 1,
    multiLayerLengthMm: 0,
    carinaMetalLayers: 0,
    carinaLengthMm: 0,
    sbHeelCovered: true,
    bareHeelMm: 0,
    note: w('En düşük metal yükü; neokarina yok, yan dal stenti yok.', 'Lowest metal burden; no neocarina and no side-branch stent.')
  },
  'dk-crush': {
    sbOstiumLayers: 1,
    clearWindowPct: 90,
    mvWallMaxLayers: 3,
    multiLayerLengthMm: 3.9,
    carinaMetalLayers: 2,
    carinaLengthMm: 1.1,
    sbHeelCovered: true,
    bareHeelMm: 0,
    note: w('En geniş D1 açık penceresi (%90) ve tam topuk kaplaması; D1 tarafı duvarda 3 katmanlı kısa ezme zonu.', 'Widest D1 clear ostial window (90%) with full heel coverage; localized 3-layer crush zone on the D1-side wall.')
  },
  'mini-crush': {
    sbOstiumLayers: 2,
    clearWindowPct: 85,
    mvWallMaxLayers: 3,
    multiLayerLengthMm: 3.1,
    carinaMetalLayers: 2,
    carinaLengthMm: 1.3,
    sbHeelCovered: true,
    bareHeelMm: 0,
    note: w('DK Crush\'tan kısa ezme zonu (3.1 mm), fakat D1 ostiumunda 2 katmanlı geçiş.', 'Shorter crush zone than DK crush (3.1 mm), but 2 layers cross the D1 ostium.')
  },
  culotte: {
    sbOstiumLayers: 2,
    clearWindowPct: 61,
    mvWallMaxLayers: 2,
    multiLayerLengthMm: 6.0,
    carinaMetalLayers: 2,
    carinaLengthMm: 1.9,
    sbHeelCovered: true,
    bareHeelMm: 0,
    note: w('Proksimal LAD\'de 6.0 mm boyunca 360° çift katman; tam topuk kaplaması, dar açıda ideal.', '360° two-layer overlap over 6.0 mm in proximal LAD; complete heel coverage, ideal for narrow angles.')
  },
  't-tap': {
    sbOstiumLayers: 1,
    clearWindowPct: 60,
    mvWallMaxLayers: 2,
    multiLayerLengthMm: 2.4,
    carinaMetalLayers: 1,
    carinaLengthMm: 2.0,
    sbHeelCovered: true,
    bareHeelMm: 0,
    note: w('Tek katmanlı 2.0 mm neokarina; provisional kurtarma için hızlı ve tam topuk kaplamalı.', 'Single-layer 2.0 mm neocarina; fast provisional bailout with complete heel coverage.')
  },
  'plain-t': {
    sbOstiumLayers: 1,
    clearWindowPct: 65,
    mvWallMaxLayers: 1,
    multiLayerLengthMm: 0,
    carinaMetalLayers: 0,
    carinaLengthMm: 0,
    sbHeelCovered: false,
    bareHeelMm: 1.8,
    note: w('Neokarina yok ama 50° açıda D1 topuğunda 1.8 mm çıplak duvar (ostial restenoz riski).', 'No neocarina, but leaves a 1.8 mm bare gap at the D1 heel at 50° (ostial restenosis risk).')
  }
});

export const UI_TEXT = Object.freeze({
  tr: {
    kicker: 'KORONER GİRİŞİM · 3B BIFURKASYON & STENT İÇİ SİMÜLATÖR',
    heading: 'Koroner Bifurkasyon Stentleme',
    lead: 'Finet yasasına göre ölçekli LAD–D1 bifurkasyonunda 5 EBC tekniğini adım adım uygulayın, stentin içine girip karina ve yan dal ostiumunu inceleyin.',
    panelCut: '3B DAMAR & STENT İÇİ',
    panelFluoro: 'FLOROSKOPİ · LAO 15° CRA 33°',
    expand: 'Genişlet',
    collapse: 'Daralt',
    stentBoost: 'Stent Boost',
    camCutaway: 'Kesit',
    camEndView: 'Stent İçi (End View)',
    camFly: 'Stent İçi Uçuş',
    camOstium: 'D1 Ostium İçi',
    layersToggle: 'Katman Renkleri',
    flyDepth: 'Lümen İlerleme',
    flyAuto: 'Uçuşu Oynat',
    flyStop: 'Durdur',
    flyBranchLad: 'LAD Tüneli',
    flyBranchD1: 'D1 Ostiuma Gir',
    angleLabel: 'Bifurkasyon Açısı',
    medinaLabel: 'Medina Plak',
    finetBadge: 'Finet Proksimal',
    stepOf: (i, n) => `ADIM ${i} / ${n}`,
    undo: 'Geri',
    play: 'Oynat',
    pause: 'Duraklat',
    restart: 'Baştan',
    allSteps: 'Tüm Adımlar',
    compareTitle: 'Sonuçları Yan Yana Karşılaştır (Stent İçi & Katmanlar)',
    compareHint: 'İki tekniğin final stent mimarisini senkronize kamera ile karşılaştırın: birini döndürünce diğeri de döner.',
    compareWith: 'ile karşılaştır',
    compareCut: 'Kesit (Cut open)',
    compareEnd: 'Stent İçi (End view)',
    compareLayers: 'Katmanlar (Layers)',
    mOstiumLayers: 'D1 ostium metal katmanı',
    mClearWindow: 'D1 en geniş açık pencere',
    mMvWall: 'LAD duvarı maks. katman',
    mCarina: 'Neokarina metal',
    mHeel: 'D1 üst topuk kaplama',
    covered: 'Tam kaplı',
    bare: (mm) => `${mm} mm çıplak`,
    none: 'Yok',
    layerCount: (n) => `${n} katman`,
    legend1: '1 katman',
    legend2: '2 katman',
    legend3: '3 katman',
    legendLadWire: 'LAD teli (0.014")',
    legendD1Wire: 'D1 teli (0.014")',
    legendPlaque: 'Medina plak',
    legendDissection: 'Diseksiyon flebi'
  },
  en: {
    kicker: 'CORONARY INTERVENTION · 3D BIFURCATION & INSIDE-STENT SIMULATOR',
    heading: 'Coronary Bifurcation Stenting',
    lead: 'Step through 5 EBC techniques in a Finet-sized LAD–D1 bifurcation, fly inside the stent lumen to inspect struts at the carina and side-branch ostium, and compare final metal layers.',
    panelCut: '3D VESSEL & INSIDE STENT',
    panelFluoro: 'FLUOROSCOPY · LAO 15° CRA 33°',
    expand: 'Expand',
    collapse: 'Collapse',
    stentBoost: 'Stent Boost',
    camCutaway: 'Cut Open',
    camEndView: 'Inside Stent (End View)',
    camFly: 'Inside-Stent Fly-Through',
    camOstium: 'Inside D1 Ostium',
    layersToggle: 'Layer Colors',
    flyDepth: 'Lumen Depth',
    flyAuto: 'Auto Fly',
    flyStop: 'Stop',
    flyBranchLad: 'LAD Tunnel',
    flyBranchD1: 'Enter D1 Ostium',
    angleLabel: 'Bifurcation Angle',
    medinaLabel: 'Medina Plaque',
    finetBadge: 'Finet Proximal',
    stepOf: (i, n) => `STEP ${i} OF ${n}`,
    undo: 'Undo',
    play: 'Play',
    pause: 'Pause',
    restart: 'Restart',
    allSteps: 'All Steps',
    compareTitle: 'Compare Final Results Side by Side (Inside Stent & Layers)',
    compareHint: 'Inspect two finished stent architectures with linked cameras: drag either viewport to orbit both simultaneously.',
    compareWith: 'with',
    compareCut: 'Cut open',
    compareEnd: 'Inside stent (End view)',
    compareLayers: 'Layers',
    mOstiumLayers: 'D1 ostium metal layers',
    mClearWindow: 'D1 largest clear window',
    mMvWall: 'LAD wall max layers',
    mCarina: 'Neocarina metal',
    mHeel: 'D1 heel coverage',
    covered: 'Covered',
    bare: (mm) => `${mm} mm bare`,
    none: 'None',
    layerCount: (n) => `${n} layer${n > 1 ? 's' : ''}`,
    legend1: '1 layer',
    legend2: '2 layers',
    legend3: '3 layers',
    legendLadWire: 'LAD wire (0.014")',
    legendD1Wire: 'D1 wire (0.014")',
    legendPlaque: 'Medina plaque',
    legendDissection: 'Dissection flap'
  }
});
