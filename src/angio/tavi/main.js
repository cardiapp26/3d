import { mountSiteHeader } from '../../site-header.js';
import { initialLanguage, rememberLanguage } from '../../entry-language.js';
import { linkToLastRoute } from '../../entry-route.js';
import { createTaviPanel } from './tavi-panel.js';
import { SHELL_TEXT } from './tavi-data.js';
import '../angio-studio.css';
import './tavi.css';

const params = new URLSearchParams(location.search);
let lang = ['tr', 'en'].includes(params.get('lang')) ? params.get('lang') : initialLanguage();
const mount = document.querySelector('[data-tavi-root]');
const panel = mount ? createTaviPanel({ mount, getLang: () => lang }) : null;

function renderShell() {
  const text = SHELL_TEXT[lang];
  document.documentElement.lang = lang;
  document.title = text.title;
  mountSiteHeader(document.querySelector('.site-header'), lang);
  linkToLastRoute(document);
  const footer = document.querySelector('[data-tavi-disclaimer]');
  if (footer) footer.textContent = text.disclaimer;
  document.querySelectorAll('[data-tavi-lang]').forEach((button) => {
    const active = button.dataset.taviLang === lang;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

document.querySelectorAll('[data-tavi-lang]').forEach((button) =>
  button.addEventListener('click', () => {
    const next = button.dataset.taviLang;
    if (next === lang) return;
    lang = next;
    rememberLanguage(lang);
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
    renderShell();
    panel?.render();
  })
);

renderShell();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('../../sw.js', { scope: '../../', updateViaCache: 'none' })
    .catch((error) => console.warn('TAVI Studio offline cache unavailable', error));
}

window.taviStudio = panel;
