import {
  DEEP, DEEP_SITES, DEEP_SITE_IDS, deep, deepReading, deepTimeline,
  TWGP, TWGP_SITE_IDS, twgp, twgpTimeline,
  HIDDEN_SITE_IDS, HIDDEN_RHYTHMS, hiddenTimeline, UNI_NORMAL,
  TISSUES, ELECTRODES, TISSUE_TRUTH, BIP_CUTS, voltageReading, spacingCurve
} from './vt-map-model.js';
import { VT_MAP_TEXT, VT_MAP_LINKS } from './vt-map-text.js';
import { renderMiniEgm } from './ep-mini-egm.js';
import { createBenchFrame } from './ep-bench-frame.js';

/*
 * The four scar VT workbenches: DeEP, termination without global
 * propagation, hidden substrate and voltage map fidelity. Logic in
 * vt-map-model.js; frame in ep-bench-frame.js.
 */
const NS = 'http://www.w3.org/2000/svg';
const pick = (getLang) => (getLang() === 'en' ? 'en' : 'tr');
const howTitle = (lang) => (lang === 'en' ? 'How does it work?' : 'Nasıl çalışır?');

export function createDeepTool(doc, getLang = () => 'tr') {
  const f = createBenchFrame(doc, 'deep');
  const state = { site: 'isthmus', coupling: 300, truth: false };
  const sites = f.choices('site', DEEP_SITE_IDS, (id) => { state.site = id; state.truth = false; render(); });
  const slider = f.range('coupling', (v) => { state.coupling = v; render(); });
  const truthBtn = f.kit.button('amap-toggle', { 'data-deep-truth': '' }, () => { state.truth = true; render(); });
  const role = f.kit.el('p', 'amap-note', { 'data-deep-role': '' });
  f.extra.append(truthBtn, role);
  function render() {
    const lang = pick(getLang), all = VT_MAP_TEXT[lang], t = all.deep;
    f.header({ ...t, howTitle: howTitle(lang) });
    sites(t.sites, state.site);
    slider(t.coupling, state.coupling, t.couplingOut(state.coupling), { min: DEEP.couplingRange[0], max: DEEP.couplingRange[1], step: 10 });
    const tl = deepTimeline(state.site, state.coupling), r = tl.result;
    renderMiniEgm(doc, f.figure, {
      title: t.title, timeLabel: all.time, span: tl.span,
      channels: ['surf', 'map'].map((id) => ({ id, label: all.channels[id] })),
      events: tl.events,
      calipers: [{ id: 's1', ch: 'map', from: 0, to: r.s1Lp, label: `${r.s1Lp}`, active: false },
        ...(r.blocked ? [] : [{ id: 's2', ch: 'map', from: state.coupling, to: state.coupling + r.s2Lp, label: `${r.s2Lp}`, active: r.isDeep }])],
      markers: [{ t: 0, label: 'S1' }, { t: state.coupling, label: 'S2' }]
    });
    f.figure.setAttribute('data-site', state.site);
    f.caption.textContent = t.threshold;
    f.rows([[t.readout.s1, `${r.s1Lp} ms`], [t.readout.s2, r.blocked ? t.blocked : `${r.s2Lp} ms`],
      [t.readout.delay, r.blocked ? t.blocked : `${r.delay} ms`], [t.readout.late, r.isLate ? t.yes : t.no]]);
    const key = deepReading(r);
    // Before the role is revealed, say only what the recording shows.
    const shown = state.truth ? key : r.isDeep ? 'deepSeen' : r.isLate ? 'lpStatic' : 'notLate';
    f.say(t.readings[shown], shown, !r.isDeep);
    truthBtn.textContent = t.truthBtn; truthBtn.hidden = state.truth;
    role.hidden = !state.truth; role.textContent = t.roles[DEEP_SITES[state.site].role];
    role.setAttribute('data-match', key);
    f.pitfalls(all.caution, t.pitfalls);
    f.links(all.source, VT_MAP_LINKS.deep);
  }
  render();
  return { element: f.root, render, getState: () => ({ ...state }), set(p) { Object.assign(state, p); render(); } };
}

