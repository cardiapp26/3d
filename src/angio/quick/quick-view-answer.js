// Markup of the answer bar and of the feedback panel. HTML builders (strings), no state.
// Every interactive element has a data-qa-key so the app can restore keyboard focus after a redraw.

import { CHIP_GROUPS, GRADE_BUCKETS, SHORT_NAMES } from './quick-data.js';
import { isComplete, MAX_SLOTS } from './quick-answer.js';

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pressed = on => `aria-pressed="${on ? 'true' : 'false'}"`;
const idx = lang => (lang === 'tr' ? 0 : 1);

function segmentChip(seg, draft, lang) {
  const slot = draft.slots[draft.active];
  const taken = draft.slots.some((s, i) => i !== draft.active && s.vesselId === seg.id);
  const label = `${seg.aha} ${SHORT_NAMES[seg.id][idx(lang)]}`;
  return `<button type="button" class="qa-chip" data-qa-key="seg:${seg.id}" data-qa-seg="${esc(seg.id)}" ${pressed(slot.vesselId === seg.id)}${taken ? ' disabled' : ''}>${esc(label)}</button>`;
}

/** Segment chips grouped by territory (only segments the shown system has). */
function segmentsHtml(segments, draft, tx, lang) {
  return CHIP_GROUPS.map(group => {
    const chips = segments.filter(s => group.ids.includes(s.id)).map(s => segmentChip(s, draft, lang)).join('');
    return chips ? `<div class="qa-group" role="group" aria-label="${esc(tx.groups[group.id])}"><span class="qa-group-title">${esc(tx.groups[group.id])}</span><div class="qa-chips">${chips}</div></div>` : '';
  }).join('');
}

function gradesHtml(draft, tx) {
  const slot = draft.slots[draft.active];
  return GRADE_BUCKETS.map(g => `<button type="button" class="qa-chip qa-grade" data-qa-key="grade:${g}" data-qa-grade="${g}" ${pressed(slot.grade === g)}>${esc(tx.gradeLabel(g))}</button>`).join('');
}

function slotsHtml(draft, segments, tx, lang) {
  const name = id => { const s = segments.find(x => x.id === id); return s ? `${s.aha} ${SHORT_NAMES[id][idx(lang)]}` : tx.unset; };
  const tabs = draft.slots.map((s, i) => {
    const text = `${tx.lesionN(i + 1)}: ${s.vesselId ? name(s.vesselId) : tx.unset}${s.grade !== null ? ` · ${tx.gradeLabel(s.grade)}` : ''}`;
    const remove = i > 0 ? `<button type="button" class="qa-chip qa-remove" data-qa-key="remove:${i}" data-qa-remove="${i}" aria-label="${esc(`${tx.removeLesion}: ${tx.lesionN(i + 1)}`)}">&times;</button>` : '';
    return `<span class="qa-slot"><button type="button" class="qa-chip qa-slot-btn" data-qa-key="slot:${i}" data-qa-slot="${i}" ${pressed(draft.active === i)}>${esc(text)}</button>${remove}</span>`;
  }).join('');
  const add = draft.slots.length < MAX_SLOTS ? `<button type="button" class="qa-chip qa-add" data-qa-key="add" data-qa-act="add">${esc(tx.secondLesion)}</button>` : '';
  return `<div class="qa-slots">${tabs}${add}</div>`;
}

/**
 * Answer bar.
 * @param {{draft:object, segments:ReadonlyArray<{id:string, aha:number|string}>, tx:object, lang:string}} input
 * @returns {string}
 */
export function answerHtml({ draft, segments, tx, lang }) {
  const picker = draft.none ? '' : `
    ${slotsHtml(draft, segments, tx, lang)}
    <div class="qa-picker">
      <div class="qa-block"><h3>${esc(tx.segment)}</h3>${segmentsHtml(segments, draft, tx, lang)}</div>
      <div class="qa-block"><h3>${esc(tx.grade)}</h3><div class="qa-chips">${gradesHtml(draft, tx)}</div></div>
    </div>`;
  const ready = isComplete(draft);
  return `
    <div class="qa-answer-bar" role="group" aria-label="${esc(tx.answerGroup)}">
      <div class="qa-row">
        <button type="button" class="qa-chip qa-none" data-qa-key="none" data-qa-act="none" ${pressed(draft.none)}>${esc(tx.none)}</button>
        <button type="button" class="qa-check" data-qa-key="check" data-qa-act="check"${ready ? '' : ' disabled'} aria-describedby="qa-check-hint">${esc(tx.check)}</button>
        <span class="qa-check-hint" id="qa-check-hint">${ready ? '' : esc(tx.checkHint)}</span>
      </div>${picker}
    </div>`;
}

function truthHtml(fb, tx) {
  if (!fb.truth.length) return `<li>${esc(tx.truthNone)}</li>`;
  return fb.truth.map(t => {
    const tag = t.significant ? '' : ` (${esc(tx.mildTag)})`;
    const type = t.pct === 100 ? tx.types.occlusion : t.typeLabel;
    return `<li><strong>${esc(t.aha)} ${esc(t.name)}</strong> · ${esc(tx.gradeLabel(t.pct))} · ${esc(type)}${tag}</li>`;
  }).join('');
}

function yoursHtml(fb, tx) {
  if (!fb.yours.length) return `<li>${esc(tx.yourNone)}</li>`;
  return fb.yours.map(y => `<li>${esc(y.aha)} ${esc(y.name)} · ${esc(tx.gradeLabel(y.grade))} <span class="qa-state qa-state-${y.state}">(${esc(y.stateLabel)})</span></li>`).join('');
}

/**
 * Feedback panel.
 * @param {{fb:object, tx:object, last:boolean, seed:number}} input
 * @returns {string}
 */
export function feedbackHtml({ fb, tx, last, seed }) {
  return `
    <div class="qa-feedback">
      <h2 class="qa-verdict qa-verdict-${fb.verdict}" tabindex="-1" data-qa-verdict>${esc(tx.verdict[fb.verdict])}</h2>
      <div class="qa-cols">
        <div><h3>${esc(tx.truthTitle)}</h3><ul>${truthHtml(fb, tx)}</ul></div>
        <div><h3>${esc(tx.yourTitle)}</h3><ul>${yoursHtml(fb, tx)}</ul></div>
      </div>
      <ul class="qa-notes">${fb.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
      <div class="qa-row">
        <button type="button" class="qa-check" data-qa-key="next" data-qa-act="next">${esc(last ? tx.finish : tx.next)}</button>
        <button type="button" class="qa-chip" data-qa-key="copy" data-qa-act="copy">${esc(tx.copyLink)}</button>
        <span class="qa-seed">${esc(tx.seed)} ${esc(seed)}</span>
        <span class="qa-status" data-qa-status role="status"></span>
      </div>
    </div>`;
}
