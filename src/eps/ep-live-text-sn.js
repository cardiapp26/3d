// Texts of the live sinus node protocols (ep-live-maneuvers.js): the SNRT series with CSNRT, TRT and the
// "not measurable" rule, and SACT from single atrial extrastimuli in sinus rhythm (Handbook 2.2A-B, pp. 20-24;
// expected values ch. 9 p. 236). ep-live-text.js merges them into LIVE_TEXT (protocol names, rows and summaries).
// Teaching wording on designed model values.

import { SINUS_NODE_RANGE, SNRT_PLAN, SACT_PLAN } from './ep-live-maneuvers.js';
import { SINUS_NODE } from './ep-live-model.js';

const RETRO = new Set(['avn-fast', 'avn-slow', 'ap-left', 'ap-ps']);
const DRIVES = SNRT_PLAN.drives.join(', ');
const SERIES = `${SNRT_PLAN.drives[0]}-${SNRT_PLAN.drives.at(-1)} ms`;
const WINDOW_S = SNRT_PLAN.readMs / 1000;
const range = SINUS_NODE_RANGE.sact.join('-');

const W = {
  tr: {
    grade: { normal: 'normal', short: 'kısa', long: 'uzun' }, sec: (ms) => String(ms / 1000).replace('.', ','),
    origin: (o) => (RETRO.has(o) ? 'retrograd iletim (VA)' : o === 'af' || o === 'flutter' ? 'atriyal taşikardi' : 'ektopik atriyal odak'),
    resp: { compensatory: 'sıfırlama yok (tam kompansatuvar duraklama)', reset: 'sinüs düğümü sıfırlandı', interpolated: 'interpolasyon (düğüme giriş bloke)', echo: 'sinüs düğümü echo\'su (çok erken A3)' }
  },
  en: {
    grade: { normal: 'normal', short: 'short', long: 'long' }, sec: (ms) => String(ms / 1000),
    origin: (o) => (RETRO.has(o) ? 'retrograde conduction (VA)' : o === 'af' || o === 'flutter' ? 'atrial tachycardia' : 'an ectopic atrial focus'),
    resp: { compensatory: 'no reset (full compensatory pause)', reset: 'sinus node reset', interpolated: 'interpolation (entrance into the node blocked)', echo: 'sinus node echo (very early A3)' }
  }
};
const g = (lang, long) => W[lang].grade[long ? 'long' : 'normal'];
const trtOf = (lang, r) => (r.trt != null ? `${r.trt} ms` : `> ${W[lang].sec(SNRT_PLAN.readMs)} s`);

function snrtRow(lang, r) {
  const tr = lang === 'tr';
  if (r.reason === 'noOverdrive') return tr ? `S1 ${r.cl}: ölçülemez (pacing siklusu sinüs siklusundan kısa değil: overdrive yok)` : `S1 ${r.cl}: not measurable (pacing cycle not shorter than the sinus cycle: no overdrive)`;
  if (r.reason === 'notSinus') return tr ? `S1 ${r.cl}: ölçülemez (pacing sonrası ilk atriyal aktivite sinüs değil: ${W.tr.origin(r.firstOrigin)})` : `S1 ${r.cl}: not measurable (the first atrial activity after pacing is not sinus: ${W.en.origin(r.firstOrigin)})`;
  if (r.snrt == null) return tr ? `S1 ${r.cl}: pacing sonrası ${WINDOW_S} s içinde atriyal aktivite yok` : `S1 ${r.cl}: no atrial activity within ${WINDOW_S} s of pacing`;
  const back = r.returnCycles.length ? (tr ? ` (dönüş siklusları ${r.returnCycles.join('/')})` : ` (return cycles ${r.returnCycles.join('/')})`) : '';
  return `S1 ${r.cl}: SNRT ${r.snrt}, CSNRT ${r.csnrt ?? '?'} ms, TRT ${trtOf(lang, r)}${back}`;
}

const NOT_MEASURABLE = {
  tr: (x) => `Ölçülemez: ${x.notMeasurable.map((n) => `S1 ${n.cl} (${n.reason === 'noOverdrive' ? 'overdrive yok' : W.tr.origin(n.origin)})`).join(', ')}.`,
  en: (x) => `Not measurable: ${x.notMeasurable.map((n) => `S1 ${n.cl} (${n.reason === 'noOverdrive' ? 'no overdrive' : W.en.origin(n.origin)})`).join(', ')}.`
};
const RULE = {
  notSinus: { tr: 'Pacing sonrası ilk atriyal aktivite sinüs düğümünden gelmiyorsa (P ekseni ve atriyal aktivasyon sırası) SNRT ölçülemez; sonraki bir sinüs atımı onun yerine ölçülmez.', en: 'SNRT cannot be measured if the first atrial activity after pacing arises elsewhere than the sinus node (P-wave axis and atrial activation sequence); a later sinus beat is not measured instead.' },
  noOverdrive: { tr: 'SNRT sinüsü bastıran (overdrive) pacing ister: pacing siklusu sinüs siklusundan kısa olmalıdır.', en: 'SNRT needs overdrive pacing: the pacing cycle must be shorter than the sinus cycle.' }
};
const notMeasurableText = (lang, x) => (!x.notMeasurable?.length ? '' : [NOT_MEASURABLE[lang](x),
  ...['notSinus', 'noOverdrive'].filter((k) => x.notMeasurable.some((n) => n.reason === k)).map((k) => RULE[k][lang])].join(' '));