export function createTwgpTool(doc, getLang = () => 'tr') {
  const f = createBenchFrame(doc, 'twgp');
  const state = { site: 'isthmus', t: -30 };
  const sites = f.choices('site', TWGP_SITE_IDS, (id) => { state.site = id; render(); });
  const slider = f.range('time', (v) => { state.t = v; render(); });
  function render() {
    const lang = pick(getLang), all = VT_MAP_TEXT[lang], t = all.twgp;
    f.header({ ...t, howTitle: howTitle(lang) });
    sites(t.sites, state.site);
    slider(t.timing, state.t, t.timingOut(state.t), { min: TWGP.range[0], max: TWGP.range[1], step: 5 });
    const tl = twgpTimeline(state.site, state.t), r = tl.result;
    f.setZone(r.inWindow ? t.window : '', 'ok');
    renderMiniEgm(doc, f.figure, {
      title: t.title, timeLabel: all.time, span: tl.span,
      channels: ['surf', 'map'].map((id) => ({ id, label: all.channels[id] })),
      events: tl.events,
      bands: [{ from: TWGP.window[0], to: TWGP.window[1], label: 'TWGP', tone: 'ok' }],
      markers: [{ t: 0, label: 'QRS' }]
    });
    f.figure.setAttribute('data-outcome', r.outcome);
    f.caption.textContent = t.window;
    f.rows([[t.readout.egmQrs, `${r.egmQrs} ms`], [t.readout.stimQrs, r.stimQrs === null ? '-' : `${r.stimQrs} ms`], [t.readout.outcome, t.outcomes[r.outcome]]]);
    f.say(t.readings[r.outcome], r.outcome, r.outcome === 'noCapture');
    f.pitfalls(all.caution, t.pitfalls);
    f.links(all.source, VT_MAP_LINKS.twgp);
  }
  render();
  return { element: f.root, render, getState: () => ({ ...state }), set(p) { Object.assign(state, p); render(); } };
}

export function createHiddenTool(doc, getLang = () => 'tr') {
  const f = createBenchFrame(doc, 'hidden');
  const state = { site: 'hidden', rhythm: 'sinus' };
  const sites = f.choices('site', HIDDEN_SITE_IDS, (id) => { state.site = id; render(); });
  const rhythms = f.choices('rhythm', HIDDEN_RHYTHMS, (id) => { state.rhythm = id; render(); });
  function render() {
    const lang = pick(getLang), all = VT_MAP_TEXT[lang], t = all.hidden;
    f.header({ ...t, howTitle: howTitle(lang) });
    sites(t.sites, state.site); rhythms(t.rhythms, state.rhythm);
    const tl = hiddenTimeline(state.site, state.rhythm), r = tl.result;
    renderMiniEgm(doc, f.figure, {
      title: t.title, timeLabel: all.time, span: tl.span,
      channels: ['surf', 'map'].map((id) => ({ id, label: all.channels[id] })),
      events: tl.events
    });
    f.figure.setAttribute('data-site', state.site);
    f.caption.textContent = t.rhythms[state.rhythm];
    const fmt = (v) => `${v.toFixed(2)} mV`;
    f.rows([[t.readout.bip, fmt(r.bip)], [t.readout.bipClass, t.classes[r.bipClass]],
      [t.readout.uni, `${fmt(r.uni)} (${r.uniLow ? '<' : '>'} ${UNI_NORMAL})`], [t.readout.near, r.visible ? t.yes : t.no]]);
    f.say(t.readings[r.reading], r.reading, r.reading === 'masked' || r.reading === 'normal');
    f.pitfalls(all.caution, t.pitfalls);
    f.links(all.source, VT_MAP_LINKS.hidden);
  }
  render();
  return { element: f.root, render, getState: () => ({ ...state }), set(p) { Object.assign(state, p); render(); } };
}

