// Bedside tab of the physical examination: a standing body figure whose
// stations (head to feet) are buttons, a keyboard reachable station list, and
// the signs of the chosen station for the current lesion: what is present, and
// what to look for that is not there. The data is exam-stations-data.js; this
// file is DOM and SVG only.

import './exam-body-map.css';
import { FINDINGS, FINDING_IDS } from './exam-findings.js';
import { EXAM_DATA_LABEL } from './exam-parameters.js';
import { STATIONS, STATION_IDS, stationFindings } from './exam-stations-data.js';

export const BODY_TEXT = Object.freeze({
  tr: {
    tab: 'Yatak başı', lesion: 'Lezyon', figure: 'Vücut haritası: muayene istasyonları', stations: 'İstasyonlar',
    present: 'Bu lezyonda beklenen bulgular', absent: 'Arayın; bu lezyonda beklenmez', none: 'Bu istasyonda beklenen bulgu yok.',
    chest: 'Oskültasyona geç', count: n => `${n} bulgu`,
    hill: e => `Örnek: brakiyal ${e.brachial}, popliteal ${e.popliteal} mmHg (fark ${e.difference})`,
    pulsus_paradoxus: e => `Örnek: ekspiryum ${e.expiration}, inspiryum ${e.inspiration} mmHg (düşüş ${e.fall})`,
    note: 'Bulgular ders kitabı tablosudur; duyarlılıkları değişkendir ve uzman onayı beklemektedir. Sayısal örnekler modelin kan basıncından hesaplanır.'
  },
  en: {
    tab: 'Bedside', lesion: 'Lesion', figure: 'Body map: examination stations', stations: 'Stations',
    present: 'Signs expected with this lesion', absent: 'Look for it; not expected with this lesion', none: 'No sign is expected at this station.',
    chest: 'Go to auscultation', count: n => `${n} ${n === 1 ? 'sign' : 'signs'}`,
    hill: e => `Example: brachial ${e.brachial}, popliteal ${e.popliteal} mmHg (difference ${e.difference})`,
    pulsus_paradoxus: e => `Example: expiration ${e.expiration}, inspiration ${e.inspiration} mmHg (fall ${e.fall})`,
    note: 'The signs are the textbook table; their sensitivity varies and expert review is pending. Numeric examples are computed from the model blood pressure.'
  }
});

// Station buttons on the figure, in percent of its box (viewBox 200 x 430).
const SPOTS = Object.freeze({
  head: [50, 8], neck: [50, 17.5], chest: [50, 29], abdomen: [50, 42], hands: [11, 57], groin: [43, 53.5], legs: [41, 80]
});

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
};
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
const normLang = lang => (lang === 'en' ? 'en' : 'tr');

function buildFigure() {
  const root = svg('svg', { viewBox: '0 0 200 430', 'aria-hidden': 'true', focusable: 'false' });
  const limb = (d, width) => [svg('path', { d, class: 'body-limb-edge', 'stroke-width': width + 2.4 }), svg('path', { d, class: 'body-limb', 'stroke-width': width })];
  root.append(
    ...limb('M64 96 Q40 104 36 160 L26 232', 17), ...limb('M136 96 Q160 104 164 160 L174 232', 17),
    ...limb('M84 236 L80 396', 27), ...limb('M116 236 L120 396', 27),
    svg('ellipse', { cx: 24, cy: 243, rx: 9, ry: 12, class: 'body-skin' }), svg('ellipse', { cx: 176, cy: 243, rx: 9, ry: 12, class: 'body-skin' }),
    svg('ellipse', { cx: 76, cy: 410, rx: 15, ry: 8, class: 'body-skin' }), svg('ellipse', { cx: 124, cy: 410, rx: 15, ry: 8, class: 'body-skin' }),
    svg('rect', { x: 89, y: 60, width: 22, height: 26, rx: 6, class: 'body-skin' }),
    svg('path', { d: 'M58 92 Q100 76 142 92 L134 206 Q100 216 66 206 Z', class: 'body-skin' }),
    svg('path', { d: 'M66 204 Q100 214 134 204 L138 262 L104 262 L100 240 L96 262 L62 262 Z', class: 'body-shorts' }),
    svg('path', { d: 'M103 118 q10 -9 17 0 q5 8 -15 24 q-14 -12 -12 -22 q3 -8 10 -2 Z', class: 'body-heart' }),
    svg('ellipse', { cx: 100, cy: 38, rx: 25, ry: 29, class: 'body-skin' }),
    svg('path', { d: 'M75 34 Q76 6 100 8 Q124 6 125 34 Q112 18 100 20 Q88 18 75 34 Z', class: 'body-hair' }),
    svg('path', { d: 'M89 38 h6 M105 38 h6 M93 52 q7 5 14 0', class: 'body-face' }));
  return root;
}

/**
 * @param {HTMLElement} mount
 * @param {{ lang?: 'tr'|'en', station?: string, onLesion?: (lesionId: string) => void, onChest?: () => void }} [options]
 *   onLesion: another lesion was chosen in the tab's own list; onChest: the chest station asks for the auscultation tab
 */
