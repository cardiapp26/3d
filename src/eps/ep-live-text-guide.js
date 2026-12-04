// Texts of the guided minimum diagnostic EP study (ep-live-protocol-guide.js; Handbook ch. 2, "Minimum protocol for
// diagnostic electrophysiology studies" and its variations, pp. 51-52; expected values ch. 9 p. 236): the clinical stems,
// the order feedback with the handbook's rationale, the six steps with their measurements, the results sheet, the
// "VA absent" note and the add-on maneuvers. ep-live-text.js merges them into LIVE_TEXT as `guide`.

import { ERP_DRIVES, REFRACTORY_RANGE, SINUS_NODE_RANGE } from './ep-live-maneuvers.js';
import { EXTRA, INTERVAL_RANGE } from './ep-live-protocol-guide.js';

const range = (r) => r.join('-');
const sec = (lang, ms) => (lang === 'tr' ? String(ms / 1000).replace('.', ',') : String(ms / 1000));
const W = {
  tr: {
    grade: { normal: 'normal', short: 'kısa', long: 'uzun' }, expected: 'beklenen', times: 'kez', narrow: 'dar', wide: 'geniş',
    rhythm: { sinus: 'sinüs', junctional: 'kavşak ritmi', at: 'atriyal taşikardi', flutter: 'atriyal flutter', af: 'AF', vt: 'VT' },
    qrs: { narrow: 'dar', preexcited: 'preeksite (delta dalgası)', lbbb: 'LBBB', rbbb: 'RBBB', wide: 'geniş' },
    seq: { concentric: 'konsantrik', eccentric: 'eksantrik' },
    induced: (x, at) => `taşikardi indüklendi: ${at} (${x.length > 1 ? `${x.length} ${W.tr.times}; ` : ''}siklus ${x[0].cl ?? '?'} ms, ${x[0].wide ? 'geniş' : 'dar'} QRS; DC şokla sonlandırıldı)`,
    after: (x) => `adımdan sonra taşikardi sürüyordu (siklus ${x.cl ?? '?'} ms, ${x.wide ? 'geniş' : 'dar'} QRS): DC şokla sonlandırıldı`,
    noOverdrive: (s1, cl) => `S1 ${s1}: yapılmadı; dinlenme ritmi (siklus ${cl} ms) daha hızlı, sürüş onu bastırmaz (overdrive yok; daha kısa bir sürüş siklusu gerekir)`,
    noTrain: (x) => `yapılmadı; dinlenme ritmi (siklus ${x.baseCl} ms) dizinin ilk siklusundan (${x.first} ms) hızlı: inkremental pacing sinüsten biraz hızlı başlar`,
    driveInduced: (x) => `sürüş dizisinin kendisi taşikardi başlattı (siklus ${x.cl ?? '?'} ms; DC şok): bu sürüşte ölçüm okunamadı`
  },
  en: {
    grade: { normal: 'normal', short: 'short', long: 'long' }, expected: 'expected', times: 'times', narrow: 'narrow', wide: 'wide',
    rhythm: { sinus: 'sinus', junctional: 'junctional rhythm', at: 'atrial tachycardia', flutter: 'atrial flutter', af: 'AF', vt: 'VT' },
    qrs: { narrow: 'narrow', preexcited: 'pre-excited (delta wave)', lbbb: 'LBBB', rbbb: 'RBBB', wide: 'wide' },
    seq: { concentric: 'concentric', eccentric: 'eccentric' },
    induced: (x, at) => `tachycardia induced: ${at} (${x.length > 1 ? `${x.length} ${W.en.times}; ` : ''}cycle ${x[0].cl ?? '?'} ms, ${x[0].wide ? 'wide' : 'narrow'} QRS; ended by a DC shock)`,
    after: (x) => `a tachycardia was running after the step (cycle ${x.cl ?? '?'} ms, ${x.wide ? 'wide' : 'narrow'} QRS): ended by a DC shock`,
    noOverdrive: (s1, cl) => `S1 ${s1}: not run; the resting rhythm (cycle ${cl} ms) is faster, so the drive does not overdrive it (a shorter drive cycle is needed)`,
    noTrain: (x) => `not run; the resting rhythm (cycle ${x.baseCl} ms) is faster than the first cycle of the train (${x.first} ms): incremental pacing starts slightly faster than sinus rhythm`,
    driveInduced: (x) => `the drive train itself started a tachycardia (cycle ${x.cl ?? '?'} ms; DC shock): nothing read at this drive`
  }
};
const graded = (lang, value, r) => `${value} ms (${W[lang].grade[value < r[0] ? 'short' : value > r[1] ? 'long' : 'normal']}; ${W[lang].expected} ${range(r)})`;
const span = (list, label) => `${label} ${list[0].at}${list.length > 1 ? `–${list[list.length - 1].at}` : ''}`;
const inducedList = (lang, list, label) => (list?.length ? W[lang].induced(list, span(list, label)) : '');
const join = (parts) => parts.filter(Boolean).join(' · ');

