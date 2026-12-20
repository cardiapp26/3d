// Shell texts of the CIED page (cardiac implantable electronic devices: page title, language
// switch, shortcut hint, site notice), the language choice (?lang= in the address, else the
// choice shared with the other pages) and the section named in the address hash (#/csp, with an
// optional query: #/followup?case=pm-003).

export const LANGS = Object.freeze(['tr', 'en']);

export const APP_TEXT = Object.freeze({
  tr: {
    title: 'CIED: Kalp pili ve cihaz laboratuvarı',
    langLabel: 'Dil',
    shortcuts: 'Boşluk: dondur / devam',
    disclaimer: 'Bilgilendirme ve eğitim amaçlıdır. Kayıtlar, eğriler ve sayısal değerler öğretim için tasarlanmış sentetik verilerdir; tanı, implantasyon veya programlama kararında kullanılmaz. Klinik bilgi için uzman hekime ve doğrulanmış kaynaklara başvurun.'
  },
  en: {
    title: 'CIED: Pacemaker and device laboratory',
    langLabel: 'Language',
    shortcuts: 'Space: freeze / resume',
    disclaimer: 'For information and teaching only. Recordings, curves and values are synthetic teaching data designed for learning; do not use them for diagnosis, implantation or programming decisions. For clinical information, consult a specialist and verified sources.'
  }
});

/** Language from the query string, else the fallback (the shared choice), else Turkish. */
export function resolveLang(search = '', fallback = null) {
  const query = new URLSearchParams(search).get('lang');
  if (LANGS.includes(query)) return query;
  return LANGS.includes(fallback) ? fallback : 'tr';
}

/** Section named in the address (#/csp, #/followup?case=pm-003); the first section by default. */
export function viewFromHash(hash = '', views = []) {
  const id = String(hash).replace(/^#\/?/, '').split('?')[0];
  return views.includes(id) ? id : views[0];
}

/** Query of the address hash (#/followup?case=pm-003 gives case=pm-003); empty when there is none. */
export function paramsFromHash(hash = '') {
  const text = String(hash);
  const at = text.indexOf('?');
  return new URLSearchParams(at < 0 ? '' : text.slice(at + 1));
}
