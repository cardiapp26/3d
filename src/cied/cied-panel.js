// CIED panel: the grouped section menu (cied-nav.js) beside the open section. Sections are
// created on first use and only one is active (shown and animating) at a time.
import { createCspPanel } from './csp/csp-panel.mjs';
import { createFollowupPanel } from './followup/fu-panel.mjs';
import { createTempPanel } from './temp/tp-panel.mjs';
import { createCiedNav } from './cied-nav.js';

/** Section ids in menu order; the first opens by default. */
export const CIED_VIEWS = Object.freeze(['csp', 'followup', 'temp']);

const FACTORIES = Object.freeze({
  // CSP / LBBAP implant laboratory (research/CSP_LBBAP_KOD.md): original synthetic pacing model.
  csp: (doc, getLang) => createCspPanel(doc, { getLang }),
  // Device follow-up (pacemaker check) console with hidden cases: original schematic teaching model.
  followup: (doc, getLang) => createFollowupPanel(doc, { getLang }),
  // Temporary (external) pacemaker: bedside monitor, pacing box and lesson cases.
  temp: (doc, getLang) => createTempPanel(doc, { getLang })
});

/**
 * @param {HTMLElement} mount
 * @param {{ getLang: () => 'tr'|'en', initial?: string, initialParams?: URLSearchParams, onSection?: (id: string) => void }} opts
 */
export function createCiedPanel(mount, { getLang, initial = CIED_VIEWS[0], initialParams = null, onSection = () => {} }) {
  const doc = mount.ownerDocument;
  const root = doc.createElement('div');
  root.className = 'cied-panel';
  root.setAttribute('data-cied-panel', '');
  const content = doc.createElement('div');
  content.className = 'cied-content';
  const sections = new Map();
  let active = null;

  const nav = createCiedNav(doc, {
    getLang,
    onSection: (id) => { showView(id); onSection(id); }
  });
  root.append(nav.element, content);
  mount.append(root);

  function sectionOf(id) {
    if (!sections.has(id)) {
      const section = FACTORIES[id](doc, getLang);
      sections.set(id, section);
      content.append(section.element);
    }
    return sections.get(id);
  }

  /** Open a section (an unknown id opens the first); `params` are the route's query (#/followup?case=pm-003). */
  function showView(id, params = null) {
    const next = CIED_VIEWS.includes(id) ? id : CIED_VIEWS[0];
    if (next !== active) {
      if (active) sections.get(active)?.setActive(false);
      active = next;
      sectionOf(next).setActive(true);
    }
    if (params) sections.get(active)?.setRoute?.(params);
    nav.render(active);
  }

  showView(initial, initialParams);
  return {
    element: root,
    showView,
    getActiveView: () => active,
    draw: () => sections.get(active)?.draw(),
    setLanguage() {
      nav.render(active);
      for (const section of sections.values()) section.render();
    },
    get csp() { return sectionOf('csp'); },
    get followup() { return sectionOf('followup'); },
    get temp() { return sectionOf('temp'); }
  };
}
