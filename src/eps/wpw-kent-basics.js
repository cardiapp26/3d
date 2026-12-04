import { KENT_TYPES, KENT_PROFILES, kentTypeForSite } from './wpw-loc-model.js';
import { WPW_LOC_TEXT } from './wpw-loc-text.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const s = (doc, tag, attrs = {}, text) => {
  const n = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  if (text !== undefined) n.textContent = text;
  return n;
};

function arrowLine(doc, x1, y1, x2, y2, cls, head = 4.6) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, px = -uy, py = ux;
  const bx = x2 - ux * head * 1.45, by = y2 - uy * head * 1.45;
  const w = head * 0.82;
  const g = s(doc, 'g', { class: cls });
  g.append(
    s(doc, 'line', { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: (x2 - ux * 2).toFixed(1), y2: (y2 - uy * 2).toFixed(1) }),
    s(doc, 'polygon', { points: `${x2.toFixed(1)},${y2.toFixed(1)} ${(bx + px * w).toFixed(1)},${(by + py * w).toFixed(1)} ${(bx - px * w).toFixed(1)},${(by - py * w).toFixed(1)}` })
  );
  return g;
}

function starPath(cx, cy, rOuter = 6, rInner = 2.6) {
  const pts = [];
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? rOuter : rInner;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
}

// Biventricular cross-section: thin crescent RV on left, IVS under AV node, thick LV on right.
const MYOCARDIUM_PATH = [
  'M26 92 Q42 136 92 136',
  'Q154 132 148 76',
  'Q144 46 122 48',
  'Q133 76 128 102',
  'Q120 124 98 123',
  'Q94 96 84 69',
  'Q77 65 72 71',
  'Q80 96 83 121',
  'Q52 122 33 89',
  'Q28 87 26 92 Z'
].join(' ');

