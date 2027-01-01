import { createSeptalDefectsPanel } from './septal-defects-panel.js';
import { createPanelShell } from './panel-shell.js';
import { createPersonalNotes } from './personal-notes.js';
import { createHeaderTabs } from './header-tabs.js';
import { mountSiteHeader, setSiteHeaderLanguage } from './site-header.js';
import { createQuickSearch, rememberMode, normalizeSearch } from './quick-search.js';
import { createPractice } from './practice.js';
import { DEFECT_TYPES } from './septal-defects-data.js';
import * as THREE from 'three';
import './style.css';
import {createHeart} from './heart.js';
import {structures,rawStructures,rawLessons,uiTranslations,lessons,setContentLanguage,getContentLanguage,hasExplicitLanguageChoice,getTranslation,getUiModes,getAngioDescription} from './content.js';
import { fetchCountryCode, languageForCountry } from './entry-language.js';
import { createEpsHandoff, LESSON_CLIPS } from './eps-link.js';
import {LESSON_TISSUE_OPACITY} from './layer-defaults.js';
import {drawEcgTrace, formatValveSync, ecgPhaseAt} from './ecg-trace.js';
import {drawWiggers, formatCycleTiming, wiggersPhaseAt, profileFromStations} from './wiggers.js';
import { createHemoMode } from './hemo-mode.js';
import { createExamMode } from './exam-mode.js';
import { createEchoMode } from './echo-mode.js';
import { createKochSpPanel } from './koch-sp-panel.js';
import { createTransseptalSimulator, SIMULATOR_HASH } from './transseptal-simulator.js';
import { createTransseptalGuide } from './transseptal-guide.js';
import {initUpdater, updateUpdaterLanguage} from './updater.js';
import { createMyofibrePanel } from './myofibre-panel.js';
import { CHAMBER_MODES, chamberMode, inChamberMode } from './chamber-modes.js';
import { createRvotSectionPanel } from './rvot-section-panel.js';
import { createRvFigure2Panel } from './rv-figure2-panel.js';
import { createRvFigure3Panel } from './rv-figure3-panel.js';
// Assigned once the RV tools exist; translations may run earlier.
let rvotSectionPanel = null, rvFigure2Panel = null, rvFigure3Panel = null;
import { rememberRoute as rememberAnyRoute } from './entry-route.js';
import { CARDIA_PAGES, currentPageId, modeHref } from './cardia-pages.js';

const examLanguage = currentPageId()==='exam' && new URLSearchParams(location.search).get('lang');
if (['tr','en'].includes(examLanguage)) setContentLanguage(examLanguage);
document.documentElement.lang = getContentLanguage();

// Mode list grouped by learning domain: each page hosts its own groups
// (cardia-pages.js); a mode hosted on another page opens that page. Mode
// numbers follow this page's displayed order; keys 1-9 open modes 01-09.
const MODE_GROUPS = CARDIA_PAGES[currentPageId()].groups;
const HOME_MODE = MODE_GROUPS[0][1][0];
const hostsMode = id => MODE_GROUPS.some(([, ids]) => ids.includes(id));
// Other modules' "3D Anatomy" links reopen the last anatomy route; lesson pages keep their own.
const rememberRoute = hash => { if (currentPageId() === 'anatomy') rememberAnyRoute(hash); };
// Title with the named side branch under the pointer (coronary branches).
const withBranch = (title, branch) => (branch ? `${title} · ${branch[getContentLanguage()] || branch.en}` : title);

// TTE and TEE are one echo module; the mode fixes the modality.
const ECHO_MODALITY = { echo: 'tte', tee: 'tee', ice: 'ice' };
const modes = MODE_GROUPS.flatMap(([, ids]) => ids).map((id, i) => [id, String(i + 1).padStart(2, '0')]);
const MODE_KEYS = 9;
// Modes whose lesson steps appear as menu entries under the mode itself.
// true lists every step; a function picks the steps that open a chapter
// (`menuLabel`: physical examination, hemodynamics).
const MODE_SUBSTEPS = { ablation: true, cath: step => Boolean(step.menuLabel), exam: step => Boolean(step.menuLabel) };
// Modes whose whole step list lives in the menu: each chapter entry opens to its own
// steps, and the lesson panel shows only the open step.
const MENU_STEP_LISTS = new Set(['exam', 'cath']);
const menuLeafTitle = (st, i) => `${i + 1}. ${st.title}`;

// Right-panel tabs and phone sheets; created once the panels exist.
let panelShell = null;
// Header mode menus and the Layers / Tools drawer (tablet and desktop).
let headerTabs = null;
// Explore / Learn / Test yourself loop; created with the panel shell.
let practice = null;

// Left-panel tools of a single-chamber mode: focus buttons and the wall section slider.
function chamberToolsMarkup(id, { chamber, focus, regions }) {
  const wallKey = `wall${chamber[0].toUpperCase()}${chamber.slice(1)}`;
  return `<section id="${id}-tools" class="chamber-tools" data-chamber-mode="${id}" hidden>
      ${focus.map(([target, key]) => `<button data-chamber-focus="${target}" data-i18n="${key}">${getTranslation(key)}</button>`).join('')}
      ${id === 'ra' ? `<label class="layer"><i style="background:#eadbc8"></i><span data-i18n="raChiariOptional">${getTranslation('raChiariOptional')}</span><input type="checkbox" data-chiari-network></label>` : ''}
      ${regions ? `<label class="layer"><i style="background:linear-gradient(90deg,#e06666,#f1c232,#6fa8dc)"></i><span data-i18n="ventricleRegions">${getTranslation('ventricleRegions')}</span><input type="checkbox" data-ventricle-regions checked></label>` : ''}
      ${id === 'rv' ? '<div data-rvot-section-slot></div>' : ''}
      <label class="slider-label"><span data-i18n="${wallKey}">${getTranslation(wallKey)}</span><output id="${id}-cut-${chamber}">0%</output></label><input data-chamber-wall="${chamber}" aria-label="${chamber.toUpperCase()} wall section" type="range" min="0" max="80" value="0">
    </section>`;
}

function resetChamberWalls() {
  document.querySelectorAll('[data-chamber-wall]').forEach(input => {
    input.value = 0;
    const out = input.closest('.chamber-tools')?.querySelector('output');
    if (out) out.textContent = '0%';
  });
}

function renderModeNav() {
  const localNumber = new Map(modes);
  const byId = new Map(getUiModes().map(([id, , t]) => [id, [id, localNumber.get(id), t]]));
  // Only modes 01-09 have a single-key shortcut.
  const button = ([id, n, t]) => `<button class="mode ${id === HOME_MODE ? 'active' : ''}" data-mode="${id}"><span>${n}</span><span class="mode-label">${t}</span> ${Number(n) <= MODE_KEYS ? `<kbd class="mode-kbd">${Number(n)}</kbd>` : ''}<b>↗</b></button>`;
  // Each group is a header tab with a drop-down menu; on phones the tab hides
  // and the label heads the list in the Modes sheet.
  // Lesson steps listed directly in the menu, under their mode (the EP
  // group lists the electrophysiological anatomy chapters).
  const subSteps = id => {
    const pick = MODE_SUBSTEPS[id];
    if (!pick) return '';
    const steps = lessons[id]?.steps || [];
    const nested = MENU_STEP_LISTS.has(id);
    return steps.map((st, i) => {
      const chapter = pick === true || pick(st)
        ? `<button class="mode mode-substep" data-mode="${id}" data-mode-step="${i}"${nested ? ' aria-expanded="false"' : ''}><span class="mode-substep-name">${st.menuLabel || st.title}</span></button>` : '';
      const leaf = nested
        ? `<button class="mode mode-substep mode-leaf" data-mode="${id}" data-mode-step="${i}" data-mode-chapter="${sectionHeadOf(steps, i)}" hidden><span class="mode-substep-name">${menuLeafTitle(st, i)}</span></button>` : '';
      return chapter + leaf;
    }).join('');
  };
  const group = ([key, ids]) => `<div class="mode-group" data-mode-group="${key}">
      <button type="button" class="mode-group-tab" aria-haspopup="true" aria-expanded="false" aria-controls="menu-${key}"><span class="mode-group-name" data-i18n="${key}">${getTranslation(key)}</span><span class="mode-group-current"></span><span class="mode-group-caret" aria-hidden="true">▾</span></button>
      <div class="mode-group-label" data-i18n="${key}">${getTranslation(key)}</div>
      <div class="mode-group-menu" id="menu-${key}">${ids.filter(id => byId.has(id)).map(id => button(byId.get(id)) + subSteps(id)).join('')}</div>
    </div>`;
  return MODE_GROUPS.map(group).join('');
}
function layerRow(id, key, color, checked = true) {
  return `<label class="layer"><i style="background:${color}"></i><span data-i18n="${key}">${getTranslation(key)}</span><input type="checkbox" data-layer="${id}"${checked ? ' checked' : ''}></label>`;
}
// A layer with substructures: the disclosure button opens the list, the
// checkbox toggles visibility; both are separate controls.
function layerGroup(id, color, children) {
  const subId = `layer-sub-${id}`;
  return `<div class="layer-group" data-group="${id}">
      <div class="layer layer-group-head"><button type="button" class="group-toggle" aria-expanded="false" aria-controls="${subId}" title="${getTranslation('groupToggle')}"><span class="group-caret" aria-hidden="true">▸</span><i style="background:${color}"></i><span data-i18n="${id}">${getTranslation(id)}</span><small class="group-count" data-group-count="${id}">${children.length}/${children.length}</small></button><input type="checkbox" data-layer="${id}" checked aria-label="${getTranslation(id)}"></div>
      <div class="layer-subgroup" id="${subId}" hidden>${children.map(([cid, key, c]) => `<label class="layer sublayer"><i style="background:${c}"></i><span data-i18n="${key}">${getTranslation(key)}</span><input type="checkbox" data-layer="${cid}" checked></label>`).join('')}</div>
    </div>`;
}

