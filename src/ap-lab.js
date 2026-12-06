import { WINDOW_MS, combineEffects, resolveCell, buildTrace, measure, prEstimate } from './ap-lab-model.js';
import { AP_CELLS, AP_CLASSES, AP_DRUGS, AP_SUBSTRATES, AP_SCENARIOS, AP_SOURCES, AP_TEXT } from './ap-lab-data.js';
import { CHART, xOf, yOf, tracePath, currentsMarkup, rateCurves, miniChart, baseParams, isFast } from './ap-lab-charts.js';
import './ap-lab.css';

const SVG = 'http://www.w3.org/2000/svg';
const SWEEP_SECONDS = 3.2;
const MARKUP = `<span class="aplab-eyebrow"></span><h2></h2><p class="aplab-intro"></p>
  <div class="aplab-controls">
    <div class="aplab-cells" role="group"></div>
    <label class="aplab-field"><span data-t="substrate"></span><select class="aplab-substrate"></select></label>
    <label class="aplab-field"><span data-t="scenario"></span><select class="aplab-scenario"></select></label>
  </div>
  <div class="aplab-drugs"><div class="aplab-drug-head"><strong data-t="drugs"></strong><button type="button" class="aplab-clear"></button></div><div class="aplab-drug-grid"></div></div>
  <div class="aplab-player">
    <button type="button" class="aplab-play"></button>
    <label class="aplab-rate"><span data-t="rate"></span><input type="range" min="40" max="200" step="2" value="60"><output></output></label>
    <button type="button" class="aplab-ead" aria-pressed="false"></button><button type="button" class="aplab-dad" aria-pressed="false"></button>
  </div>
  <svg class="aplab-chart" viewBox="0 0 ${CHART.w} ${CHART.h}" role="img"><title></title>
    <defs><clipPath id="aplab-sweep"><rect class="aplab-clip" x="0" y="0" height="${CHART.h}" width="${CHART.w}"/></clipPath></defs>
    <g class="aplab-grid"></g><g class="aplab-erp"></g>
    <path class="aplab-ghost"/><path class="aplab-trace" clip-path="url(#aplab-sweep)"/>
    <line class="aplab-threshold"/><g class="aplab-phases"></g><g class="aplab-trigger"></g>
    <line class="aplab-pen" y1="${CHART.top}" y2="${CHART.bottom}"/><circle class="aplab-dot" r="6"/>
    <g class="aplab-legend"><path d="M400 14h26" class="aplab-ghost"/><text x="432" y="18" data-t="baseline"></text><path d="M520 14h26" class="aplab-trace"/><text x="552" y="18" data-t="withDrug"></text></g>
  </svg>
  <svg class="aplab-currents" role="img"><title></title><g class="aplab-cur-body"></g><line class="aplab-pen aplab-cur-pen"/></svg>
  <dl class="aplab-measures" aria-live="polite"></dl>
  <p class="aplab-flags" aria-live="polite"></p>
  <div class="aplab-minis"><figure><figcaption data-t="useTitle"></figcaption><div class="aplab-use"></div></figure><figure><figcaption data-t="apdTitle"></figcaption><div class="aplab-apd"></div></figure></div>
  <ul class="aplab-notes"></ul>
  <details class="aplab-sources"><summary data-t="sources"></summary><ol></ol></details>
  <small class="aplab-caveat"></small>`;