// Handbook p. 51 step 1. Null values carry their reason: no sinus rhythm, His hidden in a pre-excited QRS, no conducted His.
function intervalsLine(lang, x) {
  const w = W[lang], tr = lang === 'tr';
  const none = (k) => (x.qrs === 'preexcited' && k !== 'pa' ? (tr ? 'ölçülemedi (preeksitasyon: His QRS içinde)' : 'not measurable (pre-excitation: His within the QRS)')
    : x.rhythm !== 'sinus' && k !== 'hv' ? (tr ? `yok (${w.rhythm[x.rhythm]})` : `none (${w.rhythm[x.rhythm]})`) : (tr ? 'ölçülemedi' : 'not measurable'));
  const v = (k) => (x[k].value == null ? none(k) : graded(lang, x[k].value, INTERVAL_RANGE[k]));
  return join([`${tr ? 'Ritim' : 'Rhythm'}: ${w.rhythm[x.rhythm]}, ${tr ? 'siklus' : 'cycle length'} ${x.cl ?? '?'} ms`, `PA ${v('pa')}`, `AH ${v('ah')}`, `HV ${v('hv')}`,
    `QRS ${x.qrs ? w.qrs[x.qrs] : (tr ? 'okunamadı' : 'not read')}`, tr ? 'QT/QTc yüzey EKG\'de ölçülür (bu modelde yok)' : 'QT/QTc measured on the surface ECG (not modelled here)']);
}

// Handbook p. 51 step 2 (2.2A): the maximum CSNRT is the measurement; SNRT and TRT alongside, against p. 236.
function snrtLine(lang, e) {
  const x = e.summary, tr = lang === 'tr', R = SINUS_NODE_RANGE;
  const nm = x.notMeasurable.length ? (tr ? `ölçülemez: ${x.notMeasurable.map((n) => `S1 ${n.cl} (${n.reason === 'noOverdrive' ? 'overdrive yok' : 'ilk dönüş sinüs değil'})`).join(', ')}`
    : `not measurable: ${x.notMeasurable.map((n) => `S1 ${n.cl} (${n.reason === 'noOverdrive' ? 'no overdrive' : 'first return not sinus'})`).join(', ')}`) : '';
  const values = x.snrt == null ? (tr ? 'SNRT hiçbir siklusta ölçülemedi' : 'SNRT not measurable at any cycle') : join([
    tr ? `en uzun CSNRT ${x.csnrt} ms (${W.tr.grade[x.csnrtLong ? 'long' : 'normal']}; beklenen < ${R.csnrt}; S1 ${x.csnrtAt})` : `maximum CSNRT ${x.csnrt} ms (${W.en.grade[x.csnrtLong ? 'long' : 'normal']}; expected < ${R.csnrt}; S1 ${x.csnrtAt})`,
    tr ? `en uzun SNRT ${x.snrt} ms (beklenen < ${sec(lang, R.snrt)} s)` : `maximum SNRT ${x.snrt} ms (expected < ${sec(lang, R.snrt)} s)`,
    `${tr ? 'en uzun TRT' : 'maximum TRT'} ${x.trtOver ? '> 10 s' : `${x.trt} ms`} (${tr ? 'beklenen' : 'expected'} < ${sec(lang, R.trt)} s)`,
    x.abnormal && (tr ? 'sinüs düğümü disfonksiyonu ile uyumlu' : 'consistent with sinus node dysfunction')]);
  return join([values, nm, inducedList(lang, x.inducedAt, 'S1'), e.induced && W[lang].after(e.induced)]);
}

