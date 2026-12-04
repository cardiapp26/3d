// Texts of the live EP laboratory (ep-live-panel.js): substrate names,
// expert hints with an induction protocol, RF targets and lesion results,
// and the diagnosis quiz. Teaching wording on designed model values.

import { REFRACTORY_RANGE } from './ep-live-maneuvers.js';
import { LADDER } from './ep-live-stim.js';
import { RESTITUTION } from './ep-live-substrates.js';
// Sinus node protocols (SNRT series, TRT, not measurable; SACT): their own module, merged into LIVE_TEXT below.
import { SN_TEXT } from './ep-live-text-sn.js';
// Guided minimum protocol (Handbook pp. 51-52): its own module, merged into LIVE_TEXT as `guide`.
import { GUIDE_TEXT } from './ep-live-text-guide.js';
// Scar VT with 1:1 VA and the atrial overdrive that dissociates the atria (Handbook 7.3A): merged below.
import { VT_VA_TEXT, VT_VA_CASE_TEXT } from './ep-live-text-vt.js';
// Idiopathic VT cases: RVOT VT (triggered, Handbook 7.4B) and fascicular VT (verapamil-sensitive, 7.4C).
import { IDIO_VT_TEXT, IDIO_VT_CASE_TEXT } from './ep-live-text-idiopathic.js';
import { STIM_OUT_TEXT } from './ep-live-text-stim.js';   // stimulator output, threshold, sensed S2, modes (Handbook 1.4A, 2.7C)

// Shortening of the atrial and ventricular ERP at S1 400 against 600 (RESTITUTION), in per cent.
const SHORTER_AT_400 = Math.round((RESTITUTION.k * (RESTITUTION.ref - 400) / RESTITUTION.ref) * 100);

// Handbook ch. 9 p. 236: refractory and sinus node readings against the expected values, with the drive
// cycle and autonomic state they were measured at (ep-live-maneuvers.js gradeRefractory) and the caveat
// that these are expectations, not cut-offs. Handbook ch. 2: ERP and FRP are measured at two drive cycles.
const NORMS = {
  tr: {
    grade: { normal: 'normal', short: 'kısa', long: 'uzun' }, expected: 'beklenen', graded: 'Beklenen değerlere göre',
    names: { aerp: 'AERP', avnErp: 'AV nodal ERP', avnFrp: 'AV nodal FRP', verp: 'VERP' },
    autonomic: { baseline: 'bazal (otonom ilaç yok)', iso: 'izoproterenol altında', atropine: 'atropin altında', both: 'izoproterenol ve atropin altında' },
    drive: (x) => `Sürüş siklusu S1S1 ${x.drive} ms, ${NORMS.tr.autonomic[x.autonomic]}.`,
    onDrug: 'İlaç altında kayma beklenir; bazal ölçümle karşılaştırın.',
    repeat: (x) => `ERP ve FRP siklusa bağlıdır: ${x.repeatAt.join(' ve ')} ms sürüşte de ölçün, her değeri S1S1 ve S1S2 ile yazın. Bu simülasyonda atriyum ve ventrikül ERP'si 600 ms'den kısa sürüşte kısalır (400 ms'de yaklaşık %${SHORTER_AT_400}); antegrad AV nodal refrakterlik sürüşle değişmez.`,
    caveat: 'Normal değerler literatür derlemesidir: kesim değil, beklentidir; laboratuvarlar arasında biraz farklıdır, siklus uzunluğu, otonom tonus, antiaritmik ve anestezik ilaçlarla değişir.',
  },
  en: {
    grade: { normal: 'normal', short: 'short', long: 'long' }, expected: 'expected', graded: 'Against expected values',
    names: { aerp: 'AERP', avnErp: 'AV nodal ERP', avnFrp: 'AV nodal FRP', verp: 'VERP' },
    autonomic: { baseline: 'baseline (no autonomic drug)', iso: 'on isoproterenol', atropine: 'on atropine', both: 'on isoproterenol and atropine' },
    drive: (x) => `Drive cycle S1S1 ${x.drive} ms, ${NORMS.en.autonomic[x.autonomic]}.`,
    onDrug: 'A shift is expected on a drug; compare with the baseline measurement.',
    repeat: (x) => `ERP and FRP depend on cycle length: measure at ${x.repeatAt.join(' and ')} ms drive as well and write each value with S1S1 and S1S2. In this simulation the atrial and ventricular ERP shorten at a drive faster than 600 ms (about ${SHORTER_AT_400}% at 400 ms); antegrade AV nodal refractoriness does not change with the drive here.`,
    caveat: 'Normal values come from a literature survey: an expectation, not a cutoff; laboratories differ slightly, and cycle length, autonomic tone, anti-arrhythmic and anaesthetic drugs shift them.',
  }
};

/** Graded refractory readings, drive cycle, autonomic state and caveat; empty when nothing was measured. */
export function refractoryNote(lang, x) {
  const n = NORMS[lang], grades = Object.entries(x.grades || {});
  if (x.drive == null || !(grades.length || x.erp != null || x.nodeErp != null)) return '';
  const graded = grades.map(([k, g]) => `${n.names[k]} ${g.value} ms ${n.grade[g.grade]} (${n.expected} ${REFRACTORY_RANGE[k].join('-')})`);
  return [graded.length ? `${n.graded}: ${graded.join(', ')}.` : '', n.drive(x), x.autonomic !== 'baseline' ? n.onDrug : '', n.repeat(x), n.caveat].filter(Boolean).join(' ');
}
const withNote = (text, note) => (note ? `${text}${/\.$/.test(text) ? '' : '.'} ${note}` : text);

// Capture latency of a programmed row and the relative and functional refractory periods of a run
// (ep-live-stim.js localCapture, summarizeProgrammed): Handbook 2.4B and 2.5A (Tracing 2.4b).
const kOf = (label) => Number(String(label).slice(1)) || 2;
const localName = (x, k) => { const c = x.ventricular ? 'V' : 'A'; return `${c}${k - 1}${c}${k}`; };
const LATENCY_TEXT = {
  tr: { word: 'latans', starts: 'latans başlar', shortest: 'en kısa', note: 'Latans: ERP\'nin hemen üstünde uyarı ile lokal EGM arasında gecikme olur; iletim sistemine ulaşan kuplaj S1S2\'den uzundur. ERP yakalamayan en uzun kuplajdır (el kitabı 2.4B, 2.5A).' },
  en: { word: 'latency', starts: 'latency begins', shortest: 'shortest', note: 'Latency: just above the ERP the local EGM comes late after the stimulus, so the coupling that reaches the conduction system is longer than S1S2. The ERP is the longest coupling that fails to capture (Handbook 2.4B, 2.5A).' }
};
/** Row part: S2-V2 against S1-V1 and V1V2 against S1S2 when the capture came late (empty otherwise). */
function latencyRow(lang, r) {
  if (!r.capture || !(r.latency > 0)) return '';
  const k = kOf(r.label), c = r.ventricular ? 'V' : 'A';
  return `, ${LATENCY_TEXT[lang].word}: S${k}-${c}${k} ${r.s2Local} ms (S${k - 1}-${c}${k - 1} ${r.s1Local}), ${localName(r, k)} ${r.localCoupling} > S${k - 1}S${k} ${r.coupling}`;
}
/** Summary sentence after the outcome: RRP and FRP, then what latency means (empty without latency). */
const latencyNote = (lang, x) => (x.rrp != null ? ` ${latencySum(lang, x)}. ${LATENCY_TEXT[lang].note}` : '');
/** Summary part: the relative refractory period (latency begins) and the functional one (shortest local output). */
function latencySum(lang, x) {
  if (x.rrp == null) return '';
  const w = LATENCY_TEXT[lang], c = x.ventricular ? 'V' : 'A', k = kOf(x.label);
  return [`${c}RRP ${x.label} ${x.rrp} (${w.starts})`, x.frp != null ? `${c}FRP ${x.frp} (${w.shortest} ${localName(x, k)})` : ''].filter(Boolean).join(' · ');
}

// Aberration and the gap phenomenon of an atrial run (ep-live-stim.js analyzeDrive h1h2/aberr, markJumps
// aberrLost/conductsAgain, summarizeProgrammed gaps): Handbook 2.5C (p. 42) and 2.6A (pp. 43-45, Tracing 2.6a).
const BBB = { lbbb: 'LBBB', rbbb: 'RBBB' };
const gapSpan = (g) => (g.block === g.lastBlock ? `${g.block}` : `${g.block}–${g.lastBlock}`);
const GAP_TEXT = {
  tr: {
    bundle: { lbbb: 'sol dal', rbbb: 'sağ dal' },
    aberr: (r) => `, ${BBB[r.aberr]} aberasyonu (H1H2 ${r.h1h2})`,
    back: (r) => `, QRS yeniden dar (H1H2 ${r.h1h2}: gap)`,
    again: (r) => `, iletim yeniden (A1A2 ${r.a1a2}${r.latency > 0 ? `, latans ${r.latency} ms` : ''}: gap)`,
    hps: (g) => `His-Purkinje gap: S2 ${gapSpan(g)} ms'de ${BBB[g.bundle]} (S2 ${g.lastBlock}: H1H2 ${g.lastH1H2}), S2 ${g.back} ms'de dar QRS (H1H2 ${g.backH1H2}). S2 kısaldıkça AV düğümün dik dekremental kısmında AH S1S2'nin kısalmasından hızlı uzadı; H1H2 uzayıp ${GAP_TEXT.tr.bundle[g.bundle]}ın ERP'sinin dışına çıktı`,
    hpsErp: (g) => (g.aboveH1H2 != null ? ` (${GAP_TEXT.tr.bundle[g.bundle]} ERP'si ilk blokta okunur: H1H2 ${g.blockH1H2} ile ${g.aboveH1H2} arası)` : ''),
    atrial: (g) => `Atriyal gap: S2 ${g.block} ms'de AV nodal blok, S2 ${g.back} ms'de iletim yeniden (A1A2 ${g.a1a2}${g.latency > 0 ? `; latans ${g.latency} ms` : ''}): atriyal latans ve yavaş atriyal iletim düğüme ulaşan kuplajı AV nodal ERP'nin üstüne taşıdı`,
    rule: (g) => `Gap varsa iletim ilk blokta (blokun görüldüğü en uzun S1S2) kesilmiş sayılır ve ölçümler o noktaya göre yazılır${g.some((x) => x.kind === 'atrial') ? `: AV nodal ERP S2 ${g.find((x) => x.kind === 'atrial').block}` : ''} (el kitabı 2.5C, 2.6A, Trase 2.6a)`
  },
  en: {
    bundle: { lbbb: 'left bundle', rbbb: 'right bundle' },
    aberr: (r) => `, ${BBB[r.aberr]} aberration (H1H2 ${r.h1h2})`,
    back: (r) => `, narrow QRS again (H1H2 ${r.h1h2}: gap)`,
    again: (r) => `, conduction again (A1A2 ${r.a1a2}${r.latency > 0 ? `, latency ${r.latency} ms` : ''}: gap)`,
    hps: (g) => `His-Purkinje gap: ${BBB[g.bundle]} at S2 ${gapSpan(g)} ms (S2 ${g.lastBlock}: H1H2 ${g.lastH1H2}), a narrow QRS at S2 ${g.back} (H1H2 ${g.backH1H2}). As S2 shortened, the AH rose faster than S1S2 fell on the steep decremental part of the AV nodal curve, so H1H2 lengthened beyond the ${GAP_TEXT.en.bundle[g.bundle]} ERP`,
    hpsErp: (g) => (g.aboveH1H2 != null ? ` (the ${GAP_TEXT.en.bundle[g.bundle]} ERP is read at the first block: between H1H2 ${g.blockH1H2} and ${g.aboveH1H2})` : ''),
    atrial: (g) => `Atrial gap: AV nodal block at S2 ${g.block}, conduction again at S2 ${g.back} (A1A2 ${g.a1a2}${g.latency > 0 ? `; latency ${g.latency} ms` : ''}): atrial latency and slow intra-atrial conduction brought the coupling at the node above the AV nodal ERP`,
    rule: (g) => `With a gap, conduction is taken to have ceased at the first block (the longest S1S2 that blocks) and measurements refer to that point${g.some((x) => x.kind === 'atrial') ? `: AV nodal ERP S2 ${g.find((x) => x.kind === 'atrial').block}` : ''} (Handbook 2.5C, 2.6A, Tracing 2.6a)`
  }
};
/** Row part: aberration, a narrow QRS back after it, or conduction back after AV nodal block (empty otherwise). */
function gapRow(lang, r) {
  const w = GAP_TEXT[lang];
  return r.ventricular || !r.capture ? '' : r.aberr && r.ah != null ? `${w.aberr(r)}${r.conductsAgain ? w.again(r) : ''}` : r.aberrLost ? w.back(r) : r.conductsAgain ? w.again(r) : '';
}
/** The gaps of a run in sentences, then the first-block rule. */
function gapSentences(lang, gaps) {
  const w = GAP_TEXT[lang];
  return [...gaps.map((g) => (g.kind === 'atrial' ? w.atrial(g) : `${w.hps(g)}${w.hpsErp(g)}`)), w.rule(gaps)].join('. ');
}
/** Summary sentence after the outcome (empty without a gap). */
const gapNote = (lang, x) => (x.gaps?.length ? ` ${gapSentences(lang, x.gaps)}.` : '');

// CS sequence of a retrograde echo A (ep-live-maneuvers.js csSequence).
const ECHO_SEQUENCE = {
  tr: { concentric: 'CS proksimalden distale, konsantrik', eccentric: 'eksantrik' },
  en: { concentric: 'CS proximal to distal, concentric', eccentric: 'eccentric' }
};

// RV extrastimulus rows (ep-live-stim.js ventricularReadout, markJumps): VA split at the retrograde
// His into VH and HA, the site of a VA jump and the CS 9-10 exit (Handbook 4.3A-B, ch. 2).
const VENT_ROW = {
  tr: {
    site: { nodal: 'HA\'da: ikili retrograd AV nodal yol', 'his-purkinje': 'VH\'de: His-Purkinje gecikmesi' },
    jump: 'retrograd sıçrama', echo: 'V\' eko', csFirst: 'en erken A CS 9-10',
    block: (r) => (r.vh != null ? `VA blok (VH ${r.vh}; H var, A yok: blok AV düğümde)` : 'VA blok (retrograd H yok: blok His-Purkinje\'de)')
  },
  en: {
    site: { nodal: 'in the HA: dual retrograde AV nodal pathways', 'his-purkinje': 'in the VH: His-Purkinje delay' },
    jump: 'retrograde jump', echo: 'V\' echo', csFirst: 'earliest A at CS 9-10',
    block: (r) => (r.vh != null ? `VA block (VH ${r.vh}; an H but no A: block in the AV node)` : 'VA block (no retrograde H: block in the His-Purkinje system)')
  }
};
// VT induction protocol (ep-live-maneuvers.js VT_STAGES, nextVtStep, vtSpecificity): Handbook 7.1 (pp. 155-156,
// Figure 7.1, Tracing 7.1) and 7.2B (pp. 157-158, Tracing 7.2b). Couplings are written drive first, as 400-270-220.
const seqOf = (x) => [x.drive, ...x.couplings].join('-');
const VT_PROTO = {
  tr: {
    kind: 'Programlı ventrikül uyarımı (VT indüksiyonu, 6 aşama, RV apeks)',
    row: (r) => `Aşama ${r.stage + 1}/6 (S${r.extras + 1}) ${seqOf(r)}: ${!r.capture ? 'yakalama yok (refrakter)' : 'yakaladı'}${r.rvr ? `, tekrarlayıcı ventrikül yanıtı ×${r.rvr}` : ''}${r.pvt ? `, sürmeyen polimorfik koşu ×${r.pvt} (VT değil)` : ''}${r.vt ? `, sürekli monomorfik VT (siklus ${r.vtCl} ms)` : ''}`,
    induced: (x) => `Sürekli monomorfik VT: aşama ${x.stage}/6, ${seqOf(x)} (S1 ${x.drive} ms, ${x.extras} ekstrastimulus), VT siklusu ${x.cl} ms. Protokol indükleyen aşamada durdu. Sürekli monomorfik VT nasıl indüklenirse indüklensin özgül bir bulgudur. 12 kanal kaydını hemen alın ve klinik VT ile karşılaştırın (el kitabı 7.3).`,
    none: 'Sürekli monomorfik VT indüklenemedi: 3 ekstrastimulus ve 2 sürüş siklusunda (600 ve 400 ms) tüm aşamalar tamamlandı.',
    partial: (x) => `Protokol ${x.stages}/6. aşamada bitti; sürekli VT indüklenmedi.`,
    poly: (x) => `Sürmeyen polimorfik koşu (${x.beats} vuru) ${seqOf(x)}: VT indüksiyonu sayılmaz.`,
    grade: { nonspecific: 'Üç ya da dört ekstrastimulusla polimorfik VT veya VF özgül olmayan bir bulgu olabilir; altta yatan kalp hastalığı ya da aritmik riskle ilişkili olmayabilir.', grey: 'Bir ya da iki ekstrastimulusla polimorfik VT veya VF gri bölgededir; bazıları özgül sayar.' },
    iso: 'İzoproterenol duyarlılığı artırır, özgüllüğü azaltır.',
    note: 'El kitabı 7.1 ve 7.2B: ekstrastimulus eklendikçe verim artar, özgüllük azalır. Risk değerlendirmesinde 3 ekstrastimulus, 2 sürüş siklusu ve 2 uyarı yeriyle (RV apeks ile RVOT veya LV) sınırlanır; ikinci yer de duyarlılığı artırıp özgüllüğü azaltır. Bu simülasyonda yalnız RV apeks uyarılır. Bilinen bir aritmiyi incelemek ya da ablasyon için indüklemek gerektiğinde gerektiği kadar agresif yöntem kullanılır.'
  },
  en: {
    kind: 'Programmed ventricular stimulation (VT induction, 6 stages, RV apex)',
    row: (r) => `Stage ${r.stage + 1}/6 (S${r.extras + 1}) ${seqOf(r)}: ${!r.capture ? 'no capture (refractory)' : 'captured'}${r.rvr ? `, repetitive ventricular response ×${r.rvr}` : ''}${r.pvt ? `, non-sustained polymorphic run ×${r.pvt} (not VT)` : ''}${r.vt ? `, sustained monomorphic VT (cycle ${r.vtCl} ms)` : ''}`,
    induced: (x) => `Sustained monomorphic VT: stage ${x.stage}/6, ${seqOf(x)} (S1 ${x.drive} ms, ${x.extras} extrastimuli), VT cycle ${x.cl} ms. The protocol stopped at the inducing stage. A sustained monomorphic VT is a specific finding however it is induced. Record the 12-lead ECG at once and compare it with the clinical VT (Handbook 7.3).`,
    none: 'No sustained monomorphic VT induced: every stage completed with 3 extrastimuli at 2 drive cycle lengths (600 and 400 ms).',
    partial: (x) => `The protocol ended at stage ${x.stages}/6; no sustained VT induced.`,
    poly: (x) => `Non-sustained polymorphic run (${x.beats} beats) at ${seqOf(x)}: not counted as VT induction.`,
    grade: { nonspecific: 'Polymorphic VT or VF after three or four extrastimuli may be nonspecific: it need not reflect heart disease or a real arrhythmic risk.', grey: 'Polymorphic VT or VF after one or two extrastimuli sits in a grey zone; some regard it as specific.' },
    iso: 'Isoproterenol raises sensitivity but lowers specificity.',
    note: 'Handbook 7.1 and 7.2B: each added extrastimulus raises the yield and lowers the specificity. For risk assessment testing is limited to 3 extrastimuli, 2 drive cycle lengths and 2 sites (RV apex, and RVOT or LV); a second site also raises sensitivity but lowers specificity. Only the RV apex is paced in this simulation. To induce a known arrhythmia for study or ablation, more aggressive methods are used as needed.'
  }
};
// Readout of a burst or ramp delivered during VT (ep-live-stim.js analyzeVtPacing), Handbook 7.3D (pp. 161-162).
const vtTrain = { tr: (r) => (r.ramp ? `rampa ${r.pacedCl} → ${r.minCl} ms` : `burst ${r.pacedCl} ms`), en: (r) => (r.ramp ? `ramp ${r.pacedCl} → ${r.minCl} ms` : `burst ${r.pacedCl} ms`) };
const VT_PACE = {
  tr: (r) => `VT sırasında ${vtTrain.tr(r)} × ${r.beats} (en kısa aralık TCL ${r.tcl} ms'nin %${r.ratio}'i): ${{
    terminated: 'VT sonlandı. Sonlandıran burst veya rampa ICD tedavisinin seçimi ve ATP programlaması için yol gösterir (el kitabı 7.3D).',
    accelerated: `VT hızlandı (siklus ${r.cl} ms): pacing ne kadar agresifse VT'yi sonlandırmaktan çok hızlandırma olasılığı o kadar yüksektir. Bu modelde hızlanan VT'yi pacing artık sonlandırmaz; hemodinamik bozulursa senkronize kardiyoversiyon (el kitabı 7.3D).`,
    continues: `VT aynı siklusla sürüyor (sonlanma yok). Burst merdiveni: bir sonraki denemeyi ${LADDER.step} ms daha kısa siklusla verin (el kitabı 7.3D).`
  }[r.outcome]}`,
  en: (r) => `During VT, ${vtTrain.en(r)} × ${r.beats} (shortest interval ${r.ratio}% of the TCL ${r.tcl} ms): ${{
    terminated: 'VT terminated. The burst or ramp that ends it helps select and program ICD therapy (ATP) (Handbook 7.3D).',
    accelerated: `VT accelerated (cycle ${r.cl} ms): the more aggressive the pacing, the more likely it is to accelerate rather than terminate the VT. In this model pacing no longer ends the accelerated VT; if the patient becomes unstable, synchronized cardioversion (Handbook 7.3D).`,
    continues: `VT continues at the same cycle (not terminated). Burst ladder: give the next attempt ${LADDER.step} ms shorter (Handbook 7.3D).`
  }[r.outcome]}`
};

