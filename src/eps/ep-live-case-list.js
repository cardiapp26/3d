// Live recording tab: the substrates in a grouped side list (ep-grouped-list.js), as in the
// Diagnosis, Maneuvers and Treatment tabs. One group per clinical family; a hidden case
// (Surprise me) presses no row so the list does not give it away.
// Screens under 1600 px keep the case select (the list is hidden there, style.css).
import { createGroupedList, groupIds } from './ep-grouped-list.js';

export const LIVE_CASE_GROUPS = Object.freeze([
  { id: 'conduction', tr: 'Normal ve iletim', en: 'Normal and conduction', items: ['normal', 'va-block', 'retro-infrahis', 'gap-lbb', 'hps-disease'] },
  { id: 'sinus', tr: 'Sinüs düğümü', en: 'Sinus node', items: ['sinus-node-disease', 'sinus-tachycardia', 'sinus-node-reentry'] },
  { id: 'avnode', tr: 'AVNRT ve AV düğüm', en: 'AVNRT and AV node', items: ['avnrt-typical', 'avnrt-jump', 'avnrt-echo', 'avnrt-atypical', 'avnrt-slow-slow', 'avnrt-retro-dual', 'jet'] },
  { id: 'pathway', tr: 'Aksesuar yol', en: 'Accessory pathway', items: ['ort-left', 'ort-left-nodal', 'ort-left-shift', 'pjrt', 'ort-manifest-ps', 'wpw-left'] },
  { id: 'atrial', tr: 'Atriyal taşikardi ve flutter', en: 'Atrial tachycardia and flutter', items: ['at-focal', 'at-microreentry', 'at-automatic', 'flutter-cti', 'flutter-cw', 'flutter-atypical'] },
  { id: 'af', tr: 'Atriyal fibrilasyon', en: 'Atrial fibrillation', items: ['af-incidental', 'af-avj'] },
  { id: 'vt', tr: 'Ventriküler taşikardi', en: 'Ventricular tachycardia', items: ['vt-scar', 'vt-scar-va', 'vt-rvot', 'vt-fascicular'] }
].map((g) => Object.freeze({ ...g, items: Object.freeze([...g.items]) })));

const LIST_LABEL = Object.freeze({ tr: 'Canlı kayıt olguları', en: 'Live recording cases' });

/** @param {ReadonlyArray<string>} ids */
export const liveCaseGroups = (ids) => groupIds(LIVE_CASE_GROUPS, ids);

/**
 * @param {Document} doc
 * @param {{ ids: ReadonlyArray<string>, onCase: (id: string) => void }} options
 */
export function createLiveCaseList(doc, { ids, onCase }) {
  return createGroupedList(doc, {
    groups: liveCaseGroups(ids),
    className: 'ep-live-case-list',
    listAttr: 'data-ep-live-case-list',
    itemAttr: 'data-ep-live-case-item',
    label: LIST_LABEL,
    onPick: onCase
  });
}
