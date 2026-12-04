// Refractory readings of the live EP laboratory against the expected values (ep-live-text.js imports them): moved out
// of ep-live-text.js to keep it under its size limit.
import { REFRACTORY_RANGE } from './ep-live-maneuvers.js';
import { RESTITUTION } from './ep-live-substrates.js';

// Shortening of the atrial and ventricular ERP at S1 400 against 600 (RESTITUTION), in per cent.
const SHORTER_AT_400 = Math.round((RESTITUTION.k * (RESTITUTION.ref - 400) / RESTITUTION.ref) * 100);

// Handbook ch. 9 p. 236: refractory and sinus node readings against the expected values, with the drive
// cycle and autonomic state they were measured at (ep-live-maneuvers.js gradeRefractory) and the caveat
// that these are expectations, not cut-offs. Handbook ch. 2: ERP and FRP are measured at two drive cycles.
export const NORMS = {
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