// Induced VT 12-lead box (ep-live-vt12.js): Handbook 7.3, 7.3B (p. 159), 7.4A (p. 164) and 8.4A. The lead
// threshold r >= 0.90 is a teaching value; the handbook asks for a resemblance in all 12 leads.
const axisName = (a) => `${a.deg}° (${a.inferior ? 'inferior' : 'superior'})`;   // the same words in both languages
const VT12 = {
  tr: {
    title: 'İndüklenen VT: 12 kanal ve klinik VT', snap: '12 kanal kaydet', compare: 'Klinik VT ile karşılaştır',
    idle: 'Sürekli monomorfik VT indüklenince 12 kanal kaydını hemen alın ve hastanın spontan (klinik) VT kaydıyla karşılaştırın.',
    needVt: 'Sürekli monomorfik VT yok: 12 kanal kaydı sürekli monomorfik VT sırasında alınır. Sürmeyen polimorfik koşu özgül değildir ve klinik VT ile karşılaştırılmaz (el kitabı 7.2B, 7.3).',
    inducedTitle: (cl) => `İndüklenen VT${cl ? `, siklus ${cl} ms` : ''}`, clinicalTitle: (cl) => `Klinik (spontan) VT kaydı, siklus ${cl} ms`,
    readout: (x) => `İndüklenen VT: QRS ${x.qrs} ms${x.qrs > 140 ? ' (> 140 ms, skar VT’de tipik)' : ''} · V1 terminali ${x.bundle === 'rbbb' ? 'pozitif: RBBB morfolojisi (sol ventrikül ya da septum)' : 'negatif: LBBB morfolojisi (genellikle sağ ventrikül)'} · frontal aks ${axisName(x.axis)}${x.cl ? ` · siklus ${x.cl} ms` : ''}`,
    question: 'İndüklenen VT hastanın klinik VT’si mi? Morfolojiyi 12 derivasyonun hepsinde karşılaştırın.',
    clinical: 'Klinik VT', nonclinical: 'Klinik dışı VT', correct: 'Doğru.', wrong: 'Yanlış.',
    compared: (c) => `${c.matched}/12 derivasyon benzer (r ≥ 0,90, öğretim eşiği)${c.mismatched.length ? `; benzemeyen: ${c.mismatched.join(', ')}` : ''}. Ortalama eşleşme %${c.score}.`,
    verdict: {
      same: '12 derivasyonun hepsi benzer: indüklenen VT klinik VT’dir. Bu morfoloji haritalama ve pace mapping için şablondur.',
      'rbbb-inferior': 'V1 terminali iki kayıtta da pozitif (RBBB adı aynı) ama klinik VT’nin aksı inferior, indüklenenin superior: inferior derivasyonlar ters. Aynı ad aynı VT demek değildir; indüklenen VT klinik dışıdır.',
      'lbbb-superior': 'Klinik kayıtta V1 terminali negatif (LBBB morfolojisi, genellikle sağ ventrikül): başka bir çıkış. İndüklenen VT klinik dışıdır.'
    }
  },
  en: {
    title: 'Induced VT: 12 leads and the clinical VT', snap: 'Record 12 leads', compare: 'Compare with the clinical VT',
    idle: 'Once a sustained monomorphic VT is induced, record the 12-lead ECG at once and compare it with the patient\'s spontaneous (clinical) VT.',
    needVt: 'No sustained monomorphic VT: the 12-lead recording is taken during a sustained monomorphic VT. A non-sustained polymorphic run is nonspecific and is not compared with the clinical VT (Handbook 7.2B, 7.3).',
    inducedTitle: (cl) => `Induced VT${cl ? `, cycle ${cl} ms` : ''}`, clinicalTitle: (cl) => `Clinical (spontaneous) VT on record, cycle ${cl} ms`,
    readout: (x) => `Induced VT: QRS ${x.qrs} ms${x.qrs > 140 ? ' (> 140 ms, typical of scar VT)' : ''} · V1 terminal ${x.bundle === 'rbbb' ? 'positive: RBBB morphology (left ventricle or septum)' : 'negative: LBBB morphology (usually right ventricle)'} · frontal axis ${axisName(x.axis)}${x.cl ? ` · cycle ${x.cl} ms` : ''}`,
    question: 'Is the induced VT the patient\'s clinical VT? Compare the morphology in all 12 leads.',
    clinical: 'Clinical VT', nonclinical: 'Nonclinical VT', correct: 'Correct.', wrong: 'Wrong.',
    compared: (c) => `${c.matched}/12 leads resemble (r ≥ 0.90, teaching threshold)${c.mismatched.length ? `; unlike: ${c.mismatched.join(', ')}` : ''}. Mean match ${c.score} %.`,
    verdict: {
      same: 'All 12 leads resemble: the induced VT is the clinical VT. This morphology is the template for mapping and pace mapping.',
      'rbbb-inferior': 'V1 ends positive in both (the same RBBB name), but the clinical VT has an inferior axis and the induced one a superior axis: the inferior leads are inverted. The same name is not the same VT; the induced VT is nonclinical.',
      'lbbb-superior': 'The clinical recording ends negative in V1 (LBBB morphology, usually right ventricular): another exit. The induced VT is nonclinical.'
    }
  }
};

const sumVt = (lang, x) => {
  const L = VT_PROTO[lang];
  return [x.induced ? L.induced(x.induced) : x.notInducible ? L.none : L.partial(x),
    x.polymorphic && !x.induced ? `${L.poly(x.polymorphic)} ${L.grade[x.specificity.grade] ?? ''}` : '',
    x.specificity.lowered.includes('iso') ? L.iso : '', L.note].filter(Boolean).join(' ');
};

// Channel of the earliest retrograde A (ep-live-stim.js ventricularReadout).
const EARLIEST_CH = Object.freeze({ 'his-d': 'His', 'cs-910': 'CS 9-10', 'cs-78': 'CS 7-8', 'cs-56': 'CS 5-6', 'cs-34': 'CS 3-4', 'cs-12': 'CS 1-2', hra: 'HRA' });
// Retrograde sequence per RV extrastimulus (Handbook 5.2A-C): eccentric over a pathway, concentric again
// when the S2 falls inside the pathway's refractory period and the node conducts.
const SEQ_ROW = {
  tr: { eccentric: (ch) => `eksantrik (en erken A ${EARLIEST_CH[ch] ?? ch}: aksesuar yol)`, back: 'yeniden konsantrik (His en erken: AV düğüm)', name: { concentric: 'konsantrik', eccentric: 'eksantrik' }, path: 'dizilim' },
  en: { eccentric: (ch) => `eccentric (earliest A ${EARLIEST_CH[ch] ?? ch}: accessory pathway)`, back: 'concentric again (His earliest: AV node)', name: { concentric: 'concentric', eccentric: 'eccentric' }, path: 'sequence' }
};
/** Sequence part of an RV row: eccentric rows name their earliest channel; a return to the node is named. */
function seqRow(lang, r) {
  const w = VENT_ROW[lang], q = SEQ_ROW[lang];
  if (r.seq === 'eccentric') return `, ${q.eccentric(r.earliest)}`;
  return `${r.seqShift ? `, ${q.back}` : ''}${r.earliest === 'cs-910' ? `, ${w.csFirst}` : ''}`;
}
/** Ventricular row body: VA with its VH and HA, the jump and its site, the retrograde sequence. */
function ventRow(lang, r) {
  const w = VENT_ROW[lang];
  if (r.va == null) return w.block(r);
  const split = r.vh != null && r.ha != null ? ` = VH ${r.vh} + HA ${r.ha}` : '';
  const jump = r.jump ? ` (${w.jump}${r.jumpSite ? `, ${w.site[r.jumpSite]}` : ''})` : '';
  return `VA ${r.va}${split}${jump}${seqRow(lang, r)}`;
}
/** Sequence path of an RV run with a change: concentric → eccentric (S2 380) → concentric (S2 300). */
function seqPath(lang, x) {
  const q = SEQ_ROW[lang], segs = x.sequence || [];
  if (segs.length < 2) return '';
  return `${q.path}: ${segs.map((s, i) => `${q.name[s.seq]}${i ? ` (${x.label} ${s.from})` : ''}`).join(' → ')}`;
}
/** Ventricular summary part: the VA jump with its site, a V' echo and a change of retrograde sequence. */
function ventSum(lang, x) {
  const w = VENT_ROW[lang], word = lang === 'tr' ? 'sıçrama' : 'jump';
  return [x.vaBlock != null ? `${lang === 'tr' ? 'VA blok' : 'VA block'} ${x.vaBlock}` : '',
    x.jump ? `${word} ${x.label} ${x.jump}${x.jumpSite ? ` (${w.site[x.jumpSite]})` : ''}` : '', x.echo ? `${w.echo} ${x.label} ${x.echo}` : '', seqPath(lang, x)].filter(Boolean).join(' · ');
}

// Coach: the change of retrograde sequence over an RV run (Handbook 5.2A-C) and the AH of the beat that
// started a tachycardia (Handbook 6.1).
const SEQ_COACH = {
  tr: {
    first: (s) => `başta ${s.seq === 'concentric' ? 'konsantrik, His en erken' : `eksantrik, en erken A ${EARLIEST_CH[s.earliest] ?? s.earliest}`} (VA ${s.va} ms)`,
    eccentric: (n, s) => `${n.label} ${s.from} ms'de eksantrik, en erken A ${EARLIEST_CH[s.earliest] ?? s.earliest}: AV düğüm dekremanla yavaşladı, aksesuar yol atriyuma önce ulaştı`,
    concentric: (n, s) => `${n.label} ${s.from} ms'de yeniden konsantrik${s.late ? ` ama geç (VA ${s.va} ms, başta ${n.baseVa})` : ''}: S2 yolun retrograd refrakter periyoduna düştü, refrakterliği daha kısa olan AV düğüm ${s.late ? 'dekremanla ' : ''}iletti`,
    lead: 'Retrograd dizilim S2 kısaldıkça değişti',
    block: (n) => `VA blok ${n.label} ${n.vaBlock} ms`,
    tail: 'Konsantrik retrograd aktivasyon yolu dışlamaz: hızlı nodal iletim onu gizleyebilir; adenozin ya da yola yakın pacing eksantrik aktivasyonu belirginleştirir (el kitabı 5.2A-C).'
  },
  en: {
    first: (s) => `first ${s.seq === 'concentric' ? 'concentric, His earliest' : `eccentric, earliest A ${EARLIEST_CH[s.earliest] ?? s.earliest}`} (VA ${s.va} ms)`,
    eccentric: (n, s) => `at ${n.label} ${s.from} ms eccentric, earliest A ${EARLIEST_CH[s.earliest] ?? s.earliest}: decremental delay in the AV node let the accessory pathway reach the atria first`,
    concentric: (n, s) => `at ${n.label} ${s.from} ms concentric again${s.late ? ` but late (VA ${s.va} ms, ${n.baseVa} at first)` : ''}: the S2 fell inside the pathway's retrograde refractory period and the AV node, with its shorter refractory period, conducted${s.late ? ' with decrement' : ''}`,
    lead: 'The retrograde sequence changed as the S2 shortened',
    block: (n) => `VA block at ${n.label} ${n.vaBlock} ms`,
    tail: 'Concentric retrograde activation does not exclude a pathway: brisk nodal conduction can hide it; adenosine or pacing close to the pathway makes eccentric activation clearer (Handbook 5.2A-C).'
  }
};
/** Coach note on a change of retrograde sequence (ep-live-coach.js sequenceNote). */
function seqCoach(lang, n) {
  const c = SEQ_COACH[lang], [first, ...rest] = n.segments;
  const steps = [c.first(first), ...rest.map((s) => c[s.seq](n, s)), n.vaBlock != null ? c.block(n) : ''].filter(Boolean);
  return `${c.lead}: ${steps.join('; ')}. ${c.tail}`;
}
const ONSET_AH = {
  tr: {
    value: (o, label) => `Başlatan vurunun AH'si ${o.ah} ms (${label} ${o.refCoupling} ms'de ${o.ref} ms; ${o.rise >= 0 ? '+' : ''}${o.rise})`,
    obvious: 'belirgin AH uzaması: AVNRT kritik bir AH uzamasıyla (hızlı yol bloğu, yavaş yoldan iletim) başlar, AVRT de neredeyse her zaman belirgin AH uzamasıyla; AT\'de AH artışı yalnız hızlanan atriyum hızına bağlı, önemsizdir (el kitabı 6.1).',
    trivial: 'belirgin AH uzaması yok: AVNRT ve AVRT\'de neredeyse her zaman görülür, bu başlangıç onları çok olası kılmaz. AT lehine: ilk P\' ve atriyal dizilim sinüsten farklı mı bakın (el kitabı 6.1C).'
  },
  en: {
    value: (o, label) => `AH of the initiating beat ${o.ah} ms (${o.ref} ms at ${label} ${o.refCoupling}; ${o.rise >= 0 ? '+' : ''}${o.rise})`,
    obvious: 'obvious AH prolongation: AVNRT starts with a critical AH prolongation (fast pathway block, conduction over the slow pathway) and AVRT almost always with obvious AH prolongation; in AT any AH increase follows the faster atrial rate and is trivial (Handbook 6.1).',
    trivial: 'no obvious AH prolongation: AVNRT and AVRT almost always show it, so this onset makes them very unlikely. Favours AT: check whether the first P\' and the atrial sequence differ from sinus (Handbook 6.1C).'
  }
};
// Handbook 5.4 (Tracing 5.4): loss of the delta on the extrastimulus that started the tachycardia.
const DELTA_ONSET = {
  tr: (d, label) => ` ${label} ${d.lostAt} ms'de delta kayboldu ve taşikardi aynı vuruda başladı (${label} ${d.lastAt}'de hâlâ preeksite): uyarı, refrakter periyodu AV düğümünkünden uzun olan aksesuar yolda antegrad bloke oldu, AV düğümden normal QRS ile indi, yolun ventrikül ucunu uyarılabilir buldu ve ondan retrograd döndü. Manifest yolda ortodromik AVRT'nin klasik başlangıcı; mekanizma AVNRT başlangıcına benzer: devrenin bir kolunda antegrad blok (el kitabı 5.4).`,
  en: (d, label) => ` At ${label} ${d.lostAt} ms the delta was lost and the tachycardia started on the same beat (still pre-excited at ${label} ${d.lastAt}): the extrastimulus blocked antegradely in the accessory pathway, whose refractory period is longer than the AV node's, went down the node with a normal QRS, found the ventricular end of the pathway excitable and returned up it. The classical initiation of orthodromic AVRT over a manifest pathway, analogous to AVNRT initiation: antegrade block in one limb of the circuit (Handbook 5.4).`
};
const deltaText = (lang, d, label) => (d ? DELTA_ONSET[lang](d, label) : '');
/** Onset AH sentence after an induction (ep-live-coach.js onsetAh); empty without a reading. */
function onsetText(lang, o, label) {
  if (!o) return '';
  const w = ONSET_AH[lang];
  return ` ${w.value(o, label)}: ${o.obvious ? w.obvious : w.trivial}`;
}

// Retrograde routes named after an adenosine bolus during RV pacing (ep-live-bolus.js readBolus).
const RETRO_ROUTE = {
  tr: { 'avn-fast': 'AV düğüm (hızlı yol) üzerinden, konsantrik, His en erken', 'avn-slow': 'yavaş yol üzerinden, CS ağzı en erken, konsantrik', 'ap-left': 'sol lateral aksesuar yol üzerinden, eksantrik, CS distal en erken', 'ap-ps': 'posteroseptal aksesuar yol üzerinden, CS ağzı en erken' },
  en: { 'avn-fast': 'over the AV node (fast pathway), concentric, His earliest', 'avn-slow': 'over the slow pathway, CS ostium earliest, concentric', 'ap-left': 'over the left lateral accessory pathway, eccentric, distal CS earliest', 'ap-ps': 'over the posteroseptal accessory pathway, CS ostium earliest' }
};
// H-delta: delta onset minus the His (negative: the H follows the delta onset).
const hDeltaText = (lang, hd) => (hd == null ? (lang === 'en' ? 'No H before the block' : 'Blok öncesi H yok')
  : lang === 'en' ? `H-delta ${hd} ms (the H ${hd >= 0 ? `${hd} ms before` : `${-hd} ms after`} the delta onset)`
    : `H-delta ${hd} ms (H delta başlangıcından ${hd >= 0 ? `${hd} ms önce` : `${-hd} ms sonra`})`);

// Pacing sites by language (the stimulator list and the coach's notes).
const SITES = {
  tr: { hra: 'HRA', 'cs-prox': 'CS 9-10 (proksimal)', 'cs-78': 'CS 7-8', 'cs-56': 'CS 5-6', 'cs-34': 'CS 3-4', 'cs-dist': 'CS 1-2 (distal)', cti: 'CTI (ABL d)', rv: 'RV apeks' },
  en: { hra: 'HRA', 'cs-prox': 'CS 9-10 (proximal)', 'cs-78': 'CS 7-8', 'cs-56': 'CS 5-6', 'cs-34': 'CS 3-4', 'cs-dist': 'CS 1-2 (distal)', cti: 'CTI (ABL d)', rv: 'RV apex' }
};
// Classic entrainment criteria met by a flutter train (ep-flutter-circuit.js entrainmentCriteria; Handbook 3.4).
const CRIT_NAME = {
  tr: { 1: '1. ölçüt (sabit hızda sabit füzyon, son entrain edilen vuru füzyonsuz)', 2: '2. ölçüt (PCL kısaldıkça progresif füzyon)', 3: '3. ölçüt (kesilmeyle bir yere blok, sonra o yerin başka yönden aktivasyonu)' },
  en: { 1: 'criterion 1 (constant fusion at a constant rate, the last entrained beat not fused)', 2: 'criterion 2 (progressive fusion as the PCL shortens)', 3: 'criterion 3 (interruption with block to a site, then its activation from another direction)' }
};
const critList = (lang, met) => met.map((k) => CRIT_NAME[lang][k]).join(lang === 'en' ? ' and ' : ' ve ');
const ENTRAIN_CRIT = {
  tr: (c) => (c?.met?.length ? ` Entrainment ölçütü karşılandı: ${critList('tr', c.met)}.` : c?.concealed ? ' Gizli füzyon: 1. ve 2. ölçütün füzyonu yüzeyde görülmez.' : ''),
  en: (c) => (c?.met?.length ? ` Entrainment criterion met: ${critList('en', c.met)}.` : c?.concealed ? ' Concealed fusion: the fusion of criteria 1 and 2 cannot be seen on the surface.' : '')
};
const ENTRAIN_COACH = {
  tr: (n) => `Flutter entrainment'ı, ${SITES.tr[n.site] ?? n.site}${n.pcl ? `, PCL ${n.pcl} ms` : ''}: ${n.met.length ? `${critList('tr', n.met)} karşılandı; bu, uyarılabilir aralığı olan bir reentri devresinin kanıtıdır (el kitabı 3.4).` : n.concealed ? 'gizli füzyon; 1. ve 2. ölçüt yüzeyde okunamaz, yeri PPI−TCL söyler.' : 'füzyon ölçütü okunamadı.'}${n.met.includes(1) && !n.met.includes(2) ? ' 2. ölçüt için aynı yerden daha kısa bir siklusla (atriyum yakalıyorsa) ikinci bir dizi verin: füzyon artmalıdır.' : ''}`,
  en: (n) => `Flutter entrainment, ${SITES.en[n.site] ?? n.site}${n.pcl ? `, PCL ${n.pcl} ms` : ''}: ${n.met.length ? `${critList('en', n.met)} met; this proves a reentrant circuit with an excitable gap (Handbook 3.4).` : n.concealed ? 'concealed fusion; criteria 1 and 2 cannot be read on the surface, the PPI−TCL tells the site.' : 'no fusion criterion could be read.'}${n.met.includes(1) && !n.met.includes(2) ? ' For criterion 2, pace again from the same site at a shorter cycle (if the atrium captures): fusion should increase.' : ''}`
};

// Incremental pacing readouts (ep-live-maneuvers.js; Handbook 2.7A-B and 2.8, pp. 36, 47-51): the AV block cycle and
// its level (AH block in the node, HV block below the His), the VA WCL with VH and HA and the site of retrograde block.
const SEQ = { tr: { concentric: 'konsantrik', eccentric: 'eksantrik' }, en: { concentric: 'concentric', eccentric: 'eccentric' } };
const seqText = (lang, x) => (!x.sequence ? '' : x.sequenceFirst && x.sequenceFirst !== x.sequence ? `${INC[lang].seqWord} ${SEQ[lang][x.sequenceFirst]} → ${SEQ[lang][x.sequence]}.`
  : `${INC[lang].seqWord} ${SEQ[lang][x.sequence]}.`) + (x.sequence === 'eccentric' ? ` ${INC[lang].eccentric}` : '');
