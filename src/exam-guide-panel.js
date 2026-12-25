// Mode switch and step card of the physical examination: "Free" leaves the
// panel as it is, "Guided" walks through the tour of the current lesion
// (exam-tour.js) one step at a time, each with two hints that open on demand.
// DOM only; the caller applies a step to the panels (onStep).

import { tourFor } from './exam-tour.js';

export const GUIDE_TEXT = Object.freeze({
  tr: {
    mode: 'Çalışma biçimi', free: 'Serbest', guide: 'Rehberli tur', step: (i, n) => `Adım ${i} / ${n}`,
    prev: 'Önceki', next: 'Sonraki', restart: 'Baştan başla', hint: i => `İpucu ${i}`, modes: 'Çalışma biçimi seçimi'
  },
  en: {
    mode: 'Study mode', free: 'Free', guide: 'Guided tour', step: (i, n) => `Step ${i} of ${n}`,
    prev: 'Previous', next: 'Next', restart: 'Start again', hint: i => `Hint ${i}`, modes: 'Study mode choice'
  }
});
export const GUIDE_MODES = Object.freeze(['free', 'guide']);

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
const normLang = lang => (lang === 'en' ? 'en' : 'tr');

/**
 * @param {HTMLElement} mount
 * @param {{ lang?: 'tr'|'en', getLesion: () => string, onMode?: (mode: string) => void, onStep?: (step: object) => void }} deps
 */
export function createGuidePanel(mount, deps) {
  let lang = normLang(deps.lang), mode = 'free', lesionId = deps.getLesion(), index = 0;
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
  root.append(row, card);
  mount.append(root);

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
    mode = next;
    deps.onMode?.(mode);
    if (mode === 'guide') { lesionId = deps.getLesion(); go(0); } else render();
    return mode;
  }

  render();
  return {
    element: root,
    getMode: () => mode,
    setMode,
    /** The step shown in guided mode, or null. */
    getStep: () => (mode === 'guide' ? steps()[index] || null : null),
    go,
    /** Another lesion was chosen: its tour starts from the first step; the panels are left as they are. */
    setLesion(id) { if (id !== lesionId) { lesionId = id; index = 0; render(); } },
    setLanguage(next) { lang = normLang(next); render(); }
  };
}
