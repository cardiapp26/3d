// Live recording tab: the substrates in a grouped side list, as in the Diagnosis, Maneuvers and
// Treatment tabs (ep-lesson-list.js, styled like the SVT tab's worked recordings). One group per
// clinical family; a hidden case (Surprise me) presses no row so the list does not give it away.
// Narrow screens keep the case select (the list is hidden there, style.css).

export const LIVE_CASE_GROUPS = Object.freeze([
  { id: 'conduction', tr: 'Normal ve iletim', en: 'Normal and conduction', cases: ['normal', 'va-block', 'retro-infrahis', 'gap-lbb', 'hps-disease'] },
  { id: 'sinus', tr: 'Sinüs düğümü', en: 'Sinus node', cases: ['sinus-node-disease', 'sinus-tachycardia', 'sinus-node-reentry'] },
  { id: 'avnode', tr: 'AVNRT ve AV düğüm', en: 'AVNRT and AV node', cases: ['avnrt-typical', 'avnrt-jump', 'avnrt-echo', 'avnrt-atypical', 'avnrt-slow-slow', 'avnrt-retro-dual', 'jet'] },
  { id: 'pathway', tr: 'Aksesuar yol', en: 'Accessory pathway', cases: ['ort-left', 'ort-left-nodal', 'ort-left-shift', 'pjrt', 'ort-manifest-ps', 'wpw-left'] },
  { id: 'atrial', tr: 'Atriyal taşikardi ve flutter', en: 'Atrial tachycardia and flutter', cases: ['at-focal', 'at-microreentry', 'at-automatic', 'flutter-cti', 'flutter-cw', 'flutter-atypical'] },
  { id: 'af', tr: 'Atriyal fibrilasyon', en: 'Atrial fibrillation', cases: ['af-incidental', 'af-avj'] },
  { id: 'vt', tr: 'Ventriküler taşikardi', en: 'Ventricular tachycardia', cases: ['vt-scar', 'vt-scar-va', 'vt-rvot', 'vt-fascicular'] }
].map((g) => Object.freeze({ ...g, cases: Object.freeze([...g.cases]) })));

const LIST_LABEL = Object.freeze({ tr: 'Canlı kayıt olguları', en: 'Live recording cases' });

/**
 * Groups for the given case ids: the families above in order, then any case no family names
 * (a new substrate still shows, under "Other").
 * @param {ReadonlyArray<string>} ids
 */
export function liveCaseGroups(ids) {
  const known = new Set(ids);
  const groups = LIVE_CASE_GROUPS
    .map((g) => ({ id: g.id, tr: g.tr, en: g.en, cases: g.cases.filter((id) => known.has(id)) }))
    .filter((g) => g.cases.length);
  const listed = new Set(groups.flatMap((g) => g.cases));
  const rest = ids.filter((id) => !listed.has(id));
  return rest.length ? [...groups, { id: 'other', tr: 'Diğer', en: 'Other', cases: rest }] : groups;
}

/**
 * @param {Document} doc
 * @param {{ ids: ReadonlyArray<string>, onCase: (id: string) => void }} options
 * @returns {{ element: HTMLElement, render: (view: { lang: string, name: (id: string) => string, active: string|null }) => void }}
 */
export function createLiveCaseList(doc, { ids, onCase }) {
  const element = doc.createElement('nav');
  element.className = 'ep-lesson-list ep-live-case-list';
  element.setAttribute('data-ep-live-case-list', '');
  const groups = liveCaseGroups(ids);
  const heads = [];
  const rows = [];
  const nodes = [];
  for (const group of groups) {
    const head = doc.createElement('p');
    head.className = 'svt-example-group';
    heads.push({ node: head, group });
    nodes.push(head);
    for (const id of group.cases) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'svt-example-item';
      b.setAttribute('data-ep-live-case-item', id);
      b.addEventListener('click', () => onCase(id));
      rows.push({ node: b, id });
      nodes.push(b);
    }
  }
  element.replaceChildren(...nodes);

  function render({ lang, name, active }) {
    const en = lang === 'en';
    element.setAttribute('aria-label', en ? LIST_LABEL.en : LIST_LABEL.tr);
    for (const { node, group } of heads) node.textContent = en ? group.en : group.tr;
    for (const { node, id } of rows) {
      node.textContent = name(id);
      node.setAttribute('aria-pressed', String(id === active));
    }
  }

  return { element, render };
}
