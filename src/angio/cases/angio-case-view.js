// HTML templates for the hidden-lesion case panel. Strings only; the controller binds events.
// Before submission nothing here reads lesion data, so the DOM cannot reveal the answer.

import { STANDARD_ANGIO_VIEWS } from '../angio-data.js';
import { ANGIO_CASE_SUMMARIES, CASE_SEGMENTS, GRADE_BUCKETS, segmentOfVessel } from './angio-case-data.js';
import { MIN_VIEWS_PER_SYSTEM, DISTINCT_VIEW_DEG } from './angio-case-score.js';

const T = {
  tr: {
    title: 'Vaka modu: gizli lezyon', intro: 'Tanı gizlidir. Koroner sistemleri farklı açılardan inceleyin, bulgularınızı girin ve sonra cevabı görün.',
    random: 'Rastgele vaka', list: 'Vaka listesi', caseWord: 'Vaka', best: 'En iyi', done: 'Tamamlandı',
    beginner: 'Başlangıç', intermediate: 'Orta', advanced: 'İleri',
    task: 'LCA ve RCA’yı seçin, C-arm’ı serbestçe hareket ettirin. Darlık şematik anjiyogramda çizilir; işaret veya etiket yoktur.',
    views: 'İncelenen farklı projeksiyonlar', viewsHint: `Her sistem için en az ${MIN_VIEWS_PER_SYSTEM} farklı açı (aralarında ${DISTINCT_VIEW_DEG}° üzeri fark).`,
    findings: 'Bulgular', normal: 'Anlamlı lezyon yok', segment: 'Segment', grade: 'Darlık derecesi',
    chooseSegment: 'Segment seçin', add: '+ Bulgu ekle', remove: 'Sil', submit: 'Bulguları gönder', exit: 'Vakadan çık',
    morphology: 'Bu şematik görüntü yalnızca lümen daralmasını çizer; kalsiyum, trombüs veya diseksiyon çizilmediği için sorulmaz.',
    occlusion: 'total oklüzyon', errEmpty: 'Bir bulgu ekleyin veya "Anlamlı lezyon yok" seçeneğini işaretleyin.',
    errSegment: 'Her bulgu için bir segment seçin.', errDuplicate: 'Aynı segment birden fazla kez girilmiş.',
    score: 'Puan', result: 'Sonuç ve cevap', found: 'Bulundu', missed: 'Atlandı', notRequired: 'Anlamlı değil (bildirim gerekmez)',
    gradeOk: 'Derece en fazla bir basamak farkla doğru', gradeOff: 'Derece bir basamaktan fazla farklı', youSaid: 'Sizin dereceniz', approx: 'Yaklaşık gerçek derece',
    bestUsed: 'En iyi açı kullanıldı', bestNotUsed: 'En iyi açı kullanılmadı', bestView: 'En iyi açı', avoidView: 'Kaçınılacak açı',
    jump: 'En iyi açıya git', falsePos: 'Yanlış pozitif bulgu', overcall: 'Hafif lezyon anlamlı olarak bildirildi',
    systemOk: 'en az iki açıda incelendi', systemLow: 'ikiden az açıda incelendi', normalOk: 'Doğru: anlamlı lezyon yok.',
    normalWrong: 'Bu anjiyogramda anlamlı lezyon yoktu.', normalStudy: 'Normal çalışma', retry: 'Vakayı tekrarla', next: 'Sonraki rastgele vaka',
    lesionsHeader: 'Lezyonlar'
  },
  en: {
    title: 'Case mode: hidden lesion', intro: 'The diagnosis is hidden. Examine the coronary systems from different angles, enter your findings, then see the answer.',
    random: 'Random case', list: 'Case list', caseWord: 'Case', best: 'Best', done: 'Completed',
    beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced',
    task: 'Choose LCA and RCA and move the C-arm freely. The stenosis is drawn in the schematic angiogram; there is no marker or label.',
    views: 'Distinct projections examined', viewsHint: `At least ${MIN_VIEWS_PER_SYSTEM} different angles for each system (more than ${DISTINCT_VIEW_DEG}° apart).`,
    findings: 'Findings', normal: 'No significant lesion', segment: 'Segment', grade: 'Stenosis grade',
    chooseSegment: 'Choose segment', add: '+ Add finding', remove: 'Remove', submit: 'Submit findings', exit: 'Leave case',
    morphology: 'This schematic image draws only lumen narrowing; calcium, thrombus or dissection are not drawn, so they are not asked.',
    occlusion: 'total occlusion', errEmpty: 'Add a finding or tick "No significant lesion".',
    errSegment: 'Choose a segment for each finding.', errDuplicate: 'The same segment is entered more than once.',
    score: 'Score', result: 'Result and answer', found: 'Found', missed: 'Missed', notRequired: 'Not significant (no report needed)',
    gradeOk: 'Grade correct within one bucket', gradeOff: 'Grade off by more than one bucket', youSaid: 'Your grade', approx: 'Approximate true grade',
    bestUsed: 'Best view used', bestNotUsed: 'Best view not used', bestView: 'Best view', avoidView: 'View to avoid',
    jump: 'Go to best view', falsePos: 'False positive finding', overcall: 'Mild lesion reported as significant',
    systemOk: 'examined in at least two views', systemLow: 'examined in fewer than two views', normalOk: 'Correct: no significant lesion.',
    normalWrong: 'This angiogram had no significant lesion.', normalStudy: 'Normal study', retry: 'Repeat case', next: 'Next random case',
    lesionsHeader: 'Lesions'
  }
};

