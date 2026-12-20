// Toolbar, standard view buttons and anatomy summary of the virtual coronary page. HTML builders
// (strings) and one delegated event binding; the page state lives in virtual-app.js.

import { viewsOfSystem } from '../angio-data.js';
import { SYSTEMS, ROUTES } from './virtual-url.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pressed = on => `aria-pressed="${on ? 'true' : 'false'}"`;

/**
 * Toolbar markup.
 * @param {object} s page state
 * @param {object} tx text of the language
 * @returns {string}
 */
export function toolbarHtml(s, tx) {
  const seedText = s.reference ? tx.reference : `${tx.seed} ${s.seed.toString(36)}`;
  const systems = SYSTEMS.map(id => `<button type="button" class="vc-seg-btn" data-vc-sys="${id}" ${pressed(s.system === id)}>${esc(tx.systems[id])}</button>`).join('');
  const routes = ROUTES.map(id => `<option value="${id}"${s.route === id ? ' selected' : ''}>${esc(tx.routes[id])}</option>`).join('');
  return `
    <div class="vc-tool-group">
      <button type="button" class="angio-tool-btn vc-primary" data-vc-act="new" title="${esc(tx.newCourseTitle)}">${esc(tx.newCourse)}</button>
      <label class="vc-check"><input type="checkbox" data-vc-act="ref"${s.reference ? ' checked' : ''}> ${esc(tx.reference)}</label>
      <span class="vc-seed" data-vc-seed>${esc(seedText)}</span>
    </div>
    <div class="vc-tool-group" role="group" aria-label="${esc(tx.system)}">
      <span class="vc-tool-label">${esc(tx.system)}</span><div class="vc-seg">${systems}</div>
    </div>
    <div class="vc-tool-group">
      <label class="vc-tool-label" for="vc-route">${esc(tx.route)}</label>
      <select id="vc-route" class="vc-select" data-vc-act="route">${routes}</select>
      <button type="button" class="angio-tool-btn" data-vc-act="inject">${esc(tx.inject)}</button>
      <button type="button" class="angio-tool-btn" data-vc-act="play" ${pressed(!s.playing)}>${esc(s.playing ? tx.pause : tx.play)}</button>
    </div>
    <div class="vc-tool-group">
      <label class="vc-check"><input type="checkbox" data-vc-act="labels"${s.labels ? ' checked' : ''}> ${esc(tx.labels)}</label>
      <label class="vc-check"><input type="checkbox" data-vc-act="main"${s.mainOnly ? ' checked' : ''}> ${esc(tx.mainOnly)}</label>
      <button type="button" class="angio-tool-btn" data-vc-act="fullscreen">${esc(tx.fullscreen)}</button>
      <button type="button" class="angio-tool-btn" data-vc-act="copy">${esc(tx.copyLink)}</button>
      <span class="vc-status" data-vc-status role="status" aria-live="polite"></span>
    </div>`;
}

/**
 * Standard view buttons of the injected system.
 * @param {object} s
 * @param {object} tx
 * @param {boolean} isTr
 * @returns {string}
 */
export function viewsHtml(s, tx, isTr) {
  const buttons = viewsOfSystem(s.system).map(v => {
    const active = v.alpha === s.alpha && v.beta === s.beta;
    const title = `${v.name}: ${isTr ? v.targetTr : v.targetEn}`;
    return `<button type="button" class="vc-view-btn" data-vc-view="${esc(v.id)}" ${pressed(active)} title="${esc(title)}">${esc(v.short)}</button>`;
  }).join('');
  return `<span class="vc-tool-label">${esc(tx.views)}</span><div class="vc-view-list">${buttons}</div>`;
}

/**
 * Anatomy summary of the current course.
 * @param {{reference:boolean, anatomy:object}} tree
 * @param {object} tx
 * @returns {string}
 */
export function anatomyHtml(tree, tx) {
  const a = tree.anatomy;
  const items = [
    tx.dominance[a.dominance], tx.leftMain[a.leftMain], a.ramus ? tx.ramus : tx.noRamus,
    tx.counts(a.diagonals, a.marginals, a.septals), a.ladWrap ? tx.wrap : tx.noWrap, tx.rcaShape[a.rcaShape],
    tx.conus[a.conusSeparate ? 'separate' : 'rca'], tx.sna[a.snaOrigin], tx.tortuosity[a.tortuosity]
  ];
  const note = tree.reference ? `<p class="vc-note">${esc(tx.referenceNote)}</p>` : '';
  return `<h2>${esc(tx.anatomyTitle)}</h2>${note}<ul class="vc-anatomy-list">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
}

/**
 * Delegated events of the toolbar and view list.
 * @param {HTMLElement} root
 * @param {{onAction:(act:string, value?:any) => void}} handlers
 * @returns {() => void} unbind
 */
export function bindControls(root, { onAction }) {
  const click = e => {
    const sys = e.target.closest('[data-vc-sys]');
    if (sys) return onAction('system', sys.dataset.vcSys);
    const view = e.target.closest('[data-vc-view]');
    if (view) return onAction('view', view.dataset.vcView);
    const btn = e.target.closest('button[data-vc-act]');
    if (btn) onAction(btn.dataset.vcAct);
    return undefined;
  };
  const change = e => {
    const el = e.target.closest('[data-vc-act]');
    if (!el || el.tagName === 'BUTTON') return;
    onAction(el.dataset.vcAct, el.type === 'checkbox' ? el.checked : el.value);
  };
  root.addEventListener('click', click);
  root.addEventListener('change', change);
  return () => { root.removeEventListener('click', click); root.removeEventListener('change', change); };
}
