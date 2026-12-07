// EPS sections that moved to another Cardia page, so old links and bookmarks (#/csp) still open
// them. Pacemaker and device content (CSP / LBBAP) now lives on the CIED page (cied/, src/cied/).

/** Old EPS section id: its address relative to the EPS page (eps/). */
export const MOVED_SECTIONS = Object.freeze({
  csp: '../cied/#/csp'
});

/**
 * New address of a moved section named in the hash (#/csp), keeping the query (?lang=en), or null.
 * @param {string} hash
 * @param {string} [search]
 * @returns {string|null}
 */
export function movedSectionHref(hash = '', search = '') {
  const id = String(hash).replace(/^#\/?/, '');
  const target = Object.hasOwn(MOVED_SECTIONS, id) ? MOVED_SECTIONS[id] : null;
  if (!target) return null;
  const [path, fragment] = target.split('#');
  return `${path}${search || ''}#${fragment}`;
}