// Short dock labels on narrow screens so the views and tools fit without scrolling.
// Oblique projections (RAO, LAO, Spider and the rest) live in the C-arm panel; R/L/S still reach them.
const VIEW_SHORT = { anterior: 'Ant', posterior: 'Post' };
const app = document.querySelector('#app');
app.innerHTML = `
<header class="site-header" data-site-page="${currentPageId()}">
  <div class="site-header-actions">
    <div id="header-search" class="header-search"></div>
    <button id="lang-btn" class="lang-btn site-lang-toggle" data-lang="${getContentLanguage()}" title="Dili değiştir / Switch language">${getContentLanguage().toUpperCase()}</button>
    <button id="header-update-btn" class="header-update-btn" title="Güncellemeleri denetle / Check for updates">
      <span class="update-btn-icon">↺</span>
      <span class="update-label" data-i18n="updateBtn">${getTranslation('updateBtn')}</span>
      <span id="header-update-dot" class="update-dot" style="display:none;"></span>
    </button>
    <button id="shortcuts-btn" title="Keyboard shortcuts (?)"><span data-i18n="shortcutsBtn">${getTranslation('shortcutsBtn')}</span> <kbd>?</kbd></button>
    <button id="sources"><span data-i18n="referencesBtn">${getTranslation('referencesBtn')}</span></button>
  </div>
</header>
<div id="header-tabs" class="header-tabs" role="toolbar">
  <nav id="mode-nav" aria-label="Learning modes">${renderModeNav()}</nav>
  <div class="drawer-tabs">
    <button type="button" class="ts-open" hidden></button>
    <button type="button" class="drawer-tab" data-drawer="layers" aria-expanded="false" aria-controls="mobile-aside-sheet"><span class="drawer-tab-icon" aria-hidden="true">◧</span><span class="drawer-tab-label"></span></button>
    <button type="button" class="drawer-tab" data-drawer="tools" aria-expanded="false" aria-controls="mobile-aside-sheet" hidden><span class="drawer-tab-icon" aria-hidden="true">⚒</span><span class="drawer-tab-label"></span></button>
  </div>
</div>
<div class="workspace">
  <aside id="mobile-aside-sheet">
    <div id="aside-search" class="aside-search"></div>
    <section id="defect-tools" hidden></section>
    ${Object.entries(CHAMBER_MODES).map(([id, c]) => chamberToolsMarkup(id, c)).join('')}
    <section id="ep-tools" class="ep-tools" hidden>
      <div class="section-heading"><span data-i18n="epToolsHeading">${getTranslation('epToolsHeading')}</span></div>
      <div class="ep-view-row">${[['koch_rao','RAO 30'],['koch_lao','LAO 45']].map(([id,t])=>`<button type="button" data-ep-view="${id}" aria-pressed="false">Koch · ${t}</button>`).join('')}</div>
      ${[['his','epHisCath','#d946ef',true],['cs','epCsCath','#3b82f6',true],['lesions','epLesions','#ff3b30',false]].map(([id,key,color,on])=>`<label class="layer"><i style="background:${color}"></i><span data-i18n="${key}">${getTranslation(key)}</span><input type="checkbox" data-ep-optional="${id}"${on?' checked':''}></label>`).join('')}
      <p class="ep-note" data-i18n="epNote">${getTranslation('epNote')}</p>
    </section>
    <section id="layers">
      <div class="section-heading"><span data-i18n="layersHeading">${getTranslation('layersHeading')}</span></div>
      ${layerGroup('chambers', '#c76260', [['lv','layerLv','#9b3238'],['rv','layerRv','#a43d42'],['la','layerLa','#b55157'],['ra','layerRa','#aa484e'],['laa','layerLaa','#d9a066']])}
      <details class="wall-tools"><summary data-i18n="wallToolsSummary">${getTranslation('wallToolsSummary')}</summary>
      ${[['rv','wallRv'],['lv','wallLv'],['la','wallLa'],['ra','wallRa']].map(([id,key])=>`<label for="wall-${id}"><span data-i18n="${key}">${getTranslation(key)}</span><output id="wall-value-${id}">${getTranslation('wallClosed')}</output></label><input id="wall-${id}" data-wall="${id}" aria-label="${getTranslation(key)}" type="range" min="0" max="80" value="0">`).join('')}
      <button id="restore-walls" data-i18n="restoreWalls">${getTranslation('restoreWalls')}</button></details>
      ${layerRow('vessels', 'vessels', '#729fca')}
      ${layerRow('coronaries', 'coronaries', '#ebba70')}
      ${layerGroup('veins', '#5187a0', [['cs','layerCs','#5187a0'],['gcv','layerGcv','#679db2'],['mcv','layerMcv','#679db2'],['piv','layerPiv','#679db2'],['pv','layerPv','#b9827a'],['svc','layerSvc','#62889c'],['ivc','layerIvc','#62889c']])}
      ${layerRow('conduction', 'conduction', '#f5df76')}
      ${layerRow('bachmann', 'layerBachmann', '#f6b64b')}
      ${layerGroup('icns', '#38bdf8', [['vrasgp','layerVrasgp','#3b82f6'],['vlasgp','layerVlasgp','#22c55e'],['ldsgp','layerLdsgp','#ef4444'],['mdsgp','layerMdsgp','#f97316'],['drasgp','layerDrasgp','#ec4899'],['rcsgp','layerRcsgp','#d946ef'],['lcsgp','layerLcsgp','#b45309'],['rsgp','layerRsgp','#eab308'],['pisgp','layerPisgp','#06b6d4']])}
      ${layerGroup('valves', '#d6c7bc', [['aortic-valve','layerAorticValve','#d9c5a8'],['mitral','layerMitral','#e2d5c4'],['mitral-posterior','layerMitralPost','#efe6d8'],['mitral-anterior','layerMitralAnt','#f4efe4'],['tricuspid','layerTricuspid','#e2d5c4'],['tricuspid-septal','layerTvSeptal','#efe6d8'],['tricuspid-inferior','layerTvInferior','#efe6d8'],['tricuspid-anterior','layerTvAnterior','#f4efe4'],['mitral-annulus','layerMitralAnnulus','#f5f3ea'],['tricuspid-annulus','layerTricuspidAnnulus','#f5f3ea'],['pulmonary-valve','layerPulmonaryValve','#e2d5c4'],['papillary','layerPapillary','#b57368']])}
      ${layerRow('flow', 'layerFlow', '#e74c3c', false)}
      <details class="layer-advanced"><summary data-i18n="advancedLayers">${getTranslation('advancedLayers')}</summary>
      ${layerRow('pa-faint', 'layerPaFaint', '#9fc2d0', false)}
      ${layerRow('diaphragm', 'layerDiaphragm', '#c98f76')}
      ${layerRow('phrenic', 'layerPhrenic', '#e8e29a', false)}
      ${layerRow('vertebrae', 'layerVertebrae', '#bdb7ac')}
      </details>
      <div class="coronary-tools"><div class="section-heading" data-i18n="coronaryToolsHeading">${getTranslation('coronaryToolsHeading')}</div><label for="coronary-system"><span data-i18n="coronarySystemLabel">${getTranslation('coronarySystemLabel')}</span></label><select id="coronary-system">${[['all','coronaryAll'],['both','coronaryBoth'],['left','coronaryLeft'],['right','coronaryRight']].map(([v,k])=>`<option value="${v}" data-i18n="${k}">${getTranslation(k)}</option>`).join('')}</select><label class="layer"><input id="root-window" type="checkbox"> <span data-i18n="rootWindowLabel">${getTranslation('rootWindowLabel')}</span></label></div>
      <div id="transseptal-layers" class="transseptal-tools" hidden>
        <div class="section-heading" data-i18n="tsCathHeading">${getTranslation('tsCathHeading')}</div>
        <label class="layer"><i style="background:#3aa0ff"></i><span data-i18n="tsCathPigtail">${getTranslation('tsCathPigtail')}</span><input type="checkbox" data-ts-cath="pigtail" checked></label>
        <label class="layer"><i style="background:#2a66d8"></i><span data-i18n="tsCathCs">${getTranslation('tsCathCs')}</span><input type="checkbox" data-ts-cath="cs" checked></label>
        <label class="layer"><i style="background:#52b788"></i><span data-i18n="tsCathSheath">${getTranslation('tsCathSheath')}</span><input type="checkbox" data-ts-cath="sheath" checked></label>
        <label class="layer"><i style="background:#f4a261"></i><span data-i18n="tsCathWire">${getTranslation('tsCathWire')}</span><input type="checkbox" data-ts-cath="wire" checked></label>
        <label class="layer"><i style="background:#e76f51"></i><span data-i18n="tsCathBalloon">${getTranslation('tsCathBalloon')}</span><input type="checkbox" data-ts-cath="balloon" checked></label>
        <label class="layer"><i style="background:#4ade80"></i><span data-i18n="tsCathIas">${getTranslation('tsCathIas')}</span><input type="checkbox" data-ts-cath="ias" checked></label>
        <label class="layer"><i style="background:#facc15"></i><span data-i18n="tsCathSites">${getTranslation('tsCathSites')}</span><input type="checkbox" data-ts-cath="sites"></label>
      </div>
    </section>
    <div class="aside-bottom">
      <span class="outline-icon">i</span>
      <p><span data-i18n="asideDisclaimer">${getTranslation('asideDisclaimer')}</span><br><small data-i18n="asideDisclaimerSmall">${getTranslation('asideDisclaimerSmall')}</small></p>
    </div>
  </aside>
  <main>
    <div class="myo-control" id="myo-control">
      <button id="myo-toggle" class="myo-btn" aria-pressed="false" title="Dış miyokardı saydamlaştır (M)">◐ Miyokard <kbd>M</kbd></button>
      <input id="myo-opacity" type="range" min="15" max="100" value="100" aria-label="${getTranslation('opacityLabel')}">
      <output id="myo-value">100%</output>
    </div>
    <div id="practice-banner" class="practice-banner" hidden></div>
    <div class="viewer-top">
      <div class="top-badges">
        <span id="scene-context" class="scene-context" aria-live="polite"></span>
        <span id="hover-badge" class="hover-badge" hidden></span>
      </div>
    </div>
    <div id="slice-bar" class="slice-bar" role="region" aria-label="${getTranslation('sliceTitle')}" hidden>
      <div class="slice-axes" role="group" aria-label="${getTranslation('sliceBtn')}">
        <button type="button" class="slice-axis-btn active" data-slice-axis="axial" aria-pressed="true" data-i18n="sliceAxial">${getTranslation('sliceAxial')}</button>
        <button type="button" class="slice-axis-btn" data-slice-axis="coronal" aria-pressed="false" data-i18n="sliceCoronal">${getTranslation('sliceCoronal')}</button>
        <button type="button" class="slice-axis-btn" data-slice-axis="sagittal" aria-pressed="false" data-i18n="sliceSagittal">${getTranslation('sliceSagittal')}</button>
      </div>
      <div class="slice-slider-group">
        <button id="slice-step-down" class="slice-icon-btn" type="button" title="${getTranslation('sliceStepDownTitle')}" aria-label="${getTranslation('sliceStepDownTitle')}">↓</button>
        <input id="slice-position" type="range" min="4" max="96" value="52" step="1" aria-label="${getTranslation('sliceSliderLabel')}">
        <button id="slice-step-up" class="slice-icon-btn" type="button" title="${getTranslation('sliceStepUpTitle')}" aria-label="${getTranslation('sliceStepUpTitle')}">↑</button>
        <output id="slice-readout" class="slice-readout" title="${getTranslation('sliceSliderLabel')}">52% · +0 mm</output>
      </div>
      <div class="slice-actions">
        <button id="slice-flip" class="slice-icon-btn" type="button" title="${getTranslation('sliceFlipTitle')}" aria-label="${getTranslation('sliceFlipTitle')}" aria-pressed="false">⇄</button>
        <button id="slice-frame" class="slice-icon-btn" type="button" title="${getTranslation('sliceFrameTitle')}" aria-label="${getTranslation('sliceFrameTitle')}">◎</button>
        <button id="slice-close" class="slice-icon-btn" type="button" title="${getTranslation('sliceCloseTitle')}" aria-label="${getTranslation('sliceCloseTitle')}">×</button>
      </div>
    </div>
    <div id="viewport" aria-label="Interactive 3D heart. Drag to rotate, scroll to zoom."></div>

    <button type="button" class="ts-open ts-mobile-open" hidden></button>
    <div class="viewport-hud-controls" aria-label="${getTranslation('viewportControlsLabel')}">
      <button id="viewport-fullscreen" class="hud-btn btn-fullscreen-toggle" type="button" title="${getTranslation('fullscreenBtn')}" aria-label="${getTranslation('fullscreenBtn')}" aria-pressed="false">
        <svg class="icon-expand" viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
        <svg class="icon-compress" viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:none"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>
      </button>
      <button id="viewport-zoom-in" class="hud-btn btn-zoom-in" type="button" title="${getTranslation('zoomInBtn')}" aria-label="${getTranslation('zoomInBtn')}">
        <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
      </button>
      <button id="viewport-zoom-out" class="hud-btn btn-zoom-out" type="button" title="${getTranslation('zoomOutBtn')}" aria-label="${getTranslation('zoomOutBtn')}">
        <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line></svg>
      </button>
      <button id="viewport-reset" class="hud-btn btn-view-reset" type="button" title="${getTranslation('resetBtn')} (0)" aria-label="${getTranslation('resetBtn')}">↺</button>
      <button id="viewport-studio-dark" class="hud-btn btn-studio-dark" type="button" title="${getTranslation('studioDarkTitle')}" aria-label="${getTranslation('studioDarkTitle')}" aria-pressed="false">
        <svg class="icon-moon" viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/></svg>
        <svg class="icon-sun" viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
      </button>
    </div>

    <div class="view-controls" aria-label="Camera presets">
      <div class="view-presets">
      ${[['anterior','Anterior','A'],['posterior','Posterior','P'],['root','Root','O']].map(([id,t,k])=>`<button data-view="${id}" class="${id==='anterior'?'selected':''}" title="${id==='root'?'Root & Cusps':t} (${k})">${VIEW_SHORT[id]?`<span class="view-long">${t}</span><span class="view-short">${VIEW_SHORT[id]}</span>`:t} <kbd>${k}</kbd></button>`).join('')}
      <button data-view="mitral" title="Mitral scallops · A1–A3 / P1–P3">Mitral</button>
      </div>
      <div class="view-tools">
      <button id="carm-toggle-dock" class="carm-dock-btn" type="button" aria-controls="carm-panel" aria-expanded="false" title="C-Arm & Joystick Paneli">📐 C-Arm <kbd>C</kbd></button>
      <button id="fluoro-toggle-dock" class="fluoro-dock-btn" title="${getTranslation('fluoroDockTitle')}" aria-pressed="false">☢ <span data-i18n="fluoroDockBtn">${getTranslation('fluoroDockBtn')}</span> <kbd>X</kbd></button>
      <button id="fluoro-contours-toggle" class="fluoro-contours-btn" title="${getTranslation('fluoroContoursTitle')}" aria-pressed="true" hidden><span data-i18n="fluoroContours">${getTranslation('fluoroContours')}</span></button>
      <button id="segmentation-toggle" class="segmentation-btn" type="button" title="${getTranslation('segmentationTitle')}" aria-pressed="false"><span class="seg-btn-icon" aria-hidden="true"></span><span class="seg-btn-label" data-i18n="segmentationBtn">${getTranslation('segmentationBtn')}</span> <kbd>G</kbd></button>
      <button id="slice-toggle" class="slice-dock-btn" type="button" title="${getTranslation('sliceTitle')}" aria-pressed="false">✂ <span data-i18n="sliceBtn">${getTranslation('sliceBtn')}</span> <kbd>K</kbd></button>
      <button id="fibre-toggle" class="fibre-btn" type="button" title="${getTranslation('fibreBtnTitle')}" aria-pressed="false">≋ <span data-i18n="fibreBtn">${getTranslation('fibreBtn')}</span> <kbd>H</kbd></button>
      </div>
    </div>
    <div id="cycle-panel" class="cycle-panel">
      <div class="cycle-top-row">
        <div class="cycle-play-group">
          <button id="beat" class="cycle-play-btn" aria-pressed="false">♡ Animate beat <kbd>Space</kbd></button>
          <button id="flow-toggle" class="cycle-flow-btn" aria-pressed="false" title="${getTranslation('flowToggleTitle')}">${getTranslation('flowToggleBtn')} <kbd>F</kbd></button>
          <button id="wiggers-toggle" class="cycle-flow-btn" aria-pressed="false" title="Wiggers diyagramı (basınç / hacim / EKG)">Wiggers <kbd>W</kbd></button>
          <span id="cycle-interval-name" class="cycle-badge">Rapid ventricular filling</span>
          <span id="cycle-phase-val" class="cycle-phase-tag">%0</span>
          <button id="cycle-collapse" type="button" class="cycle-collapse-btn" aria-controls="cycle-panel" aria-expanded="true"></button>
        </div>
        <div class="cycle-rate-group">
          <div class="flow-legend" title="Oksijenlenme: Kırmızı (Sol kalp / Aort / Koroner arter) · Mavi (Sağ kalp / Pulmoner arter / Venöz sistem)">
            <span class="flow-dot oxy"></span><span class="flow-dot-label">O₂⁺</span>
            <span class="flow-dot deoxy"></span><span class="flow-dot-label">O₂⁻</span>
          </div>
          <div class="cycle-bpm-wrap">
            <span class="cycle-label">BPM:</span>
            <strong id="cycle-bpm-val">72</strong>
            <input type="range" id="cycle-bpm" min="30" max="200" value="72" step="1" title="Heart rate (30-200 BPM)">
          </div>
          <div class="cycle-presets">
            <button class="cycle-preset-btn" data-bpm="60" title="Resting heart rate">60</button>
            <button class="cycle-preset-btn active" data-bpm="72" title="Normal heart rate">72</button>
            <button class="cycle-preset-btn" data-bpm="150" title="Exercise heart rate">150</button>
          </div>
          <select id="cycle-rhythm" class="cycle-rhythm-select" title="Cardiac rhythm preset">
            <option value="sinus" selected>Normal Sinus</option>
            <option value="bradycardia">Sinus Bradycardia</option>
            <option value="tachycardia">Sinus Tachycardia</option>
            <option value="afib">AFib Concept</option>
          </select>
        </div>
      </div>
      <div class="cycle-timeline-wrap">
        <input type="range" id="cycle-scrubber" min="0" max="100" value="0" step="0.2" aria-label="Cardiac cycle phase timeline">
      </div>
      <div id="wiggers-strip" class="wiggers-strip" hidden>
        <canvas id="wiggers-canvas" aria-label="Wiggers diagram"></canvas>
        <span id="wiggers-timing" class="wiggers-timing"></span>
      </div>
      <div class="ecg-strip">
        <canvas id="ecg-canvas" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="${getTranslation('ecgScrubHint')}" title="${getTranslation('ecgScrubHint')}"></canvas>
        <span class="ecg-caption" data-i18n="ecgCaption">${getTranslation('ecgCaption')}</span>
        <span id="ecg-valve-state" class="ecg-valves"></span>
      </div>
    </div>
    <div class="viewer-bottom">
      <span data-i18n="viewerHint">${getTranslation('viewerHint')}</span>
      <span class="cycle-disclaimer">${getTranslation('cycleDisclaimer')}</span>
    </div>
    <div id="scene-note">Hasta sağı önden görünümde soldadır. Koronerler ve odacıklar aynı atlas koordinatlarını kullanır.</div>
  </main>
  <div id="panel-resizer" class="panel-resizer" role="separator" aria-orientation="vertical" aria-label="${getTranslation('resizerAria')}" tabindex="0" title="${getTranslation('resizerTitle')}">
    <div class="resizer-handle"></div>
  </div>
  <article>
    <!-- C-ARM FLUOROSCOPY & JOYSTICK PANEL -->
    <div id="carm-panel" class="carm-panel collapsed" aria-label="C-Arm Anjiyografi Kontrolü">
      <div class="carm-header" id="carm-header">
        <div class="carm-title-group">
          <span class="carm-led-pulse"></span>
          <span class="carm-title-text" data-i18n="carmTitle">${getTranslation('carmTitle')}</span>
          <span class="carm-pill" data-i18n="carmPill">${getTranslation('carmPill')}</span>
        </div>
        <div class="carm-angle-badge" id="carm-angle-badge">AP 0° · 0°</div>
        <button id="carm-toggle-btn" class="carm-icon-btn" title="Paneli Küçült / Büyüt">+</button>
      </div>

      <div class="carm-content" id="carm-content">
        <div class="carm-desc-box" id="carm-projection-desc">${getAngioDescription('anterior')}</div>

        <!-- 2D JOYSTICK TRACKPAD -->
        <div class="carm-control-row">
          <div class="joystick-wrapper">
            <div class="joy-label joy-top">CRANIAL (+45°)</div>
            <div class="joy-label joy-bottom">CAUDAL (-45°)</div>
            <div class="joy-label joy-left">RAO (90°)</div>
            <div class="joy-label joy-right">LAO (90°)</div>
            <div class="joystick-pad" id="joystick-pad" title="Açıları joystick gibi ayarlamak için sürükleyin">
              <div class="joy-axis joy-axis-h"></div>
              <div class="joy-axis joy-axis-v"></div>
              <div class="joy-grid-ring joy-ring-30"></div>
              <div class="joy-grid-ring joy-ring-45"></div>
              <div class="joy-origin"></div>
              <div class="joystick-puck" id="joystick-puck"></div>
            </div>
          </div>

          <div class="nudge-cluster">
            <button class="nudge-btn nudge-up" data-nudge="cra" title="Cranial +5°">▲ CRA</button>
            <div class="nudge-mid-row">
              <button class="nudge-btn" data-nudge="rao" title="RAO +5°">◀ RAO</button>
              <span class="nudge-hub" aria-hidden="true"></span>
              <button class="nudge-btn" data-nudge="lao" title="LAO +5°">LAO ▶</button>
            </div>
            <button class="nudge-btn" data-nudge="cau" title="Caudal -5°">▼ CAU</button>
          </div>
        </div>

        <!-- ANGIOGRAPHY PRESET BUTTONS -->
        <div class="carm-presets-title" data-i18n="carmPresetsTitle">${getTranslation('carmPresetsTitle')}</div>
        <div class="carm-presets-grid">
          <button class="angio-btn" data-angio="spider" title="Sol Ana Koroner (LMCA) Bifurkasyonu & Ostial LAD/LCx">
            <span class="angio-name">Spider</span><span class="angio-deg">LAO 45 / CAU 30</span>
          </button>
          <button class="angio-btn" data-angio="rao_cranial" title="LAD Orta-Distal ve Diagonaller (D1, D2)">
            <span class="angio-name">RAO Cranial</span><span class="angio-deg">RAO 30 / CRA 30</span>
          </button>
          <button class="angio-btn" data-angio="lao_cranial" title="LAD Septal Dallar & Distal RCA Crux/PDA">
            <span class="angio-name">LAO Cranial</span><span class="angio-deg">LAO 45 / CRA 30</span>
          </button>
          <button class="angio-btn" data-angio="rao_caudal" title="LCx Gövdesi ve Obtüz Marjinal (OM) Dallar">
            <span class="angio-name">RAO Caudal</span><span class="angio-deg">RAO 30 / CAU 20</span>
          </button>
          <button class="angio-btn" data-angio="ap_cranial" title="LAD Gövdesinin Uzatılmış Görünümü">
            <span class="angio-name">AP Cranial</span><span class="angio-deg">AP 0 / CRA 35</span>
          </button>
          <button class="angio-btn" data-angio="ap_caudal" title="Sol Ana Koroner ve Proksimal LCx">
            <span class="angio-name">AP Caudal</span><span class="angio-deg">AP 0 / CAU 30</span>
          </button>
          <button class="angio-btn" data-angio="lao" title="RCA C-Loop Profili & Orta RCA">
            <span class="angio-name">LAO 45</span><span class="angio-deg">RCA C-Loop</span>
          </button>
          <button class="angio-btn" data-angio="rao" title="RCA Akut Marjinal Dallar & Orta Segment">
            <span class="angio-name">RAO 30</span><span class="angio-deg">RCA Düz</span>
          </button>
          <button class="angio-btn" data-angio="lateral" title="Sol Yan / LIMA Grefti ve Mid LAD">
            <span class="angio-name">Lateral</span><span class="angio-deg">LAO 90 / 0</span>
          </button>
        </div>

        <div class="carm-footer">
          <div id="catheter-toggles" class="carm-catheter-container" hidden>
            <div class="carm-section-subtitle" data-i18n="tsCathHeading">${getTranslation('tsCathHeading')}</div>
            <div class="carm-catheter-grid">
              <button id="toggle-pigtail" data-cath="pigtail" class="carm-sub-btn active" aria-pressed="true" title="Aortik pigtail kateteri (NCC)">
                <span class="carm-sub-icon">🔵</span> Pigtail
              </button>
              <button id="toggle-cs-cath" data-cath="cs" class="carm-sub-btn active" aria-pressed="true" title="CS dekapolar diagnostik kateteri">
                <span class="carm-sub-icon">💙</span> CS
              </button>
              <button id="toggle-sheath" data-cath="sheath" class="carm-sub-btn active" aria-pressed="true" title="Transseptal kılıf ve iğne">
                <span class="carm-sub-icon">💉</span> Kılıf/İğne
              </button>
              <button id="toggle-wire" data-cath="wire" class="carm-sub-btn active" aria-pressed="true" title="Sol atriyal kılavuz tel">
                <span class="carm-sub-icon">〰️</span> Tel
              </button>
              <button id="toggle-balloon" data-cath="balloon" class="carm-sub-btn active" aria-pressed="true" title="Septostomi balonu">
                <span class="carm-sub-icon">🎈</span> Balon
              </button>
              <button id="toggle-ias" data-cath="ias" class="carm-sub-btn active" aria-pressed="true" title="Fossa ovalis & septum">
                <span class="carm-sub-icon">🎯</span> Fossa
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="structure-index">01 / ANATOMY</div>
    <section id="context-note" class="context-note" hidden aria-live="polite">
      <div class="eyebrow" data-i18n="contextNoteTitle">${getTranslation('contextNoteTitle')}</div>
      <div id="context-note-body"></div>
    </section>
    <div id="structure-info">
      <h2 id="structure-title">Left ventricle</h2>
      <div class="divider"></div>
      <p id="description"></p>
      <div class="clinical">
        <div class="eyebrow" data-i18n="whyItMatters">${getTranslation('whyItMatters')}</div>
        <p id="clinical"></p>
      </div>
      <label class="eyebrow" for="structure-select" data-i18n="inspectStructure">${getTranslation('inspectStructure')}</label>
      <select id="structure-select"></select>
    </div>
    <section id="defect-details" class="defect-details-mount" hidden></section>
    <section id="lesson" hidden>
      <div id="echo-panel" class="echo-panel-mount" hidden></div>
      <div id="eps-handoff" class="eps-handoff" hidden></div>
        <div id="koch-sp" class="koch-sp-mount" hidden></div>
      <div id="hemo-panel" class="hemo-panel-mount" hidden></div>
      <div class="divider"></div>
      <div class="eyebrow" data-i18n="guidedLearning">${getTranslation('guidedLearning')}</div>
      <h3 id="lesson-title"></h3>
      <p id="lesson-intro"></p>
      <button type="button" class="ts-open" hidden></button>
      <div id="steps"></div>
      <div id="step-detail"></div>
      <div id="ts-guide" class="ts-guide-mount" hidden></div>
      <div id="exam-panel" class="exam-panel-mount" hidden></div>
      <button class="primary" id="next-step">${getTranslation('nextLandmark')}</button>
      <label class="slider-label" for="progress" id="progress-label">${getTranslation('leadProgressLabel')} <span id="progress-value">100%</span></label>
      <input id="progress" type="range" min="0" max="100" value="100">
      <small id="progress-note">${getTranslation('leadProgressNote')}</small>
    </section>
  </article>
</div>
<footer>
  <span>CARDIAC ANATOMY, CONNECTED.</span>
  <span>Gross structure <i>→</i> Tissue <i>→</i> Intervention</span>
  <span>LOCAL STUDY EDITION / 01</span>
</footer>
<p class="site-disclaimer" role="note" data-i18n="siteDisclaimer">${getTranslation('siteDisclaimer')}</p>

<dialog id="references">
  <button id="close-dialog" data-i18n="closeDialog">${getTranslation('closeDialog')}</button>
  <h2 data-i18n="referencesTitle">${getTranslation('referencesTitle')}</h2>
  <p class="about-thanks" data-i18n="thanksEcho">${getTranslation('thanksEcho')}</p>
  <div id="reference-selected"></div>
  <div class="about-block">
    <p data-i18n="madeBy">${getTranslation('madeBy')}</p>
    <p><span data-i18n="contactLead">${getTranslation('contactLead')}</span> <a href="mailto:adycovs@gmail.com">adycovs@gmail.com</a></p>
  </div>
  <p class="dialog-disclaimer" data-i18n="siteDisclaimer">${getTranslation('siteDisclaimer')}</p>
  <p data-i18n="referencesIntro">${getTranslation('referencesIntro')}</p>
  <div id="reference-list"></div>
  <p data-i18n="referencesLimits">${getTranslation('referencesLimits')}</p>
</dialog>

<dialog id="shortcuts-modal">
  <button id="close-shortcuts">Close ×</button>
  <h2 data-i18n="keyboardHelpTitle">${getTranslation('keyboardHelpTitle')}</h2>
  <p class="muted">Fast navigation inspired by neuroanatomy atlas conventions.</p>
  <div class="shortcuts-grid">
    <div class="shortcut-row"><kbd>1</kbd>–<kbd>9</kbd><span data-i18n="modeShortcut">${getTranslation('modeShortcut')}</span></div>
    <div class="shortcut-row"><kbd>A</kbd><span>Anterior View</span></div>
    <div class="shortcut-row"><kbd>P</kbd><span>Posterior View</span></div>
    <div class="shortcut-row"><kbd>R</kbd><span>RAO (Right Anterior Oblique)</span></div>
    <div class="shortcut-row"><kbd>L</kbd><span>LAO (Left Anterior Oblique)</span></div>
    <div class="shortcut-row"><kbd>S</kbd><span>Spider View (LAO 45° / CAU 30° LMCA Angiography)</span></div>
    <div class="shortcut-row"><kbd>C</kbd><span>Toggle C-Arm Angiography & Joystick</span></div>
    <div class="shortcut-row"><kbd>X</kbd><span data-i18n="fluoroShortcut">${getTranslation('fluoroShortcut')}</span></div>
    <div class="shortcut-row"><kbd>G</kbd><span data-i18n="segmentationShortcut">${getTranslation('segmentationShortcut')}</span></div>
    <div class="shortcut-row"><kbd>H</kbd><span data-i18n="fibreShortcut">${getTranslation('fibreShortcut')}</span></div>
    <div class="shortcut-row"><kbd>O</kbd><span>Aortic Root & Cusps View</span></div>
    <div class="shortcut-row"><kbd>0</kbd><span>Reset Camera View</span></div>
    <div class="shortcut-row"><kbd>Space</kbd><span>Toggle Heartbeat Animation</span></div>
    <div class="shortcut-row"><kbd>F</kbd><span data-i18n="flowShortcut">${getTranslation('flowShortcut')}</span></div>
    <div class="shortcut-row"><kbd>N</kbd> / <kbd>→</kbd><span>Next Landmark (Guided Lesson)</span></div>
    <div class="shortcut-row"><kbd>+</kbd> / <kbd>=</kbd><span data-i18n="zoomInBtn">${getTranslation('zoomInBtn')}</span></div>
    <div class="shortcut-row"><kbd>-</kbd> / <kbd>_</kbd><span data-i18n="zoomOutBtn">${getTranslation('zoomOutBtn')}</span></div>
    <div class="shortcut-row"><kbd>?</kbd><span>Show / Hide Shortcuts Dialog</span></div>
  </div>
</dialog>

<!-- ── APP UPDATE PROMPT (wiz3 style) ────────────────────── -->
<div id="update-prompt" class="update-prompt-card" hidden role="status" aria-live="polite">
  <div class="up-card-head">
    <div class="up-head-title">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <span id="up-title" data-i18n="upTitle">${getTranslation('upTitle')}</span>
    </div>
    <button id="up-close" class="up-close-btn" type="button" title="Kapat" aria-label="Kapat">✕</button>
  </div>
  <div class="up-card-body">
    <p id="up-text" class="up-text" data-i18n="upDesc">${getTranslation('upDesc')}</p>
    <p class="up-version-tag">
      <span data-i18n="upVersionLabel">${getTranslation('upVersionLabel')}</span>: <code id="up-version-val"></code>
    </p>
    <div class="up-actions">
      <button id="up-later" class="up-btn up-btn-later" type="button" data-i18n="upLater">${getTranslation('upLater')}</button>
      <button id="up-reload" class="up-btn up-btn-primary" type="button">
        <svg id="up-reload-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
        <span id="up-reload-text" data-i18n="upReload">${getTranslation('upReload')}</span>
      </button>
    </div>
  </div>
</div>

<div id="toast" class="app-toast" hidden></div>
`;
mountSiteHeader(app.querySelector('.site-header'), getContentLanguage());

