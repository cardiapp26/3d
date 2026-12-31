import {createCardioversion} from './cardioversion.js';
import {createDefibrillation} from './defibrillation.js';
import { createTorsades, createFibrillation } from './torsades.js';
import { createAfterpotentials } from './afterpotentials.js';
import { createIonBalance } from './ion-balance.js';
import { createSinusView } from './sinus-view.js';
import { SIDE_RAIL_QUERY } from "../side-rail.js";
import { createChestComparison, createSerialQrs, createWenckebach } from './ecg-comparison.js';
import { createPacView, createStrainView } from './wave-lessons.js';
import { miTopics } from "./mi-vector.js";
import { valveExamTopics } from './valve-exam.js';
import { pulseTopics } from './pulse-station.js';
// Cardiovascular Pathophysiology Studio: coordinator & navigation
import { initialLanguage, rememberLanguage } from '../entry-language.js';
import { mountSiteHeader } from '../site-header.js';
import { makeCollapsibleList } from '../collapsible-list.js';
import '../collapsible-list.css';
import { PATHOPHYS_STATIONS, PATHOPHYS_GROUPS } from './pathophysiology-data.js';

import { createPVLoopLab } from './pv-loop-lab.js';
import { createPvLessonsLab } from './pv-lessons-lab.js';
import { createLoadsLab } from './loads-lab.js';
import { createPhysiologyLab } from './physiology-lab.js';
import { createWiggersLab } from './wiggers-lab.js';
import { createStarlingLaplaceLab } from './starling-laplace-lab.js';
import { createAtherogenesisLab } from './atherogenesis-lab.js';
import { createIschemicCascadeLab } from './ischemic-cascade-lab.js';
import { createHeartFailureLab } from './heart-failure-lab.js';
import { createPericardialLab } from './pericardial-lab.js';
import { createElectrophysLab } from './electrophys-lab.js';
import { createAvConcealmentLab } from './av-concealment-lab.js';
import { createAtrialRhythmsLab } from './atrial-rhythms-lab.js';
import { createAvReentryLab } from './av-reentry-lab.js';
import { createPvcSitesLab } from './pvc-sites-lab.js';
import { createForresterLab } from './forrester-lab.js';
import { createValvularLab } from './valvular-lab.js';
import { createRegurgitationLab } from './regurgitation-lab.js';
import { createAcuteValveHemoLab } from './acute-valve-hemo-lab.js';
import { createPressureLab } from './pressure-lab.js';
import './pressure-lab.css';
import { createHypertensionLab } from './hypertension-lab.js';
import { createSaltRaasLab } from './salt-raas-lab.js';
import { createPahRvLab } from './pah-rv-lab.js';
import { createMyocardialCkmLab } from './myocardial-ckm-lab.js';
import { createAchdShuntsLab } from './achd-shunts-lab.js';
import { createVesselWallLab } from './vessel-wall-lab.js';

import './pathophysiology.css';
import './salt-raas.css';
import './vessel-wall.css';
import { createVisualInteraction } from './visual-interaction.js';
import './compact-stations.css';

const params = new URLSearchParams(window.location.search);
let lang = ['tr', 'en'].includes(params.get('lang')) ? params.get('lang') : initialLanguage();

let currentStationId = getStationFromHash();
let activeLabInstance = null;
let visualInteraction = null;

const LAB_FACTORIES = {
  'pv-loop': createPvStation,
  'loads': createLoadsLab,
  'starling-laplace': createStarlingLaplaceLab,
  'physiology': createPhysiologyLab,
  'wiggers': createWiggersLab,
  'atherogenesis': createAtherogenesisLab,
  'ischemic-cascade': createIschemicCascadeLab,
  'heart-failure': createHeartFailureLab,
  'pericardial': createPericardialLab,
  'myocardial-ckm': createMyocardialCkmLab,
  'forrester': createForresterLab,
  'electrophys': createElectrophysLab,
  'flutter-af': createAvConcealmentLab,
  'atrial-rhythms': createAtrialRhythmsLab,
  'av-reentry': createAvReentryLab,
  'pvc-sites': createPvcSitesLab,
  'blood-pressure': createPressureLab,

  'pah-rv': createPahRvLab,
  'achd-shunts': createAchdShuntsLab
};

