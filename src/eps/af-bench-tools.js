import { VEIN_IDS, PV_STATES, PV_PACING, pvTimeline, pvReading, PW_LESIONS, PW_TESTS, posteriorWall, pwReading, ML_STATES, ML_TIME, ML_JUMP, mitralLine, mlReading } from './af-bench-model.js';
import { AF_BENCH_TEXT, AF_BENCH_LINKS } from './af-bench-text.js';
import { renderMiniEgm } from './ep-mini-egm.js';
import { createBenchFrame } from './ep-bench-frame.js';
import { createBenchLab } from './ep-bench-lab.js';

/*
 * AF and flutter ablation endpoints: PV entrance block vs far-field, posterior
 * wall isolation, anterior mitral line block. Logic: af-bench-model.js.
 */
const NS = 'http://www.w3.org/2000/svg';
const pick = (getLang) => (getLang() === 'en' ? 'en' : 'tr');
const howTitle = (lang) => (lang === 'en' ? 'How does it work?' : 'Nasıl çalışır?');

export function createPvTool(doc, getLang = () => 'tr') {
  const f = createBenchFrame(doc, 'pv');
  const state = { vein: 'lspv', status: 'isolated', pacing: 'sinus' };
  const veins = f.choices('vein', VEIN_IDS, (id) => { state.vein = id; render(); });
  const states = f.choices('status', PV_STATES, (id) => { state.status = id; render(); });
  const pacings = f.choices('pacing', PV_PACING, (id) => { state.pacing = id; render(); });
  function render() {
    const lang = pick(getLang), all = AF_BENCH_TEXT[lang], t = all.pv;
    f.header({ ...t, howTitle: howTitle(lang) });
    veins(t.veins, state.vein); states(t.states, state.status); pacings(t.pacings, state.pacing);
    const tl = pvTimeline(state.vein, state.status, state.pacing), r = tl.result;
    const nb = t.neighbours[r.neighbour];
    renderMiniEgm(doc, f.figure, {
      title: t.title, timeLabel: all.time, span: tl.span,
      channels: [{ id: 'surf', label: t.channels.surf }, { id: 'nb', label: `${t.channels.nb}: ${nb}` }, { id: 'pv', label: `${t.channels.pv}: ${t.veins[state.vein]}` }],
      events: tl.events,
      calipers: [{ id: 'far', ch: 'pv', from: 0, to: r.far, label: `${r.far}`, active: false }],
      markers: state.pacing === 'neighbour' ? [{ t: -5, label: 'S' }] : []
    });
    f.figure.setAttribute('data-status', state.status);
    f.caption.textContent = `${t.pacings[state.pacing]} · ${t.readout.far}: ${r.far} ms`;
    f.rows([[t.readout.neighbour, nb], [t.readout.far, `${r.far} ms`], [t.readout.pv, r.pv === null ? t.none : `${r.pv} ms`]]);
    const key = pvReading(r);
    f.say(t.readings[key], key, key === 'gap' || key === 'twoComponents');
    f.pitfalls(all.caution, t.pitfalls);
    f.links(all.source, AF_BENCH_LINKS.pv);
  }
  render();
  return { element: f.root, render, getState: () => ({ ...state }), set(p) { Object.assign(state, p); render(); } };
}

function drawWall(doc, svg, lesion, test, t) {
  const s = (tag, attrs = {}, text) => {
    const n = doc.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    if (text !== undefined) n.textContent = text;
    return n;
  };
  svg.setAttribute('class', 'ep-bench-figure');
  svg.setAttribute('viewBox', '0 0 760 250');
  const box = { x: 230, y: 50, w: 300, h: 150 };
  const nodes = [s('title', {}, t.title),
    s('rect', { x: 40, y: 20, width: 680, height: 210, rx: 40, class: 'af-la' }),
    s('rect', { x: box.x, y: box.y, width: box.w, height: box.h, rx: 12, class: `af-wall ${lesion}` })];
  for (const [cx, cy] of [[190, 70], [190, 180], [570, 70], [570, 180]]) nodes.push(s('circle', { cx, cy, r: 20, class: 'af-pv' }));
  // Lesion lines: roof (top) and floor (bottom) of the box; a gap opens the roof.
  nodes.push(s('line', { x1: box.x, x2: lesion === 'roofGap' ? 360 : box.x + box.w, y1: box.y, y2: box.y, class: 'af-line' }));
  if (lesion === 'roofGap') nodes.push(s('line', { x1: 400, x2: box.x + box.w, y1: box.y, y2: box.y, class: 'af-line' }));
  nodes.push(s('line', { x1: box.x, x2: box.x + box.w, y1: box.y + box.h, y2: box.y + box.h, class: `af-line ${lesion === 'slow' ? 'slow' : ''}` }));
  if (lesion === 'silent') nodes.push(s('rect', { x: box.x + 6, y: box.y + 6, width: box.w - 12, height: box.h - 12, rx: 8, class: 'af-ablated' }));
  if (test === 'exit') {
    nodes.push(s('circle', { cx: 380, cy: 125, r: 9, class: 'af-cath' }), s('text', { x: 394, y: 129, class: 'abl-label' }, '10 mA'));
  } else {
    nodes.push(s('circle', { cx: 110, cy: 200, r: 9, class: 'af-cath cs' }), s('text', { x: 124, y: 204, class: 'abl-label' }, 'CS'));
  }
  svg.replaceChildren(...nodes);
}