const seqText = (lang, x) => (x.sequence?.length ? x.sequence.map((g) => W[lang].seq[g.seq]).join(' → ') : '');
// Handbook p. 51 step 3: VERP and the retrograde ERP at both drives; eccentric, non-decremental or discontinuous VA noted.
function vextDrive(lang, e) {
  const x = e.summary, tr = lang === 'tr', w = W[lang];
  if (x.skipped) return w.noOverdrive(e.s1, x.baseCl);
  if (x.driveInduced && x.drives === 0) return `S1 ${e.s1}: ${w.driveInduced(x.driveInduced)}`;
  const verp = x.erp != null ? `VERP ${graded(lang, x.erp, REFRACTORY_RANGE.verp)}` : x.driveInduced ? (tr ? 'VERP okunamadı' : 'VERP not read') : `VERP < ${EXTRA.limit} ms`;
  const va = x.noVa ? (tr ? 'VA iletim yok' : 'no VA conduction') : x.vaToErp ? (tr ? 'VERP\'e kadar VA iletim (retrograd ERP < VERP)' : 'VA conduction down to the VERP (retrograde ERP < VERP)')
    : x.vaBlock != null ? (tr ? `retrograd ERP ${x.vaBlock} ms (VA blok)` : `retrograde ERP ${x.vaBlock} ms (VA block)`) : '';
  const seq = seqText(lang, x);
  return `S1 ${e.s1}: ${join([verp, va, seq && `${tr ? 'retrograd dizilim' : 'retrograde sequence'} ${seq}`, x.jump != null && (tr ? `VA sıçraması S2 ${x.jump}` : `VA jump at S2 ${x.jump}`),
    x.echo != null && (tr ? `ventriküler echo S2 ${x.echo}` : `ventricular echo at S2 ${x.echo}`), inducedList(lang, x.inducedAt, 'S2'), x.driveInduced && w.driveInduced(x.driveInduced), e.induced && w.after(e.induced)])}`;
}

// Handbook p. 51 step 5: AV nodal ERP and FRP and the AERP at both drives; dual AV nodal physiology or pre-excitation noted.
function aextDrive(lang, e) {
  const x = e.summary, tr = lang === 'tr', w = W[lang];
  if (x.skipped) return w.noOverdrive(e.s1, x.baseCl);
  if (x.driveInduced && x.aerp == null && x.avnErp == null && x.jump == null) return `S1 ${e.s1}: ${w.driveInduced(x.driveInduced)}`;
  const aerp = x.aerp != null ? `AERP ${graded(lang, x.aerp, REFRACTORY_RANGE.aerp)}` : `AERP < ${EXTRA.limit} ms`;
  const hidden = x.preexcited ? (tr ? 'ölçülemedi (preeksite: His QRS içinde)' : 'not measurable (pre-excited: His within the QRS)') : '';
  const avn = x.avnErp != null ? `AV nodal ERP (His A1A2) ${graded(lang, x.avnErp, REFRACTORY_RANGE.avnErp)}`
    : `AV nodal ERP ${hidden || (tr ? '< AERP (önce atriyum refrakter)' : '< AERP (the atrium was refractory first)')}`;
  const frp = x.avnFrp != null ? `AV nodal FRP ${graded(lang, x.avnFrp, REFRACTORY_RANGE.avnFrp)}` : `AV nodal FRP ${hidden || (tr ? 'ölçülmedi (düğümde blok yok)' : 'not measured (no block in the node)')}`;
  return `S1 ${e.s1}: ${join([aerp, avn, frp, x.jump != null && (tr ? `AH sıçraması S2 ${x.jump} (dual AV nodal fizyoloji)` : `AH jump at S2 ${x.jump} (dual AV nodal physiology)`),
    x.echo != null && (tr ? `echo S2 ${x.echo}` : `echo at S2 ${x.echo}`), x.preexcited && (tr ? 'preeksitasyon' : 'pre-excitation'), inducedList(lang, x.inducedAt, 'S2'),
    x.driveInduced && w.driveInduced(x.driveInduced), e.induced && w.after(e.induced)])}`;
}