const select = document.querySelector('#structure-select');
for (const [id, s] of Object.entries(structures)) {
  const opt = document.createElement('option');
  opt.value = id;
  opt.textContent = s.title;
  select.append(opt);
}

const hoverBadge = document.querySelector('#hover-badge');
let currentSelectedId = 'lv';
let mode = HOME_MODE, step = 0, beating = false;
// A lesson page starts in its first mode but enters it (panels, lesson) only through setMode.
let modeEntered = HOME_MODE === 'anatomy';
if (modeEntered) document.documentElement.dataset.appMode = mode;
let isUpdatingRoute = false;

function resolveStructureId(id) {
  return ({
    'pulmonary': 'pa',
    'pulmonary-veins': 'pv',
    'coronary-sinus': 'cs',
    'pvlv': 'piv',
    'myocyte': 'micro',
    'nucleus': 'micro',
    'sarcomere': 'micro',
    'disc': 'micro',
    'aortic-valve': 'aorta',
    'sinus-of-valsalva': 'rcc',
    'left-coronary-cusp': 'lcc',
    'right-coronary-cusp': 'rcc',
    'non-coronary-cusp': 'ncc'
  })[id] || id;
}

function inspect(id, flyTo = true, updateUrl = true, branch = null) {
  if (typeof id === 'string' && id.startsWith('ausc-')) examMode?.focusArea(id.slice(5));
  // A 3D catheter station adds its channel to the hemodynamics tracing.
  if (typeof id === 'string' && id.startsWith('cath-')) hemoMode?.focusStation(id);
  const cleanId = resolveStructureId(id);
  const defect = DEFECT_TYPES.find(d => d.id === cleanId);
  if(mode==='defects'&&!defect)return;
  if(defect&&mode!=='defects'){setMode('defects',false);}
  if(defect)defectPanel.select(cleanId);
  if (!inChamberMode(mode, cleanId)) return;
  if (cleanId === 'chiari-network') setChiariNetwork(true);
  const s = structures[cleanId];
  if (!s) return;
  currentSelectedId = cleanId;
  select.value = cleanId;

  for (const [target, key] of [['structure-title', 'title'], ['description', 'description'], ['clinical', 'clinical']]) {
    const el = document.getElementById(target);
    if (el) el.textContent = key === 'title' ? withBranch(s.title, branch) : s[key] || '';
  }

  // On the simulator page the 3D view belongs to the simulator: no highlight, no camera flight.
  if (!document.documentElement.dataset.tsSimulator) heart?.selectStructure(cleanId, flyTo);
  updateSceneContext();
  const listed = heart?.getState().structures || [];
  // Scene overlays (EP lines, Koch structures, catheter stations, auscultation points) are drawn
  // schematically but are not atlas layers; their content source says so.
  const schematicOverlay = /schematic/i.test(s.source || '') ? { provenance: 'schematic' } : null;
  const stMatch = defect ? { provenance: 'schematic' } : listed.find(item => item.id === cleanId) || listed.find(item => item.valveId === cleanId) || schematicOverlay;
  const indexEl = document.querySelector('.structure-index');
  if (indexEl) {
    if (stMatch) {
      if (stMatch.provenance === 'schematic') {
        indexEl.textContent = getTranslation('provenanceSchematic');
        indexEl.dataset.provenance = 'schematic';
      } else {
        indexEl.textContent = getTranslation('provenanceAtlas');
        indexEl.dataset.provenance = 'atlas';
      }
    } else {
      indexEl.textContent = getTranslation('provenanceReference');
      indexEl.dataset.provenance = 'reference';
    }
  }
  panelShell?.setStructure({ title: withBranch(s.title, branch), source: s.source, provenance: indexEl?.dataset.provenance || '' });

  if (updateUrl && !isUpdatingRoute) {
    syncUrl();
  }
}

function onHoverStructure(id, branch = null) {
  // Test yourself: no name on hover, it would give the answer away.
  if (!id || practice?.hidesLabels()) {
    hoverBadge.hidden = true;
    return;
  }
  const cleanId = resolveStructureId(id);
  const s = structures[cleanId];
  if (s) {
    hoverBadge.textContent = withBranch(s.title, branch);
    hoverBadge.hidden = false;
  } else {
    hoverBadge.hidden = true;
  }
}

let heart;
try {
  heart = createHeart(
    document.querySelector('#viewport'),
    // A click in the scene selects what is already in view; the camera keeps the module's framing.
    (id, branch) => {
      inspect(id, false, true, branch);
      // A clicked catheter station draws its shunt run sample.
      if (typeof id === 'string' && id.startsWith('cath-')) hemoMode?.pickStation(id);
      practice?.onScenePick(resolveStructureId(id));
    },
    onHoverStructure,
    (angles) => updateJoystickFromCamera(angles)
  );
  window.heart = heart;
} catch (error) {
  document.querySelector('#viewport').innerHTML = '<div class="error">3D view unavailable. Enable WebGL or use a supported browser. Anatomy notes and guided lessons remain available.</div>';
  console.error(error);
}

// The bottom bars (hint row, camera presets, viewport inset) stack on top of
// the cycle panel and the layers drawer ends above them; publish its live
// height on the workspace so CSS can position both.
const cyclePanelEl = document.querySelector('#cycle-panel');
const workspaceEl = document.querySelector('.workspace');
if (cyclePanelEl && workspaceEl) {
  const syncCycleHeight = () => {
    const height = `${cyclePanelEl.offsetHeight}px`;
    if (workspaceEl.style.getPropertyValue('--cycle-h') !== height) workspaceEl.style.setProperty('--cycle-h', height);
  };
  // Updating the parent changes the shallower viewport observed by Three.js.
  // Defer that layout write until the next frame, outside observer delivery.
  let cycleResizeFrame = 0;
  new ResizeObserver(() => {
    if (cycleResizeFrame) return;
    cycleResizeFrame = requestAnimationFrame(() => { cycleResizeFrame = 0; syncCycleHeight(); });
  }).observe(cyclePanelEl);
  syncCycleHeight();
}
// Phones: the cycle panel starts as one row (beat, flow, Wiggers) so the 3D model keeps most of the screen;
// the chevron opens rate, rhythm, timeline and ECG strip. --cycle-h follows through the observer above.
const cycleCollapseBtn = document.querySelector('#cycle-collapse');
const phoneQuery = window.matchMedia('(max-width: 640px)');
function syncCycleCollapse() {
  if (!cyclePanelEl || !cycleCollapseBtn) return;
  const collapsed = cyclePanelEl.classList.contains('is-collapsed');
  const label = getTranslation(collapsed ? 'cycleExpand' : 'cycleCollapse');
  cycleCollapseBtn.setAttribute('aria-expanded', String(!collapsed));
  cycleCollapseBtn.setAttribute('aria-label', label);
  cycleCollapseBtn.title = label;
  cycleCollapseBtn.textContent = collapsed ? '▴' : '▾';
}
function setCycleCollapsed(on) {
  cyclePanelEl?.classList.toggle('is-collapsed', on);
  syncCycleCollapse();
}
cycleCollapseBtn?.addEventListener('click', () => setCycleCollapsed(!cyclePanelEl.classList.contains('is-collapsed')));
phoneQuery.addEventListener('change', event => setCycleCollapsed(event.matches));
setCycleCollapsed(phoneQuery.matches);

let lastCycleState = null;

function updateCycleUI(state) {
  if (!state) return;
  beating = state.playing;
  const isTr = getContentLanguage() === 'tr';
  const beatBtn = document.querySelector('#beat');
  if (beatBtn) {
    beatBtn.setAttribute('aria-pressed', String(state.playing));
    const label = state.playing ? getTranslation('beatPause') : getTranslation('beatAnimate');
    beatBtn.innerHTML = `${label} <kbd>Space</kbd>`;
  }
  const scrubber = document.querySelector('#cycle-scrubber');
  if (scrubber && document.activeElement !== scrubber) {
    scrubber.value = (state.phase * 100).toFixed(1);
  }
  const phaseTag = document.querySelector('#cycle-phase-val');
  if (phaseTag) {
    phaseTag.textContent = `%${Math.round(state.phase * 100)}`;
  }
  const badge = document.querySelector('#cycle-interval-name');
  if (badge && state.interval) {
    badge.textContent = isTr ? state.interval.nameTr : state.interval.name;
  }
  const valveState = document.querySelector('#ecg-valve-state');
  if (valveState) valveState.textContent = formatValveSync(state.interval, isTr ? 'tr' : 'en');
  const bpmVal = document.querySelector('#cycle-bpm-val');
  if (bpmVal) {
    bpmVal.textContent = state.bpm;
  }
  const bpmSlider = document.querySelector('#cycle-bpm');
  if (bpmSlider && document.activeElement !== bpmSlider) {
    bpmSlider.value = state.bpm;
  }
  const rhythmSelect = document.querySelector('#cycle-rhythm');
  if (rhythmSelect && document.activeElement !== rhythmSelect) {
    rhythmSelect.value = state.rhythm;
  }
  document.querySelectorAll('.cycle-preset-btn').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.bpm) === state.bpm);
  });
  const ecgCanvas = document.querySelector('#ecg-canvas');
  drawEcgTrace(ecgCanvas, state, {
    reserveLeft: (document.querySelector('.ecg-caption')?.offsetWidth || 0) + 12,
    reserveRight: (valveState?.offsetWidth || 0) + 12,
  });
  ecgCanvas?.setAttribute('aria-valuenow', String(Math.round(state.phase * 100)));
  lastCycleState = state;
  hemoMode?.tick(state);
  examMode?.tick(state);
  echoMode?.tick(state);
  const wigStrip = document.querySelector('#wiggers-strip');
  if (wigStrip && !wigStrip.hidden) {
    drawWiggers(document.querySelector('#wiggers-canvas'), state, isTr ? 'tr' : 'en', wiggersProfile());
    const timing = document.querySelector('#wiggers-timing');
    if (timing) timing.textContent = formatCycleTiming(state.bpm, isTr ? 'tr' : 'en');
  }
}