// Decremental VA with the delay in the HA (HA lengthens more than VH), decremental without a split, or fixed.
const haDelay = (x) => [x.haFirst, x.haLast, x.vhFirst, x.vhLast].every((v) => v != null) && x.haLast - x.haFirst > x.vhLast - x.vhFirst;
const vaTrend = (lang, x) => (x.vaFirst == null || x.vaLast == null ? '' : !x.decremental ? INC[lang].vaFixed(x) : haDelay(x) ? INC[lang].vaHa(x) : INC[lang].vaDec(x));
const vaSum = (lang, x) => (x.noVa ? INC[lang].noVa : [x.vabcl ? INC[lang].vaBlock(x) : INC[lang].vaNone(x), vaTrend(lang, x), seqText(lang, x)].filter(Boolean).join(' '));
const avSum = (lang, x) => [x.avbcl ? INC[lang].avBlock(x) : INC[lang].avNone(x), x.hv > 55 ? INC[lang].hvLong(x.hv) : ''].filter(Boolean).join(' ');
const INC = {
  tr: {
    avLevel: { AH: 'AH blok (A var, H yok: düğümde)', HV: 'HV blok (H var, QRS yok: His altında)' }, vaLevel: { node: 'retrograd His var, A yok: blok düğümde', hps: 'retrograd His de yok: blok His-Purkinje sisteminde, düğümün altında' },
    avRow: (r) => `S1 ${r.cl}: ${r.block ? `${INC.tr.avLevel[r.level]}, ${r.blocked}/${r.captured} atım` : r.pre && r.ah == null ? '1:1 preeksite (aksesuar yol üzerinden, His QRS içinde)' : `1:1, AH ${r.ah}, HV ${r.hv}, PR ${r.pr}${r.prOverPp ? ' > PP' : ''}`}`,
    vaRow: (r) => `RV ${r.cl}: ${!r.captured ? 'okunacak atım yok' : !r.conducted ? `VA yok (${INC.tr.vaLevel[r.level]})` : r.block ? `VA blok, ${r.captured - r.conducted}/${r.captured} atım (${INC.tr.vaLevel[r.level]})` : `1:1 VA ${r.va}${r.vh != null && r.ha != null ? ` (VH ${r.vh} + HA ${r.ha})` : ''}${r.sequence ? `, ${SEQ.tr[r.sequence]}` : ''}`}`,
    avBlock: (x) => (x.level === 'HV' ? `${x.avbcl} ms'de HV blok: H var, QRS yok; blok His'in altında (infra-His). İnkremental pacingde hıza bağlı His altı blok anormaldir, His-Purkinje hastalığını gösterir; olağan blok AV düğümdedir (AH blok, el kitabı 2.8).`
      : `AV blok siklusu (AV WCL): ${x.avbcl} ms; AH blok: A var, H yok, blok AV düğümde (Wenckebach).`),
    avNone: (x) => `${x.floor} ms'ye kadar 1:1 AV iletim, blok yok (AV WCL < ${x.floor} ms). Temel çalışmada pacing genellikle 300 ms'den hızlı yapılmaz (el kitabı 2.8).`, hvLong: (hv) => `HV ${hv} ms: uzun (beklenen 35-55 ms).`,
    noVa: 'Hiçbir siklusta VA iletim yok: en yavaş adımda bile retrograd A gelmedi. Pek çok hastada VA iletim hiçbir siklusta gösterilemez ve bu normal kabul edilir (el kitabı 2.4); AVNRT ve ortodromik AVRT olasılığını azaltır, dışlamaz.',
    vaBlock: (x) => `VA blok siklusu (VA WCL): ${x.vabcl} ms; ${INC.tr.vaLevel[x.level]}. VA bloku klasik Wenckebach düzeninde olmayabilir ve düğümün altında da olabilir (el kitabı 2.7B, Trase 2.7b: 320'de 1:1, 300'de aralıklı VA blok).`,
    vaNone: (x) => `${x.floor} ms'ye kadar 1:1 VA iletim (VA WCL < ${x.floor} ms).`,
    vaHa: (x) => `VA ${x.vaFirst} → ${x.vaLast} ms (HA ${x.haFirst} → ${x.haLast}, VH ${x.vhFirst} → ${x.vhLast}): gecikme HA'da, His'in üstünde. İnkremental ventrikül pacingde retrograd gecikme çoğunlukla düğümdedir (HA uzar), ventriküler ekstrastimulusta çoğunlukla His-Purkinje sistemindedir (VH uzar) (el kitabı 2.4).`,
    vaDec: (x) => `VA ${x.vaFirst} → ${x.vaLast} ms: dekremental retrograd iletim.`, vaFixed: (x) => `VA sabit (${x.vaFirst} → ${x.vaLast} ms): dekremental olmayan VA iletim aksesuar yolu düşündürür (el kitabı 2.8).`,
    seqWord: 'Retrograd dizilim', eccentric: 'Eksantrik dizilim (CS distal önce) aksesuar yolu düşündürür.'
  },
  en: {
    avLevel: { AH: 'AH block (an A without an H: in the node)', HV: 'HV block (an H without a QRS: below the His)' }, vaLevel: { node: 'a retrograde His but no A: block in the node', hps: 'no retrograde His either: block in the His-Purkinje system, below the node' },
    avRow: (r) => `S1 ${r.cl}: ${r.block ? `${INC.en.avLevel[r.level]}, ${r.blocked}/${r.captured} beats` : r.pre && r.ah == null ? '1:1 pre-excited (over the accessory pathway, His within the QRS)' : `1:1, AH ${r.ah}, HV ${r.hv}, PR ${r.pr}${r.prOverPp ? ' > PP' : ''}`}`,
    vaRow: (r) => `RV ${r.cl}: ${!r.captured ? 'no beat to read' : !r.conducted ? `no VA (${INC.en.vaLevel[r.level]})` : r.block ? `VA block, ${r.captured - r.conducted}/${r.captured} beats (${INC.en.vaLevel[r.level]})` : `1:1 VA ${r.va}${r.vh != null && r.ha != null ? ` (VH ${r.vh} + HA ${r.ha})` : ''}${r.sequence ? `, ${SEQ.en[r.sequence]}` : ''}`}`,
    avBlock: (x) => (x.level === 'HV' ? `HV block at ${x.avbcl} ms: an H without a QRS; the block is below the His (infra-His). Rate-dependent block below the His during incremental pacing is abnormal and points to His-Purkinje disease; the usual block is in the AV node (AH block, Handbook 2.8).`
      : `AV block cycle length (AV WCL): ${x.avbcl} ms; AH block: an A without an H, block in the AV node (Wenckebach).`),
    avNone: (x) => `1:1 AV conduction down to ${x.floor} ms, no block (AV WCL < ${x.floor} ms). During basic testing pacing is usually not faster than 300 ms (Handbook 2.8).`, hvLong: (hv) => `HV ${hv} ms: long (expected 35-55 ms).`,
    noVa: 'No VA conduction at any cycle: no retrograde A even at the slowest step. In many patients VA conduction cannot be shown at any cycle length, which is considered normal (Handbook 2.4); it makes AVNRT and orthodromic AVRT less likely, not impossible.',
    vaBlock: (x) => `VA block cycle length (VA WCL): ${x.vabcl} ms; ${INC.en.vaLevel[x.level]}. VA block may not follow a classic Wenckebach pattern and may lie below the node (Handbook 2.7B, Tracing 2.7b: 1:1 at 320, intermittent VA block at 300).`,
    vaNone: (x) => `1:1 VA conduction down to ${x.floor} ms (VA WCL < ${x.floor} ms).`,
    vaHa: (x) => `VA ${x.vaFirst} → ${x.vaLast} ms (HA ${x.haFirst} → ${x.haLast}, VH ${x.vhFirst} → ${x.vhLast}): the delay is in the HA, above the His. With incremental ventricular pacing retrograde delay is chiefly nodal (the HA lengthens); with ventricular extrastimuli chiefly His-Purkinje (the VH lengthens) (Handbook 2.4).`,
    vaDec: (x) => `VA ${x.vaFirst} → ${x.vaLast} ms: decremental retrograde conduction.`, vaFixed: (x) => `Fixed VA (${x.vaFirst} → ${x.vaLast} ms): non-decremental VA conduction suggests an accessory pathway (Handbook 2.8).`,
    seqWord: 'Retrograde sequence', eccentric: 'An eccentric sequence (distal CS first) suggests an accessory pathway.'
  }
};

