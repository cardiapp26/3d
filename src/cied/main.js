// CIED page entry (cardiac implantable electronic devices): the shared Cardia header
// (site-header.js) with the language switch shared with the other pages, the CIED panel (grouped
// section menu beside the open section, cied-panel.js) and the site notice. The open section
// lives in the address (#/csp, #/followup?case=pm-003).
import './style.css';
import './csp/csp.css';
import './followup/followup.css';
import './temp/temp.css';
import { mountSiteHeader } from '../site-header.js';
import { createPersonalNotes } from '../personal-notes.js';
import { APP_TEXT, LANGS, resolveLang, viewFromHash, paramsFromHash } from './app-text.js';
import { createCiedPanel, CIED_VIEWS } from './cied-panel.js';
import { initialLanguage, rememberLanguage } from '../entry-language.js';
import { linkToLastRoute } from '../entry-route.js';
import { registerOffline } from './offline.js';

let lang = resolveLang(location.search, initialLanguage());
// Notes drawer (right edge), created once the header exists.
let notes = null;
const getLang = () => lang;

const langGroup = document.querySelector('[data-app-lang]');
const shortcuts = document.querySelector('[data-app-shortcuts]');
const disclaimer = document.querySelector('[data-app-disclaimer]');
const workspace = document.querySelector('[data-app-workspace]');

const panel = createCiedPanel(workspace, {
  getLang,
  initial: viewFromHash(location.hash, CIED_VIEWS),
  initialParams: paramsFromHash(location.hash),
  onSection: (id) => { history.replaceState(null, '', `#/${id}`); }
});
window.addEventListener('hashchange', () => panel.showView(viewFromHash(location.hash, CIED_VIEWS), paramsFromHash(location.hash)));

const langButtons = LANGS.map((id) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = id.toUpperCase();
  button.setAttribute('data-app-lang-option', id);
  button.addEventListener('click', () => setLang(id));
  langGroup.append(button);
  return button;
});

function renderShell() {
  const t = APP_TEXT[lang];
  document.documentElement.lang = lang;
  document.title = t.title;
  mountSiteHeader(document.querySelector('.site-header'), lang);
  notes?.refresh();
  linkToLastRoute(document);
  langGroup.setAttribute('aria-label', t.langLabel);
  for (const button of langButtons) button.setAttribute('aria-pressed', String(button.dataset.appLangOption === lang));
  shortcuts.textContent = t.shortcuts;
  disclaimer.textContent = t.disclaimer;
}

function setLang(next) {
  if (!LANGS.includes(next) || next === lang) return;
  lang = next;
  rememberLanguage(lang);
  renderShell();
  panel.setLanguage(lang);
}

// Space freezes or resumes the live sweep of the open section wherever the focus is, except in a
// field that takes text typing (a focused button or slider would otherwise take the key).
const TEXT_INPUT = 'textarea, input:is([type=text], [type=search], [type=password], [type=email], [type=url], :not([type])), [contenteditable=""], [contenteditable="true"]';
const isSpaceKey = (event) => event.code === 'Space' || event.key === ' ' || event.key === 'Spacebar';
const SPACE_TARGETS = Object.freeze({ csp: '[data-csp-play]', followup: '[data-fu-freeze]', temp: '[data-tp-play]' });
const spaceTarget = () => {
  const selector = SPACE_TARGETS[panel.getActiveView()];
  return selector ? panel.element.querySelector(selector) : null;
};
const spaceTargetFor = (event) => (isSpaceKey(event) && !event.target.closest?.(TEXT_INPUT) ? spaceTarget() : null);
document.addEventListener('keydown', (event) => {
  const target = spaceTargetFor(event);
  if (!target) return;
  event.preventDefault();
  if (!event.repeat) target.click();
}, true);
// A focused button or select clicks itself on key release; stop that so Space only plays or freezes.
document.addEventListener('keyup', (event) => { if (spaceTargetFor(event)) event.preventDefault(); }, true);

window.addEventListener('resize', () => panel.draw());

renderShell();
notes = createPersonalNotes({ getLang: () => lang });
window.addEventListener('load', () => { registerOffline(); });

/** Test hooks (browser tests). */
window.ciedLab = { panel, setLang, getLang };
