// Section menu of the CIED page (cardiac implantable electronic devices): the section tabs in a
// collapsible left column, grouped by what they teach, with the 3D device lessons (cied/anatomy/,
// a 3D lesson page) and related pages of other modules listed under their group. It follows the
// EPS section menu (eps/ep-section-nav.js) and folds with the shared helper (collapsible-list.js):
// remembered on wide screens, folded on phones and folded again after a choice there.
import { makeCollapsibleList } from '../collapsible-list.js';

const word = (tr, en) => ({ tr, en });

/**
 * Groups in display order. `sections` are ids of CIED_VIEWS; `lessons` are 3D modes of the CIED
 * anatomy page; `links` open a page of another module (root-relative from the CIED page).
 */
export const CIED_NAV_GROUPS = Object.freeze([
  {
    id: 'implant', label: word('İmplantasyon ve pacing', 'Implantation and pacing'), sections: ['csp', 'followup', 'temp'],
    lessons: [
      { mode: 'pacemaker', label: word('Kalp pili elektrotları', 'Pacemaker leads') },
      { mode: 'bachmann', label: word('Bachmann demeti ve pacing', 'Bachmann bundle and pacing') }
    ]
  },
  {
    id: 'related', label: word('İlgili sayfalar', 'Related pages'), sections: [],
    links: [
      { id: 'ecg-pacing', href: '../ecg/?lesson=pacing', label: word('Pacing EKG’si: kod, mod, arıza', 'Paced ECG: code, modes, malfunction') }
    ]
  }
]);

/** Labels of the section tabs. */
export const CIED_SECTION_LABELS = Object.freeze({
  csp: word('CSP / LBBAP', 'CSP / LBBAP'),
  followup: word('Cihaz kontrolü', 'Device follow-up'),
  temp: word('Geçici pacemaker', 'Temporary pacemaker')
});

const TEXT = {
  tr: { menu: 'Bölümler', lesson3d: '3D anatomi dersi, yeni sayfada açılır', link: 'Başka modülün sayfası' },
  en: { menu: 'Sections', lesson3d: '3D anatomy lesson, opens its page', link: 'Page of another module' }
};

/** Address of a 3D device lesson, relative to the CIED page (cied/). */
export const lessonHref = (mode) => `./anatomy/#/mode/${mode}`;

/**
 * Build the grouped, collapsible section menu.
 * @param {Document} doc
 * @param {{ getLang: () => 'tr'|'en', onSection: (id: string) => void }} opts
 * @returns {{ element: HTMLElement, render: (active: string) => void }}
 */
export function createCiedNav(doc, { getLang, onSection }) {
  const el = (tag, cls) => { const node = doc.createElement(tag); if (cls) node.className = cls; return node; };
  const element = el('nav', 'cied-nav');
  const tabs = new Map();
  const parts = CIED_NAV_GROUPS.map((group) => {
    const box = el('div', 'cied-nav-group');
    box.setAttribute('role', 'group');
    box.setAttribute('data-cied-group', group.id);
    const label = el('span', 'cied-nav-label');
    label.setAttribute('aria-hidden', 'true');
    const buttons = group.sections.map((id) => {
      const b = el('button', 'cied-nav-tab');
      b.type = 'button';
      b.setAttribute('data-cied-section', id);
      b.addEventListener('click', () => onSection(id));
      tabs.set(id, b);
      return b;
    });
    const lessons = (group.lessons || []).map((lesson) => {
      const a = el('a', 'cied-nav-3d');
      a.setAttribute('href', lessonHref(lesson.mode));
      a.setAttribute('data-cied-lesson', lesson.mode);
      return { a, item: lesson };
    });
    const links = (group.links || []).map((link) => {
      const a = el('a', 'cied-nav-link');
      a.setAttribute('href', link.href);
      a.setAttribute('data-cied-link', link.id);
      return { a, item: link };
    });
    box.append(label, ...buttons, ...lessons.map((l) => l.a), ...links.map((l) => l.a));
    return { group, box, label, lessons, links };
  });
  element.append(...parts.map((p) => p.box));
  const list = makeCollapsibleList(doc, element, { key: 'cied-sections', label: { tr: TEXT.tr.menu, en: TEXT.en.menu }, getLang });

  function render(active) {
    const lang = getLang() === 'en' ? 'en' : 'tr';
    const t = TEXT[lang];
    element.setAttribute('aria-label', t.menu);
    for (const [id, b] of tabs) {
      b.textContent = CIED_SECTION_LABELS[id][lang];
      b.setAttribute('aria-current', id === active ? 'page' : 'false');
    }
    for (const { group, box, label, lessons, links } of parts) {
      label.textContent = group.label[lang];
      box.setAttribute('aria-label', group.label[lang]);
      for (const { a, item } of lessons) { a.textContent = item.label[lang]; a.setAttribute('title', t.lesson3d); }
      for (const { a, item } of links) { a.textContent = item.label[lang]; a.setAttribute('title', t.link); }
    }
    list.render();
  }
  return { element, render };
}
