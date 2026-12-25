// Mode switch and cards of the physical examination: "Free" leaves the panel
// as it is; "Guided" walks through the tour of the current lesion
// (exam-tour.js) one step at a time, each with two hints that open on demand;
// "Test yourself" plays a seeded run of hidden lesions (exam-quiz.js), takes a
// diagnosis and keeps the score. DOM only; the caller applies a tour step
// (onStep) or a quiz case (onCase) to the panels.

import { FINDINGS } from './exam-findings.js';
import { quizAnswer, quizComparison, quizLesion, quizNext, quizOptions, quizPublic, quizStart } from './exam-quiz.js';
import { tourFor } from './exam-tour.js';

export const GUIDE_TEXT = Object.freeze({
  tr: {
    mode: 'Çalışma biçimi', free: 'Serbest', guide: 'Rehberli tur', quiz: 'Kendini sına', step: (i, n) => `Adım ${i} / ${n}`,
    prev: 'Önceki', next: 'Sonraki', restart: 'Baştan başla', hint: i => `İpucu ${i}`, modes: 'Çalışma biçimi seçimi',
    caseOf: (i, n) => `Olgu ${i} / ${n}`, task: 'Lezyon gizli. Odakları, steteskop başlığını, pozisyonu, solunumu ve manevraları kullanarak muayene edin; sonra tanıyı seçin.',
    diagnosis: 'Tanı', choose: 'Tanı seçin', submit: 'Yanıtla', nextCase: 'Sonraki olgu', finish: 'Sonucu göster', again: 'Yeni tur',
    right: 'Doğru.', wrong: name => `Yanlış. Doğru yanıt: ${name}.`, score: (c, n) => `Skor: ${c} / ${n} doğru`,
    done: (c, n) => `Tur bitti: ${c} / ${n} doğru.`, compare: (m, n) => `Bu lezyonda model, ders kitabındaki ${n} manevra yanıtının ${m} tanesiyle uyumlu. Lezyon şimdi açık: kartı ve yanıt tablosunu inceleyin.`,
    stored: 'Skor yalnız bu oturumda tutulur; saklanmaz.'
  },
  en: {
    mode: 'Study mode', free: 'Free', guide: 'Guided tour', quiz: 'Test yourself', step: (i, n) => `Step ${i} of ${n}`,
    prev: 'Previous', next: 'Next', restart: 'Start again', hint: i => `Hint ${i}`, modes: 'Study mode choice',
    caseOf: (i, n) => `Case ${i} of ${n}`, task: 'The lesion is hidden. Examine with the sites, the chest piece, the position, the breathing and the maneuvers; then choose the diagnosis.',
    diagnosis: 'Diagnosis', choose: 'Choose a diagnosis', submit: 'Answer', nextCase: 'Next case', finish: 'Show the result', again: 'New run',
    right: 'Correct.', wrong: name => `Not correct. The answer is: ${name}.`, score: (c, n) => `Score: ${c} of ${n} correct`,
    done: (c, n) => `Run finished: ${c} of ${n} correct.`, compare: (m, n) => `For this lesion the model agrees with ${m} of the ${n} textbook maneuver responses. The lesion is now open: study the card and the response table.`,
    stored: 'The score is kept for this session only; it is not stored.'
  }
});
export const GUIDE_MODES = Object.freeze(['free', 'guide', 'quiz']);

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
const normLang = lang => (lang === 'en' ? 'en' : 'tr');

/**
 * @param {HTMLElement} mount
 * @param {{ lang?: 'tr'|'en', getLesion: () => string, onMode?: (mode: string) => void, onStep?: (step: object) => void,
 *   onCase?: (lesionId: string|null, info: { concealed: boolean }) => void, getSeed?: () => number, quizCount?: number }} deps
 *   onCase: the panels must play this lesion, hidden or (after the answer) open; null when the run is over
 */
