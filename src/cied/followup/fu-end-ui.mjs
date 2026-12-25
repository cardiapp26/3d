/**
 * End of the follow-up check (cied/#/followup): the learner picks findings and handling (the
 * lists are built only when the dialog opens, so nothing about the case sits in the page
 * before), then the score, the diagnosis and the explanation are shown.
 */
import { h, num, volts } from './fu-dom.mjs';
import { fill } from './fu-text.mjs';
import { FINDINGS, HANDLING } from './fu-cases.mjs';
import { CASE_NOTES } from './fu-case-notes.mjs';

function checklist(doc, name, ids, labels, legend) {
  return h(doc, 'fieldset', { class: 'fu-fieldset fu-checklist', 'data-fu-pick': name }, [
    h(doc, 'legend', { text: legend }),
    ...ids.map((id) => h(doc, 'label', { class: 'fu-check' }, [h(doc, 'input', { type: 'checkbox', name, value: id, [`data-fu-${name}`]: id }), h(doc, 'span', { text: labels[id] })]))
  ]);
}

const picked = (root, name) => [...root.querySelectorAll(`input[name=${name}]:checked`)].map((n) => n.value);

/**
 * Build the pick form.
 * @param {Document} doc
 * @param {object} t texts
 * @param {{ onSubmit: (picks: { findings: string[], handling: string[] }) => void, onCancel: () => void }} handlers
 */
export function endForm(doc, t, { onSubmit, onCancel }) {
  const submit = h(doc, 'button', { type: 'button', class: 'fu-primary', 'data-fu-submit': '', text: t.submit });
  const cancel = h(doc, 'button', { type: 'button', 'data-fu-cancel': '', text: t.cancel });
  const form = h(doc, 'div', { class: 'fu-end-form' }, [
    h(doc, 'h3', { text: t.endTitle }),
    h(doc, 'div', { class: 'fu-dialog-grid' }, [checklist(doc, 'finding', FINDINGS, t.findings, t.findingsPrompt), checklist(doc, 'handling', HANDLING, t.handling, t.handlingPrompt)]),
    h(doc, 'div', { class: 'fu-actions' }, [submit, cancel])
  ]);
  submit.addEventListener('click', () => onSubmit({ findings: picked(form, 'finding'), handling: picked(form, 'handling') }));
  cancel.addEventListener('click', onCancel);
  return form;
}

function settingsLine(t, lang, s) {
  const parts = [`${s.mode} ${s.lowerRate}/min`];
  if (s.a) parts.push(`AV ${s.avDelay} ms`);
  for (const ch of ['a', 'v']) if (s[ch]) parts.push(`${ch.toUpperCase()} ${volts(s[ch].output, lang)} V / ${num(s[ch].pw, lang)} ms, ${num(s[ch].sens, lang, s[ch].sens < 1 ? 2 : 1)} mV`);
  return parts.join(' · ');
}

/**
 * Score and reveal.
 * @param {Document} doc
 * @param {object} t texts
 * @param {string} lang
 * @param {{ caseId: string, score: object, picks: object, suggested: object, best: number|null, onAgain: () => void }} data
 */
export function revealView(doc, t, lang, { caseId, score, picks, suggested, best, storageNote, onAgain }) {
  const notes = CASE_NOTES[caseId][lang];
  const items = score.items.map((item) => h(doc, 'li', { 'data-fu-score-item': item.id, 'data-ok': String(item.ok) }, [
    h(doc, 'span', { text: t.scoreItems[item.id] }), h(doc, 'output', { text: `${item.points} / ${item.max}` })
  ]));
  const yours = [...picks.findings.map((id) => t.findings[id]), ...picks.handling.map((id) => t.handling[id])].join('; ') || '–';
  const again = h(doc, 'button', { type: 'button', class: 'fu-primary', 'data-fu-again': '', text: t.again });
  again.addEventListener('click', onAgain);
  return h(doc, 'div', { class: 'fu-reveal-body' }, [
    h(doc, 'h3', { 'data-fu-score': '', text: fill(t.scoreTitle, { t: score.total }) }),
    best === null ? null : h(doc, 'p', { class: 'fu-note', 'data-fu-best': '', text: fill(t.best, { s: best }) }),
    storageNote ? h(doc, 'p', { class: 'fu-note', text: storageNote }) : null,
    h(doc, 'ul', { class: 'fu-score-list' }, items),
    h(doc, 'h4', { text: t.revealTitle }),
    h(doc, 'p', { class: 'fu-diagnosis', 'data-fu-diagnosis': '', text: notes.diagnosis }),
    h(doc, 'p', { text: notes.explanation }),
    h(doc, 'p', { class: 'fu-note', text: `${t.yourPicks}: ${yours}` }),
    h(doc, 'p', { class: 'fu-note', 'data-fu-suggested': '', text: `${t.suggested}: ${settingsLine(t, lang, suggested)}` }),
    h(doc, 'div', { class: 'fu-actions' }, [again])
  ]);
}