// Ablation steps with a recording (`egm` in content.js): a card links to that
// recording in the EPS laboratory page, and the 3D arc shows the zone its
// reading names (none while a diagnosis clip is still neutral).
const epsHandoff = createEpsHandoff(document.querySelector('#eps-handoff'), { getLang: getContentLanguage });
// Koch steps: slow pathway mapping (koch-sp-panel.js) moves the 3D ablation tip
// and can show the triangle in the RAO/LAO close-ups under fluoroscopy.
const kochSp = heart ? createKochSpPanel({
  mount: document.querySelector('#koch-sp'),
  getLang: () => (getContentLanguage() === 'tr' ? 'tr' : 'en'),
  onSite: site => heart.setKochTip(site),
  onView: (view, fluoro) => {
    if (view) showKochCloseUp(view);
    setFluoroscopyActive(fluoro);
  }
}) : null;
// Transseptal lesson: equipment, steps, confirmation, sites, safety and a knowledge check (transseptal-guide.js).
const tsSimulator = createTransseptalSimulator({
  getHeart: () => heart, getLang: getContentLanguage, syncCatheterUI
});
const tsGuide = createTransseptalGuide({
  mount: document.querySelector('#ts-guide'),
  getLang: () => (getContentLanguage() === 'tr' ? 'tr' : 'en'),
  onLessonStep: index => openLessonStep('transseptal', index),
  onShowSite: key => {
    heart?.setCatheterVisible('sites', true);
    syncCatheterUI();
    inspect(`ts-site-${key}`);
  }
});
function syncEpsHandoff(lessonStep) {
  const clip = mode === 'ablation' ? lessonStep?.egm : null;
  epsHandoff.show(clip);
  heart?.setEpZone?.(clip ? LESSON_CLIPS[clip]?.zone || null : null);
}
// Built before the cycle subscription: subscribeCycle calls updateCycleUI at once.
// In the catheterisation mode the Wiggers strip draws the scenario's pressures (same mmHg as the tracings).
function wiggersProfile() {
  const stations = mode === 'cath' ? hemoMode?.getStations() : null;
  return stations ? profileFromStations(stations) : undefined;
}
const hemoMode = heart ? createHemoMode({
  heart,
  mount: document.querySelector('#hemo-panel'),
  getLang: () => (getContentLanguage() === 'tr' ? 'tr' : 'en'),
  // Stations and shunt run sites share the `cath-` pick ids (svc, ivc and pv are sampling sites).
  onFocus: station => inspect(`cath-${station === 'pcwp' ? 'wedge' : station}`, false, false),
  onOpenJvp: scenario => openJvpCase(scenario)
}) : null;
const examMode = heart ? createExamMode({
  heart,
  mount: document.querySelector('#exam-panel'),
  getLang: () => (getContentLanguage() === 'tr' ? 'tr' : 'en'),
  onArea: areaId => inspect(`ausc-${areaId}`, false, false),
  onOpenCath: scenario => openCathCase(scenario),
  // A tab click in the panel moves the lesson to the first step of that section.
  onView: view => {
    if (mode !== 'exam') return;
    const steps = lessons.exam?.steps || [];
    if (steps[sectionHeadOf(steps, step)]?.examView === view) return;
    const first = steps.findIndex(st => st.examView === view);
    // The panel is already on the chosen tab: only the lesson text and list follow it.
    if (first >= 0) { step = first; showStep({ keepExamPanel: true }); }
  }
}) : null;
// The JVP and the catheter RA tracing share their scenarios (jvp-physiology.js):
// each side opens the other at the lesson step of the same case.
function openLessonStep(target, index) {
  panelShell?.closeSheet();
  setMode(target);
  step = Math.max(0, Math.min((lessons[target]?.steps.length || 1) - 1, index));
  showStep();
  if (panelShell?.isMobile()) panelShell.open('learn');
}
function openCathCase(hemoScenario) {
  if (!hostsMode('cath')) { window.location.href = modeHref('cath', `scenario=${encodeURIComponent(hemoScenario)}`); return; }
  const steps = lessons.cath?.steps || [];
  const withRa = steps.findIndex(st => st.scenario === hemoScenario && st.channels?.includes('ra'));
  openLessonStep('cath', withRa >= 0 ? withRa : steps.findIndex(st => st.scenario === hemoScenario));
  hemoMode?.focusStation('cath-ra');   // the RA tracing joins the step's channels
}
function openJvpCase(jvpScenario) {
  if (!hostsMode('exam')) { window.location.href = modeHref('exam', `jvp=${encodeURIComponent(jvpScenario)}`); return; }
  const steps = lessons.exam?.steps || [];
  const match = steps.findIndex(st => st.jvp?.scenario === jvpScenario);
  // No step of its own (tamponade): the y-descent step, with the scenario applied on top.
  const fallback = steps.findIndex(st => st.jvp?.wave === 'y');
  const index = match >= 0 ? match : fallback >= 0 ? fallback : steps.findIndex(st => st.jvp);
  openLessonStep('exam', index);
  if (match < 0) examMode?.getJvp()?.apply({ ...steps[index]?.jvp, scenario: jvpScenario });
}
const echoMode = heart ? createEchoMode({
  heart,
  mount: document.querySelector('#echo-panel'),
  getLang: () => (getContentLanguage() === 'tr' ? 'tr' : 'en')
}) : null;
const defectPanel = createSeptalDefectsPanel({
  mount: document.querySelector('#defect-tools'),
  mountDetails: document.querySelector('#defect-details'),
  getLang: getContentLanguage,
  onSelect: id => inspect(id), onFocus: id => inspect(id)
});
panelShell = createPanelShell({ getLang: getContentLanguage });
const findingsPanel = panelShell.addTab({ id: 'findings', label: { tr: 'İlerleme', en: 'Progress' }, onShow: () => practice?.refresh() });
// Notes drawer at the right edge: one note per lesson mode.
const personalNotes = createPersonalNotes({
  getLang: getContentLanguage,
  getContext: () => ({ id: mode, title: getUiModes().find(([id]) => id === mode)?.[2] || mode })
});
const refreshPanelShell = panelShell.refresh;
panelShell.refresh = () => { refreshPanelShell(); personalNotes.refresh(); };
headerTabs = createHeaderTabs({ getLang: getContentLanguage });

practice = createPractice({
  mount: document.querySelector('#panel-learn'),
  findings: findingsPanel,
  banner: document.querySelector('#practice-banner'),
  getLang: getContentLanguage,
  getTitle: id => structures[id]?.title || id,
  onStart: () => {
    if (mode !== 'anatomy') setMode('anatomy');
    hoverBadge.hidden = true;
    panelShell?.closeSheet();
  },
  onReveal: id => inspect(id, true)
});
// Test hooks, like window.heart: let browser tests drive scene picks and the echo module.
window.cardiaPractice = practice;
window.cardiaEcho = echoMode;
window.cardiaExam = examMode;

// Quick search: modes and structures by name or abbreviation, both languages.
function otherLang() { return getContentLanguage() === 'en' ? 'tr' : 'en'; }
function searchItems() {
  const modeGroupOf = id => MODE_GROUPS.find(([, ids]) => ids.includes(id))?.[0];
  const otherModes = new Map((uiTranslations[otherLang()]?.modes || []).map(([id, , label]) => [id, label]));
  const modes = getUiModes().map(([id, n, label]) => ({ kind: 'mode', id, label, alt: otherModes.get(id), meta: `${n} · ${modeGroupOf(id) ? getTranslation(modeGroupOf(id)) : ''}` }));
  const items = [...select.options].map(option => ({ kind: 'structure', id: option.value, label: option.text, alt: rawStructures[option.value]?.[otherLang()]?.title }));
  return [...modes, ...stepItems(), ...items];
}
// Lesson steps: titles in both languages, the step text normalized once per language.
const stepSearchCache = new Map();
function stepItems() {
  const lang = getContentLanguage();
  if (!stepSearchCache.has(lang)) {
    const modeLabels = new Map(getUiModes().map(([id, n, label]) => [id, `${n} · ${label}`]));
    stepSearchCache.set(lang, Object.entries(rawLessons).filter(([id]) => modeLabels.has(id)).flatMap(([id, raw]) => {
      const own = raw[lang] || raw.tr;
      const other = raw[otherLang()];
      return (own.steps || []).map((st, i) => ({
        kind: 'step', id: `${id}:${i}`, mode: id, step: i, label: st.title, alt: other?.steps?.[i]?.title,
        meta: modeLabels.get(id), body: normalizeSearch(st.text)
      }));
    }));
  }
  return stepSearchCache.get(lang);
}
function searchModeGroups() {
  const modes = new Map(searchItems().filter(item => item.kind === 'mode').map(item => [item.id, item]));
  return MODE_GROUPS.map(([key, ids]) => [getTranslation(key), ids.map(id => modes.get(id)).filter(Boolean)]);
}
// Make a found structure visible and focus it: leave a mode that cannot show
// it, switch its layer and checkbox on, open its group, then inspect.
function pickStructure(id) {
  const option = [...select.options].find(o => o.value === id);
  if (option?.disabled && !hostsMode('anatomy')) { window.location.href = modeHref('anatomy', `structure=${encodeURIComponent(id)}`); return; }
  if (option?.disabled) setMode('anatomy');
  const turnOn = box => { if (box && !box.checked) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })); } };
  const layer = heart?.getState().structures.find(item => item.id === id || item.valveId === id)?.layer;
  if (layer) turnOn(document.querySelector(`input[data-layer="${layer}"]`));
  const box = document.querySelector(`input[data-layer="${CSS.escape(id)}"]`);
  if (box) {
    const group = box.closest('.layer-group');
    const parent = group?.querySelector('.layer-group-head input');
    if (parent && !parent.checked && !parent.indeterminate) turnOn(parent);
    turnOn(box);
    const toggle = group?.querySelector('.group-toggle');
    if (toggle && toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
  }
  inspect(id, true);
  if (panelShell?.isMobile()) panelShell.open('learn');
}
function onSearchPick(item) {
  // Results live in the 3D lessons: step out of the simulator page first.
  if (tsSimulator.isOpen()) { tsSimulator.setOpen(false); window.location.hash = '#/mode/transseptal'; }
  if (item.kind === 'mode' || item.kind === 'step') {
    panelShell?.closeSheet();
    setMode(item.kind === 'step' ? item.mode : item.id);
    if (item.kind === 'step') {
      step = Math.max(0, Math.min((lessons[item.mode]?.steps.length || 1) - 1, item.step));
      showStep();
      if (panelShell?.isMobile()) panelShell.open('learn');
    }
  } else pickStructure(item.id);
}
const quickSearches = ['#header-search', '#aside-search'].map(sel => document.querySelector(sel)).filter(Boolean).map(mount => createQuickSearch({
  mount, getLang: getContentLanguage, getItems: searchItems, getModeGroups: searchModeGroups, getMode: () => mode, onPick: onSearchPick
}));
function focusQuickSearch() {
  if (panelShell?.isMobile()) {
    panelShell.open('modes');
    quickSearches[1]?.focus();
  } else quickSearches[0]?.focus();
}
heart?.subscribeCycle(updateCycleUI);
heart?.ready.then(() => {
  // Lesson overlays are built only once the atlas exists; a deep link or a
  // reload inside a lesson selected its mode before that, so re-apply it.
  if (mode !== 'anatomy') {
    heart.setMode(mode);
    // A venous pulse case opened by a link (tamponade) can differ from its step: keep it.
    const keepExamPanel = mode === 'exam' && (examMode?.getView() === 'jvp' || location.hash.includes('finding=pulmonic_stenosis'));
    if (lessons[mode]) showStep({ keepExamPanel });
  }
  inspect(currentSelectedId, Boolean(chamberMode(mode)) || mode === 'defects', false);
}).catch(error => console.error('Atlas loading failed:', error));
select.addEventListener('change', () => inspect(select.value));
function formatWallReadout(value) {
  const amount = Number(value);
  return amount ? `${amount}% ${getTranslation('wallSection')}` : getTranslation('wallClosed');
}

document.querySelectorAll('[data-wall]').forEach(input => input.addEventListener('input', () => {
  heart?.setWallCut(input.dataset.wall, Number(input.value) / 100);
  const out = document.querySelector(`#wall-value-${input.dataset.wall}`);
  if (out) out.textContent = formatWallReadout(input.value);
  updateContextNote();
}));
document.querySelector('#restore-walls').addEventListener('click', () => {
  document.querySelectorAll('[data-wall]').forEach(input => {
    input.value = 0;
    heart?.setWallCut(input.dataset.wall, 0);
    const out = document.querySelector(`#wall-value-${input.dataset.wall}`);
    if (out) out.textContent = formatWallReadout(0);
  });
  resetChamberWalls();
  updateContextNote();
});
document.querySelector('#coronary-system').addEventListener('change', e => {heart?.setCoronarySystem(e.target.value);setTissueOpacity(e.target.value==='all'?100:20);});
document.querySelector('#root-window').addEventListener('change', e => {heart?.setRootWindow(e.target.checked);updateContextNote();});

// relabel: only the language changed; keep the step's interactive state
// (echo probe and task, EGM scenario, tissue opacity).
// Index of the step that opens the section holding step i (the last `menuLabel` at or before it), or -1.
function sectionHeadOf(steps, i) {
  for (let j = i; j >= 0; j--) if (steps[j]?.menuLabel) return j;
  return -1;
}

// Lesson step list. A lesson listed in the menu (physical examination, hemodynamics) shows only the
// title of the open step here; its steps are menu entries.
function stepListMarkup(steps, current) {
  if (MENU_STEP_LISTS.has(mode)) return `<div class="steps-current">${menuLeafTitle(steps[current], current)}</div>`;
  return steps.map((st, i) => `<button data-step="${i}" class="${i === current ? 'current' : ''}">${i + 1}. ${st.title}</button>`).join('');
}

/**
 * Mark the open lesson step in the menu. Without a nested list this is the chapter that holds
 * it (the last entry at or before it); with one, the chapter opens and its step is marked.
 */
function markCurrentSubstep() {
  const nested = MENU_STEP_LISTS.has(mode);
  const chapter = nested ? sectionHeadOf(lessons[mode]?.steps || [], step) : -1;
  const entries = [...document.querySelectorAll(`.mode-substep[data-mode="${mode}"]`)]
    .filter(b => b.classList.contains('mode-leaf') === nested);
  const current = entries.filter(b => Number(b.dataset.modeStep) <= step).pop();
  for (const b of document.querySelectorAll('.mode-substep')) {
    if (b === current) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
    const inMode = nested && b.dataset.mode === mode;
    if (b.classList.contains('mode-leaf')) b.hidden = !(inMode && Number(b.dataset.modeChapter) === chapter);
    else if (b.hasAttribute('aria-expanded')) b.setAttribute('aria-expanded', String(inMode && Number(b.dataset.modeStep) === chapter));
  }
}

