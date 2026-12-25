// Entry of the virtual coronary page (/angio/virtual/): shared header, language, page text, and
// the app (virtual-app.js).

import { mountSiteHeader } from '../../site-header.js';
import { initialLanguage, rememberLanguage } from '../../entry-language.js';
import { linkToLastRoute } from '../../entry-route.js';
import { createVirtualApp } from './virtual-app.js';
import { textOf } from './virtual-text.js';
import '../angio-studio.css';
import './virtual.css';

const params = new URLSearchParams(location.search);
let lang = ['tr', 'en'].includes(params.get('lang')) ? params.get('lang') : initialLanguage();
const mount = document.querySelector('[data-vc-root]');
const app = mount ? createVirtualApp({ mount, getLang: () => lang }) : null;

function setText(selector, text) {
  const el = document.querySelector(selector);
  if (el) el.textContent = text;
}

function renderShell() {
  const tx = textOf(lang);
  document.documentElement.lang = lang;
  document.title = tx.title;
  mountSiteHeader(document.querySelector('.site-header'), lang);
  linkToLastRoute(document);
  setText('[data-vc-disclaimer]', tx.disclaimer);
  setText('[data-vc-disclaimer-inline]', tx.disclaimer);
  setText('[data-vc-heading]', tx.heading);
  setText('[data-vc-lead]', tx.lead);
  setText('[data-vc-cap3d]', tx.view3d);
  setText('[data-vc-capcine]', tx.viewCine);
  document.querySelectorAll('[data-vc-lang]').forEach((button) => {
    const active = button.dataset.vcLang === lang;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

document.querySelectorAll('[data-vc-lang]').forEach((button) =>
  button.addEventListener('click', () => {
    const next = button.dataset.vcLang;
    if (next === lang) return;
    lang = next;
    rememberLanguage(lang);
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
    renderShell();
    app?.render();
  })
);

renderShell();
// Test and debugging hook: read-only snapshot of the page state and frame timing.
window.__virtualCoronary = Object.freeze({ debug: () => app?.debug() });
window.addEventListener('beforeunload', () => app?.destroy());