export function createPwTool(doc, getLang = () => 'tr') {
  const f = createBenchFrame(doc, 'pw');
  const state = { lesion: 'isolated', test: 'entrance' };
  const lesions = f.choices('lesion', PW_LESIONS, (id) => { state.lesion = id; render(); });
  const tests = f.choices('test', PW_TESTS, (id) => { state.test = id; render(); });
  function render() {
    const lang = pick(getLang), all = AF_BENCH_TEXT[lang], t = all.pw;
    f.header({ ...t, howTitle: howTitle(lang) });
    lesions(t.lesions, state.lesion); tests(t.tests, state.test);
    const r = posteriorWall(state.lesion, state.test);
    drawWall(doc, f.figure, state.lesion, state.test, t);
    f.caption.textContent = `${t.lesions[state.lesion]} · ${t.tests[state.test]}`;
    f.rows(state.test === 'entrance'
      ? [[t.readout.signal, t.signals[r.signal]], [t.readout.delay, r.delay === null ? '–' : `${r.delay} ms`]]
      : [[t.readout.capture, t.captures[r.capture]]]);
    const key = pwReading(r);
    f.say(t.readings[key], key, !['entranceDissociated', 'exitBlock'].includes(key));
    f.pitfalls(all.caution, t.pitfalls);
    f.links(all.source, AF_BENCH_LINKS.pw);
  }
  render();
  return { element: f.root, render, getState: () => ({ ...state }), set(p) { Object.assign(state, p); render(); } };
}

export function createMlTool(doc, getLang = () => 'tr') {
  const f = createBenchFrame(doc, 'ml');
  const state = { status: 'open' };
  const states = f.choices('status', ML_STATES, (id) => { state.status = id; render(); });
  function draw(t) {
    const s = (tag, attrs = {}, text) => {
      const n = doc.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
      if (text !== undefined) n.textContent = text;
      return n;
    };
    f.figure.setAttribute('class', 'ep-bench-figure');
    f.figure.setAttribute('viewBox', '0 0 760 220');
    const X = (ms) => 140 + ms * 3, nodes = [s('title', {}, t.chart)];
    ML_STATES.forEach((id, i) => {
      const y = 40 + i * 55, ms = ML_TIME[id];
      nodes.push(s('text', { x: 130, y: y + 16, class: 'abl-label af-right' }, t.states[id]),
        s('rect', { x: 140, y, width: ms * 3, height: 24, rx: 4, class: `af-bar ${id}${id === state.status ? ' on' : ''}`, 'data-ml-bar': id }),
        s('text', { x: X(ms) + 8, y: y + 16, class: 'abl-label' }, `${ms} ms`));
    });
    nodes.push(s('line', { x1: X(ML_TIME.open + ML_JUMP), x2: X(ML_TIME.open + ML_JUMP), y1: 26, y2: 200, class: 'abl-target' }),
      s('text', { x: X(ML_TIME.open + ML_JUMP) + 4, y: 212, class: 'ep-scan-tick abl-left' }, `+${ML_JUMP} ms`));
    f.figure.replaceChildren(...nodes);
  }
  function render() {
    const lang = pick(getLang), all = AF_BENCH_TEXT[lang], t = all.ml;
    f.header({ ...t, howTitle: howTitle(lang) });
    states(t.states, state.status);
    const r = mitralLine(state.status);
    draw(t);
    f.caption.textContent = t.chart;
    f.rows([[t.readout.time, `${r.time} ms`], [t.readout.jump, `+${r.jump} ms`], [t.readout.sequence, t.sequences[r.sequence]],
      [t.readout.near, `${r.near} ms`], [t.readout.far, `${r.far} ms`]]);
    const key = mlReading(r);
    f.say(t.readings[key], key, key !== 'block');
    f.pitfalls(all.caution, t.pitfalls);
    f.links(all.source, AF_BENCH_LINKS.ml);
  }
  render();
  return { element: f.root, render, getState: () => ({ ...state }), set(p) { Object.assign(state, p); render(); } };
}

const label = (id) => ({ tr: AF_BENCH_TEXT.tr.tabs[id], en: AF_BENCH_TEXT.en.tabs[id] });
export function createAfEndpointLab(doc, getLang = () => 'tr') {
  return createBenchLab(doc, getLang, {
    attr: 'af-lab',
    text: { tr: AF_BENCH_TEXT.tr.lab, en: AF_BENCH_TEXT.en.lab },
    tools: [
      { id: 'pv', label: label('pv'), create: createPvTool },
      { id: 'pw', label: label('pw'), create: createPwTool },
      { id: 'ml', label: label('ml'), create: createMlTool }
    ]
  });
}