function showStep({ relabel = false, keepExamPanel = false } = {}) {
  markCurrentSubstep();
  const isPacemaker = mode === 'pacemaker';
  const isBachmann = mode === 'bachmann';
  const isTransseptal = mode === 'transseptal';
  const isCath = mode === 'cath';
  const hasProgress = isPacemaker || isTransseptal || isCath || (isBachmann && step > 0);
  const progressEl = document.querySelector('#progress');
  const progressLabel = document.querySelector('#progress-label');
  const progressNote = document.querySelector('#progress-note');
  if (progressEl) progressEl.hidden = !hasProgress;
  if (progressLabel) progressLabel.hidden = !hasProgress;
  if (progressNote) progressNote.hidden = !hasProgress;
  const cathToggles = document.querySelector('#catheter-toggles');
  if (cathToggles) cathToggles.hidden = !isTransseptal;
  const tsLayers = document.querySelector('#transseptal-layers');
  if (tsLayers) tsLayers.hidden = !isTransseptal;

  const lesson = lessons[mode];
  if (!lesson) return;
  const s = lesson.steps[step];
  document.querySelector('#step-detail').textContent = s.text;
  document.querySelector('#steps').innerHTML = stepListMarkup(lesson.steps, step);
  const isLast = step === lesson.steps.length - 1;
  const nextBtnText = isLast ? getTranslation('restartExploration') : getTranslation('nextLandmark');
  document.querySelector('#next-step').textContent = nextBtnText;

  if (hasProgress) {
    if (progressEl) progressEl.value = 100;
    document.querySelector('#progress-value').textContent = '100%';
    heart?.setProgress(1.0);
    if (isBachmann) heart?.setBachmannStep(step);
    else if (isPacemaker) heart?.setPacemakerStep(step);
    else if (!isCath) heart?.setTransseptalStep(step);
    // Catheterization: the step's channels choose the catheter stage (hemo-mode.js).
  } else if (isBachmann) {
    heart?.setBachmannStep(step);
  } else if (mode === 'ablation') {
    heart?.setAblationStep(step);
    syncEpTools(s.view);
    kochSp?.setActive([1, 4].includes(step));
    if (!relabel) setTissueOpacity(String(s.view).startsWith('koch_') ? KOCH_TISSUE_PERCENT : Math.round(LESSON_TISSUE_OPACITY * 100));
  }

  if (isTransseptal) {
    syncCatheterUI();
  }

  if (!relabel) syncEpsHandoff(s);
  if (isCath) hemoMode?.applyStep(s, { relabel });
  if (mode === 'exam' && !keepExamPanel) examMode?.applyStep(s, lesson.steps[sectionHeadOf(lesson.steps, step)]?.examView);
  if (ECHO_MODALITY[mode] && !relabel) echoMode?.applyStep(s.echo);

  if (s.view) {
    heart?.setView(s.view, true);
  }
  if (s.landmark) {
    inspect(s.landmark, !s.view, true);
  }
}

const carmPanel = document.querySelector('#carm-panel');
const carmToggleBtn = document.querySelector('#carm-toggle-btn');
const carmDockBtn = document.querySelector('#carm-toggle-dock');
const carmHeader = document.querySelector('#carm-header');

function setCarmPanelOpen(open) {
  if (!carmPanel) return;
  carmPanel.classList.toggle('collapsed', !open);
  if (carmToggleBtn) carmToggleBtn.textContent = open ? '−' : '+';
  carmDockBtn?.setAttribute('aria-expanded', String(open));
}

function toggleCarmPanel() {
  if (!carmPanel) return;
  const isCollapsed = carmPanel.classList.contains('collapsed');
  setCarmPanelOpen(isCollapsed);
}

carmToggleBtn?.addEventListener('click', toggleCarmPanel);
carmDockBtn?.addEventListener('click', toggleCarmPanel);

function filterAtrialOptions() {
  for (const option of select.options) {
    if (mode === 'defects') {
      option.hidden = option.disabled = !DEFECT_TYPES.some(d => d.id === option.value);
    } else if (chamberMode(mode)) {
      option.hidden = option.disabled = !inChamberMode(mode, option.value);
    } else {
      option.hidden = option.disabled = false;
    }
  }
}
// Ablation (Koch step): close-up projections and optional layers.
function syncEpTools(view = null) {
  const optional = heart?.getEpOptional?.() || {};
  document.querySelectorAll('[data-ep-optional]').forEach(box => { box.checked = Boolean(optional[box.dataset.epOptional]); });
  document.querySelectorAll('[data-ep-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.epView === view)));
}
// The close-ups look through the free walls at the septum: fainter tissue.
const KOCH_TISSUE_PERCENT = 15;
function showKochCloseUp(view) {
  // The close-ups frame Koch's triangle: go to the Koch step first if another target is shown.
  if (mode === 'ablation' && ![1, 4].includes(step)) { step = 1; showStep(); }
  setTissueOpacity(KOCH_TISSUE_PERCENT);
  heart?.setView(view, true);
  syncEpTools(view);
}
document.querySelectorAll('[data-ep-view]').forEach(button => button.addEventListener('click', () => showKochCloseUp(button.dataset.epView)));
document.querySelectorAll('[data-ep-optional]').forEach(box => box.addEventListener('change', () => heart?.setEpOptional(box.dataset.epOptional, box.checked)));
// The Chiari network is a variant: shown only on request (the switch, or picking it from the focus list).
function setChiariNetwork(on) {
  heart?.setLayer('chiariNetwork', on);
  document.querySelectorAll('[data-chiari-network]').forEach(box => { box.checked = on; });
}
document.querySelectorAll('[data-chiari-network]').forEach(box => box.addEventListener('change', () => setChiariNetwork(box.checked)));
document.querySelectorAll('[data-chamber-focus]').forEach(button => button.addEventListener('click', () => inspect(button.dataset.chamberFocus)));
// RVOT superior section in the RV mode (Miyazaki 2026; Aronis 2026).
rvotSectionPanel = createRvotSectionPanel(document, {
  getLang: getContentLanguage,
  onToggle(on) { heart?.setRvotSection(on); if (on) { rvFigure2Panel?.setOn(false); rvFigure3Panel?.setOn(false); } else heart?.setView('anterior'); syncChamberWalls(); },
  onSegment(id) { heart?.setRvotSegment(id); },
  onVariant(value) { heart?.setRvotVariant(value); },
  onCamera(view) { heart?.setRvotCamera(view); }
});
// Miyazaki 2026 Figure 2 view: one of the two RV views at a time.
rvFigure2Panel = createRvFigure2Panel(document, {
  getLang: getContentLanguage,
  onToggle(on) { heart?.setRvFigure2(on); if (on) { rvotSectionPanel.setOn(false); rvFigure3Panel?.setOn(false); } syncChamberWalls(); }
});
/** RV wall slider follows a cut set by the Figure 2 view. */
function syncChamberWalls() {
  document.querySelectorAll('[data-chamber-wall]').forEach(input => {
    const value = Math.round((heart?.getState().wallCuts[input.dataset.chamberWall] || 0) * 100);
    input.value = value;
    const out = input.closest('.chamber-tools')?.querySelector('output');
    if (out) out.textContent = `${value}%`;
  });
}
const rvSlot = document.querySelector('[data-rvot-section-slot]');
rvFigure3Panel = createRvFigure3Panel(document, {
  getLang: getContentLanguage,
  getMeasures: () => heart?.getRvFigure3?.().measures || null,
  onLevel(level) { heart?.setRvFigure3Level(level); },
  onToggle(on) { heart?.setRvFigure3(on); if (on) { rvotSectionPanel.setOn(false); rvFigure2Panel.setOn(false); } else heart?.setView('anterior'); syncChamberWalls(); }
});
rvSlot?.replaceWith(rvFigure2Panel.element, rvFigure3Panel.element, rvotSectionPanel.element);
document.querySelectorAll('[data-ventricle-regions]').forEach(box => box.addEventListener('change', () => {
  heart?.setVentricleRegions(box.checked);
  document.querySelectorAll('[data-ventricle-regions]').forEach(other => { other.checked = box.checked; });
}));
document.querySelectorAll('[data-chamber-wall]').forEach(input => input.addEventListener('input', () => {
  const id = input.dataset.chamberWall;
  heart?.setWallCut(id, Number(input.value) / 100);
  const out = input.closest('.chamber-tools')?.querySelector('output');
  if (out) out.textContent = `${input.value}%`;
  const wallInput = document.querySelector(`[data-wall=${id}]`);
  if (wallInput) wallInput.value = input.value;
  const wallVal = document.querySelector(`#wall-value-${id}`);
  if (wallVal) wallVal.textContent = formatWallReadout(input.value);
  updateContextNote();
}));
// Layer groups start collapsed; the disclosure opens the substructure list,
// the checkbox keeps toggling visibility. The count shows visible children.
function updateLayerGroupCounts() {
  document.querySelectorAll('.layer-group').forEach(group => {
    const boxes = [...group.querySelectorAll('.layer-subgroup input[type=checkbox]')];
    const out = group.querySelector('[data-group-count]');
    if (out) out.textContent = `${boxes.filter(box => box.checked).length}/${boxes.length}`;
  });
}
document.querySelectorAll('.group-toggle').forEach(button => button.addEventListener('click', () => {
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  const list = document.getElementById(button.getAttribute('aria-controls'));
  if (list) list.hidden = !open;
}));
document.querySelector('#layers')?.addEventListener('change', updateLayerGroupCounts);

// The active mode and selection are written on the scene itself, so a
// screenshot always says what it shows (report section 13).
function updateSceneContext() {
  const el = document.querySelector('#scene-context');
  if (!el) return;
  const entry = getUiModes().find(([id]) => id === mode);
  const selected = currentSelectedId && structures[currentSelectedId]?.title;
  el.textContent = [entry && `${entry[1]} · ${entry[2]}`, selected && `${getTranslation('sceneSelected')}: ${selected}`].filter(Boolean).join(' · ');
}

// Explanations live in the right panel; the left panel keeps controls only.
function updateContextNote() {
  updateSceneContext();
  const box = document.querySelector('#context-note');
  const body = document.querySelector('#context-note-body');
  if (!box || !body) return;
  const notes = [];
  if (chamberMode(mode)) notes.push(chamberMode(mode).note);
  const cut = [...document.querySelectorAll('[data-wall], [data-chamber-wall]')].some(input => Number(input.value) > 0);
  if (cut) notes.push('wallToolsNote');
  if (document.querySelector('#root-window')?.checked) notes.push('rootWindowNote');
  body.replaceChildren(...notes.map(key => {
    const p = document.createElement('p');
    p.dataset.i18n = key;
    p.textContent = getTranslation(key);
    return p;
  }));
  box.hidden = notes.length === 0;
}

function setMode(newMode, updateUrl = true) {
  // A mode of another page (quick search, an old link) opens that page.
  if (!hostsMode(newMode)) {
    const href = modeHref(newMode);
    if (href) window.location.href = href;
    return;
  }
  // The simulator page hands the 3D view back before another lesson takes it over.
  if (newMode !== 'transseptal') tsSimulator.setOpen(false);
  // The example lesson runs in general anatomy; leaving it ends the task.
  if (newMode !== 'anatomy' && practice?.isActive()) practice.setStyle('explore');
  mode = newMode;
  modeEntered = true;
  rememberMode(newMode);
  step = 0;
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === mode && b.dataset.modeStep === undefined));
  markCurrentSubstep();
  // Restore the isolated hemodynamic scene before applying another mode.
  hemoMode?.exit();
  heart?.setMode(mode);
  const isDefects = mode === 'defects';
  const isEcho = Boolean(ECHO_MODALITY[mode]);
  if(isDefects){defectPanel.show();setFluoroscopyActive(false);}else defectPanel.hide();
  if (isDefects || mode === 'micro') setFibresActive(false);
  document.querySelector('#cycle-panel').hidden=isDefects;
  const structInfoEl = document.querySelector('#structure-info');
  // Echo: the sector, controls and feedback come first; the structure card would push them down.
  // Physical examination: the auscultation / venous pressure panel and the lesson lead; the structure card would push them down.
  if (structInfoEl) structInfoEl.hidden = isDefects || isEcho || mode === 'exam';
  const structureIndexEl = document.querySelector('.structure-index');
  if (structureIndexEl) structureIndexEl.hidden = isEcho || mode === 'exam';

  if (mode === 'cath') hemoMode?.enter(); else hemoMode?.exit();
  // Like the EP panel: the hemodynamics panel heads the lesson column, the structure card steps aside.
  if (mode === 'cath') document.documentElement.dataset.hemoOpen = 'true'; else delete document.documentElement.dataset.hemoOpen;
  if (mode === 'exam') examMode?.enter(); else examMode?.exit();
  if (isEcho) echoMode?.enter(ECHO_MODALITY[mode]); else echoMode?.exit();
  // Mode-scoped styling (echo: no C-arm panel, no anatomy practice switcher).
  document.documentElement.dataset.appMode = mode;
  // Practice (Free / Guided / Test) and its Findings tab belong to the structure-picking anatomy modes;
  // the lesson modes (angiography, EP, pacemaker, ...) have their own steps, so those controls stay hidden.
  const usesPractice = mode === 'anatomy' || Boolean(chamberMode(mode));
  document.documentElement.dataset.practice = usesPractice ? 'on' : 'off';
  panelShell?.setTabVisible('findings', usesPractice);
  // The C-Arm is a drawer hidden at the right edge in every mode; the dock button or C opens it.
  setCarmPanelOpen(false);

  const opacity = lessons[mode] ? Math.round(LESSON_TISSUE_OPACITY * 100) : 100;
  setTissueOpacity(opacity);

  document.querySelector('#layers').hidden = mode === 'micro' || Boolean(chamberMode(mode)) || mode === 'defects';
  document.querySelectorAll('.chamber-tools').forEach(section => { section.hidden = section.dataset.chamberMode !== mode; });
  document.querySelector('#ep-tools').hidden = mode !== 'ablation';
  if (mode !== 'ablation') { epsHandoff.show(null); kochSp?.setActive(false); }
  tsGuide.setActive(mode === 'transseptal');
  tsSimulator.setActive(mode === 'transseptal');
  if (mode === 'ablation') syncEpTools();
  updateContextNote();
  panelShell?.refresh();
  // On a phone the echo image lives in the Learn sheet: open it with the mode, the 3D scene stays in the strip
  // above it. Angiography steps and the hemodynamics panel stay behind the Learn tab so the model keeps the screen.
  if (isEcho && panelShell?.isMobile()) panelShell.open('learn', undefined, 'half');
  headerTabs?.refresh();
  filterAtrialOptions();
  document.querySelectorAll(`.chamber-tools[data-chamber-mode="${mode}"] [data-chamber-wall]`).forEach(input => {
    const value = Math.round((heart?.getState().wallCuts[input.dataset.chamberWall] || 0) * 100);
    input.value = value;
    const out = input.closest('.chamber-tools').querySelector('output');
    if (out) out.textContent = `${value}%`;
  });
  document.querySelector('#lesson').hidden = !lessons[mode];

  if (lessons[mode]) {
    document.querySelector('#lesson-title').textContent = lessons[mode].title;
    document.querySelector('#lesson-intro').textContent = lessons[mode].intro;
    showStep();
  } else {
    inspect(mode === 'micro' ? 'micro' : chamberMode(mode) ? chamberMode(mode).chamber : mode === 'defects' ? defectPanel.getSelected() : 'lv', true, false);
  }

  if (updateUrl && !isUpdatingRoute) {
    syncUrl();
  }
}

// URL Hash Routing
function syncUrl() {
  const hash = tsSimulator.isOpen() ? SIMULATOR_HASH : `#/mode/${mode}?structure=${currentSelectedId}`;
  if (window.location.hash !== hash) {
    history.replaceState(null, '', hash);
  }
  rememberRoute(hash);
}