export function createActionPotentialLab({ mount, getLang = () => 'tr' }) {
  let state = { cell: 'ventricular', substrate: 'none', drugs: [], rate: 60, ead: false, dad: false, playing: true };
  let view = null, penT = 0, last = 0, visible = true;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.createElement('section');
  root.className = 'aplab';
  root.innerHTML = MARKUP;
  mount.append(root);
  const $ = selector => root.querySelector(selector);
  const L = value => value[getLang() === 'en' ? 'en' : 'tr'];
  const set = patch => { state = { ...state, ...patch }; render(); };

  const cellButtons = Object.keys(AP_CELLS).map(id => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.cell = id;
    b.addEventListener('click', () => set({ cell: id }));
    $('.aplab-cells').append(b);
    return b;
  });
  const drugButtons = AP_CLASSES.map(cls => {
    const group = document.createElement('div');
    group.className = 'aplab-class';
    group.innerHTML = `<span class="aplab-class-name" data-class="${cls.id}"></span>`;
    for (const drug of AP_DRUGS.filter(item => item.cls === cls.id)) {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.drug = drug.id;
      b.addEventListener('click', () => set({ drugs: state.drugs.includes(drug.id) ? state.drugs.filter(id => id !== drug.id) : [...state.drugs, drug.id] }));
      group.append(b);
    }
    $('.aplab-drug-grid').append(group);
    return group;
  });
  $('.aplab-clear').addEventListener('click', () => set({ drugs: [], ead: false, dad: false }));
  $('.aplab-substrate').addEventListener('change', event => set({ substrate: event.target.value }));
  $('.aplab-scenario').addEventListener('change', event => {
    const s = AP_SCENARIOS.find(item => item.id === event.target.value);
    if (s) set({ cell: s.cell, substrate: s.substrate, drugs: [...s.drugs], rate: s.rate, ead: Boolean(s.ead), dad: Boolean(s.dad) });
  });
  $('.aplab-rate input').addEventListener('input', event => set({ rate: Number(event.target.value) }));
  $('.aplab-play').addEventListener('click', () => { state = { ...state, playing: !state.playing }; last = 0; renderText(); drawPen(); });
  $('.aplab-ead').addEventListener('click', () => set({ ead: !state.ead }));
  $('.aplab-dad').addEventListener('click', () => set({ dad: !state.dad }));
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }).observe(root);
  requestAnimationFrame(tick);

  function compute() {
    const params = { ...baseParams(), rate: state.rate };
    const substrate = AP_SUBSTRATES.find(s => s.id === state.substrate)?.fx;
    const drugs = AP_DRUGS.filter(drug => state.drugs.includes(drug.id));
    const fx = combineEffects([substrate, ...drugs.map(drug => drug.fx)]);
    const fxBase = combineEffects([]);
    const shape = resolveCell(state.cell, params, fx), base = resolveCell(state.cell, params, fxBase);
    const trace = buildTrace(shape, fx, { ead: state.ead, dad: state.dad });
    const ghost = buildTrace(base, fxBase);
    const ventricle = resolveCell('ventricular', params, fx), ventricleBase = resolveCell('ventricular', params, fxBase);
    return { params, fx, fxBase, drugs, shape, base, trace, ghost, m: measure(shape, trace, ventricle), mBase: measure(base, ghost, ventricleBase) };
  }

  function tick(now) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (visible && view && root.offsetParent && state.playing && !reducedMotion) {
      penT = (penT + (dt / SWEEP_SECONDS) * WINDOW_MS) % WINDOW_MS;
      drawPen();
    }
    requestAnimationFrame(tick);
  }

  function drawPen() {
    const full = reducedMotion || !state.playing;
    const t = full ? WINDOW_MS : penT;
    const x = xOf(t);
    $('.aplab-clip').setAttribute('width', full ? CHART.w : x);
    for (const pen of root.querySelectorAll('.aplab-pen')) { pen.setAttribute('x1', x); pen.setAttribute('x2', x); }
    const sample = view.trace.samples[Math.min(view.trace.samples.length - 1, Math.round(t / 2))];
    $('.aplab-dot').setAttribute('cx', x); $('.aplab-dot').setAttribute('cy', yOf(Math.max(CHART.vLo, Math.min(CHART.vHi, sample.v))));
  }

  function drawChart() {
    const { shape, trace, ghost } = view;
    $('.aplab-grid').innerHTML = [40, 0, -40, -80].map(v => `<line x1="${CHART.left}" x2="${CHART.right}" y1="${yOf(v)}" y2="${yOf(v)}"/><text x="${CHART.left - 8}" y="${yOf(v) + 4}" text-anchor="end">${v > 0 ? '+' : ''}${v}</text>`).join('')
      + `<text x="${CHART.left - 8}" y="${CHART.top + 2}" text-anchor="end">mV</text><text x="${CHART.right}" y="${CHART.h - 6}" text-anchor="end">${(WINDOW_MS / 1000).toFixed(1)} s</text>`;
    $('.aplab-ghost').setAttribute('d', tracePath(ghost.samples));
    $('.aplab-trace').setAttribute('d', tracePath(trace.samples));
    $('.aplab-erp').innerHTML = trace.erp.filter(e => e.from < WINDOW_MS).map(e => `<rect x="${xOf(Math.max(0, e.from))}" y="${CHART.top}" width="${Math.max(0, xOf(Math.min(WINDOW_MS, e.to)) - xOf(Math.max(0, e.from)))}" height="${CHART.bottom - CHART.top}"/>`).join('')
      + (trace.erp[1] ? `<text x="${xOf(trace.erp[1].from) + 4}" y="${CHART.bottom - 6}">${L(AP_TEXT.erp)}</text>` : '');
    const thr = shape.kind === 'slow' ? shape.threshold : null;
    $('.aplab-threshold').setAttribute('x1', CHART.left); $('.aplab-threshold').setAttribute('x2', thr == null ? CHART.left : CHART.right);
    $('.aplab-threshold').setAttribute('y1', yOf(thr ?? 0)); $('.aplab-threshold').setAttribute('y2', yOf(thr ?? 0));
    drawPhaseMarks();
    const trig = trace.triggers, notes = [];
    if (trig.ead) notes.push([trig.ead.at, trig.ead.triggered]);
    if (trig.dad) notes.push([trig.dad.at, trig.dad.triggered]);
    $('.aplab-trigger').innerHTML = notes.map(([at, hit]) => `<circle cx="${xOf(at)}" cy="${yOf(shape.rest + 25)}" r="10" class="${hit ? 'is-hit' : ''}"/>`).join('')
      + (shape.kind === 'fast' && notes.length ? `<line x1="${CHART.left}" x2="${CHART.right}" y1="${yOf(shape.rest + 25)}" y2="${yOf(shape.rest + 25)}" class="aplab-trigger-line"/>` : '');
  }

  function drawPhaseMarks() {
    const beat = view.trace.beats.find(b => b.t0 > 300) || view.trace.beats[0];
    const g = $('.aplab-phases');
    g.replaceChildren();
    if (!beat) return;
    const marks = view.shape.kind === 'fast'
      ? [[0, beat.t0 - 22, -35], [1, beat.p1 + 26, 38], [2, (beat.p2 + beat.p3) / 2, 12], [3, beat.p3 + (beat.p4 - beat.p3) * 0.55, -30], [4, beat.p4 + 70, view.shape.rest + 12]]
      : [[4, (beat.start + beat.p0) / 2, view.shape.mdp + 18], [0, beat.p0 - 14, view.shape.threshold + 30], [3, beat.p3 + (beat.p4 - beat.p3) * 0.5, 12]];
    for (const [n, t, v] of marks) {
      if (t < 0 || t > WINDOW_MS) continue;
      const node = document.createElementNS(SVG, 'g');
      node.innerHTML = `<circle cx="${xOf(t)}" cy="${yOf(v)}" r="10"/><text x="${xOf(t)}" y="${yOf(v) + 4}" text-anchor="middle">${n}</text>`;
      g.append(node);
    }
  }

  function drawCurrents() {
    const lang = getLang() === 'en' ? 'en' : 'tr';
    const { height, body } = currentsMarkup(view.shape, view.trace.beats, view.fx, lang);
    const svg = $('.aplab-currents');
    svg.setAttribute('viewBox', `0 0 ${CHART.w} ${height}`);
    svg.querySelector('.aplab-cur-body').innerHTML = body;
    const pen = svg.querySelector('.aplab-cur-pen');
    pen.setAttribute('y1', 2); pen.setAttribute('y2', height - 2);
  }

  function drawMeasures() {
    const { m, mBase, fx } = view;
    const fmt = (label, value, base, unit = 'ms') => `<div><dt>${L(label)}</dt><dd>${value}${unit ? ` ${unit}` : ''}${base != null && base !== value ? ` <span>(${base})</span>` : ''}</dd></div>`;
    const r = Math.round;
    const rows = m.kind === 'fast'
      ? [fmt(AP_TEXT.rest, r(m.rest), r(mBase.rest), 'mV'), fmt(AP_TEXT.vmax, `${r(m.vmax * 100)}%`, `${r(mBase.vmax * 100)}%`, ''), fmt(AP_TEXT.apd, r(m.apd), r(mBase.apd)),
        fmt(AP_TEXT.erp, r(m.erp), r(mBase.erp)), fmt(AP_TEXT.qrs, r(m.qrs), r(mBase.qrs)), fmt(AP_TEXT.qtc, r(m.qtc), r(mBase.qtc))]
      : [fmt(AP_TEXT.mdp, r(m.mdp), r(mBase.mdp), 'mV'), fmt(AP_TEXT.hr, r(m.rate), r(mBase.rate), '/min'), fmt(AP_TEXT.upstroke, `${r(m.upstroke * 100)}%`, `${r(mBase.upstroke * 100)}%`, ''),
        fmt(AP_TEXT.pr, r(prEstimate(fx)), 160)];
    $('.aplab-measures').innerHTML = rows.join('');
    const flags = [];
    if (m.kind === 'fast' && m.qrsWide) flags.push(L(AP_TEXT.qrsFlag));
    if (m.kind === 'fast' && m.qtLong) flags.push(L(AP_TEXT.qtFlag));
    const trig = view.trace.triggers;
    if (trig.ead) flags.push(L(trig.ead.triggered ? AP_TEXT.eadOn : AP_TEXT.eadSub));
    if (trig.dad) flags.push(L(trig.dad.triggered ? AP_TEXT.dadOn : AP_TEXT.dadSub));
    $('.aplab-flags').textContent = flags.join(' · ');
    $('.aplab-flags').hidden = !flags.length;
  }

  function drawMinis() {
    const fast = isFast(state.cell);
    $('.aplab-minis').hidden = !fast;
    if (!fast) return;
    const points = rateCurves(state.cell, view.params, view.fx, view.fxBase);
    $('.aplab-use').innerHTML = miniChart(points, 'na', 'naBase', state.rate, { max: 1, unit: '' });
    $('.aplab-apd').innerHTML = miniChart(points, 'apd', 'apdBase', state.rate, { max: 700, unit: '' });
  }

  function renderText() {
    root.querySelectorAll('[data-t]').forEach(node => { node.textContent = L(AP_TEXT[node.dataset.t]); });
    $('.aplab-eyebrow').textContent = L(AP_TEXT.eyebrow);
    $('h2').textContent = L(AP_TEXT.title);
    $('.aplab-intro').textContent = L(AP_TEXT.intro);
    $('.aplab-clear').textContent = L(AP_TEXT.clear);
    $('.aplab-play').textContent = L(state.playing ? AP_TEXT.pause : AP_TEXT.play);
    $('.aplab-play').setAttribute('aria-pressed', String(state.playing));
    $('.aplab-play').disabled = reducedMotion;
    $('.aplab-ead').textContent = L(AP_TEXT.ead); $('.aplab-dad').textContent = L(AP_TEXT.dad);
    $('.aplab-chart title').textContent = L(AP_TEXT.title);
    $('.aplab-currents title').textContent = L(AP_TEXT.currents);
    $('.aplab-caveat').textContent = L(AP_TEXT.caveat);
    cellButtons.forEach(b => { b.textContent = L(AP_CELLS[b.dataset.cell]); b.setAttribute('aria-pressed', String(state.cell === b.dataset.cell)); });
    root.querySelectorAll('.aplab-class-name').forEach(node => { node.textContent = L(AP_CLASSES.find(c => c.id === node.dataset.class)); });
    root.querySelectorAll('[data-drug]').forEach(b => {
      const drug = AP_DRUGS.find(item => item.id === b.dataset.drug);
      b.textContent = L(drug.name); b.setAttribute('aria-pressed', String(state.drugs.includes(drug.id)));
    });
    $('.aplab-substrate').innerHTML = AP_SUBSTRATES.map(s => `<option value="${s.id}"${s.id === state.substrate ? ' selected' : ''}>${L(s.name)}</option>`).join('');
    $('.aplab-scenario').innerHTML = `<option value="">${L(AP_TEXT.scenarioPick)}</option>` + AP_SCENARIOS.map(s => `<option value="${s.id}">${L(s.name)}</option>`).join('');
    $('.aplab-rate').hidden = !isFast(state.cell);
    $('.aplab-rate input').value = state.rate;
    $('.aplab-rate output').textContent = `${state.rate} /min`;
    for (const key of ['ead', 'dad']) { $(`.aplab-${key}`).setAttribute('aria-pressed', String(state[key])); $(`.aplab-${key}`).hidden = !isFast(state.cell); }
    const notes = view.drugs.map(drug => `<li><strong>${L(drug.name)}</strong> ${L(drug.note)}</li>`);
    $('.aplab-notes').innerHTML = notes.length ? notes.join('') : `<li>${L(AP_TEXT.noDrug)}</li>`;
    $('.aplab-sources ol').innerHTML = AP_SOURCES.map(s => `<li>${s.label}</li>`).join('');
  }

  function render() {
    view = compute();
    renderText(); drawChart(); drawCurrents(); drawMeasures(); drawMinis(); drawPen();
  }
  render();
  return { refresh: render, setState: patch => set(patch), getState: () => ({ ...state }) };
}