export function createBodyMap(mount, options = {}) {
  let lang = normLang(options.lang), st = null, shown = '', concealed = false;
  let stationId = STATIONS[options.station] ? options.station : 'neck';
  const root = el('section', 'body-map');
  const head = el('div', 'body-map-head');
  const lesionLabel = el('label');
  const lesionName = el('span');
  const select = el('select', 'body-map-select');
  lesionLabel.append(lesionName, select);
  head.append(lesionLabel);
  const main = el('div', 'body-map-main');
  const figure = el('div', 'body-map-figure');
  figure.setAttribute('role', 'group');
  figure.append(buildFigure());
  const detail = el('div', 'body-map-detail');
  detail.setAttribute('aria-live', 'polite');
  const list = el('ul', 'body-map-list');
  const title = el('h4');
  const presentTitle = el('h5'), presentList = el('ul', 'body-map-signs');
  const absentTitle = el('h5'), absentList = el('ul', 'body-map-signs is-absent');
  const empty = el('p', 'body-map-empty');
  const chest = el('button', 'body-map-chest');
  chest.type = 'button';
  const note = el('p', 'body-map-note'), label = el('p', 'body-map-note');
  detail.append(list, title, presentTitle, presentList, empty, absentTitle, absentList, chest, note, label);
  main.append(figure, detail);
  root.append(head, main);
  mount.append(root);

  const stationButton = (id, index, onFigure) => {
    const b = el('button', onFigure ? 'body-station' : '');
    b.type = 'button';
    b.dataset.station = id;
    if (onFigure) {
      b.textContent = String(index + 1);
      b.style.left = `${SPOTS[id][0]}%`;
      b.style.top = `${SPOTS[id][1]}%`;
    }
    b.addEventListener('click', () => { stationId = id; shown = ''; render(); });
    return b;
  };
  const spots = STATION_IDS.map((id, i) => stationButton(id, i, true));
  figure.append(...spots);
  const chips = STATION_IDS.map((id, i) => stationButton(id, i, false));
  list.append(...chips.map(chip => { const li = el('li'); li.append(chip); return li; }));
  select.addEventListener('change', () => options.onLesion?.(select.value));
  chest.addEventListener('click', () => options.onChest?.());

  function signItem(item, T) {
    const li = el('li');
    li.dataset.sign = item.id;
    li.append(el('b', '', item.label[lang]), document.createTextNode(item.how[lang]));
    if (item.example && T[item.id]) li.append(el('span', 'example', T[item.id](item.example)));
    return li;
  }

  function render() {
    if (!st) return;
    const key = `${lang}|${stationId}|${concealed}`;
    if (key === shown.key && st === shown.st) return;
    shown = { key, st };
    const T = BODY_TEXT[lang];
    root.lang = lang;
    lesionName.textContent = T.lesion;
    figure.setAttribute('aria-label', T.figure);
    list.setAttribute('aria-label', T.stations);
    // Test yourself: the lesion list would name the hidden lesion, so it leaves the document.
    head.hidden = concealed;
    const listKey = concealed ? 'concealed' : lang;
    if (select.dataset.lang !== listKey) {
      select.replaceChildren(...(concealed ? [] : FINDING_IDS.map(id => { const o = el('option', '', FINDINGS[id].label[lang]); o.value = id; return o; })));
      select.dataset.lang = listKey;
    }
    if (!concealed) select.value = st.input.lesionId;
    STATION_IDS.forEach((id, i) => {
      const count = stationFindings(st, id).present.length, on = id === stationId;
      const name = STATIONS[id].label[lang];
      for (const b of [spots[i], chips[i]]) b.setAttribute('aria-pressed', String(on));
      spots[i].classList.toggle('has-signs', count > 0);
      spots[i].setAttribute('aria-label', `${name}: ${T.count(count)}`);
      const countEl = el('span', 'count', String(count));
      chips[i].replaceChildren(document.createTextNode(`${i + 1}. ${name}`), countEl);
      chips[i].setAttribute('aria-label', `${name}: ${T.count(count)}`);
    });
    const found = stationFindings(st, stationId);
    title.textContent = STATIONS[stationId].label[lang];
    presentTitle.textContent = T.present;
    absentTitle.textContent = T.absent;
    presentList.replaceChildren(...found.present.map(item => signItem(item, T)));
    absentList.replaceChildren(...found.absent.map(item => signItem(item, T)));
    presentTitle.hidden = presentList.hidden = !found.present.length;
    empty.textContent = T.none;
    empty.hidden = Boolean(found.present.length);
    absentTitle.hidden = absentList.hidden = !found.absent.length;
    chest.textContent = T.chest;
    chest.hidden = stationId !== 'chest' || !options.onChest;
    note.textContent = T.note;
    label.textContent = EXAM_DATA_LABEL[lang];
  }

  return {
    element: root,
    /** Show an examination state (exam-state.js); redraws only when the state, the station or the language changes. */
    /** @param {{ concealed?: boolean }} [view] concealed: do not show which lesion this is (test yourself) */
    update(next, nextLang = lang, view = {}) { st = next; lang = normLang(nextLang); concealed = Boolean(view.concealed); render(); },
    setStation(id) { if (STATIONS[id]) { stationId = id; render(); } return stationId; },
    getStation: () => stationId
  };
}
