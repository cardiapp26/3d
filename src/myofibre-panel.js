/**
 * Panel of the muscle fibre view: layer choice, view from inside the LV, slow
 * motion, and the rotation of apex and base over one beat with a live cursor.
 * Texts carry data-i18n keys, so the language switch retranslates them.
 */
import { getTranslation } from './content.js';
import { FIBRE_COLORS } from './myofibres.js';
import { CHAMBER_LAW, BASAL_TWIST_SHARE } from './chamber-field.js';
import { twistChannel } from './cycle-channels.js';
import { CYCLE_SYNC } from './cardiac-cycle.js';

const APEX_DEG = CHAMBER_LAW.lv.torsion * 180 / Math.PI, BASE_DEG = APEX_DEG * BASAL_TWIST_SHARE;
const W = 200, H = 74, TOP_DEG = 13, LOW_DEG = -7;
const xOf = phase => phase * W, yOf = deg => (TOP_DEG - deg) / (TOP_DEG - LOW_DEG) * H;
const curve = peak => Array.from({ length: 101 }, (_, i) => `${xOf(i / 100).toFixed(1)},${yOf(twistChannel(Math.min(i / 100, 0.9999)) * peak).toFixed(1)}`).join(' ');
const text = (key, tag = 'span', extra = '') => `<${tag} data-i18n="${key}"${extra}>${getTranslation(key)}</${tag}>`;
const LAYERS = [['all', 'fibreAll'], ['endo', 'fibreEndo'], ['mid', 'fibreMid'], ['epi', 'fibreEpi']];

/** Apical and basal rotation in degrees at a phase (seen from the apex, + = counterclockwise). */
export const rotationAt = phase => { const twist = twistChannel(phase); return { apex: APEX_DEG * twist, base: BASE_DEG * twist, net: (APEX_DEG - BASE_DEG) * twist }; };

/**
 * @param {HTMLElement} container the viewport element
 * @param {{ onLayer(id: string): void, onInside(on: boolean): void, onSlow(on: boolean): void, onClose(): void }} actions
 */
export function createMyofibrePanel(container, actions) {
  const root = document.createElement('section');
  root.className = 'fibre-panel';
  root.hidden = true;
  root.innerHTML = `
    <header>${text('fibreTitle', 'strong')}<button type="button" class="fibre-close" aria-label="${getTranslation('fibreClose')}">×</button></header>
    <div class="fibre-layers" role="group">${LAYERS.map(([id, key]) => `<button type="button" data-fibre-layer="${id}" aria-pressed="${id === 'all'}">${id === 'all' ? '' : `<i style="background:${FIBRE_COLORS[id]}"></i>`}${text(key)}</button>`).join('')}</div>
    <p class="fibre-hint"></p>
    <svg class="fibre-curve" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <rect x="${xOf(CYCLE_SYNC.ejectionStart)}" width="${xOf(CYCLE_SYNC.ivrStart - CYCLE_SYNC.ejectionStart)}" height="${H}" class="fibre-ejection"/>
      <line x1="0" x2="${W}" y1="${yOf(0)}" y2="${yOf(0)}" class="fibre-zero"/>
      <polyline points="${curve(APEX_DEG)}" class="fibre-apex"/><polyline points="${curve(BASE_DEG)}" class="fibre-base"/>
      <line y1="0" y2="${H}" class="fibre-cursor"/>
    </svg>
    <dl><div class="is-apex"><dt>${text('fibreApex')}</dt><dd data-fibre-value="apex"></dd></div><div class="is-base"><dt>${text('fibreBase')}</dt><dd data-fibre-value="base"></dd></div><div><dt>${text('fibreNet')}</dt><dd data-fibre-value="net"></dd></div></dl>
    <div class="fibre-actions"><button type="button" data-fibre-toggle="inside" aria-pressed="false">${text('fibreInside')}</button><button type="button" data-fibre-toggle="slow" aria-pressed="false">${text('fibreSlow')}</button></div>
    ${text('fibreNote', 'p', ' class="fibre-note"')}`;
  container.appendChild(root);
  const hint = root.querySelector('.fibre-hint'), cursor = root.querySelector('.fibre-cursor');
  const values = Object.fromEntries([...root.querySelectorAll('[data-fibre-value]')].map(el => [el.dataset.fibreValue, el]));
  const press = (button, on) => button.setAttribute('aria-pressed', String(on));
  const toggle = name => root.querySelector(`[data-fibre-toggle="${name}"]`);

  function setLayer(id) {
    root.querySelectorAll('[data-fibre-layer]').forEach(b => press(b, b.dataset.fibreLayer === id));
    hint.dataset.i18n = `${LAYERS.find(([layer]) => layer === id)[1]}Hint`;
    hint.textContent = getTranslation(hint.dataset.i18n);
  }
  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.classList.contains('fibre-close')) { actions.onClose(); return; }
    if (button.dataset.fibreLayer) { setLayer(button.dataset.fibreLayer); actions.onLayer(button.dataset.fibreLayer); return; }
    const on = button.getAttribute('aria-pressed') !== 'true';
    press(button, on);
    if (button.dataset.fibreToggle === 'inside') actions.onInside(on); else actions.onSlow(on);
  });
  setLayer('all');

  return {
    setOpen(open) { root.hidden = !open; if (open) { setLayer('all'); press(toggle('inside'), false); press(toggle('slow'), false); } },
    /** `inside`: whether the camera is still in the cavity (a view button can take it out). */
    update(phase, inside) {
      if (root.hidden) return;
      press(toggle('inside'), inside);
      const rotation = rotationAt(phase);
      cursor.setAttribute('transform', `translate(${xOf(phase).toFixed(1)} 0)`);
      for (const [name, el] of Object.entries(values)) {
        const degrees = Math.round(rotation[name]), sign = degrees > 0 ? '↺ ' : degrees < 0 ? '↻ ' : '';
        const next = `${sign}${Math.abs(degrees)}°`;
        if (el.textContent !== next) el.textContent = next;
      }
    },
  };
}
