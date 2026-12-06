// A grouped side list of items (cases, scenarios), styled like the SVT tab's worked recordings
// (svt-dx-recordings.js): a muted heading per group, one button per item, the active item pressed.
// Used by the Live recording tab (ep-live-case-list.js) and the Activation mapping tab (amap-panel.js).
// The list folds away like the section menu (collapsible-list.js).
import { makeCollapsibleList } from '../collapsible-list.js';

/**
 * Groups for the given ids: the named groups in order with only the ids present, empty groups
 * dropped, then any id no group names under "Other" so a new item still shows.
 * @param {ReadonlyArray<{ id: string, tr: string, en: string, items: ReadonlyArray<string> }>} named
 * @param {ReadonlyArray<string>} ids
 * @returns {Array<{ id: string, tr: string, en: string, items: string[] }>}
 */
export function groupIds(named, ids) {
  const known = new Set(ids);
  const groups = named
    .map((g) => ({ id: g.id, tr: g.tr, en: g.en, items: g.items.filter((id) => known.has(id)) }))
    .filter((g) => g.items.length);
  const listed = new Set(groups.flatMap((g) => g.items));
  const rest = ids.filter((id) => !listed.has(id));
  return rest.length ? [...groups, { id: 'other', tr: 'Diğer', en: 'Other', items: rest }] : groups;
}

/**
 * @param {Document} doc
 * @param {{ groups: ReadonlyArray<{ tr: string, en: string, items: ReadonlyArray<string> }>,
 *   className: string, listAttr: string, itemAttr: string, label: { tr: string, en: string },
 *   onPick: (id: string) => void }} options
 * @returns {{ element: HTMLElement, render: (view: { lang: string, name: (id: string) => string, active: string|null }) => void }}
 */
export function createGroupedList(doc, { groups, className, listAttr, itemAttr, label, onPick }) {
  const element = doc.createElement('nav');
  element.className = `ep-lesson-list ${className}`;
  element.setAttribute(listAttr, '');
  let lang = 'tr';
  const fold = makeCollapsibleList(doc, element, { key: className.split(' ')[0], label, getLang: () => lang });
  const heads = [];
  const rows = [];
  const nodes = [];
  for (const group of groups) {
    const head = doc.createElement('p');
    head.className = 'svt-example-group';
    heads.push({ node: head, group });
    nodes.push(head);
    for (const id of group.items) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'svt-example-item';
      b.setAttribute(itemAttr, id);
      b.addEventListener('click', () => onPick(id));
      rows.push({ node: b, id });
      nodes.push(b);
    }
  }
  fold.body.replaceChildren(...nodes);

  function render({ lang: nextLang, name, active }) {
    lang = nextLang === 'en' ? 'en' : 'tr';
    const en = lang === 'en';
    element.setAttribute('aria-label', en ? label.en : label.tr);
    for (const { node, group } of heads) node.textContent = en ? group.en : group.tr;
    for (const { node, id } of rows) {
      node.textContent = name(id);
      node.setAttribute('aria-pressed', String(id === active));
    }
    fold.render();
  }

  return { element, render };
}
