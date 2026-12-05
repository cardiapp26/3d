import { createSvtRecordings, STD_EPS_EXAMPLE_GROUPS } from './svt-dx-recordings.js';

/*
 * Temel EPS tab (#/stdeps): the worked strips of a standard EP study that are
 * not tachycardia content: baseline intervals (PA, AH, HV, PR), sinus node
 * recovery (SNRT, cSNRT) and sinoatrial conduction (SACT), the level of AV
 * block (intranodal, intra-Hisian, infra-Hisian) and the gap phenomenon.
 * Entrainment PPI-TCL and the corrected PPI stay in the SVT tab, where they
 * separate AVNRT from septal AVRT.
 */

export const STD_EPS_TEXT = Object.freeze({
  tr: {
    tab: 'Temel EPS',
    heading: 'Temel EPS ve ileti blokları',
    intro: 'Standart bir EPS\'nin ölçümleri: bazal aralıklar (PA, AH, HV, PR), sinüs düğümü toparlanma süresi ve sinoatriyal iletim, AV bloğun düzeyi ve gap fenomeni. Bir örnek seçin, kaliperle ölçün ve ladder diyagramında iletiyi izleyin.',
    note: 'Sentetik öğretim kayıtları; ölçüm içindir. Burada SNRT, sinüs nodu toparlanma süresidir; sinüs nodu reentran taşikardisi değildir. Entrainment PPI / TCL ve düzeltilmiş PPI örnekleri SVT algoritması bölümündeki manevralar arasındadır.'
  },
  en: {
    tab: 'Standard EPS',
    heading: 'Standard EPS and conduction blocks',
    intro: 'Measurements of a standard EP study: baseline intervals (PA, AH, HV, PR), sinus node recovery time and sinoatrial conduction, the level of AV block and the gap phenomenon. Pick an example, measure it with the calipers and follow conduction on the ladder diagram.',
    note: 'Synthetic teaching recordings for measurement. SNRT here means sinus node recovery time, not sinus node reentrant tachycardia. The entrainment PPI / TCL and corrected PPI examples are among the maneuvers of the SVT algorithm section.'
  }
});

export function createStdEpsPanel(doc, { getLang = () => 'tr' } = {}) {
  const el = (tag, cls, attrs = {}) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const L = () => (getLang() === 'en' ? 'en' : 'tr');
  const root = el('section', 'svt std-eps', { 'data-std-eps': '' });
  root.hidden = true;
  const heading = el('h3', 'amap-title');
  const intro = el('p', 'amap-note');
  const recordings = createSvtRecordings(doc, L, {
    groups: STD_EPS_EXAMPLE_GROUPS,
    prefix: 'stdeps',
    note: { tr: STD_EPS_TEXT.tr.note, en: STD_EPS_TEXT.en.note }
  });
  root.append(heading, intro, recordings.element);
  let active = false;

  function render() {
    const t = STD_EPS_TEXT[L()];
    heading.textContent = t.heading;
    intro.textContent = t.intro;
    recordings.render();
  }

  return {
    element: root,
    render,
    recordings,
    setActive(flag) { active = Boolean(flag); root.hidden = !active; recordings.setActive(active); if (active) render(); }
  };
}
