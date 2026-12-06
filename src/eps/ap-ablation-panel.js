import { AP_ABLATION_EXAMPLES, AP_ABLATION_SOURCE, AP_SITE_SETS, AP_SITE_TEXT, apAblationNote, apAblationRecording, checkSiteRanking } from './ap-ablation-recordings.js';
import { createBostonGuide } from './ap-boston-guide.js';

const principles = {
  tr: [
    'Önce taşikardi mekanizması ve AP katılımı doğrulanır; erken A veya renkli harita tek başına katılım kanıtı değildir.',
    'Maksimal preeksitasyonlu 12 derivasyonlu EKG, ventriküler giriş bölgesini yaklaşık gösterir. Annülüste lokal A/V ve erken V ile hedef doğrulanır.',
    'AP oblik olabilir: atriyal ve ventriküler giriş aynı noktada olmayabilir. En erken CS A, kesin ventriküler hedef değildir.',
    'Diferansiyel atriyal pacing ile en kısa S–preeksite QRS, atriyal giriş lokalizasyonuna yardım eder. Kateter travması geçici yol bloğu oluşturabilir; harita konumu saklamaya yardımcı olur.',
    'Upstream/inverted mapping: uyarım kateteri giriş tarafında gezdirilir, karşı odacıkta referans sabittir. En kısa S–A/S–V, referanstan önceki pencere nedeniyle haritada geç renk görünebilir. Yanlış sinyal seçimi ve iki odacığın birlikte yakalanması haritayı yanıltır; küçük seçilmiş serilere dayanan yardımcı yöntemdir.',
    'Yol iletiminin kaybı elektriksel sonuçtur; atriyal giriş, ventriküler giriş veya yolun kendisinden hangisinin kesildiğini tek başına göstermez. Antegrad/retrograd yeniden test ve indüklenebilirlik değerlendirmesi gerekir.'
  ],
  en: [
    'Confirm the tachycardia mechanism and AP participation first; early A or a color map alone does not establish participation.',
    'A maximally preexcited 12-lead ECG approximates the ventricular insertion region. Confirm the annular target using local A/V and early V.',
    'An AP can be oblique: atrial and ventricular insertions may differ. Earliest CS A is not a definitive ventricular target.',
    'Differential atrial pacing uses the shortest S–preexcited QRS to help locate the atrial insertion. Catheter trauma can transiently block a pathway; mapping helps retain its location.',
    'Upstream/inverted mapping: rove the pacing catheter in the upstream chamber and keep a fixed opposite-chamber reference. The shortest S–A/S–V can appear late on a map whose window precedes the reference. Incorrect signal selection and dual-chamber capture can mislead; evidence comes from small selected series.',
    'Loss of pathway conduction is an electrical endpoint; it does not identify whether the atrial insertion, ventricular insertion or pathway itself was interrupted. Retest antegrade/retrograde conduction and assess inducibility.'
  ]
};
const RANK_UI = {
  tr: { show: 'Göster', rank: 'Sıra', check: 'Sıralamayı denetle', result: 'En iyi sitede RF', incomplete: 'Her siteye farklı bir sıra verin (1 en iyi).', correct: 'Sıralama doğru.', wrong: 'Sıralama doğru değil.', given: 'sizin sıranız', expected: 'doğru sıra' },
  en: { show: 'Show', rank: 'Rank', check: 'Check the ranking', result: 'RF at the best site', incomplete: 'Give every site a different rank (1 is best).', correct: 'The ranking is correct.', wrong: 'The ranking is not correct.', given: 'your rank', expected: 'correct rank' }
};
const letter = (i) => String.fromCharCode(65 + i);
/** Site ranking exercise of one set (Handbook 8.5C-D): open each site on the recorder, rank, check, read the deciding features. */
function createSiteRanking(doc, set, { getLang, open }) {
  const box = doc.createElement('div'); box.className = 'ap-rank'; box.setAttribute('data-ap-rank-set', set.id);
  const head = doc.createElement('p'); head.className = 'ep-pace-note';
  const rows = set.sites.map((id) => {
    const row = doc.createElement('div'); row.className = 'ep-pace-actions';
    const show = doc.createElement('button'); show.type = 'button'; show.className = 'ep-pace-deliver'; show.setAttribute('data-ap-site', id);
    show.addEventListener('click', () => open(id));
    const select = doc.createElement('select'); select.setAttribute('data-ap-rank', id);
    select.append(...['', ...set.sites.map((_, i) => String(i + 1))].map((v) => { const o = doc.createElement('option'); o.value = v; o.textContent = v || '-'; return o; }));
    row.append(show, select); return { id, row, show, select };
  });
  const check = doc.createElement('button'); check.type = 'button'; check.className = 'ep-pace-deliver'; check.setAttribute('data-ap-rank-check', set.id);
  const feedback = doc.createElement('div'); feedback.className = 'ep-pace-note'; feedback.setAttribute('data-ap-rank-feedback', set.id);
  const result = set.result ? doc.createElement('button') : null;
  let verdict = null;
  check.addEventListener('click', () => { verdict = checkSiteRanking(set.id, Object.fromEntries(rows.map((r) => [r.id, r.select.value]))); render(); });
  if (result) { result.type = 'button'; result.className = 'ep-pace-deliver'; result.setAttribute('data-ap-recording', set.result); result.hidden = true; result.addEventListener('click', () => open(set.result)); }
  box.append(head, ...rows.map((r) => r.row), check, feedback, ...(result ? [result] : []));
  function lines(t, ui) {
    const name = (id) => `Site ${letter(set.sites.indexOf(id))}`;
    const marks = verdict.sites.map((x) => `${name(x.id)}: ${ui.given} ${x.rank}, ${ui.expected} ${x.expected}`).join('; ');
    return [verdict.correct ? ui.correct : `${ui.wrong} ${marks}.`, ...set.best.map((id, i) => `${i + 1}. ${t[id]}`), t.rule];
  }
  function render() {
    const lang = getLang() === 'en' ? 'en' : 'tr', t = AP_SITE_TEXT[set.id][lang], ui = RANK_UI[lang];
    head.textContent = t.title;
    rows.forEach((r, i) => { r.show.textContent = `${ui.show}: Site ${letter(i)}`; r.select.setAttribute('aria-label', `${ui.rank}: Site ${letter(i)}`); });
    check.textContent = ui.check;
    const texts = !verdict ? [] : !verdict.complete ? [ui.incomplete] : lines(t, ui);
    feedback.replaceChildren(...texts.map((text) => { const p = doc.createElement('p'); p.textContent = text; return p; }));
    if (result) { result.textContent = ui.result; result.hidden = !verdict?.complete; }
  }
  render();
  return { element: box, render };
}
export function createApAblationPanel(doc, { getLang, onRecording }) {
  const root = doc.createElement('details');
  root.className = 'ep-pace'; root.setAttribute('data-ap-ablation', '');
  const title = doc.createElement('summary'); title.className = 'ep-pace-title';
  const list = doc.createElement('ol'); list.className = 'basics-lines';
  const actions = doc.createElement('div'); actions.className = 'ep-pace-actions';
  const note = doc.createElement('p'); note.className = 'ep-pace-note';
  const source = doc.createElement('a'); source.href = AP_ABLATION_SOURCE;
  source.target = '_blank'; source.rel = 'noopener noreferrer'; source.textContent = 'Prystowsky & Padanilam 2025';
  let selected = null;
  const openRecording = (id) => { selected = id; render(); onRecording({ ...apAblationRecording(id), lab: 'ap-ablation' }); };
  const buttons = AP_ABLATION_EXAMPLES.map(([id]) => {
    const b = doc.createElement('button'); b.type = 'button'; b.className = 'ep-pace-deliver';
    b.setAttribute('data-ap-recording', id);
    b.addEventListener('click', () => openRecording(id));
    actions.append(b); return b;
  });
  const boston = createBostonGuide(doc, getLang);
  const rankings = AP_SITE_SETS.map((set) => createSiteRanking(doc, set, { getLang, open: openRecording }));
  // Example buttons and site rankings first (as in the live console), then the principles behind them.
  root.append(title, actions, note, ...rankings.map((r) => r.element), list, source, boston.element);
  function render() {
    boston.render(); rankings.forEach((r) => r.render());
    const en = getLang() === 'en';
    title.textContent = en ? 'AP ablation: electrical localization' : 'AP ablasyonu: elektriksel lokalizasyon';
    list.replaceChildren(...principles[en ? 'en' : 'tr'].map((text) => { const li = doc.createElement('li'); li.textContent = text; return li; }));
    buttons.forEach((b, i) => { b.textContent = AP_ABLATION_EXAMPLES[i][en ? 2 : 1]; });
    note.textContent = selected ? apAblationNote(selected, en ? 'en' : 'tr') : (en ? 'Open a synthetic example on the recorder. These examples have their own pathway location, independent of the selected case.' : 'Sentetik örneği recorder üzerinde açın. Örneklerin yol konumu seçili olgudan bağımsızdır.');
  }
  render();
  return { element: root, render };
}
