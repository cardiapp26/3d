// Lesson: why the ventricular rate slows when atrial flutter converts to AF.
// Left: impulses entering a cutaway AV node. Right: the same eight seconds as a ladder diagram and ECG.
import { createCycleClock, createMotionBar } from './cycle-clock.js';
import { AV_NODE, STRIP_MS, SWITCH_MS, SCENARIO_IDS, buildStrip } from './av-concealment-model.js';
import { AV_CONCEALMENT_TEXT } from './av-concealment-text.js';
import './av-concealment.css';

const COLOR = { conducted: '#0f766e', concealed: '#c2570c', blocked: '#7b8a94' };
const BAND = { conducted: '#f6d5d3', concealed: '#fbc98f' };
const METRICS = ['atrial', 'ventricular', 'concealed'];
const SOURCES = [
  ['https://doi.org/10.1152/ajpheart.1990.259.4.H1015', 'Chorro et al. · 1990'],
  ['https://doi.org/10.1016/0002-8703(90)90017-r', 'Fujiki et al. · 1990'],
  ['https://doi.org/10.1111/j.1540-8167.1996.tb00597.x', 'Meijler et al. · 1996'],
  ['https://pubmed.ncbi.nlm.nih.gov/9727688/', 'Aliot et al. · 1998'],
  ['https://doi.org/10.1111/j.1540-8159.1998.tb00022.x', 'el-Harari & Adams · 1998'],
  ['https://doi.org/10.1056/NEJM197911153012003', 'Klein et al. · 1979']
];
const clamp01 = x => Math.max(0, Math.min(1, x));

// ---- Ladder diagram and ECG ----
const W = 760, H = 330, LEFT = 86, RIGHT = 12;
const LANE = { atria: 44, node: 74, ventricles: 164, end: 194 };
const ECG_BASE = 272;
const xAt = t => LEFT + (t / STRIP_MS) * (W - LEFT - RIGHT);

function atrialWave(t, strip) {
  if (t < SWITCH_MS || strip.after === 'flutter') {
    const cycle = t < SWITCH_MS ? 200 : 300;
    const u = (t % cycle) / cycle;
    return u < 0.68 ? -7 + 14 * (u / 0.68) : 7 - 14 * ((u - 0.68) / 0.32);
  }
  return 2.4 * Math.sin(t / 21) + 1.9 * Math.sin(t / 13.7 + 1) + 1.5 * Math.sin(t / 33 + 2);
}

function ventricularWave(t, beats) {
  let y = 0;
  for (const beat of beats) {
    const d = t - beat;
    if (d < -40 || d > 330) continue;
    y += 5 * Math.exp(-(((d + 18) / 7) ** 2)) - 44 * Math.exp(-((d / 9) ** 2)) + 12 * Math.exp(-(((d - 20) / 8) ** 2));
    y -= 8 * Math.exp(-(((d - 200) / 42) ** 2));
  }
  return y;
}

function ecgPath(strip) {
  let d = '';
  for (let t = 0; t <= STRIP_MS; t += 8) {
    d += `${t ? 'L' : 'M'}${xAt(t).toFixed(1)} ${(ECG_BASE + atrialWave(t, strip) + ventricularWave(t, strip.beats)).toFixed(1)}`;
  }
  return d;
}

function refractoryBands(impulses) {
  let shownUntil = 0;
  return impulses.map(({ t, outcome, readyAt }) => {
    if (outcome === 'blocked') return '';
    // A concealed impulse only adds the part that lies beyond the running refractory period.
    const from = outcome === 'conducted' ? t : Math.max(t, shownUntil);
    const to = Math.min(readyAt, STRIP_MS);
    shownUntil = Math.max(shownUntil, readyAt);
    if (to <= from) return '';
    return `<rect x="${xAt(from).toFixed(1)}" y="${LANE.node}" width="${(xAt(to) - xAt(from)).toFixed(1)}" height="${LANE.ventricles - LANE.node}" fill="${BAND[outcome]}"/>`;
  }).join('');
}