function handleHashChange() {
  const hash = window.location.hash;
  if (!hash || hash === '#/') return;

  isUpdatingRoute = true;
  try {
    const match = hash.match(/#\/mode\/([a-z]+)/i);
    // The former hemodynamics mode is part of catheterization now.
    const targetMode = match ? (match[1] === 'hemodynamics' ? 'cath' : match[1]) : null;

    const query = hash.split('?')[1] || '';
    // Old links and bookmarks of modes that moved to their own page.
    if (targetMode && !hostsMode(targetMode)) {
      const href = modeHref(targetMode, query);
      if (href) { window.location.replace(href); return; }
    }

    const urlParams = new URLSearchParams(query);
    // Cross-page case links: the JVP opens the catheter case and back.
    if (targetMode === 'cath' && urlParams.get('scenario')) { openCathCase(urlParams.get('scenario')); return; }
    if (targetMode === 'exam' && urlParams.get('jvp')) { openJvpCase(urlParams.get('jvp')); return; }
    if (targetMode === 'exam' && urlParams.get('finding')) {
      const index = lessons.exam.steps.findIndex(s => s.finding === urlParams.get('finding'));
      if (index >= 0) { openLessonStep('exam', index); return; }
      if (urlParams.get('finding') === 'pulmonic_stenosis') {
        openLessonStep('exam', 0);
        examMode?.applyStep({ finding: 'pulmonic_stenosis' }, 'auscultation');
        return;
      }
    }
    const targetStructure = urlParams.get('structure') || (hash.match(/#\/structure\/([a-z0-9_-]+)/i)?.[1]);

    if (targetMode && modes.some(([id]) => id === targetMode)) {
      if (targetMode !== mode || !modeEntered) setMode(targetMode, false);
    }

    if (targetStructure && structures[targetStructure]) {
      inspect(targetStructure, true, false);
    }
    // A camera preset carried over from another page (the mitral view of the angiography page),
    // applied once the atlas loads: the ready handler re-inspects the selection first.
    const targetView = urlParams.get('view');
    if (targetView && document.querySelector(`[data-view="${CSS.escape(targetView)}"], [data-angio="${CSS.escape(targetView)}"]`)) heart?.ready.then(() => setCameraPreset(targetView)).catch(() => {});
    tsSimulator.setOpen(mode === 'transseptal' && urlParams.get('panel') === 'simulator');
    rememberRoute(window.location.hash);   // a deep link is a visit too (syncUrl is skipped here)
  } finally {
    isUpdatingRoute = false;
  }
}

window.addEventListener('hashchange', handleHashChange);
if (window.location.hash && window.location.hash !== '#/') {
  // Deferred: a lesson-mode deep link triggers setView -> joystick sync,
  // which reads consts (pad, puck) declared later in this module (TDZ crash).
  queueMicrotask(handleHashChange);
} else if (HOME_MODE !== 'anatomy') {
  // A lesson page without a route opens its first lesson (deferred for the same reason).
  queueMicrotask(() => setMode(HOME_MODE));
} else {
  inspect('lv', false, true);
}

document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => {
  // Moving inside a lesson listed in the menu keeps the mode and its panel state.
  const sameLesson = button.dataset.modeStep !== undefined && button.dataset.mode === mode && MENU_STEP_LISTS.has(mode);
  if (!sameLesson) setMode(button.dataset.mode);
  // A lesson-step entry (the EP chapters in the menu) opens the mode at that step.
  if (button.dataset.modeStep !== undefined) {
    step = Math.max(0, Math.min((lessons[button.dataset.mode]?.steps.length || 1) - 1, Number(button.dataset.modeStep) || 0));
    showStep();
  }
}));

const chambersBox = document.querySelector('[data-layer="chambers"]');
const subBoxes = ['lv', 'rv', 'la', 'ra', 'laa'].map(id => document.querySelector(`[data-layer="${id}"]`)).filter(Boolean);

chambersBox?.addEventListener('change', () => {
  const isChecked = chambersBox.checked;
  subBoxes.forEach(b => {
    b.checked = isChecked;
  });
  heart?.setLayer('chambers', isChecked);
});

subBoxes.forEach(b => {
  b.addEventListener('change', () => {
    heart?.setLayer(b.dataset.layer, b.checked);
    if (chambersBox) {
      const anyChecked = subBoxes.some(x => x.checked);
      const allChecked = subBoxes.every(x => x.checked);
      chambersBox.checked = allChecked;
      chambersBox.indeterminate = anyChecked && !allChecked;
    }
  });
});

document.querySelectorAll('[data-layer]:not([data-layer="chambers"]):not([data-layer="lv"]):not([data-layer="rv"]):not([data-layer="la"]):not([data-layer="ra"]):not([data-layer="veins"]):not([data-layer="conduction"]):not([data-layer="icns"]):not([data-layer="vrasgp"]):not([data-layer="vlasgp"]):not([data-layer="ldsgp"]):not([data-layer="mdsgp"]):not([data-layer="drasgp"]):not([data-layer="rcsgp"]):not([data-layer="lcsgp"]):not([data-layer="rsgp"]):not([data-layer="pisgp"]):not([data-layer="valves"]):not([data-layer="aortic-valve"]):not([data-layer="mitral"]):not([data-layer="tricuspid"]):not([data-layer="pulmonary-valve"]):not([data-layer="papillary"]):not([data-layer="flow"])').forEach(el => {
  el.addEventListener('change', () => heart?.setLayer(el.dataset.layer, el.checked));
});

const icnsBox = document.querySelector('input[data-layer="icns"]');
const icnsSubBoxes = ['vrasgp', 'vlasgp', 'ldsgp', 'mdsgp', 'drasgp', 'rcsgp', 'lcsgp', 'rsgp', 'pisgp'].map(id => document.querySelector(`input[data-layer="${id}"]`)).filter(Boolean);

icnsBox?.addEventListener('change', () => {
  const isChecked = icnsBox.checked;
  icnsSubBoxes.forEach(b => {
    b.checked = isChecked;
    heart?.setLayer(b.dataset.layer, isChecked);
  });
  heart?.setLayer('icns', isChecked);
});

icnsSubBoxes.forEach(b => {
  b.addEventListener('change', () => {
    heart?.setLayer(b.dataset.layer, b.checked);
    if (icnsBox) {
      const anyChecked = icnsSubBoxes.some(x => x.checked);
      const allChecked = icnsSubBoxes.every(x => x.checked);
      icnsBox.checked = anyChecked;
      icnsBox.indeterminate = anyChecked && !allChecked;
      heart?.setLayer('icns', anyChecked);
    }
  });
});

// C-Arm panel is docked in the Structure Spotlight column; header click toggles collapse.
carmHeader?.addEventListener('click', e => {
  if (e.target.closest('button')) return;
  toggleCarmPanel();
});

// Veins, conduction and valves follow their group checkbox in the Layers panel.
let veinsVisible = true;
const veinsCheckbox = document.querySelector('input[data-layer="veins"]');

function setVeinsState(visible) {
  veinsVisible = visible;
  heart?.setVeinsVisible(veinsVisible);
  if (veinsCheckbox) veinsCheckbox.checked = veinsVisible;
  document.querySelectorAll('[data-layer="cs"], [data-layer="gcv"], [data-layer="mcv"], [data-layer="piv"], [data-layer="pv"], [data-layer="svc"], [data-layer="ivc"]').forEach(cb => {
    cb.checked = visible;
  });
}

veinsCheckbox?.addEventListener('change', () => {
  setVeinsState(veinsCheckbox.checked);
});

let conductionVisible = true;
const conductionCheckbox = document.querySelector('input[data-layer="conduction"]');

function setConductionState(visible) {
  conductionVisible = visible;
  heart?.setConductionVisible(conductionVisible);
  if (conductionCheckbox) conductionCheckbox.checked = conductionVisible;
}

conductionCheckbox?.addEventListener('change', () => {
  setConductionState(conductionCheckbox.checked);
});

let valvesVisible = true;
const valvesCheckbox = document.querySelector('input[data-layer="valves"]');
const valveSubBoxes = ['aortic-valve', 'mitral', 'mitral-posterior', 'mitral-anterior', 'tricuspid', 'tricuspid-septal', 'tricuspid-inferior', 'tricuspid-anterior', 'mitral-annulus', 'tricuspid-annulus', 'pulmonary-valve', 'papillary'].map(id => document.querySelector(`input[data-layer="${id}"]`)).filter(Boolean);

function setValvesState(visible) {
  valvesVisible = visible;
  heart?.setValvesVisible(valvesVisible);
  if (valvesCheckbox) {
    valvesCheckbox.checked = valvesVisible;
    valvesCheckbox.indeterminate = false;
  }
  valveSubBoxes.forEach(b => b.checked = valvesVisible);
}

valvesCheckbox?.addEventListener('change', () => {
  setValvesState(valvesCheckbox.checked);
});

valveSubBoxes.forEach(b => {
  b.addEventListener('change', () => {
    heart?.setLayer(b.dataset.layer, b.checked);
    if (valvesCheckbox) {
      const anyChecked = valveSubBoxes.some(x => x.checked);
      const allChecked = valveSubBoxes.every(x => x.checked);
      valvesCheckbox.checked = allChecked;
      valvesCheckbox.indeterminate = anyChecked && !allChecked;
      valvesVisible = anyChecked;
    }
  });
});

let isDraggingPuck = false;
const pad = document.querySelector('#joystick-pad');
const puck = document.querySelector('#joystick-puck');

function setPuckFromAngles(laoRao, craCau) {
  if (!pad || !puck || isDraggingPuck) return;
  const rect = pad.getBoundingClientRect();
  const halfW = (rect.width || 116) / 2 - 11;
  const halfH = (rect.height || 84) / 2 - 11;

  const px = THREE.MathUtils.clamp((laoRao / 90) * halfW, -halfW, halfW);
  const py = THREE.MathUtils.clamp((-craCau / 45) * halfH, -halfH, halfH);

  puck.style.transform = `translate(${px}px, ${py}px)`;
}

function handleJoystickPointer(e) {
  if (!pad) return;
  const rect = pad.getBoundingClientRect();
  const halfW = rect.width / 2;
  const halfH = rect.height / 2;
  const cx = rect.left + halfW;
  const cy = rect.top + halfH;

  const dx = THREE.MathUtils.clamp(e.clientX - cx, -halfW, halfW);
  const dy = THREE.MathUtils.clamp(e.clientY - cy, -halfH, halfH);

  const laoRao = Math.round((dx / halfW) * 90);
  const craCau = Math.round((-dy / halfH) * 45);

  const puckX = THREE.MathUtils.clamp((dx / halfW) * (halfW - 11), -(halfW - 11), halfW - 11);
  const puckY = THREE.MathUtils.clamp((dy / halfH) * (halfH - 11), -(halfH - 11), halfH - 11);
  puck.style.transform = `translate(${puckX}px, ${puckY}px)`;

  heart?.setAngioProjection(laoRao, craCau, false);
}

pad?.addEventListener('pointerdown', e => {
  isDraggingPuck = true;
  pad.setPointerCapture(e.pointerId);
  handleJoystickPointer(e);
});

pad?.addEventListener('pointermove', e => {
  if (!isDraggingPuck) return;
  handleJoystickPointer(e);
});

const stopPuckDrag = e => {
  if (!isDraggingPuck) return;
  isDraggingPuck = false;
  try { pad.releasePointerCapture(e.pointerId); } catch (_) {}
};
pad?.addEventListener('pointerup', stopPuckDrag);
pad?.addEventListener('pointercancel', stopPuckDrag);

document.querySelectorAll('[data-nudge]').forEach(btn => {
  btn.addEventListener('click', () => {
    const current = heart?.getAngioAngles() || { laoRao: 0, craCau: 0 };
    let { laoRao, craCau } = current;
    const nudge = btn.dataset.nudge;
    if (nudge === 'cra') craCau = Math.min(45, craCau + 5);
    else if (nudge === 'cau') craCau = Math.max(-45, craCau - 5);
    else if (nudge === 'lao') laoRao = Math.min(90, laoRao + 5);
    else if (nudge === 'rao') laoRao = Math.max(-90, laoRao - 5);
    heart?.setAngioProjection(laoRao, craCau, true);
  });
});

document.querySelectorAll('[data-angio]').forEach(btn => {
  btn.addEventListener('click', () => {
    const angioKey = btn.dataset.angio;
    heart?.setView(angioKey, true);
    document.querySelectorAll('[data-angio]').forEach(b => b.classList.toggle('active', b === btn));
    document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('selected', b.dataset.view === angioKey));
    const angioText = getAngioDescription(angioKey);
    if (angioText) {
      const descEl = document.querySelector('#carm-projection-desc');
      if (descEl) descEl.textContent = angioText;
    }
  });
});

let fluoroActive = false;
let segmentationActive = false;
const fluoroDockBtn = document.querySelector('#fluoro-toggle-dock');
// Anatomy contours over the fluoroscopy image (fluoro-contours.js), on by default.
const fluoroContoursBtn = document.querySelector('#fluoro-contours-toggle');
fluoroContoursBtn?.addEventListener('click', () => {
  const on = fluoroContoursBtn.getAttribute('aria-pressed') !== 'true';
  fluoroContoursBtn.setAttribute('aria-pressed', String(on));
  heart?.setFluoroContours(on);
});

function setFluoroscopyActive(active) {
  fluoroActive = Boolean(active);
  if (fluoroActive && segmentationActive) setSegmentationActive(false);
  if (fluoroActive && fibresActive) setFibresActive(false);
  if (fluoroActive && sliceActive) setSliceActive(false);
  heart?.setFluoroscopy(fluoroActive);
  if (fluoroDockBtn) {
    fluoroDockBtn.setAttribute('aria-pressed', String(fluoroActive));
    fluoroDockBtn.classList.toggle('active', fluoroActive);
  }
  document.querySelector('main')?.classList.toggle('fluoroscopy-active', fluoroActive);
  if (fluoroContoursBtn) fluoroContoursBtn.hidden = !fluoroActive;
}

function toggleFluoroscopy() {
  if(mode==='defects')return;
  setFluoroscopyActive(!fluoroActive);
}

fluoroDockBtn?.addEventListener('click', toggleFluoroscopy);

// Segmentation-style label colours (segmentation-view.js). Fluoroscopy is a different
// rendering of the same scene, so turning one on turns the other off.
const segmentationBtn = document.querySelector('#segmentation-toggle');
function setSegmentationActive(active) {
  segmentationActive = Boolean(active);
  if (segmentationActive && fluoroActive) setFluoroscopyActive(false);
  if (segmentationActive && fibresActive) setFibresActive(false);
  heart?.setSegmentation(segmentationActive);
  segmentationBtn?.setAttribute('aria-pressed', String(segmentationActive));
}
segmentationBtn?.addEventListener('click', () => setSegmentationActive(!segmentationActive));

// General 3-plane slice view (Axial / Coronal / Sagittal) with inward wall caps.
const sliceToggleBtn = document.querySelector('#slice-toggle');
const sliceBarEl = document.querySelector('#slice-bar');
const sliceSliderEl = document.querySelector('#slice-position');
const sliceReadoutEl = document.querySelector('#slice-readout');
const sliceFlipBtn = document.querySelector('#slice-flip');
const sliceFrameBtn = document.querySelector('#slice-frame');
const sliceCloseBtn = document.querySelector('#slice-close');
const sliceStepDownBtn = document.querySelector('#slice-step-down');
const sliceStepUpBtn = document.querySelector('#slice-step-up');
const sliceAxisBtns = [...document.querySelectorAll('[data-slice-axis]')];
let sliceActive = false;

