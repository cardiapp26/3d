import { ENERGIES, DEPTH_TISSUES, WALL, lesion, gatingRisk, AVN, avNode, avReading, LI_BASE, LI_TARGET, impedance, impedanceReading } from './abl-bio-model.js';
import { ABL_TEXT, ABL_LINKS } from './abl-bio-text.js';
import { createBenchFrame } from './ep-bench-frame.js';
import { createBenchLab } from './ep-bench-lab.js';

/*
 * Ablation biophysics workbenches: lesion depth (PFA vs RF, scar vs healthy),
 * the AV node during PFA in the triangle of Koch, and the impedance drop
 * during RF. Logic: abl-bio-model.js. Original schematic drawings.
 */
const NS = 'http://www.w3.org/2000/svg';
const pick = (getLang) => (getLang() === 'en' ? 'en' : 'tr');
const howTitle = (lang) => (lang === 'en' ? 'How does it work?' : 'Nasıl çalışır?');

function svgMaker(doc) {
  return (tag, attrs = {}, text) => {
    const n = doc.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (text !== undefined) n.textContent = text;
    return n;
  };
}
function asChart(f, height) {
  f.figure.setAttribute('class', 'ep-bench-figure');
  f.figure.setAttribute('viewBox', `0 0 760 ${height}`);
}

export function createDepthTool(doc, getLang = () => 'tr') {
  const f = createBenchFrame(doc, 'depth');
  asChart(f, 270);
  const s = svgMaker(doc);
  const state = { energy: 'rf', tissue: 'scar', target: 5, gated: true };
  const energies = f.choices('energy', ENERGIES, (id) => { state.energy = id; render(); });
  const tissues = f.choices('tissue', DEPTH_TISSUES, (id) => { state.tissue = id; render(); });
  const gating = f.choices('gated', ['on', 'off'], (id) => { state.gated = id === 'on'; render(); });
  const target = f.range('target', (v) => { state.target = v; render(); });
  function draw(t, r) {
    const PX = 16, top = 40, X0 = 60, X1 = 700, cx = 380;
    const y = (mm) => top + mm * PX;
    const nodes = [s('title', {}, t.title),
      s('rect', { x: X0, y: top, width: X1 - X0, height: WALL * PX, class: 'abl-wall' })];
    if (state.tissue === 'scar') nodes.push(s('rect', { x: X0, y: top, width: X1 - X0, height: 8 * PX, class: 'abl-scar' }), s('text', { x: X0 + 8, y: top + 18, class: 'abl-label' }, t.labels.scar));
    nodes.push(s('ellipse', { cx, cy: y(state.target), rx: 34, ry: 7, class: 'abl-bundle', 'data-depth-bundle': String(state.target) }),
      s('text', { x: cx + 44, y: y(state.target) + 4, class: 'abl-label' }, t.labels.bundle));
    const half = (r.width / 2) * PX;
    for (const [mm, cls] of [[r.mean + r.sd, 'abl-lesion-sd'], [Math.max(0.5, r.mean - r.sd), 'abl-lesion-sd'], [r.mean, 'abl-lesion']]) {
      nodes.push(s('path', { d: `M${cx - half} ${top} A${half} ${mm * PX} 0 0 0 ${cx + half} ${top} Z`, class: cls }));
    }
    nodes.push(s('line', { x1: X0 - 10, x2: X1 + 10, y1: top, y2: top, class: 'abl-endo' }),
      s('text', { x: X0, y: top - 8, class: 'abl-label' }, t.labels.endo),
      s('text', { x: X0, y: y(WALL) + 18, class: 'abl-label' }, t.labels.epi));
    for (let mm = 0; mm <= WALL; mm += 2) nodes.push(s('text', { x: X1 + 24, y: y(mm) + 4, class: 'ep-scan-tick' }, `${mm}`));
    nodes.push(s('rect', { x: cx - 8, y: top - 34, width: 16, height: 30, rx: 6, class: 'abl-cath' }));
    f.figure.replaceChildren(...nodes);
  }
  function render() {
    const lang = pick(getLang), all = ABL_TEXT[lang], t = all.depth;
    f.header({ ...t, howTitle: howTitle(lang) });
    energies(all.energies, state.energy); tissues(t.tissues, state.tissue);
    gating({ on: t.gatedOn, off: t.gatedOff }, state.gated ? 'on' : 'off');
    gating.row.hidden = state.energy !== 'pfa';
    target(t.target, state.target, `${state.target} mm`, { min: 1, max: 11, step: 0.5 });
    const r = lesion(state.energy, state.tissue, state.target);
    draw(t, r);
    f.figure.setAttribute('data-reach', r.reach);
    f.caption.textContent = state.energy === 'rf' && state.tissue === 'healthy' ? t.healthyRfNote : t.intro;
    const rows = [[t.readout.depth, `${r.mean.toFixed(1)} mm`], [t.readout.range, `${(r.mean - r.sd).toFixed(1)}–${(r.mean + r.sd).toFixed(1)} mm`],
      [t.readout.target, `${state.target} mm`], [t.readout.reach, t.reaches[r.reach]]];
    if (state.energy === 'pfa') rows.push([t.readout.vaRisk, `${gatingRisk(state.gated)}%`]);
    f.rows(rows);
    f.say(t.readings[r.reach], r.reach, r.reach !== 'likely');
    f.pitfalls(all.caution, t.pitfalls);
    f.links(all.source, ABL_LINKS.depth);
  }
  render();
  return { element: f.root, render, getState: () => ({ ...state }), set(p) { Object.assign(state, p); render(); } };
}