export const LIVE_TEXT = {
  tr: {
    caseLabel: 'Substrat', hidden: '? Gizli olgu', surprise: 'Gizli olgu', diagnose: 'Tanı koy', hints: 'İpuçları',
    question: 'Bu kayıtta substrat / mekanizma nedir?', correct: 'Doğru.', wrong: (name) => `Yanlış. Doğru yanıt: ${name}.`,
    run: 'Dondur', resume: 'Devam', speed: 'Tarama', review: 'Geri sar', calipers: 'Kaliper', waves: 'Dalga adları', ladder: 'Ladder diyagram', links: 'Kanalda ladder', linksTitle: 'Her aktivasyonun HRA, His, CS ve RV sinyallerini birleştirir; iletim çizgileri gizli olguda tanı verilince gösterilir.', ladderLocked: 'Gizli olguda tanı verilince gösterilir (mekanizmayı açık eder).', ladderLabel: 'Ladder diyagram: atriyum, AV düğüm ve ventrikül aktivasyonu ile iletim yolları',
    stim: 'Stimülatör', site: 'Uyarı yeri', s1: 'S1 (ms)', n: 'S1 sayısı', pace: 'Uyar (S1 + ekstra)', burst: 'Burst (yalnız S1)', ramp: 'Rampa (her aralık dekrement kadar kısalır)',
    pacePause: 'Uyar ve dondur', stop: 'Uyarıyı durdur', shock: 'Kardiyoversiyon',
    sites: SITES.tr,
    step: 'Dekrement (ms)', limit: 'Alt sınır (ms)', rest: 'Dinlenme (s)', hr: 'Hız', perMin: 'dk',
    drugTitle: 'İlaçlar ve eğitmen', drugs: { iso: 'İzoproterenol', atropine: 'Atropin' }, bolus: 'Adenozin bolusu', bolusTitle: 'Geçici AV nodal blok (yaklaşık 1 s sonra, 6 s); aksesuar yol etkilenmez', coachEmpty: 'Bir dekrement protokolü çalıştırın ya da ilaç verin; bulgu ve sonraki adım burada yazılır.',
    caliperRead: (c) => (c.a == null ? 'Kaliper: ilk çizgi için şeride tıklayın.' : c.b == null ? 'Kaliper: ikinci çizgi için tıklayın.'
      : `Kaliper: ${Math.abs(c.b - c.a)} ms${c.b !== c.a ? ` · ${Math.round(60000 / Math.abs(c.b - c.a))} /dk` : ''} (yeni ölçüm için tekrar tıklayın)`),
    coach: {
      entrainCriteria: (n) => ENTRAIN_COACH.tr(n),
      syncS1: (n) => `İlk dizi yakalamadı: S1 ${n.s1} ms sinüs siklusuna (${n.sinusCl} ms) çok yakın. S1'i sinüs siklusunun en az 40 ms altına indirin.`,
      induced: (n) => `${n.label} ${n.coupling} ms ile taşikardi başladı. VA aralığı ve CS dizilimine bakın; His-refrakter PVC ve V overdrive ile mekanizmayı ayırın.${deltaText('tr', n.delta, n.label)}${onsetText('tr', n.onset, n.label)}`,
      inducedOnDrug: (n) => `İlaç altında ${n.label} ${n.coupling} ms ile taşikardi başladı: bazalde indüklenmeyen substrat ilaçla ortaya çıktı. Ablasyon sonrası da ilaç altında indüksiyon denenmeli.${deltaText('tr', n.delta, n.label)}${onsetText('tr', n.onset, n.label)}`,
      vaSequence: (n) => seqCoach('tr', n),
      echoOnly: (n) => `${n.label} ${n.coupling} ms'de echo var ama taşikardi sürmedi: retrograd hızlı yol ikinci dönüşte refrakter. ${n.drug ? `${{ iso: 'İzoproterenol', atropine: 'Atropin' }[n.drug]} ile dekrementi tekrarlayın (S1 sinüs siklusunun altında, ör. 500).` : 'İki ilaç da verildi: S3 ekleyin ya da S1 400 deneyin.'}`,
      jumpOnly: (n) => `${n.label} ${n.coupling} ms'de AH sıçraması: ikili AV nodal fizyoloji. Echo yok: retrograd hızlı yol zayıf. ${n.drug ? `${{ iso: 'İzoproterenol', atropine: 'Atropin' }[n.drug]} ile tekrarlayın (S1 sinüs siklusunun altında).` : 'S3 ekleyin ya da S1 400 deneyin.'}`,
      noDual: () => 'Sıçrama ve echo yok: bu protokolde ikili AV nodal fizyoloji görülmedi. Farklı S1 (ör. 400) ya da S3 deneyin; klinik şüphe sürüyorsa izoproterenol.',
      gap: (n) => `Gap: ${n.label} kısalırken kaybolan iletim daha kısa kuplajda geri geldi. ${gapSentences('tr', n.gaps)}. Bu paradoks değil: seri iki yapıdan ERP'si kısa olan proksimal yapının gecikmesi distal yapıya daha uzun kuplaj ulaştırır; görünür paradoks iletimin en sık nedeni gap'tir.`,
      // Handbook 8.3C: slow pathway ablation endpoints.
      postAblationSmooth: (n) => `Yavaş yol ablasyonundan sonra AH sıçraması yok${n.block != null ? `; AV nodal blok ${n.label} ${n.block} ms'de` : ''}. Olağan sonuç budur: AV nodal eğrideki kesinti kaybolur ve hızlı yolun ERP'si bir miktar kısalır, yani blok ablasyondan önce sıçramanın görüldüğü kuplajdan daha kısa A1A2'de olur (el kitabı 8.3C). Öncesinde ikili fizyoloji, echo ve AVNRT gösterilip şimdi hiçbiri yoksa ideal sonuçtur.`,
      postAblationResidual: (n) => `Yavaş yol ablasyonundan sonra ${n.label} ${n.coupling} ms'de artık AH sıçraması var, ama echo ve AVNRT yok: ikili AV nodal fizyoloji sürüyor. Bu sık görülür; AVNRT ve echolar indüklenemez hâle gelirken ikili fizyoloji kalabilir (el kitabı 8.3C). ${n.onIso ? 'İzoproterenol altında da indüklenmiyor: işlemi bitirip hastayı bir süre izlemek uygun olabilir. Nüks eden az sayıdaki hastada işlemi tekrarlamak, herkesi daha agresif ve çoğu için gereksiz bir ablasyonun riskine sokmaktan iyidir.' : 'İzoproterenol altında tekrarlayın: ilaçla da indüklenmiyorsa kabul edilebilir bir sonuçtur, daha agresif ablasyon gerekmez.'}`,
      noVa: (n) => `RV uyarıda retrograd A yok (VA blok): AVNRT ve ortodromik AVRT olasılığı azalır, dışlanmaz.${n.drug ? ` ${{ iso: 'İzoproterenol', atropine: 'Atropin' }[n.drug]} altında tekrar test edin (S1 sinüs siklusunun altında, ör. 500).` : ''}`,
      vaNodal: (n) => `Retrograd A konsantrik ve His en erken: AV düğüm üzerinden. S2 kısaldıkça VA düzgün biçimde uzar (dekremental nodal iletim); bloğa kadar sabit kalan VA aksesuar yolu düşündürür.${n.vaBlock != null ? ` VA blok S2 ${n.vaBlock} ms.` : ''} Hızlı nodal iletim bir yolu gizleyebilir: RV pacing sürerken adenozin bolusu verin (el kitabı 5.2C).`,
      vaEccentric: () => 'Retrograd A eksantrik, CS distal en erken: sol lateral aksesuar yol lehine. His-refrakter PVC ile doğrulayın.',
      vaSeptalAp: () => 'Retrograd A en erken CS ağzında: posteroseptal aksesuar yol ya da yavaş yol. His-refrakter PVC ile ayırın.',
      vaJumpHps: (n) => `${n.label} ${n.coupling} ms'de retrograd VA sıçraması, ama uzayan VH: retrograd His V'nin içinden çıkıp geç geldi, HA uzamadı. His-Purkinje gecikmesi (sağ dalda retrograd blok; uyarı septumu geçip sol daldan His'e çıkar), ikili retrograd AV nodal yol değil. El kitabı yazarlarının deneyiminde VA sıçramasının daha sık nedeni budur (el kitabı 4.3B).`,
      vaJumpDual: (n) => `${n.label} ${n.coupling} ms'de retrograd VA sıçraması HA'da (VH değişmedi): retrograd hızlı yol bloke oldu, uyarı yavaş yoldan atriyuma çıktı.${n.earliest === 'cs-910' ? ' En erken A artık CS 9-10\'da, His kateterinden önce: yavaş yol çıkışı.' : ''}${n.echo != null ? ` ${n.label} ${n.echo} ms'de V' (atipik eko): atriyuma varıldığında hızlı yol toparlanmıştı, uyarı ondan aşağı indi.` : ''} İkili retrograd AV nodal yol (el kitabı 4.3A).`,
      drugOn: (n) => `${{ iso: 'İzoproterenol', atropine: 'Atropin' }[n.drug]} başladı, sinüs siklusu ${n.sinusCl} ms. ${n.drug === 'iso' ? 'Atriyum, AV düğüm (antegrad ve retrograd), His-Purkinje, ventrikül ve aksesuar yol refrakterliği kısaldı.' : 'Vagal tonus kalktı: sinüs düğümü ve AV düğüm iletimi kolaylaştı.'} Uyarıyı S1 sinüs siklusunun altında tekrarlayın.`,
      drugOff: (n) => `${{ iso: 'İzoproterenol', atropine: 'Atropin' }[n.drug]} kesildi, sinüs siklusu ${n.sinusCl} ms.`,
      bolusGiven: () => 'Adenozin bolusu: yaklaşık 1 s sonra AV düğüm yavaşlar, 6 s bloke olur, sonra düzelir (simülasyon zamanlaması). Aksesuar yol etkilenmez. Sinüste deltaya ve H\'ye, RV pacingde retrograd dizilime, taşikardide son görünen olaya bakın.',
      bolusEnded: (n) => (n.last === 'A'
        ? `Adenozin taşikardiyi (TCL ${n.tcl} ms) sonlandırdı; son görünen olay A: blok AV düğümde. AV düğüme bağımlı taşikardilerin (AVNRT, AVRT) olağan sonlanması. Son olay A ise AT olası değildir; bu tutarlıysa AT neredeyse dışlanır (el kitabı 6.2).`
        : `Adenozin taşikardiyi (TCL ${n.tcl} ms) sonlandırdı; son görünen olay V. 1:1 iletili AT'nin olağan sonlanması (son vuru iletilir); daha seyrek olarak AVRT'de yol bloğu ya da AVNRT'de retrograd nodal kol bloğu da V ile biter. V ile bitiş tek başına mekanizmayı ayırmaz (el kitabı 6.2C-D).`),
      bolusGoesOn: (n) => `Taşikardi (TCL ${n.tcl} ms) AV nodal blokla sürdü (blokta ${n.aBlock} A, ${n.vBlock} V): AV düğüm devrenin zorunlu parçası değil. AT ya da flutter lehine (flutterda F dalgaları açığa çıkar); AVNRT ve AVRT AV düğüme bağımlıdır (el kitabı 6.2).`,
      bolusRetro: (n) => (n.during == null
        ? `Adenozin altında VA blok: retrograd iletim AV düğüm üzerindendi (önce ${RETRO_ROUTE.tr[n.before] ?? 'VA blok'}).`
        : n.before === n.during
          ? `Retrograd dizilim adenozinle değişmedi (${RETRO_ROUTE.tr[n.during]}): iletim AV düğümden bağımsız, aksesuar yol üzerinden.`
          : `RV pacingde retrograd A önce ${RETRO_ROUTE.tr[n.before] ?? 'yok'}; AV düğüm bloke olunca ${RETRO_ROUTE.tr[n.during]}. Nodal iletimin gizlediği aksesuar yol açığa çıktı (el kitabı 5.2C). Blok geçince eski dizilim döner.`),
      bolusPre: (n) => `Adenozin AV düğümü yavaşlattı, aksesuar yolu etkilemedi: preeksitasyon derecesi %${Math.round((n.preBefore ?? 0) * 100)} iken blokta %${Math.round((n.preDuring ?? 0) * 100)} oldu (daha büyük delta, daha geniş QRS). ${hDeltaText('tr', n.hdBefore)}; blokta ${n.hdDuring == null ? 'H görülmedi (V\'nin içinde ya da sonrasında)' : hDeltaText('tr', n.hdDuring)}. Etki geçince eski hâline döner (el kitabı 5.1B).`,
      bolusAvBlock: (n) => `Geçici AV blok${n.pause != null ? `: en uzun RR ${n.pause} ms` : ''}; sinüs P dalgaları sürer. Aksesuar yol bulgusu yok: ne preeksitasyon arttı ne de taşikardi vardı.`
    },
    gain: 'Kazanç', gainAll: 'Tüm kanallar', gainDown: 'Kazancı azalt', gainUp: 'Kazancı artır', gainHint: 'Kanal adına tıklayınca kazanç o kanala geçer.',
    pageFirst: 'En eski sayfa', pagePrev: 'Önceki sayfa', pageNext: 'Sonraki sayfa', pageLast: 'Şimdiki sayfa',
    pageAt: (s) => (s ? `${s.toFixed(1)} s geride` : 'şimdi'),
    amp: (ch, v) => (v >= 5 ? `${ch} tepe-tepe ≥ 5 mV (satürasyon)` : `${ch} tepe-tepe ${v.toFixed(2)} mV`),
    progStart: 'Otomatik dekrement', progStop: 'Dekrementi durdur', contStart: 'Sürekli pacing', contStop: 'Sürekli pacingi durdur',
    needExtra: 'Otomatik dekrement için S2 gerekir (S2 > 0).',
    progRunning: 'Programlı uyarı sürüyor: her dizide son ekstrastimulus bir adım kısalır; yakalama kaybı, taşikardi ya da alt sınırda durur.',
    contOn: (site, cl) => `Sürekli pacing: ${site}, ${cl} ms (${Math.round(60000 / cl)}/dk). S1 değişince bir sonraki uyarıdan geçerli; durdurana kadar sürer.`,
    progRow: (r) => `${r.label} ${r.coupling}: ${!r.capture ? (r.sustained ? 'yakalama yok (taşikardi sürüyor)' : 'yakalama yok (refrakter)')
      : r.ventricular ? ventRow('tr', r)
        : r.ah == null ? (r.delta ? 'A-H ölçülemez (H preeksite QRS içinde)' : 'AV nodal blok') : `A-H ${r.ah}${r.jump ? ' (sıçrama)' : ''}`}${latencyRow('tr', r)}${gapRow('tr', r)}${r.delta ? ', delta (yoldan iletim)' : r.deltaLost ? ', delta kayboldu (yolda antegrad blok)' : ''}${r.echo ? (r.ventricular ? `, ${VENT_ROW.tr.echo}` : ', echo') : ''}${r.rvr ? `, tekrarlayıcı ventrikül yanıtı ×${r.rvr} (VT indüksiyonu değil)` : ''}${r.pvt ? `, sürmeyen polimorfik koşu ×${r.pvt} (VT indüksiyonu değil)` : ''}${r.sustained ? ', taşikardi başladı' : ''}`,
    progSum: (x) => withNote([
      // A refractory period not reached is named only when the run went down to the lower limit.
      x.erp != null || x.reason === 'limit' ? `${x.ventricular ? 'VERP' : 'AERP'} ${x.erp ?? 'ulaşılmadı'}` : '',
      x.ventricular ? ventSum('tr', x) : x.nodeErp != null || x.reason === 'limit' ? (x.nodeErp != null ? `AV nodal ERP: S2 ${x.nodeErp} / A1A2 (His) ${x.nodeErpA1A2 ?? '?'}` : 'AV nodal ERP ulaşılmadı') : '',
      !x.ventricular && x.jump ? `sıçrama ${x.label} ${x.jump}` : '', !x.ventricular && x.echo ? `echo ${x.label} ${x.echo}` : '', x.induced ? `taşikardi ${x.label} ${x.induced}` : ''
    ].filter(Boolean).join(' · ') + `. ${{ induced: 'Taşikardi başladığı için durdu.', erp: 'Refrakter periyoda ulaşıldı.', limit: 'Alt sınıra ulaşıldı.', stopped: 'Durduruldu.' }[x.reason] || ''}${latencyNote('tr', x)}${gapNote('tr', x)}`, refractoryNote('tr', x)),
    ablation: 'Ablasyon', target: 'Kateter ucu', rfOn: 'RF başlat', rfOff: 'RF durdur',
    rfRunning: (name) => `RF uygulanıyor: ${name}. Lezyon yaklaşık 4 s sürekli RF ile tamamlanır.`,
    targets: {
      'slow-pathway': 'Yavaş yol (CS ağzı önü)', 'compact-node': 'Kompakt AV düğüm', 'left-lateral': 'Sol lateral mitral anulus',
      posteroseptal: 'Posteroseptal (CS ağzı çevresi)', cti: 'Kavotriküspit istmus', 'la-focus': 'Sol atriyal odak (sol üst PV)', 'vt-isthmus': 'VT istmusu (LV skar sınırı)'
    },
    effects: {
      sp: 'Lezyon: yavaş yol ablate edildi. Aynı A1A2 dekrementini tekrarlayın: sıçrama kaybolmalı ve blok öncekinden daha kısa S2\'de olmalı (hızlı yol ERP\'si kısalır, el kitabı 8.3C).', 'sp-modified': 'Lezyon: yavaş yol modifiye edildi. Artık sıçrama sürebilir; echo ve AVNRT aranır, gerekirse izoproterenol altında (el kitabı 8.3C). Aynı yere ikinci bir lezyon kalan yavaş yolu da kaldırır.', 'av-block': 'Lezyon: düğüm düzeyinde tam AV blok. His\'ten dar QRS\'li kavşak kaçış ritmi (yaklaşık 40/dk, HV sinüsteki gibi), atriyumla dissosiye; yukarıdaki blok geriye iletimi de keser. Kaçış güvenilmez: yedek RV pacing hazır tutulur.', ap: 'Lezyon: aksesuar yol ablate edildi.',
      cti: 'Lezyon: CTI bloğu oluştu.', focus: 'Lezyon: odak ablate edildi.', isthmus: 'Lezyon: VT istmusu ablate edildi.', none: 'Lezyon: bu bölgede hedef doku yok; etki olmadı.'
    },
    intervals: 'Son atım', none: 'yok', frozen: 'Donduruldu: geri sarmak için kaydırın; ölçüm için Kaliper.',
    hint: 'Uyarı dizisi şimdiden 300 ms sonra başlar. Ekstrastimulus 0 ise kullanılmaz. Otomatik dekrement son ekstrastimulusu her dizide kısaltır; dizi son spontan atıma senkron başlar.',
    rate: 'Oynatma hızı',
    maneuvers: 'Manevralar', hisPvc: 'His-refrakter PVC', vOverdrive: 'V overdrive (TCL − 30)', aOverdrive: 'Atriyal overdrive (TCL − 20)',
    needTachy: 'Önce bir taşikardi başlatın: TCL ölçülemedi.', maneuverRunning: 'Manevra uygulanıyor; sonuç birkaç atım sonra.',
    pvc: {
      advanced: (d) => `His-refrakter PVC: atriyum ${-d} ms erken geldi. His refrakterken atriyum ilerledi: aksesuar yol var ve retrograd iletiyor (AVNRT dışlanır).`,
      delayed: (d) => `His-refrakter PVC: atriyum ${d} ms geç geldi. Dekremental aksesuar yol ile uyumlu (PJRT tipi).`,
      unchanged: () => 'His-refrakter PVC: atriyal zamanlama değişmedi. Aksesuar yol kanıtı yok (AVNRT veya AT ile uyumlu; yol tek başına dışlanmaz).',
      'terminated-no-a': () => 'His-refrakter PVC: taşikardi atriyuma ulaşmadan sonlandı. Aksesuar yol devrenin parçası (AVRT).',
      unstable: (_d, r) => `His-refrakter PVC yorumlanamaz: PVC öncesinde TCL vurudan vuruya ${r.wobble} ms oynuyor (≥ 10 ms). A değişimi PVC'ye bağlanamaz; TCL kararlıyken tekrarlayın.`
    },
    overdrive: (r) => `TCL ${r.tcl} · pacing ${r.pacedCl} · PPI ${r.ppi ?? 'yok'} · PPI−TCL ${r.ppiTcl ?? 'yok'}${r.cppiTcl != null ? ` · AH(SVT) ${r.ahTachy} · AH(return) ${r.ahReturn} · cPPI−TCL ${r.cppiTcl} ms` : ''}${r.saVa != null ? ` · SA−VA ${r.saVa}` : ''}${r.deltaHa != null ? ` · ΔHA ${r.deltaHa > 0 ? `+${r.deltaHa}` : r.deltaHa} ms` : ''}${r.response ? ` · yanıt ${r.response === 'VAAV' ? 'V-A-A-V' : 'V-A-V'}` : ''}${r.dissociated ? ` · A-A (pacing sırasında) ${r.aaPaced} · A-A (taşikardi) ${r.aaTachy} ms` : ''}${VT_VA_TEXT.tr.vv(r)}`,
    vaLink: (v) => `VA(SVT) ${v.vaTachy} · VA(dönüş) ${v.vaReturn} · ΔVA ${v.deltaVa} ms`,
    verdict: {
      avnrt: 'Uzun dönüş aralığı AVNRT lehine olabilir; sol serbest duvar veya yavaş aksesuar yol dışlanmaz. cPPI düzeltmesi ilk dönüş AH ile taşikardi AH farkını çıkarır (110 ms çalışma eşiği).', avrt: 'Kısa dönüş ölçütleri veya cPPI−TCL <110 ms ortodromik AVRT lehine; tek manevra kesin tanı değildir.',
      at: 'V-A-A-V yanıtı: atriyal taşikardi ile uyumlu.', indeterminate: 'Ölçütler çelişkili: tek başına karar verdirmez.',
      notEntrained: 'Atriyum pacing siklusunu izlemedi, taşikardi siklusunda sabit de kalmadı (örneğin aralıklı retrograd yakalama): ne entrainment ne dissosiyasyon okunur; yanıt yorumlanamaz.',
      dissociated: 'Ventrikül dissosiye: uyarılar ventrikülü yakaladı ama atriyum kendi siklusunda sürdü (pacing sırasında A-A = TCL, PCL değil) ve taşikardi değişmeden devam etti. Ventrikül devrenin parçası değil, AVRT dışlanır; AVNRT (pacing dalga cepheleri AV düğümün altında çarpışır) veya AT kalır (el kitabı 6.4D). Entrainment olmadığı için PPI ve SA-VA okunmaz.',
      terminated: 'Taşikardi pacing ile sonlandı: yanıt yorumlanamaz.', notCaptured: 'Uyarılar yakalamadı.',
      inCircuit: 'PPI−TCL ≤ 30 ms: pacing yeri devrenin içinde.', outside: 'PPI−TCL > 30 ms: pacing yeri devrenin dışında (taşikardi reentran ise; entrain edilmeyen fokal AT\'de PPI devreye uzaklığı göstermez).',
      vaLinked: 'ΔVA < 10 ms (VA bağlı): AVNRT veya ORT lehine (AT\'de ilk dönüş VA pacing yerine göre değişir).',
      vaUnlinked: 'ΔVA ≥ 10 ms (VA bağımsız): atriyal taşikardi lehine (retrograd VA sabit bir iletim yoluna bağlı değil).', ...VT_VA_TEXT.tr.verdict
    },
    protocols: 'Protokoller', protocolStart: 'Protokolü başlat', protocolStop: 'Protokolü durdur',
    protocolKinds: { avbcl: 'İnkremental atriyal pacing (560 ms\'den 10\'ar ms 300\'e: AV WCL, blok düzeyi AH/HV)', vabcl: 'İnkremental ventriküler pacing (RV, 560 ms\'den 10\'ar ms 300\'e: VA WCL)', erp: 'Programlı atriyal ekstrastimulus (ERP)', snrt: SN_TEXT.tr.kindSnrt, sact: SN_TEXT.tr.kindSact, vt: VT_PROTO.tr.kind },
    rowAvbcl: INC.tr.avRow, rowVabcl: INC.tr.vaRow, sumVabcl: (x) => vaSum('tr', x),
    rowErp: (r) => `S2 ${r.s2}: ${!r.capture ? 'atriyal yakalama yok' : r.ah == null ? 'AV nodal blok' : `AH ${r.ah}`}${r.echo ? `, echo${r.echoSequence ? ` (${ECHO_SEQUENCE.tr[r.echoSequence]})` : ''}` : ''}${r.sustained ? ', taşikardi' : ''}`,
    rowSnrt: SN_TEXT.tr.rowSnrt, rowSact: SN_TEXT.tr.rowSact, rowVt: VT_PROTO.tr.row, sumVt: (x) => sumVt('tr', x),
    sumAvbcl: (x) => [
      avSum('tr', x),
      x.jump ? `AH sıçraması ${x.jump} ms'de (10 ms kısalmada ≥ 50 ms).` : '',
      !x.prOverPp ? `PR hiçbir adımda PP'yi aşmadı (en uzun AH ${x.maxAh} ms).`
        : x.jump ? `PR, PP'yi ${x.prOverPp} ms'de aştı (AH ${x.prAh} ms): uyarı yavaş yoldan iniyor; dual AV düğüm fizyolojisini destekler.`
          : `PR, PP'yi ${x.prOverPp} ms'de aştı (AH ${x.prAh} ms) ama AH sıçraması yok: hızlı yolun dekremental uzaması da olabilir; tek başına dual yol kanıtı değil.`
    ].filter(Boolean).join(' '),
    sumErp: (x) => withNote(`AERP ${x.aerp ?? '< 200'} ms · AV nodal ERP ${x.avnErp != null ? `S2 ${x.avnErpS2} / A1A2 (His) ${x.avnErp}` : 'ölçülmedi'} ms${x.jump ? ` · AH sıçraması S2 ${x.jump}` : ''}${x.echo ? ` · echo S2 ${x.echo}${x.echoSequence ? ` (${ECHO_SEQUENCE.tr[x.echoSequence]})` : ''}` : ''}${x.induced ? ` · taşikardi S2 ${x.induced} (protokol durdu)` : ''}`, refractoryNote('tr', x)),
    sumSnrt: (x) => `${SN_TEXT.tr.sumSnrt(x)} ${NORMS.tr.caveat}`, sumSact: (x) => `${SN_TEXT.tr.sumSact(x)} ${NORMS.tr.caveat}`,
    protocolRunning: 'Protokol sürüyor; oynatma hızını artırabilirsiniz.', vt12: VT12.tr, guide: GUIDE_TEXT.tr, out: STIM_OUT_TEXT.tr,
    delivered: (txt) => `Verildi: ${txt}`, rampTag: (step) => `, rampa −${step} ms/aralık`, vtPace: VT_PACE.tr, shocked: 'Senkronize DC şok verildi.', stopped: 'Uyarı durduruldu.', stoppedRhythm: (bpm) => `Uyarı durdu ama ritim sürüyor (~${bpm}/dk): pacing ile başlayan taşikardi kendi kendine devam eder. Sonlandırmak için hızlı pacing (burst, ATP) ya da kardiyoversiyon uygulayın.`,
    circuitBtn: 'Halka (LAO)', circuitHint: 'Sağ atriyumu LAO açısından, triküspit halkaya karşıdan gösterir: flutter devresi ve DII aynı renklerle.',
    circuit: {
      title: 'Sağ atriyum, LAO: triküspit halka',
      note: 'Şematik LAO görünümü. Dalga cephesinin zamanı His ve HRA elektrogramlarından okunur; F dalgasının her parçası cephenin o an bulunduğu bölümün rengindedir. CS sol atriyumu kaydeder.',
      aria: 'Sağ atriyumun LAO şeması: triküspit halka çevresinde dalga cephesi',
      traceAria: 'DII derivasyonu: F dalgası, flutter devresinin bölümlerine göre renkli',
      traceLabel: 'DII · F dalgası renkli',
      segments: { septum: 'Septum: aşağıdan yukarı (CS ağzından His\'e)', roof: 'Üst ön duvar: SVC\'nin önünden geçiş', lateral: 'Lateral duvar: yukarıdan aşağı', cti: 'CTI: yavaş iletim (istmus)' },
      segmentsCw: { septum: 'Septum: yukarıdan aşağı (His\'ten CS ağzına)', roof: 'Üst ön duvar: SVC\'nin önünden geçiş', lateral: 'Lateral duvar: aşağıdan yukarı', cti: 'CTI: septumdan laterale, yavaş iletim' },
      blockCheck: (x) => `Blok kontrolü, ${x.siteName}: ${x.site === 'cti' ? 'CS ağzı' : 'ABL d (lateral)'} ${x.interval} ms${x.hraFirst ? ', HRA önce' : ''} → ${x.block ? 'istmus bloklu (bu yönde); öbür yönü de deneyin.' : 'istmus iletiyor.'}`,
      front: (seg) => `Dalga cephesi: ${seg}`,
      noReentry: (origin) => (origin ? `Makro-reentri yok · son atriyal aktivasyon: ${origin}` : 'Makro-reentri yok'),
      offRing: 'Sol atriyal (perimitral) flutter: devre bu halkada değil, sağ atriyum pasif aktive olur. His A\'sı HRA\'dan sonra geliyorsa tipik saat yönü tersi flutter değildir (el kitabı Trase 3.5).',
      cristaBlock: 'Krista boyunca fonksiyonel blok (yalnız flutterda)',
      cristaBlockTitle: 'Krista terminalis boyunca fonksiyonel blok hattı: yükselen ve inen cepheler burada çarpışır (el kitabı 3.3A); sinüste ve pacingde yoktur.',
      origins: { circuit: 'flutter devresi', sinus: 'sinüs düğümü', hra: 'HRA pacing', cti: 'CTI pacing (ABL d)', cs: 'CS (pacing ya da sol atriyum)', septal: 'septum (retrograd)', left: 'sol atriyum', af: 'AF (düzensiz dalgacıklar)', other: 'başka bir odak' },
      replay: 'Son 2 döngüyü yavaş oynat', replayStop: 'Durdur',
      demo: 'Tipik → ters tipik (şema)', demoStop: 'Şemayı durdur',
      demoFront: (dir, seg) => `${dir === 'cw' ? 'Saat yönünde (ters tipik): DII\'de pozitif F dalgası' : 'Saat yönünün tersine (tipik): DII\'de negatif testere dişi'} · ${seg}`,
      entraining: (site, pcl) => `Entrainment, ${site}${pcl ? `, PCL ${pcl} ms` : ''}: ortodromik cephe (renkli) devreyi sürer, antidromik cephe (beyaz) önündeki dalgayla çarpışır.`,
      entrainResult: (x) => `${x.siteName}: PPI ${x.ppi} ms, PPI−TCL ${x.ppiTcl} ms → ${x.verdict === 'inCircuit' ? 'devre içi' : 'devre dışı'}${{
        concealed: '; gizli füzyon: F dalgası ve iç aktivasyon sırası flutter ile aynı (korunan istmus).',
        manifest: x.verdict === 'outside'
          ? '; manifest füzyon: dalga devreye CS ağzından girer, pacing yeri çevresindeki atriyumu ise her vuruda paced dalga aktive eder.'
          : '; manifest füzyon: pacing sırasında yüzey dalgası değişir (antidromik cephe devreden taşar).'
      }[x.fusion] ?? '.'}${x.fusionShare ? ` Füzyon payı %${Math.round(x.fusionShare * 100)} (PCL ${x.pcl} ms); sabit PCL'de sabit, PCL kısaldıkça artar.` : ''}${x.lastBeat?.flutterSequence ? ' Son entrain edilen vurunun döngüsü flutter dizisinde: füzyonsuz.' : ''}${ENTRAIN_CRIT.tr(x.criteria)}`,
      resetBtn: 'Reset eğrisi',
      resetTitle: (site) => `Tek ekstrastimulus, ${site}: dönüş siklusu ve kuplaj`,
      resetAxes: { x: 'kuplaj (ms)', y: 'dönüş (ms)' },
      resetZones: { refractory: 'refrakter', reset: 'reset', late: 'geç' },
      resetSummary: (x) => (x.from == null ? `${x.siteName}: hiçbir kuplajda reset yok; dalga devreye her seferinde geç ulaşır (giriş noktası uzak).` : `${x.siteName}: ${x.from}–${x.to} ms kuplajda reset; dönüş siklusu her kuplajda ${x.returnCycle} ms (düz eğri: tam eksitabl aralık).`),
      resetNote: 'Reentri için iki koşul gerekir: uyarılamayan bir merkezi engel (anatomik, sürekli bombardımanın refrakter tuttuğu fonksiyonel bir bölge ya da tipik flutterda olduğu gibi ikisi birden: triküspit kapak, venae cavae ve krista boyunca fonksiyonel blok) ve dalgayı önündeki dalganın refrakter kuyruğuna yetişmeyecek kadar yavaşlatan bir yavaş iletim bölgesi. Doğru zamanlanmış erken bir uyarı devreye girer ve ikiye bölünür: antidromik kolu dolaşan cepheyle çarpışıp söner, ortodromik kolu devreyi erken dolaşır; devre ilerletilmiş, yani resetlenmiştir. Çok erken uyarı refrakter dokuya düşer; uzak bir yerden geç gelen uyarı devrenin dışında çarpışır. TCL\'den biraz hızlı sürekli bir dizi her vuruda devreyi resetler: entrainment (el kitabı 3.4). Devre refrakter süresi 160 ms öğretim değeridir.',
      labels: { ta: 'TA', svc: 'SVC', ivc: 'IVC', kt: 'KT', es: 'ÖS', cs: 'CS', his: 'His', hra: 'HRA', abl: 'ABL', lesion: 'Hat', septal: 'Septal', lateral: 'Lateral', lao: 'LAO' }
    },
  },
  en: {
    caseLabel: 'Substrate', hidden: '? Hidden case', surprise: 'Hidden case', diagnose: 'Diagnose', hints: 'Hints',
    question: 'What is the substrate / mechanism of this recording?', correct: 'Correct.', wrong: (name) => `Incorrect. The answer: ${name}.`,
    run: 'Freeze', resume: 'Run', speed: 'Sweep', review: 'Review', calipers: 'Calipers', waves: 'Wave names', ladder: 'Ladder diagram', links: 'Ladder on channels', linksTitle: 'Joins the HRA, His, CS and RV signals of each activation; the conduction lines show once the hidden case is answered.', ladderLocked: 'Shown once the hidden case is answered (it names the mechanism).', ladderLabel: 'Ladder diagram: atrial, AV nodal and ventricular activation and the conduction routes',
    stim: 'Stimulator', site: 'Pacing site', s1: 'S1 (ms)', n: 'S1 count', pace: 'Pace (S1 + extras)', burst: 'Burst (S1 only)', ramp: 'Ramp (each interval shorter by the decrement)',
    pacePause: 'Pace and freeze', stop: 'Stop pacing', shock: 'Cardiovert',
    sites: SITES.en,
    step: 'Decrement (ms)', limit: 'Lower limit (ms)', rest: 'Rest (s)', hr: 'Rate', perMin: 'min',
    drugTitle: 'Drugs and coach', drugs: { iso: 'Isoproterenol', atropine: 'Atropine' }, bolus: 'Adenosine bolus', bolusTitle: 'Transient AV nodal block (after about 1 s, for 6 s); the accessory pathway is not affected', coachEmpty: 'Run a decremental protocol or give a drug; the finding and the next step appear here.',
    caliperRead: (c) => (c.a == null ? 'Calipers: click the strip for the first line.' : c.b == null ? 'Calipers: click for the second line.'
      : `Calipers: ${Math.abs(c.b - c.a)} ms${c.b !== c.a ? ` · ${Math.round(60000 / Math.abs(c.b - c.a))} bpm` : ''} (click again to measure anew)`),
    coach: {
      entrainCriteria: (n) => ENTRAIN_COACH.en(n),
      syncS1: (n) => `The first drive did not capture: S1 ${n.s1} ms is too close to the sinus cycle (${n.sinusCl} ms). Pace at least 40 ms below the sinus cycle.`,
      induced: (n) => `${n.label} ${n.coupling} ms induced a tachycardia. Read the VA interval and the CS sequence; separate the mechanisms with a His-refractory PVC and V overdrive.${deltaText('en', n.delta, n.label)}${onsetText('en', n.onset, n.label)}`,
      inducedOnDrug: (n) => `On the drug, ${n.label} ${n.coupling} ms induced a tachycardia: a substrate not inducible at baseline came out. After ablation, test inducibility on the drug too.${deltaText('en', n.delta, n.label)}${onsetText('en', n.onset, n.label)}`,
      vaSequence: (n) => seqCoach('en', n),
      echoOnly: (n) => `An echo at ${n.label} ${n.coupling} ms but no sustained tachycardia: the retrograde fast pathway is refractory on the second turn. ${n.drug ? `Repeat the decrement on ${{ iso: 'isoproterenol', atropine: 'atropine' }[n.drug]} (S1 below the sinus cycle, e.g. 500).` : 'Both drugs given: add S3 or try S1 400.'}`,
      jumpOnly: (n) => `AH jump at ${n.label} ${n.coupling} ms: dual AV nodal physiology. No echo: a weak retrograde fast pathway. ${n.drug ? `Repeat on ${{ iso: 'isoproterenol', atropine: 'atropine' }[n.drug]} (S1 below the sinus cycle).` : 'Add S3 or try S1 400.'}`,
      noDual: () => 'No jump and no echo: this protocol shows no dual AV nodal physiology. Try another S1 (e.g. 400) or S3; if clinical suspicion remains, isoproterenol.',
      gap: (n) => `Gap: conduction lost as ${n.label} shortened came back at a shorter coupling. ${gapSentences('en', n.gaps)}. Not paradoxical: of two structures in series, delay in the proximal one, which has the shorter ERP, delivers a longer coupling to the distal one; gap is by far the commonest cause of apparently paradoxical conduction.`,
      // Handbook 8.3C: slow pathway ablation endpoints.
      postAblationSmooth: (n) => `No AH jump after slow pathway ablation${n.block != null ? `; AV nodal block at ${n.label} ${n.block} ms` : ''}. This is the usual outcome: the discontinuity in the AV nodal curve is abolished and the fast pathway ERP shortens somewhat, so block occurs at a shorter A1A2 than the coupling at which the jump occurred before ablation (Handbook 8.3C). With dual physiology, echoes and AVNRT shown before and none of them now, the result is ideal.`,
      postAblationResidual: (n) => `After slow pathway ablation a residual AH jump at ${n.label} ${n.coupling} ms, but no echo and no AVNRT: dual AV nodal physiology persists. This is common: AVNRT and echoes are often rendered non-inducible while dual physiology persists (Handbook 8.3C). ${n.onIso ? 'Non-inducible on isoproterenol as well: it may be appropriate to stop and observe the patient. A repeat procedure in the few with a clinical recurrence is preferable to exposing everyone to a more aggressive ablation that most do not need.' : 'Repeat on isoproterenol: if it stays non-inducible on the drug, the result is acceptable and no more aggressive ablation is needed.'}`,
      noVa: (n) => `No retrograde A with RV pacing (VA block): AVNRT and orthodromic AVRT become less likely, not excluded.${n.drug ? ` Test again on ${{ iso: 'isoproterenol', atropine: 'atropine' }[n.drug]} (S1 below the sinus cycle, e.g. 500).` : ''}`,
      vaNodal: (n) => `Concentric retrograde A with the His earliest: over the AV node. The VA lengthens smoothly as S2 shortens (decremental nodal conduction); a VA that stays flat down to block suggests an accessory pathway.${n.vaBlock != null ? ` VA block at S2 ${n.vaBlock} ms.` : ''} Brisk nodal conduction can hide a pathway: give an adenosine bolus during RV pacing (Handbook 5.2C).`,
      vaEccentric: () => 'Eccentric retrograde A, distal CS earliest: favours a left lateral accessory pathway. Confirm with a His-refractory PVC.',
      vaSeptalAp: () => 'Earliest retrograde A at the CS ostium: a posteroseptal accessory pathway or the slow pathway. Separate them with a His-refractory PVC.',
      vaJumpHps: (n) => `Retrograde VA jump at ${n.label} ${n.coupling} ms, but it is the VH that grew: the retrograde His moved out of the V and the HA did not lengthen. His-Purkinje delay (retrograde right bundle block; the impulse crosses the septum and climbs the left bundle), not dual retrograde AV nodal pathways. In the handbook authors' experience this is the commoner cause of a VA jump (Handbook 4.3B).`,
      vaJumpDual: (n) => `Retrograde VA jump at ${n.label} ${n.coupling} ms in the HA (VH unchanged): the retrograde fast pathway blocked and the impulse reached the atrium over the slow pathway.${n.earliest === 'cs-910' ? ' The earliest A is now at CS 9-10, before the His catheter: the slow-pathway exit.' : ''}${n.echo != null ? ` At ${n.label} ${n.echo} ms a V' ('atypical' echo): the fast pathway had recovered when the atrium was reached and the impulse came back down it.` : ''} Dual retrograde AV nodal pathways (Handbook 4.3A).`,
      drugOn: (n) => `${{ iso: 'Isoproterenol', atropine: 'Atropine' }[n.drug]} started, sinus cycle ${n.sinusCl} ms. ${n.drug === 'iso' ? 'Atrial, AV nodal (antegrade and retrograde), His-Purkinje, ventricular and accessory pathway refractoriness shortened.' : 'Vagal tone removed: easier sinus node and AV nodal conduction.'} Pace again with S1 below the sinus cycle.`,
      drugOff: (n) => `${{ iso: 'Isoproterenol', atropine: 'Atropine' }[n.drug]} stopped, sinus cycle ${n.sinusCl} ms.`,
      bolusGiven: () => 'Adenosine bolus: after about 1 s the AV node slows, blocks for 6 s, then recovers (simulation timing). The accessory pathway is not affected. Watch the delta wave and the H in sinus rhythm, the retrograde sequence with RV pacing, the last visible event in a tachycardia.',
      bolusEnded: (n) => (n.last === 'A'
        ? `Adenosine ended the tachycardia (TCL ${n.tcl} ms); the last visible event is an A: block in the AV node. The usual ending of AV node-dependent tachycardias (AVNRT, AVRT). An A as the last event makes AT unlikely; if consistent, AT is virtually ruled out (Handbook 6.2).`
        : `Adenosine ended the tachycardia (TCL ${n.tcl} ms); the last visible event is a V. The usual ending of AT with 1:1 conduction (the last beat conducts); less commonly AVRT with block in the pathway or AVNRT with block in the retrograde nodal limb also end with a V. A V last does not separate them on its own (Handbook 6.2C-D).`),
      bolusGoesOn: (n) => `The tachycardia (TCL ${n.tcl} ms) went on through AV nodal block (${n.aBlock} A, ${n.vBlock} V in the block): the AV node is not a necessary part of it. Favours AT or flutter (flutter shows its F waves); AVNRT and AVRT depend on the AV node (Handbook 6.2).`,
      bolusRetro: (n) => (n.during == null
        ? `VA block on adenosine: retrograde conduction was over the AV node (before: ${RETRO_ROUTE.en[n.before] ?? 'VA block'}).`
        : n.before === n.during
          ? `Adenosine did not change the retrograde sequence (${RETRO_ROUTE.en[n.during]}): conduction independent of the AV node, over an accessory pathway.`
          : `With RV pacing the retrograde A was first ${RETRO_ROUTE.en[n.before] ?? 'absent'}; with the AV node blocked, ${RETRO_ROUTE.en[n.during]}. The accessory pathway hidden by nodal conduction is unmasked (Handbook 5.2C). The old sequence returns as the block wears off.`),
      bolusPre: (n) => `Adenosine slowed the AV node and left the accessory pathway alone: pre-excitation rose from ${Math.round((n.preBefore ?? 0) * 100)}% to ${Math.round((n.preDuring ?? 0) * 100)}% (larger delta, wider QRS). ${hDeltaText('en', n.hdBefore)}; in the block ${n.hdDuring == null ? 'no H was seen (inside or after the V)' : hDeltaText('en', n.hdDuring)}. It reverts as the drug wears off (Handbook 5.1B).`,
      bolusAvBlock: (n) => `Transient AV block${n.pause != null ? `: longest RR ${n.pause} ms` : ''}; the sinus P waves go on. No sign of an accessory pathway: neither more pre-excitation nor a tachycardia.`
    },
    gain: 'Gain', gainAll: 'All channels', gainDown: 'Lower gain', gainUp: 'Raise gain', gainHint: 'Click a channel name to adjust its gain.',
    pageFirst: 'Oldest page', pagePrev: 'Previous page', pageNext: 'Next page', pageLast: 'Current page',
    pageAt: (s) => (s ? `${s.toFixed(1)} s back` : 'now'),
    amp: (ch, v) => (v >= 5 ? `${ch} peak-to-peak ≥ 5 mV (saturated)` : `${ch} peak-to-peak ${v.toFixed(2)} mV`),
    progStart: 'Auto decrement', progStop: 'Stop decrement', contStart: 'Continuous pacing', contStop: 'Stop continuous pacing',
    needExtra: 'Auto decrement needs an S2 (S2 > 0).',
    progRunning: 'Programmed stimulation running: the last extrastimulus shortens one step per drive; it stops at loss of capture, a tachycardia or the lower limit.',
    contOn: (site, cl) => `Continuous pacing: ${site}, ${cl} ms (${Math.round(60000 / cl)}/min). A new S1 applies from the next stimulus; it runs until stopped.`,
    progRow: (r) => `${r.label} ${r.coupling}: ${!r.capture ? (r.sustained ? 'no capture (tachycardia running)' : 'no capture (refractory)')
      : r.ventricular ? ventRow('en', r)
        : r.ah == null ? (r.delta ? 'A-H not measurable (H inside the pre-excited QRS)' : 'AV nodal block') : `A-H ${r.ah}${r.jump ? ' (jump)' : ''}`}${latencyRow('en', r)}${gapRow('en', r)}${r.delta ? ', delta (over the pathway)' : r.deltaLost ? ', delta lost (antegrade block in the pathway)' : ''}${r.echo ? (r.ventricular ? `, ${VENT_ROW.en.echo}` : ', echo') : ''}${r.rvr ? `, repetitive ventricular response ×${r.rvr} (not VT induction)` : ''}${r.pvt ? `, non-sustained polymorphic run ×${r.pvt} (not VT induction)` : ''}${r.sustained ? ', tachycardia started' : ''}`,
    progSum: (x) => withNote([
      x.erp != null || x.reason === 'limit' ? `${x.ventricular ? 'VERP' : 'AERP'} ${x.erp ?? 'not reached'}` : '',
      x.ventricular ? ventSum('en', x) : x.nodeErp != null || x.reason === 'limit' ? (x.nodeErp != null ? `AV nodal ERP: S2 ${x.nodeErp} / A1A2 (His) ${x.nodeErpA1A2 ?? '?'}` : 'AV nodal ERP not reached') : '',
      !x.ventricular && x.jump ? `jump ${x.label} ${x.jump}` : '', !x.ventricular && x.echo ? `echo ${x.label} ${x.echo}` : '', x.induced ? `tachycardia ${x.label} ${x.induced}` : ''
    ].filter(Boolean).join(' · ') + `. ${{ induced: 'Stopped: a tachycardia started.', erp: 'Refractory period reached.', limit: 'Lower limit reached.', stopped: 'Stopped.' }[x.reason] || ''}${latencyNote('en', x)}${gapNote('en', x)}`, refractoryNote('en', x)),
    ablation: 'Ablation', target: 'Catheter tip', rfOn: 'Start RF', rfOff: 'Stop RF',
    rfRunning: (name) => `RF on: ${name}. A lesion needs about 4 s of continuous RF.`,
    targets: {
      'slow-pathway': 'Slow pathway (anterior to the CS ostium)', 'compact-node': 'Compact AV node', 'left-lateral': 'Left lateral mitral annulus',
      posteroseptal: 'Posteroseptal (around the CS ostium)', cti: 'Cavotricuspid isthmus', 'la-focus': 'Left atrial focus (left superior PV)', 'vt-isthmus': 'VT isthmus (LV scar border)'
    },
    effects: {
      sp: 'Lesion: slow pathway ablated. Repeat the same A1A2 decrement: the jump should be gone and block should come at a shorter S2 than before (the fast pathway ERP shortens, Handbook 8.3C).', 'sp-modified': 'Lesion: slow pathway modified. A residual jump may persist; look for echoes and AVNRT, on isoproterenol if needed (Handbook 8.3C). A second lesion here removes the remaining slow pathway.', 'av-block': 'Lesion: complete AV block at the node. A narrow junctional escape from the His (about 40/min, HV as in sinus), dissociated from the atria; the block above it also stops retrograde conduction. The escape is unreliable: keep backup RV pacing ready.', ap: 'Lesion: accessory pathway ablated.',
      cti: 'Lesion: CTI block.', focus: 'Lesion: focus ablated.', isthmus: 'Lesion: VT isthmus ablated.', none: 'Lesion: no target tissue here; no effect.'
    },
    intervals: 'Last beat', none: 'n/a', frozen: 'Frozen: scroll back with the slider; measure with Calipers.',
    hint: 'A train starts 300 ms from now. An extrastimulus of 0 is off. Auto decrement shortens the last extrastimulus each drive; each drive starts in step with the last spontaneous beat.',
    rate: 'Playback',
    maneuvers: 'Maneuvers', hisPvc: 'His-refractory PVC', vOverdrive: 'V overdrive (TCL − 30)', aOverdrive: 'Atrial overdrive (TCL − 20)',
    needTachy: 'Induce a tachycardia first: no TCL to measure.', maneuverRunning: 'Maneuver running; result after a few beats.',
    pvc: {
      advanced: (d) => `His-refractory PVC: atrium ${-d} ms early. The atrium advanced with the His refractory: an accessory pathway conducts retrogradely (excludes AVNRT).`,
      delayed: (d) => `His-refractory PVC: atrium ${d} ms late. Consistent with a decremental accessory pathway (PJRT type).`,
      unchanged: () => 'His-refractory PVC: atrial timing unchanged. No evidence of an accessory pathway (consistent with AVNRT or AT; does not exclude a pathway by itself).',
      'terminated-no-a': () => 'His-refractory PVC: the tachycardia ended without reaching the atrium. The accessory pathway is part of the circuit (AVRT).',
      unstable: (_d, r) => `His-refractory PVC uninterpretable: the TCL wobbles ${r.wobble} ms beat to beat before the PVC (≥ 10 ms). An A change cannot be attributed to the PVC; repeat on a stable TCL.`
    },
    overdrive: (r) => `TCL ${r.tcl} · pacing ${r.pacedCl} · PPI ${r.ppi ?? 'n/a'} · PPI−TCL ${r.ppiTcl ?? 'n/a'}${r.cppiTcl != null ? ` · AH(SVT) ${r.ahTachy} · AH(return) ${r.ahReturn} · cPPI−TCL ${r.cppiTcl} ms` : ''}${r.saVa != null ? ` · SA−VA ${r.saVa}` : ''}${r.deltaHa != null ? ` · ΔHA ${r.deltaHa > 0 ? `+${r.deltaHa}` : r.deltaHa} ms` : ''}${r.response ? ` · response ${r.response === 'VAAV' ? 'V-A-A-V' : 'V-A-V'}` : ''}${r.dissociated ? ` · A-A (during pacing) ${r.aaPaced} · A-A (tachycardia) ${r.aaTachy} ms` : ''}${VT_VA_TEXT.en.vv(r)}`,
    vaLink: (v) => `VA(SVT) ${v.vaTachy} · VA(return) ${v.vaReturn} · ΔVA ${v.deltaVa} ms`,
    verdict: {
      avnrt: 'A long return interval can favor AVNRT; left free-wall or slow accessory pathways are not excluded. cPPI subtracts first-return AH minus tachycardia AH (110 ms study threshold).', avrt: 'Short return criteria or cPPI−TCL <110 ms favor orthodromic AVRT; one maneuver is not diagnostic.',
      at: 'V-A-A-V response: consistent with atrial tachycardia.', indeterminate: 'Criteria disagree: no decision on their own.',
      notEntrained: 'The atrium neither followed the pacing cycle nor stayed at the tachycardia cycle (for example intermittent retrograde capture): neither entrainment nor dissociation can be read; response not interpretable.',
      dissociated: 'Ventricle dissociated: the stimuli captured the ventricle but the atrium kept its own cycle (during pacing A-A = TCL, not PCL) and the tachycardia carried on unchanged. The ventricle is not part of the circuit, so AVRT is excluded; AVNRT (the paced wavefronts collide below the AV node) or AT remain (Handbook 6.4D). With no entrainment, PPI and SA-VA are not read.',
      terminated: 'Pacing ended the tachycardia: response not interpretable.', notCaptured: 'The stimuli did not capture.',
      inCircuit: 'PPI−TCL ≤ 30 ms: the pacing site is in the circuit.', outside: 'PPI−TCL > 30 ms: the pacing site is outside the circuit (if the tachycardia is reentrant; in a focal AT that does not entrain the PPI does not show a distance to a circuit).',
      vaLinked: 'ΔVA < 10 ms (VA linked): favors AVNRT or ORT (in AT the first return VA varies with the pacing site).',
      vaUnlinked: 'ΔVA ≥ 10 ms (VA unlinked): favors atrial tachycardia (the return VA is not fixed to a retrograde pathway).', ...VT_VA_TEXT.en.verdict
    },
    protocols: 'Protocols', protocolStart: 'Start protocol', protocolStop: 'Stop protocol',
    protocolKinds: { avbcl: 'Incremental atrial pacing (from 560 ms in 10 ms steps to 300: AV WCL, block level AH/HV)', vabcl: 'Incremental ventricular pacing (RV, from 560 ms in 10 ms steps to 300: VA WCL)', erp: 'Programmed atrial extrastimuli (ERP)', snrt: SN_TEXT.en.kindSnrt, sact: SN_TEXT.en.kindSact, vt: VT_PROTO.en.kind },
    rowAvbcl: INC.en.avRow, rowVabcl: INC.en.vaRow, sumVabcl: (x) => vaSum('en', x),
    rowErp: (r) => `S2 ${r.s2}: ${!r.capture ? 'no atrial capture' : r.ah == null ? 'AV nodal block' : `AH ${r.ah}`}${r.echo ? `, echo${r.echoSequence ? ` (${ECHO_SEQUENCE.en[r.echoSequence]})` : ''}` : ''}${r.sustained ? ', tachycardia' : ''}`,
    rowSnrt: SN_TEXT.en.rowSnrt, rowSact: SN_TEXT.en.rowSact, rowVt: VT_PROTO.en.row, sumVt: (x) => sumVt('en', x),
    sumAvbcl: (x) => [
      avSum('en', x),
      x.jump ? `AH jump at ${x.jump} ms (≥ 50 ms for a 10 ms shorter cycle).` : '',
      !x.prOverPp ? `The PR never exceeded the PP (longest AH ${x.maxAh} ms).`
        : x.jump ? `The PR exceeded the PP at ${x.prOverPp} ms (AH ${x.prAh} ms): conduction goes down the slow pathway; supports dual AV nodal physiology.`
          : `The PR exceeded the PP at ${x.prOverPp} ms (AH ${x.prAh} ms) without an AH jump: decremental fast-pathway delay is also possible; not proof of dual pathways on its own.`
    ].filter(Boolean).join(' '),
    sumErp: (x) => withNote(`AERP ${x.aerp ?? '< 200'} ms · AV nodal ERP ${x.avnErp != null ? `S2 ${x.avnErpS2} / A1A2 (His) ${x.avnErp}` : 'not reached'} ms${x.jump ? ` · AH jump at S2 ${x.jump}` : ''}${x.echo ? ` · echo at S2 ${x.echo}${x.echoSequence ? ` (${ECHO_SEQUENCE.en[x.echoSequence]})` : ''}` : ''}${x.induced ? ` · tachycardia at S2 ${x.induced} (protocol stopped)` : ''}`, refractoryNote('en', x)),
    sumSnrt: (x) => `${SN_TEXT.en.sumSnrt(x)} ${NORMS.en.caveat}`, sumSact: (x) => `${SN_TEXT.en.sumSact(x)} ${NORMS.en.caveat}`,
    protocolRunning: 'Protocol running; you can raise the playback speed.', vt12: VT12.en, guide: GUIDE_TEXT.en, out: STIM_OUT_TEXT.en,
    delivered: (txt) => `Delivered: ${txt}`, rampTag: (step) => `, ramp −${step} ms per interval`, vtPace: VT_PACE.en, shocked: 'Synchronized DC shock delivered.', stopped: 'Pacing stopped.', stoppedRhythm: (bpm) => `Pacing stopped but the rhythm continues (~${bpm}/min): a tachycardia started by pacing runs on by itself. Terminate it with rapid pacing (burst, ATP) or cardioversion.`,
    circuitBtn: 'Ring (LAO)', circuitHint: 'Shows the right atrium in LAO, en face on the tricuspid annulus: the flutter circuit and lead II in the same colours.',
    circuit: {
      title: 'Right atrium, LAO: tricuspid annulus',
      note: 'Schematic LAO view. The front is timed from the His and HRA electrograms; each part of the F wave takes the colour of the limb the front is in at that moment. The CS records the left atrium.',
      aria: 'LAO diagram of the right atrium: the wavefront around the tricuspid annulus',
      traceAria: 'Lead II: the F wave coloured by the limbs of the flutter circuit',
      traceLabel: 'II · F wave coloured',
      segments: { septum: 'Septum: caudocranial (CS ostium to His)', roof: 'Anterior roof: across in front of the SVC', lateral: 'Lateral wall: craniocaudal', cti: 'CTI: slow conduction (isthmus)' },
      segmentsCw: { septum: 'Septum: craniocaudal (His to CS ostium)', roof: 'Anterior roof: across in front of the SVC', lateral: 'Lateral wall: caudocranial', cti: 'CTI: septal to lateral, slow conduction' },
      blockCheck: (x) => `Block check, ${x.siteName}: ${x.site === 'cti' ? 'CS ostium' : 'ABL d (lateral)'} ${x.interval} ms${x.hraFirst ? ', high RA first' : ''} → ${x.block ? 'isthmus blocked (this direction); pace the other side too.' : 'the isthmus conducts.'}`,
      front: (seg) => `Wavefront: ${seg}`,
      noReentry: (origin) => (origin ? `No macro-reentry · latest atrial activation: ${origin}` : 'No macro-reentry'),
      offRing: 'Left atrial (perimitral) flutter: the circuit is not on this ring, the right atrium is activated passively. When the His A follows the high RA it is not typical counterclockwise flutter (Handbook Tracing 3.5).',
      cristaBlock: 'Functional block along the crista (flutter only)',
      cristaBlockTitle: 'Line of functional block along the crista terminalis: the ascending and descending fronts collide here (Handbook 3.3A); absent in sinus rhythm and during pacing.',
      origins: { circuit: 'the flutter circuit', sinus: 'sinus node', hra: 'HRA pacing', cti: 'CTI pacing (ABL d)', cs: 'CS (pacing or left atrium)', septal: 'septum (retrograde)', left: 'left atrium', af: 'AF (disorganized wavelets)', other: 'another focus' },
      replay: 'Replay the last 2 cycles slowly', replayStop: 'Stop',
      demo: 'Typical → reverse typical (schematic)', demoStop: 'Stop the schematic',
      demoFront: (dir, seg) => `${dir === 'cw' ? 'Clockwise (reverse typical): positive F waves in II' : 'Counterclockwise (typical): negative sawtooth in II'} · ${seg}`,
      entraining: (site, pcl) => `Entrainment, ${site}${pcl ? `, PCL ${pcl} ms` : ''}: the orthodromic front (coloured) drives the circuit, the antidromic one (white) collides with the wave ahead of it.`,
      entrainResult: (x) => `${x.siteName}: PPI ${x.ppi} ms, PPI−TCL ${x.ppiTcl} ms → ${x.verdict === 'inCircuit' ? 'in the circuit' : 'outside the circuit'}${{
        concealed: '; concealed fusion: the F wave and the intracardiac sequence equal the flutter (protected isthmus).',
        manifest: x.verdict === 'outside'
          ? '; manifest fusion: the wave joins the circuit at the CS ostium, while the paced wave activates the atrium around the site on every beat.'
          : '; manifest fusion: the surface wave changes during pacing (the antidromic front leaves the circuit).'
      }[x.fusion] ?? '.'}${x.fusionShare ? ` Fused share ${Math.round(x.fusionShare * 100)} % (PCL ${x.pcl} ms); constant at a constant PCL, larger as the PCL shortens.` : ''}${x.lastBeat?.flutterSequence ? ' The last entrained beat\'s cycle has the flutter sequence: not fused.' : ''}${ENTRAIN_CRIT.en(x.criteria)}`,
      resetBtn: 'Reset curve',
      resetTitle: (site) => `Single extrastimulus, ${site}: return cycle vs coupling`,
      resetAxes: { x: 'coupling (ms)', y: 'return (ms)' },
      resetZones: { refractory: 'refractory', reset: 'reset', late: 'late' },
      resetSummary: (x) => (x.from == null ? `${x.siteName}: no reset at any coupling; the impulse always reaches the circuit too late (distant entry).` : `${x.siteName}: reset at couplings ${x.from}–${x.to} ms; the return cycle is ${x.returnCycle} ms at every coupling (flat curve: a fully excitable gap).`),
      resetNote: 'Reentry needs two things: an inexcitable central obstacle (anatomical, a zone kept refractory by constant bombardment from the circuit, or both, as in typical flutter: the tricuspid valve, the venae cavae and functional block along the crista) and a zone of slow conduction that keeps the impulse from catching up with the refractory tail of the wave ahead. A correctly timed premature impulse enters the circuit and divides: its antidromic limb collides with the circulating front and is extinguished, its orthodromic limb runs the circuit early, so the circuit is advanced, or reset. Too early, the impulse meets refractory tissue; arriving late from a distant site, it collides outside the circuit. A continuous train slightly faster than the TCL resets the circuit on every beat: entrainment (Handbook 3.4). The 160 ms circuit refractory period is a teaching value.',
      labels: { ta: 'TA', svc: 'SVC', ivc: 'IVC', kt: 'CT', es: 'ER', cs: 'CS', his: 'His', hra: 'HRA', abl: 'ABL', lesion: 'Line', septal: 'Septal', lateral: 'Lateral', lao: 'LAO' }
    },
  }
};

