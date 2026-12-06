import { mountSiteHeader } from '../../site-header.js';
import { initialLanguage, rememberLanguage } from '../../entry-language.js';
import { linkToLastRoute } from '../../entry-route.js';
import { createBifurcationPanel } from './bifurcation-panel.js';
import { SHELL_TEXT } from './bifurcation-data.js';
import '../angio-studio.css';
import './bifurcation.css';

const params = new URLSearchParams(location.search);
let lang = ['tr', 'en'].includes(params.get('lang')) ? params.get('lang') : initialLanguage();
const mount = document.querySelector('[data-bif-root]');
const panel = mount ? createBifurcationPanel({ mount, getLang: () => lang }) : null;

function renderShell() {
  const text = SHELL_TEXT[lang];
  document.documentElement.lang = lang;
  document.title = text.title;
  mountSiteHeader(document.querySelector('.site-header'), lang);
  linkToLastRoute(document);
  const footer = document.querySelector('[data-bif-disclaimer]');
  if (footer) footer.textContent = text.disclaimer;
  document.querySelectorAll('[data-bif-lang]').forEach((button) => {
    const active = button.dataset.bifLang === lang;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

document.querySelectorAll('[data-bif-lang]').forEach((button) =>
  button.addEventListener('click', () => {
    const next = button.dataset.bifLang;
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
    .catch((error) => console.warn('Bifurcation PCI offline cache unavailable', error));
}

window.coronaryBifurcation = panel;
