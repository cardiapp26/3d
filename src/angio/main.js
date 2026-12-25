// Coronary Angiography Module Entry Point (angio/index.html)
import { createAngioStudio } from './angio-studio.js';
import { mountSiteHeader } from '../site-header.js';
import { createPersonalNotes } from '../personal-notes.js';
import './angio-studio.css';
import { initialLanguage, rememberLanguage } from '../entry-language.js';
import { linkToLastRoute } from '../entry-route.js';

const params = new URLSearchParams(location.search);
let lang = ['tr', 'en'].includes(params.get('lang')) ? params.get('lang') : initialLanguage();
// Notes drawer (right edge), created once the header exists.
let notes = null;

const TEXTS = {
  tr: {
    title: 'Cardia · Koroner Anjiyografi',
    disclaimer: 'Cardia’nın mevcut 3B kalp atlası ve floroskopi görünümü kullanılır. Floroskopi, atlas yüzeylerinin geometrik projeksiyonudur; hasta röntgeni değildir. Şematik koroner sinede göğüs kafesi, kateter, kontrast dolumu ve gürültü prosedürel bir öğretim projeksiyonudur; hasta grafisi ya da fiziksel X ışını zayıflama simülasyonu değildir. C-arm cihazı ve koroner lezyon alıştırması şematiktir. Vaka modundaki gizli lezyonlar ve puanlar tasarlanmış öğretim değerleridir, hasta verisi değildir. Eğitim ve simülasyon amaçlıdır.'
  },
  en: {
    title: 'Cardia · Coronary Angiography',
    disclaimer: 'Uses the existing Cardia 3D heart atlas and fluoroscopy view. Fluoroscopy is a geometric projection of atlas surfaces, not a patient radiograph. In the schematic coronary cine, the thorax, catheter, contrast filling and noise are a procedural teaching projection, not a patient radiograph and not a physical X-ray attenuation simulation. The C-arm device and coronary lesion exercise are schematic. Hidden lesions and scores in case mode are designed teaching values, not patient data. For education and simulation.'
  }
};

const text = (selector, val) => {
  const el = document.querySelector(selector);
  if (el) el.textContent = val;
};

const workspace = document.querySelector('[data-angio-workspace]');
let studio = null;

// The header (with the module's left rail) first: the 3D atlas then sizes itself once, in its final box.
mountSiteHeader(document.querySelector('.site-header'), lang);

if (workspace) {
  studio = createAngioStudio({
    mount: workspace,
    getLang: () => lang
  });
}

function renderShell() {
  const t = TEXTS[lang];
  document.documentElement.lang = lang;
  document.title = t.title;

  mountSiteHeader(document.querySelector('.site-header'), lang);
  notes?.refresh();
  linkToLastRoute(document);
  text('[data-angio-disclaimer]', t.disclaimer);

  document.querySelectorAll('[data-angio-lang]').forEach(btn => {
    const isAct = btn.dataset.angioLang === lang;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-pressed', String(isAct));
  });
}

document.querySelectorAll('[data-angio-lang]').forEach(btn => {
  btn.addEventListener('click', () => {
    const next = btn.dataset.angioLang;
    if (next === lang) return;
    lang = next;
    rememberLanguage(lang);

    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);

    renderShell();
    studio?.render();
  });
});

renderShell();
notes = createPersonalNotes({ getLang: () => lang });

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('../sw.js', { scope: '../', updateViaCache: 'none' })
    .catch(err => console.warn('Angio offline cache unavailable', err));
}

window.angioStudio = studio;
