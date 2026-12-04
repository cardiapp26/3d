// Texts of the segmental isthmus line on the ring (ep-flutter-view.js, ep-flutter-circuit.js ctiLineStep)
// and of the live block check's directions (blockDirections): Handbook 8.6A, Tracings 8.6a-ii, iv and v.
// Merged into LIVE_TEXT[lang].circuit as `line` and `dirs` (ep-live-text.js).

export const CTI_LINE_TEXT = Object.freeze({
  tr: {
    btn: 'CTI hattı',
    title: 'Segmental CTI hattı, proksimal CS pacing sırasında (el kitabı 8.6A)',
    moves: { advance: '← Halkaya', withdraw: 'IVC\'ye →', rf: 'RF', lra: 'LRA\'dan pace', restart: 'Baştan' },
    kinds: { v: 'V baskın, A küçük: halkanın ventrikül tarafı, hattın başlangıcı', a: 'A baskın, V küçük ya da yok: atriyal istmus', none: 'elektrogram yok: IVC, hattın sonu' },
    egm: (x) => `ABL d, durak ${x.pos + 1}/${x.n + 1} (halkadan IVC'ye): ${x.kindText}${x.lesioned ? ' · bu noktada lezyon var' : ''}`,
    last: {
      lesion: (x) => `RF ${x.app}: ${x.seg + 1}. noktada lezyon.`,
      already: (x) => `RF ${x.app}: bu noktada zaten lezyon var; boşluk başka yerde.`,
      noTissue: 'IVC\'de elektrogram yok: RF verilmez, hat burada biter.'
    },
    gaps: (n) => `${n} noktada iletim sürüyor (boşluk). CS pacing sırasında Halo dizisi değişmedi: dalga istmustan geçip lateral duvardan yukarı çıkıyor, Halo 9-10 en son.`,
    flip: (app) => `Son boşluk ${app}. uygulamada kapandı ve Halo dizisi o anda döndü: Halo 1-2 52 ms gecikti, 1-9 kutupları ters sırada, aktivasyon tümüyle saat yönü tersi. Saat yönünde (CS'den laterale) istmus bloğu.`,
    lraPrompt: 'Bu yalnız bir yönü gösterir. Çift yönlü blok için şimdi düşük lateral sağ atriyumdan (Halo 1-2) pace edin ve proksimal CS\'ye ulaşma süresine bakın.',
    lra: (x) => (x.block
      ? `LRA pacing: LRA-PCS ${x.interval} ms (blok öncesi ${x.before} ms, ${x.interval - x.before} ms gecikme); Halo dizisi değişmedi. Saat yönü tersine de blok: çift yönlü istmus bloğu.`
      : `LRA pacing: LRA-PCS ${x.interval} ms: dalga istmustan proksimal CS'ye kısa yoldan geçiyor; istmus iletiyor.`),
    bidirectional: 'Çift yönlü blok en iyi başarı göstergesidir: tipik flutter nüksü çok nadirdir.',
    af: 'CTI bloğu sık eşlik eden AF\'nin nüksünü önlemez.',
    haloTitle: 'Halo, proksimal CS pacing (ms, uyarıdan)',
    haloLegend: (flipped) => (flipped ? 'koyu: şimdi · soluk: blok öncesi' : 'şimdiki dizi'),
    note: 'Hat halkanın ventrikül tarafında, V görülüp A\'nın kaybolmak üzere olduğu yerde başlar; kateter IVC\'ye doğru geri çekilirken her noktada lezyon verilir, elektrogram kaybolunca biter (genellikle 2-3 cm). Sürekli olduğu sürece yeri kritik değildir. Uygulama CS pacing sırasında yapılırsa son boşluk kapandığı anda Halo dizisi döner (Trase 8.6a-v: 8. uygulama) ve gereksiz lezyon verilmez; yine de çift yönlü blok için düşük lateral RA pacing gerekir. Nokta sayısı, genlikler ve Halo zamanları öğretim değeridir; 52 ms (Trase 8.6a-iv) ve LRA-PCS 108/172 ms (Trase 8.6a-ii) el kitabındandır.'
  },
  en: {
    btn: 'CTI line',
    title: 'Segmental CTI line during proximal CS pacing (Handbook 8.6A)',
    moves: { advance: '← Annulus', withdraw: 'IVC →', rf: 'RF', lra: 'Pace LRA', restart: 'Restart' },
    kinds: { v: 'V dominant, small A: ventricular side of the annulus, start of the line', a: 'A dominant, small or no V: atrial isthmus', none: 'no electrogram: IVC, end of the line' },
    egm: (x) => `ABL d, stop ${x.pos + 1}/${x.n + 1} (annulus to IVC): ${x.kindText}${x.lesioned ? ' · lesion here' : ''}`,
    last: {
      lesion: (x) => `RF ${x.app}: lesion at site ${x.seg + 1}.`,
      already: (x) => `RF ${x.app}: this site already has a lesion; the gap is elsewhere.`,
      noTissue: 'No electrogram at the IVC: no RF here, the line ends here.'
    },
    gaps: (n) => `Conduction persists at ${n} site${n === 1 ? '' : 's'} (gaps). During CS pacing the Halo sequence is unchanged: the wave crosses the isthmus and climbs the lateral wall, Halo 9-10 last.`,
    flip: (app) => `The last gap closed with application ${app} and the Halo sequence flipped at that moment: Halo 1-2 is 52 ms later, poles 1-9 are reversed, activation is entirely counterclockwise. Clockwise isthmus block (CS to lateral).`,
    lraPrompt: 'This shows one direction only. For bidirectional block now pace from the low lateral right atrium (Halo 1-2) and read the time to the proximal CS.',
    lra: (x) => (x.block
      ? `LRA pacing: LRA-PCS ${x.interval} ms (${x.before} ms before block, ${x.interval - x.before} ms later); the Halo sequence is unchanged. Counterclockwise block too: bidirectional isthmus block.`
      : `LRA pacing: LRA-PCS ${x.interval} ms: the wave crosses the isthmus straight to the proximal CS; the isthmus conducts.`),
    bidirectional: 'Bidirectional block is the best predictor of success: recurrence of typical flutter is very rare.',
    af: 'CTI block does not prevent the often coexisting AF from recurring.',
    haloTitle: 'Halo, proximal CS pacing (ms from stimulus)',
    haloLegend: (flipped) => (flipped ? 'dark: now · faded: before block' : 'current sequence'),
    note: 'The line starts on the ventricular side of the annulus, where a V is seen and the A just disappears; lesions are delivered as the catheter is withdrawn towards the IVC, and the line ends where no electrogram is seen (usually 2-3 cm). As long as it is continuous its exact location is not critical. Ablating during CS pacing shows the Halo flip the moment the last gap closes (Tracing 8.6a-v: the 8th application) and spares further lesions; low lateral RA pacing is still needed for bidirectional block. The number of sites, the amplitudes and the Halo times are teaching values; the 52 ms (Tracing 8.6a-iv) and LRA-PCS 108/172 ms (Tracing 8.6a-ii) are from the handbook.'
  }
});

/** Directions of block from the live check (ep-flutter-circuit.js blockDirections), appended to the readout. */
export const CTI_DIRS_TEXT = Object.freeze({
  tr: {
    needLra: 'Saat yönünde blok gösterildi; çift yönlü blok için düşük lateral RA\'dan (burada hattın lateralindeki ABL d) da pace edin.',
    needCs: 'Saat yönü tersine blok gösterildi; proksimal CS\'den (CS 9-10) de pace edin.',
    bidirectional: 'İki yönde de blok: çift yönlü istmus bloğu. CTI bloğu AF nüksünü önlemez.'
  },
  en: {
    needLra: 'Clockwise block shown; for bidirectional block pace the low lateral RA as well (here ABL d, lateral to the line).',
    needCs: 'Counterclockwise block shown; pace the proximal CS (CS 9-10) as well.',
    bidirectional: 'Block in both directions: bidirectional isthmus block. CTI block does not prevent AF recurrence.'
  }
});