function syncSliceUI(state = heart?.getSliceView()) {
  if (!state) return;
  sliceActive = Boolean(state.enabled);
  if (sliceBarEl) sliceBarEl.hidden = !sliceActive;
  if (sliceToggleBtn) {
    sliceToggleBtn.setAttribute('aria-pressed', String(sliceActive));
    sliceToggleBtn.classList.toggle('active', sliceActive);
  }
  const pct = Math.round((state.position ?? 0.52) * 100);
  if (sliceSliderEl && Number(sliceSliderEl.value) !== pct) sliceSliderEl.value = String(pct);
  if (sliceReadoutEl) {
    const sign = state.offsetMm > 0 ? '+' : '';
    sliceReadoutEl.textContent = `${pct}% · ${sign}${state.offsetMm ?? 0} mm`;
  }
  if (sliceFlipBtn) sliceFlipBtn.setAttribute('aria-pressed', String(Boolean(state.flip)));
  sliceAxisBtns.forEach(btn => {
    const on = btn.dataset.sliceAxis === state.axis;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

function setSliceActive(active, { axis, position, flip, frame } = {}) {
  const next = Boolean(active);
  if (next && fluoroActive) setFluoroscopyActive(false);
  const patch = { enabled: next };
  if (axis) patch.axis = axis;
  if (position !== undefined) patch.position = position;
  if (flip !== undefined) patch.flip = flip;
  if (frame !== undefined) patch.frame = frame;
  const state = heart?.setSliceView(patch);
  syncSliceUI(state);
}

function stepSlicePosition(deltaPct) {
  if (!sliceActive || !heart) return;
  const cur = heart.getSliceView();
  const next = Math.min(0.96, Math.max(0.04, (cur.position ?? 0.52) + deltaPct / 100));
  syncSliceUI(heart.setSliceView({ position: next }));
}

sliceToggleBtn?.addEventListener('click', () => {
  if (mode === 'defects' || mode === 'micro') return;
  setSliceActive(!sliceActive, { frame: !sliceActive });
});
sliceAxisBtns.forEach(btn => {
  btn.addEventListener('click', () => setSliceActive(true, { axis: btn.dataset.sliceAxis, frame: true }));
});
sliceSliderEl?.addEventListener('input', e => {
  const pos = Number(e.target.value) / 100;
  syncSliceUI(heart?.setSliceView({ enabled: true, position: pos }));
});
sliceFlipBtn?.addEventListener('click', () => {
  const cur = heart?.getSliceView();
  if (!cur) return;
  syncSliceUI(heart.setSliceView({ flip: !cur.flip, frame: true }));
});
sliceFrameBtn?.addEventListener('click', () => heart?.frameSliceView(true));
sliceCloseBtn?.addEventListener('click', () => setSliceActive(false));
sliceStepDownBtn?.addEventListener('click', () => stepSlicePosition(-2));
sliceStepUpBtn?.addEventListener('click', () => stepSlicePosition(2));

// Optional dark studio stage for higher specular/rim depth on the 3D heart.
const studioDarkBtn = document.querySelector('#viewport-studio-dark');
let studioDarkActive = false;
function setStudioDarkActive(active, persist = true) {
  studioDarkActive = Boolean(active);
  heart?.setStudioDark(studioDarkActive);
  document.querySelector('main')?.classList.toggle('studio-dark', studioDarkActive);
  if (studioDarkBtn) {
    studioDarkBtn.setAttribute('aria-pressed', String(studioDarkActive));
    const moon = studioDarkBtn.querySelector('.icon-moon');
    const sun = studioDarkBtn.querySelector('.icon-sun');
    if (moon) moon.style.display = studioDarkActive ? 'none' : 'block';
    if (sun) sun.style.display = studioDarkActive ? 'block' : 'none';
  }
  if (persist) {
    try { localStorage.setItem('cardia_studio_dark', studioDarkActive ? '1' : '0'); } catch (_) {}
  }
}
studioDarkBtn?.addEventListener('click', () => setStudioDarkActive(!studioDarkActive));
try {
  if (localStorage.getItem('cardia_studio_dark') === '1') setStudioDarkActive(true, false);
} catch (_) {}

// Beating muscle fibres of the LV (myofibres.js, myofibre-panel.js). The view
// brings its own dark stage and starts the beat; closing it restores the stage.
const FIBRE_SLOW_SPEED = 0.35;
const fibreBtn = document.querySelector('#fibre-toggle');
let fibresActive = false, fibreStageWasLight = false;
const fibrePanel = createMyofibrePanel(document.querySelector('#viewport'), {
  onLayer: id => heart?.setMyofibreLayer(id),
  onInside: on => heart?.setMyofibreInside(on),
  onSlow: on => heart?.setCycleSpeed(on ? FIBRE_SLOW_SPEED : 1),
  onClose: () => setFibresActive(false)
});
function setFibresActive(active) {
  const next = Boolean(active) && mode !== 'defects' && mode !== 'micro';
  if (next === fibresActive) return;
  fibresActive = next;
  if (next && fluoroActive) setFluoroscopyActive(false);
  if (next && segmentationActive) setSegmentationActive(false);
  const wasInside = heart?.getMyofibres().inside;
  heart?.setMyofibres(next);
  if (next) {
    fibreStageWasLight = !studioDarkActive;
    if (fibreStageWasLight) setStudioDarkActive(true, false);
    const cycle = heart?.getCycleState();
    if (cycle && !cycle.playing && !cycle.reducedMotion) document.querySelector('#beat')?.click();
  } else {
    if (fibreStageWasLight) setStudioDarkActive(false, false);
    fibreStageWasLight = false;
    heart?.setCycleSpeed(1);
    if (wasInside) heart?.setView('anterior');
  }
  fibreBtn?.setAttribute('aria-pressed', String(next));
  fibrePanel.setOpen(next);
  syncFibrePanel();
}
fibreBtn?.addEventListener('click', () => setFibresActive(!fibresActive));
const syncFibrePanel = () => { if (heart) fibrePanel.update(heart.getCycleState().phase, heart.getMyofibres().inside); };
heart?.subscribeCycle(syncFibrePanel);
// After the view buttons' own handlers.
document.querySelector('.view-controls')?.addEventListener('click', syncFibrePanel);

function updateJoystickFromCamera(angles) {
  const { laoRao, craCau, laoRaoStr, craCauStr, label } = angles;
  const badge = document.querySelector('#carm-angle-badge');
  if (badge) badge.textContent = label;

  setPuckFromAngles(laoRao, craCau);

  const presets = {
    spider: { laoRao: 45, craCau: -30 },
    rao_cranial: { laoRao: -30, craCau: 30 },
    lao_cranial: { laoRao: 45, craCau: 30 },
    rao_caudal: { laoRao: -30, craCau: -20 },
    ap_cranial: { laoRao: 0, craCau: 35 },
    ap_caudal: { laoRao: 0, craCau: -30 },
    lao: { laoRao: 45, craCau: 0 },
    rao: { laoRao: -30, craCau: 0 },
    lateral: { laoRao: 90, craCau: 0 },
    anterior: { laoRao: 0, craCau: 0 }
  };
  let matchedPreset = null;
  for (const [key, p] of Object.entries(presets)) {
    if (Math.abs(laoRao - p.laoRao) <= 4 && Math.abs(craCau - p.craCau) <= 4) {
      matchedPreset = key;
      break;
    }
  }

  document.querySelectorAll('[data-angio]').forEach(b => {
    b.classList.toggle('active', b.dataset.angio === matchedPreset);
  });

  const descEl = document.querySelector('#carm-projection-desc');
  if (descEl) {
    if (matchedPreset && getAngioDescription(matchedPreset)) {
      descEl.textContent = getAngioDescription(matchedPreset);
    } else {
      descEl.textContent = getAngioDescription('custom', { laoRaoStr, craCauStr });
    }
  }
}

function setCameraPreset(viewName) {
  if (viewName === 'mitral') {
    if (!hostsMode('anatomy')) { window.location.href = modeHref('anatomy', 'structure=mitral&view=mitral'); return; }
    if (mode !== 'anatomy') setMode('anatomy');
    inspect('mitral', false);
  }
  heart?.setView(viewName, true);
  if (viewName === 'root') { document.querySelector('#root-window').checked = true; updateContextNote(); }
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('selected', b.dataset.view === viewName));
  const presetText = getAngioDescription(viewName);
  if (presetText) {
    const descEl = document.querySelector('#carm-projection-desc');
    if (descEl) descEl.textContent = presetText;
  }
}

document.querySelectorAll('[data-view]').forEach(el => el.addEventListener('click', () => {
  setCameraPreset(el.dataset.view);
}));

// Tissue opacity has one control (the viewport myocardium slider and its
// toggle); every caller routes through setTissueOpacity.
let myoRestoreOpacity = 30;
function setTissueOpacity(percent) {
  const value = Math.round(Math.min(100, Math.max(15, Number(percent) || 100)));
  heart?.setOpacity(value / 100);
  const myo = document.querySelector('#myo-opacity');
  if (myo) myo.value = value;
  const myoLabel = document.querySelector('#myo-value');
  if (myoLabel) myoLabel.textContent = `${value}%`;
  const btn = document.querySelector('#myo-toggle');
  if (btn) {
    btn.classList.toggle('active', value < 100);
    btn.setAttribute('aria-pressed', String(value < 100));
  }
}
function toggleMyocardium() {
  const current = Number(document.querySelector('#myo-opacity')?.value || 100);
  if (current < 100) {
    myoRestoreOpacity = current;
    setTissueOpacity(100);
  } else {
    setTissueOpacity(myoRestoreOpacity);
  }
}
document.querySelector('#myo-opacity')?.addEventListener('input', e => setTissueOpacity(e.target.value));
document.querySelector('#myo-toggle')?.addEventListener('click', toggleMyocardium);

function toggleBeat() {
  const state = heart?.getCycleState();
  const nextPlaying = !state?.playing;
  heart?.setBeating(nextPlaying);
}

document.querySelector('#beat').addEventListener('click', toggleBeat);

function toggleFlow() {
  const nextVisible = !heart?.getFlowVisible();
  heart?.setFlowVisible(nextVisible);
  const flowBtn = document.querySelector('#flow-toggle');
  if (flowBtn) {
    flowBtn.classList.toggle('active', nextVisible);
    flowBtn.setAttribute('aria-pressed', String(nextVisible));
  }
  const flowBox = document.querySelector('input[data-layer="flow"]');
  if (flowBox) flowBox.checked = nextVisible;
}

document.querySelector('#flow-toggle')?.addEventListener('click', toggleFlow);

const flowCheckbox = document.querySelector('input[data-layer="flow"]');
if (flowCheckbox) {
  flowCheckbox.addEventListener('change', e => {
    heart?.setFlowVisible(e.target.checked);
    const flowBtn = document.querySelector('#flow-toggle');
    if (flowBtn) {
      flowBtn.classList.toggle('active', e.target.checked);
      flowBtn.setAttribute('aria-pressed', String(e.target.checked));
    }
  });
}

document.querySelector('#cycle-scrubber')?.addEventListener('input', e => {
  heart?.seekCycle(Number(e.target.value) / 100);
});

const wiggersToggle = document.querySelector('#wiggers-toggle');
function setWiggersOpen(open) {
  const strip = document.querySelector('#wiggers-strip');
  if (!strip || !wiggersToggle) return;
  strip.hidden = !open;
  wiggersToggle.classList.toggle('active', open);
  wiggersToggle.setAttribute('aria-pressed', String(open));
  const state = lastCycleState || heart?.getCycleState?.();
  if (open && state) {
    const isTr = getContentLanguage() === 'tr';
    drawWiggers(document.querySelector('#wiggers-canvas'), state, isTr ? 'tr' : 'en', wiggersProfile());
    const timing = document.querySelector('#wiggers-timing');
    if (timing) timing.textContent = formatCycleTiming(state.bpm, isTr ? 'tr' : 'en');
  }
}
wiggersToggle?.addEventListener('click', () => {
  setWiggersOpen(document.querySelector('#wiggers-strip')?.hidden);
});

// The ECG cursor is draggable: the heart follows the phase under the pointer.
// Playback pauses while dragging and resumes on release.
const ecgStrip = document.querySelector('#ecg-canvas');
let ecgDrag = null;
function ecgSeek(e) {
  const bpm = heart?.getCycleState?.().bpm || 72;
  heart?.seekCycle(ecgPhaseAt(ecgStrip, e.clientX, bpm));
}
ecgStrip?.addEventListener('pointerdown', e => {
  const playing = Boolean(heart?.getCycleState?.().playing);
  if (playing) heart?.setBeating(false);
  ecgDrag = { resume: playing };
  try { ecgStrip.setPointerCapture(e.pointerId); } catch (_) {}
  ecgSeek(e);
});
ecgStrip?.addEventListener('pointermove', e => { if (ecgDrag) ecgSeek(e); });
const ecgRelease = () => { if (ecgDrag?.resume) heart?.setBeating(true); ecgDrag = null; };
ecgStrip?.addEventListener('pointerup', ecgRelease);
ecgStrip?.addEventListener('pointercancel', ecgRelease);
ecgStrip?.addEventListener('keydown', e => {
  const step = { ArrowRight: 0.01, ArrowUp: 0.01, ArrowLeft: -0.01, ArrowDown: -0.01, PageUp: 0.1, PageDown: -0.1 }[e.key];
  if (step === undefined) return;
  e.preventDefault();
  e.stopPropagation();
  const phase = heart?.getCycleState?.().phase || 0;
  heart?.seekCycle(((phase + step) % 1 + 1) % 1);
});

// Click / drag on the diagram scrubs the cycle phase.
const wiggersCanvas = document.querySelector('#wiggers-canvas');
let wiggersDragging = false;
function wiggersSeek(e) {
  const bpm = heart?.getCycleState?.().bpm || 72;
  heart?.seekCycle(wiggersPhaseAt(wiggersCanvas, e.clientX, bpm));
}
wiggersCanvas?.addEventListener('pointerdown', e => {
  wiggersDragging = true;
  try { wiggersCanvas.setPointerCapture(e.pointerId); } catch (_) {}
  wiggersSeek(e);
});
wiggersCanvas?.addEventListener('pointermove', e => { if (wiggersDragging) wiggersSeek(e); });
wiggersCanvas?.addEventListener('pointerup', () => { wiggersDragging = false; });
wiggersCanvas?.addEventListener('pointercancel', () => { wiggersDragging = false; });

document.querySelector('#cycle-bpm')?.addEventListener('input', e => {
  heart?.setBpm(Number(e.target.value));
});

document.querySelectorAll('.cycle-preset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    heart?.setBpm(Number(btn.dataset.bpm));
  });
});

document.querySelector('#cycle-rhythm')?.addEventListener('change', e => {
  heart?.setRhythm(e.target.value);
});

/**
 * View reset: clear layers, tools and camera, then re-open the current module at the current step's own
 * view (e.g. Koch's triangle), not the general anatomy view.
 */
function resetView() {
  const current = mode, currentStep = step;
  resetAll();
  if (current !== HOME_MODE) setMode(current);
  if (lessons[current] && currentStep > 0 && currentStep < lessons[current].steps.length) {
    step = currentStep;
    showStep();
  }
}

function resetAll() {
  setMode(HOME_MODE);
  heart?.reset();
  const rw = document.querySelector('#root-window');
  if (rw) rw.checked = false;
  const cs = document.querySelector('#coronary-system');
  if (cs) cs.value = 'all';

  setTissueOpacity(100);

  document.querySelectorAll('[data-wall]').forEach(input => {
    input.value = 0;
    const out = document.querySelector(`#wall-value-${input.dataset.wall}`);
    if (out) out.textContent = formatWallReadout(0);
  });
  resetChamberWalls();

  setVeinsState(true);
  setConductionState(true);
  setValvesState(true);
  syncLayerCheckboxesFromHeart();

  setFluoroscopyActive(false);
  setSegmentationActive(false);
  setFibresActive(false);
  setSliceActive(false);

  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('selected', b.dataset.view === 'anterior'));
  document.querySelectorAll('[data-angio]').forEach(b => b.classList.remove('active'));

  const flowBtn = document.querySelector('#flow-toggle');
  if (flowBtn) {
    flowBtn.classList.remove('active');
    flowBtn.setAttribute('aria-pressed', 'false');
  }
  const flowBox = document.querySelector('input[data-layer="flow"]');
  if (flowBox) flowBox.checked = false;

  const descEl = document.querySelector('#carm-projection-desc');
  if (descEl) descEl.textContent = getAngioDescription('anterior');
  updateContextNote();
  updateLayerGroupCounts();
}

function syncLayerCheckboxesFromHeart() {
  const vis = heart?.getState().visibility;
  if (!vis) return;
  document.querySelectorAll('input[data-layer]').forEach(el => {
    const id = el.dataset.layer;
    if (Object.prototype.hasOwnProperty.call(vis, id)) {
      el.checked = vis[id] !== false;
      el.indeterminate = false;
    }
  });
  if (chambersBox) {
    const anyChecked = subBoxes.some(box => box.checked);
    const allChecked = subBoxes.every(box => box.checked);
    chambersBox.checked = allChecked;
    chambersBox.indeterminate = anyChecked && !allChecked;
  }
  if (valvesCheckbox) {
    const anyChecked = valveSubBoxes.some(box => box.checked);
    const allChecked = valveSubBoxes.length > 0 && valveSubBoxes.every(box => box.checked);
    valvesCheckbox.checked = allChecked;
    valvesCheckbox.indeterminate = anyChecked && !allChecked;
  }
  updateLayerGroupCounts();
}

function isFullscreenActive() {
  return Boolean(
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    document.querySelector('main')?.classList.contains('is-fullscreen-fallback')
  );
}

async function toggleFullscreen() {
  const mainEl = document.querySelector('main');
  const target = mainEl || document.documentElement;

  if (isFullscreenActive()) {
    if (document.exitFullscreen) {
      try { await document.exitFullscreen(); } catch (_) {}
    } else if (document.webkitExitFullscreen) {
      try { await document.webkitExitFullscreen(); } catch (_) {}
    }
    mainEl?.classList.remove('is-fullscreen-fallback');
    updateFullscreenUI(false);
  } else {
    let success = false;
    if (target.requestFullscreen) {
      try {
        await target.requestFullscreen();
        success = true;
      } catch (_) {}
    } else if (target.webkitRequestFullscreen) {
      try {
        await target.webkitRequestFullscreen();
        success = true;
      } catch (_) {}
    }
    if (!success) {
      mainEl?.classList.add('is-fullscreen-fallback');
      updateFullscreenUI(true);
    }
  }
}

function updateFullscreenUI(active = isFullscreenActive()) {
  document.querySelectorAll('.btn-fullscreen-toggle').forEach(btn => {
    btn.setAttribute('aria-pressed', String(active));
    const title = active ? getTranslation('fullscreenExitBtn') : getTranslation('fullscreenBtn');
    btn.setAttribute('title', title);
    btn.setAttribute('aria-label', title);
    const expandIcon = btn.querySelector('.icon-expand');
    const compressIcon = btn.querySelector('.icon-compress');
    if (expandIcon && compressIcon) {
      expandIcon.style.display = active ? 'none' : 'block';
      compressIcon.style.display = active ? 'block' : 'none';
    }
  });
  setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
  }, 100);
}

['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange'].forEach(evt => {
  document.addEventListener(evt, () => updateFullscreenUI(isFullscreenActive()));
});

function zoomIn() {
  heart?.zoomIn();
}

function zoomOut() {
  heart?.zoomOut();
}

function setupHoldAction(button, actionFn) {
  if (!button) return;
  let timer = null;
  let interval = null;
  const start = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    actionFn();
    timer = setTimeout(() => {
      interval = setInterval(actionFn, 60);
    }, 280);
  };
  const stop = () => {
    if (timer) { clearTimeout(timer); timer = null; }
    if (interval) { clearInterval(interval); interval = null; }
  };
  button.addEventListener('pointerdown', start);
  button.addEventListener('pointerup', stop);
  button.addEventListener('pointercancel', stop);
  button.addEventListener('pointerleave', stop);
  button.addEventListener('click', (e) => {
    if (e.detail === 0) actionFn();
  });
}

document.querySelectorAll('.btn-fullscreen-toggle').forEach(btn => {
  btn.addEventListener('click', toggleFullscreen);
});
document.querySelectorAll('.btn-zoom-in').forEach(btn => {
  setupHoldAction(btn, zoomIn);
});
document.querySelectorAll('.btn-zoom-out').forEach(btn => {
  setupHoldAction(btn, zoomOut);
});
document.querySelectorAll('.btn-view-reset').forEach(btn => {
  btn.addEventListener('click', resetView);
});