// Coach decision card shared by the three focal AT cases (Handbook 3.2A-B, pp. 57-58): the same left atrial
// sequence, the mechanism read from the response to pacing and isoproterenol.
const AT_CARD = {
  tr: 'Karar kartı (el kitabı 3.2A-B). Mikro-reentri: ekstrastimulusla tutarlı başlar ve sonlanır ya da entrain edilir (sabit PPI). Tetiklenmiş aktivite: hızlı pacing ile başlar, entrainment gibi reentri kanıtı yoktur; ikinci burst hızlandırabilir (Trase 3.2). Anormal otomatisite: pacing ile ne başlar ne sonlanır, çoğu kez izoproterenol gerekir; overdrive yalnız baskılar. Kardiyoversiyon ilk ikisini sonlandırır, otomatik odak yeniden ateşler (model kuralı). Adenozin üçünde de AV blok yapar ve AT sürer: el kitabı mekanizmayı adenozin yanıtıyla ayırmaz.',
  en: 'Decision card (Handbook 3.2A-B). Micro-reentry: consistently initiated and terminated by extrastimuli, or entrainable (fixed PPI). Triggered activity: inducible by rapid pacing with no evidence of reentry such as entrainment; a second burst may accelerate it (Tracing 3.2). Abnormal automaticity: cannot be induced or terminated by pacing, often needs isoproterenol; overdrive only suppresses it. Cardioversion ends the first two, an automatic focus fires again (a model rule). Adenosine causes AV block in all three and the AT goes on: the handbook does not separate the mechanisms by the adenosine response.'
};