export function createAvnTool(doc, getLang = () => 'tr') {
  const f = createBenchFrame(doc, 'avn');
  asChart(f, 300);
  const s = svgMaker(doc);
  const state = { energy: 'pfa', distance: 11, force: 'moderate' };
  const energies = f.choices('energy', ENERGIES, (id) => { state.energy = id; render(); });
  const forces = f.choices('force', ['low', 'moderate'], (id) => { state.force = id; render(); });
  const dist = f.range('distance', (v) => { state.distance = v; render(); });
  function draw(t, r) {
    const his = { x: 540, y: 80 }, cs = { x: 170, y: 250 }, PX = 13;
    const len = Math.hypot(cs.x - his.x, cs.y - his.y), ux = (cs.x - his.x) / len, uy = (cs.y - his.y) / len;
    const cath = { x: his.x + ux * r.distance * PX, y: his.y + uy * r.distance * PX };
    const nodes = [s('title', {}, t.title),
      s('path', { d: `M${his.x + 60} ${his.y - 30} L${cs.x + 40} ${cs.y + 40}`, class: 'abl-ta' }),
      s('text', { x: his.x + 66, y: his.y - 20, class: 'abl-label' }, t.labels.ta),
      s('path', { d: `M${his.x - 20} ${his.y - 10} L${cs.x - 60} ${cs.y - 110}`, class: 'abl-tt' }),
      s('text', { x: cs.x - 60, y: cs.y - 120, class: 'abl-label' }, t.labels.tt),
      s('circle', { cx: cs.x, cy: cs.y, r: 22, class: 'abl-cs' }),
      s('text', { x: cs.x - 20, y: cs.y + 40, class: 'abl-label' }, t.labels.cs)];
    for (const [mm, cls] of [[AVN.blockMean, 'abl-ring-risk'], [AVN.safeMean, 'abl-ring-safe']]) {
      nodes.push(s('circle', { cx: his.x, cy: his.y, r: mm * PX, class: cls }), s('text', { x: his.x, y: his.y - mm * PX - 6, class: 'ep-scan-tick' }, `${mm} mm`));
    }
    nodes.push(s('circle', { cx: his.x, cy: his.y, r: 8, class: 'abl-his' }), s('text', { x: his.x + 12, y: his.y + 4, class: 'abl-label' }, t.labels.his),
      s('circle', { cx: cath.x.toFixed(1), cy: cath.y.toFixed(1), r: 9, class: `abl-cath-dot ${r.risk}`, 'data-avn-cath': String(r.distance) }),
      s('text', { x: cath.x + 14, y: cath.y + 4, class: 'abl-label' }, t.labels.cath));
    f.figure.replaceChildren(...nodes);
  }
  function render() {
    const lang = pick(getLang), all = ABL_TEXT[lang], t = all.avn;
    f.header({ ...t, howTitle: howTitle(lang) });
    energies(all.energies, state.energy); forces(t.forces, state.force);
    dist(t.distance, state.distance, `${state.distance} mm`, { min: 2, max: 14, step: 0.5 });
    const r = avNode(state.energy, state.distance, state.force);
    draw(t, r);
    f.caption.textContent = t.intro;
    f.rows([[t.readout.distance, `${r.distance} mm`], [t.readout.junctional, t.junctional[r.junctional]], [t.readout.risk, t.risks[r.risk]], [t.readout.ah, r.ahDelay ? t.yes : t.no]]);
    const key = avReading(r);
    f.say(t.readings[key], key, r.risk !== 'low');
    f.pitfalls(all.caution, t.pitfalls);
    f.links(all.source, ABL_LINKS.avn);
  }
  render();
  return { element: f.root, render, getState: () => ({ ...state }), set(p) { Object.assign(state, p); render(); } };
}

