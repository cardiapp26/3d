// Texts of the AF mapping panel (afmap-panel.js): scenarios, maps,
// resolutions, ablation and its outcome, and the reading at the catheter.
// Written after Cardiac Mapping, 5th ed. (Shenasa, Hindricks, Callans,
// Miller, Josephson; Wiley 2019): chapter 38 (Narayan et al., rotor
// mapping), chapter 52 (electrogram-based mapping and ablation in AF:
// CFAE, dominant frequency) and chapter 53 (Saeed, Berenfeld, Oral: phase
// mapping). The substrate levers of the multiple wavelet scenario (ERP, CV,
// wavelength) follow the Handbook of cardiac electrophysiology, 3.6A.
// The medium and its numbers are the model's own.

export const AFMAP_TEXT = {
  tr: {
    tab: 'AF haritalama',
    heading: 'AF haritalama: rotor, faz, DF ve CFAE',
    intro: '48 × 48 mm\'lik bir atriyal doku yaprağında üç saniyelik AF. Aynı kayıttan dört harita çıkar: anlık aktivasyon, faz (Hilbert) ve faz singülariteleri (PS), dominant frekans (DF) ve fraksiyonasyon (CFE-mean). Haritaya tıklayarak (ya da ok tuşlarıyla) kateteri taşıyın: yandaki EGM, sayılan defleksiyonlar, spektrum ve okumalar o noktaya aittir.',
    scenario: 'Senaryo', map: 'Harita', resolution: 'Elektrot çözünürlüğü', ablation: 'Ablasyon', site: 'Noktaya git',
    erp: 'Refrakter periyot (ERP)', cv: 'İletim hızı (CV)',
    leverOption: (scale, ms) => scale === 1 ? `Temel (≈ ${ms})` : `× ${String(scale).replace('.', ',')} (≈ ${ms})`,
    sitePick: 'Seçin…',
    sites: { core: 'Rotor çekirdeği bölgesi', pivot: 'Rotorun pivotu (PS)', fibrosis: 'Yama kenarı (çift potansiyel)', block: 'Yamanın ortası (2:1 iletim)', periphery: 'Uzak doku', centre: 'Merkez', edge: 'Kenar' },
    maps: { activation: 'Anlık aktivasyon', phase: 'Faz ve PS', df: 'Dominant frekans (DF)', cfae: 'Fraksiyonasyon (CFE-mean)' },
    resolutions: { full: 'Yüksek çözünürlük (her mm)', basket: 'Basket 64 kutup (6 mm aralık)', basketPoor: 'Basket, elektrotların yarısı temassız' },
    ablations: { none: 'Yok', core: 'Rotor çekirdeğine disk (4 mm)', line: 'Çekirdekten kenara hat', cfae: 'CFAE noktalarına ablasyon' },
    play: 'Oynat', pause: 'Durdur', truth: 'Gerçek PS (beyaz halka)', time: 'Zaman',
    legend: {
      activation: 'koyu: dinlenim · sarı: aktive doku',
      phase: 'faz çemberi (-π…π) · beyaz halka: gerçek PS · sarı ×: haritanın bulduğu PS · lacivert: sinyal yok',
      df: (lo, hi) => `DF ${lo}-${hi} Hz · kırmızı yüksek, mor düşük`,
      cfae: 'kırmızı: CFE-mean < 120 ms (CFAE) · turuncudan mora: uzayan aralık · lacivert: 3\'ten az defleksiyon',
      catheter: 'beyaz dolu uç: kateter (3 mm elektrot)',
      patch: 'kesikli çerçeve: fibrotik yama, açık çizgiler: iletmeyen septalar'
    },
    traceTitle: (x, y) => `EGM (${x}, ${y} mm) · çentik: defleksiyon`,
    spectrumTitle: 'Spektrum · gölge: DF bandı (3-12 Hz)',
    threshold: 'tespit eşiği', noSignal: 'sinyal yok',
    bridge: { text: 'Aynı konuyu 3B elektroanatomik haritada (AF senaryosu, faz modu) görün: ', button: '3B haritada aç' },
    readout: {
      siteGroup: (x, y) => `Kateter (${x}, ${y} mm)`, sheetGroup: 'Tüm harita (3 s)',
      amplitude: 'Genlik (yaprağın tipik sinyaline göre)', beats: 'Defleksiyon (3 s, eşiği geçen)', perBeat: 'Vuru başına defleksiyon',
      kinds: { none: 'eşik altı', single: 'tek potansiyel', partly: 'yer yer çift', double: 'çift potansiyel', fractionated: 'fraksiyone' },
      df: 'DF', regularity: 'Düzenlilik indeksi', cfe: 'CFE-mean', cfeNone: '- (3\'ten az defleksiyon)', cfae: 'CFAE (CFE-mean < 120 ms)', yes: 'evet', no: 'hayır', noSignal: 'sinyal yok', afOver: 'ölçülmez: AF kayıt içinde bitti',
      dfRange: 'DF aralığı', truePs: 'Gerçek PS (kare başına)', mappedPs: 'Haritadaki PS (kare başına)', precision: 'Haritadaki PS\'nin gerçeğe yakın olanı', core: 'Rotor çekirdeği', spread: 'Çekirdek gezinmesi',
      outcome: 'Ablasyon sonrası', substrate: 'Sonuç',
      erp: 'ERP', cv: 'CV', wavelength: 'Dalga boyu (CV × ERP)', perSide: 'Yaprak kenarı / dalga boyu', psStart: 'Gerçek PS, ilk 0,5 s (kare başına)', afEnd: 'AF\'nin bittiği an'
    },
    outcomes: { persists: 'AF sürüyor', organized: 'Düzenli reentriye döndü (organize AT benzeri)', terminated: 'AF sonlandı' },
    verdicts: {
      silent: 'Sinyal yok: bu doku hiç etkinleşmiyor (iletim bloğu). DF, CFE-mean ve faz hesaplanmaz; haritada lacivert görünür.',
      pivot: (pct) => `Rotorun pivotu (PS): elektrotun altında dokunun tüm fazları bir arada, aktivasyonlar birbirini götürür. Sinyal düşük voltajlı ve süreklidir (tipik sinyale göre % ${pct}), tespit eşiğine ulaşmaz: defleksiyon sayılmaz, CFE-mean hesaplanamaz. DF genlikten bağımsızdır ve rotorunkidir. Kateteri 2-3 mm kaydırın: aynı DF'de keskin, tek potansiyel.`,
      rotorCore: 'Rotor çekirdeği bölgesi: DF en yüksek ve düzenli; her vuruda tek, keskin potansiyel, bu yüzden CFE-mean siklus uzunluğuna eşittir ve CFAE değildir. Faz haritasında renkler bu bölgenin ortasındaki PS\'nin çevresinde döner.',
      doublePotentials: 'Çift potansiyel: elektrot bir septumun iki yanındaki iki ayrı aktivasyonu görüyor (vuru başına 2 defleksiyon). CFE-mean siklusun yarısına düştüğü için CFAE sayılır, ama DF rotorunkiyle aynıdır: doku rotoru 1:1 izliyor. Fraksiyonasyon pasiftir, sürücü değildir.',
      cfaeSite: 'Fraksiyone sinyal (CFAE): elektrot, septalarla ayrılmış ve farklı zamanlarda (kimi 1:1, kimi 2:1) etkinleşen komşu koridorları birlikte görür; aynı siklusta birkaç defleksiyon. Pasif bir iletim bozukluğudur, sürücü değildir: DF rotorunkini aşmaz.',
      driven: 'Rotorun 1:1 sürdüğü doku: DF rotorunkiyle aynı, her vuruda tek potansiyel, düzenli.',
      slowed: 'Fibrilatuvar iletim: bu bölge rotoru 1:1 izleyemiyor (yamanın ortasında 2:1), DF rotorunkinden düşük ve CFE-mean uzun. Fraksiyone değil ama sürücü de değil: en yüksek DF\'li bölgeye bakın.',
      wavelets: 'Çoklu dalgacık: PS\'ler kısa ömürlü ve gezgin; sabit bir sürücü yok.',
      falsePs: 'Haritadaki PS\'lerin çoğu gerçekte yok: elektrot aralığı ve interpolasyon sahte rotor üretir.',
      leverEnded: 'Dalga boyu yaprağa göre uzun: her cephenin arkasındaki uyarılamaz doku büyüdü, yeterli sayıda dalgacık sığmıyor. Dalgacıklar birbirini ve kenarı söndürüyor, AF kendiliğinden bitiyor.',
      leverShort: 'Kısa dalga boyu: yaprağa çok sayıda dalgacık sığar, AF kendini sürdürür.'
    },
    scenarios: {
      rotor: {
        name: 'Kararlı rotor + fibrotik yama',
        lesson: [
          'Tek bir kararlı rotor tüm yaprağı sürer; soru, haritaların onu nasıl bulduğudur.',
          'Faz haritasını oynatın: renkler tek bir noktanın (PS) çevresinde döner, bu noktada faz tanımsızdır.',
          '"Rotor çekirdeği bölgesi"nde EGM düzenlidir: her vuruda tek potansiyel, en yüksek DF. "Rotorun pivotu"na geçin: sinyal çok küçüktür ve tespit eşiğini geçmez, ama DF aynıdır.',
          'DF haritası: rotor ve 1:1 sürdüğü doku aynı yüksek DF\'yi gösterir; yamanın ortası 2:1 iletir ve DF yarıya iner (fibrilatuvar iletim).',
          'CFAE haritası: fraksiyonasyon yalnız yamadadır ve 2:1 ileten ortanın çevresinde toplanır: 1:1 ve 2:1 koridorların buluştuğu yerde ve bir septanın iki yanında (çift potansiyel). Pasiftir, sürücü değildir.',
          'Çözünürlüğü "Basket" yapın: tek rotorun yanında sahte PS\'ler belirir.',
          'Ablasyonları karşılaştırın: çekirdeğe disk AF\'yi organize eder, çekirdekten kenara hat sonlandırır, CFAE noktalarının ablasyonu AF\'yi durdurmaz.'
        ],
        truth: 'Rotor yaprağın sol orta bölümünde, yaklaşık bir milimetre içinde gezinerek döner. Sağdaki fibrotik yamada lifler boyunca uzanan iletmeyen septalar (5 mm\'lik parçalar, aralarında 1 mm boşluk, tuğla düzeninde) ve daha az uyarılabilir, refrakterliği uzun doku vardır.'
      },
      wavelets: {
        name: 'Çoklu dalgacık (spiral kırılması)',
        lesson: 'Faz haritasında aynı anda çok sayıda PS doğar, gezinir ve söner. DF haritası düzensizdir ve kalıcı bir maksimum yoktur. Tek bir noktaya yapılan ablasyon AF\'yi durdurmaz. Şimdi ERP\'yi uzatın: değişiklik kaydın başında, aynı AF anından itibaren uygulanır. Dalga boyu (CV × ERP) uzar, yaprağa sığan dalgacık sayısı azalır ve ERP × 1,6\'da AF yaklaşık bir saniyede kendiliğinden biter. ERP\'yi kısaltmak ya da CV\'yi yavaşlatmak dalga boyunu kısaltır ve AF\'yi sürdürür; CV\'yi hızlandırmak ERP\'yi uzatmakla aynı yöndedir. El kitabı (3.6A): AF\'nin kendini sürdürmesi için birkaç (genellikle altı veya daha fazla) dalgacığın bir arada var olabileceği alan gerekir; bu ancak her dalga cephesinin arkasındaki uyarılamaz doku yeterince küçükse mümkündür. Bu yüzden yavaş iletim ve kısa refrakter periyot AF\'yi kolaylaştırır; atriyal genişleme de dalgacıklara ayrılan yüzeyi artırarak AF\'yi kolaylaştırır (modelde yaprak kenarı / dalga boyu oranı).',
        truth: 'Kırılan spiraller sürekli yeni dalgacıklar üretir; hiçbiri uzun yaşamaz.'
      }
    },
    ablationText: {
      none: 'Bir ablasyon seçin: model aynı andan başlayıp kaydı lezyonlarla sürdürür.',
      core: 'Rotor çekirdeğine disk: dalga lezyonun çevresine tutunur. AF düzenli bir reentriye dönebilir (kitapta: rotor bölgesinde ablasyonla AF\'nin organize AT\'ye dönmesi).',
      line: 'Çekirdekten iletmeyen kenara uzanan hat: spiralin ucu sınırla birleşir ve döngü kapanır. AF sonlanır.',
      cfae: 'CFAE noktalarının ablasyonu (CFE-mean < 120 ms olan her nokta, 3 mm\'lik lezyonlarla): fraksiyone noktalar yok olur ama rotor yerinde döner, AF sürer. CFAE özgül değildir (Bölüm 52).'
    },
    source: 'Kaynak: Cardiac Mapping, 5. baskı (Wiley 2019). Bölüm 53: faz Hilbert dönüşümüyle hesaplanır, genlik değişiminden etkilenmez; tüm faz aralığını kaplayan dönüşün merkezi PS\'dir; basket kateterde elektrot aralığı aliasing yapar, elektrotların %50\'ye varanında temas olmayabilir. Bölüm 52: CFAE = < 120 ms ortalama siklus ya da ≥ 2 defleksiyon; yüksek DF bölgeleri periyodik ve fraksiyonesizdir, yanlarındaki fraksiyonasyon dalga kırılmasıdır; meta-analizde PVI\'ye CFAE eklemenin yararı yalnız paroksismal olmayan AF\'de (RR 1,35). Bölüm 38: FIRM, 64 kutuplu basket; CONFIRM\'de bir yılda AF\'siz %82,4, FIRM\'e kör %44,9; bazı serilerde daha düşük (Buch: %38). El kitabı 3.6A: çoklu dalgacık modeli; kendini sürdüren AF için genellikle altı veya daha fazla dalgacık; yavaş iletim, kısa refrakter periyot ve atriyal genişleme AF\'yi kolaylaştırır. Ortam ve sayılar öğretim için tasarlanmıştır; dalgacık eşiği modelin kendi eşiğidir.'
  },
  en: {
    tab: 'AF mapping',
    heading: 'AF mapping: rotor, phase, DF and CFAE',
    intro: 'Three seconds of AF in a 48 × 48 mm sheet of atrial muscle. Four maps come from the same recording: the instantaneous activation, the phase (Hilbert) with its phase singularities (PS), the dominant frequency (DF) and the fractionation (CFE-mean). Click the map (or use the arrow keys) to move the catheter: the electrogram beside it, the counted deflections, the spectrum and the readings belong to that point.',
    scenario: 'Scenario', map: 'Map', resolution: 'Electrode resolution', ablation: 'Ablation', site: 'Go to site',
    erp: 'Refractory period (ERP)', cv: 'Conduction velocity (CV)',
    leverOption: (scale, ms) => scale === 1 ? `Baseline (≈ ${ms})` : `× ${scale} (≈ ${ms})`,
    sitePick: 'Choose…',
    sites: { core: 'Rotor core region', pivot: 'Rotor pivot (PS)', fibrosis: 'Patch border (double potentials)', block: 'Patch middle (2:1 conduction)', periphery: 'Remote tissue', centre: 'Centre', edge: 'Edge' },
    maps: { activation: 'Instantaneous activation', phase: 'Phase and PS', df: 'Dominant frequency (DF)', cfae: 'Fractionation (CFE-mean)' },
    resolutions: { full: 'High resolution (every mm)', basket: 'Basket 64 poles (6 mm apart)', basketPoor: 'Basket, half the electrodes out of contact' },
    ablations: { none: 'None', core: 'Disc on the rotor core (4 mm)', line: 'Line from the core to the edge', cfae: 'Ablation of every CFAE site' },
    play: 'Play', pause: 'Pause', truth: 'True PS (white ring)', time: 'Time',
    legend: {
      activation: 'dark: rest · yellow: activated tissue',
      phase: 'phase wheel (-π…π) · white ring: true PS · yellow ×: PS found by the map · navy: no signal',
      df: (lo, hi) => `DF ${lo}-${hi} Hz · red high, purple low`,
      cfae: 'red: CFE-mean < 120 ms (CFAE) · orange to purple: longer interval · navy: fewer than 3 deflections',
      catheter: 'solid white tip: catheter (3 mm electrode)',
      patch: 'dashed frame: fibrotic patch, light lines: non-conducting septa'
    },
    traceTitle: (x, y) => `EGM (${x}, ${y} mm) · ticks: deflections`,
    spectrumTitle: 'Spectrum · shaded: DF band (3-12 Hz)',
    threshold: 'detection threshold', noSignal: 'no signal',
    bridge: { text: 'See the same topic on the 3D electroanatomical map (AF scenario, phase mode): ', button: 'Open in 3D map' },
    readout: {
      siteGroup: (x, y) => `Catheter (${x}, ${y} mm)`, sheetGroup: 'Whole map (3 s)',
      amplitude: 'Amplitude (against the sheet\'s typical signal)', beats: 'Deflections (3 s, above threshold)', perBeat: 'Deflections per beat',
      kinds: { none: 'below threshold', single: 'single potential', partly: 'partly double', double: 'double potentials', fractionated: 'fractionated' },
      df: 'DF', regularity: 'Regularity index', cfe: 'CFE-mean', cfeNone: '- (fewer than 3 deflections)', cfae: 'CFAE (CFE-mean < 120 ms)', yes: 'yes', no: 'no', noSignal: 'no signal', afOver: 'not measured: AF ended in the recording',
      dfRange: 'DF range', truePs: 'True PS (per frame)', mappedPs: 'PS on the map (per frame)', precision: 'Map PS close to a true one', core: 'Rotor core', spread: 'Core wandering',
      outcome: 'After ablation', substrate: 'Outcome',
      erp: 'ERP', cv: 'CV', wavelength: 'Wavelength (CV × ERP)', perSide: 'Sheet side / wavelength', psStart: 'True PS, first 0.5 s (per frame)', afEnd: 'AF ends at'
    },
    outcomes: { persists: 'AF persists', organized: 'Turned into a regular reentry (organized AT-like)', terminated: 'AF terminated' },
    verdicts: {
      silent: 'No signal: this tissue never activates (conduction block). DF, CFE-mean and phase are not computed; it shows navy on the map.',
      pivot: (pct) => `Rotor pivot (PS): under the electrode every phase of the tissue is present at once and the activations cancel. The signal is low-voltage and continuous (${pct} % of the typical signal) and does not reach the detection threshold: no deflection is counted and CFE-mean cannot be computed. DF does not depend on amplitude and is the rotor's. Move the catheter 2-3 mm: a sharp single potential at the same DF.`,
      rotorCore: 'Rotor core region: the highest DF, regular; one sharp potential per beat, so CFE-mean equals the cycle length and it is not CFAE. On the phase map the colours turn around the PS in the middle of this region.',
      doublePotentials: 'Double potentials: the electrode sees two separate activations on either side of a septum (2 deflections per beat). CFE-mean falls to half the cycle, so it counts as CFAE, yet DF equals the rotor\'s: the tissue follows the rotor 1:1. The fractionation is passive, not the driver.',
      cfaeSite: 'Fractionated signal (CFAE): the electrode sees neighbouring corridors, separated by septa, that activate at different times (some 1:1, some 2:1); several deflections in one cycle. A passive conduction disturbance, not the driver: its DF does not exceed the rotor\'s.',
      driven: 'Tissue the rotor drives 1:1: the same DF as the rotor, one potential per beat, regular.',
      slowed: 'Fibrillatory conduction: this area cannot follow the rotor 1:1 (2:1 in the middle of the patch), its DF is below the rotor\'s and CFE-mean is long. Not fractionated, yet not the driver either: look for the highest DF.',
      wavelets: 'Multiple wavelets: PS are short-lived and wandering; there is no fixed driver.',
      falsePs: 'Most PS on the map do not exist: electrode spacing and interpolation create false rotors.',
      leverEnded: 'The wavelength is long for the sheet: the inexcitable tissue behind each front has grown and too few wavelets fit. The wavelets extinguish each other and at the edges, and AF ends by itself.',
      leverShort: 'Short wavelength: many wavelets fit in the sheet and AF sustains itself.'
    },
    scenarios: {
      rotor: {
        name: 'Stable rotor + fibrotic patch',
        lesson: [
          'One stable rotor drives the whole sheet; the question is how the maps find it.',
          'Play the phase map: the colours turn around one point (PS) where the phase is undefined.',
          'At "Rotor core region" the electrogram is regular: one potential per beat, the highest DF. Go to "Rotor pivot": the signal is very small and does not cross the detection threshold, yet its DF is the same.',
          'DF map: the rotor and the tissue it drives 1:1 share the same high DF; the middle of the patch conducts 2:1 and its DF halves (fibrillatory conduction).',
          'CFAE map: fractionation lies only in the patch and gathers around its 2:1 middle: where 1:1 and 2:1 corridors meet, and on either side of a septum (double potentials). It is passive, not the driver.',
          'Set the resolution to "Basket": false PS appear beside the single rotor.',
          'Compare the ablations: a disc on the core organizes AF, a line from the core to the edge terminates it, ablating the CFAE sites does not stop it.'
        ],
        truth: 'The rotor turns in the left middle of the sheet, wandering within about a millimetre. The fibrotic patch on the right holds non-conducting septa along the fibres (5 mm pieces with 1 mm gaps, staggered like bricks) in less excitable tissue with a longer refractory period.'
      },
      wavelets: {
        name: 'Multiple wavelets (spiral breakup)',
        lesson: 'On the phase map many PS appear, wander and vanish at once. The DF map is patchy without a lasting maximum. Ablation at one point does not stop the AF. Now lengthen the ERP: the change applies from the start of the recording, from the same moment of AF. The wavelength (CV × ERP) grows, fewer wavelets fit in the sheet, and at ERP × 1.6 AF ends by itself in about a second. Shortening the ERP or slowing the CV shortens the wavelength and keeps AF going; speeding the CV acts like lengthening the ERP. Handbook (3.6A): for AF to be self-sustaining there must be room for several (usually six or more) wavelets to coexist, which is only possible if the inexcitable tissue behind each wavefront is small enough. Slow conduction and a short refractory period therefore favour AF; atrial enlargement favours it too by adding surface for the wavelets (in the model, the sheet side / wavelength ratio).',
        truth: 'Breaking spirals keep producing new wavelets; none lives long.'
      }
    },
    ablationText: {
      none: 'Choose an ablation: the model continues the recording from the same moment with the lesions.',
      core: 'A disc on the rotor core: the wave anchors around the lesion. AF may turn into a regular reentry (in the book: AF organizing into AT on ablation at a rotor site).',
      line: 'A line from the core to the non-conducting edge: the spiral tip joins the boundary and the loop closes. AF terminates.',
      cfae: 'Ablation of the CFAE sites (every site with CFE-mean < 120 ms, with 3 mm lesions): the fractionated sites go but the rotor keeps turning and AF persists. CFAE is not specific (chapter 52).'
    },
    source: 'Source: Cardiac Mapping, 5th ed. (Wiley 2019). Chapter 53: the phase is computed with the Hilbert transform, independent of amplitude changes; the centre of a turn covering the whole phase range is a PS; with basket catheters electrode spacing causes aliasing and up to 50 % of electrodes may lack contact. Chapter 52: CFAE = mean cycle < 120 ms or ≥ 2 deflections; high-DF sites are periodic without fractionation, fractionation beside them is wavebreak; in meta-analysis adding CFAE to PVI helped only non-paroxysmal AF (RR 1.35). Chapter 38: FIRM, a 64-pole basket; in CONFIRM 82.4 % AF-free at one year versus 44.9 % FIRM-blinded; lower in some series (Buch: 38 %). Handbook 3.6A: the multiple wavelet model; usually six or more wavelets for self-sustaining AF; slow conduction, a short refractory period and atrial enlargement favour AF. The medium and its numbers are designed for teaching; the wavelet threshold is the model\'s own.'
  }
};