function snrtSum(lang, x) {
  const tr = lang === 'tr', R = SINUS_NODE_RANGE, sec = W[lang].sec;
  const values = x.snrt == null ? (tr ? 'SNRT hiçbir siklusta ölçülemedi.' : 'SNRT could not be measured at any cycle.') : [
    tr ? `En uzun SNRT ${x.snrt} ms (${g(lang, x.snrtLong)}; beklenen en uzun SNRT < ${sec(R.snrt)} s; S1 ${x.snrtAt})` : `Maximum SNRT ${x.snrt} ms (${g(lang, x.snrtLong)}; expected maximum SNRT < ${sec(R.snrt)} s; S1 ${x.snrtAt})`,
    tr ? `en uzun CSNRT ${x.csnrt} ms (${g(lang, x.csnrtLong)}; beklenen < ${R.csnrt} ms; S1 ${x.csnrtAt})` : `maximum CSNRT ${x.csnrt} ms (${g(lang, x.csnrtLong)}; expected < ${R.csnrt} ms; S1 ${x.csnrtAt})`,
    tr ? `en uzun TRT ${x.trtOver ? `> ${sec(SNRT_PLAN.readMs)} s` : `${x.trt} ms`} (${g(lang, x.trtLong)}; beklenen < ${sec(R.trt)} s${x.trtOver ? '' : `; S1 ${x.trtAt}`})` : `maximum TRT ${x.trtOver ? `> ${sec(SNRT_PLAN.readMs)} s` : `${x.trt} ms`} (${g(lang, x.trtLong)}; expected < ${sec(R.trt)} s${x.trtOver ? '' : `; S1 ${x.trtAt}`})`
  ].join(' · ') + '.';
  const dx = x.abnormal ? (tr ? 'Sinüs düğümü disfonksiyonu ile uyumlu.' : 'Consistent with sinus node dysfunction.') : '';
  const method = tr
    ? `${SERIES} serisi (${DRIVES} ms, her birinde ${SNRT_PLAN.beats} atım; el kitabı yaklaşık 30 s pacing ve her siklusu iki kez önerir, burada bir kez): en uzun SNRT, CSNRT ve TRT kullanılır; en uzun değer en hızlı siklusta olmak zorunda değildir. CSNRT (SNRT − bazal sinüs siklusu) en yararlı ölçüdür. TRT pacing bitiminden bazal sinüs siklusuna dönüşedir: dönüşteki ilk sikluslar genellikle bazalden biraz uzundur. SNRT gerçek toparlanmayı olduğundan uzun gösterir, çünkü pacing uyarılarının düğüme girmesi ve sinüs uyarısının çıkması zaman alır. Sinoatriyal ileti için SACT protokolü (beklenen ${range} ms).`
    : `${SERIES} series (${DRIVES} ms, ${SNRT_PLAN.beats} beats each; the handbook paces about 30 s and repeats each cycle twice, here once): the longest SNRT, CSNRT and TRT are used; the longest value need not come at the fastest cycle. CSNRT (SNRT − basic sinus cycle) is the most useful measure. TRT runs from the end of pacing to the return of the basic sinus cycle: the first cycles after recovery are usually a little longer. SNRT overestimates true recovery, as paced impulses take time to invade the node and the sinus impulse to escape. For sino-atrial conduction run the SACT protocol (expected ${range} ms).`;
  return [values, dx, notMeasurableText(lang, x), method].filter(Boolean).join(' ');
}

function sactRow(lang, r) {
  const tr = lang === 'tr';
  if (!r.capture) return tr ? `S2 ${r.coupling}: atriyal yakalama yok (atriyal ERP)` : `S2 ${r.coupling}: no atrial capture (atrial ERP)`;
  if (r.response == null) return tr ? `S2 ${r.coupling}: A1 veya A3 okunamadı` : `S2 ${r.coupling}: A1 or A3 not read`;
  const sum = tr ? `toplam ${r.sum} (2 × A1A1 = ${2 * r.a1a1})` : `sum ${r.sum} (2 × A1A1 = ${2 * r.a1a1})`;
  return `A1A2 ${r.a1a2}: A2A3 ${r.a2a3}, ${sum}: ${W[lang].resp[r.response]}`;
}