const SYSTEM_SHORT = { left: 'LCA', right: 'RCA' };

/** @param {'tr'|'en'} lang */
export const caseText = lang => T[lang === 'en' ? 'en' : 'tr'];

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const caseNumber = id => Number(String(id).replace(/\D/g, ''));
const segName = (seg, isTr) => `${seg.aha} · ${isTr ? seg.nameTr : seg.nameEn}`;
const viewName = id => STANDARD_ANGIO_VIEWS.find(v => v.id === id)?.name || '';

/**
 * Entry screen: random button and the case list (number, difficulty, progress only).
 * @param {{ lang: string, progress: object }} p
 * @returns {string}
 */
export function entryHtml({ lang, progress }) {
  const t = caseText(lang);
  const items = ANGIO_CASE_SUMMARIES.map(({ id, difficulty }) => {
    const entry = progress.cases[id];
    const badge = entry ? `<span class="angio-case-badge">${t.best} %${entry.best}</span>` : '';
    return `<li><button type="button" class="angio-case-item" data-case-start="${esc(id)}" data-difficulty="${esc(difficulty)}">
      <strong>${t.caseWord} ${caseNumber(id)}</strong><span>${t[difficulty]}</span>${badge}</button></li>`;
  }).join('');
  return `<div class="angio-case-entry">
    <p class="angio-case-intro">${t.intro}</p>
    <button type="button" class="angio-case-primary" data-case-random>🎲 ${t.random}</button>
    <h4>${t.list}</h4><ul class="angio-case-list">${items}</ul></div>`;
}

function segmentOptions(selected, isTr, t) {
  const group = sys => `<optgroup label="${SYSTEM_SHORT[sys]}">${CASE_SEGMENTS.filter(s => s.system === sys)
    .map(s => `<option value="${s.vesselId}" ${s.vesselId === selected ? 'selected' : ''}>${esc(segName(s, isTr))}</option>`).join('')}</optgroup>`;
  return `<option value="">${t.chooseSegment}</option>${group('left')}${group('right')}`;
}

function gradeOptions(selected, t) {
  return GRADE_BUCKETS.map(g => `<option value="${g}" ${g === selected ? 'selected' : ''}>%${g}${g === 100 ? ` (${t.occlusion})` : ''}</option>`).join('');
}

function findingRow(finding, index, isTr, t) {
  return `<div class="angio-case-finding" data-case-finding="${index}">
    <label><span>${t.segment}</span><select data-case-field="vesselId">${segmentOptions(finding.vesselId, isTr, t)}</select></label>
    <label><span>${t.grade}</span><select data-case-field="grade">${gradeOptions(finding.grade, t)}</select></label>
    <button type="button" class="angio-case-remove" data-case-remove="${index}">${t.remove}</button></div>`;
}

/**
 * View counters per system (updated alone while the learner moves the C-arm).
 * @param {{ lang: string, counts: Record<string, number> }} p
 * @returns {string}
 */
export function viewCountHtml({ lang, counts }) {
  const t = caseText(lang);
  return `<span>${t.views}:</span> ${Object.entries(SYSTEM_SHORT).map(([sys, name]) =>
    `<b class="${counts[sys] >= MIN_VIEWS_PER_SYSTEM ? 'is-ok' : ''}" data-case-count="${sys}">${name} ${counts[sys]}</b>`).join(' ')}`;
}

/**
 * Active case: task, view counters and the findings form. Takes no lesion data.
 * @param {{ lang: string, caseSummary: {id:string, difficulty:string}, draft: object, counts: object, error: string }} p
 * @returns {string}
 */