export function renderKentCrossSection(doc, svg, typeId, lang) {
  const t = WPW_LOC_TEXT[lang].basics;
  const info = t.types[typeId];
  const lbl = t.svg;
  svg.replaceChildren(
    s(doc, 'title', {}, `${info.name} · ${info.v1}`),
    // Sinus node + atrial conduction to AV node
    s(doc, 'path', { d: starPath(24, 24, 5.8, 2.5), class: 'wpwk-sa' }),
    s(doc, 'text', { x: 34, y: 20, class: 'wpwk-micro' }, lbl.sa),
    arrowLine(doc, 29, 28, 67, 52, 'wpwk-cond'),
    // Biventricular cross-section & AV node
    s(doc, 'path', { d: MYOCARDIUM_PATH, class: 'wpwk-myo' }),
    s(doc, 'circle', { cx: 75, cy: 57, r: 6.5, class: 'wpwk-avn' }),
    s(doc, 'text', { x: 75, y: 46, class: 'wpwk-micro wpwk-center' }, lbl.av),
    s(doc, 'text', { x: 56, y: 106, class: 'wpwk-chamber' }, lbl.rv),
    s(doc, 'text', { x: 108, y: 80, class: 'wpwk-chamber' }, lbl.lv),
    // V1 chest electrode looking from right anterior
    s(doc, 'circle', { cx: 19, cy: 127, r: 8.5, class: 'wpwk-v1-node' }),
    s(doc, 'text', { x: 19, y: 130, class: 'wpwk-v1-text' }, lbl.v1),
    s(doc, 'path', { d: 'M29 119 Q34 125 30 133', class: 'wpwk-v1-cone' })
  );

  if (typeId === 'normal') {
    svg.append(
      s(doc, 'path', { d: 'M77 64 L84 94 M81 80 L68 112 M83 86 L102 117 L122 104', class: 'wpwk-hps' }),
      arrowLine(doc, 88, 84, 71, 90, 'wpwk-vec-blue', 4.2),
      arrowLine(doc, 91, 99, 74, 105, 'wpwk-vec-blue', 4.2),
      arrowLine(doc, 108, 108, 141, 91, 'wpwk-vec-blue-strong', 5.2)
    );
  } else if (typeId === 'typeA') {
    svg.append(
      s(doc, 'path', { d: 'M77 64 L83 92', class: 'wpwk-hps' }),
      // Atrial path + left free-wall Kent bundle onto muscular mitral margin
      s(doc, 'path', { d: 'M30 23 Q92 8 129 46', class: 'wpwk-kent-atrial' }),
      s(doc, 'line', { x1: 125, y1: 45, x2: 132, y2: 59, class: 'wpwk-kent-bridge' }),
      s(doc, 'line', { x1: 130, y1: 43, x2: 137, y2: 57, class: 'wpwk-kent-bridge' }),
      // Excitation spreading along LV wall anteriorly & rightward toward V1
      s(doc, 'path', { d: 'M136 60 Q142 90 124 118 Q106 132 82 130', class: 'wpwk-kent-wave' }),
      arrowLine(doc, 134, 93, 100, 111, 'wpwk-vec-red', 4.8),
      arrowLine(doc, 114, 124, 76, 128, 'wpwk-vec-red', 4.8)
    );
  } else if (typeId === 'typeB') {
    svg.append(
      // Normal AV-His-Purkinje activating LV leftward away from V1
      s(doc, 'path', { d: 'M77 64 L88 112 Q108 124 126 100', class: 'wpwk-hps' }),
      arrowLine(doc, 108, 114, 136, 96, 'wpwk-vec-blue', 4.6),
      // Right free-wall Kent bundle
      s(doc, 'path', { d: 'M26 30 Q34 55 41 76', class: 'wpwk-kent-atrial' }),
      s(doc, 'line', { x1: 37, y1: 76, x2: 43, y2: 91, class: 'wpwk-kent-bridge' }),
      s(doc, 'line', { x1: 42, y1: 74, x2: 48, y2: 89, class: 'wpwk-kent-bridge' }),
      // Local RV pre-excitation wave toward RV apex
      s(doc, 'path', { d: 'M36 94 Q50 118 78 129', class: 'wpwk-kent-wave' }),
      arrowLine(doc, 42, 102, 74, 126, 'wpwk-vec-red', 4.5)
    );
  } else if (typeId === 'typeC') {
    svg.append(
      s(doc, 'path', { d: 'M77 64 L81 78', class: 'wpwk-hps' }),
      // Rigid fibrous 10-12-2 marker on anteromedial mitral margin (no Kent here)
      s(doc, 'path', { d: 'M96 55 Q110 47 122 49', class: 'wpwk-fibrous-cap' }),
      s(doc, 'text', { x: 118, y: 39, class: 'wpwk-fibrous-tag' }, lbl.noKent),
      // Septal Kent bundle on the RV side of the interventricular septum
      s(doc, 'path', { d: 'M28 29 Q50 53 67 76', class: 'wpwk-kent-atrial' }),
      s(doc, 'line', { x1: 65, y1: 76, x2: 72, y2: 92, class: 'wpwk-kent-bridge' }),
      s(doc, 'line', { x1: 70, y1: 74, x2: 77, y2: 90, class: 'wpwk-kent-bridge' }),
      // Right-to-left transseptal vectors directly away from V1 -> negative delta = QS
      arrowLine(doc, 73, 86, 95, 81, 'wpwk-vec-red', 4.6),
      arrowLine(doc, 76, 102, 99, 97, 'wpwk-vec-red', 4.6),
      s(doc, 'path', { d: 'M86 116 Q106 130 132 106', class: 'wpwk-kent-wave' }),
      arrowLine(doc, 112, 122, 136, 102, 'wpwk-vec-red', 4.4)
    );
  }

  // V1 ECG waveform strip beneath the cross-section
  svg.append(s(doc, 'line', { x1: 14, y1: 168, x2: 166, y2: 168, class: 'wpwv-baseline' }));
  if (typeId === 'normal') {
    svg.append(
      s(doc, 'path', { d: 'M18 168 L30 168 Q36 161 42 168 L58 168 L63 159 L70 187 L76 168 L96 168 Q108 159 120 168 L158 168', class: 'wpwk-ecg-blue', 'data-wpw-kent-v1': 'rS' }),
      s(doc, 'text', { x: 146, y: 158, class: 'wpwk-ecg-tag' }, 'rS')
    );
  } else if (typeId === 'typeA') {
    svg.append(
      s(doc, 'path', { d: 'M18 168 L30 168 Q36 161 42 168 L49 168 L64 154 L74 139 L86 170 L96 168 Q110 176 124 168 L158 168', class: 'wpwk-ecg-red', 'data-wpw-kent-v1': 'R' }),
      s(doc, 'path', { d: 'M49 168 L64 154', class: 'wpwv-delta' }),
      s(doc, 'text', { x: 54, y: 151, class: 'wpwk-delta-tag' }, 'δ+'),
      s(doc, 'text', { x: 146, y: 158, class: 'wpwk-ecg-tag' }, 'R')
    );
  } else if (typeId === 'typeB') {
    svg.append(
      s(doc, 'path', { d: 'M18 168 L30 168 Q36 161 42 168 L49 168 L59 161 L71 190 L84 168 L98 168 Q112 157 126 168 L158 168', class: 'wpwk-ecg-blue', 'data-wpw-kent-v1': 'rS' }),
      s(doc, 'path', { d: 'M49 168 L59 161', class: 'wpwv-delta' }),
      s(doc, 'text', { x: 144, y: 158, class: 'wpwk-ecg-tag' }, 'rS')
    );
  } else if (typeId === 'typeC') {
    svg.append(
      s(doc, 'path', { d: 'M18 168 L30 168 Q36 161 42 168 L49 168 L64 178 L73 191 L85 168 L98 168 Q112 156 126 168 L158 168', class: 'wpwk-ecg-blue', 'data-wpw-kent-v1': 'QS' }),
      s(doc, 'path', { d: 'M49 168 L64 178', class: 'wpwv-delta' }),
      s(doc, 'text', { x: 52, y: 184, class: 'wpwk-delta-tag' }, 'δ-'),
      s(doc, 'text', { x: 144, y: 158, class: 'wpwk-ecg-tag wpwk-ecg-qs' }, 'QS')
    );
  }
}