// Handbook p. 51 step 4 (2.7B): VA WCL, decremental or fixed VA, the retrograde sequence.
function vabclLine(lang, e) {
  const x = e.summary, tr = lang === 'tr';
  if (x.skipped) return W[lang].noTrain(x);
  const main = x.noVa ? (tr ? 'hiçbir siklusta VA iletim yok' : 'no VA conduction at any cycle')
    : x.vabcl != null ? (tr ? `VA WCL ${x.vabcl} ms (${x.level === 'hps' ? 'blok His-Purkinje sisteminde' : 'blok düğümde'})` : `VA WCL ${x.vabcl} ms (${x.level === 'hps' ? 'block in the His-Purkinje system' : 'block in the node'})`)
      : (tr ? `${x.floor} ms'ye kadar 1:1 VA (VA WCL < ${x.floor} ms)` : `1:1 VA down to ${x.floor} ms (VA WCL < ${x.floor} ms)`);
  const dec = x.noVa || x.decremental == null ? '' : x.decremental ? (tr ? `VA dekremental (${x.vaFirst} → ${x.vaLast} ms)` : `decremental VA (${x.vaFirst} → ${x.vaLast} ms)`)
    : (tr ? `VA sabit (${x.vaFirst} ms), dekremental değil: aksesuar yolu düşündürür` : `fixed VA (${x.vaFirst} ms), not decremental: suggests an accessory pathway`);
  const seq = x.sequence ? `${tr ? 'dizilim' : 'sequence'} ${x.sequenceFirst && x.sequenceFirst !== x.sequence ? `${W[lang].seq[x.sequenceFirst]} → ` : ''}${W[lang].seq[x.sequence]}` : '';
  return join([main, dec, seq, e.induced && W[lang].after(e.induced)]);
}

// Handbook p. 51 step 6 (2.8): AV WCL and whether the block is in the node (AH) or below it (HV).
function avbclLine(lang, e) {
  const x = e.summary, tr = lang === 'tr';
  if (x.skipped) return W[lang].noTrain(x);
  const main = x.avbcl != null ? (tr ? `AV WCL ${x.avbcl} ms, ${x.level === 'HV' ? 'HV blok (His altında: anormal)' : 'AH blok (düğümde)'}` : `AV WCL ${x.avbcl} ms, ${x.level === 'HV' ? 'HV block (below the His: abnormal)' : 'AH block (in the node)'}`)
    : (tr ? `${x.floor} ms'ye kadar 1:1 AV (AV WCL < ${x.floor} ms)` : `1:1 AV down to ${x.floor} ms (AV WCL < ${x.floor} ms)`);
  return join([main, x.preexcited && (tr ? 'preeksite atımlar: aksesuar yol üzerinden iletim' : 'pre-excited beats: conduction over an accessory pathway'),
    x.jump != null && (tr ? `AH sıçraması ${x.jump} ms'de` : `AH jump at ${x.jump} ms`), x.prOverPp != null && (tr ? `PR > PP ${x.prOverPp} ms'de` : `PR > PP at ${x.prOverPp} ms`),
    x.hv != null && `HV ${x.hv} ms`, e.induced && W[lang].after(e.induced)]);
}

const perDrive = (fn) => (lang, r, step) => ERP_DRIVES.map((s1) => fn(lang, r[step][s1])).join(' | ');
const vextLines = perDrive(vextDrive), aextLines = perDrive(aextDrive);