function applyChromeTranslations() {
  document.documentElement.lang = getContentLanguage();
  rvotSectionPanel?.render();
  rvFigure2Panel?.render();
  rvFigure3Panel?.render();
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = getTranslation(el.dataset.i18n);
  });
  syncCycleCollapse();
  const labels = new Map(getUiModes().map(([id, , label]) => [id, label]));
  document.querySelectorAll('[data-mode]').forEach(btn => {
    const labelEl = btn.querySelector('.mode-label');
    const label = labels.get(btn.dataset.mode);
    if (labelEl && label) labelEl.textContent = label;
    // Menu lesson-step entries follow the lesson language.
    if (btn.dataset.modeStep !== undefined) {
      const st = lessons[btn.dataset.mode]?.steps[Number(btn.dataset.modeStep)];
      const title = st && btn.classList.contains('mode-leaf') ? menuLeafTitle(st, Number(btn.dataset.modeStep)) : st?.menuLabel || st?.title;
      const nameEl = btn.querySelector('.mode-substep-name');
      if (nameEl && title) nameEl.textContent = title;
    }
  });
  const opacityInput = document.querySelector('#myo-opacity');
  if (opacityInput) opacityInput.setAttribute('aria-label', getTranslation('opacityLabel'));
  document.querySelectorAll('.layer-group').forEach(group => {
    group.querySelector('.layer-group-head input')?.setAttribute('aria-label', getTranslation(group.dataset.group));
    group.querySelector('.group-toggle')?.setAttribute('title', getTranslation('groupToggle'));
  });
  updateContextNote();
  const wallKeys = { rv: 'wallRv', lv: 'wallLv', la: 'wallLa', ra: 'wallRa' };
  document.querySelectorAll('[data-wall]').forEach(input => {
    const key = wallKeys[input.dataset.wall];
    if (key) input.setAttribute('aria-label', getTranslation(key));
    const out = document.querySelector(`#wall-value-${input.dataset.wall}`);
    if (out) out.textContent = formatWallReadout(input.value);
  });
  const angles = heart?.getAngioAngles?.();
  if (angles) updateJoystickFromCamera(angles);
  const resizer = document.querySelector('#panel-resizer');
  if (resizer) {
    resizer.title = getTranslation('resizerTitle');
    resizer.setAttribute('aria-label', getTranslation('resizerAria'));
  }
  document.querySelectorAll('.btn-zoom-in').forEach(btn => {
    btn.title = getTranslation('zoomInBtn');
    btn.setAttribute('aria-label', getTranslation('zoomInBtn'));
  });
  document.querySelectorAll('.btn-zoom-out').forEach(btn => {
    btn.title = getTranslation('zoomOutBtn');
    btn.setAttribute('aria-label', getTranslation('zoomOutBtn'));
  });
  const hudWrap = document.querySelector('.viewport-hud-controls');
  if (hudWrap) hudWrap.setAttribute('aria-label', getTranslation('viewportControlsLabel'));
  updateFullscreenUI(isFullscreenActive());
}

function updateLanguageUI() {
  setSiteHeaderLanguage(document.querySelector('.site-header'), getContentLanguage());
  defectPanel.refresh();
  panelShell?.refresh();
  quickSearches.forEach(search => search.refresh());
  practice?.refresh();
  applyChromeTranslations();
  headerTabs?.refresh();
  const currentLang = getContentLanguage();
  const langBtn = document.querySelector('#lang-btn');
  if (langBtn) { langBtn.textContent = currentLang.toUpperCase(); langBtn.dataset.lang = currentLang; }

  const flowBtn = document.querySelector('#flow-toggle');
  if (flowBtn) {
    flowBtn.innerHTML = `${getTranslation('flowToggleBtn')} <kbd>F</kbd>`;
    flowBtn.title = getTranslation('flowToggleTitle');
  }
  const disclaimerEl = document.querySelector('.cycle-disclaimer');
  if (disclaimerEl) {
    disclaimerEl.textContent = getTranslation('cycleDisclaimer');
  }
  const flowLegendEl = document.querySelector('.flow-legend');
  if (flowLegendEl) {
    flowLegendEl.title = getTranslation('flowLegendTitle');
  }
  const fluoroDock = document.querySelector('#fluoro-toggle-dock');
  if (fluoroDock) {
    fluoroDock.title = getTranslation('fluoroDockTitle');
  }
  if (segmentationBtn) segmentationBtn.title = getTranslation('segmentationTitle');
  if (fibreBtn) fibreBtn.title = getTranslation('fibreBtnTitle');
  if (studioDarkBtn) {
    studioDarkBtn.title = getTranslation('studioDarkTitle');
    studioDarkBtn.setAttribute('aria-label', getTranslation('studioDarkTitle'));
  }
  if (sliceToggleBtn) sliceToggleBtn.title = getTranslation('sliceTitle');
  if (sliceBarEl) sliceBarEl.setAttribute('aria-label', getTranslation('sliceTitle'));
  if (sliceFlipBtn) {
    sliceFlipBtn.title = getTranslation('sliceFlipTitle');
    sliceFlipBtn.setAttribute('aria-label', getTranslation('sliceFlipTitle'));
  }
  if (sliceFrameBtn) {
    sliceFrameBtn.title = getTranslation('sliceFrameTitle');
    sliceFrameBtn.setAttribute('aria-label', getTranslation('sliceFrameTitle'));
  }
  if (sliceCloseBtn) {
    sliceCloseBtn.title = getTranslation('sliceCloseTitle');
    sliceCloseBtn.setAttribute('aria-label', getTranslation('sliceCloseTitle'));
  }
  if (sliceStepDownBtn) {
    sliceStepDownBtn.title = getTranslation('sliceStepDownTitle');
    sliceStepDownBtn.setAttribute('aria-label', getTranslation('sliceStepDownTitle'));
  }
  if (sliceStepUpBtn) {
    sliceStepUpBtn.title = getTranslation('sliceStepUpTitle');
    sliceStepUpBtn.setAttribute('aria-label', getTranslation('sliceStepUpTitle'));
  }
  if (sliceSliderEl) sliceSliderEl.setAttribute('aria-label', getTranslation('sliceSliderLabel'));
  if (sliceReadoutEl) sliceReadoutEl.title = getTranslation('sliceSliderLabel');

  const selectEl = document.querySelector('#structure-select');
  if (selectEl) {
    const prevVal = selectEl.value || currentSelectedId;
    selectEl.innerHTML = '';
    for (const [id, s] of Object.entries(structures)) {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = s.title;
      selectEl.append(opt);
    }
    selectEl.value = prevVal;
    filterAtrialOptions();
  }

  inspect(currentSelectedId, false, false);

  if (lessons[mode]) {
    const lessonTitleEl = document.querySelector('#lesson-title');
    if (lessonTitleEl) lessonTitleEl.textContent = lessons[mode].title;
    const lessonIntroEl = document.querySelector('#lesson-intro');
    if (lessonIntroEl) lessonIntroEl.textContent = lessons[mode].intro;
    showStep({ relabel: true });
  }

  const progressLabelEl = document.querySelector('#progress-label');
  if (progressLabelEl) {
    const val = document.querySelector('#progress')?.value || 100;
    progressLabelEl.innerHTML = `${getTranslation('leadProgressLabel')} <span id="progress-value">${Math.round(val)}%</span>`;
  }
  const progressNoteEl = document.querySelector('#progress-note');
  if (progressNoteEl) {
    progressNoteEl.textContent = getTranslation('leadProgressNote');
  }
  updateUpdaterLanguage();
  hemoMode?.setLanguage(getContentLanguage() === 'tr' ? 'tr' : 'en');
  examMode?.setLanguage(getContentLanguage() === 'tr' ? 'tr' : 'en');
  epsHandoff.render();
  kochSp?.setLanguage();
  tsGuide.setLanguage();
  tsSimulator.setLanguage();
  echoMode?.setLanguage(getContentLanguage() === 'tr' ? 'tr' : 'en');
  updateCycleUI(heart?.getCycleState());
}

document.querySelector('#lang-btn')?.addEventListener('click', () => {
  const newLang = getContentLanguage() === 'tr' ? 'en' : 'tr';
  setContentLanguage(newLang, { explicit: true });
  updateLanguageUI();
});

async function applyCountryLanguage() {
  if (['tr','en'].includes(examLanguage)) return;
  if (hasExplicitLanguageChoice()) return;
  try {
    const code = await fetchCountryCode();
    if (hasExplicitLanguageChoice()) return;
    const lang = languageForCountry(code);
    if (lang === getContentLanguage()) return;
    setContentLanguage(lang);
    updateLanguageUI();
  } catch {
    /* Keep the timezone guess when the country lookup does not answer. */
  }
}
applyCountryLanguage();

function syncCatheterUI() {
  const vis = heart?.getCatheterVisibility?.() || {
    pigtail: true, cs: true, sheath: true, wire: false, balloon: false, ias: true, sites: false
  };
  document.querySelectorAll('[data-cath]').forEach(btn => {
    const key = btn.dataset.cath;
    const on = !!vis[key];
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
  document.querySelectorAll('[data-ts-cath]').forEach(cb => {
    const key = cb.dataset.tsCath;
    cb.checked = !!vis[key];
  });
}

document.querySelector('#catheter-toggles')?.addEventListener('click', e => {
  const btn = e.target.closest('[data-cath]');
  if (!btn) return;
  const key = btn.dataset.cath;
  const currentVis = heart?.getCatheterVisibility?.() || {};
  const next = !currentVis[key];
  heart?.setCatheterVisible(key, next);
  syncCatheterUI();
});

document.querySelector('#transseptal-layers')?.addEventListener('change', e => {
  const cb = e.target.closest('[data-ts-cath]');
  if (!cb) return;
  const key = cb.dataset.tsCath;
  heart?.setCatheterVisible(key, cb.checked);
  syncCatheterUI();
});

document.querySelector('#progress').addEventListener('input', e => {
  heart?.setProgress(Number(e.target.value) / 100);
  document.querySelector('#progress-value').textContent = `${Math.round(e.target.value)}%`;
});

function nextLandmark() {
  if (lessons[mode]) {
    step = (step + 1) % lessons[mode].steps.length;
    showStep();
  }
}

document.querySelector('#next-step').addEventListener('click', nextLandmark);

document.querySelector('#steps').addEventListener('click', e => {
  const b = e.target.closest('[data-step]');
  if (b) {
    step = Number(b.dataset.step);
    showStep();
  }
});

// Dialogs
const dialog = document.querySelector('#references');
for (const source of new Set(Object.values(structures).map(s => s.source))) {
  const p = document.createElement('p');
  p.textContent = source;
  document.querySelector('#reference-list').append(p);
}
document.querySelector('#sources').addEventListener('click', () => {
  // The selected structure's own source opens the dialog, above the full list.
  panelShell?.renderSources(document.querySelector('#reference-selected'));
  dialog.showModal();
});
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());

const shortcutsModal = document.querySelector('#shortcuts-modal');
document.querySelector('#shortcuts-btn').addEventListener('click', () => shortcutsModal.showModal());
document.querySelector('#close-shortcuts').addEventListener('click', () => shortcutsModal.close());

// Keyboard shortcuts (1-9, A, P, R, L, S, C, 0, Space, ?, N)
window.addEventListener('keydown', e => {
  if (dialog.open || shortcutsModal.open) return;
  // A focused widget that handled the key itself (e.g. the Koch mapping tip) keeps it.
  if (e.defaultPrevented) return;
  if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
    e.preventDefault();
    focusQuickSearch();
    return;
  }
  // Keep text inputs and native dialog controls independent of scene shortcuts.
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

  const key = e.key;
  // The simulator page covers the lesson these shortcuts act on: only the beat and the help stay.
  if (tsSimulator.isOpen() && (key !== '?' && key !== ' ' || key === ' ' && e.target.closest?.('button, a'))) return;

  if (key >= '1' && key <= '9') {
    const modeIndex = parseInt(key, 10) - 1;
    if (modes[modeIndex]) {
      setMode(modes[modeIndex][0]);
    }
  } else if (key === 'a' || key === 'A') {
    setCameraPreset('anterior');
  } else if (key === 'p' || key === 'P') {
    setCameraPreset('posterior');
  } else if (key === 'r' || key === 'R') {
    setCameraPreset('rao');
  } else if (key === 'l' || key === 'L') {
    setCameraPreset('lao');
  } else if (key === 's' || key === 'S') {
    setCameraPreset('spider');
  } else if (key === 'm' || key === 'M') {
    toggleMyocardium();
  } else if (key === 'w' || key === 'W') {
    setWiggersOpen(document.querySelector('#wiggers-strip')?.hidden);
  } else if (key === 'c' || key === 'C') {
    toggleCarmPanel();
  } else if (key === 'x' || key === 'X') {
    toggleFluoroscopy();
  } else if (key === 'g' || key === 'G') {
    setSegmentationActive(!segmentationActive);
  } else if (key === 'h' || key === 'H') {
    setFibresActive(!fibresActive);
  } else if (key === 'k' || key === 'K') {
    if (mode !== 'defects' && mode !== 'micro') setSliceActive(!sliceActive, { frame: !sliceActive });
  } else if (sliceActive && key === 'ArrowUp') {
    e.preventDefault();
    stepSlicePosition(2);
  } else if (sliceActive && key === 'ArrowDown') {
    e.preventDefault();
    stepSlicePosition(-2);
  } else if (key === 'o' || key === 'O') {
    setCameraPreset('root');
  } else if (key === '0') {
    resetView();
  } else if (key === ' ') {
    e.preventDefault();
    toggleBeat();
  } else if (key === 'f' || key === 'F') {
    toggleFlow();
  } else if (key === '?' || key === '/') {
    if (shortcutsModal.open) shortcutsModal.close();
    else shortcutsModal.showModal();
  } else if (key === '+' || key === '=') {
    zoomIn();
  } else if (key === '-' || key === '_') {
    zoomOut();
  } else if (key === 'Escape') {
    if (document.querySelector('main')?.classList.contains('is-fullscreen-fallback')) {
      toggleFullscreen();
    } else if (sliceActive) {
      setSliceActive(false);
    }
  } else if (key === 'n' || key === 'N' || key === 'ArrowRight') {
    if (lessons[mode]) nextLandmark();
  }
});

// Respect prefers-reduced-motion
const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
if (motionQuery.matches) {
  heart?.setReducedMotion(true);
}
motionQuery.addEventListener('change', e => {
  heart?.setReducedMotion(e.matches);
});

function initPanelResizer() {
  const resizer = document.querySelector('#panel-resizer');
  const workspace = document.querySelector('.workspace');
  const article = document.querySelector('article');
  if (!resizer || !workspace || !article) return;

  const STORAGE_KEY = 'cardia_article_w';
  const MIN_WIDTH = 260;
  const DEFAULT_WIDTH = window.innerWidth >= 1500 ? 350 : 320;
  // Panel-first modes (the EP signal strip, the hemodynamics panel) default to
  // two thirds of the workspace (style.css) and keep their own dragged width.
  const WIDE_MODES = { ablation: 'ep', cath: 'cath' };
  const wideSuffix = () => WIDE_MODES[document.documentElement.dataset.appMode] || null;
  const signalMode = () => wideSuffix() !== null;
  const widthVar = () => (signalMode() ? `--article-w-${wideSuffix()}` : '--article-w');
  const storageKey = () => (signalMode() ? `${STORAGE_KEY}_${wideSuffix()}` : STORAGE_KEY);
  const maxWidth = () => {
    const maxAllowed = Math.max(MIN_WIDTH, workspace.clientWidth - 320 - 8);
    return signalMode() ? maxAllowed : Math.min(800, maxAllowed);
  };

  const storedWidths = [[STORAGE_KEY, '--article-w'], ...Object.values(WIDE_MODES).map(s => [`${STORAGE_KEY}_${s}`, `--article-w-${s}`])];
  for (const [key, name] of storedWidths) {
    try {
      const parsed = parseInt(localStorage.getItem(key) || '', 10);
      if (!Number.isNaN(parsed) && parsed >= MIN_WIDTH) workspace.style.setProperty(name, `${parsed}px`);
    } catch (_) {}
  }

  let isDragging = false;
  let startX = 0;
  let startWidth = 0;
  let rafId = null;

  function updateWidth(targetWidth) {
    workspace.style.setProperty(widthVar(), `${targetWidth}px`);
  }

  function onPointerDown(e) {
    if (e.button !== 0) return;
    isDragging = true;
    startX = e.clientX;
    startWidth = article.getBoundingClientRect().width;
    resizer.classList.add('is-dragging');
    workspace.classList.add('is-resizing');
    resizer.setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  function onPointerMove(e) {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const targetWidth = Math.round(Math.min(maxWidth(), Math.max(MIN_WIDTH, startWidth - dx)));

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      updateWidth(targetWidth);
      rafId = null;
    });
  }

  function onPointerUp(e) {
    if (!isDragging) return;
    isDragging = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    resizer.classList.remove('is-dragging');
    workspace.classList.remove('is-resizing');
    try {
      resizer.releasePointerCapture(e.pointerId);
    } catch (_) {}

    const currentWidth = Math.round(article.getBoundingClientRect().width);
    if (currentWidth >= MIN_WIDTH) {
      try {
        localStorage.setItem(storageKey(), String(currentWidth));
      } catch (_) {}
    }
  }

  function onDoubleClick() {
    // Back to the default: 320/350 px, or two thirds in a panel-first mode.
    if (signalMode()) workspace.style.removeProperty(widthVar());
    else workspace.style.setProperty('--article-w', `${DEFAULT_WIDTH}px`);
    try {
      localStorage.removeItem(storageKey());
    } catch (_) {}
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const currentWidth = article.getBoundingClientRect().width;
      const step = e.shiftKey ? 40 : 15;
      const delta = e.key === 'ArrowLeft' ? step : -step;
      const targetWidth = Math.round(Math.min(maxWidth(), Math.max(MIN_WIDTH, currentWidth + delta)));
      updateWidth(targetWidth);
      try {
        localStorage.setItem(storageKey(), String(targetWidth));
      } catch (_) {}
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onDoubleClick();
    }
  }

  resizer.addEventListener('pointerdown', onPointerDown);
  resizer.addEventListener('pointermove', onPointerMove);
  resizer.addEventListener('pointerup', onPointerUp);
  resizer.addEventListener('pointercancel', onPointerUp);
  resizer.addEventListener('dblclick', onDoubleClick);
  resizer.addEventListener('keydown', onKeyDown);
}

applyChromeTranslations();
initUpdater();
initPanelResizer();