export function renderFibrousClock(doc, svg, lang) {
  const t = WPW_LOC_TEXT[lang].basics;
  const lbl = t.svg;
  // Valve-plane schematic inside 0 0 248 154: Tricuspid (cx=80, cy=86), Mitral (cx=166, cy=86).
  svg.replaceChildren(
    s(doc, 'title', {}, t.clockTitle),
    s(doc, 'text', { x: 124, y: 17, class: 'wpwv-fibrous-label' }, t.clockCaption),
    s(doc, 'ellipse', { cx: 80, cy: 86, rx: 38, ry: 44, class: 'wpwv-ring' }),
    s(doc, 'ellipse', { cx: 166, cy: 86, rx: 38, ry: 44, class: 'wpwv-ring' }),
    s(doc, 'path', { d: 'M133.1 64 A38 44 0 0 1 198.9 64', class: 'wpwv-fibrous' }),
    // Clock numbers around Mitral annulus
    s(doc, 'text', { x: 166, y: 35, class: 'wpwk-clock-num' }, '12'),
    s(doc, 'text', { x: 126, y: 60, class: 'wpwk-clock-num' }, '10'),
    s(doc, 'text', { x: 207, y: 60, class: 'wpwk-clock-num' }, '2'),
    s(doc, 'text', { x: 166, y: 141, class: 'wpwk-clock-num' }, '6'),
    s(doc, 'text', { x: 80, y: 89, class: 'wpwk-chamber' }, lbl.tv),
    s(doc, 'text', { x: 166, y: 89, class: 'wpwk-chamber' }, lbl.mv),
    // Septal Kent bundle on RV / tricuspid septal face conducting Right -> Left
    s(doc, 'circle', { cx: 117, cy: 86, r: 5.5, class: 'wpwk-kent-dot' }),
    arrowLine(doc, 117, 86, 142, 86, 'wpwk-vec-red', 4.6),
    s(doc, 'text', { x: 123, y: 146, class: 'wpwk-micro wpwk-center' }, lbl.rToL)
  );
}