const STEPS = {
  tr: {
    intervals: { name: '1. Bazal aralıklar', measures: 'ritim, siklus, PA, AH, HV, QRS (anormalse morfolojisi), QT ve QTc' },
    snrt: { name: '2. SNRT', measures: '800, 600, 500, 400 ve 350 ms\'de pacing sonrası; en uzun CSNRT' },
    vext: { name: '3. Ventrikül ekstrastimulus', measures: `RV, ${ERP_DRIVES.join(' ve ')} ms sürüşte refrakterliğe kadar; her iki siklusta VERP ve retrograd AV nodal ERP; eksantrik, dekremental olmayan ya da süreksiz VA aksesuar yolu veya dual AV nodal fizyolojiyi düşündürür` },
    vabcl: { name: '4. İnkremental ventrikül pacing', measures: 'sinüsten biraz hızlıdan VA Wenckebach noktasına ya da 300 ms\'ye kadar; VA WCL' },
    aext: { name: '5. Atriyal ekstrastimulus', measures: `HRA, ${ERP_DRIVES.join(' ve ')} ms sürüşte refrakterliğe kadar; her iki siklusta AV nodal ERP, AV nodal FRP ve AERP` },
    avbcl: { name: '6. İnkremental atriyal pacing', measures: 'sinüsten biraz hızlıdan AV Wenckebach noktasına ya da 300 ms\'ye kadar; AV WCL ve blok AH mi (düğüm) HV mi (His altı)' }
  },
  en: {
    intervals: { name: '1. Basic intervals', measures: 'rhythm, cycle length, PA, AH, HV, QRS (morphology if abnormal), QT and QTc' },
    snrt: { name: '2. SNRT', measures: 'after pacing at 800, 600, 500, 400 and 350 ms; maximum CSNRT' },
    vext: { name: '3. Ventricular extrastimuli', measures: `RV, down to refractoriness at drives of ${ERP_DRIVES.join(' and ')} ms; VERP and retrograde AV nodal ERP at both; eccentric, non-decremental or discontinuous VA suggests an accessory pathway or dual AV nodal physiology` },
    vabcl: { name: '4. Incremental ventricular pacing', measures: 'from slightly faster than sinus down to the VA Wenckebach point or 300 ms; VA WCL' },
    aext: { name: '5. Atrial extrastimuli', measures: `HRA, down to refractoriness at drives of ${ERP_DRIVES.join(' and ')} ms; AV nodal ERP, AV nodal FRP and AERP at both` },
    avbcl: { name: '6. Incremental atrial pacing', measures: 'from slightly faster than sinus down to the AV Wenckebach point or 300 ms; AV WCL and whether the block is AH (node) or HV (below the His)' }
  }
};

const RATIONALE = {
  tr: 'Atriyal uyarım SVT\'yi (atriyal taşikardi, AV nodal reentri) ventrikül uyarımından daha kolay indükler ve inkremental atriyal pacing AF riski taşır; ayrıca VA iletimi tamamen yoksa AV reentri ve AVNRT çok olası değildir ve çoğu kez erken dışlanabilir.',
  en: 'Atrial stimulation induces SVT (atrial tachycardia, AV nodal reentry) more readily than ventricular stimulation, and incremental atrial pacing carries a risk of atrial fibrillation; and if VA conduction is completely absent, AV reentry and AVNRT are very unlikely and can often be ruled out early.'
};
const VT_RATIONALE = {
  tr: 'Aynı mantıkla VT şüphesinde atriyal çalışmalarla başlamak makuldür: ventrikül uyarımı (tek bir ekstrastimulus bile) VT indükleyebilir.',
  en: 'For the same reason it is reasonable to start with atrial studies in suspected VT: ventricular stimulation (even a single extrastimulus) may induce VT.'
};
function feedback(lang, f) {
  const tr = lang === 'tr';
  if (f.verdict === 'either') return tr ? 'El kitabı sırayı yalnız SVT ya da atriyal aritmi (önce ventrikül) ve VT (önce atriyum) şüphesi için verir; burada iki sıra da kabul edilebilir. Minimum protokol büyük ölçüde SVT tanısı için gelişmiştir.'
    : 'The handbook sets the order only for suspected SVT or atrial arrhythmia (ventricular first) and VT (atrial first); here either order is acceptable. The minimum protocol evolved largely for the diagnosis of SVT.';
  const why = f.recommended === 'v' ? RATIONALE[lang] : VT_RATIONALE[lang];
  if (f.verdict === 'right') return `${tr ? 'Doğru' : 'Right'}: ${f.recommended === 'v' ? (tr ? 'SVT ya da atriyal aritmi şüphesinde önce ventrikül uyarılır.' : 'in suspected SVT or atrial arrhythmia ventricular studies come first.') : (tr ? 'VT şüphesinde önce atriyal çalışmalar.' : 'atrial studies first in suspected VT.')} ${why}`;
  return `${tr ? 'El kitabı bu tabloda' : 'In this setting the handbook starts with'} ${f.recommended === 'v' ? (tr ? 'ventrikül uyarımıyla başlar' : 'ventricular stimulation') : (tr ? 'atriyal çalışmalarla başlar' : 'atrial studies')}: ${why} ${tr ? 'Çalışma seçtiğiniz sırayla yürür.' : 'The study runs in the order you chose.'}`;
}