export function createVoltageTool(doc, getLang = () => 'tr') {
  const f = createBenchFrame(doc, 'volt');
  f.figure.setAttribute('class', 'ep-bench-figure');
  f.figure.setAttribute('viewBox', '0 0 760 230');
  const state = { tissue: 'channel', spacing: 4, angle: 0, tip: 'standard' };
  const tissues = f.choices('tissue', TISSUES, (id) => { state.tissue = id; render(); });
  const tips = f.choices('tip', Object.keys(ELECTRODES), (id) => { state.tip = id; render(); });
  const spacing = f.range('spacing', (v) => { state.spacing = v; render(); });
  const angle = f.range('angle', (v) => { state.angle = v; render(); });
  const s = (tag, attrs = {}, text) => {
    const n = doc.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (text !== undefined) n.textContent = text;
    return n;
  };
  function chart(t, tipMm) {
    const X = (mm) => 70 + ((mm - 1) / 7) * 660, Y = (v) => 200 - Math.min(6, v) * 30;
    const nodes = [s('title', {}, t.chart)];
    for (const [cut, label] of [[BIP_CUTS.scar, '0.5'], [BIP_CUTS.normal, '1.5']]) {
      nodes.push(s('line', { x1: 70, x2: 730, y1: Y(cut), y2: Y(cut), class: 'ep-scan-axis', 'stroke-dasharray': '4 4' }), s('text', { x: 50, y: Y(cut) + 4, class: 'ep-scan-tick' }, label));
    }
    for (const id of TISSUES) {
      const pts = spacingCurve(id, state.angle, tipMm).map((p) => `${X(p.s).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
      nodes.push(s('polyline', { points: pts, fill: 'none', class: `ep-volt-line${id === state.tissue ? ' on' : ''}`, 'data-volt-curve': id }));
      const end = spacingCurve(id, state.angle, tipMm).at(-1);
      nodes.push(s('text', { x: X(8) - 4, y: Y(end.v) - 6, class: 'ep-volt-label' }, t.tissues[id]));
    }
    const r = voltageReading(state.tissue, state.spacing, state.angle, tipMm);
    nodes.push(s('circle', { cx: X(state.spacing), cy: Y(r.v), r: 6, class: 'ep-volt-dot', 'data-volt-dot': String(r.v) }));
    for (let mm = 1; mm <= 8; mm += 1) nodes.push(s('text', { x: X(mm), y: 222, class: 'ep-scan-tick' }, String(mm)));
    nodes.push(s('text', { x: 400, y: 14, class: 'ep-scan-label' }, t.chartAxis));
    f.figure.replaceChildren(...nodes);
  }
  function render() {
    const lang = pick(getLang), all = VT_MAP_TEXT[lang], t = all.voltage;
    const tipMm = ELECTRODES[state.tip];
    f.header({ ...t, howTitle: howTitle(lang) });
    tissues(t.tissues, state.tissue); tips(t.tips, state.tip);
    spacing(t.spacing, state.spacing, `${state.spacing} mm`, { min: 1, max: 8, step: 0.5 });
    angle(t.angle, state.angle, `${state.angle}°`, { min: 0, max: 90, step: 5 });
    chart(t, tipMm);
    f.caption.textContent = t.chart;
    const r = voltageReading(state.tissue, state.spacing, state.angle, tipMm);
    f.rows([[t.readout.v, `${r.v.toFixed(2)} mV`], [t.readout.cls, t.classes[r.cls]], [t.readout.truth, t.truths[TISSUE_TRUTH[state.tissue]]]]);
    f.say(t.readings[r.key], r.key, r.key !== 'ok');
    f.pitfalls(all.caution, t.pitfalls);
    f.links(all.source, VT_MAP_LINKS.voltage);
  }
  render();
  return { element: f.root, render, getState: () => ({ ...state }), set(p) { Object.assign(state, p); render(); } };
}
