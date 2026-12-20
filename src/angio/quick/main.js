// Entry of the quick angio page (/angio/quick/): shared header, language and the app.

import { mountSiteHeader } from '../../site-header.js';
import { initialLanguage, rememberLanguage } from '../../entry-language.js';
import { linkToLastRoute } from '../../entry-route.js';
import { createQuickApp } from './quick-app.js';
import { parseQuickParams } from './quick-url.js';
import { loadStats } from './quick-store.js';
import { textOf } from './quick-text.js';
import '../angio-studio.css';
import './quick.css';

const params = parseQuickParams(location.search, { storedLevel: loadStats().lastLevel });
let lang = params.lang || initialLanguage();
const mount = document.querySelector('[data-qa-root]');
const app = mount ? createQuickApp({ mount, getLang: () => lang, start: params }) : null;

function renderShell() {
  const tx = textOf(lang);
  document.documentElement.lang = lang;
  document.title = tx.title;
  mountSiteHeader(document.querySelector('.site-header'), lang);
  linkToLastRoute(document);
  const footer = document.querySelector('[data-qa-disclaimer]');
  if (footer) footer.textContent = tx.disclaimer;
  document.querySelectorAll('[data-qa-lang]').forEach(button => {
    const active = button.dataset.qaLang === lang;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

document.querySelectorAll('[data-qa-lang]').forEach(button =>
  button.addEventListener('click', () => {
    const next = button.dataset.qaLang;
    if (next === lang) return;
    lang = next;
    rememberLanguage(lang);
    renderShell();
    app?.render();
  })
);

renderShell();
// Test and debugging hook: read-only snapshot of the page state (the answer only after "Check").
window.__angioQuick = Object.freeze({ debug: () => app?.debug() });
window.addEventListener('beforeunload', () => app?.destroy());
