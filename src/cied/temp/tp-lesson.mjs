/** Lesson card of the temporary pacing simulator: case text, tasks, free practice and the question. */
import { h } from '../followup/fu-dom.mjs';
import { fill } from './tp-text.mjs';

/**
 * @param {Document} doc
 * @param {{ onAnswer: (i: number) => void, onFree: () => void, onRestart: () => void, onNext: () => void }} on
 */
export function createLesson(doc, on) {
  const title = h(doc, 'h3', { 'data-tp-case-title': true }), vignette = h(doc, 'p');
  const tasksTitle = h(doc, 'h4'), tasks = h(doc, 'ol', { class: 'tp-tasks', 'aria-live': 'polite' });
  const question = h(doc, 'div', { class: 'tp-question', 'data-tp-question': true });
  const button = (attr, handler) => { const b = h(doc, 'button', { type: 'button', [attr]: true }); b.addEventListener('click', handler); return b; };
  const free = button('data-tp-free', on.onFree), restart = button('data-tp-restart', on.onRestart);
  const element = h(doc, 'section', { class: 'tp-card tp-lesson' }, [
    h(doc, 'div', {}, [title, vignette, h(doc, 'div', { class: 'tp-actions' }, [restart, free])]),
    h(doc, 'div', {}, [tasksTitle, tasks]), question
  ]);

  function renderQuestion(session, answer, t, lang) {
    const { question: q, tasks: list } = session.scenario;
    question.hidden = session.done.length < list.length;
    if (question.hidden) return question.replaceChildren();
    const options = q.options.map((o, i) => {
      const state = answer === null ? null : i === q.answer ? 'right' : i === answer ? 'wrong' : null;
      const b = h(doc, 'button', { type: 'button', 'data-tp-option': i, 'data-state': state, disabled: answer !== null, text: o[lang] });
      b.addEventListener('click', () => on.onAnswer(i));
      return b;
    });
    const verdict = answer === q.answer ? t.right : fill(t.wrong, { a: q.options[q.answer][lang] });
    const next = h(doc, 'button', { type: 'button', class: 'tp-primary', 'data-tp-next': true, text: t.nextCase });
    next.addEventListener('click', on.onNext);
    question.replaceChildren(h(doc, 'h4', { text: t.question }), h(doc, 'p', { text: q.text[lang] }), h(doc, 'div', { class: 'tp-options' }, options),
      ...(answer === null ? [] : [h(doc, 'p', { class: 'tp-why', role: 'status', 'data-tp-why': true, text: `${verdict} ${q.why[lang]}` }), next]));
  }

  function render(session, answer, t, lang) {
    const { scenario, done } = session;
    title.textContent = scenario.title[lang]; vignette.textContent = scenario.vignette[lang];
    tasksTitle.textContent = t.tasks; restart.textContent = t.restart;
    free.textContent = session.free ? t.freeOn : t.free; free.disabled = session.free;
    tasks.replaceChildren(...scenario.tasks.map((task, i) => {
      const state = i < done.length ? 'done' : i === done.length ? 'now' : 'later';
      const tag = { done: t.taskDone, now: t.taskNow }[state];
      return h(doc, 'li', { 'data-tp-task': task.id, 'data-state': state }, [h(doc, 'span', { text: task.text[lang] }), tag ? h(doc, 'b', { text: tag }) : null]);
    }), ...(done.length === scenario.tasks.length ? [h(doc, 'li', { class: 'tp-all', text: t.allDone })] : []));
    renderQuestion(session, answer, t, lang);
  }
  return { element, render };
}
