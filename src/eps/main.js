// EPS laboratory entry: the shared Cardia header (site-header.js) with the
// language switch (shared with the 3D page), the EP panel
// (Diagnosis / Maneuvers / Treatment lessons, the live recording
// workstation, activation mapping, pace mapping, the electrogram basics,
// SVT, WPW and VES localization, ep-panel.js) and the
// site notice. The open tab lives in the address (#/live, #/diagnosis,
// #/maneuver, #/treatment, #/mapping, #/pacemap, #/basics, #/stdeps, #/svt, #/wpw, #/ves, #/conduction); #/clip/<id> opens
// one recording (the 3D ablation lesson links to its clips this way).
import './style.css';
import { mountSiteHeader } from '../site-header.js';
import { createPersonalNotes } from '../personal-notes.js';
import './lesson.css';
import './ves-loc.css';
import './recording.css';
import './conduction.css';
import './eam3d.css';
import './eam3d-rf.css';
import './bench.css';
import { APP_TEXT, LANGS, resolveLang, viewFromHash, clipFromHash } from './app-text.js';
import { createEpPanel, EP_VIEWS } from './ep-panel.js';
import { initialLanguage, rememberLanguage } from '../entry-language.js';
import { linkToLastRoute } from '../entry-route.js';
import { registerOffline } from './offline.js';
import { movedSectionHref } from './moved-sections.js';

// Sections that moved to another page (CSP / LBBAP went to the CIED page): old links and
// bookmarks land there before anything is built here.
const moved = movedSectionHref(location.hash, location.search);
if (moved) location.replace(moved);

let lang = resolveLang(location.search, initialLanguage());
// Notes drawer (right edge), created once the header exists.
let notes = null;
const getLang = () => lang;

const langGroup = document.querySelector('[data-app-lang]');
const shortcuts = document.querySelector('[data-app-shortcuts]');
const disclaimer = document.querySelector('[data-app-disclaimer]');
const workspace = document.querySelector('[data-app-workspace]');

const panel = createEpPanel(workspace, {
  getLang,
  initial: clipFromHash(location.hash) ? 'treatment' : viewFromHash(location.hash, EP_VIEWS),
  onSection: (id) => { history.replaceState(null, '', `#/${id}`); }
});
const live = panel.live;

/** Open the tab or the recording the address names (an unknown clip leaves the lessons open). */
function followHash() {
  const away = movedSectionHref(location.hash, location.search);
  if (away) { location.replace(away); return; }
  const clip = clipFromHash(location.hash);
  if (!clip) { panel.showView(viewFromHash(location.hash, EP_VIEWS)); return; }
  panel.showView(panel.getActiveView() === 'live' ? 'treatment' : panel.getActiveView());
  panel.setScenario(clip);
}
followHash();
window.addEventListener('hashchange', followHash);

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

// Space freezes or resumes the live sweep, and plays or pauses the AF map or
// the follow-the-impulse heart of a lesson strip, wherever the focus is, except in a field that takes text typing. A
// focused button, select dropdown (speed, rate, case, site) or slider
// (after a click on Run, Calipers, the time slider ...) would otherwise take the key.
const TEXT_INPUT = 'textarea, input:is([type=text], [type=search], [type=password], [type=email], [type=url], :not([type])), [contenteditable=""], [contenteditable="true"]';
const isSpaceKey = (event) => event.code === 'Space' || event.key === ' ' || event.key === 'Spacebar';

/** The play / freeze control Space presses in the open view, or null. */
function spaceTarget() {
  const view = panel.getActiveView();
  if (view === 'live' || (!live.element.hidden && live.element.offsetParent !== null)) {
    return live.element.querySelector('[data-ep-live-run]');
  }
  if (view === 'recording') return panel.recording.element.querySelector('[data-recording-play]');
  if (view === 'conduction') return panel.conduction.element.querySelector('[data-cond-play]');
  // 3D map: RF on the ablation card, otherwise the run / freeze button.
  if (view === 'eam3d') return panel.eam3d.spaceTarget?.() || panel.eam3d.element.querySelector('[data-eam3d-run]');
  if (view === 'afmap') {
    const play = panel.afmap.element.querySelector('[data-afmap-play]');
    return play && !play.parentElement?.hidden ? play : null;
  }
  // Lesson and SVT strips: the follow-the-impulse heart plays or pauses (its cursor runs on the
  // strip, also in full screen), whatever button was clicked last.
  return [...document.querySelectorAll('[data-impulse-play]')].find((b) => b.offsetParent !== null && !b.disabled) || null;
}
const spaceTargetFor = (event) => (isSpaceKey(event) && !event.target.closest?.(TEXT_INPUT) ? spaceTarget() : null);
document.addEventListener('keydown', (event) => {
  const target = spaceTargetFor(event);
  if (!target) return;
  event.preventDefault();
  if (!event.repeat) target.click();
}, true);
// A focused button or select clicks itself on key release; stop that so Space only plays or freezes.
document.addEventListener('keyup', (event) => { if (spaceTargetFor(event)) event.preventDefault(); }, true);

// Strips are redrawn when the window changes size (a frozen sweep included).
window.addEventListener('resize', () => { if (panel.getActiveView() === 'live') live.render(); else panel.draw(); });

renderShell();
notes = createPersonalNotes({ getLang: () => lang });
window.addEventListener('load', () => { registerOffline(); });

/** Test hooks (browser tests). */
window.epsLab = { panel, live, setLang, getLang };
