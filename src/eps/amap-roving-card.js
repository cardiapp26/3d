import { ROVING, rovingSite, judgeSite } from './amap-model.js';
import { AMAP_TEXT } from './amap-text.js';

/*
 * Roving catheter card of the Mapping tab (Handbook 8.4B, Fig 8.4b): four
 * candidate sites of the focal right atrial scenario, each drawn as the
 * surface P (reference), Map D, Map P and Uni around the P onset, and a
 * choice of the ablation site graded by the site selection rule
 * (amap-model.js judgeSite). The site description is shown only after the
 * choice, so the traces are read first. Schematic waveforms, not recordings.
 */

const NS = 'http://www.w3.org/2000/svg';
const FROM = -60, TO = 90;                       // ms around the P onset
const ROWS = ['ref', 'mapD', 'mapP', 'uni'];
const ROW_H = 34, COL_W = 190, LABEL_W = 46;
const COLOURS = { ref: '#8fdc9f', mapD: '#b99bff', mapP: '#d8b4fe', uni: '#d8c7ff' };
const LABELS = { ref: 'II', mapD: 'Map D', mapP: 'Map P', uni: 'Uni' };

const g = (u, c, s) => Math.exp(-(((u - c) / s) ** 2));
// Sharp bipolar spike near its onset t0 (smaller with poor contact).
const bipolar = (t, t0, amp) => amp * (g(t - t0, 1, 2.5) - 0.75 * g(t - t0, 6, 3));
// Unipolar: QS (steep downstroke, slow return), rS (small positive while the wave approaches), cavity (shallow, slurred).
function unipolar(t, t0, kind) {
  const u = t - t0;
  if (kind === 'cavity') return -0.35 * g(u, 22, 18);
  const qs = u < 0 ? 0 : u < 4 ? -0.9 * (u / 4) : -0.9 * Math.exp(-(u - 4) / 18);
  return kind === 'rS' ? qs + 0.3 * g(u, -5, 3) : qs;
}
// Surface P from its onset at 0: positive for the tachycardia, a different (negative) P for the catheter-induced beat.
const pWave = (t, kind) => (kind === 'catheter' ? -0.45 : 0.5) * g(t, 38, 16) * (t > -10 ? 1 : 0);

function sample(row, beat, contact, t) {
  if (row === 'ref') return pWave(t, beat.kind);
  if (row === 'mapD') return bipolar(t, beat.mapD, contact === 'poor' ? 0.5 : 1);
  if (row === 'mapP') return bipolar(t, beat.mapP, contact === 'poor' ? 0.45 : 0.8);
  return unipolar(t, beat.mapD, beat.uni);
}

function beatSvg(doc, beat, contact, withLabels) {
  const w = COL_W + (withLabels ? LABEL_W : 0), h = ROW_H * ROWS.length + 6, x0 = withLabels ? LABEL_W : 0;
  const svg = doc.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.setAttribute('width', String(w)); svg.setAttribute('height', String(h));
  const x = (t) => x0 + ((t - FROM) / (TO - FROM)) * COL_W;
  const add = (tag, attrs, text) => { const n = doc.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); if (text) n.textContent = text; svg.append(n); return n; };
  add('line', { x1: x(0), x2: x(0), y1: 0, y2: h, stroke: '#f87171', 'stroke-dasharray': '3 3', 'stroke-width': 1 });
  ROWS.forEach((row, i) => {
    const mid = i * ROW_H + ROW_H / 2 + 3;
    const points = [];
    for (let t = FROM; t <= TO; t += 1) points.push(`${x(t).toFixed(1)},${(mid - sample(row, beat, contact, t) * ROW_H * 0.42).toFixed(1)}`);
    add('polyline', { points: points.join(' '), fill: 'none', stroke: COLOURS[row], 'stroke-width': 1.4, 'data-amap-trace': row });
    if (withLabels) add('text', { x: 2, y: mid + 4, fill: '#9fabc7', 'font-size': 10, 'font-family': 'ui-monospace, monospace' }, LABELS[row]);
  });
  return svg;
}