const ADD_ONS = {
  tr: {
    sact: () => 'Sinüs düğümü hastalığı şüphesi: sinüs düğümü fonksiyonunun ayrıntılı testi (SACT; Protokoller kutusu).',
    vt: () => 'VT şüphesi: çoklu ventriküler ekstrastimulusla programlı ventrikül uyarımı (Protokoller: VT indüksiyonu); kısa-uzun-kısa diziler dal demeti reentrisinin indüksiyonunu kolaylaştırabilir.',
    iso: (x) => `İntravenöz izoproterenol ve/veya atropin: AVNRT ya da atriyal aritmi şüphesinde; VA bazalde yoksa ya da zayıfsa da verilebilir${x.noVa ? ' (bu çalışmada VA yok)' : ''}; aksesuar yolda taşikardi indüksiyonunu genellikle AV nodal iletiyi iyileştirerek kolaylaştırır.`,
    multiAtrial: (x) => `Farklı sikluslarda ikili, üçlü ya da daha fazla atriyal ekstrastimulus${x.dualNotInduced ? ': dual AV nodal fizyoloji görüldü ama AVNRT indüklenmedi; bu sık durumda özellikle yararlı' : ''}.`,
    otherSites: () => 'Aksesuar yol şüphesi: HRA ve RV apeks dışındaki yerlerden pacing (örneğin CS) yolu gösterebilir.'
  },
  en: {
    sact: () => 'Suspected sinus node disease: more detailed testing of sinus node function (SACT; Protocols box).',
    vt: () => 'Suspected VT: programmed ventricular stimulation with multiple extrastimuli (Protocols: VT induction); short-long-short sequences may facilitate induction of bundle branch reentry.',
    iso: (x) => `Intravenous isoproterenol and/or atropine: in suspected AVNRT or atrial arrhythmia, and also if VA conduction is absent or poor at baseline${x.noVa ? ' (no VA in this study)' : ''}; with an accessory pathway they usually facilitate induction by improving AV nodal conduction.`,
    multiAtrial: (x) => `Atrial extrastimuli at different cycle lengths, double, triple or more${x.dualNotInduced ? ': dual AV nodal physiology was seen but AVNRT not induced, the frequent situation where this helps most' : ''}.`,
    otherSites: () => 'Suspected accessory pathway: pacing at sites other than the HRA and the RV apex (for example the CS) may demonstrate it.'
  }
};

