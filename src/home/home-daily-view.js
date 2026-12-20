// "Case of the day" block of the welcome page: markup and behaviour. The case lists load after
// first paint (home-daily-sources.js), so the block first shows a quiet placeholder of fixed
// height; if loading fails the block removes itself and the rest of the page is unaffected.

import './home-daily.css';
import { DAILY_TEXT } from './home-daily-text.js';
import { dailyItems, randomExercise } from './home-daily.js';
import { loadDailySources, currentProgress } from './home-daily-sources.js';

const DATE_LOCALES = Object.freeze({ tr: 'tr-TR', en: 'en-GB' });
const DATE_FORMAT = Object.freeze({ day: 'numeric', month: 'long', year: 'numeric' });

let status = 'idle'; // 'idle' | 'loading' | 'ready' | 'failed'
let sources = null;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pick = (o, lang) => o[lang === 'en' ? 'en' : 'tr'];

function markHtml(score, lang) {
  if (score === undefined) return '<span class="home-daily-done" data-home-done hidden></span>';
  const percent = lang === 'en' ? `${score}%` : `%${score}`;
  const text = `${pick(DAILY_TEXT.done, lang)} · ${pick(DAILY_TEXT.best, lang)} ${percent}`;
  return `<span class="home-daily-done" data-home-done><span aria-hidden="true">✓ </span>${esc(text)}</span>`;
}

function itemHtml(item, marks, lang) {
  const level = item.difficulty;
  const levelHtml = level
    ? `<span class="home-daily-level" data-level="${level}"><span class="home-sr">${esc(pick(DAILY_TEXT.difficultyLabel, lang))}: </span>${esc(pick(DAILY_TEXT.difficulty[level], lang))}</span>`
    : '';
  const idText = item.kind === 'quick' ? '' : ` · ${item.id}`;
  return `
    <a class="home-daily-card" href="${esc(item.href)}" data-home-daily-item="${item.kind}" data-case-id="${esc(item.id)}">
      <span class="home-daily-top"><span class="home-daily-kicker">${esc(pick(item.kicker, lang))}</span>${levelHtml}</span>
      <span class="home-daily-name">${esc(pick(item.title, lang))}${esc(idText)}</span>
      <span class="home-daily-task">${esc(pick(item.task, lang))}</span>
      <span class="home-daily-foot">${markHtml(marks[item.id], lang)}<span class="home-daily-go">${esc(pick(DAILY_TEXT.start, lang))} <span aria-hidden="true">→</span></span></span>
    </a>`;
}

function headHtml(lang, date, withButton) {
  const day = date.toLocaleDateString(DATE_LOCALES[lang === 'en' ? 'en' : 'tr'], DATE_FORMAT);
  const button = withButton
    ? `<button type="button" class="home-daily-random" data-home-random title="${esc(pick(DAILY_TEXT.randomHint, lang))}">${esc(pick(DAILY_TEXT.random, lang))} <span aria-hidden="true">↻</span></button>`
    : '';
  return `
    <div class="home-daily-head">
      <div>
        <h2 id="home-daily-title">${esc(pick(DAILY_TEXT.title, lang))} <time class="home-daily-date" datetime="${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}">${esc(day)}</time></h2>
        <p>${esc(pick(DAILY_TEXT.lead, lang))}</p>
      </div>
      ${button}
    </div>`;
}

/**
 * Markup of the block for the current state (placeholder, cards, or nothing after a failed load).
 * @param {string} lang 'tr' or 'en'
 * @param {Date} [date]
 * @returns {string}
 */
export function dailySectionHtml(lang, date = new Date()) {
  if (status === 'failed') return '';
  const open = `<section class="home-daily" id="home-daily" data-home-daily aria-labelledby="home-daily-title"`;
  if (status !== 'ready') {
    return `${open} aria-busy="true">${headHtml(lang, date, false)}<p class="home-daily-loading" role="status">${esc(pick(DAILY_TEXT.loading, lang))}</p></section>`;
  }
  const items = dailyItems(date, sources);
  const marks = currentProgress(items, sources);
  return `${open}>${headHtml(lang, date, true)}<div class="home-daily-grid">${items.map((i) => itemHtml(i, marks, lang)).join('')}</div></section>`;
}

function whenIdle(fn) {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 1500 });
  else setTimeout(fn, 200);
}

function bindRandom(root) {
  root.querySelector('[data-home-random]')?.addEventListener('click', () => {
    location.assign(randomExercise(sources).href);
  });
}

function replaceSection(root, getLang) {
  const section = root.querySelector('[data-home-daily]');
  if (!section) return;
  section.outerHTML = dailySectionHtml(getLang());
  bindRandom(root);
}

/**
 * Hooks the block into the rendered page: binds the random button and, once, loads the case lists.
 * @param {HTMLElement} root the welcome page root
 * @param {() => string} getLang returns the current language, so a late load matches a later toggle
 */
export function mountDaily(root, getLang) {
  bindRandom(root);
  if (status !== 'idle') return;
  status = 'loading';
  whenIdle(() => {
    loadDailySources()
      .then((loaded) => { sources = loaded; status = 'ready'; })
      .catch(() => { status = 'failed'; })
      .finally(() => replaceSection(root, getLang));
  });
}