/** P-V station: the interactive elastance lab, the loop of the catheter scenarios, then the whiteboard lessons. */
const PV_TABS = [
  { id: 'explore', label: { tr: 'Serbest keşif', en: 'Free exploration' } },
  { id: 'anatomy', lesson: true, label: { tr: '1. Döngünün anatomisi', en: '1. Anatomy of the loop' } },
  { id: 'afterload', lesson: true, label: { tr: '2. Artmış ard yük', en: '2. Increased afterload' } },
  { id: 'lusitropy', lesson: true, label: { tr: '3. Azalmış lusitropi', en: '3. Decreased lusitropy' } }
];

/**
 * P-V loop station: one card, one row of tabs. Free exploration (presets, sliders, readouts and
 * the catheter scenarios' loops as an overlay) and the three step-by-step lessons.
 */
function createPvStation(opts) {
  let lang = opts.lang === 'en' ? 'en' : 'tr';
  const tabBar = document.createElement('div');
  tabBar.className = 'preset-pill-group pv-station-tabs';
  tabBar.setAttribute('role', 'tablist');
  const hosts = { explore: document.createElement('div'), lessons: document.createElement('div') };
  hosts.lessons.className = 'pv-station-lessons';
  opts.topicList.append(tabBar);
  opts.container.append(hosts.explore, hosts.lessons);
  const lab = createPVLoopLab({ ...opts, container: hosts.explore, mount: hosts.explore });
  const lessons = createPvLessonsLab({ container: hosts.lessons, lang });
  const buttons = PV_TABS.map(tab => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'preset-pill';
    b.setAttribute('role', 'tab');
    b.dataset.pvTab = tab.id;
    b.addEventListener('click', () => show(tab.id));
    return b;
  });
  tabBar.append(...buttons);
  let current = 'explore';
  function show(id) {
    current = id;
    const tab = PV_TABS.find(t => t.id === id);
    hosts.explore.hidden = id !== 'explore';
    hosts.lessons.hidden = !tab.lesson;
    if (tab.lesson) hosts.lessons.querySelector(`.pvl-tab[data-lesson="${id}"]`)?.click();
    buttons.forEach(b => {
      const on = b.dataset.pvTab === id;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
  }
  function label() { buttons.forEach((b, i) => { b.textContent = PV_TABS[i].label[lang]; }); }
  label();
  show(current);
  return {
    updateLanguage(next) { lang = next === 'en' ? 'en' : 'tr'; label(); lab.updateLanguage?.(next); lessons.updateLanguage(next); },
    destroy() { lab.destroy?.(); lessons.destroy(); }
  };
}

// Independent labs mount on demand. Views sharing controls keep their lab
// mounted so a switch preserves the same patient and parameter settings.
const topics = {
  'electrophys': [['ep','Elektrofizyoloji','Electrophysiology',createElectrophysLab],['ions','İyon dengesi ve aktif transport','Ion balance and active transport',createIonBalance],['ead-dad','EAD ve DAD · Torsades','EAD vs DAD · Torsades',createAfterpotentials],['tdp','Torsades · 3B','Torsades · 3D',createTorsades],['vf','Torsades → VF · 3B','Torsades → VF · 3D',createFibrillation],['defib','Defibrilasyon · 3B','Defibrillation · 3D',createDefibrillation],['sync','Senkronize kardiyoversiyon · 3B','Synchronized cardioversion · 3D',createCardioversion],['sinus','Normal sinüs ritmi','Normal sinus rhythm',createSinusView],['wenckebach','Wenckebach · AV blok','Wenckebach · AV block',createWenckebach]],
  'mi-ecg': [...miTopics,
    ['chest','Posterior MI ve swirl','Posterior MI and swirl',createChestComparison],
    ['serial','N dalgası · Seri EKG','N wave · Serial ECG',createSerialQrs],
    ['strain','LVH · Strain paterni','LVH · Strain pattern',createStrainView]],
  'atrial-rhythms': [['rhythms','Atriyal ritimler','Atrial rhythms',createAtrialRhythmsLab],['pac','PAC · Odak ve P dalgası','PAC · Origin and P wave',createPacView]],
  'valvular-heart-disease': valveExamTopics,
  pulse: pulseTopics,
  valvular: [
    ['gradients', 'Gradyanlar ve oskültasyon', 'Gradients and auscultation', createValvularLab],
    ['regurgitation', 'Akut ve kronik MR/AR', 'Acute and chronic MR/AR', createRegurgitationLab],
    ['emergencies', 'Akut kapak acilleri', 'Acute valve emergencies', createAcuteValveHemoLab]
  ],
  'hypertension-vascular': [
    ['salt', 'Tuz dengesi ve RAAS', 'Salt balance and RAAS', createSaltRaasLab],
    ['pwv', 'Arteriyel sertlik ve PWV', 'Arterial stiffness and PWV', createHypertensionLab],
    ['wall', 'Damar duvarı gerilimi', 'Vessel wall stress', createVesselWallLab]
  ],
  'blood-pressure': [
    ['organs', 'Barorefleks, RAAS ve ilaçlar', 'Baroreflex, RAAS and drugs'],
    ['cuff', 'Korotkoff ve ölçüm', 'Korotkoff and measurement'],
    ['pulse', 'Geniş nabız basıncı', 'Wide pulse pressure'],
    ['narrow', 'Dar nabız basıncı', 'Narrow pulse pressure'],
    ['paradox', 'Pulsus paradoksus', 'Pulsus paradoxus'],
    ['regulation', 'Basınç regülasyonu', 'Pressure regulation']
  ],
  loads: [
    ['load', 'Ön yük ve ard yük', 'Preload and afterload'],
    ['systolic', 'Sol ventrikül performansı', 'LV performance']
  ],
  'starling-laplace': [
    ['starling', 'Frank-Starling yasası', 'Frank-Starling law'],
    ['laplace', 'Laplace ve duvar gerilimi', 'Laplace and wall stress']
  ],
  'heart-failure': [
    ['congestion', 'P-V döngüsü ve konjesyon', 'P-V loop and congestion'],
    ['remodeling', 'Mekanik ve yeniden şekillenme', 'Mechanics and remodeling'],
    ['gallops', 'S3 ve S4 oskültasyonu', 'S3 and S4 auscultation']
  ]
};

const topicNav = document.querySelector('.station-topics');
const topicList = topicNav.querySelector('[data-topic-list]');
const content = document.querySelector('[data-pathophys-content]');

function labelTopics() {
  const heading = lang === 'tr' ? 'Alt başlıklar' : 'Topics';
  topicNav.querySelector('h2').textContent = heading;
  topicNav.setAttribute('aria-label', heading);
  const items = topics[currentStationId];
  if (items) Array.from(topicList.children).forEach((btn,i) => {
    btn.textContent = items[i][lang === 'tr' ? 1 : 2];
  });
  const active = topicList.querySelector('[aria-pressed=true], [aria-selected=true]');
  if (active && topicNav.scrollWidth > topicNav.clientWidth) {
    const tab = active.getBoundingClientRect();
    const nav = topicNav.getBoundingClientRect();
    topicNav.scrollLeft += tab.left - nav.left + (tab.width - nav.width) / 2;
  }
}

function mountLab(factory) {
  visualInteraction?.destroy();
  activeLabInstance?.destroy?.();
  content.replaceChildren();
  activeLabInstance = factory({ container:content, lang, topicList });
  visualInteraction = createVisualInteraction({ container:content, lang });
}

function chooseTopic(item) {
  const [id,,,factory] = item;
  content.dataset.topic = id;
  for (const button of topicList.children) {
    button.setAttribute('aria-pressed', String(button.dataset.topic === id));
  }
  if (factory) mountLab(factory);
}

topicList.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const item = topics[currentStationId]?.find(([id]) => id === button.dataset.topic);
  if (item && content.dataset.topic !== item[0]) {
    chooseTopic(item);
    if(['valvular-heart-disease','mi-ecg','atrial-rhythms','electrophys'].includes(currentStationId)){
      const url=new URL(location.href);
      url.searchParams.set(currentStationId==='valvular-heart-disease'?'valve':currentStationId,item[0]);
      history.replaceState({},'',url);
    }
  }
  const header = document.querySelector('.pathophys-header');
  if (header.getBoundingClientRect().top < 0) header.scrollIntoView({ block:'start' });
});

function getStationFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, '').trim();
  const found = PATHOPHYS_STATIONS.find(s => s.id === hash);
  return found ? found.id : PATHOPHYS_STATIONS[0].id;
}

function updateStaticText() {
  document.documentElement.lang = lang;
  const isTr = lang === 'tr';

  // The station list starts at once; the page title stays for screen readers only.
  const title = document.querySelector('[data-pathophys-title]');
  if (title) {
    title.textContent = isTr ? 'Patofizyoloji' : 'Pathophysiology';
  }

  const note = document.querySelector('[data-pathophys-note]');
  if (note) {
    note.textContent = isTr
      ? 'Grafik ve parametreleri canlı değiştirerek klinik sonuçları eşzamanlı gözlemleyebilirsiniz.'
      : 'Interact with graphs and sliders in real time to observe downstream hemodynamic sequelae.';
  }

  const disclaimer = document.querySelector('[data-pathophys-disclaimer]');
  if (disclaimer) {
    disclaimer.textContent = isTr
      ? 'Cardia Patofizyoloji Stüdyosu · Kardiyoloji eğitimi ve simülasyon amaçlıdır. Klinik tanı ve tedavi protokollerinin yerine geçmez.'
      : 'Cardia Pathophysiology Studio · Designed for cardiology medical education and simulation. Not intended as a clinical decision system.';
  }

  // Station info
  const station = PATHOPHYS_STATIONS.find(s => s.id === currentStationId) || PATHOPHYS_STATIONS[0];
  const stationNum = document.querySelector('[data-pathophys-station-num]');
  if (stationNum) {
    stationNum.textContent = `${isTr ? 'İSTASYON' : 'STATION'} ${station.num}`;
  }

  const stationTitle = document.querySelector('[data-pathophys-station-title]');
  if (stationTitle) {
    stationTitle.textContent = station.title[lang];
  }

  const stationIntro = document.querySelector('[data-pathophys-station-intro]');
  if (stationIntro) {
    stationIntro.textContent = station.intro[lang];
    const overview = stationIntro.closest('details');
    overview.querySelector('summary').textContent = isTr ? 'Genel bakış' : 'Overview';
    overview.hidden = !stationIntro.textContent.trim();
  }

  // Language buttons
  document.querySelectorAll('[data-pathophys-lang]').forEach(btn => {
    const active = btn.dataset.pathophysLang === lang;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

// The station list folds away like the section menus; folded, it names the open station.
let navFold = null;

function renderNav() {
  const host = document.querySelector('[data-pathophys-nav]');
  if (!host) return;
  navFold ??= makeCollapsibleList(document, host, {
    key: 'pathophysiology-stations', label: { tr: 'İstasyonlar', en: 'Stations' }, getLang: () => lang,
    current: () => host.querySelector('.pathophys-nav-item.active .nav-item-text')?.textContent || ''
  });
  const nav = navFold.body;

  nav.innerHTML = PATHOPHYS_GROUPS.map(group => `
    <p class="pathophys-nav-group">${group.label[lang]}</p>
    ${PATHOPHYS_STATIONS.filter(st => st.group === group.id).map(st => `
    <button type="button" class="pathophys-nav-item ${st.id === currentStationId ? 'active' : ''}" data-station="${st.id}">
      <span class="nav-item-num">${st.num}</span>
      <span class="nav-item-text">${st.shortTitle[lang]}</span>
    </button>`).join('')}
  `).join('');

  nav.querySelectorAll('[data-station]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.station;
      if (targetId !== currentStationId) {
        currentStationId = targetId;
        window.location.hash = `#${targetId}`;
        switchStation(targetId);
      }
    });
  });
  navFold.render();
  revealActiveStation();
}