function ladderLines(impulses) {
  const depthPx = LANE.ventricles - LANE.node;
  return impulses.map(({ t, outcome, depth }) => {
    const x = xAt(t), color = COLOR[outcome];
    const x2 = xAt(t + AV_NODE.delay * depth), y2 = LANE.node + depthPx * depth;
    const width = outcome === 'conducted' ? 2.4 : 1.8;
    const atrium = `<path d="M${x.toFixed(1)} ${LANE.atria}V${LANE.node}" stroke="${color}" stroke-width="${width}"/>`;
    const node = `<path d="M${x.toFixed(1)} ${LANE.node}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${color}" stroke-width="${width}"/>`;
    const end = outcome === 'conducted'
      ? `<path d="M${x2.toFixed(1)} ${LANE.ventricles}V${LANE.end}" stroke="${color}" stroke-width="3"/>`
      : `<path d="M${(x2 - 4).toFixed(1)} ${y2.toFixed(1)}h8" stroke="${color}" stroke-width="2.4"/>`;
    return atrium + node + end;
  }).join('');
}

function stripArt(strip, t) {
  const right = W - RIGHT, middle = xAt(SWITCH_MS);
  const later = strip.after === 'af' ? t.af : t.slowed;
  const lanes = [LANE.atria, LANE.node, LANE.ventricles, LANE.end]
    .map(y => `<path d="M${LEFT} ${y}H${right}" stroke="#c9d5cf"/>`).join('');
  const label = (y, text) => `<text x="${LEFT - 8}" y="${y}" text-anchor="end">${text}</text>`;
  return `
    <rect width="${W}" height="${H}" rx="10" fill="#ffffff"/>
    ${refractoryBands(strip.impulses)}
    ${lanes}
    <g fill="none" stroke-linecap="round">${ladderLines(strip.impulses)}</g>
    <path d="${ecgPath(strip)}" fill="none" stroke="#1d3b33" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M${middle} 12V${H - 10}" stroke="#16362e" stroke-width="1.2" stroke-dasharray="4 4"/>
    <g font-size="13" font-weight="750" fill="#16362e" text-anchor="middle">
      <text x="${(LEFT + middle) / 2}" y="28">${t.flutter} · ${t.ventricleShort} ${Math.round(strip.before.ventricular)}${t.perMinute}</text>
      <text x="${(middle + right) / 2}" y="28">${later} · ${t.ventricleShort} ${Math.round(strip.later.ventricular)}${t.perMinute}</text>
    </g>
    <g font-size="12" font-weight="650" fill="#4d675e">
      ${label(63, t.atria)}${label(123, t.node)}${label(183, t.ventricles)}
      <text x="${LEFT}" y="${H - 12}">${t.ecg}</text>
    </g>
    <path data-avc-cursor d="M0 36V${H - 28}" stroke="#1f4fd1" stroke-width="1.6"/>`;
}

// ---- AV node cutaway ----
const NODE_TOP = 138, NODE_BOTTOM = 242;
const DOTS = 4;

