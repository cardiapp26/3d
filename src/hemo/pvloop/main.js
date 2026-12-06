import { mountSiteHeader } from '../../site-header.js';
import { initialLanguage, rememberLanguage } from '../../entry-language.js';
import { linkToLastRoute } from '../../entry-route.js';
import { PVLOOP_SHELL_TEXT } from './pvloop-data.js';
import { createPvLoopStudio } from './pvloop-panel.js';
import './pvloop.css';

const params = new URLSearchParams(location.search);
let lang = ['tr', 'en'].includes(params.get('lang')) ? params.get('lang') : initialLanguage();
const mount = document.querySelector('[data-pvl-mount]');

function renderShell() {
  const text = PVLOOP_SHELL_TEXT[lang];
  document.documentElement.lang = lang;
  document.title = text.pageTitle;
  mountSiteHeader(document.querySelector('.site-header'), lang);
  linkToLastRoute(document);
}

const studio = mount ? createPvLoopStudio({
  mount,
  getLang: () => lang,
  onLangChange(next) {
    if (next === lang) return;
    lang = next;
    rememberLanguage(lang);
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
    renderShell();
  }
}) : null;

renderShell();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => studio?.destroy());
}
