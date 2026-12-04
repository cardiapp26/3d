// Slow pathway mapping panel for the Koch steps of the ablation lesson: a 2D
// triangle of Koch (RAO view, redrawn after the Mayo 2009 illustration) where
// the ablation tip is placed, the synthetic recording of that site and its
// reading. The site drives the 3D catheter through onSite (heart.setKochTip).
// Two procedures share the triangle: slow pathway ablation and AV junction
// ablation (Handbook 8.2A); an RF stepper reads the response at the tip.
import './koch-sp.css';
import { AVJ_SITE, DEFAULT_SITE, RF_STEP_S, assessSite, avjZone, clampSite, rfCourse, sitePoint, siteZone } from './koch-sp-model.js';
import { EGM_BEATS, EGM_CHANNELS, EGM_TIMES, EGM_WINDOW_MS, channelTrace } from './koch-sp-egm.js';
import { KOCH_SP_TEXT, heightLevel } from './koch-sp-text.js';
import { LAYERS, LANDMARKS, PIVOT, functionalAt, vectorAt, landmarkNear } from './koch-sp-functional.js';

const NS = 'http://www.w3.org/2000/svg';
// Triangle corners in the schematic (viewBox 320 x 250), same roles as the 3D frame.
const FRAME = Object.freeze({ todaro: [62, 202], csOs: [140, 212], hinge: [212, 214], apex: [236, 58] });
const lerp2 = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
const toXY = site => sitePoint(site, FRAME, lerp2);
const GRID = 20;
const ZONE_FILL = { target: ['#30d158', 0.42], fast: ['#38a7e8', 0.42], his: ['#ff6a3d', 0.34], mid: ['#f5b83d', 0.18], rb: ['#a855f7', 0.5],
  avjTarget: ['#30d158', 0.42], hisBest: ['#ff6a3d', 0.34] };
const ZONE_OF = { sp: siteZone, avj: avjZone };
const TARGET_OF = { sp: DEFAULT_SITE, avj: AVJ_SITE };
const KEY_STEP = 0.04;
const EGM = Object.freeze({ width: 640, left: 58, top: 16, row: 33, gain: 13 });

const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