function revealActiveStation() {
  const nav = navFold.body;
  const active = nav.querySelector('.pathophys-nav-item.active');
  if (!active?.offsetWidth) return;
  const rect = active.getBoundingClientRect();
  if (nav.scrollWidth > nav.clientWidth) {
    const bounds = nav.getBoundingClientRect();
    if (rect.left < bounds.left || rect.right > bounds.right) {
      nav.scrollLeft += rect.left - bounds.left + (rect.width - bounds.width) / 2;
    }
  } else {
    const sidebar = nav.closest('.pathophys-sidebar');
    const bounds = sidebar.getBoundingClientRect();
    if (rect.top < bounds.top || rect.bottom > bounds.bottom) {
      sidebar.scrollTop += rect.top - bounds.top + (rect.height - bounds.height) / 2;
    }
  }
}

function switchStation(stationId) {
  currentStationId = stationId;
  topicList.replaceChildren();
  delete content.dataset.topic;
  const items = topics[stationId];
  topicNav.hidden = !items && !['pv-loop','ischemic-cascade'].includes(stationId);
  if (items) {
    for (const [id] of items) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.topic = id;
      topicList.append(button);
    }
    const requestedTopic = new URLSearchParams(location.search).get(stationId==='valvular-heart-disease'?'valve':stationId);
    chooseTopic(items.find(([id])=>id===requestedTopic) || items[0]);
  }
  if (!items?.[0][3]) mountLab(LAB_FACTORIES[stationId] || createPvStation);
  labelTopics();
  updateStaticText();
  renderNav();
}

