// Diagnosis, Maneuvers and Treatment tabs: the recordings in a grouped side list, as in the SVT tab's
// worked recordings (svt-dx-recordings.js). One group per case; each group lists
// the case's clips of that tab and ends with an entry that leads to the case's
// laboratory (atrial pacing, run the maneuver yourself, drug challenge; PVI or
// ablation site in Treatment).
// Phones keep the case select and the clip chips (the list is hidden there).

import { makeCollapsibleList } from '../collapsible-list.js';

const LAB_LABEL = Object.freeze({
  tr: 'Laboratuvar: kendin uygula ↓',
  en: 'Laboratory: run it yourself ↓'
});
const LIST_LABEL = Object.freeze({
  diagnosis: Object.freeze({ tr: 'Tanı', en: 'Diagnosis' }),
  maneuver: Object.freeze({ tr: 'Manevralar', en: 'Maneuvers' }),
  treatment: Object.freeze({ tr: 'Tedavi', en: 'Treatment' })
});

/**
 * @param {Document} doc
 * @param {{ onClip: (id: string) => void, onLab: (caseId: string) => void }} handlers
 * @returns {{ element: HTMLElement, render: (view: {
 *   groups: ReadonlyArray<{ caseId: string, name: string, clips: ReadonlyArray<{ id: string, label: string }>, lab: boolean }>,
 *   lang: string, section?: string, activeClip: string|null, activeCase: string }) => void }}
 */
export function createLessonList(doc, { onClip, onLab }) {
  const element = doc.createElement('nav');
  element.className = 'ep-lesson-list';
  element.setAttribute('data-ep-lesson-list', '');
  // Built once per set of groups; later renders only update text and the pressed state, so focus stays put.
  let shape = '';
  let rows = [];
  // Folds away like the section menu; the toggle names the list of the open tab.
  let lang = 'tr';
  const fold = makeCollapsibleList(doc, element, { key: 'ep-lessons', label: { tr: 'Kayıtlar', en: 'Recordings' }, getLang: () => lang,
    current: () => rows.find((r) => r.node.getAttribute?.('aria-pressed') === 'true')?.node.textContent || '' });

  const button = (attr, value, onClick) => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'svt-example-item';
    b.setAttribute(attr, value);
    b.addEventListener('click', onClick);
    return b;
  };

  function build(groups) {
    rows = [];
    const nodes = [];
    for (const group of groups) {
      const head = doc.createElement('p');
      head.className = 'svt-example-group';
      nodes.push(head);
      rows.push({ kind: 'head', node: head, group });
      for (const clip of group.clips) {
        const b = button('data-ep-lesson-item', clip.id, () => onClip(clip.id));
        b.setAttribute('data-ep-lesson-case', group.caseId);
        nodes.push(b);
        rows.push({ kind: 'clip', node: b, clip });
      }
      if (group.lab) {
        const b = button('data-ep-lesson-lab', group.caseId, () => onLab(group.caseId));
        b.className = 'svt-example-item ep-lesson-lab';
        nodes.push(b);
        rows.push({ kind: 'lab', node: b, group });
      }
    }
    fold.body.replaceChildren(...nodes);
  }

  function render({ groups, lang: nextLang, section = 'maneuver', activeClip, activeCase }) {
    lang = nextLang === 'en' ? 'en' : 'tr';
    const en = lang === 'en';
    const next = groups.map((g) => `${g.caseId}:${g.clips.map((c) => c.id).join(',')}:${g.lab}`).join('|');
    if (next !== shape) { shape = next; build(groups); }
    // Group names and clip labels follow the language; rows keep their order.
    const byCase = new Map(groups.map((g) => [g.caseId, g]));
    const labels = new Map(groups.flatMap((g) => g.clips.map((c) => [c.id, c.label])));
    const listLabel = LIST_LABEL[section] || LIST_LABEL.maneuver;
    element.setAttribute('aria-label', en ? listLabel.en : listLabel.tr);
    for (const row of rows) {
      if (row.kind === 'head') row.node.textContent = byCase.get(row.group.caseId)?.name || '';
      else if (row.kind === 'clip') {
        row.node.textContent = labels.get(row.clip.id) || row.clip.id;
        row.node.setAttribute('aria-pressed', String(row.clip.id === activeClip));
      } else {
        row.node.textContent = en ? LAB_LABEL.en : LAB_LABEL.tr;
        // A case without clips is open on its laboratory alone.
        row.node.setAttribute('aria-pressed', String(!activeClip && row.group.caseId === activeCase));
      }
    }
    fold.render();
  }

  return { element, render };
}