// Left AV groove cross-section after Handbook Figure 8.5a: cavity on the left, epicardium on the
// right, inside 0 0 240 160. Shapes are schematic; colours are presentation attributes so the
// section needs no stylesheet of its own.
export const GROOVE_VARIANTS = Object.freeze(['endo', 'venous', 'epi']);
const GROOVE_PATHS = Object.freeze({
  endo: 'M88 60 Q76 78 88 96',
  venous: 'M112 40 Q132 34 140 56 Q142 78 132 98',
  epi: 'M112 16 Q214 30 204 92 Q196 140 132 132'
});

export function renderAvGroove(doc, svg, variant, lang, onPick = () => {}) {
  const g = WPW_LOC_TEXT[lang].basics.groove;
  const lbl = g.labels;
  const label = (x, y, text, anchor = 'start') => s(doc, 'text', { x, y, 'text-anchor': anchor, fill: '#9fb0cd', 'font-size': 8.5, 'font-weight': 600, 'pointer-events': 'none' }, text);
  svg.replaceChildren(
    s(doc, 'title', {}, g.svgTitle),
    s(doc, 'path', { d: 'M112 12 Q182 28 188 80 Q184 126 132 106 L132 98 Q122 86 112 70 Z', fill: '#3b3416', stroke: '#a16207', 'stroke-width': 1, 'data-wpw-groove-part': 'fat' }),
    s(doc, 'path', { d: 'M84 8 L112 8 L112 66 Q106 72 96 72 L84 72 Z', fill: '#1c2b47', stroke: '#7889ab', 'stroke-width': 1.4, 'data-wpw-groove-part': 'la' }),
    s(doc, 'rect', { x: 84, y: 72, width: 26, height: 14, rx: 3, fill: '#2a2414', stroke: '#f59e0b', 'stroke-width': 1.2 }),
    s(doc, 'path', { d: 'M84 86 L118 86 Q130 92 132 104 L132 152 L84 152 Z', fill: '#16223b', stroke: '#7889ab', 'stroke-width': 1.4, 'data-wpw-groove-part': 'lv' }),
    s(doc, 'path', { d: 'M86 80 Q60 86 36 110', fill: 'none', stroke: '#cbd5e1', 'stroke-width': 3, 'stroke-linecap': 'round', 'data-wpw-groove-part': 'mv' }),
    s(doc, 'circle', { cx: 140, cy: 52, r: 12, fill: '#1e3a8a', stroke: '#60a5fa', 'stroke-width': 1.4, 'data-wpw-groove-part': 'cs' }),
    s(doc, 'circle', { cx: 152, cy: 94, r: 7, fill: '#7f1d1d', stroke: '#f87171', 'stroke-width': 1.4, 'data-wpw-groove-part': 'cx' }),
    s(doc, 'text', { x: 140, y: 55, 'text-anchor': 'middle', fill: '#e0f2fe', 'font-size': 8.5, 'font-weight': 700, 'pointer-events': 'none' }, lbl.cs),
    label(78, 30, lbl.la, 'end'), label(78, 140, lbl.lv, 'end'), label(14, 126, lbl.mv),
    label(14, 52, lbl.cavity), label(172, 76, lbl.fat, 'middle'), label(160, 114, lbl.cx, 'middle'), label(236, 152, lbl.epi, 'end')
  );
  for (const id of GROOVE_VARIANTS) {
    const on = id === variant;
    const path = s(doc, 'path', {
      d: GROOVE_PATHS[id], fill: 'none', stroke: on ? '#f43f5e' : '#fb7185', 'stroke-width': on ? 3.4 : 1.4,
      'stroke-dasharray': on ? 'none' : '3 2', opacity: on ? 1 : 0.5, 'stroke-linecap': 'round',
      cursor: 'pointer', 'data-wpw-groove-path': id, 'data-selected': String(on)
    });
    // A wider transparent stroke over each pathway makes the thin line easy to click.
    const hit = s(doc, 'path', { d: GROOVE_PATHS[id], fill: 'none', stroke: 'transparent', 'stroke-width': 10, 'pointer-events': 'stroke', cursor: 'pointer' });
    path.addEventListener('click', () => onPick(id));
    hit.addEventListener('click', () => onPick(id));
    svg.append(path, hit);
  }
}