/** Site whose schematic point is nearest to (x, y): coarse grid, then a local refinement. */
export function siteAt(x, y) {
  const dist = s => { const [px, py] = toXY(s); return (px - x) ** 2 + (py - y) ** 2; };
  let best = { u: 0, v: 0 }, bd = Infinity;
  for (let i = 0; i <= 50; i++) for (let j = 0; j <= 50; j++) {
    const s = { u: i / 50, v: j / 50 }, d = dist(s);
    if (d < bd) { bd = d; best = s; }
  }
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const s = clampSite({ u: best.u + i * 0.005, v: best.v + j * 0.005 }), d = dist(s);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

function buildSchematic() {
  const root = svg('svg', { viewBox: '0 0 320 250', class: 'ksp-schematic', role: 'img' });
  const title = svg('title');
  const bg = svg('path', { d: 'M8,40 Q10,8 60,8 L292,8 Q314,10 314,40 L314,236 Q312,248 290,248 L30,248 Q8,246 8,220 Z', class: 'ksp-wall' });
  const tv = svg('path', { d: `M${FRAME.hinge} L${FRAME.apex} L300,34 Q316,140 304,236 L230,240 Z`, class: 'ksp-tv' });
  const fo = svg('ellipse', { cx: 98, cy: 92, rx: 40, ry: 27, class: 'ksp-fo' });
  const ivc = svg('ellipse', { cx: 42, cy: 236, rx: 30, ry: 12, class: 'ksp-ivc' });
  const cells = svg('g', { class: 'ksp-zones' });
  const base = svg('path', { d: `M${FRAME.todaro} L${FRAME.hinge}`, class: 'ksp-base' });
  const todaro = svg('path', { d: `M${FRAME.todaro} Q${lerp2(FRAME.todaro, FRAME.apex, 0.5).map((n, k) => n - (k ? 14 : -6)).join(',')} ${FRAME.apex}`, class: 'ksp-todaro' });
  const hinge = svg('path', { d: `M${FRAME.hinge} L${FRAME.apex}`, class: 'ksp-hinge' });
  const cs = svg('circle', { cx: FRAME.csOs[0], cy: FRAME.csOs[1] + 8, r: 12, class: 'ksp-cs' });
  const [ax, ay] = toXY({ u: 0.86, v: 0.55 });
  const avn = svg('ellipse', { cx: ax, cy: ay, rx: 13, ry: 8, transform: `rotate(-62 ${ax} ${ay})`, class: 'ksp-avn' });
  const his = svg('path', { d: `M${FRAME.apex} Q252,44 270,36`, class: 'ksp-his' });
  const catheter = svg('path', { class: 'ksp-catheter' });
  const tip = svg('g', { class: 'ksp-tip', tabindex: '0', role: 'slider' });
  tip.append(svg('circle', { r: 11, class: 'ksp-tip-halo' }), svg('circle', { r: 6.5, class: 'ksp-tip-dot' }));
  const labels = {};
  // Pathway labels sit beside their zones (computed from the same site map).
  const at = (u, v, dx, dy) => toXY({ u, v }).map((n, k) => n + (k ? dy : dx));
  const place = { todaro: [72, 150, 'start'], annulus: [266, 196, 'middle'], cs: [140, 244, 'middle'], avn: [212, 104, 'end'], his: [272, 30, 'start'],
    fo: [98, 96, 'middle'], ivc: [42, 240, 'middle'], fast: [...at(0.6, 0.1, -6, 4), 'end'], slow: [...at(0.3, 0.6, -10, 6), 'end'], tcv: [286, 120, 'middle'], rb: [...at(0.9, 1, 8, 6), 'start'] };
  for (const [id, [x, y, anchor]] of Object.entries(place)) labels[id] = svg('text', { x, y, 'text-anchor': anchor, class: `ksp-label ksp-label-${id}` });
  const func = svg('g', { class: 'ksp-func' });
  root.append(title, bg, tv, fo, ivc, cells, base, todaro, hinge, cs, avn, his, func, ...Object.values(labels), catheter, tip);
  return { root, title, catheter, tip, labels, func, cells };
}

/** Zone colours of one procedure on the schematic (the zone map differs between the two). */
function drawZones(g, zoneOf) {
  g.replaceChildren();
  for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
    const [u0, u1, v0, v1] = [i / GRID, (i + 1) / GRID, j / GRID, (j + 1) / GRID];
    const fill = ZONE_FILL[zoneOf({ u: (u0 + u1) / 2, v: (v0 + v1) / 2 })];
    if (!fill) continue;
    const pts = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]].map(([u, v]) => toXY({ u, v }).map(n => n.toFixed(1)).join(','));
    g.append(svg('polygon', { points: pts.join(' '), fill: fill[0], 'fill-opacity': fill[1] }));
  }
}

function buildEgm() {
  const height = EGM.top + EGM.row * EGM_CHANNELS.length + 8;
  const root = svg('svg', { viewBox: `0 0 ${EGM.width} ${height}`, class: 'ksp-egm', role: 'img' });
  const title = svg('title');
  const x = t => EGM.left + (t / EGM_WINDOW_MS) * (EGM.width - EGM.left - 6);
  const t0 = EGM_BEATS[0];
  const ablRow = EGM_CHANNELS.findIndex(c => c.id === 'abld');
  root.append(title, svg('rect', { x: 0, y: EGM.top + ablRow * EGM.row - 2, width: EGM.width, height: EGM.row * 2, class: 'ksp-egm-band' }),
    svg('line', { x1: x(t0), x2: x(t0), y1: 4, y2: height - 4, class: 'ksp-egm-p' }),
    svg('line', { x1: x(t0 + EGM_TIMES.qrs), x2: x(t0 + EGM_TIMES.qrs), y1: 4, y2: height - 4, class: 'ksp-egm-q' }));
  const traces = {};
  EGM_CHANNELS.forEach((c, i) => {
    const y = EGM.top + i * EGM.row + EGM.row / 2;
    root.append(svg('text', { x: 6, y: y + 4, class: 'ksp-egm-label', fill: c.color }, c.label));
    traces[c.id] = svg('path', { class: 'ksp-egm-trace', stroke: c.color, 'data-channel': c.id });
    root.append(traces[c.id]);
  });
  const ay = EGM.top + ablRow * EGM.row - 1;
  // SP and RB marks show only where those potentials are recorded.
  const mark = (t, label, cls = '') => svg('text', { x: x(t0 + t), y: ay, class: `ksp-egm-mark ${cls}`.trim(), 'text-anchor': 'middle' }, label);
  const marks = { sp: mark(EGM_TIMES.ablSp, 'SP', 'ksp-egm-mark-sp'), rb: mark(EGM_TIMES.ablRb, 'RB', 'ksp-egm-mark-rb') };
  root.append(mark(EGM_TIMES.ablA, 'A'), mark(EGM_TIMES.ablV, 'V'), marks.sp, marks.rb);
  return { root, title, traces, x, marks };
}

