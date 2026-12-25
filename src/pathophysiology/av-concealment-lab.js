// Lesson: why the ventricular rate slows when atrial flutter converts to AF.
// Left: heart section with the AV node enlarged. Right: the same eight seconds as a ladder diagram and ECG.
import { createCycleClock, createMotionBar } from './cycle-clock.js';
import { STRIP_MS, SCENARIO_IDS, buildStrip } from './av-concealment-model.js';
import { NODE_VIEW, OUTCOME_COLOR, nodeAnimator, nodeArt } from './av-concealment-art.js';
import { BAND_COLOR, STRIP_VIEW, stripAnimator, stripArt, xAt } from './av-concealment-strip.js';
import { AV_CONCEALMENT_TEXT } from './av-concealment-text.js';
import './av-concealment.css';

const METRICS = ['atrial', 'ventricular', 'concealed'];
const SOURCES = [
  ['https://doi.org/10.1152/ajpheart.1990.259.4.H1015', 'Chorro et al. · 1990'],
  ['https://doi.org/10.1016/0002-8703(90)90017-r', 'Fujiki et al. · 1990'],
  ['https://doi.org/10.1111/j.1540-8167.1996.tb00597.x', 'Meijler et al. · 1996'],
  ['https://pubmed.ncbi.nlm.nih.gov/9727688/', 'Aliot et al. · 1998'],
  ['https://doi.org/10.1111/j.1540-8159.1998.tb00022.x', 'el-Harari & Adams · 1998'],
  ['https://doi.org/10.1056/NEJM197911153012003', 'Klein et al. · 1979']
];
let sequence = 0;

export function createAvConcealmentLab({ container, lang = 'tr' }) {
  let language = lang === 'en' ? 'en' : 'tr', scenario = 'af', strip = buildStrip(scenario);
  const prefix = `avc-${++sequence}`;
  const clock = createCycleClock({ bpm: 60000 / STRIP_MS, speed: 0.25 });
  const motion = createMotionBar(clock, {
    getLang: () => language,
    label: { tr: AV_CONCEALMENT_TEXT.tr.clock, en: AV_CONCEALMENT_TEXT.en.clock }
  });
  // Phase 1 wraps to the start of the strip; keep the last seekable frame inside it.
  motion.element.querySelector('[data-cycle-scrub]').max = '0.995';

  const root = document.createElement('section');
  root.className = 'avc';
  root.dataset.avc = '';
  root.innerHTML = `
    <div class="preset-pill-group" role="group" data-avc-cases>
      ${SCENARIO_IDS.map(id => `<button class="preset-pill" type="button" data-avc-case="${id}"></button>`).join('')}
    </div>
    <div class="avc-figures">
      <figure class="avc-node-figure">
        <figcaption id="${prefix}-node" data-avc-label="nodeFigure"></figcaption>
        <svg viewBox="0 0 ${NODE_VIEW.width} ${NODE_VIEW.height}" role="img" aria-labelledby="${prefix}-node" data-avc-node></svg>
      </figure>
      <figure>
        <figcaption id="${prefix}-strip" data-avc-label="stripFigure"></figcaption>
        <div class="avc-strip-scroll"><svg viewBox="0 0 ${STRIP_VIEW.width} ${STRIP_VIEW.height}" role="img" aria-labelledby="${prefix}-strip" data-avc-strip></svg></div>
        <ul class="avc-legend"></ul>
      </figure>
    </div>
    <div class="avc-reading">
      <p class="avc-insight"><strong data-avc-selection></strong><span data-avc-insight></span></p>
      <table class="avc-metrics"><thead><tr></tr></thead><tbody></tbody></table>
    </div>
    <div class="avc-points"></div>
    <p class="avc-scope" data-avc-label="scope"></p>
    <details><summary data-avc-label="sources"></summary>
      ${SOURCES.map(([href, name]) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${name.replace('&', '&amp;')}</a>`).join('')}
    </details>`;
  container.append(root);

  const $ = selector => root.querySelector(selector);
  $('[data-avc-cases]').after(motion.element);
  const buttons = [...root.querySelectorAll('[data-avc-case]')];
  const nodeSvg = $('[data-avc-node]'), stripSvg = $('[data-avc-strip]');
  const scroller = $('.avc-strip-scroll');
  let drawNode = null, drawStrip = null;

  function draw(state = clock.getState()) {
    motion.render(state);
    if (!drawStrip) return;
    const now = state.phase * STRIP_MS;
    drawStrip(now, strip);
    drawNode(now, strip);
    // On narrow screens the strip is wider than its box: keep the cursor in view.
    if (scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = (xAt(now) / STRIP_VIEW.width) * scroller.scrollWidth - scroller.clientWidth / 2;
    }
  }

  function renderScenario() {
    const t = AV_CONCEALMENT_TEXT[language];
    const [name, insight] = t.cases[scenario];
    root.dataset.avcScenario = scenario;
    $('[data-avc-selection]').textContent = name;
    $('[data-avc-insight]').textContent = insight;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.avcCase === scenario)));
    stripSvg.innerHTML = stripArt(`${prefix}-strip`, strip, t);
    drawStrip = stripAnimator(stripSvg);
    $('.avc-metrics tbody').innerHTML = METRICS.map(key => {
      const cell = value => key === 'concealed' ? String(value) : `${Math.round(value)}${t.perMinute}`;
      return `<tr data-avc-row="${key}"><th scope="row">${t.metrics[key]}</th><td>${cell(strip.before[key])}</td><td>${cell(strip.later[key])}</td></tr>`;
    }).join('');
    draw();
  }

  function updateLanguage(next) {
    language = next === 'en' ? 'en' : 'tr';
    const t = AV_CONCEALMENT_TEXT[language];
    root.querySelectorAll('[data-avc-label]').forEach(node => { node.textContent = t[node.dataset.avcLabel]; });
    $('[data-avc-cases]').setAttribute('aria-label', t.choose);
    buttons.forEach(b => { b.textContent = t.cases[b.dataset.avcCase][0]; });
    $('.avc-legend').innerHTML = [
      [OUTCOME_COLOR.conducted, t.legend.conducted], [OUTCOME_COLOR.concealed, t.legend.concealed], [OUTCOME_COLOR.blocked, t.legend.blocked],
      [BAND_COLOR.conducted, t.legend.refractory, true], [BAND_COLOR.concealed, t.legend.extension, true, true]
    ].map(([color, text, band, hatch]) => `<li><i class="${band ? 'is-band' : ''}${hatch ? ' is-hatched' : ''}" style="--avc-key:${color}"></i>${text}</li>`).join('');
    $('.avc-metrics thead tr').innerHTML = t.metricHead.map(x => `<th scope="col">${x}</th>`).join('');
    $('.avc-points').innerHTML = t.points.map(([head, body]) => `<div><h3>${head}</h3><p>${body}</p></div>`).join('');
    nodeSvg.innerHTML = nodeArt(`${prefix}-node`, t);
    drawNode = nodeAnimator(nodeSvg, t);
    motion.setLanguage();
    renderScenario();
  }

  buttons.forEach(b => b.addEventListener('click', () => {
    scenario = b.dataset.avcCase;
    strip = buildStrip(scenario);
    renderScenario();
  }));
  updateLanguage(language);
  clock.subscribe(draw);

  return {
    updateLanguage,
    destroy() { clock.destroy(); root.remove(); }
  };
}