export function activeHtml({ lang, caseSummary, draft, counts, error }) {
  const t = caseText(lang);
  const isTr = lang !== 'en';
  const rows = draft.noSignificantLesion ? '' : draft.findings.map((f, i) => findingRow(f, i, isTr, t)).join('');
  return `<div class="angio-case-active">
    <h4>${t.caseWord} ${caseNumber(caseSummary.id)} · ${t[caseSummary.difficulty]}</h4>
    <p class="angio-case-task">${t.task}</p>
    <p class="angio-case-views" data-case-views>${viewCountHtml({ lang, counts })}</p>
    <p class="angio-case-hint">${t.viewsHint}</p>
    <fieldset class="angio-case-form"><legend>${t.findings}</legend>
      <label class="angio-case-normal"><input type="checkbox" data-case-normal ${draft.noSignificantLesion ? 'checked' : ''}> ${t.normal}</label>
      ${rows}
      ${draft.noSignificantLesion ? '' : `<button type="button" class="angio-case-add" data-case-add>${t.add}</button>`}
      <p class="angio-case-note">${t.morphology}</p>
      ${error ? `<p class="angio-case-error" role="alert">${esc(t[error] || error)}</p>` : ''}
    </fieldset>
    <div class="angio-case-actions">
      <button type="button" class="angio-case-primary" data-case-submit>${t.submit}</button>
      <button type="button" data-case-exit>${t.exit}</button>
    </div></div>`;
}

function lesionResultHtml(item, lesion, isTr, t) {
  const seg = segmentOfVessel(lesion.vesselId);
  const status = item.found ? `✓ ${t.found}` : item.significant ? `✗ ${t.missed}` : t.notRequired;
  const grade = item.found
    ? `<li>${item.gradeOk ? '✓' : '✗'} ${item.gradeOk ? t.gradeOk : t.gradeOff} (${t.youSaid} %${item.reportedGrade}, ${t.approx} %${item.trueBucket})</li>` : '';
  const overcall = item.overcalled ? `<li>✗ ${t.overcall}</li>` : '';
  const best = item.significant ? `<li>${item.bestViewUsed ? '✓' : '✗'} ${item.bestViewUsed ? t.bestUsed : t.bestNotUsed}</li>` : '';
  const avoid = lesion.avoidViewId ? `<p><b>${t.avoidView}:</b> ${esc(viewName(lesion.avoidViewId))}</p>` : '';
  return `<article class="angio-case-reveal" data-case-reveal="${esc(lesion.id)}">
    <header><strong>${esc(isTr ? lesion.nameTr : lesion.nameEn)}</strong><span>${seg ? esc(segName(seg, isTr)) : ''}</span></header>
    <ul><li>${status}</li>${grade}${overcall}${best}</ul>
    <p>${esc(isTr ? lesion.descTr : lesion.descEn)}</p>
    <p><b>${t.bestView}:</b> ${esc(viewName(lesion.bestViewId))}
      <button type="button" class="angio-jump-view-btn" data-case-jump="${esc(lesion.bestViewId)}">${t.jump}</button></p>
    ${avoid}</article>`;
}

/**
 * Result screen: score, per-lesion feedback with the revealed lesion, false positives and view adequacy.
 * @param {{ lang: string, caseSummary: object, lesions: object[], result: object }} p
 * @returns {string}
 */
export function resultHtml({ lang, caseSummary, lesions, result }) {
  const t = caseText(lang);
  const isTr = lang !== 'en';
  const lesionHtml = result.lesions.map((item, i) => lesionResultHtml(item, lesions[i], isTr, t)).join('');
  const normal = result.normalStudy
    ? `<p class="angio-case-normal-result">${result.normalStudyCorrect ? `✓ ${t.normalOk}` : `✗ ${t.normalWrong}`}</p>` : '';
  const fps = result.falsePositives.map(f => {
    const seg = segmentOfVessel(f.vesselId);
    return `<li>✗ ${t.falsePos}: ${seg ? esc(segName(seg, isTr)) : esc(f.vesselId)} (%${f.grade})</li>`;
  }).join('');
  const systems = Object.entries(result.systems).map(([sys, s]) =>
    `<li>${s.adequate ? '✓' : '✗'} ${SYSTEM_SHORT[sys]} ${s.adequate ? t.systemOk : t.systemLow} (${s.views})</li>`).join('');
  return `<div class="angio-case-result" data-case-result>
    <h4>${t.caseWord} ${caseNumber(caseSummary.id)} · ${t.result}</h4>
    <p class="angio-case-score"><span>${t.score}</span> <strong data-case-score>%${result.percent}</strong> <small>(${result.points} / ${result.maxPoints})</small></p>
    ${normal}
    <ul class="angio-case-checks">${systems}${fps}</ul>
    ${lesions.length ? `<h5>${t.lesionsHeader}</h5>${lesionHtml}` : `<p>${t.normalStudy}</p>`}
    <div class="angio-case-actions">
      <button type="button" data-case-retry>${t.retry}</button>
      <button type="button" class="angio-case-primary" data-case-random>${t.next}</button>
      <button type="button" data-case-exit>${t.exit}</button>
    </div></div>`;
}

/**
 * Panel header used in all states.
 * @param {string} lang
 * @returns {string}
 */
export function headerHtml(lang) {
  return `<div class="angio-preset-head"><span>🕵️ ${caseText(lang).title}</span></div>`;
}