function sactSum(lang, x) {
  const tr = lang === 'tr', c = x.counts || {};
  const value = x.sact == null
    ? (tr ? 'Sıfırlama bölgesi bulunamadı: SACT hesaplanamadı.' : 'No zone of reset found: SACT not calculated.')
    : tr ? `SACT = (A2A3 − A1A1) / 2 = (${x.plateau} − ${x.a1a1}) / 2 = ${x.sact} ms (${W.tr.grade[x.grade]}; beklenen ${range} ms). Sıfırlama bölgesi A1A2 ${x.zone.join('-')} ms: A2A3 ${x.flat ? 'sabit' : 'değişken'} (${x.plateau} ms).`
      : `SACT = (A2A3 − A1A1) / 2 = (${x.plateau} − ${x.a1a1}) / 2 = ${x.sact} ms (${W.en.grade[x.grade]}; expected ${range} ms). Zone of reset A1A2 ${x.zone.join('-')} ms: A2A3 ${x.flat ? 'constant' : 'varying'} (${x.plateau} ms).`;
  const counts = tr ? `Yanıtlar: ${c.compensatory ?? 0} sıfırlama yok, ${c.reset ?? 0} sıfırlama, ${c.interpolated ?? 0} interpolasyon, ${c.echo ?? 0} echo.` : `Responses: ${c.compensatory ?? 0} no reset, ${c.reset ?? 0} reset, ${c.interpolated ?? 0} interpolated, ${c.echo ?? 0} echo.`;
  const end = x.noCapture == null ? '' : tr ? `S2 ${x.noCapture} ms atriyumu yakalamadı: protokol bitti.` : `S2 ${x.noCapture} ms did not capture the atrium: protocol ended.`;
  const teach = tr
    ? `Sinüs ritminde tek HRA ekstrastimulusu (sürüş yok), her test arasında ${SACT_PLAN.rest} sinüs siklusu: otomatisite baskılanmasın. Geç ekstrastimulus düğüm dışında sinüs uyarısıyla çarpışır (A1A2 + A2A3 = 2 × A1A1); daha erkeni düğümü sıfırlar (A1A2 + A2A3 < 2 × A1A1, A2A3 = A1A1 + 2 × SACT); düğüme girişi bloke olan interpole olur (toplam = A1A1); yerel reentri çok erken bir A3 verir. SACT'ın tutarlı ölçümü zordur ve öngörü değeri tartışmalıdır; invaziv testler ambulatuvar monitorizasyona ektir, onun yerine geçmez. Bu modelde SACT ${SINUS_NODE.sact} ms öğretim değeridir (el kitabı örneği (1040 − 890) / 2 ≈ 75 ms); interpolasyon ve echo modellenmez.`
    : `Single HRA extrastimuli in sinus rhythm (no drive train), ${SACT_PLAN.rest} sinus cycles between tests so automaticity is not suppressed. A late extrastimulus collides with the sinus impulse outside the node (A1A2 + A2A3 = 2 × A1A1); an earlier one resets the node (A1A2 + A2A3 < 2 × A1A1, A2A3 = A1A1 + 2 × SACT); one blocked on entering the node is interpolated (sum = A1A1); local reentry gives a very early A3. A consistent SACT is hard to obtain and its predictive value is questionable; invasive tests are an adjunct to ambulatory monitoring, not an alternative. Here SACT ${SINUS_NODE.sact} ms is a teaching value (the handbook example (1040 − 890) / 2 ≈ 75 ms); interpolation and echoes are not modelled.`;
  return [value, counts, end, teach].filter(Boolean).join(' ');
}

/** Per language: protocol names (snrt, sact), row and summary formatters; ep-live-text.js adds the expected-value caveat. */
export const SN_TEXT = Object.freeze({
  tr: Object.freeze({
    kindSnrt: `Sinüs düğümü toparlanma zamanı (SNRT: HRA ${SERIES}, ${SNRT_PLAN.beats}'ar atım; CSNRT, TRT)`,
    kindSact: 'Sinoatriyal ileti zamanı (SACT: sinüs ritminde tek HRA ekstrastimulusu)',
    rowSnrt: (r) => snrtRow('tr', r), sumSnrt: (x) => snrtSum('tr', x), rowSact: (r) => sactRow('tr', r), sumSact: (x) => sactSum('tr', x)
  }),
  en: Object.freeze({
    kindSnrt: `Sinus node recovery time (SNRT: HRA ${SERIES}, ${SNRT_PLAN.beats} beats each; CSNRT, TRT)`,
    kindSact: 'Sino-atrial conduction time (SACT: single HRA extrastimuli in sinus rhythm)',
    rowSnrt: (r) => snrtRow('en', r), sumSnrt: (x) => snrtSum('en', x), rowSact: (r) => sactRow('en', r), sumSact: (x) => sactSum('en', x)
  })
});
