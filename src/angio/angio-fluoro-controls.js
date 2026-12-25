// Fluoroscopy controls for the schematic coronary canvas: catheter access route, "hold
// contrast" and the injection clock. Bilingual (TR / EN) through getLang.

import { CATHETER_ROUTES } from './fluoro-catheter.js';
import { RISE_S, BOLUS_S, WASHOUT_TAU_S } from './fluoro-contrast.js';

const ROUTE_LABELS = Object.freeze({
  tr: { femoral: 'Femoral', radial: 'Radyal (sağ)', title: 'Kateter erişim yolu' },
  en: { femoral: 'Femoral', radial: 'Radial (right)', title: 'Catheter access route' }
});
const HOLD_LABELS = Object.freeze({
  tr: { label: 'Kontrastı tut', title: 'Açık: damarlar enjeksiyonlar arasında dolu kalır. Kapalı: yalnız enjeksiyonda dolar ve yıkanır.' },
  en: { label: 'Hold contrast', title: 'On: vessels stay filled between injections. Off: they fill only during an injection and wash out.' }
});
/** Contrast level the 3D atlas fluoroscopy shows between injections with hold off. */
const ATLAS_IDLE_CONTRAST = 0.2;

/**
 * @param {{ getLang: () => string, onChange: () => void }} options
 * @returns {object} element, render, state getters, injection clock and dispose
 */
export function createFluoroControls({ getLang, onChange }) {
  let route = 'femoral';
  let hold = true;
  let injection = null; // { start: ms, duration: s }
  const element = document.createElement('div');
  element.className = 'angio-fluoro-controls';
  element.dataset.fluoroControls = '';

  function render() {
    const lang = getLang() === 'tr' ? 'tr' : 'en';
    const r = ROUTE_LABELS[lang];
    const h = HOLD_LABELS[lang];
    element.innerHTML = `
      <div class="angio-seg" role="group" aria-label="${r.title}" title="${r.title}">
        ${CATHETER_ROUTES.map(id => `<button type="button" data-catheter-route="${id}" aria-pressed="${id === route}" class="${id === route ? 'active' : ''}">${r[id]}</button>`).join('')}
      </div>
      <label class="angio-toggle-chip" title="${h.title}">
        <input type="checkbox" data-hold-contrast ${hold ? 'checked' : ''} />
        <span>${h.label}</span>
      </label>`;
  }

  function onClick(e) {
    const btn = e.target.closest('[data-catheter-route]');
    if (!btn || btn.dataset.catheterRoute === route) return;
    route = btn.dataset.catheterRoute;
    render();
    onChange();
  }
  function onInput(e) {
    if (!e.target.matches('[data-hold-contrast]')) return;
    hold = e.target.checked;
    onChange();
  }
  element.addEventListener('click', onClick);
  element.addEventListener('change', onInput);

  /** Seconds since the running injection began, or null when none runs. */
  function injectionTime(now) {
    if (!injection) return null;
    const t = (now - injection.start) / 1000;
    if (t > injection.duration) { injection = null; return null; }
    return t;
  }

  /** Contrast level for the 3D atlas fluoroscopy (one value for the whole tree). */
  function atlasContrast(now) {
    const t = injectionTime(now);
    if (t === null) return hold ? 1 : ATLAS_IDLE_CONTRAST;
    const rise = Math.min(1, t / RISE_S);
    const wash = t > BOLUS_S ? Math.exp(-(t - BOLUS_S) / WASHOUT_TAU_S) : 1;
    return Math.max(hold && t > BOLUS_S ? 1 : ATLAS_IDLE_CONTRAST, rise * wash);
  }

  return {
    element,
    render,
    getRoute: () => route,
    getHold: () => hold,
    /** Starts one injection lasting durationS seconds (fill, then washout). */
    startInjection(now, durationS) { injection = { start: now, duration: durationS }; },
    injectionTime,
    isInjecting: now => injectionTime(now) !== null,
    atlasContrast,
    dispose() {
      element.removeEventListener('click', onClick);
      element.removeEventListener('change', onInput);
      element.remove();
    }
  };
}
