// Lesion control of the virtual coronary page: segment picker (grouped by system and AHA number),
// position, grade and type, the list of placed lesions with remove and clear all, and the view
// readout of each lesion (foreshortening and overlap). HTML builders plus delegated events.

import { segmentGroups } from './virtual-segments.js';
import { LESION_GRADES, availableTypes } from './virtual-lesions.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nameOf = (v, isTr) => (v ? (isTr ? v.nameTr : v.nameEn) : '');

function segmentOptions(vessels, draft, isTr) {
  return segmentGroups(vessels).map(g => `<optgroup label="${esc(isTr ? g.tr : g.en)}">${g.segments.map(sg =>
    `<option value="${esc(sg.id)}"${sg.id === draft.vesselId ? ' selected' : ''}>${esc(sg.aha)} · ${esc(isTr ? sg.nameTr : sg.nameEn)}</option>`).join('')}</optgroup>`).join('');
}

/**
 * Lesion form markup.
 * @param {{vessels:object[], draft:object, isTr:boolean, tx:object}} p
 * @returns {string}
 */
export function lesionFormHtml({ vessels, draft, isTr, tx }) {
  const types = availableTypes(vessels, draft.vesselId, draft.posFraction);
  const type = types.includes(draft.type) ? draft.type : 'concentric';
  const grades = LESION_GRADES.map(g => `<option value="${g}"${g === draft.pct ? ' selected' : ''}>%${g}</option>`).join('');
  const typeOpts = types.map(t => `<option value="${t}"${t === type ? ' selected' : ''}>${esc(tx.types[t])}</option>`).join('');
  const pos = Math.round(draft.posFraction * 100);
  return `
    <h2>${esc(tx.lesionTitle)}</h2>
    <div class="vc-form">
      <label class="vc-field"><span>${esc(tx.segment)}</span><select class="vc-select" data-vc-lesion="segment">${segmentOptions(vessels, draft, isTr)}</select></label>
      <label class="vc-field"><span>${esc(tx.position)} <output data-vc-pos-out>%${pos}</output></span><input type="range" min="2" max="98" step="1" value="${pos}" data-vc-lesion="position"></label>
      <label class="vc-field"><span>${esc(tx.grade)}</span><select class="vc-select" data-vc-lesion="grade">${grades}</select></label>
      <label class="vc-field"><span>${esc(tx.type)}</span><select class="vc-select" data-vc-lesion="type">${typeOpts}</select></label>
      <button type="button" class="angio-tool-btn vc-primary" data-vc-lesion="add">${esc(tx.addLesion)}</button>
    </div>
    <p class="vc-note">${esc(tx.onePerSegment)}</p>
    <div data-vc-lesion-list></div>`;
}

function overlapText(r, byId, isTr, tx) {
  if (!r.overlaps.length) return tx.noOverlap;
  return `${tx.overlap}: ${r.overlaps.map(o => `${esc(byId.get(o.id)?.ahaSegment ?? '')} ${esc(o.id)} (${o.inFront ? tx.inFront : tx.behind})`).join(', ')}`;
}

/**
 * Placed lesions with their readouts.
 * @param {{lesions:object[], readouts:object[], vessels:object[], shownIds:Set<string>, isTr:boolean, tx:object}} p
 * @returns {string}
 */
export function lesionListHtml({ lesions, readouts, vessels, shownIds, isTr, tx }) {
  if (!lesions.length) return `<p class="vc-empty">${esc(tx.noLesions)}</p>`;
  const byId = new Map(vessels.map(v => [v.id, v]));
  const rows = lesions.map((l, i) => {
    const v = byId.get(l.vesselId);
    const r = readouts[i];
    const view = shownIds.has(l.vesselId)
      ? `<span class="vc-rate vc-rate-${r.rating}">${r.foreshorteningPct}% ${esc(tx.foreshortening)} (${esc(tx.ratings[r.rating])})</span> · <span>${overlapText(r, byId, isTr, tx)}</span>`
      : `<span class="vc-muted">${esc(tx.notInCine)}</span>`;
    return `<li class="vc-lesion-row" data-vc-row="${esc(l.vesselId)}">
      <div><strong>${esc(v?.ahaSegment ?? '')} · ${esc(nameOf(v, isTr))}</strong> %${l.pct} · ${esc(tx.types[l.type])} · ${esc(tx.position)} %${Math.round(l.posFraction * 100)}</div>
      <div class="vc-readout">${view}</div>
      <button type="button" class="vc-remove" data-vc-remove="${esc(l.vesselId)}">${esc(tx.remove)}</button>
    </li>`;
  }).join('');
  return `<ul class="vc-lesion-list">${rows}</ul><button type="button" class="angio-tool-btn" data-vc-lesion="clear">${esc(tx.clearAll)}</button>`;
}

/**
 * Delegated events of the lesion control.
 * @param {HTMLElement} root
 * @param {{onDraft:(patch:object) => void, onAdd:() => void, onRemove:(id:string) => void, onClear:() => void}} h
 * @returns {() => void}
 */
export function bindLesionPanel(root, h) {
  const input = e => {
    const el = e.target.closest('[data-vc-lesion]');
    if (!el) return;
    const kind = el.dataset.vcLesion;
    if (kind === 'position') {
      const out = root.querySelector('[data-vc-pos-out]');
      if (out) out.textContent = `%${el.value}`;
      if (e.type === 'change') h.onDraft({ posFraction: Number(el.value) / 100 });
    } else if (e.type === 'change' && kind === 'segment') h.onDraft({ vesselId: el.value });
    else if (e.type === 'change' && kind === 'grade') h.onDraft({ pct: Number(el.value) });
    else if (e.type === 'change' && kind === 'type') h.onDraft({ type: el.value });
  };
  const click = e => {
    const rm = e.target.closest('[data-vc-remove]');
    if (rm) return h.onRemove(rm.dataset.vcRemove);
    const btn = e.target.closest('button[data-vc-lesion]');
    if (btn?.dataset.vcLesion === 'add') h.onAdd();
    if (btn?.dataset.vcLesion === 'clear') h.onClear();
    return undefined;
  };
  root.addEventListener('input', input);
  root.addEventListener('change', input);
  root.addEventListener('click', click);
  return () => { root.removeEventListener('input', input); root.removeEventListener('change', input); root.removeEventListener('click', click); };
}