export function createGuidePanel(mount, deps) {
  let lang = normLang(deps.lang), mode = 'free', lesionId = deps.getLesion(), index = 0, quiz = null;
  const root = el('section', 'exam-panel exam-guide');
  const row = el('div', 'exam-axis');
  const rowLabel = el('span', 'exam-axis-label');
  const choices = el('div', 'exam-choices');
  choices.setAttribute('role', 'group');
  const modeButtons = Object.fromEntries(GUIDE_MODES.map(id => {
    const b = el('button', 'exam-choice');
    b.type = 'button';
    b.dataset.guideMode = id;
    b.addEventListener('click', () => setMode(id));
    choices.append(b);
    return [id, b];
  }));
  row.append(rowLabel, choices);
  const card = el('div', 'exam-card exam-guide-card');
  card.setAttribute('aria-live', 'polite');
  const count = el('b', 'exam-guide-count');
  const text = el('p', 'exam-guide-text');
  const hints = [0, 1].map(() => { const d = el('details', 'exam-guide-hint'); d.append(el('summary'), el('p')); return d; });
  const nav = el('div', 'exam-choices');
  const button = (action, handler) => { const b = el('button', 'exam-choice'); b.type = 'button'; b.dataset.guideAction = action; b.addEventListener('click', handler); nav.append(b); return b; };
  const prev = button('prev', () => go(index - 1));
  const next = button('next', () => go(index + 1));
  const restart = button('restart', () => go(0));
  card.append(count, text, ...hints, nav);
  const quizCard = el('div', 'exam-card exam-quiz-card');
  const quizCount = el('b', 'exam-guide-count');
  const quizTask = el('p', 'exam-guide-text');
  const answerRow = el('div', 'exam-quiz-answer');
  const answerLabel = el('label', 'exam-axis-label');
  const answer = el('select', 'exam-select exam-quiz-select');
  answer.id = 'exam-quiz-answer';
  answerLabel.htmlFor = answer.id;
  const quizButton = (action, handler) => { const b = el('button', 'exam-choice'); b.type = 'button'; b.dataset.quizAction = action; b.addEventListener('click', handler); return b; };
  const submit = quizButton('submit', () => {
    if (!quiz || !answer.value || quizPublic(quiz).answered) return;
    quiz = quizAnswer(quiz, answer.value);
    render();
    deps.onCase?.(quizPublic(quiz).result.lesionId, { concealed: false });
  });
  const advance = quizButton('next', () => {
    if (quizPublic(quiz).finished) { startQuiz(); return; }
    quiz = quizNext(quiz);
    answer.value = '';
    render();
    deps.onCase?.(quizLesion(quiz), { concealed: true });
  });
  answerRow.append(answerLabel, answer, submit, advance);
  const feedback = el('p', 'exam-quiz-feedback');
  feedback.setAttribute('aria-live', 'polite');
  const score = el('p', 'exam-quiz-score');
  score.setAttribute('role', 'status');
  score.setAttribute('aria-live', 'polite');
  const stored = el('p', 'exam-note');
  quizCard.append(quizCount, quizTask, answerRow, feedback, score, stored);
  answer.addEventListener('change', () => { submit.disabled = !answer.value; });
  root.append(row, card, quizCard);
  mount.append(root);

  function startQuiz() {
    quiz = quizStart({ seed: deps.getSeed ? deps.getSeed() : Date.now(), count: deps.quizCount });
    answer.value = '';
    render();
    deps.onCase?.(quizLesion(quiz), { concealed: true });
  }

  function renderQuiz(T) {
    quizCard.hidden = mode !== 'quiz' || !quiz;
    if (quizCard.hidden) return;
    const view = quizPublic(quiz), chosen = answer.value;
    quizCount.textContent = T.caseOf(view.number, view.total);
    quizTask.textContent = T.task;
    answerLabel.textContent = T.diagnosis;
    const placeholder = el('option', '', T.choose);
    placeholder.value = '';
    answer.replaceChildren(placeholder, ...quizOptions(lang).map(o => { const node = el('option', '', o.label); node.value = o.id; return node; }));
    answer.value = view.answered ? view.result.answer : chosen;
    answer.disabled = view.answered;
    submit.textContent = T.submit;
    submit.hidden = view.answered;
    submit.disabled = !answer.value;
    advance.hidden = !view.answered;
    advance.textContent = view.finished ? T.again : view.number === view.total ? T.finish : T.nextCase;
    feedback.hidden = !view.answered;
    if (view.answered) {
      const rows = quizComparison(view.result.lesionId);
      const verdict = view.result.correct ? T.right : T.wrong(FINDINGS[view.result.lesionId].label[lang]);
      feedback.textContent = rows.length ? `${verdict} ${T.compare(rows.filter(row => row.match).length, rows.length)}` : verdict;
      feedback.dataset.correct = String(view.result.correct);
    }
    score.textContent = view.finished ? T.done(view.score.correct, view.score.total) : T.score(view.score.correct, view.score.answered);
    stored.textContent = T.stored;
  }

  const steps = () => tourFor(lesionId);

  function render() {
    const T = GUIDE_TEXT[lang], list = steps(), step = list[index];
    root.lang = lang;
    rowLabel.textContent = T.mode;
    choices.setAttribute('aria-label', T.modes);
    for (const id of GUIDE_MODES) {
      modeButtons[id].textContent = T[id];
      modeButtons[id].classList.toggle('is-active', id === mode);
      modeButtons[id].setAttribute('aria-pressed', String(id === mode));
    }
    renderQuiz(T);
    card.hidden = mode !== 'guide' || !step;
    if (card.hidden) return;
    count.textContent = T.step(index + 1, list.length);
    text.textContent = step.text[lang];
    hints.forEach((node, i) => {
      node.open = false;
      node.firstChild.textContent = T.hint(i + 1);
      node.lastChild.textContent = step.hints[lang][i];
    });
    for (const [node, key] of [[prev, 'prev'], [next, 'next'], [restart, 'restart']]) node.textContent = T[key];
    prev.disabled = index === 0;
    next.disabled = index >= list.length - 1;
  }

  /** Show step i of the tour and hand it to the caller. */
  function go(i) {
    const list = steps();
    if (!list.length) return;
    index = Math.max(0, Math.min(list.length - 1, i));
    render();
    deps.onStep?.(list[index]);
  }

  function setMode(next) {
    if (!GUIDE_MODES.includes(next) || next === mode) return mode;
    const previous = mode;
    mode = next;
    if (previous === 'quiz') quiz = null;
    deps.onMode?.(mode, previous);
    if (mode === 'guide') { lesionId = deps.getLesion(); go(0); } else if (mode === 'quiz') startQuiz(); else render();
    return mode;
  }

  render();
  return {
    element: root,
    getMode: () => mode,
    setMode,
    /** The step shown in guided mode, or null. */
    getStep: () => (mode === 'guide' ? steps()[index] || null : null),
    /** What may be shown of the quiz run (exam-quiz.js quizPublic), or null outside the quiz. */
    getQuiz: () => (quiz ? quizPublic(quiz) : null),
    go,
    /** Another lesion was chosen: its tour starts from the first step; the panels are left as they are. */
    setLesion(id) { if (id !== lesionId) { lesionId = id; index = 0; render(); } },
    setLanguage(next) { lang = normLang(next); render(); }
  };
}
