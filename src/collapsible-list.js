// A secondary in-page list (scenarios, recordings, cases beside the content) that can be folded
// away like the section menu (eps/ep-section-nav.js): a toggle button on top, the items in a body
// below it. Folded, the toggle names the list and its chosen item so the reader still knows where
// they are; on a wide screen it is a slim vertical strip. The choice is remembered per list; on a
// phone the list starts folded and folds again after a choice. Styles: collapsible-list.css.
// Works on the minimal DOM of the node tests (setAttribute, append, addEventListener only).

const STORE_PREFIX = 'cardia.sublist.';
const NARROW_QUERY = '(max-width: 767px)';
const TEXT = {
  tr: { collapse: 'daralt', expand: 'aç' },
  en: { collapse: 'collapse', expand: 'open' }
};

let counter = 0;

const narrow = () => typeof matchMedia === 'function' && matchMedia(NARROW_QUERY).matches;

function readCollapsed(key) {
  try { return typeof localStorage !== 'undefined' && localStorage.getItem(STORE_PREFIX + key) === 'collapsed'; } catch { return false; }
}
function writeCollapsed(key, value) {
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(STORE_PREFIX + key, value ? 'collapsed' : 'open'); } catch { /* storage off: keep it for this visit */ }
}

/** Text of the pressed or selected item in the body, if the DOM can be searched. */
function pressedLabel(body) {
  if (typeof body.querySelector !== 'function') return '';
  const item = body.querySelector('[aria-pressed=true], [aria-selected=true], [aria-current=true], [aria-current=page]');
  return item?.textContent?.trim() || '';
}

/**
 * Make `list` collapsible: it gets a toggle and a body; its items (now and later) go in `body`.
 * @param {Document} doc
 * @param {HTMLElement} list the list's own element (nav), which keeps its class and attributes
 * @param {{ key: string, label: { tr: string, en: string }, getLang: () => string,
 *   current?: () => string }} options key: storage name, distinct per list; label: what the list holds;
 *   current: name of the chosen item (default: the pressed or selected button in the body)
 * @returns {{ body: HTMLElement, toggle: HTMLButtonElement, render: () => void,
 *   setCollapsed: (value: boolean) => void, isCollapsed: () => boolean }}
 */
export function makeCollapsibleList(doc, list, { key, label, getLang, current = null }) {
  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.className = 'sublist-toggle';
  toggle.setAttribute('data-sublist-toggle', '');
  const icon = doc.createElement('span');
  icon.className = 'sublist-icon';
  icon.setAttribute('aria-hidden', 'true');
  const name = doc.createElement('span');
  name.className = 'sublist-name';
  const chosen = doc.createElement('span');
  chosen.className = 'sublist-current';
  toggle.append(icon, name, chosen);
  const body = doc.createElement('div');
  body.className = 'sublist-body';
  const id = `sublist-${key}-${++counter}`;
  body.id = id;
  body.setAttribute('id', id);
  toggle.setAttribute('aria-controls', id);
  list.setAttribute('data-sublist', key);
  // Items already in the list move into the body.
  const existing = [...(list.children || [])];
  if (existing.length) list.replaceChildren();
  body.append(...existing);
  list.append(toggle, body);

  let collapsed = narrow() || readCollapsed(key);
  const chosenText = () => (current ? current() : pressedLabel(body)) || '';

  function render() {
    const lang = getLang() === 'en' ? 'en' : 'tr';
    const listName = label[lang];
    const item = collapsed ? chosenText() : '';
    list.setAttribute('data-sublist-collapsed', String(collapsed));
    toggle.setAttribute('aria-expanded', String(!collapsed));
    const action = `${listName}: ${collapsed ? TEXT[lang].expand : TEXT[lang].collapse}`;
    toggle.setAttribute('aria-label', item ? `${action} (${item})` : action);
    toggle.title = action;
    name.textContent = listName;
    chosen.textContent = item;
    chosen.hidden = !item;
    body.hidden = collapsed;
  }

  function setCollapsed(value) {
    if (collapsed === Boolean(value)) return;
    collapsed = Boolean(value);
    if (!narrow()) writeCollapsed(key, collapsed);
    render();
    // Canvases and charts that size from their box re-measure once the column changed width.
    if (typeof window !== 'undefined' && typeof Event === 'function') window.dispatchEvent(new Event('resize'));
  }

  toggle.addEventListener('click', () => setCollapsed(!collapsed));
  // On a phone a choice folds the list again (the item's own listener ran first).
  body.addEventListener('click', (event) => {
    if (!narrow() || !event.target?.closest?.('button, a')) return;
    setCollapsed(true);
  });
  // The panels render the items (text, pressed state) on their own schedule: follow them.
  if (typeof MutationObserver === 'function' && typeof body.querySelector === 'function') {
    new MutationObserver(() => { if (collapsed) render(); })
      .observe(body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected', 'aria-current'] });
  }
  render();
  return { body, toggle, render, setCollapsed, isCollapsed: () => collapsed };
}