function createGrooveSection(doc, el) {
  const row = el('div', 'wpw-kent-anatomy', { 'data-wpw-groove': '' });
  const col = el('div', 'wpw-kent-bullets');
  const title = el('strong');
  const intro = el('p', 'amap-note');
  const picks = el('div', 'wpw-kent-actions');
  const buttons = new Map(GROOVE_VARIANTS.map((id) => [id, el('button', 'amap-toggle', { type: 'button', 'data-wpw-groove-variant': id })]));
  picks.append(...buttons.values());
  const detail = el('p', 'svt-verdict', { 'data-wpw-groove-detail': '', role: 'status' });
  const accessTitle = el('strong');
  const access = el('ul', 'basics-lines', { 'data-wpw-groove-access': '' });
  const source = el('p', 'amap-source');
  col.append(title, intro, picks, detail, accessTitle, access, source);
  const card = el('div', 'wpw-kent-clock-card');
  const svgTitle = el('strong');
  const svg = s(doc, 'svg', { viewBox: '0 0 240 160', class: 'wpw-kent-clock-svg', role: 'img', 'data-wpw-groove-svg': '' });
  card.append(svgTitle, svg);
  row.append(col, card);
  let variant = 'endo';
  let lastLang = 'tr';
  const pick = (id) => { if (GROOVE_VARIANTS.includes(id)) { variant = id; render(lastLang); } };
  for (const [id, btn] of buttons) btn.addEventListener('click', () => pick(id));
  function render(lang) {
    lastLang = lang;
    const g = WPW_LOC_TEXT[lang].basics.groove;
    title.textContent = g.title;
    intro.textContent = g.intro;
    for (const [id, btn] of buttons) {
      btn.textContent = g.variants[id].name;
      btn.setAttribute('aria-pressed', String(id === variant));
    }
    detail.setAttribute('data-variant', variant);
    detail.textContent = `${g.variants[variant].name}: ${g.variants[variant].note}`;
    accessTitle.textContent = g.accessTitle;
    access.replaceChildren(...g.access.map((line) => { const li = el('li'); li.textContent = line; return li; }));
    source.textContent = g.source;
    svgTitle.textContent = g.svgTitle.split(':')[0];
    svg.setAttribute('aria-label', g.svgTitle);
    renderAvGroove(doc, svg, variant, lang, pick);
  }
  return { element: row, render, pick, getVariant: () => variant };
}