const build = (lang) => {
  const tr = lang === 'tr';
  return Object.freeze({
    title: tr ? 'Minimum tanısal EPS protokolü (rehberli)' : 'Minimum diagnostic EP protocol (guided)',
    intro: tr ? 'El kitabının önerdiği temel çalışma (s. 51-52); her laboratuvar kendi protokolünü geliştirir ve sonraki manevralar bu bulgulara ve klinik bilgiye göre seçilir. Minimum protokol çoğu kez tam bir pozitif tanıya ya da aritmik nedeni tümüyle dışlamaya yetmez. Bir adımın başlattığı taşikardi, çalışma sürsün diye DC şokla sonlandırılır (öğretim kısayolu; laboratuvarda çoğu kez pacing ile sonlandırılır).'
      : 'The baseline study the handbook suggests (pp. 51-52); every laboratory develops its own protocol, and later maneuvers are chosen from these findings and the clinical information. The minimum protocol is seldom sufficient for a complete positive diagnosis or to exclude an arrhythmic cause completely. A tachycardia started by a step is ended by a DC shock so the study can go on (a teaching shortcut; in the laboratory it is usually ended by pacing).',
    stemLabel: tr ? 'Klinik tablo' : 'Clinical setting',
    stems: tr ? {
      svt: 'Ani başlayıp biten, tekrarlayan düzenli çarpıntı; dar QRS\'li taşikardi (SVT) şüphesi.',
      atrial: 'Çarpıntı atakları; atriyal taşiaritmi şüphesi.',
      ap: 'Çarpıntı; dinlenme EKG\'sinde preeksitasyon (delta dalgası): aksesuar yol şüphesi.',
      vt: 'Geçirilmiş miyokard enfarktüsü; geniş QRS\'li taşikardi ile senkop: VT şüphesi.',
      brady: 'Senkop ya da presenkop ve yavaş nabız: bradiaritmi şüphesi (sinüs düğümü ya da iletim sistemi).'
    } : {
      svt: 'Recurrent regular palpitations of sudden onset and offset; suspected narrow-complex tachycardia (SVT).',
      atrial: 'Attacks of palpitations; suspected atrial tachyarrhythmia.',
      ap: 'Palpitations; pre-excitation (delta wave) on the resting ECG: suspected accessory pathway.',
      vt: 'Previous myocardial infarction; syncope with a wide-complex tachycardia: suspected VT.',
      brady: 'Syncope or presyncope and a slow pulse: suspected bradyarrhythmia (sinus node or conduction system).'
    },
    orderQ: tr ? 'Önce hangi boşluk uyarılsın?' : 'Which chamber is stimulated first?',
    order: tr ? { v: 'Önce ventrikül', a: 'Önce atriyum' } : { v: 'Ventricle first', a: 'Atrium first' },
    feedback: (f) => feedback(lang, f),
    start: tr ? 'Rehberli çalışmayı başlat' : 'Start the guided study', stop: tr ? 'Çalışmayı durdur' : 'Stop the study',
    chooseFirst: tr ? 'Önce sırayı seçin: önce ventrikül mü, önce atriyum mu?' : 'Choose the order first: ventricle first or atrium first?',
    steps: STEPS[lang],
    state: tr ? { pending: 'bekliyor', running: 'sürüyor', done: 'tamam' } : { pending: 'pending', running: 'running', done: 'done' },
    running: (i, n, name) => (tr ? `Adım ${i}/${n}: ${name} sürüyor; oynatma hızını artırabilirsiniz.` : `Step ${i}/${n}: ${name} running; you can raise the playback speed.`),
    done: tr ? 'Çalışma tamamlandı: sonuç sayfası dolu.' : 'Study complete: the results sheet is filled.',
    stopped: tr ? 'Rehberli çalışma durduruldu.' : 'Guided study stopped.',
    sheetTitle: tr ? 'Sonuç sayfası' : 'Results sheet',
    pending: tr ? 'henüz yapılmadı' : 'not done yet',
    sheet: {
      intervals: (r) => intervalsLine(lang, r.intervals), snrt: (r) => snrtLine(lang, r.snrt), vext: (r) => vextLines(lang, r, 'vext'),
      vabcl: (r) => vabclLine(lang, r.vabcl), aext: (r) => aextLines(lang, r, 'aext'), avbcl: (r) => avbclLine(lang, r.avbcl)
    },
    notes: {
      noVa: (n) => (tr ? `VA yok: AVRT/AVNRT olası değil (${n.stepIndex}. adımdan sonra). VA iletimi tamamen yoksa AV reentri ve AVNRT çok olası değildir ve çoğu kez erken bir aşamada dışlanabilir; ventrikül uyarımını önce yapmanın bir yararı da budur.`
        : `VA absent: AVRT/AVNRT unlikely (after step ${n.stepIndex}). If VA conduction is completely absent, AV reentry and AVNRT are very unlikely and can often be ruled out at an early stage; one advantage of doing the ventricular studies first.`)
    },
    addOnsTitle: tr ? 'Eklenebilecek manevralar (klinik tabloya ve bulgulara göre)' : 'Maneuvers to add (by the clinical setting and the findings)',
    addOns: ADD_ONS[lang]
  });
};

export const GUIDE_TEXT = Object.freeze({ tr: build('tr'), en: build('en') });