function nodeArt(prefix, t) {
  return `
    <defs>
      <linearGradient id="${prefix}-bg" x2="1" y2="1" gradientUnits="objectBoundingBox">
        <stop stop-color="#173a3a"/><stop offset="1" stop-color="#13292b"/>
      </linearGradient>
    </defs>
    <rect width="320" height="340" rx="10" fill="url(#${prefix}-bg)"/>
    <path d="M44 84C44 40 92 26 160 40C228 26 276 40 276 84C276 122 226 132 190 132H130C94 132 44 122 44 84Z" fill="#7d4358" stroke="#e2aaa6" stroke-width="1.5"/>
    <g data-avc-flutter fill="none" stroke="#ffe0ab" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="108" cy="84" r="27" stroke-width="1.2" opacity=".35"/>
      <g data-avc-rotor><path d="M108 57A27 27 0 1 1 81 84" stroke-width="4"/><path d="M74 91l7-8 8 7" stroke-width="3"/></g>
    </g>
    <g data-avc-wavelets fill="none" stroke="#ffe0ab" stroke-width="3" stroke-linecap="round">
      ${Array.from({ length: 7 }, () => '<path data-avc-wavelet d="M-9 5Q0 -9 9 5"/>').join('')}
    </g>
    <rect x="134" y="${NODE_TOP - 8}" width="52" height="${NODE_BOTTOM - NODE_TOP + 16}" rx="24" fill="#2f8f7f" stroke="#d9efe8" stroke-width="1.6"/>
    <rect data-avc-refractory x="134" y="${NODE_TOP - 8}" width="52" height="${NODE_BOTTOM - NODE_TOP + 16}" rx="24" fill="#b3363c"/>
    <g data-avc-ventricles>
      <path d="M84 250H236C246 282 212 322 160 328C108 322 74 282 84 250Z" fill="#a85360" stroke="#f1a798" stroke-width="1.5"/>
      <path d="M160 252V312" stroke="#f5cabd" stroke-width="2.5" opacity=".7"/>
    </g>
    ${Array.from({ length: DOTS }, () => '<g data-avc-dot opacity="0"><circle r="8" stroke="#fff" stroke-width="1.8"/><path d="M-3.5 -3.5L3.5 3.5M3.5 -3.5L-3.5 3.5" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>').join('')}
    <g fill="#f5eeed" font-size="13" font-weight="650">
      <text x="160" y="24" text-anchor="middle" data-avc-rhythm></text>
      <text x="122" y="186" text-anchor="end">${t.node}</text>
      <text x="160" y="284" text-anchor="middle" stroke="#a85360" stroke-width="4" paint-order="stroke">${t.ventricles}</text>
      <text x="198" y="186" data-avc-state></text>
      <text x="198" y="204" fill="#ffc78a" font-size="11.5" data-avc-extended>${t.extended.replace(' ', '<tspan x="198" dy="14">')}</tspan></text>
    </g>`;
}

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
    <header class="avc-head">
      <p class="avc-kicker" data-avc-label="kicker"></p>
      <h3 data-avc-label="title"></h3>
      <p class="avc-intro" data-avc-label="intro"></p>
    </header>
    <div class="preset-pill-group" role="group" data-avc-cases>
      ${SCENARIO_IDS.map(id => `<button class="preset-pill" type="button" data-avc-case="${id}"></button>`).join('')}
    </div>
    <div class="avc-figures">
      <figure class="avc-node-figure">
        <figcaption id="${prefix}-node" data-avc-label="nodeFigure"></figcaption>
        <svg viewBox="0 0 320 340" role="img" aria-labelledby="${prefix}-node" data-avc-node></svg>
      </figure>
      <figure>
        <figcaption id="${prefix}-strip" data-avc-label="stripFigure"></figcaption>
        <div class="avc-strip-scroll"><svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="${prefix}-strip" data-avc-strip></svg></div>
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
  let parts = null;

  function collectParts() {
    const one = selector => nodeSvg.querySelector(selector), all = selector => [...nodeSvg.querySelectorAll(selector)];
    parts = {
      cursor: stripSvg.querySelector('[data-avc-cursor]'),
      flutter: one('[data-avc-flutter]'), rotor: one('[data-avc-rotor]'),
      wavelets: one('[data-avc-wavelets]'), wavelet: all('[data-avc-wavelet]'),
      refractory: one('[data-avc-refractory]'), ventricles: one('[data-avc-ventricles]'),
      dots: all('[data-avc-dot]'), rhythm: one('[data-avc-rhythm]'),
      state: one('[data-avc-state]'), extended: one('[data-avc-extended]')
    };
  }

  function draw(state = clock.getState()) {
    motion.render(state);
    if (!parts) return;
    const t = AV_CONCEALMENT_TEXT[language], now = state.phase * STRIP_MS;
    parts.cursor.setAttribute('transform', `translate(${xAt(now).toFixed(1)} 0)`);
    // On narrow screens the strip is wider than its box: keep the cursor in view.
    if (scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = (xAt(now) / W) * scroller.scrollWidth - scroller.clientWidth / 2;
    }

    const fibrillating = now >= SWITCH_MS && strip.after === 'af';
    parts.flutter.setAttribute('opacity', fibrillating ? '0' : '1');
    parts.wavelets.setAttribute('opacity', fibrillating ? '1' : '0');
    if (fibrillating) {
      parts.wavelet.forEach((node, i) => {
        const x = 160 + Math.sin(now / (310 + i * 37) + i * 1.9) * 88, y = 84 + Math.cos(now / (260 + i * 29) + i * 2.3) * 24;
        node.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((now / (5 + i)) + i * 51) % 360 | 0})`);
      });
    } else {
      const cycle = now >= SWITCH_MS ? 300 : 200;
      parts.rotor.setAttribute('transform', `rotate(${((now % cycle) / cycle * 360).toFixed(0)} 108 84)`);
    }
    parts.rhythm.textContent = now < SWITCH_MS ? t.flutter : strip.after === 'af' ? t.af : t.slowed;

    // Impulses travel for the AV delay, then fade where they stopped.
    const recent = strip.impulses.filter(x => x.t <= now && now - x.t < 260).slice(-DOTS);
    parts.dots.forEach((dot, i) => {
      const impulse = recent[i];
      if (!impulse) { dot.setAttribute('opacity', '0'); return; }
      const age = now - impulse.t, travel = AV_NODE.delay * impulse.depth;
      const depth = impulse.depth * clamp01(age / travel), stopped = age > travel;
      dot.dataset.outcome = impulse.outcome;
      dot.setAttribute('transform', `translate(160 ${(NODE_TOP + (NODE_BOTTOM - NODE_TOP) * depth).toFixed(1)})`);
      dot.setAttribute('opacity', (stopped ? 1 - clamp01((age - travel) / (260 - travel)) : 1).toFixed(2));
      dot.firstElementChild.setAttribute('fill', COLOR[impulse.outcome]);
      dot.lastElementChild.setAttribute('opacity', stopped && impulse.outcome !== 'conducted' ? '1' : '0');
    });

    const last = strip.impulses.findLast(x => x.t <= now);
    const left = last ? last.readyAt - now : 0, refractory = left > 0;
    parts.refractory.setAttribute('opacity', refractory ? (0.35 + 0.65 * clamp01(left / AV_NODE.erp)).toFixed(2) : '0');
    parts.state.textContent = refractory ? t.refractory : t.ready;
    parts.extended.setAttribute('opacity', recent.some(x => x.outcome === 'concealed') ? '1' : '0');

    const beat = strip.beats.findLast(x => x <= now);
    const squeeze = beat === undefined ? 0 : Math.sin(Math.PI * clamp01((now - beat) / 240));
    parts.ventricles.setAttribute('transform', `translate(160 250) scale(${(1 - 0.1 * squeeze).toFixed(3)}) translate(-160 -250)`);
  }

  function renderScenario() {
    const t = AV_CONCEALMENT_TEXT[language];
    const [name, insight] = t.cases[scenario];
    root.dataset.avcScenario = scenario;
    $('[data-avc-selection]').textContent = name;
    $('[data-avc-insight]').textContent = insight;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.avcCase === scenario)));
    stripSvg.innerHTML = stripArt(strip, t);
    $('.avc-metrics tbody').innerHTML = METRICS.map(key => {
      const cell = value => key === 'concealed' ? String(value) : `${Math.round(value)}${t.perMinute}`;
      return `<tr data-avc-row="${key}"><th scope="row">${t.metrics[key]}</th><td>${cell(strip.before[key])}</td><td>${cell(strip.later[key])}</td></tr>`;
    }).join('');
    collectParts();
    draw();
  }

  function updateLanguage(next) {
    language = next === 'en' ? 'en' : 'tr';
    const t = AV_CONCEALMENT_TEXT[language];
    root.querySelectorAll('[data-avc-label]').forEach(node => { node.textContent = t[node.dataset.avcLabel]; });
    $('[data-avc-cases]').setAttribute('aria-label', t.choose);
    buttons.forEach(b => { b.textContent = t.cases[b.dataset.avcCase][0]; });
    $('.avc-legend').innerHTML = [
      [COLOR.conducted, t.legend.conducted], [COLOR.concealed, t.legend.concealed], [COLOR.blocked, t.legend.blocked],
      [BAND.conducted, t.legend.refractory, true], [BAND.concealed, t.legend.extension, true]
    ].map(([color, text, band]) => `<li><i${band ? ' class="is-band"' : ''} style="--avc-key:${color}"></i>${text}</li>`).join('');
    $('.avc-metrics thead tr').innerHTML = t.metricHead.map(x => `<th scope="col">${x}</th>`).join('');
    $('.avc-points').innerHTML = t.points.map(([head, body]) => `<div><h4>${head}</h4><p>${body}</p></div>`).join('');
    nodeSvg.innerHTML = nodeArt(prefix, t);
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

  let resume = clock.getState().playing;
  return {
    updateLanguage,
    /** Stop the strip while its tab is hidden; carry on as it was when shown again. */
    setVisible(visible) {
      if (visible) { if (resume) clock.setPlaying(true); return; }
      resume = clock.getState().playing;
      clock.setPlaying(false);
    },
    destroy() { clock.destroy(); root.remove(); }
  };
}