export function createKochSpPanel({ mount, getLang = () => 'tr', onSite = () => {}, onView = () => {} } = {}) {
  if (!mount) throw new Error('createKochSpPanel: mount is required');
  let site = { ...DEFAULT_SITE }, active = false, mode = 'sp', drawnMode = null;
  // RF at the current site: seconds of energy and whether the operator stopped it (reset when the tip moves).
  let rf = { seconds: 0, stopped: false };
  const t = () => KOCH_SP_TEXT[getLang() === 'en' ? 'en' : 'tr'];
  const element = el('section', 'ksp');
  const kicker = el('p', 'ksp-kicker'), title = el('h4', 'ksp-title'), intro = el('p', 'ksp-intro');
  const schematic = buildSchematic();
  const legend = el('ul', 'ksp-legend');
  const status = el('div', 'ksp-status');
  status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
  const zoneBadge = el('strong', 'ksp-zone'), advice = el('p', 'ksp-advice');
  const facts = el('dl', 'ksp-facts'), potential = el('p', 'ksp-potential');
  // AV block risk by catheter height (Handbook 8.3B); the counselling note is static, outside the live status.
  const risk = el('p', 'ksp-risk'), riskLabel = el('strong'), riskText = el('span'), counsel = el('p', 'ksp-note ksp-counsel');
  risk.append(riskLabel, ' ', riskText);
  status.append(zoneBadge, facts, potential, advice, risk);
  // Procedure: slow pathway or AV junction ablation (Handbook 8.2A).
  const modeBar = el('div', 'ksp-modebar');
  modeBar.setAttribute('role', 'group');
  const modeBtns = ['sp', 'avj'].map(id => {
    const b = el('button'); b.type = 'button'; b.dataset.kspMode = id;
    b.addEventListener('click', () => { if (mode !== id) { mode = id; rf = { seconds: 0, stopped: false }; render(); } });
    modeBar.append(b);
    return [id, b];
  });
  // RF stepper: each press adds RF_STEP_S seconds at the site; stop reads recovery or a lasting block.
  const rfBox = el('div', 'ksp-rf'), rfRead = el('p', 'ksp-rf-read'), rfBar = el('div', 'ksp-actions ksp-rf-actions'), rfNote = el('p', 'ksp-note');
  rfRead.setAttribute('aria-live', 'polite');
  const rfButton = (id, onClick) => { const b = el('button'); b.type = 'button'; b.dataset.kspAction = id; b.addEventListener('click', onClick); rfBar.append(b); return b; };
  // A new application after a stop restarts the course, unless the block is already lasting.
  const LASTING = ['permanent', 'complete', 'avjComplete'];
  const rfBtn = rfButton('rf', () => {
    const restart = rf.stopped && !LASTING.includes(rfRead.dataset.rfStage);
    rf = { seconds: (restart ? 0 : rf.seconds) + RF_STEP_S, stopped: false }; renderRf();
  });
  const rfStopBtn = rfButton('rfstop', () => { if (rf.seconds > 0) { rf = { ...rf, stopped: true }; renderRf(); } });
  rfBox.append(rfBar, rfRead, rfNote);
  const egmTitle = el('p', 'ksp-egm-title');
  const egm = buildEgm();
  const actions = el('div', 'ksp-actions');
  const button = (id, onClick) => { const b = el('button'); b.type = 'button'; b.dataset.kspAction = id; b.addEventListener('click', onClick); actions.append(b); return b; };
  const targetBtn = button('target', () => setSite(TARGET_OF[mode]));
  const raoBtn = button('rao', () => onView('koch_rao', true));
  const laoBtn = button('lao', () => onView('koch_lao', true));
  const view3dBtn = button('3d', () => onView(null, false));
  const viewHint = el('p', 'ksp-hint'), note = el('p', 'ksp-note'), source = el('p', 'ksp-source');
  // Functional layers (Sakamoto 2026): one layer at a time, chosen right under the
  // schematic it draws on, with its colour scale and a one-line reading of what it shows.
  const funcBox = el('div', 'ksp-funcbox'), funcTitle = el('p', 'ksp-func-title'), funcBar = el('div', 'ksp-layerbar');
  funcBar.setAttribute('role', 'group');
  const funcTake = el('p', 'ksp-func-take'), funcHint = el('p', 'ksp-hint');
  const scale = el('div', 'ksp-scale'), scaleLow = el('span'), scaleBar = el('span', 'ksp-scale-bar'), scaleHigh = el('span');
  scale.append(scaleLow, scaleBar, scaleHigh);
  const funcRead = el('dl', 'ksp-facts ksp-func-read'), funcPoint = el('p', 'ksp-func-point'), funcNote = el('p', 'ksp-note'), funcSource = el('p', 'ksp-source');
  funcPoint.setAttribute('aria-live', 'polite');
  let layer = 'zones';
  const layerBtns = ['zones', ...LAYERS].map(id => {
    const b = el('button'); b.type = 'button'; b.dataset.kspLayer = id;
    // Clicking the open layer again returns to the zone view.
    b.addEventListener('click', () => { layer = layer === id ? 'zones' : id; renderFunc(); });
    funcBar.append(b);
    return [id, b];
  });
  funcBox.append(funcTitle, funcBar, scale, funcTake, funcRead, funcPoint);
  // Wide panel: schematic beside the reading and the recording (koch-sp.css).
  const figure = el('div', 'ksp-figure'), side = el('div', 'ksp-side');
  figure.append(schematic.root, funcBox, legend);
  side.append(modeBar, status, rfBox, counsel, egmTitle, egm.root, actions, viewHint);
  const layout = el('div', 'ksp-layout');
  layout.append(figure, side);
  element.append(kicker, title, intro, layout, note, funcNote, source, funcSource);
  mount.append(element);

  function renderSite() {
    const a = assessSite(site, mode), text = t(), zones = mode === 'avj' ? text.avj.zones : text.zones;
    const [x, y] = toXY(site);
    schematic.tip.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`);
    schematic.catheter.setAttribute('d', `M14,252 Q${(x * 0.35 + 20).toFixed(1)},${(y * 0.25 + 190).toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`);
    const level = heightLevel(site.u), height = text.heightValue[level];
    schematic.tip.setAttribute('aria-valuetext', `${zones[a.zone]}; ${text.height}: ${height}; ${text.ratio} ${a.ratioText}`);
    element.dataset.zone = a.zone;
    zoneBadge.textContent = zones[a.zone];
    zoneBadge.dataset.zone = a.zone;
    const rows = [[text.ratio, a.ratioText], [text.hisPotential, a.his > 0.08 ? text.present : text.absent], [text.slowPotential, text.spKinds[a.spKind]],
      [text.rbPotential, a.rb >= 0.25 ? text.present : text.absent], [text.height, height]];
    facts.replaceChildren(...rows.flatMap(([k, v]) => [el('dt', '', k), el('dd', '', v)]));
    potential.textContent = a.potential ? text.potentials[a.potential] : '';
    potential.hidden = !a.potential;
    potential.dataset.potential = a.potential || 'none';
    advice.textContent = (mode === 'avj' ? text.avj.advice : text.advice)[a.zone].replace('{r}', a.ratioText);
    riskLabel.textContent = `${text.risk.label}:`; riskText.textContent = text.risk.levels[level];
    risk.dataset.risk = String(level);
    risk.hidden = mode === 'avj';
    egm.marks.sp.style.display = a.spKind === 'none' ? 'none' : '';
    egm.marks.rb.style.display = a.rb >= 0.25 ? '' : 'none';
    for (const c of EGM_CHANNELS) {
      const d = channelTrace(c.id, a).map((s, i) => `${i ? 'L' : 'M'}${egm.x(s.t).toFixed(1)},${(EGM.top + EGM_CHANNELS.indexOf(c) * EGM.row + EGM.row / 2 - s.y * EGM.gain).toFixed(1)}`).join('');
      egm.traces[c.id].setAttribute('d', d);
    }
    renderFunc();
    renderRf(a);
    return a;
  }

  function renderRf(a = assessSite(site, mode)) {
    const text = t().rf, stage = rfCourse(mode, a.zone, rf.seconds, rf.stopped);
    rfRead.textContent = `${text.label}: ${text.stages[stage].replace('{s}', String(rf.seconds))}`;
    rfRead.dataset.rfStage = stage;
    element.dataset.rfStage = stage;
    rfStopBtn.disabled = !(rf.seconds > 0) || rf.stopped;
  }

  // Heat ramp: low (blue) to high (red); arrows follow the vector field; landmarks and the pivot are markers.
  const heat = f => { const h = 215 - 215 * f; return `hsl(${h.toFixed(0)} 85% ${(38 + 14 * f).toFixed(0)}%)`; };
  function renderFunc() {
    const text = t().func;
    const g = schematic.func;
    g.replaceChildren();
    const heatLayer = layer === 'pf' || layer === 'speed';
    // A heat layer replaces the zone colours so the two do not mix.
    schematic.root.querySelector('.ksp-zones').style.display = heatLayer ? 'none' : '';
    for (const key of ['pf', 'speed']) {
      if (layer !== key) continue;
      const cellsG = svg('g', { class: `ksp-heat ksp-heat-${key}` });
      for (let i = 0; i < GRID; i++) for (let j = 0; j < GRID; j++) {
        const [u0, u1, v0, v1] = [i / GRID, (i + 1) / GRID, j / GRID, (j + 1) / GRID];
        const f = functionalAt({ u: (u0 + u1) / 2, v: (v0 + v1) / 2 })[key];
        const pts = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]].map(([u, v]) => toXY({ u, v }).map(n => n.toFixed(1)).join(','));
        cellsG.append(svg('polygon', { points: pts.join(' '), fill: heat(f), 'fill-opacity': (0.28 + 0.4 * f).toFixed(2) }));
      }
      g.append(cellsG);
    }
    if (layer === 'vectors') {
      const arrows = svg('g', { class: 'ksp-vectors' });
      for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) {
        const s = { u: i / 8, v: j / 8 }, vec = vectorAt(s);
        if (vec.kind === 'convergence') continue;
        const [x0, y0] = toXY(s), [x1, y1] = toXY({ u: s.u + vec.du * 0.07, v: s.v + vec.dv * 0.07 });
        const a = Math.atan2(y1 - y0, x1 - x0), head = 4.5;
        const d = `M${x0.toFixed(1)},${y0.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)} M${x1.toFixed(1)},${y1.toFixed(1)} l${(-head * Math.cos(a - 0.5)).toFixed(1)},${(-head * Math.sin(a - 0.5)).toFixed(1)} M${x1.toFixed(1)},${y1.toFixed(1)} l${(-head * Math.cos(a + 0.5)).toFixed(1)},${(-head * Math.sin(a + 0.5)).toFixed(1)}`;
        arrows.append(svg('path', { d, class: `ksp-vec ksp-vec-${vec.kind}` }));
      }
      g.append(arrows);
    }
    if (layer === 'landmarks' || layer === 'vectors') {
      const [px, py] = toXY(PIVOT);
      const pivot = svg('path', { d: `M${px},${py - 6} L${px + 6},${py} L${px},${py + 6} L${px - 6},${py} Z`, class: 'ksp-pivot' });
      pivot.append(svg('title', {}, text.pivot));
      g.append(pivot);
    }
    if (layer === 'landmarks') {
      for (const l of LANDMARKS) {
        const [x, y] = toXY(l);
        const m = svg('g', { class: 'ksp-lm', tabindex: '0', role: 'button', 'data-landmark': l.id, transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
        m.append(svg('circle', { r: 8 }), svg('text', { y: 3.5, 'text-anchor': 'middle' }, l.id));
        m.setAttribute('aria-label', text.points[l.id][0]);
        const go = () => setSite(l);
        m.addEventListener('pointerdown', event => event.stopPropagation());
        m.addEventListener('click', go);
        m.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); go(); } });
        g.append(m);
      }
    }
    funcTitle.textContent = text.title; funcHint.textContent = text.hint; funcNote.textContent = text.note; funcSource.textContent = text.source;
    funcBar.setAttribute('aria-label', text.title);
    for (const [id, b] of layerBtns) { b.textContent = text.layers[id]; b.setAttribute('aria-pressed', String(layer === id)); }
    element.dataset.layer = layer;
    scale.hidden = !heatLayer;
    scaleLow.textContent = text.scale[0]; scaleHigh.textContent = text.scale[1];
    funcTake.textContent = text.takeaway[layer];
    funcRead.hidden = layer === 'zones';
    const f = functionalAt(site), vec = vectorAt(site), lm = landmarkNear(site);
    funcRead.replaceChildren(...[[text.read.pf, `${Math.round(f.pf * 100)} %`], [text.read.speed, `${Math.round(f.speed * 100)} %`], [text.read.vector, text.vectorKinds[vec.kind]]].flatMap(([k, v]) => [el('dt', '', k), el('dd', '', v)]));
    funcPoint.textContent = lm ? `${text.points[lm.id][0]}: ${text.points[lm.id][1]}` : '';
    funcPoint.hidden = !lm;
  }

  function render() {
    const text = t(), avj = mode === 'avj';
    kicker.textContent = text.kicker; title.textContent = avj ? text.avj.title : text.title; intro.textContent = text.intro;
    if (drawnMode !== mode) { drawZones(schematic.cells, ZONE_OF[mode]); drawnMode = mode; }
    element.dataset.mode = mode;
    modeBar.setAttribute('aria-label', text.modes.label);
    for (const [id, b] of modeBtns) { b.textContent = text.modes[id]; b.setAttribute('aria-pressed', String(mode === id)); }
    rfBtn.textContent = text.rf.deliver; rfStopBtn.textContent = text.rf.stop; rfNote.textContent = text.rf.note;
    schematic.title.textContent = text.schematic;
    schematic.root.setAttribute('aria-label', text.schematic);
    schematic.tip.setAttribute('aria-label', text.tipLabel);
    for (const [id, node] of Object.entries(schematic.labels)) node.textContent = text.labels[id];
    legend.replaceChildren(...(avj ? text.avj.legend : text.legend).map(([kind, label]) => { const li = el('li', '', label); li.dataset.legend = kind; return li; }));
    egmTitle.textContent = text.egm;
    egm.title.textContent = text.egmAria;
    egm.root.setAttribute('aria-label', text.egmAria);
    targetBtn.textContent = text.target; raoBtn.textContent = text.rao; laoBtn.textContent = text.lao; view3dBtn.textContent = text.view3d;
    actions.setAttribute('aria-label', text.views);
    viewHint.textContent = text.viewHint; counsel.textContent = avj ? text.avj.counsel : text.risk.counsel; note.textContent = text.note; source.textContent = text.source;
    renderSite();
  }

  function setSite(next, { silent = false } = {}) {
    site = clampSite(next);
    rf = { seconds: 0, stopped: false };
    const a = renderSite();
    if (!silent) onSite({ ...site }, a);
    return a;
  }

  // Pointer: click or drag anywhere on the schematic moves the tip there.
  let dragging = false;
  const fromEvent = event => {
    const m = schematic.root.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m.inverse());
    return siteAt(p.x, p.y);
  };
  schematic.root.addEventListener('pointerdown', event => {
    const s = fromEvent(event);
    if (!s) return;
    dragging = true;
    schematic.root.setPointerCapture?.(event.pointerId);
    setSite(s);
  });
  schematic.root.addEventListener('pointermove', event => { if (dragging) { const s = fromEvent(event); if (s) setSite(s); } });
  const stop = () => { dragging = false; };
  schematic.root.addEventListener('pointerup', stop);
  schematic.root.addEventListener('pointercancel', stop);
  // Keyboard: up/down change the height, left/right move toward Todaro / the annulus.
  schematic.tip.addEventListener('keydown', event => {
    const delta = { ArrowUp: [KEY_STEP, 0], ArrowDown: [-KEY_STEP, 0], ArrowLeft: [0, -KEY_STEP], ArrowRight: [0, KEY_STEP] }[event.key];
    if (!delta) return;
    event.preventDefault();
    setSite({ u: site.u + delta[0], v: site.v + delta[1] });
  });

  render();
  element.hidden = true;
  return {
    element,
    setActive(on) { active = Boolean(on); element.hidden = !active; mount.hidden = !active; },
    setLanguage() { render(); },
    setSite,
    getState: () => ({ active, site: { ...site }, rf: { ...rf }, ...assessSite(site, mode) })
  };
}