function initLanguage() {
  document.querySelectorAll('[data-pathophys-lang]').forEach(btn => {
    btn.addEventListener('click', () => {
      const newLang = btn.dataset.pathophysLang;
      if (newLang === lang) return;

      lang = newLang;
      rememberLanguage(lang);

      // Update URL
      const url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      window.history.replaceState({}, '', url.toString());

      // Update Header
      const header = document.querySelector('.site-header');
      if (header) {
        mountSiteHeader(header, lang);
      }

      updateStaticText();
      labelTopics();
      renderNav();

      if (activeLabInstance) {
        if (typeof activeLabInstance.updateLanguage === 'function') {
          activeLabInstance.updateLanguage(lang);
        }
        if (typeof activeLabInstance.setLanguage === 'function') {
          activeLabInstance.setLanguage(lang);
        }
      }
      visualInteraction?.updateLanguage(lang);
    });
  });
}

function init() {
  const header = document.querySelector('.site-header');
  if (header) {
    mountSiteHeader(header, lang);
  }

  const wide = matchMedia(SIDE_RAIL_QUERY);
  const sidebar = document.querySelector('.pathophys-sidebar');
  function placeStations() {
    const rail = document.querySelector('.side-rail-body');
    if (wide.matches && rail) rail.append(sidebar);
    else document.querySelector('.pathophys-workspace').prepend(sidebar);
  }
  wide.addEventListener('change', () => {
    placeStations();
    revealActiveStation();
  });
  placeStations();
  initLanguage();
  switchStation(currentStationId);
  window.addEventListener('resize', revealActiveStation);

  window.addEventListener('hashchange', () => {
    const newStation = getStationFromHash();
    if (newStation !== currentStationId) {
      switchStation(newStation);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