export function createImpedanceTool(doc, getLang = () => 'tr') {
  const f = createBenchFrame(doc, 'imp');
  asChart(f, 250);
  const s = svgMaker(doc);
  const state = { site: 'healthy', region: 'anterior', force: 'good', seconds: 15 };
  const sites = f.choices('site', Object.keys(LI_BASE), (id) => { state.site = id; render(); });
  const regions = f.choices('region', Object.keys(LI_TARGET), (id) => { state.region = id; render(); });
  const forces = f.choices('force', ['low', 'good'], (id) => { state.force = id; render(); });
  const secs = f.range('seconds', (v) => { state.seconds = v; render(); });
  function draw(t, r) {
    const X = (sec) => 70 + (sec / 30) * 640, Y = (ohm) => 220 - (ohm - 80) * 3.6;
    const line = (key) => r.curve.map((p) => `${X(p.t).toFixed(1)},${Y(p[key]).toFixed(1)}`).join(' ');
    const nodes = [s('title', {}, t.chart),
      s('line', { x1: 70, x2: 710, y1: Y(r.base - r.target), y2: Y(r.base - r.target), class: 'abl-target', 'data-imp-target': String(r.target) }),
      s('text', { x: 714, y: Y(r.base - r.target) + 4, class: 'ep-scan-tick abl-left' }, `-${r.target} Ω`),
      s('polyline', { points: line('li'), fill: 'none', class: 'abl-li' }),
      s('polyline', { points: line('gi'), fill: 'none', class: 'abl-gi' }),
      s('text', { x: 76, y: Y(r.base) - 6, class: 'abl-label' }, 'LI'),
      s('text', { x: 76, y: Y(105) - 6, class: 'abl-label' }, 'GI'),
      s('line', { x1: X(r.seconds), x2: X(r.seconds), y1: 20, y2: 225, class: 'ep-scan-cursor' })];
    for (let ohm = 80; ohm <= 130; ohm += 10) nodes.push(s('text', { x: 52, y: Y(ohm) + 4, class: 'ep-scan-tick' }, String(ohm)));
    for (let sec = 0; sec <= 30; sec += 5) nodes.push(s('text', { x: X(sec), y: 244, class: 'ep-scan-tick' }, String(sec)));
    f.figure.replaceChildren(...nodes);
  }
  function render() {
    const lang = pick(getLang), all = ABL_TEXT[lang], t = all.imp;
    f.header({ ...t, howTitle: howTitle(lang) });
    sites(t.sites, state.site); regions(t.regions, state.region); forces(t.forces, state.force);
    secs(t.seconds, state.seconds, `${state.seconds} s`, { min: 0, max: 30, step: 1 });
    const r = impedance(state.site, state.region, state.force, state.seconds);
    draw(t, r);
    f.caption.textContent = `${t.chart}; ${t.chartAxis}`;
    f.rows([[t.readout.base, `${r.base} Ω`], [t.readout.drop, `${r.drop} Ω`], [t.readout.gi, `${r.giDrop} Ω`], [t.readout.target, `${r.target} Ω`]]);
    const key = impedanceReading(r);
    f.say(t.readings[key], key, key !== 'reached');
    f.pitfalls(all.caution, t.pitfalls);
    f.links(all.source, ABL_LINKS.imp);
  }
  render();
  return { element: f.root, render, getState: () => ({ ...state }), set(p) { Object.assign(state, p); render(); } };
}

const label = (id) => ({ tr: ABL_TEXT.tr.tabs[id], en: ABL_TEXT.en.tabs[id] });
export function createAblationLab(doc, getLang = () => 'tr') {
  return createBenchLab(doc, getLang, {
    attr: 'abl-lab',
    text: { tr: ABL_TEXT.tr.lab, en: ABL_TEXT.en.lab },
    tools: [
      { id: 'depth', label: label('depth'), create: createDepthTool },
      { id: 'avn', label: label('avn'), create: createAvnTool },
      { id: 'imp', label: label('imp'), create: createImpedanceTool }
    ]
  });
}