/** Substrate names (also the quiz choices) and hints, per case id. */
export const LIVE_CASE_TEXT = {
  normal: {
    tr: { name: 'Normal iletim', hints: ['AH 55–125, HV 35–55 ms; PP = RR, 1:1 AV iletim.', 'Atriyal ekstrastimulusta AH sıçraması yok; hiçbir protokol taşikardi başlatmaz.', 'RV pacingde retrograd A konsantrik: AV düğüm üzerinden. İnkremental ventriküler pacing: HA hızla uzar, VA WCL ~330 ms (blok düğümde); tek ekstrastimulusla ölçülen retrograd ERP\'den (S1 600\'de ~300 ms) uzun, çünkü retrograd refrakterlik hızlı sürüşte uzar (el kitabı 2.4A, öğretim değeri). İnkremental atriyal pacingde 300 ms\'ye kadar 1:1.', 'VT indüksiyon protokolü 6 aşamayı bitirir, sürekli VT yoktur. Üç sıkı kuplajlı ekstrastimulus sürmeyen polimorfik bir koşu başlatabilir: VT değil, özgül olmayan bir bulgu (el kitabı 7.2B).'] },
    en: { name: 'Normal conduction', hints: ['AH 55–125, HV 35–55 ms; PP = RR, 1:1 AV conduction.', 'No AH jump with atrial extrastimuli; no protocol induces a tachycardia.', 'With RV pacing the retrograde A is concentric: over the AV node. Incremental ventricular pacing: the HA lengthens with rate and the VA WCL is ~330 ms (block in the node); longer than the retrograde ERP measured with single extrastimuli (~300 ms at S1 600) because retrograde refractoriness lengthens at a fast drive (Handbook 2.4A, teaching value). Incremental atrial pacing conducts 1:1 down to 300 ms.', 'The VT induction protocol completes all 6 stages without a sustained VT. Three closely coupled extrastimuli can set off a non-sustained polymorphic run: not VT but a nonspecific finding (Handbook 7.2B).'] }
  },
  'avnrt-typical': {
    tr: { name: 'Tipik AVNRT (yavaş-hızlı)', hints: ['HRA S1 600 + S2, 10\'ar ms kısaltın: hızlı yol ERP\'sinde (S2 ~370 ms) AH en az 50 ms sıçrar.', 'İnkremental pacing protokolünde (560 ms\'den 10\'ar ms): ~370 ms\'de AH sıçrar, ~350 ms\'den itibaren PR > PP (uyarı yavaş yoldan iner).', 'Sıçramadan sonra tipik AVNRT: VA ≤ 70 ms (burada ~40); A ve V neredeyse eşzamanlı.', 'Retrograd aktivasyon konsantrik: His\'te A en erken, CS proksimalden distale.', 'Ablasyon: yavaş yol (CS ağzının önü); RF sırasında kavşak atımları beklenen bir işarettir.', 'Kompakt düğüm / His bölgesinde RF tam AV bloğa yol açar.', 'Manevralar: His-refrakter PVC etkisiz; V overdrive sonrası V-A-V, PPI−TCL > 115, SA−VA > 85 ms.', 'Adenozin bolusu taşikardiyi AV düğümde blokla sonlandırır: son görünen olay A (el kitabı 6.2A).'] },
    en: { name: 'Typical AVNRT (slow-fast)', hints: ['HRA S1 600 + S2, shorten by 10 ms: at the fast-pathway ERP (S2 ~370 ms) the AH jumps by at least 50 ms.', 'With the incremental pacing protocol (from 560 ms in 10 ms steps): the AH jumps at ~370 ms and from ~350 ms the PR exceeds the PP (conduction down the slow pathway).', 'After the jump, typical AVNRT: VA ≤ 70 ms (here ~40); A and V almost simultaneous.', 'Concentric retrograde activation: earliest A at the His, CS proximal to distal.', 'Ablation: slow pathway (anterior to the CS ostium); junctional beats during RF are an expected sign.', 'RF at the compact node / His causes complete AV block.', 'Maneuvers: His-refractory PVC has no effect; after V overdrive V-A-V, PPI−TCL > 115, SA−VA > 85 ms.', 'An adenosine bolus ends the tachycardia by block in the AV node: the last visible event is an A (Handbook 6.2A).'] }
  },
  'avnrt-jump': {
    tr: { name: 'İkili AV nodal fizyoloji (indüklenmeyen)', hints: ['HRA S1 600 + S2, 10\'ar ms kısaltın: ~370 ms\'de AH en az 50 ms sıçrar (ikili AV nodal fizyoloji).', 'Bazalde echo ve taşikardi yok: retrograd hızlı yol zayıf (uzun retrograd ERP).', 'İzoproterenol altında (S1 500) sıçramadan sonra echo atımları görülür; taşikardi için ikinci ilaç ve daha kısa S1 gerekir.', 'Yalnız sıçrama ablasyon endikasyonu değildir; belgelenmiş klinik taşikardi ile birlikte değerlendirilir.'] },
    en: { name: 'Dual AV nodal physiology (non-inducible)', hints: ['HRA S1 600 + S2 shortened by 10 ms: at ~370 ms the AH jumps by at least 50 ms (dual AV nodal physiology).', 'No echo and no tachycardia at baseline: a weak retrograde fast pathway (long retrograde ERP).', 'On isoproterenol (S1 500) echo beats follow the jump; a tachycardia needs the second drug and a shorter S1.', 'A jump alone is no indication for ablation; weigh it with a documented clinical tachycardia.'] }
  },
  'avnrt-echo': {
    tr: { name: 'AVNRT: yalnız echo (ilaçla indüklenen)', hints: ['Bazalde S2 ~370 ms\'de sıçrama ve tek echo atımı; taşikardi sürmez.', 'Echo, yavaş yoldan inip hızlı yoldan dönen tek döngüdür; ikinci dönüşte retrograd hızlı yol hâlâ refrakterdir.', 'İzoproterenol (S1 500) ya da atropin ile S2 dekrementi tipik AVNRT başlatır.', 'Ablasyon: yavaş yol (CS ağzı önü); sonrasında ilaç altında da indüklenmemeli.', 'Bu olguda ilk yavaş yol lezyonundan sonra ikili fizyoloji sürer: artık sıçrama var, echo ve AVNRT izoproterenol altında da yok. El kitabına göre bu kabul edilebilir; işlem bitirilip izlenebilir (8.3C). İkinci lezyon sıçramayı da kaldırır.'] },
    en: { name: 'AVNRT: echo only (inducible on a drug)', hints: ['At baseline a jump and a single echo beat at S2 ~370 ms; no sustained tachycardia.', 'An echo is one turn down the slow and up the fast pathway; on the second turn the retrograde fast pathway is still refractory.', 'On isoproterenol (S1 500) or atropine the S2 decrement induces typical AVNRT.', 'Ablation: slow pathway (anterior to the CS ostium); afterwards it should not be inducible on the drug either.', 'In this case dual physiology persists after the first slow pathway lesion: a residual jump, but no echo and no AVNRT, even on isoproterenol. The handbook regards this as acceptable; the procedure may stop and the patient be observed (8.3C). A second lesion removes the jump too.'] }
  },
  'avnrt-atypical': {
    tr: { name: 'Atipik AVNRT (hızlı-yavaş)', hints: ['RV pacing ile başlar: retrograd iletim yavaş yoldan, VA uzun (~270 ms).', 'Uzun RP taşikardi; en erken A CS ağzında ama dizilim konsantrik.', 'PJRT\'den ayırım: His-refrakter PVC atriyumu değiştirmez; V overdrive sonrası V-A-V, PPI−TCL > 115 ve SA−VA > 85 ms (VA pacing siklusundan uzun olsa da yalancı V-A-A-V\'ye dikkat).', 'Ablasyon hedefi tipik AVNRT\'deki gibi yavaş yol bölgesidir.', 'His kanalında AH kısa, HA uzun: hızlı yoldan iniş, yavaş yoldan dönüş (el kitabı 4.5C). Sınıflama yalnız VA ile değil, AH ve HA ile yapılır.'] },
    en: { name: 'Atypical AVNRT (fast-slow)', hints: ['Induced by RV pacing: retrograde conduction over the slow pathway, long VA (~270 ms).', 'Long RP tachycardia; earliest A at the CS ostium but the sequence is concentric.', 'Versus PJRT: a His-refractory PVC leaves the atrium unchanged; after V overdrive V-A-V, PPI−TCL > 115 and SA−VA > 85 ms (beware of a pseudo-V-A-A-V when the VA exceeds the pacing cycle).', 'The ablation target is the slow-pathway region, as in typical AVNRT.', 'On the His channel the AH is short and the HA long: down the fast pathway, back up the slow one (Handbook 4.5C). Classify by the AH and HA, not by the VA alone.'] }
  },
  'avnrt-slow-slow': {
    tr: { name: 'Atipik AVNRT (yavaş-yavaş)', hints: ['HRA S1 600 + S2, 10\'ar ms kısaltın: hızlı yol ERP\'sinde (S2 ~370 ms) AH sıçrar ve taşikardi başlar.', 'Taşikardide His kanalında AH (~220 ms) ve HA (~130 ms) ikisi de uzun: iki kol da yavaş iletir (el kitabı 4.5D). Hızlı-yavaş formda AH kısa, yavaş-hızlı formda HA çok kısadır.', 'VA arada (~85 ms): yalnız VA ile sınıflamak yanıltır; AH ve HA\'yı ölçün.', 'En erken A CS ağzında, dizilim konsantrik. El kitabı bu formun çıkış yerini ve iki yavaş kolun anatomisini belirsiz bırakır; buradaki değerler öğretim değeridir.', 'Ablasyon: yavaş yol bölgesi; sonrasında indüklenmemeli.'] },
    en: { name: 'Atypical AVNRT (slow-slow)', hints: ['HRA S1 600 + S2 shortened by 10 ms: at the fast-pathway ERP (S2 ~370 ms) the AH jumps and the tachycardia starts.', 'In tachycardia both the AH (~220 ms) and the HA (~130 ms) on the His channel are long: both limbs conduct slowly (Handbook 4.5D). The fast-slow form has a short AH, the slow-fast forms a very short HA.', 'The VA is intermediate (~85 ms): classifying by VA alone misleads; measure the AH and HA.', 'Earliest A at the CS ostium, concentric sequence. The handbook leaves this form\'s exit site and the anatomy of its two slow limbs unclear; the values here are teaching values.', 'Ablation: the slow-pathway region; afterwards it should not be inducible.'] }
  },
  'ort-left': {
    tr: { name: 'ORT, concealed sol lateral aksesuar yol', hints: ['Sinüste preeksitasyon yok (concealed yol); VA yalnız taşikardide görünür.', 'RV S2 ~250 ya da atriyal S2 ~260 ile ORT başlar.', 'Retrograd aktivasyon eksantrik: CS distal en erken, sonra proksimal ve His.', 'VA ≥ 70 ms (burada ~130): tipik AVNRT\'den uzun.', 'Ablasyon: sol lateral mitral anulus, en erken retrograd A.', 'Manevralar: His-refrakter PVC atriyumu öne çeker; V overdrive sonrası V-A-V yanıtı, cPPI−TCL < 110 ms (sol serbest duvar yolunda RV apeksten PPI−TCL > 115 ms çıkabilir; septal yollarda PPI−TCL ≤ 115, SA−VA ≤ 85 ms).', 'Adenozin bolusu ORT\'yi AV düğümde blokla sonlandırır: son olay A, sonra sinüs (el kitabı 6.2B).'] },
    en: { name: 'ORT, concealed left lateral accessory pathway', hints: ['No pre-excitation in sinus rhythm (concealed pathway); a VA appears only in tachycardia.', 'RV S2 ~250 or atrial S2 ~260 induces ORT.', 'Eccentric retrograde activation: distal CS first, then proximal and the His.', 'VA ≥ 70 ms (here ~130): longer than in typical AVNRT.', 'Ablation: left lateral mitral annulus, at the earliest retrograde A.', 'Maneuvers: a His-refractory PVC advances the atrium; after V overdrive V-A-V response, cPPI−TCL < 110 ms (with a left free-wall pathway RV apical PPI−TCL is often > 115 ms; septal pathways show PPI−TCL ≤ 115, SA−VA ≤ 85 ms).', 'An adenosine bolus ends ORT by block in the AV node: the last event is an A, then sinus rhythm (Handbook 6.2B).'] }
  },
  'ort-left-nodal': {
    tr: { name: 'Concealed sol lateral yol, hızlı retrograd AV düğüm', hints: ['Sinüste preeksitasyon yok. RV S1 600\'de retrograd A konsantrik, His en erken (VA ~145 ms): atriyuma önce AV düğüm ulaşır, yol gizli kalır.', 'RV apeksten sol lateral anulusa dalga geç varır; hızlı nodal iletim yolun eksantrik aktivasyonunu örter (el kitabı 5.2C).', 'RV S2 ~380 ms\'de nodal gecikme yola zaman tanır: o vuruda A eksantrikleşir, CS distal en erken (el kitabı Trase 5.2a).', 'RV pacing sürerken adenozin bolusu: AV düğüm bloke olur, yol etkilenmez; dizilim saf eksantrik olur (CS distal en erken), blok geçince konsantriğe döner.', 'Atriyal S2 ~260 ms ORT başlatır: His kanalında VA ~150 ms, eksantrik.', 'Ablasyon: sol lateral mitral anulus, ORT ya da adenozin altında en erken retrograd A.'] },
    en: { name: 'Concealed left lateral pathway, brisk retrograde AV node', hints: ['No pre-excitation in sinus rhythm. With RV S1 600 the retrograde A is concentric, His earliest (VA ~145 ms): the AV node reaches the atria first and the pathway stays hidden.', 'From the RV apex the wave reaches the left lateral annulus late; brisk nodal conduction masks the eccentric pathway activation (Handbook 5.2C).', 'At RV S2 ~380 ms nodal delay gives the pathway time: on that beat the A turns eccentric, distal CS earliest (Handbook Tracing 5.2a).', 'Adenosine bolus during RV pacing: the AV node blocks, the pathway does not; the sequence becomes purely eccentric (distal CS earliest) and turns concentric again as the block wears off.', 'An atrial S2 ~260 ms induces ORT: VA ~150 ms on the His channel, eccentric.', 'Ablation: left lateral mitral annulus, at the earliest retrograde A in ORT or on adenosine.'] }
  },
  'ort-left-shift': {
    tr: { name: 'Concealed sol lateral yol, retrograd dizilim değişimi', hints: ['Sinüste preeksitasyon yok (concealed yol). RV S1 600\'de retrograd A konsantrik, His en erken (VA ~160 ms): uyarının septumu geçip sol tarafa ulaşması yaklaşık 50 ms sürer, AV düğüm atriyuma önce ulaşır (el kitabı 5.2A).', 'RV S1 600 + S2 400, 10\'ar ms kısaltın (otomatik dekrement). S2 380\'de nodal dekrement yola zaman tanır: A eksantrikleşir, CS 1-2 en erken (el kitabı 5.2B, Trase 5.2a).', 'S2 300\'de uyarı yolun retrograd refrakter periyoduna (~310 ms, VERP\'nin üstünde) düşer: refrakterliği daha kısa olan AV düğüm iletir, dizilim yeniden konsantrik ama VA belirgin uzun (~230 ms; el kitabı 5.2C, Trase 5.2c). S2 260\'ta VA blok (H var, A yok).', 'Dekrement satırları her S2 için retrograd dizilimi yazar; eğitmen konsantrik → eksantrik → geç konsantrik değişimini özetler. Satırlardaki VA His kateterindeki A\'ya ölçülür; eksantrik vurularda en erken A (CS 1-2) ondan önce gelir.', 'Atriyal S2 ~300 ms ORT başlatır: TCL ~350 ms, eksantrik, belirgin AH uzamasıyla.', 'Ablasyon: sol lateral mitral anulus, ORT\'de en erken retrograd A.'] },
    en: { name: 'Concealed left lateral pathway, shifting retrograde sequence', hints: ['No pre-excitation in sinus rhythm (concealed pathway). With RV S1 600 the retrograde A is concentric, His earliest (VA ~160 ms): the impulse needs about 50 ms to cross the septum to the left side, so the AV node reaches the atria first (Handbook 5.2A).', 'RV S1 600 + S2 400, shortened by 10 ms (auto decrement). At S2 380 nodal decrement gives the pathway time: the A turns eccentric, CS 1-2 earliest (Handbook 5.2B, Tracing 5.2a).', 'At S2 300 the impulse falls inside the pathway\'s retrograde refractory period (~310 ms, above the VERP): the AV node, with its shorter refractory period, conducts, and the sequence is concentric again but with a clearly longer VA (~230 ms; Handbook 5.2C, Tracing 5.2c). VA block at S2 260 (an H but no A).', 'The decrement rows name the retrograde sequence of every S2; the coach sums up the concentric → eccentric → late concentric change. Row VAs are measured to the A on the His catheter; on eccentric beats the earliest A (CS 1-2) comes before it.', 'An atrial S2 ~300 ms induces ORT: TCL ~350 ms, eccentric, with obvious AH prolongation.', 'Ablation: left lateral mitral annulus, at the earliest retrograde A in ORT.'] }
  },
  pjrt: {
    tr: { name: 'PJRT (dekremental posteroseptal yol)', hints: ['Yavaş ve dekremental ileten posteroseptal aksesuar yol: VA uzun (~210 ms), uzun RP.', 'En erken A CS ağzında; atriyal veya ventriküler S2 ile kolayca başlar.', 'Klinikte sıklıkla sürekli (incessant) seyreder; taşikardiye bağlı kardiyomiyopati yapabilir.', 'Ablasyon: posteroseptal bölge (CS ağzı çevresi).'] },
    en: { name: 'PJRT (decremental posteroseptal pathway)', hints: ['A slowly and decrementally conducting posteroseptal pathway: long VA (~210 ms), long RP.', 'Earliest A at the CS ostium; atrial or ventricular S2 induces it easily.', 'Clinically often incessant; it can cause tachycardia-induced cardiomyopathy.', 'Ablation: posteroseptal region (around the CS ostium).'] }
  },
  'ort-manifest-ps': {
    tr: { name: 'Manifest posteroseptal yol: delta kaybıyla ORT başlangıcı', hints: ['Sinüste delta dalgası (manifest preeksitasyon); His delta başlangıcından ~25 ms sonra, QRS\'in içinde: AV düğüme yakın septal yol. DI pozitif, V1 küçük negatif.', 'HRA S1 600 + S2 400, 10\'ar ms kısaltın (otomatik dekrement): S2 300\'e kadar S2 vurusu da preeksitedir (delta var).', 'S2 290\'da delta kaybolur ve aynı vuruda ORT başlar: yolun antegrad refrakter periyodu (~300 ms) AV düğümünkünden (~250 ms) uzundur. Uyarı yolda bloke olur, AV düğümden uzun AH ile iner (dar QRS), yolun ventrikül ucunu uyarılabilir bulur ve retrograd döner (el kitabı 5.4, Trase 5.4: S1 600 / S2 290).', 'Taşikardide QRS dar, delta yok (ortodromik: AV düğümden iniş, yoldan dönüş). Retrograd A en erken CS 9-10\'da (CS ağzı), His\'ten önce: eksantrik aktivasyon. VA ~100 ms, siklus ~300 ms.', 'S2 AV nodal ERP\'nin (~250 ms) altına inince düğüm de bloke olur: iletim yok, taşikardi başlamaz. Başlatma penceresi iki refrakter periyodun arasıdır.', 'Mekanizma AVNRT başlangıcına benzer: devrenin bir kolunda antegrad blok, uyarının dönüp o kolu retrograd aktive etmesi (el kitabı 5.4).', 'Adenozin bolusu ORT\'yi AV düğümde blokla sonlandırır. Ablasyon: posteroseptal bölge (CS ağzı çevresi); sonrasında delta kaybolur, taşikardi başlamaz. Değerler öğretim değeridir; el kitabı yalnız S1 600 / S2 290 verir.'] },
    en: { name: 'Manifest posteroseptal pathway: ORT starting with loss of the delta', hints: ['A delta wave in sinus rhythm (manifest pre-excitation); the His comes ~25 ms after the delta onset, inside the QRS: a septal pathway close to the AV node. Positive in lead I, small negative in V1.', 'HRA S1 600 + S2 400, shortened by 10 ms (auto decrement): down to S2 300 the S2 beat is pre-excited too (delta present).', 'At S2 290 the delta is lost and ORT starts on the same beat: the pathway\'s antegrade refractory period (~300 ms) is longer than the AV node\'s (~250 ms). The impulse blocks in the pathway, goes down the node with a long AH (narrow QRS), finds the ventricular end of the pathway excitable and returns retrogradely (Handbook 5.4, Tracing 5.4: S1 600 / S2 290).', 'In tachycardia the QRS is narrow without a delta (orthodromic: down the AV node, up the pathway). The retrograde A is earliest at CS 9-10 (CS ostium), before the His: eccentric activation. VA ~100 ms, cycle ~300 ms.', 'Once the S2 falls below the AV nodal ERP (~250 ms) the node blocks too: no conduction, no tachycardia. The initiation window lies between the two refractory periods.', 'The mechanism is analogous to AVNRT initiation: antegrade block in one limb of the circuit lets the impulse turn around and activate that limb retrogradely (Handbook 5.4).', 'An adenosine bolus ends ORT by block in the AV node. Ablation: the posteroseptal region (around the CS ostium); afterwards the delta is gone and the tachycardia is not inducible. Teaching values; the handbook gives only S1 600 / S2 290.'] }
  },
  'wpw-left': {
    tr: { name: 'WPW, manifest sol lateral yol (preeksite AF)', hints: ['Sinüste kısa HV (~14 ms) ve delta dalgası: manifest preeksitasyon.', 'Hızlı atriyal pacing (≤ 250 ms) AF başlatır: düzensiz, geniş QRS\'li preeksite AF.', 'En kısa preeksite RR ≤ 250 ms yüksek risk göstergesidir.', 'AV nodal blokörler kontrendike; kardiyoversiyon ya da aksesuar yol ablasyonu.', 'Yol ablasyonundan sonra AF dar QRS ile sürer; kardiyoversiyon sinüse döndürür.', 'Sinüste adenozin bolusu AV düğümü bloke eder, yolu etkilemez: preeksitasyon maksimal olur, QRS genişler ve H kaybolur; etki geçince eski hâline döner (el kitabı 5.1B).'] },
    en: { name: 'WPW, manifest left lateral pathway (pre-excited AF)', hints: ['Short HV (~14 ms) and a delta wave in sinus rhythm: manifest pre-excitation.', 'Rapid atrial pacing (≤ 250 ms) starts AF: irregular, wide pre-excited AF.', 'A shortest pre-excited RR ≤ 250 ms marks high risk.', 'AV nodal blockers are contraindicated; cardioversion or pathway ablation.', 'After pathway ablation AF continues with narrow QRS; cardioversion restores sinus rhythm.', 'In sinus rhythm an adenosine bolus blocks the AV node and spares the pathway: pre-excitation becomes maximal, the QRS widens and the H disappears; it reverts as the drug wears off (Handbook 5.1B).'] }
  },
  'at-focal': {
    tr: { name: 'Fokal AT: tetiklenmiş aktivite (sol atriyum)', hints: ['HRA burst ≤ 330 ms (4 yakalama) odağı başlatır: AT siklusu ~380 ms. Tek bir atriyal ekstrastimulus (S1 600 + S2) başlatmaz.', 'Eksantrik atriyal aktivasyon: CS distal erken, HRA geç (sol atriyal odak).', 'AV düğüm devrede değil: VA değişken. V overdrive atriyumu yakaladıktan sonra durdurulunca V-A-A-V yanıtı.', 'Entrainment yok: atriyal overdrive sonrası ilk dönüş pacing siklusunu izler (pacing siklusu 20 ms kısalınca PPI de yaklaşık 20 ms kısalır), mikro-reentrideki gibi sabit bir PPI yoktur. Tek ekstrastimulus AT\'yi sonlandırmaz, yalnız sıfırlar.', 'AT sürerken ikinci bir burst (≤ 330 ms, 4 yakalama) taşikardiyi hızlandırır: siklus ~260 ms, aktivasyon dizisi aynı, AV blok (bu modelde 2:1). Trase 3.2\'de distal CS burst\'ü 560 ms\'lik sol atriyal taşikardiyi Wenckebach AV blokla 380 ms\'ye hızlandırır; dizi ve P dalgası değişmez: büyük olasılıkla aynı taşikardi, tetiklenmiş aktiviteyi düşündürür. Hızlı pacing ile başlayıp entrainment gibi reentri kanıtı göstermeyen AT tetiklenmiş aktiviteyi düşündürür (el kitabı 3.2B).', 'Kardiyoversiyon sonlandırır; kalıcı çözüm odak ablasyonudur (sol üst PV bölgesi).', 'Bu modelde adenozin bolusu AT\'yi durdurmaz: taşikardi AV nodal blokla sürer (A sayısı V\'den fazla), blok çözülürken 2:1 sonra 1:1 iletim. Adenozine duyarlı fokal AT\'ler sonlanabilir; o zaman son olay genellikle iletilen V\'dir (el kitabı 6.2D).', AT_CARD.tr] },
    en: { name: 'Focal AT: triggered activity (left atrium)', hints: ['An HRA burst ≤ 330 ms (4 captures) starts the focus: AT cycle ~380 ms. A single atrial extrastimulus (S1 600 + S2) does not.', 'Eccentric atrial activation: distal CS early, HRA late (left atrial focus).', 'The AV node is not in the circuit: variable VA. V overdrive, stopped once the atrium is entrained, gives a V-A-A-V response.', 'No entrainment: the first return after atrial overdrive follows the paced cycle (a pacing cycle 20 ms shorter shortens the PPI by about 20 ms); there is no fixed PPI as in micro-reentry. A single extrastimulus resets the AT but does not end it.', 'A second burst during the AT (≤ 330 ms, 4 captures) accelerates it: cycle ~260 ms, the same activation sequence, AV block (2:1 in this model). In Tracing 3.2 a distal CS burst speeds a 560 ms left atrial tachycardia up to 380 ms with Wenckebach AV block; sequence and P wave are unaltered: probably the same tachycardia, suggesting triggered activity. An AT inducible by rapid pacing without other evidence of reentry such as entrainment suggests triggered activity (Handbook 3.2B).', 'Cardioversion ends it; the lasting cure is focus ablation (left superior PV region).', 'In this model an adenosine bolus does not stop the AT: it goes on through AV nodal block (more A than V), with 2:1 and then 1:1 conduction as the block wears off. Adenosine-sensitive focal ATs can stop; the last event is then usually a conducted V (Handbook 6.2D).', AT_CARD.en] }
  },
  'at-microreentry': {
    tr: { name: 'Fokal AT: mikro-reentri (sol atriyum)', hints: ['HRA S1 600 + S2, 10\'ar ms kısaltın: S2 ≤ 300 ms her seferinde AT başlatır (siklus ~350 ms); başlatan vuruda belirgin AH uzaması yoktur.', 'Aynı sol atriyal odak dizisi: CS distal erken, HRA geç. Mekanizmayı dizi değil pacing yanıtı ayırır.', 'Entrainment: atriyal overdrive (TCL − 20) sırasında atriyum pacing siklusunu izler, pacing bitince AT aynı siklusla sürer. PPI pacing siklusundan bağımsızdır ve devreye uzaklığı yansıtır: distal CS\'ten PPI−TCL ~10 ms, HRA\'dan ~60 ms.', 'Sonlandırma: AT sırasında son atriyal aktivasyona ≤ 280 ms kuplajlı tek bir ekstrastimulus devreyi bloke eder, sinüs döner (örneğin S1 330 × 8 + S2 260). Ekstrastimulusla tutarlı başlayıp sonlanması ya da entrain edilmesi mikro-reentriyi düşündürür (el kitabı 3.2A).', 'Kardiyoversiyon da sonlandırır; ablasyon hedefi aynı odak bölgesidir. Siklus, kuplaj ve PPI değerleri öğretim değeridir.', 'Adenozin bolusu AV blok yapar, AT sürer (A sayısı V\'den fazla; el kitabı 6.4A).', AT_CARD.tr] },
    en: { name: 'Focal AT: micro-reentry (left atrium)', hints: ['HRA S1 600 + S2 shortened by 10 ms: every S2 ≤ 300 ms starts the AT (cycle ~350 ms), without obvious AH prolongation on the initiating beat.', 'The same left atrial focus sequence: distal CS early, HRA late. The pacing response, not the sequence, separates the mechanisms.', 'Entrainment: during atrial overdrive (TCL − 20) the atrium follows the pacing cycle and when pacing stops the AT goes on at its own cycle. The PPI does not depend on the pacing cycle and reflects the distance to the circuit: PPI−TCL ~10 ms from the distal CS, ~60 ms from the HRA.', 'Termination: during the AT a single extrastimulus coupled ≤ 280 ms to the last atrial activation blocks the circuit and sinus rhythm returns (for example S1 330 × 8 + S2 260). An AT consistently initiated and terminated by extrastimuli, or entrainable, suggests micro-reentry (Handbook 3.2A).', 'Cardioversion ends it too; the ablation target is the same focal region. The cycle, couplings and PPI values are teaching values.', 'An adenosine bolus causes AV block and the AT goes on (more A than V; Handbook 6.4A).', AT_CARD.en] }
  },
  'at-automatic': {
    tr: { name: 'Fokal AT: anormal otomatisite (sol atriyum)', hints: ['Bazalde sinüs ritmi. Burst ve ekstrastimuluslar AT başlatmaz.', 'İzoproterenol odağı ortaya çıkarır: AT siklusu ~375 ms, aynı sol atriyal dizi (CS distal erken, HRA geç); izoproterenol kesilince durur. Otomatik aritmiler EFÇ laboratuvarında çoğu kez ancak izoproterenol infüzyonuyla başlatılabilir; pacing ile ne başlayıp ne sonlanması anormal otomatisiteyi düşündürür (el kitabı 3.2B).', 'Pacing sonlandırmaz: tek ekstrastimulus yalnız sıfırlar. Atriyal overdrive (8 veya daha fazla yakalama) odağı baskılar: ilk dönüş geç gelir (PPI−TCL 400 ms dolayında), sonra siklus birkaç vuruda kısalarak ısınır (warm-up). Entrainment yoktur; uzun PPI devreye uzaklık değildir. Baskılama ve ısınma öğretim kuralıdır.', 'Kardiyoversiyondan sonra odak yeniden ateşler (el kitabı bu yanıtı ele almaz; model kuralı). Kalıcı çözüm odak ablasyonudur.', 'Adenozin bolusu AV blok yapar, AT sürer (A sayısı V\'den fazla; el kitabı 6.4A).', AT_CARD.tr] },
    en: { name: 'Focal AT: abnormal automaticity (left atrium)', hints: ['Sinus rhythm at baseline. Bursts and extrastimuli do not start an AT.', 'Isoproterenol brings the focus out: AT cycle ~375 ms, the same left atrial sequence (distal CS early, HRA late); it stops when isoproterenol is stopped. Automatic arrhythmias often need an isoproterenol infusion to be induced in the EP laboratory; an AT that cannot be induced or terminated by pacing suggests abnormal automaticity (Handbook 3.2B).', 'Pacing does not end it: a single extrastimulus only resets it. Atrial overdrive (8 or more captures) suppresses the focus: the first return comes late (PPI−TCL about 400 ms), then the cycle shortens over a few beats (warm-up). There is no entrainment; the long PPI is not a distance to a circuit. Suppression and warm-up are teaching rules.', 'After cardioversion the focus fires again (the handbook does not address this response; a model rule). The lasting cure is focus ablation.', 'An adenosine bolus causes AV block and the AT goes on (more A than V; Handbook 6.4A).', AT_CARD.en] }
  },
  'flutter-cti': {
    tr: { name: 'Tipik (CTI bağımlı) atriyal flutter', hints: ['Hızlı atriyal pacing (≤ 260 ms) tipik flutter başlatır: atriyal siklus 240 ms.', '2:1 AV iletim: ventrikül siklusu 480 ms; DII\'de negatif testere dişi F dalgaları.', 'Septum ve CS proksimalden distale önce, yüksek lateral RA His\'ten yaklaşık 75 ms sonra, en son yavaş CTI (saat yönünün tersi); Halka (LAO) görünümü devreyi DII ile birlikte gösterir.', 'CTI ablasyonu flutterı sonlandırır ve yeniden başlatılamaz kılar.', 'Atriyal overdrive (entrainment): CS proksimal ve lateral RA\'da PPI−TCL ≤ 30 ms (devre içi), CS distalde > 100 ms (devre dışı).'] },
    en: { name: 'Typical (CTI-dependent) atrial flutter', hints: ['Rapid atrial pacing (≤ 260 ms) induces typical flutter: atrial cycle 240 ms.', '2:1 AV conduction: ventricular cycle 480 ms; negative saw-tooth F waves in II.', 'Septum and CS proximal to distal first, the high lateral RA about 75 ms after the His, the slow CTI last (counterclockwise); the Ring (LAO) view shows the circuit with lead II.', 'CTI ablation ends the flutter and makes it non-inducible.', 'Atrial overdrive (entrainment): PPI−TCL ≤ 30 ms at the proximal CS and lateral RA (in the circuit), > 100 ms at the distal CS (outside).'] }
  },
  'flutter-cw': {
    tr: { name: 'Ters tipik (saat yönünde) CTI flutter', hints: ['Hızlı atriyal pacing (≤ 260 ms) başlatır: atriyal siklus 240 ms.', 'DII\'de geniş pozitif F dalgaları, V1\'de negatif.', 'His\'ten CS ağzına iner, istmusu septumdan laterale geçer, lateral duvardan yukarı çıkar (Halka görünümünde saat yönünde).', 'Devre aynı: CTI ablasyonu bu flutterı da sonlandırır.', 'CS proksimal, HRA ve CTI\'de PPI−TCL ≤ 30 ms, CS distalde > 100 ms.'] },
    en: { name: 'Reverse typical (clockwise) CTI flutter', hints: ['Rapid atrial pacing (≤ 260 ms) induces it: atrial cycle 240 ms.', 'Broad positive F waves in II, negative in V1.', 'Down the septum from the His to the CS ostium, across the isthmus septal to lateral, up the lateral wall (clockwise on the Ring view).', 'Same circuit: CTI ablation ends this flutter too.', 'PPI−TCL ≤ 30 ms at the proximal CS, HRA and CTI, > 100 ms at the distal CS.'] }
  },
  'flutter-atypical': {
    tr: { name: 'Gerçek atipik flutter (sol atriyal, perimitral)', hints: ['Hızlı atriyal pacing (≤ 240 ms) başlatır: atriyal siklus 220 ms, tipik flutterdan (240 ms) kısa. Gerçek atipik flutterların çoğunun siklusu 200 ms\'nin altındadır; el kitabının Trase 3.5\'teki 250 ms\'lik örneği amiodaronla yavaşlamıştır. Buradaki 220 ms, stimülatörün 200 ms alt sınırının üstünde kalsın diye seçilmiş öğretim değeridir.', 'DII\'de F dalgaları belirsiz ve küçüktür, testere dişi görünümü yoktur. Trase 3.5\'te ventrikül yanıtı değişkendir; bu model 2:1 iletir. Gerçek atipik flutter kararsız olabilir, AF\'ye ve AF\'den geçişler sıktır (bu model sabit tutar).', 'Aktivasyon CS distalden proksimale ilerler; HRA His\'ten yaklaşık 30 ms önce, en son istmus (ABL d) aktive olur. His A\'sı HRA\'dan sonra geliyorsa tipik saat yönü tersi flutter değildir: orada CS proksimal ve His önce, HRA sonra gelir (el kitabı Trase 3.5). Devrenin yolu yalnız bu diziden çıkarılamaz.', 'Atriyal overdrive (entrainment): CS distal ve proksimalde PPI−TCL ≤ 30 ms (mitral halka üzerindeki CS devrede), HRA\'da ~70 ms, CTI\'da ~100 ms: istmus devrenin dışındadır, flutter istmusa bağımlı değildir (el kitabı 3.5C-D).', 'CTI ablasyonu bu flutterı sonlandırmaz: istmusa bağımlı değildir. Bu modelde kardiyoversiyon sonlandırır. El kitabının örneği sağ atriyal pacing ile başlatılabilmiş, entrain edilebilmiş ve sonlandırılabilmiştir; bu model pacingle sonlandırmayı göstermez. Siklus, ERP ve PPI değerleri öğretim değeridir.'] },
    en: { name: 'True atypical flutter (left atrial, perimitral)', hints: ['Rapid atrial pacing (≤ 240 ms) induces it: atrial cycle 220 ms, shorter than typical flutter (240 ms). Most true atypical flutters have a cycle under 200 ms; the handbook\'s 250 ms example in Tracing 3.5 was slowed by amiodarone. The 220 ms here is a teaching value kept above the stimulator\'s 200 ms floor.', 'The F waves in II are ill defined and small, without a sawtooth pattern. In Tracing 3.5 the ventricular response is variable; this model conducts 2:1. True atypical flutter can be unstable, with frequent transitions to and from AF (this model keeps it steady).', 'Activation runs from the distal to the proximal CS; the high RA comes about 30 ms before the His and the isthmus (ABL d) last. When the His A follows the high RA it is not typical counterclockwise flutter, where the proximal CS and the His come first and the high RA later (Handbook Tracing 3.5). The path of the circuit cannot be told from this sequence alone.', 'Atrial overdrive (entrainment): PPI−TCL ≤ 30 ms at the distal and proximal CS (the CS on the mitral annulus is in the circuit), ~70 ms at the HRA and ~100 ms at the CTI: the isthmus is outside the circuit and the flutter is not isthmus dependent (Handbook 3.5C-D).', 'CTI ablation does not end this flutter: it is not isthmus dependent. In this model cardioversion ends it. The handbook\'s example could be induced, entrained and terminated by right atrial pacing; this model does not show termination by pacing. The cycle, ERP and PPI values are teaching values.'] }
  },
  'va-block': {
    tr: { name: 'Retrograd VA blok', hints: ['RV pacing ve RV ekstrastimulusta retrograd A yok: VA dissosiyasyon, sinüs P dalgaları kendi hızında sürer.', 'VA iletim yokluğu AVNRT ve ortodromik AVRT olasılığını azaltır, dışlamaz.', 'İzoproterenol altında RV S1 500 ile 1:1 konsantrik VA ortaya çıkar; retrograd hızlı yol ERP\'sine yakın çalıştığı için VA uzundur (~190 ms). Daha kısa S2\'de VA blok.', 'Atropin bu modelde retrograd iletimi açmaya yetmez.'] },
    en: { name: 'Retrograde VA block', hints: ['No retrograde A with RV pacing or RV extrastimuli: VA dissociation, the sinus P waves go on at their own rate.', 'Absent VA conduction makes AVNRT and orthodromic AVRT less likely, not impossible.', 'On isoproterenol, RV S1 500 brings out 1:1 concentric VA; the retrograde fast pathway runs close to its ERP, so the VA is long (~190 ms). VA block at a shorter S2.', 'In this model atropine alone does not open retrograde conduction.'] }
  },
  'avnrt-retro-dual': {
    tr: { name: 'İkili retrograd AV nodal yol (atipik eko)', hints: ['RV S1 600 + S2, 10\'ar ms kısaltın: S2 340\'a kadar retrograd A konsantrik, His en erken; VA düzgün uzar (retrograd hızlı yol).', 'S2 ~330\'da retrograd hızlı yol bloke olur: VA en az 50 ms sıçrar (burada ~70) ve en erken A CS 9-10\'a geçer, His kateterinden önce: yavaş yol çıkışı (el kitabı 4.3A, Trase 4.3a).', 'Sıçrama HA\'dadır: retrograd His V\'den ~70 ms sonra yerinde kalır (VH sabit). VH sıçrasaydı neden His-Purkinje gecikmesi olurdu.', 'Aynı vuruda V\' (atipik eko): atriyuma varıldığında hızlı yol toparlanmıştır, uyarı ondan aşağı iner. Burada tek atımda kalır: eko His\'inde yavaş yol hâlâ retrograd refrakterdir (öğretim değeri).', 'S2 ~290\'da iki yol da bloke: VA blok, H var ama A yok (blok düğümde). Bu substratta yavaş yol yalnız retrograd iletir; atriyal ekstrastimulusta AH sıçraması olmaz.'] },
    en: { name: 'Dual retrograde AV nodal pathways (atypical echo)', hints: ['RV S1 600 + S2 shortened by 10 ms: down to S2 340 the retrograde A is concentric with the His earliest; the VA lengthens smoothly (retrograde fast pathway).', 'At S2 ~330 the retrograde fast pathway blocks: the VA jumps by at least 50 ms (here ~70) and the earliest A moves to CS 9-10, before the His catheter: the slow-pathway exit (Handbook 4.3A, Tracing 4.3a).', 'The jump is in the HA: the retrograde His stays ~70 ms after the V (VH unchanged). A VH jump would point to His-Purkinje delay instead.', 'On the same beat a V\' (\'atypical\' echo): the fast pathway has recovered when the atrium is reached and the impulse comes back down it. Here it stops at one beat: at the echo\'s His the slow pathway is still retrogradely refractory (teaching value).', 'At S2 ~290 both pathways block: VA block, an H but no A (block in the node). In this substrate the slow pathway conducts retrogradely only; atrial extrastimuli give no AH jump.'] }
  },
  'retro-infrahis': {
    tr: { name: 'Retrograd VA sıçraması: infra-His gecikmesi', hints: ['RV S1 600 + S2, 10\'ar ms kısaltın: S2 340\'a kadar VA düzgün uzar. Retrograd His V\'den ~70 ms sonra (VH); HA nodal kısımdır.', 'S2 ~330\'da VA ~60 ms sıçrar ama sıçrama VH\'dedir (~70 → ~160 ms): sağ dal retrograd refrakter, uyarı septumu geçip sol daldan His\'e çıkar; retrograd His V\'nin içinden dışarı çıkar (el kitabı 4.3B, Trase 4.3b).', 'HA uzamaz, biraz kısalır: His geç geldiği için düğüm daha çok toparlanmıştır. Retrograd dizilim değişmez: His en erken, konsantrik.', 'El kitabı yazarlarının deneyiminde VA sıçraması ikili retrograd AV nodal yoldan çok infra-His gecikmesinden olur: her sıçramada VA\'yı retrograd His\'te VH ve HA\'ya bölün.', 'Ventriküler ekstrastimulusta retrograd gecikme çoğunlukla His-Purkinje\'dedir (VH), inkremental ventrikül pacingde çoğunlukla düğümdedir (HA) (el kitabı bölüm 2). Sağ dal ERP\'si (340 ms) ve septal sapma (90 ms) öğretim değeridir.'] },
    en: { name: 'Retrograde VA jump: infra-His delay', hints: ['RV S1 600 + S2 shortened by 10 ms: down to S2 340 the VA lengthens smoothly. The retrograde His is ~70 ms after the V (VH); the HA is the nodal part.', 'At S2 ~330 the VA jumps by ~60 ms, but the jump is in the VH (~70 → ~160 ms): the right bundle is retrogradely refractory, the impulse crosses the septum and climbs the left bundle; the retrograde His moves out of the V (Handbook 4.3B, Tracing 4.3b).', 'The HA does not lengthen; it shortens a little because the late His gives the node more time to recover. The retrograde sequence is unchanged: His earliest, concentric.', 'In the handbook authors\' experience a VA jump is more often infra-His delay than dual retrograde AV nodal pathways: split every jump into VH and HA at the retrograde His.', 'With ventricular extrastimuli retrograde delay is chiefly His-Purkinje (VH); with incremental ventricular pacing chiefly nodal (HA) (Handbook ch. 2). The right bundle ERP (340 ms) and the septal detour (90 ms) are teaching values.'] }
  },
  jet: {
    tr: { name: 'Kavşak ektopik taşikardisi (JET)', hints: ['Bazalde dar QRS taşikardi, H-H sabit 400 ms (~150/dk): her V\'den önce H, HV normal (~45 ms), H\'den önce atriyumdan gelen A yok. AV düğümdeki otomatik odak His-Purkinje sistemini yukarıdan uyarır (el kitabı 6.4E).', 'Atriyuma aralıklı iletir: her üçüncü vuruda konsantrik retrograd A (His en erken), arada sinüs P\'leri; V > A ve A-A düzensiz, H-H ise A\'dan bağımsız. Atriyum taşikardiden ayrışabiliyorsa tanı kural olarak ne AVNRT ne AVRT\'dir (6.4C).', 'HRA veya RV pacing atriyumu ya da ventrikülü yakalar ama odağı ne sıfırlar ne durdurur: pacing bitince H\'ler aynı ritimde sürer. Reentran taşikardiden farkı budur.', 'Katekolaminlerle artar: izoproterenol odağı hızlandırır (siklus ~340 ms); sinüs atriyumu alır, retrograd iletim daha seyrek olur.', 'Bu modelde adenozin bolusu taşikardiyi durdurmaz: AV nodal blok sırasında yalnız retrograd A\'lar kaybolur, H-H değişmez (öğretim basitleştirmesi).', 'Klasik olarak doğumsal kalp cerrahisinden hemen sonra görülür; erişkinde nadirdir. Yavaş yol ablasyonu sırasındaki junctional ritim neredeyse aynı görünür (el kitabı 8.3; tipik AVNRT olgusu, Tedavi: RF sırasında junctional ritim). Siklus ve VA iletim oranı öğretim değeridir.'] },
    en: { name: 'Junctional ectopic tachycardia (JET)', hints: ['A narrow QRS tachycardia at baseline, H-H fixed at 400 ms (~150/min): an H before every V with a normal HV (~45 ms), and no atrial A driving the H. An automatic focus in the AV node excites the His-Purkinje system from above (Handbook 6.4E).', 'It conducts to the atria intermittently: a concentric retrograde A (His earliest) on every third beat, sinus P waves in between; V > A and the A-A is irregular while the H-H stays independent of the A. As a rule, atria dissociated from the tachycardia mean neither AVNRT nor AVRT (6.4C).', 'HRA or RV pacing captures the atrium or the ventricle but neither resets nor stops the focus: when pacing stops the H deflections carry on in the same rhythm. That separates it from a reentrant tachycardia.', 'Potentiated by catecholamines: isoproterenol speeds the focus (cycle ~340 ms); the sinus node takes the atria and retrograde conduction becomes rarer.', 'In this model an adenosine bolus does not stop it: during AV nodal block only the retrograde A waves disappear and the H-H is unchanged (a teaching simplification).', 'Classically seen early after surgery for congenital heart disease; rare in adults. The junctional rhythm during slow pathway ablation looks virtually identical (Handbook 8.3; typical AVNRT case, Treatment: Junctional rhythm during RF). The cycle length and the VA conduction ratio are teaching values.'] }
  },
  'gap-lbb': {
    tr: { name: 'Gap fenomeni: sol dal aberasyonu', hints: [
      'HRA S1 500, S2 400, dekrement 20 ms, Otomatik dekrement: S2 280\'de LBBB aberasyonu (H1H2 325), S2 260\'ta QRS yeniden dar (H1H2 351), S2 240\'ta AV nodal blok. El kitabındaki trase çiftinin aynısı (el kitabı 2.6A, Trase 2.6a).',
      'Mekanizma: AV düğüm ve His-Purkinje sistemi seri bağlıdır ve proksimal olanın (AV düğüm) ERP\'si daha kısadır. AV nodal eğrinin dik kısmında S2 20 ms kısalırken AH 46 ms uzar, H1H2 26 ms uzayıp sol dalın ERP\'sinin dışına çıkar; uyarı sol dala toparlanmış hâlde ulaşır.',
      'Dekrement 10 ms ile: S2 330–270 LBBB (H1H2 337 → 321 → 334), S2 260–250 dar, S2 240–230 AV nodal blok. S2 220\'de latans (~57 ms) atriyal yakalamayı geciktirir; uyarı düğüme ERP\'si geçmiş olarak ulaşır ve yeniden iletilir (atriyal gap, el kitabı 2.6A Şekil 2.6a-iii/iv). S2 210 atriyumu yakalamaz.',
      'Kural (el kitabı 2.5C): gap varsa iletim ilk blokta, yani blokun görüldüğü en uzun S1S2\'de kesilmiş sayılır ve ölçümler o noktaya göre yazılır: AV nodal ERP S2 240, sol dal ERP\'si ilk aberan vurunun H1H2\'si (337) ile bir önceki dar vurununki (345) arasında.',
      'Dal ERP\'leri bir önceki siklusa göre değişir (el kitabı 2.6B: önceki siklus değişince refrakterlik kayar): S1 600\'de sol dal ERP\'si biraz uzar, aberasyon daha uzun S2\'de başlar. Sol dal ERP\'si 340, sağ dal 300 ms (500 ms siklusta) ve AV nodal değerler öğretim değeridir; el kitabı yalnız trase çiftini verir.'
    ] },
    en: { name: 'Gap phenomenon: left bundle aberration', hints: [
      'HRA S1 500, S2 400, decrement 20 ms, Auto decrement: LBBB aberration at S2 280 (H1H2 325), a narrow QRS again at S2 260 (H1H2 351), AV nodal block at S2 240. The same pair as the handbook tracing (Handbook 2.6A, Tracing 2.6a).',
      'Mechanism: the AV node and the His-Purkinje system are in series and the proximal one (the AV node) has the shorter ERP. On the steep part of the AV nodal curve, as S2 shortens by 20 ms the AH rises by 46 ms, so H1H2 lengthens by 26 ms and moves outside the left bundle ERP; the impulse reaches a recovered left bundle.',
      'With a 10 ms decrement: LBBB at S2 330–270 (H1H2 337 → 321 → 334), narrow at S2 260–250, AV nodal block at S2 240–230. At S2 220 latency (~57 ms) delays the atrial capture; the impulse reaches the node after its ERP and conducts again (atrial gap, Handbook 2.6A Figure 2.6a-iii/iv). S2 210 fails to capture the atrium.',
      'Rule (Handbook 2.5C): with a gap, conduction is taken to have ceased at the first block, the longest S1S2 that blocks, and measurements refer to that point: AV nodal ERP S2 240; the left bundle ERP lies between the H1H2 of the first aberrant beat (337) and that of the narrow beat before it (345).',
      'Bundle branch ERPs follow the preceding cycle (Handbook 2.6B: a change in preceding cycle length shifts refractoriness): at S1 600 the left bundle ERP is a little longer and aberration starts at a longer S2. The left bundle ERP of 340 ms, the right bundle 300 ms (at a 500 ms cycle) and the AV nodal values are teaching values; the handbook gives only the tracing pair.'
    ] }
  },
  'hps-disease': {
    tr: { name: 'His-Purkinje hastalığı (His altı blok)', hints: ['Sinüs ritminde 1:1 iletim, AH normal, HV uzun (70 ms; beklenen 35-55 ms): yavaş iletim His-Purkinje sisteminde (el kitabı 2.8, temel aralıklar).', 'İnkremental atriyal pacing protokolü: AH yalnız biraz uzar; ~440 ms\'de H gelir ama QRS gelmez (HV blok, 2:1), AV düğümün kendi Wenckebach noktasından çok önce. Blok düzeyini His kateteri gösterir: A var H yok ise düğümde (AH blok), H var QRS yok ise His altında (HV blok).', 'İnkremental pacingde hıza bağlı His altı blok anormaldir; olağan bulgu AV düğümde Wenckebach\'tır.', 'Retrograd iletim normaldir: inkremental ventriküler pacingde VA WCL ~330 ms. Dal ERP\'leri (500 ms siklusta 450 ms) ve HV öğretim değeridir; el kitabı yalnız okuma kuralını verir.'] },
    en: { name: 'His-Purkinje disease (infra-His block)', hints: ['1:1 conduction in sinus rhythm with a normal AH and a long HV (70 ms; expected 35-55 ms): slow conduction in the His-Purkinje system (Handbook 2.8, basic intervals).', 'Incremental atrial pacing protocol: the AH lengthens only a little; at ~440 ms an H comes without a QRS (HV block, 2:1), long before the AV node\'s own Wenckebach point. The His catheter shows the level: an A without an H is block in the node (AH block), an H without a QRS block below the His (HV block).', 'Rate-dependent block below the His during incremental pacing is abnormal; the usual finding is Wenckebach in the AV node.', 'Retrograde conduction is normal: incremental ventricular pacing gives a VA WCL of ~330 ms. The bundle branch ERPs (450 ms at a 500 ms cycle) and the HV are teaching values; the handbook gives only the reading rule.'] }
  },
  'sinus-node-disease': {
    tr: { name: 'Sinüs düğümü disfonksiyonu', hints: ['Sinüs hızı yavaş (siklus 1000 ms); AV iletim normal.', 'SNRT protokolü (HRA 800-350 ms, 30\'ar atım): her siklustan sonra ilk sinüs atımı geç gelir; en uzun değerler 500 ms\'de, ardından gelen sikluslar da uzun kalır (TRT > 5 s).', 'Düzeltilmiş SNRT (SNRT − sinüs siklusu) > 550 ms anormaldir; burada belirgin uzun.', 'SACT protokolü normal (~75 ms): bu vakada bozulan sinüs düğümünün kendi toparlanmasıdır, düğümle atriyum arasındaki iletim değil.', 'Hiçbir protokol taşikardi başlatmaz.'] },
    en: { name: 'Sinus node dysfunction', hints: ['Slow sinus rate (cycle 1000 ms); normal AV conduction.', 'SNRT protocol (HRA 800-350 ms, 30 beats each): after each cycle the first sinus beat comes late; the longest values come at 500 ms and the cycles after it stay long too (TRT > 5 s).', 'A corrected SNRT (SNRT − sinus cycle) > 550 ms is abnormal; here clearly prolonged.', 'The SACT protocol is normal (~75 ms): what fails in this case is the sinus node\'s own recovery, not conduction between the node and the atrium.', 'No protocol induces a tachycardia.'] }
  },
  'vt-scar': {
    tr: { name: 'Skar ilişkili monomorfik VT', hints: ['RV S1 + S2 + S3 (≤ 300 ms) ile başlar: geniş QRS, siklus ~380 ms. VT indüksiyon protokolü 2. aşamada (600 ms sürüş, S2S3) sürekli monomorfik VT ile durur: özgül bulgu.', 'AV dissosiyasyon: sinüs A\'ları VT\'den bağımsız; arada dar capture atımları.', 'His V\'den sonra (retrograd) ya da hiç görülmez.', 'Kardiyoversiyon sonlandırır; ablasyon hedefi skar istmusudur.', 'RV apeksten entrainment: PPI−TCL > 30 ms (devre dışı).', 'Pace ile sonlandırma (el kitabı 7.3D): RV apeksten Burst (S1 sayısı 8) önce TCL\'den biraz hızlı, TCL − 20 = 360 ms; sonra her denemede 10 ms daha kısa (burst merdiveni). 360-330 ms VT\'yi sonlandırmaz, ≤ 320 ms (TCL − 60) sonlandırır. Uygun zamanlanmış iki ekstrauyarı da sonlandırır: kolay sonlanma geniş uyarılabilir aralıklı makro-reentriyi düşündürür. Rampa düğmesi (S1 ilk aralık, her aralık dekrement kadar kısa) ICD rampasıdır.', 'Agresif pacing VT\'yi sonlandırmak yerine hızlandırabilir: TCL\'nin %70\'inden kısa (≤ 265 ms) iki yakalama VT\'yi 280 ms siklusa hızlandırır; bu modelde onu artık pacing sonlandırmaz, kardiyoversiyon gerekir. Sonuçlar ICD seçimi ve ATP programlaması için yol gösterir. Eşikler öğretim değeridir, el kitabı sayı vermez (Trase 7.3d: 360 ms VT, sekiz atımlık 280 ms burst ile sonlanır).', 'VT sürerken 12 kanal kaydedin: V1 terminali pozitif (RBBB morfolojisi), superior aks, QRS > 140 ms. Klinik VT kaydıyla 12 derivasyonun hepsinde karşılaştırıp klinik ya da klinik dışı diye sınıflayın (el kitabı 7.3B).'] },
    en: { name: 'Scar-related monomorphic VT', hints: ['RV S1 + S2 + S3 (≤ 300 ms) induces it: wide QRS, cycle ~380 ms. The VT induction protocol stops at stage 2 (600 ms drive, S2S3) with a sustained monomorphic VT: a specific finding.', 'AV dissociation: sinus A waves independent of the VT; occasional narrow capture beats.', 'The His appears after the V (retrograde) or not at all.', 'Cardioversion ends it; the ablation target is the scar isthmus.', 'Entrainment from the RV apex: PPI−TCL > 30 ms (outside the circuit).', 'Pace-termination (Handbook 7.3D): from the RV apex give a Burst (S1 count 8) a little faster than the VT first, TCL − 20 = 360 ms, then 10 ms shorter on each attempt (burst ladder). 360-330 ms does not end the VT, ≤ 320 ms (TCL − 60) does. Two well-timed extrastimuli end it too: easy termination suggests macro-reentry with a large excitable gap. The Ramp button (S1 the first interval, each interval shorter by the decrement) is the ICD ramp.', 'Aggressive pacing may accelerate rather than terminate the VT: two captures shorter than 70% of the TCL (≤ 265 ms) speed it up to a 280 ms cycle, which pacing no longer ends in this model (cardioversion). The results help select and program ICD therapy (ATP). The thresholds are teaching values; the handbook gives none (Tracing 7.3d: a 360 ms VT ended by an eight-beat 280 ms burst).', 'Record 12 leads while the VT runs: V1 ends positive (RBBB morphology), superior axis, QRS > 140 ms. Compare with the clinical VT on record in all 12 leads and classify it as clinical or nonclinical (Handbook 7.3B).'] }
  },
  ...VT_VA_CASE_TEXT,
  ...IDIO_VT_CASE_TEXT
};