export function createKentBasics(doc, { getLang = () => 'tr', onLoadExample = () => {} } = {}) {
  const el = (tag, cls, attrs = {}) => {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    return n;
  };
  const root = el('section', 'wpw-kent-basics', { 'data-wpw-kent-basics': '' });
  const header = el('div', 'wpw-kent-header');
  const title = el('h4');
  const intro = el('p', 'amap-note');
  header.append(title, intro);

  const grid = el('div', 'wpw-kent-grid');
  const cards = new Map();
  let selected = 'typeC';

  for (const id of KENT_TYPES) {
    const btn = el('button', 'amap-toggle wpw-kent-card', { type: 'button', 'data-wpw-kent-type': id });
    const top = el('div', 'wpw-kent-card-top');
    const name = el('strong');
    const origin = el('span', 'wpw-kent-origin');
    top.append(name, origin);
    const svg = s(doc, 'svg', { viewBox: '0 0 180 198', class: 'wpw-kent-svg', 'aria-hidden': 'true' });
    const v1 = el('span', 'wpw-kent-v1');
    btn.append(top, svg, v1);
    btn.addEventListener('click', () => {
      selected = id;
      render(lastSite);
    });
    grid.append(btn);
    cards.set(id, { btn, name, origin, svg, v1 });
  }

  const detailBar = el('div', 'wpw-kent-detail-bar');
  const detailText = el('p', 'svt-verdict', { 'data-wpw-kent-detail': '', role: 'status' });
  const actions = el('div', 'wpw-kent-actions');
  const matchNote = el('span', 'amap-note', { 'data-wpw-kent-match': '' });
  const loadBtn = el('button', 'amap-toggle', { type: 'button', 'data-wpw-kent-load': '' });
  loadBtn.addEventListener('click', () => {
    onLoadExample(KENT_PROFILES[selected].exampleSite);
  });
  actions.append(loadBtn, matchNote);
  detailBar.append(detailText, actions);

  const anatomyRow = el('div', 'wpw-kent-anatomy');
  const bulletCol = el('div', 'wpw-kent-bullets');
  const bulletList = el('ul', 'basics-lines', { 'data-wpw-kent-bullets': '' });
  const clockNote = el('p', 'amap-note');
  const sourceNote = el('p', 'amap-source');
  bulletCol.append(bulletList, clockNote, sourceNote);

  const clockCard = el('div', 'wpw-kent-clock-card');
  const clockTitle = el('strong');
  const clockSvg = s(doc, 'svg', { viewBox: '0 0 248 154', class: 'wpw-kent-clock-svg', role: 'img' });
  clockCard.append(clockTitle, clockSvg);
  anatomyRow.append(bulletCol, clockCard);

  const groove = createGrooveSection(doc, el);
  root.append(header, grid, detailBar, anatomyRow, groove.element);

  let lastSite = null;
  function render(currentArrudaSite = null) {
    lastSite = currentArrudaSite;
    const lang = getLang() === 'en' ? 'en' : 'tr';
    const t = WPW_LOC_TEXT[lang].basics;
    const siteTexts = WPW_LOC_TEXT[lang].loc.sites;
    const matchedType = currentArrudaSite ? kentTypeForSite(currentArrudaSite) : null;

    title.textContent = t.title;
    intro.textContent = t.intro;
    for (const [id, parts] of cards) {
      const info = t.types[id];
      parts.name.textContent = info.name;
      parts.origin.textContent = info.origin;
      parts.v1.textContent = info.v1;
      parts.btn.setAttribute('aria-pressed', String(selected === id));
      parts.btn.setAttribute('data-matched', String(matchedType === id));
      parts.btn.setAttribute('aria-label', `${info.name} (${info.origin}) · ${info.v1}`);
      renderKentCrossSection(doc, parts.svg, id, lang);
    }

    const activeInfo = t.types[selected];
    detailText.setAttribute('data-kent-selected', selected);
    detailText.setAttribute('data-state', selected === 'normal' ? 'open' : 'single');
    detailText.textContent = `${activeInfo.name} (${activeInfo.origin}) · ${activeInfo.v1}. ${activeInfo.summary}`;

    const exSite = KENT_PROFILES[selected].exampleSite;
    loadBtn.textContent = exSite ? `${t.loadExample}: ${siteTexts[exSite].name}` : t.clearExample;
    loadBtn.setAttribute('data-example-site', exSite || 'none');

    matchNote.hidden = !currentArrudaSite;
    matchNote.setAttribute('data-matched-type', matchedType || '');
    matchNote.textContent = currentArrudaSite ? `${t.matchedPrefix} ${t.types[matchedType].name} (${siteTexts[currentArrudaSite].name})` : '';

    bulletList.replaceChildren(...t.bullets.map((line) => {
      const li = el('li');
      li.textContent = line;
      return li;
    }));
    clockTitle.textContent = t.clockTitle;
    clockNote.textContent = t.clockNote;
    sourceNote.textContent = t.source;
    clockSvg.setAttribute('aria-label', t.clockTitle);
    renderFibrousClock(doc, clockSvg, lang);
    groove.render(lang);
  }

  return {
    element: root,
    render,
    select(typeId) {
      if (KENT_TYPES.includes(typeId)) {
        selected = typeId;
        render(lastSite);
      }
    },
    getSelected: () => selected,
    selectGroove: groove.pick,
    getGrooveVariant: groove.getVariant
  };
}