export function createRovingCard(doc, getLang, { onChange = () => {} } = {}) {
  const el = (tag, cls, attrs = {}) => { const n = doc.createElement(tag); if (cls) n.className = cls; for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
  const T = () => AMAP_TEXT[getLang() === 'en' ? 'en' : 'tr'].roving;
  const state = { site: ROVING.sites[0].id, chosen: false };
  const root = el('section', 'basics-card amap-roving', { 'data-amap-roving': '' });
  const title = el('h4'), intro = el('p', 'amap-note'), sites = el('div', 'amap-toggles');
  const traces = el('div', 'amap-roving-traces', { 'data-amap-traces': '' });
  traces.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;overflow-x:auto';
  const measure = el('p', 'amap-note', { 'data-amap-site-measure': '' });
  const choose = el('button', 'amap-toggle', { type: 'button', 'data-amap-choose': '' });
  const verdict = el('div', 'amap-verdict', { 'data-amap-site-verdict': '', 'aria-live': 'polite' });
  const rf = el('p', 'amap-note'), source = el('p', 'amap-source');
  const buttons = ROVING.sites.map(({ id }) => {
    const b = el('button', 'amap-toggle', { type: 'button', 'data-amap-site': id });
    b.addEventListener('click', () => { Object.assign(state, { site: id, chosen: false }); render(); onChange(); });
    return b;
  });
  sites.append(...buttons);
  choose.addEventListener('click', () => { state.chosen = true; render(); });
  root.append(title, intro, sites, traces, measure, choose, verdict, rf, source);

  const sign = (v) => (v > 0 ? `+${v}` : String(v));
  function renderVerdict(t) {
    verdict.hidden = !state.chosen;
    if (!state.chosen) { verdict.replaceChildren(); delete verdict.dataset.grade; return; }
    const j = judgeSite(state.site);
    verdict.dataset.grade = j.correct ? 'correct' : 'incorrect';
    verdict.dataset.level = j.correct ? 'good' : 'poor';
    const head = el('p'); head.textContent = j.correct ? t.correct : t.wrong;
    const list = el('ul');
    for (const [k, ok] of Object.entries(j.checks)) {
      const li = el('li', '', { 'data-amap-check': k, 'data-ok': String(ok) });
      li.textContent = `${ok ? '✓' : '✗'} ${t.checks[k]}`;
      list.append(li);
    }
    const why = el('p', '', { 'data-amap-site-note': '' }); why.textContent = t.sites[state.site];
    verdict.replaceChildren(head, list, why);
  }

  function render() {
    const t = T(), site = rovingSite(state.site);
    title.textContent = t.title; intro.textContent = t.intro;
    buttons.forEach((b) => { b.textContent = t.site(b.dataset.amapSite); b.setAttribute('aria-pressed', String(b.dataset.amapSite === state.site)); });
    traces.replaceChildren(...site.beats.map((beat, i) => {
      const fig = el('figure', '', { 'data-amap-beat': beat.kind });
      fig.style.margin = '0';
      const cap = el('figcaption', 'amap-note');
      cap.textContent = beat.kind === 'catheter' ? t.beat.catheter(beat.coupling) : t.beat.tachycardia(beat.coupling);
      fig.append(beatSvg(doc, beat, site.contact, i === 0), cap);
      return fig;
    }));
    const b = site.beats[0];
    measure.textContent = `${t.reference}: 0 ms · ${t.measure(sign(b.mapD), sign(b.mapP), t.uni[b.uni])}`;
    choose.textContent = t.choose;
    rf.textContent = t.rf; source.textContent = t.source;
    renderVerdict(t);
  }
  return { element: root, render, selected: () => state.site, getState: () => ({ ...state }), set(patch) { Object.assign(state, patch); render(); } };
}
